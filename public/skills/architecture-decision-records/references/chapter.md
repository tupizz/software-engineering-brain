# Reference Chapters for `architecture-decision-records`

## Ch. 1: Introduction

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** I · Foundations
- **Pages:** pp. 15–35
- **Focus:** Four Dimensions & Laws
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#introduction

> **Core idea:** Software architecture is defined across four structural dimensions—architectural characteristics, logical components, architectural style, and architectural decisions—governed by three universal laws centered on trade-offs, context, and non-binary spectrums.

### Section-by-Section Map

- **1.1 · Defining Software Architecture:** The 2nd Edition refines the definition of software architecture into four interconnected dimensions resting on the system's code structure: architectural characteristics ('-ilities' or capabilities), logical components (system behavior, domains, and workflows), architectural style (implementation starting topology), and architectural decisions (rules and constraints governing how the system is built). All architectures can only be understood within the economic and technological context of their era.
  - Architectural characteristics define system capabilities ('-ilities'), while logical components structure domain behavior.
  - Architectural style is chosen AFTER analyzing characteristics and logical components, serving as the scaffolding for implementation.
  - Architectural decisions act as explicit constraints and guardrails that guide development teams on what is allowed and forbidden.
- **1.2 · Laws of Software Architecture:** Richards and Ford establish three universal laws in the 2nd Edition. The First Law states that everything in software architecture is a trade-off, accompanied by two corollaries: if you think you found something without a trade-off, you simply haven't identified it yet (Corollary 1), and you cannot perform trade-off analysis once and be done with it (Corollary 2). The Second Law states that 'why' is more important than 'how', and the new Third Law establishes that most architectural decisions are not binary, but exist on a spectrum between extremes.
  - 1st Law: Everything in software architecture is a trade-off (Corollary 1: hidden trade-offs still exist; Corollary 2: trade-offs must be re-evaluated per context).
  - 2nd Law: 'Why' is more important than 'how'—preserving rationale prevents accidental erosion later.
  - 3rd Law (New in 2nd Ed.): Most architectural decisions lie on a continuum rather than binary yes/no choices.
- **1.3 · Expectations of an Architect:** Regardless of formal title, every software architect faces eight core expectations: making architectural decisions (guiding rather than dictating tech picks), continually analyzing architecture vitality against structural decay, staying current with industry trends (including cloud and generative AI), ensuring compliance with decisions, mastering diverse technologies (technical breadth), knowing the business domain, leading teams with strong interpersonal skills, and navigating organizational politics.
  - Guide technology choices (e.g., 'use a reactive frontend framework') instead of micro-specifying libraries unless an architectural characteristic demands it.
  - Monitor 'architecture vitality' continuously: code changes and release bottlenecks silently erode architectural properties over 3+ years.
  - Almost every architectural decision will be challenged by stakeholders—negotiation and political navigation are mandatory engineering skills.

### Theoretical Foundation

Software engineering operates in a state of dynamic equilibrium: what feels stable today shifts chaotically as small ecosystem innovations—such as open source, DevOps, containers, cloud services, and generative AI—compound into entirely new architectural possibilities. Consequently, axioms from earlier decades (like maximizing expensive shared hardware in 2002) must be continuously questioned rather than treated as timeless laws.

The four-dimensional model clarifies why architecture is far broader than boxes-and-arrows diagrams. System structure binds together four complementary concerns: capabilities (architectural characteristics), behavior (logical components), topology (architectural style), and constraints (architectural decisions). Omitting any dimension leaves teams guessing about either what the system does, how well it must operate, how it deploys, or what boundaries cannot be crossed.

In the era of generative AI, architectural judgment grows even more valuable because LLMs struggle with context-dependent trade-off analysis across changing business realities, organizational politics, and non-binary spectrums. Fulfilling the eight core expectations requires balancing technical breadth with business domain literacy, continuous compliance governance, and interpersonal leadership.

### Principles & Heuristics

- **Four Dimensions of Software Architecture:** Define every architecture explicitly across characteristics, logical components, style, and decisions before coding at scale. *(Jumping straight to an architectural style or technology stack without defining capabilities and logical behavior leads to mismatched topologies and unguided code decay.)*
- **Guide Rather Than Dictate:** Frame architectural decisions as guiding constraints rather than rigid library mandates unless a critical '-ility' requires a specific product. *(Preserving developer autonomy within clear architectural guardrails accelerates delivery while still protecting structural integrity.)*

### Inspected Diagrams & Visual Models

#### Figure 1-1 (p. 17) — The Four Dimensions of Software Architecture

- **What it shows:** A structural frame with thick black beams supporting a central grid of code modules/artifacts, flanked on all four sides by the four dimensions: Architectural Characteristics (top), Architectural Style (right), Logical Components (bottom), and Architectural Decisions (left).
- **Key insight:** In the 2nd Edition, Logical Components and Architectural Style explicitly sit alongside Characteristics and Decisions, emphasizing that architecture bridges structural capabilities, domain behavior, deployment topology, and governance rules.

```text
                [ Architectural Characteristics ]
                     (capabilities / -ilities)
            +=======================================+
            |   +-----+  +-----+  +-----+  +-----+  |
[Arch.      |   | Mod |  | Mod |  | Mod |  | Mod |  |  [Architectural
 Decisions] |   +-----+  +-----+  +-----+  +-----+  |   Style]
(rules &    |   +-----+  +-----+  +-----+  +-----+  |  (topology &
constraints)|   | Mod |  | Mod |  | Mod |  | Mod |  |   scaffolding)
            |   +-----+  +-----+  +-----+  +-----+  |
            +========||===================||========+
                     ||   System Structure ||
                  [ Logical Components / Behavior ]
```

### Worked Practical Examples

#### Isolating a Shared CRM Database Through Policy and Negotiation

- **Scenario:** Multiple enterprise applications query a large CRM database directly, making schema changes risky, customer data protection fragile, and ownership blurred.
- **Implementation:** The architect establishes an architectural decision creating application data silos—only the CRM service may touch the CRM database, while external consumers must call versioned CRM APIs—then negotiates migration timelines, cost trade-offs, and read-replica options with product owners and consuming teams.

```text
BEFORE (Shared DB Coupling):
  [Billing] ----\ 
  [Reports] -----+---> [ CRM Database ]  <-- Schema change breaks 3 apps!
  [CRM App] ----/

AFTER (Architectural Decision: Data Ownership Silo):
  [Billing] ---> [CRM API v1] ---> [CRM Service] ---> [CRM Database]
  [Reports] ---> [CRM Read Event Stream / Analytics Replica]
```

- **Outcome:** CRM gains independent schema evolution, auditable security boundaries, and clear ownership, while consuming teams accept short-term integration work in exchange for long-term stability.

### How to Apply

1. Audit your current system against all 4 dimensions: list top '-ilities', map logical components, name the physical style, and inventory active architectural decisions.
2. Document the 'why' (context and rejected alternatives) alongside every major decision, never just the 'how'.
3. Convert binary debates ('monolith vs microservices', 'sync vs async') into spectrum evaluations grounded in current business constraints.
4. Schedule recurring architecture vitality reviews (quarterly) covering code structure, test/deploy pipelines, and emerging ecosystem shifts.

- **Where to use:** Greenfield project kickoffs, role transitions from senior developer to architect, and periodic health audits of systems older than 2–3 years.
- **When to avoid:** Avoid turning architectural governance into heavy bureaucracy for throwaway prototypes or trivial CRUD scripts where decisions are cheaply reversible.
- **Verification check:** Can a newly onboarded engineer explain the system's top 3 architectural characteristics, logical component map, chosen style, and the rationale ('why') behind the last 5 major decisions within 15 minutes?

### Engineering Trade-Offs

- **Should architects prescribe exact frameworks or set higher-level guiding principles?** Guiding principles preserve team autonomy and local expertise, reducing friction and bottlenecks. Prescribing exact technologies is justified only when organizational interoperability, hiring/supportability, or a strict architectural characteristic (such as latency or compliance) demands uniformity.
- **Standardize one architectural answer company-wide vs re-evaluate trade-offs per system?** Company-wide standards reduce cognitive load and platform sprawl, but Corollary 2 warns that freezing a single trade-off analysis fails across divergent contexts (e.g., mandating choreography everywhere breaks complex error-handling workflows). Standardize guardrails and platform primitives, not context-blind topologies.

### Anti-Patterns & AI-Era Traps

- Assuming an architectural pattern or cloud service has 'zero trade-offs' (violating First Law Corollary 1).
- Cargo-culting outdated architectural axioms from a previous decade without re-evaluating modern DevOps, open source, and cloud economics.
- LLM trap: Asking an AI coding assistant 'What is the best architecture for an e-commerce app?' and adopting its generic answer without supplying business constraints, team topology, and trade-off priorities.

### Big-Picture Connections

- **arch-hard-parts** (Modern trade-off analysis when there are no best practices): SAHP directly operationalizes FSA2's First Law across distributed architectures where every structural choice carries competing costs.
- **pragmatic-programmer** (Good-enough software & reversibility): Both books emphasize contextual pragmatism over theoretical perfection and treating architectural decisions as evolving commitments.

---

## Ch. 21: Architecture Decisions

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** III · Techniques and Soft Skills
- **Pages:** pp. 641–666
- **Focus:** ADRs, Anti-Patterns & GenAI
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#architecture-decisions

> **Core idea:** Effective architectural decision-making overcomes three cascading antipatterns—Covering Your Assets, Groundhog Day, and Email-Driven Architecture—by capturing architecturally significant choices in lightweight, versioned Architecture Decision Records (ADRs) containing rationale, trade-offs, and automated compliance checks.

### Section-by-Section Map

- **21.1 · Three Decision Antipatterns & Architecturally Significant Criteria:** Three decision antipatterns form a progressive chain: (1) Covering Your Assets (deferring decisions out of fear—cured by waiting until the Last Responsible Moment when cost of delay exceeds risk reduction, Fig 21-1, and collaborating closely with developers); (2) Groundhog Day (re-debating decisions endlessly because technical AND business justifications—cost, time to market, user satisfaction, strategic positioning—were omitted); and (3) Email-Driven Architecture (embedding decisions inside emails instead of a single system of record, cured by sending only context + a link to affected people). Michael Nygard defines Architecturally Significant decisions across five pillars: Structure, Nonfunctional Characteristics, Dependencies, Interfaces, and Construction Techniques.
  - Every architectural decision needs BOTH technical justification AND business justification—if there is zero business value, reconsider the decision.
  - Email is a notification channel, never a document repository: send only context + a link to the canonical ADR.
  - A technology choice IS an architectural decision whenever it directly impacts a critical '-ility' (e.g., gRPC vs. REST for strict latency).
- **21.2 · Architecture Decision Records (ADRs): Structure, Lifecycle, Storage & Standards:** Popularized by Michael Nygard (2011) and supported by Nat Pryce's ADR Tools, ADRs are concise 1–2 page Markdown/AsciiDoc files with five core sections plus two strongly recommended additions (Fig 21-2): Title (numbered), Status (Proposed, Accepted, Superseded with bidirectional links e.g. 42 <-> 68, plus RFC with a review deadline!), Context (forces + alternatives), Decision (affirmative commanding voice: 'We will...' + full 'why'), Consequences (trade-offs & negative impacts), Compliance (manual or automated ArchUnit/NetArchTest governance), and Notes (author, approver, dates). Define clear approval thresholds (cost via FTE rate, cross-team impact, security). Store ADRs in a dedicated cross-org Git repo or wiki organized by `application/common`, `application/<app>`, `integration`, and `enterprise` (Fig 21-5)—also valuable for documenting standards and auditing legacy systems.
  - Write the Decision section in commanding affirmative voice ('We will use...'), never passive hedging ('I think we should...').
  - Adding a Compliance section forces architects to ask 'How will we verify this decision automatically?' before approving it.
  - Writing retrospective ADRs for existing legacy systems exposes unexamined assumptions and builds institutional memory.
- **21.3 · Leveraging Generative AI and LLMs in Architecture Decisions (2nd Edition):** New in the 2nd Edition: can LLMs make architectural decisions? Richards and Ford note that LLMs optimize for statistical probability and generic 'best practices', whereas architectural decisions require weighing trade-offs against deeply specific business goals (e.g., choosing per-payment-type services for Time-to-Market maintainability vs. one service for raw performance). Therefore, LLMs possess vast knowledge but lack contextual wisdom: use GenAI productively to brainstorm and enumerate potentially missed trade-offs for an ADR, while keeping final contextual weighting and decision ownership firmly with human architects.
  - LLMs have vast architectural knowledge, but lack contextual business wisdom to pick the 'least worst' option.
  - Best AI workflow for ADRs: ask an LLM to attack your proposal and enumerate missed trade-offs for the Consequences section.
  - Never blindly copy an LLM's 'most probable best practice' into an ADR without translating business drivers first.

### Theoretical Foundation

Architectural decisions are the explicit constraints that keep a system coherent across years of turnover. When decisions go unmade (Covering Your Assets), unjustified (Groundhog Day), or buried in inbox threads (Email-Driven Architecture), teams either stall in analysis paralysis or silently revert vital choices—like replacing latency-critical gRPC with REST two years later simply because nobody remembered why gRPC was chosen.

ADRs operationalize the Second Law ('Why is more important than how') with minimal bureaucracy. By standardizing Context, commanding Decision + rationale, Consequences (trade-offs), and Compliance (automated fitness tests) inside a single accessible repository with immutable Superseded links, ADRs double as living architecture documentation and auditable standards.

In the generative AI era, ADRs become even more valuable as human-and-machine-readable context: feeding canonical ADRs into AI coding tools prevents LLMs from violating historical constraints, while using LLMs strictly as trade-off brainstorming critics strengthens the Consequences section without surrendering contextual judgment.

### Principles & Heuristics

- **Decide at the Last Responsible Moment with Full Business + Technical Rationale:** Make architecturally significant decisions when cost of delay exceeds risk reduction, recording both technical and business justifications in a canonical ADR. *(Eliminates Covering Your Assets, Groundhog Day re-litigation, and Email-Driven loss of context in one disciplined practice.)*
- **Every Accepted ADR Must Specify Its Compliance Mechanism:** Include a Compliance section stating whether governance is manual or automated via a concrete CI fitness function. *(Unverified decisions quietly drift into dead documentation as teams evolve.)*

### Inspected Diagrams & Visual Models

#### Figure 21-2 (p. 649) — Extended 7-Section ADR Format (FSA 2nd Edition)

- **What it shows:** A structured notepad card showing all seven recommended ADR sections from top to bottom: TITLE, STATUS (Proposed, Accepted, Superseded [or RFC]), CONTEXT ('What is forcing me to make this decision?'), DECISION ('The decision and corresponding justification'), CONSEQUENCES ('What is the impact of this decision?'), COMPLIANCE ('How will I ensure compliance with this decision?'), and NOTES ('Metadata for this decision').
- **Key insight:** Adding Compliance and Notes to Nygard's original 5 sections connects architectural decisions directly to automated fitness functions and clear governance audit trails.

```text
+----------------------------------------------------------+
| ADR-076: Separate Queues for Bid Streamer & Bid Tracker  |
+----------------------------------------------------------+
| STATUS:       RFC (deadline) -> Proposed -> Accepted     |
|               (later: Superseded by ADR-XXX)             |
| CONTEXT:      Forces at play + alternatives considered   |
| DECISION:     'We will...' + Tech & Business 'WHY'       |
| CONSEQUENCES: Explicit trade-offs & accepted downsides   |
| COMPLIANCE:   ArchUnit/CI fitness test OR manual review  |
| NOTES:        Author, Approver, Approval/Update dates    |
+----------------------------------------------------------+
```

### Worked Practical Examples

#### ADR 76 (Going, Going, Gone): Separate Queues vs. Single Pub/Sub Topic

- **Scenario:** Bid Capture must forward live bids to both Bid Streamer (in-memory cache, needs only first bid per price increment, strict FIFO order) and Bidder Tracker (slower DB writes, needs every single bid for audit, needs dedicated backpressure).
- **Implementation:** Author ADR 76 with commanding Decision ('We will use separate queues...'), explicit FIFO/deduplication/backpressure rationale, honest Consequences (HA queue clustering, multi-queue publish, bypassed API gateway security checks explicitly accepted by ARB), Compliance check, and Notes.

```text
# ADR 76. Separate Queues for Bid Streamer and Bidder Tracker
STATUS: Accepted
CONTEXT: Bid Capture must forward bids to Bid Streamer and Bidder Tracker (Topic vs Queues vs REST).
DECISION: We will use separate point-to-point FIFO queues for Bid Streamer and Bidder Tracker.
  - FIFO preserves exact bid acceptance order; Bid Streamer avoids shared dedup state;
  - Dedicated queue gives slower DB-backed Bidder Tracker isolated backpressure.
CONSEQUENCES: Requires HA clustered queues; Bid Capture sends to 2 queues; bypasses API GW auth (accepted by ARB).
COMPLIANCE: Automated architecture check + periodic code review verifying queue channels.
NOTES: Author: Subashini Nadella | Approved: ARB 14 JAN 2025
```

- **Outcome:** Future engineers immediately see why a single pub/sub topic was rejected—eliminating Groundhog Day debates and preventing a latency/state regression.

### How to Apply

1. Set up a shared, cross-team ADR repository or wiki structured by `application/common`, `application/<app>`, `integration`, and `enterprise`.
2. Agree upfront with leadership on objective approval thresholds (cost in hours x FTE rate, cross-team blast radius, security impact) separating self-approved vs. Proposed/ARB ADRs.
3. Draft ADRs using the 7-section format (RFC status with deadline for team feedback), writing the Decision in commanding voice and including both technical and business justification.
4. Never paste full decisions into emails—send a short context note + link strictly to impacted stakeholders, and wire Compliance checks into CI whenever automatable.

- **Where to use:** Every architecturally significant choice (structure, '-ilities', dependencies, interfaces, construction techniques), org-wide standards, and legacy architecture audits.
- **When to avoid:** Do not write formal ADRs for trivial local design choices (renaming a private helper, CSS tweaks) that are cheaply reversible.
- **Verification check:** Does every recent architecturally significant change have a concise 1–2 page ADR in the canonical repo with clear business/technical 'why', accepted downsides, and a Compliance check?

### Engineering Trade-Offs

- **Store ADRs inside each application's source Git repo vs. a centralized cross-org ADR repository/wiki?** Co-locating ADRs with app source code keeps developer workflow convenient for single-app teams, but hides cross-system integration and enterprise ADRs from stakeholders lacking repo access. A dedicated shared ADR repo/wiki ensures universal visibility and consistent indexing across applications.
- **Deciding early with incomplete info vs. Waiting for the Last Responsible Moment?** Deciding too early maximizes wrong-bet risk; waiting past the crossover point incurs high delay costs and Analysis Paralysis. Target the intersection where additional analysis costs more than the remaining risk reduction.

### Anti-Patterns & AI-Era Traps

- Covering Your Assets, Groundhog Day, and Email-Driven Architecture—the three cascading decision failure modes.
- Deleting or overwriting old ADRs instead of marking them `Superseded by ADR-XXX` (erasing historical 'why').
- LLM trap: Asking an LLM 'Should we use Kafka or RabbitMQ?' and pasting its probabilistic 'best practice' answer straight into an ADR without contextual business weighting.

### Big-Picture Connections

- **fundamentos-arq** (Second Law ('Why > How') & Out-of-Context Antipattern (Ch. 1 & 27)): ADRs are the concrete engineering mechanism that makes the Second Law durable across years of team turnover.
- **ai-engineering** (Structured specs & guardrails for LLM-assisted engineering): Maintaining canonical ADRs gives AI coding agents high-signal architectural constraints to respect during code generation.

---

## Ch. 27: The Laws of Software Architecture, Revisited

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** III · Techniques and Soft Skills
- **Pages:** pp. 801–816
- **Focus:** Three Laws & Spectrum Thinking
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#laws-of-software-architecture-revisited

> **Core idea:** NEW in the 2nd Edition: Richards and Ford synthesize the entire craft around Three Laws and Two Corollaries—warning architects to act as objective trade-off arbiters (not tech evangelists), beware the Out-of-Context Antipattern when weighting trade-offs, embrace the non-binary Third Law spectrum, and hone judgment through continual practice with Architecture Katas.

### Section-by-Section Map

- **27.1 · First Law & Its Two Corollaries: Objective Trade-Off Arbiter (Shared Library vs. Shared Service; Queues vs. Topics):** 1st Law: 'Everything in software architecture is a trade-off.' Avoid tech evangelism—yesterday's best practice becomes tomorrow's antipattern, whereas building a reputation as an objective trade-off arbiter earns lasting executive trust. Worked Matrix 1 (Table 27-1): Shared Library (wins versioning, change risk, performance, fault tolerance, scalability) vs. Shared Service (wins heterogeneous polyglot stacks & high code volatility). Worked Matrix 2 (Tables 27-2 & 27-3): Queues (heterogeneous payloads, independent queue-depth scaling, tighter security) vs. Topics (low coupling, single publish, high extensibility). Corollary 1 (Hidden Trade-offs): effective code reuse requires BOTH Abstraction AND Low Volatility—which is why infrastructure plumbing reuses well while fast-changing domain code fails, and why 'maximum decoupling + maximum institutional reuse' is fundamentally impossible. Corollary 2: You cannot do trade-off analysis once and be done with it—shifting variables make continuous re-evaluation an architect's enduring value.
  - Build your career reputation as a sober, objective trade-off arbiter—never tie your credibility to evangelizing one tool.
  - Code reuse succeeds only with BOTH good Abstraction AND Low Volatility (plumbing/frameworks, rarely fast-changing business domain logic).
  - High decoupling and high institutional reuse are mutually incompatible because reuse is implemented through coupling.
- **27.2 · Second Law (Out-of-Context Antipattern), Third Law (Spectrum) & Parting Advice:** 2nd Law: 'Why is more important than how'—which also exposes the Out-of-Context Antipattern: counting `+` vs `-` checkmarks in a trade-off table equally without weighting criteria for the actual business context! For example, Shared Library scores 5 `+` vs. Shared Service's 2 `+` in Table 27-1, yet for a polyglot team with rapidly changing shared logic and relaxed latency needs, those 2 criteria carry decisive weight so Shared Service wins. NEW 3rd Law: 'Most architectural decisions are not binary, but exist on a spectrum between extremes'—yielding a crisp operational definition: 'A software architecture decision is one where each of the options has significant trade-offs.' Parting advice (citing Fred Brooks & Ted Neward): since architects design only a handful of full systems in a career, practice constantly via Architecture Katas—always pairing topology diagrams ('how') with ADRs ('why').
  - Avoid the Out-of-Context Antipattern: never count pros/cons equally—always weight criteria against the organization's real priorities.
  - Operational test from the 3rd Law: if every viable option carries significant trade-offs along a continuum, it is an architectural decision.
  - Keep practicing with Architecture Katas—and never archive topology diagrams without the ADRs explaining 'why'.

### Theoretical Foundation

Chapter 27 closes the 2nd Edition by distilling 900 pages of patterns, styles, metrics, and leadership craft into three durable mental laws. First, architecture is trade-off arbitration—not heroic silver-bullet hunting—requiring constant re-evaluation (Corollary 2) and relentless scrutiny for hidden costs like the volatility-reuse trap (Corollary 1).

Second, raw trade-off lists are dangerously useless without contextual weighting. Falling into the Out-of-Context Antipattern—picking whichever column happens to accumulate more checkmarks—produces decisions that look rational in a spreadsheet yet fail the real company. Recording the weighted context in ADRs honors the Second Law.

Third, recognizing that almost every serious decision lives on a non-binary spectrum cures software engineering's most exhausting false dichotomies (monolith vs. microservices, sync vs. async, orchestration vs. choreography, library vs. service). Embracing comfort inside this 'swamp of uncertainty'—and sharpening judgment through deliberate Architecture Katas—is the hallmark of a seasoned software architect.

### Principles & Heuristics

- **Weight Every Trade-Off Matrix by Current Context:** Never pick a winner by counting unweighted `+` and `-` cells; assign explicit contextual weights grounded in business priorities and re-evaluate whenever context shifts. *(Prevents the Out-of-Context Antipattern and respects Corollary 2 across changing business phases.)*
- **Reuse Only What Has Both Abstraction and Low Volatility:** Share stable infrastructure plumbing freely, but duplicate volatile domain models across bounded contexts rather than coupling teams to churning shared code. *(High-volatility shared code turns every local edit into an organization-wide ripple effect.)*

### Inspected Diagrams & Visual Models

#### Figure 27-1 & Table 27-1 (p. 803) — Shared Service vs. Shared Library Weighted Trade-Off Analysis

- **What it shows:** Figure 27-1 (p. 803) contrasts a runtime Shared Service called by three services on the left against a compile-time Shared Library bundled into each service on the right, analyzed across 7 weighted criteria in Table 27-1 (p. 806).
- **Key insight:** Raw score favors Shared Library 5-to-2, yet weighting polyglot stacks + high code volatility flips the right answer to Shared Service—proving why context weighting defeats raw tallying.

```text
SHARED SERVICE (Runtime Call)           SHARED LIBRARY (Compile-Time Bundle)
  [Svc A] --\                             [Svc A + Lib v2]
  [Svc B] ---+--> [Shared Service]        [Svc B + Lib v2]
  [Svc C] --/                             [Svc C + Lib v1] (staged rollout!)

  Wins: Polyglot (+), High Volatility (+) Wins: Versioning (+), Change Risk (+),
                                                Perf (+), Fault Tol (+), Scale (+)
  * Warning: Counting 5 vs 2 without context weighting = Out-of-Context Antipattern!
```

### Worked Practical Examples

#### Applying Weighted Trade-Off Analysis to Shared Tax Calculation Across Polyglot Services

- **Scenario:** A global marketplace runs Checkout in Go, Billing in Java, and Partner Payouts in Python, all needing a frequently updated multi-country tax calculation engine (weekly tax-law changes) with moderate latency tolerance.
- **Implementation:** Run Table 27-1 with explicit contextual weights: Heterogeneous Code (Weight 5/5 -> Shared Service wins), High Volatility (Weight 5/5 -> Shared Service wins), Performance/Scale/Fault Tolerance (Weight 2/5 -> mitigable via local caching + circuit breakers). Select Shared Service and document the weighted rationale + mitigation plan in an ADR.

```text
Weighted Decision Matrix (Preventing Out-of-Context Antipattern):
  Criterion                Weight   Shared Library    Shared Service
  Heterogeneous (Go/Jv/Py)   5       - (0)             + (5)
  High Volatility (weekly)   5       - (0)             + (5)
  Versioning Control         2       + (2)             - (0)
  Performance / Scale / FT   2       + (2)             - (0)  [Mitigate: HA + short cache]
  -------------------------------------------------------------------
  WEIGHTED TOTAL:                    4                 10  --> SHARED SERVICE WINS!
```

- **Outcome:** The team avoids rewriting and syncing three separate Go/Java/Python tax libraries every week while proactively mitigating runtime service latency and availability.

### How to Apply

1. For every contentious architectural choice, list both options' pros and cons objectively (never evangelize) and assign explicit contextual weights (1–5) derived from business priorities.
2. If an option appears to have 'zero trade-offs', pause and hunt for the hidden trade-off (Corollary 1—especially volatility, coupling, or operational cost).
3. Reframe binary debates ('Monolith vs. Microservices', 'Sync vs. Async') as spectrums (Third Law) and pick the right point along the continuum.
4. Practice architecture muscles regularly with your team via time-boxed Architecture Katas, capturing both topology ('how') and ADRs ('why').

- **Where to use:** Every architectural RFC, executive trade-off review, architecture guild kata session, and career coaching for aspiring architects.
- **When to avoid:** Do not turn trivial reversible design choices into heavyweight weighted trade-off matrices—apply the 3rd Law test (significant trade-offs on every option).
- **Verification check:** Does your decision document include explicit contextual weights (defeating Out-of-Context), surface hidden trade-offs for the chosen option, and frame the answer on a spectrum rather than as a permanent universal rule?

### Engineering Trade-Offs

- **Shared Library vs. Shared Service for cross-service functionality?** Shared Library maximizes performance, fault tolerance, scalability, version staging, and compile-time safety in homogeneous, low-volatility codebases. Shared Service excels when stacks are heterogeneous/polyglot or shared business rules change frequently, accepting network latency and runtime failure risk.
- **Objective Trade-Off Arbiter vs. Passionate Technology Champion?** Technology evangelism can create short-term excitement, but erodes credibility when ecosystem shifts turn yesterday's hero tech into tomorrow's legacy burden. Objective trade-off arbitration earns enduring executive and team trust across decades of change.

### The Three Laws & Two Corollaries of Software Architecture (2nd Edition Summary)

| Law / Corollary | Canonical Statement | Practical Engineering Mandate |
| --- | --- | --- |
| 1st Law | Everything in software architecture is a trade-off. | Act as an objective arbiter comparing weighted pros AND cons—never a 'best practice' evangelist. |
| Corollary 1 | If you think you found something without a trade-off, you just haven't found it yet. | Keep hunting for hidden costs (e.g., code reuse requires BOTH abstraction AND low volatility). |
| Corollary 2 | You cannot do trade-off analysis once and be done with it. | Re-evaluate trade-offs per system and whenever team, cloud, or business context shifts. |
| 2nd Law | Why is more important than how. | Record weighted context and rationale in ADRs; avoid the Out-of-Context Antipattern. |
| 3rd Law (New 2nd Ed.) | Most architectural decisions are not binary, but exist on a spectrum between extremes. | Reject false binaries; treat any choice where every option has significant trade-offs as a spectrum decision. |

### Anti-Patterns & AI-Era Traps

- Out-of-Context Antipattern: counting unweighted `+` and `-` checkmarks in a trade-off matrix without prioritizing what matters to the specific organization.
- Technology Evangelism: staking architectural credibility on one pattern/tool rather than objective trade-off arbitration.
- LLM trap: Forcing binary 'Which one is better: X or Y?' prompts instead of asking for weighted spectrum trade-offs across concrete business constraints.

### Big-Picture Connections

- **arch-hard-parts** (Shared library vs. shared service & code reuse trade-offs): Ch. 27's worked Shared Library vs. Shared Service and Queue vs. Topic analyses directly mirror SAHP's core trade-off matrix methodology.
- **philosophy-design** (Design it twice & comparing competing trade-offs): Ousterhout's 'Design it twice' operates at the module level in the exact same spirit as FSA2's spectrum trade-off analysis and Architecture Katas.

