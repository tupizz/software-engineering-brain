# Reference Chapters for `modular-monolith-blueprint`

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

---

## Ch. 19: Choosing the Appropriate Architecture Style

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** II · Architecture Styles
- **Pages:** pp. 597–616
- **Focus:** Style Selection & Isomorphism
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#choosing-the-appropriate-architecture-style

> **Core idea:** Choosing the right ('least worst') architecture style synthesizes seven contextual criteria—domain, driving architecture characteristics, data architecture, cloud deployment, organizational factors, team/process maturity, and domain-to-architecture isomorphism—resolved through three core structural forks: Monolith vs. Distributed, Data Placement, and Sync-by-Default vs. Async-When-Needed.

### Section-by-Section Map

- **19.1 · Shifting Architecture 'Fashion' & Seven Decision Criteria:** Industry style preferences shift continuously due to past pain-point corrections, chaotic ecosystem shifts (containers, Kubernetes), new paradigms (cloud commoditization, generative AI acceleration), domain shifts, and external licensing/economic forces. Architects should never pick a style until evaluating seven decision criteria: (1) The Domain, (2) Structural Architecture Characteristics (why star charts compare '-ilities', not domains), (3) Data Architecture, (4) Cloud Deployments (data storage/egress costs vs. commoditized elasticity), (5) Organizational Factors (budget, M&A), (6) Process/Team/Ops Maturity (e.g., Microservices fail without Agile/DevOps maturity), and (7) Domain/Architecture Isomorphism (matching the macro 'shape' of the problem to the style—e.g., high semantic coupling like multi-page insurance forms resists Microservices and favors Service-Based).
  - Apply the golden communication default: 'Use synchronous communication by default, asynchronous when necessary.'
  - Three core forks finalize the topology: (1) Monolith vs. Distributed (quantum count), (2) Where data lives, (3) Sync vs. Async communication.
  - Output of style selection = Chosen Topology (including hybrids) + ADRs documenting rationale + Fitness Functions protecting invariants.
- **19.2 · Monolith Case Study (Silicon Sandwiches) & Distributed Case Study (Going, Going, Gone):** For Silicon Sandwiches (1 quantum, tight budget), two monolithic candidates emerge: Modular Monolith (Fig 19-3: domain modules + 1 relational DB + 1 mobile-friendly web UI + an `Override` component governed by a fitness function for local customizations) vs. Microkernel (Fig 19-4: domain core + shared/local customization plug-ins with private stores + BFF adapters per device/iOS/web)—both communicating synchronously. For Going, Going, Gone (GGG, multi-quantum live auction with divergent bidder vs. auctioneer '-ilities'), Microservices + targeted async messaging (Fig 19-5 & 19-6) cleanly yields five architectural quanta—Payment, Auctioneer, Bidder, Bidder Streams (read-only optimizations), and Bid Tracker—buffering slow 500 ms Payment calls and heterogeneous bidder/auctioneer input rates with message queues.
  - In Silicon Sandwiches, partitioning DB tables to mirror domain modules inside a Modular Monolith keeps future distributed migration cheap.
  - In GGG, pairing Microservices with selective async queues buffers slow downstream Payment (500 ms/tx) and separates read-only Bidder Streams from write-heavy Bid Capture.
  - There is never 'one true architecture'—aim for the style + hybrid adjustments exhibiting the least worst set of trade-offs.

### Theoretical Foundation

Selecting an architecture style is the capstone synthesis of Part I and Part II. Rather than chasing industry fashion—which swings pendulum-like as teams react to previous pain points and new cloud/AI capabilities—architects evaluate seven concrete dimensions ranging from operational '-ilities' and data architecture to team DevOps maturity and domain-to-architecture isomorphism.

Domain/Architecture Isomorphism offers a remarkably sharp intuition check: compare the 'shape' of the problem against the 'shape' of candidate topologies. Customization-heavy franchise rules map naturally to Microkernel plug-ins; tightly coupled multi-page insurance forms map to Service-Based or Modular Monolith rather than Microservices; five sharply divergent scaling/reliability zones (like GGG's live auctions) map naturally to multi-quantum Microservices with async queues.

Finally, Richards and Ford anchor style selection in disciplined pragmatism: start monolithic when one quantum suffices, default to synchronous communication until asynchronous decoupling is genuinely required, hybridize deliberately where a single style shows a weak spot (such as adding async queues or BFF adapters), and seal the choice with ADRs and fitness functions.

### Principles & Heuristics

- **Synchronous by Default, Asynchronous When Necessary:** Use synchronous communication unless mismatched operational '-ilities', responsiveness targets, or quantum decoupling explicitly justify asynchronous complexity. *(Async messaging adds eventual consistency, race conditions, ordering bugs, and hard debugging—pay that tax only where it earns real operational return.)*
- **Match Problem Shape via Domain/Architecture Isomorphism:** Check both the '-ilities' star matrix AND structural isomorphism (semantic coupling, customization, read/write asymmetry) before finalizing a style. *(Fighting the natural coupling shape of a domain (e.g., forcing tightly coupled workflows into fine-grained microservices) multiplies accidental complexity.)*

### Inspected Diagrams & Visual Models

#### Figure 19-1, 19-2 & 19-6 (p. 603) — Isomorphic Architecture Shapes & GGG 5-Quantum Topology

- **What it shows:** Figures 19-1 & 19-2 (p. 603) visually contrast isomorphic macro-shapes: horizontal Stacked Layers vs. vertical Domain Columns inside a monolith, and single-unit Monolith vs. multi-node Distributed shapes. Figure 19-6 (p. 616) groups the Going, Going, Gone microservices into 5 explicit architectural quanta: Payment, Auctioneer, Bidder, Bidder Streams, and Bid Tracker.
- **Key insight:** Seeing styles as isomorphic shapes lets architects rapidly test fit—and hybridizing a style with async buffers (as in GGG's 5 quanta) neutralizes a style's native weak spots.

```text
ISOMORPHIC SHAPES (Fig 19-1/19-2):        GGG 5 QUANTA (Fig 19-6):
  [=======]  [ | | | ]   [o]--[o]          [Q1: Bidder (xN)] --async--\
  [=======]  [ | | | ]    |    |           [Q2: Auctioneer ] --async---+-> [Q3: Bid Tracker]
  [=======]  [ | | | ]   [o]--[o]                                                 |
   Layered   Modular   Distributed         [Q4: Bidder Streams (RO xN)] <---------+--async--> [Q5: Payment]
```

### Worked Practical Examples

#### Silicon Sandwiches Final Selection: Modular Monolith vs. Microkernel + BFF

- **Scenario:** Silicon Sandwiches needs 1 quantum under a tight franchise budget, supporting mobile web ordering plus national and local franchise promotions/recipes.
- **Implementation:** Compare Modular Monolith (7 domain modules + single DB + `Override` endpoint verified by fitness function; lowest cost, simplest ops) against Microkernel (domain core + shared & per-franchise plug-ins with private data + thin BFF adapters for iOS/Android/Web; superior extensibility for native apps & heavy regional variation). Both use synchronous communication.

```text
Candidate A (Lowest Cost / Simplest): Modular Monolith
  [Mobile-First Web UI] --sync--> [Purchase | Promo | MakeOrder | Inventory | Recipes | Delivery | Location]
                                        \--> [Override Component (CI fitness check)] --> (1 Relational DB)

Candidate B (Highest Customizability / Multi-Device): Microkernel + BFF
  [Web] -> [BFF-Web] --\
  [iOS] -> [BFF-iOS] ---+--> [Core System + Core DB] <--> [Common Plug-ins] & [Local Plug-ins + Local DBs]
```

- **Outcome:** Stakeholders can make a transparent cost-vs-customizability decision backed by ADRs rather than guessing blindly.

### How to Apply

1. Complete Part I inputs first: prioritized Top 3 Architecture Characteristics, Quantum count, and initial Logical Components.
2. Score candidate styles across all 7 decision criteria (including Cloud FinOps, Team Topologies, and DevOps maturity) using the master 9-style comparison table.
3. Check Domain/Architecture Isomorphism and resolve the 3 forks: Monolith vs. Distributed, Data Placement, and Sync-by-Default vs. Async-When-Needed.
4. Identify the chosen style's weakest star ratings and design targeted mitigations (e.g., async queues for Microservices performance/resilience) recorded in ADRs and fitness functions.

- **Where to use:** Architecture inception, major modernization re-architecture proposals, and executive architecture review boards.
- **When to avoid:** Do not pick an architecture style before analyzing architecture characteristics and domain coupling—style-first engineering is resume-driven development.
- **Verification check:** Is the selected style backed by explicit quantum count, 7-criteria trade-off justification, mitigations for its weakest '-ilities', ADRs, and CI fitness functions?

### Engineering Trade-Offs

- **Pure Textbook Architecture Style vs. Hybridized Style?** Pure styles simplify shared vocabulary and governance, but real systems frequently need targeted hybrids (e.g., Microservices + EDA async queues in GGG, or Microkernel + BFF in Silicon Sandwiches) to patch a style's native weak spots without abandoning its core philosophy.
- **Start Monolithic & Evolve vs. Start Distributed from Day 1?** Starting with a Modular Monolith (with clean domain-partitioned tables) keeps initial cost at `$` and avoids distributed fallacies while domain boundaries stabilize. Starting distributed from Day 1 is justified only when multiple incompatible operational quanta are proven upfront (like GGG's live auction streaming vs. payments).

### Master 2nd Edition Star-Rating Matrix Across All 9 Architecture Styles

| Style (Ch.) | Cost / Quanta / Part. | Simpl / Mod | Maint / Test / Depl / Evol | Resp / Scale / Elast / Fault |
| --- | --- | --- | --- | --- |
| Layered (10) | $ \| 1 \| Technical | 5★ / 1★ | 2★ / 2★ / 1★ / 1★ | 3★ / 1★ / 1★ / 1★ |
| Modular Monolith (11) | $ \| 1 \| Domain | 4★ / 3★ | 3★ / 2★ / 2★ / 3★ | 3★ / 1★ / 1★ / 1★ |
| Pipeline (12) | $ \| 1 \| Technical | 4★ / 3★ | 3★ / 3★ / 3★ / 3★ | 3★ / 1★ / 1★ / 1★ |
| Microkernel (13) | $ \| 1 \| Domain & Tech | 4★ / 3★ | 3★ / 3★ / 3★ / 3★ | 3★ / 1★ / 1★ / 1★ |
| Service-Based (14) | $$ \| 1..N \| Domain | 3★ / 3★ | 4★ / 4★ / 4★ / 4★ | 3★ / 3★ / 2★ / 3★ |
| Event-Driven (15) | $$$$ \| 1..N \| Dom & Tech | 1★ / 4★ | 4★ / 2★ / 3★ / 5★ | 5★ / 5★ / 5★ / 5★ |
| Space-Based (16) | $$$$ \| 1..N \| Technical | 1★ / 3★ | 3★ / 1★ / 3★ / 3★ | 5★ / 5★ / 5★ / 2★ |
| Orchestration SOA (17) | $$$$ \| 1..N(1) \| Technical | 1★ / 4★ | 1★ / 1★ / 1★ / 1★ | 2★ / 4★ / 3★ / 3★ |
| Microservices (18) | $$$$$ \| 1..N \| Domain | 1★ / 5★ | 5★ / 5★ / 5★ / 5★ | 2★ / 5★ / 4★ / 5★ |

### Anti-Patterns & AI-Era Traps

- Resume-Driven Development: picking Microservices or Space-Based Architecture because they are trendy, ignoring team DevOps maturity and budget.
- Async-Everything Dogma: making every internal service call asynchronous even when simple synchronous calls suffice.
- LLM trap: Asking an AI tool to pick an architecture style without disclosing team size, DevOps maturity, budget, and whether multiple operational quanta actually exist.

### Big-Picture Connections

- **arch-hard-parts** (Pulling apart monoliths vs. choosing granularity): Ch. 19's style-selection framework directly sets up SAHP's decision trees for evolving between styles as systems outgrow their initial topology.
- **pragmatic-programmer** (Reversibility & avoiding architectural lock-in): Starting with Modular Monolith or Service-Based preserves Thomas and Hunt's reversibility principle until empirical evidence justifies heavier distribution.

