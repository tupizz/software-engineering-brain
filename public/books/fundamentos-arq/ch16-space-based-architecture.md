# FSA2 Chapter 16: Space-Based Architecture Style

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 463–520 (PDF 463–520)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch16-space-based-architecture
- **Verification:** 10/10 (2027-01-01) · Ledger 49/49 extracted

> **Plain-language summary:** Named after the tuple-space shared-memory model, Space-Based Architecture eliminates the central database bottleneck that limits traditional web topologies by holding transactional state inside replicated in-memory data grids embedded in elastically scaled Processing Units and persisting changes asynchronously through Data Pumps and Data Writers. It is the only architecture style earning triple 5★ ratings in Responsiveness, Scalability, and Elasticity—designed for extreme, unpredictable concurrent spikes (>10,000 concurrent users such as concert ticketing and online auctions)—at the steep trade-off of $$$$ cost, 1★ Simplicity, 1★ Testability, eventual consistency, memory ceilings, and probabilistic data-collision management.

## §16.1 · Tuple-Space Topology, Processing Units, Virtualized Middleware & Caching Models (pp. 463–488)

> **Plain idea:** Scaling web and application servers in a classic web stack merely pushes the bottleneck into a triangle funnel capped by the database (Figure 16-1). Space-Based Architecture removes synchronous database I/O from request processing completely: elastic Processing Units run application code alongside in-memory data grids managed by Virtualized Middleware (Messaging Grid, Data Grid, optional Processing Grid, Deployment Manager), choosing replicated caching (<100 MB, fast, no SPOF) vs. distributed caching (>500 MB or high-update, consistent, remote SPOF)—and avoiding near-cache due to uneven front-cache latency.

Traditional web architectures funnel requests from browsers through web servers, application servers, and finally a central database. Under heavy concurrent load, scaling the cheap web tier pushes the bottleneck onto costlier application servers, and scaling those pushes it onto the database—producing a **triangle-shaped bottleneck topology** (**Figure 16-1**, pp. 463–466: 7 web servers -> 5 app servers -> 3 databases). **Space-Based Architecture**—named after the **tuple-space** concept of parallel processors communicating via shared memory—solves extreme, unpredictable concurrency architecturally by **removing the central database as a synchronous transactional constraint** (p. 466). Application data lives in memory across elastic **Processing Units** (spinning up and down dynamically with load) and persists asynchronously to the database via **Data Pumps**.

The complete topology (**Figure 16-2**, pp. 466–469) coordinates nine primary artifacts: (1) **Processing Units** (**Figure 16-3**, p. 470) embed web/backend application components plus an in-memory data grid and replication engine (typically **Hazelcast**, **Apache Ignite**, or **Oracle Coherence**). Small apps may fit in one processing unit class; larger apps partition into domain-based or microservice-sized processing units. (2) **Virtualized Middleware** (pp. 470–471)—assembled from third-party tools because no single product covers everything—houses at minimum the **Messaging Grid**, **Data Grid**, and **Deployment Manager**, plus an optional **Processing Grid** (and optional security/observability hooks).

Inside Virtualized Middleware: the **Messaging Grid** (**Figure 16-4**, pp. 471–473; typically **HAProxy** or **Nginx**) manages incoming requests and session state using algorithms ranging from simple **round-robin** to **next-available** tracking. The **Data Grid** (**Figure 16-5**, pp. 473–478) is arguably the most crucial piece: in modern systems it runs inside each processing unit via named replicated maps (illustrated in Java with `HazelcastInstance hz = Hazelcast.newHazelcastInstance(); Map<String, CustomerProfile> profileCache = hz.getReplicatedMap("CustomerProfile");`), replicating updates asynchronously between peers sharing that cache name typically in **under 100 ms**. Every instance keeps a live **member list** of IP addresses, ports, and UUIDs (`this` marks self): as Instance 1 (`172.19.248.89:5701`) is joined by Instance 2 (`:5702`) and Instance 3 (`:5703`), membership increments (`size:1, ver:1` -> `size:2, ver:2` -> `size:3, ver:3`), the first responding peer seeds the new node's cache directly over the network (zero DB read!), and if Instance 2 drops, Instances 1 and 3 immediately remove it (`size:2, ver:4`, pp. 476–478). An optional **Processing Grid** (**Figure 16-9**, pp. 486–488)—increasingly implemented in modern fine-grained systems as dedicated **orchestration processing units** per workflow (e.g., an `Order Placement Orchestrator` coordinating Order Placement, Payment, and Inventory Adjustment)—orchestrates multi-unit requests. The **Deployment Manager** (p. 488; typically cloud auto-scaling or **Kubernetes**) monitors load and response times to start/stop processing units dynamically for true elasticity.

Richards and Ford compare three caching models (pp. 478–486, **Table 16-1**, **Figures 16-6 to 16-8**): (1) **Replicated Cache** (**Figure 16-6**, p. 479) embeds a full copy in every processing unit synced peer-to-peer via an **asynchronous proprietary protocol**—delivering extreme speed and **high fault tolerance** with **no single point of failure** (footnote 1 notes rare products still use an external controller, though most are moving away). It breaks down when cache size exceeds **~100 MB** (exhausting VM/container RAM and capping elastic instance count) or when update frequency outpaces replication latency. (2) **Distributed Cache** (**Figure 16-7**, p. 481) moves data out to a dedicated external **Caching Server** accessed via a **synchronous proprietary protocol**—delivering strong **data consistency** and supporting large (**>500 MB**) highly dynamic caches (like live product inventory counts), at the cost of network latency and a **single point of failure** (mirroring mitigates SPOF but risks inconsistency if the primary dies mid-replication). Crucially, **both models can coexist** in one Space-Based system across different processing units (e.g., distributed cache for inventory counts + replicated cache for customer profiles, p. 483). (3) **Near-Cache** (**Figure 16-8**, pp. 483–486) pairs a central **full backing cache** with smaller per-unit **partial front caches** using one of three eviction policies—**Most Recently Used (MRU)**, **Most Frequently Used (MFU)**, or **Random Replacement** (when no clear access pattern favors MRU/MFU). Although front caches sync with the backing cache, they do **not** sync with each other across processing units—causing inconsistent performance and responsiveness across instances—so the authors **explicitly do not recommend near-cache** in Space-Based Architecture.

### Principle: Remove the Database from the Synchronous Path & Match Cache Topology to Data Volatility
- **Rule:** Use replicated in-memory caches (<100 MB) for read-heavy/reference or moderately updated domain data requiring top speed and fault tolerance, distributed caches (>500 MB or high-write) where strict consistency beats speed, and skip near-cache inside Space-Based systems.
- **Rationale:** Removing synchronous DB I/O breaks the triangle scaling ceiling, while choosing replicated vs. distributed per processing unit avoids RAM exhaustion (>100 MB) and collision storms without sacrificing fast local reads where safe.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Illustrates traditional web scaling limits as a triangle (7 web -> 5 app -> 3 DB, Figure 16-1, pp. 463–466) and defines Space-Based Architecture from tuple space (shared memory among parallel processors), listing all 9 artifacts (Figure 16-2, pp. 466–469).
- Details Processing Units (Figure 16-3, p. 470; Hazelcast, Apache Ignite, Oracle Coherence), Messaging Grid (Figure 16-4, pp. 471–473; round-robin/next-available, HAProxy/Nginx), Data Grid (Figure 16-5, pp. 473–478; <100 ms async sync, Hazelcast Java `getReplicatedMap("CustomerProfile")` code and member-list lifecycle logs `size:1..3->2`), Processing Grid (Figure 16-9, pp. 486–488; fine-grained orchestrator PUs like `Order Placement Orchestrator`), and Deployment Manager (p. 488; cloud/Kubernetes).
- Compares Replicated Cache (Figure 16-6, p. 479, footnote 1 on rare external controllers), Distributed Cache (Figure 16-7, p. 481), Table 16-1 (p. 483, all 5 criteria), and Near-Cache (Figure 16-8, pp. 483–486; MRU, MFU, Random Replacement eviction policies, explicitly not recommended due to uneven front-cache responsiveness).

**What we infer:**
- Because each replicated cache entry consumes RAM multiplied by `N` active processing unit instances, memory budgeting must calculate `cache_size × max_peak_instances` rather than single-node RAM.
- Using dedicated per-workflow orchestrator processing units instead of one monolithic Processing Grid preserves elasticity and prevents a single central orchestrator from becoming the new bottleneck.

*The mixed-cache sizing plan for a concert ticketing platform below is an original created example applying Table 16-1's criteria to choose replicated vs. distributed caches per processing unit.*

### Worked Example (Created): Mixed Replicated + Distributed Cache Design for a 50,000-User Ticket Drop
- **Scenario:** A concert platform must handle 50,000 concurrent fans competing for 18,000 seats while rendering venue maps, pricing tiers, and live seat availability.
- **Implementation:** Apply Table 16-1 per Processing Unit instead of forcing one cache mode across the whole application.

```text
Processing Unit 1: VenueCatalogPU (Event metadata, venue map, pricing tiers)
  - Size: 18 MB (<100 MB) | Volatility: Static during drop | Priority: Ultra-low latency
  -> REPLICATED CACHE (Hazelcast ReplicatedMap, 0 network hops on reads, no SPOF)

Processing Unit 2: SeatInventoryPU (18,000 seat lock/sold states, 2,500 updates/s)
  - Size: 620 MB w/ hold leases (>500 MB) | Volatility: Extreme | Priority: Zero double-sell
  -> DISTRIBUTED CACHE (Dedicated clustered cache server, single source of seat state)

Processing Unit 3: TicketCheckoutOrchestratorPU (replaces central Processing Grid)
  - Coordinates SeatInventoryPU -> PaymentPU -> OrderConfirmationPU -> Async Data Pump
```

- **Outcome:** Catalog pages serve in <2 ms from local RAM with zero SPOF while seat reservations stay strongly consistent without double-selling, avoiding near-cache variance.

### How to Apply
1. Confirm synchronous DB access truly blocks target concurrency (>10,000 concurrent users or extreme spikes) before adopting Space-Based Architecture.
2. Partition application logic into cohesive Processing Units and select an in-memory grid (Hazelcast, Ignite, Coherence).
3. Apply Table 16-1 per Processing Unit: Replicated (<100 MB, low-write, max speed/fault tolerance) vs. Distributed (>500 MB or high-write consistency); avoid Near-Cache.
4. Deploy HAProxy/Nginx for the Messaging Grid, Kubernetes/cloud autoscalers for the Deployment Manager, and dedicated orchestrator PUs only for multi-PU workflows.
- **Where to use:** High-concurrency transactional workloads (>10,000 concurrent users) with extreme, unpredictable traffic spikes where synchronous relational DB transactions fail.
- **When NOT to use:** Standard CRUD/enterprise apps with predictable moderate concurrency, massive transactional datasets (>500 MB active hot state per unit), or strict immediate ACID consistency with downstream SQL consumers.
- **Verification:** Can a newly launched Processing Unit instance join the cluster, hydrate its cache from an existing peer without touching the database, and serve requests within seconds?

### Trade-Offs & Common Mistakes
- **Replicated Cache vs. Distributed Cache (Table 16-1)** Replicated caching optimizes speed and fault tolerance (no SPOF) for small (<100 MB), relatively static, low-update data; Distributed caching optimizes consistency for large (>500 MB), highly dynamic, high-update data at the cost of remote latency and SPOF exposure.
- **Near-Cache hybrid model vs. explicit per-unit Replicated or Distributed selection** Near-Cache promises the best of both worlds via MRU/MFU/Random front caches over a backing cache, but unsynchronized front caches make identical requests perform unpredictably across instances—making explicit per-PU selection far cleaner.
- [Anti-pattern] Putting >100 MB of volatile data into a replicated cache across dozens of containers—starving RAM and collapsing elasticity.
- [Anti-pattern] Using Near-Cache in Space-Based Architecture, creating inconsistent response times across peer processing units.
- [Anti-pattern] Building one massive coarse-grained Processing Grid orchestrator instead of fine-grained per-workflow orchestrator processing units.

### Links
- [builds-on] **event-driven-architecture/sec-15-5-preventing-data-loss-and-async-patterns**: Space-Based Architecture relies on Chapter 15's persistent queues and client-acknowledge guarantees inside its asynchronous Data Pumps.
- [related] **architecture-patterns/sec-20-2-orchestration-vs-choreography**: Processing units coordinate either via peer choreography or through Processing Grid / dedicated orchestrator units, directly mirroring Chapter 20's orchestration vs. choreography trade-offs.

- **Search terms:** space-based architecture tuple space triangle bottleneck processing unit virtualized middleware messaging grid data grid processing grid deployment manager hazelcast apache ignite oracle coherence replicated cache distributed cache near-cache MRU MFU random replacement HAProxy Nginx arquitetura baseada em espaço espaço de tuplas unidade de processamento middleware virtualizado grade de dados cache replicado distribuído

---

## §16.2 · Data Pumps, Data Writers, Data Readers, Data Topologies & Hybrid Cloud Deployment (pp. 488–502)

> **Plain idea:** Because Processing Units never read or write the database directly, asynchronous Data Pumps (persistent FIFO queues carrying delta payloads with add/update/delete actions) decouple in-memory speed from database persistence. Data Writers (domain-shared or dedicated 1-to-1) flush updates to the database, Data Readers reload state via reverse data pumps in only three rare cases (total crash, full redeploy, or archived data), and this clean abstraction layer unlocks a unique superpower: elastic Cloud Processing Units synced asynchronously to a secure On-Premises database.

**Data Pumps** (**Figure 16-10**, pp. 488–491) bridge in-memory caches and backing databases asynchronously—guaranteeing eventual consistency. Whichever processing unit receives a request and updates its cache becomes the **owner of that update** and publishes it to a Data Pump, typically implemented via **asynchronous messaging with persistent FIFO queues** (providing guaranteed delivery, message persistence, ordering, and decoupling so a Data Writer outage never halts processing units). Most systems deploy multiple pumps scoped by domain, subdomain, or cache name (`CustomerProfile`, `CustomerWishlist`). Each pump carries a **contract** (JSON schema, XML schema, object, or name-value map) containing an **action** (`add`, `delete`, or `update`) plus **only changed delta fields** (e.g., customer ID + new phone number + `update`).

**Data Writers** (pp. 491–496) consume pump messages and execute database updates—implemented as services, applications, or data hubs (such as **Ab Initio**). Two granularity patterns compete: (1) **Domain-Based Data Writer** (**Figure 16-11**, pp. 493–494), where four Customer-domain PUs and pumps (`Profile`, `Wish list`, `Wallet`, `Preferences`) all feed a single `Customer data writer` encapsulating all customer SQL logic; and (2) **Dedicated Data Writers** (**Figure 16-12**, pp. 495–496), giving each PU + pump its own matching Data Writer (`Profile`, `Wish list`, `Wallet`, `Preferences`)—producing more components, yet delivering superior **scalability and agility** by aligning PU, pump, and writer 1-to-1.

**Data Readers** (**Figure 16-13**, pp. 496–498) read from the database and push data back to processing units over a **reverse data pump**—invoked in **only three scenarios**: (1) **all** processing unit instances for a named cache crash simultaneously, (2) **all** instances for a named cache are redeployed together, or (3) **archived data** absent from the in-memory cache must be fetched. During a cold-start recovery, restarting instances compete for a **cache lock**: the first winner becomes the **temporary cache owner** while peers wait; it sends a `Request` queue message to the Data Reader, which queries the DB and streams data back via the **reverse data pump** (`Response` queue); once hydrated, the owner releases the lock and peers sync directly from it. Together, Data Writers and Data Readers form either a **data-access layer** (PUs still know underlying DB table structures) or—preferred in Space-Based Architecture—a **data-abstraction layer** using separate contracts and transformation logic so DB schema changes (renamed/dropped columns or type changes) can be buffered in readers/writers without breaking PU caches (pp. 497–498).

**Data Topologies & Hybrid Cloud** (pp. 498–502): Because request processing is decoupled from the DB, architects enjoy broad flexibility between a **monolithic database** (strong for traditional reporting/analytics and downstream SQL systems, though it can bottleneck sync throughput) and **domain-based databases** (better sync throughput/consistency and natural fit with a **data mesh**). Uniquely among architecture styles, Space-Based Architecture excels in a **hybrid Cloud + On-Premises topology** (**Figure 16-14**, pp. 499–502): Processing Units, Virtualized Middleware, and Data Pumps run in an elastic managed **Cloud environment** for transactional spikes, while Data Readers, Data Writers, and the physical **Database** stay inside a secure **On-Premises environment** for physical data governance, reporting, and analytics—bridged seamlessly by asynchronous cloud-based data-pump synchronization.

### Principle: Treat Writers & Readers as a Data-Abstraction Layer, Not Direct Table Coupling
- **Rule:** Keep Data Pump contracts decoupled from physical database schemas (sending action + delta payloads over persistent FIFO queues) and isolate DB schema transformations inside Data Writers and Data Readers.
- **Rationale:** Schema independence allows incremental database evolution, domain-vs-dedicated writer scaling, and seamless Cloud-to-On-Premises hybrid deployments without breaking high-speed in-memory caches.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Defines Data Pumps as always-asynchronous persistent FIFO messaging queues carrying action (add/delete/update) + delta payloads from the update-owning PU (Figure 16-10, pp. 488–491).
- Contrasts Domain-Based Data Writers (Figure 16-11, pp. 493–494: Profile/Wish list/Wallet/Preferences -> 1 Customer data writer) vs. Dedicated Data Writers (Figure 16-12, pp. 495–496: 1-to-1 writers for better scalability/agility; mentions Ab Initio data hubs).
- Lists the exact 3 triggers for Data Readers (all PUs crash, all PUs redeploy, or archive data lookup), details the temporary-cache-owner lock & reverse data pump flow (Figure 16-13, pp. 496–497), and distinguishes Data Access Layer vs. Data Abstraction Layer (pp. 497–498).
- Evaluates monolithic vs. domain-based DBs (mentioning data mesh, pp. 498–499) and presents the unique Hybrid Cloud + On-Premises topology (Figure 16-14, pp. 499–502).

**What we infer:**
- Performing rolling restarts (one Processing Unit at a time) instead of simultaneous full redeploys prevents triggering expensive cold-start Data Reader storms altogether.
- Hybrid Cloud + On-Premises Space-Based Architecture is particularly compelling for regulated banks or retailers bound by on-prem data-residency compliance who still need cloud burst elasticity during peak sales.

*The delta contract JSON and cold-start rolling-deploy comparison below are original created examples illustrating Section 16.2.7–16.2.9 mechanics.*

### Worked Example (Created): Delta Data-Pump Contract & Transformation Buffer During a DB Column Rename
- **Scenario:** An on-premises compliance team renames `customers.phone` to `customers.primary_mobile_e164` while cloud `ProfilePU` instances process 8,000 profile updates/minute.
- **Implementation:** Keep `ProfilePU` emitting its stable delta contract over the persistent FIFO pump and update only `ProfileDataWriter` (data-abstraction layer) to map `phone` -> `primary_mobile_e164`.

```text
// Data Pump FIFO Message (Delta-only contract, zero SQL knowledge in PU)
{
  "requestId": "req-9f31a2",
  "emittedAt": "2027-01-01T14:02:11.120Z",
  "entity": "CustomerProfile",
  "action": "UPDATE",
  "customerId": "cust-8821",
  "delta": { "phone": "+5511999990001" }
}

// ProfileDataWriter (On-Premises Abstraction Layer)
// Maps contract field `phone` -> DB column `primary_mobile_e164`
// Sends client-acknowledge ONLY after SQL COMMIT succeeds!
```

- **Outcome:** Zero cloud Processing Units are redeployed during the on-prem schema change, rolling updates avoid any Data Reader cold-start storm, and zero updates are lost.

### How to Apply
1. Implement every Data Pump over persistent FIFO queues with client-acknowledge mode in Data Writers.
2. Design minimal action + delta contracts (`add`/`update`/`delete` + changed fields) rather than full-object dumps.
3. Choose Dedicated Data Writers when independent team agility and write throughput matter, or Domain-Based Writers to consolidate cross-table domain SQL.
4. Use rolling deployments so at least one Processing Unit stays warm, reserving Data Readers strictly for total outages or archived history lookups.
5. Evaluate Hybrid Cloud (PUs + Middleware + Pumps) + On-Premises (Readers + Writers + DB) when data residency meets burst traffic.
- **Where to use:** Any Space-Based implementation persisting in-memory transactional changes asynchronously, especially hybrid cloud/on-prem architectures.
- **When NOT to use:** If downstream reporting or external systems must observe every write synchronously within milliseconds of the user click, asynchronous data pumps cannot satisfy that SLA.
- **Verification:** If the backing database goes offline for 5 minutes during peak load, do Processing Units keep serving users smoothly while persistent Data Pumps buffer every write until recovery?

### Trade-Offs & Common Mistakes
- **Domain-Based Data Writer vs. Dedicated Data Writers (Figs. 16-11 vs. 16-12)** Domain-based writers reduce component sprawl and centralize cross-table domain SQL, whereas dedicated writers add more deployables to gain higher write scalability, cleaner ownership, and faster agility.
- **Persistent queues + client-acknowledge mode vs. non-persistent fire-and-forget pumps** Persistent queues and client-acknowledge prevent data loss inside data pumps during crashes, but reduce overall write throughput and can widen eventual-consistency lag (p. 503).
- [Anti-pattern] Coupling Processing Units directly to physical DB table schemas (Data Access Layer) instead of transforming via Data Abstraction Layer contracts.
- [Anti-pattern] Simultaneous stop-the-world redeploys of all Processing Unit instances, triggering massive cold-start Data Reader loads.
- [Anti-pattern] Auto-acknowledging Data Pump messages before SQL commit completes, causing silent data loss on Data Writer crashes.

### Links
- [applies] **event-driven-architecture/sec-15-5-preventing-data-loss-and-async-patterns**: Data Pump reliability directly applies Chapter 15's persistent queue and client-acknowledge durability safeguards.

- **Search terms:** data pump persistent FIFO queue delta payload data writer domain-based dedicated Ab Initio data reader reverse data pump temporary cache owner lock data abstraction layer data access layer monolithic vs domain database data mesh hybrid cloud on-premises bomba de dados escritor de dados leitor de dados bomba reversa camada de abstração nuvem híbrida

---

## §16.3 · Common Risks, Data-Collision Probability Math & Continuous Fitness Governance (pp. 502–514)

> **Plain idea:** Most Space-Based risks center on data: frequent DB reads (archives or cold starts), data-pump lag and data loss (mitigated via persistent queues + client-acknowledge), memory exhaustion from high data volumes, and active/active replicated-cache data collisions when updates arrive faster than replication latency (RL). Quantify collision viability with `CollisionRate = N * (UR^2 / S) * RL` across min/normal/peak update rates, and govern the system continuously with automated fitness functions monitoring cache memory, request-ID sync latency, data-pump queue depth, and DB read frequency.

Section 16.5 catalogs **four major data-centric risks** (pp. 502–509): (1) **Frequent Database Reads** (p. 502) undermine the entire premise of Space-Based scaling; DB reads should occur *only* for archived data (e.g., past orders/bank statements) or cold starts—if massive archives or frequent PU crashes/redeploys cause constant DB reads, choose another style. (2) **Data Synchronization & Consistency** (pp. 502–503): data pumps guarantee eventual consistency, yet heavy concurrency creates **data-pump bottlenecks** delaying updates to downstream consumers and introducing **data-loss risk**—mitigated via **persistent queues** (disk + memory) and **client-acknowledge mode** (holding the message locked in the queue until the Data Writer confirms completion), trading off slight throughput/consistency lag. (3) **High Data Volumes** (p. 503): because transactional state sits inside every PU's RAM, oversized caches cause Out-Of-Memory crashes as instances scale out.

(4) **Data Collisions** (pp. 503–509): In an **active/active** replicated cache, two PUs can update the same key within the **replication latency (`RL`)** window. Richards and Ford trace a concrete **6-step blue-widgets inventory collision** (p. 504): (1) Both Instance A and Instance B start at **500 blue widgets**; (2) Instance A sells **10** -> updates local cache to **490**; (3) Before A replicates to B, Instance B sells **5** -> updates local cache to **495**; (4) A's replication overwrites B to **490**; (5) B's replication overwrites A to **495**; (6) **Both caches are wrong and out of sync**—true inventory should be **485** in both!

To evaluate whether replicated caching is safe probabilistically, the authors present the **Collision Rate formula** (p. 505): `CollisionRate = N * (UR^2 / S) * RL`, where **`N`** = number of PU instances sharing the named cache, **`UR`** = update rate (squared; expressed per ms in the formula derivation, demonstrated at 20 updates/s = 72,000 updates/hr), **`S`** = cache size in **number of rows** (the **only factor inversely proportional** to collision rate—smaller cache = more collisions!), and **`RL`** = replication latency in **milliseconds** (measure in production; **100 ms** is a solid planning default when unmeasured). Four sensitivity tables prove how each lever behaves across 72,000 updates/hr (**Tables 16-2 to 16-5**, pp. 506–509): **Baseline (Table 16-2)**: `UR=20/s, N=5, S=50,000, RL=100 ms` -> **`14.4 collisions/hr (0.02%)`** (viable). **Lower RL (Table 16-3)**: `RL=1 ms` -> **`0.1/hr (0.0002%)`**. **Fewer instances (Table 16-4)**: `N=2` -> **`5.8/hr (0.008%)`**. **Smaller cache (Table 16-5)**: `S=10,000` -> **`72.0/hr (0.1%)`**. Because real traffic is spiky rather than flat over an 8-hour day, always compute **minimum, normal, and peak** collision rates.

Section 16.6 defines **continuous automated fitness functions** to govern Space-Based complexity (pp. 509–514): (1) **Memory Consumption Fitness Function** (**Figure 16-15**, p. 510): periodically reports per-PU replicated-cache MB (plus a companion fitness function counting instances per PU to compute total cluster memory)—highlighting heavy caches like `Catalog` and `Order placement` before OOM strikes. (2) **Cache-to-Database Synchronization Time Fitness Function** (**Figure 16-16**, pp. 510–512): each PU emits `(requestId, updateTimestamp)` and each Data Writer emits `(requestId, dbCommitTimestamp)`; the fitness function joins by `requestId` and subtracts timestamps to track atomic (per-PU) or holistic aggregate sync trends against business goals. (3) **Data-Pump Bottleneck Fitness Function** (**Figure 16-17**, pp. 512–513): tracks FIFO queue depth atomically per pump or aggregated across the system (`Order processing data-pump bottleneck analysis`), catching backpressure spikes that elevate sync lag, collision risk, and data-loss risk. Additional recommended fitness functions monitor **DB read frequency (Data Reader calls)** plus the core driving traits themselves: **scalability, elasticity, and responsiveness** (pp. 513–514).

### Principle: Model Peak Collision Probability Before Choosing Replicated Cache & Govern Memory/Sync Continuously
- **Rule:** Evaluate `CollisionRate = N * (UR^2 / S) * RL` at peak concurrency (remembering `S` is inversely proportional!), switch collision-sensitive hot keys to distributed cache, and run continuous fitness functions on memory, sync latency, pump queue depth, and DB reads.
- **Rationale:** Because collision rate scales quadratically with update rate (`UR^2`) and inversely with cache row count (`S`), small hot-key caches degrade rapidly during traffic spikes—and invisible data-pump backpressure silently erodes consistency without continuous observability.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Details four common risks: frequent DB reads (archived data / cold starts), data sync bottlenecks & loss (mitigated by persistent queues + client-acknowledge mode), high data volumes (OOM), and active/active replicated-cache data collisions (pp. 502–504).
- Walks through the 6-step blue-widgets collision example (500 -> A:490, B:495 -> overwritten to A:495, B:490 instead of 485, p. 504), gives `CollisionRate = N * (UR^2 / S) * RL` (p. 505), notes `S` is the only inversely proportional factor and 100 ms is a planning default for RL, presents Tables 16-2 through 16-5 (pp. 506–509), and advises calculating min/normal/peak rates.
- Presents continuous fitness functions for memory consumption (Figure 16-15, p. 510), cache-to-DB sync time via paired request IDs/timestamps (Figure 16-16, pp. 510–512), data-pump queue depth bottlenecks (Figure 16-17, pp. 512–513), plus DB read frequency and scalability/elasticity/responsiveness (pp. 513–514).

**What we infer:**
- Because `UR` is squared, a 5x traffic spike during a flash sale raises collision rates by **25x**—even before the Deployment Manager increases `N` (which multiplies collisions further)!
- Tagging every cache mutation with a correlation `requestId` double-serves both the sync-latency fitness function (Figure 16-16) and distributed incident debugging.

*The peak-vs-normal collision calculator script below is an original created example implementing Section 16.5.4's formula and sensitivity rules.*

### Worked Example (Created): Peak-Load Collision Audit: Why a 10x Flash Sale Forces Distributed Cache
- **Scenario:** An inventory cache holds `S = 50,000` SKUs with `RL = 100 ms`. Normal traffic is `UR = 20/s` across `N = 5` instances, but Black Friday peaks at `UR = 200/s` across `N = 20` instances.
- **Implementation:** Evaluate the CollisionRate formula under both normal and peak regimes before committing to replicated caching.

```text
// CollisionRate per hour (with UR in updates/sec, RL in sec = RL_ms/1000, 3600 s/hr):
// Baseline (Table 16-2): N=5, UR=20/s, S=50,000, RL=0.1s
//   Collisions/hr = 5 * (20^2 / 50000) * 0.1 * 3600 = 14.4 / hr (0.02% of 72,000/hr) -> VIABLE
//
// Peak Flash Sale: N=20 (4x), UR=200/s (10x -> 100x squared!), S=50,000, RL=0.1s
//   Updates/hr    = 200 * 3600 = 720,000 / hr
//   Collisions/hr = 20 * (200^2 / 50000) * 0.1 * 3600 = 5,760 / hr (0.80% corrupted SKUs!)
//
// Decision: Replicated cache fails at peak -> move InventoryPU to Distributed Cache (Fig. 16-7).
```

- **Outcome:** Computing peak collision rates reveals a 400x jump in collisions (14.4 -> 5,760/hr), preventing silent inventory corruption before Black Friday launch.

### How to Apply
1. Measure real production `RL` (or use 100 ms for initial planning) and compute `CollisionRate` for minimum, normal, and peak `UR` and `N`.
2. Move any cache whose peak collision percentage exceeds business tolerance (or size >100 MB) to a Distributed Cache.
3. Enable persistent FIFO queues and client-acknowledge mode on every Data Pump.
4. Deploy three continuous fitness functions from day one: per-PU cache memory + instance count, request-ID cache-to-DB sync latency, and Data Pump queue depth.
5. Add a fourth fitness function tracking Data Reader invocation frequency to catch cold-start or archive-read erosion early.
- **Where to use:** Capacity planning, cache-model selection reviews, and production governance of any Space-Based Architecture.
- **When NOT to use:** Never rely on average 8-hour update rates when validating replicated caches—always stress-test peak burst rates.
- **Verification:** Do your dashboards continuously chart (a) per-PU cache MB, (b) request-ID sync latency (ms), and (c) Data Pump queue depth with automated alerts?

### Trade-Offs & Common Mistakes
- **Scaling out `N` processing units for elasticity vs. increasing replicated-cache collision rate** Adding instances scales request handling linearly, but `CollisionRate` grows directly with `N`—requiring careful balance or switching hot write caches to Distributed Cache or per-entity routing (e.g., dedicated auction PU).
- [Anti-pattern] Assuming average daily update rate represents collision risk instead of calculating peak burst rates.
- [Anti-pattern] Ignoring inverse cache-size scaling (`S`): shrinking a replicated cache to save RAM makes collisions spike (`S=50,000 -> 10,000` jumps collisions 5x from 14.4/hr to 72.0/hr).
- [Anti-pattern] Operating Space-Based Data Pumps without queue-depth or sync-latency fitness functions until customers report stale or lost records.

### Links
- [applies] **measuring-and-governing-architecture-characteristics/sec-6-3-governance-and-fitness-functions**: Figures 16-15 through 16-17 operationalize Chapter 6's continuous automated fitness functions specifically for in-memory cache health and async sync pipelines.

- **Search terms:** data collisions blue widgets 500 490 495 485 CollisionRate N UR S RL replication latency 100ms 1ms Table 16-2 16-3 16-4 16-5 persistent queues client-acknowledge fitness function memory consumption synchronization analysis data-pump bottleneck queue depth colisões de dados latência de replicação taxa de colisão função de aptidão profundidade de fila

---

## §16.4 · Team Topologies, 2nd Edition Style Ratings & Real-World Use Cases (pp. 514–520)

> **Plain idea:** Space-Based Architecture is technically partitioned (one domain spans PUs, pumps, readers, writers, and DB) with 1-to-many quanta determined by UI-to-PU wiring and synchronous PU calls—not the DB, which is decoupled asynchronously. It is the ONLY architecture style achieving 5★ in Responsiveness, Scalability, AND Elasticity simultaneously, paying for it with $$$$ cost, 1★ Simplicity, and 1★ Testability (extreme peak loads are usually tested in production!). Reserve this specialized powerhouse for >10,000 concurrent users and extreme unpredictable spikes like concert ticketing and online auctions.

**Team Topology Considerations** (pp. 514–515): Because any single business domain spans multiple technical artifacts (processing units, data pumps, data readers, data writers, cache contracts, orchestrators, and backing database), Space-Based Architecture is classified as **technically partitioned** and aligns most naturally with technically specialized teams (though cross-functional domain teams can still work). Across the four Team Topologies: (1) **Stream-aligned teams** struggle increasingly as system size grows, because one domain change can cut across PUs, pumps, readers, writers, contracts, orchestrators, and DB—often shared with other teams; (2) **Enabling teams** fit well because shared cross-cutting artifacts (a Data Writer + Data Pump pair or Virtualized Middleware) benefit from dedicated specialists optimizing efficiency independently of feature teams; (3) **Complicated-subsystem teams** thrive by owning intricate infrastructure pieces like the Data Grid, Data Pumps, or asynchronous collision-resolution/sync error handling in Data Writers so functional PU teams never have to worry about them; (4) **Platform teams** deliver strong leverage by providing standardized tooling, APIs, Data Pumps, and Virtualized Middleware as platform capabilities.

**2nd Edition Style Ratings & Quantum Analysis** (**Figure 16-18**, pp. 515–518): Space-Based Architecture scores **Overall cost = `$$$$`**, **Partitioning type = `Technical`**, **Number of quanta = `1 to many`**, **Simplicity = `1★`**, **Modularity = `3★`**, **Maintainability = `3★`**, **Testability = `1★`**, **Deployability = `3★`**, **Evolvability = `3★`**, **Responsiveness = `5★`**, **Scalability = `5★`**, **Elasticity = `5★`**, and **Fault tolerance = `2★`**. Why does **Testability** drop to **1★**? Simulating hundreds of thousands of concurrent users in extreme load spikes is prohibitively complicated and expensive, so most high-volume testing happens **in production under real extreme load**, creating significant operational risk (p. 517). Why **$$$$** cost? High design complexity, commercial caching-product licensing fees, and substantial cloud/on-prem compute resources. Crucially, notice how **quanta** work here (pp. 517–518): because Processing Units do **not** communicate synchronously with the database, **the database is NOT part of the quantum equation**! Instead, quanta are bounded by UI-to-PU associations and any **synchronous communication between Processing Units** (either directly or via the Processing Grid).

**Examples & Use Cases** (pp. 518–520): Reserve Space-Based Architecture for systems facing sharp volume spikes and throughput **exceeding 10,000 concurrent users**. Two canonical domains illustrate its unique triple-5★ sweet spot: (1) **Online Concert Ticketing** (pp. 518–519): baseline traffic of a few hundred users explodes to thousands or tens of thousands the instant popular tickets go on sale and sell out within minutes; finite seat counts must update continuously without synchronous DB lock contention, and the Deployment Manager can even **pre-warm/spin up** Processing Units *right before* tickets go on sale. (2) **Online Auction Systems** (e.g., eBay, pp. 519–520): unpredictable bursts of simultaneous bidders join when auctions start and vanish when they close; the Deployment Manager spawns and tears down instances elastically, **individual Processing Units can be dedicated per auction** to preserve bid-data consistency, and asynchronous Data Pumps forward bid streams to bid history, analytics, and auditing without adding bidding latency. Richards and Ford conclude that Space-Based Architecture is a **specialized architecture style**—the *only* style maximizing Responsiveness, Scalability, and Elasticity simultaneously.

### Principle: Reserve Space-Based Architecture Strictly for Specialized Extreme-Elasticity Workloads (>10,000 Concurrent Users)
- **Rule:** Adopt Space-Based Architecture only when Responsiveness, Scalability, and Elasticity are simultaneously top-tier requirements and the organization can absorb $$$$ cost, 1★ Simplicity, 1★ Testability, and complicated-subsystem teams.
- **Rationale:** Its triple 5★ operational profile is unmatched, but its complexity, licensing cost, production-load testing risk, and technical partitioning overhead destroy ROI for ordinary business systems.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Maps all 4 Team Topologies to Space-Based Architecture (stream-aligned struggle at scale; enabling optimize shared pumps/writers; complicated-subsystem own data grid/pumps/collision handling; platform provide shared middleware/pumps) (pp. 514–515).
- Presents Figure 16-18 (p. 516) with exact 2e ratings ($$$$, Technical, 1 to many quanta; 5★ Responsiveness/Scalability/Elasticity; 3★ Modularity/Maintainability/Deployability/Evolvability; 2★ Fault tolerance; 1★ Simplicity/Testability) and explains why the DB is excluded from the quantum equation (pp. 517–518).
- Specifies >10,000 concurrent users threshold and details Concert Ticketing (pre-warming PUs before ticket drop) and Online Auctions (eBay; dedicating individual PUs per auction + async pumps for bid history/analytics/audit) (pp. 518–520).

**What we infer:**
- Assigning one Processing Unit per live auction (p. 519) is a clever partitioning trick that reduces `N = 1` for that auction's write state, eliminating cross-instance bid collisions completely while preserving elastic multi-auction scale.
- In modern hybrid architectures, teams frequently apply Space-Based Architecture selectively to a single extreme-spike bounded context (e.g., ticket checkout) while keeping the rest of the company on Service-Based or Modular Monolith.

*The quantum-boundary audit for an auction platform below is an original created example illustrating why the database drops out of Space-Based quantum counts.*

### Worked Example (Created): Counting Architecture Quanta & Team Ownership in a Live Auction Platform
- **Scenario:** An auction platform runs a Bidder Web SPA (`BiddingPU` + `CatalogPU` calling each other synchronously) and a separate Seller Admin Portal (`SellerSettlementPU`), all flushing via Data Pumps to one shared PostgreSQL database.
- **Implementation:** Trace synchronous UI/PU links (ignoring the asynchronously decoupled DB) to identify true quanta, and assign Team Topologies.

```text
Quantum Count = 2 (shared PostgreSQL is EXCLUDED because Data Pumps are async!):
  - Quantum 1: Bidder SPA <-> BiddingPU <--sync--> CatalogPU (extreme 5★ elasticity)
  - Quantum 2: Seller Portal <-> SellerSettlementPU (moderate load, strict audit)

Team Topologies Assignment:
  - Platform Team: Kubernetes Deployment Manager + Nginx Messaging Grid + FIFO Pump infra
  - Complicated-Subsystem Team: Hazelcast Data Grid + Collision/Sync Data Writers
  - Stream-Aligned Teams: Bidding features & Seller features (shielded from grid internals)
```

- **Outcome:** Bidder traffic spikes scale Quantum 1 independently of Seller Portal, and stream-aligned teams ship auction UX features while complicated-subsystem engineers guard memory and sync stability.

### How to Apply
1. Verify peak concurrency (>10,000 concurrent users) and spike unpredictability justify $$$$ cost and 1★ Simplicity/Testability.
2. Map architecture quanta strictly via UI-to-PU bindings and synchronous inter-PU calls (excluding async DBs).
3. Staff Platform and Complicated-Subsystem teams for the Data Grid, Data Pumps, and collision-prone Data Writers before onboarding stream-aligned teams.
4. For scheduled spikes (ticket drops), pre-warm Processing Units in the Deployment Manager ahead of launch; for partitionable spikes (auctions), route each hot entity to a dedicated PU.
- **Where to use:** Concert ticketing, online auctions, flash-sale inventory reservation, real-time multiplayer/betting surges (>10,000 concurrent users).
- **When NOT to use:** Small budgets, teams without deep distributed-caching expertise, or applications where high testability and architectural simplicity outweigh extreme burst elasticity.
- **Verification:** Have you proven why simpler styles (Service-Based, Event-Driven, or Microservices + Redis) cannot meet your peak concurrency SLA before paying Space-Based's $$$$ complexity tax?

### Trade-Offs & Common Mistakes
- **Triple 5★ Responsiveness/Scalability/Elasticity vs. $$$$ Cost, 1★ Simplicity & 1★ Testability** No other style matches Space-Based's combined speed, scale, and burst elasticity, yet simulating extreme peaks outside production is nearly impossible—forcing heavy reliance on production canarying, monitoring, and continuous fitness functions.
- [Anti-pattern] Choosing Space-Based Architecture for an internal 500-user CRUD app out of resume-driven over-engineering.
- [Anti-pattern] Forcing pure stream-aligned teams to own Hazelcast collision resolution, FIFO pumps, and DB sync writers without complicated-subsystem/platform support.
- [Anti-pattern] Assuming a shared backing database forces a Space-Based system to have only 1 quantum (ignoring that async pumps remove the DB from quantum scope).

### Links
- [extends] **scope-of-architecture-characteristics/sec-7-1-architecture-quantum-and-coupling**: Space-Based Architecture uniquely demonstrates Chapter 7's quantum rule: because Data Pumps make database communication asynchronous, the DB drops out of static quantum boundaries.
- [leads-to] **choosing-the-appropriate-architecture-style/sec-19-2-decision-criteria**: Chapter 19 contrasts Space-Based's specialized triple-5★ profile directly against Microservices and Event-Driven styles during architectural style selection.

- **Search terms:** team topologies stream-aligned enabling complicated-subsystem platform space-based ratings Figure 16-18 5 stars responsiveness scalability elasticity 1 star simplicity testability $$$$ quanta database excluded 10000 concurrent users concert ticketing pre-warm online auction eBay topologias de equipe avaliações estrelas venda de ingressos leilão online

---

## All 18 Inspected Figures (Original Redraws)

### Figure 16-1 (p. 466, PDF 466) — Scalability Limits in a Traditional Web Topology
- **What it shows:** A triangle-shaped funnel flowing left-to-right from an HTTP client to 7 Web servers (widest, easiest/cheapest to scale), narrowing to 5 Application servers, and terminating at 3 Databases (narrowest, hardest/costliest bottleneck).
- **How to read:** Follow request fan-in from 7 web servers -> 5 app servers -> 3 databases; each tier shrinks because horizontal scaling becomes progressively harder closer to persistent transactional storage.
- **Key insight:** Scaling web and application tiers merely shifts concurrency pressure down to the database; extreme concurrency requires removing synchronous DB I/O architecturally.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-1.svg

```text
  [HTTP Client] -> 7x [Web Server] -> 5x [App Server] -> 3x (Database)  [Triangle Bottleneck]
```

### Figure 16-2 (p. 469, PDF 469) — Basic Space-Based Architecture Topology
- **What it shows:** Three peer Processing Units (each holding Components, an In-memory data grid cache, and a Data replication engine linked peer-to-peer) sitting above Virtualized Middleware (Messaging grid, Data grid, Processing grid, Deployment manager), with dashed async queues connecting to a Data Reader (from Database) and Data Writer (to Database).
- **How to read:** Separate the hot transactional tier (top: PUs + Virtualized Middleware, zero DB calls) from the asynchronous persistence tier (bottom: Data Pump/Writer and Reverse Pump/Reader to Database).
- **Key insight:** All nine artifacts collaborate to eliminate synchronous database contention while preserving eventual durability.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-2.svg

```text
  [PU 1: Comp->Cache->Repl] <-> [PU 2: Comp->Cache->Repl] <-> [PU 3: Comp->Cache->Repl]
             ^                             ^                             ^
  [Virtualized Middleware: Messaging Grid | Data Grid | Processing Grid | Deploy Mgr]
  Async: PU --(Data Pump)--> [Data Writer] --> (Database) --> [Data Reader] --(Rev Pump)--> PU
```

### Figure 16-3 (p. 470, PDF 470) — Processing Unit Containing Application Functionality & In-Memory Cache
- **What it shows:** A close-up of one Processing Unit showing web/backend application Components feeding an embedded In-memory data grid (Cache) backed by a Data replication engine (e.g., Hazelcast, Apache Ignite, Oracle Coherence).
- **How to read:** Read top-to-bottom: request logic executes in Components, reads/writes local RAM in the In-memory data grid, and delegates peer synchronization to the Data replication engine.
- **Key insight:** Co-locating application logic and data in the same process eliminates network/DB latency on every transaction.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-3.svg

```text
  +-------------------------------------+
  |           Processing Unit           |
  |  [Component]         [Component]    |
  |       |                   |         |
  |  [   In-Memory Data Grid (Cache)  ] |
  |                   |                 |
  |  [    Data Replication Engine     ] |
  +-------------------------------------+
```

### Figure 16-4 (p. 473, PDF 473) — Messaging Grid Handling Incoming Requests and Session State
- **What it shows:** An HTTP client sending a request into Virtualized Middleware where the active Messaging grid (e.g., HAProxy/Nginx) routes it to an available Processing Unit.
- **How to read:** Trace the path upward from HTTP client -> highlighted Messaging grid -> selected Processing unit via round-robin or next-available load balancing.
- **Key insight:** Because the Messaging Grid can route any user request to any active Processing Unit, every unit must hold identical replicated data.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-4.svg

```text
  [PU 1]     [PU 2] <--+    [PU 3]
                       |
  [VM: *Messaging Grid* | Data | Processing | Deploy]
              ^
        [HTTP Client]
```

### Figure 16-5 (p. 475, PDF 475) — Data Grid Synchronizing In-Memory Caches Across Processing Units
- **What it shows:** Highlighted Data grid coordinating an update written into PU 1's named cache entry (red square), with dotted asynchronous curves propagating that same update to PU 2 and PU 3 in under 100 ms.
- **How to read:** Follow the red cache tile starting in PU 1 and replicating across dotted arrows into the matching slot of PU 2 and PU 3.
- **Key insight:** Asynchronous peer cache replication (<100 ms) keeps all active units synchronized without a central database bottleneck.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-5.svg

```text
  [PU 1: *RED* tile] - - (<100ms async) - -> [PU 2: *RED* tile] & [PU 3: *RED* tile]
           ^
  [VM: Messaging | *Data Grid* | Processing | Deploy] <-- [HTTP Client]
```

### Figure 16-6 (p. 479, PDF 479) — Replicated Cache Synchronizing In-Memory Caches Across Processing Units
- **What it shows:** Three Processing Units each containing an embedded In-memory data grid and Client library exchanging updates peer-to-peer over dotted Asynchronous proprietary protocol channels with no central cache server.
- **How to read:** Notice the all-pairs dotted mesh underneath the three units and the complete absence of a central server box.
- **Key insight:** Replicated caching maximizes read speed and fault tolerance (no single point of failure), provided caches stay under ~100 MB and update rates stay manageable.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-6.svg

```text
  [PU 1: Cache + ClientLib] <..async..> [PU 2: Cache + ClientLib] <..async..> [PU 3: Cache + ClientLib]
  (Peer-to-peer asynchronous proprietary protocol — no SPOF)
```

### Figure 16-7 (p. 481, PDF 481) — Distributed Cache Providing High Data Consistency via External Caching Server
- **What it shows:** Three Processing Units holding only Classes and a Client library (no local in-memory cache) making solid Synchronous proprietary protocol calls down to a single central Caching server containing the In-memory data grid.
- **How to read:** Contrast directly with Figure 16-6: cache storage moves out of the PUs into one shared Caching server, and arrows turn solid (synchronous remote I/O).
- **Key insight:** Distributed caching eliminates peer replication lag and supports >500 MB dynamic datasets, trading off remote call latency and a single point of failure.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-7.svg

```text
  [PU 1: Classes+Lib]    [PU 2: Classes+Lib]    [PU 3: Classes+Lib]
           \                      |                      /
            +---(Synchronous proprietary protocol)------+
                                  v
                     [Caching Server: In-Memory Grid]
```

### Figure 16-8 (p. 485, PDF 485) — Near-Cache Hybrid Model (Front Cache + Full Backing Cache)
- **What it shows:** Three Processing Units holding unequal partial MRU/MFU/Random front caches (2 tiles in PU 1 vs. 4 tiles in PU 2 and PU 3) synced only downward to a central Full backing cache—with zero peer-to-peer synchronization between front caches.
- **How to read:** Spot the missing horizontal arrows between PUs and the differing cache tile counts across PU 1 vs. PU 2/3.
- **Key insight:** Because unsynchronized front caches hold different subsets of data per unit, performance and responsiveness become erratic—so near-cache is not recommended in Space-Based Architecture.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-8.svg

```text
  [PU 1: 2-item front cache]  [PU 2: 4-item front cache]  [PU 3: 4-item front cache]
             \                           |                           /
              +----(synced to backing, NOT peer-to-peer)------------+
                                         v
                         [Caching Server: Full Backing Cache]
```

### Figure 16-9 (p. 488, PDF 488) — Processing Grid Managing Orchestration Across Processing Units
- **What it shows:** An HTTP client request entering Virtualized Middleware where the highlighted Processing grid orchestrates calls across two distinct Processing Units (PU 2 and PU 3).
- **How to read:** Compare with Figure 16-4: instead of routing to one PU, the Processing grid coordinates multiple specialized PUs for a single business workflow.
- **Key insight:** Modern Space-Based designs prefer dedicated fine-grained orchestrator processing units per workflow (e.g., Order Placement Orchestrator) over one monolithic Processing Grid.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-9.svg

```text
  [PU 1]     [PU 2] <--+   +--> [PU 3]
                       |   |
  [VM: Messaging | Data | *Processing Grid* | Deploy] <-- [HTTP Client]
```

### Figure 16-10 (p. 490, PDF 490) — Data Pumps Sending Asynchronous Updates to the Database
- **What it shows:** A Processing Unit Component writing a delta update (red triangle) into its In-memory data grid AND pushing that delta asynchronously through a persistent FIFO Data Pump queue to a Data Writer, which commits it to the Database.
- **How to read:** Track the red triangle along both paths: immediate in-memory write inside the PU, plus decoupled asynchronous journey through queue -> Data Writer -> Database.
- **Key insight:** Persistent FIFO queues decouple write durability from transactional latency so even a Data Writer outage never stalls Processing Units.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-10.svg

```text
  [PU Component] --> [In-Memory Cache (Δ)]
         |
    (Async FIFO Data Pump: Δ)
         v
   [Data Writer (Δ)] ---> (Database: Δ)
```

### Figure 16-11 (p. 494, PDF 494) — Domain-Based Data Writer
- **What it shows:** Four Customer-domain Processing Units (Profile, Wish list, Wallet, Preferences) each sending deltas to its own Data Pump, all four pumps converging into a single shared Customer data writer connected to the Database.
- **How to read:** Notice the 4-to-1 fan-in from four separate data pumps into one shared domain-scoped Data Writer.
- **Key insight:** Domain-based writers reduce component count and centralize related SQL logic, at the trade-off of tighter write coupling across sub-domains.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-11.svg

```text
  [Profile PU]     --(Pump)--+
  [Wish list PU]   --(Pump)--+--> [Customer Data Writer] --> (Database)
  [Wallet PU]      --(Pump)--+
  [Preferences PU] --(Pump)--+
```

### Figure 16-12 (p. 496, PDF 496) — Dedicated Data Writers for Each Data Pump
- **What it shows:** Four Processing Units (Profile, Wish list, Wallet, Preferences) aligned 1-to-1 with four Data Pumps and four dedicated Data Writers (Profile, Wish list, Wallet, Preferences), each writing independently to the Database.
- **How to read:** Compare with Figure 16-11: every horizontal swimlane now owns its own dedicated PU -> Pump -> Data Writer pipeline.
- **Key insight:** Despite creating more writer components, 1-to-1 alignment maximizes write scalability and team agility.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-12.svg

```text
  [Profile PU]     --(Pump)--> [Profile Writer]     --+
  [Wish list PU]   --(Pump)--> [Wish list Writer]   --+--> (Database)
  [Wallet PU]      --(Pump)--> [Wallet Writer]      --+
  [Preferences PU] --(Pump)--> [Preferences Writer] --+
```

### Figure 16-13 (p. 497, PDF 497) — Data Readers Loading Processing Unit Caches via Reverse Data Pump
- **What it shows:** Temporary-cache-owner PU 1 sending a Request message to Data Reader, which queries Database (red triangle) and streams data back over a Response (reverse data pump) queue into PU 1's cache, then releasing the lock so PU 2 syncs directly from PU 1.
- **How to read:** Follow clockwise starting at PU 1 -> Request queue -> Data reader -> Database -> Response reverse pump -> PU 1 cache -> curved sync arrow to PU 2 cache.
- **Key insight:** Data Readers run only on total crashes, full simultaneous redeploys, or archived-history lookups—and lock coordination prevents every cold-starting node from hammering the DB at once.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-13.svg

```text
  [PU 1 (Temp Owner)] --(Request)--> [Data Reader] <-- (Database: Δ)
         ^  \--(sync after lock)--> [PU 2 (Waiting Peer)]
         +--------(Reverse Pump Response)---+
```

### Figure 16-14 (p. 502, PDF 502) — Hybrid Cloud and On-Premises Space-Based Topology
- **What it shows:** Dashed Cloud Environment boundary hosting Processing Units, Virtualized Middleware, and Data Pumps connected asynchronously across the boundary to an On-Premises Environment boundary hosting Data Reader, Data Writer, and the physical Database.
- **How to read:** Notice where the Cloud/On-Premises boundary cuts cleanly right through the asynchronous Data Pump queues—zero synchronous WAN database calls!
- **Key insight:** Asynchronous data pumps make Space-Based Architecture uniquely capable of running elastic cloud transaction tiers while keeping physical databases, governance, and analytics safely on-premises.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-14.svg

```text
  [ CLOUD: 3x PUs + Virtualized Middleware + Pumps ] ==(Async Sync)==> [ ON-PREM: Reader/Writer + DB ]
```

### Figure 16-15 (p. 510, PDF 510) — Continuous Fitness Function Monitoring Replicated Cache Memory Consumption
- **What it shows:** Bar chart of Memory consumption (MB) across 8 Processing units (Order placement, Payment, Inventory adjustments, Warehouse management, Notification, Order fulfillment, Order shipping, Catalog), flagging Catalog as the largest consumer followed by Order placement.
- **How to read:** Compare each bar against the ~100 MB replicated-cache watch limit (paired with an instance-count fitness function to track total cluster RAM).
- **Key insight:** Continuous memory observability catches growing replicated caches (like Catalog) before they cause container OOM crashes and cap elasticity.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-15.svg

```text
  MB | [OrdPlc ##] [Pay #] [Inv ##] [Whse ##] [Notif #] [Fulfill ##] [Ship #] [Catalog ####!]
```

### Figure 16-16 (p. 512, PDF 512) — Continuous Fitness Function Tracking Aggregate Cache-to-Database Sync Times
- **What it shows:** Time-series scatter plot of Average synchronization (ms) over Time computed by matching request IDs emitted on PU cache updates against Data Writer DB commits.
- **How to read:** Watch directional trend slopes over time—rising average ms indicates worsening eventual-consistency lag after deployments or load shifts.
- **Key insight:** Correlating request IDs and timestamps across PU updates and Data Writer commits turns eventual consistency from guesswork into a measurable SLA.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-16.svg

```text
  Avg Sync (ms) |  . . .   . . . .  o o o O o  . . o o  (Δt = DB_commit_ts - PU_update_ts)
                +-------------------------------------> Time
```

### Figure 16-17 (p. 513, PDF 513) — Continuous Fitness Function Detecting Data-Pump Bottlenecks
- **What it shows:** Time-series scatter plot of Queue depth over Time for Order processing data-pump bottleneck analysis, showing queue depth climbing and staying elevated under sustained concurrency.
- **How to read:** Spot the sustained upward step in queue depth—signaling that Data Writers cannot drain DB writes as fast as Processing Units enqueue deltas.
- **Key insight:** Monitoring data-pump queue depth gives early warning before backpressure causes severe sync lag, data collisions, or message-store exhaustion.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-17.svg

```text
  Queue Depth |           . o O O O O O O O O (Bottleneck backpressure!)
              | . . . o o
              +--------------------------------> Time
```

### Figure 16-18 (p. 516, PDF 516) — Space-Based Architecture Characteristic Ratings (2nd Edition)
- **What it shows:** 2nd Edition star-rating card: Cost $$$$, Technical partitioning, 1 to many quanta; 5★ Responsiveness, Scalability, Elasticity; 3★ Modularity, Maintainability, Deployability, Evolvability; 2★ Fault tolerance; 1★ Simplicity and Testability.
- **How to read:** Compare the operational triple-5★ peak against the $$$$ cost and 1★ Simplicity/Testability floor—this is the clearest signature of a specialized style.
- **Key insight:** Space-Based Architecture is the only style achieving 5★ in Responsiveness, Scalability, and Elasticity simultaneously—at the steep price of simplicity, testability, and cost.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-16-18.svg

```text
  Cost: $$$$ | Part: Technical | Quanta: 1 to many
  5★: Responsiveness, Scalability, Elasticity | 3★: Mod, Maint, Deploy, Evolv | 2★: FaultTol | 1★: Simplicity, Testability
```
