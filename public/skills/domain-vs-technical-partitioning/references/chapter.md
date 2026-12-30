# Reference Chapters for `domain-vs-technical-partitioning`

## Ch. 8: Component-Based Thinking

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** I · Foundations
- **Pages:** pp. 182–215
- **Focus:** Logical Components & Demeter
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#component-based-thinking

> **Core idea:** Architects see systems at the level of logical components—manifested as leaf directories or namespaces—discovered iteratively via Workflow or Actor/Action modeling (avoiding the Entity Trap), refined by cohesion and architectural characteristics, and decoupled via the Law of Demeter before mapping to a physical architecture.

### Section-by-Section Map

- **8.1 · Logical Components vs. Physical Architecture:** Like rooms in a house floor plan, logical components are the primary functional building blocks of a system, physically manifested in source code as leaf directories or namespaces (e.g., order_entry/ordering/payment). Logical architecture shows components, interactions, actors, and conceptual data repositories independent of physical deployment; Physical architecture shows UIs, databases, services, and network topology. Skipping logical architecture leaves developers with no structural guide for organizing code.
  - Inspecting leaf directories/namespaces reveals a codebase's true logical architecture.
  - Always design the logical architecture BEFORE committing to a physical style (monolith vs. microservices).
  - Logical architecture answers 'what the system does and how behavior is partitioned'; physical architecture answers 'how it deploys and runs'.
- **8.2 · Iterative Component Identification: Workflow, Actor/Action, and the Entity Trap:** Figure 8-6 defines a continuous five-step loop: (1) identify initial core components ('empty buckets'—best guesses), (2) assign user stories/requirements, (3) analyze roles & responsibility statements (spotting conjunction smells like 'and', 'also', 'in addition' that reveal overgrown components), (4) analyze architectural characteristics, and (5) refactor/add components. Two productive discovery methods—Workflow approach (happy-path steps) and Actor/Action approach (user + system actor actions)—contrast sharply with the Entity Trap antipattern (CustomerManager, OrderManager, Handler, Processor, Engine), which produces ambiguous dumping-ground components.
  - Avoid component suffixes like Manager, Supervisor, Controller, Handler, Engine, or Processor—they signal the Entity Trap.
  - If a system is pure entity CRUD with no complex behavior, it needs a CRUD/low-code framework rather than custom component architecture.
  - Conjunction-heavy role statements ('validates AND displays AND charges AND adjusts inventory AND emails') prove a component needs splitting.
- **8.3 · Component Coupling, Temporal Coupling, and the Law of Demeter:** Component coupling encompasses static coupling (Afferent Ca / fan-in and Efferent Ce / fan-out) and hard-to-detect temporal coupling (order/transaction dependencies such as OrderPlacement running before OrderShipment). Applying the Law of Demeter (Principle of Least Knowledge)—each component should have minimal knowledge of other components—decouples over-knowing hubs like OrderPlacement by delegating downstream stock-reordering and pricing knowledge to InventoryManagement, noting that Demeter often redistributes coupling rather than erasing it entirely.
  - Components can be coupled even without calling each other directly (via shared data or temporal sequencing).
  - More knowledge inside a component equals tighter coupling; push specialized downstream knowledge to the component that owns the trigger.
  - The Going, Going, Gone (GGG) case study shows how analyzing architecture characteristics splits a functionally unified Bid Capture component into Bid Capture (thousands of bidders, high elasticity) and Auctioneer Capture (single live auctioneer, ultra-high reliability/availability).

### Theoretical Foundation

Component-based thinking bridges high-level business capabilities and actual repository directory structures. When architects skip logical component design and jump directly to physical service diagrams, code ends up scattered across arbitrary packages with blurry ownership. Treating leaf directories or namespaces as the physical embodiment of logical components ensures that architecture remains visible directly in the filesystem.

Discovering components is inherently iterative because architects know the least about a system at the start. Treating initial components as 'empty buckets' derived from Workflows or Actor/Actions prevents analysis paralysis, while filling them with real user stories naturally exposes missing cross-cutting components (like Customer Notification) and bloated hubs revealed by conjunction-heavy responsibility descriptions.

Crucially, functional cohesion alone is not enough to finalize component boundaries. As the Going, Going, Gone auction case study demonstrates, two actions that look identical functionally (capturing bids from online bidders vs. capturing live floor bids from the auctioneer) can possess radically incompatible architectural characteristics—requiring a structural split so neither compromises the other.

### Principles & Heuristics

- **Logical Before Physical Architecture:** Define logical components, responsibilities, and interactions independently before deciding whether to deploy them as a monolith or distributed services. *(Logical boundaries organize source code cleanly regardless of deployment topology and make future physical migration vastly cheaper.)*
- **Avoid the Entity Trap:** Discover components from workflows and actor actions—never by wrapping database nouns in '*Manager' or '*Handler' classes. *(Entity-named components become low-cohesion dumping grounds for every feature touching that noun.)*

### Inspected Diagrams & Visual Models

#### Figure 8-6 (p. 189) — The Component Identification and Refactoring Cycle

- **What it shows:** A process diagram starting with 'Identify initial core components' feeding into a continuous 4-step clockwise loop: 'Assign user stories to components' -> 'Analyze roles and responsibility statements' -> 'Analyze architecture characteristics' -> 'Refactor or add components as needed' -> back to 'Assign user stories'.
- **Key insight:** Component boundaries are never finished upfront—they co-evolve continuously as new user stories arrive and as architectural characteristics expose hidden scaling or reliability splits.

```text
                              +-----------------------------+
                              | Analyze roles &             |
                         +--->| responsibility statements   |---+
                         |    +-----------------------------+   |
                         |                                      v
+------------------+   +------------------+           +------------------+
| Identify initial |-->| Assign user      |           | Analyze arch.    |
| core components  |   | stories to comps |           | characteristics  |
+------------------+   +------------------+           +------------------+
                         ^                                      |
                         |    +-----------------------------+   |
                         +----| Refactor or add components  |<--+
                              | as needed                   |
                              +-----------------------------+
```

### Worked Practical Examples

#### Going, Going, Gone (GGG): Splitting Bid Capture by Architecture Characteristics

- **Scenario:** Using Actor/Action modeling for the live online auction system GGG, the architect initially creates one Bid Capture component handling bids from both online Bidders and the live Auctioneer.
- **Implementation:** In Step 4 of the component cycle (Analyzing Architecture Characteristics), the architect observes that Bidders require massive elasticity/scalability (thousands of bursts) whereas the single Auctioneer requires extreme reliability and availability (a dropped auctioneer connection halts the entire live auction). Bid Capture is split into Bid Capture (bidders) and Auctioneer Capture (auctioneer), both feeding Bid Streamer and Bid Tracker.

```text
BEFORE (Functional Cohesion Only):
  [Bidders (1000s)] ---\ 
                        +---> [Bid Capture] ---> [Bid Tracker] & [Bid Streamer]
  [Auctioneer (1)]  ---/

AFTER (Refactored by Architecture Characteristics):
  [Bidders (1000s)] ---> [Bid Capture]         (High Elasticity/Scale)
                              |---\ 
                              |    +---> [Bid Tracker] (unifies both streams)
                              |---/ 
  [Auctioneer (1)]  ---> [Auctioneer Capture]  (Ultra-High Reliability/Uptime)
                              +--------> [Bid Streamer]
```

- **Outcome:** Heavy online bidding spikes can scale or shed load independently without ever jeopardizing the live auctioneer's mission-critical connection.

### How to Apply

1. Pick Workflow modeling (for linear business pipelines) or Actor/Action modeling (for multi-role systems) to create initial empty-bucket components.
2. Map leaf namespaces/directories 1-to-1 with logical components (e.g., src/order/placement, src/order/fulfillment).
3. Write a 1–2 sentence responsibility statement per component; split any component whose statement chains multiple 'and/also/in addition' clauses.
4. Run the architecture characteristics check (like GGG) and apply the Law of Demeter to delegate excessive orchestration knowledge out of hub components.

- **Where to use:** Structuring new codebases, decomposing monoliths into modular domains, and refactoring overgrown God modules.
- **When to avoid:** Avoid designing elaborate component hierarchies for pure CRUD admin panels better served by generated scaffolds.
- **Verification check:** Does every leaf directory represent one crisp behavioral component free of '*Manager/*Handler' dumping grounds, with a single-clause responsibility statement?

### Engineering Trade-Offs

- **Workflow approach vs. Actor/Action approach for discovering initial components?** Workflow modeling is fast and intuitive for end-to-end processing pipelines (like order fulfillment) and tends to produce fewer initial components. Actor/Action works better for multi-role systems with distinct personas and automated system jobs, producing a broader initial map.
- **Applying Law of Demeter to decouple an entry-point component vs. centralizing orchestration?** Delegating stock-reordering and pricing adjustments to InventoryManagement reduces OrderPlacement's efferent coupling, making checkout simpler to change—but increases InventoryManagement's coupling and spreads workflow visibility across components.

### Component Discovery Approaches Compared

| Approach | Starting Lens | Typical Output | Strength | Risk / Anti-Pattern |
| --- | --- | --- | --- | --- |
| Workflow | Main happy-path business steps | Compact set of process-stage components | Fast even before full specs exist | May miss secondary admin/system actors |
| Actor / Action | Roles (users + System) and their actions | Richer, more granular component set | Excels for multi-persona systems (like GGG) | Can over-fragment if every action gets a component |
| Entity Trap (Avoid) | Database nouns (Customer, Order, Item) | *Manager / *Handler / *Engine blobs | Only suitable for trivial pure-CRUD apps | Low cohesion, vague names, kitchen-sink growth |

### Anti-Patterns & AI-Era Traps

- Entity Trap: creating OrderManager, CustomerHandler, and ItemEngine dumping grounds instead of behavioral components.
- Skipping logical architecture and jumping straight to physical microservice/database diagrams.
- LLM trap: Asking an AI coding tool to scaffold a backend and accepting default `UserManager`/`OrderService` entity blobs without decomposing by workflow and architectural characteristics.

### Big-Picture Connections

- **arch-hard-parts** (Component-based decomposition patterns): SAHP's monolith-to-distributed decomposition pipeline directly extends Ch. 8's logical component identification and refactoring loop.
- **pragmatic-programmer** (Decoupling & Law of Demeter (Tell, Don't Ask)): Both books champion the Law of Demeter to prevent components from accumulating intimate knowledge of distant neighbors.

---

## Ch. 9: Foundations

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** II · Architecture Styles
- **Pages:** pp. 217–250
- **Focus:** Partitioning, Fallacies & Teams
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#architecture-styles-foundations

> **Core idea:** Architecture styles define component topology, physical deployment, communication, and data topology—shaped fundamentally by top-level partitioning (technical vs. domain), the 8+3 fallacies of distributed computing, and Conway's Law / Team Topologies.

### Section-by-Section Map

- **9.1 · Styles vs. Patterns & Fundamental Patterns (Big Ball of Mud, Unitary, Client/Server, 3-Tier):** An architecture style names a recurring macro-topology encompassing component arrangement, physical deployment (monolithic vs. distributed), release cadence, communication style, and data topology—emerging organically from ecosystem capabilities rather than from any ivory-tower committee. Fundamental historical patterns include the Big Ball of Mud antipattern (Foote & Yoder, 1997—unregulated tangled code where every edit causes unpredictable regressions), Unitary systems, Two-Tier Client/Server (desktop+DB, browser+web, SPA+API), and Three-Tier systems (which even left permanent legacy scars like Java's built-in serialization).
  - Styles describe macro-topology and default '-ilities' across 5 axes (components, physical, deployment, communication, data); patterns solve localized architectural problems inside styles.
  - 'Microservices' is a label contrasting with heavyweight orchestrated SOA—never a mandate to make services as tiny as possible.
  - Big Ball of Mud emerges accidentally from lack of structural governance, eventually consuming 100% of engineering time chasing side-effect bugs.
- **9.2 · Top-Level Architecture Partitioning: Technical vs. Domain & Conway's Law:** One of an architect's earliest structural forks is top-level partitioning: Technical Partitioning (grouping by technical layer—Presentation, Business, Persistence, aligned with MVC and Layered Architecture) versus Domain Partitioning (grouping by business workflows/bounded contexts, aligned with DDD, Modular Monolith, and Microservices). Conway's Law warns that systems mirror organizational communication structures, while the Inverse Conway Maneuver deliberately aligns teams to desired architecture boundaries.
  - Technical partitioning makes it easy to locate all persistence or UI code, but scatters every business workflow (e.g., CatalogCheckout) across every layer.
  - Domain partitioning groups code by how business changes actually happen, eases cross-functional team ownership, and provides a cleaner migration path to distributed services.
  - Neither partitioning is universally superior—Silicon Sandwiches shows technical partitioning can cleanly isolate cross-cutting customization at the cost of higher data and change coupling.
- **9.3 · Monolithic vs. Distributed & the 11 Fallacies of Distributed Computing:** Every distributed style—Service-Based, Event-Driven, Space-Based, SOA, and Microservices—inherits L. Peter Deutsch's classic 8 Fallacies of Distributed Computing (1994): (1) Network is reliable, (2) Latency is zero (always check p95–p99 tail latency!), (3) Bandwidth is infinite (beware stamp coupling—e.g., 500 KB x 2,000 req/s = 1 GBps wasted for a 200-byte name!), (4) Network is secure, (5) Topology never changes, (6) Only one administrator, (7) Transport cost is zero (monetary infra cost), and (8) Network is homogeneous. Richards and Ford add three modern fallacies: (9) Versioning is easy, (10) Compensating updates always work, and (11) Observability is optional.
  - Stamp coupling across chatty services silently saturates network bandwidth; solve with private REST endpoints, field selectors, GraphQL, or consumer-driven value contracts.
  - Compensating transactions (Sagas) can themselves fail—distributed workflows must design recovery for failed rollbacks.
  - Observability (centralized logs, distributed traces, metrics) is mandatory—not optional—for any distributed architecture.
- **9.4 · Team Topologies and Architecture (2nd Edition Evaluation Lens):** New in the 2nd Edition, every architecture style chapter evaluates alignment with Matthew Skelton and Manuel Pais's four Team Topologies: Stream-Aligned Teams (end-to-end delivery of a discrete business stream), Enabling Teams (proactive specialists bridging capability gaps), Complicated-Subsystem Teams (deep specialists reducing cognitive load for complex modules), and Platform Teams (providing self-service internal APIs, tooling, and guardrails as an internal product).
  - Stream-aligned teams thrive in domain-partitioned styles; technical silos create cross-team friction on domain changes.
  - Platform teams amplify modularity by offering standardized CI/CD, security, observability, and governance primitives.
  - The 2nd Edition adds consistent Cloud, Data Topologies, Governance, and Team Topologies sections to every architecture style chapter.

### Theoretical Foundation

Before comparing individual architecture styles, architects must master the structural forces that divide all software topologies: top-level partitioning, physical distribution, and organizational alignment. Top-level partitioning dictates what stays close together when change strikes—organizing by technical layer simplifies cross-cutting tech upgrades (like swapping an ORM), whereas organizing by domain minimizes coordination overhead when business features evolve.

Crossing the boundary from monolithic to distributed architectures unlocks independent scalability, fault isolation, and release agility, but imposes an unforgiving physics tax codified by the 11 Fallacies of Distributed Computing. Network hops turn nanosecond method calls into millisecond tail latencies, expand the security attack surface to every endpoint, multiply infrastructure budgets, and introduce partial failure states where even compensating rollbacks can fail.

Finally, Conway's Law ensures that architecture and organization co-evolve whether leaders intend it or not. Evaluating every style through Team Topologies alongside Data Topologies, Cloud fit, and Automated Governance gives architects a holistic lens rather than a purely box-and-arrow view.

### Principles & Heuristics

- **Choose Top-Level Partitioning Deliberately:** Align top-level code organization with your dominant axis of change: Domain Partitioning for business-feature evolution, Technical Partitioning for layer-centric swaps. *(Mismatching code partitioning with change frequency forces teams to modify scattered directories across every sprint.)*
- **Account for All 11 Distributed Fallacies Before Distributing:** Budget explicitly for p99 latency, payload sizing, endpoint security, multi-version contracts, failed compensations, and observability before splitting into distributed services. *(Ignoring distributed physics turns optimistic microservice blueprints into slow, expensive, fragile production outages.)*

### Inspected Diagrams & Visual Models

#### Figure 9-3 (p. 227) — Technical Partitioning vs. Domain Partitioning at Top Level

- **What it shows:** Side-by-side comparison of two architectures over a shared database: on the left, Technical Partitioning stacks horizontal layers (Presentation -> Business Rules -> Services -> Persistence); on the right, Domain Partitioning arranges vertical domain columns (CatalogCheckout, ShipToCustomer, ManageInventory, CustomerProfile) containing their own internal logic.
- **Key insight:** In technical partitioning, a single business workflow slices horizontally across every layer; in domain partitioning, business workflows live together vertically and mirror cross-functional stream-aligned teams.

```text
TECHNICAL PARTITIONING                 DOMAIN PARTITIONING
+---------------------------+          +--------+ +--------+ +---------+
|       Presentation        |          |Catalog | | ShipTo | | Manage  |
+---------------------------+          |Checkout| |Customer| |Inventory|
|      Business Rules       |          | (UI/   | | (UI/   | | (UI/    |
+---------------------------+          |  Biz/  | |  Biz/  | |  Biz/   |
|         Services          |          |  Data) | |  Data) | |  Data)  |
+---------------------------+          +---+----+ +---+----+ +----+----+
|        Persistence        |              \          |          /
+-------------+-------------+               v         v         v
              v                        +-------------------------------+
      ((  Database  ))                 |        (( Database ))         |
                                       +-------------------------------+
```

### Worked Practical Examples

#### Eliminating 1 GBps Stamp Coupling Between Wishlist and Customer Profile Services

- **Scenario:** WishlistService handles 2,000 req/s and calls CustomerProfileService synchronously just to display the customer's name (200 bytes). CustomerProfileService returns its full 45-field 500 KB customer payload on every call.
- **Implementation:** Quantify bandwidth waste (2,000 req/s x 500 KB = 1 GBps), then eliminate stamp coupling via either field selectors (`GET /customers/{id}?fields=displayName`), a dedicated lightweight internal endpoint, GraphQL projection, or local caching/replicated read projection.

```text
BEFORE (Fallacy #3 — Stamp Coupling):
  GET /api/customers/42 -> returns 45 fields (500 KB)
  2,000 req/s * 500 KB = 1,000,000 KB/s (~1 GBps wasted!)

AFTER (Field Selector / Value-Driven Contract):
  GET /api/customers/42?fields=name -> returns { "name": "Ada Lovelace" } (200 B)
  2,000 req/s * 200 B = 400 KB/s (2,500x bandwidth reduction!)
```

- **Outcome:** Inter-service bandwidth drops by 99.96%, slashing p99 latency, serialization CPU, and cloud cross-AZ network egress bills.

### How to Apply

1. Decide top-level partitioning (Domain vs. Technical) explicitly based on whether domain workflows or technical layers change more frequently.
2. Before adopting any distributed style, run a pre-flight checklist across all 11 Fallacies (measuring actual p95/p99 latency, estimating bandwidth/egress cost, and defining versioning + observability standards).
3. Map existing team structures against Team Topologies and apply the Inverse Conway Maneuver if technical silos block domain delivery.
4. Use the 2nd Edition's 5-axis style definition (components, physical, deployment, communication, data) to compare candidate styles objectively.

- **Where to use:** Architecture style selection, monolith-to-distributed readiness reviews, and organizational/team restructuring.
- **When to avoid:** Do not treat Conway's Law as an excuse to force a costly company re-org before verifying that domain boundaries are actually stable.
- **Verification check:** Have p95/p99 network latencies, payload budgets, compensating failure paths, observability pipelines, and team ownership boundaries all been quantified before splitting a monolith?

### Engineering Trade-Offs

- **Domain Partitioning vs. Technical Partitioning at top level?** Domain partitioning mirrors business workflows, enables cross-functional stream-aligned teams, and eases future distributed migration, but can scatter cross-cutting technical logic across domains. Technical partitioning isolates layer swaps cleanly (e.g., UI or ORM rewrites) at the cost of scattering every domain feature across layers and coupling data.
- **Monolithic simplicity vs. Distributed operational power?** Monoliths avoid all 11 distributed fallacies, keeping cost, latency, and debugging low, but hit ceilings on independent scalability, fault isolation, and release cadence. Distributed systems unlock elastic scale and team autonomy at steep infrastructure, contract, and observability costs.

### The 11 Fallacies of Distributed Computing & Architectural Countermeasures

| # | Fallacy | Hidden Production Reality | Architectural Countermeasure |
| --- | --- | --- | --- |
| 1 | Network is reliable | Healthy services become unreachable or drop responses mid-flight | Timeouts, retries with backoff, circuit breakers, idempotency |
| 2 | Latency is zero | Local calls take ns; chained remote calls hit 400ms+ p95/p99 tail latency | Measure p95/p99 budgets; minimize synchronous call depth; use async |
| 3 | Bandwidth is infinite | Stamp coupling transfers 500 KB objects when only 200 bytes are needed | Field selectors, GraphQL, consumer-driven contracts, compact DTOs |
| 4–8 | Secure / Fixed Topology / 1 Admin / Free Transport / Homogeneous | Expanded attack surface, surprise network updates, multi-admin silos, cloud egress costs, vendor packet drops | Zero-trust mTLS/auth per endpoint, ops/network alignment, FinOps cost modeling, resilient retries |
| 9–11 | Versioning easy / Compensations always work / Observability optional (2nd Ed.) | Version sprawl breaks consumers; failed rollbacks corrupt state; blind debugging across hops | Expand-and-contract versioning, dead-letter/manual-recovery saga paths, mandatory distributed tracing & logs |

### Anti-Patterns & AI-Era Traps

- Big Ball of Mud: building features rapidly with zero structural governance until every file couples to every other file.
- Assuming average network latency equals safe latency while ignoring p95–p99 long-tail latency cascades.
- LLM trap: Generating full-entity REST serializers between services by default, triggering Fallacy #3 (stamp coupling) at production throughput.

### Big-Picture Connections

- **arch-hard-parts** (Distributed data, sagas & operational coupling): Fallacies #9–#11 (versioning, failing compensating updates, observability) directly foreshadow the hardest distributed trade-offs tackled in SAHP.
- **legacy-code** (Taming a Big Ball of Mud): When a system decays into Ch. 9's Big Ball of Mud, Feathers's dependency-breaking techniques and characterization tests provide the tactical way out.

---

## Ch. 10: Layered Architecture Style

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** II · Architecture Styles
- **Pages:** pp. 251–267
- **Focus:** Layers of Isolation & Sinkhole
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#layered-architecture

> **Core idea:** Layered (n-tiered) architecture organizes code into horizontal technical layers—typically Presentation, Business, Persistence, and Database—delivering unmatched low cost and simplicity for small applications through closed Layers of Isolation, while degrading rapidly in deployability, scalability, and fault tolerance as systems grow.

### Section-by-Section Map

- **10.1 · Topology, Technical Partitioning, and Deployment Variants:** Standard layered architectures use four logical horizontal layers (Presentation, Business, Persistence, Database), though small apps use three and complex enterprise apps five or more. Physically (Fig 10-2), teams deploy either: (1) Presentation+Business+Persistence together with an external DB, (2) Presentation separate + Business/Persistence together + external DB, or (3) all 4 layers in one deployment with an embedded/in-memory DB (common in mobile and on-prem products). Because it is technically partitioned, every domain concept (like Customer) is sliced across all layers, making DDD awkward and often arising accidentally ('Architecture by Implication').
  - Technical partitioning aligns naturally with MVC and specialist layer roles, but scatters business workflows across every layer.
  - Always keep code reuse minimal and inheritance trees shallow in layered monoliths to preserve an escape hatch to another style later.
  - Because it is a single quantum (1), scaling or recovering one failing area forces restarting the entire monolith (MTTR of 2–15+ minutes).
- **10.2 · Open vs. Closed Layers, Layers of Isolation, and the Architecture Sinkhole Antipattern:** Closed layers forbid skipping layers—requests must traverse Presentation -> Business -> Persistence -> DB—guaranteeing Layers of Isolation so changing or replacing one layer (e.g., swapping UI frameworks via Business Delegate) does not ripple upward. Adding an Open Services layer between Business and Persistence lets Business access shared business helpers (or bypass Services straight to Persistence) while still blocking Presentation from touching those helpers. However, closed layers risk the Architecture Sinkhole antipattern (requests passing through layers with zero logic); apply the 80-20 rule (~20% sinkholes is fine; 80% signals the wrong style or need for open layers).
  - Explicitly document which layers are closed and which are open—undocumented bypasses create brittle coupling.
  - Insert an Open Services layer below a Closed Business layer to share business utilities without leaking them to Presentation.
  - Audit sinkhole ratio using the 80-20 rule: if ~80% of calls are pure pass-throughs, reconsider Layered Architecture or open layers.
- **10.3 · Data, Cloud, Governance, Team Topologies & 2nd Edition Star Ratings:** Layered monoliths pair with a single relational database (ORM in Persistence), offer coarse cloud options (watching on-prem-to-cloud inter-layer latency), enjoy top-tier automated governance via ArchUnit/NetArchTest `layeredArchitecture()` rules, and work reasonably across all four Team Topologies until monolith size overwhelms Platform teams. 2nd Ed. Ratings (Fig 10-6): Cost `$`, Technical, 1 quantum; Simplicity 5★, Modularity 1★; Maintainability 2★, Testability 2★, Deployability 1★, Evolvability 1★; Responsiveness 3★, Scalability 1★, Elasticity 1★, Fault tolerance 1★.
  - Best fit: small/simple apps, tight budgets/deadlines (feasibility), or starting fast while architecture direction is still unclear.
  - Worst fit: large, rapidly evolving domains or systems needing high scalability, elasticity, fault tolerance, or frequent low-risk deploys.
  - Real-world layered classics: OS stacks (Hardware/Kernel/Syscall/User) and OSI/TCP-IP network layers.

### Theoretical Foundation

Layered architecture endures as the industry's default starting point because its cognitive model matches how frameworks (MVC) and engineers naturally separate UI, business logic, and data access. When strictly enforced through closed Layers of Isolation, it shields each technical tier from ripple effects—allowing a UI rewrite or ORM swap without disturbing neighboring tiers.

However, Layers of Isolation carry two inherent structural taxes. First, because partitioning is technical rather than domain-aligned, every business feature slices through every layer, creating heavy coordination across large codebases and collapsing Modularity and Evolvability to 1 star. Second, forcing simple read queries through three or four pass-through layers triggers the Architecture Sinkhole antipattern, wasting CPU and memory on empty DTO transformations.

From an operational perspective, deploying all layers as a single architectural quantum yields rock-bottom cost (`$`) and maximum simplicity (5★), but leaves zero fault isolation and 1-star scalability/elasticity. Layered architecture is therefore an excellent feasibility vehicle for small systems—and a trap if allowed to grow unchecked without migrating to a domain-partitioned or distributed style.

### Principles & Heuristics

- **Enforce Closed Layers of Isolation Explicitly:** Keep primary request-flow layers closed and enforce open/closed exceptions via automated CI fitness functions (ArchUnit/NetArchTest). *(Undocumented layer shortcuts destroy isolation, making persistence changes cascade straight into UI code.)*
- **Apply the 80-20 Sinkhole Rule:** Tolerate up to ~20% pass-through requests; if ~80% of requests perform zero business logic across layers, open layers or switch styles. *(Excessive pass-through plumbing wastes memory and latency while delivering none of the isolation benefits of layered design.)*

### Inspected Diagrams & Visual Models

#### Figure 10-6 (p. 263) — Layered Architecture Star Ratings (2nd Edition)

- **What it shows:** The 2nd Edition standardized ratings table showing Overall Cost ($), Structural (Technical partitioning, 1 quantum, Simplicity 5/5, Modularity 1/5), Engineering (Maintainability 2/5, Testability 2/5, Deployability 1/5, Evolvability 1/5), and Operational (Responsiveness 3/5, Scalability 1/5, Elasticity 1/5, Fault tolerance 1/5).
- **Key insight:** Layered architecture shines exclusively on Cost ($) and Simplicity (5★) with decent Responsiveness (3★), making its trade-off profile starkly clear: start cheap and small, migrate before scale or team size explodes.

```text
+--------------------------------------------------+
| LAYERED ARCHITECTURE RATINGS (FSA 2nd Ed.)       |
+-------------------------+------------------------+
| Overall cost            | $                      |
| Partitioning / Quanta   | Technical / 1          |
| Simplicity / Modularity | ***** (5) / * (1)      |
| Maint / Test            | ** (2)    / ** (2)     |
| Deploy / Evolvability   | * (1)     / * (1)      |
| Responsiveness          | *** (3)                |
| Scale / Elastic / Fault | * (1) / * (1) / * (1)  |
+-------------------------+------------------------+
  [Presentation (Closed)] -> [Business (Closed)]
       |                          | (can bypass)
       x (blocked)                v
                        [Services (OPEN: shared utils)]
                                  |
                                  v
                        [Persistence (Closed)] -> (DB)
```

### Worked Practical Examples

#### Inserting an Open Services Layer to Protect Shared Business Utilities

- **Scenario:** In a 4-layer monolith, shared auditing, logging, and date-utility objects live inside the Business layer—meaning the Presentation layer can accidentally invoke them directly.
- **Implementation:** Introduce a dedicated Open Services layer situated between Business (Closed) and Persistence (Closed), move shared business helpers into Services, and enforce the rule in CI using ArchUnit.

```text
Layer Stack:
  1. Presentation [CLOSED] -> may call ONLY Business
  2. Business     [CLOSED] -> may call Services OR skip directly to Persistence
  3. Services     [OPEN]   -> shared business helpers (audit, logging, formatters)
  4. Persistence  [CLOSED] -> repositories / ORM -> Database

// ArchUnit CI Enforcement:
layeredArchitecture().consideringAllDependencies()
  .layer("Presentation").definedBy("..presentation..")
  .layer("Business").definedBy("..business..")
  .layer("Services").definedBy("..services..")
  .layer("Persistence").definedBy("..persistence..")
  .whereLayer("Presentation").mayNotBeAccessedByAnyLayer()
  .whereLayer("Business").mayOnlyBeAccessedByLayers("Presentation")
  .whereLayer("Services").mayOnlyBeAccessedByLayers("Business")
  .whereLayer("Persistence").mayOnlyBeAccessedByLayers("Business", "Services");
```

- **Outcome:** Presentation is structurally barred from touching shared helpers while Business avoids unnecessary pass-through hops for standard Persistence calls.

### How to Apply

1. Define your exact horizontal layers (3–5 max) and label every single layer explicitly as Closed or Open in an ADR.
2. Add an ArchUnit / NetArchTest / ESLint layer-boundary fitness function to CI on Day 1.
3. Keep cross-layer code reuse minimal and inheritance hierarchies shallow so future migration to Modular Monolith or Service-Based stays feasible.
4. Audit request flows periodically against the 80-20 sinkhole ratio and monitor startup/MTTR and deployment blast radius.

- **Where to use:** Small-to-medium web apps, MVPs with strict time/budget constraints (feasibility), internal back-office CRUD apps, or early discovery phases.
- **When to avoid:** Avoid for large multi-team products, rapidly changing complex domains (prefer Modular Monolith), or workloads demanding elastic scaling and fault isolation.
- **Verification check:** Are open vs. closed layer rules documented, enforced automatically in CI, and keeping Architecture Sinkhole pass-throughs below ~20–30%?

### Engineering Trade-Offs

- **Strict Closed Layers vs. Open Layers (Fast-Lane Reader)?** Closed layers preserve Layers of Isolation so database or persistence refactors don't break UI code, but add pass-through overhead (sinkholes). Open layers speed up simple reads at the cost of tight cross-layer coupling and brittle change management.
- **Layered Monolith vs. Modular Monolith for a new monolithic project?** Choose Layered when changes are primarily technical (e.g., swapping UI/DB tiers) or teams are tiny and MVC-oriented. Choose Modular Monolith when most changes are domain-driven and you want a clean stepping stone toward distributed services.

### Anti-Patterns & AI-Era Traps

- Architecture by Implication / Accidental Architecture: defaulting to layered structure without evaluating whether domain partitioning fits better.
- Architecture Sinkhole: routing 80%+ of simple queries blindly through 4–5 layers that do zero logic.
- LLM trap: Generating bloated Controller -> Service -> Manager -> Repository -> DAO pass-through boilerplates for every trivial read endpoint.

### Big-Picture Connections

- **philosophy-design** (Pass-through methods & shallow modules): Richards and Ford's Architecture Sinkhole is the macro-architectural twin of Ousterhout's pass-through methods and shallow layers.
- **arch-hard-parts** (Decomposing layered monoliths): SAHP shows step-by-step why technically partitioned layered monoliths are much harder to split than domain-partitioned modular monoliths.

---

## Ch. 11: Modular Monolith Architecture Style

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** II · Architecture Styles
- **Pages:** pp. 268–287
- **Focus:** Domain Modules in 1 Deploy
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#modular-monolith-architecture

> **Core idea:** NEW in the 2nd Edition: the Modular Monolith deploys as a single monolithic unit (1 quantum, low cost `$`) while partitioning top-level modules strictly by business domain—combining monolithic simplicity with DDD-friendly modularity, governed by automated boundary checks as a safe stepping stone before distributed architectures.

### Section-by-Section Map

- **11.1 · Topology & Structural Options: Monolithic vs. Modular Structure:** Unlike Layered Architecture (`com.app.presentation.customer.profile`), a Modular Monolith organizes top-level namespaces by domain (`com.app.customer.profile`, optionally subdividing technical concerns inside each module). It comes in two physical packaging flavors: Monolithic Structure (all modules as top-level directories in one repo—simpler, easier cross-module edits, requires strict CI governance to prevent decay) and Modular Structure (each module packaged as an independent JAR/DLL artifact assembled at deploy time—stronger boundary enforcement for larger teams, but risks JAR/DLL Hell if modules chat too much).
  - Each module encapsulates one domain/subdomain made of one or more logical components from Ch. 8.
  - Monolithic structure fits small-to-medium cohesive teams; Modular (JAR/DLL) structure fits independent domain teams with minimal inter-module chatter.
  - Without automated governance, both forms risk sliding into an unstructured monolith via excessive code sharing.
- **11.2 · Inter-Module Communication (Peer-to-Peer vs. Mediator) & Data Topologies:** Cross-module communication should be minimized; when unavoidable (e.g., OrderPlacement calling InventoryManagement and PaymentProcessing), architects choose between Peer-to-Peer (direct class/interface calls—simple in monolithic repos, but easy to abuse into Big Ball of Mud or JAR Hell in modular repos) and Mediator (an orchestrating mediator component decoupling modules from each other, trading peer-to-peer coupling for mediator coupling). Data is usually a single monolithic database (reducing cross-module calls), though independent modules may optionally own separate databases (Fig 11-6).
  - Excessive inter-module communication is a strong signal that domain boundaries were drawn incorrectly.
  - A Mediator component keeps modules independent of each other's APIs at the cost of coupling every module to the mediator.
  - Partitioning schemas or databases per module inside a modular monolith dramatically lowers future extraction cost to microservices.
- **11.3 · Risks, Automated Governance, Cloud, Team Topologies, Ratings & EasyMeals Case Study:** Key warning signs that a modular monolith has grown 'too big': slow changes, unexpected cross-area breakages, developers stepping on each other's toes, and slow startup times. Automated governance (ArchUnit, ArchUnitNet/NetArchTest, PyTestArch, TSArch) enforces three concrete checks: (1) all code belongs strictly to approved module namespaces, (2) total incoming+outgoing cross-module dependencies stay below a threshold (e.g., <=5), and (3) forbidden module pairs (e.g., OrderPlacement -> Shipping) fail CI. 2nd Ed. Ratings (Fig 11-7): Cost `$`, Domain, 1 quantum; Simplicity 4★, Modularity 3★; Maintainability 3★, Testability 2★, Deployability 2★, Evolvability 3★; Responsiveness 3★, Scalability 1★, Elasticity 1★, Fault tolerance 1★. Illustrated with EasyMeals (6 domain modules: PlaceOrder, PaymentProcessing, PrepareOrder, Delivery, Recipes, IngredientsInventory).
  - Modular Monolith beats Layered on Modularity (3★ vs 1★), Maintainability (3★ vs 2★), Deployability (2★ vs 1★), and Evolvability (3★ vs 1★) at the same low `$` cost.
  - Best starting architecture for greenfield systems with uncertain future scale or domain-aligned cross-functional teams practicing DDD.
  - Avoid when operational scalability, elasticity, or fault tolerance are top priorities, or when changes are mostly technical (UI/DB swaps across all domains).

### Theoretical Foundation

The explosive rise of the Modular Monolith between the 1st (2020) and 2nd (2025) editions reflects a hard-won industry realization: most teams adopted microservices seeking domain modularity, not distributed scale—and paid a crushing distributed-systems tax they didn't need. The Modular Monolith delivers domain partitioning, DDD bounded-context clarity, and stream-aligned team ergonomics inside a single `$`-cost deployment unit.

Its Achilles' heel is disciplinary, not structural. Because all modules compile inside one runtime, a single lazy import or over-eager 'shared utility' silently dissolves module walls into an unstructured Big Ball of Mud. Consequently, automated boundary fitness functions (namespace allowlists, dependency budgets, forbidden-pair assertions) are not optional polish—they are the structural load-bearing walls of the style.

Equally important, the Modular Monolith is an ideal evolutionary launchpad. When real production metrics eventually reveal one module with divergent operational characteristics (like EasyMeals's AI demand-forecasting engine or a high-traffic checkout), its clean domain boundaries make extracting it into Service-Based or Microservices architecture dramatically safer and cheaper.

### Principles & Heuristics

- **Govern Module Boundaries Automatically from Day 1:** Enforce approved top-level domain namespaces, forbidden cross-module calls, and coupling budgets in CI using ArchUnit, NetArchTest, PyTestArch, or TSArch. *(In-process convenience makes accidental cross-module imports effortless; automated CI walls keep the modular monolith from rotting into a Big Ball of Mud.)*
- **Start Modular Monolith Before Distributing:** Default to a Modular Monolith when domain boundaries are still stabilizing or budgets/deadlines are tight, extracting services only when real operational '-ilities' diverge. *(Refactoring module boundaries inside one codebase is orders of magnitude cheaper than refactoring distributed service contracts and data stores.)*

### Inspected Diagrams & Visual Models

#### Figure 11-1 & 11-7 (p. 282) — Modular Monolith Topology & Star Ratings (New in 2nd Edition)

- **What it shows:** Figure 11-1 (p. 269) shows a single monolithic deployment container housing vertical domain modules (each containing internal components) over a shared or partitioned database. Figure 11-7 (p. 282) presents its 2nd Edition star-rating card: Cost $, Domain, 1 quantum; Simplicity 4/5, Modularity 3/5; Maintainability 3/5, Testability 2/5, Deployability 2/5, Evolvability 3/5; Responsiveness 3/5, Scalability 1/5, Elasticity 1/5, Fault tolerance 1/5.
- **Key insight:** Compared directly to Layered Architecture, the Modular Monolith trades just 1 star of Simplicity (4★ vs 5★) to gain +2★ Modularity, +1★ Maintainability, +1★ Deployability, and +2★ Evolvability—while keeping cost at `$`.

```text
+=============================================================+
|           MODULAR MONOLITH (Single Deployment Unit)         |
|  +-----------+  +-----------+  +-----------+  +-----------+ |
|  | PlaceOrder|  |  Payment  |  |  Prepare  |  | Delivery  | |
|  |  [comp A] |  |  [card]   |  |  [kitchen]|  | [assign]  | |
|  |  [comp B] |  |  [paypal] |  |  [ready]  |  | [complete]| |
|  +-----+-----+  +-----+-----+  +-----+-----+  +-----+-----+ |
|        \              |  (Mediator)  |              /       |
|         +-------------+------+-------+-------------+        |
+==============================|==============================+
                               v
                      (( Database(s) ))

  Cost: $ | Domain | 1 Quantum | Simpl:4 Mod:3 | Maint:3 Evol:3
  Test:2 Deploy:2 | Resp:3 | Scale:1 Elastic:1 FaultTol:1
```

### Worked Practical Examples

#### EasyMeals Restaurant Ordering System with Automated ArchUnit/TSArch Governance

- **Scenario:** EasyMeals, a local delivery restaurant with a tight budget and moderate traffic, needs online ordering, kitchen prep, delivery dispatch, recipe management, and AI ingredient forecasting.
- **Implementation:** Structure 6 top-level domain namespaces (`com.easymeals.placeorder`, `payment`, `prepareorder`, `delivery`, `recipes`, `inventory`), each holding leaf logical components, and enforce namespace containment + forbidden cross-module calls (e.g., `placeorder` cannot access `delivery` directly) in CI.

```text
Directory / Namespace Map (EasyMeals):
  com.easymeals.placeorder.{menu, shoppingcart, customerdata, paymentdata, checkout}
  com.easymeals.payment.{creditcard, debitcard, paypal}
  com.easymeals.prepareorder.{displayorder, ready}
  com.easymeals.delivery.{assign, issues, complete}
  com.easymeals.recipes.{view, maintenance}
  com.easymeals.inventory.{maintenance, forecasting, ordering, suppliers, invoices}

// Example 11-4 ArchUnit Fitness Function:
noClasses().that()
  .resideInAPackage("..com.easymeals.placeorder..")
  .should().accessClassesThat()
  .resideInAPackage("..com.easymeals.delivery..")
  .check(myClasses);
```

- **Outcome:** EasyMeals ships rapidly on a startup budget while keeping every business capability cleanly isolated for maintenance or future extraction.

### How to Apply

1. Identify top-level business domains/subdomains and map each to a dedicated top-level namespace or module package (never top-level `controllers/`/`services/`).
2. Choose Monolithic Structure (one repo, strict CI checks) for cohesive teams or Modular Structure (separate JAR/DLL packages) for largely independent modules.
3. Define explicit public APIs per module (or introduce an in-process Mediator) and forbid direct imports into another module's internal packages.
4. Add CI fitness functions enforcing module namespace allowlists, cross-module coupling caps, and forbidden-dependency rules; optionally partition DB schemas per module.

- **Where to use:** New business applications under budget/time constraints, DDD-oriented cross-functional teams, and stepping-stone architectures before Service-Based or Microservices.
- **When to avoid:** Avoid when high operational scalability, burst elasticity, or fault tolerance are mandatory, or when most changes are cross-cutting technical rewrites (UI/DB).
- **Verification check:** Can a developer inspect the top-level directory tree and immediately read the business domains—and does CI automatically fail if Module A imports an internal class from Module B?

### Engineering Trade-Offs

- **Monolithic Structure (single repo directories) vs. Modular Structure (separate JAR/DLL artifacts)?** Monolithic structure makes refactoring and cross-module workflows easy but relies heavily on CI fitness functions to prevent decay. Modular structure enforces stronger physical encapsulation for independent teams, yet degrades into JAR/DLL Hell when modules frequently depend on each other.
- **Peer-to-Peer module calls vs. Mediator orchestration?** Peer-to-peer calls are straightforward and low-indirection but risk creating tangled dependency webs across modules. A Mediator decouples modules from one another and centralizes workflow visibility, at the cost of coupling every module to the mediator itself.

### Layered Monolith vs. Modular Monolith (2nd Edition Comparison)

| Dimension | Layered Architecture (Ch. 10) | Modular Monolith (Ch. 11) |
| --- | --- | --- |
| Top-Level Partitioning | Technical (Presentation, Business, Persistence) | Domain (PlaceOrder, Payment, Delivery, Inventory) |
| Modularity / Evolvability | 1★ / 1★ | 3★ / 3★ |
| Maintainability / Deployability | 2★ / 1★ | 3★ / 2★ |
| Simplicity / Cost | 5★ / $ | 4★ / $ |
| Best Change Profile | Frequent technical layer swaps (UI/ORM/DB) | Frequent domain/business feature changes + DDD |
| Distributed Migration Path | Hard (domain code & tables entangled) | Smooth (domain modules & schemas pre-aligned) |

### Anti-Patterns & AI-Era Traps

- Over-sharing 'common' domain code across modules until module boundaries blur into an unstructured monolith.
- Deploying a Modular Monolith with zero automated boundary checks—relying solely on developer goodwill.
- LLM trap: Letting an AI coding agent resolve a missing type by auto-importing an internal repository or entity straight from another domain module.

### Big-Picture Connections

- **arch-hard-parts** (Modular monolith as target or stepping stone in decomposition): SAHP treats reorganizing a tangled monolith into a Modular Monolith as the essential intermediate step before deciding whether to distribute.
- **philosophy-design** (Module boundaries & information hiding): Each domain module in a Modular Monolith should be a deep module hiding its internal persistence and helpers behind a narrow facade.

