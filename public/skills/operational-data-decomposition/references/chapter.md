# Reference Chapters for `operational-data-decomposition`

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

