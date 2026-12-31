# Reference Article Sections for `bounded-async-readahead-pipeline`

- Original source: https://duckdb.org/2026/07/31/asynchronous-io

## 1. From Local SSDs to Remote Data Lakes: The Two-Pool Asynchronous I/O Architecture

- **Original heading:** Introduction, ## Asynchronous I/O & ## Conclusion
- **URL:** https://software-engineering-brain.vercel.app/articles/duckdb-asynchronous-io#remote-storage-io-bottleneck

> **Plain idea:** DuckDB originally avoided I/O bottlenecks by pruning columns/rows early on fast local SSDs, but querying S3 data lakes or running as a Quack-protocol server changes the bottleneck to network latency. DuckDB v2.0 solves this by separating CPU work (`REGULAR` pool) from blocking remote reads (`ASYNC` pool sized at `4 × system threads`, capped at 256) so compute threads never sit idle waiting for HTTP responses.

### Full Theory & Reasoning

For most of DuckDB's history, operator execution—subqueries, joins, and aggregations—was the dominant performance bottleneck. Because DuckDB primarily ran locally as a quick-draw engine over machine-local SSDs with low latency and high bandwidth, pushing down filters and projections into partitioned Parquet row groups or fixed-size CSV buffers meant synchronous reads were entirely adequate.

Two architectural shifts broke that local-SSD assumption: widespread adoption of DuckDB for querying large remote data lakes (such as DuckLake on S3 from same-region EC2 instances) and the ability, introduced in May 2026, to run DuckDB as a server using the Quack protocol. Over remote object storage, latency and network bandwidth dominate. In a synchronous scan such as `FROM read_parquet('s3://bucket/file.parquet');`, each Parquet row-group job issues byte-range fetch tasks, and the worker thread blocks completely waiting for data to arrive before performing decoding or aggregation—failing to keep enough concurrent HTTP requests in flight to saturate the network.

Starting in DuckDB v2.0 (scheduled for fall 2026, available as `2.0.0-dev` preview builds), asynchronous I/O is enabled by default for Parquet and uncompressed, seekable UTF-8 CSV files—meaning any DuckDB-supported data lake automatically inherits the speedup whenever its underlying format is Parquet (or CSV). The core engine splits execution across two dedicated thread pools: `REGULAR` (default: 1 thread per available CPU thread) runs CPU-intensive work like decoding, joins, and aggregations and can fall back to I/O tasks when idle; `ASYNC` (default: `4 * system threads`, capped at 256) handles blocking I/O waits such as HTTP responses that consume almost zero CPU.

To keep `ASYNC` threads continuously fed, DuckDB pairs the two-pool layout with read-ahead prefetching and memory governance (since fast networks plus slow decoding can otherwise trigger OOMs). Looking ahead, the team plans to extend async reads to JSON and DuckDB's native file format (leaving out-of-tree extension formats off the current roadmap) and will investigate Linux's `io_uring` asynchronous I/O interface to reduce syscall overhead and the number of threads blocked on I/O if it proves beneficial in practice.

### Principle & Rule

- **Match Thread-Pool Sizing to Blocking Profile:** Run CPU-bound compute on a 1:1 core-sized pool and isolate blocking network/object-store reads on a separate oversubscribed I/O pool with a hard upper cap. *(Blocking HTTP threads consume negligible CPU while hiding remote latency; mixing them onto a core-sized compute pool starves CPU execution, whereas uncapped thread spawning risks kernel scheduling and memory overhead.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Async reads of Parquet and uncompressed, seekable UTF-8 CSV are available in DuckDB 2.0.0-dev preview builds and will be enabled by default in v2.0 (scheduled for fall 2026).
- DuckDB's use cases expanded from local SSDs to remote data lakes (e.g., DuckLake, S3 + same-region EC2) and running as a server via the Quack protocol (since May 2026).
- Example query: `FROM read_parquet('s3://bucket/file.parquet');` — Parquet scans partition into row-group-based jobs containing one or more byte-range fetch tasks.
- Two thread pools: `REGULAR` (default: 1 per available CPU thread; prioritizes decoding/joins/aggregations, can run I/O tasks when idle) and `ASYNC` (default: `4 * system threads`, capped at 256; primarily blocking I/O with very little CPU utilization).
- During initial warm-up in the 2-ASYNC + 1-REGULAR example, the scan task parks so the regular worker is free to run other pipeline tasks; once the first job finishes I/O, fetching and decoding overlap.
- Roadmap: JSON and DuckDB-native format next; out-of-tree extension formats not on roadmap yet; Linux `io_uring` under investigation to reduce syscall overhead and blocked threads; any DuckDB-supported data lake benefits automatically when backed by Parquet or CSV.

**What we infer for engineering:**
- Allowing `REGULAR` threads to steal I/O tasks only when idle is a classic work-conserving fallback that preserves local-SSD responsiveness without starving compute operators when remote data is already buffered.
- Compressed CSV files (e.g., `.csv.gz`) cannot trivially use seekable byte-range scan boundaries because decompression streams are sequential—explaining why DuckDB restricted initial CSV async I/O specifically to uncompressed, seekable UTF-8 files.

*The two-pool dispatcher pseudocode below is an original pedagogical blueprint modeling DuckDB's `REGULAR`/`ASYNC` pool separation and work-conserving fallback.*

### Worked Example (Original Created Example): Two-Pool Execution Topology for Remote Analytical Scans

- **Scenario:** You run an embedded analytics service on a 64-vCPU EC2 node scanning Parquet tables from S3 and observe low CPU utilization despite fast vectorized operators.
- **Implementation:** Configure one core-sized `REGULAR` pool for CPU pipelines (with idle fallback to I/O) and a capped oversubscribed `ASYNC` pool (`min(256, 4 * vCPUs)`) strictly for blocking S3 byte-range fetches, ensuring scan tasks park rather than blocking `REGULAR` threads during warm-up.

```text
// Pool sizing following DuckDB v2.0 defaults
const size_t cpu_threads   = std::thread::hardware_concurrency(); // e.g., 64
const size_t regular_count = cpu_threads;                         // 64 CPU workers
const size_t async_count   = std::min<size_t>(256, 4 * cpu_threads); // capped at 256

void regular_worker_loop(TaskQueue& cpu_q, TaskQueue& io_q) {
  while (running) {
    if (auto task = cpu_q.try_pop()) {
      task->run();                 // Decode, filter, join, aggregate (never block on HTTP)
    } else if (auto io = io_q.try_pop()) {
      io->run();                   // Idle fallback: help drain pending I/O
    } else {
      park_until_work_arrives();
    }
  }
}

void async_worker_loop(TaskQueue& io_q) {
  while (running) {
    auto fetch = io_q.blocking_pop();
    fetch->execute_http_range_get(); // Blocks on S3 with ~0% CPU usage
  }
}
```

- **Outcome:** Remote HTTP latency is absorbed by the `ASYNC` pool while `REGULAR` workers overlap decoding and aggregation with in-flight fetches, raising core utilization without context-switch thrashing on CPU work.

### How to Apply Step by Step

1. Profile CPU utilization vs. NIC throughput on remote object-store scans to confirm threads are I/O-blocked rather than compute-bound.
2. Separate blocking network fetch execution from CPU operator threads using two distinct thread pools (`REGULAR` = 1× cores, `ASYNC` = up to 4× cores capped at 256 or tuned to connection sweet spot).
3. Verify your file formats qualify for seekable byte-range async I/O (Parquet or uncompressed seekable UTF-8 CSV; avoid compressed sequential CSV when scanning remotely at scale).
4. Test on DuckDB `2.0.0-dev` (or v2.0+) with external file cache disabled (`SET enable_external_file_cache = false;`) so cold remote reads are measured honestly.

- **Where to use:** Compute-storage decoupled analytics (EC2/Kubernetes reading S3/GCS/Azure Blob, DuckLake, Iceberg/Delta backed by Parquet, or DuckDB server deployments via Quack protocol).
- **When NOT to use:** Hot in-memory or OS-cached local SSD workloads where data never hits storage, or compressed/non-seekable streaming formats (such as `.csv.gz` or out-of-tree extension formats without async readers).
- **Verification check:** Confirm that during a cold remote Parquet scan (`enable_external_file_cache = false`), `REGULAR` CPU utilization climbs sharply while NIC throughput approaches the instance bandwidth limit instead of stalling at low single-digit Gbit/s.

### Trade-Offs

- **Dedicated `ASYNC` thread pool vs. Linux `io_uring`?** A dedicated `ASYNC` pool works portably across Linux, macOS, and HTTP client stacks immediately and hides multi-millisecond S3 latency well, whereas `io_uring` is Linux-specific and complex to integrate—though it may later reduce syscall overhead and blocked thread count for high-IOPS workloads.
- **Oversubscribed `ASYNC` pool (4× cores, max 256) vs. tuning fewer hotter threads?** The `4 × cores` default (capped at 256) works out of the box across heterogeneous workloads without manual tuning, but on a specific machine (like r7i.16xlarge) reducing `async_threads` to 48 keeps connections hotter and lowers throughput variance.

### Common Mistakes & Anti-Patterns

- Assuming filter/projection pushdown alone eliminates remote I/O bottlenecks when moving a local-SSD analytical engine to S3/EC2.
- Running blocking HTTP range requests directly inside core-sized CPU worker threads, starving query operators and leaving 90% of vCPUs idle.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (concurrency): Applies PRAG Ch. 6 concurrency separation by isolating blocking external I/O from CPU-bound execution pipelines.
- **[updates] arch-hard-parts** (managing-analytical-data): Updates SAHP Ch. 14 lakehouse storage-compute decoupling with concrete 2026 engine mechanics needed to actually saturate S3 bandwidth.

---

## 2. Producer-Less Read-Ahead Queue, Format-Aware Jobs, and Cooperative Task Parking

- **Original heading:** ### Read-Ahead Queue
- **URL:** https://software-engineering-brain.vercel.app/articles/duckdb-asynchronous-io#producerless-read-ahead-queue

> **Plain idea:** Instead of dedicating a background producer thread to fill a prefetch queue, any regular worker looking for scan work tops up the read-ahead queue first, immediately schedules each job's fetch tasks on the `ASYNC` pool, and claims the oldest job. If that job's shared I/O countdown has not hit zero yet, the scan task parks so the worker runs other pipeline work—and whichever `ASYNC` fetch finishes last wakes the task on any available regular worker.

### Full Theory & Reasoning

Keeping dozens or hundreds of `ASYNC` threads continuously saturated requires issuing reads well ahead of the job a regular worker is currently decoding. DuckDB structures this around format-specific, independently schedulable units of work called jobs. In Parquet, one job corresponds to a single row group of one file; that job is decomposed into one or more byte-range fetch tasks depending on query projections, filter pushdowns, physical column locations inside the row group, and which adjacent byte ranges can be coalesced. In CSV, where columnar metadata does not exist, one job represents a scan boundary covering a fixed byte range; its fetch tasks load the starting buffer (if not already resident in memory) and, whenever the scan boundary reaches the end of that buffer, also fetch the following buffer to handle lines split across two buffer boundaries.

DuckDB's read-ahead queue eliminates the complexity and bottleneck of a dedicated producer thread. Whenever any regular worker arrives looking for scan work, it first tops up the queue as far as permitted by either a user-configured slot limit or the dynamic memory budget. For each admitted slot, the worker constructs the job and its fetch tasks, schedules those fetch tasks immediately onto the `ASYNC` pool before queue admission completes, and enqueues the job in batch/claim order.

On the I/O side, `ASYNC` threads execute individual fetch tasks completely independently of the queue's claim order. Multiple fetch tasks belonging to the same job can execute concurrently across arbitrary `ASYNC` threads with no affinity guarantees. All fetch tasks of a single job share an atomic countdown initialized to the job's fetch-task count; whichever fetch task decrements that countdown to zero marks the job's I/O complete.

On the consumption side, a regular worker claims the oldest job from the front of the queue. Claiming immediately releases a queue slot, enabling any regular worker looking for scan work to produce a replacement job at the back of the queue. The claiming worker then checks the job's countdown: if it is already zero, decoding begins immediately; if I/O is still in flight, the worker parks the scan task and returns to the `REGULAR` pool to execute other pipeline tasks. When the final `ASYNC` fetch task brings the countdown to zero, it unblocks the parked scan task, which can resume on any regular worker thread—not necessarily the one that originally claimed it.

### Principle & Rule

- **Self-Refilling Queue + Countdown-Driven Cooperative Parking:** Let workers opportunistically top up bounded read-ahead queues on entry, synchronize multi-fetch jobs with a shared atomic countdown, and park incomplete scan tasks so CPU threads never block on pending I/O. *(Eliminating a dedicated producer thread removes single-thread scheduling bottlenecks and idle overhead, while countdown-based parking decouples claim order from out-of-order network completion.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Parquet job = 1 row group of 1 file, broken into 1+ fetch tasks depending on query projections, filter pushdowns, physical column locations, and coalescing nearby byte ranges.
- CSV job = scan boundary covering a fixed byte range; fetch tasks load the starting buffer (if not already in memory) and the following buffer when the boundary reaches the end of the starting buffer (e.g., for lines split across two buffers).
- No dedicated producer thread: any regular worker looking for scan work first tops up the queue up to the user-specified slot count or memory budget, scheduling fetch tasks immediately on the `ASYNC` pool before/on queue admission in batch order.
- `ASYNC` threads execute fetch tasks independently of queue claim order; fetch tasks from the same job can run concurrently with no guaranteed thread assignment; all fetch tasks of a job share a countdown, and the fetch bringing it to zero completes the job's I/O.
- A regular worker claims the oldest job, immediately freeing a queue slot so any regular worker can produce a replacement job at the back of the queue.
- If countdown == 0, the worker decodes immediately; otherwise it parks the scan task (freeing the worker for other pipeline tasks), and the final fetch task unblocks the parked task to resume on any regular worker.

**What we infer for engineering:**
- Releasing the queue slot on *claim* rather than after *decode completion* keeps the prefetch pipeline one slot fuller during decoding—preventing bubbles between back-to-back row groups at 25 Gbit/s.
- Because the last fetch task may decrement the countdown concurrently with the claiming worker checking it, the countdown-and-park transition requires an atomic check-and-register protocol (e.g., compare-exchange or mutex-guarded state bit) to avoid a lost-wakeup race.

*The atomic countdown and producer-less queue state machine below is an original implementation blueprint illustrating DuckDB's lock-safe claim, park, and unblock lifecycle.*

### Worked Example (Original Created Example): Producer-Less Read-Ahead Queue with Atomic Countdown & Lost-Wakeup Protection

- **Scenario:** A columnar scanner needs to overlap 2–4 S3 range GETs per row group across 64 workers without spawning a dedicated producer thread or suffering lost-wakeup deadlocks when I/O finishes mid-claim.
- **Implementation:** Each `ReadAheadJob` tracks `pending_fetches` and an optional `parked_task` pointer under a tiny per-job state lock (or atomic bitfield). On worker entry, refill up to budget, schedule fetches immediately on `ASYNC`, claim oldest, release the slot, and either decode or park atomically.

```text
struct ReadAheadJob {
  int pending_fetches;          // e.g., 2 coalesced Parquet range GETs
  ScanTask* parked_task = nullptr;
  std::mutex state_mu;
};

void on_fetch_complete(ReadAheadJob* job, TaskQueue& regular_q) {
  ScanTask* to_resume = nullptr;
  {
    std::lock_guard lk(job->state_mu);
    if (--job->pending_fetches == 0 && job->parked_task) {
      to_resume = std::exchange(job->parked_task, nullptr);
    }
  }
  if (to_resume) regular_q.push(to_resume); // May resume on ANY regular worker
}

void worker_enter_scan(ReadAheadQueue& q, ScanTask* task) {
  q.top_up_within_budget();                 // No dedicated producer thread!
  ReadAheadJob* job = q.claim_oldest_and_free_slot();
  {
    std::lock_guard lk(job->state_mu);
    if (job->pending_fetches > 0) {
      job->parked_task = task;              // Park safely; worker runs other tasks
      return;
    }
  }
  task->decode_immediately(job);            // I/O already done!
}
```

- **Outcome:** Zero dedicated producer overhead, zero lost wakeups between claiming workers and completing `ASYNC` fetches, and immediate queue refill as soon as a job is claimed.

### How to Apply Step by Step

1. Define format-aware independent jobs: 1 row group with coalesced column byte ranges for Parquet, or fixed byte-range boundaries plus next-buffer overlap for split lines in CSV.
2. Trigger queue top-up opportunistically whenever any regular worker requests scan work, scheduling fetch tasks on the `ASYNC` pool immediately before/upon queue insertion.
3. Synchronize all fetch tasks of a job with a shared atomic countdown and protect the check-and-park handoff so out-of-order completions can never miss a parked scan task.
4. Release the queue slot immediately upon claiming the oldest job (not after decoding) so another worker can enqueue the replacement job while decoding runs.

- **Where to use:** Multi-threaded analytical scanners, ETL readers, and streaming file decoders pulling chunked ranges from remote object stores or high-latency storage.
- **When NOT to use:** Single-stream sequential decoders where chunk boundaries cannot be determined ahead of time (such as gzip-compressed CSV or non-indexed JSON streams).
- **Verification check:** Stress-test the claim/park/complete race under high concurrency with randomized fetch latencies (0 ms to 50 ms) and assert zero deadlocks, zero lost wakeups, and bounded queue occupancy.

### Trade-Offs

- **Producer-less opportunistic refill vs. dedicated producer thread?** Opportunistic refill avoids dedicating an extra OS thread and scales naturally with active workers, though it requires lightweight synchronization around queue admission so multiple workers don't overshoot the budget.
- **Coalescing nearby Parquet byte ranges vs. one HTTP request per column chunk?** Coalescing reduces HTTP request overhead and latency amplification on S3, at the minor cost of transferring small skipped gaps between adjacent projected columns.

### Common Mistakes & Anti-Patterns

- Holding a `REGULAR` worker thread blocked on a condition variable while waiting for a claimed job's S3 fetch to finish instead of parking the scan task.
- Waiting until a row group finishes decoding before freeing its read-ahead queue slot, introducing throughput bubbles between fetches.

### Knowledge Connections

- **[confirms] philosophy-design** (pull-complexity-downwards): Pulls multi-fetch countdowns, buffer boundary stitching, and cooperative task parking down into the scan queue so downstream query operators stay completely unaware of remote I/O latency.
- **[confirms] pragmatic-programmer** (concurrency): Uses explicit, narrow synchronization points (claim-order queue + per-job countdown) to coordinate out-of-order concurrent I/O safely.

---

## 3. Asynchronous Memory Governance, `read_ahead_depth`, and Allocator RSS Nuances

- **Original heading:** ### Memory Management & #### Concurrent Queries (Memory Limits)
- **URL:** https://software-engineering-brain.vercel.app/articles/duckdb-asynchronous-io#memory-governed-backpressure

> **Plain idea:** Prefetching buys network throughput with RAM: if the network is faster than decoding, unchecked read-ahead causes OOM crashes. DuckDB solves this by defaulting `read_ahead_depth = -1` (negotiated dynamically with the temporary memory manager shared by joins, sorts, and window operators), automatically throttling down to ~1 job under pressure—while revealing an important `jemalloc` nuance where recently freed pages remain resident for ~1 second.

### Full Theory & Reasoning

Every prefetched job waiting in the read-ahead queue holds buffered remote bytes in RAM until a regular worker decodes and releases them. Whenever network bandwidth outpaces query decoding or concurrent operators consume large working sets, an unbounded read-ahead queue can rapidly exhaust machine memory and trigger out-of-memory failures.

DuckDB exposes explicit control via the `read_ahead_depth` configuration option (set with `SET read_ahead_depth = 5;`), supporting three distinct modes: `-1` (the default) enables unlimited job depth bounded strictly by a memory budget; `N > 0` allows at most `N` jobs ahead with NO memory budget enforcement; and `0` turns read-ahead off so each scan task schedules I/O only for its own job.

In the default `-1` mode, read-ahead does not invent an isolated static cap—it negotiates reservations directly with DuckDB's temporary memory manager, the exact same coordinator that divides memory across concurrent joins, sorts, and window operators. When a memory-heavy operator (such as TPC-H Q18's aggregation/join state) consumes most of the available budget, new queue reservations are immediately over budget: in practice, the queue shrinks down to allowing only one job at a time, causing the scan to degrade gracefully to near-synchronous behavior rather than crashing. Once the memory-heavy operator completes and releases memory, the manager grants more budget and the read-ahead queue automatically fills back up.

Concurrent multi-query benchmarks (TPC-H Q1, Q6, Q9, Q18 under default, 16 GB, and 8 GB limits) prove this governance works in practice: lowering the DuckDB memory limit cuts peak process RSS from 20.1 GB (default) to 15.7 GB (16 GB limit) and 11.5 GB (8 GB limit) as the governor shrinks read-ahead backlog and Q18 spills to disk—while still saturating the 25 Gbit/s NIC (24.8–25.0 Gbit/s peak). Crucially, the author highlights why an 8 GB limit still peaks at 11.5 GB RSS (and 10.4 GB on v1.5.5): `jemalloc` retains recently freed pages resident for roughly one second so they can be reused quickly; those pages are no longer counted by DuckDB's internal memory manager, so operators sizing container cgroup limits must leave headroom for allocator retention.

### Principle & Rule

- **Unified Memory Backpressure Over Static Prefetch Buffers:** Tie read-ahead prefetching to the engine's global temporary memory manager rather than an isolated fixed slot count, and size OS/container memory headroom above engine limits to absorb allocator decay windows. *(Fixed job counts (`N > 0`) ignore variable row-group sizes and concurrent join/sort spikes—risking OOM—whereas dynamic negotiation throttles I/O smoothly to 1 job under pressure and rebounds automatically once memory frees up.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Read-ahead buys throughput by holding memory; slow decoding + fast network can accumulate prefetched data and cause OOM issues.
- `read_ahead_depth` options (via `SET read_ahead_depth = 5;`): `-1` (default, unlimited depth bounded by memory), `N > 0` (at most `N` jobs ahead, with NO memory budget), `0` (read-ahead off, each scan task schedules I/O only for its own job).
- In default mode (`-1`), budget is negotiated with the temporary memory manager shared across concurrent joins, sorts, and window operators.
- Under high memory pressure, queue reservations can instantly be over budget -> queue allows only 1 job at a time (behaving close to synchronous scan); when the memory-heavy operator finishes, budget grows and the queue fills back up.
- Concurrent Q1/Q6/Q9/Q18 Peak RSS on v2.0.0-dev drops from 20.1 GB (default) to 15.7 GB (16 GB limit) to 11.5 GB (8 GB limit), with Q18 spilling to disk while peak bandwidth stays 24.8–25.0 Gbit/s.
- The 8 GB limit peaks at 11.5 GB RSS (and 10.4 GB on v1.5.5) because `jemalloc` keeps recently freed pages resident for about 1 second for reuse, which is no longer counted by DuckDB's memory manager.

**What we infer for engineering:**
- Because `N > 0` explicitly disables the memory budget, setting a high fixed `read_ahead_depth` (like 64) is safe only when row-group byte sizes and concurrent query memory footprints are predictable (e.g., dedicated single-query ETL or benchmark tuning)—not on multi-tenant ad-hoc clusters.
- In Kubernetes pods with strict cgroup OOM-killers, setting DuckDB's `memory_limit` equal to the container limit will trigger OOMKills during bursts due to jemalloc's ~1-second freed-page decay window (~30–45% temporary RSS overshoot observed at 8 GB: 10.4–11.5 GB).

*The container-safe DuckDB configuration profile below is an original operational template synthesizing DuckDB's `read_ahead_depth` semantics and the observed jemalloc RSS overshoot.*

### Worked Example (Original Created Example): Safe Memory-Governed DuckDB Configuration for Containerized Lakehouse Workers

- **Scenario:** You deploy DuckDB v2.0 inside a 16 GB Kubernetes pod running concurrent analytical joins (like TPC-H Q18) and S3 Parquet scans, and want high network throughput without cgroup OOMKills.
- **Implementation:** Keep `read_ahead_depth = -1` so the temporary memory manager dynamically shrinks read-ahead during heavy joins, set DuckDB `memory_limit` to ~65–70% of the pod cgroup ceiling (leaving headroom for jemalloc's ~1-second freed-page residency), and point `temp_directory` to fast local NVMe for operator spilling.

```text
-- Pod cgroup memory limit: 16 GB
-- Reserve ~30-35% headroom for jemalloc ~1s freed-page residency + OS overhead
SET memory_limit = '10GB';
SET temp_directory = '/mnt/nvme/duckdb_tmp';

-- Default (-1): dynamic backpressure negotiated with temporary memory manager
SET read_ahead_depth = -1;

-- ONLY override to fixed N > 0 on dedicated, memory-abundant single-query nodes:
-- SET read_ahead_depth = 64; -- Warning: disables memory budget on read-ahead!
```

- **Outcome:** Concurrent scans still saturate cloud network bandwidth when memory is free, automatically throttle read-ahead to ~1 job during heavy join spikes, and keep peak RSS safely below the 16 GB pod OOM threshold.

### How to Apply Step by Step

1. Leave `read_ahead_depth = -1` as the production default so prefetching cooperates with joins, sorts, and window operators through the temporary memory manager.
2. Size `memory_limit` conservatively below container/VM physical RAM (typically 65%–75% of cgroup limit) to accommodate jemalloc's ~1-second resident page reuse tail.
3. Configure fast local scratch storage (`temp_directory`) so memory-heavy operators can spill cleanly while read-ahead throttles down.
4. Use fixed `read_ahead_depth = N > 0` strictly for controlled single-query tuning where row-group sizes are known and RAM headroom is ample; use `0` only for diagnostic synchronous baselines.

- **Where to use:** Multi-query analytical servers, memory-constrained containers/pods, and mixed workloads combining wide remote scans with large hash joins, sorts, or window functions.
- **When NOT to use:** Do not set large fixed `read_ahead_depth = N > 0` values on multi-tenant or tight-RAM workers where a sudden 300 MB–1.5 GB row group can multiply RAM usage by `N` with zero memory-manager guardrails.
- **Verification check:** Run a mixed scan + memory-heavy join workload under an explicit `memory_limit`, record both DuckDB reported memory and OS Peak RSS, and confirm zero OOMKills plus sustained peak NIC saturation.

### Trade-Offs

- **Dynamic memory-governed depth (`-1`) vs. fixed job depth (`N > 0`)?** Dynamic mode (`-1`) eliminates OOM risk under mixed workloads at a modest ~20% throughput gap vs. hand-tuned runs (2.844 s vs. 2.227 s on Q6), whereas fixed `N > 0` maximizes steady-state saturation at the cost of turning off memory-budget enforcement for prefetched buffers.
- **Tight DuckDB `memory_limit` (8 GB) vs. generous RAM allocation (default)?** Tighter limits cut Peak RSS nearly in half (20.1 GB → 11.5 GB) while keeping ~25 Gbit/s peak network saturation, but operator disk spilling and reduced read-ahead drop average CPU utilization (48.1 → 30.3 cores) and extend wall-clock time (15.6 s → 24.2 s).

### Common Mistakes & Anti-Patterns

- Setting `read_ahead_depth = 64` globally in production assuming it still respects DuckDB's memory budget—it explicitly disables the read-ahead memory budget.
- Sizing container memory limits equal to DuckDB's `memory_limit` without budgeting for jemalloc's ~1-second freed-page residency (which caused 11.5 GB RSS under an 8 GB limit).

### Knowledge Connections

- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Illustrates live runtime governance of memory stability and the necessity of measuring true OS-level RSS alongside internal engine metrics.
- **[confirms] philosophy-design** (designing-for-performance): Demonstrates how performance optimizations (read-ahead) must be bounded by system invariants (memory safety) rather than chasing peak benchmarks blindly.

