# WELC Chapter 8: How Do I Add a Feature?

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 87–104 (PDF 110–127)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch08-adding-a-feature-tdd-difference
- **Verification:** 9/10 (2027-01-01) · Ledger 9/10 extracted

> **Plain-language summary:** Relying exclusively on Sprout and Wrap leaves legacy classes untouched, breeds silent duplication, and embeds fear and resignation into the codebase. Once a class is under test, two high-leverage techniques let you add features cleanly: (1) Legacy Test-Driven Development (Steps 0–5), which separates writing new behavior from refactoring duplication so you never juggle both at once; and (2) Programming by Difference, which uses temporary subclassing to pass tests fast and then—protected by those tests—refactors away from inheritance toward cohesive composition (e.g., MailingConfiguration renamed to MailingList) or LSP-safe Normalized Hierarchies.

## §8.1 · Confronting the Beast & Legacy Test-Driven Development (Steps 0–5, InstrumentCalculator & One Thing at a Time) (pp. 87–94)

> **Plain idea:** Falling back on Chapter 6 sprouting and wrapping forever leaves old code decaying, risks duplicating logic hidden in untested methods, and breeds fear and resignation. Once you put a class under test (Step 0), TDD's five-step cycle lets you write new features independently of legacy tangles—even temporarily copying code side by side so you can compare it—before safely folding away duplication in a separate refactoring pass.

**Three Hazards of Hiding Behind Sprouting & Wrapping (p. 87):** Feathers warns that falling back on Chapter 6 tactics whenever tests are hard carries three hidden costs: (1) **existing code never improves** because it isn't meaningfully modified; (2) **duplication festers**—new sprouted/wrapped code can duplicate untested legacy code without anyone noticing until far along; and (3) **fear and resignation** take hold—every sprout and wrap becomes a subtle reminder that the team is afraid to touch the legacy core. 'In general, it's better to confront the beast than hide from it' by bringing the class under test (Ch. 9, 10, 13).

**Standard TDD Algorithm & `InstrumentCalculator` Walkthrough (pp. 88–93):** Feathers calls TDD the most powerful feature-addition technique he knows: (1) Write a failing test case, (2) Get it to compile, (3) Make it pass, (4) Remove duplication, (5) Repeat. In his Java financial-commodities example (`InstrumentCalculator`), Cycle 1 writes `testFirstMoment()` expecting `-0.5` about `2.0` for elements `1.0` and `2.0`, stubs `firstMomentAbout(double point)` returning `Double.NaN` so it compiles and fails first, then implements the loop (noting a larger step is fine when the math is certain). Cycle 2 guards against empty-list division by zero: a test expects `InvalidBasisException` (`fail("expected InvalidBasisException")` if none is thrown, failing initially with `ArithmeticException`), and adding `throws InvalidBasisException` won't compile until `if (elements.size() == 0) throw new InvalidBasisException("no elements");` is written. The exact JUnit 3 exception-test idiom Feathers writes (pp. 89–90) is: `try { new InstrumentCalculator().firstMomentAbout(0.0); fail("expected InvalidBasisException"); } catch (InvalidBasisException e) {}` — which fails if no exception is thrown or if any other exception (such as `ArithmeticException`) is thrown, and passes only when `InvalidBasisException` is caught.

**Deliberate Side-by-Side Copy-Paste & Removing Duplication (pp. 91–93):** In Cycle 3, adding `secondMomentAbout(double point)` (expected `0.5`, using `Math.pow(element - point, 2.0)`) tempts us to prematurely expose a general `nth` method to callers—which would burden clients with passing arbitrary `N`. Instead, Feathers puts generalization on hold to stay focused on compiling, **copies `firstMomentAbout` into `secondMomentAbout`**, makes the test pass, and THEN extracts `private double nthMomentAbout(double point, double n)` called by both `firstMomentAbout(point)` (`n=1.0`) and `secondMomentAbout(point)` (`n=2.0`). Feathers emphasizes why temporary copy-and-modify is uniquely powerful in awful legacy code: placing your modified version side by side with the old code makes differences obvious and lets you either fold duplication away cleanly or discard the attempt while preserving the original to learn from.

**Callout — TDD and Legacy Code & Extended 6-Step Algorithm (p. 94):** TDD's supreme gift in legacy code is **separation of concerns in time**: you concentrate on **one thing at a time—either writing code or refactoring, never both at once**. For legacy code, Feathers extends the algorithm with Step 0 and a non-invasive constraint on Step 3:
- **0.** Get the class you want to change under test.
- **1.** Write a failing test case.
- **2.** Get it to compile.
- **3.** Make it pass. *(Try not to change existing code as you do this.)*
- **4.** Remove duplication.
- **5.** Repeat.

### Principle: Separate Feature Writing from Duplication Removal via Legacy TDD (Steps 0–5)
- **Rule:** First put the target class under test (Step 0); then strictly alternate between writing failing tests + making them pass without altering existing code, and refactoring to fold away duplication.
- **Rationale:** Never mixing feature creation and structural refactoring in the same step prevents compounding legacy risk while steadily eliminating duplication and fear.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Identifies three hazards of over-relying on Ch. 6 sprouting/wrapping: untouched legacy code, festering duplication, and fear/resignation (p. 87).
- Walks through 3 complete TDD cycles on Java `InstrumentCalculator` (`firstMomentAbout`, `InvalidBasisException`, `secondMomentAbout` -> `private nthMomentAbout`) (pp. 88–93).
- Explains why temporary copy-paste side by side with awful legacy code aids comprehension as long as Step 4 removes the duplication under tests (pp. 92–93).
- Presents the 'TDD and Legacy Code' callout (one thing at a time: writing vs. refactoring) and the 6-step Legacy TDD algorithm (Steps 0–5) (p. 94).

**What we infer:**
- Returning `Double.NaN` in the compile stub ensures the new test actually fails for the right reason before writing the real implementation, proving the assertion is wired properly.

*The worked example below captures Feathers' exact `InstrumentCalculator` 3-cycle Java TDD sequence from pp. 88–93.*

### Worked Example (Created): InstrumentCalculator: Three TDD Cycles Culminating in Private `nthMomentAbout(point, n)` (pp. 88–93)
- **Scenario:** A financial commodities class `InstrumentCalculator` needs first and second statistical moments about a point without exposing an arbitrary `N` parameter to clients.
- **Implementation:** Cycle 1: Test `firstMomentAbout(2.0)` == `-0.5`, stub returning `Double.NaN`, implement loop.
Cycle 2: Test empty list throws `InvalidBasisException` (instead of `ArithmeticException`), add guard `if (elements.size() == 0) throw new InvalidBasisException("no elements")`.
Cycle 3: Test `secondMomentAbout(2.0)` == `0.5`, copy-paste `firstMomentAbout`, swap to `Math.pow(element - point, 2.0)` to go green, then extract `private nthMomentAbout(point, n)` and delegate both public methods to it.

```text
public double firstMomentAbout(double point) throws InvalidBasisException {
    return nthMomentAbout(point, 1.0);
}
public double secondMomentAbout(double point) throws InvalidBasisException {
    return nthMomentAbout(point, 2.0);
}
private double nthMomentAbout(double point, double n) throws InvalidBasisException {
    if (elements.size() == 0) throw new InvalidBasisException("no elements");
    double numerator = 0.0;
    for (Iterator it = elements.iterator(); it.hasNext(); ) {
        double element = ((Double)(it.next())).doubleValue();
        numerator += Math.pow(element - point, n);
    }
    return numerator / elements.size();
}

// JUnit 3 empty-basis exception test (pp. 89-90):
try {
    new InstrumentCalculator().firstMomentAbout(0.0);
    fail("expected InvalidBasisException");
} catch (InvalidBasisException e) {}
```

- **Outcome:** Clean client API (`firstMomentAbout`, `secondMomentAbout`) backed by zero-duplication private helper `nthMomentAbout`, built one step at a time with 100% test coverage.

### How to Apply
1. Step 0: Put the target legacy class into a test harness (Ch. 9–10) and write characterization tests if existing behavior is unclear (Ch. 13).
2. Steps 1–3: Write one failing test, add the minimal stub to compile and fail, then make it pass—avoiding edits to existing production paths while getting green.
3. Step 4: With all tests green, switch hats to refactoring and fold away any copy-pasted or structural duplication.
4. Step 5: Repeat for edge cases (such as empty-collection exceptions) and subsequent variations.
- **Where to use:** Any legacy class you can bring under test where new behavior must be added reliably without spreading duplication or fear.
- **When NOT to use:** Do not stop after Step 3 if you used copy-paste to get green—skipping Step 4 turns TDD's temporary shortcut into permanent legacy debt.
- **Verification:** Every new method and error branch was driven by a failing test first, and zero copy-pasted duplication remains after Step 4.

### Trade-Offs & Common Mistakes
- **Temporary copy-paste in Step 3 + refactor in Step 4 vs. generalizing upfront while coding?** Generalizing upfront mixes design speculation with implementation and risks awkward public APIs; copying side by side gets green fast under tests so Step 4 can extract the cleanest private abstraction.
- [Anti-pattern] Defaulting to Chapter 6 Sprout/Wrap permanently out of fear of touching legacy classes, allowing silent duplication and resignation to accumulate.
- [Anti-pattern] Copying legacy methods to get a new test green and then skipping Step 4 (Remove Duplication).

### Links
- [contrasts-with] **legacy-code/not-much-time-sprout-wrap**: Chapter 8 explicitly contrasts confronting legacy code via TDD against Chapter 6's time-pressured Sprout/Wrap fallbacks, naming duplication and fear as their long-term hazards.
- [extends] **legacy-code/removing-code-duplication**: Chapter 21 expands Step 4 (Remove Duplication) into systematic OO deduplication across sibling classes and hierarchies.

- **Search terms:** TDD Test-Driven Development Legacy TDD Steps 0-5 InstrumentCalculator firstMomentAbout secondMomentAbout nthMomentAbout Double.NaN InvalidBasisException ArithmeticException one thing at a time copy paste duplication fear resignation Kent Beck Dave Astels

---

## §8.2 · Programming by Difference: Temporary Subclassing, Refactoring to Composition (`MailingList`), Rename Class Power, LSP (`Square`/`Rectangle`), and Normalized Hierarchies (pp. 94–104)

> **Plain idea:** Programming by Difference uses a quick subclass override to introduce and test a new variation without touching a tested legacy class—not because inheritance must stay forever, but because passing tests give you rapid freedom to pivot when a second orthogonal feature (combinatorial subclass explosion) arrives. In `MessageForwarder`, Feathers pivots from `AnonymousMessageForwarder` -> `Properties` -> `MailingConfiguration` -> renamed `MailingList` (calling Rename Class 'the most powerful refactoring'), and details the Liskov Substitution Principle (`Square`/`Rectangle` + two rules of thumb) and Normalized Hierarchies.

**Programming by Difference & Its Combinatorial Catch (Figures 8.1–8.2, pp. 94–97):** Reviving a 1980s OO technique that fell out of favor in the 1990s due to inheritance abuse, Feathers reframes it for legacy code: **using inheritance initially does NOT mean keeping it**. In Java's `MessageForwarder` (introduced as `MailForwarder` on p. 94), adding anonymous mailing lists only requires changing `private getFromAddress(Message)` to `protected` and creating `AnonymousMessageForwarder` overriding `getFromAddress` (Fig. 8.1) so `testAnonymous()` passes immediately. The catch appears when a second independent feature arrives—sending BCC copies to off-list recipients via `OffListMessageForwarder` overriding `processMessage` (Fig. 8.2): **putting independent features into distinct subclasses forces a one-feature-at-a-time choice** (you cannot combine anonymous AND off-list without combinatorial subclass explosion!).

**Pivoting from Subclassing to Configuration to Domain Composition (Figures 8.3–8.6, pp. 97–101):** Protected by `testAnonymous()`, Feathers pivots smoothly: (1) add a `Properties configuration` constructor parameter (`"anonymous"="true"`), move the conditional into `MessageForwarder.getFromAddress`, comment out the override in `AnonymousMessageForwarder` to prove tests still pass, delete the subclass, and clean up via `Extract Method` (`getAnonymousFrom()` / `getFrom(message)`). (2) When properties and conditionals multiply (SRP pressure, Ch. 20), wrap the properties in `MailingConfiguration` (`getProperty`/`addProperty`, Fig. 8.3). (3) Move `getFromAddress(Message)` onto `MailingConfiguration` so low-level property getters/setters vanish (Fig. 8.4). (4) Add `buildRecipientList(List recipients) : List` for off-list recipients (Fig. 8.5). (5) Because the object now actively shapes mailing-list behavior rather than passively holding config, rename `MailingConfiguration` to **`MailingList`** (Fig. 8.6). Feathers highlights this with a landmark callout (p. 101): **'There are many powerful refactorings, but Rename Class is the most powerful. It changes the way people see code and lets them notice possibilities that they might not have considered before.'**

**Sidebar — The Liskov Substitution Principle (LSP) & Two Rules of Thumb (pp. 101–102):** Overriding concrete methods introduces subtle **LSP violations**, illustrated via the classic **`Square extends Rectangle`** example: calling `r.setWidth(3); r.setHeight(4);` on a `Rectangle` reference holding a `Square` either breaks squareness (`area == 12`) or violates client expectations (`area == 16`). Subclass objects must be substitutable for superclasses without clients needing to know the concrete subtype. Because LSP depends on client expectations, no purely mechanical check suffices—Feathers gives **two practical rules of thumb (p. 102)**:
1. **Whenever possible, avoid overriding concrete methods.**
2. **If you do override a concrete method, see if you can call the method you are overriding (`super`) inside the overriding method.** Feathers explicitly points out (pp. 102–103) that `AnonymousMessageForwarder.getFromAddress` violated **both** rules of thumb: it overrode the concrete method `MessageForwarder.getFromAddress` (breaking Rule 1) **AND** did so completely replacing it **without calling `super.getFromAddress(...)`** (breaking Rule 2).

**Normalized Hierarchies (Figure 8.7, pp. 103–104) & Further Reading (p. 104):** When concrete overrides pile up (`AnonymousMessageForwarder` overriding concrete `MessageForwarder.getFromAddress`), readers inspecting `MessageForwarder` get misled about what actually executes. If inheritance should stay, convert it into a **Normalized Hierarchy** (Fig. 8.7): **no class has more than one implementation of a method—no subclass overrides a concrete method inherited from a superclass**. Here, `MessageForwarder` becomes `{abstract}` with `# getFromAddress(Message) {abstract}`, implemented independently by `AddressPreservingForwarder` and `AnonymousForwarder`. Now asking 'How does class X do Y?' is always unambiguous: either the implementation sits in X or it's abstract and defined in subclasses. Feathers adds pragmatism (p. 104): an occasional concrete override is tolerable if LSP holds, but periodically evaluate distance from normalized form before splitting responsibilities. Summary (p. 104) recommends **Kent Beck, *Test-Driven Development by Example* (Addison-Wesley, 2002)** and **Dave Astels, *Test-Driven Development: A Practical Guide* (Prentice Hall PTR, 2003)**.

### Principle: Use Subclassing as a Temporary Bridge, Then Refactor to Composition or a Normalized LSP-Safe Hierarchy
- **Rule:** Introduce a quick variation via Programming by Difference to get tests green fast, then—before orthogonal variations multiply—pivot to delegation/composition (using Rename Class to reveal domain roles) or normalize the hierarchy so zero subclasses override concrete methods.
- **Rationale:** Tests make temporary inheritance cheap to discard, preventing combinatorial subclass explosions and subtle Liskov Substitution Principle bugs.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Traces `MessageForwarder` -> `AnonymousMessageForwarder` -> `OffListMessageForwarder` combinatorial trap -> `Properties` -> `MailingConfiguration` -> `MailingList` across Figures 8.1–8.6 (pp. 94–101).
- Declares 'Rename Class is the most powerful' refactoring because it changes how people see code and unlocks new design possibilities (p. 101).
- Presents the Liskov Substitution Principle sidebar (`Square extends Rectangle`, 3x4 -> 16 vs. 12) and two concrete-override rules of thumb (pp. 101–102).
- Defines 'normalized hierarchy' (no subclass overrides a concrete superclass method) with `{abstract} MessageForwarder` -> `AddressPreservingForwarder` & `AnonymousForwarder` (Figure 8.7, pp. 103–104).
- Recommends Kent Beck (2002) and Dave Astels (2003) TDD books in Summary (p. 104).

**What we infer:**
- Commenting out the override in `AnonymousMessageForwarder` before deleting the class is a surgical verification trick: it proves the superclass configuration path genuinely handles the test before removing any callers.

*The evolution blueprint below traces Feathers' exact `MessageForwarder` transformation across pp. 95–103 (Figures 8.1–8.7).*

### Worked Example (Created): MessageForwarder Evolution: Subclass -> Properties -> MailingConfiguration -> MailingList (or Normalized Hierarchy)
- **Scenario:** A tested `MessageForwarder` must add anonymous sender rewriting AND later off-list BCC recipients—two features that must be combinable.
- **Implementation:** 1. Quick bridge: change `getFromAddress` to `protected`, subclass `AnonymousMessageForwarder` to pass `testAnonymous()` (Fig. 8.1).
2. When `OffListMessageForwarder` threatens combinatorial explosion (Fig. 8.2), pivot under test to `Properties`, comment out override & delete subclass.
3. Extract `MailingConfiguration`, move `getFromAddress` and `buildRecipientList` into it (Figs. 8.3–8.5), then Rename Class -> `MailingList` (Fig. 8.6).
4. Alternative if inheritance is kept: normalize via `{abstract} MessageForwarder` + `AddressPreservingForwarder` & `AnonymousForwarder` (Fig. 8.7).

```text
Path A (Composition — Combinable Features):
  MessageForwarder --> MailingList { +getFromAddress(Message), +buildRecipientList(List) }

Path B (Normalized Hierarchy — LSP-Safe Single Axis):
  {abstract} MessageForwarder { #getFromAddress(Message) {abstract} }
      ^--- AddressPreservingForwarder
      ^--- AnonymousForwarder
```

- **Outcome:** Both anonymous and off-list rules compose freely inside `MailingList` with clear domain naming and zero LSP violations.

### How to Apply
1. Write a failing test for the new variation against a temporary subclass overriding a narrow protected hook (Programming by Difference).
2. When a second independent variation appears (or concrete overrides accumulate), stop before creating combinatorial subclasses.
3. Refactor under test coverage toward a collaborator object—moving behavior alongside its configuration—and use Rename Class once its true domain role emerges.
4. If keeping inheritance, convert to a Normalized Hierarchy where the superclass declares the hook abstract and siblings provide concrete implementations.
- **Where to use:** Adding behavioral variations to an already-tested legacy OO class without destabilizing existing callers.
- **When NOT to use:** Do not keep stacking subclasses for orthogonal features or overriding concrete superclass methods in ways that violate client LSP assumptions.
- **Verification:** Orthogonal features combine cleanly via delegation, or any remaining hierarchy is normalized (zero concrete-over-concrete overrides).

### Trade-Offs & Common Mistakes
- **Composition (`MailingList`) vs. Normalized Hierarchy (`{abstract} MessageForwarder`)?** Composition handles multiple orthogonal variations (anonymous + off-list) effortlessly without subclass multiplication; a Normalized Hierarchy is simpler when variations are strictly mutually exclusive along a single axis.
- [Anti-pattern] Leaving temporary Programming-by-Difference subclasses in place across multiple independent feature axes until combinatorial classes (`AnonymousOffListForwarder`) explode.
- [Anti-pattern] Keeping passive `*Configuration` or `*Properties` class names after moving domain behavior onto them, hiding a first-class concept like `MailingList`.
- [Anti-pattern] Overriding concrete superclass methods (`Square extends Rectangle`) in ways that silently break client expectations (LSP violation).

### Links
- [extends] **legacy-code/big-class-responsibilities**: Chapter 20 directly expands the Single Responsibility Principle (p. 246) referenced on p. 99 when deciding whether configuration conditionals belong inside `MessageForwarder` or a separate collaborator.
- [relates-to] **fundamentals-of-software-architecture-2e/architecture-styles**: Both Feathers' 'Rename Class' insight and FSA2's domain-partitioning guidance emphasize that naming abstractions after active domain concepts reshapes how teams evolve systems.

- **Search terms:** Programming by Difference MessageForwarder MailForwarder AnonymousMessageForwarder OffListMessageForwarder MailingConfiguration MailingList Rename Class most powerful refactoring Liskov Substitution Principle LSP Square Rectangle normalized hierarchy AddressPreservingForwarder AnonymousForwarder

---

## All 7 Inspected Figures (Original Redraws)

### Figure 8.1 (p. 96, PDF 119) — Subclassing MessageForwarder (Programming by Difference)
- **What it shows:** UML generalization diagram with `MessageForwarder` (`+ MessageForwarder()`, `+ processMessage(Message)`, `- forwardMessage(Message)`, `# getFromAddress(Message)`, `...`) inherited by `AnonymousMessageForwarder` (`# getFromAddress(Message)`).
- **How to read:** Observe the single visibility widening (`-` private to `#` protected on `getFromAddress`) enabling the subclass to pass `testAnonymous()` rapidly.
- **Key insight:** Programming by Difference gets a new feature under passing test fast without modifying the core class body.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-8-1.svg

```text
[MessageForwarder: +MessageForwarder(), +processMessage(), -forwardMessage(), #getFromAddress()]
          ^
          |
[AnonymousMessageForwarder: #getFromAddress(Message)]
```

### Figure 8.2 (p. 97, PDF 120) — Subclassing for Two Independent Differences (Combinatorial Trap)
- **What it shows:** UML diagram with `MessageForwarder` inherited by TWO sibling subclasses: `OffListMessageForwarder` (`+ processMessage(Message)`) and `AnonymousMessageForwarder` (`# getFromAddress(Message)`).
- **How to read:** Look at the two separate branches: an instance can be EITHER `OffListMessageForwarder` OR `AnonymousMessageForwarder`, never both at once.
- **Key insight:** Independent features encoded as separate subclasses cannot be combined cleanly—signaling the exact moment to refactor to composition.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-8-2.svg

```text
             [MessageForwarder]
                     ^
        +------------+------------+
        |                         |
[OffListMessageForwarder] [AnonymousMessageForwarder]
 +processMessage(Message)  #getFromAddress(Message)
```

### Figure 8.3 (p. 100, PDF 123) — Delegating to MailingConfiguration
- **What it shows:** UML association from `MessageForwarder` (still retaining `# getFromAddress(Message)`) to `MailingConfiguration` (`+ getProperty(String) : String`, `+ addProperty(String name, String value)`).
- **How to read:** Notice `MailingConfiguration` initially looks like a thin wrapper around `Properties`—only the first stepping stone.
- **Key insight:** Introducing a dedicated collaborator object creates a landing zone where scattered conditionals can migrate.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-8-3.svg

```text
[MessageForwarder (#getFromAddress)] ---> [MailingConfiguration (+getProperty, +addProperty)]
```

### Figure 8.4 (p. 100, PDF 123) — Moving Behavior to MailingConfiguration
- **What it shows:** UML association from `MessageForwarder` (now without `getFromAddress`) to `MailingConfiguration` (`+ getFromAddress(Message)`), with low-level `getProperty`/`addProperty` removed.
- **How to read:** Compare with Figure 8.3: `getFromAddress` moved right alongside the configuration properties it reads, eliminating passive getter/setter noise.
- **Key insight:** Moving behavior to the object that holds the configuration converts a passive property bag into a higher-level abstraction.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-8-4.svg

```text
[MessageForwarder] ---> [MailingConfiguration (+getFromAddress(Message))]
```

### Figure 8.5 (p. 100, PDF 123) — Moving More Behavior to MailingConfiguration
- **What it shows:** UML association from `MessageForwarder` to `MailingConfiguration` now exposing both `+ getFromAddress(Message)` and `+ buildRecipientList(List recipients) : List`.
- **How to read:** Observe both anonymous-sender and off-list-recipient logic now live cleanly together as methods on the collaborator.
- **Key insight:** Once multiple active domain operations gather on a configuration class, its name stops fitting its true responsibility.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-8-5.svg

```text
[MessageForwarder] ---> [MailingConfiguration (+getFromAddress(Message), +buildRecipientList(List) : List)]
```

### Figure 8.6 (p. 101, PDF 124) — MailingConfiguration Renamed as MailingList
- **What it shows:** UML association from `MessageForwarder` to `MailingList` (`+ getFromAddress(Message)`, `+ buildRecipientList(List recipients) : List`), renaming the passive `MailingConfiguration` into an active domain concept.
- **How to read:** Compare the gold-highlighted `MailingList` box with Figure 8.5: identical structure, vastly clearer domain mental model.
- **Key insight:** Rename Class is the most powerful refactoring because changing a class's name changes how developers see the whole design.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-8-6.svg

```text
[MessageForwarder] ---> [MailingList (+getFromAddress(Message), +buildRecipientList(List) : List)]
```

### Figure 8.7 (p. 103, PDF 126) — Normalized Hierarchy (LSP-Safe Alternative)
- **What it shows:** UML hierarchy with `{abstract} MessageForwarder` declaring `# getFromAddress(Message) {abstract}`, inherited by two concrete sibling subclasses: `AddressPreservingForwarder` (`# getFromAddress(Message)`) and `AnonymousForwarder` (`# getFromAddress(Message)`).
- **How to read:** Verify that `MessageForwarder` provides NO concrete body for `getFromAddress`—neither subclass overrides a concrete superclass method.
- **Key insight:** In a Normalized Hierarchy, every method has at most one concrete implementation along any root-to-leaf path, eliminating hidden override surprises and LSP traps.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-8-7.svg

```text
        [{abstract} MessageForwarder: #getFromAddress(Message) {abstract}]
                                      ^
                  +-------------------+-------------------+
                  |                                       |
    [AddressPreservingForwarder]                 [AnonymousForwarder]
      #getFromAddress(Message)                     #getFromAddress(Message)
```
