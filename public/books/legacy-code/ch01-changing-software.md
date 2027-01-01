# WELC Chapter 1: Changing Software

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 3–8 (PDF 26–31)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch01-changing-software
- **Ledger Coverage:** 8 extracted, 4 merged, 0 skipped (12/12 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Every software edit falls under one of four reasons—adding a feature, fixing a bug, improving design (refactoring), or optimizing resource usage—yet across all four, the central technical problem is the same: altering a tiny sliver of behavior while preserving a massive surface area of existing behavior that users depend on. Because avoiding change causes classes to bloat, skills to atrophy, and fear to compound—while merely 'trying harder' provides no verification—teams need mechanical techniques to know what must change, confirm it works, and verify nothing else broke.

## §1.1 · Four Reasons to Change Software: Why Behavioral Change Matters More Than Feature vs. Bug Labels (pp. 3–5)

> **Plain idea:** Organizations argue endlessly over whether a request is a 'feature' or a 'bug fix', but technically what determines risk is whether you are adding new behavior or modifying/removing existing behavior that users already trust. Even pure code additions subtly change behavior the moment they are wired into the UI or execution path.

Feathers opens the mechanics of change by listing the four primary reasons teams change software (p. 3): (1) Adding a feature, (2) Fixing a bug, (3) Improving the design, and (4) Optimizing resource usage. While software literature had discussed refactoring, Feathers widens the frame to analyze how change works in the thorniest legacy situations.

Using a concrete web application example (pp. 3–4)—a manager asks to move the company logo from the left side of a page to the right side and animate it for the next release—Feathers shows that 'bug fix' vs. 'new feature' is perspective-dependent. To the customer/manager, the page has a problem to fix; to developers, it is fresh work and a new feature; and organizational contracts or quality initiatives often force teams to classify them separately. Technically, those labels obscure the far more consequential distinction: adding new behavior versus changing or removing existing behavior.

Callout principle (p. 4): 'Behavior is the most important thing about software. It is what users depend on. Users like it when we add behavior (provided it is what they really wanted), but if we change or remove behavior they depend on (introduce bugs), they stop trusting us.' Moving the logo both adds behavior (logo renders on the right) and removes behavior (no logo on the left). Even placing a logo where none existed raises the question of whether something else previously rendered there.

To give programmers a sharper operational lens, Feathers distinguishes modifying existing code (including HTML, which 'kind of counts as code')—which risks changing existing behavior—from adding new code and calling it—which tends toward adding behavior. He demonstrates this with the Java `CDPlayer` class (pp. 4–5): `CDPlayer` initially has `addTrackListing(Track track)`. Adding a new method `replaceTrackListing(String name, Track track)` neither adds nor changes runtime behavior until something calls it. Once a new UI button is wired to invoke `replaceTrackListing`, the system gains the new behavior AND subtly changes existing behavior (the UI renders differently and takes roughly a microsecond longer to display)—proving it is nearly impossible to add behavior without changing existing behavior to at least some degree.

### Principle: Classify Changes by Behavioral Impact, Not Ticket Labels
- **Rule:** Evaluate every edit by separating what new behavior is being added from what existing user-depended behavior might be altered or removed.
- **Rationale:** User trust collapses when relied-upon behavior breaks; distinguishing pure code additions (dormant until called) from edits to live execution paths exposes real regression risk immediately.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Enumerates the four primary reasons to change software: adding a feature, fixing a bug, improving the design, and optimizing resource usage (p. 3).
- Uses the web company logo move (left to right + animated) to prove feature vs. bug fix is subjective while behavioral change is technically decisive (pp. 3–4).
- States in a highlighted callout box that behavior is the most important thing about software and breaking depended-upon behavior destroys user trust (p. 4).
- Uses the Java CDPlayer example (addTrackListing -> adding replaceTrackListing + UI button) to show uncalled code changes nothing, while wiring it in subtly shifts rendering and ~1 microsecond timing (pp. 4–5).

**What we infer:**
- Staging new logic in isolated, uncalled methods or classes first (as Chapter 6's Sprout tactics formalize) exploits the CDPlayer insight: zero behavioral risk while developing and testing the new code, isolating risk solely to the single wiring call site.
- Non-functional shifts like rendering layout or latency count as behavioral changes when users or downstream SLAs depend on them.

*The code listing below reproduces Feathers' exact Java CDPlayer progression from pp. 4–5, annotated with its three behavioral stages.*

### Worked Example (Created): CDPlayer: Dormant Method Addition vs. Live UI Wiring (Book Example, pp. 4–5)
- **Scenario:** A Java CDPlayer class supports addTrackListing(Track track). We need to add track replacement capability and expose it to users.
- **Implementation:** First add replaceTrackListing(String name, Track track) to CDPlayer (zero runtime behavioral change while uncalled). Second, wire a new button into the CDPlayer UI to invoke it—introducing the new replacement behavior while subtly altering UI layout and display timing (~1 microsecond).

```text
// Stage 1: Existing class (p. 4)
public class CDPlayer {
    public void addTrackListing(Track track) { ... }
}

// Stage 2: Adding uncalled method -> NEITHER adds nor changes behavior (p. 5)
public class CDPlayer {
    public void addTrackListing(Track track) { ... }
    public void replaceTrackListing(String name, Track track) { ... }
}

// Stage 3: Adding UI button calling replaceTrackListing()
// -> Adds new behavior AND subtly changes existing UI rendering + ~1us timing.
```

- **Outcome:** Separates zero-risk additive staging from the exact call-site transition where behavioral regression risk begins.

### How to Apply
1. Ignore ticket taxonomy ('bug' vs. 'feature') when assessing technical risk; ask instead which existing behaviors must remain unchanged.
2. Identify whether your edit modifies existing live code/HTML or adds isolated new methods/classes.
3. Stage new logic in uncalled methods/classes first, test it independently, and minimize the wiring footprint into live code.
- **Where to use:** Before editing any legacy module, UI template, or service handler during scoping and PR review.
- **When NOT to use:** Do not treat 'purely additive' UI or API changes as completely risk-free; wiring them still alters rendering, timing, memory, or schema surfaces.
- **Verification:** Both the new behavior and all adjacent untouched user-visible behaviors are explicitly listed before editing.

### Trade-Offs & Common Mistakes
- **Modify existing code inline vs. add isolated new code and wire a single call?** Inline edits mingle new and old behavior inside untested logic, multiplying regression risk; additive staging confines behavioral risk to the narrow wiring seam at the cost of a small extra method or class.
- [Anti-pattern] Assuming a 'small bug fix' or 'cosmetic HTML logo move' carries low regression risk without checking removed or displaced behavior.
- [Anti-pattern] Treating 'adding a feature' as pure addition without checking subtle rendering, timing, or side-effect shifts on existing behavior.

### Links
- [extends] **legacy-code/not-much-time-sprout-wrap**: Chapter 6 operationalizes this distinction between adding new code and editing existing code through Sprout Method, Sprout Class, Wrap Method, and Wrap Class.
- [extends] **fundamentos-arq/evolutionary-architecture**: Connects Feathers' code-level behavioral preservation discipline to FSA2's architectural fitness functions that protect invariants continuously.

- **Search terms:** four reasons change software adding feature fixing bug improving design optimizing resource usage company logo CDPlayer addTrackListing replaceTrackListing behavioral change user trust

---

## §1.2 · Improving Design (Refactoring) vs. Optimization: Holding Functionality Invariant (pp. 5–6)

> **Plain idea:** Both refactoring and optimization hold existing functionality strictly constant while changing one other dimension: refactoring changes internal program structure for maintainability (via small test-backed steps, not reformatting or risky rewrites), whereas optimization changes resource usage (typically time or memory).

Improving design means altering software structure to make it more maintainable while keeping its behavior intact; losing or breaking behavior during design improvement introduces a bug—which is why many programmers fear attempting design improvements at all (p. 5).

Feathers defines refactoring specifically in contrast to both ends of 'general cleanup' (p. 5): refactoring is NOT low-risk cosmetic reformatting of source code, and it is NOT invasive, risky rewriting of large chunks of code. Instead, refactoring is a disciplined series of small structural modifications, supported by tests that verify existing behavior remains intact at every step, in order to make the code easier to change. Crucially, Feathers notes a subtle boundary: no functional changes are supposed to happen during refactoring, though non-functional behavior such as performance can shift slightly for better or worse as structure changes.

Optimization shares the exact same core constraint as refactoring—holding functionality identical—while targeting a different axis (p. 6). In both refactoring and optimization, the developer promises: 'We're going to keep functionality exactly the same when we make changes, but we are going to change something else.' In refactoring, that 'something else' is program structure (maintainability). In optimization, that 'something else' is a resource consumed by the program, usually execution time or memory.

### Principle: Change Only One Axis at a Time While Holding Functionality Invariant
- **Rule:** Execute refactoring (structure-only) and optimization (time/memory-only) as separate, small, test-verified steps rather than mixing them with feature edits or speculative rewrites.
- **Rationale:** Holding functionality constant lets automated tests immediately pinpoint any accidental behavioral drift caused by a structural or performance edit.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Defines refactoring as improving design without changing behavior via small structural modifications supported by tests—explicitly distinguishing it from low-risk reformatting and risky chunk rewrites (p. 5).
- Notes that refactoring forbids functional changes even though structural modifications may incidentally alter performance (p. 5).
- Shows that optimization mirrors refactoring by holding functionality invariant while changing resource usage, typically time or memory (p. 6).

**What we infer:**
- Separating refactoring commits from feature/bug-fix commits and from optimization commits directly operationalizes Feathers' invariant rule during code review.
- Optimizing code without behavior-locking unit tests AND performance benchmarks risks breaking both functionality and speed simultaneously.

*The two-commit workflow below is an original created example illustrating Feathers' separation of refactoring vs. optimization invariants.*

### Worked Example (Created): Decoupling Structural Refactoring from Memory/Time Optimization in a Report Aggregator
- **Scenario:** A legacy billing aggregator takes 12 seconds and is tangled in one 400-line method with nested loops and duplicated tax parsing.
- **Implementation:** Phase A (Refactoring only): lock current outputs with unit tests and extract cohesive helper methods without touching algorithm complexity or functional outputs. Phase B (Optimization only): replace the O(N^2) linear lookup inside the isolated helper with a HashMap index while verifying the exact same test suite stays green and execution drops below 150ms.

```text
Commit 1 [REFACTOR]: Structure = CHANGES | Functionality = INVARIANT | Resource = ~unchanged
  -> Extract parseTaxRule() & lookupAccount() under green unit tests
Commit 2 [OPTIMIZE]: Structure = minimal  | Functionality = INVARIANT | Resource = CHANGES (12s -> 140ms)
  -> Swap O(N^2) scan for Map<AccountId, Account> inside lookupAccount(), re-run exact same tests
```

- **Outcome:** Prevents tangled diffs where a bug introduced by structural edits is masked by algorithmic changes.

### How to Apply
1. Confirm whether the current step is refactoring (structure changes, functionality fixed) or optimization (time/memory changes, functionality fixed).
2. Put fast tests around the target functionality before touching structure or resource usage.
3. Take small verified steps—running tests after each edit—rather than rewriting chunks wholesale.
- **Where to use:** When cleaning up tangled modules before feature work or tuning CPU/memory hotspots in legacy services.
- **When NOT to use:** Avoid calling untested rewrites 'refactoring'—without tests verifying preserved behavior, a rewrite is Edit-and-Pray.
- **Verification:** Existing unit tests pass unchanged before and after the refactoring or optimization step.

### Trade-Offs & Common Mistakes
- **Small test-backed refactoring steps vs. wholesale rewrite of an ugly module?** Rewriting feels faster upfront but routinely drops undocumented edge-case behavior; small test-backed refactorings preserve existing behavior incrementally and keep the system shippable after every step.
- [Anti-pattern] Equating cosmetic code reformatting or risky big-bang rewrites with disciplined refactoring.
- [Anti-pattern] Mixing behavioral bug fixes, structural refactorings, and performance optimizations in a single untested edit.

### Links
- [extends] **legacy-code/tools**: Chapter 5 quotes Martin Fowler's 1999 definition of refactoring and shows how even automated refactoring tools can silently violate behavior preservation.
- [extends] **ai-engineering/inference-optimization**: Mirrors AIE's inference optimization rule: optimize latency/memory (quantization, KV cache, batching) only while holding task quality invariant via evaluations.

- **Search terms:** improving design refactoring general cleanup reformatting rewriting small structural modifications optimization resource usage time memory functionality invariant

---

## §1.3 · Putting It All Together: The Three Change Dimensions, Two Matrix Views, and Preserving Existing Behavior (pp. 6–7)

> **Plain idea:** Separating 'New Functionality' from existing 'Functionality' reveals a surprising unification: Adding a Feature, Refactoring, and Optimizing ALL hold existing functionality invariant, and even Fixing a Bug alters only a tiny fraction compared to everything that must stay unchanged (Figure 1.1). The real difficulty is not knowing how much of that vast existing behavior is at risk when we edit.

Feathers synthesizes all four reasons for change along three dimensions that can vary when working in a system (p. 6): Structure, Functionality, and Resource Usage. In his first 3-row matrix (p. 6, top), Refactoring and Optimization look superficially similar because both leave Functionality unchanged ('—') while changing Structure (Refactoring) or Resource Usage (Optimizing), whereas Adding a Feature and Fixing a Bug change both Structure and Functionality.

Then Feathers refines the matrix by splitting Functionality into two rows: 'New Functionality' and existing 'Functionality' (p. 6, bottom, 4-row table). That single refinement flips the intuition: Adding a Feature changes Structure and New Functionality, while holding existing Functionality ('—') and Resource Usage ('—') invariant. Thus Adding a Feature, Refactoring, and Optimizing ALL hold existing functionality invariant! Even when scrutinizing Fixing a Bug—the sole column where existing Functionality changes—the altered slice is typically minuscule compared to the vast body of untouched behavior.

Figure 1.1 ('Preserving behavior', p. 7) makes this asymmetry unmistakable: a wide bar of Existing Behavior dwarfs the thin edge of New Behavior. Practically, this means we face a dual mandate: (1) get the small targeted change right, and (2) preserve the massive surrounding behavior. Preserving behavior requires far more than 'leaving untouched code alone'—we must KNOW it has not changed. Because we rarely know how much existing behavior is silently at risk during an edit, Feathers concludes that understanding is the key to safe change, highlighted in the p. 7 callout: 'Preserving existing behavior is one of the largest challenges in software development. Even when we are changing primary features, we often have very large areas of behavior that we have to preserve.'

### Principle: Preservation Dominates Every Software Change
- **Rule:** Treat every feature addition, bug fix, refactoring, and optimization primarily as a behavior-preservation problem: verify what must stay unchanged, not merely what is new.
- **Rationale:** Because the unknown blast radius of existing behavior vastly outweighs the small changed surface, verifying preservation is the dominant determinant of production safety.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Identifies three general dimensions that change: structure, functionality, and resource usage (p. 6).
- Presents the 3-row table (Structure / Functionality / Resource Usage) and refines it into the 4-row table splitting New Functionality from existing Functionality (p. 6).
- Draws Figure 1.1 showing Existing Behavior occupying almost the entire bar vs. a small New Behavior slice (p. 7).
- Explains that the real challenge is not merely the size of existing behavior, but not knowing how much of that behavior is at risk during an edit (p. 7).

**What we infer:**
- This unified 4-row matrix explains why automated regression safety nets (Chapter 2) and effect analysis (Chapter 11) pay off equally for features, bug fixes, refactorings, and optimizations.

*The preservation audit matrix below is an original created example applying Feathers' 4-row matrix (p. 6) to a real sprint backlog.*

### Worked Example (Created): Mapping Sprint Work Items to Feathers' 4-Row Invariant Matrix
- **Scenario:** A payments team has four concurrent tickets in a legacy checkout service: (1) add PIX QR payment, (2) fix rounding bug on 3-decimal tax rates, (3) extract TaxCalculator from CheckoutController, and (4) reduce checkout DB queries from 18 to 3.
- **Implementation:** Classify each ticket against Feathers' 4 rows (Structure, New Functionality, Existing Functionality, Resource Usage) so every PR explicitly locks all invariant rows with tests before merging.

```text
Ticket                 | Structure | New Func | Existing Func | Resource  | Must-Preserve Invariant
-----------------------+-----------+----------+---------------+-----------+-------------------------
1. Add PIX QR          | Changes   | Changes  | ---           | ---       | Card/boleto checkout flows
2. Fix 3-dec rounding  | Changes   | ---      | Changes (tiny)| ---       | All 2-dec & exempt invoices
3. Extract TaxCalc     | Changes   | ---      | ---           | ---       | 100% tax outputs identical
4. 18 -> 3 DB queries  | ---       | ---      | ---           | Changes   | 100% payloads & side effects
```

- **Outcome:** Shifts code reviews from 'does the new 5% work?' to 'have we proven the unchanged 95% did not break?'

### How to Apply
1. Classify your task using Feathers' 4-row table (Structure, New Functionality, Existing Functionality, Resource Usage).
2. Explicitly enumerate the '—' (invariant) rows that must remain untouched.
3. Identify which existing behaviors are potentially at risk along the dependency graph before editing.
- **Where to use:** Task triage, PR descriptions, and deciding test scope before modifying legacy code.
- **When NOT to use:** Do not assume 'we did not touch that file' guarantees preserved behavior when shared state, inheritance, or global side effects exist.
- **Verification:** Every invariant row in the 4-row matrix has an explicit automated test or verification strategy.

### Trade-Offs & Common Mistakes
- **Testing only the new behavior slice vs. covering the at-risk existing behavior slice too?** Testing only the new behavior is quicker upfront but leaves the giant Figure 1.1 Existing Behavior bar unprotected; covering the at-risk existing behavior takes modest upfront effort and prevents silent production regressions.
- [Anti-pattern] Believing 'preserving behavior just means leaving the rest of the code alone'.
- [Anti-pattern] Reviewing PRs exclusively for the correctness of newly added lines without verifying existing behavior invariants.

### Links
- [prerequisite] **legacy-code/reasoning-about-effects**: Chapter 11 directly answers the 'how much existing behavior is at risk?' problem posed on p. 7 through forward effect sketches.
- [extends] **arch-hard-parts/architecture-decision-trade-offs**: Parallels SAHP's emphasis on mapping blast radius and invariant architectural constraints before modifying coupled production systems.

- **Search terms:** putting it all together structure functionality new functionality resource usage table Figure 1.1 preserving behavior existing behavior new behavior understanding risk

---

## §1.4 · Risky Change: Three Risk-Mitigation Questions, the Avoidance Spiral, and Why Trying Harder Fails (pp. 7–8)

> **Plain idea:** Safe change requires answering three questions: what to change, how to know it is right, and how to know nothing broke. Teams that manage risk by avoiding edits ('if it's not broke, don't fix it') trigger a self-reinforcing decay spiral of bloated methods, rusty refactoring skills, and paralyzing fear—and simply hiring more people to scrutinize code harder still gives no proof of correctness.

To mitigate the risk of changing code while preserving behavior, Feathers establishes three foundational questions every developer must answer (p. 8): (1) What changes do we have to make? (2) How will we know that we've done them correctly? (3) How will we know that we haven't broken anything?

Feathers then asks: 'How much change can you afford if changes are risky?' Most teams try to manage risk conservatively by minimizing edits—sometimes formally ('If it's not broke, don't fix it'), sometimes informally ('Create another method for that? No, I'll just put the lines right here in the method where I can see them—less editing, safer.').

Avoiding change creates three compounding negative consequences (p. 8): (1) Code bloat and cognitive overload—existing classes and methods grow larger and harder to understand. In healthy systems, learning an area leaves you calm and confident; in poorly structured code, moving from comprehension to editing feels 'like jumping off a cliff to avoid a tiger'—hesitating until forced to leap. (2) Skill atrophy (rustiness)—developers who rarely split big classes or refactor get rusty at it; doing it a couple of times a week makes it routine and sharpens judgment about what can and cannot break. (3) Escalating fear—teams live under daily dread of change, often not realizing how intense their fear was until better techniques make it fade.

Chapter 1 closes by dismantling the obvious false alternative: 'just try harder'—hiring more people so everyone has ample time to sit, analyze, and scrutinize the code to make changes the 'right' way (p. 8). Even after exhaustive human scrutiny, 'will anyone know that they've gotten it right?' That unanswered question sets up Chapter 2's core pivot from Edit-and-Pray to fast automated feedback.

### Principle: Replace Fear-Driven Avoidance and Manual Scrutiny with Verifiable Feedback
- **Rule:** Never manage change risk by stuffing code inline or relying solely on harder human inspection; build fast verification mechanisms that directly answer all three risk-mitigation questions.
- **Rationale:** Avoiding structural edits accelerates code bloat, atrophies refactoring muscles, and breeds team paralysis, while human scrutiny alone cannot prove behavior was preserved.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- States the three risk-mitigation questions: (1) What changes do we have to make? (2) How will we know we've done them correctly? (3) How will we know we haven't broken anything? (p. 8).
- Quotes the classic avoidance rationalization ('If it's not broke, don't fix it' and inline stuffing for 'less editing') and traces its three consequences: larger/harder classes ('jumping off a cliff to avoid a tiger'), rusty refactoring skills, and pervasive team fear (p. 8).
- Challenges the 'try harder / hire more people to scrutinize code' alternative by asking whether anyone actually knows they got it right afterward (p. 8).

**What we infer:**
- Team fear is an architectural and testing diagnostic signal: when developers hesitate like jumping off a cliff before small edits, the bottleneck is missing feedback rather than lack of developer diligence.

*The pre-change checklist below is an original created example turning Feathers' three p. 8 questions into a pull-request gate.*

### Worked Example (Created): Breaking the 'Inline Stuffing' Fear Habit with a 3-Question PR Gate
- **Scenario:** A developer faces a 600-line OrderProcessor.process() method and proposes adding 25 lines inline because 'extracting a helper might break something'.
- **Implementation:** Require answering Feathers' 3 questions before editing: (1) Exact change point = discount eligibility check; (2) Correctness proof = 4 unit tests on a sprouted method; (3) Non-breakage proof = characterization tests covering the caller's existing paths.

```text
Q1 (What changes?):   Add seasonal tier check before total calculation.
Q2 (Done correctly?): 4 fast JUnit tests on newly sprouted applySeasonalDiscount().
Q3 (Nothing broken?): Characterization tests locking existing subtotal/tax/shipping outputs.
Result: Team practices small extractions weekly -> method shrinks instead of bloating, fear drops.
```

- **Outcome:** Replaces paralyzing inline stuffing with a repeatable feedback loop that builds refactoring fluency every week.

### How to Apply
1. Write explicit answers to Feathers' three risk-mitigation questions before touching legacy code.
2. Challenge any proposal justified by 'fewer lines edited so I put it inline in the giant method'.
3. Practice small, test-backed class/method decompositions regularly (several times a week) so the team stays sharp rather than rusty.
- **Where to use:** Engineering team norms, PR templates, and coaching teams gripped by fear of touching core legacy modules.
- **When NOT to use:** Never cure avoidance by pushing reckless untested rewrites; lower risk via fast tests first (Chapter 2).
- **Verification:** Every non-trivial change answers all three p. 8 questions with concrete automated checks rather than manual inspection promises.

### Trade-Offs & Common Mistakes
- **Longer manual code scrutiny (more reviewers/time) vs. investing that time in automated verification?** Manual scrutiny scales linearly with every future edit and still cannot guarantee zero regressions; automated tests require modest upfront investment and deliver repeatable millisecond verification forever.
- [Anti-pattern] Operating under 'If it's not broke, don't fix it' while continuously stuffing new conditionals inline into monster methods.
- [Anti-pattern] Assuming hiring more people to scrutinize code harder eliminates regression risk.

### Links
- [prerequisite] **legacy-code/working-with-feedback**: Chapter 2 directly answers the closing question of Chapter 1 by contrasting Edit-and-Pray with Cover-and-Modify and fast unit-test feedback.
- [extends] **legacy-code/overwhelmed-morale-improvement**: Chapter 24 revisits the psychological fear and demoralization introduced on p. 8 and gives concrete team practices to rebuild confidence.

- **Search terms:** risky change three questions mitigate risk if not broke dont fix it inline stuffing jumping off a cliff avoid tiger rusty fear try harder scrutiny

---

## All 1 Inspected Figures (Original Redraws)

### Figure 1.1 (p. 7, PDF 30) — Preserving Behavior: Existing Behavior vs. New Behavior
- **What it shows:** A proportional horizontal bar where Existing Behavior occupies over 90% of the total width and New Behavior occupies only a thin slice at the right end, illustrating that across all four reasons for changing software (feature addition, bug fixing, refactoring, optimization) the amount of behavior to preserve dwarfs the amount intentionally changed.
- **How to read:** Compare the wide blue Existing Behavior span on the left against the narrow orange New Behavior sliver on the right; the vertical arrows call out what must stay invariant versus what is being intentionally altered.
- **Key insight:** The hardest part of changing software is not writing the small new slice—it is knowing which parts of the massive Existing Behavior bar are at risk and proving they did not break.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-1-1.svg

```text
+----------------------------------------------------------+----+
|                   Existing Behavior                      |New |
+----------------------------------------------------------+----+
                             ^                               ^
                             |                               |
                     Existing Behavior                  New Behavior
```
