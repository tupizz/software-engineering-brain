# SAHP Chapter 9: Data Ownership and Distributed Transactions

- **Book:** Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edition:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Pages:** pp. 249–282 (PDF 267–300)
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts/ch09-data-ownership-and-distributed-transactions
- **Ledger Coverage:** 35 extracted, 12 merged, 0 skipped (47/47 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Write operations—never read volume—define table ownership. Resolve Single Ownership first, handle Common Ownership (like Audit) via a dedicated owning service plus persistent async queues, and resolve Joint Ownership by explicitly trading off Table Split, Data Domain, Delegate (favoring Primary Domain Priority), or Service Consolidation. Because distributed transactions break all four ACID properties, embrace BASE and choose deliberately among Background Synchronization (legacy heterogeneous systems only), Orchestrated Request-Based (dedicated orchestrator for in-request consistency), and Event-Based (async pub/sub durable subscribers or Kafka streams + DLQ).

## §9.1–9.3 · Assigning Data Ownership: Single and Common Ownership Scenarios (pp. 249–253)

> **Plain idea:** Breaking a monolithic database into separate schemas solves only half the puzzle—every table must be explicitly assigned to an owning service. The foundational rule of thumb is simple: the service that performs WRITE operations owns the table, regardless of how many other services need to read it. Start by resolving Single Ownership (one writer -> owns the table) to clear the board, then handle Common Ownership (most/all services write, like an Audit table) by creating a dedicated owning service fed via asynchronous persistent queues.

Opening Sysops Squad Saga (Friday, December 10, 09:12): Sydney and Addison hit a classic deadlock over the expert_profile table. Ticket Assignment reads it constantly for expert location and skills, while User Maintenance writes to it. Sydney initially placed expert_profile in Ticket Assignment's bounded context and suggested that User Maintenance could simply connect to a second database to perform updates ('All it would need to do is connect to a different database. What's the big deal about that?', p. 249). Addison reminds Sydney of Dana's vital architectural rule (p. 250): multiple services may connect to a single shared database schema, but a single service must NOT connect to multiple separate databases or schemas ('Dana said that was a no-go'). Because Ticket Assignment already connects to the ticketing schema, giving it direct access to expert_profile violates schema isolation.

Write-Based Ownership Rule (pp. 250–251, Figure 9-1): Using Wishlist Service, Catalog Service, and Inventory Service writing to Audit, Wishlist, and Product tables, the authors classify every table into three scenarios based strictly on who WRITES to it: Single Ownership (1 writer), Common Ownership (most/all services write), and Joint Ownership (a few services within the same domain write).

Single Ownership (pp. 251–252, Figure 9-2): Exactly one service writes to the table (Wishlist Service -> Wishlist table). That service becomes the sole owner and encloses the table inside its tight bounded context. Always resolve single ownership FIRST to reduce visual and cognitive noise.

Common Ownership (pp. 252–253, Figure 9-3): Most or all services write to the same table (every service writes user actions to Audit; in large enterprises, hundreds or thousands of services). Putting Audit into a shared database reintroduces every Chapter 6 failure mode (change control, connection starvation, scalability, fault tolerance). Instead, create a dedicated single owner—a new Audit Service—that exclusively reads and writes Audit. Callers send records using disk-backed persistent queues (asynchronous fire-and-forget) when no confirmation is needed, guaranteeing delivery even if the service or broker fails. When callers DO need a response (such as a confirmation number or database key), use REST, gRPC, or pseudosynchronous request-reply messaging. Read-only access across contexts is deferred to Chapter 10.

### Principle: Write Operations Define Table Ownership
- **Rule:** Assign every table to the service that performs WRITE operations on it—resolve single-writer tables first, and give enterprise-wide common tables (like Audit) a dedicated owning service fronted by a persistent queue.
- **Rationale:** Anchoring ownership on writes prevents read-heavy consumers from leaking schema coupling, eliminates shared-database connection exhaustion, and enforces one schema per service.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Opening Sysops Squad saga (pp. 249–250): Dana states multiple services may connect to one schema, NOT one service to multiple schemas; writes define ownership.
- Classifies Figure 9-1 into Single Ownership (Figure 9-2, solve first), Common Ownership (Figure 9-3, dedicated Audit Service + persistent queue or REST/gRPC/request-reply), and Joint Ownership (pp. 250–253).

**What we infer:**
- Treating read-heavy consumers as table 'owners' is one of the fastest ways to leak cross-domain write logic and resurrect a distributed monolith.

*The write-ownership matrix below synthesizes SAHP Figures 9-1 through 9-3 directly from pp. 251–253.*

### Worked Example (Created): Classifying Figure 9-1 Writers Before Designing Boundaries
- **Scenario:** Three services (Wishlist, Catalog, Inventory) write to three tables (Audit, Wishlist, Product).
- **Implementation:** Map INSERT/UPDATE/DELETE operations per table, enclose single-writer tables immediately, and introduce a dedicated Audit Service behind a disk-persisted queue for common writes.

```text
Write-Ownership Matrix (SAHP Figure 9-1 -> Figures 9-2 & 9-3):
  Table      | Writers                           | Classification   | Resolution
  -----------+-----------------------------------+------------------+-------------------------------------
  Wishlist   | Wishlist Service (1 writer)       | Single Ownership | Assign to Wishlist Service (Fig 9-2)
  Audit      | Wishlist, Catalog, Inventory (all)| Common Ownership | Dedicated Audit Service + Persistent
             |                                   |                  | Queue fire-and-forget (Fig 9-3)
  Product    | Catalog + Inventory (2 writers)   | Joint Ownership  | Evaluate 4 techniques in §9.4
```

- **Outcome:** Two of three tables are cleanly resolved in minutes, isolating the genuinely hard joint-ownership trade-off to Product.

### How to Apply
1. Build a table-by-service WRITE matrix (ignoring read-only SELECT queries initially).
2. Immediately assign every single-writer table into that service's bounded context.
3. For tables written by most/all services (Audit, Logging, Metrics), introduce a dedicated owning service fronted by a persistent asynchronous queue (or sync REST/gRPC only if a key/ack is mandatory).
4. Enforce the one-schema-per-service connection rule so services never bridge multiple separate database schemas.
- **Where to use:** Step 2 of database decomposition immediately after separating tables into logical data domains (Chapter 6).
- **When NOT to use:** Do not add an asynchronous queue in front of a dedicated owner when the caller strictly requires a synchronous database-generated ID or immediate confirmation.
- **Verification:** Does every table have an unambiguous classification (Single, Common, or Joint) derived from INSERT/UPDATE/DELETE statements rather than SELECT counts?

### Trade-Offs & Common Mistakes
- **Persistent Async Queue vs. Synchronous REST/gRPC for Common Ownership?** Persistent async fire-and-forget queues preserve caller responsiveness, availability, and guaranteed delivery across broker/service outages, whereas REST/gRPC/request-reply provides immediate confirmation/IDs at the cost of latency and availability coupling.
- [Anti-pattern] Assigning table ownership to the highest-volume READER instead of the WRITER (like giving expert_profile to Ticket Assignment).
- [Anti-pattern] Leaving an Audit table in a shared database accessed directly by dozens or hundreds of services.
- [Anti-pattern] Allowing a single microservice to open connections to multiple separate database schemas.

### Links
- [extends] **arch-hard-parts/ch06-pulling-apart-operational-data**: Continues directly from Chapter 6's five-step database decomposition by assigning each split table to a concrete owning service.
- [connects] **arch-hard-parts/ch10-distributed-data-access**: Once write ownership is fixed here, Chapter 10 solves how non-owning services safely read tables outside their bounded context.

- **Search terms:** assigning data ownership write operations single ownership common ownership dedicated audit service persistent queue fire-and-forget expert_profile Dana Sydney Addison

---

## §9.4–9.6 · Resolving Joint Ownership: Table Split, Data Domain, Delegate & Consolidation (pp. 253–263)

> **Plain idea:** When two services inside the same domain both write to the same table (Catalog and Inventory writing to Product), there is no 'best practice'—only four structured trade-off techniques: (1) Table Split (break columns apart, gain tight bounded contexts, lose ACID and face CAP sync); (2) Data Domain (share a schema, keep performance & consistency, lose tight change control); (3) Delegate (one service owns the table, the other calls it, preserving schema control at the cost of coupling); and (4) Service Consolidation (merge both services, keep ACID and speed, sacrifice fine-grained scaling and fault isolation).

Using Figure 9-4 (Catalog Service performs product CRUD while Inventory Service updates inv_cnt on the Product table), Ford, Richards, Sadalage, and Dehghani dissect all four joint-ownership resolution techniques and their complete trade-off tables.

Technique 1 — Table Split (pp. 254–256, Example 9-1, Figure 9-5, Table 9-1): Originating in Refactoring Databases, create a new Inventory table (product_id, inv_cnt), copy existing rows from Product, COMMIT, and ALTER TABLE Product DROP COLUMN inv_cnt. Catalog owns Product; Inventory owns Inventory. However, adding or removing a product now requires Catalog to synchronize Inventory—forcing an explicit CAP theorem choice between Consistency (fail product creation if Inventory is down, synchronous call) and Availability (always allow product creation, async fire-and-forget, accept temporary drift). Table 9-1: 2 advantages vs. 5 disadvantages.

Technique 2 — Data Domain (pp. 256–258, Figure 9-6, Table 9-2): Place Product in a shared schema box outside both services, forming a broader bounded context. Services stay completely independent at runtime (high performance, scalability, ACID consistency, zero interservice dependency). Author tip (p. 257): whenever you pick Data Domain, re-evaluate why the two services are separate at all—valid reasons include differing scalability, fault tolerance, throughput, or isolating code volatility (Chapter 7). Trade-offs (Table 9-2): schema changes impact multiple services, enlarge testing scope and deployment risk, and demand explicit write-ownership governance.

Technique 3 — Delegate (pp. 258–261, Figures 9-7 & 9-8, Table 9-3): Assign one service as sole owner (the delegate) and have the other send write requests to it (sync for consistency, async for speed with no write guarantee). Primary Domain Priority (Figure 9-7, RECOMMENDED): Catalog owns Product (most CRUD) and Inventory delegates updates—pair with a replicated or distributed cache for reads. Operational Characteristics Priority (Figure 9-8): Inventory owns Product for fast volatile stock updates while Catalog delegates static CRUD—flawed because it misaligns domain responsibility. Best for writes not requiring atomic transactions that tolerate eventual consistency.

Technique 4 — Service Consolidation (pp. 261–262, Figure 9-9, Table 9-4) & Summary (pp. 262–263, Figure 9-10): Combine Catalog and Inventory into one coarse-grained Catalog Service owning Product—restoring atomic ACID transactions and speed at the cost of coarse-grained scalability, lower fault tolerance, higher deployment risk, and wider testing scope. Figure 9-10 combines Single (Wishlist), Common (Audit + persistent queue), and Joint via Delegate (Catalog owns Product), after which the architect MUST validate boundaries against business workflows and transactions.

### Principle: Match Joint-Ownership Resolution to CAP, ACID, and Operational Drivers
- **Rule:** Evaluate Table Split, Data Domain, Delegate (preferring Primary Domain Priority + caching), and Service Consolidation explicitly via Tables 9-1 to 9-4 instead of defaulting to one ideological pattern.
- **Rationale:** Every joint-ownership resolution trades bounded-context isolation, ACID consistency, runtime coupling, and independent scaling against one another—making the trade-off explicit avoids silent architectural regressions.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Provides verbatim Example 9-1 SQL DDL splitting inv_cnt out of Product (p. 255) and analyzes CAP theorem Consistency vs. Availability on Table Split (pp. 255–256, Table 9-1).
- Adds Chapter 7 tip on Data Domain (re-evaluate why separate services are needed: scalability, fault tolerance, throughput, volatility, p. 257, Table 9-2).
- Recommends Primary Domain Priority + caching (Fig. 9-7) over Operational Characteristics Priority (Fig. 9-8) in Delegate (pp. 258–261, Table 9-3) and covers Service Consolidation (Fig. 9-9, Table 9-4) plus Figure 9-10 summary.

**What we infer:**
- Teams often jump straight to Table Split out of microservices dogma, overlooking that Data Domain or Service Consolidation can be dramatically cheaper when ACID consistency outweighs deployment independence.

*The DDL block reproduces Example 9-1 verbatim from p. 255 (PDF p. 273) alongside a four-way comparison matrix of Tables 9-1 through 9-4.*

### Worked Example (Created): Example 9-1: Exact SQL DDL for Table Split & Four-Way Joint Ownership Comparison
- **Scenario:** Splitting inv_cnt out of the Product table into a separate Inventory table (p. 255) and comparing all four resolution paths.
- **Implementation:** Execute the 4-step DDL split (CREATE, INSERT-SELECT, COMMIT, ALTER DROP) when choosing Table Split, or pick Data Domain / Delegate / Consolidation according to the trade-off matrix below.

```text
-- Example 9-1 (SAHP p. 255, PDF p. 273): DDL for splitting Product table
CREATE TABLE Inventory
(
  product_id VARCHAR(10),
  inv_cnt    INT
);

INSERT INTO Inventory VALUES (product_id, inv_cnt)
  AS SELECT product_id, inv_cnt FROM Product;

COMMIT;

ALTER TABLE Product DROP COLUMN inv_cnt;

-- Joint Ownership Decision Matrix (SAHP Tables 9-1 to 9-4):
  Technique             | Best When                                     | Biggest Cost
  ----------------------+-----------------------------------------------+-----------------------------------
  Table Split (T9-1)    | Distinct subsets of columns; tight BC needed  | No ACID, CAP C-vs-A sync, DDL work
  Data Domain (T9-2)    | High perf/ACID + different scaling/volatility | Broader BC, schema change risk
  Delegate (T9-3)       | Single schema control + async writes OK       | Service coupling, nonowner latency
  Consolidation (T9-4)  | Atomic tx + similar operational profiles      | Coarse scaling, wider blast radius
```

- **Outcome:** Turns an abstract schema ownership debate into concrete DDL and four auditable trade-off matrices.

### How to Apply
1. Inspect column-level write patterns: if two services write completely disjoint columns (like static metadata vs. inv_cnt), evaluate Table Split first.
2. If tables cannot be split cleanly, compare Data Domain (preserving performance/consistency while checking Chapter 7 reasons to keep services separate) vs. Delegate (Primary Domain Priority + cache).
3. If both services share the same scalability, fault-tolerance, and volatility profile AND need ACID atomicity, evaluate Service Consolidation.
4. Document the chosen trade-off table rows explicitly in an ADR before refactoring SQL or service APIs.
- **Where to use:** Whenever two or more services within the same domain issue INSERT/UPDATE/DELETE against the same relational or document table.
- **When NOT to use:** Avoid Operational Characteristics Priority delegation unless domain-responsibility misalignment has been explicitly accepted; avoid Table Split when strong ACID atomicity across columns is non-negotiable.
- **Verification:** If you selected Data Domain, did you explicitly verify a Chapter 7 architectural driver (scalability, fault tolerance, throughput, or volatility) justifying two separate services?

### Trade-Offs & Common Mistakes
- **Table Split vs. Data Domain vs. Delegate vs. Service Consolidation?** Table Split & Delegate preserve tight single-owner bounded contexts but sacrifice ACID and introduce sync/coupling costs; Data Domain & Service Consolidation preserve ACID and runtime performance but widen change scope, testing, and deployment blast radius (see full uncompressed Tables 9-1 to 9-4).
- [Anti-pattern] Choosing Operational Characteristics Priority delegation blindly and turning Inventory Service into the owner of static catalog product CRUD.
- [Anti-pattern] Using Data Domain without explicit table/column write-governance rules.
- [Anti-pattern] Splitting tables without deciding up front whether network partitions fail-closed (Consistency) or allow drift (Availability).

### Links
- [applies] **arch-hard-parts/ch07-service-granularity**: Applies Chapter 7's granularity integrators and disintegrators when evaluating Service Consolidation or validating whether a Data Domain justifies separate services.
- [extends] **fundamentos-arq/ch09-foundations**: Deepens FSA2's bounded-context and data-coupling principles with concrete SQL refactoring and CAP trade-off matrices.

- **Search terms:** joint ownership table split DDL Example 9-1 CAP theorem data domain shared schema delegate primary domain priority operational characteristics priority service consolidation Tables 9-1 9-2 9-3 9-4

---

## §9.7–9.8 · Distributed Transactions (ACID vs. BASE) and Three Eventual Consistency Patterns (pp. 263–279)

> **Plain idea:** ACID transactions work inside a single service, but the moment one atomic business request spans separately deployed services (Customer Profile, Support Contract, Billing Payment), all four ACID guarantees break. Distributed architectures instead operate on BASE (Basic Availability, Soft State, Eventual Consistency) and achieve cross-service consistency through three distinct patterns—Background Synchronization (nightly batch), Orchestrated Request-Based (sync/parallel coordinator), and Event-Based (async pub/sub or event stream)—each trading responsiveness, consistency speed, bounded-context integrity, and error-handling complexity.

ACID vs. Distributed Transactions (pp. 263–267, Figures 9-11 & 9-12): The authors first define all four standalone ACID properties (p. 264): (1) Atomicity — all updates in a transaction commit or roll back together as a single unit of work (e.g., if inserting Customer Profile and Wallet credit card succeeds but Security fails, both earlier inserts roll back); (2) Consistency — during a transaction the database is never left in an inconsistent state and never violates integrity constraints (such as foreign-key constraints or inserting a detail item before its summary order); (3) Isolation — protects uncommitted transaction data from being visible to other transactions outside the transaction scope until the entire transaction commits; and (4) Durability — once a successful commit response occurs, all data updates are guaranteed permanent regardless of further system failures. Inside a single Customer Service (Figure 9-11), a Billing insert error rolls back Profile and Contract inserts automatically. Once split across three separately deployed services (Figure 9-12), EVERY ACID property fails at the business-request level: Atomicity is bound only to each service; Consistency fails when Billing errors after Profile & Contract committed (and cross-service FKs cannot be enforced); Isolation fails because Profile's insert is visible mid-transaction; Durability holds only per service, not for the entire business request.

BASE Model (pp. 267–268, Figures 9-13 & 9-14): Just as in chemistry an acid substance and a base substance are exact opposites, atomic ACID transactions and distributed BASE transactions are exact opposites (p. 267). Distributed transactions rely on BASE: Basic Availability (all services or systems in the distributed transaction are expected to be available to participate—and while asynchronous communication can decouple services to address availability issues, it carries the trade-off of increasing how long it takes data to become consistent for the atomic business transaction), Soft State (state is in-progress or even unknown while parallel or asynchronous updates propagate), and Eventual Consistency (given enough time, all data sources eventually converge). Illustrated by Customer 123 unsubscribing: Profile deletes 123 and replies 'Done', leaving 123 temporarily out of sync in Contract and Billing.

Pattern 1 — Background Synchronization (pp. 269–272, Figures 9-15 & 9-16, Table 9-5): An external batch/periodic service checks data sources and synchronizes them. To know what data changed, the background process relies on one of three change-detection mechanisms (p. 269): (1) an event stream, (2) a database trigger, or (3) reading data from source tables and computing primary-vs.-secondary table deltas to align target tables with source data. In Figure 9-15, the customer unsubscribes at 11:23:00, gets 'Done' at 11:23:01, and a nightly batch runs at 23:00:00 (detecting the deletion via event streaming or primary-vs.-secondary table deltas). Fatal flaws in microservices (Figure 9-16): the batch process needs direct write access to ALL tables, shattering bounded contexts, coupling schemas, and duplicating domain rules (e.g., 3-month retention via a remove_date column instead of DELETE now lives in Contract, Billing, AND the batch job!). Valid ONLY for closed (self-contained) heterogeneous systems that cannot talk directly (such as contractor ordering synced to separate invoicing).

Pattern 2 — Orchestrated Request-Based (pp. 272–277, Figures 9-17 to 9-19, Table 9-6): Synchronizes all data sources DURING the business request via an orchestrator holding workflow, participant, multicasting, error, and contract logic. Overloading a primary service like Customer Profile (Figure 9-17) creates tight coupling; authors prefer a dedicated Unsubscribe Orchestrator (Figure 9-18: 11:23:00 Profile -> 11:23:01 ack -> parallel Contract & Billing -> 11:23:02 Done). Crucially, the orchestrator deletes from Customer Profile synchronously BEFORE calling Support Contract and Billing Payment in parallel for consistency and error-handling reasons over responsiveness (p. 275): if the customer cannot be deleted from Customer Profile (for example, because of an outstanding billing charge), no compensating rollback is needed in Support Contract or Billing Payment. Even so, downstream failure handling remains treacherous (Figure 9-19): if Billing fails after Profile & Contract succeeded, compensating transactions (re-inserting 123) can THEMSELVES fail, requiring human intervention (expanded in Chapter 12 Sagas).

Pattern 3 — Event-Based (pp. 277–279, Figure 9-20, Table 9-7): Most popular and reliable pattern for microservices and EDA. At 11:23:00 Profile deletes 123, replies 'Done' at 11:23:01, and publishes '123 Deleted' (event or command) to a pub/sub topic or event stream consumed in parallel by Contract and Billing. Topic brokers (ActiveMQ, RabbitMQ, AmazonMQ) MUST configure durable subscribers so messages survive outages; event streams (Apache Kafka) retain messages on disk. For processing errors, brokers retry N times then send messages to a Dead Letter Queue (DLQ) for automated repair or manual human processing.

### Principle: Design Distributed Writes Explicitly for BASE and Durable Error Recovery
- **Rule:** Never expect cross-service ACID; ban Background Synchronization from microservices, use dedicated Orchestrated Request-Based only when callers must wait for completion, and default to Event-Based with durable subscribers/retention and monitored DLQs.
- **Rationale:** Explicitly designing soft-state windows, durable delivery, and Dead Letter Queues prevents silent data divergence while preserving service autonomy and fast response times.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Breaks down why each ACID letter fails across separately deployed services (pp. 264–267, Figs. 9-11 & 9-12) and defines BASE (pp. 267–268).
- Compares Background Sync (remove_date 3-month retention duplication, Figs. 9-15/9-16, Table 9-5), Orchestrated Request-Based (primary vs. dedicated orchestrator + compensating tx failure, Figs. 9-17..9-19, Table 9-6), and Event-Based (durable subscribers in ActiveMQ/RabbitMQ/AmazonMQ, Kafka retention, DLQ, Fig. 9-20, Table 9-7).
- Explicitly defines Atomicity, Consistency, Isolation, and Durability (p. 264); draws the chemistry acid-vs.-base analogy and Basic Availability async/consistency-lag trade-off (p. 267); lists the 3 Background Sync change-detection mechanisms (event stream, DB trigger, source-table read / primary-vs.-secondary deltas, p. 269); and explains why Unsubscribe Orchestrator calls Customer Profile synchronously first (avoiding Support Contract/Billing rollbacks if an outstanding billing charge blocks deletion, p. 275).

**What we infer:**
- Deploying Event-Based eventual consistency without durable subscribers or DLQ alerting silently converts transient consumer bugs into permanent cross-service data drift.

*The timeline table below reproduces the exact 11:23:00 / 11:23:01 / 11:23:02 / 23:00:00 timestamps and broker mechanics from SAHP pp. 270–279.*

### Worked Example (Created): Customer 123 Unsubscribe Timeline & Pattern Comparison
- **Scenario:** Comparing exact completion times, consistency windows, and failure modes across all three eventual consistency patterns.
- **Implementation:** Compare client-perceived latency, bounded-context impact, and error-recovery path across Tables 9-5, 9-6, and 9-7 before choosing a consistency mechanism.

```text
Customer 123 Unsubscribes at 11:23:00 (SAHP Figures 9-15 to 9-20):
  Pattern                 | Client Ack | Consistent At | Bounded Contexts | Primary Failure Risk
  ------------------------+------------+---------------+------------------+-------------------------------------
  Background Sync (T9-5)  | 11:23:01   | 23:00:00+     | BROKEN (Fig 9-16)| Schema coupling + duplicated remove_date
  Orchestrated (T9-6)     | 11:23:02   | 11:23:02      | Preserved        | Billing fails -> compensating tx can fail
  Event-Based (T9-7)      | 11:23:01   | ~11:23:01–02  | Preserved        | Consumer error -> retries -> DLQ -> human

Operational Requirements for Event-Based Pattern (pp. 278–279):
  - Topic brokers (ActiveMQ / RabbitMQ / AmazonMQ): MUST enable durable subscribers
  - Event streams (Apache Kafka): persist events on disk for configurable retention window
  - Processing failure path: broker retries N times -> Dead Letter Queue (DLQ) -> auto-repair -> human ops
```

- **Outcome:** Clarifies why Event-Based is the default choice for microservices while Orchestrated Request-Based fits workflows requiring synchronous completion before replying.

### How to Apply
1. Confirm whether the business workflow truly requires ACID atomicity—if yes, consider Service Consolidation (§9.4) before paying distributed-transaction complexity.
2. If eventual consistency is acceptable, default to Event-Based (pub/sub with durable subscribers or Kafka event streams) when callers do not need downstream confirmation before receiving a response.
3. Use a dedicated Orchestrated Request-Based service (never overload a primary domain service) when the caller must wait until all participating services finish.
4. Design the failure path up front: idempotent handlers, retry policies, Dead Letter Queues with alerting, or compensating transactions with human escalation runbooks.
- **Where to use:** Any multi-service write workflow where separate bounded contexts must converge on a shared business state change.
- **When NOT to use:** Avoid Background Synchronization in microservices architectures with tight bounded contexts—restrict it to closed heterogeneous legacy systems.
- **Verification:** For every Event-Based consumer, are durable subscriptions/retention AND a monitored Dead Letter Queue (DLQ) explicitly configured and tested?

### Trade-Offs & Common Mistakes
- **Orchestrated Request-Based vs. Event-Based Eventual Consistency?** Orchestrated Request-Based ensures data is consistent before returning to the user (atomic business request) but adds latency hops and fragile compensating rollbacks; Event-Based delivers fast user response and parallel consistency via durable topics/streams while shifting complexity into DLQ and asynchronous error recovery.
- [Anti-pattern] Using nightly Background Synchronization scripts to mutate tables inside microservice bounded contexts.
- [Anti-pattern] Overloading a core domain service (like Customer Profile) to double as a multi-service synchronous orchestrator.
- [Anti-pattern] Assuming compensating transactions cannot fail or deploying pub/sub without durable subscribers and DLQ alerting.

### Links
- [connects] **arch-hard-parts/ch12-transactional-sagas**: Directly foreshadows Chapter 12's eight Transactional Saga patterns, which formalize orchestration vs. choreography and compensating transactions.
- [applies] **fundamentos-arq/ch14-event-driven-architecture**: Connects event-based eventual consistency and DLQ error handling with FSA2's event-driven architecture topology and broker reliability.

- **Search terms:** distributed transactions ACID atomicity consistency isolation durability BASE basic availability soft state eventual consistency background synchronization remove_date orchestrated request-based compensating transaction event-based durable subscriber ActiveMQ RabbitMQ AmazonMQ Kafka dead letter queue DLQ Tables 9-5 9-6 9-7

---

## §9.9 · Sysops Squad Saga: Applying Ownership Rules in ADR-09 and ADR-10 (pp. 279–282)

> **Plain idea:** Breaking data apart requires joint collaboration between application architects and the database team—not siloed turf wars. In the closing Sysops Squad saga, Addison and Sydney codify two landmark ADRs: ADR-09 establishes the global write-ownership rule (assigning expert_profile solely to User Maintenance Service despite heavy reads from Ticket Assignment), and ADR-10 resolves joint ownership of the Survey table via delegation by piggybacking completion data onto the async event that Ticket Completion ALREADY sends to Survey Service.

Closing Sysops Squad Saga (Tuesday, January 18, 09:14, pp. 279–282): After consulting Dana from the database team, Sydney recognizes that treating developers and DBAs as two adversarial teams caused years of architectural friction. Together, Addison and Sydney apply Chapter 9's principles to two real Sysops Squad tables.

Single Ownership — ADR-09 ('Single Table Ownership for Bounded Contexts', p. 280, PDF p. 298): Context—forming bounded contexts requires assigning every table to an owning service or group. Decision—whenever only one service writes to a table, that service owns it, and services needing read-only access in another bounded context cannot directly query that database/schema (User Maintenance Service owns expert_profile). Consequences—read-only access across bounded contexts may incur performance and fault-tolerance trade-offs depending on the Chapter 10 access pattern chosen.

Joint Ownership — ADR-10 ('Survey Service Owns the Survey Table', pp. 280–282, PDF pp. 298–300, Figure 9-21): Both Ticket Completion Service (writes completion timestamp & expert) and Survey Service (writes survey-sent timestamp & survey results) write to Survey. Table splitting does not fit Survey's structure; shared data domain fails because Ticket Completion already connects to the ticketing data domain schema (one-schema-per-service rule), and pulling Survey tables into ticketing would regress toward a monolithic database. Decision (Delegation via existing async event): Survey Service becomes sole owner; Ticket Completion enriches the async notification event it ALREADY sends to Survey Service with [ticket_info] (Figure 9-21). Consequences: Ticket Completion must send required fields in the trigger payload, and survey record creation becomes an async activity owned by Survey Service rather than synchronous inside ticket completion.

### Principle: Piggyback Joint-Write Delegation Onto Existing Async Domain Events
- **Rule:** Before expanding a shared schema or adding new synchronous RPCs for joint writes, check whether an existing asynchronous workflow message can carry the write payload to the single table owner.
- **Rationale:** Piggybacking onto an existing workflow event eliminates cross-schema database coupling and prevents slow drift back into a monolithic schema without introducing an extra network hop.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Provides complete Context, Decision, and Consequences for ADR-09 (p. 280, PDF p. 298) and ADR-10 (pp. 281–282, PDF pp. 299–300).
- Illustrates Survey Service delegation via [ticket_info] queue payload in Figure 9-21 and explicitly warns against folding Survey into the ticketing schema to avoid rebuilding a monolithic DB.

**What we infer:**
- Piggybacking write delegation onto existing domain events is the cleanest incarnation of the Delegate technique because it removes synchronous runtime write coupling.

*The ADR blueprint below reproduces the complete uncompressed Context, Decision, and Consequences of ADR-09 and ADR-10 from SAHP pp. 280–282.*

### Worked Example (Created): Complete Uncompressed ADR-09 & ADR-10 Records (Sysops Squad)
- **Scenario:** Assigning single ownership of expert_profile (ADR-09) and resolving joint ownership of Survey table (ADR-10).
- **Implementation:** Codify write-based single ownership globally in ADR-09, then resolve Survey joint ownership in ADR-10 by enriching Ticket Completion's existing async notification message with [ticket_info].

```text
=== ADR-09: Single Table Ownership for Bounded Contexts (p. 280, PDF p. 298) ===
Context:      When forming bounded contexts between services and data, tables must be
              assigned ownership to a particular service or group of services.
Decision:     When only one service writes to a table, that table is assigned ownership
              to that service. Read-only services in other bounded contexts cannot
              directly access the schema/database. (User Maintenance owns expert_profile.)
Consequences: Read-only access from other bounded contexts may incur performance and
              fault-tolerance trade-offs depending on the access pattern chosen (Ch. 10).

=== ADR-10: Survey Service Owns the Survey Table (pp. 281–282, PDF pp. 299–300) ===
Context:      Both Ticket Completion and Survey Service write to the Survey table (joint
              ownership). Table split is infeasible; shared data domain is blocked (Ticket
              Completion already connects to ticketing schema; folding Survey in risks a
              monolithic DB).
Decision:     Survey Service is the single owner of the Survey table. Ticket Completion
              passes [ticket_info] (completion timestamp + expert) inside the async
              notification event it ALREADY sends to trigger customer survey processing.
Consequences: (1) Ticket Completion must send required survey fields in its event payload;
              (2) Survey record creation is now a separate async activity handled by
                  Survey Service rather than synchronous inside ticket completion.
```

- **Outcome:** Locks in strict write ownership across Sysops Squad and cleanly sets up Chapter 10's read-access dilemma for Ticket Assignment.

### How to Apply
1. Establish a cross-functional architect + DBA working group before finalizing table-ownership ADRs.
2. Codify a standing Single Table Ownership ADR so read-heavy services never bypass write-ownership boundaries.
3. When resolving joint ownership, inspect existing workflow events between the two services before considering shared schemas or new RPC endpoints.
- **Where to use:** Real-world monolith-to-microservices data-boundary design and ADR governance reviews.
- **When NOT to use:** Do not piggyback onto an async workflow event if the downstream insert MUST succeed synchronously before the upstream action can be confirmed.
- **Verification:** Does your joint-ownership ADR explicitly document why adding tables to an existing shared schema was rejected to prevent gradual regression into a monolithic database?

### Trade-Offs & Common Mistakes
- **Enriching an Existing Async Event (ADR-10) vs. Expanding the Shared Ticketing Schema?** Expanding the ticketing schema keeps survey creation synchronous but steadily rebuilds a monolithic database; enriching the existing async event preserves tight bounded contexts and single ownership while making survey creation eventually consistent and adding payload fields to the event contract.
- [Anti-pattern] Repeatedly folding 'just one more table' into a shared data domain until the monolithic database is silently reconstructed.
- [Anti-pattern] Keeping application architects and DBAs in separate silos when defining table ownership.

### Links
- [connects] **arch-hard-parts/ch10-distributed-data-access**: Directly sets up Chapter 10, where Addison, Sydney, and Taylen must solve how Ticket Assignment reads expert_profile now that ADR-09 gave it to User Maintenance.
- [applies] **arch-hard-parts/ch01-no-best-practices**: Demonstrates Chapter 1's ADR discipline (Context, Decision, Consequences) in action across multi-team architectural trade-offs.

- **Search terms:** Sysops Squad ADR-09 Single Table Ownership Bounded Contexts ADR-10 Survey Service Owns Survey Table Ticket Completion ticket_info delegation Dana Sydney Addison

---

## All 21 Inspected Figures (Original Redraws)

### Figure 9-1 (p. 251, PDF 269) — Assigning Data Ownership After Splitting Data
- **What it shows:** Three services (Wishlist, Catalog, Inventory) write to three tables (Audit, Wishlist, Product), creating single, common, and joint ownership conflicts simultaneously.
- **How to read:** Follow dotted write arrows from each service box down to the tables it modifies: Wishlist writes Audit+Wishlist; Catalog writes Audit+Product; Inventory writes Audit+Product.
- **Key insight:** Data ownership is defined strictly by WRITE operations, not reads—mapping writers immediately classifies every table into Single, Common, or Joint ownership.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-1.svg

```text
Wishlist -> {Audit, Wishlist} | Catalog -> {Audit, Product} | Inventory -> {Audit, Product}
```

### Figure 9-2 (p. 252, PDF 270) — Single Ownership: Sole Writer Owns the Table
- **What it shows:** Before vs. After diagram placing the Wishlist table directly inside the Wishlist Service bounded context box because it is the sole writer.
- **How to read:** Compare the detached table on the left with the enclosed bounded-context cube on the right.
- **Key insight:** Always resolve single-ownership tables FIRST to simplify the dependency board before tackling common and joint ownership.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-2.svg

```text
Before: [Wishlist Svc] -> [Wishlist table]  ||  After: [Wishlist Svc -> Wishlist table (bounded context)]
```

### Figure 9-3 (p. 253, PDF 271) — Common Ownership: Dedicated Service Owner + Persistent Queue
- **What it shows:** Wishlist, Catalog, and Inventory send async fire-and-forget audit records through a disk-backed persistent queue to a dedicated Audit Service owning the Audit table.
- **How to read:** Trace all three top services feeding the persistent queue cylinder, which feeds the enclosed Audit Service bounded context.
- **Key insight:** A dedicated owner avoids shared-database contention; persistent queues guarantee delivery without blocking callers (use REST/gRPC/request-reply only if a key/ack is needed).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-3.svg

```text
[Wishlist, Catalog, Inventory] --async--> (Persistent Queue) --> [Audit Service -> Audit table]
```

### Figure 9-4 (p. 254, PDF 272) — Joint Ownership: Multiple Services Write to the Same Table
- **What it shows:** Isolates the Product table conflict where Catalog Service handles product CRUD and Inventory Service updates live inventory counts on the same table.
- **How to read:** Notice both Catalog Service and Inventory Service have amber dashed write arrows converging on Product table.
- **Key insight:** Joint ownership involves a small subset of services inside one domain—requiring deliberate selection among Table Split, Data Domain, Delegate, or Consolidation.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-4.svg

```text
[Catalog Service] --write--> [Product table] <--write-- [Inventory Service]
```

### Figure 9-5 (p. 255, PDF 273) — Table Split Technique: Break Shared Table Into Two
- **What it shows:** Splits Product into Product (owned by Catalog) and Inventory (owned by Inventory) per Example 9-1 DDL, linked by an interservice sync arrow on add/remove.
- **How to read:** See two green bounded contexts linked horizontally by an amber arrow representing create/remove synchronization subject to CAP (C vs A).
- **Key insight:** Table split restores tight bounded contexts and single ownership, but trades away ACID atomicity and forces a CAP trade-off between availability and consistency.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-5.svg

```text
[Catalog -> Product] ==sync add/remove (CAP: C vs A)==> [Inventory -> Inventory]
```

### Figure 9-6 (p. 257, PDF 275) — Data Domain Technique: Shared Schema Outside Each Service
- **What it shows:** Places the Product table inside its own separate shared-schema box accessed directly by both Catalog and Inventory Services.
- **How to read:** Contrast with Figure 9-4: the Product table is enclosed in a separate amber schema box outside both services, marking a broader bounded context.
- **Key insight:** Eliminates runtime service coupling and keeps ACID consistency, but widens change-control, testing scope, deployment risk, and write-governance burden.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-6.svg

```text
[Catalog Svc] & [Inventory Svc] --direct SQL--> [Shared Data Domain: Product]
```

### Figure 9-7 (p. 259, PDF 277) — Delegate Technique: Primary Domain Priority (Recommended)
- **What it shows:** Catalog Service owns the Product table (primary CRUD owner); Inventory Service delegates inventory writes/reads to Catalog.
- **How to read:** Observe the thick amber delegation arrow flowing left from Inventory Service into Catalog Service's enclosed Product table.
- **Key insight:** Authors generally recommend Primary Domain Priority over Operational Priority and pairing it with a replicated or distributed cache to mitigate read latency.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-7.svg

```text
[Catalog -> Product] <==delegate writes== [Inventory Service]
```

### Figure 9-8 (p. 260, PDF 278) — Delegate Technique: Operational Characteristics Priority
- **What it shows:** Reverses ownership so Inventory Service owns Product for high-frequency volatile stock updates, while Catalog delegates infrequent static product CRUD.
- **How to read:** Observe the amber delegation arrow pointing right from Catalog into Inventory's amber Product bounded context.
- **Key insight:** Improves volatile inventory speed and consistency, but misaligns domain responsibility—forcing Inventory to own static catalog CRUD logic and error handling.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-8.svg

```text
[Catalog Service] ==delegate CRUD==> [Inventory -> Product]
```

### Figure 9-9 (p. 261, PDF 279) — Service Consolidation: Combine Services Into Single Owner
- **What it shows:** Merges Catalog maintenance and Inventory maintenance into one consolidated Catalog Service owning the Product table.
- **How to read:** See both maintenance modules inside one green Catalog Service container above the single Product table.
- **Key insight:** Restores atomic ACID transactions and eliminates network hops, at the cost of coarse-grained scaling (Catalog scales with Inventory spikes), wider testing, and shared failure blast radius.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-9.svg

```text
[Catalog Service: Catalog maint + Inventory maint -> Product]
```

### Figure 9-10 (p. 263, PDF 281) — Resulting Data Ownership Across All Three Scenarios
- **What it shows:** Resolves Figure 9-1 completely: Wishlist owns Wishlist (single), Audit Service owns Audit via persistent queue (common), Catalog owns Product via delegate from Inventory (joint).
- **How to read:** Follow dotted arrows upward to the persistent queue feeding Audit Service on the top left, and the thick amber delegate arrow from Inventory to Catalog at bottom right.
- **Key insight:** Assigning table ownership is only half the job—next, validate those boundaries against cross-service business workflows and transaction needs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-10.svg

```text
Top: [Audit->Audit] <-- (Queue) <-- {Wishlist, Catalog, Inventory} | Bottom: [Wishlist->Wishlist], [Catalog->Product] <== [Inventory]
```

### Figure 9-11 (p. 265, PDF 283) — ACID Transaction: Billing Insert Error Rolls Back All Inserts
- **What it shows:** Single Customer Service inserts into Profile and Contract, hits a red-X error on Billing, and rolls back both earlier inserts atomically.
- **How to read:** Notice the dashed amber Rollback badges beside Profile and Contract triggered by the red Error on Billing.
- **Key insight:** ACID holds cleanly inside one service's database, but breaks immediately the moment a single business request spans multiple independently deployed services.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-11.svg

```text
[Customer Svc: Profile(Insert->Rollback) | Contract(Insert->Rollback) | Billing(Error X)]
```

### Figure 9-12 (p. 266, PDF 284) — Distributed Transactions Do Not Support ACID Properties
- **What it shows:** Client registration across separate Customer Profile, Support Contract, and Billing Payment services fails on Billing, explicitly illustrating loss of Atomicity, Consistency, Isolation, and Durability.
- **How to read:** Read the four corner callouts explaining why each ACID letter fails across separate service commits.
- **Key insight:** Without 2PC/XA (which destroys scalability and availability), distributed architectures trade ACID for BASE (Basic Availability, Soft State, Eventual Consistency).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-12.svg

```text
Client -> Profile(123 committed: no A/I/D) + Contract(123 committed) + Billing(Error X: no C)
```

### Figure 9-13 (p. 268, PDF 286) — Customer 123 Exists Across Three Bounded Contexts
- **What it shows:** Baseline consistent state showing Customer 123 stored in Profile, Contract, and Billing tables across three services.
- **How to read:** Confirm row '123' is highlighted in all three green service bounded contexts.
- **Key insight:** Sets up the running Sysops Squad unsubscribe scenario used to compare all three eventual consistency patterns.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-13.svg

```text
[Profile: 123]  [Contract: 123]  [Billing: 123]
```

### Figure 9-14 (p. 268, PDF 286) — Out-of-Sync State After Customer 123 Unsubscribes
- **What it shows:** Client sends 'Unsubscribe me' to Customer Profile, receives 'Done', while row 123 still remains in Contract and Billing tables.
- **How to read:** Notice the dashed green empty oval on Profile vs. solid red ovals around '123' in Contract and Billing.
- **Key insight:** Demonstrates soft state in BASE: the system appears Done to the user while downstream services are temporarily inconsistent.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-14.svg

```text
Client --'Unsubscribe me'--> Profile(deleted) --'Done'--> Client  ||  Contract(123!) & Billing(123!) out of sync
```

### Figure 9-15 (p. 270, PDF 288) — Background Synchronization Pattern (Nightly Batch)
- **What it shows:** Profile replies Done in 1 second (11:23:01); an external batch job runs at 23:00:00 to read Profile and reconcile Contract and Billing tables.
- **How to read:** Follow timestamps: 11:23:00 request -> 11:23:01 Done -> 23:00:00 batch sync arrows upward into Contract and Billing.
- **Key insight:** Maximizes user responsiveness and service decoupling, but introduces hours of inconsistency delay.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-15.svg

```text
(11:23:00)->Profile->Done(11:23:01) || (23:00:00) Profile->[Batch Sync]->Contract & Billing
```

### Figure 9-16 (p. 271, PDF 289) — Background Sync Breaks Bounded Contexts & Duplicates Logic
- **What it shows:** Red rings highlight how the external batch job gets direct write access to Profile, Contract, and Billing tables, shattering bounded contexts.
- **How to read:** Trace the three red arrows from the circled Background batch box into every table circle.
- **Key insight:** Beyond schema coupling, batch sync duplicates domain rules (e.g., setting a 3-month remove_date retention instead of hard DELETE)—avoid in microservices; reserve for closed heterogeneous systems.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-16.svg

```text
[Batch Sync] ==direct write==> {Profile, Contract, Billing} (breaks all 3 bounded contexts!)
```

### Figure 9-17 (p. 273, PDF 291) — Orchestrated Request-Based: Primary Service as Orchestrator
- **What it shows:** Customer Profile Service assumes the orchestrator role itself, calling Support Contract and Billing Payment before replying Done.
- **How to read:** Notice amber request and dashed reply arrows running from Customer Profile directly to Support Contract and underneath to Billing Payment.
- **Key insight:** Avoids deploying an extra service, but overloads the primary service with orchestration, multicasting, contract ownership, and tight synchronous coupling.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-17.svg

```text
Client -> [Profile (Orchestrator)] <--> [Contract] & [Billing] -> Done
```

### Figure 9-18 (p. 274, PDF 292) — Orchestrated Request-Based: Dedicated Orchestrator (Preferred)
- **What it shows:** Dedicated Unsubscribe Orchestrator receives request at 11:23:00, calls Profile synchronously (ack 11:23:01), then invokes Contract and Billing in parallel (acks 11:23:02), replying Done at 11:23:02.
- **How to read:** Follow exact timestamps from 11:23:00 at the client down through Profile, then parallel dashed calls to Contract and Billing, returning Done at 11:23:02.
- **Key insight:** Preferred orchestration topology: keeps services decoupled and delivers fast consistency within the business request, trading responsiveness (extra hops) and error complexity.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-18.svg

```text
Client(11:23:00) -> [Unsubscribe Orchestrator] -> Profile(11:23:01) -> parallel(Contract, Billing)(11:23:02) -> Done(11:23:02)
```

### Figure 9-19 (p. 276, PDF 294) — Orchestrated Error Conditions & Compensating Transactions
- **What it shows:** Profile and Contract succeeded, but Billing Payment failed (red X / !), leaving the orchestrator with a red '?' on what to tell the client and forcing fragile compensating transactions.
- **How to read:** Follow the red '!' into Billing's red X while Profile and Contract already completed, causing '?' on the client response.
- **Key insight:** Even compensating transactions (re-inserting into Profile & Contract) can fail mid-rollback—often requiring human intervention (expanded in Chapter 12 Sagas).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-19.svg

```text
Orchestrator -> Profile(OK) + Contract(OK) + Billing(ERROR!) -> '?' to Client & compensating-tx failure risk
```

### Figure 9-20 (p. 278, PDF 296) — Event-Based Pattern: Async Pub/Sub Topic or Event Stream
- **What it shows:** Customer Profile removes 123, replies Done in 1s (11:23:01), and publishes '123 Deleted' to a topic/stream consumed asynchronously by durable subscribers Support Contract and Billing Payment.
- **How to read:** Trace the '123 Deleted' message from Profile into the topic cylinder and fanning out asynchronously to Contract and Billing.
- **Key insight:** Combines fast responsiveness, timely parallel consistency, and strong service decoupling—requiring durable subscribers (or Kafka retention) plus retries and Dead Letter Queues (DLQ) for error recovery.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-20.svg

```text
Client(11:23:00)->Profile->Done(11:23:01) + publish('123 Deleted') -> (Topic/Stream) -> {Contract, Billing}
```

### Figure 9-21 (p. 281, PDF 299) — Sysops Squad ADR-10: Survey Service Owns the Survey Table
- **What it shows:** Resolves joint ownership of the Survey table via delegation: Ticket Completion passes [ticket_info] in its existing async notification message so Customer Survey solely writes to Survey.
- **How to read:** Trace Ticket Completion sending [ticket_info] through the queue cylinder into Customer Survey's green bounded context enclosing the Survey table.
- **Key insight:** Piggybacking write payload onto an already-required async workflow message eliminates cross-schema DB access without adding a new network hop.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-9-21.svg

```text
[Ticket Completion] --async [ticket_info]--> (Queue) --> [Customer Survey -> Survey table]
```
