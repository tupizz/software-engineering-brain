# WELC Chapter 17: My Application Has No Structure

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 215–226 (PDF 238–249)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch17-application-no-structure
- **Ledger Coverage:** 3 extracted, 0 merged, 0 skipped (3/3 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Long-lived systems sprawl until developers only know recent 'hack points' and either hit a rewrite crisis or limp along slowly for years. Because an ivory-tower architect detached from day-to-day code inevitably diverges from reality, every developer touching the code must share a living grasp of the architecture. Three team practices keep architecture alive continuously: (1) Telling the Story of the System in 2–3 core concepts (using deliberate simplifications as a compass for where new features belong); (2) Naked CRC using blank index cards for instances and overlapping stacks for collections; and (3) Conversation Scrutiny—turning recurring spoken domain concepts like `LockingPolicy` into real code abstractions because design is never 'over'.

## §17.1 · Why Architecture Degrades ('Hack Points' & Ivory-Tower Architects) and Telling the Story of the System (JUnit Case Study) (pp. 215–220)

> **Plain idea:** When nobody shares the big picture, developers stuff new features into recent 'hack points'—and assigning a detached architect fails because code and slides diverge. In a 20-person team where only 3 know the architecture, 17 make blind mistakes! Practice 'Telling the Story of the System' with at least two people: explain the entire architecture in a few sentences using just 2–3 core concepts (like JUnit's `Test` and `TestResult`), consciously noticing the 'lies of simplification'—then prefer feature designs that make the brief story feel like less of a lie.

**Sprawl, 'Hack Points', 3 Obstacles & Shared Architecture (pp. 215–216):** Over years of schedule pressure, developers forget where features belong and gravitate to familiar **'hack points'**, leading either to crisis ('rearchitect or rewrite?') or silent multi-year drag. **Three obstacles block architectural awareness (p. 215):** (1) the system is so complex it takes too long to grasp the big picture; (2) it is so complex there *is* no big picture; (3) the team is stuck in reactive emergency firefighting. Assigning a traditional architect fails unless the architect works in the code day to day—otherwise either code drifts from the diagram or the diagram falls behind evolving reality. **'The brutal truth is that architecture is too important to be left exclusively to a few people' (p. 216):** on a team of 20 where only 3 know the architecture, those 3 burn out policing the other 17 or the 17 make costly mistakes! (Also references **Serge Demeyer, Stephane Ducasse, and Oscar M. Nierstrasz, *Object-Oriented Reengineering Patterns*, Morgan Kaufmann, 2002**.)

**Telling the Story of the System (pp. 216–217):** Needs **at least two people**. Person A asks, *'What is the architecture of the system?'* Person B explains it in just a few sentences using only **2–3 core concepts** as if A knows nothing, then layers the next most important ideas. Explaining so concisely forces simplification that feels like 'lying' (e.g., saying *'The gateway gets rule sets from the active database'* while omitting the current working set)—**yet those 'lies' are gold**: they reveal ideal design vs. pragmatic expediencies, create a team roadmap, and act as a decision test: prefer changes that **make the brief story feel like less of a lie!** **Naming the Mental Operation — Abstraction (p. 219):** Feathers explicitly points out that stripping away detail to communicate a brief view of a system is really **abstraction**—and practicing it often reveals valuable new abstractions inside the codebase.

**Worked JUnit Story & Feature-Placement Test (pp. 217–220):** Feathers tells JUnit's core story in two concepts: **`Test`** and **`TestResult`** (users create tests, pass a `TestResult`, failed tests notify `TestResult`, users query failures). He catalogs **5 deliberate simplifications (p. 218)**: (1) many other classes exist; (2) tests are created via reflection; (3) `Test` is an interface implemented by `TestCase`; (4) listeners are notified rather than polled; (5) tests report counts + **errors** (unchecked runtime problems) vs. **failures** (failed assertions). Layer 2 adds **`TestSuite`** (with 2 simplifications: reflection creation + `Test` passing itself to `TestResult`, which calls back to execute—note how the simple story matches JUnit's earlier simpler design!). Layer 3 explains `TestCase` subclassing and `test*` methods. **Architectural decision test (pp. 219–220):** Adding a feature to report tests that execute **zero assertions** offers two choices: (A) adding `buildUsageReport()` onto `TestCase` creates a **bolder lie of omission** (dumping reporting onto `TestCase`), whereas (B) having `TestCase` report assertion counts to `TestResult` and registering a report-builder listener cleanly generalizes the core story—proving Option B aligns with JUnit's architecture! **Simplification Hints for Other xUnit Designs (p. 218):** Noticing JUnit's story simplifications shows how other xUnit frameworks simplify their designs—specifically: (a) **making `Test` a concrete class and dropping `TestCase`**, and (b) **merging errors and failures** together for uniform reporting.

### Principle: Keep Architecture Alive Across the Whole Team by Telling a 2–3 Concept System Story and Steering Changes Toward It
- **Rule:** Regularly explain your system's architecture in a few sentences of 2–3 core concepts with teammates; catalog the simplifications explicitly, and choose feature designs that shrink—rather than widen—those lies of omission.
- **Rationale:** Shared mental models amplify team intelligence across all 20 developers instead of bottlenecking on 3 architects, and brief stories expose architectural misfits immediately.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Identifies 'hack points', the 3 obstacles to architectural awareness, the ivory-tower architect divergence problem, the 20-vs-3 team math, and Demeyer/Ducasse/Nierstrasz (2002) (pp. 215–216).
- Defines 'Telling the Story of the System' (at least 2 people, 2–3 concepts, 'lies' revealing simplifications) and walks through the 3-layer JUnit story (5 + 2 simplifications, errors vs. failures) (pp. 216–219).
- Evaluates adding a zero-assertion test report to JUnit (`TestCase.buildUsageReport` bolder lie vs. `TestResult` assertion count + listener) (pp. 219–220).
- Notes that JUnit's simplifications hint at how other xUnit frameworks simplify design: making `Test` a concrete class and dropping `TestCase`, and merging errors and failures for uniform reporting (p. 218).
- Explicitly identifies stripping away detail to communicate a brief system view as **abstraction** (which often reveals new abstractions) (p. 219).

**What we infer:**
- Comparing how two senior engineers on the same team tell the 3-sentence story immediately surfaces hidden architectural disagreements before they turn into conflicting PRs.

*The blueprint summarizes Feathers' exact JUnit zero-assertion report architectural decision from pp. 217–220.*

### Worked Example (Created): Using JUnit's 2-Concept Story (`Test` & `TestResult`) to Judge Where a New Feature Belongs (pp. 217–220)
- **Scenario:** Adding a report of JUnit tests that execute zero assertions: put `buildUsageReport()` on `TestCase`, or emit assertion counts to `TestResult` with a listener?
- **Implementation:** Test both options against the core 2-concept story ('Tests run and tell TestResult what happened'). Putting reporting on `TestCase` injects an unmentioned alien responsibility (bolder lie); reporting assertion counts to `TestResult` + registering a report listener generalizes the core story cleanly.

```text
Core Story: Test runs --> reports run info --> TestResult --> notifies Listeners
  Option A (REJECT): TestCase.buildUsageReport()   => Bolder lie (new reporting role on TestCase!)
  Option B (ACCEPT): Test reports assertion count -> TestResult -> ReportListener (fits core story!)
```

- **Outcome:** Guides new features cleanly into existing abstractions without needing a 200-page architecture document.

### How to Apply
1. Pair two teammates and ask: 'What is the architecture of this system?'—constrain the first answer to 2–3 concepts in a few sentences.
2. Explicitly list every simplification ('lie') omitted from that brief summary to expose technical debt vs. core abstractions.
3. Before implementing a new feature, test candidate designs against the brief story and pick the design that makes the story more truthful.
- **Where to use:** Sprawling multi-year legacy systems, onboarding new engineers, or design reviews deciding where a feature belongs.
- **When NOT to use:** Do not treat the brief story as a rigid dogma that denies real pragmatism—use it as a compass to spot unnecessary drift.
- **Verification:** Every developer on the team can articulate the core 2–3 concept story and name how their current feature fits it.

### Trade-Offs & Common Mistakes
- **2–3 concept oral story vs. exhaustive architecture blueprint?** Exhaustive blueprints rot rapidly and only 3 people read them; a 3-sentence oral story stays alive in daily conversations and scales across all 20 engineers.
- [Anti-pattern] Isolating an 'architect' away from daily coding so their mental model diverges from the real codebase.
- [Anti-pattern] Adding every new feature at the most recent 'hack point' because nobody knows the system's story.

### Links
- [relates-to] **fundamentals-of-software-architecture-2e/architecture-thinking**: Reinforces FSA2's warning against ivory-tower architects: maintaining coding proximity and team-wide architectural ownership prevents diagram-code divergence.

- **Search terms:** hack points 3 obstacles architectural awareness ivory tower architect team of 20 vs 3 Object-Oriented Reengineering Patterns Demeyer Ducasse Nierstrasz Telling the Story of the System JUnit Test TestResult TestCase TestSuite errors vs failures buildUsageReport

---

## §17.2 · Naked CRC (Blank-Card Spatial Storytelling, Online Voting Walkthrough & 2 Guidelines) and Conversation Scrutiny (`LockingPolicy` & 'Design Is Never Over') (pp. 220–225)

> **Plain idea:** Born from Ward Cunningham & Kent Beck's 1980s Hypercard-inspired CRC cards and refined by Ron Jeffries, Naked CRC uses BLANK index cards (nothing written!) moved and pointed at on a table to make dynamic object collaborations tangible and memorable—following just two rules: (1) cards represent instances, not classes; (2) overlap cards to show collections. Alongside it, Conversation Scrutiny listens to how teammates actually talk about code: when experienced developers discuss a 'locking policy' while writing inline array-counting code, turn that spoken concept into a real `LockingPolicy` class—because believing 'design is over' is the surest way to make legacy code worse.

**From CRC to Naked CRC (pp. 220–223):** Procedural programmers encountering OO diagrams ask *'Where's `main()`?'* In the 1980s, **Ward Cunningham and Kent Beck** (inspired by **Hypercard**) invented **CRC cards** (Class, Responsibility, Collaborations) to make objects tangible. Later, UML consolidation led many teams into the fallacy that notation equals a method ('draw tons of UML, then code'). **Ron Jeffries** showed Feathers a far more vivid, memorable team technique dubbed **Naked CRC**: use **blank index cards** (or any handy objects) with **nothing written on them**, laying them on a table, pointing, and using hand motion and spatial position to narrate runtime collaboration! Feathers walks through a **real-time online voting system** (pp. 221–223): a client session card with 2 overlapping incoming/outgoing connection cards on the left; server session cards (each with 2 overlapping connections) on the right; a vote manager card above them; hand motions tracing vote -> acknowledgment -> recording -> broadcast count updates. **The 2 Exact Guidelines of Naked CRC (p. 223):**
1. **Cards represent instances, not classes.**
2. **Overlap cards to show a collection of them.**

**Conversation Scrutiny & The `LockingPolicy` Story (pp. 224–225):** Huge 1,000-line procedural classes have a mesmerizing gravity: *'they seem to beg for more.'* Even an experienced team working on multi-threaded deadlock prevention (enforcing ordered lock/unlock via counts in arrays) kept talking aloud about their **'locking policy'** while writing raw inline array-bumping code—until Feathers interrupted: *'Wait, we're talking about a locking policy, right? Why don't we create a class called `LockingPolicy` and maintain the counts in there?'*

**Aligning Spoken Concepts with Code & 'Design Is Never Over' (pp. 224–225):** Whenever spoken design vocabulary diverges from code abstractions, either (a) the code hasn't been allowed to adapt to the team's understanding, or (b) the team needs to rethink its understanding. Feathers closes Chapter 17 with a lasting maxim (pp. 224–225): **'Design is design, regardless of when it happens in the development cycle. One of the worst mistakes a team can make is to feel that design is over at some point in development.'** Stopping design while continuing to change code guarantees bloated classes and accelerating legacy decay.

### Principle: Make Runtime Interactions Tangible via Naked CRC and Harvest Recurring Spoken Concepts Directly Into Code Classes
- **Rule:** Walk through complex runtime flows with blank instance cards (overlapping stacks for collections) and pause whenever teammates repeatedly name a concept (`LockingPolicy`) that has no class in the code—treating every change as ongoing design.
- **Rationale:** Motion and spatial layout encode dynamic collaboration far better than static diagrams, and harvesting spoken concepts breaks the gravitational pull of giant procedural classes.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Traces CRC history (Ward Cunningham, Kent Beck, Hypercard, UML consolidation) and credits Ron Jeffries for showing Naked CRC (pp. 220–221).
- Walks through the online voting system Naked CRC tabletop session and gives the exact 2 Naked CRC guidelines (cards = instances, overlap = collection) (pp. 221–223).
- Recounts the multi-threaded deadlock / `LockingPolicy` inline-array anecdote and states 'Design is design, regardless of when it happens in the development cycle' (pp. 224–225).

**What we infer:**
- Because Naked CRC cards carry zero written text, participants cannot hide behind diagramming jargon and must keep the mental model simple enough to point to fluently.

*The blueprint reproduces Feathers' exact online voting Naked CRC tabletop layout (pp. 221–223) and `LockingPolicy` Conversation Scrutiny pivot (p. 224).*

### Worked Example (Created): Online Voting Tabletop Naked CRC & Turning Spoken 'Locking Policy' Into `LockingPolicy` (pp. 221–224)
- **Scenario:** Explaining a distributed client-server voting protocol verbally causes confusion, while a separate team discussing a 'locking policy' starts coding raw array counters inline.
- **Implementation:** Lay blank cards on a table: Client Session + 2 overlapping Connection cards (left), multiple Server Session + 2 Connection stacks (right), Vote Manager above—using hand gestures to trace vote -> ack -> record -> broadcast. During coding, listen for repeated nouns ('locking policy') and immediately introduce a real `LockingPolicy` class.

```text
Naked CRC Tabletop (blank cards = instances; overlapped = collections):
  [ClientSession] (2 overlapped conns)  <--- vote / ack --->  [VoteManager]
                                                                |  broadcast
                                                                v
                                                    [ServerSession #1 + 2 conns]
                                                    [ServerSession #2 + 2 conns]

Conversation Scrutiny: 'We need a locking policy' != raw array bumps inline => class LockingPolicy!
```

- **Outcome:** Builds lasting team intuition for dynamic architecture and stops legacy procedural bloat before new lines are even written.

### How to Apply
1. Keep a stack of blank index cards (or sticky notes) on team tables; use Naked CRC whenever walking through multi-object runtime flows (1 card = 1 instance, overlap = collection).
2. During design/pairing discussions, listen actively for domain nouns ('locking policy', 'retry budget') that appear in speech but not in code.
3. Resist the gravitational pull of 1,000-line classes: create a focused class for that spoken concept immediately rather than bolting inline arrays onto the monolith.
- **Where to use:** Explaining concurrent/distributed flows, onboarding teammates, and pairing on complex changes in giant legacy classes.
- **When NOT to use:** Do not write text all over Naked CRC cards or turn the session into static class-hierarchy taxonomy—keep focus on dynamic instance collaborations.
- **Verification:** Teammates can replay the runtime flow spatially on the table, and key spoken nouns from the design conversation appear as explicit classes/methods in the PR.

### Trade-Offs & Common Mistakes
- **Naked CRC blank cards vs. static UML sequence/class diagrams?** Naked CRC excels at live interactive explanation and memory retention (zero notation friction); static UML is better when you need an asynchronous written artifact for remote/future readers.
- [Anti-pattern] Believing 'design is over' once an application enters maintenance mode, forcing all new logic into existing monster classes.
- [Anti-pattern] Using Naked CRC cards to represent static classes instead of runtime instances.

### Links
- [complements] **legacy-code/adding-a-feature-tdd-difference**: Pairs naturally with Chapter 8's Rename Class insight (`MailingConfiguration` -> `MailingList`): both align spoken domain concepts directly with code names.

- **Search terms:** Naked CRC Ward Cunningham Kent Beck Hypercard Ron Jeffries blank index cards online voting system client session server session vote manager instances not classes overlap cards collection Conversation Scrutiny LockingPolicy deadlock design is never over

---

## All 0 Inspected Figures (Original Redraws)
