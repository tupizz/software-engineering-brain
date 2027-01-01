# FSA2 Chapter 10: Layered Architecture Style

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 251–267 (PDF 251–267)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch10-layered-architecture
- **Ledger Coverage:** 17 extracted, 3 merged, 0 skipped (20/20 accounted; pending Step 4 blind exam)

> **Plain-language summary:** The Layered (n-tiered) architecture style organizes components into horizontal technical tiers—typically Presentation, Business, Persistence, and Database—excelling at low cost ($) and Simplicity (5★) for small apps and tight feasibility deadlines. Closed layers enforce Layers of Isolation (paired with optional Open layers like a Services layer to govern shared business utilities) while teams monitor the Architecture Sinkhole antipattern via the 80-20 rule, automate boundaries with ArchUnit, and recognize that Modularity, Maintainability, Deployability, Evolvability, Scalability, Elasticity, and Fault Tolerance all rate 1★ as a single-quantum monolith grows.

## §10.1 · Layered Topology, Physical Deployment Variants & Technical Partitioning Trade-Offs (pp. 251–254)

> **Plain idea:** Layered (n-tiered) architecture is the de facto default for legacy systems and 'just start coding' teams (often triggering Architecture by Implication or Accidental Architecture). It stacks four standard horizontal logical layers—Presentation, Business, Persistence, and Database—deployable in three physical variants, giving clean technical role separation at the direct cost of holistic agility and poor DDD fit because every business domain spreads across all layers.

Also known as **n-tiered architecture**, the **Layered Architecture style** is the de facto standard for countless legacy applications due to its simplicity, familiarity, and low cost (p. 251). Precisely because it feels automatic, teams who 'just start coding' without choosing an architecture deliberately routinely slip into **Architecture by Implication** or **Accidental Architecture** antipatterns.

Logically (**Figure 10-1**, pp. 251–252), components sit in horizontal technical layers—typically **four standard layers**: **Presentation**, **Business**, **Persistence**, and **Database** (small apps may merge Business + Persistence into 3 layers when SQL/HSQL sits in business code; large enterprise systems may reach 5+ layers). Physically (**Figure 10-2**, pp. 252–253), those four logical layers deploy in **three common variants**: (1) **Variant 1 (2-tier deploy):** Presentation + Business + Persistence in one deployable unit talking to an external Database/filesystem; (2) **Variant 2 (3-tier deploy):** Presentation in its own deployable, Business + Persistence in a second deployable, and an external Database; (3) **Variant 3 (All-in-one):** All four layers—including an embedded or in-memory database—packaged in a single deployable (common for mobile apps and on-premises products).

Each layer forms a clean abstraction with narrow technical scope (Presentation handles UI/browser without knowing where data comes from; Business runs domain calculations without knowing UI formatting) (pp. 253–254). Developers leverage specialized technical skills cleanly, yet the structural trade-off is steep: because Layered Architecture is **technically partitioned**, any business domain (like `Customer`) is **scattered across every layer** (Presentation, Business, Rules, Services, Database)—eroding **holistic agility** and making **Domain-Driven Design (DDD)** a poor natural fit.

### Principle: Choose Layered Architecture Deliberately—Never by Implication—and Pick the Physical Variant Fit for Runtime
- **Rule:** Document explicitly why technical layer separation outweighs domain-change agility before adopting Layered Architecture, and select the physical deployment variant (2-tier, 3-tier, or embedded all-in-one) matching client/hosting needs.
- **Rationale:** Unintentional layered codebases silently spread domain logic across layers without clear boundaries, causing escalating change friction as the app grows.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Names Layered (n-tiered) architecture as the legacy de facto standard and warns of Architecture by Implication and Accidental Architecture antipatterns when teams 'just start coding' (p. 251).
- Shows four standard logical layers (Presentation, Business, Persistence, Database; Figure 10-1, p. 252) and three physical deployment variants (App+DB, UI+App+DB, and All-in-one with embedded/in-memory DB for mobile/on-prem; Figure 10-2, pp. 252–253).
- Explains technical separation of concerns vs. loss of holistic agility and poor DDD fit because every domain like Customer is spread across all layers (pp. 253–254).

**What we infer:**
- Note that even Variant 2 (separating the Presentation SPA/frontend into its own container/CDN) still shares a single relational database with the backend—remaining a single architecture quantum (`Number of quanta = 1`).
- When inheriting an Accidental Architecture layered codebase, drawing its actual physical variant and layer map first is the prerequisite before adding ArchUnit guardrails.

*The physical-variant selection example for a field-service tablet app vs. internal HR portal below is an original created example applying Figure 10-2.*

### Worked Example (Created): Selecting the Right Physical Variant of Layered Architecture for Two Small Apps
- **Scenario:** An engineering team builds two small, budget-constrained tools: (A) an offline-capable technician inspection tablet app, and (B) a web-based internal HR PTO portal with a React frontend and Java backend.
- **Implementation:** Keep the identical 4 logical layers (`Presentation`, `Business`, `Persistence`, `Database`) while matching each app to its optimal Figure 10-2 physical variant.

```text
App A (Offline Field Tablet) -> Physical Variant 3 (All-in-One Single Deployable):
  [ Presentation + Business + Persistence + Embedded SQLite DB ] -> single mobile package

App B (Internal HR Web Portal) -> Physical Variant 2 (3-Tier Deployment):
  [ React SPA Presentation ] -> [ Java Business + Persistence ] -> [ External Postgres DB ]
```

- **Outcome:** Both apps ship rapidly on tight budgets with clean technical separation, using physical deployment tailored to offline embedded storage vs. web browser delivery.

### How to Apply
1. Confirm explicitly that Layered Architecture is a deliberate choice (not Architecture by Implication) justified by small scope, familiarity, or tight budget/schedule.
2. Define your exact logical layers (standard 4: Presentation, Business, Persistence, Database; 3 for tiny apps; 5+ if a Services layer is added).
3. Choose the physical deployment variant from Figure 10-2 matching your hosting and client profile.
4. Enforce clear contracts between adjacent layers so technical specialists stay decoupled.
- **Where to use:** Small, simple web/mobile/on-prem apps, tight budget/time MVPs, and teams leveraging specialized frontend/backend/DBA skills.
- **When NOT to use:** Avoid when the system is large, domain-complex, requires DDD bounded contexts, or demands independent deployment/scaling per business capability.
- **Verification:** Is your choice of Layered Architecture and its physical variant documented in an ADR rather than emerging accidentally from framework defaults?

### Trade-Offs & Common Mistakes
- **Technical role specialization in layers vs. holistic agility across business domains** Technical layers make it effortless to locate all UI or SQL code and onboard specialists, but spread every business entity (`Customer`) across every layer—slowing cross-cutting feature changes and clashing with DDD.
- [Anti-pattern] Architecture by Implication / Accidental Architecture: falling into Layered Architecture simply by starting to code without evaluating alternatives.
- [Anti-pattern] Trying to force heavy Domain-Driven Design bounded contexts into a technically partitioned layered monolith.
- [Anti-pattern] Leaving layer counts and physical boundaries undocumented so persistence logic bleeds into presentation controllers.

### Links
- [implements] **architecture-styles-foundations/sec-9-2-top-level-partitioning**: Chapter 9 defines Technical Partitioning in the abstract; Chapter 10 is its flagship concrete style.
- [leads-to] **layered-architecture/sec-10-2-layers-of-isolation-and-sinkhole**: Once the 4 standard layers are defined, Section 10.2 specifies whether requests may skip layers (Closed vs. Open Layers of Isolation).

- **Search terms:** layered architecture n-tiered architecture by implication accidental architecture presentation business persistence database physical deployment variants embedded mobile on-prem technical partitioning DDD arquitetura em camadas variantes físicas

---

## §10.2 · Closed vs. Open Layers of Isolation, Adding a Services Layer & Architecture Sinkhole (80-20) (pp. 255–259)

> **Plain idea:** Each layer can be Closed (requests cannot skip it—creating Layers of Isolation so changing one layer or swapping the UI framework leaves others untouched) or Open (requests may call or bypass it). Move shared business utilities into a new Open Services layer beneath a Closed Business layer so Presentation is architecturally blocked from reaching them while Business can still bypass Services to hit Persistence—and use the 80-20 rule to detect the Architecture Sinkhole antipattern.

**Layers of Isolation** (pp. 255–256, **Figure 10-3**) is the defining architectural mechanism of Layered Architecture. In a **Closed layer**, a request moving downward cannot bypass it—Presentation must pass through Business, then Persistence, then Database. While bypassing layers for simple reads (known in the early 2000s as the **Fast-Lane Reader** pattern) is faster, allowing Presentation to call Persistence directly breaks isolation: a persistence change now ripples through *both* Business and Presentation, producing brittle, tightly coupled code. Conversely, Closed layers paired with stable contracts (and patterns like **Business Delegate**, footnote 1 p. 267—adapters invoking business objects from Presentation) allow an entire layer (e.g., an aging UI framework) to be swapped without touching other layers.

**Adding Layers** (pp. 256–258, **Figures 10-4 & 10-5**) shows why **Open layers** exist strategically. Suppose the Business layer holds shared business objects (date/string utilities, auditing, logging) that Presentation must *not* call (**Figure 10-4**, red dotted arrow). Because Presentation already accesses the Business layer, enforcing that ban is hard. Solution (**Figure 10-5**, p. 258): extract shared objects into a new **Services layer** beneath Business. Because **Business is Closed**, Presentation is architecturally blocked (`✕`) from reaching Services; simultaneously, **Services is marked Open** so Business can *either* call Services (solid arrow) *or* bypass Services straight to Persistence (dashed arrow). Failing to document which layers are open vs. closed creates fragile, hard-to-test architectures.

Finally, every layered system encounters the **Architecture Sinkhole Antipattern** (pp. 258–259): simple read requests pass through Presentation → Business → Rules → Persistence → Database and back up **with zero business logic, aggregation, calculation, or transformation**—wasting object allocations, memory, and CPU. Richards and Ford provide the **80-20 diagnostic rule**: if only ~**20%** of requests are sinkholes, Layered Architecture is fine; if ~**80%** are pure pass-through sinkholes, Layered Architecture is the wrong style (or opening all layers solves the pass-through tax at the cost of losing change isolation).

### Principle: Close Main Request-Flow Layers for Isolation, Open Utility Layers Deliberately & Apply the 80-20 Sinkhole Test
- **Rule:** Keep main workflow layers Closed to guarantee change isolation, place shared business utilities in an explicitly documented Open Services layer below Closed Business, and audit request traffic against the 80-20 Architecture Sinkhole rule.
- **Rationale:** Undocumented layer bypasses destroy change isolation, while unmonitored pass-through layers waste performance on pure CRUD apps.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Defines Closed vs. Open layers (Figure 10-3, p. 255), referencing the early-2000s Fast-Lane Reader bypass pattern and the Layers of Isolation concept (plus Business Delegate pattern in footnote 1, p. 267, enabling full UI-framework swaps) (pp. 255–256).
- Demonstrates isolating shared business utilities (date/string, audit, logging) from Presentation (Figure 10-4, p. 257) by introducing an Open Services layer beneath a Closed Business layer (Figure 10-5, p. 258).
- Defines the Architecture Sinkhole antipattern and prescribes the 80-20 rule (~20% sinkhole acceptable; ~80% sinkhole signals Layered Architecture is the wrong style, or opening all layers trades off change management) (pp. 258–259).

**What we infer:**
- Document every layer's Closed/Open flag both in your architecture diagram AND directly inside your ArchUnit/NetArchTest fitness function so the diagram and build rule can never drift apart.
- Measuring your endpoint handler ratio (endpoints with pure pass-through DTO mapping vs. endpoints executing real business rules) gives an exact empirical 80-20 Sinkhole score.

*The 5-layer Closed/Open access matrix and Sinkhole endpoint audit below are original created examples applying Figures 10-3..10-5 and the 80-20 rule.*

### Worked Example (Created): Governing an Open Services Layer & Auditing the 80-20 Sinkhole Ratio
- **Scenario:** UI developers keep importing `AuditLogger` and `TaxRoundingUtil` from the Business layer directly, while 25% of read endpoints simply pass customer lookups through all layers.
- **Implementation:** Extract shared utilities into an Open `Services` layer beneath Closed `Business`, document the Closed/Open matrix, and evaluate the 25% pass-through rate against the 80-20 rule.

```text
Layer Stack & Access Rules:
  1. Presentation [Closed] -> may ONLY call Business
  2. Business     [Closed] -> may call Services (Open) OR bypass straight to Persistence
  3. Services     [Open]   -> holds AuditLogger, TaxRoundingUtil (Presentation BLOCKED!)
  4. Persistence  [Closed] -> may ONLY call Database
  5. Database     [Closed]

Sinkhole Audit: 25% pass-through reads vs. 75% rich domain rules
  -> Close to 20% acceptable zone; keep Closed layers for isolation (do NOT switch styles).
```

- **Outcome:** Presentation is architecturally blocked from touching internal audit/rounding utilities, Business retains fast bypasses to Persistence without boilerplate hops, and the team avoids an unnecessary rewrite.

### How to Apply
1. Mark every layer explicitly as `Closed` or `Open` on your architecture diagram and in README docs.
2. Default main-path layers (`Presentation`, `Business`, `Persistence`, `Database`) to `Closed` to preserve Layers of Isolation.
3. When shared business utilities must be hidden from `Presentation`, place them in an `Open` `Services` layer immediately below `Business`.
4. Audit what percentage of requests pass straight through with zero business logic (Architecture Sinkhole) using the 80-20 benchmark.
5. If Sinkhole exceeds ~70–80%, either switch to a simpler CRUD/open-layer approach or re-evaluate whether Layered Architecture fits the domain.
- **Where to use:** Any 3- to 5-layer monolith where teams need both UI/persistence swappability and shared internal business helpers.
- **When NOT to use:** Do not force 5 Closed layers onto a read-heavy reporting/CRUD portal where 80%+ of calls are pure pass-through sinkholes.
- **Verification:** Can every developer tell at a glance which layers are Closed vs. Open—and do you know your approximate Architecture Sinkhole percentage?

### Trade-Offs & Common Mistakes
- **Closed layers (Layers of Isolation) vs. Open layers (Fast-Lane Reader / bypassing sinkholes)** Closed layers isolate changes and allow replacing entire layers cleanly (e.g., swapping a UI framework), but add pass-through overhead on simple reads (Sinkhole); open layers boost simple-read speed at the direct expense of tight cross-layer coupling and brittle change management.
- [Anti-pattern] Architecture Sinkhole (~80% of requests passing through every closed layer with zero business logic, wasting memory and CPU).
- [Anti-pattern] Failing to document which layers are Open vs. Closed, causing ad-hoc layer bypasses that destroy isolation.
- [Anti-pattern] Adding a Services layer for shared utilities and forgetting to mark it Open—forcing every Business-to-Persistence call through it unnecessarily.

### Links
- [enforced-by] **layered-architecture/sec-10-4-governance-teams-ratings**: Section 10.4's Example 10-1 (ArchUnit) translates these exact Closed vs. Open layer diagrams into automated CI tests.
- [related] **philosophy-design/ch07**: The Architecture Sinkhole antipattern is the architectural-scale twin of John Ousterhout's 'pass-through methods' red flag in A Philosophy of Software Design.

- **Search terms:** layers of isolation closed layer open layer fast-lane reader business delegate shared objects services layer architecture sinkhole antipattern 80-20 rule camadas de isolamento camada fechada camada aberta antipadrão sinkhole regra 80-20

---

## §10.3 · Data Topologies, Cloud Considerations & Common Risks (OOM & High MTTR) (pp. 259–260)

> **Plain idea:** Layered monoliths pair with a single monolithic relational database (bridged by the Persistence/ORM layer), offer limited cloud options (deploying whole layers with a warning about on-prem-to-cloud latency across layer-spanning workflows), and carry severe operational risks: zero fault tolerance (one small out-of-memory leak crashes the entire app) plus poor availability driven by high MTTR (monolith startups ranging from 2 minutes to 15+ minutes).

**Data Topologies (Section 10.3, p. 259):** Traditionally, Layered Architecture deploys as a single monolith paired with a **single monolithic relational database**. The `Persistence` layer specifically absorbs the impedance mismatch—mapping object-oriented class hierarchies to relational set-based tables.

**Cloud Considerations (Section 10.4, p. 259, 2nd Edition addition):** Because layered systems are monolithic and partitioned horizontally, cloud options are narrow—typically deploying one or more entire layers through a cloud provider. While technical partitioning maps cleanly onto separate cloud deployments per layer (e.g., Presentation on cloud edge, Business/Persistence on cloud VMs), architects must beware **hybrid on-premises-to-cloud network latency**: because typical business workflows traverse almost every layer, splitting layers across on-prem and cloud introduces painful round-trip latency on every hop.

**Common Risks (Section 10.5, p. 260, 2nd Edition addition):** Layered architectures provide **virtually no fault tolerance** (1★) due to monolithic packaging and lack of architectural modularity: if one minor feature triggers an **out-of-memory (OOM)** condition, the **entire application unit crashes**. Overall **availability** suffers in tandem because large layered monoliths exhibit a **high Mean Time to Recover (MTTR)**—cold startup times range from **2 minutes** for smaller monoliths up to **15 minutes or more** for large enterprise applications.

### Principle: Co-Locate Layers on the Same Network Zone & Mitigate Monolith OOM/MTTR Blast Radius
- **Rule:** Keep all layers of a layered monolith inside the same cloud region or datacenter (avoiding hybrid on-prem/cloud layer splits), and compensate for 1★ fault tolerance with redundant load-balanced replicas, health probes, and heap/memory limits.
- **Rationale:** Cross-environment layer hops multiply Fallacy #2 latency on every request, while a single-instance layered monolith turns any minor memory leak into a 2–15 minute total outage.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- States Layered architectures pair with a single monolithic relational database, with the Persistence layer mapping OO hierarchies to relational set-based databases (p. 259).
- Notes cloud options are limited to deploying layers via a cloud provider and warns about on-prem-to-cloud latency because workflows cross most layers (p. 259).
- Highlights zero fault tolerance (a single out-of-memory error crashes the entire app) and availability impact from high MTTR—monolith startup times ranging from 2 minutes (smaller apps) to 15+ minutes (large apps) (p. 260).

**What we infer:**
- Running at least 2–3 horizontally cloned instances behind a load balancer with rolling restarts mitigates the 2–15 minute MTTR during isolated single-node OOMs, though a deterministic poison-pill OOM request will still crash all replicas sequentially.
- Offloading heavy memory-spiking jobs (like huge PDF/Excel export generation) out of the main layered monolith process eliminates the #1 cause of whole-app OOM crashes.

*The OOM-and-hybrid-latency remediation checklist below is an original created example addressing Sections 10.4–10.5's exact failure modes.*

### Worked Example (Created): Fixing a 12-Minute MTTR Outage & Hybrid Cloud Latency Trap in a Layered ERP
- **Scenario:** A company moved only its Presentation + Business layers to AWS while leaving its Oracle Database on-premises (adding 45 ms × 14 queries = 630 ms per request), and an Excel export bug causes weekly OOM crashes with 12-minute restarts.
- **Implementation:** Co-locate the database in the same AWS VPC/region as the Business/Persistence tiers, run 3 load-balanced replicas, and extract the memory-hungry export worker.

```text
BEFORE:
  AWS [Presentation + Business + Persistence] ==45ms VPN==> On-Prem [Oracle DB]
  Single JVM instance -> Excel OOM kills entire ERP -> 12 min MTTR outage!

AFTER:
  AWS Region us-east-1 (sub-1ms VPC):
    Load Balancer -> 3x [Layered Monolith Replicas] -> [Managed RDS DB]
    Async Queue -> Isolated [Export Worker] (OOM cannot crash core ERP!)
```

- **Outcome:** Page latency drops by 600+ ms by eliminating cross-WAN layer hops, and export memory spikes no longer take down the entire company's ERP for 12 minutes.

### How to Apply
1. Audit whether any layer crosses a WAN/on-prem-to-cloud boundary; co-locate Business, Persistence, and Database in the same low-latency region.
2. Measure your monolith's cold startup time (MTTR) in production—if it exceeds 2 minutes, optimize boot time and run >=2 load-balanced replicas.
3. Profile memory-spiking endpoints (reports, file uploads) that could trigger whole-monolith OOMs and enforce strict streaming/memory caps.
4. Keep ORM / Persistence mappings lean so set-based DB queries don't trigger N+1 round-trips.
- **Where to use:** Cloud lift-and-shift planning for legacy layered apps and production reliability reviews of monolithic systems.
- **When NOT to use:** Do not expect horizontal container replication of a layered monolith to fix a shared single-database bottleneck or deterministic poison-pill OOM bug.
- **Verification:** Are all synchronous layers co-located in the same low-latency network zone, and is your measured MTTR + OOM blast radius acceptable to business SLAs?

### Trade-Offs & Common Mistakes
- **Single monolithic relational DB + single process vs. distributed fault-isolated services** The monolithic DB gives effortless ACID joins and low operational cost ($), but sacrifices fault tolerance (one OOM crashes everything) and limits availability via 2–15+ minute cold-start MTTR.
- [Anti-pattern] Splitting Presentation/Business into the cloud while leaving the monolithic Database on-premises across a high-latency link.
- [Anti-pattern] Running a single un-replicated layered monolith instance with a 15-minute startup time.
- [Anti-pattern] Letting unconstrained in-memory batch reports run inside the same heap as live customer web requests.

### Links
- [applies] **scope-of-architecture-characteristics/sec-7-4-scoping-and-the-cloud**: Section 10.4 applies Chapter 7's cloud-scoping lens directly to layered monoliths, highlighting cross-layer latency limits.
- [relates-to] **architecture-styles-foundations/sec-9-3-monolithic-vs-distributed-fallacies**: Splitting layered tiers across on-premises and cloud invokes Fallacy #2 (Latency is not zero) on every workflow hop.

- **Search terms:** layered data topologies relational database ORM cloud considerations on-premises latency common risks fault tolerance out of memory OOM MTTR startup time 2 minutes 15 minutes topologias de dados riscos comuns falta de memória

---

## §10.4 · ArchUnit Governance, Team Topologies, 2e Characteristic Ratings & When to Use/Avoid (pp. 260–267)

> **Plain idea:** Layered architecture enjoys first-class automated governance (ArchUnit Example 10-1 using `..package..` rules) and works across all four Team Topologies while small—until monolith weight hits Platform teams. In FSA 2e's star ratings (Figure 10-6), it shines in Overall Cost ($) and Simplicity (5★) with moderate Responsiveness (3★) and Testability (2★), but scores 1★ on Modularity, Maintainability, Deployability, Evolvability, Scalability, Elasticity, and Fault Tolerance—making it ideal for small apps, tight budgets/deadlines, and MVP feasibility (keeping reuse minimal and inheritance shallow for future migration), and poor for large growing systems.

**Governance (Section 10.6, pp. 260–261):** Because Layered Architecture is so ubiquitous, structural testing libraries were originally built with it in mind. **Example 10-1** reproduces the **ArchUnit** `layeredArchitecture()` fitness function (`..controller..`, `..service..`, `..persistence..`—where double dots `..` denote package ownership), automatically governing closed vs. open layer access in CI.

**Team Topologies Considerations (Section 10.7, pp. 261–262, 2nd Edition addition):** Unlike styles tied tightly to one org chart, a small layered monolith works with **all four Team Topologies**: *Stream-Aligned teams* own the single small flow end-to-end across layers; *Enabling teams* safely experiment inside one isolated layer (e.g., testing a new UI library in Presentation without disturbing other layers); *Complicated-Subsystem teams* hook cleanly into Persistence (e.g., operational analytics access); and *Platform teams* benefit from mature tooling—until the classic **monolith growth ceiling** hits (DB connections, memory, concurrency, performance), making platform operations steadily harder.

**2nd Edition Style Characteristic Ratings (Section 10.8, Figure 10-6, pp. 262–264):** Overall Cost = **`$`**; Structural: Partitioning = `Technical`, Number of Quanta = **`1`**, Simplicity = **`★★★★★` (5★)**, Modularity = **`★` (1★)**; Engineering: Maintainability = **`★` (1★)**, Testability = **`★★` (2★)** (2★ rather than 1★ because layers can be mocked/stubbed, though devs still resist full regression runs for a 3-line fix), Deployability = **`★` (1★)** (a 3-line fix forces redeploying the entire monolith bundled with dozens of risky changes), Evolvability = **`★` (1★)**; Operational: Responsiveness = **`★★★` (3★)** (achievable via caching/multithreading, capped by lack of inherent parallelism, closed layers, and Sinkhole), Scalability = **`★` (1★)**, Elasticity = **`★` (1★)**, Fault Tolerance = **`★` (1★)**. All engineering ratings start well on tiny apps and **degrade rapidly as codebase size grows**.

**When to Use / Avoid & Real-World Use Cases (Sections 10.8.1–10.9, pp. 264–267):** Use for small/simple apps, tight budget/time constraints, investor-funded **feasibility** MVPs, or while still exploring which complex style will eventually fit—**practical tip (p. 265):** *minimize code reuse and keep object inheritance hierarchies shallow* to preserve modularity for easier migration later! Avoid for large growing systems. Classic real-world layered exemplars: **Operating Systems** (Linux/Windows: *Hardware → Kernel → System-Call Interface → User*) and the **OSI / TCP-IP networking stack** (*Physical → Data Link → Network/IP → Transport/TCP → Application SMTP/FTP/HTTP*).

### Principle: Leverage Layered Architecture for Fast Low-Cost Feasibility—and Keep It Migratable
- **Rule:** Use Layered Architecture when cost ($), simplicity (5★), and delivery feasibility dominate; enforce layer boundaries with ArchUnit/NetArchTest, minimize cross-module code reuse, keep inheritance hierarchies shallow, and plan to migrate before monolith size erodes 1★ engineering traits.
- **Rationale:** Layered Architecture's strengths (cost & simplicity) evaporate as size grows; keeping shallow hierarchies and minimal shared reuse preserves an affordable exit ramp to Modular Monolith or distributed styles.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Reproduces ArchUnit Example 10-1 governing Controller/Service/Persistence layers with `..package..` ownership syntax (pp. 260–261).
- Evaluates all four Team Topologies (Stream-Aligned, Enabling, Complicated-Subsystem, Platform—noting platform strain as monoliths grow) (pp. 261–262).
- Publishes the exact 2nd Edition star ratings chart (Figure 10-6, p. 263): Overall cost $, Technical partitioning, 1 quantum, Simplicity 5★, Modularity 1★, Maintainability 1★, Testability 2★, Deployability 1★, Evolvability 1★, Responsiveness 3★, Scalability 1★, Elasticity 1★, Fault tolerance 1★ (pp. 262–264).
- Advises using Layered for small/simple apps, tight budget/time, and investor-driven feasibility MVPs while keeping code reuse minimal and inheritance shallow for future migration; cites OS (Linux/Windows) and OSI/TCP-IP stacks as classic layered examples (pp. 264–267).

**What we infer:**
- Comparing Figure 10-6 directly against Chapter 5's Top-3 Worksheet makes style selection objective: if ANY of your Top-3 driving characteristics is Scalability, Elasticity, Fault Tolerance, Deployability, or Modularity (all 1★ here), eliminate Layered Architecture immediately.
- The p. 265 advice to keep code reuse minimal and inheritance shallow specifically prevents deep base-class coupling (`BaseServiceImpl` / `AbstractManager`) that would make carving out a domain module later nearly impossible.

*The startup MVP exit-ramp checklist below is an original created example operationalizing Section 10.8.1's shallow-inheritance and ArchUnit governance guidance.*

### Worked Example (Created): Building a Seed-Stage Feasibility MVP in Layered Architecture Without Trapping Future Growth
- **Scenario:** A 4-engineer seed startup has 8 weeks to launch a working B2B compliance portal before Series A demo day—feasibility, low cost ($), and simplicity are Top-3 drivers.
- **Implementation:** Select Layered Architecture intentionally for Phase 1 feasibility, enforce layer rules via ArchUnit from day 1, and enforce shallow inheritance + low shared reuse as explicit migration insurance.

```text
Phase 1 ADR (Seed MVP — 8 weeks):
  - Chosen Style: 4-Layer Monolith (Cost $, Simplicity 5* matches Feasibility Top-3)
  - Governance: ArchUnit CI rule enforcing Closed Presentation/Business/Persistence
  - Migration Guardrails (p. 265):
      1. Max class inheritance depth <= 2 (no deep AbstractBaseEntity/BaseService trees)
      2. Avoid shared 'common-business-utils' dumping grounds; prefer small local copies
      3. Trigger to migrate to Modular Monolith / Service-Based:
         > 12 engineers OR deploy frequency blocked by > 25% rollback risk / > 5 min MTTR
```

- **Outcome:** The startup ships in 7 weeks, raises Series A, and smoothly refactors into a domain-partitioned Modular Monolith six months later without untangling deep inheritance hierarchies.

### How to Apply
1. Cross-check your Top-3 driving characteristics against Figure 10-6's 2e star ratings before committing to Layered Architecture.
2. If Cost ($), Simplicity (5★), and Feasibility win, wire ArchUnit (Java) or NetArchTest (.NET) into CI on day 1 (Example 10-1).
3. Enforce two migration-friendly coding rules: minimal cross-feature code reuse and shallow object inheritance trees (p. 265).
4. Define explicit growth triggers (team size, MTTR > 5 min, deploy batch risk) that signal when to evolve to a more modular style.
- **Where to use:** Seed MVPs, small internal tools, tight-deadline feasibility proofs, and educational baselines.
- **When NOT to use:** Large enterprise platforms, high-scale/high-elasticity consumer systems, multi-squad products requiring independent daily deploys, or mission-critical fault-tolerant services.
- **Verification:** Are zero of your Top-3 driving characteristics rated 1★ in Figure 10-6, and do you have an automated layer fitness function plus explicit migration triggers?

### Trade-Offs & Common Mistakes
- **Starting with Layered Architecture for immediate MVP feasibility vs. investing upfront in a Modular Monolith** Layered Architecture delivers the lowest initial cost ($) and highest immediate simplicity (5★), accelerating investor-driven launches—trading off a future rewrite or refactor if the product scales into a large multi-team platform.
- [Anti-pattern] Staying on a Layered Architecture after it grows past small/simple scale while wondering why 3-line changes take weeks to test and deploy.
- [Anti-pattern] Building deep 6-level inheritance hierarchies and heavy shared utility reuse inside a temporary layered MVP, locking out future migration.
- [Anti-pattern] Skipping ArchUnit/NetArchTest governance despite Layered Architecture having the strongest out-of-the-box fitness-function support of any style.

### Links
- [reuses] **measuring-and-governing-architecture-characteristics/sec-6-4-layer-governance-chaos-and-checklists**: Example 10-1 directly reuses Chapter 6's Example 6-4 ArchUnit layered-architecture fitness function to enforce Closed vs. Open layers.
- [applies] **architecture-styles-foundations/sec-9-4-team-topologies-and-sweet-spots**: Section 10.7 is the first Part II chapter applying Chapter 9's four Skelton & Pais Team Topologies to evaluate a concrete style.

- **Search terms:** archunit example 10-1 layered architecture team topologies star ratings figure 10-6 overall cost simplicity 5 stars responsiveness 3 stars testability 2 stars scalability elasticity fault tolerance 1 star feasibility shallow inheritance OS layers OSI TCP IP classificações arquitetura em camadas

---

## All 6 Inspected Figures (Original Redraws)

### Figure 10-1 (p. 252, PDF 252) — Standard Logical Layers Inside Layered Architecture
- **What it shows:** A monolith block stacked horizontally into the four standard logical layers: Presentation layer, Business layer, Persistence layer, and Database layer.
- **How to read:** Read top-to-bottom from user-facing Presentation through domain Business rules and Persistence mapping down to Database storage.
- **Key insight:** Layered architecture achieves clean technical separation of concerns by grouping components horizontally by technical role rather than business domain.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-10-1.svg

```text
  +-------------------------+
  |   Presentation layer    |
  |     Business layer      |
  |    Persistence layer    |
  |     Database layer      |
  +-------------------------+
```

### Figure 10-2 (p. 253, PDF 253) — Physical (Deployment) Topology Variants for Layered Architecture
- **What it shows:** Three physical deployment options: Variant 1 deploys Presentation+Business+Persistence together over an external Database; Variant 2 deploys Presentation separately, Business+Persistence together, and Database separately; Variant 3 bundles all four layers into one single deployable (embedded/in-memory DB for mobile/on-prem).
- **How to read:** Compare the outer container boundaries across columns: logical layers remain identical while physical packaging adapts to deployment constraints.
- **Key insight:** Even physically separating Presentation (Variant 2) keeps a Layered Architecture at 1 architecture quantum because all layers still converge on one monolithic database.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-10-2.svg

```text
  Variant 1: [Pres|Biz|Pers] -> [DB]
  Variant 2: [Pres] -> [Biz|Pers] -> [DB]
  Variant 3: [Pres|Biz|Pers|DB]  (All-in-one / mobile / on-prem)
```

### Figure 10-3 (p. 255, PDF 255) — Closed Layers Inside a Layered Architecture
- **What it shows:** A Request stepping strictly one layer at a time through four Closed layers (Presentation → Business → Persistence → Database) without skipping any tier.
- **How to read:** Notice each `Closed` badge on the right: every downward arrow stops at the immediately adjacent layer, preserving Layers of Isolation.
- **Key insight:** Closed layers ensure internal changes in one layer (or full layer replacement like swapping a UI framework) do not cascade into non-adjacent layers.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-10-3.svg

```text
  Request -> [ Presentation layer | Closed ]
                 v
             [ Business layer     | Closed ]
                 v
             [ Persistence layer  | Closed ]
                 v
             [ Database layer     | Closed ]
```

### Figure 10-4 (p. 257, PDF 257) — Shared Objects Inside the Business Layer (Governance Challenge)
- **What it shows:** Shared utility components (date/string/audit/logging) sitting at the bottom of the Closed Business layer, with a red dotted leak arrow showing Presentation component reaching them because Presentation already has access to Business.
- **How to read:** Trace the red curved arrow on the left: because both Business components and Shared components live in the same layer, restricting Presentation from the shared ones is hard to govern.
- **Key insight:** Architectural policies that contradict layer topology are fragile—restructure the layers so topology enforces the rule automatically.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-10-4.svg

```text
  [ Presentation component | Presentation layer (Closed) ]
     |  (red leak!)
     |  +--> [ Business components ]    [ Business layer (Closed) ]
     +-----> [ Shared components   ]
             [ Persistence layer (Closed) ]
             [ Database layer    (Closed) ]
```

### Figure 10-5 (p. 258, PDF 258) — Adding an Open Services Layer Below Closed Business
- **What it shows:** A five-layer stack inserting an Open Services layer holding Shared components between Closed Business and Closed Persistence—blocking Presentation (`✕`) while letting Business either call Services (solid arrow) or bypass Services directly to Persistence (dashed arrow).
- **How to read:** Read both sides: left red `✕` shows Closed Business blocking Presentation from reaching Services; right solid/dashed arrows show Open Services allowing Business optional access or bypass.
- **Key insight:** Combining Closed main-flow layers with an Open Services layer solves access control structurally without forcing unnecessary pass-through calls.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-10-5.svg

```text
  [ Presentation layer | Closed ] --X-- (blocked from Services)
  [ Business layer     | Closed ] --+--(solid)-> [ Services (Open) ]
                                    +--(dashed)->[ Persistence (Closed) ]
                                                 [ Database (Closed) ]
```

### Figure 10-6 (p. 263, PDF 263) — Layered Architecture Characteristic Ratings (2nd Edition)
- **What it shows:** The exact 2nd Edition FSA star ratings table: Overall cost ($), Technical partitioning, 1 quantum, Simplicity (5★), Modularity (1★), Maintainability (1★), Testability (2★), Deployability (1★), Evolvability (1★), Responsiveness (3★), Scalability (1★), Elasticity (1★), and Fault tolerance (1★).
- **How to read:** Scan the stars across Structural, Engineering, and Operational groups: strength concentrates exclusively in Cost ($) and Simplicity (5★), with decent Responsiveness (3★) and Testability (2★).
- **Key insight:** Layered Architecture's 2e scorecard makes its sweet spot unmistakable: low-cost, simple, fast-to-launch small apps—not scalable, fault-tolerant, or rapidly evolving large systems.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-10-6.svg

```text
  Cost: $ | Partition: Technical | Quanta: 1
  Simplicity: ***** (5) | Responsiveness: *** (3) | Testability: ** (2)
  Modularity / Maintainability / Deployability / Evolvability /
  Scalability / Elasticity / Fault tolerance: * (1)
```
