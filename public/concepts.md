# Software Engineering Core Principles & Concepts

> 56 enduring principles extracted across 6 foundational books.

## First Law: Everything Is a Trade-Off (+ Corollaries 1 & 2) (FSA2)

Every architectural choice carries competing positives and negatives; if you think you found a silver bullet you haven't uncovered its trade-off yet, and you must re-evaluate trade-offs whenever context changes.

## Second Law: Why Is More Important Than How (FSA2)

Preserving contextual rationale and weighted trade-offs in ADRs prevents Groundhog Day debates, Out-of-Context mistakes, and accidental regressions years later.

## Third Law: Decisions Exist on a Spectrum Between Extremes (FSA2)

Most architectural decisions are non-binary continuums—architecture vs. design, monolith vs. microservices, key-based vs. data-based payloads—defined by significant trade-offs on every viable option.

## Strive for the Least Worst Architecture (FSA2)

Cap driving architecture characteristics to the smallest critical set (~7 max, Top 3 unordered) and iterate rather than designing bloated generic architectures that sink like the Vasa.

## Automate Continuous Governance with Fitness Functions (FSA2)

Protect 'important but not urgent' architectural invariants—modularity, layer isolation, zero cycles, latency, memory ceilings—automatically inside CI/CD and production.

## Scope '-ilities' by Architecture Quantum & Partition by Change Axis (FSA2)

Only pay the 11-fallacies tax of distributed systems when divergent operational '-ilities' require multiple independent quanta; start with a Modular Monolith or Service-Based Architecture when one or a few quanta suffice.

## Align Across All 9 Intersections Through Collaborative Leadership (FSA2)

Architecture succeeds only when implementation, cloud infrastructure, data topologies, engineering practices, team topologies, enterprise standards, business shifts, and GenAI align through Elastic Leadership, Risk Storming, and the 4 C's.

## Seek the Least Worst Combination of Trade-Offs (SAHP)

Every nontrivial architectural problem is a snowflake with no universal best practice; architects succeed by untangling dimensions, analyzing coupling, and optimizing the least worst combination of competing characteristics for a specific context.

## Use Architecture Quanta to Measure True Decoupling (SAHP)

An architecture quantum—an independently deployable artifact with high functional cohesion, high static coupling, and synchronous dynamic coupling—reveals hidden coupling points like shared databases, central mediators, or monolithic UIs that collapse distributed topologies back to a single quantum.

## Govern Architectural Decisions with ADRs and Fitness Functions (SAHP)

Document the 'why' in concise ADRs (Context, Decision, Consequences) and turn structural and operational invariants into continuous, automated fitness functions in CI/CD pipelines so urgent feature work never silently erodes important architectural boundaries.

## Build Services from Components, Not Classes—and Use Service-Based Architecture as a Stepping-Stone (SAHP)

Never eat a monolith 'one bite at a time' ad hoc; verify decomposability via Main Sequence metrics, flatten and align components into domains first, and consider service-based architecture before incurring full microservices data and orchestration overhead.

## Treat Operational and Analytical Data as First-Class Architectural Concerns (SAHP)

Putting databases inside bounded contexts turns schema ownership, cross-table joins, ACID transactions, polyglot persistence, read access patterns, and analytical Data Products into core architectural trade-offs that directly dictate service boundaries.

## Balance Granularity Disintegrators Against Integrators (SAHP)

Service size is never a universal constant; split services when scope, volatility, scalability, fault tolerance, security, or extensibility demand separation, and keep them consolidated when ACID transactions, excessive workflow chatter, shared code, or tight data relationships dominate.

## Navigate Communication, Consistency, and Coordination as a 3D Trade-Off Space (SAHP)

In distributed workflows and sagas, synchronous vs. asynchronous communication, atomic vs. eventual consistency, and orchestrated vs. choreographed coordination exert gravitational pull on each other, forming 8 distinct saga patterns whose contracts and state machines must match the domain's real failure modes.

## Avoid the Out-of-Context Trap by Modeling Concrete Domain Scenarios (SAHP)

Generic pro/con lists fail because architectural trade-offs flip depending on concrete business scenarios, change frequency, and operational priorities; always build MECE options, model relevant domain cases, and present the bottom-line trade-off clearly without vendor evangelism.

## Evaluation-Driven Development (EDD) (AIE)

Define measurable evaluation criteria, scoring rubrics, usefulness thresholds, and business-metric mappings before investing heavily in prompts, RAG, or finetuning; an app deployed without evaluation is worse than one never deployed.

## Product → Data → Model Workflow Inversion (AIE)

Because foundation models are available off the shelf via APIs, start by building and validating the product quickly, then invest in custom datasets and model finetuning only after user traction proves the use case.

## Engineer Around Probabilistic Behavior (AIE)

Foundation models sample from probability distributions, making inconsistency and hallucination intrinsic; control variance systematically with temperature, constrained sampling, test-time compute, caching, and defensive post-processing.

## Climb the Adaptation Ladder Gradually (AIE)

Exhaust prompt engineering and context construction (RAG) before touching model weights; use RAG to supply dynamic external facts and finetuning to change form, style, structured compliance, or specialized reasoning.

## Data Quality & Diversity Beat Raw Volume (AIE)

A small, rigorously deduplicated, diverse, and cleanly formatted dataset routinely outperforms a massive noisy corpus in finetuning and post-training—making dataset inspection and synthesis high-leverage engineering work.

## Optimize Prefill (Compute) and Decode (Memory Bandwidth) Separately (AIE)

Transformer inference has two distinct bottlenecks: parallel prefill is compute-bound (governs TTFT), while sequential autoregressive decode is memory-bandwidth-bound (governs TPOT/ITL); effective optimization targets each phase explicitly.

## Layer Production AI Architecture Progressively (AIE)

Start with a direct query-to-model pipeline and add complexity strictly in response to measured needs: (1) context construction, (2) input/output guardrails, (3) model router & gateway, (4) exact/semantic caching, and (5) agentic write actions.

## Turn Natural User Interactions into a Data Flywheel (AIE)

Explicit thumbs-up/down buttons yield sparse, biased signals; capture implicit conversational feedback (early stops, regenerations, rephrasing, edits, acceptance rates) to continuously diagnose failures and curate training/eval data.

## 1. Complexity is incremental: sweat the small stuff (APOSD)

Systems rarely collapse from a single catastrophic mistake; they drown in hundreds of tiny dependencies and obscurities, requiring zero tolerance for unnecessary complexity on every change.

## 2. Working code isn't enough (APOSD)

Your primary goal is not merely shipping code that works today, but producing a clean long-term system structure that also works and accelerates future extensions.

## 3. Make continual small investments to improve system design (APOSD)

Spend roughly 10–20% of development time continuously on proactive design exploration and reactive refactoring rather than massive up-front waterfall design or zero-investment tactical hacking.

## 4. Modules should be deep (APOSD)

Maximize the ratio of hidden functionality (benefit) to interface complexity (cost) by encapsulating rich mechanisms behind simple, narrow abstractions.

## 5. Interfaces should make the most common usage as simple as possible (APOSD)

Provide automatic sensible defaults so typical callers 'get the right thing' without even knowing rare options exist, relegating edge overrides to separate mechanisms.

## 6. A simple interface matters more than a simple implementation (APOSD)

Every module has far more users and call sites than implementers, so absorbing extra internal complexity to keep the external contract simple lowers total system complexity.

## 7. General-purpose modules are deeper (APOSD)

Design modules in a 'somewhat general-purpose' style—implementing functionality for current needs behind a cleaner, general interface that hides higher-level use-case details.

## 8. Separate general-purpose and special-purpose code (APOSD)

Keep general mechanisms free of application-specific policies by pushing specialization upwards into top-level features or downwards into pluggable drivers and action objects.

## 9. Different layers should have different abstractions (APOSD)

Each architectural or call-stack layer must introduce a genuinely new abstraction rather than repeating signatures via pass-through methods, shallow decorators, or pass-through variables.

## 10. Pull complexity downward (APOSD)

Handle unavoidable related complexity internally inside a module rather than punting it upwards to callers via exceptions, awkward low-level APIs, or configuration parameters.

## 11. Define errors out of existence (APOSD)

Reduce exception-handling sites by redefining operation semantics so edge conditions are valid normal cases, masking errors at low levels, aggregating handlers at top levels, or crashing cleanly on unrecoverable bugs.

## 12. Design it twice (APOSD)

Nobody gets complex software design right on the first try; sketch at least two radically different designs, compare trade-offs explicitly, and either pick the cleaner option or synthesize a superior third.

## 13. Comments should describe things that are not obvious from the code (APOSD)

Never repeat code at the same level of detail; use lower-level comments to add precision (units, inclusivity, invariants, ownership) and higher-level comments to give intuition and define abstractions before coding.

## 14. Software should be designed for ease of reading, not ease of writing (APOSD)

Invest extra writer effort in precise names, dedicated return structs instead of generic Pair/Tuple containers, consistent conventions, and clear visual whitespace so readers understand code on a quick scan.

## 15. The increments of software development should be abstractions, not features (APOSD)

Defer designing an abstraction until a feature needs it, but once needed, design the whole clean abstraction cohesively instead of hacking piecemeal feature fragments as naive Agile or TDD can encourage.

## 16. Separate what matters from what doesn't and emphasize what matters (APOSD)

Exercise engineering taste by finding high-leverage concepts, minimizing how much callers must know, emphasizing critical abstractions and performance paths via prominence/centrality, and hiding everything else.

## ETC — Easier to Change (Tip 14) (PRAG)

Good design is easier to change than bad design—every other principle (DRY, orthogonality, decoupling, naming) is a special case of ETC; when change is unpredictable, make modules cleanly replaceable.

## DRY — Single Source of Knowledge (Tip 15) (PRAG)

Every piece of domain knowledge must have one unambiguous, authoritative representation—distinct from coincidental textual similarity between independent business rules.

## Don't Live with Broken Windows (Tip 5) (PRAG)

Repair bad designs, wrong decisions, misleading names, and sloppy hacks as soon as you spot them—or explicitly board them up—before contagious apathy accelerates software rot.

## Orthogonality, Tell-Don't-Ask & No Inheritance Tax (Tips 17, 45, 51–54) (PRAG)

Eliminate effects between unrelated components by eliminating globals/train wrecks and replacing class inheritance with interfaces, delegation, mixins, and data pipelines.

## Tracer Bullets & Small Feedback Steps (Tips 20, 21, 42) (PRAG)

Use disposable prototypes to learn cheaply, build thin permanent end-to-end tracer slices across all layers early, and never outrun your feedback headlights.

## Design by Contract, Crash Early & Live Assertions (Tips 37–39) (PRAG)

Define explicit preconditions, postconditions, and invariants; fail fast before corrupting data; keep side-effect-free assertions turned on in production.

## Break Temporal Coupling & Eliminate Shared Mutable State (Tips 56–60) (PRAG)

Analyze workflows to parallelize independent waits and tasks, and avoid fragile lock-based shared state by adopting Actors/Processes or Blackboard event logs.

## Deliberate Coding, Property Testing & Security Basics (Tips 62, 66–73) (PRAG)

Never program by coincidence—let tests drive clean APIs, verify invariants with randomized property tests, refactor continuously, and minimize attack surfaces with patched dependencies and zero committed secrets.

## Recursive Agility & The Pragmatic Starter Kit (Tips 83, 87–95) (PRAG)

Reject cargo-cult processes: locate where you are, take the smallest meaningful step, evaluate and fix—backed by VCS-driven builds, ruthless state-coverage testing ('Find Bugs Once'), and zero manual procedures.

## Delight Users, Sign Your Work & First Do No Harm (Tips 96–100) (PRAG)

Measure success by solving real user business outcomes, stand proudly behind your craft without territoriality, protect users from harm, and refuse to enable unethical systems.

## Legacy Code Is Code Without Tests (WELC)

Code without automated unit tests is legacy code regardless of how cleanly written or recently deployed it is; with tests you can verify behavior rapidly, and without them you never know if changes make things better or worse.

## Cover and Modify Over Edit and Pray (WELC)

Replace cautious guesswork ('Edit and Pray') with a repeatable five-step Legacy Code Change Algorithm that wraps change points in fast unit tests before modifying behavior.

## Break Dependencies for Sensing and Separation (WELC)

Every pre-test dependency break serves one of two goals: Sensing (observing values or side effects computed by code) or Separation (running code independently inside a test harness).

## Exploit Seams and Enabling Points (WELC)

A seam is a place where you can alter program behavior without editing in that place; every seam has an enabling point where the decision between production and test behavior is made.

## Characterize Actual Behavior Before Altering It (WELC)

Characterization tests document what legacy code actually does today—quirks and all—acting as a mechanical vise that detects unintended behavioral drift during refactoring.

## Suspend Aesthetics During the First Incision (WELC)

Pre-test dependency-breaking edits must prioritize compiler-verifiable safety over design purity; accept temporary surgical scars to get tests green, then heal the design under test coverage.

## Grow Tested Islands into Continents (WELC)

Never attempt a big-bang rewrite of a legacy system; deliver incremental business changes while expanding tested, cleaner clusters around active change areas until ease of change becomes the norm.
