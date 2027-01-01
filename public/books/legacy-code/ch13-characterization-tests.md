# WELC Chapter 13: I Need to Make a Change, but I Don't Know What Tests to Write

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 185–196 (PDF 208–219)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch13-characterization-tests
- **Verification:** 10/10 (2027-01-01) · Ledger 4/4 extracted

> **Plain-language summary:** Automated tests in legacy code are not built primarily to hunt every historic bug—they preserve actual current behavior so new edits don't introduce regressions. Because what a legacy system actually does matters more than outdated specs, Characterization Tests use a white-box, curiosity-driven 5-step discovery loop (fail deliberately -> record actual output -> repeat) to turn living behavior into executable documentation without 'moral authority'. Combine class-level characterization heuristics (sensing variables, failure modes, extreme inputs, invariants) with Targeted Testing that explicitly exercises moved branches and subtle type conversions (catching silent double-to-long truncation traps).

## §13.1 · Characterization Tests (5-Step `PageGenerator` Loop, No Moral Authority, White-Box Curiosity), The Method Use Rule, 4 Class Heuristics & When You Find Bugs (pp. 185–190)

> **Plain idea:** Manual bug-finding is never repeated reliably and erodes confidence; automated tests succeed by preventing NEW bugs ('tests that specify become tests that preserve'). Rather than digging up stale requirements docs, write Characterization Tests that document what the code ACTUALLY does via Feathers' 5-step failing-assertion loop (`PageGenerator` -> `"fred"` -> `""` -> `"<node><carry>1.1 vectrai</carry></node>"`). They have no 'moral authority'—they stop you from repeatedly 'playing computer' in your head. Follow The Method Use Rule, apply 4 white-box class heuristics, order tests like readable documentation, and handle discovered bugs based on whether the system is already deployed.

**Why Preserving Behavior Beats Bug Hunting (pp. 185–186):** Manual testing finds bugs quickly once, yet teams almost never repeat manual tests on every change and fall behind with eroding confidence. Winning in legacy code means focusing on **not putting bugs into code in the first place**: automated tests specify a goal or preserve existing behavior (**'in the natural flow of development, tests that specify become tests that preserve'**—catching bugs on *later* runs when behavior unexpectedly shifts). Trying to find and fix every pre-existing legacy bug means you will never finish.

**Characterization Tests & The 5-Step Algorithm (`PageGenerator`, pp. 186–188):** Digging up old requirements memos pulls you back into bug-finding; in almost every legacy system, **what the system ACTUALLY does is more important than what it is supposed to do**. A **characterization test** documents actual current behavior via a 5-step loop:
1. Use a piece of code in a test harness.
2. Write an assertion that you know will fail (e.g., `assertEquals("fred", generator.generate())`).
3. Let the failure tell you what the behavior is (`expected:<fred> but was:<>`, then after `generator.assoc(RowMappings.getRow(Page.BASE_ROW))` -> `"<node><carry>1.1 vectrai</carry></node>"`).
4. Change the test so it expects the behavior the code actually produces.
5. Repeat.
Crucially, characterization tests **'don't have any moral authority'**—they are NOT a gold standard of correctness, they are an executable record preventing tedious, repeated mental execution ('playing computer') and catching unintended deviations later. If an output looks unexpected, keep the test, **mark it as suspicious**, and investigate the impact of fixing it (p. 188).

**White-Box Curiosity, Stopping Criterion & The Method Use Rule (pp. 188–189):** Because possible inputs are infinite, characterization testing is **NOT black-box**: you ARE allowed to read the code! Enter a **state of curiosity** and write tests until you understand it, then look at your planned change and add tests until you feel confident they would sense any breakage you could cause (if you can't reach confidence, shrink or rethink the change). **Sidebar — The Method Use Rule (p. 189):** *'Before you use a method in a legacy system, check to see if there are tests for it. If there aren't, write them.'* This turns tests into a living communication medium and steadily lifts code quality.

**Characterizing Classes (4 Heuristics + Test Ordering) & When You Find Bugs Sidebar (pp. 189–190):** Start with the simplest high-level behavior and apply **4 heuristics (p. 189)**: (1) inspect **tangled logic**—use a **sensing variable (301)** to prove specific paths execute; (2) for each discovered responsibility, list **things that can go wrong** and trigger them; (3) test **extreme input values**; (4) identify and test **invariants** (conditions always true during the object's lifetime; refactoring often reveals them). Order xUnit test methods deliberately **for the next human reader**: easy cases illustrating primary intent first, idiosyncrasies afterward. **Sidebar — When You Find Bugs (p. 190):** *'All legacy code has bugs, usually in direct proportion to how little it is understood.'* If the system has **never been deployed**, fix it immediately. If **already deployed**, investigate whether users/callers depend on that buggy behavior before changing it (avoiding ripple effects). Feathers biases toward fixing clear bugs promptly, while marking suspected bugs as suspicious in test code and escalating quickly.

### Principle: Pin Down Actual Behavior with White-Box Characterization Tests Before Changing Legacy Code
- **Rule:** Use the 5-step failing-assertion discovery loop guided by code reading (tangled branches, failure modes, extremes, invariants), mark suspicious outputs without skipping coverage, and check deployment impact before fixing discovered bugs.
- **Rationale:** Executable documentation of actual behavior eliminates error-prone mental simulation and protects every downstream caller that may rely on historic quirks.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Explains why automated tests preserve behavior rather than primarily hunt bugs ('tests that specify become tests that preserve') (pp. 185–186).
- Defines characterization tests ('no moral authority'), gives the exact 5-step algorithm, and walks through `PageGenerator` (`"fred"` -> `""` -> `"<node><carry>1.1 vectrai</carry></node>"`) (pp. 186–188).
- Clarifies characterization tests are white-box (curiosity + planned-change check) and presents 'The Method Use Rule' sidebar (pp. 188–189).
- Lists the 4 class-characterization heuristics, advises ordering xUnit tests as readable documentation, and presents the 'When You Find Bugs' sidebar (deployed vs. undeployed distinction) (pp. 189–190).

**What we infer:**
- Using an obviously impossible probe string like `"fred"` guarantees the first failure prints the exact actual value cleanly in JUnit's diff output.

*The code reproduces Feathers' exact `PageGenerator` characterization sequence from pp. 186–187.*

### Worked Example (Created): 5-Step Characterization Discovery on `PageGenerator` (pp. 186–187)
- **Scenario:** You need to understand and pin down what `PageGenerator.generate()` returns on fresh creation and after associating `Page.BASE_ROW` without reading stale specs.
- **Implementation:** Assert deliberate dummy value `"fred"`, read JUnit's `ComparisonFailure` (`expected:<fred> but was:<>`), update assertion to `""`; repeat with `generator.assoc(RowMappings.getRow(Page.BASE_ROW))` -> update to `"<node><carry>1.1 vectrai</carry></node>"`.

```text
// Step 2 (deliberate fail): assertEquals("fred", generator.generate());
// Step 3 (JUnit failure):   ComparisonFailure: expected:<fred> but was:<>
// Step 4 (record reality):
void testEmptyGenerator() {
    PageGenerator generator = new PageGenerator();
    assertEquals("", generator.generate());
}
void testBaseRowGenerator() {
    PageGenerator generator = new PageGenerator();
    generator.assoc(RowMappings.getRow(Page.BASE_ROW));
    assertEquals("<node><carry>1.1 vectrai</carry></node>", generator.generate());
}
```

- **Outcome:** Locks down actual behavior in seconds and produces clear, ordered documentation for future engineers.

### How to Apply
1. Instantiate the target class and write a deliberately failing assertion (`"fred"`) to observe actual output.
2. Replace the dummy expectation with the observed value; mark any suspicious output with a comment and escalate if deployed.
3. Read the code (white-box) and expand tests across tangled branches (with sensing variables), failure modes, extreme inputs, and class invariants.
4. Order test methods from simple core intent to edge-case idiosyncrasies, and follow The Method Use Rule before calling untested legacy methods.
- **Where to use:** Any untested legacy class or method prior to refactoring or feature changes, especially when specs are missing or unreliable.
- **When NOT to use:** Do not treat characterization tests as proof that legacy behavior is bug-free, and do not silently 'fix' quirky deployed behavior without checking downstream dependents.
- **Verification:** Tests pass against current code, cover all 4 class heuristics (branches, failures, extremes, invariants), and clearly flag any suspicious behavior.

### Trade-Offs & Common Mistakes
- **Fix a weird behavior immediately vs. characterize & escalate first?** If never deployed, fix immediately; if already deployed, characterizing first protects users or downstream integrations that may rely on the 'bug' until stakeholders confirm fixing it is safe.
- [Anti-pattern] Writing characterization tests strictly from outdated specification documents instead of actual observed behavior.
- [Anti-pattern] Treating characterization tests as black-box testing and guessing inputs blindly instead of reading the source code.
- [Anti-pattern] Trying to find and fix every historic bug in a legacy module before delivering your requested change.

### Links
- [extends] **legacy-code/working-with-feedback**: Operationalizes Step 4 of Chapter 2's Legacy Code Change Algorithm ('Write tests') when nobody knows what the untested code is supposed to do.

- **Search terms:** Characterization Tests actual behavior no moral authority 5-step algorithm PageGenerator fred white-box curiosity Method Use Rule Characterizing Classes sensing variable invariants extreme values When You Find Bugs deployed vs undeployed suspicious

---

## §13.2 · Targeted Testing (`FuelShare`, Silent `double`-to-`long` Truncation Trap, 4 Conversion Strategies), Refactoring Tool Quirks (`add(y)`) & The 3-Step Final Heuristic (pp. 190–195)

> **Plain idea:** General understanding tests aren't enough when you extract or move code: Targeted Testing inspects the exact lines changing (`FuelShare.addReading` -> `ZonedHawthorneLease.computeValue`) to confirm both **existence** and **correct connection** of the moved branch. Watch out for deceptive 'sunny day' inputs that let type bugs slip through—passing `gallons = 1` with `corpBase = 12.0` still passes `assertEquals(12, share.getCost())` even if you accidentally narrow `double` to `long`! Use 4 conversion-verification strategies, watch out for automated tool quirks (extracting `x + y` as `add(y)` instead of `add(x, y)`), and close every session with Feathers' 3-step heuristic.

**Targeting the Exact Branch Changing (`FuelShare` -> `ZonedHawthorneLease`, pp. 190–192):** In Java `FuelShare.addReading(int gallons, Date readingDate)`, extracting the top-level `if (lease.isMonthly())` block into `ZonedHawthorneLease.computeValue(int gallons, long totalPrice)` leaves `if (gallons < Lease.CORP_MIN) cost += corpBase;` untouched, **but modifies the `else` branch** (`1.2 * priceForGallons(gallons)` -> `1.2 * totalPrice`). Therefore we explicitly write `testValueForGallonsMoreThanCorpMin()` with `FuelShare.CORP_MIN + 1` to force execution through that `else` leg. **Branch-verification rule (p. 192):** Always ask *'Is there any other way this test could pass aside from executing that branch?'*—if uncertain, confirm with a **sensing variable (301)** or a **debugger**.

**The Silent `double`-to-`long` Truncation Trap (pp. 192–194):** Suppose `FuelShare.cost` is actually a `double` (`0.0`) with `Lease.CORP_MIN = 10` and `corpBase = 12.0`. If you write `testValue()` passing `gallons = 1` and `assertEquals(12, share.getCost())`, AND accidentally declare the extracted `computeValue` returning `long` instead of `double`, **the test STILL PASSES** because `12.0` truncates cleanly to `12`! The conversion executes without being truly exercised. When refactoring, we check two things (**p. 194 callout**): **(1) does the behavior still exist after refactoring, and (2) is it connected correctly?** Even 'sunny day' tests catch wiring breaks, **yet the most valuable characterization tests exercise a specific path AND exercise each conversion along the path** (p. 194).

**4 Strategies to Exercise Conversions & Refactoring Tool Quirks Sidebar (pp. 194–195):** How to catch silent conversion bugs: (1) **manually calculate** expected values and audit each conversion for truncation; (2) step through assignments in a **debugger** to observe triggered conversions; (3) use **sensing variables (301)** to verify path + conversion coverage; (4) **characterize smaller chunks** via automated `Extract Method` when available. **Sidebar — Refactoring Tool Quirks (p. 195):** Even good refactoring tools sometimes force manual edits—e.g., in `class A { int x = 1; public void b() { int y = 0; int c = x + y; } }`, extracting `x + y` into `add` causes at least one tool on the market to generate **`add(y)` instead of `add(x, y)`** because instance variable `x` is already in scope!

**A Heuristic for Writing Characterization Tests (3 Exact Steps, p. 195):**
1. Write tests for the area where you will make your changes—write as many cases as you feel you need to understand the behavior of the code.
2. Look at the specific things you are going to change and attempt to write tests targeting those.
3. If you are attempting to extract or move functionality, write tests verifying the **existence and connection** of those behaviors case by case: confirm the moved code executes, is wired properly, and **exercises conversions**.

### Principle: Exercise Both the Exact Moved Branch AND Every Numeric/Type Conversion Along It
- **Rule:** After general area characterization, craft targeted inputs that force execution through every modified branch AND produce fractional/non-trivial values that expose silent narrowing conversions (such as double-to-long/int truncation).
- **Rationale:** Whole-number inputs like `12.0` let accidental narrowing types (`long`/`int`) pass tests silently, defeating the safety net right when extracting or moving methods.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks through Java `FuelShare.addReading` -> `ZonedHawthorneLease.computeValue`, targeting `CORP_MIN + 1` to hit the modified `else` branch and warning to check via sensing variable/debugger if a test could pass another way (pp. 190–192).
- Demonstrates the `double` `12.0` -> `long` silent truncation bug when `gallons = 1`, highlights existence + connection checks ('sunny day' tests), and gives the 4 strategies to exercise conversions (pp. 192–194).
- Presents the 'Refactoring Tool Quirks' sidebar (`class A`, `x + y` extracted as `add(y)` instead of `add(x, y)`) and the final 3-step 'Heuristic for Writing Characterization Tests' (p. 195).

**What we infer:**
- Choosing non-integer test fixtures (like `priceForGallons` yielding `12.35` or `1.2 * 13 = 15.6`) immediately turns any accidental `double`-to-`long` truncation into a red assertion failure.

*The example below contrasts Feathers' exact `FuelShare` deceptive `gallons = 1` test (p. 193) against a conversion-exercising input.*

### Worked Example (Created): Catching the `FuelShare` `double`-to-`long` Silent Truncation Trap (pp. 192–194)
- **Scenario:** Extracting `computeValue` from `FuelShare.addReading` (where `cost` is `double`) into `ZonedHawthorneLease` accidentally declares return type `long` instead of `double`.
- **Implementation:** A test with `gallons = 1` (`< CORP_MIN = 10`, `corpBase = 12.0`) passes even with the bug because `(long) 12.0 == 12`. Targeting the `else` branch with `CORP_MIN + 1` where `1.2 * priceForGallons(...)` has a non-zero fractional part catches the `long` truncation immediately.

```text
// DECEPTIVE (misses double->long bug because 12.0 truncates cleanly to 12):
share.addReading(1, new Date());
assertEquals(12, share.getCost());

// TARGETED (hits modified else branch + exercises fractional double conversion!):
share.addReading(FuelShare.CORP_MIN + 1, new Date()); // e.g., 1.2 * 13 = 15.6
assertEquals(15.6, share.getCost(), 0.001); // FAILS if computeValue returns long (15)!
```

- **Outcome:** Proves both that the moved `else` branch executes and is connected properly, AND that fractional precision survives without silent truncation.

### How to Apply
1. Step 1: Characterize the general area until you understand its normal behavior and quirks.
2. Step 2: Write targeted tests directly forcing execution through every specific branch you plan to modify (confirm via sensing variable or debugger).
3. Step 3: Before extracting or moving code, inspect every numeric/type conversion along the path and pick non-trivial inputs (fractional values, negative/boundary values) that fail if a conversion narrows silently.
4. Verify refactoring-tool outputs (watch for instance-variable capture quirks like `add(y)` vs. `add(x, y)`).
- **Where to use:** Manual or semi-automated `Extract Method` / `Move Method` refactorings involving conditionals, financial math, or numeric type conversions.
- **When NOT to use:** Do not assume passing round-number 'sunny day' tests prove type conversions stayed intact.
- **Verification:** Every moved branch is proven executed (not bypassed) and every type conversion along it is exercised with non-truncating-blind inputs.

### Trade-Offs & Common Mistakes
- **Broad area characterization vs. deep conversion-exercising targeted tests?** Use BOTH in sequence (Feathers' 3-step heuristic): broad characterization builds understanding fast, while targeted conversion tests close the exact cracks where silent extraction bugs slip through.
- [Anti-pattern] Testing numeric extractions solely with integers like `0`, `1`, or `12.0` that hide `double`-to-`int`/`long` truncation.
- [Anti-pattern] Assuming a green test executed your target branch without checking via sensing variable or debugger whether another branch satisfied the assertion.

### Links
- [complements] **legacy-code/tools**: Complements Chapter 5's warning on unsafe automated refactoring (`Inline Temp` bug) with Chapter 13's `Refactoring Tool Quirks` (`add(y)` vs. `add(x, y)`).

- **Search terms:** Targeted Testing FuelShare ZonedHawthorneLease addReading computeValue CORP_MIN double to long truncation trap sunny day tests existence and connection 4 strategies sensing variable debugger Refactoring Tool Quirks add(y) add(x,y) 3-step heuristic

---

## All 0 Inspected Figures (Original Redraws)

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] ApprovalTests.Java 32.2.0 (Nov 2026): Golden-Master Output Locking, Scrubbers for Nondeterminism & CombinationApprovals Across Legacy Matrices (2026-11-23)
- **Primary source:** https://github.com/approvals/ApprovalTests.Java/releases/tag/32.2.0 (Llewellyn Falco & ApprovalTests Contributors · ApprovalTests.Java Official GitHub Release 32.2.0)
- **What changed:** Through release 32.2.0 (Nov 2026) and sibling ports in C++, C#, Python, and TypeScript, ApprovalTests turned Feathers' manual 'write a bogus assertion -> read failure -> paste actual output' characterization loop into a one-line workflow (`Approvals.verify(...)` and `CombinationApprovals.verifyAllCombinations(...)`) with built-in diff reporters and regex/date/GUID scrubbers that tame nondeterministic timestamps and IDs.
- **Relation to Ch. 5:** Confirms and updates Chapter 13: validates Feathers' characterization-test workflow for locking down actual legacy behavior before refactoring, while solving two major 2004 pain points—tedious manual assertion transcription and brittle timestamps/UUIDs via scrubbers and combinatorial Cartesian sweeps.
- **Engineering takeaway:** Use ApprovalTests with CombinationApprovals and scrubbers to lock down complex multi-branch legacy functions (like pricing or invoice engines) in minutes before refactoring, then replace broad approval snapshots with targeted unit tests as responsibilities separate.
