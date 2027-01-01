# WELC Chapter 22: I Need to Change a Monster Method and I Can't Write Tests for It

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 289–308 (PDF 312–331)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch22-monster-methods
- **Ledger Coverage:** 8 extracted, 0 merged, 0 skipped (8/8 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Monster methods—hundreds or thousands of lines long—paralyze teams because they are too sprawling to test directly. Recognize their two overlapping varieties ('like platypuses'): **Bulleted Methods** (shallow sequential blocks tied by shared temps, Fig. 22.1) and **Snarled Methods** (deeply nested logic causing visual vertigo, Figs. 22.2–22.3). With an automated `Extract Method` tool, use the tool **exclusively** (no manual reordering/edits) to separate logic and open seams (`CommoditySelectionPanel` -> `CommodityFilter`, Fig. 22.4). Without a tool, defend against the 3 manual extraction bugs using **Introduce Sensing Variable**, **Extract What You Know** (favoring low/0 **Coupling Count**), **Gleaning Dependencies**, and **Break Out Method Object**—guided by 5 strategic habits (`Skeletonize Methods` vs. `Find Sequences`, `Extract to the Current Class First`, `Extract Small Pieces`, `Be Prepared to Redo Extractions`).

## §22.1 · Varieties of Monster Methods (Bulleted vs. Snarled, Figs. 22.1–22.3) & Tool-Only Automated Refactoring (`CommoditySelectionPanel` -> `CommodityFilter`, Fig. 22.4) (pp. 289–297)

> **Plain idea:** Real-world monster methods blend two archetypes like platypuses: **Bulleted Methods** (sequential shallow chunks linked by hidden temporary variables, Fig. 22.1) and **Snarled Methods** (deep nested conditionals that induce visual vertigo when lining up blocks, Figs. 22.2–22.3). When you have a safe automated `Extract Method` tool, refactor 'with one hand behind your back'—use ONLY the tool (zero manual statement reordering, expression splitting, or manual renaming) with two goals: separate logic from awkward dependencies and introduce testing seams (`CommoditySelectionPanel` -> `CommodityFilter`, Fig. 22.4).

**Monster Methods & Varieties ('Like Platypuses', Figures 22.1–22.3, pp. 289–294):** Even when `Sprout Method`/`Sprout Class` dodge editing a monster method (hundreds or thousands of lines—Feathers recounts a friend showing a 1,000+ line method in a hotel room), monster methods remain quagmires you're tempted to print on yards of continuous-feed paper down a hallway. Two overlapping varieties:
1. **Bulleted Methods (`Reservation::extend`, Fig. 22.1, pp. 290–291):** Nearly flat indentation reading like a bulleted list of sequential chunks (`switch`, `if`, `Customer`, `if/else`). Easier to keep your bearings, yet blank lines are deceptive because **temporary variables declared in one chunk (e.g., `identCookie`) are used in later chunks**, defeating naive copy-paste.
2. **Snarled Methods (`Reservation::Reservation`, Figs. 22.2–22.3, pp. 292–293):** Dominated by a large indented section—from a **Simple Snarl** (`if (!RIXInterface::available()) { switch(...) }`, Fig. 22.2) to a **Very Snarled Method** (10 nested levels: `while -> switch -> if -> if (l == GIG && customerID == 45 // Special #1222) -> while -> if -> for -> if -> if -> if`, Fig. 22.3). Litmus test: **'Try to line up the blocks in a long method. If you start to feel vertigo, you've run into a snarled method.'**

**Tackling Monsters with Automated Refactoring Support (pp. 294–297):** When a trusted tool supports `Extract Method`, you don't need tests first—**IF AND ONLY IF you use the tool exclusively** (p. 294 callout: *'When doing automated refactoring without tests, use the tool exclusively'*). Avoid ALL manual edits—no statement reordering (tools cannot prove reordering is safe!), no breaking apart expressions, no manual variable renaming ('refactoring with one hand behind your back'). Two extraction goals (p. 294): **(1) separate logic from awkward dependencies; (2) introduce seams to get tests in place.**

**Worked Example — `CommoditySelectionPanel` -> `CommodityFilter` (Figure 22.4, pp. 295–296):** Using ONLY automated `Extract Method` on `CommoditySelectionPanel.update()`, extract `commoditiesAreReadyForUpdate()`, `clearDisplay()`, `updateCommodities()`, `singleBrokerCommodity(Commodity)`, and `displayCommodity(CommodityView)`. Even if initial names feel 'hokey', `update()` becomes a clean skeleton and `displayCommodity`/`clearDisplay` become seams for `Subclass and Override Method (401)`. Once tested, move `update`, `commoditiesAreReadyforUpdate`, `updateCommodities`, and `isSingleBrokerCommodity` out into **`CommodityFilter`** while keeping display methods (`clearDisplay`, `displayCommodity`) on the UI panel (`CommoditySelectionPanel`, **Fig. 22.4**).

### Principle: When Refactoring Untested Monsters with an Automated Tool, Use the Tool Exclusively to Open Seams First
- **Rule:** Diagnose bulleted vs. snarled nesting, then run purely automated `Extract Method` passes—zero manual statement reordering or expression edits—to isolate awkward UI/IO dependencies (`clearDisplay`, `displayCommodity`) before writing tests and moving logic (`CommodityFilter`).
- **Rationale:** Mixing manual edits with automated extractions destroys the safety boundary between tool-verified transformations and unverified human changes.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Defines Bulleted Methods (`Reservation::extend`, Fig. 22.1) vs. Simple/Very Snarled Methods (`Reservation::Reservation`, Figs. 22.2–22.3, 'vertigo' test) and notes real methods mix both like platypuses (pp. 290–293).
- Prescribes exclusive use of automated refactoring tools without tests ('one hand behind your back', no statement reordering) and walks through `CommoditySelectionPanel` -> `CommodityFilter` (Fig. 22.4) (pp. 294–297).

**What we infer:**
- Because modern IDEs verify dataflow invariants for `Extract Method` but NOT for manual line reordering, keeping a strict 'tool-only commit' before any manual edits cleanly isolates defect risk.

*The code reproduces Feathers' exact automated extraction of `CommoditySelectionPanel.update()` from pp. 295–296.*

### Worked Example (Created): Tool-Only Skeletonization of `CommoditySelectionPanel.update()` Creating Display Seams (pp. 295–296)
- **Scenario:** `CommoditySelectionPanel.update()` tangles filtering logic (`isTwilight()`, `!match(broker)`) with UI `listbox.clear()`/`listbox.add()` calls.
- **Implementation:** Apply ONLY automated `Extract Method` to pull out `commoditiesAreReadyForUpdate()`, `clearDisplay()`, `updateCommodities()`, `singleBrokerCommodity()`, and `displayCommodity()`—opening `Subclass and Override Method` seams to test before extracting `CommodityFilter`.

```text
public void update() {
    if (commoditiesAreReadyForUpdate()) {
        clearDisplay();       // Seam 1: override in TestingPanel
        updateCommodities();  // Moves later to CommodityFilter
    }
}
private void clearDisplay() { listbox.clear(); }
private void displayCommodity(CommodityView view) { listbox.add(view); }
```

- **Outcome:** Safely introduces testing seams without prior tests, unlocking extraction of `CommodityFilter` (Fig. 22.4).

### How to Apply
1. Inspect the monster's indentation profile to identify bulleted sections vs. deeply snarled nests.
2. Run a strict tool-only `Extract Method` pass (no manual line reordering, expression edits, or hand renames) targeting awkward I/O/UI calls and logical guards.
3. Use the newly extracted display/IO methods as `Subclass and Override Method` seams to write tests, then extract the logic class (`CommodityFilter`).
- **Where to use:** Java/C#/TypeScript codebases with reliable automated `Extract Method` IDE support and 200+ line UI/service methods.
- **When NOT to use:** Do not assume an untrusted or C++-macro-blind IDE's refactoring tool is safe—if no trustworthy tool exists, use Section 22.2's manual techniques.
- **Verification:** Zero manual lines were reordered during the tool-only pass, and UI/IO dependencies are isolated behind overridable seam methods.

### Trade-Offs & Common Mistakes
- **Automated tool-only pass with 'hokey' initial names vs. manual cleanup while extracting?** Temporary hokey names (`commoditiesAreReadyForUpdate`) are trivial to rename once tests exist, whereas one manual statement reorder without tests can introduce a silent regression.
- [Anti-pattern] Reordering statements manually 'just to group lines neatly' right before running automated `Extract Method` without test coverage.
- [Anti-pattern] Giving up on monster methods because initial extracted methods seem awkward on the host class before moving them later.

### Links
- [extends] **legacy-code/big-class-responsibilities**: Methods extracted from a monster that don't fit the host class point directly to Chapter 20's class-extraction workflows (p. 297).

- **Search terms:** Monster Method Bulleted Method Snarled Method platypuses Reservation::extend Reservation::Reservation Special 1222 vertigo Automated Refactoring Support tool exclusively one hand behind your back CommoditySelectionPanel CommodityFilter Figure 22.1 22.2 22.3 22.4

---

## §22.2 · Manual Monster Taming (3 Extraction Errors, Sensing Variables, Extract What You Know & Coupling Count, Gleaning Dependencies, Break Out Method Object) & 5 Extraction Strategies (pp. 297–307)

> **Plain idea:** Without automated `Extract Method`, guard against the 3 classic extraction bugs (missing/shadowed variables, hiding/overriding base methods, parameter/return/type-conversion errors) using 4 manual techniques: (1) **Introduce Sensing Variable** (`DOMBuilder.nodeAdded`), (2) **Extract What You Know** (2–5 lines with low or **0 Coupling Count**), (3) **Gleaning Dependencies** (test critical `entries.add`, extract secondary `view.show`), and (4) **Break Out Method Object** (Ward Cunningham's invented abstraction turning locals into production instance variables). Strategically, balance **Skeletonize Methods** (for snarls) vs. **Find Sequences** (for bulleted methods), always **Extract to the Current Class First**, **Extract Small Pieces**, and **Be Prepared to Redo Extractions**.

**3 Most Common Manual Method-Extraction Bugs (p. 297):**
1. Forgetting to pass a variable into the extracted method (compiler catches unless it shares a name with an instance variable, or you accidentally redeclare it as a local).
2. Naming the extracted method so it accidentally **hides or overrides** a method with the same name in a base class.
3. Passing wrong parameters, returning the wrong value, or causing subtle **type conversion errors** in parameter/return types.

**4 Manual Techniques for Monster Methods (pp. 298–304):**
1. **`Introduce Sensing Variable` (`DOMBuilder.processNode`, pp. 298–301):** Add a temporary public field (e.g., `public boolean nodeAdded = false;`) inside `DOMBuilder` to sense when `node.type() == TF_G || TF_H || (TF_GLOT && node.isChild())` adds to `paraList`. Write quick positive/negative tests (`testAddNodeOnBasicChild` with `TF_G`, `testNoAddNodeOnNonBasicChild` with `TF_A`), extract `isBasicChild(XDOMNNode)`, keep sensing variables across your session so you can undo easily, and delete (or refactor) the temporary flag & tests when done. Great for progressively **de-snarling** deeply nested conditionals!
2. **`Extract What You Know` & Coupling Count (pp. 301–302):** Extract tiny 2–3 line (max 5 line) chunks you can name cleanly, measuring **Coupling Count = number of values passing into + out of the extracted method** (e.g., `max(a, b)` has count **3**: 2 in, 1 out; **instance variables do NOT count**). Check variable declarations to avoid type-conversion bugs. **0-count methods (commands)** are the safest of all—start there to clarify structure!
3. **`Gleaning Dependencies` (`addEntry`, p. 303):** When critical logic (`entries.add(entry)`) is tangled with obvious secondary behavior (`view.show(entry)` / `view.showUpdate`), write solid tests pinning the critical behavior, then extract the unprotected secondary display code knowing your tests guard what matters most.
4. **`Break Out a Method Object` (p. 304):** First described by **Ward Cunningham**, epitomizing an **invented abstraction**: move the monster method into a new class whose constructor takes the method's parameters and whose `run()`/`execute()` holds the body. Unlike temporary sensing variables, converting local variables into instance variables on the method object uses **production variables**, allowing you to build **permanent tests** (`Break Out Method Object`, p. 330).

**5 Strategic Guidelines for Monster Extraction (pp. 304–307):**
1. **`Skeletonize Methods` (pp. 304–305):** Extract condition and body **separately** (`if (orderNeedsRecalculation(order)) { recalculateOrder(order, rateCalculator); }`), leaving the control skeleton visible—preferred for **snarled methods** needing control-flow cleanup.
2. **`Find Sequences` (pp. 305–306):** Extract condition and body **together** into one method (`recalculateOrder(order, rateCalculator);`) to reveal an overarching linear sequence—preferred for **bulleted methods**. Feathers notes this advice is intentionally conflicting; go back and forth based on emerging insight!
3. **`Extract to the Current Class First` (p. 306):** When your candidate name mentions a parameter's type (`recalculateOrder`), the logic probably belongs on `Order`—yet **extract to the current class first** with the awkward name so changes stay small and easily undoable, then move later.
4. **`Extract Small Pieces` (pp. 306–307):** Small pieces feel trivial at first yet progressively reveal hidden sequences and avoid missing subtle details.
5. **`Be Prepared to Redo Extractions` (p. 307):** Undoing and re-extracting is NEVER wasted effort—the first pass bought you insight into the old design and a cleaner path forward.

### Principle: Without Automated Tools, Shrink Risk via Sensing Variables, 0-Count Extractions, Gleaning Dependencies, and Iterative Small Passes
- **Rule:** Check every manual extraction against the 3 failure modes; prefer 0-count or low-coupling chunks (2–5 lines), insert temporary sensing variables (or a Method Object for permanent tests), extract to the current class first, and match Skeletonize vs. Find Sequences to snarled vs. bulleted structure.
- **Rationale:** Low-coupling, sensing-verified micro-extractions eliminate type-conversion and shadowing regressions while steadily unlocking clean modular boundaries.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Lists the 3 common manual method-extraction mistakes (p. 297) and walks through `Introduce Sensing Variable` (`DOMBuilder.processNode` / `nodeAdded` / `isBasicChild`, pp. 298–301), `Extract What You Know` (`max(a,b)` count=3, 0-count safest, pp. 301–302), `Gleaning Dependencies` (`addEntry`, p. 303), and `Break Out a Method Object` (Ward Cunningham, p. 304).
- Contrasts `Skeletonize Methods` vs. `Find Sequences` (`marginalRate() > 2 && order.hasLimit()`) and gives `Extract to the Current Class First`, `Extract Small Pieces`, and `Be Prepared to Redo Extractions` (pp. 304–307).

**What we infer:**
- Temporary sensing variables and temporary 'hokey' current-class method names share one core philosophy: decouple *safety* (getting structure separated without regressions) from *aesthetics* (polishing names and moving methods afterward).

*The code reproduces Feathers' `DOMBuilder` sensing-variable extraction (pp. 298–300) and `Skeletonize` vs. `Find Sequences` contrast (pp. 304–305).*

### Worked Example (Created): `Introduce Sensing Variable` on `DOMBuilder.processNode` + `Skeletonize` vs. `Find Sequences` (pp. 298–305)
- **Scenario:** No refactoring tool is available to extract a complex node-filtering predicate buried inside `DOMBuilder.processNode`.
- **Implementation:** Add temporary `public boolean nodeAdded = false;`, assert `true` for `TF_G` and `false` for `TF_A`, extract `isBasicChild(XDOMNNode)`, verify tests stay green, and remove the sensing flag once your refactoring session finishes.

```text
// 1. Introduce Sensing Variable (DOMBuilder, pp. 298-300):
public boolean nodeAdded = false;
// Inside loop: if (isBasicChild(node)) { paraList.add(node); nodeAdded = true; }
// Test: TF_G -> assertTrue(builder.nodeAdded);  TF_A -> assertTrue(!builder.nodeAdded);

// 2. Skeletonize (for snarls) vs Find Sequences (for bulleted):
// Skeletonize:   if (orderNeedsRecalculation(order)) { recalculateOrder(order, rateCalculator); }
// Find Sequence: recalculateOrder(order, rateCalculator); // condition + body together
```

- **Outcome:** De-snarls dense untested conditionals safely by hand and reveals cleaner control flow or linear sequences.

### How to Apply
1. Start by extracting tiny (2–5 line) 0-coupling-count chunks (`Extract What You Know`) to clarify the method's outline.
2. For chunks with coupling count > 0 or buried conditionals, insert temporary sensing variables (or `Break Out Method Object` if locals are production state) and run targeted tests.
3. Extract to the current class first using `Skeletonize Methods` (snarls) or `Find Sequences` (bulleted), and redo extractions freely as clearer design emerges.
- **Where to use:** C/C++ or legacy codebases lacking automated `Extract Method` support where monster methods cannot be tested end-to-end yet.
- **When NOT to use:** Do not leave temporary sensing variables committed in production code after your refactoring session finishes; remove or convert them into clean method-object tests.
- **Verification:** Every temporary sensing flag is cleaned up, no base-class methods were accidentally overridden, and variable declarations match extracted signatures exactly.

### Trade-Offs & Common Mistakes
- **Introduce Sensing Variable vs. Break Out Method Object?** Sensing variables are lightweight and temporary (tests get thrown away or rewritten afterward); Break Out Method Object is more drastic upfront yet promotes real production locals into instance variables that support permanent tests.
- [Anti-pattern] Extracting large 50-line high-coupling chunks by hand without tests, inviting silent type-conversion and missing-variable bugs.
- [Anti-pattern] Extracting directly into another class (`Order`) before stabilizing the boundary on the current class (`recalculateOrder`).

### Links
- [extends] **legacy-code/dependency-breaking-techniques**: Links directly to Chapter 25's full 8-step `Break Out Method Object (330)` recipe (`GDIBrush` -> `Renderer` / `PointRenderer`).

- **Search terms:** Manual Refactoring Challenge 3 errors Introduce Sensing Variable DOMBuilder processNode nodeAdded isBasicChild TF_G Extract What You Know Coupling Count max 0-count Gleaning Dependencies addEntry Break Out Method Object Ward Cunningham invented abstraction Skeletonize Methods Find Sequences Extract to Current Class First Extract Small Pieces Redo Extractions

---

## All 4 Inspected Figures (Original Redraws)

### Figure 22.1 (p. 291, PDF 314) — Bulleted Method (Reservation::extend)
- **What it shows:** Visual structural breakdown of `Reservation::extend(int additionalDays)` showing 5 sequential shallowly indented chunks coupled by temporary variables (`identCookie`, `upgradeQuery`).
- **How to read:** Scan down the colored vertical bars: shallow nesting keeps orientation intact, while amber highlights show shared temp variables crossing chunk boundaries.
- **Key insight:** Bulleted methods look easy to split at blank lines, yet cross-chunk temporary variables require checking coupling counts or looking inside/across chunks.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-22-1.svg

```text
[Chunk 1: checkAvailable + identCookie=-1]
[Chunk 2: switch(status) -> holdReservation]
[Chunk 3: if(identCookie!=-1) waitlist]  <-- temp var coupling!
[Chunk 4: getCustomer -> upgradeQuery]
[Chunk 5: if(!upgradeQuery) extend else waitlist+extend]
```

### Figure 22.2 (p. 292, PDF 315) — Simple Snarled Method (Reservation::Reservation)
- **What it shows:** Structural diagram of a simple snarled constructor wrapped inside a single dominant `if (!RIXInterface::available())` block containing a `switch(status)`.
- **How to read:** Observe the single amber outer conditional wrapping the blue `switch`—still nearly as manageable as a bulleted method.
- **Key insight:** A single wrapping conditional is a 'mild snarl'; real danger begins when conditionals nest many levels deep (Fig. 22.3).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-22-2.svg

```text
Reservation::Reservation(...)
  if (!RIXInterface::available()) {
    switch (status) { LUXURY | SUV | VAN | AVAILABLE }
  }
```

### Figure 22.3 (p. 293, PDF 316) — Very Snarled Method — 10-Level Nesting Vertigo
- **What it shows:** Staircase nesting-depth diagram of `Reservation::Reservation` descending 10 control levels (`while` -> `switch` -> `if` -> `if Special #1222` -> `while` -> `if QEX PID` -> `for` -> `if` -> `if` -> `if`).
- **How to read:** Trace the staircase shifting rightward from L1 to L10: buried state updates and hardware calls make end-to-end pinning tests brutal.
- **Key insight:** Use automated `Extract Method` (tool-only) or `Introduce Sensing Variable` + `Skeletonize Methods` to progressively de-snarl deep nesting.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-22-3.svg

```text
L1 while -> L2 switch -> L3 if -> L4 if(Special #1222) -> L5 while ->
  L6 if(QEX PID) -> L7 for(0..12) -> L8 if -> L9 if -> L10 if(Held) total+=30
```

### Figure 22.4 (p. 296, PDF 319) — Logic Class Extracted from CommoditySelectionPanel
- **What it shows:** UML diagram showing `CommodityFilter` (`+ update()`, `- commoditiesAreReadyforUpdate()`, `- updateCommodities()`, `- isSingleBrokerCommodity(Commodity)`) calling `CommoditySelectionPanel` (`+ clearDisplay()`, `+ displayCommodity(CommodityView)`).
- **How to read:** Follow the arrow from `CommodityFilter` to `CommoditySelectionPanel`: display remains on the UI panel while filtering logic moves to a standalone testable class.
- **Key insight:** Tool-only extractions first expose UI seams (`clearDisplay`, `displayCommodity`) that later power full class separation (`CommodityFilter`).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-22-4.svg

```text
[CommoditySelectionPanel: +clearDisplay(), +displayCommodity(view)] <--- [CommodityFilter: +update(), -commoditiesAreReadyforUpdate(), -updateCommodities(), -isSingleBrokerCommodity()]
```
