# FSA2 Chapter 7: Scope of Architecture Characteristics

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 163–181 (PDF 163–181)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch07-scope-of-architecture-characteristics
- **Ledger Coverage:** 13 extracted, 2 merged, 0 skipped (15/15 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Legacy frameworks wrongly assumed a single system-wide set of architecture characteristics, whereas modern distributed architectures exhibit different '-ilities' per independent boundary. Richards and Ford introduce the architecture quantum—an independently deployable, highly functionally cohesive artifact with low external static coupling and synchronous communication sensitivity—showing how characteristic scope drives style selection (monolith vs. distributed), quantum boundaries, persistence topology, and communication style (demonstrated end-to-end with the 3-quantum Go Green kata and cloud hosting trade-offs).

## §7.1 · Architecture Quanta, Granularity, DDD Bounded Contexts & Four Types of Coupling (pp. 163–170)

> **Plain idea:** Code-level metrics miss external dependencies like shared databases that cap a system's real performance or elasticity. An architecture quantum is the smallest independently deployable unit (including its database and dependencies) that bounds one consistent set of architecture characteristics—guided by DDD Bounded Contexts and four coupling types: semantic, implementation, static (wiring), and dynamic (runtime calls).

Outdated architecture frameworks made a fatal assumption: one uniform set of architecture characteristics across the whole system (p. 163). While code-level structural metrics (Chapter 6) inspect source packages, they cannot see external dependencies such as databases that directly govern operational characteristics like performance or elasticity. While writing *Building Evolutionary Architectures*, Richards and Ford created the **architecture quantum** (plural **quanta**, Latin-derived like *datum/data*—noting the *Chicago Manual of Style*, 18th ed., 2024, p. 336 treats *data* as a mass noun; sidebar p. 164). Literally derived from Latin meaning *'how great'* or *'how much'*, in general and physics usage it denotes a **'small, unbreakable thing'**—or informally, *'the smallest part of the system that works independently.'*

Formally, an **architecture quantum** scopes a set of architecture characteristics and exhibits four defining attributes (pp. 165–169): (1) **Independently deployable**—includes *every* component required to run on its own, including its database (so nearly all legacy systems sharing one database have a quantum of **1**, whereas microservices with database-per-service yield multiple quanta); (2) **High functional cohesion**—measures how unified the code inside a component is in its purpose: for example, a **`Customer` component** whose properties and methods all pertain to a Customer entity exhibits high cohesion, whereas a **`Utility` component** holding a random collection of miscellaneous methods does not (p. 166). In distributed architectures, each service typically corresponds to one purposeful workflow or **DDD Bounded Context** (sidebar p. 167, citing Eric Evans' *Domain-Driven Design*, 2003): a bounded context defines a domain area where **everything related to that part of the domain is visible internally, yet opaque to other bounded contexts**. Pre-DDD attempts at holistic enterprise-wide reuse of shared artifacts caused three major problems—**tight coupling**, **harder coordination**, and **increased complexity**—so rather than sharing one brittle enterprise-wide `Customer` class, each bounded context defines its own localized `Customer` class and reconciles differences at communication boundaries; (3) **Low external static implementation coupling**; and (4) **Synchronous communication** awareness with other quanta.

To make coupling precise, Section 7.1 separates **four distinct coupling lenses** (pp. 167–170): **Semantic coupling** is the natural coupling of the business problem itself (orders inherently relate to inventory, catalogs, carts, customers—no magic architecture pattern removes domain changes); **Implementation coupling** reflects design choices (single vs. partitioned DB, monolith vs. distributed); **Static coupling** is the structural 'wiring' that binds operational scope—*two things are coupled if changing one can break the other*. For instance, if two microservices—**`Catalog`** and **`Shipping`**—need to share address information and both take a dependency on a shared address component, they belong to the **same architecture quantum** (just as multiple services sharing a relational database form one quantum, p. 168); and **Dynamic coupling** captures runtime forces when quanta communicate. The section concludes with a golden rule (**Tip**, p. 170): *Higher coupling is permissible for narrower scopes; the broader the scope, the looser the coupling should be*—otherwise a small rename like `State` → `StateCode` silently breaks distant callers, creating a brittle architecture.

### Principle: Measure Scope at the Quantum Boundary, Not Just the Codebase
- **Rule:** Include databases and shared infrastructure when counting architecture quanta, keep tight coupling strictly inside narrow cohesive scopes (bounded contexts), and enforce loose static coupling across wider scopes.
- **Rationale:** Independent code repositories sharing one database or shared library still share failure modes, scaling limits, and breaking schema changes—forming a single operational quantum despite looking distributed.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Explains why code-level structural metrics fail to reflect architectural scope (missing external dependencies like databases) and introduces the architecture quantum from Building Evolutionary Architectures (pp. 163–164).
- Includes two sidebars: Latin plurals (quantum/quanta literally 'how great / how much' and 'small, unbreakable thing'; datum/data citing Chicago Manual of Style 18th ed., 2024, p. 336) and DDD Bounded Context (Eric Evans, 2003: everything in a domain area is visible internally yet opaque to other bounded contexts, avoiding pre-DDD holistic-reuse problems of tight coupling, harder coordination, and increased complexity) (pp. 164, 167).
- Defines the four traits of an architecture quantum (independently deployable including DB, high functional cohesion illustrated by a cohesive `Customer` component vs. a miscellaneous `Utility` component on p. 166, low external static implementation coupling, synchronous communication) and distinguishes semantic, implementation, static (citing `Catalog` and `Shipping` microservices sharing an address component on p. 168), and dynamic coupling (pp. 165–169).
- States the scope-coupling Tip: higher coupling is permissible for narrower scopes; the broader the scope, the looser the coupling must be—illustrating brittleness via renaming State to StateCode (pp. 169–170).

**What we infer:**
- Counting real quanta in an existing system is a quick architectural diagnostic: if a 'microservices' platform of 30 services all read/write one central PostgreSQL cluster, its true quantum count is 1 (a distributed monolith).
- Distinguishing semantic coupling from implementation coupling prevents futile over-engineering—you cannot decouple away a genuine business rule linking Order totals to Item prices, only choose how cleanly it travels.

*The quantum-counting audit table for an e-commerce platform below is an original created example illustrating static coupling via a shared database vs. true bounded-context quanta.*

### Worked Example (Created): Auditing Quantum Count: Why 6 'Microservices' Sharing 1 Database Equal 1 Quantum
- **Scenario:** A startup deploys 6 Docker containers (`Catalog`, `Cart`, `Checkout`, `Shipping`, `Reviews`, `Billing`) all connected to one shared RDS Postgres instance and importing a shared `common-models` JAR.
- **Implementation:** Trace static coupling points (shared DB + shared model library) to reveal true quantum boundaries and decide where splitting actually pays off.

```text
Current State (Static Coupling Audit):
  - 6 services -> 1 shared RDS Postgres + 1 shared `common-models` library
  - Changing `Customer.state` -> `stateCode` or locking `orders` table impacts ALL 6 services
  - True Architecture Quantum Count = 1 (operational ceiling = single RDS)

Target After Bounded-Context Split (2 Real Quanta):
  - Quantum 1 (Storefront: Catalog + Reviews) -> Read-optimized DB (high scalability/availability)
  - Quantum 2 (Transactions: Cart + Checkout + Billing + Shipping) -> ACID Postgres (strong consistency)
  - Each quantum defines its own local Customer projection; zero shared domain JAR.
```

- **Outcome:** Catalog traffic spikes no longer starve checkout database connections, and storefront teams deploy independently without coordinating schema locks with billing.

### How to Apply
1. Draw every deployable unit together with its databases, caches, shared libraries, and message brokers.
2. Group any services sharing a database schema or tightly coupled shared runtime artifact into a single static quantum.
3. Verify functional cohesion inside each quantum against DDD Bounded Contexts (avoiding generic `Utility` or enterprise-wide god entities).
4. Separate semantic coupling (inevitable business relationships) from implementation coupling (modifiable wiring).
5. Apply looser contracts (versioned APIs, opaque boundaries) as scope widens across quanta.
- **Where to use:** During greenfield architecture scoping, monolith decomposition planning, and diagnosing why a 'distributed' system still suffers coordinated big-bang releases.
- **When NOT to use:** Do not split a single-quantum system into multiple quanta purely for fashion when the entire domain genuinely shares one uniform set of architecture characteristics.
- **Verification:** Can you deploy, scale, and upgrade the database schema of Quantum A without breaking or redeploying Quantum B?

### Trade-Offs & Common Mistakes
- **Single enterprise-wide shared `Customer` entity vs. localized DDD Bounded Context models** A single shared entity minimizes short-term duplication but creates tight static coupling and brittle cross-team coordination; bounded contexts duplicate small entity projections to gain independent evolution, requiring reconciliation at boundary contracts.
- [Anti-pattern] Shared-database 'microservices': paying distributed network latency while remaining a single architecture quantum.
- [Anti-pattern] Enterprise-wide canonical domain libraries that turn minor field renames (`State` → `StateCode`) into organization-wide breakages.
- [Anti-pattern] Confusing low-level code modularity with operational quantum boundaries while ignoring the database.

### Links
- [extends] **arch-hard-parts/ch02**: Software Architecture: The Hard Parts builds its entire distributed trade-off analysis directly on static vs. dynamic quantum coupling introduced here.
- [builds-on] **modularity/sec-3-2-cohesion-coupling-connascence**: Chapter 3 defines code-level cohesion and coupling; Chapter 7 elevates those concepts to operational deployment units including databases.

- **Search terms:** architecture quantum quanta granularity bounded context domain driven design eric evans semantic coupling implementation coupling static coupling dynamic coupling shared database quantum of one brittle state statecode quantum arquitetural contexto delimitado acoplamento estático acoplamento dinâmico

---

## §7.2 · Synchronous vs. Asynchronous Communication & The 4-Step Style Decision Tree (pp. 170–175)

> **Plain idea:** Synchronous calls between two services force their operational characteristics together—if a fast Auction service calls a 500 ms Payment service synchronously, burst load crashes the workflow, whereas an asynchronous queue buffers bursts. Combine this with a 4-step decision tree: (1) 1 characteristic set → Monolith, >1 → Distributed; (2) Choose quanta; (3) Determine persistence; (4) Pick sync vs. async inter-quantum communication.

Section 7.2 isolates why **synchronous communication** is explicitly part of the architecture quantum definition (pp. 170–171). Consider a microservices system with a high-scale `Auction` service calling a `Payment` service synchronously when auctions close—where `Payment` processes only one request every **500 ms**. The first request succeeds, but when many auctions end simultaneously, calls back up and fail because the two services have mismatched operational characteristics (`Auction` is far more scalable than `Payment`). Replacing the synchronous call with an **asynchronous message queue** introduces a buffer that absorbs bursty spikes until `Payment` catches up (a sustained continuous overload still overflows the queue eventually, but burst mismatches are decoupled). In distributed architectures, synchronous communication is **unforgiving** whenever connected parts require different operational traits—and can effectively **alter or merge static quantum boundaries** (p. 175).

Section 7.3 and 7.3.1 turn characteristic scope into a structured **4-step architecture style decision tree** (**Figures 7-1 through 7-4**, pp. 171–175): **Step 1 (Figure 7-2, p. 173):** Analyze architecture characteristics and domain constraints—if **one set** of characteristics satisfies the entire system, select a **monolithic architecture** (eliminating many downstream complexities); if **more than one set** (or domain constraints) is needed, select a **distributed architecture**. **Step 2 (Figure 7-3, p. 174, distributed only):** Partition services into appropriate **quantum boundaries** (granularity guidelines explored deeper in Chapter 18). **Step 3 (Figure 7-4, p. 175):** Determine **persistence**—monoliths typically use a single database deployed in lockstep (completing the monolith decision path), while distributed architectures choose either a shared database (common in event-driven systems) or database-per-quantum/service (microservices). **Step 4 (Figure 7-1 bottom, p. 172 & p. 175):** Choose **synchronous vs. asynchronous communication** between quanta, remembering that static and dynamic coupling interact closely.

### Principle: Let Characteristic Scope Drive Monolith vs. Distributed—and Buffer Operational Mismatches Asynchronously
- **Rule:** Default to a monolith whenever one unified set of '-ilities' fits; only distribute when conflicting characteristic groups demand separate quanta, and decouple mismatched throughput quanta with asynchronous messaging.
- **Rationale:** A synchronous call chain inherits the lowest scalability, availability, and latency ceiling of every downstream participant, nullifying independent quantum design.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Illustrates synchronous dynamic coupling via an Auction service calling a 500 ms Payment service when bursts of auctions close, showing how an async message queue buffers bursts (though sustained excess still overflows) (pp. 170–171).
- Presents the full 4-step decision tree (Figure 7-1, p. 172/173) and zooms into Step 1 Monolith vs. Distributed (Figure 7-2, p. 173), Step 2 Choose Quanta (Figure 7-3, p. 174), Step 3 Determine Persistence (Figure 7-4, p. 175), and Step 4 Sync vs. Async Communication (p. 175).
- Explicitly warns that choosing synchronous communication between quanta can alter the quantum boundaries established through static coupling because static and dynamic coupling interact (p. 175).

**What we infer:**
- If Quantum A calls Quantum B synchronously on every user request, test whether B going down takes A down—if yes, treat A+B as a single effective availability quantum during capacity planning.
- Queue-backed async buffering requires pairing with dead-letter queues, backpressure alerts, and consumer autoscaling so sustained overload is detected before queue overflow.

*The flash-sale checkout vs. invoicing queue calculation below is an original created example quantifying the book's 500 ms Auction/Payment mismatch.*

### Worked Example (Created): Decoupling a 200 req/s Flash-Sale Checkout from a 2 req/s Tax-Invoicing Gateway
- **Scenario:** During a 60-second flash sale, Checkout accepts 200 orders/s (12,000 orders total), while the government tax-invoicing partner takes 500 ms/request (2 req/s per worker).
- **Implementation:** Apply Step 4 of the decision tree: replace the synchronous HTTP call to `Invoicing` with a durable message queue (`order.confirmed`) and asynchronous invoice delivery.

```text
Synchronous (Broken Quantum Isolation):
  Checkout (200 req/s) --HTTP sync--> Invoicing (2 req/s) => 99% timeouts/504s!
  Effective availability & scalability of Checkout collapses to Invoicing's ceiling.

Asynchronous (Preserved Quantum Boundaries):
  Checkout Quantum (200 req/s, DB1) --publish--> [Queue: order.confirmed, depth=12k]
  Invoicing Quantum (20 workers = 40 req/s, DB2) --consume--> drains 12k burst in ~5 min
  Guardrail: alert if queue age > 10 min (detects sustained overload vs. burst).
```

- **Outcome:** Checkout completes all 12,000 flash-sale orders with <120 ms p95 latency while Invoicing drains the buffered queue smoothly over 5 minutes without dropping a single invoice.

### How to Apply
1. Run Step 1: check whether all parts of the domain can succeed under one shared set of architecture characteristics (if yes, choose a monolith).
2. If multiple conflicting sets exist, run Step 2: draw candidate quantum boundaries grouping services with matching operational profiles.
3. Run Step 3: assign persistence per quantum (or shared DB deliberately if choosing event-driven architecture).
4. Run Step 4: audit every cross-quantum call—replace synchronous calls across mismatched scalability/availability boundaries with async queues or events.
5. Size queue buffers and consumer scaling for both burst peaks and sustained throughput limits.
- **Where to use:** Early architecture style selection workshops, service-decomposition design reviews, and troubleshooting cascading timeout failures in distributed systems.
- **When NOT to use:** Avoid forcing asynchronous messaging when immediate user-visible consistency is genuinely mandatory (e.g., verifying seat reservation before payment confirmation)—instead, check if those two capabilities belong inside the same quantum.
- **Verification:** Did you walk explicitly through all four decision-tree stages (Style → Quanta → Persistence → Sync/Async) and verify that no synchronous call silently merges two conflicting quanta?

### Trade-Offs & Common Mistakes
- **Synchronous inter-quantum RPC/HTTP vs. Asynchronous queue/event buffering** Synchronous calls are simpler to trace and return immediate answers but couple availability, latency, and scale across quanta; asynchronous queues preserve quantum independence during bursts at the cost of eventual consistency, duplicate-handling idempotency, and queue-overflow monitoring.
- [Anti-pattern] Designing separate microservices for scalability, then chaining synchronous calls to a slow bottleneck service (recreating a single operational ceiling).
- [Anti-pattern] Jumping directly to microservices without verifying Step 1 (whether one characteristic set suffices for a simpler monolith).
- [Anti-pattern] Assuming an async queue solves sustained overload forever without monitoring queue depth and consumer drain rate.

### Links
- [complements] **architecture-styles-foundations/sec-9-3-monolithic-vs-distributed-fallacies**: Chapter 9's Fallacies of Distributed Computing quantify the network unreliability and latency penalties incurred whenever Step 1 branches to distributed quanta.
- [related] **arch-hard-parts/ch08**: The Hard Parts expands Step 4's sync vs. async dynamic coupling into detailed workflow coordination, sagas, and operational reuse patterns.

- **Search terms:** synchronous communication asynchronous message queue auction payment 500ms burst buffer decision tree architecture style monolithic vs distributed choose quanta persistence coupling comunicação síncrona fila assíncrona árvore de decisão estilo arquitetural

---

## §7.3 · Kata: Go Green — Applying Characteristic Scope to Design 3 Quanta (pp. 176–180)

> **Plain idea:** Go Green recycles and resells used electronics via public kiosks and a website. Analyzing its '-ilities' reveals three conflicting groups—Public Customer Facing (scalability, availability, agility), Electronic Item Assessment (maintainability, deployability, testability, agility so new phone models get valued fast), and Back-Office Recycling/Reporting/Accounting (security, data integrity, auditability)—mapping directly into a clean 3-quantum architecture.

To demonstrate quantum scoping concretely, Section 7.3.2 walks through the **Go Green (GG)** kata (**Figure 7-5**, pp. 176–177): GG recycles and resells used electronics (such as smartphones) through public kiosks and a website. A customer uploads a device model and condition to receive a **quote**; if accepted, they deposit the device at a kiosk or mail it in a prepaid box. GG receives and **assesses** the physical device, sends **payment (`$$$`)** to the customer, estimates its market value, either **resells** or **recycles** it, and runs **accounting and reporting**.

Clustering GG's driving architecture characteristics produces **three sharply distinct capability groups** (**Figure 7-6**, p. 178): (1) **Customer facing (quote, status)** needs *scalability, availability, and agility*; (2) **Electronic item assessment** needs *maintainability, deployability, testability, and agility*—a vivid business-driver lesson: GG's profit depends on reselling the newest, highest-value used devices, so the faster engineers update valuation rules for freshly launched models, the more lucrative devices GG acquires; and (3) **Recycling, reporting, and accounting** (back-office) needs *security, data integrity, and auditability*.

Attempting to force all eight competing characteristics into a single monolith creates severe friction (pp. 178–179): fast continuous deployments for device valuation clash with strict back-office auditability controls, and public kiosk/web traffic demands far greater scalability than internal accounting. Following the scope boundaries directly yields the **3-quantum architecture** in **Figure 7-7** (p. 180): **Quantum 1** groups `Quote service` + `Item Status service` over Database 1; **Quantum 2** isolates `Assessment service` over its own Database 2 for maximum deployability; and **Quantum 3** groups `Receiving`, `Recycling`, `Accounting`, and `Reporting` services over shared Database 3 under strict audit/security controls. Scope analysis gives a strong first-pass service granularity (refined further in Chapter 18).

### Principle: Cluster Conflicting Business '-ilities' to Discover Natural Quantum Boundaries
- **Rule:** Map each major business capability to its driving '-ilities'; whenever two capabilities have opposing operational or change-cadence needs (like rapid valuation deploys vs. strict financial auditability), place them in separate quanta with separate databases.
- **Rationale:** Splitting by characteristic scope avoids both extremes—a bloated monolith slowed down by conflicting forces, and over-fragmented 1-class microservices that don't align with real operational differences.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Introduces the Go Green (GG) electronics recycling/resale kata (kiosks + website, quote, mail/drop-off, assessment, payment, resell/recycle, reporting/accounting) (pp. 176–177, Figure 7-5).
- Clusters GG's characteristics into three distinct capability groups (Figure 7-6, p. 178): Customer facing (Scalability, Availability, Agility), Electronic item assessment (Maintainability, Deployability, Testability, Agility — driven by capturing newly released high-value devices), and Recycling/reporting/accounting (Security, Data integrity, Auditability).
- Draws the 3-quantum architecture in Figure 7-7 (p. 180): Quantum 1 (Quote + Item Status + DB1), Quantum 2 (Assessment + DB2), and Quantum 3 (Receiving + Recycling + Accounting + Reporting + DB3), noting scope is a strong first step toward service granularity.

**What we infer:**
- Notice that Quantum 3 intentionally keeps 4 services sharing Database 3 because all four share identical security/data-integrity/auditability characteristics—proving you do NOT need one database per service when characteristics align!
- Between Quantum 1 (public quote/status), Quantum 2 (assessment), and Quantum 3 (back-office accounting), asynchronous events (e.g., `DeviceAssessed`) keep rapid Assessment deployments decoupled from strict Accounting audits.

*The telemedicine platform 3-quantum decomposition below is an original created example applying the exact Go Green characteristic-clustering technique to healthcare.*

### Worked Example (Created): Applying Go Green Quantum Clustering to a Telemedicine Platform
- **Scenario:** A telehealth startup runs public appointment booking + video calls, a rapidly evolving AI triage symptom checker, and HIPAA-regulated electronic health records (EHR) + insurance billing.
- **Implementation:** Cluster capabilities by conflicting '-ilities' into three quanta rather than building one giant monolith or 15 premature microservices.

```text
Quantum 1 — Patient Portal & Video (Scalability, Availability, Elasticity)
  Services: Booking, WaitingRoom, VideoSession -> Shared DB1 (read-scaled)

Quantum 2 — Clinical Triage Engine (Deployability, Testability, Maintainability)
  Services: SymptomTriage -> Dedicated DB2 (daily clinical rule updates)

Quantum 3 — EHR & Insurance Billing (Security, Data Integrity, Auditability)
  Services: MedicalRecords, Prescriptions, Claims, AuditLog -> Shared encrypted DB3

Integration: Async events (TriageCompleted, VisitClosed) preserve quantum isolation.
```

- **Outcome:** Clinical triage rules deploy twice a day without re-auditing the HIPAA billing quantum, while flu-season portal spikes scale independently without touching EHR locks.

### How to Apply
1. Sketch the end-to-end business workflow (like Figure 7-5) identifying actors, touchpoints, and revenue-critical bottlenecks.
2. List the top 3–4 driving architecture characteristics next to each major workflow stage (like Figure 7-6).
3. Merge adjacent capabilities whose characteristics align; draw dashed quantum boundaries where characteristics directly conflict (e.g., fast deployability vs. strict auditability).
4. Assign a dedicated database to each quantum boundary—allowing multiple services inside one quantum to share its DB cleanly (like GG Quantum 3).
5. Use asynchronous messaging between quanta so operational mismatches do not leak across boundaries.
- **Where to use:** Architecture katas, greenfield system blueprints, and refactoring monoliths where fast-changing business rules are trapped behind slow compliance release trains.
- **When NOT to use:** Avoid artificially inventing multiple characteristic groups when a startup's early-stage features all share modest scale and uniform compliance needs.
- **Verification:** Can you state a concrete business reason (like GG's rapid resale valuation of new phones) explaining why each quantum cannot live inside a neighbor's boundary?

### Trade-Offs & Common Mistakes
- **Coarse-grained multi-service quanta (like GG Quantum 3) vs. strict 1-service-per-quantum microservices** Grouping Receiving, Recycling, Accounting, and Reporting into one quantum with one DB eliminates distributed transactions and duplicate governance controls across back-office workflows, trading away per-back-office-service independent scaling that the business does not need.
- [Anti-pattern] Splitting every service in Figure 7-7 into its own database blindly (7 databases instead of 3) when 4 back-office services share identical characteristics.
- [Anti-pattern] Lumping rapid-change competitive differentiators (like GG's Assessment valuation rules) inside a heavily audited back-office monolith.
- [Anti-pattern] Choosing quantum boundaries solely by org chart or noun/entity lists instead of characteristic conflicts.

### Links
- [complements] **identifying-architecture-characteristics/sec-5-2-architecture-katas-silicon-sandwiches**: Chapter 5 uses the Silicon Sandwiches kata to extract driving '-ilities'; Section 7.3 uses the Go Green kata to cluster those '-ilities' into concrete architecture quanta.
- [extends] **arch-hard-parts/ch07**: The Hard Parts formalizes the exact service-granularity disintegrators and integrators previewed by Go Green's 3-quantum split.

- **Search terms:** go green kata recycling resale electronics kiosks assessment service quote item status receiving accounting reporting three quanta characteristic groups boundaries kata go green três quanta

---

## §7.4 · Scoping and the Cloud: Containers vs. Cloud-Native Building Blocks (pp. 180–181)

> **Plain idea:** Cloud platforms encapsulate operational characteristics inside configuration settings, shifting—never eliminating—architectural trade-offs. Architects must distinguish two cloud deployment models: hosting portable containers (governed by container + Kubernetes orchestrator constraints) versus assembling cloud-vendor primitives like serverless functions and managed DBs (governed by vendor SLAs, vendor availability, and heightened security boundaries).

Section 7.4 (a focused **2nd Edition** cloud-scoping lens, pp. 180–181) explains why cloud resources complicate architecture characteristic scoping: cloud providers encapsulate many operational capabilities (such as elasticity) directly behind configuration settings. Architects must evaluate at least **two distinct deployment scenarios**:

**1. Using the Cloud to host containers** (p. 181): Teams treat the cloud as an alternative operations center running and orchestrating containers. Here, quantum operational characteristics depend on both container runtime behavior and the **constraints introduced by the orchestration platform** (e.g., Kubernetes scheduling, pod startup latency, ingress/network policies). **2. Using cloud-provider resources as system components** (p. 181): Teams compose applications from vendor-managed building blocks—triggered serverless functions, managed queues, managed databases. Here, architects must scrutinize the exact characteristics the cloud provider **advertises (and hopefully maintains)** for each primitive.

Richards and Ford close with timeless perspective (p. 181): capabilities modern engineers toggle as a checkbox (like elastic autoscaling) were painfully engineered by the previous generation on bare-metal physical servers. Those older operational hurdles grew easier, **replaced by a modern set of trade-offs**—such as **cloud-vendor availability** and **heightened security concerns**. Implementation details shift constantly, but trade-off analysis remains the architect's constant core job.

### Principle: Cloud Encapsulates Operational Effort—It Never Eliminates Trade-Off Analysis
- **Rule:** Explicitly factor either container-orchestrator constraints (e.g., Kubernetes) or managed cloud-primitive SLAs, vendor lock-in, regional availability, and IAM security scope into every quantum's characteristic profile.
- **Rationale:** Treating cloud-configured elasticity or managed services as 'free' blinds teams to cold-start latency, provider regional outages, IAM blast radii, and orchestrator complexity.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Notes that cloud resources encapsulate many operational architecture characteristics and distinguishes two cloud deployment models: (1) hosting/orchestrating containers (requiring evaluation of container + Kubernetes constraints) and (2) composing applications from cloud-provider building blocks like triggered functions and managed databases (relying on provider-advertised capabilities) (pp. 180–181).
- Observes that hard-won physical-era capabilities like elasticity are now cloud settings, trading old hardware problems for modern trade-offs such as vendor availability and heightened security concerns (p. 181).

**What we infer:**
- In a multi-quantum system like Go Green, Quantum 1 (public bursty kiosks) may benefit from cloud-native serverless/managed primitives for instant elasticity, while Quantum 3 (regulated back-office) may run in tightly controlled Kubernetes namespaces with strict network policies.
- Always read the cloud provider's actual SLA fine print (e.g., 99.9% vs. 99.99% multi-AZ) because a quantum's availability cannot exceed the weakest managed component on its synchronous critical path.

*The container-vs-managed cloud scoping decision matrix below is an original created example translating Section 7.4's two deployment models into concrete architectural checks.*

### Worked Example (Created): Choosing Cloud Deployment Model per Quantum (Kubernetes vs. Managed Serverless)
- **Scenario:** An architect must deploy a bursty public quote API (10× traffic spikes at lunch) alongside a steady, regulated settlement batch engine on AWS.
- **Implementation:** Match each quantum to the cloud deployment model whose built-in constraints align with its driving characteristics.

```text
Quantum A — Public Quote API (Elasticity, Availability):
  Model: Cloud-native primitives (API Gateway + Lambda + DynamoDB)
  Trade-off accepted: Provider lock-in + cold-start tuning + strict least-privilege IAM

Quantum B — Regulated Settlement Engine (Auditability, Predictable Long Runs, Portability):
  Model: Managed Containers (EKS / Kubernetes with private VPC & PodSecurity)
  Trade-off accepted: Cluster upgrade & node-scaling overhead (Kubernetes constraints)
```

- **Outcome:** Each quantum inherits the exact operational leverage it needs without forcing Kubernetes cluster overhead onto bursty edge APIs or cramming long-running audited batches into serverless timeout limits.

### How to Apply
1. Classify each quantum as either Container-Hosted (IaaS/CaaS/Kubernetes) or Cloud-Native Primitive-Composed (FaaS/PaaS).
2. For container-hosted quanta, document orchestrator constraints (pod boot time, horizontal autoscaler lag, cluster upgrade windows).
3. For cloud-primitive quanta, verify vendor SLA tiers, regional failover behavior, quotas/throttles, and IAM blast radius.
4. Record the cloud trade-offs explicitly in an ADR (elasticity gained vs. vendor availability, lock-in, and security surface).
- **Where to use:** Cloud migration planning, Kubernetes vs. serverless platform choices, and multi-region availability/security reviews.
- **When NOT to use:** Avoid assuming a single uniform cloud hosting pattern must fit every quantum across an enterprise portfolio.
- **Verification:** Does your quantum specification explicitly document both what the cloud provider guarantees (SLA/elasticity) and what new risk you inherited (vendor outage/IAM/orchestrator limits)?

### Trade-Offs & Common Mistakes
- **Cloud-hosted containers (Kubernetes) vs. cloud-provider managed building blocks (serverless/PaaS)** Containers offer portability and predictable runtime control across clouds at the cost of orchestrator complexity and slower node-level elasticity; cloud-native building blocks deliver instant elasticity and lower ops toil at the cost of provider lock-in, vendor availability coupling, and fine-grained cloud IAM security exposure.
- [Anti-pattern] Assuming 'it is on the cloud' automatically guarantees high availability without multi-AZ/multi-region design against vendor outages.
- [Anti-pattern] Ignoring Kubernetes orchestration constraints (startup lag, resource limits) when promising instant elasticity.
- [Anti-pattern] Overlooking expanded IAM and network security surfaces when assembling dozens of managed cloud primitives.

### Links
- [exemplifies] **architectural-thinking/sec-2-3-tradeoffs-and-two-laws**: Section 7.4's closing insight directly exemplifies Chapter 1 & 2's First Law of Software Architecture: cloud simplifies old bare-metal elasticity while introducing new vendor-availability and security trade-offs.
- [applied-in] **layered-architecture/sec-10-3-data-cloud-and-risks**: Every architecture style chapter in Part II (starting with Chapter 10's Cloud Considerations) applies this exact container-vs-managed cloud scoping lens.

- **Search terms:** cloud scoping containers kubernetes orchestration cloud provider building blocks serverless vendor availability cloud security elasticity trade-offs escopo na nuvem contêineres blocos gerenciados

---

## All 7 Inspected Figures (Original Redraws)

### Figure 7-1 (p. 173, PDF 173) — Decision Tree Using Architecture Characteristic Scope to Determine Style
- **What it shows:** A complete four-stage architectural decision tree starting from characteristic & domain analysis and branching into Monolithic (1 characteristic set → single DB) vs. Distributed (>1 set → Choose quanta → Determine persistence → Determine sync/async communication between quanta).
- **How to read:** Follow left-to-right from Input Analysis: top branch stays monolithic and finishes after picking a single database; bottom branch proceeds through quanta grouping, persistence partitioning, and inter-quantum communication style.
- **Key insight:** Characteristic scope provides an objective, repeatable gateway between Monolithic and Distributed architecture families instead of hype-driven guessing.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-7-1.svg

```text
  [Analysis] --(1 set)--> [Monolith] ---------> [Monolith + DB] --> Done
      |
   (>1 set)
      v
  [Distributed] --> [2. Choose Quanta] --> [3. Persistence] --> [4. Async vs Sync]
```

### Figure 7-2 (p. 173, PDF 173) — Step 1: Choosing Monolithic vs. Distributed Based on Architecture Characteristics
- **What it shows:** A focused zoom into Step 1 of the decision tree: 'Architecture characteristics and domain analysis' branching left to '1. Monolithic architecture' (1 set of characteristics) and right to '1. Distributed architecture' (>1 set of characteristics and/or domain constraints).
- **How to read:** Ask the single binary question at the branch split: can one uniform set of operational and structural '-ilities' serve the whole system? Yes goes left; no goes right.
- **Key insight:** Choosing a monolith when one set of characteristics suffices dramatically shrinks downstream architectural complexity.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-7-2.svg

```text
           [ Architecture Characteristics & Domain Analysis ]
                     /                         \
         (1 set of '-ilities')          (>1 set / constraints)
                   v                             v
          [ 1. Monolithic ]             [ 1. Distributed (6 svcs) ]
```

### Figure 7-3 (p. 174, PDF 174) — Step 2: Choosing Appropriate Quantum Boundaries in Distributed Architectures
- **What it shows:** Six distributed service blocks grouped into three dashed quantum boundaries (1 isolated block, 3 grouped blocks, and 2 grouped blocks) while the monolithic path bypasses this step entirely.
- **How to read:** Each dashed outline encloses services that share operational characteristics and static coupling; services inside different dashed boxes can scale and deploy independently.
- **Key insight:** Distributed systems rarely need one quantum per service—grouping compatible services inside cohesive quanta balances independence against distributed overhead.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-7-3.svg

```text
  Monolith |  +--- Quantum B ---+  +-- Quantum C --+
    (skip) |  | [S1]  [S2]      |  |     [S3]      |
      |    |  | +--QA-+         |  |               |
      v    |  | |[S4] |  [S5]   |  |     [S6]      |
           |  +-----------------+  +---------------+
```

### Figure 7-4 (p. 175, PDF 175) — Step 3: Determining Persistence for Monolithic and Distributed Styles
- **What it shows:** Side-by-side persistence wiring: on the left, the Monolith connects to one shared Database deployed in sync; on the right, distributed quanta attach dedicated per-quantum databases (Quantum 1 with 1 DB, Quantum 2 stateless/event-driven, Quantum 3 with 2 services sharing 1 DB).
- **How to read:** Notice how database placement enforces or collapses quantum boundaries: sharing a database across two dashed boundaries merges them into one static quantum.
- **Key insight:** Persistence topology is inseparable from quantum boundaries—a database shared across services binds their operational scope together.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-7-4.svg

```text
  [Monolith]     |  +--Q1--+   +---Q2---+   +---Q3---+
      |          |  | [S1] |   |[S2][S3]|   |[S5][S6]|
      v          |  |  |   |   |  [S4]  |   |  \  /  |
   ( DB )        |  | (DB) |   +--------+   |  (DB)  |
                 |  +------+                +--------+
```

### Figure 7-5 (p. 177, PDF 177) — Requirements Overview for the Go Green (GG) Kata
- **What it shows:** An end-to-end actor and capability flow: Customer requests a quote via Public user interfaces (kiosks/web), accepts a good offer and sends the device to Device assessment, which hands off to Recycling/accounting to pay the customer ($$$) and route devices to Resell or Recycle.
- **How to read:** Follow clockwise from Customer top-left: quote loop across the top, physical device submission across the middle, assessment down to back-office recycling/accounting, payout returning left to customer, and final resell/recycle outcomes at bottom-left.
- **Key insight:** Mapping the business flow visually reveals three naturally distinct operational zones before writing a single line of architecture code.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-7-5.svg

```text
  [Customer] <==Get quote==> [Public user interfaces]
     |   ^-- $$$ Pay ----------------------+
     +---Good offer, send device---> [Device assessment]
                                           |
  [Resell]  <--------------------+         v
  [Recycle] <--------------------+-- [Recycling/accounting]
```

### Figure 7-6 (p. 178, PDF 178) — Go Green Architecture Characteristics Analysis: Three Capability Groups
- **What it shows:** Three rounded capability pills paired with their driving '-ilities': Customer facing (quote, status) → Scalability, Availability, Agility; Electronic item assessment → Maintainability, Deployability, Testability, Agility; Recycling, reporting, and accounting → Security, Data integrity, Auditability.
- **How to read:** Compare the right-hand lists across all three groups: notice that zero characteristics overlap between Electronic item assessment and Recycling/reporting/accounting.
- **Key insight:** When capability groups have disjoint or conflicting driving '-ilities', forcing them into a single quantum penalizes every group simultaneously.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-7-6.svg

```text
  (Customer facing): Scalability, Availability, Agility
  (Item assessment): Maintainability, Deployability, Testability, Agility
  (Recycling/acctg): Security, Data integrity, Auditability
```

### Figure 7-7 (p. 180, PDF 180) — Go Green 3-Quantum Architecture Capturing Each Characteristic Boundary
- **What it shows:** Three dashed quantum boundaries: Quantum 1 (Quote service + Item Status service sharing DB 1), Quantum 2 (Assessment service with dedicated DB 2), and Quantum 3 (Receiving, Recycling, Accounting, and Reporting services sharing DB 3).
- **How to read:** Notice each dashed quantum contains both its services and its database(s)—allowing Quote/Status to scale elastically, Assessment to deploy rapidly, and Back-Office to enforce strict auditability.
- **Key insight:** Architecture characteristic scope naturally yields right-sized quanta (here 3 quanta, not 1 giant monolith and not 7 unnecessary databases).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-7-7.svg

```text
  +--- Quantum 1 ---+  +-- Quantum 2 --+  +---------- Quantum 3 -----------+
  | [Quote] [Status]|  | [Assessment]  |  | [Recv] [Recyc] [Acct] [Report] |
  |     \    /      |  |       |       |  |    \     |       |     /       |
  |     (DB 1)      |  |     (DB 2)    |  |           (DB 3)               |
  +-----------------+  +---------------+  +--------------------------------+
```
