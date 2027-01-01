# SAHP Chapter 11: Managing Distributed Workflows

- **Book:** Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edition:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Pages:** pp. 299–322 (PDF 317–340)
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts/ch11-managing-distributed-workflows
- **Ledger Coverage:** 28 extracted, 4 merged, 0 skipped (32/32 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Never use absolutes in architecture: Orchestration (per-workflow mediator, never a global ESB) and Choreography (rehearsed peers without a conductor) are exact mirror-opposite trade-offs (Tables 11-1 & 11-5). Happy paths flatter choreography, but error scenarios multiply peer-to-peer links and force explicit workflow-state choices (Front Controller, Stateless Choreography, or Stamp Coupling). Because implementation choices can never reduce inherent semantic coupling—only worsen it—usefulness of orchestration rises linearly with workflow complexity (Figure 11-14), guiding Sysops Squad's ADR-12.

## §11.1 · Orchestration Communication Style: Per-Workflow Mediators & Error Recovery (pp. 299–306)

> **Plain idea:** Never use absolutes in software architecture ('always use choreography' is a trap!). Coordination is one of the three dimensions of dynamic quantum coupling (Figure 11-1). Orchestration uses a dedicated per-workflow mediator—NEVER a global Enterprise Service Bus (ESB)—to manage state, retries, and multi-step error recovery cleanly without multiplying communication links between domain services, trading away some responsiveness, fault tolerance, scalability, and service decoupling.

Opening Sysops Squad Saga (Tuesday, February 15, 14:34, p. 299): Austen rushes into Logan's office eager to write an ADR mandating 'choreography only' because blogs praise decoupling. Logan stops him with a mentor's maxim: 'Never use absolutes when talking about architecture, except when talking about absolutes' (never say never). Chapter 11 explores the Coordination axis of dynamic quantum coupling (Figure 11-1) across its two fundamental topologies: Orchestration (with a conductor/mediator) and Choreography (without one, Figure 11-2).

Orchestration Topology (pp. 301–302, Figure 11-3): Like an orchestra conductor synchronizing players, an orchestrator (mediator) owns workflow state, optional paths, error handling, retries, and notifications while containing NO domain behavior outside the workflow it mediates. Crucially, microservices use ONE ORCHESTRATOR PER WORKFLOW—not a global Enterprise Service Bus (ESB), which creates an undesirable global coupling point.

Penultimate Electronics Walkthrough (pp. 302–305, Figures 11-4 to 11-6): (1) Happy Path (Figure 11-4): Order Placement Orchestrator synchronously calls (1) Order Placement and (2) Payment (timing-critical), then asynchronously calls (3) Fulfillment (batches a few times/day—no need for sync overhead) and (4) Email Service. (2) Payment Rejected Error (Figure 11-5): Payment returns 'card expired'; the orchestrator asynchronously emails payment_rejected and updates Order Placement (modeling Fairy Tale Saga(seo) where each service owns its own transactional state). (3) Item Back-Ordered Error (Figure 11-6): Fulfillment notifies backorder; the orchestrator refunds Payment (noting why many online stores charge only at shipment!), rectifies Order Placement, and emails error status. Key structural advantage: even elaborate errors require ZERO new communication paths beyond the happy path!

Orchestration Trade-Offs (pp. 305–306, Table 11-1): Four advantages—Centralized workflow, Error handling, Recoverability (retries on transient domain-service outages), and State management (queryable workflow state)—versus four disadvantages—Responsiveness (extra hops through mediator bottleneck), Fault tolerance (orchestrator can be a SPOF unless made redundant with extra complexity), Scalability (coordination points cut parallelism compared to Time Travel Saga(sec) or Anthology Saga(aec)), and Service coupling (hub coupled to domain components).

### Principle: Use Per-Workflow Orchestrators (Never a Global ESB) When Error Paths Dominate
- **Rule:** Scope each orchestrator strictly to one business workflow, keep non-workflow domain logic inside domain services, and mix synchronous calls (strict timing) with asynchronous calls (loose timing).
- **Rationale:** Per-workflow orchestration absorbs multi-step rollbacks and retries without adding inter-service links or recreating an enterprise-wide ESB bottleneck.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Quotes Logan's mentor: 'Never use absolutes when talking about architecture, except when talking about absolutes' (p. 299) and stresses one orchestrator per workflow, NOT a global ESB (pp. 301–302).
- Walks through Penultimate Electronics happy path, payment rejected, and backorder error scenarios (Figs. 11-4 to 11-6) and tabulates all 4 advantages vs. 4 disadvantages in Table 11-1 (pp. 302–306).

**What we infer:**
- Even in an orchestrated workflow, stateless or horizontally clustered orchestrators backed by durable workflow state stores mitigate the SPOF and throughput penalties noted in Table 11-1.

*The workflow comparison below summarizes SAHP Figures 11-4 through 11-6 and Table 11-1 directly from pp. 302–306.*

### Worked Example (Created): Penultimate Electronics Orchestrator: Happy Path vs. Payment & Backorder Errors
- **Scenario:** Handling order placement, card expiration, and warehouse backorder across 4 services using one per-workflow orchestrator.
- **Implementation:** Invoke Order & Payment synchronously, Fulfillment & Email asynchronously, and reuse the exact same hub links for card-expired and backorder recovery.

```text
Order Placement Orchestrator (SAHP Figures 11-4 to 11-6, pp. 303–305):
  Happy Path     : 1. Order Placement (sync) -> 2. Payment (sync)
                   -> 3. Fulfillment (async) -> 4. Email (async)
  Card Expired   : Payment returns 'card expired' -> Orchestrator sends:
                   - Order Placement (async update: failed)
                   - Email Service (async: payment_rejected)
  Back-Ordered   : Fulfillment reports (backorder) -> Orchestrator sends:
                   - Payment Service (refund!)
                   - Order Placement (async update: backordered/canceled)
                   - Email Service (async: error status / backorder)
  New links added: ZERO (reuses existing hub-and-spoke connections!)
```

- **Outcome:** Centralizes complex error compensation and status queries in one testable mediator without entangling domain services.

### How to Apply
1. Create a dedicated orchestrator scoped strictly to one business workflow (never a shared enterprise-wide ESB).
2. Model error and boundary paths (payment rejection, stockout, timeout) BEFORE committing to a coordination topology.
3. Use synchronous calls only for steps with strict immediate dependencies (e.g., payment authorization) and asynchronous calls for loose steps (e.g., fulfillment, notifications).
4. Deploy redundant orchestrator instances if single-point-of-failure fault tolerance is required.
- **Where to use:** Complex multi-step workflows with frequent error conditions, compensating refunds/updates, retry needs, or central status queries.
- **When NOT to use:** Ultra-high-scale, simple, low-error workflows where mediator hops create an unacceptable latency or scaling choke point.
- **Verification:** Does the orchestrator contain ONLY workflow coordination/state/error logic—with zero leaked business-entity rules—and serve only a single workflow?

### Trade-Offs & Common Mistakes
- **Per-Workflow Orchestrator vs. Global Enterprise Service Bus (ESB)?** A global ESB concentrates every workflow across the company into a single coupling and deployment bottleneck, whereas a per-workflow orchestrator isolates mediation coupling strictly to one workflow's bounded participants.
- [Anti-pattern] Building a global enterprise orchestrator / ESB across unrelated microservices workflows.
- [Anti-pattern] Putting core business-entity logic inside the orchestrator instead of domain services.
- [Anti-pattern] Using synchronous calls for every orchestrated step even when downstream work (like batch fulfillment or email) has no immediate timing dependency.

### Links
- [extends] **arch-hard-parts/ch02-discerning-coupling**: Expands Chapter 2's Coordination dimension of dynamic quantum coupling into concrete workflow topologies.
- [connects] **arch-hard-parts/ch12-transactional-sagas**: Directly feeds Chapter 12's four orchestrated saga patterns: Epic(sao), Fairy Tale(seo), Fantasy Fiction(aao), and Parallel(aeo).

- **Search terms:** orchestration communication style mediator per-workflow orchestrator ESB Penultimate Electronics happy path payment rejected backorder Table 11-1 never use absolutes Logan Austen

---

## §11.2 · Choreography Communication Style, Semantic vs. Implementation Coupling & Three State-Management Patterns (pp. 306–315)

> **Plain idea:** Choreography eliminates the central orchestrator so peer services coordinate like rehearsed dancers—delivering maximum responsiveness, scalability, fault tolerance, and decoupling on happy paths. But error conditions multiply peer-to-peer communication links, and because there is no central state owner, architects must choose among three imperfect state-management patterns: Front Controller (first service holds state -> chatter), Stateless Choreography (rebuild state on the fly -> complex queries), or Stamp Coupling (carry workflow state inside message contracts -> larger contracts, no just-in-time queries).

Choreography Happy Path vs. Error Link Explosion (pp. 306–309, Figures 11-7 to 11-10): Like rehearsed dance partners without a conductor, choreography chains peer services directly: Order Placement -> Payment (order paid) -> Fulfillment (order shipped) -> Email (Figure 11-7). It looks simpler until errors hit: (1) Payment failure (Figure 11-8) forces Payment to add new links to Email and back to Order Placement; (2) Product backorder (Figure 11-9, previewing Anthology Saga(aec)) forces Fulfillment to emit compensating broadcasts back to Payment, Order Placement, and Email. Superimposing both errors (Figure 11-10) proves every new error scenario adds extra peer communication links absent from the happy path.

Semantic Coupling vs. Implementation Coupling (pp. 309–311, Figures 11-11 & 11-12): Every domain workflow carries inherent semantic coupling mandated by business requirements (e.g., matching tickets to expert skills, schedules, and locations). Implementation coupling is how the architecture models it. Comparing technical layered partitioning against domain partitioning (Figures 11-11 & 11-12) shows Catalog Checkout 'smeared' across Presentation, Business rules, Service, Persistence, and DB in layers—versus isolated to one module + DB in domain partitioning. Key law (p. 311): 'An architect can never reduce semantic coupling via implementation, but they can make it worse.' (Layered architectures were historically justified only when consolidating costs like DB connection pooling outweighed added complexity.)

Three Choreography Workflow State-Management Patterns (pp. 311–314, Figure 11-13, Tables 11-2 to 11-4):
1. Front Controller Pattern (Figure 11-13, Table 11-2): The first service in the chain (Order Placement) owns both domain data AND transient workflow state—creating a pseudo-orchestrator that makes status queries trivial, at the cost of mixing workflow state into a domain service, extra state-update chatter back from Payment/Fulfillment, and degraded performance/scale.
2. Stateless Choreography (Table 11-3): Keep ZERO transient workflow state; rebuild an up-to-date snapshot on the fly by querying every participating service. Maximizes performance, scale, and decoupling, but state reconstruction becomes complex and costly as workflows grow.
3. Stamp Coupling (Table 11-4, expanded in Ch. 13 p. 378): Pass workflow state inside the message contract itself so each service appends its updates for downstream peers—eliminating a Front Controller and extra queries, at the cost of larger contracts and NO single place for just-in-time user status queries.

Choreography Trade-Offs (pp. 314–315, Table 11-5): Exact mirror opposite of Orchestration (Table 11-1)! Four advantages—Responsiveness, Scalability, Fault tolerance, Service decoupling—versus four disadvantages—Distributed workflow, State management, Error handling, Recoverability.

### Principle: Never Worsen Semantic Coupling With Implementation Coupling—Choose State Strategy Deliberately
- **Rule:** Align architecture closely to domain workflow semantics, and whenever adopting choreography, explicitly select Front Controller, Stateless Choreography, or Stamp Coupling based on status-query and scaling needs.
- **Rationale:** Implementation choices cannot erase domain complexity—ignoring workflow state or error paths in choreography silently spawns ad-hoc peer links and hidden pseudo-orchestrators.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Illustrates choreography happy path, payment failure, backorder broadcast, and extra communication links (Figs. 11-7 to 11-10, pp. 306–309).
- Defines semantic vs. implementation coupling using Technical vs. Domain partitioning and Catalog Checkout smearing (Figs. 11-11 & 11-12, pp. 309–311) with the verbatim maxim: 'An architect can never reduce semantic coupling via implementation, but they can make it worse.'
- Details all three choreography state patterns (Front Controller Table 11-2, Stateless Choreography Table 11-3, Stamp Coupling Table 11-4) and Choreography mirror trade-offs (Table 11-5, pp. 311–315).

**What we infer:**
- If a Front Controller in choreography keeps accumulating retry loops, timeout timers, and compensating callbacks from every downstream service, you have accidentally built an unacknowledged Orchestrator inside a domain service.

*The comparison matrix below synthesizes Tables 11-2, 11-3, 11-4, and 11-5 verbatim from SAHP pp. 312–315.*

### Worked Example (Created): Comparing All Three Choreography State-Management Options
- **Scenario:** A customer asks 'What is the current status of my Penultimate Electronics order?' inside a choreographed workflow.
- **Implementation:** Evaluate Front Controller (Fig. 11-13 / Table 11-2), Stateless Choreography (Table 11-3), and Stamp Coupling (Table 11-4) against query freshness and scale.

```text
Choreography State-Management Matrix (SAHP pp. 311–314):
  Option                   | How Status Works                     | Key Trade-Off
  -------------------------+--------------------------------------+--------------------------------------------
  Front Controller (T11-2) | Order Placement owns workflow state  | Trivial query, BUT domain bloat + chatter
  Stateless (T11-3)        | Query every peer service on the fly  | Max scale/decoupling, BUT complex assembly
  Stamp Coupling (T11-4)   | Pass workflow state inside messages  | No extra peer queries, BUT larger contracts
                           |                                      | & NO single just-in-time user query point

Orchestration (Table 11-1) vs. Choreography (Table 11-5) — Exact Mirror Opposites:
  Orchestration Wins : Centralized workflow, Error handling, Recoverability, State management
  Choreography Wins  : Responsiveness, Scalability, Fault tolerance, Service decoupling
```

- **Outcome:** Exposes why 'zero-cost choreography' is a myth whenever customers need real-time workflow status or multi-step error compensation.

### How to Apply
1. Map EVERY error and cancellation path onto your choreography diagram (as in Figure 11-10)—count how many extra peer links appear.
2. Pick an explicit state-management strategy (Front Controller, Stateless, or Stamp Coupling) rather than leaving status queries as an afterthought.
3. Verify domain partitioning aligns with workflow semantics so implementation layers do not smear one workflow across unrelated teams.
- **Where to use:** High-throughput, responsive workflows with few or rare error scenarios where independent scalability and decoupling outweigh centralized control.
- **When NOT to use:** Workflows with complex multi-step compensations, frequent cancellations/reassignments, or strict central auditability.
- **Verification:** Have you drawn both happy-path AND failure-path links and confirmed your chosen state pattern satisfies user status-query requirements?

### Trade-Offs & Common Mistakes
- **Front Controller vs. Stateless Choreography vs. Stamp Coupling?** Front Controller gives instant status queries at the price of service bloat and return-chatter; Stateless preserves maximum decoupling and scale at the price of on-the-fly multi-service aggregation; Stamp Coupling shares context down the chain without extra queries but inflates contracts and still lacks a single just-in-time query endpoint.
- [Anti-pattern] Choosing choreography purely by inspecting the happy path without diagramming error broadcasts.
- [Anti-pattern] Smearing a domain workflow across horizontal technical layers without a compensating cost justification.
- [Anti-pattern] Assuming Stamp Coupling provides a just-in-time status query endpoint for external users.

### Links
- [connects] **arch-hard-parts/ch13-contracts**: Stamp Coupling for workflow state introduced here is analyzed in depth alongside bandwidth and contract strictness in Chapter 13.
- [applies] **fundamentos-arq/ch14-event-driven-architecture**: Connects broker-based choreography vs. mediator-based orchestration directly with FSA2's Event-Driven Architecture topologies.

- **Search terms:** choreography communication style semantic coupling implementation coupling technical vs domain partitioning Front Controller stateless choreography stamp coupling Tables 11-2 11-3 11-4 11-5

---

## §11.3–11.4 · Choosing Orchestration vs. Choreography & Sysops Squad ADR-12 (pp. 315–321)

> **Plain idea:** As semantic workflow complexity rises, the usefulness of orchestration rises linearly (Figure 11-14): choreography fits high-scale, low-error flows (Phone Tag, Time Travel, Anthology — avoiding Horror Story!), while orchestration fits complex error-rich flows (Epic, Fairy Tale, Fantasy Fiction, Parallel). In the closing Sysops Squad saga, Logan guides Addison and Austen through an iterative non-zero-sum trade-off table (Tables 11-6 -> 11-7 -> 11-8) and ratifies ADR-12 choosing Orchestration for the primary ticket workflow.

State Owner, Complexity Curve & Saga Pattern Mapping (pp. 315–316, Figure 11-14): Workflow state lives somewhere—either in a formal mediator (orchestrator) or a Front Controller in choreography. As semantic workflow complexity increases, the utility of orchestration rises proportionally (Figure 11-14). Choreography's sweet spot is responsiveness + scalability with infrequent or simple errors—powering Phone Tag Saga(sac), Time Travel Saga(sec), and Anthology Saga(aec) (while mixing choreography with async + atomic yields the notorious Horror Story(aac)!). Orchestration's sweet spot is complex workflows with boundary/error paths—powering Epic Saga(sao), Fairy Tale Saga(seo), Fantasy Fiction Saga(aao), and Parallel Saga(aeo).

Sysops Squad Saga: Managing Workflows (Thursday, March 15, 11:00, pp. 317–321, Figures 11-15 & 11-16, Tables 11-6 to 11-8, ADR-12): Austen favors choreography; Addison favors orchestration for the primary 6-step ticket workflow (1 customer-facing step + 5 background steps across Ticket Management, Ticket Assignment, Notification, and Survey Services). They model BOTH topologies explicitly: Choreography (Figure 11-15) vs. Orchestration via Ticket Orchestrator (Figure 11-16).

Iterative Non-Zero-Sum Trade-Off Scoring (pp. 319–320): Logan warns that architectural trade-off comparison is NOT a zero-sum game—both or neither option can earn credit on any criterion:
- Criterion 1 (Lost or misrouted tickets — top business complaint): Orchestration wins 'Workflow control' (Table 11-6).
- Criterion 2 (Real-time ticket status queries & metrics): Addison notes choreography can also support status queries via peer querying or stamp coupling -> BOTH earn 'State query' (Table 11-7).
- Criterion 3 (Complex errors: customer cancellations, expert reassignments due to availability, lost mobile connections, or customer-site delays): Orchestration consolidates error handling cleanly -> Orchestration wins 'Error handling' (Table 11-8).
Final Verdict — ADR-12 ('ADR: Use Orchestration for Primary Ticket Workflow', p. 321, PDF p. 339): Chooses Orchestration based on Table 11-8, documenting the explicit Consequence that a single orchestrator may introduce scalability bottlenecks that must be revisited if scalability requirements grow.

### Principle: Model Both Topologies and Score Non-Zero-Sum Domain Scenarios Before Picking
- **Rule:** Diagram the exact workflow as BOTH choreography and orchestration, score concrete failure/business scenarios (giving both sides credit when tied), and select orchestration whenever semantic complexity and error recovery dominate.
- **Rationale:** Visual side-by-side modeling plus non-zero-sum scenario scoring eliminates ideological bias and exposes the exact scalability consequence to monitor.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Plots workflow complexity vs. usefulness of orchestration (Fig. 11-14) and maps all 8 Chapter 12 saga patterns to choreography vs. orchestration (pp. 315–316).
- Walks through Sysops Squad's 6-step primary ticket workflow modeled both ways (Figs. 11-15 & 11-16), Logan's non-zero-sum progressive trade-off tables (Tables 11-6, 11-7, 11-8), and complete ADR-12 (pp. 317–321).

**What we infer:**
- Most real distributed systems use BOTH styles—orchestration for complex core workflows like Ticket Lifecycle, and choreography for simple fire-and-forget side effects like analytics or notifications.

*The ADR-12 block reproduces Context, Decision, and Consequences faithfully from SAHP p. 321 (PDF p. 339) alongside the progressive Table 11-6 -> 11-8 tally.*

### Worked Example (Created): Complete Uncompressed ADR-12 & Progressive Trade-Off Table (Sysops Squad)
- **Scenario:** Settling Austen (choreography) vs. Addison (orchestration) for Sysops Squad's 6-step primary ticket workflow.
- **Implementation:** Model Figures 11-15 & 11-16 side by side, score lost tickets, status queries (tie!), and error recovery (cancellations/reassignments/mobile drops), and record ADR-12.

```text
=== ADR-12: Use Orchestration for Primary Ticket Workflow (p. 321, PDF p. 339) ===
Context:      For the primary ticket workflow (1 customer-facing + 5 background steps),
              the architecture must support easy tracking of lost or mistracked messages,
              excellent error handling, and ticket status tracking. Both Orchestration
              (Fig. 11-16) and Choreography (Fig. 11-15) are feasible.
Decision:     Use orchestration (Ticket Orchestrator) for the primary ticketing workflow
              based on Table 11-8:
                Orchestration : Workflow control | State query | Error handling
                Choreography  : —                | State query | —
Consequences: Ticketing workflow might have scalability issues around a single
              orchestrator, which should be reconsidered if scalability needs change.
```

- **Outcome:** Replaces 'always use choreography' dogma with a scenario-backed ADR whose scalability trade-off is explicitly tracked.

### How to Apply
1. List every customer-facing and background step of the workflow plus the top 3–5 real production failure modes.
2. Sketch BOTH a choreography diagram and an orchestration diagram on one whiteboard.
3. Build a non-zero-sum trade-off table (giving both options credit on ties, as in Table 11-7) rather than forcing binary wins.
4. Record the winner AND its known scaling/coupling consequences in an ADR so future load growth triggers timely re-evaluation.
- **Where to use:** Every distributed architecture decision choosing between event choreography and workflow orchestration.
- **When NOT to use:** Never issue a company-wide 'choreography only' or 'orchestration only' mandate across diverse workflows.
- **Verification:** Did you model BOTH orchestration and choreography for the exact domain workflow and include real error/cancellation scenarios in your trade-off table?

### Trade-Offs & Common Mistakes
- **Orchestration vs. Choreography Across Workflow Complexity (Figure 11-14)?** Simple, high-scale, low-error workflows favor choreography (maximizing responsiveness, fault tolerance, scalability, and decoupling); complex error-heavy workflows favor orchestration (centralizing workflow control, state management, retries, and error handling at the cost of a mediator scaling/SPOF point).
- [Anti-pattern] Issuing blanket architecture mandates ('always use choreography') based on blog hype instead of workflow error profiles.
- [Anti-pattern] Treating trade-off tables as zero-sum games where only one option can score on each requirement.

### Links
- [connects] **arch-hard-parts/ch12-transactional-sagas**: Hands off directly to Chapter 12, which intersects Orchestration/Choreography with Sync/Async and Atomic/Eventual across all 8 Transactional Saga patterns.
- [connects] **arch-hard-parts/ch15-build-your-own-trade-off-analysis**: Logan's non-zero-sum scenario scoring in Tables 11-6..11-8 previews Chapter 15's general methodology for building custom trade-off analyses.

- **Search terms:** orchestration vs choreography workflow complexity Figure 11-14 Sysops Squad primary ticket workflow Ticket Orchestrator Tables 11-6 11-7 11-8 non-zero-sum ADR-12 Logan Addison Austen

---

## All 16 Inspected Figures (Original Redraws)

### Figure 11-1 (p. 300, PDF 318) — The Three Dimensions of Dynamic Quantum Coupling
- **What it shows:** Revisits Chapter 2's 3D coupling space—Communication (Sync/Async), Consistency (Atomic/Eventual), and Coordination (Orchestrated/Choreographed)—highlighting Coordination as Chapter 11's focus.
- **How to read:** Inspect the three orthogonal axes meeting at the origin: Communication vertical, Consistency right, Coordination diagonal down-left.
- **Key insight:** Coordination is one of three coupled dynamic forces; changing coordination shifts scalability, error handling, and consistency trade-offs across the whole architecture.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-1.svg

```text
Communication(Sync<->Async) x Consistency(Atomic<->Eventual) x Coordination(Orchestrated<->Choreographed)
```

### Figure 11-2 (p. 301, PDF 319) — Orchestration vs. Choreography in Distributed Architectures
- **What it shows:** Contrasts the hub-and-spoke topology of Orchestration (top, central Orchestrator calling Services A–D) with peer-to-peer Choreography (bottom, Services A->B->C->D chaining events directly).
- **How to read:** Compare the top amber mediator arrows with the bottom teal dashed chain connecting Services A through D.
- **Key insight:** Orchestration is defined by the presence of a central per-workflow coordinator; choreography coordinates via pre-planned peer interactions without a conductor.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-2.svg

```text
Top: Orchestrator -> {A, B, C, D}  ||  Bottom: A --> B --> C --> D
```

### Figure 11-3 (p. 302, PDF 320) — Orchestration Among Distributed Microservices
- **What it shows:** Generic microservice orchestration topology showing one dedicated Orchestrator mediating domain services A, B, C, and D—explicitly NOT a global Enterprise Service Bus (ESB).
- **How to read:** Notice each domain service keeps its own database while the Orchestrator mediates only workflow steps.
- **Key insight:** Microservices use one orchestrator PER WORKFLOW to avoid the enterprise-wide coupling bottleneck of a global ESB.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-3.svg

```text
[Per-Workflow Orchestrator] -> {Service A(DB), Service B(DB), Service C(DB), Service D(DB)}
```

### Figure 11-4 (p. 303, PDF 321) — Orchestrated 'Happy Path' Workflow (Penultimate Electronics)
- **What it shows:** Order Placement Orchestrator synchronously calls (1) Order Placement and (2) Payment, then asynchronously triggers (3) Fulfillment and (4) Email Service.
- **How to read:** Solid arrows (1 & 2) indicate synchronous timing-critical calls; dotted arrows (3 & 4) mark asynchronous non-blocking calls.
- **Key insight:** A well-designed orchestrator mixes synchronous calls where immediate verification matters (payment) with asynchronous calls where timing is loose (fulfillment, email).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-4.svg

```text
Client -> Orchestrator -> (1 sync) Order -> (2 sync) Payment -> (3 async) Fulfillment -> (4 async) Email
```

### Figure 11-5 (p. 304, PDF 322) — Orchestrated Error Condition: Payment Rejected
- **What it shows:** When Payment returns 'card expired', the Order Placement Orchestrator asynchronously sends payment_rejected to Email Service and updates Order Placement's status.
- **How to read:** Follow the red card-expired return from Payment triggering red dashed updates to Order Placement and Email Service.
- **Key insight:** Each service retains its own transactional state (Fairy Tale Saga(seo) preview), while the orchestrator centralizes error recovery.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-5.svg

```text
Payment('card expired') -> Orchestrator -> Order(cancel) + Email('payment_rejected')
```

### Figure 11-6 (p. 304, PDF 322) — Orchestrated Error Condition: Item Back-Ordered
- **What it shows:** When Fulfillment reports (backorder), the Orchestrator refunds Payment, rectifies Order Placement, and notifies Email—reusing existing communication paths.
- **How to read:** Notice zero new inter-service edges are required: every recovery action flows through the Orchestrator's existing links.
- **Key insight:** Orchestration absorbs complex multi-step error paths without adding a single new communication link between domain services.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-6.svg

```text
Fulfillment(backorder) -> Orchestrator -> Payment(refund) + Order(update) + Email(error status)
```

### Figure 11-7 (p. 307, PDF 325) — Purchasing Electronics Using Choreography (Happy Path)
- **What it shows:** Client calls Order Placement Service, which kicks off an async peer chain: Order Placement -> Payment (order paid) -> Fulfillment (order shipped) -> Email Service.
- **How to read:** Trace the three green dashed arcs hopping left-to-right across the four peer services with no orchestrator.
- **Key insight:** Happy paths in choreography look cleaner and simpler than orchestration—hiding the real architectural cost until error conditions arrive.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-7.svg

```text
Client -> Order Placement --> Payment(order paid) --> Fulfillment(order shipped) --> Email
```

### Figure 11-8 (p. 307, PDF 325) — Error in Payment Using Choreography
- **What it shows:** On (card expired), Payment skips Fulfillment and sends failure messages directly back to Order Placement and across to Email Service.
- **How to read:** Spot the two red dashed arcs branching out of Payment Service to Order Placement (left) and Email Service (far right).
- **Key insight:** A single error case already forces Payment Service to acquire new communication links outside the happy path.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-8.svg

```text
Payment(card expired) --red--> Order Placement & Email Service
```

### Figure 11-9 (p. 308, PDF 326) — Managing Product Backorder Error in Choreography
- **What it shows:** When Fulfillment detects (backorder) after prior steps committed (Anthology Saga(aec) preview), it must broadcast compensating events to Payment, Order Placement, and Email.
- **How to read:** Follow all three red dashed arrows leaving Fulfillment Service in both directions.
- **Key insight:** Deep-workflow errors force choreographed domain services to embed workflow knowledge and compensating broadcast contracts.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-9.svg

```text
Fulfillment(backorder) --red--> {Email, Payment, Order Placement}
```

### Figure 11-10 (p. 309, PDF 327) — Error Conditions in Choreography Multiply Communication Links
- **What it shows:** Overlays payment-rejected and backorder errors onto the happy path, exposing the proliferation of extra peer-to-peer communication points.
- **How to read:** Compare the 3 green happy-path arcs against the 4 red error-only arcs added purely to handle failures.
- **Key insight:** Whereas orchestration reuses existing hub links for errors, choreography adds new inter-service coupling links with every error path.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-10.svg

```text
3 happy-path arcs + 4 extra error-only peer links = rising choreography coupling
```

### Figure 11-11 (p. 310, PDF 328) — Technical Partitioning vs. Domain Partitioning
- **What it shows:** Side-by-side comparison of a traditional technically layered monolith (Presentation, Business rules, Service, Persistence) against a domain-partitioned modular monolith (CatalogCheckout, UpdateInventory, ShipToCustomer, Reporting, Analytics, UpdateAccounts).
- **How to read:** Compare horizontal technical strata on the left with vertical domain capability modules on the right.
- **Key insight:** Sets up Figure 11-12's demonstration of semantic coupling versus implementation coupling.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-11.svg

```text
Technical: [Presentation/Business/Service/Persistence -> DB] || Domain: [6 Domain Modules -> DB]
```

### Figure 11-12 (p. 310, PDF 328) — Catalog Checkout Smeared Across Technical Layers
- **What it shows:** Red C badges show Catalog Checkout smeared across all four technical layers plus the DB on the left, versus isolated to one CatalogCheckout module plus DB on the right.
- **How to read:** Count 5 red C markers across every layer on the left versus only 2 aligned markers on the right.
- **Key insight:** Fundamental axiom: an architect can NEVER reduce inherent semantic coupling via implementation, only make it WORSE by adding misaligned implementation coupling.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-12.svg

```text
Technical: Checkout in ALL 4 layers + DB (smeared) || Domain: Checkout in 1 module + DB
```

### Figure 11-13 (p. 312, PDF 330) — Front Controller Pattern in Choreography (State Owner)
- **What it shows:** Order Placement Service acts as a Front Controller ('state owner'), forcing Payment and Fulfillment to send extra state-update messages back to it.
- **How to read:** Follow the amber dashed state-update return arcs looping back to the red-highlighted Order Placement state owner.
- **Key insight:** Front Controller makes order-status queries trivial inside choreography, but turns the first domain service into a pseudo-orchestrator and adds performance-hurting chatter.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-13.svg

```text
Payment & Fulfillment --state update--> [Order Placement (Front Controller / state owner)]
```

### Figure 11-14 (p. 316, PDF 334) — Workflow Complexity vs. Usefulness of Orchestration
- **What it shows:** Positive linear graph plotting Semantic workflow complexity (Y-axis) against Usefulness of orchestration (X-axis).
- **How to read:** Read bottom-left (simple, high-scale choreography sweet spot) up to top-right (complex workflows with many error/boundary paths favoring orchestration).
- **Key insight:** Choreography shines for simple, high-scale, low-error workflows (Phone Tag, Time Travel, Anthology); orchestration wins as semantic complexity and error branches grow (Epic, Fairy Tale, Fantasy Fiction, Parallel).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-14.svg

```text
Complexity ^  /  Usefulness of Orchestration -> (linear positive correlation)
```

### Figure 11-15 (p. 318, PDF 336) — Sysops Squad Primary Ticket Flow Modeled as Choreography
- **What it shows:** Models all 6 Sysops Squad ticket steps without a mediator: 1.create (Customer->Ticket Mgmt), 2.assign (->Ticket Assignment), 3.route (->Expert mobile), 4.notify (->Notification), 5.complete (Expert->Ticket Mgmt), 6.survey (->Survey).
- **How to read:** Trace steps 1 through 6 looping from Customer to Ticket Management, Assignment, Expert mobile, Notification, back to Ticket Management, and across to Survey.
- **Key insight:** Even before cancellations or reassignments are added, Ticket Management already sits in the middle of steps 1, 2, 5, and 6.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-15.svg

```text
Customer-(1)->TicketMgmt-(2)->Assign-(3)->Expert + (4)->Notify; Expert-(5)->TicketMgmt-(6)->Survey
```

### Figure 11-16 (p. 318, PDF 336) — Sysops Squad Primary Ticket Workflow Modeled as Orchestration (ADR-12)
- **What it shows:** Introduces a dedicated Ticket Orchestrator coordinating all 6 steps (1.create, 2.assign, 3.route, 4.notify, 5.complete, 6.survey) across Customer, Expert mobile, and four services.
- **How to read:** See all domain services communicating strictly with the central amber Ticket Orchestrator rather than directly with one another.
- **Key insight:** Chosen in ADR-12 (Table 11-8) because lost/misrouted tickets, cancellations, expert reassignments, and mobile disconnects demand centralized workflow control and error handling.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-16.svg

```text
Customer <-> [Ticket Orchestrator] <-> {1.TicketMgmt, 2.Assign, 3/5.ExpertMobile, 4.Notify, 6.Survey}
```
