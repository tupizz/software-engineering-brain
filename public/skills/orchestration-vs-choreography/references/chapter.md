# Reference Chapters for `orchestration-vs-choreography`

## Ch. 11: Managing Distributed Workflows

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** II · Putting Things Back Together
- **Pages:** pp. 299–322 (PDF pp. 317–340)
- **Focus:** Orchestration vs. Choreography
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#managing-distributed-workflows

> **Core idea:** Never declare 'always use choreography'—every workflow carries inherent semantic coupling that implementation can worsen but never eliminate. Orchestration centralizes workflow control, state, error handling, and recoverability (at the cost of responsiveness, scalability, and coupling), whereas choreography maximizes parallelism, scalability, and decoupling (at the cost of distributed error links and state management).

### Section-by-Section Map

- **11.1 · Orchestration Communication Style (Mediator per Workflow):** Orchestration introduces a dedicated mediator per workflow (NEVER a global ESB coupling all workflows) to direct domain services like a symphony conductor. In the electronics purchasing example (Order Placement -> Payment -> async Fulfillment -> async Email), error scenarios like rejected payment or out-of-stock back orders are handled cleanly inside the orchestrator without adding new peer-to-peer communication links. Orchestration excels at centralized workflow, error handling, recoverability (retries), and queryable state, while trading away responsiveness, fault tolerance (potential orchestrator SPOF), scalability, and higher service coupling.
  - In microservices, build one focused orchestrator per workflow—never a centralized enterprise ESB.
  - Even complex error paths (payment failure, back-order refund) require zero new communication links in orchestration.
  - Orchestration shines as workflow branching, compensations, and error conditions grow.
- **11.2 · Choreography, Semantic Coupling & Workflow State Management:** Choreography removes the central conductor so services collaborate peer-to-peer via events/commands. Happy paths look simpler and scale brilliantly with high responsiveness and fault tolerance, but every error case (rejected payment, back order) forces additional cross-service communication links and scatters domain workflow knowledge. Because 'an architect can never reduce semantic coupling via implementation, only make it worse' (illustrated by Catalog Checkout smeared across technical layers vs. aligned in domain partitioning), state must live somewhere. Choreography offers three state-management patterns: Front Controller (first service holds state -> pseudo-orchestrator with chatter), Stateless Choreography (rebuild state on the fly by querying every service -> high network cost), and Stamp Coupling (carry workflow state inside message payloads -> larger contracts, no real-time status query).
  - Never judge choreography solely by its clean happy-path diagram—always diagram the worst error paths.
  - Implementation choices can never reduce inherent domain semantic coupling; they can only avoid amplifying it.
  - Choreography's sweet spot is high-scale, high-responsiveness workflows with simple or infrequent error handling.
- **11.3 · Sysops Squad Saga: Primary Ticket Workflow Trade-Off & ADR:** Addison and Austen model the primary Sysops Squad ticketing workflow (Ticket Management -> Ticket Assignment -> Routing -> Notification -> Completion -> Survey) in both choreography (Fig 11-15) and orchestration (Fig 11-16). Evaluating concrete business needs with Logan reveals: preventing lost/misrouted tickets -> Orchestration; querying live ticket status -> Tie (both work—not a zero-sum game!); complex cancellations, mobile disconnects, and expert reassignments -> Orchestration. They select Orchestration and document the potential orchestrator scalability bottleneck in an ADR.
  - Trade-off scoring is not zero-sum—both options can satisfy a criterion (like status queries).
  - When lost messages, cancellations, and mid-flight reassignments dominate, orchestration pays for itself immediately.

### Theoretical Foundation

Coordination is the third pillar of dynamic quantum coupling alongside communication and consistency. Engineers influenced by microservices dogma often treat choreography as universally superior because it eliminates a central coordinator. Yet Logan's maxim—'Never use absolutes in architecture, except when talking about absolutes'—applies acutely here: every business workflow possesses fixed semantic coupling dictated by the domain. As branching paths, cancellations, timeouts, and compensations multiply, that complexity must reside somewhere—either consolidated inside a workflow-specific orchestrator or smeared across every participating domain service.

Orchestration and choreography are exact trade-off mirrors. Orchestration provides a dedicated mediator per workflow (strictly avoiding monolithic global ESBs), giving teams centralized workflow visibility, error handling, retry recoverability, and easy state queries—at the cost of a coordination choke point that limits maximum scalability, adds a hop, and creates a potential fault-tolerance dependency. Choreography removes the bottleneck to maximize responsiveness, parallelism, scalability, and service decoupling, but pays heavily once error conditions force extra peer-to-peer links and require workarounds (Front Controller, Stateless Queries, or Stamp Coupling) to track transient workflow state.

Consequently, Figure 11-14 summarizes the core decision law: as workflow complexity rises, orchestration becomes proportionally more valuable. Choreography thrives on linear, high-throughput pipelines with rare or trivial failures; orchestration dominates stateful, error-rich operational workflows like customer ticket lifecycle management.

### Principles & Heuristics

- **Implementation Cannot Reduce Semantic Coupling:** Model workflow complexity honestly across all error and cancellation paths before choosing between orchestration and choreography; never assume removing an orchestrator removes workflow complexity. *(Eliminating an orchestrator on a complex workflow simply scatters state, retry logic, and error links across every domain service.)*
- **Use One Orchestrator Per Workflow, Never a Global ESB:** Scope every orchestrator strictly to a single business workflow so workflows remain independently deployable and scalable. *(A global ESB creates a massive static coupling point that collapses the entire distributed system back to a single architecture quantum.)*

### Inspected Diagrams & Visual Models

#### Figure 11-2 (p. 319) — Orchestration vs. Choreography Topology

- **What it shows:** Side-by-side comparison (PDF p. 319): on the left, Orchestration depicts a central hub/mediator directing surrounding services A–D with bidirectional control arrows; on the right, Choreography depicts peer services passing events directly among themselves with no central coordinator.
- **Key insight:** Orchestration absorbs error/state complexity into one coordinator at the cost of a hub; choreography eliminates the hub at the cost of peer-to-peer error mesh growth.

```text
  ORCHESTRATION (Mediator per workflow)        CHOREOGRAPHY (Peer-to-peer)
              +--------+                                  [Svc A]
              |  Svc A |                                  /     \
              +---^----+                                 v       v
                  |                              [Svc B] --------> [Svc C]
   [Svc D] <--> [ORCH] <--> [Svc B]                  ^               |
                  |                                   \             v
              +---v----+                               +-------- [Svc D]
              |  Svc C |
              +--------+                        (Each error case adds new links!)
   Best: Complex errors, state, retries         Best: High scale, simple linear flows
```

### Worked Practical Examples

#### Modeling Failure Paths Before Choosing Orchestration for Sysops Ticketing

- **Scenario:** The Sysops Squad primary ticket workflow spans Ticket Management, Ticket Assignment, Notification, and Survey, with real-world cancellations, lost mobile connectivity, and expert reassignments.
- **Implementation:** Diagram BOTH topologies including cancellation and expert-reassignment error paths, score non-zero-sum trade-offs (Workflow Control: Orch; State Query: Tie; Error Handling: Orch), and deploy a dedicated Ticket Orchestrator (not a global ESB) backed by an ADR.

```text
SYSOPS TICKET ORCHESTRATOR WORKFLOW (vs. Choreographed Error Web)
  [Ticket Orchestrator] (Dedicated to ticket workflow only)
     |--1. sync---> [Ticket Management]  (create/persist ticket)
     |--2. async--> [Ticket Assignment]  (match & route to expert mobile)
     |              (if mobile offline/reject -> orchestrator triggers reassign!)
     |--3. async--> [Notification]       (SMS/email customer: expert en route)
     |--4. event--> [Ticket Management]  (expert marks complete)
     |--5. async--> [Survey Service]     (send post-repair survey; retry if down)

  ADR Trade-Off Accepted: Monitor orchestrator throughput; scale/shard orchestrator
                          instances if ticket volume grows dramatically.
```

- **Outcome:** Lost and misrouted tickets are eliminated, mid-flight cancellations and expert reassignments are managed in one place, and ticket status is trivially queryable.

### How to Apply

1. Sketch the happy path AND the top 3 real-world failure/cancellation paths in BOTH orchestration and choreography.
2. Score each option against concrete domain needs (workflow control, error recovery, state queries, scalability, responsiveness) without treating criteria as zero-sum.
3. Choose Orchestration (dedicated per workflow) when error paths, retries, cancellations, and visibility dominate.
4. Choose Choreography when high throughput/parallelism dominates and error paths are rare/simple—and explicitly pick one state strategy (Front Controller, Stateless, or Stamp Coupling).
5. Record the choice and scaling/complexity consequences in an ADR.

- **Where to use:** Designing any multi-service business process (checkout, onboarding, ticket routing, fulfillment, claims processing).
- **When to avoid:** Avoid global enterprise orchestrators (ESBs) that couple unrelated workflows together, and avoid choreography on deeply branching error-prone flows just to chase 'loose coupling.'
- **Verification check:** Failure-path diagrams exist for every distributed workflow, workflow state ownership is explicitly assigned, and no single orchestrator governs unrelated business domains.

### Engineering Trade-Offs

- **Orchestration vs. Choreography for Multi-Service Workflows** Orchestration wins on centralized workflow visibility, error handling, retry recoverability, and state management, but sacrifices responsiveness, scalability, fault tolerance (hub SPOF), and service decoupling. Choreography wins the exact mirror set (responsiveness, scalability, fault tolerance, decoupling) while making distributed errors, retries, and state tracking much harder.
- **Choreography State Management: Front Controller vs. Stateless vs. Stamp Coupling** Front Controller makes status queries easy but turns a domain service into a chatty pseudo-orchestrator; Stateless keeps services ultra-decoupled and fast but makes live status snapshots expensive; Stamp Coupling passes state along without extra queries but inflates payloads and still lacks a single status query endpoint.

### Orchestration vs. Choreography & Choreography State Patterns (Chapter 11)

| Pattern / Strategy | Strengths | Weaknesses | Best-Fit Scenario |
| --- | --- | --- | --- |
| Orchestration (Mediator/Workflow) | Centralized control, error handling, retries, easy state queries, no extra error links | Responsiveness hop, scalability bottleneck, hub SPOF, higher service coupling | Complex workflows with cancellations, compensations & strict error tracking |
| Choreography (Peer-to-Peer) | High responsiveness, parallel scalability, fault tolerance, high decoupling | Scattered error logic, extra peer error links, hard recoverability & state tracking | High-throughput, mostly linear workflows with rare/simple error paths |
| Choreo State: Front Controller | Trivial order/workflow status query; pseudo-orchestrator | Pollutes domain service with workflow state; chatty callbacks hurt scale | Simple choreographed flows needing one queryable entry service |
| Choreo State: Stateless | Maximum decoupling, throughput, and scale | Status snapshot must fan-out query every participant on the fly | Fire-and-forget / batch flows where live mid-flight status is rarely queried |
| Choreo State: Stamp Coupling | Passes workflow state in payload without extra callback queries | Larger contracts/bandwidth; still no single live status query endpoint | High-scale choreographed chains where downstream services need prior step status |

### Anti-Patterns & AI-Era Traps

- Choreography Absolutism: Banning orchestrators across all workflows regardless of error/cancellation complexity.
- Global Enterprise ESB Revival: Putting every microservice workflow inside a single shared orchestrator, recreating a quantum-of-one coupling singularity.
- Happy-Path-Only Architecture Diagrams: Selecting choreography without drawing payment-failure, timeout, and back-order recovery paths.
- LLM Trap — Event-Spaghetti Generation: When prompted to 'build an event-driven microservices checkout,' AI agents frequently generate nested event chains with no orchestrator, no state owner, and no failure-compensation paths—creating untraceable silent failures in production.

### Big-Picture Connections

- **fundamentos-arq** (Mediator vs. Broker Topology in Event-Driven Architecture): Maps directly onto FSA2's Mediator (orchestration) vs. Broker (choreography) topologies, adding workflow state management and semantic-vs-implementation coupling analysis.
- **ai-engineering** (Agentic Workflows vs. Multi-Agent Orchestration): Multi-agent AI systems face the exact same Orchestrator-Worker vs. Choreographed peer-agent trade-off regarding error recovery, state inspection, and latency.

