# FSA2 Chapter 3: Modularity

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 72–97 (PDF 72–97)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch03-modularity
- **Verification:** 9.5/10 (2027-01-01) · Ledger 17/26 extracted

> **Plain-language summary:** Software systems naturally drift toward entropy unless architects continuously invest energy in modularity—a logical grouping of related code distinct from physical deployment or component granularity ('embrace modularity, but beware of granularity'). Three language-agnostic measurement pillars turn modularity from vague praise into engineering science: Cohesion (Constantine & Yourdon's 7-level scale plus LCOM/LCOM96b), Coupling & Derived Metrics (Afferent/Efferent coupling Ca/Ce, Robert C. Martin's Abstractness A, Instability I, and Distance from the Main Sequence D = |A + I − 1| exposing the Zones of Pain and Uselessness), and Meilir Page-Jones's Connascence (9 static/dynamic forms governed by Strength, Locality, and Degree).

## §3.1 · Modularity vs. Granularity, Software Entropy & Historical Evolution of Modules (pp. 72–77)

> **Plain idea:** Modularity is how you logically group related code to resist structural entropy; granularity is how big or small you slice those pieces. Splitting systems too finely (bad granularity) creates Distributed Big Balls of Mud—so embrace logical modularity while watching granularity and coupling closely.

Opening with Glenford J. Myers's 1978 observation ('95% of words written about software architecture extol the benefits of modularity and little or nothing is said about how to achieve it'), Richards and Ford frame modularity through physics: complex software naturally drifts toward **entropy (disorder)** unless architects continually expend energy preserving structure. Crucially, modularity is an **implicit architecture characteristic**—almost no business stakeholder ever writes a requirement asking for clean module boundaries, yet maintainable codebases collapse without it.

Section 3.1 separates two constantly conflated terms: **modularity** means breaking systems into logically organized parts, whereas **granularity** refers to the *size* of each piece or service. Mark Richards summarizes the hazard cleanly: *'Embrace modularity, but beware of granularity.'* Wrong granularity couples services tightly and breeds Spaghetti Architecture, Distributed Monoliths, and the Distributed Big Ball of Mud. Section 3.2 defines modularity as a **logical grouping of related code** (classes in OOP, functions in structured/functional languages, packages in Java, namespaces in .NET) independent of physical deployment—because loose logical partitioning inside a monolith makes future architectural restructuring nearly impossible.

Two historical sidebars explain why modern languages mix multiple packaging schemes (pp. 75–77): (1) **Modular Reuse Before Classes**—after Edsger Dijkstra's March 1968 ACM paper 'Go To Statement Considered Harmful' sparked structured programming (Pascal, C), the mid-1980s brief era of modular languages (Niklaus Wirth's Modula, Ada) introduced modules before OOP classes arrived; modern languages like Java retained both packages and classes for backward mental compatibility; and (2) **A Language Without Name Conflicts: Java 1.0**—Java originally enforced 1:1 mapping between package names and OS directory paths so the OS filesystem guaranteed zero duplicate class names (e.g., catalog `Order` vs. installation `Order`), until Java 1.2 (Java 2) introduced `.jar` archives on the classpath, breaking that guarantee and inaugurating a decade of classloader conflict war stories.

### Principle: Embrace Logical Modularity; Guard Granularity Against Entropy
- **Rule:** Establish crisp logical module boundaries and namespaces inside the codebase before splitting physical deployments, and evaluate granularity by inter-module coupling rather than chasing tiny service sizes.
- **Rationale:** Logical modularity resists entropy cheaply inside one deployable unit, whereas premature hyper-fine physical granularity turns local method calls into fragile distributed network couplings.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Quotes Glenford J. Myers (Composite/Structured Design, 1978) on modularity praise vs. how-to, and likens software degradation to physical entropy requiring continuous energy (pp. 72–73).
- Calls modularity an implicit architecture characteristic rarely requested explicitly by stakeholders (p. 73).
- Distinguishes modularity (breaking into logical parts) from granularity (size of those parts) with Mark Richards' quote 'Embrace modularity, but beware of granularity', citing Spaghetti Architecture, Distributed Monoliths, and Distributed Big Ball of Mud (p. 73).
- Defines modularity as logical grouping of related code independent of physical deployment (pp. 74, 76), plus historical sidebars on Dijkstra's 1968 GOTO paper / Modula / Ada (pp. 75–76) and Java 1.0 directory-matched packages vs. Java 1.2 JAR classloader conflicts (p. 77).

**What we infer:**
- A team that cannot maintain clean logical package/namespace modularity inside a single repository will not magically gain modularity by deploying 15 Docker containers—it will simply add network latency to the same entangled graph.
- Explicit namespace discipline (e.g., domain-rooted packages like `com.company.catalog.order` vs. `com.company.install.order`) prevents semantic drift across bounded contexts long before services split.

*The package-boundary refactoring blueprint below is an original created example illustrating logical modularity without premature physical splitting.*

### Worked Example (Created): Fixing Granularity & Namespace Collisions Before Extracting Any Microservice
- **Scenario:** A monolith has `OrderService` handling both catalog purchase orders and field-technician installation orders, and leadership proposes splitting it into 8 tiny microservices immediately.
- **Implementation:** First enforce logical modularity with distinct domain namespaces inside the monolith and measure cross-package coupling before choosing physical granularity.

```text
BEFORE (Entangled + Name Collision):
  com.acme.orders.Order          // mixes pricing, catalog SKU, & technician dispatch

AFTER (Logical Modularity First, Coarse Safe Granularity):
  com.acme.catalog.order         // CatalogOrder + internal repos (package-private)
  com.acme.installation.order    // InstallationOrder + internal dispatch (package-private)
  Boundary rule: only public facade DTOs cross between catalog and installation.
```

- **Outcome:** Zero distributed-monolith chatty calls, zero `Order` semantic collision, and verified low cross-module coupling before deciding whether physical extraction is even warranted.

### How to Apply
1. Audit top-level packages/namespaces to verify whether code is grouped logically by domain or dumped into flat utility folders.
2. Enforce visibility/encapsulation rules (e.g., package-private, internal modules, explicit public exports) so logical boundaries resist entropy.
3. Before splitting any module into a separate deployable service, test whether its granularity creates synchronous chatty calls with sibling modules.
4. Budget continuous architectural energy (scheduled refactors + CI dependency rules) to counteract entropy.
- **Where to use:** Monolith cleanups, greenfield repository layout, and pre-decomposition assessments before migrating toward distributed architectures.
- **When NOT to use:** Do not mistake deep directory nesting or dozens of tiny JARs/packages for genuine modularity if those packages still cyclically import each other.
- **Verification:** Can each domain module be understood and tested via its public facade without importing internal classes from sibling modules?

### Trade-Offs & Common Mistakes
- **Fine-grained services vs. coarser cohesive modules?** Finer granularity enables narrower independent deployments, but increases network chattiness, distributed transactions, and Distributed Monolith risk whenever cohesive data/logic gets split across process boundaries.
- [Anti-pattern] Equating modularity with physical microservices while ignoring granularity—producing a Distributed Big Ball of Mud.
- [Anti-pattern] Assuming clean module boundaries stay clean automatically without ongoing energy against software entropy.

### Links
- [extends] **arch-hard-parts/service-granularity**: Software Architecture: The Hard Parts expands Mark Richards's granularity warning into explicit Service Granularity Disintegrators and Integrators.
- [extends] **philosophy-design/modules-should-be-deep**: Ousterhout's deep-module principle reinforces why over-fragmented fine-grained modules hurt readability and increase coupling.

- **Search terms:** modularity versus granularity entropy Glenford Myers Mark Richards beware granularity spaghetti architecture distributed monolith big ball of mud package namespace Modula Ada Dijkstra GOTO Java 1.0 JAR classloader

---

## §3.2 · Measuring Cohesion: Constantine's Seven Levels & LCOM / LCOM96b (pp. 78–84)

> **Plain idea:** Cohesion measures how strongly the parts inside a module belong together—ranging from best (Functional) down to worst (Coincidental). Because splitting a truly cohesive module only increases coupling, architects pair qualitative domain judgment with the structural LCOM metric (Lack of Cohesion in Methods) to catch bloated utility classes whose methods secretly operate on unrelated groups of fields.

Cohesion measures the extent to which parts of a module should stay inside that same module—anchored by Larry Constantine's warning (*Structured Design*): *'Attempting to divide a cohesive module would only result in increased coupling and decreased readability.'* Computer science ranks cohesion across **seven ordered levels from best to worst** (pp. 78–79): (1) **Functional** (every part is essential to one unified purpose), (2) **Sequential** (output of one part feeds input of the next), (3) **Communicational** (parts operate on the same data/record to form a chain, e.g., saving a DB record and emailing from it), (4) **Procedural** (must execute in a specific order), (5) **Temporal** (grouped only because they run at the same time, e.g., system startup initialization), (6) **Logical** (logically related category, not functionally unified—classic example: Java's `StringUtils`), and (7) **Coincidental** (unrelated elements tossed into the same source file—the worst form).

Because cohesion involves architectural judgment, Richards and Ford walk through a classic boundary decision (pp. 79–81): should `Customer Maintenance` contain `add/update/get/notify customer` PLUS `get/cancel customer orders`, or split `Order Maintenance` out? The answer depends on three trade-off questions: (a) Are those the only two order operations? (b) Is `Customer Maintenance` expected to grow significantly? (c) Would splitting `Order Maintenance` require heavy cross-module coupling back to customer data? To measure *structural* lack of cohesion objectively, Chidamber and Kemerer introduced **LCOM** (Eq. 3-1: $\text{LCOM} = |P| - |Q|$ if $|P| > |Q|$, else $0$, where $P$ counts method pairs not sharing fields and $Q$ counts pairs sharing fields) and **LCOM96b** (Eq. 3-2: $\text{LCOM96b} = \frac{1}{a}\sum_{j=1}^{a}\frac{m - \mu(A_j)}{m}$), best understood in plain English as *'the sum of sets of methods not shared via sharing fields.'* Figure 3-1 contrasts three classes: **Class X** (low LCOM—all methods connect through shared fields), **Class Y** (high LCOM—three disjoint field/method pairs that could become three independent classes), and **Class Z** (mixed—`C`/`m3()` is isolated and ready for extraction). Crucially, echoing the Second Law ('why' over 'how'), LCOM only detects *structural* lack of cohesion; it cannot judge whether pieces fit together *logically* (p. 84).

### Principle: Optimize Functional Cohesion; Use LCOM as a Structural Signal, Not a Blind Oracle
- **Rule:** Keep operations together when splitting them creates cross-module coupling (Constantine's rule), and use high LCOM scores to flag accidentally coupled 'god/utility' classes for domain-guided extraction.
- **Rationale:** High LCOM reliably catches incidental structural grouping (like Class Y or Z in Fig. 3-1), but human architectural judgment is still needed because LCOM cannot distinguish intentional logical grouping from accidental clutter.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Quotes Larry Constantine (Structured Design): dividing a cohesive module increases coupling and reduces readability (p. 78).
- Defines the 7-level cohesion scale from best to worst: Functional, Sequential, Communicational, Procedural, Temporal, Logical (citing Java's `StringUtils`), and Coincidental (pp. 78–79).
- Walks through the `Customer Maintenance` vs. `Order Maintenance` split trade-off using 3 diagnostic questions (pp. 79–81).
- Presents Chidamber & Kemerer's LCOM v1 (Eq. 3-1) and LCOM96b (Eq. 3-2), translates LCOM as 'the sum of sets of methods not shared via sharing fields', and illustrates Class X (low LCOM), Class Y (no cohesion), and Class Z (mixed cohesion) in Figure 3-1 (pp. 81–83).
- Warns that LCOM only detects structural lack of cohesion and cannot tell if pieces fit logically—connecting directly to the Second Law (p. 84).

**What we infer:**
- Running LCOM scans over legacy monolith classes during pre-migration discovery instantly highlights 'shared helper' or 'manager' classes that silently bind two separate business domains together.
- Do not blindly split `Logical` cohesion utility packages like `StringUtils` into tiny micro-files unless they create cross-domain deployment coupling—apply trade-off thinking to the 7-level scale.

*The `CustomerAccountManager` LCOM diagnostic and refactor below is an original created example demonstrating how Fig. 3-1's Class Z pattern appears in production code.*

### Worked Example (Created): Using LCOM to Split an Incidentally Coupled Legacy Manager Class (Class Z Pattern)
- **Scenario:** During monolith-to-modular-monolith cleanup, static analysis flags `CustomerAccountManager` with an elevated LCOM score.
- **Implementation:** Inspect field-to-method access edges just like Figure 3-1 to separate cohesive clusters from isolated appendages.

```text
Field-Method Graph in CustomerAccountManager (matches Fig. 3-1 Class Z):
  Fields: [customerRepo (A), auditLog (B), smtpClient (C)]
  Edges:
    updateProfile() -> uses A, B
    deactivate()    -> uses A, B
    sendPromoEmail()-> uses C ONLY   <-- Disjoint component (elevates LCOM)

Refactor:
  1. Keep CustomerProfileService (fields A, B; methods updateProfile, deactivate -> cohesive, low LCOM)
  2. Extract MarketingMailer (field C; method sendPromoEmail -> independent module)
```

- **Outcome:** Marketing email template changes no longer trigger regression tests or deployments in core customer account security logic.

### How to Apply
1. Classify suspect modules against Constantine's 7-level scale (aim for Functional/Sequential/Communicational; flag Coincidental and bloated Logical dumps).
2. Run static LCOM/LCOM96b analysis to detect classes with disconnected field-method islands (Class Y and Class Z in Fig. 3-1).
3. Before splitting any module, ask the three Customer/Order trade-off questions (operation count, expected growth, cross-module coupling cost).
4. Extract only the genuinely disjoint sub-responsibilities so you lower coupling without violating Constantine's warning.
- **Where to use:** Legacy codebase comprehension, monolith-to-modular-monolith refactoring, and untangling shared utility classes before service extraction.
- **When NOT to use:** Do not apply LCOM mechanically to stateless functional modules or pure DTOs/records where field-sharing metrics produce meaningless noise.
- **Verification:** After refactoring a high-LCOM class, verify both LCOM drops toward 0 AND cross-class call coupling did not spike.

### Trade-Offs & Common Mistakes
- **Keep `Order` operations inside `Customer Maintenance` vs. split into `Order Maintenance`?** Keeping them together avoids cross-module coupling if order behavior is tiny and tightly bound to customer data; splitting pays off as soon as either domain grows independently.
- [Anti-pattern] Over-splitting a functionally cohesive module just to satisfy an arbitrary lines-of-code cap, increasing coupling and harming readability.
- [Anti-pattern] Treating LCOM as proof of bad logical design without reading *why* the code was structured that way.

### Links
- [extends] **legacy-code/this-class-is-too-big-and-i-dont-want-it-to-get-any-bigger**: Feathers's responsibility-grouping heuristic in Working Effectively with Legacy Code directly mirrors LCOM's field-method clustering for breaking up monster classes.
- [prerequisite] **fundamentos-arq/component-based-thinking**: Cohesion analysis directly informs Chapter 8's iterative component discovery and role/responsibility refinement.

- **Search terms:** cohesion Larry Constantine functional sequential communicational procedural temporal logical StringUtils coincidental Customer Maintenance Order Maintenance Chidamber Kemerer LCOM LCOM96b Fig 3-1 coesao

---

## §3.3 · Coupling (Ca/Ce), Abstractness (A), Instability (I) & Distance from the Main Sequence (D) (pp. 84–89)

> **Plain idea:** Call graphs make coupling mathematically measurable: count incoming dependencies (Afferent, Ca) and outgoing dependencies (Efferent, Ce), combine them with a module's ratio of abstractions (A) and volatility (I), and plot Distance from the Main Sequence D = |A + I − 1| to spot whether a module is trapped in the Zone of Pain (rigid concrete code everyone depends on) or the Zone of Uselessness (over-abstracted code nobody uses).

Drawing on graph theory and Yourdon & Constantine's *Structured Design* (1979), Richards and Ford define the two fundamental coupling counts (pp. 84–85): **Afferent coupling ($C^a$)** = number of *incoming* connections to a code artifact, and **Efferent coupling ($C^e$)** = number of *outgoing* connections to other artifacts. A helpful sidebar (p. 85) explains why the names sound confusingly similar (borrowed from mathematical symmetry rather than plain 'incoming/outgoing') and shares two mnemonics: **a** comes before **e** just as *incoming* precedes *outgoing*, and **e** in *efferent* matches **e** in *exit*.

Building on $C^a$ and $C^e$, Robert C. Martin's derived OO metrics quantify architectural balance (pp. 85–89): (1) **Abstractness** (Eq. 3-3): $A = \frac{\sum m^a}{\sum m^c + \sum m^a}$, measuring the ratio of abstract elements (interfaces, abstract classes) to total elements—contrasting a 5,000-line single `main()` ($A \approx 0$) against over-abstracted mazes like `AbstractSingletonProxyFactoryBean` ($A \approx 1$); (2) **Instability** (Eq. 3-4): $I = \frac{C^e}{C^e + C^a}$, measuring change volatility—a module calling many external classes ($I \to 1$) breaks easily when dependencies change; and (3) **Distance from the Main Sequence** (Eq. 3-5): $D = |A + I - 1|$ (Figures 3-2, 3-3, 3-4). Plotting $A$ (y-axis) vs. $I$ (x-axis) yields the ideal diagonal **Main Sequence** ($D = 0$). Modules far in the upper-right ($A \approx 1, I \approx 1$) fall into the **Zone of Uselessness** (over-abstracted, hard to use); modules far in the lower-left ($A \approx 0, I \approx 0$) fall into the **Zone of Pain** (rigid concrete code with many incoming callers, brittle and expensive to change). Finally, the **Limitations of Metrics** sidebar (p. 89) cautions that structural metrics always require human interpretation: just as Cyclomatic Complexity cannot separate *essential* domain complexity from *accidental* complexity, $D$ serves as an objective baseline and fitness-function trigger, not an unthinking rule.

In the *Limitations of Metrics* sidebar (p. 89), Richards and Ford note that software analysis metrics are far **'softer'** than tools in other engineering disciplines and always require human interpretation. Using **Cyclomatic Complexity** as the canonical illustration, they explicitly distinguish **essential complexity** (*the code is complex because the underlying problem itself is complex*) from **accidental complexity** (*the code is more complex than it needs to be*)—a distinction no automated formula can decide on its own, though establishing project baselines remains essential.

### Principle: Balance Abstractness Against Instability Along the Main Sequence
- **Rule:** Keep heavily depended-upon stable modules (low I) sufficiently abstract (high A) to avoid the Zone of Pain, keep concrete implementations volatile/leaf-level (high I, low A), and interpret D baselines alongside domain context.
- **Rationale:** Concrete modules with high afferent coupling resist change painfully because every edit ripples to dozens of callers, whereas highly abstract modules with zero callers add indirection tax for zero value.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Defines Afferent ($C^a$, incoming) and Efferent ($C^e$, outgoing) coupling from Yourdon & Constantine (1979) and gives the a-before-e / e=exit mnemonics sidebar (pp. 84–85).
- Presents Robert C. Martin's Abstractness (Eq. 3-3, contrasting a 5,000-line `main()` vs. `AbstractSingletonProxyFactoryBean`), Instability (Eq. 3-4), and Distance from the Main Sequence $D = |A + I - 1|$ (Eq. 3-5) (pp. 85–87).
- Illustrates the Main Sequence (Fig. 3-2), plotting normalized Distance $D$ for a candidate class (Fig. 3-3), and the Zones of Uselessness (upper-right) and Pain (lower-left) (Fig. 3-4, pp. 87–89).
- Includes the 'Limitations of Metrics' sidebar explaining that code metrics require human interpretation—e.g., Cyclomatic Complexity cannot tell essential complexity from accidental complexity—and recommending baselines + fitness functions (p. 89).
- In the 'Limitations of Metrics' sidebar (p. 89), notes software metrics are softer than other engineering disciplines and explicitly defines essential complexity (code is complex because the underlying problem is complex) vs. accidental complexity (code is more complex than it needs to be).

**What we infer:**
- Note one real-world exception where Zone of Pain is deliberately acceptable: ultra-stable standard utility types (like `String` or `Money` value objects) that almost never change—which is exactly why the 'Limitations of Metrics' sidebar warns against blind numeric enforcement without context.
- Tracking $D$ trendlines per package in CI (as shown later in Ch. 6 Example 6-3) catches architectural drift early when a core domain package slowly accumulates concrete callers without interface seams.

*The numeric calculation for three modules (`PaymentCore`, `TaxRuleEngine`, `OverEngineeredFactory`) below is an original created example applying Equations 3-3, 3-4, and 3-5.*

### Worked Example (Created): Computing A, I, and D to Diagnose Three Real Packages
- **Scenario:** Before a major billing rewrite, an architect audits three packages using static dependency metrics to prioritize refactoring.
- **Implementation:** Plug each package's abstract/concrete counts and incoming/outgoing edges into Equations 3-3, 3-4, and 3-5.

```text
1. PaymentCore:  m_a=1, m_c=19 -> A = 1/20 = 0.05 | Ca=28, Ce=2 -> I = 2/30 = 0.07
   D = |0.05 + 0.07 - 1| = 0.88  ==> ZONE OF PAIN (rigid concrete core depended on by 28 callers!)

2. TaxRuleEngine: m_a=4, m_c=6 -> A = 4/10 = 0.40 | Ca=6, Ce=9  -> I = 9/15 = 0.60
   D = |0.40 + 0.60 - 1| = 0.00  ==> ON MAIN SEQUENCE (healthy balance)

3. LegacyAdapterSPI: m_a=9, m_c=1 -> A = 0.90 | Ca=1, Ce=9 -> I = 0.90
   D = |0.90 + 0.90 - 1| = 0.80  ==> ZONE OF USELESSNESS (over-abstracted boilerplate)
```

- **Outcome:** The architect prioritizes introducing stable interfaces in `PaymentCore` (pulling it out of the Zone of Pain) and deleting dead abstractions in `LegacyAdapterSPI`, leaving `TaxRuleEngine` untouched.

### How to Apply
1. Run a static analyzer (JDepend, ArchUnit, NDepend, or language graph tool) to extract $C^a$, $C^e$, $A$, $I$, and $D$ per package/module.
2. Flag modules with $D > 0.5$ and inspect which corner they occupy: lower-left (Zone of Pain) vs. upper-right (Zone of Uselessness).
3. Filter out intentionally stable leaf-free utility packages (essential vs. accidental check) before scheduling refactors.
4. Pull Zone-of-Pain modules toward the Main Sequence by introducing clean interfaces or splitting responsibilities; simplify Zone-of-Uselessness modules by collapsing unused layers.
5. Record baseline $D$ thresholds as automated CI fitness functions (Ch. 6) to catch regressions early.
- **Where to use:** Technical-debt assessments, pre-migration codebase audits, and automated architectural governance pipelines.
- **When NOT to use:** Do not enforce a rigid `D < 0.2` build failure across every package blindly—stable domain primitives/DTOs legitimately sit near `(A=0, I=0)`.
- **Verification:** Do your core mutable business packages maintain $D$ near the Main Sequence (e.g., $\le 0.4$) with documented exceptions for stable value-object packages?

### Trade-Offs & Common Mistakes
- **Adding interfaces to reduce Zone-of-Pain rigidity vs. risking Zone-of-Uselessness indirection?** Introducing abstractions where many callers depend on volatile behavior protects the system from ripple effects, whereas adding speculative single-implementation interfaces everywhere bloats navigation without payoff.
- [Anti-pattern] Confusing Afferent ($C^a$, incoming) and Efferent ($C^e$, outgoing) coupling and inverting Instability calculations.
- [Anti-pattern] Using Cyclomatic Complexity or Distance $D$ as punitive developer KPIs without separating essential domain complexity from accidental complexity.

### Links
- [extends] **fundamentos-arq/measuring-and-governing-architecture-characteristics**: Chapter 6 turns Distance from the Main Sequence directly into automated CI fitness function code (Example 6-3).
- [extends] **philosophy-design/shallow-modules**: Ousterhout's pass-through shallow wrappers mirror Robert C. Martin's Zone of Uselessness—excessive abstraction adding complexity without hiding it.

- **Search terms:** afferent efferent coupling Ca Ce Yourdon Constantine Robert C Martin abstractness instability distance main sequence D=|A+I-1| zone of pain zone of uselessness AbstractSingletonProxyFactoryBean limitations of metrics essential accidental complexity Fig 3-2 Fig 3-3 Fig 3-4

---

## §3.4 · Connascence (Static vs. Dynamic, Strength, Locality, Degree) & Bridge to Components (pp. 90–97)

> **Plain idea:** Connascence gives architects a precision vocabulary for coupling (just like Design Patterns do for structure): two components are connascent if changing one forces changing the other to keep the system correct. Prefer weak static forms (Name, Type) over strong dynamic runtime forms (Execution, Timing, Value, Identity), and use weaker forms whenever distance across module boundaries grows.

Introduced by Meilir Page-Jones (*What Every Programmer Should Know about Object-Oriented Design*, 1996) and repopularized by Jim Weirich ('Connascence Examined', 2012), **connascence** is not a numeric metric like $C^a$/$C^e$—it is a shared architectural language classifying nine types of coupling across two families (pp. 90–93). **Static connascence** is discoverable by reading source code: (1) **Name (CoN)**—agreeing on an entity/method name (weakest, trivial to refactor with IDEs); (2) **Type (CoT)**—agreeing on an entity's type (static languages or selective specs like Clojure Spec); (3) **Meaning / Convention (CoM)**—agreeing on magic values (e.g., `TRUE = 1`, `FALSE = 0`); (4) **Position (CoP)**—agreeing on parameter order (e.g., `updateSeat(String name, String seatLocation)` silently corrupted by calling `updateSeat("14D", "Ford, N")`); and (5) **Algorithm (CoA)**—agreeing on an identical algorithm (e.g., client and server authentication hashing). **Dynamic connascence** occurs at runtime and is far harder to see or refactor: (6) **Execution (CoE)**—call order matters (p. 92 snippet: calling `email.send()` before `email.setSubject("whoops")`); (7) **Timing (CoT)**—execution timing matters (multi-threaded race conditions); (8) **Value (CoV)**—multiple values must change together atomically (four corners of a rectangle, or distributed multi-DB transactions); and (9) **Identity (CoI)**—multiple components must reference the exact same runtime instance (e.g., sharing a distributed queue).

Connascence becomes actionable through **three properties** (pp. 93–96): (1) **Strength** (Fig. 3-5)—ordered from weakest/easiest to refactor at top (`Name → Type → Meaning → Algorithm → Position`) down to strongest/riskiest dynamic forms (`Execution → Timing → Value → Identity`), with a bold arrow instructing *'Refactor this direction'* (e.g., turning magic strings from CoM into named constants = CoN); (2) **Locality**—distance between coupled elements (stronger connascence inside the *same* encapsulated module is acceptable, whereas crossing module or service boundaries is dangerous—foreshadowing Domain-Driven Design's **Bounded Context**); and (3) **Degree**—blast radius of how many components are affected. Combining these yields Page-Jones's **three modularity rules** (minimize overall connascence via encapsulation, minimize connascence crossing boundaries, maximize connascence inside boundaries) and Jim Weirich's **two golden rules** (**Rule of Degree**: convert strong forms into weaker forms; **Rule of Locality**: as distance grows, use weaker forms). Section 3.4 (p. 97) bridges from modules to **components**—the architectural building blocks explored in Chapter 8 after mastering architecture characteristics (Ch. 4–7).

### Principle: Weirich's Rules of Degree & Locality (Refactor Up the Connascence Ladder)
- **Rule:** Keep strong/dynamic connascence strictly inside encapsulated boundaries (high locality); whenever coupling crosses module or service boundaries, refactor upward toward weak static forms (Name and Type).
- **Rationale:** Static connascence is visible to compilers and IDEs and cheap to evolve, whereas dynamic connascence spanning remote modules causes silent runtime failures, race conditions, and distributed-transaction fragility.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Credits Meilir Page-Jones (1996) for defining connascence as a precision vocabulary for coupling: two components are connascent if changing one requires changing the other to maintain correctness (p. 90).
- Catalogs 5 Static types—Name, Type (noting Clojure Spec), Meaning/Convention (`TRUE=1`), Position (`updateSeat("14D", "Ford, N")`), Algorithm (client/server security hash)—and 4 Dynamic types—Execution (p. 92 `email.send()` before `email.setSubject("whoops")` snippet), Timing (race conditions), Value (rectangle corners & distributed DB transactions), Identity (shared distributed queue) (pp. 90–93).
- Presents Strength (Fig. 3-5, ordering Name→Type→Meaning→Algorithm→Position→Execution→Timing→Value→Identity with 'Refactor this direction'), Locality (explicitly linking to DDD Bounded Context), and Degree (pp. 93–96).
- Quotes Page-Jones's 3 modularity rules and Jim Weirich's 2 rules from 'Connascence Examined' (2012): Rule of Degree and Rule of Locality, and notes connascence gives reviewers crisp shorthand like 'refactor CoM to CoN' (pp. 96–97).
- Bridges from modules to components (the primary building blocks of software architecture) in Section 3.4 (p. 97).

**What we infer:**
- Connascence of Position across JSON/CSV arrays or multi-string constructors is one of the cheapest architectural bugs to eliminate: switching to named parameter objects or typed value objects upgrades CoP directly to CoN + CoT.
- In distributed systems, Connascence of Value across two microservice databases is the exact root cause of Saga complexity explored in Software Architecture: The Hard Parts.

*The Email builder refactor below builds directly on the book's p. 92 Connascence of Execution snippet (`email.send()` before `email.setSubject`) to demonstrate upgrading dynamic CoE to static CoN/CoT.*

### Worked Example (Created): Refactoring Dynamic Connascence of Execution (p. 92 Email Snippet) to Static CoN/CoT
- **Scenario:** Callers across 4 modules use the mutable `Email` API from p. 92, occasionally calling `send()` before `setSubject()` or swapping positional string arguments.
- **Implementation:** Replace stateful setter order (CoE) and positional strings (CoP) with an immutable typed command object (`EmailMessage`) requiring named fields before `mailer.send(msg)`.

```text
// BEFORE (Book p. 92 — Dynamic Connascence of Execution!):
email = new Email();
email.setRecipient("foo@example.com");
email.setSender("me@me.com");
email.send();
email.setSubject("whoops"); // Silently ignored at runtime!

// AFTER (Static Connascence of Name & Type — compiler enforces completeness):
const msg = new EmailMessage({
  recipient: EmailAddress.parse("foo@example.com"),
  sender:    EmailAddress.parse("me@me.com"),
  subject:   "Order Confirmed",
});
mailer.send(msg); // Impossible to send before subject is set
```

- **Outcome:** A subtle runtime ordering bug (Dynamic CoE) becomes a compile-time/construction guarantee (Static CoN + CoT), cutting cross-module coupling strength dramatically.

### How to Apply
1. Adopt connascence terminology in PR and architecture reviews ('this is CoM across modules—extract a shared enum/constant to make it CoN').
2. Audit every cross-module and cross-service interface for dynamic connascence (CoE, CoT, CoV, CoI) and high-strength static forms (CoP, CoA).
3. Apply Weirich's Rule of Locality: allow stronger connascence only inside a single cohesive module/bounded context.
4. Apply Weirich's Rule of Degree: whenever a coupled element has high degree (many callers), refactor upward on Figure 3-5 toward Name and Type.
- **Where to use:** API/contract design, code reviews, bounded-context boundary checks, and untangling race conditions or stateful order-dependent APIs.
- **When NOT to use:** Do not over-refactor low-degree private helper code inside a single small class where high locality makes CoP or CoM harmless.
- **Verification:** Inspect public APIs crossing module or service boundaries: are magic numbers (CoM), positional argument lists (CoP), and multi-step call-order dependencies (CoE) eliminated in favor of named, typed contracts?

### Trade-Offs & Common Mistakes
- **Weakening connascence everywhere vs. concentrating refactoring on low-locality, high-degree boundaries?** Eliminating minor static connascence inside a private 50-line class wastes effort, whereas eliminating dynamic connascence across 12 services prevents production outages and exponential change costs.
- [Anti-pattern] Exporting Connascence of Value or Execution across remote microservice boundaries, forcing fragile distributed locks or strict hidden call sequences.
- [Anti-pattern] Using positional primitive parameters (`updateSeat(String, String)`) in public APIs where static types cannot catch swapped arguments.

### Links
- [prerequisite] **fundamentos-arq/scope-of-architecture-characteristics**: Connascence Locality directly underpins Chapter 7's DDD Bounded Context and Architecture Quantum coupling boundaries.
- [extends] **pragmatic-programmer/decoupling**: Connascence provides a formal taxonomy for the Law of Demeter, temporal coupling, and shared-state hazards taught in The Pragmatic Programmer.

- **Search terms:** connascence Meilir Page-Jones Jim Weirich static dynamic name type meaning convention position updateSeat algorithm execution email setSubject send timing race condition value identity strength locality degree bounded context DDD Fig 3-5 conascencia

---

## All 5 Inspected Figures (Original Redraws)

### Figure 3-1 (p. 83, PDF 83) — The LCOM Metric (Fields as Octagons, Methods as Boxes)
- **What it shows:** Three side-by-side classes (Class X, Class Y, Class Z), each with fields A, B, C (octagons) and methods m1(), m2(), m3() (boxes). Class X is richly interconnected (low LCOM, cohesive); Class Y has three completely separate field-method pairs (high LCOM, uncohesive); Class Z connects A/B to m1()/m2() while leaving C–m3() isolated (mixed cohesion).
- **How to read:** Count the number of disconnected bipartite islands inside each dashed class boundary: 1 island = strong structural cohesion (Class X); multiple islands = refactoring candidates (Classes Y and Z).
- **Key insight:** LCOM visually exposes incidental structural coupling inside shared utility or god classes so architects know exactly which field-method islands to extract.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-3-1.svg

```text
  Class X (Low LCOM)     Class Y (High LCOM)     Class Z (Mixed)
  (A)---+   [m1()]       (A)--------[m1()]       (A)---+--[m1()]
        X  /                                          X  /
  (B)--+-+-[m2()]        (B)--------[m2()]       (B)--+  [m2()]
       |  \
  (C)--+   [m3()]        (C)--------[m3()]       (C)------[m3()] <- extract!
```

### Figure 3-2 (p. 87, PDF 87) — The Main Sequence (Abstractness vs. Instability)
- **What it shows:** A unit-square coordinate plot with Abstractness (A, 0..1) on the vertical axis, Instability (I, 0..1) on the horizontal axis, and the ideal diagonal line connecting (I=0, A=1) to (I=1, A=0) labeled Main Sequence (D = 0).
- **How to read:** Read the diagonal as the ideal trade-off curve: stable modules (low I) should be abstract (high A), while concrete modules (low A) should be unstable leaf modules (high I).
- **Key insight:** Neither abstractness nor stability is good in isolation—healthy architecture balances the two along A + I = 1.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-3-2.svg

```text
  A
  1 |\
    | \  Main Sequence (D = |A + I - 1| = 0)
    |  \
    |   \
  0 +----+---> I
         1
```

### Figure 3-3 (p. 88, PDF 88) — Normalized Distance from the Main Sequence (D) for a Class
- **What it shows:** Plots a candidate class/module at coordinates (I, A) off the Main Sequence and highlights the dashed perpendicular segment D measuring its distance back to the ideal diagonal.
- **How to read:** Find the module's A on the y-axis and I on the x-axis; shorter red segment D means healthier balance, while longer D signals either over-abstraction or rigid concreteness.
- **Key insight:** Distance D condenses four structural counts (abstract/concrete classes and incoming/outgoing edges) into a single trendable governance score.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-3-3.svg

```text
  A
  1 |\
    | \    * (I, A)
    |  \  / D = |A + I - 1|
    |   \/
  0 +----+---> I
         1
```

### Figure 3-4 (p. 89, PDF 89) — The Zones of Uselessness and Pain
- **What it shows:** Divides the Abstractness-vs.-Instability square into three bands: the green Balanced Corridor around the Main Sequence, the upper-right blue triangle labeled Zone of Uselessness (too abstract), and the lower-left red triangle labeled Zone of Pain (too concrete and rigid).
- **How to read:** Check which triangle a high-D module lands in: upper-right calls for deleting unnecessary abstractions; lower-left calls for introducing stable interfaces or breaking apart concrete dependencies.
- **Key insight:** Both extremes hurt maintainability—under-abstraction creates brittle pain when shared widely, while over-abstraction creates unusable ceremony.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-3-4.svg

```text
  A
  1 |\  Zone of
    | \ Uselessness (A≈1, I≈1)
    |  \--------
    |Pain\  OK  \
  0 +-----+------+> I
                 1
```

### Figure 3-5 (p. 94, PDF 94) — Strength of Connascence as a Refactoring Guide
- **What it shows:** Orders all nine forms of connascence diagonally from weakest Static forms at top (`Name`, `Type`, `Meaning`, `Algorithm`, `Position`) down to strongest Dynamic forms at bottom (`Execution`, `Timing`, `Value`, `Identity`), flanked by a bold red-to-green upward arrow labeled 'Refactor this direction' and Static/Dynamic brackets on the right.
- **How to read:** Locate the coupling type currently present across a boundary and follow the upward arrow to choose a weaker, ideally static form as your refactoring target.
- **Key insight:** Connascence strength converts vague complaints about 'tight coupling' into an exact, ordered refactoring ladder.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-3-5.svg

```text
     ^    o Name        ]
     |    o Type        ]
  Refactor o Meaning    ] STATIC (prefer across boundaries)
    this   o Algorithm  ]
  direction o Position  ]
     |      o Execution ]
     |      o Timing    ] DYNAMIC (keep strictly local)
     |      o Value     ]
     |      o Identity  ]
```
