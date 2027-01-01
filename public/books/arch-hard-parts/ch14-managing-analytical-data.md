# SAHP Chapter 14: Managing Analytical Data

- **Book:** Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edition:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Pages:** pp. 381–398 (PDF 399–416)
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts/ch14-managing-analytical-data
- **Verification:** 9.5/10 (2027-01-01) · Ledger 11/18 extracted

> **Plain-language summary:** Chapter 14 applies trade-off analysis to analytical data architectures, contrasting technically partitioned centralized patterns—Data Warehouse (Star Schema ETL) and Data Lake (on-demand ELT)—against Zhamak Dehghani's domain-partitioned Data Mesh (four principles, Source-Aligned/Aggregate/Fit-for-Purpose Data Product Quanta, cooperative quantum rules using Parallel or Anthology Sagas), culminating in Sysops Squad's Tickets DPQ, Experts Supply DPQ, and ADR-14.

## §14.1 · Previous Approaches: Data Warehouse (Star Schema) & Data Lake (381–389)

> **Plain idea:** Analytical and operational data serve fundamentally different goals, yet both traditional solutions—the Data Warehouse ('extract, transform, load' into a central Star Schema) and the Data Lake ('extract, load, transform on demand' into a central raw store)—partition data technically rather than by business domain. Both approaches strip data away from its domain owners, producing brittle ETL pipelines, organizational bottlenecks, hard-to-discover relationships, and PII compliance hazards.

In the chapter opening (Tuesday, May 31, 13:23), Dana (the data architect) asks Logan how Sysops Squad will glue its newly split service databases back together for predictive planning, data science, and analytics. The split between operational (OLTP) and analytical data has existed since client/server computing separated application logic from network database servers, making historical cross-system queries desirable while heavy analytical aggregations threatened transactional workloads.

**The Data Warehouse (pp. 382–385):** Designed around centralized ETL (extract, transform, load) from relational databases into a dedicated analytical store. Its seven core characteristics are: (1) data extracted from many sources; (2) transformed into a single schema—typically a **Star Schema** (dimensional model separating quantifiable **facts** such as hourly rate, time to repair, and distance to client from descriptive **dimensions** such as squad member specialties, names, and store locations, purposely denormalized for faster aggregations, data cubes, and multidimensional queries); (3) loaded regularly into the warehouse; (4) analysis performed directly on the warehouse's high-capacity compute; (5) operated by specialized data analysts who must duplicate domain knowledge; (6) producing BI reports and dashboards; (7) via a SQL-ish interface. Despite centralized consolidation and dedicated isolation (Table 14-1, p. 385), data warehouses suffer six major failings: **integration brittleness** (any domain schema change breaks import/transformation pipelines), **extreme partitioning of domain knowledge** (partial Venn-diagram overlap among developers, architects, DBAs, and data scientists), **complexity** (a separate ecosystem tightly coupled to operational domains), **limited functionality for intended purpose** (huge pre-cloud infrastructure cost unable to answer newly requested reports), **synchronization bottlenecks** (converging independent operational streams impacts source systems), and **operational vs. analytical contract differences** embedded rigidly inside ingestion pipelines.

**The Data Lake (pp. 386–389):** Popularized as microservices emerged (notably Martin Fowler's 2015 bliki post cited on p. 386), the Data Lake swung the design pendulum to the opposite pole: inverting 'transform and load' into **'load and transform'** (reactive on-demand transformation instead of proactive upfront Star Schemas, which also suits machine learning models needing semi-raw data). Its three defining characteristics are: data extracted from many sources in mostly raw/native form (or column-based snapshots), loaded into a centralized cloud lake via regular dumps, and consumed by data scientists who discover and aggregate datasets ad hoc. Table 14-2 (p. 388) captures its trade-offs—less structure, less upfront transformation, and better fit for distributed architectures vs. difficulty understanding relationships and required ad hoc transformations. Crucially, the Data Lake still fails on three deep structural issues: **difficulty discovering proper assets** (domain relationships evaporate in the unstructured lake), **PII and sensitive data exposure** (data scientists stitching disparate raw dumps together can violate privacy laws), and **technical rather than domain partitioning** (splitting ingestion, transformation, loading, and serving pipelines away from business domains), leaving behind brittle cleansing pipelines, downstream data-quality bottlenecks, and batch-induced data staleness.

### Principle: Avoid Technical Partitioning That Strips Analytical Data From Its Domain Context
- **Rule:** Recognize that both centralized Data Warehouses (ETL) and centralized Data Lakes (ELT) partition data technically rather than by domain, inevitably recreating pipeline brittleness, discovery friction, and PII governance risks in microservice architectures.
- **Rationale:** Domain owners hold the exact semantic context—including schema intent and PII sensitivity—needed to safely transform and publish analytical data; moving raw or re-schematized copies into a centralized technical silo forces distant analysts to reverse-engineer domain meaning.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Data Warehouse extracts operational data from many sources, transforms it into a single denormalized Star Schema (facts like hourly rate, time to repair, distance to client; dimensions like squad specialties, names, store locations), and serves BI dashboards via SQL-ish interfaces (pp. 382–384).
- Data Warehouse trade-offs (Table 14-1, p. 385): Centralized consolidation and dedicated analytics isolation vs. extreme partitioning of domain knowledge, integration brittleness, complexity, and limited functionality for intended purpose (plus synchronization bottlenecks and operational vs. analytical contract differences discussed in prose).
- Data Lake inverts 'transform and load' to 'load and transform' (referenced via Martin Fowler's 2015 bliki post, p. 386), better fitting ML models and distributed architectures, but still suffers from difficult asset discovery, PII/privacy stitching hazards, technical partitioning, brittle cleansing pipelines, downstream quality bottlenecks, and batch data staleness (Table 14-2, pp. 386–389).

**What we infer:**
- Notice that the Data Warehouse and Data Lake represent opposite extremes of schema timing (schema-on-write vs. schema-on-read), yet share the exact same underlying architectural root cause: centralized technical partitioning divorced from domain ownership.

*The Sysops Squad Star Schema fact/dimension examples (hourly rate, time to repair, distance to client vs. squad specialties, names, store locations) are extracted directly from the sidebar 'The Star Schema' on printed p. 384 (PDF p. 402).*

### Worked Example (Created): Sysops Squad Star Schema vs. Centralized Data Lake Diagnosis
- **Scenario:** Dana and Logan evaluate whether Sysops Squad's newly decomposed microservices should feed a centralized Data Warehouse or a centralized Data Lake to support predictive expert planning and ML models (pp. 381–389).
- **Implementation:** A Star Schema would extract Sysops facts (`hourly_rate`, `time_to_repair`, `distance_to_client`) and dimensions (`squad_specialties`, `expert_names`, `store_locations`) through brittle ETL pipelines that break whenever service schemas evolve and strip ML features. A Data Lake avoids upfront Star Schema rigidity but dumps raw tables into a centralized store where PII can be stitched together and domain relationships disappear.

```text
Centralized Analytical Patterns Compared (pp. 382–389):
1) Data Warehouse (ETL — Transform then Load, Technical Partitioning)
   [Service DBs] --ETL/Star Schema--> [Warehouse: Facts(rate, repair_time, dist) + Dims(skills, names, stores)] --> [BI Analysts]
   Fails on: brittle ETL pipelines, domain-knowledge split, ML raw-data needs, sync bottlenecks.

2) Data Lake (ELT — Load then Transform on Demand, Technical Partitioning)
   [Service DBs] --Raw Dumps--> [Central Data Lake] --Ad Hoc Transform--> [Data Scientists / ML]
   Fails on: asset discovery friction, PII privacy stitching risk, cleansing bottlenecks, batch staleness.
```

- **Outcome:** Both centralized patterns contradict Sysops Squad's domain-partitioned microservices architecture, motivating a decentralized, domain-aligned approach: Data Mesh.

### How to Apply
1. 1. Separate operational OLTP workloads from analytical/ML workloads so heavy aggregations never degrade live transactions.
2. 2. Audit whether your analytical architecture is technically partitioned (central ETL/ELT team far from domain teams) or domain-partitioned.
3. 3. Evaluate Data Warehouse only when schemas are stable/monolithic and primary outputs are predictable SQL BI dashboards.
4. 4. If operating domain-partitioned microservices with active schema evolution, ML training, and strict PII compliance, treat centralized Data Warehouse and Data Lake failures as drivers toward Data Mesh.
- **Where to use:** Comparing analytical data architectures during monolith-to-microservices migrations or diagnosing why centralized BI/data-lake teams have become organizational bottlenecks.
- **When NOT to use:** Do not force a traditional centralized Data Warehouse on fast-evolving microservices with ML workloads, and do not dump uncurated PII tables into an ungoverned Data Lake.
- **Verification:** PII ownership and redaction rules are enforced by the originating domain before analytical exposure. Analytical schema changes do not require synchronized lockstep deployments across unrelated operational services and a central ETL team.

### Trade-Offs & Common Mistakes
- **Data Warehouse (ETL Star Schema) vs. Data Lake (ELT Load-then-Transform)?** Data Warehouse (Table 14-1): Centralized consolidation & isolated analytics silo vs. extreme partitioning of domain knowledge, integration brittleness, complexity, and limited functionality. Data Lake (Table 14-2): Less structured, less upfront transformation, better suited to distributed architectures vs. difficulty understanding relationships and required ad hoc transformations (plus PII/staleness risks).
- [Anti-pattern] Assuming switching from a Data Warehouse to a Data Lake solves domain coupling—both remain technically partitioned and leave PII and discovery headaches unresolved.
- [Anti-pattern] Ignoring how batch synchronization pipelines couple back into operational databases and introduce stale analytics.

### Links
- [extends] **fundamentos-arq/ch02-architectural-thinking**: Applies FSA2's technical vs. domain partitioning trade-off directly to analytical data stores (Warehouse & Lake vs. Domain-owned data).
- [connects] **ai-engineering/ch08-dataset-engineering**: Connects to AI Engineering's dataset engineering: ML models require domain-contextualized, PII-governed data rather than brittle BI star schemas.

- **Search terms:** Data Warehouse Star Schema facts dimensions ETL Data Lake ELT Martin Fowler technical partitioning domain partitioning PII staleness analytical operational data

---

## §14.2 · The Data Mesh, Four Principles, Data Product Quantum (DPQ) & Coupling Rules (389–394)

> **Plain idea:** Data Mesh (created by Zhamak Dehghani) brings domain-oriented decoupling and sidecar orthogonality to analytical data via four sociotechnical principles: domain ownership of data, data as a product, a self-serve data platform, and computational federated governance. Its core architectural building block is the Data Product Quantum (DPQ)—an operationally independent cooperative quantum paired tightly with its domain service via async eventual consistency (Parallel or Anthology Saga) and exposed loosely to downstream analytics consumers.

Inspired by domain-oriented microservices, service meshes, and the Sidecar pattern for orthogonal coupling (Chapter 8, pp. 234–238), Zhamak Dehghani defined **Data Mesh** as 'a sociotechnical approach to sharing, accessing, and managing analytical data in a decentralized fashion' aligned with business domains for peer-to-peer analytical consumption (reporting, ML model training, insights) without a centralized warehouse/lake bottleneck (p. 389).

Data Mesh rests on **four foundational principles (pp. 389–390)**: (1) **Domain ownership of data**—analytical data is owned and shared peer-to-peer by the originating or first-class consuming domains rather than a central data team; (2) **Data as a product**—domains serve discoverable, understandable, timely, secure, high-quality data with product roles and success metrics, realized architecturally by a new quantum called the **Data Product Quantum (DPQ)**; (3) **Self-serve data platform**—platform capabilities empower domain teams with declarative DPQ creation, mesh-wide search/discovery, data lineage, and knowledge graphs; (4) **Computational federated governance**—a federated council of domain data product owners defines global compliance, security, privacy, quality, and interoperability policies that are automated as code and executed by a **platform-supplied embedded sidecar** inside every DPQ at read/write access points.

**Data Product Quantum (DPQ) & Cooperative Quanta (pp. 390–393):** Inside a business domain (Figure 14-1, p. 391), the DPQ sits adjacent to the operational microservice (`Service Alpha`), containing its own analytical code and database so it is operationally independent yet tightly aligned with its domain. The book identifies three DPQ types (pp. 391–392): **Source-aligned (native) DPQ** (provides analytical data on behalf of its collaborating operational microservice), **Aggregate DPQ** (aggregates multiple inputs synchronously or asynchronously), and **Fit-for-purpose DPQ** (custom-built for specific reporting, BI, or ML requirements). Each DPQ acts as a **cooperative quantum** (Figure 14-2, p. 392): operationally separate from its cooperator service, communicating with it via **asynchronous communication and eventual consistency** with **tight internal contract coupling**, while exposing **loose contract coupling** (sync SQL or async streams) to downstream Analytics Quanta—mirroring how operational services connect orthogonally through their service-mesh sidecars (`circuit breaker`, `Logging`, `monitoring`) to the `Service plane`.

**Coupling Rules & Trade-Offs (pp. 393–394):** To operate, the downstream **Analytics Quantum** has **static quantum coupling** to the individual Data Product Quanta it requires for information (making synchronous SQL or asynchronous calls depending on the request, p. 393); likewise, because analytical reporting is a required system capability, each DPQ and its transport belong to static coupling while remaining orthogonal to internal operational code changes. Dynamically, a data sidecar/DPQ **must ALWAYS use an asynchronous + eventually consistent saga pattern**—specifically **Parallel Saga(aeo)** (p. 346) or **Anthology Saga(aec)** (p. 349)—and **never** impose synchronous atomic transactions between operational and analytical stores, which would destroy orthogonal decoupling and hurt operational characteristics. Table 14-3 (p. 394) summarizes Data Mesh trade-offs: highly suitable for microservices, follows modern architecture/engineering practices, delivers excellent operational-vs-analytical decoupling, and enables loosely coupled analytical evolution via careful contracts—at the cost of requiring contract coordination with the DPQ and requiring asynchronous communication plus eventual consistency (making it a poor fit when operational and analytical data must stay strictly in sync at all times).

### Principle: Decouple Operational and Analytical Data via Cooperative DPQs Using Async Eventual Consistency Only
- **Rule:** Pair each domain microservice with an operationally independent Data Product Quantum (cooperative quantum) fed strictly asynchronously with eventual consistency (Parallel Saga or Anthology Saga)—tightly coupled inside the domain, loosely coupled to external analytics consumers, and governed via platform-embedded policy sidecars.
- **Rationale:** Synchronous or atomic transactions between operational databases and analytical stores destroy the operational isolation of microservices; cooperative DPQs keep domain ownership, PII control, and schema context intact while protecting operational SLA characteristics.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Data Mesh is founded on four principles: Domain ownership of data, Data as a product, Self-serve data platform, and Computational federated governance (with platform-supplied embedded sidecars executing policies at data read/write) (pp. 389–390).
- Three DPQ types: Source-aligned (native) DPQ, Aggregate DPQ, and Fit-for-purpose DPQ (pp. 391–392).
- A DPQ is a cooperative quantum: operationally independent, communicating with its domain service via async eventual consistency with tight contract coupling, and exposing loose contract coupling to the Analytics Quantum (Figs. 14-1 & 14-2, pp. 391–393).
- From a dynamic coupling standpoint, a data sidecar should ALWAYS implement Parallel Saga(aeo) (p. 346) or Anthology Saga(aec) (p. 349)—never a transactional sync requirement between operational and analytical data (p. 393).
- Table 14-3 (p. 394) lists four advantages and two disadvantages of Data Mesh.

**What we infer:**
- Notice the typo 'Aggregate DQP' in the printed book on p. 391 (and 'DQP' on p. 395); it refers to the same Data Product Quantum (DPQ) concept defined on p. 390.

*All definitions, four principles, three DPQ types, cooperative quantum rules, saga references (Parallel Saga / Anthology Saga), and Table 14-3 rows come verbatim from printed pp. 389–394 (PDF pp. 407–412).*

### Worked Example (Created): Cooperative Quantum Architecture: Alpha/Beta Services + DPQs + Analytics Quantum (Figs. 14-1 & 14-2)
- **Scenario:** Two domain-partitioned microservices (`Service Alpha` and `Beta Service`) need to expose analytical data to an `Analytics Quantum` without sharing operational databases or degrading operational SLAs (pp. 391–393).
- **Implementation:** Each domain deploys an operationally independent DPQ (`Alpha DPQ`, `Beta DPQ`) inside its domain boundary. Each service pushes updates asynchronously (Parallel or Anthology Saga) to its cooperative DPQ over a Tight internal contract; meanwhile, operational cross-cutting concerns (`circuit breaker`, `Logging`, `monitoring`) stay isolated in the service-mesh Sidecar connected to the Service Plane. The Analytics Quantum reads from `Alpha DPQ` and `Beta DPQ` over Loose contracts (sync SQL or async streams).

```text
Data Mesh Cooperative Quantum Topology (Fig. 14-2, p. 392):
                    [ Analytics Quantum (code + DB) ]
                      ^                           ^
             Loose (sync/async)           Loose (sync/async)
                      v                           v
  +--- Domain Alpha -----------+   +--- Domain Beta ------------+
  | [Alpha DPQ] <--Tight/Async-|   |-Tight/Async--> [Beta DPQ]  |
  |                [Svc Alpha] |   | [Beta Svc]                 |
  |                [Sidecar]---+-->| Service Plane <--[Sidecar] |
  +----------------------------+   +----------------------------+
  Dynamic coupling rule (p. 393): DPQ feed MUST be Parallel Saga(aeo) or Anthology Saga(aec).
```

- **Outcome:** Preserves domain ownership, isolates analytical queries from OLTP traffic, and allows both operational services and downstream analytics to evolve independently.

### How to Apply
1. 1. Align analytical ownership with business domains: each domain team owns both its operational microservice(s) and its source-aligned DPQ(s).
2. 2. Stand up a self-serve data platform offering declarative DPQ scaffolding, catalog discovery, lineage, and embedded computational governance sidecars.
3. 3. Wire each microservice to its cooperative DPQ strictly asynchronously with eventual consistency (Parallel Saga or Anthology Saga)—never atomic two-phase sync.
4. 4. Publish well-defined, loose analytical contracts (daily snapshots, event streams, or SQL query ports) from each DPQ and compose Aggregate / Fit-for-purpose DPQs for cross-domain BI or ML use cases.
- **Where to use:** Modern distributed architectures (especially microservices) with well-contained transactionality, clear domain boundaries, and growing cross-domain BI/ML analytical needs.
- **When NOT to use:** Avoid Data Mesh when analytical and operational data must remain strictly synchronized in real time at all times, or in small monolithic organizations lacking microservices domain maturity and platform investment.
- **Verification:** Every domain DPQ uses asynchronous, eventually consistent ingestion (Parallel Saga or Anthology Saga) with zero synchronous transaction coupling to its operational service. Computational governance policies (PII, access control, interoperability, quality) execute automatically in the platform-managed DPQ sidecar.

### Trade-Offs & Common Mistakes
- **Centralized Technical Partitioning (Warehouse/Lake) vs. Domain-Partitioned Data Mesh?** Advantages (Table 14-3): Highly suitable for microservices architectures; Follows modern architecture principles and engineering practices; Allows excellent decoupling between analytical and operational data; Carefully formed contracts allow loosely coupled evolution of analytical capabilities. Disadvantages (Table 14-3): Requires contract coordination with data product quantum; Requires asynchronous communication and eventual consistency.
- [Anti-pattern] Trying to keep a DPQ atomically/synchronously in sync with its operational service, breaking orthogonal decoupling and dragging analytical outages into live transactions.
- [Anti-pattern] Treating Data Mesh as purely a technology deployment without the sociotechnical self-serve platform and federated computational governance council.

### Links
- [extends] **arch-hard-parts/ch08-reuse-patterns**: Extends Chapter 8's Sidecar and Service Mesh orthogonal coupling pattern into Data Mesh's Data Product Quantum and embedded governance sidecars.
- [connects] **arch-hard-parts/ch12-transactional-sagas**: Explicitly mandates Chapter 12's Parallel Saga(aeo) or Anthology Saga(aec) for every DPQ feed so operational SLAs stay isolated from analytics.

- **Search terms:** Data Mesh Zhamak Dehghani four principles domain ownership data as a product self-serve data platform computational federated governance DPQ Data Product Quantum source-aligned aggregate fit-for-purpose cooperative quantum Parallel Saga Anthology Saga

---

## §14.3 · Sysops Squad Saga: Data Mesh, Experts Supply DPQ & ADR-14 (All-or-None Daily Snapshots) (394–397)

> **Plain idea:** Sysops Squad applies Data Mesh incrementally to enable predictive expert supply planning across skill sets and geographies. Within the Ticket Management Domain, Ticket Maintenance and Ticket Assignment each maintain a native DPQ feeding an aggregate Tickets DPQ (exposing daily file and tabular snapshots); downstream, a new fit-for-purpose Experts Supply DPQ aggregates async feeds from Experts, Tickets Data, and Surveys DPQs to train an ML forecast app and trend report—protected by ADR-14's all-or-none daily snapshot rule and two concrete fitness functions.

In the closing Sysops Squad saga (Friday, June 10, 09:55, pp. 394–397), Logan, Dana, and Addison design a data-driven capability for **expert supply planning** (forecasting skill-set demand across geographical locations over time to drive recruitment and training). Rather than building a monolithic warehouse up front, Sysops Squad adopts Data Mesh incrementally: every newly built microservice includes a source-aligned DPQ maintained by its domain team.

Inside the **Ticket Management Business Domain (Figure 14-3, p. 395)**, `Ticket Maintenance` and `Ticket Assignment` each maintain a cooperative native DPQ (`Tickets completed` and `Tickets assigned` asynchronous streams) that feed an aggregate **Tickets DPQ**—its own architecture quantum exposing two analytical output ports: **All tickets daily file snapshot** and **All tickets daily tabular snapshot**. Meanwhile, the **data mesh platform team** provides self-serve discovery, DPQ creation tooling, continuous downtime/governance monitoring, and uniform sidecar policy upgrades guided by a **global federated governance group** (domain data product owners + security, legal, risk, compliance SMEs + platform product owners).

To power expert supply forecasting, Addison designs a new aggregate/fit-for-purpose **Experts Supply DPQ (Figure 14-4, p. 396)** whose first data product (`supply recommendations`) trains an **Experts demand forecast ML app** and generates an **Experts' skill set trend analysis report** using asynchronous inputs from three existing DPQs: **Tickets DPQ** (long-term view of tickets raised/resolved), **User Maintenance / Experts DPQ** (daily snapshots of expert profiles), and **Surveys DPQ** (log of customer survey results).

Logan raises a subtle analytical failure mode: what if a feeder DPQ drops messages for part of a day? Dana confirms that **no data for a day is far better than incomplete data**, because partial traffic looks falsely like lower demand and corrupts trend analysis; an empty day can simply be exempted as long as exemptions remain rare. Addison captures this invariant in **ADR-14 (p. 397)** with two automated **fitness functions**: (1) **Complete daily snapshot**—inspect incoming message timestamps and mark the day exempt if any gap exceeds **one minute** given typical volume; (2) **Consumer-driven contract fitness function** between Ticket DPQ and Expert Supply DPQ so internal evolution of the Ticket Domain never silently breaks downstream forecasting.

### Principle: Prefer Exempting a Missing Analytical Period Over Ingesting Silently Incomplete Data
- **Rule:** Protect analytical and ML trend DPQs with explicit all-or-none completeness ADRs and automated timestamp-gap plus Consumer-Driven Contract fitness functions rather than letting partial feeds silently skew forecasts.
- **Rationale:** Missing-data gaps look indistinguishable from real demand drops inside statistical and ML models unless automatically detected and excluded; CDC fitness functions simultaneously preserve loose coupling as upstream domains evolve.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Figure 14-3 (p. 395) shows the Ticket Management Business Domain with Ticket Maintenance + native DPQ (`Tickets completed`) and Ticket Assignment + native DPQ (`Tickets assigned`) feeding the aggregate Tickets DPQ, which publishes 'All tickets daily file snapshot' and 'All tickets daily tabular snapshot'.
- Figure 14-4 (p. 396) shows Experts Supply DPQ consuming async inputs from Experts DPQ (User Maintenance DPQ), Tickets Data DPQ, and Surveys DPQ to serve the 'Experts demand forecast ML app' (`supply recommendations`) and 'Experts' skill set trend analysis report'.
- ADR-14 (p. 397) specifies complete daily snapshots or none, loose contracts between source feeds and Expert Supply DPQ, and two concrete fitness functions: (1) Complete daily snapshot (>1 minute timestamp gap marks day exempt), and (2) Consumer-driven contract fitness function between Ticket DPQ and Expert Supply DPQ.

**What we infer:**
- Notice how Chapter 14 unites Chapters 12, 13, and 14 in one concrete Sysops Squad artifact: asynchronous eventual consistency (Ch. 12), loose Consumer-Driven Contracts (Ch. 13), and Data Product Quanta + federated governance sidecars (Ch. 14).

*Complete ADR-14 text, both fitness functions, and Figures 14-3 & 14-4 Sysops Squad topology extracted directly from printed pp. 394–397 (PDF pp. 412–415).*

### Worked Example (Created): ADR-14: Ensure That Expert Supply DPQ Sources Supply an Entire Day's Data or None
- **Scenario:** Sysops Squad builds the Experts Supply DPQ aggregating Tickets DPQ, Experts (User Maintenance) DPQ, and Surveys DPQ to train the Experts demand forecast ML app and produce skill-set trend reports, and must prevent partial-day outages from skewing trends (pp. 395–397).
- **Implementation:** Enforce all-or-none daily snapshots over loosely coupled source contracts, guarded by two automated fitness functions: timestamp gap detection (>1 minute gap marks the day exempt) and a Consumer-Driven Contract test between Ticket DPQ and Expert Supply DPQ.

```text
ADR: Ensure that Expert Supply DPQ Sources Supply an Entire Day's Data or None
(printed p. 397 / PDF p. 415)

Context:
  The Expert Supply DPQ performs trend analysis over specified time periods.
  Incomplete data for a particular day will skew trend results and should be avoided.

Decision:
  - We will ensure that each data source for the Expert Supply DPQ receives complete
    snapshots for daily trends or no data for that day, allowing data scientists to
    exempt that day.
  - The contracts between source feeds and the Expert Supply DPQ should be loosely
    coupled to prevent brittleness.

Consequences:
  - If too many days become exempt because of availability or other problems,
    accuracy of trends will be negatively impacted.

Fitness functions:
  1. Complete daily snapshot: Check timestamps on messages as they arrive. Given
     typical message volume, any gap of more than one minute indicates a gap in
     processing, marking that day as exempt.
  2. Consumer-driven contract fitness function for Ticket DPQ and Expert Supply DPQ:
     To ensure that internal evolution of the Ticket Domain doesn't break the
     Experts Supply DPQ.
```

- **Outcome:** Protects ML supply recommendations and skill-set trend reports from silent partial-day corruption while keeping source domains loosely coupled and independently evolvable.

### How to Apply
1. 1. Build Data Mesh incrementally: attach native source-aligned DPQs to new microservices first, then add domain aggregate DPQs (like Tickets DPQ) as analytical consumers emerge.
2. 2. Form a global federated governance group (domain DPQ owners + security/legal/risk/compliance SMEs + platform owners) to standardize sharing contracts, async transport, and access policies executed in uniform platform sidecars.
3. 3. Compose fit-for-purpose DPQs (like Experts Supply DPQ) from existing DPQ endpoints over loose async contracts.
4. 4. Pair every analytical/ML DPQ with explicit data-completeness ADRs and automated fitness functions (timestamp-gap checks + Consumer-Driven Contracts).
- **Where to use:** Cross-domain ML forecasting, operational trend reporting, and incremental Data Mesh rollouts in microservice ecosystems.
- **When NOT to use:** Do not rely solely on exempting incomplete days if upstream availability is chronically unstable—as ADR-14 warns, too many exempt days degrade trend accuracy.
- **Verification:** Timestamp-gap fitness function triggers automatically on any >1 minute processing gap and marks that day exempt. Consumer-Driven Contract fitness function runs continuously between Ticket DPQ and Expert Supply DPQ.

### Trade-Offs & Common Mistakes
- **Exempting Incomplete Analytical Days vs. Ingesting Partial Feeds (ADR-14)?** Exempting incomplete days prevents false low-traffic trend distortions, at the risk of degraded forecast accuracy if upstream availability gaps cause too many exempt days. Incremental DPQ adoption avoids big-bang warehouse investments while requiring sustained platform and federated governance coordination.
- [Anti-pattern] Feeding partial-day outage data straight into trend or ML models, making outages look like real demand dips.
- [Anti-pattern] Forgetting to pair loose DPQ contracts with Consumer-Driven Contract fitness functions, allowing internal Ticket Domain refactoring to break downstream ML pipelines silently.

### Links
- [extends] **arch-hard-parts/ch13-contracts**: Combines Chapter 13's loose contracts and Consumer-Driven Contract fitness functions directly into ADR-14 between Ticket DPQ and Expert Supply DPQ.
- [connects] **dlwp3/ch05-fundamentals-of-machine-learning**: Links clean, gap-checked daily snapshots from Experts Supply DPQ to DLWP3's reliable training and forecasting data assumptions.

- **Search terms:** Sysops Squad Data Mesh Ticket Management Domain Tickets DPQ daily file snapshot tabular snapshot Experts Supply DPQ supply recommendations ML forecast ADR-14 one minute gap fitness function

---

## All 4 Inspected Figures (Original Redraws)

### Figure 14-1 (p. 391, PDF 409) — Structure of a data product quantum
- **What it shows:** A Domain boundary enclosing both Service Alpha (operational code + DB) and Alpha Data Product Quantum (analytical code + DB) as Cooperative Quanta, with sync and async outward ports to aggregators or other DPQs.
- **How to read:** Notice that both Service Alpha and Alpha DPQ sit inside the same dashed Domain box owned by one team, linked asynchronously internally while exposing separate sync/async interfaces to external data consumers.
- **Key insight:** A DPQ is operationally independent (own code + database) yet domain-owned, keeping operational and analytical concerns decoupled without stripping domain context.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-14-1.svg

```text
<=sync/async=> [Domain: [Alpha DPQ (code+DB)] <..async..> [Service Alpha (code+DB)] (Cooperative Quanta)]
```

### Figure 14-2 (p. 392, PDF 410) — The data product quantum acts as a separate but highly coupled adjunct to a service
- **What it shows:** Two domains (Alpha and Beta) each pairing a microservice (with its service-mesh Sidecar for circuit breaker, logging, monitoring linked to the Service Plane) and a cooperative DPQ over Tight async links, while an Analytics Quantum connects above via Loose sync/async links.
- **How to read:** Compare the red Tight internal links inside each domain's Cooperative Quanta against the teal Loose external links to the Analytics Quantum above and the orthogonal Service Plane between Sidecars below.
- **Key insight:** Data Mesh applies the same orthogonal decoupling philosophy as Service Mesh: tight domain-internal cooperation paired with loose external contracts.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-14-2.svg

```text
[Analytics Quantum] <=Loose=> [Alpha DPQ <..Tight..> Service Alpha (Sidecar)] <-> Service Plane <-> [(Sidecar) Beta Service <..Tight..> Beta DPQ] <=Loose=> [Analytics Quantum]
```

### Figure 14-3 (p. 395, PDF 413) — Ticket Management Domain, including two services with their own DPQs, with a Tickets DPQ
- **What it shows:** Inside the Ticket Management Business Domain, Ticket Maintenance and Ticket Assignment each maintain a native cooperative DPQ publishing async `Tickets completed` and `Tickets assigned` feeds into the aggregate Tickets DPQ, which serves daily file and tabular snapshots.
- **How to read:** Follow data left-to-right: operational services -> native cooperative DPQs -> aggregate Tickets DPQ -> two output snapshot formats on the right.
- **Key insight:** A domain can compose source-aligned native DPQs into a domain-level aggregate DPQ that presents clean, multi-format analytical views to the rest of the mesh.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-14-3.svg

```text
[Ticket Maint <-> DPQ] --Tickets completed--> [Tickets DPQ] -> (daily file snapshot / daily tabular snapshot) <--Tickets assigned-- [Ticket Assign <-> DPQ]
```

### Figure 14-4 (p. 396, PDF 414) — Implementing the Experts Supply DPQ
- **What it shows:** The new Experts Supply DPQ consuming asynchronous feeds from three source DPQs (Experts DPQ, Tickets Data DPQ, and Surveys DPQ) to power two analytical consumers: the Experts demand forecast ML app and the Experts' skill set trend analysis report.
- **How to read:** Read right-to-left: three operational domains and their native DPQs on the right feed the central Experts Supply DPQ asynchronously, which serves ML forecasting (top-left) and trend reports (bottom-left).
- **Key insight:** Fit-for-purpose/aggregate DPQs unlock cross-domain ML and reporting cleanly from existing domain DPQs without rebuilding centralized ETL pipelines.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-14-4.svg

```text
[ML Forecast App / Skill Trend Report] <-> [Experts Supply DPQ] <..async..> [Experts DPQ | Tickets Data DPQ | Surveys DPQ]
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] Apache Iceberg 1.12.0 & Adopted Table Spec v3 (Sep 2026): Open Table Formats Bridge Lakehouse Interoperability with Domain-Owned DPQs (2026-09-30)
- **Primary source:** https://github.com/apache/iceberg/releases/tag/apache-iceberg-1.12.0 (Apache Iceberg PMC (Apache Software Foundation) · Apache Iceberg Official Release 1.12.0 & Table Spec v3)
- **What changed:** Apache Iceberg's adopted Table Specification v3 (rolled out across Iceberg 1.8–1.12 through Sep 2026) added binary deletion vectors, semi-structured `variant` types, native default values for safe schema evolution, built-in row-level lineage tracking, and table encryption keys. Open table formats plus catalog-governed lakehouses now let domain teams publish Data Product Quanta (daily snapshots and incremental CDC tables like Sysops Squad's Tickets DPQ) in an engine-agnostic format readable by Spark, Trino, DuckDB, Snowflake, and ML frameworks simultaneously.
- **Relation to Ch. 5:** Updates Chapter 14: validates Data Mesh's four sociotechnical principles (domain ownership, data as a product, self-serve platform, computational governance) while replacing custom per-DPQ analytical databases with interoperable Apache Iceberg v3 open tables as the standard storage substrate.
- **Engineering takeaway:** Implement Chapter 14's source-aligned and aggregate DPQ output ports on Apache Iceberg v3 tables with catalog-enforced PII/governance policies so BI and ML consumers share one open contract without vendor lock-in.
