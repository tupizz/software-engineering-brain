# WELC Chapter 11: I Need to Make a Change. What Methods Should I Test?

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 151–172 (PDF 174–195)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch11-reasoning-about-effects
- **Ledger Coverage:** 19 extracted, 0 merged, 0 skipped (19/19 accounted; pending Step 4 blind exam)

> **Plain-language summary:** In tangled legacy code, testing only the method you edit misses silent downstream ripples. Effect Sketches—lightweight oval-and-arrow graphs tracing how state mutations propagate to return values, mutated parameters, and static/global data—let you reason forward from change points to observable test surfaces. Mastering your language's propagation firewalls and loopholes (Java immutability and package scope, C++ const vs. mutable), removing tiny duplication to simplify effect graphs, and prioritizing test coverage over pure encapsulation turn guesswork into deterministic test placement.

## §11.1 · Effect Sketches, Backward vs. Forward Reasoning (`CppClass` / `ClassReader` & `InMemoryDirectory` / `Element`, Figures 11.1–11.10) (pp. 151–163)

> **Plain idea:** Every functional change produces a chain of effects (like changing `SCALE_FACTOR` from 3 to 4 in `getBalancePoint()`). Instead of testing blindly, draw an Effect Sketch—one bubble for each variable or method return value that can change, linked by cause-to-effect arrows. Debugging reasons backward from unexpected outputs to causes (`CppClass` -> `ClassReader`), whereas characterization testing reasons forward from change points to observable read methods (`InMemoryDirectory.generateIndex` & `addElement` -> `elements` -> `getElementCount` & `getElement` + `Element.getText`), always checking superclasses and subclasses.

**Chains of Effects & IDE Wish-List (pp. 151–152):** Changing `const int SCALE_FACTOR = 3;` to `4` in C# `getBalancePoint()` alters its return value, its callers, and callers of callers all the way to a system boundary—while unrelated code stays untouched. In the **IDE Support for Effect Analysis** sidebar (p. 152), Feathers wishes for an IDE hotkey highlighting code to list every impacted variable and method; absent such tools, manual effect reasoning is a highly learnable skill.

**Building Effect Sketches (`CppClass` & `ClassReader`, Figures 11.1–11.4, pp. 152–157):** Domain complexity doesn't block effect analysis. In Java `CppClass(String name, List declarations)`, what can change *after* construction to alter method returns? Two things: (1) mutating the `declarations` `List` (held by reference), and (2) mutating or replacing any `Declaration` inside `declarations`—both affecting `getDeclarationCount`, `getDeclaration`, and `getInterface` (Figs. 11.1–11.4). Crucially, **`getName()` is NOT affected because Java `String` objects are immutable** (p. 153)! Effect sketches need almost no syntax: draw a bubble for each variable or method return that can change (same or different objects) and arrows from cause to effect. Good software makes complex external effects the sum of simple internal effect sketches (p. 155). Expanding to `ClassReader` (`parse`, `matchVirtualDeclaration`) proves `declarations` and its immutable `Declaration`/`Token` elements are only populated *before* `CppClass` creation and never aliased afterward—letting us mark references `final`.

**Inverting to Forward Reasoning (`InMemoryDirectory` & `Element`, Figures 11.5–11.10, pp. 157–163):** Debugging reasons **backward** (problem -> source); legacy testing reasons **forward** (change point -> downstream observable effects). In Java `InMemoryDirectory`, calling `generateIndex()` twice creates a duplicate `index` element (listing the first!). To move index maintenance into `addElement()`, trace forward from both change points (`generateIndex`, `addElement`): both mutate `elements`, which feeds `getElementCount` and `getElement` (Figs. 11.5–11.8; note `elements` needs NO arrow back to `addElement` because `addElement` behaves identically regardless of `elements`'s contents). Always check **superclasses and subclasses** (p. 161 callout): public, protected, or package-scoped fields could be mutated by subclasses (safe here because `elements` is `private`). Finally, trace through collaborator `Element` (Figs. 11.9–11.10): `generateIndex` creates `newElement` and calls `newElement.addText` -> `newElement` & `newElement.text` -> `elements`, proving `getElementCount()`, `getElement()`, and `element.getText()` cover every effect of our change.

### Principle: Trace Effects Forward from Every Change Point with Lightweight Effect Sketches Before Choosing Which Methods to Test
- **Rule:** Sketch bubbles for each changed method, mutated field, collaborator state, and impacted query—checking superclasses and subclasses—so tests cover every observable downstream endpoint.
- **Rationale:** Visualizing effect flow prevents blind spots where a localized edit breaks a seemingly unrelated getter or collaborator.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Illustrates effect chains via C# `getBalancePoint()` (`SCALE_FACTOR` 3 -> 4) and the 'IDE Support for Effect Analysis' sidebar (pp. 151–152).
- Walks through Java `CppClass` (`String` immutability excludes `getName()`), `ClassReader`, and Figures 11.1–11.4 (pp. 152–157).
- Walks through forward reasoning on `InMemoryDirectory` & `Element` (Figures 11.5–11.10) plus the superclass/subclass client check callout (pp. 157–163).

**What we infer:**
- Because Effect Sketches require zero domain expertise—only syntactic data-flow tracing—engineers new to an unfamiliar legacy module can use them on Day 1.

*The blueprint summarizes Feathers' exact `InMemoryDirectory` + `Element` forward trace across Figures 11.5–11.10 (pp. 157–163).*

### Worked Example (Created): Forward Effect Sketch of `InMemoryDirectory` & `Element` (Figures 11.5–11.10, pp. 157–163)
- **Scenario:** Moving index generation from `generateIndex()` into `addElement()` in `InMemoryDirectory` without breaking existing clients.
- **Implementation:** Trace from change points `generateIndex` and `addElement` -> `newElement` (`creates` + `addText` -> `newElement.text`) -> `elements` -> observable readers `getElementCount()`, `getElement(name)`, and `element.getText()`, confirming `elements` is `private` so no subclasses mutate it.

```text
Change points: generateIndex(), addElement()
   |--creates--> newElement <-- newElement.addText() --> newElement.text
   |--> elements (private; 0 subclass access)
           |--> getElementCount()
           |--> getElement(name) --> element.getText()
=> Write characterization tests asserting getElementCount() & getElement("index").getText()!
```

- **Outcome:** Provides exact, minimal sensing points that catch any regression when moving index creation into `addElement()`.

### How to Apply
1. Circle every method you plan to modify (your change points).
2. Draw bubbles for every field, returned value, and collaborator object those methods create or mutate.
3. Keep drawing arrows forward until you reach public query methods or external boundaries, checking superclasses and subclasses for non-private state.
4. Write characterization tests at the resulting observable endpoints before editing.
- **Where to use:** Unfamiliar or tangled legacy classes before writing characterization tests or refactoring state transitions.
- **When NOT to use:** Do not get bogged down trying to formalize UML notation—effect sketches are deliberately informal whiteboard/paper tools.
- **Verification:** Every mutated variable and collaborator affected by the planned edit has a traced path to at least one test assertion.

### Trade-Offs & Common Mistakes
- **Sketch effects quickly on paper vs. mentally tracing tangled code?** Paper sketches take 3 minutes and immediately expose missed getters, collaborator mutations, and duplicate paths that working memory drops in complex classes.
- [Anti-pattern] Testing only the edited method while overlooking other public getters reading the same mutated field.
- [Anti-pattern] Forgetting to check superclasses and subclasses when tracing non-private fields.

### Links
- [extends] **legacy-code/many-changes-pinch-points**: Chapter 12 builds directly on Chapter 11's Effect Sketches to identify multi-class Interception Points and Pinch Points.

- **Search terms:** Effect Sketch Reasoning About Effects Reasoning Forward getBalancePoint SCALE_FACTOR IDE Support CppClass ClassReader String immutable InMemoryDirectory Element generateIndex addElement getElementCount getElement superclass subclass

---

## §11.2 · 3 Propagation Channels, 6-Step Heuristic, Language Firewalls & Loopholes (Package Scope, C++ `const`/`mutable`), Simplifying Sketches (`Fig. 11.13`) & Encapsulation vs. Coverage (pp. 163–171)

> **Plain idea:** Effects propagate in three fundamental ways: (1) return values used by callers, (2) mutating objects passed as parameters (handles by value in Java/C#; guarded by `const` in C++), and (3) modifying static/global data (the sneakiest, invisible in signatures!). Follow Feathers' 6-step heuristic, know your language's firewalls and loopholes (Java `private` vs. package scope in `Coordinate`; C++ `const` pierced by `mutable` in `PolarCoordinate`), watch for 'but that would be stupid' codebase norms, remove small duplication to simplify effect sketches (`CppClass.getInterface` calling `getDeclaration`), and bias toward test coverage when it conflicts with strict encapsulation.

**3 Basic Effect Propagation Channels & 6-Step Heuristic (pp. 163–165):** Effects propagate via: (1) **return values** used by callers; (2) **modification of objects passed as parameters** (Java/C# pass object handles by value so callees can mutate them; C++ `const` parameter declarations prevent mutation); and (3) **modification of static or global data**—the **sneakiest** path, illustrated by adding `View.getCurrentDisplay().addText(newText);` inside `Element.addText` (completely invisible from method signatures—*'Information hiding is great, unless it is information that we need to know'*). Aspect-oriented languages add a fourth mechanism (**aspects**). Feathers' **6-step heuristic** (p. 165):
1. Identify a method that will change.
2. If it has a return value, look at its callers.
3. Check if it modifies any values; if so, check methods using those values and methods using those methods.
4. Check superclasses and subclasses that might use those instance variables and methods.
5. Check method parameters—see if they or objects returned by their methods are used by the code to change.
6. Look for global variables and static data modified in any identified methods.

**Language Knowledge as Your Primary Tool — Firewalls & Loopholes (pp. 165–167):** Every language has propagation 'firewalls'—and subtle escape hatches. In Java **`Coordinate`** (pp. 165–166), changing `private double x, y` to package-scoped `double x, y` silently opens `x` and `y` to direct mutation by any class or subclass in the same package (test by temporarily making them `private` to let the compiler check!). In C++ **`PolarCoordinate : public Coordinate`** (pp. 166–167), a `double getRho() const;` method appears read-only—**until you inspect superclass `Coordinate` and discover `protected: mutable double first, second;`**, which legally permits `const` methods to mutate those fields! **'Know your language.'**

**'Basic Goodness' & Narrowing Effects (pp. 167–168):** Healthy codebases embody contextual rules that eliminate paranoia—you ask whether some crazy side effect could happen (like mutating `declarations` *after* passing it into `CppClass`) and immediately think, **'But, no, that would be stupid.'** Bad code lacks rules or riddles them with exceptions. Programming gets easier as effects narrow (taken to the extreme in functional languages like **Scheme and Haskell**, yet easily practiced in OO languages too).

**Simplifying Effect Sketches (Figures 11.11–11.13, pp. 168–171) & Encapsulation Sidebar (p. 171):** Replacing direct list lookup `(Declaration)(declarations.get(indices[n]))` inside `CppClass.getInterface()` with a call to `getDeclaration(indices[n])` eliminates tiny duplication and collapses the effect graph (`Fig. 11.11`/`11.12` -> `Fig. 11.13`): `any declaration in declarations` now funnels through `getDeclaration` into `getInterface`, so testing `getInterface` covers `getDeclaration` too! Finally, in **Effects and Encapsulation** (p. 171), Feathers acknowledges that dependency-breaking techniques like `Parameterize Constructor` technically break encapsulation and add effect paths—**yet encapsulation is NOT an end in itself; it is a tool for understanding!** When encapsulation and test coverage conflict, **Feathers biases toward test coverage** because good tests make reasoning direct and help win back stronger encapsulation later.

### Principle: Audit All 3 Propagation Channels with Language-Aware Rigor, Collapse Duplicate Paths, and Bias Toward Test Coverage Over Pure Encapsulation
- **Rule:** Run the 6-step effect heuristic across return values, mutable parameters, and static/global state; verify language loopholes (package scope, C++ mutable); deduplicate internal accessors to narrow effect endpoints; and accept temporary encapsulation trade-offs to gain test coverage.
- **Rationale:** Encapsulation exists to make reasoning easier; explanatory unit tests provide stronger, executable reasoning power and create the safety net to restore clean encapsulation afterward.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Enumerates the 3 basic effect propagation channels (+ aspects) and the 6-step effect-finding heuristic, illustrating sneaky static/global mutation via `View.getCurrentDisplay().addText(newText)` (pp. 163–165).
- Contrasts Java `private` vs. package scope (`Coordinate`) and C++ `const` methods vs. `protected: mutable double first, second` (`PolarCoordinate`) (pp. 165–167).
- Introduces 'basic goodness' ('But, no, that would be stupid') and functional-language effect narrowing (Scheme, Haskell) (pp. 167–168).
- Demonstrates simplifying `CppClass`'s effect sketch by delegating `getInterface()` -> `getDeclaration()` (Figures 11.11–11.13) and presents the 'Effects and Encapsulation' sidebar ('Encapsulation isn't an end in itself; it is a tool for understanding') (pp. 168–171).

**What we infer:**
- Treating package-private fields or `mutable` C++ members as guilty until proven innocent by the compiler prevents subtle cross-file side effects from escaping characterization suites.

*The code reproduces Feathers' exact `CppClass.getInterface()` -> `getDeclaration()` simplification from p. 169 (Figures 11.12 -> 11.13).*

### Worked Example (Created): Simplifying `CppClass`'s Effect Sketch by Delegating `getInterface` to `getDeclaration` (Figures 11.12 -> 11.13, pp. 169–170)
- **Scenario:** In `CppClass`, both `getInterface()` and `getDeclaration()` independently index `declarations.get(...)`, creating separate fan-out paths in the effect sketch (Fig. 11.12).
- **Implementation:** Replace `(Declaration)(declarations.get(indices[n]))` inside `getInterface()` with `getDeclaration(indices[n])`. Now `any declaration in declarations` flows through `getDeclaration` -> `getInterface` (Fig. 11.13), so tests on `getInterface` automatically exercise `getDeclaration` too.

```text
public String getInterface(String interfaceName, int[] indices) {
    String result = "class " + interfaceName + " {\npublic:\n";
    for (int n = 0; n < indices.length; n++) {
        Declaration virtualFunction = getDeclaration(indices[n]); // Reuses getDeclaration!
        result += "\t" + virtualFunction.asAbstract() + "\n";
    }
    result += "};\n";
    return result;
}
```

- **Outcome:** Removes subtle duplication, narrows the effect graph, and yields higher coverage from fewer tests.

### How to Apply
1. Walk the 6-step heuristic: edited method -> return callers -> mutated fields & their readers -> superclasses/subclasses -> mutable parameters -> static/global state.
2. Check language-specific loopholes: non-private/package-scoped fields in Java, `mutable` fields inside `const` C++ methods, or aspects/interceptors.
3. Look for tiny duplication (direct field indexing duplicating a getter) whose removal collapses effect fan-out.
4. If breaking a dependency requires relaxing encapsulation temporarily, bias toward getting test coverage in place first.
- **Where to use:** Whenever scoping impact analysis in unfamiliar C++, Java, or C# legacy classes with hidden static calls or tricky access modifiers.
- **When NOT to use:** Do not blindly trust `const` in C++ or assume no external class touches package-private Java fields without inspecting declarations/compiles.
- **Verification:** All 3 propagation channels (return, parameter mutation, static/global) and language loopholes have been checked before finalizing the test list.

### Trade-Offs & Common Mistakes
- **Strict encapsulation vs. test coverage when they conflict?** Feathers explicitly biases toward test coverage: encapsulation is a means to understanding, and executable tests both give direct understanding today and protect refactoring toward stronger encapsulation tomorrow.
- [Anti-pattern] Assuming a C++ `const` method has zero side effects without checking base classes for `mutable` fields.
- [Anti-pattern] Refusing to apply `Parameterize Constructor` because 'it breaks encapsulation', leaving critical legacy code completely untested.

### Links
- [complements] **legacy-code/characterization-tests**: Chapter 13 shows how to write the actual characterization tests at the exact endpoints discovered via Chapter 11's effect sketches.

- **Search terms:** Effect Propagation 3 ways return values parameter mutation static global View.getCurrentDisplay 6-step heuristic aspects Coordinate package scope PolarCoordinate C++ const mutable Know your language that would be stupid Scheme Haskell Simplifying Effect Sketches getInterface getDeclaration Effects and Encapsulation

---

## All 13 Inspected Figures (Original Redraws)

### Figure 11.1 (p. 153, PDF 176) — declarations Impacts getDeclarationCount
- **What it shows:** Two-bubble effect sketch with arrow from `declarations` to `getDeclarationCount`.
- **How to read:** Read left-to-right: modifying the `declarations` list (e.g., changing its size) alters what `getDeclarationCount()` returns.
- **Key insight:** An effect sketch starts as a single cause-to-effect arrow between state and an observable method.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-1.svg

```text
(declarations) ---> (getDeclarationCount)
```

### Figure 11.2 (p. 154, PDF 177) — declarations & Its Held Objects Impact getDeclaration
- **What it shows:** Three-bubble effect sketch where both `declarations` and `any declaration in declarations` point into `getDeclaration` (note: original book caption had a minor typo saying 'getDeclarationCount', whereas the diagram bubble explicitly reads `getDeclaration`).
- **How to read:** Both list-level changes and mutations to individual `Declaration` objects inside the list can change `getDeclaration(int)`.
- **Key insight:** Collection references introduce TWO distinct effect sources: the container itself and the mutable elements inside it.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-2.svg

```text
(declarations) ----------------+
                               +---> (getDeclaration)
(any declaration in list) -----+
```

### Figure 11.3 (p. 154, PDF 177) — Things That Affect getInterface
- **What it shows:** Three-bubble effect sketch where both `declarations` and `any declaration in declarations` point into `getInterface`.
- **How to read:** Follow both arrows into `getInterface`: it reads elements by index from `declarations` and calls `virtualFunction.asAbstract()` on each element.
- **Key insight:** Higher-level formatting methods accumulate effects from every collection and object they traverse.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-3.svg

```text
(declarations) ----------------+
                               +---> (getInterface)
(any declaration in list) -----+
```

### Figure 11.4 (p. 155, PDF 178) — Combined Effect Sketch for CppClass
- **What it shows:** Unified 5-bubble effect sketch showing `declarations` pointing to `getDeclarationCount`, `getInterface`, and `getDeclaration`, while `any declaration in declarations` points to `getInterface` and `getDeclaration` (`getName` is absent because Java `String` is immutable).
- **How to read:** Notice the five arrows fanning out from two data sources to three query methods—and notice `getName()` is completely absent.
- **Key insight:** Combining per-method sketches reveals the complete effect topology of a class—and exposes fan-out that can later be simplified.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-4.svg

```text
(declarations) --------+---> (getDeclarationCount)
                       +---> (getInterface) <----+--- (any declaration in declarations)
                       +---> (getDeclaration) <--+
```

### Figure 11.5 (p. 159, PDF 182) — generateIndex Affects elements
- **What it shows:** Two-bubble forward effect sketch showing `generateIndex` pointing to `elements`.
- **How to read:** Start at the planned change point (`generateIndex`) and trace the first piece of state it modifies (`elements`).
- **Key insight:** Forward reasoning always starts at the change point rather than the symptom.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-5.svg

```text
(generateIndex) ---> (elements)
```

### Figure 11.6 (p. 160, PDF 183) — Further Effects of Changes in generateIndex
- **What it shows:** Four-bubble forward sketch showing `generateIndex` -> `elements` branching out to `getElementCount` and `getElement`.
- **How to read:** Follow `elements` outward to every method whose observable behavior depends on it (excluding `addElement`, whose behavior doesn't change based on `elements`'s contents).
- **Key insight:** Tracing state outward reveals every public query that can sense regressions from your edit.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-6.svg

```text
(generateIndex) ---> (elements) -+--> (getElementCount)
                                 +--> (getElement)
```

### Figure 11.7 (p. 160, PDF 183) — addElement Affects elements
- **What it shows:** Two-bubble forward sketch showing our second change point `addElement` pointing to `elements`.
- **How to read:** Because we are editing both `generateIndex` and `addElement`, we must trace forward from `addElement` too.
- **Key insight:** Every separate change point in a planned edit needs its own forward trace before merging.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-7.svg

```text
(addElement) ---> (elements)
```

### Figure 11.8 (p. 161, PDF 184) — Effect Sketch of the InMemoryDirectory Class
- **What it shows:** Complete 5-bubble bow-tie sketch for `InMemoryDirectory`: both `addElement` and `generateIndex` funnel into `elements`, which branches out to `getElementCount` and `getElement`.
- **How to read:** Notice `elements` sits at the waist of the bow-tie, and `getElementCount`/`getElement` are the sole external sensing surfaces on `InMemoryDirectory`.
- **Key insight:** Testing through `getElementCount` and `getElement` covers all intra-class effects of modifying both `addElement` and `generateIndex`.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-8.svg

```text
(addElement) ----+                  +--> (getElementCount)
                 +--> (elements) ---+
(generateIndex) -+                  +--> (getElement)
```

### Figure 11.9 (p. 162, PDF 185) — Effects Through the Element Class
- **What it shows:** Four-bubble collaborator sketch showing `generateIndex` (`creates`) -> `newElement`, `generateIndex` -> `newElement.addText`, and `newElement.addText` -> both `newElement` and `newElement.text`.
- **How to read:** Trace creation and mutation separately: `generateIndex` constructs `newElement` and then mutates its `text` via `addText`.
- **Key insight:** Effect sketches must follow collaborator objects (`Element`) so tests also assert collaborator state (`element.getText()`).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-9.svg

```text
(generateIndex) --creates--> (newElement) <-- (newElement.addText) --> (newElement.text)
       \_______________________________________^
```

### Figure 11.10 (p. 163, PDF 186) — generateIndex Affecting Element State & elements Collection
- **What it shows:** Five-bubble sketch extending Figure 11.9 with an additional arrow from `generateIndex` to `elements`.
- **How to read:** See how `generateIndex` simultaneously populates `newElement.text` and inserts `newElement` into `elements`, meaning `getElement("index").getText()` senses the full chain.
- **Key insight:** Combining intra-class and collaborator effect sketches pinpoints the exact getter chain (`getElement().getText()`) required for complete sensing.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-10.svg

```text
(generateIndex) --creates--> (newElement) <-- (newElement.addText) --> (newElement.text)
       |_______________________________^
       +---> (elements)
```

### Figure 11.11 (p. 169, PDF 192) — Effect Sketch for CppClass (Before Simplification)
- **What it shows:** Revisits `CppClass`'s 5-bubble effect sketch showing direct fan-out from `any declaration in declarations` to BOTH `getInterface` and `getDeclaration`.
- **How to read:** Look at the two green arrows leaving `any declaration in declarations`: testing `getInterface` alone would leave `getDeclaration` unexercised.
- **Key insight:** Duplicate data access produces unnecessary fan-out in effect sketches, inflating the number of separate tests required.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-11.svg

```text
(declarations) ---> {getDeclarationCount, getInterface, getDeclaration}
(any declaration) ---> {getInterface, getDeclaration}
```

### Figure 11.12 (p. 170, PDF 193) — Effect Sketch for CppClass (Comparison Reference)
- **What it shows:** Before-state comparison sketch placed directly above Figure 11.13 on p. 170 showing `getInterface` directly reading `any declaration in declarations`.
- **How to read:** Compare the green arrows directly against Figure 11.13 below to see how one line of deduplication reshapes the graph.
- **Key insight:** Side-by-side effect sketches turn subtle internal refactoring improvements into visible topological simplification.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-12.svg

```text
(any declaration) ---> (getInterface)
(any declaration) ---> (getDeclaration)  [before]
```

### Figure 11.13 (p. 170, PDF 193) — Effect Sketch for Changed CppClass (Simplified)
- **What it shows:** Post-refactoring sketch for `CppClass`: `any declaration in declarations` points ONLY to `getDeclaration`, and a gold vertical arrow runs from `getDeclaration` up into `getInterface` (because `getInterface` now calls `getDeclaration(indices[n])`).
- **How to read:** Trace the path `any declaration` -> `getDeclaration` -> `getInterface`: exercising `getInterface` now automatically covers `getDeclaration` too.
- **Key insight:** Removing tiny pieces of duplication collapses effect endpoints, making testing decisions simpler and coverage denser.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-13.svg

```text
(declarations) ---> {getDeclarationCount, getInterface, getDeclaration}
(any declaration) ---> (getDeclaration) --delegates--> (getInterface)
```
