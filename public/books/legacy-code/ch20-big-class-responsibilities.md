# WELC Chapter 20: This Class Is Too Big and I Don't Want It to Get Any Bigger

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 245–268 (PDF 268–291)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch20-big-class-responsibilities
- **Ledger Coverage:** 18 extracted, 0 merged, 0 skipped (18/18 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Big classes breed confusion, concurrent team thrashing, and 'over-encapsulation rot' that pushes teams back into Edit-and-Pray. Stop adding to them via Sprout Class/Method, then dismantle them incrementally using the Single-Responsibility Principle (SRP) and Feathers' 7 Heuristics—including Feature Sketches (arrows reversed from Effect Sketches, pointing from user to used feature to reveal clusters like `FeeCalculator` inside `Reservation`) and two-stage SRP/ISP decomposition (`ScheduledJob` delegating internally first, then segregating client interfaces via `JobController` / `StandardJobController`). Avoid destabilizing refactoring binges: break classes down as needed, using a careful 7-step `MOVING`-prefix protocol (guarding against variable shadowing and inherited method overrides!) whenever tests cannot yet be written.

## §20.1 · 3 Big-Class Problems, Single-Responsibility Principle (`RuleParser`) & Heuristics #1–#4 (Method Grouping, Hidden Methods, Decisions & `Reservation` Feature Sketches, Figures 20.1–20.10) (pp. 245–260)

> **Plain idea:** Big classes hurt teams in three ways: confusion, concurrent task-scheduling thrashing, and over-encapsulation rot that breaks testability. Stop growth with `Sprout Class`/`Sprout Method`, then discover hidden responsibilities (not inventing them—revealing what's already there!) using SRP (`RuleParser` -> 4 roles, Figs. 20.1–20.3) and Heuristics #1–#4: (1) Group Methods (team poster boards), (2) Look at Hidden Methods (`nextTerm`/`hasMoreTerms` -> `TermTokenizer`), (3) Look for Decisions That Can Change (extract high-level intent methods first), and (4) Look for Internal Relationships via Feature Sketches—arrows reversed from Effect Sketches—exposing `FeeCalculator` inside `Reservation` (Figs. 20.4–20.10).

**3 Problems with Big Classes & SRP (`RuleParser`, Figures 20.1–20.2, pp. 245–249):** Big classes cause: (1) **Confusion** (50–60 methods and huge field lists obscure impact); (2) **Task Scheduling Thrashing** (20 responsibilities mean multiple developers collide on the same file in one iteration); (3) **Pain to Test / Over-Encapsulation** (*'when we encapsulate too much, the stuff inside rots and festers'*, pushing teams back into Edit-and-Pray!). Immediate containment: `Sprout Class` (63) and `Sprout Method` (59)—and note **`Sprout Method`'s subtle extra decomposition benefit (p. 246)**: identifying and naming another thing the big class does gives clear **hints about how to break the class down** later. **Single-Responsibility Principle (SRP, p. 246):** *'Every class should have a single responsibility: It should have a single purpose in the system, and there should be only one reason to change it'* (NOT naively one method per class!). On `RuleParser` (Fig. 20.1), grouping names reveals **4 responsibilities**: Parsing, Expression evaluation, Term tokenization (`nextTerm`, `hasMoreTerms`), and Variable management (`addVariable`, `variables`). A clean greenfield sketch yields 5 classes (`RuleEvaluator`, `RuleParser`, `SymbolTable`, `TermTokenizer`, `{abstract} Expression`, Fig. 20.2)—which Feathers cautions can be a 'castle in the sky' (`SymbolTable` is meager vs. a HashMap) unless reached incrementally. Feathers also critiques separating parsing from evaluation in Fig. 20.2 (**p. 248**): **it could be overkill**—small language interpreters often evaluate directly as they parse (convenient initially, though it stops scaling as the language grows).

**Heuristics #1, #2 & #3 for Seeing Responsibilities (Figure 20.3, pp. 249–251):**
- **Heuristic #1 — Group Methods (pp. 249–250):** Write all method names with access modifiers and cluster similar names; put large classes on **poster boards in the team room** so everyone debates groupings, then extract on-demand when modifying a grouped method.
- **Heuristic #2 — Look at Hidden Methods (pp. 250–251):** Many `private`/`protected` methods signal **'another class in the class dying to get out.'** Making `nextTerm()` and `hasMoreTerms()` public on `RuleParser` looks weird, yet making them public on **`TermTokenizer`** (Fig. 20.3) makes them cleanly testable while keeping `RuleParser` just as encapsulated!
- **Heuristic #3 — Look for Decisions That Can Change (p. 251):** Method names like `updateScreen()` hide mixed abstraction levels; look for hard-coded decisions already made (DB access, API calls), extract high-level intention methods first, and watch clean resource classes appear.

**Heuristic #4 — Internal Relationships & Feature Sketches (`Reservation`, Figures 20.4–20.10, pp. 251–260):** Draw circles for instance variables (skip constructors!), add circles for methods, and draw arrows **FROM each method TO every variable/method it uses** (Figs. 20.4–20.6). **Key distinction callout (p. 254):** Feature Sketch arrows are **REVERSED from Effect Sketches** (Feature Sketches point toward what is *used*; Effect Sketches point toward what is *impacted*)—both are disposable 10-minute whiteboard tools! In `Reservation`, two tight clusters connect via **one single pinch point (`getTotalFee -> getPrincipalFee`)**. Circling the big left 7-item cluster (Figs. 20.7–20.8) creates an awkward unnamed `?` class (really just `Reservation` itself!). **Flipping the circle** around `{getTotalFee, getAdditionalFees, addFee, fees}` (Fig. 20.9) reveals **`FeeCalculator`** (Fig. 20.10): `Reservation.getTotalFee()` computes `int baseFee = getPrincipalFee();` and delegates `calculator.getTotalFee(baseFee);` (keeping `getPrincipalFee()` on `Reservation` because it uses 3 `Reservation` fields!). Note: **the lines your circle crosses define the interface of the extracted class**, and circling alternatives sharpens team naming skill.

### Principle: Discover Hidden Classes Inside Monoliths Using SRP, Hidden-Method Signals, and Feature Sketches (Where Crossed Edges Define the New Interface)
- **Rule:** Map internal method-to-field usage with a disposable 10-minute Feature Sketch, circle tight clusters separated by narrow pinch points, test candidate names (flipping the circle if the extracted class steals the host's identity), and pass primitive/computed values across the boundary.
- **Rationale:** Feature Sketches expose both responsibility clusters and internal dependency structure simultaneously, preventing awkward splits (`?` class) before writing a single line of refactoring.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Names the 3 big-class problems (confusion, task scheduling thrashing, over-encapsulation rot) and SRP with `RuleParser` (Figs. 20.1–20.2) (pp. 245–249).
- Presents Heuristics #1 (Group Methods + team poster boards), #2 (Hidden Methods -> `TermTokenizer`, Fig. 20.3), #3 (Decisions That Can Change, `updateScreen()`), and #4 (Internal Relationships + `Reservation` Feature Sketches, Figs. 20.4–20.10) (pp. 249–260).
- Explains reversed arrow direction between Feature Sketches and Effect Sketches (p. 254) and how crossed edges define the extracted class's interface (p. 260).
- Notes `Sprout Method`'s subtle decomposition bonus: identifying and naming another thing the big class does gives hints about how to break the class down later (p. 246).
- Cautions that separating parsing from evaluation in Fig. 20.2 could be overkill—small language interpreters often evaluate as they parse (convenient early on, though it stops scaling as the language grows) (p. 248).

**What we infer:**
- The 'naming test' on Figure 20.8 (`?` class) is an instant sanity check: if the extracted cluster wants the original class's exact name, flip your circle to extract the *smaller* satellite responsibility (`FeeCalculator`) instead.

*The code reproduces Feathers' exact `Reservation` -> `FeeCalculator` delegation (`getTotalFee(baseFee)`) from p. 259.*

### Worked Example (Created): Extracting `FeeCalculator` from `Reservation` via Feature Sketch Flipping (Figures 20.6–20.10, pp. 255–259)
- **Scenario:** `Reservation` has 5 fields and 6 methods forming two clusters joined only by `getTotalFee() -> getPrincipalFee()`. Extracting the larger left cluster produces a nameless `?` class.
- **Implementation:** Flip the circle around `{fees, addFee, getAdditionalFees, getTotalFee}` to create `FeeCalculator`, compute `int baseFee = getPrincipalFee();` inside `Reservation`, and pass `baseFee` into `calculator.getTotalFee(baseFee)`.

```text
public class Reservation {
    private FeeCalculator calculator = new FeeCalculator();
    public void addFee(FeeRider fee) { calculator.addFee(fee); }
    public int getTotalFee() {
        int baseFee = getPrincipalFee(); // Stays on Reservation (reads duration, dailyRate, customer)
        return calculator.getTotalFee(baseFee);
    }
}
```

- **Outcome:** Cleanly splits fee accumulation into `FeeCalculator` while keeping `Reservation` cohesive around booking duration and rates.

### How to Apply
1. Contain immediate bloat with `Sprout Class` or `Sprout Method` while mapping existing responsibilities.
2. Run Heuristics #1–#3: group method names (poster boards), inspect clusters of private/protected helpers (`TermTokenizer`), and extract high-level intent methods hiding fixed technical decisions.
3. Draw a 10-minute Feature Sketch (circles for fields & methods, arrows pointing FROM user TO used), circle tight clusters, and flip the circle if the extracted group has no better name than the original class.
- **Where to use:** 50+ method legacy classes with mixed instance variables and dense private helper clusters.
- **When NOT to use:** Do not mistake SRP for 'every class should have one method', and don't chase greenfield 5-class castles in the sky (`SymbolTable`) when incremental extraction serves better.
- **Verification:** The extracted class owns a clear domain name, cohesive fields, and a narrow boundary interface matching the edges crossed in the Feature Sketch.

### Trade-Offs & Common Mistakes
- **Keep `getPrincipalFee()` on `Reservation` vs. move it to `FeeCalculator`?** Moving it would align strictly with the name `FeeCalculator`, yet `getPrincipalFee()` reads three of `Reservation`'s fields (`duration`, `dailyRate`, `customer`)—keeping it on `Reservation` and passing `baseFee` avoids awkward data plumbing.
- [Anti-pattern] Extracting the larger core cluster (`?` class) instead of flipping the Feature Sketch to extract the smaller satellite responsibility (`FeeCalculator`).
- [Anti-pattern] Reversing Feature Sketch arrow direction by mixing it up with Effect Sketches halfway through a whiteboard session.

### Links
- [contrasts-with] **legacy-code/reasoning-about-effects**: Explicitly contrasts Chapter 20's Feature Sketches (user -> used, for class decomposition) against Chapter 11's Effect Sketches (cause -> impacted, for test placement) on p. 254.

- **Search terms:** Big classes confusion task scheduling over-encapsulation rot Single-Responsibility Principle SRP RuleParser RuleEvaluator SymbolTable TermTokenizer Expression Heuristic 1 Group Methods poster boards Heuristic 2 Hidden Methods Heuristic 3 Decisions updateScreen Heuristic 4 Internal Relationships Feature Sketch reversed arrows Reservation FeeCalculator

---

## §20.2 · Heuristics #5–#7, Implementation vs. Interface SRP & ISP (`ScheduledJob`, Figs. 20.11–20.14), Strategy (No Binges) & 7-Step `MOVING`-Prefix Extract Class Without Tests (pp. 260–268)

> **Plain idea:** Heuristic #5 describes a class in a single sentence to separate its primary role and distinguishes **Implementation-level SRP** (fix FIRST via internal delegation/facade, Fig. 20.12) from **Interface-level SRP** (fix later via the Interface Segregation Principle — `JobController` -> `StandardJobController` whittling `ScheduledJob`'s public surface, Figs. 20.13–20.14), rounded out by Heuristic #6 (Scratch Refactoring), Heuristic #7 (Focus on Current Work), and reading open-source code. Strategically, avoid risky refactoring binges—extract on demand. Tactically, when you cannot get a monster class under test yet, follow Feathers' 7-step `MOVING`-prefix Extract Class procedure—searching manually for variable shadowing instead of leaning on the compiler!

**Heuristic #5 — Primary Responsibility, Two SRP Levels & ISP (`ScheduledJob`, Figures 20.11–20.14, pp. 260–264):** Describe the class in **one sentence** ('does this, and this, and that...') to pinpoint its core purpose. Distinguish **Interface-level SRP** (bloated public API like 17+ method `ScheduledJob`, Fig. 20.11) from **Implementation-level SRP** (actually executing everything vs. acting as a clean Facade delegating to `JobPool`, `ScheduledJobView`, `ResourceAcquisition`, `JobController`, Fig. 20.12). **Implementation-level SRP matters MOST first** and paves the way for Interface-level SRP! To fix Interface-level SRP, apply the **Interface Segregation Principle (ISP, p. 263 callout)**: create client-specific interfaces (`«interface» JobController` with `run`, `pause`, `resume`, `isRunning`) implemented by `ScheduledJob` (Fig. 20.13)—hiding unrelated methods AND preventing client recompilation! Next, invert delegation (Fig. 20.14): create `StandardJobController(ScheduledJob) implements JobController` delegating to `ScheduledJob` so those 4 methods disappear from `ScheduledJob`—noting this is tougher because you may have to expose extra methods on `ScheduledJob` and update clients under client tests.

**Heuristics #6, #7 & Other Techniques (pp. 264–265):** **Heuristic #6 — When All Else Fails, Do Some Scratch Refactoring (212)** (remembering it's an artificial learning pass). **Heuristic #7 — Focus on the Current Work:** providing a new variation right now often pinpoints the exact responsibility to extract for substitution. **Other Techniques (p. 265):** Read design-pattern books AND **read other people's open-source code**, studying how class names correspond to method names.

**Strategy — Avoid Refactoring Binges (pp. 265–266):** Even careful test-backed **refactoring binges** temporarily destabilize systems (viable only early in a release cycle if time & risk allow). Best strategy: identify responsibilities, share them across the team, and **extract incrementally on an as-needed basis** to spread risk while shipping features.

**Tactics — 7-Step Conservative `MOVING`-Prefix Extract Class Without Tests & Inheritance Traps (pp. 266–268):** With tests (or testing via public callers like `RuleParser.evaluate` covering private `hasMoreTerms`/`nextTerm`), use Martin Fowler's *Refactoring* (1999) `Extract Class`. **Without tests, follow Feathers' 7 exact steps (pp. 267–268):**
1. Identify a responsibility to separate.
2. Move its instance variables into a separate section of the class declaration.
3. Extract bodies of whole methods to move into new methods prefixed with **`MOVING`** (`Preserve Signatures` p. 312 if manual) in that section.
4. Extract partial-method chunks with the **`MOVING`** prefix into that section.
5. **Text-search the class AND ALL SUBCLASSES** to ensure zero moved variables are used outside moved methods — **DO NOT `Lean on the Compiler` here!** Reason: **variable shadowing** (commenting out a subclass field that shadows a superclass field silently exposes the hidden superclass variable instead of producing a compile error!).
6. Move the separated variables and `MOVING*` methods to the new class, hold an instance in the old class, and `Lean on the Compiler (315)` to route calls to that instance.
7. Remove the `MOVING` prefix and `Lean on the Compiler` to update call sites.
**Two subtle inheritance hazards (p. 268):** moving an *overriding* method directly causes callers to invoke the superclass implementation (which Step 3's `MOVING` body-extraction avoids!) and variable shadowing (do Step 5 carefully with a partner!). **After Extract Class (p. 268):** Beware **overambition**—don't cling to an ideal Scratch Refactoring blueprint; move working code steadily in a better direction!

### Principle: Fix Implementation-Level SRP First on Demand, Segregate Interfaces via ISP Later, and Guard Testless Extractions Against Shadowing and Overrides
- **Rule:** Decompose god classes incrementally when touched (avoiding binges): delegate internally first (implementation SRP), apply ISP (`JobController` -> `StandardJobController`) when client tests allow, and use the 7-step `MOVING`-prefix protocol with manual subclass text search whenever tests are absent.
- **Rationale:** Incremental implementation-first extraction spreads risk, avoids breaking clients prematurely, and prevents silent inheritance bugs during testless Extract Class.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Presents Heuristic #5 (one-sentence summary), Implementation vs. Interface SRP, ISP callout, and `ScheduledJob` Figures 20.11–20.14 (`JobPool`, `ScheduledJobView`, `ResourceAcquisition`, `JobController`, `StandardJobController`) (pp. 260–264).
- Presents Heuristics #6 (Scratch Refactoring), #7 (Focus on Current Work), Other Techniques (reading open-source code), and Strategy (avoiding refactoring binges; break down as-needed) (pp. 264–266).
- Details the exact 7-step `MOVING`-prefix Extract Class without tests, explicitly forbidding `Lean on the Compiler` in Step 5 due to variable shadowing, explaining override-move hazards, and warning against overambition in 'After Extract Class' (pp. 266–268).

**What we infer:**
- Separating Step 5's manual subclass variable search from Step 6's compiler-guided method moves explains why Feathers pairs text search with a second pair of eyes specifically where compilers go silent.

*The blueprint summarizes Feathers' exact 7-step `MOVING`-prefix protocol from pp. 267–268.*

### Worked Example (Created): 7-Step Conservative `MOVING`-Prefix Extract Class Without Tests (pp. 267–268)
- **Scenario:** You must extract a cohesive responsibility out of an uninstantiable legacy subclass hierarchy where writing tests first is currently blocked.
- **Implementation:** Group candidate fields -> extract method bodies as `MOVING*` (leaving original overrides intact!) -> text-search class + ALL subclasses manually for shadowed field uses (NEVER Lean on Compiler here!) -> move to new class & delegate via compiler -> strip `MOVING` prefix via compiler.

```text
1. Pick responsibility  2. Group fields in separate section
3-4. Extract full/partial method bodies as MOVING_<name> (preserves original overrides!)
5. MANUAL TEXT SEARCH (class + ALL subclasses) for field uses — DO NOT Lean on Compiler (shadowing trap!)
6. Move fields + MOVING_* to NewClass -> instantiate in OldClass -> Lean on Compiler to route calls
7. Remove MOVING_ prefix -> Lean on Compiler to update call sites
```

- **Outcome:** Safely extracts cohesive helper classes even without automated tests while dodging both silent superclass-override hijack and variable-shadowing bugs.

### How to Apply
1. Fix Implementation-level SRP first (delegate internally like `ScheduledJob` -> `JobPool`/`ScheduledJobView`/`ResourceAcquisition`/`JobController`).
2. Break classes down incrementally as-needed during regular feature work instead of scheduling week-long refactoring binges.
3. When tests cannot be placed first, execute all 7 `MOVING`-prefix steps with a partner—strictly performing manual text search across all subclasses in Step 5 before moving fields.
4. Once client tests exist, apply ISP (`JobController` -> `StandardJobController`) to whittle down the bloated public interface.
- **Where to use:** Multi-thousand-line god classes (`ScheduledJob`) with dozens of clients and inheritance hierarchies.
- **When NOT to use:** Never rely on `Lean on the Compiler` to detect variable uses in Step 5 of testless Extract Class when inheritance/shadowing could exist.
- **Verification:** Zero shadowed fields were silently exposed, zero inherited overrides were accidentally unhooked, and extracted classes move the design in a cleaner direction without destabilizing releases.

### Trade-Offs & Common Mistakes
- **Week-long refactoring binge vs. incremental as-needed extraction?** Binges temporarily erode system stability even with tests (fit only early in a release cycle); as-needed extraction spreads risk and delivers continuous business value alongside cleaner code.
- [Anti-pattern] Using `Lean on the Compiler` by commenting out a moved field in a subclass—silently binding references to a shadowed superclass variable!
- [Anti-pattern] Moving an overriding method directly out of a subclass without tests, silently redirecting callers to the superclass method.
- [Anti-pattern] Getting overambitious after Extract Class and trying to force the codebase into a rigid Scratch Refactoring dream blueprint.

### Links
- [complements] **legacy-code/takes-forever-build-dependencies**: Chapter 20's Interface Segregation Principle (`JobController` on `ScheduledJob`) delivers the same build-recompilation firewall benefit demonstrated in Chapter 7.

- **Search terms:** Heuristic 5 Primary Responsibility one sentence Implementation vs Interface SRP ScheduledJob JobPool ScheduledJobView ResourceAcquisition JobController Interface Segregation Principle ISP StandardJobController Heuristic 6 Scratch Refactoring Heuristic 7 Current Work open source Strategy refactoring binge MOVING prefix 7 steps variable shadowing overriding method After Extract Class overambitious

---

## All 14 Inspected Figures (Original Redraws)

### Figure 20.1 (p. 247, PDF 270) — RuleParser (4 Tangled Responsibilities in One Class)
- **What it shows:** UML box for `RuleParser` with fields `- current : string`, `- variables : HashMap`, `- currentPosition : int`, only 2 public methods (`+ evaluate(string) : int`, `+ addVariable(string name, int value)`), and 6 private helpers (`branchingExpression`, `causalExpression`, `variableExpression`, `valueExpression`, `nextTerm`, `hasMoreTerms`).
- **How to read:** Group the method names visually into 4 clusters: evaluation (`evaluate` + `*Expression`), tokenization (`nextTerm`/`hasMoreTerms`), parsing (`current`/`currentPosition`), and variable management (`addVariable`/`variables`).
- **Key insight:** Method-name grouping and a high ratio of private-to-public methods immediately expose multiple hidden classes inside a monolith.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-1.svg

```text
[RuleParser: -current, -variables, -currentPosition | +evaluate, +addVariable, -*Expression(4), -nextTerm, -hasMoreTerms]
```

### Figure 20.2 (p. 248, PDF 271) — Rule Classes with Responsibilities Separated (Ideal Sketch)
- **What it shows:** 5-class SRP decomposition: `RuleEvaluator` -> `RuleParser`, `SymbolTable`, and `{abstract} Expression`; `RuleParser` --`«creates»`--> `Expression` and `RuleParser` -> `TermTokenizer`; `Expression` --`«parameter»`--> `SymbolTable`.
- **How to read:** Note this is a hypothetical greenfield vision ('castle in the sky') showing ideal separation—meant as directional inspiration, not an all-at-once rewrite mandate.
- **Key insight:** Seeing the full SRP decomposition clarifies direction while letting teams extract classes incrementally and skip meager abstractions (`SymbolTable`).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-2.svg

```text
[RuleEvaluator] ---> [RuleParser] ---> [TermTokenizer]
   |       |              :
   v       v        <<creates>>
[SymbolTable] <--<<param>>-- [{abstract} Expression]
```

### Figure 20.3 (p. 251, PDF 274) — RuleParser and TermTokenizer (Heuristic #2: Hidden Methods)
- **What it shows:** UML association from `RuleParser (+ evaluate(String) : int)` to extracted `TermTokenizer (+ Tokenizer(String), + nextTerm() : String, + hasMoreTerms() : boolean)`.
- **How to read:** Notice `nextTerm()` and `hasMoreTerms()` became public (`+`) on `TermTokenizer` without exposing them on `RuleParser`'s external API.
- **Key insight:** Extracting a private-method cluster onto its own class turns untestable hidden helpers into clean, directly unit-testable public API.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-3.svg

```text
[RuleParser (+evaluate(String):int)] ---> [TermTokenizer (+Tokenizer(String), +nextTerm(), +hasMoreTerms())]
```

### Figure 20.4 (p. 253, PDF 276) — Variables in the Reservation Class (Feature Sketch Step 1)
- **What it shows:** Five circles arranged diagonally for `Reservation`'s five instance variables: `duration`, `dailyRate`, `date`, `customer`, and `fees`.
- **How to read:** Always begin a Feature Sketch by placing all instance variables on the canvas (skipping constructors, which touch all fields).
- **Key insight:** Starting from fields anchors internal cohesion analysis around actual state ownership.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-4.svg

```text
(duration)  (dailyRate)  (date)  (customer)  (fees)
```

### Figure 20.5 (p. 254, PDF 277) — Feature Sketch Step 2: extend Uses duration
- **What it shows:** Adds method circle `extend` with a blue arrow pointing FROM `extend` TO `duration`.
- **How to read:** Note arrow direction carefully: Feature Sketches point FROM method TO used variable/method—the exact opposite of Effect Sketches.
- **Key insight:** User-to-used arrows visually pull cohesive method/field neighborhoods together.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-5.svg

```text
(extend) ---> (duration)
```

### Figure 20.6 (p. 255, PDF 278) — Complete Feature Sketch for Reservation
- **What it shows:** All 11 circles (5 fields + 6 methods) of `Reservation` wired by usage arrows, exposing two distinct neighborhoods joined solely by the single amber edge `getTotalFee -> getPrincipalFee`.
- **How to read:** Spot the single bridge edge in gold (`getTotalFee -> getPrincipalFee`): that 1-edge waist is a structural pinch point dividing the class cleanly in two.
- **Key insight:** Feature Sketches expose both semantic clusters and exact internal coupling pinch points in under 10 minutes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-6.svg

```text
[{duration, dailyRate, date, customer, extend, extendForWeek, getPrincipalFee}] <-- (getTotalFee) --> [{getAdditionalFees, addFee, fees}]
```

### Figure 20.7 (p. 256, PDF 279) — A Cluster in Reservation (Attempt 1: Big Left Bubble)
- **What it shows:** Feature Sketch of `Reservation` with a dashed blue boundary circling the 7 left-hand features (`duration`, `dailyRate`, `date`, `customer`, `extend`, `extendForWeek`, `getPrincipalFee`).
- **How to read:** Observe the single gold edge crossing out of the blue bubble (`getTotalFee -> getPrincipalFee`) and ask what name fits this big cluster.
- **Key insight:** Circling clusters visually lets you test class boundaries and names cheaply before touching code.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-7.svg

```text
(( duration, dailyRate, date, customer, extend, extendForWeek, getPrincipalFee )) <-- getTotalFee -> getAdditionalFees/addFee/fees
```

### Figure 20.8 (p. 257, PDF 280) — Reservation Using an Unnamed New Class (Awkward Split)
- **What it shows:** UML diagram of `Reservation` delegating `extend(days)` and `extendForWeek()` to an awkwardly unnamed `?` class (`+ extend(days)`, `+ extendForWeek()`, `+ getPrincipalFee()`).
- **How to read:** Look at the `?` class header: the best name for it would be `Reservation` itself—proving we circled the wrong half!
- **Key insight:** Difficulty naming an extracted cluster is a high-signal clue to flip the extraction boundary.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-8.svg

```text
[? (+extend, +extendForWeek, +getPrincipalFee)] <--- [Reservation (+extend<<del>>, +extendForWeek<<del>>, +addFee, +getTotalFee, -getAdditionalFee)]
```

### Figure 20.9 (p. 258, PDF 281) — Seeing Reservation in Another Way (FeeCalculator Cluster)
- **What it shows:** Same `Reservation` Feature Sketch flipped: a dashed green boundary circles the smaller right-hand cluster `{getTotalFee, getAdditionalFees, addFee, fees}` labeled `FeeCalculator`.
- **How to read:** See how `getTotalFee -> getPrincipalFee` crosses outward cleanly—resolved simply by passing `baseFee` as a parameter into `FeeCalculator.getTotalFee(baseFee)`.
- **Key insight:** Flipping the Feature Sketch circle extracts a crystal-clear satellite class (`FeeCalculator`) while keeping `Reservation` true to its name.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-9.svg

```text
Reservation core <--baseFee-- (( FeeCalculator: getTotalFee, getAdditionalFees, addFee, fees ))
```

### Figure 20.10 (p. 259, PDF 282) — Reservation Using FeeCalculator (Clean Extraction)
- **What it shows:** UML association from `Reservation` (`+ extend(days)`, `+ extendForWeek()`, `+ addFee(FeeRider) «delegates»`, `+ getTotalFee()`, `- getPrincipalFee()`) to `FeeCalculator` (`+ addFee(FeeRider)`, `+ getTotalFee(baseFee)`, `- getAdditionalFee()`).
- **How to read:** Compare with Figure 20.8: both classes now carry natural domain names and minimal delegation.
- **Key insight:** Passing computed values (`baseFee`) across the extracted boundary avoids circular back-references between host and extracted collaborator.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-10.svg

```text
[Reservation (+extend, +extendForWeek, +addFee<<del>>, +getTotalFee, -getPrincipalFee)] ---> [FeeCalculator (+addFee, +getTotalFee(baseFee), -getAdditionalFee)]
```

### Figure 20.11 (p. 261, PDF 284) — The ScheduledJob Class (Interface & Implementation SRP Violation)
- **What it shows:** Monolithic UML class box for `ScheduledJob` listing 17+ public methods across scheduling graph (`addPredecessor`/`addSuccessor`), UI (`show`/`refresh`/`isVisible`), execution (`run`/`pause`/`resume`/`isRunning`), persistence (`persist`/`isModified`), and resource locking (`acquireResources`/`releaseResources`).
- **How to read:** Read down the method list: at least 4 distinct responsibilities jump out immediately from the public interface alone.
- **Key insight:** A bloated public API signals SRP violations that can be tackled in two separate phases: implementation first, interface second.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-11.svg

```text
[ScheduledJob: 17+ public methods mixing graph, GUI view, persistence, resource locking & job control]
```

### Figure 20.12 (p. 262, PDF 285) — ScheduledJob with Extracted Implementation Classes (Facade)
- **What it shows:** UML diagram where `ScheduledJob` retains its legacy public interface as a Facade delegating internally to 4 cohesive classes: `JobPool`, `ScheduledJobView`, `ResourceAcquisition`, and `JobController`.
- **How to read:** Notice ZERO client code had to change—SRP is now fixed at the implementation level even though the interface-level violation remains.
- **Key insight:** Turning a god class into an internal Facade fixes the most damaging SRP violation first with zero caller churn.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-12.svg

```text
[ScheduledJob (Facade)] ---> [JobPool] / [ScheduledJobView] / [ResourceAcquisition] / [JobController]
```

### Figure 20.13 (p. 263, PDF 286) — A Client-Specific Interface for ScheduledJob (ISP)
- **What it shows:** UML realization diagram where `ScheduledJob` implements `«interface» JobController (+ run(), + pause(), + resume(), + isRunning())`.
- **How to read:** Job-control clients now depend solely on the 4-method `JobController` interface—no longer recompiling when unrelated `ScheduledJob` code changes.
- **Key insight:** Applying the Interface Segregation Principle shields narrow clients from god-class churn and prepares interface whittling.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-13.svg

```text
<<interface>> JobController (+run, +pause, +resume, +isRunning) < - - - [ScheduledJob]
```

### Figure 20.14 (p. 264, PDF 287) — Segregating the Interface of ScheduledJob (Whittled Interface)
- **What it shows:** UML diagram where `StandardJobController (+ StandardJobController(ScheduledJob), + run(), + pause(), + resume(), + isRunning())` realizes `«interface» JobController` and delegates to slimmed `ScheduledJob` (which NO LONGER declares `run`, `pause`, `resume`, or `isRunning`!).
- **How to read:** Compare the arrow direction with Figure 20.12: delegation inverted from `ScheduledJob -> JobController` to `StandardJobController -> ScheduledJob`, actually shrinking `ScheduledJob`'s public interface!
- **Key insight:** Inverting delegation behind an ISP interface is harder (needs client tests), yet it is the technique that genuinely whittles down a bloated legacy interface.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-14.svg

```text
<<interface>> JobController
       ^
       : (implements)
[StandardJobController(ScheduledJob)] ---> [ScheduledJob (without run/pause/resume/isRunning!)]
```
