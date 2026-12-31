# Reference Article Sections for `remote-lake-async-io-tuning`

- Original source: https://duckdb.org/2026/07/31/asynchronous-io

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

