# ART-27 · Asynchronous I/O in DuckDB: Work, Thread, Work

> How DuckDB v2.0 separates blocking remote reads from CPU execution using a producer-less read-ahead queue and memory governance to saturate 25 Gbit/s S3 links—cutting Parquet runtimes up to 3.7× and CSV scans nearly 20×.

- **Author / Organization:** Pedro Holanda · DuckDB
- **Published:** 2026-07-31
- **Track:** Performance Engineering
- **Original Source:** https://duckdb.org/2026/07/31/asynchronous-io
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/duckdb-asynchronous-io
- **Verification Proof:** 10/10 independent Q&A · Ledger 17/21 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** When analytical engines built for local SSDs query remote blob storage (such as EC2 reading Parquet or CSV files from S3), synchronous byte-range reads leave compute threads blocked waiting on HTTP latency, stalling at ~5 Gbit/s on a 25 Gbit/s NIC and leaving up to ~90% of CPU cores idle.
- **Target audience:** Database engine engineers, data platform and lakehouse architects running DuckDB/Parquet on cloud object storage, and systems performance engineers designing high-throughput asynchronous I/O pipelines.
- **Central argument:** Saturating cloud object-store bandwidth without causing out-of-memory failures requires decoupling CPU workers (`REGULAR`) from high-concurrency blocking I/O threads (`ASYNC`), keeping requests in flight via a producer-less read-ahead queue bounded by the engine's temporary memory manager, and preserving enough Parquet row-group parallelism (>= 1 row group per CPU thread) so network streams never collapse.
- **Progression:** The article traces DuckDB's shift from local SSDs to remote data lakes (DuckLake, S3/EC2) and server mode (Quack protocol), introduces the two-pool `REGULAR`/`ASYNC` architecture, details the producer-less read-ahead queue and `read_ahead_depth` memory governance, and validates the design across six TPC-H SF100 benchmark dimensions (single Parquet + tuning, cold local SSD, 976 small files, 6-point row-group sweep, concurrent 4-query memory limits, and 80.89 GB CSV) before outlining JSON, DuckDB-native, and `io_uring` next steps.

### How to Explain to Humans

Think of a restaurant kitchen where 64 chefs each walk to a warehouse down the street one ingredient at a time—90% of the kitchen stands idle waiting for deliveries. DuckDB v2.0 hires a separate fleet of delivery runners (`ASYNC` pool) who constantly fetch future boxes into a staging shelf (the read-ahead queue) whose size shrinks automatically whenever the kitchen counter gets crowded with big pots (the memory manager), while ensuring the ingredients aren't packed into a single giant crate only one runner can carry (Parquet row-group sizing).

### How LLMs Should Operationalize This

Operationalize this article when designing or tuning analytical I/O against cloud object storage: decouple CPU workers from blocking network I/O pools (`ASYNC` sized above core count, e.g. 4× capped at 256), implement producer-less read-ahead with atomic per-job countdowns and cooperative task parking, negotiate prefetch memory dynamically through the engine's temporary memory manager (avoiding unbounded OOMs and tolerating jemalloc's ~1s freed-page RSS tail), size Parquet row groups to expose >=1 RG per vCPU (~70–320 MB sweet spot rather than multi-GB single RGs), and verify real NIC saturation (e.g. 50 ms counter sampling + `s5cmd`) before tuning retries and connection counts.

## Core Principles

- **Decouple Blocking Remote I/O from CPU Execution Pools:** Keep CPU-bound operators on a core-sized `REGULAR` pool and isolate high-latency blocking HTTP/storage calls on an oversubscribed `ASYNC` pool (e.g. 4× CPU threads, capped at 256) so compute threads stay busy decoding, joining, and aggregating.
- **Keep Bandwidth Saturated via Producer-Less Read-Ahead & Task Parking:** Allow any worker entering a scan to top up a bounded read-ahead queue, schedule fetch tasks immediately on the async pool with a shared countdown, and park waiting scan tasks without blocking OS worker threads.
- **Govern Read-Ahead Depth Through the Engine's Temporary Memory Manager:** Prefetching trades RAM for network throughput; negotiating read-ahead budgets dynamically with the same memory manager used by joins, sorts, and window operators prevents OOMs and degrades gracefully under pressure.
- **Preserve Scan-Unit Parallelism Over Extreme Compression Ratios:** Because one Parquet row group is the unit of scan parallelism, exposing fewer row groups than CPU threads collapses concurrent object-store streams and destroys throughput—even if the compressed file is nearly half the size.
- **Verify Hardware Bandwidth Ceilings and Allocator Behavior Directly:** Measure actual NIC throughput time series against an independent baseline (such as `s5cmd`), isolate startup/footer latency gaps from steady-state transfer, and account for allocator page retention (such as jemalloc's ~1 s RSS tail) when interpreting memory caps.

---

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

---

## 4. Saturating 25 Gbit/s S3 Links: Parquet, Tuning Knobs, Small Files, Local SSD, and 20× Faster CSV

- **Original heading:** ## Benchmarks — ### Parquet, #### Local Disk, #### Small Files & ### CSV
- **URL:** https://software-engineering-brain.vercel.app/articles/duckdb-asynchronous-io#s3-bandwidth-saturation-and-tuning

> **Plain idea:** Across TPC-H Q6 SF100 (600M rows) on an EC2 `r7i.16xlarge` (64 vCPUs, 25 Gbit/s), DuckDB v2.0.0-dev accelerates single-file Parquet ~3× out of the box (8.230 s → 2.844 s) and ~3.7× when tuned (2.227 s), matches that ~3× gain across 976 small partitioned files (9.344 s → 2.945 s), speeds up cold local M4 Max SSD reads by ~1.5× (1.321 s → 0.883 s), and slashes an 80.89 GB CSV scan nearly 20× (877.563 s → 45.264 s).

### Full Theory & Reasoning

To quantify real-world impact without cache artifacts, DuckDB benchmarked TPC-H Query 6 at SF100 (`lineitem` = 600,037,902 rows, written as a single file per table for the main Parquet and CSV runs) stored in S3 and queried from a same-region EC2 `r7i.16xlarge` (64 vCPUs, 512 GB RAM, 25 Gbit/s NIC). Every benchmark ran 5 times reporting mean execution time with `SET enable_external_file_cache = false;` so every run pulled fresh data straight from S3. NIC throughput was sampled from the received-byte counter every 50 ms, and the 25 Gbit/s ceiling was independently verified with both a DuckDB full-file read and `s5cmd`.

On the ~22 GB single Parquet file (~4,880 row groups, ~122,880 rows/RG), synchronous DuckDB v1.5.5 stalled at ~5 Gbit/s and took 8.230 s because it could not keep enough requests in flight. Default memory-governed v2.0.0-dev dropped mean runtime to 2.844 s (almost 3× faster), ramping to ~17–18 Gbit/s and then 22–25 Gbit/s. Tuning for the machine—capping read-ahead at 64 in-flight jobs plus `SET async_threads=48; SET http_retries=8; SET http_retry_wait_ms=50; SET http_retry_backoff=2`—created fewer, hotter connections with cheap retries, flattening throughput variance and pinning the 25 Gbit/s link almost solid to hit 2.227 s (21.7% faster than untuned v2.0.0-dev and ~3.7× faster than v1.5.5). Across all three runs, NIC traces also exposed a pre-transfer startup cost: a few hundred milliseconds to open the connection, run the first TLS handshake, and open the file, a brief bump downloading the Parquet footer, and another few hundred milliseconds processing footer metadata—flagged for pre-v2.0 optimization.

Two contrasting Parquet environments validate where async I/O shines. First, on partitioned small files—976 Parquet files of 5 row groups each (~615,000 rows, ~22 MB per file)—v2.0.0-dev cut Q6 from 9.344 s to 2.945 s (~3× faster), proving read-ahead parallelizes smoothly across nearly a thousand files without bottlenecking on file opens or footer reads. Second, on local SSD cold reads (MacBook Pro Apple M4 Max, 14 cores, 36 GB RAM, OS caches cleared via macOS `purge` between runs), runtime dropped from 1.321 s to 0.883 s (~1.5× faster, ~33% reduction)—smaller than EC2/S3 because SSD latency is far lower and bandwidth higher, and negligible on hot OS-cached runs where no disk I/O happens.

The largest speedup appeared on the 80.89 GB SF100 CSV file: mean runtime plunged from 877.563 s (~878 s) on v1.5.5 to 45.264 s (~45 s) on v2.0.0-dev—nearly 20× faster—even using default untuned memory-governed read-ahead (not tuned to saturate 25 Gbit/s on average). Because CSV is row-oriented, Q6 must transfer vastly more bytes via fixed-size buffer reads instead of pruning columns, making concurrent remote reads dramatically more impactful.

### Principle & Rule

- **Benchmark Against the NIC Ceiling and Tune Connection Heat & Retries:** Always validate remote scan optimizations with cache disabled against an independently verified NIC bandwidth ceiling, then tune connection count and retry backoff to minimize steady-state variance and expose hidden startup/footer gaps. *(Wall-clock averages alone hide whether time is lost in TLS/footer startup, slow ramp-up, connection churn, or retry stalls; 50 ms NIC time-series telemetry pinpoints the exact phase bottleneck.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Benchmark setup: TPC-H Q6 at SF100 (`lineitem` = 600,037,902 rows, single file per table for main runs) on S3, EC2 `r7i.16xlarge` (64 vCPUs, 512 GB RAM, same region), mean of 5 runs, `SET enable_external_file_cache=false;`.
- Single Parquet (~22 GB, ~4,880 RGs, ~122,880 rows/RG): v1.5.5 = 8.230 s (~5 Gbit/s), v2.0.0-dev default = 2.844 s (~3×), v2.0.0-dev tuned = 2.227 s (-21.7% vs untuned, ~3.7× vs v1.5.5).
- Tuned settings: 64 in-flight jobs (`read_ahead_depth=64`) + `SET async_threads=48; SET http_retries=8; SET http_retry_wait_ms=50; SET http_retry_backoff=2` -> fewer, hotter connections + cheap retries flatten variance and nearly saturate 25 Gbit/s.
- NIC sampling: sampled received-byte counter every 50 ms; independently verified 25 Gbit/s network capacity using both a DuckDB full-file read and `s5cmd`.
- Startup overhead observed in all experiments: a few hundred ms for connection + first TLS handshake + file open -> brief bump downloading file footer -> another few hundred ms processing footer before main transfer.
- Cold local disk (MacBook Pro Apple M4 Max, 14 cores, 36 GB RAM, macOS `purge`): v1.5.5 = 1.321 s vs v2.0.0-dev = 0.883 s (~1.5× faster, ~33% reduction); negligible on hot cached runs.
- Small files (976 Parquet files × 5 RGs, ~615,000 rows, ~22 MB/file): v1.5.5 = 9.344 s vs v2.0.0-dev = 2.945 s (~3× faster).
- CSV (80.89 GB, default untuned memory-governed read-ahead): v1.5.5 = 877.563 s vs v2.0.0-dev = 45.264 s (almost 20× faster).

**What we infer for engineering:**
- Once steady-state transfer saturates 25 Gbit/s (finishing ~22 GB projection reads in ~1.7 s of actual transfer), the ~0.5 s of TLS handshake + footer download + footer parsing becomes ~20%–25% of total query latency—making metadata caching and connection pooling the next highest-leverage optimizations for short queries.
- Reducing `async_threads` from 256 (default `4 * 64`) down to 48 improved throughput because 48 warm HTTP/TLS connections avoid S3 throttling spikes and TLS handshake churn while still exceeding the bandwidth-delay product of a same-region 25 Gbit/s link.

*The benchmark & 50 ms NIC verification harness below is an original script reproducing DuckDB's methodology (`s5cmd` baseline, cache-disabled cold queries, and tuned S3 flags).*

### Worked Example (Original Created Example): 50 ms NIC Saturation & S3 Tuning Verification Harness

- **Scenario:** You upgraded an EC2 analytics worker to DuckDB v2.0 and want to verify whether your S3 Parquet scans are saturating the instance's 25 Gbit/s NIC or losing time to connection churn and retries.
- **Implementation:** First measure the hardware ceiling with `s5cmd`, then sample `/sys/class/net/<iface>/statistics/rx_bytes` every 50 ms while comparing default vs. tuned DuckDB settings with `enable_external_file_cache = false`.

```text
# 1. Establish true hardware ceiling on EC2 -> same-region S3
s5cmd cp s3://bucket/sf100/lineitem.parquet /dev/null

# 2. Sample NIC rx_bytes every 50 ms (outputs Gbit/s time series)
python3 -c '
import time
p = "/sys/class/net/ens5/statistics/rx_bytes"
prev = int(open(p).read()); t0 = time.monotonic()
for _ in range(100):
    time.sleep(0.05)
    cur = int(open(p).read())
    print(f"{time.monotonic()-t0:5.2f}s  {(cur-prev)*8/0.05/1e9:5.2f} Gbit/s")
    prev = cur
' &

# 3. Cold remote scan comparison (disable external cache!)
duckdb -c "
SET enable_external_file_cache = false;
SET read_ahead_depth = 64;
SET async_threads = 48;
SET http_retries = 8;
SET http_retry_wait_ms = 50;
SET http_retry_backoff = 2;
SELECT sum(l_extendedprice * l_discount) FROM read_parquet('s3://bucket/sf100/lineitem.parquet') WHERE ...;
"
```

- **Outcome:** Produces an exact 50 ms Gbit/s curve showing TLS/footer startup gaps, ramp-up slope, and whether steady-state transfer pins the hardware NIC limit.

### How to Apply Step by Step

1. Measure your instance's real object-store bandwidth ceiling first using an independent baseline like `s5cmd` before judging query speed.
2. Disable caches during cold benchmarks (`SET enable_external_file_cache = false;` for remote S3; OS cache purge like macOS `purge` for local SSD) and average across >=5 runs.
3. Sample NIC received-byte counters at 50 ms granularity to separate TLS/footer startup latency from steady-state transfer saturation.
4. For dedicated high-bandwidth nodes where default async I/O shows throughput variance, benchmark fewer hotter `async_threads` (e.g. 48 on 64 vCPUs) plus cheap exponential retries (`http_retries=8`, `http_retry_wait_ms=50`, `http_retry_backoff=2`).

- **Where to use:** Cloud data lake queries over S3/GCS/Blob (single large Parquet, hundreds of partitioned ~20 MB Parquet files, or large uncompressed UTF-8 CSV exports) and cold local SSD analytical pipelines.
- **When NOT to use:** Do not expect large speedups on hot, OS-cached local SSD workloads, and do not blindly apply high fixed `read_ahead_depth = 64` tuning flags to shared multi-tenant servers with tight RAM.
- **Verification check:** Confirm the 50 ms NIC curve reaches >=85%–95% of your `s5cmd` ceiling during the scan body and that total runtime improves consistently across 5 cache-disabled iterations.

### Trade-Offs

- **Parquet vs. CSV over remote object storage with async I/O?** Although CSV gets the flashier relative speedup (~20×: 877.563 s → 45.264 s), Parquet still finishes ~16× faster in absolute time (2.844 s vs. 45.264 s) because columnar compression and projection pushdown cut transfer volume from 80.89 GB down to a fraction of 22 GB.
- **Single 22 GB file vs. 976 small partitioned (~22 MB) files on S3?** With async I/O, 976 small files run in 2.945 s vs. 2.844 s for a single file (only ~3.5% overhead), eliminating the steep small-file penalty seen under synchronous I/O (9.344 s vs. 8.230 s) as long as files still contain multiple row groups (~22 MB).

### Common Mistakes & Anti-Patterns

- Leaving `enable_external_file_cache` or OS page caches warm during I/O benchmarks, mistaking RAM speed for remote storage throughput.
- Assuming more `async_threads` always yields higher S3 throughput—256 cold threads can underperform 48 hotter connections with fast retries.

### Knowledge Connections

- **[confirms] philosophy-design** (designing-for-performance): Reinforces Ousterhout's rule to measure actual critical paths (50 ms NIC counters, TLS/footer gaps, `s5cmd` ceiling) rather than optimizing blindly.
- **[updates] arch-hard-parts** (managing-analytical-data): Provides 2026 empirical proof that async read-ahead handles nearly 1,000 partitioned 22 MB Parquet files on S3 with <4% overhead vs. a single file.

---

## 5. Parquet Row-Group Parallelism Cliffs and Multi-Query Core Utilization

- **Original heading:** #### Large Row Groups & #### Concurrent Queries
- **URL:** https://software-engineering-brain.vercel.app/articles/duckdb-asynchronous-io#row-group-parallelism-and-concurrency

> **Plain idea:** Async I/O cannot invent parallelism that the file layout destroys: because one Parquet row group is DuckDB's unit of scan parallelism, shrinking a file from 306 row groups to 1 giant row group cuts file size nearly in half (~21.4 GB → ~12.3 GB) yet slows Q6 by 12× (2.11 s → 25.26 s). When parallelism is preserved under 4 concurrent TPC-H queries, async I/O rescues ~90% idle CPUs (5.9 → 48.1 average cores) and cuts total runtime more than in half (35.8 s → 15.6 s).

### Full Theory & Reasoning

To map the limits of Parquet physical layout under asynchronous I/O, DuckDB generated six single-file versions of the SF100 `lineitem` table (600,037,902 rows) varying only the requested row group (RG) size and ran TPC-H Q6 on DuckDB v2.0.0-dev (64-vCPU `r7i.16xlarge`): (1) 122,880 rows/RG (4,886 RGs, ~4 MB/RG, ~21,600 MB total) → 2.74 s; (2) 1,966,080 rows/RG (306 RGs, ~70 MB/RG, ~21,400 MB total) → 2.11 s (fastest); (3) 9,375,593 rows/RG (64 RGs, ~320 MB/RG, ~20,500 MB total) → 2.27 s; (4) 62,914,560 rows/RG (10 RGs, ~1,500 MB/RG, ~14,700 MB total) → 3.69 s; (5) 150,009,476 rows/RG (4 RGs, ~3,200 MB/RG, ~12,800 MB total) → 8.01 s; and (6) 600,037,902 rows/RG (1 RG, ~12,300 MB/RG, ~12,300 MB total) → 25.26 s.

This U-shaped curve reveals a fundamental cloud-analytics law. Growing row groups from ~4 MB to ~70 MB amortizes S3 HTTP request latency over larger byte transfers, speeding Q6 from 2.74 s down to 2.11 s. However, a row group is DuckDB's unit of Parquet scan parallelism, so a scan should ideally expose at least one row group per system thread (64 RGs on a 64-vCPU machine still finishes in 2.27 s). Once the file has fewer row groups than CPU threads, parallelism collapses: because Q6's projections and physical column layout produce two fetch requests per row group, 4 RGs expose only ~8 concurrent S3 streams (8.01 s), and 1 RG collapses I/O to just two giant streams (25.26 s). Remarkably, this 12× slowdown happens even though larger row groups compressed the file to nearly half the size (~12,300 MB vs. ~21,600 MB)—proving that extra network bandwidth from moderately sized row groups is far cheaper than lost stream parallelism.

The payoff of preserving parallelism magnifies dramatically under concurrent multi-query workloads. Running TPC-H queries Q1, Q6, Q9, and Q18 simultaneously against the SF100 Parquet dataset on S3 in a single DuckDB instance (mixing scans, aggregations, and joins with varying CPU/memory demands) exposed how severely synchronous I/O starves modern cloud hardware. With default memory, v1.5.5 took 35.8 s while averaging only 5.9 of 64 cores (peak 35.7 cores, peak 10.7 Gbit/s, peak RSS 14.5 GB)—meaning ~90% of the machine sat idle waiting on synchronous S3 reads. DuckDB v2.0.0-dev finished all four queries in 15.6 s (less than half the time), averaging 48.1 cores, hitting all 64.0 cores at peak, and saturating 24.9 Gbit/s (peak RSS 20.1 GB).

Under constrained memory limits, the same concurrent mix stayed dramatically faster with async I/O: at a 16 GB limit, v2.0.0-dev finished in 22.7 s (35.2 avg / 63.4 peak cores, 24.8 Gbit/s, 15.7 GB RSS) vs. v1.5.5's 35.6 s (6.1 avg / 25.7 peak cores, 17.4 Gbit/s, 14.1 GB RSS); at an 8 GB limit, v2.0.0-dev finished in 24.2 s (30.3 avg / 63.7 peak cores, 25.0 Gbit/s, 11.5 GB RSS) vs. v1.5.5's 35.9 s (6.9 avg / 38.8 peak cores, 16.8 Gbit/s, 10.4 GB RSS). Even when memory governance throttles read-ahead and Q18 spills to disk, asynchronous I/O continues to hit the 25 Gbit/s network ceiling and keeps 4.4×–5.8× more cores productive.

### Principle & Rule

- **Expose at Least One Row Group per Compute Thread:** Size Parquet row groups to balance HTTP latency amortization (~70–320 MB) against core count so every analytical scan exposes >= 1 row group per vCPU—never sacrificing scan parallelism for marginal file-size compression. *(Object-store bandwidth scales with concurrent HTTP streams; when row-group count falls below thread count, both network streams and CPU cores collapse even though total bytes on disk shrink.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Large Row Groups sweep on SF100 `lineitem` (DuckDB 2.0.0-dev, 64 vCPUs): 122,880 rows/RG (4,886 RGs, ~4 MB, ~21,600 MB) = 2.74 s; 1,966,080 rows/RG (306 RGs, ~70 MB, ~21,400 MB) = 2.11 s; 9,375,593 rows/RG (64 RGs, ~320 MB, ~20,500 MB) = 2.27 s; 62,914,560 rows/RG (10 RGs, ~1,500 MB, ~14,700 MB) = 3.69 s; 150,009,476 rows/RG (4 RGs, ~3,200 MB, ~12,800 MB) = 8.01 s; 600,037,902 rows/RG (1 RG, ~12,300 MB, ~12,300 MB) = 25.26 s.
- A row group is DuckDB's unit of Parquet scan parallelism; ideally expose at least 1 row group per system thread.
- On Q6, projections and column locations emit 2 fetch requests per RG: 4 RGs expose only ~8 concurrent S3 streams (8.01 s), and 1 RG reduces I/O to 2 giant streams (25.26 s), despite compressing the file to little over half the 4,886-RG file size.
- Concurrent TPC-H Q1, Q6, Q9, Q18 in one DuckDB instance (default mem): v1.5.5 = 35.8 s (5.9 avg / 35.7 peak CPU, 10.7 Gbit/s peak bw, 14.5 GB RSS — ~90% idle) vs v2.0.0-dev = 15.6 s (48.1 avg / 64.0 peak CPU, 24.9 Gbit/s peak bw, 20.1 GB RSS).
- Concurrent Q1/Q6/Q9/Q18 at 16 GB limit: v1.5.5 = 35.6 s (6.1 avg / 25.7 peak CPU, 17.4 Gbit/s, 14.1 GB RSS) vs v2.0.0-dev = 22.7 s (35.2 avg / 63.4 peak CPU, 24.8 Gbit/s, 15.7 GB RSS).
- Concurrent Q1/Q6/Q9/Q18 at 8 GB limit: v1.5.5 = 35.9 s (6.9 avg / 38.8 peak CPU, 16.8 Gbit/s, 10.4 GB RSS) vs v2.0.0-dev = 24.2 s (30.3 avg / 63.7 peak CPU, 25.0 Gbit/s, 11.5 GB RSS).

**What we infer for engineering:**
- Because cloud billing is driven by compute-instance seconds far more than minor S3 storage savings, compacting lakehouse tables into giant multi-GB row groups to save ~40% on S3 storage can paradoxically raise compute costs by >10× on 64-vCPU analytical workers.
- Choosing ~1M–2M rows per row group (~70–128 MB compressed) hits the resilient sweet spot: large enough to amortize S3 per-request latency and avoid thousands of tiny footers/GETs, yet small enough to expose hundreds of parallel scan jobs on 64–128 vCPU nodes and keep per-job prefetch memory modest.

*The Parquet layout audit SQL snippet below is an original diagnostic query for catching under-partitioned giant row groups before they silently throttle cloud query engines.*

### Worked Example (Original Created Example): Parquet Row-Group Parallelism Audit & Re-Compaction Gate

- **Scenario:** A data engineering team compacted an S3 Parquet table with huge row groups to reduce storage bills, and query latency on 64-vCPU DuckDB v2.0 workers suddenly regressed by 5×–10×.
- **Implementation:** Inspect `parquet_metadata()` across the S3 dataset to verify total row-group count against worker vCPU count and median compressed RG size, then rewrite offending partitions targeting ~1M–2M rows/RG (~70–128 MB).

```text
-- Audit row-group parallelism for a 64-vCPU cloud worker
WITH rg_stats AS (
  SELECT
    file_name,
    row_group_id,
    max(row_group_num_rows) AS rg_rows,
    sum(total_compressed_size) / (1024.0 * 1024.0) AS rg_mb
  FROM parquet_metadata('s3://bucket/lake/lineitem/*.parquet')
  GROUP BY file_name, row_group_id
)
SELECT
  count(*) AS total_row_groups,
  round(avg(rg_rows)) AS avg_rows_per_rg,
  round(median(rg_mb), 1) AS median_rg_mb,
  CASE
    WHEN count(*) < 64 THEN 'FAIL: fewer RGs than 64 vCPUs (parallelism cliff)'
    WHEN median(rg_mb) > 512 THEN 'WARN: oversized RGs hurt prefetch memory & streams'
    ELSE 'OK: healthy scan parallelism'
  END AS layout_status
FROM rg_stats;

-- Rewrite toward the ~70 MB / ~2M-row sweet spot
COPY (SELECT * FROM read_parquet('s3://bucket/lake/lineitem/*.parquet'))
TO 's3://bucket/lake/lineitem_opt.parquet'
(FORMAT PARQUET, ROW_GROUP_SIZE 1966080);
```

- **Outcome:** Catches under-parallelized giant row groups automatically during table compaction, restoring >=1 RG per vCPU so async I/O saturates all 64 cores and the 25 Gbit/s link.

### How to Apply Step by Step

1. Audit Parquet metadata (`parquet_metadata`) on hot lakehouse tables to verify total row groups >= max worker vCPU count (ideally 2×–5× vCPU count for load balancing).
2. Target ~70–320 MB compressed row groups (~1M–2M rows for typical fact tables) rather than multi-GB single row groups or sub-5 MB fragments.
3. Measure multi-query concurrency (not just single-query latency) tracking wall-clock time, average/peak CPU cores, peak NIC bandwidth, and peak OS RSS.
4. Prevent storage-focused compaction jobs from merging row groups above 512 MB unless the table is strictly archival and rarely scanned interactively.

- **Where to use:** Lakehouse ETL compaction pipelines (DuckLake, Iceberg, Delta, raw S3 Parquet) feeding multi-core analytical engines (16–128+ vCPUs) and concurrent BI/analytics clusters.
- **When NOT to use:** Cold compliance/archive tables queried once a year where storage compression cost outweighs query wall-clock speed, or tiny tables (<50 MB total) where a single row group already completes in milliseconds.
- **Verification check:** Verify `total_row_groups >= worker_vcpus` in `parquet_metadata()` and confirm that running 4 concurrent queries utilizes >50% average CPU cores while peaking near the NIC bandwidth limit.

### Trade-Offs

- **Maximum Parquet compression (1–4 giant RGs) vs. parallelizable RGs (64–306 RGs)?** Collapsing SF100 `lineitem` to 1 RG cuts storage from ~21.4 GB to ~12.3 GB (~42% smaller), but destroys stream parallelism and inflates Q6 runtime 12× (2.11 s → 25.26 s). For active analytical tables, paying for moderately larger files saves far more in compute latency and cloud instance cost.
- **Tiny row groups (~4 MB / 4,886 RGs) vs. medium row groups (~70 MB / 306 RGs)?** Very small row groups preserve high parallelism and fine-grained min/max skipping, but pay extra per-request S3 latency and footer metadata overhead (2.74 s vs. 2.11 s at ~70 MB RGs).

### Common Mistakes & Anti-Patterns

- Optimizing Parquet table compaction solely for minimum file size on S3, unknowingly collapsing row groups below the worker vCPU count and causing a 4×–12× latency regression.
- Evaluating a database engine upgrade on a single trivial query without testing concurrent mixed workloads (scans + joins + aggregations) under realistic memory limits.

### Knowledge Connections

- **[updates] arch-hard-parts** (managing-analytical-data): Adds a concrete physical-layout invariant for cloud lakehouses: Parquet row-group count must stay >= compute thread count so decoupled storage does not collapse into single-stream I/O.
- **[confirms] philosophy-design** (designing-for-performance): Confirms that local sub-optimizations (maximizing compression ratio in isolation) can severely degrade end-to-end system performance when they break parallelism.

---

## Diagrams & Visual Models

### Figure 4 (Inspected Read-Ahead Cycle SVG) — DuckDB Producer-Less Read-Ahead Queue & Cooperative Parking Cycle

- **What it shows:** The end-to-end lifecycle of a read-ahead job: any regular worker looking for scan work produces job 14 (2 fetch tasks scheduled immediately before queue admission), jobs [13, 12, 11] sit in claim order, two `ASYNC` workers execute job 11's fetches while blocked on S3 until job 11's I/O countdown hits 0, unblocking the parked scan task claimed by a regular worker—while claiming job 11 immediately releases a queue slot for any worker to refill.
- **How to read:** Follow clockwise from top-left: regular CPU worker produces a job and dispatches fetches immediately → job enters back of claim-order queue → front job's fetches run concurrently on `ASYNC` pool (blocked in S3) → a regular worker claims the oldest job (freeing a queue slot via the dashed green feedback arrow) and either decodes or parks until the countdown hits 0 (dashed gray unblock arrow).
- **Key insight:** There is no dedicated producer thread and no worker thread ever sleeps on S3: slot refill is opportunistic on claim, fetch completion is out-of-order via an atomic countdown, and parked scan tasks can resume on any regular worker.

```text
+------------------------+     produces job 14      +-----------------------------------------+
|   any regular worker   | --(2 fetch tasks sched   |     read-ahead job queue (claim order)  |
| looking for scan work  |   before queue admit)--> |  back: [job 13] -> [job 12] -> [job 11] |
+------------------------+                          +--------------------+-----------+--------+
            ^                                                            |           |
            |       claim releases the slot; any worker may refill       |           | job 11's
            +------------------------------------------------------------+           | fetch tasks
                                                                         |           v
                                                    claim oldest         |  +---------------------+
                                                          |              |  | ASYNC worker (S3)   |
                                                          v              |  | ASYNC worker (S3)   |
                                     +---------------------------------+ |  +----------+----------+
                                     |  regular worker runs scan task  | |             |
                                     | claims job 11; decodes after IO | |             v
                                     | (if pending: parks; resumes on  | |  +---------------------+
                                     |       ANY regular worker)       | |  | job 11 countdown=0  |
                                     +----------------+----------------+ |  +----------+----------+
                                                      ^                  |             |
                                                      +--- unblocks parked scan task --+
```

### Figure 5 (Inspected 3-Way Network Throughput SVG) — TPC-H Q6 SF100 S3 Network Throughput: Sync v1.5.5 vs. Default & Tuned Async v2.0.0-dev

- **What it shows:** NIC throughput (0–25 Gbit/s, sampled every 50 ms) over time for three runs on an EC2 `r7i.16xlarge` (25 Gbit/s NIC limit): tuned v2.0-dev (green) hits a flat 25 Gbit/s plateau (~0.5–2.2 s, mean 2.227 s); default memory-governed v2.0-dev (blue) steps through ~17–18 Gbit/s then ~22–25 Gbit/s (~0.6–2.6 s, mean 2.844 s); synchronous v1.5.5 (orange) oscillates around ~5 Gbit/s out to ~9.1 s (mean 8.230 s), with all three showing an early footer-download bump and pre-transfer gaps.
- **How to read:** Read left to right from query start (0 s) to completion: note the first ~0.1–0.6 s gap (connection/TLS open → tiny footer bump → footer parsing), then compare the vertical height (Gbit/s bandwidth saturation) and horizontal span (runtime) of the three curves against the dashed 25 Gbit/s hardware ceiling.
- **Key insight:** Synchronous I/O wastes 80% of the 25 Gbit/s link (~5 Gbit/s); default async I/O recovers ~3× speed automatically, and tuning hotter connections + cheap retries eliminates ramp/variance to pin the wire at 25 Gbit/s—leaving TLS/footer startup as the next visible bottleneck.

```text
Gbit/s
 25 |--[Network limit: 25 Gbit/s (r7i.16xlarge NIC)]-------------------------
    |      /============\   <-- v2.0-dev Tuned (2.227 s, flat 25 Gbit/s)
 20 |     |       /^^^\ |
    |     |  /^^^/     \|   <-- v2.0-dev Default (2.844 s, 17-18 -> 22-25)
 15 |     | |           |
 10 |     | |           |
  5 |     | |  /\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\/\  v1.5.5
    |  ^  | | /  (sync ~5 Gbit/s, mean 8.230 s)                    \
  0 +--+--+-+-+---------+---------+---------+---------+-------------+--> Time (s)
    0  ^    1           2         4         6         8             9
       +-- TLS/open gap -> footer bump -> footer-parse gap
```

## DuckDB v1.5.5 (Synchronous) vs. v2.0.0-dev (Asynchronous I/O) Across TPC-H SF100 Workloads

| Workload & Storage | v1.5.5 (Sync) | v2.0.0-dev (Async) | Speedup & Key Mechanism |
| --- | --- | --- | --- |
| Single Parquet (~22 GB, S3, EC2 r7i.16xlarge) | 8.230 s (~5 Gbit/s) | 2.844 s default / 2.227 s tuned | ~3× default / ~3.7× tuned (25 Gbit/s saturated via 64 jobs, 48 async threads, cheap retries) |
| 976 Small Parquet Files (~22 MB each, S3) | 9.344 s | 2.945 s | ~3× faster; read-ahead parallelizes across files without open/footer bottlenecks |
| Cold Local SSD (M4 Max, 14 cores, `purge`) | 1.321 s | 0.883 s | ~1.5× faster (~33% reduction); smaller gap due to low SSD latency, negligible when hot |
| Concurrent Q1+Q6+Q9+Q18 (S3, default / 16 GB / 8 GB) | 35.8 s / 35.6 s / 35.9 s (~6 avg cores) | 15.6 s / 22.7 s / 24.2 s (48.1 / 35.2 / 30.3 cores) | >2× faster default; rescues ~90% idle CPUs; memory governor cuts RSS (20.1→15.7→11.5 GB) at ~25 Gbit/s |
| Single CSV (80.89 GB UTF-8, S3, untuned) | 877.563 s | 45.264 s | Almost 20× faster; row-oriented volume and fixed-size buffer reads amplify remote concurrency |
| Parquet Row-Group Extreme (306 RGs vs. 1 RG, S3) | — (v2.0.0-dev sweep) | 2.11 s (306 RGs, ~21.4 GB) vs. 25.26 s (1 RG, ~12.3 GB) | 12× penalty when RGs < vCPUs (2 giant streams); scan parallelism beats file-size compression |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] arch-hard-parts#managing-analytical-data** (2026-07-31): Updates SAHP Ch. 14 on decoupled cloud data lakes with 2026 empirical evidence from DuckDB v2.0: separating compute (EC2) from blob storage (S3) leaves ~90% of CPU cores idle under synchronous reads unless the engine uses memory-governed async read-ahead AND tables maintain >=1 Parquet row group per vCPU (~70–320 MB sweet spot).
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-07-31): Confirms Ousterhout's critical-path performance principle: profiling actual 50 ms NIC counters against an `s5cmd` 25 Gbit/s baseline immediately identifies sync I/O starvation, TLS/footer startup gaps, and the paradox where maximizing Parquet compression (1 giant RG) slows queries 12× by destroying parallelism.
- **[CONFIRMS] pragmatic-programmer#concurrency** (2026-07-31): Confirms PRAG Ch. 6 concurrency design via DuckDB's clean separation of `REGULAR` compute workers and oversubscribed `ASYNC` I/O threads coordinated through a producer-less claim queue, atomic per-job countdowns, and cooperative task parking.
- **[CONFIRMS] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-07-31): Confirms FSA2 Ch. 6 on active governance and measurement fidelity: DuckDB governs memory safety dynamically via a shared temporary memory manager that throttles read-ahead under pressure, while proving OS RSS measurements must account for allocator internals like jemalloc's ~1-second freed-page residency.
