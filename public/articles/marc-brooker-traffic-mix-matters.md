# ART-29 · Traffic mix matters

> Why synthetic load tests miss catastrophic outages when key skew pushes lock-bound and cache-bound throughput orders of magnitude in opposite directions—and how single-mode, lock-free architectures like Aurora DSQL reduce workload sensitivity.

- **Author / Organization:** Marc Brooker · Marc Brooker
- **Published:** 2026-11-18
- **Track:** Performance Engineering
- **Original Source:** https://brooker.co.za/blog/2026/11/18/workload-mix.html
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/marc-brooker-traffic-mix-matters
- **Verification Proof:** 10/10 independent Q&A · Ledger 8/10 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Engineering teams routinely run lab load tests that pass cleanly yet completely miss latent production outages (as highlighted in the M365 outage preliminary report) because their synthetic traffic mix, SKU distribution, and key skew fail to match real production workloads.
- **Target audience:** Performance engineers, SREs, database and distributed-systems architects, and backend engineers designing load tests, benchmarks, capacity models, or transaction/storage architectures.
- **Central argument:** System performance is extraordinarily sensitive to workload mix—throughput can shift by multiple orders of magnitude in BOTH directions from subtle factors like Zipf key skew, hurting lock-contended systems via global concurrency starvation while dramatically helping LRU-cached systems. Therefore, load tests must mirror production traffic mix and skew, and resilient architectures should actively minimize workload sensitivity via optimistic concurrency control (OCC) and a single cost/latency mode.
- **Progression:** Brooker opens with a striking quote from the preliminary M365 outage report blaming lab traffic mix and SKUs, demonstrates opposing Zipf-skew sensitivity with two 16-thread relational database mental models (a FIFO lock table where skew collapses throughput vs. an in-memory LRU cache over slower storage where skew boosts log-scale throughput), synthesizes why benchmarks fail in either direction, and closes with an architectural prescription favoring OCC and single-mode storage as embodied in Aurora DSQL.

### How to Explain to Humans

Explain it as a tug-of-war inside every database: imagine 16 cashiers (worker threads). If one item needs a manager key (lock table), sending 80% of customers to that single hot key freezes the line and leaves the rest of the store idle. Now imagine the cashiers keep popular items right under the counter (LRU cache) and walk to the warehouse for rare ones: sending 80% of customers to the same hot items makes the store orders of magnitude faster. Because the exact same workload skew breaks one mechanism and turbocharges the other, a load test with the wrong mix doesn't just give noisy numbers—it can lie by orders of magnitude in either direction.

### How LLMs Should Operationalize This

Apply this model whenever auditing load tests, interpreting database benchmarks, or evaluating storage/concurrency architectures: never assume uniform keys (Zipf=0) represent a conservative or realistic test, because uniform traffic hides hot-key lock starvation (global concurrency limit underutilization) while overly skewed traffic flatters LRU caches (hiding storage-miss cliffs). Measure production key skew and SKU mix, sweep Zipf skew in both directions during load testing, and favor single cost/latency mode storage and optimistic concurrency control (OCC, as in Aurora DSQL) when designing systems that must stay predictable across changing workload mixes.

## Core Principles

- **Traffic Mix Separates Great Load Tests from Wasted Effort:** A load test whose key distribution, read/write blend, or SKU mix diverges from production can silently miss latent outage-triggering bottlenecks while reporting healthy lab numbers.
- **Workload Skew Pushes Locks and Caches in Opposite Directions:** Higher Zipf key skew collapses throughput under pessimistic locking (hot-key queues starving global worker threads) while boosting log-scale throughput under LRU caching—so no single synthetic distribution is universally conservative.
- **Hot Keys Starve Global Concurrency Pools:** When requests claim a scarce worker thread before waiting in a per-key FIFO lock queue, contention on a tiny subset of keys pins the concurrency pool and leaves the rest of the machine underutilized.
- **Minimize Workload Sensitivity via Single-Mode Latency and OCC:** Architectures with a single cost/latency mode (no steep cache-hit vs. slow-store cliff) and optimistic concurrency control (nobody holding resources waiting on locks), as in Aurora DSQL, stay far more stable across shifting traffic mixes.

---

## 1. Why Traffic Mix Makes or Breaks Load Tests—and How Hot Keys Collapse Lock-Table Throughput

- **Original heading:** Traffic mix matters & Lock Table Simulator
- **URL:** https://software-engineering-brain.vercel.app/articles/marc-brooker-traffic-mix-matters#lock-contention-and-traffic-mix

> **Plain idea:** A lab load test with the wrong traffic mix and SKU distribution can miss a real outage completely. In a lock-based database model with 16 worker threads, even modest key skew causes requests for a few hot keys to pile up in FIFO queues, tying up the global thread pool and starving the rest of the machine.

### Full Theory & Reasoning

Marc Brooker anchors his argument in a single telling sentence from the preliminary report on an M365 outage: 'Our normal load testing did not detect the latent issue because [of] the traffic mix and SKUs used in our labs.' While complex production outages always involve many interacting factors, Brooker singles out traffic mix as the decisive boundary between a genuinely valuable load test and a complete waste of engineering time—because the performance of computer systems is extraordinarily sensitive to workload mix.

To make this sensitivity concrete without hand-waving, Brooker introduces a minimal relational database mental model: a table of per-key locks where every incoming transaction arrives with a key, acquires and holds the lock for that key during execution, and then releases the lock upon completion. His interactive simulator models this with a clean, exact queueing setup: 16 worker threads represent the system's global concurrency limit; each request takes one of the 16 threads, waits in a FIFO queue for the lock on its key, holds the lock for an exponentially distributed duration with a mean of 1 ms, and then frees both the lock and its worker thread. Keys are sampled from a Zipf distribution over N keys, where a Zipf coefficient of 0 represents a purely uniform key distribution.

As the Zipf coefficient increases above 0, system throughput drops dramatically. The underlying mechanism is not merely that one hot key runs serially, but a compounding interaction with the global concurrency limit: requests targeting a small number of highly contended keys claim scarce worker threads and sit blocked inside FIFO lock queues, preventing those threads from serving uncontended keys. The result is severe underutilization of the rest of the machine's resources even though plenty of independent work exists—a failure mode that a uniform (Zipf = 0) lab benchmark will never reveal.

### Principle & Rule

- **Contended Hot Keys Weaponize Global Concurrency Limits:** Always test lock-bearing services under realistic Zipf key skew and production SKU mixes—never rely solely on uniform random keys to validate capacity or concurrency limits. *(Under uniform traffic, all 16 worker threads stay busy on disjoint keys; under skewed traffic, hot-key FIFO queues consume worker slots and collapse total throughput while leaving unrelated machine resources idle.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Quotes the preliminary report on the previous week's M365 outage: 'Our normal load testing did not detect the latent issue because [of] the traffic mix and SKUs used in our labs.'
- States that traffic mix 'makes the difference between a great load test and a complete waste of time' and that 'The performance of computer systems is extremely sensitive to workload mix.'
- Model 1 (lock table simulator): mental model of a relational database where each transaction takes a lock during execution; configurable Keys (N); 16 worker threads; each request takes one thread, waits in a FIFO queue for the lock on its key, holds the lock for an exponentially distributed time (mean 1 ms), then releases it and frees its thread; keys drawn from a Zipf distribution over N keys (coefficient 0 = uniform).
- Observes that more skewed distributions yield lower throughput because a small number of keys are highly contended, causing underutilization of the rest of the machine's resources driven by the global concurrency limit.

**What we infer for engineering:**
- Any fixed connection pool, database worker pool, or thread-per-request server exhibits the same head-of-line thread starvation whenever locks are acquired inside the bounded worker pool without per-key admission shedding or concurrency isolation.
- SKU mix matters in the same structural way as key skew: different customer tiers/SKUs often carry different concurrency caps, lock granularities, tenant densities, and hot-partition ratios that change where contention manifests.

*The Python Zipf lock-contention simulator script below is an original teaching implementation faithfully reproducing the exact parameters described in Marc Brooker's lock-table caption (16 workers, FIFO key lock, Exp(mean=1ms), Zipf over N keys).*

### Worked Example (Original Created Example): Zipf Lock-Table Contention Sweep (Reproducing Brooker's 16-Worker Model)

- **Scenario:** Your team's lab load test runs with uniform random user IDs and reports near-100% worker utilization, but production suffers sudden throughput drops whenever a celebrity tenant or popular SKU receives bursty writes.
- **Implementation:** Parameterize your load generator with a Zipf key sampler across coefficients from 0.0 (uniform) to 1.4 over the same keyspace N and fixed concurrency limit (16 workers), measuring both throughput and idle-resource ratio caused by per-key FIFO queueing.

```text
import math, random, heapq

def zipf_weights(n: int, s: float) -> list[float]:
    w = [1.0 / ((k + 1) ** s) for k in range(n)]
    total = sum(w)
    return [x / total for x in w]

def simulate_lock_table(n_keys=1000, zipf_s=0.0, workers=16, mean_ms=1.0, ops=20000):
    # Discrete-event approximation: 16 worker slots, per-key FIFO lock queue
    probs = zipf_weights(n_keys, zipf_s)
    keys = random.choices(range(n_keys), weights=probs, k=ops)
    key_free_at = [0.0] * n_keys
    worker_free = [0.0] * workers
    heapq.heapify(worker_free)
    total_hold = 0.0
    for key in keys:
        t_worker = heapq.heappop(worker_free)
        t_start = max(t_worker, key_free_at[key])  # waits in FIFO queue for key lock
        hold = random.expovariate(1.0 / mean_ms)
        t_done = t_start + hold
        key_free_at[key] = t_done
        total_hold += hold
        heapq.heappush(worker_free, t_done)
    makespan_ms = max(worker_free)
    throughput_ops_s = (ops / makespan_ms) * 1000.0
    effective_util = total_hold / (makespan_ms * workers)
    return throughput_ops_s, effective_util
```

- **Outcome:** Sweeping `zipf_s` from `0.0` upward immediately exposes the exact skew threshold where hot-key FIFO waiting pins the 16 workers, driving effective utilization and throughput sharply downward long before CPU saturates.

### How to Apply Step by Step

1. Extract real key-frequency distributions (e.g., top-1%, top-0.1% hot-key share) and SKU/operation ratios from production telemetry before authoring a load test.
2. Replace purely uniform random ID generators with parameterized Zipf (or empirical replay) key generators covering both typical production skew and peak incident skew.
3. Instrument worker-pool/connection-pool wait states separately from active execution time so lock-induced resource underutilization is immediately visible.
4. Run lock-bearing endpoints across a sweep of skew levels (starting at Zipf = 0 up to worst-case hot-key concentration) and record throughput collapse thresholds.

- **Where to use:** Load testing and capacity planning for relational databases, inventory/ledger services, distributed lock managers, multi-tenant control planes, and any bounded thread-pool service.
- **When NOT to use:** Purely stateless, lock-free compute pipelines with zero shared mutable keys where key identity has no effect on execution path or concurrency queueing.
- **Verification check:** Verify that your load test report explicitly logs the key-skew distribution (e.g., Zipf exponent or top-K key share), SKU breakdown, and active vs. lock-blocked worker utilization.

### Trade-Offs

- **Replay captured production traffic vs. parameterized synthetic Zipf generator?** Production replay captures hidden SKU correlations and real bursts accurately, but poses privacy/PII hurdles and only tests yesterday's mix; parameterized Zipf sweeps are easy to automate in CI and let you stress-test future skew shifts beyond today's baseline.
- **Increase global worker-thread concurrency limit vs. add per-key concurrency caps / load shedding?** Raising the global thread count briefly delays total pool starvation for cold keys, but increases memory/context-switch overhead and deepens queues on hot keys; per-key admission limits protect uncontended keys without inflating global concurrency.

### Common Mistakes & Anti-Patterns

- Running lab load tests with purely uniform random keys (`Zipf = 0`) and declaring a lock-heavy database 'load-tested for 10× traffic'.
- Measuring only CPU utilization during a load test and assuming low CPU means abundant headroom, when global worker threads are actually stalled behind a handful of contended key locks.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (concurrency): Confirms PRAG's concurrency warnings: shared mutable state protected by locks couples independent threads via a shared concurrency pool, turning localized hot-key contention into global underutilization.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirms FSA2's governance thesis: performance fitness functions only guard real architecture characteristics when the benchmark workload mirrors production traffic mix and SKUs.

---

## 2. The Opposite Curve: How LRU Caching Makes Skew Swing Throughput Orders of Magnitude Both Ways

- **Original heading:** In-Memory Cache Simulator & Bidirectional Throughput Sensitivity
- **URL:** https://software-engineering-brain.vercel.app/articles/marc-brooker-traffic-mix-matters#cache-amplification-and-bidirectional-skew

> **Plain idea:** In a Postgres-style database with an in-memory LRU cache in front of slower storage, higher key skew does the exact opposite of lock contention: throughput climbs by orders of magnitude on a log scale because hot keys stay in RAM. Because real systems contain both locks and caches, guessing the wrong workload skew can make a benchmark lie wildly in either direction.

### Full Theory & Reasoning

To show why load testing cannot simply pick 'high skew = pessimistic' or 'uniform = pessimistic', Brooker contrasts the lock table with a second equally standard mental model of a single-system relational database such as Postgres: a fast, local, in-memory cache holding a fraction of accessed data, backed by a slower storage layer holding the rest of the dataset.

His second interactive simulator reuses the exact same 16 worker threads and the same Zipf key distribution over N keys (with coefficient 0 = uniform), while adding two cache parameters: cache size (expressed as % of keys) and cache speed advantage (how many × faster the cache is than storage). Each request acquires one of the 16 worker threads and reads its key: an LRU cache hit completes at cache speed, while a miss goes to backing storage (taking an exponentially distributed time with a mean of 1 ms) and inserts the key into the LRU cache. Crucially, Brooker calls explicit attention to the log scale on the throughput axis.

The resulting curve slopes in the exact opposite direction of the lock-table curve: over a broad range, the more skewed the key distribution, the dramatically higher the system's throughput, because hot keys concentrate inside the finite LRU cache and bypass the 1 ms backing store. This bidirectional sensitivity is the article's sharpest insight: throughput can vary by multiple orders of magnitude in BOTH directions from properties as subtle as key skew. A uniform test makes a cached database look unrealistically slow (hiding lock contention while exaggerating storage misses), whereas an overly skewed test makes it look unrealistically fast on reads (masking catastrophic cache-miss cliffs when traffic flattens out). While especially pronounced in relational database-shaped systems, Brooker notes this sensitivity applies to computer systems of all kinds.

### Principle & Rule

- **No Single Synthetic Skew Is Universally Conservative:** Benchmark every stateful system across a multi-point workload matrix—including low skew (cache-miss stress), production-matched skew, and high skew (lock/hot-key stress)—because opposite subsystems fail at opposite ends of the Zipf spectrum. *(Uniform traffic stress-tests caches while flattering locks; skewed traffic stress-tests locks while flattering caches. Testing only one point creates blind spots of multiple orders of magnitude.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Model 2 mental model: a relational database (at least a single-system one like Postgres) composed of a fast, local, in-memory cache containing some accessed data backed by a slower store containing the rest.
- Interactive cache simulator controls: Keys (N), Cache size (% of keys), Cache is × faster than storage, Simulate.
- Simulator mechanics: uses the same 16 worker threads reading keys; a hit is served from an LRU cache; a miss goes to storage (exponentially distributed, mean 1 ms) and adds the key to the cache; keys drawn from a Zipf distribution over N keys (coefficient 0 = uniform); explicitly notes the log scale on the throughput axis.
- Concludes 'This curve goes the other way!': higher skew yields better performance over a broad range, meaning throughput can vary by multiple orders of magnitude in both directions from subtle factors like key skew—especially in relational database-shaped systems, but applying to systems of all kinds.

**What we infer for engineering:**
- Vendor benchmarks (and internal PoCs) frequently exploit this asymmetry unintentionally or intentionally—reporting headline read QPS with a tiny hot working set that fits 100% in RAM, then collapsing when real production traffic introduces broader key access or mixed read/write lock contention.
- In systems with both an LRU cache and per-key locks, throughput vs. Zipf skew is often non-monotonic (inverted-U shaped): poor at Zipf=0 due to cache misses, peaking at intermediate skew, and collapsing again at high skew due to lock contention.

*The multi-point workload-mix test matrix below is an original blueprint illustrating how to defeat bidirectional skew blind spots in CI/staging load tests.*

### Worked Example (Original Created Example): 3-Regime Bidirectional Skew Load-Test Matrix (Cache Cliff vs. Prod Mix vs. Hot-Key Contention)

- **Scenario:** You are validating a new PostgreSQL-backed service release before peak traffic. A single benchmark run cannot simultaneously validate cold-cache storage capacity and hot-key write lock resilience.
- **Implementation:** Define three mandatory load-test profiles in your load harness config, keeping dataset size (N keys), working-set-to-RAM ratio, and SKU mix explicit across all three regimes.

```text
load_test_matrix:
  dataset_keys_N: 10_000_000
  cache_ram_fraction: 0.05          # 5% of keyspace fits in in-memory LRU cache
  profiles:
    - name: regime_A_cache_miss_cliff
      zipf_s: 0.0                   # Uniform keys -> exposes slow-storage miss ceiling
      read_write_mix: 90/10
      sku_mix: production_baseline
      gate: p99_latency_ms < 40 and storage_iops_headroom > 30%

    - name: regime_B_production_mirror
      zipf_s: 0.85                  # Fitted from last 14d production key histogram
      read_write_mix: 75/25
      sku_mix: production_baseline
      gate: throughput >= 2.0x_peak and error_rate < 0.01%

    - name: regime_C_hot_key_lock_storm
      zipf_s: 1.25                  # Adversarial hot-key skew -> exposes FIFO lock starvation
      read_write_mix: 50/50
      sku_mix: high_tier_burst_skus
      gate: worker_lock_wait_pct < 25% and cold_key_p99_ms < 50
```

- **Outcome:** Regime A catches bimodal cache-miss cliffs, Regime B verifies true production economics, and Regime C exposes hot-key worker starvation—eliminating false confidence from any single synthetic mix.

### How to Apply Step by Step

1. Measure both cache hit ratio and lock-wait latency in production so you know which regime currently dominates your service.
2. Ensure your staging dataset size (`N` keys) preserves the real production ratio between working set and in-memory cache size—never benchmark a 10 GB cache against a 2 GB test database.
3. Execute at least three skew regimes (uniform/flat, production-fitted Zipf, and adversarial hot-key Zipf) on major releases and infrastructure/SKU changes.
4. Plot throughput on a log scale when sweeping cache-backed systems so multi-order-of-magnitude cliffs remain visually legible.

- **Where to use:** Database sizing, cache tiering (Redis/Memcached/Postgres shared_buffers), CDN/edge caching benchmarks, and vendor performance evaluations.
- **When NOT to use:** Microbenchmarks explicitly scoped to measuring raw single-instruction CPU cost or pure in-memory data-structure latency where backing storage and caching are intentionally excluded.
- **Verification check:** Confirm your load test fails intentionally if you either halve the cache-to-keyspace ratio (miss cliff) or concentrate 50% of writes on top-10 keys (lock storm), proving the harness actually detects both directions.

### Trade-Offs

- **Rely on large in-memory LRU cache for peak QPS vs. provision backing storage for cold-cache traffic?** Lean backing storage behind a big LRU cache saves cost during skewed steady-state traffic, but creates a fragile bimodal cliff where a sudden skew drop, cache flush, or failover sends throughput plummeting by orders of magnitude.
- **Pre-warm caches before benchmarking vs. include cold-start and skew-shift phases?** Pre-warming measures steady-state best case, but hides recovery time and metastable congestion after restarts or traffic shifts; testing both warm steady-state and cold/shift transitions reveals true operational resilience.

### Common Mistakes & Anti-Patterns

- Trusting a vendor or internal benchmark whose entire test keyspace fits comfortably inside RAM when production's working set exceeds cache size.
- Assuming that because 'our load test passed at 5× peak QPS', the system is safe against a change in key distribution or SKU mix.

### Knowledge Connections

- **[updates] philosophy-design** (designing-for-performance): Extends Ousterhout's performance-design principles from code-level critical paths to macro-level workload distributions, showing how cache-vs-storage speed ratios create orders-of-magnitude sensitivity to key skew.
- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Confirms FSA2's architecture risk analysis: bimodal cache-hit vs. slow-store performance profiles are hidden architectural risks that only surface when traffic mix shifts.

---

## 3. Designing Workload-Insensitive Systems: Optimistic Concurrency Control, Single-Mode Latency, and Aurora DSQL

- **Original heading:** Aside: Optimistic Concurrency Control, Single-Mode Latency & Aurora DSQL
- **URL:** https://software-engineering-brain.vercel.app/articles/marc-brooker-traffic-mix-matters#workload-insensitive-architectures-occ-dsql

> **Plain idea:** Rather than merely hoping load tests predict every future traffic mix, Marc Brooker advocates designing architectures that are inherently less sensitive to workload skew: eliminate bimodal fast-cache/slow-disk cliffs with a single fast storage layer, and use optimistic concurrency control (OCC) so no transaction holds scarce resources waiting on locks—the design philosophy behind Aurora DSQL.

### Full Theory & Reasoning

After proving how easily key skew flips system throughput by orders of magnitude in opposite directions, Brooker concludes with an architectural aside rooted in his years building databases and serverless databases at AWS: testing for workload mix is necessary, but an even deeper engineering lever is building systems that are structurally less sensitive to workload mix in the first place.

He identifies two complementary architectural principles that directly neutralize the two failure curves from Sections 1 and 2. First, to neutralize the lock-table cliff where hot keys pin global concurrency slots (worker threads), Brooker favors optimistic concurrency control (OCC): transactions execute without holding locks on shared resources and validate conflicts at commit time, so 'nobody is holding resources waiting on locks.' Second, to neutralize the bimodal cache-hit vs. slow-storage cliff where a shift in key skew collapses throughput by orders of magnitude, he favors architectures with a single cost/latency mode rather than a fragile fast-path/slow-path chasm.

Brooker points to Amazon Aurora DSQL as a concrete embodiment of this philosophy: in Aurora DSQL, all reads go to a single fast storage layer (eliminating the stark cache-hit vs. cold-storage bimodality) and nobody holds resources waiting on locks (eliminating global concurrency-pool starvation from hot-key FIFO queues). While OCC still incurs conflict aborts/retries on genuinely contending writes, it decouples hot-key write conflicts from pinning shared worker threads needed by all other uncontended keys—and a single-mode read path keeps latency and throughput predictable even when working sets expand or traffic flattens.

### Principle & Rule

- **Flatten Sensitivity with Single-Mode Paths and Non-Blocking Concurrency:** When predictable performance across unpredictable workload mixes is a top architectural goal, avoid bimodal fast-cache/slow-store dependencies and pessimistic lock holding; prefer single cost/latency storage tiers and optimistic concurrency control (OCC). *(Removing bimodal latency tiers prevents cache-miss cliffs when skew drops, and avoiding lock holding prevents hot-key contention from starving global worker concurrency when skew rises.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Author bio context: Marc Brooker is an AWS engineer in Seattle currently working on agentic AI (especially safety and policy), with prior work on EC2, EBS, databases, serverless, and serverless databases (all opinions his own).
- Aside: states this workload-mix sensitivity is a reason he likes optimistic concurrency control (OCC) and architectures with a single cost/latency mode.
- Cites Aurora DSQL as reflecting this thinking on how to make systems less workload sensitive: 'all reads go to a single fast storage layer, and nobody is holding resources waiting on locks.'

**What we infer for engineering:**
- OCC does not make hot-key writes free—under extreme write contention on a single key, conflict aborts and retries still cap per-key throughput—but critically it prevents blocked writers from holding database worker threads/connections hostage and dragging down unrelated tenants or keys.
- Even outside Aurora DSQL, application architects can apply the single-mode principle by bounding cache-vs-origin latency ratios (e.g., NVMe/SSD fast storage instead of 100× slower backing paths) and replacing long-held pessimistic row locks (`SELECT ... FOR UPDATE` held across network calls) with versioned compare-and-swap / OCC updates.

*The architecture refactoring blueprint below is an original example showing how to migrate a bimodal, pessimistic-locking service toward single-mode read latency and versioned OCC.*

### Worked Example (Original Created Example): Migrating a Bimodal Pessimistic-Lock Endpoint to Versioned OCC + Bounded Single-Mode Reads

- **Scenario:** A multi-tenant quota service holds PostgreSQL row locks (`SELECT ... FOR UPDATE`) while calling an external policy service, and relies on an in-memory LRU cache to hide 50× slower cold reads. Traffic spikes either exhaust DB connections on hot tenants or trigger a cold-cache storm on new tenants.
- **Implementation:** Move policy evaluation completely outside the transaction, switch writes to optimistic compare-and-swap using a monotonic `version` column with jittered bounded retries, and move hot/cold reads onto a single low-latency storage tier sized for 100% of peak QPS without cache reliance.

```text
-- BEFORE (Workload-Sensitive: Pessimistic Lock + Bimodal Cache Cliff)
BEGIN;
SELECT balance FROM quotas WHERE tenant_id = $1 FOR UPDATE; -- holds lock & DB worker!
-- [external RPC / business logic happens while holding lock]
UPDATE quotas SET balance = $2 WHERE tenant_id = $1;
COMMIT;

-- AFTER (Workload-Insensitive: OCC + Single Fast Storage Read)
-- 1) Read from single fast storage layer (no lock held, no cold-cache cliff)
SELECT balance, version FROM quotas WHERE tenant_id = $1;
-- 2) Run external policy check & compute new_balance with ZERO DB locks held
-- 3) Commit optimistically with version guard (bounded jittered retry on 0 rows)
UPDATE quotas
   SET balance = $2, version = version + 1
 WHERE tenant_id = $1 AND version = $3;
```

- **Outcome:** Hot-tenant contention causes localized OCC retries rather than pinning the global DB connection pool, and uniform/cold-tenant bursts maintain predictable read latency because reads do not fall off a 50× cache-miss cliff.

### How to Apply Step by Step

1. Audit critical transactions for locks held across I/O, RPCs, or bounded worker pools (`FOR UPDATE`, distributed mutexes) and replace them with optimistic version checks (OCC) wherever conflict rates allow.
2. Measure your system's cache-hit vs. cache-miss latency ratio; treat ratios above 10× as a bimodal cliff risk that requires either single-mode fast storage provisioning or strict capacity budgeting for cache-miss storms.
3. When selecting a database or storage engine for unpredictable multi-tenant workloads, evaluate workload-insensitivity (single-mode read layer, lock-free read/write isolation as in Aurora DSQL) alongside raw peak QPS.
4. Pair OCC with bounded retries, exponential backoff with jitter, and per-key conflict metrics so extreme single-key write hotspots fail fast or coalesce cleanly instead of causing retry storms.

- **Where to use:** Multi-tenant SaaS backends, serverless/distributed databases, unpredictable burst workloads, and high-availability control planes where traffic skew shifts rapidly.
- **When NOT to use:** Workloads where every transaction intentionally mutates one single global counter at very high rate (where pure OCC triggers excessive wasted work/aborts and queue/batching or partitioned counters are required), or ultra-low-budget read-mostly systems where an aggressive cache is the only economical way to hit target cost.
- **Verification check:** Verify that under a 10× write hotspot on one key, p99 latency on unrelated keys stays flat (no global worker-pool starvation), and under a sudden switch from skewed to uniform reads, throughput remains within a bounded single-mode envelope rather than dropping by an order of magnitude.

### Trade-Offs

- **Optimistic Concurrency Control (OCC) vs. Pessimistic Locking?** OCC avoids holding locks and prevents hot keys from starving global worker pools, making isolation across uncontended keys far superior; however, on extremely contended write keys, OCC wastes compute on aborted attempts and retries, whereas pessimistic locking serializes work without aborting—at the cost of tying up concurrency slots.
- **Single cost/latency storage mode vs. tiered cache + cheap slow storage?** A single fast storage layer (like Aurora DSQL's read path) eliminates cache-miss cliffs and simplifies capacity planning across arbitrary skew, while tiered caching can achieve lower unit cost for stable, highly skewed read workloads—at the price of extreme fragility whenever working sets grow or caches go cold.

### Common Mistakes & Anti-Patterns

- Holding pessimistic database locks across external network calls or long business-logic steps inside a fixed-size worker pool.
- Treating an in-memory cache as a permanent substitute for storage capacity planning, leaving the backing store unable to survive a shift toward uniform traffic.

### Knowledge Connections

- **[updates] arch-hard-parts** (data-ownership-distributed-transactions): Updates SAHP's distributed transaction trade-offs with 2026 serverless-database practice (Aurora DSQL): OCC avoids holding cross-node resources on locks while single-mode fast storage removes bimodal read cliffs.
- **[confirms] philosophy-design** (designing-for-performance): Confirms Ousterhout's principle that clean, simple designs (a single cost/latency path rather than complex multi-tier special cases) often yield both more predictable performance and lower operational complexity.

---

## Diagrams & Visual Models

### Simulators 1 & 2 (Interactive Curve Synthesis) — Opposing Throughput Sensitivity to Zipf Key Skew: Lock Table vs. LRU Cache

- **What it shows:** Side-by-side qualitative throughput curves for both of Marc Brooker's 16-worker simulators (1 ms exponential hold/storage time) as key distribution moves from uniform (Zipf = 0) to highly skewed: Lock-Table throughput slopes sharply downward, while LRU-Cache throughput (on a log scale) slopes sharply upward.
- **How to read:** Read both x-axes left-to-right from Zipf = 0 (uniform keys) to high Zipf skew (concentrated hot keys). On the left (Lock Table), increasing skew traps the 16 worker threads in hot-key FIFO queues, collapsing throughput. On the right (LRU Cache + Storage, note log-scale y-axis), increasing skew keeps hot keys resident in RAM, increasing throughput by orders of magnitude.
- **Key insight:** Because the exact same parameter (Zipf key skew) drives throughput in opposite directions by multiple orders of magnitude, no single synthetic key distribution is safe for load testing a database-shaped system.

```text
MODEL 1: TABLE OF LOCKS                     MODEL 2: LRU CACHE + SLOWER STORE
(16 threads, FIFO key lock, Exp 1ms)        (16 threads, LRU hit / Exp 1ms miss)

Throughput (linear)                         Throughput (LOG SCALE!)
  ^                                           ^
  | ****                                      |                         ****
  |     ***                                   |                     ****
  |        ***  Hot keys pin 16 threads       |                 ****  Hot keys stay
  |           ***  -> machine underutilized   |             ****      in LRU cache
  |              *****                        |        *****          -> orders of
  |                   ********                |  ******               magnitude faster
  +-----------------------------> Zipf Skew   +-----------------------------> Zipf Skew
  0 (uniform)            High skew            0 (uniform)            High skew

  [!] Uniform lab test HIDES lock collapse    [!] Skewed lab test HIDES cache-miss cliff
```

### Architecture Comparison (Original Synthesis) — Workload-Sensitive Bimodal Lock Architecture vs. Workload-Insensitive Single-Mode OCC (Aurora DSQL Pattern)

- **What it shows:** Contrasts a traditional single-system database path (bounded worker threads blocking on FIFO per-key locks + bimodal fast-RAM/slow-storage reads) against Brooker's preferred workload-insensitive design exemplified by Aurora DSQL (single fast storage read layer + optimistic concurrency control with zero lock holding).
- **How to read:** Trace incoming requests from left to right. Top path shows two skew-sensitive traps: hot keys starve the 16-worker pool at FIFO locks, while flat/uniform reads miss the LRU cache and fall off a slow-storage latency cliff. Bottom path removes both traps: all reads hit one fast storage layer (single cost/latency mode) and writes validate via OCC without holding concurrency resources waiting on locks.
- **Key insight:** You cannot always predict future traffic mix, so reducing structural workload sensitivity (OCC + single cost/latency mode) is an architectural defense alongside realistic load testing.

```text
WORKLOAD-SENSITIVE (Traditional Bimodal + Pessimistic Lock DB, e.g. single-node model)
  Requests -> [16 Worker Pool] --+--> [Per-Key FIFO Lock]  (High skew: pins workers!)
                                 |
                                 +--> [In-Memory LRU] --hit--> Fast
                                            |
                                           miss (Low skew: cliff!)
                                            v
                                      [Slow Storage (Exp 1ms)]

WORKLOAD-INSENSITIVE (Single Cost/Latency Mode + OCC, e.g. Aurora DSQL)
  Reads  ----> [Single Fast Storage Layer]                 (Flat latency across skew)
  Writes ----> [Execute Lock-Free] -> [OCC Commit Check]   (Nobody holds locks/workers)
```

## Three Database Execution Models Under Shifting Workload Skew

| Dimension | Lock Table (Pessimistic) | LRU Cache + Slow Store (Postgres-like) | Single-Mode Fast Store + OCC (Aurora DSQL) |
| --- | --- | --- | --- |
| Effect of higher Zipf key skew | Throughput drops sharply (hot-key contention) | Throughput climbs by orders of magnitude (log scale) | Much flatter, less sensitive curve across skew regimes |
| Primary bottleneck mechanism | Hot-key FIFO queues pin global worker threads (16-thread limit) -> machine underutilization | Low-skew misses spill out of LRU cache into slow backing store (mean 1 ms) | Localized OCC commit conflicts on genuinely colliding writes (no lock-holding starvation) |
| Cost / latency profile | Contention-dependent queueing delay | Bimodal (fast RAM hit vs. × slower storage miss) | Single cost/latency mode (all reads hit one fast storage layer) |
| Most dangerous lab load-test blind spot | Testing with uniform keys (Zipf = 0) hides hot-key starvation | Testing with high skew / tiny working set hides cold-storage cliff | Ignoring write-conflict retry amplification on single hot keys |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] philosophy-design#designing-for-performance** (2026-11-18): Updates Ousterhout's performance-design guidance with Marc Brooker's 2026 workload-mix insight: throughput can swing by multiple orders of magnitude in opposite directions from subtle key skew alone, making single cost/latency mode architectures and non-blocking OCC key structural levers for predictable performance.
- **[CONFIRMS] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-11-18): Confirms FSA2's governance guidance on performance fitness functions with the 2026 M365 outage lesson: load tests only govern real scalability and reliability when lab traffic mix, key skew, and SKU distribution mirror production.
- **[UPDATES] arch-hard-parts#data-ownership-distributed-transactions** (2026-11-18): Updates SAHP's distributed transaction trade-offs with 2026 serverless-database practice (Aurora DSQL): combining optimistic concurrency control (nobody holding resources waiting on locks) with a single fast read storage layer reduces workload-mix fragility.
- **[CONFIRMS] pragmatic-programmer#concurrency** (2026-11-18): Confirms PRAG's concurrency principles through Marc Brooker's 16-worker lock simulator: per-key FIFO lock contention inside a bounded global concurrency pool causes widespread machine underutilization when traffic skews toward hot keys.
