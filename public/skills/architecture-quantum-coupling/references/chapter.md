# Reference Chapters for `architecture-quantum-coupling`

## Ch. 2: Discerning Coupling in Software Architecture

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** I · Pulling Things Apart
- **Pages:** pp. 25–44 (PDF pp. 43–62)
- **Focus:** Architecture Quanta & Coupling
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#discerning-coupling

> **Core idea:** Coupling is not inherently evil—'the dosage makes the poison.' The Architecture Quantum separates static coupling (operational wiring required to bootstrap) from dynamic coupling (runtime interaction across the 3D space of Communication, Consistency, and Coordination), exposing hidden coupling points that collapse distributed architectures into a single quantum.

### Section-by-Section Map

- **2.1 · Untangling Forces: Three-Step Trade-Off Framework:** Generic advice to 'decouple everything' produces useless systems where nothing can talk. Like untangling a braid (Figure 2-1), architects must apply a 3-step trade-off framework: (1) find what parts are entangled together, (2) analyze how they are coupled, and (3) assess trade-offs by determining the impact of change on interdependent systems.
  - Coupling is poison only in the wrong dosage (Paracelsus); the goal is appropriate coupling, not zero coupling.
  - Microservices amplify complexity because bounded contexts move data integrity and transactionality into architectural scope.
  - Always untangle entangled dimensions before attempting to evaluate trade-offs.
- **2.2 · Architecture Quantum: Independently Deployable & High Functional Cohesion:** An architecture quantum is an independently deployable artifact with high functional cohesion, high static coupling, and synchronous dynamic coupling. Independent deployability defines a common boundary shared by architects, developers, and operations—and crucially includes databases and operational dependencies. High functional cohesion aligns structurally with DDD's bounded context so a single giant monolith does not falsely masquerade as a cohesive quantum.
  - Quantum (singular) / Quanta (plural) defines the exact scope of operational architecture characteristics (scalability, elasticity, fault tolerance).
  - A shared database with an independent deployment cadence breaks independent deployability.
  - An architecture quantum translates DDD's bounded context into concrete operational and coupling boundaries.
- **2.3 · High Static Coupling Across Architecture Topologies:** Static coupling captures everything required to bootstrap a quantum—OS, runtime, frameworks, libraries, message broker presence, databases, and tightly coupled UIs. Monoliths, Service-Based Architectures (shared DB), mediated EDAs (central orchestrator + shared DB), broker EDAs with a single DB, and even microservices behind a tightly coupled monolithic UI all collapse to a quantum of 1. Multiple quanta emerge only when services isolate data stores and adopt decoupled UI patterns like micro-frontends.
  - Static quantum question: 'What wiring/dependencies must be present to bootstrap this service from scratch?'
  - A shared database between a legacy monolith and new microservices fuses both systems into a single quantum.
  - Micro-frontends emit UI components per service onto a canvas, preserving independent quanta end-to-end.
- **2.4 · Dynamic Quantum Coupling & the 3D Intersection Matrix:** Dynamic coupling governs how quanta call one another at runtime along three interlocking axes: Communication (synchronous vs. asynchronous), Consistency (atomic vs. eventual), and Coordination (orchestrated vs. choreographed). Because synchronous calls temporarily entangle operational characteristics like elasticity across quanta (as Addison shows Austen with Ticketing vs. Assignment), these 3 binary dimensions form a 3D cube of 8 distinct distributed workflow patterns (from Epic Saga(sao) with very high coupling to Anthology Saga(aec) with very low coupling).
  - Synchronous calls temporarily entangle operational characteristics (latency, elasticity, availability) of caller and callee.
  - Asynchronous queues act as shock absorbers allowing caller and callee to scale elastically at different rates.
  - Communication, Consistency, and Coordination cannot be chosen independently—they exert gravitational pull on one another.

### Theoretical Foundation

Meilir Page-Jones's classic distinction between static and dynamic coupling becomes razor-sharp when elevated to distributed systems via the Architecture Quantum. Static coupling maps compile-time and bootstrap dependencies—shared libraries, runtime platforms, container manifests, message broker presence, shared schemas, and monolithic UIs. Teams routinely deploy dozens of microservices only to discover they still suffer monolithic release lockstep and blast radius because a shared database or tightly coupled frontend reduces the entire system's static quantum count to one.

Even when static coupling is cleanly separated into multiple quanta, runtime communication introduces dynamic quantum coupling. Suppose a Ticketing quantum needs 10x the elasticity of an Assignment quantum. If Ticketing calls Assignment synchronously, Assignment's throughput ceiling immediately throttles Ticketing, temporarily fusing their operational envelopes during the call. Switching to asynchronous messaging restores operational independence, but shifts complexity into consistency and error handling.

Dynamic coupling therefore occupies a three-dimensional decision space: Communication (synchronous vs. asynchronous), Consistency (atomic vs. eventual), and Coordination (orchestrated vs. choreographed). Each corner of this 2x2x2 space defines a concrete distributed pattern with a predictable coupling intensity—from Epic Saga(sao) at the maximally coupled origin to Anthology Saga(aec) at the maximally decoupled extreme—providing architects a shared vocabulary instead of hand-waving about 'loose coupling.'

### Principles & Heuristics

- **Measure Quanta, Not Just Container Count:** Count independent architecture quanta by tracing every static dependency (databases, central orchestrators, shared UIs, brokers) required to bootstrap and deploy a service independently. *(Deploying 20 services against 1 shared database or 1 monolithic frontend still yields a quantum of 1, giving you distributed latency without independent architecture characteristics.)*
- **Decouple Operational Envelopes with Asynchronous Buffers:** When two quanta require radically different scalability, elasticity, or fault-tolerance profiles, avoid synchronous calls between them and use asynchronous queues as operational buffers. *(Synchronous calls temporarily entangle two quanta at runtime, dragging the faster/more resilient service down to the slowest/least available dependency.)*

### Inspected Diagrams & Visual Models

#### Figure 2-8 & Figure 2-9 (p. 55) — Tightly Coupled UI (Quantum = 1) vs. Micro-Frontend Architecture (Multiple Quanta)

- **What it shows:** Figure 2-8 (PDF p. 54) shows 8 microservices with separate databases collapsed into a single quantum because one monolithic UI synchronously depends on all of them through an API layer. Figure 2-9 (PDF p. 55) shows a micro-frontend canvas where each vertical slice (UI widget + backend service + database) forms its own independent quantum.
- **Key insight:** Backend microservices alone do not guarantee independent quanta if a monolithic frontend or shared integration database (Fig 2-10, p. 56) re-couples them.

```text
COLLAPSED TO 1 QUANTUM (Fig 2-8)       MICRO-FRONTEND QUANTA (Fig 2-9)
+---------------------------------+    +--- UI Canvas ----------------+
| [ Monolithic Web UI ]           |    | [UI-A]   [UI-B]   [UI-C]     |
|           | (sync)              |    +---|--------|--------|--------+
|    [ API Gateway ]              |        |        |        |
|    /      |      \              |    +---v---+ +---v---+ +---v---+
| [SvcA]  [SvcB]  [SvcC]          |    | Svc A | | Svc B | | Svc C |
| [DB-A]  [DB-B]  [DB-C]          |    | DB-A  | | DB-B  | | DB-C  |
+---------------------------------+    +-------+ +-------+ +-------+
  Single Quantum = 1                     Q1        Q2        Q3
```

#### Figure 2-13 (p. 59) — The Three-Dimensional Space of Dynamic Quantum Coupling

- **What it shows:** A 3D coordinate system (PDF p. 59) plotting the three entangled runtime forces: Communication (vertical: Synchronous at origin -> Asynchronous upward), Consistency (horizontal: Atomic at origin -> Eventual rightward), and Coordination (depth: Orchestrated at origin -> Choreographed outward), paired with Table 2-1 naming all 8 intersections.
- **Key insight:** Every distributed workflow sits at a specific intersection of Communication, Consistency, and Coordination; moving away from the origin lowers coupling while increasing coordination and consistency complexity.

```text
        Communication
            ^ Asynchronous (Low operational entanglement)
            |
            |    [Fantasy Fiction (aao)] -------- [Parallel (aeo)]
            |   /                                /
            |  [Horror Story (aac)] ------------ [Anthology (aec)]
            |
            +------------------------------------> Consistency
           / (Origin: Sync, Atomic, Orch)          Eventual
          /    [Epic Saga (sao)] ---------------- [Fairy Tale (seo)]
         /    /
        v    [Phone Tag (sac)] ------------------ [Time Travel (sec)]
  Coordination: Choreographed
```

### Worked Practical Examples

#### Defensive Static Quantum Mapping & Async Buffering in Sysops Squad

- **Scenario:** Penultimate Electronics wants to analyze change blast radius across services and prevent Ticketing (which experiences 10x traffic bursts) from freezing when calling Assignment.
- **Implementation:** First, automate static quantum discovery by parsing container manifests, Maven POMs, NPM lockfiles, and database connections, combined with observability call graphs. Second, decouple Ticketing -> Assignment using an asynchronous message queue so Ticketing can scale elastically without blocking on Assignment.

```text
STATIC QUANTUM AUDIT (Bootstrap Requirements)
  Service: Ticketing
  ├── Runtime/Build: JVM 17 + Spring Boot + 18 POM deps
  ├── Persistence:   Postgres (ticket_db)  <-- Must be isolated for Q > 1
  └── Infra Wiring:  RabbitMQ broker presence (static dep)

DYNAMIC COUPLING FIX (10x Elasticity Mismatch)
  BAD (Sync - Entangled Elasticity):
    [Ticketing x10 burst] ===HTTP/gRPC (blocks)===> [Assignment x1] -> TIMEOUT/FREEZE

  BETTER (Async - Buffered Elasticity):
    [Ticketing x10 burst] --enqueue--> ((ticket.assign.q)) --consume--> [Assignment x1]
    [Ticketing] <--async callback/event-- ((ticket.assigned.q)) <--------+
```

- **Outcome:** Teams gain a clear risk-mitigation map for testing scope, and Ticketing absorbs sudden customer spikes even when Assignment processes backlogs at a slower steady pace.

### How to Apply

1. Inventory every static dependency needed to bootstrap each service (libraries, DBs, brokers, UIs, central orchestrators).
2. Draw architecture quantum boundaries around shared coupling points; verify if your 'microservices' actually have Quantum > 1.
3. Map runtime calls between quanta and compare operational profiles (elasticity, scalability, availability) on both ends.
4. Classify each distributed workflow across the 3D dynamic coupling matrix (Communication x Consistency x Coordination).
5. Replace synchronous cross-quantum calls with asynchronous messaging wherever operational envelopes diverge significantly.

- **Where to use:** Evaluating candidate distributed architectures, auditing legacy monolith-to-microservice migrations, and diagnosing cascading latency or release lockstep across services.
- **When to avoid:** Do not force Quantum > 1 (splitting DBs and building micro-frontends) if your product does not actually need distinct operational characteristics or independent deployment cadences per domain.
- **Verification check:** Each claimed quantum can be booted, tested, deployed, and scaled independently in a staging environment without deploying sibling services or running shared schema migrations.

### Engineering Trade-Offs

- **Single Quantum (Monolith / Service-Based) vs. Multiple Quanta (Microservices + Micro-Frontends)** Single-quantum systems preserve ACID transactions, simpler deployment, and low operational overhead, but force uniform scalability, fault tolerance, and release cadence across the whole system. Multiple quanta unlock tailored operational profiles and team autonomy at the cost of distributed data, eventual consistency, and contract governance.
- **Synchronous vs. Asynchronous Cross-Quantum Communication** Synchronous calls simplify control flow, error reporting, and transactional semantics, but couple latency, availability, and elasticity across quanta. Asynchronous messaging isolates operational characteristics and absorbs traffic bursts, but complicates debugging, ordering, and error compensation.

### Architecture Styles & Static Quantum Count (Chapter 2)

| Architecture Topology | Primary Static Coupling Points | Quantum Count | Operational Implication |
| --- | --- | --- | --- |
| Layered / Modular Monolith | Single deployment unit + single database | Always 1 | Uniform scalability, blast radius, and deployment cadence |
| Service-Based Architecture | Separate coarse-grained services sharing 1 monolithic DB | 1 | Easier domain deployment, but DB changes still couple services |
| Mediated EDA / Broker EDA (Shared DB) | Central mediator and/or single shared relational database | 1 | Async messaging helps runtime, but static coupling remains holistic |
| Microservices + Monolithic UI | Isolated DBs per service, but 1 tightly coupled frontend | 1 | Frontend becomes the bottleneck and single failure/coupling point |
| Microservices + Micro-Frontends / Isolated EDA | Isolated service + DB + UI slice; async inter-quantum events | Multiple (N) | Independent operational characteristics (scale, elasticity, availability) per quantum |

### Anti-Patterns & AI-Era Traps

- Decoupling Absolutism: Splitting everything maximally without considering dynamic coupling cost, creating chatty distributed workflows.
- Shared Integration Database: Connecting new microservices to a legacy monolith's database and claiming they are independent quanta.
- Monolithic Frontend Blindspot: Building 15 backend microservices behind one tightly coupled SPA that synchronously calls all of them to render a screen.
- LLM Trap — Defaulting to Sync HTTP Chains: AI coding agents frequently wire new services together with direct synchronous REST/fetch calls by default, silently entangling elasticity and availability across quanta.

### Big-Picture Connections

- **fundamentos-arq** (Architecture Styles & Quantum Mechanics): Extends FSA2's catalog of architecture styles (monolithic, service-based, EDA, microservices) by formally separating static and dynamic quantum coupling.
- **philosophy-design** (Complexity, Dependencies & Information Hiding): APOSD defines dependency as a root cause of code complexity; SAHP scales that same lens to static/dynamic dependencies across independently deployed architecture quanta.

---

## Ch. 6: Pulling Apart Operational Data

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** I · Pulling Things Apart
- **Pages:** pp. 131–184 (PDF pp. 149–202)
- **Focus:** Operational Data Decomposition & Polyglot DBs
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#pulling-apart-operational-data

> **Core idea:** Breaking apart a monolithic database is harder and riskier than splitting application code; justify it by balancing six Data Disintegrators against two Data Integrators, execute a controlled five-step Data Domain migration with DBAs, and leverage the split to match each domain to the best-fit database among eight operational database types.

### Section-by-Section Map

- **6.1 · Data Disintegrators (6 Drivers) vs. Data Integrators (2 Drivers):** Data Disintegrators justify splitting a shared database: (1) Change control—avoiding coordinated lockstep deploys and 'forgotten services' broken by column drops/renames by wrapping schemas behind service contracts (database abstraction); (2) Connection management—preventing connection pool saturation (e.g., 50 services x 10 connections x 2 instances = 1,000 connections vs. 200 in the monolith) via even/variable connection quotas; (3) Scalability—scaling DB load and connection ceilings alongside services; (4) Fault tolerance—eliminating a single point of failure; (5) Architectural quanta—creating independent quanta; and (6) Database type optimization (polyglot persistence). Opposing these are two Data Integrators: Data relationships (foreign keys, views, triggers, stored procedures that must be severed across boundaries) and Database transactions (single-unit-of-work ACID commits).
  - Bounded-context JSON/API contracts insulate callers from internal column renames or drops.
  - Connection waits manifest as timeouts and tripped circuit breakers; govern shared DBs with monitored connection quotas.
  - Never split a database without involving Data Architects and DBAs early with production evidence.
- **6.2 · The Five-Step Process for Decomposing Monolithic Data:** Using the soccer-ball metaphor (Figure 6-18), related tables, FKs, triggers, and views stay intact inside each white hexagon (a Data Domain, mapped 1:1 to a logical DB schema) while cross-hexagon dependencies are severed. The 5 steps proceed safely: (1) Analyze database and create Data Domains (Sysops Squad maps 24 tables into 6 domains: Customer, Survey, Payment, Profile, Knowledge Base, Ticketing); (2) Assign tables to domain schemas (ALTER SCHEMA TRANSFER, optional temporary synonyms for dependency visibility, and removing cross-domain views like v_customer_contract); (3) Separate database connections so services access only their own schema and call peer services for external data—reaching 'data sovereignty per service'; (4) Move schemas to separate physical database servers via backup-and-restore (with downtime) or replication (zero downtime, higher coordination); (5) Switch connections over and drop legacy schemas.
  - Step 3 (eliminating cross-schema queries and moving integration to the service layer) is the hardest step and establishes data sovereignty.
  - A service should never connect to multiple databases or schemas.
  - Separate schemas on one DB server still form a single architecture quantum until moved to independent servers (Steps 4–5).
- **6.3 · Selecting Among Eight Operational Database Types:** To navigate the Paradox of Choice, the chapter scores eight database families across seven criteria (learning curve, data modeling, scalability/throughput, availability/partition tolerance, consistency, maturity/SQL/community, and read/write priority): Relational (ACID, balanced, vertical scale), Key-Value (aggregate-oriented hash lookups, tunable quorum), Document (JSON/XML aggregates with secondary indexes, forgiving modeling, implicit schema), Column Family (wide rows, SSTables/commit logs, high write volume, tunable consistency), Graph (explicit directional edges, fast multi-hop reads, hard to shard), NewSQL (horizontal multi-active SQL + ACID, e.g., CockroachDB/VoltDB), Cloud Native (managed Snowflake/Redshift/Datomic, elastic scale traded against price/vendor lock-in), and Time-Series (append-only timestamped metrics with clean tags, e.g., InfluxDB/Timescale).
  - NoSQL 'schema-less' is a myth—the schema is merely implicit and pushed into application code.
  - Aggregate-oriented stores (Key-Value, Document, Column Family) accelerate cluster distribution and reduce joins, but make cross-aggregate analytics harder.
  - In graph databases, edge direction is semantically critical and changing relationship types later is expensive.
- **6.4 · Sysops Squad Saga: Polyglot Survey Migration (Single vs. Split Document Aggregate):** After proving to Dana that Marketing suffers multi-day delays whenever relational survey tables change and break UI rendering, the team evaluates migrating Survey to a JSON Document database. They model two options: Single Aggregate (questions embedded inside each survey JSON -> single GET, trivial UI rendering, but duplicating shared questions across only 5 survey types) vs. Multiple Aggregates with References (zero question duplication, but multiple lookups and harder UI aggregation). They choose Single Aggregate and record an ADR explicitly accepting multi-document updates when common questions change.
  - Justify polyglot persistence through business pain (e.g., Marketing's survey agility), not developer novelty.
  - Model concrete document aggregate alternatives side-by-side to weigh read/UI simplicity against write duplication.

### Theoretical Foundation

Splitting an operational database is the highest-risk phase of monolith decomposition because business data outlives applications and carries tight structural couplings (foreign keys, views, triggers, stored procedures). Architects must never default to 'database-per-service' blindly; instead, they weigh six Data Disintegrators (change control, connection management, scalability, fault tolerance, architectural quanta, database type optimization) against two Data Integrators (data relationships and ACID transactions). Even before splitting servers, wrapping a database inside a bounded-context service contract decouples consumers from physical schema evolution—letting a service drop or rename columns without breaking callers.

When disintegrators win, the Five-Step Process transforms a high-risk big-bang cutover into a controlled evolutionary sequence built around Data Domains (logical schemas grouping tightly related tables, akin to hexagons on a soccer ball). Keeping intra-domain FKs intact while systematically severing cross-domain views and connections (Step 3) achieves data sovereignty per service before touching physical hardware. Only after service-level boundaries are clean do DBAs replicate schemas onto separate servers (Steps 4–5), completing the transition to independent architecture quanta.

Independent operational databases unlock polyglot persistence—choosing specialized engines (Relational, Key-Value, Document, Column Family, Graph, NewSQL, Cloud Native, Time-Series) tailored to each domain's access pattern, consistency model, and scalability profile. Yet polyglot freedom introduces operational overhead, hiring/learning costs, and implicit-schema discipline, requiring clear business justification and aggregate boundary modeling before introducing any new database family.

### Principles & Heuristics

- **Enforce Data Sovereignty via Bounded-Context Contracts:** Never allow a service to reach directly into another domain's schema or connect to multiple databases; access external domain data strictly through the owning service's contract. *(Contracts abstract physical table structures so internal schema migrations do not break forgotten downstream services.)*
- **Separate Logical Data Domains Before Physical Database Servers:** Follow the 5-step sequence: group tables into schemas, sever cross-schema queries and views in code first, and only then replicate schemas onto independent servers. *(Validating service-level isolation on a single database server de-risks cutover and avoids downtime or broken joins during physical server splits.)*

### Inspected Diagrams & Visual Models

#### Figure 6-17 (p. 169) — Five-Step Process for Decomposing a Monolithic Database

- **What it shows:** A linear five-stage pipeline (PDF p. 169): (1) Analyze database and create data domains -> (2) Assign tables to data domains -> (3) Separate database connections to data domains -> (4) Move schemas to separate database servers -> (5) Switch over to independent database servers.
- **Key insight:** Logical separation (Steps 1–3) precedes physical separation (Steps 4–5), letting application teams and DBAs iterate safely without a big-bang rewrite.

```text
[Step 1] Analyze DB & Create Data Domains (group related tables/FKs)
    |
    v
[Step 2] Assign Tables to Domain Schemas (ALTER SCHEMA, drop cross-domain views)
    |
    v
[Step 3] Separate DB Connections (1 schema/service -> Data Sovereignty!)
    |
    v
[Step 4] Move Schemas to Separate DB Servers (Backup/Restore or Replication)
    |
    v
[Step 5] Switch Over & Drop Legacy Schemas (Multiple Quanta + Polyglot Ready)
```

#### Figure 6-25 (p. 181) — Relational Database Rating Card (7 Adoption Criteria Benchmark)

- **What it shows:** Shows the standardized 7-row evaluation card used across all 8 database families (PDF p. 181): Relational scores Learning 4★, Data Modeling 3★, Scalability/Throughput 2★, Availability/Partition Tolerance 1★, Consistency 5★, Language/Maturity/SQL/Community 4★, and Balanced Read/Write priority.
- **Key insight:** No database scores 5 stars on every axis—polyglot selection is explicitly trading RDBMS consistency/maturity against horizontal scalability, partition tolerance, or specialized query shapes.

```text
+--------------------------------------+-------------------+
| RDBMS Adoption Characteristic        | Rating (out of 5) |
+--------------------------------------+-------------------+
| Ease of learning                     | ★★★★☆ (4/5)       |
| Ease of data modeling                | ★★★☆☆ (3/5)       |
| Scalability / throughput             | ★★☆☆☆ (2/5)       |
| Availability / partition tolerance   | ★☆☆☆☆ (1/5)       |
| Consistency (ACID)                   | ★★★★★ (5/5)       |
| Maturity / SQL / community           | ★★★★☆ (4/5)       |
| Read / Write priority                | [Read ---^--- Write] Balanced |
+--------------------------------------+-------------------+
```

### Worked Practical Examples

#### Severing Cross-Domain Views & Migrating Survey to Single-Aggregate JSON

- **Scenario:** In Sysops Squad, payment.v_customer_contract joins across the Payment and Customer data domains, while Marketing needs rapid changes to customer surveys currently trapped in normalized relational tables.
- **Implementation:** Step 2 removes the cross-domain join from payment.v_customer_contract (delegating customer_name lookup to the Customer Service API). After splitting the Survey domain, embed questions inside a single JSON survey document (Example 6-3) to eliminate UI join complexity.

```text
-- Step 2: Remove cross-domain join from Payment view (Ex 6-1 -> Ex 6-2)
CREATE OR ALTER VIEW [payment].[v_customer_contract] AS
SELECT billing.customer_id, contract.contract_start_date,
       contract.contract_duration, billing.billing_date, billing.billing_amount
FROM payment.contract AS contract
INNER JOIN payment.billing AS billing ON contract.contract_id = billing.contract_id
WHERE contract.auto_renewal = 0;
-- Note: Payment Service now calls Customer Service for customer_name.

// Polyglot Survey Single-Aggregate JSON Document (Ex 6-3)
{
  "survey_id": "19999",
  "created_date": "Dec 28 2021",
  "questions": [
    { "question_id": "50001", "question": "Rate the expert", "answer_type": "Option", "order": "2" },
    { "question_id": "50000", "question": "Did the expert fix the problem?", "answer_type": "Boolean", "order": "1" }
  ]
}
```

- **Outcome:** Payment schema evolves independently without breaking on Customer table changes, and Marketing ships survey changes in hours instead of multi-day UI/DB release cycles.

### How to Apply

1. Co-evaluate the 6 Data Disintegrators vs. 2 Data Integrators with DBAs and Data Architects using live metrics (connection waits, lock contention, schema blast radius).
2. Map all tables, FKs, views, triggers, and stored procedures into cohesive Data Domains (soccer-ball hexagons).
3. Move tables into domain-aligned schemas and eliminate cross-domain views/triggers/synonyms by shifting integration to service APIs (Steps 1–3).
4. Replicate or restore domain schemas onto independent physical database servers and cut over connections (Steps 4–5).
5. Evaluate polyglot database types only where a clear business driver justifies operational diversity, modeling aggregate boundaries before migrating.

- **Where to use:** Monolithic operational databases suffering schema change lockstep, connection exhaustion, reporting-vs-OLTP contention, single-point-of-failure outages, or mismatched data models.
- **When to avoid:** Avoid splitting an operational database when cross-table ACID transactions and tight referential integrity dominate and a single shared database comfortably meets scale and availability SLAs (e.g., early Service-Based Architecture).
- **Verification check:** Zero services connect to more than one database/schema, zero cross-domain views/FKs/synonyms remain, and connection pool metrics show zero saturation under peak scaling.

### Engineering Trade-Offs

- **Backup-and-Restore vs. Live Replication When Moving Schemas to New Servers (Step 4)** Backup-and-restore is operationally simple and predictable, but requires a maintenance downtime window. Live replication achieves near-zero downtime cutover, but demands complex replication setup, drift verification, and tighter team coordination.
- **Single-Aggregate Embedded Document vs. Split Referenced Documents in NoSQL** Single-aggregate documents give single-GET read speed and effortless UI rendering, but duplicate shared child entities across documents (multiplying update effort). Split referenced aggregates eliminate duplication, but reintroduce client-side joins and multi-query latency.

### Comparison of All Eight Operational Database Types (Chapter 6)

| Database Type | Core Model & Examples | Top Strengths | Primary Trade-Offs / Watchouts |
| --- | --- | --- | --- |
| Relational (RDBMS) | Tables/rows/SQL (PostgreSQL, Oracle, SQL Server, MySQL) | ACID consistency (5★), mature SQL/ecosystem, balanced R/W | Vertical scaling limits, low partition tolerance (1★), rigid schema changes |
| Key-Value | Hash-table key->blob (DynamoDB, Redis, Riak KV) | Ultra-fast key lookups, horizontal scale, tunable quorum | Query by key only (no joins/WHERE); aggregate changes rewrite whole value |
| Document | JSON/XML trees (MongoDB, Couchbase, DocumentDB) | Forgiving aggregate modeling, secondary indexes, great for read-heavy UIs | Implicit schema burden in app code; sharding key & cluster complexity |
| Column Family | Wide sparse rows/SSTables (Cassandra, Scylla) | Massive write throughput, horizontal scale, built-in 3x replication | Steep modeling/row-key learning curve; tunable eventual consistency trade-offs |
| Graph | Nodes + directional edges (Neo4j, TigerGraph; Cypher/Gremlin) | Fast multi-hop relationship traversal, ACID, built-in graph algorithms | Steep modeling curve, hard to shard writes, changing edge types is expensive |
| NewSQL | Distributed multi-active SQL (CockroachDB, VoltDB, SingleStore) | Horizontal scale + HA with familiar SQL & strong ACID | Sharding/geo-placement design complexity; narrower ecosystem than classic RDBMS |
| Cloud Native | Managed cloud storage/compute (Snowflake, Redshift, Datomic, CosmosDB) | Zero-hardware elastic scale, low DBA toil, instant experimentation | Usage-based cost surprises, cloud vendor lock-in, niche models (e.g., Clojure/Datomic) |
| Time-Series | Append-only timestamped tags (InfluxDB, TimescaleDB, Timestream) | Optimized for time-window analytics, IoT, observability & state history | Not general-purpose; append-only paradigm requires unlearning UPDATE/DELETE |

### Anti-Patterns & AI-Era Traps

- Leaving Synonyms Permanently: Creating cross-schema DB synonyms in Step 2 and never removing them in Step 3, keeping hidden database coupling alive forever.
- Multi-Database Service Connections: Letting one microservice open direct JDBC/SQL connections to two different domain databases.
- Unmonitored Connection Pools Under Autoscaling: Scaling service pods horizontally against a shared RDBMS until connection pools exhaust and trip circuit breakers.
- LLM Trap — Generating Cross-Schema SQL Joins or Assuming 'Schema-less' Means No Validation: Coding agents often write convenience JOINs across bounded-context tables or emit untyped MongoDB/JSON writes without schema versioning, breaking data sovereignty and causing silent runtime deserialization crashes.

### Big-Picture Connections

- **fundamentos-arq** (Bounded Contexts & Architecture Quanta): Operationalizes how databases directly determine architecture quanta and why Service-Based Architecture defers DB splitting until justified.
- **pragmatic-programmer** (Decoupling & Designing for Change): Database abstraction via service contracts applies the Pragmatic Programmer's Law of Demeter and metadata-driven decoupling to persistence layers.

---

## Ch. 14: Managing Analytical Data

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** II · Putting Things Back Together
- **Pages:** pp. 381–398 (PDF pp. 399–416)
- **Focus:** Warehouse, Lake & Data Mesh
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#managing-analytical-data

> **Core idea:** Traditional Data Warehouses (ETL into centralized Star Schemas) and Data Lakes (ELT raw dumps) remain technically partitioned silos that strip domain context, create brittle pipelines, and risk PII exposure. Data Mesh brings domain-oriented decentralization to analytical data via four principles and the Data Product Quantum (DPQ)—a cooperative quantum communicating asynchronously with eventual consistency (Parallel/Anthology) and governed by embedded policy sidecars.

### Section-by-Section Map

- **14.1 · Previous Approaches: The Data Warehouse & The Data Lake:** Data Warehouses extract operational relational data, transform it proactively into denormalized Star Schemas (Facts + Dimensions), and load it for SQL BI reporting. Though centralized and isolated from OLTP load, warehouses suffer crippling integration brittleness (every domain schema change breaks ETL), extreme domain-knowledge partitioning, massive complexity, sync bottlenecks, and poor fit for ML. Data Lakes inverted 'transform-and-load' into 'load-and-transform' (dumping raw/columnar snapshots for data scientists on demand), improving ML suitability and reducing upfront ETL—but stayed centralized and technically partitioned, creating asset-discovery chaos, downstream data-quality bottlenecks, data staleness, and acute PII privacy exposure when unstructured datasets are combined.
  - Both Data Warehouses and Data Lakes are technically partitioned silos that strip data from its originating domain context.
  - Data Warehouse ETL couples operational schema evolution tightly to centralized transformation pipelines.
  - Data Lakes reduce upfront transformation but push discovery, quality, and PII compliance burdens downstream.
- **14.2 · Data Mesh: Four Sociotechnical Principles:** Coined by Zhamak Dehghani, Data Mesh applies microservices domain decoupling and service-mesh sidecar thinking orthogonally to analytical data via four principles: (1) Domain Ownership of Data—domains closest to originating or consuming data own and share it peer-to-peer without a central data team bottleneck; (2) Data as a Product—domains serve discoverable, understandable, timely, secure, high-quality analytical data via Data Product Quanta; (3) Self-Serve Data Platform—declarative creation, mesh-wide search/discovery, lineage, and knowledge graphs; (4) Computational Federated Governance—domain product owners + legal/security define global standards enforced automatically via platform-supplied policy sidecars embedded in every DPQ.
  - Data Mesh is sociotechnical: it shifts both architecture (decentralized DPQs) and organizational ownership (domain teams).
  - Federated governance avoids chaos by embedding automated compliance/PII/interoperability policy sidecars in every Data Product.
  - Self-serve platform abstractions keep domain teams from reinventing analytical plumbing.
- **14.3 · The Data Product Quantum (DPQ) & Quantum Coupling Rules:** A Data Product Quantum (DPQ) contains its own analytical code and data, acting as an operationally independent Cooperative Quantum adjacent to an operational microservice (Figure 14-1). Three DPQ archetypes exist: Source-Aligned (native) DPQ, Aggregate DPQ, and Fit-for-Purpose DPQ (custom BI/ML). Critically, from a dynamic coupling standpoint, a DPQ MUST communicate with its cooperating operational service asynchronously with eventual consistency—strictly Parallel Saga(aeo) or Anthology Saga(aec)—NEVER synchronously/transactionally, so analytical workloads never degrade operational SLAs.
  - A DPQ has tight contract coupling to its operational cooperator (same domain) and looser contract coupling to external analytical consumers.
  - Never put a DPQ inside an operational ACID transaction—always decouple via async + eventual consistency (Parallel/Anthology).
  - Data Mesh fits distributed microservices well, but struggles if analytical data must be 100% synchronously consistent with OLTP.
- **14.4 · Sysops Squad Saga: Experts Supply DPQ for ML Planning + Completeness Fitness Functions:** To forecast regional skill demand for hiring and training, Penultimate Electronics builds a Fit-for-Purpose ML data product—the Experts Supply DPQ (Figure 14-4)—consuming asynchronous streams from three upstream DPQs: Tickets DPQ (aggregate of ticket creation/completion DPQs), User Maintenance DPQ (daily expert profile snapshots), and Survey DPQ (customer satisfaction logs). Because partial daily data skews ML trends worse than missing days, Addison writes an ADR mandating 'complete daily snapshot or none' enforced by two fitness functions: (1) a timestamp-gap detector marking any day with a >1-minute message gap as exempt, and (2) Consumer-Driven Contract tests between Ticket DPQ and Experts Supply DPQ.
  - For ML trend models, clean omission of an incomplete day beats silently training on skewed partial snapshots.
  - Combine data-completeness monitors with Consumer-Driven Contracts to keep analytical DPQs resilient as operational domains evolve.

### Theoretical Foundation

Separating operational data (OLTP) from analytical data (OLAP) has historically been solved through centralized technical silos. Data Warehouses consolidated relational sources via proactive ETL into Star Schemas, creating severe schema-change brittleness and divorcing data from domain experts. Data Lakes swung to the opposite extreme—dumping raw data via reactive ELT—solving upfront transformation cost and enabling ML exploration, but leaving organizations with undocumented data swamps, stale pipelines, and dangerous PII aggregation risks.

Data Mesh resolves this tension by extending the same domain-oriented, sidecar-governed quantum thinking of modern microservices to the analytical plane. Its four sociotechnical pillars—Domain Ownership, Data as a Product, Self-Serve Data Platform, and Computational Federated Governance—preserve domain context and privacy rules at the source while enabling peer-to-peer analytical composition across Source-Aligned, Aggregate, and Fit-for-Purpose Data Product Quanta (DPQs).

Architecturally, a DPQ is a Cooperative Quantum coupled orthogonally to its operational service: operationally independent (communicating strictly via asynchronous Parallel or Anthology sagas so reporting/ML never threatens OLTP uptime), yet co-owned by the domain team and governed uniformly across the enterprise by platform-managed policy sidecars and Consumer-Driven Contract fitness functions.

### Principles & Heuristics

- **Preserve Domain Ownership Across Operational and Analytical Planes:** Keep analytical Data Products owned by the domain teams that understand the semantics and PII constraints, backed by a self-serve platform and automated policy sidecars. *(Eliminates central ETL team bottlenecks, domain-context loss, and accidental privacy violations common in centralized lakes/warehouses.)*
- **Decouple DPQs Asynchronously from Operational Transactions:** Always connect operational services to their cooperating DPQs using asynchronous, eventually consistent communication (Parallel or Anthology patterns), never synchronous ACID transactions. *(Guarantees that heavy analytical pipelines or DPQ outages never degrade latency, scalability, or availability of customer-facing operational services.)*

### Inspected Diagrams & Visual Models

#### Figure 14-1 (p. 409) — Structure of a Data Product Quantum (Cooperative Quanta)

- **What it shows:** Inside a single Domain boundary (PDF p. 409), two operationally independent Cooperative Quanta coexist: Service Alpha (domain code + operational DB) linked asynchronously (dotted arrow) to Alpha Data Product Quantum (analytical domain code + analytical DB), which exposes dashed-arrow ports to Data Product Aggregators and other DPQs.
- **Key insight:** Operational and analytical data live in separate quanta (isolating workloads and failure modes) while staying inside the same Domain ownership boundary.

```text
+--- Domain Boundary (Owned by Domain Team) ---------------------------+
|                                                                      |
|  <---(async/SQL)--- [ Alpha Data Product Quantum ] (Analytical)      |
|  (to Aggregator     | [domain analytical code]   |                   |
|   & other DPQs)     |       [Analytical DB]      |                   |
|                     +-------------+--------------+                   |
|                                   ^                                  |
|                Cooperative Quanta | (async + eventual consistency)   |
|                                   |                                  |
|                     +-------------+--------------+                   |
|                     | [ Service Alpha ]          | (Operational)     |
|                     | [domain OLTP code]         |                   |
|                     |       [Operational DB]     |                   |
|                     +----------------------------+                   |
+----------------------------------------------------------------------+
```

### Worked Practical Examples

#### Experts Supply ML Data Product Quantum + Automated Data Quality Fitness Functions

- **Scenario:** Penultimate Electronics' data scientists need daily regional skill-supply recommendations trained on tickets, expert profiles, and customer surveys without building fragile monolithic ETL jobs or skewing ML models with partial daily feeds.
- **Implementation:** Compose an aggregate/fit-for-purpose Experts Supply DPQ subscribing asynchronously to Tickets DPQ, User Maintenance DPQ, and Survey DPQ, governed by a complete-day-or-none ADR and two automated fitness functions (timestamp-gap monitor + Consumer-Driven Contract).

```text
DATA MESH TOPOLOGY — EXPERTS SUPPLY DPQ (Figure 14-4)
  [Tickets DPQ (Aggregate)] --------+
  [User Maintenance DPQ (Daily)] ---+--(async loose contracts)--> [Experts Supply DPQ]
  [Survey DPQ (Event log)] ---------+                             ├── ML Supply Model
                                                                  └── Policy Sidecar (PII/ACL)

AUTOMATED FITNESS FUNCTIONS (ADR p. 397):
  1. Complete Daily Snapshot Check:
     if (maxGapBetweenConsecutiveEvents(day) > 60_seconds) markDayAsExempt(day);
  2. Consumer-Driven Contract Test (in Ticket DPQ CI):
     Verify required ticket resolution fields remain intact as Ticket Domain evolves.
```

- **Outcome:** Data scientists receive reliable, privacy-compliant, ML-ready daily recommendations while operational ticketing teams evolve internal schemas fearlessly.

### How to Apply

1. Audit whether your architecture is monolithic/small (where a simple Warehouse or Lake may suffice) or distributed microservices with multiple domain teams (where Data Mesh pays off).
2. Establish the 4 pillars incrementally: assign Domain Data Product Owners, stand up self-serve discovery/storage tooling, and form a federated governance group with legal/security.
3. Attach Source-Aligned DPQs to operational services using strictly asynchronous, eventually consistent feeds (Parallel/Anthology).
4. Build Aggregate and Fit-for-Purpose DPQs for cross-domain BI and ML use cases using loose contracts.
5. Govern every DPQ with embedded platform policy sidecars (PII, access control), data-completeness monitors, and Consumer-Driven Contract tests.

- **Where to use:** Multi-domain distributed architectures and microservices organizations struggling with brittle central ETL pipelines, stale lakes, PII risk, and ML/BI agility bottlenecks.
- **When to avoid:** Avoid Data Mesh in small single-team monolithic startups lacking platform engineering capacity, or where strict real-time synchronous OLTP-to-OLAP consistency is mandatory.
- **Verification check:** Every DPQ is discoverable via the self-serve platform, decoupled asynchronously from OLTP transactions, enforces federated PII/ACL policies via sidecar, and passes data-completeness and CDC checks.

### Engineering Trade-Offs

- **Data Warehouse vs. Data Lake vs. Data Mesh** Data Warehouses excel at structured SQL BI over stable relational monoliths but break under rapid distributed schema evolution; Data Lakes accelerate raw ML ingestion at the cost of discovery/PII swamps; Data Mesh aligns analytical ownership with microservices domains and federated governance, at the cost of self-serve platform investment, DPQ contract coordination, and eventual consistency.
- **Exempting Incomplete Days vs. Training ML Models on Partial Analytical Snapshots** Exempting incomplete days prevents silent trend distortion in forecasting models, but degrades forecast accuracy if source outages cause too many exempt days—making completeness fitness functions essential.

### Analytical Data Architectures: Data Warehouse vs. Data Lake vs. Data Mesh (Chapter 14)

| Dimension | Data Warehouse | Data Lake | Data Mesh |
| --- | --- | --- | --- |
| Partitioning & Ownership | Centralized, technically partitioned (central BI/DBA team) | Centralized, technically partitioned (central data/lake team) | Decentralized, domain-partitioned (owned by domain teams) |
| Ingestion Paradigm | Proactive ETL -> single denormalized Star Schema | Reactive ELT -> raw / columnar snapshots transformed on demand | Cooperative DPQs served as products via async events/APIs |
| Microservices & ML Fit | Poor (brittle ETL breaks on schema changes; rigid for ML) | Moderate (good raw ML input, but discovery & quality suffer) | Excellent (native domain alignment for both BI and ML DPQs) |
| PII & Governance | Manual coordination across separated domain & warehouse teams | High PII risk when raw data is dumped and joined ad hoc | Computational federated governance via embedded policy sidecars |
| Primary Trade-Off | Integration brittleness, high cost, limited flexibility | Hard discovery, stale/untrusted pipelines, downstream cleansing | Requires self-serve platform, DPQ contracts & eventual consistency |

### Anti-Patterns & AI-Era Traps

- Running Analytical Queries Against Operational Microservice DBs: Freezing OLTP systems (just like Sysops Squad's daytime reports) or violating bounded contexts.
- Synchronously Coupling DPQs to Operational Transactions: Turning analytical updates into synchronous blockers that destroy OLTP availability.
- Dumping Uncatalogued Raw Data Into a Lake Without PII Governance: Creating a compliance-violating data swamp that nobody trusts.
- LLM Trap — Training/Evaluating AI Pipelines Directly on Live Operational Replicas Without Data Contracts: AI/ML agents wired directly to operational DB tables break silently on every upstream schema refactor instead of consuming versioned, contract-governed analytical Data Products.

### Big-Picture Connections

- **ai-engineering** (Data Engineering, Training/Eval Datasets & RAG Pipelines): Data Mesh's Data Product Quantum (with completeness fitness functions and CDCs) provides the exact architectural foundation required for reliable, privacy-safe ML and AI datasets in AIE.
- **fundamentos-arq** (Domain vs. Technical Partitioning): Extends FSA2's domain-partitioning principle from operational services into the analytical data plane, explaining why Warehouses and Lakes stall in modern organizations.

