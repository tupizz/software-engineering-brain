# SAHP Chapter 10: Distributed Data Access

- **Book:** Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edition:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Pages:** pp. 283–298 (PDF 301–316)
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts/ch10-distributed-data-access
- **Ledger Coverage:** 16 extracted, 3 merged, 0 skipped (19/19 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Reading data owned by another service's bounded context replaces trivial monolithic SQL joins with four explicit architectural patterns—Interservice Communication (simple, unbounded volume, but up to ~1s network/security/data latency and availability coupling), Column Schema Replication (fast local SQL, but weakens ownership and requires async sync; best for reporting/aggregation), Replicated Caching (nanosecond owner-written / consumer-read-only in-memory replicas via Hazelcast/Ignite/Coherence, bounded by startup order, <500 MB × instances, low churn, and cloud IP discovery), and Data Domain (shared schema with SQL joins and FK/trigger integrity, trading broader change scope, write governance, and access security).

## §10.1–10.2 · Interservice Communication & Column Schema Replication Patterns (pp. 283–288)

> **Plain idea:** Once databases are split into service-owned schemas, simple SQL joins disappear. The two most obvious ways to read another service's data sit at opposite extremes: Interservice Communication simply calls the owning service remotely on every request (simple, handles any volume, but stacks up to ~1s of network/security/data latency and couples availability and scaling); Column Schema Replication copies needed columns into the reader's own table (local SQL speed and zero runtime dependency, but requires async sync and undermines data consistency and write governance).

Opening Sysops Squad Saga (Monday, January 3, 12:43, pp. 283–284): After ADR-09 assigned expert_profile to User Management Service, Sydney, Addison, and Taylen face a performance crisis. Taylen refuses to rewrite the Ticket Assignment algorithms to reduce queries, and rejects remote calls—even over messaging—because Ticket Assignment still has to wait synchronously for the answer. Addison consults Logan to learn all four distributed read-access patterns, illustrated via Wishlist Service needing item_desc from Catalog Service's Product table (Figure 10-1).

Pattern 1 — Interservice Communication (pp. 285–286, Figure 10-2, Table 10-1): The most common pattern—Wishlist sends a synchronous remote call with [item_ids] and receives [item_descs]. Though simple and unbounded by data volume, it stacks three distinct latency penalties on EVERY request: Network latency (30–300 ms packet round-trip), Security latency (20–400 ms endpoint re-authorization), and Data latency (10–50 ms extra DB query instead of a single SQL join)—totalling up to ~1 full second just to fetch descriptions! Worse, it creates tight semantic AND static coupling: if Catalog goes down, Wishlist goes down (zero fault tolerance), and when Wishlist scales for peak traffic, Catalog must scale with it. It also requires explicit service contracts (Table 10-1).

Pattern 2 — Column Schema Replication (pp. 287–288, Figure 10-3, Table 10-2): Replicates the item_desc column directly into the Wishlist table so Wishlist performs fast local SQL queries with zero runtime service dependency, full fault tolerance, and independent scalability. Trade-offs: whenever Catalog creates, edits, or deletes a product, it must notify all replicating services—preferably via asynchronous queues, topics, or event streaming (unless strict transactional sync is mandatory). Furthermore, replicating columns weakens ownership governance because non-owning services can accidentally update the copied column, worsening data consistency. Authors generally CAUTION AGAINST this pattern for transactional service lookups like Wishlist/Catalog, reserving it for data aggregation, reporting, or extreme data volumes combined with strict responsiveness and fault-tolerance demands (Table 10-2).

### Principle: Measure the Three-Tier Remote Latency Tax Before Defaulting to RPC Reads
- **Rule:** Account for Network (30–300ms) + Security (20–400ms) + Data (10–50ms) latency and availability coupling before choosing Interservice Communication; reserve Column Schema Replication mainly for reporting, aggregation, or massive read-heavy datasets.
- **Rationale:** Switching REST to messaging does not remove synchronous wait penalties, while indiscriminate column duplication erodes data ownership and consistency.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Quantifies Interservice Communication latency breakdown: Network 30–300 ms, Security 20–400 ms, Data 10–50 ms (up to ~1 second total, pp. 285–286) and provides full Table 10-1.
- Cautions against Column Schema Replication for typical Wishlist/Catalog lookups while noting valid uses (data aggregation, reporting, large volumes with high responsiveness/fault-tolerance needs, pp. 287–288, Table 10-2).

**What we infer:**
- Replacing REST with synchronous request-reply messaging for hot-path reads (as Sydney initially suggested on p. 283) often INCREASES latency by adding broker hops without removing blocking waits.

*The latency budget below directly applies SAHP's exact millisecond ranges from pp. 285–286 to compare both patterns.*

### Worked Example (Created): Latency Budget for Interservice Communication vs. Column Schema Replication
- **Scenario:** Wishlist Service needs item_desc from Catalog Service on every customer wishlist page load (Figures 10-1 to 10-3).
- **Implementation:** Sum worst-case remote latency tiers and compare against the async synchronization and ownership-governance overhead of copying item_desc into Wishlist.

```text
Interservice Communication Latency Budget (SAHP pp. 285–286, Fig. 10-2):
  Network latency (round-trip packet transit) :  30 ms – 300 ms
  Security latency (endpoint re-authorization):  20 ms – 400 ms
  Data latency (extra Catalog DB query)       :  10 ms –  50 ms
  -------------------------------------------------------------
  Worst-case added latency per request        :  60 ms – 750 ms (up to ~1 second!)
  Coupling impact                             :  Catalog outage = Wishlist outage (static + semantic)

Column Schema Replication Alternative (SAHP pp. 287–288, Fig. 10-3):
  Wishlist DB schema: (cust_id, item_id, item_desc [replicated], date_added)
  Sync trigger      : Catalog publishes async event on Product create / update / delete
  Risk              : Wishlist (non-owner) could accidentally mutate item_desc -> drift
```

- **Outcome:** Explains why hot-path high-frequency reads (like Ticket Assignment) cannot rely on synchronous Interservice Communication and need caching or data domains.

### How to Apply
1. Use Interservice Communication first when read volume is low, data volume is huge, and 100–500ms latency plus availability coupling are acceptable.
2. Never switch REST to messaging expecting to eliminate synchronous read latency—if the caller must wait for the reply, blocking remains.
3. Only adopt Column Schema Replication when data volume exceeds in-memory cache limits AND high fault tolerance/responsiveness are mandatory (e.g., reporting, materialized aggregations), and enforce read-only DB/code guardrails on replicated columns.
- **Where to use:** Interservice Communication: low-frequency reads or massive datasets; Column Schema Replication: reporting, aggregations, and read-optimized projections.
- **When NOT to use:** Avoid Interservice Communication on high-frequency hot paths (like expert-assignment loops); avoid Column Schema Replication for general transactional service-to-service lookups.
- **Verification:** If using Interservice Communication, have you load-tested combined Network + Security + Data latency and verified graceful degradation if the target service goes down?

### Trade-Offs & Common Mistakes
- **Interservice Communication (Table 10-1) vs. Column Schema Replication (Table 10-2)?** Interservice Communication maximizes simplicity and handles arbitrary data sizes at the cost of latency, scaling coupling, contracts, and zero fault tolerance; Column Schema Replication flips every trade-off—fast local reads and zero runtime coupling at the cost of synchronization plumbing, eventual consistency, and ownership governance.
- [Anti-pattern] Assuming switching from REST to messaging fixes a synchronous read-latency bottleneck.
- [Anti-pattern] Replicating columns into other services' tables without automated async synchronization or write-prevention governance.

### Links
- [extends] **arch-hard-parts/ch09-data-ownership-and-distributed-transactions**: Directly solves the read-only access problem deferred by Chapter 9's ADR-09 (Single Table Ownership).
- [applies] **fundamentos-arq/ch01-introduction**: Applies FSA2's First Law of Software Architecture and Fallacies of Distributed Computing (latency is not zero) to concrete read-access budgets.

- **Search terms:** distributed data access interservice communication latency network 30-300ms security 20-400ms data 10-50ms column schema replication Table 10-1 Table 10-2 Wishlist Catalog item_desc

---

## §10.3 · Replicated Caching Pattern: Comparing Caching Models & Four Strict Trade-Offs (pp. 288–293)

> **Plain idea:** Caching isn't just for speed (turning dozens of milliseconds into nanoseconds)—an in-memory Replicated Cache (Hazelcast, Apache Ignite, Oracle Coherence) is a premier pattern for sharing read-only data across bounded contexts. Unlike a single in-memory cache (no sharing) or an external distributed cache (still a remote SPOF + breaks ownership), replicated caching keeps a synchronized read-only replica inside the reader's own memory—subject to four critical limits: initial startup dependency, memory volume (<500 MB x instances), low update rate, and cloud/container TCP/IP discovery.

Comparing Three Caching Models (pp. 288–291, Figures 10-4 to 10-6):
1. Single In-Memory Cache (Figure 10-4): Simplest model—each service holds its own isolated unsynchronized cache. Boosts local responsiveness and scalability, but cannot share data across services.
2. Distributed Cache (Figure 10-5): External centralized caching server accessed over a proprietary remote protocol. Poor fit for distributed data access for THREE reasons: (a) zero fault-tolerance gain—it merely shifts the single point of failure from the owning service to the external cache server; (b) breaks bounded-context data ownership because any service can mutate centralized cache entries, creating DB-vs-cache drift; (c) incurs remote network latency on every lookup.
3. Replicated Cache (Figure 10-6): Each service holds the EXACT SAME data in-memory with zero external cache server; updates propagate asynchronously peer-to-peer behind the scenes. Not all caching products support it—verified supporting products named by the authors include Hazelcast, Apache Ignite, and Oracle Coherence.

Applying Replicated Caching to Wishlist & Catalog (Figure 10-7, p. 291): Catalog Service owns the product-description cache (sole writer); Wishlist Service holds a read-only in-memory replica. Benefits: nanosecond local reads, independent scaling, strong consistency, preserved data ownership, and high fault tolerance—once Wishlist's cache is populated, Catalog can go down and restart without disrupting Wishlist!

Four Trade-Offs (First Law of Software Architecture, pp. 291–293, Table 10-3):
1. Initial Startup Dependency: Because Catalog owns and populates the cache, Catalog MUST be running when the FIRST Wishlist instance starts (otherwise Wishlist enters a wait state). Once populated, additional Wishlist instances can boot from existing Wishlist replicas even if Catalog is down, and Catalog outages no longer affect Wishlist.
2. Data Volume x Service Instances: Feasibility drops sharply above ~500 MB—a 500 MB cache across 5 service instances consumes 2.5 GB of aggregate RAM. Always multiply cache payload size by peak total instance count across all participating services!
3. Update Rate (Data Volatility): Replicated caches cannot keep replicas fully synchronized under high update rates (unsuitable for volatile inventory counts; ideal for relatively static data like product descriptions or expert skills).
4. Cloud & Container Configuration: Peer nodes discover each other via TCP/IP broadcasts and lookups. Broad IP ranges slow socket handshakes, and ephemeral dynamic IP addresses in cloud/container platforms make cluster discovery significantly harder.

### Principle: Verify Volume, Volatility, Startup Order, and Discovery Before Adopting Replicated Caching
- **Rule:** Use an owner-write / consumer-read-only in-memory Replicated Cache (not an external distributed cache) for small (<500 MB), relatively static cross-context reads—and always calculate peak RAM as cache_size × total_service_instances.
- **Rationale:** In-memory replication eliminates network hops and runtime SPOFs while keeping strict write ownership, as long as memory footprint, update frequency, and startup/network constraints remain within safe bounds.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Contrasts Single In-Memory (Fig. 10-4), Distributed (Fig. 10-5, with 3 specific disqualifiers), and Replicated Caching (Figs. 10-6 & 10-7, naming Hazelcast, Apache Ignite, and Oracle Coherence, pp. 288–291).
- Explicitly cites the First Law of Software Architecture and enumerates all 4 trade-offs (startup dependency for initial instance only, >500 MB threshold with 500 MB × 5 = 2.5 GB example, high update rates like inventory counts, and TCP/IP broadcast/lookup challenges in cloud/containers, pp. 291–293, Table 10-3).

**What we infer:**
- In Kubernetes/cloud deployments, replacing raw TCP/IP multicast broadcasts with platform-native discovery plugins (Kubernetes DNS/API discovery in Hazelcast/Ignite) directly mitigates the fourth trade-off.

*The sizing & suitability checklist below uses the exact 500 MB × 5 = 2.5 GB benchmark and named products from SAHP pp. 290–293.*

### Worked Example (Created): Replicated Cache Feasibility Audit (Memory Sizing, Volatility & Startup Check)
- **Scenario:** Evaluating whether a replicated cache fits product descriptions vs. volatile inventory counts across multiple service replicas.
- **Implementation:** Verify product support, compute worst-case RAM across maximum instances, check write volatility, and confirm startup-ordering and container discovery rules.

```text
Replicated Cache Feasibility Checklist (SAHP pp. 290–293, Table 10-3):
  1. Supported Products : Hazelcast | Apache Ignite | Oracle Coherence (NOT plain Redis/Memcached)
  2. Memory Formula     : Total RAM = Cache Size × (Max Owner Instances + Max Reader Instances)
                          Book warning threshold: 500 MB × 5 instances = 2.5 GB (feasibility drops!)
  3. Update Rate        : Static / low-churn (product descriptions, skills) -> GOOD FIT
                          Highly volatile (live inventory counts)           -> BAD FIT
  4. Startup Rule       : Owner MUST be up before the FIRST reader instance boots
                          (Subsequent reader instances can hydrate from sibling readers!)
  5. Cloud / Container  : Verify firewalls, AZ crossovers & dynamic IP discovery (avoid broad TCP scans)
```

- **Outcome:** Prevents choosing an external distributed cache by mistake or blowing container RAM budgets in production.

### How to Apply
1. Confirm the caching vendor natively supports peer-to-peer in-memory replicated caching (e.g., Hazelcast, Apache Ignite, Oracle Coherence).
2. Project only the columns the reading service truly needs (minimize cache size) and multiply by peak instance count across owner + readers.
3. Verify the cached fields have low update volatility and enforce write-only access in the owning service (read-only replica elsewhere).
4. Configure orchestrator startup health checks (owner healthy before first reader boots) and cloud/Kubernetes peer discovery.
- **Where to use:** High-frequency, low-latency cross-context reads of relatively static datasets under ~500 MB where fault tolerance and strict data ownership matter.
- **When NOT to use:** Datasets exceeding ~500 MB across many instances, rapidly mutating data (inventory counts, financial balances), or environments where dynamic-IP/firewall rules block peer replication.
- **Verification:** Did you calculate Total RAM = payload_size × (max_owner_instances + max_reader_instances) and verify startup behavior when the owning service boots after readers?

### Trade-Offs & Common Mistakes
- **External Distributed Cache (Fig. 10-5) vs. In-Memory Replicated Cache (Fig. 10-6/10-7)?** External distributed caches handle larger datasets without duplicating RAM per pod, but retain remote network latency, create a centralized SPOF, and weaken write ownership; in-memory replicated caches achieve nanosecond reads, fault tolerance, and owner-controlled writes at the cost of per-instance RAM, startup ordering, low-churn limits, and cluster discovery setup.
- [Anti-pattern] Confusing an external distributed cache (Redis/Memcached cluster) with an in-memory replicated cache and claiming zero network latency or SPOF elimination.
- [Anti-pattern] Caching entire multi-gigabyte tables or high-frequency inventory counters inside a replicated cache.
- [Anti-pattern] Forgetting to multiply cache size by maximum autoscaled instance counts.

### Links
- [connects] **arch-hard-parts/ch09-data-ownership-and-distributed-transactions**: Pairs directly with Chapter 9's Delegate Technique (Primary Domain Priority), where the authors recommend replicated caching to absorb read latency.
- [connects] **fundamentos-arq/ch15-space-based-architecture**: Uses the exact same replicated in-memory data-grid technology (Hazelcast, Ignite, Coherence) that underpins FSA2's Space-Based Architecture.

- **Search terms:** replicated caching pattern single in-memory cache distributed cache Hazelcast Apache Ignite Oracle Coherence 500 MB startup dependency update rate TCP/IP cloud containerized Table 10-3

---

## §10.4–10.5 · Data Domain Pattern & Sysops Squad Saga: Choosing Replicated Caching (ADR-11) (pp. 293–298)

> **Plain idea:** When Interservice Communication is too slow/fragile, Column Schema Replication is too inconsistent, and Replicated Caching fails on data volume, the fourth option is the Data Domain Pattern: place both tables in a shared schema so services run direct SQL joins with foreign keys, views, triggers, and zero runtime coupling—trading away tight schema-change isolation, write governance, and fine-grained data security. In the closing Sysops Squad saga, Addison, Sydney, and Taylen run a hypothesis-based trade-off analysis for Ticket Assignment, calculate exact RAM (900 experts × 1.3 KB ≈ 1.2 MB across 6 max instances), and ratify ADR-11 choosing Replicated Caching.

Pattern 4 — Data Domain Pattern (pp. 293–295, Figure 10-8, Table 10-4): Reuses Chapter 9's shared-schema concept for distributed READ access when all three other patterns fail (e.g., Catalog reliability/latency blocks Interservice, strict consistency blocks Column Replication, and high data volume blocks Replicated Caching). Placing Wishlist and Product inside one shared schema lets Wishlist perform normal SQL joins with no in-service aggregation, zero service dependency, high scalability/throughput, zero fault-tolerance issues, strong consistency, and preserved DB artifacts (foreign-key constraints, views, stored procedures, triggers). Crucially, the table schema ITSELF becomes the contract—eliminating interservice DTO contracts, but also removing the abstraction layer that insulated other services from structural schema changes. Table 10-4's three disadvantages: (1) broader bounded context to manage data changes, (2) data ownership governance, and (3) data access security—every service connecting to the schema can read ALL columns/tables inside it unless restricted.

Sysops Squad Saga: Data Access for Ticket Assignment (Thursday, March 3, 14:59, pp. 295–298, ADR-11): After Logan explains all four patterns, Addison, Sydney, and Taylen eliminate Service Consolidation (User Management and Ticket Assignment belong to completely different domains) and Data Domain (Ticket Assignment already connects to the ticketing data domain schema and cannot connect to two schemas). That leaves Interservice Communication vs. Replicated Caching.

Quantitative Sizing & Hypothesis-Based Trade-Off Review (pp. 296–297): Taylen specifies Ticket Assignment only needs static fields (expert's skills, service location zones, standard scheduled availability—live GPS feeds come from elsewhere). Sydney measures 1.3 KB/expert × 900 experts ≈ 1,200 KB (~1.2 MB), relatively static. Peak instances: max 2 User Management + max 4 Ticket Assignment = 6 instances total (~7.2 MB aggregate RAM—negligible!). Using the hypothesis-based approach ('assume we pick replicated caching; now find every negative'), the team surfaces three real trade-offs: (1) startup dependency (User Management must start before the first Ticket Assignment instance, though still MORE fault-tolerant post-startup than remote RPC!), (2) zero team experience with replicated caching products (mitigated by Taylen volunteering for a POC), and (3) product licensing costs plus cloud deployment checks (AZ crossovers, firewalls—researched by Addison). After a successful POC and Logan's approval, Addison writes ADR-11 ('ADR: Use of In-Memory Replicated Caching for Expert Profile Data', pp. 297–298).

### Principle: Eliminate Patterns Systematically by Numbers, Domain Boundaries, and POC Evidence
- **Rule:** Choose among the four distributed data access patterns by measuring exact data volume, peak instance count, update rate, schema-connection constraints, and security exposure—then stress-test the winning hypothesis via a POC before writing the ADR.
- **Rationale:** Concrete numbers (like 900 × 1.3 KB = 1.2 MB × 6 instances) dissolve abstract debates, while POCs de-risk unfamiliar infrastructure before production commitment.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Details Data Domain Pattern benefits (SQL joins, FK integrity, views, stored procedures, triggers; schema becomes contract) and three disadvantages (broader bounded context, ownership governance, data access security, pp. 293–295, Fig. 10-8, Table 10-4).
- Presents Sysops Squad's exact numbers (900 experts × 1.3 KB ≈ 1,200 KB; max 2 User Management + max 4 Ticket Assignment instances), hypothesis-based trade-off dialogue, POC + licensing/firewall/AZ check, and complete ADR-11 (pp. 295–298, PDF pp. 313–316).

**What we infer:**
- Many teams dismiss Data Domain out of hand as an 'anti-pattern', yet Chapter 10 explicitly legitimizes it whenever high data volumes, strict consistency, and FK/stored-procedure integrity defeat the other three patterns—provided security and change-control trade-offs are acceptable.

*The ADR-11 block reproduces Context, Decision, and Consequences faithfully from SAHP pp. 297–298 alongside the four-pattern Chapter 10 decision selector.*

### Worked Example (Created): Complete Uncompressed ADR-11 (Sysops Squad) & Four-Pattern Selector
- **Scenario:** Giving Ticket Assignment fast, fault-tolerant read access to User Management's expert_profile table without violating schema boundaries.
- **Implementation:** Size the static projection (900 experts × 1.3 KB ≈ 1,200 KB across max 2 + 4 = 6 instances), run a POC for technology & firewall/AZ fit, and ratify ADR-11.

```text
=== ADR-11: Use of In-Memory Replicated Caching for Expert Profile Data (pp. 297–298) ===
Context:      Ticket Assignment Service needs continuous access to expert_profile, owned
              by User Management Service in a separate bounded context. Options:
              interservice communication, in-memory replicated caching, or data domain.
Decision:     Use replicated caching between User Management (sole owner for writes) and
              Ticket Assignment (read-only replica of skills, location zones, schedule;
              900 experts × 1.3 KB ≈ 1,200 KB; max 2 + 4 = 6 instances).
              Common data domain is rejected because Ticket Assignment already connects
              to the shared ticket data domain schema and both are separate domains.
              Replicated caching resolves interservice performance & fault-tolerance issues.
Consequences: (1) At least one instance of User Management Service must be running when
                  starting the first instance of Ticket Assignment Service;
              (2) Licensing costs for the caching product are required.

=== Chapter 10 Quick Distributed Data Access Selector ===
  Low read freq / huge data / latency OK      -> Interservice Communication (Table 10-1)
  Reporting / aggregation / huge data + HA    -> Column Schema Replication (Table 10-2)
  High read freq / static / <500 MB / HA      -> Replicated Caching (Table 10-3)
  High data volume + strict consistency + FKs -> Data Domain / Shared Schema (Table 10-4)
```

- **Outcome:** Resolves Ticket Assignment's read bottleneck cleanly without regressing into shared cross-domain schemas or brittle remote RPC calls.

### How to Apply
1. List exact columns needed by the reading service (filter out volatile feeds stored elsewhere) and calculate total payload size × peak instance count.
2. Eliminate options disqualified by hard constraints (e.g., one-schema-per-service rule disqualifies Data Domain across separate domains; >500 MB or high churn disqualifies Replicated Cache).
3. Run a hypothesis-based trade-off session with the dev team to surface operational risks (startup order, skill gaps, licensing, AZ firewalls).
4. Execute a time-boxed POC to validate unfamiliar technology and record the final trade-offs in an ADR.
- **Where to use:** Selecting cross-service read-access patterns after completing write-ownership assignment (Chapter 9).
- **When NOT to use:** Avoid Data Domain when sensitive columns (PII, payment tokens) must be hidden from neighboring services via strict API contracts, or when a service already connects to a different schema.
- **Verification:** Does your ADR document the exact data-volume calculation, update-rate assessment, and operational consequences (startup order, licensing, or schema-security scope)?

### Trade-Offs & Common Mistakes
- **Replicated Caching (Table 10-3) vs. Data Domain (Table 10-4)?** Replicated Caching preserves tight bounded contexts, strict data-access security (only projected fields are replicated), and single-schema isolation—limited by ~500 MB RAM, low churn, startup order, and licensing; Data Domain supports unlimited data sizes, SQL joins, and FK/trigger integrity with zero licensing—trading away tight change isolation, write governance, and fine-grained security.
- [Anti-pattern] Allowing a service to connect to two separate schemas simultaneously just to avoid designing a distributed read pattern.
- [Anti-pattern] Putting tables with sensitive PII/security restrictions into a broad shared Data Domain accessible to every service in the domain.
- [Anti-pattern] Committing to a new caching technology in production without checking licensing costs, AZ firewall rules, and running a POC.

### Links
- [extends] **arch-hard-parts/ch09-data-ownership-and-distributed-transactions**: Completes the Sysops Squad expert_profile story begun in Chapter 9's opening saga and ADR-09.
- [connects] **arch-hard-parts/ch11-managing-distributed-workflows**: With operational data ownership (Ch. 9) and read access (Ch. 10) settled, Chapter 11 moves to orchestrating vs. choreographing distributed workflows.

- **Search terms:** data domain pattern shared schema SQL joins foreign key views triggers security Table 10-4 Sysops Squad Ticket Assignment expert_profile 900 experts 1.3 KB 1200 KB ADR-11 replicated caching POC Logan Addison Sydney Taylen

---

## All 8 Inspected Figures (Original Redraws)

### Figure 10-1 (p. 285, PDF 303) — Distributed Data Access Problem: Wishlist Needs item_desc
- **What it shows:** Wishlist Service must return {item_id, item_desc}, but its Wishlist table only holds cust_id, item_id, date_added while item_desc belongs to Catalog Service's Product table.
- **How to read:** Trace the red question-marked arrow from Wishlist Service across the bounded-context gap to the circled item_desc column under Product.
- **Key insight:** Once data is split into separate service-owned bounded contexts (Ch. 6 & Ch. 9), simple SQL joins vanish—every cross-context READ requires selecting among four explicit data access patterns.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-1.svg

```text
[Wishlist: cust_id, item_id, date_added] --?--> [Catalog/Product: item_id, (item_desc), dimensions]
```

### Figure 10-2 (p. 286, PDF 304) — Interservice Communication Data Access Pattern
- **What it shows:** Wishlist makes a synchronous remote call passing [item_ids] to Catalog Service and waits for [item_descs], incurring network (30–300ms), security (20–400ms), and data (10–50ms) latency.
- **How to read:** Follow the amber [item_ids] request and teal [item_descs] reply arrows plus the three latency tiers stacked underneath.
- **Key insight:** Simplest pattern with zero data-volume ceiling, but adds up to ~1s latency per call and creates semantic + static coupling (if Catalog fails or throttles, Wishlist goes down too).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-2.svg

```text
[Wishlist] --[item_ids]--> [Catalog] --[item_descs]--> [Wishlist]  (30-300ms net + 20-400ms sec + 10-50ms DB)
```

### Figure 10-3 (p. 287, PDF 305) — Column Schema Replication Data Access Pattern
- **What it shows:** Adds item_desc directly into the Wishlist table so Wishlist serves local SQL reads, while Catalog asynchronously publishes create/edit/delete updates to keep copies synced.
- **How to read:** Notice item_desc circled in red inside Wishlist's column list and the dashed async-sync arrow flowing from Catalog to Wishlist.
- **Key insight:** Delivers local SQL speed, scaling, and fault tolerance, but weakens write-ownership governance and adds async sync/consistency overhead—generally cautioned against except for reporting, aggregation, or huge volumes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-3.svg

```text
[Wishlist: cust_id, item_id, (item_desc), date_added] <--async sync-- [Catalog/Product: item_desc]
```

### Figure 10-4 (p. 289, PDF 307) — Single In-Memory Cache: Unique Data Per Service
- **What it shows:** Services A, B, and C each hold an isolated internal in-memory cache with zero synchronization between them.
- **How to read:** Observe three independent cache grids enclosed strictly inside Services A, B, and C with no connecting arrows.
- **Key insight:** Great for single-service responsiveness and scalability, but completely useless for sharing cross-service data.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-4.svg

```text
[Svc A: local cache]   [Svc B: local cache]   [Svc C: local cache]  (no sharing)
```

### Figure 10-5 (p. 290, PDF 308) — Distributed Cache: External Centralized Caching Server
- **What it shows:** Services A, B, and C make remote calls over a proprietary protocol to an external centralized caching server.
- **How to read:** Trace the three amber remote-call arrows converging downward onto the external cache server.
- **Key insight:** Poor fit for the Replicated Caching data access pattern: shifts the SPOF from the owning service to the cache server, allows non-owners to mutate shared cache (breaking bounded contexts), and adds network latency.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-5.svg

```text
{Svc A, Svc B, Svc C} --remote proprietary protocol--> [External Cache Server]
```

### Figure 10-6 (p. 290, PDF 308) — Replicated Cache: Synchronized In-Memory Data Across Services
- **What it shows:** Each service holds an identical in-memory cache replica; behind-the-scenes peer-to-peer async replication (Hazelcast, Apache Ignite, Oracle Coherence) keeps all copies in sync with no external cache server.
- **How to read:** Trace bidirectional dashed arrows underneath connecting Services A, B, and C directly to one another.
- **Key insight:** Gives nanosecond local reads with zero external SPOF—requiring a caching product that explicitly supports peer-to-peer replicated caching.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-6.svg

```text
[Svc A: cache] <==async peer sync==> [Svc B: cache] <==async peer sync==> [Svc C: cache]
```

### Figure 10-7 (p. 291, PDF 309) — Replicated Caching Data Access Pattern (Wishlist & Catalog)
- **What it shows:** Catalog Service owns and writes the in-memory cache of product descriptions; Wishlist Service holds a read-only in-memory replica updated asynchronously.
- **How to read:** Follow the green dashed Async replication arrow flowing right-to-left from Catalog's cache into Wishlist's read-only cache.
- **Key insight:** Preserves write ownership, nanosecond reads, fault tolerance (Wishlist survives Catalog outages once started), and independent scaling—subject to 4 strict trade-offs (startup dependency, <500 MB data volume x instances, low update rate, dynamic cloud IP discovery).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-7.svg

```text
[Wishlist: DB + read-only cache] <--async replication-- [Catalog (owner): DB + cache]
```

### Figure 10-8 (p. 294, PDF 312) — Data Domain Data Access Pattern (Shared Schema)
- **What it shows:** Wishlist and Product tables reside together in one shared schema accessed directly via SQL joins by both Wishlist Service and Catalog Service.
- **How to read:** Notice Wishlist and Product tables side-by-side inside one shared amber Data Domain box below both services.
- **Key insight:** Fallback when interservice latency/SPOF, column-replication consistency, and replicated-cache memory volume all fail—preserving SQL joins, FK constraints, views/triggers, and zero service dependency at the cost of a broader bounded context, write governance, and weaker data-access security.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-10-8.svg

```text
[Wishlist Svc] & [Catalog Svc] --SQL join--> [Shared Data Domain: Wishlist + Product]
```
