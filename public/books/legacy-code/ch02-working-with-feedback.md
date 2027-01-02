# WELC Chapter 2: Working with Feedback

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 9–20 (PDF 32–43)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch02-working-with-feedback
- **Verification:** 10/10 (2027-01-01) · Ledger 8/17 extracted

> **Plain-language summary:** Care alone never guarantees safe software change—just as no one wants a surgeon operating carefully with a butter knife. Replacing 'Edit and Pray' with 'Cover and Modify' clamps fast unit tests (<0.1s each, free of DB/network/filesystem/environment setup) around change points like a software vise, giving one-minute error localization instead of overnight QA ambiguity. Overcoming the Legacy Code Dilemma (needing tests to change code safely, yet having to change code to get tests in place) requires conservative pre-test dependency-breaking incisions—accepting temporary surgical scars—guided by the 5-step Legacy Code Change Algorithm so tested islands grow into continents.

## §2.1 · Edit and Pray vs. Cover and Modify, Software Vise, and One-Minute vs. Overnight Feedback Loops (pp. 9–11)

> **Plain idea:** Most teams practice 'Edit and Pray'—carefully editing code, running the app, and poking around hoping nothing broke. 'Cover and Modify' drapes fast unit tests over the change area like a protective cloak and software vise, detecting unintended changes in one minute instead of triggering ambiguous overnight QA failures.

Feathers contrasts two primary modes of changing systems (p. 9): Edit and Pray (the unfortunate industry standard) and Cover and Modify. Under Edit and Pray, developers carefully plan changes, study the code, edit it, run the system to see if the change activated, and poke around hoping nothing else broke—expending extra 'care' on invasive edits. Feathers demolishes the illusion that care equals safety with a memorable analogy: nobody would choose a surgeon operating with a butter knife just because he worked with care. Effective software change, like effective surgery, demands the right tools and techniques.

Under Cover and Modify, developers wrap code in a safety net of tests—not a net beneath a desk to catch a falling programmer, but 'a cloak that we put over code we are working on to make sure that bad changes don't leak out and infect the rest of our software' (p. 9). Care still matters, but rapid feedback lets us apply care far more effectively.

Feathers distinguishes two fundamentally different purposes of testing (p. 10): traditional post-development QA practices 'testing to attempt to show correctness' (a slow feedback loop spanning weeks or months between programmers and a separate test group), whereas Cover and Modify uses 'testing to detect change' (fine-grained regression testing). In the 'Software Vise' sidebar (p. 10, citing The American Heritage Dictionary of the English Language, Fourth Edition: 'vise (n.). A clamping device, usually consisting of two jaws closed or opened by a screw or lever, used in carpentry or metalworking to hold a piece in position'), Feathers explains that change-detecting tests clamp existing behavior rigidly in place so we change only one piece of behavior at a time.

Feathers illustrates why regression testing must move down from the application interface to fine-grained unit tests using two contrasting scenarios (pp. 10–11). In Scenario 1 (Overnight QA), you edit a complex function, schedule an overnight regression run early before midweek slots fill up, and make 5 more edits while teammates also edit the system. The next morning, Daiva in testing calls to report that tests AE1021 and AE1029 failed overnight—and nobody knows which of your 6 edits or whose teammate's commit broke them. In Scenario 2 (Localized Unit Tests), a complicated function already has ~20 unit tests. You run them (all green), read them to understand actual behavior, refactor incrementally (extracting methods and moving conditionals), and run the 20 tests after each tiny step. When you accidentally invert a conditional, a test fails and you recover in about a minute—shipping clearer code plus tests for the new behavior.

### Principle: Clamp Change Points in a Fast Software Vise Before Editing
- **Rule:** Use localized, sub-second change-detecting tests around the exact code you are editing rather than relying on manual poking or delayed overnight QA regression suites.
- **Rationale:** Minute-scale feedback localizes a mistake to the last tiny edit immediately; overnight batch feedback conflates dozens of edits from multiple developers into hours of blind debugging.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Names the two change modes 'Edit and Pray' vs. 'Cover and Modify' and introduces the surgeon-with-a-butter-knife analogy and protective-cloak metaphor (p. 9).
- Contrasts 'testing to attempt to show correctness' against 'testing to detect change' and defines the 'Software Vise' sidebar quoting American Heritage Dictionary 4th Edition (p. 10).
- Compares the overnight QA scenario (Daiva calling about failed tests AE1021 and AE1029) against a 20-unit-test local loop catching an inverted conditional in ~1 minute (pp. 10–11).

**What we infer:**
- Modern CI pipelines that take 45–90 minutes suffer the exact same localization pathology as Feathers' overnight QA run: developers stack multiple commits before seeing red, breaking single-step attribution.

*The comparison workflow below summarizes Feathers' two p. 10–11 scenarios into a concrete diagnostic timeline.*

### Worked Example (Created): Overnight QA (AE1021 / AE1029) vs. 20-Test Local Software Vise (Book Scenarios, pp. 10–11)
- **Scenario:** You need to refactor and modify a long, complicated function in a shared codebase where teammates are concurrently making edits.
- **Implementation:** Instead of making 6 edits and scheduling an overnight application-level regression run (where Daiva reports AE1021/AE1029 failures the next morning with unknown root cause), run a local ~20-test unit suite before every tiny extract-method or conditional move.

```text
PATH A (Edit & Pray + Overnight QA):  6 edits + teammate edits -> overnight run -> AE1021/AE1029 fail -> hours of blame/debug
PATH B (Cover & Modify + Unit Vise):  20 unit tests green -> invert condition by mistake -> 1 test fails -> undo & fix in ~1 min
```

- **Outcome:** Compresses error recovery from half a day of cross-team debugging to ~60 seconds and leaves the code cleaner for the next developer.

### How to Apply
1. Before editing legacy logic, ask whether you have a fast local test vise covering the exact behavior you must keep fixed.
2. Run the localized tests after every small structural edit (extracting a method, moving a conditional).
3. When a test fails after a tiny edit, immediately inspect or revert that last edit instead of launching a long debugger session.
- **Where to use:** Every bug fix, refactoring, or feature change in complex legacy functions.
- **When NOT to use:** Do not treat slow application-level or overnight QA suites as a substitute for a fast local unit-test vise during refactoring.
- **Verification:** Every structural step is verified in seconds by local automated tests rather than manual UI poking or next-day QA reports.

### Trade-Offs & Common Mistakes
- **Application-level regression tests vs. fine-grained unit tests for refactoring feedback?** Application-level regression tests verify end-to-end flows but run slowly and blur failure origin across many classes; fine-grained unit tests pinpoint mistakes within seconds after each small edit.
- [Anti-pattern] Equating 'working with extra care' (Edit and Pray) with safe engineering in untested code.
- [Anti-pattern] Stacking multiple risky edits before running a slow overnight or CI regression suite.

### Links
- [extends] **legacy-code/characterization-tests**: Chapter 13 details how to write characterization tests that act specifically as the 'testing to detect change' software vise introduced here.
- [extends] **ai-engineering/evaluate-ai-systems**: Parallels AIE's Evaluation-Driven Development: fast component-level automated evals replace slow manual 'vibe checks' during prompt and pipeline edits.

- **Search terms:** edit and pray cover and modify surgeon butter knife safety net cloak testing to show correctness testing to detect change software vise Daiva AE1021 AE1029 feedback loop

---

## §2.2 · What Is Unit Testing? The 3 Problems with Large Tests, the 0.1s Speed Threshold, the 4 Disqualifying Rules, and Higher-Level Testing (pp. 12–14)

> **Plain idea:** Good unit tests have exactly two qualities: they run fast and they help localize problems. A unit test that takes 1/10th of a second is ALREADY slow (30,000 tests would take nearly an hour), and any test that talks to a database, crosses a network, touches the file system, or requires special environment/config setup is NOT a unit test—even if written inside xUnit.

Unit testing targets the most atomic behavioral units of a system—functions in procedural code and classes in object-oriented code—tested in isolation (p. 12). In the 'Test Harnesses' sidebar (p. 12), Feathers defines 'test harness' generically as the testing code written to exercise a piece of software plus whatever code is needed to run it (such as xUnit and FIT, covered in Chapter 5).

Real classes rarely live in total isolation (except trivial data/stack/queue classes), yet testing in isolation matters because large integration/system tests suffer from three structural problems (pp. 12–13): (1) Error localization—the farther a test sits from what it exercises, the harder it is to trace where along the input-to-output path a failure occurred; (2) Execution time—larger tests run slower, frustrating developers until they stop running them; (3) Coverage—it is hard to connect a specific piece of new code to high-level input values that exercise it, even with coverage tools.

Feathers highlights an interaction trap in a callout box (p. 13): you COULD achieve error localization with larger tests if you ran them after every tiny change, but because large tests are slow, developers stop running them frequently enough to localize errors. Therefore, good unit tests are defined by two pragmatic qualities (p. 13): (1) They run fast. (2) They help us localize problems.

To make 'fast' concrete, Feathers delivers a famous quantitative callout (p. 13): 'A unit test that takes 1/10th of a second to run is a slow unit test.' He proves it with explicit math (pp. 13–14): in a project with 3,000 classes and ~10 tests per class (30,000 tests), 0.1s per test equals ~3,000 seconds—nearly an hour! Even half that size (1,500 classes = 15,000 tests) takes half an hour. By contrast, at 1/100th of a second (10ms) apiece, 30,000 tests take 5 minutes (5–10 minutes), letting you run a local subset continuously and the whole suite every couple of hours—moving toward 'code that can bite back' instantaneously when changed improperly.

In the canonical four-rule callout box (p. 14), Feathers draws a hard operational boundary: 'Unit tests run fast. If they don't run fast, they aren't unit tests. Other kinds of tests often masquerade as unit tests. A test is not a unit test if: 1. It talks to a database. 2. It communicates across a network. 3. It touches the file system. 4. You have to do special things to your environment (such as editing configuration files) to run it.' Crucially, Feathers adds that tests doing those things are NOT bad—they are often valuable and written in the same xUnit harness—but they MUST be separated from true unit tests so you preserve a fast suite you can run on every change.

In 'Higher-Level Testing' (p. 14), Feathers confirms that higher-level scenario/interaction tests have an important complementary role: they pin down behavior across a cluster of classes at once, often making it easier to subsequently write unit tests for individual classes.

### Principle: Enforce Strict Unit-Test Purity: Sub-10ms Speed and Zero External I/O
- **Rule:** Segregate any test touching a database, network, file system, or custom environment config out of the fast unit-test suite so developers can run unit tests continuously without friction.
- **Rationale:** Once tests slow to 100ms+ each, suite runtime explodes at project scale and developers stop running tests after each edit—destroying error localization.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Defines atomic units (functions in procedural, classes in OO) and 'test harness' sidebar (xUnit & FIT) (p. 12).
- Lists the 3 problems with large tests: Error localization, Execution time, and Coverage (pp. 12–13).
- States the 2 qualities of good unit tests (run fast; help localize problems) and the 1/10th-second threshold with explicit 3,000 classes × 10 tests = 30,000 tests (~1 hour at 0.1s vs. 5–10 min at 0.01s) math (pp. 13–14).
- Gives the 4 disqualifying rules for unit tests (DB, network, file system, special environment/config edits) while noting those tests are still valuable if kept separate (p. 14).
- Notes under Higher-Level Testing that scenario/interaction tests can pin down a cluster of classes first to make unit testing individual classes easier (p. 14).

**What we infer:**
- Modern build tooling (Maven Surefire vs. Failsafe, pytest `-m unit` vs. `-m integration`, Jest projects) directly implements Feathers' rule of separating true in-memory unit tests from DB/network/filesystem integration tests written in the same xUnit framework.

*The suite-splitting table below is an original created example applying Feathers' 4 rules (p. 14) and 0.1s math (pp. 13–14) to a CI/local developer setup.*

### Worked Example (Created): Splitting Masquerading Integration Tests Out of the Fast Unit Suite
- **Scenario:** A Java service has 4,200 JUnit tests taking 18 minutes because 350 tests spin up H2/Postgres connections, read fixture files from disk, or require `TEST_ENV=staging`.
- **Implementation:** Audit every test against Feathers' 4 disqualifiers (DB, network, filesystem, env config), move the 350 I/O tests into `integrationTest` (still using JUnit!), and keep the 3,850 pure in-memory unit tests in `unitTest` running in <4 seconds on every save.

```text
Audit against Feathers' 4 Rules (p. 14):
  [x] Talks to DB?          -> move to integrationTest
  [x] Crosses network?      -> move to integrationTest
  [x] Touches filesystem?   -> move to integrationTest
  [x] Edits env/config?     -> move to integrationTest
Result: 3,850 true unit tests run in 3.6s (~0.9ms/test) -> developers run after every edit.
```

- **Outcome:** Restores sub-5-second local edit feedback while keeping all 350 integration tests running cleanly in a separate CI stage.

### How to Apply
1. Measure per-test latency; flag any supposed unit test exceeding ~10ms (and certainly any >=100ms).
2. Check every test against Feathers' 4 disqualifying rules: database, network, file system, and special environment/config edits.
3. Keep valuable DB/network/file tests in a separate integration/higher-level suite while keeping the pure unit suite instant and dependency-free.
- **Where to use:** Designing test suites in legacy repositories or diagnosing why developers stopped running unit tests locally.
- **When NOT to use:** Never delete valuable integration/higher-level tests just because they violate the 4 rules—reclassify and separate them instead.
- **Verification:** The unit-test target runs completely offline with zero DB/filesystem/config setup and finishes in seconds.

### Trade-Offs & Common Mistakes
- **Unit tests vs. higher-level scenario tests when starting on an untested legacy cluster?** Higher-level tests can pin down multi-class behavior quickly when individual classes are still tangled, but they run slower and localize poorly; use them as temporary outer scaffolding to safely break dependencies and build fast unit tests.
- [Anti-pattern] Calling a 200ms database-backed JUnit test a 'unit test' simply because it was written with the JUnit framework.
- [Anti-pattern] Mixing slow filesystem/network tests into the developer's fast inner-loop unit-test target.

### Links
- [extends] **legacy-code/tools**: Chapter 5 details the xUnit (JUnit, CppUnitLite, NUnit) and FIT/Fitnesse test harnesses referenced in the p. 12 Test Harnesses sidebar.
- [extends] **pragmatic-programmer/pragmatic-projects**: Reinforces ruthless automated testing with Feathers' concrete 0.1s latency math and 4 I/O isolation rules.

- **Search terms:** unit testing test harnesses xUnit FIT error localization execution time coverage 1/10th second slow unit test 3000 classes 30000 tests 4 rules database network file system environment configuration higher-level testing

---

## §2.3 · Test Coverings, the Legacy Code Dilemma, Breaking Dependencies Conservatively, and Temporary Surgical Scars (pp. 14–18)

> **Plain idea:** Trying to cover `InvoiceUpdateResponder` and `Invoice` before editing exposes the Legacy Code Dilemma: we want tests before changing code, yet we must change code conservatively to break hard dependencies (`DBConnection`, `InvoiceUpdateServlet`) just to put tests in place. During that first incision, suspend aesthetic perfectionism—accept temporary surgical scars and heal them once tests are green.

To show how Cover and Modify starts in practice, Feathers walks through a concrete Java web/invoice cluster (Figure 2.1, p. 15). We want to modify two change points: `InvoiceUpdateResponder.getResponseText() : String` and `Invoice.getValue() : int`. While `Invoice` has a zero-argument constructor (`Invoice()`) and is easy to instantiate in a test harness, `InvoiceUpdateResponder`'s constructor demands two hard dependencies: (1) a live `DBConnection` (setting up a real database is heavy and slow, and we don't care about the DB right now), and (2) an `InvoiceUpdateServlet` (difficult to instantiate and initialize into the right HTTP state—similar to logic trapped inside desktop GUI classes without a programmatic interface).

Feathers states two foundational callouts on p. 16: First, 'Dependency is one of the most critical problems in software development. Much legacy code work involves breaking dependencies so that change can be easier.' Second, 'The Legacy Code Dilemma: When we change code, we should have tests in place. To put tests in place, we often have to change code.'

To escape the dilemma in the invoice cluster (pp. 16–17, Figure 2.2), Feathers applies two conservative pre-test dependency-breaking refactorings from Chapter 25: (1) Primitivize Parameter (p. 385)—instead of making `InvoiceUpdateResponder` reach back into `InvoiceUpdateServlet`, pass just the `List invoiceIDs` it actually needs, severing the back-reference from responder to servlet (note: Figure 2.2 on p. 17 shows the back-arrow to `InvoiceUpdateServlet` removed while `List invoiceIDs` is added to the constructor signature); and (2) Extract Interface (p. 362)—introduce `«interface» IDBConnection` (`+ getInvoices(Criteria) : List`), have `DBConnection` implement `IDBConnection`, and change `InvoiceUpdateResponder` to depend on `IDBConnection` so tests can pass a fake connection.

Feathers explicitly addresses the aesthetic tension of pre-test edits (pp. 17–18): conservative dependency-breaking edits sometimes introduce extra parameters or awkward class splits that temporarily make the code look slightly worse. In a pivotal callout (p. 18), he advises: 'When you break dependencies in legacy code, you often have to suspend your sense of aesthetics a bit. Some dependencies break cleanly; others end up looking less than ideal from a design point of view. They are like the incision points in surgery: There might be a scar left in your code after your work, but everything beneath it can get better. If later you can cover code around the point where you broke the dependencies, you can heal that scar, too.'

### Principle: Break Blocking Dependencies Conservatively and Heal Surgical Scars Under Green Tests
- **Rule:** When blocked by the Legacy Code Dilemma, apply the smallest, most conservative dependency-breaking edits (like Extract Interface or Primitivize Parameter) to get tests running—deferring aesthetic cleanup until tests cover the incision point.
- **Rationale:** Attempting ideal design cleanup before tests exist risks silent regressions; accepting a tiny temporary surgical scar buys fast automated feedback that makes deeper refactoring safe.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks through Figure 2.1 (InvoiceUpdateServlet, DBConnection, InvoiceUpdateResponder, Invoice) with change points getResponseText() and getValue() (pp. 15–16).
- Defines the Dependency callout and The Legacy Code Dilemma callout verbatim on p. 16.
- Demonstrates breaking both dependencies in Figure 2.2 using Primitivize Parameter (385) (`List invoiceIDs`) and Extract Interface (362) (`IDBConnection`) (pp. 16–17).
- Introduces the surgical incision / scar metaphor for suspending aesthetics during conservative pre-test edits (p. 18).

**What we infer:**
- Notice a subtle editorial artifact visible in PDF Figure 2.2 (p. 17): the UML constructor box still prints `InvoiceUpdateServlet` alongside `List invoiceIDs` even though the upward association arrow to `InvoiceUpdateServlet` was removed and the prose on p. 16 states passing `List invoiceIDs` instead of the servlet. Knowing both the prose intent and the printed diagram prevents confusion.

*The two-step transformation below reproduces Feathers' exact InvoiceUpdateResponder refactoring from pp. 15–17 (Figures 2.1 -> 2.2).*

### Worked Example (Created): Covering InvoiceUpdateResponder via Extract Interface & Primitivize Parameter (Book Example, pp. 15–17)
- **Scenario:** We must change InvoiceUpdateResponder.getResponseText() and Invoice.getValue(), but InvoiceUpdateResponder requires live DBConnection and InvoiceUpdateServlet instances in its constructor.
- **Implementation:** Apply Extract Interface (362) to create IDBConnection (+ getInvoices(Criteria) : List) implemented by DBConnection, and apply Primitivize Parameter (385) to pass List invoiceIDs instead of pulling them from InvoiceUpdateServlet. Now tests instantiate InvoiceUpdateResponder with a FakeDBConnection and an in-memory list of IDs.

```text
// BEFORE (Fig 2.1): blocked by live DB + Servlet container
new InvoiceUpdateResponder(DBConnection db, InvoiceUpdateServlet servlet)

// AFTER (Fig 2.2): Extract Interface (362) + Primitivize Parameter (385)
public interface IDBConnection { List getInvoices(Criteria criteria); }
public class DBConnection implements IDBConnection { ... }
new InvoiceUpdateResponder(IDBConnection db, List invoiceIDs) // testable in <1ms with FakeDBConnection!
```

- **Outcome:** Breaks both blocking dependencies conservatively without needing a database or servlet container, unlocking fast unit tests on getResponseText().

### How to Apply
1. Try instantiating the class containing your change point directly in a unit test harness.
2. List each constructor or collaborator dependency that requires DB, network, GUI, servlet container, or complex state.
3. Apply the most conservative Chapter 25 dependency-breaking technique (e.g., Extract Interface, Primitivize Parameter) to decouple each blocker.
4. Write fast tests covering existing behavior, make your functional change, and only later heal any temporary surgical scars.
- **Where to use:** Whenever a legacy class cannot be instantiated in a unit test due to concrete infrastructure or container dependencies.
- **When NOT to use:** Do not embark on sweeping 'clean architecture' rewrites while the code is still uncovered by tests.
- **Verification:** The target class instantiates cleanly in a sub-10ms in-memory unit test using a fake interface or primitive parameter.

### Trade-Offs & Common Mistakes
- **Conservative dependency-breaking incision (temporary scar) vs. aggressive immediate redesign without tests?** Aggressive untested redesign looks prettier initially if you get lucky, but carries high hidden regression risk; conservative incisions leave minor temporary scars that are easily healed once fast unit tests turn green.
- [Anti-pattern] Rejecting a safe pre-test dependency break in code review solely because it adds a temporary test-enabling parameter or interface.
- [Anti-pattern] Spinning up a real database or HTTP servlet container just to unit-test pure formatting logic like getResponseText().

### Links
- [extends] **legacy-code/dependency-breaking-techniques**: Chapter 25 provides the exact step-by-step mechanics for Extract Interface (p. 362) and Primitivize Parameter (p. 385) used in Figures 2.1–2.2.
- [extends] **legacy-code/class-into-test-harness**: Chapter 9 expands this single invoice example into seven full diagnostic cases of hard-to-instantiate classes.

- **Search terms:** test coverings InvoiceUpdateResponder InvoiceUpdateServlet DBConnection IDBConnection Invoice getResponseText getValue Legacy Code Dilemma Primitivize Parameter Extract Interface surgical scars suspend aesthetics

---

## §2.4 · The 5-Step Legacy Code Change Algorithm, Islands-to-Continents Strategy, and Book Navigation Map (pp. 18–20)

> **Plain idea:** Every legacy change follows five repeatable steps: (1) Identify change points, (2) Find test points, (3) Break dependencies, (4) Write tests, and (5) Make changes and refactor. Executing this loop on every business task grows tested 'islands rising out of the ocean' into landmasses and eventually continents—using pragmatic 'baby steps' rather than chasing mythical overnight perfection.

Feathers codifies the book's master operational loop as the 5-step Legacy Code Change Algorithm (p. 18): 1. Identify change points. 2. Find test points. 3. Break dependencies. 4. Write tests. 5. Make changes and refactor.

Rather than pausing product delivery for a big-bang rewrite, the day-to-day goal is delivering functional business value WHILE bringing more of the system under test—ending every programming episode with both the new feature/fix AND its tests. Feathers frames the long-term payoff with his famous geographical metaphor (p. 18): 'Over time, tested areas of the code base surface like islands rising out of the ocean. Work in these islands becomes much easier. Over time, the islands become large landmasses. Eventually, you'll be able to work in continents of test-covered code.'

Feathers then maps every single one of the 5 steps directly to the Part II symptom chapters and Part III catalog (pp. 18–20): Step 1 (Identify Change Points, p. 18) depends sensitively on architecture—consult Ch. 16 (I Don't Understand the Code Well Enough to Change It) and Ch. 17 (My Application Has No Structure). Step 2 (Find Test Points, p. 19) determines which methods to test—consult Ch. 11 (Reasoning About Effects) and Ch. 12 (Many Changes in One Area / Pinch Points). Step 3 (Break Dependencies, p. 19) addresses the two main symptoms—difficulty instantiating objects and difficulty running methods in test harnesses—pointing to Ch. 23 (Safe Pre-Test Editing) for initial incisions, Ch. 9 (Class into Test Harness), Ch. 10 (Method into Test Harness), Ch. 25 (Dependency-Breaking Techniques catalog), Ch. 22 (Monster Methods), and Ch. 7 (Slow Builds). Step 4 (Write Tests, p. 19) explains how legacy tests differ from greenfield tests—consult Ch. 13 (Characterization Tests). Step 5 (Make Changes and Refactor, p. 20) advocates TDD for new features (Ch. 8) and incremental 'baby steps' structural improvement (Ch. 20 Big Classes, Ch. 21 Duplication, Ch. 22 Monster Methods).

Feathers concludes with a realistic calibration on refactoring scope (p. 20): the refactoring chapters teach 'baby steps'—not how to make code ideal or pattern-enriched overnight, but how to make design contextually 'better' (a few steps more maintainable than before). Even mechanical improvements like splitting a large class produce a major practical payoff.

### Principle: Run the 5-Step Algorithm on Every Episode to Grow Tested Islands into Continents
- **Rule:** Execute Identify Change Points -> Find Test Points -> Break Dependencies -> Write Tests -> Make Changes & Refactor incrementally on active business tasks rather than waiting for a separate rewrite sprint.
- **Rationale:** Because changes cluster in active business areas, tying incremental test coverage and baby-step refactorings to real tickets concentrates safety exactly where future edits will land.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- States the 5 numbered steps of The Legacy Code Change Algorithm verbatim on p. 18.
- Introduces the islands -> landmasses -> continents of test-covered code metaphor (p. 18).
- Provides exact chapter cross-references for every step: Step 1 (Ch. 16, 17), Step 2 (Ch. 11, 12), Step 3 (Ch. 23, 9, 10, 25, 22, 7), Step 4 (Ch. 13), Step 5 (Ch. 8, 20, 21, 22) (pp. 18–20).
- Emphasizes 'baby steps' toward context-dependent 'better' maintainability rather than ideal pattern-enriched perfection (p. 20).

**What we infer:**
- The 5-step algorithm naturally serves as an AI coding agent's strict execution state machine when modifying legacy repositories—preventing unverified speculative refactors.

*The lookup map below encodes Feathers' exact pp. 18–20 chapter cross-references for each step of the Legacy Code Change Algorithm.*

### Worked Example (Created): The 5-Step Legacy Code Change Algorithm & Book Routing Map (pp. 18–20)
- **Scenario:** An engineer receives a ticket to change a poorly understood, untested legacy module and needs to know which WELC chapter to open at each stage.
- **Implementation:** Follow Feathers' 5 steps in strict order, jumping to the mapped Part II/III chapters whenever an obstacle appears.

```text
Step 1: Identify change points   -> Unclear code/structure? Ch. 16 (Comprehension), Ch. 17 (No Structure)
Step 2: Find test points         -> Where to test?          Ch. 11 (Effect Sketches), Ch. 12 (Pinch Points)
Step 3: Break dependencies       -> Safe edits: Ch. 23 | Class: Ch. 9 | Method: Ch. 10 | Monster: Ch. 22 | Slow build: Ch. 7 | Catalog: Ch. 25
Step 4: Write tests              -> What to assert?         Ch. 13 (Characterization Tests)
Step 5: Make changes & refactor  -> Feature: Ch. 8 (TDD) | Baby-step cleanup: Ch. 20 (Big Class), Ch. 21 (Duplication), Ch. 22 (Monsters)
```

- **Outcome:** Turns an overwhelming legacy ticket into five deterministic, cross-referenced engineering steps that expand tested islands each sprint.

### How to Apply
1. Execute Step 1 (Identify change points) and Step 2 (Find test points) before touching production code.
2. Execute Step 3 (Break dependencies) conservatively using Chapter 23 safety rules and Chapter 25 techniques.
3. Execute Step 4 (Write tests) to clamp existing behavior, then Step 5 (Make changes via TDD and baby-step refactor).
- **Where to use:** Every non-trivial change request in an untested or partially tested legacy system.
- **When NOT to use:** Do not skip Steps 2–4 to jump straight to Step 5 unless you consciously choose a Chapter 6 emergency Sprout/Wrap tactic under extreme deadline pressure.
- **Verification:** At the end of the episode, both the delivered change AND its automated unit tests exist, expanding the tested island.

### Trade-Offs & Common Mistakes
- **Incremental islands-to-continents modernization vs. pausing features for a full rewrite?** Full rewrites stall business delivery and frequently fail to reproduce years of hidden edge cases; the islands-to-continents loop delivers continuous business value while steadily turning active hotspots into fast-feedback code.
- [Anti-pattern] Trying to refactor an entire legacy subsystem to 'pattern-enriched perfection' before shipping a small feature.
- [Anti-pattern] Ending a legacy episode with new feature code shipped but zero new tests added to the island.

### Links
- [prerequisite] **legacy-code/sensing-and-separation**: Chapters 3 and 4 immediately supply the three core concepts Feathers previews on p. 20—sensing, separation, and seams—needed to execute Step 3 of the algorithm.
- [extends] **arch-hard-parts/pulling-apart-operational-data**: Complements SAHP's incremental decomposition of monoliths by supplying the code-level 5-step safety algorithm needed inside each service extraction.

- **Search terms:** Legacy Code Change Algorithm 5 steps identify change points find test points break dependencies write tests make changes refactor islands landmasses continents baby steps

---

## All 2 Inspected Figures (Original Redraws)

### Figure 2.1 (p. 15, PDF 38) — Invoice Update Classes (Before Breaking Dependencies)
- **What it shows:** UML class diagram showing InvoiceUpdateServlet (# execute(HttpServletRequest, HttpServletResponse), # buildUpdate()), DBConnection (+ getInvoices(Criteria) : List), InvoiceUpdateResponder (+ InvoiceUpdateResponder(DBConnection, InvoiceUpdateServlet), + update(), + getResponseText() : String), and Invoice (+ customer : String, + date : Date, + durationOfService : int, + Invoice(), + getValue() : int), with bidirectional 1..1 coupling between Servlet and Responder, DBConnection creating Invoice, Responder referencing DBConnection and * Invoices, and a note flagging getResponseText and getValue as change points.
- **How to read:** Start at the bottom yellow note pointing to the two change points (getResponseText and getValue), then trace upward from InvoiceUpdateResponder's orange arrows to DBConnection and InvoiceUpdateServlet—the two dependencies blocking instantiation in a unit test harness.
- **Key insight:** While Invoice() instantiates trivially, InvoiceUpdateResponder cannot be tested in isolation until its concrete dependencies on DBConnection and InvoiceUpdateServlet are broken.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-2-1.svg

```text
[InvoiceUpdateServlet] <1---1> [InvoiceUpdateResponder] ---*---> [Invoice]
                                        |
                                        v
                                 [DBConnection] ---<<creates>>---> [Invoice]
Change points: InvoiceUpdateResponder.getResponseText() & Invoice.getValue()
```

### Figure 2.2 (p. 17, PDF 40) — Invoice Update Classes with Dependencies Broken
- **What it shows:** UML class diagram after applying Extract Interface (362) and Primitivize Parameter (385): InvoiceUpdateServlet still points one-way (1) down to InvoiceUpdateResponder, but the reverse arrow back to the servlet is severed by passing List invoiceIDs; InvoiceUpdateResponder now depends on «interface» IDBConnection (+ getInvoices(Criteria) : List), which concrete DBConnection implements via a dashed realization arrow.
- **How to read:** Compare against Figure 2.1: notice the green 'Back-ref broken' gap on the left (only a single downward arrow from Servlet to Responder remains) and the emerald «interface» IDBConnection inserted between InvoiceUpdateResponder and DBConnection on the right.
- **Key insight:** Two conservative, compiler-checkable refactorings—Extract Interface and Primitivize Parameter—unlock fast, database-free, servlet-free unit testing of InvoiceUpdateResponder.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-2-2.svg

```text
[InvoiceUpdateServlet] ---1---> [InvoiceUpdateResponder(IDBConnection, List invoiceIDs)]
                                        |
                                        v
                               <<interface>> IDBConnection
                                        ^
                                        : (implements)
                                 [DBConnection]
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [CONFIRMS] METR Randomized Controlled Trial (Jul 2025, arXiv:2507.09089): Experienced Developers in Mature Open-Source Codebases Were 19% Slower With Early-2025 AI Tools Despite Expecting a 24% Speedup (2025-07-10)
- **Primary source:** https://arxiv.org/abs/2507.09089 (Joel Becker, Nate Rush, Elizabeth Barnes, David Rein (METR) · arXiv:2507.09089)
- **What changed:** In a landmark randomized controlled trial across 246 real tasks in large, mature open-source repositories (averaging 22k+ stars and 1M+ LOC), METR measured that experienced maintainers allowed to use frontier AI coding tools took 19% LONGER to complete tasks than without AI—even though they estimated afterward that AI had sped them up by 20%. The slowdown stemmed from hidden implicit repo context, reviewing/fixing plausible-looking AI edits, and slow test verification in complex brownfield code.
- **Relation to Ch. 5:** Strongly confirms Chapters 2, 13, and 16: proves empirically in the AI era that typing code faster ('Edit and Pray' at 100× speed!) does NOT solve legacy software—without fast, isolated unit-test harnesses, clear seams, and solid comprehension, faster code generation amplifies review and debugging drag.
- **Engineering takeaway:** Invest in fast (<1s) characterization tests, clean seams, and explicit repo conventions BEFORE delegating legacy changes to AI coding agents—fast empirical verification is what turns AI generation into net speedup.
