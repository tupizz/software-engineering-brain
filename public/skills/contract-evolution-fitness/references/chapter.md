# Reference Chapters for `contract-evolution-fitness`

## Ch. 1: What Happens When There Are No "Best Practices"?

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** Intro · Foundations of Architectural Trade-Off Analysis
- **Pages:** pp. 1–22 (PDF pp. 19–40)
- **Focus:** Trade-Off Mindset & Governance
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#no-best-practices

> **Core idea:** Architectural problems are unique 'snowflakes' with no silver bullets or universal best practices; architects succeed by finding the least worst combination of trade-offs, treating data as a first-class architectural concern, documenting rationale in ADRs, and automating governance via fitness functions.

### Section-by-Section Map

- **1.1 · Why "The Hard Parts" & Giving Timeless Advice:** The word 'hard' carries double meaning: difficult (novel trade-offs layered over organizational politics) and solid (structural foundations that are expensive to change later). Because tooling ecosystems replace themselves continuously (from SOA/ESBs to open-source Linux, Chef/Puppet, containers, and Kubernetes), timeless architectural advice focuses on trade-off analysis and why decisions work rather than transient frameworks.
  - Don't search for the 'best design'—strive for the least worst combination of trade-offs.
  - Fred Brooks's 'No Silver Bullet' still holds: every architectural choice optimizes some characteristics at the expense of others.
  - Ecosystem shifts (like Linux becoming operationally free via automation) redefine which architecture styles are viable.
- **1.2 · The Importance of Data in Architecture:** Data outlives systems and architectures. While earlier distributed systems still shared a single relational database that handled integrity and transactions, microservices inspired by DDD bounded contexts pull persistence inside service boundaries, elevating data and transactionality into architectural hard parts. The book separates operational data (OLTP—critical day-to-day sales, inventory, updates) from analytical data (non-transactional snapshots, graphs, and BI trends).
  - Moving the database inside service boundaries converts data ownership and transactionality into core architecture decisions.
  - Operational data (OLTP) keeps the business running; analytical data drives strategic forecasting and ML.
  - Architecture and data teams must co-design boundaries rather than treating persistence as an afterthought.
- **1.3 · Architectural Decision Records (ADRs):** ADRs (popularized by Michael Nygard and marked 'Adopt' on the Thoughtworks Technology Radar) capture consequential architecture choices in short 1–2 page Markdown/AsciiDoc files stored alongside code. The book standardizes on a crisp structure: Title (short noun phrase), Context (problem + alternatives), Decision (choice + justification), and Consequences (aftermath + trade-offs accepted).
  - ADRs preserve the 'why' (Second Law of Software Architecture) long after original team members move on.
  - Every ADR must explicitly state alternatives considered and trade-offs accepted under Consequences.
  - Keep ADRs lightweight (1–2 pages) so engineers actually write and read them.
- **1.4 · Architecture Fitness Functions & Automated Governance:** An architectural fitness function is any mechanism that performs an objective integrity assessment of one or more architecture characteristics. Fitness functions can be atomic (single characteristic like cyclic dependency detection via JDepend) or holistic (interacting characteristics like security + performance), static or dynamic, and automated (CI/CD checks via ArchUnit/NetArchTest) or manual (legal review gates). Like Atul Gawande's checklists, they protect important-but-not-urgent principles against schedule pressure—and as the 2017 Equifax Apache Struts breach illustrates, continuous pipeline checks outperform manual scans.
  - Distinguish unit tests from fitness functions by asking: 'Does this test require domain knowledge?' Yes -> unit/acceptance test; No -> fitness function.
  - Decompose vague composite terms like 'agility' into measurable characteristics (deployability, testability, cycle time).
  - Embed fitness functions in CI/CD pipelines so developers cannot accidentally bypass structural or security invariants.
- **1.5 · Shared Vocabulary & Introducing the Sysops Squad Saga:** To keep discussions grounded in architecture ('why' over 'how'), the chapter defines core terms simply: Service, Coupling, Component, Synchronous/Asynchronous communication, Orchestrated/Choreographed coordination, Atomicity, and Contract. It then introduces the book's running brownfield case study: Penultimate Electronics' Sysops Squad monolithic trouble-ticket system (18 components across ss.* namespaces and 24 normalized 3NF tables with Reporting views), plagued by frequent freezes, lost tickets, risky monthly releases, and threatened cancellation.
  - Two artifacts are coupled if a change in one might require a change in the other.
  - A component is an architectural building block manifested via package, namespace, or directory grouping.
  - Real-world architecture work overwhelmingly happens in brownfield systems like Sysops Squad, not greenfield toys.

### Theoretical Foundation

Software developers excel at Googling implementation answers because framework bugs and API configurations recur identically across thousands of projects. Software architects face the opposite reality: consequential structural decisions combine business strategy, team topology, legacy data models, regulatory limits, and operational SLAs into unique 'snowflakes.' Because maximizing one architecture characteristic (such as scalability or decoupling) almost always degrades another (such as transactional consistency or operational simplicity), chasing 'best practices' produces cargo-cult architectures. The discipline of modern software architecture is therefore disciplined trade-off analysis: identifying competing forces and choosing the least worst combination.

The shift from monolithic and shared-database SOA systems to bounded-context microservices fundamentally elevated data from an isolated DBA concern to an architectural hard part. Once operational data (OLTP) is partitioned alongside services, architects must navigate distributed transactions, schema ownership, cross-service reads, and analytical pipelines (OLAP) without breaking business continuity. Preserving the reasoning behind these trade-offs requires lightweight Architectural Decision Records (ADRs) coupled with executable architecture governance.

Manual governance via architecture review boards and periodic code reviews inevitably fails because feedback arrives too late and urgency crowds out important structural hygiene—leading to cyclic dependencies, layer violations, and unpatched zero-day vulnerabilities like the 2017 Equifax Apache Struts breach. Architectural fitness functions close the loop by encoding structural, operational, and security constraints as automated, continuous checks in CI/CD pipelines, transforming architectural intent from static slideware into an executable specification.

### Principles & Heuristics

- **Least Worst Combination of Trade-Offs:** Never claim a design is a universal 'best practice'; evaluate competing architectural characteristics explicitly and select the least worst trade-off set for the organization's context. *(Every architectural decision trades one quality attribute against another; acknowledging downsides upfront prevents architectural blind spots and stakeholder surprises.)*
- **Automated Continuous Fitness Functions:** Encode structural boundaries, dependency rules, and measurable operational characteristics as automated CI/CD checks rather than relying on manual code reviews or diagrams. *(IDE auto-imports and schedule pressure silently erode architectural boundaries; automated checks act as unskippable checklists that protect important-but-not-urgent integrity.)*
- **Why Before How (ADR Discipline):** Record Context, Decision, and Consequences in a 1–2 page ADR for every structurally significant choice before debating implementation tooling. *(Understanding why an option's trade-offs beat the alternatives remains valuable even when underlying frameworks or cloud services change.)*

### Inspected Diagrams & Visual Models

#### Figure 1-1 & Figure 1-2 (p. 27) — Cyclic Component Dependencies vs. Governed Layered Architecture

- **What it shows:** Figure 1-1 (PDF p. 27) shows three components mutually importing each other in a cycle, preventing independent reuse and drifting toward a Big Ball of Mud. Figure 1-2 (PDF p. 28) shows a clean strict layered architecture (Presentation -> Business -> Persistence -> Database) governed via ArchUnit/NetArchTest rules.
- **Key insight:** Without automated fitness functions (JDepend for cycles, ArchUnit/NetArchTest for layer boundaries), well-intentioned diagrams decay into cyclic tangles under day-to-day coding.

```text
ANTI-PATTERN (Fig 1-1: Cycles)       GOVERNED LAYERS (Fig 1-2 + ArchUnit)
  +-------+      +-------+             +------------------------------+
  | CompA |<---->| CompB |             | Controller / Presentation    |
  +-------+      +-------+             +--------------+---------------+
       ^            ^                                 | (allowed only down)
        \          /                                  v
         v        v                    +------------------------------+
        +--------+                     | Service / Business Layer     |
        | CompC  |  (Zero reuse!)      +--------------+---------------+
        +--------+                                    v
                                       +------------------------------+
  CI Gate: JDepend.containsCycles()    | Persistence -> [ Database ]  |
           == false                    +------------------------------+
```

### Worked Practical Examples

#### Executable Governance with JDepend, ArchUnit & ADR Template

- **Scenario:** A growing Java/.NET monolith keeps accumulating circular package imports and controllers querying repositories directly to save time before release deadlines.
- **Implementation:** Add atomic structural fitness functions to the CI build using JDepend (to fail on package cycles) and ArchUnit/NetArchTest (to enforce strict layer access), paired with a lightweight ADR explaining why direct persistence bypasses are forbidden.

```text
// Example 1-2 (ArchUnit — Enforce strict layer boundaries)
layeredArchitecture()
  .layer("Controller").definedBy("..controller..")
  .layer("Service").definedBy("..service..")
  .layer("Persistence").definedBy("..persistence..")
  .whereLayer("Controller").mayNotBeAccessedByAnyLayer()
  .whereLayer("Service").mayOnlyBeAccessedByLayers("Controller")
  .whereLayer("Persistence").mayOnlyBeAccessedByLayers("Service")
  .check(importedClasses);

// Example 1-1 (JDepend — Fail build on package cycles)
assertEquals("Cycles exist", false, jdepend.containsCycles());

/* ADR Template:
 * ADR: Enforce Strict Layered Access via CI Fitness Functions
 * Context: Controllers bypassed business rules by calling repositories directly.
 * Decision: Enforce Controller->Service->Persistence via ArchUnit in CI.
 * Consequences: Slightly more boilerplate for simple CRUD; eliminates hidden coupling.
 */
```

- **Outcome:** Architectural erosion is caught within seconds in pull requests rather than months later during painful migrations.

### How to Apply

1. Reject 'best practice' claims; list the competing architecture characteristics for the specific decision.
2. Separate operational data (OLTP) concerns from analytical data (OLAP) concerns upfront.
3. Decompose vague goals (e.g., 'agility', 'high performance') into objectively measurable metrics.
4. Document every significant structural decision in a 1–2 page ADR (Context, Decision, Consequences).
5. Translate structural and operational invariants into automated fitness functions in the CI/CD pipeline (and reserve manual gates only for irreducibly human checks like legal review).

- **Where to use:** Every non-trivial architecture decision, brownfield modernization effort, and multi-team repository where structural drift or security compliance matters.
- **When to avoid:** Avoid building an over-engineered web of dozens of rigid fitness functions from an ivory tower for throwaway prototypes or tiny scripts where governance overhead outweighs structural risk.
- **Verification check:** Every consequential architectural decision has a versioned ADR with explicit trade-offs, and core structural/security invariants fail the CI build automatically when violated.

### Engineering Trade-Offs

- **Automated CI/CD Fitness Functions vs. Manual Architecture Review Boards (ARBs)** Automated fitness functions provide rapid, objective, repeatable feedback on every commit and catch silent decay (like zero-day library versions or layer bypasses), but require upfront coding and objective metrics. Manual reviews handle nuanced or legal concerns, but happen too late, scale poorly, and miss subtle code-level erosion.
- **Lightweight 1–2 Page ADRs vs. Comprehensive Upfront Architecture Blueprints** Lightweight ADRs stay close to code, capture the rationale and accepted trade-offs at decision time, and evolve incrementally. Heavy upfront blueprints attempt exhaustive completeness but go stale quickly and rarely document why rejected alternatives were discarded.

### Anti-Patterns & AI-Era Traps

- Silver-Bullet / Resume-Driven Architecture: Copying 'best practices' from tech blogs without analyzing your own organization's trade-offs.
- Ivory-Tower Governance: Writing overly rigid, complex fitness functions disconnected from developers' real workflow, creating friction without value.
- Vague Composite Metrics: Specifying 'high performance' or 'agility' without breaking them down into objective, testable thresholds.
- LLM Trap — Unchecked AI Auto-Imports & Layer Erosion: AI coding agents happily import internal classes across packages or bypass service layers to make a feature pass quickly unless CI fitness functions (ArchUnit/dependency-cruiser) block the violation.

### Big-Picture Connections

- **fundamentos-arq** (ADRs, Fitness Functions & Second Law of Software Architecture): Directly builds on FSA2's Laws of Software Architecture ('Everything is a trade-off'; 'Why is more important than how'), ADR structure, and evolutionary fitness functions.
- **pragmatic-programmer** (Orthogonality, Reversibility & Automated Feedback): Echoes Pragmatic Programmer's rejection of dogma in favor of continuous feedback, reversible decisions, and automating checklists in builds.
- **legacy-code** (Brownfield Systems & Dependency Breaking): Sysops Squad illustrates the real-world legacy reality addressed at code level by WELC's seams and characterization tests, scaled up here to architectural governance.

---

## Ch. 13: Contracts

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** II · Putting Things Back Together
- **Pages:** pp. 365–380 (PDF pp. 383–398)
- **Focus:** Strict-to-Loose Contracts & CDC
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#contracts

> **Core idea:** Contracts cut across every dimension of static and dynamic coupling along a continuous spectrum from Strict (RMI, gRPC, XML/JSON Schema) to Loose (REST, GraphQL, raw JSON key-value pairs). Consumer-Driven Contracts reconcile loose coupling with automated build-time fidelity, while Stamp Coupling must be carefully distinguished between accidental over-coupling/bandwidth bloat and deliberate workflow state transport.

### Section-by-Section Map

- **13.1 · The Strict-to-Loose Contract Spectrum & Trade-Offs:** A 'hard parts contract' is any format conveying information or dependencies between architecture parts. Rather than a binary, contracts span a spectrum (Figure 13-2): Strict (XML Schema, JSON Schema, Object serialization, RPC/RMI/gRPC) -> Middle (GraphQL, REST resources) -> Loose (Value-driven contracts, Simple JSON, KVP arrays/maps). Strict contracts offer guaranteed fidelity, build-time validation, explicit versioning, and crisp documentation—at the cost of tight coupling, brittleness on volatile boundaries, and version deprecation overhead. Loose contracts maximize decoupling, polyglot freedom, and evolvability—at the cost of runtime contract management and mandatory automated fitness functions.
  - Decide contract strictness BEFORE picking an implementation protocol like gRPC or REST.
  - Versioning appears as BOTH an advantage and a disadvantage of strict contracts.
  - Name-value pairs in JSON are the lingua franca of decoupled polyglot microservices.
- **13.2 · Consumer-Driven Contracts (CDC) as Fitness Functions:** How do microservices achieve BOTH loose coupling (evolvable name-value pairs) AND strict contract fidelity? Consumer-Driven Contracts invert the traditional provider-push schema model into a consumer-pull fitness function (Figure 13-5): each consumer specifies the exact subset of fields/semantics it needs as an executable test suite handed to the provider's CI/CD pipeline. Providers keep every consumer contract green on every commit—allowing variability in strictness (even validating numeric value ranges beyond schemas) and fearless internal evolution, provided teams have disciplined CI engineering maturity and manage the two interlocking mechanisms.
  - CDC pairs loose name-value payloads with automated consumer tests in the provider's CI pipeline.
  - GraphQL also naturally restricts contracts to 'need to know' fields (e.g., Wishlist requesting only Profile.name).
  - CDC requires high CI discipline—ignored failing contract tests destroy its safety net.
- **13.3 · Stamp Coupling: Accidental Anti-Pattern vs. Workflow State Tool:** Stamp coupling passes an entire large data structure between services when each recipient reads or writes only a tiny slice. Accidentally sending the entire Customer Profile to Wishlist (which only needs `name`) causes two major harms: (1) unnecessary fragility (changing `state` in Profile breaks Wishlist) and (2) Fallacy #3 ('Bandwidth is infinite')—at 2,000 req/s, 500 KB payloads burn 1 GB/s vs. 400 KB/s for a 200-byte `name` payload! However, stamp coupling has a legitimate intentional use: carrying workflow/transactional status across high-scale choreographed services without needing a central orchestrator.
  - Keep data contracts strictly 'need to know' to prevent false-positive breakages and bandwidth explosions.
  - Always calculate aggregate bandwidth (payload size x peak RPS) on hot distributed endpoints.
  - Intentional stamp coupling is a valid trade-off only when carrying workflow state in high-scale choreography.
- **13.4 · Sysops Squad Saga: Mixed Strict & Loose Contracts in Ticketing (+ Mobile App Store ADR):** A single workflow does not need uniform contract strictness (Figure 13-9). Addison assigns STRICT contracts between Ticket Orchestrator and Ticket Management / Ticket Assignment (high semantic coupling, changing together), LOOSE contracts to Notification and Survey (slower evolution, avoiding brittle coupling), and—crucially—a LOOSE name-value contract with extension hooks for the Sysops Expert Mobile App! Even though the mobile app is semantically close to assignment, public App Store approval delays make synchronized contract upgrades impossible, so loose contracts absorb release lag.
  - Mix strict and loose contracts within the same workflow based on semantic coupling AND deployment cadence constraints.
  - External release bottlenecks (like mobile app store review cycles) strongly favor loose, extensible contracts.

### Theoretical Foundation

Contracts act as a fourth orthogonal dimension slicing across Communication, Consistency, and Coordination. Choosing a transport format (like gRPC vs. REST vs. untyped JSON) before analyzing desired coupling strictness puts implementation ahead of architecture ('why before how'). Strict contracts (RMI, gRPC, XML/JSON Schema) guarantee type fidelity and build-time checks, making them ideal where collaborators are tightly semantically bound and evolve in lockstep; loose contracts (REST, GraphQL, name-value JSON) protect bounded contexts and allow independent deployment cadences (such as mobile clients gated by app stores) at the cost of manual validation.

Consumer-Driven Contracts (CDCs) resolve the classic microservices paradox—wanting loose coupling without sacrificing runtime reliability. By moving contract verification from provider-pushed schemas to consumer-authored executable tests executed inside the provider's CI pipeline, teams combine the evolvability of loose name-value contracts with automated build-time safety—even asserting semantic value invariants that static schemas cannot express.

Finally, contract payload design must guard against accidental Stamp Coupling: shipping full domain entities 'just in case' couples consumers to fields they never touch and violates the distributed fallacy of infinite bandwidth (turning 400 KB/s into 1 GB/s). Restrict payloads to need-to-know projections unless explicitly trading larger messages for stateless workflow propagation in choreographed architectures.

### Principles & Heuristics

- **Match Contract Strictness to Semantic Coupling & Deployment Cadence:** Use strict contracts only where services change together semantically on controlled release cadences; use loose contracts + CDC where services or clients (e.g., mobile apps) evolve independently. *(Prevents brittle lockstep breakages across slow-releasing consumers while preserving type safety where semantic coupling is inherently tight.)*
- **Keep Payloads Need-to-Know (Avoid Accidental Stamp Coupling):** Expose only the fields a consumer actually requires—never dump entire domain entities 'for future proofing'—and measure peak bandwidth (payload bytes x RPS). *(Eliminates false-positive contract breakages on unused fields and prevents order-of-magnitude network bandwidth waste.)*

### Inspected Diagrams & Visual Models

#### Figure 13-2 (p. 385) — The Spectrum of Contract Types from Strict to Loose

- **What it shows:** A horizontal color-graded continuum (PDF p. 385) from Strict on the left (XML Schema, JSON Schema, Object, RPC/gRPC) through Middle (GraphQL, REST) to Loose on the right (Value-driven contracts, Simple JSON, KVP arrays/maps).
- **Key insight:** Contract coupling is a dial you tune per integration link—not a binary choice imposed uniformly across an entire architecture.

```text
  STRICT (High Coupling / High Fidelity) <--------------> LOOSE (Low Coupling / High Evolvability)
  +---------------------------------------+------------------+-----------------------------------+
  | XML Schema | JSON Schema | Object|gRPC| GraphQL  | REST  | Value-Driven | Simple JSON | KVP  |
  +---------------------------------------+------------------+-----------------------------------+
   Best: Co-evolving tightly coupled svcs   Need-to-know APIs  Best: Independent svcs / Mobile / CDC
```

### Worked Practical Examples

#### Consumer-Driven Contract Test & Bandwidth Comparison (Wishlist -> Profile)

- **Scenario:** Wishlist Service only needs `customer_name` from Profile Service at 2,000 req/s, while Profile Service frequently evolves address, billing, and preference fields.
- **Implementation:** Replace full-entity Profile serialization (500 KB -> 1 GB/s bandwidth, breaks on any unrelated field change) with a minimal loose JSON/GraphQL projection (200 B -> 400 KB/s) governed by a Consumer-Driven Contract test running in Profile Service's CI pipeline.

```text
// BAD: Accidental Stamp Coupling (2,000 RPS x 500 KB = 1,000,000 KB/s + brittle!)
// GET /profiles/123 -> { name, addr1, addr2, state, preferences[...], history[...] }

// GOOD: Need-to-Know Loose JSON / GraphQL (2,000 RPS x 200 B = 400 KB/s)
// GraphQL Wishlist View (Ex 13-2):  type Profile { name: String }

// Consumer-Driven Contract Fitness Function (runs in Profile Service CI):
const contract = {
  consumer: 'WishlistService',
  provider: 'ProfileService',
  request: { method: 'GET', path: '/profiles/123?fields=name' },
  expect: { status: 200, bodyContains: { name: expect.any(String) } } // ignores extra fields
};
```

- **Outcome:** Cuts network bandwidth by 2,500x, lets Profile evolve internal fields freely without breaking Wishlist, and guarantees `name` fidelity on every Profile CI build.

### How to Apply

1. Evaluate each service-to-service or client-to-service link individually for semantic coupling, rate of change, and deployment cadence (watch for app stores or external partners).
2. Position each link on the Strict-to-Loose spectrum BEFORE choosing protocol tooling (gRPC vs. REST vs. GraphQL vs. JSON KVP).
3. For loose contracts, establish Consumer-Driven Contract tests (e.g., Pact or custom CI checks) executed in every provider's CI pipeline.
4. Audit hot payloads for accidental Stamp Coupling and compute peak bandwidth (payload size x peak RPS).
5. Document intentional loose contracts (with extension hooks) or intentional workflow stamp coupling in an ADR.

- **Where to use:** Designing APIs, event schemas, mobile/external client integrations, and cross-quantum messaging contracts.
- **When to avoid:** Avoid loose untyped contracts without CI contract tests in low-maturity teams where broken consumer checks are routinely ignored.
- **Verification check:** Every loose integration has green Consumer-Driven Contract fitness functions in provider CI, and zero hot endpoints ship full unused domain entities.

### Engineering Trade-Offs

- **Strict Contracts (gRPC / JSON Schema) vs. Loose Contracts + Consumer-Driven Contracts** Strict contracts deliver single-mechanism build-time verification and crisp docs, but tighten coupling and force version churn. Loose contracts + CDC preserve bounded-context decoupling and flexible validation (including value ranges), but require two interlocking mechanisms and high CI discipline.
- **Stamp Coupling for Choreographed Workflow State vs. Orchestration** Stamp coupling enables complex state passing inside high-scale choreography without a mediator choke point, but inflates payload bandwidth and artificially couples collaborators to workflow structure.

### Contract Styles & Stamp Coupling Trade-Offs (Chapter 13)

| Contract Style | Examples | Key Advantages | Key Disadvantages |
| --- | --- | --- | --- |
| Strict Contracts | RMI, gRPC, XML/JSON Schema | Guaranteed fidelity, build-time verification, crisp docs, explicit versions | Tight coupling, brittle on frequent change, version deprecation burden |
| Loose Contracts | Simple JSON, YAML, KVP maps, REST | Highly decoupled, polyglot-friendly, easy to evolve independently | Risk of typos/missing fields; requires extra validation & fitness functions |
| Consumer-Driven Contracts (CDC) | Loose JSON + provider CI consumer tests (e.g., Pact) | Combines loose coupling + build-time fidelity + custom range checks | Requires high CI engineering maturity; two interlocking mechanisms |
| Stamp Coupling | Full entity/document passed across multiple services | Supports complex workflow state in high-scale choreography | Artificial over-coupling on unused fields; huge bandwidth waste at scale |

### Anti-Patterns & AI-Era Traps

- Protocol-First Dogmatism ('Use gRPC Everywhere'): Picking a strict RPC protocol for speed without evaluating coupling or mobile/external release cadence.
- Future-Proofing via Full-Entity Stamp Coupling: Returning all 40 columns of a Customer record 'in case Wishlist needs them later,' causing brittle breaks and GB/s bandwidth bloat.
- Loose Contracts Without Fitness Functions: Passing raw untyped JSON maps across teams without Consumer-Driven Contract tests in CI.
- LLM Trap — Returning Entire ORM Entities From API Endpoints: AI coding assistants frequently serialize full database models (`return res.json(customerEntity)`) directly over HTTP/events, silently introducing accidental stamp coupling, PII leakage, and tight schema coupling.

### Big-Picture Connections

- **pragmatic-programmer** (Design by Contract & Decoupled Interfaces): Extends Pragmatic Programmer's Design by Contract from in-process functions to distributed integration boundaries governed by Consumer-Driven Contract fitness functions.
- **ai-engineering** (Structured Outputs, Tool Schemas & Prompt/Agent Contracts): LLM tool-calling schemas and structured output parsers navigate the exact same strict-vs-loose contract spectrum and schema-evolution discipline.

