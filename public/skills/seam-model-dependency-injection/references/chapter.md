# Reference Chapters for `seam-model-dependency-injection`

## Ch. 3: Sensing and Separation

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** I · The Mechanics of Change
- **Pages:** pp. 21–28
- **Focus:** Sensing, Separation & Fakes
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#sensing-and-separation

> **Core idea:** Whenever we break dependencies in legacy code to write tests, we do it for exactly two reasons—Sensing (observing computed effects) and Separation (running code independently)—and Fake/Mock objects serve as the primary instrument for sensing collaborator interactions.

### Section-by-Section Map

- **3.1 · The Two Reasons to Break Dependencies:** Using a NetworkBridge class that configures hardware EndPoint sockets, Feathers shows why testing tightly coupled classes stalls on two distinct fronts. Separation is breaking dependencies so a piece of code can compile, link, and execute inside a test harness without dragging in the entire system or live hardware. Sensing is breaking dependencies so the test can observe values and side effects that the class sends to collaborators when it offers no direct return value or getter.
  - Separation solves 'I cannot instantiate or run this code alone in a test harness'.
  - Sensing solves 'I ran the code, but I cannot observe what it computed or sent to its collaborators'.
  - There are dozens of techniques for Separation (Chapter 25), but one dominant pattern for Sensing: faking collaborators.
- **3.2 · Faking Collaborators: Fake Objects & Mock Objects:** Using a point-of-sale Sale class coupled to a hardware cash register display (ArtR56Display), Feathers introduces a Display interface implemented by both ArtR56Display and FakeDisplay. A fake object has two 'sides': the production interface side seen by the System Under Test (showLine), and the test-facing sensing side seen only by the test (getLastLine). Mock objects extend this concept by setting call expectations upfront and verifying assertions internally via verify().
  - Fakes support real tests: dividing and conquering lets you verify Sale's formatting logic independently of hardware display drivers.
  - Hold the fake in the test using its concrete FakeDisplay type (not Display) so the test can call sensing methods like getLastLine().
  - Simple hand-written fakes suffice in most legacy situations, especially in languages lacking mature mocking frameworks.

### Theoretical Foundation

Many skeptics dismiss tests that use fake objects by claiming 'that is not a real test because it did not write to the real hardware or database.' Feathers refutes this with divide-and-conquer engineering: verifying every pixel on a register screen still would not prove the full system works, whereas isolating Sale behind a Display interface proves with 100% precision what Sale sends to any display and localizes defects immediately when production fails.

Understanding the 'two sides' of a fake object clarifies test design across every paradigm—even non-OO languages like C, where a stub function implements the production header signature on one side and records arguments into a test-accessible structure on the other.

### Principles & Heuristics

- **Diagnose Sensing vs. Separation Explicitly:** Before introducing any test double or interface, identify whether the blocker is Separation (cannot run) or Sensing (cannot observe), or both. *(Separation may only need a minimal null/stub collaborator, whereas Sensing requires recording state or expectations on the test-facing side of the double.)*
- **Keep Fakes Slim and Purpose-Built:** Build the simplest fake object that records just enough data to sense the behavior under test; avoid reimplementing full production collaborators inside fakes. *(Complex fakes develop their own bugs and mirror production assumptions, eroding test reliability.)*

### Inspected Diagrams & Visual Models

#### Figures 3.1, 3.2 & 3.3 (p. 46) — Extracting Display Interface from Sale for Sensing and Separation

- **What it shows:** A three-step UML progression (PDF pp. 46–47): Fig 3.1 shows monolithic Sale(+scan); Fig 3.2 extracts concrete ArtR56Display(+showLine); Fig 3.3 introduces <<interface>> Display with both ArtR56Display and FakeDisplay(+showLine, +getLastLine, -lastLine) implementing it.
- **Key insight:** Moving hardware I/O behind a narrow single-method interface decouples business logic from physical devices in two tiny, behavior-preserving steps.

```text
Step 1 (Fig 3.1): [Sale] (buried display hardware calls)
Step 2 (Fig 3.2): [Sale] ---> [ArtR56Display]
Step 3 (Fig 3.3): [Sale] ---> <<interface>> Display { showLine(line) }
                                    ^
                      +-------------+-------------+
              [ArtR56Display]              [FakeDisplay]
              + showLine()                 - lastLine
                                           + showLine()
                                           + getLastLine()
```

#### Figure 3.4 (p. 49) — The Two Sides of a Fake Object

- **What it shows:** UML box for FakeDisplay partitioned horizontally into two zones (PDF p. 49): top zone (-lastLine, +getLastLine()) annotated 'The test cares about this', and bottom zone (+showLine(line)) annotated 'The Sale object only sees this'.
- **Key insight:** A fake bridges two contracts simultaneously: it satisfies the production interface for the SUT while exposing a sensing probe exclusively for the test.

```text
+----------------------------+
|        FakeDisplay         |
+----------------------------+   <-- Test holds FakeDisplay type:
| - lastLine : String        |       reads getLastLine() to SENSE
| + getLastLine() : String   |
+----------------------------+   <-- Sale sees Display interface:
| + showLine(line : String)  |       calls showLine() for SEPARATION
+----------------------------+
```

### Worked Practical Examples

#### Two-Sided FakeDisplay vs. MockDisplay for POS Item Scanning

- **Scenario:** Sale.scan(barcode) looks up an item and sends formatted text to a physical cash register display with no return value.
- **Implementation:** Inject a Display interface into Sale. In the test, instantiate FakeDisplay (keeping the concrete reference) to capture the last line displayed, or use a MockDisplay that verifies expectations internally.

```text
interface Display { void showLine(String line); }

class FakeDisplay implements Display {
    private String lastLine = "";
    public void showLine(String line) { this.lastLine = line; } // Side 1: Production contract
    public String getLastLine() { return lastLine; }             // Side 2: Test sensing probe
}

@Test void displaysScannedItem() {
    FakeDisplay display = new FakeDisplay(); // Hold concrete type for sensing!
    Sale sale = new Sale(display);
    sale.scan("1");
    assertEquals("Milk $3.99", display.getLastLine());
}
```

- **Outcome:** Both Separation (no cash register hardware needed) and Sensing (exact formatted string verified) are achieved in 15 lines of zero-dependency code.

### How to Apply

1. Identify the collaborator preventing test execution (Separation) or hiding side effects (Sensing).
2. Isolate raw hardware, I/O, or third-party calls into a focused concrete class if they are currently inline.
3. Extract a minimal interface representing only the methods actually called by the class under test.
4. Create a slim Fake implementation storing observed arguments in fields with simple getter probes.
5. Keep the concrete Fake reference in the test method while passing it via the interface to the SUT.

- **Where to use:** Void methods, hardware drivers, email/SMS senders, message queues, payment gateways, or UI presenters whose primary output is a call to a collaborator.
- **When to avoid:** Pure value-returning functions with no external collaborators—just call them directly and assert on their return value.
- **Verification check:** Check that your test fails if you alter the arguments passed to the collaborator (proving Sensing works) and runs with zero real external resources (proving Separation works).

### Engineering Trade-Offs

- **Hand-written Fake Object vs. Mocking Framework?** Hand-written fakes are explicit, refactoring-friendly, work in every language, and avoid brittle interaction over-specification. Mocking frameworks cut boilerplate when many collaborator contracts exist, but overuse couples tests tightly to internal call sequences.
- **Sense via Fake Collaborator vs. adding test-only getters to production classes?** Fake collaborators respect encapsulation and test actual outgoing protocol contracts without bloating production APIs; test-only getters can be a pragmatic temporary shortcut only when breaking the collaborator is prohibitively risky.

### Anti-Patterns & AI-Era Traps

- Over-mocking every internal helper class so refactoring private implementation details breaks dozens of brittle mock expectations.
- LLM Trap: Generating elaborate mock setups that mirror the exact line-by-line implementation of a method, creating tautological tests that pass even when real business logic is broken.

### Big-Picture Connections

- **pragmatic-programmer** (Decoupling & Designing to Test): Extracting narrow interfaces for Sensing and Separation retroactively introduces the decoupling that The Pragmatic Programmer recommends building from day one.
- **philosophy-design** (Information Hiding & Narrow Interfaces): Interfaces like Display hide hardware protocols behind a single clean operation, reducing cognitive load while enabling testability.

---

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

## Ch. 15: My Application Is All API Calls

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 199–208
- **Focus:** API-Heavy Codebases
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#application-all-api-calls

> **Core idea:** Applications composed almost entirely of third-party API calls hide core domain logic inside untestable glue code; reclaim testability and layering via two complementary strategies: Skin and Wrap the API (for small APIs or full vendor isolation) or Responsibility-Based Extraction (for complex APIs when safe extraction is available).

### Section-by-Section Map

- **15.1 · Why API-Glue Systems Degrade & Separating Core Logic:** Teams building thin glue apps around platform APIs (like a JavaMail `MailingListServer` in a single `main()` method) initially skip tests thinking 'we are just calling an API'. As business rules accumulate (loop headers, subject markers, roster lookups), core domain logic becomes trapped inside untestable `Session`/`Store`/`Transport` calls. Viewing the monolithic script as one giant object reveals distinct responsibilities—`ListDriver`, `MailReceiver`, `MailForwarder`, and `MailSender` separated by `MessageProcessor` and `MailService` interfaces—peeling core forwarding logic cleanly away from transport mechanics.
  - Even 'pure API glue' apps accumulate vital business rules buried between API calls.
  - Treat an API-heavy procedural script as one giant class and identify high-level domain responsibilities (driver, receiver, forwarder, sender).
  - Peeling core domain rules (MessageForwarder) behind narrow interfaces unlocks fast unit testing.
- **15.2 · Skin and Wrap the API vs. Responsibility-Based Extraction:** Feathers contrasts two surgical paths. (1) Skin and Wrap the API mirrors the vendor API closely with matching interfaces and delegating wrappers (using Preserve Signatures to minimize errors)—ideal when the API is small, no automated refactoring tool exists, or complete isolation from the vendor library is required (though `final` classes like JavaMail `Session` complicate mirroring). (2) Responsibility-Based Extraction groups clusters of low-level API calls into higher-level domain methods/classes like `MailSender.sendMessage(Message)`—ideal for complicated APIs when safe Extract Method tooling is available. Many teams combine both: thin low-level wrappers for testing plus high-level domain abstractions.
  - Skin and Wrap the API -> best for small APIs, zero-test environments, and total vendor decoupling.
  - Responsibility-Based Extraction -> best for large/complex APIs (like JavaMail) with safe method extraction to surface domain vocabulary.
  - Combining both gives thin test seams underneath and expressive domain concepts on top.

### Theoretical Foundation

API-heavy code suffers from two handicaps compared to homegrown code: you cannot see domain architecture through a wall of vendor calls, and you cannot rename or reshape vendor classes to clarify intent. Responsibility-Based Extraction restores architectural visibility by naming *what* your application is trying to accomplish (`MailSender.sendMessage`), while Skin and Wrap restores testability by ensuring every vendor touchpoint sits behind a substitutable interface.

In practice, both strategies often complement each other in layers: a thin Skin-and-Wrap seam isolates low-level vendor SDK objects so tests never touch live networks, while a higher-level Responsibility-Based abstraction (`MailForwarder`, `MailReceiver`, `MailSender`) gives business rules a clean, expressive domain language.

### Principles & Heuristics

- **Peel Domain Policy Away from Transport API Mechanics:** Extract application policy (loop checks, routing rules, message transforms) into plain testable classes separated from low-level transport APIs by narrow interfaces. *(Domain policies change frequently and carry business risk; isolating them from network/protocol glue makes them cheap to test and evolve.)*

### Inspected Diagrams & Visual Models

#### Figure 15.1 (p. 227) — Responsibility-Based Refactoring of an API-Heavy MailingListServer

- **What it shows:** UML diagram (PDF p. 227) showing the monolithic JavaMail script factored into four cohesive classes and two interfaces: `ListDriver` (+run, -sleep, -checkForMail) drives `MailReceiver` (+checkForMail, -processMessages), which delegates to `<<interface>> MessageProcessor` implemented by `MailForwarder` (+processMessage, -createForwardMessage), which sends via `<<interface>> MailService` implemented by `MailSender` (+sendMessage).
- **Key insight:** Introducing just two seams (`MessageProcessor` and `MailService`) turns an untestable 100%-API `main()` loop into four layered components where core forwarding logic (`MailForwarder`) is unit-testable with a `FakeMailSender`.

```text
  [ListDriver]
       |
       v
  [MailReceiver] ----> <<interface>> MessageProcessor <---- [MailForwarder]
                                                                   |
                                                                   v
                       [MailSender] ----implements----> <<interface>> MailService
                       (wraps SMTP API)                      ^
                                                      [FakeMailSender] (unit tests!)
```

### Worked Practical Examples

#### Extracting MailSender via Responsibility-Based Extraction

- **Scenario:** A monolithic `main()` method mixes POP3 polling, roster loading, header filtering, and 10 lines of JavaMail SMTP `Session`/`Transport` boilerplate.
- **Implementation:** Extract the SMTP block into `MailSender implements MailService` with a single domain method `sendMessage(Message)`. `MailForwarder` now depends only on `MailService`, hiding `Session` and `Transport` completely.

```text
interface MailService { void sendMessage(Message msg) throws Exception; }

class MailSender implements MailService {
    private final HostInformation host;
    private final Roster roster;
    public void sendMessage(Message msg) throws Exception {
        Transport t = getSMTPSession().getTransport("smtp");
        t.connect(host.smtpHost, host.smtpUser, host.smtpPassword);
        t.sendMessage(msg, roster.getAddresses());
    }
}
```

- **Outcome:** Business rules in `MailForwarder` run in milliseconds against `FakeMailService` without ever touching an SMTP server.

### How to Apply

1. Read the API-heavy script and mark every line that represents YOUR business policy vs. raw third-party API plumbing.
2. Evaluate API size and complexity: small API / full vendor decoupling -> Skin and Wrap; complex API with safe Extract Method -> Responsibility-Based Extraction.
3. Extract cohesive transport responsibilities (Receiver, Sender, Store) behind narrow domain interfaces.
4. Move core domain decision logic into plain classes taking those interfaces and cover them with fast unit tests.

- **Where to use:** Cloud serverless handlers, Express/FastAPI/Spring controllers, CLI integration scripts, and messaging/email daemons clogged with SDK calls.
- **When to avoid:** A 20-line one-off migration script with zero ongoing maintenance or branching business logic.
- **Verification check:** Core business policy classes compile and pass unit tests without initializing any network, SMTP, HTTP, or cloud SDK client.

### Engineering Trade-Offs

- **Skin and Wrap the API vs. Responsibility-Based Extraction?** Skin and Wrap gives maximum test coverage (only a trivial 1-to-1 delegation layer stays uncovered) and full vendor isolation, but creates heavy boilerplate on huge APIs. Responsibility-Based Extraction yields cleaner domain layers quickly on complex APIs, though the extracted transport adapter still holds multi-line API sequencing that may need integration checks.
- **Keep framework message types (e.g., `javax.mail.Message`) in domain interfaces vs. mapping to pure domain DTOs?** Keeping a simple vendor value type temporarily speeds up the first legacy refactoring step; map to pure domain DTOs once tests exist if vendor lock-in or `final` constructors get in the way.

### Skin and Wrap the API vs. Responsibility-Based Extraction

| Criterion | Skin and Wrap the API | Responsibility-Based Extraction |
| --- | --- | --- |
| Ideal API Size | Small to medium API surface | Large, intricate, multi-object APIs (e.g., JavaMail, AWS SDK) |
| Design Vocabulary | Mirrors vendor API names & signatures | Elevates to application domain concepts (MailSender, MailForwarder) |
| Tooling Needed | Safe even without refactoring tools (Preserve Signatures) | Works best with safe automated Extract Method support |
| Uncovered Boundary | Ultra-thin 1-line delegating wrappers | Cohesive transport classes bundling multi-step API sequences |

### Anti-Patterns & AI-Era Traps

- Skipping tests on 'glue code' until a 50-line API script silently mutates into a 1,500-line mission-critical daemon.
- LLM Trap: Trying to Skin-and-Wrap all 80 methods of a massive SDK instead of extracting 2 domain-level responsibilities like `MailSender` and `MailReceiver`.

### Big-Picture Connections

- **fundamentos-arq** (Layered & Hexagonal (Ports and Adapters) Architecture): Figure 15.1's `MailForwarder` flanked by `MessageProcessor` and `MailService` interfaces is a textbook incremental step toward Ports and Adapters architecture.

