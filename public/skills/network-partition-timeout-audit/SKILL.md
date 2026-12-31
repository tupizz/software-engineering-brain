---
name: network-partition-timeout-audit
description: "Use when reviewing or hardening network clients, Kafka/RPC libraries, connection pools, or service-discovery code against DNS blackouts and network partitions. Audits end-to-end timeout coverage (including DNS resolution), active cancellation on retry timeouts, singleflight discovery coalescing, failure-atomic socket+bind cleanup, and shared host ephemeral-port budgets."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "How recurring network maintenance exposed 6 bugs (Adam Yi (Core Services) · Jane Street, 2026-10-02)"
  source_sections: "Sec. 1: Host Topology, Dual DNS Paths, and Shared Ephemeral Port Budgets; Sec. 3: Act II: Socket-Then-Bind FD Leaks Under Box-Wide Ephemeral-Port Exhaustion; Sec. 4: Act III: Non-Cancelling Retries, 14-Year DNS Timeout Blind Spot, and the 474k TCP Herd"
  domain: "systems-reliability"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/network-partition-timeout-audit"
  raw_url: "https://software-engineering-brain.vercel.app/skills/network-partition-timeout-audit/SKILL.md"
---

# Network Partition Timeout, Cancellation & Socket-Safety Audit

> Source: **How recurring network maintenance exposed 6 bugs (Adam Yi (Core Services) · Jane Street, 2026-10-02)** — Sec. 1: Host Topology, Dual DNS Paths, and Shared Ephemeral Port Budgets; Sec. 3: Act II: Socket-Then-Bind FD Leaks Under Box-Wide Ephemeral-Port Exhaustion; Sec. 4: Act III: Non-Cancelling Retries, 14-Year DNS Timeout Blind Spot, and the 474k TCP Herd.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Ensure every network timeout starts before DNS resolution, actively cancels or discards late completions, coalesces concurrent discovery lookups, and closes sockets atomically on any setup error.

## Workflow checklist

Progress:
- [ ] Step 1: Inventory every DNS resolution path inside the binary (libc/runtime resolver plus any custom UDP/DNS or discovery library) and verify concurrency throttles cover all of them.
- [ ] Step 2: Inspect `connect()` implementations to verify deadline timers start BEFORE DNS resolution (`remote_address` / `getaddrinfo`), and re-check cancellation after blocking libc DNS calls return so stale results never open TCP sockets.
- [ ] Step 3: Audit every retry loop (`with_timeout`, `Promise.race`, `select`) to confirm expired attempts propagate cancellation and clean up connection state instead of running orphaned in the background.
- [ ] Step 4: Add in-flight request coalescing (singleflight) to service-discovery and broker-bootstrap lookups so N concurrent retries for the same endpoint issue 1 lookup.
- [ ] Step 5: Wrap every multi-step OS setup (`socket` → `setsockopt` → `bind` → `connect`) in an unconditional unwind/RAII guard that closes the descriptor on `EADDRINUSE` or any exception.
- [ ] Step 6: Enforce a hard ceiling on per-broker connection pool growth and verify host-wide ephemeral port headroom (`ip_local_port_range / co_located_processes / nameserver_fanout`).

## Structural blueprint

```text
Partition-Safe Client Pipeline:
  [Retry Loop w/ Deadline + AbortSignal]
     ├─> Discovery Bootstrap (Singleflight in-flight map -> 1 lookup/endpoint)
     ├─> Bounded DNS Path (ALL paths throttled; timer starts BEFORE DNS)
     │     └─> Post-DNS abort check (late libc result discarded, never dials)
     ├─> Failure-Atomic Socket Setup (socket -> bind -> connect inside unwind guard)
     └─> Capped Connection Pool (hard max FDs + fast-fail backpressure)
Host Budget: max_concurrent_udp_sockets << (ip_local_port_range / procs_per_host)
```

## Gotchas & LLM anti-patterns

- A `connect_timeout` that starts only after `getaddrinfo()`/`gethostbyname()` returns—allowing DNS blackouts to hang connection attempts forever and queue a recovery thundering herd.
- Using `with_timeout` as a passive race without cancelling the underlying async operation, leaving thousands of zombie connection attempts accumulating per partition cycle.
- Throttling glibc DNS on a worker pool while a second custom UDP DNS library (`dns-lib`) runs unthrottled and exhausts all 28,232 host ephemeral ports.
- Forgetting to close a newly allocated UDP socket when `bind(0.0.0.0:0)` throws `EADDRINUSE`, causing a leak that never heals after connectivity returns.
- Leaving 'TODO / CR-someday: cache pending discovery requests' unaddressed on retry-heavy bootstrap paths.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run a blackhole-DNS integration test (drop UDP/53 for 5 minutes under 50 retry cycles, then restore) confirming zero TCP connection surge above active client count, 1 coalesced discovery query per endpoint, and zero FD leaks under an `LD_PRELOAD` `EADDRINUSE` bind shim.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When asking an AI coding agent to add retries, timeouts, or socket helpers, explicitly require it to trace whether the underlying library's timeout covers DNS resolution, wire cancellation through every layer, and generate a deterministic fault-injection test—otherwise models default to passive `Promise.race`/`with_timeout` wrappers and unguarded `socket()`+`bind()` pairs.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs#dual-dns-paths-and-host-resources
- Interactive section: https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs#socket-bind-leak-and-ephemeral-ports
- Interactive section: https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs#non-cancelling-timeouts-and-tcp-herd
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs.md
- Original primary source: https://blog.janestreet.com/how-recurring-network-maintenance-exposed-6-bugs/
