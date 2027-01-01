# FSA2 Chapter 4: Architecture Characteristics Defined

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 98–119 (PDF 98–119)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch04-architecture-characteristics-defined
- **Ledger Coverage:** 11 extracted, 6 merged, 0 skipped (17/17 accounted; pending Step 4 blind exam)

> **Plain-language summary:** A software solution merges domain behavior (requirements) with non-domain capabilities called architecture characteristics—preferred over the self-deprecating label 'nonfunctional requirements'. A true architecture characteristic satisfies three interlocking criteria (specifies a nondomain design consideration, influences structural design, and is critical/important to application success), spans four practical categories (Operational, Structural, Cloud, and Cross-Cutting—alongside ISO/IEC 25010), and interacts synergistically like helicopter controls, forcing architects to iterate toward the 'least worst architecture' rather than chasing a mythical 'best' one.

## §4.1 · The Three Differentiating Criteria, Explicit vs. Implicit & Why Not 'Nonfunctional Requirements' (pp. 98–105)

> **Plain idea:** Stop calling them 'nonfunctional requirements'—nobody prioritizes something labeled 'nonfunctional'. A genuine architecture characteristic sits alongside domain requirements (Fig. 4-1) and passes three tests forming a fulcrum under system design (Fig. 4-2): it is outside domain behavior, it shapes structural design, and it is critical to success (whether explicitly written in specs or implicitly required by the domain).

Structural design combines two parallel activities: understanding the **problem domain** (what the application does—its behavior) and discovering **architecture characteristics** (what capabilities the system must support to succeed—Fig. 4-1). In the sidebar *The Longevity of the Term 'Nonfunctional Requirements'* (pp. 100–101), Richards and Ford explain why they reject both 'nonfunctional requirements' (born in the late 1970s alongside subjective Function Point Analysis's 'nonfunctional points', carrying self-deprecating negative framing) and 'quality attributes' (sounding like after-the-fact grading rather than upfront design). Calling them **architecture characteristics**—or *system capabilities* as in *Head First Software Architecture* (2024)—keeps them first-class. (Critics also noted that Function Point Analysis merely **provided a veneer of certainty** over deeply subjective estimates, p. 100.)

Figure 4-2 defines an architecture characteristic via **three interlocking criteria** forming a triangle fulcrum beneath `Design` (pp. 101–105): (1) **Specifies a nondomain design consideration**—describes *how* to implement requirements and *why* choices were made rather than functional business rules; (2) **Influences some structural aspect of the design**—distinguishes design-level hygiene from true structural impact (e.g., in a monolith, security can often be handled with coding hygiene like encryption, hashing, and salting, whereas in microservices it may require dedicated hardened services and strict access protocols; conversely, beyond a certain ceiling, scalability *cannot* be solved by clever monolithic code and forces a distributed structural change); and (3) **Critical or important to application success**—every supported characteristic adds complexity, so architects must select the *fewest* essential ones, distinguishing **explicit** characteristics (stated in requirements documents) from **implicit** ones (rarely written down yet mandatory, like availability, reliability, security, or low latency in high-frequency trading).

### Principle: Three-Criteria Structural Filter
- **Rule:** Elevate a concern to an architecture characteristic only when it is non-domain, requires structural support beyond local coding hygiene, and is genuinely critical to system success (explicit or implicit).
- **Rationale:** Filtering out routine coding hygiene and low-impact wish-list items prevents architectural over-engineering while ensuring hidden implicit needs (like low latency or auditability) shape the structure early.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Illustrates domain requirements alongside Auditability, Performance, Security, Data, Legality, and Scalability in Figure 4-1 (p. 99).
- Explains the late-1970s Function Point Analysis origin of 'nonfunctional requirements' and why 'architecture characteristics' (or 'system capabilities' in Head First Software Architecture, 2024) avoids negative framing (pp. 100–101).
- Defines the three criteria in Figure 4-2 (nondomain design consideration, influences structural design, critical/important to success) plus Explicit vs. Implicit modifiers (pp. 101–105).
- Contrasts security (coding hygiene—encryption, hashing, salting—in a monolith vs. hardened service boundaries in microservices) against scalability (forcing distributed structure past monolithic limits) and cites high-frequency trading low latency as an implicit characteristic (pp. 103–105).

**What we infer:**
- The second criterion ('influences structural design') is a sharp guardrail against bloated architecture decks: input sanitization or password salting belongs in coding standards, whereas tenant data isolation or active-active multi-region failover belongs in the structural architecture.
- Explicitly hunting for *implicit* characteristics before starting design prevents late-stage catastrophic rewrites when obvious domain expectations (like PCI audit trails in fintech) were never typed into Jira tickets.

*The three-criteria audit table for a fintech payment gateway below is an original created example distinguishing coding hygiene from structural architecture characteristics.*

### Worked Example (Created): Applying the Three-Criteria Filter to a Fintech Payment Gateway
- **Scenario:** A product spec lists 15 mixed items including 'hash API secrets', 'process 50x Black Friday bursts', 'support Pix instant refunds', and 'PCI-DSS card vault isolation'.
- **Implementation:** Run every item through Figure 4-2's three criteria to separate domain features, coding hygiene, and true driving architecture characteristics.

```text
1. 'Support Pix instant refunds' -> DOMAIN REQUIREMENT (functional behavior, not an '-ility')
2. 'Hash & salt API secrets'     -> CODING HYGIENE (design-level security, no macro-structure change)
3. '50x Black Friday bursts'     -> ARCHITECTURE CHARACTERISTIC (Explicit: Elasticity — shapes structure!)
4. 'PCI-DSS card vault isolation'-> ARCHITECTURE CHARACTERISTIC (Implicit/Explicit: Security — requires isolated network/service zone!)
```

- **Outcome:** The architecture focuses structural effort on Elasticity and Vault Security Isolation instead of burying the team under a 15-item wish list.

### How to Apply
1. Replace 'nonfunctional requirements' with 'architecture characteristics' or 'system capabilities' in RFCs and stakeholder templates.
2. Separate domain behavior (what users do) from non-domain capabilities (what the system must support).
3. Test each candidate against Criterion 2: does it require special structural support or only good coding hygiene?
4. Interview domain experts to uncover *implicit* characteristics (availability, security, auditability, latency) missing from written specs.
- **Where to use:** Project inception, architecture discovery workshops, and filtering bloated NFR spreadsheets.
- **When NOT to use:** Do not argue pedantically with executives who say 'NFR' in meetings—silently translate their concerns into concrete architecture characteristics while building shared vocabulary over time.
- **Verification:** For every characteristic on your architecture brief, can you state explicitly which structural decision it forces and whether it is explicit or implicit?

### Trade-Offs & Common Mistakes
- **Solving a concern via local design/coding hygiene vs. dedicated structural isolation?** Design-level hygiene keeps topology simple and cheap, whereas structural isolation (e.g., separate hardened service or distributed cluster) adds operational overhead that is only justified when design hygiene hits a hard ceiling.
- [Anti-pattern] Labeling critical survival capabilities as 'nonfunctional' and letting product managers deprioritize them until after launch.
- [Anti-pattern] Assuming written requirements list all needed '-ilities' while overlooking implicit domain survival traits.

### Links
- [prerequisite] **fundamentos-arq/identifying-architecture-characteristics**: Chapter 5 applies the explicit vs. implicit distinction from Section 4.1 directly to domain concerns and the Silicon Sandwiches kata.

- **Search terms:** architecture characteristics defined nonfunctional requirements function point analysis quality attributes system capabilities three criteria nondomain structural critical explicit implicit Fig 4-1 Fig 4-2 caracteristicas arquiteturais

---

## §4.2 · Partial Taxonomy: Operational, Structural, Cloud (2e), Cross-Cutting & ISO 25010 (pp. 105–117)

> **Plain idea:** No universal exhaustive catalog of architecture characteristics exists because software evolves continuously (for example, Cloud-provider characteristics joined the 2nd Edition!). Architects organize them into four practical buckets—Operational, Structural, Cloud, and Cross-Cutting—cross-check against ISO 25010 (excluding Functional Suitability), and establish an internal Ubiquitous Language to eliminate terminology ambiguity.

Richards and Ford intentionally title Section 4.2 '(Partially) Listed' because any fixed catalog is obsolete the moment new ecosystems emerge. They organize representative characteristics into four crisp tables: (1) **Operational** (Table 4-1, pp. 107–108, overlapping heavily with DevOps/Ops): *Availability, Continuity, Performance, Recoverability, Reliability/Safety* (explicitly a spectrum, not binary), *Robustness, Scalability*; (2) **Structural** (Table 4-2, pp. 109–110, governing code structure and evolution): *Configurability, Extensibility, Installability, Leverageability/Reuse, Localization, Maintainability, Portability, Upgradeability*; (3) **Cloud Provider Characteristics** (Table 4-3, p. 111—new in 2nd Edition, paired with dedicated Cloud sections across Part II): *On-demand scalability, On-demand elasticity, Zone-based availability, Region-based privacy and security* (data residency laws); and (4) **Cross-Cutting** (Table 4-4, pp. 112–113): *Accessibility, Archivability, Authentication, Authorization, Legal* (GDPR, SOX), *Privacy* (hiding data even from internal DBAs/network architects), *Security, Supportability, Usability/Achievability*.

Pages 113–117 highlight why terminology ambiguity trips up teams: **Interoperability** (published APIs for easy integration) differs subtly from **Compatibility** (adhering to industry/domain standards); **Learnability** can mean either human ease of learning UI or ML self-optimization; and **Availability vs. Reliability** overlap yet differ sharply—illustrated by the **Internet Protocol (IP)** underlying TCP, which is *available* (accepts packets) yet *unreliable* (packets arrive out of order or dropped). Comparing against the **ISO/IEC 25010** taxonomy (Performance Efficiency, Compatibility, Usability, Reliability, Security, Maintainability, Portability, plus Functional Suitability), the authors explicitly *exclude* Functional Suitability from architecture characteristics because it describes motivational domain requirements rather than non-domain capabilities. Their practical remedy (sidebar *The Many Ambiguities in Software Architecture*, p. 117): adopt Domain-Driven Design's **Ubiquitous Language** so everyone inside your organization agrees on exact objective definitions for every '-ility' you care about.

**Complete Per-Row Definitions of Tables 4-1 through 4-4 (pp. 107–113):** **Table 4-1 (Operational, pp. 107–108):** *Availability* = how long the system must be available (if 24/7, steps must allow rapid recovery upon failure); *Continuity* = disaster recovery capability of the system; *Performance* = system performance measured via stress testing, peak analysis, function-usage frequency, and response times; *Recoverability* = business continuity requirements specifying how quickly the system must return online after disaster, including backup strategies and duplicate hardware; *Reliability/safety* = whether the system must be fail-safe or mission-critical affecting lives or causing huge financial loss (a spectrum, not binary); *Robustness* = ability to handle error and boundary conditions during execution (e.g., internet or power failure); *Scalability* = ability to perform and operate as users or requests grow. **Table 4-2 (Structural, pp. 109–110):** *Configurability* = ease with which end users alter software configuration via interfaces; *Extensibility* = how well the architecture accommodates changes extending existing functionality; *Installability* = ease of installing the system on all necessary platforms; *Leverage/reuse* = extent common components can be leveraged across multiple products; *Localization* = multi-language support on entry/query screens and data fields; *Maintainability* = ease of applying changes and improving the system; *Portability* = ability to run on more than one platform (e.g., Oracle and SAP DB); *Upgradeability* = ease and speed of upgrading to a newer version on servers and clients.

**Table 4-3 (Cloud Provider Characteristics, p. 111):** *On-demand scalability* = cloud provider's ability to dynamically increase resources based on demand; *On-demand elasticity* = cloud provider's flexibility as resource demand rises (similar to scalability); *Zone-based availability* = cloud provider's ability to separate resources across compute zones for resilience; *Region-based privacy and security* = legal capability of the cloud provider to store data per country/region complying with citizen data-residency laws. **Table 4-4 (Cross-Cutting, pp. 112–113):** *Accessibility* = ease with which all users—including those with disabilities like color blindness or hearing loss—can access the system; *Archivability* = constraints on archiving or deleting data after a period of time; *Authentication* = security requirements ensuring users are who they say they are; *Authorization* = security requirements ensuring users can access only permitted functions (by use case, subsystem, web page, business rule, field level, etc.); *Legal* = legislative constraints such as data-protection laws (GDPR), financial-record laws (Sarbanes-Oxley), build/deploy regulations, and company reservation rights; *Privacy* = ability to encrypt and hide transactions from internal company employees, even DBAs and network architects; *Security* = rules/constraints for database encryption, internal inter-system network communication, remote user authentication, and other safeguards; *Supportability* = level of technical support needed and degree of logging/diagnostics required to debug errors; *Usability/achievability* = level of training required for users to achieve their goals with the application.

**Complete ISO/IEC 25010 Categories & Subcharacteristics (pp. 114–117):** (1) *Performance Efficiency* — **time behavior** (response, processing times, throughput), **resource utilization** (amounts/types of resources used), **capacity** (degree maximum limits meet requirements); (2) *Compatibility* — **co-existence** (efficient shared-environment execution), **interoperability** (two+ systems exchanging and using information); (3) *Usability* — **appropriateness recognizability**, **learnability**, **user error protection**, **accessibility**; (4) *Reliability* — **maturity** (normal-operation reliability), **availability**, **fault tolerance** (operating despite hardware/software faults), **recoverability** (recovering affected data and restoring desired state); (5) *Security* — **confidentiality** (data accessible only to authorized parties), **integrity** (preventing unauthorized access/modification), **non-repudiation** (proving actions/events occurred), **accountability** (tracing user actions uniquely), **authenticity** (proving user identity); (6) *Maintainability* — **modularity** (discrete components), **reusability** (using an asset in multiple systems), **analyzability** (gathering concrete metrics/diagnostics), **modifiability** (changing without introducing defects/degrading quality), **testability** (ease of testing); (7) *Portability* — **adaptability**, **installability**, **replaceability**; and (8) *Functional Suitability* (excluded by Richards & Ford because it describes motivational requirements rather than architecture characteristics) — **functional completeness** (covering all specified tasks/goals), **functional correctness** (accurate results to required precision), and **functional appropriateness** (facilitating specific tasks/objectives).

### Principle: Establish an Objective Ubiquitous Language for '-ilities'
- **Rule:** Define every chosen operational, structural, cloud, and cross-cutting characteristic inside an internal glossary with measurable meanings so teams never confuse overlapping terms like Availability vs. Reliability or Interoperability vs. Compatibility.
- **Rationale:** Because the industry has no rigid standard vocabulary, teams that skip explicit definitions argue past one another and optimize the wrong system property.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Presents four structured taxonomy tables: Table 4-1 Operational (7 items, pp. 107–108), Table 4-2 Structural (8 items, pp. 109–110), Table 4-3 Cloud Provider (4 items—new in 2e, p. 111), and Table 4-4 Cross-Cutting (9 items, pp. 112–113).
- Contrasts subtle terminology overlaps: Interoperability (published APIs) vs. Compatibility (industry standards), two meanings of Learnability (human UX vs. ML self-optimization), and Availability vs. Reliability via the IP protocol example (available yet unreliable) (pp. 113–114).
- Summarizes ISO/IEC 25010 categories and sub-characteristics, explicitly excluding Functional Suitability as motivational domain requirements rather than architecture characteristics (pp. 114–117).
- Recommends DDD's Ubiquitous Language in the 'Many Ambiguities in Software Architecture' sidebar to prevent terminology confusion inside organizations (p. 117).
- Provides exact per-row definitions across Table 4-1 (7 operational items, pp. 107–108), Table 4-2 (8 structural items, pp. 109–110), Table 4-3 (4 cloud provider items, p. 111), and Table 4-4 (9 cross-cutting items, pp. 112–113).
- Lists all ISO/IEC 25010 subcharacteristics across Performance Efficiency (3), Compatibility (2), Usability (4), Reliability (4), Security (5: confidentiality, integrity, non-repudiation, accountability, authenticity), Maintainability (5: modularity, reusability, analyzability, modifiability, testability), Portability (3), and Functional Suitability (3: functional completeness, functional correctness, functional appropriateness—excluded as motivational requirements) (pp. 114–117).

**What we infer:**
- Table 4-3 (Cloud Provider Characteristics) highlights a vital modern architectural shift: some '-ilities' (like zone-based availability or region-based data residency) are now co-owned between your code topology and your cloud provider's regional primitives.
- Distinguishing Privacy (Table 4-4: hiding data even from internal DBAs/admins via encryption) from Security (network/DB encryption + auth) prevents compliance surprises during SOC 2 or LGPD audits.

*The 4-bucket Ubiquitous Language glossary excerpt below is an original created example showing how an engineering org turns ambiguous terms into unambiguous specs.*

### Worked Example (Created): Disambiguating Overlapping '-ilities' in an Internal Architecture Glossary
- **Scenario:** During an incident postmortem, Product says 'reliability failed', SRE says 'availability was 99.98%', and Legal flags 'privacy breach' because a DBA queried plaintext customer tax IDs.
- **Implementation:** Publish a concise Ubiquitous Language table grounded in Tables 4-1 through 4-4 distinguishing each term with an objective metric.

```text
Term             | Category      | Internal Ubiquitous Definition & Metric
-----------------|---------------|---------------------------------------------------------------------
Availability     | Operational   | HTTP endpoint reachable & responding (e.g. 99.95% uptime; like IP)
Reliability      | Operational   | Correct, ordered, zero-loss execution under load (unlike raw IP)
Privacy          | Cross-Cutting | Field-level encryption hiding PII even from internal DBAs/engineers
Region Residency | Cloud (2e)    | EU/BR citizen rows pinned strictly to provider region (eu-west/sa-east)
```

- **Outcome:** Product, SRE, and Legal immediately align: the endpoint stayed Available (99.98%), Reliability dropped due to lost async messages, and Privacy failed due to missing envelope encryption.

### How to Apply
1. Scan all four tables (Operational, Structural, Cloud, Cross-Cutting) during discovery so no category (especially Cloud residency/zones or Cross-Cutting Privacy/Archivability) is forgotten.
2. Write a 1-sentence internal Ubiquitous Language definition for every characteristic you select.
3. Explicitly separate Availability from Reliability, Interoperability from Compatibility, and Security from Privacy.
4. Exclude functional domain features (ISO Functional Suitability) from your architecture-characteristics list.
- **Where to use:** Discovery checklists, SLA/SLO negotiation, cloud vendor selection, and cross-functional postmortems.
- **When NOT to use:** Do not treat Tables 4-1 through 4-4 as a mandatory 28-item checklist that every system must maximize simultaneously.
- **Verification:** Ask two engineers from different squads to define 'Availability' vs. 'Reliability' and 'Privacy' vs. 'Security': do their definitions match your internal glossary?

### Trade-Offs & Common Mistakes
- **Adopting ISO/IEC 25010 verbatim vs. tailoring a lightweight internal Ubiquitous Language?** ISO 25010 offers useful reference categories, but omits modern cloud-specific characteristics and mixes in Functional Suitability; a lightweight org-specific glossary grounded in Tables 4-1..4-4 stays clearer and easier to evolve.
- [Anti-pattern] Equating Availability with Reliability (forgetting the IP-vs.-TCP distinction: an endpoint can return 200 OK while silently dropping or reordering data).
- [Anti-pattern] Skipping Cloud characteristics (zone-based availability, region-based residency) until after picking an architecture style.

### Links
- [extends] **fundamentos-arq/measuring-and-governing-architecture-characteristics**: Chapter 6 converts these operational, structural, and process characteristics into concrete metrics and automated CI fitness functions.

- **Search terms:** operational structural cloud cross-cutting architecture characteristics Table 4-1 4-2 4-3 4-4 availability continuity performance recoverability reliability robustness scalability configurability extensibility maintainability portability on-demand elasticity zone region privacy ISO 25010 IP TCP ubiquitous language

---

## §4.3 · Synergistic Trade-Offs (Helicopter Controls) & Striving for the Least Worst Architecture (pp. 118–119)

> **Plain idea:** Never strive for the 'best' architecture—strive for the least worst architecture. Because architecture characteristics are not free and pull against each other synergistically like helicopter controls (e.g., stronger security hurts performance), maximizing all of them creates a bloated generic design that fails; instead, cap characteristics tightly and keep the architecture iterative.

Section 4.3 explains four structural reasons why no system can support every architecture characteristic simultaneously (pp. 118–119): (1) **Non-zero cost**—every characteristic demands architect design effort, developer implementation/maintenance effort, and often structural machinery; (2) **Synergistic coupling**—every characteristic interacts with other characteristics and with the domain. Just as airplane pilots struggle learning to fly **helicopters** (where moving one hand/foot control shifts every other axis simultaneously), strengthening **security** (real-time encryption, indirection to hide secrets) directly degrades **performance**; (3) **Terminology ambiguity**—shifting definitions force continuous organizational alignment; and (4) **Expanding operational overlap**—modern styles like microservices blur old 'black box' Ops walls, pulling architecture into deeper collaboration across the entire organization.

This leads to one of the book's most celebrated tips (p. 119): **'Never shoot for the best architecture, but rather the least worst architecture.'** Trying to support too many '-ilities' spawns heavy, generic architectures trying to solve every business problem at once—which almost never work. Instead, design an architecture that is **as iterative as possible**: Agile's core lesson—lowering the cost of iteration—applies at every level including architecture, freeing teams from trying to predict perfection on Attempt #1.

### Principle: Strive for the Least Worst, Iterative Architecture
- **Rule:** Explicitly map opposing '-ility' pairs (like Security vs. Performance), accept deliberate weakness on non-driving characteristics, and optimize for iterative evolvability rather than speculative perfection.
- **Rationale:** Because '-ilities' are synergistically coupled like helicopter controls, optimizing every axis simultaneously guarantees a bloated, brittle architecture that fails in practice.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Lists four reasons systems can support only a few characteristics: non-zero design/dev/maintenance cost, synergistic interaction with other '-ilities' and domain, lack of standard definitions, and expanding cross-org operational complexity (pp. 118–119).
- Uses the helicopter-controls analogy (hand and foot controls affecting every axis) and the Security-vs.-Performance trade-off (encryption + indirection degrading performance) (p. 118).
- Highlights the canonical Tip box: 'Never shoot for the best architecture; strive for the least worst architecture', warning against bloated generic solutions and advocating maximally iterative architecture inspired by Agile (p. 119).

**What we infer:**
- Making an architecture 'iterative' requires concrete structural enablers—clean logical modularity (Ch. 3), automated fitness functions (Ch. 6), and avoiding premature irreversible distributed splits.
- Explicitly writing a 'Non-Goals / Accepted Weaknesses' section in every architecture brief operationalizes 'least worst' thinking by making trade-offs visible to stakeholders.

*The explicit Helicopter-Control Trade-Off Ledger below is an original created example illustrating how an architect documents deliberate compromises on non-driving '-ilities'.*

### Worked Example (Created): Documenting Deliberate 'Least Worst' Trade-Offs for a Multi-Tenant SaaS MVP
- **Scenario:** Founders demand 'bank-grade zero-trust encryption, sub-10ms latency, infinite elasticity, multi-cloud portability, and launch in 8 weeks with 5 engineers'.
- **Implementation:** Show the synergistic helicopter-control conflicts explicitly and lock in a focused 'least worst' iterative architecture.

```text
Synergistic Conflicts Surfaced:
  - Zero-trust per-hop encryption + KMS lookup  <-- pulls against --> sub-10ms latency
  - Multi-cloud portability                     <-- pulls against --> 8-week launch & managed elasticity

Chosen 'Least Worst' Architecture (Iteration 1):
  OPTIMIZE: Time-to-Market (Agility), Tenant Data Security, Maintainability (Modular Monolith on 1 Cloud)
  DELIBERATELY ACCEPT: Single-cloud lock-in (low Portability), p95 ~80ms latency (not <10ms)
  ITERATION SEAM: Repository & Auth adapters cleanly isolated so multi-region or DB sharding can evolve later.
```

- **Outcome:** The 5-engineer team ships securely in 7 weeks instead of stalling for 9 months on a multi-cloud distributed platform nobody yet uses.

### How to Apply
1. Pair every requested '-ility' with the opposing '-ility' it degrades (e.g., Security vs. Performance, Portability vs. Cloud Elasticity).
2. Force stakeholders to choose which side of each conflict matters most for the current business phase.
3. Write an explicit 'Deliberately Deprioritized '-ilities'' block so the team stops over-building generic scaffolding.
4. Design clean logical seams so the architecture can iterate as real production bottlenecks emerge.
- **Where to use:** Stakeholder expectation-setting, greenfield scoping, and pushing back against impossible 'maximize everything' RFPs.
- **When NOT to use:** Do not use 'least worst' as an excuse for sloppy fundamentals—implicit survival baselines (basic security hygiene, backups, modular boundaries) remain non-negotiable.
- **Verification:** Does your architecture document explicitly state which '-ilities' you are *sacrificing* to achieve your top drivers, and how the design supports safe iteration?

### Trade-Offs & Common Mistakes
- **Generic 'solve-everything' architecture upfront vs. focused iterative 'least worst' architecture?** Generic upfront architectures collapse under their own complexity and cost before delivering value; focused iterative architectures deliver quickly and adapt safely when real usage clarifies future constraints.
- [Anti-pattern] Promising stakeholders maximum performance, maximum security, maximum portability, and minimal cost simultaneously.
- [Anti-pattern] Treating architecture as a frozen one-shot design rather than an iterative Agile capability.

### Links
- [extends] **fundamentos-arq/identifying-architecture-characteristics**: Chapter 5 illustrates the catastrophic cost of ignoring 'least worst' architecture with the historical Vasa warship case study and the Top-3 cap.
- [extends] **pragmatic-programmer/the-basic-tools**: Designing an iterative architecture directly mirrors The Pragmatic Programmer's ETC (Easier To Change) and reversibility ethos.

- **Search terms:** least worst architecture synergistic helicopter controls security versus performance iterative agile architecture trade-offs arquitetura menos pior helicoptero

---

## All 2 Inspected Figures (Original Redraws)

### Figure 4-1 (p. 99, PDF 99) — Software Solution: Domain Requirements Plus Architecture Characteristics
- **What it shows:** Seven side-by-side vertical slots composing a complete software solution: Auditability, Performance, Security, Requirements (center domain slot), Data, Legality, and Scalability.
- **How to read:** Notice that functional Requirements sit as just one column flanked by six non-domain architecture characteristics—visually proving architecture covers far more than functional user stories.
- **Key insight:** What differentiates software architecture from pure feature coding is explicitly designing the non-domain capabilities framing functional requirements.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-4-1.svg

```text
  +---------+ +---------+ +--------+ +------------+ +----+ +--------+ +-----------+
  |Auditab. | |Perform. | |Security| |Requirements| |Data| |Legality| |Scalability|
  +---------+ +---------+ +--------+ +------------+ +----+ +--------+ +-----------+
   <------- Non-domain '-ilities' ----> [DOMAIN] <---- Data/Legal/Scale '-ilities' ->
```

### Figure 4-2 (p. 102, PDF 102) — The Differentiating Criteria of Architecture Characteristics (Fulcrum Triangle)
- **What it shows:** A triangle fulcrum balancing a horizontal `Design` beam at its apex. Its three edges name the three criteria—'Specifies a nondomain design consideration' (left), 'Influences some structural aspect of design' (right), and 'Critical or important to application success' (bottom)—with `Explicit` and `Implicit` modifiers inside.
- **How to read:** Test any candidate requirement against all three edges of the triangle; only items satisfying all three earn the structural investment of an architecture characteristic.
- **Key insight:** The fulcrum geometry deliberately illustrates that all three criteria reinforce one another and create balancing trade-offs across the system design.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-4-2.svg

```text
               =========== Design ===========
                             /\
    Specifies nondomain     /  \     Influences structural
    design consideration   /    \    aspect of the design
                          /Exp Imp\
                         /_________\
              Critical or important to application success
```
