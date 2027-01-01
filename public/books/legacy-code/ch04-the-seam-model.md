# WELC Chapter 4: The Seam Model

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 29–44 (PDF 52–67)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch04-the-seam-model
- **Verification:** 9.5/10 (2027-01-01) · Ledger 11/18 extracted

> **Plain-language summary:** Stopping viewing programs as 'a huge sheet of text' and seeing them as collections of Seams transforms how you test legacy code across any language. A seam is a place where you can alter program behavior without editing in that place, and every seam has an Enabling Point where you choose between production and test behavior. Every build-pipeline stage exposes distinct seam types—Preprocessing seams (C/C++ macros & #include), Link seams (Java classpath & C/C++ linkers), and Object seams (polymorphic method dispatch)—with Object seams strongly preferred in OO languages because they remain explicit and maintainable.

## §4.1 · From 'A Huge Sheet of Text' to Seams: Altering Behavior Without Editing at the Call Site (CAsyncSslRec) (pp. 29–33)

> **Plain idea:** Programming languages rarely support testing out of the box, and thinking of code as a monolithic printed listing ('a huge sheet of text') makes every edit feel fragile. Defining a Seam—a place where behavior can be altered without editing in that place—lets us neutralize a nasty global dependency like `PostReceiveError` inside `CAsyncSslRec::Init()` while keeping `Init()` untouched.

Feathers opens Chapter 4 by observing that programming languages in general do not natively support testing; the only ways to get easily testable code are writing tests alongside development or designing explicitly for testability (which rarely succeeds in the wild). To give readers a language-agnostic mental model that works even in unfamiliar languages, he introduces the Seam Model (p. 29).

In 'A Huge Sheet of Text' (pp. 29–30), Feathers recalls compiling remotely on a DEC VAX in school (where each compile cost money from a term quota) and walking to the printer room to scrutinize paper listings. Most developers still behave like scholars gingerly editing an important text document: changing one line can alter the whole document's meaning. Crucially, Feathers dismantles textbook modularity optimism: independent reuse of small pieces rarely happens in practice ('reuse is tough') because even seemingly independent pieces depend on each other in subtle ways; furthermore, pulling individual classes out of existing projects for unit testing forces breaking numerous dependencies regardless of how 'good' the design supposedly is—fundamentally transforming your definition of what 'good' design means (p. 30).

In 'Seams' (pp. 30–33), Feathers presents a real C++ method `bool CAsyncSslRec::Init()` that unlocks `m_smutex`, increments `m_nSslRefCount`, frees `m_hSslDll1`/`m_hSslDll2`, checks `if (!m_bFailureSent)` to invoke the global function `PostReceiveError(SOCKETCALLBACK, SSL_FAILURE)`, and loads/initializes `syncesel1.dll` and `syncesel2.dll`. We want to execute `Init()` under test WITHOUT triggering the painful external subsystem behind `PostReceiveError`, while still calling it in production—without editing `Init()` itself.

Feathers states the canonical definition in a callout box (p. 31, repeated p. 36): 'Seam: A seam is a place where you can alter behavior in your program without editing in that place.' To exploit a seam at `PostReceiveError` in `CAsyncSslRec`, we add `virtual void PostReceiveError(UINT type, UINT errorcode);` to `CAsyncSslRec`, implement it by delegating to the global function via C++'s scoping operator `::PostReceiveError(type, errorcode);` (preserving production behavior), and then define a test subclass `TestingAsyncSslRec : public CAsyncSslRec` overriding `PostReceiveError` with an empty body. Instantiating `TestingAsyncSslRec` in tests nulls out the nasty side effect without modifying a single character of `CAsyncSslRec::Init()`—an Object Seam! Seeing code in terms of seams reveals existing test opportunities even when dependencies are pervasive.

### Principle: Think in Seams Rather Than a Sheet of Text
- **Rule:** Never edit test conditionals (`if (inTest)`) into production methods; instead locate or introduce a Seam where behavior can be substituted externally while keeping production method bodies identical.
- **Rationale:** Keeping source code identical between test and production guarantees that tests exercise the actual production logic while safely bypassing toxic dependencies.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Recounts remote DEC VAX compiling and paper listings to explain the limiting 'huge sheet of text' view of software (pp. 29–30).
- Presents the full C++ `CAsyncSslRec::Init()` method calling global `PostReceiveError(SOCKETCALLBACK, SSL_FAILURE)` and defines Seam verbatim: 'A seam is a place where you can alter behavior in your program without editing in that place' (pp. 30–31).
- Demonstrates wrapping the global call with `virtual void PostReceiveError(UINT, UINT)` delegating via `::PostReceiveError(...)` and overriding it in `TestingAsyncSslRec` without modifying `Init()` (pp. 31–33).

**What we infer:**
- This `CAsyncSslRec` maneuver is the concrete archetype of Chapter 25's `Subclass and Override Method` (p. 401) combined with `Extract and Override Call` (p. 348).

*The C++ listing below reproduces Feathers' exact CAsyncSslRec / TestingAsyncSslRec transformation from pp. 30–32.*

### Worked Example (Created): Neutralizing Global PostReceiveError Inside CAsyncSslRec::Init() Without Editing Init() (Book Example, pp. 30–32)
- **Scenario:** CAsyncSslRec::Init() calls global function PostReceiveError(SOCKETCALLBACK, SSL_FAILURE), which reaches an untestable external subsystem.
- **Implementation:** Add a virtual member function PostReceiveError(UINT, UINT) on CAsyncSslRec delegating via ::PostReceiveError(type, errorcode), then create TestingAsyncSslRec overriding it as a no-op so Init() runs untouched in tests.

```text
// Production class adds virtual wrapper delegating to global ::PostReceiveError
class CAsyncSslRec {
    virtual void PostReceiveError(UINT type, UINT errorcode);
};
void CAsyncSslRec::PostReceiveError(UINT type, UINT errorcode) {
    ::PostReceiveError(type, errorcode); // C++ global scope operator preserves production behavior
}

// Test subclass exploits the Object Seam without editing CAsyncSslRec::Init()
class TestingAsyncSslRec : public CAsyncSslRec {
    virtual void PostReceiveError(UINT type, UINT errorcode) {}
};
```

- **Outcome:** Silences the toxic global subsystem during unit tests while keeping CAsyncSslRec::Init() byte-for-byte identical between production and test.

### How to Apply
1. Identify the exact offending call inside the method you want to test (the target seam site).
2. Confirm you will keep the calling method's source code identical in test and production.
3. Choose a seam (Object, Link, or Preprocessing) and locate its enabling point to swap behavior outside the calling method.
- **Where to use:** Any legacy method calling global functions, static utilities, hardware drivers, or uninstantiable collaborators.
- **When NOT to use:** Never abuse seam thinking to add `if (isTestMode)` branches directly inside production business logic.
- **Verification:** The method under test contains zero test-only branches and executes the alternate behavior strictly through the external enabling point.

### Trade-Offs & Common Mistakes
- **Adding a virtual delegator method vs. editing `Init()` directly with test flags?** Test flags inside `Init()` pollute production logic and risk diverging behavior; a virtual delegator preserves `Init()` verbatim and isolates the seam cleanly in the test subclass.
- [Anti-pattern] Inserting `if (TESTING_MODE)` flags directly into production business methods instead of using a real seam.
- [Anti-pattern] Assuming 'good modular OO design' guarantees easy unit testing without checking actual seams and enabling points.

### Links
- [extends] **legacy-code/dependency-breaking-techniques**: Chapter 25's 24 dependency-breaking techniques are systematically organized around creating and exploiting the seams defined in this chapter.
- [extends] **pragmatic-programmer/decoupling-orthogonality**: Operationalizes orthogonality in existing tangled systems by showing how seams pry apart non-orthogonal dependencies safely.

- **Search terms:** huge sheet of text DEC VAX seam definition alter behavior without editing in that place CAsyncSslRec Init PostReceiveError TestingAsyncSslRec scoping operator

---

## §4.2 · Preprocessing Seams (C/C++ Macros & #include) and the Definition of Enabling Points (pp. 33–36)

> **Plain idea:** Every stage that turns program text into running code exposes different seams. In C and C++, the macro preprocessor runs BEFORE compilation—letting `#include "localdefs.h"` plus `#ifdef TESTING` redefine a direct database call like `db_update` into a sensing macro without touching `account_update`. Here the call to `db_update` is the seam, and the `#define TESTING` switch is its Enabling Point.

To discover all seam types systematically across languages, Feathers examines every stage that transforms program text into executing machine code (p. 33). Before compilation, C and C++ run a macro preprocessor. Although developers rightly curse excessive production macros and nested conditional compilation (`#ifdef DEBUG` / `#ifndef WINDOWS`, p. 34)—because conditional compilation forces you to maintain multiple programs in one source file and macros perform raw text replacement that hides obscure bugs—Feathers demonstrates how the preprocessor also powers clean CppUnitLite tests (`TEST(getBalance, Account)` expanding to a full `AccountgetBalanceTest` subclass, pp. 33–34) and provides vital Preprocessing Seams for testing legacy C/C++.

Feathers' concrete C example (pp. 34–36) features `account_update(int account_no, struct DHLSRecord *record, int activated)`, which calls `extern int db_update(int, struct DFHLItem *)` up to twice (updating `record->item` or `record->backup_item` when `activated`, then updating `MASTER_ACCOUNT`). Because `db_update` talks straight to a database, we cannot sense `account_update`'s behavior.

By adding a single `#include "localdefs.h"` above `account_update`, and placing inside `localdefs.h` an `#ifdef TESTING` block declaring `struct DFHLItem *last_item = NULL; int last_account_no = -1;` plus `#define db_update(account_no, item) {last_item = (item); last_account_no = (account_no);}`, the preprocessor replaces `db_update` calls with sensing assignments before the compiler ever runs—leaving `account_update` completely untouched in both production and test builds!

On p. 36, Feathers restates the Seam definition and introduces its inseparable twin concept in a highlighted callout box: 'Enabling Point: Every seam has an enabling point, a place where you can make the decision to use one behavior or another.' Because the source code at the seam (`account_update`) must stay identical in production and test, the decision happens elsewhere: in this preprocessing seam, the enabling point is the preprocessor define `TESTING`.

### Principle: Every Seam Requires an Explicit Enabling Point Outside the Code Under Test
- **Rule:** In C/C++ codebases lacking OO polymorphism, use `#include` + `#ifdef TESTING` preprocessing seams sparingly to intercept pervasive C library or database calls while keeping the target function untouched.
- **Rationale:** A seam without an enabling point cannot switch behavior; preprocessing seams compensate for C/C++'s rigid compilation model when cleaner object seams are unavailable.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Shows CppUnitLite `TEST(getBalance, Account)` macro expansion and nested `#ifdef DEBUG / #ifndef WINDOWS` anti-example (pp. 33–34).
- Walks through C `account_update` / `db_update` intercepted via `#include "localdefs.h"` and `#ifdef TESTING` macro capturing `last_item` and `last_account_no` (pp. 34–36).
- Defines Enabling Point verbatim in a highlighted callout: 'Every seam has an enabling point, a place where you can make the decision to use one behavior or another'—identifying `TESTING` as the enabling point (p. 36).

**What we infer:**
- In C/C++ `localdefs.h` preprocessing seams, remember that `#define` applies strictly to the translation unit where the header is included—making it safer than global macros if scoped narrowly to one legacy `.c` file.

*The C listing below reproduces Feathers' exact `account_update` and `localdefs.h` preprocessing seam from pp. 34–35.*

### Worked Example (Created): Intercepting C db_update Calls via localdefs.h Preprocessing Seam (Book Example, pp. 34–36)
- **Scenario:** Legacy C function account_update() makes direct calls to extern int db_update(int, struct DFHLItem *) talking to a live database.
- **Implementation:** Insert `#include "localdefs.h"` before account_update(), and define db_update as a sensing macro guarded by `#ifdef TESTING` inside localdefs.h. Compiling with `-DTESTING` activates the enabling point without touching account_update().

```text
// Production C file (unchanged inside account_update!)
#include <DFHLItem.h>
#include <DHLSRecord.h>
extern int db_update(int, struct DFHLItem *);
#include "localdefs.h"
void account_update(int account_no, struct DHLSRecord *record, int activated) {
    if (activated) {
        if (record->dateStamped && record->quantity > MAX_ITEMS) db_update(account_no, record->item);
        else db_update(account_no, record->backup_item);
    }
    db_update(MASTER_ACCOUNT, record->item);
}

// localdefs.h — Seam = db_update calls | Enabling Point = #define TESTING
#ifdef TESTING
struct DFHLItem *last_item = NULL;
int last_account_no = -1;
#define db_update(account_no, item) { last_item = (item); last_account_no = (account_no); }
#endif
```

- **Outcome:** Replaces live database updates with in-memory sensing variables at preprocess time without editing account_update().

### How to Apply
1. Confirm you are in C/C++ and no cleaner Object seam (or function pointer) is practical right now.
2. Include a local test-seam header (e.g., `localdefs.h`) right after external declarations in the target `.c`/`.cpp` file.
3. Guard sensing macro replacements under `#ifdef TESTING` and document the `-DTESTING` build flag as the enabling point.
- **Where to use:** Legacy C and C++ modules tightly coupled to global C libraries, OS APIs, or database routines.
- **When NOT to use:** Avoid using preprocessing seams in production behavior branches or when Object seams are cleanly available in OO C++.
- **Verification:** Production build compiles with `TESTING` undefined (calling real `db_update`), while test build compiles with `-DTESTING` and senses exact arguments.

### Trade-Offs & Common Mistakes
- **Preprocessing seam (`#define` macro) vs. Link seam vs. Object seam in C/C++?** Preprocessing seams require almost zero structural change to legacy C functions, but rely on invisible text replacement that can obscure bugs and hurt readability; reserve them for pervasive C dependencies where OO seams don't exist.
- [Anti-pattern] Nesting production `#ifdef DEBUG` / `#ifndef WINDOWS` conditional compilation across business logic, creating multiple unmaintainable programs in one file.
- [Anti-pattern] Forgetting to keep production builds 100% free of test macro side effects by omitting `#ifdef TESTING` guards.

### Links
- [extends] **legacy-code/non-oo-legacy-code**: Chapter 19 expands preprocessing seams (`#ifdef TESTING` and `localdefs.h`) alongside function pointers for full procedural C legacy codebases.
- [extends] **legacy-code/dependency-breaking-techniques**: Chapter 25's `Text Redefinition` (p. 412) and `Definition Completion` (p. 337) complement preprocessing seams in interpreted and C/C++ environments.

- **Search terms:** preprocessing seams macro preprocessor C C++ TEST LONGS_EQUAL ifdef DEBUG account_update db_update localdefs.h TESTING enabling point definition

---

## §4.3 · Link Seams: Dynamic Classpath Substitution (Java FitFilter) & Static Linker Stubs/Sensing Queues (C++ CrossPlaneFigure) (pp. 36–40)

> **Plain idea:** Linkers resolve cross-file references either dynamically (like Java's `classpath` locating `fit.Parse` for `FitFilter`) or statically after compilation (like C/C++ build scripts linking a test stub library for a CAD graphics library in `CrossPlaneFigure::rerender()`). Link seams shine on 'tell' interfaces and support sensing via recording queues—but because their enabling point lives outside program text in build/deployment scripts, test-vs-production differences must be made unmistakable.

Compilation is rarely the final build step: compilers emit object code or bytecode containing unresolved references to other files, which linkers combine into a complete program (separate static linker in C/C++, behind-the-scenes classpath resolution in Java/JVM, pp. 36–37). Exploiting that resolution step produces a Link Seam.

Dynamic Link Seam in Java (pp. 37–38): Feathers shows `package fitnesse; public class FitFilter` importing `fit.Parse` and `fit.Fixture`, where `process()` executes `tables = new Parse(input); fixture.doTables(tables);`. By placing an alternate `fit.Parse` class in a different directory and altering the `classpath` environment variable during testing, we swap `Parse` without touching `FitFilter`. Feathers highlights the exact anatomy in a callout box (p. 38): **Where is the seam?** `The new Parse call in the process method.` **Where is the enabling point?** `The classpath.`

Static Link Seam in C++ (pp. 38–40): Imagine a CAD application where `CrossPlaneFigure::rerender()` is littered with direct calls to a third-party graphics library (`drawText(...)`, `drawLine(...)`). Verifying redraws visually on screen is slow and error-prone. Instead, build a separate test library implementing stub versions of those functions and switch the build/makefile to link the test library under test. For pure Separation, stubs can be empty (`void drawLine(...) {}`) or return default success codes (`int getStatus() { return FLAG_OKAY; }`). Feathers explains why graphics libraries fit Link Seams especially well (p. 39): they are almost pure **'tell' interfaces** (issuing commands out) rather than **'ask' interfaces** (returning complex data where fixed default values fail to exercise code).

Link Seams can also support **Sensing** (pp. 39–40): add an in-memory recording structure such as `std::queue<GraphicsAction> actions;` inside the fake library (`drawLine` pushes `GraphicsAction(LINE_DRAW, firstX, firstY, secondX, secondY)`), then assert exact counts and fields in CppUnitLite (`TEST(simpleRender, Figure)` asserting `LONGS_EQUAL(5, actions.size())`, `LABEL_DRAW`, coordinates `0, 0, text.size()`). Start with the simplest sensing scheme needed.

Critical operational warning — 'Usage Tip' callout (p. 40): Because a link seam's enabling point is ALWAYS outside the program text (in a build script, makefile, classpath, or deployment script), it is easy to overlook. Therefore: **'If you use link seams, make sure that the difference between test and production environments is obvious.'**

### Principle: Reserve Link Seams for Pervasive Third-Party 'Tell' Libraries and Keep Build Boundaries Obvious
- **Rule:** When a codebase is littered with direct calls to a third-party graphics/OS/network library, substitute a stub or recording-queue test library via linker or classpath—while visibly separating test vs. production build configurations.
- **Rationale:** Link seams break hundreds of embedded library calls in one move without modifying source code, but invisible build/classpath tricks can cause catastrophic confusion if test stubs accidentally leak into production builds.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Explains dynamic (Java classpath) and static (C/C++ linker) resolution and presents `fitnesse.FitFilter` calling `new Parse(input)` (seam = `new Parse` in `process()`; enabling point = `classpath`) (pp. 36–38).
- Presents C++ `CrossPlaneFigure::rerender()` calling `drawText`/`drawLine`, empty stubs + `FLAG_OKAY`, pure 'tell' vs. 'ask' interface distinction, and `std::queue<GraphicsAction> actions` sensing with `TEST(simpleRender, Figure)` (pp. 38–40).
- Issues the 'Usage Tip' callout: make the difference between test and production environments obvious because link seam enabling points live outside program text (p. 40).

**What we infer:**
- JavaScript/Node module mocking (e.g., Jest/Vitest module path remapping or ESM loader hooks) and LD_PRELOAD on Linux are modern dynamic Link Seams subject to Feathers' exact same 'Usage Tip' warning.

*The code blueprint reproduces Feathers' exact Java FitFilter (p. 37) and C++ CrossPlaneFigure sensing-queue (pp. 38–40) link seams.*

### Worked Example (Created): Java FitFilter Classpath Seam & C++ CrossPlaneFigure Graphics Sensing Queue (Book Examples, pp. 37–40)
- **Scenario:** Case A: Java FitFilter directly calls `new Parse(input)`. Case B: C++ CAD class CrossPlaneFigure::rerender() directly invokes graphics library drawText() and drawLine().
- **Implementation:** Case A: swap `fit.Parse` on the test `classpath` (enabling point) without touching `FitFilter.process()`. Case B: link a test graphics library recording `GraphicsAction` entries into `std::queue<GraphicsAction> actions` and verify them in `TEST(simpleRender, Figure)`.

```text
// Case A (Java Dynamic Link Seam, pp. 37-38):
//   Seam = `new Parse(input)` inside FitFilter.process()
//   Enabling Point = JVM classpath (points to test fit.Parse directory during tests)

// Case B (C++ Static Link Seam + Sensing Queue, pp. 39-40):
std::queue<GraphicsAction> actions;
void drawLine(int firstX, int firstY, int secondX, int secondY) {
    actions.push_back(GraphicsAction(LINE_DRAW, firstX, firstY, secondX, secondY));
}
TEST(simpleRender, Figure) {
    std::string text = "simple";
    Figure figure(text, 0, 0);
    figure.rerender();
    LONGS_EQUAL(5, actions.size());
    GraphicsAction action = actions.pop_front();
    LONGS_EQUAL(LABEL_DRAW, action.type);
}
```

- **Outcome:** Allows deterministic automated sensing of rendering logic across a CAD codebase without editing hundreds of graphics calls or staring at a screen.

### How to Apply
1. Verify the third-party library is pervasive across many files and predominantly a 'tell' interface.
2. Create a clearly named test-only fake library (e.g., `libgraphics_test.a` or `test-stubs/` classpath folder) implementing stub or sensing-queue versions.
3. Keep test vs. production link/classpath targets unmistakably distinct in makefiles/build scripts so stubs can never ship to production.
- **Where to use:** Pervasive third-party graphics, telemetry, hardware, or C library calls scattered across a legacy codebase.
- **When NOT to use:** Avoid Link Seams for 'ask' interfaces requiring rich per-test return values or when an explicit Object Seam is easily available.
- **Verification:** Build scripts clearly label test vs. production link targets and the sensing queue resets cleanly between tests.

### Trade-Offs & Common Mistakes
- **Link Seam ('tell' stub library) vs. wrapping every third-party call in an OO adapter upfront?** A Link Seam gets pervasive third-party dependencies under test quickly without touching hundreds of call sites, whereas an OO adapter is more explicit and maintainable long term—use Link Seams to get initial test coverage, then migrate toward Object Seams as code evolves.
- [Anti-pattern] Hiding classpath or linker overrides in obscure developer scripts so production and test environments look deceptively identical.
- [Anti-pattern] Over-engineering a complex global sensing queue upfront instead of starting with the simplest structure needed for current tests.

### Links
- [extends] **legacy-code/dependency-breaking-techniques**: Chapter 25's `Link Substitution` (p. 377) gives the formal step-by-step recipe for the static/dynamic link seams introduced here.
- [extends] **legacy-code/library-dependencies**: Chapters 14–15 explain how to stop littering codebases with direct third-party library/API calls so fewer Link Seams are needed in the future.

- **Search terms:** link seams dynamic linking classpath FitFilter fit.Parse fit.Fixture static linking CrossPlaneFigure rerender drawText drawLine tell interface ask interface GraphicsAction usage tip

---

## §4.4 · Object Seams (Cell Hierarchy, CustomSpreadsheet Non-Seam vs. Parameterized vs. Static-to-Protected Override) & Three-Seam Synthesis (pp. 40–44)

> **Plain idea:** In OO languages, a method call like `cell.Recalculate()` does not fix which implementation executes—making it an Object Seam IF AND ONLY IF there is an enabling point (such as a method parameter or an overridable protected method). Inline `new FormulaCell(...)` has NO enabling point and is NOT a seam, whereas even a `private static` helper can become an Object Seam by removing `static` and making it `protected`. In OO code, always prefer Object Seams over Link and Preprocessing seams.

Object seams are the most useful seams in object-oriented languages because an OO method call (`cell.Recalculate();`) does not uniquely determine which method body runs—it could dispatch to `ValueCell.Recalculate()` or `FormulaCell.Recalculate()` under `{abstract} Cell` (Figure 4.1, p. 41). If we can vary which `Recalculate` executes without editing the line `cell.Recalculate();`, that call is an Object Seam.

Feathers sharpens the concept with THREE progressive Java `CustomSpreadsheet::buildMartSheet` examples (pp. 41–43): (1) **NOT an Object Seam (p. 41)**: `buildMartSheet()` creates `Cell cell = new FormulaCell(this, "A1", "=A2+A3");` and then calls `cell.Recalculate();` inside the same method. Why is `cell.Recalculate()` NOT an object seam? Because there is NO enabling point—the concrete type `FormulaCell` is locked inside `buildMartSheet()`, so you cannot change it without editing the method. (2) **Object Seam via Parameter (p. 42)**: Changing the signature to `buildMartSheet(Cell cell)` turns `cell.Recalculate()` into a true Object Seam whose enabling point is the **argument list of `buildMartSheet`**—tests can pass any `Cell` subclass/fake. (3) **Tricky Case — `private static` Helper IS a Seam (pp. 42–43)**: Suppose `buildMartSheet(Cell cell)` calls `Recalculate(cell);` where `private static void Recalculate(Cell cell)` lives on `CustomSpreadsheet`. Is `Recalculate(cell)` inside `buildMartSheet` a seam? **YES!** We do NOT have to edit `buildMartSheet` at all: we delete `static`, change `private` to `protected`, and subclass `TestingCustomSpreadsheet extends CustomSpreadsheet` overriding `protected void Recalculate(Cell cell)`!

Feathers closes Chapter 4 by returning to `CAsyncSslRec::Init()` and demonstrating that ALL THREE seam types exist at the single line `PostReceiveError(SOCKETCALLBACK, SSL_FAILURE)` (pp. 43–44): (1) **Link Seam**: stub library for global `PostReceiveError` (enabling point = makefile or IDE build setting); (2) **Preprocessing Seam**: `#include` header + macro defining `PostReceiveError` (enabling point = preprocessor `#define`); (3) **Object Seam**: `virtual void PostReceiveError(...)` on `CAsyncSslRec` + testing subclass (enabling point = where we decide whether to instantiate `CAsyncSslRec` or the testing subclass).

Finally, Feathers establishes the definitive **Seam Preference Rule** (p. 44): 'In general, object seams are the best choice in object-oriented languages. Preprocessing seams and link seams can be useful at times but they are not as explicit as object seams. In addition, tests that depend upon them can be hard to maintain. I like to reserve preprocessing seams and link seams for cases where dependencies are pervasive and there are no better alternatives.'

### Principle: Prefer Explicit Object Seams Over Link and Preprocessing Seams in OO Code
- **Rule:** Verify every supposed OO method call actually has an enabling point (parameter, constructor injection, or overridable protected/virtual method); default to Object Seams and reserve Link/Preprocessing seams only for pervasive, non-OO, or third-party dependencies.
- **Rationale:** Object seams keep both the seam and its enabling point visible directly in source code, producing self-documenting, maintainable unit tests without brittle build-script or macro indirection.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Draws Figure 4.1 (`{abstract} Cell` -> `ValueCell`, `FormulaCell`) to explain polymorphic Object Seams on `cell.Recalculate()` (pp. 40–41).
- Contrasts three `CustomSpreadsheet::buildMartSheet` versions: inline `new FormulaCell` (NOT a seam, no enabling point), `buildMartSheet(Cell cell)` (Object Seam; enabling point = argument list), and `private static void Recalculate(Cell)` converted to `protected void` + `TestingCustomSpreadsheet` override (IS a seam without editing `buildMartSheet`) (pp. 41–43).
- Lists all three seam options + enabling points for `CAsyncSslRec::Init()`'s `PostReceiveError` call and states the preference hierarchy: Object seams first; Preprocessing and Link seams reserved for pervasive dependencies with no better alternative (pp. 43–44).

**What we infer:**
- The three-version `CustomSpreadsheet` contrast is the quickest litmus test in code review for whether a method is truly testable: ask 'Where is the enabling point?' If the object is constructed via `new` inside the method, there is no object seam until you apply Parameterize Method, Extract and Override Factory Method, or Parameterize Constructor.

*The Java code below reproduces Feathers' exact three `CustomSpreadsheet::buildMartSheet` cases from pp. 41–43.*

### Worked Example (Created): Three Cases of Object Seams in CustomSpreadsheet::buildMartSheet (Book Examples, pp. 41–43)
- **Scenario:** Determine whether `Recalculate` inside `CustomSpreadsheet::buildMartSheet` is an Object Seam across three code variations.
- **Implementation:** Check each variation for an enabling point outside `buildMartSheet`: Case 1 (local `new FormulaCell`) = NOT a seam; Case 2 (parameter `Cell cell`) = Object Seam (enabling point = argument list); Case 3 (`private static Recalculate` -> `protected void Recalculate` + `TestingCustomSpreadsheet`) = Object Seam without touching `buildMartSheet`!

```text
// CASE 1: NOT A SEAM (no enabling point — concrete FormulaCell hardcoded inside method)
public Spreadsheet buildMartSheet() {
    Cell cell = new FormulaCell(this, "A1", "=A2+A3");
    cell.Recalculate(); // Cannot vary without editing buildMartSheet!
}

// CASE 2: OBJECT SEAM (enabling point = parameter list of buildMartSheet)
public Spreadsheet buildMartSheet(Cell cell) {
    cell.Recalculate(); // Caller supplies ValueCell, FormulaCell, or FakeCell
}

// CASE 3: TRICKY OBJECT SEAM (remove `static`, change `private` -> `protected`, keep buildMartSheet untouched!)
public class CustomSpreadsheet extends Spreadsheet {
    public Spreadsheet buildMartSheet(Cell cell) { Recalculate(cell); }
    protected void Recalculate(Cell cell) { ... } // was: private static void Recalculate(Cell cell)
}
public class TestingCustomSpreadsheet extends CustomSpreadsheet {
    protected void Recalculate(Cell cell) { /* test override */ }
}
```

- **Outcome:** Builds instant intuition for spotting real Object Seams (and non-seams) and reveals why even `private static` calls can be overridden cleanly without editing the calling method.

### How to Apply
1. Inspect the call site you want to vary and ask: 'Where is the enabling point?'
2. If the object is constructed locally with `new`, create an Object Seam via Parameterize Method/Constructor or Extract and Override Factory Method.
3. If it calls a `private static` helper on the same class, remove `static`, promote to `protected`, and override in a testing subclass.
4. Choose Object Seams first in OO languages; fall back to Link or Preprocessing seams only for pervasive dependencies.
- **Where to use:** Every OO codebase (Java, C++, C#, VB.NET, TypeScript, Python) when isolating classes/methods for unit testing.
- **When NOT to use:** Do not treat `cell.Recalculate()` as an object seam if `cell` is instantiated directly via `new` inside the same method without a factory/parameter enabling point.
- **Verification:** Both the exact seam location and its exact enabling point are named, and the test varies behavior without editing the method under test.

### Trade-Offs & Common Mistakes
- **Object Seam vs. Link Seam vs. Preprocessing Seam on the same call (e.g., CAsyncSslRec::PostReceiveError)?** Object Seams are explicit in code, localized per test, and easiest to maintain; Link and Preprocessing seams require no class-level edits for pervasive global calls, but hide enabling points in build scripts or macros and complicate long-term maintenance.
- [Anti-pattern] Assuming every polymorphic method call is an Object Seam even when the receiver is constructed with `new` inside the same method.
- [Anti-pattern] Using Link or Preprocessing seams in Java/C#/OO C++ when a simple Object Seam would keep tests explicit and self-contained.

### Links
- [prerequisite] **legacy-code/class-into-test-harness**: Chapters 9 and 10 systematically apply Object, Link, and Preprocessing seams to conquer every concrete instantiation and hidden-method barrier.
- [extends] **fundamentos-arq/component-based-thinking**: Connects Feathers' code-level Object Seams directly to architectural dependency inversion and explicit component boundaries in FSA2.

- **Search terms:** object seams Figure 4.1 Cell hierarchy ValueCell FormulaCell Recalculate CustomSpreadsheet buildMartSheet non-seam argument list private static protected TestingCustomSpreadsheet CAsyncSslRec three seams preference

---

## All 1 Inspected Figures (Original Redraws)

### Figure 4.1 (p. 41, PDF 64) — Cell Hierarchy (Polymorphic Object Seam)
- **What it shows:** UML class inheritance diagram showing `{abstract} Cell` (`+ Recalculate()`) as the abstract superclass generalized via solid hollow-triangle arrows by two concrete subclasses: `ValueCell` (`+ Recalculate()`) and `FormulaCell` (`+ Recalculate()`).
- **How to read:** Start at `{abstract} Cell` on top and trace down to `ValueCell` and `FormulaCell`; any caller invoking `cell.Recalculate()` cannot tell from that line alone which subclass executes—making it an Object Seam whenever an enabling point controls which subclass is supplied.
- **Key insight:** Polymorphism makes `cell.Recalculate()` a natural Object Seam, provided the concrete subclass is supplied via an enabling point rather than hardcoded with `new` inside the caller.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-4-1.svg

```text
           +------------------+
           |    {abstract}    |
           |       Cell       |
           +------------------+
           | + Recalculate()  |
           +------------------+
                    ^
          +---------+---------+
          |                   |
+------------------+ +------------------+
|    ValueCell     | |   FormulaCell    |
+------------------+ +------------------+
| + Recalculate()  | | + Recalculate()  |
+------------------+ +------------------+
```
