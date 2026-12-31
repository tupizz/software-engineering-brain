# ART-33 · When "idle" isn't idle: how a Linux kernel optimization became a QUIC bug

> How porting Linux TCP CUBIC's after-idle epoch shift into user-space quiche trapped minimum-cwnd connections in a 999-transition recovery death spiral—and how tracking last_ack_time broke it in three lines of code.

- **Author / Organization:** Esteban Carisimo and Antonio Vicente · Cloudflare
- **Published:** 2026-05-12
- **Track:** Systems Reliability
- **Original Source:** https://blog.cloudflare.com/quic-death-spiral-fix/
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/cloudflare-quic-idle-death-spiral
- **Verification Proof:** 10/10 independent Q&A · Ledger 14/20 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** In Cloudflare's open-source QUIC implementation (`quiche`), HTTP/3 connections using CUBIC congestion control failed ~60% (61%) of severe early-loss recovery integration tests: even after packet loss stopped completely at T=2s, `cwnd` remained permanently pinned at its 2,700-byte (two-packet) minimum floor, oscillating between congestion avoidance and recovery every ~14 ms instead of ramping back up.
- **Target audience:** Systems and networking engineers, protocol implementers (QUIC, TCP, HTTP/3), SREs and reliability engineers debugging state-machine livelocks, and staff engineers porting kernel algorithms into user-space runtimes.
- **Central argument:** Naive cross-layer ports break when an implicit temporal invariant disappears: `bytes_in_flight == 0` at packet-send time cannot distinguish an application-idle connection from a congestion-limited connection at minimum `cwnd` whose entire two-packet pipe drains on every ACK. Measuring idle duration from `last_sent_time` rather than `max(last_ack_time, last_sent_time)` turned a valid 2017 Linux TCP optimization into a self-perpetuating recovery trap in user-space QUIC.
- **Progression:** The post moves from a brief refresher on loss-based CUBIC (RFC 9438), to a flaky integration test failing 61% of the time under 30% early loss, to `qlog` visualization revealing 999 zero-loss state transitions in ~6.7s and a Reno control proving CUBIC specificity, then traces the lineage from the 2017 Linux kernel idle-epoch patch (and its overlooked week-later follow-up) to the 2020 `quiche` port and five-step death spiral, culminating in the `last_ack_time` fix, 100% test validation, and broader systems lessons.

### How to Explain to Humans

Imagine a warehouse clerk who only ships two boxes at a time and waits 14 ms for the delivery receipt before shipping the next two. Because the loading dock is empty right when the receipt arrives, a buggy stopwatch thinks the clerk was napping for all 14 ms and keeps extending a 'penalty freeze' into the future—so the clerk is never allowed to ship a third box. Measuring the gap from when the receipt arrived (~0.2 ms) instead of when the last box left (~14 ms) immediately shows the clerk was never idle.

### How LLMs Should Operationalize This

Apply this article whenever designing, porting, or debugging congestion controllers, rate limiters, or stateful network protocols: never infer application idleness solely from `in_flight == 0` at send time, always anchor idle durations to the latest activity timestamp `max(last_ack_time, last_sent_time)` guarded against moving boundaries into the future, test minimum-window post-collapse recovery explicitly with fault injection (not just steady-state throughput), and isolate protocol state-machine bugs via event traces (`qlog`) plus differential algorithm controls (e.g., Reno vs. CUBIC).

## Core Principles

- **An Empty Pipe at Send Time Does Not Mean Idle:** At minimum congestion window, normal ACK-clocked delivery drains `bytes_in_flight` to zero every round trip; idleness must be measured from the last activity event (`max(last_ack_time, last_sent_time)`), not the last send alone.
- **Deliberately Test Post-Collapse Recovery Regimes:** Steady-state throughput benchmarks and static code reviews cannot surface minimum-`cwnd` livelocks; reliability suites must inject severe transient loss and assert clean recovery back to full rate within an SLA.
- **Port Kernel Invariants and Follow-Up Fixes Together:** When porting an optimization across execution environments (Linux kernel TCP to user-space QUIC), verify every implicit callback guarantee and check subsequent upstream bugfix commits before assuming behavioral equivalence.
- **Pair Event Traces with Differential Controls:** Combining structured protocol traces (`qlog`) with an unchanged sibling control (Reno passing 100% under the same loss profile) rapidly separates algorithm-specific state-machine bugs from harness or transport issues.

---

## 1. The Minimum-cwnd Recovery Anomaly and Differential Isolation via qlog + Reno

- **Original heading:** CUBIC's logic in a nutshell, The symptom: a test that fails 61% of the time & The anomaly: 999 state transitions with zero loss
- **URL:** https://software-engineering-brain.vercel.app/articles/cloudflare-quic-idle-death-spiral#minimum-cwnd-collapse-symptom

> **Plain idea:** An integration test injecting 30% packet loss for two seconds followed by zero loss failed ~60% (61%) of the time on `quiche` CUBIC: `qlog` plots revealed `cwnd` pinned at 2,700 bytes (two packets) while flipping between congestion avoidance and recovery 999 times in ~6.7 seconds—roughly once per RTT—whereas Reno passed 100% on the exact same test.

### Full Theory & Reasoning

CUBIC (standardized in RFC 9438) is the default congestion controller in Linux and in Cloudflare's open-source Rust QUIC/HTTP/3 implementation, `quiche`, putting it on the critical path for a large share of public Internet traffic. Like every loss-based Congestion Control Algorithm (CCA), CUBIC controls the congestion window (`cwnd`)—the sender-side cap on unacknowledged bytes in flight—under two core premises: when there is no packet loss, grow `cwnd` to utilize available bandwidth (for example, saturating a 1 Gbps subscription); when packet loss occurs, assume capacity was exceeded and back off. (The authors note these classic assumptions have been revisited over the years, setting that aside for this bug.)

The investigation began with erratic failures in Cloudflare's ingress proxy integration test pipeline. The authors emphasize why this regime matters: most CCA tests exercise steady-state throughput and normal growth phases, whereas very few deliberately drive a connection into congestion collapse at minimum `cwnd` and observe whether it climbs back out. Bugs in that corner of the state space are invisible on aggregate throughput dashboards and undetectable by static code review. The simulated localhost setup ran a `quiche` HTTP/3 client and server with a configured 10 ms RTT, downloading a 10 MB file over CUBIC with 30% random packet loss during the first 2 seconds and zero loss thereafter, against a generous 10-second timeout (normal completion expected in 4–5 seconds). Across multiple 100-run batches, roughly 60% (61% in the section title) failed to finish within 10 seconds.

Instrumenting `quiche`'s `qlog` output with packet loss events and plotting the timeline exposed a stark contradiction. After T=2,000 ms (with cumulative lost packets plateauing around ~43 after a final 5-packet loss/PTO burst near ~2,400 ms in the overview plot), packet loss ceased completely, yet `bytes_in_flight` stayed flat and `cwnd` stayed pinned at its minimum floor of 2,700 bytes—two full-size packets. Zooming into the shaded `Rec*` band revealed rapid oscillation between congestion avoidance and loss recovery: 999 state transitions in approximately 6.7 seconds, or one transition every ~14 ms. That ~14 ms period was the smoking gun: it closely tracked the 10 ms RTT and the connection's ACK clock (the self-clocking rhythm where client ACKs arrive at the server running CUBIC during the download, draining `bytes_in_flight` to zero and triggering the next two-packet burst).

To determine whether the defect lived in `quiche`'s shared QUIC recovery machinery, the test harness, or CUBIC itself, the team ran the exact same loss-injection test with Reno—another loss-based CCA with a different growth rate. Reno achieved a 100% pass rate, recovering cleanly after T=2s and completing the 10 MB download in ~5 seconds. That clean differential control proved the livelock was specific to CUBIC.

### Principle & Rule

- **Instrument State-Transition Frequency and Run a Sibling Control:** When a flaky timeout test fails after transient faults clear, log every internal state-machine transition alongside timing clocks (RTT/ACKs) and re-run the identical fault profile against a simpler baseline algorithm. *(Counting transitions reveals periodic livelocks tied to network round trips, while a passing sibling control immediately eliminates harness bugs, network emulators, and shared transport layers.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- CUBIC is standardized in RFC 9438 and is the default congestion controller in Linux and in Cloudflare's open-source QUIC implementation `quiche`.
- Simulated test: localhost `quiche` HTTP/3 client/server, 10 ms RTT, 10 MB download, CUBIC, 30% random packet loss for the first 2 seconds then zero loss, 10-second timeout vs. 4–5 seconds expected.
- Observed failure rate: heading cites 61%; prose reports ~60% failing across multiple 100-time runs.
- `qlog` instrumentation showed 999 transitions between congestion avoidance and recovery in ~6.7 seconds (~14 ms period matching the 10 ms RTT / ACK clock) with `cwnd` locked at 2,700 bytes (two full-size packets) after loss stopped at T=2,000 ms.
- Running the exact same test with Reno yielded a 100% pass rate, recovering cleanly after T=2s and completing in ~5s.

**What we infer for engineering:**
- A ~60% failure rate (rather than 100%) on a deterministic-looking bug is a classic signature of a race or boundary condition whose escape depends on stochastic timing jitter and whether early loss happens to drive `cwnd` all the way to its minimum floor.
- The same differential-isolation methodology (event trace + simpler control algorithm) generalizes directly to retry controllers, adaptive concurrency limiters (AIMD/Vegas), and circuit breakers stuck in half-open oscillation.

*The post-collapse recovery regression harness below is an original creation modeling Cloudflare's fault-injection and differential control pattern.*

### Worked Example (Original Created Example): Post-Collapse Recovery Harness with qlog Transition Assertions

- **Scenario:** You maintain a QUIC/HTTP/3 edge proxy or custom congestion controller and want CI to catch minimum-`cwnd` livelocks before release.
- **Implementation:** Run a deterministic burst of 30% packet loss for 2 seconds over a 10 ms RTT loopback link to force `cwnd` to its 2-packet floor, then drop loss to 0% and assert both completion within SLA and zero post-loss recovery oscillations in `qlog`.

```text
# Post-collapse recovery CI gate (modeled on Cloudflare quiche test)
# Phase 1 (0..2000ms): 30% random packet loss on 10ms RTT loopback
# Phase 2 (2000..10000ms): 0% packet loss; transfer 10 MB payload

for cc in reno cubic; do
  run_h3_transfer --cc="$cc" --rtt-ms=10 --size=10MB \
    --loss-schedule="0-2s:30%,2s-end:0%" --timeout=10s \
    --qlog-out="trace_${cc}.qlog"

  # Assert no zero-loss recovery oscillation after T=2500ms
  python3 check_qlog_invariants.py "trace_${cc}.qlog" \
    --after-ms=2500 \
    --max-zero-loss-recovery-flips=0 \
    --min-cwnd-escape-ms=500
done
```

- **Outcome:** Even if a run lucks out and finishes under the 10-second wall-clock timeout via jitter, the `qlog` invariant catches zero-loss recovery flips immediately on the first CI execution.

### How to Apply Step by Step

1. Add a dedicated post-collapse recovery test to CI that forces the controller to its minimum window/rate floor via severe transient loss, then removes the fault completely.
2. Emit structured per-event traces (such as `qlog` with loss, ACK, send, `cwnd`, and state-transition timestamps) on every failing or sampled run.
3. Compare the suspect controller against a simpler sibling baseline (e.g., Reno vs. CUBIC) under the exact same fault schedule to separate algorithm bugs from shared transport or harness defects.
4. Correlate anomaly oscillation periods directly against system clocks (RTT, heartbeat interval, retry backoff) to pinpoint which event drives the loop.

- **Where to use:** Transport protocols (QUIC, TCP), adaptive load shedders, concurrency limiters, and any feedback-loop controller whose failure mode is stagnation after severe stress.
- **When NOT to use:** Stateless request/response services with no adaptive congestion or backoff state machine, where simple unit tests suffice.
- **Verification check:** Confirm the CI suite fails deterministically when an artificial recovery-pinning bug is introduced, and passes 100/100 runs with zero post-loss recovery oscillations on the fixed build.

### Trade-Offs

- **Wall-clock timeout assertions vs. internal qlog state-invariant assertions?** Wall-clock timeouts test end-user SLA but look flaky (~60% fail rate) when jitter lets some runs escape late; asserting internal state invariants (zero recovery entries without loss) catches the defect with near-100% sensitivity at the cost of maintaining trace parsers.
- **Always-on qlog tracing vs. failure-triggered or sampled tracing?** Per-packet `qlog` output is indispensable for root-causing millisecond-level oscillations in CI and targeted canary traffic, but incurs storage and serialization overhead if left enabled across 100% of production connections.

### Common Mistakes & Anti-Patterns

- Dismissing a 60%-failing integration test under heavy loss as 'flaky network timing' and retrying CI instead of inspecting the protocol trace.
- Benchmarking congestion controllers exclusively under steady-state high-bandwidth flows while never testing recovery from the minimum `cwnd` floor.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirms PRAG Ch. 4: assertions and fault-driven testing expose impossible states (999 recovery transitions with zero loss) that happy-path testing hides.
- **[updates] legacy-code** (characterization-tests): Extends characterization testing to protocol algorithms by pairing event-trace characterization (`qlog`) with a sibling differential baseline (Reno).

---

## 2. From Linux TCP CUBIC's 2017 Idle Epoch Shift to the 2020 User-Space quiche Port

- **Original heading:** Tracing the root cause: TCP CUBIC after idle (Linux, 2017) & The port to quiche (2020)
- **URL:** https://software-engineering-brain.vercel.app/articles/cloudflare-quic-idle-death-spiral#linux-cubic-idle-optimization-and-quiche-port

> **Plain idea:** In 2017, Linux kernel engineers fixed dangerous `cwnd` inflation after application idle by shifting CUBIC's `epoch_start` forward by the idle duration—and a week later added a follow-up guard so `epoch_start` could not be pushed into the future. When `quiche` ported the first change to user-space QUIC in 2020 without TCP's `CA_EVENT_TX_START` hook (and without the follow-up guard), it checked `bytes_in_flight == 0` inside `on_packet_sent()` using `now - last_sent_time`.

### Full Theory & Reasoning

The root cause traces back nine years to a real Linux kernel TCP CUBIC bug discovered in 2017 and codified in RFC 9438 §4.2-12 (app-limited exclusion). CUBIC anchors its cubic growth curve `W_cubic(delta_t)` to a reference timestamp `epoch_start`, where `delta_t = now - epoch_start` grows monotonically with wall-clock time between loss resets. As the 2017 Linux commit message documented, if an application stops sending (goes idle) for several seconds and then resumes, `now - epoch_start` becomes arbitrarily large, making `bic_target` and the growth slope (the inverse of `ca->cnt`) enormous—lower-bounding `ca->cnt` to `2` and inducing delayed-ACK slow-start-like behavior. Especially when `slow_start_after_idle` was disabled, this caused a dangerous `cwnd` inflation (`1.5 x RTT`) right after resuming from idle.

The design of the 2017 fix itself evolved through sharp peer review. Jana Iyengar initially proposed resetting `epoch_start` when the application resumed sending. Neal Cardwell identified the subtle flaw: resetting `epoch_start` causes CUBIC to recalculate the curve and ramp steeply upward again from current `cwnd` (just as it does immediately after a loss), whereas ideally the curve should keep the exact same shape, merely shifted later in time by the idle duration. Eric Dumazet, Yuchung Cheng, and Neal Cardwell therefore implemented the clean solution: shift `epoch_start` forward by the idle gap so CUBIC picks up seamlessly where it left off.

Crucially, even that initial 2017 kernel patch carried a subtle bug that required a follow-up Linux commit about one week later: `tcp_cubic: do not set epoch_start in the future`. That second commit explained that tracking idle time inside `bictcp_cwnd_event()` is inherently imprecise because `epoch_start` is normally set at ACK processing time, not at packet send time. Reasoning that adding an extra state variable did not seem worth the trouble, the kernel authors simply clamped `epoch_start` so it could never be set in the future (preventing `bictcp_update()` from overflowing and again inflating `cwnd` too fast).

When CUBIC was ported to `quiche` in 2020, two critical things went wrong simultaneously. First, because QUIC runs in user space, `quiche` does not have TCP's kernel-level `CA_EVENT_TX_START` callback; instead, `cubic.rs` approximated the idle check inside `on_packet_sent()`, testing `if bytes_in_flight == 0` and adding `delta = now - self.last_sent_time` to `self.congestion_recovery_start_time` before updating `self.last_sent_time = now`. Second, `quiche` ported the original idle-shift logic without the week-later Linux safeguard against pushing the timestamp into the future—laying the exact trap that would fire whenever `bytes_in_flight` transiently hit zero on every round trip.

### Principle & Rule

- **Audit Upstream Commit Lineage and Cross-Layer Callback Semantics Before Porting:** Whenever porting an optimization from a reference kernel or spec into a different runtime layer, trace follow-up commits on the same lines and explicitly verify which event clocks (send-time vs. ACK-time) set and mutate each shared timestamp. *(Copying a single commit without its follow-up fixes—or substituting a send-path check for a kernel TX-start hook—silently breaks implicit temporal ordering invariants.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- 2017 Linux commit: `delta "t"` of `now - epoch_start` becomes arbitrarily large after app idle, inflating `bic_target` and slope, lower-bounding `ca->cnt` to `2` (delayed-ACK slow-start behavior), causing dangerous `1.5 x RTT` `cwnd` inflation when `slow_start_after_idle` is disabled.
- Jana Iyengar proposed resetting `epoch_start`; Neal Cardwell noted that recalculates a steep upward curve; Eric Dumazet, Yuchung Cheng, and Neal Cardwell shifted `epoch_start` forward by idle duration.
- Follow-up Linux commit ~1 week later (`tcp_cubic: do not set epoch_start in the future`) noted `bictcp_cwnd_event()` is imprecise because `epoch_start` is normally set at ACK processing time, not send time, and clamped it to avoid `bictcp_update()` overflow.
- 2020 `quiche` port runs in user space without TCP's `CA_EVENT_TX_START` callback, implementing `if bytes_in_flight == 0 { let delta = now - self.last_sent_time; self.congestion_recovery_start_time += delta; }` inside `cubic.rs::on_packet_sent()` without the follow-up future-timestamp guard.

**What we infer for engineering:**
- Even the Linux follow-up commit's shortcut ('let's simply not set `epoch_start` in the future' rather than tracking an extra state variable) shows how technical-debt shortcuts in one stack can become major bugs when another stack copies only the first half.
- Any protocol state variable written in one handler (ACK processing) and shifted in another (packet send) should carry an explicit ownership comment and monotonicity assertion.

*The cross-layer port audit checklist below is an original engineering template designed from the 2017 Linux-to-2020 `quiche` port postmortem.*

### Worked Example (Original Created Example): Kernel-to-User-Space Protocol Port Audit Checklist

- **Scenario:** You are porting a Linux TCP congestion control heuristic (like CUBIC RFC 9438 §4.2-12 or BBRv3) into a user-space Rust QUIC library.
- **Implementation:** Before merging the port, audit the upstream git log (`git log -S` / `Fixes:` trailers), map every kernel callback to its user-space trigger conditions, and enforce timestamp domain invariants (`boundary <= now`).

```text
PORT AUDIT CARD: RFC 9438 §4.2-12 (CUBIC Idle Epoch Shift)
1. Upstream commit history check:
   - Original patch : shift epoch_start by idle delta
   - Follow-up fix  : 'tcp_cubic: do not set epoch_start in the future'
   -> Rule: NEVER port a kernel commit without scanning git log for Fixes: trailers.
2. Callback equivalence check:
   - Linux hook     : CA_EVENT_TX_START (fires on app-idle TX restart)
   - User-space hook: on_packet_sent() (fires on EVERY packet, including ACK-clocked)
   -> Gap identified: bytes_in_flight == 0 also fires when cwnd == 2 pkts!
3. Timestamp writer/reader ownership:
   - Writer : on_ack_received() sets congestion_recovery_start_time = ack_time
   - Mutator: on_packet_sent() shifts boundary by idle delta
   -> Invariant: debug_assert!(recovery_start_time <= now);
```

- **Outcome:** Catches missing follow-up guards and send-vs-ACK clock mismatches during design review, preventing multi-year dormant livelocks.

### How to Apply Step by Step

1. Search the reference implementation's git history for all `Fixes:` or follow-up commits touching the function being ported.
2. Document every hook or callback that exists in the source runtime (e.g., `CA_EVENT_TX_START`) and list every extra condition under which the substitute hook in the target runtime (`on_packet_sent`) can fire.
3. Map which event handler sets each state timestamp (ACK time vs. send time) and verify that cross-handler arithmetic cannot violate ordering invariants (such as pushing a past boundary into the future).
4. Add `debug_assert!` or telemetry counters whenever a shifted boundary approaches or exceeds `now`.

- **Where to use:** Cross-layer ports of kernel networking algorithms, storage schedulers, or consensus timers into user-space libraries (Rust, Go, C++, DPDK, QUIC).
- **When NOT to use:** Greenfield algorithms derived directly from formal state machines where no legacy kernel callback assumptions are being translated.
- **Verification check:** Confirm the port PR explicitly references both the RFC section and all upstream Linux follow-up commits, and passes unit tests exercising ACK-time vs. send-time timestamp ordering.

### Trade-Offs

- **Clamping future timestamps (Linux follow-up shortcut) vs. storing exact activity state (`last_ack_time`)?** Clamping avoids adding one field to the struct and stops overflow, but leaves the underlying idle measurement inaccurate; storing `last_ack_time` adds one timestamp field while making the idle delta exact for both genuinely idle and minimum-`cwnd` flows.
- **Resetting `epoch_start` on resume vs. shifting `epoch_start` forward by idle duration?** Resetting is trivial to code but distorts CUBIC's concave/convex shape into a steep post-loss climb; shifting preserves the exact curve shape across idle gaps at the cost of needing an accurate idle-duration measurement.

### Common Mistakes & Anti-Patterns

- Porting a kernel patch verbatim from a single commit hash without checking `Fixes:` commits merged days or weeks later.
- Assuming a user-space send hook (`on_packet_sent`) has the exact same trigger semantics as a kernel socket TX-start callback (`CA_EVENT_TX_START`).

### Knowledge Connections

- **[confirms] philosophy-design** (information-hiding-and-leakage): Confirms Ousterhout's warning on hidden assumptions leaking across boundaries: `bictcp_cwnd_event()` implicitly relied on kernel callback timing that leaked and broke when translated to user-space `on_packet_sent()`.
- **[confirms] pragmatic-programmer** (while-you-are-coding): Illustrates 'Programming by Coincidence' from PRAG Ch. 7: porting an optimization without verifying why its precondition held in Linux TCP relied on coincidence across layers.

---

## 3. Anatomy of the Self-Perpetuating Minimum-cwnd Recovery Death Spiral

- **Original heading:** Where it breaks: the QUIC difference
- **URL:** https://software-engineering-brain.vercel.app/articles/cloudflare-quic-idle-death-spiral#self-perpetuating-recovery-trap

> **Plain idea:** Once a real loss pushes CUBIC into congestion avoidance at the two-packet `cwnd` floor, every ACK drains `bytes_in_flight` to zero; `on_packet_sent()` mistakes this congestion-limited pause for idle time, adds a full ~14 ms RTT instead of the ~0.2 ms processing gap, shoves `congestion_recovery_start_time` into the future, blocks `cwnd` growth, and repeats until scheduler jitter finally slips past the `<=` check.

### Full Theory & Reasoning

Understanding why this bug stayed hidden for years in high-speed production traffic requires pinpointing its exact three simultaneous preconditions. First, a real packet loss event must occur to initialize `congestion_recovery_start_time` (the recovery boundary). Second, the connection must have exited slow start and entered congestion avoidance—this explains why the trap never fires at connection start, because during slow start `congestion_recovery_start_time` is unset and CUBIC grows via the standard Reno-style ACK-based rule shared by all loss-based CCAs. Third, `cwnd` must collapse all the way to its minimum floor (two packets, 2,700 bytes) while the application has data ready to transmit a full window immediately on each ACK. Outside this minimum-`cwnd` regime, incoming ACKs rarely drain `bytes_in_flight` all the way to zero on every send, so the buggy branch rarely loops.

When all three conditions hold, the idle-period optimization flips into a self-fulfilling five-step death spiral. Step 1 (Send and ACK packets): the server transmits the entire two-packet window; one RTT (~14 ms) later, both packets are ACKed and `bytes_in_flight` drops to zero. Step 2 (False idle detection): immediately upon receiving those ACKs, the server sends the next two-packet burst, entering `on_packet_sent()`; seeing `bytes_in_flight == 0`, the code concludes the connection was application-idle even though it was strictly congestion-limited.

Step 3 (Inflated delta): the buggy branch computes `delta = now - last_sent_time`. Because `cwnd` holds only two packets, `last_sent_time` was recorded at the start of the previous RTT cycle—making `delta` roughly ~14 ms (the full RTT plus rounding errors), whereas the true idle gap between the last ACK arriving and the next send was effectively zero (~0.2 ms in Cloudflare's trap diagram). Adding this full RTT-sized delta aggressively shifts `congestion_recovery_start_time` forward, pushing it into the future. Step 4 (Perceived recovery): because the recovery boundary is now in the future, `in_congestion_recovery()` evaluates to `true` for every incoming ACK; processing the next ACK exits recovery and updates recovery start to the ACK timestamp (which is larger than `last_sent_time`), priming the very next send to shove the boundary into the future all over again.

Step 5 (Stagnation and stochastic escape): because CUBIC skips `cwnd` growth for any packet perceived to belong to a recovery period, `cwnd` stays glued at two packets—guaranteeing the pipe drains completely to zero on the next ACK and restarting the loop. This closed feedback cycle repeats for hundreds or thousands of round trips (999 flips in ~6.7 seconds in the failing trace) until accumulated micro-deviations from OS scheduler jitter and ACK-processing variance let the `<=` boundary check inside `in_congestion_recovery()` slip behind the next packet's send time, finally breaking the lock (around ~8,900 ms in the inspected `qlog` chart, too late to beat the 10-second timeout).

### Principle & Rule

- **Eliminate Self-Reinforcing Boundary Feedback Loops:** Never feed a cycle-length interval (`now - last_send`) into a state boundary that suppresses growth out of that cycle; verify that the condition triggering a boundary shift cannot re-trigger itself on every normal round trip. *(When a guard advances a suppression deadline by one full period every period, the system locks into a stable fixed-point livelock that only random timing jitter can break.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Three simultaneous preconditions required: a real loss event setting `congestion_recovery_start_time`, congestion avoidance running (not slow start, where `congestion_recovery_start_time` is unset and CUBIC uses Reno-style ACK growth), and `cwnd` collapsed to the two-packet floor with data ready to send.
- Five-step death spiral: (1) Send 2 pkts & receive ACKs after ~14 ms -> `bytes_in_flight = 0`; (2) `on_packet_sent()` misclassifies congestion-limited flow as idle; (3) `now - last_sent_time` produces ~14 ms RTT-inflated delta instead of effectively 0 (~0.2 ms in diagram), pushing `congestion_recovery_start_time` into the future; (4) `in_congestion_recovery()` returns true, ACK processing resets recovery start > `last_sent_time`; (5) CUBIC skips `cwnd` growth, keeping the 2-packet floor.
- The loop repeats for thousands of cycles until scheduler jitter and ACK processing variance let the `<=` boundary in `in_congestion_recovery()` slip behind the next packet's send time.

**What we infer for engineering:**
- This exact fixed-point failure explains why the test failed ~60% of the time rather than 100%: in ~40% of runs, either early loss didn't pin `cwnd` down to 2 packets right after slow-start exit, or scheduler jitter broke the `<=` tie early enough to complete the 10 MB transfer within 10 seconds.
- Any adaptive control loop that uses `in_flight == 0` as an idle proxy (for example, HTTP connection pool scalers or RPC concurrency limiters) is vulnerable to the exact same false-idle trap whenever its minimum window is small enough to drain within one RTT.

*The deterministic cycle trace below is an original numerical simulation reproducing Cloudflare's ~14 ms RTT death spiral step by step.*

### Worked Example (Original Created Example): Timestamp Trace of One Death-Spiral Cycle at 14 ms RTT

- **Scenario:** You want to reproduce the exact arithmetic pushing `congestion_recovery_start_time` into the future inside a deterministic unit test without needing live network jitter.
- **Implementation:** Drive a fake monotonic clock through one 2-packet send, an ACK 14.0 ms later, and the next send 0.2 ms after the ACK, printing `recovery_start_time` under the buggy formula vs. the fixed formula.

```text
t = 1000.0 ms : Send 2 pkts (cwnd = 2700 B). last_sent_time = 1000.0 ms
                recovery_start_time = 1000.0 ms (from prior loss)
t = 1014.0 ms : ACKs arrive for both pkts -> bytes_in_flight = 0
                ACK processing updates recovery_start_time = 1014.0 ms
t = 1014.2 ms : Next 2-pkt burst enters on_packet_sent() (bytes_in_flight == 0)

  [BUGGY: delta = now - last_sent_time]
    delta = 1014.2 - 1000.0 = 14.2 ms (full RTT!)
    recovery_start_time = 1014.0 + 14.2 = 1028.2 ms  <-- IN THE FUTURE (> 1014.2)!
    -> Next ACK at 1028.2 ms sees sent_time <= recovery_start_time -> NO cwnd growth!

  [FIXED: delta = now - max(last_ack_time, last_sent_time)]
    idle_start = max(1014.0, 1000.0) = 1014.0 ms
    delta = 1014.2 - 1014.0 = 0.2 ms (true processing gap)
    recovery_start_time = 1014.0 + 0.2 = 1014.2 ms  (or < next send)
    -> Next send lands ahead of boundary -> exits recovery -> cwnd grows!
```

- **Outcome:** Makes the livelock 100% reproducible in milliseconds inside a unit test with a simulated clock, eliminating reliance on flaky 10-second integration runs.

### How to Apply Step by Step

1. Write a deterministic simulated-clock unit test that sets all three preconditions: exited slow start, active `congestion_recovery_start_time`, and `cwnd` at its 2-packet floor.
2. Step the clock across 10 consecutive full-window send/ACK round trips with zero loss and verify `cwnd` strictly increases rather than remaining pinned.
3. Audit every `<=` or `>=` timestamp boundary check in recovery state machines to verify that no branch can advance a past boundary beyond `now`.
4. Separate 'congestion-limited pipe drained' from 'application-idle' explicitly in controller metrics so false-idle triggers are observable.

- **Where to use:** Unit testing and formal review of congestion controllers, recovery state machines, token buckets, and window-based flow-control protocols.
- **When NOT to use:** Systems without closed-loop window/in-flight feedback where timing thresholds cannot feed back into window suppression.
- **Verification check:** Confirm the simulated-clock unit test deterministically reproduces pinned `cwnd` on the pre-fix code and shows monotonic `cwnd` growth on the fixed code.

### Trade-Offs

- **Deterministic fake-clock unit tests vs. live loopback fault-injection integration tests?** Live loopback integration tests discover emergent multi-layer bugs nobody anticipated (like this 61% failure), whereas fake-clock unit tests pin the exact regression deterministically in milliseconds without jitter flakiness—mature stacks need both.
- **Allowing strict `<=` boundary comparisons vs. guarding against future boundaries at write time?** Preventing invalid future timestamps at write time eliminates an entire class of subtle equality/jitter traps in downstream `in_congestion_recovery()` checks rather than hoping comparison operators absorb drift.

### Common Mistakes & Anti-Patterns

- Equating `bytes_in_flight == 0` with 'application idle' without checking whether the sender was actually blocked on `cwnd` until the ACK just arrived.
- Relying on OS scheduler jitter to randomly break out of a state-machine livelock instead of enforcing temporal invariants.

### Knowledge Connections

- **[confirms] philosophy-design** (define-errors-out-of-existence): Confirms Ousterhout's principle: measuring idle from the true transition point (`max(last_ack_time, last_sent_time)`) defines the future-boundary error out of existence instead of patching around it.
- **[confirms] pragmatic-programmer** (concurrency): Reinforces PRAG Ch. 6 on temporal coupling: hidden assumptions about event ordering between asynchronous sends and ACKs create Heisenbugs whose visibility depends on scheduler jitter.

---

## 4. Anchoring Idle Duration to last_ack_time and Validating Full Bandwidth Recovery

- **Original heading:** The fix: measuring idle from the right moment & Validation
- **URL:** https://software-engineering-brain.vercel.app/articles/cloudflare-quic-idle-death-spiral#last-ack-time-fix-and-validation

> **Plain idea:** Adding `last_ack_time` to CUBIC state and computing `idle_start = cmp::max(cubic.last_ack_time, cubic.last_sent_time)` shrinks the false ~14 ms delta to the true ~0.2 ms processing gap, preserves full epoch-shifting when a connection is genuinely idle, and restores a 100% pass rate with 4–5 second downloads.

### Full Theory & Reasoning

The fix addresses the exact causal mismatch: idle time does not start when the previous packet was transmitted—it starts when `bytes_in_flight` actually transitioned to zero, which occurs when the last ACK was processed. Cloudflare's change adds a `last_ack_time` timestamp to CUBIC's state, updates it whenever ACKs arrive, and replaces `last_sent_time` in `on_packet_sent()` with `let idle_start = cmp::max(cubic.last_ack_time, cubic.last_sent_time);`. Guarded by `if idle_start < now`, the code computes `let delta = now - idle_start` and advances `r.congestion_recovery_start_time = Some(recovery_start_time + delta)`.

Using `cmp::max(last_ack_time, last_sent_time)` handles both regimes cleanly in a single expression. Under minimum-`cwnd` congestion-limited transfers, `last_ack_time` is far more recent than `last_sent_time` (the ACK just arrived ~0.2 ms ago), so `delta` reflects only the tiny host processing gap; the recovery boundary barely moves, the next sent packet lands cleanly ahead of it, `in_congestion_recovery()` exits, and `cwnd` resumes growing along the CUBIC curve. Conversely, for genuinely application-idle connections—where no data or ACKs have moved for seconds—both `last_ack_time` and `last_sent_time` lie far in the past, so the exact same expression captures the full idle gap and preserves RFC 9438 §4.2-12's epoch-shift protection against post-idle `cwnd` inflation.

Validation confirmed immediate and complete recovery. With the three-line fix applied, `quiche`'s testing suite returned to a 100% pass rate. In the post-fix `qlog` visualization, as soon as the 2-second loss window ends, `cwnd` climbs smoothly along the expected CUBIC curve and completes the 10 MB download in ~4–5 seconds instead of timing out at 10 seconds.

The authors also highlight an important interpretive detail in the validation plot: packet losses still appear near the end of the successful download, and those losses are completely expected and healthy. They happen because CUBIC has ramped up to saturate the router's allocated buffer—meaning the connection is once again utilizing 100% of available link bandwidth, the exact operational goal of a loss-based congestion controller.

### Principle & Rule

- **Measure Idle From the Last Activity Transition, Not Only Local Sends:** Compute idle gaps using `max(last_ack_time, last_sent_time)` guarded by `idle_start < now` so in-flight network wait time is never misclassified as application idleness while genuine multi-second pauses remain fully accounted for. *(The most recent of ACK arrival and packet send accurately timestamps when the pipe actually became empty, unifying congestion-limited and truly idle cases without extra branching.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Code change in `cubic.rs::on_packet_sent()`: add `last_ack_time` updated on ACK arrival, compute `let idle_start = cmp::max(cubic.last_ack_time, cubic.last_sent_time);`, guard with `if idle_start < now`, and shift `r.congestion_recovery_start_time = Some(recovery_start_time + delta)`.
- Old code diagram: recovery boundary advances one RTT per cycle, always landing on or ahead of next send; Fix diagram: boundary barely moves, next send lands ahead of it and `cwnd` grows.
- For genuinely idle connections, `last_ack_time` is far in the past, so the same expression captures the full idle duration and preserves the original epoch-shift behavior.
- Validation restored a 100% pass rate on the `quiche` test suite; `cwnd` grows along the expected CUBIC curve and the 10 MB download completes in ~4–5 seconds; end-of-connection losses are expected from fully utilizing the router's allocated buffer.

**What we infer for engineering:**
- Including `last_sent_time` inside `cmp::max(last_ack_time, last_sent_time)` rather than using `last_ack_time` alone also protects edge cases where packets were sent before any ACK was ever recorded or when a probe/retransmission occurred more recently than the last ACK.
- The explicit `if idle_start < now` guard also protects against non-monotonic clock edge cases or same-tick batched packet processing where `idle_start == now`.

*The Rust state-update snippet below adapts Cloudflare's exact `cubic.rs` fix alongside both unit-test assertions (minimum-`cwnd` recovery AND genuine multi-second idle preservation).*

### Worked Example (Original Created Example): Dual-Regime Verification of the `last_ack_time` Idle Delta Fix

- **Scenario:** You apply Cloudflare's `last_ack_time` patch to a QUIC CUBIC implementation and need to prove it breaks the minimum-`cwnd` trap without regressing RFC 9438 §4.2-12's protection after genuine 5-second app idle.
- **Implementation:** Track `last_ack_time` in `on_ack_received()`, compute `idle_start = cmp::max(last_ack_time, last_sent_time)` in `on_packet_sent()`, and test both a 0.2 ms ACK-clocked send and a 5,000 ms genuine app-idle resume.

```text
// Adapted from Cloudflare quiche cubic.rs fix + dual-regime invariants
fn on_ack_received(&mut self, now: Instant) {
    self.last_ack_time = Some(now);
}

fn shift_recovery_if_idle(&mut self, bytes_in_flight: usize, now: Instant) {
    if bytes_in_flight == 0 {
        if let Some(recovery_start_time) = self.congestion_recovery_start_time {
            let idle_start = std::cmp::max(self.last_ack_time, self.last_sent_time);
            if let Some(idle_start) = idle_start {
                if idle_start < now {
                    let delta = now - idle_start;
                    self.congestion_recovery_start_time = Some(recovery_start_time + delta);
                }
            }
        }
    }
    self.last_sent_time = Some(now);
}

// Invariant A (congestion-limited 2-pkt floor, 14ms RTT, 0.2ms gap):
//   delta == 0.2ms -> recovery boundary does NOT jump into future -> cwnd grows.
// Invariant B (genuinely idle for 5,000ms after last ACK):
//   delta == 5,000ms -> epoch shifts forward 5s -> no post-idle cwnd explosion.
```

- **Outcome:** Verifies both halves of the specification simultaneously: eliminates the recovery death spiral while keeping RFC 9438 §4.2-12 idle-inflation protection intact.

### How to Apply Step by Step

1. Add `last_ack_time: Option<Instant>` to the congestion controller state and update it inside the ACK-processing path.
2. Replace `last_sent_time` with `cmp::max(last_ack_time, last_sent_time)` whenever measuring idle duration upon `bytes_in_flight == 0`.
3. Guard subtraction with `if idle_start < now` to prevent negative duration panics or clock-skew artifacts.
4. Run both a post-collapse recovery test (expecting 100% pass rate and full link utilization) and a genuine multi-second idle-resume test (verifying no `cwnd` spike).

- **Where to use:** Any user-space QUIC/TCP CUBIC implementation (e.g., `quiche` derivatives) and any network protocol computing app-limited idle intervals without kernel TX-start notifications.
- **When NOT to use:** Non-window or model-based congestion controllers (such as pacing-driven BBR variants) that track app-limited periods explicitly via bandwidth-delivery samples rather than `epoch_start` shifting.
- **Verification check:** Confirm 100/100 runs pass the 30%-loss-then-zero-loss 10 MB download in ~4–5 s AND confirm a 5-second true-idle resume shifts `epoch_start` by ~5 s without inflating `cwnd`.

### Trade-Offs

- **Minimal `last_ack_time` tracking vs. full explicit app-limited state machine?** `last_ack_time` adds one `Option<Instant>` field and three lines of logic with zero runtime overhead, directly fixing the send-vs-ACK delta error; a full app-limited detector adds broader accuracy for partial-window bursts at higher state complexity.
- **Treating late-download packet loss as regression vs. expected buffer saturation?** For loss-based CCAs like CUBIC, late-flow buffer-fill losses prove full bandwidth utilization rather than a bug—failing tests on 'any loss after T=2s' would create false alarms unless scoped to recovery-pinning or throughput regressions.

### Common Mistakes & Anti-Patterns

- Deleting the idle-period epoch shift entirely to fix the death spiral—reintroducing the original 2017 post-idle `cwnd` inflation vulnerability.
- Asserting 'zero packet loss after T=2s' in a CUBIC validation test without recognizing that saturating the router buffer intentionally induces tail loss.

### Knowledge Connections

- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirms FSA2 Ch. 6: validation fitness functions must measure true operational goals (recovery to full bandwidth in 4–5 s) rather than naive proxy metrics (zero late buffer-saturation losses).
- **[confirms] philosophy-design** (modifying-existing-code): Illustrates surgical, design-preserving modification: adding `last_ack_time` fixes the root defect in three lines while keeping RFC 9438 §4.2-12 behavior intact.

---

## 5. Diagnostic Asymmetry, Subtle State Definitions, and Modular CCA Evolution (BBRv3)

- **Original heading:** Takeaways
- **URL:** https://software-engineering-brain.vercel.app/articles/cloudflare-quic-idle-death-spiral#systems-takeaways-and-modular-cca-evolution

> **Plain idea:** Weeks of `qlog` instrumentation and visualization yielded a three-line fix (one line of logic), underscoring three enduring systems truths: 'idle' is deceptive under small-window pipeline delays, minimum-`cwnd` corner cases hide from production averages, and modular CCA architecture lets Cloudflare harden CUBIC while simultaneously rolling out model-based BBRv3.

### Full Theory & Reasoning

Cloudflare closes the postmortem with three systems-engineering lessons that reach far beyond QUIC. First, 'idle' is far harder to define than it sounds: normal pipeline and round-trip delays at small windows look indistinguishable from idleness to simple predicates like `bytes_in_flight == 0`. Whenever an invariant depends on distinguishing 'waiting on the peer/network' from 'waiting on the application,' single-variable heuristics routinely fail at extremes.

Second, minimum-`cwnd` dynamics occupy a unique corner of the state space. At high speeds and healthy links, `bytes_in_flight` almost never hits zero between consecutive sends, rendering the bug completely invisible to throughput dashboards, load tests, and static reviews. Only deliberate stress into post-collapse recovery exposed it—a reminder that reliability engineering is disproportionately about the recovery transitions after extreme degradation, not just peak-throughput steady state.

Third, the ratio between diagnostic effort and final patch size in deep systems work is often extreme: weeks of instrumenting `qlog` traces, correlating state-machine transitions, and plotting timelines produced a three-line code change—essentially a single line of logic (`cmp::max(cubic.last_ack_time, cubic.last_sent_time)`). Evaluating debugging productivity by lines of code changed would invert reality; the real value was the observability and causal model that made a three-line fix obviously correct.

Finally, the fix was contributed upstream to `cloudflare/quiche`, and Cloudflare notes how `quiche`'s modular congestion control architecture pays strategic dividends: the same clean CCA abstraction that allowed isolating CUBIC against Reno also allows Cloudflare to experiment with, tune, and deploy its model-based BBRv3 implementation across a growing share of its production QUIC traffic.

### Principle & Rule

- **Keep Adaptive Control Policies Behind a Modular Seam:** Encapsulate congestion control and backoff algorithms behind a swappable interface so teams can run differential controls during incident triage and roll out next-generation policies (e.g., CUBIC to BBRv3) without rewriting transport plumbing. *(A clean algorithm seam accelerates both root-cause isolation (Reno vs. CUBIC in minutes) and long-term architectural evolution (gradual BBRv3 rollout).)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- 'Idle' is harder to define than it sounds; normal pipeline delays at small windows look like idleness to simple checks.
- Minimum-`cwnd` dynamics are a unique corner case—invisible at high speeds and only triggered after severe loss.
- After weeks of instrumenting `qlog`s and analyzing visualizations, the fix required just three lines of code ('basically one line of logic').
- The fix was contributed to `cloudflare/quiche`; Cloudflare also uses `quiche`'s modular congestion control design to experiment with and tune its model-based BBRv3 implementation, now enabled for a growing percentage of QUIC deployments.

**What we infer for engineering:**
- Modular algorithm seams pay double ROI: they are usually justified for future extensibility (BBRv3), yet they frequently pay for themselves first during emergency debugging by enabling instant A/B control swaps (Reno vs. CUBIC).
- Invest in rich domain-specific observability (like `qlog` event plots) before complex bugs strike—otherwise weeks of diagnosis stretch into months of blind guesswork.

*The modular CCA trait and observability hook blueprint below is an original synthesis illustrating how `quiche`-style modularity supports both differential debugging and BBRv3 rollout.*

### Worked Example (Original Created Example): Modular Congestion Controller Seam with Uniform qlog Telemetry

- **Scenario:** Your networking stack supports CUBIC today and plans to roll out BBRv3 while retaining Reno as a simple differential baseline for CI fault tests.
- **Implementation:** Define a shared `CongestionControlOps` trait whose wrapper automatically logs every state transition, `cwnd` delta, `bytes_in_flight`, and `last_ack_time` to `qlog` regardless of whether Reno, CUBIC, or BBRv3 is active.

```text
trait CongestionControlOps {
    fn on_packet_sent(&mut self, bytes_in_flight: usize, sent_bytes: usize, now: Instant);
    fn on_ack_received(&mut self, acked_bytes: usize, now: Instant);
    fn on_loss_detected(&mut self, now: Instant);
    fn cwnd(&self) -> usize;
    fn state_name(&self) -> &'static str;
}

// Shared wrapper emits uniform qlog state-transition + cwnd telemetry across:
// - Reno  (simple loss-based differential control in CI)
// - CUBIC (RFC 9438 default, hardened with last_ack_time)
// - BBRv3 (model-based canary rollout behind per-route config)
```

- **Outcome:** Every new algorithm inherits identical post-collapse CI gates and `qlog` plots automatically, cutting root-cause triage time and de-risking BBRv3 adoption.

### How to Apply Step by Step

1. Audit every predicate named `is_idle`, `is_empty`, or `is_quiescent` across latency-sensitive pipelines to confirm it cannot confuse peer/network wait with application idleness.
2. Keep adaptive policies (congestion control, retry, rate limiting) behind a clean runtime-selectable interface with a simple reference policy retained for differential testing.
3. Standardize structured event-timeline logging (`qlog` or equivalent) across all policy implementations so transitions and window floors are immediately plottable.
4. Protect engineering time for deep root-cause investigations even when the resulting diff is 1–3 lines; reward causal clarity and regression tests, not diff size.

- **Where to use:** Network stacks, distributed storage engines, proxies, and platform teams evolving adaptive control algorithms in production.
- **When NOT to use:** Single-use prototypes where abstracting multiple swappable control algorithms adds premature indirection.
- **Verification check:** Verify that switching between Reno, CUBIC, and BBRv3 requires only configuration (zero transport code edits) and produces identical `qlog` transition schemas.

### Trade-Offs

- **Modular trait/interface for CCAs vs. monomorphized/inlined single controller?** A modular CCA seam enables instant differential triage (Reno vs. CUBIC) and gradual BBRv3 rollout with negligible runtime cost in Rust (via enum dispatch or static traits), vastly outweighing minor boilerplate.
- **Investing weeks in custom visualization tools vs. ad-hoc text log grepping?** Text logs obscure millisecond-scale periodic oscillations across thousands of packets; building reusable `qlog` plots costs upfront engineering time but turns invisible feedback loops into obvious visual patterns.

### Common Mistakes & Anti-Patterns

- Hardcoding a single congestion or backoff algorithm into transport framing so differential controls cannot be swapped in during an outage.
- Under-investing in root-cause observability because a bug only reproduces under 'rare' collapse regimes.

### Knowledge Connections

- **[confirms] legacy-code** (the-seam-model): Confirms Feathers' Seam Model: `quiche`'s modular CCA seam made swapping Reno for CUBIC effortless for differential diagnosis and powers BBRv3 evolution.
- **[confirms] philosophy-design** (modules-should-be-deep): Confirms Ousterhout's deep-module ideal: hiding complex RFC 9438 / BBRv3 state machines behind a narrow transport callback interface keeps the rest of `quiche` clean.

---

## Diagrams & Visual Models

### Figure 1 (Inspected BLOG-3273 image10) — Zero-Loss Congestion Window Pinning and 999-Transition Rec* Band

- **What it shows:** Two stacked time-series charts from 0 to 10,000 ms: the top chart plots cumulative lost packets (rising to ~38 in 0-1,000 ms and plateauing flat at ~43 after a final 5-packet loss/PTO burst near ~2,400 ms); the bottom chart plots `cwnd`, `bytes_in_flight`, `ssthresh`, and `PTO` markers, showing a continuous pink `Rec*` recovery-oscillation band from ~2,400 ms to ~8,900 ms where `cwnd` stays flat near the 2,700-byte minimum before finally breaking free around ~8,900 ms and climbing toward ~80K bytes near ~9,800 ms.
- **How to read:** Read both panels vertically at the same timestamp on the x-axis (`Time (ms)`): after ~2,400 ms the top orange cumulative-loss line is completely flat (zero new losses), yet the bottom panel stays shaded pink (`Rec*`) with `cwnd` pinned at ~2.7 KB for ~6.5-6.7 seconds (999 transitions every ~14 ms) until jitter finally lets `cwnd` escape at ~8,900 ms—too late to complete the 10 MB download before 10,000 ms.
- **Key insight:** Comparing packet loss directly above `cwnd` proves instantly that the connection is not suffering ongoing network loss—it is trapped inside a self-inflicted recovery oscillation that only random jitter breaks.

```text
Packet Loss (Cumulative)
  43 |          .----[final 5-pkt loss + PTO @ ~2400ms]---------------------- (FLAT: 0 loss)
  30 |    ___---'
   0 +---|----------|----------|----------|----------|----------|------------> Time (ms)
         0        2000       4000       6000       8000      10000

Congestion Window (Bytes)
 80K |                                                           /
 40K |                                                          /  <- Escape too late
 20K |                                                         /      (~8900ms jitter)
2.7K |###|##########[======= Rec* : 999 flips every ~14ms =====]###############
   0 +---|----------|----------|----------|----------|----------|------------> Time (ms)
         0        2000       4000       6000       8000      10000
      [30% loss ]   [cwnd pinned at 2,700B floor despite 0% loss]
```

### Figure 2 (Inspected BLOG-3273 image3) — Linux TCP One-Shot Idle Shift vs. QUIC/quiche Endless Recovery Loop

- **What it shows:** A two-column comparison diagram contrasting Linux TCP (Correct) on the left—where `Idle Start -> Idle gap -> Idle End -> Fires ONCE (delta ~ 0.2ms)`—against QUIC / `quiche` (The Trap) on the right—where `Send 2 pkts -> ACKs arrive (flight = 0) -> Idle check fires -> delta ~ 14ms (!)` loops back continuously (`Repeats forever`), anchored by a bottom banner showing `Fix: delta = now - last_ack_time (~0.2ms)`.
- **How to read:** Compare the left and right execution paths: Linux TCP fires the idle shift once on a real idle gap, whereas `quiche` at minimum `cwnd` re-enters the idle branch after every two-packet ACK cycle with an RTT-sized ~14 ms delta; applying the bottom formula (`now - last_ack_time`) collapses the false 14 ms delta down to the true ~0.2 ms processing gap and breaks the loop.
- **Key insight:** Replacing `last_sent_time` with `max(last_ack_time, last_sent_time)` shrinks the per-RTT boundary shift by ~70x (~14 ms down to ~0.2 ms), destroying the feedback loop in one line of logic.

```text
     Linux TCP (Correct)           |            QUIC / quiche (The Trap)
  +------------------------+       |      +-------------------------------+  <----+
  |       Idle Start       |       |      |          Send 2 pkts          |       |
  +-----------+------------+       |      +---------------+---------------+       |
              | Idle gap           |                      v                       |
              v                    |      +-------------------------------+       |
  +------------------------+       |      |   ACKs arrive (flight = 0)    |       | Repeats
  |        Idle End        |       |      +---------------+---------------+       | forever
  +-----------+------------+       |                      v                       |
              |                    |      +-------------------------------+       |
              v                    |      |       Idle check fires        |       |
  +------------------------+       |      +---------------+---------------+       |
  |       Fires ONCE       |       |                      v                       |
  +------------------------+       |      +-------------------------------+       |
         delta ~ 0.2ms             |      |        delta ~ 14ms (!)       | ------+
                                   |      +-------------------------------+
  =================================================================================
                Fix: delta = now - max(last_ack_time, last_sent_time) (~0.2ms)
```

## After-Idle Handling Across Congestion Controllers Under Minimum-cwnd Recovery

| Implementation | Idle Detection Trigger | Idle Delta Formula / Guard | Behavior After 30% Early Loss (10 MB, 10 ms RTT) |
| --- | --- | --- | --- |
| Linux Kernel TCP CUBIC (2017 + follow-up) | Kernel `CA_EVENT_TX_START` / `bictcp_cwnd_event()` | Shifts `epoch_start` by idle gap + clamped so never set in future | Avoids post-idle `1.5 x RTT` inflation and prevents future `epoch_start` / `bictcp_update()` overflow |
| quiche CUBIC (buggy 2020 port) | `bytes_in_flight == 0` in `on_packet_sent()` | `now - last_sent_time` (~14 ms RTT) with no future-boundary guard | ~60% (61%) fail 10 s timeout; pinned at 2,700 B floor with 999 recovery flips in ~6.7 s |
| quiche CUBIC (2026 `last_ack_time` fix) | `bytes_in_flight == 0` in `on_packet_sent()` | `now - max(last_ack_time, last_sent_time)` (~0.2 ms gap) with `idle_start < now` | 100% pass rate; smooth CUBIC recovery in ~4–5 s while preserving genuine idle epoch-shift |
| quiche Reno (differential control) | No CUBIC epoch-shift mechanism | Standard Reno ACK-based additive increase | 100% pass rate; recovers cleanly after T=2 s and finishes 10 MB download in ~5 s |

## Impact on Foundational Books (2026 Evidence)

- **[CONFIRMS] philosophy-design#information-hiding-and-leakage** (2026-05-12): Confirms Ousterhout's analysis of temporal and cross-layer leakage: porting Linux CUBIC's idle optimization into user-space `quiche` broke because an implicit kernel assumption (ACK-time vs. send-time callbacks) leaked across the runtime boundary.
- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-05-12): Confirms PRAG Ch. 4: severe post-collapse fault injection (30% packet loss for 2 s), structured state-transition tracing (`qlog`), and invariant guards (`idle_start < now`) catch state-space livelocks invisible to happy-path benchmarks and static review.
- **[UPDATES] legacy-code#characterization-tests** (2026-05-12): Extends Feathers' characterization approach to transport protocols in 2026: pairing a differential sibling control (Reno 100% pass rate vs. CUBIC ~60% timeout) with `qlog` transition plots rapidly isolates ported state-machine bugs.
- **[CONFIRMS] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-05-12): Confirms FSA2 Ch. 6: aggregate throughput dashboards hide tail-recovery defects; continuous reliability fitness functions must deliberately drive controllers to their minimum floor and verify recovery within SLA.
