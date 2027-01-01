# FSA2 Chapter 20: Architecture Patterns

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 617–639 (PDF 617–639)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch20-architecture-patterns
- **Verification:** 9.5/10 (2027-01-01) · Ledger 20/20 extracted

> **Plain-language summary:** While architecture styles name holistic system topologies, architecture patterns are contextualized solutions to recurring problems—never mindless 'best practices' and distinct from concrete tool implementations. Richards and Ford examine three foundational pattern families across Part II styles: Reuse (separating domain from operational coupling via orthogonal patterns like Hexagonal/Ports & Adapters and Sidecar/Service Mesh), Communication (Orchestration vs. Choreography's symmetrical trade-offs and CQRS read/write separation), and Infrastructure (Single-Broker vs. Domain-Broker ownership in EDA)—proving that every pattern choice still obeys the First and Second Laws of Software Architecture.

## §20.1 · Patterns vs. Implementations, Orthogonal Coupling, Hexagonal Architecture & Service Mesh (pp. 617–623)

> **Plain idea:** Never confuse an architecture pattern with a 'best practice' (which lets architects turn off their brains) or with a specific tool implementation—pick the pattern first, then choose its best implementation. To separate domain decoupling ('duplication over coupling') from necessary operational reuse (monitoring, logging, auth, circuit breakers), architects apply orthogonal reuse patterns—either general-purpose Hexagonal Architecture (Ports & Adapters, with a critical DDD caveat about treating the DB as a pluggable adapter) or distributed Sidecar / Service Mesh (weighing Table 20-1's three pros against three cons).

Chapter 20 sharpens three conceptual distinctions before introducing concrete patterns (pp. 617–618): (1) **Styles vs. Patterns** (Ch. 9): styles name full system topologies (component/physical/deployment/communication/data), whereas patterns (inspired by *Design Patterns*) are contextualized solutions to localized recurring problems; (2) **Patterns vs. 'Best Practices'**: calling anything a *best practice* implies mindless obligation—letting architects turn off their brains instead of analyzing trade-offs (whereas calling something a **'better practice'** would at least leave it open to healthy discussion, p. 617); and (3) **Patterns vs. Implementations (Solutions)**: frameworks and tools implement patterns with varying fidelity and mixed concerns—always identify the right **pattern** first, then pick the fittest **implementation**.

**Separating Domain & Operational Coupling** (pp. 618–619): Microservices prefer duplication over coupling for domain entities (e.g., passing `Profile` as loose JSON name-value pairs so each service evolves its internal representation and tech stack freely). Yet operational capabilities—**monitoring, logging, authentication/authorization, circuit breakers**—*benefit* from tight consistency across every service (`Payment`, `Inventory`, etc.) so Ops can verify adoption and roll out unified upgrades.

**Implementation 1 — Hexagonal Architecture (Ports & Adapters)** (**Figure 20-1**, pp. 619–621): Core domain logic sits inside a hexagon surrounded by four used port edges (**`Business events`, `Notification`, `Persistence`, `Administration`**) connected to eight external adapters (`UI`, `Test script adapter`, `Logging adapter`, `Admin CLI`, `SMS adapter`, `Email adapter`, `DB adapter`, `File adapter`). Creator **Alistair Cockburn** drew a hexagon (using only **4 of its 6 sides**), instantly regretted calling it 'Hexagonal' instead of the clearer **Ports and Adapters**, yet the catchy name stuck. **Critical DDD caveat (p. 621)**: Hexagonal Architecture predates modern microservices and treated the **database as just another pluggable adapter** rather than part of business logic—an error **Eric Evans** corrected in *Domain-Driven Design* (database schemas *must* evolve alongside business logic). Consequently, using 'Hexagonal' casually inside microservices causes confusion between general domain/ops separation versus isolating the DB (which violates bounded contexts).

**Implementation 2 — Sidecar & Service Mesh (Orthogonal Reuse)** (pp. 621–623, **Table 20-1**): As defined in the sidebar ***Orthogonal Coupling*** (p. 622)—from mathematics where perpendicular lines intersect independently—two architectural concerns (such as operational monitoring and `CatalogCheckout` domain logic) have distinct purposes that must intersect cleanly with minimal entanglement. Because microservices organize hierarchically by domain, operational reuse cuts *orthogonally* across domains via **Sidecars** and a **Service Mesh**. **Table 20-1 (p. 623)** lists all **3 Advantages** (*consistent way to create isolated coupling*; *coherent infrastructure coordination*; *team-owned, centralized, or hybrid ownership*) vs. **3 Disadvantages** (*must implement one sidecar per platform*; *sidecar component can grow large/complex*; *implementation drift across independent teams*). Summary rule: Hexagonal is a general-purpose implementation of separation; Service Mesh is tailored for microservices and distributed architectures.

### Principle: Identify the Pattern First, Then Pick the Implementation That Fits Your Style
- **Rule:** Separate domain decoupling from orthogonal operational coupling intentionally—choosing Hexagonal (Ports & Adapters) for general-purpose single-process services (keeping DB schemas coupled to domain logic per DDD!) or Sidecar/Service Mesh for distributed microservices, never adopting any pattern as a 'best practice'.
- **Rationale:** Recognizing orthogonal coupling prevents both chaotic operational drift and accidental violation of bounded-context data ownership when borrowing older patterns like Hexagonal Architecture.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Distinguishes styles vs. patterns, rejects 'best practices' (which let architects turn off their brains), and separates patterns from tool/framework implementations (pp. 617–618).
- Presents Hexagonal Architecture / Ports & Adapters (Figure 20-1, pp. 619–621: 4 of 6 sides used, Alistair Cockburn's naming regret) and critiques its pre-DDD treatment of databases as pluggable adapters (citing Eric Evans' DDD correction).
- Defines Orthogonal Coupling (sidebar p. 622: mathematical perpendicular independence applied to monitoring vs. CatalogCheckout) and enumerates all 3 advantages and 3 disadvantages of Sidecar & Service Mesh in Table 20-1 (p. 623).

**What we infer:**
- Table 20-1's first disadvantage ('must implement a sidecar per platform') explains why container-proxy sidecars like Envoy/Istio became dominant over language-specific operational libraries in polyglot environments.
- When teams use Hexagonal Architecture inside a Modular Monolith (Ch. 11), keeping the persistence port thin rather than chasing mythical 'database-engine swappability' honors Eric Evans' DDD insight cleanly.

*The pattern-vs-implementation decision matrix below is an original created example applying Section 20.1's 'pattern first, implementation second' workflow.*

### Worked Example (Created): Choosing the Right Implementation for Orthogonal Domain/Ops Separation
- **Scenario:** Two teams need the exact same architectural pattern (separating business logic from telemetry, auth, and external I/O): Team A maintains a single-stack Java Modular Monolith; Team B runs 25 polyglot Go/Python/Java microservices.
- **Implementation:** Pick the pattern first (Orthogonal Domain/Ops Separation), then match implementation to each team's architecture style.

```text
Shared Pattern: Separate Domain Logic from Orthogonal Operational Concerns

Team A (Modular Monolith, 1 JVM stack):
  -> Implementation: Hexagonal (Ports & Adapters) for SMS/Email/Test/Admin adapters,
     while keeping domain DB schema intentionally coupled to domain logic (per DDD!).

Team B (25 Polyglot Microservices):
  -> Implementation: Container Sidecar + Service Mesh (Envoy/Istio) owned by Platform team,
     avoiding per-language SDK drift while watching Table 20-1 sidecar complexity.
```

- **Outcome:** Neither team falls for a one-size-fits-all 'best practice': Team A avoids unnecessary Istio overhead, while Team B gets uniform polyglot ops control without breaking bounded contexts.

### How to Apply
1. Name the underlying architectural pattern explicitly before evaluating vendor tools or frameworks.
2. Identify orthogonal operational concerns (monitoring, logging, auth, circuit breakers) separately from domain hierarchy.
3. Use Ports & Adapters for single-process modular services without pretending database schemas are unrelated to domain logic.
4. Use Sidecar + Service Mesh for distributed polyglot microservices after weighing Table 20-1's per-platform cost, complexity, and drift trade-offs.
- **Where to use:** Structuring cross-cutting operational infrastructure cleanly across Modular Monoliths, Service-Based systems, or Microservices.
- **When NOT to use:** Never cite 'Hexagonal Architecture' or 'Service Mesh' as an unquestioned 'best practice' without verifying how it impacts data fidelity and operational complexity.
- **Verification:** Can you state (1) the underlying pattern, (2) why your chosen implementation beats alternatives here, and (3) its top 3 trade-offs?

### Trade-Offs & Common Mistakes
- **Sidecar & Service Mesh implementation (Table 20-1, p. 623)** Gains consistent isolated operational coupling, coherent infrastructure coordination, and flexible team/centralized/hybrid ownership—at the cost of per-platform sidecar implementation, growing sidecar complexity, and potential drift across independent teams.
- [Anti-pattern] Invoking 'best practices' to skip trade-off analysis.
- [Anti-pattern] Confusing a specific tool/framework with the underlying architectural pattern.
- [Anti-pattern] Applying literal pre-DDD Hexagonal DB-adapter isolation inside Microservices, fracturing bounded-context data cohesion.

### Links
- [generalizes] **microservices-architecture/sec-18-2-sidecars-service-mesh-frontends-and-communication**: Section 20.1 generalizes Chapter 18's Sidecar and Service Mesh into the broader Orthogonal Coupling reuse pattern alongside Hexagonal Architecture.

- **Search terms:** architecture patterns vs styles vs best practices vs implementations orthogonal coupling Hexagonal Architecture Alistair Cockburn Ports and Adapters 4 of 6 sides Eric Evans DDD database adapter Sidecar Service Mesh Table 20-1 padrões de arquitetura acoplamento ortogonal arquitetura hexagonal portas e adaptadores

---

## §20.2 · Communication Patterns (Orchestration vs. Choreography, CQRS) & Infrastructure Patterns (Single-Broker vs. Domain-Broker) (pp. 623–639)

> **Plain idea:** Orchestration and Choreography exhibit mirror-image trade-offs across every distributed style (Orchestration wins centralized workflow, error handling, recoverability, and queryable state; Choreography wins responsiveness, scalability, fault tolerance, and service decoupling—and remember the Second Law: never evaluate trade-offs once and assume they stay fixed!). CQRS splits monolithic Read/Write databases into separate Write (DB or durable queue) and asynchronously synced Read datastores to support divergent read/write volumes, models, and security. Finally, in EDA infrastructure, brokers themselves create coupling: choose between Single-Broker (central discovery, minimal infra vs. SPOF & throughput limits) and Domain-Broker (better isolation, domain alignment, scalability vs. harder discovery, higher cost, more moving parts).

**Orchestration vs. Choreography** (**Figure 20-2**, pp. 624–629): Regardless of whether an architecture calls it *mediation* (EDA Ch. 15) or *orchestration* (Microservices Ch. 18), the underlying communication pattern is identical across four collaborating services (`Service A`..`D`), revealing **perfectly symmetrical 4-vs-4 trade-offs**: **Orchestration advantages** = (1) *Centralized workflow* (unified state/behavior/boundary logic as complexity grows), (2) *Error handling* (clear workflow state owner), (3) *Recoverability* (retry logic when domain services suffer short outages), (4) *State management* (queryable transient workflow state). **Orchestration disadvantages** = (1) *Responsiveness* (all hops route through a potential orchestrator bottleneck), (2) *Fault tolerance* (potential single point of failure; redundancy adds complexity), (3) *Scalability* (extra coordination reduces parallelism), (4) *Service coupling* (tighter coupling to orchestrator). **Choreography** flips all eight traits identically: **advantages** = *Responsiveness* (fewer single bottlenecks, more parallelism), *Scalability* (independent scaling), *Fault tolerance* (multiple instances without one single choke point), *Service decoupling*; **disadvantages** = *Distributed workflow* (no single owner), *State management* (hard to query ongoing state), *Error handling* (domain services need workflow awareness), *Recoverability* (harder retries/corrections). Per the **Second Law**, architects must re-evaluate these trade-offs continuously per workflow—never 'once and done'.

**CQRS (Command-Query Responsibility Segregation)** (**Figure 20-3**, pp. 629–631): Applies across both distributed and some monolithic architectures whenever **read and write volumes diverge sharply**, or reads and writes need **security isolation** or **different data models**. Instead of one monolithic `Read/write` database (traditional Client/Server), CQRS directs transactional commands to a dedicated **`Write` datastore** (a database—or sometimes durable infrastructure like a **durable message queue**) that synchronizes (typically **asynchronously**) to a separate **`Read` database** optimized for queries—enabling distinct architecture characteristics per side.

**Infrastructure Coupling: Single-Broker vs. Domain-Broker Pattern** (**Figures 20-4 to 20-7**, **Tables 20-2 & 20-3**, pp. 631–639): Coupling extends beyond code, data, and APIs into **infrastructure**. Examining the 7-processor book-purchase EDA workflow (**Figure 20-4**, pp. 632–633: `Purchasing Book` -> `[PlaceOrder]` -> `Order Placement` -> `[order-created]` -> `Notification`, `Payment`, `Inventory` -> `Warehouse`, `Order Fulfillment`, `Shipping`), topics/queues in choreographed EDA are typically **owned by the sender** (**Figure 20-5**, p. 633: `Order placement` owns the topic/queue that `Payment` must discover and subscribe to). Two infrastructure patterns emerge: (1) **Single-Broker Pattern** (**Figure 20-6**, pp. 635–636; **Table 20-2**, p. 638): one shared broker serves the entire workflow—**Advantages**: *Centralized discovery* (plus single logging/monitoring/governance point) and *Least possible infrastructure*; **Disadvantages**: *Fault tolerance* (if the single broker crashes, the whole workflow halts) and *Throughput limits* (overload risk at scale). (2) **Domain-Broker Pattern** (**Figure 20-7**, pp. 637–638; **Table 20-3**, p. 639): assigns dedicated brokers aligned to domain boundaries (**4 domain brokers**: `Order placement + Payment`, `Order fulfillment + Shipping`, `Warehouse + Inventory`, and `Notification`)—**Advantages**: *Better isolation*, *Matches domain boundaries*, and *More scalable*; **Disadvantages**: *Harder queue/topic discovery*, *More infrastructure = more expensive*, and *More moving parts to maintain*. Neither is a 'best practice'—balance discovery against domain isolation.

### Principle: Treat Communication, Read/Write Data & Broker Topologies as Explicit Trade-Off Axes
- **Rule:** Evaluate Orchestration vs. Choreography per workflow (not system-wide), apply CQRS only when read/write scale, security, or models genuinely diverge, and align broker topology (Single-Broker vs. Domain-Broker) with your discovery-vs-isolation priorities.
- **Rationale:** Infrastructure brokers and read/write datastores shape fault tolerance, throughput, and team autonomy just as deeply as service code boundaries do.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Presents Figure 20-2 (pp. 625–626) and enumerates all 4 advantages and 4 disadvantages of Orchestration vs. all 4 advantages and 4 disadvantages of Choreography (pp. 626–629), invoking the Second Law.
- Presents CQRS vs. Client/Server (Figure 20-3, pp. 629–631), noting Write datastore can be a DB or durable message queue syncing typically asynchronously to a Read DB with separate models/security/-ilities.
- Traces the 7-service Order Placement EDA flow (Figure 20-4, p. 632), sender ownership of topics/queues (Figure 20-5, p. 633), Single-Broker (Figure 20-6 & Table 20-2, pp. 635–638), and Domain-Broker (Figure 20-7 & Table 20-3, pp. 637–639).

**What we infer:**
- Single-Broker vs. Domain-Broker is essentially the infrastructure mirror of Monolithic DB vs. Domain-Partitioned DB: a single shared Kafka/RabbitMQ cluster gives effortless discovery early on, but becomes a cross-domain blast radius as independent product lines grow.
- Combining CQRS with Event-Driven Architecture lets the `Write` store act as a durable event log while multiple specialized `Read` projections (Elasticsearch, Redis, analytics warehouse) serve divergent query patterns.

*The hybrid workflow + CQRS + Domain-Broker blueprint below is an original created example showing how all three Chapter 20 patterns compose cleanly inside one e-commerce platform.*

### Worked Example (Created): Composing CQRS, Per-Workflow Orchestration/Choreography & Domain-Brokers in E-Commerce
- **Scenario:** An online bookstore handles 100× more product searches than orders, faces complex refund error handling, and suffered a full-company outage when a noisy Warehouse event storm saturated its single RabbitMQ broker.
- **Implementation:** Apply all three Chapter 20 patterns selectively where their trade-offs win.

```text
1. Communication per workflow (Fig. 20-2):
   - Refund workflow (complex error/retry/audit state) -> Localized Orchestrator
   - Notification emails (high fan-out, fire-and-forget) -> Choreographed events
2. Data communication (Fig. 20-3 CQRS):
   - Catalog Write (ACID PostgreSQL) --async sync--> Catalog Read (Elasticsearch, 100x read scale)
3. Broker infrastructure (Fig. 20-7 Domain-Broker):
   - Split single RabbitMQ into Ordering Broker, Inventory/Warehouse Broker, Fulfillment Broker & Notif Broker
   - Result: Warehouse event storm stays isolated inside Inventory Broker; Checkout keeps running!
```

- **Outcome:** Warehouse spikes no longer impact Checkout, product reads scale 100× independently of writes, and refund recovery stays clean and queryable.

### How to Apply
1. Pick Orchestration for workflows requiring queryable state, strict retry/recoverability, and centralized error handling; pick Choreography when responsiveness, scale, and decoupling dominate.
2. Adopt CQRS only when read/write ratios, security zones, or query vs. write schemas justify asynchronous sync lag.
3. Start small EDA systems with Single-Broker for simplicity and discovery, and migrate to Domain-Broker once throughput limits or cross-domain blast radius outweigh extra infrastructure cost.
- **Where to use:** Distributed systems (Microservices, EDA, Service-Based) tuning communication, data access, and messaging infrastructure trade-offs.
- **When NOT to use:** Avoid CQRS for balanced CRUD tables where eventual consistency adds unnecessary bugs, and avoid Domain-Broker sprawl in tiny 3-service startups.
- **Verification:** Can you point to concrete read/write divergence, workflow error-handling needs, or broker failure-isolation requirements justifying every CQRS, Orchestrator, and Domain-Broker you operate?

### Trade-Offs & Common Mistakes
- **Single-Broker (Table 20-2) vs. Domain-Broker (Table 20-3) in EDA** Single-Broker optimizes centralized discovery and minimal infrastructure at the risk of single-point-of-failure outages and throughput ceilings; Domain-Broker optimizes isolation, domain alignment, and scalability at the cost of harder topic discovery, higher infrastructure spend, and more moving parts.
- [Anti-pattern] Applying CQRS universally as a 'best practice' on simple low-traffic CRUD services.
- [Anti-pattern] Assuming a single global message broker has infinite fault tolerance and throughput across unrelated business domains.
- [Anti-pattern] Running trade-off analysis once for Orchestration vs. Choreography and forcing every workflow in the enterprise into that single choice.

### Links
- [generalizes] **event-driven-architecture/sec-15-1-broker-vs-mediator-topologies**: Chapter 20 elevates Chapter 15's Mediator vs. Broker topologies into reusable Orchestration vs. Choreography and Domain-Broker infrastructure patterns.

- **Search terms:** orchestration vs choreography 4 advantages 4 disadvantages Second Law CQRS Command Query Responsibility Segregation Write Read datastore durable queue Single-Broker Table 20-2 Domain-Broker Table 20-3 sender owns topic queue Order placement Payment Warehouse Inventory Fulfillment Shipping Notification orquestração coreografia CQRS Single-Broker Domain-Broker

---

## All 7 Inspected Figures (Original Redraws)

### Figure 20-1 (p. 620, PDF 620) — The Hexagonal Architecture (Ports & Adapters) Pattern
- **What it shows:** Application (core) hexagon using 4 of its 6 sides (Business events, Notification, Persistence, Administration) surrounded by an Adapters boundary holding UI, Test script, Logging, Admin CLI, SMS, Email, DB, and File adapters.
- **How to read:** Notice the two unused top/bottom horizontal edges of the hexagon (Alistair Cockburn's famous naming story) and note the DB adapter on the lower-right edge (the pre-DDD caveat).
- **Key insight:** Hexagonal Architecture separates domain from external I/O generally, but its literal treatment of the database as a pluggable adapter conflicts with DDD bounded contexts.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-20-1.svg

```text
  [UI][Test] -> (Business events)  /  Application  \  (Notification) -> [SMS][Email]
  [Log][CLI] -> (Administration)   \    (core)     /  (Persistence)  -> [DB][File]
```

### Figure 20-2 (p. 626, PDF 626) — Orchestration and Choreography in a Microservices Architecture
- **What it shows:** Top box (Orchestration): a central Orchestrator calling Services A, B, C, and D (each with its own schema/DB); Bottom box (Choreography): Services A -> B -> C -> D collaborating directly via dotted event arrows with no central coordinator.
- **How to read:** Compare the hub-and-spoke topology above with the peer-to-peer chain below to visualize why their 8 trade-offs are exact mirror images.
- **Key insight:** Orchestration buys centralized state, error handling, and recoverability; Choreography buys responsiveness, scalability, fault tolerance, and decoupling.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-20-2.svg

```text
  Orchestration: [Orchestrator] -> [Svc A][Svc B][Svc C][Svc D]
  Choreography:  [Svc A] ..> [Svc B] ..> [Svc C] ..> [Svc D]
```

### Figure 20-3 (p. 630, PDF 630) — Client/Server vs. CQRS
- **What it shows:** Left: Client/Server application reading and writing a single Read/write database; Right: CQRS application writing to a Write datastore (DB or durable queue) that syncs asynchronously to a dedicated Read database.
- **How to read:** Follow the split arrow loop on the right: Write path down -> async sync arrow -> Read path up.
- **Key insight:** Splitting read and write datastores lets architects tune completely different scalability, security, and data models on each side.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-20-3.svg

```text
  Client/Server: [App] <==> (Read/Write DB)
  CQRS:          [App] --write--> (Write Store) --async--> (Read DB) --read--> [App]
```

### Figure 20-4 (p. 633, PDF 633) — An Order-Placement Workflow Implemented in Event-Driven Architecture
- **What it shows:** Full book-purchase EDA flow: Purchasing Book -> [PlaceOrder] -> Order Placement -> [order-created] -> Notification ([email-sent]), Payment ([payment-denied]/[payment-applied]), Inventory ([inventory-updated] -> Warehouse -> [inventory-resupplied]); [payment-applied] -> Order Fulfillment -> [order-fulfilled] -> Shipping -> [order-shipped], with status events feeding Notification.
- **How to read:** Trace every pill channel `[event-name]` as a broker topic or queue that must be owned and hosted somewhere in infrastructure.
- **Key insight:** Even in decoupled event choreography, every event channel creates an infrastructure dependency that must be architected deliberately.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-20-4.svg

```text
  [Purchase]->[OrderPlacement]->[order-created]->[Notification | Payment->Fulfillment->Shipping | Inventory->Warehouse]
```

### Figure 20-5 (p. 633, PDF 633) — In Event-Driven Choreography, the Topic or Queue Is Typically Owned by the Sender
- **What it shows:** Dashed ownership boundary enclosing Order placement AND its outbound topic/queue, while Payment sits outside and must know that broker/topic address to subscribe.
- **How to read:** Notice the broker queue sits *inside* Order placement's dashed infrastructure box, not Payment's.
- **Key insight:** Sender ownership of event channels exposes infrastructure coupling—leading directly to the Single-Broker vs. Domain-Broker choice.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-20-5.svg

```text
  +--- Owned by Sender ---+
  | [Order placement] ..> (Topic/Queue) | ..> [Payment]
  +-----------------------+
```

### Figure 20-6 (p. 636, PDF 636) — Using a Single Broker for the Entire Workflow
- **What it shows:** One outer dashed boundary enclosing all 7 services (Order placement, Payment, Order fulfillment, Warehouse, Inventory, Notification, Shipping) publishing and subscribing exclusively through a single central Broker.
- **How to read:** Notice every single service arrow converges onto the one central Broker—easy to discover and monitor, yet one crash halts everything.
- **Key insight:** Single-Broker minimizes infrastructure and centralizes discovery/governance at the risk of single-point-of-failure outages and throughput ceilings.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-20-6.svg

```text
  [OrderPlacement][Payment][Fulfillment][Warehouse][Inventory][Notification][Shipping] <==> [1 SINGLE BROKER]
```

### Figure 20-7 (p. 638, PDF 638) — Using the Domain-Broker Pattern to Assign Infrastructure Ownership
- **What it shows:** Four separate domain-aligned broker boundaries: Ordering/Payment Broker (Order placement + Payment), Fulfillment Broker (Order fulfillment + Shipping), Inventory Broker (Warehouse + Inventory), and Notification Broker (Notification), exchanging cross-domain events cleanly.
- **How to read:** Compare with Figure 20-6: splitting one global broker into four domain brokers isolates failure blast radius and scales traffic per domain.
- **Key insight:** Domain-Broker extends domain partitioning down into messaging infrastructure—trading harder topic discovery and higher cost for fault isolation and scalability.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-20-7.svg

```text
  [Order+Pay + B1] ..> [Fulfill+Ship + B2] ..> [Notif + B4]   |   [B1] ..> [Warehouse+Inv + B3]
```
