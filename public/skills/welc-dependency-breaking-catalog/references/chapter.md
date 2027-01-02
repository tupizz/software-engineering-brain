# Reference Chapters for `welc-dependency-breaking-catalog`

## Ch. 9: I Can't Get This Class into a Test Harness

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 105–136
- **Focus:** Instantiating Hard Classes
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#class-into-test-harness

> **Core idea:** The fastest way to uncover instantiation blockers is simply to try constructing the class in a test and let the compiler complain; seven recurring obstacle archetypes—from Irritating Parameters and Hidden Dependencies to Singletons, C++ Includes, Onion Parameters, and Aliased Parameters—each have targeted conservative dependency breakers.

### Section-by-Section Map

- **9.1 · The Irritating Parameter, Pass Null & Null Object:** CreditValidator takes an RGHConnection (which dials a remote server) and a CreditMaster. Feathers' first rule: just write 'new CreditValidator()' in a test and let the compiler guide you. If the irritating parameter is never touched by the method under test, Pass Null works immediately in test code (never in production unless guarded with Null Object). When the parameter IS called, apply Extract Interface (IRGHConnection) and supply a slim FakeConnection.
  - Do not over-analyze upfront: try instantiating the class in a test and let the compiler report exact dependencies.
  - Pass Null is a legitimate, fast test-harness tactic when a constructor argument is unused in the scenario being tested.
  - Extract Interface on the irritating parameter (e.g., RGHConnection -> IRGHConnection) unlocks clean Fake injection.
- **9.2 · Hidden Dependency & Construction Blob:** Some classes look easy to instantiate (zero-arg constructor!) until they secretly execute 'new mail_service' inside the constructor (Hidden Dependency)—solved cleanly by Parameterize Constructor (keeping the old constructor delegating to the new one). When a constructor builds an intertwined graph of objects feeding into each other (Construction Blob, like WatercolorPane building Panels and FocusWidget), Parameterize Constructor explodes the parameter list; instead use Extract and Override Factory Method (Java/C#, NOT C++ constructors because virtual dispatch is disabled during C++ construction) or Supersede Instance Variable (adding a test-only setter like supersedeCursor).
  - Hidden Dependency -> Parameterize Constructor (overload old constructor to preserve all callers).
  - Construction Blob -> Extract and Override Factory Method (Java/C#) or Supersede Instance Variable (C++ and GC languages).
  - C++ gotcha: never call virtual factory methods inside a C++ constructor—derived overrides will not run.
- **9.3 · Irritating Global Dependency (Singletons) & Horrible Include Dependencies:** Global Singletons (like PermitRepository.getInstance()) poison unit test isolation and secretly couple constructors to databases. Feathers shows two escapes: Introduce Static Setter (setTestingInstance + relaxing private constructor to protected so tests can subclass the singleton) or resetForTesting() in setUp/tearDown, while questioning whether the Singleton pattern is truly needed vs. passing a shared instance. For C++ Horrible Include Dependencies (where #include pulls 50 headers into the test binary), separate the test into a dedicated executable and use Link Substitution / stubbed method definitions sparingly as a temporary bridge while dismantling the class.
  - Singletons create global hidden state across tests; break them with Introduce Static Setter + protected constructor (or replace with injected instances).
  - Always restore singleton state in tearDown() to prevent cross-test pollution.
  - In C++ include nightmares, a dedicated test executable with Link Substitution is a last-resort bridge—retire it as classes are extracted.
- **9.4 · The Onion Parameter & The Aliased Parameter:** An Onion Parameter requires constructing objects inside objects inside objects (SchedulingTaskPane needs SchedulingTask, which needs Scheduler and MeetingResolver). Cure it at the outermost layer using Pass Null or Extract Interface / Extract Implementer on the immediate parameter (noting C++ requires an explicit forwarding override when inheriting a pure virtual interface alongside a concrete base). An Aliased Parameter occurs when a subclass parameter (OriginationPermit extends FacilityPermit extends Permit) is assigned to a superclass field (Permit basePermit); extracting interfaces all the way up the hierarchy creates ugly parallel hierarchies (IPermit/IFacilityPermit/IOriginationPermit). Instead, use Subclass and Override Method directly on OriginationPermit (FakeOriginationPermit overriding only validate()) to sever just the DB call.
  - Peel Onion Parameters at the outermost boundary only—fake the immediate argument rather than building the entire object graph.
  - Avoid parallel interface hierarchies on Aliased Parameters; use Subclass and Override Method to surgically silence just the offending method.

### Theoretical Foundation

Chapter 9 proves that 'this class is impossible to unit test' is almost always a diagnosis problem, not an absolute wall. Every instantiation obstacle falls into a small taxonomy of constructor/parameter/global/include patterns, and each pattern pairs with one or two surgical techniques from Chapter 25.

Notice the pragmatic progression of invasiveness: try Pass Null first (0 prod edits), then Subclass and Override Method on a parameter (0–1 prod edit), then Extract Interface or Parameterize Constructor (tiny compiler-checked prod edit), and reserve Link Substitution or Supersede Instance Variable for C++/blob extremes.

### Principles & Heuristics

- **Let the Compiler Drive Instantiation Discovery:** Write a minimal test that simply instantiates the target class first; tackle only the dependencies the compiler or runtime actually forces you to resolve. *(Speculative analysis wastes time breaking dependencies that the test scenario never even executes.)*
- **Avoid Parallel Interface Hierarchies:** When a parameter belongs to a multi-level inheritance tree and is aliased to a base type, prefer Subclass and Override Method over extracting interfaces for every level. *(1-to-1 mirrored interface hierarchies clutter the design without addressing the single problematic method (e.g., DB validation).)*

### Inspected Diagrams & Visual Models

#### Figures 9.1, 9.2, 9.4 & 9.5 (p. 131) — Extract Interface (RGHConnection) vs. Parallel Interface Anti-Pattern (Permit Hierarchy)

- **What it shows:** Figs 9.1–9.2 (PDF pp. 131–132) show clean Extract Interface turning concrete RGHConnection into <<interface>> IRGHConnection implemented by both RGHConnection and FakeConnection. By contrast, Figs 9.4–9.5 (PDF p. 157) show the 3-level Permit -> FacilityPermit -> OriginationPermit hierarchy turned into an ugly mirrored IPermit -> IFacilityPermit -> IOriginationPermit ladder—demonstrating why Subclass and Override Method beats Extract Interface for Aliased Parameters.
- **Key insight:** Extract Interface shines on flat concrete collaborators (RGHConnection), whereas deep aliased hierarchies call for surgical Subclass and Override Method on just the offending DB method.

```text
CLEAN (Figs 9.1-9.2):                CLUTTERED ANTI-PATTERN (Fig 9.5):
  <<interface>> IRGHConnection         [Permit] --------> [IPermit]
         ^                                 ^                  ^
    +----+----+                      [FacilityPermit] --> [IFacilityPermit]
[RGHConn] [FakeConn]                       ^                  ^
                                   [OriginationPermit]->[IOriginationPermit]
                                   ==> Better: Subclass OriginationPermit & override validate()!
```

### Worked Practical Examples

#### Breaking Both a Global Singleton and an Aliased Parameter in IndustrialFacility

- **Scenario:** IndustrialFacility's constructor queries PermitRepository.getInstance() (global singleton) AND accepts an OriginationPermit that hits the database inside validate() before assigning it to a base Permit field.
- **Implementation:** Combine two surgical breakers: (1) Introduce Static Setter + protected constructor on PermitRepository to inject a FakePermitRepository in setUp() and reset in tearDown(); (2) Subclass OriginationPermit inline as AlwaysValidPermit overriding validate()—zero parallel interfaces needed.

```text
@Test void facilityAcceptsValidOriginationPermit() {
    PermitRepository.setTestingInstance(new FakePermitRepository());
    try {
        OriginationPermit fakePermit = new FakeOriginationPermit() {
            @Override public void validate() { becomeValid(); } // no DB call!
        };
        Facility facility = new IndustrialFacility(Facility.HT_1, "b", fakePermit);
        assertTrue(facility.hasPermits());
    } finally {
        PermitRepository.resetForTesting(); // prevent cross-test leakage
    }
}
```

- **Outcome:** IndustrialFacility instantiates in <1ms without touching the database or exploding the Permit hierarchy into six interfaces.

### How to Apply

1. Write a 3-line test calling `new TargetClass(...)` and observe the exact compiler or runtime failure.
2. Classify the blocker using the 7 cases (Irritating, Hidden, Construction Blob, Global/Singleton, Horrible Includes, Onion, Aliased).
3. Choose the least-invasive breaker (Pass Null -> Subclass & Override -> Extract Interface / Parameterize Constructor -> Static Setter / Supersede).
4. Restore any modified global/singleton state inside `tearDown()` / `finally`.
5. Verify the bare instantiation test passes before adding behavioral assertions.

- **Where to use:** Whenever attempting to bring an untested legacy class into a fast unit-test harness for the first time.
- **When to avoid:** Avoid leaving Pass Null or Static Setter hacks in production callers—they are strictly test-harness seams.
- **Verification check:** The `testCreate()` test instantiates the class cleanly in memory with zero external network/DB/filesystem hits and zero leaked static state.

### Engineering Trade-Offs

- **Introduce Static Setter on a Singleton vs. refactoring the Singleton out completely?** Removing a Singleton referenced in 200 files before tests exist is perilous. Introduce Static Setter unlocks tests in 5 minutes; once coverage exists, migrate callers incrementally to constructor injection.
- **Supersede Instance Variable vs. Extract & Override Factory Method for Construction Blobs?** Extract & Override Factory Method works cleanly in Java/C# (though watch base initialization order) and prevents constructing the real dependency at all; Supersede Instance Variable works in C++ too, but still executes the original constructor's object creation first and requires careful destructor/resource cleanup.

### The 7 Class-Instantiation Obstacles & Primary Dependency-Breaking Remedies

| Obstacle Case | Symptom | Primary Technique(s) | Key Caution |
| --- | --- | --- | --- |
| Irritating Parameter | Constructor requires heavy concrete collaborator (DB/network) | Pass Null (if unused) or Extract Interface + Fake | Never pass null in production code without Null Object |
| Hidden Dependency | Zero-arg constructor secretly does `new HeavyService()` | Parameterize Constructor (keep old delegating overload) | Preserve original constructor so callers need 0 edits |
| Construction Blob | Constructor builds intertwined graph of dependent objects | Extract & Override Factory Method (Java/C#) or Supersede Instance Variable | C++ forbids virtual dispatch inside constructors; watch delete/destructors |
| Irritating Global Dependency | Calls Singleton (`Repo.getInstance()`) or static global | Introduce Static Setter + protected constructor / resetForTesting | Always reset static state in tearDown() to avoid flaky tests |
| Horrible Include Dependencies | C/C++ `#include` graph drags whole system into test build | Separate test executable + Link Substitution / stubbed methods | Last resort — duplicate stubs add maintenance drag; retire quickly |
| Onion Parameter | Parameter needs objects needing objects needing objects | Pass Null or Extract Interface/Implementer on outermost parameter | In C++, explicitly forward base methods when adding pure virtual interface |
| Aliased Parameter | Subclass parameter stored in superclass field (deep tree) | Subclass and Override Method on the concrete parameter | Do NOT create parallel mirrored interface hierarchies |

### Anti-Patterns & AI-Era Traps

- Creating a 1-to-1 parallel interface hierarchy (IPermit/IFacilityPermit/IOriginationPermit) just to stub one database method.
- LLM Trap: Spinning up Docker/Testcontainers databases for every simple validation test instead of breaking one Irritating Parameter with Extract Interface.

### Big-Picture Connections

- **pragmatic-programmer** (Decoupling & Avoiding Global State): Every Chapter 9 pain point—Singletons, Hidden Dependencies, Onion Parameters—is the downstream tax of ignoring Pragmatic decoupling guidelines.

---

## Ch. 10: I Can't Run This Method in a Test Harness

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 137–150
- **Focus:** Running Trapped Methods
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#method-into-test-harness

> **Core idea:** Even after instantiating a class, running a specific method can be blocked by private visibility, sealed/final/non-virtual 'helpful' language features, or undetectable UI/I/O side effects—solved via visibility promotion or class extraction, Adapt Parameter, and Command/Query-guided method extraction.

### Section-by-Section Map

- **10.1 · The Case of the Hidden (Private) Method:** First check whether you can test the private method through a public method—doing so verifies how the class actually uses it without over-generalizing. When testing through public methods is genuinely painful, Feathers gives a blunt rule: make it public (or protected + TestingSubclass in C++ with `using Base::method`). If making a private method public feels wrong, treat that discomfort as a design smell—it usually signals the class has too many responsibilities and the method belongs publicly on a newly extracted collaborator class. Avoid relying on reflection to cheat private access permanently, because hiding the pain delays fixing bloated classes.
  - Prefer testing private methods indirectly through public callers first.
  - If you truly need direct tests, make the method public or protected+subclass—and listen to any discomfort as a clue to Extract Class.
  - Subverting access via reflection hides structural pain and allows god classes to keep rotting.
- **10.2 · The Case of the 'Helpful' Language Feature (Sealed, Final, Non-Virtual):** Language and framework authors mark classes `sealed` (C# `HttpFileCollection`, `HttpPostedFile`), `final` (Java), or methods non-virtual by default for security or performance—preventing Subclass and Override Method or fake creation. Feathers solves this with Adapt Parameter: wrap the untestable sealed framework type in a tiny thin adapter class implementing a custom interface (`ParameterSource`), change the method signature to accept the interface, and keep the wrapper trivially thin so it needs no complex logic of its own.
  - Sealed/final framework classes block subclassing and mocking; wrap them using Adapt Parameter.
  - Adapt Parameter is one of the rare techniques that does NOT preserve the method signature—double-check all callers with the compiler.
  - Keep adapter wrappers ultra-thin (pure delegation) because the wrapper itself typically sits at the untested framework boundary.
- **10.3 · The Case of the Undetectable Side Effect & Command/Query Separation:** In AccountDetailFrame (a GUI Frame with void performAction(ActionEvent)), business logic is tangled directly with AWT TextField and DetailFrame popups, returning nothing. Feathers extracts performCommand(String) from performAction(), then applies Bertrand Meyer's Command/Query Separation (CQS) while extracting domain-named helper methods—commands that mutate UI (setDescription, setDisplayText) and queries that read values (getAccountSymbol). Subclassing AccountDetailFrame in TestingAccountDetailFrame overrides those seam methods to sense displayText without opening any real window—and reveals two natural classes (SymbolSource and AccountDetailDisplay) ready for extraction.
  - Command/Query Separation (CQS): every method should either modify state (Command, void) OR return a value without side effects (Query)—never both.
  - Extract UI/I/O touches into domain-named command/query methods, then Subclass and Override Method to sense outputs cleanly.
  - Crude initial extractions are fine for safety first—once tests pass, cluster the extracted helpers into dedicated classes.

### Theoretical Foundation

Testing obstacles at the method level almost always reflect blurred boundaries: private methods signal hidden classes waiting to be extracted, sealed framework parameters reveal business logic coupled directly to HTTP/web containers, and void event handlers mix presentation widgets with business rules.

Command/Query Separation transforms opaque void handlers into cleanly separable protocols. Even when an initial extraction like setDescription() looks slightly awkward because it instantiates a frame internally, it opens a safe, compiler-verified seam immediately—and visibly groups which fields belong together for the next Extract Class pass.

### Principles & Heuristics

- **Treat Private-Method Testing Pain as a Class-Extraction Signal:** Do not hide behind reflection hacks to test private methods; promote visibility to unblock tests today and extract a cohesive class when encapsulation feels violated. *(Feeling the pain of exposing internal helpers is healthy feedback that the class violates Single Responsibility.)*
- **Apply Command/Query Separation When Extracting UI/IO Seams:** When carving side effects out of void methods, separate state-mutating commands from side-effect-free queries and name them after domain concepts, not UI widgets. *(Pure queries can be called repeatedly without surprise mutations, and domain names prepare clean collaborators like SymbolSource.)*

### Inspected Diagrams & Visual Models

#### Figures 10.1 & 10.2 (p. 172) — Carving Undetectable GUI Side Effects Out of AccountDetailFrame

- **What it shows:** Fig 10.1 (PDF p. 172) shows AccountDetailFrame after extracting performCommand(String), getAccountSymbol(), setDisplayText(String), and setDescription(String) around display:TextField and detailDisplay:DetailFrame. Fig 10.2 (PDF p. 173) shows the natural responsibility split revealed by field usage: AccountDetailFrame delegates to SymbolSource (owning detailDisplay) and AccountDetailDisplay (owning display).
- **Key insight:** Extracting small command/query seams to test a void GUI handler automatically exposes field-usage clusters that turn into clean collaborators.

```text
Fig 10.1 (Seams Extracted):              Fig 10.2 (Collaborators Revealed):
+-------------------------------+        +--------------------+     +-------------------+
|      AccountDetailFrame       |        | AccountDetailFrame |---->|   SymbolSource    |
| - display, detailDisplay      |  ===>  | + performAction()  |     | - detailDisplay   |
| + performCommand(String)      |        | + performCommand() |     | + getAccountSym() |
| + getAccountSymbol() : String |        +--------------------+     | + setDescription()|
| + setDisplayText(String)      |                  |                +-------------------+
| + setDescription(String)      |                  v
+-------------------------------+        +----------------------+
                                         | AccountDetailDisplay |
                                         | - display : TextField|
                                         | + setDisplayText()   |
                                         +----------------------+
```

### Worked Practical Examples

#### Testing an Undetectable GUI Action Handler via CQS Extraction & Testing Subclass

- **Scenario:** AccountDetailFrame.performAction(ActionEvent) reads from a DetailFrame widget, formats a string, and writes directly to an AWT TextField without returning any value.
- **Implementation:** Extract performCommand(String), getAccountSymbol(), setDescription(), and setDisplayText(). Subclass AccountDetailFrame in tests to stub UI writes and capture displayText.

```text
class TestingAccountDetailFrame extends AccountDetailFrame {
    String displayText = "";
    String accountSymbol = "";
    @Override void setDescription(String desc) { /* skip Frame popup */ }
    @Override String getAccountSymbol() { return accountSymbol; }
    @Override void setDisplayText(String text) { this.displayText = text; }
}

@Test void formatsProjectActivityAccount() {
    TestingAccountDetailFrame frame = new TestingAccountDetailFrame();
    frame.accountSymbol = "SYM";
    frame.performCommand("project activity");
    assertEquals("SYM: basic account", frame.displayText);
}
```

- **Outcome:** GUI business logic executes headlessly in milliseconds with zero window creation, establishing cover to extract SymbolSource and AccountDetailDisplay safely.

### How to Apply

1. Check if the target method can be tested through an existing public method first.
2. If blocked by `private`, widen visibility to `protected`/`package`/`public` (or extract a new collaborator class) rather than using brittle reflection.
3. If blocked by `sealed`/`final` framework parameters, introduce a thin `Adapt Parameter` interface.
4. If blocked by void side effects (UI/IO), decouple event args (`performCommand(String)`), extract domain-named Command/Query seams, and override them in a testing subclass.
5. Note also: if the method uses zero instance state, `Expose Static Method` bypasses class instantiation altogether.

- **Where to use:** Private helper algorithms, ASP.NET/Java Servlet/Spring sealed request handlers, and desktop/frontend GUI event handlers containing embedded business logic.
- **When to avoid:** Do not widen visibility of security-critical internal primitives in published third-party library APIs without extracting a dedicated internal collaborator.
- **Verification check:** The target method runs deterministically in a headless unit test with zero reflection hacks and senses its side effect directly.

### Engineering Trade-Offs

- **Widen visibility (`protected`/`package`) vs. reflection access for testing private methods?** Reflection leaves production signatures untouched but couples tests to string method names and hides god-class bloat. Widening visibility is type-safe, refactor-friendly, and forces honest visibility of design debt.
- **Adapt Parameter (wraps sealed type) vs. Primitivize Parameter (extracts raw strings/streams before call)?** Primitivize Parameter is simpler when only 1–2 plain values are needed; Adapt Parameter scales better when the method queries multiple fields or iterates over a rich framework collection like HttpFileCollection.

### Anti-Patterns & AI-Era Traps

- Using Java `setAccessible(true)` or private-field reflection helpers as a routine testing habit across a codebase.
- LLM Trap: Mocking entire DOM/browser/AWT widget trees to test a 10-line formatting rule instead of extracting `performCommand(String)` and domain-named CQS seams.

### Big-Picture Connections

- **philosophy-design** (Pulling Complexity Downward & Clean Boundaries): Separating AccountDetailFrame into SymbolSource and AccountDetailDisplay pulls messy widget details behind clean domain abstractions.

---

## Ch. 14: Dependencies on Libraries Are Killing Me

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 197–198
- **Focus:** Third-Party Library Isolation
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#library-dependencies

> **Core idea:** Scattering direct calls to concrete third-party libraries creates vendor lock-in and destroys seams—especially when library authors enforce rigid 'once' singletons or `final`/`sealed`/non-virtual restrictions that ignore test environments; isolate external libraries behind thin wrappers.

### Section-by-Section Map

- **14.1 · Avoiding Promiscuous Library Coupling:** While buying or adopting libraries accelerates initial delivery, scattering direct concrete vendor calls throughout application logic becomes a self-fulfilling prophecy—teams cannot escape royalty hikes, deprecations, or untestable SDKs without a rewrite. Every direct concrete library reference is a missed seam; wrapping vendor libraries behind narrow application-owned interfaces preserves both swapability and fast unit testing.
  - Never litter direct calls to concrete third-party library classes throughout core domain code.
  - Every hard-coded vendor class reference removes a potential testing and replacement seam.
- **14.2 · The Once Dilemma & The Restricted Override Dilemma:** Feathers highlights two recurring design mistakes made by library authors who optimize solely for production while forgetting test environments: (1) The Once Dilemma—hard-coding vendor singletons so tests cannot substitute fakes or run parallel instances; and (2) The Restricted Override Dilemma—marking library classes `final`/`sealed` or methods non-virtual by default, blocking Subclass and Override Method. Feathers argues that coding conventions often protect production just as well while leaving seams open for tests—and when third-party libraries lock you out, thin wrappers are your primary escape.
  - Good library design must work cleanly in BOTH production AND test environments.
  - Once Dilemma (locked vendor singletons) and Restricted Override Dilemma (final/sealed/non-virtual) force consumers to write thin wrappers.
  - When authoring internal libraries yourself, expose interfaces or virtual/overridable seams rather than locking everything down.

### Theoretical Foundation

External libraries sit outside your version control and refactoring tools: you cannot apply Parameterize Constructor or Introduce Static Setter inside a compiled vendor binary. Treating third-party SDKs as foreign territory behind an anti-corruption wrapper gives you ownership of the seam, shields domain code from breaking SDK upgrades, and allows instantaneous fake substitution in tests.

Feathers also highlights an important cultural lesson for API designers: language mechanisms like `final`, `sealed`, non-virtual methods, and private-constructor singletons optimize exclusively for production constraints while unintentionally sabotaging testability. Good code must operate smoothly in both production and test environments—when third-party vendors forget that, thin boundary wrappers restore control.

### Principles & Heuristics

- **Wrap Third-Party Libraries at the Boundary:** Confine direct imports of volatile, I/O-heavy, or sealed third-party libraries to thin adapter modules behind application-owned interfaces. *(Prevents vendor lock-in and guarantees that core domain logic stays fast and testable even when vendor classes are final or singleton-based.)*

### Worked Practical Examples

#### Wrapping a Sealed Payment/Email Vendor SDK Behind a Narrow Port

- **Scenario:** A commercial billing SDK ships `final class VendorGateway` accessed via `VendorGateway.getInstance()` and throws live network errors during unit tests.
- **Implementation:** Create an application-owned `PaymentGateway` interface exposing only the two operations your app uses, plus a 10-line `VendorPaymentGateway` wrapper delegating to `VendorGateway.getInstance()`.

```text
public interface PaymentGateway { // Owned by OUR domain!
    Receipt charge(String customerId, Money amount);
}
public final class VendorPaymentGateway implements PaymentGateway {
    public Receipt charge(String customerId, Money amount) {
        VendorResult r = VendorGateway.getInstance().submit(customerId, amount.cents());
        return new Receipt(r.txId(), r.approved());
    }
}
```

- **Outcome:** Zero domain classes import the vendor SDK; unit tests inject `FakePaymentGateway`, and switching vendors touches one 10-line adapter.

### How to Apply

1. Audit third-party dependencies that perform I/O, enforce singletons, or ship sealed/final concrete classes.
2. Define a narrow domain-owned interface covering only the exact methods your application needs.
3. Implement a trivially thin wrapper translating between your interface and the vendor SDK.
4. Route all new code through the interface and incrementally replace scattered direct vendor calls when touching legacy files.

- **Where to use:** Commercial SDKs, cloud provider clients, payment/email/SMS gateways, AI model provider SDKs, and hardware drivers.
- **When to avoid:** Do not wrap stable, pure, standard-library value types (like `String`, `List`, `Map`, or math utilities)—wrapping pure language primitives adds pure bloat.
- **Verification check:** Grep the domain package for the vendor package prefix: zero direct imports exist outside the designated thin adapter directory.

### Engineering Trade-Offs

- **Wrap third-party library vs. call it directly everywhere?** Direct calls save 20 minutes on day one and make sense for pure standard collections, but for external I/O or commercial SDKs they destroy testability and lock you into vendor APIs. Thin wrappers pay back their small cost on the first unit test or SDK upgrade.
- **Enforce `final`/`sealed` in your own internal libraries vs. leaving methods virtual/interface-backed?** Strict sealing prevents unintended subclassing in production at the cost of blocking consumers from creating test doubles. Prefer interfaces or virtual seams backed by team conventions.

### Anti-Patterns & AI-Era Traps

- Wrapping pure standard library collections (`MyListWrapper` around `ArrayList`) while leaving raw database/HTTP vendor calls unwrapped in domain classes.
- LLM Trap: Importing vendor SDK types (e.g., raw OpenAI/Stripe/AWS response objects) directly into domain method signatures across 30 files instead of defining a thin internal interface.

### Big-Picture Connections

- **pragmatic-programmer** (Reversibility & Avoiding Vendor Lock-In): Isolating third-party SDKs behind thin seams directly implements Pragmatic reversibility so architectural bets remain changeable.
- **ai-engineering** (Model Provider Abstraction & Gateway Layers): Modern AI applications face the exact same library lock-in hazard across LLM providers; a thin model-gateway wrapper preserves testability and provider portability.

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

