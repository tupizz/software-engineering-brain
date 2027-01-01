# WELC Chapter 23: How Do I Know That I'm Not Breaking Anything?

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 309–318 (PDF 332–341)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch23-safe-editing-without-tests
- **Verification:** 10/10 (undefined) · Ledger 4/4 extracted

> **Plain-language summary:** Unlike metal, wood, or plastic, code never fatigues—short of a stray cosmic ray flipping a bit, the ONLY way software breaks is when a human edits it (a stray dropped book cover on a keyboard, or an obfuscated C poem that compiles). Because initial dependency-breaking refactorings (Chapter 25) happen BEFORE tests exist, Feathers equips you with five mechanical and psychological risk-reducers: **Hyperaware Editing** (knowing whether every keystroke changes behavior), **Single-Goal Editing** ('programming is the art of doing one thing at a time'), **Preserve Signatures** (exact 6-step copy-paste buffer discipline), **Lean on the Compiler** (with strict awareness of its **inheritance blind spot**), and **Pair Programming** ('working in legacy code is surgery, and doctors never operate alone').

## §23.1 · Code Fragility, Hyperaware Editing (Keystroke Classification & Flow) & Single-Goal Editing ('One Thing at a Time') (pp. 309–312)

> **Plain idea:** Code never wears out—only our edits inject faults. Practice **Hyperaware Editing** by classifying every keystroke as behavior-preserving (comment, formatting spacebar, uncalled literal) vs. behavior-changing (active numeric/string literal, method call) and using fast sub-second tests or pairing to reach a refreshing flow state rather than anxious exhaustion. Pair it with **Single-Goal Editing**: stop acting like a 'super-smart programmer' juggling five nested edits at once; write secondary discoveries on paper and live by Feathers' mantra—*'Programming is the art of doing one thing at a time.'*

**Code Is a Strange, Fragile Material (p. 309):** Physical materials (metal, wood, plastic) fatigue with repeated use; code left alone NEVER breaks (short of a **stray cosmic ray flipping a bit** on storage media). Humans editing code are the primary source of faults—and breaking it is frighteningly easy (some typed poems even compile, as in the **Obfuscated C Code Contest `www.ioccc.org`**, or a stray character entered when a book cover drops onto your keyboard).

**Hyperaware Editing (p. 310):** Every single keystroke falls into one of two categories: it either **changes software behavior** or **doesn't** (typing in a comment = no; holding down spacebar to format = micro-refactoring; typing an uncalled string literal = no until the keystroke that finishes a method call using it; editing an active numeric literal = functional change). Fast sub-second TDD harnesses and pair programming cultivate hyperaware editing—and Feathers even predicts **edit-triggered continuous testing IDEs** running tests on every keystroke! Crucially, hyperaware editing is a **refreshing flow state**, NOT exhausting—what truly exhausts programmers is coding WITHOUT feedback, scared of silently breaking code while juggling mental state.

**Single-Goal Editing & Judgment Over Raw Recall (pp. 311–312):** Early in his career, Feathers idolized 'super-smart' programmers who held entire systems in their heads (he once memorized obscure C++ corners and the **UML metamodel** before realizing knowing UML metamodel trivia was pointless and somewhat sad). Today he knows **judgment** beats raw recall. Trying to act super-smart triggers **multitasking thrashing**—hopping from feature -> cleanup -> another method while a pair partner rides you like a jockey/gambler yelling *'Yeah, yeah, yeah! Fix that and then we'll do this!'*, spending the last 3/4 of the session fixing what the first 1/4 broke. The disciplined alternative: when you drift to inspect messy method X mid-edit, your partner asks **'What are you doing?'**, writes **method X on a piece of paper** next to the computer, and pulls you back to finish ONE edit, run tests, and only then start X. Mantra (p. 312): **'Programming is the art of doing one thing at a time.'**

### Principle: Treat Every Keystroke Consciously and Commit to Strictly One Goal at a Time
- **Rule:** Classify edits as behavior-preserving vs. behavior-changing before typing, jot tangent cleanups on a scratchpad beside the keyboard, and let a partner challenge you whenever 'What are you doing?' has more than one answer.
- **Rationale:** Single-goal focus prevents cascading multi-file thrashing and turns anxious guesswork into a calm, fast feedback flow state.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Contrasts code against fatiguing materials (cosmic ray caveat, IOCCC `www.ioccc.org`, book cover on keyboard, p. 309).
- Defines `Hyperaware Editing` (2 keystroke categories, edit-triggered testing prediction, flow state vs. fear exhaustion, p. 310) and `Single-Goal Editing` (C++/UML metamodel anecdote, racehorse/jockey pair vs. writing method X on paper, 'Programming is the art of doing one thing at a time', pp. 311–312).

**What we infer:**
- Feathers' 2004 prediction of edit-triggered testing IDEs materialized years later in continuous test runners like NCrunch, Wallaby.js, and Vitest watch mode.

*The example operationalizes Feathers' scratchpad / 'What are you doing?' single-goal pairing protocol from p. 312.*

### Worked Example (Created): The Paper-Parking-Lot Protocol for Single-Goal Legacy Editing (p. 312)
- **Scenario:** While breaking a constructor dependency in `OrderService`, you open `TaxCalculator.compute()` and feel tempted to reformat it and rename three confusing fields immediately.
- **Implementation:** Apply the mantra ('What are you doing?' -> 2 things!). Write `TaxCalculator.compute() cleanup` on a physical sticky note, return immediately to `OrderService`, finish the single dependency break, run tests, commit, and THEN pick up the next item from the paper.

```text
Active Goal Stack (MAX SIZE = 1):
  [NOW]   1. Parameterize Constructor on OrderService -> compile -> green tests
  [PAPER] 2. Inspect TaxCalculator.compute() for null edge case
  [PAPER] 3. Rename confusing TaxCalculator fields (behavior-preserving commit)
```

- **Outcome:** Eliminates multi-file integration failures and turns 4-hour thrashing episodes into crisp 10-minute verified commits.

### How to Apply
1. Keep a physical notepad beside your keyboard to park every secondary cleanup or tangent spotted mid-edit.
2. Before each edit block, state aloud (or to your pair) whether you are making a behavior-preserving refactor OR a functional change—never both in the same keystroke burst.
3. Whenever you or your partner answers 'What are you doing?' with two tasks, stop, park one on paper, and finish one cleanly.
- **Where to use:** Every pre-test dependency-breaking session and every legacy bug fix where messy neighboring code tempts scope creep.
- **When NOT to use:** Never relax single-goal discipline when working without tests—untested multitasking is the #1 cause of mystery regressions.
- **Verification:** Each commit or test run reflects exactly one cohesive goal (either pure structural refactor OR one tested behavioral change).

### Trade-Offs & Common Mistakes
- **Fixing every messy line you spot immediately vs. parking tangents on paper?** Fixing tangents immediately feels heroic ('killing the beast in its lair') yet causes 3/4 of the session to go into debugging broken edits; parking tangents is noticeably faster and far safer.
- [Anti-pattern] Acting like a 'super-smart programmer' holding five simultaneous edits across four files in working memory without running tests.
- [Anti-pattern] Mixing behavior-changing literal tweaks and structural cleanups inside the same untested editing burst.

### Links
- [extends] **legacy-code/working-with-feedback**: Deepens Chapter 2's Edit-and-Pray vs. Cover-and-Modify discipline with the psychological mechanics of fast feedback and single-goal focus.

- **Search terms:** code never fatigues cosmic ray IOCCC obfuscated C Hyperaware Editing keystroke classification spacebar micro refactoring edit-triggered testing flow state Single-Goal Editing UML metamodel racehorse jockey paper What are you doing one thing at a time

---

## §23.2 · `Preserve Signatures` (6-Step Buffer Discipline), `Lean on the Compiler` (2 Steps & Inheritance Trap) & `Pair Programming` ('Doctors Never Operate Alone') (pp. 312–317)

> **Plain idea:** Three mechanical safety nets guard pre-test dependency breaking: (1) **`Preserve Signatures`**—resist 'cleaning up' parameter lists while breaking dependencies (`process` -> `processOrders`), instead executing Feathers' mechanical 6-step copy/paste-buffer sequence so zero argument types or orders drift; (2) **`Lean on the Compiler`**—alter a declaration (`Exchange`), compile, and navigate to every error, ALWAYS remembering its **#1 blind spot: inheritance** (commenting out an overriding `getX()` silently falls back to the superclass with zero compile errors!); and (3) **`Pair Programming`**—because working in legacy code is surgery, and doctors never operate alone.

**`Preserve Signatures` — Resist Premature Cleanup & Exact 6-Step Buffer Sequence (pp. 312–314):** Initial dependency-breaking refactorings (Ch. 25) run WITHOUT tests and must be ultra-conservative. Feathers recounts his early mistake during `Expose Static Method (345)` on `process(List orders, int dailyTarget, double interestRate, int compensationPercent)`: trying to wrap arguments into new `OrderBatch` and `CompensationTarget` helper classes (even slipping `interestRate * 100`) introduced foolish untested bugs! Instead, keep signatures byte-identical via **6 mechanical copy/paste steps (p. 314)**:
1. Copy the entire argument list into the copy/paste buffer.
2. Type the empty new method declaration (`private void processOrders() {}`).
3. Paste the buffer into the new method declaration.
4. Type the empty call (`processOrders();`).
5. Paste the buffer into the call (`processOrders(List orders, int dailyTarget, ...);`).
6. Delete ONLY the types, leaving the exact argument names (`processOrders(orders, dailyTarget, ...);`).
Also applies to turning constructor parameters into instance fields in `Break Out Method Object (330)`. Still check manually whether your new method hides a base-class method!

**`Lean on the Compiler` — 2 Steps, Slow-Build Caveat & Inheritance Blind Spot (pp. 315–316):** In statically typed languages, use type checking to locate every edit site (e.g., wrapping C++ globals `domestic_exchange_rate` and `foreign_exchange_rate` in `class Exchange { ... }; Exchange exchange;` so compiler errors pinpoint every `exchange.` prefix needed, or swapping a class type to an interface to discover needed methods). **Exact 2 steps (p. 316):** (1) Alter a declaration to cause compile errors; (2) Navigate to those errors and make changes. **Caveat 1:** Impractical when builds are painfully slow (see Ch. 7 -> search instead). **Caveat 2 — Biggest Danger = Inheritance (p. 316):** Commenting out `public int getX() { return x; }` in Java to find callers may produce **ZERO compile errors** NOT because `getX()` is unused, but because a **superclass defines a concrete `getX()`** that silently takes over! Same trap happens with inherited variables.

**`Pair Programming` — Legacy Surgery (pp. 316–317):** Standard in Extreme Programming (XP); Feathers **insists** you pair when applying Chapter 25's dependency-breaking techniques without tests: **'Let's face it, working in legacy code is surgery, and doctors never operate alone.'** Recommends *Pair Programming Illuminated* by **Laurie Williams and Robert Kessler** (Addison-Wesley, 2002) and `www.pairprogramming.com`.

### Principle: Combine Signature Preservation, Compiler-Guided Edits (Guarding Against Inheritance), and Pairing During Untested Surgery
- **Rule:** Copy/paste parameter lists verbatim via the 6-step `Preserve Signatures` move, use `Lean on the Compiler` while manually checking superclasses for silent inheritance fallback, and pair on every invasive pre-test dependency break.
- **Rationale:** Mechanical copy-paste removes human transcription errors, static type checking finds call sites exhaustively (except inheritance shadowing), and a second pair of eyes catches subtle semantic slips before tests exist.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Illustrates `Preserve Signatures` via `process(List orders, int dailyTarget, double interestRate, int compensationPercent)` (`OrderBatch`/`CompensationTarget` mistake vs. exact 6-step paste-buffer recipe, pp. 312–314).
- Defines `Lean on the Compiler` (`Exchange` C++ globals, exact 2 steps, slow-build caveat, Java `getX()` superclass inheritance trap, pp. 315–316) and `Pair Programming` ('doctors never operate alone', Williams & Kessler 2002, pp. 316–317).

**What we infer:**
- Every single Chapter 25 dependency-breaking technique assumes you have internalized Chapter 23's five safety disciplines—especially `Preserve Signatures` and `Lean on the Compiler`.

*The snippet reproduces Feathers' `Exchange` compiler-leaning move (p. 315) and Java `getX()` inheritance trap (p. 316).*

### Worked Example (Created): Leaning on the C++ Compiler (`class Exchange`) & Catching Java's `getX()` Inheritance Blind Spot (pp. 315–316)
- **Scenario:** Encapsulating C++ globals `domestic_exchange_rate`/`foreign_exchange_rate` safely, vs. commenting out Java `getX()` to detect callers.
- **Implementation:** Wrap globals in `class Exchange` + `Exchange exchange;` and let compile errors guide adding `exchange.` prefixes; for `getX()`, inspect the superclass chain BEFORE trusting zero compile errors.

```text
// Safe Lean on the Compiler (C++):
class Exchange { public: double domestic_exchange_rate; double foreign_exchange_rate; };
Exchange exchange; // Comment out bare globals -> compiler flags every site needing exchange.

// DANGER — Inheritance Blind Spot (Java, p. 316):
// /* public int getX() { return x; } */ -> 0 compile errors if superclass also defines concrete getX()!
```

- **Outcome:** Captures every global reference mechanically while preventing silent behavioral changes from superclass fallback.

### How to Apply
1. During pre-test extractions, execute the 6-step `Preserve Signatures` copy/paste sequence without improving parameter objects yet.
2. Alter declarations deliberately to `Lean on the Compiler` (when builds are fast), and ALWAYS check the inheritance hierarchy for shadowed methods or fields.
3. Pair with a teammate whenever applying Chapter 25's invasive dependency-breaking refactorings without test coverage.
- **Where to use:** Statically typed legacy codebases (C++, Java, C#, TypeScript) during Chapter 25 dependency-breaking edits before tests exist.
- **When NOT to use:** Avoid `Lean on the Compiler` when full rebuilds take 30+ minutes (use text/AST search or break build dependencies per Ch. 7 first).
- **Verification:** Method signatures match verbatim across call sites, no superclass method silently intercepted a commented-out override, and a second engineer reviewed the surgery.

### Trade-Offs & Common Mistakes
- **Clean up ugly parameter lists while breaking dependencies vs. strict `Preserve Signatures`?** Improving parameter objects (`OrderBatch`, `CompensationTarget`) before tests exist introduces silent bugs; preserving ugly signatures gets tests in place first so design cleanup happens safely afterward.
- [Anti-pattern] Assuming zero compile errors after commenting out a method proves it is unused without checking for a concrete superclass method.
- [Anti-pattern] Performing risky pre-test dependency-breaking surgery solo while simultaneously inventing new helper parameter classes.

### Links
- [enables] **legacy-code/dependency-breaking-techniques**: Provides the exact pre-test safety mechanics (`Preserve Signatures`, `Lean on the Compiler`, pairing) cited throughout all 24 Chapter 25 techniques.

- **Search terms:** Preserve Signatures 6 steps copy paste buffer OrderBatch CompensationTarget Expose Static Method Lean on the Compiler Exchange domestic_exchange_rate inheritance blind spot getX superclass Pair Programming XP surgery doctors never operate alone Laurie Williams Robert Kessler

---

## All 0 Inspected Figures (Original Redraws)

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] Rust 2024 Edition (Rust 1.85.0, Feb 2025): Borrow Checking, Exhaustive Pattern Matching & Trait-Based Seams Eliminate Whole Classes of Pre-Test Refactoring Bugs (2025-02-20)
- **Primary source:** https://doc.rust-lang.org/edition-guide/rust-2024/index.html (The Rust Project Developers · The Rust Edition Guide — Rust 2024 Edition (Shipped in Rust 1.85.0))
- **What changed:** Rust 2024 Edition (released Feb 20, 2025 in Rust 1.85.0), alongside strict TypeScript 5.8 and modern Kotlin/C# nullability analyzers, dramatically expanded what static compilers prove before a single test executes: ownership/borrow checking prevents use-after-free and aliased-mutation bugs (such as Chapter 25's C++ `Supersede Instance Variable` dangling-alias hazard), exhaustive `match` catches missing enum branches, and Rust's lack of implementation inheritance completely eliminates Chapter 23's silent superclass-fallback blind spot!
- **Relation to Ch. 5:** Confirms and updates Chapter 23: validates Feathers' `Lean on the Compiler` discipline while showing how modern affine/algebraic type systems close classic C++/Java compiler blind spots (null dereferences, hidden inheritance overrides, raw-pointer lifetime leaks)—though logical/business-rule changes still require unit tests.
- **Engineering takeaway:** Enable strict compiler/nullability/exhaustiveness checks (`strictNullChecks`, `-Werror`, Clippy/Rust traits) when modernizing legacy code so `Lean on the Compiler` catches structural and lifetime faults automatically.
