# SAHP Chapter 4: Architectural Decomposition

- **Book:** Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edition:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Pages:** pp. 63–80 (PDF 81–98)
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts/ch04-architectural-decomposition
- **Ledger Coverage:** 16 extracted, 6 merged, 0 skipped (22/22 accounted; pending Step 4 blind exam)

> **Plain-language summary:** While architectural modularity explains WHY to break apart a monolith, architectural decomposition explains HOW—avoiding the unstructured 'Elephant Migration Anti-Pattern' (eating a monolith one bite at a time into a distributed monolith). First verify codebase decomposability objectively using Afferent/Efferent Coupling (Ca/Ce), Abstractness (A), Instability (I), and Distance from the Main Sequence (D = |A + I - 1|). If components cluster near the Main Sequence with definable boundaries, apply Component-Based Decomposition (building services from components—not classes—using Service-Based Architecture as a stepping-stone); if the codebase is a structureless Big Ball of Mud, apply Tactical Forking (clone and delete unwanted code).

## §4.1 · Avoiding the Elephant Migration Anti-Pattern & Measuring Decomposability (Ca, Ce, A, I, D) (pp. 63–70)

> **Plain idea:** Ad-hoc extraction ('eating the elephant one bite at a time') creates a distributed monolith. Before extracting anything, walk Figure 4-1's decision tree and quantify the codebase's internal health with Yourdon & Constantine's Ca/Ce coupling and Robert Martin's Abstractness (A), Instability (I), and Distance from the Main Sequence (D = |A + I - 1|) to check whether components cluster near the balanced diagonal or drown in the Zones of Pain and Uselessness.

Opening with Addison and Austen debating whether to pull out Reporting, Knowledge Base, or Surveys 'one bite at a time,' lead architect Logan immediately identifies the trap as the Elephant Migration Anti-Pattern: ad-hoc bite-by-bite extraction lacks holistic discipline and almost invariably produces a big ball of distributed mud (distributed monolith). Figure 4-1 lays out the three-gate decision tree: (1) Is modularity justified? (if No -> keep monolith); (2) Is the codebase decomposable? (if No -> keep monolith or rewrite); (3) Are there definable components? (if Yes -> Component-Based Decomposition; if No -> Tactical Forking). Codebases lacking internal structure—such as web apps wiring event handlers straight to database queries—exhibit Brian Foote's 1999 Big Ball of Mud Anti-Pattern.

To assess structural salvageability objectively, architects combine coupling and balance metrics (visualized in tools like JDepend in Eclipse, Figure 4-2): (1) Afferent Coupling (Ca) and Efferent Coupling (Ce), defined by Edward Yourdon and Larry Constantine in Structured Design (1979), measuring incoming connections (e.g., how many components depend on a shared Address class) and outgoing connections respectively; (2) Abstractness (Equation 4-1: A = sum(ma) / (sum(mc) + sum(ma)), ratio of abstract classes/interfaces to total elements—a 10,000-line single main() scores near 0); (3) Instability (Equation 4-2: I = Ce / (Ce + Ca), measuring volatility—e.g., with Ca=2, Ce=0 gives I=0 whereas Ce=3 gives I=3/5; near 1 is highly unstable, near 0 is either stable if mostly abstract or rigid if mostly concrete, with high stability trading away reuse via duplication); and (4) Distance from the Main Sequence (Equation 4-3: D = |A + I - 1|, Figure 4-3), measuring perpendicular distance from the idealized diagonal line. Components far into the upper-right (A->1, I->1) fall into the Zone of Uselessness (too abstract to use), while components in the lower-left (A->0, I->0) fall into the Zone of Pain (brittle concrete code with heavy incoming coupling, Figure 4-4). If too many components cluster in those danger zones, repairing internal structure before migrating may not be worth the investment.

### Principle: Measure Structural Balance (A, I, D) Before Committing to Decomposition
- **Rule:** Never evaluate Instability (I) or Abstractness (A) in isolation—plot components via Distance from the Main Sequence (D = |A + I - 1|) to detect Zones of Pain and Uselessness before choosing a decomposition strategy.
- **Rationale:** Just like moving a physical building with a cracked foundation, trying to extract services out of a codebase buried in the Zone of Pain unravels unpredictable dependency cascades.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Logan coins/identifies the 'Elephant Migration Anti-Pattern' (eating a monolith one bite at a time -> big ball of distributed mud) and introduces Figure 4-1's 3-step decision tree (pp. 64–65).
- Cites Brian Foote's 1999 Big Ball of Mud essay (p. 65), Edward Yourdon & Larry Constantine's 1979 Structured Design for Afferent (Ca) and Efferent (Ce) coupling with the shared Address example (p. 66), and JDepend in Eclipse (Figure 4-2, p. 67).
- Cites Robert Martin's late-1990s C++ metrics with exact Equations 4-1 (A = sum(ma)/(sum(mc)+sum(ma))), 4-2 (I = Ce/(Ce+Ca) with worked examples Ca=2, Ce=0 -> I=0 and Ca=2, Ce=3 -> I=3/5), and 4-3 (D = |A + I - 1|) (pp. 67–69).
- Visualizes normalized distance D (Figure 4-3, p. 69) and Zones of Uselessness and Pain (Figure 4-4, p. 70), noting that I near 0 is stable if abstract or rigid if concrete, requiring joint evaluation of A and I.

**What we infer:**
- Because JDepend, NDepend, ArchUnit, and Sonargraph compute Ca, Ce, A, I, and D automatically in seconds, running a Main Sequence scan should be a mandatory Day-1 gate before estimating any monolith migration timeline.

*The numerical calculation block below reproduces the exact equations (Eq. 4-1, 4-2, 4-3) and the book's Ca=2 worked example from pp. 67–69 alongside JDepend package d.da from Figure 4-2.*

### Worked Example (Created): Computing A, I & Distance from the Main Sequence (Eqs. 4-1 to 4-3 & Fig. 4-2)
- **Scenario:** An architect audits three packages to determine whether a monolith is healthy enough to decompose cleanly.
- **Implementation:** Apply Equations 4-1 (A), 4-2 (I), and 4-3 (D) to each component and map its quadrant on Figure 4-4.

```text
Formulas:
  A = sum(ma) / (sum(mc) + sum(ma))     [Eq. 4-1: Abstractness]
  I = Ce / (Ce + Ca)                    [Eq. 4-2: Instability]
  D = |A + I - 1|                       [Eq. 4-3: Distance from Main Sequence]

Examples from Chapter 4:
  1. Book p. 68 (Ca=2, Ce=0, concrete A=0.0): I = 0/(0+2) = 0.00 -> D = |0+0-1| = 1.00 (ZONE OF PAIN: rigid!)
  2. Book p. 68 (Ca=2, Ce=3, balanced A=0.4): I = 3/(3+2) = 0.60 -> D = |0.4+0.6-1| = 0.00 (ON MAIN SEQUENCE)
  3. Fig. 4-2 JDepend pkg d.da (CC=1, AC=0, Ca=1, Ce=3): A=0.0, I=0.75 -> D = |0+0.75-1| = 0.25 (Warning: cycle!)
```

- **Outcome:** Gives objective quantitative evidence of which packages sit cleanly near the Main Sequence vs. which are trapped in rigidity or cycles.

### How to Apply
1. Confirm modularity is justified by business drivers (Ch. 3) before touching code (Fig. 4-1 Gate 1).
2. Run static coupling analysis (JDepend, NDepend, Sonargraph) to compute Ca, Ce, A, I, D, and cyclic dependencies per package.
3. Plot all packages on the Main Sequence (Fig. 4-4) and flag clusters in the Zone of Pain (rigid concrete) or Zone of Uselessness (over-abstract).
4. Use the component-boundary check (Fig. 4-1 Gate 3) to route to Component-Based Decomposition or Tactical Forking.
- **Where to use:** Technical due diligence prior to any monolith migration, technical debt audits, and onboarding onto unfamiliar legacy repositories.
- **When NOT to use:** Do not treat D=0 as a rigid perfection fetish on utility packages (e.g., standard immutable string/value types legitimately sit concrete and stable near I=0, A=0).
- **Verification:** Do you have a generated Ca/Ce/A/I/D report for every top-level package before selecting between keeping the monolith, tactical forking, or component-based decomposition?

### Trade-Offs & Common Mistakes
- **High component stability (low Ce) vs. code reuse?** Making every component completely self-contained drives Instability (I) toward 0 and eliminates outgoing ripple effects, but forces duplication when shared concepts (like Address) cannot be referenced across boundaries.
- [Anti-pattern] Elephant Migration Anti-Pattern: extracting arbitrary pieces of a monolith one bite at a time without holistic structural analysis.
- [Anti-pattern] Evaluating Instability (I) alone and celebrating I=0 without noticing A=0 puts the module squarely in the rigid Zone of Pain.

### Links
- [extends] **fundamentos-arq/modularity**: Applies FSA2 Chapter 3's Ca/Ce, Abstractness, Instability, and Main Sequence formulas directly as a brownfield go/no-go gate for monolith decomposition.

- **Search terms:** Elephant Migration Anti-Pattern Big Ball of Mud Brian Foote Yourdon Constantine afferent coupling Ca efferent coupling Ce JDepend Robert Martin abstractness instability distance from main sequence zone of pain zone of uselessness

---

## §4.2 · Component-Based Decomposition & Service-Based Architecture as a Stepping-Stone (pp. 71–72)

> **Plain idea:** Most monolith-to-microservices pain comes from poorly defined components. Build services from components (directories/namespaces like penultimate.ss.ticket.assign), NEVER individual classes—and migrate to a Service-Based Architecture first as a pragmatic stepping-stone (or final target) that avoids database splitting, containerization prerequisites, and organizational reorganization on day one.

Component-based decomposition is an incremental, controlled extraction approach that refactors source code into clean, well-defined components before carving out services. Formally, a component is an application building block with a well-defined role, responsibility, and set of operations, manifested via directory structure or namespace—for example, penultimate/ss/ticket/assign holding expert_location.py, expert_skill_match.py, and assignment.py defines the Ticket Assign component (namespace penultimate.ss.ticket.assign, Figure 4-5). The authors emphasize a cardinal rule: 'When breaking monolithic applications into distributed architectures, build services from components, not individual classes.'

Critically, applying Chapter 5's six component-based decomposition patterns moves a monolith into a Service-Based Architecture—coarse-grained, separately deployed domain services—which works both as a worthy final destination AND as an ideal stepping-stone to microservices for four concrete reasons (p. 72): (1) Empirical granularity discovery: lets architects observe which domains truly need finer microservices granularity vs. which should stay coarse-grained domain services (Ch. 7); (2) Deferred database split: does not require breaking apart the monolithic database immediately, allowing teams to nail domain partitioning before tackling data decomposition (Ch. 6); (3) Zero mandatory ops overhaul: does not require containerization or new operational automation—domain services can deploy using the same artifact format as the original monolith (EAR, WAR, Assembly); and (4) Purely technical scope: generally requires no business-stakeholder disruption, IT org-chart restructuring, or test/deployment environment overhaul.

### Principle: Build Services from Components & Step Through Service-Based Architecture First
- **Rule:** Refactor messy classes into clean, namespace-aligned components first, then extract coarse-grained domain services (Service-Based Architecture) before committing to fine-grained microservices and distributed databases.
- **Rationale:** Decoupling application partitioning from database splitting, containerization, and org changes drastically lowers migration risk and prevents premature over-fragmentation.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Defines a component via directory/namespace structure illustrated in Figure 4-5 (penultimate/ss/ticket/assign containing expert_location.py, expert_skill_match.py, assignment.py) and states the tip: 'build services from components, not individual classes' (p. 71).
- Lists all 4 concrete advantages of targeting Service-Based Architecture first as a stepping-stone to microservices (or final target): empirical granularity discovery, no mandatory immediate DB split, reuse of existing deployment artifacts (EAR/WAR/Assembly) without containerization, and no immediate IT org-chart or environment restructuring (p. 72).

**What we infer:**
- Many teams fail monolith migrations because they attempt four simultaneous revolutions at once (domain refactoring + database sharding + Kubernetes adoption + team re-org); using Service-Based Architecture as Step 1 serializes those risks cleanly.

*The two-phase stepping-stone roadmap below directly operationalizes the 4 SBA stepping-stone advantages on p. 72.*

### Worked Example (Created): Two-Phase Migration Using Service-Based Architecture as a Stepping-Stone
- **Scenario:** A legacy Java EE monolith packaged as a single WAR on traditional VMs must modernize without halting business continuity.
- **Implementation:** Execute Phase 1 into Service-Based Architecture (5 domain WARs sharing the existing DB) using Chapter 5's component patterns, then run Phase 2 (Ch. 6 DB split + Ch. 7 fine-grained microservices) ONLY on domains that prove they need it.

```text
Phase 1 (SBA Stepping-Stone — Low Risk):
  Monolith.war -> Ticket.war, Customer.war, Reporting.war, Admin.war, Shared.war
  Same VM/WAR pipeline | Existing 3NF DB intact | Same team structure | Immediate domain fault isolation

Phase 2 (Selective Microservices + Data Split — High ROI):
  Split Reporting DB first (stops daytime freezes); break Ticket further ONLY where Ch. 7 disintegrators win.
```

- **Outcome:** Delivers measurable availability and deployability gains months earlier without betting the company on an all-at-once Kubernetes + distributed-DB big bang.

### How to Apply
1. Map existing directories/packages/namespaces into a clear logical component inventory (as in Fig. 4-5).
2. Refuse to extract raw classes directly into microservices—always clean up component boundaries first (Ch. 5).
3. Target coarse-grained domain services (Service-Based Architecture) using existing deployment artifacts (WAR/EAR/Assembly) as your first distributed milestone.
4. Measure real production load, volatility, and team autonomy in SBA before splitting databases (Ch. 6) or shrinking granularity further (Ch. 7).
- **Where to use:** Decomposable monoliths with observable (even loosely defined) package/namespace structure.
- **When NOT to use:** Unstructured Big Ball of Mud codebases where classes have no salvageable component/namespace boundaries—use Tactical Forking instead.
- **Verification:** Does every proposed new service map cleanly to one or more refactored logical components rather than cherry-picked classes?

### Trade-Offs & Common Mistakes
- **Stepping-stone Service-Based Architecture vs. jumping directly to Microservices?** SBA defers database decomposition and full micro-elasticity (remaining Quantum = 1 at the DB layer temporarily), but drastically reduces migration risk, avoids premature container/org upheaval, and reveals true service boundaries incrementally.
- [Anti-pattern] Extracting individual classes out of a monolith directly into microservices without first shaping cohesive components.
- [Anti-pattern] Bundling Kubernetes adoption, team reorganization, and database sharding into the exact same first phase as domain extraction.

### Links
- [prerequisite] **arch-hard-parts/component-based-decomposition-patterns**: Chapter 5 details all 6 sequential patterns that execute Component-Based Decomposition from raw namespaces to Domain Services.

- **Search terms:** component-based decomposition namespace directory structure penultimate.ss.ticket.assign build services from components not classes service-based architecture stepping-stone EAR WAR Assembly

---

## §4.3 · Tactical Forking: Clone-and-Delete Decomposition & Trade-Offs (pp. 73–78)

> **Plain idea:** Named by Fausto De La Torre for structureless Big Ball of Mud systems, Tactical Forking flips extraction upside down: instead of pulling coupled code out of a tangle (which drags half the monolith along), clone the entire monolith behind a Proxy for each target team and carve away unwanted code like a sculptor—deleting anything whose removal doesn't break compilation or tests. Fast to start, but leaves latent dead code, unimproved internal chaos, and inconsistent duplicated shared code.

Tactical Forking—named by Fausto De La Torre—targets legacy Big Balls of Mud with little or no definable internal component structure. Normally architects attempt extraction (Figure 4-6), which constantly unravels tangled dependency webs so more and more of the monolith must be dragged along. Tactical Forking replaces extraction with deletion of everything else (Figure 4-7): keeping dependencies intact while chiseling away unneeded code, just as a sculptor removes unwanted marble. Figures 4-8 through 4-11 trace the 4-stage lifecycle: (1) Before restructuring (Fig. 4-8), Users route through a Proxy to a single unstructured Application containing Hexagon, Diamond (square), and Circle domains shared by Team A and Team B; (2) Clone (Fig. 4-9), cloning the entire monolith into a Forked Application behind the Proxy so Team A and Team B each hold a full copy; (3) Gradual elimination (Fig. 4-10), where Team A deletes Circle code and Team B deletes Hexagon & Diamond code, verifying each deletion by compilation and tests; and (4) End state (Fig. 4-11), yielding two coarse-grained services behind the Proxy.

The authors list exact trade-offs (pp. 77–78). Benefits (2): (1) Zero upfront analysis—teams can begin immediately; (2) Deletion beats extraction in chaotic codebases—unused code can be deleted and verified via compiler/tests without unraveling tangled coupling graphs. Shortcomings (3): (1) Latent dead code remains inside the forked services; (2) Internal code quality does not improve automatically—there is simply less chaotic code inside each service unless teams actively refactor; and (3) Naming and maintenance inconsistencies emerge across duplicated shared code and shared component files, making common logic hard to keep synchronized. True to its name, Tactical Forking is a tactical shortcut, not a strategic structural clean-up.

### Principle: Reserve Tactical Forking for Structureless Big Balls of Mud Under Urgent Deadlines
- **Rule:** Use clone-and-delete Tactical Forking ONLY when definable component boundaries do not exist (Fig. 4-1) and speed of isolation outweighs latent dead code and duplicated shared infrastructure.
- **Rationale:** In a chaotic codebase, deletion avoids dependency-unraveling paralysis; in a structured codebase, forking needlessly duplicates shared code and forces premature upfront service-count decisions.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Credits Fausto De La Torre for naming the Tactical Forking pattern and contrasts Extraction (Fig. 4-6) against Deletion of everything else (Fig. 4-7) (p. 73).
- Illustrates the complete 4-stage Tactical Forking progression (Figs. 4-8 to 4-11: single monolith -> clone behind Proxy -> gradual elimination by Team A & Team B -> two coarse-grained services) (pp. 74–77).
- Lists all 2 Benefits (immediate start with minimal upfront analysis; easier to delete and verify by compiler/tests than extract) and all 3 Shortcomings (latent leftover monolith code; internal chaos unimproved; naming/sync inconsistencies across duplicated shared code) (pp. 77–78).

**What we infer:**
- Tactical Forking implicitly requires teams to know the exact number of target forks upfront (because you must clone N repositories and split teams N ways)—a hidden constraint Addison surfaces explicitly in ADR-03.

*The comparison block below captures all 2 Benefits and 3 Shortcomings of Tactical Forking from pp. 77–78 directly alongside the 4-stage sequence.*

### Worked Example (Created): Tactical Forking 4-Stage Sequence & Complete Trade-Off Ledger (pp. 73–78)
- **Scenario:** Two teams must rapidly split a chaotic, unmodularized legacy web app (Hexagon + Diamond vs. Circle domains) without spending months unraveling hidden dependencies.
- **Implementation:** Place a routing Proxy in front, clone the monolith into two repos, let Team A delete Circle code while Team B deletes Hexagon+Diamond code, and schedule post-split dead-code cleanup.

```text
4 Stages (Figs. 4-8 to 4-11):
  1. Users -> Proxy -> Monolith {Hex, Dia, Cir} (Team A + Team B)
  2. Users -> Proxy -> App1 {Hex, Dia, Cir} (Team A) | Fork2 {Hex, Dia, Cir} (Team B)
  3. Gradual Deletion verified via compilation & tests
  4. End State: Service A {Hex, Dia} | Service B {Cir}

Benefits (2):     (1) Start immediately (minimal upfront analysis) | (2) Deleting beats extracting in coupled mess
Shortcomings (3): (1) Latent dead code remains | (2) Internal chaos unimproved | (3) Duplicated shared code drifts
```

- **Outcome:** Achieves rapid coarse-grained separation under tight business deadlines, while making the post-fork cleanup debt visible upfront.

### How to Apply
1. Verify via Figure 4-1 that the codebase truly lacks definable component boundaries.
2. Install a routing Proxy (Strangler-style entry point) in front of the monolith before forking.
3. Decide the exact number of target forks upfront and assign one dedicated team per fork.
4. Iteratively delete unneeded code, relying on compilation, test suites, and runtime coverage to confirm nothing active broke.
5. Schedule explicit follow-up cleanup stories to purge latent dead code and reconcile duplicated shared infrastructure.
- **Where to use:** Unstructured Big Balls of Mud with urgent business survival deadlines where extraction analysis would stall indefinitely.
- **When NOT to use:** Structured codebases with clear namespaces/components and heavy shared infrastructure or database logic (like Sysops Squad)—use Component-Based Decomposition.
- **Verification:** Has the team budgeted explicit time after the fork to remove latent unused code and govern duplicated shared logic?

### Trade-Offs & Common Mistakes
- **Fast start via Tactical Forking vs. slower, cleaner Component-Based Decomposition?** Tactical Forking lets teams start on day one without upfront refactoring, but duplicates shared code, requires upfront service-count guesses, splits teams early, and leaves latent dead code. Component-Based Decomposition takes longer upfront, but avoids duplicate code, lets service boundaries emerge organically, and keeps one collaborative team.
- [Anti-pattern] Applying Tactical Forking to a cleanly componentized codebase solely because 'carving marble sounds faster,' needlessly duplicating logging, security, and persistence code across N repos.
- [Anti-pattern] Declaring victory right after cloning without deleting dead paths—leaving N full-sized monoliths running in production.

### Links
- [extends] **arch-hard-parts/reuse-patterns**: Chapter 8 directly addresses the shared-code duplication trade-offs exposed by Tactical Forking across Code Replication, Shared Libraries, Shared Services, and Sidecars.

- **Search terms:** Tactical Forking Fausto De La Torre extraction vs deletion clone monolith Proxy Team A Team B latent code shared code duplication benefits shortcomings

---

## §4.4 · Sysops Squad Saga: Selecting Component-Based Decomposition & ADR-03 (pp. 78–79)

> **Plain idea:** After measuring Sysops Squad's Abstractness and Instability and confirming most components lie along the Main Sequence with well-defined namespaces, Addison convinces Austen ('Michelangelo') to reject Tactical Forking—because duplicating shared logging, security, and persistence logic across forked services would worsen maintainability and testability—and codifies the choice in ADR-03.

Running Abstractness and Instability metrics on the Sysops Squad monolith reveals that most components sit cleanly along the Main Sequence (with only a few outliers), proving the codebase IS decomposable. Austen initially romanticizes Tactical Forking—likening himself to Michelangelo carving away excess marble—but Addison counters with Sysops Squad's concrete context: their top business drivers are maintainability, testability, and reliability, AND the monolith contains substantial shared infrastructure (logging, security) plus shared persistence/database calls. Duplicating all of that across forked services would turn every bug fix into a multi-service maintenance nightmare.

Addison records the decision in ADR-03 ('Migration Using the Component-Based Decomposition Approach', p. 79) with four explicit Decision justifications: (1) Well-defined component boundaries already exist; (2) Avoids maintaining duplicate shared code across services; (3) Service boundaries emerge naturally through component grouping rather than forcing upfront guesses of how many forks to create; and (4) Safer, more controlled incremental migration for reliability, availability, scalability, and workflow issues. ADR-03 also candidly accepts two Consequences: (1) Longer migration timeline than Tactical Forking (explicitly outweighed by the benefits); and (2) Positive team-topology consequence—developers collaborate together as one team to identify shared logic, component boundaries, and domains instead of splitting prematurely into smaller isolated fork teams with higher coordination overhead.

### Principle: Let Service Boundaries Emerge from Components When Structure Exists
- **Rule:** When Main Sequence metrics confirm definable components and shared infrastructure/persistence exists, choose Component-Based Decomposition so service boundaries emerge organically without premature team fragmentation.
- **Rationale:** Avoiding upfront fork guesses and duplicated shared logic directly protects the maintainability and reliability drivers that motivated modernization in the first place.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Addison and Austen analyze Sysops Squad's Abstractness and Instability, finding most code along the Main Sequence with a few outliers; Addison rejects Tactical Forking due to shared logging, security, and persistence-layer database calls (p. 78).
- Records full ADR-03 ('ADR: Migration Using the Component-Based Decomposition Approach') with Context, 4 Decision justifications, and 2 Consequences (longer timeline vs. collaborative unified team instead of splitting into smaller fork teams) (p. 79).

**What we infer:**
- ADR-03 demonstrates why evaluating team topology alongside code metrics matters: Tactical Forking silently forces splitting one cohesive team into N parallel fork squads before domain boundaries are even verified.

*The ADR block below preserves the complete Context, all 4 Decision justifications, and both Consequences of ADR-03 from printed p. 79 (PDF p. 97).*

### Worked Example (Created): ADR-03: Migration Using the Component-Based Decomposition Approach (p. 79)
- **Scenario:** Sysops Squad's monolith has been confirmed decomposable along the Main Sequence; architects must choose between Tactical Forking and Component-Based Decomposition.
- **Implementation:** Publish ADR-03 contrasting both options against shared code, upfront boundary uncertainty, safety, schedule, and team structure.

```text
ADR: Migration Using the Component-Based Decomposition Approach (p. 79)
Context: Breaking apart monolithic Sysops Squad; alternatives = Tactical Forking vs Component-Based.
Decision (4 justifications):
  1. Well-defined component boundaries already exist in Sysops Squad.
  2. Reduces chance of maintaining duplicate shared code (logging, security, persistence) per service.
  3. Service boundaries emerge naturally through component grouping (no upfront fork count guess).
  4. Safer, more controlled incremental migration for reliability, availability, scalability & workflow.
Consequences (2):
  1. Migration will likely take longer than Tactical Forking (accepted trade-off).
  2. Developers work collaboratively as one team on shared logic/domains rather than splitting into
     smaller separate teams per fork with higher inter-team coordination overhead.
```

- **Outcome:** Aligns architects and developers on executing Chapter 5's 6 sequential component-based decomposition patterns collaboratively.

### How to Apply
1. Audit Main Sequence metrics and inventory shared infrastructure (logging, security, persistence helpers).
2. Weigh whether upfront service count is already known or should emerge from component analysis.
3. Check team-topology impact: can you afford to split developers into N isolated fork squads, or is unified collaborative refactoring safer?
4. Document the chosen decomposition approach and timeline trade-off in an ADR before starting code edits.
- **Where to use:** Finalizing the decomposition methodology after securing modernization sponsorship.
- **When NOT to use:** Do not let aesthetic preference ('sculpting marble' vs. 'orderly patterns') override objective Main Sequence and shared-code evidence.
- **Verification:** Does your decomposition ADR explicitly weigh shared-code duplication, emergent vs. upfront service boundaries, timeline, and team-splitting consequences?

### Trade-Offs & Common Mistakes
- **Longer upfront timeline (Component-Based) vs. early team splitting & duplication (Tactical Forking)?** Component-Based Decomposition takes longer before the first independent service ships, but preserves shared-code coherence and team collaboration—making it the least worst choice whenever component boundaries already exist.
- [Anti-pattern] Picking Tactical Forking without auditing how much logging, security, and persistence logic would be duplicated across forks.
- [Anti-pattern] Guessing service boundaries on a whiteboard upfront when component dependency analysis would let true domains emerge.

### Links
- [prerequisite] **arch-hard-parts/component-based-decomposition-patterns**: ADR-03 directly launches Chapter 5's six-step component-based refactoring of Sysops Squad.

- **Search terms:** Sysops Squad ADR-03 component-based decomposition tactical forking Main Sequence logging security persistence collaborative team

---

## All 11 Inspected Figures (Original Redraws)

### Figure 4-1 (p. 65, PDF 83) — The Decision Tree for Selecting a Decomposition Approach
- **What it shows:** A 3-gate decision flowchart: (1) Is modularity justified? (No -> Keep monolithic application); (2) Is codebase decomposable? (No -> Keep monolithic application); (3) Definable components? (No -> Tactical Forking, Yes -> Component-Based Decomposition) -> Distributed application.
- **How to read:** Walk top-to-bottom through all three diamonds—only codebases passing BOTH modularity justification and decomposability reach the Tactical Forking vs. Component-Based branch.
- **Key insight:** Keeping the monolith is an explicit, valid outcome at TWO gates whenever modularity lacks business drivers or the codebase is not salvageably decomposable.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-1.svg

```text
  <Is modularity justified?> --No--> [Keep Monolithic Application]
             | Yes                            ^
  <Is codebase decomposable?> --No------------+ 
             | Yes
  [Tactical Forking] <--No-- <Definable components?> --Yes--> [Component-Based Decomposition]
             \                                                        /
              +-------------> [ Distributed Application ] <----------+
```

### Figure 4-2 (p. 67, PDF 85) — JDepend in Eclipse Analysis View of Coupling Relationships
- **What it shows:** A blueprint rendering of JDepend's package metrics view for selected package d.da (CC=1, AC=0, Ca=1, Ce=3, A=0.0, I=0.75, D=0.25), showing cyclic packages (a, b, d, d.da, d.db), efferent dependencies (Depends Upon), afferent dependencies (Used By), and the mini I-vs-A scatter plot.
- **How to read:** Read the center table columns (Concrete Classes CC, Abstract Classes AC, Ca, Ce, A, I, D, Cycle warning) alongside the bottom split cards separating outgoing (efferent) from incoming (afferent) dependencies.
- **Key insight:** Automated static analyzers turn abstract architectural coupling metrics into immediate, package-level evidence for migration planning.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-2.svg

```text
Selected: d.da | CC=1 AC=0 Ca=1 Ce=3 A=0.0 I=0.75 D=0.25 [CYCLE!]
  Packages with cycle: a(I=0.66), b(I=0.40), d(I=0.50), d.da(I=0.75), d.db(I=0.75)
  Depends Upon (Ce): d, d.db   |   Used By (Ca): d.db
```

### Figure 4-3 (p. 69, PDF 87) — Normalized Distance from the Main Sequence for a Particular Component
- **What it shows:** The Abstractness (A) vs. Instability (I) coordinate plane (0 to 1 on both axes), the diagonal Main Sequence line from (0,1) to (1,0), a plotted component dot, and the perpendicular red dashed distance D = |A + I - 1| alongside Equations 4-1, 4-2, and 4-3.
- **How to read:** Plot any component's (I, A) coordinates and measure the perpendicular gap D to the blue Main Sequence line: D near 0 means balanced; larger D signals growing structural distortion.
- **Key insight:** Distance from the Main Sequence is one of the few holistic structural metrics uniting abstractness and coupling stability into a single diagnostic score.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-3.svg

```text
  A=1 |\
      |  \      * Component (I, A)
      |    \  / D = |A + I - 1|
      |      \
  A=0 +--------\-----> I=1
      0     Main Seq
```

### Figure 4-4 (p. 70, PDF 88) — Zones of Uselessness and Pain
- **What it shows:** The Abstractness-vs-Instability square highlighting the lower-left Zone of Pain (A->0, I->0: brittle concrete code with heavy incoming dependencies) and upper-right Zone of Uselessness (A->1, I->1: over-abstracted unused code) on opposite sides of the Main Sequence.
- **How to read:** Healthy decomposable components hug the blue Main Sequence diagonal; red lower-left clusters are rigid and painful to refactor, while amber upper-right clusters are over-engineered abstractions.
- **Key insight:** When most of a monolith's components crowd the Zones of Pain or Uselessness, repairing the foundation may cost more than tactical forking or rewriting.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-4.svg

```text
  A=1 +-------( Zone of Uselessness )+
      |\                 A->1, I->1  |
      |  \    Main Sequence          |
      |    \                         |
      | Pain \                       |
  A=0 +(A=0,I=0)--------------------\+ I=1
```

### Figure 4-5 (p. 71, PDF 89) — The Directory Structure of a Codebase Becomes the Namespace of the Component
- **What it shows:** A folder tree (penultimate -> ss -> ticket -> assign containing expert_location.py, expert_skill_match.py, assignment.py, plus sibling route) illustrating how the assign directory defines the Ticket Assign component (namespace penultimate.ss.ticket.assign).
- **How to read:** Trace down the folder hierarchy to the leaf directory assign: the component boundary wraps all three Python source files together, forming the building block for future services.
- **Key insight:** Always build distributed services from well-defined namespace components, never by cherry-picking individual classes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-5.svg

```text
penultimate/
  └── ss/
      └── ticket/
          ├── assign/   <-- Component: ss.ticket.assign
          │   ├── expert_location.py
          │   ├── expert_skill_match.py
          │   └── assignment.py
          └── route/
```

### Figure 4-6 (p. 73, PDF 91) — Extracting a Part of a System
- **What it shows:** A circular monolith holding four geometric domain shapes (triangle, rounded square, diamond, dashed pentagon hole) with a bold orange Extraction arrow pulling the pentagon out as a separate unit.
- **How to read:** Notice how extraction pulls a single target shape out of the intact monolith—requiring developers to sever every incoming and outgoing coupling strand cleanly.
- **Key insight:** In highly coupled Big Balls of Mud, extraction triggers an endless unraveling chain where pulling one piece drags half the monolith along.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-6.svg

```text
   (  [▲]  [■]  )
   (  [◆]  :⬠:  )  ======= Extraction =======>  [⬠] Extracted Part
```

### Figure 4-7 (p. 73, PDF 91) — Deleting What's Not Wanted Is Another Way to Isolate Parts of a System
- **What it shows:** Side-by-side circles: left shows the full cloned monolith; right strikes red diagonal deletion bars across the unwanted triangle, square, and diamond so only the green pentagon remains intact.
- **How to read:** Compare against Figure 4-6: instead of extracting the pentagon, every other shape is deleted while keeping the pentagon's required dependencies untouched.
- **Key insight:** In chaotic codebases, verifying safe deletion via compiler and tests is dramatically easier than manually untangling extraction dependencies.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-7.svg

```text
  ( [▲] [■] )   --Delete rest-->   ( [X] [X] )
  ( [◆] [⬠] )                      ( [X] [⬠] )  <-- Deletion of everything else
```

### Figure 4-8 (p. 74, PDF 92) — Before Restructuring, a Monolith Includes Several Parts
- **What it shows:** Tactical Forking Stage 1: Users route through a Proxy into one monolithic Application containing Hexagon, Diamond, and Circle domains, jointly maintained by Team A and Team B.
- **How to read:** Note that both teams work inside the same unmodularized codebase before the fork begins.
- **Key insight:** Installing a Proxy in front of the monolith sets up the traffic-routing seam needed to split into independent forks cleanly.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-8.svg

```text
             [ Users ]
                 |
             [ Proxy ]
                 v
       [ Application: ⬡  ◇  ○ ]
               ^   ^
         [Team A] [Team B]
```

### Figure 4-9 (p. 75, PDF 93) — Step One Clones the Monolith
- **What it shows:** Tactical Forking Stage 2: the Proxy now routes to TWO identical full copies—Application (Team A) and Forked Application (Team B)—each containing full-sized Hexagon, Diamond, and Circle domains.
- **How to read:** Each team immediately owns an isolated repository copy without waiting for weeks of upfront refactoring.
- **Key insight:** Cloning immediately decouples team workflows—at the temporary cost of running duplicate copies behind the routing Proxy.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-9.svg

```text
                 [ Users ]
        +----------[ Proxy ]----------+
        v                             v
  [ App: ⬡ ◇ ○ ]              [ Fork: ⬡ ◇ ○ ]
        ^                             ^
    [Team A]                      [Team B]
```

### Figure 4-10 (p. 76, PDF 94) — Teams Constantly Refactor to Remove Unwanted Code
- **What it shows:** Tactical Forking Stage 3: Team A's purple Application shrinks the unwanted Circle code while keeping Hexagon & Diamond; Team B's green Forked Application shrinks Hexagon & Diamond while keeping Circle.
- **How to read:** Compare the shrinking grayed-out shapes in each box: each team deletes only what does not break compilation or tests for its assigned routes.
- **Key insight:** Iterative safe deletion lets teams converge toward separate domain services in parallel without halting production stability.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-10.svg

```text
                 [ Users ]
        +----------[ Proxy ]----------+
        v                             v
  [ App: ⬡ ◇ (o) ]           [ Fork: (⬡)(◇) ○ ]
    (deleting ○)               (deleting ⬡,◇)
      [Team A]                     [Team B]
```

### Figure 4-11 (p. 77, PDF 95) — The End State of Tactical Forking Features Two Services
- **What it shows:** Tactical Forking Stage 4 (End State): behind the Proxy, Team A operates Service A (Hexagon + Diamond only) and Team B operates Service B (Circle only), completing coarse-grained separation.
- **How to read:** Unwanted domain behaviors are gone from each fork, yielding two independently deployable coarse-grained services.
- **Key insight:** Tactical Forking achieves two separate services quickly, though latent leftover code and duplicated shared infrastructure still require follow-up hygiene.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-11.svg

```text
                 [ Users ]
        +----------[ Proxy ]----------+
        v                             v
  [ Service A: ⬡ ◇ ]          [ Service B: ○ ]
          ^                           ^
      [Team A]                    [Team B]
```
