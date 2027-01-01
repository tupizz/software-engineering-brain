# WELC Chapter 6: I Don't Have Much Time and I Have to Change It

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 57–76 (PDF 80–99)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch06-not-much-time-sprout-wrap
- **Ledger Coverage:** 11 extracted, 9 merged, 0 skipped (20/20 accounted; pending Step 4 blind exam)

> **Plain-language summary:** When schedule pressure prevents spending hours or a full day getting an entrenched legacy class into a test harness, hacking changes inline into ten untested places still makes your house unlivable. Four surgical tactics—Sprout Method, Sprout Class, Wrap Method, and Wrap Class (decorator or non-decorator)—let you develop new behavior test-first via TDD and isolate it cleanly from legacy code with minimal wiring risk, while cautioning that the untested call site itself remains uncovered until you later bring the old carcass under test.

## §6.1 · Time-Pressure Economics, Change Clustering, the One-Iteration Team Experiment, and the Pay-Now-vs-Later Dilemma (pp. 57–59)

> **Plain idea:** Spending two hours writing tests before a 15-minute change feels slow until you factor in debugging time avoided and the fact that changes cluster in systems. Feathers' one-iteration 'no change without tests' team experiment pushes teams 'over the hump'—and when genuine deadlines make full harness setup unaffordable, Sprout and Wrap tactics let you ship tested new code without hacking inline, provided you remember the call site itself isn't yet tested.

Feathers opens Part II candidly acknowledging that breaking dependencies and writing tests adds upfront work—sometimes two hours of test setup for a 15-minute edit (p. 57). Yet judging that as 'wasted time' ignores two invisible realities: (1) you never see how long debugging a mistake would have taken without tests (both catching errors and localizing functional defects); and (2) **changes cluster in systems**—if you are editing an area today, you will very likely be back nearby in the next iteration, recouping the investment rapidly (and even in the worst case where years pass, smaller classes and unit tests still pay off every time engineers read that code).

To help skeptical teams experience this firsthand ('get over the hump'), Feathers runs a famous **one-iteration team experiment** (p. 58): for one full iteration, the team commits to making NO code change without covering tests; whenever anyone believes a test is impossible, they call a quick group meeting asking teammates if it can be tested. Early in the iteration morale dips because output feels slower—then teams start revisiting cleaner, tested code, changes accelerate, and they reach the gut realization: 'Boy, we aren't going back to that again.'

In the sidebar **'It Happens Someplace Every Day'** (p. 58), Feathers captures real deadline pressure: a boss wants a client feature by 5:00 PM; there are no tests; you could hack changes inline in all 10 places today and promise 'we'll fix it tomorrow.' Feathers warns: **'Remember, code is your house, and you have to live in it.'** Because estimating legacy changes is notoriously hard (see Ch. 16) and teams rarely go back to clean up 'tomorrow' (triggering Ch. 24 morale decay), Feathers lays out a pragmatic escalation rule (p. 59): FIRST try instantiating the class in a test harness (checking Ch. 9 & Ch. 10—it may be easier than you fear); ONLY if you genuinely cannot afford to break dependencies right now, scrutinize whether the change can be formulated as fresh code using Sprout or Wrap tactics. Crucially, Feathers issues a warning: these tactics put **tested new code** into the system, **but unless you cover the calling code, you are NOT testing its use**.

### Principle: Try Putting the Class Under Test First; Fall Back to Sprout/Wrap Only When Harness Cost Exceeds Deadline
- **Rule:** Under deadline pressure, never default to inline hacks across legacy methods: first attempt direct harness instantiation (Ch. 9–10), and if genuinely blocked by time, isolate new logic in TDD-tested Sprout or Wrap units while carefully inspecting the uncovered call site.
- **Rationale:** Because changes cluster, inline hacks compound future drag on every subsequent sprint, whereas Sprout/Wrap tactics ship tested logic today without making the legacy carcass harder to tame tomorrow.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Analyzes the 2-hour test setup vs. 15-minute change trade-off and explains change clustering in production systems (pp. 57–58).
- Describes the 1-iteration 'no change without tests' team experiment (with quick group huddle whenever someone thinks a test is impossible) to get teams 'over the hump' (p. 58).
- Presents the 'It Happens Someplace Every Day' sidebar ('code is your house, and you have to live in it') (p. 58).
- Warns that Sprout/Wrap adds tested new code, but unless you cover the calling code you are NOT testing its use (p. 59).

**What we infer:**
- The quick-group-huddle rule in Feathers' experiment works because a second pair of eyes often spots an Object Seam or Pass Null shortcut in 5 minutes that an individual developer missed.

*The decision flow below summarizes Feathers' pp. 57–59 deadline triage gate into a concrete 15-minute pre-edit checkpoint.*

### Worked Example (Created): 15-Minute Deadline Triage Before Falling Back from Full Harness to Sprout/Wrap
- **Scenario:** A P1 client request arrives at 2:00 PM needing deployment by 5:00 PM inside a 1,200-line untested `InvoiceProcessor` class.
- **Implementation:** Spend 15 minutes attempting direct instantiation in JUnit (checking Ch. 9 Pass Null / Extract Interface). If 6 hidden DB/JNDI dependencies block instantiation, switch immediately to Sprout Method/Class or Wrap Method/Class so the new business rule is 100% TDD-tested while the single call site is carefully desk-checked.

```text
14:00 -> Try `new InvoiceProcessor(...)` in JUnit (15-min timebox, Ch. 9/10)
14:15 -> Blocked by 6 hidden JNDI/DB dependencies (>4h to unwind)
14:20 -> Pivot to Ch. 6: Formulate new rule as Sprout Class / Wrap Method via TDD
16:15 -> New logic 100% unit-tested; single commented->uncommented call site peer-reviewed (since caller isn't covered)
```

- **Outcome:** Meets the 5:00 PM deadline with zero inline spaghetti and leaves a clean, tested beachhead for the next sprint.

### How to Apply
1. Timebox a quick check to see whether the legacy class can be instantiated in a test harness using Chapter 9 or 10.
2. If time truly forbids full harness setup, verify whether your change can be expressed as fresh code (before/after or a distinct step) via Sprout or Wrap.
3. Double-check the single wiring call site carefully because Sprout/Wrap tests the new unit, not the legacy caller.
- **Where to use:** Urgent production fixes, tight client deadlines, and teams beginning their first iteration under test discipline.
- **When NOT to use:** Do not treat Sprout/Wrap as a permanent excuse to never bring active legacy classes under test.
- **Verification:** Zero untested inline logic was stuffed into existing methods; the new behavior has unit tests and its call site was explicitly inspected.

### Trade-Offs & Common Mistakes
- **Invest 2 hours to put the legacy class under test vs. use Sprout/Wrap in 30 minutes?** Putting the legacy class under test pays larger compounding dividends on clustered changes and covers the call site too; Sprout/Wrap wins strictly when an immediate deadline makes full dependency breaking unaffordable right now.
- [Anti-pattern] Promising 'we'll fix this inline hack tomorrow' across 10 untested methods ('code is your house, and you have to live in it').
- [Anti-pattern] Assuming Sprout/Wrap tests prove the untested legacy caller invoked the new method with the right arguments.

### Links
- [extends] **legacy-code/overwhelmed-morale-improvement**: Chapter 24 builds directly on the 'getting over the hump' psychology and team morale issues introduced on pp. 58–59.
- [extends] **legacy-code/understanding-unfamiliar-code**: Chapter 16 supplies the comprehension techniques Feathers cites on p. 59 when legacy estimation feels impossible under deadline pressure.

- **Search terms:** not much time two hours 15 minutes change clustering team experiment one iteration over the hump It Happens Someplace Every Day code is your house pay now pay later call site uncovered

---

## §6.2 · Sprout Method: Isolating New Logic via TDD (TransactionGate), 6-Step Procedure, Pass Null / Static Staging Area & Trade-Offs (pp. 59–63)

> **Plain idea:** When a new feature can be written as a self-contained sequence of statements, write it as a brand-new method developed with TDD (e.g., `TransactionGate.uniqueEntries(List entries)`) and invoke it from the legacy method (`postEntries`) instead of mingling it inline. If the host class resists instantiation, try `Pass Null (111)` or temporarily make the sprout `public static` as a staging area.

Feathers demonstrates **Sprout Method** with Java class `TransactionGate` (pp. 59–61), whose `postEntries(List entries)` iterates over `entries`, calls `entry.postDate()`, and passes `entries` to `transactionBundle.getListManager().add(entries)`. A new requirement demands verifying that none of the new entries already exist in `transactionBundle` before posting dates and adding them. Doing this inline inside `postEntries` creates an invasive mess: it mingles two distinct operations (date posting and duplicate detection) and introduces a local temporary variable `entriesToAdd` that acts as a **magnet attracting future inline code** whenever subsequent changes touch non-duplicated entries.

Instead, Feathers develops a separate method `List uniqueEntries(List entries)` using **TDD (p. 88)**—iterating `entries`, checking `!transactionBundle.getListManager().hasEntry(entry)`, collecting non-duplicates into `ArrayList result`, and returning `result`—and adds a single call `List entriesToAdd = uniqueEntries(entries);` at the top of `postEntries` (iterating `entriesToAdd` thereafter). Future operations on unique entries can sprout additional methods and eventually extract cleanly into a dedicated class.

**Exact 6 Steps for Sprout Method (pp. 61–62)**: (1) Identify where you need to make your code change. (2) If the change can be formulated as a single sequence of statements in one place in a method, write down a call for a new method that will do the work involved and **then comment it out** (writing the call first shows how it reads in context). (3) Determine what local variables you need from the source method, and make them arguments to the call. (4) Determine whether the sprouted method will need to return values to the source method; if so, assign its return value to a variable. (5) Develop the sprout method using test-driven development (88). (6) Remove the comment in the source method to enable the call.

**Instantiation Escape Hatches (p. 62)**: If bad constructor dependencies prevent instantiating the class just to test the sprouted method, try **Pass Null (p. 111)** first. If that won't work, make the sprout a **`public static` method**, passing needed instance variables as arguments. Feathers treats static methods as a **staging area**: once several static sprouts share the same variables, they naturally crystallize into a new class (as instance methods)—or move back to instance methods once the original class gets under test.

**Advantages & Disadvantages (pp. 62–63)**: *Disadvantages*—you effectively give up on bringing the source method/class under test right now, leaving it in 'limbo' with a single odd sprouted call. *Advantages*—crystal-clear separation between new and old code, explicit interface showing every affected variable, and far safer verification in context than inline editing.

### Principle: Sprout Distinct New Logic into TDD-Tested Methods Rather Than Mingling It Inline
- **Rule:** Whenever new behavior forms a single contiguous sequence inside an untested legacy method, write and comment out the call in context, build the new method test-first (using Pass Null or a temporary public static staging area if needed), and uncomment the call.
- **Rationale:** Sprouting exposes exact input/output variable flow, prevents temporary variables from turning into inline code magnets, and keeps existing legacy methods from bloating.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Contrasts inline duplicate-filtering inside `TransactionGate::postEntries(List entries)` against sprouting `List uniqueEntries(List entries)` via TDD (pp. 59–61).
- Lists the exact 6-step procedure for Sprout Method, including writing and commenting out the call first to check context (pp. 61–62).
- Recommends `Pass Null (111)` or making the sprout a `public static` 'staging area' when constructor dependencies block instantiation (p. 62).
- Weighs disadvantages (giving up on source class temporarily, leaving it in 'limbo') vs. advantages (clear separation of new vs. old code, explicit affected variables) (pp. 62–63).

**What we infer:**
- In Step 5, notice that testing `uniqueEntries` cleanly still assumes `transactionBundle` can be provided or passed in; when even accessing `transactionBundle` on the host class is blocked, passing the list manager into a `public static` sprout or pivoting to `Sprout Class` solves it immediately.

*The Java code below reproduces Feathers' exact `TransactionGate::postEntries` and `uniqueEntries` Sprout Method example from pp. 59–61.*

### Worked Example (Created): Sprouting uniqueEntries(List) from TransactionGate::postEntries (Book Example, pp. 59–61)
- **Scenario:** TransactionGate.postEntries(List entries) must skip entries already present in transactionBundle before calling entry.postDate() and adding them.
- **Implementation:** Instead of embedding `if (!hasEntry)` inside the date-posting loop, write and comment out `List entriesToAdd = uniqueEntries(entries);`, develop `uniqueEntries` via TDD, and uncomment the call.

```text
public class TransactionGate {
    // Step 5: Developed via TDD (or public static staging area if constructor blocks instantiation)
    List uniqueEntries(List entries) {
        List result = new ArrayList();
        for (Iterator it = entries.iterator(); it.hasNext(); ) {
            Entry entry = (Entry)it.next();
            if (!transactionBundle.getListManager().hasEntry(entry)) {
                result.add(entry);
            }
        }
        return result;
    }

    // Step 6: Uncomment single clean call in source method
    public void postEntries(List entries) {
        List entriesToAdd = uniqueEntries(entries);
        for (Iterator it = entriesToAdd.iterator(); it.hasNext(); ) {
            Entry entry = (Entry)it.next();
            entry.postDate();
        }
        transactionBundle.getListManager().add(entriesToAdd);
    }
}
```

- **Outcome:** Delivers TDD-verified duplicate filtering with a single clean seam line inside postEntries, keeping date posting and deduplication strictly separated.

### How to Apply
1. Identify the single insertion site inside the legacy method.
2. Write the call to the new method (with local-variable inputs and return-value assignment) and comment it out to inspect clarity in context.
3. Develop the new method via TDD (using Pass Null or `public static` staging area if the host class cannot be instantiated).
4. Uncomment the call in the source method and carefully verify variable wiring.
- **Where to use:** When the existing method communicates a clear algorithm and the new work is a distinct sub-step that can live on the host class.
- **When NOT to use:** Avoid Sprout Method if the host class cannot even be compiled into a test harness (use Sprout Class instead) or if the new feature is a peer-level concern running strictly before/after the method (consider Wrap Method).
- **Verification:** The sprouted method has comprehensive unit tests and the diff in the original legacy method is minimal (typically 1–2 lines).

### Trade-Offs & Common Mistakes
- **Sprout Method (on host class) vs. `public static` staging method vs. Sprout Class?** Instance Sprout Method keeps cohesion when the host class instantiates cleanly; `public static` avoids heavy constructor wiring while keeping code near its home as a staging area; Sprout Class is required when the host class cannot even compile into a test harness or a genuinely new responsibility is emerging.
- [Anti-pattern] Adding duplicate-filtering conditionals inline inside an existing loop, creating temporary variables that attract future hacks.
- [Anti-pattern] Leaving dozens of unrelated `public static` sprouts permanently piled onto a god class instead of moving cohesive clusters into a new class.

### Links
- [extends] **legacy-code/class-into-test-harness**: Chapter 9 documents `Pass Null` (p. 111), the first instantiation shortcut Feathers recommends on p. 62 before resorting to a `public static` sprout.
- [extends] **legacy-code/adding-a-feature-tdd-difference**: Chapter 8 details the Test-Driven Development (p. 88) cycle invoked in Step 5 of Sprout Method, Sprout Class, Wrap Method, and Wrap Class.

- **Search terms:** Sprout Method TransactionGate postEntries uniqueEntries 6 steps comment out call Pass Null public static staging area limbo inline temporary variable magnet

---

## §6.3 · Sprout Class: Escaping Uninstantiable Classes (QuarterlyReportGenerator -> HTMLGenerator), 2 Motivations, 6 Steps & C++ Header Advantage (pp. 63–67)

> **Plain idea:** When massive creational or hidden dependencies make even compiling a legacy class into a test harness take a full day—or when a change represents a distinct new responsibility—create a brand-new class via TDD and call it from the legacy method (`QuarterlyReportGenerator` -> `QuarterlyReportTableHeaderGenerator` / `HTMLGenerator`). In C++, Sprout Class even avoids editing existing headers, reducing compilation load, at the cost of extra conceptual complexity.

Sprout Method breaks down when a legacy class has so many creational or hidden dependencies that you cannot compile or instantiate it in a test harness within a reasonable time (say, a full day). In **Sprout Class** (pp. 63–67), you put the new behavior in a fresh, cleanly testable class and instantiate/call it from the legacy method.

Feathers walks through an ancient C++ class `QuarterlyReportGenerator::generate()` (pp. 63–65), which queries `database.queryResults(beginDate, endDate)` and concatenates an HTML report (`department`, `manager`, `netProfit / 100`, `operatingExpense / 100`). We must add an HTML table header row (`"<tr><td>Department</td><td>Manager</td><td>Profit</td><td>Expenses</td></tr>"`), but getting `QuarterlyReportGenerator` into a harness would cost a full day. First, Feathers sprouts `QuarterlyReportTableHeaderProducer` (`string makeHeader()`) via TDD and calls it in `generate()`. Anticipating skepticism ('creating a whole tiny class just clutters the design!'), Feathers shows how better naming turns the sprout into a real domain abstraction: renaming it `QuarterlyReportTableHeaderGenerator` with `string generate()` lets BOTH it and `QuarterlyReportGenerator` inherit from a clean abstract interface `class HTMLGenerator { public: virtual ~HTMLGenerator() = 0; virtual string generate() = 0; };`!

**Two Motivations for Sprout Class (p. 66)**: (1) Adding an **entirely new responsibility** off to the side of a class's core job (e.g., adding a seasonal date-eligibility check off to the side of `TaxCalculator`'s main responsibility of calculating tax); (2) Adding small functionality that could live in the existing class, **but we cannot get that class into a test harness** in time. Feathers observes there is no hard line between the two—sprouted classes often look far better in retrospect months later as related logic gravitates toward them.

**Exact 6 Steps for Sprout Class (pp. 66–67)**: (1) Identify where you need to make your code change. (2) If the change can be formulated as a single sequence of statements in one place in a method, pick a good name for a class to do that work, write code creating an object of that class and calling its method at that place, and **comment those lines out**. (3) Determine what local variables you need from the source method and make them **arguments to the class's constructor**. (4) Determine whether the sprouted class needs to return values to the source method; if so, provide a method supplying those values and add a call in the source method to receive them. (5) Develop the sprout class test-first (TDD, 88). (6) Remove the comment in the source method to enable object creation and calls.

**Advantages & Disadvantages (p. 67)**: *Advantages*—enables confident progress without invasive edits; in **C++**, you do NOT have to edit any existing header files (include the new class's header solely in the source class's `.cpp` implementation file!), which **decreases compilation load** on the source class's header and stops a bad build situation from getting worse. *Disadvantage*—**conceptual complexity**: gutting abstractions and moving pieces of work into side sprout classes makes it harder for newcomers learning the codebase to see how key classes fit together.

### Principle: Sprout a Fresh Class When Host Compilation/Instantiation Is Blocked or a New Responsibility Emerges
- **Rule:** Pass needed local variables into a newly sprouted TDD-developed class's constructor, give it a domain-aligned name that can fold into existing abstractions (like HTMLGenerator), and in C++ include its header strictly inside the `.cpp` file.
- **Rationale:** Sprout Class completely bypasses toxic host dependencies and C++ header-recompilation cascades while planting a clean seed for future responsibility extraction.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks through C++ `QuarterlyReportGenerator::generate()` -> `QuarterlyReportTableHeaderProducer` -> `QuarterlyReportTableHeaderGenerator` & `HTMLGenerator` abstract base class (pp. 63–65).
- Distinguishes the 2 motivations for Sprout Class (new responsibility like date checks off to the side of `TaxCalculator` vs. inability to get the class into a test harness) (p. 66).
- Gives the exact 6-step procedure for Sprout Class (constructor receives local variables, comment-out-then-uncomment) (pp. 66–67).
- Highlights C++'s extra header-file compilation advantage (include new header only in `.cpp`) and the primary disadvantage: conceptual complexity (p. 67).

**What we infer:**
- Passing needed values via the sprouted class's constructor rather than passing `this` (the tangled legacy object) is crucial—otherwise the sprouted class immediately re-inherits the host's dependency nightmare.

*The C++ listing below reproduces Feathers' exact `QuarterlyReportGenerator` -> `QuarterlyReportTableHeaderGenerator` / `HTMLGenerator` evolution from pp. 63–65.*

### Worked Example (Created): Sprouting QuarterlyReportTableHeaderGenerator & Unifying via HTMLGenerator (Book Example, pp. 63–65)
- **Scenario:** C++ class QuarterlyReportGenerator::generate() needs an HTML table header row, but putting QuarterlyReportGenerator into a test harness would take a full day.
- **Implementation:** Develop QuarterlyReportTableHeaderGenerator via TDD, include its header only in QuarterlyReportGenerator.cpp (zero header recompilation cascade), instantiate and call generate(), and optionally unify both under abstract interface HTMLGenerator.

```text
class HTMLGenerator {
public:
    virtual ~HTMLGenerator() = 0;
    virtual std::string generate() = 0;
};

class QuarterlyReportTableHeaderGenerator : public HTMLGenerator {
public:
    virtual std::string generate() {
        return "<tr><td>Department</td><td>Manager</td><td>Profit</td><td>Expenses</td></tr>";
    }
};

// Inside QuarterlyReportGenerator.cpp (no change to QuarterlyReportGenerator.h!):
QuarterlyReportTableHeaderGenerator headerGen;
pageText += headerGen.generate();
```

- **Outcome:** Ships TDD-tested HTML header logic without touching legacy headers or spending a day breaking QuarterlyReportGenerator's database/build dependencies.

### How to Apply
1. Name the sprouted class thoughtfully so it aligns with existing domain abstractions (e.g., `*Generator` rather than `*Producer`).
2. Write and comment out its instantiation + method call in the source method, passing required local variables to its constructor.
3. Build the sprouted class test-first via TDD, include it strictly in the implementation file (`.cpp` in C++), and uncomment the call.
- **Where to use:** Uninstantiable/uncompilable legacy classes under time pressure, or when adding a distinct new responsibility alongside an existing class.
- **When NOT to use:** Avoid excessive Sprout Classes when the host class is easy to instantiate and the logic trivially belongs there—unnecessary sprouts raise conceptual complexity.
- **Verification:** The sprouted class compiles and passes unit tests in isolation with zero dependency on the legacy host class (and zero edits to legacy C++ `.h` files).

### Trade-Offs & Common Mistakes
- **Sprout Class vs. spending a day putting a bloated C++ class into a test harness?** Sprout Class trades a modest rise in conceptual complexity (another small class to navigate) for immediate TDD safety and zero C++ header recompilation penalty.
- [Anti-pattern] Passing the tangled legacy `this` object directly into the sprouted class's constructor instead of extracting only the needed local variables.
- [Anti-pattern] Giving sprouted classes awkward throwaway names (`*Helper`, `*Producer`) when domain-aligned naming (`*Generator`) can fold into a clean interface.

### Links
- [extends] **legacy-code/takes-forever-build-dependencies**: Chapter 7 builds on Sprout Class's C++ header-isolation benefit to systematically break compile-time dependency chains.
- [extends] **legacy-code/big-class-responsibilities**: Chapter 20 continues the responsibility-extraction journey seeded by Sprout Class (such as pulling date checks away from `TaxCalculator`).

- **Search terms:** Sprout Class QuarterlyReportGenerator QuarterlyReportTableHeaderProducer QuarterlyReportTableHeaderGenerator HTMLGenerator TaxCalculator 6 steps C++ header compilation conceptual complexity

---

## §6.4 · Wrap Method: Avoiding Temporal Coupling in Employee::pay() (Form 1 Rename & Form 2 New Name), Exact Steps & Naming Trade-Off (pp. 67–70)

> **Plain idea:** Adding new code to an existing method just because both must happen at the same time creates nasty temporal coupling. Wrap Method keeps existing methods from growing at all—either renaming the old method (`pay()` -> `private dispatchPayment()`) behind a new wrapper with the original signature (Form 1) or creating a new opt-in wrapper (`makeLoggedPayment()`, Form 2, Kent Beck 1996)—trading away intertwining for explicit independence at the cost of sometimes inventing awkward names for the old method.

Feathers opens **Wrap Method** by naming a classic structural disease from early programming: **temporal coupling**—grouping two unrelated operations in the same method solely because they have to execute at the same time (p. 67). Later, when you need one without the other, they have grown together without a seam.

Using Java `Employee::pay()` (p. 68)—which sums daily `timecards` in `payPeriod` and calls `payDispatcher.pay(this, date, amount)`—suppose a new requirement demands logging the employee's name to a reporting file whenever we pay an employee. Feathers demonstrates **two distinct forms of Wrap Method** (pp. 68–70):

**Form 1 — Preserve Original Name (transparent to all existing callers, pp. 68, 70)**: Rename `pay()` to `private void dispatchPayment()` (carefully applying `Preserve Signatures (312)`), create a brand-new `public void pay()` calling `logPayment(); dispatchPayment();`, and develop `logPayment()` test-first. Existing callers continue calling `pay()` unchanged. **Exact 4 Steps (p. 70)**: (1) Identify a method you need to change. (2) If the change can be formulated as a single sequence of statements in one place, rename the method and create a new method with the same name and signature as the old method (`Preserve Signatures (312)`). (3) Place a call to the old method in the new method. (4) Develop a method for the new feature test-first (TDD, 88) and call it from the new method.

**Form 2 — Introduce New Method Name (explicit opt-in for callers, pp. 69–70, citing Kent Beck, *Smalltalk Patterns: Best Practices*, Pearson Education, 1996)**: Leave `public void pay()` untouched, develop `private void logPayment()`, and add `public void makeLoggedPayment()` calling `logPayment(); pay();` so callers can choose paid-with-logging or plain `pay()`. **Exact 3 Steps (p. 70)**: (1) Identify a method you need to change. (2) If formulated as a single sequence in one place, develop a new method for it using TDD (88). (3) Create another method that calls the new method and the old method.

**Advantages & Disadvantages (pp. 69–70)**: Note the constraint that the new feature must run **before or after** (not intertwined inside) the old logic—which Feathers actually celebrates! *Advantages*: unlike Sprout Method/Class (which lengthen existing methods by >=1 line), **Wrap Method does NOT increase the size of existing methods**, and explicitly keeps new functionality independent of old functionality. *Primary Disadvantage*: **poor names**—renaming `pay()` to `dispatchPayment()` is a stretch because it both calculates and dispatches pay (with tests or safe `Extract Method (415)`, you would later split `calculatePay()` and `dispatchPayment(amount)` so `pay()` reads cleanly as `logPayment(); Money amount = calculatePay(); dispatchPayment(amount);`).

### Principle: Wrap Before/After Behavior to Prevent Temporal Coupling Without Growing Legacy Methods
- **Rule:** When a new peer-importance requirement runs strictly before or after an existing method, wrap it—using Form 1 (rename + keep signature) for all existing callers or Form 2 (new wrapper name) for selective opt-in.
- **Rationale:** Wrapping introduces a clean seam, adds zero lines to the brittle legacy method body, and keeps temporally adjacent responsibilities structurally independent.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Defines temporal coupling and walks through Java `Employee::pay()` wrapped via Form 1 (`private dispatchPayment()` + new `pay()`) and Form 2 (`makeLoggedPayment()`, attributing it to Kent Beck's *Smalltalk Patterns: Best Practices*, 1996) (pp. 67–69).
- Provides exact step-by-step lists for BOTH Form 1 (4 steps, citing `Preserve Signatures (312)`) and Form 2 (3 steps) (p. 70).
- Contrasts advantages (zero size growth on existing methods, explicit independence) against the primary disadvantage (awkward renamed method names like `dispatchPayment()` until `Extract Method (415)` can split `calculatePay()`) (pp. 69–70).

**What we infer:**
- Always check for subclass overrides before applying Form 1 rename on a non-final method: renaming `pay()` to `private dispatchPayment()` could break a subclass overriding `pay()` if you skip verifying the hierarchy.

*The Java listings below reproduce Feathers' exact `Employee::pay()` Form 1 (p. 68) and Form 2 (p. 69) examples.*

### Worked Example (Created): Wrapping Employee::pay() — Form 1 (All Callers) vs. Form 2 (Explicit Opt-In) (Book Example, pp. 68–70)
- **Scenario:** Every time (Form 1) or selectively when (Form 2) an employee is paid via Employee.pay(), log the employee's name to a reporting file without cluttering the timecard loop.
- **Implementation:** Form 1 renames `pay()` -> `private dispatchPayment()` and creates a new `public void pay()` calling `logPayment(); dispatchPayment();`. Form 2 keeps `pay()` unchanged and adds `public void makeLoggedPayment()` calling `logPayment(); pay();`.

```text
// FORM 1 (Transparent to all callers, p. 68):
public class Employee {
    private void dispatchPayment() { /* original untouched pay() body */ }
    public void pay() {
        logPayment();
        dispatchPayment();
    }
    private void logPayment() { /* TDD-developed */ }
}

// FORM 2 (Explicit opt-in, Kent Beck 1996, p. 69):
public class Employee {
    public void makeLoggedPayment() {
        logPayment();
        pay();
    }
    public void pay() { /* original untouched body */ }
    private void logPayment() { /* TDD-developed */ }
}
```

- **Outcome:** Adds TDD-tested payment logging without increasing the legacy method's size or tangling logging inside the timecard calculation loop.

### How to Apply
1. Confirm the new behavior executes strictly before or after the existing method (not interleaved mid-loop).
2. Choose Form 1 (rename old method + preserve original signature) if EVERY existing call needs the new behavior, or Form 2 (new wrapper method name) if callers should opt in explicitly.
3. Develop the new behavior method via TDD and keep the wrapper method short and high-level.
- **Where to use:** When the new feature is as important as the existing work (e.g., logging, auditing, notifications) and executes before/after the original method.
- **When NOT to use:** Avoid Wrap Method if the new logic must run mid-algorithm inside the existing method (use Sprout Method) or if the class is already bloated with unrelated responsibilities (use Wrap Class).
- **Verification:** Original method line count did not grow, original public signature was preserved (Form 1), and new helper method is unit-tested.

### Trade-Offs & Common Mistakes
- **Sprout Method vs. Wrap Method?** Use Sprout Method when the existing method communicates a clear algorithm and the new work is a subordinate step inside it; use Wrap Method when the new feature is as important as the old work and belongs at the same high-level abstraction.
- [Anti-pattern] Stuffing logging/auditing directly into the bottom of `pay()`, creating irreversible temporal coupling.
- [Anti-pattern] Changing parameter types when renaming the old method in Form 1 instead of preserving signatures verbatim.

### Links
- [extends] **legacy-code/safe-editing-without-tests**: Chapter 23 defines `Preserve Signatures` (p. 312), explicitly cited in Step 2 of Wrap Method Form 1 on p. 70.
- [extends] **legacy-code/appendix-refactoring**: Appendix: Refactoring (`Extract Method`, p. 415) is the follow-up refactoring Feathers cites on p. 70 to heal `dispatchPayment()`'s awkward name once tests exist.

- **Search terms:** Wrap Method temporal coupling Employee pay dispatchPayment makeLoggedPayment Kent Beck Smalltalk Patterns Preserve Signatures 4 steps 3 steps poor names Extract Method

---

## §6.5 · Wrap Class (Decorator LoggingEmployee & ToolController Sidebar vs. Plain LoggingPayDispatcher), 4 Steps, Decision Criteria & Summary (pp. 71–76)

> **Plain idea:** Wrap Class adds behavior to an existing class WITHOUT adding a single line to that class—either transparently across many callers using the Decorator pattern (`LoggingEmployee`, or `ToolControllerDecorator` in the sidebar—used sparingly because nested decorators peel like an eye-watering onion) or in one/two call sites via a plain wrapper (`LoggingPayDispatcher`). Choose Wrap Class when the new behavior is completely independent or when a god class (10–15 responsibilities) is so bloated you put 'a stake in the ground' to stop making it worse.

**Wrap Class** (pp. 71–76) is the class-level companion to Wrap Method: instead of adding new behavior to `Employee`, put it in a separate wrapper class that holds an `Employee` and delegates to `employee.pay()`. If you cannot instantiate `Employee` in a test harness, apply `Extract Implementer (356)` or `Extract Interface (362)` first so the wrapper accepts the interface.

**Variant 1 — Decorator Wrapper (many callers, pp. 71–72)**: `class LoggingEmployee extends Employee` accepts `Employee e`, implements `pay()` (`logPayment(); employee.pay();`), and forwards every other `Employee` method callers use—transparently adding logging across all existing `pay()` callers at once. In the two-page sidebar **'The Decorator Pattern'** (pp. 72–73), Feathers illustrates runtime composition with an industrial process-control `ToolController` having 5 methods (`raise()`, `lower()`, `step()`, `on()`, `off()`): rather than suffering a combinatorial subclass explosion for alarms, logging, and neighbor notifications, define `abstract class ToolControllerDecorator extends ToolController` forwarding all 5 operations, subclass it with `StepNotifyingController(ToolController, List notifyees)` overriding `step()`, and nest decorators around a concrete 'basic' class (`ACMEController`): `new StepNotifyingController(new AlarmingController(new ACMEController()), notifyees)`. Feathers warns to use Decorator sparingly: navigating nested decorators is **'like peeling away the layers of an onion. It is necessary work, but it does make your eyes water.'**

**Variant 2 — Non-Decorator Wrapper (1–2 callers, pp. 73–74)**: When logging is needed in only one or two places, skip decorator inheritance and write a plain wrapper class `LoggingPayDispatcher(Employee e)` whose `pay()` calls `employee.pay(); logPayment();`—keeping things simple while letting the wrapper evolve into a higher-level domain concept.

**Exact 4 Steps for Wrap Class (p. 74)**: (1) Identify a method where you need to make a change. (2) If the change can be formulated as a single sequence of statements in one place, create a class that accepts the wrapped class as a constructor argument (using `Extract Implementer (356)` or `Extract Interface (362)` if needed to instantiate in a test harness). (3) Create a method on that class via TDD (88) that does the new work, and write another method calling the new method and the old method on the wrapped class. (4) Instantiate the wrapper class where you need to enable the new behavior.

**Decision Criteria Across All Four Tactics (pp. 74–75)**: *Sprout Method vs. Wrap Method*: Sprout Method when the existing method communicates a clear algorithm; Wrap Method when the new feature is as important as the old work (yielding a clean high-level algorithm). *Two Tipping Cases for Wrap Class (higher threshold, p. 75)*: (1) The behavior to add is **completely independent**, and you don't want to pollute the existing class with unrelated or low-level behavior; (2) The class has **grown so large** (10–15 responsibilities) that you cannot stand to make it worse—wrapping puts **'a stake in the ground'** and creates a roadmap for future decomposition. Feathers addresses coworkers resisting that first wrapper ('looks more complicated for a tiny feature!'): consistent small improvements gradually transform 'murky slime' into code that surprises you months later.

**Chapter Summary (p. 76)**: Sprout and Wrap tactics initially leave new methods and classes sprouting around 'the carcasses of the old big classes.' Over time, two healthy forces kick in: **familiarity** (repeatedly inspecting the big class makes it less scary) and **sheer tiredness** ('getting tired of looking at the trash in your living room, and you want to take it out')—motivating teams naturally to tackle Chapter 9 and Chapter 20.

### Principle: Wrap a Class to Protect Cohesion or Put a Stake in the Ground Against God-Class Growth
- **Rule:** Use a Decorator wrapper (`Extract Implementer`/`Extract Interface`) when transparent behavior must wrap many callers, a plain non-decorator wrapper for 1–2 call sites, and avoid deep onion-like decorator nesting.
- **Rationale:** Wrap Class stops god classes from absorbing unrelated responsibilities, enables 100% TDD on the new behavior, and signals an architectural extraction boundary for future sprints.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstrates Decorator-style `LoggingEmployee extends Employee` (via `Extract Implementer (356)` or `Extract Interface (362)`) vs. non-decorator `LoggingPayDispatcher(Employee e)` (pp. 71–74).
- Includes the 2-page 'The Decorator Pattern' sidebar (`ToolController` with `raise/lower/step/on/off`, `ToolControllerDecorator`, `StepNotifyingController`, `AlarmingController`, `ACMEController`, and the eye-watering onion warning) (pp. 72–73).
- Provides the exact 4-step Wrap Class procedure (p. 74), Sprout Method vs. Wrap Method guidance, and the 2 tipping cases for Wrap Class (completely independent behavior; or 10–15 responsibility god class where wrapping puts a 'stake in the ground') (pp. 74–75).
- Closes with the 'carcasses of old big classes', familiarity, and 'trash in your living room' summary pointing to Ch. 9 and Ch. 20 (p. 76).

**What we infer:**
- Notice a subtle minor typo in the book's p. 74 `LoggingPayDispatcher` snippet (`private Employee e;` field vs. `employee.pay();` inside `pay()`): in real code keep the field name consistent (`this.employee = e;`).

*The Java listings below reproduce Feathers' exact `LoggingEmployee` (p. 71), `ToolControllerDecorator`/`StepNotifyingController` (pp. 72–73), and `LoggingPayDispatcher` (pp. 73–74) examples.*

### Worked Example (Created): Decorator Wrapper (LoggingEmployee & ToolControllerDecorator) vs. Plain Wrapper (LoggingPayDispatcher) (Book Examples, pp. 71–74)
- **Scenario:** Add payment logging to `Employee` without touching `Employee`—either transparently for many callers (Decorator) or at a single call site (Plain Wrapper)—plus compose runtime behaviors on industrial `ToolController`.
- **Implementation:** Use Decorator (`LoggingEmployee`, `ToolControllerDecorator` wrapping `ACMEController`) when polymorphism across many callers is needed; use plain `LoggingPayDispatcher(Employee)` when only 1–2 call sites need the wrapped behavior.

```text
// 1. Decorator Wrap Class (many callers, p. 71) — after Extract Implementer/Interface on Employee
class LoggingEmployee extends Employee {
    private Employee employee;
    public LoggingEmployee(Employee e) { employee = e; }
    public void pay() { logPayment(); employee.pay(); }
    private void logPayment() { /* TDD */ }
}

// 2. Decorator Pattern Sidebar (pp. 72-73) — composing runtime behaviors around basic ACMEController
ToolController controller = new StepNotifyingController(
    new AlarmingController(new ACMEController()), notifyees);

// 3. Non-Decorator Wrap Class (1-2 callers, pp. 73-74)
class LoggingPayDispatcher {
    private Employee employee;
    public LoggingPayDispatcher(Employee e) { this.employee = e; }
    public void pay() { employee.pay(); logPayment(); }
    private void logPayment() { /* TDD */ }
}
```

- **Outcome:** Adds completely independent, TDD-verified behavior with zero lines added to the legacy class, matching wrapper complexity strictly to caller count.

### How to Apply
1. Verify one of Feathers' two Wrap Class triggers holds: completely independent behavior OR an overly huge class (10–15 responsibilities) needing a 'stake in the ground'.
2. Count callers: many existing callers -> Decorator (via Extract Implementer/Extract Interface); 1–2 callers -> plain non-decorator wrapper class.
3. Develop the new behavior method on the wrapper via TDD, delegate to the wrapped object, and wire instantiation at the enabling call site.
- **Where to use:** Cross-cutting concerns (logging, alarms, auditing, notifications) or halting further growth of massive multi-responsibility classes.
- **When NOT to use:** Avoid stacking many layers of Decorators when debugging readability suffers ('peeling an onion makes your eyes water'), and avoid Wrap Class for tiny cohesive steps that belong inside a small, testable host class.
- **Verification:** Zero new business-logic lines were added to the wrapped legacy class, and the wrapper class passes fast isolated unit tests using a fake of the extracted interface.

### Trade-Offs & Common Mistakes
- **Decorator Wrap Class vs. Non-Decorator Wrap Class?** Decorator transparently covers many existing call sites at once and supports runtime nesting, but requires forwarding the full interface and hurts debuggability if over-nested; Non-Decorator wrappers require zero interface forwarding and stay dead simple when only 1–2 sites need the behavior.
- [Anti-pattern] Forcing a full Decorator hierarchy implementing 20 forwarding methods when only a single caller needs logging.
- [Anti-pattern] Stacking 5+ nested Decorators on top of each other until tracing a call feels like peeling an onion.

### Links
- [extends] **legacy-code/big-class-responsibilities**: Chapter 20 directly follows up on Wrap Class's 'stake in the ground' for 10–15 responsibility god classes using Feature Sketches and SRP/ISP decomposition.
- [extends] **legacy-code/dependency-breaking-techniques**: Chapter 25 details `Extract Implementer` (p. 356) and `Extract Interface` (p. 362), both invoked in Step 2 of Wrap Class on p. 74.

- **Search terms:** Wrap Class LoggingEmployee Extract Implementer Extract Interface Decorator Pattern ToolController ToolControllerDecorator StepNotifyingController AlarmingController ACMEController onion LoggingPayDispatcher 4 steps stake in the ground murky slime carcasses

---

## All 0 Inspected Figures (Original Redraws)
