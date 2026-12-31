---
name: deterministic-fault-injection-triage
description: "Use when investigating Linux production crashes, FD leaks, socket surges, or silent resource-limit regressions across application, runtime, libc, and systemd layers. Combines per-second host telemetry (`sar`, `lsof`, `bpftrace`), quantitative hypothesis prediction, `/proc/<pid>/limits` parity checks, and offline deterministic fault injection (`setrlimit`, `LD_PRELOAD`, single-thread pool pinning)."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "How recurring network maintenance exposed 6 bugs (Adam Yi (Core Services) · Jane Street, 2026-10-02)"
  source_sections: "Sec. 2: Act I: An 11-Year-Old glibc `res_init` Bug Triggered Across Two Libraries; Sec. 3: Act II: Socket-Then-Bind FD Leaks Under Box-Wide Ephemeral-Port Exhaustion; Sec. 5: The 8× Systemd FD Limit Drop, Full 6-Bug Causal Graph, and Layered Fixes; Sec. 6: Six Enduring Reliability Engineering Lessons From a Multi-Layer Postmortem"
  domain: "systems-reliability"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/deterministic-fault-injection-triage"
  raw_url: "https://software-engineering-brain.vercel.app/skills/deterministic-fault-injection-triage/SKILL.md"
---

# Quantitative Multi-Layer Outage Triage & Deterministic Fault Injection

> Source: **How recurring network maintenance exposed 6 bugs (Adam Yi (Core Services) · Jane Street, 2026-10-02)** — Sec. 2: Act I: An 11-Year-Old glibc `res_init` Bug Triggered Across Two Libraries; Sec. 3: Act II: Socket-Then-Bind FD Leaks Under Box-Wide Ephemeral-Port Exhaustion; Sec. 5: The 8× Systemd FD Limit Drop, Full 6-Bug Causal Graph, and Layered Fixes; Sec. 6: Six Enduring Reliability Engineering Lessons From a Multi-Layer Postmortem.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Prove every root-cause hypothesis by predicting observed counts/timings quantitatively, checking host-wide limits and source one layer below your code, and reproducing failures deterministically offline via targeted syscall/limit fault injection.

## Workflow checklist

Progress:
- [ ] Step 1: Collect per-process and host-scope baselines first: `/proc/<pid>/limits` (check for silent systemd vs. `/etc/security/limits.d` drops), `lsof -P -p <pid>` (distinguish bound sockets from bare unbound `sock` entries), and 1-second `sar` socket history (`totsck`, `tcpsck`, `udpsck`, plus residual).
- [ ] Step 2: Use `bpftrace` on socket/FD creation syscalls to attribute leaking descriptors to the exact library or call stack.
- [ ] Step 3: Inspect the exact deployed source version one layer below application code (libc, runtime, init system) instead of assuming an online bug signature (e.g., an already-fixed CVE/Bugzilla ID) matches your crash.
- [ ] Step 4: Write an explicit quantitative prediction from your hypothesis (e.g., `outage_duration / retry_cycle * logical_workers` and idle drain duration) and verify it against logs, FD counts, and telemetry cliffs—discarding any theory that fails the math.
- [ ] Step 5: Build an offline deterministic reproducer without needing a real outage: use `setrlimit(RLIMIT_NOFILE)` for `EMFILE` paths, an `LD_PRELOAD` shim for `EADDRINUSE`/syscall errors, and 1-thread worker-pool pinning for per-thread state corruption.
- [ ] Step 6: Separate directly verified causal paths from retrospective inferences in the postmortem, and sweep historical coredump archives + fleet configs for the same signature.

## Structural blueprint

```text
Leaf-to-Root Systems Triage Loop:
  1. Capture Evidence  : coredump/GDB + /proc/<pid>/limits + lsof (bare vs bound) + 1s sar residual
  2. Quantify Theory   : Predict exact count & drain timing (must match logs + FDs)
  3. Inspect Layer -1  : Read exact deployed libc/async/systemd source (don't stop at web matches)
  4. Pin & Fault-Inject: setrlimit(RLIMIT_NOFILE) | LD_PRELOAD bind=EADDRINUSE | max_num_threads=1
  5. Walk Up the DAG   : Ask 'what caused the FD pressure / demand surge / limit drop?'
  6. Fleet Sweep       : Grep historical coredumps + audit all runners/reboot-pending hosts
```

## Gotchas & LLM anti-patterns

- Stopping at the first leaf fix (e.g., patching a segfault or restarting a leaking daemon) without asking what drove the upstream FD pressure or retry surge.
- Accepting a matching web Bugzilla stack trace without confirming whether that fix is already present in your deployed libc/kernel version.
- Trusting 1-minute metric averages that completely hide 25–31 second recovery thundering herds or brief ephemeral-port ceiling hits.
- Treating a large-looking limit like `32,768` as healthy without checking whether a systemd migration silently cut it from `262,144`.
- Relying solely on `sar udpsck` to detect UDP leaks—orphaned unbound sockets never enter the UDP table and appear only in `totsck` residual.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Verify that the triage artifact includes a verified numerical prediction matching observed telemetry within ~10%, a passing local deterministic fault-injection reproducer that fails before the fix and passes after, and a fleet-wide `/proc/<pid>/limits` parity check.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When pairing with an AI agent on a tricky Linux crash or leak, never let it stop at the first web-searched bug match—ask it to compute a quantitative back-of-the-envelope check against your logs and write a 15-line `setrlimit` or `LD_PRELOAD` reproducer so every hypothesis is proven experimentally.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs#glibc-res-init-segfault
- Interactive section: https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs#socket-bind-leak-and-ephemeral-ports
- Interactive section: https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs#silent-limit-regression-and-causal-chain
- Interactive section: https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs#six-systems-reliability-lessons
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs.md
- Original primary source: https://blog.janestreet.com/how-recurring-network-maintenance-exposed-6-bugs/
