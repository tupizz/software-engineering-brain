# FSA2 Chapter 19: Choosing the Appropriate Architecture Style

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 597–616 (PDF 597–616)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch19-choosing-the-appropriate-architecture-style
- **Verification:** 10/10 (2027-01-01) · Ledger 12/12 extracted

> **Plain-language summary:** There is no universal 'best' architecture style—it depends on context, trade-offs, and shifting industry forces. Richards and Ford synthesize Part II into an actionable selection method combining seven fashion drivers, six core decision criteria (domain, architecture characteristics, data architecture, cloud deployment, organizational factors, process/team maturity), domain/architecture isomorphism ('equal shape'), and three structural choices (monolith vs. distributed via quanta, data ownership, and 'sync by default, async when needed')—demonstrated end-to-end on Silicon Sandwiches (Modular Monolith vs. Microkernel + BFF) and Going, Going, Gone (8 microservices across 5 distinct quanta).

## §19.1 · Shifting Architectural Fashion, Decision Criteria & Domain/Architecture Isomorphism (pp. 597–605)

> **Plain idea:** Architecture fashion shifts constantly across seven forces (past pain points, chaotic ecosystem shifts like Kubernetes, new capabilities like Docker containers, acceleration like generative AI, domain changes, tech trends, and external costs/licensing). Choosing the right style requires weighing six criteria plus Domain/Architecture Isomorphism (matching problem shape to architecture shape), then answering three decisive questions: Monolith vs. Distributed (quantum count), Where data lives, and Sync vs. Async ('use synchronous by default, asynchronous when needed').

The opening answer to 'which architecture style should I use?' is **'It depends!'** (p. 597). Section 19.1 identifies **seven forces driving shifting architectural fashion** (pp. 597–599): (1) **Observations from the past**—new styles fix pain points from prior ones (e.g., rethinking code reuse after SOA); (2) **Ecosystem changes**—unpredictable constant churn (e.g., Kubernetes went from unknown to daily staple and may itself be replaced); (3) **New capabilities**—paradigm shifts like **Docker containers** reshaping tooling and engineering practices; (4) **Acceleration**—ever-faster feedback loops exemplified by the rise of **generative AI**; (5) **Domain changes**—business evolution and mergers; (6) **Technology shifts**—bottom-line innovations; and (7) **External factors**—non-technical pressures such as **prohibitive licensing cost hikes** forcing tool migrations.

Section 19.2 defines **six core decision criteria** architects must understand before selecting a style (pp. 599–602): (1) **The Domain** (collaborating with business analysts on aspects impacting operational '-ilities'); (2) **Architecture Characteristics impacting structural decisions** (general-purpose styles can implement almost any domain—the real differentiator is how each style supports '-ilities', which is why Part II star charts compare characteristics rather than domains); (3) **Data Architecture** (collaborating with data architects, especially with legacy data ecosystems); (4) **Cloud Deployments** (cloud trade-offs like data volume/egress costs; cloud commoditizes yesterday's 'magic' like bare-metal elasticity into simple config parameters); (5) **Organizational Factors** (cloud vendor cost ceilings, planned M&A favoring open integration styles); and (6) **Knowledge of Processes, Teams, and Operational Concerns** (e.g., an organization lacking Agile engineering maturity will struggle badly with Microservices).

**Domain/Architecture Isomorphism** (**Figures 19-1 & 19-2**, pp. 602–604): Derived from Greek *isos* ('equal') and *morph* ('shape/form'), an isomorphism is a structure-preserving map—meaning the generic structural 'shape' of an architecture (**Figure 19-1**: horizontal Layered bars vs. 6-cell Modular Monolith grid; **Figure 19-2**: enclosed Monolithic container vs. networked Distributed ring). Strong isomorphism matches problem shape to style shape: **Microkernel** fits heavy customization via plug-ins; **Space-Based** fits **genome analysis** requiring huge numbers of discrete parallel processors. Conversely, mismatched shapes fail: high scalability clashes with tightly coupled monoliths, and a **multi-page insurance form** where every page depends on previous pages has high semantic coupling—poorly suited to decoupled Microservices and far better matched to an intentionally coupled **Service-Based Architecture**.

Synthesizing all criteria boils down to **three concrete architectural decisions** (pp. 604–605): (1) **Monolith vs. Distributed?** Use Chapter 7's architecture quantum (1 uniform characteristic set -> Monolith; multiple conflicting sets -> Distributed); (2) **Where should data live?** One/few relational DBs in monoliths vs. partitioning data ownership and workflow flow in distributed styles (iterating structure + behavior); (3) **Synchronous vs. Asynchronous communication?** Sync is simpler to design, implement, and debug, while async yields scale/performance at the cost of data sync, deadlocks, race conditions, and debugging pain. **Tip (p. 605): *Use synchronous communication by default, asynchronous when needed.*** The deliverables of this process are: the chosen **architecture topology** (including any hybrids), **Architecture Decision Records (ADRs)** for high-effort trade-offs, and **architectural fitness functions** protecting key principles and operational characteristics.

### Principle: Match Architecture Shape to Problem Shape—Default to Monolith & Sync Until Quanta Prove Otherwise
- **Rule:** Evaluate all six context criteria and domain/architecture isomorphism rather than chasing industry fashion, then apply the three-question funnel (quanta -> data placement -> sync by default, async when needed) outputting topology + ADRs + fitness functions.
- **Rationale:** Architectural failures rarely come from bad code inside a style—they come from picking a style whose structural shape fights the domain's semantic coupling, team maturity, or operational '-ilities'.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Lists all 7 forces driving shifting architectural fashion: observations from the past, ecosystem changes (Kubernetes), new capabilities (Docker containers), acceleration (generative AI), domain changes, technology shifts, and external factors (prohibitive licensing costs) (pp. 597–599).
- Defines 6 decision criteria: domain, architecture characteristics, data architecture, cloud deployments (commoditizing bare-metal elasticity), organizational factors (cloud cost, M&A), and process/team/ops maturity (Agile maturity needed for microservices) (pp. 599–602).
- Defines Domain/Architecture Isomorphism (Greek isos + morph; Figures 19-1 & 19-2, pp. 602–604), citing Microkernel for customization, Space-Based for genome analysis, and Service-Based (NOT Microservices) for semantically coupled multi-page insurance forms.
- Frames the 3 final decisions (Monolith vs. Distributed, Data residence, Sync vs. Async) with the Tip 'Use synchronous communication by default, asynchronous when needed' (p. 605) and names the 3 outputs: topology (with hybrids), ADRs, and fitness functions.

**What we infer:**
- The multi-page insurance form counterexample (p. 604) is a crisp interview/review heuristic: high semantic coupling across sequential domain steps actively resists fine-grained distribution—forcing Service-Based or Modular Monolith over Microservices.
- Checking organizational Agile/DevOps maturity BEFORE selecting Microservices prevents the most common enterprise failure mode: adopting a 5★ DevOps-dependent style with a quarterly manual QA release cycle.

*The 6-criterion style selection scorecard below is an original created example applying Section 19.2's criteria and isomorphism test to a B2B claims-intake platform.*

### Worked Example (Created): Running Section 19.2's Decision Funnel on a Multi-Step Insurance Claims App
- **Scenario:** A mid-sized insurer wants to rebuild a 7-step policy-underwriting wizard (each step depends on previous answers), has 20 developers with moderate CI maturity, and anticipates acquiring 2 regional insurers next year.
- **Implementation:** Evaluate all 6 decision criteria + isomorphism + the 3-question funnel before choosing a style.

```text
1. Isomorphism: High semantic coupling across 7 dependent form pages -> rejects Microservices!
2. Team/Process Maturity: Moderate CI/CD -> rejects $$$$$ Microservices / Space-Based.
3. Org Factor (M&A): Planned acquisitions -> favors clear coarse boundaries + clean APIs.
4. Three Decisions:
   - Quanta: 2–3 coarse domains (Underwriting, PolicyAdmin, Claims) -> Service-Based (Ch. 14)
   - Data: Shared domain-partitioned relational DB with clean logical schemas
   - Communication: Synchronous REST by default; async queue ONLY for slow PDF generation.
5. Outputs: Service-Based Topology + ADR-001 (why not Microservices) + ArchUnit schema guard.
```

- **Outcome:** The team avoids an expensive microservices trap, ships the 7-step underwriting wizard 3× faster, and keeps clean coarse service seams ready for M&A integration.

### How to Apply
1. Audit all 6 criteria (Domain, Top-3 '-ilities', Data Architecture, Cloud economics, Org/M&A factors, Agile/Ops team maturity).
2. Check Domain/Architecture Isomorphism: does the problem's natural shape match Layers, Modular Monolith, Microkernel, Service-Based, EDA, Space-Based, or Microservices?
3. Answer the 3 structural questions in order: (1) Monolith vs. Distributed (quantum count), (2) Data residence, (3) Sync by default, async only where needed.
4. Produce all 3 concrete artifacts: topology diagram (noting any hybrids), ADRs for non-obvious trade-offs, and automated fitness functions.
- **Where to use:** Every greenfield system kickoff, major replatforming initiative, or architecture review board style selection.
- **When NOT to use:** Never pick an architecture style solely because it is currently trending at conferences or on resume checklists without verifying domain isomorphism and team maturity.
- **Verification:** Did your style selection produce all three deliverables—topology, ADRs documenting trade-offs, and fitness functions—and explicitly justify every async link over sync?

### Trade-Offs & Common Mistakes
- **Synchronous communication by default vs. Asynchronous communication when needed (p. 605)** Synchronous calls dramatically simplify design, implementation, error handling, and debugging, whereas asynchronous messaging unlocks throughput/elasticity/decoupling at the cost of race conditions, deadlocks, and data synchronization pain.
- [Anti-pattern] Resume-driven fashion chasing: adopting Microservices without Agile engineering maturity or multiple distinct quanta.
- [Anti-pattern] Fighting domain/architecture isomorphism (e.g., forcing highly coupled multi-page insurance workflows into tiny microservices).
- [Anti-pattern] Defaulting to asynchronous messaging everywhere before proving synchronous calls actually bottleneck an operational characteristic.

### Links
- [builds-on] **scope-of-architecture-characteristics/sec-7-2-synchronous-communication-and-scope-decision-tree**: Section 19.2's three-question funnel directly expands Chapter 7's 4-step architecture quantum decision tree with organizational, cloud, and isomorphism lenses.

- **Search terms:** shifting fashion 7 forces Kubernetes Docker generative AI licensing decision criteria domain architecture isomorphism Greek isos morph Layered Modular Monolith Monolithic Distributed genome analysis multi-page insurance form Service-Based sync by default async when needed ADR fitness function isomorfismo arquitetura moda critérios decisão síncrono assíncrono

---

## §19.2 · Monolith Case Study: Silicon Sandwiches (Modular Monolith vs. Microkernel + BFF) (pp. 606–610)

> **Plain idea:** Because Silicon Sandwiches needs only 1 architecture quantum and has a modest budget, two clean monolithic designs compete: (1) Modular Monolith (Figure 19-3)—domain modules sharing 1 relational DB + 1 mobile-friendly web UI, handling local customization via an explicit `Overrides` component verified by a fitness function; and (2) Microkernel (Figure 19-4)—leveraging domain/architecture isomorphism by placing `Common` and per-shop `Local` customizations into decoupled plug-ins (each with isolated data) topped with a thin Backends for Frontends (BFF) API layer translating core output for iOS, Android, JSON, and Web. Both use synchronous calls throughout.

Returning to the **Silicon Sandwiches** kata (introduced in Chapter 5 and partitioned in Chapter 9), characteristic analysis showed that **one architecture quantum** suffices and a modest budget makes monolithic simplicity attractive (p. 606). Richards and Ford design and contrast **two complete monolithic candidates**—both using **synchronous communication** throughout because neither extreme elasticity nor long-running operations exist (p. 610).

**Option 1: Modular Monolith** (**Figure 19-3**, pp. 606–608): A single deployable with one relational database and a single **web-based UI** (carefully designed for mobile) to keep overall cost low. Every domain from Chapter 9 (`Purchase [Order|Payment]`, `Promotion [Common|Local]`, `MakeOrder [Products]`, `Deliver [Address]`, `ManageInventory [Common|Local]`, `Recipes [Common|Local]`, `Location [Common|Local]`) becomes a domain component—ideally aligning database table separation with domain boundaries so future migration to distributed services is far easier. Because Modular Monolith does not inherently model customization, customization becomes an explicit domain feature: an **`Overrides` component** (`Recipes`, `Inventory`, `Promotion`, `Location`) where local shop overrides are uploaded, and **every customizable domain component must consult `Overrides`** (an ideal rule to enforce automatically with an **architectural fitness function**!).

**Option 2: Microkernel + BFF** (**Figure 19-4**, pp. 608–610): Exploits **domain/architecture isomorphism** directly for Silicon Sandwiches' customization requirement. The **core system** houses core domain workflows (`Purchase [Order|Payment]` and `Deliver [Address]`) plus one core relational database. Customizations live as decoupled **plug-ins**: one **`Common` plug-in** (with its own DB) and multiple **`Local` plug-ins** (each holding `Recipes`, `Inventory`, `Promotion`, `Location` with **its own independent data** so plug-ins stay decoupled from one another). Uniquely, this design also applies the **Backends for Frontends (BFF)** pattern as a thin **microkernel adapter API layer**: the core emits generic backend data, while dedicated BFF adapters tailor data format, pagination, and latency individually for **iOS**, **Android**, **JSON** integrations, and **Web**—making it easy to add new device channels later.

### Principle: Compare Multiple Isomorphic Monoliths Before Jumping to Distributed Complexity
- **Rule:** When 1 quantum suffices, contrast Modular Monolith (simple domain modules + explicit extension component governed by fitness functions) against Microkernel (plug-in customization + optional BFF adapters) and keep DB tables aligned to domain seams for future evolution.
- **Rationale:** Even within single-quantum monoliths, architectural style choices change how naturally customization, multi-device UIs (BFF), and future distributed migration behave.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Presents Silicon Sandwiches Option 1: Modular Monolith (Figure 19-3, pp. 606–608) with single relational DB, mobile-friendly single web UI, optional domain-aligned DB table separation for future migration, and an `Overrides` endpoint checked by a fitness function.
- Presents Silicon Sandwiches Option 2: Microkernel (Figure 19-4, pp. 608–610) with Core (`Purchase`, `Deliver` + DB), `Common` plug-in, decoupled `Local` plug-ins (each with its own data), and a Backends for Frontends (BFF) API adapter layer serving iOS, Android, JSON, and Web.
- Confirms both monolithic options use synchronous communication because extreme elasticity/performance and long-running operations are absent (p. 610).

**What we infer:**
- Modular Monolith wins when budget is tightest and one responsive web UI is enough; Microkernel + BFF wins as franchise-level local customizations and native mobile clients (iOS/Android) multiply.
- Using an ArchUnit fitness function to verify every customizable domain module references `Overrides` prevents silent regressions in the Modular Monolith option.

*The ArchUnit fitness function verifying `Overrides` references in the Modular Monolith option below is an original created example implementing the p. 608 recommendation.*

### Worked Example (Created): Enforcing the Modular Monolith `Overrides` Contract with an ArchUnit Fitness Function
- **Scenario:** Silicon Sandwiches launches as the Figure 19-3 Modular Monolith; a developer adds a new `SeasoningPromotions` feature under `Promotion` and forgets to check local shop overrides.
- **Implementation:** Add the build-time fitness function suggested on p. 608 ensuring every customizable domain package depends on `..overrides..`.

```text
@ArchTest
static final ArchRule customizableDomainsMustConsultOverrides =
    classes().that().resideInAnyPackage(
        "..recipes..", "..inventory..", "..promotion..", "..location.."
    ).and().areAnnotatedWith(CustomizableCapability.class)
    .should().dependOnClassesThat().resideInAPackage("..overrides..");
```

- **Outcome:** CI catches missing local-override hooks automatically while preserving Modular Monolith simplicity until franchise volume justifies Microkernel plug-ins.

### How to Apply
1. Confirm 1 architecture quantum suffices before ruling out distributed styles.
2. Compare Modular Monolith (`Overrides` + single web UI) vs. Microkernel (isolated plug-ins + BFF adapters) against budget, customization rate, and client-device diversity.
3. Align database tables cleanly with domain modules in either choice to keep future distributed extraction low-cost.
4. Keep internal communication synchronous and guard customization contracts with fitness functions.
- **Where to use:** Single-quantum commercial apps needing regional/franchise customization or multi-device frontends on a disciplined budget.
- **When NOT to use:** Do not add BFF adapters for iOS/Android/JSON if you only ship a single responsive web SPA.
- **Verification:** Are domain tables logically separated by component so splitting one domain out later requires zero big-bang schema untangling?

### Trade-Offs & Common Mistakes
- **Silicon Sandwiches: Modular Monolith (Fig. 19-3) vs. Microkernel + BFF (Fig. 19-4)** Modular Monolith minimizes upfront cost and complexity via one responsive web UI and an `Overrides` module; Microkernel + BFF adds plug-in and multi-client adapter structure upfront to cleanly isolate per-shop data and tailor native iOS/Android/Web experiences.
- [Anti-pattern] Leaving customization ad-hoc across domain modules without an enforced `Overrides` hook or plug-in contract.
- [Anti-pattern] Introducing asynchronous message queues inside a single-quantum monolith that has no latency or elasticity pressure.

### Links
- [applies] **modular-monolith-architecture/sec-11-1-topology-and-domain-partitioning**: Figure 19-3 concretely applies Chapter 11's Modular Monolith principles to the Silicon Sandwiches domain.
- [applies] **microkernel-architecture/sec-13-1-topology-core-and-plugins**: Figure 19-4 concretely applies Chapter 13's Microkernel style plus BFF adapters to Silicon Sandwiches' customization drivers.

- **Search terms:** Silicon Sandwiches modular monolith Overrides endpoint fitness function Microkernel Common Local plug-ins Backends for Frontends BFF iOS Android JSON Web synchronous communication single quantum Sanduíches de Silício monólito modular microkernel BFF

---

## §19.3 · Distributed Case Study: Going, Going, Gone (8 Microservices, Protocols & 5 Architecture Quanta) (pp. 610–616)

> **Plain idea:** Unlike Silicon Sandwiches, Going, Going, Gone (GGG) demands drastically different operational '-ilities' across roles (auctioneer reliability vs. massive bidder scalability and read-only streaming). Between EDA and Microservices, Microservices wins because it lets each service tune distinct operational characteristics independently—producing 8 concrete microservices across 3 UIs (Bidder, Auctioneer, Streamer), mixing sync protocols (`REST`, `BLS`, `RTP`) with async `AMQP` queues (notably buffering the slow 500 ms `Payment` service!), and resolving cleanly into exactly 5 Architecture Quanta: Payment, Auctioneer, Bidder, Bidder Streams, and Bid Tracker.

Re-examining the **Going, Going, Gone (GGG)** auction kata from Chapter 8, different system areas require sharply conflicting operational characteristics (e.g., Auctioneer availability/reliability vs. online Bidder massive scale/elasticity, pp. 610–611). Comparing distributed candidates **Event-Driven Architecture** and **Microservices**, Richards and Ford choose **Microservices** because it handles **fine-grained operational-characteristic variation** better (pure EDA primarily partitions by orchestrated vs. choreographed communication rather than per-service '-ilities'). Microservices' weakness—**performance**—is designed for proactively by avoiding excessive orchestration and over-aggressive data splitting.

In the resulting topology (**Figure 19-5**, pp. 612–615), GGG serves **three distinct user interfaces**—**Bidder** (many concurrent online bidders), **Auctioneer** (one per auction), and **Streamer** (read-only bid + video feed unlocking read-only optimizations)—backed by **eight microservices** matching Chapter 8's logical components: (1) **`Bid Capture`** (stateless conduit capturing online bids over `AMQP`, forwarding asynchronously to `Bid Tracker` & `Bid Streamer`, needing no DB); (2) **`Bid Streamer`** (high-performance read-only `BLS` bid stream to bidders/auctioneer, backed by its own DB); (3) **`Bid Tracker`** (unifies and orders asynchronous streams from both `Auctioneer Capture` and `Bid Capture` near real-time using message-queue buffers for vastly different flow rates, with its own DB); (4) **`Auctioneer Capture`** (isolated from `Bid Capture` due to radically different reliability vs. scale traits, over `AMQP`); (5) **`Auction Session`** (manages individual auction workflows over `REST` and notifies `Bid Tracker` asynchronously); (6) **`Payment`** (third-party payment processor invoked asynchronously via queue after auction close—crucially buffering its **500 ms/payment** rate limit when many auctions end simultaneously to prevent timeouts!); (7) **`Video Capture`** (captures live video over `RTP`); and (8) **`Video Streamer`** (streams live video read-only over `BLS` to online bidders).

Applying Chapter 7's quantum boundaries resolves GGG cleanly into **exactly five Architecture Quanta** (**Figure 19-6**, pp. 615–616): (1) **`Payment`** (`Payment` + DB), (2) **`Auctioneer`** (`Auction Session` + `Auctioneer Capture`), (3) **`Bidder`** (`Bid Capture`), (4) **`Bidder Streams`** (`Bid Streamer` + DB, `Video Streamer`, `Video Capture`), and (5) **`Bid Tracker`** (`Bid Tracker` + DB). Multi-instance horizontal scaling is represented by stacked containers. Crucially, the authors close with trademark architectural humility (p. 616): this is **NOT the one 'correct' or 'best' design**—rather, it exhibits the **least worst set of trade-offs**, blending Microservices with selective async queues/events for future evolution.

### Principle: Design Explicitly Around Your Chosen Style's Weaknesses & Isolate Mismatched Rates with Async Queues
- **Rule:** Combine Microservices with selective asynchronous queues wherever operational characteristics clash (such as massive bid bursts feeding a 500 ms Payment gateway), and verify every quantum boundary visually.
- **Rationale:** Every style has weaknesses (like Microservices' 2★ Responsiveness); selective hybridization with read-only streaming and async buffering neutralizes weaknesses without abandoning the style's strengths.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Explains why Microservices beats pure EDA for GGG (handling varying operational characteristics across roles) and designs proactively around Microservices' performance weakness (pp. 610–611).
- Lists all 3 UIs (Bidder, Auctioneer, Streamer) and all 8 microservices in Figure 19-5 (pp. 612–615): Bid Capture (stateless, AMQP), Bid Streamer (read-only BLS + DB), Bid Tracker (unifies async streams + DB), Auctioneer Capture (AMQP), Auction Session (REST), Payment (async queue buffering 500 ms payment rate + DB), Video Capture (RTP), and Video Streamer (BLS).
- Identifies the exact 5 Architecture Quanta in Figure 19-6 (pp. 615–616): Payment, Auctioneer, Bidder, Bidder Streams, and Bid Tracker—concluding it is the 'least worst set of trade-offs', not the single 'correct' answer.

**What we infer:**
- Notice how cleanly GGG applies Chapter 19's sync-by-default rule: `Auction Session` (`REST`), `Bid Streamer`/`Video Streamer` (`BLS`), and `Video Capture` (`RTP`) stay synchronous where real-time feedback matters, while `AMQP` queues appear strictly at the 4 rate-mismatch seams (`Auction Session`/`Auctioneer Capture`/`Bid Capture` -> `Bid Tracker` -> `Payment`).
- Mapping Chapter 8's logical components 1-to-1 onto Chapter 19's microservices demonstrates the payoff of designing logical architecture before physical topology.

*The 5-quantum SLA & protocol matrix below summarizes and extends Figures 19-5 and 19-6 into an operational deployment specification.*

### Worked Example (Created): Operational SLA & Protocol Specification Across GGG's 5 Architecture Quanta
- **Scenario:** Platform engineers need autoscaling, protocol, and availability targets for every GGG quantum from Figure 19-6.
- **Implementation:** Assign distinct scaling policies, sync/async protocols, and persistence strategies per quantum.

```text
Q1 Auctioneer    [Auction Session (REST), Auctioneer Capture (AMQP)] -> 99.99% avail, low scale
Q2 Bidder        [Bid Capture (AMQP, stateless)]                     -> Extreme horizontal autoscale
Q3 BidderStreams [Bid Streamer (BLS+DB), Video Streamer (BLS), Video Capture (RTP)] -> CDN/read-opt
Q4 BidTracker    [Bid Tracker (AMQP in/out + DB)]                    -> Strict ordering, high throughput
Q5 Payment       [Payment (Async Queue in + DB, 500ms/tx)]           -> Durable FIFO buffer, 0 timeouts
```

- **Outcome:** Each quantum scales and evolves at its own cost/reliability profile without forcing Auctioneer's 99.99% availability or Payment's 500 ms latency onto the rest of the system.

### How to Apply
1. Map logical components from Chapter 8 onto candidate distributed services.
2. Select the primary distributed style matching the dominant driver (Microservices when operational traits vary widely across services).
3. Keep real-time user/stream paths synchronous (`REST`/`BLS`/`RTP`) and insert async message queues strictly where throughput or latency rates diverge (like 500 ms `Payment`).
4. Color-code the resulting diagram by Architecture Quantum (Figure 19-6) to verify zero accidental cross-quantum synchronous coupling.
- **Where to use:** Multi-quantum distributed systems with heterogeneous user roles, mixed read-only streaming and bursty writes, and rate-limited external gateways.
- **When NOT to use:** Do not copy GGG's 5-quantum microservices blueprint for a simple 1-quantum store like Silicon Sandwiches.
- **Verification:** Can you label every single arrow in your architecture diagram as sync or async AND draw clean non-overlapping quantum boundaries around every independent '-ility' group?

### Trade-Offs & Common Mistakes
- **Microservices + selective async queues vs. Pure Event-Driven Architecture for GGG** Microservices better supports fine-grained variation in operational characteristics across Auctioneer, Bidder, Streams, Tracker, and Payment, while selective async queues neutralize Microservices' synchronous bottleneck at Payment and Bid Tracker.
- [Anti-pattern] Calling a 500 ms third-party `Payment` service synchronously when dozens of auctions close simultaneously.
- [Anti-pattern] Searching for the mythical 'one right architecture' instead of documenting the least-worst set of trade-offs.
- [Anti-pattern] Merging `Bid Capture` and `Auctioneer Capture` despite their radically different scalability vs. reliability requirements.

### Links
- [completes] **component-based-thinking/sec-8-5-case-study-going-going-gone**: Section 19.4 transforms Chapter 8's logical Going, Going, Gone components directly into physical microservices, wire protocols, and 5 architecture quanta.

- **Search terms:** Going Going Gone GGG microservices 8 services 3 UIs Bidder Auctioneer Streamer Bid Capture Bid Streamer Bid Tracker Auctioneer Capture Auction Session Payment 500ms Video Capture Video Streamer REST AMQP BLS RTP 5 quanta Payment Auctioneer Bidder Bidder Streams Bid Tracker least worst trade-offs

---

## All 6 Inspected Figures (Original Redraws)

### Figure 19-1 (p. 603, PDF 603) — Comparison of Isomorphic Representations of Layered and Modular Monoliths
- **What it shows:** Side-by-side isomorphic shapes: Layered architecture (one outer monolith divided into 3 horizontal technical layers) vs. Modular monolith (one outer monolith divided into a 2×3 grid of 6 domain modules).
- **How to read:** Read geometry alone—horizontal stripes signal technical partitioning, while grid blocks signal domain partitioning.
- **Key insight:** Architecture isomorphism lets architects instantly evaluate whether a style's structural shape fits the problem domain.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-19-1.svg

```text
  Layered: [ ==== / ==== / ==== ]    Modular Monolith: [ [][][] / [][][] ]
```

### Figure 19-2 (p. 603, PDF 603) — Isomorphic Representations of Monolithic vs. Distributed Architecture Styles
- **What it shows:** Left: Monolithic architectures (two modules enclosed inside one deployable boundary); Right: Distributed architectures (four separate service nodes linked externally in a ring over network connections).
- **How to read:** Contrast the single shared deployment envelope on the left against the four independent deployment boundaries on the right.
- **Key insight:** Macro-level isomorphic shapes make the single-vs-distributed deployment and network-fallacy boundary unmistakable.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-19-2.svg

```text
  Monolithic: [ [Mod A] [Mod B] ]     Distributed: [S1]--[S2] / |  | / [S3]--[S4]
```

### Figure 19-3 (p. 608, PDF 608) — Modular Monolith Implementation of Silicon Sandwiches
- **What it shows:** Single mobile-friendly User interface (6 UI components) above a single-quantum monolith containing domain components (Purchase, Promotion, MakeOrder, Deliver, ManageInventory, Recipes, Location) referencing an explicit Overrides component (Recipes, Inventory, Promotion, Location) over one Database.
- **How to read:** Follow domain workflow arrows downward while tracking how every customizable Local module calls left into Overrides.
- **Key insight:** When a style does not natively provide customization, design it as an explicit domain hook (`Overrides`) and enforce usage with a fitness function.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-19-3.svg

```text
  [Web UI (6 comps)] <-> [Monolith: Overrides <-- Purchase/Promotion/MakeOrder/Deliver/Inv/Recipes/Loc] <-> (DB)
```

### Figure 19-4 (p. 610, PDF 610) — Microkernel Implementation of Silicon Sandwiches with BFF API Adapters
- **What it shows:** Four client types (iOS, Android, JSON, Web) talking through Backends for Frontends (BFF) API adapters to a Microkernel Core (Purchase + Deliver + Core DB) wired outward to a Common plug-in and stacked independent Local plug-ins (each with its own Database).
- **How to read:** Notice the double microkernel isomorphism: plug-in isolation for shop customizations below AND thin BFF device adapters above.
- **Key insight:** Microkernel + BFF cleanly isolates per-franchise customization data and optimizes each device UI without distributed overhead.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-19-4.svg

```text
  [iOS][Android][JSON][Web] <-> [API Layer: BFF Adapters] <-> [Common Plug-in] <- [Core: Purchase/Deliver+DB] -> [Local Plug-ins + DBs]
```

### Figure 19-5 (p. 613, PDF 613) — Microservices Implementation of Going, Going, Gone (GGG)
- **What it shows:** Three actor sources (Auctioneer, Online Bidders, Live Camera) accessing an API layer across REST, AMQP, BLS, and RTP to 8 microservices (Auction Session, Auctioneer Capture, Bid Capture, Bid Streamer+DB, Video Streamer, Video Capture, Bid Tracker+DB, Payment+DB) bridged by asynchronous FIFO queues.
- **How to read:** Distinguish solid real-time arrows (REST, BLS, RTP) from dashed AMQP/queue links buffering mismatched operational rates.
- **Key insight:** Selective asynchronous queues protect fragile rate-limited services (500 ms Payment) and unify disparate bid rates inside Bid Tracker.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-19-5.svg

```text
  [Auctioneer/Bidders/Cam] -> [API: REST/AMQP/BLS/RTP] -> [AuctionSession, AuctioneerCap, BidCap, BidStream+DB, VidStream, VidCap] --(queues)--> [BidTracker+DB] --(queue)--> [Payment+DB]
```

### Figure 19-6 (p. 616, PDF 616) — The Five Architecture Quantum Boundaries for Going, Going, Gone
- **What it shows:** The Figure 19-5 GGG topology grouped into 5 distinct Architecture Quanta: Q1 Auctioneer (Auction Session + Auctioneer Capture), Q2 Bidder (Bid Capture), Q3 Bidder Streams (Bid Streamer + Video Streamer + Video Capture), Q4 Bid Tracker, and Q5 Payment.
- **How to read:** Match each color across API endpoints, services, and databases—notice how every cross-quantum boundary crosses an asynchronous queue!
- **Key insight:** Quantum analysis turns abstract '-ilities' into crisp physical deployment, scaling, data, and async-communication boundaries.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-19-6.svg

```text
  5 Quanta: [Q1: Auctioneer] | [Q2: Bidder] | [Q3: Bidder Streams] | [Q4: Bid Tracker] | [Q5: Payment]
```
