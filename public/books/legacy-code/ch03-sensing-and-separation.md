# WELC Chapter 3: Sensing and Separation

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 21–28 (PDF 44–51)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch03-sensing-and-separation
- **Verification:** 9.5/10 (2027-01-01) · Ledger 10/15 extracted

> **Plain-language summary:** Every pre-test dependency break serves one of two distinct goals: Sensing (accessing values or side effects our code computes when they are hidden behind collaborators) or Separation (getting a piece of code to compile and run independently inside a test harness without dragging in the whole system or real hardware). While Chapter 25 offers many techniques for separation, the dominant technique for sensing is faking collaborators—impersonating dependencies with two-sided Fake objects (production interface on one side, test inspection methods on the other) or self-asserting Mock objects.

## §3.1 · The Two Reasons to Break Dependencies: Sensing and Separation (NetworkBridge Example) (pp. 21–22)

> **Plain idea:** In systems built without unit tests, trying to instantiate one class often drags in a chain of collaborators until nearly the whole application sits in the test harness (and in C++, link time alone kills rapid turnaround). We break dependencies for two exact reasons: Sensing (observing hidden computed outputs/effects) and Separation (running code independently in a test harness).

In an ideal codebase, any class could be instantiated directly in a test harness, exercised, and tested cleanly. In untested legacy systems, transitive object dependencies cascade: creating class A demands B, which demands C, until nearly the entire system must be compiled and linked into the harness—a particular crisis in C++ where link time alone makes rapid test turnaround nearly impossible unless dependencies are severed (p. 21).

Even when a class CAN be instantiated, a second obstacle appears: its effects may land on other collaborator classes whose public interfaces do not expose what happened, forcing tests to impersonate those collaborators to sense the effects directly. Feathers crystallizes this into the two exact reasons we break dependencies before testing (p. 21): (1) Sensing—'We break dependencies to sense when we can't access values our code computes.' (2) Separation—'We break dependencies to separate when we can't even get a piece of code into a test harness to run.'

Feathers illustrates BOTH problems simultaneously using the Java `NetworkBridge` class in a network-management application (p. 22). `NetworkBridge` has constructor `NetworkBridge(EndPoint[] endpoints)` and method `formRouting(String sourceID, String destID)`. It manages configuration using local hardware and routes traffic by modifying `EndPoint` objects—each of which opens a real network socket to a remote device. Testing `NetworkBridge` hits both walls at once: (a) Separation—constructing `NetworkBridge` may call real hardware and freeze without physical hardware or a wired local endpoint cluster; (b) Sensing—`NetworkBridge` is a 'closed box' whose effects on hardware and endpoints are invisible unless you build fragile packet sniffers. Yet the routing logic we want to change needs neither real hardware nor live sockets. Feathers concludes (p. 22): there are many techniques for Separation (cataloged in Chapter 25), and one dominant technique for Sensing—faking collaborators.

### Principle: Diagnose Every Dependency Blocker as Sensing, Separation, or Both
- **Rule:** Before choosing a dependency-breaking technique, classify whether the obstacle prevents running the code in isolation (Separation), observing its computed effects (Sensing), or both.
- **Rationale:** Separation requires decoupling build/instantiation chains (using Chapter 25 catalog techniques), whereas Sensing specifically requires substituting a fake or mock collaborator that captures or verifies interactions.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Notes that transitive object dependencies can pull nearly the entire system into a harness, and in C++ link time alone can destroy rapid turnaround (p. 21).
- Defines Sensing ('can't access values our code computes') and Separation ('can't even get a piece of code into a test harness to run') (p. 21).
- Presents Java NetworkBridge(EndPoint[] endpoints) / formRouting(String sourceID, String destID) as a 'closed box' illustrating both Sensing (hidden hardware/endpoint effects) and Separation (hardware calls & live sockets) (p. 22).
- States there are many separation techniques (Chapter 25) but one dominant sensing technique: faking collaborators (pp. 22–23).

**What we infer:**
- Separating a class without adding a sensing mechanism leaves you able to execute code without crashing ('smoke test'), while adding a sensing fake lets you assert exact computed values and outbound calls.

*The code listing reproduces Feathers' exact NetworkBridge class signature from p. 22 with the Sensing vs. Separation diagnostic breakdown.*

### Worked Example (Created): Diagnosing NetworkBridge's Dual Sensing + Separation Blockers (Book Example, p. 22)
- **Scenario:** We need to safely modify routing logic inside NetworkBridge.formRouting(sourceID, destID), which configures local hardware and mutates socket-opening EndPoint objects.
- **Implementation:** Instead of wiring physical hardware or building packet sniffers, break the dependencies on local hardware and EndPoint (Separation) and supply fake endpoints that record routing settings in memory (Sensing).

```text
public class NetworkBridge {
    public NetworkBridge(EndPoint[] endpoints) { ... } // SEPARATION blocker: real hardware & sockets
    public void formRouting(String sourceID, String destID) { ... } // SENSING blocker: closed box
}
// Diagnosis:
//   Separation -> decouple EndPoint & hardware calls so NetworkBridge instantiates in-memory
//   Sensing    -> inject FakeEndPoint to capture routing changes without sniffing network packets
```

- **Outcome:** Pinpoints the exact two dependency cuts required to turn an untestable hardware-coupled closed box into a sub-millisecond unit test.

### How to Apply
1. Try compiling and instantiating the target class in an isolated unit test harness (tests Separation).
2. Try asserting the exact value or collaborator side effect your change affects (tests Sensing).
3. Apply Chapter 25 separation techniques to cut build/instantiation chains, and substitute a fake or mock collaborator wherever sensing is blocked.
- **Where to use:** Whenever a legacy class talks to hardware, sockets, databases, UIs, or opaque collaborators.
- **When NOT to use:** Do not build elaborate network packet sniffers or hardware test rigs just to test pure routing/business logic.
- **Verification:** Both blockers are resolved: the class instantiates with zero live hardware/sockets AND tests directly observe computed outbound effects.

### Trade-Offs & Common Mistakes
- **Wiring real hardware/packet sniffers vs. breaking dependencies for in-memory Sensing & Separation?** Hardware test rigs verify physical integration end-to-end but are expensive, slow, and fragile; in-memory separation + fake collaborators give instant, deterministic feedback on routing/business logic.
- [Anti-pattern] Dragging the entire production dependency graph into a C++ test binary and accepting multi-minute link times.
- [Anti-pattern] Giving up on unit testing a 'closed box' class simply because its method returns `void`.

### Links
- [extends] **legacy-code/takes-forever-build-dependencies**: Chapter 7 addresses the C++ compile/link-time separation pain previewed on p. 21 by installing compilation firewalls with Extract Implementer.
- [extends] **fundamentos-arq/modularity**: Maps Feathers' class-level separation problems directly to FSA2's connascence and afferent/efferent coupling metrics.

- **Search terms:** sensing separation break dependencies NetworkBridge EndPoint formRouting closed box hardware sockets link time C++ faking collaborators

---

## §3.2 · Fake Objects in Action (Sale, ArtR56Display, Display, FakeDisplay), Why Fakes Support Real Tests, and the Two Sides of a Fake (pp. 23–27)

> **Plain idea:** A fake object impersonates a production collaborator during tests. By moving cash-register display calls out of `Sale` into `ArtR56Display`, extracting a `Display` interface (`showLine`), and passing `FakeDisplay` into `Sale(Display)`, `SaleTest` senses the exact displayed string (`"Milk $3.99"`) via `FakeDisplay`'s test-only `getLastLine()` side—while `Sale` only ever sees `Display.showLine()`.

Opening 'Faking Collaborators' (p. 23), Feathers highlights a central tension: breaking a dependency to execute a class in isolation is 'hardly ever that simple' because the very collaborator we must sever to separate our class is often **the only place where we can easily sense the effects of our actions**—which is why we must put another piece of code (a fake object) in its place and test through it. Feathers defines a fake object cleanly (p. 23): 'A fake object is an object that impersonates some collaborator of your class when it is being tested.' He walks through a three-step point-of-sale evolution across Figures 3.1, 3.2, and 3.3 (pp. 23–25): Initially (Figure 3.1), `Sale` has `scan(barcode : String)` with cash-register hardware display API calls buried inside, making it impossible to sense whether the right item name and price appear on screen. Step 1 (Figure 3.2): isolate all hardware-specific display code into a concrete class `ArtR56Display` with `+ showLine(line : String)`—behavior stays 100% identical. Step 2 (Figure 3.3): extract `public interface Display { void showLine(String line); }`, have both `ArtR56Display` and `FakeDisplay` implement `Display`, and inject `Display` via `Sale`'s constructor (`public Sale(Display display)`).

Inside `Sale.scan(String barcode)` (p. 24), `Sale` builds `String itemLine = item.name() + " " + item.price().asDisplayText();` and calls `display.showLine(itemLine);`. In production, `Sale` receives `ArtR56Display` and drives real register hardware; in `SaleTest` (p. 25), it receives `FakeDisplay`, whose `showLine(String line)` simply stores `lastLine = line` and whose `getLastLine()` returns `lastLine`. `SaleTest.testDisplayAnItem()` creates `FakeDisplay display = new FakeDisplay(); Sale sale = new Sale(display); sale.scan("1"); assertEquals("Milk $3.99", display.getLastLine());`.

In the sidebar 'Fake Objects Support Real Tests' (p. 26), Feathers directly answers the classic skeptic objection—'That's not really testing, because it doesn't verify the real screen!' Even if you built a test inspecting actual pixels on one cash register display, it still wouldn't prove the software works across all hardware—yet nobody denies that's a real test. Testing relies on divide and conquer: `SaleTest` proves how `Sale` affects displays. When a production display bug occurs, a passing `SaleTest` immediately rules out `Sale` and localizes the fault, saving tremendous debugging time.

Under 'The Two Sides of a Fake Object' (pp. 26–27, Figure 3.4), Feathers explains why fakes confuse beginners: a fake object has TWO distinct interfaces ('sides'). `FakeDisplay.showLine(String line)` exists to satisfy the `Display` interface—it is the ONLY method `Sale` sees. `FakeDisplay.getLastLine() : String` exists purely for the test. That is why `SaleTest` MUST declare the local variable as `FakeDisplay display = new FakeDisplay();` rather than `Display display = new FakeDisplay();`—if declared as `Display`, the test could not invoke `getLastLine()`.

Under 'Fakes Distilled' (p. 27), Feathers generalizes beyond OOP: in non-OO languages (such as C, detailed in Chapter 19), a fake is implemented by defining an alternative function that records values into a global data structure readable by tests.

### Principle: Design Two-Sided Fake Objects: Minimal Production Interface + Explicit Test Inspection Side
- **Rule:** Extract a narrow interface for the hardware/external collaborator, implement a lightweight in-memory fake that records calls, and hold the fake by its concrete fake type inside the test so assertions can inspect captured state.
- **Rationale:** Divide-and-conquer testing with fakes isolates business logic from hardware/I/O failures, executes in microseconds, and sharply localizes defects when regressions occur.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Defines fake object and steps through Sale (Fig 3.1) -> ArtR56Display (Fig 3.2) -> Display interface + FakeDisplay (Fig 3.3) with full Java code for Display, Sale, SaleTest, and FakeDisplay (pp. 23–25).
- Rebuts 'that's not really testing' in the 'Fake Objects Support Real Tests' sidebar via divide-and-conquer error localization (p. 26).
- Explains 'The Two Sides of a Fake Object' (Figure 3.4): why FakeDisplay has showLine (for Sale) and getLastLine (for SaleTest), requiring `FakeDisplay display` rather than `Display display` in the test (pp. 26–27).
- Generalizes fakes to non-OO languages (alternative functions recording values in global structures, cross-ref Ch. 19) (p. 27).

**What we infer:**
- Keeping the test-inspection method (`getLastLine()`) strictly on `FakeDisplay` and NEVER adding it to the production `Display` interface prevents test-only pollution from leaking into production implementations like `ArtR56Display`.

*The Java listings below reproduce Feathers' exact Display, Sale, FakeDisplay, and SaleTest classes from pp. 24–27.*

### Worked Example (Created): Complete POS Sensing Walkthrough: Display, Sale, FakeDisplay & SaleTest (Book Example, pp. 24–27)
- **Scenario:** Sale.scan(barcode) must display the item name and formatted price (e.g., "Milk $3.99") on an ArtR56 cash register display without requiring physical register hardware in unit tests.
- **Implementation:** Extract Display { void showLine(String line); }, pass Display into Sale(Display), implement FakeDisplay recording lastLine and exposing getLastLine(), and declare FakeDisplay (not Display) in SaleTest.

```text
public interface Display { void showLine(String line); }

public class Sale {
    private Display display;
    public Sale(Display display) { this.display = display; }
    public void scan(String barcode) {
        String itemLine = item.name() + " " + item.price().asDisplayText();
        display.showLine(itemLine);
    }
}

public class FakeDisplay implements Display {
    private String lastLine = "";
    public void showLine(String line) { lastLine = line; } // Side 1: Sale sees ONLY this
    public String getLastLine() { return lastLine; }       // Side 2: Test cares about this
}

public class SaleTest extends TestCase {
    public void testDisplayAnItem() {
        FakeDisplay display = new FakeDisplay(); // Must be typed FakeDisplay, NOT Display!
        Sale sale = new Sale(display);
        sale.scan("1");
        assertEquals("Milk $3.99", display.getLastLine());
    }
}
```

- **Outcome:** Enables instant, deterministic sensing of Sale's exact display formatting without touching cash-register hardware.

### How to Apply
1. Isolate hardware or external I/O calls into a dedicated collaborator class (e.g., ArtR56Display).
2. Extract a minimal interface capturing only the production call(s) the caller needs (e.g., Display.showLine).
3. Implement a lightweight Fake class that records inputs/state in fields and exposes test-only getter(s), holding the variable by its Fake type in tests.
- **Where to use:** Whenever a method communicates via side effects to displays, printers, loggers, payment gateways, or message brokers.
- **When NOT to use:** Do not bloat a fake into a full reimplementation of production infrastructure; keep it 'pretty slim behavior' focused strictly on sensing what the test needs.
- **Verification:** The production interface contains zero test-only getters, while the unit test senses exact outbound arguments via the Fake's inspection side.

### Trade-Offs & Common Mistakes
- **Typing the test collaborator as `FakeDisplay` vs. adding `getLastLine()` to `Display` interface?** Holding `FakeDisplay` in the test keeps the production `Display` interface clean and minimal, whereas polluting `Display` with test getters forces real hardware classes like `ArtR56Display` to carry dead testing code.
- [Anti-pattern] Dismissing unit tests with fakes as 'not real tests' and leaving core business logic untested until manual hardware/E2E QA.
- [Anti-pattern] Adding test-only sensing getters directly onto production interfaces instead of the Fake's test side.

### Links
- [extends] **legacy-code/non-oo-legacy-code**: Chapter 19 implements the non-OO 'Fakes Distilled' pattern (p. 27) in C using alternative functions and global sensing structures.
- [extends] **philosophy-design/information-hiding-leakage**: Connects Feathers' narrow `Display` interface (hiding ArtR56 hardware details) to Ousterhout's principle of deep modules and information hiding.

- **Search terms:** fake objects Sale scan ArtR56Display Display showLine FakeDisplay lastLine getLastLine SaleTest Milk $3.99 two sides fake object divide and conquer fakes distilled

---

## §3.3 · Mock Objects: Self-Asserting Fakes (setExpectation & verify) vs. Simple Hand-Written Fakes (pp. 27–28)

> **Plain idea:** Mock objects are an advanced type of fake that performs assertions internally: you declare expected calls upfront (`setExpectation`), exercise the system under test, and call `verify()` to fail the test if expectations were not met. They save boilerplate when writing many fakes, though simple hand-written fakes suffice in most legacy situations and work in every language.

Feathers introduces Mock Objects directly as a specialized subcategory of fakes (p. 27): 'Mock objects are fakes that perform assertions internally.' Whereas a basic `FakeDisplay` passively stores `lastLine` so the test can later inspect `assertEquals("Milk $3.99", display.getLastLine())`, a `MockDisplay` flips the assertion inside the collaborator itself.

In Feathers' concrete JUnit example (pp. 27–28), `SaleTest.testDisplayAnItem()` creates `MockDisplay display = new MockDisplay();`, configures expectations via `display.setExpectation("showLine", "Milk $3.99");`, creates `Sale sale = new Sale(display);`, exercises `sale.scan("1");`, and concludes with `display.verify();`. Calling `verify()` checks whether all registered expectations were met and automatically fails the test if any expectation was missed or mismatched.

Feathers balances enthusiasm with practical restraint (p. 28): while mock objects are powerful and many mock frameworks exist (referenced again in Chapter 5 at www.mockobjects.com), mock object frameworks are not available in all languages, and simple hand-written fake objects suffice in most legacy situations.

### Principle: Prefer Simple Hand-Written Fakes First; Adopt Mock Objects When Interaction Boilerplate Grows
- **Rule:** Use lightweight state-recording fakes for straightforward sensing, and bring in expectation-verifying mock objects when verifying numerous collaborator call contracts becomes repetitive.
- **Rationale:** Simple fakes require zero external framework support, work in every language, and keep tests resilient; mocks add value when scaling across many interaction-heavy interfaces.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Defines mock objects concisely as 'fakes that perform assertions internally' (p. 27).
- Shows JUnit SaleTest using MockDisplay with `display.setExpectation("showLine", "Milk $3.99")`, `sale.scan("1")`, and `display.verify()` (pp. 27–28).
- Cautions that mock frameworks are not available in all languages and simple fake objects suffice in most situations (p. 28).

**What we infer:**
- Notice that in Feathers' terminology, 'fake' is the broad umbrella for test-double collaborators, and 'mock' specifically denotes a self-verifying fake (`setExpectation` + `verify`)—a distinction that prevents terminology confusion when comparing WELC with later xUnit Test Patterns (Meszaros) terminology.

*The code listing reproduces Feathers' exact MockDisplay JUnit test from p. 27 side by side with the FakeDisplay workflow.*

### Worked Example (Created): MockDisplay Self-Verifying Test vs. FakeDisplay State-Inspecting Test (Book Example, p. 27)
- **Scenario:** Verify Sale.scan("1") calls showLine("Milk $3.99") using an expectation-based mock object instead of manually inspecting getLastLine().
- **Implementation:** Instantiate MockDisplay, register the expected method and argument via setExpectation(), run sale.scan("1"), and invoke display.verify() to assert internally.

```text
import junit.framework.*;
public class SaleTest extends TestCase {
    public void testDisplayAnItem() {
        MockDisplay display = new MockDisplay();
        display.setExpectation("showLine", "Milk $3.99");
        Sale sale = new Sale(display);
        sale.scan("1");
        display.verify(); // Fails test internally if showLine("Milk $3.99") was not invoked
    }
}
```

- **Outcome:** Moves assertion logic inside the collaborator double, eliminating manual getter methods when mocking many interfaces.

### How to Apply
1. Start with a simple hand-written Fake class storing observed values unless a mature mock framework is already configured in your language.
2. When using a Mock object, explicitly set expectations before exercising the class under test.
3. Always invoke `verify()` (or framework equivalent) at the end of the test so unmet expectations actually fail.
- **Where to use:** Java/C#/.NET codebases with many interface collaborators where writing dozens of repetitive Fake classes slows down testing.
- **When NOT to use:** Avoid forcing complex mock frameworks into languages without reflection (like legacy C/C++) when a 10-line Fake class or stub function works cleanly.
- **Verification:** Breaking the outbound argument (e.g., changing "$3.99" to "$4.00") immediately causes `display.verify()` to fail red.

### Trade-Offs & Common Mistakes
- **Hand-written Fake object vs. Mock object framework?** Hand-written fakes are language-independent, transparent, and easy to reuse across tests; mock frameworks eliminate boilerplate for numerous interfaces at the cost of extra tooling and tighter coupling to exact call sequences.
- [Anti-pattern] Forgetting to call `verify()` on a mock object so the test passes vacuously even when expectations fail.
- [Anti-pattern] Blocking legacy testing altogether in C/C++ because no Java-style dynamic mock library exists.

### Links
- [extends] **legacy-code/tools**: Chapter 5 revisits Mock Objects (p. 47) and shows them in use inside a VB.NET NUnit test (`MockDisplay`, `MockATMReader`, p. 52).
- [prerequisite] **legacy-code/the-seam-model**: Chapter 4 explains the exact language seams (Preprocessing, Link, Object) that make substituting Fakes and Mocks possible without editing production methods.

- **Search terms:** mock objects fakes perform assertions internally MockDisplay setExpectation verify SaleTest simple fake objects suffice

---

## All 4 Inspected Figures (Original Redraws)

### Figure 3.1 (p. 23, PDF 46) — Sale (Before Separating Display Hardware)
- **What it shows:** Single UML class box for Sale exposing `+ scan(barcode : String)`, representing the initial tightly coupled state where cash-register display hardware API calls are buried directly inside scan().
- **How to read:** View Sale in isolation as a monolithic class with no collaborator seam—making it impossible to sense what text scan() sends to the cash register display.
- **Key insight:** When hardware API calls are embedded directly inside business logic, neither sensing nor hardware-free testing is possible until display responsibility is isolated.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-3-1.svg

```text
+--------------------------+
|           Sale           |
+--------------------------+
| + scan(barcode : String) |
+--------------------------+
(Display hardware API calls buried inside scan)
```

### Figure 3.2 (p. 23, PDF 46) — Sale Communicating with a Concrete Display Class (ArtR56Display)
- **What it shows:** Two-class UML diagram where Sale (`+ scan(barcode : String)`) holds a directed navigable association to concrete class ArtR56Display (`+ showLine(line : String)`), isolating device-specific display calls without yet introducing polymorphism.
- **How to read:** Follow the blue arrow from Sale to ArtR56Display: all low-level cash-register hardware logic has been moved behind a single showLine(String) call.
- **Key insight:** Extracting a concrete hardware collaborator preserves exact production behavior while creating a clean single-method boundary ready for interface extraction.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-3-2.svg

```text
+--------------------------+      +----------------------------+
|           Sale           |----->|       ArtR56Display        |
+--------------------------+      +----------------------------+
| + scan(barcode : String) |      | + showLine(line : String)  |
+--------------------------+      +----------------------------+
```

### Figure 3.3 (p. 24, PDF 47) — Sale with the Display Hierarchy (Display Interface, ArtR56Display & FakeDisplay)
- **What it shows:** UML class diagram where Sale (`+ scan(barcode : String)`) depends strictly on `«interface» Display` (`+ showLine(line : String)`), which is realized via dashed UML inheritance arrows by both `ArtR56Display` (`+ showLine(line : String)`) and `FakeDisplay` (`- lastLine : String`, `+ getLastLine() : String`, `+ showLine(line : String)`).
- **How to read:** Trace Sale -> «interface» Display, then look down the dashed realization branches to see production ArtR56Display on the left and test-sensing FakeDisplay on the right.
- **Key insight:** Constructor-injecting the Display interface resolves both Separation (no register hardware needed) and Sensing (FakeDisplay captures lastLine).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-3-3.svg

```text
[Sale] ----> <<interface>> Display (+ showLine(line : String))
                      ^
             +--------+--------+
             :                 :
     [ArtR56Display]     [FakeDisplay]
     + showLine()        - lastLine : String
                         + getLastLine() : String
                         + showLine(line : String)
```

### Figure 3.4 (p. 26, PDF 49) — Two Sides to a Fake Object (FakeDisplay)
- **What it shows:** Annotated UML diagram of FakeDisplay highlighting its two distinct method bands: `+ getLastLine() : String` boxed and linked to the note 'The test cares about this', and `+ showLine(line : String)` boxed and linked to the note 'The Sale object only sees this', beneath private field `- lastLine : String`.
- **How to read:** Read the green dashed band (`getLastLine()`) connected to the top note for the test-inspection side, and the orange dashed band (`showLine()`) connected to the bottom note for the production-interface side seen by Sale.
- **Key insight:** Because the test needs the green side (`getLastLine()`) while Sale only sees the orange side (`Display`), tests must declare the fake reference with its concrete type `FakeDisplay`.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-3-4.svg

```text
+----------------------------+
|         FakeDisplay        |
+----------------------------+
| - lastLine : String        |
+----------------------------+
| [+ getLastLine() : String] | ---> [The test cares about this]
| [+ showLine(line : String)]| ---> [The Sale object only sees this]
+----------------------------+
```
