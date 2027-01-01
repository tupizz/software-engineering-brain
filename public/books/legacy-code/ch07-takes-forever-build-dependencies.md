# WELC Chapter 7: It Takes Forever to Make a Change

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 77–86 (PDF 100–109)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch07-takes-forever-build-dependencies
- **Verification:** 10/10 (2027-01-01) · Ledger 8/9 extracted

> **Plain-language summary:** Changes drag out for hours for two distinct reasons: poor code understanding and build/test lag time. Like manually steering the Mars rover Spirit across a 14-minute round-trip delay, slow builds force teams to batch edits and break concentration ('waiting at a bus stop' instead of 'driving'). Breaking concrete build dependencies with Extract Implementer/Interface and splitting packages behind stable interfaces installs a compilation firewall (Dependency Inversion Principle): full-system rebuild time rises slightly, yet average incremental build-and-test time drops under 5–10 seconds forever.

## §7.1 · Understanding vs. Lag Time: The Mars Rover Spirit Analogy, Cognitive Flow ('Driving' vs. 'Bus Stop'), and the <10s/<5s Feedback Target (pp. 77–79)

> **Plain idea:** Even when you visualize a five-minute edit immediately, legacy projects can burn hours before you can verify or release it. Feathers separates the two culprits: Understanding (how hard it is to figure out where and how to change tangled code) and Lag Time (the delay between editing code and getting real feedback). Slow builds turn software engineering into steering the Mars rover Spirit over a 14-minute round-trip delay—forcing destructive edit batching and mind-wandering—whereas breaking compiled dependencies lets almost any mainstream codebase compile and test a class in under 10 seconds (or under 5 seconds for motivated teams).

**Understanding (pp. 77–78):** As codebases grow, code gradually surpasses any individual's understanding, and figuring out what to change takes longer—partly unavoidable whenever context is unfamiliar. Feathers highlights the sharp contrast between a well-maintained system and a legacy system: in a well-maintained system, figuring out what to change may take a little time, **but once you understand it, making the change is easy and you emerge feeling far more comfortable with the whole system**. In a legacy system, figuring out what to do takes a long time, **making the change itself is also difficult**, and you walk away feeling you learned almost nothing beyond that narrow spot—in the worst case walking blindly into the code hoping to survive whatever obstacles appear. Small, well-named, understandable pieces speed up work (cross-referencing Ch. 16 *I Don't Understand the Code Well Enough to Change It* and Ch. 17 *My Application Has No Structure*).

**Lag Time & The Mars Rover Spirit Analogy (p. 78):** Lag time is the elapsed time between making a change and receiving real feedback on it. Feathers compares slow build loops to manually driving the Mars rover *Spirit* from Earth: signals take ~7 minutes each way, giving a **14-minute round trip** before seeing how far the rover moved. While *Spirit* has onboard guidance to navigate obstacles autonomously, software builds do **not** autonomously navigate around test failures. Developers compensate by bundling many changes together to build less often—moving as slowly as the Mars rover when changes succeed, and grinding even slower when an obstacle hits.

**The <10s / <5s Target & Cognitive Mode Shift (pp. 78–79):** Feathers calls multi-minute build feedback completely unnecessary in most mainstream languages: you can almost always break dependencies so the code under edit recompiles and runs its unit tests in **less than 10 seconds**—and motivated teams routinely get it **under 5 seconds** by compiling every class or module separately in its own test harness. Compressing step feedback from ~1 minute down to a few seconds fundamentally changes human cognition (p. 79): with 1-minute pauses on 5–10 second tasks, people act, plan, and let their minds wander; with multi-second feedback, programming shifts from **'waiting at a bus stop' to 'driving'**—producing tighter concentration, rapid experimentation, and vastly faster error detection. While interpreted languages often give near-instantaneous feedback, the primary culprit in compiled languages is **dependency**: being forced to compile unrelated code simply to compile the unit you care about.

### Principle: Every Class or Module Should Compile and Run in Its Own Test Harness in Under 5–10 Seconds
- **Rule:** Diagnose slow changes into Understanding vs. Lag Time; eliminate Lag Time by breaking compilation dependencies so active modules compile and execute unit tests independently in <10s (<5s target).
- **Rationale:** Sub-10-second feedback eliminates risky batch editing and keeps engineers in continuous high-concentration 'driving' mode rather than 'waiting at a bus stop'.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Contrasts well-maintained vs. legacy systems on understanding time, edit difficulty, and learning payoff (pp. 77–78).
- Defines lag time and introduces the Mars rover Spirit 7-minute / 14-minute round-trip analogy for edit batching (p. 78).
- Sets the <10 seconds (<5 seconds for motivated teams) compile-and-test target for mainstream compiled languages (p. 78).
- Contrasts 'driving' vs. 'waiting at a bus stop' cognitive states when feedback drops from ~1 minute to a few seconds (p. 79).

**What we infer:**
- Teams that treat slow local builds as an unchangeable fact of life unknowingly sacrifice both code quality (larger, riskier commits) and architectural learning.

*The lag-time budget table below illustrates Feathers' pp. 78–79 cognitive shift in a modern C++/Java/TypeScript monorepo.*

### Worked Example (Created): Auditing Feedback Lag Time Before Deciding Whether to Break Build Dependencies
- **Scenario:** A billing team edits a 4-line discount rule in 3 minutes, then waits 11 minutes for the monolithic C++ build and integration test suite to report a typo.
- **Implementation:** Measure edit-to-test feedback directly: 660 seconds puts the team deep in 'Mars rover' batching mode. Carve the pricing cluster behind interfaces so its standalone unit test binary compiles and runs in 3.8 seconds.

```text
Monolith build loop:  Edit (3m) -> Full Rebuild + DB Harness (11m) -> Batch 8 edits -> Hard debug
Isolated module loop: Edit (10s) -> Incremental Test Binary (3.8s) -> Immediate green/red ('driving' flow)
```

- **Outcome:** Feedback drops from 660s to 3.8s (<5s target), eliminating batched commits and cutting defect-localization time by an order of magnitude.

### How to Apply
1. Time how long it takes from saving a 1-line edit to seeing unit-test results for your active class.
2. Separate whether the bottleneck is Understanding (route to Ch. 16–17) or Lag Time (route to dependency breaking in this chapter + Ch. 9–10).
3. Aim to bring isolated module compile-and-test feedback below 10 seconds (ideally under 5 seconds) before making repeated edits in a hot cluster.
- **Where to use:** Any compiled C++, Java, C#, or large modular codebase where build-and-test cycles exceed 10–30 seconds.
- **When NOT to use:** Do not spend days refactoring build graphs for cold code that is never edited; target hot clusters where changes cluster.
- **Verification:** A single-line edit in the active cluster compiles and executes its unit tests in <10 seconds without recompiling unrelated subsystems.

### Trade-Offs & Common Mistakes
- **Invest upfront to cut lag time vs. keep batching changes across slow builds?** Batching feels cheaper on the first change, but every failure forces costly multi-change debugging and context-switching; isolating a cluster pays back on every subsequent edit forever.
- [Anti-pattern] Bundling 5–10 unrelated edits before running a build because compilation takes 10 minutes ('Mars rover batching').
- [Anti-pattern] Treating multi-minute local compile-test loops in C++/Java/C# as unavoidable rather than a concrete dependency problem.

### Links
- [extends] **legacy-code/working-with-feedback**: Chapter 2 established why sub-second unit test feedback beats manual system-level Edit-and-Pray; Chapter 7 tackles the build-time half of feedback lag.
- [complements] **legacy-code/understanding-unfamiliar-code**: Chapter 16 addresses the Understanding bottleneck (notes/sketching, scratch refactoring) explicitly cross-referenced on p. 78.

- **Search terms:** Understanding Lag Time Mars rover Spirit 7 minutes 14 minutes less than 10 seconds 5 seconds driving waiting at a bus stop batching changes compiled vs interpreted languages

---

## §7.2 · Breaking Build Dependencies: Compilation Firewalls, Extract Implementer, Three-Package Isolation, DIP, and Average vs. Full Build Trade-Offs (pp. 79–85)

> **Plain idea:** Getting a class into a test harness breaks outgoing dependencies (what your class calls), and extracting interfaces on both outgoing collaborators and incoming entry points installs a 'compilation firewall' (Dependency Inversion Principle). Using `AddOpportunityFormHandler` -> `DatabaseGateway` <- `DatabaseImplementation` (Figures 7.1–7.5), Feathers shows how moving interfaces and implementations into separate packages slightly raises full-system rebuild time while drastically slashing average incremental (`make`) build time—an investment paid only once per cluster.

**Starting Point & Routing (pp. 79–80):** In OO systems, the quickest way to discover which dependencies block fast builds is to attempt instantiating the target class or cluster in a test harness—nearly every obstacle you hit is a dependency worth breaking (using Ch. 9 for class instantiation, Ch. 10 for method execution, Ch. 22 for calculation-intensive/monster methods, or Ch. 12 pinch points when a massive cluster blocks single-class isolation). Execution cost of methods in a harness is usually tiny compared to external resources (database, hardware, communications).

**Two Halves of Build Dependencies — Outgoing AND Incoming (pp. 80–85):** Even after a cluster runs in a test harness, compile times suffer from **both directions**: (1) **outgoing dependencies** cause your cluster to recompile whenever concrete collaborators change; (2) **incoming dependencies** cause everything outside your cluster that depends on its public concrete classes to recompile whenever you edit the cluster. In Java/C#, IDE `Extract Interface` (p. 362) automates replacing references across the codebase; in **C++**, Feathers notes **`Extract Implementer` (p. 356) is easier than `Extract Interface`** because existing references keep the original type name and you only update creation sites!

**The `AddOpportunityFormHandler` Compilation Firewall Walkthrough (Figures 7.1–7.5, pp. 81–85):** Starting from four concrete classes in one package (`AddOpportunityFormHandler`, `AddOpportunityXMLGenerator`, `ConsultantSchedulerDB`, `OpportunityItem`, Fig. 7.1): Step 1 applies `Extract Implementer` to `ConsultantSchedulerDB` -> `«interface» ConsultantSchedulerDB` + `ConsultantSchedulerDBImpl` (Fig. 7.2), enabling fakes AND stopping `ConsultantSchedulerDBImpl` edits from recompiling the handler. Step 2 applies `Extract Implementer` to `OpportunityItem` -> `«interface» OpportunityItem` + `OpportunityItemImpl` (Fig. 7.3), erecting a full **'compilation firewall'**. Step 3 splits the classes into three physical packages (Fig. 7.4): `OpportunityProcessing` (`+ AddOpportunityFormHandler`, `- AddOpportunityXMLGenerator`), `DatabaseGateway` (`+ ConsultantSchedulerDB`, `+ OpportunityItem`), and `DatabaseImplementation` (`+ ConsultantSchedulerDBImpl`, `+ OpportunityItemImpl`). Step 4 examines the **other half** (Fig. 7.5, including unit test classes `+ AddOpportunityFormHandlerTest`, `- AddOpportunityXMLGeneratorTest`, `+ ConsultantSchedulerDBImplTest`, `+ OpportunityItemImplTest`): because `AddOpportunityFormHandler` is the **only public production (non-test) class** in `OpportunityProcessing`, applying `Extract Interface` or `Extract Implementer` to `AddOpportunityFormHandler` itself shields external callers in other packages from recompilation too!

**Sidebar — The Dependency Inversion Principle (p. 84) & Build-Time Economics (p. 85):** Depending on interfaces or abstract classes rather than concrete classes means client code only recompiles when the stable interface changes—far less often than volatile implementations behind it. Introducing more interfaces and packages is not free: it adds **conceptual overhead** (slightly longer to locate files, more complex build scripts) and **slightly increases the time for a full rebuild of the entire system** (more files to compile). Crucially, however, **the average time for an incremental build (`make`) drops dramatically**, and you only pay the isolation cost **once** per class cluster while reaping fast builds and tests forever. Feathers closes (p. 85) by pointing readers to **Robert C. Martin's *Agile Software Development: Principles, Patterns, and Practices* (Pearson Education, 2002)** for deeper package and interface dependency management.

### Principle: Install Compilation Firewalls via DIP Interfaces on Both Outgoing and Public Incoming Cluster Boundaries
- **Rule:** Apply Extract Implementer (especially in C++) or Extract Interface to break concrete outgoing dependencies AND shield external callers from your cluster's public classes, then separate interfaces and implementations into distinct packages.
- **Rationale:** Interfaces change far less often than implementations; trading a slight increase in full-rebuild time for dramatically lower average incremental build time unlocks fast test loops permanently.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Notes that in C++, Extract Implementer (356) is easier than Extract Interface (362) because you avoid renaming references everywhere and only update instantiation sites (p. 80).
- Walks through AddOpportunityFormHandler, AddOpportunityXMLGenerator, ConsultantSchedulerDB, and OpportunityItem across Figures 7.1–7.5 (pp. 81–85).
- Calls dual interface extraction a 'compilation firewall' and presents the Dependency Inversion Principle sidebar (pp. 83–84).
- Highlights the exact build-time paradox: full-system rebuild time goes up slightly (more files), while average incremental make time drops dramatically (pp. 80, 85).
- Recommends Robert C. Martin's Agile Software Development: Principles, Patterns, and Practices (2002) in the Summary (p. 85).

**What we infer:**
- Keeping test classes inside the same package (`OpportunityProcessing`, `DatabaseImplementation`) lets tests exercise package-private helpers (`AddOpportunityXMLGenerator`) without exposing them as public API to external packages.

*The package-and-firewall walkthrough below mirrors Feathers' exact `AddOpportunityFormHandler` example from pp. 81–85 (Figures 7.1–7.5).*

### Worked Example (Created): Installing a Compilation Firewall Around AddOpportunityFormHandler (Figures 7.1–7.5)
- **Scenario:** `AddOpportunityFormHandler` shares a single package with `AddOpportunityXMLGenerator`, `ConsultantSchedulerDB`, and `OpportunityItem` (Fig. 7.1), forcing full recompilation and blocking unit tests.
- **Implementation:** 1. Apply `Extract Implementer` on `ConsultantSchedulerDB` -> interface + `ConsultantSchedulerDBImpl` (Fig. 7.2).
2. Apply `Extract Implementer` on `OpportunityItem` -> interface + `OpportunityItemImpl` (Fig. 7.3) to complete the compilation firewall.
3. Split into `OpportunityProcessing`, `DatabaseGateway`, and `DatabaseImplementation` packages (Figs. 7.4–7.5).
4. Apply `Extract Interface`/`Extract Implementer` on the sole public production class `AddOpportunityFormHandler` to shield external packages too.

```text
Package OpportunityProcessing (depends -> DatabaseGateway):
  + AddOpportunityFormHandler  (+ AddOpportunityFormHandlerTest)
  - AddOpportunityXMLGenerator (- AddOpportunityXMLGeneratorTest)

Package DatabaseGateway (stable interfaces, 0 concrete deps):
  + <<interface>> ConsultantSchedulerDB
  + <<interface>> OpportunityItem

Package DatabaseImplementation (depends -> DatabaseGateway):
  + ConsultantSchedulerDBImpl  (+ ConsultantSchedulerDBImplTest)
  + OpportunityItemImpl        (+ OpportunityItemImplTest)
```

- **Outcome:** Changes inside `DatabaseImplementation` never recompile `OpportunityProcessing`; tests compile against fast in-memory fakes in seconds, and external callers are insulated behind `AddOpportunityFormHandler`'s interface.

### How to Apply
1. Try instantiating your target cluster in a standalone test harness to reveal blocking outgoing dependencies.
2. Apply Extract Implementer (preferred in C++) or Extract Interface (Java/C# IDE) on concrete outgoing collaborators AND their return types (like OpportunityItem) to complete the compilation firewall.
3. Move the extracted interfaces into a dedicated gateway package and implementations into a separate package so processing code depends only on stable abstractions.
4. Audit public production classes exposed by your cluster (like AddOpportunityFormHandler) and extract interfaces on them so external callers avoid unnecessary recompilation.
- **Where to use:** Compiled C++, Java, and C# systems with tangled concrete packages, painful incremental build times, or heavy header-recompilation cascades.
- **When NOT to use:** Avoid creating one-to-one interfaces and packages for trivial, stable value objects that neither slow builds nor hinder testing.
- **Verification:** Modifying an implementation class in `DatabaseImplementation` triggers zero recompilation of `OpportunityProcessing` or its unit tests.

### Trade-Offs & Common Mistakes
- **Extract Implementer vs. Extract Interface for compilation firewalls?** In C++ without automated refactoring, Extract Implementer avoids renaming references across the whole codebase (only creation sites change). In Java/C# with IDE refactoring, Extract Interface can auto-update references cleanly.
- **More packages/interfaces vs. simpler flat structure?** More packages add slight conceptual navigation overhead and slightly lengthen full-system rebuilds, but average incremental build times plunge—paying dividends on every subsequent edit forever.
- [Anti-pattern] Extracting an interface only on the gateway (`ConsultantSchedulerDB`) while leaving concrete return types (`OpportunityItem`) exposed across the package boundary, leaking recompilation through the firewall.
- [Anti-pattern] Breaking only outgoing dependencies while ignoring incoming callers depending on your cluster's public concrete entry class.

### Links
- [extends] **legacy-code/dependency-breaking-techniques**: Chapter 25 specifies the exact mechanics for `Extract Implementer` (p. 356) and `Extract Interface` (p. 362) applied throughout Figures 7.2–7.5.
- [relates-to] **fundamentals-of-software-architecture-2e/modularity**: FSA2's component coupling metrics (afferent/efferent coupling, abstractness, distance from main sequence) formalize the exact DIP package-stability trade-off Feathers uses here to cut build lag.

- **Search terms:** Build Dependencies Compilation Firewall Extract Implementer Extract Interface AddOpportunityFormHandler AddOpportunityXMLGenerator ConsultantSchedulerDB OpportunityItem OpportunityProcessing DatabaseGateway DatabaseImplementation Dependency Inversion Principle DIP Robert C Martin incremental make full rebuild

---

## All 5 Inspected Figures (Original Redraws)

### Figure 7.1 (p. 81, PDF 104) — Opportunity Handling Classes (Concrete Build Coupling)
- **What it shows:** UML class diagram showing four concrete classes in one package: `AddOpportunityFormHandler (+ AddOpportunityFormHandler(ConsultantSchedulerDB))` pointing to `AddOpportunityXMLGenerator`, `ConsultantSchedulerDB`, and `OpportunityItem`, with `ConsultantSchedulerDB` creating (`«creates»`) `OpportunityItem`.
- **How to read:** Trace the orange solid arrows from `AddOpportunityFormHandler` down to both concrete database classes: any edit to either DB class forces recompilation of the handler and prevents lightweight unit testing.
- **Key insight:** Concrete constructor and return-type dependencies bind business handlers directly to database build trees.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-7-1.svg

```text
[AddOpportunityFormHandler] ---> [AddOpportunityXMLGenerator]
      |                \
      v                 v
[ConsultantSchedulerDB] --<<creates>>--> [OpportunityItem]
```

### Figure 7.2 (p. 82, PDF 105) — Extracting an Implementer on ConsultantSchedulerDB
- **What it shows:** UML class diagram after `Extract Implementer` on `ConsultantSchedulerDB`: `AddOpportunityFormHandler` now depends on `«interface» ConsultantSchedulerDB` (realized by `ConsultantSchedulerDBImpl`), yet still has an orange concrete arrow to `OpportunityItem`.
- **How to read:** Notice the green interface break on the left (`ConsultantSchedulerDB`) versus the remaining orange leak on the right (`OpportunityItem`).
- **Key insight:** Breaking only the DB gateway lets you fake the database and stops `ConsultantSchedulerDBImpl` edits from recompiling the handler, but concrete returned types still leak compilation dependencies.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-7-2.svg

```text
[AddOpportunityFormHandler] ---> [AddOpportunityXMLGenerator]
      |                         \
      v                          v
<<interface>> ConsultantSchedulerDB   (concrete leak)
      ^                          |
      : (implements)             v
[ConsultantSchedulerDBImpl] --<<creates>>--> [OpportunityItem]
```

### Figure 7.3 (p. 83, PDF 106) — Extracting an Implementer on OpportunityItem (Compilation Firewall)
- **What it shows:** UML diagram after applying `Extract Implementer` to `OpportunityItem` as well: `AddOpportunityFormHandler` depends strictly on `«interface» ConsultantSchedulerDB` and `«interface» OpportunityItem`, while `ConsultantSchedulerDBImpl` creates `OpportunityItemImpl` beneath a horizontal dependency/compilation firewall.
- **How to read:** Follow the dashed yellow firewall line separating interfaces above from `*Impl` concrete classes below: zero arrows point downward across the wall.
- **Key insight:** Completing interface extraction on returned collaborator types erects a true compilation firewall shielding both the handler and all its callers from database rebuilds.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-7-3.svg

```text
[AddOpportunityFormHandler] ---> [AddOpportunityXMLGenerator]
      |                    \
      v                     v
<<interface>>              <<interface>>
ConsultantSchedulerDB      OpportunityItem
======== COMPILATION FIREWALL ========
      ^                     ^
      :                     :
[ConsultantSchedulerDBImpl] --<<creates>>--> [OpportunityItemImpl]
```

### Figure 7.4 (p. 83, PDF 106) — Refactored Package Structure
- **What it shows:** UML package diagram separating three physical packages: `OpportunityProcessing` (`+ AddOpportunityFormHandler`, `- AddOpportunityXMLGenerator`) and `DatabaseImplementation` (`+ ConsultantSchedulerDBImpl`, `+ OpportunityItemImpl`) both point via dashed dependency arrows inward to `DatabaseGateway` (`+ ConsultantSchedulerDB`, `+ OpportunityItem`).
- **How to read:** Verify the direction of both dashed green arrows: both point INTO `DatabaseGateway`—neither processing nor DB implementation depends on the other.
- **Key insight:** Physical package separation enforces the Dependency Inversion Principle at the build-system level so `OpportunityProcessing` never recompiles when DB code changes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-7-4.svg

```text
[Pkg: OpportunityProcessing] -- - -> [Pkg: DatabaseGateway]
  + AddOpportunityFormHandler          + ConsultantSchedulerDB
  - AddOpportunityXMLGenerator         + OpportunityItem
                                                ^
                                                :
                                     [Pkg: DatabaseImplementation]
                                       + ConsultantSchedulerDBImpl
                                       + OpportunityItemImpl
```

### Figure 7.5 (p. 84, PDF 107) — Package Structure Including Unit Test Classes
- **What it shows:** The three packages from Figure 7.4 expanded with unit test classes: `OpportunityProcessing` adds `+ AddOpportunityFormHandlerTest` and `- AddOpportunityXMLGeneratorTest`; `DatabaseImplementation` adds `+ ConsultantSchedulerDBImplTest` and `+ OpportunityItemImplTest`.
- **How to read:** Notice that `AddOpportunityFormHandler` is the sole public (`+`) production class in `OpportunityProcessing`—extracting an interface on it protects external packages from recompiling too.
- **Key insight:** Placing tests in the same package lets tests access package-private helpers while keeping the external public surface down to a single class ready for interface extraction.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-7-5.svg

```text
[Pkg: OpportunityProcessing] -- - -> [Pkg: DatabaseGateway]
  + AddOpportunityFormHandler          + ConsultantSchedulerDB
  + AddOpportunityFormHandlerTest      + OpportunityItem
  - AddOpportunityXMLGenerator                  ^
  - AddOpportunityXMLGeneratorTest              :
                                     [Pkg: DatabaseImplementation]
                                       + ConsultantSchedulerDBImpl
                                       + ConsultantSchedulerDBImplTest
                                       + OpportunityItemImpl
                                       + OpportunityItemImplTest
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] ArchUnit v1.5.1 (Sep 2026, paired with dependency-cruiser v18.9.1 Dec 2026): Executable CI Rules Lock Down Extracted Seams, Acyclic Packages & Domain Isolation (2026-09-25)
- **Primary source:** https://github.com/TNG/ArchUnit/releases/tag/v1.5.1 (TNG Technology Consulting (ArchUnit) & Sander Verweij (dependency-cruiser) · ArchUnit Official Release v1.5.1 (paired with dependency-cruiser v18.9.1))
- **What changed:** ArchUnit v1.5.1 (JVM) and dependency-cruiser v18.9.1 (JS/TS) allow teams to codify Chapter 7, 14, 17, and 20's hard-won boundaries as fast unit tests in CI—automatically failing builds if domain classes re-import sealed vendor SDKs, introduce circular package cycles, or bypass newly extracted seams (`noClasses().that().resideInAPackage("..domain..").should().dependOnClassesThat().resideInAPackage("..vendor..")`) plus 'freezing' existing legacy violations so zero new violations enter!
- **Relation to Ch. 5:** Updates Chapters 7, 14, 17, and 20: turns Chapter 17's shared architectural story and Chapter 24's 'oases of good code' from purely social conventions into automated ratchet gates ('FreezingArchRule') that stop new coupling from eroding cleaned-up seams behind your back.
- **Engineering takeaway:** Immediately pair every newly extracted seam or 'oasis of good code' with an ArchUnit (`FreezingArchRule`) or dependency-cruiser CI rule so dependency direction only ever improves.
