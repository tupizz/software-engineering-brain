# Working Effectively with Legacy Code — Surgical Techniques for Safely Changing, Testing, and Evolving Untested Production Systems

- **Code:** WELC
- **Authors:** Michael C. Feathers
- **Edition:** 1st Edition (2004 · 25 chapters · 3 parts · 24 Dependency-Breaking Techniques) (Prentice Hall, 2004 · 458 pp.)
- **Pillar:** Legacy Evolution & Safe Refactoring
- **Interactive Reader:** https://software-engineering-brain.vercel.app/books/legacy-code

## Core Thesis

Legacy code is simply code without tests—regardless of its age, language, or perceived elegance—because without automated unit tests you cannot tell whether a change preserves existing behavior or silently destroys it. Safe evolution requires abandoning 'Edit and Pray' in favor of 'Cover and Modify': using minimal, conservative, behavior-preserving incisions at natural program seams to break dependencies, lock down actual behavior with fast characterization tests, and only then add features or refactor. Over time, these tested pockets expand like islands rising out of an ocean until teams work in continents of fast-feedback, evolvable code.

## Book Structure

Organized as a three-part surgical manual. Part I (Chapters 1–5) establishes the mechanics of change: behavior preservation, feedback loops, the Legacy Code Change Algorithm, Sensing vs. Separation, the Seam Model, and supporting tools. Part II (Chapters 6–24) is an interlinked FAQ playbook where every chapter is titled after a real production crisis—tight deadlines, slow builds, uninstantiable classes, monster methods, global state, C/procedural codebases, and team burnout. Part III (Chapter 25) delivers a canonical catalog of 24 named, conservative Dependency-Breaking Techniques designed to be executed safely before tests exist.

### How to Explain to Humans

Teach this book through the surgeon's metaphor: you do not force a critically ill patient to run a marathon before stabilizing their vitals. Start with Feathers' operational definition (legacy = untested code) and the Legacy Code Dilemma (to change code safely we need tests, yet to put tests in place we must change code). Next, master the Seam Model (Object, Link, and Preprocessing seams) and Sensing vs. Separation. From there, treat Part II as an on-call diagnostic index—jump directly to the symptom you face today and pair it with the exact conservative mechanics in Chapter 25.

### How LLMs & Agents Should Operationalize This Book

Never perform sweeping speculative rewrites on untested files. Operationalize WELC as a strict state machine: (1) identify change points, (2) trace effect propagation and locate interception/pinch points, (3) apply the smallest conservative dependency-breaking technique (Chapter 25) using compiler-assisted, signature-preserving edits, (4) lock current runtime behavior with fast characterization tests (<10ms each, zero DB/network/filesystem I/O), and (5) implement the requested change via TDD, Sprout, or Wrap tactics before refactoring. Explicitly suspend aesthetic perfectionism during the initial incision—heal scars only after the safety net turns green.

## Core Enduring Principles

- **Legacy Code Is Code Without Tests:** Code without automated unit tests is legacy code regardless of how cleanly written or recently deployed it is; with tests you can verify behavior rapidly, and without them you never know if changes make things better or worse.
- **Cover and Modify Over Edit and Pray:** Replace cautious guesswork ('Edit and Pray') with a repeatable five-step Legacy Code Change Algorithm that wraps change points in fast unit tests before modifying behavior.
- **Break Dependencies for Sensing and Separation:** Every pre-test dependency break serves one of two goals: Sensing (observing values or side effects computed by code) or Separation (running code independently inside a test harness).
- **Exploit Seams and Enabling Points:** A seam is a place where you can alter program behavior without editing in that place; every seam has an enabling point where the decision between production and test behavior is made.
- **Characterize Actual Behavior Before Altering It:** Characterization tests document what legacy code actually does today—quirks and all—acting as a mechanical vise that detects unintended behavioral drift during refactoring.
- **Suspend Aesthetics During the First Incision:** Pre-test dependency-breaking edits must prioritize compiler-verifiable safety over design purity; accept temporary surgical scars to get tests green, then heal the design under test coverage.
- **Grow Tested Islands into Continents:** Never attempt a big-bang rewrite of a legacy system; deliver incremental business changes while expanding tested, cleaner clusters around active change areas until ease of change becomes the norm.

---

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

## Ch. 7: It Takes Forever to Make a Change

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 77–86
- **Focus:** Lag Time & Build Firewalls
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#takes-forever-build-dependencies

> **Core idea:** Slow change velocity stems from poor code comprehension and crippling build lag time; breaking concrete dependencies with interfaces creates 'compilation firewalls' that shrink rebuild cycles from hours to seconds.

### Section-by-Section Map

- **7.1 · Understanding & Lag Time (The Mars Rover Problem):** Feathers compares slow-build development to driving the Mars rover Spirit manually with a 14-minute round-trip signal delay: because every build takes forever, developers batch many risky changes together before compiling, multiplying debugging pain when anything fails. Reducing lag time directly multiplies engineering throughput and psychological flow.
  - Lag time is the elapsed time between making a code edit and receiving real verification feedback.
  - High lag time forces large batch sizes, turning small typos into prolonged debugging sessions.
  - Breaking dependencies for unit testing simultaneously accelerates build times.
- **7.2 · Breaking Build Dependencies & Compilation Firewalls:** Using AddOpportunityFormHandler coupled to concrete ConsultantSchedulerDB and OpportunityItem, Feathers demonstrates how applying Extract Implementer (turning ConsultantSchedulerDB and OpportunityItem into interfaces backed by *Impl classes) and separating packages into OpportunityProcessing, DatabaseGateway, and DatabaseImplementation installs a 'compilation firewall'. Modifying *Impl classes no longer forces recompiling callers or cascading packages, and Dependency Inversion ensures stable interfaces sit above volatile implementations.
  - Extract Implementer breaks transitive compile-time dependency chains without changing client references.
  - Separating interfaces into a lightweight gateway package stops implementation edits from triggering cascading rebuilds.
  - Invert dependencies (Dependency Inversion Principle): depend on stable abstractions, not volatile concrete implementations.

### Theoretical Foundation

Build dependency graphs and testability graphs are two views of the exact same coupling problem. In C++, Java, C#, and large TypeScript monorepos, a concrete import chain pulls dozens of unrelated transitive packages into both the compiler and the test runner. Installing interface boundaries (compilation firewalls) severs transitive rebuilds while making individual packages independently buildable and testable.

Package-level dependency direction matters just as much as class-level interfaces: if the concrete implementation package depends upward on the interface gateway package, you can edit, compile, and swap implementations independently—moving the system toward Robert C. Martin's Dependency Inversion Principle.

### Principles & Heuristics

- **Install Compilation Firewalls at Package Boundaries:** Separate volatile concrete implementations from stable interfaces in distinct modules/packages so edits do not trigger repository-wide recompilation. *(Cutting feedback lag from minutes to seconds eliminates batching and enables continuous TDD and refactoring.)*

### Inspected Diagrams & Visual Models

#### Figures 7.1–7.4 (p. 104) — Installing a Compilation Firewall via Extract Implementer & Package Separation

- **What it shows:** A four-figure UML evolution (PDF pp. 104–106): Fig 7.1 shows concrete coupling from AddOpportunityFormHandler to ConsultantSchedulerDB and OpportunityItem; Figs 7.2–7.3 apply Extract Implementer to both; Fig 7.4 reorganizes into three packages where both OpportunityProcessing and DatabaseImplementation depend solely on the slim DatabaseGateway interface package.
- **Key insight:** Once both consumer and provider packages point inward to a stable interface package, editing database code triggers zero recompilation of business handlers.

```text
BEFORE (Fig 7.1): [AddOpportunityFormHandler] --> [ConsultantSchedulerDB] --> [OpportunityItem]
                  (Any DB edit forces full recompile + relink!)

AFTER (Fig 7.4 — Compilation Firewall):
  +------------------------+        +--------------------------+
  |  OpportunityProcessing |------->|     DatabaseGateway      |
  |  - FormHandler         |        |  <<interface>> DB        |
  |  - XMLGenerator        |        |  <<interface>> OppItem   |
  +------------------------+        +--------------------------+
                                                 ^
                                                 | implements
                                    +--------------------------+
                                    |  DatabaseImplementation  |
                                    |  - DBImpl, OppItemImpl   |
                                    +--------------------------+
```

### Worked Practical Examples

#### Breaking a C++ / Monorepo Transitive Rebuild Chain with Extract Implementer

- **Scenario:** Editing a single SQL query inside ConsultantSchedulerDB triggers a 12-minute rebuild of 40 UI and handler modules.
- **Implementation:** Convert ConsultantSchedulerDB into a pure abstract interface header (or gateway package), move the concrete code into ConsultantSchedulerDBImpl, and inject the interface into AddOpportunityFormHandler.

```text
// DatabaseGateway/ConsultantSchedulerDB.h (stable interface — rarely changes)
class ConsultantSchedulerDB {
public:
    virtual ~ConsultantSchedulerDB() = default;
    virtual std::unique_ptr<OpportunityItem> findById(int id) = 0;
};

// DatabaseImplementation/ConsultantSchedulerDBImpl.cpp (changes freely!)
// Recompiling this .cpp does NOT recompile OpportunityProcessing or its unit tests.
```

- **Outcome:** Edit-compile-test feedback for OpportunityProcessing drops from 12 minutes to <3 seconds, eliminating Mars-rover batching.

### How to Apply

1. Measure your actual edit-to-test feedback lag time in seconds and identify the heaviest transitive build dependencies.
2. Inspect high-fan-in concrete classes whose edits force cascading recompilation across modules.
3. Apply Extract Implementer or Extract Interface to place stable contracts in a slim interface/gateway package.
4. Move concrete implementations behind the firewall so implementation packages depend on interface packages, not vice versa.
5. Create focused test targets that compile only the module under test plus its slim interface headers/types.

- **Where to use:** Large C++, Java, C#, Rust, or monorepo TypeScript projects suffering from multi-minute incremental builds and slow test startup.
- **When to avoid:** Small fast-building repositories where full build + test already completes in under 5 seconds—do not add interface packages prematurely.
- **Verification check:** Modify a line inside the concrete *Impl file and run an incremental build: confirm consumer modules and unit tests do NOT recompile.

### Engineering Trade-Offs

- **Extract Implementer (keep old class name as interface) vs. Extract Interface (create new IFoo)?** Extract Implementer avoids touching hundreds of existing client references (only instantiation sites change to *Impl), making it ideal for wide build-dependency firewalls; Extract Interface is gentler when the original concrete name is heavily instantiated directly everywhere.
- **Hardware/build-cache upgrades vs. breaking compile-time dependencies?** Faster CPUs and remote build caches buy temporary relief, but only breaking concrete dependency clusters permanently improves both incremental build speed AND unit testability.

### Anti-Patterns & AI-Era Traps

- Creating circular package dependencies (Package A imports B and B imports A), which defeats incremental compilation and forces monolithic builds.
- LLM Trap: Adding barrel 'index.ts' re-exports or broad header '#include' statements that pull entire subsystems into every file, silently blowing up compile and test-startup times.

### Big-Picture Connections

- **fundamentos-arq** (Afferent/Efferent Coupling & Modularity): Compilation firewalls directly reduce efferent coupling and instability propagation across architectural components, aligning with Richards & Ford's modularity metrics.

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

---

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

## Ch. 11: I Need to Make a Change. What Methods Should I Test?

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 151–172
- **Focus:** Effect Sketches & Propagation
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#reasoning-about-effects

> **Core idea:** Every code edit sends ripples outward along three propagation channels—return values, mutated parameters, and global/static state—and drawing lightweight Effect Sketches lets you trace forward from change points to identify the exact methods that must be tested.

### Section-by-Section Map

- **11.1 · Reasoning About Effects & Drawing Effect Sketches:** Testing only the modified method is not enough when hidden side effects ripple into callers or sibling methods. Feathers introduces Effect Sketches: simple bubble-and-arrow diagrams where each bubble is a variable, object, or method, and an arrow A -> B means 'a change in A can affect B'. Starting from the change point, you sketch outward (both backward to understand inputs on CppClass and forward from generateIndex()/addElement() on InMemoryDirectory) until you reach observable methods at the class or subsystem boundary.
  - An arrow A -> B in an Effect Sketch means 'changes in A can alter the behavior or state of B'.
  - Trace forward from every change point until reaching public query/output endpoints where tests can observe effects.
  - Always check superclasses, subclasses, and package-visible fields—non-private variables expand the effect graph silently.
- **11.2 · The Three Channels of Effect Propagation & Language Subtlety:** Effects propagate across software in exactly three basic ways: (1) return values used by a caller, (2) modification of objects passed as parameters that are used later (object handles passed by value in Java/C# allow mutating the referee!), and (3) modification of static or global data used later (the sneakiest channel, invisible in method signatures, e.g., Element.addText calling View.getCurrentDisplay()). Feathers warns 'Know your language': non-private visibility, Java package scope, or C++ `mutable` fields inside `const` methods can create hidden propagation paths.
  - Three propagation channels: (1) return values, (2) mutated arguments, (3) static/global state.
  - Method signatures lie when global/static state is mutated inside the body.
  - Know your language's escape hatches (C++ mutable, package visibility, shared mutable references, monkey-patching).
- **11.3 · Simplifying Effect Sketches & Encapsulation vs. Test Coverage:** Removing tiny pieces of duplication (such as having CppClass.getInterface() call getDeclaration() instead of indexing declarations directly) collapses separate effect branches into fewer endpoints, making testing easier. Addressing critics who complain that dependency-breaking techniques 'break encapsulation', Feathers states a profound principle: encapsulation is not an end in itself—it is a tool for reasoning about code. When encapsulation and test coverage temporarily conflict, bias toward test coverage, because fast tests let you regain even stronger encapsulation later.
  - Removing internal duplication shrinks effect sketches and reduces the number of distinct endpoints needing tests.
  - Encapsulation isn't an end in itself; it is a tool for understanding—when it conflicts with testability, favor tests first.

### Theoretical Foundation

Effect reasoning turns vague anxiety ('what might break if I edit this?') into a concrete directed graph. Crucially, you do not need deep domain expertise to draw an Effect Sketch—only mechanical attention to reads, writes, returns, parameter mutations, and global calls.

Feathers' framing of encapsulation as an instrument for reasoning—rather than religious dogma—dissolves endless code-review arguments. Good encapsulation limits the arrows in an effect sketch; good unit tests verify those arrows dynamically. Temporarily opening a constructor parameter or protected seam to gain automated verification is a net win for understandability.

### Principles & Heuristics

- **Trace All Three Propagation Channels:** For every change point, inspect return values, mutated input parameters, and static/global/singleton state before finalizing which methods to test. *(Relying only on return values misses silent side effects through mutable references and global singletons.)*
- **Bias Toward Test Coverage Over Purist Encapsulation:** When strict encapsulation blocks writing fast tests, relax encapsulation conservatively to get tests green, then re-encapsulate cleanly under test cover. *(Encapsulation exists to aid reasoning; executable unit tests provide direct, living verification of behavior.)*

### Inspected Diagrams & Visual Models

#### Figures 11.6, 11.8 & 11.9 (p. 183) — Forward Effect Sketch for InMemoryDirectory & Element Propagation

- **What it shows:** Figs 11.6–11.8 (PDF pp. 183–184) trace forward from two change points (generateIndex and addElement) into the private elements collection, which then feeds observable public queries getElementCount() and getElement(). Fig 11.9 (PDF p. 185) zooms into how generateIndex creates newElement and calls newElement.addText() -> newElement.text, which flows back into elements.
- **Key insight:** Tracing forward from internal mutations (generateIndex/addElement) proves that asserting on getElementCount(), getElement(), and element.getText() covers 100% of observable effects.

```text
               (addElement)
                     |
                     v
(generateIndex) --> (elements) --> (getElementCount)  [TEST ENDPOINT]
   |                     |
   +--creates--> (newElement) --> (getElement)        [TEST ENDPOINT]
   +--calls----> (newElement.addText) -> (newElement.text) -> getText()
```

### Worked Practical Examples

#### Drawing a 3-Minute Effect Sketch Before Refactoring an Order Cache

- **Scenario:** You must change OrderBook.rebalance() which returns void, mutates an internal map `slots`, updates a passed-in `AuditTrail`, and increments a static `Metrics.rebalanceCount`.
- **Implementation:** Sketch all three channels forward from rebalance(): (1) internal state `slots` -> observable via `getSlot()` and `count()`; (2) parameter mutation -> `auditTrail.entries()`; (3) global/static -> `Metrics.rebalanceCount`.

```text
Effect Sketch from OrderBook.rebalance(auditTrail):
  rebalance() --writes--> slots ------> getSlot(), count()         [Test Point 1]
  rebalance() --mutates-> auditTrail -> auditTrail.entries()       [Test Point 2]
  rebalance() --writes--> Metrics.rebalanceCount (STATIC!)         [Test Point 3]

// Without checking Channel 2 & 3, a test checking only getSlot() misses two effects!
```

- **Outcome:** Three targeted assertions capture every behavioral ripple before editing rebalance(), preventing silent audit or metrics regressions.

### How to Apply

1. Circle each exact change point (method or line you plan to modify) on paper or a whiteboard.
2. Draw forward arrows to every field written, return value produced, parameter object mutated, and global/static variable touched.
3. Follow each touched variable outward to every method, subclass, or caller that reads it.
4. Check language-specific escape hatches (package/protected visibility, mutable fields, shared references).
5. Write characterization tests covering the resulting boundary endpoints.

- **Where to use:** Whenever modifying unfamiliar, stateful, or heavily coupled classes where it is unclear which public methods could break.
- **When to avoid:** Pure stateless functions with no globals or mutable arguments—the single return value is already the entire effect graph.
- **Verification check:** Temporarily introduce a small deliberate bug at the change point: at least one test at your chosen endpoints must immediately fail.

### Engineering Trade-Offs

- **Informal mental tracing vs. explicit written Effect Sketch?** Mental tracing suffices for 2–3 method classes, but fails rapidly in tangled legacy code with shared mutable state and subclasses. A 3-minute paper sketch exposes missed global channels and doubles as a team discussion artifact.
- **Preserve strict private encapsulation vs. temporarily widening access to enable tests?** Keeping strict encapsulation with zero tests leaves the team blind. Relaxing encapsulation minimally to achieve fast test coverage buys safety now and lets you restore even cleaner encapsulation later.

### Anti-Patterns & AI-Era Traps

- Assuming a `void` method or `const` method has no side effects without inspecting parameter mutations, globals, or C++ `mutable` fields.
- LLM Trap: Relying solely on reading a method's signature and body without searching the codebase for subclasses or package-level direct field accesses.

### Big-Picture Connections

- **philosophy-design** (Unknown Unknowns & Change Amplification): Effect sketches explicitly surface Ousterhout's 'unknown unknowns'—invisible dependencies through global state and parameter mutation that cause unexpected regressions.

---

## Ch. 12: I Need to Make Many Changes in One Area

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 173–184
- **Focus:** Interception & Pinch Points
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#many-changes-pinch-points

> **Core idea:** When changes span several closely related untested classes, look 'one level back' in the Effect Sketch for a Pinch Point—a natural narrowing where tests at one or two methods detect effects from many underlying changes, giving cover for deep refactoring before replacing them with fine-grained unit tests.

### Section-by-Section Map

- **12.1 · Interception Points & Distance Trade-Offs:** An Interception Point is any place in a program where you can detect the effects of a change. In general, pick interception points close to your change points (e.g., Invoice.getValue() rather than a distant caller), because every hop between the change point and interception point adds logical uncertainty and setup complexity. However, when multiple coordinated changes span Invoice, Item, and BillingStatement, stepping back to a shared higher-level interception point (BillingStatement.makeStatement()) saves breaking dependencies on every individual class upfront and allows radical internal refactoring beneath the test.
  - Interception Point = any accessible point in the effect chain where a test can sense a change's effect.
  - For isolated changes, prefer close interception points to minimize reasoning steps and setup friction.
  - For clustered multi-class changes, step one level back to cover the whole cluster while refactoring.
- **12.2 · Pinch Points & Judging Design Boundaries:** A Pinch Point is a narrowing in an effect sketch—a chokepoint of one or two methods (such as BillingStatement.makeStatement(), or the pair makeStatement() + InventoryControl.run()) through which effects from many underlying methods funnel. Pinch points are determined relative to your specific set of change points, not the entire application. Bonus insight: pinch points also reveal natural encapsulation boundaries inside large classes (e.g., Parser's getToken/hasMoreTokens hiding stringToParse/currentPosition, revealing a Tokenizer class).
  - Pinch Point = a narrowing funnel in an effect sketch covering many changes with few test points.
  - If no pinch point appears, narrow your batch of simultaneous changes to one or two change points at a time.
  - Natural narrowings in an effect sketch expose hidden encapsulation boundaries for Extract Class.
- **12.3 · Pinch Point Traps:** Pinch point tests are a tactical foothold, NOT a permanent substitute for class-level unit tests. The Pinch Point Trap occurs when teams keep growing multi-class pinch-point tests into slow, bulky mini-integration suites. Feathers uses a vivid metaphor: pinch point tests are like walking into a forest and drawing a boundary saying 'I own this territory.' Once you claim the territory and refactor safely inside it, write fast focused unit tests for each individual class and eventually retire or shrink the coarse pinch-point tests.
  - Pinch point tests establish temporary cover to carve out and refactor an untested cluster.
  - Trap: letting pinch-point tests metastasize into slow mini-integration suites instead of migrating down to isolated unit tests.
  - After breaking classes apart under pinch-point cover, add per-class unit tests and delete redundant coarse pinch-point tests.

### Theoretical Foundation

Pinch points reconcile a perennial testing debate: 'Should we write coarse behavioral tests so we can refactor internals freely, or fine-grained unit tests for speed and localization?' Feathers shows the answer is temporal, not binary. Use coarse pinch-point tests FIRST to claim untested legacy territory and allow radical restructuring of classes underneath; THEN write crisp per-class unit tests as the new design stabilizes, and retire redundant pinch-point scaffolding.

To verify that a distant pinch-point test actually covers a deep change point, use mutation verification: temporarily perturb the deep change point and ensure the pinch-point test turns red.

### Principles & Heuristics

- **Claim Territory with Pinch Points, Settle It with Unit Tests:** Use pinch-point tests as a temporary refactoring umbrella over multi-class changes, then add isolated unit tests for each class and prune bulky pinch-point tests. *(Prevents the test suite from degenerating into slow, brittle mini-integration tests while maximizing upfront refactoring freedom.)*

### Inspected Diagrams & Visual Models

#### Figures 12.3, 12.5 & 12.7 (p. 200) — Interception Chain, Single Pinch Point, and Two-Method Pinch Point in Billing System

- **What it shows:** Fig 12.3 (PDF p. 200) shows a linear chain constructor -> shippingPricer -> getValue -> makeStatement. Fig 12.5 (PDF p. 202) shows effects from Invoice.constructor, shippingPricer, getValue, and Item.shippingCarrier all funneling cleanly through a single pinch point: BillingStatement.makeStatement(). Fig 12.7 (PDF p. 204) expands the scenario with supplier changes touching InventoryControl, narrowing 8+ change points down to a two-method pinch point: makeStatement() + InventoryControl.run().
- **Key insight:** Covering 1–2 pinch-point methods protects 8 underlying methods/fields from regression simultaneously without breaking dependencies on every class upfront.

```text
Fig 12.5 (Single Pinch Point):
  (Invoice.ctor) -> (shippingPricer) -> (Invoice.getValue) --+
                                                             v
                         (Item.shippingCarrier) ----> [BillingStatement.makeStatement()]  <== PINCH POINT!
                                                             |
                                                     <-------+-------> (clients)

Fig 12.7 (Multi-Client Pinch Point Pair):
  8+ changed methods/fields  ==funnel==>  { BillingStatement.makeStatement(), InventoryControl.run() }
```

### Worked Practical Examples

#### Characterizing a Billing Cluster Through BillingStatement.makeStatement()

- **Scenario:** You need to refactor shipping calculation in Invoice, add shippingCarrier to Item, and update per-carrier breakdown in BillingStatement—all three classes currently lack tests.
- **Implementation:** Write characterization tests directly at the pinch point BillingStatement.makeStatement() across representative Invoice/Item combinations, verify mutation sensitivity, perform the multi-class refactoring freely, and then add fine-grained unit tests for Invoice and Item.

```text
@Test void characterizesSimpleBillingStatementPinchPoint() {
    Invoice invoice = new Invoice();
    invoice.addItem(new Item(0, new Money(10)));
    BillingStatement statement = new BillingStatement();
    statement.addInvoice(invoice);
    // Covers Invoice.ctor, shippingPricer, Invoice.getValue, Item, AND makeStatement!
    assertEquals("Item 0: $10.00\nShipping: $2.50\nTotal: $12.50", statement.makeStatement());
}
```

- **Outcome:** All three classes are safely refactored under one fast characterization umbrella before settling into clean per-class unit suites.

### How to Apply

1. Sketch effects outward from all planned change points across the cluster of classes.
2. Look for a narrowing funnel (1–2 methods) where all change effects converge—that is your Pinch Point.
3. If the graph fans out everywhere with no narrowing, split your work into smaller change sets.
4. Write characterization tests at the Pinch Point and prove coverage by deliberately mutating each deep change point to watch tests fail.
5. Refactor the underlying classes freely, then add narrow per-class unit tests and retire oversized pinch-point tests.

- **Where to use:** Coordinated features or structural refactorings spanning 3–6 tightly coupled legacy classes.
- **When to avoid:** Single-method isolated edits where a direct close interception point already exists, or as a permanent excuse to skip unit testing extracted classes.
- **Verification check:** A deliberate 1-line mutation in each underlying class breaks at least one pinch-point test, AND every newly extracted class ends up with its own fast unit test file.

### Engineering Trade-Offs

- **Test at Close Interception Point vs. Higher-Level Pinch Point?** Close interception points localize bugs instantly and require tiny setups, but lock down internal class boundaries. Pinch points permit sweeping internal redesign across several classes at the cost of coarser error localization and heavier setup.
- **Keep Pinch Point tests permanently vs. deleting them after per-class unit tests exist?** Keeping a few fast high-value integration smoke tests is fine, but accumulating dozens of redundant pinch-point tests slows down the unit suite and recreates the Pinch Point Trap. Prune overlapping ones once unit coverage is solid.

### Choosing the Right Test Level: Close Interception Point vs. Pinch Point vs. Full E2E

| Test Point Strategy | Scope Covered | Refactoring Freedom Below | Speed & Localization | Lifecycle Role |
| --- | --- | --- | --- | --- |
| Close Interception Point | 1 class / 1–2 methods | Low across classes, high inside method | Fastest (<5ms), pinpoints exact line | Permanent fast unit-test foundation |
| Pinch Point | Cluster of 3–6 collaborating classes | High — internal classes can be reshaped freely | Fast-Medium (5–30ms), localizes to cluster | Temporary bridge during refactoring; prune later |
| Full End-to-End / System Test | Entire application + real DB/HTTP | Maximum internal freedom | Slow (seconds-minutes), poor error localization | Sparse critical-path release gate |

### Anti-Patterns & AI-Era Traps

- Falling into the Pinch Point Trap: never writing per-class unit tests and letting every test instantiate 10 collaborating classes until the suite crawls.
- LLM Trap: Writing distant controller/API tests for a deep domain change without checking via mutation whether the test actually executes the modified branch.

### Big-Picture Connections

- **arch-hard-parts** (Component Facades & Monolith Modularization): Finding Pinch Points in code directly mirrors locating narrow component entry facades before extracting a modular boundary or microservice.

---

## Ch. 13: I Need to Make a Change, but I Don't Know What Tests to Write

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 185–196
- **Focus:** Characterization Tests
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#characterization-tests

> **Core idea:** In legacy systems, what the system actually does today matters more than stale specifications; Characterization Tests mechanically lock down actual runtime behavior—including quirks and conversions—so you can change and refactor deterministically.

### Section-by-Section Map

- **13.1 · Characterization Tests & The 5-Step Algorithm:** Automated tests in legacy code are not primarily bug-hunting tools; they are behavior-preserving vises. A Characterization Test documents the actual current behavior of a piece of code rather than guessing what it 'should' do. Feathers' 5-step algorithm: (1) call the code in a test harness, (2) write an assertion you know will fail (e.g., `assertEquals("fred", generator.generate())`), (3) let the test failure tell you the real output, (4) update the assertion to expect that actual output, and (5) repeat. Pair this with The Method Use Rule: before relying on an untested legacy method, write tests documenting its actual contract.
  - Characterization tests record actual runtime truth ('what IS'), not speculative requirements ('what SHOULD be').
  - The 5-step probe loop (call -> intentional failing assert -> read failure -> lock actual value -> repeat) rapidly builds living documentation.
  - If you discover a suspected bug in deployed software, DO NOT silently 'fix' it while characterizing—mark it suspicious and escalate, because downstream users may depend on it.
- **13.2 · Characterizing Classes, Targeted Testing & The 3-Step Heuristic:** When characterizing a class, let curiosity guide you: start with simple intent cases, then probe tangled branches (using sensing variables if needed), failure modes, extreme inputs, and class invariants—ordering test methods cleanly so future readers learn the class like documentation. When extracting or moving code (Targeted Testing), verify BOTH existence and connection—and crucially exercise type conversions (such as `double` vs `long` truncation in `ZonedHawthorneLease.computeValue()`) so 'sunny day' inputs do not mask silent precision loss.
  - Order characterization tests pedagogically: happy-path intent first, edge cases and quirks second.
  - Targeted testing verifies two things during refactoring: does the behavior still exist, AND is it wired correctly?
  - Always test non-trivial inputs that exercise numeric/type conversions along the target branch (e.g., fractional decimals, not just integers).

### Theoretical Foundation

Characterization tests invert the mental model of specification-driven testing. Because legacy documentation is almost always outdated or nonexistent, trying to infer 'intended' specs stalls work and risks breaking downstream consumers who built workarounds around existing quirks. By capturing observable outputs empirically through intentional failing assertions, engineers build a rock-solid behavioral snapshot in minutes.

A subtle danger of characterization testing is false confidence from 'sunny day' cases—inputs that execute a line without exercising its actual type conversions or conditional edges. Choosing inputs that specifically trigger rounding, branch boundaries, and state transitions turns shallow smoke checks into genuine refactoring armor.

### Principles & Heuristics

- **Lock Actual Behavior First, Escalate Suspected Bugs Separately:** Record what deployed legacy code actually outputs today in characterization tests; annotate suspicious behavior explicitly and confirm with stakeholders before changing it. *(In deployed systems, undocumented quirks are frequently relied upon by billing scripts, partners, or downstream services.)*
- **Exercise Branches AND Type Conversions:** Select characterization inputs that exercise every branch being moved and trigger real numeric/string/null conversions along that path. *(Integer-valued inputs can silently pass even when an extracted method accidentally narrows a double to a long.)*

### Worked Practical Examples

#### 5-Step Characterization Loop & Catching Silent Truncation

- **Scenario:** You must extract a pricing formula from `ZonedHawthorneLease.computeValue(int gallons, long totalPrice)` where `1.2 * totalPrice` produces fractional values, but no tests exist.
- **Implementation:** Run the 5-step characterization loop with both low-volume (`gallons < CORP_MIN`) and high-volume non-multiple-of-5 `totalPrice` (e.g., `totalPrice = 13`, giving `15.6`—not an integer!) so any accidental `long` truncation immediately fails.

```text
@Test void characterizesCorporateLeaseAboveMinWithFractionalConversion() {
    ZonedHawthorneLease lease = new ZonedHawthorneLease(MONTHLY, /*corpBase*/ 12.0);
    // Step 2: initially assertEquals(-999.0, lease.computeValue(20, 13)); -> fails with 15.6!
    // Step 4: lock actual observed value exercising double conversion (1.2 * 13 = 15.6)
    assertEquals(15.6, lease.computeValue(20, 13), 0.0001);
    // Note: if extracted method mistakenly returns `long`, 15.0 != 15.6 -> CAUGHT!
}
```

- **Outcome:** Both control-flow branches and floating-point precision are pinned down before extraction begins.

### How to Apply

1. Instantiate the target class and invoke the area you plan to change with a simple input.
2. Write a dummy failing assertion (`assertEquals("__PROBE__", actual)`) and run the test to observe true runtime output.
3. Replace the dummy expectation with the observed output and add a descriptive test name.
4. Expand systematically to cover targeted branches, boundary values, error cases, and type conversions (Step 3 of Feathers' heuristic).
5. Annotate any seemingly buggy observed behavior with `// SUSPICIOUS: confirm with domain owner` rather than silently altering it.

- **Where to use:** Before modifying or refactoring any untested legacy function, class, or calculation whose exact edge-case behavior is undocumented.
- **When to avoid:** When building brand-new greenfield features—there you write specification-driven TDD tests defining desired behavior upfront.
- **Verification check:** Check branch coverage and run a quick manual mutation on each branch and type cast you plan to touch: every mutation triggers a failing characterization test.

### Engineering Trade-Offs

- **Write exhaustive characterization tests for the whole class vs. targeted tests around planned change points?** Exhaustively characterizing a 2,000-line class burns days on code you are not touching. Target the specific branches and conversions affected by your change first, and grow coverage organically with each future ticket.
- **Fix a newly discovered legacy bug immediately vs. preserving it in characterization tests until verified?** In undeployed code, fix immediately. In deployed production systems, silent 'fixes' frequently break downstream workarounds; lock the observed behavior, escalate quickly, and fix in a dedicated tracked change once confirmed.

### Anti-Patterns & AI-Era Traps

- Writing 'golden master' snapshot dumps of massive unstructured blobs without understanding which specific branches and conversions are exercised.
- LLM Trap: Asking an AI coding agent to 'write unit tests for this legacy class'—agents often assert what they THINK the code ought to do (failing immediately or altering prod code to match their guess) instead of running the 5-step characterization loop against actual behavior.

### Big-Picture Connections

- **ai-engineering** (Baseline Evaluation Before Prompt/Model Changes): Characterization tests are the deterministic sibling of baseline evals in AI Engineering: establish empirical baseline behavior before altering any component.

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

---

## Ch. 16: I Don't Understand the Code Well Enough to Change It

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 209–214
- **Focus:** Comprehension & Scratch Refactoring
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#understanding-unfamiliar-code

> **Core idea:** Never stare passively at impenetrable legacy code hoping comprehension will dawn; actively externalize understanding via Notes/Sketching, Listing Markup, disposable Scratch Refactoring (which you strictly throw away!), and Deleting Unused Code.

### Section-by-Section Map

- **16.1 · Notes/Sketching & Listing Markup:** Reading convoluted code overloads human working memory. Notes/Sketching externalizes mental state onto paper using informal blobs, names, and arrows—never waiting for formal UML perfection because the drawing is a disposable conversation and memory aid. Listing Markup prints long methods/classes on paper and annotates them directly: separating responsibilities visually, drawing vertical lines connecting matching opening/closing braces across sprawling blocks, circling candidate extractions with their coupling counts, and marking cascading variable/method impacts.
  - Informal paper sketches keep mental state stable when exploring tangled call graphs.
  - Listing Markup works for 4 tasks: separating responsibilities, mapping brace structure, circling extractions with coupling counts, and tracing effects.
- **16.2 · Scratch Refactoring & Delete Unused Code:** Scratch Refactoring is Feathers' signature learning technique: check out the code, completely ignore tests, aggressively rename variables, extract methods, and restructure until the core algorithm clicks in your head—and then THROW ALL THE CHANGES AWAY (`git reset --hard` / revert) before writing tests and making real changes cleanly. Beware two subtle risks: (1) introducing a misunderstanding if you make a sloppy scratch edit, and (2) falling in love with your scratch design and ignoring better insights later. Finally, Delete Unused Code ruthlessly—dead code adds pure cognitive noise, and version control preserves history if anyone ever needs it.
  - Scratch Refactoring = fearless, disposable refactoring solely to learn how code works—NEVER commit it!
  - After reverting the scratch branch, you return with deep mental clarity to apply safe dependency breaking and characterization tests.
  - Delete verified dead code aggressively; version control is your archive, not commented-out or unused production blocks.

### Theoretical Foundation

Comprehension is an active physical and structural process, not passive reading. Just as mathematicians simplify equations on scratch paper to see their shape, Scratch Refactoring lets engineers dissolve surface noise (cryptic names, 400-line nesting, dead branches) to uncover the true underlying state machine—without risking production regressions because the entire scratch pass is discarded.

Deleting dead code delivers an immediate, permanent cognitive dividend: every unused helper or unreachable branch you remove shrinks the search space for every future engineer and AI agent reading that file.

### Principles & Heuristics

- **Always Discard Scratch Refactoring Before Real Work:** Treat Scratch Refactoring strictly as a read-only learning spike on a throwaway branch and revert completely before breaking dependencies or shipping edits. *(Committing untested aggressive refactorings turns a learning tool into 'Edit and Pray' production sabotage.)*
- **Trust Version Control and Delete Dead Code:** Once static analysis and search confirm code is genuinely unused (checking dynamic reflection/DI hooks), delete it instead of commenting it out. *(Dead code misleads readers during effect reasoning and bloats comprehension time while version control retains full recovery history.)*

### Inspected Diagrams & Visual Models

#### Figure 16.1 (p. 233) — Informal Back-of-a-Memo Code Exploration Sketch

- **What it shows:** Re-creation of a real hand-drawn exploration sketch (PDF p. 233) made by two programmers browsing unfamiliar code: Level A and Level B arrows pointing into a `(dispatcher)` bubble, branching down to `(local)` and `(remote)` bubbles, plus an `(offline)` bubble looping back across C Child spans—intentionally rough and informal.
- **Key insight:** Precision does not need to live on the paper—a 90-second messy sketch frees working memory and aligns two engineers far faster than polishing formal UML.

```text
  Level A -----------------------+---> (dispatcher)
  Level B -----------------------+     /          \
     ^                                v            v
     | C Child                     (local)      (remote)
     | C Child
     v                           /
     +----------- (offline) <---+
  [Rough disposable sketch: captures mental state while reading!]
```

### Worked Practical Examples

#### 20-Minute Scratch Refactoring Protocol Using Git

- **Scenario:** You inherit an undocumented 700-line `PricingEngine.compute()` method with cryptic single-letter variables (`a`, `t2`, `flg`) and 5 levels of nested conditionals.
- **Implementation:** Create a disposable branch `scratch/learn-pricing`, rename variables fearlessly, extract blocks into readable helper names, take brief notes on seams and invariants discovered, then delete the branch completely before starting real characterization tests on `main`.

```text
git checkout -b scratch/learn-pricing
# 20 mins: aggressively rename `flg` -> `isWholesaleTier`, extract 6 blocks, map inputs/outputs
# Write down 4 bullets: key branches, hidden global reads, best seam, suspicious edge cases
git checkout - && git branch -D scratch/learn-pricing   # MANDATORY DISCARD!
# Now start clean Legacy Code Change Algorithm with full mental map!
```

- **Outcome:** In 20 minutes you gain crystal-clear knowledge of exact seams and edge cases with zero risk of shipping untested refactoring mistakes.

### How to Apply

1. Keep pen and paper beside your keyboard; draw rough Notes/Sketching bubbles as you trace unfamiliar paths.
2. For sprawling methods, use Listing Markup (printed or annotated PDF/markdown) to trace matching braces and circle cohesive blocks.
3. When code remains opaque, run a time-boxed 15–30 minute Scratch Refactoring on a throwaway branch and record your discoveries.
4. Hard-revert and delete the scratch branch immediately after capturing notes.
5. Remove confirmed unused dead code in a dedicated cleanup commit once verified.

- **Where to use:** Onboarding onto unfamiliar legacy modules, untangling deeply nested procedures, or preparing a plan before touching high-risk production files.
- **When to avoid:** Never keep or merge a Scratch Refactoring branch into production—if tempted, force yourself to revert and redo safely under tests.
- **Verification check:** Confirm `git status` is clean after the scratch spike AND you can explain the module's inputs, side effects, and best test seams in 5 bullet points.

### Engineering Trade-Offs

- **Spend 25 minutes on disposable Scratch Refactoring vs. diving straight into breaking dependencies?** Throwing away 25 minutes of edits feels wasteful at first, but prevents hours of breaking the wrong dependencies or misunderstanding hidden invariants in opaque code.
- **Delete unused code aggressively vs. keeping it 'just in case'?** Only verify dynamic reflection/config/RPC entrypoints before deleting; once verified dead, deletion permanently lowers cognitive load while Git retains 100% recoverability.

### Four Legacy Code Comprehension Techniques Compared

| Technique | Medium | Best Used For | Primary Risk / Watch-Out |
| --- | --- | --- | --- |
| Notes / Sketching | Paper / whiteboard blobs & arrows | Tracking call graphs and subsystem relationships during exploration | Over-polishing into formal UML instead of staying fast |
| Listing Markup | Annotated printout / code markup | Long tangled methods: matching braces, coupling counts, effect tracing | Static view only—verify dynamic dispatch in IDE |
| Scratch Refactoring | Throwaway VCS branch (REVERTED) | Dissolving cryptic nesting/names to uncover true core logic | Temptation to commit untested edits, or anchoring too tightly to scratch shape |
| Delete Unused Code | Version-controlled removal | Eliminating dead branches and noise from active files | Check reflection, DI XML/annotations, or dynamic exports before deleting |

### Anti-Patterns & AI-Era Traps

- Falling in love with a Scratch Refactoring and pushing it straight into a PR without characterization tests.
- LLM Trap: Letting an AI agent 'understand by refactoring' directly on your working branch and leaving speculative rewrites mixed with your actual bug fix.

### Big-Picture Connections

- **pragmatic-programmer** (Tracer Bullets vs. Disposable Prototypes): Scratch Refactoring obeys the exact same rule as Pragmatic Prototypes: build to learn, then throw it away without mercy so experimental code never ships.

---

## Ch. 17: My Application Has No Structure

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 215–226
- **Focus:** Shared Architecture & Mental Models
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#no-structure-system-story

> **Core idea:** Architecture degrades whenever only a few people hold the big picture or a team believes 'design is over'; keep architectural awareness alive across the entire team through Telling the Story of the System, Naked CRC, and Conversation Scrutiny.

### Section-by-Section Map

- **17.1 · Telling the Story of the System:** Architecture is too important to leave solely to ivory-tower architects detached from the code; every developer touching the system must share a crisp mental roadmap. In 'Telling the Story of the System', two or more teammates explain the entire architecture in just a few sentences (e.g., JUnit explained simply via `Test` and `TestResult`), deliberately simplifying away messy exceptions. Notice the feeling that the simple story 'feels like a lie'—listing those simplifications reveals exact expediencies and provides a north star: when weighing future changes, choose options that make the simple story feel like LESS of a lie.
  - Every engineer touching the codebase—not just 2 or 3 architects—must share the architectural big picture.
  - Telling the story in 3–5 sentences forces prioritization of core concepts; listing where the story 'lies' exposes architectural debt.
  - Use the simple story as a compass for everyday PR decisions.
- **17.2 · Naked CRC & Conversation Scrutiny:** Naked CRC strips classic Class-Responsibility-Collaborator cards down to blank index cards moved physically across a table to enact scenarios—following just two rules: (1) cards represent runtime instances, not classes, and (2) overlap cards to represent collections. Motion and spatial positioning make complex collaborations memorable without bogging down in writing text on cards. Conversation Scrutiny urges teams to listen closely to the nouns and concepts they naturally speak when discussing fixes (e.g., talking about a 'locking policy' while starting to hack raw array counters inline): when team vocabulary and code concepts diverge, create the missing abstraction (`LockingPolicy`) because design is NEVER 'over'.
  - Naked CRC rules: (1) blank cards = instances (not classes); (2) overlapped cards = collections.
  - Conversation Scrutiny: listen for recurring domain nouns in design chats (like 'LockingPolicy') and promote them into real code abstractions.
  - Fatal legacy trap: believing 'design is over'—every feature then gets crammed into familiar 'hack points'.

### Theoretical Foundation

Architectural erosion is as much a social-cognitive failure as a technical one. When a codebase grows beyond one person's memory and teams operate in firefighting mode, new engineers only learn the 'hack points'—places where prior patches were jammed in—so every new feature makes the sprawl worse.

Telling the Story, Naked CRC, and Conversation Scrutiny work because they continuously align the team's shared mental model with the code's actual abstractions, turning architecture from a stale slide deck into a living daily practice.

### Principles & Heuristics

- **Design Is Never Over:** Continuously introduce clean domain abstractions whenever team conversations name concepts missing from the code. *(Treating design as finished guarantees every future change degrades existing classes into sprawling procedural hack points.)*

### Worked Practical Examples

#### Applying Conversation Scrutiny to Turn Array Counters into a LockingPolicy Class

- **Scenario:** During a multithreading deadlock fix, three engineers repeatedly discuss 'our resource locking policy' while beginning to scatter integer lock-order counters across a 1,000-line legacy coordinator.
- **Implementation:** Pause and apply Conversation Scrutiny: elevate the spoken noun directly into a tested `LockingPolicy` class with expressive methods (`acquireInOrder`, `releaseAll`) instead of adding raw array bookkeeping inline.

```text
// Conversation: "We need a locking policy that enforces canonical lock ordering."
// Instead of inline int[] lockCounts inside LegacyCoordinator:
class LockingPolicy {
    void acquireInCanonicalOrder(List<ResourceId> ids) { /* sorted lock acquisition */ }
    void releaseAll() { /* reverse unlock */ }
}
// Now code vocabulary == team conversation vocabulary!
```

- **Outcome:** Deadlock prevention becomes unit-testable in isolation and immediately understandable to every engineer on the team.

### How to Apply

1. Schedule a 20-minute 'Tell the Story of the System' session with your team: explain the core architecture in <=5 sentences.
2. Write down every 'lie' (simplification/exception) required to tell that short story—this is your prioritized architectural simplification backlog.
3. Use Naked CRC (blank cards = instances, overlapped = collections) when walking through tricky runtime interactions.
4. During design chats and PR reviews, practice Conversation Scrutiny: flag recurring spoken concepts that have no corresponding class/module in code.

- **Where to use:** Sprawling legacy monoliths with high onboarding friction, architectural drift, or siloed tribal knowledge.
- **When to avoid:** Avoid turning Storytelling or Naked CRC into multi-week documentation ceremonies; keep sessions informal, tactile, and 15–30 minutes long.
- **Verification check:** Any two engineers on the team can independently tell the same 5-sentence system story and point to matching abstractions in the codebase.

### Engineering Trade-Offs

- **Dedicated ivory-tower architect vs. distributed team-wide architectural literacy?** An architect detached from daily code drifts out of sync with reality rapidly. Having an architect who works hands-on alongside developers and actively cultivates shared system stories multiplies team-wide judgment.
- **Telling a simplified story ('white lie') vs. documenting every exception exhaustively?** Exhaustive diagrams bury the essential structure under accidental complexity. Starting with a radical 5-sentence simplification and then explicitly enumerating exceptions exposes what is core vs. what is historical accidental debt.

### Anti-Patterns & AI-Era Traps

- Always adding new features to familiar 'hack points' because nobody knows where abstractions belong.
- LLM Trap: Letting an AI agent append new helpers into `utils.ts` or `LegacyManager` without telling it the 5-sentence system story (e.g., via `AGENTS.md` / `ARCHITECTURE.md`) so it reinforces architectural decay.

### Big-Picture Connections

- **fundamentos-arq** (Architectural Communication, ADRs & Team Alignment): Telling the Story of the System complements Richards & Ford's emphasis on lightweight ADRs and hands-on architects who stay close to implementation.

---

## Ch. 18: My Test Code Is in the Way

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 227–230
- **Focus:** Test Naming & Ergonomic Location
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#test-code-organization

> **Core idea:** Test organization is an ergonomics problem: clear naming conventions (`*Test`, `Fake*`, `Testing*`) and low-friction file placement keep production and test navigation effortless so teams never stop writing tests.

### Section-by-Section Map

- **18.1 · Class Naming Conventions for Tests, Fakes, and Testing Subclasses:** As unit tests grow inside a legacy project, test classes, fake collaborators, and testing subclasses (created via Subclass and Override Method) can clutter directory listings unless named systematically. Feathers recommends three consistent patterns: `<Class>Test` (so tests sit alphabetically right beside their production class), `Fake<Class>` (grouping all fakes together), and `Testing<Class>` (grouping all testing subclasses together).
  - Production class + `<Class>Test` sort adjacent alphabetically for instant navigation.
  - Prefix test doubles with `Fake*` and testing subclasses with `Testing*` so helper scaffolding groups cleanly.
- **18.2 · Test Location & Deployment Size vs. Navigation Tax:** Colocating test files alongside production source files makes toggling between code and tests effortless. Only separate test files into a parallel directory tree (`src/...` and `test/...` mirroring the exact same package structure, as in Java/Maven) when deployment artifact size genuinely requires excluding test binaries—or colocate source files and strip `*Test`/`Fake*`/`Testing*` in build scripts. Never separate tests purely out of aesthetic discomfort if doing so imposes a daily directory-hopping tax that discourages writing tests.
  - Ergonomics beats aesthetics: navigation tax directly suppresses test-writing frequency.
  - Colocated tests (filtered at build/packaging time) or IDE-unified parallel trees (`src/` + `test/`) eliminate folder-hunting friction.

### Theoretical Foundation

Every tiny friction in switching between a production file and its test file compounds across hundreds of TDD cycles per week. Consistent naming conventions (`*Test`, `Fake*`, `Testing*`) also serve as machine-readable filters for build scripts, bundlers, and code-coverage tools—giving you both zero-friction colocation during development and clean production artifacts at deployment time.

Separating test directories purely for aesthetic tidiness backfires whenever engineers must traverse deep folder hierarchies just to inspect or add a test. Treat test layout as an engineering ergonomics decision governed by navigation speed and concrete deployment constraints, never arbitrary neatness.

### Principles & Heuristics

- **Optimize Test Layout for Developer Navigation Ergonomics:** Colocate unit tests alongside production files (or use exact mirrored package trees with IDE jump shortcuts) and enforce uniform `*Test`/`Fake*`/`Testing*` naming. *(Low navigation friction sustains test discipline; high folder-hopping friction causes teams to silently abandon unit testing.)*

### Worked Practical Examples

#### Alphabetically Ergonomic Accounting Package with Build-Time Stripping

- **Scenario:** Developers complain that adding unit tests, fakes, and testing subclasses makes the `accounting/` directory confusing and bloats the production JAR/bundle.
- **Implementation:** Standardize filenames (`CheckingAccount`, `CheckingAccountTest`, `FakeAccountOwner`, `TestingCheckingAccount`) and configure the build script to exclude `**/*Test.*`, `**/Fake*.*`, and `**/Testing*.*` from production artifacts.

```text
accounting/
  CheckingAccount.ts
  CheckingAccountTest.ts       # Adjacent to production class!
  FakeAccountOwner.ts          # All Fakes grouped together
  FakeTransaction.ts
  SavingsAccount.ts
  SavingsAccountTest.ts
  TestingCheckingAccount.ts    # All Testing subclasses grouped together
  TestingSavingsAccount.ts
# Production build excludes: **/*Test.ts, **/Fake*.ts, **/Testing*.ts
```

- **Outcome:** Zero navigation tax while coding, crystal-clear visual grouping, and zero test bytes shipped to production.

### How to Apply

1. Adopt uniform project-wide suffixes/prefixes for unit tests (`*Test`/`*.test.*`), fakes (`Fake*`), and testing subclasses (`Testing*`).
2. Place tests next to production files or in an exact mirrored `test/` package tree supported by single-shortcut IDE toggling.
3. Ensure your bundler/packaging script automatically strips test/fake/testing files from production builds.
4. Keep fast unit tests separated from slow integration/E2E tests (e.g., `*IntegrationTest`) so the fast suite stays instant.

- **Where to use:** Every growing codebase introducing unit tests, fakes, and testing subclasses into legacy directories.
- **When to avoid:** Do not invent bespoke conventions that fight your ecosystem's established standard (e.g., Maven `src/test/java` or Go `*_test.go`) when standard tooling already handles ergonomics well.
- **Verification check:** Verify production build output contains zero `*Test`/`Fake*`/`Testing*` classes and toggling from any source file to its test takes a single shortcut or adjacent click.

### Engineering Trade-Offs

- **Colocated tests (`foo.ts` + `foo.test.ts`) vs. mirrored `src/` and `test/` trees?** Colocation gives effortless visual proximity and makes missing test coverage glaringly obvious; mirrored trees simplify build packaging in Java/Maven ecosystems and keep test dependencies cleanly scoped—choose whichever minimizes navigation friction in your IDE.
- **Ship test binaries on internal servers vs. stripping them strictly in CI?** Always strip test doubles and `Testing*` subclasses from production artifacts to minimize attack surface, binary size, and accidental runtime invocation.

### Anti-Patterns & AI-Era Traps

- Dumping all tests into a flat unrelated `qa-tests/` folder with names that do not match production modules, guaranteeing developers ignore them.
- LLM Trap: Creating inconsistent test filenames (`test_account.ts`, `AccountSpecs.ts`, `checking.unit.ts`) across the same repo, breaking glob filters and production strip scripts.

### Big-Picture Connections

- **pragmatic-programmer** (Frictionless Automation & Developer Ergonomics): Eliminating directory-navigation tax directly reinforces Pragmatic automation: make the right habit (running and writing unit tests) the path of least resistance.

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

## Ch. 20: This Class Is Too Big and I Don't Want It to Get Any Bigger

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 245–268
- **Focus:** SRP, Feature Sketches & ISP
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#big-class-responsibilities

> **Core idea:** Stop god classes from growing further via Sprout Class/Method, uncover hidden responsibilities using six concrete heuristics—especially Feature Sketches and Interface Segregation (ISP)—and extract classes conservatively without falling for inheritance/shadowing traps.

### Section-by-Section Map

- **20.1 · Why Big Classes Hurt & The Single-Responsibility Principle (SRP):** Big classes inflict three compounding costs: cognitive confusion (50–60 methods and dozens of instance variables obscure impact), task-scheduling thrashing (multiple developers colliding on the same file in the same sprint), and testing pain (over-encapsulation causes internal logic to rot). The first line of defense is Sprout Class/Sprout Method to stop the bleeding; the real cure is applying Robert C. Martin's Single-Responsibility Principle (every class should have one purpose and one reason to change), recognizing both interface-level SRP violations and implementation-level SRP violations.
  - Big classes cause confusion, merge thrashing, and untestable internal rot.
  - Sprout Class prevents god classes from growing bigger today while setting up extraction tomorrow.
  - Fix implementation-level SRP first (delegating from the big class as a facade), then tackle interface-level SRP via Interface Segregation (ISP).
- **20.2 · Six Heuristics for Seeing Responsibilities & Feature Sketches:** Feathers provides six actionable heuristics to discover responsibilities already hiding inside a big class: (#1) Group Methods by similar names/prefixes (great on team posters), (#2) Look at Hidden (private/protected) Methods—many private helpers signal another class dying to get out, (#3) Look for Decisions That Can Change (hard-coded DB/UI/protocol choices), (#4) Look for Internal Relationships via Feature Sketches (draw variables and methods as circles with arrows pointing FROM caller TO used field/method—the reverse of Effect Sketches—to expose natural clusters like `FeeCalculator` inside `Reservation`), (#5) Look for the Primary Responsibility in one sentence (separating facade delegation from client-specific ISP interfaces on `ScheduledJob`), and (#6) When All Else Fails, Do Scratch Refactoring.
  - Feature Sketches draw arrows from method -> used variable/method (reverse of Effect Sketches), visually revealing cohesive clusters connected by narrow pinch points.
  - Interface Segregation Principle (ISP): split a huge class's public surface into client-specific interfaces (e.g., `JobController` on `ScheduledJob`) so clients stop depending on methods they never call.
  - Six heuristics turn 'where do I split this god class?' from guesswork into a repeatable team exercise.
- **20.3 · Safe Pre-Test Class Extraction & Avoiding Overambition After Extract Class:** Extracting a class without tests carries two deadly inheritance hazards: moving an overriding method silently redirects callers to the superclass method, and moving a shadowed variable silently exposes a same-named superclass field (so NEVER rely blindly on Lean on the Compiler for shadowed fields—text-search the class and subclasses!). Feathers gives a conservative 7-step protocol using a temporary `MOVING` prefix on extracted methods so name clashes never occur before moving them into the new class. Finally, After Extract Class, avoid overambitious big-bang rewrites: keep the working system healthy by nudging structure incrementally in a better direction.
  - Beware variable shadowing and method overrides when extracting classes without tests—search superclasses/subclasses explicitly.
  - Use a temporary `MOVING` prefix and pair programming when extracting from complex untested classes.
  - Do not let a scratch refactoring blueprint seduce you into an overambitious rewrite; move step by step.

### Theoretical Foundation

The contrast between Effect Sketches (Chapter 11) and Feature Sketches (Chapter 20) is pure gold: Effect Sketches trace impact forward (variable -> affected method) to choose test points, whereas Feature Sketches trace usage backward (method -> used field/method) to reveal cohesive internal sub-classes waiting to be extracted.

Separating implementation-level SRP from interface-level SRP gives teams a two-stage migration path for giant classes like `ScheduledJob`: first delegate internally to extracted collaborators (`JobPool`, `ScheduledJobView`, `ResourceAcquisition`, `JobController`) without breaking a single client; second, introduce client-specific ISP interfaces (`<<interface>> JobController`) and gradually migrate callers off the bloated facade.

### Principles & Heuristics

- **Decompose God Classes in Two Stages: Internal Delegation First, ISP Interfaces Second:** First keep the big class as a facade delegating to newly extracted cohesive classes; only later segregate its public interface with client-specific ISP interfaces as callers are tested. *(Preserves caller stability during extraction while immediately reducing internal implementation complexity and unlocking isolated unit tests.)*

### Inspected Diagrams & Visual Models

#### Figures 20.6–20.10 (p. 278) — Feature Sketch of Reservation Revealing the FeeCalculator Extraction

- **What it shows:** A five-figure visual sequence (PDF pp. 278–282): Fig 20.6 draws every field (`duration`, `dailyRate`, `date`, `customer`, `fees`) and method (`extend`, `extendForWeek`, `getPrincipalFee`, `getTotalFee`, `getAdditionalFees`, `addFee`) with usage arrows. Figs 20.7 & 20.9 circle two clean clusters connected by a single crossing arrow (`getTotalFee -> getPrincipalFee`). Fig 20.10 extracts `FeeCalculator` (+addFee, +getTotalFee, -getAdditionalFee) while `Reservation` keeps core schedule fields and passes `baseFee` in.
- **Key insight:** Drawing a 5-minute Feature Sketch reveals that flipping which cluster you extract (`FeeCalculator` instead of trying to rename `Reservation`) turns a tangled class into a clean one-way delegation.

```text
FEATURE SKETCH (Figs 20.6 & 20.9 — arrows mean 'uses'):
  +---------------------------------------+       +----------------------------+
  | Cluster A: Reservation Core           |       | Cluster B: FeeCalculator   |
  |  extend -> duration                   |       |  addFee -> fees            |
  |  extendForWeek -> date,dailyRate,cust |       |  getAdditionalFees -> fees |
  |  getPrincipalFee -> dur,rate,cust     |<------|  getTotalFee -> addFees    |
  +---------------------------------------+  1    +----------------------------+
                                          crossing!
RESULT (Fig 20.10): [Reservation] --passes baseFee--> [FeeCalculator]
```

#### Figures 20.12–20.14 (p. 285) — Breaking ScheduledJob via Internal Delegation & Interface Segregation (ISP)

- **What it shows:** Three UML diagrams (PDF pp. 285–287): Fig 20.12 shows bloated `ScheduledJob` delegating internally to `JobPool`, `ScheduledJobView`, `ResourceAcquisition`, and `JobController` (fixing implementation-level SRP). Fig 20.13 introduces client-specific `<<interface>> JobController` (`run`, `pause`, `resume`, `isRunning`) implemented by `ScheduledJob` (ISP). Fig 20.14 moves control logic out into `StandardJobController implements JobController`, whittling those methods completely off `ScheduledJob`.
- **Key insight:** Combining internal facade delegation with ISP interfaces lets you shrink a god class's public API incrementally without breaking unrelated clients.

```text
Stage 1 (Fig 20.12): [ScheduledJob (Facade)] ---> [JobPool], [ScheduledJobView], [ResourceAcquisition], [JobController]
Stage 2 (Fig 20.13): <<interface>> JobController <---implements--- [ScheduledJob]
Stage 3 (Fig 20.14): <<interface>> JobController <---implements--- [StandardJobController] ---> [ScheduledJob (slimmer!)]
```

### Worked Practical Examples

#### Extracting FeeCalculator from Reservation After Feature Sketching

- **Scenario:** `Reservation` handles both rental duration/extension rules AND fee rider accumulation/total calculation.
- **Implementation:** Keep `getPrincipalFee()` on `Reservation` (since it depends on `duration`, `dailyRate`, and `customer`), extract `fees`, `addFee()`, `getAdditionalFees()`, and `getTotalFee(baseFee)` into `FeeCalculator`, and delegate from `Reservation`.

```text
class FeeCalculator {
    private final List<FeeRider> fees = new ArrayList<>();
    void addFee(FeeRider rider) { fees.add(rider); }
    int getTotalFee(int baseFee) { return baseFee + getAdditionalFees(); }
    private int getAdditionalFees() { return fees.stream().mapToInt(FeeRider::getAmount).sum(); }
}
class Reservation {
    private final FeeCalculator calculator = new FeeCalculator();
    public void addFee(FeeRider fee) { calculator.addFee(fee); }
    public int getTotalFee() { return calculator.getTotalFee(getPrincipalFee()); }
}
```

- **Outcome:** `FeeCalculator` is immediately unit-testable in isolation without constructing `Customer` or `RentalCalendar`, and `Reservation` shrinks cleanly.

### How to Apply

1. Halt growth immediately: add new features to bloated classes via Sprout Class or Wrap Class.
2. Run Method Grouping and draw a 10-minute Feature Sketch (circles = fields/methods, arrows = uses) to spot natural clusters.
3. Circle the cluster with the fewest crossing lines and give it a crisp single-responsibility name.
4. Check superclasses/subclasses manually for shadowed fields or overridden methods before moving anything without tests.
5. Extract the class behind internal delegation first (fixing implementation SRP), then segregate client interfaces (ISP) as coverage grows.

- **Where to use:** God classes (500–5,000+ lines, 30+ methods, 15+ fields) experiencing frequent merge conflicts and slow testability.
- **When to avoid:** Do not split cohesive deep modules (as John Ousterhout warns) merely because they exceed an arbitrary line count if every method genuinely shares the same single responsibility and data.
- **Verification check:** You can describe each extracted class's responsibility in one clear sentence without 'and', and its unit tests instantiate cleanly without the parent god class.

### Engineering Trade-Offs

- **Keep the god class as a facade delegating internally vs. rewriting all callers to call extracted classes directly?** Internal delegation carries near-zero caller blast radius and immediately cleans up implementation SRP; updating all callers directly requires tests around every client and is better staged gradually via ISP interfaces.
- **Automated IDE Extract Class vs. manual `MOVING`-prefix extraction?** Use trusted IDE tooling when available (still verifying inheritance/shadowing); use the manual `MOVING`-prefix + pair review protocol whenever tooling is absent or unreliable.

### Anti-Patterns & AI-Era Traps

- Extracting classes without checking superclass field shadowing or virtual overrides, silently changing runtime dispatch.
- LLM Trap: Splitting a 1,000-line god class into 12 shallow micro-classes in a single untested PR, creating circular references and breaking subtle state invariants.

### Big-Picture Connections

- **philosophy-design** (Class Decomposition vs. Shallow-Class Proliferation): Feature Sketches balance Feathers' SRP extraction with Ousterhout's warning against shallow classes: circle cohesive clusters with minimal crossing arrows so extracted classes stay genuinely deep.

---

## Ch. 21: I'm Changing the Same Code All Over the Place

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 269–288
- **Focus:** Emergent Design via DRY
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#removing-code-duplication

> **Core idea:** Zealously removing small pockets of duplication step-by-step—making subtle differences uniform before extracting and pulling up shared behavior—causes orthogonal, Open/Closed abstractions to emerge naturally without big upfront rewrites.

### Section-by-Section Map

- **21.1 · Abbreviating & Unifying Similar Code Step-by-Step (Command Hierarchy):** Using Brian Button's classic Java networking example (`AddEmployeeCmd` and `LogonCommand` duplicating binary header, size calculation, null-terminated field serialization, and footer), Feathers demonstrates mechanical duplication removal under unit tests: introduce a common `Command` superclass, pull up shared constants (`header`, `footer`, `SIZE_LENGTH`, `CMD_BYTE_LENGTH`), extract `writeField()`, unify slightly differing variable names (`fields` list), and apply Template Method (`write()` calling `writeBody()`, `getSize()` calling `getBodySize()`, and abstract `getCommandChar()`).
  - Remove duplication incrementally in small, tested steps—no grand re-architecture required.
  - When two blocks are almost identical, first transform them to look identical (abbreviate/unify names and structures), then extract and pull up.
  - Remember the Normalized Hierarchy rule: make varying hooks (`getCommandChar()`) abstract in the superclass.
- **21.2 · Orthogonality ('Single Knobs') & The Open/Closed Principle:** The startling payoff of ruthless duplication removal is emergent design: concepts that never existed explicitly in the original code ('field', 'body', 'header', 'footer') crystallize into single-purpose methods—giving your system Orthogonality (one 'knob' per behavior: changing the field terminator from `0x00` to `0x01` touches exactly one line in `writeField()`). Naturally, the refactored design aligns with Bertrand Meyer's Open/Closed Principle: open for extension (new commands simply extend `Command` and populate `fields`) yet closed to modification.
  - Orthogonality = one single 'knob' to turn for each independent behavioral change.
  - Eliminating duplication mechanically causes clean abstractions and Open/Closed extensibility to emerge organically.

### Theoretical Foundation

Duplication is rarely 100% character-for-character copy-paste; it is usually structural similarity masked by slightly different variable names or ordering (`name`/`address`/`city` vs. `userName`/`passwd`). By iteratively making nearly identical code strictly identical—parameterizing the differences or moving fields into a uniform collection—you unlock clean extraction and pull-up refactorings without speculative upfront design.

Notice that Feathers is careful NOT to conflate accidental visual similarity with true conceptual duplication: pull up genuinely shared protocol mechanics (`writeField`, `getSize`, `write`) while keeping genuinely distinct variations parameterized.

### Principles & Heuristics

- **Make Nearly Identical Code Identical Before Extracting:** Normalize variable names, data structures, and statement ordering across duplicated blocks first, then extract the shared helper or pull up the template method under tests. *(Small, mechanical unifying steps preserve behavior continuously and reveal true domain abstractions like `fields` and `writeBody()`.)*

### Inspected Diagrams & Visual Models

#### Figure 21.5 (p. 306) — Command Hierarchy After Pulling Up Duplication (Template Method)

- **What it shows:** UML diagram (PDF p. 306) showing the final normalized `Command` superclass owning `-header`, `-footer`, `-SIZE_LENGTH`, `-CMD_BYTE_LENGTH`, `-fields: List`, abstract `#getCommandChar(): byte[]`, and shared `-writeField()`, `-writeBody()`, `-getFieldSize()`, `-getBodySize()`, `-getSize()`, `+write(OutputStream)`, with ultra-slim subclasses `AddEmployeeCmd` and `LoginCommand` only populating `fields` and returning their command byte.
- **Key insight:** Purely mechanical duplication removal distilled two copy-pasted networking classes into a textbook Open/Closed Template Method hierarchy where adding a third command takes 6 lines.

```text
                +-----------------------------------+
                |         {abstract} Command        |
                | - header, footer, fields : List   |
                | # getCommandChar() {abstract}     |
                | + write(OutputStream) [Template]  |
                | - writeField(), writeBody()       |
                | - getSize(), getBodySize()        |
                +-----------------------------------+
                                  ^
                   +--------------+--------------+
        +------------------+            +----------------+
        |  AddEmployeeCmd  |            |  LoginCommand  |
        | #getCommandChar()|            | #getCommandChar|
        +------------------+            +----------------+
```

### Worked Practical Examples

#### Eliminating Wire-Protocol Duplication into Single Orthogonal Knobs

- **Scenario:** Every command class repeats `outputStream.write(field.getBytes()); outputStream.write(0x00);` for each field and recalculates packet length manually.
- **Implementation:** Store fields in a `List<String> fields` on base `Command`, extract `writeField()` and `writeBody()`, and pull up `write()` and `getSize()`. Changing the terminator or adding a new command now touches a single place.

```text
abstract class Command {
    protected final List<String> fields = new ArrayList<>();
    protected abstract byte[] getCommandChar();
    public void write(OutputStream out) throws Exception {
        writeHeader(out); writeBody(out); writeFooter(out);
    }
    protected void writeField(OutputStream out, String f) throws Exception {
        out.write(f.getBytes()); out.write(0x00); // Single orthogonal knob!
    }
    protected void writeBody(OutputStream out) throws Exception {
        for (String f : fields) writeField(out, f);
    }
}
```

- **Outcome:** New protocol commands drop from ~50 error-prone lines to ~8 lines, and protocol framing changes require editing exactly one method.

### How to Apply

1. Ensure characterization or unit tests cover both duplicated areas before refactoring.
2. Align minor structural differences first (extract tiny helpers like `writeField()`, unify local names/collections).
3. Pull up identical constants and methods into a shared collaborator, utility, or normalized abstract base class.
4. Keep genuinely varying pieces parameterized via abstract hooks or strategy objects.
5. Re-run unit tests after every tiny extraction step.

- **Where to use:** Copy-pasted handlers, protocol serializers, CRUD controllers, or repeated business validation pipelines where every bug fix requires editing 5–10 files.
- **When to avoid:** Do not merge two code blocks that merely look syntactically similar today if they represent different domain policies destined to evolve independently (accidental duplication).
- **Verification check:** Verify that modifying one conceptual rule (e.g., field terminator byte) requires changing exactly one line across the codebase.

### Engineering Trade-Offs

- **Pull up duplication via Inheritance (Template Method) vs. Composition (shared Serializer/Formatter collaborator)?** Template Method is super fast and mechanical when classes already share a clear single taxonomy (`Command`). Composition is better when classes already inherit from different base classes or need multiple independent serialization formats.
- **Deduplicate immediately on the second occurrence vs. waiting for the Rule of Three?** For clear mechanical protocol duplication (same binary wire format), deduplicating on occurrence #2 pays off immediately. For evolving business rules whose common abstraction is still unclear, waiting for #3 avoids premature wrong abstractions.

### Anti-Patterns & AI-Era Traps

- Deduplicating unrelated domain rules into one bloated 'GodHelper' with 6 boolean flags just because their code looked visually similar.
- LLM Trap: Copy-pasting an existing 60-line command/handler class to add a new feature instead of pulling up the shared template method, multiplying the maintenance knobs.

### Big-Picture Connections

- **pragmatic-programmer** (DRY (Don't Repeat Yourself) & Orthogonality): Chapter 21 is a worked refactoring proof of Thomas & Hunt's DRY and Orthogonality principles—showing how mechanical deduplication produces single-purpose knobs.

---

## Ch. 22: I Need to Change a Monster Method and I Can't Write Tests for It

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 289–308
- **Focus:** Taming Monster Methods
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#monster-methods

> **Core idea:** Classify monster methods as Bulleted (sequential chunks) or Snarled (vertigo-inducing deep nesting), and dismantle them incrementally without breaking logic using automated extraction—or manually via Sensing Variables, Extract What You Know (low coupling count), Gleaning Dependencies, Break Out Method Object, and alternating Skeletonize vs. Find Sequences.

### Section-by-Section Map

- **22.1 · Varieties of Monsters: Bulleted vs. Snarled Methods:** Monster methods (hundreds or thousands of lines) generally blend two structural shapes: (1) Bulleted Methods—flat sequences of distinct chunks with modest indentation that look like a bulleted list (deceptively tricky only because temporary variables span across chunks), and (2) Snarled Methods—dominated by massive deeply nested conditionals and loops where trying to line up matching braces induces literal visual vertigo. With trustworthy automated Extract Method tooling, focus first on separating logic from untestable dependencies (e.g., extracting pure `CommoditySelectionPanel` logic away from Swing/UI widgets) before worrying about pretty names.
  - Bulleted methods = sequential sections with shared locals; lean toward Finding Sequences.
  - Snarled methods = deep vertigo-inducing nesting; lean toward Skeletonizing Methods.
  - With safe automated Extract Method, peel off logic away from UI/DB dependencies coarsely first, then refine under tests.
- **22.2 · The Manual Refactoring Challenge: Four Survival Techniques:** Without automated Extract Method tooling, manual extraction risks three silent bugs: forgetting to pass a variable (or accidentally shadowing an instance field), overriding a superclass method name, or messing up parameter/return types. Feathers provides four manual tactics: (1) Introduce Sensing Variable—temporarily add a field (e.g., `boolean nodeAdded`) to verify specific branches execute during refactoring, then delete it once done; (2) Extract What You Know—start with tiny 2–5 line chunks having the lowest Coupling Count (fewest variables entering/leaving the block); (3) Gleaning Dependencies—preserve/cover secondary core logic by extracting it while leaving ugly tangle around it; and (4) Break Out Method Object—move the entire monster method into its own class so local variables become inspectable instance fields for permanent tests.
  - Coupling Count = number of local variables entering + leaving a candidate block; extract blocks with coupling count 0 or 1 first!
  - Introduce Sensing Variable is temporary scaffolding deleted after extraction; Break Out Method Object yields permanent testable state.
  - Always check superclass method names before naming any manually extracted method.
- **22.3 · Extraction Strategy: Skeletonize vs. Find Sequences, Small Pieces & Redoing:** When extracting conditionals, you face a strategic choice: Skeletonize Methods (extract condition and body separately: `if (orderNeedsRecalculation(order)) recalculateOrder(...)`—exposing the control skeleton for later restructuring) vs. Find Sequences (extract condition AND body together into `recalculateOrder(...)`—exposing a clean linear narrative). Follow three golden rules: (1) Extract to the Current Class First (even with awkward names like `recalculateOrder` before moving to `Order`), (2) Extract Small Pieces first so hidden structure gradually emerges, and (3) Be Prepared to Redo Extractions—early extractions buy insight that reveals better cuts later.
  - Skeletonize reveals branching structure (best for Snarled methods); Find Sequences reveals pipeline stages (best for Bulleted methods).
  - Extract to the current class first—even with awkward names—to keep undo trivial before moving methods across classes.
  - Start with tiny safe pieces and never hesitate to inline and re-extract once clarity dawns.

### Theoretical Foundation

Trying to carve a 1,000-line monster method into five 'ideal' 200-line methods in one leap almost always introduces subtle bugs because hidden variable mutations and edge-case early returns hide inside deep nesting. Extracting tiny 3–10 line blocks with Coupling Count 0 or 1 gradually lowers cognitive clutter until the overarching skeleton or sequence becomes unmistakable.

Counting coupling (inputs + outputs) on printed listings or in an IDE turns intimidation into arithmetic: every 0-coupling or 1-coupling pocket you pull out reduces nesting depth and creates an immediate unit-testable seam.

### Principles & Heuristics

- **Extract Small, Lowest-Coupling Chunks to the Current Class First:** Attack monster methods by extracting tiny blocks with Coupling Count 0–1 into the current class first, accepting temporary names until the full control structure clears. *(Low-coupling micro-extractions minimize manual parameter/return errors and make reversing bad cuts trivial.)*

### Inspected Diagrams & Visual Models

#### Figures 22.1, 22.2 & 22.3 (p. 314) — Visual Silhouettes of Monster Methods: Bulleted vs. Simple Snarled vs. Very Snarled

- **What it shows:** Three side-by-side code-silhouette figures of `Reservation` methods (PDF pp. 314–316): Fig 22.1 shows a Bulleted method (`extend()`) stacked as clean vertical blocks (`switch`, `if`, DB lookup, `if/else`) with low indentation; Fig 22.2 shows a Simple Snarled method (`Reservation` constructor) wrapped in one giant `if` + `switch`; Fig 22.3 shows a Very Snarled method plunging 8 indentation levels deep (`while -> switch -> if -> if -> while -> if -> for -> if -> if -> if`) causing immediate visual vertigo.
- **Key insight:** Squinting at a method's indentation silhouette tells you your opening move in 2 seconds: Find Sequences for Bulleted silhouettes, Skeletonize + low-coupling inner extractions for Very Snarled silhouettes.

```text
Fig 22.1 BULLETED:          Fig 22.2 SIMPLE SNARL:      Fig 22.3 VERY SNARLED:
  [block 1: switch]           if (...) {                  while (...) {
  [block 2: waitlist]           switch (...) {              switch (...) {
  [block 3: lookup]               case A: ...                 if (...) {
  [block 4: extend]               case B: ...                   while (...) {
                                }                                 for (...) {
                              }                                     if (...) { // 8 levels deep!
-> Strategy: Find Sequences   -> Hybrid                   -> Strategy: Skeletonize + inner micro-extracts
```

### Worked Practical Examples

#### Temporary Sensing Variable vs. Skeletonize Extraction on a Snarled Method

- **Scenario:** Without automated Extract Method tooling, you must refactor a tangled `DOMBuilder.processNode()` method that appends nodes deep inside nested loops.
- **Implementation:** Temporarily add `boolean nodeAdded = false;` as a Sensing Variable on `DOMBuilder`, write a fast test proving the branch sets `nodeAdded = true`, manually extract the inner block safely, re-run tests, and then delete `nodeAdded` once the extracted method has direct tests.

```text
class DOMBuilder {
    boolean nodeAdded = false; // TEMPORARY Sensing Variable — delete after extraction!
    void processNode(XDOMNSnippet root, List childNodes) {
        if (root != null) {
            if (childNodes != null) { root.addNode(new XDOMNSnippet(childNodes)); nodeAdded = true; }
            root.addChild(XDOMNSnippet.NullSnippet);
        }
        // ... now verify branch execution in test, extract helper safely, then REMOVE nodeAdded!
    }
}
```

- **Outcome:** Branch execution is verified empirically during manual extraction, and zero scaffolding remains once the clean extracted helper is covered directly.

### How to Apply

1. Classify the monster's silhouette: Bulleted (flat chunks) vs. Snarled (deep nesting).
2. If trusted automated Extract Method exists, extract logic away from untestable UI/DB dependencies immediately.
3. If extracting manually without tests, count variable coupling on tiny inner blocks (aim for Coupling Count 0–1) or Introduce Sensing Variable / Break Out Method Object.
4. Choose Skeletonize (separate condition & body) for tangled control flow or Find Sequences (combined condition+body) for linear pipelines.
5. Extract to the current class first in tiny pieces, and re-inline/re-extract once the bigger design emerges.

- **Where to use:** 300–2,000+ line procedural methods, giant `switch`/nested-`if` state machines, and UI event handlers that cannot be unit-tested whole.
- **When to avoid:** When you only need a 5-line independent addition on a tight deadline—use Sprout Method instead of refactoring the entire monster today.
- **Verification check:** Every temporary Sensing Variable has been deleted before commit, maximum nesting depth has decreased, and each extracted helper has focused unit tests.

### Engineering Trade-Offs

- **Introduce Sensing Variable vs. Break Out Method Object?** Sensing Variables are tiny and fast for proving one or two tricky branches during manual extraction, but are temporary and must be removed. Break Out Method Object is more structural work upfront yet turns dozens of local variables into permanent, testable instance state.
- **Skeletonize Methods vs. Find Sequences?** Skeletonizing exposes conditional trees so you can simplify redundant predicates; Finding Sequences hides guard conditions inside step methods to reveal a clean high-level workflow. Alternate freely as you learn.

### Monster Method Disassembly Toolkit

| Technique | Target Situation | Automated Tool Needed? | Permanence |
| --- | --- | --- | --- |
| Introduce Sensing Variable | Verify branch execution during risky manual extraction | No | Temporary — delete right after tests cover extracted code |
| Extract What You Know (Low Coupling) | Carve tiny 0–1 coupling pockets out of deep nesting | Helpful, safe manually too | Permanent (can be re-sliced later) |
| Break Out Method Object | Monster with 15+ local variables shared across chunks | No (compiler-assisted) | Permanent new class with testable fields |
| Skeletonize vs. Find Sequences | Clarifying snarled conditionals vs. bulleted steps | Preferred (safe Extract Method) | Iterative — redo extractions as insight improves |

### Anti-Patterns & AI-Era Traps

- Leaving temporary Sensing Variables in production classes permanently, confusing future readers with dead state.
- LLM Trap: Asking an AI agent to 'refactor this 800-line monster method cleanly' without tests—the agent rewrites the entire control flow in one shot and silently alters loop/early-return semantics.

### Big-Picture Connections

- **philosophy-design** (Method Decomposition & Cognitive Load): Monster methods destroy readability via extreme cognitive load; Feathers' coupling-count and skeletonize heuristics give a safe path toward Ousterhout's clean, cohesive methods.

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

## Ch. 24: We Feel Overwhelmed. It Isn't Going to Get Any Better

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 319–322
- **Focus:** Morale & Small Wins
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#overwhelmed-morale-improvement

> **Core idea:** Greenfield rewrites rarely outrun a living legacy system; sustain engineering morale in massive legacy codebases by connecting with craft, enjoying teammates, and scoring decisive small wins—starting by getting the single ugliest class under test as a team to prove you are in control.

### Section-by-Section Map

- **24.1 · The Greenfield Rewrite Myth ('The Grass Isn't Greener'):** Frustrated organizations routinely pull their 'best' engineers onto a greenfield team to build a brand-new replacement system. Meanwhile, the living legacy system continues receiving urgent production features and fixes that clients cannot wait for—forcing the greenfield team into endless double-duty chasing a moving target while working nights and weekends. Eventually everyone realizes the legacy system is the organization's vital revenue engine that must be tended and evolved.
  - Big-bang greenfield rewrites fight a losing race against ongoing business changes in the live legacy system.
  - Tending and modernizing a revenue-generating legacy system is high-leverage, mission-critical engineering.
- **24.2 · Rekindling Morale: Craft, Fun & Conquering the Ugliest Class:** Even caring teams lose heart staring at millions of lines of code thinking 'ten years of work would only improve 10%.' Feathers offers four practical antidotes: (1) invest in supportive teammates and enjoyable collaboration, (2) connect with the wider software craft community, (3) practice TDD on small side projects outside work so you feel in your gut how effortless fast-feedback coding feels, and (4) the ultimate morale catalyst—pick the SINGLE ugliest, most feared cluster of classes in the project and get it under test together as a team. Proving you can tame the worst monster creates oases of good code and transforms helplessness into agency.
  - Attitude and perceived agency matter more than total repository line count.
  - You do not need to fix 100% of a million-line repo—only the active hotspots you touch regularly.
  - Taming the single ugliest class as a team breaks learned helplessness permanently.

### Theoretical Foundation

Legacy codebases degrade psychology before they degrade velocity: learned helplessness convinces engineers that cleaning one corner is pointless when 90% remains messy. Yet software change follows a steep power law—most active work happens in a small fraction of files. Growing tested 'oases' precisely inside active change areas quickly shifts the team's daily lived experience from slogging through slime to working in clean, responsive code.

Recognizing the greenfield rewrite trap protects both the team and the business: because the live legacy system never freezes while a rewrite team builds a replacement, incremental modernization inside the revenue-generating codebase consistently outperforms big-bang rewrites in speed, risk, and team agency.

### Principles & Heuristics

- **Conquer One Feared Monster Together to Restore Agency:** When team morale drops due to legacy debt, schedule a focused collaborative session to get the single most dreaded active class under fast unit tests. *(Defeating the worst villain proves every other class is conquerable and converts cynicism into momentum.)*

### Worked Practical Examples

#### Team 'Boss Fight' Mobility Workshop on the Most Feared Legacy Class

- **Scenario:** A 6-person team dreads every sprint touching `BillingCoordinator.java` (1,800 lines, zero tests) and starts lobbying management for a 2-year rewrite.
- **Implementation:** Run a 3-hour mob/pair session applying Ch. 9–13: instantiate `BillingCoordinator` with two extracted interfaces, add 6 characterization tests covering its hottest pricing path, and sprout one extracted helper class—celebrating the first green millisecond test suite in that directory.

```text
3-Hour Team Boss-Fight Playbook:
  00:00–00:30 : Feature Sketch + pick 1 active hotspot inside BillingCoordinator
  00:30–01:30 : Break 2 constructor dependencies via Extract Interface (pairing!)
  01:30–02:30 : Write 6 fast characterization tests (<5ms total)
  02:30–03:00 : Extract first cohesive collaborator + celebrate green oasis!
```

- **Outcome:** The myth of 'untestable code' evaporates; over the next 3 sprints the team organically expands the oasis across adjacent billing classes without halting feature delivery.

### How to Apply

1. Reject big-bang rewrite fantasies; align leadership around incremental modernization of active hotspots.
2. Identify the single ugliest, most frequently touched class hurting team morale.
3. Mob or pair as a team for half a day to break its blocking dependencies and write its first fast characterization tests.
4. Track and celebrate newly created 'tested oases' in sprint demos alongside business features.

- **Where to use:** Burned-out maintenance teams facing chronic legacy friction or debating a risky full-system rewrite.
- **When to avoid:** Do not pick an obsolete, dead legacy class nobody ever touches as your morale target—pick a painful ACTIVE hotspot so the win pays off immediately.
- **Verification check:** The team's most feared active class now has a passing <50ms unit-test file running in CI, and developers actively choose to work in it rather than avoiding it.

### Engineering Trade-Offs

- **Big-bang greenfield rewrite vs. incremental oasis-building in the live legacy codebase?** Big-bang rewrites promise a clean slate but face severe double-duty feature drift, delayed ROI, and hidden edge-case loss. Incremental evolution delivers value every sprint while steadily transforming the highest-churn areas.
- **Start refactoring with the easiest clean class vs. tackling one dreaded monster class as a team?** Easy classes build basic tool familiarity on day 1, but conquering one genuinely feared monster together delivers the psychological breakthrough that lifts team morale permanently.

### Anti-Patterns & AI-Era Traps

- Splitting engineering into an 'elite greenfield rewrite team' and a 'second-class legacy maintenance team', breeding resentment and duplicated effort.
- LLM Trap: Prompting an AI to 'rewrite this legacy service from scratch in a new language' before characterizing decades of undocumented production business rules.

### Big-Picture Connections

- **arch-hard-parts** (Incremental Modernization vs. Big-Bang Rewrites): Feathers' warning against big-bang rewrites aligns directly with Ford & Richards' incremental decomposition strategies (Strangler Fig and evolutionary migration).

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

---
