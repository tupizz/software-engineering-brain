# Reference Chapters for `distributed-reuse-patterns`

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

