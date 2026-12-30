# Reference Chapters for `sprout-and-wrap-tactics`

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

