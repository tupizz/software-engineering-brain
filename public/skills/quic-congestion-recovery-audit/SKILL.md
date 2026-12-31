---
name: quic-congestion-recovery-audit
description: "Use when debugging flaky post-loss recovery timeouts, porting kernel congestion controllers (CUBIC/RFC 9438, BBR) to user-space QUIC/HTTP/3 stacks, or auditing window-based controllers for false-idle livelocks. Produces post-collapse fault-injection tests, qlog + differential Reno/CUBIC isolation, and safe `max(last_ack_time, last_sent_time)` timestamp boundaries."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "When \"idle\" isn't idle: how a Linux kernel optimization became a QUIC bug (Esteban Carisimo and Antonio Vicente · Cloudflare, 2026-05-12)"
  source_sections: "Sec. 1: The Minimum-cwnd Recovery Anomaly and Differential Isolation via qlog + Reno; Sec. 2: From Linux TCP CUBIC's 2017 Idle Epoch Shift to the 2020 User-Space quiche Port; Sec. 3: Anatomy of the Self-Perpetuating Minimum-cwnd Recovery Death Spiral; Sec. 4: Anchoring Idle Duration to last_ack_time and Validating Full Bandwidth Recovery; Sec. 5: Diagnostic Asymmetry, Subtle State Definitions, and Modular CCA Evolution (BBRv3)"
  domain: "systems-reliability"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/quic-congestion-recovery-audit"
  raw_url: "https://software-engineering-brain.vercel.app/skills/quic-congestion-recovery-audit/SKILL.md"
---

# Post-Collapse Congestion Recovery & Idle-Boundary Audit

> Source: **When "idle" isn't idle: how a Linux kernel optimization became a QUIC bug (Esteban Carisimo and Antonio Vicente · Cloudflare, 2026-05-12)** — Sec. 1: The Minimum-cwnd Recovery Anomaly and Differential Isolation via qlog + Reno; Sec. 2: From Linux TCP CUBIC's 2017 Idle Epoch Shift to the 2020 User-Space quiche Port; Sec. 3: Anatomy of the Self-Perpetuating Minimum-cwnd Recovery Death Spiral; Sec. 4: Anchoring Idle Duration to last_ack_time and Validating Full Bandwidth Recovery; Sec. 5: Diagnostic Asymmetry, Subtle State Definitions, and Modular CCA Evolution (BBRv3).
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never infer application idleness from `bytes_in_flight == 0` at send time alone; anchor idle deltas to `max(last_ack_time, last_sent_time)` guarded by `idle_start < now`, and gate every congestion controller on post-collapse minimum-`cwnd` recovery tests.

## Workflow checklist

Progress:
- [ ] Step 1: Add a CI post-collapse recovery test that injects severe early packet loss (e.g., 30% for 2 s on a 10 ms RTT link) to drive `cwnd` to its minimum floor, stops loss completely, and asserts download completion within SLA.
- [ ] Step 2: Instrument structured protocol traces (`qlog`) capturing packet loss, ACK arrivals, `cwnd`, `bytes_in_flight`, and congestion state transitions, and flag any zero-loss recovery oscillation whose period matches RTT.
- [ ] Step 3: Run the identical fault profile against a simpler sibling baseline (e.g., Reno vs. CUBIC) via a modular CCA seam to separate algorithm-specific bugs from shared transport or harness defects.
- [ ] Step 4: When porting kernel optimizations (like Linux `tcp_cubic`), inspect upstream git history for `Fixes:` follow-up commits and audit send-time vs. ACK-time ownership of every shifted boundary timestamp.
- [ ] Step 5: Measure idle duration from `let idle_start = cmp::max(last_ack_time, last_sent_time);` with an `if idle_start < now` guard so ACK-clocked minimum-window sends record only the true host gap (~0.2 ms) instead of a full RTT (~14 ms).
- [ ] Step 6: Add deterministic fake-clock unit tests covering both regimes: (a) 10 consecutive minimum-`cwnd` ACK cycles proving monotonic `cwnd` growth, and (b) a genuine multi-second idle pause proving epoch-shift protection remains intact.

## Structural blueprint

```text
1. Fault-Injection Gate (CI)
   0..2s: 30% loss (force cwnd -> 2-pkt floor) | 2s..end: 0% loss -> assert SLA + 0 zero-loss recovery flips
2. Triage & Isolation
   qlog timeline (loss vs cwnd vs state flips) + sibling control swap (Reno vs CUBIC)
3. Timestamp Invariant Audit (on_packet_sent + on_ack_received)
   idle_start = max(last_ack_time, last_sent_time)
   if idle_start < now { recovery_start_time += now - idle_start }
   assert!(recovery_start_time <= now)  // never push boundary into future
4. Dual-Regime Fake-Clock Unit Tests
   - Congestion-limited floor (0.2ms gap, 14ms RTT) -> cwnd grows every RTT
   - Genuine app-idle (5,000ms gap) -> epoch shifts 5s, no post-idle cwnd spike
```

## Gotchas & LLM anti-patterns

- Equating `bytes_in_flight == 0` at send time with application idleness—at a two-packet minimum `cwnd`, every single RTT drains the pipe to zero even under continuous backlogged downloads.
- Copying an upstream Linux kernel optimization commit without checking week-later `Fixes:` commits (such as `tcp_cubic: do not set epoch_start in the future`).
- Relying only on steady-state throughput tests or static code review, which never enter the minimum-`cwnd` post-collapse state space where the trap lives.
- Deleting the idle epoch-shift logic entirely instead of anchoring it to `last_ack_time`, which reintroduces RFC 9438 §4.2-12 post-idle `cwnd` inflation (`1.5 x RTT`).
- Failing CUBIC validation tests on expected late-connection losses caused by healthy saturation of the router's buffer at full bandwidth.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run 100 consecutive post-collapse loss-injection trials confirming 100% pass rate (download completing in ~4–5 s with zero post-loss recovery oscillations in `qlog`), plus fake-clock unit tests proving both minimum-`cwnd` growth and genuine multi-second idle epoch shifting.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When asking an AI coding agent to port a Linux kernel algorithm or RFC heuristic into Rust/Go user space, explicitly require it to fetch upstream `Fixes:` commits, list every callback clock mismatch (`CA_EVENT_TX_START` vs. `on_packet_sent`), and generate a fake-clock unit test exercising the minimum-window boundary.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/cloudflare-quic-idle-death-spiral#minimum-cwnd-collapse-symptom
- Interactive section: https://software-engineering-brain.vercel.app/articles/cloudflare-quic-idle-death-spiral#linux-cubic-idle-optimization-and-quiche-port
- Interactive section: https://software-engineering-brain.vercel.app/articles/cloudflare-quic-idle-death-spiral#self-perpetuating-recovery-trap
- Interactive section: https://software-engineering-brain.vercel.app/articles/cloudflare-quic-idle-death-spiral#last-ack-time-fix-and-validation
- Interactive section: https://software-engineering-brain.vercel.app/articles/cloudflare-quic-idle-death-spiral#systems-takeaways-and-modular-cca-evolution
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/cloudflare-quic-idle-death-spiral.md
- Original primary source: https://blog.cloudflare.com/quic-death-spiral-fix/
