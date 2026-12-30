# Reference Chapters for `hyperaware-compiler-assisted-edits`

## Ch. 5: Tools

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** I · The Mechanics of Change
- **Pages:** pp. 45–54
- **Focus:** Refactoring & Test Tooling
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#tools

> **Core idea:** Effective legacy work pairs a compiler and IDE with trustworthy automated refactoring tools, xUnit unit-testing harnesses, mock/fake support, and higher-level acceptance harnesses like FIT/Fitnesse—while never blindly trusting automated tools without sanity checks.

### Section-by-Section Map

- **5.1 · Automated Refactoring Tools & Their Safety Limits:** Inspired by Bill Opdyke's thesis and the Smalltalk Refactoring Browser, modern IDEs automate refactorings like Extract Method or Rename. However, a transformation is only a true refactoring if it strictly preserves behavior. Feathers warns engineers to sanity-check every refactoring tool (for example, test whether extracting a method with a superclass method's name is caught to prevent accidental overriding) and shows cases where side effects (like a hidden counter increment inside a getter) can still break even under automated refactoring.
  - Never assume an IDE refactoring is 100% behavior-preserving without verifying how it handles name collisions, overrides, and side effects.
  - If a tool fails basic safety checks, fall back to manual conservative techniques from Chapter 23.
  - Automated refactorings drastically reduce mechanical errors when tackling monster methods and dependency breaking.
- **5.2 · Mock Objects & Unit-Testing Harnesses (xUnit Family):** Feathers surveys the xUnit lineage originating with Kent Beck's SUnit: JUnit (Java reflection-based test methods with setUp/tearDown), CppUnit and Feathers' own CppUnitLite (macro-based auto-registration avoiding tedious manual suite wiring and late C++ features like templates/exceptions for older legacy compilers), and NUnit (.NET attribute-driven tests). Mock object frameworks automate expectation-setting for collaborator verification when hand-writing fakes grows repetitive.
  - Low friction in adding a new test (like CppUnitLite's TEST macro vs. manual suite registration) is vital for maintaining testing momentum.
  - Choose test harnesses compatible with your actual legacy compiler and toolchain constraints.
  - All xUnit ports share the same core primitives: isolated test cases, setUp/tearDown fixtures, assertions, and fast runners.
- **5.3 · General Test Harnesses (FIT and Fitnesse):** While xUnit excels at fast unit tests, higher-level acceptance and scenario tests benefit from Ward Cunningham's FIT (Framework for Integrated Tests) and Fitnesse (FIT hosted in a collaborative wiki). Business analysts and developers embed input/output specification tables directly inside HTML/wiki documents; executing the suite colors passing cells green and failing cells red, turning living documentation into executable regression checks.
  - Use xUnit for fast, developer-facing unit feedback; use table/acceptance harnesses (FIT, Fitnesse, Cucumber, Playwright) for business-facing end-to-end specifications.
  - Executable specifications bridge the communication gap between stakeholders and engineers while pinning down coarse legacy behavior.

### Theoretical Foundation

Tooling friction directly dictates whether teams actually write tests under deadline pressure. Feathers created CppUnitLite precisely because declaring a CppUnit test in a header, defining it in a .cpp file, and manually registering it in a suite() method broke developer flow. In legacy environments—where builds are already slow and code is intimidating—eliminating test-authoring friction is an asymmetric multiplier.

Equally important is recognizing the complementary roles of unit harnesses (xUnit) and acceptance harnesses (FIT/Fitnesse). Neither replaces the other: acceptance tables capture business-level truth across integrated components, whereas unit harnesses localize bugs to a single class in milliseconds.

### Principles & Heuristics

- **Verify Refactoring Tool Safety Before Relying on It:** Test your IDE or codemod tool against edge cases (base-class name collisions, side-effect ordering, dynamic reflection) before using it on untested code. *(An unsafe automated refactoring silently introduces subtle behavioral changes while giving the programmer false confidence.)*
- **Minimize Test-Creation Friction:** Adopt a lightweight, low-ceremony test runner compatible with your legacy toolchain so adding a new test takes seconds, not minutes. *(High boilerplate in test registration discourages incremental test growth during day-to-day maintenance.)*

### Worked Practical Examples

#### Sanity-Checking an Automated Refactoring Tool Against Hidden Side Effects

- **Scenario:** Before running automated Extract Method or Inline Variable across a legacy Java/TypeScript module without tests, you want to verify whether the tool catches override collisions and impure expressions.
- **Implementation:** Run a 2-minute sandbox check: attempt to extract a method using a name already defined in the superclass, and test extracting an expression that calls a method with a side-effecting counter (alpha++).

```text
class LegacyCounter {
    private int alpha = 0;
    private int getValue() {
        alpha++; // hidden side effect!
        return 12;
    }
    public void process() {
        int x = getValue();
        int y = alpha; // depends on getValue() running BEFORE reading alpha!
        // Reordering or duplicating getValue() during refactoring silently alters y!
    }
}
```

- **Outcome:** Knowing exactly which checks your IDE performs prevents silent semantic corruption during pre-test dependency breaking.

### How to Apply

1. Install a fast xUnit runner suited to your exact language/compiler version (JUnit, Vitest/Jest, pytest, CppUnitLite/Catch2, NUnit/xUnit).
2. Configure a one-keystroke or watch-mode command to run the current test file in under 2 seconds.
3. Run sanity checks on your IDE's Extract Method, Rename, and Extract Interface refactorings before trusting them on uncovered code.
4. Pair xUnit with a separate acceptance/table-driven harness for cross-system workflows.

- **Where to use:** When onboarding onto a legacy repository that currently has no test harness, outdated compilers, or heavy manual QA processes.
- **When to avoid:** Do not spend weeks building a custom testing framework when a battle-tested xUnit port already compiles in your environment.
- **Verification check:** A single dummy failing test compiles, runs, and reports red/green in under 2 seconds from the command line or IDE.

### Engineering Trade-Offs

- **Lightweight minimal test harness (e.g., CppUnitLite) vs. feature-rich heavyweight framework?** Heavy frameworks offer rich matchers and reporting but often fail to compile on archaic legacy compilers or slow down build loops. Minimal harnesses get tests running on day one with zero dependency headaches.
- **IDE AST-verified refactoring vs. LLM-generated code refactoring?** IDE AST refactorings deterministically update all references and check type/override collisions; LLMs are probabilistic and can subtly drop edge cases. Prefer deterministic IDE refactorings for mechanical renames/extractions before tests exist.

### Anti-Patterns & AI-Era Traps

- Blindly running multi-file automated refactors or AI codemods across untested code without inspecting compiler warnings or side-effect ordering.
- LLM Trap: Treating an LLM as a deterministic refactoring tool on uncovered legacy files—LLMs frequently alter subtle null checks, exception types, or evaluation order while claiming 'pure refactor'.

### Big-Picture Connections

- **pragmatic-programmer** (Power of Plain Text, Tool Mastery & Automation): Just as Thomas & Hunt emphasize mastering editors and automated workflows, Feathers shows how low-friction xUnit harnesses and verified refactoring tools unlock daily legacy evolution.
- **ai-engineering** (Evaluation Harnesses & Verification Tooling): Executable specifications (FIT/Fitnesse) anticipate modern dataset-driven evaluation harnesses where domain experts define expected input/output tables executed automatically.

---

## Ch. 23: How Do I Know That I'm Not Breaking Anything?

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 309–318
- **Focus:** Pre-Test Surgical Discipline
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#safe-editing-without-tests

> **Core idea:** Code never fatigues on its own—only human edits break it; before tests exist, keep dependency-breaking incisions ultra-safe through five disciplines: Hyperaware Editing, Single-Goal Editing, Preserve Signatures, Lean on the Compiler, and Pair Programming.

### Section-by-Section Map

- **23.1 · Hyperaware Editing & Single-Goal Editing:** Unlike physical steel or plastic, software never wears out—every fault enters via an edit. Hyperaware Editing means classifying every keystroke consciously as either behavior-preserving (comment, formatting, mechanical rename) or behavior-changing (literal edit, calling a new method). Single-Goal Editing enforces Feathers' mantra: 'Programming is the art of doing one thing at a time.' Never interrupt a refactoring mid-way to fix an unrelated method you just noticed—jot the side task on a notepad, finish your current single goal, verify tests/compile, and only then pick up the next item.
  - Code does not break until someone edits it—every keystroke either changes behavior or preserves it.
  - Single-Goal Editing: write discovered side-tasks on a scratchpad instead of nesting unfinished edits.
  - Doing one thing at a time is empirically faster than heroic multi-threaded firefighting.
- **23.2 · Preserve Signatures, Lean on the Compiler & Pair Programming:** Three mechanical and social safety nets protect uncovered incisions: (1) Preserve Signatures—copy/paste exact parameter lists, types, and names verbatim when extracting or delegating so you eliminate accidental argument-order or type-conversion mistakes; (2) Lean on the Compiler—deliberately alter a declaration (e.g., wrapping globals in a struct or swapping a type to an interface) so compiler errors deterministically point you to every call site, WHILE remembering the compiler's blind spot: inheritance (commenting out a method/field may silently fall back to a superclass definition with zero compiler errors!); and (3) Pair Programming—Feathers insists on pairing during pre-test dependency breaking because 'working in legacy code is surgery, and doctors never operate alone.'
  - Preserve Signatures: cut/copy/paste exact signatures verbatim during pre-test dependency breaks.
  - Lean on the Compiler: break a declaration intentionally, fix every compile error—but ALWAYS check inheritance/overriding/shadowing manually!
  - Pair Programming provides a live second pair of eyes during uncovered surgery.

### Theoretical Foundation

Chapter 23 directly answers the skeptic's biggest question about the Legacy Code Dilemma: 'If Chapter 25 techniques are performed BEFORE tests exist, why won't they introduce bugs?' The answer is stacking five orthogonal error-reduction layers—single-goal focus, keystroke awareness, verbatim signature copying, deterministic compiler type-checking, and real-time pair review—reducing pre-test defect probability to near zero.

Recognizing the inheritance blind spot in 'Lean on the Compiler' separates seasoned engineers from novices: static type systems catch missing symbols brilliantly, but silently resolve shadowed fields and overridden methods to parent classes unless you explicitly inspect the hierarchy.

### Principles & Heuristics

- **Do One Thing at a Time & Verify Before Switching:** Capture newly discovered cleanups on a scratchpad rather than stacking nested edits before the current edit compiles and passes tests. *(Unfinished multi-goal edits erase error localization and routinely consume 75% of a session untangling self-inflicted breakage.)*
- **Know the Inheritance Blind Spot of Lean on the Compiler:** Never assume zero compiler errors after removing/renaming a member proves it is unused—explicitly check superclasses and subclasses for overriding or field shadowing. *(In OO languages, removing a subclass member silently exposes an inherited superclass member with the exact same name.)*

### Worked Practical Examples

#### Lean on the Compiler + Preserve Signatures During Encapsulate Global References

- **Scenario:** Two global variables `domestic_exchange_rate` and `foreign_exchange_rate` are referenced across 18 C++ files without tests.
- **Implementation:** Move both declarations verbatim (Preserve Signatures) into `struct Exchange { double domestic_exchange_rate; double foreign_exchange_rate; };` with global instance `Exchange exchange;`, compile immediately, and jump from error to error prefixing `exchange.` with a pair partner watching.

```text
// Step 1: Alter declaration intentionally (zero logic edits!)
struct Exchange {
    double domestic_exchange_rate;
    double foreign_exchange_rate;
};
extern Exchange exchange;
// Step 2: Compile -> compiler lists all 18 sites deterministically!
// total = domestic_exchange_rate * shares;  -->  total = exchange.domestic_exchange_rate * shares;
```

- **Outcome:** All 18 sites update mechanically with compiler proof and zero behavioral drift.

### How to Apply

1. Keep a visible scratchpad next to you; enforce Single-Goal Editing by parking side ideas immediately.
2. Before every keystroke in uncovered code, verify whether the edit is strictly behavior-preserving.
3. Use Preserve Signatures (copy/paste exact parameter lists) when delegating or extracting seams.
4. Use Lean on the Compiler (deliberate declaration change -> fix compiler errors), checking superclasses/subclasses for inheritance/shadowing blind spots.
5. Pair with another engineer (or perform an explicit line-by-line diff audit with a human reviewer) on every pre-test dependency break.

- **Where to use:** Every Chapter 25 dependency-breaking edit performed BEFORE unit tests cover the target code.
- **When to avoid:** Do not use Lean on the Compiler blindly in dynamically typed languages (Python/JS/Ruby without strict typecheckers) or in huge slow-building C++ trees where search + incremental firewalls are needed first.
- **Verification check:** Review `git diff`: every single changed line belongs to ONE mechanical goal, preserves exact types/signatures, and compiles with zero warnings.

### Engineering Trade-Offs

- **Preserve Signatures verbatim vs. 'improving' parameter names/types during pre-test extraction?** Improving signatures mid-incision introduces subtle type narrowing, swapped arguments, or missed defaults. Preserve exact signatures until characterization tests turn green, then clean up signatures freely.
- **Solo pre-test edits vs. Pair Programming on risky legacy incisions?** Solo editing feels cheaper on paper, but one missed side effect or shadowing bug in uncovered legacy code can trigger a costly production outage. Pairing catches blind spots in real time and spreads legacy knowledge.

### Anti-Patterns & AI-Era Traps

- Turning a 5-minute dependency break into a 3-hour multi-goal cleanup spree across 14 unrelated files without tests.
- LLM Trap: Letting an AI agent run unchecked multi-file 'refactor + feature + cleanup' edits on an untested legacy repo—violating Hyperaware Editing, Single-Goal Editing, and Preserve Signatures simultaneously.

### Big-Picture Connections

- **pragmatic-programmer** (Programming Deliberately & Small Reversible Steps): Hyperaware Editing and Single-Goal Editing operationalize 'Avoid Programming by Coincidence' at the individual keystroke level.

---

## Ch. 25: Dependency-Breaking Techniques (All 24 Techniques)

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** III · Dependency-Breaking Techniques
- **Pages:** pp. 325–414
- **Focus:** Complete 24-Technique Catalog
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#dependency-breaking-techniques

> **Core idea:** Twenty-four conservative, behavior-preserving refactorings specifically designed to be performed BEFORE unit tests exist—creating seams, decoupling constructors, isolating globals/statics, and enabling fast Sensing and Separation across OO, C++, C, and dynamic languages.

### Section-by-Section Map

- **25.1 · Parameter & Interface Techniques (1–5): Adapt Parameter, Extract Interface, Extract Implementer, Parameterize Constructor, Parameterize Method, Primitivize Parameter:** Six parameter/contract decoupling techniques: (1) **Adapt Parameter** (p. 326): wrap a sealed/hard-to-fake parameter (e.g., `HttpServletRequest`) in a thin custom interface (`ParameterSource`)—note: alters signature, check all callers; (2) **Extract Implementer** (p. 356): copy concrete class to `Production*`, convert original class into a pure interface keeping clients untouched (avoid on deep hierarchies where Extract Interface is simpler); (3) **Extract Interface** (p. 362): one of the safest techniques—create a new interface containing only methods needed by the SUT, implement it on the concrete class and a Fake, letting the compiler guide method additions; (4) **Parameterize Constructor** (p. 379): externalize hidden `new Collaborator()` creation into a new constructor parameter while keeping the old zero-arg constructor delegating to it so callers need 0 edits; (5) **Parameterize Method** (p. 383): externalize an object created inside a method via a new overloaded method accepting the object while the original forwards to it; (6) **Primitivize Parameter** (p. 385): last-resort tactic building a free function operating on plain primitives/arrays when a domain class has horrific transitive build dependencies—temporary bridge toward Sprout Class.
  - Extract Interface & Parameterize Constructor/Method are the safest everyday OO dependency breakers because compilers verify every touchpoint.
  - Adapt Parameter handles sealed/final framework parameters (`HttpServletRequest`, `HttpFileCollection`) when Extract Interface is impossible.
  - Extract Implementer preserves the original class name for interfaces; Primitivize Parameter is strictly a temporary last resort.
- **25.2 · Subclassing & Override Seam Techniques: Subclass and Override Method, Extract and Override Call, Extract and Override Factory Method, Extract and Override Getter, Supersede Instance Variable:** Five core inheritance/override techniques: (7) **Subclass and Override Method** (p. 401): the foundational OO technique—make a problematic method `protected`/`virtual` (non-`final`), create `Testing<Class>` overriding it to nullify side effects or sense calls; (8) **Extract and Override Call** (p. 348): isolate a single offending call (often static/global) into a small overridable method and override it in a testing subclass; (9) **Extract and Override Factory Method** (p. 350): extract hidden `new` construction inside a constructor into a `protected` factory method overridden in tests—works in Java/C#, NOT in C++ constructors (no virtual dispatch during C++ construction); (10) **Extract and Override Getter** (p. 352): C++-friendly workaround for constructors—initialize field to `null`, create a virtual lazy getter creating the collaborator on first use, replace field accesses with getter calls, and override the getter in tests (watch C++ object lifetimes/delete); (11) **Supersede Instance Variable** (p. 404): add a test-only `supersedeX()` setter to replace a collaborator created by a Construction Blob after construction (watch C++ `delete` / destructor side effects and never call in production).
  - Subclass and Override Method is the core pattern powering Extract & Override Call, Factory Method, and Getter.
  - C++ rule: never use Extract & Override Factory Method inside constructors—use Extract & Override Getter or Supersede Instance Variable instead.
  - Use Extract & Override Call for 1 bad call; use Extract & Override Getter when many methods on the same collaborator are problematic.
- **25.3 · Global, Static & Singleton Breakers: Encapsulate Global References, Introduce Static Setter, Replace Global Reference with Getter, Introduce Instance Delegator, Expose Static Method:** Five techniques neutralizing global/static cling: (12) **Encapsulate Global References** (p. 339): group scattered global variables and functions into a new class (e.g., `AGGController`), instantiate one global object, Lean on the Compiler to prefix all references, then parameterize or stub it; (13) **Introduce Static Setter** (p. 372): add `setTestingInstance()` (and relax private constructor to `protected`) on a Singleton so tests inject a fake subclass—always restore in `tearDown()`; (14) **Replace Global Reference with Getter** (p. 399): wrap direct global/Singleton calls (`Inventory.getInventory()`) in a `protected` getter on the consuming class and override it in a testing subclass—localized to one class without exposing global setters; (15) **Introduce Instance Delegator** (p. 369): break 'static cling' on utility classes (`BankingServices.updateAccountBalance`) by adding an instance method delegating to the static method and passing an instance into callers so an Object Seam appears; (16) **Expose Static Method** (p. 345): when a class cannot be instantiated at all but a target method uses zero instance state, make it `public static` (preserving exact signature) and test it directly without constructing the class.
  - Replace Global Reference with Getter keeps test overrides local to one class; Introduce Static Setter swaps a Singleton globally across a cluster.
  - Introduce Instance Delegator defeats 'static cling'; Expose Static Method bypasses impossible constructors for stateless methods.
- **25.4 · Class-Restructuring Techniques: Break Out Method Object, Pull Up Feature, Push Down Dependency:** Three structural separation techniques when a whole class or monster method resists instantiation: (17) **Break Out Method Object** (p. 330): move a monster method (e.g., `GDIBrush::draw`) into a brand-new class (`Renderer`) whose constructor takes the original parameters and a host interface (`PointRenderer`), converting tangled locals into testable fields so the original host merely delegates (`Renderer(this, ...).draw()`); (18) **Pull Up Feature** (p. 388): when a cluster of methods you need to test (`Scheduler.getDeadtime()`) does NOT touch the class's bad DB/UI dependencies, pull that clean cluster up into a new abstract superclass (`SchedulingServices`) and instantiate a tiny testing subclass of the superclass completely free of the bad dependencies; (19) **Push Down Dependency** (p. 392): the exact inverse of Pull Up Feature—when the original class is mostly clean except for a few nasty platform/UI dependencies, make the original class abstract and push the offending dependencies down into a concrete production subclass (`WindowsOffMarketTradeValidator`), letting tests subclass the clean abstract parent directly.
  - Pull Up Feature lifts clean methods UP away from messy dependencies; Push Down Dependency pushes messy dependencies DOWN away from clean logic.
  - Break Out Method Object turns an untestable monster method into a dedicated, independently instantiable object.
- **25.5 · Link, Build, C/C++ & Dynamic-Language Techniques: Definition Completion, Link Substitution, Replace Function with Function Pointer, Template Redefinition, Text Redefinition:** Five specialized non-virtual / compile-link-runtime techniques: (20) **Definition Completion** (p. 337): in C/C++, include a class header in a dedicated test executable (excluding its real `.cpp`) and write stub method definitions directly in the test file—last resort due to duplicate definition maintenance; (21) **Link Substitution** (p. 377): swap out entire libraries or classes at link time (C/C++ linker) or classpath/module-resolution time (Java CLASSPATH) with fake implementations—great for pervasive external libraries; (22) **Replace Function with Function Pointer** (p. 396): in procedural C, replace direct calls to a troublesome function (`db_store`) with calls through an initialized global/struct function pointer (`void (*db_store_ptr)(...) = db_store`) so tests swap fakes at runtime; (23) **Template Redefinition** (p. 408): in C++ when virtual overhead or massive class dependencies block subclassing, turn the class into a template (`AsyncReceptionPortImpl<T>`) parameterized by the dependency type and `typedef AsyncReceptionPortImpl<Socket> AsyncReceptionPort;` so production callers need 0 edits while tests instantiate `AsyncReceptionPortImpl<FakeSocket>`; (24) **Text Redefinition** (p. 412): in interpreted/open-class languages like Ruby (or C/C++ preprocessor macros), reopen the class inside the test file and redefine just the offending method (e.g., `def report_deposit(value); end`)—beware process-wide persistence across subsequent tests!
  - Template Redefinition gives zero-overhead compile-time seams in C++ with zero caller edits via `typedef`.
  - Replace Function with Function Pointer brings explicit runtime seams to plain C.
  - Definition Completion, Link Substitution, and Text Redefinition require care for global test-process state or duplicate stub maintenance.

### Theoretical Foundation

Unlike Martin Fowler's classic refactorings—which assume an existing test suite—Feathers engineered every one of Chapter 25's 24 techniques to be executed safely BEFORE tests exist. Each step sequence is deliberately ordered to maximize compiler verification, preserve existing call sites, and minimize editing windows where silent behavioral bugs could slip in.

Some of these techniques intentionally make code look slightly awkward for a brief period (`Expose Static Method`, `Supersede Instance Variable`, `Primitivize Parameter`, `Introduce Static Setter`). That is by design: suspend aesthetic perfection to open the surgical seam, lock behavior under fast unit tests, and then refactor the temporary scar into clean design.

### Principles & Heuristics

- **Pick the Most Compiler-Verified, Least Invasive Breaker That Unlocks the Harness:** Prefer low-risk Object Seam techniques (Extract Interface, Parameterize Constructor/Method, Subclass & Override Method) before resorting to higher-maintenance breakers (Primitivize Parameter, Definition Completion, Text Redefinition). *(Minimizes pre-test error probability while leaving behind cleaner long-term seams.)*

### Inspected Diagrams & Visual Models

#### Figure 25.1 (p. 357) — GDIBrush After Break Out Method Object (Renderer + PointRenderer Interface)

- **What it shows:** UML diagram (PDF p. 357) showing `GDIBrush` implementing newly extracted `<<interface>> PointRenderer { +drawPoint(x, y, color) }`, while `GDIBrush::draw()` creates and invokes `Renderer(PointRenderer*, renderingRoots, colors, selection)` which holds all monster-method locals as testable fields and calls back `pointRenderer->drawPoint(...)`.
- **Key insight:** Break Out Method Object + Extract Interface lets you unit-test a massive graphics rendering method (`Renderer`) in total isolation from Windows GDI by passing a `FakePointRenderer`.

```text
        +--------------------------------------+
        |     <<interface>> PointRenderer      |
        | + drawPoint(x, y, color)             |
        +--------------------------------------+
                ^                      ^
           implements                uses
                |                      |
        +---------------+      +-----------------------+
        |   GDIBrush    |----->|       Renderer        |
        | + draw(...)   |      | + Renderer(pr, ...)   |
        | + drawPoint() |      | + draw() [TESTABLE!]  |
        +---------------+      +-----------------------+
```

#### Figures 25.2–25.4 & 25.6 (p. 382) — Extract Implementer in a Hierarchy (ModelNode) & Subclass-and-Override Superposition (TestingAccount)

- **What it shows:** Figs 25.2–25.4 (PDF pp. 382–384) trace applying Extract Implementer to `Node -> ModelNode -> LinkageNode`, inserting `ProductionNode` and `ProductionModelNode`—demonstrating why Extract Interface is simpler inside deep hierarchies. Fig 25.6 (PDF p. 426) illustrates the classic 'paper view' of Subclass and Override Method: `TestingAccount` visually superimposed over `Account` masking out just `logDeposit()` while leaving `deposit()` intact.
- **Key insight:** Visualize Subclass and Override Method as sliding a tiny paper patch over just the one offending method of a class while exercising every surrounding line unchanged.

```text
Fig 25.6 ('Paper View' of Subclass & Override Method):
  +----------------------------------------+
  | class Account {                        |
  |   void deposit(int v) {                |
  |     balance += v;                      |
  |     logDeposit(date, v); --+           |
  |   }                        |           |
  +----------------------------|-----------+
          +--------------------v-------------------------+
          | class TestingAccount extends Account {       |
          |   protected void logDeposit(Date d, int v){} | <-- Masks ONLY I/O!
          | }                                            |
          +----------------------------------------------+
```

### Worked Practical Examples

#### Zero-Overhead C++ Template Redefinition Preserving All Production Callers

- **Scenario:** A performance-critical C++ `AsyncReceptionPort` class holds a concrete `Socket` member and cannot afford virtual call overhead or changing 50 production callers.
- **Implementation:** Rename the class to `template<typename T> class AsyncReceptionPortImpl`, replace `Socket` with `T`, and add `typedef AsyncReceptionPortImpl<Socket> AsyncReceptionPort;`. Production compiles identically with zero overhead; unit tests instantiate `AsyncReceptionPortImpl<FakeSocket>`.

```text
template<typename SocketType>
class AsyncReceptionPortImpl {
    SocketType socket;
public:
    void run() { /* uses socket directly with zero vtable overhead! */ }
};
typedef AsyncReceptionPortImpl<RealSocket> AsyncReceptionPort; // 0 caller edits!

// In unit test:
AsyncReceptionPortImpl<FakeSocket> port;
port.run();
```

- **Outcome:** Zero runtime overhead, zero production caller edits, and instant in-memory unit testing of socket protocol logic.

### How to Apply

1. Identify the exact obstacle (parameter, constructor blob, singleton, static cling, monster method, C global, sealed framework type).
2. Consult the 24-technique matrix below and select the lowest-risk technique matching your language and seam type.
3. Apply Chapter 23 safeguards (Single-Goal Editing, Preserve Signatures, Lean on the Compiler, Pair Programming) during the edit.
4. Compile and write your first instantiation + characterization tests immediately.
5. Once tests pass, evaluate whether any temporary surgical scar (`Supersede`, `Static Setter`, `Primitivize`) should be healed with a cleaner design.

- **Where to use:** Every time Step 3 ('Break Dependencies') of the Legacy Code Change Algorithm encounters an untestable class, method, global, or library.
- **When to avoid:** Do not apply ugly last-resort breakers (`Definition Completion`, `Primitivize Parameter`, `Text Redefinition`) when clean Object Seams (`Extract Interface`, `Parameterize Constructor`) already work.
- **Verification check:** The chosen technique compiles cleanly, preserves 100% of production caller behavior, and unlocks a fast (<10ms) passing unit test.

### Engineering Trade-Offs

- **Constructor/Method Injection (`Parameterize Constructor`/`Extract Interface`) vs. Testing Subclass (`Subclass & Override`/`Extract & Override Call`)?** Injection improves production design permanently and encourages composition, whereas Subclass & Override is often faster when touching complex constructors or single static calls—and remember C++ forbids virtual overrides inside constructors.
- **Global seam (`Introduce Static Setter`, `Link Substitution`) vs. localized seam (`Replace Global Reference with Getter`)?** Global seams cover many classes calling the same Singleton/library at once, but risk cross-test leakage if not reset in `tearDown()`. Localized getters keep test overrides isolated to one class cleanly.

### Master Catalog of All 24 Dependency-Breaking Techniques (Chapter 25)

| # & Technique (Book Page) | Core Mechanism | When to Use | Risk / Language Watch-Out |
| --- | --- | --- | --- |
| 1. Adapt Parameter (p. 326) | Wrap hard-to-fake parameter in thin custom interface | Sealed/final framework params (HttpServletRequest) | Changes signature — check every caller with compiler |
| 2. Break Out Method Object (p. 330) | Move monster method into new class; locals become fields | Long method with many locals / hard-to-instantiate host | Requires passing host interface if method calls host helpers |
| 3. Definition Completion (p. 337) | Include C/C++ header in test binary; write stub definitions | Extreme C/C++ include/link nightmares (last resort) | Needs separate test executable; duplicate definitions rot |
| 4. Encapsulate Global References (p. 339) | Wrap scattered globals/functions in a class + global instance | C/C++ code riddled with global variables & functions | Lean on Compiler to update sites; check name collisions |
| 5. Expose Static Method (p. 345) | Make stateless method public static preserving signature | Host class impossible to construct; method uses 0 fields | Bypasses object design temporarily; watch static cling later |
| 6. Extract and Override Call (p. 348) | Extract 1 offending call into protected virtual method + override | Single static/global/I/O call inside a method | Low risk; verify extracted name doesn't collide with superclass |
| 7. Extract and Override Factory Method (p. 350) | Extract hidden `new` in constructor into protected factory | Hidden dependency/blob in Java or C# constructor | FORBIDDEN in C++ constructors (no virtual dispatch there!) |
| 8. Extract and Override Getter (p. 352) | Lazy virtual getter initializes field; override in test | C++ constructors or collaborator with many bad methods | Ensure all accesses use getter; watch C++ delete/lifetimes |
| 9. Extract Implementer (p. 356) | Turn concrete class into interface; move body to Production* | Existing class name is ideal for interface; wide build firewall | Awkward inside deep hierarchies (prefer Extract Interface there) |
| 10. Extract Interface (p. 362) | Create new interface with needed methods; implement + fake | Default safest OO breaker for concrete collaborators | Very low risk (compiler-checked); avoid parallel hierarchies |
| 11. Introduce Instance Delegator (p. 369) | Add instance method forwarding to static utility method | Breaking 'static cling' on static utility classes | Pass instance to callers via Lean on Compiler; looks odd at first |
| 12. Introduce Static Setter (p. 372) | Add setTestingInstance() + protected ctor on Singleton | Global Singleton blocking multiple classes under test | MUST reset static instance in tearDown() to avoid flaky tests |
| 13. Link Substitution (p. 377) | Link/load fake library or test CLASSPATH instead of prod | Pervasive C/C++/Java third-party or graphics/OS libraries | Enabling point hidden in build/Makefile — make diff obvious |
| 14. Parameterize Constructor (p. 379) | Pass hidden dependency into overloaded ctor; old ctor delegates | Hidden `new Collaborator()` inside constructor | Very safe — 0 production caller edits needed |
| 15. Parameterize Method (p. 383) | Pass locally created object via overloaded method; old delegates | Method creates a troublesome dependency inline | Very safe — preserves existing method signature & callers |
| 16. Primitivize Parameter (p. 385) | Write tested free function on primitives; delegate from class | Back-against-the-wall horrific domain build dependencies | Poor design scar (exposes internals) — temporary bridge only |
| 17. Pull Up Feature (p. 388) | Lift clean methods/fields into abstract superclass; subclass in test | Target feature cluster doesn't touch class's bad dependencies | Check overridden methods and field visibility when lifting |
| 18. Push Down Dependency (p. 392) | Make class abstract; push bad platform/UI deps to prod subclass | Mostly clean class tainted by a few platform/UI dependencies | Update production instantiation sites to concrete subclass |
| 19. Replace Function with Function Pointer (p. 396) | Call external C function via swappable function pointer | Procedural C code needing runtime-swappable fakes | Tiny structural edit; much cleaner than pervasive macros |
| 20. Replace Global Reference with Getter (p. 399) | Wrap global/Singleton access in protected getter + override | Localizing Singleton substitution to one class under test | Keep Singleton ctor protected if subclassing it for Fake |
| 21. Subclass and Override Method (p. 401) | Make method protected/virtual; override in Testing<Class> | Core OO technique for nullifying side effects or sensing | Ensure overridden method isn't the behavior you actually want to test |
| 22. Supersede Instance Variable (p. 404) | Add test-only setter swapping field after constructor runs | C++ Construction Blobs where Factory Method can't run | Watch C++ delete/destructors; never call setter in production |
| 23. Template Redefinition (p. 408) | Templatize C++ class on dep type; typedef original name | C++ classes blocking virtual overhead or caller edits | Moves bodies into headers (increases compile coupling slightly) |
| 24. Text Redefinition (p. 412) | Reopen class in Ruby/dynamic test file (or C macro) & redefine | Dynamic languages (Ruby/Python/JS) or C preprocessing seams | Persists across entire test process unless restored/isolated! |

### Anti-Patterns & AI-Era Traps

- Using `Extract and Override Factory Method` inside a C++ constructor—silently calling the base class factory instead of the testing subclass override.
- LLM Trap: Defaulting to `Text Redefinition` / global module monkey-patching on every test in TypeScript/Python when `Parameterize Constructor` or `Extract Interface` takes 5 lines and fixes the architecture permanently.

### Big-Picture Connections

- **pragmatic-programmer** (Decoupling, Reversibility & Tool Mastery): Chapter 25's 24 surgical moves form the mechanical bridge from tightly coupled legacy code back to Pragmatic decoupled, testable architecture.
- **fundamentos-arq** (Evolutionary Modularity & Dependency Inversion): Techniques like Extract Implementer, Extract Interface, Pull Up Feature, and Push Down Dependency directly enact Dependency Inversion at class and module boundaries.

