# Reference Chapters for `architecture-characteristics-discovery`

## Ch. 4: Architecture Characteristics Defined

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** I · Foundations
- **Pages:** pp. 98–119
- **Focus:** Capabilities & Least Worst
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#architecture-characteristics-defined

> **Core idea:** Architecture characteristics ('-ilities' or system capabilities) must satisfy three criteria—non-domain design consideration, structural impact, and criticality to success—and because they interact synergistically, architects must aim for the 'least worst architecture' supporting the minimal critical set.

### Section-by-Section Map

- **4.1 · Three Defining Criteria & Implicit vs. Explicit Characteristics:** Richards and Ford reject the self-deprecating term 'non-functional requirements' in favor of 'architecture characteristics' (system capabilities, contrasting with domain behavior). A concern qualifies only if it: (1) specifies a non-domain design consideration, (2) influences a structural aspect of the design, and (3) is critical or important to application success. Characteristics split into Explicit (stated in requirements) and Implicit (unstated baseline needs like availability, reliability, security, or domain-inherent low latency).
  - Not every quality concern is architectural: security handled via normal coding hygiene is design; security requiring isolated services and strict protocols becomes structural.
  - Some capabilities—like extreme scalability—cannot be solved by clever code design inside a monolith and require structural change.
  - Implicit characteristics rarely appear in user stories, so architects must surface them using domain knowledge.
- **4.2 · Partial Classification: Operational, Structural, Cloud, Cross-Cutting, and ISO:** While no universal standard captures every '-ility', characteristics cluster into four practical families—Operational (availability, continuity, performance, recoverability, reliability/safety, robustness, scalability), Structural (configurability, extensibility, installability, leverage/reuse, localization, maintainability, portability, upgradeability), Cloud Provider Characteristics (NEW in 2nd Ed.: on-demand scalability, on-demand elasticity, zone-based availability, region-based privacy/security), and Cross-Cutting (accessibility, archivability, authentication, authorization, legal, privacy, security, supportability, usability)—plus ISO 25010 categories (excluding Functional Suitability).
  - 2nd Edition adds Cloud Provider Characteristics explicitly because modern architectures delegate elasticity, zonal availability, and regional data residency to cloud primitives.
  - Terminology ambiguity is rampant across companies (e.g., availability vs. reliability; interoperability vs. compatibility)—build a ubiquitous glossary per organization.
  - Operational characteristics overlap heavily with DevOps/SRE and most frequently dictate physical architecture topology.
- **4.3 · Trade-Offs and the Least Worst Architecture:** Supporting any architectural characteristic costs design effort, implementation effort, and structural complexity—and characteristics are synergistic like helicopter controls, where pushing one lever (e.g., encryption/security) pulls down another (e.g., latency/performance). Therefore, never strive for the 'best' generic architecture; strive for the 'least worst architecture' and design for iterability so changes stay inexpensive.
  - Never aim for the best architecture; aim for the least worst architecture.
  - Supporting too many '-ilities' creates bloated generic architectures that collapse under their own complexity.
  - Iterative architectures reduce the pressure to guess the exact optimal set of characteristics on Day 1.

### Theoretical Foundation

Elevating architecture characteristics from the dismissive label 'non-functional requirements' corrects a deep organizational dysfunction: capabilities like resilience, auditability, and maintainability often determine whether a product survives production just as much as domain features do. The three-criterion triangle (non-domain, structural impact, critical to success) provides a rigorous filter separating true architectural drivers from ordinary design hygiene.

The 2nd Edition's addition of Cloud Provider Characteristics reflects a major shift since 2020. Capabilities like on-demand elasticity, multi-zone availability, and GDPR-style regional data residency are no longer purely custom hardware feats; they are structural constraints negotiated between application topology and cloud provider guarantees.

Like flying a helicopter, tuning architectural characteristics is an act of simultaneous balance. Improving security adds encryption and indirection that hurts performance; maximizing auditability slows rapid deployment. Because no architecture can maximize every capability, architects select the fewest critical characteristics necessary and optimize for iterative adaptability.

### Principles & Heuristics

- **Strive for the Least Worst Architecture:** Support the smallest set of critical architecture characteristics required for success rather than chasing an idealized 'best' design. *(Every added characteristic interacts with others and increases structural complexity; minimizing them keeps the system buildable and evolvable.)*
- **Ubiquitous Glossary for '-ilities':** Define shared, objective meanings for ambiguous terms like availability, reliability, and performance within your organization. *(Industry definitions overlap and conflict (e.g., IP is available yet unreliable); local ubiquitous definitions prevent misaligned engineering work.)*

### Inspected Diagrams & Visual Models

#### Figure 4-2 (p. 102) — The Three Criteria of an Architecture Characteristic

- **What it shows:** An inverted triangle showing three supporting pillars—(1) specifies a nondomain design consideration, (2) influences some structural aspect of the design, and (3) is critical or important to application success—annotated with 'explicit' and 'implicit' modifiers.
- **Key insight:** The triangle emphasizes mutual tension and support: a requirement missing structural impact belongs in code design, while one missing business criticality adds gratuitous architectural bloat.

```text
              [ Explicit / Implicit Modifiers ]
                           |
       +-------------------+-------------------+
       |  (1) Nondomain design consideration   |
       +---------+-------------------+---------+
                  \                 /
      (2) Influences \             / (3) Critical or important
       structural     \           /       to application success
         design        \         /
                        \       /
                         \     /
                          \   /
                           \ /
               [ Architecture Characteristic ]
```

### Worked Practical Examples

#### Distinguishing Design-Level vs. Architectural-Level Security and Scalability

- **Scenario:** A fintech startup is scoping two requirements: protecting customer passwords/PII and handling 50x flash-sale traffic spikes during payroll days.
- **Implementation:** Apply the 3-criteria filter: standard password hashing, TLS, and RBAC are handled via design hygiene inside the existing service (unless PCI/vault isolation demands a dedicated boundary). By contrast, 50x flash-sale elasticity cannot be met inside a single stateful monolith—it requires structural horizontal scaling, cloud auto-scaling groups, and stateless/event-buffered design.

```text
Requirement Filter (3 Criteria Test):
1. Password & PII Hygiene:
   - Nondomain? YES | Critical? YES | Structural change needed? NO (standard auth/TLS)
   -> Classification: Design-level baseline (Implicit)

2. PCI Vault Isolation (Card PAN storage):
   - Nondomain? YES | Critical? YES | Structural change needed? YES (isolated zone/service)
   -> Classification: Explicit Architecture Characteristic (Security + Region Privacy)

3. 50x Payroll-Day Traffic Burst:
   - Nondomain? YES | Critical? YES | Structural change needed? YES (stateless scale + queue)
   -> Classification: Explicit Architecture Characteristic (On-Demand Elasticity)
```

- **Outcome:** The team avoids over-architecting standard login security into extra microservices while investing structural effort precisely where scaling and PCI isolation truly demand it.

### How to Apply

1. Replace 'non-functional requirements' in templates and RFCs with 'Architecture Characteristics (Capabilities)' so stakeholders treat them as first-class.
2. Filter every candidate requirement through the 3-criteria triangle (nondomain, structural impact, business criticality).
3. Categorize surviving items across Operational, Structural, Cloud Provider, and Cross-Cutting buckets, tagging each as Explicit or Implicit.
4. Publish a 1-page ubiquitous glossary defining exact organizational meanings for top '-ilities' (e.g., differentiating availability from reliability).

- **Where to use:** Discovery workshops, architecture charters, cloud migration readiness reviews, and RFP/vendor evaluations.
- **When to avoid:** Do not treat the book's partial classification lists as mandatory checklists to fulfill completely—trying to satisfy all categories guarantees architectural failure.
- **Verification check:** Does every listed architecture characteristic pass all 3 criteria and have an explicit note explaining which competing characteristic it trades off against?

### Engineering Trade-Offs

- **High Security (end-to-end encryption, strict indirection, auditing) vs. Low-Latency Performance?** Every cryptographic check, proxy hop, and audit write consumes CPU and network latency. Architects must isolate high-security zones only around sensitive data flows rather than applying uniform heavy security overhead to low-risk read paths.
- **Cloud Provider Native Capabilities vs. Multi-Cloud Portability?** Using managed cloud elasticity, zonal availability, and regional privacy accelerates delivery and lowers ops cost, but decreases portability. Only pay the structural abstraction tax for portability if multi-cloud or on-prem migration is a verified business requirement.

### The Four Categories of Architecture Characteristics (2nd Edition)

| Category | Representative '-ilities' | Primary Stakeholders | Structural Impact |
| --- | --- | --- | --- |
| Operational | Availability, continuity, performance, recoverability, reliability, robustness, scalability | SRE, DevOps, Operations, Business | High — directly drives physical topology, redundancy, and async decoupling |
| Structural | Configurability, extensibility, installability, reuse, localization, maintainability, portability, upgradeability | Architects, Tech Leads, Developers | Medium-High — governs modularity, plug-ins, layering, and packaging boundaries |
| Cloud Provider (2nd Ed.) | On-demand scalability, on-demand elasticity, zone-based availability, region-based privacy/security | Cloud Architects, Security, Legal, FinOps | High — determines statelessness, cloud-native vs. container deployment, and data residency |
| Cross-Cutting | Accessibility, archivability, authentication, authorization, legal (GDPR/LGPD/SOX), privacy, security, supportability, usability | Security, Legal, UX, Support, Engineering | Varies — spans UI, APIs, observability, storage retention, and compliance boundaries |

### Anti-Patterns & AI-Era Traps

- Designing a 'generic' architecture that tries to maximize 15+ characteristics simultaneously, resulting in unusable complexity.
- Calling capabilities 'non-functional requirements', causing product teams to deprioritize them until production fails.
- LLM trap: Asking an AI model to list NFRs for a PRD and blindly pasting all 20 generated '-ilities' into the architecture spec without running the 3-criteria filter.

### Big-Picture Connections

- **arch-hard-parts** (Architectural trade-off analysis for distributed systems): The synergistic 'helicopter controls' nature of architecture characteristics directly motivates SAHP's structured trade-off tables.
- **ai-engineering** (Evaluation metrics & latency/cost/quality trade-offs): In AI systems, accuracy, latency, token cost, and safety form synergistic operational/cross-cutting characteristics obeying the same least-worst principle.

---

## Ch. 5: Identifying Architecture Characteristics

- **Book:** Fundamentals of Software Architecture (FSA2)
- **Part:** I · Foundations
- **Pages:** pp. 120–143
- **Focus:** Discovery, Katas & Worksheet
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq#identifying-architecture-characteristics

> **Core idea:** Architects uncover architecture characteristics from three sources—business domain concerns, explicit requirements, and implicit domain intuition—decompose composite '-ilities' like agility, and use collaborative prioritization (max ~7, pick top 3 in any order) to avoid overspecification disasters like the Vasa warship.

### Section-by-Section Map

- **5.1 · Extracting from Domain Concerns & Composite Characteristics:** Business stakeholders speak in business outcomes (mergers & acquisitions, time to market, user satisfaction, competitive edge, time & budget), while architects speak in '-ilities'. Table 5-1 bridges this 'lost in translation' gap. Critically, many goals map to composite characteristics—such as Agility (deployability + modularity + testability)—and focusing on just one slice (like raw speed for end-of-day fund pricing while ignoring availability, recoverability, and auditability) causes systemic failure.
  - Translate business concerns explicitly: M&A -> interoperability/extensibility; Time to Market -> agility/testability/deployability; Budget -> simplicity/feasibility.
  - Decompose composite characteristics (like Agility) into objectively measurable sub-characteristics.
  - Domain intuition surfaces unstated spikes—like 1,000 college students procrastinating and registering in the final 10 minutes.
- **5.2 · Architecture Katas & Silicon Sandwiches Case Study:** Adapted from Ted Neward's martial-arts-inspired Architecture Katas, the Silicon Sandwiches kata demonstrates extracting explicit and implicit characteristics from a realistic brief (Description, Users, Requirements, Additional Context). It clarifies the crucial difference between Scalability (sustained growth in concurrent users over time, Fig 5-1) and Elasticity (handling sharp meal-time bursts, Fig 5-2), and illustrates the Architecture vs. Design trade-off for customization (Microkernel plug-ins vs. Template Method pattern).
  - Scalability handles growing baseline load; Elasticity handles sudden bursts (concert tickets, lunchtime orders).
  - Avoid unnecessary fragility on external integrations (if a third-party traffic API goes down, degrade gracefully rather than failing sandwich orders).
  - Never specify characteristics in isolation from developers—collaborate to decide whether customization belongs in architecture or code design.
- **5.3 · Limiting, Prioritizing, and the Architecture Characteristics Worksheet:** Invoking the historic sinking of the Swedish warship Vasa (1628)—which capsized on its maiden voyage from overspecified king's demands—the authors warn against letting stakeholders pick 'all of them'. Instead, facilitate an interactive session using the Architecture Characteristics Worksheet (Fig 5-3): cap driving characteristics at ~7 slots, review implicit characteristics (pulling critical ones in), park displaced items in 'Others Considered', and have stakeholders select the Top 3 driving characteristics in ANY order (avoiding futile 1-to-7 stack-ranking fights).
  - The Vasa lesson: overspecification sinks projects just as surely as underspecification.
  - Limit driving architecture characteristics to roughly 7 total, and collaboratively mark the Top 3 in any order.
  - Ask 'Which one could we drop if forced?' to separate genuine architectural drivers from nice-to-haves.

### Theoretical Foundation

Discovering architecture characteristics is primarily a translation and filtering discipline. Domain stakeholders naturally articulate strategic outcomes—faster time to market, post-acquisition integration, lower operational budgets—never 'efferent coupling' or 'elasticity'. An effective architect translates those outcomes into concrete capabilities, decomposes composite labels like agility into testable parts, and uncovers implicit domain behaviors (like student procrastination or mealtime bursts) that never make it into a PRD.

Distinguishing scalability from elasticity exemplifies why domain context matters. A hotel booking engine with seasonal predictability needs scalability; a lunchtime food-ordering app or concert ticketing system faces steep burst spikes that demand elasticity. Similarly, performance must always be defined jointly with scale baselines rather than as an isolated latency target.

Finally, prioritization prevents the Vasa syndrome. Asking stakeholders 'Which '-ilities' do you want?' guarantees the answer 'All of them!'. Constraining the table to seven driving characteristics and agreeing on an unordered Top 3 achieves stakeholder consensus quickly while giving architects unambiguous tie-breakers for future trade-off debates.

### Principles & Heuristics

- **Decompose Composite Characteristics:** Break vague goals like Agility or User Satisfaction into individually measurable capabilities before designing. *(Optimizing only one component of a composite goal (e.g., raw performance without recoverability) leaves fatal blind spots.)*
- **Cap at Seven, Pick Top Three (Any Order):** Constrain driving architecture characteristics to ~7 slots and gain stakeholder consensus on the Top 3 without forced ordinal ranking. *(Forced 1-to-7 ranking stalls workshops in politics, while an unordered Top 3 produces fast alignment and clear trade-off tie-breakers.)*

### Inspected Diagrams & Visual Models

#### Figure 5-3 (p. 142) — Architecture Characteristics Worksheet

- **What it shows:** A three-part collaborative worksheet with 7 checkbox slots on the left for Driving Architecture Characteristics (mark Top 3), a middle column listing common Implicit Characteristics to evaluate and promote if critical, and a bottom/right parking lot for 'Others Considered'.
- **Key insight:** Making the 7-slot constraint physically visible forces stakeholders to make explicit trade-offs—adding an 8th characteristic requires displacing an existing one to 'Others Considered'.

```text
+----------------------------------+---------------------------+
| DRIVING CHARACTERISTICS (Max 7)  | IMPLICIT CHARACTERISTICS  |
| [x] 1. Scalability      (TOP 3)  |  - Availability           |
| [x] 2. Elasticity       (TOP 3)  |  - Reliability            |
| [x] 3. Availability     (TOP 3)  |  - Security               |
| [ ] 4. Performance               |  - Modularity             |
| [ ] 5. Fault Tolerance           |  - Usability              |
| [ ] 6. Customizability           +---------------------------+
| [ ] 7. Feasibility/Cost          | OTHERS CONSIDERED         |
|                                  |  - Internationalization   |
| Rule: Mark Top 3 in ANY order!   |  - Portability            |
+----------------------------------+---------------------------+
```

### Worked Practical Examples

#### Silicon Sandwiches Discovery Session (Explicit vs. Implicit Extraction)

- **Scenario:** A national franchised sandwich chain plans to launch online ordering alongside phone orders, scaling from thousands to potentially millions of users with lunchtime bursts, mobile web access, local/national promos, and international expansion.
- **Implementation:** Extract Explicit candidates: Scalability (thousands -> millions), Elasticity (mealtime bursts), Performance (mobile page load tied to scale), Customizability (local promos/recipes/directions), Feasibility/Cost (franchised budget), i18n (internationalization -> UX/design). Extract Implicit candidates: Availability, Stability, Security (delegated to 3rd-party payment gateway -> design hygiene). Run the 'drop one' test to move Performance or Customizability to design-level if needed.

```text
Silicon Sandwiches Worksheet Result:
  TOP 3 DRIVING:  [x] Scalability  [x] Elasticity  [x] Availability
  OTHER DRIVING:  [ ] Feasibility/Cost  [ ] Customizability  [ ] Performance
  HANDLED IN DESIGN (not structural):
    - Payments security -> 3rd-party PCI processor + standard TLS/hygiene
    - i18n & low-wage staff UX -> frontend localization & UX design
    - External maps/traffic API -> graceful degradation if offline
```

- **Outcome:** The team converges on 3 top operational drivers instead of over-building a multi-app native platform with custom PCI infrastructure.

### How to Apply

1. Interview business stakeholders in business language first, then map their goals to '-ilities' using the Domain Concerns Translation Table.
2. Inspect requirements and unstated domain rhythms (traffic bursts, end-of-day batch windows, regulatory cycles) to list both explicit and implicit candidates.
3. Decompose any composite characteristic (like Agility or Reliability) into its concrete, measurable parts.
4. Run a 60-minute Architecture Characteristics Worksheet workshop: cap at 7 driving items, pull in critical implicits, and vote on the Top 3 in any order.

- **Where to use:** New product discovery, legacy modernization kickoffs, architecture katas for team training, and major re-platforming initiatives.
- **When to avoid:** Do not run this workshop without business stakeholders or without development leads—isolation in either direction yields disconnected specs.
- **Verification check:** Did business and engineering jointly sign off on <=7 driving characteristics with an agreed Top 3 and explicit separation of design-level vs. architectural-level items?

### Engineering Trade-Offs

- **Handle Customizability structurally (Microkernel plug-ins) vs. inside code design (Template Method/Strategy)?** A Microkernel isolates independently deployable regional/franchise customizations cleanly, but adds plug-in registry and contract overhead. Code-level patterns keep topology simpler when customizations are infrequent or deployed together.
- **Strict 1-to-7 ordinal ranking of characteristics vs. unordered Top 3 selection?** Ordinal ranking creates an illusion of precision while triggering endless stakeholder arguments. Selecting an unordered Top 3 reaches alignment quickly and still captures the decisive trade-off drivers.

### Translating Business Domain Concerns into Architecture Characteristics (Table 5-1)

| Business Domain Concern | Corresponding Architecture Characteristics | Key Decomposed / Implicit Checks |
| --- | --- | --- |
| Mergers & Acquisitions | Interoperability, scalability, adaptability, extensibility | API contract standards, heterogeneous data integration |
| Time to Market | Agility, testability, deployability | Decompose Agility -> modularity + CI/CD speed + automated tests |
| User Satisfaction | Performance, availability, fault tolerance, testability, deployability, agility, security | Pair latency SLAs with traffic spikes; avoid external API fragility |
| Competitive Advantage | Agility, testability, deployability, scalability, availability, fault tolerance | Fast safe iteration without sacrificing uptime under rapid growth |
| Time & Budget | Simplicity, feasibility | Prefer monolithic/modular starting points over premature distribution |

### Anti-Patterns & AI-Era Traps

- The Vasa Antipattern: saying 'yes' to every stakeholder '-ility' request until the architecture capsizes under its own weight.
- Composite Tunnel Vision: focusing only on performance for a regulatory deadline while ignoring availability, reliability, recoverability, and auditability.
- LLM trap: Feeding only a functional PRD to an AI agent and expecting it to infer unstated domain behaviors (like lunch-hour traffic spikes or franchise budget constraints).

### Big-Picture Connections

- **pragmatic-programmer** (The Requirements Pit): Both emphasize that real requirements—and implicit architectural drivers—are rarely handed down cleanly; they must be excavated collaboratively from the domain.
- **arch-hard-parts** (Sysops Squad / Trade-off prioritization): The prioritized Top 3 from the Characteristics Worksheet become the exact scoring axes for architectural trade-offs in SAHP.

