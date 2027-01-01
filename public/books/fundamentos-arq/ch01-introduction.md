# FSA2 Chapter 1: Introduction

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 15–35 (PDF 15–35)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch01-introduction
- **Verification:** 9/10 (2027-01-01) · Ledger 11/21 extracted

> **Plain-language summary:** Software architecture is defined across four interconnected dimensions—architecture characteristics ('-ilities'), logical components, architecture style, and architecture decisions—always shaped by economic and operational context. Three universal laws govern the craft (everything is a trade-off requiring contextual re-evaluation, 'why' matters more than 'how', and most architectural decisions lie on a non-binary spectrum), while eight core expectations—spanning technical breadth, continuous vitality analysis, compliance, domain fluency, leadership, and organizational politics—define success regardless of job title.

## §1.1 · Defining Software Architecture Across Four Dimensions & Context (pp. 15–26)

> **Plain idea:** Software architecture is not just a box-and-arrow diagram of microservices or layers: it is the combination of four structural dimensions—what qualities the system must support ('-ilities'), how logical components organize behavior, which architecture style scaffolds implementation, and which binding architecture decisions constrain how teams build it—always evaluated inside real historical and economic context.

Richards and Ford open Chapter 1 by anchoring architecture in real-world context—and noting why generative AI increases rather than eliminates demand for architects. Because architects evaluate weighted trade-offs in ambiguous, shifting organizational and technical contexts, their judgment is far harder to automate than isolated code generation. Equally vital, every architecture is a product of its era's economics: in 2002, commercial OS, application server, and database licenses made microservices (dozens of isolated machines and dedicated databases) financially absurd, forcing shared infrastructure. Only open-source software and DevOps automation later unlocked fine-grained distributed architectures.

To eliminate vague debates over what counts as 'architecture', Figures 1-1 through 1-5 define software architecture along four explicit dimensions analyzed in a deliberate sequence: (1) Architecture characteristics (Figure 1-2) specify the system's operational and structural capabilities ('-ilities' such as availability, reliability, testability, scalability, security, agility, fault tolerance, elasticity, recoverability, performance, deployability, and learnability); (2) Logical components (Figure 1-3) structure the system's domain workflows, entities, messaging channels, and data boundaries independently of physical deployment; (3) Architecture style (Figure 1-4) provides the starting macro-topology (Layered, Space-Based, Modular/Pipeline, Microservices, Microkernel, etc.) offering the path of least resistance for those characteristics and components; and (4) Architecture decisions (Figure 1-5) establish explicit construction constraints—such as restricting Persistence layer access solely to the Business and Services layers—so teams know what is permitted and what is forbidden.

### Principle: Four-Dimension Architectural Completeness
- **Rule:** Never declare an architecture complete after picking only a macro-style; explicitly specify all four dimensions in order: Characteristics ('-ilities') → Logical Components → Architecture Style → Binding Architecture Decisions.
- **Rationale:** Picking a style (e.g., Microservices) before defining driving characteristics and logical components produces premature complexity and unstated boundaries, while omitting architecture decisions leaves teams free to erode the intended structure.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Notes that developers worried about generative AI are turning toward software architecture because evaluating complex trade-offs in changing contexts is much harder for AI to replace (p. 15).
- Illustrates historical context with a 2002 data center scenario: proposing 50 Windows licenses, 30 application server licenses, and 50 database licenses for microservices would have been inconceivably expensive before open source and DevOps (p. 16).
- Defines software architecture across four dimensions—architecture characteristics (Fig. 1-2), logical components (Fig. 1-3), architecture style (Fig. 1-4), and architecture decisions (Fig. 1-5)—all framing system structure (Fig. 1-1, pp. 16–26).
- Gives the layered constraint example in Fig. 1-5: only the Business and Services layers may access the Persistence/Database layer, blocking direct calls from Presentation (pp. 24–26).

**What we infer:**
- The four-dimension sequence doubles as a practical design-review checklist: if an RFC jumps straight to 'we will deploy 8 Kubernetes services' without naming the driving '-ilities' or logical component boundaries, the proposal is inverted.
- Treating architecture as context-dependent means copying a hyperscaler's architecture without matching its team size, license economics, or operational maturity violates the book's opening premise.

*The B2B billing platform four-dimension specification below is an original created example demonstrating how all four dimensions fit together before writing code.*

### Worked Example (Created): Four-Dimension Architectural Spec for a B2B Billing Platform
- **Scenario:** A 14-engineer SaaS company is replacing a legacy invoicing script and must avoid both an unstructured Big Ball of Mud and premature microservices.
- **Implementation:** Document all four dimensions in Richards & Ford's analysis order inside a single 1-page architecture brief before selecting frameworks or Kubernetes clusters.

```text
1. Architecture Characteristics (Top Drivers):
   - Auditability (immutable ledger), Reliability (99.95%), Deployability (weekly safe releases)
2. Logical Components:
   - SubscriptionCatalog, UsageMetering, InvoiceEngine, PaymentGatewayAdapter, AuditLedger
3. Architecture Style (Starting Scaffold):
   - Modular Monolith (single deployable unit; low operational overhead for 14 engineers)
4. Architecture Decisions (Binding Constraints):
   - ADR-001: Only InvoiceEngine & AuditLedger may write to ledger tables.
   - ADR-002: Modules communicate solely via explicit public interfaces (enforced in CI).
```

- **Outcome:** The team ships a clean modular monolith in 6 weeks with strict domain boundaries and zero distributed-transaction overhead, preserving a clean seam to extract UsageMetering later if traffic spikes.

### How to Apply
1. Audit your current organizational, budget, licensing, and operational context before evaluating any pattern.
2. List the critical architecture characteristics ('-ilities') that define system success.
3. Design the logical components (domains, workflows, data boundaries) independent of physical servers.
4. Select the macro-architecture style that provides the simplest implementation path for those characteristics and components.
5. Codify explicit architecture decisions (permitted vs. forbidden dependencies) and communicate them to every team.
- **Where to use:** Greenfield system inception, legacy modernization kickoffs, architecture review boards, and onboarding new 'accidental architects'.
- **When NOT to use:** Do not turn the four-dimension checklist into a months-long waterfall Big Design Up Front document; keep each dimension concise and iterate as context evolves.
- **Verification:** Inspect any architecture proposal: can a reviewer point to all four dimensions—driving '-ilities', logical components, chosen style, and explicit construction constraints—on one page?

### Trade-Offs & Common Mistakes
- **Strict layer/component constraints vs. short-term developer speed?** Allowing Presentation to query the database directly (violating Fig. 1-5) saves a few minutes today and may shave milliseconds off a read, but couples UI code directly to schema changes, destroying change isolation and testability over time.
- **Selecting a style from industry hype vs. deriving it from context and characteristics?** Resume-driven style selection ignores licensing, team topology, and DevOps maturity; deriving style after characteristics and logical components keeps operational cost aligned with actual business need.
- [Anti-pattern] Equating software architecture solely with physical topology diagrams while leaving '-ilities', logical components, and construction rules undocumented.
- [Anti-pattern] Copy-pasting an architecture from another era or hyperscaler context without checking whether your team shares its operational and economic assumptions.

### Links
- [extends] **fundamentos-arq/architecture-characteristics-defined**: Chapter 4 expands the top dimension (Fig. 1-2) into three formal criteria and four structured taxonomies of architecture characteristics.
- [extends] **arch-hard-parts/what-happens-when-there-are-no-best-practices**: Software Architecture: The Hard Parts builds directly on FSA2's four-dimension context model to tackle distributed-data trade-offs where no best practices exist.

- **Search terms:** four dimensions software architecture characteristics ilities logical components architecture style decisions context 2002 microservices generative AI Fig 1-1 Fig 1-2 Fig 1-3 Fig 1-4 Fig 1-5 quatro dimensoes arquitetura

---

## §1.2 · The Three Laws of Software Architecture (and Corollaries) (pp. 26–28)

> **Plain idea:** Rather than 15 rigid commandments, software architecture obeys three universal laws: (1) everything is a trade-off that must be re-evaluated whenever context changes, (2) why a decision was made matters more than how it works, and (3) most architectural decisions sit on a continuum between extremes rather than being yes/no binaries.

When writing the 1st Edition, Richards and Ford expected to codify 10 to 15 universal 'laws' of software architecture; they found only two—and added a third law plus a second corollary in the 2nd Edition. The First Law explains why universal rules are so rare: 'Everything in software architecture is a trade-off.' Every choice balances competing variables whose weights shift with business and technical circumstances. Corollary 1 warns against false certainty: 'If you think you have discovered something that isn't a trade-off, more likely you just haven't identified the trade-off yet.' Corollary 2 (new in 2e) destroys one-time enterprise dogma: 'You can't do trade-off analysis once and be done with it.' For example, teams that standardize globally on choreography for all distributed workflows discover it works nicely in some flows and turns into a spectacular disaster in others—forcing per-context re-evaluation.

The Second Law captures institutional memory: 'Why is more important than how.' Any experienced architect can inspect code or diagrams and reverse-engineer *how* an unfamiliar system works, yet still fail to understand *why* previous architects chose that design over alternatives. Without the contextual rationale and rejected options (captured in ADRs, Chapter 21), future teams mistakenly undo load-bearing trade-offs. Finally, the Third Law (new in 2e) reframes architectural choices away from false dichotomies: 'Most architecture decisions are not binary, but exist on a spectrum between extremes.' Whether deciding between architecture and design, monolith and microservices, or choreography and orchestration, viable choices span a nuanced continuum.

### Principle: Triad of Architectural Laws (Trade-Off, Rationale, Spectrum)
- **Rule:** For every significant architectural choice, explicitly document the downsides alongside the upsides (Law 1), record the contextual rationale and rejected alternatives (Law 2), and evaluate intermediate positions on the spectrum instead of binary extremes (Law 3).
- **Rationale:** One-sided 'best practice' proposals hide operational traps, undocumented 'why' causes endless Groundhog Day re-debates, and binary framing misses pragmatic middle grounds like Modular Monolith or Service-Based architectures.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- States the First Law: 'Everything in software architecture is a trade-off', with Corollary 1 ('If you think you discovered something that isn't a trade-off, you probably just haven't identified it yet') and Corollary 2 ('You can't do trade-off analysis once and be done with it') (pp. 26–27).
- Cites teams standardizing exclusively on choreography across distributed workflows—working in some cases and turning into a spectacular disaster in others—as proof of Corollary 2 (p. 27).
- States the Second Law: 'Why is more important than how'—an experienced architect can figure out how an unfamiliar system works, but not why prior teams chose it without context (p. 27).
- Introduces the 2nd Edition's Third Law: 'Most architecture decisions are not binary, but exist on a spectrum between extremes' (pp. 27–28).

**What we infer:**
- Whenever an engineer or LLM presents an architecture recommendation with only pros and zero cons, Corollary 1 treats that omission as an incomplete analysis rather than a superior design.
- Corollary 2 directly challenges static 'enterprise architecture standards' committees that mandate one messaging style or database across all domains regardless of workload.

*The ADR-014 workflow coordination example below is an original created example showing all three laws applied to one concrete payment-checkout decision.*

### Worked Example (Created): Applying All Three Laws to Distributed Checkout Coordination
- **Scenario:** A company standardized on pure event choreography after a success in Notifications, and now must implement a 5-step Checkout workflow involving inventory reservation, fraud scoring, and payment capture.
- **Implementation:** Apply Corollary 2 (re-evaluate for Checkout's context), Law 3 (consider the orchestration-to-choreography spectrum), and Law 2 (record the 'why' in an ADR).

```text
Context Re-Evaluation (Law 1 + Corollary 2):
  Notifications: fire-and-forget, no rollback -> Choreography fits.
  Checkout: strict error recovery + audit state -> Pure choreography creates hidden failure loops.

Spectrum Choice (Law 3):
  [Pure Orchestrator] <--- (Hybrid: Orchestrated Checkout + Choreographed Receipt/Email) ---> [Pure Choreography]

Recorded Why (Law 2 - ADR-014):
  Chose hybrid orchestrator for payment/inventory atomicity; accepted extra orchestrator deployment & coupling to Checkout state machine in exchange for deterministic compensating rollbacks.
```

- **Outcome:** Checkout avoids unrecoverable partial-charge bugs while Notifications remains decoupled; future hires reading ADR-014 immediately understand why Checkout intentionally deviates from the Notifications pattern.

### How to Apply
1. Reject any proposal that claims 'no downsides'—force a mandatory Trade-Offs section listing what gets worse.
2. Re-run trade-off analysis whenever a new domain, scale tier, team structure, or regulatory rule enters the picture.
3. Map options along a spectrum (at least 3 positions including a hybrid middle ground) rather than debating two rigid poles.
4. Write a short ADR capturing context, weighted trade-offs, and rejected options so the 'why' outlives team turnover.
- **Where to use:** Every Architecture Decision Record (ADR), RFC review, vendor selection, and cross-team standardization debate.
- **When NOT to use:** Do not invoke heavy multi-option trade-off matrices for trivial, easily reversible local code choices (those sit on the tactical design end of the spectrum).
- **Verification:** Open the last 3 technical decisions in your repo: does each name at least two concrete downsides accepted (Law 1), explain why alternatives lost (Law 2), and avoid false binary framing (Law 3)?

### Trade-Offs & Common Mistakes
- **Company-wide architectural uniformity vs. per-context trade-off optimization?** Blanket uniformity simplifies shared tooling and hiring, but violates Corollary 2 when diverse domains have conflicting failure and consistency needs; standardize invariants and guardrails, not one-size-fits-all topologies.
- **Lightweight ADRs vs. zero documentation?** Writing a 1-page ADR costs 30 minutes upfront, whereas omitting 'why' triggers hours of repeated debates and risky regressions months later when original authors move on.
- [Anti-pattern] The 'Trade-Off Jamboree' fallacy: assuming one company-wide summit can permanently settle choreography vs. orchestration or SQL vs. NoSQL for every future system.
- [Anti-pattern] Treating 'best practice' blog posts as context-free laws without asking which trade-offs the original author silently accepted.

### Links
- [extends] **fundamentos-arq/laws-of-software-architecture-revisited**: Chapter 27 revisits all three laws with concrete shared-library vs. shared-service and queue vs. topic trade-off tables.
- [extends] **fundamentos-arq/architecture-decisions**: Chapter 21 operationalizes the Second Law ('why' over 'how') through Architecture Decision Records (ADRs) and anti-patterns.

- **Search terms:** laws of software architecture everything is a trade-off corollary 1 corollary 2 why is more important than how spectrum not binary choreography orchestration leis arquitetura trade-off espectro

---

## §1.3 · The Eight Core Expectations of a Software Architect & Book Roadmap (pp. 28–35)

> **Plain idea:** Because the job title 'software architect' varies wildly across companies, Richards and Ford define the role by eight universal expectations—half technical (guiding decisions, fighting structural decay, tracking trends, enforcing compliance, cultivating technical breadth) and half business/human (domain fluency, leadership/interpersonal skills, and navigating organizational politics).

Regardless of whether your title is Staff Engineer, Tech Lead, Solution Architect, or Enterprise Architect, eight core expectations determine long-term effectiveness (pp. 28–34): (1) Make architecture decisions—using *guide* as the operative verb rather than dictating specific technologies (e.g., guide teams to use a reactive frontend framework rather than mandating React.js, unless a specific technology is required to protect a driving '-ility'); (2) Continually analyze the architecture—monitoring *architectural vitality* (whether an architecture built 3+ years ago still fits shifting business and tech realities), catching *structural decay*, and inspecting testing/release bottlenecks that sabotage agility; (3) Keep current with latest trends—such as cloud storage/deployment and generative AI—because architectural decisions are expensive and slow to reverse; and (4) Ensure compliance with decisions—continuously verifying (later automated via fitness functions in Ch. 6) that developers do not bypass constraints like Presentation-to-DB isolation for local convenience.

The remaining four expectations separate senior coders from true architects: (5) Diverse exposure and experience—prioritizing *technical breadth* over narrow depth (knowing the trade-offs of 10 caching solutions beats being a narrow expert in only 1) to navigate heterogeneous enterprise stacks; (6) Have business domain knowledge—speaking the domain's vocabulary (e.g., directional indices, swap/rate rallies, subordinated debt in banking) to earn C-level and stakeholder trust; (7) Possess exceptional interpersonal skills—quoting Gerald Weinberg's maxim ('No matter what they tell you, it's always a people problem') and noting leadership accounts for at least half the role; and (8) Understand and navigate politics—contrasting a developer refactoring a class unilaterally versus an architect isolating a shared CRM database behind remote APIs, which almost every other team, PM, and stakeholder will challenge. Finally, the Chapter 1 Roadmap (p. 35) explains how the book's three parts—Part I Foundations, Part II Architecture Styles, and Part III Techniques and Soft Skills—equip engineers for both the technical and human halves of these eight expectations.

Key operational nuances across the eight expectations (pp. 29–34): Under *Make architecture decisions*, guiding toward a reactive UI framework spans options like **React.js, Angular, Elm, or Vue**, and only overrides developer choice when preserving a driving '-ility' such as **scalability, performance, or availability** (p. 29). Under *Continually analyze the architecture*, structural decay arises from developer coding or design changes eroding performance, availability, and scalability, and even rapid code changes fail agility if it takes **weeks to test and months to release** (p. 30). Under *Ensure compliance with decisions* (p. 31), the classic violation occurs when a UI developer grants Presentation direct database access **'for performance reasons'**, violating the architect's exact original rationale: **'so that database changes would not affect the Presentation layer.'** Under *Diverse exposure & domain knowledge* (p. 32), technical breadth pairs shallow awareness across many areas with deep expertise areas, and banking fluency spans directional indices, rate rallies, subordinated debt, and **aleatory contracts**. Finally, under *Understand and navigate politics* (p. 34), the CRM architect creates application database silos to solve **three exact problems**: **(1) controlling database access by other systems, (2) securing sensitive customer data, and (3) making changes to the database schema**—predictably provoking pushback where **product owners, project managers, and business stakeholders** object to the **increased cost and effort** of remote access calls while **developers** believe their own approach is better.

### Principle: Guide Rather Than Mandate; Lead Across All Eight Expectations
- **Rule:** Guide technology families rather than micromanaging library picks, verify compliance continuously to stop structural decay, and invest equally in domain fluency, leadership, and political negotiation.
- **Rationale:** Brilliant technologists who dictate tools without buy-in, ignore release/test vitality, or cannot negotiate cross-team boundaries fail in the role just as surely as architects with weak technical foundations.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Enumerates 8 core expectations of any software architect regardless of job title: make decisions, continually analyze architecture, keep current, ensure compliance, diverse exposure/experience, business domain knowledge, interpersonal/leadership skills, and navigating politics (pp. 28–34).
- Distinguishes guiding ('use a reactive frontend framework') from specifying ('use React.js') unless a specific tool protects a critical architecture characteristic (p. 29).
- Defines architectural vitality (viability of a 3+ year-old architecture) and structural decay, noting slow test/release pipelines undermine code-level agility (pp. 29–30).
- Contrasts knowing trade-offs of 10 caching products vs. deep mastery of 1 (p. 32), cites Gerald Weinberg ('it's always a people problem', p. 33), and contrasts unilateral class refactoring vs. isolating a shared CRM database requiring political negotiation (pp. 33–34).
- Maps the book's 3 parts in the Roadmap: Part I Foundations, Part II Architecture Styles, Part III Techniques and Soft Skills (p. 35).
- Specifies under 'Ensure Compliance with Decisions' (p. 31) that a UI developer bypasses layers to access the DB directly 'for performance reasons', breaking the architect's exact rationale: 'so that database changes would not affect the Presentation layer.'
- Names the three exact CRM database silo problems on p. 34—(1) controlling DB access by other systems, (2) securing sensitive customer data, (3) making DB schema changes—and notes POs, PMs, and business stakeholders object to increased cost/effort of remote calls while developers think their approach is better.
- Notes sibling reactive frameworks (Angular, Elm, Vue; p. 29), 'weeks to test and months to release' (p. 30), and 'aleatory contracts' in banking domain fluency (p. 32).

**What we infer:**
- Scoring yourself quarterly against the 8 expectations reveals blind spots fast—most promoted senior developers score high on Expectations 1 and 5 in one stack, while neglecting Expectations 2 (vitality/release cycles), 4 (automated compliance), 6 (domain language), and 8 (politics).
- In AI-assisted coding teams where agents rapidly generate new code, Expectation 4 (continuous automated compliance) becomes non-negotiable to prevent accelerated structural decay.

*The CRM database decoupling negotiation plan below is an original created operationalization of Richards & Ford's shared-CRM political scenario (p. 34).*

### Worked Example (Created): Operationalizing the 8 Expectations When Isolating a Shared CRM Database
- **Scenario:** Six downstream apps read directly from the CRM SQL tables, blocking every CRM schema migration and leaking PII across teams (exact problem archetype from p. 34).
- **Implementation:** Combine technical guidance, compliance automation, business-domain framing, and political negotiation instead of dropping a surprise mandate.

```text
Expectation 1 (Guide):      Mandate 'CRM owns its schema; consumers read via versioned API or CDC stream' (let teams pick REST vs. Kafka consumer).
Expectation 2 (Vitality):   Measure release lead time (currently 6 weeks due to cross-team DB freeze).
Expectation 4 (Compliance): Revoke non-CRM DB read roles in staging first; add CI contract tests.
Expectation 6 (Business):   Frame cost to executives in compliance risk (LGPD/GDPR audit findings) & lost campaign velocity.
Expectation 8 (Politics):   Co-fund a 2-sprint migration bridge & read-only view deprecation window with the 6 PMs.
```

- **Outcome:** Instead of political deadlock, downstream PMs get a funded migration window, CRM regains weekly deployability, and DB-role revocation enforces permanent compliance.

### How to Apply
1. Audit every active decision: replace rigid tool prescriptions with principled guidance unless an '-ility' requires a specific tool.
2. Schedule quarterly architectural vitality checks covering structural decay, test duration, and deployment lead time.
3. Automate compliance checks in CI/CD so constraints do not rely on manual code-review policing.
4. Learn core domain metrics and stakeholder vocabulary before pitching structural changes.
5. Pre-negotiate cross-team migration costs with affected PMs and leads before publishing boundary-changing decisions.
- **Where to use:** Architect career transitions, staff/principal engineering rubrics, quarterly architecture health reviews, and cross-team boundary initiatives.
- **When NOT to use:** Do not use 'guiding instead of specifying' as an excuse to stay hands-off when uncontrolled tool sprawl (e.g., 5 incompatible message brokers) threatens operability and hiring.
- **Verification:** Rate your team's architecture practice 1–5 across all eight expectations; any expectation scored <=2 gets a concrete owner and quarterly action item.

### Trade-Offs & Common Mistakes
- **Guiding technology categories vs. prescribing one exact framework?** Guidance empowers teams and leverages local developer expertise, but excessive freedom across many squads can fragment hiring and shared libraries; prescribe specific tools only when protecting an explicit architecture characteristic.
- **Spending time on political alignment vs. pure technical design?** Skipping stakeholder alignment feels faster initially, yet technically optimal architectures routinely get rejected or bypassed in production without organizational buy-in.
- [Anti-pattern] The Ivory Tower Architect who writes decisions once and never checks compliance, letting structural decay silently break driving '-ilities'.
- [Anti-pattern] Optimizing local code agility while ignoring multi-week testing and release pipelines that prevent the architecture from actually achieving agility.

### Links
- [extends] **fundamentos-arq/measuring-and-governing-architecture-characteristics**: Chapter 6 turns Expectation 4 (Ensure Compliance) into executable automated fitness functions inside CI/CD.
- [extends] **fundamentos-arq/negotiation-and-leadership-skills**: Chapter 25 deepens Expectations 7 and 8 (interpersonal leadership and organizational politics) with concrete negotiation techniques and the 4 C's.

- **Search terms:** expectations of an architect make decisions continually analyze architectural vitality structural decay keep current ensure compliance diverse exposure technical breadth business domain interpersonal skills Weinberg politics CRM silos roadmap oito expectativas arquiteto

---

## All 5 Inspected Figures (Original Redraws)

### Figure 1-1 (p. 18, PDF 18) — The Four Dimensions of Software Architecture
- **What it shows:** A heavy structural pillar-and-wall frame enclosing a grid of code modules (`</>`), bounded on its four sides by Architecture Characteristics (top), Architecture Style (right), Logical Components (bottom), and Architecture Decisions (left).
- **How to read:** Read clockwise starting from the top dimension in Richards & Ford's analysis sequence: Characteristics ('-ilities') → Logical Components (bottom) → Architecture Style (right) → Architecture Decisions (left), all holding the codebase structure together.
- **Key insight:** Software architecture is never just a topology diagram—omitting any of the four framing dimensions leaves the codebase structurally under-specified.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-1-1.svg

```text
              <---- Architecture Characteristics ('-ilities') ---->
             +-----------------------------------------------------+
   ^         |  [</>]  [</>]  [</>]  [</>]  [</>]  [</>]           |         ^
Architecture |  [</>]  [</>]  [</>]  [</>]  [</>]  [</>]           | Architecture
 Decisions   |  [</>]  [</>]  [</>]  [</>]  [</>]  [</>]           |    Style
   v         +=====================================================+         v
             ||          ||          ||          ||          ||
              <-------------- Logical Components ----------------->
```

### Figure 1-2 (p. 20, PDF 20) — Architecture Characteristics ('-ilities')
- **What it shows:** Highlights the top axis (Architecture Characteristics) of the 4-dimension frame and fills the interior with a 4×3 grid of 12 representative '-ilities': Availability, Reliability, Testability, Scalability, Security, Agility, Fault Tolerance, Elasticity, Recoverability, Performance, Deployability, and Learnability.
- **How to read:** Focus on the active top bar while the other three axes recede: these 12 capabilities represent non-domain operational and structural success criteria that constrain every downstream design choice.
- **Key insight:** Architecture characteristics define *what the system must support* to succeed beyond functional features, and must be identified before choosing an architecture style.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-1-2.svg

```text
  <======= Architecture Characteristics ('-ilities') =======>
  +---------------------------------------------------------+
  |  Availability   |  Reliability   |  Testability         |
  |  Scalability    |  Security      |  Agility             |
  |  Fault Tol.     |  Elasticity    |  Recoverability      |
  |  Performance    |  Deployability |  Learnability        |
  +=========================================================+
```

### Figure 1-3 (p. 22, PDF 22) — Logical Components Structuring System Behavior
- **What it shows:** Highlights the bottom axis (Logical Components) and displays a logical component graph: an entry component invoking two domain components backed by Database A, with an asynchronous messaging pipe forwarding events to two downstream components backed by Database B.
- **How to read:** Follow the arrows from the top workflow component downward to direct collaborators and rightward through the message cylinder to decoupled downstream components and their data stores.
- **Key insight:** Logical components organize domain behavior and communication pathways *before* deciding whether they will live inside a monolith or separate distributed services.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-1-3.svg

```text
   +------------------+            +-------------+
   |  Order Workflow  |       +--->| Fulfillment |---+
   +--------+---------+       |    +-------------+   |
      v           v           |                      |
  +-------+  +---------+  +---+---+ +-----------+    |
  |Billing|  |Inventory|->|  MSG  |>| Analytics |    |
  +---+---+  +----+----+  +-------+ +-----+-----+    |
      v           |                       v          |
   ((DB A)) <-----+                    ((DB B)) <----+
  <============ Logical Components ==================>
```

### Figure 1-4 (p. 24, PDF 24) — Architecture Styles as Macro-Implementation Scaffolds
- **What it shows:** Highlights the right axis (Architecture Style) and showcases five iconic macro-topologies inside the frame: Layered, Space-Based (processing units + data grid), Modular/Pipeline, Microservices (API gateway + bounded-context services with isolated DBs), and Microkernel (core + plugins).
- **How to read:** Compare the five macro-topologies inside the frame against the characteristics (top) and logical components (bottom) already identified—each style optimizes different '-ilities'.
- **Key insight:** An architecture style is not a dogma or starting obsession; it is simply the macro-scaffold offering the easiest implementation path for a specific set of characteristics and logical components.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-1-4.svg

```text
  +--------------+  +--------------+  +--------------+   ^
  |   Layered    |  | Space-Based  |  | Modular/Pipe |   |
  +--------------+  +--------------+  +--------------+  Arch
  +-----------------------+  +-----------------------+  Style
  | Microservices (S+DB)  |  | Microkernel (Core+Pl) |   |
  +-----------------------+  +-----------------------+   v
```

### Figure 1-5 (p. 26, PDF 26) — Architecture Decisions as Binding Construction Rules
- **What it shows:** Highlights the left axis (Architecture Decisions) and illustrates a concrete 5-layer constraint: Presentation (Closed), Business (Closed), Services (Open), Persistence (Closed), and Database (Closed). A red dashed X blocks Presentation from bypassing Business to hit Shared/Persistence, while Business may invoke Services or bypass the Open Services layer directly into Persistence.
- **How to read:** Read the layer isolation labels on the right ('Closed' vs. 'Open') alongside the forbidden red bypass arrow on the left and permitted downward arrows on the right.
- **Key insight:** Architecture decisions turn abstract intentions into verifiable rules telling developers explicitly what is allowed and what is forbidden—forming the basis for automated compliance checks.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-1-5.svg

```text
    +---------------------------------------------+
  +-| [Presentation comp]  Presentation   [Closed]|
  X | [Bus A] [Bus B]      Business       [Closed]|--+
  +>| [Shared component]   Services       [Open]  |  |
    |                      Persistence    [Closed]|<-+
    |                      Database       [Closed]|
    +---------------------------------------------+
    Rule: Only Business & Services may access Persistence
```
