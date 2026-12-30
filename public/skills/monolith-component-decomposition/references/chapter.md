# Reference Chapters for `monolith-component-decomposition`

## Ch. 3: Architectural Modularity

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** I · Pulling Things Apart
- **Pages:** pp. 45–62 (PDF pp. 63–80)
- **Focus:** Five Modularity Drivers
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#architectural-modularity

> **Core idea:** Never break apart a monolith just because patching feels painful; justify restructuring with a clear business case anchored in the five modularity drivers—Maintainability, Testability, Deployability, Scalability/Elasticity, and Availability/Fault Tolerance—which feed Agility, Speed-to-Market, and Competitive Advantage.

### Section-by-Section Map

- **3.1 · Business Drivers & The Water Glass Analogy:** Rapid market shifts (mergers, acquisitions, surging user volume) fill monolithic server capacity fast—like a full water glass (Figure 3-1) where buying another identical glass still yields a full glass. Splitting the application into modular parts pours water into two half-full glasses (Figure 3-2), creating headroom for growth. Business justification rests on two executive outcomes: Speed-to-Market (via Agility) and Competitive Advantage (Speed-to-Market + Scalability + Availability).
  - Architectural modularity does not strictly require distributed services—modular monoliths and microkernel styles also improve maintainability, testability, and deployability.
  - Use the water glass analogy to communicate capacity headroom clearly to C-level executives.
  - 'Nothing else worked' is never an acceptable business case for a costly migration.
- **3.2 · Maintainability, Testability, and Deployability (The Agility Triad):** Agility is a composite characteristic built from three measurable drivers. Maintainability (assessed via coupling, cohesion, cyclomatic complexity, size, and domain vs. technical partitioning, plus von Zitzewitz's ML metric) shrinks change scope from application-level (layered monolith) to domain-level (service-based) to function-level (microservices). Testability improves ease and completeness of testing by narrowing regression scope, while Deployability improves ease, frequency, and risk—though excessive inter-service chatter degrades both back into a 'big ball of distributed mud' (Matt Stine's warning).
  - Adding an expiry date to Wishlist spans 3 teams and all layers in a layered monolith, but only 1 service in a domain-partitioned design.
  - As inter-service coupling rises, testability and deployability collapse rapidly.
  - If microservices must be deployed together in a specific order, put them back in a monolith (Matt Stine).
- **3.3 · Scalability, Elasticity, and Availability / Fault Tolerance:** Scalability handles gradual growth in concurrent load (driven by modularity), whereas Elasticity handles sudden, erratic traffic spikes like concert ticket drops and relies on low Mean Time to Startup (MTTS), driven by fine granularity. Availability/Fault Tolerance keeps core features alive when non-critical parts crash (e.g., Survey or Reporting crashing without bringing down Ticketing)—provided callers do not depend synchronously on the failing service.
  - Scalability = gradual concurrent growth (function of modularity); Elasticity = sudden spikes requiring low MTTS (function of granularity).
  - Load-balancing identical monolith instances does not fix bug-induced crashes (the same bug kills every instance).
  - Synchronous dependencies negate fault-tolerance isolation across distributed services.
- **3.4 · Sysops Squad Saga: Building the Business Case & ADR:** Addison and Austen map concrete Sysops Squad pain points to modularity drivers: 30% commented-out tests and slow regressions -> Testability; monthly risky releases with code freezes -> Deployability; crashes caused by Survey and Reporting killing core ticketing -> Fault Tolerance; freezes above 25 concurrent ticket users or during daytime operational reports -> Scalability and database load. They formalize the migration in an ADR detailing both expected benefits and real consequences (delayed features, cost, pipeline rework, database split).
  - Diagnose root causes with production metrics before pitching decomposition (e.g., proving Reporting/Survey caused the freezes).
  - An honest ADR lists negative consequences (feature delays, migration cost, operational complexity) alongside benefits to earn executive trust.

### Theoretical Foundation

Architectural modularity is a means, never an end. Breaking a working monolith into distributed services incurs immediate penalties in network latency, distributed debugging, deployment complexity, and temporary feature slowdown. Consequently, every restructuring initiative must trace directly from observable operational or delivery pain points through five technical modularity drivers—Maintainability, Testability, Deployability, Scalability/Elasticity, and Availability/Fault Tolerance—up to business outcomes: Speed-to-Market and Competitive Advantage.

Importantly, modularity exists along a spectrum rather than a monolith-vs-microservices binary. Technical partitioning in a layered monolith smears every domain change across UI, business, and database layers, forcing cross-team coordination and application-wide regression tests. Domain partitioning inside a modular monolith or microkernel already captures significant maintainability, testability, and deployability gains without network overhead. Distributed styles (service-based architecture and microservices) become justified specifically when independent scalability, rapid elastic startup (low MTTS), or strict fault isolation are required.

Finally, modularity's benefits are fragile: they erode rapidly as runtime coupling grows. When fine-grained services depend synchronously on one another to complete a single business transaction, testing scope expands across all participants, deployment risk returns to lockstep releases, elasticity bottlenecks on the slowest service, and one service failure cascades across callers. True modularity therefore requires balancing structural decomposition with minimal inter-service coupling.

### Principles & Heuristics

- **Tie Modularity to Measurable Business Drivers:** Never justify breaking up a monolith on frustration alone; map measured production and delivery failures directly to the five modularity drivers and executive outcomes. *(Executives fund risk reduction, speed-to-market, and uptime—not abstract architectural elegance.)*
- **Distinguish Modularity from Distribution:** Evaluate modular monoliths and service-based architectures before jumping to microservices if Maintainability, Testability, and Deployability are the sole drivers. *(Domain partitioning inside a single deployment avoids network and distributed data overhead when independent elasticity and process-level fault isolation are unnecessary.)*

### Inspected Diagrams & Visual Models

#### Figure 3-3 (p. 68) — The Drivers for Modularity and Their Relationships

- **What it shows:** A causal hierarchy (PDF p. 68) showing Competitive Advantage at the top fed by Availability, Speed-to-Market, and Scalability; Speed-to-Market is driven by Agility, which in turn is composed of Deployability, Testability, and Maintainability.
- **Key insight:** This single diagram turns abstract engineering complaints into a board-ready business case connecting technical architecture metrics directly to market competitiveness.

```text
                +------------------------+
                | Competitive Advantage  |
                +-----------+------------+
             /              |              \
            v               v               v
      Availability   +--------------+   Scalability
    (Fault Tolerance)|Speed-to-Market|   (& Elasticity)
                     +------+-------+
                            |
                            v
                      +-----------+
                      |  Agility  |
                      +-----+-----+
                 /          |          \
                v           v           v
          Deployability Testability Maintainability
```

### Worked Practical Examples

#### Evidence-Backed Business Case Matrix for Monolith Decomposition

- **Scenario:** Business sponsors threaten to cancel the Sysops Squad product line after repeated crashes, lost tickets, and painfully slow monthly releases.
- **Implementation:** Gather hard metrics (30% broken tests, monthly release freezes, crash attribution showing Survey/Reporting killing core Ticketing, and load tests showing freezes at >25 concurrent ticket users or concurrent reporting queries), map each to a modularity driver, and publish an honest ADR.

```text
SYSOPS SQUAD MODULARITY BUSINESS CASE MATRIX
+----------------------------------------+----------------------+----------------------------+
| Measured Production / Delivery Symptom | Modularity Driver    | Architectural Remedy       |
+----------------------------------------+----------------------+----------------------------+
| 30% obsolete tests; full suite per fix | Testability          | Domain-scoped test suites  |
| Monthly releases w/ code freezes       | Deployability        | Independent service deploys|
| Survey/Reporting crashes kill Ticketing| Fault Tolerance      | Process & DB isolation     |
| Freezes at >25 users / daytime reports | Scalability          | Split Reporting + Ticketing|
| Hard to locate code; fixes break peers | Maintainability      | Domain-partitioned modules |
+----------------------------------------+----------------------+----------------------------+
Accepted Consequences in ADR: Feature freeze during migration, higher infra/CI work, DB split.
```

- **Outcome:** Sponsors approve funding and timeline because the technical plan directly resolves customer churn and operational freezes with transparent trade-offs.

### How to Apply

1. Instrument production and delivery pipelines to pinpoint exact causes of outages, slow changes, and bottlenecks.
2. Map every verified pain point to the five modularity drivers (Maintainability, Testability, Deployability, Scalability/Elasticity, Availability).
3. Determine whether a modular monolith suffices (Agility triad only) or if distributed deployment is required (Scalability/Elasticity/Fault Tolerance).
4. Translate technical drivers into Speed-to-Market and Competitive Advantage using clear executive analogies (like the water glass).
5. Write an ADR candidly stating migration cost, feature delivery delays, and operational prerequisites.

- **Where to use:** Before initiating any monolith-to-distributed migration, platform re-architecture, or executive funding pitch for structural refactoring.
- **When to avoid:** Avoid pitching microservices modularity when the real bottleneck is missing CI/CD automation, poor test hygiene, or unindexed SQL queries that can be fixed inside the monolith at a fraction of the cost.
- **Verification check:** Every proposed split traces to a quantified modularity driver and has baseline metrics (deployment frequency, test duration, MTTS, failure isolation) to validate post-migration improvement.

### Engineering Trade-Offs

- **Modular Monolith vs. Service-Based Architecture vs. Microservices** Modular monoliths deliver strong maintainability and domain isolation with zero network overhead, but poor elasticity and fault isolation. Service-based architecture offers domain-level scalability and safer migration while keeping a shared database. Microservices maximize function-level change scope, elasticity (low MTTS), and fault tolerance, but impose maximum distributed complexity.
- **Finer Granularity for Elasticity vs. Inter-Service Communication Overhead** Smaller services start up faster (low MTTS) to absorb erratic spikes, but if splitting forces synchronous calls across multiple services to serve one request, scalability, testability, deployability, and fault tolerance all degrade sharply.

### Anti-Patterns & AI-Era Traps

- Migration by Desperation: Pitching 'break up the monolith because patching stopped working' without linking symptoms to modularity drivers.
- Big Ball of Distributed Mud: Splitting a monolith into tightly coupled services that must be tested and deployed in lockstep.
- Conflating Scalability with Elasticity: Scaling coarse-grained services that take minutes to boot when the business actually suffers 5-second traffic spikes.
- LLM Trap — Premature Microservice Scaffolding: Prompting an AI assistant to scaffold a distributed microservices stack for a brand-new product before validating domain boundaries or modularity drivers, locking in operational tax from day one.

### Big-Picture Connections

- **fundamentos-arq** (Architecture Characteristics & Modularity Star Ratings): Directly references FSA2's star ratings comparing Layered Monolith, Service-Based, and Microservices across scalability, elasticity, testability, and deployability.
- **philosophy-design** (Modular Design & Change Amplification): The Wishlist expiry-date example across layers is an architectural-scale manifestation of Ousterhout's 'change amplification' symptom.

---

## Ch. 4: Architectural Decomposition

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** I · Pulling Things Apart
- **Pages:** pp. 63–80 (PDF pp. 81–98)
- **Focus:** Decomposability Metrics & Strategies
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#architectural-decomposition

> **Core idea:** Before touching a monolith, evaluate whether it is actually decomposable using Afferent/Efferent coupling, Abstractness, Instability, and Distance from the Main Sequence—then choose systematically between Component-Based Decomposition (for structured codebases) and Tactical Forking (for unstructured Big Balls of Mud), avoiding the ad-hoc Elephant Migration Anti-Pattern.

### Section-by-Section Map

- **4.1 · Avoiding the Elephant Migration Anti-Pattern & Decision Tree:** Eating the monolith 'one bite at a time' without a holistic structural view (such as randomly extracting Reporting or Knowledge Base first) is the Elephant Migration Anti-Pattern, which almost always creates a distributed monolith. Figure 4-1 presents the systematic decision tree: confirm modularity is justified -> test whether the codebase is decomposable -> choose Component-Based Decomposition if definable components exist, or Tactical Forking if it is an unstructured mess.
  - Ad-hoc 'one bite at a time' extraction produces a Big Ball of Distributed Mud.
  - Not every legacy codebase is decomposable—some are better kept intact or rewritten.
  - Internal codebase structure dictates whether extraction or deletion is the safer migration path.
- **4.2 · Coupling Metrics: Ca, Ce, Abstractness, Instability & Main Sequence:** To assess internal structural health objectively, architects measure Afferent coupling (Ca, incoming connections) and Efferent coupling (Ce, outgoing connections) from Yourdon & Constantine, plus Robert Martin's derived metrics: Abstractness A = sum(ma)/(sum(mc)+sum(ma)), Instability I = Ce/(Ce+Ca), and Distance from the Main Sequence D = |A + I - 1|. Graphing components exposes outliers in the Zone of Pain (low A, low I—rigid, concrete, brittle code) and the Zone of Uselessness (high A, high I—over-abstracted, unused code).
  - Inspect Abstractness (A) and Instability (I) together via D = |A + I - 1|; I near 0 is stable only if A is high, otherwise it is rigid.
  - Tools like JDepend (Java) and NDepend (.NET) visualize package coupling matrices and Main Sequence distance.
  - If most components sit deep in the Zone of Pain or Uselessness, refactoring may cost more than rewriting.
- **4.3 · Component-Based Decomposition & Service-Based Stepping-Stone:** When namespaces/directories express definable components (like penultimate.ss.ticket.assign), build services from components—never individual classes. Component-based decomposition methodically refactors components inside the monolith first, then extracts coarse-grained domain services into a Service-Based Architecture. Using Service-Based Architecture as a stepping-stone lets teams defer database splitting, containerization, and org changes while learning which domains actually warrant fine-grained microservices.
  - Build services from architectural components (namespaces/packages), not individual classes.
  - Use Service-Based Architecture as a low-risk stepping-stone before committing to full microservices.
  - Service boundaries emerge organically from component domain grouping instead of upfront guesswork.
- **4.4 · Tactical Forking & Sysops Squad Selection ADR:** Named by Fausto De La Torre, Tactical Forking treats a chaotic Big Ball of Mud like sculpting marble: clone the entire monolith into multiple copies (one per target team/service) and iteratively delete unwanted code rather than trying to untangle and extract tangled dependencies. It starts fast with zero upfront analysis, but leaves duplicated latent code, inconsistent shared-code naming, and unimproved internal quality. Because Sysops Squad components cluster along the Main Sequence with clear namespaces, Addison and Austen select Component-Based Decomposition and record the ADR.
  - In chaotic codebases, deletion + compilation/test verification is dramatically easier than dependency extraction.
  - Tactical Forking is tactical (fast rescue), not strategic (clean long-term code structure).
  - Sysops Squad chooses Component-Based Decomposition to avoid maintaining duplicated infrastructure/persistence code across forks.

### Theoretical Foundation

Decomposing a monolith fails most often because teams skip structural triage. Attempting to carve out services ad hoc ('eating the elephant one bite at a time') ignores hidden coupling webs and reliably produces a distributed monolith—retaining every problem of the monolith while adding network latency and distributed failure modes. Architects therefore begin by quantifying internal balance with afferent coupling (Ca), efferent coupling (Ce), abstractness (A), instability (I), and Distance from the Main Sequence (D = |A + I - 1|).

The Main Sequence chart exposes structural pathologies immediately. Components clustered near (I=0, A=0) sit in the Zone of Pain: concrete, heavily depended-upon modules that are brittle and expensive to change (e.g., tightly coupled persistence utilities). Components near (I=1, A=1) sit in the Zone of Uselessness: over-engineered abstractions nobody uses. Healthy components balance concreteness and stability along the A + I = 1 diagonal, indicating the codebase can withstand controlled component refactoring.

Once decomposability is confirmed, structure dictates strategy. Codebases with recognizable namespaces/packages benefit from Component-Based Decomposition—incrementally refining components inside the monolith before extracting domain services into a Service-Based Architecture stepping-stone. Conversely, when a business-critical Big Ball of Mud lacks discernible components and needs urgent separation, Tactical Forking bypasses extraction paralysis by cloning the codebase and chipping away unused code via compiler-verified deletion, trading short-term speed against duplicated shared code and leftover internal mess.

### Principles & Heuristics

- **Measure Structural Health Before Decomposing:** Run Ca, Ce, Abstractness, Instability, and Main Sequence analysis before choosing between keeping the monolith, tactical forking, or component-based decomposition. *(Moving a large structure with a rotten foundation risks catastrophic failure; metrics reveal early whether refactoring or rewriting is viable.)*
- **Build Services from Components, Not Classes:** Treat namespace/package components as the atomic building blocks of services and transition through Service-Based Architecture before finer microservices. *(Class-level extraction entangles developers in low-level dependencies, whereas component-level extraction aligns cleanly with bounded contexts and defers premature database splitting.)*

### Inspected Diagrams & Visual Models

#### Figure 4-1 (p. 83) — Decision Tree for Selecting a Decomposition Approach

- **What it shows:** A flowchart (PDF p. 83) with three gates: (1) Is modularity justified? (No -> Keep monolith), (2) Is the codebase decomposable? (No -> Keep monolith / rewrite), (3) Are there definable components? (No -> Tactical forking; Yes -> Component-based decomposition), leading to a distributed application.
- **Key insight:** Decomposition is gated by business justification first, structural health second, and component clarity third.

```text
[Monolithic Application]
           |
           v
  <Is modularity justified?> --No--> [Keep Monolith]
           | Yes
           v
  <Is codebase decomposable?> --No--> [Keep Monolith / Rewrite]
           | Yes
           v
  <Definable components?> --No--> [Tactical Forking] --------+
           | Yes                                              v
           +---------------> [Component-Based Decomp] -> [Distributed App]
```

#### Figure 4-3 & Figure 4-4 (p. 88) — Distance from the Main Sequence & Zones of Pain / Uselessness

- **What it shows:** Plots Abstractness (A, vertical 0..1) against Instability (I, horizontal 0..1) with the diagonal Main Sequence from (0,1) to (1,0), perpendicular distance D = |A + I - 1| (Fig 4-3, p. 87), Zone of Pain at bottom-left (A≈0, I≈0), and Zone of Uselessness at top-right (A≈1, I≈1) (Fig 4-4, p. 88).
- **Key insight:** Balanced components hug the diagonal (D near 0); clustering in the Zone of Pain warns of brittle, concrete god-modules that resist extraction.

```text
Abstractness (A)
1.0 | * (0,1)                [ ZONE OF USELESSNESS ]
    |   \                    (Too abstract, unused)
    |     \  Main Sequence
    |       \ (A + I = 1)
    |         \  D = |A + I - 1|
    | [ZONE OF  \
    |   PAIN]     \
0.0 +---------------*-------> Instability (I)
   0.0             1.0
  (Rigid, concrete, hard to change)
```

### Worked Practical Examples

#### Computing Main Sequence Metrics & Selecting Sysops Squad's Strategy

- **Scenario:** Before splitting Sysops Squad, Addison and Austen need objective evidence of whether the codebase can be refactored cleanly and whether Tactical Forking or Component-Based Decomposition fits better.
- **Implementation:** Calculate A, I, and D per package via JDepend/NDepend (or custom AST script), verify most components fall near the Main Sequence, then evaluate team topology and shared persistence code in an ADR.

```text
// Main Sequence Metric Computation per Component
// A = ma / (mc + ma)      [abstract classes+interfaces / total types]
// I = Ce / (Ce + Ca)      [outgoing deps / (outgoing + incoming deps)]
// D = |A + I - 1|         [0.0 = ideal balance, >0.5 = inspect outlier]

Component            | Ca | Ce |  A   |  I   |  D   | Diagnosis
---------------------+----+----+------+------+------+---------------------
ss.ticket.assign     |  2 |  3 | 0.35 | 0.60 | 0.05 | Healthy (Main Seq)
ss.billing.payment   |  3 |  4 | 0.40 | 0.57 | 0.03 | Healthy (Main Seq)
ss.legacy.dbhelper   | 18 |  1 | 0.00 | 0.05 | 0.95 | ZONE OF PAIN (rigid)

Decision: Majority on Main Sequence + clear namespaces -> Component-Based Decomposition.
```

- **Outcome:** The team avoids duplicating shared logging/security/DB code across forked repos and allows service boundaries to emerge safely through component grouping.

### How to Apply

1. Confirm modularity is business-justified (Chapter 3) before starting decomposition.
2. Run static analysis (JDepend, NDepend, Sonar, or AST scripts) to compute Ca, Ce, A, I, and D per package/namespace.
3. Plot components on the Main Sequence chart; flag Zone of Pain and Zone of Uselessness clusters.
4. If components are clearly identifiable and mostly balanced, choose Component-Based Decomposition with Service-Based Architecture as a stepping-stone.
5. If the system is an unstructured Big Ball of Mud requiring urgent split, choose Tactical Forking—and budget follow-up refactoring to remove latent dead code.

- **Where to use:** Phase zero of any monolith modernization or legacy extraction roadmap.
- **When to avoid:** Do not apply Tactical Forking when shared business/infrastructure code changes frequently and multiple teams cannot tolerate synchronizing duplicated fixes across clones.
- **Verification check:** A Main Sequence report exists for all top-level packages, and an ADR records the chosen decomposition approach with team and duplication consequences.

### Engineering Trade-Offs

- **Component-Based Decomposition vs. Tactical Forking** Component-Based Decomposition is slower upfront and requires definable component boundaries, but yields cleaner architecture, less duplicated shared code, and emergent service boundaries. Tactical Forking starts immediately on messy Big Balls of Mud via deletion, but leaves latent dead code, duplicated shared logic, and requires splitting into separate teams immediately.
- **Refactor Existing Monolith vs. Complete Rewrite** Refactoring preserves hard-won domain edge cases and delivers incremental value if components lie near the Main Sequence. Rewriting avoids inheriting Zone-of-Pain structural rot, but carries massive schedule risk and lost implicit business rules.

### Component-Based Decomposition vs. Tactical Forking

| Criterion | Component-Based Decomposition | Tactical Forking |
| --- | --- | --- |
| Best suited codebase | Structured monolith with recognizable namespaces/packages | Unstructured Big Ball of Mud with tangled dependencies |
| Core mechanism | Iterative extraction & refactoring of components into domain services | Clone entire monolith per service and delete unwanted code |
| Upfront analysis & speed | Slower start; requires sizing, flattening, and dependency mapping | Immediate start; minimal upfront analysis |
| Code duplication & quality | Minimizes duplication; improves internal modularity | High duplication of shared code; latent dead code and unchanged internal mess |
| Service boundaries & teams | Boundaries emerge naturally; single collaborative team can refactor together | Must guess service boundaries upfront and split into parallel teams per fork |

### Anti-Patterns & AI-Era Traps

- Elephant Migration Anti-Pattern: Extracting arbitrary pieces one bite at a time without analyzing holistic component structure or data dependencies.
- Evaluating Instability Alone: Assuming I = 0 always means 'healthy stability' when A = 0 actually means a rigid Zone-of-Pain module.
- Building Services from Individual Classes: Carving services at class granularity instead of cohesive component namespaces.
- LLM Trap — Blind File-by-File Extraction: Asking an AI agent to 'extract the reporting feature into a microservice' without running dependency/Main-Sequence analysis causes the agent to copy half the monolith's helper classes into a brittle distributed monolith.

### Big-Picture Connections

- **legacy-code** (Sprout/Wrap vs. Dependency Breaking in Legacy Code): Tactical Forking complements WELC's pragmatism for messy legacy systems—using compiler feedback to safely delete dead paths when clean extraction is blocked by tangled dependencies.
- **philosophy-design** (Over-Abstraction vs. Shallow/Rigid Modules): The Zone of Uselessness directly mirrors Ousterhout's over-abstracted pass-through layers, while the Zone of Pain reflects rigid, unencapsulated concrete code.

---

## Ch. 5: Component-Based Decomposition Patterns

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** I · Pulling Things Apart
- **Pages:** pp. 81–130 (PDF pp. 99–148)
- **Focus:** Six Decomposition Patterns
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#component-based-decomposition-patterns

> **Core idea:** Safe monolith-to-distributed migration follows six sequential component refactoring patterns—Identify and Size, Gather Common Domain Components, Flatten Components, Determine Component Dependencies, Create Component Domains, and Create Domain Services—each paired with automated CI/CD fitness functions so ongoing maintenance does not undo structural progress.

### Section-by-Section Map

- **5.1 · Pattern 1: Identify and Size Components (+ Architecture Stories):** Catalog every architectural component (namespace/directory) and measure size by total source code statements (more reliable than file count or LOC) and percentage of total codebase—aiming for components within 1–2 standard deviations of the mean. In Sysops Squad (82,931 statements), Reporting (ss.reporting) occupies 33% (27,765 statements, 162 files), so Addison writes an Architecture Story (distinct from user stories and tech-debt stories) to split it into Reporting Shared, Ticket Reports, Expert Reports, and Financial Reports. Govern via CI fitness functions for component inventory, max percent threshold (e.g., >10%), and standard deviation outliers (>3σ).
  - Measure component size by statements and % of total codebase, not class count or raw lines of code.
  - Split disproportionately large components along functional subdomains (if subdomains exist); otherwise leave them intact.
  - Use Architecture Stories to schedule urgent structural refactoring tied to business drivers.
- **5.2 · Pattern 2: Gather Common Domain Components:** Consolidate duplicated business domain logic (distinct from cross-cutting infrastructure like logging/security) so you do not spawn redundant services after splitting. Detect candidates via shared class usage (e.g., SMTPConnection) or matching namespace leaf names (e.g., *.audit, *.notify). In Sysops Squad, Customer Notification (CA=2), Ticket Notify (CA=2), and Survey Notify (CA=1) consolidate into ss.notification (CA=5—total incoming coupling stays 5, eliminating duplication without worsening overall coupling). Govern via CI alerts for repeated leaf node names and shared source files (with exclusion lists).
  - Separate shared domain functionality (notification, auditing) from shared infrastructure (logging, metrics, auth).
  - Always re-check afferent coupling (CA) after consolidation to ensure you are not creating an overly coupled god-component.
  - Maintain exclusion lists in CI fitness functions to prevent alert fatigue from legitimately common leaf names like .validate.
- **5.3 · Pattern 3: Flatten Components (Eliminating Orphaned Classes):** A component must reside strictly in a leaf node of the namespace/directory tree. When a namespace is extended (e.g., ss.survey extended by ss.survey.templates), the parent becomes a root namespace (subdomain), and any code left inside it becomes orphaned classes that confuse service extraction. Flatten either downward (collapsing ss.survey.templates into ss.survey because it rarely changes) or upward (splitting ss.ticket's 45 orphaned classes into ss.ticket.maintenance, ss.ticket.completion, and ss.ticket.shared). Naming shared leaf nodes uniquely (e.g., .sharedcode) lets you quantify total shared code %—if >45%, distributed migration risks shared-library hell. Govern with a CI fitness function ensuring zero source files exist in non-leaf root namespaces.
  - Components live ONLY in leaf namespaces; non-leaf root namespaces are subdomains and must contain zero source files.
  - Flatten downward when child complexity is unjustified, or upward into new leaf components (including .shared) when subdomains diverge.
  - The total % of statements in *.sharedcode components is a strong feasibility indicator for distributed migration.
- **5.4 · Pattern 4: Determine Component Dependencies (Golf Ball / Basketball / Airliner):** Analyze cross-component (inter-namespace) dependencies—ignoring internal class coupling inside a component—to answer three executive questions: Is migration feasible? What is the rough effort (Golf Ball = easy refactoring, Basketball = mixed refactor/rewrite, Airliner = unfeasible, full rewrite)? Filter out compile-time shared libraries (like ss.ticket.shared and ss.reporting.shared) to see true runtime functional dependencies. Govern with CI limits on total coupling (CT = CA + CE <= threshold, e.g., 15) and explicit ArchUnit prohibitions between specific components.
  - Component dependency diagrams act as a radar showing what the future distributed service dependency graph will look like.
  - Filter out compile-time shared-library components when assessing functional runtime coupling.
  - Splitting a high-CA component into a small coupled piece and a large independent piece can dramatically slash coupling.
- **5.5 · Pattern 5: Create Component Domains:** Collaborate with product owners to group related components into logical domains and refactor namespaces hierarchically so the second node denotes the domain (e.g., ss.customer.billing.payment: context.domain.subdomain.component). In Sysops Squad, Addison, Austen, and Parker group all 20 components into 5 cohesive domains: Ticket (including KB and Survey), Customer (Profile, Billing, Support Contract), Reporting, Admin (Experts, Users), and Shared (Login, Notification). Govern with an ArchUnit fitness function restricting all packages under the root context to the approved domain list.
  - A single service typically has a 1-to-many relationship with components.
  - Always align domain grouping with business stakeholders (Product Owners)—leftover 'misfit' components signal misaligned domain boundaries.
  - Encode domain membership directly in the namespace hierarchy before extracting any code out of the monolith.
- **5.6 · Pattern 6: Create Domain Services:** Only after ALL component domains have been aligned and refactored inside the monolith, physically extract each component domain into a separately deployed domain service sharing the existing database—establishing a Service-Based Architecture. Extracting incrementally before finalizing all domain boundaries causes painful rework when a component (like Survey) is later reassigned to another domain. Govern each extracted domain service with an ArchUnit rule ensuring all classes inside it belong exclusively to that service's domain namespace.
  - Finish Pattern 5 (all domain alignments) completely before executing Pattern 6 (physical extraction).
  - Service-Based Architecture lets teams validate domain boundaries in production before paying for database splitting or fine-grained microservices.
  - Keep domain services governed internally so they do not decay into unstructured mini-monoliths.

### Theoretical Foundation

Seat-of-the-pants monolith migrations fail because teams extract services while the underlying source code is still structurally ambiguous—oversized god-components, duplicated domain logic, orphaned classes buried in parent packages, and unmeasured cross-component coupling webs. Component-Based Decomposition replaces guesswork with a deterministic six-step pipeline executed inside the monolith first (Patterns 1–5) before any network boundary is introduced (Pattern 6).

A crucial insight of this methodology is that namespaces and directory structures serve as the physical manifestation of architectural intent. By enforcing three crisp structural invariants—balanced component statement sizes, zero orphaned classes in root namespaces, and domain-aligned namespace prefixes—architects make the monolith readable both by humans and by automated static-analysis tools. Because real production monoliths remain moving targets under active feature development throughout a migration, every pattern is paired with CI/CD fitness functions that detect drift immediately.

Stopping initially at Pattern 6 (Create Domain Services -> Service-Based Architecture) deliberately decouples functional partitioning from data decomposition and microservices operational complexity. Teams achieve independent domain deployments and observe live operational profiles before deciding in Chapters 6 and 7 which databases must be split and which domains truly warrant finer-grained microservices.

### Principles & Heuristics

- **Refactor Inside the Monolith Before Extracting Over the Network:** Complete Patterns 1 through 5 (sizing, consolidating, flattening, dependency mapping, domain alignment) inside the monolith before physically moving code into domain services in Pattern 6. *(In-process refactoring is cheap and compiler-checked; moving components across already-deployed services multiplies coordination and contract churn.)*
- **Leaf-Node Only Components (Zero Orphaned Classes):** Keep source code exclusively in leaf namespaces/directories; parent root namespaces represent subdomains and must never hold source files. *(Eliminates ambiguity about which component or service owns a class and enables deterministic automated governance via static analysis.)*

### Inspected Diagrams & Visual Models

#### Figure 5-1 (p. 101) — Component-Based Decomposition Pattern Flow and Usage

- **What it shows:** A six-step roadmap diagram (PDF p. 101) starting from a Monolithic Application -> (1) Identify and size components -> (2) Gather common domain components -> (3) Flatten components -> (4) Determine component dependencies -> (5) Create component domains -> (6) Create domain services -> optional transition to Microservices.
- **Key insight:** The first five patterns reshape the monolith safely in place; Pattern 6 crosses the process boundary to Service-Based Architecture, making microservices an optional, informed next step rather than a leap of faith.

```text
[ Monolithic Application ]
            |
            v
  1. Identify & Size Components      ---> 2. Gather Common Domain Components
                                                         |
                                                         v
  4. Determine Component Deps        <--- 3. Flatten Components (leaf-only)
            |
            v
  5. Create Component Domains        ---> 6. Create Domain Services (SBA)
                                                         |
                                                         v (only where justified)
                                                 [ Microservices ]
```

#### Figure 5-21 (p. 146) — Create Domain Services — Extracting Aligned Domains from the Monolith

- **What it shows:** Shows the Sysops Squad monolith after Pattern 5 containing cleanly separated User Interface, Customer, Admin, Shared, Ticket, and Reporting domains; the Reporting domain is extracted out into a separately deployed Reporting Service while continuing to connect to the shared Database and being called remotely by the UI (PDF p. 146).
- **Key insight:** Extracting pre-aligned domains one by one into a Service-Based Architecture allows controlled production rollout without tackling database decomposition simultaneously.

```text
+----------------------------------+        +--------------------+
| Monolith (in transition)         |        | Reporting Service  |
|  [ User Interface ]--------------+------->| (separately        |
|  [ Customer domain ]             | remote |  deployed domain)  |
|  [ Admin domain ]                |        +---------+----------+
|  [ Shared domain ]               |                  |
|  [ Ticket ]  [..Reporting..]     |                  |
+-----------------+----------------+                  |
                  |                                   |
                  +------------> [ Shared DB ] <------+
```

### Worked Practical Examples

#### Full ArchUnit Governance Suite Across Decomposition Patterns 4, 5, and 6

- **Scenario:** While Sysops Squad undergoes a multi-month migration, developers keep shipping features in the monolith and could accidentally introduce forbidden cross-component calls, unauthorized domains, or misplaced classes inside extracted domain services.
- **Implementation:** Encode the book's ArchUnit governance checks (Examples 5-9, 5-10, and 5-11) directly into the CI pipeline alongside statement-size and leaf-node-only scripts.

```text
// Pattern 4 (Ex 5-9): Forbid cross-component dependency
noClasses().that().resideInAPackage("..ss.ticket.maintenance..")
  .should().accessClassesThat().resideInAPackage("..ss.expert.profile..")
  .check(myClasses);

// Pattern 5 (Ex 5-10): Restrict root namespace to approved domains only
classes()
  .should().resideInAPackage("..ss.ticket..")
  .orShould().resideInAPackage("..ss.customer..")
  .orShould().resideInAPackage("..ss.reporting..")
  .orShould().resideInAPackage("..ss.admin..")
  .orShould().resideInAPackage("..ss.shared..")
  .check(myClasses);

// Pattern 6 (Ex 5-11): Keep extracted Ticket Domain Service pure
classes().should().resideInAPackage("..ss.ticket..").check(ticketServiceClasses);
```

- **Outcome:** Continuous delivery proceeds safely during migration because any package drift, orphaned class, or illegal cross-domain reference fails CI immediately.

### How to Apply

1. Run Pattern 1: Inventory all components, sum statements & % per component, and split statistical outliers (>1–2σ or oversized %) into subdomains via Architecture Stories.
2. Run Pattern 2: Consolidate duplicated domain components (e.g., *.notify) after verifying combined afferent coupling (CA).
3. Run Pattern 3: Flatten all namespaces so source code exists exclusively in leaf nodes; move shared domain code into uniquely named *.sharedcode leaf components.
4. Run Pattern 4: Generate component dependency diagrams (filtering out compile-time shared libs) to classify effort (Golf Ball / Basketball / Airliner) and break hot coupling points.
5. Run Pattern 5: Co-design domain groupings with Product Owners and refactor namespaces to context.domain.subdomain.component.
6. Run Pattern 6: Extract completed domains one by one into separately deployed Domain Services (Service-Based Architecture), governed by CI fitness functions at every step.

- **Where to use:** Any structured monolithic codebase (Java, C#, TypeScript/Node, Python, Go) being migrated incrementally to Service-Based Architecture or Microservices.
- **When to avoid:** Avoid applying these six patterns sequentially to an unstructured Big Ball of Mud with no discernible namespaces (use Tactical Forking or rewrite instead), or extracting Pattern 6 before Pattern 5 is finished.
- **Verification check:** CI fitness functions pass with zero oversized outlier components, zero orphaned classes in root namespaces, bounded component dependencies, and strict domain package isolation inside every extracted domain service.

### Engineering Trade-Offs

- **Flattening Upward (New Leaf Components) vs. Flattening Downward (Collapsing Sub-Namespaces)** Flattening upward (e.g., splitting ss.ticket into maintenance, completion, shared) preserves granularity for volatile/complex domains, but adds more components to track. Flattening downward (collapsing ss.survey.templates into ss.survey) reduces unnecessary structural fragmentation when sub-areas change rarely.
- **Consolidating Common Domain Components vs. Keeping Them Separate** Consolidation eliminates duplicate business logic and prevents spawning duplicate services later, but increases afferent coupling (CA) on the shared component, raising change blast radius if too many unrelated domains depend on it.

### The Six Component-Based Decomposition Patterns & Their Governance Fitness Functions

| Pattern | Core Objective | Key Metric / Signal | Automated Governance Fitness Function |
| --- | --- | --- | --- |
| 1. Identify & Size Components | Catalog components & split oversized outliers | Statements count, % of codebase, std dev (1–2σ) | Track component inventory; alert if % > threshold or > 3σ |
| 2. Gather Common Domain Components | Consolidate duplicated domain logic (not infra) | Repeated leaf names, shared classes, combined CA | Alert on duplicate leaf node names & shared files (with exclusions) |
| 3. Flatten Components | Eliminate orphaned classes in root namespaces | Leaf-only code; % statements in *.sharedcode | Alert if any non-leaf (root) namespace contains source files |
| 4. Determine Component Dependencies | Assess migration feasibility & effort | Inter-component CA, CE, CT (Golf Ball / Basketball / Airliner) | Alert if CT > limit (e.g., 15); ArchUnit forbidden-dependency rules |
| 5. Create Component Domains | Group components into PO-validated domains | Namespace hierarchy context.domain.subdomain.comp | ArchUnit rule restricting root packages to approved domain list |
| 6. Create Domain Services | Extract aligned domains to Service-Based Architecture | 1 independently deployed service per domain (shared DB ok initially) | ArchUnit rule ensuring all classes in service match its domain namespace |

### Anti-Patterns & AI-Era Traps

- Extracting Before Finishing Domain Alignment: Applying Pattern 6 to one domain before finishing Pattern 5 across all domains, causing costly cross-service reshuffling later.
- Counting Files or LOC Instead of Statements: Misjudging component complexity because coding styles vary wildly in class size and formatting.
- Leaving Orphaned Classes in Parent Packages: Mixing subdomain folders with loose utility classes, making ownership ambiguous during extraction.
- LLM Trap — Putting New Helper Files in Root Folders: Coding agents frequently drop newly generated utilities or types directly into parent directories (e.g., src/ticket/utils.ts alongside src/ticket/assign/), reintroducing orphaned classes unless a CI leaf-node fitness function rejects the PR.

### Big-Picture Connections

- **fundamentos-arq** (Component-Based Thinking & Service-Based Architecture): Operationalizes FSA2's Component-Based Thinking chapter and Service-Based Architecture style into a step-by-step brownfield migration playbook.
- **legacy-code** (Safe Incremental Refactoring Under Active Maintenance): Pairs naturally with WELC's characterization tests when refactoring live monolith packages so behavior stays intact while namespaces and component boundaries shift.

