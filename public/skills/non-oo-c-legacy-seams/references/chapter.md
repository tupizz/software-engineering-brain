# Reference Chapters for `non-oo-c-legacy-seams`

## Ch. 4: The Seam Model

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** I · The Mechanics of Change
- **Pages:** pp. 29–44
- **Focus:** Seams & Enabling Points
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#the-seam-model

> **Core idea:** Stop viewing software as a monolithic sheet of text; view it as a structure containing Seams—places where you can alter behavior without editing in that place—each controlled by an Enabling Point across Preprocessing, Link, or Object boundaries.

### Section-by-Section Map

- **4.1 · Beyond 'A Huge Sheet of Text' — Defining Seams and Enabling Points:** Treating a program as a static sheet of text makes changing behavior feel like editing raw prose—risky and invasive. Feathers introduces two foundational concepts: a Seam ('a place where you can alter behavior in your program without editing in that place') and an Enabling Point ('the place where you can make the decision to use one behavior or another'). Recognizing existing seams lets you divert nasty dependencies (like global PostReceiveError calls) with minimal or zero edits to sensitive code.
  - Seam: where behavior changes without editing that exact line of code.
  - Enabling Point: where the switch between production and test behavior is actually selected.
  - Every seam MUST have an enabling point—without an enabling point, a call site is NOT a seam.
- **4.2 · Preprocessing Seams:** In languages with a macro preprocessor (notably C and C++), text transformation occurs before compilation. By inserting a targeted #include (e.g., localdefs.h) and conditionally defining macros under #ifdef TESTING, calls like db_update(...) can be redirected to sensing variables without modifying the core function body. The enabling point is the compiler flag or #define switch (e.g., -DTESTING).
  - Available in C/C++ (and macro-enabled ecosystems); alters code before the compiler parses it.
  - Enabling point lives in build flags (-DTESTING) or test-specific header definitions.
  - Powerful for pervasive legacy C dependencies, but opaque—reserve for cases where cleaner seams are unavailable.
- **4.3 · Link Seams:** Compiled languages resolve external symbol names across translation units during linking (C/C++ static/dynamic linkers) or class loading (Java CLASSPATH, .NET assemblies, Node module resolution). A Link Seam substitutes an alternative stub/fake library at link or classpath time so calls to graphics or OS libraries execute test doubles instead. The enabling point sits outside the source text—in the Makefile, linker command, or test classpath.
  - Works in both compiled (C/C++ linkers) and managed (Java CLASSPATH / dynamic loaders) languages.
  - Especially effective for 'tell-only' APIs like graphics libraries where stubs can ignore calls or append to a sensing queue.
  - Because the enabling point lives outside source files, always make test vs. production build differences glaringly obvious.
- **4.4 · Object Seams:** In object-oriented languages, a polymorphic call like cell.Recalculate() does not statically fix which method executes—making it an Object Seam provided an enabling point exists (such as passing cell as a parameter or overriding a protected method in a testing subclass). Crucially, instantiating new FormulaCell() directly inside the same method destroys the enabling point, so cell.Recalculate() is NOT a seam until construction is decoupled.
  - Object Seams are the preferred default in OO languages because their enabling points are explicit in code.
  - Not every method call in OO code is a seam: inline 'new ConcreteClass()' kills the enabling point.
  - Making a helper method protected (or injecting via parameter/constructor) creates a clean Object Seam.

### Theoretical Foundation

The Seam Model is Feathers' single most portable mental model: it transfers seamlessly across C, C++, Java, C#, TypeScript, Python, Go, and Rust because every language executes through compilation/preprocessing, module/link resolution, and runtime dispatch stages. Whenever you feel trapped by a 'untestable' dependency, ask which stage resolves that call and where its enabling point lives.

Explicitness is the deciding criterion among seam types. Object seams place the enabling point directly inside the test code (passing a fake or instantiating a testing subclass), making tests self-documenting and safe to maintain. Link and preprocessing seams hide the enabling point in build scripts, classpaths, or compiler flags; they are invaluable lifesavers for pervasive C/C++ legacy dependencies, but overuse creates mysterious 'action at a distance' test suites.

### Principles & Heuristics

- **Prefer Object Seams Over Link and Preprocessing Seams:** Default to Object Seams in OO languages; reserve Link and Preprocessing Seams for pervasive, low-level, or non-OO dependencies where object-level interception is impractical. *(Object seams keep the enabling point visible inside each unit test, preventing hidden build-configuration coupling.)*
- **Verify the Enabling Point Exists:** A polymorphic call site is only a usable seam if test code can actually control which implementation reaches that call site. *(Inline concrete construction ('new Foo()') or static/final calls eliminate the enabling point even when interfaces exist.)*

### Inspected Diagrams & Visual Models

#### Figure 4.1 (p. 64) — Cell Hierarchy Illustrating Object Seams and Enabling Points

- **What it shows:** UML diagram (PDF p. 64) of abstract base class Cell { +Recalculate() } with two concrete subclasses ValueCell and FormulaCell. Below it, Feathers contrasts an inline 'Cell cell = new FormulaCell(...); cell.Recalculate();' (NOT a seam because there is no enabling point) against accepting Cell as a parameter (IS an object seam whose enabling point is the caller).
- **Key insight:** Polymorphism alone does not create a seam; decoupling object creation from object usage is what creates the enabling point.

```text
              +--------------------+
              |   {abstract} Cell  |
              | + Recalculate()    |
              +--------------------+
                        ^
           +------------+------------+
   +---------------+         +---------------+
   |   ValueCell   |         |  FormulaCell  |
   | +Recalculate()|         | +Recalculate()|
   +---------------+         +---------------+

NO SEAM (inline new):               OBJECT SEAM (injected):
  Cell c = new FormulaCell();         void build(Cell c) {  <-- Enabling Point
  c.Recalculate(); // locked!           c.Recalculate();    <-- Seam!
                                      }
```

### Worked Practical Examples

#### Three Seams on the Exact Same Call: CAsyncSslRec::Init()

- **Scenario:** CAsyncSslRec::Init() calls a global function PostReceiveError(SOCKETCALLBACK, SSL_FAILURE) that triggers a painful external subsystem during unit tests.
- **Implementation:** Compare all three seams at that exact call site without touching the Init() line: (1) Object Seam—add a virtual member PostReceiveError delegating to ::PostReceiveError and override it in TestingAsyncSslRec; (2) Link Seam—link tests against a fake .o/.lib defining an empty PostReceiveError; (3) Preprocessing Seam—#include a test header redefining PostReceiveError as a macro under #ifdef TESTING.

```text
// Option A (Preferred Object Seam — explicit in test code):
class CAsyncSslRec {
protected:
    virtual void PostReceiveError(UINT type, UINT code) {
        ::PostReceiveError(type, code); // preserves production call
    }
};
class TestingAsyncSslRec : public CAsyncSslRec {
protected:
    void PostReceiveError(UINT, UINT) override { /* record for sensing */ }
};

// Option B (Preprocessing Seam in C/C++):
#ifdef TESTING
#define PostReceiveError(t, c) record_error((t), (c))
#endif
```

- **Outcome:** CAsyncSslRec::Init() executes completely in tests without triggering the external subsystem and without editing the body of Init().

### How to Apply

1. Locate the exact problematic call inside the target method.
2. Check whether an Object Seam already exists (parameter, field, virtual/protected method) and verify its enabling point.
3. If no Object Seam exists in OO code, create one conservatively (Extract & Override Call, Parameterize Constructor, Extract Interface).
4. If working in C/procedural or across pervasive third-party calls, evaluate Link Seams (test linker/module substitution) or Preprocessing Seams (#ifdef TESTING).
5. Document Link/Preprocessing enabling points clearly in build scripts so future maintainers see how test builds diverge from production.

- **Where to use:** Any language or runtime when isolating untestable dependencies (global functions, singletons, OS APIs, static calls, third-party SDKs) for unit testing.
- **When to avoid:** Avoid introducing Preprocessing or Link Seams in modern OO/FP codebases when a simple dependency injection or Object Seam solves the problem transparently.
- **Verification check:** You can explicitly name both the Seam (exact line where behavior diverts) and the Enabling Point (exact test line, build flag, or linker target controlling it).

### Engineering Trade-Offs

- **Zero-edit Link Seam vs. minimal-edit Object Seam?** Link seams touch zero production source lines, making them great when you cannot modify vendor or fragile C files, but they hide test wiring in build scripts and apply globally across the test binary. Object seams require a tiny safe edit but keep each test isolated and readable.
- **Preprocessing macro seams vs. function-pointer seams in C?** Macros require almost no structural change and work with existing call syntax, yet cause obscure preprocessor bugs and force recompilation per test configuration. Function pointers make enabling points explicit at runtime at the cost of a small structural refactor.

### Comparison of the Three Seam Types in Feathers' Seam Model

| Seam Type | Mechanism | Enabling Point | Explicitness & Maintenance | Best Use Case |
| --- | --- | --- | --- | --- |
| Object Seam | Polymorphic dispatch / virtual override / injected interface | Inside test code (constructor arg, setter, or test subclass) | High — explicit per test, easy to understand and refactor | Default choice in Java, C#, C++, TypeScript, Python, Ruby |
| Link Seam | Alternative object file, library, CLASSPATH, or module resolver | Outside source code (Makefile, linker flags, test classpath/bundler) | Medium-Low — hidden in build config; applies process-wide | Pervasive C/C++ libraries, graphics/OS APIs, static vendor jars |
| Preprocessing Seam | Macro redefinition (#define) or conditional #include before compile | Compiler flags (-DTESTING) or test header definitions | Low — text substitution risks subtle macro bugs and split builds | Legacy C/C++ code with deeply embedded global functions or macros |

### Anti-Patterns & AI-Era Traps

- Sprinkling #ifdef TESTING blocks throughout production business logic instead of isolating a single clean seam header or object boundary.
- LLM Trap: Using invasive runtime monkey-patching (like global module mocks in Jest/Vitest/Python unittest.mock) on every test when a clean constructor parameter (Object Seam) would decouple the design permanently.

### Big-Picture Connections

- **arch-hard-parts** (Component Decomposition & Bounded Context Seams): Code-level seams scale up directly to architectural seams—identifying clean interception boundaries is the exact prerequisite for extracting services from a monolith safely.
- **pragmatic-programmer** (Decoupling & Flexible Architecture): Object seams embody Dependency Inversion and Shy Code, ensuring modules interact through substitutable contracts rather than concrete peers.

---

## Ch. 19: My Project Is Not Object Oriented. How Do I Make Safe Changes?

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 231–244
- **Focus:** Procedural & C Legacy Seams
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#non-oo-legacy-code

> **Core idea:** Procedural languages like C lack native Object Seams, but you can still test safely by finding Pinch Points, exploiting Link Seams, Preprocessing Seams (`#ifdef TESTING` + separate `.tst` includes), and Function Pointers—or incrementally wrapping global functions as objects when migrating C toward C++.

### Section-by-Section Map

- **19.1 · Easy vs. Hard Procedural Cases: Link Seams & Preprocessing Seams:** Pure C functions operating on passed structs (like Linux kernel `set_writetime(struct buffer_head *buf, int flag)`) are easy to unit test directly. Hard cases—like `scan_packets()` calling an external `ksr_notify()` library routine—require non-OO seams: (1) Link Seams (linking tests against a fake stub object file defining `ksr_notify`), or (2) Preprocessing Seams (`#include "scannertestdefs.h"` redefining `ksr_notify` under `#ifdef TESTING` and `#include "testscanner.tst"` at the bottom to keep tests out of the production `.c` file cleanly).
  - Start at a Pinch Point in procedural systems to cover larger swaths with fewer non-OO seam incisions.
  - Use Link Seams (stub `.o` libraries) or Preprocessing Seams (`#ifdef TESTING` via dedicated header/test includes) to intercept external C calls.
  - Separate `#include "testscanner.tst"` keeps production C files readable while allowing tests to access `static` file-scoped functions.
- **19.2 · Adding New Behavior in C & Function Pointer Seams:** When adding new behavior to procedural C code, apply Sprout-style design: write clean, self-contained new functions taking plain data structs and callbacks/function pointers rather than hard-coding external I/O calls. Replace Function with Function Pointer creates a runtime-swappable seam inside C structs or globals (`void (*notify)(int, struct rnode_packet*)`) so unit tests can inject fake handlers without recompiling macros or swapping linker archives.
  - Write new C behavior in decoupled functions accepting data structs and function pointers.
  - Function pointers provide explicit runtime seams in plain C—analogous to single-method interfaces in OO.
- **19.3 · Taking Advantage of Object Orientation ('It's All Object Oriented'):** Feathers offers a revelatory insight: every procedural C program is ALREADY object-oriented—it just tragically has only ONE giant object (`class program`). When a procedural language has an OO successor (like compiling C under C++), you can mechanically apply Encapsulate Global References (wrapping `extern "C" ksr_notify` in `ResultNotifier` with `virtual void ksr_notify(...)`, declaring `globalResultNotifier`, letting compiler errors guide call-site updates, and then injecting `ResultNotifier&` into a `Scanner` class). Unlike Link/Preprocessing seams, Object Seams actively improve long-term design.
  - A procedural program with 100 global functions is structurally identical to a single god-object class `program`.
  - When C -> C++ migration is available, Encapsulate Global References turns C functions into explicit Object Seams safely via compiler errors.
  - Link and Preprocessing seams get C under test, but only modularization/Object seams improve design over time.

### Theoretical Foundation

Procedural legacy systems (C, COBOL, embedded firmware, legacy PHP/Perl scripts) suffer acutely from the Legacy Code Dilemma because direct function calls bind symbols statically at compile/link time. Rather than surrendering to Edit-and-Pray, Feathers layers three practical escape valves: Preprocessing Seams for zero-architecture surgical interception, Link Seams for whole-library substitution, and Function Pointers (or incremental C++ object wrapping) to evolve lasting modular seams.

Feathers' observation that 'every procedural program is already object-oriented—just with one giant object' reframes C-to-C++ modernization from a scary paradigm leap into a purely mechanical refactoring: grouping related functions and globals with `Encapsulate Global References` creates true Object Seams that improve both testability and long-term modularity.

### Principles & Heuristics

- **Use Link/Macro Seams to Stabilize Procedural Code, Then Evolve Explicit Runtime Seams:** Start with Link or Preprocessing Seams at a procedural Pinch Point to establish tests fast; introduce Function Pointers or Encapsulated Objects as you add new behavior. *(Build-time seams unblock immediate testing without risky edits, while runtime function pointers and objects improve modularity permanently.)*

### Worked Practical Examples

#### Testing C `scan_packets()` via Separated Macro Header + Function Pointer Evolution

- **Scenario:** A legacy C packet scanner `scan_packets()` directly calls external hardware/alert routine `ksr_notify(scan_result, current)` inside a loop.
- **Implementation:** Step 1 (Fast Seam): add `#include "scannertestdefs.h"` (which under `-DTESTING` redirects `ksr_notify` to a recording stub) so tests run immediately. Step 2 (Clean Runtime Seam): introduce a function pointer `ksr_notify_fn` defaulting to `ksr_notify` so tests swap it directly at runtime.

```text
/* Step 1: scannertestdefs.h (Preprocessing Seam) */
#ifdef TESTING
static int notify_count = 0;
#define ksr_notify(code, pkt) (notify_count++)
#endif

/* Step 2: Explicit Function Pointer Seam (no recompilation needed!) */
typedef void (*notify_fn_t)(int, struct rnode_packet *);
notify_fn_t ksr_notify_fn = ksr_notify; /* default prod binding */
/* In test: ksr_notify_fn = fake_notify; scan_packets(&pkt, DUP_SCAN); */
```

- **Outcome:** Legacy C packet-scanning logic gets fast host-machine unit tests without hardware or external libraries, then progressively sheds macro complexity.

### How to Apply

1. Check if the target C/procedural function already operates purely on passed structs (if so, test directly!).
2. For functions calling external I/O/library routines, locate a Pinch Point and apply a Link Seam (stub `.o` in test Makefile) or Preprocessing Seam (`#ifdef TESTING` header).
3. Keep test code out of production `.c` files using dedicated `.h`/`.tst` includes or separate test translation units.
4. Write new procedural logic in pure functions taking data structs and function-pointer callbacks.
5. If migrating C to C++, use `extern "C"` + Encapsulate Global References to introduce clean Object Seams incrementally.

- **Where to use:** Embedded C firmware, OS/kernel utilities, COBOL/FORTRAN maintenance, and procedural scripting codebases lacking classes.
- **When to avoid:** Do not use `#define` macro seams in C++ or OO languages where virtual Object Seams or dependency injection already work cleanly.
- **Verification check:** The procedural unit test binary compiles and runs on the developer workstation in <2 seconds with zero hardware or live OS side effects.

### Engineering Trade-Offs

- **Link Seam vs. Preprocessing Seam vs. Function Pointer in C?** Link Seams touch zero production lines but apply globally per test executable and require Makefile wiring. Preprocessing Seams can override even macros/inline calls but risk preprocessor bugs. Function Pointers require small code edits yet make per-test runtime swapping explicit and clean.
- **Keep codebase in pure C vs. incrementally compiling under C++ for Object Seams?** Hardware/ABI constraints sometimes mandate pure C (where function pointers and struct vtables suffice). Where C++ compilation is feasible, wrapping globals into lightweight classes unlocks dramatically better modularization and testing seams.

### Anti-Patterns & AI-Era Traps

- Littering production `.c` files with inline `#ifdef TESTING` test runners and assertions instead of isolating them in separate test files.
- LLM Trap: Rewriting idiomatic C structs/functions into heavyweight C++ inheritance hierarchies all at once instead of using minimal `extern "C"` wrappers and function pointers.

### Big-Picture Connections

- **pragmatic-programmer** (Decoupling & Event/Callback Driven Design): Function pointers in C achieve the exact same inversion of control and decoupling that interfaces and closures provide in higher-level languages.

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

