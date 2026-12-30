# Reference Chapters for `taming-god-classes-monster-methods`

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

## Ch. 17: My Application Has No Structure

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 215–226
- **Focus:** Shared Architecture & Mental Models
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#no-structure-system-story

> **Core idea:** Architecture degrades whenever only a few people hold the big picture or a team believes 'design is over'; keep architectural awareness alive across the entire team through Telling the Story of the System, Naked CRC, and Conversation Scrutiny.

### Section-by-Section Map

- **17.1 · Telling the Story of the System:** Architecture is too important to leave solely to ivory-tower architects detached from the code; every developer touching the system must share a crisp mental roadmap. In 'Telling the Story of the System', two or more teammates explain the entire architecture in just a few sentences (e.g., JUnit explained simply via `Test` and `TestResult`), deliberately simplifying away messy exceptions. Notice the feeling that the simple story 'feels like a lie'—listing those simplifications reveals exact expediencies and provides a north star: when weighing future changes, choose options that make the simple story feel like LESS of a lie.
  - Every engineer touching the codebase—not just 2 or 3 architects—must share the architectural big picture.
  - Telling the story in 3–5 sentences forces prioritization of core concepts; listing where the story 'lies' exposes architectural debt.
  - Use the simple story as a compass for everyday PR decisions.
- **17.2 · Naked CRC & Conversation Scrutiny:** Naked CRC strips classic Class-Responsibility-Collaborator cards down to blank index cards moved physically across a table to enact scenarios—following just two rules: (1) cards represent runtime instances, not classes, and (2) overlap cards to represent collections. Motion and spatial positioning make complex collaborations memorable without bogging down in writing text on cards. Conversation Scrutiny urges teams to listen closely to the nouns and concepts they naturally speak when discussing fixes (e.g., talking about a 'locking policy' while starting to hack raw array counters inline): when team vocabulary and code concepts diverge, create the missing abstraction (`LockingPolicy`) because design is NEVER 'over'.
  - Naked CRC rules: (1) blank cards = instances (not classes); (2) overlapped cards = collections.
  - Conversation Scrutiny: listen for recurring domain nouns in design chats (like 'LockingPolicy') and promote them into real code abstractions.
  - Fatal legacy trap: believing 'design is over'—every feature then gets crammed into familiar 'hack points'.

### Theoretical Foundation

Architectural erosion is as much a social-cognitive failure as a technical one. When a codebase grows beyond one person's memory and teams operate in firefighting mode, new engineers only learn the 'hack points'—places where prior patches were jammed in—so every new feature makes the sprawl worse.

Telling the Story, Naked CRC, and Conversation Scrutiny work because they continuously align the team's shared mental model with the code's actual abstractions, turning architecture from a stale slide deck into a living daily practice.

### Principles & Heuristics

- **Design Is Never Over:** Continuously introduce clean domain abstractions whenever team conversations name concepts missing from the code. *(Treating design as finished guarantees every future change degrades existing classes into sprawling procedural hack points.)*

### Worked Practical Examples

#### Applying Conversation Scrutiny to Turn Array Counters into a LockingPolicy Class

- **Scenario:** During a multithreading deadlock fix, three engineers repeatedly discuss 'our resource locking policy' while beginning to scatter integer lock-order counters across a 1,000-line legacy coordinator.
- **Implementation:** Pause and apply Conversation Scrutiny: elevate the spoken noun directly into a tested `LockingPolicy` class with expressive methods (`acquireInOrder`, `releaseAll`) instead of adding raw array bookkeeping inline.

```text
// Conversation: "We need a locking policy that enforces canonical lock ordering."
// Instead of inline int[] lockCounts inside LegacyCoordinator:
class LockingPolicy {
    void acquireInCanonicalOrder(List<ResourceId> ids) { /* sorted lock acquisition */ }
    void releaseAll() { /* reverse unlock */ }
}
// Now code vocabulary == team conversation vocabulary!
```

- **Outcome:** Deadlock prevention becomes unit-testable in isolation and immediately understandable to every engineer on the team.

### How to Apply

1. Schedule a 20-minute 'Tell the Story of the System' session with your team: explain the core architecture in <=5 sentences.
2. Write down every 'lie' (simplification/exception) required to tell that short story—this is your prioritized architectural simplification backlog.
3. Use Naked CRC (blank cards = instances, overlapped = collections) when walking through tricky runtime interactions.
4. During design chats and PR reviews, practice Conversation Scrutiny: flag recurring spoken concepts that have no corresponding class/module in code.

- **Where to use:** Sprawling legacy monoliths with high onboarding friction, architectural drift, or siloed tribal knowledge.
- **When to avoid:** Avoid turning Storytelling or Naked CRC into multi-week documentation ceremonies; keep sessions informal, tactile, and 15–30 minutes long.
- **Verification check:** Any two engineers on the team can independently tell the same 5-sentence system story and point to matching abstractions in the codebase.

### Engineering Trade-Offs

- **Dedicated ivory-tower architect vs. distributed team-wide architectural literacy?** An architect detached from daily code drifts out of sync with reality rapidly. Having an architect who works hands-on alongside developers and actively cultivates shared system stories multiplies team-wide judgment.
- **Telling a simplified story ('white lie') vs. documenting every exception exhaustively?** Exhaustive diagrams bury the essential structure under accidental complexity. Starting with a radical 5-sentence simplification and then explicitly enumerating exceptions exposes what is core vs. what is historical accidental debt.

### Anti-Patterns & AI-Era Traps

- Always adding new features to familiar 'hack points' because nobody knows where abstractions belong.
- LLM Trap: Letting an AI agent append new helpers into `utils.ts` or `LegacyManager` without telling it the 5-sentence system story (e.g., via `AGENTS.md` / `ARCHITECTURE.md`) so it reinforces architectural decay.

### Big-Picture Connections

- **fundamentos-arq** (Architectural Communication, ADRs & Team Alignment): Telling the Story of the System complements Richards & Ford's emphasis on lightweight ADRs and hands-on architects who stay close to implementation.

---

## Ch. 20: This Class Is Too Big and I Don't Want It to Get Any Bigger

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 245–268
- **Focus:** SRP, Feature Sketches & ISP
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#big-class-responsibilities

> **Core idea:** Stop god classes from growing further via Sprout Class/Method, uncover hidden responsibilities using six concrete heuristics—especially Feature Sketches and Interface Segregation (ISP)—and extract classes conservatively without falling for inheritance/shadowing traps.

### Section-by-Section Map

- **20.1 · Why Big Classes Hurt & The Single-Responsibility Principle (SRP):** Big classes inflict three compounding costs: cognitive confusion (50–60 methods and dozens of instance variables obscure impact), task-scheduling thrashing (multiple developers colliding on the same file in the same sprint), and testing pain (over-encapsulation causes internal logic to rot). The first line of defense is Sprout Class/Sprout Method to stop the bleeding; the real cure is applying Robert C. Martin's Single-Responsibility Principle (every class should have one purpose and one reason to change), recognizing both interface-level SRP violations and implementation-level SRP violations.
  - Big classes cause confusion, merge thrashing, and untestable internal rot.
  - Sprout Class prevents god classes from growing bigger today while setting up extraction tomorrow.
  - Fix implementation-level SRP first (delegating from the big class as a facade), then tackle interface-level SRP via Interface Segregation (ISP).
- **20.2 · Six Heuristics for Seeing Responsibilities & Feature Sketches:** Feathers provides six actionable heuristics to discover responsibilities already hiding inside a big class: (#1) Group Methods by similar names/prefixes (great on team posters), (#2) Look at Hidden (private/protected) Methods—many private helpers signal another class dying to get out, (#3) Look for Decisions That Can Change (hard-coded DB/UI/protocol choices), (#4) Look for Internal Relationships via Feature Sketches (draw variables and methods as circles with arrows pointing FROM caller TO used field/method—the reverse of Effect Sketches—to expose natural clusters like `FeeCalculator` inside `Reservation`), (#5) Look for the Primary Responsibility in one sentence (separating facade delegation from client-specific ISP interfaces on `ScheduledJob`), and (#6) When All Else Fails, Do Scratch Refactoring.
  - Feature Sketches draw arrows from method -> used variable/method (reverse of Effect Sketches), visually revealing cohesive clusters connected by narrow pinch points.
  - Interface Segregation Principle (ISP): split a huge class's public surface into client-specific interfaces (e.g., `JobController` on `ScheduledJob`) so clients stop depending on methods they never call.
  - Six heuristics turn 'where do I split this god class?' from guesswork into a repeatable team exercise.
- **20.3 · Safe Pre-Test Class Extraction & Avoiding Overambition After Extract Class:** Extracting a class without tests carries two deadly inheritance hazards: moving an overriding method silently redirects callers to the superclass method, and moving a shadowed variable silently exposes a same-named superclass field (so NEVER rely blindly on Lean on the Compiler for shadowed fields—text-search the class and subclasses!). Feathers gives a conservative 7-step protocol using a temporary `MOVING` prefix on extracted methods so name clashes never occur before moving them into the new class. Finally, After Extract Class, avoid overambitious big-bang rewrites: keep the working system healthy by nudging structure incrementally in a better direction.
  - Beware variable shadowing and method overrides when extracting classes without tests—search superclasses/subclasses explicitly.
  - Use a temporary `MOVING` prefix and pair programming when extracting from complex untested classes.
  - Do not let a scratch refactoring blueprint seduce you into an overambitious rewrite; move step by step.

### Theoretical Foundation

The contrast between Effect Sketches (Chapter 11) and Feature Sketches (Chapter 20) is pure gold: Effect Sketches trace impact forward (variable -> affected method) to choose test points, whereas Feature Sketches trace usage backward (method -> used field/method) to reveal cohesive internal sub-classes waiting to be extracted.

Separating implementation-level SRP from interface-level SRP gives teams a two-stage migration path for giant classes like `ScheduledJob`: first delegate internally to extracted collaborators (`JobPool`, `ScheduledJobView`, `ResourceAcquisition`, `JobController`) without breaking a single client; second, introduce client-specific ISP interfaces (`<<interface>> JobController`) and gradually migrate callers off the bloated facade.

### Principles & Heuristics

- **Decompose God Classes in Two Stages: Internal Delegation First, ISP Interfaces Second:** First keep the big class as a facade delegating to newly extracted cohesive classes; only later segregate its public interface with client-specific ISP interfaces as callers are tested. *(Preserves caller stability during extraction while immediately reducing internal implementation complexity and unlocking isolated unit tests.)*

### Inspected Diagrams & Visual Models

#### Figures 20.6–20.10 (p. 278) — Feature Sketch of Reservation Revealing the FeeCalculator Extraction

- **What it shows:** A five-figure visual sequence (PDF pp. 278–282): Fig 20.6 draws every field (`duration`, `dailyRate`, `date`, `customer`, `fees`) and method (`extend`, `extendForWeek`, `getPrincipalFee`, `getTotalFee`, `getAdditionalFees`, `addFee`) with usage arrows. Figs 20.7 & 20.9 circle two clean clusters connected by a single crossing arrow (`getTotalFee -> getPrincipalFee`). Fig 20.10 extracts `FeeCalculator` (+addFee, +getTotalFee, -getAdditionalFee) while `Reservation` keeps core schedule fields and passes `baseFee` in.
- **Key insight:** Drawing a 5-minute Feature Sketch reveals that flipping which cluster you extract (`FeeCalculator` instead of trying to rename `Reservation`) turns a tangled class into a clean one-way delegation.

```text
FEATURE SKETCH (Figs 20.6 & 20.9 — arrows mean 'uses'):
  +---------------------------------------+       +----------------------------+
  | Cluster A: Reservation Core           |       | Cluster B: FeeCalculator   |
  |  extend -> duration                   |       |  addFee -> fees            |
  |  extendForWeek -> date,dailyRate,cust |       |  getAdditionalFees -> fees |
  |  getPrincipalFee -> dur,rate,cust     |<------|  getTotalFee -> addFees    |
  +---------------------------------------+  1    +----------------------------+
                                          crossing!
RESULT (Fig 20.10): [Reservation] --passes baseFee--> [FeeCalculator]
```

#### Figures 20.12–20.14 (p. 285) — Breaking ScheduledJob via Internal Delegation & Interface Segregation (ISP)

- **What it shows:** Three UML diagrams (PDF pp. 285–287): Fig 20.12 shows bloated `ScheduledJob` delegating internally to `JobPool`, `ScheduledJobView`, `ResourceAcquisition`, and `JobController` (fixing implementation-level SRP). Fig 20.13 introduces client-specific `<<interface>> JobController` (`run`, `pause`, `resume`, `isRunning`) implemented by `ScheduledJob` (ISP). Fig 20.14 moves control logic out into `StandardJobController implements JobController`, whittling those methods completely off `ScheduledJob`.
- **Key insight:** Combining internal facade delegation with ISP interfaces lets you shrink a god class's public API incrementally without breaking unrelated clients.

```text
Stage 1 (Fig 20.12): [ScheduledJob (Facade)] ---> [JobPool], [ScheduledJobView], [ResourceAcquisition], [JobController]
Stage 2 (Fig 20.13): <<interface>> JobController <---implements--- [ScheduledJob]
Stage 3 (Fig 20.14): <<interface>> JobController <---implements--- [StandardJobController] ---> [ScheduledJob (slimmer!)]
```

### Worked Practical Examples

#### Extracting FeeCalculator from Reservation After Feature Sketching

- **Scenario:** `Reservation` handles both rental duration/extension rules AND fee rider accumulation/total calculation.
- **Implementation:** Keep `getPrincipalFee()` on `Reservation` (since it depends on `duration`, `dailyRate`, and `customer`), extract `fees`, `addFee()`, `getAdditionalFees()`, and `getTotalFee(baseFee)` into `FeeCalculator`, and delegate from `Reservation`.

```text
class FeeCalculator {
    private final List<FeeRider> fees = new ArrayList<>();
    void addFee(FeeRider rider) { fees.add(rider); }
    int getTotalFee(int baseFee) { return baseFee + getAdditionalFees(); }
    private int getAdditionalFees() { return fees.stream().mapToInt(FeeRider::getAmount).sum(); }
}
class Reservation {
    private final FeeCalculator calculator = new FeeCalculator();
    public void addFee(FeeRider fee) { calculator.addFee(fee); }
    public int getTotalFee() { return calculator.getTotalFee(getPrincipalFee()); }
}
```

- **Outcome:** `FeeCalculator` is immediately unit-testable in isolation without constructing `Customer` or `RentalCalendar`, and `Reservation` shrinks cleanly.

### How to Apply

1. Halt growth immediately: add new features to bloated classes via Sprout Class or Wrap Class.
2. Run Method Grouping and draw a 10-minute Feature Sketch (circles = fields/methods, arrows = uses) to spot natural clusters.
3. Circle the cluster with the fewest crossing lines and give it a crisp single-responsibility name.
4. Check superclasses/subclasses manually for shadowed fields or overridden methods before moving anything without tests.
5. Extract the class behind internal delegation first (fixing implementation SRP), then segregate client interfaces (ISP) as coverage grows.

- **Where to use:** God classes (500–5,000+ lines, 30+ methods, 15+ fields) experiencing frequent merge conflicts and slow testability.
- **When to avoid:** Do not split cohesive deep modules (as John Ousterhout warns) merely because they exceed an arbitrary line count if every method genuinely shares the same single responsibility and data.
- **Verification check:** You can describe each extracted class's responsibility in one clear sentence without 'and', and its unit tests instantiate cleanly without the parent god class.

### Engineering Trade-Offs

- **Keep the god class as a facade delegating internally vs. rewriting all callers to call extracted classes directly?** Internal delegation carries near-zero caller blast radius and immediately cleans up implementation SRP; updating all callers directly requires tests around every client and is better staged gradually via ISP interfaces.
- **Automated IDE Extract Class vs. manual `MOVING`-prefix extraction?** Use trusted IDE tooling when available (still verifying inheritance/shadowing); use the manual `MOVING`-prefix + pair review protocol whenever tooling is absent or unreliable.

### Anti-Patterns & AI-Era Traps

- Extracting classes without checking superclass field shadowing or virtual overrides, silently changing runtime dispatch.
- LLM Trap: Splitting a 1,000-line god class into 12 shallow micro-classes in a single untested PR, creating circular references and breaking subtle state invariants.

### Big-Picture Connections

- **philosophy-design** (Class Decomposition vs. Shallow-Class Proliferation): Feature Sketches balance Feathers' SRP extraction with Ousterhout's warning against shallow classes: circle cohesive clusters with minimal crossing arrows so extracted classes stay genuinely deep.

---

## Ch. 21: I'm Changing the Same Code All Over the Place

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 269–288
- **Focus:** Emergent Design via DRY
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#removing-code-duplication

> **Core idea:** Zealously removing small pockets of duplication step-by-step—making subtle differences uniform before extracting and pulling up shared behavior—causes orthogonal, Open/Closed abstractions to emerge naturally without big upfront rewrites.

### Section-by-Section Map

- **21.1 · Abbreviating & Unifying Similar Code Step-by-Step (Command Hierarchy):** Using Brian Button's classic Java networking example (`AddEmployeeCmd` and `LogonCommand` duplicating binary header, size calculation, null-terminated field serialization, and footer), Feathers demonstrates mechanical duplication removal under unit tests: introduce a common `Command` superclass, pull up shared constants (`header`, `footer`, `SIZE_LENGTH`, `CMD_BYTE_LENGTH`), extract `writeField()`, unify slightly differing variable names (`fields` list), and apply Template Method (`write()` calling `writeBody()`, `getSize()` calling `getBodySize()`, and abstract `getCommandChar()`).
  - Remove duplication incrementally in small, tested steps—no grand re-architecture required.
  - When two blocks are almost identical, first transform them to look identical (abbreviate/unify names and structures), then extract and pull up.
  - Remember the Normalized Hierarchy rule: make varying hooks (`getCommandChar()`) abstract in the superclass.
- **21.2 · Orthogonality ('Single Knobs') & The Open/Closed Principle:** The startling payoff of ruthless duplication removal is emergent design: concepts that never existed explicitly in the original code ('field', 'body', 'header', 'footer') crystallize into single-purpose methods—giving your system Orthogonality (one 'knob' per behavior: changing the field terminator from `0x00` to `0x01` touches exactly one line in `writeField()`). Naturally, the refactored design aligns with Bertrand Meyer's Open/Closed Principle: open for extension (new commands simply extend `Command` and populate `fields`) yet closed to modification.
  - Orthogonality = one single 'knob' to turn for each independent behavioral change.
  - Eliminating duplication mechanically causes clean abstractions and Open/Closed extensibility to emerge organically.

### Theoretical Foundation

Duplication is rarely 100% character-for-character copy-paste; it is usually structural similarity masked by slightly different variable names or ordering (`name`/`address`/`city` vs. `userName`/`passwd`). By iteratively making nearly identical code strictly identical—parameterizing the differences or moving fields into a uniform collection—you unlock clean extraction and pull-up refactorings without speculative upfront design.

Notice that Feathers is careful NOT to conflate accidental visual similarity with true conceptual duplication: pull up genuinely shared protocol mechanics (`writeField`, `getSize`, `write`) while keeping genuinely distinct variations parameterized.

### Principles & Heuristics

- **Make Nearly Identical Code Identical Before Extracting:** Normalize variable names, data structures, and statement ordering across duplicated blocks first, then extract the shared helper or pull up the template method under tests. *(Small, mechanical unifying steps preserve behavior continuously and reveal true domain abstractions like `fields` and `writeBody()`.)*

### Inspected Diagrams & Visual Models

#### Figure 21.5 (p. 306) — Command Hierarchy After Pulling Up Duplication (Template Method)

- **What it shows:** UML diagram (PDF p. 306) showing the final normalized `Command` superclass owning `-header`, `-footer`, `-SIZE_LENGTH`, `-CMD_BYTE_LENGTH`, `-fields: List`, abstract `#getCommandChar(): byte[]`, and shared `-writeField()`, `-writeBody()`, `-getFieldSize()`, `-getBodySize()`, `-getSize()`, `+write(OutputStream)`, with ultra-slim subclasses `AddEmployeeCmd` and `LoginCommand` only populating `fields` and returning their command byte.
- **Key insight:** Purely mechanical duplication removal distilled two copy-pasted networking classes into a textbook Open/Closed Template Method hierarchy where adding a third command takes 6 lines.

```text
                +-----------------------------------+
                |         {abstract} Command        |
                | - header, footer, fields : List   |
                | # getCommandChar() {abstract}     |
                | + write(OutputStream) [Template]  |
                | - writeField(), writeBody()       |
                | - getSize(), getBodySize()        |
                +-----------------------------------+
                                  ^
                   +--------------+--------------+
        +------------------+            +----------------+
        |  AddEmployeeCmd  |            |  LoginCommand  |
        | #getCommandChar()|            | #getCommandChar|
        +------------------+            +----------------+
```

### Worked Practical Examples

#### Eliminating Wire-Protocol Duplication into Single Orthogonal Knobs

- **Scenario:** Every command class repeats `outputStream.write(field.getBytes()); outputStream.write(0x00);` for each field and recalculates packet length manually.
- **Implementation:** Store fields in a `List<String> fields` on base `Command`, extract `writeField()` and `writeBody()`, and pull up `write()` and `getSize()`. Changing the terminator or adding a new command now touches a single place.

```text
abstract class Command {
    protected final List<String> fields = new ArrayList<>();
    protected abstract byte[] getCommandChar();
    public void write(OutputStream out) throws Exception {
        writeHeader(out); writeBody(out); writeFooter(out);
    }
    protected void writeField(OutputStream out, String f) throws Exception {
        out.write(f.getBytes()); out.write(0x00); // Single orthogonal knob!
    }
    protected void writeBody(OutputStream out) throws Exception {
        for (String f : fields) writeField(out, f);
    }
}
```

- **Outcome:** New protocol commands drop from ~50 error-prone lines to ~8 lines, and protocol framing changes require editing exactly one method.

### How to Apply

1. Ensure characterization or unit tests cover both duplicated areas before refactoring.
2. Align minor structural differences first (extract tiny helpers like `writeField()`, unify local names/collections).
3. Pull up identical constants and methods into a shared collaborator, utility, or normalized abstract base class.
4. Keep genuinely varying pieces parameterized via abstract hooks or strategy objects.
5. Re-run unit tests after every tiny extraction step.

- **Where to use:** Copy-pasted handlers, protocol serializers, CRUD controllers, or repeated business validation pipelines where every bug fix requires editing 5–10 files.
- **When to avoid:** Do not merge two code blocks that merely look syntactically similar today if they represent different domain policies destined to evolve independently (accidental duplication).
- **Verification check:** Verify that modifying one conceptual rule (e.g., field terminator byte) requires changing exactly one line across the codebase.

### Engineering Trade-Offs

- **Pull up duplication via Inheritance (Template Method) vs. Composition (shared Serializer/Formatter collaborator)?** Template Method is super fast and mechanical when classes already share a clear single taxonomy (`Command`). Composition is better when classes already inherit from different base classes or need multiple independent serialization formats.
- **Deduplicate immediately on the second occurrence vs. waiting for the Rule of Three?** For clear mechanical protocol duplication (same binary wire format), deduplicating on occurrence #2 pays off immediately. For evolving business rules whose common abstraction is still unclear, waiting for #3 avoids premature wrong abstractions.

### Anti-Patterns & AI-Era Traps

- Deduplicating unrelated domain rules into one bloated 'GodHelper' with 6 boolean flags just because their code looked visually similar.
- LLM Trap: Copy-pasting an existing 60-line command/handler class to add a new feature instead of pulling up the shared template method, multiplying the maintenance knobs.

### Big-Picture Connections

- **pragmatic-programmer** (DRY (Don't Repeat Yourself) & Orthogonality): Chapter 21 is a worked refactoring proof of Thomas & Hunt's DRY and Orthogonality principles—showing how mechanical deduplication produces single-purpose knobs.

---

## Ch. 22: I Need to Change a Monster Method and I Can't Write Tests for It

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 289–308
- **Focus:** Taming Monster Methods
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#monster-methods

> **Core idea:** Classify monster methods as Bulleted (sequential chunks) or Snarled (vertigo-inducing deep nesting), and dismantle them incrementally without breaking logic using automated extraction—or manually via Sensing Variables, Extract What You Know (low coupling count), Gleaning Dependencies, Break Out Method Object, and alternating Skeletonize vs. Find Sequences.

### Section-by-Section Map

- **22.1 · Varieties of Monsters: Bulleted vs. Snarled Methods:** Monster methods (hundreds or thousands of lines) generally blend two structural shapes: (1) Bulleted Methods—flat sequences of distinct chunks with modest indentation that look like a bulleted list (deceptively tricky only because temporary variables span across chunks), and (2) Snarled Methods—dominated by massive deeply nested conditionals and loops where trying to line up matching braces induces literal visual vertigo. With trustworthy automated Extract Method tooling, focus first on separating logic from untestable dependencies (e.g., extracting pure `CommoditySelectionPanel` logic away from Swing/UI widgets) before worrying about pretty names.
  - Bulleted methods = sequential sections with shared locals; lean toward Finding Sequences.
  - Snarled methods = deep vertigo-inducing nesting; lean toward Skeletonizing Methods.
  - With safe automated Extract Method, peel off logic away from UI/DB dependencies coarsely first, then refine under tests.
- **22.2 · The Manual Refactoring Challenge: Four Survival Techniques:** Without automated Extract Method tooling, manual extraction risks three silent bugs: forgetting to pass a variable (or accidentally shadowing an instance field), overriding a superclass method name, or messing up parameter/return types. Feathers provides four manual tactics: (1) Introduce Sensing Variable—temporarily add a field (e.g., `boolean nodeAdded`) to verify specific branches execute during refactoring, then delete it once done; (2) Extract What You Know—start with tiny 2–5 line chunks having the lowest Coupling Count (fewest variables entering/leaving the block); (3) Gleaning Dependencies—preserve/cover secondary core logic by extracting it while leaving ugly tangle around it; and (4) Break Out Method Object—move the entire monster method into its own class so local variables become inspectable instance fields for permanent tests.
  - Coupling Count = number of local variables entering + leaving a candidate block; extract blocks with coupling count 0 or 1 first!
  - Introduce Sensing Variable is temporary scaffolding deleted after extraction; Break Out Method Object yields permanent testable state.
  - Always check superclass method names before naming any manually extracted method.
- **22.3 · Extraction Strategy: Skeletonize vs. Find Sequences, Small Pieces & Redoing:** When extracting conditionals, you face a strategic choice: Skeletonize Methods (extract condition and body separately: `if (orderNeedsRecalculation(order)) recalculateOrder(...)`—exposing the control skeleton for later restructuring) vs. Find Sequences (extract condition AND body together into `recalculateOrder(...)`—exposing a clean linear narrative). Follow three golden rules: (1) Extract to the Current Class First (even with awkward names like `recalculateOrder` before moving to `Order`), (2) Extract Small Pieces first so hidden structure gradually emerges, and (3) Be Prepared to Redo Extractions—early extractions buy insight that reveals better cuts later.
  - Skeletonize reveals branching structure (best for Snarled methods); Find Sequences reveals pipeline stages (best for Bulleted methods).
  - Extract to the current class first—even with awkward names—to keep undo trivial before moving methods across classes.
  - Start with tiny safe pieces and never hesitate to inline and re-extract once clarity dawns.

### Theoretical Foundation

Trying to carve a 1,000-line monster method into five 'ideal' 200-line methods in one leap almost always introduces subtle bugs because hidden variable mutations and edge-case early returns hide inside deep nesting. Extracting tiny 3–10 line blocks with Coupling Count 0 or 1 gradually lowers cognitive clutter until the overarching skeleton or sequence becomes unmistakable.

Counting coupling (inputs + outputs) on printed listings or in an IDE turns intimidation into arithmetic: every 0-coupling or 1-coupling pocket you pull out reduces nesting depth and creates an immediate unit-testable seam.

### Principles & Heuristics

- **Extract Small, Lowest-Coupling Chunks to the Current Class First:** Attack monster methods by extracting tiny blocks with Coupling Count 0–1 into the current class first, accepting temporary names until the full control structure clears. *(Low-coupling micro-extractions minimize manual parameter/return errors and make reversing bad cuts trivial.)*

### Inspected Diagrams & Visual Models

#### Figures 22.1, 22.2 & 22.3 (p. 314) — Visual Silhouettes of Monster Methods: Bulleted vs. Simple Snarled vs. Very Snarled

- **What it shows:** Three side-by-side code-silhouette figures of `Reservation` methods (PDF pp. 314–316): Fig 22.1 shows a Bulleted method (`extend()`) stacked as clean vertical blocks (`switch`, `if`, DB lookup, `if/else`) with low indentation; Fig 22.2 shows a Simple Snarled method (`Reservation` constructor) wrapped in one giant `if` + `switch`; Fig 22.3 shows a Very Snarled method plunging 8 indentation levels deep (`while -> switch -> if -> if -> while -> if -> for -> if -> if -> if`) causing immediate visual vertigo.
- **Key insight:** Squinting at a method's indentation silhouette tells you your opening move in 2 seconds: Find Sequences for Bulleted silhouettes, Skeletonize + low-coupling inner extractions for Very Snarled silhouettes.

```text
Fig 22.1 BULLETED:          Fig 22.2 SIMPLE SNARL:      Fig 22.3 VERY SNARLED:
  [block 1: switch]           if (...) {                  while (...) {
  [block 2: waitlist]           switch (...) {              switch (...) {
  [block 3: lookup]               case A: ...                 if (...) {
  [block 4: extend]               case B: ...                   while (...) {
                                }                                 for (...) {
                              }                                     if (...) { // 8 levels deep!
-> Strategy: Find Sequences   -> Hybrid                   -> Strategy: Skeletonize + inner micro-extracts
```

### Worked Practical Examples

#### Temporary Sensing Variable vs. Skeletonize Extraction on a Snarled Method

- **Scenario:** Without automated Extract Method tooling, you must refactor a tangled `DOMBuilder.processNode()` method that appends nodes deep inside nested loops.
- **Implementation:** Temporarily add `boolean nodeAdded = false;` as a Sensing Variable on `DOMBuilder`, write a fast test proving the branch sets `nodeAdded = true`, manually extract the inner block safely, re-run tests, and then delete `nodeAdded` once the extracted method has direct tests.

```text
class DOMBuilder {
    boolean nodeAdded = false; // TEMPORARY Sensing Variable — delete after extraction!
    void processNode(XDOMNSnippet root, List childNodes) {
        if (root != null) {
            if (childNodes != null) { root.addNode(new XDOMNSnippet(childNodes)); nodeAdded = true; }
            root.addChild(XDOMNSnippet.NullSnippet);
        }
        // ... now verify branch execution in test, extract helper safely, then REMOVE nodeAdded!
    }
}
```

- **Outcome:** Branch execution is verified empirically during manual extraction, and zero scaffolding remains once the clean extracted helper is covered directly.

### How to Apply

1. Classify the monster's silhouette: Bulleted (flat chunks) vs. Snarled (deep nesting).
2. If trusted automated Extract Method exists, extract logic away from untestable UI/DB dependencies immediately.
3. If extracting manually without tests, count variable coupling on tiny inner blocks (aim for Coupling Count 0–1) or Introduce Sensing Variable / Break Out Method Object.
4. Choose Skeletonize (separate condition & body) for tangled control flow or Find Sequences (combined condition+body) for linear pipelines.
5. Extract to the current class first in tiny pieces, and re-inline/re-extract once the bigger design emerges.

- **Where to use:** 300–2,000+ line procedural methods, giant `switch`/nested-`if` state machines, and UI event handlers that cannot be unit-tested whole.
- **When to avoid:** When you only need a 5-line independent addition on a tight deadline—use Sprout Method instead of refactoring the entire monster today.
- **Verification check:** Every temporary Sensing Variable has been deleted before commit, maximum nesting depth has decreased, and each extracted helper has focused unit tests.

### Engineering Trade-Offs

- **Introduce Sensing Variable vs. Break Out Method Object?** Sensing Variables are tiny and fast for proving one or two tricky branches during manual extraction, but are temporary and must be removed. Break Out Method Object is more structural work upfront yet turns dozens of local variables into permanent, testable instance state.
- **Skeletonize Methods vs. Find Sequences?** Skeletonizing exposes conditional trees so you can simplify redundant predicates; Finding Sequences hides guard conditions inside step methods to reveal a clean high-level workflow. Alternate freely as you learn.

### Monster Method Disassembly Toolkit

| Technique | Target Situation | Automated Tool Needed? | Permanence |
| --- | --- | --- | --- |
| Introduce Sensing Variable | Verify branch execution during risky manual extraction | No | Temporary — delete right after tests cover extracted code |
| Extract What You Know (Low Coupling) | Carve tiny 0–1 coupling pockets out of deep nesting | Helpful, safe manually too | Permanent (can be re-sliced later) |
| Break Out Method Object | Monster with 15+ local variables shared across chunks | No (compiler-assisted) | Permanent new class with testable fields |
| Skeletonize vs. Find Sequences | Clarifying snarled conditionals vs. bulleted steps | Preferred (safe Extract Method) | Iterative — redo extractions as insight improves |

### Anti-Patterns & AI-Era Traps

- Leaving temporary Sensing Variables in production classes permanently, confusing future readers with dead state.
- LLM Trap: Asking an AI agent to 'refactor this 800-line monster method cleanly' without tests—the agent rewrites the entire control flow in one shot and silently alters loop/early-return semantics.

### Big-Picture Connections

- **philosophy-design** (Method Decomposition & Cognitive Load): Monster methods destroy readability via extreme cognitive load; Feathers' coupling-count and skeletonize heuristics give a safe path toward Ousterhout's clean, cohesive methods.

