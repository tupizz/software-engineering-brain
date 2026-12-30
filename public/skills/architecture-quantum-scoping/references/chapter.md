# Reference Chapters for `architecture-quantum-scoping`

## Ch. 7: Scope of Architecture Characteristics

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** I · Foundations
- **Pages:** pp. 163–181
- **Focus:** Architecture Quantum & Scope
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#scope-of-architecture-characteristics

> **Core idea:** Modern architectures rarely share one uniform set of architectural characteristics across the whole system; the Architecture Quantum—an independently deployable artifact with high functional cohesion, low external static implementation coupling, and synchronous communication boundaries—defines the true scope of operational '-ilities' and drives the monolith-versus-distributed decision.

### Section-by-Section Map

- **7.1 · Architecture Quantum, Bounded Contexts, and Four Types of Coupling:** Code-level metrics cannot see external runtime dependencies like shared databases that cap operational capabilities. Richards and Ford define an Architecture Quantum (plural: quanta) as the smallest independently functioning part of a system that scopes a set of architectural characteristics, exhibiting: (1) independent deployability (including its database!), (2) high functional cohesion (echoing DDD Bounded Contexts), (3) low external static implementation coupling, and (4) synchronous communication boundaries. They distinguish Semantic Coupling (inherent to the domain), Implementation Coupling (design choices), Static Coupling (structural wiring/shared DBs), and Dynamic Coupling (runtime communication).
  - Any legacy or multi-service system sharing a single monolithic database has a quantum count of ONE for operational characteristics bound to that database.
  - Tight coupling is acceptable within narrow scopes (inside a quantum/bounded context); wider scopes demand looser coupling.
  - Synchronous calls between quanta couple their operational '-ilities' (e.g., a fast Auction service calling a 500ms Payment service synchronously inherits Payment's bottleneck), whereas async queues buffer mismatched scaling profiles.
- **7.2 · Scoping Decision Tree & Go Green (GG) Kata:** Figure 7-1 presents a four-step scoping decision tree: (1) decide Monolithic (1 set of characteristics) vs. Distributed (>1 set of characteristics/domain constraints); (2) choose quantum boundaries; (3) determine persistence (single vs. partitioned databases); and (4) determine communication styles (sync vs. async) between quanta. The Go Green electronics-recycling kata illustrates discovering three conflicting characteristic groups—Public Kiosk/Web (scalability, availability, agility), Back-Office (security, data integrity, auditability), and Device Assessment (maintainability, deployability, testability)—naturally forming three separate architectural quanta.
  - If one uniform set of architectural characteristics satisfies the entire system, start with a monolithic style—don't distribute unnecessarily.
  - Conflicting characteristics across subsystems (e.g., rapid assessment deploys vs. strict back-office auditability) are the primary structural justification for multiple quanta.
  - Cloud platforms complicate scoping by encapsulating operational '-ilities' either inside container orchestrators (Kubernetes) or managed cloud building blocks (serverless/DBs), introducing vendor-availability and security trade-offs.

### Theoretical Foundation

Traditional architecture methods assumed a system had one global vector of '-ilities'. That assumption broke down with distributed architectures: a public storefront needs extreme elasticity while an internal accounting ledger needs strict transactional integrity and auditability. Trying to satisfy both inside one deployment unit forces painful compromises across every release.

The Architecture Quantum resolves this gap by capturing the full runtime blast radius of an architectural characteristic—including databases, shared libraries, and synchronous call chains. Two independently deployed microservices still collapse into a single quantum if they share a database or shared domain component (static coupling), and even separate static quanta become operationally entangled if linked by synchronous blocking calls (dynamic coupling).

Using quantum scoping as the top branch of style selection replaces hype-driven decisions ('let's do microservices!') with disciplined structural analysis. Only when distinct domain workflows require divergent operational or change-cadence characteristics does paying the distributed-systems tax for multiple quanta pay off.

### Principles & Heuristics

- **Scope Characteristics at the Quantum Level:** Group domain capabilities by shared architectural characteristic profiles, separating quanta only where '-ilities' diverge sharply. *(Divergent '-ilities' inside one quantum fight each other, while unnecessary quanta multiply distributed complexity without benefit.)*
- **Narrow Scope Permits Tighter Coupling; Wide Scope Demands Looser Coupling:** Keep high coupling confined inside a single quantum and decouple cross-quantum communication asynchronously whenever operational profiles differ. *(Synchronous coupling across quanta with mismatched latency or scalability collapses both into the weakest operational link.)*

### Inspected Diagrams & Visual Models

#### Figure 7-1 (p. 172) — Architecture Quantum Scoping Decision Tree

- **What it shows:** A four-stage vertical decision flow branching from 'Architecture characteristics and domain analysis' into either Left (1 set -> 1. Monolithic architecture -> 2. Determine persistence) or Right (>1 set -> 1. Distributed architecture -> 2. Choose quanta -> 3. Determine persistence -> 4. Determine communication styles between quanta via sync arrows or async queues), with dashed red feedback loops at each stage.
- **Key insight:** Monolithic vs. distributed is not a trend preference—it follows directly from whether one or multiple distinct sets of architectural characteristics exist, and communication choices can retroactively merge or split quanta.

```text
         [ Architecture Characteristics & Domain Analysis ]
                     /                          \
   (1 set of '-ilities')                  (>1 set of '-ilities')
            |                                       |
   1. Monolithic Arch                     1. Distributed Arch
            |                                       |
   2. Determine Persistence               2. Choose Quanta [Q1][Q2][Q3]
        [App] -> (DB)                               |
                                          3. Determine Persistence
                                             (Shared DB vs DB-per-Quantum)
                                                    |
                                          4. Communication Between Quanta
                                             [Q1] ==queue==> [Q2] --> [Q3]
```

### Worked Practical Examples

#### Go Green (GG) Electronics Recycling: Carving Three Architectural Quanta

- **Scenario:** Go Green buys used electronics via public kiosks and web portals, evaluates devices rapidly as new phone models drop, and runs back-office payout/accounting/reporting workflows.
- **Implementation:** Cluster capabilities by architectural characteristics: Quantum 1 (Public Web/Kiosk: scalability, availability, agility), Quantum 2 (Device Assessment: maintainability, deployability, testability so pricing models deploy daily), and Quantum 3 (Back-Office & Analytics: security, data integrity, auditability). Connect them asynchronously so kiosk bursts never block back-office ledger integrity and daily assessment deploys never require full back-office regression.

```text
+------------------------+   async   +-------------------------+
| Q1: Public Kiosk / Web | --------> | Q2: Device Assessment   |
| (Scalability, Uptime)  |           | (Daily Deploy, Agility) |
| [Kiosk/Web] -> (DB 1)  |           | [Rules/Model] -> (DB 2) |
+------------------------+           +-------------------------+
                                                  |
                                                async
                                                  v
                                     +-------------------------+
                                     | Q3: Back-Office & Audit |
                                     | (Security, Integrity)   |
                                     | [Payout/BI]  -> (DB 3)  |
                                     +-------------------------+
```

- **Outcome:** Each business capability achieves its required '-ilities' without forcing strict back-office audit ceremonies onto daily device-pricing deployments.

### How to Apply

1. Map your domain workflows against the prioritized architecture characteristics to see whether one uniform profile fits all or multiple conflicting profiles emerge.
2. Count actual static quanta by tracing shared databases, shared domain libraries, and shared deployment pipelines—not just the number of repositories.
3. Trace synchronous calls across candidate quanta and identify any mismatch in latency, availability, or scaling that turns two quanta into one dynamic failure domain.
4. Where operational profiles conflict, decouple inter-quantum calls with asynchronous messaging and partition persistence cleanly.

- **Where to use:** Deciding monolith vs. distributed architecture, validating microservices decomposition proposals, and diagnosing hidden coupling in existing distributed systems.
- **When to avoid:** Do not split a single-quantum system into multiple quanta purely to mimic big-tech topologies when all parts share the same scaling, security, and release profile.
- **Verification check:** Can each identified quantum be deployed, scaled, and evolved independently—including its data store—without synchronous runtime cascades from slower quanta?

### Engineering Trade-Offs

- **Synchronous vs. Asynchronous communication between separate architectural quanta?** Synchronous calls are simpler to reason about and debug, but couple availability, throughput, and latency across quanta. Asynchronous queues buffer bursts and preserve independent operational '-ilities', at the cost of eventual consistency, duplicate handling, and harder distributed tracing.
- **Cloud-native managed services (serverless/managed queues) vs. container-hosted quanta (Kubernetes)?** Managed cloud building blocks offload operational '-ilities' like elasticity and zonal availability quickly, but increase vendor coupling and opaque provider failure modes. Container orchestration gives stronger portability and uniform control at higher platform-engineering cost.

### Anti-Patterns & AI-Era Traps

- Claiming to have '20 independent microservices' when all 20 share one relational database (actually a 1-quantum distributed monolith).
- Making synchronous blocking calls from a high-elasticity front-end quantum to a low-throughput legacy payment quantum without buffering or circuit breaking.
- LLM trap: Generating microservice architectures split strictly by database tables rather than by divergent architectural characteristic profiles.

### Big-Picture Connections

- **arch-hard-parts** (Static & dynamic quantum coupling and contracts): SAHP dives deep into the exact static and dynamic coupling dimensions of architectural quanta introduced here.
- **legacy-code** (Breaking hidden shared dependencies): Understanding static coupling (shared DBs/libraries) guides where Feathers's seams must be cut to extract a new quantum from a legacy monolith.

---

## Ch. 14: Service-Based Architecture Style

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** II · Architecture Styles
- **Pages:** pp. 332–361
- **Focus:** Pragmatic Domain Macroservices
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#service-based-architecture

> **Core idea:** Service-Based Architecture is the most pragmatic distributed style: a macro-layered topology of ~4–12 coarse-grained, independently deployed Domain Services (typically sharing a logically partitioned database), delivering strong agility, ACID integrity, and fault isolation at moderate cost (`$$`)—and serving as an ideal stepping stone before microservices.

### Section-by-Section Map

- **14.1 · Topology, Domain Services, ACID vs. BASE, and UI / API Gateway Variants:** The base topology pairs a separately deployed UI with ~4–12 coarse-grained Domain Services (each internally structured as Layered or Modular Monolith behind an API Access Facade) and a centrally shared monolithic database—often deployed without even requiring containers. Coarse granularity enables standard single-service ACID database transactions/rollbacks (avoiding distributed BASE sagas/compensating updates for intra-domain workflows like checkout). Extreme flexibility allows splitting the monolithic UI into domain UIs (Fig 14-3), adding an API Gateway/reverse proxy for cross-cutting concerns and load balancing (Fig 14-4), and scaling only hot services (e.g., Quoting & ItemStatus in Go Green).
  - Cap Domain Services at roughly <=12 when sharing a monolithic database to avoid DB connection, change-control, and ops bottlenecks.
  - Trade-off of coarse granularity: strong ACID transactional integrity vs. wider test/deploy blast radius inside each domain service.
  - Domain services should rarely call one another directly—orchestration belongs in the UI, API Gateway, or via shared database access.
- **14.2 · Data Topologies: Logical Database Partitioning & Entity Library Anti-Pattern:** Database topologies span a single shared DB, partially federated DBs (e.g., External Customer DB vs. Internal Ops DB in Go Green, creating 2 distinct architectural quanta!), up to DB-per-domain-service (Fig 14-5). When sharing a monolithic DB, NEVER put all table entity classes into one single shared JAR/DLL (Fig 14-6 antipattern)—any table edit forces retesting and redeploying every service! Instead, logically partition the database by data domain (Common, Customer, Invoicing, Order, Tracking) with one matching shared entity library per logical partition (Fig 14-7), locking `common_entities_lib` under strict DB-team version control.
  - Antipattern: One monolithic shared entity library couples every service to every schema change.
  - Solution: Make logical database partitioning as fine-grained as cleanly possible, matched 1-to-1 with scoped entity libraries.
  - Splitting DB + UI along security/network zones (like Go Green's external vs. internal zones) creates multiple architectural quanta inside Service-Based Architecture.
- **14.3 · Cloud, Governance, Team Topologies, 2nd Ed. Ratings & Stepping-Stone Strategy:** In the cloud, coarse domain services deploy best as containers (not tiny serverless functions). Governance watches two red flags: changes spanning multiple domain services and growing inter-service chatter. Domain-aligned cross-functional teams (Stream-Aligned, Complicated-Subsystem, Platform) align well. 2nd Ed. Ratings (Fig 14-8): Cost `$$`, Domain, 1 to many quanta; Simplicity 3★, Modularity 3★; Maintainability 4★, Testability 4★, Deployability 4★, Evolvability 4★; Responsiveness 3★, Scalability 3★, Elasticity 2★, Fault tolerance 3★. As Mark Richards emphasizes: 'Not every part of an application needs to be a microservice'—Service-Based is the premier stepping stone, letting teams break out only hot/volatile domains (like Go Green's Assessment service) into microservices later.
  - Scores 4★ across ALL FOUR Engineering traits (Maintainability, Testability, Deployability, Evolvability) at just `$$` cost!
  - Not every part of an application needs to be a microservice—keep stable domains coarse (Accounting, Recycling) and split only volatile domains (Assessment).
  - Lower Elasticity (2★) than Microservices because scaling a coarse domain service replicates more bundled functionality.

### Theoretical Foundation

Service-Based Architecture occupies the pragmatic sweet spot on the spectrum between monoliths and fine-grained microservices (a textbook illustration of the Third Law). By organizing an application into 4–12 independently deployable domain services that can still share a logically partitioned relational database, teams capture ~80% of the engineering agility and fault isolation of microservices while dodging distributed transactions (BASE/Sagas), chatty network cascades, and massive platform overhead.

Managing database coupling is the decisive craft skill in this style. Because services share a physical database by default, naive teams dump all ORM entities into one shared library—secretly coupling every service deployment to every table tweak. Partitioning the database logically by data domain and issuing separate scoped entity libraries (plus strict ownership over `common_entities_lib`) preserves independent deployability without paying for full physical database-per-service isolation.

Strategically, Service-Based Architecture protects organizations from premature microservices over-engineering. Starting or landing here lets teams observe real-world change velocity and scaling pressure across domains—proving which 1–2 domains genuinely need microservice extraction while leaving the remaining 80% happily simple and ACID-transactional.

### Principles & Heuristics

- **Not Every Part of an Application Needs to Be a Microservice:** Use Service-Based Architecture as a pragmatic destination or stepping stone, splitting coarse domain services further only where change rate or scaling demands it. *(Keeping stable domains coarse preserves ACID transactions, avoids distributed sagas, and keeps infrastructure cost at `$$` instead of `$$$$$`.)*
- **Scope Shared Entity Libraries to Logical Database Partitions:** Never bundle all database table entities into one shared library; partition tables logically by domain with one entity library per partition. *(Scoped libraries confine schema-change impact strictly to the services using that logical partition, avoiding full-system redeployments.)*

### Inspected Diagrams & Visual Models

#### Figure 14-1 & 14-8 (p. 353) — Service-Based Architecture Topology & Star Ratings (2nd Edition)

- **What it shows:** Figure 14-1 (p. 334) shows a separately deployed User Interface calling 4 coarse-grained Domain Services (each containing multiple internal components), all connected to a shared Database. Figure 14-8 (p. 353) displays its 2nd Edition ratings: Cost $$, Domain, 1 to many quanta; Simplicity 3/5, Modularity 3/5; Maintainability 4/5, Testability 4/5, Deployability 4/5, Evolvability 4/5; Responsiveness 3/5, Scalability 3/5, Elasticity 2/5, Fault tolerance 3/5.
- **Key insight:** Service-Based Architecture achieves a balanced 4★ sweep across all four Engineering dimensions and solid 3★ operational resilience at only `$$` cost—the highest return-on-complexity distributed style for typical business apps.

```text
             +-----------------------------------------+
             |       User Interface(s) / API GW        |
             +----+---------+---------+-----------+----+
                  |         |         |           |
                  v         v         v           v
             +--------+ +--------+ +--------+ +--------+
             |Domain  | |Domain  | |Domain  | |Domain  |
             |Svc 1   | |Svc 2   | |Svc 3   | |Svc 4   |
             |[C1][C2]| |[C3][C4]| |[C5][C6]| |[C7][C8]|
             +---+----+ +---+----+ +---+----+ +---+----+
                  \         |         |          /
                   v        v         v         v
              (( Logically Partitioned Database(s) ))

  Cost: $$ | Domain | 1 to many Quanta | Simpl:3 Mod:3
  Maint:4 Test:4 Deploy:4 Evol:4 | Resp:3 Scale:3 Elastic:2 Fault:3
```

### Worked Practical Examples

#### Go Green Two-Quantum Service-Based Topology with Selective Scaling

- **Scenario:** Go Green handles high-volume public customer quoting and item-status lookups alongside internal receiving, device assessment, recycling, accounting, and reporting.
- **Implementation:** Split into 2 security/network quanta: External Quantum (Customer UI + multi-instance Quoting & ItemStatus services + Customer DB) and Internal Quantum (Receiving/Recycling UI + Accounting UI + single-instance Receiving, Assessment, Recycling, Accounting, Reporting services + Internal DB), with one-way firewall access from internal to external DB. Later, extract ONLY the fast-changing Assessment domain into finer-grained services if needed.

```text
=== EXTERNAL QUANTUM (DMZ — Scaled xN) =============================
  [Customer UI] ---> [Quoting (xN)] & [ItemStatus (xN)] ---> (External DB)
                                                                  ^
------------------- One-Way Firewall (Internal -> External) ------|---
=== INTERNAL QUANTUM (Private — Single Instance) =================|===
  [Ops UI] --------> [Receiving] [Assessment*] [Recycling] ---+   |
  [Accounting UI] -> [Accounting] [Reporting] ----------------+-> (Internal DB)
  (*Candidate to evolve into finer services/microkernel later)
```

- **Outcome:** Customer-facing traffic scales horizontally and stays security-isolated from internal finance data, while internal workflows keep simple ACID transactions and low operational cost.

### How to Apply

1. Partition the system into 4–12 coarse-grained Domain Services aligned with business domains and cross-functional teams.
2. Structure each service internally as Layered or Modular Monolith behind an API Access Facade handling intra-domain ACID transactions.
3. Logically partition the shared database by data domain and publish separate scoped entity libraries (never one global entity JAR/DLL); lock `common` tables under strict review.
4. Add domain-specific UIs, an API Gateway, or a second physical database only where security zones, scaling profiles, or team autonomy justify creating additional quanta.

- **Where to use:** Medium-to-large enterprise business applications needing independent domain deployments and fault isolation without microservices operational overhead, or monolith modernization stepping stones.
- **When to avoid:** Avoid when extreme per-function elasticity (5★) is required, when >12 services would contend on one shared DB, or when cross-service communication dominates every request.
- **Verification check:** Are there <=12 coarse domain services with minimal inter-service calls, logically partitioned entity libraries (no monolithic shared entity lib), and zero multi-service deployments for ordinary domain features?

### Engineering Trade-Offs

- **Shared logically partitioned database vs. Physical database per domain service?** A shared database preserves SQL joins, ACID consistency, and avoids inter-service chatter, but keeps coupled services inside one static quantum requiring strict schema governance. Physical DB separation creates independent quanta and security isolation at the cost of data duplication or cross-service sync.
- **Service-Based Architecture (`$$`) vs. Full Microservices (`$$$$$`)?** Service-Based delivers 4★ engineering agility with ACID transactions and simple operations, sacrificing peak elasticity (2★) and fine-grained blast-radius isolation. Microservices maximize elasticity (5★) and independent scaling at drastically higher cost, complexity, and eventual-consistency burden.

### Service-Based Architecture vs. Modular Monolith vs. Microservices

| Attribute | Modular Monolith (Ch. 11) | Service-Based (Ch. 14) | Microservices (Ch. 18) |
| --- | --- | --- | --- |
| Deployment Units | 1 single unit | ~4–12 coarse Domain Services | Dozens to hundreds of fine-grained services |
| Database Topology | Usually 1 monolithic DB | 1 logically partitioned DB (or 2–N federated DBs) | Strictly bounded DB-per-service |
| Transactions | Local ACID | Intra-domain ACID (avoids most Sagas) | Distributed BASE / Sagas & compensations |
| Deployability / Testability | 2★ / 2★ | 4★ / 4★ | 5★ / 5★ |
| Scalability / Elasticity / Cost | 1★ / 1★ / $ | 3★ / 2★ / $$ | 5★ / 5★ / $$$$$ |

### Anti-Patterns & AI-Era Traps

- Single Shared Entity Library (Fig 14-6): packing all database entities into one JAR/DLL so every table tweak forces redeploying every domain service.
- Creating >12–20 services all hammering one monolithic database, exhausting connections and paralyzing schema migrations.
- LLM trap: Generating heavy inter-service REST call chains between Service-Based domain services instead of keeping workflows self-contained inside each domain service.

### Big-Picture Connections

- **arch-hard-parts** (Breaking apart shared databases & domain-based decomposition): SAHP's 5-step database decomposition method builds directly on Ch. 14's logical partitioning and scoped entity libraries.
- **fundamentos-arq** (Microservices granularity & Sagas (Ch. 18)): Comparing Ch. 14's intra-domain ACID transactions with Ch. 18's distributed Sagas clarifies the exact cost of shrinking service granularity.

---

## Ch. 18: Microservices Architecture

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** II · Architecture Styles
- **Pages:** pp. 545–596
- **Focus:** Bounded Contexts, Mesh & Sagas
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#microservices-architecture

> **Core idea:** Microservices physically embody DDD Bounded Contexts as a 'share-nothing' distributed architecture preferring duplication over coupling—delivering 5-star modularity, maintainability, testability, deployability, evolvability, scalability, and fault tolerance at the highest cost (`$$$$$`), lowest simplicity (1★), and 2-star responsiveness.

### Section-by-Section Map

- **18.1 · Bounded Contexts, Granularity ('Grains of Sand') & Data Isolation:** Popularized by Martin Fowler and James Lewis (2014) and enabled by open-source OSes, DevOps automation, and containers, Microservices isolate each domain/subdomain together with its private database inside its own process—preferring code/data duplication over cross-context coupling. As Fowler noted, 'microservice is a label, not a description': making services overly tiny triggers Mark Richards's Grains of Sand antipattern (distributed Big Ball of Mud). Right-size granularity iteratively via three lenses—Purpose (functional cohesion), Transactions (keep atomic work inside one service), and Choreography overhead (merge overly chatty services). Microservices is the ONLY style that mandates splitting data (Database-per-Service, Fig 18-14)—never a monolithic DB across 60 services—though a narrow shared bounded context of at most 5–6 closely related services (e.g., payment method variants, Fig 18-15) is occasionally pragmatic.
  - Avoid the Grains of Sand antipattern: 'micro' refers to single cohesive purpose, NOT smallest possible lines of code.
  - Microservices is the only style where Database-per-Service is mandatory; sharing one DB across dozens of services destroys bounded contexts, change control, and connection pools.
  - Serverless (AWS Lambda / Cloud Functions) is a cloud deployment model of Microservices, not a separate architecture style.
- **18.2 · API Layer, Operational Reuse (Sidecar & Service Mesh) & Frontends:** The API Layer / Gateway routes requests and handles cross-cutting concerns (security, discovery, rate limiting) but must NEVER hold business logic or orchestration (that belongs inside bounded contexts). To reconcile 'share nothing' domain isolation with uniform operational needs (logging, monitoring, circuit breakers, service discovery), Microservices use the Sidecar pattern linked across a Control/Service Plane (e.g., Istio) into a Service Mesh—giving Platform teams unified operational governance without coupling domain code. Frontends take two forms: Monolithic Frontend (SPA/mobile calling API Gateway, Fig 18-5) or Micro-Frontends (UI components matching backend service granularity, Fig 18-6).
  - Never put business orchestration logic into the API Gateway—keep domain workflows inside bounded contexts.
  - Sidecars + Service Mesh cleanly separate domain decoupling from operational reuse (orthogonal coupling).
  - Micro-frontends extend bounded-context isolation into the UI when independent frontend-to-backend delivery justifies the added complexity.
- **18.3 · Communication, Choreography vs. Orchestration, Sagas, Governance & Ratings:** Microservices use protocol-aware heterogeneous interoperability (polyglot stacks—even 'forced heterogeneity' to prevent accidental class sharing). Services coordinate via Choreography (decentralized—watch out for a domain service morphing into a complex Front Controller, Fig 18-9) or localized Orchestration services (concentrating complex workflow state, Fig 18-10). Cross-service transactions violate decoupling and create Connascence of Value—first rule: 'Don't do it; fix service granularity!' Only when divergent '-ilities' force distinct services to transact together should architects apply the Saga pattern with compensating transactions (and pending states). Governance audits static coupling (SBOMs, shared library drift, contract coupling) and dynamic coupling (consistent inter-service call logging or ZooKeeper/config call-map registries). 2nd Ed. Ratings (Fig 18-16): Cost `$$$$$`, Domain, 1 to many quanta; Simplicity 1★, Modularity 5★; Maintainability 5★, Testability 5★, Deployability 5★, Evolvability 5★; Responsiveness 2★, Scalability 5★, Elasticity 4★, Fault tolerance 5★. Illustrated via a Medical Patient Vital-Signs Monitoring system (Fig 18-17).
  - If distributed transactions/Sagas dominate your architecture, either fix service granularity or switch away from Microservices!
  - Microservices score 2★ on Responsiveness because network hops, per-endpoint security checks, and multi-service data fetches compound latency.
  - Best fit: domains with high functional AND data modularity (like independent medical vital-sign monitors) backed by mature DevOps/Agile engineering.

### Theoretical Foundation

Microservices represent the physical extreme of domain-partitioned architecture: every bounded context owns its code, runtime process, deployment pipeline, and database—turning architectural quanta into first-class operational units. By rejecting cross-domain code sharing and shared schemas, teams unlock an extraordinary 5-star sweep across Modularity, Maintainability, Testability, Deployability, Evolvability, Scalability, and Fault Tolerance.

Yet Microservices also showcase the First Law at maximum intensity. Every gain in decoupling carries a matching bill: `$$$$$` operational and platform cost, 1-star Simplicity, 2-star Responsiveness (due to network latency, endpoint zero-trust auth, and distributed data hops), and painful distributed transactions (Sagas + compensating rollbacks that can fail). When teams treat 'micro' literally—creating Grains of Sand—they forfeit even the decoupling benefits and build a slow, expensive distributed Big Ball of Mud.

Sustainable Microservices therefore depend on four guardrails: iterative granularity calibration (purpose, transactions, choreography), strict Database-per-Service discipline, orthogonal operational reuse via Sidecar/Service Mesh owned by Platform teams, and continuous static + dynamic coupling governance.

### Principles & Heuristics

- **Prefer Duplication Over Cross-Context Coupling:** Keep domain code and database schemas strictly private inside each bounded context; share operational concerns orthogonally via Sidecars/Service Mesh rather than custom domain libraries. *(Shared domain libraries and shared databases dissolve bounded contexts and reintroduce lockstep multi-service deployments.)*
- **Fix Granularity Before Reaching for Distributed Transactions:** Co-locate entities that require frequent atomic transactions inside one microservice; use Sagas with compensating transactions only when divergent '-ilities' strictly require splitting. *(Cross-service transactions introduce Connascence of Value, heavy coordination traffic, and partial-failure recovery bugs.)*

### Inspected Diagrams & Visual Models

#### Figure 18-1 & 18-16 (p. 592) — Microservices Topology & 2nd Edition Star Ratings

- **What it shows:** Figure 18-1 (p. 548) shows User Interfaces calling an API Layer routing to independent single-purpose services, each encapsulating its own private Database inside a bounded context. Figure 18-16 (p. 592) presents the 2nd Edition ratings: Cost $$$$$, Domain, 1 to many quanta; Simplicity 1/5, Modularity 5/5; Maintainability 5/5, Testability 5/5, Deployability 5/5, Evolvability 5/5; Responsiveness 2/5, Scalability 5/5, Elasticity 4/5, Fault tolerance 5/5.
- **Key insight:** Microservices is the ultimate extreme-trade-off style: seven 5★ scores (all Engineering + Modularity + Scalability + Fault Tolerance) purchased at `$$$$$` cost, 1★ Simplicity, and 2★ Responsiveness.

```text
      [ Monolithic UI / Micro-Frontends ]
                       |
                       v
        [ API Layer / Gateway (Routing + Auth ONLY) ]
          /              |              \
         v               v               v
   +-----------+   +-----------+   +-----------+
   | Service A |   | Service B |   | Service C |
   | [Sidecar] |===| [Sidecar] |===| [Sidecar] | <-- Service Mesh (Istio)
   |  (DB A)   |   |  (DB B)   |   |  (DB C)   |
   +-----------+   +-----------+   +-----------+
     (BC 1)          (BC 2)          (BC 3)

  Cost: $$$$$ | Domain | 1..N Quanta | Simpl:1 Mod:5
  Maint:5 Test:5 Deploy:5 Evol:5 | Resp:2 Scale:5 Elastic:4 Fault:5
```

### Worked Practical Examples

#### Medical Patient Vital-Signs Monitoring: High Functional & Data Modularity

- **Scenario:** A hospital system reads continuous telemetry from heart-rate, blood-pressure, oxygen-saturation, and sleep monitors, stores history, analyzes anomalies, displays room screens, and alerts clinical staff.
- **Implementation:** Deploy each vital sign as an independent bounded-context microservice with its own dedicated time-series/data store, emitting async readings to shared `DisplayVitalSigns` and urgent alerts to `AlertStaff`. A failure or update in Blood Pressure monitoring never interrupts Heart Rate or Oxygen monitoring.

```text
[Heart Rate Device]     -> [HeartRate Svc + DB]     --\
[Blood Pressure Device] -> [BloodPressure Svc + DB] --+--(async)--> [DisplayVitalSigns]
[Oxygen Device]         -> [OxygenLevel Svc + DB]   --+--(async)--> [AlertStaff]
[Sleep Monitor]         -> [SleepMonitor Svc + DB]  --/
  * Fault isolation: 1 vital-sign crash leaves all other vitals 100% live
  * Evolvability: adding GlucoseMonitor Svc touches zero existing services
```

- **Outcome:** Life-critical fault isolation, tiny test scope per vital-sign release, and effortless addition of new medical sensor domains.

### How to Apply

1. Verify prerequisites first: mature CI/CD, container/cloud automation, observability, and domain-aligned cross-functional teams.
2. Right-size service granularity iteratively using Purpose, Transactions (avoiding Sagas whenever possible), and Choreography chatter—avoiding Grains of Sand.
3. Enforce Database-per-Service (at most 5–6 closely coupled services sharing a bounded context schema in rare cases) and keep API Gateways free of business logic.
4. Offload cross-cutting operational reuse (metrics, circuit breakers, discovery) into a Platform-owned Sidecar/Service Mesh and govern static (SBOM/shared libs) + dynamic (inter-service call logs) coupling.

- **Where to use:** Large, rapidly evolving systems with genuinely divergent per-domain operational '-ilities', high functional/data modularity, and strong DevOps/Platform maturity.
- **When to avoid:** Avoid for small teams/budgets, domains with heavy cross-entity ACID transactions (prefer Service-Based or Modular Monolith), or organizations lacking DevOps automation.
- **Verification check:** Can each microservice be tested, deployed, scaled, and have its internal database schema changed independently without coordinated releases, Sagas on every flow, or shared domain JARs/packages?

### Engineering Trade-Offs

- **Choreography vs. Localized Orchestration Service inside Microservices?** Choreography maximizes decoupling, parallelism, and performance for simple flows, but degrades into messy Front Controllers and fragile error recovery in complex workflows. A localized Orchestrator concentrates state and error handling cleanly at the cost of tighter coupling and a potential scaling bottleneck.
- **Strict Database-per-Service vs. Narrow Shared Bounded-Context DB (<=5–6 services)?** Strict DB-per-service maximizes polyglot choice, change control, and fault isolation, but forces network calls or replication for cross-service queries. Sharing one schema among 2–6 tightly related services (e.g., payment subtypes) avoids distributed joins while modestly increasing coordinated schema-change risk.

### Microservices vs. Event-Driven vs. Orchestration-Driven SOA

| Dimension | Microservices (Ch. 18) | Event-Driven (Ch. 15) | Orchestration SOA (Ch. 17) |
| --- | --- | --- | --- |
| Core Philosophy | Share-nothing Bounded Contexts (duplication > coupling) | Async decoupled event propagation | Maximum enterprise-wide reuse via ESB |
| Data Topology | Mandatory DB-per-service (max 5–6 in rare shared BC) | Monolithic, Domain, or Dedicated DBs | Shared monolithic / few relational DBs |
| Engineering (Maint/Test/Deploy/Evol) | 5★ / 5★ / 5★ / 5★ | 4★ / 2★ / 3★ / 5★ | 1★ / 1★ / 1★ / 1★ |
| Responsiveness / Scale / Fault Tol. | 2★ / 5★ / 5★ | 5★ / 5★ / 5★ | 2★ / 4★ / 3★ |
| Cost & Simplicity | $$$$$ / 1★ | $$$$ / 1★ | $$$$ / 1★ |

### Anti-Patterns & AI-Era Traps

- Grains of Sand: slicing services so finely that every user action triggers a storm of synchronous inter-service hops.
- Shared Monolithic DB under 50 Microservices: destroying bounded contexts, connection pools, and independent deployability.
- LLM trap: Putting domain orchestration logic inside the API Gateway or generating shared `common-models` packages imported by every microservice.

### Big-Picture Connections

- **arch-hard-parts** (8 Saga patterns, service granularity & operational data replication): SAHP Ch. 7–12 is the direct deep-dive continuation of Ch. 18's granularity, data ownership, and Saga patterns.
- **fundamentos-arq** (Sidecar/Service Mesh & Hexagonal Architecture (Ch. 20)): Ch. 20 formalizes Ch. 18's Sidecar and Service Mesh as an orthogonal-coupling reuse pattern superseding literal Hexagonal DB adapters in microservices.

