# WELC Chapter 26: Appendix: Refactoring (Extract Method)

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 415–420 (PDF 438–443)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch26-appendix-refactoring
- **Ledger Coverage:** 2 extracted, 0 merged, 0 skipped (2/2 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Pointing readers to Martin Fowler's *Refactoring: Improving the Design of Existing Code* (Addison-Wesley, 1999) for full test-backed refactoring catalogs, Feathers closes the book with a crystal-clear mechanics walkthrough of **Extract Method**—perhaps the single most useful refactoring for legacy code (removing duplication, separating responsibilities, and breaking down methods that grew to do tens or hundreds of things). Prerequisite: thorough tests. Follow Feathers' conservative **8-step comment-out procedure**—demonstrated step by step on Java `Reservation.calculateHandlingFee(int amount)` -> `getPremiumFee(int amount)`—keeping the original code commented out until tests pass so rollback is effortless.

## §App.1 · Fowler's Refactoring Foundation, Why `Extract Method` Matters & Feathers' Exact 8-Step Comment-Out Procedure (pp. 415–416, 418–419)

> **Plain idea:** Martin Fowler's *Refactoring* (1999) is the canonical reference for test-backed refactoring; among all refactorings, **`Extract Method`** is perhaps the most useful because poorly maintained methods grow until they do 2–3—or pathologically tens or hundreds—of distinct things. With thorough tests in place, execute Feathers' exact **8-step mechanics**—commenting out the target block first (not strictly mandatory, yet giving instant rollback if a test fails!), leaning on the compiler to find missing parameters and return values, running tests, and only then deleting the commented lines.

**Canonical Reference & Why `Extract Method` Is Core to Legacy Code (pp. 415, 419):** Feathers cites **Martin Fowler, *Refactoring: Improving the Design of Existing Code* (Addison-Wesley, 1999)** for test-backed refactoring, choosing `Extract Method` to illustrate core mechanics because it is *'perhaps the most useful'* refactoring. Poorly maintained methods accumulate logic until they do 2–3 distinct jobs—or in pathological cases **tens or hundreds**. `Extract Method` delivers **3 core legacy payoffs (p. 419)**: (1) **remove duplication**, (2) **separate responsibilities**, and (3) **break down long methods** (improving readability and enabling reuse).

**Prerequisite & Exact 8-Step `Extract Method` Mechanics (pp. 415–416):** First prerequisite: **a set of tests that thoroughly exercise the method**. Then execute these exact 8 steps:
1. Identify the code you want to extract, and **comment it out**.
2. Think of a name for the new method and **create it as an empty method**.
3. **Place a call** to the new method in the old method.
4. **Copy the code** you want to extract into the new method.
5. **`Lean on the Compiler (315)`** to find out what parameters you must pass and what values you must return.
6. **Adjust the method declaration** to accommodate the parameters and return value (if any).
7. **Run your tests.**
8. **Delete the commented-out code.**

**Why Comment Out First & Automated Tool Shortcut (pp. 418–419):** Feathers explicitly explains his comment-out tip (callout, p. 418): *'Although it isn't strictly necessary, I like to comment out code that I am going to extract; that way, if I make a mistake and a test fails, I can easily go back to what I had, get the test to pass, and then try again.'* If you have an automated refactoring tool, simply select the lines and pick `Extract Method` from the menu—the tool verifies extractability and prompts for the new method name.

### Principle: Execute `Extract Method` Under Thorough Tests Using Comment-Out Rollback Safety and Compiler-Guided Signatures
- **Rule:** Verify tests cover the target method, comment out the extracted block before copying it into an empty method, lean on the compiler for parameters/returns, re-run tests, and delete the commented original only after green tests.
- **Rationale:** Keeping the original lines visibly commented preserves an instant mental diff and one-second rollback if any test fails during manual extraction.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Cites Martin Fowler *Refactoring: Improving the Design of Existing Code* (Addison-Wesley, 1999) and calls `Extract Method` perhaps the most useful refactoring (p. 415).
- Provides the exact 8-step `Extract Method` checklist (pp. 415–416), explains the comment-out rollback safety tip (p. 418), notes automated refactoring tool menu selection, and lists the 3 core legacy uses (extract duplication, separate responsibilities, break down long methods, p. 419).

**What we infer:**
- Notice the sharp contrast with Chapter 25: Chapter 25 techniques are designed to run *without* tests to get tests in place, whereas Appendix `Extract Method` assumes thorough tests already guard the method.

*The checklist blueprint summarizes Feathers' exact 8-step sequence from pp. 415–416.*

### Worked Example (Created): 8-Step Manual `Extract Method` Safety Checklist (pp. 415–416)
- **Scenario:** You have thorough unit tests covering a growing method and need to extract reusable logic manually without an automated refactoring IDE.
- **Implementation:** Comment out the block -> create empty method -> insert call -> copy code into new method -> compile (`Lean on the Compiler`) -> add params/return -> run tests -> delete commented code.

```text
1. Comment out target lines        5. Lean on the Compiler (315) for params & return
2. Create empty new method         6. Adjust declaration & call site
3. Place call in old method        7. Run thorough test suite
4. Copy code into new method       8. Delete commented-out lines ONLY when green
```

- **Outcome:** Guarantees zero silent drift and instant rollback if any test fails mid-extraction.

### How to Apply
1. Confirm thorough unit tests already exercise the method (otherwise use Ch. 22 / Ch. 25 first).
2. Follow steps 1–6 mechanically: comment out, declare empty method, place call, copy code, compile to find undeclared locals, fix signature/return.
3. Run tests (step 7) and delete the commented-out lines (step 8) only after everything passes.
- **Where to use:** Any test-covered method that needs duplication removal, responsibility splitting, or length reduction.
- **When NOT to use:** Do not treat manual `Extract Method` as risk-free when you have NO tests—use Ch. 22's automated-tool-only rule or sensing variables instead.
- **Verification:** All tests pass green and zero commented-out scratch lines remain in the method.

### Trade-Offs & Common Mistakes
- **Commenting out extracted lines temporarily vs. cutting them directly?** Cutting saves one cleanup step, whereas commenting out keeps the original logic visible right above the new call for effortless rollback if tests fail.
- [Anti-pattern] Leaving the commented-out original lines in the file after tests pass (forgetting Step 8).
- [Anti-pattern] Skipping the compiler-guided signature check and guessing parameter/return types by eye.

### Links
- [uses] **legacy-code/safe-editing-without-tests**: Step 5 explicitly invokes Chapter 23's `Lean on the Compiler (315)` to discover every parameter and return value required by the extracted method.

- **Search terms:** Appendix Refactoring Martin Fowler 1999 Extract Method 8 steps comment out Lean on the Compiler rollback automated refactoring tool remove duplication separate responsibilities break down long methods

---

## §App.2 · Complete Java Walkthrough: Extracting `getPremiumFee(int amount)` from `Reservation.calculateHandlingFee(int amount)` (pp. 416–418)

> **Plain idea:** Feathers walks step-by-step through extracting premium handling-fee calculation out of `Reservation.calculateHandlingFee(int amount)` (`amount < 100` -> `getBaseFee(amount)` vs. `else` -> `(amount * PREMIUM_RATE_ADJ) + SURCHARGE`) so another area of the system can reuse it without duplication: comment out the `else` line, declare empty `int getPremiumFee()` + `result += getPremiumFee()`, copy the line in, watch the compiler flag undeclared `result` and `amount`, turn it into `int getPremiumFee(int amount) { return (amount * PREMIUM_RATE_ADJ) + SURCHARGE; }`, run tests, and delete the commented line.

**Starting Code (`Reservation.calculateHandlingFee`, p. 416):** `calculateHandlingFee(int amount)` initializes `int result = 0;`; if `amount < 100`, `result += getBaseFee(amount);`, else `result += (amount * PREMIUM_RATE_ADJ) + SURCHARGE;`, returning `result`. Because another place in the system needs the premium handling-fee logic, we extract it instead of duplicating it.

**Executing Steps 1–4 (pp. 416–417):**
- Step 1: Comment out `// result += (amount * PREMIUM_RATE_ADJ) + SURCHARGE;`.
- Steps 2–3: Create empty `int getPremiumFee() {}` and place `result += getPremiumFee();` inside the `else` branch.
- Step 4: Copy `result += (amount * PREMIUM_RATE_ADJ) + SURCHARGE;` into `getPremiumFee()` and compile.

**Executing Steps 5–8 — Compiler Discovery & Cleanup (pp. 417–418):**
- Step 5 (`Lean on the Compiler`): Compilation fails on two undeclared local variables inside `getPremiumFee()`: **`result`** and **`amount`**.
- Step 6: Because `getPremiumFee` only computes a portion of `result`, change it to **return** `(amount * PREMIUM_RATE_ADJ) + SURCHARGE;` and pass **`int amount`** as a parameter (`result += getPremiumFee(amount);`).
- Steps 7–8: Run tests -> green -> delete the commented-out line `// result += (amount * PREMIUM_RATE_ADJ) + SURCHARGE;`.

### Principle: Let Undeclared-Variable Compile Errors Distinguish Return Values (`result`) from Input Parameters (`amount`)
- **Rule:** Copy extracted statements verbatim into an empty method, inspect every undeclared-variable compile error, pass read-only inputs (`amount`) as parameters, and return computed partial values (`result`) cleanly.
- **Rationale:** Compiler diagnostics eliminate missed dependencies and make the transformation from inline accumulation (`result += ...`) to pure value return (`return ...`) mechanically clear.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks line-by-line through Java `Reservation.calculateHandlingFee(int amount)` -> `getPremiumFee(int amount)` (`PREMIUM_RATE_ADJ`, `SURCHARGE`, `getBaseFee`, undeclared `result` & `amount`, pp. 416–418).

**What we infer:**
- Notice how cleanly `getPremiumFee(int amount)` mirrors the sibling helper `getBaseFee(amount)` already called in the `if` branch—making `calculateHandlingFee` symmetric and self-documenting.

*The listing reproduces Feathers' exact final `Reservation` code from p. 418.*

### Worked Example (Created): Final `Reservation.calculateHandlingFee` + Extracted `getPremiumFee` (p. 418)
- **Scenario:** Premium handling-fee formula `(amount * PREMIUM_RATE_ADJ) + SURCHARGE` is needed elsewhere without duplicating it.
- **Implementation:** Extract `int getPremiumFee(int amount)` returning `(amount * PREMIUM_RATE_ADJ) + SURCHARGE;` and call `result += getPremiumFee(amount);` inside `calculateHandlingFee`.

```text
public class Reservation {
    public int calculateHandlingFee(int amount) {
        int result = 0;
        if (amount < 100) {
            result += getBaseFee(amount);
        } else {
            result += getPremiumFee(amount);
        }
        return result;
    }
    int getPremiumFee(int amount) {
        return (amount * PREMIUM_RATE_ADJ) + SURCHARGE;
    }
}
```

- **Outcome:** Creates a reusable, symmetric helper verified by the existing test suite with zero duplicated calculation.

### How to Apply
1. Spot duplicated or multi-purpose branch logic (such as the `else` branch in `calculateHandlingFee`).
2. Comment it out, scaffold `getPremiumFee()`, copy the body in, and compile to surface undeclared variables (`result`, `amount`).
3. Convert accumulator writes (`result += ...`) into clean return values, pass `amount`, verify tests pass, and delete the commented line.
- **Where to use:** Reusing branch calculations, aligning abstraction levels (`getBaseFee` / `getPremiumFee`), and shrinking test-covered legacy methods.
- **When NOT to use:** If the extracted block mutates two or more distinct local variables that must ALL flow back out, split the block or use `Break Out Method Object` instead.
- **Verification:** `getPremiumFee(int amount)` compiles cleanly, has no side effects on `calculateHandlingFee`'s local `result`, and all unit tests pass.

### Trade-Offs & Common Mistakes
- **Return partial fee from `getPremiumFee(amount)` vs. pass `result` in and mutate/return total?** Returning just the computed premium fee keeps `getPremiumFee(int amount)` pure, symmetric with `getBaseFee(amount)`, and directly reusable by other callers.
- [Anti-pattern] Copy-pasting `(amount * PREMIUM_RATE_ADJ) + SURCHARGE` to another class instead of extracting `getPremiumFee(int amount)`.
- [Anti-pattern] Passing `result` as an extra accumulator parameter into `getPremiumFee(result, amount)` when returning the computed fee directly is cleaner.

### Links
- [enables] **legacy-code/removing-code-duplication**: Powers Chapter 21's duplication-removal workflow (`writeField`, `writeBody`, `getBodySize`) whenever tests are already in place.

- **Search terms:** Reservation calculateHandlingFee getPremiumFee getBaseFee PREMIUM_RATE_ADJ SURCHARGE amount 100 result Extract Method Java worked example

---

## All 0 Inspected Figures (Original Redraws)
