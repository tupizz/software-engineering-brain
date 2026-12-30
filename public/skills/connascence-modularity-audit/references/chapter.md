# Reference Chapters for `connascence-modularity-audit`

## Ch. 3: Modularity

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** I · Foundations
- **Pages:** pp. 72–97
- **Focus:** Cohesion, Coupling & Connascence
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#modularity

> **Core idea:** Modularity is an implicit architectural characteristic that fights software entropy through logical grouping, measured quantitatively via cohesion (LCOM), coupling (afferent/efferent, Abstractness, Instability, Distance from Main Sequence), and analyzed qualitatively via static and dynamic connascence.

### Section-by-Section Map

- **3.1 · Modularity Versus Granularity & Defining Modules:** Modularity is the logical grouping of related code (classes, functions, namespaces, packages) independent of physical deployment; software tends toward entropy and demands continuous architectural energy to keep modular. Granularity refers to the size of those pieces—and as Mark Richards warns, 'Embrace modularity, beware of granularity', because overly fine or poorly bounded granularity breeds distributed monoliths and spaghetti architectures.
  - Modularity = logical separation of related code; Granularity = size of each module or service.
  - Modularity is an implicit architectural characteristic—stakeholders rarely ask for it, yet maintainability depends on it.
  - Packaging mechanisms (Java packages/JARs, .NET namespaces, modules) directly shape reuse and refactoring friction.
- **3.2 · Cohesion and LCOM:** Cohesion measures how strongly the elements inside a module belong together, ranked from best to worst across seven classic levels: Functional, Sequential, Communicational, Procedural, Temporal, Logical (e.g., StringUtils), and Coincidental. Structurally, Chidamber and Kemerer's Lack of Cohesion in Methods (LCOM / LCOM96B) exposes incidental coupling inside classes by detecting disjoint method-field clusters—though metrics cannot see logical 'why', only structural linkage.
  - Larry Constantine's warning: splitting a genuinely cohesive module only increases coupling and reduces readability.
  - High LCOM flags classes holding unrelated field/method clusters that should be split into separate cohesive classes.
  - Utility bags like StringUtils exhibit Logical cohesion—tolerable for pure helpers, dangerous for business domain modules.
- **3.3 · Coupling, Abstractness, Instability, and Distance from the Main Sequence:** Yourdon and Constantine defined Afferent Coupling (Ca: incoming dependencies) and Efferent Coupling (Ce: outgoing dependencies). Robert C. Martin built three derived structural metrics on top: Abstractness A = sum(m_a)/(sum(m_c)+sum(m_a)), Instability I = Ce/(Ce+Ca), and Distance from the Main Sequence D = |A + I - 1|. Plotting A vs. I reveals the Zone of Uselessness (too abstract, top-right) and the Zone of Pain (too concrete and rigid, bottom-left).
  - Mnemonic: Afferent = 'a' comes first / incoming; Efferent = 'e' for exit / outgoing.
  - D = |A + I - 1| near 0 indicates healthy balance; high D signals either over-abstraction (Zone of Uselessness) or brittle concrete rigidity (Zone of Pain).
  - Code-level metrics require human interpretation to distinguish essential domain complexity from accidental design complexity.
- **3.4 · Static and Dynamic Connascence:** Meilir Page-Jones introduced connascence to give architects precise vocabulary for coupling: two components are connascent if changing one requires changing the other to preserve correctness. Static connascence (source-level: Name, Type, Meaning, Position, Algorithm) is weaker and easier to refactor than Dynamic connascence (runtime: Execution, Timing, Value, Identity). Connascence is evaluated by Strength, Locality, and Degree, governed by Jim Weirich's Rule of Degree and Rule of Locality.
  - Rule of Degree: Convert stronger forms of connascence into weaker forms (e.g., refactor Meaning/magic numbers into Name/constants).
  - Rule of Locality: As distance between modules increases (across modules or services), use weaker forms of connascence.
  - Page-Jones's locality principle anticipates DDD Bounded Contexts: high connascence inside an encapsulated boundary is acceptable; cross-boundary connascence must be minimized.

### Theoretical Foundation

Software systems obey an architectural analog of thermodynamics: without continuous energy invested in structural order, codebases decay into high-entropy Big Balls of Mud. Modularity provides the organizing principle to counter entropy, while granularity determines where boundaries are drawn. Confusing the two causes teams to slice codebases into tiny, chatty fragments whose coupling overhead outweighs the benefit of separation.

Quantitative modularity analysis pairs cohesion with coupling. LCOM inspects intra-class cohesion by measuring disjoint field/method islands, whereas Robert C. Martin's Abstractness-Instability plane measures inter-module balance via Distance from the Main Sequence (D = |A + I - 1|). Modules stuck in the Zone of Pain are concrete and heavily depended upon (making every edit terrifying); modules in the Zone of Uselessness carry layers of interfaces with almost no concrete callers.

Because raw coupling counts cannot explain the nature of a dependency, connascence completes the toolkit with nine named coupling forms across static (compile-time) and dynamic (runtime) axes. Combining Strength, Locality, and Degree gives engineers an actionable refactoring compass: pull tightly connascent code inside the same encapsulated module, and weaken any connascence that must cross module or service boundaries.

### Principles & Heuristics

- **Embrace Modularity, Beware of Granularity:** Maintain crisp logical module boundaries, but avoid over-splitting cohesive units into tiny, interdependent pieces. *(Overly fine granularity turns local method calls into tangled cross-module or cross-network coupling.)*
- **Weirich's Rules of Degree and Locality:** Refactor stronger connascence into weaker forms, and enforce progressively weaker connascence as distance between modules increases. *(Dynamic and implicit coupling across distant modules or services multiplies blast radius and breaks independently deployed systems.)*

### Inspected Diagrams & Visual Models

#### Figure 3-4 (p. 89) — The Zones of Uselessness and Pain (Abstractness vs. Instability)

- **What it shows:** A square 0..1 plot with Abstractness (A) on the vertical axis and Instability (I) on the horizontal axis, bisected diagonally from (0,1) to (1,0) by the Main Sequence line. The bottom-left corner (0,0) is shaded as the Zone of Pain; the top-right corner (1,1) is shaded as the Zone of Uselessness.
- **Key insight:** Healthy modules hug the Main Sequence (D = |A + I - 1| ≈ 0): highly depended-upon modules should be abstract and stable, while concrete modules should be instable leaf implementations.

```text
Abstractness (A)
  1.0 |\                     [Zone of Uselessness]
      | \  Main Sequence      (too abstract, unused)
      |  \  D = |A + I - 1| = 0
  0.5 |   \      *
      |    \    / (D = distance)
      |     \  /
  0.0 |[Pain]\________________________ Instability (I)
     0.0     0.5                    1.0
  [Zone of Pain]: concrete + heavily depended upon (rigid)
```

#### Figure 3-5 (p. 94) — Connascence Strength Spectrum as a Refactoring Guide

- **What it shows:** A vertical ordered list of the nine connascence types separated into Static (top: Name, Type, Meaning, Position, Algorithm) and Dynamic (bottom: Execution, Timing, Value, Identity), alongside a downward arrow indicating increasing strength and refactoring difficulty.
- **Key insight:** Moving upward along the spectrum—especially from dynamic runtime coupling to static compile-time coupling—systematically lowers refactoring cost and bug risk.

```text
  WEAKER / EASIER TO REFACTOR
    ^  [Static Connascence - Source Level]
    |    1. Name       (CoN) - agree on entity name
    |    2. Type       (CoT) - agree on data type
    |    3. Meaning    (CoM) - agree on magic values/conventions
    |    4. Position   (CoP) - agree on parameter order
    |    5. Algorithm  (CoA) - agree on shared algorithm (e.g. hash)
    |  ----------------------------------------------------
    |  [Dynamic Connascence - Runtime]
    |    6. Execution  (CoE) - call order matters
    |    7. Timing     (CoTi)- concurrency / race conditions
    |    8. Value      (CoV) - distributed/coupled values must sync
    v    9. Identity   (CoI) - must reference exact same instance
  STRONGER / HARDER TO REFACTOR
```

### Worked Practical Examples

#### Weakening Connascence of Execution, Position, and Meaning in Code Review

- **Scenario:** An Email helper requires callers to invoke setters in exact sequence before calling send(), passes two positional strings that are easily swapped, and uses magic integers (1 = high priority).
- **Implementation:** Refactor Connascence of Execution into an immutable builder/constructor with named parameters (eliminating invalid call order), replace Connascence of Position with a typed options object, and convert Connascence of Meaning (magic number 1) into a typed Enum (Connascence of Name/Type).

```text
// BEFORE: CoE (execution order) + CoP (position) + CoM (magic number 1)
const email = new Email();
email.setRecipient("foo@example.com");
email.send();               // BUG! subject not set yet (CoE)
email.setSubject("Invoice");
updateSeat("14D", "Ford, N"); // Swapped args compile silently (CoP)

// AFTER: CoN + CoT (weakest static connascence)
enum Priority { Normal = "NORMAL", High = "HIGH" }

sendEmail({
  recipient: "foo@example.com",
  sender: "billing@acme.com",
  subject: "Invoice",
  priority: Priority.High,
});

updateSeat({ passengerName: "Ford, N", seatLocation: "14D" });
```

- **Outcome:** Runtime call-order and swapped-argument bugs become compile-time errors, and code reviewers can name the exact coupling defect concisely.

### How to Apply

1. Run static analysis (JDepend, Sonar, ArchUnit, dependency-cruiser) to baseline Ca, Ce, Instability, Abstractness, Distance (D), and LCOM across core packages.
2. Inspect packages in the Zone of Pain (low A, low I) and classes with high LCOM to identify hidden God classes or incidental utility bags.
3. During PR reviews, classify cross-module coupling using the 9 connascence types instead of vague comments like 'too coupled'.
4. Apply Weirich's rules: pull tightly connascent logic into one module and refactor cross-boundary dynamic/positional/meaning connascence down to Name/Type.

- **Where to use:** Codebase health assessments, monolith modularization prep, legacy refactoring, and PR architecture reviews.
- **When to avoid:** Do not chase D = 0 mechanically by inventing pointless one-implementation interfaces—that pushes modules straight into the Zone of Uselessness.
- **Verification check:** Are cross-module public contracts restricted to Connascence of Name and Type, with zero cyclic package dependencies and documented rationale for any module exceeding the team's Distance threshold?

### Engineering Trade-Offs

- **Keep Order operations inside CustomerMaintenance vs. extract a separate OrderMaintenance module?** Extracting OrderMaintenance improves single-responsibility clarity if Order workflows will grow significantly. Keeping them together avoids high cross-module coupling when Order operations are tiny and heavily dependent on Customer internals.
- **Adding abstractions to escape the Zone of Pain vs. keeping simple concrete implementations?** Stable, heavily referenced core modules benefit from clean interfaces so callers survive implementation changes. Over-abstracting volatile leaf code degrades readability and pushes the codebase into the Zone of Uselessness.

### Modularity Metrics & Coupling Frameworks Compared

| Metric / Tool | Scope | Formula / Signal | Best Use | Blind Spot |
| --- | --- | --- | --- | --- |
| LCOM / LCOM96B | Intra-class cohesion | Disjoint method-field clusters | Finding God classes / utility bags during refactoring | Cannot assess semantic/domain cohesion ('why') |
| Afferent (Ca) / Efferent (Ce) | Inter-module coupling | Incoming vs. outgoing dependency count | Identifying fragile hubs and high fan-out callers | Treats all dependency types equally |
| Distance (D) | Package balance | D = \|A + I - 1\| (0 ideal) | Detecting Zone of Pain vs. Zone of Uselessness | Can be gamed by adding dummy interfaces |
| Static Connascence | Source-level contracts | Name < Type < Meaning < Position < Algorithm | Precise code-review refactoring vocabulary | Requires manual review for Meaning/Algorithm |
| Dynamic Connascence | Runtime behavior | Execution < Timing < Value < Identity | Diagnosing distributed & concurrency coupling | Hardest to detect via static analysis alone |

### Anti-Patterns & AI-Era Traps

- Confusing modularity with fine granularity—splitting cohesive code into dozens of tiny packages or microservices that constantly call each other.
- Dumping unrelated static helpers into shared 'Utils' or 'Common' modules (Logical/Coincidental cohesion) that become coupling magnets.
- LLM trap: Generating positional multi-boolean functions (e.g., process(a, b, true, false, 2)) that embed Connascence of Position and Meaning across module boundaries.

### Big-Picture Connections

- **philosophy-design** (Deep modules & information hiding): Ousterhout's deep modules operationalize high internal connascence/cohesion behind a narrow, low-connascence external interface.
- **arch-hard-parts** (Service granularity disintegrators and integrators): Modularity vs. granularity in Ch. 3 lays the mathematical and conceptual foundation for SAHP's granularity forces.

---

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

