# Reference Chapters for `sahp-service-granularity-reuse`

## Ch. 7: Service Granularity

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** I · Pulling Things Apart
- **Pages:** pp. 185–216 (PDF pp. 203–234)
- **Focus:** Disintegrators vs. Integrators
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#service-granularity

> **Core idea:** Modularity is breaking a system apart; granularity is choosing the right size of each piece—and 'single responsibility' is far too subjective to decide alone. Finding optimal service size requires balancing six Granularity Disintegrators against four Granularity Integrators and negotiating the resulting trade-off statements directly with business stakeholders.

### Section-by-Section Map

- **7.1 · Modularity vs. Granularity & Objective Size Signals:** Most distributed-system pain stems from wrong granularity, not modularity. Because 'micro' and the Single Responsibility Principle invite endless opinion wars (is Notification 1 service or 3 services for SMS/Email/Letter?), architects measure size via code statements and public entrypoints—and ground every split/merge debate in Disintegrators vs. Integrators (Figure 7-1).
  - Not every part of a distributed architecture needs to be a tiny microservice.
  - Never split solely on subjective interpretations of 'single responsibility.'
  - Equilibrium between disintegrators and integrators determines right-sized granularity.
- **7.2 · The Six Granularity Disintegrators (When to Break Apart):** Six forces push toward smaller services: (1) Service Scope & Function—weak cohesion / doing unrelated things (Customer Profile + Preferences + Comments); (2) Code Volatility (volatility-based decomposition)—isolating high-churn areas (e.g., Postal Letter changing weekly vs. SMS/Email every 6 months); (3) Scalability & Throughput—extreme load divergence (SMS 220k/min vs. Email 500/min vs. Letter 1/min); (4) Fault Tolerance—isolating crash-prone modules (e.g., OOM in Email) while checking 'leftover cohesion' so you don't create awkward 'Non-Email' services; (5) Security—restricting access paths to PCI/PII operations like credit cards separately from basic profile reads; (6) Extensibility—isolating planned, recurring additions like new payment methods (ApplePay, Reward Points) once an expansion pattern is confirmed.
  - Always check 'leftover cohesion': if the remaining combined service is impossible to name cleanly ('SMS-Letter Service'), split cleanly into 3 cohesive services.
  - Verify volatility and throughput from version-control logs and production telemetry rather than guessing.
  - Apply Extensibility only when ongoing contextual additions are confirmed, not speculative.
- **7.3 · The Four Granularity Integrators (When to Keep Together):** Four forces pull services back together: (1) Database Transactions—when an atomic ACID unit of work is mandatory (e.g., Profile + Password creation/deletion without orphan records); (2) Workflow & Choreography—excessive synchronous east-west calls ruin fault tolerance (transitive SPOF), latency (5 hops x 300ms = 1,500ms), and partial-commit integrity (keep separate if ~70% atomic / 30% non-critical workflow; consolidate if reversed or latency-critical); (3) Shared Code—when >40% of domain code is shared, changes frequently, or bug fixes cannot be versioned independently; (4) Data Relationships—the strongest integrator with the fewest workarounds: when split services constantly cross-read each other's owned tables (Service B needs Table 5, Service C needs Table 3), consolidate them.
  - Data Relationships is the hardest integrator to bypass because reorganizing entity relationships solely to split services is rarely viable.
  - If split services must synchronously talk to each other on every call, splitting buys you ZERO fault tolerance.
  - Cross-cutting infra shared code (logging, auth) is NOT a granularity integrator; high-churn shared domain code IS.
- **7.4 · Sysops Squad Sagas: Ticket Assignment & Customer Registration Granularity:** Two rich negotiation stories demonstrate trade-off facilitation in action. First, Ticket Assignment (changes 2–3x/month) vs. Ticket Routing (stable): because failed routing forces immediate reassignment in a tight synchronous loop with identical scale, Addison consolidates them into 1 service with 3 clean internal namespaces (assignment, routing, shared)—resolving volatility via internal modularity. Second, Customer Registration (Profile, Credit Card, Password, Products): Parker insists on strict all-or-nothing ACID registration while Security (Sam) wants isolated access to PCI/password ops. Austen facilitates a design-vs-architecture compromise: keep 1 consolidated Customer Service for ACID transactions, and satisfy security via double-check Tortoise security libraries in both API Gateway and Service Mesh.
  - Phrase trade-offs as clear business questions ('Which matters more here: ACID integrity or isolated PCI deployment?').
  - Sometimes a design-level control (internal namespaces, API/mesh security libraries) mitigates a disintegrator so you can preserve an essential integrator.

### Theoretical Foundation

The most destructive myth in microservices adoption is that 'smaller is always better'—invoking Robert Martin's Single Responsibility Principle without objective metrics. Because responsibility scope is inherently fractal (notifying customers vs. sending SMS vs. formatting SMS headers), opinion-driven splitting creates nanoservices crippled by distributed transactions, cascading timeouts, and 1.5-second multi-hop latencies. Granularity must therefore be treated as a force-equilibrium problem between six Disintegrators (scope/function, code volatility, scalability/throughput, fault tolerance, security, extensibility) and four Integrators (database transactions, workflow/choreography, shared domain code, data relationships).

Crucially, architects must inspect hidden interactions between forces. Splitting a service for Fault Tolerance fails completely if the resulting pieces remain synchronously coupled via Workflow. Splitting for Fault Tolerance on a single unstable capability (e.g., Email) can also destroy cohesion in the leftover bundle ('SMS + Postal Letter'), forcing a cleaner 3-way split. Conversely, Data Relationships act as architectural gravity: if Service B and Service C constantly require cross-reads of each other's owned tables, splitting them simply trades cheap local SQL joins for fragile bidirectional network chatter.

Resolving deadlocks between strong disintegrators and strong integrators is an architect's highest-leverage facilitation skill. By framing concise trade-off statements for business sponsors and security leads—and knowing when design-level mitigations (such as internal component namespaces or gateway+mesh security libraries) satisfy a concern without paying for a network split—architects avoid dogmatism and arrive at defensible, right-sized service boundaries.

### Principles & Heuristics

- **Balance Disintegrators Against Integrators Before Splitting:** Require at least one quantified Disintegrator (volatility, throughput, fault isolation, security, confirmed extensibility) to outweigh all four Integrators before splitting any service. *(Prevents subjective SRP nanoservices that destroy ACID transactions, latency, and fault tolerance.)*
- **Check Leftover Cohesion & Design-Level Mitigations:** Whenever extracting a piece, verify the remaining service still has a crisp cohesive name; whenever an integrator blocks splitting, check if internal namespaces or security libraries mitigate the disintegrator. *(Avoids incoherent 'Other/Misc' services and lets teams preserve critical ACID/workflow integrity without ignoring volatility or security.)*

### Inspected Diagrams & Visual Models

#### Figure 7-1 (p. 206) — Service Granularity Balance: Disintegrators vs. Integrators

- **What it shows:** A two-column opposing force diagram (PDF p. 206) pitting the 6 Granularity Disintegrators on the left (pushing toward smaller services) against the 4 Granularity Integrators on the right (pulling back into larger consolidated services).
- **Key insight:** Optimal service size is never fixed—it sits at the exact equilibrium point where disintegrator gains stop outweighing integrator penalties for that specific domain.

```text
  DISINTEGRATORS (Break Apart ->)         INTEGRATORS (<- Put Back Together)
  +-----------------------------+         +--------------------------------+
  | 1. Service Scope & Function |         | 1. Database Transactions (ACID)|
  | 2. Code Volatility          |   <=>   | 2. Workflow & Choreography     |
  | 3. Scalability & Throughput |  TRADE  | 3. Shared Domain Code (>40%)   |
  | 4. Fault Tolerance          |   OFF   | 4. Data Relationships (joins)  |
  | 5. Security Access          |         +--------------------------------+
  | 6. Confirmed Extensibility  |
  +-----------------------------+
```

### Worked Practical Examples

#### Stakeholder Trade-Off Matrix for Customer Registration Granularity

- **Scenario:** Developers debate splitting Customer Registration (Profile, Credit Card, Password, Products) into 1 service, 2 services (Profile + Secure), or 4 services.
- **Implementation:** Map the forces explicitly with Product Owner (Parker) and Security (Sam): Disintegrator = PCI/PII access isolation; Integrator = non-negotiable ACID all-or-nothing registration/unsubscribe. Resolve with 1 consolidated service + Tortoise double-check security libraries at API Gateway & Service Mesh, captured in an ADR.

```text
GRANULARITY TRADE-OFF STATEMENT (Facilitating PO + Security)
  Question: "Splitting Customer into Profile + Secure isolates PCI/password endpoints,
             but breaks all-or-nothing ACID registration/unsubscribe. Which dominates?"
  PO Verdict:       "Zero orphaned customer records without payment/password—ever." (ACID wins)
  Security Verdict: "If Tortoise enforces authz at BOTH API Gateway & Service Mesh + DB
                     encryption/tokenization, 1 service is acceptable."

RESULTING ARCHITECTURE (1 Consolidated Customer Service):
  [API Gateway + Tortoise] --> [Service Mesh + Tortoise] --> [Customer Service]
                                                              ├── .profile
                                                              ├── .payment (tokenized)
                                                              ├── .security (encrypted)
                                                              └── .products
                                                                    |
                                                             [ACID Customer DB]
```

- **Outcome:** Eliminates fragile 4-service registration sagas while meeting strict PCI/PII access controls through design-level defense in depth.

### How to Apply

1. Measure baseline statements, public entrypoints, git commit volatility, per-operation throughput, and table read/write matrices for the candidate domain service.
2. Score all 6 Granularity Disintegrators with concrete data (never gut feelings).
3. Score all 4 Granularity Integrators—paying special attention to ACID boundaries, % of multi-service workflow requests, shared domain code %, and cross-table read loops.
4. Formulate a crisp 2-sentence trade-off statement pitting the strongest Disintegrator against the strongest Integrator.
5. Facilitate a decision with Product Owner / Security / Ops, explore design-level mitigations, and record the final granularity boundary in an ADR.

- **Where to use:** Deciding whether to decompose a coarse-grained domain service into finer microservices or consolidate chatty/fragile microservices back into a coarser service.
- **When to avoid:** Avoid endlessly re-splitting services purely for ideological purity ('every table gets a microservice') when telemetry shows uniform scale, low volatility, and tight transactional workflows.
- **Verification check:** Every service split or merge is backed by an ADR naming the decisive Disintegrator(s) and Integrator(s), with >=70% atomic requests or explicit async decoupling for workflows.

### Engineering Trade-Offs

- **Volatility Isolation vs. Tight Synchronous Workflow (Ticket Assignment & Routing)** Splitting volatile assignment algorithms from stable routing shrinks deployment scope for algorithm tweaks, but forces tight synchronous retry loops whenever routing fails—degrading performance, error handling, and fault tolerance. Consolidating with separate internal namespaces yields the least worst trade-off.
- **Architectural Security Isolation vs. ACID Transactionality (Customer Registration)** Dedicated PCI/password services isolate access at the network boundary, but sacrifice single-unit ACID registration. A consolidated service preserves ACID guarantees and relies on layered design controls (encryption, tokenization, gateway + service mesh authorization).

### Granularity Disintegrators vs. Granularity Integrators Decision Guide

| Force Type | Driver | Diagnostic Question / Threshold | Architectural Signal |
| --- | --- | --- | --- |
| Disintegrator | Service Scope & Function | Is cohesion weak or statement/entrypoint count huge? | Split unrelated sub-domains (verify leftover cohesion) |
| Disintegrator | Code Volatility | Does one area change weekly while peers change every 6 months? | Isolate volatile code to reduce testing & deploy risk |
| Disintegrator | Scalability & Throughput | Do functions differ by orders of magnitude (e.g., 220k vs. 1/min)? | Split to avoid over-scaling idle code and improve MTTS |
| Disintegrator | Fault Tolerance | Does one crash-prone capability kill critical operations? | Split (if callers are async) so faults stay contained |
| Disintegrator | Security | Do PCI/PII endpoints need stricter access isolation? | Split OR mitigate via Gateway + Mesh security libraries |
| Disintegrator | Extensibility | Is a pattern of new contexts (e.g., payment types) confirmed? | Split per pluggable context to avoid retesting existing ones |
| Integrator | Database Transactions | Is an atomic all-or-nothing ACID unit of work mandatory? | Keep consolidated to avoid error-prone compensating sagas |
| Integrator | Workflow & Choreography | Do >30% (or latency-critical) requests require multi-hop chatter? | Consolidate to restore latency, integrity & fault tolerance |
| Integrator | Shared Domain Code | Is >40% domain code shared, high-churn, or unversionable? | Consolidate to avoid lockstep multi-service redeployments |
| Integrator | Data Relationships | Do split services constantly cross-read each other's owned tables? | Consolidate—strongest integrator with fewest workarounds |

### Anti-Patterns & AI-Era Traps

- Microservices Dogmatism ('Micro Means Small'): Breaking every entity or verb into its own service based solely on subjective SRP.
- Awkward Residual Services: Extracting one failing module (Email) and leaving behind an incoherent 'Non-Email / SMS-Letter Service'.
- Speculative Extensibility Splitting: Pre-splitting services for hypothetical future variants that never materialize.
- LLM Trap — Entity-Per-Microservice Generation: When asked to design a microservices architecture from a PRD, LLMs reflexively map every noun/table (User, Profile, Address, Preference, Billing) to its own service, ignoring ACID registration boundaries and bidirectional data relationships.

### Big-Picture Connections

- **philosophy-design** (Deep Modules vs. Over-Fragmented Shallow Modules): Ousterhout warns that splitting classes too finely multiplies interface complexity; SAHP proves the exact same principle at distributed service granularity via Integrators.
- **fundamentos-arq** (Microservices Granularity & Bounded Contexts): Deepens FSA2's Microservices chapter by providing the full 6-vs-4 analytical rubric and stakeholder trade-off phrasing.

---

## Ch. 8: Reuse Patterns

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** II · Putting Things Back Together
- **Pages:** pp. 219–248 (PDF pp. 237–266)
- **Focus:** Distributed Reuse & Sidecar Mesh
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#reuse-patterns

> **Core idea:** Reuse is discovered via abstraction, but only succeeds when operationalized by a slow rate of change. Across distributed services, architects choose among four orthogonal reuse patterns—Code Replication, Shared Library, Shared Service, and Sidecars/Service Mesh—trading compile-time coupling and versioning churn against runtime latency, scalability, and fault tolerance.

### Section-by-Section Map

- **8.1 · Code Replication & Shared Libraries (Granularity & Versioning):** Code Replication copies shared files into each service repo (WET vs. DRY): it preserves bounded contexts with zero sharing, suitable ONLY for tiny, static, bug-free marker code (like @ServiceEntrypoint annotations) or initial monolith utility forking. Shared Libraries (JAR/DLL/NPM) bind common code at compile time with zero runtime latency or fault-tolerance penalty, ideal for homogeneous stacks with low-to-moderate churn. Prefer fine-grained functionally partitioned libraries over giant 'SharedStuff.jar' monoliths (favoring change control over dependency management), ALWAYS version libraries, use custom per-library deprecation cadences (rather than global rules that cause churn), and NEVER pin 'LATEST'—as 'versioning is simple' is the ninth fallacy of distributed computing.
  - Avoid coarse-grained 'SharedStuff' libraries; split into functional libraries (e.g., Security, Formatters) to shrink retest scope.
  - Never use LATEST in service dependencies—emergency hotfixes can silently pull breaking library changes.
  - Shared libraries break down in polyglot environments (requiring duplicate implementations per language).
- **8.2 · Shared Services (Composition, Runtime Risk & Operational Costs):** Shared Services deploy shared functionality (using composition, never inheritance) as an independent remote service—ideal for polyglot stacks and high-volatility business logic where deploying changes without redeploying callers is vital. However, every trade-off flips sharply: changes occur at runtime (risking immediate systemic outages), API/multi-protocol versioning is hard, remote hops add network and security latency, the shared service must scale alongside every caller, and if it crashes, all dependent services fail.
  - Use Shared Services for polyglot stacks or high-churn logic—never for stable, low-churn code in homogeneous stacks.
  - Shared services introduce runtime change risk, network/security latency, coupled scaling, and SPOF fault-tolerance risk.
  - In Sysops Squad, checking git history revealed shared Ticketing DB logic was actually low-churn—so Addison chose a Shared DLL over Taylen's Shared Ticket Data Service.
- **8.3 · Sidecars, Service Mesh & Orthogonal Coupling:** Inspired by Alistair Cockburn's Hexagonal Architecture (Ports & Adapters), the Sidecar pattern isolates orthogonal operational coupling—monitoring, logging, service discovery, authn/authz, circuit breakers—outside domain code into an attached component managed centrally or collaboratively. Connecting sidecars across all services forms a Service Mesh (Figure 8-15), enabling unified operational control and upgrades across polyglot services. Crucially, NEVER place domain entities (like Address or Customer) or minority utilities (<50% of teams, like Sysops Squad's JSONtoXML library) inside the sidecar.
  - Sidecars act as an architectural Decorator pattern for cross-cutting operational coupling.
  - Keep domain models strictly out of sidecars; domain coupling belongs in explicit contracts.
  - Only add utilities to the sidecar if a clear majority of teams need them and the footprint stays lean.
- **8.4 · When Does Code Reuse Actually Add Value? (Rate of Change & Platforms):** Early enterprise SOA tried to unify every division's view of 'Customer' into one centralized CustomerService (Figures 8-16 and 8-17), creating bloated god-models and extreme brittleness where any tweak rippled across the entire enterprise. The core lesson: 'Reuse is derived via abstraction but operationalized by slow rate of change.' OSes, open-source frameworks, and well-encapsulated Platforms (exposing stable, loosely coupled APIs over rapidly changing internals) succeed as reuse targets; fast-changing internal domain code makes a terrible coupling target.
  - Reuse = Abstraction + Slow Rate of Change.
  - In microservices, 'duplication is preferable to coupling' for fast-changing domain representations.
  - Build Platforms with stable, encapsulated APIs to absorb internal change without breaking enterprise callers.

### Theoretical Foundation

Code reuse shifts from trivial in monoliths to treacherous in distributed architectures because every reuse mechanism introduces a distinct flavor of coupling. Slogans like 'DRY everywhere' or 'reuse is abuse (WET)' both fail because they ignore the decisive variable uncovered by decades of SOA failures: rate of change. While abstraction identifies shared concepts, only slow rate of change makes coupling to a shared asset economically safe. Centralizing volatile domain concepts (like an enterprise-wide Customer service serving 10 divisions) produces bloated contracts and cascading breakage.

Architects therefore match four reuse patterns to volatility, stack homogeneity, and coupling type. Code Replication eliminates coupling altogether for tiny, immutable metadata or marker code. Shared Libraries deliver compile-time safety, zero network overhead, and versioned agility for homogeneous stacks with low-to-moderate churn—provided libraries stay fine-grained, explicitly versioned, and never pinned to LATEST. Shared Services accommodate polyglot stacks and high-volatility logic at the heavy price of runtime change risk, network/security latency, coupled scaling, and fault-tolerance exposure.

Finally, cross-cutting operational capabilities (logging, observability, authn/authz, circuit breaking, service discovery) cut orthogonally across every domain bounded context. Placing them inside Sidecars connected via a Service Mesh isolates operational plumbing from domain logic without bloating domain repositories—provided strict governance prevents teams from stuffing domain entities or niche utilities into the sidecar.

### Principles & Heuristics

- **Reuse Requires Abstraction Plus Slow Rate of Change:** Audit git commit history to measure actual rate of change before centralizing code into a shared library or shared service; prefer duplication over coupling for volatile domain models. *(Coupling many services to a volatile shared asset creates systemic brittleness and synchronized deployment bottlenecks.)*
- **Restrict Sidecars Strictly to Orthogonal Operational Concerns:** Use Sidecars and Service Meshes exclusively for universal operational plumbing (logging, monitoring, auth, discovery, resiliency)—never for domain classes or minority utilities. *(Prevents sidecar bloat and preserves bounded-context domain decoupling across service teams.)*

### Inspected Diagrams & Visual Models

#### Figure 8-15 (p. 256) — Sidecar Pattern Forming an Operational Service Mesh

- **What it shows:** A grid of microservices (PDF p. 256), each split into a green domain box and an attached blue operational sidecar box; yellow operational mesh lines interconnect all blue sidecars into a unified control plane for monitoring, logging, auth, and resiliency.
- **Key insight:** Sidecars solve orthogonal coupling cleanly: domain teams own the green boxes independently while platform/infrastructure teams govern the blue mesh consistently.

```text
+---------+---------+     +---------+---------+     +---------+---------+
| Domain  | Sidecar |=====| Domain  | Sidecar |=====| Domain  | Sidecar |
| Service | (Log/   |  M  | Service | (Log/   |  M  | Service | (Log/   |
|   A     |  Auth/  |  E  |   B     |  Auth/  |  E  |   C     |  Auth/  |
|         |  Metric)|  S  |         |  Metric)|  S  |         |  Metric)|
+---------+----+----+  H  +---------+----+----+  H  +---------+----+----+
               |                         |                         |
               +=========================+=========================+
                      [ Unified Service Mesh Control Plane ]
```

### Worked Practical Examples

#### Hypothesis-Driven Choice: Shared Library vs. Shared Data Service for Ticketing

- **Scenario:** Ticket Creation (customer-facing), Ticket Assignment, and Ticket Completion share common database query/update logic on the Ticketing data domain. Taylen pushes for a Shared Ticket Data Service; Skyler wants a Shared DLL.
- **Implementation:** Addison runs a hypothesis test ('Assume Shared Data Service is best') and checks git repo commit history: the shared DB code rarely changes, the stack is homogeneous (.NET), and customer-facing Ticket Creation cannot afford extra remote latency or SPOF risk. Result: versioned Shared DLL + ADR.

```text
REUSE DECISION SCORECARD — SYSOPS TICKETING SHARED DB LOGIC
  1. Language stack:       Homogeneous (.NET)       -> Favors Shared Library
  2. Actual git churn:     Low / Stable (verified!) -> Favors Shared Library
  3. Customer-facing SLA:  Latency & Uptime critical-> Penalizes Shared Service
  4. Versioning safety:    Compile-time semver DLL  -> Beats risky runtime endpoint

ADR Decision: Versioned Shared Library (Ticketing.Data.dll v1.x, NEVER 'LATEST').
Consequence:  All 3 ticketing services manage own connection pools & retest on upgrades.
```

- **Outcome:** Eliminates remote network/security latency, coupled scaling, and SPOF risk on customer-facing Ticket Creation while preserving safe compile-time versioning.

### How to Apply

1. Classify the shared capability: orthogonal operational plumbing (logging, auth, metrics) vs. business domain logic.
2. Route universal operational plumbing (>50% of services) to a Sidecar / Service Mesh governed by a platform team.
3. For domain code, check git commit history for actual rate of change and verify whether consumers are homogeneous or polyglot.
4. Select Code Replication (tiny immutable markers), fine-grained versioned Shared Libraries (homogeneous, low-to-moderate churn), or Shared Services (polyglot or high-churn logic where runtime trade-offs are acceptable).
5. Enforce explicit semantic versions (banning LATEST) and custom per-library deprecation policies.

- **Where to use:** Whenever two or more distributed services need shared domain rules, data-access helpers, or uniform operational observability and security.
- **When to avoid:** Avoid creating centralized enterprise 'god services' (like a single CustomerService across all divisions) or giant coarse-grained 'Common.jar' libraries.
- **Verification check:** Zero services pin LATEST library versions, sidecars contain zero domain entities, and every shared library/service choice has git volatility evidence documented in an ADR.

### Engineering Trade-Offs

- **Fine-Grained vs. Coarse-Grained Shared Libraries** Coarse-grained libraries simplify dependency lists (1 package) but force every service to retest and redeploy whenever any unrelated helper changes. Fine-grained functional libraries isolate change control at the cost of a richer dependency matrix—usually the better trade-off.
- **Shared Library vs. Shared Service** Shared libraries give compile-time safety, zero latency/SPOF, and clean versioning, but fail across polyglot stacks and require consumer redeployments on updates. Shared services shine in polyglot and high-churn scenarios, but introduce runtime outage risk, latency, coupled scaling, and messy endpoint versioning.

### Distributed Reuse Patterns Comparison (Chapter 8)

| Reuse Pattern | Best Fit | Key Advantages | Key Disadvantages |
| --- | --- | --- | --- |
| Code Replication | Tiny immutable markers/annotations; one-off static utilities | Preserves bounded context; zero coupling | Hard to propagate bug fixes; inconsistency; no versioning |
| Shared Library | Homogeneous stack, low-to-moderate churn domain/helper code | Compile-time safety, clean semver, zero runtime latency/SPOF | Polyglot duplication; dependency matrix & deprecation overhead |
| Shared Service | Polyglot stack and/or high-churn logic via composition | No polyglot duplication; isolates frequent changes without caller deploys | Runtime breakage risk; network/security latency; coupled scale & SPOF |
| Sidecar & Service Mesh | Orthogonal operational concerns (logging, auth, metrics, discovery) | Consistent infra governance across services; decoupled from domain | Must build/maintain per platform; risk of sidecar bloat if abused |

### Anti-Patterns & AI-Era Traps

- The 'SharedStuff.jar' God Library: Dumping all utilities, DTOs, and domain helpers into one coarse library so every minor change triggers full-fleet redeploys.
- Pinning LATEST Dependency Versions: Causing surprise breaking changes during urgent production hotfixes.
- Enterprise Centralized Domain God Service: Forcing every business division onto one shared CustomerService that becomes brittle and bloated.
- LLM Trap — Putting Domain Logic or Shared DTOs in Sidecars/Common Packages: AI agents often 'DRY up' microservices by extracting a shared-models package imported by all services, coupling independent bounded contexts into a distributed monolith.

### Big-Picture Connections

- **pragmatic-programmer** (DRY Principle Nuance (Knowledge vs. Code Duplication)): Clarifies Pragmatic Programmer's DRY rule in distributed systems: naive code-level DRY across bounded contexts creates destructive coupling; rate of change governs when reuse pays off.
- **fundamentos-arq** (Service Mesh, Sidecars & Microservices Operational Patterns): Expands FSA2's Microservices sidecar topology by framing it as an orthogonal reuse pattern alongside replication, libraries, and shared services.

