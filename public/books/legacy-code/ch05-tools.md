# WELC Chapter 5: Tools

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 45–54 (PDF 68–77)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch05-tools
- **Verification:** 9.5/10 (2027-01-01) · Ledger 10/16 extracted

> **Plain-language summary:** Effective legacy-code work does not require expensive license-per-seat GUI/web testing tools—the highest-leverage tools are free developer-owned harnesses (xUnit family for fast unit tests, FIT/Fitnesse for customer-facing HTML/wiki integration tables), mock libraries, and behavior-preserving automated refactoring tools. Yet every tool has subtle mechanics and traps: automated refactoring tools can silently violate Fowler's behavior-preservation rule (such as inlining a side-effecting call into a loop), JUnit isolates tests via reflection-based per-method instantiation and deferred setUp(), CppUnitLite compensates for C++'s lack of reflection via static macro registration, and NUnit replaces naming conventions with .NET attributes.

## §5.1 · Automated Refactoring Tools (Opdyke, Smalltalk Refactoring Browser, Safety Sanity Checks, Unsafe Inline-Temp Bug) & Mock Objects (pp. 45–47)

> **Plain idea:** A change is only a refactoring if it preserves existing behavior (Martin Fowler, 1999). Never blindly trust an IDE's automated refactoring menu—sanity-check whether it blocks same-class and base-class name collisions, and remember that even mature Java tools have broken behavior when inlining a temporary variable holding a side-effecting method call into a loop.

Feathers traces automated refactoring history from Bill Opdyke's 1990s C++ thesis tool to the landmark Smalltalk Refactoring Browser built by John Brant and Don Roberts at the University of Illinois, which established a cardinal rule: every automated refactoring must verify behavior preservation before modifying code (pp. 45–46). While Java IDEs, Delphi, and emerging C++/C# tools added refactoring menus, safety rigor varies widely at the fringes.

Feathers quotes Martin Fowler's canonical definition from *Refactoring: Improving the Design of Existing Code* (Addison-Wesley, 1999) in a highlighted box (p. 45): `'refactoring (n.). A change made to the internal structure of software to make it easier to understand and cheaper to modify without changing its existing behavior.'` If an automated tool does not verify behavior preservation, do NOT trust its automated refactorings—follow manual legacy-editing discipline instead (p. 46).

Before relying on any new refactoring tool without tests, Feathers runs two explicit **Extract Method sanity checks** (p. 46): (1) Attempt to extract a method using the name of a method that ALREADY exists in the same class—does the tool flag an error? (2) Attempt to extract using the name of a method in a **base class**—does it detect the collision so you don't accidentally override a superclass method and break production behavior?

In the crucial sidebar **'Tests and Automated Refactoring'** (pp. 46–47), Feathers proves why automated refactoring tools do NOT eliminate the need for tests. In Java `class A`, `private int alpha = 0;`, `private int getValue() { alpha++; return 12; }`, and `doSomething()` computes `int v = getValue();` once before a 10-iteration `for (int n = 0; n < 10; n++) { total += v; }` loop. In at least two real Java refactoring tools, applying Inline Temp to eliminate `v` rewrites the loop body to `total += getValue();`—causing `alpha` to be incremented **10 times instead of 1**! Thus, put tests around code before automated refactoring whenever possible, and thoroughly vet a tool's `Extract Method` support before using it pre-test.

In **'Mock Objects'** (p. 47), Feathers briefly reinforces Chapter 3: when breaking dependencies on collaborators, you still need substitutes supplying the right test values, directing readers to `www.mockobjects.com` for freely available mock libraries.

### Principle: Audit Automated Refactoring Tools Before Trusting Them Without Tests
- **Rule:** Sanity-check any IDE refactoring tool for same-class and base-class name collisions and side-effecting expressions before relying on it in untested legacy code; fall back to manual compiler-checked edits if safety checks fail.
- **Rationale:** Even popular IDE refactorings can silently violate behavior preservation when side effects (like `alpha++` inside `getValue()`) or inheritance overrides go unchecked.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Credits Bill Opdyke (C++ thesis) and John Brant & Don Roberts (Smalltalk Refactoring Browser, University of Illinois) for behavior-preserving automated refactoring (p. 45).
- Quotes Martin Fowler's 1999 Refactoring definition verbatim (p. 45).
- Provides two Extract Method tool sanity checks (same-class duplicate name and base-class accidental override) (p. 46).
- Demonstrates the real Java `class A` side-effect bug (`alpha++` incremented 10 times instead of 1 when inlining `v = getValue()` into a 10-iteration loop) in the 'Tests and Automated Refactoring' sidebar (pp. 46–47).
- Points to `www.mockobjects.com` for free mock libraries (p. 47).

**What we infer:**
- This exact warning applies even more forcefully to LLM-driven automated code refactoring today: never assume an AI-generated 'refactor' preserved side effects without fast automated tests.

*The Java listing reproduces Feathers' exact `class A` unsafe inline-temp example from pp. 46–47.*

### Worked Example (Created): How an Automated 'Inline Temp' Tool Silently Breaks Side-Effecting Code (Book Example, pp. 46–47)
- **Scenario:** A developer uses an IDE's automated Inline Variable refactoring on `int v = getValue();` in untested Java class `A`.
- **Implementation:** Because `getValue()` mutates field `alpha++` while returning `12`, moving the call inside the 10-iteration loop preserves `total` (`120`) while silently changing `alpha` from `1` to `10`.

```text
// BEFORE: alpha incremented ONCE (alpha == 1, total == 120)
public class A {
    private int alpha = 0;
    private int getValue() { alpha++; return 12; }
    public void doSomething() {
        int v = getValue();
        int total = 0;
        for (int n = 0; n < 10; n++) { total += v; }
    }
}

// AFTER automated Inline Temp in >=2 Java tools: alpha incremented TEN TIMES (alpha == 10)!
    public void doSomething() {
        int total = 0;
        for (int n = 0; n < 10; n++) { total += getValue(); } // BUG: behavior NOT preserved!
    }
```

- **Outcome:** Proves that automated refactoring tools must be vetted and paired with unit tests whenever state mutation or inheritance is present.

### How to Apply
1. Run Feathers' two Extract Method sanity checks (same-class duplicate name + base-class method name collision) whenever adopting a new IDE or refactoring plugin.
2. Before invoking Inline Temp or similar automated refactorings on untested code, inspect whether called methods mutate state or have side effects.
3. If the tool fails safety verification, disable reliance on its automated refactorings and use Chapter 23's manual safe-editing practices.
- **Where to use:** Pre-test dependency breaking and monster-method extraction in Java, C#, C++, or TypeScript IDEs.
- **When NOT to use:** Never assume an automated refactoring menu item is mathematically sound without tests covering side effects.
- **Verification:** Automated Extract Method rejects both same-class and base-class name collisions, and unit tests verify side-effecting state after every refactoring.

### Trade-Offs & Common Mistakes
- **Automated IDE refactoring vs. manual editing before tests exist?** Vetted automated Extract Method tools save significant time and avoid typos on monster methods (Ch. 22), but buggy tools silently corrupt behavior; trust only proven operations and verify side effects.
- [Anti-pattern] Skipping unit tests because 'I only used the IDE's automated refactoring menu.'
- [Anti-pattern] Using an unvetted refactoring tool on deep inheritance hierarchies without testing base-class override detection.

### Links
- [extends] **legacy-code/monster-methods**: Chapter 22 explicitly splits its monster-method playbook into 'Tackling Monsters with Automated Refactoring Support' vs. 'The Manual Refactoring Challenge' based on this chapter's trust boundary.
- [extends] **legacy-code/safe-editing-without-tests**: Chapter 23 provides the exact manual safeguards (Hyperaware Editing, Preserve Signatures, Lean on the Compiler) when refactoring tools cannot be trusted.

- **Search terms:** automated refactoring tools Bill Opdyke Smalltalk Refactoring Browser John Brant Don Roberts Martin Fowler definition sanity checks base class override inline temp alpha++ getValue mockobjects.com

---

## §5.2 · Unit-Testing Harnesses: xUnit Architecture Across JUnit (Reflection & setUp), CppUnitLite (Macros), and NUnit (.NET Attributes) (pp. 48–52)

> **Plain idea:** Expensive GUI/web test tools routinely disappoint because UIs are volatile and sit too far from business logic. Free xUnit frameworks (Smalltalk -> Java by Kent Beck & Erich Gamma) let developers write isolated, suite-grouped tests in their own language—adapting cleanly to each runtime via JUnit's per-method reflection + setUp/tearDown, CppUnitLite's static TEST macro registration for reflection-less C++, and NUnit's .NET attributes.

Feathers observes encountering 4–5 teams every year that bought expensive license-per-seat GUI/web testing tools that failed to pay off (p. 48): user interfaces are volatile, sit too far from underlying functionality, and make failure diagnosis painful. By contrast, the most effective testing tools are free—starting with **xUnit**, originally written in Smalltalk by Kent Beck and ported to Java by Kent Beck and Erich Gamma. xUnit has three core features (p. 48): (1) programmers write tests in the same language they develop in; (2) all tests run in isolation; (3) tests can be grouped into suites to run and rerun on demand. (Although built for unit testing, xUnit doesn't restrict test size—it runs any test writable in that language.)

**JUnit (Java, pp. 49–50)**: Subclass `junit.framework.TestCase` and write `void testXXX()` methods (`FormulaTest`: `testEmpty`, `testDigit`; `EmployeeTest`: `setUp`, `testOvertime`, `testNormalPay`). Under the hood, JUnit's test runner uses **reflection** to discover all `testXXX()` methods and creates a **completely separate instance** of the test class for EACH test method (e.g., two separate `FormulaTest` objects so `testEmpty` and `testDigit` can never cross-contaminate state). Why use `setUp()` and `tearDown()` instead of the test class constructor (p. 50)? Two exact reasons: (1) because the runner allocates ALL test-case objects upfront before executing them, deferring fixture allocation into `setUp()` saves substantial memory/resources; (2) delaying creation into `setUp()` runs it when the test runner can detect and cleanly report setup errors.

**CppUnitLite (C++, pp. 48, 50–52)**: Feathers originally wrote `CppUnit` as a faithful JUnit port, immediately hitting C++'s **lack of reflection**—forcing tedious manual method registration in `EmployeeTest::suite()` via `suite.addTest(new TestCaller<EmployeeTest>(...))` alongside header declarations and source definitions. Moreover, he received near-daily emails from C++ developers whose legacy compilers lacked templates, STL, or exceptions. Feathers therefore wrote a macro-driven alternative using C idioms and a bare subset of C++ (`TEST(testNormalPay, Employee) { auto_ptr<Employee> employee(new Employee("Fred", 0, 10)); LONGS_EQUAL(400, employee->getPay()); }`)—where the `TEST` macro pastes the two arguments into a unique subclass name and creates a **static** instance that registers itself into a static list of tests at program load. Initially, Feathers decided NOT to release it because the macro internals were not terribly clear (conflicting with his constant advocacy for clear code); he changed his mind after seeing friend **Mike Hill's Microsoft-specific `TestKit`** use the exact same load-time static self-registration trick, which emboldened him to strip late C++ features (templates, STL, exceptions) and release **CppUnitLite** (pp. 51–52).

**NUnit (.NET, p. 52)**: Supports C#, VB.NET, and other .NET languages with JUnit-like execution, with one key difference: it uses **.NET attributes**—`<TestFixture()>` on the class and `<Test()>` on each test method (shown in VB.NET `LogOnTest` inheriting `Assertion`, using `MockDisplay` and `MockATMReader`, verifying `"Please Enter Card"` and `"MainMenu"`). For other languages/platforms, Feathers directs readers to Ron Jeffries' `www.xprogramming.com` Downloads repository (p. 52).

### Principle: Run Isolated, Language-Native xUnit Tests Rather Than Fragile GUI-Only Suites
- **Rule:** Adopt the idiomatic xUnit harness for your language (reflection/attributes in managed runtimes; lightweight static-registration macros in legacy C++), placing fixture allocation in setUp() rather than constructors.
- **Rationale:** Per-method test isolation, language-native assertions, and minimal C++ compiler requirements remove friction so developers write and run tests continuously.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Critiques expensive license-per-seat GUI/web testing tools (volatile UIs, poor error localization) and lists xUnit's 3 core features and Smalltalk/Java creators (Kent Beck & Erich Gamma) (p. 48).
- Explains JUnit's per-method reflection instantiation (`FormulaTest`, `EmployeeTest`) and the 2 exact reasons to allocate fixtures in `setUp()`/`tearDown()` instead of constructors (resource savings + error reporting) (pp. 49–50).
- Explains why he replaced his own `CppUnit` (`TestCaller` boilerplate + compiler template/STL/exception limits) with `CppUnitLite` (inspired by Mike Hill's `TestKit`), detailing how `TEST(...)` static self-registration and `LONGS_EQUAL` work (pp. 48, 50–52).
- Shows VB.NET NUnit `LogOnTest` with `<TestFixture()>` / `<Test()>` attributes and cites Ron Jeffries' `www.xprogramming.com` for other xUnit ports (p. 52).

**What we infer:**
- Even modern JUnit 5, xUnit.net, GoogleTest, and Catch2 retain the exact architectural split Feathers documented in 2004: reflection/annotations in JVM/.NET versus static macro auto-registration in C++.

*The polyglot code snippet below reproduces Feathers' exact JUnit (pp. 49–50), CppUnitLite (p. 51), and VB.NET NUnit (p. 52) listings.*

### Worked Example (Created): xUnit Across Three Runtimes: JUnit setUp(), CppUnitLite TEST Macro, and VB.NET NUnit Attributes (Book Examples, pp. 49–52)
- **Scenario:** Set up fast unit tests across Java, legacy C++ (without reflection or modern STL/templates), and .NET VB.NET codebases.
- **Implementation:** Use JUnit `TestCase` + `setUp()` for Java, CppUnitLite `TEST(name, class)` + `LONGS_EQUAL` for C++, and NUnit `<TestFixture()>` / `<Test()>` attributes for VB.NET.

```text
// 1. JUnit (pp. 49-50): separate instance per testXXX() via reflection; allocate in setUp()
public class EmployeeTest extends TestCase {
    private Employee employee;
    protected void setUp() {
        employee = new Employee("Fred", 0, 10);
        employee.addTimeCard(new TimeCard(new TDate(10, 10, 2000), 40));
    }
    public void testNormalPay() { assertEquals(400, employee.getPay()); }
}

// 2. CppUnitLite (p. 51): static macro self-registration avoids CppUnit TestCaller tedium
TEST(testNormalPay, Employee) {
    auto_ptr<Employee> employee(new Employee("Fred", 0, 10));
    LONGS_EQUAL(400, employee->getPay());
}

// 3. NUnit VB.NET (p. 52): attributes replace naming conventions
<TestFixture()> Public Class LogOnTest
    Inherits Assertion
    <Test()> Public Sub TestRunValid()
        Dim display As New MockDisplay()
        Dim reader As New MockATMReader()
        Dim logon As New LogOn(display, reader)
        logon.Run()
        AssertEquals("Please Enter Card", display.LastDisplayedText)
        AssertEquals("MainMenu", logon.GetNextTransaction().GetType.Name)
    End Sub
End Class
```

- **Outcome:** Provides zero-cost, isolated, language-native unit testing across Java, C++, and .NET without manual suite boilerplate or volatile GUI tools.

### How to Apply
1. Pick the lightweight xUnit harness matching your language and compiler constraints (e.g., avoid heavy template/exception requirements on older C++ compilers).
2. Put shared per-test fixture construction inside `setUp()` and cleanup in `tearDown()` rather than the test class constructor.
3. Organize fast unit tests into on-demand suites isolated from slow UI/end-to-end tests.
- **Where to use:** Bootstrapping the very first unit-test harness in any legacy Java, C++, C, C#, or VB.NET repository.
- **When NOT to use:** Do not invest heavily in record-and-playback GUI tools as your primary regression safety net before building unit tests.
- **Verification:** Two test methods mutating fixture state in the same test class run completely independently with zero cross-test order dependency.

### Trade-Offs & Common Mistakes
- **CppUnit (faithful JUnit port) vs. CppUnitLite (macro-based bare C++ subset)?** CppUnit mirrors JUnit's class structure closely but incurs tedious manual `TestCaller` registration and breaks on older compilers lacking templates/STL/exceptions; CppUnitLite trades opaque macro magic for crisp test momentum and broad legacy compiler portability.
- [Anti-pattern] Allocating expensive fixture objects inside a JUnit TestCase constructor instead of `setUp()`, wasting resources upfront and hiding setup exceptions.
- [Anti-pattern] Relying exclusively on expensive GUI/web record-and-replay suites for unit-level regression detection.

### Links
- [extends] **legacy-code/working-with-feedback**: Directly expands the Chapter 2 'Test Harnesses' sidebar (p. 12) with concrete Java, C++, and .NET xUnit implementations.
- [extends] **legacy-code/test-code-organization**: Chapter 18 builds on these xUnit harnesses to establish clean test-class naming conventions and directory placement.

- **Search terms:** unit testing harnesses xUnit Kent Beck Erich Gamma JUnit TestCase reflection setUp tearDown FormulaTest EmployeeTest CppUnit CppUnitLite TestCaller Mike Hill TestKit TEST LONGS_EQUAL NUnit TestFixture Test VB.NET LogOnTest xprogramming.com Ron Jeffries

---

## §5.3 · General Test Harnesses: Executable HTML Specification Tables with FIT and Wiki-Hosted Fitnesse (pp. 53–54)

> **Plain idea:** While xUnit excels at developer-level unit tests, multi-class scenario and acceptance testing belongs to general harnesses like FIT (Ward Cunningham) and Fitnesse (Robert & Micah Martin). FIT executes HTML documents containing input/output tables and highlights passing cells green and failing cells red—turning living specifications into executable tests shared between business specifiers and developers.

Although xUnit can test several classes at once, Feathers explains that broader multi-class and acceptance-level scenario testing is more properly the domain of **FIT** and **Fitnesse** (p. 53).

**Framework for Integrated Tests (FIT, p. 53)**: Developed by Ward Cunningham (`http://fit.c2.com`), FIT lets teams write human-readable documents about a system, embed HTML tables describing inputs and expected outputs, and run those HTML pages directly as automated tests. FIT reads the input HTML, delegates table rows to thin customized fixture/table-handling code that exercises the application, and outputs the exact same HTML document—preserving all prose and tables—except cells are colored **green** for passing values and **red** for failing values (plus optional summary counts).

FIT's deepest strength is **communication** between people who specify requirements and programmers who build software: specifiers write documents with embedded tests (which run red initially), developers implement features until the tables turn green, and both groups share a single, always-up-to-date living view of system capabilities.

**Fitnesse (pp. 53–54)**: Essentially **FIT hosted inside a wiki** (`http://www.fitnesse.org`), developed primarily by Robert Martin and Micah Martin (with early contributions by Feathers himself before pausing to finish this book). Fitnesse adds hierarchical wiki pages defining FIT test tables that can be executed individually or as suites with rich team-collaboration options—and like every testing tool recommended in Chapter 5, it is free and community-supported.

### Principle: Pair Developer xUnit Suites with Living Specification Tables (FIT / Fitnesse) for Multi-Class Scenarios
- **Rule:** Use xUnit for fast, fine-grained class/function feedback and use executable specification tables (FIT/Fitnesse) when pinning down multi-class business scenarios shared with non-programming stakeholders.
- **Rationale:** Separating developer unit harnesses from business-readable executable tables keeps both fast error localization and shared domain clarity without conflating the two.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Credits Ward Cunningham for FIT (`http://fit.c2.com`): HTML input -> thin table-handling fixture code -> HTML output with green (pass) and red (fail) cells + optional summary (p. 53).
- Highlights FIT's communication bridge between specifiers and developers (living up-to-date capability docs) (p. 53).
- Describes Fitnesse (`http://www.fitnesse.org`) as wiki-hosted FIT created primarily by Robert Martin and Micah Martin (with early work by Feathers), supporting hierarchical test pages and suites for free (pp. 53–54).

**What we infer:**
- Modern BDD / Specification-by-Example tools (Cucumber, SpecFlow, Concordion, Robot Framework) directly descend from the FIT/Fitnesse living-specification paradigm Feathers introduces here.

*The table blueprint below is an original created example illustrating how a FIT/Fitnesse HTML table maps legacy business rules to green/red cells.*

### Worked Example (Created): Executable FIT/Fitnesse Acceptance Table Pinning Down Legacy Pricing Rules
- **Scenario:** Business analysts and developers disagree on how a legacy billing engine computes tiered discounts across customer types.
- **Implementation:** Write a Fitnesse wiki page with prose rules and an executable table wired to a thin fixture class; run it to pin down multi-class behavior (green/red cells) before breaking internal dependencies for unit tests.

```text
Fitnesse Wiki Page: BillingDiscountAcceptance
| DiscountFixture |
| customerTier | subtotal | expectedTotal() |
| standard     | 100.00   | 100.00 [GREEN]  |
| gold         | 500.00   | 450.00 [GREEN]  |
| enterprise   | 1000.00  | 850.00 [RED: got 900.00] |
```

- **Outcome:** Creates a shared, executable specification pinned at the scenario level while developers decompose internal classes under xUnit.

### How to Apply
1. Reserve FIT/Fitnesse (or modern table-driven acceptance tools) for multi-class domain workflows where business stakeholders collaborate on examples.
2. Keep fixture glue classes thin so business logic stays inside production classes testable by xUnit.
3. Run acceptance suites separately from the sub-second developer unit-test loop.
- **Where to use:** Higher-level scenario pinning across multiple legacy classes and aligning business analysts with developers.
- **When NOT to use:** Do not replace fast unit tests with FIT/Fitnesse tables—high-level tables cannot replace sub-10ms class-level error localization.
- **Verification:** Stakeholders can read the HTML/wiki table directly and see green/red pass/fail status without reading production source code.

### Trade-Offs & Common Mistakes
- **xUnit for multi-class integration tests vs. FIT/Fitnesse wiki tables?** xUnit requires zero extra fixture layer and stays purely in code for developers; FIT/Fitnesse adds a small fixture adapter cost but unlocks direct business-stakeholder collaboration and living documentation.
- [Anti-pattern] Putting production business logic inside FIT fixture glue classes instead of production domain classes.
- [Anti-pattern] Using multi-class acceptance tables as the sole feedback loop during fine-grained legacy refactoring.

### Links
- [extends] **legacy-code/working-with-feedback**: Fulfills Chapter 2's 'Higher-Level Testing' (p. 14) role by showing how FIT/Fitnesse pins down multi-class scenarios alongside xUnit.
- [extends] **ai-engineering/evaluation-methodology**: Parallels AIE's separation between developer component evals and stakeholder-aligned golden evaluation datasets/rubrics.

- **Search terms:** general test harnesses FIT Framework for Integrated Tests Ward Cunningham HTML tables green red cells Fitnesse wiki Robert Martin Micah Martin hierarchical suites

---

## All 0 Inspected Figures (Original Redraws)

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] OpenRewrite v8.x (Docs & Release Stream Through 2026): Format-Preserving Lossless Semantic Tree (LST) Refactoring Recipes Across Entire Repositories (2026-12-30)
- **Primary source:** https://docs.openrewrite.org/ (OpenRewrite & Moderne Open-Source Maintainers · OpenRewrite Official Documentation & GitHub Release Stream)
- **What changed:** OpenRewrite matured through 2025–2026 into an industry-standard automated refactoring engine operating on type-attributed Lossless Semantic Trees (LSTs) across Java, Kotlin, Groovy, Python, TypeScript, YAML, XML, and Maven/Gradle builds—executing deterministic, format-preserving framework upgrades (e.g., JUnit 4 -> 5, Spring Boot 2 -> 3/4, Java 8 -> 21/25), API migrations, and duplication-removal recipes across thousands of repositories automatically.
- **Relation to Ch. 5:** Updates Chapters 5, 21, and 23: dramatically expands Chapter 5's single-IDE Refactoring Browser / Extract Method safety model into repository-wide deterministic AST/LST recipes that guarantee signature preservation and type safety without manual edits, while still requiring tests for non-trivial behavioral or business-logic migrations.
- **Engineering takeaway:** Run deterministic OpenRewrite LST recipes in dedicated mechanical PRs before writing manual edits when upgrading legacy frameworks, deprecated APIs, or test runners across large repositories.

### [UPDATES] JUnit Framework r6.1.3 (Aug 2026) & Catch2 v3.16.1 (Oct 2026): Annotation/Extension Architectures, Parameterized Tests & Modern C++ Test Discovery (2026-08-07)
- **Primary source:** https://github.com/junit-team/junit-framework/releases/tag/r6.1.3 (JUnit Team & Catch2 Maintainers (Martin Hořeňovský et al.) · JUnit Framework Release r6.1.3 (paired with Catch2 Release v3.16.1))
- **What changed:** JUnit evolved from Chapter 5's JUnit 3 (`extends TestCase`, `test*` reflection naming, `try { ... fail(); } catch` exception boilerplate) through JUnit 5 to JUnit Framework 6 (`r6.1.3`, Aug 2026), featuring `@Test`, `@ParameterizedTest`, `assertThrows`, composable `@ExtendWith` extensions, and parallel execution; in C++, Catch2 `v3.16.1` (Oct 2026) superseded Feathers' CppUnitLite with expression-decomposing `REQUIRE(a == b)`, nested `SECTION` fixtures, and compiled library separation for fast incremental rebuilds.
- **Relation to Ch. 5:** Updates Chapter 5: replaces 2004 harness mechanics (JUnit 3 inheritance, CppUnitLite hand-rolled macros, NUnit 2, FIT tables) while fully preserving Feathers' four unit-test speed/isolation rules (<100ms, zero DB/network/filesystem/environment config).
- **Engineering takeaway:** Adopt JUnit 5/6 (`@ParameterizedTest`, `assertThrows`) on JVM and Catch2 v3 (compiled library target, not header-only) in C++ to maximize Chapter 2's sub-second feedback loop and Chapter 7's build-time discipline.
