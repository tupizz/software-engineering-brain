# ART-31 · How recurring network maintenance exposed 6 bugs

> How routine 15–25 minute weekend partitions cascaded across glibc, an OCaml socket library, Async, a Kafka client, and a systemd job-runner migration—exposing two decade-old bugs.

- **Author / Organization:** Adam Yi (Core Services) · Jane Street
- **Published:** 2026-10-02
- **Track:** Systems Reliability
- **Original Source:** https://blog.janestreet.com/how-recurring-network-maintenance-exposed-6-bugs/
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs
- **Verification Proof:** 10/10 independent Q&A · Ledger 18/21 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Internal Kafka relays and consumer-group monitors designed to survive routine 15–25 minute cabinet network maintenance began segfaulting in April, leaking ~345k unbound UDP sockets in May, and crashing under a 474,033-connection TCP thundering herd in July—each failure hiding a deeper upstream defect until all six interacting bugs were uncovered.
- **Target audience:** Site reliability engineers, systems and networking engineers, distributed-systems architects, backend developers writing retry/timeout logic, and infrastructure teams managing Linux host limits and service migrations.
- **Central argument:** Severe production incidents rarely stem from a single broken line; they emerge when latent, multi-layer defects—non-cancelling timeouts, timeouts that exclude DNS, non-atomic setup/teardown, unthrottled duplicate discovery lookups, and silent OS resource-limit drops—converge under partition stress. Untangling such chains requires modeling resources at their true sharing scope, validating hypotheses with exact quantitative predictions, and testing failure paths deterministically via targeted fault injection.
- **Progression:** Following the real chronological order of discovery from leaves to root, the report introduces the host/DNS architecture, then traces Act I (April glibc `sock_eq` segfault from an 11-year-old `res_init` bug), Act II (May 345k unbound UDP socket leak under box-wide ephemeral-port exhaustion), Act III (July 474k TCP thundering herd from non-cancelling retries and a 14-year-old Async DNS-timeout regression, plus the likely unthrottled `dns-lib` metadata-discovery cause for May), explains why failures surfaced in April (systemd migration cutting FD soft limits 8× from 262,144 to 32,768), unifies the full 6-bug causal graph and layered fixes, and distills six enduring reliability lessons.

### How to Explain to Humans

Think of it as a detective story with six dominoes stacked across five layers of software—from your app down to glibc and systemd. Every weekend maintenance briefly muted DNS. A retry storm hit two different DNS paths: one queued 27,000 abandoned TCP attempts per relay that all stampeded open at recovery, and the other burned through all 28,232 shared UDP ephemeral ports on the host, leaking 345,000 sockets. Both had been lurking for years, hidden by a huge 262k file-descriptor cushion—until a silent systemd migration cut that cushion by 8× to 32k, slamming processes into the ceiling and triggering an 11-year-old glibc crash.

### How LLMs Should Operationalize This

Use this incident as a canonical checklist whenever auditing network clients, async runtimes, or OS-level service migrations: verify that connection timeouts start before DNS resolution and propagate cancellation to in-flight work; coalesce concurrent discovery lookups; make multi-step setup (`socket`+`bind`, resolver re-init) failure-atomic; model host-shared quotas (`ip_local_port_range`) alongside per-process limits (`RLIMIT_NOFILE`); verify resource-limit parity across init/job-runner migrations; and validate root-cause hypotheses with exact back-of-the-envelope numbers plus deterministic local fault injection (`setrlimit`, `LD_PRELOAD`, 1-thread scheduling).

## Core Principles

- **A Timeout Without Coverage and Cancellation Is a Deferred Leak:** A deadline only bounds resource consumption if it starts before every blocking phase (including DNS resolution) and actively cancels or discards late completions so abandoned attempts never open connections or consume sockets after the caller moved on.
- **Make Multi-Step Setup Failure-Atomic and Fault-Inject Directly:** Multi-step resource/state setup (`socket` then `bind`, tearing down resolver state before rebuilding) must clean up or preserve valid state on partial failure—and be tested deterministically with local fault injection (`setrlimit`, `LD_PRELOAD`, single-thread scheduling) instead of waiting for real outages.
- **Make Every Root-Cause Hypothesis Predict a Concrete Number:** A plausible narrative becomes high-confidence engineering proof only when back-of-the-envelope math predicts exact observed counts and timings (such as 18 cycles × 1,500 groups ≈ 27,000 attempts and a 600s idle drain) and falsifies competing explanations.
- **Model Resources at Their True Sharing Scope:** Per-process headroom hides host-wide bottlenecks: 79 individually reasonable processes sharing 28,232 ephemeral UDP ports leave only ~358 ports each, making host-level per-second telemetry (`sar`) essential to diagnose aggregate exhaustion.
- **Decade-Old Widely Deployed Code Still Has Untested Failure Paths:** Mature libraries like glibc and core concurrency primitives can harbor 11- to 14-year-old defects that calm conditions never trigger; always inspect one layer below application code rather than assuming foundational code is infallible.
- **Redundancy Buys Slack to Chase Root Causes Past the Leaves:** When incidents are survivable, teams avoid panic-patching symptoms at the leaves and can trace multi-act failure chains all the way to upstream retry storms and silent infrastructure limit regressions.

---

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

## 2. Act I: An 11-Year-Old glibc `res_init` Bug Triggered Across Two Libraries

- **Original heading:** Act I: The segfaults
- **URL:** https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs#glibc-res-init-segfault

> **Plain idea:** During April maintenance, processes crashed inside glibc's `sock_eq` on a null pointer because a 2015 glibc commit failed to zero `_u._ext.nscount` when tearing down resolver state; when `dns-lib` called `res_init` under FD exhaustion and failed midway, the next `Async_unix` lookup on the same OS thread segfaulted.

### Full Theory & Reasoning

In April, multiple Kafka relays and consumer-group monitors dumped core during maintenance with an identical stack trace: `caml_unix_gethostbyname` (`gethost.c:161`) → `gethostbyname_r@@GLIBC_2.2.5` → `_nss_dns_gethostbyname_r` → `gethostbyname3_context` → `__res_context_search` → `__res_context_querydomain` → `__res_context_query` → `__res_context_send` → `SIGSEGV` in `sock_eq (a1=0x7fffca3ffdcc, a2=0x0)` at `res_send.c:1453` when reading `a2->sin6_family`. glibc had dereferenced a null nameserver address pointer.

The root cause lay in glibc's legacy ABI-preserving resolver structure. Because the public `statp->nsaddr_list[]` array is typed `sockaddr_in` (IPv4 only) and cannot change layout without breaking old binaries, glibc lazily maintains a separate side-allocated array `statp->_u._ext.nsaddrs[]` of `sockaddr_in6 *` pointers with its own counter `statp->_u._ext.nscount`. On every send, `__res_context_send` re-validates this extended copy against the public list, assuming that whenever `_u._ext.nscount != 0`, every pointer up to `nscount` is non-null. Yet GDB revealed `statp->nscount = 3` and `statp->_u._ext.nscount = 3` while `statp->_u._ext.nsaddrs[0..2]` were all `0x0`. A tempting web match—glibc bug 23005 (identical crash site in `sock_eq` / `res_send.c` when `__res_context_send` failed allocation)—turned out to be a red herring because its fix had already shipped in glibc 2.28, which Jane Street already ran.

Digging deeper traced the real defect to a 2015 glibc commit affecting glibc 2.22 through 2.43 that replaced the `_u._ext.nsinit` cache-valid flag with `_u._ext.nscount`. The commit deleted `if (free_addr) statp->_u._ext.nsinit = 0;` from `__res_iclose`, but never added the matching reset of `_u._ext.nscount`. When `res_init` runs on an already-initialized thread, it first tears down the old state via `__res_iclose(&_res, true)`—freeing and nulling `nsaddrs[]` while leaving `nscount = 3`—and then calls `__res_vinit(&_res, 1)` to rebuild it. If `__res_vinit` fails (for instance, `fopen("/etc/resolv.conf")` returning `EMFILE` under FD exhaustion or `malloc` failing under memory pressure), `res_init` returns with corrupted half-torn-down per-thread state, guaranteeing a segfault on the next `gethostbyname` on that OS thread.

Even though `{Core,Async}_unix` normally never calls `res_init`, `dns-lib` calls glibc's `res_init` to parse `/etc/resolv.conf` despite performing DNS resolution in OCaml. The crash therefore required a three-step cross-library sequence on the same OS thread: (1) `Async_unix` (`Unix.Host.getbyname`) initializes `_res` via a normal lookup, (2) `dns-lib` calls `res_init` under FD/memory pressure so `__res_vinit` fails and corrupts `_res`, and (3) `Async_unix` runs another glibc lookup on that same thread. In production, Async spreads `In_thread` jobs across a 50-thread pool, making step 3 landing on the poisoned thread a matter of luck. Jane Street reproduced it deterministically in C (`gethostbyname` → `setrlimit(RLIMIT_NOFILE, cur=3)` → `res_init()` → `gethostbyname`) and in OCaml by lowering `RLIMIT_NOFILE` between lookups (`Core_unix.RLimit.set Core_unix.RLimit.num_file_descriptors { old_limit with cur = Limit 3L }`, causing `Dns_lib.resolve` to return `Error "DNS: No nameservers found! Check /etc/resolv.conf"` while corrupting `_res`) and pinning the Async pool to one thread via `ASYNC_CONFIG='((max_num_threads 1))'`, deterministically producing `Segmentation fault (core dumped)` (`EXIT STATUS 139`). Without pinning to one thread (`./repro.exe`), the second `Unix.Host.getbyname` runs on a different worker thread and simply returns `None` (`("async result 2" (async_result2 ()))`) without crashing. Their upstream patch shipped in glibc 2.44 (making `res_init` handle failure gracefully instead of leaving a half-initialized resolver behind), and searching internal coredump history revealed the exact same `sock_eq`/`libresolv` crash had been silently hitting trading apps, research jobs, other infrastructure, and even Chrome for years.

### Principle & Rule

- **Preserve Invariants Across Re-Initialization Failure Paths:** Never mutate or free live state before validating/building its replacement unless teardown atomically resets every dependent invariant (counters and pointers together), and verify suspected library bugs against your deployed source version rather than trusting web search signatures. *(Split teardown/rebuild logic turns transient resource errors (`EMFILE`, `ENOMEM`) into permanent memory corruption (null dereference crashes) on subsequent healthy calls.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Coredumps crashed with `SIGSEGV` in `sock_eq (a1=0x7fffca3ffdcc, a2=0x0)` at `res_send.c:1453` under `__res_context_send` / `gethostbyname_r` / `caml_unix_gethostbyname` (`gethost.c:161`).
- GDB showed `statp->nscount = 3`, `statp->_u._ext.nscount = 3`, and `statp->_u._ext.nsaddrs[0..2] = 0x0`.
- glibc bug 23005 had an identical crash signature but was already fixed in glibc 2.28, which Jane Street already ran (not their bug).
- Real root cause: a 2015 glibc commit affecting glibc 2.22–2.43 removed `statp->_u._ext.nsinit = 0` in `__res_iclose` without resetting `_u._ext.nscount`; when `res_init` runs `__res_iclose(&_res, true)` and `__res_vinit(&_res, 1)` fails (e.g., `EMFILE` opening `/etc/resolv.conf` or `malloc` failure), stale `nscount` + NULL `nsaddrs` remain.
- Cross-library sequence on the same OS thread: `Async_unix` (`Unix.Host.getbyname`) lookup -> `dns-lib` calls `res_init` to parse `/etc/resolv.conf` (fails under FD/memory pressure) -> `Async_unix` lookup on same thread segfaults. Async uses a 50-thread pool; in OCaml, lowering `RLIMIT_NOFILE` to `cur = Limit 3L` between lookups (`Core_unix.RLimit.set Core_unix.RLimit.num_file_descriptors`) and pinning via `ASYNC_CONFIG='((max_num_threads 1))'` reproduces `EXIT STATUS 139` deterministically, whereas without pinning the second lookup runs on another thread and returns `None` (`(async_result2 ())`) without crashing.
- Fix committed upstream in glibc and shipped in glibc 2.44 (making `res_init` handle failed re-initialization gracefully instead of leaving a half-initialized resolver behind). Searching internal coredump history matched crashes across trading apps, research jobs, other infrastructure, and Chrome.

**What we infer for engineering:**
- Cross-library thread-local state sharing (here glibc's per-thread `_res` mutated by `dns-lib` and read by `Async_unix`) creates invisible coupling across otherwise independent subsystems—another strong argument for pure parsing of `/etc/resolv.conf` instead of invoking libc global/TLS mutators.
- Once a low-level crash signature is solved, querying historical crash archives across the whole organization often pays massive dividends by uncovering years of previously unexplained multi-service crashes.

*The failure-atomic config reload pattern and `RLIMIT_NOFILE` fault-injection test below are original creations illustrating how to prevent and deterministically test partial-reinit state corruption.*

### Worked Example (Original Created Example): Copy-and-Swap Reload + `setrlimit(RLIMIT_NOFILE)` Deterministic Fault Test

- **Scenario:** A native C/Rust service reloads `/etc/resolv.conf` or TLS config at runtime and must remain crash-free even if the process hits `EMFILE` mid-reload.
- **Implementation:** Build and validate the new state completely in a temporary struct before touching live state; only swap and free the old struct after full success. Test the failure path in CI by lowering `RLIMIT_NOFILE` to 3 in a forked child and asserting subsequent reads still succeed without crashing.

```text
// Failure-atomic reload: build new -> swap -> destroy old
int reload_nameservers(struct resolver_state *live, const char *path) {
  struct resolver_state next = {0};
  if (parse_config_into(&next, path) != 0) {
    destroy_state(&next);      // live state untouched on EMFILE / ENOMEM
    return -1;
  }
  struct resolver_state old = *live;
  *live = next;                // atomic invariant swap (count + ptrs together)
  destroy_state(&old);
  return 0;
}

// Deterministic CI test (no real network outage required):
// 1. init_and_query(&state)          -> OK
// 2. setrlimit(RLIMIT_NOFILE, {3,3}) -> forces fopen() -> EMFILE
// 3. assert(reload_nameservers(&state, "/etc/resolv.conf") == -1)
// 4. query_with_state(&state)        -> MUST NOT SIGSEGV; invariants hold
```

- **Outcome:** Guarantees that `EMFILE` or `ENOMEM` during reload leaves either the previous valid state intact or a cleanly zeroed empty state—never dangling counts paired with NULL pointers.

### How to Apply Step by Step

1. Inspect every re-initialization or teardown function that frees pointer arrays and verify that length/count fields are reset in the same block (or better, build into a fresh struct and swap on success).
2. When investigating a crash in libc/system libraries, verify the exact source commit running in production rather than assuming an older web-documented bug ID (like glibc 23005) explains it.
3. Eliminate hidden cross-library TLS mutations: if an async client only needs to parse `/etc/resolv.conf`, read the file directly instead of invoking `res_init()` on shared worker threads.
4. Reproduce probabilistic thread-pool bugs deterministically by collapsing the worker pool to 1 thread and injecting `setrlimit(RLIMIT_NOFILE)` or allocation failures in a standalone test.
5. Once solved, grep historical coredump/crash archives for the same signature to uncover unrelated affected services across the fleet.

- **Where to use:** Systems written in C, C++, Rust, OCaml, or any runtime calling into libc/FFI where thread pools share OS threads across multiple native libraries.
- **When NOT to use:** Purely managed memory-safe environments with zero native FFI or libc resolver calls (though the copy-and-swap reload invariant still applies to in-memory state).
- **Verification check:** Run the single-thread `RLIMIT_NOFILE=3` test under ASan/UBSan and verify zero crashes, zero leaks, and intact resolver invariants before and after failed reloads.

### Trade-Offs

- **Calling libc `res_init` to parse `/etc/resolv.conf` vs. writing a small pure parser?** Reusing `res_init` avoids duplicating parser logic, but secretly mutates glibc's per-thread `_res` state used by unrelated callers on the same OS thread—introducing cross-library crash coupling.
- **Patching/upgrading glibc upstream vs. only working around FD exhaustion locally?** Fixing only Kafka's FD leak would have left trading apps, research jobs, and Chrome vulnerable to any future `EMFILE`/`ENOMEM` trigger; upstreaming the glibc 2.44 fix eliminated the crash class firm-wide and for the wider ecosystem.

### Common Mistakes & Anti-Patterns

- Stopping root-cause analysis at a matching Google/Bugzilla stack trace (like glibc 23005) without confirming whether that fix is already in your deployed version.
- Assuming a 50-thread pool bug is 'flaky' or irreproducible instead of pinning concurrency to 1 thread and injecting `setrlimit`.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirms PRAG Ch. 4: never assume foundational libraries are bug-free, and enforce invariants strictly across error paths.
- **[confirms] philosophy-design** (define-errors-out-of-existence): Illustrates APOSD Ch. 10: partial-teardown states create dangerous corner-case exceptions that ripple unpredictably into unrelated callers.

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

---

## 5. The 8× Systemd FD Limit Drop, Full 6-Bug Causal Graph, and Layered Fixes

- **Original heading:** Why did this start in April?, How it all fits together & The fixes
- **URL:** https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs#silent-limit-regression-and-causal-chain

> **Plain idea:** The bugs had been leaking sockets and memory for years (145k leaked UDP sockets back in August 2025), but stayed hidden under a 262,144 FD limit—until a systemd job-runner migration silently dropped the limit 8× to 32,768 in late March, turning latent leaks and herds into April–July crashes.

### Full Theory & Reasoning

One final question tied the whole timeline together: if two of the bugs were over a decade old, why did crashes suddenly erupt in April 2026? Strictly speaking, the underlying defects had already been firing for years. After an August 2025 maintenance, one relay was left holding 145,000 unbound UDP sockets—the exact same socket leak diagnosed in May 2026—but the team restarted it and moved on. Relays exhibiting unexplained memory growth during network partitions had likewise been recurring operational toil for years. Nobody dug all the way down until failures escalated into segfaults in April.

The triggering change was Bug #6: an invisible eightfold cut in file-descriptor headroom. Kafka support processes had historically run with a soft FD limit of 262,144 configured via overrides in `/etc/security/limits.d`. When Jane Street migrated an internal job runner to launch jobs as systemd user services, the new startup path silently stopped applying `/etc/security/limits.d` overrides. Jobs launched by the migrated runner inherited the host default soft limit for systemd user services: 32,768. Because 32,768 still looked like a large, normal number during triage, nobody questioned it at first. The rollout began on 10% of production boxes in late March—including the exact Kafka support host that segfaulted in April—and expanded to 100% of production boxes in May. Crucially, uncovering this regression also caught pending FD limit drops for other services on infrequently rebooted hosts before they took effect.

Stepping back reveals why three separate incidents were needed to see the full picture: the team kept entering the causal DAG at a leaf. Every incident started from the same root trigger—scheduled network maintenance hanging DNS while ~1,500 consumer groups per relay retried throughout the outage. From that retry storm, two branches diverged: (1) the directly verified TCP branch (Bug #4 non-cancelling retry + Bug #3 Async DNS-excluding timeout → queued lookups behind Async DNS throttle → ~27k late TCP sockets per relay at recovery), and (2) the likely May UDP branch (Bug #5 uncoalesced metadata-server discovery through unthrottled `dns-lib` → host ephemeral-port exhaustion `EADDRINUSE` → Bug #2 socket-then-bind leak). Both branches converged with Bug #6's 8× lower threshold (`262k → 32k`) on per-process FD exhaustion—causing either a direct `Too many open files` relay crash (July) or a failed `res_init` triggering Bug #1's glibc `SIGSEGV` (April).

Because bugs #2–#5 created or retained sockets while bug #6 lowered the threshold and bug #1 turned FD exhaustion into a crash, no single patch was 'the' fix—Jane Street closed the chain at every layer (two upstream/open-source and four internal): (1) Bug #1 in glibc (`libresolv`): `res_init` was patched to handle failed re-initialization gracefully instead of leaving a half-initialized resolver behind, committed upstream and shipped in glibc 2.44; (2) Bug #2 in Jane Street's internal OCaml socket library: a failed `bind` now closes the UDP socket it created; (3) Bug #3 in open-source Async: `Tcp.connect_sock`'s timeout now covers DNS resolution (scheduled for the next public GitHub release), ensuring stuck attempts return at the deadline and late DNS results can never open unwanted TCP connections (even though Async still cannot cancel the underlying blocking glibc lookup itself); (4) Bug #4 in the internal Kafka client retry loop: now cancels expired blocking attempts and cleans up their connection work; (5) Bug #5 in the internal Kafka client bootstrapper: now caches in-flight endpoint lookups so concurrent requests share one lookup instead of each doing its own discovery/DNS lookup; and (6) Bug #6 in the internal job runner: audited other users affected by the systemd user-service migration and patched them to restore their FD limit overrides.

### Principle & Rule

- **Verify Runtime Limits Across Init/Runner Migrations and Fix Every Layer:** Treat effective OS process limits (`/proc/<pid>/limits`) as an explicit contract checked before and after any systemd/container/job-runner migration, and patch every defect in a multi-layer failure chain rather than relying on headroom to hide upstream bugs. *(Systemd services ignore PAM `/etc/security/limits.d` files, silently shrinking safety margins—while restoring headroom alone would merely re-bury leaks and retry storms until the next threshold is crossed.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- After an August 2025 maintenance, one relay held 145k unbound UDP sockets (restarted and moved on); relays had unexplained memory growth during partitions for years.
- Bug #6: Kafka support processes previously ran with soft FD limit 262,144 via `/etc/security/limits.d`; migrating an internal job runner to systemd user services stopped applying those overrides, dropping the soft limit 8× to 32,768 (treated as normal because 32,768 looked big).
- Rollout hit 10% of production boxes in late March (including the box that segfaulted) and 100% in May; investigation caught pending limit drops on infrequently rebooted hosts for other teams.
- Layered fixes (2 upstream/open-source, 4 internal): glibc 2.44 `res_init` (upstream, handles failed re-init gracefully); internal socket lib closes UDP socket on failed `bind`; Async `Tcp.connect_sock` timeout covering DNS (next public GitHub release; late DNS result cannot open unwanted TCP socket even though glibc lookup itself cannot be cancelled); internal Kafka client cancels expired attempts + caches in-flight bootstrap lookups; internal job runner audit restores FD limit overrides.

**What we infer for engineering:**
- Whenever an operations team 'restarts and moves on' from an anomalous resource state (like 145k leaked sockets or recurring partition memory growth), capturing a minimal diagnostic snapshot (`lsof` summary + `/proc/<pid>/limits` + `sar`) before restarting preserves the evidence needed to prevent multi-month cascades.
- Canary rollouts (10% in March) only catch resource-limit regressions if automated startup assertions or fleet diff checks compare `/proc/<pid>/limits` between canary and control hosts—not just whether processes boot cleanly.

*The startup limit assertion and systemd migration parity check below are original creations showing how to catch silent `/etc/security/limits.d` drops automatically.*

### Worked Example (Original Created Example): Process Startup `RLIMIT_NOFILE` Self-Check & Systemd Migration Parity Gate

- **Scenario:** Your platform team is migrating legacy daemons from PAM/init wrappers (configured via `/etc/security/limits.d`) to systemd user services.
- **Implementation:** Emit effective `/proc/self/limits` at process startup as a metric (`process_max_fds`), assert a minimum expected soft limit in critical daemons, and run a canary diff script comparing `Max open files` before vs. after job-runner rollout.

```text
# 1. Explicit systemd unit drop-in (systemd ignores /etc/security/limits.d!)
# ~/.config/systemd/user/kafka-relay.service.d/limits.conf
[Service]
LimitNOFILE=262144

# 2. Fleet canary parity check (fail rollout if any limit drops)
for pid in $(pgrep -f kafka-relay); do
  soft=$(awk '/Max open files/{print $4}' "/proc/${pid}/limits")
  if [ "${soft}" -lt 262144 ]; then
    echo "FAIL: pid=${pid} RLIMIT_NOFILE soft=${soft} < expected 262144" >&2
    exit 1
  fi
done
```

- **Outcome:** Catches silent 8× limit drops at the 10% canary stage (and even on infrequently rebooted hosts via config audit) before any maintenance window exercises the reduced ceiling.

### How to Apply Step by Step

1. Never assume `/etc/security/limits.d` carries over to `systemd` system or user services; explicitly set `LimitNOFILE=` (and `DefaultLimitNOFILE=` in `user.conf` if needed) in unit files or drop-ins.
2. Export `RLIMIT_NOFILE` soft/hard limits as Prometheus/host metrics and alert on any sudden step-down across deploys or host reboots.
3. During incident triage, check historical baseline limits—never dismiss a value like `32,768` as 'normal' just because it sounds large.
4. When an outage exposes a multi-layer chain, fix both the leaf crash/leak AND the upstream retry amplification AND the infrastructure limit regression so no single layer carries the whole defense.

- **Where to use:** Job-runner migrations (init/supervisord/cron → systemd user services or containers), Linux fleet upgrades, and post-incident remediation planning.
- **When NOT to use:** Serverless or fully managed PaaS workloads where OS-level `ulimit` and init systems are abstracted away by the cloud provider.
- **Verification check:** Inspect `/proc/<pid>/limits` on both migrated canary hosts and legacy hosts and verify zero unapproved regressions in `Max open files`, `Max processes`, or `Max locked memory`.

### Trade-Offs

- **Immediately restoring the 262,144 FD limit vs. keeping 32,768 while fixing upstream leaks?** Restoring 262,144 stabilizes production quickly, but carries the risk of masking the underlying socket leak and TCP herd again (just as it did in August 2025); fixing all six layers while restoring the intended limit achieves both safety and root-cause hygiene.
- **Defense-in-depth fixes across all 6 layers vs. stopping after patching the first crashing bug?** Patching only glibc stopped April's segfaults yet immediately revealed May's 345k UDP leak; patching only the leak revealed July's 474k TCP herd. Defense-in-depth costs more engineering cycles upfront but eliminates whole classes of future incidents across unrelated systems.

### Common Mistakes & Anti-Patterns

- Migrating daemons to systemd user services while assuming PAM `/etc/security/limits.d` overrides still apply.
- Restarting a process holding 145,000 leaked sockets ('restart and move on') without filing a root-cause investigation or capturing diagnostic evidence.

### Knowledge Connections

- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Updates FSA2 Ch. 6: automated fitness functions must govern effective OS runtime limits across deployment/runner migrations, not merely code-level dependencies.
- **[confirms] pragmatic-programmer** (a-pragmatic-philosophy): Confirms PRAG Ch. 1 ('Don't Live with Broken Windows'): tolerating years of unexplained partition memory growth and an Aug 2025 145k-socket anomaly allowed six bugs to compound silently.

---

## 6. Six Enduring Reliability Engineering Lessons From a Multi-Layer Postmortem

- **Original heading:** Lessons
- **URL:** https://software-engineering-brain.vercel.app/articles/jane-street-network-maintenance-6-bugs#six-systems-reliability-lessons

> **Plain idea:** Adam Yi distills six operational habits that turn mysterious production outages into decisive root-cause fixes: separate timeout from cancellation, fault-inject multi-step setup directly, force hypotheses to predict exact numbers, model resources at their sharing scope, question decade-old libraries, and use redundancy to buy investigative slack.

### Full Theory & Reasoning

The first two lessons target code-level reliability invariants. First, a timeout does not imply cancellation: Jane Street's Kafka client stopped waiting while leaving attempts alive, and `Tcp.connect_sock` did not start its clock until after DNS resolution. Whenever adding a timeout, engineers must verify both that the clock covers every operation capable of hanging and that late completions cannot still allocate resources or trigger side effects. Second, multi-step setup must be failure-atomic and its failure paths tested directly: both `res_init` (tearing down before rebuilding) and the socket library (`socket` before `bind`) failed halfway and left broken state or leaked FDs behind. Crucially, none of these paths required simulating a full datacenter network partition to verify—`setrlimit` forced `res_init` to fail, an `LD_PRELOAD` shim forced `bind` to return `EADDRINUSE`, and a single-threaded Async pool made the cross-library race deterministic.

The next two lessons govern empirical debugging and capacity modeling. Third, make the hypothesis predict a number: the TCP-herd model predicted 18 retry cycles × 1,500 consumer groups = 27,000 connection attempts, matching the logged counts (27,898 and 27,786), the observed open FDs (27,927 and 28,099), and the 600-second Kafka idle drain cliff—while the same quantitative discipline immediately falsified their first hypothesis for May's UDP surge. Fourth, model resources at the scope where they are actually shared: FD limits were per-process while the UDP ephemeral-port pool (28,232 ports) was box-wide across ~79 processes, making individually modest processes collectively destructive. Retaining high-resolution per-second `sar` socket history on hosts was what enabled reconstructing the timeline weeks later.

The final two lessons speak to engineering culture and systems architecture. Fifth, old and widely deployed is not the same as correct: the glibc bug dated from 2015 across widely deployed releases, and the Async regression dated from 2012 inside one of Jane Street's most-called networking functions—both survived for over a decade simply because calm conditions never exercised their error paths. Engineers should never let 'surely the bug isn't in glibc' stop them from reading source one layer below their own code (noting lightly that this was Adam Yi's second glibc bug since joining Jane Street's Core Services team in 2021). Sixth, redundancy bought the team the time to be curious: because each maintenance incident was survivable, engineers could restore affected processes cleanly and keep investigating without guessing under fire—following one resolver crash through socket allocation, DNS throttling, Kafka retries, and systemd limits until the entire chain made sense.

### Principle & Rule

- **Demand Quantitative Proof, Local Fault Injection, and Layer-Below Curiosity:** Treat every postmortem hypothesis as unverified until it predicts observed counts/timings, reproduces deterministically via local fault injection, and inspects one layer below application boundaries when symptoms point there. *(Narrative plausibility invites premature fixes at the leaves; numerical predictions, deterministic repros, and high-resolution host telemetry (`sar`) eliminate guesswork and surface multi-layer root causes.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Lesson 1: A timeout does not imply cancellation — verify it covers the hanging operation and whether late completion still consumes resources or causes side effects.
- Lesson 2: Make multi-step setup failure-atomic and test failure paths directly (`setrlimit`, `LD_PRELOAD` shim, single-threaded Async pool — no real network partition needed).
- Lesson 3: Make the hypothesis predict a number (18 × 1,500 = 27,000 matched logs, FDs, and 600s idle drain; same discipline ruled out the first UDP explanation).
- Lesson 4: Model resources at the scope where they are shared (per-process FDs vs. host-wide ephemeral ports; per-second `sar` socket history enabled reconstruction weeks later).
- Lesson 5: Old and widely-deployed isn't always correct (2015 glibc bug, 2012 Async regression survived because calm conditions never exercised them; read source one layer below your code).
- Lesson 6: Redundancy bought the time to be curious (survivable incidents gave slack to follow one crash through five layers without guessing under pressure). Author note: Adam Yi joined Jane Street's Core Services team in 2021; this was his second glibc bug.

**What we infer for engineering:**
- Retaining per-second OS telemetry (`sar` / eBPF / socket-table counters) for at least 30 days is a low-cost superpower: 1-minute or 5-minute metric rollups completely erase 25-second recovery spikes like May's 249k TCP herd or July's 31-second 474k TCP spike.
- Engineering organizations that celebrate rapid 'restart and close ticket' metrics inadvertently destroy the curiosity slack that redundancy was paid to provide.

*The 6-gate quantitative postmortem scorecard below is an original creation operationalizing Adam Yi's six lessons into a repeatable SRE investigation review template.*

### Worked Example (Original Created Example): Quantitative Root-Cause & Fault-Injection Postmortem Scorecard

- **Scenario:** An SRE team finishes stabilizing a network-partition incident and needs to verify their root-cause writeup before closing the ticket or shipping fixes.
- **Implementation:** Require every production postmortem to answer six concrete gates—explicitly separating verified solid-path evidence from retrospective inferred explanations (as Jane Street did between TCP and May UDP).

```text
POSTMORTEM VERIFICATION SCORECARD:
[1] Quantitative Prediction : Formula -> Predicted N vs. Observed Logs/FDs/Drain Time
    (If prediction misses by >2x, hypothesis is incomplete or falsified)
[2] Timeout & Cancel Audit  : Does timer cover DNS + handshake? Does timeout abort work?
[3] Failure-Atomic Setup    : Checked socket+bind / reload paths? Local repro via
    setrlimit / LD_PRELOAD / 1-thread scheduling committed to CI?
[4] Sharing-Scope Model     : Checked per-process limits AND host-wide pools
    (ip_local_port_range, conntrack) using per-second sar/eBPF history?
[5] Layer-Below Inspection  : Verified exact deployed libc/runtime/systemd source?
[6] Epistemic Honesty       : Clearly mark verified causal links vs. best-fit inferences.
```

- **Outcome:** Prevents premature leaf-level patches and builds a permanent regression suite of local fault-injection tests from every major outage.

### How to Apply Step by Step

1. Before accepting a postmortem explanation, write down a back-of-the-envelope equation predicting at least two independent observed quantities (e.g., attempt count, FD count, or drain duration).
2. Configure Linux hosts to keep per-second `sar` socket/network histories (or equivalent 1s telemetry) long enough to correlate recurring maintenance windows weeks apart.
3. Turn every newly discovered multi-step failure path into a deterministic unit/integration test using `setrlimit`, `LD_PRELOAD`, or single-threaded schedulers—never rely on staging network chaos alone.
4. Protect investigative slack after survivable incidents: once redundancy absorbs the blast and processes recover, schedule deep root-cause follow-through instead of closing after a restart.

- **Where to use:** SRE postmortem reviews, reliability architecture design docs, and debugging playbooks for distributed backend systems.
- **When NOT to use:** Active Sev-1 outage mitigation where immediate service restoration takes priority over deep source-code archaeology (do the archaeology afterward using captured evidence).
- **Verification check:** Confirm the postmortem contains at least one verified numerical prediction, one deterministic local fault-injection regression test, and an explicit distinction between proven causal links and retrospective hypotheses.

### Trade-Offs

- **Storing 1-second host `sar` telemetry vs. cheaper 1-minute aggregated metrics?** Per-second local `sar` logs consume modest disk space, yet capture transient 25–31 second recovery herds and exact port-ceiling flatlines that 1-minute averages smooth away into invisibility.
- **Deterministic syscall fault injection (`setrlimit`/`LD_PRELOAD`) vs. full chaos network-partition drills?** Full partition drills validate end-to-end orchestration and emergent interactions across hosts, while local syscall fault injection runs in milliseconds inside CI and deterministically pins rare per-thread races that chaos drills might miss.

### Common Mistakes & Anti-Patterns

- Declaring 'surely the bug isn't in glibc / the kernel / our core framework' without checking the underlying source code.
- Accepting a qualitative postmortem narrative that was never tested against observed numbers or drain timings.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (the-basic-tools): Confirms PRAG Ch. 3 ('Don't Assume It—Prove It' & 'Select Isn't Broken' nuance): never assume without proof, and when evidence points into libc or the OS, verify the source directly.
- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Confirms FSA2 Ch. 22: structural redundancy buys operational resilience and time to diagnose deep systemic risk without panic-driven compromises.

---

## Diagrams & Visual Models

### Figure 1 (Inspected Causal Flow Diagram — how-it-fits-together.png) — How All Six Bugs Connected From Partition to Crash

- **What it shows:** A two-branch causal DAG starting at scheduled network maintenance (DNS resolution hangs) and a ~1,500-consumer-group retry storm, splitting into a solid verified TCP branch (Bugs #4 and #3 → Async DNS throttle → ~27k late TCP attempts/relay) and a dashed amber likely May UDP branch (Bug #5 unthrottled `dns-lib` → ephemeral-port exhaustion → Bug #2 socket-then-bind leak), converging with purple Bug #6 (`262k → 32k`, 8× less headroom) at per-process FD exhaustion, which ends in either direct `Too many open files` crashes (July) or failed `res_init` → Bug #1 glibc `SIGSEGV` (April).
- **How to read:** Follow solid arrows for links directly proven by logs, code, or deterministic reproduction, and dashed arrows for the retrospective best-fit explanation of May's UDP demand; notice how engineers entered at the bottom leaves (April crash → May leak → July herd) before tracing back to the top retry storm.
- **Key insight:** Bugs #2–#5 generate or retain sockets, Bug #6 cuts the ceiling 8×, and Bug #1 converts FD exhaustion into a segfault—meaning fixing only a leaf crash merely exposes the next failure mode in the chain.

```text
             +----------------------------------------------+
             | Scheduled network maintenance (DNS hangs)    |
             +----------------------+-----------------------+
                                    |
                                    v
             +----------------------------------------------+
             | Retry storm: ~1,500 consumer groups / relay  |
             +------------+------------------+--------------+
      (solid: verified)   |                  : (dashed: likely May path)
                          v                  :
   +-------------------------------+         v
   | Bug #4 (Kafka): timeout does  |  +-------------------------------------+
   |   not cancel attempt          |  | Bug #5 (Kafka): concurrent metadata |
   | Bug #3 (Async): connect       |  |   discovery fans out via dns-lib    |
   |   timeout starts AFTER DNS    |  |   (unthrottled)                     |
   +---------------+---------------+  +------------------+------------------+
                   |                                     :
                   v                                     v
   +-------------------------------+  +-------------------------------------+
   | Broker lookups queue behind   |  | UDP ephemeral ports exhausted       |
   | Async DNS throttle            |  | bind(0.0.0.0:0) -> EADDRINUSE       |
   +---------------+---------------+  +------------------+------------------+
                   |                                     |
                   v                                     v
   +-------------------------------+  +-------------------------------------+
   | ~27k late attempts/relay open |  | Bug #2 (socket lib): socket-then-   |
   | TCP sockets at recovery       |  |   bind leaks each unbound UDP sock  |
   +---------------+---------------+  +------------------+------------------+
                   |                                     |
                   +------------------+------------------+
                                      |
  +-----------------------+  8x less  v
  | Bug #6 (job runner)   | headroom +-----------------------------------+
  | Soft FD: 262k -> 32k  |--------->| Per-process FD limit reached      |
  +-----------------------+          +----------+----------------+-------+
                                                |                |
                                 direct failure |                | res_init fails
                                                v                v
                         +----------------------------+  +------------------------+
                         | Relay crash:               |  | Bug #1 (glibc): failed |
                         | Too many open files (Jul)  |  | res_init stale state   |
                         +----------------------------+  +-----------+------------+
                                                                     |
                                                                     v
                                                         +------------------------+
                                                         | Relay crash:           |
                                                         | SIGSEGV (Apr)          |
                                                         +------------------------+
```

### Figure 2 (Inspected Telemetry Chart — may-socket-leak.png) — May 9, 2026 UTC: Box-Wide Socket Surge, Ephemeral Ceiling, and Unhealed 345k Plateau

- **What it shows:** Stacked box-wide `sar` socket counts from 07:08 to ~08:00 UTC on one Kafka-support host: bound UDP (`udpsck`) slams into a flat ceiling of 24,835 against the 28,232 ephemeral port range (inset); residual unbound UDP sockets surge past 580k during the ~07:14–07:29 partition; TCP sockets spike to 249,288 at recovery ('TCP herd at recovery') then drop sharply 10 minutes later (~07:39, matching Kafka's 600s idle timeout); and total sockets remain stuck at 354,195 (~345k above the 9,497 baseline) until processes restart.
- **How to read:** Read left to right across the three phases (baseline → shaded partition → post-recovery) and compare the top-right inset (`Bound UDP sockets during partition`, flat at 24,835 below the 28,232 ceiling) against the tall residual band (`total - TCP - UDP - raw`), which reveals leaked unbound sockets invisible to `udpsck`.
- **Key insight:** Even after network connectivity returns and TCP/bound-UDP counts normalize, unclosed sockets from failed `bind` calls leave a permanent step-change plateau (+345k sockets) that never self-heals without a process restart.

```text
sockets (box-wide)   [2026-05-09 UTC · one Kafka-support host]
800k |                         |<- 07:29 connectivity resumes
700k |                         |\
600k |       +-----------------+ \            [Inset: Bound UDP 07:14-07:29]
500k |      /|  RESIDUAL SURGE |  \_____      28k --- 28,232-port range ----
400k |     / | (leaked unbound |  |     |     20k  /===\ (peak 24,835 flat)
354k |    /  |   UDP sockets   |  |     +===================================
300k |   /   |    >580k tot)   |  | TCP |   ~345k leaked sockets remain
200k |  /    |                 |  |herd |   (354,195 vs 9,497 baseline)
100k | /     |                 | /|249k |   until processes restart (2+ days)
  0k +-+-----+-----------------++-+-----+-----------------------------------
     07:08  07:14  partition  07:29   07:39 (600s idle cliff)          07:58
            ^ bound UDP hits 24,835 ceiling (~358 ports/proc across 79 procs)
```

## Complete Matrix of All 6 Interacting Bugs Across Five Stack Layers

| Bug & Layer | Age / Exposure | Failure Mechanism | Verification / Repro | Layered Fix |
| --- | --- | --- | --- | --- |
| Bug #1 · glibc (`libresolv`) | 11 years old (2015 commit, glibc 2.22–2.43) | `__res_iclose` nulled `_u._ext.nsaddrs[]` without zeroing `_u._ext.nscount`; failed `res_init` (`EMFILE`/`malloc`) left stale state -> `SIGSEGV` in `sock_eq` | 3-step C repro (`setrlimit RLIMIT_NOFILE=3`) + OCaml repro (`RLIMIT_NOFILE cur=Limit 3L` + `ASYNC_CONFIG='((max_num_threads 1))'` -> exit 139 vs unpinned `None`) | Upstream glibc fix shipped in 2.44 making `res_init` handle failed re-initialization gracefully |
| Bug #2 · OCaml socket library | Latent (seen Aug 2025 at 145k sockets; May 2026 at ~345k) | `socket ~kind:SOCK_DGRAM` followed by `Core_unix.bind` leaked `file_descr` whenever `bind` raised `EADDRINUSE` | Offline `LD_PRELOAD` shim failing UDP `bind(0.0.0.0:0)` with `EADDRINUSE` (`fd=20..100` vs recycling `fd=20`) + `bpftrace` | Close freshly created socket descriptor unconditionally when `bind` fails |
| Bug #3 · Async (`Tcp.connect_sock`) | 14 years old (Jan 2012 `connect_sock_gen` refactor) | `where_to_connect.remote_address ()` ran before `timeout`/`interrupt` started; DNS lookups queued indefinitely during partitions | Monorepo history inspection + quantitative July match (~27k queued lookups opening TCP sockets in 31s at recovery) | Start `Tcp.connect_sock` timeout before DNS so deadline returns on time and late DNS cannot open unwanted TCP sockets (next public GitHub release) |
| Bug #4 · Kafka client (retry loop) | Latent under partition retries | `Timeout.with_timeout` returned `` `Timeout `` without cancelling underlying `deferred`; abandoned attempts stayed alive in background | 1,435s / ~80s = 18 cycles × 1,500 groups = 27,000 predicted vs. 27,898 & 27,786 logged attempts and 27,927 & 28,099 open FDs | Cancel expired blocking attempts on timeout and clean up underlying connection work |
| Bug #5 · Kafka client (bootstrap discovery) | Known risk (`CR-someday` comment); likely May UDP trigger | Concurrent endpoint lookups to metadata server fanned out uncached via unthrottled `dns-lib`, exhausting 28,232 shared ephemeral ports | Retrospective best-fit inference (dashed path in DAG) + `sar` 24,835 UDP ceiling + `CR-someday` comment | Cache in-flight endpoint lookups (singleflight) so concurrent requests share one lookup |
| Bug #6 · Internal job runner (systemd) | Rolled out late March 2026 (10%) → May 2026 (100%) | Migration to systemd user services silently stopped applying `/etc/security/limits.d`, cutting soft FD limit 8× (`262,144 → 32,768`) | Rollout correlation with April segfault host + audit catching pending drops on infrequently rebooted hosts | Audited all affected job-runner users and patched configurations to restore FD limit overrides |

## Impact on Foundational Books (2026 Evidence)

- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-10-02): Confirms PRAG Ch. 4 ('Finish What You Start' and defensive invariants): both an 11-year-old glibc `res_init` teardown bug and an unclosed `socket`-then-`bind` error path turned transient partition failures into segfaults and 345k-socket leaks, proving error-path resource cleanup must be tested directly via fault injection.
- **[CONFIRMS] philosophy-design#define-errors-out-of-existence** (2026-10-02): Confirms APOSD Ch. 10: leaking non-obvious edge semantics across abstraction boundaries—such as `Tcp.connect_sock` silently excluding DNS resolution from its timeout for 14 years and `Timeout.with_timeout` returning without cancelling work—creates catastrophic latent failure modes for every caller.
- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-10-02): Updates FSA2 Ch. 6 with 2026 SRE evidence: operational fitness functions must verify effective OS process limits (`RLIMIT_NOFILE` across systemd migrations) and shared host-wide budgets (`ip_local_port_range` across co-located daemons), because a silent 8× limit drop (`262k → 32k`) exposed six latent bugs across production.
- **[UPDATES] arch-hard-parts#managing-distributed-workflows** (2026-10-02): Updates SAHP Ch. 11 with a quantified 2026 partition-recovery failure mode: distributed retries that time out without cancelling work or coalescing discovery lookups convert a 24-minute network partition into a 474,033-connection TCP thundering herd in 31 seconds and host-wide ephemeral port exhaustion.
