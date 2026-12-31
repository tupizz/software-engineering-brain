# Reference Article Sections for `db-connection-hold-time-attribution`

- Original source: https://shopify.engineering/scaling-inventory-reservations

## 4. The Hidden Bottleneck: ProxySQL Connection Hold-Time Attribution, Checkout Cleanup, and InnoDB Concurrency

- **Original heading:** The real bottleneck: connections, not CPU (Following the symptoms, What we found)
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-mysql-replaced-redis-inventory#connection-attribution-and-pool-bottleneck

> **Plain idea:** After weeks optimizing queries and locks, production still hit a throughput ceiling even though CPU was low and P90 latency looked fine. Tagging SQL statements at the app layer and aggregating connection hold time in ProxySQL revealed the real culprit: adjacent checkout code draining the finite connection pool and a stale legacy InnoDB thread concurrency cap.

### Full Theory & Reasoning

In production, Shopify hit a frustrating paradox: throughput plateaued well below target even though reservation P90 latency was acceptable, database CPU was not maxed out, and the reservation queries were already tuned. Initial attempts chased plausible theories—batching reservations across multiple checkouts into one `SKIP LOCKED` query to consume fewer connections (which helped in load tests but added complexity) and shifting some read load to replicas—yet the numbers still did not add up.

Load tests surfaced three diagnostic clues: threads queuing inside MySQL, CPU spiking when queued work finally ran, and connection exhaustion to MySQL backends at the ProxySQL layer. Crucially, knowing a pool is exhausted does not identify who is holding the connections. Shopify solved this visibility gap with a lightweight two-layer attribution pattern: on the application side, every SQL statement was annotated with a comment identifying the business process (such as `/* conn_tag:checkout_completion */`); on the ProxySQL layer, custom tracking parsed that tag and measured how long each caller held a backend connection. Aggregating total connection hold time by business process exposed not which individual SQL queries were slow, but which processes held connections across long transactions.

The resulting attribution completely reframed the problem. Reservations were not the sole heavy user—other parts of the checkout path were holding connections far longer than necessary, never having been optimized because they had not been the first feature to trip the pool limit. Because connections are finite and high throughput requires many short transactions per second, adding reservations was merely 'the straw that broke the camel's back' on an already near-depleted pool. Cleaning up the broader checkout path removed 50% of reads and 33% of transactions on the primary database. Viewing connection and CPU metrics side by side also exposed a second hidden limit: InnoDB thread concurrency had been configured conservatively years earlier and never re-evaluated as the workload evolved. Raising thread concurrency where headroom existed combined with the checkout cleanup shattered the ceiling—during high-volume flash sales, writer CPU stayed under 50% and reader CPU stayed under 16%, with ample headroom to spare.

### Principle & Rule

- **Measure Connection Hold-Time Attribution Before Tuning Queries Further:** When a database hits a throughput ceiling with low CPU and healthy P90 query latency, instrument SQL comments per business process and aggregate connection hold time at the proxy to expose long-held transactions and stale concurrency caps. *(Slow-query logs miss fast queries embedded inside long transactions or non-DB work while holding a checked-out connection; total connection-seconds per caller directly reveals what exhausts a finite pool.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Production hit a throughput ceiling well below target while reservation latency (e.g., P90) was acceptable, CPU was not maxed out, and queries were already optimized.
- Tried batching reservations across multiple checkouts in one `SKIP LOCKED` query (helped in load tests, added complexity) and moving some read load to replicas.
- Load test symptoms: threads queuing in MySQL, CPU spiking when queued work ran, and backend connection exhaustion on the ProxySQL layer.
- Attribution pattern: annotate every SQL statement at the app layer with `/* conn_tag:checkout_completion */` and parse/track connection hold duration at ProxySQL to report total connection hold time broken down by business process.
- Checkout path cleanup removed 50% of reads and 33% of transactions on the primary database; revisiting conservatively set legacy InnoDB thread concurrency unlocked remaining headroom; during high-volume flash sales, writer CPU stayed under 50% and reader CPU under 16%.

**What we infer for engineering:**
- Per-caller connection hold-time attribution directly applies Little's Law (`Active Connections = Arrival Rate x Avg Hold Time`): cutting hold time or transaction count in high-frequency adjacent callers multiplies available pool capacity for every co-tenant service.
- Standardizing comment tags (similar to SQLCommenter) makes connection-pool attribution portable across ProxySQL, PgBouncer, or ORM middleware without touching schema or query plans.

*The app-layer tagger and ProxySQL attribution diagnostic blueprint below is an original creation implementing Shopify's `/* conn_tag:... */` tagging and proxy hold-time aggregation pattern.*

### Worked Example (Original Created Example): App-Layer `conn_tag` Annotation + ProxySQL Hold-Time Breakdown Blueprint

- **Scenario:** A shared MySQL primary saturates its ProxySQL backend connection pool at 45% CPU during flash-sale load tests while slow-query logs look clean.
- **Implementation:** Inject a structured `/* conn_tag:<business_process> */` prefix into every SQL statement at the DB adapter middleware, parse the tag at ProxySQL on transaction start/end to sum connection hold milliseconds per caller, and rank top hold-time consumers.

```text
# 1. Application DB Middleware (tag every statement with business process)
def execute_with_tag(sql, process_name)
  tagged_sql = "/* conn_tag:#{process_name} */ #{sql}"
  connection.exec_query(tagged_sql)
end

# Example emitted SQL:
# /* conn_tag:checkout_completion */ SELECT id FROM reservation_units ... FOR UPDATE SKIP LOCKED;
# /* conn_tag:checkout_pricing_tax */ SELECT * FROM tax_rules WHERE shop_id = ?;

# 2. ProxySQL Telemetry Output (Total Connection Hold Time by Caller over 60s window)
# conn_tag                      | tx_count | avg_hold_ms | total_conn_sec | share
# ------------------------------+----------+-------------+----------------+------
# checkout_pricing_tax          |   42,000 |       18.5  |        777.0s  | 46.2%  <-- primary culprit!
# checkout_order_audit          |   28,000 |       14.2  |        397.6s  | 23.6%
# checkout_inventory_reserve    |   60,000 |        4.1  |        246.0s  | 14.6%  <-- already fast!
# checkout_cart_sync            |   31,000 |        8.4  |        260.4s  | 15.5%

# 3. Also audit legacy MySQL concurrency caps side by side with CPU headroom:
# SHOW VARIABLES LIKE 'innodb_thread_concurrency';
```

- **Outcome:** Instead of adding risky cross-checkout batching complexity to an already-fast reservation path, the team targets the top non-reservation connection holders and stale concurrency settings—cutting primary reads/transactions dramatically.

### How to Apply Step by Step

1. Add lightweight middleware at the application database layer to attach `/* conn_tag:<business_process> */` to every SQL statement.
2. Instrument your connection proxy (ProxySQL or equivalent) to parse `conn_tag` and track total connection hold duration (checkout to checkin / transaction open to commit), not merely query execution time.
3. Rank callers by total connection-seconds consumed during load tests; eliminate unnecessary primary reads, redundant transactions, and external RPCs held inside DB transactions in top offending callers.
4. Plot ProxySQL connection queuing side by side with MySQL CPU and audit legacy engine parameters such as `innodb_thread_concurrency` to ensure old caps are not artificially throttling available hardware headroom.

- **Where to use:** Any high-throughput shared OLTP database exhibiting queuing, connection-pool exhaustion, or throughput plateaus while CPU utilization remains well below saturation.
- **When NOT to use:** Never place unbounded high-cardinality IDs (like `user_id` or `request_uuid`) inside `conn_tag`—doing so explodes proxy metric cardinality and defeats query-digest grouping.
- **Verification check:** Confirm 100% of peak-path SQL carries a bounded business-process `conn_tag`, verify total primary reads/transactions drop after cleanup, and confirm load tests show zero ProxySQL backend connection exhaustion with healthy CPU headroom.

### Trade-Offs

- **Instrument per-caller connection hold time vs. cross-checkout request batching?** Cross-checkout batching in a single `SKIP LOCKED` query reduces connection count locally at high architectural complexity; attributing hold time across the whole checkout path fixes the root pool exhaustion while simplifying the system.
- **Raising `innodb_thread_concurrency` vs. keeping conservative historical limits?** Conservative concurrency limits protect older hardware from thrashing, but on modern servers with <50% CPU they create artificial queuing; raising them incrementally under load-test telemetry safely unlocks unused CPU capacity.

### Common Mistakes & Anti-Patterns

- Looking only at slow-query logs and reservation P90 latency while ignoring connection hold time across multi-statement transactions in adjacent code.
- Adding complex cross-request batching workarounds around a saturated pool before measuring which callers actually hold the connections.

### Knowledge Connections

- **[confirms] philosophy-design** (designing-for-performance): Confirms Ousterhout's core performance discipline: measure the full end-to-end bottleneck before optimizing—weeks of lock/query optimization missed the real plumbing limit.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Shows why architecture governance needs caller-level telemetry (connection hold time by business process) rather than coarse cluster-wide averages.

---

## 5. Zero-Migration Shadow Cutover, Minimal Prototypes, and the Safe-Neighbors Principle

- **Original heading:** The cutover & What we learned (1. Revisit old decisions, 2. Start small and observe)
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-mysql-replaced-redis-inventory#shadow-cutover-and-safe-neighbors

> **Plain idea:** Shopify migrated off Redis without a big-bang switch or in-flight data migration by dual-writing in shadow mode, keeping a kill switch back to Redis, and rolling out pod by pod—distilling two enduring lessons: revisit five-year-old engine/config assumptions with minimal prototypes, and engineer shared-database features to be safe neighbors.

### Full Theory & Reasoning

Rather than attempting a risky big-bang switchover from Redis to MySQL, Shopify executed a staged zero-migration cutover using 'shadow mode'. In phase one, every reservation was dual-written to both Redis and MySQL while Redis remained the authoritative source of truth. This allowed engineers to compare both systems side by side on real production traffic—validating business correctness and performance—while eliminating the need to migrate in-flight reservations, since Redis continued honoring active holds as MySQL organically built up its own state.

Once correctness and throughput were proven in shadow mode, Shopify flipped the source of truth to MySQL while keeping dual-writes active alongside an instant kill switch. Because Redis continuously received every reservation write, it maintained a complete view of active reservations at all times, allowing immediate, safe rollback if any anomaly emerged. The rollout proceeded gradually pod by pod, starting on low-traffic pods and progressively moving up to Shopify's highest-volume merchants.

Reflecting on the project, Emilie Noel highlights two overarching engineering lessons. First, revisit old decisions: constraints that held five years ago—like MySQL being unable to handle high-throughput mutual exclusion—shift as database engines add features like `SKIP LOCKED`, just as legacy 'rule of thumb' configurations like thread limits outlive the hardware and workloads they were tuned for. Second, start small and observe: a minimal prototype consisting of a tiny Ruby script and MySQL—with no full framework like Rails—plus watching live lock behavior in a second terminal taught the team far more than theory or opaque production stacks ever could.

Finally, the project sharpens three strategic principles for infrastructure teams: (1) before reaching for Redis, Kafka, or bespoke coordination layers for high-throughput mutual exclusion, verify whether your existing relational database can already do the job; (2) when numbers contradict intuition (low CPU paired with high queuing), instrument the full path because 'the answer is often in the plumbing, not the engine'; and (3) on a shared database, the real engineering bar is not merely making your feature fast, but making it a safe neighbor—since reservations share a database with cart updates, payment processing, and order creation, saturating connections or holding locks too long jeopardizes every co-tenant workflow.

### Principle & Rule

- **Roll Out Via Dual-Write Shadow Mode and Optimize for Safe-Neighbor Coexistence:** Validate stateful storage replacements in shadow dual-write mode with an active rollback kill switch and pod-by-pod blast-radius gating, while verifying that the new workload never degrades co-tenant database health. *(Short-lived holds naturally age out during shadow dual-write without risky state migrations, and evaluating co-tenant health prevents locally fast features from destabilizing the shared platform.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Shadow mode dual-wrote every reservation to both Redis and MySQL with Redis as source of truth, allowing side-by-side validation on production traffic with zero in-flight reservation migration needed.
- After flipping source of truth to MySQL, dual-write remained active with a kill switch so Redis retained a complete view of reservations for instant rollback; rollout progressed pod by pod from low-traffic pods to highest-volume merchants.
- Takeaway 1 (Revisit old decisions): what wasn't possible five years ago (MySQL for this workload) can be possible today with `SKIP LOCKED`; re-check rule-of-thumb settings like thread limits as workload and hardware evolve.
- Takeaway 2 (Start small and observe): a minimal Ruby script + MySQL (no Rails) observing lock behavior in a second terminal beat theory and opaque frameworks.
- Strategic takeaways: existing databases may replace Redis, Kafka, or custom coordination layers for mutual exclusion; 'the answer is often in the plumbing, not the engine'; reservations must be 'safe neighbors' sharing a DB with cart updates, payment processing, and order creation.

**What we infer for engineering:**
- Zero-migration shadow mode works seamlessly here specifically because reservations are short-lived holds (several minutes); once dual-write has run longer than max reservation TTL, the new store's active state naturally reaches parity with zero backfill script.
- Keeping the minimal framework-free reproduction script committed in the repo as a lock-behavior test harness preserves institutional memory when future MySQL upgrades change InnoDB locking internals.

*The 4-stage shadow cutover state machine and minimal prototype checklist below are original creations codifying Shopify's documented cutover phases and two-terminal observation loop.*

### Worked Example (Original Created Example): 4-Stage Zero-Migration Shadow Cutover Playbook (Short-Lived State)

- **Scenario:** Replacing an active Redis reservation or lease cluster with a MySQL table across sharded production pods without dropping live checkouts.
- **Implementation:** Advance each pod through four explicit gates: Shadow Dual-Write (wait > max hold TTL so state converges organically), Parity Diff Verification, Primary Flip with Live Kill Switch (dual-write kept on), and Redis Decommission.

```text
STAGE 1 — SHADOW DUAL-WRITE (Source of Truth: Redis)
  Write: Redis + MySQL | Read/Enforce: Redis | Wait >= 2x max_reservation_ttl
  Gate : Zero in-flight migration needed; diff outcomes & P90/pool metrics on live traffic.

STAGE 2 — PRIMARY FLIP WITH KILL SWITCH (Source of Truth: MySQL)
  Write: MySQL + Redis (dual-write ON) | Read/Enforce: MySQL
  Rollout: Pod-by-pod (low-traffic pods -> mid-tier -> highest-volume flash-sale merchants)
  Kill Switch: Instant flag revert back to Redis (Redis has full active state at all times).

STAGE 3 — CO-TENANT 'SAFE NEIGHBOR' SOAK
  Verify: Primary writer CPU <50%, reader CPU <16%, zero ProxySQL connection exhaustion,
          zero latency regression on co-tenants (cart updates, payments, order creation).

STAGE 4 — DECOMMISSION LEGACY STORE
  Turn off Redis dual-writes only after peak-event soak passes -> retire Redis cluster.
```

- **Outcome:** Eliminates risky in-flight migration scripts, guarantees instant rollback throughout the entire pod-by-pod rollout, and verifies co-tenant database health before retiring the old cluster.

### How to Apply Step by Step

1. Before writing production framework code, build a minimal script (e.g., tiny Ruby/Python script + raw MySQL) and observe live locks in a second terminal to expose engine mechanics early.
2. Design cutover for short-lived holds around shadow dual-write mode so existing holds expire naturally in the legacy store while the new store warms up with zero migration script.
3. Keep dual-writing to the legacy store after flipping the source of truth so a single feature-flag kill switch restores full service immediately.
4. Roll out pod by pod from lowest-traffic shards to highest-volume tenants, gating every promotion on co-tenant health (cart, payments, orders) as well as the new feature's own metrics.

- **Where to use:** Replacing stateful infrastructure (Redis, queues, coordination stores) in live high-revenue platforms where downtime, lost holds, or co-tenant database degradation are unacceptable.
- **When NOT to use:** Long-lived or permanent state (years-old ledger records) where shadow dual-write alone cannot converge without an explicit historical backfill.
- **Verification check:** Trigger the kill switch in staging and on a low-traffic canary pod to confirm instant fallback to Redis with zero lost reservations, and confirm co-tenant latency SLAs stay flat across pod promotions.

### Trade-Offs

- **Keep dual-write active after source-of-truth flip vs. disable legacy writes immediately?** Keeping dual-write briefly adds minor write latency and complexity, but preserves a hot, complete view in Redis so a kill switch can revert traffic instantaneously without data loss.
- **Minimal raw script prototype vs. prototyping directly inside the full production monolith (Rails)?** Prototyping in the full framework hides SQL isolation, lock counts, and connection behavior behind ORM layers; a tiny standalone script gives a tight, transparent feedback loop that surfaces InnoDB quirks in minutes.

### Common Mistakes & Anti-Patterns

- Trusting five-year-old tribal knowledge ('MySQL can't do high-throughput reservations') or legacy config defaults without running a minimal modern benchmark.
- Evaluating a new shared-database feature only on its own P90 latency while ignoring connection pool pressure inflicted on co-tenant flows like cart updates, payments, and order creation.

### Knowledge Connections

- **[confirms] fundamentos-arq** (architecture-decisions): Confirms FSA2's guidance that ADRs and infrastructure choices have expiration dates and must be revisited when underlying engines, workloads, or hardware evolve.
- **[confirms] pragmatic-programmer** (a-pragmatic-approach): Confirms PRAG's Tracer Bullets and Prototyping discipline: a small Ruby+MySQL prototype without Rails rapidly validated locking assumptions before committing framework code.

