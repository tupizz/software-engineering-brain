# WELC Chapter 9: I Can't Get This Class into a Test Harness

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 105–136 (PDF 128–159)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch09-class-into-test-harness
- **Verification:** 9/10 (2027-01-01) · Ledger 12/12 extracted

> **Plain-language summary:** The single hardest step in legacy code is often instantiating a class in a test harness—blocked by hard-to-create objects, build/include tangles, bad constructor side effects, or heavy constructor work needing sensing. Rather than over-analyzing upfront, start with a construction test and let the compiler reveal obstacles, then choose the surgical dependency-breaking technique that matches the exact obstacle across seven canonical patterns—without creating cluttered parallel interface hierarchies or breaking C++ destructor/virtual-constructor semantics.

## §9.1 · The 4 Instantiation Obstacles & The Case of the Irritating Parameter (Construction Tests, Extract Interface, Test vs. Prod Code, Pass Null & Null Object Pattern) (pp. 105–113)

> **Plain idea:** Four recurring barriers stop us from instantiating legacy classes: objects hard to create, test harnesses that won't build, bad constructor side effects, and heavy constructor work we must sense. Always begin by writing an assertion-less construction test (`new CreditValidator()`) so the compiler lists what blocks you. When a constructor demands an 'irritating parameter' like `RGHConnection` (which connects to a live server), break it with `Extract Interface` (`IRGHConnection` + `FakeConnection`), `Pass Null` (safe in Java/C#, perilous in C/C++), or `Subclass and Override Method`—while using Null Object (not raw `null`) in production.

**The 4 Most Common Instantiation Problems (p. 105):** (1) Objects of the class can't be created easily; (2) the test harness won't easily build with the class in it; (3) the constructor we need has bad side effects; (4) significant work happens in the constructor and we need to sense it.

**Construction Tests & `CreditValidator` / `RGHConnection` (Figures 9.1–9.2, pp. 106–110):** Don't spend hours analyzing upfront—**just write a construction test** (`public void testCreate() { CreditValidator v = new CreditValidator(); }`) without an assertion and let the compiler tell you what's missing (delete or rename it once instantiation works). `CreditValidator(RGHConnection, CreditMaster, String)` (needing a new `getValidationPercent()` method) takes two collaborators: `CreditMaster("crm2.mas", true)` loads a fast read-only file (acceptable at first), whereas `RGHConnection(port, name, passwd)` connects to a slow, flaky live server—making it an **irritating parameter** (Fig. 9.1). Applying **`Extract Interface` (362)** produces `IRGHConnection` (`connect`, `disconnect`, `RFDIReportFor`, `ACTIOReportFor`, Fig. 9.2), letting us build `FakeConnection implements IRGHConnection` with empty/null stub methods and a `public RFDIReport report;` field.

**Sidebar — Test Code vs. Production Code (p. 110):** Test-helper fakes do NOT need to obey production encapsulation rules (public mutable fields and no-op stubs are totally acceptable because fakes never ship to production). **However, test code MUST still be clean, readable, and easy to change**—for instance, Feathers notes the first three setup lines duplicated between `testNoSuccess` and `testAllPassed100Percent` should be extracted into `setUp()`.

**Sidebars — `Pass Null` (p. 111) vs. `Null Object Pattern` (p. 112) & `Subclass and Override` (pp. 112–113):** When `getValidationPercent()` doesn't touch `CreditMaster`, you can pass `null` in tests (`new CreditValidator(connection, null, "a")`)—even starting with `new CreditValidator(null, null, "a")` and filling parameters only when exceptions prove they're used. **Language critical caveat:** `Pass Null` works wonderfully in Java, C#, and managed languages whose runtime throws catchable exceptions on null dereference; in **C and C++**, unless the runtime catches null pointers, `Pass Null` leads to mysterious crashes (if lucky) or **silent memory corruption (if unlucky)**! Never pass `null` in production code when avoidable—use the **Null Object Pattern** (`NullEmployee` whose `pay()` is a no-op), **with one sharp trap**: counting loop iterations (`employeesPaid++`) miscounts whenever `NullEmployee` is returned! Null Objects shine specifically when clients do NOT need to care whether an operation succeeded. Finally, if `RGHConnection`'s constructor calls `connect()`, **`Subclass and Override Method` (401)** offers a third path without extracting an interface—provided overriding doesn't alter behavior under test.

### Principle: Let a Construction Test Drive Discovery, Then Break Irritating Parameters via Extract Interface, Pass Null (Managed Languages Only), or Subclass & Override
- **Rule:** Start by instantiating the class in a bare test to let the compiler expose blockers; fake active irritating parameters with Extract Interface, Pass Null for unused parameters in exception-safe runtimes (never C/C++ raw pointers), and keep Null Object for production.
- **Rationale:** Empirical compilation beats speculative reading, and separating test-only shortcuts from production hygiene prevents memory corruption and null-check sprawl.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Lists the 4 most common class-instantiation problems (p. 105).
- Introduces construction tests and walks through `CreditValidator`, `RGHConnection` (Figures 9.1–9.2), `IRGHConnection`, `FakeConnection`, and `CreditMaster` (pp. 106–110).
- Presents the 'Test Code vs. Production Code' sidebar (breaking encapsulation on fakes is fine, but remove test duplication into `setUp()`) (p. 110).
- Presents 'Pass Null' (warns of C/C++ silent memory corruption) and 'Null Object Pattern' (`NullEmployee` + `employeesPaid++` counting bug) sidebars (pp. 111–112).

**What we infer:**
- Starting a Java/C# construction test with all-`null` arguments immediately reveals which constructor arguments are actually dereferenced in the constructor versus merely stored for later methods.

*The code below reproduces Feathers' exact `FakeConnection` + `Pass Null` Java harness for `CreditValidator` (pp. 109–111).*

### Worked Example (Created): CreditValidator Harness Using IRGHConnection FakeConnection & Pass Null for CreditMaster (pp. 109–111)
- **Scenario:** `CreditValidator(RGHConnection, CreditMaster, String)` needs a test for `getValidationPercent()` without hitting a live server or loading unused policy files.
- **Implementation:** Extract `IRGHConnection`, supply `FakeConnection` with public `report` field, and pass `null` for unused `CreditMaster` inside the JUnit test.

```text
public class FakeConnection implements IRGHConnection {
    public RFDIReport report;
    public void connect() {}
    public void disconnect() {}
    public RFDIReport RFDIReportFor(int id) { return report; }
    public ACTIOReport ACTIOReportFor(int customerID) { return null; }
}

// In CreditValidatorTest:
FakeConnection connection = new FakeConnection();
CreditValidator validator = new CreditValidator(connection, null, "a"); // Pass Null in Java test
connection.report = new RFDIReport(...);
validator.validateCustomer(new Customer(...));
assertEquals(100.0, validator.getValidationPercent(), THRESHOLD);
```

- **Outcome:** Fast, deterministic unit test with zero network calls and zero unnecessary file I/O.

### How to Apply
1. Write a bare construction test (`new TargetClass()`) and let compiler errors guide parameter discovery.
2. Try `Pass Null` first for unused parameters (ONLY in null-exception-safe languages like Java/C#, never raw C/C++ pointers).
3. For active irritating parameters (live network/DB/hardware), apply `Extract Interface` (or `Subclass and Override Method` if side effect is in an overridable method) and create a simple test-only fake.
4. Factor duplicated test setup into `setUp()` while keeping fake helper classes minimal.
- **Where to use:** Any class whose constructor accepts concrete collaborators that talk to servers, databases, or expensive infrastructure.
- **When NOT to use:** Never use `Pass Null` in C/C++ without guaranteed null-dereference trapping, and never leak `Pass Null` into production code where Null Object belongs.
- **Verification:** Target class instantiates cleanly in <10ms with zero live network/DB connections and clean `setUp()` reuse.

### Trade-Offs & Common Mistakes
- **Pass Null vs. Fake Object vs. Null Object?** Pass Null is fastest in managed-language tests when the collaborator is never dereferenced; Fake Objects are needed when methods on the collaborator are called or sensed; Null Objects belong in production code only when callers don't care if the operation was a no-op.
- [Anti-pattern] Using `Pass Null` in C/C++ unit tests where dereferencing null can silently corrupt memory instead of failing cleanly.
- [Anti-pattern] Using `NullEmployee` inside a loop that unconditionally increments `employeesPaid++`, producing silent business-logic bugs.
- [Anti-pattern] Over-engineering test fakes with private fields/getters while leaving copy-pasted setup code across every test method.

### Links
- [extends] **legacy-code/sensing-and-separation**: Extends Chapter 3's Fake Object concept (`FakeDisplay`) with `IRGHConnection`/`FakeConnection`, test-vs-production coding rules, and `Pass Null` shortcuts.

- **Search terms:** Irritating Parameter construction test CreditValidator RGHConnection IRGHConnection FakeConnection CreditMaster Test Code vs Production Code setUp Pass Null C++ silent memory corruption Null Object Pattern NullEmployee employeesPaid bug Subclass and Override Method

---

## §9.2 · Hidden Dependencies (`Parameterize Constructor` with Zero Caller Churn) & Construction Blobs (`Supersede Instance Variable` vs. C++ Virtual-in-Constructor Trap) (pp. 113–118)

> **Plain idea:** When a constructor secretly instantiates an external resource (`new mail_service` inside `mailing_list_dispatcher`), `Parameterize Constructor` externalizes it WITHOUT breaking existing callers by overloading the original signature (via an `initialize()` helper in C++ or `: this(new MailService())` chaining in C#/Java). When a constructor instead builds a tangled 'construction blob' (`WatercolorPane` creating panels and a `FocusWidget` cursor from each other) and C++ forbids virtual factory overrides inside constructors, `Supersede Instance Variable` lets tests swap in a fake afterward—provided you handle C++ `delete` ownership carefully and never call superseding setters in production.

**The Case of the Hidden Dependency (`mailing_list_dispatcher`, pp. 113–116):** A C++ class `mailing_list_dispatcher` looks easy to construct (`mailing_list_dispatcher()`), yet its initializer list secretly allocates `service(new mail_service)`, calls `service->connect()`, registers with magic number `client_type = 12`, and sends real emails if tested. The primary fix is **`Parameterize Constructor` (379)** plus `Extract Interface` (362). Developers often hesitate because they assume all existing callers must change—false! In **C++**, extract the constructor body into `void initialize(mail_service *service)` (safe without tests via `Preserve Signatures`, p. 312), call `initialize(service)` from the new parameterized constructor, and keep the zero-arg `mailing_list_dispatcher()` calling `initialize(new mail_service)` so production callers are untouched. In **C# and Java**, constructor chaining makes it even cleaner: `public MailingListDispatcher() : this(new MailService()) {}`. Feathers prefers `Parameterize Constructor` over `Extract and Override Getter` (352), `Extract and Override Factory Method` (350), and `Supersede Instance Variable` (404) whenever the created object has no complex construction dependencies of its own.

**The Case of the Construction Blob (`WatercolorPane`, pp. 116–118):** In C++, `WatercolorPane(Form *border, WashBrush *brush, Pattern *backdrop)` constructs `anteriorPanel = new Panel(border)`, `backgroundPanel = new Panel(border, backdrop)`, and `cursor = new FocusWidget(brush, backgroundPanel)`. Externalizing everything via `Parameterize Constructor` would explode the parameter list and burden clients. Worse, **`Extract and Override Factory Method` (350) DOES NOT WORK in C++ constructors**: C++ does NOT resolve virtual function calls inside a base constructor to derived-class overrides (and even in Java/C#, calling overridden methods from a base constructor is risky because derived overrides may touch uninitialized base fields!).

**`Supersede Instance Variable` (404) & Strict Resource Caveats (pp. 117–118):** Add a post-construction swap method: in C++, `void supersedeCursor(FocusWidget *newCursor) { delete cursor; cursor = newCursor; }` (then extract interface/implementer on `FocusWidget` and inject `TestingFocusWidget` in `TEST(renderBorder, WatercolorPane)`). **Critical caveats:** (1) In C++, calling `delete cursor` requires verifying what `FocusWidget`'s destructor destroys—if it destroys shared arguments passed to its constructor (`brush`, `backgroundPanel`), you can cause subtle crashes/double-frees! (2) In Java/GC languages (`void supersedeCursor(FocusWidget newCursor) { cursor = newCursor; }`), memory is collected automatically, **yet you must NEVER call superseding methods in production code** because replacing objects that hold non-memory resources (files, sockets, handles) leaks resources. Feathers avoids `Supersede Instance Variable` whenever possible, reserving it primarily for C++ constructors where `Extract and Override Factory Method` is blocked.

### Principle: Prefer Parameterize Constructor with Preserved Overloads; Fall Back to Supersede Instance Variable Only When C++ Construction Blobs Block Factory Overrides
- **Rule:** Externalize simple hidden constructor allocations via Parameterize Constructor while keeping the original constructor signature intact; use Supersede Instance Variable sparingly (mainly in C++ constructors) and audit destructor/resource ownership.
- **Rationale:** Preserved constructor overloads eliminate caller churn while Supersede Instance Variable works around C++'s non-polymorphic constructor dispatch at the cost of extra resource-management vigilance.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks through C++ `mailing_list_dispatcher` (`client_type = 12`, `initialize(mail_service*)` preserving zero-arg ctor) and C# `: this(new MailService())` chaining (pp. 113–116).
- Walks through C++ `WatercolorPane` (`anteriorPanel`, `backgroundPanel`, `cursor = new FocusWidget(...)`) and explains why `Extract and Override Factory Method` fails in C++ constructors and risks uninitialized fields in Java/C# (pp. 116–117).
- Demonstrates `supersedeCursor` in C++ (requiring `delete cursor` destructor safety audit) and Java (forbidding production use due to non-memory resource leaks) (pp. 117–118).

**What we infer:**
- In modern C++11+, delegating constructors (`mailing_list_dispatcher() : mailing_list_dispatcher(new mail_service) {}`) replicate C#/Java constructor chaining directly, eliminating the need for a separate `initialize()` helper.

*The blueprint contrasts Feathers' exact C++ `mailing_list_dispatcher` (`Parameterize Constructor`) and `WatercolorPane` (`Supersede Instance Variable`) patterns from pp. 114–118.*

### Worked Example (Created): Hidden Dependency (`mailing_list_dispatcher`) vs. Construction Blob (`WatercolorPane`) in C++ (pp. 114–118)
- **Scenario:** Two C++ classes hide external allocations inside constructors: one allocates a standalone `mail_service`, while the other constructs a multi-object `Panel`/`FocusWidget` blob.
- **Implementation:** Use `Parameterize Constructor` + `initialize()` overload for `mailing_list_dispatcher`; use `Supersede Instance Variable` (`supersedeCursor`) for `WatercolorPane` because C++ forbids virtual factory overrides in constructors.

```text
// Case 9.2: Parameterize Constructor (zero caller churn)
mailing_list_dispatcher::mailing_list_dispatcher() { initialize(new mail_service); }
mailing_list_dispatcher::mailing_list_dispatcher(mail_service *s) { initialize(s); }

// Case 9.3: Supersede Instance Variable (C++ construction blob)
void WatercolorPane::supersedeCursor(FocusWidget *newCursor) {
    delete cursor; // Audit FocusWidget::~FocusWidget() ownership first!
    cursor = newCursor;
}
```

- **Outcome:** Both classes become testable with fake collaborators without rewriting production call sites or triggering undefined virtual-constructor dispatch.

### How to Apply
1. Inspect the constructor: if it creates a standalone collaborator (`new mail_service`), apply `Parameterize Constructor` while keeping the original constructor signature delegating to it.
2. If the constructor builds an interdependent blob of objects, use `Extract and Override Factory Method` in Java/C# (checking field initialization safety).
3. In C++ constructors where virtual factory overrides don't dispatch to subclasses, fall back to `Supersede Instance Variable`, audit the destructor before `delete`, and keep the superseding method strictly out of production callers.
- **Where to use:** Constructors that call `new` directly on network, mail, UI, or database dependencies.
- **When NOT to use:** Avoid `Supersede Instance Variable` whenever `Parameterize Constructor` or `Extract and Override Factory Method` works cleanly.
- **Verification:** Zero production call sites needed editing, fake collaborators sense constructor/post-constructor behavior cleanly, and zero memory/resource leaks occur.

### Trade-Offs & Common Mistakes
- **Parameterize Constructor vs. Extract and Override Factory Method vs. Supersede Instance Variable?** Parameterize Constructor is cleanest for standalone deps; Factory Method handles blobs in Java/C# (with uninitialized-field caution) but fails in C++ constructors; Supersede works in C++ blobs but carries destructor/resource hazards.
- [Anti-pattern] Attempting `Extract and Override Factory Method` inside a C++ constructor expecting virtual dispatch to invoke the testing subclass override.
- [Anti-pattern] Calling a `supersede*()` test hook from production code or deleting a superseded C++ pointer without checking whether its destructor frees shared objects.

### Links
- [extends] **legacy-code/dependency-breaking-techniques**: Chapter 25 provides full step-by-step recipes for `Parameterize Constructor` (p. 379), `Extract and Override Factory Method` (p. 350), and `Supersede Instance Variable` (p. 404).

- **Search terms:** Hidden Dependency mailing_list_dispatcher mail_service client_type 12 Parameterize Constructor initialize Preserve Signatures Construction Blob WatercolorPane FocusWidget Extract and Override Factory Method C++ virtual constructor Supersede Instance Variable delete destructor

---

## §9.3 · Irritating Globals/Singletons (`Introduce Static Setter`, `resetForTesting`, 3 Singleton Reasons & Layering) and Horrible C++ `#include` Dependencies (Link Seam Test Programs) (pp. 118–130)

> **Plain idea:** Global variables and Singletons (`PermitRepository.getInstance()`) destroy code opacity and test isolation because every test should be its own mini-application. Relax the singleton via `Introduce Static Setter` (`setTestingInstance` + `protected` constructor + `TestingPermitRepository` or `IPermitRepository`)—or `resetForTesting()` when public methods suffice—while protecting invariants with build/runtime checks. In C++, when a 200-method class (`Scheduler`) drags in tens of thousands of transitive `#include` lines, build a temporary separate test program in the same directory using Link Seam stubs (`Fakes.h`) until you split the monster class.

**Frameworks vs. True Reuse & Why Globals Hurt (`Facility` / `PermitRepository`, pp. 118–120):** Feathers opens by contrasting modern frameworks (ASP.NET, Java Struts, xUnit — 'things that use our code') against old-style component reuse ('we are kidding ourselves' if we can't pull a random class into a test harness). Global state like `PermitRepository.getInstance().findAssociatedPermit(notice)` (called across 10+ classes in `Facility`'s building-permit app) ruins **opacity** (unlike clean `Account.deposit(1); getBalance()`, callers have no clue what hidden state is read/mutated) and breaks test isolation (every test must behave as a mini-application).

**`Introduce Static Setter` (372) vs. `resetForTesting()` Sidebar (pp. 121–126):** Add `public static void setTestingInstance(PermitRepository newInstance)` to swap in a test instance. Alternatively (**p. 122 sidebar**), add `resetForTesting() { instance = null; }` called in `setUp()` **and `tearDown()`**—which works ONLY when public methods on the singleton let you configure all needed state without hitting external resources; if the singleton talks to a DB or lacks setters, `Introduce Static Setter` + subclassing (`TestingPermitRepository extends PermitRepository` with a `protected` constructor) is superior. When dependencies on the singleton are huge, extract `IPermitRepository` (`Extract Interface` + `Lean on the Compiler`, or `Extract Implementer` if no IDE tool) so `instance` and `setTestingInstance` use the interface. Specifically (pp. 125–126), `IPermitRepository` declares signatures for **all public non-static methods** of `PermitRepository` (excluding static methods like `getInstance()` and `setTestingInstance()`), while `private static IPermitRepository instance`, `public static void setTestingInstance(IPermitRepository newInstance)`, and `public static IPermitRepository getInstance()` are all typed as `IPermitRepository`.

**3 Legitimate Reasons for Single Instance vs. Real Motivation & Removing Globals Long-Term (pp. 122–127):** People justify Singletons for 3 reasons: (1) modeling one real-world entity (circuit board, permit DB); (2) catastrophic danger if two exist (**two nuclear control rod controllers!**); (3) finite resources (disk, memory, licenses). Yet most Singletons actually exist just to get a convenient global variable! Even for legitimate cases, you can relax the `private` constructor to `protected` and enforce safety via a **build-system scan** banning non-test calls to `setTestingInstance`, a **runtime alarm/suspend**, or team rules (pre-OO languages built safe systems without private constructors). Long-term, eliminate globals with `Parameterize Method` (can clutter method lists) or `Parameterize Constructor` (adds fields—if thousands of objects suddenly need DB refs, your app lacks layering!). Exercise: search for any global—most are *globally accessible* but only used in a few places; if truly used everywhere, see Ch. 15 & Ch. 17. Feathers spells out the exact downsides of both long-term refactorings (p. 126): `Parameterize Method` (383) can produce **many additional distracting methods/overloads** that make classes harder to understand, while `Parameterize Constructor` (379) adds an **extra field to every live instance** (requiring every creating class to hold access to the dependency too), which across thousands of runtime objects can **substantially increase application memory footprint** — usually a symptom of missing responsibility separation.

**The Case of the Horrible Include Dependencies (`Scheduler` in C++, pp. 127–130):** Unlike Java `import` / C# `using` (which read compact metadata from compiled classes), C++ textually `#include`s and reparses declarations—transitively dragging in tens of thousands of lines. To instantiate a huge 200+ method C++ `Scheduler` (`Meeting.h`, `MailDaemon.h`, `SchedulerDisplay.h`, `DayTime.h`): (1) place `SchedulerTests` in the **same directory** (avoiding inconsistent include paths); (2) add `#include` directives **one at a time** rather than copying all includes from `Scheduler.cpp`; (3) break painful link dependencies like `SchedulerDisplay::displayEntry` using a **Link Seam** stub inline or shared via `#include "Fakes.h"`, compiled as a **separate test executable/program** (because C++ allows only one definition per method per program). **Serious downsides (p. 130):** requires a separate build program, does NOT clean up language-level dependencies, and duplicate fake method definitions must be maintained—so reserve this strictly as a temporary refactoring beachhead for massive C++ god classes until smaller tested classes replace it.

### Principle: Relax Singletons Surgically with Static Setters (Enforced by Build Checks) and Use Separate C++ Link-Seam Test Programs Only as Temporary Beachheads
- **Rule:** Break global singleton lock-in via Introduce Static Setter (with protected constructor + Testing subclass or extracted interface) or resetForTesting(); reserve separate C++ Link-Seam test executables strictly for massive include-tangled legacy classes under decomposition.
- **Rationale:** Both tactics unlock immediate test isolation where widespread global or transitive-header coupling would otherwise stall refactoring for weeks, while flagging the deeper layering debt to clean up afterward.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks through Java `Facility` & Singleton `PermitRepository` (`Introduce Static Setter`, `TestingPermitRepository`, `IPermitRepository`) plus the `resetForTesting()` sidebar (pp. 118–126).
- Lists the 3 real reasons for single-instance enforcement (real-world 1-of-a-kind, catastrophic collision like nuclear control rods, resource limits) vs. global-variable convenience, plus build/runtime guardrails (pp. 122–123).
- Distinguishes 'globally accessible' from 'globally used' and notes universal global usage signals missing layering (pp. 126–127).
- Contrasts Java `import`/C# `using` against C++ transitive `#include`, walking through 200-method `Scheduler`, same-directory `SchedulerTests`, `"Fakes.h"`, separate test program, and its 3 serious downsides (pp. 127–130).

**What we infer:**
- Putting a static analysis check in CI that rejects `setTestingInstance(` outside `src/test/` gives you 100% of the safety of a private singleton constructor without sacrificing testability.

*The code pairs Feathers' exact `PermitRepository` static-setter pattern (pp. 121–125) and C++ `Scheduler` Link-Seam `Fakes.h` harness (pp. 129–130).*

### Worked Example (Created): Relaxing Singleton PermitRepository & Isolating C++ Scheduler via Separate Link-Seam Binary (pp. 121–130)
- **Scenario:** Java `Facility` hits singleton `PermitRepository.getInstance()` across 10+ classes; C++ 200-method `Scheduler` pulls in `SchedulerDisplay` and massive transitive headers.
- **Implementation:** Make `PermitRepository()` `protected`, add `setTestingInstance(PermitRepository)`, and inject `TestingPermitRepository` in `setUp()`. For C++ `Scheduler`, place `SchedulerTests` in the same directory and link against `"Fakes.h"` stubbing `SchedulerDisplay::displayEntry` in a separate test binary.

```text
// Java Singleton Relaxation (pp. 124-125):
protected PermitRepository() {}
public static void setTestingInstance(PermitRepository newInstance) { instance = newInstance; }

// C++ Separate Test Binary with Link Seam (p. 130):
#include "TestHarness.h"
#include "Scheduler.h"
#include "Fakes.h" // provides empty SchedulerDisplay::displayEntry(...)
TEST(create, Scheduler) { Scheduler scheduler("fred"); }
```

- **Outcome:** Every test runs isolated without hitting the permit DB or linking full UI/mail daemons, creating a safe foothold to dismantle the legacy coupling.

### How to Apply
1. For a Singleton blocking tests: check if `resetForTesting()` in `setUp()` + `tearDown()` suffices; if the singleton touches external resources, apply `Introduce Static Setter` (`protected` ctor + `Testing*` subclass or extracted interface).
2. Guard `setTestingInstance` with a build-script grep check or runtime check if single-instance integrity is safety-critical.
3. For C++ transitive `#include` explosions on a huge class: start tests in the same directory, add `#include`s one by one, and stub toxic methods in `"Fakes.h"` inside a temporary separate test binary until smaller classes are extracted.
- **Where to use:** Pervasive Singleton/global dependencies across 10+ classes, or monolithic C++ legacy classes with deep transitive header graphs.
- **When NOT to use:** Do not use separate C++ Link-Seam test programs lightly on ordinary classes—it skips fixing language-level dependencies and duplicates definitions.
- **Verification:** Tests pass in any order without leaking singleton state, and no production code calls `setTestingInstance`.

### Trade-Offs & Common Mistakes
- **Introduce Static Setter vs. `resetForTesting()` vs. Parameterize Constructor?** `resetForTesting()` is simplest when public API configures all state cleanly; `Introduce Static Setter` handles DB-backed singletons fast across 10+ classes without removing global coupling; `Parameterize Constructor` actually eliminates the global but requires layering work.
- [Anti-pattern] Leaving a Singleton untouched between tests so test execution order causes flaky failures.
- [Anti-pattern] Copying every `#include` from a huge C++ `.cpp` file blindly into a test file instead of adding headers one by one.
- [Anti-pattern] Using separate C++ Link-Seam test binaries permanently instead of retiring them as the god class is broken into smaller tested classes.

### Links
- [extends] **legacy-code/the-seam-model**: Applies Chapter 4's Link Seam concept directly to break C++ transitive `#include` and linker dependencies on `SchedulerDisplay::displayEntry`.

- **Search terms:** Irritating Global Dependency Facility PermitRepository Singleton Introduce Static Setter setTestingInstance resetForTesting nuclear control rods IPermitRepository globally accessible vs globally used Horrible Include Dependencies C++ Scheduler SchedulerDisplay Fakes.h separate test program

---

## §9.4 · Onion Parameters (`SchedulingTask`: Java vs. C++ Interface Inheritance) & Aliased Parameters (`Permit` Hierarchy Parallel-Interface 'Yuck' vs. `Subclass and Override`) (pp. 130–136)

> **Plain idea:** An 'onion parameter' forces you to construct objects to construct objects (`SchedulingTaskPane` -> `SchedulingTask` -> `Scheduler` & `MeetingResolver`); instead of peeling every layer, cut at the most immediate layer with `Pass Null` or `Extract Interface` (noting C++ needs explicit `SerialTask::run()` delegation where Java inherits it automatically). An 'aliased parameter' (`IndustrialFacility` assigning an `OriginationPermit` into a `Permit` base field) makes `Extract Interface` explode into an ugly parallel interface hierarchy ('Yuck', Fig. 9.5)—solve it cleanly by asking what hurts (`validate()` hitting the DB) and using `Subclass and Override Method` with an inline test subclass (`AlwaysValidPermit`).

**The Case of the Onion Parameter (`SchedulingTaskPane` / `SchedulingTask`, Figure 9.3, pp. 130–132):** Constructors sometimes demand nested graphs of objects inside objects like an onion: `SchedulingTaskPane(SchedulingTask)` requires `SchedulingTask(Scheduler, MeetingResolver) extends SerialTask` (with the sole comfort that at least one class in any compiling system must require zero other objects!). Rather than constructing the whole graph, inspect what your test actually needs from the **most immediate dependency** (`SchedulingTask`): if nothing, `Pass Null` (111); if rudimentary behavior, `Extract Interface` (362) or `Extract Implementer` (356) on `SchedulingTask`. **Critical Java vs. C++ difference (Fig. 9.3, pp. 131–132):** All public methods (like `run()`) live on superclass `SerialTask`, while `SchedulingTask` only overrides protected methods. In **Java**, extracting `interface SchedulingTask { void run(); }` works seamlessly because `SchedulingTask` inherits `SerialTask.run()` automatically. In **C++**, because interfaces are abstract classes with pure virtual functions (`virtual void run() = 0;`), `class SchedulingTask : public SerialTask, public ISchedulingTask` becomes **abstract** unless you explicitly write a delegating override `virtual void run() { SerialTask::run(); }`!

**The Case of the Aliased Parameter (`IndustrialFacility` / `Permit` Hierarchy, Figures 9.4–9.5, pp. 133–136):** `IndustrialFacility extends Facility` takes an `OriginationPermit` (deep concrete chain `Permit` <- `FacilityPermit` <- `OriginationPermit`, Fig. 9.4) and stores either the repository's `associatedPermit` (type `Permit`) OR the passed `OriginationPermit` into field `Permit basePermit;`. Why does `Extract Interface` on `OriginationPermit` fail here? Because **in Java, interfaces cannot inherit from classes**, so `IOriginationPermit` cannot be assigned to `Permit basePermit`! Trying to force interfaces all the way up yields a bloated **one-to-one parallel interface hierarchy** (`IPermit` <- `IFacilityPermit` <- `IOriginationPermit`, Fig. 9.5)—which Feathers bluntly labels **'Yuck'**!

**Precision Severing via `Subclass and Override Method` (401) (pp. 135–136):** Instead of brutally severing an entire class with `Extract Interface`, ask **why** the dependency is painful (hard to create? slow? side effect on filesystem/DB?). In `OriginationPermit`, only `validate()` is toxic—it connects to the live database (upsetting the DBA even if you take him to lunch!). Create `FakeOriginationPermit extends OriginationPermit` exposing helper `becomeValid()`, then declare an **inline local subclass right inside the test method** (`class AlwaysValidPermit extends FakeOriginationPermit { public void validate() { becomeValid(); } }`) and pass `new AlwaysValidPermit()` to `IndustrialFacility`. If toxic dependencies are tangled with logic you need inside `validate()`, extract methods first (using Ch. 22 techniques when no refactoring tool is available).

### Principle: Cut Onion Parameters at the Immediate Layer; Avoid Parallel Interface Hierarchies on Aliased Parameters via Subclass and Override Method
- **Rule:** Break onion chains at the closest constructor parameter (adding delegating overrides in C++ when methods are inherited), and when base-type aliasing blocks Extract Interface, isolate only the toxic method via Subclass and Override Method.
- **Rationale:** Cutting at the outermost skin avoids building deep object graphs, while Subclass and Override preserves superclass type compatibility without cluttering the codebase with 1-to-1 parallel interfaces.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks through `SchedulingTaskPane` -> `SchedulingTask` -> `SerialTask` (Figure 9.3) and highlights Java automatic inheritance vs. C++ pure-virtual explicit delegation `virtual void run() { SerialTask::run(); }` (pp. 130–132).
- Walks through `IndustrialFacility` assigning `OriginationPermit` to `Permit basePermit`, illustrating the 3-level `Permit` hierarchy (Fig. 9.4) and parallel `IPermit`/`IFacilityPermit`/`IOriginationPermit` anti-pattern ('Yuck', Fig. 9.5) (pp. 133–134).
- Solves `OriginationPermit.validate()` DB access via `FakeOriginationPermit` + inline local subclass `AlwaysValidPermit` inside `testHasPermits()` (pp. 135–136).

**What we infer:**
- Inline local test subclasses (`AlwaysValidPermit`) make each test case self-documenting because the exact behavioral override sits three lines above the assertion.

*The code reproduces Feathers' exact C++ `ISchedulingTask` delegation (p. 132) and Java `AlwaysValidPermit` inline subclass (p. 135).*

### Worked Example (Created): C++ Onion Delegation (`ISchedulingTask`) & Java Aliased Inline Override (`AlwaysValidPermit`) (pp. 132, 135)
- **Scenario:** C++ `SchedulingTask` inherits `run()` from `SerialTask`; Java `IndustrialFacility` aliases `OriginationPermit` into a `Permit` field while `validate()` hits a DB.
- **Implementation:** Delegate `virtual void run() { SerialTask::run(); }` in C++ to satisfy pure-virtual `ISchedulingTask`; override only `validate()` via local `AlwaysValidPermit extends FakeOriginationPermit` in Java to preserve `Permit` assignability.

```text
// C++ Onion Parameter (p. 132):
class SchedulingTask : public SerialTask, public ISchedulingTask {
public:
    virtual void run() { SerialTask::run(); }
};

// Java Aliased Parameter (p. 135):
public void testHasPermits() {
    class AlwaysValidPermit extends FakeOriginationPermit {
        public void validate() { becomeValid(); }
    };
    Facility facility = new IndustrialFacility(Facility.HT_1, "b", new AlwaysValidPermit());
    assertTrue(facility.hasPermits());
}
```

- **Outcome:** Zero onion construction boilerplate and zero parallel interface clutter, with fast deterministic unit tests.

### How to Apply
1. For an onion parameter chain, target ONLY the most immediate constructor argument (`Pass Null` if unused; `Extract Interface`/`Extract Implementer` if needed).
2. In C++, add explicit `BaseClass::method()` forwarding when implementing a newly extracted pure-virtual interface using inherited methods.
3. When an extracted interface breaks superclass assignment (`Permit basePermit = permit`), abandon parallel interfaces and use `Subclass and Override Method` on the specific offending method (`validate()`).
- **Where to use:** Deeply nested constructor object graphs (onion parameters) and multi-level concrete inheritance hierarchies aliased to base types.
- **When NOT to use:** Do not build 1-to-1 parallel interface hierarchies (`IPermit`/`IFacilityPermit`/`IOriginationPermit`) unless your back is genuinely against the wall (e.g., `final`/`sealed` classes).
- **Verification:** Class under test instantiates without building transitive onion layers and without introducing parallel mirror interfaces.

### Trade-Offs & Common Mistakes
- **Extract Interface (brutal full severing) vs. Subclass and Override Method (surgical partial severing)?** Extract Interface cleanly decouples everything when no base-class aliasing exists; Subclass and Override preserves base-class compatibility and cuts only the toxic method (as long as the class isn't `final`/`sealed` and the bad dependency isn't tangled inside a monster method).
- [Anti-pattern] Peeling an entire 5-layer onion of concrete dependencies inside unit test setup instead of faking the immediate parameter.
- [Anti-pattern] Creating parallel 1-to-1 interface hierarchies (`IPermit`, `IFacilityPermit`, `IOriginationPermit`) whenever a subclass is assigned to a base field.

### Links
- [extends] **legacy-code/method-into-test-harness**: Chapter 10 picks up immediately after class instantiation—including when `sealed`/`final` classes block `Subclass and Override Method` (Section 10.2).

- **Search terms:** Onion Parameter SchedulingTaskPane SchedulingTask SerialTask ISchedulingTask pure virtual delegation Aliased Parameter IndustrialFacility Permit FacilityPermit OriginationPermit IPermit IFacilityPermit IOriginationPermit Yuck parallel interface hierarchy FakeOriginationPermit AlwaysValidPermit Subclass and Override Method

---

## All 5 Inspected Figures (Original Redraws)

### Figure 9.1 (p. 108, PDF 131) — RGHConnection (Irritating Parameter)
- **What it shows:** UML class box for `RGHConnection` showing constructor `+ RGHConnection(port : int, name : String, password : String)`, public methods `+ connect()`, `+ disconnect()`, `+ RFDIReportFor(id : int) : RFDIReport`, `+ ACTIOReportFor(customerID : int) : ACTIOReport`, and private helpers `- retry()`, `- formPacket() : RFPacket`.
- **How to read:** Notice the mix of connection mechanics (`connect`/`disconnect`/`retry`) and business queries (`RFDIReportFor`/`ACTIOReportFor`)—with live server connection triggered right inside the constructor.
- **Key insight:** Concrete parameters that open live external connections inside constructors block fast, deterministic unit testing.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-9-1.svg

```text
+----------------------------------------------------------+
|                      RGHConnection                       |
+----------------------------------------------------------+
| + RGHConnection(port, name, password)                    |
| + connect() / + disconnect()                             |
| + RFDIReportFor(id : int) : RFDIReport                   |
| + ACTIOReportFor(customerID : int) : ACTIOReport         |
| - retry() / - formPacket() : RFPacket                    |
+----------------------------------------------------------+
```

### Figure 9.2 (p. 109, PDF 132) — RGHConnection After Extracting IRGHConnection Interface
- **What it shows:** UML realization diagram where `RGHConnection` implements `«interface» IRGHConnection` exposing only the four public non-constructor operations (`connect`, `disconnect`, `RFDIReportFor`, `ACTIOReportFor`).
- **How to read:** Compare with Figure 9.1: private methods (`retry`, `formPacket`) and the live-connecting constructor stay strictly on concrete `RGHConnection`, freeing `CreditValidator` to accept `FakeConnection`.
- **Key insight:** Extracting an interface leaves constructor side effects behind in the concrete class while exposing a clean seam for test fakes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-9-2.svg

```text
<<interface>> IRGHConnection (+connect, +disconnect, +RFDIReportFor, +ACTIOReportFor)
                        ^
                        : (implements)
                 [RGHConnection]
```

### Figure 9.3 (p. 132, PDF 155) — SchedulingTask Implementing Interface via Inherited SerialTask::run()
- **What it shows:** UML diagram where concrete `SchedulingTask` (annotated 'has no implementation of run() directly') realizes `«interface» SchedulingTask (+ run())` via dashed arrow AND inherits from `SerialTask (+ run())` via solid arrow.
- **How to read:** Look at the yellow note: in Java, inheriting `SerialTask.run()` satisfies the interface automatically; in C++, `SchedulingTask` must explicitly define `virtual void run() { SerialTask::run(); }`.
- **Key insight:** Breaking an onion parameter at the immediate class works even when its public methods live on a superclass—with one extra forwarding line required in C++.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-9-3.svg

```text
<<interface>> SchedulingTask (+run())      [SerialTask (+run())]
                   ^                                ^
                   : (implements)                   | (extends)
                   +---- [SchedulingTask] ----------+
                         (note: has no own run() impl)
```

### Figure 9.4 (p. 134, PDF 157) — The Permit Hierarchy (Case of the Aliased Parameter)
- **What it shows:** Three-level concrete UML inheritance chain: `Permit` <|--- `FacilityPermit` <|--- `OriginationPermit`.
- **How to read:** Trace upward from `OriginationPermit`: because `IndustrialFacility` assigns an `OriginationPermit` into a `Permit basePermit` field, extracting an interface only on the bottom class breaks type compatibility.
- **Key insight:** Aliasing a subclass parameter into a superclass field prevents isolated single-class `Extract Interface` in languages where interfaces cannot extend classes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-9-4.svg

```text
[Permit] <--- [FacilityPermit] <--- [OriginationPermit]
```

### Figure 9.5 (p. 134, PDF 157) — Permit Hierarchy with Parallel Extracted Interfaces ('Yuck')
- **What it shows:** Two parallel three-level hierarchies side by side: concrete `Permit` <- `FacilityPermit` <- `OriginationPermit` each realizing a mirror interface `IPermit` <- `IFacilityPermit` <- `IOriginationPermit`.
- **How to read:** Observe the cluttered 1-to-1 mirroring across all 6 types—Feathers explicitly marks this 'Yuck' and replaces it with `Subclass and Override Method` on `OriginationPermit.validate()`.
- **Key insight:** When `Extract Interface` forces a parallel interface hierarchy, pivot to `Subclass and Override Method` to sever only the offending method cleanly.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-9-5.svg

```text
[Permit]            - - |> <<interface>> IPermit
   ^                                       ^
[FacilityPermit]    - - |> <<interface>> IFacilityPermit
   ^                                       ^
[OriginationPermit] - - |> <<interface>> IOriginationPermit   ("Yuck")
```
