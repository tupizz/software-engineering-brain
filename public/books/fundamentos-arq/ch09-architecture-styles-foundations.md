# FSA2 Chapter 9: Architecture Styles: Foundations

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 217–250 (PDF 217–250)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch09-architecture-styles-foundations
- **Verification:** 9.5/10 (2027-01-01) · Ledger 0/0 extracted

> **Plain-language summary:** An architecture style names a recurring bundle of five structural dimensions—component topology, physical architecture, deployment, communication style, and data topology—emerging organically from evolving ecosystems rather than top-down mandates. Before picking any Part II style, architects must master four foundational axes: historical building blocks (avoiding Big Ball of Mud), top-level partitioning (technical vs. domain, shaped by Conway's Law and demonstrated on Silicon Sandwiches), the monolithic-versus-distributed divide governed by 11 Fallacies of Distributed Computing (Deutsch's 8 plus versioning, compensating updates, and observability), and Skelton & Pais's four Team Topologies.

## §9.1 · Architecture Styles vs. Patterns & Fundamental Historical Patterns (pp. 217–225)

> **Plain idea:** While a design pattern solves a localized contextual problem, an architecture style captures five holistic system traits—component topology, physical topology, deployment cadence, communication protocol, and data topology—that emerge organically from industry ecosystems. Knowing foundational patterns (Unitary, Client/Server two-tier variants, Three-tier) guards against both accidental decay into a Big Ball of Mud and baking passing architectural fads permanently into languages or platforms (like Java serialization).

Section 9.1 defines an **architecture style** through **five intertwined dimensions** (pp. 217–219): (1) **Component topology** (how components and dependencies are organized—technical layers vs. domain modules); (2) **Physical architecture** (monolithic vs. distributed); (3) **Deployment** (single deployable + relational DB vs. independently deployed automated pipelines); (4) **Communication style** (in-memory method calls vs. network REST/messaging); and (5) **Data topology** (monolithic DB vs. partitioned per-service stores). A style's name acts as a compact vocabulary bundling both its beneficial and harmful default '-ilities'. As the sidebar *Where Do Architecture Styles Come From?* (p. 219) emphasizes, no ivory-tower cabal invents styles; they emerge from evolving ecosystems (e.g., DevOps + open-source OS + DDD birthed **microservices**, whose name is a *label* reacting against bloated orchestrated services—**not a commandment to make every service tiny**).

Section 9.2 surveys **fundamental patterns** (pp. 219–225). First comes the notorious antipattern of *no architecture*: **Big Ball of Mud**, named by **Brian Foote and Joseph Yoder (1997 PLoP)**—a haphazard, duct-tape spaghetti jungle where everything couples to everything and edits cause terrifying side effects. In modern practice, a Big Ball of Mud often begins innocently as a **simple scripting application** with no true internal structure whose **event handlers are wired directly to database calls**, growing increasingly unwieldy and bloated as features accumulate (pp. 220–221). **Figure 9-1** (pp. 221–222) visualizes a real client's Java web app captured with the retired Eclipse **XRay** plugin: each perimeter dot represents a class, each connecting line represents coupling between classes, and **heavier/thicker lines indicate stronger coupling**—born not from malice, but from **lack of structural governance**.

Next come historical building blocks: **Unitary Architecture** (single machine/embedded systems), **Client/Server (Two-Tier)** across three eras—*Desktop + Database server*, *Browser + Web server* (still often viewed as two-tier because web & DB run in the ops center while UI runs in the browser), and *Single-Page JavaScript Apps (SPAs)*—and late-1990s **Three-Tier Architecture** (DB tier, Java/.NET application server tier, HTML/JS frontend) paired with CORBA/DCOM. The cautionary sidebar (p. 225) shows the long-term hazard of over-committing to a passing style: 1990s **Java** assumed 3-tier network object movement would last forever and baked **serialization** into core language interfaces—creating a backward-compatibility albatross that still frustrates Java language designers decades later. **Favoring simple designs is a future-proofing strategy.**

### Principle: Treat Architecture Style Names as Trade-Off Labels—Not Dogma—and Keep Core Abstractions Simple
- **Rule:** Evaluate every style across all five structural dimensions (component topology, physical topology, deployment, communication, data), govern structure continuously to prevent Big Ball of Mud decay, and avoid hard-coding passing topology fads into core platform contracts.
- **Rationale:** Ecosystems shift faster than core platform lifespans (as Java serialization proved), while ungoverned code inevitably collapses into Big Ball of Mud regardless of the initial style chosen.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Defines an architecture style across five dimensions (component topology, physical architecture, deployment, communication style, data topology) distinct from localized design patterns (pp. 217–219).
- Sidebar 'Where Do Architecture Styles Come From?' explains styles emerge from ecosystems and clarifies 'microservices' is a label—not a mandate to create the tiniest possible services (p. 219).
- Quotes Brian Foote & Joseph Yoder (1997 PLoP) on Big Ball of Mud, showing Neal's client Java codebase via Eclipse XRay (Figure 9-1, pp. 220–222), then reviews Unitary, Client/Server (Desktop+DB, Browser+Web, SPA), and 3-Tier (CORBA/DCOM) (pp. 222–224).
- Sidebar 'Three-Tier Architectures, Language Design, and Long-Term Implications' cites Java baking serialization into core object interfaces as a cautionary tale favoring simple, future-proof designs (p. 225).

**What we infer:**
- Running a dependency-graph visualizer (like `madge`, `depcruise --output-type dot`, or Sonargraph) once per quarter reveals whether your codebase is quietly drifting toward Figure 9-1's red chord tangle.
- The Java serialization cautionary tale applies directly today when teams bake cloud-specific RPC wrappers or bespoke service-mesh annotations directly into core domain entities.

*The 5-dimension style-card comparison below is an original created example applying Section 9.1's five dimensions to evaluate candidate styles in an ADR.*

### Worked Example (Created): Profiling Two Candidate Styles Across All 5 Structural Dimensions in an ADR
- **Scenario:** Two engineers argue over 'Layered Monolith vs. Microservices' using vague buzzwords rather than concrete structural consequences.
- **Implementation:** Score both styles explicitly across Section 9.1's five architecture-style dimensions before voting.

```text
Dimension           | Modular Monolith (Ch. 11)        | Microservices (Ch. 18)
--------------------+----------------------------------+----------------------------------
Component topology  | Domain-partitioned modules       | Domain-bounded autonomous services
Physical arch       | Single deployable (1 quantum)    | Distributed (N quanta)
Deployment          | Single CI pipeline, lockstep DB  | Independent CI/CD per service
Communication       | In-memory calls (nanoseconds)    | Network REST/gRPC/events (ms)
Data topology       | Single relational DB (logical    | Database-per-service (partitioned
                    | schema isolation per module)     | state, eventual consistency)
```

- **Outcome:** The team immediately sees that their 6-person team does not need independent per-service DBs or network latency yet—selecting a Modular Monolith with clean domain seams.

### How to Apply
1. Describe every candidate architecture style explicitly across all 5 dimensions (component topology, physical arch, deployment, communication, data).
2. Audit existing repositories quarterly with a dependency graph tool to spot Big Ball of Mud coupling before it hardens.
3. Keep domain logic decoupled from passing transport/framework idioms (heeding the Java serialization lesson).
4. Reject literalist misreadings of style names (e.g., never make services 'micro' for the sake of the label).
- **Where to use:** Architecture style selection ADRs, onboarding developers to architectural vocabulary, and technical debt assessments.
- **When NOT to use:** Avoid treating architecture styles as mutually exclusive pure checkboxes—real systems often hybridize styles intentionally once trade-offs are understood.
- **Verification:** When someone proposes an architecture style in a meeting, can they state its concrete trade-offs across all 5 dimensions—not just its buzzword name?

### Trade-Offs & Common Mistakes
- **Embedding transport/style conveniences deeply into core abstractions vs. keeping core simple** Deeply baked conveniences save boilerplate while a style is fashionable (like 1990s Java 3-tier serialization), but turn into permanent backward-compatibility drag once the ecosystem evolves.
- [Anti-pattern] Big Ball of Mud: ungoverned growth where event handlers wire straight to DB calls and every class couples to every other class.
- [Anti-pattern] Literalist microservices: slicing services into tiny 100-line deployables because of the word 'micro' rather than bounded-context cohesion.
- [Anti-pattern] Style-as-dogma: treating historical 3-tier or modern distributed styles as timeless defaults.

### Links
- [prevented-by] **measuring-and-governing-architecture-characteristics/sec-6-3-governance-and-fitness-functions**: Chapter 6's automated cycle and boundary fitness functions directly prevent the governance vacuum that creates Figure 9-1's Big Ball of Mud.
- [leads-to] **layered-architecture/sec-10-1-topology-and-physical-variants**: Chapter 10 unpacks the first concrete Part II style—Layered Architecture—across all five structural dimensions defined here.

- **Search terms:** architecture style vs pattern five dimensions component topology physical deployment communication data big ball of mud foote yoder xray unitary client server two-tier three-tier corba dcom java serialization microservices label estilo arquitetural grande bola de lama

---

## §9.2 · Top-Level Partitioning (Technical vs. Domain), Conway's Law & Silicon Sandwiches (pp. 225–235)

> **Plain idea:** One of an architect's earliest, highest-impact choices is top-level partitioning: Technical partitioning (horizontal layers like Presentation / Business / Service / Persistence, aligned with MVC and siloed functional teams) versus Domain partitioning (vertical domain modules like Modular Monolith or Microservices, aligned with DDD and cross-functional teams via the Inverse Conway Maneuver). Compare both directly on Silicon Sandwiches to weigh localized workflow changes against cross-cutting customization code.

Applying the First Law of Software Architecture to code containment yields a pivotal decision: **top-level partitioning** (**Figures 9-2 & 9-3**, pp. 225–228). **Technical partitioning** (exemplified by **Layered Architecture**, matching MVC from Freeman & Robson's *Head First Design Patterns*, 2020) organizes top-level structure by *technical capabilities*: `Presentation`, `Business rules`, `Service`, `Persistence`. **Domain partitioning** (exemplified by **Simon Brown's Modular Monolith** and **Microservices**, inspired by Eric Evans' DDD) organizes top-level structure by *independent business workflows/domains*: `CatalogCheckout`, `UpdateInventory`, `ShipToCustomer`, `Reporting`, `Analytics`, `UpdateAccounts` (each module may still use internal sub-layers).

Organizational dynamics amplify this choice (**Sidebar: Conway's Law**, p. 229). **Melvin Conway (late 1960s)** observed that *organizations which design systems are constrained to produce designs which are copies of their communication structures*. Layered architecture naturally matches siloed offices (frontend team, backend team, DBAs); conversely, the **Inverse Conway Maneuver**—coined by **Jonny Leroy of Thoughtworks**—intentionally reshapes teams into cross-functional units to foster domain-partitioned architectures. **Figure 9-4** (p. 231) captures the practical consequence: in technical partitioning, a single business workflow like `CatalogCheckout` (red shopping cart) is **smeared across all four technical layers**, whereas domain partitioning localizes it inside one top-level module—matching how real business requirements actually change. While neither is universally 'right', the industry has shifted decidedly toward **domain partitioning**.

Section 9.3.1 contrasts both directly on **Kata: Silicon Sandwiches** (pp. 231–235). The **domain-partitioned design** (**Figure 9-5**, p. 232) creates top-level workflow modules (`Purchase`, `Promotion`, `MakeOrder`, `ManageInventory`, `Recipes`, `Deliver`, `Location`) with `Common` and `Local` customization subcomponents inside each. **Pros:** mirrors the business, enables cross-functional teams, aligns with modular monolith & microservices, message flow matches problem domain, eases future distributed migration; **Con:** customization logic appears in multiple places. The **technically partitioned design** (**Figure 9-6**, p. 233) hoists `Local` and `Common` into top-level customization partitions surrounding `Purchase` and `Delivery`. **Pros:** cleanly isolates customization code, aligns with layered patterns; **Cons:** higher global coupling (editing `Common` or `Local` impacts everything), duplicated domain names (`Recipes`, `Inventory`, `Promotion`, `Location`) across both partitions, and tightly entangled data schemas that are painful to untangle for future distributed migration.

### Principle: Partition Top-Level Code Along Your Primary Axis of Change & Align Team Structure
- **Rule:** Prefer domain partitioning when most changes target business workflows and you want cross-functional teams or future service extraction; choose technical partitioning only when technical layer isolation or strict role-based team silos dominate your reality.
- **Rationale:** Organizing along the dominant axis of change localizes edits to one module and avoids cross-team handoffs dictated by Conway's Law.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Contrasts Technical partitioning (Layered architecture, MVC) and Domain partitioning (Simon Brown's Modular Monolith, DDD, Microservices) across Figures 9-2, 9-3, and 9-4 (showing CatalogCheckout spread across layers vs. localized in 1 module) (pp. 225–231).
- Sidebar 'Conway's Law' quotes Melvin Conway (late 1960s) and credits Jonny Leroy (Thoughtworks) for the Inverse Conway Maneuver, linking directly to Team Topologies (p. 229).
- Compares Domain-partitioned (Figure 9-5, p. 232) vs. Technically partitioned (Figure 9-6, p. 233) designs for Silicon Sandwiches with explicit Pros and Cons including data-coupling migration pain (pp. 231–235).

**What we infer:**
- Even inside a domain-partitioned modular monolith, each domain folder (e.g., `catalog_checkout/`) can cleanly use internal layers (`api/`, `domain/`, `repo/`)—combining vertical business cohesion at top level with technical clarity inside.
- If your organization refuses to move away from separate UI, Java-backend, and DBA teams, attempting domain-partitioned microservices without the Inverse Conway Maneuver will create severe coordination friction.

*The git-change-coupling audit below is an original created example showing how to measure whether your repo suffers from technical-layer shotgun edits.*

### Worked Example (Created): Diagnosing Technical vs. Domain Partitioning Using PR Blast Radius
- **Scenario:** Adding one 'gift-wrap option' to Checkout requires touching 4 directories (`controllers/`, `services/`, `domain/`, `repositories/`) and getting approvals from 3 separate teams.
- **Implementation:** Contrast the top-level package tree before (technical partitioning) vs. after reorganizing into domain-partitioned modules with internal sub-packages.

```text
BEFORE (Technical Partitioning — 4 top-level folders touched per feature):
  src/presentation/CheckoutController.ts
  src/business/CheckoutRules.ts
  src/service/CheckoutService.ts
  src/persistence/CheckoutRepo.ts

AFTER (Domain Partitioning — 1 top-level folder owned by 1 cross-functional team):
  src/catalog_checkout/  (controller.ts, rules.ts, service.ts, repo.ts)
  src/update_inventory/
  src/ship_to_customer/
```

- **Outcome:** Gift-wrap PRs touch only `src/catalog_checkout/`, merge in hours instead of waiting on 3 siloed team queues, and preserve a clean seam if Checkout ever extracts to its own service.

### How to Apply
1. Inspect your last 20 feature PRs: do changes cluster around business workflows (domain axis) or technical swaps (persistence/UI rewrites)?
2. Check your organization's communication structure (Conway's Law)—can you form cross-functional domain teams via the Inverse Conway Maneuver?
3. Select domain partitioning as the modern default for evolving business systems (modular monolith or distributed), nesting thin technical layers inside each domain module.
4. Document the accepted trade-off explicitly (e.g., cross-cutting customization code appearing inside multiple domain modules, as in Silicon Sandwiches Figure 9-5).
- **Where to use:** Choosing top-level folder architecture at project start, deciding between Layered vs. Modular Monolith, and planning organizational team realignments.
- **When NOT to use:** Avoid forcing domain partitioning onto a tiny CRUD app with a single technical-layered framework team if team structure and simplicity clearly favor standard MVC layers.
- **Verification:** When a new business requirement arrives for one workflow (like CatalogCheckout), does 90%+ of the diff land inside a single top-level directory owned by one team?

### Trade-Offs & Common Mistakes
- **Domain partitioning vs. Technical partitioning (Silicon Sandwiches comparison)** Domain partitioning mirrors the business, eases cross-functional ownership, and simplifies future distributed migration, but scatters cross-cutting customization code (`Common`/`Local`) across domains; technical partitioning isolates customization code cleanly, but creates high global coupling, duplicated domain concepts, and entangled data schemas.
- [Anti-pattern] Ignoring Conway's Law by designing domain-partitioned services while keeping siloed frontend, backend, and DBA teams.
- [Anti-pattern] Claiming one partitioning style is 'always better' instead of analyzing the specific axis of change and data-coupling trade-offs.
- [Anti-pattern] Entangling technical customization tiers directly in shared database tables, blocking future migration to distributed styles.

### Links
- [exemplifies] **layered-architecture/sec-10-1-topology-and-physical-variants**: Chapter 10 examines Layered Architecture—the quintessential technically partitioned monolithic style introduced in Figures 9-2 and 9-3.
- [continues] **identifying-architecture-characteristics/sec-5-2-architecture-katas-silicon-sandwiches**: Section 9.3.1 revisits Chapter 5's Silicon Sandwiches kata to contrast domain vs. technical top-level partitioning of its common and local customizations.

- **Search terms:** top-level partitioning technical partitioning domain partitioning modular monolith simon brown conway law melvin conway inverse conway maneuver jonny leroy silicon sandwiches catalogcheckout particionamento técnico particionamento de domínio lei de conway

---

## §9.3 · Monolithic vs. Distributed Architectures & All 11 Fallacies of Distributed Computing (pp. 236–248)

> **Plain idea:** Architecture styles divide cleanly into Monolithic (single deployable unit: Layered, Modular Monolith, Pipeline, Microkernel) and Distributed (multiple remote-linked units: Service-Based, Event-Driven, Space-Based, SOA, Microservices). Distributed systems unlock performance, scalability, and availability, but pay the steep price of all 8 classic Fallacies of Distributed Computing (Deutsch, 1994)—unreliable networks, non-zero tail latency, finite bandwidth / stamp coupling, insecure networks, shifting topology, many admins, real monetary transport costs, heterogeneous hardware—plus 3 modern fallacies added by Richards & Ford: versioning is hard, compensating updates can fail, and observability is mandatory.

Section 9.4 classifies Part II styles into **Monolithic** (single deployable unit: *Layered Ch. 10, Modular Monolith Ch. 11, Pipeline Ch. 12, Microkernel Ch. 13*) vs. **Distributed** (multiple deployables connected via remote protocols: *Service-Based Ch. 14, Event-Driven Ch. 15, Space-Based Ch. 16, SOA Ch. 17, Microservices Ch. 18*) (pp. 236–237). Every distributed architecture confronts the **8 Fallacies of Distributed Computing** coined by **L. Peter Deutsch and colleagues at Sun Microsystems in 1994** (**Figures 9-7 through 9-14**, pp. 237–247):

**#1 The network is reliable** (`fig-9-7`): healthy Service B may be unreachable or lose its response, forcing timeouts and circuit breakers. **#2 Latency is zero** (`fig-9-8`): `T_remote` (ms) is always vastly slower than `T_local` (ns/µs); chaining 10 calls at 100 ms adds **1,000 ms**, and **95th–99th percentile long-tail latency** (e.g., 60 ms mean vs. **400 ms p95**) kills distributed responsiveness. **#3 Bandwidth is infinite** (`fig-9-9`): **stamp coupling**—Service B returning 45 attributes (**500 KB**) when Service A needs only a customer name (**200 bytes**) at **2,000 req/s** burns **1 GBps** instead of **400 Kbps**! Five remedies: *private REST endpoints, field selectors, GraphQL, value-driven/consumer-driven contracts, and internal messaging endpoints*. **#4 The network is secure** (`fig-9-10`): VPNs/firewalls do not eliminate threats—every distributed endpoint widens the attack surface and adds inter-service auth overhead.

**#5 The topology never changes** (`fig-9-11`): a 'minor' 2 AM router/firewall upgrade silently invalidates latency assumptions and trips Monday-morning circuit breakers. **#6 There is only one administrator** (`fig-9-12`): enterprises have dozens of network admins, inflating distributed coordination compared to a single-unit monolith. **#7 Transport cost is zero** (`fig-9-13`): often confused with #2—this is **real monetary cost** (extra servers, gateways, firewalls, subnets, proxies). **#8 The network is homogeneous** (`fig-9-14`): mixed hardware (e.g., Cisco + Juniper) causes edge-case packet drops looping back into Fallacies #1, #2, and #3.

Richards and Ford extend Deutsch's classic list with **three additional modern fallacies** (pp. 247–248): **#9 Versioning is easy** (service-level vs. system-wide versions, how deep versioning propagates, supporting dozens of live versions, deprecation strategy); **#10 Compensating updates always work** (orchestrator rollback transactions can *themselves* fail—requiring recovery plans for failed compensations); and **#11 Observability is optional (for distributed architectures)** (comprehensive distributed tracing, monitors, and interaction logs are mandatory, not nice-to-have).

### Principle: Price All 11 Distributed Fallacies Explicitly Before Leaving a Monolith
- **Rule:** Before distributing any boundary across a network, budget for timeouts/circuit breakers (#1), p95/p99 call-chain latency (#2), minimal non-stamp-coupled contracts (#3), zero-trust endpoint auth (#4), network-change resilience (#5/#6/#8), monetary infra cost (#7), contract versioning (#9), failed-compensation recovery (#10), and mandatory observability (#11).
- **Rationale:** Every fallacy ignored at design time becomes an expensive production incident—so distribution is justified only when concrete characteristic gains outweigh all 11 taxes.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Classifies Part II styles into Monolithic (Layered, Pipeline, Microkernel; plus Modular Monolith) and Distributed (Service-Based, Event-Driven, Space-Based, SOA, Microservices) (pp. 236–237).
- Walks through all 8 Fallacies of Distributed Computing by L. Peter Deutsch & Sun Microsystems (1994) with Figures 9-7 to 9-14, including the exact p95 latency example (60 ms mean vs. 400 ms p95; 10×100 ms = 1,000 ms), Stamp Coupling math (45 attrs / 500 KB × 2,000 req/s = 1 GBps vs. 200 B = 400 Kbps) plus 5 fixes, real monetary transport cost (#7), and Juniper/Cisco heterogeneity (#8) (pp. 237–247).
- Adds 3 extra fallacies from the authors' experience: #9 Versioning is easy, #10 Compensating updates always work, and #11 Observability is optional for distributed architectures (pp. 247–248).

**What we infer:**
- Use the 11 Fallacies as a literal pre-flight checklist in any RFC proposing a new microservice: if the RFC cannot name its p95 call-chain budget, stamp-coupling payload cap, compensation-failure playbook, and distributed tracing plan, it is not ready to leave the monolith.
- Note that Fallacy #7 (monetary transport cost) is especially acute in public cloud environments where cross-AZ and cross-region data-transfer egress fees multiply alongside NAT gateways and load balancers.

*The stamp-coupling & tail-latency budget audit below is an original created example applying Fallacies #1–#3 and #9–#11 to a real API split decision.*

### Worked Example (Created): Running an 11-Fallacy Pre-Flight Audit on a Proposed Order-to-Profile Service Split
- **Scenario:** An e-commerce team proposes extracting `ProfileService` from the monolith and having `WishlistService` call `GET /customers/{id}` (returning 420 KB JSON) on every page view (1,500 req/s).
- **Implementation:** Run the Fallacy #2, #3, #4, #7, #11 math before approving the split.

```text
Fallacy #3 (Stamp Coupling): 420 KB * 1,500 req/s = 630 MB/s (~5 Gbps internal egress!)
  -> Fix: Add private internal projection `GET /internal/customers/{id}?fields=displayName`
          (180 bytes * 1,500 req/s = 270 KB/s — 2,300x bandwidth reduction)
Fallacy #2 (Tail Latency): 60 ms mean, 380 ms p95; cap call-chain depth <= 2 hops
Fallacy #1 & #4: mTLS + JWT validation on internal hop, 250 ms timeout + circuit breaker fallback
Fallacy #11: OpenTelemetry traceparent header mandatory on every hop.
```

- **Outcome:** Catching stamp coupling before launch saves ~2,300× internal bandwidth and prevents a p95 latency regression and surprise cross-AZ cloud egress bill.

### How to Apply
1. Measure real production round-trip mean AND p95/p99 latency between services before designing call chains (Fallacy #2).
2. Audit every inter-service payload for Stamp Coupling—transmit only required fields via field selectors, GraphQL, private endpoints, or consumer-driven contracts (Fallacy #3).
3. Require timeouts, circuit breakers, idempotency, and mTLS/auth on every remote endpoint (Fallacies #1, #4).
4. Estimate true monetary infrastructure cost (hosts, gateways, proxies, cloud egress) before splitting a monolith (Fallacy #7).
5. Define API contract versioning lifecycle, failed-compensation recovery runbooks, and OpenTelemetry tracing before production launch (Fallacies #9–#11).
- **Where to use:** Every monolith-to-distributed migration proposal, microservices design review, and distributed incident postmortem.
- **When NOT to use:** Do not treat the 11 Fallacies as a blanket ban on distributed systems—when multiple conflicting quanta truly require independent scale or deployability, pay the 11 taxes deliberately with eyes open.
- **Verification:** Does your distributed design doc explicitly answer all 11 Fallacies with measured p95 latency, minimal payload bytes, monetary infra estimate, version retirement plan, compensation-failure handling, and tracing?

### Trade-Offs & Common Mistakes
- **Monolithic deployment (in-memory calls) vs. Distributed deployment (remote network calls)** Monoliths enjoy nanosecond calls, negligible internal bandwidth, simpler security, lower infra cost, and ACID transactions, but share one deployment/scaling ceiling; distributed architectures unlock superior scalability, availability, and fault isolation at the permanent tax of all 11 Fallacies.
- [Anti-pattern] Stamp Coupling: returning full 500 KB customer objects over high-QPS inter-service calls when only 200 bytes are needed.
- [Anti-pattern] Confusing Fallacy #7 (monetary transport cost) with Fallacy #2 (latency) and failing to budget for gateways, proxies, and egress.
- [Anti-pattern] Designing distributed sagas assuming compensating rollbacks always succeed (Fallacy #10) or shipping distributed services without observability (Fallacy #11).

### Links
- [complements] **scope-of-architecture-characteristics/sec-7-2-synchronous-communication-and-scope-decision-tree**: Chapter 7's Step 1 decision tree asks whether you truly need distributed quanta; Section 9.3 enumerates the 11 distributed taxes you accept whenever you branch right.
- [extends] **arch-hard-parts/ch12**: Software Architecture: The Hard Parts dives deep into Fallacies #3, #9, and #10—stamp coupling, contract evolution, and distributed saga failure recovery.

- **Search terms:** fallacies of distributed computing peter deutsch sun microsystems 1994 unreliable network latency zero p95 p99 long tail bandwidth infinite stamp coupling 500kb 1 gbps network secure topology changes one administrator transport cost money homogeneous cisco juniper versioning compensating updates observability optional falácias da computação distribuída acoplamento de carimbo

---

## §9.4 · Team Topologies (Skelton & Pais) & Style 'Sweet Spots' (pp. 248–250)

> **Plain idea:** Modern 2nd-Edition architecture explicitly pairs every style with Matthew Skelton and Manuel Pais's four Team Topologies—Stream-Aligned teams (delivering domain value fast), Enabling teams (filling skill gaps on important-but-not-urgent research), Complicated-Subsystem teams (isolating specialist domains to cut cognitive load), and Platform teams (providing self-service internal building blocks)—so architects match both organizational structure and each style's unique '-ility' sweet spot.

Section 9.5 (a major **2nd Edition addition**, pp. 248–250) establishes the shared **Team Topologies** vocabulary—from **Matthew Skelton and Manuel Pais's *Team Topologies* (IT Revolution Press, 2019)**—that every subsequent Part II style chapter evaluates explicitly:

**1. Stream-Aligned Teams:** Focused strictly on a single continuous business flow, product, service, or capability to deliver discrete value as fast as possible—every other team type exists to remove friction from stream-aligned teams. **2. Enabling Teams:** Fill capability gaps by researching, teaching, and tackling important-but-not-urgent specialist topics proactively and collaboratively to uplift stream-aligned teams. **3. Complicated-Subsystem Teams:** Own deeply specialized technical or mathematical subsystems (e.g., video codecs, ML pricing engines, regulatory cryptography) specifically to **reduce cognitive load** on surrounding stream-aligned teams. **4. Platform Teams:** Provide internal services and building blocks—quoting **Evan Bottcher's definition** (p. 250): *a foundation of self-service APIs, tools, services, knowledge, and support arranged as a compelling internal product*, enabling autonomous delivery teams to move faster with less coordination while embedding necessary quality and security governance.

Section 9.6 (*On to Specific Styles*, p. 250) bridges directly into Chapters 10–18: architects must master a broad portfolio of styles because **every architecture style has a distinct 'sweet spot'** of architecture characteristics it supports best. Only by understanding each style's underlying philosophy and team-topology fit can an architect select the most effective—or **least worst**—trade-off set.

### Principle: Co-Design Architecture Style and Team Topology to Minimize Cognitive Load
- **Rule:** Match every architecture style to the four Team Topologies—structuring stream-aligned teams around business flows, isolating specialist complexity in complicated-subsystem teams, and offering self-service platform governance rather than blocking ticket queues.
- **Rationale:** An architecture style that fights the team topology slows delivery regardless of how elegant the component diagram looks on paper.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Introduces Matthew Skelton & Manuel Pais's Team Topologies (IT Revolution Press, 2019) defining all four team types: Stream-Aligned, Enabling, Complicated-Subsystem, and Platform Teams (pp. 248–250).
- Quotes Evan Bottcher's definition of a platform as 'a foundation of self-service APIs, tools, services, knowledge, and support arranged as a compelling internal product' enabling faster autonomous delivery with embedded governance (p. 250).
- Concludes that every architecture style has a distinct 'sweet spot' of characteristics, framing Chapters 10–18 around objective 'least worst' trade-off analysis (p. 250).

**What we infer:**
- A Platform Team that embeds Chapter 6's fitness functions (ArchUnit templates, OpenTelemetry instrumentation, CI security checks) directly into its golden-path self-service templates delivers governance without creating bureaucratic bottlenecks.
- Layered Architectures (Chapter 10) naturally suffer friction with Stream-Aligned teams because a single stream change must traverse multiple technical layers, whereas Modular Monoliths and Microservices map cleanly to Stream-Aligned ownership.

*The fintech organization team-topology mapping below is an original created example illustrating all four Skelton & Pais team types working together.*

### Worked Example (Created): Aligning 4 Team Topologies Around a Payments Platform Architecture
- **Scenario:** A growing fintech with 45 engineers suffers slow launches because every feature team must maintain Kubernetes YAML, PCI HSM encryption code, and database migrations themselves.
- **Implementation:** Organize teams explicitly into Skelton & Pais's four topologies to slash cognitive load on delivery squads.

```text
- Stream-Aligned Teams (3 squads): Checkout, Merchant Payouts, Subscriptions
    (own domain flows end-to-end; measure lead time & business KPIs)
- Complicated-Subsystem Team (1 squad): PCI HSM Vault & Real-Time Fraud ML Engine
    (shields stream teams from deep cryptographic & ML specialist complexity)
- Platform Team (1 squad): Internal Developer Platform (self-service CI/CD,
    Kubernetes golden paths, OpenTelemetry, automated ArchUnit/security fitness checks)
- Enabling Team (3 principal engineers): Temporarily pairs with Checkout to adopt
    contract testing & event-driven patterns, then moves on once capability sticks.
```

- **Outcome:** Stream-aligned squads double deployment frequency while PCI compliance and observability become zero-ticket self-service capabilities.

### How to Apply
1. Map your current teams onto Skelton & Pais's four types and spot overloaded stream teams carrying heavy specialist or infra cognitive load.
2. Carve out a Complicated-Subsystem team only for genuinely rare specialist domains (not ordinary CRUD modules).
3. Treat your Platform team's APIs and tooling as a self-service internal product (Evan Bottcher's rule) rather than a manual ticket gatekeeper.
4. Deploy Enabling teams on time-boxed upskilling missions for important-but-not-urgent architectural practices.
5. Verify that your chosen Part II architecture style reinforces—rather than fights—your team topology.
- **Where to use:** Scaling engineering organizations past 2–3 teams, adopting new architecture styles, and diagnosing cross-team coordination bottlenecks.
- **When NOT to use:** Avoid prematurely creating all four team types inside a 5-person startup—wait until real cognitive-load and coordination friction justify specialized teams.
- **Verification:** Do your Enabling, Complicated-Subsystem, and Platform teams measurably reduce friction and cognitive load for Stream-Aligned delivery teams?

### Trade-Offs & Common Mistakes
- **Investing headcount in Platform & Enabling teams vs. putting 100% of engineers on Stream-Aligned feature teams** Putting everyone on feature squads maximizes short-term output in tiny startups, but as systems scale, duplicated infra toil and cognitive overload grind delivery to a halt—making self-service Platform and temporary Enabling teams force multipliers.
- [Anti-pattern] Turning a 'Platform Team' into a manual ticket-blocking ops gatekeeper instead of a self-service internal product.
- [Anti-pattern] Creating permanent 'Enabling Teams' that build features themselves instead of teaching Stream-Aligned teams to become self-sufficient.
- [Anti-pattern] Evaluating Part II architecture styles purely on technical diagrams while ignoring Team Topologies fit.

### Links
- [applied-in] **layered-architecture/sec-10-4-governance-teams-ratings**: Chapter 10 immediately applies these exact four Team Topologies to evaluate how Layered Architecture aligns with (or creates friction for) each team type.
- [reinforces] **architectural-thinking/sec-2-3-tradeoffs-and-two-laws**: Section 9.6's focus on each style's 'sweet spot' and 'least worst' fit directly reinforces Chapter 2's trade-off mindset across all Part II styles.

- **Search terms:** team topologies matthew skelton manuel pais stream-aligned enabling complicated-subsystem platform team evan bottcher self-service internal product cognitive load sweet spot topologias de equipe carga cognitiva

---

## All 14 Inspected Figures (Original Redraws)

### Figure 9-1 (p. 222, PDF 222) — Big Ball of Mud: Real Codebase Coupling Visualization (XRay)
- **What it shows:** A circular chord graph where every dot on the perimeter is a class and dense red chords crossing the circle represent inter-class coupling—captured from a real Java web application using the retired Eclipse XRay plugin.
- **How to read:** Observe the undifferentiated red tangle across the entire circle: zero clear clusters exist, meaning touching any single class ripples unpredictably across dozens of others.
- **Key insight:** Big Ball of Mud arises inadvertently from lack of ongoing structural governance—eventually trapping developers in endless side-effect bug chasing.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-1.svg

```text
        . - ~ * ~ - .
     *  \/ \| |/ \/  *   Perimeter dots = classes
    * ===X===X===X=== *  Red chords = dense coupling
     *  /\ /| |\ /\  *   Result: terrifying edits
        ' - ~ * ~ - '
```

### Figure 9-2 (p. 226, PDF 226) — Two Top-Level Partitioning Styles: Layered Architecture vs. Modular Monolith
- **What it shows:** Side-by-side monoliths connected to a Database: left shows Layered architecture stacked horizontally into four Layer bars; right shows Simon Brown's Modular monolith organized into six domain module boxes containing code.
- **How to read:** Compare the top-level structural geometry: both deploy as a single monolith with one database, yet organize source code along completely orthogonal axes.
- **Key insight:** Monolithic deployment does not force technical layers—a modular monolith delivers domain partitioning without distributed network penalties.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-2.svg

```text
  Layered architecture         Modular monolith
  +------------------+         +---------+---------+
  |     Layer        |         | [c][c]  | [c][c]  |
  |     Layer        |         | [c][c]  | [c][c]  |
  |     Layer        |         | [c][c]  | [c][c]  |
  +------------------+         +---------+---------+
          |                             |
         (DB)                          (DB)
```

### Figure 9-3 (p. 227, PDF 227) — Technical Partitioning vs. Domain Partitioning Concrete Modules
- **What it shows:** Concrete examples of Figure 9-2: Technical partitioning stacks Presentation, Business rules, Service, and Persistence; Domain partitioning groups CatalogCheckout, UpdateInventory, ShipToCustomer, Reporting, Analytics, and UpdateAccounts.
- **How to read:** Notice how quickly a developer finds 'all persistence code' on the left versus 'all CatalogCheckout business logic' on the right.
- **Key insight:** Technical partitioning makes finding code by technical role easy, whereas domain partitioning mirrors business capabilities and DDD bounded contexts.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-3.svg

```text
  Technical partitioning       Domain partitioning
  [ Presentation   ]           [CatalogCheckout][UpdateInventory]
  [ Business rules ]           [ShipToCustomer ][Reporting      ]
  [ Service        ]           [Analytics      ][UpdateAccounts ]
  [ Persistence    ] -> (DB)                     -> (DB)
```

### Figure 9-4 (p. 231, PDF 231) — Where Domains/Workflows Appear in Technical vs. Domain Partitioning
- **What it shows:** The CatalogCheckout workflow (shopping-cart badge) appearing in EVERY single layer (Presentation, Business rules, Service, Persistence + DB) under technical partitioning, versus localized strictly inside the single CatalogCheckout module (+ DB) under domain partitioning.
- **How to read:** Count the red workflow badges on left (5 locations) vs. right (1 code module + DB): that count equals the blast radius of a typical business change.
- **Key insight:** Because most real software changes arrive as domain/workflow changes rather than technical-layer swaps, domain partitioning localizes change far better.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-4.svg

```text
  Technical: [CART] Pres / [CART] Biz / [CART] Svc / [CART] Pers -> [CART](DB)
  Domain:    [CART CatalogCheckout] (only 1 module touched!)     -> [CART](DB)
```

### Figure 9-5 (p. 232, PDF 232) — Domain-Partitioned Design for Silicon Sandwiches
- **What it shows:** Seven top-level domain workflow components—Purchase (Order, Payment), Promotion (Common, Local), MakeOrder (Products), Deliver (Address), ManageInventory (Common, Local), Recipes (Common, Local), and Location (Common, Local)—with Common/Local customization nested inside each domain.
- **How to read:** Follow workflow arrows from Purchase → Promotion / MakeOrder / Deliver down to Recipes, ManageInventory, and Location, noticing customization lives inside each domain box.
- **Key insight:** Domain partitioning keeps business flows cohesive and migration-ready, trading off having Common/Local customization code in multiple places.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-5.svg

```text
                 [Purchase(Order|Pay)] --> [Promotion(Common|Local)]
                     /           \
            [MakeOrder]       [Deliver]
           /     |                |
  [ManageInv] [Recipes]      [Location]
  (Com|Loc)   (Com|Loc)      (Com|Loc)
```

### Figure 9-6 (p. 233, PDF 233) — Technically Partitioned Design for Silicon Sandwiches
- **What it shows:** Two top-level customization partitions—Local (top) and Common (bottom)—each duplicating four domain concepts (Recipes, Inventory, Promotion, Location), called upward and downward from central Purchase and Delivery workflow blocks.
- **How to read:** Notice how Recipes, Inventory, Promotion, and Location must be duplicated across both Local and Common tiers—increasing global coupling.
- **Key insight:** Technical partitioning isolates customization cleanly, but duplicates domain concepts and tightly entangles shared data schemas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-6.svg

```text
  [ Local:  Recipes | Inventory | Promotion | Location ]
                 ^        ^           ^          ^
            [ Purchase(Order|Pay) ] -> [ Delivery(Addr) ]
                 v        v           v          v
  [ Common: Recipes | Inventory | Promotion | Location ]
```

### Figure 9-7 (p. 237, PDF 237) — Fallacy #1: The Network Is NOT Reliable
- **What it shows:** Service A calling Service B via {REST} with red failure X marks on both the outbound request path and the inbound response path.
- **How to read:** Notice the two separate failure points: a dropped request leaves Service B untouched, while a dropped response leaves Service A uncertain whether Service B processed the mutation.
- **Key insight:** Network unreliability makes timeouts, circuit breakers, and idempotency mandatory in every distributed architecture.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-7.svg

```text
  [ Service A ] ---{REST}---X---> [ Service B ]
  [ Service A ] <---X---{REST}--- [ Service B ]
```

### Figure 9-8 (p. 239, PDF 239) — Fallacy #2: Latency Is NOT Zero (T_remote > T_local)
- **What it shows:** Direct comparison between a local in-memory method call between Component A and Component B (T_local, ns/µs) and a remote {REST} call between Service A and Service B (T_remote, ms), emphasizing T_remote >> T_local.
- **How to read:** Compare the orders-of-magnitude gap between rows—then multiply T_remote by call-chain length and evaluate at p95/p99 rather than average.
- **Key insight:** Long-tail latency (p95–p99, e.g., 400 ms vs. 60 ms mean) multiplied across chained service hops determines whether a distributed design is viable.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-8.svg

```text
  [Component A] <=== T_local (ns/us) ===> [Component B]
  [ Service A ] <== {REST} T_remote (ms) ==> [ Service B ]  (T_remote >> T_local)
```

### Figure 9-9 (p. 240, PDF 240) — Fallacy #3: Bandwidth Is NOT Infinite (Stamp Coupling)
- **What it shows:** Service A (Wishlist) making 2,000 req/s {REST} calls to Service B (Profile) for a 200-byte name, while Service B returns a bloated 500 KB / 45-attribute response consuming 1 GBps of bandwidth.
- **How to read:** Contrast the thick red 500 KB return arrow (1 GBps) against the tiny 200 bytes actually needed (400 Kbps)—a 2,500× waste.
- **Key insight:** Stamp coupling saturates networks and degrades latency (#2) and reliability (#1); transmit only needed fields via private endpoints, field selectors, GraphQL, or consumer-driven contracts.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-9.svg

```text
  [Service A] ---{REST} (2,000 req/s)---> [Service B]
  [Service A] <=={REST} 500 KB = 1 GBps== [Service B]  (Only 200 B / 400 Kbps needed!)
```

### Figure 9-10 (p. 242, PDF 242) — Fallacy #4: The Network Is NOT Secure
- **What it shows:** Both a Good client and a Bad client attempting {REST} requests toward a distributed Service, with a red '?' at the service boundary highlighting that every endpoint must verify callers.
- **How to read:** Notice the attack surface multiplies by every distributed endpoint—even internal service-to-service hops behind VPNs and firewalls.
- **Key insight:** Securing every inter-service boundary dramatically raises security complexity and adds latency overhead in highly distributed synchronous architectures.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-10.svg

```text
  [Good client] ----+
                    +--> {REST} --?--> [ Service ]
  [Bad client ] --X-+
```

### Figure 9-11 (p. 243, PDF 243) — Fallacy #5: Network Topology Is Always Changing
- **What it shows:** Service A and Service B exchanging {REST} calls punctuated by multiple red topology-change delta triangles (routers, switches, firewalls) along both network directions.
- **How to read:** Each red triangle represents an unannounced infrastructure change (e.g., a 2 AM weekend upgrade) that alters hop latency without any application deployment.
- **Key insight:** Hard-coded latency assumptions fail unpredictably when network topology shifts—requiring constant ops coordination and resilient timeout tuning.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-11.svg

```text
  [ Service A ] --Δ--{REST}--Δ--Δ--> [ Service B ]  (Δ = Topology changes)
  [ Service A ] <--Δ--{REST}--Δ----- [ Service B ]
```

### Figure 9-12 (p. 244, PDF 244) — Fallacy #6: There Are Many Network Administrators, Not Just One
- **What it shows:** A crossed-out single administrator at the center surrounded by a crowd of 18 diverse network administrators representing typical enterprise network ownership.
- **How to read:** Contrast the crossed-out assumption (1 person to call) against the surrounding ring (dozens of teams owning subnets, firewalls, cloud VPCs, and DNS).
- **Key insight:** Distributed systems impose heavy cross-organization coordination overhead that single-deployable monoliths completely avoid.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-12.svg

```text
    (o) (o) (o) (o) (o)
  (o)   [ X 1 Admin ]   (o)   Dozens of network admins
    (o) (o) (o) (o) (o)       across enterprise infra
```

### Figure 9-13 (p. 245, PDF 245) — Fallacy #7: Transport Cost Is NOT Zero (Remote Access Costs Real Money)
- **What it shows:** Service A and Service B communicating over {REST} crossed by two large green dollar signs ($), emphasizing actual monetary infrastructure expenditure rather than latency.
- **How to read:** Read every remote boundary crossing as a recurring line item on the infrastructure bill: extra hosts, gateways, firewalls, subnets, load balancers, and proxies.
- **Key insight:** Distributed architectures cost significantly more money than monoliths—audit capacity, bandwidth, latency, and security-zone budgets before splitting.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-13.svg

```text
  [ Service A ] ---$---{REST}---$---> [ Service B ]
  [ Service A ] <---$--{REST}---$---- [ Service B ]  (Real $$$ cost!)
```

### Figure 9-14 (p. 246, PDF 246) — Fallacy #8: The Network Is NOT Homogeneous
- **What it shows:** Traffic between Service A and Service B traversing four distinct network hardware devices from different vendors (Switch A / Vendor 1 → Router B / Vendor 2 → Firewall / Vendor 3 → Gateway / Vendor 4).
- **How to read:** Trace the multi-hop path across mixed hardware: subtle vendor interoperability quirks (e.g., Cisco + Juniper) drop packets under unusual loads.
- **Key insight:** Hardware heterogeneity ties directly back into unreliability (#1), latency (#2), and bandwidth (#3), closing the loop across all distributed fallacies.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-14.svg

```text
  [Service A] -> [Switch V1] -> [Router V2]
                                     |
  [Service B] <- [Gateway V4] <- [Firewall V3]
```
