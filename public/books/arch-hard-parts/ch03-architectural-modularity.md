# SAHP Chapter 3: Architectural Modularity

- **Book:** Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edition:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Pages:** pp. 45–62 (PDF 63–80)
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts/ch03-architectural-modularity
- **Verification:** 9.5/10 (2027-01-01) · Ledger 14/18 extracted

> **Plain-language summary:** Never break apart a monolith just because 'nothing else worked'—build an evidence-backed business case linking concrete system failures to the five architectural modularity drivers: Maintainability, Testability, and Deployability (which drive Agility and Speed-to-Market), plus Scalability/Elasticity and Availability/Fault Tolerance (which together deliver Competitive Advantage). Crucially, modularity does not always require distribution (Modular Monolith and Microkernel achieve strong maintainability/testability/deployability), and excessive synchronous inter-service chatter erodes every modularity benefit into a 'big ball of distributed mud.'

## §3.1 · Why Architectural Modularity Matters & The Drivers Hierarchy (pp. 45–50)

> **Plain idea:** Unlike a skyscraper whose structure stays fixed for decades, software architecture must continuously absorb business change (M&A, competition, AI/ML, demand) and technical change (cloud, containers, DevOps). Explaining monolith capacity via the water-glass analogy (one full glass vs. two half-full glasses) and mapping five technical drivers (Maintainability, Testability, Deployability, Scalability, Availability/Fault Tolerance) directly to Agility, Speed-to-Market, and Competitive Advantage turns refactoring from an IT wish into a funded business case.

Chapter 3 opens after a tense meeting where Penultimate Electronics' business sponsors threaten to shut down the Sysops Squad support business line. When Austen argues for breaking apart the monolith 'because nothing else worked,' lead architect Logan rejects that pitch immediately: business sponsors will never fund a costly migration without a clear business case matching architectural modularity benefits to specific system problems and explicitly documenting the trade-offs. Businesses face relentless change—mergers and acquisitions (suddenly multiplying customer volume), competition, AI/ML innovation—alongside rapid technical shifts (containers, cloud, DevOps, CD pipelines). Unlike a physical building, software architecture must adapt continuously.

To communicate monolith resource limits clearly to C-level executives, the authors introduce the Water Glass Analogy (Figures 3-1 & 3-2): the glass represents the server/VM (CPU, memory, threads) and the water represents the monolithic application. Once a monolith fills the glass, simply cloning another glass fills the second VM to the same brim—whereas splitting the application into two modular units pours half into an empty glass, unlocking 50% capacity headroom for growth. Citing Forbes (Jan 2020, David Benjamin & David Komlos) on bold, urgent course-corrections separating winners from losers, Figure 3-3 organizes all modularity drivers into a clean business-value tree: Maintainability, Testability, and Deployability compose Agility -> Speed-to-Market; combining Speed-to-Market with Scalability and Availability/Fault Tolerance delivers Competitive Advantage. Critically, the authors emphasize that modularity does NOT automatically require distribution: a Modular Monolith (domain-partitioned) or Microkernel (plug-in partitioned) already achieves strong maintainability, testability, and deployability inside a single deployment unit.

### Principle: Justify Every Decomposition with Explicit Business-to-Technical Modularity Drivers
- **Rule:** Never propose breaking apart a monolith without mapping specific business pain points onto the 5 modularity drivers (Fig. 3-3) and checking whether monolithic modularity (Modular Monolith / Microkernel) suffices before paying distributed costs.
- **Rationale:** Stakeholders fund measurable speed-to-market, uptime, and growth outcomes—not abstract refactoring slogans—and monolithic modularity avoids distributed complexity when scalability/fault isolation aren't the bottleneck.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Logan warns Addison and Austen that 'nothing else worked' is not a business justification; build a case by understanding modularity benefits, matching them to current issues, and documenting trade-offs (p. 46).
- Presents the Water Glass Analogy (Figs. 3-1 & 3-2) as a C-level explanation of monolith capacity ceilings vs. modular 50% headroom (pp. 47–48).
- Quotes Forbes (Jan 2020, David Benjamin & David Komlos) on bold course-corrections and maps all drivers in Figure 3-3: Availability + Speed-to-market (Agility <- Deployability, Testability, Maintainability) + Scalability -> Competitive Advantage (pp. 49–50).
- Explicitly notes modularity does not require distribution: Modular Monolith (domain-partitioned) and Microkernel (plug-in components) provide maintainability, testability, and deployability monolithically (p. 50).

**What we infer:**
- Figure 3-3 is a decision filter between Modular Monolith and Distributed Architecture: if your pain points sit solely under Agility (Maintainability, Testability, Deployability), a Modular Monolith often wins; if Availability/Fault Tolerance or independent Scalability/Elasticity are failing, distributed deployment units become justified.

*The driver-to-style decision matrix below synthesizes Figure 3-3 and p. 50's monolithic-vs-distributed distinction.*

### Worked Example (Created): Filtering Refactoring Proposals Using the Figure 3-3 Drivers Tree
- **Scenario:** Two internal product teams both ask for a 9-month microservices migration budget.
- **Implementation:** Map each team's real symptoms onto Figure 3-3's five drivers before approving distributed infrastructure.

```text
Team A (Internal HR App): Pain = slow changes & messy tests. Zero scale/uptime crisis.
  -> Drivers hit: Maintainability + Testability only -> Refactor to Modular Monolith (avoid distributed tax).

Team B (Customer Ticketing): Pain = reporting crashes freeze customer ticket entry + >25 user load stalls.
  -> Drivers hit: Availability/Fault Tolerance + Scalability + Agility -> Distributed architecture justified.
```

- **Outcome:** Directs engineering capital strictly where distributed modularity solves real business bottlenecks.

### How to Apply
1. Start with observed business failures (customer churn, outages, slow releases), never with a target architecture buzzword.
2. Map each failure to the exact technical drivers in Figure 3-3 (Maintainability, Testability, Deployability, Scalability, Availability/Fault Tolerance).
3. Check if only Agility drivers apply—if so, evaluate Modular Monolith or Microkernel first.
4. Use the Water Glass Analogy and the Figure 3-3 hierarchy to present ROI and consequences to business sponsors.
- **Where to use:** Executive funding proposals, monolith modernization kickoffs, and architecture review gates.
- **When NOT to use:** Small, stable applications with low change velocity and ample vertical server headroom.
- **Verification:** Does every proposed decomposition link directly to at least one measurable failure in Figure 3-3's five drivers AND explicitly evaluate monolithic modularity first?

### Trade-Offs & Common Mistakes
- **Monolithic modularity (Modular Monolith / Microkernel) vs. distributed modularity (SBA / Microservices)?** Monolithic modularity improves maintainability, testability, and logical deployability without network latency, distributed transactions, or multi-service ops; distributed modularity unlocks independent scalability, elasticity, and fault isolation at the cost of distributed operational complexity.
- [Anti-pattern] Pitching an expensive monolith rewrite to executives because 'nothing else worked' without evidence-backed drivers.
- [Anti-pattern] Equating 'architectural modularity' exclusively with microservices while overlooking Modular Monolith and Microkernel.

### Links
- [extends] **fundamentos-arq/modular-monolith-architecture**: Connects directly to FSA2's Modular Monolith chapter showing how domain-partitioned monoliths achieve agility before distribution.

- **Search terms:** architectural modularity water glass analogy capacity headroom competitive advantage speed-to-market agility maintainability testability deployability scalability availability fault tolerance modular monolith microkernel Forbes

---

## §3.2 · Agility Drivers: Maintainability, Testability & Deployability (and the Distributed Mud Trap) (pp. 50–56)

> **Plain idea:** Modularity powers Agility across three levers: shrinking change scope from application-level (Layered) to domain-level (Service-Based) to function-level (Microservices) for Maintainability; narrowing regression scope and raising test completeness for Testability; and lowering ceremony, risk, and release interval for Deployability. Warning: if fine-grained services talk heavily to one another, testing scope and deployment coupling rebound right back—creating a 'big ball of distributed mud.'

Maintainability measures the ease of adding, changing, or removing features and applying patches or framework upgrades. Because composite characteristics are hard to quantify, the authors cite Alexander von Zitzewitz (founder of hello2morrow) and his initial Maintainability Level equation ML = 100 * sum(ci) (0%–100% across k logical components, emphasizing that higher incoming coupling ci lowers overall maintainability), alongside five practical component metrics: Component coupling, Component cohesion, Cyclomatic complexity, Component size (aggregated statements), and Technical vs. domain partitioning. Tracing a concrete change—adding an expiration date to a customer's wish list—shows change scope shrinking sharply with modularity: Application-level in a Layered Monolith (Figure 3-4, coordinating 3 teams: UI, backend, and database), Domain-level in Service-Based Architecture (Figure 3-5, isolating 1 of 4 domain services), and Function-level in Microservices (Figure 3-6, touching 1 of 6 services plus its private DB).

Testability combines ease of testing and completeness of testing. Giant monoliths force developers to run hundreds or thousands of regression tests for a tiny change and debug unrelated failures. Splitting into independent deployment units shrinks test suites and boosts completeness—EXCEPT when services communicate heavily: Figure 3-7 shows that while changing isolated Service A tests only Service A, wiring Service A -> Service B -> Service C -> Service A expands the testing scope back to all three services. Deployability likewise spans three dimensions—ease, frequency, and risk (balanced against end users' capacity to absorb change). Monoliths suffer from multi-week/monthly release ceremony (code freezes, mock deployments, bundled high-risk batches). Yet overly chatty fine-grained services destroy deployability too; quoting Matt Stine: 'If your microservices must be deployed as a complete set in a specific order, please put them back in a monolith and save yourself some pain'—the infamous 'big ball of distributed mud.'

Exact Chapter 3 component-level maintainability metric definitions (printed p. 51 / PDF p. 69): (1) Component coupling — 'The degree and manner to which components know about one another'; (2) Component cohesion — 'The degree and manner to which the operations of a component interrelate'; (3) Cyclomatic complexity — 'The overall level of indirection and nesting within a component'; (4) Component size — 'The number of aggregated statements of code within a component'; and (5) Technical versus domain partitioning — components aligned by technical usage versus domain purpose. In the Wishlist expiration-date example (p. 52 / PDF p. 70), an application-level layered change coordinates at least three teams: UI team adds the new expiry field to the screen; Backend team adds expiry business rules and changes contracts; Database team alters the Wishlist table schema to add the expiry column.

### Principle: Modularity Gains Require Low Inter-Service Coupling (Avoid the Distributed Monolith)
- **Rule:** Track change scope (application -> domain -> function), regression test scope, and independent deployability together; if services require lockstep testing or ordered joint deployment, halt splitting and re-examine coupling.
- **Rationale:** Chattering services re-create monolithic test and deployment pain across network boundaries—producing a 'big ball of distributed mud' with higher operational overhead than the original monolith.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Cites Alexander von Zitzewitz (hello2morrow) maintainability level formula ML = 100 * sum(ci) and lists 5 relative maintainability metrics: component coupling, cohesion, cyclomatic complexity, component size, and technical vs. domain partitioning (pp. 50–51).
- Traces adding an expiration date to a customer's wish list across Layered (Fig. 3-4, 3 teams: UI/backend/DB), Service-Based (Fig. 3-5, domain-level), and Microservices (Fig. 3-6, function-level) (pp. 51–53).
- Defines Testability (ease + completeness) and illustrates in Figure 3-7 how inter-service calls (A->B->C->A) expand testing scope back across all 3 services (pp. 54–55).
- Defines Deployability (ease + frequency + risk, balanced with user absorption rate) and quotes Matt Stine warning against 'big ball of distributed mud' ordered deployments (pp. 55–56).
- Defines the five standalone component maintainability metrics verbatim on p. 51 (PDF p. 69): Component coupling, Component cohesion, Cyclomatic complexity, Component size, and Technical vs. domain partitioning, plus the three-team Wishlist expiry breakdown on p. 52.

**What we infer:**
- The wish-list expiration example exposes Conway's Law in action: technical-layer partitioning forces 3-team handoffs for a single feature, whereas domain partitioning lets one cross-functional team ship end-to-end.

*The comparison table below captures the exact wish-list change-scope progression from Figures 3-4, 3-5, and 3-6 (pp. 51–56).*

### Worked Example (Created): Wishlist Expiration Date Change Scope Across Three Architecture Styles (pp. 51–53)
- **Scenario:** Product requires adding an expiration date field to items stored in a customer's wish list.
- **Implementation:** Compare team handoffs, deployable blast radius, and regression test scope across Layered Monolith, Service-Based Architecture, and Microservices.

```text
1. Monolithic Layered (Fig. 3-4): Application-level change scope
   -> 3 teams (UI + Backend + DBA) | Full app regression | Entire monolith redeployed
2. Service-Based Arch (Fig. 3-5): Domain-level change scope
   -> 1 of 4 domain services + UI + shared DB | Domain-scoped tests | 1 domain service deployed
3. Microservices (Fig. 3-6):      Function-level change scope
   -> 1 Wishlist service + private DB + UI | Function-scoped tests | 1 tiny service deployed
   (Warning: only holds if Wishlist is NOT tightly chained via sync calls as in Fig. 3-7!)
```

- **Outcome:** Demonstrates clearly how domain partitioning reduces coordination overhead—while reminding teams that cross-service chatter erodes the gain.

### How to Apply
1. Measure baseline maintainability using component coupling, cohesion, cyclomatic complexity, size, and partitioning style.
2. Measure testability by checking BOTH test execution time/ease AND percentage of obsolete/skipped tests (completeness).
3. Measure deployability across ease, release frequency, ceremony (code freezes/mock deploys), and change failure risk.
4. Audit inter-service call graphs after splitting: apply Matt Stine's rule if services require ordered lockstep deploys.
- **Where to use:** Diagnosing slow delivery pipelines, flaky monolithic regression suites, and evaluating distributed-monolith symptoms.
- **When NOT to use:** Do not push deployment frequency faster than end users or enterprise customers can safely absorb UI/workflow changes.
- **Verification:** Can a single feature change be tested inside one service's test suite and deployed independently without coordinating deployment order with peer services?

### Trade-Offs & Common Mistakes
- **Smaller deployment units vs. cross-service communication overhead?** Shrinking services narrows local change/test scope, but over-splitting increases inter-service dependencies (Fig. 3-7), reversing testability and deployability gains into a distributed monolith.
- [Anti-pattern] Equating 'having lots of unit tests' with high testability when 30%+ are commented out/obsolete and the entire suite must run for every tiny edit.
- [Anti-pattern] Deploying microservices in a required sequential order ('big ball of distributed mud').

### Links
- [prerequisite] **arch-hard-parts/service-granularity**: Chapter 7 formalizes how to balance granularity disintegrators against integrators so teams avoid Matt Stine's distributed mud trap.

- **Search terms:** maintainability Alexander von Zitzewitz hello2morrow ML formula component coupling cohesion cyclomatic complexity wish list expiration testability ease completeness deployability Matt Stine big ball of distributed mud

---

## §3.3 · Scalability vs. Elasticity (MTTS Star Ratings) & Availability / Fault Tolerance (pp. 56–59)

> **Plain idea:** Scalability handles gradual long-term user growth (primarily a function of modularity), while Elasticity handles sudden, erratic traffic spikes like concert ticket sales jumping from 20 to 3,000 users in seconds (primarily a function of granularity and low Mean Time To Startup / MTTS). Fault tolerance keeps unaffected capabilities running when one area suffers a fatal error—which cloning a monolith cannot guarantee against software bugs, and synchronous inter-service dependencies immediately undermine.

The authors draw a sharp architectural line between Scalability (remaining responsive as user load grows gradually over time) and Elasticity (remaining responsive during instantaneous, erratic load spikes—Figure 3-8). A concert-ticketing system illustrates elasticity vividly: leaping from 20 to 3,000 concurrent users in seconds demands an extremely small Mean Time To Startup (MTTS), achieved architecturally through tiny fine-grained services and at design time through lightweight runtimes. Therefore, scalability is primarily a function of modularity (separate deployment units), whereas elasticity is primarily a function of granularity (small unit size / fast MTTS). Figure 3-9 quantifies this progression with exact star ratings: Monolithic Architecture scores 1/5 Scalability and 1/5 Elasticity (application-level scaling, expensive in cloud, poor MTTS); Service-Based Architecture rises to 3/5 Scalability but only 2/5 Elasticity (coarse-grained domain services carry fair/slower MTTS); Microservices maximize both at 5/5 Scalability and 5/5 Elasticity (function-level scaling, excellent MTTS). As before, synchronous cross-service chatter degrades both scalability and elasticity.

Availability/Fault Tolerance in the modularity context means the ability for parts of the system to stay responsive and available while another part suffers a catastrophic failure (e.g., an out-of-memory crash in payment processing must not stop retail shoppers from browsing and placing orders). Load-balancing multiple identical instances of a monolith is both expensive and ineffective against programming bugs, because the same bug exists in every instance and can take down all copies. Breaking the system into separate deployment units isolates catastrophic failures at the domain or function level—with one vital caveat: if Service A depends synchronously on failing Service B, fault tolerance collapses. Asynchronous communication is therefore essential to preserve distributed fault tolerance.

### Principle: Match Granularity to MTTS/Elasticity Needs and Isolate Faults Asynchronously
- **Rule:** Use separate deployment units for scalability and fault isolation, reserve fine-grained low-MTTS services where bursty elasticity demands them, and remove synchronous chains across failure boundaries.
- **Rationale:** Coarse-grained services scale well gradually (3/5) but start too slowly for sudden spikes (2/5), while synchronous calls propagate a single service's crash directly into its callers.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Defines Scalability (gradual growth) vs. Elasticity (instantaneous erratic spikes), illustrated by Figure 3-8 and the concert-ticketing spike from 20 to 3,000 concurrent users in seconds driven by Mean Time To Startup (MTTS) (pp. 56–57).
- Distinguishes elasticity as a function of granularity vs. scalability as a function of modularity, presenting exact star ratings in Figure 3-9: Monolithic (1★/1★), Service-Based (3★/2★), Microservices (5★/5★) (pp. 57–58).
- Defines Fault Tolerance via the retail payment OOM crash example, explains why load-balancing monolith instances fails against shared programming bugs, and warns that synchronous dependencies negate fault isolation (pp. 58–59).

**What we infer:**
- Because cloud billing charges per replica footprint, scaling an entire monolith just to serve one hot endpoint multiplies infrastructure spend—making selective extraction of high-load or crash-prone subsystems (like Reporting or Ticketing) far more economical.

*The comparison block below summarizes the exact star ratings and MTTS profiles from Figure 3-9 (pp. 57–58).*

### Worked Example (Created): Scalability, Elasticity & Fault-Isolation Profile by Style (Fig. 3-9, pp. 57–59)
- **Scenario:** An architect must decide whether Service-Based Architecture suffices or Microservices are needed for a system facing sudden 150x flash-sale spikes and strict fault isolation.
- **Implementation:** Evaluate scalability, elasticity/MTTS, and synchronous fault propagation across all three styles.

```text
Monolithic Layered: Scalability 1/5 | Elasticity 1/5 | Poor MTTS | App-level fault blast radius
Service-Based Arch: Scalability 3/5 | Elasticity 2/5 | Fair MTTS | Domain-level fault isolation
Microservices:      Scalability 5/5 | Elasticity 5/5 | Excellent MTTS | Function-level isolation
(Critical rule: minimize synchronous inter-service calls so bursts & crashes do not cascade!)
```

- **Outcome:** Clarifies why flash-sale/concert-ticket workloads require fine-grained low-MTTS microservices with async decoupling, while steady-growth enterprise domains thrive on Service-Based Architecture.

### How to Apply
1. Classify traffic patterns: gradual growth (Scalability) vs. abrupt spikes (Elasticity).
2. Measure Mean Time To Startup (MTTS) of candidate deployables against spike-onset latency.
3. Identify crash-prone or heavy subsystems (e.g., reporting, payments) that must never bring down core user flows.
4. Break synchronous runtime dependencies across fault-isolation boundaries using asynchronous queues or graceful degradation.
- **Where to use:** Capacity planning, cloud cost optimization, high-availability architecture design, and incident post-mortems.
- **When NOT to use:** Do not chase 5/5 micro-elasticity (and pay its operational tax) for predictable internal workloads where 3/5 Service-Based scalability already exceeds 5-year projections.
- **Verification:** Simulate an out-of-memory kill on a non-core subsystem (such as Reporting or Surveys): does core customer functionality remain 100% responsive with zero cascading timeouts?

### Trade-Offs & Common Mistakes
- **Coarse-grained domain services (SBA: 3★ scale / 2★ elasticity) vs. fine-grained microservices (5★ / 5★)?** Coarse domain services are far simpler to build and operate but spin up too slowly (fair MTTS) for sudden 150x bursts; fine-grained microservices achieve rapid MTTS and function-level fault containment at the cost of distributed workflows, network latency, and higher operational complexity.
- [Anti-pattern] Assuming load-balancing multiple monolith replicas provides fault tolerance against programming bugs that crash every replica identically.
- [Anti-pattern] Splitting services for fault tolerance while keeping synchronous calls between them so a failure in one still crashes the caller.

### Links
- [extends] **fundamentos-arq/microservices-architecture**: Aligns directly with FSA2's standardized star-rating matrices across Layered, Service-Based, and Microservices styles.

- **Search terms:** scalability elasticity MTTS mean time to startup concert ticketing 20 3000 concurrent users star ratings 1 3 5 fault tolerance availability OOM payment crash asynchronous

---

## §3.4 · Sysops Squad Saga: Mapping Real Metrics to Modularity Drivers & ADR-02 (pp. 59–62)

> **Plain idea:** Addison and Austen turn Sysops Squad's crisis into an approved business case by backing every modularity driver with concrete production evidence—over 30% of unit tests commented out/obsolete, Parker's risky monthly releases with mock deploys and code freezes, surveys/reporting crashing core ticketing, and Sydney's finding that the monolith freezes whenever >25 customers create tickets simultaneously OR daytime operational reports run—codified in ADR-02 with 6 explicit decision goals and 4 honest consequences.

Working systematically through the business sponsors' complaints, Addison and Austen match every single symptom to concrete metrics and Figure 3-3's five drivers: (1) Maintainability—developers complain the monolith is too huge to locate changes safely without breaking unrelated areas; (2) Testability—Austen initially assumes automated unit tests have this covered until Addison shows that over 30% of test cases are commented out or obsolete, critical workflows lack tests, and running the entire monolithic suite for tiny changes causes unrelated failures; (3) Deployability—because monolithic deployment risk is so high, release manager Parker enforces monthly releases with code freezes and mock deployments, piling untested combined changes together; Addison clarifies that deployability is BOTH a deployment-pipeline concern AND an architectural scoping concern.

Next they diagnose customer cancellations using production telemetry: (4) Availability/Fault Tolerance—recent metrics show core ticketing is NOT what crashes the system; Customer Surveys and Reporting cause the crashes, so isolating them keeps customer ticketing alive; and (5) Scalability + Database Load—developer Sydney's analysis pinpoints two exact freeze triggers: >25 concurrent customers creating tickets simultaneously, AND running operational reports during the day while customers enter tickets. Breaking apart both the application AND the monolithic database isolates reporting load and scales ticketing. Addison records all 6 benefits and 4 candid downsides (feature delays, migration cost TBD, release engineers managing multiple units before pipeline upgrades, and mandatory database decomposition) in ADR-02 ('Migrate Sysops Squad Application to a Distributed Architecture', pp. 61–62), winning immediate sponsor approval.

### Principle: Ground Architecture Business Cases in Telemetry and Honest Consequences
- **Rule:** Pair every modularity driver in your migration ADR with hard production telemetry (test rot %, crash culprits, concurrency freeze thresholds) and state feature-delay, cost, pipeline, and database consequences candidly.
- **Rationale:** Honest metrics earn executive trust and protect the team from surprise scope explosions (like discovering mid-project that the database and CI/CD pipeline must also change).

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Documents exact Sysops Squad diagnostic evidence: >30% commented-out/obsolete unit tests (p. 59); Parker's monthly releases with mock deployments and code freezes (p. 60); Customer Survey & Reporting crashing core ticketing (p. 60); Sydney's analysis showing freezes at >25 concurrent ticket-creating customers OR during daytime operational reporting (p. 61).
- Presents full ADR-02 ('ADR: Migrate Sysops Squad Application to a Distributed Architecture') with Context, 6 Decision objectives, and 4 explicit Consequences (feature delays, additional cost TBD, release engineers managing multiple units until pipeline changes, breaking apart monolithic database) (pp. 61–62).

**What we infer:**
- Note how Sydney's single telemetry query ('>25 concurrent users OR daytime reporting freezes the app') did more to unlock executive funding than weeks of abstract architectural debate.

*The ADR block below preserves the complete structure, all 6 Decision points, and all 4 Consequences of ADR-02 from printed pp. 61–62 (PDF pp. 79–80).*

### Worked Example (Created): ADR-02: Migrate Sysops Squad Application to a Distributed Architecture (pp. 61–62)
- **Scenario:** Penultimate Electronics sponsors must decide whether to fund a major architecture migration or shut down the failing Sysops Squad support-contract line.
- **Implementation:** Present ADR-02 mapping all 5 modularity drivers and telemetry directly to 6 concrete outcomes and 4 transparent consequences.

```text
ADR: Migrate Sysops Squad Application to a Distributed Architecture (pp. 61–62)
Context: Monolithic problem-ticket app (registration, ticketing, reporting, billing, admin)
         suffering from scalability (>25 concurrent users), daytime reporting freezes,
         availability crashes (surveys/reporting), >30% obsolete tests, monthly risky releases.
Decision (6 goals):
  1. Isolate core ticketing for higher availability & fault tolerance.
  2. Scale ticket creation & customer growth to eliminate freezes.
  3. Separate reporting functionality and DB load to stop daytime freezes.
  4. Implement features & bug fixes faster (overall agility/maintainability).
  5. Reduce regression bugs via scoped test suites (testability).
  6. Deploy weekly or daily with lower ceremony (deployability).
Consequences (4 trade-offs accepted):
  1. Delays to new features while developers execute the migration.
  2. Additional migration cost (estimates TBD).
  3. Release engineers must manage/monitor multiple deployables until pipeline is upgraded.
  4. Requires breaking apart the monolithic database.
```

- **Outcome:** Business sponsors approve the migration immediately because benefits, telemetry, and costs are stated crisply without hiding trade-offs.

### How to Apply
1. Audit actual test health (active vs. commented/obsolete %), release cadence/ceremony, crash origins, and concurrency/DB-load freeze thresholds.
2. Map each verified metric to its matching Figure 3-3 driver.
3. Draft a crisp Context/Decision/Consequences ADR disclosing feature delays, budget impact, pipeline updates, and database splitting.
4. Present the business case to sponsors and secure explicit alignment on the trade-offs before beginning decomposition.
- **Where to use:** Securing executive sponsorship and budget for any multi-quarter brownfield modernization.
- **When NOT to use:** Do not fabricate telemetry or omit database/pipeline/feature-freeze consequences to get faster initial sign-off—hidden costs destroy trust mid-migration.
- **Verification:** Did business sponsors explicitly sign off on BOTH the target benefits AND the Consequences section (feature slowdown, cost, pipeline changes, DB split)?

### Trade-Offs & Common Mistakes
- **Pausing new features for structural migration vs. continuing to patch the failing monolith?** Patching preserves short-term feature output on paper but compounds regressions, freezes, and customer churn; migrating pauses new features temporarily and adds operational complexity, but rescues availability, scalability, and long-term agility.
- [Anti-pattern] Assuming testability is fine based on total test count without auditing commented-out/obsolete tests and workflow gaps.
- [Anti-pattern] Treating deployability solely as a CI/CD pipeline issue while ignoring monolithic architectural blast radius.

### Links
- [prerequisite] **arch-hard-parts/architectural-decomposition**: With ADR-02 approved by sponsors, Chapter 4 immediately asks how to evaluate codebase decomposability and choose between Component-Based Decomposition and Tactical Forking.

- **Search terms:** Sysops Squad business case ADR-02 30 percent obsolete tests Parker monthly releases Sydney 25 concurrent customers reporting freeze distributed architecture consequences

---

## All 9 Inspected Figures (Original Redraws)

### Figure 3-1 (p. 48, PDF 66) — A Full Glass Representing a Large Monolithic Application Close to Capacity
- **What it shows:** A single water glass filled to ~85% capacity, where the glass represents server/VM resources (CPU, memory, threads) and the water represents the growing monolithic application, paired with why cloning another glass fails to increase per-unit headroom.
- **How to read:** Compare the water line near the rim against the remaining ~15% headroom: every new feature or M&A load surge pushes the monolith against its machine ceiling.
- **Key insight:** Cloning a full monolith into a second VM merely creates two nearly full glasses rather than relieving internal resource pressure.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-1.svg

```text
  \~~~~~~~~~~~~~/  <-- 85% FULL (CPU / Memory / Threads)
   \   WATER   /       Glass = Server/VM | Water = Monolith
    \ (APP)   /        Cloning adds another equally full glass!
     \_______/
```

### Figure 3-2 (p. 48, PDF 66) — Two Half-Full Glasses Representing a Modular Application with Capacity for Growth
- **What it shows:** Two separate water glasses each filled to ~44% capacity (Deployment Unit A and Deployment Unit B), illustrating how splitting a monolith pours half the workload into a new container and frees 50%+ capacity headroom in each.
- **How to read:** Contrast the empty upper half of both glasses against Figure 3-1: each independent deployment unit can now scale and evolve independently.
- **Key insight:** The water-glass metaphor translates technical architectural modularity into intuitive capacity economics for C-level sponsors.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-2.svg

```text
  \           /      \           /
   \~~~~~~~~~/        \~~~~~~~~~/    50%+ headroom in each glass!
    \ Unit A/          \ Unit B/     Independent scaling & growth
     \_____/            \_____/
```

### Figure 3-3 (p. 50, PDF 68) — The Drivers for Modularity and the Relationships Among Them
- **What it shows:** A hierarchical driver tree linking Competitive Advantage (top) to Availability, Speed-to-Market, and Scalability; Speed-to-Market to Agility; and Agility to Deployability, Testability, and Maintainability.
- **How to read:** Read top-down from executive outcomes (Competitive Advantage, Speed-to-Market, Agility in warm highlight boxes) to the 5 measurable technical modularity drivers (Availability, Scalability, Deployability, Testability, Maintainability).
- **Key insight:** Every legitimate modularity initiative maps cleanly onto these 5 technical drivers; if only the bottom 3 (Agility) matter, a Modular Monolith may suffice without distribution.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-3.svg

```text
                [ Competitive Advantage ]
               /            |            \
      Availability   [ Speed-to-Market ]  Scalability
                            |
                       [ Agility ]
                     /      |      \
           Deployability Testability Maintainability
```

### Figure 3-4 (p. 52, PDF 70) — With Monolithic Layered Architectures, Change Is at an Application Level
- **What it shows:** A monolithic layered architecture (Presentation, Business, Persistence layers + Database) with red change triangles on every single tier, illustrating application-level change scope when adding a wish-list expiration date.
- **How to read:** Count the 4 red triangles across all 3 technical layers and the database: a single domain feature touches the entire application and typically requires coordinating UI, backend, and DBA teams.
- **Key insight:** Technical partitioning scatters every domain across all layers, maximizing change coordination and regression blast radius.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-4.svg

```text
+-------------------------------+
| [▲] Presentation Layer        |
| [▲] Business Layer            |  Application-level change scope
| [▲] Persistence Layer         |  (3 teams: UI + Backend + DBA)
+---------------+---------------+
                v
        [▲] ( Database )
```

### Figure 3-5 (p. 53, PDF 71) — With Service-Based Architectures, Change Is at a Domain Level
- **What it shows:** A Service-Based Architecture with two UIs, four domain services (each holding two components), and one shared Database, with red change triangles isolated to 1 UI, 1 component inside the first domain service, and the shared database.
- **How to read:** Compare against Figure 3-4: 3 of the 4 domain services remain completely untouched by the wish-list expiration change.
- **Key insight:** Domain partitioning in Service-Based Architecture drastically shrinks change and deployment scope without yet incurring distributed database complexity.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-5.svg

```text
  [[▲] User Interface ]        [ User Interface ]
       |        |                  |        |
  +-[Domain 1]+ +-[Domain 2]+ +-[Domain 3]+ +-[Domain 4]+
  | [Comp]    | | [Comp]    | | [Comp]    | | [Comp]    |
  | [[▲]Comp] | | [Comp]    | | [Comp]    | | [Comp]    |
  +-----+-----+ +-----+-----+ +-----+-----+ +-----+-----+
        \              \           /              /
         +------------> [▲] ( Shared DB ) <------+
```

### Figure 3-6 (p. 53, PDF 71) — With Microservices Architectures, Change Is at a Function Level
- **What it shows:** A Microservices Architecture with two UIs and six fine-grained services (each containing 1 component and 1 dedicated database), with red change triangles confined strictly to Service 1, its private DB, and the left UI.
- **How to read:** Notice that 5 of the 6 services AND their 5 private databases are completely isolated from the change.
- **Key insight:** Function-level modularity maximizes maintainability isolation, provided inter-service coupling stays minimal.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-6.svg

```text
  [[▲] UI 1 ]                  [ UI 2 ]
   |     |     |               |     |     |
 [S1▲] [S2]  [S3]            [S4]  [S5]  [S6]
 (D1▲) (D2)  (D3)            (D4)  (D5)  (D6)   Function-level change scope
```

### Figure 3-7 (p. 55, PDF 73) — Testing Scope Is Increased as Services Communicate with One Another
- **What it shows:** Top: three uncoupled services (A, B, C) where a red-triangle change in Service A keeps the green dashed Testing Scope tightly around Service A alone. Bottom: wiring Service A → B → C → A expands the red dashed Testing Scope across all three services.
- **How to read:** Compare the width of the dashed Testing Scope boxes top vs. bottom: inter-service communication immediately multiplies regression scope.
- **Key insight:** Breaking code into smaller services improves testability only if those services remain weakly coupled—otherwise testing scope rebounds to monolithic proportions across the network.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-7.svg

```text
TOP (Uncoupled):   +--Testing Scope--+   +---------+   +---------+
                   | Service A [▲]   |   | Serv B  |   | Serv C  |
                   +-----------------+   +---------+   +---------+

BOTTOM (Coupled):  +---------------- Expanded Testing Scope ----------------+
                   | [Service A ▲] ---> [Service B] ---> [Service C]        |
                   |      ^                                   |             |
                   |      +-----------------------------------+             |
                   +--------------------------------------------------------+
```

### Figure 3-8 (p. 56, PDF 74) — Scalability Is Different from Elasticity
- **What it shows:** Two side-by-side Users-vs-Time graphs: Scalability (left) showing a steady gradual upward line, and Elasticity (right) showing sharp, erratic, instantaneous spikes and drops.
- **How to read:** Contrast the smooth predictable slope on the left (normal business growth) with the jagged concert-ticket burst spikes on the right (requiring tiny Mean Time To Startup / MTTS).
- **Key insight:** Scalability is primarily driven by modularity (separate deployment units), whereas elasticity is primarily driven by granularity (tiny units with rapid MTTS).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-8.svg

```text
  SCALABILITY (Gradual)             ELASTICITY (Erratic Spikes)
  Users ^                           Users ^        /\   /\
        |          /                      |   /\  /  \ /  \
        |       /                         |  /  \/    V    \
        |    /                            | /               \
        +-----------> Time                +-------------------> Time
```

### Figure 3-9 (p. 58, PDF 76) — Scalability and Elasticity Improve with Modularity
- **What it shows:** Exact 5-star comparison across three styles: Monolithic Architecture (Scalability 1/5, Elasticity 1/5 — application-level), Service-Based Architecture (Scalability 3/5, Elasticity 2/5 — domain-level), and Microservices Architecture (Scalability 5/5, Elasticity 5/5 — function-level).
- **How to read:** Notice the asymmetric jump in Service-Based Architecture: Scalability rises to 3 stars while Elasticity only reaches 2 stars because coarse domain services still have slower MTTS.
- **Key insight:** Service-Based Architecture delivers strong domain-level scalability without microservices overhead, but extreme burst elasticity (5/5) demands fine-grained microservices.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-3-9.svg

```text
Monolithic Architecture:    Scalability ★☆☆☆☆ (1/5) | Elasticity ★☆☆☆☆ (1/5) [Application-level]
Service-Based Architecture: Scalability ★★★☆☆ (3/5) | Elasticity ★★☆☆☆ (2/5) [Domain-level]
Microservices Architecture: Scalability ★★★★★ (5/5) | Elasticity ★★★★★ (5/5) [Function-level]
```
