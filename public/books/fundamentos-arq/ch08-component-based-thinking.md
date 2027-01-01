# FSA2 Chapter 8: Component-Based Thinking

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 182–215 (PDF 182–215)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch08-component-based-thinking
- **Verification:** 9/10 (2027-01-01) · Ledger 0/0 extracted

> **Plain-language summary:** Architects 'see' systems at the level of logical components—directory or namespace leaf nodes encapsulating distinct business capabilities—before designing physical services or databases. Logical architecture evolves iteratively through a continuous loop (identify best-guess empty buckets via Workflow or Actor/Action while avoiding the Entity Trap → fill with user stories → audit cohesion via conjunctive phrases → refine by architecture characteristics → restructure continuously), managing static (CA/CE), temporal, and knowledge coupling (Law of Demeter redistributes rather than eliminates coupling), demonstrated end-to-end with the Going, Going, Gone auction case study.

## §8.1 · Defining Logical Components & Logical vs. Physical Architecture (pp. 182–188)

> **Plain idea:** Just as rooms form the functional building blocks of a house, logical components—manifested as leaf directories or namespaces in source code—form the functional building blocks of software. Always design your logical architecture (what the system does and how capabilities interact) before your physical architecture (services, UIs, queues, databases), or teams end up with scattered logic and unstructured repositories.

**Component-based thinking** is the habit of seeing a software system at the level of **logical components** (not individual classes) collaborating to deliver business functions (p. 182). Just as a house floor plan (**Figure 8-1**, p. 183) divides space into rooms with distinct jobs (*Bath, Living room/kitchen, Bedroom 1, Bedroom 2, Entryway, Closets*), an order-entry system (**Figure 8-2**, p. 184) divides behavior into cohesive building blocks (*Order placement, Order validation, Order fulfillment, Inventory management, Order shipment, Customer tracking, Notification, Returns and credits, Payment processing, Order history*). In real repositories, logical components materialize as **leaf nodes of a directory or namespace hierarchy**, while upper folders capture domains and subdomains (**Figure 8-3**, p. 185: `order_entry/ordering/payment` → *Payment processing*; `order_entry/processing/fulfillment` → *Order fulfillment*).

Section 8.2 draws a sharp line between **logical architecture** and **physical architecture** (pp. 185–188). A **logical architecture diagram** (**Figure 8-4**, p. 186) shows actors, logical components, component interactions, and conceptual *data repositories* (not concrete databases)—deliberately omitting UIs, physical services, message queues, and database engines. A **physical architecture diagram** (**Figure 8-5**, p. 187) maps deployment artifacts—UI clients, running services, queues, databases—aligning with one or more Part II architecture styles.

Richards and Ford strongly warn against **skipping logical architecture** to jump straight into physical boxes (p. 187): physical diagrams often scatter one business capability (like payment processing) across multiple services and give development teams zero guidance on how to organize directories and namespaces inside either a monolith or distributed services—yielding unstructured, hard-to-test, hard-to-maintain systems. Logical architecture is largely **independent of physical topology**: you can design Figure 8-4 cleanly before deciding whether those components deploy as one monolith or separate microservices.

### Principle: Design Logical Components Before Physical Deployment Topology
- **Rule:** Map business capabilities to cohesive logical components—and reflect them 1-to-1 as leaf directories/namespaces in source code—before choosing physical containers, databases, or microservices.
- **Rationale:** Physical deployment boxes hide where business logic lives and how code is structured; starting from logical components makes both monoliths and future service extractions clean and predictable.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Defines component-based thinking via the house floor-plan analogy (Figure 8-1, p. 183) and order-entry functional building blocks (Figure 8-2, p. 184), establishing that directory/namespace leaf nodes represent logical components (Figure 8-3, p. 185).
- Contrasts Logical Architecture (actors, components, interactions, conceptual repositories; Figure 8-4, p. 186) with Physical Architecture (UI, services, queues, databases; Figure 8-5, p. 187).
- Advises against jumping straight to physical architecture because it obscures where functionality resides and leaves teams without code-organization guidance; emphasizes logical architecture is independent of physical deployment style (pp. 187–188).

**What we infer:**
- Inspecting a codebase's folder tree (`tree -d -L 3 src/`) is the fastest litmus test of logical architecture: if leaf folders are named `controllers/`, `services/`, `models/`, you have technical layers rather than domain logical components.
- Keeping a clean 1-to-1 correspondence between logical component diagrams and leaf package folders makes migrating from a modular monolith to distributed services dramatically lower-risk later.

*The healthcare clinic directory-to-logical-architecture mapping below is an original created example modeled on Figures 8-3 through 8-5.*

### Worked Example (Created): Mapping a Clinic Platform's Logical Components to Leaf Namespaces Before Picking Physical Services
- **Scenario:** A team building a clinic booking platform wants to immediately spin up 5 Kubernetes pods and 3 Postgres databases before agreeing on how scheduling, triage, and billing code should be organized.
- **Implementation:** Pause physical infrastructure choices and first draw the logical architecture + leaf directory layout so every capability has one unambiguous home.

```text
src/clinic/
├── scheduling/
│   ├── availability/        -> Logical Component: Slot Availability
│   └── appointment_booking/ -> Logical Component: Appointment Booking
├── care/
│   ├── intake_triage/       -> Logical Component: Intake Triage
│   └── prescriptions/       -> Logical Component: Prescription Issuance
└── billing/
    ├── insurance_claims/    -> Logical Component: Insurance Claims
    └── patient_invoicing/   -> Logical Component: Patient Invoicing

// Physical decision deferred cleanly: deploy as 1 modular monolith today,
// or split `billing/` into a separate service later with zero code reshuffling.
```

- **Outcome:** Developers know immediately where every new feature file belongs, and the team launches a clean single-deployable monolith in 6 weeks while keeping future physical extraction trivial.

### How to Apply
1. Sketch a logical architecture diagram showing only actors, logical components, directional interactions, and conceptual data repositories.
2. Map each logical component 1-to-1 to a leaf folder or namespace grouped under domain/subdomain parent folders.
3. Verify no single business capability (like payments) is smeared across multiple unrelated folders.
4. Only after validating logical boundaries, choose a physical architecture style and map components onto deployables and databases.
- **Where to use:** Every greenfield design, major domain expansion, or legacy codebase reorganization—regardless of whether the target is monolithic or distributed.
- **When NOT to use:** Do not treat a logical diagram as a substitute for a physical topology diagram during capacity planning or network-security reviews—you need both views at their proper stages.
- **Verification:** Can a newly hired engineer inspect your top-level directory tree and immediately identify every major business component without reading a physical AWS/Kubernetes diagram?

### Trade-Offs & Common Mistakes
- **Investing upfront in logical architecture vs. jumping directly to physical service diagrams** Jumping straight to physical boxes feels faster on day one but causes duplicated/scattered business logic and chaotic folder layouts; spending a day on logical architecture first clarifies code organization and keeps physical style choices reversible.
- [Anti-pattern] Skipping logical architecture and sketching Kubernetes pods/databases first, leaving code structure completely undefined.
- [Anti-pattern] Mixing physical icons (PostgreSQL, Kafka, React) into a logical architecture diagram before domain boundaries are settled.
- [Anti-pattern] Creating leaf directories organized solely by technical roles (`utils/`, `helpers/`, `models/`) rather than functional components.

### Links
- [builds-on] **modularity/sec-3-1-definition-and-language-modularity**: Chapter 3 introduces language-level modules and namespaces; Section 8.1 elevates those leaf namespaces into architectural logical components.
- [leads-to] **architecture-styles-foundations/sec-9-2-top-level-partitioning**: Chapter 9's domain vs. technical top-level partitioning builds directly on how logical components map into directory structures and physical styles.

- **Search terms:** logical components component-based thinking floor plan analogy directory leaf nodes namespace logical architecture vs physical architecture data repository componentes lógicos arquitetura lógica versus arquitetura física nós folha

---

## §8.2 · Identifying Core Components: Workflow & Actor/Action vs. The Entity Trap (pp. 188–196)

> **Plain idea:** Never try to nail the perfect component list on day one—start with 'best-guess' empty buckets and iterate continuously. Derive initial buckets from main happy-path steps (Workflow approach) or user/system behaviors (Actor/Action approach), and strictly avoid the Entity Trap (naming coarse dumping grounds like Order Manager or Customer Controller).

Creating a logical architecture is a **never-ending iterative feedback loop** (**Figure 8-6**, pp. 188–190): (1) identify initial core components, (2) assign user stories/requirements to them, (3) analyze roles and responsibility statements, (4) analyze architecture characteristics, and (5) refactor or add components as needed—repeating for greenfield builds and every major feature change (like adding in-store pickup to an order-entry system). Trying to design perfect components upfront—when you know the *least* about the system—is a classic mistake. Instead, treat initial core components as **empty buckets** (**Figure 8-7**, pp. 190–191): named functional placeholders waiting to be filled with requirements.

Richards and Ford contrast **two effective discovery approaches** against **one dangerous antipattern** (pp. 191–196): **1. The Workflow Approach** (pp. 191–192) walks major happy-path user/request workflows step by step and assigns candidate components (e.g., Browse catalog → `Item Browser`, Place order → `Order Placement`, Pay → `Order Payment`, Email details & Email shipped → both reuse `Customer Notification`, Pack → `Order Fulfillment`, Ship → `Order Shipment`, Track → `Order Tracking`). **2. The Actor/Action Approach** (pp. 192–194) shines in multi-actor systems—remembering that the **System itself is always an actor** for automated tasks like billing or restocking: *Customer* (search → `Item Search`, view details → `Item Details`, place order → `Order Placement`, cancel → `Order Cancel`, register → `Customer Registration`, update info → `Customer Profile`), *Order Packer* (pick box size & mark ready → `Order Fulfillment`, ship → `Order Shipment`), and ***System*** (adjust inventory → **`Inventory Management`**, order more stock from supplier → **`Supplier Ordering`**, apply payment → **`Order Payment`**). Actor/Action typically yields more candidate components than Workflow, and both work even before detailed specs exist.

**3. The Entity Trap (Antipattern)** (pp. 194–196, **Figure 8-8**) derives components directly from database nouns (`Customer Manager`, `Item Manager`, `Order Manager`). Three fatal flaws follow: (a) **ambiguous names**—suffixed with red-flag words like **`Manager`, `Supervisor`, `Controller`, `Handler`, `Engine`, or `Processor`**—that fail to explain actual responsibility (compare `Order Manager` vs. `Validate Order`); (b) **'kitchen sink' dumping grounds** where every order behavior piles into one bloated component; and (c) **overly coarse granularity** that ruins maintainability, testability, and deployability. Tellingly (p. 196): if an app truly only does simple CRUD over entities, it doesn't need custom architecture—use a CRUD generator or low-code/no-code tool instead.

### Principle: Discover Components Around Actions and Workflows—Never Around Data Nouns
- **Rule:** Seed initial empty-bucket components from core happy-path Workflows or Actor/Action pairs (including System as an actor), and reject any component named `<Noun> Manager / Handler / Processor / Engine`.
- **Rationale:** Behavior-named components stay cohesive and naturally align with business workflows, whereas noun-based `Manager` buckets attract every unrelated method touching that database table.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Presents the continuous 5-step component identification and refactoring feedback loop (Figure 8-6, pp. 188–190) and empty-bucket metaphor for best-guess initial components (Figure 8-7, pp. 190–191).
- Walks through the Workflow approach (8-step order happy path reusing Customer Notification on steps 4 & 7) and the Actor/Action approach (Customer, Order Packer, and System as an actor) (pp. 191–194).
- Warns strongly against the Entity Trap antipattern (Figure 8-8, pp. 194–196), listing red-flag suffixes (Manager, Supervisor, Controller, Handler, Engine, Processor), 'kitchen sink' bloat, and noting pure CRUD apps should use CRUD/low-code frameworks instead of custom architecture.

**What we infer:**
- Running a quick 30-minute Actor/Action whiteboard session (always adding a sticky note for `System` to catch scheduled/background jobs) immediately exposes hidden components like invoice reconciliation or stock replenishment.
- Adding a code-review convention banning `Manager` and `Handler` as top-level module names acts as a lightweight human check against Entity Trap drift.

*The SaaS subscription Actor/Action vs. Entity Trap comparison below is an original created example illustrating how behavior-based buckets replace `SubscriptionManager`.*

### Worked Example (Created): Breaking Out of the Entity Trap in a SaaS Subscription Platform
- **Scenario:** An architect initially proposed three noun-based components: `AccountManager`, `SubscriptionManager`, and `InvoiceProcessor`.
- **Implementation:** Discard the Entity Trap buckets and re-derive initial empty buckets using Actor/Action across `Customer`, `Support Agent`, and `System`.

```text
Actor: Customer
  - Select plan & start trial     -> Plan Enrollment
  - Upgrade / downgrade seat count -> Seat Provisioning
  - Cancel subscription            -> Subscription Cancellation

Actor: Support Agent
  - Issue manual refund / credit   -> Billing Adjustments

Actor: System
  - Renew billing cycle monthly    -> Recurring Billing
  - Retry failed card (dunning)    -> Payment Dunning
  - Email payment receipts         -> Customer Notification
```

- **Outcome:** Instead of one 12,000-line `SubscriptionManager`, seven crisp behavior-named buckets emerge—each owning a clear slice of business logic and testable independently.

### How to Apply
1. Pick Workflow approach for linear request-processing domains, or Actor/Action for multi-role domains (always include `System` as an actor).
2. Write 5–10 core happy-path steps or actor actions and map each to a crisp verb/capability component name.
3. Reuse an existing bucket when two steps share the exact same capability (like `Customer Notification`).
4. Scan every candidate name for Entity Trap red flags (`Manager`, `Supervisor`, `Controller`, `Handler`, `Engine`, `Processor`) and split any that match.
5. Treat this initial list explicitly as a 'best guess' ready to evolve in the next step.
- **Where to use:** Kickoff architecture sessions, greenfield domain discovery, and breaking up bloated god-services.
- **When NOT to use:** If the entire problem is strictly CRUD data entry over a few tables with no meaningful domain workflows, skip custom component architecture and use a CRUD/low-code framework (p. 196).
- **Verification:** Does every initial component name tell a newcomer exactly *what action or business function* it performs without relying on vague suffixes like `Manager` or `Handler`?

### Trade-Offs & Common Mistakes
- **Workflow approach vs. Actor/Action approach for initial discovery** Workflow produces fewer, coarser initial components quickly for sequential order/pipeline domains, while Actor/Action surfaces more fine-grained components and background `System` jobs across multi-role domains—often combining both catches gaps each misses alone.
- [Anti-pattern] The Entity Trap: creating `CustomerManager`, `OrderManager`, `ItemManager` kitchen-sink dumping grounds.
- [Anti-pattern] Analysis paralysis: trying to design the final perfect component graph upfront before gathering user stories.
- [Anti-pattern] Forgetting `System` as an actor in Actor/Action discovery, hiding scheduled billing, inventory, and batch workflows until late implementation.

### Links
- [complements] **domain-modeling/ch01**: Actor/Action and Workflow discovery complement DDD domain modeling by grounding component names in business behavior rather than database table nouns.
- [related] **philosophy-design/ch04**: Avoiding kitchen-sink `OrderManager` dumping grounds aligns with Ousterhout's warning against unfocused modules that lump unrelated responsibilities together.

- **Search terms:** workflow approach actor action approach entity trap empty buckets manager supervisor controller handler engine processor kitchen sink CRUD low code iterative feedback loop fluxo de trabalho ator ação armadilha da entidade baldes vazios

---

## §8.3 · Filling Buckets with Stories, Cohesion Audits, Characteristic Splits & Continuous Restructuring (pp. 196–203)

> **Plain idea:** Once initial buckets exist, fill them with user stories—spawning a new component whenever a requirement would otherwise be duplicated across multiple buckets (like email notifications). Then write a plain-English roles & responsibilities statement for each component: conjunctive words ('and', 'also', 'in addition', 'as well as', excessive commas) betray low cohesion and tell you where to split, followed by splitting for differing architecture characteristics and refactoring continuously with developers.

**Assigning User Stories to Components** (pp. 196–199, **Figures 8-9 & 8-10**) fills the empty buckets with concrete work. In the order-entry example, *'validate my order'* maps to `Order Placement` and *'recommend box size'* maps to `Order Fulfillment`. But *'email me whenever order status changes'* touches `Order Placement`, `Order Fulfillment`, AND `Order Shipment`. Because source code must live in one namespace—and duplicating email logic across three directories is bad design—the architect spawns a brand-new `Customer Notification` component (**Figure 8-10**, p. 199) called by all three order stages.

**Analyzing Roles and Responsibilities** (pp. 199–202) guards **cohesion** (how tightly a component's operations interrelate). Even when operations are all domain-related, a bucket quietly bloats. In the book's example, `Order Placement` initially accumulates **eight responsibilities**: (1) validate the order to ensure all fields are entered and correct, (2) display the shopping cart with item descriptions, quantities, and prices, (3) determine the correct shipping address, (4) collect payment information, (5) **generate a unique order ID**, (6) apply payment for the order, (7) adjust inventory counts for ordered items, and (8) email the customer an order summary (pp. 199–200). Writing out its plain-text responsibility statement exposes the smell immediately: *'validates the order **and** displays cart... **also** determines shipping address, **as well as** collects payment... **In addition**, **also** applies payment, adjusts inventory, **and** sends email.'* Richards and Ford provide a practical linguistic heuristic (p. 200): **watch for conjunctive phrases (`and`, `also`, `in addition`, `as well as`) and excessive commas**. Moving payment execution, inventory adjustment, and email sending out yields four cohesive directories: **`Order Placement`** (retaining the first five responsibilities, including generating a unique order ID), **`Payment Processing`** (applies payment), **`Inventory Management`** (adjusts inventory counts), and **`Customer Notification`** (emails order summary) (p. 201).

**Analyzing Architecture Characteristics & Restructuring** (pp. 202–203) adds the architectural lens: even a functionally cohesive component may require splitting when different slices demand different **scalability, elasticity, reliability, availability, fault tolerance, or agility** (e.g., two user-input flows where one serves hundreds of concurrent users and the other only a handful)—which is why architects identify driving '-ilities' *before* finalizing logical architecture. Finally, because edge cases and nuanced domain truths always emerge during implementation, **restructuring components** collaboratively with developers is an ongoing lifecycle norm for both greenfield and actively maintained systems.

### Principle: Test Cohesion with Plain-Text Responsibility Statements & Split by Conflicting '-ilities'
- **Rule:** Write a 1–2 sentence responsibility statement for every component—if it requires conjunctive chains ('and', 'also', 'in addition', 'as well as') or bundles conflicting operational '-ilities', split it into smaller cohesive components.
- **Rationale:** Natural-language responsibility statements expose hidden responsibility bloat far faster than reading thousands of lines of code, and characteristic-driven splits prevent a single hotspot from dictating the entire module's cost.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Illustrates filling empty buckets with user stories (Figure 8-9, p. 197) and spawning a new `Customer Notification` component when an email story spans Order Placement, Fulfillment, and Shipment (Figure 8-10, pp. 198–199).
- Introduces the conjunctive-phrase heuristic ('and', 'also', 'in addition', 'as well as', excessive commas) on component responsibility statements to refactor overloaded `Order Placement` into 4 cohesive components (pp. 199–202).
- Explains how scalability, elasticity, reliability, availability, fault tolerance, and agility trigger further component splits—and emphasizes continuous developer-collaborative restructuring throughout the system lifecycle (pp. 202–203).

**What we infer:**
- Adding a `README.md` with a two-line Responsibility Statement inside each leaf component folder keeps the conjunctive-phrase cohesion check visible right next to the source code during every PR.
- When a component grows beyond ~15–20 source files or its README gains a second 'also responsible for...' bullet, schedule a lightweight refactoring sprint before coupling hardens.

*The `Checkout` component responsibility audit below is an original created example applying the p. 200 conjunctive-phrase split technique.*

### Worked Example (Created): Auditing an Overloaded `Checkout` Component Using the Conjunctive-Phrase Heuristic
- **Scenario:** During a quarterly architecture review, the `checkout/` folder has grown to 64 files and breaks whenever tax laws or fraud rules change.
- **Implementation:** Write out its honest responsibility statement, highlight every conjunctive chain, and split distinct capabilities + differing scalability needs into separate leaf components.

```text
BEFORE (Conjunctive-Phrase Smell):
  'Checkout validates cart items AND computes regional sales tax, ALSO scores
   credit-card fraud risk, AS WELL AS authorizes payment, IN ADDITION TO
   generating PDF receipts and emailing customers.'

AFTER (Cohesive Leaf Components):
  - cart_validation/   : Validates items, stock availability, and totals.
  - tax_calculation/   : Computes jurisdiction-specific taxes (high change rate).
  - fraud_scoring/     : Evaluates transaction risk scores (strict latency SLA).
  - payment_capture/   : Authorizes and settles payment with PSP.
  - receipt_delivery/  : Renders PDF receipts and triggers customer email.
```

- **Outcome:** Tax-rule updates no longer touch fraud or payment code, `fraud_scoring/` scales independently under holiday spikes, and test suites per component run in <5 seconds.

### How to Apply
1. Assign each backlog user story to an existing component bucket; if a story spans 3+ components, extract a shared dedicated component rather than duplicating code.
2. Write a plain-language responsibility statement for every component and highlight `and`, `also`, `in addition`, `as well as`, and comma chains.
3. Extract cleanly separable sub-responsibilities into their own leaf directories.
4. Overlay your Top-3 architecture characteristics to check whether any component mixes conflicting scale, availability, or change-rate demands.
5. Revisit and restructure component boundaries collaboratively with developers after major releases.
- **Where to use:** Backlog refinement, sprint-0 architecture modeling, and refactoring growing monolith packages before they turn into unmaintainable god modules.
- **When NOT to use:** Do not over-split a genuinely cohesive component into single-method micro-folders when its operations always change together and share identical '-ilities'.
- **Verification:** Can every component's responsibility statement be read aloud in one concise sentence without chaining 'also', 'in addition', or 'as well as'?

### Trade-Offs & Common Mistakes
- **Fewer larger components vs. more fine-grained cohesive components** Smaller cohesive components improve testability, agility, scalability, and fault isolation, but increase inter-component communication paths and indirection—requiring active coupling management (Section 8.4).
- [Anti-pattern] Duplicating cross-cutting story code (like email notifications) across 3 components instead of creating a focused component.
- [Anti-pattern] Ignoring conjunctive bloat because 'everything in Order Placement is technically about orders'.
- [Anti-pattern] Treating the initial logical component diagram as frozen stone instead of restructuring as developers uncover edge cases.

### Links
- [prerequisite] **identifying-architecture-characteristics/sec-5-3-vasa-and-worksheet**: Section 8.3.4 explicitly relies on having already prioritized driving '-ilities' (Chapter 5's Top-3 worksheet) before finalizing logical component splits.
- [exemplified-in] **component-based-thinking/sec-8-5-case-study-going-going-gone**: Section 8.5 applies Section 8.3.4 directly to split Going, Going, Gone's `Bid Capture` into `Bid Capture` and `Auctioneer Capture` based on differing scalability vs. reliability needs.

- **Search terms:** assign user stories fill buckets roles and responsibilities cohesion conjunctive phrases and also in addition as well as restructuring components architecture characteristics split histórias de usuário papéis e responsabilidades frases conjuntivas reestruturação

---

## §8.4 · Component Coupling (Static CA/CE, Temporal) & The Law of Demeter (pp. 203–209)

> **Plain idea:** Components are coupled both when they communicate directly and when changing one breaks the other silently. Track static coupling via Afferent (CA, incoming fan-in) and Efferent (CE, outgoing fan-out), watch out for tool-invisible Temporal Coupling (required execution order), and apply the Law of Demeter (Principle of Least Knowledge) to limit what each component knows—remembering it redistributes coupling rather than always shrinking total coupling.

Section 8.4 defines **component coupling** broadly (**Figure 8-11**, p. 203): components are coupled whenever they communicate directly (e.g., `Order Shipment` → `Customer Notification`) **OR** whenever a change in one impacts another even without direct communication (`Order Placement` and `Order Shipment` sharing an implicit contract or order state). Tighter coupling makes systems harder to maintain and test.

Under **Static Coupling** (pp. 203–205), synchronous dependencies split into two directional counts: **Afferent Coupling (`CA`, incoming / fan-in)** counts how many external components depend *into* a target (**Figure 8-12**, p. 204: `Order Placement` and `Order Shipment` calling `Customer Notification` gives `CA = 2`); **Efferent Coupling (`CE`, outgoing / fan-out)** counts how many external components a target depends *out* to (**Figure 8-13**, p. 205: `Order Placement` calling `Order Fulfillment` gives `CE = 1`). Alongside static links lies **Temporal Coupling** (p. 205)—non-static ordering or transactional dependencies (e.g., `Order Placement` must execute *before* `Order Shipment`). Temporal coupling is notoriously **hard to detect with static analysis tools** and usually surfaces only via design documentation or production error conditions.

To achieve looser coupling, Section 8.4.3 introduces the **Law of Demeter**—also called the **Principle of Least Knowledge** (pp. 205–209), named after the Greek goddess Demeter who grew grain for the world without knowing how humans used it. Stated architecturally: *a component or service should have limited knowledge of other components or services.* In **Figure 8-14** (p. 207), `Order Placement` knows too much: besides decrementing inventory and emailing the customer, it knows that *low stock* requires calling `Supplier Ordering` and `Item Pricing` (`CE = 4`). Moving the `Low stock?` decision and its two downstream calls into `Inventory Management` (**Figure 8-15**, p. 209) cuts `Order Placement` down to `CE = 2` (*'less knowledge, hence less coupling'*). Richards and Ford highlight a vital nuance (p. 209): `Inventory Management`'s coupling *increased* correspondingly—**applying the Law of Demeter does not necessarily reduce total coupling across the system; rather, it redistributes coupling to where the knowledge naturally belongs.**

### Principle: Apply the Law of Demeter to Push Domain Knowledge Where It Belongs
- **Rule:** Minimize each component's efferent knowledge of downstream workflows by delegating secondary reactions (like low-stock restocking and repricing) to the component that already owns that state, while explicitly documenting tool-invisible temporal coupling.
- **Rationale:** Although total edges may stay constant, redistributing coupling away from high-change orchestrators into cohesive domain owners shrinks blast radius and makes business changes localized.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Shows two forms of coupling (direct communication vs. non-communicating shared change impact; Figure 8-11, p. 203), defines Afferent Coupling CA (Figure 8-12, p. 204) and Efferent Coupling CE (Figure 8-13, p. 205), and explains Temporal Coupling as hard to detect with tools (p. 205).
- Introduces the Law of Demeter (Principle of Least Knowledge) via the Greek goddess Demeter analogy and contrasts Order Placement before (Figure 8-14, p. 207) and after moving Low stock? logic into Inventory Management (Figure 8-15, p. 209).
- Explicitly points out that the Law of Demeter does not necessarily reduce total coupling across the whole system—rather, it redistributes coupling across different parts of the system (p. 209).

**What we infer:**
- Beware 'pass-through wrapper' indirection (noted on p. 208): inserting a middleman component between `Order Placement` and `Inventory Management` does NOT lower `Order Placement`'s CE—only relocating actual business knowledge does.
- Temporal coupling can be made safer at runtime by encoding explicit state-machine preconditions (e.g., `OrderShipment` rejects any order not in state `PLACED`) so out-of-order calls fail loudly instead of corrupting state.

*The user-signup Law of Demeter refactoring below is an original created example demonstrating coupling redistribution and explicit temporal-order guarding.*

### Worked Example (Created): Redistributing Knowledge Coupling in User Onboarding via Law of Demeter
- **Scenario:** `UserRegistration` directly creates the account, activates a billing trial, updates CRM lead scoring, and triggers a sales Slack alert if the company has >100 employees (`CE = 4`).
- **Implementation:** Apply Law of Demeter: let `UserRegistration` call `AccountProfile` and `BillingTrial`, and move CRM lead-scoring + enterprise sales alert knowledge into `LeadQualification`.

```text
// BEFORE: UserRegistration CE = 4 (knows enterprise threshold & Slack sales workflow)
UserRegistration -> [AccountProfile, BillingTrial, CrmSync, SalesSlackAlert]

// AFTER: UserRegistration CE = 2 (less knowledge, cleaner ownership)
UserRegistration -> AccountProfile (must run first: temporal guard via userId)
UserRegistration -> BillingTrial
AccountProfile   -> LeadQualification -> [CrmSync, SalesSlackAlert]
// Total system edges stayed ~4, but sales-rule changes no longer break signup!
```

- **Outcome:** Registration becomes simpler and insulated from CRM/sales rule churn, while sales logic sits cleanly inside the lead-qualification owner.

### How to Apply
1. Audit high fan-out components (`CE >= 4`) to inspect every downstream call they make.
2. For each outgoing dependency, ask: 'Does this component truly need to *know* this rule, or does a neighbor already own the state triggering it?'
3. Relocate secondary conditional reactions (like `Low stock?` → pricing/reordering) into the state-owning component.
4. Check that you are relocating real knowledge—not merely adding a pass-through facade that leaves `CE` unchanged.
5. Document temporal ordering constraints in sequence diagrams and enforce them via explicit state preconditions.
- **Where to use:** Refactoring overly chatty orchestrator components, reviewing pull requests with growing import lists, and documenting multi-step workflows.
- **When NOT to use:** Avoid chasing artificially low CE by hiding every call behind generic event buses when an explicit orchestrated workflow is genuinely clearer to trace.
- **Verification:** When a downstream business policy changes (like the low-stock reorder threshold), do you edit only the owning component (`Inventory Management`) rather than the upstream entry component (`Order Placement`)?

### Trade-Offs & Common Mistakes
- **Centralizing workflow knowledge in one orchestrator vs. distributing knowledge via Law of Demeter** Centralized orchestration makes the end-to-end flow readable in one file at the cost of high efferent coupling and change hotspots; Law of Demeter lowers orchestrator coupling and localizes domain rules, trading away single-place visibility into multi-hop flows.
- [Anti-pattern] Assuming Law of Demeter magically reduces total coupling everywhere instead of recognizing it redistributes coupling.
- [Anti-pattern] Inserting a thin pass-through component to 'decouple' two modules without moving any actual knowledge (CE stays identical).
- [Anti-pattern] Leaving temporal coupling completely undocumented until out-of-order invocations fail silently in production.

### Links
- [applies] **modularity/sec-3-2-cohesion-coupling-connascence**: Chapter 3 introduced CA, CE, and Connascence of Execution (order); Section 8.4 applies them directly to logical components as static and temporal coupling.
- [related] **pragmatic-programmer/ch05**: The Pragmatic Programmer applies the same Law of Demeter ('shy code') at the object/method level, while Richards & Ford elevate it to logical architectural components.

- **Search terms:** component coupling afferent coupling CA fan-in efferent coupling CE fan-out temporal coupling law of demeter principle of least knowledge redistributes coupling order placement inventory management acoplamento aferente eferente acoplamento temporal lei de deméter

---

## §8.5 · Case Study: Going, Going, Gone (GGG) — Splitting Components by Architecture Characteristics (pp. 209–215)

> **Plain idea:** Applying Actor/Action to the Going, Going, Gone live-auction platform across Bidder, Auctioneer, and System produces 6 initial components—with one shared Bid Capture. Overlaying architecture characteristics exposes a critical conflict: thousands of Bidders need high scalability/elasticity, whereas the single Auctioneer needs ultra-high reliability and availability (dropping an auctioneer halts the whole auction)—prompting a split into Bid Capture + Auctioneer Capture unified by Bid Tracker.

Section 8.5 walks through the **Going, Going, Gone (GGG)** live-auction case study end-to-end using the **Actor/Action** approach (a strong general-purpose default when no special constraints exist, pp. 209–211). Three primary actors emerge: **Bidder** (view live video stream, view live bid stream, place a bid), **Auctioneer** (enter live bids into system, receive online bids, mark items as sold), and **System** (start auction, make payment, track bidder activity). Mapping these actions yields **6 initial components** (**Figure 8-16**, pp. 211–212): `Video Streamer` and `Bid Streamer` (read-only live feeds), `Bid Capture` (captures bids from *both* bidders and auctioneer), `Bid Tracker` (system of record for bids), `Auction Session` (starts auction, triggers payment/resolution & next-item notification), and `Payment` (third-party credit-card processor).

Next comes the critical **Architecture Characteristics iteration** (pp. 212–215): functionally, capturing bids from bidders and the auctioneer inside one `Bid Capture` component makes total sense. Architecturally, it fails: **thousands of bidders** demand massive **scalability and elasticity**, whereas the **single auctioneer** demands extreme **reliability (no dropped connections) and availability**—losing one bidder hurts slightly, but losing the auctioneer is catastrophic for the entire live auction.

To satisfy both operational profiles cleanly, the architect splits `Bid Capture` into **`Bid Capture`** (bidders' high-elasticity ingress) and **`Auctioneer Capture`** (dedicated high-reliability channel for the auctioneer), routing both to `Bid Streamer` and unifying the two distinct bid streams inside `Bid Tracker` (**Figure 8-17**, pp. 214–215). Richards and Ford close Chapter 8 with an enduring architectural reminder (p. 215): Figure 8-17 is still just a starting point (missing account registration, payment admin, etc.), and there is **no 'one true design'**—evaluate trade-offs objectively and choose the **'least worst' set of trade-offs**.

### Principle: Split Functionally Similar Components When Actors Demand Divergent '-ilities'
- **Rule:** Even when two actors perform the 'same' functional action (submitting a bid), separate them into distinct logical components whenever their scalability, elasticity, reliability, or failure-blast-radius profiles diverge sharply.
- **Rationale:** Unifying high-volume burst traffic with a single mission-critical operator channel lets a traffic spike starve or crash the mission-critical control plane.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Applies Actor/Action to Going, Going, Gone (Bidder, Auctioneer, System) to create 6 initial components: Video Streamer, Bid Streamer, Bid Capture, Bid Tracker, Auction Session, and Payment (pp. 209–212, Figure 8-16).
- Splits Bid Capture into Bid Capture (scalability/elasticity for thousands of bidders) and Auctioneer Capture (reliability/availability for the single auctioneer, whose disconnection would be disastrous), with Bid Tracker unifying both streams (pp. 212–215, Figure 8-17).
- Concludes that Figure 8-17 is an iterative starting point (not final) and advises architects not to obsess over 'one true design'—instead choose the 'least worst' set of trade-offs (p. 215).

**What we infer:**
- This exact Bidder-vs-Auctioneer split pattern recurs across domains: e.g., separating Public Viewer chat ingestion from Host Broadcast Control in live-streaming apps, or separating Student exam submission from Proctor Control in online testing.
- Separating `Auctioneer Capture` logically paves the way for deploying it later on dedicated priority infrastructure (or its own architecture quantum) so bidder floods can never queue-starve the auctioneer.

*The livestream town-hall ingestion split below is an original created example applying GGG's Actor-Characteristic component split pattern.*

### Worked Example (Created): Splitting Shared `MessageIngress` in a Live Webinar Platform (Audience vs. Host)
- **Scenario:** A webinar app uses one `EventIngress` component for both 50,000 attendees sending emoji/Q&A bursts and the keynote speaker advancing slides and polls.
- **Implementation:** Mirror GGG's `Bid Capture` → `Bid Capture` + `Auctioneer Capture` split: isolate high-elasticity audience ingress from ultra-reliable presenter control, unified downstream in `SessionTimeline`.

```text
Initial (Functional Only):
  Attendee (50k burst) --+--> [ EventIngress ] --> SessionTimeline
  Host (1 critical)    --+

Revised (Architecture Characteristics Overlay):
  Attendee (Scalability/Elasticity)  --> [ AudienceReactionCapture ] --+--> SessionTimeline
  Host (Reliability/Availability)    --> [ PresenterControlCapture ] --+--> LiveBroadcaster
  // Rate-limiting or shedding AudienceReactionCapture never drops a Host slide advance!
```

- **Outcome:** Even when 20,000 attendees flood Q&A simultaneously, the presenter's slide transitions and polls remain sub-50 ms with 99.99% reliability.

### How to Apply
1. Run Actor/Action discovery (including `System`) to produce the initial functional component graph.
2. Identify any component receiving input from multiple distinct actor roles (like Bidders + Auctioneer).
3. Compare each actor's volume, burstiness, and failure severity (scalability/elasticity vs. reliability/availability).
4. Split the shared component wherever actor '-ilities' clash, and designate a clean unifying component downstream (like `Bid Tracker`).
5. Document the trade-offs chosen and mark open discovery questions (auth, admin, edge cases) for the next iteration.
- **Where to use:** Live-event platforms, marketplaces (buyers vs. sellers/operators), financial exchanges, and any multi-actor system where one actor's downtime halts the entire workflow.
- **When NOT to use:** Do not split shared ingress components when both actors have modest volume and identical failure tolerance—extra components add synchronization complexity in the unifying tracker.
- **Verification:** If your highest-volume actor floods the system with a 10× spike, is your mission-critical operator actor isolated in a separate component path?

### Trade-Offs & Common Mistakes
- **Single shared `Bid Capture` vs. split `Bid Capture` + `Auctioneer Capture` unified by `Bid Tracker`** A single capture component avoids duplicate bid-validation logic and stream reconciliation, but risks letting bidder surges crash or disconnect the auctioneer; splitting protects auctioneer reliability/availability at the cost of extra unification logic inside `Bid Tracker`.
- [Anti-pattern] Designing components strictly from functional similarity ('both submit bids!') while ignoring opposite operational '-ilities'.
- [Anti-pattern] Obsessing over finding the 'one true design' instead of iterating toward the 'least worst' trade-off set.
- [Anti-pattern] Forgetting to update downstream collaboration links (`Bid Streamer`, `Bid Tracker`) after splitting a component.

### Links
- [complements] **scope-of-architecture-characteristics/sec-7-3-kata-go-green**: Chapter 7's Go Green kata splits physical quanta by conflicting '-ilities'; Section 8.5 applies the same principle one level down to logical components inside Going, Going, Gone.
- [reinforces] **architectural-thinking/sec-2-3-tradeoffs-and-two-laws**: The closing advice to pick the 'least worst' set of trade-offs rather than chasing one true design directly reinforces the book's foundational trade-off philosophy.

- **Search terms:** going going gone GGG case study live auction bidder auctioneer system video streamer bid streamer bid capture auctioneer capture bid tracker auction session payment least worst trade-offs estudo de caso leilão

---

## All 17 Inspected Figures (Original Redraws)

### Figure 8-1 (p. 183, PDF 183) — House Floor Plan: Rooms as Building-Block Components
- **What it shows:** A residential floor plan divided into functionally distinct rooms (Bath, Living room/kitchen, Bedroom 1, Bedroom 2, Entryway, Closets), serving as an analogy for logical software components.
- **How to read:** View each labeled room as an encapsulated responsibility with clear walls and doorways—together composing the usable house.
- **Key insight:** Software architects reason at the 'room' (logical component) level rather than inspecting individual bricks (classes).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-1.svg

```text
  +------------+-----------------------+
  |   Bath     |  Living room/kitchen  |
  +------------+--------+--------------+
  | Bedroom 1  | Entry  |   Closet     |
  |   [Closet] |  way   |  Bedroom 2   |
  +------------+--------+--------------+
```

### Figure 8-2 (p. 184, PDF 184) — Major System Functions as Logical Components
- **What it shows:** An order-entry system laid out under a User interface header into 10 functional building blocks: Order placement, Order validation, Order fulfillment, Customer tracking, Order history, Inventory management, Order shipment, Notification, Returns and credits, and Payment processing.
- **How to read:** Each inner rectangle represents a distinct business capability containing the source code implementing that single function.
- **Key insight:** Components partition a system by *what business function it performs*, giving stakeholders and engineers a shared functional map.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-2.svg

```text
  +------------------- User interface --------------------+
  | [Order place] [Validate] [Fulfillment ] [Tracking]    |
  | [Order history         ] [Inventory   ] [Shipment]    |
  |                          [Notify][Returns][Payment]   |
  +-------------------------------------------------------+
```

### Figure 8-3 (p. 185, PDF 185) — Directory Leaf Nodes Represent Logical Components
- **What it shows:** A folder hierarchy rooted at `order_entry/` branching into `ordering/` (`returns`, `placement`, `payment`, `validation`, `order_history`) and `processing/` (`fulfillment`, `shipment`), mapping leaf folders directly to logical components (`payment` → Payment processing; `fulfillment` → Order fulfillment).
- **How to read:** Read left-to-right: upper folders denote domains/subdomains; leaf folders holding source files are the concrete manifestation of logical components.
- **Key insight:** You can inspect any codebase's directory or namespace tree to reverse-engineer its real logical architecture.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-3.svg

```text
  order_entry/
   ├── ordering/
   │    ├── payment/      ---> [ Payment processing ]
   │    └── placement/, validation/, returns/, order_history/
   └── processing/
        ├── fulfillment/  ---> [ Order fulfillment ]
        └── shipment/
```

### Figure 8-4 (p. 186, PDF 186) — Diagram of a Logical Architecture
- **What it shows:** An actor interacting with Components A through E and three conceptual Data repositories—showing functional interactions without any physical UI, service, or database technology symbols.
- **How to read:** Follow directional arrows from the Actor through components into conceptual Data repositories to trace functional responsibilities and data handoffs.
- **Key insight:** Logical architecture stays technology- and deployment-agnostic, focusing purely on *what* capabilities exist and how they collaborate.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-4.svg

```text
            [Actor]
           /       \
     [Comp A]      [Comp C] ---> [Data repo]
        |             |
     [Comp B]      [Comp D] ---> [Comp E]
        |          /                |
     [Data repo] <-                 v
                                [Data repo]
```

### Figure 8-5 (p. 187, PDF 187) — Diagram of a Physical Architecture
- **What it shows:** Concrete physical deployment artifacts: a UI client calling Services wired to a relational Database, plus an asynchronous message queue feeding a downstream Service and its own Database.
- **How to read:** Compare directly against Figure 8-4: notice physical diagrams show *how* artifacts deploy and connect, not where domain capabilities live inside code.
- **Key insight:** Skipping logical architecture to draw Figure 8-5 first leaves teams with scattered business capabilities and no code-structure guidance.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-5.svg

```text
                [ UI Client ]
                  /       \
    [Svc] <-- [Svc]       [Svc] --> (Queue) --> [Svc]
      \         |          /                      |
       +-----> (DB) <-----+                      (DB)
```

### Figure 8-6 (p. 189, PDF 189) — Component Identification and Refactoring Feedback Loop
- **What it shows:** A 5-step process diagram starting with 'Identify initial core components' feeding into an endless 4-step loop: Assign user stories → Analyze roles & responsibility statements → Analyze architecture characteristics → Refactor or add components → back to Assign user stories.
- **How to read:** Enter from the left with best-guess components, then cycle clockwise continuously as new stories, edge cases, and '-ilities' emerge.
- **Key insight:** Logical architecture is never 'one-and-done'—continuous iterative refinement beats upfront perfectionism.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-6.svg

```text
                         +--> [Analyze roles & responsibilities] --+
                         |                                         v
  [Identify core] --> [Assign stories]                       [Analyze '-ilities']
                         ^                                         |
                         +--- [Refactor / add components] <--------+
```

### Figure 8-7 (p. 191, PDF 191) — Initial Core Components as Empty Buckets
- **What it shows:** Three empty buckets labeled Order Placement, Order Fulfillment, and Order Shipment, symbolizing candidate components before requirements are assigned.
- **How to read:** Treat each bucket's label as a provisional functional hypothesis—empty until user stories begin filling it in Figure 8-9.
- **Key insight:** Starting with lightweight best-guess empty buckets breaks upfront analysis paralysis.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-7.svg

```text
   \_____/        \_____/        \_____/
  |       |      |       |      |       |
  | Order |      | Order |      | Order |
  | Place |      |Fulfill|      | Ship  |
```

### Figure 8-8 (p. 196, PDF 196) — The Entity Trap Antipattern: Overloaded 'Manager' Components
- **What it shows:** Three noun-based components—Customer Manager, Item Manager, and Order Manager—each dumping a growing list of unrelated operations below it (Register/Create profile/Upload avatar/Sign in/...; Add item/Update/Upload image/...; Place/Return/Fulfill/Ship order/...).
- **How to read:** Notice the ellipsis (`...`) at the bottom of every column: noun-based `Manager` buckets attract infinite unrelated methods over time.
- **Key insight:** Suffixes like Manager, Supervisor, Controller, Handler, Engine, and Processor are immediate warning signs of the Entity Trap antipattern.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-8.svg

```text
  [Customer Manager]   [Item Manager]     [Order Manager]
          |                  |                  |
   Register, Profile    Add, Update       Place, Return,
   Avatar, Sign in...   Image, Avatar...  Fulfill, Ship...
```

### Figure 8-9 (p. 197, PDF 197) — Filling Empty Component Buckets with User Stories or Requirements
- **What it shows:** The three buckets from Figure 8-7 (Order Placement, Order Fulfillment, Order Shipment) now filling up with user story documents entering from above.
- **How to read:** Compare with Figure 8-7: concrete user stories turn abstract placeholder names into auditable sets of responsibilities.
- **Key insight:** Requirements don't need to be complete upfront—each new story iteratively tests and sharpens your component boundaries.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-9.svg

```text
             User stories / requirements
                         v
   [docs]          [docs]          [docs]
  \_____/         \_____/         \_____/
  Order Place     Order Fulfill   Order Ship
```

### Figure 8-10 (p. 199, PDF 199) — Component Evolution Based on a Cross-Cutting User Story
- **What it shows:** Order Placement calling Inventory Management and chaining down through Order Fulfillment and Order Shipment, with all three stages now pointing right into a newly added Customer Notification component.
- **How to read:** Notice the callout pointing to Customer Notification: a single email-status story that spanned three existing components justified creating a fourth shared component.
- **Key insight:** Extract a new logical component whenever assigning a story to existing buckets would force duplicating source code across multiple namespaces.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-10.svg

```text
  [Inventory] <-- [Order Placement] ----+
                         |              v
                  [Order Fulfillment] -> [Customer Notification] (NEW)
                         |              ^
                  [Order Shipment] -----+
```

### Figure 8-11 (p. 203, PDF 203) — Components Can Be Coupled Even Without Direct Communication
- **What it shows:** Two dashed panels: top shows Order Shipment communicating directly with Customer Notification; bottom shows Order Placement and Order Shipment both marked with change triangles (Δ)—coupled via shared change impact despite zero direct calls.
- **How to read:** Compare top vs. bottom: direct arrows are only half the coupling picture—implicit shared assumptions or data formats also bind components together.
- **Key insight:** Coupling is defined by *change propagation*, not solely by visible import arrows.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-11.svg

```text
  (1) Direct comm:     [Order Shipment] ---> [Customer Notification]
  (2) Change impact:   [Order Placement Δ]   [Order Shipment Δ]
```

### Figure 8-12 (p. 204, PDF 204) — Afferent Coupling (CA): Incoming Dependencies into Customer Notification
- **What it shows:** Order Placement and Order Shipment both sending arrows INTO Customer Notification, giving Customer Notification an afferent coupling (fan-in) of CA = 2.
- **How to read:** Count the arrowheads arriving *into* the target box (`Customer Notification`): 2 incoming callers = `CA = 2`.
- **Key insight:** High afferent coupling (`CA`) means breaking changes to that component's contract ripple outward to many callers.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-12.svg

```text
  [Order Placement] --+
                      +--> [Customer Notification]  (CA = 2, fan-in)
  [Order Shipment]  --+
```

### Figure 8-13 (p. 205, PDF 205) — Efferent Coupling (CE): Outgoing Dependency from Order Placement
- **What it shows:** Order Placement sending one outgoing dependency arrow FROM itself to Order Fulfillment, giving Order Placement an efferent coupling (fan-out) of CE = 1.
- **How to read:** Count the arrows leaving *from* the source box (`Order Placement`): 1 outgoing dependency = `CE = 1`.
- **Key insight:** High efferent coupling (`CE`) makes a component fragile because changes in any downstream neighbor can break it.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-13.svg

```text
  [Order Placement] ---> [Order Fulfillment]   (CE = 1, fan-out)
```

### Figure 8-14 (p. 207, PDF 207) — Before Law of Demeter: High Coupling from Excessive Knowledge
- **What it shows:** Order Placement receiving 'Place an order' and calling four downstream components: Inventory Management (Decrement inventory), Email Notification (Notify customer), plus branching on 'Low stock?' to call Item Pricing (Increase unit price) and Supplier Ordering (Order more stock).
- **How to read:** Count all four outgoing arrows leaving Order Placement (`CE = 4`): even though it doesn't execute repricing or restocking itself, *knowing* they must happen tightly couples it.
- **Key insight:** More knowledge equals tighter coupling—orchestrating downstream inventory policies inside Order Placement bloats its blast radius.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-14.svg

```text
  Place order -> [Order Placement] --Decrement--> [Inventory Mgmt]
                   |   |     \
                   |   |      +--Low stock?--> [Supplier Ordering]
                   |   +---------Low stock?--> [Item Pricing]
                   +-------------Notify------> [Email Notification]
```

### Figure 8-15 (p. 209, PDF 209) — After Law of Demeter: Less Knowledge Redistributes Coupling
- **What it shows:** Order Placement now calls only Inventory Management and Email Notification ('Less knowledge, hence less coupling', CE = 2), while Inventory Management owns the 'Low stock?' branch calling Item Pricing and Supplier Ordering.
- **How to read:** Compare with Figure 8-14: the two low-stock arrows moved horizontally from Order Placement over to Inventory Management.
- **Key insight:** The Law of Demeter does not necessarily eliminate coupling globally—it redistributes coupling to the component that naturally owns that domain knowledge.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-15.svg

```text
  Place order -> [Order Placement] --Decrement--> [Inventory Mgmt]
                        |                           |  (Low stock?)
                    Notify                          +--> [Item Pricing]
                        v                           +--> [Supplier Ordering]
                [Email Notification]
```

### Figure 8-16 (p. 211, PDF 211) — Going, Going, Gone (GGG): Initial Components via Actor/Action
- **What it shows:** Three actors (Bidder, Auctioneer, System) mapped through 9 actions to 6 initial components: Video Streamer, Bid Streamer, Bid Capture (shared by Bidder and Auctioneer), Auction Session, Payment, and Bid Tracker.
- **How to read:** Read left-to-right from Actors → Actions → Components, noticing dashed collaboration lines where Bid Capture feeds both Bid Streamer and Bid Tracker.
- **Key insight:** Actor/Action quickly produces a clean functional first draft, exposing where two very different actors collide on one shared component (`Bid Capture`).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-16.svg

```text
  Bidder     --> [Video Streamer], [Bid Streamer], [Bid Capture]
  Auctioneer --> [Bid Capture], [Auction Session]
  System     --> [Auction Session], [Payment], [Bid Tracker]
```

### Figure 8-17 (p. 215, PDF 215) — Going, Going, Gone (GGG): Revised Components After Characteristic Analysis
- **What it shows:** The revised 7-component GGG architecture where Bid Capture is split into Bid Capture (bidders' high scalability/elasticity) and Auctioneer Capture (auctioneer's critical reliability/availability), with both feeding Bid Streamer and unified by Bid Tracker.
- **How to read:** Compare with Figure 8-16: Auctioneer's 'Enter live bids' now routes to dedicated Auctioneer Capture, keeping bidder floods isolated from the auctioneer's connection.
- **Key insight:** Architecture characteristics reshape functional designs—and there is no 'one true design', only the 'least worst' set of trade-offs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-17.svg

```text
  Bidder     --> [Bid Capture]        --+--> [Bid Streamer]
  Auctioneer --> [Auctioneer Capture] --+--> [Bid Tracker] (unifies both)
```
