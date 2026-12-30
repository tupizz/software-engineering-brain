# Reference Chapters for `characterization-testing-safety-net`

## Ch. 13: I Need to Make a Change, but I Don't Know What Tests to Write

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 185–196
- **Focus:** Characterization Tests
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#characterization-tests

> **Core idea:** In legacy systems, what the system actually does today matters more than stale specifications; Characterization Tests mechanically lock down actual runtime behavior—including quirks and conversions—so you can change and refactor deterministically.

### Section-by-Section Map

- **13.1 · Characterization Tests & The 5-Step Algorithm:** Automated tests in legacy code are not primarily bug-hunting tools; they are behavior-preserving vises. A Characterization Test documents the actual current behavior of a piece of code rather than guessing what it 'should' do. Feathers' 5-step algorithm: (1) call the code in a test harness, (2) write an assertion you know will fail (e.g., `assertEquals("fred", generator.generate())`), (3) let the test failure tell you the real output, (4) update the assertion to expect that actual output, and (5) repeat. Pair this with The Method Use Rule: before relying on an untested legacy method, write tests documenting its actual contract.
  - Characterization tests record actual runtime truth ('what IS'), not speculative requirements ('what SHOULD be').
  - The 5-step probe loop (call -> intentional failing assert -> read failure -> lock actual value -> repeat) rapidly builds living documentation.
  - If you discover a suspected bug in deployed software, DO NOT silently 'fix' it while characterizing—mark it suspicious and escalate, because downstream users may depend on it.
- **13.2 · Characterizing Classes, Targeted Testing & The 3-Step Heuristic:** When characterizing a class, let curiosity guide you: start with simple intent cases, then probe tangled branches (using sensing variables if needed), failure modes, extreme inputs, and class invariants—ordering test methods cleanly so future readers learn the class like documentation. When extracting or moving code (Targeted Testing), verify BOTH existence and connection—and crucially exercise type conversions (such as `double` vs `long` truncation in `ZonedHawthorneLease.computeValue()`) so 'sunny day' inputs do not mask silent precision loss.
  - Order characterization tests pedagogically: happy-path intent first, edge cases and quirks second.
  - Targeted testing verifies two things during refactoring: does the behavior still exist, AND is it wired correctly?
  - Always test non-trivial inputs that exercise numeric/type conversions along the target branch (e.g., fractional decimals, not just integers).

### Theoretical Foundation

Characterization tests invert the mental model of specification-driven testing. Because legacy documentation is almost always outdated or nonexistent, trying to infer 'intended' specs stalls work and risks breaking downstream consumers who built workarounds around existing quirks. By capturing observable outputs empirically through intentional failing assertions, engineers build a rock-solid behavioral snapshot in minutes.

A subtle danger of characterization testing is false confidence from 'sunny day' cases—inputs that execute a line without exercising its actual type conversions or conditional edges. Choosing inputs that specifically trigger rounding, branch boundaries, and state transitions turns shallow smoke checks into genuine refactoring armor.

### Principles & Heuristics

- **Lock Actual Behavior First, Escalate Suspected Bugs Separately:** Record what deployed legacy code actually outputs today in characterization tests; annotate suspicious behavior explicitly and confirm with stakeholders before changing it. *(In deployed systems, undocumented quirks are frequently relied upon by billing scripts, partners, or downstream services.)*
- **Exercise Branches AND Type Conversions:** Select characterization inputs that exercise every branch being moved and trigger real numeric/string/null conversions along that path. *(Integer-valued inputs can silently pass even when an extracted method accidentally narrows a double to a long.)*

### Worked Practical Examples

#### 5-Step Characterization Loop & Catching Silent Truncation

- **Scenario:** You must extract a pricing formula from `ZonedHawthorneLease.computeValue(int gallons, long totalPrice)` where `1.2 * totalPrice` produces fractional values, but no tests exist.
- **Implementation:** Run the 5-step characterization loop with both low-volume (`gallons < CORP_MIN`) and high-volume non-multiple-of-5 `totalPrice` (e.g., `totalPrice = 13`, giving `15.6`—not an integer!) so any accidental `long` truncation immediately fails.

```text
@Test void characterizesCorporateLeaseAboveMinWithFractionalConversion() {
    ZonedHawthorneLease lease = new ZonedHawthorneLease(MONTHLY, /*corpBase*/ 12.0);
    // Step 2: initially assertEquals(-999.0, lease.computeValue(20, 13)); -> fails with 15.6!
    // Step 4: lock actual observed value exercising double conversion (1.2 * 13 = 15.6)
    assertEquals(15.6, lease.computeValue(20, 13), 0.0001);
    // Note: if extracted method mistakenly returns `long`, 15.0 != 15.6 -> CAUGHT!
}
```

- **Outcome:** Both control-flow branches and floating-point precision are pinned down before extraction begins.

### How to Apply

1. Instantiate the target class and invoke the area you plan to change with a simple input.
2. Write a dummy failing assertion (`assertEquals("__PROBE__", actual)`) and run the test to observe true runtime output.
3. Replace the dummy expectation with the observed output and add a descriptive test name.
4. Expand systematically to cover targeted branches, boundary values, error cases, and type conversions (Step 3 of Feathers' heuristic).
5. Annotate any seemingly buggy observed behavior with `// SUSPICIOUS: confirm with domain owner` rather than silently altering it.

- **Where to use:** Before modifying or refactoring any untested legacy function, class, or calculation whose exact edge-case behavior is undocumented.
- **When to avoid:** When building brand-new greenfield features—there you write specification-driven TDD tests defining desired behavior upfront.
- **Verification check:** Check branch coverage and run a quick manual mutation on each branch and type cast you plan to touch: every mutation triggers a failing characterization test.

### Engineering Trade-Offs

- **Write exhaustive characterization tests for the whole class vs. targeted tests around planned change points?** Exhaustively characterizing a 2,000-line class burns days on code you are not touching. Target the specific branches and conversions affected by your change first, and grow coverage organically with each future ticket.
- **Fix a newly discovered legacy bug immediately vs. preserving it in characterization tests until verified?** In undeployed code, fix immediately. In deployed production systems, silent 'fixes' frequently break downstream workarounds; lock the observed behavior, escalate quickly, and fix in a dedicated tracked change once confirmed.

### Anti-Patterns & AI-Era Traps

- Writing 'golden master' snapshot dumps of massive unstructured blobs without understanding which specific branches and conversions are exercised.
- LLM Trap: Asking an AI coding agent to 'write unit tests for this legacy class'—agents often assert what they THINK the code ought to do (failing immediately or altering prod code to match their guess) instead of running the 5-step characterization loop against actual behavior.

### Big-Picture Connections

- **ai-engineering** (Baseline Evaluation Before Prompt/Model Changes): Characterization tests are the deterministic sibling of baseline evals in AI Engineering: establish empirical baseline behavior before altering any component.

---

## Ch. 16: I Don't Understand the Code Well Enough to Change It

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 209–214
- **Focus:** Comprehension & Scratch Refactoring
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#understanding-unfamiliar-code

> **Core idea:** Never stare passively at impenetrable legacy code hoping comprehension will dawn; actively externalize understanding via Notes/Sketching, Listing Markup, disposable Scratch Refactoring (which you strictly throw away!), and Deleting Unused Code.

### Section-by-Section Map

- **16.1 · Notes/Sketching & Listing Markup:** Reading convoluted code overloads human working memory. Notes/Sketching externalizes mental state onto paper using informal blobs, names, and arrows—never waiting for formal UML perfection because the drawing is a disposable conversation and memory aid. Listing Markup prints long methods/classes on paper and annotates them directly: separating responsibilities visually, drawing vertical lines connecting matching opening/closing braces across sprawling blocks, circling candidate extractions with their coupling counts, and marking cascading variable/method impacts.
  - Informal paper sketches keep mental state stable when exploring tangled call graphs.
  - Listing Markup works for 4 tasks: separating responsibilities, mapping brace structure, circling extractions with coupling counts, and tracing effects.
- **16.2 · Scratch Refactoring & Delete Unused Code:** Scratch Refactoring is Feathers' signature learning technique: check out the code, completely ignore tests, aggressively rename variables, extract methods, and restructure until the core algorithm clicks in your head—and then THROW ALL THE CHANGES AWAY (`git reset --hard` / revert) before writing tests and making real changes cleanly. Beware two subtle risks: (1) introducing a misunderstanding if you make a sloppy scratch edit, and (2) falling in love with your scratch design and ignoring better insights later. Finally, Delete Unused Code ruthlessly—dead code adds pure cognitive noise, and version control preserves history if anyone ever needs it.
  - Scratch Refactoring = fearless, disposable refactoring solely to learn how code works—NEVER commit it!
  - After reverting the scratch branch, you return with deep mental clarity to apply safe dependency breaking and characterization tests.
  - Delete verified dead code aggressively; version control is your archive, not commented-out or unused production blocks.

### Theoretical Foundation

Comprehension is an active physical and structural process, not passive reading. Just as mathematicians simplify equations on scratch paper to see their shape, Scratch Refactoring lets engineers dissolve surface noise (cryptic names, 400-line nesting, dead branches) to uncover the true underlying state machine—without risking production regressions because the entire scratch pass is discarded.

Deleting dead code delivers an immediate, permanent cognitive dividend: every unused helper or unreachable branch you remove shrinks the search space for every future engineer and AI agent reading that file.

### Principles & Heuristics

- **Always Discard Scratch Refactoring Before Real Work:** Treat Scratch Refactoring strictly as a read-only learning spike on a throwaway branch and revert completely before breaking dependencies or shipping edits. *(Committing untested aggressive refactorings turns a learning tool into 'Edit and Pray' production sabotage.)*
- **Trust Version Control and Delete Dead Code:** Once static analysis and search confirm code is genuinely unused (checking dynamic reflection/DI hooks), delete it instead of commenting it out. *(Dead code misleads readers during effect reasoning and bloats comprehension time while version control retains full recovery history.)*

### Inspected Diagrams & Visual Models

#### Figure 16.1 (p. 233) — Informal Back-of-a-Memo Code Exploration Sketch

- **What it shows:** Re-creation of a real hand-drawn exploration sketch (PDF p. 233) made by two programmers browsing unfamiliar code: Level A and Level B arrows pointing into a `(dispatcher)` bubble, branching down to `(local)` and `(remote)` bubbles, plus an `(offline)` bubble looping back across C Child spans—intentionally rough and informal.
- **Key insight:** Precision does not need to live on the paper—a 90-second messy sketch frees working memory and aligns two engineers far faster than polishing formal UML.

```text
  Level A -----------------------+---> (dispatcher)
  Level B -----------------------+     /          \
     ^                                v            v
     | C Child                     (local)      (remote)
     | C Child
     v                           /
     +----------- (offline) <---+
  [Rough disposable sketch: captures mental state while reading!]
```

### Worked Practical Examples

#### 20-Minute Scratch Refactoring Protocol Using Git

- **Scenario:** You inherit an undocumented 700-line `PricingEngine.compute()` method with cryptic single-letter variables (`a`, `t2`, `flg`) and 5 levels of nested conditionals.
- **Implementation:** Create a disposable branch `scratch/learn-pricing`, rename variables fearlessly, extract blocks into readable helper names, take brief notes on seams and invariants discovered, then delete the branch completely before starting real characterization tests on `main`.

```text
git checkout -b scratch/learn-pricing
# 20 mins: aggressively rename `flg` -> `isWholesaleTier`, extract 6 blocks, map inputs/outputs
# Write down 4 bullets: key branches, hidden global reads, best seam, suspicious edge cases
git checkout - && git branch -D scratch/learn-pricing   # MANDATORY DISCARD!
# Now start clean Legacy Code Change Algorithm with full mental map!
```

- **Outcome:** In 20 minutes you gain crystal-clear knowledge of exact seams and edge cases with zero risk of shipping untested refactoring mistakes.

### How to Apply

1. Keep pen and paper beside your keyboard; draw rough Notes/Sketching bubbles as you trace unfamiliar paths.
2. For sprawling methods, use Listing Markup (printed or annotated PDF/markdown) to trace matching braces and circle cohesive blocks.
3. When code remains opaque, run a time-boxed 15–30 minute Scratch Refactoring on a throwaway branch and record your discoveries.
4. Hard-revert and delete the scratch branch immediately after capturing notes.
5. Remove confirmed unused dead code in a dedicated cleanup commit once verified.

- **Where to use:** Onboarding onto unfamiliar legacy modules, untangling deeply nested procedures, or preparing a plan before touching high-risk production files.
- **When to avoid:** Never keep or merge a Scratch Refactoring branch into production—if tempted, force yourself to revert and redo safely under tests.
- **Verification check:** Confirm `git status` is clean after the scratch spike AND you can explain the module's inputs, side effects, and best test seams in 5 bullet points.

### Engineering Trade-Offs

- **Spend 25 minutes on disposable Scratch Refactoring vs. diving straight into breaking dependencies?** Throwing away 25 minutes of edits feels wasteful at first, but prevents hours of breaking the wrong dependencies or misunderstanding hidden invariants in opaque code.
- **Delete unused code aggressively vs. keeping it 'just in case'?** Only verify dynamic reflection/config/RPC entrypoints before deleting; once verified dead, deletion permanently lowers cognitive load while Git retains 100% recoverability.

### Four Legacy Code Comprehension Techniques Compared

| Technique | Medium | Best Used For | Primary Risk / Watch-Out |
| --- | --- | --- | --- |
| Notes / Sketching | Paper / whiteboard blobs & arrows | Tracking call graphs and subsystem relationships during exploration | Over-polishing into formal UML instead of staying fast |
| Listing Markup | Annotated printout / code markup | Long tangled methods: matching braces, coupling counts, effect tracing | Static view only—verify dynamic dispatch in IDE |
| Scratch Refactoring | Throwaway VCS branch (REVERTED) | Dissolving cryptic nesting/names to uncover true core logic | Temptation to commit untested edits, or anchoring too tightly to scratch shape |
| Delete Unused Code | Version-controlled removal | Eliminating dead branches and noise from active files | Check reflection, DI XML/annotations, or dynamic exports before deleting |

### Anti-Patterns & AI-Era Traps

- Falling in love with a Scratch Refactoring and pushing it straight into a PR without characterization tests.
- LLM Trap: Letting an AI agent 'understand by refactoring' directly on your working branch and leaving speculative rewrites mixed with your actual bug fix.

### Big-Picture Connections

- **pragmatic-programmer** (Tracer Bullets vs. Disposable Prototypes): Scratch Refactoring obeys the exact same rule as Pragmatic Prototypes: build to learn, then throw it away without mercy so experimental code never ships.

---

## Ch. 18: My Test Code Is in the Way

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 227–230
- **Focus:** Test Naming & Ergonomic Location
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#test-code-organization

> **Core idea:** Test organization is an ergonomics problem: clear naming conventions (`*Test`, `Fake*`, `Testing*`) and low-friction file placement keep production and test navigation effortless so teams never stop writing tests.

### Section-by-Section Map

- **18.1 · Class Naming Conventions for Tests, Fakes, and Testing Subclasses:** As unit tests grow inside a legacy project, test classes, fake collaborators, and testing subclasses (created via Subclass and Override Method) can clutter directory listings unless named systematically. Feathers recommends three consistent patterns: `<Class>Test` (so tests sit alphabetically right beside their production class), `Fake<Class>` (grouping all fakes together), and `Testing<Class>` (grouping all testing subclasses together).
  - Production class + `<Class>Test` sort adjacent alphabetically for instant navigation.
  - Prefix test doubles with `Fake*` and testing subclasses with `Testing*` so helper scaffolding groups cleanly.
- **18.2 · Test Location & Deployment Size vs. Navigation Tax:** Colocating test files alongside production source files makes toggling between code and tests effortless. Only separate test files into a parallel directory tree (`src/...` and `test/...` mirroring the exact same package structure, as in Java/Maven) when deployment artifact size genuinely requires excluding test binaries—or colocate source files and strip `*Test`/`Fake*`/`Testing*` in build scripts. Never separate tests purely out of aesthetic discomfort if doing so imposes a daily directory-hopping tax that discourages writing tests.
  - Ergonomics beats aesthetics: navigation tax directly suppresses test-writing frequency.
  - Colocated tests (filtered at build/packaging time) or IDE-unified parallel trees (`src/` + `test/`) eliminate folder-hunting friction.

### Theoretical Foundation

Every tiny friction in switching between a production file and its test file compounds across hundreds of TDD cycles per week. Consistent naming conventions (`*Test`, `Fake*`, `Testing*`) also serve as machine-readable filters for build scripts, bundlers, and code-coverage tools—giving you both zero-friction colocation during development and clean production artifacts at deployment time.

Separating test directories purely for aesthetic tidiness backfires whenever engineers must traverse deep folder hierarchies just to inspect or add a test. Treat test layout as an engineering ergonomics decision governed by navigation speed and concrete deployment constraints, never arbitrary neatness.

### Principles & Heuristics

- **Optimize Test Layout for Developer Navigation Ergonomics:** Colocate unit tests alongside production files (or use exact mirrored package trees with IDE jump shortcuts) and enforce uniform `*Test`/`Fake*`/`Testing*` naming. *(Low navigation friction sustains test discipline; high folder-hopping friction causes teams to silently abandon unit testing.)*

### Worked Practical Examples

#### Alphabetically Ergonomic Accounting Package with Build-Time Stripping

- **Scenario:** Developers complain that adding unit tests, fakes, and testing subclasses makes the `accounting/` directory confusing and bloats the production JAR/bundle.
- **Implementation:** Standardize filenames (`CheckingAccount`, `CheckingAccountTest`, `FakeAccountOwner`, `TestingCheckingAccount`) and configure the build script to exclude `**/*Test.*`, `**/Fake*.*`, and `**/Testing*.*` from production artifacts.

```text
accounting/
  CheckingAccount.ts
  CheckingAccountTest.ts       # Adjacent to production class!
  FakeAccountOwner.ts          # All Fakes grouped together
  FakeTransaction.ts
  SavingsAccount.ts
  SavingsAccountTest.ts
  TestingCheckingAccount.ts    # All Testing subclasses grouped together
  TestingSavingsAccount.ts
# Production build excludes: **/*Test.ts, **/Fake*.ts, **/Testing*.ts
```

- **Outcome:** Zero navigation tax while coding, crystal-clear visual grouping, and zero test bytes shipped to production.

### How to Apply

1. Adopt uniform project-wide suffixes/prefixes for unit tests (`*Test`/`*.test.*`), fakes (`Fake*`), and testing subclasses (`Testing*`).
2. Place tests next to production files or in an exact mirrored `test/` package tree supported by single-shortcut IDE toggling.
3. Ensure your bundler/packaging script automatically strips test/fake/testing files from production builds.
4. Keep fast unit tests separated from slow integration/E2E tests (e.g., `*IntegrationTest`) so the fast suite stays instant.

- **Where to use:** Every growing codebase introducing unit tests, fakes, and testing subclasses into legacy directories.
- **When to avoid:** Do not invent bespoke conventions that fight your ecosystem's established standard (e.g., Maven `src/test/java` or Go `*_test.go`) when standard tooling already handles ergonomics well.
- **Verification check:** Verify production build output contains zero `*Test`/`Fake*`/`Testing*` classes and toggling from any source file to its test takes a single shortcut or adjacent click.

### Engineering Trade-Offs

- **Colocated tests (`foo.ts` + `foo.test.ts`) vs. mirrored `src/` and `test/` trees?** Colocation gives effortless visual proximity and makes missing test coverage glaringly obvious; mirrored trees simplify build packaging in Java/Maven ecosystems and keep test dependencies cleanly scoped—choose whichever minimizes navigation friction in your IDE.
- **Ship test binaries on internal servers vs. stripping them strictly in CI?** Always strip test doubles and `Testing*` subclasses from production artifacts to minimize attack surface, binary size, and accidental runtime invocation.

### Anti-Patterns & AI-Era Traps

- Dumping all tests into a flat unrelated `qa-tests/` folder with names that do not match production modules, guaranteeing developers ignore them.
- LLM Trap: Creating inconsistent test filenames (`test_account.ts`, `AccountSpecs.ts`, `checking.unit.ts`) across the same repo, breaking glob filters and production strip scripts.

### Big-Picture Connections

- **pragmatic-programmer** (Frictionless Automation & Developer Ergonomics): Eliminating directory-navigation tax directly reinforces Pragmatic automation: make the right habit (running and writing unit tests) the path of least resistance.

