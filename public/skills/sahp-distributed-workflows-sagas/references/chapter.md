# Reference Chapters for `sahp-distributed-workflows-sagas`

## Ch. 9: Data Ownership and Distributed Transactions

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** II · Putting Things Back Together
- **Pages:** pp. 249–282 (PDF pp. 267–300)
- **Focus:** Data Ownership & Eventual Consistency
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#data-ownership-distributed-transactions

> **Core idea:** The service that writes to a table owns it—trivial for Single Ownership, solved by a dedicated writer for Common Ownership, and resolved via four trade-off techniques (Table Split, Data Domain, Delegate, or Service Consolidation) for Joint Ownership. Because distributed writes abandon ACID for BASE (Basic Availability, Soft State, Eventual Consistency), architects choose among Background Sync, Orchestrated Request-Based, and Event-Based eventual consistency patterns.

### Section-by-Section Map

- **9.1 · Data Ownership Scenarios: Single, Common, and Joint Ownership:** Write responsibility defines table ownership. Address Single Ownership first (only 1 service writes, e.g., Wishlist Service -> Wishlist table). For Common Ownership (most/all services write, e.g., Audit table), avoid a shared database and assign one dedicated service (Audit Service) fed via persistent asynchronous fire-and-forget queues (or sync REST/gRPC if a return ID is needed). For Joint Ownership (a few peer services in the same domain write to the same table, e.g., Catalog and Inventory writing Product), choose among four techniques: Table Split (split columns into Product + Inventory tables; triggers CAP consistency-vs-availability sync), Data Domain (shared schema across both services; broader bounded context), Delegate (1 primary-domain or operational-priority owner accepts writes from peers—domain priority generally wins), or Service Consolidation (merge both services into one).
  - Always clear Single Ownership tables first to simplify remaining Common and Joint Ownership puzzles.
  - For Common Ownership (Audit), use a dedicated owning service behind a persistent queue to guarantee delivery without blocking callers.
  - For Delegate ownership, prefer Primary Domain Priority over Operational Priority and solve speed with caching instead of misplacing CRUD ownership.
- **9.2 · ACID vs. BASE & Distributed Transactions:** Within a single service and ACID-capable DB, Atomicity, Consistency, Isolation, and Durability hold. Across separately deployed services (e.g., Customer Profile + Support Contract + Billing Payment), every single ACID property breaks: commits are local per service (no global Atomicity), failures leave tables out of sync (no Consistency), intermediate writes are immediately visible to other callers (no Isolation), and a single service commit does not make the whole business action permanent (no global Durability). Distributed transactions instead follow BASE: Basic Availability, Soft State (in-progress or unknown intermediate state), and Eventual Consistency.
  - ACID and BASE are chemical and architectural opposites; you cannot pretend multi-service calls are ACID.
  - Soft state means other services can observe partially completed business workflows in flight.
  - Error handling and consistency convergence time define the true trade-off of BASE patterns.
- **9.3 · Three Eventual Consistency Patterns (Unsubscribe Case Study):** Using Customer 123 unsubscribing across Customer Profile, Support Contract, and Billing Payment, the chapter compares three patterns: (1) Background Synchronization—an external batch/periodic job reconciles DB deltas (fast user response, decoupled services, but breaks bounded contexts by writing directly to every DB and duplicating domain rules like 3-month soft-delete retention; fit only for closed legacy heterogeneous systems); (2) Orchestrated Request-Based—a dedicated orchestrator (preferred over overloading a domain service) syncs all participants while the user waits (timely consistency, but slower responsiveness and brittle compensating transactions that can themselves fail); (3) Event-Based—Customer Profile commits, replies in 1s, and publishes '123 Deleted' to an async pub/sub topic/stream with durable subscribers and Dead Letter Queues (DLQs) for failed deliveries (fast responsiveness, tight convergence, decoupled services, though failure repair remains complex).
  - Never use Background Synchronization across microservices with strict bounded contexts—it duplicates business logic and violates table ownership.
  - Event-Based eventual consistency with durable subscribers (or Kafka retention) + DLQ is the modern workhorse for decoupled responsiveness.
  - When compensating transactions fail in Orchestrated Request-Based flows, human intervention is often required.
- **9.4 · Sysops Squad Saga: Resolving Survey Table Joint Ownership via Delegation:** Both Ticket Completion Service (writes completion timestamp & expert) and Survey Service (writes survey sent timestamp & customer answers) write to the Survey table. Splitting the table doesn't fit its structure, and a shared Data Domain violates the 'no multi-schema connections' rule (Ticket Completion already connects to Ticketing DB). Addison spots a clean Delegate solution: Ticket Completion ALREADY sends a completion notification event to kick off surveys, so it simply includes the completion timestamp and expert in that event payload, giving Survey Service sole single ownership of the Survey table.
  - Piggybacking write data onto an already-required workflow event makes the Delegate technique virtually free.
  - Resisting the temptation to lump Survey tables into the Ticketing schema prevents sliding back into a monolithic database.

### Theoretical Foundation

Data ownership is the linchpin of bounded contexts in distributed systems. The deceptively simple rule—'the writer owns the table'—splits into three escalating difficulty tiers: Single Ownership (1 writer -> direct bounded context), Common Ownership (many/all writers -> dedicated owning service behind a persistent queue), and Joint Ownership (a few domain peers writing the same table). Each Joint Ownership resolution (Table Split, Data Domain, Delegate, Service Consolidation) trades bounded-context purity and schema change control against inter-service latency, CAP synchronization complexity, and deployment granularity.

Once writes span multiple service-owned databases, traditional relational ACID transactions evaporate completely. Each service commits locally, exposing intermediate Soft State without global atomicity, isolation, or durability. Distributed architectures instead embrace BASE transactions and choose an Eventual Consistency mechanism matching business tolerance for staleness, user wait time, and failure recovery.

Among the three eventual consistency patterns, Background Synchronization is an anti-pattern inside microservices because it reaches into multiple databases and duplicates domain rules, leaving Orchestrated Request-Based (when users must wait for synchronous convergence and compensating updates are tolerated) and Event-Based pub/sub (when fast user response, durable delivery, and service decoupling dominate, backed by automated DLQ processors and human escalation for poison messages).

### Principles & Heuristics

- **Writers Own Tables; Eliminate Direct Multi-Service Writes:** Resolve Single Ownership first, route Common Ownership through a dedicated writer service, and explicitly choose Table Split, Data Domain, Delegate, or Consolidation for every Joint Ownership table. *(Unresolved multi-writer tables destroy schema change control and corrupt data ownership governance.)*
- **Protect Bounded Contexts During Eventual Consistency:** Use durable Event-Based pub/sub (with DLQ recovery) or dedicated Orchestrators for cross-service consistency; never let background sync jobs write directly across microservice databases. *(Direct background DB sync couples every schema and duplicates domain rules like soft-delete retention outside the owning service.)*

### Inspected Diagrams & Visual Models

#### Figure 9-20 (p. 296) — Event-Based Eventual Consistency Pattern (Unsubscribe Flow)

- **What it shows:** At 11:23:00, Customer Profile receives 'Unsubscribe me', deletes customer 123 from its Profile DB, returns 'Done' at 11:23:01, and simultaneously publishes '123 Deleted' to an asynchronous topic/event stream; Support Contract and Billing Payment (as durable subscribers) independently consume the event and update their own bounded-context databases (PDF p. 296).
- **Key insight:** Achieves fast user responsiveness, tight consistency convergence, and strict bounded-context ownership simultaneously—moving the core trade-off into durable subscription and DLQ failure recovery.

```text
Client --(11:23:00 Unsubscribe)--> [ Customer Profile ] --(11:23:01 Done)--> Client
                                        |          |
                                        v          +---(11:23:01 publish)--> (( Topic: 123 Deleted ))
                                   [Profile DB]                                  /              \
                                                                     (durable sub)              (durable sub)
                                                                         v                          v
                                                                [Support Contract]         [Billing Payment]
                                                                         |                          |
                                                                         v                          v
                                                                   [Contract DB]              [Billing DB]
                                                                     (On failure -> Dead Letter Queue / DLQ)
```

### Worked Practical Examples

#### Table Split DDL & Delegate Event Payload for Joint Ownership

- **Scenario:** Two real joint-ownership cases: (1) Catalog and Inventory both write to the Product table; (2) Ticket Completion and Survey both write to the Survey table in Sysops Squad.
- **Implementation:** For Product, split inv_cnt into an Inventory table owned by Inventory Service (Example 9-1) and sync create/delete events. For Survey, apply the Delegate pattern by enriching the existing TicketCompleted event with completed_at and expert_id so Survey Service is the sole writer.

```text
-- Joint Ownership Option A: Table Split DDL (Example 9-1)
CREATE TABLE Inventory (product_id VARCHAR(10) PRIMARY KEY, inv_cnt INT);
INSERT INTO Inventory (product_id, inv_cnt) SELECT product_id, inv_cnt FROM Product;
ALTER TABLE Product DROP COLUMN inv_cnt;
-- Now Catalog owns Product; Inventory owns Inventory (+ sync on create/delete).

// Joint Ownership Option B: Delegate via Existing Event (Sysops Squad Fig 9-21)
// Ticket Completion Service -> publishes durable event -> Survey Service (sole writer)
{
  "eventType": "TicketCompleted",
  "ticketId": "T-9042",
  "customerId": "C-123",
  "expertId": "E-42",
  "completedAt": "2021-12-10T14:22:00Z"
}
```

- **Outcome:** Both cases achieve clean single-table ownership without violating bounded contexts or collapsing schemas back into a monolithic database.

### How to Apply

1. Build a write-ownership matrix mapping every service to every database table it modifies.
2. Assign all Single Ownership tables directly to their sole writing service.
3. For Common Ownership tables (e.g., Audit), introduce a dedicated owning service fronted by a persistent async queue.
4. For every Joint Ownership table, evaluate Table Split, Data Domain, Delegate (preferring primary domain priority), and Service Consolidation against CAP and latency constraints.
5. For cross-service business writes, select Event-Based pub/sub (durable subscribers + DLQ) or a dedicated Orchestrator—explicitly modeling soft state and failure repair.

- **Where to use:** Immediately after decomposing operational databases (Chapter 6) and defining service boundaries (Chapter 7) to establish clean write sovereignty and BASE transaction workflows.
- **When to avoid:** Do not split services into BASE eventual consistency if regulatory or business rules strictly demand ACID isolation and zero soft state (consolidate the services instead).
- **Verification check:** Every table has an explicit ADR-backed owner, zero external batch jobs mutate microservice-owned tables directly, and every event-driven workflow has durable subscriptions plus DLQ monitoring/replay.

### Engineering Trade-Offs

- **Orchestrated Request-Based vs. Event-Based Eventual Consistency** Orchestrated Request-Based guarantees all stores finish before replying to the user (consistency over responsiveness), but incurs extra network hops and fragile compensating rollbacks. Event-Based replies immediately with high decoupling and parallel convergence, but exposes brief soft state and requires DLQ-based error remediation.
- **Joint Ownership: Table Split vs. Data Domain vs. Delegate vs. Service Consolidation** Table Split and Delegate preserve tight bounded contexts at the cost of cross-service synchronization/coupling and loss of ACID; Data Domain and Service Consolidation preserve speed and consistency at the cost of broader schema blast radius or coarser deployment/scaling granularity.

### Eventual Consistency Patterns & Joint Ownership Techniques (Chapter 9)

| Category & Pattern | Responsiveness / Consistency | Bounded Context Integrity | Primary Risk / Trade-Off |
| --- | --- | --- | --- |
| Joint Ownership: Table Split | Fast local reads; async/sync sync on create/delete | High (single owner per split table) | No ACID across tables; CAP availability vs. consistency |
| Joint Ownership: Data Domain | Fast SQL; strong consistency | Broad (shared schema between services) | Schema change coordination & write-governance overhead |
| Joint Ownership: Delegate | Slower remote writes for non-owner; eventual or sync | High (single owner abstracts schema) | Service coupling, lower fault tolerance & no ACID for non-owner |
| Joint Ownership: Service Consolidation | Fastest; full ACID preserved | High (merged single service) | Coarser scaling, larger test scope & higher deploy risk |
| Eventual Consistency: Background Sync | Fast response; slowest convergence (hours/nightly) | Broken (external batch writes to all DBs) | Couples all schemas & duplicates domain rules (avoid in microservices) |
| Eventual Consistency: Orchestrated Request | Slower response; immediate convergence | Preserved (via service calls) | Complex compensating rollbacks that can fail mid-recovery |
| Eventual Consistency: Event-Based | Fast response; fast parallel convergence | Preserved (pub/sub durable subscribers) | Soft state visible briefly; requires DLQ & failure replay strategy |

### Anti-Patterns & AI-Era Traps

- Background DB Sync Between Microservices: Using nightly ETL/batch jobs to reconcile microservice operational tables, breaking every bounded context and duplicating soft-delete business rules.
- Non-Durable Pub/Sub Subscribers: Using ephemeral topics without durable subscriptions or retention, silently losing consistency events when a subscriber restarts.
- Ignoring Failed Compensating Transactions: Assuming rollback calls always succeed without designing DLQs or manual repair workflows.
- LLM Trap — Writing Directly to Another Service's Table to 'Fix a Bug': AI coding agents in monorepos often import another service's ORM model/repository and issue a direct UPDATE/DELETE instead of publishing a domain event or delegating via API, silently creating unmanaged joint ownership.

### Big-Picture Connections

- **fundamentos-arq** (Event-Driven Architecture & Broker Messaging Reliability): Builds on FSA2's EDA reliability patterns (persistent queues, durable subscribers, dead letter queues) to solve operational BASE eventual consistency.
- **pragmatic-programmer** (Design by Contract & Crash-Safe Concurrency): Enforcing clear single-writer ownership eliminates hidden shared-state race conditions across distributed actors.

---

## Ch. 10: Distributed Data Access

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** II · Putting Things Back Together
- **Pages:** pp. 283–298 (PDF pp. 301–316)
- **Focus:** Four Distributed Read Patterns
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#distributed-data-access

> **Core idea:** When a service needs read-only access to data owned by another bounded context, SQL joins vanish; architects choose among four patterns—Interservice Communication, Column Schema Replication, Replicated Caching, and Data Domain—balancing latency, fault tolerance, data volume, update rate, and bounded-context integrity.

### Section-by-Section Map

- **10.1 · Interservice Communication Pattern:** The simplest and most common approach: the reader (Wishlist Service) makes a synchronous remote call to the owner (Catalog Service) to fetch needed fields (item_desc). No data volume limits exist and ownership remains pristine, but every read pays triple latency—network (30–300ms) + security/authz (20–400ms) + extra data query (10–50ms), up to ~1s—plus tight runtime coupling: if Catalog goes down, Wishlist breaks, and Catalog must scale in lockstep with Wishlist.
  - Remote reads stack network + security + data latency, easily approaching 1 second per hop.
  - Creates synchronous availability and scalability coupling to the owning service.
  - Simple and volume-unlimited, making it acceptable only when low read frequency or latency tolerance allows.
- **10.2 · Column Schema Replication Pattern:** Replicate specific read-only columns (e.g., item_desc) into the consumer's own table (Wishlist), synchronized asynchronously via queues, topics, or event streams whenever the owner updates them. Reads become instant local SQL queries with zero runtime service dependency, high fault tolerance, and independent scaling—at the cost of eventual consistency lag, synchronization machinery, and ownership governance risk (consumers might accidentally mutate replicated columns).
  - Eliminates runtime latency, scaling coupling, and fault-tolerance dependencies on the owning service.
  - Best reserved for reporting, data aggregation, or large-volume/high-uptime reads where caching cannot fit.
  - Requires strict governance so consumers never treat replicated read columns as writable source-of-truth.
- **10.3 · Replicated Caching Pattern (vs. Single In-Memory & Distributed Cache):** Compares three caching models: Single In-Memory (not synchronized across services), Distributed Cache (external Redis/server—retains network hop, shifts SPOF to cache server, and lets any service mutate shared keys), and Replicated In-Memory Cache (Hazelcast, Apache Ignite, Oracle Coherence), where the owner holds a read-write cache and consumers hold synchronized read-only in-memory replicas. Delivers nanosecond reads, fault tolerance (consumer keeps working if owner crashes after startup), independent scaling, and preserved data ownership. Four key trade-offs: (1) initial startup dependency (owner must be up when first consumer instance starts); (2) data volume ceiling (~500 MB x N instances multiplies RAM); (3) low-to-moderate update rate only (not volatile inventory counts); (4) tricky TCP/IP discovery config in dynamic cloud/container networks.
  - Always calculate total cluster RAM: cache size x max instances of owner + all consumer services.
  - Startup dependency only affects the very first consumer instance; subsequent replicas sync from peer consumers even if the owner is down.
  - Distributed external caches do NOT solve fault tolerance or network latency like in-memory replicated caches do.
- **10.4 · Data Domain Pattern & Sysops Squad Expert Profile ADR:** When interservice calls are too slow/fragile, column replication is too inconsistent, and data volume exceeds replicated cache RAM, the Data Domain pattern places both tables in one shared schema (broader bounded context)—restoring fast SQL joins, ACID consistency, and FK integrity at the expense of shared schema change coordination, ownership governance, and wider data-access security exposure. In Sysops Squad, Ticket Assignment needs constant reads of Expert Profile (owned by User Management). Because they belong to separate domains (ruling out Data Domain and consolidation) and expert data is tiny and mostly static (900 experts x 1.3 KB = ~1.2 MB across max 2+4 instances), Addison selects Replicated Caching—documenting the startup dependency and licensing cost in an ADR.
  - In Data Domain access, the database table schema itself becomes the contract—increasing change blast radius.
  - Replicated Caching shines for small, relatively static reference data (like 1.2 MB of expert profiles) read at high frequency.

### Theoretical Foundation

Decomposing a database into service-owned bounded contexts solves write sovereignty (Chapter 9) only to expose an equally sharp read-side challenge: services routinely need attributes owned by other domains. Reaching straight into a peer's database violates bounded contexts; making a synchronous REST/gRPC call on every read (Interservice Communication) stacks network, security, and query latency while tethering uptime and scaling across services.

Three non-RPC alternatives break this runtime coupling by trading off distinct constraints. Column Schema Replication copies selected read-only columns asynchronously into the consumer's database, eliminating runtime dependencies and data-size limits at the cost of eventual consistency lag and duplicated-column governance. Replicated In-Memory Caching keeps synchronized read-only replicas inside each consumer's RAM—achieving nanosecond reads, high fault tolerance, and preserved ownership—but only works when dataset size is modest (<~500 MB per instance), update rates are low-to-moderate, and initial startup ordering is managed.

Finally, when neither remote latency, eventual consistency, nor memory ceilings can be tolerated, the Data Domain pattern pragmatically widens the bounded context to share one schema between collaborating services. Every distributed read pattern thus sits on an explicit trade-off frontier between latency, availability, consistency, memory/volume, and schema change coupling.

### Principles & Heuristics

- **Quantify Volume, Update Rate & Latency Before Picking a Read Pattern:** Calculate exact payload bytes x max instance count, write frequency, and uptime SLA before selecting among Interservice Comm, Column Replication, Replicated Cache, or Data Domain. *(Patterns that excel for 1.2 MB static data (Replicated Cache) catastrophically OOM at 2 GB or thrash under high-frequency inventory writes.)*
- **Enforce Read-Only Discipline on Non-Owned Replicas:** Whether using Column Schema Replication or Replicated Caching, only the owning service may mutate source data; replicas must be strictly read-only. *(Allowing consumers to mutate local replicas or shared caches silently forks the source of truth and corrupts consistency.)*

### Inspected Diagrams & Visual Models

#### Figure 10-7 (p. 309) — Replicated Caching Data Access Pattern

- **What it shows:** Shows the Catalog Service (owner) writing to its Product DB and its Read/Write in-memory cache (PDF p. 309); the caching fabric asynchronously synchronizes updates directly into the Wishlist Service's local Read-Only in-memory cache, eliminating remote service calls and preserving Catalog's bounded context.
- **Key insight:** Moves data physically into the reader's process memory while keeping write ownership strictly inside the owning service—achieving nanosecond latency and survival during owner downtime.

```text
+--- Wishlist Bounded Context ---+        +--- Catalog Bounded Context ----+
|  [ Wishlist Service ]          |        |  [ Catalog Service ] (Owner)   |
|    |            |              |        |    |               |           |
|    v            v              |        |    v               v           |
| [Wishlist]  [(RO In-Memory)]<--+--async-+--[(RW In-Memory)] [Product DB] |
| [  Table ]  [(   Cache    )]   |  sync  |  [(   Cache    )]              |
+--------------------------------+        +--------------------------------+
  Reads: ~nanoseconds (local RAM)           Writes: Owner-only (R/W)
  Fault tolerance: Survives Catalog crash once initial cache is hydrated
```

### Worked Practical Examples

#### Sizing Replicated Cache for Sysops Squad Expert Profile Data

- **Scenario:** Ticket Assignment Service queries expert skills, service zones, and schedules constantly during routing, but User Management owns the Expert Profile table in another domain.
- **Implementation:** Compute exact footprint: 900 experts x 1.3 KB = ~1.2 MB total; max 2 User Management instances + 4 Ticket Assignment instances = 7.2 MB cluster RAM. Data is mostly static (live GPS comes elsewhere). Deploy Hazelcast/Ignite/Coherence replicated cache with User Management as sole writer and startup health check ensuring >=1 User Management instance boots first.

```text
REPLICATED CACHE SIZING & READINESS CHECK (Sysops Squad Ch. 10)
  Dataset:        900 experts x 1.3 KB  = ~1.2 MB per instance (<< 500 MB limit)
  Update rate:    Low (skills/zones/schedules rarely change)
  Max instances:  2 (UserMgmt RW) + 4 (TicketAssign RO) = 6 -> 7.2 MB total RAM

  Startup Gate (TicketAssignmentService):
    1. Wait for replicated cache cluster hydration (requires >=1 UserMgmt OR peer TicketAssign).
    2. Once hydrated, TicketAssignment operates at 100% speed even if UserMgmt crashes.
    3. Enforce RO cache policy on TicketAssignment via client config/ACL.
```

- **Outcome:** Eliminates hundreds of remote calls per minute to User Management, protects Ticket Assignment from User Management outages, and keeps domain databases cleanly separated.

### How to Apply

1. Confirm whether read latency, uptime isolation, and scaling independence forbid synchronous Interservice Communication.
2. Measure exact read dataset size (bytes x max service instances) and mutation rate.
3. If dataset is modest (<~500 MB/instance) and low-churn, evaluate Replicated Caching (checking cloud discovery, startup order, and licensing).
4. If dataset is large or reporting-heavy and eventual consistency is acceptable, use Column Schema Replication via async events with read-only governance.
5. If strict consistency, massive volume, and low latency are all mandatory within the same domain, widen the bounded context with the Data Domain pattern.

- **Where to use:** Any microservice or domain service requiring read-only enrichment data owned by another bounded context.
- **When to avoid:** Avoid Replicated Caching for >500 MB datasets or high-frequency volatile counters (like real-time stock inventory); avoid Data Domain across unrelated business domains.
- **Verification check:** Read p99 latency meets SLA, simulated owner-service downtime does not crash the reader (if fault tolerance was required), and memory/sync lag stay within documented ADR budgets.

### Engineering Trade-Offs

- **Replicated In-Memory Cache vs. External Distributed Cache (e.g., Redis)** Replicated in-memory caches deliver nanosecond local reads, survive owner outages, and enforce owner-only writes, but consume RAM per instance and complicate container discovery. External distributed caches handle larger datasets cleanly, but retain network hops, introduce a cache-server SPOF, and risk unauthorized cross-service writes.
- **Column Schema Replication vs. Data Domain Pattern** Column Schema Replication preserves separate databases/quanta and tight access security, but adds async sync lag and duplicate-column governance. Data Domain eliminates replication lag and enables SQL joins/FKs, but broadens schema change blast radius and exposes all tables in the schema.

### Comparison of the Four Distributed Data Access Patterns (Chapter 10)

| Data Access Pattern | Read Performance & Fault Tolerance | Data Consistency & Volume | Key Trade-Off / Limitation |
| --- | --- | --- | --- |
| Interservice Communication | Poor (up to ~1s network+security+DB latency; low fault tolerance) | Strong (live owner read); unlimited volume | Tight runtime coupling; owner must scale with reader |
| Column Schema Replication | High (local SQL query; zero runtime service dependency) | Eventual consistency; handles large volumes well | Async sync pipeline required; risk of consumer mutating replicated data |
| Replicated Caching | Highest (~nanoseconds local RAM; high fault tolerance after boot) | High (near-real-time sync); modest volume (<~500 MB) & low churn | Initial startup dependency on owner; RAM x instances; cloud discovery config |
| Data Domain | High (direct SQL joins; zero service dependency) | Strongest (ACID/FKs preserved); unlimited volume | Broader bounded context; schema changes impact multiple services; wider security exposure |

### Anti-Patterns & AI-Era Traps

- N+1 Synchronous Enrichment Loops: Calling an owning service inside a loop for every wishlist/ticket item, multiplying 300ms hops into multi-second stalls.
- Confusing Distributed Cache (Redis) with Replicated Cache: Assuming an external cache removes network latency and SPOF risk when it merely moves them.
- Blindly Replicating Huge/Volatile Tables Into Memory: Putting multi-gigabyte or high-churn inventory tables into replicated caches, causing OOM crashes and stale reads.
- LLM Trap — Defaulting to Sync REST Calls for Every Cross-Domain Read: AI coding assistants routinely insert `await fetch(userServiceUrl + '/expert/' + id)` inside hot matching loops without measuring latency stacking, fault tolerance, or recommending replicated caching.

### Big-Picture Connections

- **ai-engineering** (Context Enrichment, Caching & Latency Budgets): AI systems retrieving operational metadata alongside RAG/agent calls face identical latency-vs-freshness trade-offs between live RPCs, replicated read stores, and in-memory caches.
- **fundamentos-arq** (Space-Based Architecture & In-Memory Data Grids): The Replicated Caching pattern directly leverages the in-memory data-grid mechanics (Hazelcast, Ignite, Coherence) introduced in FSA2's Space-Based Architecture.

---

## Ch. 11: Managing Distributed Workflows

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** II · Putting Things Back Together
- **Pages:** pp. 299–322 (PDF pp. 317–340)
- **Focus:** Orchestration vs. Choreography
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#managing-distributed-workflows

> **Core idea:** Never declare 'always use choreography'—every workflow carries inherent semantic coupling that implementation can worsen but never eliminate. Orchestration centralizes workflow control, state, error handling, and recoverability (at the cost of responsiveness, scalability, and coupling), whereas choreography maximizes parallelism, scalability, and decoupling (at the cost of distributed error links and state management).

### Section-by-Section Map

- **11.1 · Orchestration Communication Style (Mediator per Workflow):** Orchestration introduces a dedicated mediator per workflow (NEVER a global ESB coupling all workflows) to direct domain services like a symphony conductor. In the electronics purchasing example (Order Placement -> Payment -> async Fulfillment -> async Email), error scenarios like rejected payment or out-of-stock back orders are handled cleanly inside the orchestrator without adding new peer-to-peer communication links. Orchestration excels at centralized workflow, error handling, recoverability (retries), and queryable state, while trading away responsiveness, fault tolerance (potential orchestrator SPOF), scalability, and higher service coupling.
  - In microservices, build one focused orchestrator per workflow—never a centralized enterprise ESB.
  - Even complex error paths (payment failure, back-order refund) require zero new communication links in orchestration.
  - Orchestration shines as workflow branching, compensations, and error conditions grow.
- **11.2 · Choreography, Semantic Coupling & Workflow State Management:** Choreography removes the central conductor so services collaborate peer-to-peer via events/commands. Happy paths look simpler and scale brilliantly with high responsiveness and fault tolerance, but every error case (rejected payment, back order) forces additional cross-service communication links and scatters domain workflow knowledge. Because 'an architect can never reduce semantic coupling via implementation, only make it worse' (illustrated by Catalog Checkout smeared across technical layers vs. aligned in domain partitioning), state must live somewhere. Choreography offers three state-management patterns: Front Controller (first service holds state -> pseudo-orchestrator with chatter), Stateless Choreography (rebuild state on the fly by querying every service -> high network cost), and Stamp Coupling (carry workflow state inside message payloads -> larger contracts, no real-time status query).
  - Never judge choreography solely by its clean happy-path diagram—always diagram the worst error paths.
  - Implementation choices can never reduce inherent domain semantic coupling; they can only avoid amplifying it.
  - Choreography's sweet spot is high-scale, high-responsiveness workflows with simple or infrequent error handling.
- **11.3 · Sysops Squad Saga: Primary Ticket Workflow Trade-Off & ADR:** Addison and Austen model the primary Sysops Squad ticketing workflow (Ticket Management -> Ticket Assignment -> Routing -> Notification -> Completion -> Survey) in both choreography (Fig 11-15) and orchestration (Fig 11-16). Evaluating concrete business needs with Logan reveals: preventing lost/misrouted tickets -> Orchestration; querying live ticket status -> Tie (both work—not a zero-sum game!); complex cancellations, mobile disconnects, and expert reassignments -> Orchestration. They select Orchestration and document the potential orchestrator scalability bottleneck in an ADR.
  - Trade-off scoring is not zero-sum—both options can satisfy a criterion (like status queries).
  - When lost messages, cancellations, and mid-flight reassignments dominate, orchestration pays for itself immediately.

### Theoretical Foundation

Coordination is the third pillar of dynamic quantum coupling alongside communication and consistency. Engineers influenced by microservices dogma often treat choreography as universally superior because it eliminates a central coordinator. Yet Logan's maxim—'Never use absolutes in architecture, except when talking about absolutes'—applies acutely here: every business workflow possesses fixed semantic coupling dictated by the domain. As branching paths, cancellations, timeouts, and compensations multiply, that complexity must reside somewhere—either consolidated inside a workflow-specific orchestrator or smeared across every participating domain service.

Orchestration and choreography are exact trade-off mirrors. Orchestration provides a dedicated mediator per workflow (strictly avoiding monolithic global ESBs), giving teams centralized workflow visibility, error handling, retry recoverability, and easy state queries—at the cost of a coordination choke point that limits maximum scalability, adds a hop, and creates a potential fault-tolerance dependency. Choreography removes the bottleneck to maximize responsiveness, parallelism, scalability, and service decoupling, but pays heavily once error conditions force extra peer-to-peer links and require workarounds (Front Controller, Stateless Queries, or Stamp Coupling) to track transient workflow state.

Consequently, Figure 11-14 summarizes the core decision law: as workflow complexity rises, orchestration becomes proportionally more valuable. Choreography thrives on linear, high-throughput pipelines with rare or trivial failures; orchestration dominates stateful, error-rich operational workflows like customer ticket lifecycle management.

### Principles & Heuristics

- **Implementation Cannot Reduce Semantic Coupling:** Model workflow complexity honestly across all error and cancellation paths before choosing between orchestration and choreography; never assume removing an orchestrator removes workflow complexity. *(Eliminating an orchestrator on a complex workflow simply scatters state, retry logic, and error links across every domain service.)*
- **Use One Orchestrator Per Workflow, Never a Global ESB:** Scope every orchestrator strictly to a single business workflow so workflows remain independently deployable and scalable. *(A global ESB creates a massive static coupling point that collapses the entire distributed system back to a single architecture quantum.)*

### Inspected Diagrams & Visual Models

#### Figure 11-2 (p. 319) — Orchestration vs. Choreography Topology

- **What it shows:** Side-by-side comparison (PDF p. 319): on the left, Orchestration depicts a central hub/mediator directing surrounding services A–D with bidirectional control arrows; on the right, Choreography depicts peer services passing events directly among themselves with no central coordinator.
- **Key insight:** Orchestration absorbs error/state complexity into one coordinator at the cost of a hub; choreography eliminates the hub at the cost of peer-to-peer error mesh growth.

```text
  ORCHESTRATION (Mediator per workflow)        CHOREOGRAPHY (Peer-to-peer)
              +--------+                                  [Svc A]
              |  Svc A |                                  /     \
              +---^----+                                 v       v
                  |                              [Svc B] --------> [Svc C]
   [Svc D] <--> [ORCH] <--> [Svc B]                  ^               |
                  |                                   \             v
              +---v----+                               +-------- [Svc D]
              |  Svc C |
              +--------+                        (Each error case adds new links!)
   Best: Complex errors, state, retries         Best: High scale, simple linear flows
```

### Worked Practical Examples

#### Modeling Failure Paths Before Choosing Orchestration for Sysops Ticketing

- **Scenario:** The Sysops Squad primary ticket workflow spans Ticket Management, Ticket Assignment, Notification, and Survey, with real-world cancellations, lost mobile connectivity, and expert reassignments.
- **Implementation:** Diagram BOTH topologies including cancellation and expert-reassignment error paths, score non-zero-sum trade-offs (Workflow Control: Orch; State Query: Tie; Error Handling: Orch), and deploy a dedicated Ticket Orchestrator (not a global ESB) backed by an ADR.

```text
SYSOPS TICKET ORCHESTRATOR WORKFLOW (vs. Choreographed Error Web)
  [Ticket Orchestrator] (Dedicated to ticket workflow only)
     |--1. sync---> [Ticket Management]  (create/persist ticket)
     |--2. async--> [Ticket Assignment]  (match & route to expert mobile)
     |              (if mobile offline/reject -> orchestrator triggers reassign!)
     |--3. async--> [Notification]       (SMS/email customer: expert en route)
     |--4. event--> [Ticket Management]  (expert marks complete)
     |--5. async--> [Survey Service]     (send post-repair survey; retry if down)

  ADR Trade-Off Accepted: Monitor orchestrator throughput; scale/shard orchestrator
                          instances if ticket volume grows dramatically.
```

- **Outcome:** Lost and misrouted tickets are eliminated, mid-flight cancellations and expert reassignments are managed in one place, and ticket status is trivially queryable.

### How to Apply

1. Sketch the happy path AND the top 3 real-world failure/cancellation paths in BOTH orchestration and choreography.
2. Score each option against concrete domain needs (workflow control, error recovery, state queries, scalability, responsiveness) without treating criteria as zero-sum.
3. Choose Orchestration (dedicated per workflow) when error paths, retries, cancellations, and visibility dominate.
4. Choose Choreography when high throughput/parallelism dominates and error paths are rare/simple—and explicitly pick one state strategy (Front Controller, Stateless, or Stamp Coupling).
5. Record the choice and scaling/complexity consequences in an ADR.

- **Where to use:** Designing any multi-service business process (checkout, onboarding, ticket routing, fulfillment, claims processing).
- **When to avoid:** Avoid global enterprise orchestrators (ESBs) that couple unrelated workflows together, and avoid choreography on deeply branching error-prone flows just to chase 'loose coupling.'
- **Verification check:** Failure-path diagrams exist for every distributed workflow, workflow state ownership is explicitly assigned, and no single orchestrator governs unrelated business domains.

### Engineering Trade-Offs

- **Orchestration vs. Choreography for Multi-Service Workflows** Orchestration wins on centralized workflow visibility, error handling, retry recoverability, and state management, but sacrifices responsiveness, scalability, fault tolerance (hub SPOF), and service decoupling. Choreography wins the exact mirror set (responsiveness, scalability, fault tolerance, decoupling) while making distributed errors, retries, and state tracking much harder.
- **Choreography State Management: Front Controller vs. Stateless vs. Stamp Coupling** Front Controller makes status queries easy but turns a domain service into a chatty pseudo-orchestrator; Stateless keeps services ultra-decoupled and fast but makes live status snapshots expensive; Stamp Coupling passes state along without extra queries but inflates payloads and still lacks a single status query endpoint.

### Orchestration vs. Choreography & Choreography State Patterns (Chapter 11)

| Pattern / Strategy | Strengths | Weaknesses | Best-Fit Scenario |
| --- | --- | --- | --- |
| Orchestration (Mediator/Workflow) | Centralized control, error handling, retries, easy state queries, no extra error links | Responsiveness hop, scalability bottleneck, hub SPOF, higher service coupling | Complex workflows with cancellations, compensations & strict error tracking |
| Choreography (Peer-to-Peer) | High responsiveness, parallel scalability, fault tolerance, high decoupling | Scattered error logic, extra peer error links, hard recoverability & state tracking | High-throughput, mostly linear workflows with rare/simple error paths |
| Choreo State: Front Controller | Trivial order/workflow status query; pseudo-orchestrator | Pollutes domain service with workflow state; chatty callbacks hurt scale | Simple choreographed flows needing one queryable entry service |
| Choreo State: Stateless | Maximum decoupling, throughput, and scale | Status snapshot must fan-out query every participant on the fly | Fire-and-forget / batch flows where live mid-flight status is rarely queried |
| Choreo State: Stamp Coupling | Passes workflow state in payload without extra callback queries | Larger contracts/bandwidth; still no single live status query endpoint | High-scale choreographed chains where downstream services need prior step status |

### Anti-Patterns & AI-Era Traps

- Choreography Absolutism: Banning orchestrators across all workflows regardless of error/cancellation complexity.
- Global Enterprise ESB Revival: Putting every microservice workflow inside a single shared orchestrator, recreating a quantum-of-one coupling singularity.
- Happy-Path-Only Architecture Diagrams: Selecting choreography without drawing payment-failure, timeout, and back-order recovery paths.
- LLM Trap — Event-Spaghetti Generation: When prompted to 'build an event-driven microservices checkout,' AI agents frequently generate nested event chains with no orchestrator, no state owner, and no failure-compensation paths—creating untraceable silent failures in production.

### Big-Picture Connections

- **fundamentos-arq** (Mediator vs. Broker Topology in Event-Driven Architecture): Maps directly onto FSA2's Mediator (orchestration) vs. Broker (choreography) topologies, adding workflow state management and semantic-vs-implementation coupling analysis.
- **ai-engineering** (Agentic Workflows vs. Multi-Agent Orchestration): Multi-agent AI systems face the exact same Orchestrator-Worker vs. Choreographed peer-agent trade-off regarding error recovery, state inspection, and latency.

---

## Ch. 12: Transactional Sagas

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** II · Putting Things Back Together
- **Pages:** pp. 323–364 (PDF pp. 341–382)
- **Focus:** Eight Transactional Saga Patterns
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#transactional-sagas

> **Core idea:** Crossing Communication (Sync/Async), Consistency (Atomic/Eventual), and Coordination (Orchestrated/Choreographed) yields eight distinct Transactional Saga patterns—ranging from maximally coupled Epic Saga(sao) to anti-pattern Horror Story(aac) to scalable sweet spots Fairy Tale(seo), Parallel(aeo), and Anthology(aec). Because compensating transactions lack isolation, trigger side effects, and can fail mid-rollback, finite state machines with eventual consistency often beat distributed atomicity.

### Section-by-Section Map

- **12.1 · Synchronous Sagas: Epic(sao), Phone Tag(sac), Fairy Tale(seo), Time Travel(sec):** The four synchronous sagas trade coordination and atomicity: (1) Epic Saga(sao) (Sync, Atomic, Orchestrated) mimics monoliths using compensating transactions—very high coupling, low complexity, low responsiveness, very low scale; (2) Phone Tag Saga(sac) (Sync, Atomic, Choreographed) removes the mediator like the children's Telephone game, forcing a front controller and chain-unwinding rollbacks—high coupling & high complexity, suitable only for simple workflows; (3) Fairy Tale Saga(seo) (Sync, Eventual, Orchestrated) drops global atomicity so each service owns local transactions while the mediator handles eventual errors—high coupling, very low complexity, medium responsiveness, high scale (a very popular pragmatic sweet spot); (4) Time Travel Saga(sec) (Sync, Eventual, Choreographed) behaves like Pipes-and-Filters/Chain of Responsibility with gradual temporal consistency—medium coupling, low complexity, high scale, great on-ramp to Anthology.
  - Dropping global atomicity (Epic -> Fairy Tale) slashes complexity and boosts scale dramatically.
  - A pattern's existence proves commonality, NOT that it is a clean solution—distributed atomicity always hurts scale.
  - Superscripts encode the 3 dimensions alphabetically: (s/a) Communication, (a/e) Consistency, (o/c) Coordination.
- **12.2 · Asynchronous Sagas: Fantasy Fiction(aao), Horror Story(aac), Parallel(aeo), Anthology(aec):** Adding asynchronicity unlocks parallelism—but clashes violently with atomicity: (5) Fantasy Fiction Saga(aao) (Async, Atomic, Orchestrated) attempts to speed up Epic Saga via async calls while keeping atomicity, causing pending-state tracking nightmares, deadlocks, and out-of-order race conditions (high coupling/complexity, low scale); (6) Horror Story(aac) (Async, Atomic, Choreographed) is the ultimate anti-pattern—combining strict atomicity with zero mediator and async out-of-order messages yields very high complexity and massive error chatter; (7) Parallel Saga(aeo) (Async, Eventual, Orchestrated) is the high-scale complex-workflow champion—low coupling, low complexity, high responsiveness, high scale; (8) Anthology Saga(aec) (Async, Eventual, Choreographed) is the opposite extreme of Epic—very low coupling, very high scale/elasticity, high complexity on errors, ideal for high-throughput linear pipelines.
  - Never combine Asynchronous + Atomic unless forced—Fantasy Fiction(aao) and Horror Story(aac) invite race conditions and rollback chaos.
  - Parallel Saga(aeo) is the go-to pattern for complex workflows needing high scalability and responsiveness.
  - Anthology Saga(aec) delivers peak scalability/elasticity for simple high-throughput pipelines.
- **12.3 · Saga State Machines & Programmatic Saga Tracking (@Saga Annotations):** Rather than rolling back synchronously while users wait, eventual-consistency sagas (Fairy Tale / Parallel) model explicit Finite State Machines (Figure 12-21 & Table 12-10: START -> CREATED -> ASSIGNED -> ACCEPTED -> COMPLETED/REASSIGN -> CLOSED/NO_SURVEY). If Survey Service is down when an expert completes a ticket, the orchestrator transitions to NO_SURVEY, immediately lets the expert move on, and retries asynchronously behind the scenes. To govern which services participate in which sagas (impact/testing scope), mark service entrypoints with custom metadata annotations (@Saga(Transaction.NEW_TICKET) in Java/C#) and query them via a lightweight CLI walker (sagatool.sh).
  - Explicit state transition tables (Initiating State -> Transition State -> Action) prevent missed edge cases in distributed sagas.
  - Error states like NO_SURVEY decouple end-user workflows from non-critical downstream outages.
  - Metadata annotations (@Saga) + code walkers make cross-service saga blast radius discoverable in seconds.
- **12.4 · Sysops Squad Saga: Why Compensating Updates Fail (Side Effects, Lock Dilemma & Starbucks):** Walking through marking a ticket complete in an Epic Saga(sao) reveals four brutal flaws of atomic compensating updates: (1) Lack of isolation causes irreversible side effects—Ticket Service already pushed completion metrics to Analytics Service before Survey Service failed (Fig 12-23: 'turtles all the way down'); (2) Compensation itself can fail (Fig 12-24), leaving Ticket stuck in 'completed' so retries fail with 'already completed'; (3) End users block waiting for rollbacks and are semantically coupled to irrelevant steps (why should an expert care if an email survey failed?); (4) Locking participants during flight destroys scale. Quoting Gregor Hohpe's 'Starbucks Does Not Use Two-Phase Commit,' Logan recommends replacing Epic Saga with Fairy Tale(seo) or Parallel(aeo) + state management.
  - Always challenge business assumptions about 'atomic everything'—real-world businesses (like Starbucks) rely on eventual consistency and corrective actions.
  - Compensating updates are NOT true rollbacks: side effects already leaked to downstream consumers cannot simply vanish.

### Theoretical Foundation

The classic 1987 Saga paper (and Chris Richardson's microservices adaptation) presented sagas as local transaction chains undone by compensating updates on failure. Ford, Richards, Sadalage, and Dehghani show that this 'Epic Saga(sao)' is merely one corner of an eight-pattern 3D space formed by crossing Communication (Sync/Async), Consistency (Atomic/Eventual), and Coordination (Orchestrated/Choreographed). Naming all eight patterns with alphabetical superscripts—Epic(sao), Phone Tag(sac), Fairy Tale(seo), Time Travel(sec), Fantasy Fiction(aao), Horror Story(aac), Parallel(aeo), and Anthology(aec)—reveals a stark structural law: trying to combine Asynchronous communication with Atomic consistency (Fantasy Fiction and Horror Story) produces catastrophic race conditions, pending-state explosions, and rollback chaos.

Even synchronous Epic Sagas suffer deep cracks in production because distributed sagas lack ACID isolation. Once Service A commits locally and emits downstream events (e.g., to Analytics), a subsequent failure in Service B triggers a compensating update that cannot erase side effects already processed elsewhere—and the compensating update itself may fail, leaving both state and user experience corrupted. Locking services across network calls restores isolation only by obliterating scalability and availability.

Therefore, modern distributed architects strongly favor eventual-consistency sagas—specifically Fairy Tale(seo) (simpler synchronous orchestration), Parallel(aeo) (scalable asynchronous orchestration), or Anthology(aec) (ultra-scalable linear choreography)—paired with explicit Finite State Machines (handling error states like NO_SURVEY asynchronously behind the scenes) and code-level @Saga metadata annotations to govern cross-service impact.

### Principles & Heuristics

- **Avoid Async + Atomic Combinations (Horror Story & Fantasy Fiction):** Whenever you move a saga to asynchronous communication for performance/scale, relax atomic consistency to eventual consistency (Parallel or Anthology) rather than forcing distributed atomicity. *(Combining async out-of-order execution with atomic rollbacks introduces deadlocks, concurrent pending-state explosions, and extreme complexity.)*
- **Prefer State-Machine Forward Recovery Over Synchronous Compensating Rollbacks:** Model explicit intermediate and error states (e.g., NO_SURVEY, REASSIGN) in a saga state machine and repair non-critical failures asynchronously instead of rolling back already-valid user work. *(Eliminates side-effect rollback bugs, failed compensations, and user-blocking delays on peripheral failures.)*

### Inspected Diagrams & Visual Models

#### Figure 12-16 (p. 364) — Parallel Saga(aeo) in the 3D Dynamic Coupling Cube

- **What it shows:** Shows the three dimension sliders at the top (Communication=Async, Consistency=Eventual, Coordination=Orchestrated) and plots the orange sphere in the top-back-right corner of the 3D dynamic coupling cube (PDF p. 364)—maximizing responsiveness and scale while retaining mediator-led control.
- **Key insight:** Parallel Saga(aeo) relaxes the two heaviest speed governors (synchronicity and global atomicity) while keeping an orchestrator to tame complex error handling.

```text
  Sliders: Comm [=====>|Async]   Consist [=====>|Eventual]   Coord [Orch|<=====]

              Async ^
                    |        +-----------------(*) Parallel Saga (aeo)
                    |       /|                 /|
                    |      +------------------+ |
                    |      | |                | |
               Sync +------|-+----------------+--> Eventual
                   / Atomic|                  |
                  /        +------------------+
        Choreo  v
  Ratings: Coupling=Low | Complexity=Low | Responsiveness=High | Scale=High
```

#### Figure 12-21 (p. 371) — Saga Finite State Machine for Problem Ticket Lifecycle

- **What it shows:** A directed state-transition diagram (PDF p. 371) tracing START -> CREATED -> ASSIGNED -> ACCEPTED, branching from ACCEPTED to either REASSIGN (looping back to ASSIGNED) or COMPLETED, and branching from COMPLETED to either CLOSED or NO_SURVEY (which retries asynchronously until reaching CLOSED).
- **Key insight:** Explicitly modeling error states (REASSIGN, NO_SURVEY) lets the orchestrator keep forward progress and responsiveness without brittle compensating rollbacks.

```text
  (START) --> [CREATED] --> [ASSIGNED] <--------+
                                |               |
                                v               |
                            [ACCEPTED] --> [REASSIGN]
                                |
                                v
                            [COMPLETED] --> [NO_SURVEY] (async retry)
                                |               |
                                +-------+-------+
                                        v
                                    (CLOSED)
```

### Worked Practical Examples

#### Saga State Table + @Saga Metadata Annotation for Impact Discovery

- **Scenario:** Multiple teams maintain services participating in overlapping Sysops Squad sagas (NEW_TICKET, CANCEL_TICKET, UNSUBSCRIBE) and need deterministic state transitions plus fast blast-radius discovery before changing a service.
- **Implementation:** Implement the ticket workflow as a Fairy Tale / Parallel Saga backed by an explicit state transition table (Table 12-10), annotate every participating service entrypoint with @Saga (Examples 12-1 & 12-3), and run a CI/CLI code-walker (`sagatool.sh NEW_TICKET -services`) to list all affected services.

```text
// Example 12-1 & 12-3: Declarative Saga Membership Annotations (Java)
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
public @interface Saga {
  Transaction[] value();
  enum Transaction { NEW_TICKET, CANCEL_TICKET, NEW_CUSTOMER, UNSUBSCRIBE }
}

@ServiceEntrypoint
@Saga({ Transaction.NEW_TICKET, Transaction.CANCEL_TICKET })
public class TicketServiceAPI { /* ... */ }

@ServiceEntrypoint
@Saga(Transaction.NEW_TICKET)
public class SurveyServiceAPI { /* ... */ }

// CLI Impact Query:
// $ ./sagatool.sh NEW_TICKET -services
// -> Ticket Service, Assignment Service, Routing Service, Survey Service
```

- **Outcome:** Developers immediately know which sagas and peer services require regression testing before touching an endpoint, while forward-recovery states prevent expert-blocking rollbacks.

### How to Apply

1. Question whether true atomic consistency is genuinely required by the business (apply the Starbucks Two-Phase-Commit test); if not, pick Eventual Consistency.
2. Select the saga pattern from the 8-pattern matrix matching workflow complexity and scale: default to Fairy Tale(seo) or Parallel(aeo) for complex flows, Time Travel(sec) or Anthology(aec) for linear high-scale flows, and avoid Horror Story(aac) / Fantasy Fiction(aao).
3. Draw the full Finite State Machine and state-transition table including every error, retry, and manual-escalation state.
4. If compensating updates are unavoidable (Epic Saga), design idempotency, handle compensation failures explicitly, and verify no irreversible downstream side effects occur before commit.
5. Tag every participating service entrypoint with @Saga metadata annotations and automate saga-membership reporting in CI.

- **Where to use:** Any multi-service distributed transaction spanning separate databases where partial failure must be handled cleanly.
- **When to avoid:** Avoid distributed sagas altogether if the participating services can simply be consolidated into one service with a local ACID transaction (Chapter 7 Integrator).
- **Verification check:** Every saga has a documented pattern classification (sao/seo/aeo/aec/etc.), a complete state-transition table with failure/retry states, chaos-tested mid-flight failure handling, and up-to-date @Saga annotations.

### Engineering Trade-Offs

- **Atomic Compensating Updates (Epic Saga) vs. Eventual State Machine (Fairy Tale / Parallel Saga)** Compensating updates aim to restore all stores to prior state for clean restart, but suffer no isolation, leaked side effects, compensation failures, and poor user responsiveness. State-machine eventual consistency delivers fast responsiveness and isolates users from peripheral errors, at the cost of temporary cross-service inconsistency until async repair converges.
- **Fairy Tale Saga(seo) vs. Parallel Saga(aeo) vs. Anthology Saga(aec)** Fairy Tale(seo) has the lowest complexity (sync + orchestrator + eventual) with solid scale; Parallel(aeo) trades modest async complexity for high responsiveness and scale on complex workflows; Anthology(aec) delivers maximum scale/elasticity and minimum coupling, but high complexity if error handling is nontrivial.

### Consolidated Matrix of All Eight Transactional Saga Patterns (Tables 12-1 to 12-9 & 15-2)

| Saga Pattern | Comm / Consist / Coord | Coupling / Complexity | Resp-Avail / Scale-Elast | Verdict / Best Fit |
| --- | --- | --- | --- | --- |
| Epic Saga(sao) | Sync / Atomic / Orch | Very High / Low | Low / Very Low | Traditional compensating saga; avoid if eventual consistency works |
| Phone Tag Saga(sac) | Sync / Atomic / Choreo | High / High | Low / Low | Rare; only simple workflows with easy idempotent retries |
| Fairy Tale Saga(seo) | Sync / Eventual / Orch | High / Very Low | Medium / High | Pragmatic sweet spot: simplest orchestrated eventual consistency |
| Time Travel Saga(sec) | Sync / Eventual / Choreo | Medium / Low | Medium / High | One-way Pipes & Filters / bulk ingestion; on-ramp to Anthology |
| Fantasy Fiction(aao) | Async / Atomic / Orch | High / High | Low / Low | Anti-pattern trap: async races + atomic locks -> use Parallel(aeo) |
| Horror Story(aac) | Async / Atomic / Choreo | Medium / Very High | Low / Medium | Worst anti-pattern: out-of-order async rollbacks -> use Anthology(aec) |
| Parallel Saga(aeo) | Async / Eventual / Orch | Low / Low | High / High | Champion for complex workflows needing high scale & responsiveness |
| Anthology Saga(aec) | Async / Eventual / Choreo | Very Low / High | High / Very High | Peak scale & elasticity for simple, linear, high-throughput flows |

### Anti-Patterns & AI-Era Traps

- The Horror Story(aac) Optimization Trap: Trying to speed up a slow Epic Saga by blindly switching to async + choreography while keeping atomic rollback requirements.
- Assuming Compensations Always Succeed: Failing to handle compensation errors or side effects already emitted to downstream queues/analytics.
- Treating Peripheral Steps as Atomic Blockers: Failing an expert's ticket completion just because a post-repair customer survey service is temporarily down.
- LLM Trap — Naive 'Try/Catch Distributed Rollback' Code: AI coding agents frequently generate sequential `try { step1(); step2(); step3(); } catch { undo2(); undo1(); }` blocks across remote services without persisted state machines, idempotency keys, or compensation-failure recovery.

### Big-Picture Connections

- **pragmatic-programmer** (State Machines & Crash-Safe Concurrency): Applies Pragmatic Programmer's advocacy of explicit state tables/machines to tame partial failures and concurrency across distributed services.
- **fundamentos-arq** (Microservices Distributed Transactions & Eventual Consistency): Expands FSA2's introductory saga discussion into a complete 8-pattern taxonomy with state-machine design and failure-mode analysis.

