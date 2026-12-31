# ART-35 · We replaced Redis with MySQL for inventory reservations—and it scaled

> How Shopify moved checkout oversell protection from Redis into MySQL 8 using bounded SKIP LOCKED unit pools, composite primary keys, READ COMMITTED isolation, and ProxySQL connection hold-time attribution.

- **Author / Organization:** Emilie Noel · Shopify
- **Published:** 2026-05-12
- **Track:** Systems Reliability
- **Original Source:** https://shopify.engineering/scaling-inventory-reservations
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/shopify-mysql-replaced-redis-inventory
- **Verification Proof:** 10/10 independent Q&A · Ledger 17/21 extracted (4 skipped)

## Understanding the Article

- **Problem solved:** Keeping short-lived checkout inventory reservations in Redis while storing the authoritative inventory ledger in MySQL broke atomicity during payment claims—creating overselling or underselling windows, blocking multi-location support, and adding a separate cluster to operate—yet naive single-row MySQL designs failed under Black Friday contention.
- **Target audience:** Backend and staff engineers, database reliability engineers, ecommerce and fintech architects handling high-contention mutual exclusion, and platform teams debugging shared-database connection exhaustion.
- **Central argument:** Modern relational primitives—specifically MySQL 8 SKIP LOCKED over a bounded one-row-per-unit pool, composite primary keys, READ COMMITTED isolation, and deterministic lock ordering—allow a general-purpose SQL database to replace specialized coordination layers like Redis with full ACID guarantees; however, scaling on a shared database ultimately hinges on plumbing visibility (per-caller connection hold time) and being a safe neighbor to co-tenant workloads, not just tuning queries.
- **Progression:** The article traces the full engineering arc: defining oversell protection and why the dual-store Redis+MySQL architecture broke atomicity; redesigning reservations as a bounded 1,000-row-per-unit MySQL 8 SKIP LOCKED pool with inline single-replenisher refill; solving four concrete InnoDB pitfalls (composite PKs, empty-table gap/supremum locks via READ COMMITTED, cross-table deadlock ordering, UNION ALL batching); discovering that ProxySQL connection exhaustion came from adjacent checkout code and stale InnoDB concurrency settings rather than reservation CPU; and executing a zero-migration shadow dual-write cutover pod by pod.

### How to Explain to Humans

Think of a crowded ticket counter. Putting one counter tally in Redis and the real ledger in MySQL means you can tear a ticket without updating the ledger (or vice versa). Putting one row per item in MySQL makes everyone queue at one clerk. Instead, Shopify put up to 1,000 individual tickets on the table at a time so clerks grab any unlocked ticket via SKIP LOCKED—then realized the checkout line was still jammed not because ticket clerks were slow, but because other shoppers were hogging the counter phones too long.

### How LLMs Should Operationalize This

Apply this architecture whenever an application requires high-throughput mutual exclusion tied atomically to relational ledger state: replace single-row counters or split Redis+SQL reservation stores with a bounded unit-row table queried via SELECT ... FOR UPDATE SKIP LOCKED; make filter columns the composite clustered PK to halve InnoDB row locks; set READ COMMITTED per transaction to suppress gap/supremum locks on empty pools; enforce a global lock-acquisition order across tables; batch multi-item carts with UNION ALL; and whenever throughput caps while CPU is low, attribute ProxySQL/pool connection hold time via SQL comment tags before micro-optimizing queries.

## Core Principles

- **Co-Locate Mutual Exclusion with the Source-of-Truth Ledger:** When temporary holds must atomically convert into permanent ledger deductions, housing both in one ACID database eliminates split-brain oversell and undersell failure modes by construction.
- **Decompose Contended Counters into Bounded Unit Pools:** Representing sellable inventory as individual rows lets SKIP LOCKED eliminate row-level lock contention, provided the active pool is strictly capped and refilled via serialized replenishment.
- **Minimize Lock Footprint Through Index, Isolation, and Ordering Discipline:** At high transaction rates, clustered primary key layout, READ COMMITTED gap-lock suppression, and canonical cross-table lock ordering directly determine lock overhead and deadlock freedom.
- **Instrument Connection Hold Time Per Caller, Not Just Slow Queries:** When throughput stalls with low CPU and healthy query latency, tag SQL at the application layer and aggregate total connection hold time at the proxy to expose long-running transactions draining the shared pool.
- **Design Shared-Database Workloads as Safe Neighbors and Revisit Old Limits:** Success on a shared OLTP database means sustaining peak throughput without starving co-tenant checkout flows, while continuously re-testing five-year-old engine and config assumptions using minimal prototypes.

---

## 1. Oversell Protection at Black Friday Scale and Why Split Redis + MySQL Breaks Atomicity

- **Original heading:** Introduction & The challenge (What is oversell protection?, Scale and correctness requirements, The Redis model and its limits)
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-mysql-replaced-redis-inventory#oversell-protection-and-redis-limits

> **Plain idea:** Checkout reservations must guarantee an item is still available during payment processing without overselling (angry buyers and canceled orders) or underselling (lost sales). Keeping reservations in Redis and the authoritative inventory ledger in MySQL split the claim step across two datastores, making atomic handoff impossible.

### Full Theory & Reasoning

During checkout, clicking 'Complete purchase' triggers an oversell protection lifecycle built around two core operations: Reserve (placing a short hold, such as several minutes, when payment starts so two concurrent checkouts cannot claim the same unit) and Claim (permanently deducting quantity from the authoritative inventory ledger once payment succeeds). Both failure directions carry direct merchant harm: overselling forces order cancellations, apology emails, and support costs, while false 'sold out' errors destroy valid merchant revenue. Slow reservations also trigger throttling and degrade buyer experience.

At Shopify's scale, these guarantees must hold under extreme bursts. Shopify powers over 14% of U.S. ecommerce, and on Black Friday 2025 merchants reached a record $5.1 million in sales per minute at peak—an 11% year-over-year increase in peak sales per minute over the prior year. Because reservations execute on every checkout that touches inventory, the system faced four strict requirements: sustain peak throughput targets without dropping requests, respect multi-location inventory (only reserving from locations capable of fulfilling the order), preserve ACID guarantees between reservations and the inventory ledger, and prioritize correctness above all (zero overselling and zero lost reservations).

For years, Shopify implemented oversell protection in Redis by storing a quantity key per item and using `DECR` to reserve and `INCR` to release. While Redis handled raw concurrency well, the architecture suffered from a fundamental dual-system boundary: reservations lived in Redis while the inventory ledger lived in MySQL. Executing the Claim step required both updating MySQL and cleaning up Redis, which could not be wrapped in a single atomic transaction. Depending on which write failed or ran first, the system could either oversell (item sold without being deducted from the ledger) or undersell (item deducted from the ledger yet left marked reserved in Redis). Compounding this correctness gap, the Redis model lacked multi-location awareness and forced teams to operate a separate Redis cluster—motivating Shopify's unified database strategy to bring reservations directly into MySQL alongside the ledger.

### Principle & Rule

- **Eliminate Dual-Store State Splits on Atomic Transitions:** When a temporary lock or reservation must atomically transition into a permanent ledger update, place both tables in the same transactional database unless physical limits prove co-location impossible. *(No ordering of two independent network writes across Redis and MySQL can guarantee atomic claim semantics under crashes or timeouts; co-location converts distributed failure recovery into standard ACID commit/rollback.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Oversell protection has two main operations: Reserve (short hold, e.g. several minutes, when payment starts) and Claim (permanently deduct from inventory ledger when payment succeeds).
- Shopify powers over 14% of U.S. ecommerce; Black Friday 2025 hit a record $5.1 million in sales per minute at peak, an 11% increase over the prior year.
- The legacy Redis model stored a quantity key per item (`DECR` to reserve, `INCR` to release); Claim had to update MySQL and clean up Redis non-atomically, enabling overselling (sold but never deducted) or underselling (deducted yet still marked reserved).
- The Redis model lacked multi-location awareness and added the operational cost of maintaining a separate cluster; earlier MySQL attempts using one row with a quantity column failed under contention.

**What we infer for engineering:**
- Adding reconciliation cron jobs around Redis+MySQL only narrows the inconsistency window; during multi-million-dollar flash-sale minutes, even seconds of stale reservation state can cause hundreds of invalid rejections or oversold units.
- Operational consolidation into a unified database also reduces cognitive and on-call surface during peak retail events because engineers debug one consistency domain rather than cross-cluster drift.

*The failure-mode trace below is an original creation illustrating the exact dual-store Claim race conditions described in 'The Redis model and its limits'.*

### Worked Example (Original Created Example): Dual-Store Redis + MySQL Claim Failure Matrix vs. Co-Located ACID Claim

- **Scenario:** A flash sale sells the final 2 units of a SKU across a multi-warehouse merchant while a worker pod restarts mid-claim.
- **Implementation:** Compare the two possible write orders across Redis and MySQL against a single co-located MySQL transaction that deletes the reservation and deducts the ledger atomically.

```text
-- FAILURE ORDER A (Redis cleanup first, then MySQL ledger deduction):
-- 1. Redis INCR/DEL succeeds -> reservation gone
-- 2. Worker crashes before MySQL UPDATE -> payment succeeded, ledger NOT deducted -> OVERSELL!

-- FAILURE ORDER B (MySQL ledger deduction first, then Redis cleanup):
-- 1. MySQL UPDATE ledger = ledger - 1 commits
-- 2. Network timeout before Redis cleanup -> unit deducted AND still held -> UNDERSELL!

-- CO-LOCATED MYSQL ACID CLAIM (single commit boundary):
BEGIN;
  DELETE FROM reserved_quantities
   WHERE shop_id = ? AND checkout_id = ? AND inventory_item_id = ? AND location_id = ?;
  -- Verify expected row count before committing deduction
  UPDATE inventory_ledger
     SET available = available - ?
   WHERE shop_id = ? AND inventory_item_id = ? AND location_id = ?;
COMMIT;
```

- **Outcome:** Co-locating reservation state and the inventory ledger turns both crash windows into an atomic commit-or-rollback boundary while natively enforcing per-location fulfillment constraints.

### How to Apply Step by Step

1. Audit every workflow where an ephemeral hold (Redis, Memcached, in-memory lock) must convert into a permanent relational ledger write.
2. Map both crash-ordering failure modes (hold cleared before ledger commit vs. ledger committed before hold cleared) and quantify their business cost.
3. Check whether multi-dimensional constraints (such as multi-location fulfillment) are already modeled in the relational database.
4. Evaluate modern transactional primitives in your primary SQL engine before keeping a separate coordination cluster alive.

- **Where to use:** Inventory reservations, seat/ticket holds, wallet pending-balance locks, and quota claims where correctness against a relational source of truth is business-critical.
- **When NOT to use:** Best-effort rate limiting, ephemeral UI caches, or advisory locks where occasional drift after a crash is acceptable and never mutates an authoritative financial or inventory ledger.
- **Verification check:** Inject a process kill between reservation release and ledger update in a staging chaos test; verify zero oversell and zero leaked holds occur after recovery.

### Trade-Offs

- **Co-locate reservations in MySQL vs. keep Redis + reconciliation jobs?** Co-location delivers true ACID claims, multi-location awareness, and one fewer cluster to operate, but shifts high-concurrency reservation load onto the shared primary OLTP database where connection pools and locks must be carefully engineered.
- **Prioritize zero overselling vs. ultra-low reservation latency under extreme contention?** Allowing loose eventual consistency lowers p50 latency trivially, but Shopify explicitly prioritizes correctness (no overselling, no lost reservations) because either error compounds rapidly at $5.1M/min.

### Common Mistakes & Anti-Patterns

- Updating a single `quantity` row per SKU in MySQL with `SELECT ... FOR UPDATE` under flash-sale concurrency, causing catastrophic lock-wait queues.
- Assuming Redis `DECR`/`INCR` guarantees end-to-end inventory correctness when the authoritative ledger still lives in a separate SQL database.

### Knowledge Connections

- **[confirms] arch-hard-parts** (data-ownership-distributed-transactions): Confirms SAHP Ch. 9: splitting tightly coupled transactional invariants across heterogeneous datastores eliminates ACID atomicity and forces fragile compensating workflows.
- **[updates] arch-hard-parts** (pulling-apart-operational-data): Illustrates the inverse data-consolidation move: pulling ephemeral reservation data back into the ledger database when modern SQL primitives make co-location viable.

---

## 2. One Row Per Unit with MySQL 8 SKIP LOCKED and a Bounded 1,000-Row Pool

- **Original heading:** The solution: SKIP LOCKED (Core idea: one row per unit, bounded by design)
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-mysql-replaced-redis-inventory#bounded-skip-locked-unit-pool

> **Plain idea:** Instead of contending on one row per product, Shopify represents each sellable unit as its own row so concurrent checkouts skip locked rows and claim free ones immediately—while capping the active pool at 1,000 rows per item/location and serializing inline replenishment to avoid both table bloat and thundering herds.

### Full Theory & Reasoning

Earlier attempts to move reservations into MySQL failed because a single row per item with a `quantity` column serialized every concurrent checkout on the same row lock. Inspired by 37signals' approach to database-backed load distribution, Shopify inverted the data model using MySQL 8's `SKIP LOCKED`: one row per sellable unit instead of one row per item. An item with 10 available units has 10 rows; reserving 3 units selects and moves 3 available rows inside a single ACID transaction. When another checkout already holds locks on some rows, `SKIP LOCKED` instructs InnoDB to skip those locked rows immediately and return the next unlocked rows—eliminating single-row lock waits while keeping reservations and the inventory ledger in the same database.

Unbounded one-row-per-unit storage, however, breaks down at merchant scale: an item with 50,000 units spread across 10 locations would materialize 500,000 unit rows, forcing reserve queries to scan through massive tables and degrading throughput. Shopify solved this by making the pool bounded by design, capping available reservation rows at 1,000 per item/location combination. Reservations consume rows from this compact pool while a replenishment process continuously refills it from the authoritative inventory ledger. The 1,000-row cap was sized empirically from observed peak reservation rates per item/location during flash sales: large enough to absorb sudden bursts without running dry so replenishment can keep pace under sustained load, yet small enough to keep indexes compact and `SKIP LOCKED` scans fast.

Flash sales still test the boundary: for an ultra-hot SKU, concurrent bursts can temporarily exhaust all 1,000 rows before background replenishment catches up. Rather than falsely returning 'out of stock', the reserve path triggers replenishment inline. To prevent a thundering herd where dozens of concurrent checkouts all race to insert replacement rows simultaneously, a lock ensures only one transaction replenishes that item/location at a time while other concurrent reserves for the same item wait for replenishment to finish and then proceed against the newly refilled pool. This intentionally trades added latency on that specific burst moment for strict correctness: a buyer is never turned away when inventory truly exists.

### Principle & Rule

- **Shard Contention Across Rows, Then Cap the Working Set:** Replace hot single-row counters with individual unit rows consumed via `SKIP LOCKED`, cap the active row pool to peak burst headroom, and serialize inline refill behind a single-replenisher lock. *(Row decomposition removes mutual-exclusion serialization, bounding prevents B-tree and scan bloat, and serialized inline replenishment preserves zero-undersell correctness without thundering-herd insert storms.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Inspired by 37signals' approach to database-backed load distribution, Shopify rebuilt reservations using MySQL 8 `SKIP LOCKED` with one row per sellable unit (e.g., 10 units = 10 rows; reserving 3 units selects and moves 3 rows in one transaction).
- Unbounded one-row-per-unit fails at scale: an item with 50,000 units across 10 locations would mean 500,000 rows, slowing reserve scans.
- Shopify maintains a bounded pool capped at 1,000 rows per item/location combination, sized from observed peak flash-sale reservation rates per item/location, refilled by a replenishment process from the inventory ledger.
- If an extreme flash sale exhausts the pool, the reserve path triggers inline replenishment protected by a lock so only one transaction replenishes at a time while concurrent reserves wait (avoiding a thundering herd)—adding latency to that reservation while preserving correctness so a buyer with available inventory is never turned away.

**What we infer for engineering:**
- Because `SKIP LOCKED` skips concurrently locked rows without blocking, high concurrency requires pool size N >> concurrent_checkouts * avg_qty_per_checkout; otherwise transactions frequently scan past locked prefixes and trigger inline replenishment prematurely.
- Expired reservations (abandoned checkouts after the several-minute hold window) must also be reaped back into the ledger or unit pool so abandoned holds do not permanently leak sellable inventory.

*The raw reserve SQL block was omitted in the local markdown snapshot; the SQL/pseudocode below is an original creation illustrating Shopify's documented bounded-pool SKIP LOCKED reserve and serialized inline replenishment flow.*

### Worked Example (Original Created Example): Bounded 1,000-Row Unit Pool Reserve & Serialized Inline Replenishment Flow

- **Scenario:** A flash-sale SKU has 20,000 ledger units at one warehouse, a bounded pool capped at 1,000 unit rows, and 80 buyers concurrently requesting 2 units each.
- **Implementation:** Select up to the requested quantity with `FOR UPDATE SKIP LOCKED`; if fewer rows exist than requested and the ledger still has unallocated stock, acquire a single per-item/location replenishment lock to refill up to 1,000 rows before retrying.

```text
-- Step 1: Try consuming `qty` unlocked unit rows from bounded pool (max 1,000 rows)
SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
BEGIN;
  SELECT id
    FROM reservation_units
   WHERE shop_id = :shop_id
     AND inventory_item_id = :item_id
     AND inventory_group_id = :group_id
   LIMIT :qty
     FOR UPDATE SKIP LOCKED;

  -- If found_rows == :qty:
  --   1) DELETE those exact unit rows from reservation_units
  --   2) INSERT reservation record into reserved_quantities
  --   3) COMMIT

  -- Step 2 (Pool Exhausted on Flash Sale): Inline Serialized Replenishment
  -- Acquire per-(shop, item, group) replenishment lock so ONLY ONE tx refills:
  --   * Other concurrent reserves wait briefly on this lock (no thundering herd)
  --   * Lock holder checks ledger remaining stock, inserts min(remaining, 1000 - current_pool) rows
  --   * Releases lock; waiting reserves retry Step 1 against full 1,000-row pool
COMMIT;
```

- **Outcome:** Concurrent buyers grab distinct unlocked rows in parallel without waiting on a single SKU counter, table size stays bounded regardless of 50,000-unit stock levels, and flash-sale exhaustion recovers safely without thundering-herd insert contention.

### How to Apply Step by Step

1. Model high-contention reservable inventory as individual unit rows in a dedicated pool table scoped by tenant, item, and fulfillment location/group.
2. Measure observed peak consumption rate per item/location during flash sales to choose a bounded pool cap (e.g., 1,000 rows) that balances burst headroom against compact table scans.
3. Run asynchronous background replenishment from the inventory ledger whenever a pool dips below its refill watermark.
4. Implement an inline replenishment fallback guarded by a single-item lock so unexpected extreme bursts trade brief latency for zero false out-of-stock responses without thundering herds.

- **Where to use:** High-contention fungible resource allocation in SQL (inventory units, ticket blocks, promo codes, pooled worker tokens) where single-row updates serialize under burst traffic.
- **When NOT to use:** Low-contention SKUs or continuously fractional quantities (e.g., weight/volume in grams or liters) where discrete integer unit rows do not map cleanly to the domain.
- **Verification check:** Load-test a single hot item with 50,000 ledger units under concurrent buyers; confirm the pool table never exceeds 1,000 rows per item/location, zero oversells occur, and pool exhaustion triggers exactly one concurrent replenisher.

### Trade-Offs

- **Bounded 1,000-row pool vs. materializing all 50,000+ inventory units as rows?** Materializing every unit avoids replenishment machinery but balloons tables (500,000 rows for one 50k x 10-location SKU) and degrades scan performance; a 1,000-row cap keeps scans fast at the cost of maintaining background + inline replenishment.
- **Inline locked replenishment vs. failing fast when the pool empties?** Failing fast keeps tail latency flat but causes false 'sold out' underselling during extreme flash sales; serialized inline replenishment adds tail latency only during momentary exhaustion while guaranteeing buyers with real stock are never turned away.

### Common Mistakes & Anti-Patterns

- Materializing unbounded unit rows for bulk SKUs (e.g., 50,000 units x 10 locations), turning `SKIP LOCKED` scans into full-partition slowdowns.
- Triggering unlocked inline replenishment from every checkout that sees an empty pool, causing a thundering herd of duplicate insert transactions.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (concurrency): Confirms PRAG Ch. 6 on breaking concurrency bottlenecks by redesigning shared state granularity (many independent unit rows instead of one contended counter).
- **[confirms] philosophy-design** (designing-for-performance): Applies Ousterhout's principle of designing the critical path cleanly around the common case while bounding worst-case table growth.

---

## 3. Four InnoDB Engineering Decisions: Composite PKs, READ COMMITTED, Lock Ordering, and UNION ALL

- **Original heading:** Key technical decisions (1. Composite primary key, 2. READ COMMITTED, 3. Consistent lock ordering, 4. Batching with UNION ALL)
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-mysql-replaced-redis-inventory#innodb-locking-isolation-and-batching

> **Plain idea:** Making SKIP LOCKED survive peak production required tuning four low-level InnoDB mechanics: folding filter columns into a composite clustered PK to halve row locks, switching to READ COMMITTED to stop empty-table supremum gap locks from deadlocking replenishment, enforcing one cross-table lock order, and batching multi-item carts with UNION ALL.

### Full Theory & Reasoning

Decision 1 — Composite primary key to halve lock count: Shopify's initial prototype used an auto-increment `id` as the primary key. Inspecting live lock state with `SHOW ENGINE INNODB STATUS` revealed two row locks acquired per reservation instead of one: InnoDB had to lock both the secondary index record matched by the `WHERE` clause and the corresponding clustered index (primary key) record. Replacing the auto-increment PK with a composite primary key `(shop_id, inventory_item_id, inventory_group_id, id)` placed all filter columns directly inside the clustered index, dropping lock overhead to a single lock per reserved row—a decisive gain at high reservations per second.

Decision 2 — `READ COMMITTED` to eliminate gap and supremum locks: Running `SELECT ... FOR UPDATE SKIP LOCKED` against an empty table that needed replenishment produced InnoDB gap locks—including locks on the `supremum` pseudo-record—under MySQL's default `REPEATABLE READ` isolation level. Those gap locks blocked the replenishment transaction from inserting fresh unit rows and could trigger deadlocks. Guided by Jahfer Husain's guide to InnoDB locking, Shopify switched these reservation transactions to `READ COMMITTED`, where InnoDB does not take gap locks in the same way so replenishment inserts proceed cleanly. Notably, this was the first use of a non-default isolation level in that codebase, requiring small framework support to configure isolation per transaction.

Decision 3 — Consistent cross-table lock ordering to eliminate deadlocks: Shopify hit circular deadlocks when `reserve` and `claim` touched two tables in conflicting sequences. Originally, `reserve` executed `INSERT` into `reserved_quantities` followed by `DELETE` from `reservation_units`, while `claim` executed `DELETE` from `reserved_quantities`. Concurrent transactions could lock the two tables in opposite orders and form a wait cycle. Standardizing lock order fixed the class of deadlocks completely: `reserve` now always `DELETE`s from `reservation_units` first and then `INSERT`s into `reserved_quantities`, while `claim` touches only `reserved_quantities`—making circular waits structurally impossible.

Decision 4 — Multi-item cart batching with `UNION ALL`: Because every database round trip adds latency overhead under peak load, multi-line-item carts batched their per-item unit fetches into a single SQL statement using `UNION ALL`. Fetching all needed units across cart line items in one round trip cut total network round trips and reduced reservation latency under load.

### Principle & Rule

- **Verify InnoDB Lock Mechanics Directly Against Live Engine Output:** Design high-throughput MySQL tables by inspecting actual InnoDB locks (`SHOW ENGINE INNODB STATUS`) to align clustered PKs with filter predicates, use `READ COMMITTED` to prevent empty-table gap locks, enforce one global table lock order, and batch multi-item reads via `UNION ALL`. *(InnoDB lock amplification (secondary + clustered), supremum gap locks under REPEATABLE READ, and inverted table-touch orders are invisible in ORM abstractions yet dominate throughput and deadlock rates at peak load.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Auto-increment PK caused InnoDB to take two row locks per reservation (secondary index used in WHERE + clustered primary key), observed via `SHOW ENGINE INNODB STATUS`; switching to composite PK `(shop_id, inventory_item_id, inventory_group_id, id)` reduced this to one lock per row.
- `SELECT ... FOR UPDATE SKIP LOCKED` on an empty table needing replenishment took gap locks including on the 'supremum' pseudo-record under default `REPEATABLE READ`, blocking replenishment inserts and risking deadlocks.
- Switching those transactions to `READ COMMITTED` resolved the gap-lock blocking (referencing Jahfer Husain's guide to InnoDB locking); this was the codebase's first non-default isolation level and required small framework support for per-transaction isolation.
- Deadlocks happened when reserve did `INSERT` into `reserved_quantities` then `DELETE` from `reservation_units` while claim did `DELETE` from `reserved_quantities`; fixed by always doing `DELETE` from `reservation_units` first then `INSERT` into `reserved_quantities` (claim only touches `reserved_quantities`).
- Multi-line-item carts batch reservation queries using `UNION ALL` to fetch all needed units in a single round trip.

**What we infer for engineering:**
- When batching multiple `SELECT ... FOR UPDATE SKIP LOCKED` branches in a `UNION ALL`, ordering the cart's line items deterministically (e.g., by `(inventory_item_id, inventory_group_id)`) also prevents cross-item lock inversion when two carts share multiple overlapping SKUs.
- Because InnoDB clustered primary keys physically sort rows on disk, leading with `(shop_id, inventory_item_id, inventory_group_id, id)` improves both lock count and B-tree page locality for each item's bounded 1,000-row pool.

*The raw UNION ALL SQL snippet was omitted in the local markdown snapshot; the schema and batched SQL below are original creations faithfully combining Shopify's exact composite PK columns, READ COMMITTED isolation, canonical table lock order, and UNION ALL multi-item batching.*

### Worked Example (Original Created Example): Composite PK Schema + READ COMMITTED + Canonical Lock Order + UNION ALL Multi-Item Batch

- **Scenario:** A checkout cart contains two SKUs (2 units of item 101 and 1 unit of item 205) for shop 42 in fulfillment group 7.
- **Implementation:** Define `reservation_units` with the composite clustered PK, open a `READ COMMITTED` transaction, fetch both SKUs in one `UNION ALL` round trip, then always `DELETE` from `reservation_units` before `INSERT`ing into `reserved_quantities`.

```text
CREATE TABLE reservation_units (
  shop_id BIGINT NOT NULL,
  inventory_item_id BIGINT NOT NULL,
  inventory_group_id BIGINT NOT NULL,
  id BIGINT NOT NULL,
  PRIMARY KEY (shop_id, inventory_item_id, inventory_group_id, id)
) ENGINE=InnoDB;

SET TRANSACTION ISOLATION LEVEL READ COMMITTED;
BEGIN;
  -- Single round trip for multi-line-item cart (1 clustered lock per row, no gap/supremum locks):
  (SELECT shop_id, inventory_item_id, inventory_group_id, id
     FROM reservation_units
    WHERE shop_id = 42 AND inventory_item_id = 101 AND inventory_group_id = 7
    LIMIT 2 FOR UPDATE SKIP LOCKED)
  UNION ALL
  (SELECT shop_id, inventory_item_id, inventory_group_id, id
     FROM reservation_units
    WHERE shop_id = 42 AND inventory_item_id = 205 AND inventory_group_id = 7
    LIMIT 1 FOR UPDATE SKIP LOCKED);

  -- Canonical lock order: ALWAYS (1) DELETE reservation_units -> (2) INSERT reserved_quantities
  DELETE FROM reservation_units
   WHERE (shop_id, inventory_item_id, inventory_group_id, id) IN (...);
  INSERT INTO reserved_quantities (shop_id, checkout_id, inventory_item_id, inventory_group_id, qty)
  VALUES (42, 9001, 101, 7, 2), (42, 9001, 205, 7, 1);
COMMIT;
```

- **Outcome:** Lock count drops from 2 locks/row to 1 lock/row, empty-table replenishment inserts never block on supremum gap locks, reserve/claim deadlocks disappear, and multi-item carts pay one database round trip.

### How to Apply Step by Step

1. Run a minimal two-terminal concurrency test and inspect `SHOW ENGINE INNODB STATUS` (and `performance_schema.data_locks`) to count exact locks acquired per row.
2. Move high-frequency `WHERE` filter columns into the leading prefix of the table's clustered composite primary key so locking queries hit the clustered index directly.
3. Test `SELECT ... FOR UPDATE SKIP LOCKED` specifically against an empty table while running concurrent `INSERT`s; switch the transaction isolation level to `READ COMMITTED` if supremum/gap locks appear.
4. Document a canonical table-touch order for all transactions sharing tables (e.g., always `reservation_units` before `reserved_quantities`) and batch multi-item lookups with `UNION ALL`.

- **Where to use:** Any high-concurrency MySQL/InnoDB queue, pool, or reservation table using `FOR UPDATE SKIP LOCKED` alongside concurrent background inserts and multi-table state transitions.
- **When NOT to use:** Transactions that genuinely rely on `REPEATABLE READ` consistent snapshot guarantees across multiple reads of the same range within one transaction—keep `READ COMMITTED` scoped strictly per transaction rather than flipping the entire database blindly.
- **Verification check:** Confirm in `SHOW ENGINE INNODB STATUS` that a reservation holds exactly 1 clustered-index record lock per unit row, zero supremum/gap locks appear on an empty pool, and concurrent reserve+claim stress tests produce zero InnoDB deadlocks.

### Trade-Offs

- **Composite clustered PK `(shop_id, item_id, group_id, id)` vs. surrogate auto-increment `id` PK?** Composite PKs widen any secondary indexes (since InnoDB appends the PK to every secondary index) and require care with insert locality, but for a lean pool table with no extra secondary indexes they halve row locks per reservation.
- **Per-transaction `READ COMMITTED` vs. global isolation change or staying on `REPEATABLE READ`?** Staying on `REPEATABLE READ` deadlocks empty-pool replenishment on supremum locks, while a global switch risks subtle behavioral changes across legacy code; adding small framework support for per-transaction `READ COMMITTED` isolates the change cleanly.

### Common Mistakes & Anti-Patterns

- Leaving a default ORM auto-increment `id` primary key on a high-contention InnoDB queue/pool table without checking whether `WHERE` filters lock both secondary and clustered indexes.
- Testing `SKIP LOCKED` only on pre-populated tables and missing the empty-table `supremum` gap lock until a real flash sale drains the pool.

### Knowledge Connections

- **[confirms] philosophy-design** (define-errors-out-of-existence): Standardizing reserve/claim table lock order and eliminating empty-table gap locks define entire classes of deadlocks out of existence instead of relying on retry loops.
- **[confirms] pragmatic-programmer** (concurrency): Reinforces canonical lock acquisition order as the foundational prevention against circular-wait deadlocks in concurrent systems.

---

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

---

## Diagrams & Visual Models

### Figure 1 (Hero Visual + Bounded Pool Architecture) — Bounded 1,000-Row Unit Pool with SKIP LOCKED, Composite PK & Serialized Replenishment

- **What it shows:** The hero visual depicts a database cylinder connected to discrete unit slots where four locked rows are skipped while adjacent unlocked slots remain immediately available; the schematic extends this into Shopify's full MySQL 8 flow (bounded 1,000-row pool, composite PK, READ COMMITTED, canonical lock order, and single-replenisher inline refill).
- **How to read:** Read top to bottom: concurrent checkouts query `reservation_units` under `READ COMMITTED` via `SKIP LOCKED`, skipping locked unit slots `[L]` and grabbing free slots `[ ]` with 1 clustered-PK lock per row, deleting them before inserting into `reserved_quantities`. If a flash sale empties all 1,000 slots, one locked replenisher refills from `inventory_ledger` while peers wait without a thundering herd.
- **Key insight:** Decomposing one hot SKU counter into up to 1,000 individually lockable rows eliminates row contention while keeping reserve and claim inside one ACID database.

```text
  +--------------------+    SELECT ... LIMIT N FOR UPDATE SKIP LOCKED
  | Concurrent Buyers  |    (READ COMMITTED + UNION ALL for multi-item carts)
  +---------+----------+    PK: (shop_id, inventory_item_id, inventory_group_id, id)
            |
            v   [1 clustered-index lock/row; skips locked rows immediately]
  +---------+--------------------------------------------------------------+
  | MySQL: reservation_units  (Bounded Pool <= 1,000 rows / item-location) |
  |   [ ]  [L]  [L]  [L]  [L]  [ ]  [ ]  ... up to 1,000 unit slots        |
  |    ^    ^----skipped----^   ^--claimed without waiting                 |
  +----+------------------------------------+------------------------------+
       | (1) ALWAYS DELETE units first      ^ (Pool empty in flash sale?)
       v                                    | Single-replenisher LOCK
  +----+-------------------------------+    | refills <=1,000 rows from:
  | (2) INSERT into reserved_quantities|  +--------------------------------+
  |     (Claim: DELETE + deduct ledger)|<-| MySQL: inventory_ledger (ACID) |
  +------------------------------------+  +--------------------------------+
```

### Figure 2 (Architecture Schematic — Connection Visibility & Shadow Cutover) — ProxySQL `conn_tag` Hold-Time Attribution & Zero-Migration Shadow Cutover Flow

- **What it shows:** Left/top shows how application-layer `/* conn_tag:<process> */` SQL comments flow through ProxySQL to expose total connection hold time per checkout caller (revealing non-reservation bottlenecks); bottom shows the staged dual-write shadow cutover from Redis to MySQL with an instant kill switch.
- **How to read:** Follow each checkout process tagging its SQL statements into ProxySQL, where hold duration is aggregated by caller (guiding the -50% reads / -33% primary tx cleanup) alongside MySQL CPU and `innodb_thread_concurrency`. Below, trace the cutover from Shadow Dual-Write (Redis = truth) to MySQL = truth with active kill switch across pods.
- **Key insight:** Per-caller connection hold-time attribution turns opaque pool exhaustion into an actionable leaderboard, unlocking <50% writer CPU and <16% reader CPU during flash sales.

```text
  [Checkout Flows: Cart | Payments | Orders | Reservations]
         |  Attach SQL comment: /* conn_tag:<business_process> */
         v
  +----------------------------------------------------------------+
  | ProxySQL Layer: Parse conn_tag -> Sum Connection Hold Time     |
  |  * Exposed adjacent checkout callers draining shared pool      |
  |  * Cleanup: -50% primary reads, -33% primary transactions      |
  +------------------------------+---------------------------------+
                                 |  (+ raised legacy InnoDB thread concurrency)
                                 v
  +----------------------------------------------------------------+
  | MySQL Primary & Replicas  (Flash sales: Writer <50%, Reader <16%)|
  +----------------------------------------------------------------+

  ZERO-MIGRATION CUTOVER (Pod by Pod: Low-Traffic -> Top Merchants)
  Phase 1 Shadow Mode : Dual-Write [Redis + MySQL] | Truth = Redis
  Phase 2 Primary Flip: Dual-Write [MySQL + Redis] | Truth = MySQL
                        └─> Instant Kill Switch back to Redis anytime
```

## Inventory Reservation Architectures Compared: Redis vs. Naive MySQL vs. Shopify Bounded SKIP LOCKED

| Dimension | Legacy Redis (DECR/INCR) | Naive MySQL (1 Qty Row or Unbounded Units) | Shopify MySQL 8 Bounded SKIP LOCKED |
| --- | --- | --- | --- |
| Atomicity with Inventory Ledger | None: Claim spans MySQL + Redis -> oversell or undersell on partial failure | ACID possible, but collapses under lock contention or table bloat | Full ACID transaction across reserve, claim, and inventory ledger |
| Concurrency & Lock Behavior | Fast single-key DECR/INCR concurrency | 1 qty row serializes checkouts; auto-inc PK takes 2 locks/row; REPEATABLE READ takes supremum gap locks | SKIP LOCKED skips locked rows; composite PK = 1 lock/row; READ COMMITTED removes gap locks; canonical lock order stops deadlocks |
| Scale & Multi-Location Support | No multi-location awareness; separate cluster to operate | 50,000 units x 10 locations = 500,000 rows -> slow scans | Multi-location native; pool capped at 1,000 rows/item-location + single-lock inline replenishment |
| Dominant Production Risk | Split-brain oversell/undersell & extra cluster ops | Row lock queues, deadlocks, and unbounded table scans | Shared DB connection pool exhaustion (solved via ProxySQL conn_tag attribution + checkout cleanup + InnoDB concurrency tuning) |

## Impact on Foundational Books (2026 Evidence)

- **[CONFIRMS] arch-hard-parts#data-ownership-distributed-transactions** (2026-05-12): Confirms SAHP Ch. 9 with 2026 Black Friday production evidence ($5.1M/min): separating short-lived inventory reservations (Redis) from the inventory ledger (MySQL) created unavoidable non-atomic claim windows causing overselling or underselling, which disappeared once both were unified inside one ACID database.
- **[UPDATES] arch-hard-parts#pulling-apart-operational-data** (2026-05-12): Updates the operational data decomposition calculus: workloads historically split into specialized datastores like Redis to escape relational row contention can now be consolidated back into MySQL 8 via bounded `SKIP LOCKED` unit pools, composite clustered PKs, and `READ COMMITTED`—shifting the trade-off from data consistency to shared connection-pool hygiene.
- **[CONFIRMS] fundamentos-arq#architecture-decisions** (2026-05-12): Confirms that architectural decisions and 'rule of thumb' configurations (such as avoiding MySQL for high-throughput mutual exclusion or keeping conservative legacy `innodb_thread_concurrency` caps) decay over five-year horizons and must be re-validated against modern engine capabilities and current traffic.
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-05-12): Confirms Ousterhout's measure-before-optimizing rule in production distributed systems: weeks of optimizing reservation SQL and InnoDB locks missed the true throughput ceiling until ProxySQL `conn_tag` hold-time attribution revealed adjacent checkout transactions draining the shared connection pool.
