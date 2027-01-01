# Reference Chapters for `welc-seams-and-safe-change`

## Ch. 1: Changing Software

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** I · The Mechanics of Change
- **Pages:** pp. 3–8
- **Focus:** Behavior Preservation & Change Risk
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#changing-software

> **Core idea:** Every software change falls into one of four categories—adding a feature, fixing a bug, improving design, or optimizing resources—and in all four, the dominant engineering risk is preserving the vast expanse of existing behavior that users depend on.

### Section-by-Section Map

- **1.1 · Four Reasons to Change Software:** Feathers classifies all software modifications into four reasons: adding a feature, fixing a bug, improving design (refactoring), and optimizing resource usage. Rather than getting trapped in organizational politics over whether a request is a 'feature' or a 'bug fix', engineers should analyze three orthogonal dimensions: Structure, Functionality, and Resource Usage. Refactoring holds functionality invariant while improving structure; optimization holds functionality invariant while reducing time or memory usage.
  - Adding a feature and fixing a bug both alter structure and functionality, differing mainly in stakeholder framing.
  - Refactoring modifies internal structure while keeping external functionality invariant.
  - Optimization modifies resource consumption (CPU, memory, latency) while keeping functionality invariant.
  - Adding new uncalled code adds no behavior until wired into an execution path; wiring it almost always subtly touches existing behavior.
- **1.2 · Preserving Behavior & Risky Change:** Users welcome new capabilities, but breaking behavior they already rely on destroys trust immediately. Even in feature work, the slice of behavior being added or changed is tiny compared to the massive body of existing behavior that must remain intact. To mitigate change risk, engineers must answer three core questions: what changes must we make, how will we know we did them correctly, and how will we know we did not break anything else?
  - Behavior is the most valuable asset in software because users depend on it daily.
  - Risk does not come solely from how much behavior exists, but from uncertainty about which existing behaviors are at risk when editing.
  - Every safe change demands explicit answers to three questions: What to change? How to verify the new behavior? How to prove nothing else broke?

### Theoretical Foundation

Software maintenance is overwhelmingly an exercise in behavior preservation rather than pure greenfield creation. When teams debate whether moving and animating a logo is a bug fix or a new feature, they miss the critical technical axis: adding behavior versus modifying or removing existing behavior. Adding isolated code rarely breaks users; modifying existing control flow or shared state carries asymmetric downside because a single unintended regression erodes hard-won stakeholder trust.

Viewing change across Structure, Functionality, and Resource Usage reveals why mixing change types simultaneously multiplies risk. If you refactor internal structure, fix a bug, and optimize memory allocation in the same commit without automated verification, any failure becomes nearly impossible to diagnose. Isolating structural refactoring from functional modification—holding functionality strictly constant during structural passes—is the foundation of controlled evolution.

### Principles & Heuristics

- **The Behavior Preservation Imperative:** Treat existing production behavior as an invariant to be actively verified, not passively assumed, during every code change. *(The ratio of preserved behavior to newly added behavior is overwhelmingly large; leaving code untouched does not guarantee preservation if shared dependencies or side effects shift.)*
- **Separate Change Modes:** Never mix structural refactoring, functional feature/bug edits, and performance optimization in the same unverified step. *(Keeping functionality invariant during refactoring and optimization makes regressions immediately attributable to a single small edit.)*

### Inspected Diagrams & Visual Models

#### Figure 1.1 (p. 30) — Preserving Existing Behavior vs. Adding New Behavior

- **What it shows:** A horizontal bar chart visually contrasting the vast gray region labeled 'Existing Behavior' against a narrow white sliver at the far right labeled 'New Behavior', illustrating how small any single change is relative to what must stay intact.
- **Key insight:** Even when shipping a major feature, 95%+ of your engineering responsibility is proving that the existing gray bar did not subtly break.

```text
+----------------------------------------------------------+-----+
|                    EXISTING BEHAVIOR                     | NEW |
|             (Must be preserved intact!)                  |     |
+----------------------------------------------------------+-----+
                            ^                                 ^
                   Massive surface at risk             Target change
```

### Worked Practical Examples

#### Separating Structural Prep from Behavioral Change in a Billing Calculator

- **Scenario:** Product requests a new loyalty discount tier inside an untested 300-line invoice calculator that also has poor readability and redundant DB lookups.
- **Implementation:** Split the task into three explicit commits governed by the four-reason matrix: (1) add characterization tests around existing invoice outputs, (2) purely refactor structure to extract a discount policy seam without changing outputs, and (3) add the loyalty tier behavior with new unit tests—deferring query optimization to its own benchmarked step.

```text
Commit 1 (Safety Net)   : Add InvoiceCalculatorCharacterizationTest -> 0 prod code edits
Commit 2 (Refactoring)  : Extract DiscountPolicy interface -> Structure changes, Functionality INVARIANT
Commit 3 (Feature)      : Add LoyaltyDiscountPolicy + unit tests -> New behavior isolated
Commit 4 (Optimization) : Batch rate lookups + benchmark -> Resource Usage changes, Functionality INVARIANT
```

- **Outcome:** Each commit has a single verifiable axis; if production latency or totals drift, git bisect isolates the exact change mode in minutes.

### How to Apply

1. Classify your current task across Structure, Functionality, and Resource Usage before touching any file.
2. Write down explicit answers to Feathers' three risk questions: what must change, how to verify the new behavior, and how to confirm existing behavior is preserved.
3. Keep structural refactoring commits strictly separate from functional bug-fix or feature commits.
4. Treat every optimization as a functionality-invariant change backed by both behavior tests and resource measurements.

- **Where to use:** At the start of every ticket, PR, or incident fix in any production codebase—especially systems with high business criticality or incomplete test coverage.
- **When to avoid:** Disposable throwaway prototypes or spikes explicitly scheduled for deletion where no users depend on preserving prior behavior.
- **Verification check:** Inspect the git diff before merging: every commit modifies only its declared axis (e.g., a refactoring commit produces identical test assertions before and after).

### Engineering Trade-Offs

- **Single bundled PR vs. sequential single-axis commits (Prep Refactor -> Feature -> Optimize)?** Bundled edits feel faster in the moment but obscure regressions during review and rollback. Sequential single-axis commits add minor ceremony while making every behavioral change auditable and safely revertible.
- **Optimize immediately while implementing a feature vs. deferring optimization to a dedicated pass?** Prematurely optimizing during feature addition entangles resource tuning with unproven business logic. Deferring optimization until functional tests exist lets you optimize aggressively while guaranteeing invariant outputs.

### Anti-Patterns & AI-Era Traps

- Drive-by refactoring inside a bug-fix PR on untested code, making it impossible to tell whether a new defect came from the fix or the cleanup.
- LLM Trap: Asking an AI agent to 'clean up and fix this legacy file' in one prompt—agents eagerly rewrite formatting, structure, and logic simultaneously, silently breaking edge-case behaviors.

### Big-Picture Connections

- **philosophy-design** (Tactical vs. Strategic Programming & Complexity): While Ousterhout advocates strategic investment to prevent complexity from accumulating, Feathers addresses what to do when years of tactical programming have already created an untested codebase that must preserve existing behavior.
- **pragmatic-programmer** (Orthogonality & Reversibility): Separating Structure, Functionality, and Resource Usage operationalizes Pragmatic orthogonality so changes stay localized and reversible.

---

## Ch. 2: Working with Feedback

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** I · The Mechanics of Change
- **Pages:** pp. 9–20
- **Focus:** Feedback Loops & Change Algorithm
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#working-with-feedback

> **Core idea:** Replace error-prone 'Edit and Pray' with 'Cover and Modify' using fast, isolated unit tests and the five-step Legacy Code Change Algorithm—breaking dependencies conservatively to resolve the Legacy Code Dilemma.

### Section-by-Section Map

- **2.1 · Edit and Pray vs. Cover and Modify:** There are two fundamentally different ways to change software. 'Edit and Pray' relies on intense manual care, reading code carefully, making edits, and poking around manually hoping nothing broke. 'Cover and Modify' puts a safety net of automated tests around the code being changed so tests act like a software vise—holding surrounding behavior fixed and giving instant feedback whenever a mistake occurs.
  - Care alone does not prevent regressions in complex systems; fast automated feedback does.
  - Regression tests act as a software vise that clamps existing behavior in place while you work.
  - Working with a safety net increases both safety and delivery speed.
- **2.2 · What Is Unit Testing? & Higher-Level Testing:** Feathers defines two strict qualities for genuine unit tests: they run fast, and they help localize errors quickly. A unit test that takes 1/10th of a second (100ms) is already slow at scale (30,000 tests = nearly 1 hour). Any test that touches a database, crosses a network, touches the filesystem, or requires special environment/config setup is NOT a unit test—it may be a valuable integration or higher-level scenario test, but must be separated from the fast unit suite.
  - Feathers' 4 disqualifiers: a test is NOT a unit test if it talks to a DB, crosses a network, touches the filesystem, or needs special environment/config edits.
  - 100ms per test is slow; aim for <=10ms so developers actually run the suite continuously.
  - Higher-level tests pin down coarse multi-class behavior but suffer from slow execution, poor error localization, and hard setup.
- **2.3 · Test Coverings & The Legacy Code Dilemma:** To cover a change point, you must instantiate its class in a test harness—which often fails because constructors require live databases, servlets, or UI frames. This exposes the Legacy Code Dilemma: 'When we change code, we should have tests in place. To put tests in place, we often have to change code.' Breaking dependencies conservatively (e.g., Primitivize Parameter, Extract Interface) may leave small aesthetic 'surgical scars', which can be healed later once tests cover the surrounding area.
  - The Legacy Code Dilemma is solved by conservative, mechanical, compiler-checked dependency-breaking edits before writing tests.
  - Suspend design aesthetics temporarily during the initial incision; heal scars once tests are green.
- **2.4 · The Legacy Code Change Algorithm:** Feathers distills the entire book's workflow into five disciplined steps: (1) Identify change points, (2) Find test points, (3) Break dependencies, (4) Write tests, and (5) Make changes and refactor. Executing this loop on every ticket turns untested oceans of legacy code into growing islands—and eventually continents—of fast, test-covered code.
  - Every legacy task follows the 5-step sequence: Identify change points -> Find test points -> Break dependencies -> Write tests -> Make changes & refactor.
  - Each programming episode delivers both business value and newly covered test islands.

### Theoretical Foundation

Feedback latency governs engineering behavior. When verification takes 30 minutes of manual QA or heavy end-to-end suites, developers batch large risky edits and avoid refactoring altogether. When unit tests run in milliseconds and pinpoint the exact failing class, developers make tiny reversible steps and catch mistakes within seconds of typing them.

The Legacy Code Dilemma explains why naive 'just write unit tests first' mandates fail in real organizations: tightly coupled legacy classes cannot even be instantiated without a live database or HTTP container. Feathers resolves this paradox by distinguishing between risky behavioral edits (forbidden without tests) and conservative, mechanical dependency-breaking refactorings (permitted with extreme care before tests exist to open a seam for the harness).

### Principles & Heuristics

- **Fast, Isolated Unit Tests Only:** Keep database, network, filesystem, and environment-dependent tests strictly outside the fast unit-test suite. *(Slow suites are skipped by developers, destroying the tight feedback loop required for safe incremental refactoring.)*
- **Follow the 5-Step Legacy Code Change Algorithm:** Never edit target business logic until you have identified change points, located test points, broken blocking dependencies, and established passing tests. *(Discipline in step ordering guarantees that every functional change happens inside a verifiable vise.)*

### Inspected Diagrams & Visual Models

#### Figures 2.1 & 2.2 (p. 38) — InvoiceUpdateResponder Before and After Breaking Dependencies

- **What it shows:** Figure 2.1 (PDF p. 38) shows InvoiceUpdateResponder tightly coupled to concrete DBConnection and InvoiceUpdateServlet in its constructor while we want to change getResponseText() and Invoice.getValue(). Figure 2.2 (PDF p. 40) shows dependencies broken via Extract Interface (IDBConnection implemented by DBConnection) and Primitivize Parameter (passing List invoiceIDs instead of requiring full servlet state).
- **Key insight:** Two small, conservative refactorings—Extract Interface and Primitivize Parameter—turn an untestable servlet-and-DB class into a fast, in-memory unit-testable component without altering production logic.

```text
BEFORE (Fig. 2.1 - Coupled):
  [InvoiceUpdateServlet] <---- [InvoiceUpdateResponder] ----> [DBConnection] --creates--> [Invoice]
                                (needs live Servlet + DB!)

AFTER (Fig. 2.2 - Dependencies Broken):
  [InvoiceUpdateServlet] --passes List invoiceIDs--> [InvoiceUpdateResponder] ----> <<interface>>
                                                                                    [IDBConnection]
                                                                                          ^
                                                                                          |
                                                                           +--------------+--------------+
                                                                     [DBConnection]              [FakeDBConnection]
```

### Worked Practical Examples

#### Applying the 5-Step Algorithm to InvoiceUpdateResponder

- **Scenario:** You must modify InvoiceUpdateResponder.getResponseText() to include overdue fee notices, but its constructor requires a live DBConnection and an HttpServlet.
- **Implementation:** 1. Change point: getResponseText(). 2. Test point: InvoiceUpdateResponder instance. 3. Break dependencies conservatively: Extract Interface IDBConnection from DBConnection and pass List<String> invoiceIds via overloaded constructor. 4. Write fast in-memory characterization tests with FakeDBConnection. 5. Implement overdue fee logic and refactor.

```text
// Step 3: Conservative seam preserving existing callers
public interface IDBConnection {
    List<Invoice> getInvoices(Criteria criteria);
}

public class InvoiceUpdateResponder {
    private final IDBConnection db;
    private final List<String> invoiceIds;

    // Existing production constructor delegates to testable constructor
    public InvoiceUpdateResponder(DBConnection db, InvoiceUpdateServlet servlet) {
        this((IDBConnection) db, servlet.getInvoiceIds());
    }
    public InvoiceUpdateResponder(IDBConnection db, List<String> invoiceIds) {
        this.db = db;
        this.invoiceIds = invoiceIds;
    }
}
```

- **Outcome:** Unit tests run in <2ms with zero database or servlet container startup, allowing safe iterative changes to getResponseText().

### How to Apply

1. Audit existing tests: split slow DB/network/filesystem tests into a separate integration suite so unit tests run in seconds.
2. Before editing legacy business logic, explicitly list Step 1 (change points) and Step 2 (test points).
3. Break only the minimum dependencies needed to instantiate the class and run the method in memory.
4. Write characterization tests asserting current behavior and confirm they pass.
5. Make the requested behavioral change, add tests for new behavior, and refactor cleanly.

- **Where to use:** Every modification in an untested or poorly tested module where regressions would impact production users.
- **When to avoid:** Greenfield modules already developed with fast TDD suites where seams and testability already exist.
- **Verification check:** Run the new unit tests completely offline (network disabled, no DB container running): they pass in <50ms total and fail immediately when you intentionally mutate the target line.

### Engineering Trade-Offs

- **Write fast isolated unit tests (requiring upfront dependency breaking) vs. slow end-to-end tests (zero prod edits first)?** Higher-level E2E tests are useful as an initial coarse safety net when code is extremely fragile, but they fail at error localization and feedback speed. Pair coarse smoke tests with targeted unit tests as soon as you open seams.
- **Leave a minor constructor overload 'scar' vs. refactoring all 40 callers immediately?** Keeping a delegating production constructor preserves every caller untouched while unlocking immediate unit testing. Updating 40 callers before tests exist multiplies blast radius needlessly.

### Unit Tests vs. Higher-Level / Integration Tests in Legacy Code

| Dimension | True Unit Tests (Feathers) | Higher-Level / Scenario Tests |
| --- | --- | --- |
| Execution Speed | Milliseconds (<<100ms per test); entire suite runs frequently | Seconds to minutes; often deferred to CI pipelines |
| External I/O | Zero DB, zero network, zero filesystem, zero env hacks | May invoke real DBs, HTTP servers, files, or full UI |
| Error Localization | Pinpoints exact failing class/method immediately | Signals something broke across many classes; requires debugging |
| Setup Effort in Legacy | Requires upfront dependency breaking at seams | Requires complex test environments, fixtures, and data seeding |
| Primary Role in WELC | Fast inner-loop vise for refactoring and TDD | Coarse outer safety net for cross-component workflows |

### Anti-Patterns & AI-Era Traps

- Calling slow database-hitting tests 'unit tests' and mixing them into the default test command so engineers stop running tests locally.
- LLM Trap: Letting an AI agent edit legacy business logic directly ('Edit and Pray' at machine speed) without first establishing a passing characterization test harness.

### Big-Picture Connections

- **fundamentos-arq** (Automated Architectural Fitness Functions): Unit tests act as fast functional feedback loops at code granularity, complementing architectural fitness functions that guard structural and operational characteristics.
- **ai-engineering** (Automated Evaluation Loops): Just as Feathers refuses 'Edit and Pray' in deterministic code, Chip Huyen replaces 'vibe-checking prompts' with automated eval pipelines before iterating on AI systems.

---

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

## Ch. 6: I Don't Have Much Time and I Have to Change It

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 57–76
- **Focus:** Sprout & Wrap Tactics
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#not-much-time-sprout-wrap

> **Core idea:** When deadlines prohibit getting an entire tangled legacy class into a test harness immediately, formulate new behavior as freshly tested code via Sprout Method, Sprout Class, Wrap Method, or Wrap Class—separating new tested logic from old untested code cleanly.

### Section-by-Section Map

- **6.1 · Pay Now vs. Pay More Later & The Change-Clustering Principle:** Spending two hours breaking dependencies to make a 15-minute change feels expensive in isolation, yet changes cluster in real codebases—if you edit an area today, you will revisit it soon. Feathers describes the team 'hump': committing for a single iteration to never edit without tests feels painful at first until developers revisit cleaner, tested modules and swear never to return to 'Edit and Pray'. When a hard deadline truly prevents full harnessing today, use the four Sprout and Wrap tactics consciously.
  - Changes cluster temporally and spatially—tests written today pay dividends on the very next ticket in the same module.
  - Always check whether instantiating the class is easier than assumed before resorting to Sprout/Wrap.
  - Warning: Sprout and Wrap test the new behavior, NOT the untested call site invoking it—use caution.
- **6.2 · Sprout Method & Sprout Class:** Sprout Method puts new functionality into a brand-new, unit-tested method (often static or pure, e.g., TransactionGate.uniqueEntries(entries)) and calls it from a single line inside the untested legacy method—keeping new logic separate from old code and avoiding tangled temporary variables. Sprout Class goes one step further when the legacy class cannot be instantiated at all or the new behavior represents a distinct responsibility (e.g., QuarterlyReportTableHeaderProducer): you create a clean, TDD-built new class and instantiate/call it from the legacy method.
  - Sprout Method clearly separates old and new code, identifies exact inputs/outputs, and avoids muddying legacy loops.
  - Sprout Class works even when the host class is impossible to instantiate, and naturally seeds Single Responsibility extraction.
  - Downside: Sprouting leaves the original legacy method/class untested until a future pass cleans up the 'old carcass'.
- **6.3 · Wrap Method & Wrap Class (Decorator Pattern):** When new behavior must run immediately before or after an existing method without intertwining with its internals (e.g., logging payment dispatch around Employee.pay()), use Wrap Method: rename the original method to private dispatchPay(), create a new public pay() with the original signature that calls logPayment() and dispatchPay() (or create a sibling method like makeLoggedPayment()). When the new behavior is completely independent or the existing class is already bloated, use Wrap Class—either a Decorator implementing the same extracted interface (LoggingEmployee wrapping Employee) or a non-decorator wrapper class.
  - Wrap Method preserves the existing method body untouched while letting you test the new pre/post logic cleanly.
  - Wrap Class (Decorator) composes cross-cutting behaviors (logging, auditing, alarms) at runtime without inflating god classes.
  - Watch out for naming: Wrap Method can tempt developers into poor names like payInternal()—choose clear domain names like dispatchPay().

### Theoretical Foundation

Sprout and Wrap tactics are strategic concessions to reality: they accept that the legacy host class remains temporarily uncovered in exchange for guaranteeing that 100% of newly written logic enters the repository under automated unit tests and cleanly separated from legacy tangle.

An unexpected psychological flywheel emerges over months: as cleanly tested classes and methods sprout around the 'old carcasses' of god classes, engineers repeatedly read those legacy classes to find call points. Familiarity removes fear, contrast exposes ugliness, and teams naturally start pulling the old carcasses into test harnesses and dismantling them.

### Principles & Heuristics

- **Never Weave New Untested Logic Inline into Untested Code:** If you cannot harness the legacy class today, isolate all new behavior into a tested Sprout or Wrap boundary and limit edits in the legacy file to a single minimal call. *(Inline edits mingle new and legacy variables, grow monster methods, and leave zero automated verification of the new requirement.)*
- **Prefer Wrap Class When Adding Orthogonal Concerns to Bloated Classes:** Use Wrap Class (Decorator) when the new concern (logging, telemetry, retries, caching) is independent or the host class already holds too many responsibilities. *(Wrapping stops the bleeding in god classes and establishes an explicit roadmap for future responsibility extraction.)*

### Worked Practical Examples

#### Sprout Method on TransactionGate & Wrap Class (Decorator) on Employee

- **Scenario:** Two urgent requests arrive: (A) filter duplicate entries before TransactionGate.postEntries() posts them; (B) log every Employee.pay() call without touching Employee's payroll loop.
- **Implementation:** For (A), sprout uniqueEntries(entries) using TDD and insert one line at the top of postEntries(). For (B), extract IEmployee (or use Extract Implementer) and wrap it with a unit-tested LoggingEmployee decorator.

```text
// A) Sprout Method — 1-line incision in untested TransactionGate
List<Entry> uniqueEntries(List<Entry> entries) { // 100% unit tested via TDD
    return entries.stream()
        .filter(e -> !transactionBundle.getListManager().hasEntry(e))
        .toList();
}
public void postEntries(List<Entry> entries) {
    List<Entry> entriesToAdd = uniqueEntries(entries); // single clean call
    for (Entry entry : entriesToAdd) { entry.postDate(); }
    transactionBundle.getListManager().add(entriesToAdd);
}

// B) Wrap Class (Decorator) — 0 edits inside Employee.pay()
class LoggingEmployee implements Employee {
    private final Employee delegate;
    private final AuditLog log;
    LoggingEmployee(Employee delegate, AuditLog log) { this.delegate = delegate; this.log = log; }
    public void pay() { log.recordPayment(delegate); delegate.pay(); }
}
```

- **Outcome:** Both features ship on schedule with full unit test coverage on the new logic and virtually zero blast radius inside untested legacy loops.

### How to Apply

1. First attempt to instantiate the legacy class in a test harness—only use Sprout/Wrap when time pressure truly blocks harnessing it now.
2. Determine if the new behavior runs inside an existing sequence (Sprout) or strictly before/after an existing operation (Wrap).
3. Choose Method vs. Class level based on whether the host class can be instantiated and whether the new logic belongs to a distinct responsibility.
4. Build the new method or class strictly with TDD so it is 100% unit tested in isolation.
5. Wire the single call or wrapper into production using compiler-verified edits, and schedule a follow-up to harness the host class.

- **Where to use:** Hotfixes, strict business deadlines, or massive god classes where full dependency-breaking exceeds the immediate time budget.
- **When to avoid:** When you must modify or delete existing interleaved logic (not just add new behavior), or when harnessing the class only takes 15 minutes.
- **Verification check:** Verify that 100% of the new lines live in the sprouted/wrapped unit with passing unit tests, and the git diff in the legacy method is at most 1–3 lines.

### Engineering Trade-Offs

- **Sprout Method vs. Sprout Class?** Sprout Method is faster and adds zero extra files when the host class is easy to instantiate or a static/helper method fits naturally. Sprout Class adds slight conceptual indirection (an extra class) but lets you test when the host class cannot compile in a harness and keeps distinct responsibilities out of god classes.
- **Wrap Method vs. Wrap Class (Decorator)?** Wrap Method is tiny and immediate when every caller needs the wrapped behavior, though it forces renaming the old method and slightly grows the class. Wrap Class requires extracting an interface and updating instantiation sites, yet enables composable runtime decoration without touching the bloated class.

### Decision Matrix: Sprout Method, Sprout Class, Wrap Method, and Wrap Class

| Tactic | Where New Behavior Runs | Host Class Instantiation Needed? | Key Advantage | Key Trade-Off |
| --- | --- | --- | --- | --- |
| Sprout Method | Inside an existing method at a clear step | Yes (unless sprouted as static/pure) | Minimal diff; cleanly separates new logic from legacy loop | Leaves original method uncovered; slightly grows host class |
| Sprout Class | Inside an existing method as a distinct sub-responsibility | No — tested completely independently | Works even when host class cannot be harnessed; advances SRP | Adds a new class/indirection; call site remains untested |
| Wrap Method | Strictly before and/or after an existing method | Usually yes (or test new helper separately) | Zero edits inside old method body; keeps new logic isolated | Requires renaming old method (naming friction); grows host class |
| Wrap Class (Decorator) | Before/after calls across an extracted interface | No — wraps a fake implementing the interface | Zero bloat in god class; composable cross-cutting concerns | Requires Extract Interface/Implementer and updating creation sites |

### Anti-Patterns & AI-Era Traps

- Indefinitely sprouting tiny helper classes without ever circling back to harness and dismantle the underlying legacy god class.
- LLM Trap: When asked for an urgent change in a 600-line untested method, an AI agent inserts 40 lines of nested if/else statements inline instead of sprouting a cleanly unit-tested function.

### Big-Picture Connections

- **arch-hard-parts** (Strangler Fig & Incremental Decomposition): Sprout Class and Wrap Class are the micro-scale equivalents of the Strangler Fig architectural pattern—routing new behavior into clean, tested boundaries around a legacy core.
- **philosophy-design** (Deep Modules & Avoiding Pass-Through Clutter): While Ousterhout warns against shallow wrapper classes in greenfield code, Feathers justifies temporary Wrap Class decorators in legacy code to halt god-class growth until deeper decomposition is safe.

---

## Ch. 8: How Do I Add a Feature?

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 87–104
- **Focus:** TDD & Programming by Difference
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#adding-a-feature-tdd-difference

> **Core idea:** Once a legacy class is under test, add new features either via Legacy TDD (letting you separate writing new behavior from refactoring duplication) or via Programming by Difference (temporary subclassing that is quickly refactored to composition or a normalized hierarchy to prevent Liskov Substitution violations).

### Section-by-Section Map

- **8.1 · Test-Driven Development (TDD) in Legacy Code:** Feathers extends the classic TDD cycle with Step 0 for legacy systems: (0) Get the class you want to change under test, (1) Write a failing test case, (2) Get it to compile, (3) Make it pass (avoiding edits to existing code while doing so), (4) Remove duplication, (5) Repeat. TDD's superpower in legacy code is cognitive separation: you are strictly either writing new behavior or refactoring—never both at the same time.
  - Legacy TDD starts at Step 0: harness the existing class before writing the new failing test.
  - TDD enforces single-mode focus: green bar for behavior first, refactor duplication second.
  - TDD works identically in procedural and object-oriented codebases.
- **8.2 · Programming by Difference, Delegation Refactoring & Liskov Pitfalls:** Programming by Difference adds a variation quickly by subclassing a tested class and overriding a hook method (e.g., AnonymousMessageForwarder overriding MessageForwarder.getFromAddress()). While fast for one variation, adding a second orthogonal variation (off-list BCC recipients) exposes inheritance's combinatorial trap—you cannot easily combine both subclasses. Backed by tests, Feathers refactors from inheritance to composition/delegation (MailingConfiguration -> renamed to MailingList, calling Rename Class 'the most powerful refactoring'). He also warns about Liskov Substitution Principle (LSP) violations (the Rectangle/Square trap) and introduces Normalized Hierarchies—where no subclass ever overrides a concrete method from its superclass.
  - Programming by Difference is a fast stepping stone to get a new feature green—not a permanent license for deep inheritance trees.
  - When two variations must combine, refactor from subclassing to composition/delegation while tests stay green.
  - Rename Class is the most powerful refactoring because better names unlock domain insights (e.g., MailingConfiguration -> MailingList).
  - Avoid overriding concrete methods (LSP hazard); prefer a Normalized Hierarchy where shared bases declare abstract hooks implemented by leaf subclasses.

### Theoretical Foundation

Many engineers fear that introducing temporary inheritance via Programming by Difference violates 'favor composition over inheritance'. Feathers clarifies the crucial distinction: without tests, inheritance traps you forever; WITH unit tests, subclassing is a rapid, low-risk probe to prove a feature works before refactoring smoothly to composition or a normalized hierarchy.

Normalized Hierarchies solve one of OOP's deepest readability bugs: when subclass B overrides a concrete method in superclass A, any reader inspecting A is misled about what executes at runtime. Making the varying hook abstract in A and providing two concrete peer subclasses guarantees every method has exactly one unambiguous implementation path.

### Principles & Heuristics

- **Use Inheritance as a Stepping Stone, Composition as the Destination:** When Programming by Difference meets a second orthogonal feature axis, immediately refactor from subclassing to delegation/composition under test protection. *(Subclassing scales additively for single axes but explodes combinatorially when features must compose together.)*
- **Keep Hierarchies Normalized (Avoid Concrete Method Overrides):** Avoid overriding concrete superclass methods; either extract an abstract base with explicit abstract hooks or call super when extending. *(Concrete overrides silently break caller expectations (Liskov Substitution Principle) and make control flow deceptive.)*

### Inspected Diagrams & Visual Models

#### Figures 8.3–8.7 (p. 123) — From Subclassing to Delegation (MailingList) and Normalized Hierarchies

- **What it shows:** Two complementary UML progressions (PDF pp. 123–126): Figs 8.3–8.6 evolve MessageForwarder from subclassing to delegating getFromAddress() and buildRecipientList() to MailingConfiguration—then renaming it to MailingList. Fig 8.7 shows a Normalized Hierarchy where abstract MessageForwarder declares abstract #getFromAddress(Message) implemented cleanly by sibling subclasses AddressPreservingForwarder and AnonymousForwarder.
- **Key insight:** Both paths eliminate misleading concrete overrides: either push varying behavior into a domain collaborator (MailingList) or normalize the inheritance tree around an abstract base.

```text
PATH A — Delegation (Figs 8.3-8.6):
  [MessageForwarder] ---> [MailingList] (renamed from MailingConfiguration)
                          + getFromAddress(Message)
                          + buildRecipientList(List)

PATH B — Normalized Hierarchy (Fig 8.7, NO concrete overrides):
                    +--------------------------------+
                    | {abstract} MessageForwarder    |
                    | # getFromAddress() {abstract}  |
                    +--------------------------------+
                                    ^
                   +----------------+----------------+
    [AddressPreservingForwarder]          [AnonymousForwarder]
    # getFromAddress()                    # getFromAddress()
```

### Worked Practical Examples

#### Refactoring Programming-by-Difference Subclasses into a Composable MailingList Collaborator

- **Scenario:** AnonymousMessageForwarder was subclassed quickly to add anonymous forwarding, and now product requires combining anonymous forwarding with off-list BCC recipients.
- **Implementation:** Keep the existing testAnonymous() passing while moving getFromAddress() and buildRecipientList() into a MailingList collaborator configured with flags/policies, then delete the rigid subclasses.

```text
class MailingList {
    private final boolean anonymous;
    private final List<Address> offListBcc;
    Address resolveFrom(Message msg) {
        return anonymous ? anonAddress() : msg.firstFromOrDefault();
    }
    List<Address> buildRecipientList(List<Address> members) {
        return concat(members, offListBcc);
    }
}
// MessageForwarder now supports ANY combination of anonymous + offListBcc via composition!
```

- **Outcome:** Combinatorial subclass explosion is replaced by orthogonal composition, and tests verify both features simultaneously.

### How to Apply

1. Complete Step 0: get the target class instantiated and covered with characterization tests.
2. Write a failing test expressing the new feature requirement before modifying production code.
3. Make the test pass cleanly via TDD (or temporarily subclass via Programming by Difference if touching the original class feels risky).
4. During the refactor step, remove duplication and convert multi-axis subclasses into delegated domain collaborators (or a Normalized Hierarchy).
5. Use Rename Class generously as hidden domain abstractions (like MailingList) emerge.

- **Where to use:** Adding new business rules or behavioral variants to legacy classes that are already under unit-test coverage.
- **When to avoid:** Never use Programming by Difference on untested classes or leave concrete-method overrides unrefactored across multiple feature axes.
- **Verification check:** Every new feature has dedicated failing-then-passing tests, zero LSP concrete-override surprises exist, and orthogonal options compose cleanly.

### Engineering Trade-Offs

- **Direct TDD inside the existing class vs. Programming by Difference subclass first?** Direct TDD keeps the design flat and simple when the existing class is clean enough to edit. Programming by Difference buys an ultra-safe green bar when you hesitate to alter a complex existing method—provided you refactor to delegation/normalized hierarchy afterward.
- **Normalized Hierarchy (inheritance) vs. Delegation/Composition?** Normalized hierarchies work well for a single mutually exclusive axis of variation (e.g., two fixed algorithms). Delegation/composition is strictly superior whenever two or more independent feature axes may combine at runtime.

### Anti-Patterns & AI-Era Traps

- Violating the Liskov Substitution Principle by subclassing a concrete class and changing its behavioral invariants (the Rectangle/Square bug).
- LLM Trap: Adding boolean flag cascades ('if (isAnonymous && !hasOffList && ...)') everywhere in legacy classes instead of extracting a cohesive domain collaborator like MailingList.

### Big-Picture Connections

- **philosophy-design** (Class Naming & Deep Domain Abstractions): Feathers' praise of Rename Class ('MailingConfiguration -> MailingList') mirrors Ousterhout's emphasis on precise names shaping how engineers perceive system responsibilities.

