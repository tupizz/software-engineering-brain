# WELC Chapter 12: I Need to Make Many Changes in One Area. Do I Have to Break Dependencies for All the Classes Involved?

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 173–184 (PDF 196–207)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch12-many-changes-pinch-points
- **Verification:** 10/10 (2027-01-01) · Ledger 10/10 extracted

> **Plain-language summary:** When a feature scatters edits across three or four tightly coupled legacy classes, breaking dependencies in each class separately can take hours before you even start coding. By tracing effect sketches forward from your change points, you can locate Interception Points—and ideally Pinch Points, narrowings where tests on one or two methods detect changes across many upstream methods and classes. Pinch points serve as natural encapsulation boundaries (even revealing hidden classes like Tokenizer inside Parser), yet they are temporary scaffolding: like drawing a line in a forest to claim territory, delete bulky pinch-point tests once finer unit tests grow beneath them.

## §12.1 · Testing 'One Level Back', Interception Points (Close vs. Distant), and Pinch Points (Single vs. Two-Method in Billing & Inventory, Figures 12.1–12.7) (pp. 173–182)

> **Plain idea:** For a closely scattered change across several legacy classes, testing 'one level back' gives refactoring cover over the whole cluster—as a first step toward unit tests, never a permanent substitute. An Interception Point is any accessible point where you can sense a change's effects; for a single-class edit (`Invoice.getValue` -> `ShippingPricer`), pick an interception point close to the change for safety and easier setup. For multi-class edits (`BillingStatement`, `Invoice`, `Item`, `InventoryControl`), look for a Pinch Point—a narrowing in the effect sketch determined by your change points where tests against 1–2 methods guard many upstream edits.

**Testing 'One Level Back' & The Higher-Level Test Callout (pp. 173–174):** When a closely scattered change touches 3–4 closely related classes, breaking dependencies in each one separately is exhausting. Testing 'one level back'—a public method covering several private methods, or an enclosing object covering collaborating objects—pins down behavior so the internal structure underneath can change radically. **Critical callout (p. 174):** Higher-level tests are valuable for refactoring, **yet they must NOT substitute for unit tests—they are a FIRST STEP toward getting unit tests in place** (and contrary to myth, fine-grained tests are easier to evolve than people expect by changing tests first in small increments).

**Interception Points & Why Proximity Matters (`Invoice` -> `ShippingPricer`, Figures 12.1–12.3, pp. 174–178):** An **interception point** is any accessible place where you can detect the effects of a change. In Java `Invoice.getValue()` (extracting New York/Florida shipping tax logic into `ShippingPricer` created in `Invoice`'s constructor), forward tracing builds the chain `constructor --creates--> shippingPricer -> getValue -> BillingStatement.makeStatement` (Figs. 12.1–12.3). `shippingPricer` is private and too narrow (cannot detect bugs in `getValue`), while `getValue()` beats `BillingStatement.makeStatement()`. **Two reasons to prefer interception points close to change points (p. 178):** (1) **Safety**—every hop between change point and interception point adds a step to a fallible logical chain (`A affects B affects C`), sometimes forcing deliberate edits to verify the test actually fails; (2) **Setup complexity**—distant points force you to 'play computer' mentally to ensure test inputs reach the edited branch.

**Pinch Points & Change-Point Dependence (`BillingStatement` / `Invoice` / `Item` / `InventoryControl`, Figures 12.4–12.7, pp. 178–182):** When changes span `Invoice` (`ShippingPricer`), `Item` (new `shippingCarrier` field), AND `BillingStatement` (per-shipper breakdown, Fig. 12.4), characterizing at `BillingStatement.makeStatement()` (`testSimpleStatement()`) delivers a twofold win: less upfront dependency breaking AND **'holding a bigger chunk in the vise'**! Because all 4 upstream paths converge into `BillingStatement.makeStatement` (Fig. 12.5), it is a **Pinch Point** (defined p. 181: **'a narrowing in an effect sketch, a place where tests against a couple of methods can detect changes in many methods'**). Crucially, **pinch points depend on CHANGE POINTS, not just callers**: even when `InventoryControl.run()` also queries `Item.needsReorder()` (Fig. 12.6), adding `shippingCarrier` doesn't touch `needsReorder()`, so `BillingStatement.makeStatement` remains a single pinch point! When we ALSO add `Item.getSupplier`/`Item.setSupplier` used by BOTH `BillingStatement` and `InventoryControl` (Fig. 12.7), the narrowing becomes a **two-method pinch point** (`makeStatement` + `run`)—still far narrower than testing all **8 methods and variables**! If an effect sketch explodes into a tangled tree with no pinch point (p. 181), narrow your scope to 1–2 changes at a time or test individual changes closely. Also check **common usage (p. 182)**: if multiple callers invoke a method (`needsReorder`) identically on comparable values, ask with a coworker *'If I break this method, will I be able to sense it in this place?'*—sometimes testing at one caller covers both.

### Principle: Prefer Close Interception Points for Single-Class Edits; Use Pinch Points for Multi-Class Clusters as a First Step Toward Unit Tests
- **Rule:** Trace effects from your exact change points: test directly at the closest public method when editing one class, or anchor characterization tests at a 1–2 method Pinch Point when spanning a tightly coupled cluster.
- **Rationale:** Proximity maximizes logical certainty and setup simplicity, whereas Pinch Points cut upfront dependency-breaking cost and hold an entire cluster steady in the vise during refactoring.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Explains testing 'one level back' and stresses higher-level tests are a first step toward unit tests, never a substitute (pp. 173–174).
- Walks through `Invoice.getValue()` -> `ShippingPricer` -> `BillingStatement.makeStatement()` (Figs. 12.1–12.3) and gives the 2 reasons to stay close to change points (safety & setup) (pp. 174–178).
- Defines Pinch Point (p. 181) and walks through Figures 12.4–12.7 (`BillingStatement`, `Invoice`, `Item`, `InventoryControl` — showing change-point dependence and 2-method pinch point covering 8 elements) plus the tangled-tree fallback and common-usage check (pp. 178–182).

**What we infer:**
- Deliberately injecting a temporary 1-line fault at a change point to confirm a distant interception-point test turns red is an informal form of mutation testing that eliminates false safety.

*The code reproduces Feathers' exact `testSimpleStatement()` characterization starter test from p. 179 across `BillingStatement`, `Invoice`, and `Item`.*

### Worked Example (Created): Anchoring a Billing-Cluster Pinch Point at `BillingStatement.makeStatement()` (Figures 12.4–12.7, pp. 178–181)
- **Scenario:** Changes span `Invoice` (`ShippingPricer`), `Item` (`shippingCarrier`, `getSupplier`/`setSupplier`), and `BillingStatement` (per-shipper breakdown), with `InventoryControl.run()` also consuming `Item`.
- **Implementation:** Sketch effects from all 8 change points: they funnel into just TWO pinch-point methods (`BillingStatement.makeStatement()` and `InventoryControl.run()`). Start with a failing characterization test on `makeStatement()` to capture real output, then expand cases covering seam locations.

```text
void testSimpleStatement() {
    Invoice invoice = new Invoice();
    invoice.addItem(new Item(0, new Money(10)));
    BillingStatement statement = new BillingStatement();
    statement.addInvoice(invoice);
    assertEquals("", statement.makeStatement()); // Discover actual output first, then pin it!
}
```

- **Outcome:** Holds `BillingStatement`, `Invoice`, and `Item` in a single characterization vise so internal refactoring proceeds safely without upfront dependency breaking in every class.

### How to Apply
1. List all planned change points across the cluster and sketch their forward effects.
2. If editing a single class, pick the closest public interception point (e.g., `Invoice.getValue()`).
3. If editing multiple coupled classes, locate a 1–2 method Pinch Point where all change paths narrow (if none exists, split your task to 1–2 changes at a time).
4. Write characterization tests at the pinch point (verifying with a temporary fault if uncertain that tests cover distant edits).
- **Where to use:** Closely scattered edits across 3–4 collaborating untested classes where isolating each class upfront is prohibitively slow.
- **When NOT to use:** Do not move far away to a distant interception point when a single class is easy to instantiate and test directly.
- **Verification:** Every planned change point has a traced path to the selected 1–2 method pinch point, and mutating a change point breaks a pinch-point test.

### Trade-Offs & Common Mistakes
- **Close single-class interception point vs. higher-level cluster pinch point?** Close points have simpler setup and stronger logical certainty; pinch points save hours of upfront dependency breaking across 3–4 coupled classes and give broad cover for structural refactoring.
- [Anti-pattern] Assuming a multi-client class like `Item` has no single pinch point without checking whether the actual change points even affect the other client (`InventoryControl.needsReorder`).
- [Anti-pattern] Trying to find one pinch point for 15 unrelated changes at once, creating a giant tangled tree instead of scoping to 1–2 changes.

### Links
- [extends] **legacy-code/reasoning-about-effects**: Applies Chapter 11's Effect Sketches across multiple collaborating classes to locate Interception Points and Pinch Points.

- **Search terms:** one level back cover for refactoring Interception Points Pinch Point Invoice getValue ShippingPricer BillingStatement makeStatement Item shippingCarrier InventoryControl run needsReorder getSupplier setSupplier close vs distant play computer common usage

---

## §12.2 · Pinch Points as Encapsulation Boundaries, Finding Hidden Classes (`Parser` -> `Tokenizer` Sidebar) & Pinch Point Traps (The Forest-Line Metaphor) (pp. 182–184)

> **Plain idea:** A pinch point is more than a testing shortcut—it is a natural encapsulation boundary. Sketching effects inside a large class (`Parser`) and ignoring bubble names exposes hidden encapsulation clusters (`getToken` + `hasMoreTokens` hiding `stringToParse` + `currentPosition` -> extract `Tokenizer`), sparking high-value team naming discussions. Yet pinch-point tests hold a classic trap: letting them harden into permanent, slow mini-integration tests. Treat pinch-point tests like walking into a forest and drawing a line ('I own all of this area')—once you refactor and add crisp single-class unit tests inside the territory, retire the bulky pinch-point tests.

**Pinch Points as Natural Encapsulation Boundaries (p. 182):** Finding a pinch point reveals a narrow funnel for all effects of a large subsystem: callers of `BillingStatement.makeStatement()` don't need to know `Invoice`/`Item` internals, and when statements look wrong you know the defect lives inside that bounded funnel—the very essence of encapsulation. Hunting pinch points frequently reveals how to reallocate responsibilities for stronger encapsulation.

**Sidebar — Using Effect Sketches to Find Hidden Classes (`Parser` -> `Tokenizer`, p. 183):** In Java `Parser` (`Node root`, `int currentPosition`, `String stringToParse`, `parseExpression(String)`, `private getToken()`, `private hasMoreTokens()`), an effect sketch shows `parseExpression` depends on `getToken` and `hasMoreTokens`, **never directly on `stringToParse` or `currentPosition`**, whereas those two methods encapsulate both fields! Even though the waist isn't strictly 1 method wide (two methods hide two fields), it is a crisp **natural encapsulation boundary**—extracting them creates `Tokenizer` and simplifies `Parser`. Feathers recommends a **team exercise (p. 183)**: sketch effects of a large class, **ignore the bubble names**, spot topological encapsulation clusters, and brainstorm new class names *with teammates*—those naming conversations forge a shared vision of what the system is and can become.

**Pinch Point Traps & The Forest-Line Metaphor (p. 184):** Creating a tested oasis around a pinch point carries one dangerous trap: **letting unit tests degrade into bloated, slow mini-integration tests** that instantiate clusters of real collaborators! For **new code**, keep unit tests independent—test ONE object using fakes, and split classes whenever tests grow bulky. For **legacy code**, the tables are turned temporarily: pinch-point tests are **like walking several steps into a forest and drawing a line, saying 'I own all of this area.'** Once you own that territory, refactor it and write narrow single-class unit tests for every class you touch; **over time, delete the bulky pinch-point tests** and let fast per-class unit tests support ongoing development.

### Principle: Use Pinch Points to Discover Encapsulation Boundaries & Claim Territory—Then Replace Them with Fast Single-Class Unit Tests
- **Rule:** Read narrowings in effect sketches as candidate class boundaries (`Parser` -> `Tokenizer`), and treat pinch-point cluster tests as temporary scaffolding to delete once per-class unit tests cover the refactored area.
- **Rationale:** Retiring temporary cluster tests prevents test-suite bloat and keeps feedback sub-second while preserving the design improvements discovered through effect topology.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Identifies a pinch point as a natural encapsulation boundary (p. 182).
- Presents the 'Using Effect Sketches to Find Hidden Classes' sidebar (`Parser` -> `Tokenizer`) and the nameless-bubble team naming exercise (p. 183).
- Warns of unit tests bloating into mini-integration tests and introduces the 'walking several steps into a forest and drawing a line' metaphor, advising deleting pinch-point tests over time as per-class unit tests replace them (p. 184).

**What we infer:**
- Tagging pinch-point characterization suites explicitly as temporary scaffolding helps teams remember to prune them once single-class unit suites mature.

*The blueprint reproduces Feathers' exact `Parser` -> `Tokenizer` hidden-class discovery from p. 183.*

### Worked Example (Created): Finding Hidden `Tokenizer` Inside `Parser` via Nameless Effect Topology (p. 183)
- **Scenario:** `Parser` mixes AST parsing (`root`, `parseExpression`) with cursor/string scanning (`currentPosition`, `stringToParse`, `getToken`, `hasMoreTokens`).
- **Implementation:** Draw the effect sketch: `stringToParse` and `currentPosition` ONLY feed `getToken()` and `hasMoreTokens()`, which in turn feed `parseExpression()`. That 2-method bottleneck is a natural encapsulation boundary -> extract `Tokenizer`.

```text
(stringToParse) ----+---> (getToken) --------+
                    X                         +---> (parseExpression) ---> (root)
(currentPosition) --+---> (hasMoreTokens) ---+
       [========= Extract as Tokenizer =========]
```

- **Outcome:** Splits `Parser` into two cohesive, independently unit-testable classes (`Parser` and `Tokenizer`) and aligns team vocabulary.

### How to Apply
1. Sketch effects inside a bloated class and hide the names to spot internal clusters behind narrow method funnels.
2. Name each discovered cluster together with teammates and extract it as a cohesive class under pinch-point test cover.
3. Write focused single-class unit tests (using fakes) for each newly extracted or refactored class.
4. Gradually delete redundant, slow pinch-point tests once per-class unit tests thoroughly guard the territory.
- **Where to use:** Large multi-responsibility classes under pinch-point coverage and teams guarding against slow mini-integration unit test suites.
- **When NOT to use:** Do not delete pinch-point tests prematurely before per-class unit tests cover every extracted class and interaction contract.
- **Verification:** Discovered hidden classes are extracted cleanly, and bulky cluster tests are retired in favor of fast single-object unit tests.

### Trade-Offs & Common Mistakes
- **Keep pinch-point tests forever vs. retire them as per-class unit tests mature?** Keeping them forever bloats test setup and execution time (mini-integration trap); retiring them after single-class unit tests replace them keeps feedback fast without sacrificing safety.
- [Anti-pattern] Turning pinch-point characterization tests into your permanent style for writing unit tests on greenfield code.
- [Anti-pattern] Extracting hidden classes silently alone instead of doing the naming exercise with teammates to build shared system understanding.

### Links
- [extends] **legacy-code/big-class-responsibilities**: Chapter 20 extends the `Parser` -> `Tokenizer` hidden-class discovery exercise into full Feature Sketches for 1,000+ line classes.

- **Search terms:** Judging Design Pinch Points natural encapsulation boundary Using Effect Sketches to Find Hidden Classes Parser Tokenizer parseExpression getToken hasMoreTokens stringToParse currentPosition Pinch Point Traps mini-integration tests forest line metaphor delete pinch point tests

---

## All 7 Inspected Figures (Original Redraws)

### Figure 12.1 (p. 176, PDF 199) — getValue Affects BillingStatement.makeStatement
- **What it shows:** Two-bubble effect sketch connecting `getValue` -> `BillingStatement.makeStatement`.
- **How to read:** Since no other method inside `Invoice` calls `getValue`, its immediate external effect reaches `BillingStatement.makeStatement`.
- **Key insight:** Interception analysis begins by following each edited method's immediate downstream callers.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-12-1.svg

```text
(getValue) ---> (BillingStatement.makeStatement)
```

### Figure 12.2 (p. 176, PDF 199) — Effects on getValue
- **What it shows:** Three-bubble chain: `constructor` --`creates`--> `shippingPricer` -> `getValue`.
- **How to read:** Trace from left to right: modifying `Invoice`'s constructor creates `shippingPricer`, which is used solely by `getValue`.
- **Key insight:** Private fields created in constructors (`shippingPricer`) funnel their effects into the public methods that read them.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-12-2.svg

```text
(constructor) --creates--> (shippingPricer) ---> (getValue)
```

### Figure 12.3 (p. 177, PDF 200) — A Chain of Effects (Change Point -> Interception Point)
- **What it shows:** Four-bubble combined chain: `constructor` --`creates`--> `shippingPricer` -> `getValue` -> `BillingStatement.makeStatement`.
- **How to read:** Compare the two public bubbles (`getValue` vs. `BillingStatement.makeStatement`): `getValue` is closer to both `Invoice` changes, making it safer and easier to set up.
- **Key insight:** When all changes stay within one class, choose the closest public interception point rather than climbing unnecessarily to higher layers.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-12-3.svg

```text
(constructor) --creates--> (shippingPricer) ---> (getValue) ---> (BillingStatement.makeStatement)
```

### Figure 12.4 (p. 178, PDF 201) — Expanded Billing System
- **What it shows:** UML class diagram showing `BillingStatement (+ makeStatement() : string)` aggregating `*` `Invoice (+ addItem(item))`, which aggregates `*` `Item (+ Item(id : int, price : Money))`.
- **How to read:** Trace the ownership hierarchy across all three classes that must change together for the per-shipper statement feature.
- **Key insight:** When edits span a parent-child-grandchild cluster, testing at the top enclosing class can hold the whole cluster in one vise.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-12-4.svg

```text
[BillingStatement (+makeStatement())] ---*---> [Invoice (+addItem())] ---*---> [Item (+Item(id, price))]
```

### Figure 12.5 (p. 179, PDF 202) — Billing System Effect Sketch (Single Pinch Point)
- **What it shows:** Effect sketch where `Invoice.constructor` --`creates`--> `Invoice.shippingPricer` -> `Invoice.getValue` AND `Item.shippingCarrier` ALL converge into `BillingStatement.makeStatement` (with two dashed outbound arrows leaving `makeStatement` to downstream callers).
- **How to read:** Observe the hourglass neck at `BillingStatement.makeStatement`: four upstream change bubbles narrow to ONE method before fanning out along dashed caller arrows.
- **Key insight:** A single pinch point covers an entire multi-class change cluster with minimal upfront dependency breaking.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-12-5.svg

```text
(Invoice.constructor) -creates-> (Invoice.shippingPricer) -> (Invoice.getValue) --+
                                                                                  +--> [BillingStatement.makeStatement] - - > (callers)
                                                    (Item.shippingCarrier) -------+
```

### Figure 12.6 (p. 180, PDF 203) — Billing System with InventoryControl
- **What it shows:** Expanded UML from Figure 12.4 adding `+ needsReorder() : boolean` to `Item` and a new client `InventoryControl (+ run())` holding `*` `Item`.
- **How to read:** Notice `Item` now has two independent clients (`Invoice` and `InventoryControl`), yet adding `shippingCarrier` leaves `needsReorder()` untouched.
- **Key insight:** Pinch points are determined by your actual change points—unrelated clients of a modified class do NOT break a pinch point.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-12-6.svg

```text
[BillingStatement] --*--> [Invoice] --*--> [Item (+Item, +needsReorder)]
                                                     ^
                                                     *
                                           [InventoryControl (+run())]
```

### Figure 12.7 (p. 181, PDF 204) — Full Billing System Scenario (Two-Method Pinch Point)
- **What it shows:** Complete 8-bubble effect sketch: `Invoice.constructor` --`creates`--> `Invoice.shippingPricer` -> `Invoice.getValue` -> `BillingStatement.makeStatement`; `Item.shippingCarrier` -> `BillingStatement.makeStatement`; `Item.getSupplier` -> `Item.setSupplier` -> BOTH `BillingStatement.makeStatement` AND `InventoryControl.run`, each pinch-point method emitting two dashed outbound caller arrows.
- **How to read:** Count the upstream change points (8 total nodes/methods touched) versus the two highlighted green/violet funnel points (`BillingStatement.makeStatement` + `InventoryControl.run`).
- **Key insight:** A pinch point doesn't have to be a single method: testing a pair of narrowing methods (`makeStatement` + `run`) still provides huge leverage over 8 scattered upstream change points.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-12-7.svg

```text
(Invoice.constructor) -creates-> (shippingPricer) -> (getValue) ----+
                                          (Item.shippingCarrier) ---+--> [BillingStatement.makeStatement] - - >
(Item.getSupplier) -> (Item.setSupplier) ---------------------------+                                    
                             \-----------------------------------------> [InventoryControl.run] - - >
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] Stryker Mutator v10.3.0 (Dec 2026, alongside PITest for JVM): Incremental Mutation Testing Measures Whether Legacy Safety Nets Actually Catch Bugs (2026-12-27)
- **Primary source:** https://github.com/stryker-mutator/stryker-js/releases/tag/v10.3.0 (Stryker Mutator Team & Henry Coles (PITest) · Stryker Mutator Official GitHub Release v10.3.0)
- **What changed:** Modern incremental mutation testing engines—Stryker v10.3.0 (JS/TS, C#, Scala) and PITest (Java/Kotlin)—inject small AST/bytecode faults (flipped conditionals, boundary off-by-ones, removed statements) strictly on changed lines/files and report surviving mutants in seconds, proving whether a characterization or pinch-point test suite genuinely asserts behavior rather than merely executing lines for vanity coverage.
- **Relation to Ch. 5:** Updates Chapters 12 and 13: gives teams an objective automated check for Feathers' Chapter 13 question ('How do I know my characterization tests cover enough before I touch the code?') and catches weak pinch-point suites that exercise code without asserting side effects.
- **Engineering takeaway:** Run incremental mutation testing strictly on the legacy hotspot you are about to refactor—every surviving mutant in the change area reveals a missing characterization test before you make your edit.
