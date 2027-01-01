# FSA2 Chapter 26: Architectural Intersections

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 776–800 (PDF 776–800)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch26-architectural-intersections
- **Verification:** 10/10 (2027-01-01) · Ledger 24/24 extracted

> **Plain-language summary:** Selecting a 5-star architecture style is never enough—an architecture fails whenever it drifts out of alignment with the nine surrounding realities of its technical and business ecosystem: Implementation, Infrastructure, Data Topologies, Engineering Practices, Team Topologies, System Integration, Enterprise Standards, Business Environment, and Generative AI. Chapter 26 maps every intersection, showing how local optimizations (like an in-memory replicated cache causing OOM at 80k users, colocated Kubernetes pods ruining fault tolerance, or ignoring enterprise norms) quietly sabotage architectural goals.

## §26.1–26.3 · Intersections 1–3: Implementation, Infrastructure (DevOps) & Data Topologies (pp. 776–791)

> **Plain idea:** The second most common architect excuse—'that's an implementation detail'—causes massive production failures when source code, cloud infrastructure, or database topologies pull against your architecture style. Even locally smart choices break the system when misaligned: an in-memory replicated cache crashes VMs at 80,000 users; ungoverned namespaces turn code into spaghetti; colocating Kubernetes pods trades away fault tolerance; and forcing key-value or write-heavy workloads onto a mismatched database wipes out your architecture's 5-star superpowers.

**1. Architecture and Implementation** (**Figures 26-1..26-3**, pp. 778–784): After *'It depends'*, the second most common architect phrase—*'That's an implementation detail'*—is frequently why architectures miss their goals. Source code must align across three facets:
- **Operational Concerns (Figure 26-1, pp. 778–780)**: An architect picks Microservices for an order-entry system needing **thousands to 500,000 concurrent customers** (targeting scalability & elasticity). To eliminate slow sync calls from `Order Placement` to `Inventory Management`, devs add a **replicated in-memory cache** (**Apache Ignite** or **Hazelcast**: writable cache on Inventory holding `item_id`, `current_inv`, `max_inv`, `min_inv`; read-only replica in every Order Placement instance). At **~80,000 concurrent customers**, scaling service instances triggers **Out-Of-Memory (OOM)** crashes across VMs—two good teams optimizing conflicting goals (scale/elasticity vs. responsiveness/decoupling).
- **Structural Integrity (Figures 26-2 & 26-3, pp. 780–782)**: Source directory/namespace structures must mirror logical components (Ch. 8). Without governance, ad-hoc directories degenerate into tangled coupling (**Figure 26-2**). Enforce alignment (**Figure 26-3**: clean `Ticketing`, `Customer`, `Customer survey` domains) with automated tools: **ArchUnit** (Java), **ArchUnitNet / NetArchTest** (.NET), **PyTestArch** (Python), and **TSArch** (TypeScript/JavaScript).
- **Architectural Constraints (pp. 782–784)**: Rules like keeping all DB logic in the Persistence layer and forcing Presentation through closed Business layers isolate schema changes in a Layered architecture; if UI devs query the DB directly and backend devs mix DB logic into Business, every schema change ripples everywhere.

**2. Architecture and Infrastructure** (**Sidebar 1: Pets.com**, pp. 784–787): In the 1990s/2000s, outsourced Ops forced defensive, complex architectures (like Space-Based and Orchestration SOA); Microservices paired with Operations gave birth to **DevOps**. **Sidebar 1 (p. 785) — How Pets.com Gave Us Elastic Scale**: Founded ~1998 with a superstar sock-puppet mascot, Pets.com spent heavily on marketing and neglected infrastructure; a holiday rush crashed the site, lost transactions, delayed deliveries, and killed the company (selling off its mascot), proving *'too much success can kill a business'* and catalyzing cloud elastic scale. **Cloud misalignments still happen**: deploying across regions/availability zones can degrade replicated/distributed caches, while **colocating services/containers/Kubernetes Pods on the same VM** boosts performance at the expense of **scalability, fault tolerance, availability, and elasticity**.

**3. Architecture and Data Topologies** (**Figure 26-4**, pp. 787–791): Four alignment dimensions:
- **Database Topology (Figure 26-4, pp. 788–790)**: **Monolithic DB** (strong consistency/ACID, weak scale/fault tolerance), **Domain-Based Distributed DBs**, or **DB-per-Service** (essential for Microservices bounded contexts; Service-Based is more flexible).
- **Architecture Characteristics (p. 790)**: Match architectural superpowers (4–5 stars) with database superpowers across the **six DB types** rated in *Software Architecture: The Hard Parts* (**relational, key-value, document, columnar, graph, NewSQL/NoSQL**) — e.g., scalability & elasticity align strongly with **key-value** and **columnar** DBs.
- **Data Structure (pp. 790–791)**: Match relational hierarchies -> relational DB; JSON events/payloads -> document DB; key-value -> key-value DB; leverage **polyglot databases** wherever appropriate.
- **Read/Write Priority (p. 791)**: Heavy writes / infrequent reads -> **columnar**; heavy reads -> **key-value, document, or graph**; balanced read & write -> **relational or NewSQL**.

### Principle: Never Dismiss Code, Cloud Topology, or Database Type as Mere 'Implementation Details'
- **Rule:** Verify operational alignment (memory/scale under peak load), enforce logical-to-code integrity via automated architecture tests (ArchUnit/NetArchTest/PyTestArch/TSArch), co-design VM/AZ/Kubernetes placement with DevOps, and align DB topology, DB engine type, data structure, and read/write profile with your architecture style.
- **Rationale:** Every 5-star architectural rating collapses instantly if in-process memory, VM colocation, or a mismatched database engine violates its underlying assumptions.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Presents the Order Placement / Inventory Management Apache Ignite/Hazelcast replicated-cache OOM crash at ~80,000 of 500,000 target concurrent users (Figure 26-1, pp. 778–780).
- Contrasts ungoverned vs. governed logical architectures (Figures 26-2 & 26-3, pp. 780–782) naming ArchUnit, ArchUnitNet, NetArchTest, PyTestArch, and TSArch, plus Layered closed-layer DB constraints (pp. 782–784).
- Tells the ~1998 Pets.com sock-puppet elastic-scale story (Sidebar 1, p. 785), warns on multi-region/AZ cache latency and colocated Kubernetes Pods (p. 787), and maps DB topology (Figure 26-4), 6 DB types, polyglot persistence, and read/write priority (pp. 787–791).

**What we infer:**
- The 80,000-user OOM incident in Figure 26-1 is the exact runtime counterpart to Chapter 21's Catalog cache warning—showing how failing to collaborate on operational assumptions turns a responsiveness win into a catastrophic scalability cliff.

*The polyglot read/write alignment matrix below synthesizes Section 26.3's exact four database alignment rules.*

### Worked Example (Created): Aligning Database Engine & Topology to Workload Profile (Section 26.3)
- **Scenario:** A microservices platform serves three distinct workloads: high-write IoT telemetry ingestion, high-read product catalog lookups, and balanced ACID financial ledger updates.
- **Implementation:** Apply DB-per-Service (Fig. 26-4) + polyglot persistence matched to Section 26.3.4's read/write rules.

```text
Telemetry Ingestion (Write-heavy + Scale/Elasticity) -> Columnar DB (e.g., Cassandra)
Product Catalog     (Read-heavy  + JSON/KV shape)    -> Key-Value or Document DB
Financial Ledger    (Balanced R/W + Relational)      -> Relational or NewSQL DB
K8s Anti-Affinity   (Infra alignment, p. 787)        -> Spread pods across distinct VMs/nodes!
```

- **Outcome:** Each service's database engine and Kubernetes placement amplify—rather than cancel—its microservices scalability and fault-tolerance ratings.

### How to Apply
1. Review caching, memory, and sync-call implementation decisions with developers against peak concurrency targets (e.g., 500k users).
2. Wire automated structural governance tests (ArchUnit, ArchUnitNet/NetArchTest, PyTestArch, or TSArch) into CI to preserve logical component boundaries.
3. Co-design cloud AZ placement, VM sizing, and Kubernetes pod anti-affinity rules with DevOps/SRE.
4. Match physical DB topology (Fig. 26-4), DB type (polyglot), data shape, and read/write ratio to each service's critical characteristics.
- **Where to use:** Architecture kickoffs, infrastructure readiness reviews, database selection ADRs, and CI governance setup.
- **When NOT to use:** Never colocate high-availability pods on one VM for raw latency gains without accepting the severe fault-tolerance and elasticity loss.
- **Verification:** Are automated structural tests passing in CI, are Kubernetes pods spread across failure domains, and does every database engine match its service's read/write profile?

### Trade-Offs & Common Mistakes
- **Colocating services/Kubernetes Pods on one VM vs. distributing across VMs/AZs (p. 787)** Colocation sharply boosts interservice performance, at the direct expense of scalability, fault tolerance, availability, and elasticity.
- [Anti-pattern] Saying 'that's an implementation detail' and missing an in-memory cache that OOMs under target scale.
- [Anti-pattern] Allowing ungoverned directory/namespace sprawl (Fig. 26-2) without ArchUnit/NetArchTest/PyTestArch/TSArch.
- [Anti-pattern] Forcing every workload into one relational DB regardless of JSON/key-value shape or extreme write/read skew.

### Links
- [connects] **space-based-architecture/sec-16-2-caching-data-collisions-and-cloud-vs-onprem**: Section 26.1.1's replicated-cache OOM failure and Section 26.2's multi-region warning connect directly to Chapter 16's in-memory data-grid mechanics.

- **Search terms:** architectural intersections implementation detail Apache Ignite Hazelcast OOM 80000 500000 structural integrity ArchUnit ArchUnitNet NetArchTest PyTestArch TSArch constraints Pets.com 1998 sock puppet elastic scale DevOps Kubernetes Pods colocation database topology monolith domain DB-per-service polyglot columnar key-value document graph NewSQL intersecções arquiteturais

---

## §26.4–26.10 · Intersections 4–9: Engineering Practices, Teams, Integration, Enterprise, Business & Generative AI (pp. 791–800)

> **Plain idea:** Six broader organizational intersections make or break any system: align engineering practices (XP, CI/CD, TDD, fitness functions) with your style (never run Microservices on manual Waterfall); match team partitioning (domain vs. technical) to architecture partitioning; safeguard architectural quanta across system integrations; honor enterprise standards so your solution isn't rejected as a rogue one-off; align with business direction (domain-to-architecture isomorphism) while preparing for 'unknown unknowns' via evolutionary architecture and Barry O'Reilly's Residuality Theory; and embed GenAI behind swappable abstractions with guardrails and evals (e.g., Langfuse) while treating AI assistants (e.g., Thoughtworks Haiven) as fast aids rather than wise decision makers.

**4. Architecture & Engineering Practices** (pp. 791–794): Distinguish **processes** (how teams organize/meet: Waterfall, Scrum, Lean, Crystal) from process-agnostic **engineering practices** (**XP, CI, CD, TDD**). Estimation is software's Achilles' heel because software development is exploratory (unlike **civil engineering**, where structural changes and costs can be predicted far more accurately, p. 792). Agile shines during architectural migration via tight feedback loops, the **Strangler Pattern**, and **feature toggles**; trying to run Microservices on manual Waterfall/operations invites failure. Citing Neal Ford's ***Building Evolutionary Architectures***, continuous **fitness functions** (metrics, unit tests, monitors, chaos engineering) detect misalignment across composite **agility** (**maintainability + testability + deployability**).

**5. Architecture & Team Topologies** (pp. 794–795): Align partitioning type—**domain-partitioned cross-functional teams** (end-to-end UI-to-DB ownership for a customer domain) vs. **technically partitioned teams** (UI, backend, shared services, DB teams fitting Layered; or business-function + data-sync teams fitting Space-Based).

**6. Architecture & System Integration** (p. 795): Systems rarely live in isolation. Ignoring integration creates static/dynamic coupling that kills scale, responsiveness, and agility—explicitly verify target availability/scale, communication protocols, inter-system contracts, compatible characteristics, and preservation of each system's **architectural quantum**.

**7. Architecture & The Enterprise** (p. 796): Enterprise = the entire collection of systems/products in a company or division (security policies, platforms, tech, documentation & diagramming standards). Ignoring enterprise standards routinely causes technically solid architectures to be rejected as rogue 'one-off' solutions and discarded.

**8. Architecture & Business Environment** (pp. 796–798): Called **domain-to-architecture isomorphism**—severe cost-cutting does NOT fit expensive Microservices/Space-Based; aggressive M&A expansion does NOT fit rigid monoliths. Citing **Donald Rumsfeld** (*known knowns, known unknowns, unknown unknowns*), **unknown unknowns** kill Big Design Up Front (Mark Richards: ***"All architectures become iterative because of unknown unknowns; Agile just recognizes this and does it sooner."***). Highlights **Barry O'Reilly**'s ***Residuality Theory*** (*Residues: Time, Change, and Uncertainty in Software Architecture*, Leanpub, 2024): treating business changes as **stressors** and architectural adaptations as **residues** eventually reaches a complexity-theory critical state capable of absorbing unforeseen unknown unknowns.

**9. Architecture & Generative AI** (pp. 798–800, 2nd-edition section):
- **Embedding GenAI into Architecture (26.9.1)**: Rely on **abstraction and modularity** so LLMs can be swapped rapidly, paired with **guardrails (rails)** and **evaluations (evals)** across models. Example: a job-search firm using an LLM to anonymize resumes (removing demographic bias without stripping core skills) needs sample gathering, metrics, and multi-LLM comparison using observability tools like **Langfuse**.
- **GenAI as Architect Assistant (26.9.2)**: LLMs excel at deterministic coding tasks (e.g., Copilot generating a unique 4-digit C# PIN without repeated digits), but asking an LLM open-ended architecture trade-off questions (Microservices vs. Space-Based; Orchestration vs. Choreography) rarely succeeds in early 2025—LLMs have knowledge, lack wisdom, and teaching them all 8 other intersections takes longer than solving the problem yourself. Promising niche tools emerging: **Thoughtworks Haiven** (interprets architecture diagrams directly without XML export to answer bottleneck questions) and translating **PlantUML / pseudolanguage** architecture specs into executable **ArchUnit** governance code.

### Principle: Treat Architecture as a Holistic 9-Intersection Alignment System
- **Rule:** Explicitly validate alignment across Engineering Practices, Team Partitioning, System Integrations, Enterprise Standards, Business Environment (including unknown unknowns/evolution), and Modular/Observable GenAI boundaries before finalizing any architecture.
- **Rationale:** An architecture only succeeds when organizational structure, engineering automation, enterprise governance, and business trajectory reinforce—rather than resist—its structural style.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Separates processes (Waterfall/Scrum/Lean/Crystal) from engineering practices (XP/CI/CD/TDD), cites Strangler Pattern, feature toggles, and Neal Ford's Building Evolutionary Architectures fitness functions for composite agility (pp. 791–794).
- Aligns domain vs. technical Team Topologies (pp. 794–795), System Integration quantum preservation (p. 795), Enterprise standards compliance (p. 796), and Business Environment domain-to-architecture isomorphism + Donald Rumsfeld unknown unknowns + Mark Richards quote + Barry O'Reilly Residuality Theory (Residues, Leanpub 2024, pp. 796–798).
- Covers Generative AI embedding (abstraction/modularity, rails, evals, resume anonymization, Langfuse) and architect assistants (C# 4-digit PIN vs. trade-offs, Thoughtworks Haiven, PlantUML -> ArchUnit, pp. 798–800).

**What we infer:**
- Chapter 26 explains *why* Section 21.3.7 and 26.9.2 converge on the same LLM ceiling: architectural decisions sit at the center of nine intertwined organizational contexts that rarely fit inside a single prompt.

*The 9-intersection pre-launch audit checklist below is an original created example consolidating all nine book sections into a single review gate.*

### Worked Example (Created): 9-Intersection Alignment Review for an AI-Assisted Resume Screening Platform
- **Scenario:** Applying Section 26.9.1's resume-anonymization use case across all nine architectural intersections before greenlighting production.
- **Implementation:** Audit each intersection explicitly so no hidden misalignment undermines delivery.

```text
1. Implementation:    TSArch/ArchUnit locks Anonymizer port behind modular interface
2. Infrastructure:    Auto-scaling K8s pods across AZs (anti-affinity) for bursty hiring seasons
3. Data Topology:     Document DB for JSON resumes + Relational DB for audit/candidate status
4. Eng Practices:     CI/CD + automated evals + feature toggles for gradual LLM rollout
5. Team Topology:     Cross-functional domain team owning Candidate Intake end-to-end
6. Integration:       Async queue decouples ATS webhook from LLM latency (preserves quantum)
7. Enterprise:        Complies with corporate PII encryption & data-retention standards
8. Business Env:      Domain-to-arch isomorphism -> modular monolith first (tight startup budget)
9. Generative AI:     Swappable LLM adapter + PII guardrails + Langfuse evals comparing models
```

- **Outcome:** All nine intersections reinforce each other, making model swaps safe and compliance auditable.

### How to Apply
1. Pair every distributed architecture style with matching engineering automation (CI/CD, automated tests, feature toggles, fitness functions).
2. Check Team Topologies (domain vs. technical partitioning) and cross-system integrations for quantum leaks.
3. Review Enterprise security/platform/doc standards early and verify Business Environment isomorphism (budget vs. growth/M&A).
4. Wrap every embedded LLM behind a swappable modular abstraction with guardrails and continuous eval observability (e.g., Langfuse), and treat GenAI architect tools (Haiven, PlantUML->ArchUnit) as assistive accelerators.
- **Where to use:** Architecture inception, enterprise review boards, M&A/cost-pivot reassessments, and GenAI system architecture.
- **When NOT to use:** Never design an architecture in a vacuum ignoring DevOps, DB topology, enterprise policies, or team structure—and never outsource holistic 9-intersection decisions to a standalone LLM prompt.
- **Verification:** Have all nine intersections been explicitly checked and documented alongside your ADRs?

### Trade-Offs & Common Mistakes
- **Abstracting LLM providers behind a modular adapter + Langfuse evals (pp. 798–799)** Adds a small abstraction and evaluation-pipeline investment upfront, in exchange for rapid model swappability, bias/accuracy measurement, and vendor lock-in protection.
- [Anti-pattern] Building Microservices with manual Waterfall processes and zero automated testing/provisioning.
- [Anti-pattern] Ignoring enterprise standards until launch and getting shut down as an unsanctioned 'one-off'.
- [Anti-pattern] Big Design Up Front attempting to predict 'unknown unknowns' instead of evolutionary/residual adaptation.

### Links
- [extends] **architecture-decisions/sec-21-3-storing-applying-adrs-and-genai-llms**: Section 26.9 extends Chapter 21's LLM analysis from decision support to embedding GenAI in production systems with abstraction, rails, evals, and Langfuse.

- **Search terms:** engineering practices XP CI CD TDD Strangler Pattern feature toggles Building Evolutionary Architectures fitness functions agility team topologies domain technical partitioning system integration enterprise standards business environment domain to architecture isomorphism Donald Rumsfeld unknown unknowns Barry O'Reilly Residuality Theory Residues 2024 Generative AI abstraction modularity guardrails evals resume anonymization Langfuse Thoughtworks Haiven PlantUML ArchUnit teoria da residualidade

---

## All 4 Inspected Figures (Original Redraws)

### Figure 26-1 (p. 780, PDF 780) — Replicated In-Memory Cache Causing OOM Conditions When Scaling
- **What it shows:** Inventory Management (writable in-memory cache with item_id, current_inv, max_inv, min_inv) replicating asynchronously via Ignite/Hazelcast to read-only caches inside Order Placement instances—causing OOM crashes at ~80,000 concurrent users.
- **How to read:** Compare the local decoupling/responsiveness benefit with the bottom warning explaining why scaling instances explodes VM memory.
- **Key insight:** Even smart local implementation decisions break production when they optimize for a different characteristic than the architecture.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-26-1.svg

```text
[Order Placement (RO replica)] <---Ignite/Hazelcast--- [Inventory Mgmt (writable cache: item_id, current_inv, max_inv, min_inv)] => OOM @ 80k users
```

### Figure 26-2 (p. 781, PDF 781) — Internal Logical Architecture Lacking Governance and Alignment
- **What it shows:** Ungoverned Subscriber, Ticket (Workflow), Completion, and standalone Ticket state namespaces tangled with ad-hoc cross-boundary dependencies.
- **How to read:** Trace the criss-crossing red and amber arrows crossing boundaries haphazardly.
- **Key insight:** Without automated architectural governance, directory structures inevitably drift into unmaintainable spaghetti.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-26-2.svg

```text
[Subscriber] <-> [Ticket/Workflow] <-> [Completion] <-> [Ticket state] (tangled ungoverned arrows)
```

### Figure 26-3 (p. 782, PDF 782) — Internal Logical Architecture Based on Proper Governance and Alignment
- **What it shows:** Three clean governed domains—Ticketing (creation, assignment, notification, expert status, completion, routing), Customer (registration, profile), and Customer survey (send, receive, templates)—linked by a single clean cross-domain dependency.
- **How to read:** Contrast directly with Figure 26-2: every namespace matches a logical domain and automated tests (ArchUnit/NetArchTest/PyTestArch/TSArch) keep it that way.
- **Key insight:** Automated governance plus architect-dev collaboration keeps code maintainable, testable, deployable, and evolvable.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-26-3.svg

```text
[Ticketing (6 cohesive components)] --1 clean arrow--> [Customer survey (3 components)]   |   [Customer (2 components)]
```

### Figure 26-4 (p. 790, PDF 790) — Common Types of Database Topologies
- **What it shows:** Three physical database topologies stacked top-to-bottom under a UI and four component groups: (1) Monolithic DB, (2) Domain-Based Distributed DBs, and (3) Database-per-Service.
- **How to read:** Compare data coupling top-to-bottom: moving downward increases bounded-context isolation and scalability while raising distributed consistency complexity.
- **Key insight:** Database topology must align with your architecture style (e.g., DB-per-Service for Microservices; flexible for Service-Based).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-26-4.svg

```text
1. 4 Components -> (1 Monolith DB)
2. 1 Comp -> (Domain DB 1) & 3 Comps -> (Domain DB 2)
3. Comp 1..4 -> (DB 1)..(DB 4)
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] Thoughtworks Radar Vol. 33 (Nov 2025) & MCP Specification: Standardized Tool/Context Protocols & Fitness Gates Against AI Architectural Drift (2025-11-05)
- **Primary source:** https://www.thoughtworks.com/radar (Thoughtworks Technology Advisory Board & Model Context Protocol Maintainers · Thoughtworks Technology Radar Vol. 33 (Nov 2025) & Official MCP GitHub Repository)
- **What changed:** By late 2025, Thoughtworks Technology Radar Volume 33 documented an architectural shift away from ad-hoc prompting ('vibe coding') toward Context Engineering, Specification-Driven Development, and standardized agent integration via the Model Context Protocol (MCP). Simultaneously, Volume 33 warned against rising 'comprehension debt', code duplication, and structural drift caused by unsupervised coding agents—reinforcing automated CI fitness functions and explicit module specs as mandatory architectural guardrails.
- **Relation to Ch. 5:** Updates Section 26.9's early-2025 GenAI snapshot (which noted Haiven and PlantUML->ArchUnit as early prototypes) with standardized MCP tool/context boundaries while strongly confirming Richards & Ford's warning that LLMs require human-owned architectural specs and automated governance.
- **Engineering takeaway:** Expose internal data and architecture tools to AI assistants through well-bounded MCP servers paired with explicit specification files and CI structural tests so coding agents accelerate delivery without eroding module boundaries.

### [UPDATES] OpenTelemetry GenAI Semantic Conventions (2025): Standardizing Model, Token, Latency & Agent Traces Alongside Langfuse (2025-08-15)
- **Primary source:** https://github.com/open-telemetry/semantic-conventions/tree/main/docs/gen-ai (OpenTelemetry GenAI Special Interest Group (CNCF) · OpenTelemetry Semantic Conventions — docs/gen-ai)
- **What changed:** Throughout 2025, the OpenTelemetry GenAI SIG expanded vendor-neutral semantic conventions covering LLM request/response spans, token usage, model identifiers, tool/agent invocations, and evaluation attributes—allowing teams to instrument embedded GenAI subsystems once and export telemetry cleanly to Langfuse, Jaeger, Datadog, or Grafana without proprietary SDK lock-in.
- **Relation to Ch. 5:** Directly updates Section 26.9.1's modular LLM abstraction and Langfuse observability guidance: combining a swappable LLM adapter with OpenTelemetry GenAI spans keeps both model providers AND observability backends cleanly decoupled.
- **Engineering takeaway:** Emit OpenTelemetry GenAI semantic spans from your modular LLM adapter layer so switching between frontier/open models or between Langfuse and enterprise APM tools requires zero application-code rewrites.
