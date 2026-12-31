# Reference Article Sections for `network-partition-timeout-audit`

- Original source: https://blog.janestreet.com/how-recurring-network-maintenance-exposed-6-bugs/

## 1. Host Topology, Dual DNS Paths, and Shared Ephemeral Port Budgets

- **Original heading:** Background: the cast of characters
- **URL:** https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs#dual-dns-paths-and-host-resources

> **Plain idea:** Every Kafka support box packed dozens of relay and monitor processes (79 on one host) that resolved hostnames through two completely separate DNS stacks—one throttled via glibc and one unthrottled via raw UDP—while all processes competed for the same 28,232 box-wide ephemeral ports.

### Full Theory & Reasoning

Jane Street runs frequent weekend network maintenance in which a cabinet can lose connectivity for 15 to 25 minutes. Their internal Kafka support tier—specifically Kafka relays (which copy messages across Kafka clusters) and consumer-group monitors (which track consumer-group progress)—is designed to tolerate these partitions and reconnect automatically once the switch returns. Instead, across several months in 2026, recurring maintenance triggered segfaults, leaks of hundreds of thousands of sockets, and half-million-connection TCP crashes, exposing six bugs across glibc, Jane Street's OCaml socket library, Async, their Kafka client, and an internal job runner.

Understanding why partitions broke this tier starts with host density and connection churn. Jane Street runs dozens of Kafka relays and consumer-group monitors per host—79 on the box examined in one incident. Each process maintains pools of live connections to many upstream and downstream brokers while continuously refreshing broker metadata and re-resolving hostnames as cluster membership and leadership shift. Even during calm operation, a single host holds thousands of sockets and emits a steady stream of DNS lookups.

Crucially, OCaml processes at Jane Street routinely resolve hostnames through two independent code paths inside the same binary: (1) the glibc resolver via `{Core,Async}_unix` (`Unix.Host.getbyname` and friends, invoking glibc's `gethostbyname_r` on the Async worker thread pool), and (2) `dns-lib`, an in-house OCaml DNS client used by their service-discovery layer and other systems, which allocates its own UDP sockets and talks to nameservers directly.

Those two paths behave completely differently under DNS blackouts because of two asymmetric resource boundaries. First, after an earlier maintenance incident where blocked DNS lookups starved the entire Async thread pool and crashed monitoring servers, Async added a DNS throttle capping glibc lookups at half the thread pool—so unreachable DNS causes glibc lookups to queue cleanly instead of starving other work, whereas `dns-lib` bypasses that throttle completely. Second, Linux ephemeral ports are a box-wide resource controlled by the kernel default `net.ipv4.ip_local_port_range = 32768 60999`: just 28,232 ports shared across every process on the host. Once exhausted, any `bind(0.0.0.0:0)` immediately fails with `EADDRINUSE`.

### Principle & Rule

- **Map Every Parallel Code Path and Shared Host Quota:** Before assuming a client tier is partition-resilient, inventory every independent path performing the same I/O (such as dual DNS stacks), verify whether throttles cover all of them, and compute per-process budgets against host-wide kernel pools. *(A safeguard protecting only one code path (like Async's half-pool glibc DNS throttle) leaves unthrottled sibling paths free to saturate host-wide resources (`ip_local_port_range`) and destabilize every co-located process.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Weekend network maintenance can isolate a cabinet for 15 to 25 minutes; internal Kafka infrastructure is expected to survive partitions and reconnect.
- Six bugs were found across glibc, Jane Street's OCaml networking/socket library, Async, their Kafka client, and a job runner; two had existed for more than a decade.
- Kafka relays copy messages between clusters and consumer-group monitors track consumer-group progress; dozens run per host (79 on the host in one incident).
- A single OCaml process routinely uses both DNS paths: glibc via `{Core,Async}_unix` (`Unix.Host.getbyname` -> `gethostbyname_r` on Async thread pool behind a half-pool DNS throttle) and unthrottled in-house `dns-lib` (direct UDP sockets).
- Default kernel ephemeral port range `net.ipv4.ip_local_port_range = 32768 60999` provides 28,232 ports shared across all processes on the host; exhaustion makes `bind(0.0.0.0:0)` fail with `EADDRINUSE`.

**What we infer for engineering:**
- Whenever a process embeds two libraries solving the same concern (such as glibc resolver plus a custom async DNS client), global resilience policies like concurrency throttles or circuit breakers must be enforced at the service/host boundary rather than assumed from one library's guardrails.
- Co-locating 79 connection-heavy support processes on one machine amplifies shared kernel table contention (`ip_local_port_range`, conntrack, socket memory) nonlinearly during correlated failure events.

*The host-scope resource budget audit script below is an original creation translating Jane Street's background architecture check into a repeatable pre-deployment Linux audit.*

### Worked Example (Original Created Example): Host-Wide Ephemeral Port & Co-Location Budget Audit

- **Scenario:** You plan to pack ~80 microservice workers or Kafka relays onto a shared Linux host and need to verify whether correlated DNS or outbound retries can exhaust host-wide ephemeral ports during a 20-minute network partition.
- **Implementation:** Read the kernel ephemeral port range, divide by co-located process count and per-query fan-out (e.g., 3 parallel nameservers), and compare against each DNS/network library's concurrency cap and per-process `RLIMIT_NOFILE`.

```text
#!/usr/bin/env bash
set -euo pipefail
read -r LOW HIGH < /proc/sys/net/ipv4/ip_local_port_range
PORTS=$((HIGH - LOW + 1))
PROCS="${1:-79}"
NS_FANOUT="${2:-3}"
PER_PROC=$((PORTS / PROCS))
MAX_CONCURRENT_QUERIES=$((PER_PROC / NS_FANOUT))

echo "Host ephemeral ports : ${PORTS} (${LOW}-${HIGH})"
echo "Co-located processes : ${PROCS}"
echo "Budget per process   : ${PER_PROC} sockets"
echo "Max parallel DNS reqs: ${MAX_CONCURRENT_QUERIES} per proc (at ${NS_FANOUT}x nameserver fan-out)"
echo "Verify ALL DNS/socket paths enforce concurrency <= $((MAX_CONCURRENT_QUERIES / 2))"
```

- **Outcome:** Immediately surfaces that 28,232 ports across 79 processes allows only ~358 ports/process (~119 concurrent 3-nameserver DNS lookups) before box-wide `EADDRINUSE` cascades begin.

### How to Apply Step by Step

1. Inventory all code paths in a binary that perform DNS resolution or open outbound sockets (standard libc/runtime resolver plus any custom UDP/DNS or service-discovery client).
2. Verify every path is bounded by an explicit concurrency throttle or semaphore sized to the host's shared resource pool, not just one library's internal thread pool.
3. Compute host-wide budgets for `net.ipv4.ip_local_port_range` divided by peak co-located process count and per-request fan-out (e.g., querying 3 nameservers concurrently).
4. Document how each path fails under a 25-minute DNS blackout (queue growth vs. immediate error vs. port exhaustion) before running dense multi-process hosts.

- **Where to use:** High-density Linux hosts running dozens of connection-heavy daemons (Kafka relays, proxies, sidecars, monitoring collectors) that rely on dynamic service discovery and DNS.
- **When NOT to use:** Single-process hosts with static IP endpoints or short-lived batch jobs where co-located ephemeral-port contention cannot occur.
- **Verification check:** Confirm every DNS/socket library in the process binary is listed in an architecture inventory with a proven upper bound on concurrent unbound/bound sockets strictly below `(ephemeral_ports / max_processes_per_host) * 0.5`.

### Trade-Offs

- **Throttling blocking DNS lookups vs. allowing unthrottled async UDP DNS?** Throttling glibc DNS to half the worker pool prevented thread-pool starvation during outages, but shifted unbounded demand into a recovery-time queue—while leaving `dns-lib` unthrottled prevented thread starvation at the cost of exhausting host-wide UDP ephemeral ports.
- **Packing dozens of relays onto one large host vs. isolating across smaller nodes/network namespaces?** High host density improves hardware utilization and simplifies fleet management, but collapses the blast-radius boundary for shared kernel resources like `ip_local_port_range` (28,232 ports across 79 processes).

### Common Mistakes & Anti-Patterns

- Assuming a concurrency throttle on the default libc/runtime resolver protects the process when a second in-house DNS library bypasses that throttle.
- Sizing resource budgets per process while ignoring host-wide shared kernel pools (`net.ipv4.ip_local_port_range`) during correlated partition retries.

### Knowledge Connections

- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Confirms FSA2 Ch. 22: hidden shared-resource bottlenecks across co-located components are high-impact architectural risks that remain invisible until correlated failure scenarios exercise them.
- **[confirms] pragmatic-programmer** (concurrency): Reinforces PRAG Ch. 6 on making shared resources and concurrency boundaries explicit across all execution paths.

---

## 3. Act II: Socket-Then-Bind FD Leaks Under Box-Wide Ephemeral-Port Exhaustion

- **Original heading:** Act II: The file-descriptor leak
- **URL:** https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs#socket-bind-leak-and-ephemeral-ports

> **Plain idea:** When 79 co-located processes queried 3 nameservers in parallel during a partition, they hit the host's 28,232 ephemeral UDP port ceiling; every failed `bind(0.0.0.0:0)` threw `EADDRINUSE` without closing the freshly created UDP socket, leaking ~345,000 unbound sockets that never healed until restart.

### Full Theory & Reasoning

Act I explained how `res_init` crashed under FD pressure, but not what exhausted file descriptors. During the May maintenance, host monitoring answered that question: consumer-group monitors climbed past 90% of their 32,768 FD limit without crashing. Inspecting one process (`pid 44126`) with `lsof` showed 30,607 open descriptors—30,469 of them UDP sockets (`lsof -P -p 44126 | rg UDP | wc -l`). Crucially, `lsof` displayed them as bare `sock` entries with `protocol: UDP`: sockets that had been created via `socket()` but never successfully bound.

Tracing those unbound UDP sockets uncovered Bug #2 in Jane Street's OCaml socket library. The library performed a two-step initialization—allocating `let file_descr = socket ~kind:SOCK_DGRAM` and then calling `Core_unix.bind file_descr ~addr:bind_to`—with no exception handler closing `file_descr` if `bind` raised. Whenever `bind` failed with `EADDRINUSE`, the exception propagated out and orphaned one open UDP file descriptor. Jane Street proved and regression-tested the leak completely offline using a small `LD_PRELOAD` shim that intercepted `bind(0.0.0.0:0)` on UDP sockets and returned `-1` with `errno = EADDRINUSE`. Under the shim, a monitor leaked sequentially (`fd=20`, `fd=21`, `fd=22`, ..., `fd=100`), whereas after closing on failure it recycled `fd=20` indefinitely. `bpftrace` identified `dns-lib` as the exact caller creating these sockets—the very same library that called `res_init` in Act I.

Box-wide `sar` telemetry from May 9, 2026 UTC revealed how the host ran out of ports in the first place. During the partition, bound UDP sockets (`sar udpsck`) slammed into a flat ceiling of 24,835—against the kernel's 28,232 ephemeral-port range (`32768..60999`)—and sat there second after second. Simultaneously, total socket objects (`totsck`) surged past 580,000 because `sar udpsck` counts only bound sockets present in the UDP table while orphaned unbound UDP sockets still appear in the `totsck` residual (`total - TCP - UDP - raw`). At recovery, TCP sockets spiked briefly (the recovery herd examined in Act III). Afterward, TCP and bound UDP drained back to baseline, yet total sockets settled onto an unhealed plateau of 354,195—about 345,000 above the pre-incident baseline of 9,497—and remained frozen there two days later until the processes were restarted.

Simple division showed why the exhaustion happened so easily: ~28,232 ephemeral ports divided across ~79 Kafka support processes leaves only ~358 ports per process. Because `dns-lib` queries 3 nameservers in parallel per lookup, modest concurrent query load per process quickly drains the shared host pool; once drained, every subsequent `bind(0.0.0.0:0)` fails with `EADDRINUSE`—confirmed directly in syslog (`"DNS query failed" (addr 127.0.0.1:53) (Unix.Unix_error "Address already in use" bind "((fd 20) (addr (ADDR_INET 0.0.0.0 0)))")`)—turning port exhaustion into a runaway per-process FD leak that ultimately starved `res_init` and triggered Act I's glibc segfault.

### Principle & Rule

- **Acquire-Then-Configure Must Roll Back Atomically on Error:** Wrap every multi-step OS resource setup (`socket` → `setsockopt` → `bind` → `connect`) in an unconditional unwind/RAII guard that closes the descriptor on any exception, and verify the failure path directly with `LD_PRELOAD` or mock-syscall fault injection. *(Under resource pressure, transient failures like `EADDRINUSE` repeat thousands of times per minute—turning a single missing `close()` on an error path into a permanent, self-reinforcing FD leak.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- During May maintenance, consumer-group monitors exceeded 90% of their 32,768 FD limit; `lsof -P -p 44126` found 30,607 total FDs including 30,469 bare unbound `sock` UDP descriptors.
- Socket library created `socket ~kind:SOCK_DGRAM` then called `Core_unix.bind`; if `bind` raised `EADDRINUSE`, `file_descr` was never closed.
- Reproduced offline with an `LD_PRELOAD` shim returning `EADDRINUSE` on UDP `bind(0.0.0.0:0)` (leaking `fd=20..100` vs. recycling `fd=20` after fix); `bpftrace` identified `dns-lib` as the caller.
- Box-wide `sar` on 2026-05-09 UTC: bound UDP (`udpsck`) hit a flat ceiling of 24,835 against 28,232 ephemeral ports; `totsck` exceeded 580,000; post-recovery plateau stayed at 354,195 (~345,000 above 9,497 baseline) two days later until processes restarted.
- ~28k ports / ~79 processes ≈ 358 ports/process; `dns-lib` queries 3 nameservers in parallel. Syslog captured `Unix.Unix_error "Address already in use" bind "((fd 20) (addr (ADDR_INET 0.0.0.0 0)))"` on `127.0.0.1:53`.

**What we infer for engineering:**
- Monitoring only protocol-specific counters like `sar udpsck` or `ss -u` misses leaked unbound sockets completely; alerting must also track `totsck` residual (`totsck - tcpsck - udpsck - rawsck`) and per-process `/proc/<pid>/fd` counts.
- Because `EADDRINUSE` on ephemeral-port exhaustion triggers leaks that never self-heal after connectivity returns, a single unpatched error path can leave a fleet silently degraded days after an incident appears 'resolved'.

*The failure-atomic socket helper and `LD_PRELOAD` verification snippet below are original creations demonstrating Jane Street's fix and deterministic FD-recycling check.*

### Worked Example (Original Created Example): Failure-Atomic `socket`+`bind` Wrapper Tested With an `LD_PRELOAD` `EADDRINUSE` Shim

- **Scenario:** You own a networking library creating ephemeral UDP sockets for DNS or RPC and want to guarantee zero FD leaks when the host runs out of ephemeral ports.
- **Implementation:** Wrap `bind` (and every setup call after `socket()`) in an exception handler that closes the fd before re-raising. Compile a tiny `LD_PRELOAD` shared library intercepting UDP wildcard `bind()` to return `EADDRINUSE` and assert the process recycles the exact same fd number across 100 failed attempts.

```text
(* Failure-atomic OCaml socket creation + bind *)
let create_and_bind_udp ~bind_to =
  let fd = Core_unix.socket ~domain:PF_INET ~kind:SOCK_DGRAM ~protocol:0 () in
  try
    Core_unix.bind fd ~addr:bind_to;
    fd
  with exn ->
    (try Core_unix.close fd with _ -> ());
    raise exn

/* Deterministic offline fault-injection check (fail_udp_bind.c): */
/* gcc -shared -fPIC fail_udp_bind.c -o fail_udp_bind.so -ldl      */
/* LD_PRELOAD=./fail_udp_bind.so ./service_test                    */
/* Expect: fd=20, fd=20, fd=20 ... (recycled) — NEVER fd=20..100!  */
```

- **Outcome:** Eliminates unbound UDP socket leaks under port exhaustion and turns a rare partition-only failure into a sub-second local CI check.

### How to Apply Step by Step

1. Audit every `socket()`, `open()`, or `pipe()` call in libraries and wrappers to ensure any subsequent failure (`bind`, `connect`, `setsockopt`, `fcntl`) unconditionally closes the descriptor before propagating the error.
2. Write a lightweight `LD_PRELOAD` (or syscall-mocking) test that forces `EADDRINUSE` on `bind(0.0.0.0:0)` and verifies that open FD count stays constant and fd numbers recycle.
3. Track both bound protocol counters (`sar udpsck`/`tcpsck`) AND total-minus-bound residual (`totsck - tcpsck - udpsck - rawsck`) so bare unbound sockets trigger alerts immediately.
4. When an unexplained FD growth occurs in production, pair `lsof -P -p <pid>` (to distinguish bound vs. bare `sock` entries) with `bpftrace` on socket creation to attribute the exact caller.

- **Where to use:** Custom networking libraries, DNS clients, RPC transports, and high-churn UDP/TCP services running on Linux.
- **When NOT to use:** Managed runtimes using strictly RAII/scoped socket constructors where acquisition and binding are already encapsulated in a verified unwind-safe constructor (still verify via fault test if wrapping native FFI).
- **Verification check:** Under an `LD_PRELOAD` shim failing 1,000 consecutive UDP wildcard binds with `EADDRINUSE`, confirm `/proc/<pid>/fd` count increases by 0 and the same fd integer is reused on every attempt.

### Trade-Offs

- **Reusing a single bound UDP socket/mux per client vs. creating a fresh ephemeral UDP socket per DNS query?** Per-query ephemeral sockets add source-port randomization (helping against DNS spoofing), but multiply ephemeral-port consumption by `concurrent_queries × nameservers × processes`, risking box-wide `EADDRINUSE` during outages.
- **Expanding `ip_local_port_range` vs. fixing the leak and bounding concurrency?** Widening the kernel ephemeral range (e.g., to ~55k ports) only buys minutes against an unthrottled retry storm and zero protection against a socket leak; fixing resource cleanup and bounding/coalescing DNS demand solves the root cause.

### Common Mistakes & Anti-Patterns

- Leaving a bare `socket()` followed by `bind()` outside a `try ... with` / `defer` / RAII guard because `bind(0.0.0.0:0)` 'rarely fails' in normal operation.
- Assuming a process healed after connectivity returns without checking post-incident `totsck` or `/proc/<pid>/fd` baselines for persistent plateaus.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Directly confirms PRAG Ch. 4 ('Finish What You Start'): the function that allocates an OS resource must deallocate it on every exit path, including exceptions.
- **[extends] legacy-code** (the-seam-model): Uses dynamic linker interception (`LD_PRELOAD`) as an OS-level Link Seam to inject `EADDRINUSE` deterministically without modifying application code or simulating a real network outage.

---

## 4. Act III: Non-Cancelling Retries, 14-Year DNS Timeout Blind Spot, and the 474k TCP Herd

- **Original heading:** Act III: The thundering herd
- **URL:** https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs#non-cancelling-timeouts-and-tcp-herd

> **Plain idea:** After fixing glibc and the socket leak, July maintenance triggered a 474,033-connection TCP surge in 31 seconds at recovery: the Kafka retry loop timed out without cancelling attempts, Async's `Tcp.connect_sock` had stopped timing out DNS lookups in 2012, and the same retry storm likely drove May's unthrottled `dns-lib` UDP burst.

### Full Theory & Reasoning

With the glibc and socket-library fixes rolled out, July's scheduled maintenance produced a completely different crash: two Kafka relays died outright hitting their 32,768 FD limit (`Unix.Unix_error "Too many open files" getpwuid_r 16429`). Box-wide `sar` telemetry showed no persistent leak residual—proving the UDP leak fix worked—and TCP connections collapsed near zero during the 24-minute partition (while orange bound-UDP counts ticked up slightly from DNS retries). Then, the instant the switch came back at 07:46:14, TCP connections exploded from 429 to a peak of 474,033 in just 31 seconds before draining ~10 minutes later.

Three interacting mechanisms turned a normal reconnect into a massive thundering herd. First, Kafka brokers have a 'purgatory' where certain requests block waiting for a condition or timeout, and ordered responses head-of-line block that socket; to avoid stalling other requests, Jane Street's Kafka client pool (`obtain_connection`) reuses an idle connection (`Doubly_linked.remove_first t.idle_connections`) or opens a brand-new connection per blocking request, explicitly documenting that it relies on callers not keeping too many blocking requests outstanding. Second (Bug #4), the client's retry loop wrapped attempts in `Timeout.with_timeout ~time_source timeout deferred`, which returned `` `Timeout `` to the caller without cancelling the underlying `deferred`—leaving every 'abandoned' connection attempt alive in the background. Third (Bug #3), `Async_unix.Tcp.connect_sock` resolved DNS via `where_to_connect.remote_address ()` before starting its `timeout` and `interrupt` timers (`>>= fun address -> let timeout = Time_source.Event.after ...`). Monorepo archaeology traced this to a January 2012 Async refactoring splitting out `connect_sock_gen` for Unix sockets—a 14-year-old accidental regression never noticed in calm conditions because DNS normally responds fast.

Together, the three behaviors predicted the exact incident telemetry down to the percent. During the partition (07:22:19 to 07:46:14 = 1,435 seconds), each failed request cycle lasted ~80 seconds (~18 cycles across the outage), and each relay hosted ~1,500 consumer groups. Multiplying 18 × 1,500 predicted ~27,000 abandoned connection attempts queued behind the Async DNS throttle per relay. Actual service logs on two surviving relays recorded 27,898 and 27,786 connection attempts, and host monitoring recorded 27,927 and 28,099 open file descriptors right after recovery. Roughly 10 minutes later, the connections drained sharply—matching Kafka's `connections.max.idle.ms` default of 600 seconds. The exact same mechanism explained the brief 'TCP herd at recovery' bump buried in May's `sar` graph (peaking at 249,288 and staying above 200,000 for ~25 seconds), which nobody had noticed amid the UDP leak because it did not push any process over its FD limit.

This retry storm also yielded the strongest retrospective explanation for Act II's open mystery: what generated May's huge UDP demand? Broker-hostname lookups go through the `{Core,Async}_unix` glibc path behind Async's DNS throttle (capped at half of the 50-thread pool), so during a partition they queue rather than growing without bound and cannot explain the scale of May's UDP/ephemeral-port surge. Instead, Jane Street's Kafka clients replace static bootstrap lists with an in-house 'metadata server' (a small OCaml service mapping topics to brokers), located through their service-discovery layer—which uses the unthrottled `dns-lib` path (building its own UDP sockets and querying 3 nameservers in parallel directly). Because the bootstrapper lacked in-flight request caching (Bug #5), concurrent retries for the same endpoint each fired their own metadata-server and unthrottled `dns-lib` lookup. With 28,232 host-wide ephemeral ports shared across ~79 Kafka support processes (~358 ports/process) and 3 parallel nameserver queries per `dns-lib` lookup, unthrottled concurrent lookups can readily drain the shared pool. A prescient `CR-someday` code comment in the bootstrapper had already warned: 'Cache pending requests so that concurrent requests don't get sent to the metadata server multiple times looking for the same information, crowding the server.' The author explicitly caveats that unlike the directly verified TCP branch, they are less certain about this UDP half because they could not directly verify or pin down May's UDP demand after the fact (marking it as a dashed amber path in the causal diagram).

### Principle & Rule

- **Every Timeout Must Span DNS, Cancel Work, and Coalesce Retries:** Start connection deadlines before name resolution, propagate cancellation tokens/aborts into underlying async operations when a retry times out, and deduplicate (singleflight) concurrent discovery lookups for the same endpoint. *(Uncancelled retries accumulate silently behind throttles during partitions and detonate as recovery-time thundering herds, while uncoalesced discovery retries multiply fan-out by active consumer groups.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- July maintenance: two relays crashed with `Unix.Unix_error "Too many open files" getpwuid_r 16429` after hitting their 32,768 FD limit.
- 24-minute partition (07:22:19 to 07:46:14 = 1,435s); at 07:46:14 recovery, box-wide TCP connections jumped from 429 to 474,033 within 31 seconds and drained ~10 minutes later (matching Kafka's `connections.max.idle.ms` default of 600s).
- Kafka client pool (`obtain_connection`) opens a new connection per blocking request to avoid head-of-line blocking from broker 'purgatory'; retry loop `Timeout.with_timeout` does not cancel the underlying `deferred`.
- `Async_unix.Tcp.connect_sock` resolves `where_to_connect.remote_address ()` before starting `timeout` and `interrupt`; traced to a January 2012 refactoring extracting `connect_sock_gen` for Unix sockets (14 years unnoticed).
- Quantitative match: 1,435s / ~80s cycle ≈ 18 cycles × ~1,500 consumer groups = 27,000 predicted vs. 27,898 and 27,786 logged attempts and 27,927 and 28,099 open FDs on two surviving relays. Explains May's TCP herd bump (249,288 peak, >200,000 for ~25s, missed because it did not breach any process's FD limit).
- Likely May UDP cause (explicitly flagged as less certain retrospective inference, unverified after the fact): broker lookups use the throttled glibc path (half of the 50-thread Async pool) so they queue instead of exploding UDP; instead, metadata-server discovery uses unthrottled `dns-lib` (3 parallel nameservers, sharing 28,232 ephemeral ports across ~79 processes ≈ ~358 ports/process) without in-flight request caching, matching an existing `CR-someday` comment warning about duplicate concurrent lookups.

**What we infer for engineering:**
- Because POSIX/glibc `gethostbyname_r` / `getaddrinfo` cannot be interrupted mid-call from userspace, covering DNS with a timeout requires two layers: racing the deadline against resolution so the caller returns on time AND checking the deadline/cancellation flag after DNS eventually completes so a stale result never opens a TCP socket.
- Every `CR-someday` / `TODO` comment describing concurrency amplification ('crowding the server') is a pre-registered incident hypothesis—teams should periodically audit such comments on hot retry/bootstrap paths.

*The deadline-covering connect + singleflight discovery pattern below is an original creation illustrating how to eliminate Bugs #3, #4, and #5 simultaneously.*

### Worked Example (Original Created Example): End-to-End Cancellable Connect (Covering DNS) + Singleflight Endpoint Discovery

- **Scenario:** A Kafka relay with 1,500 consumer groups must reconnect cleanly after a 25-minute DNS blackout without accumulating zombie TCP attempts or hammering service discovery.
- **Implementation:** Pass a single deadline/cancellation context into both discovery (deduplicated via an in-flight map keyed by endpoint) and `connect_with_dns_timeout`, re-checking cancellation immediately after DNS returns so late libc resolutions never dial a TCP socket.

```text
// 1. Singleflight discovery cache (eliminates Bug #5 fan-out)
async function resolveMetadata(endpoint, signal) {
  if (!inFlight.has(endpoint)) {
    const p = dnsLibLookupAndFetch(endpoint).finally(() => inFlight.delete(endpoint));
    inFlight.set(endpoint, p);
  }
  return raceWithAbort(inFlight.get(endpoint), signal);
}

// 2. Timeout starts BEFORE DNS and aborts late completions (fixes Bugs #3 & #4)
async function connectWithDeadline(host, port, timeoutMs) {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(new Error('connect deadline')), timeoutMs);
  try {
    const addr = await raceWithAbort(resolveHostGlibc(host), ac.signal);
    if (ac.signal.aborted) return null; // Critical: discard late non-cancellable glibc result
    return await dialTcp(addr, port, { signal: ac.signal });
  } finally {
    clearTimeout(timer);
  }
}
```

- **Outcome:** Even across a 24-minute partition, 1,500 consumer groups share 1 in-flight discovery lookup and leave 0 zombie connect attempts queued to open TCP sockets at recovery.

### How to Apply Step by Step

1. Trace your networking client's `connect()` implementation line by line to confirm the deadline timer starts BEFORE DNS resolution (`getaddrinfo` / `gethostbyname`), not only around `connect(2)`.
2. After any non-cancellable blocking call (like libc DNS) resolves, check whether the caller's deadline/cancellation flag already fired before opening a socket or returning it to a connection pool.
3. Audit every retry loop (`with_timeout`, `Promise.race`, `select`) to ensure timeouts pass an abort/interrupt signal into the underlying attempt rather than merely abandoning the future.
4. Add singleflight / in-flight request coalescing to bootstrap and service-discovery lookups so N concurrent retries for the same cluster endpoint issue 1 network/DNS query.
5. Enforce a hard cap on connection-pool size per broker (rather than relying on callers being 'well-behaved') so abnormal latency never turns into unbounded FD growth.

- **Where to use:** Every RPC, database, HTTP, or Kafka client library that performs retries, connection pooling, or dynamic broker/service discovery.
- **When NOT to use:** Fire-and-forget idempotent telemetry where dropping late work is irrelevant and concurrency is already strictly bounded by a fixed-size worker pool.
- **Verification check:** Simulate a 5-minute blackholed DNS server (dropping UDP/53 packets), run 50 retry cycles across 100 logical clients, then restore DNS and assert outbound TCP connections spike to <=100 (never 5,000) and discovery queries stay coalesced at 1 per endpoint.

### Trade-Offs

- **Hard-capping connection pool size vs. opening unbounded connections to avoid head-of-line blocking?** An unbounded pool prevents Kafka purgatory head-of-line blocking during normal bursts, but turns any timeout/cancellation bug into instant FD exhaustion (27,927 FDs per relay); a generous hard cap with fast-fail backpressure protects process liveness.
- **Coalescing in-flight discovery lookups (singleflight) vs. isolated per-caller lookups?** Singleflight collapses 1,500× retry amplification down to 1 lookup, but requires careful handling so one caller's short timeout does not cancel the shared lookup for other callers waiting with longer budgets.

### Common Mistakes & Anti-Patterns

- Implementing `with_timeout` as a pure race (`Promise.race` / `Deferred.any`) that returns a timeout error while letting the underlying connection attempt keep running forever.
- Assuming a high-level `connect_timeout` parameter covers DNS resolution without verifying where the timer actually starts in the networking library.

### Knowledge Connections

- **[updates] arch-hard-parts** (managing-distributed-workflows): Shows a concrete 2026 production failure mode of distributed retries without cancellation: abandoned attempts turn a 24-minute partition into a 474,033-socket recovery herd.
- **[confirms] philosophy-design** (information-hiding-and-leakage): Confirms APOSD Ch. 5: an accidental refactor that silently changes a function's timeout contract leaks catastrophic complexity to every caller 14 years later.

