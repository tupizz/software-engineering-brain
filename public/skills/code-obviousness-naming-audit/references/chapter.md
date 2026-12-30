# Reference Chapters for `code-obviousness-naming-audit`

## Ch. 2: The Nature of Complexity

- **Book:** A Philosophy of Software Design (APOSD)
- **Part:** I · Complexity & Strategic Mindset
- **Pages:** pp. 19–26
- **Focus:** Symptoms & Root Causes
- **URL:** https://software-engineering-brain.vercel.app/books/philosophy-design#nature-of-complexity

> **Core idea:** Complexity is anything in a system's structure that makes it hard to understand and modify, weighted by how often developers touch each part (C = sum c_p * t_p); it stems from dependencies and obscurity and manifests as change amplification, cognitive load, and unknown unknowns.

### Section-by-Section Map

- **2.1 · Complexity Defined (and the C = sum c_p * t_p Formula):** Ousterhout defines complexity practically by developer effort to understand and modify a system, not by raw size or feature count. Overall complexity equals each part's complexity weighted by the fraction of time developers spend working on it—meaning isolating complexity where it is rarely seen is nearly as good as eliminating it. Crucially, complexity is judged by readers, not writers.
  - C = sum(c_p * t_p): common activities dominate experienced complexity; untouched complexity barely hurts.
  - A small system can be highly complex, and a large sophisticated system can be simple if easy to modify.
  - Complexity is in the eye of the reader: if teammates say your code is complex, it IS complex.
- **2.2 · Symptoms of Complexity:** Complexity surfaces in three concrete symptoms: Change Amplification (a small conceptual change forces edits across many places, like hardcoded banner colors on every webpage), Cognitive Load (how much a developer must hold in memory—where fewer lines of code can still have higher cognitive load), and Unknown Unknowns (not knowing which code must change or what hidden constraints exist, the worst of all three).
  - Change amplification: reduce the surface area touched by each design decision.
  - Cognitive load != lines of code: a slightly longer, explicit implementation is often simpler than a terse framework incantation.
  - Unknown unknowns are the most dangerous symptom because bugs only appear after shipping; the antidote is making the system obvious.
- **2.3 · Causes of Complexity: Dependencies & Obscurity:** Two root causes explain all three symptoms: Dependencies (when code cannot be understood or modified in isolation) and Obscurity (when important information or hidden dependencies are not obvious). Because dependencies cannot be eliminated entirely, good design reduces their count and replaces implicit, non-obvious dependencies with explicit, compiler-checked ones while simplifying design to banish obscurity.
  - Dependencies cause change amplification and cognitive load; obscurity causes unknown unknowns and cognitive load.
  - Prefer fewer, simpler, explicit dependencies (e.g., centralized typed APIs checked by compilers) over scattered implicit ones.
  - Needing massive documentation to explain a module is a Red Flag that the underlying design has unnecessary obscurity.
- **2.4 · Complexity is Incremental:** Complexity rarely arrives as one dramatic disaster; it accumulates as hundreds or thousands of tiny dependencies and obscurities. Because any single shortcut looks harmless in isolation—and fixing any single one later barely moves the needle—controlling complexity requires a 'zero tolerance' habit of sweating the small stuff on every change.
  - Death by a thousand cuts: no single dependency ruins a codebase, but hundreds make every task painful.
  - Once accumulated, complexity is very expensive to reverse piecemeal—prevention requires zero tolerance daily.

### Theoretical Foundation

Ousterhout strips 'complexity' of vague academic definitions and frames it operationally: complexity is anything related to software structure that makes a system hard to understand and modify. Crucially, he weights system complexity by developer attention: C = sum(c_p * t_p), where c_p is the complexity of part p and t_p is the fraction of time engineers spend working on p. This simple model explains why encapsulating gnarly logic inside a stable, rarely touched module with a clean interface effectively shrinks system complexity—even if total lines of code stay identical.

The three symptoms form a diagnostic ladder of severity. Change amplification forces scattered edits for a single conceptual decision, wasting effort. Cognitive load forces engineers to keep excessive state, ownership rules (such as C manual memory freeing across call boundaries), or sprawling APIs in working memory, raising bug rates—proving why shorter code with hidden magic is often MORE complex than slightly longer, crystal-clear code. Unknown unknowns are the deadliest symptom: hidden couplings or undocumented invariants mean you cannot even know what you missed until production breaks.

Both root causes—dependencies and obscurity—map directly onto these symptoms. Dependencies breed change amplification and cognitive load; obscurity breeds unknown unknowns and cognitive load. Because complexity grows incrementally through countless seemingly benign shortcuts, engineering teams cannot rely on occasional big cleanups; they must maintain continuous vigilance against every small dependency and obscurity.

### Principles & Heuristics

- **Complexity is Weighted by Developer Touch Frequency:** Prioritize simplifying and isolating complexity in high-traffic code paths (high t_p); hide unavoidable complexity in stable internals with low t_p. *(By C = sum(c_p * t_p), complexity that developers rarely encounter barely contributes to day-to-day system complexity.)*
- **Sweat the Small Stuff (Incremental Complexity):** Refuse small ad-hoc dependencies and obscurities on every change instead of rationalizing them as 'no big deal.' *(Complexity accumulates incrementally across hundreds of minor compromises until every modification is entangled.)*

### Inspected Diagrams & Visual Models

#### Formula (Section 2.1) (p. 20) — Time-Weighted System Complexity Formula

- **What it shows:** Displays the equation C = Σ_p (c_p * t_p), defining total experienced complexity C as the sum of each component's complexity c_p weighted by the fraction of developer time t_p spent working on that component.
- **Key insight:** Isolating unavoidable complexity behind a clean interface where developers rarely need to touch it (t_p -> 0) is almost as effective as eliminating it altogether.

```text
               ___
               \  
          C =   >  c_p  *  t_p
               /__
                p

  c_p = complexity of part p
  t_p = fraction of developer time spent working on part p
  => Hide high c_p behind deep interfaces so t_p -> 0!
```

#### Figure 2.1 (p. 22) — Website Banner Color: Change Amplification vs. Centralization vs. Unknown Unknowns

- **What it shows:** Three side-by-side diagrams of website pages: (a) every page hardcodes bg = 'red' (change amplification); (b) every page references a central bannerBg = 'red' variable (clean explicit dependency); (c) pages reference bannerBg = 'red', but a few scattered pages also hardcode emph = 'darkred' to match (unknown unknown).
- **Key insight:** Replacing scattered implicit dependencies with one explicit API eliminates change amplification, but leaving even a few hidden related constants creates dangerous unknown unknowns.

```text
  (a) Change Amplification      (b) Explicit Central API       (c) Unknown Unknowns (WORST)
  +---------------+             +---------------+              +---------------------+   bannerBg
  | bg = "red"    |             | bg = bannerBg |---+          | bg = bannerBg       |---+----+
  +---------------+             +---------------+   | bannerBg | emph = "darkred" !! |   |"red"|
  | bg = "red"    |             | bg = bannerBg |---+----+     +---------------------+   +----+
  +---------------+             +---------------+   |"red"|    | bg = bannerBg       |---+
  | bg = "red"    |             | bg = bannerBg |---+----+     +---------------------+
  +---------------+             +---------------+              | bg = bannerBg       |---+
  Edit ALL pages!               Edit 1 place (compiler-safe)   | emph = "darkred" !! |
                                                               +---------------------+
                                                               Hidden shade breaks silently!
```

### Worked Practical Examples

#### Eliminating Unknown Unknowns in Derived Theme Tokens & Memory Ownership

- **Scenario:** Changing a primary brand color breaks subtle emphasis badges across scattered pages (Fig 2.1c), or a C/Go helper allocates resources that callers must remember to release (cognitive load).
- **Implementation:** Derive all related tokens from one typed Theme object (making dependencies explicit and compiler-checked) and co-locate resource acquisition/release inside the same module via scoped callbacks or RAII.

```text
// BEFORE: Implicit dependency (unknown unknown) + manual lifecycle (cognitive load)
const bannerBg = 'red';
// In Page42.tsx (hidden!):
const emphasisBg = 'darkred'; // Breaks silently when bannerBg becomes 'blue'

// AFTER: Single source of truth derives related values explicitly
export interface BannerTheme {
  readonly bg: string;
  readonly emphasisBg: string;
}
export function createBannerTheme(baseColor: 'red' | 'blue'): BannerTheme {
  return baseColor === 'red'
    ? { bg: '#dc2626', emphasisBg: '#991b1b' }
    : { bg: '#2563eb', emphasisBg: '#1e40af' };
}
// Now changing baseColor updates both bg and emphasisBg atomically with 0 unknown unknowns.
```

- **Outcome:** Change amplification drops to 1 edit, cognitive load drops because callers don't track shade math, and unknown unknowns vanish.

### How to Apply

1. Before editing unfamiliar code, log every symptom you hit: how many files must change (amplification), how many facts you had to load in mind (cognitive load), and what surprised you late (unknown unknowns).
2. Trace each symptom back to its cause: an unnecessary dependency or an obscurity.
3. Replace implicit cross-file dependencies with a single explicit, compiler-verified abstraction.
4. Ask a peer unfamiliar with your PR to read it; treat any point of confusion as confirmed complexity.

- **Where to use:** During architectural diagnosis, technical-debt triage, incident postmortems, and PR reviews whenever changes feel slow or risky.
- **When to avoid:** Do not chase complexity in frozen, dead, or rarely touched legacy modules (low t_p) while ignoring high-churn hotspots (high t_p).
- **Verification check:** A developer unfamiliar with the module can correctly predict every file impacted by a typical requirement change within 5 minutes without searching the entire repo.

### Engineering Trade-Offs

- **Fewer lines of code vs. lower cognitive load?** Never optimize for shortest line count at the expense of comprehension. Magic frameworks or dense one-liners shrink LOC while dramatically raising cognitive load; explicit, slightly longer code is often much simpler.
- **Eliminating a dependency vs. making a dependency explicit?** Some dependencies are inherent (e.g., pages depending on a shared theme). Replacing N implicit peer-to-peer dependencies with 1 explicit, compiler-checked API dependency is a massive net win.

### The Three Symptoms of Complexity vs. Root Causes & Severity

| Symptom | What Developers Experience | Primary Root Cause(s) | Severity & Antidote |
| --- | --- | --- | --- |
| Change Amplification | One simple logical change forces modifications in many scattered files/places (e.g., hardcoded banner colors). | Dependencies (duplicated design decisions) | Medium — annoying, but visible. Fix by centralizing decisions via information hiding. |
| Cognitive Load | Must memorize many methods, global state, ownership rules, or framework magic to finish one task. | Dependencies + Obscurity | High — slows work and raises error rates. Fix with deep interfaces, defaults, and explicitness. |
| Unknown Unknowns | Impossible to know which files must change or which hidden invariants exist until bugs explode later. | Obscurity (hidden dependencies, missing docs, inconsistency) | Critical (WORST) — blocks safe changes. Fix by making design obvious, consistent, and well-documented. |

### Anti-Patterns & AI-Era Traps

- Equating 'fewer lines of code' with 'simpler code' while hiding heavy cognitive load behind clever abstractions.
- Defending confusing code in review with 'it makes total sense to me' instead of deferring to the reader's experience.
- AI-coding trap: letting an agent duplicate constants, status mappings, or format rules across files, silently planting unknown unknowns.

### Big-Picture Connections

- **arch-hard-parts** (Coupling, connascence & distributed dependencies): Ousterhout's dependencies and unknown unknowns scale directly to distributed systems as dynamic coupling and implicit contracts analyzed in Software Architecture: The Hard Parts.
- **legacy-code** (Hidden dependencies & fear of editing): Feathers' characterization tests exist largely to surface unknown unknowns in legacy systems where obscurity and hidden dependencies accumulated over years.

---

## Ch. 14: Choosing Names

- **Book:** A Philosophy of Software Design (APOSD)
- **Part:** III · Comments, Naming & Obvious Code
- **Pages:** pp. 136–144
- **Focus:** Precision, Image & Consistency
- **URL:** https://software-engineering-brain.vercel.app/books/philosophy-design#choosing-names

> **Core idea:** Great names are miniature abstractions that paint an instant, unambiguous image in the reader's mind through precision, strict consistency, and zero clutter—while poor names silently breed catastrophic multi-month bugs.

### Section-by-Section Map

- **14.1 · Bad Names Cause Real Bugs (The 6-Month Sprite `block` Bug):** In the Sprite distributed OS, reusing the single generic name `block` for both logical file block numbers and physical disk block numbers caused silent file corruption that took Ousterhout six months to track down—because every reader's eye saw `block` in a physical-disk context and reflexively assumed it held a physical block. Distinct names (`fileBlock` vs. `diskBlock`) or distinct types would have prevented the bug entirely.
  - A name that is merely 'reasonably close' (`block`) can create a dangerous mental blind spot during code review and debugging.
  - Never settle for the first acceptable name—invest a moment to pick a precise, unmistakable name.
- **14.2 · Create an Image & Be Precise (Red Flags: Vague Name & Hard to Pick Name):** A great name conveys in 2–3 words what an entity IS and what it is NOT, even seen in isolation. Replace vague names (`getCount` -> `numActiveIndexlets`; `x`/`y` -> `charIndex`/`lineIndex`; `blinkStatus` -> boolean predicate `cursorVisible`; `VOTED_FOR_SENTINEL_VALUE` -> `NOT_YET_VOTED`; `result` in void method -> `mergedLine`; Linux `socket` vs `sock` -> `sock_base` vs `inet_sock`) and avoid over-specific parameter names (`delete(Range selection)` -> `delete(Range range)`). Short generic loop indices (`i`, `j`) are fine ONLY when the whole loop spans a few visible lines.
  - Red Flag — Vague Name: booleans should always be predicates (`cursorVisible`, never `blinkStatus`).
  - Red Flag — Hard to Pick Name: struggling to find a crisp name usually signals that the underlying variable/module has a muddled design.
- **14.4 · Consistency, Avoiding Extra Words & The Go Style Guide Debate:** Consistent naming has three strict rules: always use the common name for its purpose (`fileBlock`, with prefixes like `srcFileBlock`/`dstFileBlock` when multiple exist), NEVER use it for anything else, and ensure the purpose is narrow enough that all instances behave identically. Drop clutter words (`fileObject` -> `file`, Hungarian notation `arru8NumberList`, repeating class name `File.fileBlock` -> `File.block`). Addressing Go's ultra-short names (`b`, `n`, `ch`, `d`), Ousterhout agrees that longer scope distance demands longer names, warns against overloading single letters (`d` for data/difference/distance), and reiterates that readability is judged by readers, not writers.
  - Three rules of consistent naming: always use X for purpose P; never use X for non-P; keep P narrow and uniform.
  - Greater distance between declaration and usage requires a more descriptive name.

### Theoretical Foundation

Naming is one of the highest-leverage, lowest-cost investments against incremental complexity. Every codebase contains thousands of identifiers; each precise name acts as a compressed abstraction telling the reader both what an entity is and what it is not. Conversely, ambiguous names like `block`, `status`, `x`, or overloaded Go abbreviations (`ch` for character or channel, `d` for data/difference/distance) plant subtle false assumptions that survive code review—just as Sprite's `block` ambiguity cost six months of data-loss debugging.

Naming also doubles as an early design diagnostic. When you cannot find a concise 2–3 word name that paints a sharp mental picture (Red Flag: Hard to Pick Name), the problem is rarely your vocabulary—it is that the variable, class, or method is trying to do two muddled things at once.

Finally, naming follows three discipline pillars: precision (boolean predicates, exact domain terms, no overly specific parameter names on general methods), three-part consistency (one canonical name per narrow concept, never reused for another concept), and economy (strip redundant type prefixes, `Object`/`Data` noise words, and enclosing class names).

### Principles & Heuristics

- **Names Must Create a Precise Mental Image:** Choose 2–3 word names that unmistakably convey what an entity is (and is not) even when read out of context, using predicates for booleans. *(Precise names prevent dangerous false assumptions like the Sprite fileBlock/diskBlock confusion and reduce reliance on comments.)*
- **Use Names Consistently Across Narrow Concepts:** Always use the same canonical name for a recurring concept, never reuse it for a different concept, and scale name length with scope distance. *(Allows readers to transfer mental models safely across the codebase without re-checking every declaration.)*

### Worked Practical Examples

#### Precision & Consistency Naming Audit (APOSD Before/After Catalog)

- **Scenario:** A PR mixes vague names (`block`, `getCount`, `blinkStatus`, `x`, `fileObject`) and over-specific parameter names (`delete(Range selection)`).
- **Implementation:** Apply APOSD naming transformations: disambiguate colliding domain concepts (plus distinct types when possible), turn boolean flags into predicates, strip noise words, and keep general-method parameters general.

```text
// BEFORE (Vague, colliding, cluttered)       // AFTER (Precise, consistent, crisp image)
int block;                                     // int fileBlock;  int diskBlock; (or distinct types!)
int getCount();                                // int numActiveIndexlets();
int x, y;                                      // int charIndex, lineIndex;
boolean blinkStatus = true;                    // boolean cursorVisible = true; (predicate!)
String VOTED_FOR_SENTINEL_VALUE = "null";      // String NOT_YET_VOTED = "null";
void delete(Range selection);                  // void delete(Range range); (not UI-specific!)
File fileObject;                               // File file; (no extra noise word)
class File { int fileBlock; }                  // class File { int block; } (no repeated class name)
```

- **Outcome:** Readers make correct first guesses on every identifier without jumping to declarations, preventing whole classes of silent mismatch bugs.

### How to Apply

1. Run the Isolation Test on every public/long-lived name: 'If someone sees only this name out of context, how close will their guess be?'
2. Rename every boolean to a clear true/false predicate (`isReady`, `cursorVisible`, never `status` or `flag`).
3. Enforce three-part consistency across your repo glossary: pick one canonical name per domain concept (`fileBlock` vs `diskBlock`) and add prefixes (`src`/`dst`) when multiple coexist.
4. Treat 'Hard to Pick Name' as a design alarm: stop and check whether the variable or class should be split or redefined.

- **Where to use:** Every variable, field, constant, parameter, method, class, and database column—especially identifiers spanning >10 lines or crossing module boundaries.
- **When to avoid:** Tiny 3–6 line loops where conventional `i`/`j` indices are immediately obvious; avoid bloating names past 3–4 words or reintroducing Hungarian type prefixes.
- **Verification check:** Zero vague names (`data`, `info`, `status`, `temp`, `mgr`, `result` in void functions) appear in long-lived fields or public APIs of the PR.

### Engineering Trade-Offs

- **Short terse names (Go style) vs. descriptive 2–3 word names?** Match name length to scope distance: 1-letter `i`/`j` are fine in a 5-line loop, while cross-function or struct fields demand unambiguous 2–3 word names—and never overload one short abbreviation for multiple meanings.
- **Distinct names vs. distinct strong types (e.g., `FileBlockId` vs `DiskBlockId`)?** Distinct names protect human readers; distinct nominal/branded types ALSO enlist the compiler so swapping a logical and physical block becomes a compile-time error rather than a 6-month bug.

### Anti-Patterns & AI-Era Traps

- Reusing one generic word (`block`, `id`, `time`, `data`) for two subtly different concepts in the same subsystem.
- Adding noise words (`userObject`, `orderData`, `filePtr`, Hungarian notation) or repeating the class name in member names.
- AI-coding trap: LLMs default to generic placeholder names (`data`, `res`, `item`, `val`, `status`, `handler`) unless prompted to enforce domain-specific precision.

### Big-Picture Connections

- **pragmatic-programmer** (Ubiquitous vocabulary & naming as communication): Consistent naming across a codebase operationalizes DDD's ubiquitous language and Pragmatic Programmer's emphasis on clear domain terminology.
- **legacy-code** (Safe renaming to clarify legacy obscurities): When onboarding to legacy code, renaming vague identifiers (`block` -> `fileBlock`) under characterization tests is one of the highest-ROI first refactorings.

---

## Ch. 17: Consistency

- **Book:** A Philosophy of Software Design (APOSD)
- **Part:** III · Comments, Naming & Obvious Code
- **Pages:** pp. 156–159
- **Focus:** Cognitive Leverage & Invariants
- **URL:** https://software-engineering-brain.vercel.app/books/philosophy-design#consistency

> **Core idea:** Consistency means similar things are done in similar ways and dissimilar things in different ways—creating massive cognitive leverage across names, style, interfaces, patterns, and invariants, maintained through documentation, automated checkers, and 'When in Rome' discipline.

### Section-by-Section Map

- **17.1 · Five Levels of Consistency (Names, Style, Interfaces, Design Patterns, Invariants):** Consistency pays dividends across five concrete levels: (1) Names (Ch. 14); (2) Coding style (indentation, braces, declaration order, safe language subsets); (3) Interfaces with multiple implementations (learn once, understand all); (4) Design patterns (recognizable solutions like MVC); and (5) Invariants—properties that are ALWAYS true (e.g., every stored line ends with `'\n'`), which eliminate special cases and enable safe assumptions.
  - Consistency creates cognitive leverage: knowledge learned in one file transfers safely to the entire codebase.
  - Invariants are high-leverage consistency rules that eliminate conditional special cases everywhere.
- **17.2 · Ensuring Consistency & Taking It Too Far:** Maintain consistency via four rules: (1) Document central conventions conspicuously and local invariants in code; (2) Enforce automatically with pre-commit/CI checkers (like Ousterhout's script blocking Windows CRLF line endings) plus nitpicky code reviews; (3) 'When in Rome, do as the Romans do'—mimic surrounding code conventions; (4) Don't change existing conventions just because you have a slightly 'better idea'—only migrate if backed by major new evidence AND you update EVERY existing use. Taking it too far: forcing DISSIMILAR things to look similar destroys trust ('if it looks like an x, it must really be an x').
  - The value of consistency almost always outweighs the marginal superiority of a shiny new convention.
  - Automated pre-commit/CI checks beat reminders every time; never force dissimilar things into the same shape.

### Theoretical Foundation

Consistency is a direct multiplier on human pattern recognition—turning cognitive load into free leverage. When a codebase is consistent across names, formatting, interfaces, patterns, and data invariants, engineers make fast, safe assumptions without re-verifying every line. When it is inconsistent, two identical-looking constructs hide subtle behavioral differences, creating unknown unknowns and bugs.

Two insights make Chapter 17 especially practical for engineering teams. First, Ousterhout emphasizes the asymmetric half of consistency: dissimilar things MUST be done in different ways; forcing an ill-fitting pattern or shared name onto genuinely different concepts breaks the trust invariant ('if it looks like x, it really is x'). Second, 'Don't change existing conventions' curbs senior-engineer churn: introducing a slightly nicer style in new files leaves a permanently fragmented codebase unless the gain justifies migrating 100% of legacy sites atomically.

### Principles & Heuristics

- **Consistency Creates Cognitive Leverage (When in Rome):** Do similar things in identical ways and dissimilar things in distinct ways; follow existing codebase conventions unless you have strong new evidence and migrate 100% of old uses. *(Predictable conventions and invariants let developers make rapid, safe assumptions across unfamiliar modules.)*

### Worked Practical Examples

#### Automating Convention Enforcement & Enforcing a Data-Structure Invariant

- **Scenario:** Mixed Unix/Windows developers repeatedly corrupt git diffs with CRLF endings, while a text buffer inconsistently stores trailing `'\n'` on some lines and omits it on others.
- **Implementation:** Enforce LF-only formatting automatically via `.editorconfig` + pre-commit/CI check, and establish an explicit class invariant guaranteeing every stored line ends with `'\n'`.

```text
# 1. Automated Enforcement (CI / pre-commit — never rely on memory!)
# .gitattributes:  * text=auto eol=lf
# pre-commit check: fail commit if any staged text file contains '\r' (CRLF)

# 2. Explicit Data-Structure Invariant (eliminates special cases everywhere)
/**
 * Invariant: Every entry in `lines` is non-empty and ends with '\n',
 * except possibly the final line if the file lacks a trailing newline.
 * All mutation methods preserve this invariant.
 */
class LineStorage { private lines: string[] = []; }
```

- **Outcome:** New engineers learn team conventions automatically on day one via tooling, and invariant-backed code drops dozens of defensive newline checks.

### How to Apply

1. Document core conventions in one conspicuous repo file (e.g., `CONTRIBUTING.md` / `AGENTS.md`) and document local invariants directly on class/field declarations.
2. Automate every syntactic and structural convention possible using formatters, linters, pre-commit hooks, and CI checks.
3. Before writing new code in an unfamiliar directory, inspect 2–3 sibling files and match their naming, structure, error conventions, and patterns ('When in Rome').
4. Before introducing a new convention, pass the 2-question gate: (1) Do we have major new information? (2) Is it worth migrating 100% of existing occurrences now?

- **Where to use:** Multi-developer repositories, monorepos, API design guidelines, shared data invariants, and governing AI coding agents via repo instructions.
- **When to avoid:** Never force genuinely dissimilar concepts into the same naming or pattern just for cosmetic uniformity.
- **Verification check:** CI automatically enforces formatting/style rules, and new PRs follow existing sibling-module conventions without introducing rival styles.

### Engineering Trade-Offs

- **Sticking with an imperfect existing convention vs. adopting a better new one?** Uniformity across the codebase almost always beats a 10% nicer style applied inconsistently. Only switch when the improvement is huge AND you can migrate every legacy site cleanly.
- **Strict automated checks vs. human code-review nitpicking?** Automate everything mechanical (formatting, line endings, lints) so human reviewers can focus their energy on architectural consistency, invariants, and Red Flags.

### Anti-Patterns & AI-Era Traps

- Leaving 3 generations of competing styles/libraries side by side because every senior hire brought their 'better idea' without migrating old code.
- Relying on Wiki pages alone for syntactic rules instead of pre-commit/CI automation.
- AI-coding trap: an LLM generates code in its own default conventions (e.g., camelCase vs snake_case, different error wrapper) without reading sibling files ('When in Rome').

### Big-Picture Connections

- **fundamentos-arq** (Automated Architectural Fitness Functions): Ousterhout's automated pre-commit convention checkers scale up directly into Richards & Ford's automated architectural fitness functions in CI/CD.
- **pragmatic-programmer** (Ubiquitous Automation): Both books insist that humans forget conventions under pressure—automation is the only reliable way to keep standards enforced.

---

## Ch. 18: Code Should be Obvious

- **Book:** A Philosophy of Software Design (APOSD)
- **Part:** III · Comments, Naming & Obvious Code
- **Pages:** pp. 160–165
- **Focus:** Ease of Reading Over Writing
- **URL:** https://software-engineering-brain.vercel.app/books/philosophy-design#code-should-be-obvious

> **Core idea:** Obvious code lets a first-time reader make quick, accurate guesses without deep analysis; design software for ease of reading rather than ease of writing by combining great names, consistency, structured whitespace, dedicated return types instead of generic Pairs, matching declared/allocated types, and honoring reader expectations.

### Section-by-Section Map

- **18.1 · What Makes Code Obvious (Names, Consistency, Judicious Whitespace, Strategic Comments):** Obviousness is judged strictly by readers in code reviews ('if a reviewer says it's non-obvious, it IS non-obvious'). Beyond precise names and consistency, Ousterhout highlights judicious whitespace—indenting parameter docs, inserting blank lines before major phase comments inside methods (like `Buffer::allocAux`), and spacing operators cleanly inside expressions—plus strategic comments whenever non-obviousness cannot be eliminated structurally.
  - Blank lines paired with leading phase comments turn dense methods into immediately scannable visual paragraphs.
  - Never argue with a code reviewer who finds your code non-obvious—use their confusion to diagnose what information was missing.
- **18.2 · Four Things That Make Code Non-Obvious (Red Flag: Nonobvious Code):** Four concrete hazards sabotage obviousness: (1) Event-driven programming hides control flow because handlers are invoked indirectly via runtime registration—compensate with explicit 'when invoked' comments on every callback; (2) Generic containers (`Pair<Integer, Boolean>`, `std::pair`) optimize writer laziness while forcing readers to decipher `.getKey()`/`.getValue()`—always define a dedicated struct/record with meaningful field names; (3) Mismatched declaration vs. allocation types (`List<Message> x = new ArrayList<>()`) hide performance/thread-safety properties from readers viewing the field declaration; (4) Violating reader expectations (e.g., `main()` constructing `new RaftClient(...)` and returning while background threads keep the JVM alive) demands explicit comments.
  - Software should be designed for ease of READING, not ease of WRITING.
  - Ban generic `Pair`/`Tuple` return types in favor of dedicated named records/structs.
  - Three paths to obviousness: reduce needed info (abstraction), reuse reader expectations (conventions), and surface remaining info explicitly (names + comments).

### Theoretical Foundation

Chapter 18 synthesizes the entire clarity arc into one crisp criterion: obviousness is an information problem. Code feels non-obvious whenever the reader lacks a critical fact required to predict its behavior—whether that fact is what `result.getKey()` represents in a generic `Pair`, what concrete `List` implementation backs a field's performance/concurrency semantics, when an event callback fires, or why `main()` returning does not terminate the process.

From this follows Principle #14: software must be designed for ease of reading, not ease of writing. Spending two extra minutes to define a dedicated return type `ElectionResult { currentTerm, voteGranted }` instead of returning `Pair<Integer, Boolean>`, or structuring method blocks with clean whitespace and phase comments, pays back every single time a human or AI reads that code over the next five years.

Ousterhout closes with a crisp three-part formula for making any code obvious: (1) reduce the information required via clean abstractions and fewer special cases; (2) leverage information readers already know by honoring conventions and standard expectations; and (3) present every remaining essential fact right where the reader looks using precise names and strategic comments.

### Principles & Heuristics

- **Design for Ease of Reading, Not Ease of Writing:** Spend extra authoring effort on dedicated named structs, clear whitespace, matching types, and expectation-flagging comments so first-time readers understand the code on a quick scan. *(Code is written once and read hundreds of times; writer shortcuts like generic Pairs impose a permanent comprehension tax.)*

### Worked Practical Examples

#### Eliminating Generic `Pair`, Event-Handler Mystery & Hidden Background Threads

- **Scenario:** A distributed Raft client returns `Pair<Integer, Boolean>`, registers an undocumented `onFailed()` callback, and exits `main()` while hidden daemon threads keep running.
- **Implementation:** Replace `Pair` with a dedicated `VoteResponse` record, document the callback's thread & invocation trigger, and explicitly comment why `main()` does not exit.

```text
// BEFORE: Generic container + hidden threads + cryptic callback
Pair<Integer, Boolean> res = requestVote();
if (res.getValue()) { updateTerm(res.getKey()); } // What is key? What is value?!

// AFTER: Dedicated struct + explicit callback trigger + expectation note
record VoteResponse(int currentTerm, boolean voteGranted) {}
VoteResponse res = requestVote();
if (res.voteGranted()) { updateTerm(res.currentTerm()); } // Instantly obvious!

/** Invoked on the transport dispatch thread when a network error aborts an RPC. */
void onRpcFailed(RpcError err) { ... }

public static void main(String[] args) {
  new RaftClient(myAddress, serverAddresses);
  // Note: RaftClient spawns non-daemon worker threads; the app keeps running after main() returns.
}
```

- **Outcome:** Every non-obvious behavior becomes crystal clear on a quick read, eliminating subtle bugs during future maintenance.

### How to Apply

1. Replace every generic `Pair`, `Triple`, or positional tuple return value with a named struct/record/interface.
2. Add blank lines and concise phase comments to divide multi-step methods into visual paragraphs, and format docstrings/operators with clean whitespace.
3. For every event handler/callback, document WHEN and ON WHICH THREAD it is invoked.
4. Whenever code violates normal expectations (background threads outliving `main()`, surprising mutation, non-blocking async start), flag it with an explicit comment at the call site and constructor.

- **Where to use:** All production codebases—especially event-driven systems, async/concurrent services, multi-value return functions, and public libraries.
- **When to avoid:** In interfaces/public parameters where callers intentionally pass any `List` implementation, abstract supertype parameters remain appropriate (Ousterhout's declaration/allocation caution applies specifically to private fields/locals whose concrete implementation determines internal behavior).
- **Verification check:** Zero `Pair`/`Tuple` generic return containers exist in new code, every callback documents its trigger/thread, and a peer reviewer understands the PR on first read without asking clarifying questions.

### Engineering Trade-Offs

- **Dedicated named return struct vs. quick tuple/Pair?** Tuples save 20 seconds when writing and waste hours across future readers deciphering positional indices. Always define a dedicated named type unless inside a tiny 3-line private scope.
- **Event-driven callbacks vs. synchronous/async-await linear control flow?** Event-driven architectures can deliver high scalability and loose coupling, but they always sacrifice linear readability; prefer linear `async/await` where possible, and heavily document event handlers when callbacks are required.

### Anti-Patterns & AI-Era Traps

- Returning `Pair<A, B>` or `[boolean, number, string]` tuples from public or cross-module functions.
- Squeezing code and parameter docs together with zero blank lines or operator spacing.
- Spawning hidden background threads or mutating global state inside a constructor without documenting the surprise.
- AI-coding trap: LLMs frequently return ad-hoc tuples/generic maps or write terse clever one-liners optimized for token brevity rather than human readability.

### Big-Picture Connections

- **pragmatic-programmer** (Principle of Least Astonishment & readability): Ousterhout's 'don't violate reader expectations' (like RaftClient's background threads) directly reinforces the classic Principle of Least Astonishment in Pragmatic Programmer.
- **fundamentos-arq** (Event-Driven Architecture complexity & observability): Ousterhout's warning that event-driven indirect invocation obscures control flow at the code level mirrors Richards & Ford's analysis of debugging and flow-tracking challenges in Event-Driven Architecture.

