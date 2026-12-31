# ART-30 · More load is faster: Tuning Postgres read replicas

> Why WAL-archive PostgreSQL read replicas exhibit a U-shaped lag curve—slow when idle, fast under moderate load—and the exact network, CPU, and tail-latency trade-offs of tuning them down to sub-second lag.

- **Author / Organization:** Colton Shepard · ClickHouse
- **Published:** 2026-11-17
- **Track:** Performance Engineering
- **Original Source:** https://clickhouse.com/blog/tuning-postgres-read-replicas
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/clickhouse-tuning-postgres-read-replicas
- **Verification Proof:** 10/10 independent Q&A · Ledger 14/17 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Engineering teams testing WAL-archive-backed PostgreSQL read replicas in low-traffic or staging environments often hit startling 30–60 second replication delays and assume the architecture is broken, or blindly crank WAL timeouts and polling intervals without realizing they are triggering massive cross-AZ HA bandwidth bills, replica CPU spikes, and p99 tail-latency cascades.
- **Target audience:** Database reliability engineers, backend architects, platform teams operating managed or self-hosted PostgreSQL with WAL-G/object-storage backups, and performance engineers tuning replication lag vs. infrastructure cost.
- **Central argument:** Archive-shipped PostgreSQL read replicas produce a U-shaped lag curve against write throughput because segments ship at 16 MB or archive_timeout (60 s), whichever comes first: low traffic waits on the timer, moderate load hits a sub-second-to-3-second sweet spot, and extreme write rates saturate archive uploads. Sensible tuning (archive_timeout=5s, wal_retrieve_retry_interval=500ms) solves low-load lag cheaply, whereas pushing below ~1 s hits Postgres's 0.8 s WAL-G re-fetch floor, multiplies synchronous HA cross-AZ bandwidth (>1 TB/day at 2 s), and inverts p99 tail latency—yet archive shipping remains the safer default for read replicas while streaming replication belongs on HA standbys.
- **Progression:** The article begins with a customer report of high replica lag in ClickHouse Managed Postgres, benchmarks stock PG 18.6 behavior to uncover the U-shaped throughput-vs-lag curve, systematically tunes archive_timeout and wal_retrieve_retry_interval while dissecting Postgres's 0.8 s WAL-G re-fetch cycle and HA network/CPU costs, pushes into 'less sensible' sub-second pg_switch_wal() loops and WAL-G daemon socket hacks, and concludes by comparing best-case archive shipping (~890–960 ms p99) against streaming replication (20 ms p99) to justify splitting read replicas (archive) from HA standbys (streaming).

### How to Explain to Humans

Think of WAL archive shipping like an airport shuttle bus that leaves either when all 16 seats fill up or after waiting 60 seconds. When the terminal is empty (staging or low load), a single passenger waits up to a minute for the bus to leave—so adding more passengers actually makes every trip faster, until so many people show up that the luggage loader (archive upload) backs up. Lowering the departure timer to 5 seconds fixes empty-terminal waits safely, but sending half-empty buses every 250 milliseconds clogs the loading dock and blows up your toll bill.

### How LLMs Should Operationalize This

Apply this article whenever diagnosing PostgreSQL read-replica lag or choosing between WAL archive shipping and streaming replication: first test under realistic write throughput because archive lag follows a U-curve (slow on idle due to archive_timeout, fast at 12–50 MB/s, slow again when archive uploads saturate). Use `archive_timeout=5s` and `wal_retrieve_retry_interval=500ms` as the safe starting point; before tuning lower, compute synchronous HA network amplification (16 MB × standby_count / archive_timeout) and account for Postgres's non-persisted segment re-fetch (~0.8 s WAL-G floor) and poll-driven CPU cost. Avoid sub-second `pg_switch_wal()` loops (which degrade p99 and cost 12–17% primary TPS) and external daemon dependencies in `restore_command`; choose streaming replication for HA standbys (20 ms p99) and reserve archive shipping for read replicas unless sub-second freshness outweighs VACUUM bloat, slot disk-fill, primary load, and failover fragility.

## Core Principles

- **WAL Archive Replica Lag Follows a U-Shaped Load Curve:** Because PostgreSQL switches WAL segments at 16 MB or archive_timeout (whichever comes first), replica lag spikes at both extremes—idle traffic stalls on the timer while peak write rates saturate archive uploads—making low-load staging a misleading proxy for production lag.
- **Budget Cross-AZ HA Amplification and Poll Re-Fetches Before Lowering Timers:** Every forced WAL switch sends a full 16 MB segment to each synchronous HA standby, and every missed archive poll re-downloads and decompresses the prior WAL segment on the replica—turning aggressive timer tuning into hidden network bills and fixed CPU burn.
- **Sub-Second Forced WAL Switching Inverts p99 Tail Latency:** Once WAL switches outpace per-segment archive fetch latency (~0.8 s sequential poll cycle), transient stalls cascade into queued segments—improving median lag briefly while pushing p99 worse and costing ~12–17% primary throughput.
- **Match Replication Mechanism to Node Role: Archive for Read Replicas, Streaming for HA:** Use WAL archive shipping for read replicas to insulate the primary from VACUUM bloat, stuck replication slots, extra load, and failover breakage; reserve streaming replication for matched-hardware, read-free HA standbys where 20 ms lag minimizes downtime.

---

## 1. Why Low Load Makes Archive-Backed Postgres Read Replicas Slower

- **Original heading:** TL;DR & Introduction (L65-L74)
- **URL:** https://software-engineering-brain.vercel.app/articles/clickhouse-tuning-postgres-read-replicas#archive-shipping-and-low-load-paradox

> **Plain idea:** When a Postgres read replica stays in sync by reading WAL files from backup object storage instead of streaming directly from the primary, Postgres only ships a WAL segment once 16 MB of writes accumulate or 60 seconds elapse. On a quiet staging database, changes sit unshipped for up to a full minute—so the replica actually speeds up once real write load arrives.

### Full Theory & Reasoning

Relational read replicas separate read-only traffic from primary writes or scale read capacity by mirroring primary mutations onto one or more standbys. PostgreSQL supports two classic mechanisms: streaming replication (sending WAL changes nearly in real time over a direct primary-to-replica connection) and WAL archive shipping (reusing the WAL segments already uploaded to object storage for point-in-time backups). ClickHouse Managed Postgres intentionally chooses WAL archive shipping as its default for read replicas because streaming carries primary-impacting operational hazards detailed later in the benchmark.

Archive shipping comes with two immediate architectural consequences. First, it is inherently slower than a live TCP stream because changes must cross a segment boundary, upload to object storage, and be polled and restored by the replica. Second, without a streaming connection back to the primary, the replica cannot send `hot_standby_feedback`; consequently, long-running read queries on the replica block WAL replay until those queries finish or hit query-cancellation timeouts.

The counterintuitive 'more load is faster' paradox stems directly from PostgreSQL's WAL segment efficiency rule. Under ClickHouse Managed Postgres's stock defaults, PostgreSQL switches and archives a WAL segment whenever either 16 MB of WAL has been generated or 60 seconds have passed, whichever happens first. In a busy production environment, baseline write traffic fills 16 MB rapidly—so segments ship continuously and replicas typically trail by only a couple of seconds. Conversely, during platform evaluation, early staging tests, or low-write periods, 16 MB never fills quickly, leaving writes stranded on the primary for up to 60 seconds before archiving triggers.

Colton Shepard's headline guidance up front frames the entire investigation: out-of-the-box replica lag is much lower than conventional wisdom claims whenever real traffic is present; a safe starting point when low-load freshness matters is `archive_timeout=5s` paired with `wal_retrieve_retry_interval=500ms`; much lower lag is achievable if you accept steep trade-offs; and aggressive timeout settings can trigger surprisingly expensive network bills under synchronous high availability (HA).

### Principle & Rule

- **Distinguish Timer-Bound Idle Lag from Steady-State Throughput Lag:** Never diagnose or reject a WAL-archive read replica based solely on idle or low-write staging tests; verify whether observed lag is bounded by the 16 MB / `archive_timeout` flush threshold. *(Batch-or-timeout shipping architectures naturally experience worst-case batching delay when traffic approaches zero, masking their true sub-3-second latency under normal production write rates.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Investigation was triggered by a ClickHouse Managed Postgres user reporting unexpectedly high read replica delay, typically discovered during early platform testing when throughput is low.
- ClickHouse Managed Postgres defaults to WAL archive shipping (reusing backup WAL) rather than streaming replication; without a streaming connection, `hot_standby_feedback` cannot be used, so long-running replica queries block replay until completion or timeout.
- Default config switches WAL segments every 16 MB of changes or 60 seconds, whichever comes first; moderate production load hits 16 MB quickly for ~a couple seconds of lag, whereas low throughput can wait up to 60 seconds.
- TL;DR safe starting point: `archive_timeout=5s` and `wal_retrieve_retry_interval=500ms`; warns that some options cause high network bills with synchronous HA.

**What we infer for engineering:**
- In any batch-plus-timeout pipeline (Kafka linger.ms, WAL archiving, log shippers), QA teams evaluating latency with single synthetic transactions will systematically measure the timeout ceiling rather than production steady-state latency.
- Because archive-backed replicas lack `hot_standby_feedback`, teams running heavy BI/analytical queries on them should explicitly tune `max_standby_archive_delay` to decide whether analytical queries cancel or replica lag stalls.

*The diagnostic SQL check below is an original creation for quickly distinguishing timer-bound idle WAL archiving from actual replica replay stalls.*

### Worked Example (Original Created Example): Diagnosing Idle Archive-Timer Lag vs. Replay Conflict on a Read Replica

- **Scenario:** A developer testing a freshly provisioned staging Postgres read replica inserts one row and complains it takes ~45 seconds to appear on the replica.
- **Implementation:** Inspect the primary's `archive_timeout`, WAL generation rate (MB/s), and archive cadence alongside the replica's `wal_retrieve_retry_interval` and active long-running queries before changing replication architecture.

```text
-- On PRIMARY: inspect timer config & recent WAL fill rate
SHOW archive_timeout;
SHOW wal_segment_size;
SELECT archived_count, last_archived_wal, last_archived_time,
       now() - last_archived_time AS time_since_last_archive
FROM pg_stat_archiver;

-- Compute current WAL generation rate (sample over 10s)
-- If WAL rate << 16 MB / archive_timeout (e.g. < 0.27 MB/s @ 60s),
-- lag is timer-bound, NOT a replica throughput bottleneck.

-- On REPLICA: check poll interval & replay-blocking queries
SHOW wal_retrieve_retry_interval;
SHOW max_standby_archive_delay;
SELECT now() - pg_last_xact_replay_timestamp() AS replay_lag,
       pg_is_wal_replay_paused();
```

- **Outcome:** Immediately confirms whether lag comes from low WAL write volume hitting the 60 s timer (solvable with `archive_timeout=5s` + `wal_retrieve_retry_interval=500ms`) or from long-running queries blocking archive replay.

### How to Apply Step by Step

1. Check whether your read replicas use WAL archive shipping (`restore_command` without `primary_conninfo`) or streaming replication.
2. Measure primary WAL write rate in MB/s and compare it against `16 MB / archive_timeout` (0.27 MB/s at 60 s) before escalating a lag incident.
3. Verify whether long-running queries on the replica are blocking replay due to the absence of `hot_standby_feedback`.
4. If low-throughput freshness is required (e.g., staging or read-after-write UX during quiet hours), start with `archive_timeout=5s` and `wal_retrieve_retry_interval=500ms`.

- **Where to use:** Any PostgreSQL cluster using WAL archive shipping (WAL-G, pgBackRest, S3/GCS) to feed read replicas—especially during onboarding, staging validation, or low-write off-peak windows.
- **When NOT to use:** Clusters already running synchronous or asynchronous streaming read replicas (where WAL bytes stream continuously without waiting for 16 MB segment closure).
- **Verification check:** Confirm via `pg_stat_archiver` that `last_archived_time` advances every ~5 s under idle load after tuning and that replica lag drops from ~30–60 s into the ~3–6 s range.

### Trade-Offs

- **Keep default 60 s `archive_timeout` vs. lower to 5 s for low-load freshness?** Keeping 60 s minimizes empty WAL segment churn and cross-AZ HA transfer when write traffic is low, relying on production volume to shrink lag naturally; lowering to 5 s cuts idle lag by ~10× (to ~3.1 s p50 / 5.7 s p99) at modest CPU and network cost.
- **Accept replay blocking on long replica queries vs. enable streaming + `hot_standby_feedback`?** Archive shipping protects the primary from VACUUM bloat completely, shifting the trade-off onto the replica (where long queries either pause replay or get canceled on timeout).

### Common Mistakes & Anti-Patterns

- Benchmarking an archive-backed read replica with a single manual INSERT in an empty staging database and concluding the replica architecture has permanent 60-second lag.
- Switching a production fleet to streaming read replicas solely to fix an idle staging delay without accounting for primary VACUUM bloat and replication-slot disk risks.

### Knowledge Connections

- **[extends] arch-hard-parts** (distributed-data-access): Adds a concrete PostgreSQL WAL-shipping mechanism to SAHP's read-replication patterns, showing how batching semantics (16 MB or timeout) create non-monotonic lag behavior.

---

## 2. The Baseline U-Shaped Curve: Measuring Lag Across Throughput Regimes

- **Original heading:** Baseline tests (L76-L82)
- **URL:** https://software-engineering-brain.vercel.app/articles/clickhouse-tuning-postgres-read-replicas#baseline-u-shaped-lag-curve

> **Plain idea:** Benchmarking stock PostgreSQL 18.6 from idle to unthrottled (~123 MB/s) revealed a textbook U-shaped lag curve: lag starts high at 31 s median (62 s p99) when idle, plunges to a 730–940 ms sweet spot at 25–50 MB/s, and climbs back to 31 s once archive uploads fall behind at 100+ MB/s.

### Full Theory & Reasoning

To measure replication delay accurately under realistic stress without masking bottlenecks behind oversized machines, Colton Shepard provisioned ClickHouse Managed Postgres instances on intentionally modest hardware: a primary and one read replica, each on `i8g.large` instances with 16 GB RAM, 2 vCPUs, and 468 GB of local NVMe SSD running PostgreSQL 18.6. Simulated write load was generated with `pgbench`, while end-to-end replica lag was measured by a dedicated heartbeat tool that wrote one row to the primary every 200 ms and continuously polled the same table on the replica. Even the 'idle' data points therefore represent zero `pgbench` load plus trivial heartbeat traffic (1 write every ~200 ms).

Midway through testing, Shepard added 2 quorum synchronous-commit HA standbys to mirror production topologies. Adding synchronous HA reduced maximum primary throughput by roughly 10%—bringing peak WAL generation from up to ~120 MB/s (chart footnote: ~123 MB/s unthrottled) down to ~105 MB/s—while producing zero measurable change in read-replica lag. Despite having only 2 vCPUs, generating 105–120 MB/s of WAL stressed the archiving and replay machinery at busy production levels.

With stock defaults (`archive_timeout=60s`, `wal_retrieve_retry_interval=5s`), replica lag plotted against WAL write rate (within ~20% of target rates) forms a dramatic U-shaped curve on a log scale. On the left leg ('waiting on `archive_timeout`'), median (p50) lag falls monotonically as write load increases: `idle` = 31 s (p99 = 62 s), `0.5 MB/s` = 19 s, `2 MB/s` = 6.7 s, `5 MB/s` = 3.8 s, and `12 MB/s` = 2.7 s (prose notes ~3 s, already acceptable for most production workloads, with p99 around ~5.2 s).

In the shaded 'sweet spot' (`25–50 MB/s`), segments fill fast enough to ship immediately without overwhelming the archiver: median lag drops to `940 ms` at `25 MB/s` and bottoms out at `730 ms` at `50 MB/s` (where p99 hits `1.9 s`). Beyond that inflection point, the right leg of the U ('archive upload can't keep up') surges sharply as WAL-G archive uploads fall behind WAL generation: median lag jumps to `12 s` at `100 MB/s` and hits `31 s` at unthrottled `max` (~123 MB/s), with p99 climbing back above 45–55 s.

### Principle & Rule

- **Sweep Across Full Load Regimes to Uncover Non-Monotonic Bottlenecks:** Benchmark replication and asynchronous pipelines across orders of magnitude of throughput—from idle heartbeat to saturation—so both timer-starvation and upload-saturation cliffs appear on the same curve. *(Testing only one traffic level either triggers false alarms on idle staging or hides the archive-upload saturation cliff that erupts during bulk loads and migrations.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Testbed: primary + 1 read replica on ClickHouse Managed Postgres, PG 18.6, i8g.large (16 GB RAM, 2 vCPU, 468 GB local NVMe SSD); pgbench load + heartbeat writing every 200 ms and polling replica continuously.
- Adding 2 quorum synchronous commit HA standbys midway cut throughput ~10% (max WAL rate dropped from ~120 MB/s [chart footnote: ~123 MB/s] to ~105 MB/s) with no measurable effect on replica lag.
- Chart 1 stock config (`archive_timeout=60s`, `retry=5s`) p50 lag by WAL write rate (within ~20% of target): idle 31 s (p99 62 s), 0.5 MB/s 19 s, 2 MB/s 6.7 s, 5 MB/s 3.8 s, 12 MB/s 2.7 s (~3 s in prose), 25 MB/s 940 ms, 50 MB/s 730 ms (p99 1.9 s), 100 MB/s 12 s, max 31 s.
- Sweet spot is 25–50 MB/s where segments ship immediately without overwhelming archive upload; right side of U-curve is caused by archive upload falling behind.

**What we infer for engineering:**
- Using a dedicated heartbeat table polled continuously measures true end-to-end data visibility lag (including segment closure, object-storage upload, replica poll wait, download, decompression, and replay), whereas Postgres's built-in `pg_last_xact_replay_timestamp()` can silently under-report or report stale values when no transactions are arriving.
- Because the right side of the U-curve is bottlenecked by WAL archive upload bandwidth/concurrency, bulk backfills or index builds generating >50–100 MB/s of WAL need parallel archive upload concurrency (e.g., `WALG_UPLOAD_CONCURRENCY`, hinted in Chart 6) rather than shorter `archive_timeout`.

*The heartbeat lag probe script below is an original recreation of the article's 200 ms heartbeat-writer + continuous-poller methodology for sweeping write rates.*

### Worked Example (Original Created Example): 200 ms Heartbeat Probe for Measuring End-to-End U-Curve Replica Lag

- **Scenario:** You need to map your PostgreSQL read replica's true p50 and p99 visibility lag across idle, 2 MB/s, 12 MB/s, 50 MB/s, and peak `pgbench` write rates before altering production parameters.
- **Implementation:** Create a tiny heartbeat table with monotonic sequence + UTC timestamp; run a writer loop inserting every 200 ms on the primary while a tight reader loop polls the replica and logs `now() - written_at` for every newly observed sequence ID.

```text
-- Schema (run once on primary)
CREATE TABLE IF NOT EXISTS replica_heartbeat (
  seq bigserial PRIMARY KEY,
  written_at timestamptz NOT NULL DEFAULT clock_timestamp()
);

# Writer loop (every 200 ms on primary)
while true; do
  psql "$PRIMARY_DSN" -qc "INSERT INTO replica_heartbeat DEFAULT VALUES;"
  sleep 0.2
done &

# Poller loop (continuous on replica, records p50/p99 visibility lag)
LAST_SEQ=0
while true; do
  ROW=$(psql "$REPLICA_DSN" -Atc "
    SELECT seq, EXTRACT(EPOCH FROM (clock_timestamp() - written_at)) * 1000
    FROM replica_heartbeat ORDER BY seq DESC LIMIT 1;")
  SEQ=${ROW%%|*}; LAG_MS=${ROW##*|}
  if [[ "$SEQ" != "$LAST_SEQ" ]]; then
    echo "$(date -u +%FT%TZ),$SEQ,$LAG_MS" >> lag_samples.csv
    LAST_SEQ="$SEQ"
  fi
  sleep 0.02
done
```

- **Outcome:** Produces exact p50/p99 lag curves across every write-rate tier, revealing both your idle timer ceiling and the exact MB/s threshold where archive uploads begin to saturate.

### How to Apply Step by Step

1. Deploy a 200 ms heartbeat writer + continuous replica poller to measure end-to-end data visibility rather than relying on WAL-LSN estimates alone.
2. Run `pgbench` across stepped WAL write rates (e.g., idle, 0.5, 2, 5, 12, 25, 50, 100 MB/s, max) and plot both p50 and p99 on a log scale.
3. Identify the left-leg timer slope, the middle sweet spot, and the right-leg archive-upload saturation threshold on your actual storage and instance hardware.
4. Include realistic synchronous HA standbys in your testbed so throughput ceilings reflect production (~10% lower peak WAL rate in ClickHouse's test).

- **Where to use:** Capacity planning, database platform benchmarking, staging-to-production readiness reviews, and root-causing sporadic replica lag spikes during migrations or off-peak hours.
- **When NOT to use:** Running unthrottled `pgbench` saturation sweeps directly on live production primaries without isolated test clusters.
- **Verification check:** Verify you have recorded both p50 and p99 lag across at least 5 throughput points (including idle and upload-saturation load) and confirmed clock synchronization between primary and replica hosts.

### Trade-Offs

- **Benchmark on small hardware (2 vCPU) vs. full production-sized instances (8+ vCPU)?** Small 2 vCPU instances make it easy and cheap to saturate WAL pipelines (reaching 105–123 MB/s) and expose relative CPU regressions early, but exaggerate fixed-overhead CPU percentages compared to 8+ core production nodes.
- **Add quorum synchronous HA standbys to lag benchmarks vs. test primary + replica only?** Including 2 quorum sync HA standbys costs ~10% peak throughput (123 → 105 MB/s) and reveals the massive cross-AZ network amplification of aggressive `archive_timeout` tuning, even though it leaves archive read-replica lag unchanged.

### Common Mistakes & Anti-Patterns

- Assuming replica lag increases linearly with write load—missing that low load can produce identical 31-second median lag to extreme 123 MB/s saturation for completely opposite reasons.
- Lowering `archive_timeout` to fix right-side U-curve lag during bulk loads (when the real bottleneck is archive upload concurrency/bandwidth, not segment switch waiting).

### Knowledge Connections

- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirms FSA2's principle that operational characteristics like data freshness must be measured empirically across workload regimes with percentile distributions, not guessed from defaults.

---

## 3. Sensible Tuning: archive_timeout, Poll Floors, Re-Fetch Costs, and HA Network Bills

- **Original heading:** Sensible tuning (L84-L106)
- **URL:** https://software-engineering-brain.vercel.app/articles/clickhouse-tuning-postgres-read-replicas#sensible-archive-and-poll-tuning

> **Plain idea:** Lowering `archive_timeout` and `wal_retrieve_retry_interval` together cuts idle lag from 31 s to ~1–3 s, but hits a hard ~0.8 s floor because Postgres doesn't cache archive-restored WAL files locally and re-fetches segment N on every missed poll—while short timeouts silently rack up >1 TB/day in cross-AZ synchronous HA traffic and spike idle replica CPU.

### Full Theory & Reasoning

Changing the 16 MB WAL segment size itself is rarely practical for live clusters: it can only be set at cluster initialization via `initdb --wal-segsize` or offline during a maintenance window with `pg_resetwal --wal-segsize`. Consequently, the two practical levers for archive-backed read replicas are `archive_timeout` (maximum wait before forcing a WAL segment switch and archive) and `wal_retrieve_retry_interval` (sleep duration after failing to find the next WAL segment—effectively the replica's archive poll interval).

Testing four paired presets (`archive_timeout / wal_retrieve_retry_interval`) from idle to 12 MB/s produced sharp initial gains followed by diminishing returns (Chart 2): **Stock (`60s / 5s`)** = `31 s` p50 / `62 s` p99 at idle; **Moderate (`5s / 500ms`)** = `3.1 s` p50 / `5.7 s` p99 at idle (`2.1 s` p99 at 12 MB/s); **Aggressive (`2s / 200ms`)** = `1.5 s` p50 / `2.6 s` p99 at idle; and **Extreme (`1s / 10ms`)** = `1 s` (`1.03 s`) p50 / `1.6 s` (`1.63 s`) p99 at idle. Below roughly one second, shrinking the retry interval stops paying off because each failed poll cycle consumes ~0.8 s of sequential WAL-G invocations.

Shepard's constructed timing breakdown explains exactly where those ~0.8 seconds go: `t+0.00` fetch segment `N` -> `t+0.20` `wal-g` checks `N+1` (does not exist yet) -> `t+0.45` Postgres **re-fetches segment `N` again** from archive -> `t+0.70` `wal-g` checks `N+1` again (still missing) -> `t+0.80` timeline history check (`00000002.history` because `recovery_target_timeline=latest`) -> sleep `wal_retrieve_retry_interval` and repeat. Why the redundant re-fetch? PostgreSQL intentionally does not persist a local copy of archive-restored segments; whenever the next segment is unavailable or fails to fetch, Postgres re-fetches and re-reads segment `N` (holding the last valid WAL record) before attempting `N+1` again. While pinning `recovery_target_timeline` instead of `latest` could skip the `.history` check, doing so would prevent the replica from surviving an HA failover—a bad trade.

The hidden operational costs are substantial on both sides of the cluster. On the primary with synchronous HA, every `archive_timeout` switch forces shipping a full 16 MB segment to every HA standby—a `2 s` `archive_timeout` burns `17 MB/s` and exceeds `1 TB/day` with 2 standbys, becoming very expensive across cloud availability zones. On the read replica, every missed poll re-downloads and decompresses segment `N` from object storage, driving idle CPU directly in proportion to actual failed lookups/second (Chart 3, 2 vCPU user+system): Stock `~6%` (`0.5 failed lookups/s`), Moderate `~20%` (`4.1/s`), Aggressive `~31%` (`7.0/s`), and Extreme `22–30%` (`5.9/s`—slightly fewer failed lookups than Aggressive because a new segment arrives every 1 s). Because poll re-fetch decompression is essentially a fixed CPU cost independent of instance size or data volume, Shepard expects it to fade into the background on 8+ core production nodes, though he explicitly notes he ran out of time to test larger hardware.

### Principle & Rule

- **Stop Tuning at the Protocol's Sequential Poll Floor:** Before lowering `archive_timeout` below 5 s or `wal_retrieve_retry_interval` below 500 ms, calculate both synchronous HA cross-AZ transfer (`16 MB × standbys / archive_timeout`) and fixed per-poll re-fetch CPU on the replica. *(PostgreSQL's stateless archive restore loop imposes an ~0.8 s sequential fetch/re-fetch/history floor, so pushing timers much lower yields shrinking latency gains while linearly inflating network egress and decompression CPU.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- 16 MB WAL segment size can only be changed at init (`initdb --wal-segsize`) or maintenance (`pg_resetwal --wal-segsize`), impractical for existing systems.
- Chart 2 idle lag presets (`archive_timeout / wal_retrieve_retry_interval`): Stock 60s/5s = 31s p50 / 62s p99; Moderate 5s/500ms = 3.1s p50 / 5.7s p99; Aggressive 2s/200ms = 1.5s p50 / 2.6s p99; Extreme 1s/10ms = 1s p50 / 1.6s p99.
- Each poll cycle takes ~0.8 s of sequential WAL-G calls (constructed trace: t+0.00 fetch N, t+0.20 N+1 missing, t+0.45 re-fetch N, t+0.70 N+1 missing, t+0.80 00000002.history check under `recovery_target_timeline=latest`, then sleep); Postgres does not persist a local copy of archive-restored segments.
- Pinning `recovery_target_timeline` could skip the history check but would break HA failover survival.
- Sync HA cost: shipping 16 MB per `archive_timeout` to each standby hits 17 MB/s and >1 TB/day at 2 s with 2 standbys (costly cross-AZ).
- Chart 3 idle replica CPU (% of 2 vCPU) vs failed lookups/s: Stock ~6% (0.5/s), Moderate ~20% (4.1/s), Aggressive ~31% (7.0/s), Extreme 22–30% (5.9/s); fixed cost regardless of instance size or data volume, expected to fade on 8+ cores (explicitly untested).

**What we infer for engineering:**
- Notice why a 2 s `archive_timeout` with 2 standbys reaches ~17 MB/s (>1.4 TB/day): 16 MB / 2 s × 2 standbys = 16 MB/s baseline plus protocol/WAL framing overhead (~17 MB/s), meaning on AWS cross-AZ pricing ($0.02/GB round-trip) a single overly aggressive timeout on an idle database can add hundreds of dollars per month per cluster in pure empty-WAL transfer.
- Monitoring object-storage `GET` request counts alongside replica CPU is essential: 7.0 failed lookups/s equates to ~18 million S3/GCS `GET` calls per month per replica before even counting re-downloads of segment N.

*The capacity-cost calculator below is an original creation encoding the article's exact 16 MB HA amplification formula and recommended `5s / 500ms` baseline.*

### Worked Example (Original Created Example): Pre-Flight Cost & Parameter Budget for Archive-Replica Tuning

- **Scenario:** Your production PostgreSQL cluster runs 2 cross-AZ synchronous HA standbys and 2 archive-backed read replicas (4 vCPU each). Product asks to drop idle read-replica lag from ~30 s to under 5 s.
- **Implementation:** Evaluate Moderate (`5s / 500ms`) against Aggressive (`2s / 200ms`) using exact HA cross-AZ transfer math and object-storage GET budgets before applying `ALTER SYSTEM`.

```text
# Sync HA worst-case idle network formula:
#   MB_per_sec = (16 MB / archive_timeout_s) * sync_ha_standbys
#   TB_per_day = MB_per_sec * 86400 / 1_000_000
#
# Preset: Moderate (5s / 500ms), 2 sync HA standbys
#   -> 6.4 MB/s (~0.55 TB/day worst-case idle), ~3.1s p50 / 5.7s p99
#   -> ~4.1 failed lookups/s/replica (~10% of 4 vCPU, ~20% of 2 vCPU)
#
# Preset: Aggressive (2s / 200ms), 2 sync HA standbys
#   -> ~16–17 MB/s (>1.38 TB/day worst-case idle), ~1.5s p50 / 2.6s p99
#   -> ~7.0 failed lookups/s/replica (~31% of 2 vCPU)

-- Safe production starting point (keep recovery_target_timeline = 'latest'!)
-- On PRIMARY:
ALTER SYSTEM SET archive_timeout = '5s';
SELECT pg_reload_conf();

-- On READ REPLICA:
ALTER SYSTEM SET wal_retrieve_retry_interval = '500ms';
SELECT pg_reload_conf();
```

- **Outcome:** Achieves ~3.1 s median lag (~5.7 s p99 idle, ~2.1 s p99 under moderate load) while avoiding >1 TB/day cross-AZ HA transfer bills and keeping failover timeline tracking intact.

### How to Apply Step by Step

1. Start with the Moderate preset: `archive_timeout = '5s'` on the primary and `wal_retrieve_retry_interval = '500ms'` on read replicas.
2. Compute worst-case idle synchronous HA bandwidth (`16 MB / archive_timeout × num_standbys`) and price it against your cloud's cross-AZ transfer rates before going below 5 s.
3. Keep `recovery_target_timeline = 'latest'` on replicas so HA failovers do not silently orphan read replicas.
4. Monitor replica CPU utilization, failed archive lookups/sec, and object-storage `GET` request volume—especially on smaller (2–4 vCPU) replicas.

- **Where to use:** Production and staging WAL-archive PostgreSQL clusters that need single-digit-second read-replica freshness even during quiet write periods.
- **When NOT to use:** Cost-sensitive cross-AZ HA clusters with tight egress budgets where 30–60 s idle lag is acceptable, or workloads requiring guaranteed sub-second (<1 s) lag (where streaming replication is the right mechanism).
- **Verification check:** Confirm `pg_reload_conf()` applied both parameters without restart, idle p99 lag stays near ~5–6 s, replica CPU remains within budget, and daily cross-AZ HA bytes match projections.

### Trade-Offs

- **Moderate (`5s / 500ms`) vs. Aggressive (`2s / 200ms`) vs. Extreme (`1s / 10ms`)?** Moderate captures ~90% of the latency reduction (31 s -> 3.1 s p50; 62 s -> 5.7 s p99) at 2.5× lower HA network volume than Aggressive and ~35% less idle CPU on 2 vCPU; pushing to 2 s or 1 s yields diminishing latency returns while crossing >1 TB/day cross-AZ HA traffic.
- **Keep `recovery_target_timeline = 'latest'` vs. pin a static timeline ID to shave ~100 ms per poll?** Saving ~0.1 s on the `.history` check is negligible compared to the ~0.7 s segment fetch/re-fetch cost, whereas pinning timeline breaks automatic replica continuity across HA failovers.

### Common Mistakes & Anti-Patterns

- Setting `wal_retrieve_retry_interval` to 10 ms expecting 10 ms lag while ignoring the ~0.8 s sequential WAL-G fetch + re-fetch floor.
- Lowering `archive_timeout` to 1–2 s in a multi-AZ synchronous HA cluster without calculating the `16 MB / timeout × standbys` egress multiplier.

### Knowledge Connections

- **[confirms] philosophy-design** (designing-for-performance): Directly illustrates Ousterhout's rule to measure and dissect the critical path before optimizing: tracing the 0.8 s poll sequence immediately exposed Postgres's non-persisted segment re-fetch as the true floor.
- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Exemplifies quantitative trade-off analysis across latency (p50/p99), cloud egress (>1 TB/day), and replica CPU (~6% to ~31%).

---

## 4. Less Sensible Tuning: pg_switch_wal() Loops, p99 Cascades, and the WAL-G Daemon Hack

- **Original heading:** Less sensible tuning (L108-L124)
- **URL:** https://software-engineering-brain.vercel.app/articles/clickhouse-tuning-postgres-read-replicas#forced-wal-switching-and-walg-daemon

> **Plain idea:** Because `archive_timeout` cannot go below 1 second, forcing sub-second WAL switches via `pg_switch_wal()` loops cuts median lag briefly (630 ms at 250 ms) but makes p99 tail lag worse (1.9 s → 2.6 s) due to segment backlogs while costing ~15% primary TPS. Routing `restore_command` through an existing WAL-G daemon shaves 55–85 ms per fetch and halves p99 under a 250 ms loop (1.91 s → 0.88 s), but adds a risky external dependency to WAL replay.

### Full Theory & Reasoning

PostgreSQL's `archive_timeout` accepts only integer seconds, capping built-in timer tuning at `1 s`. To test how far archive shipping could be pushed below 1 second, Shepard scripted a tight loop calling PostgreSQL's `pg_switch_wal()` function at `250 ms` and `100 ms` intervals (running on top of `archive_timeout=1s` and `wal_retrieve_retry_interval=10ms`).

The results (Chart 4) reveal a classic queuing-theory trap: diminishing returns turn into **tail-latency inversion**. Compared to Extreme `1 s` (`1 s` p50, `1.6 s` p99), the `250 ms` switch loop improved idle median lag to `630 ms` while **worsening** p99 to `1.9 s`. Pushing further to a `100 ms` switch loop degraded **both** percentiles (`760 ms` p50 and `2.6 s` p99—annotated on the chart as 'median keeps improving, but the tail gets worse'). Because every forced segment incurs its own WAL-G fetch latency, shrinking the switch interval below per-segment processing time means any brief hiccup or failure triggers a cascade of backed-up segments. Worse, every forced switch ships a 16 MB segment to each HA standby (severe cross-AZ/cross-cloud traffic) and cuts primary throughput by roughly `15%` (Chart 6 footnote specifies `12–17% primary TPS`).

To attack the per-fetch WAL-G bottleneck directly, Shepard noticed that a fresh `wal-g` OS process was spawning on every single `restore_command` invocation even though a WAL-G daemon was already running on the machine. Swapping `restore_command` to `'/usr/bin/walg-daemon-client /tmp/wal-g wal-fetch %f %p'` eliminated process startup overhead, cutting per-fetch latency by `~55 ms` on a hit (`121 -> 65 ms` per Chart 5 footnote) and `~85 ms` on a miss (`166 -> 81 ms`).

Chart 5 shows cleanly where daemonization actually matters—and where it is completely wasted effort. Under **Moderate (`5s / 500ms`)**, the daemon made zero meaningful difference (`3.13 s -> 3.23 s` p50; `5.69 s -> 5.68 s` p99) because waiting on the 5 s timer dominates everything. Under the **1 s timer (`10 ms` retry)**, gains were modest (`1.03 s -> 0.86 s` p50; `1.63 s -> 1.41 s` p99). Only under the **250 ms switch loop** did removing 55–85 ms per call dramatically clear the backlog cascade, dropping p50 from `0.63 s` to `0.48 s` and slashing p99 by more than half from `1.91 s` to `0.88 s`. Even so, Shepard cautions against using this in production: putting an external daemon dependency directly in the WAL replay path increases operational fragility.

### Principle & Rule

- **Never Drive Forced Batch Flushes Faster Than Downstream Service Time:** Do not schedule artificial `pg_switch_wal()` loops faster than the replica's per-segment restore time, and only optimize per-call client overhead (like daemonizing WAL-G) when per-call latency—not timer wait—dominates the critical path. *(Exceeding downstream service rate causes segment queue cascades that wreck p99 tail latency and burn ~15% primary TPS, while optimizing sub-100 ms startup overhead under a 5 s timer adds failure modes for zero user-visible gain.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- `archive_timeout` only accepts integer parameters (minimum 1 s), motivating tests of `pg_switch_wal()` loops at 250 ms and 100 ms on top of `archive_timeout=1s` and `10 ms` retry.
- Chart 4 idle results: 250 ms loop = 630 ms p50 / 1.9 s p99; 100 ms loop = 760 ms p50 / 2.6 s p99 (worse tail than 1 s Extreme's 1.6 s p99 because slowdowns/failures cascade into backed-up segments).
- Forced switch loops ship 16 MB to each HA standby per switch and cut primary throughput by ~15% (Chart 6 footnote: 12–17% primary TPS).
- Daemon config: `restore_command = '/usr/bin/walg-daemon-client /tmp/wal-g wal-fetch %f %p'`; shaved ~55 ms on hit (121 -> 65 ms) and ~85 ms on miss (166 -> 81 ms).
- Chart 5 idle comparison (new process vs daemon): Moderate 5s/500ms = 3.13s->3.23s p50, 5.69s->5.68s p99; 1s/10ms = 1.03s->0.86s p50, 1.63s->1.41s p99; 250ms loop = 0.63s->0.48s p50, 1.91s->0.88s p99.
- Explicitly warns that increasing external dependencies in the replay path is not a good idea in production.

**What we infer for engineering:**
- A 250 ms `pg_switch_wal()` loop forces 4 × 16 MB = 64 MB/s of WAL segments even on a completely idle database—meaning 128 MB/s (>11 TB/day!) of synchronous replication traffic across 2 HA standbys, explaining both the ~15% primary TPS hit and why the experiment is strictly 'unreasonable' for production.
- Amdahl's Law explains Chart 5 cleanly: shaving 55–85 ms off a 121–166 ms fetch (~48–51% speedup per call) is invisible inside a 5,000 ms timer wait, but halves queuing instability once segments arrive every 250 ms.

*The decision guardrail below is an original creation showing how to evaluate sub-second archive-tuning requests and why p99 + primary TPS gates immediately disqualify `pg_switch_wal()` loops.*

### Worked Example (Original Created Example): Amdahl & Queuing Gate: Rejecting Sub-Second pg_switch_wal() Loops in Production

- **Scenario:** An engineer proposes adding a cron/background worker running `SELECT pg_switch_wal()` every 250 ms plus a custom `walg-daemon-client` `restore_command` to get sub-second lag on an archive read replica.
- **Implementation:** Run a 4-check engineering gate comparing the proposed hack against (a) Moderate `5s / 500ms` archive tuning and (b) dedicated streaming replication.

```text
SUB-SECOND ARCHIVE TUNING GATE (4 HARD CHECKS):
[1] Arrival vs Service Rate : Switch interval (250 ms) < single-process poll cycle (~800 ms)
                              -> RISK: Segment backlog cascade (p99 jumps 1.6s -> 1.9s; @100ms -> 2.6s)
[2] Primary TPS Tax         : Forced switching costs 12-17% (~15%) primary TPS
                              -> VIOLATES read-replica goal of offloading the primary
[3] Sync HA Bandwidth       : 64 MB/s * 2 HA standbys = 128 MB/s (~11 TB/day idle!)
                              -> UNACCEPTABLE cross-AZ cloud bill
[4] Replay Path Reliability : External WAL-G daemon socket (/tmp/wal-g) in restore_command
                              -> Adds single-point daemon failure to crash/replica recovery

DECISION: REJECT pg_switch_wal() loop & daemon hack.
  - If <=3-6 s lag is acceptable -> use Moderate archive (5s / 500ms)
  - If <1 s lag is mandatory     -> evaluate streaming replication with max_slot_wal_keep_size
```

- **Outcome:** Prevents a fragile, high-cost production hack and steers the team toward either safe 5 s / 500 ms archive tuning or properly guarded streaming replication.

### How to Apply Step by Step

1. Treat `archive_timeout = '1s'` as the hard practical floor for archive-backed read replicas; do not schedule periodic `pg_switch_wal()` loops in production.
2. Always inspect p99 alongside p50 when testing aggressive tuning—improving median lag while inflating p99 is a queuing-cascade warning sign.
3. Keep `restore_command` stateless and self-contained rather than adding long-lived local daemon sockets into the critical WAL recovery path.
4. If an application truly requires guaranteed sub-second freshness (<1 s p99), switch mechanisms to streaming replication instead of fighting archive-shipping physics.

- **Where to use:** Performance reviews, database architecture RFCs, and incident prevention when teams try to squeeze sub-second SLA out of object-storage WAL shipping.
- **When NOT to use:** Controlled lab experiments explicitly designed to map software limits (as Shepard did here to understand the exact ceiling of archive shipping).
- **Verification check:** Confirm no background cron or app loop invokes `pg_switch_wal()` in production, `restore_command` has zero unnecessary local daemon dependencies, and p99 lag does not diverge upward under load tests.

### Trade-Offs

- **Spawn fresh `wal-g` process per fetch vs. talk to a persistent WAL-G daemon socket?** The daemon saves 55 ms/hit and 85 ms/miss (halving p99 at 250 ms switch loops), but yields zero benefit at sensible 5 s / 500 ms settings while introducing a stateful external dependency into WAL recovery.
- **Push archive shipping to sub-second via `pg_switch_wal()` vs. switch to streaming replication?** Even the most extreme archive-only stack (1 s timeout + 250 ms loop + daemon + upload concurrency 8) still costs 12–17% primary TPS and only reaches ~890–960 ms p99—45× slower than streaming's 20 ms p99.

### Common Mistakes & Anti-Patterns

- Celebrating a lower median (p50) replica lag after shrinking switch intervals while failing to notice p99 tail latency spiked from 1.6 s to 2.6 s.
- Optimizing `restore_command` process startup (55–85 ms) when `archive_timeout` (5,000 ms) accounts for >95% of replication delay.

### Knowledge Connections

- **[confirms] philosophy-design** (designing-for-performance): Demonstrates why micro-optimizing a non-bottleneck (daemonizing WAL-G under 5 s `archive_timeout`) adds system complexity for zero measurable end-to-end speedup.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Reinforces keeping crash-recovery and WAL-replay paths minimal and dependency-free rather than coupling recovery to auxiliary local daemons.

---

## 5. Archive Shipping vs. Streaming Replication: Splitting Read Replicas from HA Standbys

- **Original heading:** Archive shipping vs. streaming replication (L125-L134)
- **URL:** https://software-engineering-brain.vercel.app/articles/clickhouse-tuning-postgres-read-replicas#archive-shipping-vs-streaming-replication

> **Plain idea:** No amount of archive tuning beats streaming replication's flat 20 ms p99 lag—the best unreasonable archive stack hits ~890–960 ms p99 at a 12–17% primary TPS penalty. Yet ClickHouse still defaults read replicas to archive shipping to shield primaries from VACUUM bloat, stuck slots, extra load, and fragile failovers, while reserving streaming for read-free, matched-hardware HA standbys.

### Full Theory & Reasoning

Chart 6 settles the raw latency race across `idle`, `2`, `12`, and `50 MB/s` using worst-1% (p99) replica lag. **Stock archive** starts at `62 s` idle and improves to `1.9 s` at `50 MB/s`; **Moderate archive (`5s / 500ms`)** drops idle p99 to `5.7 s` and reaches `2.1 s` at `12 MB/s`; and ClickHouse's **Best archive-only** configuration—combining `1 s` `archive_timeout`, a `250 ms` `pg_switch_wal()` loop, WAL-G daemon fetching, and `WAL-G upload concurrency 8` (at a cost of `12–17%` primary TPS)—achieves sub-second p99 across the board: `960 ms` at idle and `890 ms` at `50 MB/s`. Even so, **Streaming replication** wins latency effortlessly, holding a flat `20 ms` p99 across idle, `2 MB/s`, and `12 MB/s`.

Crucially, losing the latency benchmark does **not** make streaming the right default for read replicas. For most read-scaling and analytics offload use cases, 1–3 seconds of replication lag is more than sufficient, and streaming read replicas expose the primary database to four well-known production hazards:

(1) **Primary bloat via `hot_standby_feedback`**: keeping dead tuples alive on the primary so long-running replica queries don't get canceled can prevent `VACUUM` from reclaiming recently dead rows, degrading primary performance and storage. (2) **Primary disk exhaustion via stuck replication slots**: if a streaming replica stalls or falls behind, its replication slot retains unshipped WAL on the primary until the primary disk fills and causes an outage—unless `max_slot_wal_keep_size` is explicitly enforced. (3) **Extra load on the primary**: serving WAL senders adds CPU, I/O, and network load onto the primary, punishing the exact resource-constrained primaries that needed read replicas most. (4) **HA failover fragility**: streaming read-replica topologies are notoriously easy to misconfigure such that an HA failover breaks the read replica.

This leads to ClickHouse Managed Postgres's clean **role-based replication split**: read replicas default to WAL archive shipping (insulating the primary from unpredictable read queries, heterogeneous replica hardware, and failover complexity), while **HA standbys** use streaming replication. On HA standbys, the absence of user read queries removes `hot_standby_feedback`/VACUUM conflicts, guaranteed hardware parity with the primary prevents slow-consumer slot backlogs, and sub-second (`~20 ms`) lag is directly critical for minimizing failover downtime and data loss.

### Principle & Rule

- **Choose Replication Topology by Blast Radius, Not Just Latency:** Default read replicas to decoupled WAL archive shipping to protect primary stability, and deploy streaming replication selectively for read-free, hardware-matched HA standbys—or for read replicas only when sub-second lag is strictly required and guarded by `max_slot_wal_keep_size`. *(Decoupling read replicas through object storage eliminates primary-side VACUUM bloat, slot-induced disk outages, replication CPU tax, and failover breakage while still delivering ~2–6 s p99 lag.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Chart 6 p99 comparison: Stock archive (62s idle -> 1.9s @ 50 MB/s); Moderate archive 5s/500ms (5.7s idle -> 2.1s @ 12 MB/s); Best archive-only = 1s archive_timeout + 250ms pg_switch_wal() loop + daemon fetch + WAL-G upload concurrency 8 costing 12–17% primary TPS (960ms idle -> 890ms @ 50 MB/s); Streaming = flat 20ms across idle, 2, and 12 MB/s.
- Archive shipping didn't beat streaming, and doesn't need to: 1–3 s of lag is enough for most use cases.
- Four downsides of streaming replication for read replicas: (1) `hot_standby_feedback` can block VACUUM from removing recently dead rows on the primary; (2) stuck/backed-up replication slot can fill primary disk and cause outage unless `max_slot_wal_keep_size` is set; (3) replication overhead adds primary load, hurting resource-constrained primaries most; (4) HA failovers are tricky and easily break streaming read replicas.
- ClickHouse uses streaming replicas for HA standbys where lack of read activity and guaranteed hardware match mitigate downsides and sub-second lag minimizes downtime.

**What we infer for engineering:**
- Notice the hidden detail in Chart 6's footnote: achieving 890 ms p99 at 50 MB/s also required raising `WAL-G upload concurrency` to `8`, highlighting that upload parallelism is the key lever on the right side of the U-curve (high throughput), whereas `archive_timeout` governs the left side (low throughput).
- For applications that genuinely need read-your-own-writes immediately after a mutation, routing only that user's short post-write window to the primary (session stickiness) is usually far safer and cheaper than converting every read replica to streaming or running `pg_switch_wal()` loops.

*The two-tier PostgreSQL replication architecture blueprint below is an original synthesis modeling ClickHouse's split between streaming HA standbys and WAL-archive read replicas.*

### Worked Example (Original Created Example): Two-Tier Replication Topology: Streaming HA Standbys + Archive Read Replicas

- **Scenario:** You are designing a production PostgreSQL topology that requires near-zero-downtime failover AND isolated BI/read-scaling replicas running long analytical queries without ever risking a primary outage.
- **Implementation:** Configure 2 hardware-matched, read-free quorum synchronous streaming standbys for HA (20 ms lag) with `max_slot_wal_keep_size` guardrails, and feed all read replicas asynchronously from the WAL-G object-storage archive with `archive_timeout=5s`, `wal_retrieve_retry_interval=500ms`, and `recovery_target_timeline='latest'`.

```text
# PRIMARY (postgresql.conf)
archive_mode = on
archive_timeout = '5s'                    # Safe low-load freshness (~3.1s p50 / 5.7s p99)
synchronous_commit = on
synchronous_standby_names = 'ANY 1 (ha_standby_1, ha_standby_2)'
max_slot_wal_keep_size = '50GB'           # Hard cap preventing primary disk fill
# WAL-G env: WALG_UPLOAD_CONCURRENCY=4..8 # Prevents right-side U-curve saturation

# HA STANDBYS (ha_standby_1, ha_standby_2 — identical hardware, NO user reads)
# -> Streaming replication (~20 ms p99), zero hot_standby_feedback risk

# READ REPLICAS (read_replica_1..N — flexible sizing, heavy/long queries allowed)
restore_command = 'wal-g wal-fetch %f %p'
wal_retrieve_retry_interval = '500ms'
recovery_target_timeline = 'latest'       # Survives HA failover automatically
# No primary_conninfo -> zero primary replication load, zero VACUUM bloat impact
```

- **Outcome:** Delivers 20 ms HA failover readiness alongside decoupled read replicas achieving ~2–6 s p99 lag with zero primary VACUUM bloat, zero slot disk-fill outages from slow analytics nodes, and automatic survival across HA failovers.

### How to Apply Step by Step

1. Audit every replica's actual role: separate HA failover standbys (zero user queries, matched hardware, sub-second lag required) from read-scaling/reporting replicas.
2. Default read replicas to WAL archive shipping (`archive_timeout=5s`, `wal_retrieve_retry_interval=500ms`, `recovery_target_timeline='latest'`) so primary stability is decoupled from read-query behavior.
3. Use streaming replication for HA standbys to achieve ~20 ms p99 lag and minimize failover downtime.
4. For any workload that truly requires streaming read replicas, enforce `max_slot_wal_keep_size`, monitor primary dead-tuple bloat (`pg_stat_user_tables.n_dead_tup`) if `hot_standby_feedback` is enabled, and test HA failover replica re-following explicitly.

- **Where to use:** Any production PostgreSQL fleet balancing high availability, read scaling, BI/reporting isolation, and operational simplicity.
- **When NOT to use:** Workloads where strict <100 ms read-after-write consistency across all read replicas is a hard product requirement and cannot be solved by brief primary-sticky routing.
- **Verification check:** Run a controlled HA failover drill and verify that HA promotes with sub-second data continuity while archive-backed read replicas automatically follow the new timeline (`recovery_target_timeline='latest'`) without breaking.

### Trade-Offs

- **Archive-shipped read replicas vs. streaming read replicas?** Streaming delivers 20 ms p99 lag vs. ~2.1–5.7 s p99 for Moderate archive shipping, but couples replica health and long queries directly to the primary via VACUUM blocking, slot WAL retention, primary CPU/IO overhead, and fragile failover paths.
- **Tune WAL-G upload concurrency vs. lower `archive_timeout` under heavy write load?** Under heavy writes (>50 MB/s), `archive_timeout` never even fires because 16 MB segments fill in <0.3 s; raising `WAL-G upload concurrency` (e.g., to 8) directly prevents the right-side U-curve saturation cliff without inflating idle cross-AZ HA traffic.

### Common Mistakes & Anti-Patterns

- Deploying streaming replication slots for read replicas without setting `max_slot_wal_keep_size`, turning a stalled analytics replica into a primary disk-full outage.
- Enabling `hot_standby_feedback` for long-running BI queries on a streaming read replica without monitoring primary table bloat and `VACUUM` freeze age.

### Knowledge Connections

- **[updates] arch-hard-parts** (distributed-data-access): Provides concrete 2026 PG 18.6 p99 evidence (20 ms streaming vs. 890 ms–5.7 s archive) clarifying why decoupling read replicas via object-storage WAL beats streaming for primary fault isolation.
- **[confirms] arch-hard-parts** (discerning-coupling): Illustrates hidden operational coupling: streaming read replicas couple primary VACUUM progress, disk capacity, and failover correctness to read-replica behavior.

---

## Diagrams & Visual Models

### Figure 1 (Chart 1: Baseline U-Curve) — Stock WAL-Archive Replica Lag vs. Write Rate (U-Shaped Curve)

- **What it shows:** Log-scale plot of median (p50) and worst-1% (p99) replica lag across WAL write rates from idle (200 ms heartbeat only) through 0.5, 2, 5, 12, 25, 50, 100 MB/s, up to unthrottled max (~123 MB/s; ~105 MB/s with sync HA) under stock 60 s / 5 s defaults.
- **How to read:** Read left-to-right across three regimes: on the left (idle to 12 MB/s), lag drops steeply as writes fill 16 MB segments faster than the 60 s `archive_timeout`; in the shaded center (25–50 MB/s), lag hits the 730–940 ms p50 sweet spot; on the right (100 MB/s to max), lag shoots back up to 12–31 s p50 as archive uploads fall behind.
- **Key insight:** Low-load staging (31 s p50) and saturated peak load (31 s p50) produce identical median replica lag for opposite reasons—timer waiting vs. archive upload saturation.

```text
Replica Lag (log scale) — Stock Config (archive_timeout=60s, retry=5s)
  60s | *p99(62s)                                                  *p99(~55s)
  30s | o 31s                                                  *   o 31s
  10s |      o 19s                                        o 12s
   5s |           *    *    *p99(~5.2s) *                  /
   2s |           o6.7s o3.8s o2.7s      \    *p99(1.9s)  /
   1s |                                   o940ms         /
 500ms|                                       \__o730ms_/
      +----+----+----+----+----+--------+--------+-------+---------+
          idle  0.5   2    5   12   |   25       50  |  100   max(~123)
                 WAL Write Rate (MB/s)
      |<-- waiting on archive_timeout ->| SWEET SPOT |<- upload can't keep up ->|
```

### Figure 2 (Chart 6 + 0.8s Poll Trace Synthesis) — The 0.8 s WAL-G Re-Fetch Floor & p99 Comparison: Archive Tuning vs. Streaming

- **What it shows:** Top panel traces why each missed archive poll cycle takes ~0.8 s (fetching N, missing N+1, re-fetching N because Postgres does not persist archive segments, missing N+1 again, checking `.history` for `latest`). Bottom panel compares p99 lag across Stock archive, Moderate archive, Best archive-only, and Streaming replication.
- **How to read:** Follow the timeline downward to see why sub-second retry intervals hit a ~0.8 s ceiling and burn CPU on misses; then compare the four p99 bands horizontally to see that Moderate (5 s / 500 ms) gets ~2–6 s cleanly while Streaming stays flat at 20 ms without the 12–17% TPS tax of Best archive-only.
- **Key insight:** Even extreme archive tuning (1 s timeout + 250 ms switch loop + daemon + upload concurrency 8) hits ~890–960 ms p99 at a 12–17% TPS cost—45× slower than streaming's 20 ms—so use archive for read-replica isolation and streaming for HA standbys.

```text
1) WHY ARCHIVE POLLING FLOORS AT ~0.8s (Constructed WAL-G Sequence):
   t+0.00s  fetch WAL N             [121ms proc / 65ms daemon]
   t+0.20s  fetch WAL N+1 -> MISS   [166ms proc / 81ms daemon]
   t+0.45s  RE-FETCH WAL N (again!) [Postgres does not persist restored archive files]
   t+0.70s  fetch WAL N+1 -> MISS
   t+0.80s  check 00000002.history  [recovery_target_timeline=latest -> survives HA]
   sleep    wal_retrieve_retry_interval (e.g., 500ms or 5s) -> repeat

2) WORST 1% (p99) LAG COMPARISON ACROSS WRITE RATES:
   Mode                                 |  idle   | 12 MB/s | 50 MB/s | Primary TPS Tax
   -------------------------------------+---------+---------+---------+-----------------
   Stock archive (60s / 5s)             |   62 s  |  ~5.2 s |   1.9 s | 0%
   Moderate archive (5s / 500ms) [SAFE] |  5.7 s  |   2.1 s |    —    | minimal
   Best archive-only* (250ms+daemon+c8) |  960 ms |  ~900ms |  890 ms | -12% to -17% TPS
   Streaming replication (HA standbys)  |   20 ms |   20 ms |    —    | primary load/slot
```

## PostgreSQL Read Replica Tuning Matrix: Lag, CPU, Network Cost, and Production Fit

| Configuration | Idle Lag (p50 / p99) | Idle Replica CPU (2 vCPU) | Primary & HA Cost | Production Recommendation |
| --- | --- | --- | --- | --- |
| Stock Archive (`60s / 5s`) | 31 s / 62 s (730 ms p50 @ 50 MB/s) | ~6% (0.5 failed lookups/s) | Minimal idle HA traffic; 0% TPS tax | Good default when baseline write load is moderate (>=12 MB/s) |
| Moderate Archive (`5s / 500ms`) | 3.1 s / 5.7 s (2.1 s p99 @ 12 MB/s) | ~20% (4.1 failed lookups/s) | Modest HA traffic (~6.4 MB/s @ 2 standbys) | Recommended safe starting point when low-load freshness matters |
| Aggressive (`2s / 200ms`) & Extreme (`1s / 10ms`) | 1.5 s / 2.6 s (2s); 1.0 s / 1.6 s (1s) | ~31% (7.0/s) to 22–30% (5.9/s) | High cross-AZ HA bill: 17 MB/s (>1 TB/day) @ 2s | Use only after budgeting cross-AZ HA egress & larger replica CPUs |
| Forced `pg_switch_wal()` Loop (`250ms` / `100ms` ± WAL-G daemon) | 630 ms / 1.9 s (250ms proc); 480 ms / 880 ms (daemon); 760 ms / 2.6 s (100ms) | High poll & replay pressure; fragile daemon dep | -12% to -17% (~15%) primary TPS; massive 16 MB HA bursts | Avoid in production: p99 cascades, high TPS/network tax, fragile replay path |
| Streaming Replication | Flat 20 ms p99 (idle to 12 MB/s) | Low poll overhead; direct WAL stream | Primary load, VACUUM bloat risk, slot disk-fill risk, fragile failover | Default for HA standbys (no reads, matched HW); opt-in for read replicas |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] arch-hard-parts#distributed-data-access** (2026-11-17): Adds Nov 2026 PostgreSQL 18.6 empirical evidence showing WAL-archive read replicas follow a U-shaped lag curve (31 s idle -> 730 ms at 50 MB/s -> 31 s saturated) and proving why splitting streaming replication (HA standbys, 20 ms p99) from archive shipping (read replicas, 2.1–5.7 s p99 at 5 s / 500 ms) best protects primary stability.
- **[CONFIRMS] arch-hard-parts#build-your-own-trade-off-analysis** (2026-11-17): Confirms that optimizing a single metric (read-replica lag) without a multi-dimensional trade-off matrix hides severe secondary costs: >1 TB/day cross-AZ HA bandwidth at `archive_timeout=2s`, 31% idle 2-vCPU replica load, 12–17% primary TPS loss, and p99 tail-latency inversion under sub-second `pg_switch_wal()` loops.
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-11-17): Confirms Ousterhout's measure-before-optimizing principle: tracing the exact 0.8 s WAL-G poll sequence exposed Postgres's non-persisted segment re-fetch floor and proved that daemonizing WAL-G (-55 ms/hit, -85 ms/miss) yields zero gain under sensible 5 s / 500 ms tuning while halving p99 only inside an aggressive 250 ms loop.
- **[CONFIRMS] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-11-17): Confirms that replication freshness must be governed with end-to-end heartbeat probes across full throughput sweeps and both p50/p99 percentiles—because idle staging tests falsely signal 60 s delays while overly aggressive switch loops mask worsening p99 tails behind improving medians.
