# Reference Chapters for `comments-first-design-review`

## Ch. 12: Why Write Comments? The Four Excuses

- **Book:** A Philosophy of Software Design (APOSD)
- **Part:** III · Comments, Naming & Obvious Code
- **Pages:** pp. 109–115
- **Focus:** The Four Excuses Debunked
- **URL:** https://software-engineering-brain.vercel.app/books/philosophy-design#why-write-comments

> **Core idea:** Good code is NOT self-documenting—comments are essential to express abstractions, capture informal interface contracts, reduce cognitive load and unknown unknowns, and directly improve design quality.

### Section-by-Section Map

- **12.1 · Excuse 1: 'Good Code Is Self-Documenting' (A Delicious Myth):** Good names reduce comment clutter, yet vital information simply cannot be represented in code syntax—informal interface contracts (e.g., whether `substring(start, end)` includes `end` or what happens if `start > end`), design rationale, and preconditions. Forcing callers to read method bodies destroys abstraction completely and pressures authors into fragmenting code into shallow tiny methods.
  - Without comments, a method's only abstraction is its signature—far too incomplete to hide implementation complexity.
  - Human language is less formal than code but far more expressive for conveying simple, intuitive abstractions.
- **12.2 · Excuses 2, 3 & 4: Time, Staleness & Worthless Comments:** Ousterhout dismantles the remaining excuses: (2) typing code takes <=10% of dev time, so typing comments adds at most ~10% and pays for itself immediately as a design tool; (3) comments stay accurate cheaply when placed near code, never duplicated, and checked in diffs/code reviews; (4) most existing comments ARE bad—the one excuse with real merit—which is solved by learning how to write great comments (Ch. 13–16).
  - Comments capture what was in the designer's mind that code cannot express—even for your own future self weeks later.
  - Good comments directly combat two complexity symptoms: cognitive load and unknown unknowns.
- **12.6 · A Different Opinion: Clean Code ('Comments Are Failures'):** Ousterhout directly challenges Robert C. Martin's claim in Clean Code that 'comments are always failures.' Replacing comments with extracted tiny methods carrying giant names like `isLeastRelevantMultipleOfNextLargerPrimeFactor` creates cryptic names, forces callers to retype documentation at every call site, and breeds a hostile culture where developers avoid comments for fear of looking unskilled.
  - Code and comments excel at different jobs: code defines exact execution; comments define abstractions, intent, and rationale.
  - Well-written comments are a hallmark of great design—never a sign of failure.

### Theoretical Foundation

Ousterhout elevates comments from optional housekeeping to a load-bearing pillar of modular abstraction. Recall Chapter 4: an abstraction lets callers use a module WITHOUT reading its implementation. Because programming language signatures capture only names and types—omitting inclusivity bounds, concurrency guarantees, ownership rules, side effects, and preconditions—a codebase without interface comments literally has NO working abstractions.

Each of the four excuses hides a false premise. 'Self-documenting code' forces readers into method bodies or explodes code into shallow methods with verbose names; 'no time' ignores that typing comments costs <10% of dev time while saving massive reading time; 'stale comments' is a maintenance-discipline issue solvable by proximity and non-duplication; and 'worthless comments' merely reflects that engineers are rarely taught how to write non-obvious comments.

By explicitly opposing Clean Code's 'comments are failures' doctrine, APOSD restores psychological safety around documentation: writing clear interface and design-rationale comments directly reduces obscurity, cognitive load, and unknown unknowns.

### Principles & Heuristics

- **Comments Are Fundamental to Abstraction:** Document the informal interface contract and design rationale of every module so callers never need to read its implementation body. *(Type signatures alone omit crucial semantics; without comments, abstraction collapses.)*

### Worked Practical Examples

#### Why a Clean Signature Still Fails Without an Interface Comment

- **Scenario:** A developer relies on 'self-documenting code' and ships `extractRange(start, end)` with no comments.
- **Implementation:** Add a concise interface comment specifying half-open inclusivity, out-of-bounds clamping, and return semantics so callers never open the function body.

```text
// WITHOUT COMMENT ('self-documenting' myth):
// Is `end` inclusive or exclusive? Does start > end throw or return ""? Are indices 0-based?
function extractRange(text: string, start: number, end: number): string { ... }

// WITH ABSTRACTION COMMENT (caller never needs to read implementation):
/**
 * Returns all characters in `text` at 0-based indices i where `start <= i < end`.
 * Out-of-bounds indices are clamped to [0, text.length]; returns "" if start >= end.
 */
function extractRange(text: string, start: number, end: number): string { ... }
```

- **Outcome:** Three critical unknown unknowns vanish in 3 lines of prose, preserving complete abstraction.

### How to Apply

1. Reject 'self-documenting code' as an excuse to skip interface comments on public classes, methods, and key fields.
2. Treat every question a caller would have to read the method body to answer (bounds, nulls, units, side effects, thread-safety) as mandatory interface comment content.
3. Budget ~5–10% of task time for comments as part of normal strategic design work.
4. In code reviews, praise high-signal interface and rationale comments and never criticize a developer for needing a comment to explain an abstraction.

- **Where to use:** Every non-trivial module, library API, data structure, and non-obvious design constraint in production codebases.
- **When to avoid:** Do not add comments simply to satisfy a comment-coverage linter by restating obvious code line by line.
- **Verification check:** A caller can invoke every public method in a new module correctly using ONLY its signature and doc comment—zero reads of the method body required.

### Engineering Trade-Offs

- **Expressing intent via interface comment vs. giant extracted method name?** Short, clear method names paired with concise prose comments express preconditions, bounds, and rationale far more clearly than 8-word method names that still omit edge semantics.
- **Up-front time writing comments vs. downstream reading & bug cost?** Code is read orders of magnitude more often than written; spending ~5–10% extra writing clear comments saves multiples of that across teammates and your own future self.

### Anti-Patterns & AI-Era Traps

- Telling teammates 'good code doesn't need comments' while forcing everyone to read implementations to learn preconditions and edge behavior.
- Replacing every explanatory comment with a single-use helper named `computeNormalizedNonEmptyRetryDelayIfEligible`.
- AI-coding trap: stripping all docstrings/comments during AI refactors because of 'clean code' prompts, erasing hard-won invariants and rationale.

### Big-Picture Connections

- **ai-engineering** (Context engineering & LLM code comprehension): High-signal interface comments and invariants are pure gold for AI coding agents too—they let an LLM use a module accurately from its header without burning context window on implementation files.
- **pragmatic-programmer** (Design by Contract & documenting WHY, not WHAT): Both books agree comments must capture preconditions, postconditions, invariants, and rationale that code syntax cannot encode.

---

## Ch. 13: Comments Should Describe Things that Aren't Obvious from the Code

- **Book:** A Philosophy of Software Design (APOSD)
- **Part:** III · Comments, Naming & Obvious Code
- **Pages:** pp. 116–135
- **Focus:** Precision, Intuition & Abstractions
- **URL:** https://software-engineering-brain.vercel.app/books/philosophy-design#comments-describe-non-obvious

> **Core idea:** Never repeat code at the same level of detail; great comments operate at a DIFFERENT level—either lower-level for precision (units, bounds, ownership, invariants) or higher-level for intuition and clean interface abstractions separated strictly from implementation details.

### Section-by-Section Map

- **13.1 · Pick Conventions & Don't Repeat the Code:** Adopt standard tooling conventions (Javadoc, Doxygen, godoc) across four comment categories: Interface, Data Structure Member, Implementation, and Cross-Module. Never write comments at the same level of detail as the code or merely rearrange the entity's identifier words (Red Flag: Comment Repeats Code). Instead, use DIFFERENT words that add genuinely new information (e.g., for `textHorizontalPadding = 4`, explain 'blank space on BOTH left and right sides, in pixels').
  - Test: Could someone who has never seen the code write this comment just by reading the adjacent line/signature? If yes, it is worthless.
  - Use different words from the identifier name to add real meaning (units, scope, both sides).
- **13.3 · Lower-Level Comments (Precision) vs. Higher-Level Comments (Intuition):** Lower-level comments add precision—especially on variables, parameters, and return values—specifying units, inclusive/exclusive bounds, null meanings, resource ownership, and invariants ('think nouns, not verbs': describe what a variable represents, not where it gets toggled). Higher-level comments enhance intuition inside methods and interfaces by summarizing conceptual intent and 'how we get here' without mirroring individual `if` checks.
  - For variables: document units, inclusivity, null semantics, ownership, and invariants using nouns, not verbs.
  - For code blocks: ask 'What is the simplest conceptual sentence that explains this whole block and why we got here?'
- **13.5 · Interface Documentation vs. Implementation Comments (IndexLookup & Buffer::copy):** Strictly separate interface comments (what callers need to know: overall abstraction, limitations like single-threading, precise args/returns, side effects, exceptions, preconditions—exemplified by `Buffer::copy`) from implementation comments (internal what/why for major blocks, complex loops, and bug-fix references). Leaking internal RPC names or rule-based mechanisms into `IndexLookup` class/method docstrings triggers the Red Flag: Implementation Documentation Contaminates Interface.
  - Red Flag — Implementation Documentation Contaminates Interface: strip internal RPC names, private constants, and algorithms out of public docstrings.
  - Implementation comments explain WHAT a block does and WHY (e.g., 'Fixes RAM-436'), never line-by-line HOW.
- **13.7 · Cross-Module Design Decisions (`Status` Enum & `designNotes`):** Cross-module couplings (like adding a RAMCloud `Status` enum requiring edits in 7 C++/Java files, or neutralizing distributed 'zombie servers' across multiple subsystems) are prime sources of bugs. When a natural central anchor exists (the bottom of the `Status` enum), put the full checklist right there; when no single anchor exists, document the mechanism once in a central `designNotes` file and leave short `// See "Zombies" in designNotes.` pointers at each participating site.
  - Place cross-module checklists right where developers inevitably edit (e.g., end of an enum).
  - Use a single canonical `designNotes` file with short in-code cross-references instead of duplicating cross-module essays.

### Theoretical Foundation

The unifying secret to high-signal comments is abstraction distance: comments fail whenever they sit at the EXACT same level of detail as the code next to them (`// Get pointer copy` beside `ptr_copy = get_copy(obj)`). Useful comments step either DOWN in detail (precision on declarations: units, inclusivity, null semantics, resource ownership, invariants) or UP in detail (intuition on blocks and abstractions on interfaces: what a loop accomplishes conceptually and why we entered this branch).

Equally critical is keeping the interface/implementation wall intact in prose. In Ousterhout's `IndexLookup` case study, the original class comment leaked private RPC names and private tuning constants, and `isReady()` leaked internal `DCFT` rule-engine internals while omitting the vital caller fact that `isReady()` actually drives progress and guarantees the next `getNext()` won't block. Filtering comments through 'what must a caller know vs. what belongs inside?' reinforces deep modular boundaries.

Finally, 'obvious' is ALWAYS defined by a first-time reader, never the author. When a reviewer says something is non-obvious, never argue—either simplify the code or add the missing precision/intuition comment.

### Principles & Heuristics

- **Comment at a Different Level of Detail (Precision or Intuition):** Never repeat adjacent code in prose; add lower-level precision for declarations (units, bounds, invariants) and higher-level intuition for abstractions and code blocks. *(Same-level comments add zero information and clutter code; different-level comments fill genuine knowledge gaps.)*
- **Keep Implementation Details Out of Interface Comments:** Document strictly what callers need to use a class or method (abstraction, contracts, side effects, exceptions, preconditions) and move internal mechanics inside method bodies. *(Contaminating interface docs exposes internal complexity, couples callers to implementation choices, and turns comments stale faster.)*

### Worked Practical Examples

#### Fixing Vague Variable Docs, Code-Repeating Comments & Leaky Interface Docs

- **Scenario:** A codebase has vague field comments (`// Current offset`), verbose code-repeating block comments, and a public class docstring mentioning internal Redis pipelines and private retry constants.
- **Implementation:** Rewrite field comments with precise nouns/invariants, replace line-by-line block comments with one high-level intent sentence, and strip implementation internals from interface docs.

```text
// 1. LOWER-LEVEL PRECISION (nouns, units, missing-entry invariant)
// BAD:  // Contains all line-widths and counts.
//       private TreeMap<Integer, Integer> lineWidths;
// GOOD:
// Maps <lineLength, count> where lineLength is characters (including '\n'),
// and count is lines with exactly that length. Lengths with 0 lines are omitted.
private TreeMap<Integer, Integer> numLinesWithLength;

// 2. HIGHER-LEVEL INTUITION (intent & 'why', not mirroring every `if`)
// GOOD: Try to append the current key hash onto an unsent RPC to the target server.
for (int i = 0; i < NUM_READ_RPC; i++) { ... }

// 3. CLEAN INTERFACE DOC (no internal RPC/private constant leakage)
/**
 * Executes an indexed range query across the distributed table.
 * Call getNext() repeatedly until null; invoke getKey()/getValue() per match.
 * Automatically masks transient server crashes.
 */
class IndexLookup { ... }
```

- **Outcome:** Readers immediately grasp exact invariants, block purpose, and external contracts without reading implementation bodies.

### How to Apply

1. Standardize on one doc-comment convention (Javadoc, JSDoc, Doxygen, godoc) across the repository.
2. Audit every new field/parameter comment for precision: units, inclusive/exclusive bounds, null meaning, resource ownership, and invariants (using nouns, not verbs).
3. Audit every interface comment to remove internal class/RPC/algorithm mentions (Implementation Documentation Contaminates Interface) while ensuring side effects, preconditions, and exceptions are explicit.
4. For cross-module invariants, anchor a checklist at the central declaration (e.g., enum) or document once in `designNotes` with short in-code pointers.

- **Where to use:** All public interfaces, struct/class fields, complex multi-phase methods, subtle bug-fix workarounds, and cross-module protocols.
- **When to avoid:** Skip implementation comments inside short, obvious methods or on short-lived local variables whose entire usage fits in a few visible lines.
- **Verification check:** Every comment in the PR uses different vocabulary from adjacent identifiers and adds either lower-level precision or higher-level intuition.

### Engineering Trade-Offs

- **Central `designNotes` doc vs. inline cross-module comments?** Central `designNotes` avoids duplication and keeps one canonical explanation, at the cost of living farther from code (harder to remember to update). Pair it with short `// See "Topic" in designNotes.` pointers at every touched site.
- **Documenting performance traits in interface docs vs. hiding them?** As Section 13.9 notes for `IndexLookup`, omit internal wire/storage details, but DO mention high-level performance characteristics (such as concurrent server fan-out or blocking behavior) when callers depend on them.

### The Four Categories of Comments & Their Exact Roles

| Category | Abstraction Level | What to Include | Common Mistake to Avoid |
| --- | --- | --- | --- |
| Interface Comments (Class & Method) | Higher-level abstraction + precise contract | What the module represents, limitations, exact args/return, side effects, exceptions, preconditions. | Leaking implementation internals (private RPCs, algorithms, internal fields). |
| Data Structure Member Comments | Lower-level precision (nouns, not verbs) | Units, inclusive/exclusive bounds, null semantics, ownership/freeing, invariants. | Vague descriptions ('Current offset') or listing which methods mutate the field. |
| Implementation Comments (Inside Methods) | Higher-level intuition (what & why, not how) | Phase headers for long methods, per-iteration loop summary, tricky bug-fix rationale ('Fixes RAM-436'). | Line-by-line narration repeating the code right next to it. |
| Cross-Module Comments | Architectural / coordination invariants | Checklist at central enum/anchor OR canonical `designNotes` section with short in-code pointers. | Duplicating long explanations across 5 files (guaranteed to drift stale). |

### Anti-Patterns & AI-Era Traps

- Comment Repeats Code: `// Get pointer copy` above `ptr_copy = get_copy(obj)` or `/* Downcast PARAMETER to TYPE */`.
- Implementation Documentation Contaminates Interface: describing internal Redis keys, helper classes, or algorithm steps in a public API docstring.
- AI-coding trap: LLMs routinely emit redundant JSDoc/docstring boilerplate that literally echoes parameter names ('@param userId The user id') while omitting units, inclusivity, and invariants.

### Big-Picture Connections

- **fundamentos-arq** (ADRs & documenting cross-cutting architectural decisions): Ousterhout's `designNotes` file with short in-code pointers is the code-level counterpart to Architecture Decision Records (ADRs) for preserving cross-module rationale.
- **legacy-code** (Reducing unknown unknowns when onboarding to complex systems): Missing cross-module comments (like RAMCloud's Status checklist or Zombie neutralization) are exactly what turn mature systems into intimidating legacy minefields.

---

## Ch. 15: Write The Comments First (Use Comments As Part Of The Design Process)

- **Book:** A Philosophy of Software Design (APOSD)
- **Part:** III · Comments, Naming & Obvious Code
- **Pages:** pp. 145–149
- **Focus:** Comments as a Design Tool
- **URL:** https://software-engineering-brain.vercel.app/books/philosophy-design#write-comments-first

> **Core idea:** Writing interface and field comments BEFORE implementing method bodies produces far better documentation, exposes shallow or muddled abstractions immediately ('canary in the coal mine'), and makes design faster and more enjoyable.

### Section-by-Section Map

- **15.1 · Delayed Comments Are Bad Comments:** Putting off comments until 'code stabilizes' guarantees two bad outcomes: either they never get written because the backlog grows intimidating, or when written afterward the author has mentally moved on, forgotten key design nuances, and writes rushed comments while staring at the code—producing useless code-repeating prose.
  - Writing comments AFTER coding makes you stare at implementation lines, practically guaranteeing 'Comment Repeats Code.'
  - Delayed documentation turns into an intimidating unpaid backlog that rarely gets finished.
- **15.2 · The Comments-First Workflow & Canary in the Coal Mine:** Ousterhout's exact sequence for every new class: (1) write the class interface comment; (2) write interface comments + empty signatures for key public methods and iterate until the abstraction feels clean; (3) declare and comment the key instance variables; (4) fill in method bodies and implementation comments, adding comments first for any newly discovered helpers. Comments act as a 'canary in the coal mine' of complexity: if describing a method or variable completely takes a long, tangled comment (Red Flag: Hard to Describe), the abstraction is flawed—fix the design BEFORE writing code.
  - Red Flag — Hard to Describe: needing a long, convoluted comment to describe a method or variable completely signals a broken or shallow abstraction.
  - Writing interface comments with empty method bodies forces pure abstraction thinking without implementation distraction.
- **15.4 · Early Comments Are Fun & Surprisingly Cheap:** Writing comments during early design turns documentation from post-hoc drudge work into a rewarding craft puzzle: expressing a powerful abstraction clearly in the fewest words. Economically, typing code + comments is <=10% of dev time (so comments are ~5%), meaning delaying comments saves at most a tiny fraction of 5%—while stabilizing abstractions early actually saves far more coding rework.
  - Writing comments first often makes total delivery FASTER by stabilizing interfaces before implementation begins.
  - When the code is done, the comments are already done—zero documentation debt.

### Theoretical Foundation

Comments-First is Ousterhout's antidote to both bad documentation and shallow abstractions. Most engineers treat documentation as an unpleasant afterthought, causing them to write either nothing or mechanical summaries of already-written code. Flipping the order—authoring the class docstring, key method docstrings + empty signatures, and core field docstrings BEFORE writing implementation bodies—changes the cognitive task completely.

Without implementation code on screen to distract you, you are forced to articulate the pure abstraction in plain human prose. Immediately, comments become a 'canary in the coal mine': if you cannot explain a method completely in a crisp paragraph without listing ten special cases or internal steps (Red Flag: Hard to Describe), you have discovered a shallow or leaky abstraction while the cost of changing it is practically zero.

Back-of-the-envelope economics reinforce the habit: typing comments accounts for at most ~5% of total engineering time, so fear of 'rewriting early comments' is a rounding error compared to the cost of rewriting code built on half-baked abstractions.

### Principles & Heuristics

- **Write Comments First as a Design Verification Tool:** Author class, method interface, and instance-variable comments with empty method bodies before writing implementation code; treat any 'Hard to Describe' comment as a design defect. *(Tests interface depth and simplicity while redesign costs nothing, eliminates doc backlogs, and produces vastly clearer abstractions.)*

### Worked Practical Examples

#### Comments-First Design Catching a Flawed RateLimiter Abstraction Before Coding

- **Scenario:** An engineer starts designing a distributed `RateLimiter` class and writes the interface comments first with empty method bodies.
- **Implementation:** Trying to document `checkAndConsume(key, tokens, burst, refillRate, nowMs, dryRun)` requires 18 lines of convoluted prose (Hard to Describe Red Flag), prompting immediate redesign into a clean, deep two-method interface before writing a single line of implementation.

```text
// STEP 1: Comments-First Skeleton (Method bodies intentionally EMPTY!)
/**
 * Enforces token-bucket rate limits per client key using a fixed policy configured
 * at construction. Safe for concurrent calls across threads.
 */
export class RateLimiter {
  /** Number of tokens permitted per second for each key (must be > 0). */
  private readonly tokensPerSecond: number;

  /**
   * Attempts to reserve `cost` tokens for `key` (default 1).
   * Returns { allowed: true, retryAfterMs: 0 } if admitted, or
   * { allowed: false, retryAfterMs } indicating minimum wait before retrying.
   * Unknown keys start with a full bucket; cost <= 0 always succeeds.
   */
  tryAcquire(key: string, cost = 1): RateLimitDecision {
    throw new Error('TODO: implement after interface review');
  }
}
// Notice: Crisp 4-line comment captures EVERY contract & edge case -> deep abstraction confirmed!
```

- **Outcome:** Interface complexity is slashed BEFORE coding starts; implementation flows effortlessly and documentation is already complete at commit time.

### How to Apply

1. Start every new class/module by writing the top-level class interface comment.
2. Write docstrings and empty signatures for the primary public methods; iterate on prose and signatures until every comment is both complete and concise.
3. Whenever a comment grows tangled or requires explaining internal mechanics (Hard to Describe Red Flag), stop and simplify the abstraction right there.
4. Declare and comment key instance variables, then implement method bodies—applying comments-first to every helper discovered along the way.

- **Where to use:** All new classes, modules, public APIs, complex functions, and AI-agent spec-before-code prompting workflows.
- **When to avoid:** Exploratory 15-minute spikes where you are still verifying basic API feasibility—just delete the spike and use comments-first for the real module.
- **Verification check:** When reviewing a skeleton PR or agent plan, every public method has a complete, crisp doc comment that fits in <=6 lines without mentioning internal data structures.

### Engineering Trade-Offs

- **Rewriting a few early comments vs. writing comments after coding?** Revising a 4-line interface comment takes seconds and often prevents rewriting 200 lines of badly factored code—a massive net time savings.
- **Comments-First vs. Test-Driven Development (TDD) for designing a new module?** Ousterhout favors Comments-First over TDD (see Ch. 19.4) because Comments-First designs the entire coherent abstraction up front before coding, whereas TDD can encourage tactical feature-by-feature hacking.

### Anti-Patterns & AI-Era Traps

- Leaving `// TODO: add docs later` until the end of a sprint—it either never gets done or turns into shallow code-repeating comments.
- Ignoring the 'Hard to Describe' signal and shipping a convoluted 8-parameter method with a 30-line docstring.
- AI-coding trap: letting an LLM jump straight into writing full implementation bodies before agreeing on the comments-first interface skeleton.

### Big-Picture Connections

- **pragmatic-programmer** (Specification & Design by Contract before implementation): Comments-First operationalizes Design by Contract upfront—forcing preconditions, postconditions, and invariants into sharp relief before code exists.
- **ai-engineering** (Spec-driven prompting & structured contracts for AI coding agents): Prompting an LLM to output the comments-first interface skeleton and auditing it for 'Hard to Describe' before implementation dramatically improves generated code architecture.

---

## Ch. 16: Modifying Existing Code

- **Book:** A Philosophy of Software Design (APOSD)
- **Part:** III · Comments, Naming & Obvious Code
- **Pages:** pp. 150–155
- **Focus:** Strategic Edits & Living Docs
- **URL:** https://software-engineering-brain.vercel.app/books/philosophy-design#modifying-existing-code

> **Core idea:** A mature system's architecture is shaped more by edits than initial design: stay strategic on every modification so the code looks as if designed with that change from the start, and keep comments accurate via proximity, zero duplication, commit-in-code discipline, and pre-commit diff reviews.

### Section-by-Section Map

- **16.1 · Stay Strategic When Editing (Reject 'Smallest Possible Diff' Mentality):** When fixing bugs or adding features to existing code, developers instinctively ask 'what is the smallest change that works?'—a tactical mindset that piles up special cases and rots the design. Instead, aim for the structure the system WOULD have had if designed with this requirement from day one, improving the design at least slightly on every visit ('if you're not making the design better, you are probably making it worse'). Under real deadlines, seek a practical clean compromise rather than surrendering permanently.
  - Ideal post-edit structure: the system looks as though it was designed with the new change in mind from the start.
  - If you aren't improving the design when touching existing code, you are likely degrading it.
- **16.2 · Maintaining Comments: Proximity, Code-Not-Commit-Log, Zero Duplication & Diff Checks:** Five concrete practices prevent stale comments cheaply: (16.2) keep comments right next to the code they describe (e.g., C/C++ method comments in `.cc` beside the body, not distant `.h` headers, and phase comments right above each phase—the farther a comment sits, the more abstract it must be); (16.3) put durable explanations in the code, NOT only in git commit logs that future readers won't scan; (16.4) never duplicate documentation—document once and point via references or external URLs/manuals; (16.5) scan your full git diff before committing to catch stale comments, debug leftovers, and TODOs; (16.6) write higher-level abstract comments that naturally survive minor code tweaks.
  - Commit messages vanish into history; any subtlety future maintainers need to avoid reintroducing a bug belongs IN the code.
  - A single broken reference ('See comment in xyz') is self-evident, whereas duplicated stale prose silently misleads.

### Theoretical Foundation

Because software evolves incrementally over years, the quality of a mature codebase is governed far more by how engineers modify existing code than by how cleanly v1 was written. The default 'minimal-diff patch' instinct feels safe yet acts like tactical programming on autopilot—bolting `if` flags onto existing classes until the original abstraction fractures. Strategic modification asks a radically different question: 'In light of this new requirement, is the current structure still the best design? If not, let's refactor so the code looks like it was always built for this.'

The second half of the chapter solves the #1 operational objection to comments (staleness) using pure information architecture. Comments go stale for predictable structural reasons: they live too far from the code they describe, they are duplicated across multiple files, or they mirror fragile low-level code details instead of high-level intent. Placing comments adjacent to code, referencing single canonical sources (or external RFCs/manuals), moving durable rationale out of git commit logs into source comments, and scanning diffs before commit keeps documentation fresh at negligible cost.

### Principles & Heuristics

- **Design Every Modification as If Planned From Day One:** Resist minimal tactical patches when modifying existing code; refactor so the resulting structure cleanly reflects the new requirement and improves the codebase. *(Mature system architecture is the cumulative result of modifications; minimal patches steadily erode abstractions.)*
- **Keep Living Documentation Near Code, Deduplicated & Out of Commit Logs:** Position comments adjacent to the code they explain, document each decision once with pointers, put durable bug-fix rationale inside source code, and verify comments during pre-commit diff scans. *(Eliminates stale documentation drift cheaply without relying on heroic human memory.)*

### Worked Practical Examples

#### Moving Subtle Bug Rationale From Git Commit Message Into Adjacent Code + Single Source Reference

- **Scenario:** An engineer writes a 12-line git commit message explaining why a seemingly redundant lock check prevents a rare race condition, while leaving zero comment in the code and duplicating RFC rules in 3 callers.
- **Implementation:** Place the concise race-condition rationale directly above the guarded line in the source code, replace duplicated protocol explanations with a single canonical link, and scan `git diff` before pushing.

```text
// IN SOURCE CODE (not buried in git log where the next dev will 'clean it up'!):
// Re-check epoch after acquiring lock: another thread may have promoted a
// new leader between the fast-path read and lock acquisition (Fixes INC-842).
if (this.leaderEpoch !== expectedEpoch) {
  return RetrySignal.STALE_EPOCH;
}

// AVOID DUPLICATION: point to authoritative source instead of re-explaining HTTP/RFC:
// Implements RFC 9110 §10.2.2 retry-after header parsing; see spec for date formats.
function parseRetryAfter(headerValue: string): number { ... }
```

- **Outcome:** Future maintainers immediately understand why the seemingly strange check exists and never accidentally delete it, while zero duplicate docs drift out of sync.

### How to Apply

1. Before editing existing code for a feature or bug fix, ask: 'If we had designed this module with this requirement from day one, how would it look?'
2. Make at least one small structural improvement whenever touching a module—or, under a hard deadline, negotiate a fast clean compromise instead of a brittle hack.
3. When writing a rich PR description or git commit message, copy any durable 'why' or subtle bug-prevention warning straight into a source comment adjacent to the code.
4. Before committing, scan the entire `git diff` specifically checking: did any comment become stale, are any docs duplicated, and are any debug lines/TODOs left behind?

- **Where to use:** Every bug fix, feature enhancement, PR self-review, and long-lived production repository.
- **When to avoid:** During an active P0 production outage mitigation where reverting or applying a surgical hotfix immediately is required—follow up immediately afterward with the strategic refactor.
- **Verification check:** Every PR diff shows both code and adjacent comments updated together, with zero critical 'why' explanations confined solely to the PR/commit message.

### Engineering Trade-Offs

- **Minimal safe diff vs. strategic refactor during a bug fix?** A minimal patch lowers immediate blast radius when test coverage is weak, but repeated minimal patches guarantee rot. Keep automated unit tests strong (Ch. 19.3) so strategic refactors stay safe and routine.
- **Comments in `.cc` implementation file vs. `.h` header file (C/C++)?** Ousterhout favors placing method interface comments next to the implementation in `.cc` because Doxygen/IDEs surface them to callers anyway, while proximity dramatically increases the odds maintainers update them during edits.

### Anti-Patterns & AI-Era Traps

- Always taking the 'smallest possible diff' route on every ticket, bolting special-case flags onto aging modules.
- Writing a brilliant explanation of a subtle edge case in the PR description or commit message and leaving nothing in the source file.
- AI-coding trap: coding agents routinely update method logic while leaving stale docstrings untouched—or dump explanations in chat/PR summaries instead of source comments.

### Big-Picture Connections

- **legacy-code** (Boy Scout Rule vs. safe incremental seams in untested code): Feathers warns that refactoring untested legacy code without characterization tests is risky; combine both books by adding tests first (WELC), then staying strategic on every edit (APOSD).
- **pragmatic-programmer** (Refactoring continuously & DRY documentation): Ousterhout's rule against duplicating comments across modules extends Hunt & Thomas's DRY principle directly into living documentation.

