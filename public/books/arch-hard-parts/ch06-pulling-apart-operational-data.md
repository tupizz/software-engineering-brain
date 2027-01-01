# SAHP Chapter 6: Pulling Apart Operational Data

- **Book:** Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edition:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Pages:** pp. 131–184 (PDF 149–202)
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts/ch06-pulling-apart-operational-data
- **Verification:** 10/10 (2027-01-01) · Ledger 52/69 extracted

> **Plain-language summary:** Decomposing a monolithic database is harder and riskier than splitting application code. Justify data decomposition objectively by balancing six Data Disintegrators (Change Control, Connection Management, Scalability, Fault Tolerance, Architectural Quanta, Database Type Optimization) against two Data Integrators (Data Relationships and ACID Transactions), execute it safely via Data Domains (preserving intra-domain FKs/views) and the evolutionary Five-Step Process, and choose best-fit polyglot engines across eight database families grounded in business drivers (ADR-04).

## §6.1 · Data Decomposition Drivers: Six Disintegrators vs. Two Integrators (pp. 131–151)

> **Plain idea:** Breaking apart a database is far riskier than splitting application code. Justify database decomposition objectively by balancing six Data Disintegrators (Change Control, Connection Management, Scalability, Fault Tolerance, Architectural Quanta, Database Type Optimization) against two Data Integrators (Data Relationships and ACID Transactions)—as Addison and Devon do to win over data architect Dana.

Chapter 6 opens (Thursday, October 7, 08:55) with a realistic organizational clash: Addison and DBA Devon want to split the monolithic Sysops Squad database, but lead data architect Dana refuses ('I see no reason why it should be broken apart... Convince me with a solid justification'). The authors establish a key structural analogy from Chapter 5: application components map to data domains, source classes map to tables, and class coupling points map to database artifacts (foreign keys, views, triggers, stored procedures). Deciding whether to split a database (Figure 6-1) requires balancing Data Disintegrators (forces pushing data apart) against Data Integrators (forces pulling data together).

The SIX Data Disintegrators are: (1) Change Control (pp. 134–138): breaking schema changes (dropping/renaming tables or columns, changing types—unlike additive columns) force coordinated lockstep deploys across all consuming services (Figure 6-2; imagine coordinating 42 or 400 services!) and risk catastrophic production failures when a consumer is forgotten (Service D, Figure 6-3). Eric Evans's Bounded Contexts isolate changes to owning services (writers, Figure 6-4) and provide Database Abstraction via service contracts (Figure 6-5: Service D's JSON contract uses exp_dt as epoch milliseconds while Database D stores Wishlist.EXPIRATION_DT as DATE, so ALTER TABLE Wishlist DROP COLUMN EXPIRATION_DT leaves Service C unaffected). (2) Connection Management (pp. 138–141): each distributed service instance holds its own connection pool (Figure 6-6); splitting a 200-connection monolith into 50 services x 2 instances x 10 pool connections immediately consumes 1,000 connections (and 1,700 when half scale to 5 instances!). Govern shared-DB connections with Connection Quotas—starting with Even Distribution (Table 6-1: 20 each across A–E, causing waits on B & D) and governing quotas via continuous fitness functions that stream concurrent connection usage metrics from each service (revealing how close max usage is to max available connections and how much buffer remains) while storing quota values in an external configuration server where they can be adjusted either manually or programmatically via simple machine learning algorithms to reach Variable Distribution (Table 6-2 -> Table 6-3: A=8, B=29, C=20, D=25, E=18, zero waits). (3) Scalability (pp. 141–143): even perfectly tuned quotas collapse under horizontal service scaling (Figure 6-7, Table 6-4: 14 instances demand 242 connections against 100 available!); splitting databases distributes connections and load (Figure 6-8). (4) Fault Tolerance (pp. 143–144): one shared database is a Single Point of Failure taking down 100% of services (Figure 6-9), whereas split databases contain outages to affected domains (Figure 6-10). (5) Architectural Quantum (pp. 144–146): because databases belong to a quantum's functional cohesion, a single shared DB merges all services into 1 quantum (Figure 6-11); splitting the DB creates independent quanta with distinct operational characteristics (Figure 6-12). (6) Database Type Optimization (p. 146): splitting allows moving specialized workloads (like key-value country/product/warehouse codes) off a suboptimal relational engine.

Pulling in the opposite direction are the TWO Data Integrators: (1) Data Relationships (pp. 147–148): physical foreign keys, triggers, views, and stored procedures—plus logical relationships like ticket & ticket_status—bind tables together (Figure 6-13); splitting forces removing every cross-boundary FK and view (Figure 6-14, preserving only intra-context FKs). (2) Database Transactions (pp. 148–149): writes across multiple tables in one schema share an atomic ACID unit of work (Figure 6-15), whereas remote calls across split services destroy single-unit rollback guarantees (Figure 6-16, requiring Ch. 12 sagas). In the Sysops Squad Saga (Monday, November 15, 15:55), Addison and Devon convince Dana with three concrete data disintegrators—NOT buzzwords: (a) parallel-threaded reporting queries starve ticketing connections and freeze ticket operations; (b) per-instance connection pools across projected scaled services require ~2,000 additional connections exceeding single-DB capacity; and (c) availability/fault tolerance & architectural quantum isolation so a survey DB outage never kills core ticketing—and Dana specifically praises their adherence to her strict architectural rule: no service may connect to multiple databases or schemas ('As you know, in my book that's a no-go', p. 151).

### Principle: Justify Data Decomposition With Quantified Disintegrators vs. Integrators
- **Rule:** Never break apart a monolithic database solely because 'microservices require database-per-service'; prove that specific disintegrators (change blast radius, connection math, scaling bottlenecks, SPOF/quantum isolation, polyglot fit) outweigh lost foreign keys and ACID transactions.
- **Rationale:** Data teams own the company's most critical asset; empirical evidence (connection math, production timeout logs, outage blast radius) turns turf wars into collaborative engineering.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Maps Ch. 5 concepts to data: components -> data domains, classes -> tables, coupling -> FKs/views/triggers/stored procedures (p. 132).
- Defines all 6 Data Disintegrators (pp. 133–146) and 2 Data Integrators (pp. 146–149) with Figures 6-1 through 6-16.
- Provides Wishlist SQL vs. JSON contract abstraction (EXPIRATION_DT DATE -> exp_dt epoch ms, pp. 137–138), connection explosion math (200 -> 1,000 -> 1,700 connections, p. 139), and Connection Quota tuning progression (Tables 6-1..6-4, pp. 140–142).
- Documents Sysops Squad Saga (Oct 7 08:55 clash & Nov 15 15:55 persuasion with Dana, Devon, Addison: reporting parallel threads freezing tickets, +2,000 projected connections, and survey vs. ticketing quantum fault isolation, pp. 131–132 & 150–151).
- Recommends continuous fitness functions streaming per-service concurrent connection metrics plus an external configuration server adjusted manually or programmatically via simple machine learning algorithms (pp. 140–141), and quotes Dana's strict rule prohibiting any service from connecting to multiple databases or schemas ('in my book that's a no-go', p. 151).

**What we infer:**
- Notice the political lesson on pp. 131–132: leaving the data architect (Dana) out of initial planning almost killed the entire initiative—bringing data architects in early with quantitative capacity evidence is as critical as the technical pattern itself.

*The blueprint below reproduces the exact Wishlist SQL/JSON abstraction (pp. 137–138) and connection pool math (pp. 139–142) from Chapter 6.*

### Worked Example (Created): Bounded-Context Schema Abstraction (Wishlist) & Connection Pool Explosion Math
- **Scenario:** Isolate Service C from a breaking column drop in Database D, and calculate connection saturation as services scale.
- **Implementation:** Decouple JSON contract fields from table columns, then model per-instance pool totals against DB max connections.

```text
-- 1. Database Abstraction via Bounded Context Contract (pp. 137-138)
CREATE TABLE Wishlist (CUSTOMER_ID VARCHAR(10), ITEM_ID VARCHAR(20), QUANTITY INT, EXPIRATION_DT DATE);
-- JSON Contract sent by Service D to Service C:
--   { "cust_id": string, "item_id": string, "qty": number, "exp_dt": number (epoch ms) }
ALTER TABLE Wishlist DROP COLUMN EXPIRATION_DT;
-- Only Service D adapts (returns far-future date or 0 in exp_dt) -> Service C stays 100% unaffected!

-- 2. Connection Pool Multiplication (p. 139 & Table 6-4 p. 142)
-- Monolith:    200 connections (1 shared app server pool)
-- 50 services x 2 instances x 10 pool = 1,000 connections (before scaling!)
-- Half scale to 5 instances           = 1,700 connections!
-- Table 6-4 tuned quotas (sum=100) x 14 scaled instances (A:2, B:3, C:3, D:2, E:4) = 242 used (>100 max!)
```

- **Outcome:** Quantifies exactly why shared databases fail under distributed scaling and how bounded-context contracts eliminate lockstep schema deploys.

### How to Apply
1. Include data architects and DBAs from day one—never ambush them after application services are already designed.
2. Score all 6 Data Disintegrators with hard numbers (breaking schema change frequency, per-instance connection math, peak load contention, SPOF outage impact, quantum divergence, workload mismatch).
3. Inventory both Data Integrators (cross-table FKs/triggers/views and multi-table ACID workflows).
4. If shared DB stays for now, deploy connection quotas (start even, tune variable via external config server + continuous metrics).
5. When disintegrators clearly dominate, proceed to Section 6.2's five-step data domain decomposition.
- **Where to use:** Every monolith-to-distributed migration decision, especially when moving from Service-Based Architecture (Ch. 5) toward domain-isolated databases or microservices.
- **When NOT to use:** Do not split databases when tables have heavy cross-table ACID invariants, modest traffic/connections, single-team ownership, and zero quantum divergence.
- **Verification:** Can you justify splitting the database to a skeptical data architect using concrete connection counts, timeout logs, and blast-radius metrics rather than dogma?

### Trade-Offs & Common Mistakes
- **Keep Monolithic DB (Integrators) vs. Decompose Into Domain DBs (Disintegrators)?** Keeping one database preserves relational FKs, views, triggers, and atomic ACID transactions with simpler operations—but sacrifices independent schema evolution, saturates connection pools as services scale, creates a 100% SPOF, collapses all services into 1 architectural quantum, and forces one database engine onto every workload.
- **Even vs. Variable Connection Quotas on a Shared Database?** Even quotas are simple on day one when real usage is unknown, but waste idle connections on quiet services while starving hot services; variable quotas maximize utilization via continuous metrics and external config servers, yet still break once horizontal service scaling multiplies total connections past the DB limit (Table 6-4).
- [Anti-pattern] Assuming every microservice must immediately own a separate physical database server without quantifying Disintegrators vs. Integrators.
- [Anti-pattern] Mirroring database table column names and types 1:1 in external service contracts, throwing away Bounded Context database abstraction.
- [Anti-pattern] Ignoring connection waits disguised as HTTP request timeouts or tripped circuit breakers.

### Links
- [extends] **arch-hard-parts/ch02-discerning-coupling**: Applies Chapter 2's architectural quantum definition directly to show why a shared database forces multiple services into one quantum.
- [connects] **arch-hard-parts/ch09-data-ownership-and-distributed-transactions**: Introduces data ownership (writers) and distributed transaction trade-offs explored in full depth in Chapter 9.

- **Search terms:** data disintegrators data integrators change control bounded context database abstraction Wishlist connection pool quota even variable distribution scalability fault tolerance SPOF architectural quantum database type optimization foreign keys triggers views ACID Dana Devon

---

## §6.2 · Decomposing Monolithic Data: Data Domains & The Five-Step Process (pp. 151–161)

> **Plain idea:** Do not rip every foreign key out at once—group tightly coupled tables into Data Domains (like white hexagons on a soccer ball, preserving intra-domain FKs/views while breaking only cross-domain links) and walk five evolutionary steps: (1) Analyze & create data domains, (2) Move tables into logical schemas, (3) Separate service DB connections to achieve Data Sovereignty, (4) Move schemas to separate DB servers via backup/restore or replication, and (5) Switch over and drop old schemas.

A data domain is a collection of coupled database artifacts—tables, views, foreign keys, triggers—related to a particular domain and used together within a limited functional scope (p. 152). Modeling the database as a soccer ball where each white hexagon is a data domain (Figure 6-18) reveals the crucial win that convinces DBAs: ALL intra-domain foreign keys, views, and constraints inside a hexagon are PRESERVED! Only cross-domain references (red dashed lines crossing hexagons) must be removed—safely and iteratively using evolutionary database refactoring patterns from Scott Ambler & Pramod Sadalage's Refactoring Databases: Evolutionary Database Design (p. 154). For Sysops Squad, Table 6-5 assigns all 24 existing tables (from Table 1-2) into 6 data domains: Customer (2 tables), Survey (5), Payment (4), Profile (5), Knowledge Base (5), and Ticketing (3). Figure 6-19 and Examples 6-1 -> 6-2 demonstrate extracting the Payment domain: view [payment].[v_customer_contract] originally INNER JOINed customer.customer to select customer.customer_name (Example 6-1); after refactoring (Example 6-2), the cross-domain join and customer_name column are removed from the view, and the Payment service calls the Customer service whenever it needs the customer name.

The Five-Step Process (Figure 6-17, pp. 156–161) executes this decomposition incrementally: Step 1 (Analyze Database & Create Data Domains, Figure 6-20): starting from Hohpe & Woolf's Shared Database integration style, group tables into proposed data domains (Table 6-5). Step 2 (Assign Tables to Data Domains, Figure 6-21): move tables into logical database schemas (e.g., ALTER SCHEMA payment TRANSFER sysops.billing;—sidebar p. 157 distinguishes Data Domain as an architectural concept vs. Schema as a database construct, usually 1:1, though tightly coupled domains can share a broader bounded context). Teams may temporarily add database Synonyms (symlink-like aliases, e.g., CREATE SYNONYM ticketing.sysops_user FOR profile.sysops_user) so cross-schema queries remain traceable for dependency analysis—noting on p. 157 that while the idea of synonyms is to eliminate cross-schema queries, read or write privileges are still needed to access them, and synonyms are temporary coupling points that must later be deleted. Step 3 (Separate Database Connections to Data Domains, Figure 6-22): the HARDEST step—refactor every service's DB connection and credentials to access ONLY its own schema, delete all Step 2 synonyms, and move all cross-schema SQL joins/stored procedures into service-to-service calls (Service C calls Service D, never SchemaD). Completing Step 3 achieves Data Sovereignty per Service ('the nirvana state for a distributed architecture'), trading independent schema evolution and polyglot readiness (Benefits) against bulk-data performance, loss of DB-enforced cross-domain referential integrity, and migrating DB code to services (Shortcomings).

Step 4 (Move Schemas to Separate Database Servers, Figure 6-23): because separate schemas on one DB server still share a single architectural quantum (scalability/fault-tolerance bottleneck), move schemas to dedicated physical servers via either (a) Backup and Restore (simpler, requires migration downtime) or (b) Replicate (avoids downtime, requires more setup & coordination). Step 5 (Switch Over to Independent Database Servers, Figure 6-24): switch service connections to the replicated servers and drop the old schemas and connections—unlocking independent server tuning, separate architectural quanta, and polyglot database selection.

### Principle: Isolate Data Logically (Schemas & Connections) Before Separating Physical Servers
- **Rule:** Never reach across schemas into another domain's database—complete Steps 1–3 to achieve logical Data Sovereignty inside the existing server before executing Step 4–5 physical server migration.
- **Rationale:** Separating logical ownership from physical infrastructure cutover lets teams eliminate cross-domain SQL joins safely while still benefiting from a single server's operational simplicity until every service is truly decoupled.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Introduces the 5-step monolithic DB decomposition roadmap (Figure 6-17, p. 151), Data Domain soccer-ball model (Figure 6-18, p. 153), and all 24 Sysops Squad tables grouped into 6 domains (Table 6-5, p. 152).
- Demonstrates cross-domain view refactoring on [payment].[v_customer_contract] (Figure 6-19, Examples 6-1 & 6-2, pp. 154–155), citing Ambler & Sadalage's Refactoring Databases and Hohpe & Woolf's Enterprise Integration Patterns.
- Distinguishes Data Domain vs. Database Schema (sidebar, p. 157), shows ALTER SCHEMA TRANSFER and CREATE SYNONYM SQL (pp. 157–158), lists exact 2 Benefits and 3 Shortcomings of Data Sovereignty per Service (p. 159), and compares Backup & Restore vs. Replicate (pp. 160–161, Figures 6-20..6-24).

**What we infer:**
- Note a small editorial caption mismatch on p. 155: the printed captions of Examples 6-1 and 6-2 mention 'open tickets' while the actual SQL creates [payment].[v_customer_contract] (matching the surrounding prose about removing customer.customer_name from the Payment domain's contract view). Preserving both the exact caption and exact SQL prevents confusion.

*The SQL blueprint below reproduces Examples 6-1 and 6-2 (p. 155) plus the Step 2 ALTER SCHEMA and CREATE SYNONYM snippets (pp. 157–158).*

### Worked Example (Created): Breaking Cross-Domain Joins (Examples 6-1 -> 6-2) & Schema Migration SQL
- **Scenario:** Extract the Payment data domain out of Sysops Squad's monolithic schema without breaking intra-domain contract/billing joins.
- **Implementation:** Remove the cross-domain customer.customer join from v_customer_contract (Ex. 6-1 -> 6-2), transfer tables to logical schemas, and retire temporary synonyms in Step 3.

```text
-- Example 6-1: BEFORE — cross-domain JOIN into customer.customer (p. 155)
CREATE VIEW [payment].[v_customer_contract] AS
SELECT customer.customer_id, customer.customer_name,
       contract.contract_start_date, contract.contract_duration,
       billing.billing_date, billing.billing_amount
FROM payment.contract AS contract
INNER JOIN customer.customer AS customer ON (contract.customer_id = customer.customer_id)
INNER JOIN payment.billing  AS billing  ON (contract.contract_id = billing.contract_id)
WHERE contract.auto_renewal = 0;

-- Example 6-2: AFTER — cross-domain JOIN removed; Payment calls Customer service for customer_name (p. 155)
CREATE VIEW [payment].[v_customer_contract] AS
SELECT billing.customer_id, contract.contract_start_date,
       contract.contract_duration, billing.billing_date, billing.billing_amount
FROM payment.contract AS contract
INNER JOIN payment.billing AS billing ON (contract.contract_id = billing.contract_id)
WHERE contract.auto_renewal = 0;

-- Step 2 Schema Transfer & Temporary Synonym (pp. 157-158; removed in Step 3!)
ALTER SCHEMA payment TRANSFER sysops.billing;
CREATE SYNONYM ticketing.sysops_user FOR profile.sysops_user;
```

- **Outcome:** Preserves internal Payment joins while cleanly severing cross-domain SQL coupling so Payment can move to an independent server in Steps 4–5.

### How to Apply
1. Step 1: Map every existing table, view, trigger, and stored procedure to proposed Data Domains (Table 6-5) and draw the soccer-ball diagram (Figure 6-18) marking cross-domain links.
2. Step 2: Create one logical schema per data domain and transfer tables (ALTER SCHEMA ... TRANSFER); optionally add temporary synonyms only to track remaining cross-schema reads.
3. Step 3: Refactor views/stored procedures (Ex. 6-1 -> 6-2), replace cross-schema SQL with service calls, drop all synonyms, and lock each service's DB user permissions strictly to its own schema.
4. Step 4: Provision dedicated DB servers per data domain and copy data via Backup & Restore (if downtime allowed) or Replication (for zero-downtime cutover).
5. Step 5: Switch service connection strings to the new independent servers, validate traffic, and drop the obsolete schemas from the original server.
- **Where to use:** Any brownfield relational monolith requiring gradual, reversible separation into domain-owned databases without big-bang rewrites.
- **When NOT to use:** Do not jump straight to Step 4 physical servers before Step 3 eliminates every cross-schema query and synonym—moving coupled schemas physically breaks production immediately.
- **Verification:** Does every service authenticate with a DB role that has ZERO privileges on any other schema, with zero remaining synonyms or cross-schema views?

### Trade-Offs & Common Mistakes
- **Data Sovereignty per Service (Step 3): Benefits vs. Shortcomings?** BENEFITS: independent schema changes without cross-domain breakage; freedom to pick optimal database engine per service. SHORTCOMINGS: performance overhead when services need bulk cross-domain data; loss of database-enforced cross-domain referential integrity (risk of bad data quality); all cross-domain stored procedures and DB functions must move to the service layer.
- **Step 4 Physical Move: Backup & Restore vs. Replication?** Backup & Restore is simple and low-coordination but mandates migration downtime; Replication achieves zero-downtime cutover at the cost of extra replication setup, lag monitoring, and cutover coordination.
- [Anti-pattern] Leaving Step 2 database synonyms in production permanently, masquerading cross-schema coupling as 'decoupled schemas.'
- [Anti-pattern] Granting every microservice a shared admin DB credential that can silently query other domains' schemas.
- [Anti-pattern] Tearing out intra-domain foreign keys unnecessarily when all tables belong to the same data domain hexagon.

### Links
- [extends] **arch-hard-parts/ch05-component-based-decomposition-patterns**: Applies the data-layer counterpart of Chapter 5's six-step component decomposition pipeline to Sysops Squad's 24 database tables.
- [connects] **arch-hard-parts/ch10-distributed-data-access**: When Step 3 removes cross-schema SQL joins, Chapter 10 provides the four concrete patterns for accessing data a service does not own.

- **Search terms:** five-step process data domain soccer ball hexagon schema ALTER SCHEMA TRANSFER SYNONYM data sovereignty per service backup restore replicate Refactoring Databases Ambler Sadalage v_customer_contract Example 6-1 Example 6-2

---

## §6.3 · Selecting a Database Type: Eight Families, Star Ratings & Polyglot Trade-Offs (pp. 161–179)

> **Plain idea:** Post-2005 database proliferation created a Paradox of Choice. Evaluate eight database families—Relational, Key-Value, Document, Column Family, Graph, NewSQL, Cloud Native, and Time-Series—across seven consistent criteria (Learning, Data Modeling, Scalability, Availability/Partition Tolerance, Consistency, Support/Maturity, Read/Write Priority) to match each data domain to its best-fit engine.

Since ~2005, an explosion of specialized database products created The Paradox of Choice (p. 161): every engine optimizes distinct trade-offs. The authors evaluate eight database families across seven standardized adoption criteria (pp. 161–162): (1) Ease-of-learning curve, (2) Ease of data modeling, (3) Scalability/throughput, (4) Availability/partition tolerance, (5) Consistency (ACID vs. BASE/tunable quorum), (6) Programming language support / maturity / SQL / community, and (7) Read/write priority scale. Alongside these eight families, four foundational sidebars clarify NoSQL concepts: Aggregate Orientation (p. 165, citing Eric Evans—illustrated by 'ticket or customer with all its dependent tables in the Sysops Squad': cluster-friendly, fewer joins, lower impedance mismatch vs. hard-to-change aggregate boundaries and difficult cross-aggregate analytics), Sharding in Databases (p. 167: horizontal partitioning across different servers/nodes via a shard key vs. single-server partitioning), Schema-less Databases (p. 169: 'schema-less' is misleading—implicit schema ALWAYS exists and the application must handle multiple schema versions), and Changing Relationship Types in graphs (p. 173: expensive because both endpoints must be visited to create the new edge and delete the old one).

Complete verified star ratings (1–5★) across all 8 families (Figures 6-25..6-33 & Table 6-6): (1) Relational / RDBMS (PostgreSQL, Oracle, MS SQL, MySQL — Fig. 6-25): Learn 4, Model 3, Scale 2, Avail 1, Consist 5, Maturity 4, R/W Balanced; ubiquitous SQL & ACID, vertical scaling, weak arbitrary-depth graphs and reactive streams. (2) Key-Value (Riak KV, DynamoDB, Redis, MemcacheDB — Fig. 6-26, citing Sadalage & Fowler's NoSQL Distilled): Learn 3, Model 1, Scale 4, Avail 4, Consist 2, Maturity 3, R/W Read-heavy; opaque blob values fetched strictly by known key (session_id, user_id, order_id), tunable quorum (one/quorum/all), zero joins/where/order by. (3) Document (MongoDB, Couchbase, AWS DocumentDB, Marklogic — Fig. 6-27): Learn 3, Model 3, Scale 2, Avail 3, Consist 2, Maturity 3, R/W Read-leaning; human-readable JSON/XML trees with secondary indexes and most popular NoSQL ecosystem; sharding adds complexity. (4) Column Family / Wide Column (Cassandra, Scylla, Amazon SimpleDB, Druid — Fig. 6-28): Learn 2, Model 1, Scale 4, Avail 4, Consist 1, Maturity 2, R/W Write-heavy; sparse rows with dynamic column-key/column-value pairs & super columns, SSTables/commit logs/memtables, default RF=3, CQL, tunable ANY/ALL consistency—ONLY write-heavy family!

(5) Graph (Neo4j, Infinite Graph, TigerGraph — Figs. 6-29 & 6-30): Learn 1, Model 2, Scale 3, Avail 3, Consist 3, Maturity 2, R/W Read-heavy; explicit nodes & directed edges (Figure 6-29: TicketID 4235143 --TICKET_CREATED--> Customer Neal), persisted traversal paths, built-in algorithms (Dijkstra, node similarity), Gremlin (a cross-database graph language framework working across many graph engines) vs. Cypher (Neo4j's dedicated query language, p. 173), and hard write sharding. (6) NewSQL (VoltDB, ClustrixDB, SimpleStore/MemSQL, NuoDB, CockroachDB — Fig. 6-31, coined by Matthew Aslett): Learn 3, Model 3, Scale 3, Avail 3, Consist 2 (in Fig. 6-31 graphic; prose highlights strong ACID), Maturity 2, R/W Balanced; horizontal sharding with multiple active nodes—explicitly contrasted against traditional relational databases that have only one active leader and follower nodes (p. 174)—delivering high throughput, availability (e.g., CockroachDB surviving disk/machine/datacenter failures), SQL/ACID, and wire-compatible protocols. (7) Cloud Native (Snowflake, Datomic, Amazon Redshift, Azure CosmosDB — Fig. 6-32): Learn 2, Model 2, Scale 4, Avail 3, Consist 3, Maturity 2, R/W Read-heavy; minimal DBA ops & elastic scaling traded against cloud price and specialized skills—Datomic uses immutable atomic facts, Clojure stored procedures, and EAVT indexes, whereas Snowflake and Amazon Redshift target data-warehousing/read-priority workloads (Snowflake replicates across regions and accounts, while Amazon Redshift runs in a single availability zone and must be deployed across multiple clusters to support higher availability, pp. 175–176). (8) Time-Series (InfluxDB, kdb+/Kx, TimescaleDB, Amazon Timestream — Fig. 6-33): Learn 1, Model 2, Scale 4, Avail 2, Consist 3, Maturity 2, R/W Read-heavy; append-only timestamped sequences (IoT, observability, ticket state history), InfluxQL and PostgreSQL-backed TimescaleDB; in InfluxDB cluster mode, scaling/throughput and availability separate meta nodes (managing metadata) from data nodes (storing actual data) with configurable replication factors (p. 178), and tags must stay atomic (ticket_status=Open, ticket_id=374737, never ticket_info=Open.374737).

### Principle: Match Each Data Domain's Access Pattern to Its Database Family—Never Adopt Polyglot Persistence Without Clear Fit
- **Rule:** Evaluate candidate database families quantitatively across all seven criteria (including team learning curve, hiring/maturity, and read/write skew) rather than chasing benchmarks alone.
- **Rationale:** Every new database family introduces operational, backup, hiring, and cognitive tax; only adopt a specialized engine when its strengths directly solve a concrete business pain point.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Defines The Paradox of Choice and the 7 standardized evaluation criteria (pp. 161–162).
- Provides exact 5-star visual rating cards for all 8 database families (Figures 6-25..6-33) plus Table 6-6 product summary (pp. 163–179).
- Includes 4 key sidebars: Aggregate Orientation (p. 165), Sharding in Databases (p. 167), Schema-less Databases (p. 169), and Changing Relationship Types (p. 173), plus Graph edge directionality (Figure 6-29, p. 171) and Time-Series atomic tag rule (p. 177).
- Details per database family (pp. 173–178): Graph Gremlin (cross-database framework) vs. Cypher (Neo4j); NewSQL multiple active nodes vs. RDBMS single active leader + follower nodes; Cloud Native Snowflake (cross-region/account replication) & Amazon Redshift data-warehousing focus + single-availability-zone caveat requiring multiple clusters for higher availability; InfluxDB cluster mode separating meta nodes (metadata) and data nodes (actual data).

**What we infer:**
- Notice the exact visual vs. prose nuance on Figure 6-31 (NewSQL): the graphic displays 2★ for Consistency while p. 175 prose states NewSQL supports strongly consistent ACID transactions—likely an artwork glitch in the 1st edition (possibly swapped from 4–5★) that we document transparently.

*The comparative star-rating matrix below consolidates the exact ratings visually verified from Figures 6-25 through 6-33.*

### Worked Example (Created): Complete 8-Family Star-Rating & Read/Write Matrix (Figures 6-25..6-33)
- **Scenario:** Compare all eight database families side-by-side when choosing engines for separated data domains.
- **Implementation:** Cross-reference workload read/write skew, consistency requirements, and team learning curve against the verified Chapter 6 ratings.

```text
Database Family | Learn | Model | Scale | Avail | Consist | Maturity | R/W Priority | Example Products (Table 6-6)
----------------+-------+-------+-------+-------+---------+----------+--------------+-----------------------------------------
Relational      |  4/5  |  3/5  |  2/5  |  1/5  |   5/5   |   4/5    | Balanced     | PostgreSQL, Oracle, MS SQL
Key-Value       |  3/5  |  1/5  |  4/5  |  4/5  |   2/5   |   3/5    | Read-heavy   | Riak KV, DynamoDB, Redis
Document        |  3/5  |  3/5  |  2/5  |  3/5  |   2/5   |   3/5    | Read-leaning | MongoDB, Couchbase, AWS DocumentDB
Column Family   |  2/5  |  1/5  |  4/5  |  4/5  |   1/5   |   2/5    | WRITE-HEAVY  | Cassandra, Scylla, SimpleDB
Graph           |  1/5  |  2/5  |  3/5  |  3/5  |   3/5   |   2/5    | Read-heavy   | Neo4j, Infinite Graph, TigerGraph
NewSQL          |  3/5  |  3/5  |  3/5  |  3/5  |   2/5*  |   2/5    | Balanced     | VoltDB, ClustrixDB, MemSQL, CockroachDB
Cloud Native    |  2/5  |  2/5  |  4/5  |  3/5  |   3/5   |   2/5    | Read-heavy   | Snowflake, Datomic, Redshift
Time-Series     |  1/5  |  2/5  |  4/5  |  2/5  |   3/5   |   2/5    | Read-heavy   | InfluxDB, kdb+, Timestream, TimescaleDB
(*Fig. 6-31 displays 2/5 Consistency while p. 175 prose emphasizes strong ACID consistency.)
```

- **Outcome:** Gives architects an instant visual filter: RDBMS for strict ACID, Column Family for extreme write volume, Key-Value for O(1) key lookups, Document for evolving JSON aggregates, Graph for multi-hop relationships, Time-Series for append-only telemetry.

### How to Apply
1. Characterize the data domain's dominant access pattern (key lookup, hierarchical document, high-volume sparse writes, graph traversal, append-only time window, or multi-table ACID).
2. Filter candidate families using the 7 criteria (never ignoring Learning Curve and Hiring/Community Maturity!).
3. Verify whether 'schema-less' or tunable quorum introduces application-side versioning or consistency code your team must own.
4. Prototype concrete domain aggregates and query paths before committing to a new database technology.
- **Where to use:** After Step 5 of database decomposition (or greenfield bounded contexts) whenever a domain's workload fights relational storage.
- **When NOT to use:** Do not introduce a niche database family solely for developer résumé-driven engineering when PostgreSQL/RDBMS already satisfies the domain's SLA cleanly.
- **Verification:** Have you documented all 7 adoption criteria and identified who will operate, back up, monitor, and hire for the newly chosen database family?

### Trade-Offs & Common Mistakes
- **Polyglot Persistence (Specialized Engines) vs. Single Standardized RDBMS?** Polyglot persistence optimizes each data domain's modeling, throughput, and flexibility—but multiplies operational tooling, backup procedures, licensing, and hiring/learning overhead across teams.
- [Anti-pattern] Treating NoSQL 'schema-less' as 'no schema design needed'—pushing unversioned schema chaos into application code.
- [Anti-pattern] Concatenating multiple dimensions into a single time-series tag (ticket_info=Open.374737 instead of separate atomic tags).
- [Anti-pattern] Choosing Graph DBs without carefully designing edge direction and relationship types up front (retyping edges later is very expensive).

### Links
- [connects] **ai-engineering/ch06-rag-and-agents**: Extends polyglot storage selection to modern AI architectures where vector indexes, document stores, and relational metadata stores coexist.
- [applies] **arch-hard-parts/ch01-no-best-practices**: Applies Chapter 1's 'no best practices—only trade-offs' principle directly to database selection under The Paradox of Choice.

- **Search terms:** paradox of choice relational RDBMS key-value document column family graph NewSQL cloud native time-series aggregate orientation sharding schema-less Cypher Gremlin Cassandra CockroachDB Datomic InfluxDB TimescaleDB Table 6-6

---

## §6.4 · Sysops Squad Saga: Justifying Polyglot Persistence, Single vs. Split Aggregates & ADR-04 (pp. 179–184)

> **Plain idea:** Technical convenience alone never justifies adding a new database technology—connect it to a business driver! Addison, Devon, and Skyler interview product owner Parker, uncover Marketing's multi-day pain updating relational customer surveys, visually compare Single Aggregate (embedded questions, Ex. 6-3) vs. Multiple Aggregates (referenced questions, Ex. 6-4), and record the trade-off in ADR-04.

On Thursday, December 16, 16:05, DBA Devon and UI developer Skyler propose migrating the Sysops Squad Survey data domain from relational tables (Survey 1:* Question, Figures 6-34 & 6-35) to a JSON Document Database. Data architect Dana pushes back sharply: 'I'm not going to cause a disruptor on the database teams just so Skyler can have an easier job maintaining the user interface.' Recognizing an architectural alignment problem, Skyler brings in Addison, who schedules a meeting with product owner Parker. Parker reveals the decisive business driver: Marketing needs rapid flexibility to tweak customer surveys, yet simple question edits currently take literal DAYS—so frustrating that Marketing often stops submitting change requests altogether! Linking the document database directly to Marketing's agility and responsiveness wins Dana's approval.

Next, the team models two concrete JSON aggregate designs side-by-side to weigh trade-offs visually: (1) Single Aggregate with Embedded Questions (Figure 6-36, Example 6-3): a single document keyed by survey_id ('19999') embeds created_date, description, and the full questions[] array (question_id '50001' Rate the expert [Option 1,2,3,4,5, order 2] and '50000' Did the expert fix the problem? [Boolean Yes,No, order 1]). Skyler loves it because one get() returns the entire survey ready to render; Devon notes the cost—shared questions are duplicated across survey documents. (2) Multiple Aggregates with References (Figure 6-37, Example 6-4): splits Survey (holding only [{'question_id':'50001','order':'2'}, {'question_id':'50000','order':'1'}]) from separate Question documents, allowing question reuse across surveys at the cost of extra reads and UI assembly complexity.

Addison breaks the tie with domain context: Sysops Squad only has FIVE survey types (one per product category), and most requests add or remove questions rather than globally editing wording. Trading modest duplication across 5 documents for effortless UI rendering and rapid Marketing turnaround is clearly optimal. Addison documents the decision in ADR-04 ('ADR: Use of Document Database for Customer Survey', p. 184) with complete Context (5 survey types rendered on web page post-service), Decision (use document database for Marketing flexibility, timeliness, and simplified UI), and Consequences (updating/adding/removing a common question requires modifying multiple documents; survey functionality must be shut down during relational-to-document data migration).

### Principle: Ground Polyglot Adoption in Business Drivers & Quantify Aggregate Cardinality
- **Rule:** Tie every new database technology to a stakeholder business driver, model single vs. split aggregates visually, and evaluate actual domain cardinality (e.g., 5 survey types) before choosing reuse over read simplicity.
- **Rationale:** Low cardinality (5 documents) makes duplication practically free while eliminating join/assembly complexity; documenting the trade-off and migration downtime in an ADR preserves team memory.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Chronicles Sysops Squad Saga (Dec 16, 16:05): Dana's initial refusal, Parker's Marketing flexibility/multi-day turnaround driver, relational Survey/Question schema & rows (Figures 6-34 & 6-35, p. 181).
- Models Single Aggregate (Figure 6-36, Example 6-3, p. 182) vs. Multiple Aggregates with References (Figure 6-37, Example 6-4, pp. 183–184), resolved by the 5-survey-types domain fact.
- Records complete ADR-04 ('ADR: Use of Document Database for Customer Survey', p. 184) including both Consequences (multi-document updates on common question changes + survey shutdown during migration).

**What we infer:**
- Notice how ADR-04's second consequence (planned shutdown of Survey during migration) works smoothly ONLY because earlier decomposition decoupled Survey into its own data domain—proving Chapter 6's Fault Tolerance and Architectural Quantum points in action!

*The blueprint below reproduces Examples 6-3 and 6-4 (pp. 182–184) and the complete ADR-04 structure (p. 184).*

### Worked Example (Created): Single vs. Split JSON Aggregates (Examples 6-3 & 6-4) + Complete ADR-04
- **Scenario:** Choose between embedding or referencing questions in Sysops Squad's new JSON document database for Customer Surveys.
- **Implementation:** Compare Examples 6-3 and 6-4 visually against domain cardinality (5 survey types) and ratify the trade-off in ADR-04.

```text
// Example 6-3: Single Aggregate — CHOSEN in ADR-04 (1 get() for UI, p. 182)
{
  "survey_id": "19999", "created_date": "Dec 28 2021", "description": "Survey to gauge customer...",
  "questions": [
    { "question_id": "50001", "question": "Rate the expert", "answer_type": "Option", "answer_options": "1,2,3,4,5", "order": "2" },
    { "question_id": "50000", "question": "Did the expert fix the problem?", "answer_type": "Boolean", "answer_options": "Yes,No", "order": "1" }
  ]
}

// Example 6-4: Multiple Aggregates With References — REJECTED (reuse vs. multi-read complexity, pp. 183-184)
{ "survey_id": "19999", "created_date": "Dec 28", "description": "Survey to gauge customer...",
  "questions": [ {"question_id": "50001", "order": "2"}, {"question_id": "50000", "order": "1"} ] }
// + separate Question docs: {"question_id":"50001", ...}, {"question_id":"50000", ...}

// ADR-04: Use of Document Database for Customer Survey (p. 184)
// Context:      5 survey types (1 per product category) rendered post-completion; currently relational.
// Decision:     Use a document DB -> Marketing flexibility, faster change turnaround, simpler UI.
// Consequences: (1) Common question edits touch multiple docs; (2) Survey shuts down during migration.
```

- **Outcome:** Unites DBA, UI dev, architect, and product owner behind a business-backed polyglot choice with explicit, accepted consequences.

### How to Apply
1. Interview business stakeholders (PO/Marketing) to translate developer pain into concrete time-to-market or flexibility metrics.
2. Present relational vs. target aggregate models visually (Figures 6-34..6-37) with both embedded and referenced options.
3. Check actual entity cardinality and write/change patterns before optimizing for reuse vs. read simplicity.
4. Record Context, Decision, and Consequences (including migration downtime & duplication costs) in an ADR.
- **Where to use:** Any polyglot database migration or NoSQL aggregate boundary design decision.
- **When NOT to use:** Do not embed shared sub-entities inside a single aggregate when cardinality is huge (thousands of parent documents) and shared sub-entities change frequently.
- **Verification:** Does your ADR name the specific business stakeholder driver, explicitly state the aggregate boundary trade-off, and document the migration cutover impact?

### Trade-Offs & Common Mistakes
- **Single Embedded Aggregate (Ex. 6-3) vs. Split Referenced Aggregates (Ex. 6-4)?** Single Aggregate gives 1-get() read performance and effortless UI rendering at the cost of duplicating shared questions across documents; Split Aggregates eliminate duplication and let questions evolve independently at the cost of multi-document reads and UI/service reassembly.
- [Anti-pattern] Pitching a new database to skeptical DBAs solely on developer convenience without uncovering the underlying business driver.
- [Anti-pattern] Normalizing a Document Database into relational-style split collections by reflex, losing the main benefit of aggregate orientation.

### Links
- [applies] **fundamentos-arq/ch19-architecture-decisions**: Applies FSA2's Architecture Decision Record (ADR) template to formalize ADR-04's Context, Decision, and Consequences for polyglot persistence.

- **Search terms:** polyglot databases Survey Question document database JSON single aggregate embedded multiple aggregates references Example 6-3 Example 6-4 ADR-04 Dana Devon Skyler Parker Marketing

---

## All 37 Inspected Figures (Original Redraws)

### Figure 6-1 (p. 133, PDF 151) — Under What Circumstances Should a Monolithic Database Be Decomposed?
- **What it shows:** Five distributed services sharing a single database, posing the core decision question balanced by 6 Data Disintegrators vs. 2 Data Integrators.
- **How to read:** Read top-down: Services A–E funnel into one shared database cylinder marked with a red question mark.
- **Key insight:** Never decompose a database reflexively—justify splitting by weighing concrete Disintegrators against Integrators.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-1.svg

```text
[Service A..E] ===> [(Database)] ?
```

### Figure 6-2 (p. 134, PDF 152) — Services Impacted by DB Change Must Deploy Together
- **What it shows:** A breaking schema change (red triangle) on the shared database forces coordinated updates, testing, and deployment of Services A, B, and E together.
- **How to read:** Match the red triangle on the database with the red triangles on impacted Services A, B, and E (while C and D stay untouched).
- **Key insight:** Coordinating lockstep deploys across dozens of shared-DB services destroys independent deployability.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-2.svg

```text
[A ▲] [B ▲] [C] [D] [E ▲] ---> [(Shared DB ▲)]  (coordinated big-bang deploy)
```

### Figure 6-3 (p. 135, PDF 153) — Forgotten Impacted Services Fail in Production
- **What it shows:** Shows Service D (red X) being overlooked during a shared database breaking change and staying broken in production until patched and redeployed.
- **How to read:** Spot the callout pointing to Service D's red X while A, B, and E received the coordinated schema change.
- **Key insight:** At scale (e.g., 400 services on one shared DB), forgetting even one consumer turns routine schema refactors into production outages.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-3.svg

```text
[A ▲] [B ▲] [C] [D ✖ FORGOTTEN!] [E ▲] ---> [(Shared DB ▲)]
```

### Figure 6-4 (p. 136, PDF 154) — Bounded Contexts Isolate Database Breaking Changes
- **What it shows:** Four encapsulated bounded contexts (AB, C, D, E): breaking DB changes impact only owning services inside each context, while Service C requests data from Service D via service call.
- **How to read:** Notice Service C does NOT touch Database D directly—it crosses the boundary solely through a green call arrow to Service D.
- **Key insight:** Bounded contexts shrink schema-change blast radius from the entire ecosystem down to a single owning service team.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-4.svg

```text
[BC AB: A▲,B▲ -> DB AB▲] | [BC C: C -> DB C] --call--> [BC D: D▲ -> DB D▲] | [BC E: E -> DB E]
```

### Figure 6-5 (p. 137, PDF 155) — Service Contract Abstracts Caller From Underlying DB Schema
- **What it shows:** Service D exposes a JSON contract ({cust_id, exp_dt}) separate from Database D's Wishlist table schema so dropping EXPIRATION_DT does not break Service C.
- **How to read:** Trace the dashed callout arrows comparing the green JSON Contract box between D->C against Database D's internal schema.
- **Key insight:** Database abstraction via contracts decouples internal column renames/drops from external consumers.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-5.svg

```text
[Service C -> DB C] <---[JSON Contract: exp_dt epoch]--- [Service D▲ -> DB D▲ (DROP EXPIRATION_DT)]
```

### Figure 6-6 (p. 138, PDF 156) — Database Connections Saturate Quickly With Multiple Service Instances
- **What it shows:** Each of the five scaled services owns a per-instance connection pool, saturating the single shared database and causing rejected/waiting connections (red X).
- **How to read:** Look at the stacked instances behind Services A–E, each carrying a blue Pool box firing parallel connection arrows into one Database.
- **Key insight:** Splitting a 200-connection monolith into 50 services x 2 instances x 10 pool connections immediately demands 1,000 connections before even scaling.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-6.svg

```text
[Service A..E (each instance has Pool)] ==1000+ conns (✖ waits)==> [(Single DB)]
```

### Figure 6-7 (p. 142, PDF 160) — The Database Must Also Scale When Services Scale
- **What it shows:** As Services A–E scale horizontally to multiple instances (14 total in Table 6-4), the single database hits a red alert bottleneck (242 connections vs. 100 available).
- **How to read:** Count the deeper service stacks across A–E funneling into a single Database flagged with a red exclamation badge.
- **Key insight:** Horizontal service autoscaling is meaningless if all instances still contend for one unscalable shared database.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-7.svg

```text
[A(x2) B(x3) C(x3) D(x2) E(x4) = 242 conns] ===> [(Single DB 100 max !)]
```

### Figure 6-8 (p. 143, PDF 161) — Breaking Apart the Database Improves Database Scalability
- **What it shows:** Splitting the single database into three domain databases reduces connection count and query load on each server (green checkmarks).
- **How to read:** Follow Service A -> DB 1, Services B & C -> DB 2, Services D & E -> DB 3, each showing healthy headroom.
- **Key insight:** Decomposing operational data lets hot domains scale independently on appropriately sized hardware.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-8.svg

```text
[A* -> DB1 ✓]   [B*, C* -> DB2 ✓]   [D*, E* -> DB3 ✓]
```

### Figure 6-9 (p. 144, PDF 162) — If the Shared Database Goes Down, All Services Fail
- **What it shows:** A single shared database acts as a Single Point of Failure (SPOF): one crash or maintenance window takes Services A, B, C, D, and E down simultaneously.
- **How to read:** Notice the red X on Database propagates red exclamation marks to all 5 services above it.
- **Key insight:** Service-level fault isolation is an illusion when every service shares one monolithic database.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-9.svg

```text
[A !] [B !] [C !] [D !] [E !] ---> [(Shared DB ✖ DOWN)]
```

### Figure 6-10 (p. 144, PDF 162) — Breaking Apart the Database Achieves Better Fault Tolerance
- **What it shows:** With three independent databases (A, B, C), a crash in Database B impacts ONLY Services B and C while Services A, D, and E stay fully operational.
- **How to read:** Compare the red outage blast radius (Services B, C + DB B) against the green unaffected domains (A + DB A; D, E + DB C).
- **Key insight:** Domain data silos convert catastrophic 100% database outages into partial, contained degradations.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-10.svg

```text
[A ✓ -> DB A]   [B !, C ! -> DB B ✖]   [D ✓, E ✓ -> DB C]
```

### Figure 6-11 (p. 145, PDF 163) — The Database Is Part of the Architectural Quantum
- **What it shows:** Attempted Quantum 1 (Services A, B) and Quantum 2 (Services C, D, E) both fail (red X) because sharing one database collapses all 5 services into a single quantum.
- **How to read:** See the outer red dashed box enclosing all five services plus the shared Database into ONE quantum.
- **Key insight:** You cannot assign independent architectural characteristics (availability, scalability, deployability) to two service groups while they share one database.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-11.svg

```text
[[Quantum 1 ✖: A, B] [Quantum 2 ✖: C, D, E] ---> (1 Shared DB)] = 1 SINGLE QUANTUM
```

### Figure 6-12 (p. 146, PDF 164) — Breaking Up the Database Forms Two Architectural Quanta
- **What it shows:** Separating the database creates two true independent architectural quanta: Quantum 1 (Services A, B + DB 1) and Quantum 2 (Services C, D, E + DB 2).
- **How to read:** Verify each green bordered frame contains both its services AND its dedicated database (green checkmarks).
- **Key insight:** True multi-quantum architecture requires splitting data stores wherever architectural characteristics diverge.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-12.svg

```text
[Quantum 1 ✓: A, B -> DB 1]    |    [Quantum 2 ✓: C, D, E -> DB 2]
```

### Figure 6-13 (p. 147, PDF 165) — Foreign Keys, Triggers & Views Tightly Couple Data
- **What it shows:** Five relational tables bound together by Foreign Keys (FK), a database Trigger, and a cross-table View—illustrating the Data Relationships integrator.
- **How to read:** Trace amber FK arrows across top tables, red Trigger downward on the left, and green View join lines converging at bottom-right.
- **Key insight:** Database integrity artifacts make splitting tables far harder than splitting stateless application code.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-13.svg

```text
[T1] --FK--> [T2] --FK--> [T3]  |  [T1] --Trigger--> [T4]  |  [T2 + T3] --> [View]
```

### Figure 6-14 (p. 148, PDF 166) — Cross-Context Data Artifacts Must Be Removed When Splitting
- **What it shows:** Inside Service A's bounded context, the intra-context FK is kept (green); cross-service FKs (A->B, B->C) and the cross-domain View (B->C) are severed (red slashes).
- **How to read:** Compare the intact green FK inside Service A against the two bold red slash marks severing cross-boundary FKs and views.
- **Key insight:** Breaking apart data trades automatic database-enforced referential integrity for bounded-context autonomy.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-14.svg

```text
[Svc A: T1<-FK(kept)-T2] --/FK/--> [Svc B: T3] --/FK & View/--> [Svc C: T4, View]
```

### Figure 6-15 (p. 149, PDF 167) — Single ACID Transactional Unit of Work (Monolithic DB)
- **What it shows:** Service A performs Insert (Table 1), Insert (Table 2), and Update (Table 3) inside one shared ACID transaction that commits or rolls back atomically.
- **How to read:** Notice the green bounding frame unifying Tables 1, 2, and 3 into one atomic transactional unit of work.
- **Key insight:** Single-database ACID transactions are a powerful Data Integrator—keep tightly transactional tables together unless disintegrators outweigh them.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-15.svg

```text
[Service A] --(Insert T1, Insert T2, Update T3)--> [=== Single ACID Unit of Work ===]
```

### Figure 6-16 (p. 149, PDF 167) — Single Unit of Work Transactions Do Not Exist When Data Is Split
- **What it shows:** Service A calls Service B calls Service C remotely, each writing to its own table/database with no single atomic ACID rollback boundary across all three.
- **How to read:** Read the dashed red horizontal span at the bottom: a failure in Service C leaves Table 1 and Table 2 already committed.
- **Key insight:** Splitting transactional tables forces eventual consistency and distributed patterns like Sagas (Ch. 12).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-16.svg

```text
[Svc A -> T1] --remote--> [Svc B -> T2] --remote--> [Svc C -> T3]  (NO single ACID unit)
```

### Figure 6-17 (p. 151, PDF 169) — Five-Step Process for Decomposing a Monolithic Database
- **What it shows:** The iterative 5-step roadmap: (1) Analyze DB & create data domains, (2) Assign/move tables to schemas, (3) Separate DB connections, (4) Move schemas to separate DB servers, (5) Switch over to independent servers.
- **How to read:** Follow the five colored step cards left to right beneath the amber evolutionary arrow.
- **Key insight:** Decomposing data safely is an evolutionary sequence of logical isolation BEFORE physical server separation.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-17.svg

```text
1. Analyze & Domains -> 2. Assign Tables -> 3. Separate Connections -> 4. Move Schemas -> 5. Switch Over
```

### Figure 6-18 (p. 153, PDF 171) — Database Objects in a Hexagon Belong in a Data Domain (Soccer Ball)
- **What it shows:** Six Sysops Squad data domains (Knowledge Base, Payment, Customer, Profile, Survey, Ticketing) modeled as soccer-ball hexagons where internal links stay intact and red dashed cross-hexagon links must be broken.
- **How to read:** Inspect the tables & views grouped inside each colored hexagon (matching Table 6-5 plus views V_Customer_Contract & V_Open_Ticket) vs. the dashed red cross-domain dependencies.
- **Key insight:** Data domains preserve intra-domain foreign keys and views—you only remove the far smaller set of cross-domain references.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-18.svg

```text
[KB]--[Profile]--[Survey]--[Ticketing]--[Customer]--[Payment]  (dashed red = cross-domain links to break)
```

### Figure 6-19 (p. 154, PDF 172) — Extracting the Payment Data Domain & Breaking Cross-Domain Links
- **What it shows:** Pulls the Payment data domain (Payment_Method, Payment, Contract, Billing, V_Customer_Contract) out of the monolith while severing V_Customer_Contract's cross-domain JOIN to Customer.
- **How to read:** Notice internal green links between Payment tables stay intact while the red dashed line to Customer is tagged Break JOIN (Examples 6-1 -> 6-2).
- **Key insight:** Extracting one data domain at a time replaces cross-domain SQL joins with explicit service calls (Payment calls Customer for customer_name).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-19.svg

```text
[Monolith DB (Customer)] --/Break JOIN/--> [Payment Domain: Payment_Method, Payment, Contract, Billing, V_Customer_Contract]
```

### Figure 6-20 (p. 156, PDF 174) — Step 1: Multiple Services Share One Database & Single Schema
- **What it shows:** Baseline state (Shared Database integration pattern by Hohpe & Woolf): Services A–E all read and write freely to one monolithic Schema.
- **How to read:** Observe all five amber arrows dropping into one wide Database cylinder enclosing a single red dashed Schema box.
- **Key insight:** Step 1 simply maps tables into proposed logical data domains (Table 6-5) without moving bytes yet.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-20.svg

```text
[Service A..E] ===> [(Database [ Single Shared Schema ])]
```

### Figure 6-21 (p. 157, PDF 175) — Step 2: Services Use Primary Schemas Per Data Domain
- **What it shows:** Tables are moved via ALTER SCHEMA into SchemaAB, SchemaC, SchemaD, and SchemaE inside the same DB server, while blue arrows show cross-schema queries/synonyms still exist temporarily.
- **How to read:** Look inside the Database cylinder: four logical schemas exist now, connected horizontally by remaining blue cross-schema dependencies.
- **Key insight:** Logical schemas (plus optional temporary synonyms) expose exact cross-domain queries for incremental refactoring before touching server infrastructure.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-21.svg

```text
[A,B->SchemaAB] <-> [C->SchemaC] <-> [D->SchemaD] <-> [E->SchemaE]  (1 DB server)
```

### Figure 6-22 (p. 159, PDF 177) — Step 3: Move Cross-Schema Access to the Service Layer
- **What it shows:** All cross-schema DB queries and synonyms are eliminated; Service C now calls Service D directly (green arrow), achieving logical Data Sovereignty per service inside one DB server.
- **How to read:** Verify zero horizontal lines exist inside the Database cylinder—cross-domain access now happens exclusively via Service C -> Service D.
- **Key insight:** Step 3 is the hardest step in database decomposition because all cross-domain SQL joins, triggers, and stored procedures move into application services.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-22.svg

```text
[A,B->SchemaAB] | [C --call--> D] | [C->SchemaC] [D->SchemaD] [E->SchemaE] (0 cross-schema SQL)
```

### Figure 6-23 (p. 160, PDF 178) — Step 4: Replicate Schemas to Separate Database Servers
- **What it shows:** Illustrates the zero-downtime replication option: SchemaC, SchemaD, and SchemaE replicate continuously from the original server down to dedicated target DB servers before cutover.
- **How to read:** Follow the blue dashed downward replication arrows from the original monolithic DB server to three new standalone servers.
- **Key insight:** Choose Backup & Restore for simplicity when downtime is acceptable, or Replication to avoid downtime at the cost of extra operational coordination.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-23.svg

```text
[Original DB: AB, C, D, E] --replicate--> [(Server C)] [(Server D)] [(Server E)]
```

### Figure 6-24 (p. 161, PDF 179) — Step 5: Switch Over to Independent Database Servers
- **What it shows:** Final physical state: services switch connections to dedicated database servers (DB AB, DB C, DB D, DB E) and old schemas are removed, enabling independent scaling and polyglot persistence.
- **How to read:** Confirm four independent green-outlined cylinders each serve only their owning service(s), forming separate architectural quanta.
- **Key insight:** Only after Step 5 are services truly free to tune hardware, availability, and database engines independently per domain.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-24.svg

```text
[A,B->DB AB]   [C --call--> D]   [C->DB C]   [D->DB D]   [E->DB E]
```

### Figure 6-25 (p. 163, PDF 181) — Relational Databases (RDBMS) — Adoption Star Ratings
- **What it shows:** Book star ratings for Relational DBs (Oracle, SQL Server, Postgres): Learning 4/5, Modeling 3/5, Scalability 2/5, Availability/Partition 1/5, Consistency 5/5, Support/Maturity 4/5, Balanced Read/Write.
- **How to read:** Read top-to-bottom across the 6 star criteria and check the purple triangle centered on the Read/Write gradient bar.
- **Key insight:** RDBMS dominates on ACID consistency (5/5) and maturity (4/5), trading off horizontal partition tolerance (1/5) and throughput scaling (2/5).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-25.svg

```text
RDBMS: Learn 4★ | Model 3★ | Scale 2★ | Avail 1★ | Consist 5★ | Maturity 4★ | R/W: Balanced
```

### Figure 6-26 (p. 166, PDF 184) — Key-Value Databases — Adoption Star Ratings
- **What it shows:** Book star ratings for Key-Value DBs (Redis, DynamoDB, Riak): Learning 3/5, Modeling 1/5, Scalability 4/5, Availability/Partition 4/5, Consistency 2/5, Support/Maturity 3/5, Read-heavy priority.
- **How to read:** Compare the strong 4/5 Scalability & Availability bars against 1/5 Data Modeling (opaque blob values, lookup only by key).
- **Key insight:** Ideal for fast key-indexed reads (sessions, caches, reference codes) where the client already knows the key and needs no joins or ad-hoc queries.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-26.svg

```text
Key-Value: Learn 3★ | Model 1★ | Scale 4★ | Avail 4★ | Consist 2★ | Maturity 3★ | R/W: Read-heavy
```

### Figure 6-27 (p. 168, PDF 186) — Document Databases — Adoption Star Ratings
- **What it shows:** Book star ratings for Document DBs (MongoDB, CouchDB, Marklogic): Learning 3/5, Modeling 3/5, Scalability 2/5, Availability/Partition 3/5, Consistency 2/5, Support/Maturity 3/5, Read-leaning priority.
- **How to read:** Notice balanced 3/5 scores across Learning, Modeling, Availability, and Community—making Document DBs the most widely adopted NoSQL family.
- **Key insight:** Human-readable JSON/XML documents with secondary indexes forgive evolving aggregate schemas—which is why Sysops Squad selects a Document DB for Customer Surveys.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-27.svg

```text
Document: Learn 3★ | Model 3★ | Scale 2★ | Avail 3★ | Consist 2★ | Maturity 3★ | R/W: Read-leaning
```

### Figure 6-28 (p. 170, PDF 188) — Column Family Databases — Adoption Star Ratings
- **What it shows:** Book star ratings for Column Family DBs (Cassandra, Scylla, Druid): Learning 2/5, Modeling 1/5, Scalability 4/5, Availability/Partition 4/5, Consistency 1/5, Support/Maturity 2/5, Write-heavy priority.
- **How to read:** Spot the purple slider shifted far right toward Write—the ONLY database family in Chapter 6 optimized strongly for high write volume (SSTables, commit logs, memtables).
- **Key insight:** Choose Column Family stores for massive sparse write workloads and RF=3 cluster resilience when row-key design effort and tunable consistency are acceptable.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-28.svg

```text
Column Family: Learn 2★ | Model 1★ | Scale 4★ | Avail 4★ | Consist 1★ | Maturity 2★ | R/W: Write-heavy
```

### Figure 6-29 (p. 171, PDF 189) — In Graph Databases, Edge Direction Has Significance When Querying
- **What it shows:** Two nodes—TicketID: 4235143 (blue) and Customer: Neal (amber)—linked by a directed TICKET_CREATED edge.
- **How to read:** Read arrow direction: outgoing TICKET_CREATED from Ticket node vs. incoming TICKET_CREATED into Customer node.
- **Key insight:** Mixing up edge directions breaks graph queries, and changing relationship types later is expensive because every edge must be recreated across both nodes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-29.svg

```text
(TicketID: 4235143) ---[TICKET_CREATED]---> (Customer: Neal)
```

### Figure 6-30 (p. 172, PDF 190) — Graph Databases — Adoption Star Ratings
- **What it shows:** Book star ratings for Graph DBs (Neo4j, Infinite Graph, TigerGraph): Learning 1/5, Modeling 2/5, Scalability 3/5, Availability/Partition 3/5, Consistency 3/5, Support/Maturity 2/5, Read-heavy priority.
- **How to read:** Note steep Learning (1/5) paired with solid 3/5 Scalability, Availability, and ACID Consistency (e.g., Neo4j) plus Read-heavy traversal optimization.
- **Key insight:** Graph DBs persist relationships physically so multi-hop traversals (Cypher, Gremlin, Dijkstra) run blazingly fast without query-time joins, though sharding writes is hard.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-30.svg

```text
Graph: Learn 1★ | Model 2★ | Scale 3★ | Avail 3★ | Consist 3★ | Maturity 2★ | R/W: Read-heavy
```

### Figure 6-31 (p. 174, PDF 192) — NewSQL Databases — Adoption Star Ratings
- **What it shows:** Book star ratings for NewSQL DBs (VoltDB, NuoDB, ClustrixDB): Learning 3/5, Modeling 3/5, Scalability 3/5, Availability/Partition 3/5, Consistency 2/5 (figure rating; prose notes strong ACID), Support/Maturity 2/5, Balanced Read/Write.
- **How to read:** Check the even 3/5 profile across Learning, Modeling, Scalability, and Availability with centered Balanced Read/Write slider.
- **Key insight:** NewSQL bridges SQL/ACID familiarity with multi-active horizontal sharding (e.g., CockroachDB surviving disk/machine/DC failures).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-31.svg

```text
NewSQL: Learn 3★ | Model 3★ | Scale 3★ | Avail 3★ | Consist 2★ | Maturity 2★ | R/W: Balanced
```

### Figure 6-32 (p. 175, PDF 193) — Cloud Native Databases — Adoption Star Ratings
- **What it shows:** Book star ratings for Cloud Native DBs (Snowflake, Amazon Redshift, Datomic): Learning 2/5, Modeling 2/5, Scalability 4/5, Availability/Partition 3/5, Consistency 3/5, Support/Maturity 2/5, Read-heavy priority.
- **How to read:** Notice top 4/5 Scalability (elastic cloud allocation traded off against price) paired with lower 2/5 Learning/Maturity due to vendor-specific models (e.g., Datomic/Clojure EAVT).
- **Key insight:** Cloud native databases minimize DBA ops toil and zero upfront CapEx, shifting the core trade-off to cloud pricing and specialized talent.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-32.svg

```text
Cloud Native: Learn 2★ | Model 2★ | Scale 4★ | Avail 3★ | Consist 3★ | Maturity 2★ | R/W: Read-heavy
```

### Figure 6-33 (p. 177, PDF 195) — Time-Series Databases — Adoption Star Ratings
- **What it shows:** Book star ratings for Time-Series DBs (InfluxDB, TimescaleDB): Learning 1/5, Modeling 2/5, Scalability 4/5, Availability/Partition 2/5, Consistency 3/5, Support/Maturity 2/5, Read-heavy priority.
- **How to read:** Note 4/5 Scalability for append-only timestamped metrics and 1/5 Learning (unlearning update/delete habits).
- **Key insight:** Purpose-built for time-window analytics (IoT, observability, ticket state history); keep tags atomic (ticket_status=Open, ticket_id=374737, never concatenated).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-33.svg

```text
Time-Series: Learn 1★ | Model 2★ | Scale 4★ | Avail 2★ | Consist 3★ | Maturity 2★ | R/W: Read-heavy
```

### Figure 6-34 (p. 181, PDF 199) — Tables and Relationships in the Sysops Survey Data Domain
- **What it shows:** Relational 1-to-many schema connecting Survey (survey_id pk, created_date, description) to Question (question_id pk, survey_id fk, question, answer_options, answer_type).
- **How to read:** Read left-to-right along the 1 -> * foreign key line joining Survey to Question.
- **Key insight:** Relational normalization made simple survey changes painful for UI developer Skyler and slow for Marketing/Parker.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-34.svg

```text
[Survey (survey_id PK)] 1 -------- * [Question (question_id PK, survey_id FK)]
```

### Figure 6-35 (p. 181, PDF 199) — Relational Data in Tables for Survey and Question
- **What it shows:** Sample relational rows: Surveys 19998 & 19999 (May 20 2022) and Questions 50000 ({Yes,No}, Boolean) & 50001 ({1,2,3,4,5}, Option) for survey 19999.
- **How to read:** Match survey_id=19999 in the top Survey table to the two child rows in the bottom Question table.
- **Key insight:** Seeing concrete relational rows side-by-side highlights the impedance mismatch with rendering dynamic JSON surveys in the UI.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-35.svg

```text
Survey(19999) -> Question(50000: Boolean {Yes,No}) + Question(50001: Option {1,2,3,4,5})
```

### Figure 6-36 (p. 182, PDF 200) — Survey Model With Single Aggregate (Embedded Questions)
- **What it shows:** Document-DB aggregate keyed by <survey_id> embedding created_date, description, and the full questions[] array directly inside one JSON document (Example 6-3).
- **How to read:** Follow the left callouts distinguishing Aggregate identifier (<survey_id>) from Aggregate value (<Survey> with nested questions).
- **Key insight:** Chosen in ADR-04: with only 5 survey types, trading minor question duplication for single-get UI rendering and rapid Marketing edits is a clear win.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-36.svg

```text
[<survey_id>: { created_date, description, questions: [ {q50001}, {q50000} ] }]  (1 get!)
```

### Figure 6-37 (p. 183, PDF 201) — Survey Model With Multiple Aggregates With References
- **What it shows:** Alternative Document-DB model splitting <Survey> (holding only [{question_id, order}] references) from standalone <Question> aggregates (Example 6-4).
- **How to read:** Compare the two separate containers (<survey_id> and <question_id>) linked via References to children—eliminating duplication at the cost of extra lookups.
- **Key insight:** Always model BOTH single-aggregate and multi-aggregate alternatives visually so database and UI teams can weigh reuse vs. read/render simplicity objectively.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-6-37.svg

```text
[<survey_id>: questions=[ref:50001, ref:50000]]  --->  [<question_id>: question, options]
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] Amazon Aurora DSQL GA (May 2025): PostgreSQL-Compatible Multi-Active Serverless Distributed SQL Shifts Chapter 6's RDBMS vs. NewSQL Matrix (2025-05-27)
- **Primary source:** https://docs.aws.amazon.com/aurora-dsql/latest/userguide/what-is-aurora-dsql.html (Amazon Web Services (AWS Database Engineering) · AWS Official Documentation — Amazon Aurora DSQL User Guide)
- **What changed:** Amazon Aurora DSQL reached General Availability on May 27, 2025 as a serverless, PostgreSQL-compatible distributed SQL engine delivering active-active multi-Region strong consistency, independent read/write/compute/storage scaling, and zero infrastructure management (99.99% single-Region / 99.999% multi-Region availability)—materially expanding the Cloud Native + NewSQL category beyond the 2021 offerings (VoltDB, MemSQL, single-AZ Redshift) cataloged in Chapter 6.
- **Relation to Ch. 5:** Updates Chapter 6's NewSQL and Cloud Native sections (pp. 173–176): confirms the authors' observation that wire-compatible multi-active SQL engines erode traditional single-leader RDBMS scaling limits, while noting that distributed SQL still introduces optimistic concurrency/latency trade-offs and does not eliminate bounded-context ownership rules (Ch. 9).
- **Engineering takeaway:** Re-evaluate Chapter 6's star ratings for Cloud Native / NewSQL when selecting operational stores for globally distributed services, while keeping separate schemas/clusters per domain bounded context.
