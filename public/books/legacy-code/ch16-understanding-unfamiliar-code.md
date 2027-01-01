# WELC Chapter 16: I Don't Understand the Code Well Enough to Change It

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 209–214 (PDF 232–237)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch16-understanding-unfamiliar-code
- **Ledger Coverage:** 5 extracted, 0 merged, 0 skipped (5/5 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Developers often rush blindly into editing unfamiliar legacy code because stopping to read feels suspiciously like 'not working', only to get dizzy and burn days. Four low-tech, high-leverage exploration techniques build rapid, solid comprehension before writing production changes: (1) Notes/Sketching informal blobs and lines on paper to hold mental state; (2) Listing Markup on printed long methods (grouping responsibilities, inside-out block alignment, circling extractions with coupling counts, and marking change effects); (3) Scratch Refactoring on a throwaway checkout you NEVER check in (watching for false mental models and over-attachment); and (4) Deleting Unused Code ruthlessly because version control preserves history.

## §16.1 · Notes/Sketching (Informal, Infectious Memo Diagrams — Figure 16.1) & Listing Markup (4 Paper Techniques Including Inside-Out Block Matching) (pp. 209–212)

> **Plain idea:** Spending time understanding unfamiliar code feels 'suspiciously like not working', so engineers browse until dizzy and hack blindly. Put pen to paper instead: Notes/Sketching captures informal blobs and lines (Figure 16.1) without worrying about UML precision—and spreads infectiously when pairing. For monster methods, print the code and apply Listing Markup in four targeted modes: colored symbols for responsibilities, inside-out brace matching for structure, circled extraction candidates with coupling counts, and progressive effect marks.

**The Psychological Trap of Unfamiliar Code (p. 209):** Stepping into legacy code is scary—even experienced developers encounter demons they can't slay immediately, and you never know whether a task is 10 minutes or a weeklong ordeal. Worse, people skip structured comprehension techniques because **'spending time trying to understand something looks and feels suspiciously like not working'**—so they skim until dizzy and jump in hoping for the best.

**Notes/Sketching (Figure 16.1, pp. 210–211):** When reading gets confusing, write down the name of the last important thing you saw, write the next, and connect relationships with lines. **No UML formality required:** Feathers' Figure 16.1 (drawn on the back of a memo with a partner: `Level A`, `Level B`, `C Child`, `dispatcher`, `local`, `remote`, `offline`) looks cryptic to outsiders afterward—and that is completely fine! **'The precision doesn't have to be on paper. The paper is just a tool to make conversation go easier and help us remember the concepts we're discussing and learning.'** Best of all, sketching is **informal and infectious**: don't mandate it as process—just draw a sketch while pairing with a teammate and watch them engage back and forth.

**Listing Markup — 4 Distinct Printed-Code Modes (pp. 211–212):** Especially effective on very long methods—start by **printing the code**, then mark it up for your exact goal:
1. **Separating Responsibilities:** Use special symbols or multiple colored markers to group lines belonging to each responsibility.
2. **Understanding Method Structure (Inside-Out Block Alignment):** When broken indentation makes blocks unreadable, draw lines connecting block starts/ends (or write starting loop/condition text at block ends). **Easiest algorithm — work inside out:** scan from top past opening braces `{` until you hit the **first closing brace `}`**, mark it, scan backward to mark its matching `{`, then continue to the next `}` and repeat!
3. **Extract Methods:** Circle candidate code chunks to extract and annotate each with its **coupling count** (cross-ref Ch. 22).
4. **Understand the Effects of a Change:** As a paper alternative to Effect Sketches (p. 155), mark lines you'll change -> mark variables/calls directly impacted -> mark variables/methods affected by those -> repeat until propagation stops.

### Principle: Externalize Mental State on Paper via Informal Sketches and Targeted Listing Markup Before Touching Tangled Code
- **Rule:** Never hold a tangled legacy call graph solely in working memory: sketch blobs/lines freely with teammates, and print monster methods for color grouping, inside-out brace matching, coupling counts, or effect marks.
- **Rationale:** Low-tech paper externalization eliminates working-memory overload and triggers infectious team conversations without bureaucracy.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Notes that spending time understanding code feels 'suspiciously like not working' (p. 209).
- Presents Notes/Sketching and Figure 16.1 (back-of-a-memo sketch), stressing precision need not live on paper and sketching is informal and infectious (pp. 210–211).
- Details all 4 Listing Markup activities including the exact inside-out brace-matching algorithm (`first closing brace -> matching opening brace`) and coupling-count annotations (pp. 211–212).

**What we infer:**
- Inside-out brace matching works even when indentation has been corrupted by decades of mixed tabs/spaces and `#ifdef` blocks because nesting depth resolves deterministically from innermost pairs outward.

*The walkthrough below demonstrates Feathers' exact inside-out brace-matching procedure from pp. 211–212.*

### Worked Example (Created): Inside-Out Brace Matching on a Deeply Nested Legacy C Function
- **Scenario:** A 300-line C function has broken indentation and 6 nested `if`/`for`/`switch` levels, making it impossible to see which `else` belongs to which `if`.
- **Implementation:** Print the function, scan downward past every `{` to the VERY FIRST `}`, draw a bracket back up to its matching `{` and label it (e.g., `// end if (valid)`), then continue to the next `}` until the whole skeleton is mapped.

```text
Scan down: { ... { ... {  <-- skip openings until FIRST '}'
                       }  <-- #1 match backward to innermost '{'
               }          <-- #2 match backward to middle '{'
           }              <-- #3 match backward to outer '{' (annotate loop/if header)
```

- **Outcome:** Reveals exact control-flow nesting and candidate extraction boundaries in minutes without touching a line of production code.

### How to Apply
1. Grab scratch paper as soon as code navigation starts feeling confusing; jot class/function names and connect relationships informally.
2. For long methods (>100 lines), print the listing and pick the right markup mode: color-coded responsibilities, inside-out brace matching, extraction circles with coupling counts, or progressive effect marks.
3. Share the sketch organically when pairing with a colleague rather than forcing formal UML docs.
- **Where to use:** Onboarding onto unfamiliar legacy modules, untangling 200+ line methods, or pairing on complex bug investigations.
- **When NOT to use:** Do not waste time turning throwaway comprehension sketches into polished permanent UML diagrams—they are disposable thinking aids.
- **Verification:** You can explain control flow, responsibilities, and change propagation clearly from your marked listing/sketch before making any edit.

### Trade-Offs & Common Mistakes
- **Quick throwaway memo sketch vs. formal UML diagram?** Informal sketches keep cognitive momentum high and invite collaborative back-and-forth; formalize only if confusion persists and neater structure is genuinely needed.
- [Anti-pattern] Scrolling up and down a 500-line method in an editor trying to memorize nesting until dizzy instead of printing and marking it up.
- [Anti-pattern] Refusing to draw anything on paper unless it follows strict UML syntax.

### Links
- [extends] **legacy-code/monster-methods**: Chapter 22 defines the exact coupling-count metric annotated onto circled extractions during Listing Markup (p. 212).

- **Search terms:** Notes Sketching back of a memo Figure 16.1 Level A Level B C Child dispatcher local remote offline informal infectious Listing Markup Separating Responsibilities inside out brace matching coupling count effects

---

## §16.2 · Scratch Refactoring (Throwaway Checkout Learning & Its 2 Risks) and Deleting Unused Code Ruthlessly (pp. 212–213)

> **Plain idea:** One of the fastest ways to understand dense untested legacy code is to refactor it—so check out a fresh copy, forget tests, extract methods and rename variables freely for 30 minutes to uncover the essentials, and then THROW IT ALL AWAY (never check it in!). Watch out for its two risks: introducing a gross mistake that gives you a false mental model, and getting over-attached to your scratch design. Finally, whenever you confirm code is unused, delete it immediately—version control exists so dead code never has to clutter live files.

**Scratch Refactoring — Learn Fast, Then Discard (pp. 212–213):** Refactoring without tests is hazardous for production, yet you can harness refactoring purely for learning: check out from version control, ignore tests completely, extract methods, move variables, and reshape the code however you wish to understand it—**just DON'T check it in; throw the whole checkout away!** Feathers notes how skeptical partners think it sounds wasteful until 30 minutes of scratch refactoring reveals an incredible amount about the code and delivers a major psychological payoff: you feel confident that nothing scary is hiding behind every corner—**or, if something scary IS hiding there, you get advance notice before running into it during the real work (p. 213)**.

**Two Explicit Risks of Scratch Refactoring (pp. 212–213):**
1. **False mental model:** Making a gross mistake during untested scratch refactoring can trick you into believing the system does something it actually doesn't—causing anxiety and surprise when you later refactor for real under tests.
2. **Over-attachment to the scratch structure:** Falling in love with how the code turned out in your throwaway pass can blind you to better structures or new insights that emerge when you later do the real test-backed refactoring.

**Delete Unused Code (p. 213):** If confusing code is verifiably unused, **delete it immediately**—it contributes nothing except noise and cognitive drag. When teammates hesitate ('someone spent time writing it; maybe we'll need it someday'), Feathers gives the definitive answer: **'Well, that is what version-control systems are for. That code will be in earlier versions. You can always look for it if you ever decide that you need it.'**

### Principle: Refactor Aggressively on Throwaway Checkouts to Learn (Never Commit), and Delete Dead Code Because VCS Keeps History
- **Rule:** Use timeboxed Scratch Refactoring on an uncommitted branch/checkout to map dense code, discard every line before starting real test-covered work, and delete confirmed unused code instead of commenting it out.
- **Rationale:** Active manipulation builds deep mental models far faster than passive reading, while reverting strictly preserves production safety and deleting dead code permanently shrinks cognitive load.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Defines Scratch Refactoring (check out, forget tests, refactor freely for ~30 min to learn, throw it away—never check in) (p. 212).
- Lists both explicit risks: gross mistake creating a false view of the system, and over-attachment blinding you to better insights during real refactoring (pp. 212–213).
- Advises deleting confirmed unused code immediately and cites version-control history as the answer to sunk-cost hesitation (p. 213).
- Highlights Scratch Refactoring's psychological payoff: feeling confident nothing scary hides around the corner—or, if there is, getting advance notice before hitting it during real work (p. 213).

**What we infer:**
- Deleting unused code BEFORE writing characterization tests avoids wasting hours writing tests for dead branches that production never executes.

*The workflow below pairs Feathers' pp. 212–213 Scratch Refactoring safety discipline with Git's `git checkout -- .` reset.*

### Worked Example (Created): 30-Minute Scratch Refactoring Spike + Clean Reset Before Real Test-Covered Work
- **Scenario:** A 600-line untested `OrderPricingEngine.calculate()` has cryptic variable names (`x1`, `tmp`, `flg`) and dead legacy flags from 2018.
- **Implementation:** 1. Spend 30 minutes renaming variables, extracting helper methods, and tracing data flow with zero tests.
2. Jot down the 3 true responsibilities, 2 dead flags, and best seam locations on paper.
3. Run `git reset --hard` to throw away 100% of the scratch edits.
4. Delete confirmed unused code in a clean commit, write characterization tests, and refactor safely with fresh eyes.

```text
Step 1: Timebox 30m untethered refactoring (extract/rename to learn essentials)
Step 2: Record discoveries (real seams, dead branches, edge cases) on paper
Step 3: git checkout -- .   # MANDATORY: throw away 100% of untested scratch code!
Step 4: Delete verified dead code (VCS keeps history) -> Write tests -> Refactor for real
```

- **Outcome:** Cuts comprehension time from days to 30 minutes with zero risk of shipping untested refactors.

### How to Apply
1. Start from a clean VCS working tree and timebox 20–40 minutes of fearless Scratch Refactoring purely to uncover structure and seams.
2. Discard 100% of the scratch edits via VCS revert—never succumb to 'it looks clean, let me just keep it'.
3. Re-verify key assumptions via characterization tests (guarding against Risk #1) and stay open to cleaner designs than your scratch pass (guarding against Risk #2).
4. Delete confirmed unused functions/classes/branches cleanly instead of leaving commented-out zombies.
- **Where to use:** Dense, poorly named legacy classes/methods where passive reading fails to clarify responsibilities or seams.
- **When NOT to use:** Never commit scratch-refactored code without reverting and re-executing under tests, and never delete code without confirming it isn't invoked dynamically (reflection, config, IPC).
- **Verification:** Zero scratch edits entered version control, dead code removal compiles/passes cleanly, and real refactoring starts under tests.

### Trade-Offs & Common Mistakes
- **Throw away scratch refactoring vs. try to test & salvage it?** Salvaging untested edits risks shipping silent behavioral drift (Risk #1) and anchors you to an inferior first-pass layout (Risk #2); discarding takes seconds and lets you redo the real refactoring faster and cleaner.
- [Anti-pattern] Checking in a Scratch Refactoring because 'it looks so clean and compiles fine!'
- [Anti-pattern] Leaving hundreds of lines of commented-out or unreferenced code 'just in case we need it later' instead of trusting version control.

### Links
- [complements] **legacy-code/big-class-responsibilities**: Chapter 20 elevates Scratch Refactoring into Heuristic #6 ('When All Else Fails, Do Some Scratch Refactoring', p. 264) and echoes the warning against over-attachment in 'After Extract Class' (p. 268).

- **Search terms:** Scratch Refactoring throw away never check in false view of system over-attached Delete Unused Code version-control systems dead code

---

## All 1 Inspected Figures (Original Redraws)

### Figure 16.1 (p. 210, PDF 233) — Informal Back-of-a-Memo Code Exploration Sketch
- **What it shows:** Recreation of Feathers' informal back-of-a-memo drawing with a teammate: `Level A` and `Level B` lines pointing into oval `dispatcher`, branching down to `local` and `remote`; `Level B` also routing down to `offline`; and a vertical double-headed arrow labeled `C Child` / `C Child` on the left.
- **How to read:** Don't look for formal UML semantics—the whole point of Figure 16.1 is that cryptic blobs and arrows are completely valid when they serve live shared comprehension during code browsing.
- **Key insight:** Precision lives in the programmers' conversation and shared mental model, not in diagram syntax.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-16-1.svg

```text
Level A ---------------> (dispatcher) --+--> (local)
Level B --------+------>                +--> (remote)
  ^  C Child    |
  |  C Child    +---> (offline)
  v
```
