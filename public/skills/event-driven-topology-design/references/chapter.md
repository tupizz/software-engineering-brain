# Reference Chapters for `event-driven-topology-design`

## Ch. 15: Event-Driven Architecture Style

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** II · Architecture Styles
- **Pages:** pp. 362–462
- **Focus:** Async Events, Broker & Mediator
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#event-driven-architecture

> **Core idea:** Event-Driven Architecture (EDA) is a distributed, asynchronous style built around decoupled event processors reacting to initiating and derived events—achieving 5-star responsiveness, scalability, elasticity, fault tolerance, and evolvability at the trade-off of low simplicity, eventual consistency, and difficult testing and error handling.

### Section-by-Section Map

- **15.1 · Request-Based vs. Event-Based Models, Events vs. Messages & Derived Events:** Request-based models handle deterministic, data-driven queries synchronously via a request orchestrator; event-based models react asynchronously to things that already happened. An Event announces a past fact (broadcast 1-to-many via topic/stream, no reply expected, e.g., `order_placed`), whereas a Message is a directed command/query (point-to-point 1-to-1 via queue, often expecting a reply, e.g., `apply_payment`). Event processors react to initiating events and emit Derived Events—including Extensible Derived Events emitted even when no consumer currently listens (e.g., `email_sent` enabling a future `EmailAnalyzer` with zero changes)—while guarding against infinite Poison Event loops.
  - Broadcasting a command over a pub/sub topic does NOT make it an event—semantics (past fact vs. command) define the difference.
  - Always emit derived events for completed actions to provide built-in architectural extensibility hooks.
  - Prevent Poison Events: ensure cyclic event chains (e.g., Inventory -> Warehouse -> Inventory) do not re-emit the triggering event endlessly.
- **15.2 · Async Responsiveness, Dynamic Quantum Entanglement & Event Payload Spectrum:** Asynchronous fire-and-forget boosts Responsiveness (perceived user wait drops from 3,100 ms to 25 ms) without changing end-to-end Performance (still ~3,025 ms), and prevents Dynamic Quantum Entanglement (synchronous calls collapsing separate quanta into one failure domain). Expanded in the 2nd Edition: Event Payloads exist on a spectrum from Data-Based (full 500 KB order payload—high performance/scale, zero DB reads, but stale data races, contract versioning pain, and stamp coupling) to Key-Based (`{"order_id":"123"}`—single source of truth, tiny bandwidth, easy contracts, but DB read bottlenecks and risk of Anemic Events missing before/after context on updates). Likewise, balance event granularity between overly coarse events (`fraud_checked`) and the Swarm of Gnats antipattern (firing separate fine events per updated field).
  - Responsiveness = how fast the user gets acknowledgment; Performance = how fast end-to-end work finishes.
  - Avoid Anemic Events on update actions by including changed fields with before/after values; avoid Swarm of Gnats by grouping related state changes into one domain outcome event.
  - Payload choice is per-event, not all-or-nothing across the entire system.
- **15.3 · Error Handling (Workflow Event), Preventing Data Loss & Request-Reply Messaging:** The reactive Workflow Event pattern preserves responsiveness under async errors via Delegation, Containment, and Repair: failing consumers delegate bad messages (e.g., `'8756 SHARES'`) to a Workflow Processor that fixes deterministic/ML-detectable anomalies and republishes—or escalates to a human dashboard—noting out-of-order replay trade-offs (solvable with per-account FIFO holding queues). The Event Forwarding pattern prevents data loss across 3 failure points using: (1) Persistent queues + Synchronous Send (producer -> broker), (2) Client Acknowledge Mode instead of auto-ack (broker -> consumer), and (3) ACID DB commit + Last Participant Support / LPS (consumer -> DB). Pseudo-synchronous Request-Reply uses a Request Queue + Reply Queue matched preferably by Correlation ID (CID) rather than temporary queues (which degrade broker throughput at scale).
  - Never stall an event consumer queue debugging a malformed event—delegate to a Workflow Processor immediately to preserve throughput.
  - Eliminate async data loss end-to-end by combining Persistent Queues + Sync Send + Client Ack Mode + ACID Commit/LPS.
  - Prefer Correlation IDs over temporary queues for Request-Reply messaging under high concurrency.
- **15.4 · Broker (Choreographed) vs. Mediator Topology, Data Topologies, Governance & Ratings:** Choreographed (Broker) EDA maximizes decoupling, performance, and scalability via broadcast events, whereas Mediated EDA introduces domain-scoped Event Mediators sending point-to-point commands to control multi-step ordering, state tracking, error recovery, and restarts—choosing Simple (Camel/Mule/Spring Integration), BPEL (dynamic conditionals), or BPM (long-running human approvals) via a Mediator Delegation chain (Fig 15-26). EDA Data Topologies span Monolithic DB (zero sync calls, 1 quantum, poor fault tolerance/change control), Domain DBs (balanced isolation, occasional sync calls), and Dedicated DB-per-processor (max scale/isolation, highest risk of sync inter-processor calls). Governance tracks contract churn, unused stamp-coupling fields, and forbidden synchronous calls. 2nd Ed. Ratings (Fig 15-39): Cost `$$$$`, Domain & Technical, 1 to many quanta; Simplicity 1★, Modularity 4★; Maintainability 4★, Testability 2★, Deployability 3★, Evolvability 5★; Responsiveness 5★, Scalability 5★, Elasticity 5★, Fault tolerance 5★.
  - EDA is the only style sweeping 5★ across ALL FOUR operational traits plus 5★ Evolvability—paired with 1★ Simplicity and 2★ Testability.
  - Hybrid Broker + Mediator is common in production: mediate the core happy-path steps while choreographing dynamic exceptions and side effects.
  - Remember: sharing one DB or using blocking Request-Reply collapses async processors back into a single architectural quantum.

### Theoretical Foundation

Event-Driven Architecture flips the control model of software from imperative request-response to reactive event propagation—analogous to a relay race where each processor completes its leg, hands off a derived event baton, and immediately moves on. This architectural inversion unlocks unmatched responsiveness, elastic parallel scaling via competing consumers, fault tolerance via broker backpressure, and 5-star evolvability through extensible derived events.

Every superpower in EDA carries a sharp twin trade-off. Non-deterministic event trees make end-to-end testing, workflow state visibility, and transaction restarts notoriously hard. Even though dynamic coupling is loose, static coupling hides inside event payload contracts—forcing careful per-event calibration across the Data-Based vs. Key-Based payload spectrum to dodge both Stamp Coupling and Anemic Events.

Choosing between Choreographed (Broker) and Mediated topologies—and among Monolithic, Domain, and Dedicated data stores—is fundamentally a balancing act between workflow control/consistency and extreme throughput/decoupling. When most interactions are deterministic data queries needing strict workflow certainty, request-based styles like Microservices or Service-Based are a cleaner fit.

### Principles & Heuristics

- **Emit Extensible Derived Events Without Poison Loops:** Announce completed domain actions via outcome-focused derived events even with zero current subscribers, while verifying no cyclic re-triggering path exists. *(Extensible derived events enable zero-modification feature additions later, whereas unchecked cyclic events trigger catastrophic Poison Event storms.)*
- **Contain Errors Asynchronously via Workflow Event Delegation:** Delegate poison/malformed messages immediately to a repair/error processor rather than blocking consumer queues, and guarantee zero loss with persistent queues + sync send + client ack + LPS. *(Blocking on a single bad message destroys EDA responsiveness for every valid message waiting behind it.)*

### Inspected Diagrams & Visual Models

#### Figure 15-25 & 15-39 (p. 455) — EDA Mediator vs. Broker Topologies & 2nd Edition Star Ratings

- **What it shows:** Figure 15-25 (p. 422) illustrates the Mediator Topology: Initiating Event -> Event Queue -> Event Mediator -> dedicated Event Channels (queues) -> Event Processors returning acknowledgments to the Mediator. Figure 15-39 (p. 455) displays EDA's 2nd Edition ratings: Cost $$$$, Domain & Technical, 1 to many quanta; Simplicity 1/5, Modularity 4/5; Maintainability 4/5, Testability 2/5, Deployability 3/5, Evolvability 5/5; Responsiveness 5/5, Scalability 5/5, Elasticity 5/5, Fault tolerance 5/5.
- **Key insight:** EDA trades Simplicity (1★) and Testability (2★) for an unmatched 5★ sweep across Evolvability, Responsiveness, Scalability, Elasticity, and Fault Tolerance.

```text
BROKER (Choreographed: Events / Pub-Sub)   MEDIATOR (Orchestrated: Commands / Queues)
  [Init Event] -> (Topic) -> [Proc A]        [Init Event] -> [Queue] -> [EVENT MEDIATOR]
                     |                                                      |  |  |
              (Derived Topic)                                      (Cmd Q1) (Cmd Q2) (Cmd Q3)
                 /       \                                            v       v       v
            [Proc B]   [Proc C]                                    [Proc A][Proc B][Proc C]
                                                                      \____(acks)____/
  EDA Ratings (FSA 2nd Ed.): Cost: $$$$ | Domain & Tech | 1..N Quanta
  Simpl:1 Mod:4 | Maint:4 Test:2 Deploy:3 Evol:5 | Resp:5 Scale:5 Elastic:5 Fault:5
```

### Worked Practical Examples

#### Trade Placement Error Containment with the Reactive Workflow Event Pattern

- **Scenario:** An investment firm receives async equity trade baskets (`ACCOUNT,SIDE,SYMBOL,SHARES`). One malformed record (`2WE35HF6DHF,BUY,AAPL,8756 SHARES`) throws `NumberFormatException` in `TradePlacement` with no synchronous user waiting.
- **Implementation:** Catch the parse failure, immediately publish the bad message + exception context to `trade-error.queue` (preserving throughput on subsequent valid trades), have `TradePlacementError` programmatically strip the stray `' SHARES'` suffix and resubmit to `trade.queue` (or route unknown anomalies to an operations dashboard), and buffer same-account trades in a per-account FIFO holding queue if strict per-account ordering is mandatory.

```text
[Trade Queue] --> [TradePlacement]
                        |-- valid -----> execute trade immediately
                        |-- parse err -> [Error Queue] -> [TradePlacementError]
                                                             |-- auto-fix '8756 SHARES' -> '8756'
                                                             |   --> republish to [Trade Queue]
                                                             |-- unfixable -> [Ops Dashboard]
                                                                              (manual edit + replay)
```

- **Outcome:** Throughput never stalls on malformed partner feeds, deterministic data glitches self-heal automatically, and novel errors escalate cleanly to operators without data loss.

### How to Apply

1. Validate that the domain is genuinely event/action-driven (e.g., bidding, order lifecycle, IoT/alerts) rather than deterministic CRUD/query-heavy.
2. Select Broker (maximum decoupling/scale), Mediator (strict step order/state/error recovery via Simple/BPEL/BPM), or a Hybrid of both.
3. Calibrate each event's payload individually on the Key-Based <-> Data-Based spectrum (avoiding both Stamp Coupling and Anemic Events) and avoid Swarm of Gnats.
4. Implement zero-data-loss Event Forwarding (persistent queues + sync send + client ack + LPS), Workflow Event error delegation, and observability fitness functions tracking unused contract fields and unintended synchronous calls.

- **Where to use:** High-responsiveness, high-elasticity, dynamic parallel workflows such as live bidding (GGG), e-commerce order processing, real-time fraud/risk detection, and situational awareness systems.
- **When to avoid:** Avoid for well-structured request-response data lookups requiring strong immediate consistency, deterministic workflow certainty, or simple low-budget apps.
- **Verification check:** Are Poison Event cycles impossible, are all 3 data-loss points protected, are error events delegated without stalling queues, and are synchronous calls between event processors tracked via governance logs?

### Engineering Trade-Offs

- **Broker (Choreographed) vs. Mediator (Orchestrated) EDA Topology?** Broker maximizes responsiveness, scalability, fault tolerance, and decoupling, but sacrifices workflow control, error handling, and restartability. Mediator centralizes ordering, state, error recovery, and restarts, at the cost of tighter coupling, potential mediator bottlenecks, and slightly lower throughput.
- **Data-Based vs. Key-Based Event Payloads?** Data-based payloads maximize performance/scale and work with restricted per-service databases, but introduce stale-data overwrites, brittle contract versioning, stamp coupling, and high bandwidth cost. Key-based payloads preserve a single source of truth, minimal bandwidth, and schema simplicity, at the cost of database read bottlenecks and Anemic Event risks.

### Event-Driven Data Payloads & Database Topologies Trade-Off Matrix (Ch. 15)

| Dimension / Option | Performance & Scale | Fault Tolerance & Change Control | Consistency & Coupling Trade-Off |
| --- | --- | --- | --- |
| Data-Based Payload | High (no DB lookups) | Low (contract versioning & stamp coupling) | Risk of stale out-of-order overwrites; high bandwidth |
| Key-Based Payload | Lower (DB lookup per consumer) | High (minimal stable contract) | Single source of truth; watch for Anemic Events on updates |
| EDA + Monolithic DB | Bottlenecked at central DB | Low (1 quantum; schema hits all processors) | Zero synchronous inter-processor calls needed |
| EDA + Domain DBs | High (per-domain DB scaling) | Good (domain-scoped isolation & backpressure) | Occasional cross-domain sync calls—monitor carefully |
| EDA + Dedicated DB/Processor | Highest per-processor scale | Highest isolation & change control | Highest cost and risk of synchronous data-fetch calls |

### Anti-Patterns & AI-Era Traps

- Poison Events: cyclic derived event loops burning infinite broker and processor capacity.
- Swarm of Gnats & Anemic Events: either flooding the bus with one tiny event per modified field or stripping update events of before/after context.
- LLM trap: Treating `auto-ack` queues + async publish without sync-send/client-ack/LPS as 'reliable messaging', silently losing events on crashes.

### Big-Picture Connections

- **arch-hard-parts** (Eventual consistency, async sagas & contract governance): SAHP extends Ch. 15's event-driven patterns into full distributed saga matrices and stamp-coupling bandwidth governance.
- **fundamentos-arq** (Single-Broker vs. Domain-Broker & Orchestration vs. Choreography (Ch. 20)): Ch. 20 distills the broker ownership and orchestration/choreography mechanics from Ch. 15 into reusable cross-style patterns.

---

## Ch. 20: Architecture Patterns

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** II · Architecture Styles
- **Pages:** pp. 617–639
- **Focus:** Reuse, Comms & Infra Patterns
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#architecture-patterns

> **Core idea:** NEW in the 2nd Edition: Architecture Patterns are contextualized, reusable solutions (never brainless 'best practices') orthogonal to macro-styles—illustrated across Reuse (Hexagonal/Ports & Adapters vs. Sidecar & Service Mesh via orthogonal coupling), Communication (Orchestration vs. Choreography and CQRS), and Infrastructure (Single-Broker vs. Domain-Broker).

### Section-by-Section Map

- **20.1 · Patterns vs. Implementations vs. 'Best Practices' & Reuse Patterns (Hexagonal vs. Service Mesh):** Unlike macro Architecture Styles, Patterns solve specific recurring architectural problems—and calling anything a 'best practice' lets architects turn off their brains instead of analyzing trade-offs. Identify the PATTERN first, then pick the best IMPLEMENTATION. For separating domain decoupling from operational reuse (Orthogonal Coupling—two independent concerns intersecting cleanly at right angles), two famous implementations exist: Hexagonal Architecture (Ports & Adapters, Alistair Cockburn—which historically treated the DB as just another pluggable adapter, clashing with DDD's insight that data schemas ARE domain logic!) and Sidecar / Service Mesh (preferred modern microservices implementation, trading per-platform sidecars and implementation drift for unified operational governance).
  - Never confuse a pattern (separating domain from operational concerns) with a single implementation (Hexagonal vs. Service Mesh).
  - Caution with literal Hexagonal Architecture in Microservices: treating the DB schema as an external plug-in violates DDD's principle that schema belongs to domain logic.
  - Sidecar/Service Mesh trade-offs (Table 20-1): consistent isolated operational coupling & shared ownership vs. per-platform sidecar maintenance, sidecar bloat, and team drift.
- **20.2 · Communication & Data Patterns: Orchestration vs. Choreography and CQRS:** Orchestration and Choreography are universal distributed communication patterns usable across Microservices, EDA, or Space-Based styles: Orchestration excels at centralized workflow state, error handling, and recoverability at the cost of responsiveness, scalability, fault-tolerance SPOFs, and tighter coupling; Choreography excels at responsiveness, scalability, fault tolerance, and decoupling at the cost of distributed state and hard error recovery. Command-Query Responsibility Segregation (CQRS, Fig 20-3) splits monolithic read/write DB traffic into a dedicated Write store synchronized (usually asynchronously) to an optimized Read store—allowing separate operational '-ilities', independent security zones, and tailored polyglot data models for reads versus writes.
  - Recognize identical trade-off patterns hiding under different style names (e.g., EDA Mediation == Microservices Orchestration).
  - Apply CQRS when read and write volumes, security boundaries, or query data models diverge sharply.
  - CQRS introduces eventual consistency lag between the Write store and the Read projection.
- **20.3 · Infrastructure Patterns: Single-Broker vs. Domain-Broker Pattern:** Coupling extends beyond code and data directly into infrastructure. In event-driven workflows, placing all topics/queues on a Single Broker (Fig 20-6, Table 20-2) offers centralized discovery, unified monitoring, and minimal infrastructure footprint, but creates a catastrophic single point of failure and throughput ceiling. The Domain-Broker Pattern (Fig 20-7, Table 20-3) aligns broker ownership with domain boundaries—each group of related services shares a dedicated domain broker, yielding stronger fault isolation, domain alignment, and scalability at the trade-off of harder cross-domain topic discovery, higher infrastructure cost, and more moving parts to operate.
  - Infrastructure coupling can silently collapse domain isolation: one crashed Single Broker halts every domain workflow simultaneously.
  - Domain-Broker aligns infrastructure blast radius with domain boundaries—balancing isolation/scale against discovery simplicity and ops cost.
  - Neither Single-Broker nor Domain-Broker is a 'best practice'—re-evaluate per scale, fault-tolerance, and budget context.

### Theoretical Foundation

Adding Chapter 20 in the 2nd Edition clarifies one of software architecture's persistent confusions: Architecture Styles define macro-topologies, while Architecture Patterns solve recurring localized problems—reuse, communication, data separation, and infrastructure coupling—that cut orthogonally across multiple styles. Treating patterns as 'best practices' short-circuits trade-off thinking; treating them as named contextual trade-off toolkits sharpens engineering judgment.

The chapter's concept of Orthogonal Coupling unlocks cleaner thinking about cross-cutting capabilities. Domain logic and operational infrastructure (logging, auth, circuit breaking) are conceptually independent yet must intersect at every service. Seeing Hexagonal Architecture (Ports & Adapters) and Service Mesh (Sidecars) as two competing implementations of the same orthogonal-separation pattern immediately exposes why literal Hexagonal database-as-adapter clashes with DDD bounded contexts while Sidecars solve microservices operational reuse cleanly.

Finally, extending pattern analysis into CQRS and Domain-Broker infrastructure proves that coupling lives at every layer of a system—code, runtime calls, read/write data models, and message brokers. Mastering both the pattern and its trade-off table prevents accidental single points of failure.

### Principles & Heuristics

- **Identify the Pattern First, Choose the Implementation Second:** Separate the underlying architectural concern (e.g., orthogonal operational separation, read/write asymmetry) from specific vendor tools or textbook realizations. *(Tools mix patterns with varying fidelity; recognizing the root pattern exposes its true trade-offs immediately.)*
- **Align Infrastructure Boundaries with Fault-Isolation Needs:** Evaluate infrastructure coupling (brokers, shared caches, gateways) with the same rigor as code coupling—partitioning into Domain-Brokers when a single broker becomes an unacceptable SPOF or bottleneck. *(Domain-partitioned services sharing one fragile broker still fail together during a broker outage.)*

### Inspected Diagrams & Visual Models

#### Figure 20-1 & 20-3 (p. 630) — Hexagonal (Ports & Adapters) & Client/Server vs. CQRS Patterns

- **What it shows:** Figure 20-1 (p. 620) depicts Domain Logic inside a central hexagon ringed by Ports and Adapters (UI, Notifications, Test Harness, Persistence). Figure 20-3 (p. 630) contrasts standard Client/Server (single bidirectional arrow to one Read/Write DB) on the left with CQRS on the right (App writes to Write DB -> async sync -> Read DB -> App reads from Read DB).
- **Key insight:** Orthogonal separation patterns let architects isolate independent forces—whether operational telemetry (Sidecar/Hexagonal), read vs. write scaling (CQRS), or broker blast radius (Domain-Broker).

```text
CLIENT/SERVER vs. CQRS (Fig 20-3)         SINGLE vs. DOMAIN-BROKER (Fig 20-6/20-7)
  +---------+        +---------+           Single: [Order][Pay][Inv][Ship] -> (1 Broker)
  |   App   |        |   App   |                                               (SPOF!)
  +----+----+        +--|---^--+           Domain-Broker:
       v                |   |               [Order][Pay]  --> (Ordering Broker)
   (R/W DB)             v   |               [Inv][Whse]   --> (Inventory Broker)
                  (Write)->(Read)           [Fulfill][Shp]--> (Fulfillment Broker)
                    (async sync)
```

### Worked Practical Examples

#### Evolving a High-Read Order System from Single-Broker & Shared DB to CQRS + Domain-Broker

- **Scenario:** An e-commerce platform serves 50x more order-status/catalog reads than writes while an overloaded single Kafka/RabbitMQ broker causes shipping delays whenever marketing blasts hit the same broker.
- **Implementation:** Apply CQRS to isolate transactional Order writes on a normalized PostgreSQL primary asynchronously projected to denormalized Elastic/read-replica views for fast queries, and partition messaging infrastructure via the Domain-Broker pattern (separate Ordering, Fulfillment, and Marketing brokers) so marketing spikes never degrade checkout or shipping.

```text
CQRS Read/Write Separation:
  POST /orders  --> [Order Command Svc] --> (Write DB: Postgres ACID)
                                                |
                                          (CDC / Async Sync)
                                                v
  GET  /orders  --> [Order Query Svc]   <-- (Read DB: Denormalized Search/Cache)

Domain-Broker Infrastructure Isolation:
  Ordering Domain    --> [Broker: ordering-bus]     (high reliability)
  Fulfillment Domain --> [Broker: fulfillment-bus]  (warehouse SLA)
  Marketing Domain   --> [Broker: marketing-bus]    (bursty bulk traffic isolated)
```

- **Outcome:** Read queries scale independently with sub-50 ms latency using tailored projections, and marketing bursts can no longer take down order fulfillment.

### How to Apply

1. Audit recurring pain points inside your chosen style: operational drift, workflow state complexity, read/write asymmetry, or infrastructure SPOFs.
2. Name the underlying architectural pattern first (Orthogonal Reuse, Orchestration/Choreography, CQRS, Domain-Broker) before selecting a product.
3. Score the pattern's pros AND cons explicitly (e.g., CQRS eventual consistency lag; Domain-Broker discovery and ops cost; Sidecar platform overhead).
4. Apply the pattern selectively only to the subsystems that genuinely exhibit the triggering problem—never blanket-apply CQRS or Service Mesh everywhere.

- **Where to use:** Refining distributed or modular architectures to solve localized reuse, communication, read/write scaling, or infrastructure fault-isolation bottlenecks.
- **When to avoid:** Avoid applying CQRS, Service Mesh, or Domain-Brokers as default 'best practices' on small/simple systems where a single DB and single broker are completely adequate.
- **Verification check:** For every pattern adopted (Sidecar, CQRS, Orchestrator, Domain-Broker), is there an ADR explaining the specific triggering bottleneck and accepting its explicit negative trade-offs?

### Engineering Trade-Offs

- **Single-Broker vs. Domain-Broker in Event-Driven / Microservices ecosystems?** Single-Broker offers centralized discovery, unified observability, and lowest infrastructure cost, but introduces a global single point of failure and throughput ceiling. Domain-Broker improves fault isolation, domain alignment, and scalability at higher infrastructure cost, operational overhead, and harder cross-domain topic discovery.
- **Hexagonal (Ports & Adapters) vs. Sidecar / Service Mesh for Orthogonal Operational Concerns?** Hexagonal works inside single-process apps to decouple external adapters from core logic, but suffers conceptual ambiguity around database ownership in DDD/microservices. Sidecar/Service Mesh cleanly isolates cross-service operational telemetry and resilience across polyglot fleets, at the cost of platform-specific sidecars and mesh complexity.

### Chapter 20 Architecture Patterns: Concerns, Pros & Trade-Offs

| Pattern | Category | Key Advantages | Key Trade-Offs / Risks |
| --- | --- | --- | --- |
| Hexagonal (Ports & Adapters) | Reuse / Separation | General-purpose isolation of domain logic from external I/O & tests | Treating DB as external plug-in clashes with DDD domain schema ownership |
| Sidecar & Service Mesh | Reuse (Orthogonal) | Unified cross-fleet observability, resilience & platform-team ownership | Per-platform sidecar effort, sidecar bloat, team implementation drift |
| Orchestration vs. Choreography | Communication | Orch: state/errors/recovery; Chor: scale/speed/decoupling | Orch: bottleneck/SPOF/coupling; Chor: distributed state & hard error recovery |
| CQRS | Communication & Data | Independent read/write '-ilities', polyglot models, security isolation | Async sync lag (eventual consistency), dual-datastore operational overhead |
| Domain-Broker (vs. Single-Broker) | Infrastructure | Fault isolation aligned to domains, higher throughput scalability | Harder topic/queue discovery, higher infra cost, more moving parts |

### Anti-Patterns & AI-Era Traps

- Calling any pattern (CQRS, Hexagonal, Service Mesh) a 'best practice' and applying it blindly everywhere regardless of context.
- Applying CQRS to low-volume CRUD services with balanced reads/writes, paying eventual-consistency complexity for zero benefit.
- LLM trap: Implementing Hexagonal Architecture literally in a microservice by trying to make the relational database hot-swappable behind generic repository abstractions that cripple domain queries.

### Big-Picture Connections

- **pragmatic-programmer** (Orthogonality in software design): Ch. 20's Orthogonal Coupling directly elevates Pragmatic Programmer's orthogonality principle to distributed infrastructure patterns like Sidecars and CQRS.
- **arch-hard-parts** (Trade-offs across reuse, distributed data, and choreography/orchestration): Every pattern in Ch. 20 reflects the exact pattern-vs-trade-off methodology championed in SAHP.

