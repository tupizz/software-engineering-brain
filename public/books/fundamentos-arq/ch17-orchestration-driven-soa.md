# FSA2 Chapter 17: Orchestration-Driven Service-Oriented Architecture

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 521–544 (PDF 521–544)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch17-orchestration-driven-soa
- **Verification:** 10/10 (2027-01-01) · Ledger 25/25 extracted

> **Plain-language summary:** Orchestration-Driven SOA emerged in the late 1990s when commercial OS/database licenses were expensive and mergers created entity duplication—driving architects to chase enterprise-wide reuse through extreme technical partitioning (Business, Enterprise, Application, and Infrastructure services) mediated by a central Enterprise Service Bus (orchestration engine + integration hub). Its historical collapse teaches a permanent lesson in the First Law of Software Architecture: reuse is implemented via coupling, canonical enterprise entities create crippling ripple effects, and a central orchestration bus collapses a distributed system into a single effective quantum—yet its ESB integration-hub building blocks remain strategically valuable when guarded against Accidental SOA with automated fitness functions.

## §17.1 · Historical Forces, Strict Service Taxonomy, ESB Orchestration & Message Flow (pp. 521–530)

> **Plain idea:** In the late 1990s, expensive commercial OS and database licenses made 'reuse everything' look irresistible. Orchestration-Driven SOA enforces a rigid 4-tier technical taxonomy—code-free Business Services at the top, fine-grained reusable Enterprise Services, one-off Application Services, and shared Infrastructure Services—all routed on EVERY hop through a central Enterprise Service Bus (Orchestration Engine + Integration Hub) that inevitably becomes a political and technical bottleneck.

Architecture styles make sense in the historical ecosystem that birthed them and lose relevance as external forces change—just like artistic movements (p. 521). **Orchestration-Driven SOA** emerged in the **late 1990s** when fast-growing enterprises merged aggressively and faced scarce, expensive commercial compute: pre-open-source OSes were licensed per machine and commercial databases carried **Byzantine licensing schemes** (triggering battles between application-server vendors offering connection pooling and database vendors). Combined with executive frustration over duplicated entities and rewritten workflows after mergers, architects adopted **maximum reuse** and **extreme technical partitioning** as dominant philosophies (pp. 524–525). As the sidebar *Why So Many Service Names?* (p. 525) explains, the word *service* suffered **semantic diffusion** across three distinct styles in this book—SOA (Ch. 17), Service-Based Architecture (Ch. 14), and Microservices (Ch. 18)—so architects must always inspect context.

The topology (**Figure 17-1**, pp. 521–523) establishes a strict **service taxonomy** where each technical layer has a dedicated role (exact deployment boundaries vary across organizations and application servers): (1) **Business Services** (pp. 525–526): top-level entry points defined by business users/analysts containing **no code**—only input, output, and sometimes schema definitions. Granularity passes the litmus test **'Are we in the business of...?'**: `ExecuteTrade` or `PlaceOrder` answers yes, whereas `CreateCustomer` fails (a firm is not in the business of creating customers, even though trades require customers). (2) **Enterprise Services** (pp. 526–527): fine-grained shared implementations of atomic business behavior (`CreateCustomer`, `CalculateQuote`) and transactional entities (`Customer`, `Order`, `LineItem`) meant to be freely composed into reusable corporate building blocks—an elusive, practically impossible ideal because dynamic markets and ecosystems continuously destabilize software components.

(3) **Application Services** (p. 527): one-off, single-implementation services (e.g., geolocation needed by only one app) owned by a single application team when enterprise-wide reuse isn't worth the cost. (4) **Infrastructure Services** (pp. 527–528): concrete operational concerns—monitoring, logging, authentication, authorization—owned by a shared infrastructure/ops team. (5) **Orchestration Engine & Message Bus / ESB** (pp. 528–529): the architectural heart combining an **orchestration engine** (defining workflow relations, transactional coordination, message transformation) and an **integration hub** (bridging custom code, packages, and legacy systems). Per **Conway's Law**, the integration architects owning the central ESB routinely evolve into a **political power center and bureaucratic bottleneck**.

**Message Flow** (**Figure 17-2**, pp. 529–530): *every* request—even internal service-to-service hops—routes through the ESB. When Business Service `CreateQuote` executes, it calls the ESB -> invokes `CreateCustomer` and `CalcQuote` -> routes back through the ESB -> invokes `AddDriver`, `AddVehicle`, and `CheckDMV` -> routes back through the ESB -> invokes `WriteAudit`. While centralizing transactional orchestration sounded elegant on paper, determining valid transaction boundaries across dozens of shared workflows proved a practical disaster.

### Principle: Judge Tools & Taxonomies by Trade-Offs and Ecosystem Context—Not Hype
- **Rule:** Separate a tool's legitimate niche (an ESB as an integration hub between legacy ERP/mainframes and modern apps) from building an entire enterprise architecture around centralized orchestration and rigid technical taxonomies.
- **Rationale:** Forcing every internal hop through a central bus and four technical service layers turns routine changes into multi-team coordination nightmares and elevates the ESB team into a Conway's Law bottleneck.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Explains late-1990s economic forces (expensive per-machine commercial OSes, Byzantine DB licensing, app-server connection pooling battles, corporate mergers) driving SOA's reuse mandate and extreme technical partitioning (pp. 521, 524–525).
- Sidebar 'Why So Many Service Names?' notes semantic diffusion of 'service' across SOA (Ch. 17), Service-Based (Ch. 14), and Microservices (Ch. 18) (p. 525).
- Defines all 5 taxonomy elements (Figure 17-1, pp. 523–529): Business Services (code-free, 'Are we in the business of...?' test: ExecuteTrade/PlaceOrder vs. CreateCustomer), Enterprise Services (fine-grained CreateCustomer/CalculateQuote & Customer/Order/LineItem), Application Services (one-off e.g. geolocation), Infrastructure Services (monitoring/logging/auth), and ESB (Orchestration Engine + Integration Hub; Conway's Law political bottleneck).
- Traces ESB-mediated internal message flow (Figure 17-2, pp. 529–530): CreateQuote -> ESB -> CreateCustomer & CalcQuote -> ESB -> AddDriver, AddVehicle, CheckDMV -> ESB -> WriteAudit.

**What we infer:**
- The 'Are we in the business of...?' test remains surprisingly useful today for spotting the difference between core domain capabilities (worth custom engineering) and supporting/generic subdomains.
- Modern iPaaS / workflow engines (MuleSoft, Camel, Temporal, Camunda) recreate the exact same Conway's Law bottleneck if an enterprise mandates routing every internal microservice call through a single central hub.

*The strategic ESB boundary comparison below is an original created example distinguishing valid legacy integration from full Orchestration-Driven SOA.*

### Worked Example (Created): Scoping an ESB to Legacy Integration vs. Letting It Swallow Internal Service Calls
- **Scenario:** A 40-year-old insurer must connect a COBOL mainframe and SAP ERP to three modern domain services (`PolicyQuotes`, `Claims`, `Billing`).
- **Implementation:** Restrict the ESB strictly to protocol/format translation at the legacy boundary instead of routing internal modern calls through it.

```text
ANTI-PATTERN (Full Orchestration-Driven SOA, Fig. 17-2):
  PolicyQuotes -> [ESB] -> Claims -> [ESB] -> Billing -> [ESB] -> Audit -> [ESB] -> Mainframe
  (Every internal call pays ESB latency, schema coupling & integration-team ticket queue!)

STRATEGIC INTEGRATION (Modern Lesson from Ch. 17):
  Modern Domain Services: PolicyQuotes <-> Claims <-> Billing (direct domain contracts/events)
  Legacy Edge ONLY: [Integration Hub / ESB] <-> SAP ERP & COBOL Mainframe (protocol + ETL adapter)
```

- **Outcome:** Product teams iterate independently without waiting on a central ESB committee while the integration hub handles painful mainframe/ERP protocol translation cleanly.

### How to Apply
1. Audit every mention of 'service' in architecture reviews to resolve semantic diffusion (SOA entity service vs. coarse Service-Based domain vs. bounded-context Microservice).
2. Never design new greenfield enterprise systems around full 4-layer Orchestration-Driven SOA.
3. When integrating heterogeneous legacy ERPs, mainframes, and packaged apps, scope ESB/integration hubs strictly to boundary protocol/contract mediation.
4. Prevent integration teams from owning core domain business workflows across internal modern services.
- **Where to use:** Evaluating legacy enterprise integration hubs, deciphering historical SOA codebases, and avoiding accidental recreation of ESB-centric architectures.
- **When NOT to use:** Greenfield product development or fast-moving domains requiring independent deployability, testability, and rapid evolution.
- **Verification:** Do internal calls between two modern domain services bypass the integration hub/ESB completely?

### Trade-Offs & Common Mistakes
- **Centralized ESB mediation for every hop vs. localized domain communication** Centralized ESB mediation abstracts heterogeneous legacy protocols cleanly, but destroys agility, creates a single coupling/quantum point, and spawns bureaucratic integration-team bottlenecks.
- [Anti-pattern] Routing internal modern service-to-service hops through a central ESB like Figure 17-2.
- [Anti-pattern] Treating 'service' as unambiguous across SOA, Service-Based, and Microservices discussions.
- [Anti-pattern] Believing fine-grained Enterprise Services can stay frozen like physical bricks for decades.

### Links
- [exemplifies] **architecture-styles-foundations/sec-9-2-top-level-partitioning**: Orchestration-Driven SOA represents the historical extreme of Chapter 9's technical partitioning and Conway's Law organizational drag.
- [contrasts-with] **microservices-architecture/sec-18-1-topology-bounded-context-and-granularity**: Chapter 18's Microservices style emerged directly as a domain-partitioned, share-nothing reaction against Orchestration-Driven SOA's canonical reuse and ESB coupling.

- **Search terms:** orchestration-driven SOA service-oriented architecture late 1990s Byzantine database licensing semantic diffusion service names business services are we in the business of enterprise services application services infrastructure services ESB orchestration engine integration hub CreateQuote CreateCustomer CalcQuote AddDriver AddVehicle CheckDMV WriteAudit SOA orientada por orquestração taxonomia ESB difusão semântica

---

## §17.2 · Reuse vs. Coupling, Declarative Transactions, Accidental SOA & Strategic ESB Governance (pp. 530–538)

> **Plain idea:** Aggressive enterprise-wide reuse backfires because reuse IS coupling: consolidating `Customer` across six insurance divisions forces Disability Insurance to swallow Auto Insurance's driver's-license schema and turns every edit into a risky ripple effect (and pulverizes domain concepts like `CatalogCheckout` across dozens of services). Meanwhile, XML declarative distributed transactions (`EntityBeans`) collapsed under leaky abstractions. When using an ESB today for cloud/on-prem legacy integration, guard against the Accidental SOA antipattern using automated log-auditing fitness functions.

**Reuse... and Coupling** (**Figures 17-3 & 17-4**, pp. 530–533): SOA teams were instructed to hunt reuse aggressively. Spotting `Customer` across **six insurance divisions**—*Auto and Homeowners, Life, Commercial, Disability, Casualty, and Travel* (**Figure 17-3**, p. 531)—the architect extracts a single **canonical `Customer` service** (**Figure 17-4**, p. 532). Two crippling trade-offs follow: (1) **Reuse is implemented through coupling**—every tiny edit to `Customer` ripples across all six divisions, forcing coordinated deployments and holistic testing; (2) **Schema bloat across unrelated domains**—Auto insurance requires a driver's license (a property of the person, not the vehicle), forcing Disability insurance to absorb irrelevant complexity in the shared `Customer` model. DDD's rejection of holistic reuse emerged largely as a reaction to this exact pain. Worse still, extreme technical partitioning **reduces domain concepts to dust**: adding one address line to `CatalogCheckout` can touch dozens of services across multiple layers plus one shared database schema—or force teams to clone near-identical services whenever transactional granularity mismatches.

**Data Topologies & Declarative Transactions** (pp. 534–535): Despite being distributed, SOA typically relied on **one or a few relational databases**—architects treated data as 'a foreign country', viewing it merely as an integration point rather than part of the problem domain. As the sidebar *Are You Kidding Me? Declarative Transactions?!?* (p. 535) recalls, late-1990s application servers let configuration managers declare per-entity transactional scope in verbose **XML** on **`EntityBeans`** (specialized JavaBeans). This failed for **two reasons**: (1) developers didn't know runtime transactional behavior, bloating entities and forcing near-duplicate entity clones differing only in transactional scope; and (2) **leaky abstractions**—complex distributed failure modes inevitably escaped vendor middleware, leaving tangled data inconsistencies for humans to untangle manually.

**Cloud Considerations & Common Risks (Accidental SOA)** (pp. 535–536): Original Orchestration-Driven SOA predates the Cloud by decades, yet modern ESB integration architectures work well connecting cloud services with on-premises legacy systems. Historically, multi-year SOA initiatives suffered runaway cost, delivery delays, and brutal maintenance (many were quietly re-scoped into DDD-bounded integration architectures rather than declared 'failures'). Today's #1 risk when adopting an ESB for integration is the **Accidental SOA antipattern**: letting the ESB gradually swallow the entire architecture—prevented only by enforcing strict encapsulation and transactional boundaries around orchestration.

**Governance & Strategic ESB Fitness Functions** (pp. 536–538): In SOA's heyday, neither automated testing nor automated governance existed—governance meant heavy manual review boards and painful ESB mock frameworks. Today, when using an ESB strategically to bridge a legacy **ERP**, an online **Sales** tool, and modern **`Accounting` microservices** (where the ESB may *only* read from ERP/Sales and write to `Accounting`), architects write **automated log-scanning fitness functions** (pseudocode, pp. 537–538): scan the past 24 hours of `ERP-logs` and `Sales-logs`, and if any entry has `operation == 'update'` and `target != 'accounting'`, raise a fitness-function violation (`"Invalid communication between integration points"`)—stopping data or bounded-context leaks before Accidental SOA takes root.

### Principle: Remember That Reuse Creates Coupling—and Guard Strategic ESBs Against Accidental SOA
- **Rule:** Prefer localized bounded-context models over enterprise-wide canonical entity services, never abstract distributed transactions into opaque XML config, and enforce directional communication guardrails on any ESB via automated fitness functions.
- **Rationale:** Canonical reuse couples unrelated business divisions to one brittle schema, leaky transactional abstractions fail silently under partial outages, and unguarded ESBs inevitably creep into core application logic.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Illustrates enterprise-wide canonical Customer extraction across 6 insurance divisions (Auto & Homeowners, Life, Commercial, Disability, Casualty, Travel; Figures 17-3 & 17-4, pp. 531–532), showing driver's license bloating Disability Insurance and 'CatalogCheckout reduced to dust' (p. 533).
- Notes single/few relational DBs ('data treated as a foreign country', p. 534) and Sidebar 'Are You Kidding Me? Declarative Transactions?!?' (p. 535) detailing XML EntityBeans failing from runtime ambiguity/cloning and leaky abstractions.
- Names the Accidental SOA antipattern (p. 536) and supplies the exact 24-hour ERP-logs / Sales-logs pseudocode fitness function blocking non-Accounting updates (pp. 537–538).

**What we infer:**
- The 24-hour log-auditing fitness function is a classic 'temporal/detective' governance pattern: even when legacy systems (ERP/Sales) cannot be instrumented with compile-time ArchUnit tests, analyzing integration-hub traffic logs still enforces architectural boundaries automatically.
- Modern teams often repeat the canonical `Customer` mistake via shared GraphQL supergraphs or shared Protobuf enterprise schemas without bounded-context discipline.

*The executable JavaScript implementation of the chapter's ERP/Sales -> Accounting ESB fitness function below is an original created example translating the book's pp. 537–538 pseudocode.*

### Worked Example (Created): Automated ESB Boundary Fitness Function Guarding Against Accidental SOA
- **Scenario:** An ESB integrates legacy `ERP` and `Sales` platforms with modern `Accounting` microservices; only reads are permitted from ERP/Sales and writes must target `Accounting` exclusively.
- **Implementation:** Translate the chapter's pp. 537–538 pseudocode into a daily CI/cron audit script over ESB integration logs.

```text
function checkEsbBoundaries(erpLogs24h, salesLogs24h) {
  const violations = [];
  for (const [source, logs] of [['ERP', erpLogs24h], ['Sales', salesLogs24h]]) {
    for (const entry of logs) {
      if (entry.operation === 'update' && entry.target !== 'accounting') {
        violations.push(
          `Invalid communication between integration points: ${source} -> update -> ${entry.target}`
        );
      }
    }
  }
  if (violations.length > 0) throw new Error(violations.join('\n'));
  return 'PASS: ESB confined to approved read(ERP/Sales) -> write(Accounting) contract';
}
```

- **Outcome:** Any unauthorized integration shortcut (e.g., Sales updating ERP via the ESB) triggers an automated violation within 24 hours, halting Accidental SOA creep.

### How to Apply
1. Reject enterprise-wide canonical entity models (`Customer`, `Order`) spanning unrelated divisions; let each bounded context own its lean local projection.
2. Keep transactional boundaries explicit inside single services rather than hidden in XML/bus configuration.
3. When running an ESB for legacy integration, document allowed read/write directions explicitly.
4. Implement an automated log-audit fitness function checking daily ESB traffic for unauthorized cross-domain mutations.
- **Where to use:** Legacy integration landscapes containing ESBs, ERPs, mainframes, and modern microservices undergoing gradual strangler-fig modernization.
- **When NOT to use:** Never add an ESB purely for internal communication between greenfield microservices—use direct contracts or lightweight event brokers instead.
- **Verification:** Does an automated fitness function verify that your ESB/integration hub cannot introduce unauthorized write paths or leak bounded-context schemas?

### Trade-Offs & Common Mistakes
- **Enterprise-wide canonical reuse vs. localized bounded-context duplication** Canonical reuse eliminates duplicate `Customer` definitions on paper but couples every division to a bloated union schema and coordinated deploys; bounded-context duplication accepts minor mapping work to preserve autonomy.
- [Anti-pattern] Accidental SOA: letting an integration ESB gradually absorb application orchestration and core business workflows.
- [Anti-pattern] Canonical Enterprise Entity Bloat: forcing Disability Insurance to depend on Auto Insurance's driver's-license attributes.
- [Anti-pattern] Declarative XML Distributed Transactions (`EntityBeans`): hiding complex failure modes behind leaky middleware abstractions.

### Links
- [motivates] **scope-of-architecture-characteristics/sec-7-1-architecture-quantum-and-coupling**: SOA's painful canonical Customer coupling (Figures 17-3 & 17-4) directly explains why Chapter 7 and DDD advocate opaque Bounded Contexts over holistic enterprise reuse.

- **Search terms:** reuse coupling canonical customer six insurance divisions Auto Homeowners Life Commercial Disability Casualty Travel driver license CatalogCheckout reduced to dust EntityBeans declarative XML transactions leaky abstraction Accidental SOA ERP Sales Accounting fitness function logs reutilização acoplamento canônico transações declarativas SOA acidental

---

## §17.3 · Team Topology Antipatterns, 2nd Edition Style Ratings & Modern Integration Indirection (pp. 538–544)

> **Plain idea:** Orchestration-Driven SOA's strict layer silos became the very communication antipattern that inspired modern Team Topologies: teams communicated through enterprise ticketing systems and contracts instead of talking. It suffers the worst of both monoliths and distributed systems—$$$$ cost, 1★ Simplicity, and 1★ across ALL four Engineering traits (Maintainability, Testability, Deployability, Evolvability)—while functioning effectively as a single quantum because of shared databases and the central orchestration engine. Its lasting legacy lives on in strategic integration hubs (Figure 17-6) abstracting mainframes, packaged apps, and custom code behind ESB/API indirection layers.

**Team Topology Considerations** (p. 538): Team Topologies did not exist during SOA's peak; in fact, SOA's rigid taxonomy served as the **communication antipattern** that prompted modern Team Topologies principles. Extreme separation of responsibilities enforced extreme separation of people: developers building Business Services rarely spoke with developers building Enterprise Services—communicating only through technical contracts, interfaces, and **enterprise ticketing tools** across layers of indirection, making feature delivery painfully slow.

**2nd Edition Style Ratings & The 'Worst of Both Worlds' Quantum Trap** (**Figure 17-5**, pp. 538–541): Orchestration-Driven SOA is perhaps the most technically partitioned general-purpose architecture ever attempted (and the direct catalyst for Microservices). **Exact 2e ratings (Figure 17-5, p. 540)**: **Overall cost = `$$$$`**, **Partitioning type = `Technical`**, **Number of quanta = `1 to many`** *(important nuance explicitly stated in prose on p. 539: although Figure 17-5 prints `1 to many`, Richards and Ford explain that SOA effectively collapses to a **single quantum** despite being distributed, for **two reasons**: (1) single or few shared relational databases coupling concerns, and (2) more importantly, the central **orchestration engine** acts as one giant coupling point so no part can exhibit characteristics independent of the mediator—combining the downsides of both monolithic AND distributed styles!)*; **Simplicity = `1★`**, **Modularity = `4★`**, **Maintainability = `1★`**, **Testability = `1★`**, **Deployability = `1★`**, **Evolvability = `1★`**, **Responsiveness = `2★`**, **Scalability = `4★`**, **Elasticity = `3★`**, **Fault tolerance = `3★`**. Modern Agile engineering goals (deployability, testability, maintainability, evolvability) were neither supported nor prioritized in the late 1990s; vendors worked hard on scalability (e.g., application-server session replication), yet performance suffered because every business request traversed huge swaths of distributed layers.

**Examples & Modern Use Cases** (pp. 541–544): Large enterprises in the late 1990s and early 2000s built massive SOA platforms before gradually migrating toward agile domain-partitioned styles like Microservices—because on a 'lucky day' a domain edit touched only Enterprise Services, whereas on a **'bad day'** (an unanticipated change) developers had to make tightly coupled edits across **four or five layers**, causing SOA architects to dread the word *change*. Yet SOA's building blocks remain valuable in **integration architectures** (**Figure 17-6**, pp. 543–544): layered ESB + API indirection lets client requests invoke Business Services (`BS`) -> ESB -> API layer / Enterprise Services (`ES`) -> ESB -> backend API layers fronting custom service components, packaged software, or legacy **Mainframes**—allowing implementations underneath to be swapped without disrupting callers. Architects must internalize *why* historical designs succeeded under their era's constraints (expensive proprietary OSes made microservices impossible then) and *why* they failed as ecosystems evolved.

### Principle: Avoid Combining Monolithic Coupling with Distributed Overhead
- **Rule:** Before distributing a system, verify that you are actually gaining independent architecture quanta—never pay distributed latency, $$$$ cost, and 1★ engineering traits only to collapse back into a single quantum via a central orchestrator and shared database.
- **Rationale:** A single-quantum distributed architecture delivers the worst of both worlds: all 11 distributed fallacies with none of the independent deployability, testability, or evolvability of true bounded-context services.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Identifies SOA's rigid layer separation and ticket-based handoffs as the communication antipattern that motivated Team Topologies (p. 538).
- Presents Figure 17-5 (p. 540) with exact 2e ratings ($$$$, Technical, 1 to many printed in table; 4★ Modularity & Scalability; 3★ Elasticity & Fault tolerance; 2★ Responsiveness; 1★ Simplicity, Maintainability, Testability, Deployability, Evolvability) and explains on p. 539 why SOA effectively has a single quantum (shared DB + giant central orchestration coupling point) suffering both monolithic and distributed downsides.
- Contrasts 'lucky day' (1 layer) vs. 'bad day' (4–5 tightly coupled layers) changes (p. 541) and shows Figure 17-6 (pp. 543–544) illustrating ESB + API indirection over custom components, packaged software, and Mainframe.

**What we infer:**
- Any modern organization whose 'microservices' all route through one central workflow engine sharing one central database has quietly recreated Figure 17-5's 1-quantum distributed trap.
- Figure 17-6's indirection pattern is essentially the classic Anti-Corruption Layer / Strangler Fig foundation when migrating off a legacy mainframe.

*The modern Strangler-Fig mainframe integration sketch below is an original created example applying Figure 17-6's indirection lesson selectively.*

### Worked Example (Created): Replacing a Mainframe Ledger Incrementally Behind an Integration Indirection Layer
- **Scenario:** A bank needs to retire a COBOL mainframe ledger over 18 months without breaking 12 downstream channels calling `GetAccountBalance` and `PostEntry`.
- **Implementation:** Place a thin API/integration indirection layer (Figure 17-6) strictly at the legacy ledger boundary—routing reads first to the new ledger service while phasing out mainframe calls cleanly.

```text
12 Client Channels --> [Stable Ledger API Indirection Layer]
                           |-- (Phase 1: 100%) --> [COBOL Mainframe Adapter]
                           |-- (Phase 2: shadow) -> [New Cloud Ledger Service] (compare diffs)
                           +-- (Phase 3: 100%) --> [New Cloud Ledger Service] (retire ESB/mainframe)

// Guardrail: Once migration completes, retire the indirection hub so it never becomes Accidental SOA.
```

- **Outcome:** All 12 channels stay untouched during the 18-month mainframe retirement, and retiring the hub afterward keeps engineering traits at 4★–5★.

### How to Apply
1. Audit cross-team handoffs: if implementing a routine domain change requires tickets across 4–5 specialized technical teams, you have an SOA-style organizational antipattern.
2. Compare Figure 17-5 against modern styles whenever someone pitches an 'enterprise canonical service bus'.
3. Use ESB/API indirection (Figure 17-6) exclusively to decouple clients from heterogeneous legacy mainframes or packaged ERPs, with an explicit exit/containment plan.
- **Where to use:** Enterprise modernization strategy, legacy mainframe integration, and post-merger system consolidation.
- **When NOT to use:** Building new customer-facing applications where Agility, Maintainability, Testability, Deployability, and Evolvability are essential.
- **Verification:** How many distinct technical layers and separate teams must coordinate on a 'bad day' domain change in your current architecture?

### Trade-Offs & Common Mistakes
- **Multi-layer ESB/API indirection for implementation flexibility vs. engineering velocity** Indirection shields callers when swapping mainframes or packaged apps underneath, but every extra layer adds latency, operational cost ($$$$), and coordinated-change friction (1★ Maintainability/Testability/Deployability/Evolvability).
- [Anti-pattern] Ticket-driven architecture: separating Business, Enterprise, Application, and Infrastructure teams so they communicate solely via enterprise ticketing systems.
- [Anti-pattern] Worst-of-both-worlds single-quantum distributed systems: paying distributed network latency while coupling everything through a central orchestrator and shared DB.

### Links
- [contrasts-with] **architecture-styles-foundations/sec-9-4-team-topologies**: Chapter 17 explains that SOA's siloed layer teams were the exact communication antipattern that motivated Chapter 9's modern Team Topologies.

- **Search terms:** SOA team topologies communication antipattern ticketing tools Figure 17-5 star ratings $$$$ 1 star simplicity maintainability testability deployability evolvability 4 stars modularity scalability single quantum orchestration engine lucky day bad day 4 5 layers Figure 17-6 indirection mainframe API layer antipadrão comunicação avaliações SOA mainframe indireção

---

## All 6 Inspected Figures (Original Redraws)

### Figure 17-1 (p. 523, PDF 523) — Orchestration-Driven Service-Oriented Architecture Topology
- **What it shows:** Strict 4-tier technical service taxonomy mediated by a central Enterprise Service Bus: Business services (BS) at top <-> ESB (Orchestration engine + Integration hub) <-> Enterprise services (ES) <-> Application services (AS) and Infrastructure services (IS) at bottom.
- **How to read:** Notice how every layer is strictly partitioned by technical role and how the central ESB sits directly between Business Services and Enterprise Services.
- **Key insight:** Extreme technical partitioning plus centralized ESB orchestration turns the bus into both a single architectural coupling point and an organizational bottleneck.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-17-1.svg

```text
  [ Business Services: BS | BS | BS | BS | BS ]
                       ^
                       v
  [ Enterprise Service Bus: Orchestration Engine / Integration Hub ]
                       ^
                       v
  [ Enterprise Services: ES | ES | ES | ES | ES ]
               ^                       ^
               v                       v
  [ App Services: AS | AS ]   [ Infra Services: IS | IS ]
```

### Figure 17-2 (p. 529, PDF 529) — Message Flow with Orchestration-Driven SOA
- **What it shows:** A single quote workflow bouncing through the Enterprise Service Bus on every hop: CreateQuote -> ESB -> (CreateCustomer & CalcQuote) -> ESB -> (AddDriver, AddVehicle, CheckDMV) -> ESB -> WriteAudit.
- **How to read:** Follow top-to-bottom and count the three separate ESB crossings required even for internal workflow calls.
- **Key insight:** Routing every internal hop through the ESB adds latency, centralizes workflow complexity, and couples the entire workflow to the bus.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-17-2.svg

```text
  [CreateQuote] -> [ESB] -> [CreateCustomer | CalcQuote] -> [ESB] -> [AddDriver | AddVehicle | CheckDMV] -> [ESB] -> [WriteAudit]
```

### Figure 17-3 (p. 531, PDF 531) — Looking for Reuse Opportunities in SOA (Six Insurance Divisions)
- **What it shows:** Six independent divisions of an insurance enterprise—Auto and Homeowners, Life, Commercial, Disability, Casualty, and Travel Insurance Divisions—each holding its own local notion of Customer.
- **How to read:** View this 'before' snapshot alongside Figure 17-4: six decoupled divisions about to be coupled by aggressive canonical reuse.
- **Key insight:** Spotting identical noun names ('Customer') across divisions looks like wasted duplication, tempting architects into harmful enterprise-wide consolidation.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-17-3.svg

```text
  [Auto & Homeowners]   [Life Insurance]
  [Commercial Ins.  ]   [Disability Ins.]   (Each owns its own Customer)
  [Casualty Ins.    ]   [Travel Insurance]
```

### Figure 17-4 (p. 532, PDF 532) — Building Canonical Representations in SOA
- **What it shows:** All six insurance divisions from Figure 17-3 wired with inbound arrows pointing into one single central canonical Customer service.
- **How to read:** Count the six incoming dependency arrows converging on Customer—every arrow is a blast-radius vector whenever Customer changes.
- **Key insight:** Reuse is implemented via coupling: Auto's driver's-license requirement bloats Disability's Customer model and makes every incremental change risky across all six divisions.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-17-4.svg

```text
  [Auto/Home] --+             +-- [Life]
  [Commercial] -+-> [Customer] <-+ [Disability]
  [Casualty]  --+             +-- [Travel]   (Max reuse = Max coupling!)
```

### Figure 17-5 (p. 540, PDF 540) — Orchestration-Driven SOA Characteristic Ratings (2nd Edition)
- **What it shows:** 2nd Edition star-rating card: Cost $$$$, Technical partitioning, 1 to many quanta printed in table (prose p. 539 explains effective 1 quantum via shared DB + central orchestration engine); 4★ Modularity & Scalability; 3★ Elasticity & Fault tolerance; 2★ Responsiveness; 1★ Simplicity, Maintainability, Testability, Deployability, and Evolvability.
- **How to read:** Scan the Engineering block—four straight 1★ ratings paired with $$$$ cost and 1★ Simplicity summarize why modern Agile organizations moved away from full SOA.
- **Key insight:** Orchestration-Driven SOA teaches the practical ceiling of extreme technical partitioning and centralized orchestration: $$$$ cost with 1★ across every modern engineering goal.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-17-5.svg

```text
  Cost: $$$$ | Part: Technical | Quanta: 1 to many (prose p.539: effectively 1)
  4★: Modularity, Scalability | 3★: Elasticity, FaultTol | 2★: Responsiveness | 1★: Simplicity, Maint, Test, Deploy, Evolv
```

### Figure 17-6 (p. 544, PDF 544) — Indirection Layers Allowing Implementation Flexibility in Integration Scenarios
- **What it shows:** Client requests and Business Services (BS) flowing through ESB -> API layer & Enterprise Services (ES) -> ESB -> two backend API layers abstracting a grid of custom/packaged Service components (with Models) alongside a legacy Mainframe.
- **How to read:** Trace how the orange backend API layers decouple upstream clients from whether functionality lives in custom code, packaged software, or a legacy mainframe.
- **Key insight:** While full Orchestration-Driven SOA is obsolete for greenfield apps, its ESB + API indirection remains useful as a targeted integration architecture over heterogeneous legacy systems.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-17-6.svg

```text
  [Client/BS] -> [ESB] -> [API/ES] -> [ESB] -> [API: Custom/Packaged Services] + [API: Mainframe]
```
