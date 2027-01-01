# FSA2 Chapter 22: Analyzing Architecture Risk

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 667–700 (PDF 667–700)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch22-analyzing-architecture-risk
- **Verification:** 9.5/10 (2027-01-01) · Ledger 24/24 extracted

> **Plain-language summary:** Every architecture carries operational risks (availability, scalability, data integrity) and structural risks (static coupling). Rather than relying on subjective gut feel, Richards and Ford replace opinion with a 3×3 Impact × Likelihood Risk Matrix (1–9), domain-level Risk Assessments enhanced with high-risk filtering and continuous fitness-function trend direction, and collaborative three-phase Risk Storming (unbiased individual Identification -> group Consensus -> stakeholder-funded Mitigation)—demonstrated end-to-end by transforming a Nurse Hotline architecture across Availability, Elasticity, and HIPAA Security.

## §22.1–22.2 · The Architecture Risk Matrix & Quantified Risk Assessments (Snapshot, Filtered & Directional) (pp. 667–677)

> **Plain idea:** Stop arguing whether a risk 'feels medium or high': multiply Overall Impact (1–3) by Likelihood (1–3) to score every risk from 1 to 9 (Low 1–2 green, Medium 3–4 yellow, High 6–9 red; default unknown likelihood to 3). Assemble those scores into a domain-level Risk Assessment spreadsheet across your system's critical architecture characteristics, filter out low/medium noise when briefing executives, and add directional trend triangles backed by automated fitness functions so stakeholders see whether each hotspot is improving, stagnant, or getting worse.

**Quantifying Subjective Risk with the Risk Matrix** (**Figure 22-1**, pp. 667–670): Architectures face operational risks (availability, scalability, data integrity) and structural risks (static coupling between logical components). Because raw risk rating is subjective ('opinion'), Richards and Ford apply a 2D **Architecture Risk Matrix** multiplying **Overall Impact** (`Low=1`, `Medium=2`, `High=3`) by **Likelihood of Occurring** (`Low=1`, `Medium=2`, `High=3`): **1–2 = Low (green)**, **3–4 = Medium (yellow)**, **6–9 = High (red)** (use shading/patterns as well for grayscale printing and colorblind accessibility). **Evaluation rule (Tip, p. 670)**: always evaluate **Impact first**, then **Likelihood**; if likelihood is **unknown**, assign **High (3)** until verified. Example: a primary central DB going down has High Impact (3), but clustered HA servers lower Likelihood to Low (1) -> `3 × 1 = 3` (Medium risk).

**Building Domain-Level Risk Assessments** (**Figure 22-2**, pp. 670–673): A **Risk Assessment** summarizes overall system risk across **evaluation criteria** (rows—ideally the system's critical architecture characteristics from Ch. 4) and **contexts** (columns—ideally **domains or subdomains**, because service-level contexts are too fine-grained and miss interservice communication/coordination risks). In the e-commerce example (**5 criteria × 4 domains**): `Scalability` (`2, 6, 1, 2` = **11**), `Availability` (`3, 4, 2, 1` = **10**), `Performance` (`4, 2, 3, 6` = **15**), `Security` (`6, 3, 1, 1` = **11**), `Data integrity` (`9, 6, 1, 1` = **17**); column totals = `Customer registration` (**24**), `Catalog checkout` (**21**), `Order fulfillment` (**8**), `Order shipment` (**11**). Row totals reveal **Data integrity (17)** is the highest-risk criterion and **Availability (10)** the lowest; column totals reveal **Customer registration (24)** is the riskiest domain and **Order fulfillment (8)** the safest.

**Improving Signal-to-Noise Ratio by Filtering** (**Figure 22-3**, pp. 673–674): Full assessments can overwhelm stakeholder meetings. Filtering out low (1–2) and medium (3–4) cells (the noise) leaves ONLY high-risk 6–9 cells (the signal): `Scalability` (**6**), `Availability` (**0**), `Performance` (**6**), `Security` (**6**), `Data integrity` (**15**); column totals `Customer registration` (**15**), `Catalog checkout` (**12**), `Order fulfillment` (**0**), `Order shipment` (**6**).

**Adding the Third Dimension — Risk Direction** (**Figure 22-4**, pp. 674–677): Static snapshots miss trajectory. Using continuous measurements from **fitness functions** (Ch. 6), Figure 22-4 encodes trend direction directly onto each risk cell (always accompanied by an explicit legend): **right-side-up triangle (pointing up)** = risk getting **worse** (pointing toward a higher number), **upside-down triangle (pointing down)** = risk **improving/decreasing**, **circle** = **unchanged**. This tells a richer story: `Data integrity` is worsening (`^`) across Catalog checkout (`6^`), Order fulfillment (`1^`), and Order shipment (`1^`)—signaling a database issue—while `Security` (`6v`, `3v`) and `Availability` (`3v`, `4v`) are improving in Customer registration and Catalog checkout.

### Principle: Quantify Risk by Impact × Likelihood, Scope to Domains, Filter Noise & Track Trend Direction
- **Rule:** Score risk numerically (Impact 1–3 × Likelihood 1–3, defaulting unknown likelihood to 3), aggregate across critical architecture characteristics and domain contexts, filter low/medium cells for stakeholder clarity, and overlay fitness-function trend triangles with an explicit legend.
- **Rationale:** Numeric multiplication reduces personal bias, domain contexts capture cross-service failure modes, high-risk filtering prevents executive distraction, and trend direction catches silently degrading risks before they turn red.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Defines the 3×3 Impact × Likelihood Risk Matrix (Figure 22-1, pp. 668–670: 1–2 low green, 3–4 medium yellow, 6–9 high red, Impact first then Likelihood, unknown=3, grayscale shading for colorblindness) and central clustered DB example (3 × 1 = 3).
- Presents the full 5×4 e-commerce Risk Assessment (Figure 22-2, p. 672), High-Risk Filtered version (Figure 22-3, p. 674), and Fitness-Function Directional Triangle version (Figure 22-4, p. 676) with exact cell values and row/column totals.

**What we infer:**
- Notice how a low numeric score with an upward triangle (e.g., Data integrity = 1^ in Order fulfillment & shipment) acts as an early-warning radar—far more actionable than waiting until it reaches 6 or 9.

*The worked example reproduces the exact 5×4 e-commerce risk assessment figures from pp. 672–676 with full per-cell numbers and directional interpretation.*

### Worked Example (Created): Reading Full, Filtered & Directional Risk Assessments on the E-Commerce System (Figs. 22-2..22-4)
- **Scenario:** An architect must prioritize next quarter's remediation budget across four e-commerce domains (Customer registration, Catalog checkout, Order fulfillment, Order shipment) and five critical -ilities.
- **Implementation:** Score Impact × Likelihood per cell, sum rows and columns, filter to >=6 for executive buy-in, and overlay CI fitness-function trend triangles.

```text
Criterion       | Cust Reg | Cat Chk | Fulfillment | Shipment | Full Sum | High-Only Sum
Scalability     |  2 (o)   |  6 (^)  |    1 (o)    |  2 (o)   |    11    |       6
Availability    |  3 (v)   |  4 (v)  |    2 (o)    |  1 (^)   |    10    |       0
Performance     |  4 (o)   |  2 (o)  |    3 (^)    |  6 (o)   |    15    |       6
Security        |  6 (v)   |  3 (v)  |    1 (o)    |  1 (o)   |    11    |       6
Data integrity  |  9 (o)   |  6 (^)  |    1 (^)    |  1 (^)   |    17    |      15
TOTAL (Full)    |    24    |   21    |      8      |   11     |          |
TOTAL (High>=6) |    15    |   12    |      0      |    6     |          |
```

- **Outcome:** Leadership funds Data Integrity (17 full / 15 high, worsening in 3 domains!) and Customer Registration (24 full / 15 high) first, while recognizing Security & Availability remediation in Registration/Checkout is already trending downward.

### How to Apply
1. Pick only your system's critical architecture characteristics (Ch. 4) as rows and domain/subdomain boundaries (not tiny individual services) as columns.
2. Rate Impact (1–3) first, then Likelihood (1–3, using 3 whenever unknown), and multiply to produce 1–9 risk scores.
3. Sum rows and columns to expose highest-risk characteristics and riskiest domains; generate a high-risk-only (>=6) view for executive briefings.
4. Attach continuous fitness-function trend triangles (up=worse, down=improving, circle=unchanged) with a clear legend.
- **Where to use:** Quarterly architectural health reviews, roadmap prioritization, and executive funding briefings.
- **When NOT to use:** Do not build Risk Assessments at the micro-service level (misses cross-service coordination risk) or present unfiltered grids full of 1s and 2s to time-pressed executives.
- **Verification:** Does every unknown likelihood default to 3, does the grid use domain contexts, and does every directional chart include an explicit symbol legend?

### Trade-Offs & Common Mistakes
- **Full assessment (Fig. 22-2) vs. High-risk filtered assessment (Fig. 22-3)** Filtering dramatically boosts executive signal-to-noise ratio, at the cost of hiding low/medium cells whose upward trend triangles (Fig. 22-4) might signal emerging database or latency decay.
- [Anti-pattern] Rating risk by subjective adjectives ('feels medium') without separating Impact from Likelihood.
- [Anti-pattern] Guessing 'low likelihood' for an unverified third-party or unfamiliar technology instead of assigning 3.
- [Anti-pattern] Using directional triangles without an explicit legend (easily misread as 'up = good').

### Links
- [applies] **measuring-and-governing-architecture-characteristics/sec-6-2-governance-and-fitness-functions**: Continuous fitness functions from Chapter 6 supply the objective trend data behind Figure 22-4's risk-direction triangles.

- **Search terms:** risk matrix impact likelihood 1 2 3 4 6 9 unknown likelihood 3 risk assessment domain context signal to noise ratio filtered risk assessment risk direction triangles fitness functions colorblind shading matriz de risco avaliação de risco direção do risco

---

## §22.3–22.4 · Collaborative Risk Storming (3 Phases) & User Story Risk Analysis (pp. 677–688)

> **Plain idea:** No single architect sees every system risk or knows every implementation detail—so Risk Storming brings architects, senior developers, and tech leads together in three disciplined phases: (1) solo unbiased Identification using green/yellow/red sticky notes on a shared diagram, (2) collaborative Consensus resolving every disagreement and automatically scoring unfamiliar technologies as 9, and (3) stakeholder-involved Mitigation weighing remediation costs against risk reduction. Teams can reuse the exact same matrix during sprint grooming to score User Story completion risk.

**Why Collaborative Risk Storming Matters** (pp. 677–680, **Figure 22-5**): No architect can assess overall risk alone for two reasons: (1) an individual can easily overlook a risk area; and (2) very few architects possess complete knowledge of every part of the system. **Risk Storming** is a collaborative exercise across a specific dimension (criterion or context) led by a **facilitator** architect, strongly including **senior developers and tech leads** (who contribute implementation insight and deepen their own architecture understanding). All three phases center on an up-to-date architecture diagram (**Figure 22-5**: `Elastic Load Balancer` -> `EC2 instances` [`Web servers (Nginx)` + 3 `Application services`] -> `MySQL database`, `Redis cache`, `MongoDB logging` + `Push Expansion Servers`, `iOS push servers`, `Android push servers`).

**Phase 1 — Identification (Individual & Unbiased)** (pp. 680–681): Three steps: (1) Facilitator sends invite with diagram, target risk criterion/context, and session logistics; (2) Participants analyze the diagram **individually** with the Risk Matrix—vital so nobody biases or steers others away from areas; (3) Participants write 1–9 scores on small **green (1–2), yellow (3–4), or red (6–9) sticky notes**. **Scope tip (p. 681)**: focus on ONE criterion or context per session (e.g., *'Where are our security risks?'*); if forced to evaluate multiple criteria simultaneously, write the criterion next to the number on the sticky note so availability (6) and performance (6) on a DB are debated separately.

**Phase 2 — Consensus (Collaborative)** (**Figures 22-6 & 22-7**, pp. 681–687): Participants post all Phase 1 stickies on a large printed/projected diagram (**Figure 22-6**: `ELB` = `[3, 3, 6]`, `Push Expansion Servers` = `[9]`, `MySQL` = `[3, 3, 3]`, `Redis cache` = `[9]`, `MongoDB logging` = `[2, 2, 2]`). Unanimous items (`MySQL=3`, `MongoDB=2`) skip debate; discrepancies drive discussion:
- **ELB (`3, 3, 6` -> `3`)**: **Austen** & **Logan** scored 3, **Addison** scored 6 (whole system unreachable if ELB fails -> high impact 3). Austen & Logan convince Addison that clustering yields low likelihood -> consensus **3** (and could have swung the opposite way if Addison had spotted a flaw they missed!).
- **Push Expansion Servers (`9`)**: Only one participant flagged 9—citing past experience with continuous crashes under similar high load—catching a production disaster nobody else saw.
- **Redis cache (`9`)**: Developer **Devon** alone marked Redis as **9** and asked *"What is a Redis cache?"* **Crucial Rule (Tip, p. 685)**: **always assign unproven or unfamiliar technologies the highest risk rating (9)** because the Risk Matrix cannot be evaluated for unknowns—signaling the architect to change technology or budget team training. Consolidated consensus appears in **Figure 22-7** (`ELB=3`, `Push Expansion=9`, `MySQL=3`, `Redis=9`, `MongoDB=2`).

**Phase 3 — Risk Mitigation (Collaborative + Business Stakeholders)** (pp. 687–688): Proposes architectural changes (from simple backpressure queues to major redesigns). Because mitigation costs money, **key business stakeholders with budget authority MUST participate**. Book negotiation vignette (pp. 687–688): central DB availability risk is `4`; clustering + splitting into physical DBs costs **$50,000** -> business owner rejects price as disproportionate to risk -> architect proposes splitting into **two domain-based databases for $16,000** -> stakeholders accept the compromise.

**User Story Risk Analysis** (p. 688): Development teams reuse the exact same Risk Matrix during story grooming to score each user story's iteration risk: **Impact** if the story is not completed in the iteration × **Likelihood** it will not finish this iteration—surfacing high-risk stories for early tracking and prioritization.

### Principle: Separate Solo Identification from Group Consensus, Score Unknown Tech as 9, and Price Mitigations with Business Owners
- **Rule:** Run Risk Storming in three strict phases—solo sticky-note Identification (one criterion at a time), collaborative Consensus (involving senior devs and auto-scoring unfamiliar tech as 9), and business-funded Mitigation weighing architectural options by cost vs. risk.
- **Rationale:** Solo Phase 1 prevents groupthink and anchoring, including developers exposes skill/runtime blind spots (like Devon's Redis 9), and pricing alternatives in Phase 3 turns risk reduction into rational business negotiation.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Defines Risk Storming's 3 phases (Identification, Consensus, Mitigation) across Figures 22-5, 22-6, and 22-7 (pp. 677–688), including Austen/Logan/Addison ELB debate (3,3,6 -> 3), lone-voice Push Expansion crash history (9), and developer Devon's unfamiliar Redis cache rule (unknown tech = 9, Tip p. 685).
- Illustrates Phase 3 business negotiation ($50,000 clustered physical DB split rejected -> $16,000 two-domain DB split accepted, pp. 687–688) and User Story iteration risk analysis (p. 688).

**What we infer:**
- Phase 1's individual sticky-note step is structurally identical to silent brainstorming / Planning Poker—neutralizing HiPPO (Highest Paid Person's Opinion) bias before debate begins.

*The sprint-grooming story-risk table below is an original created example demonstrating Section 22.4 alongside the book's Phase 2/3 numbers.*

### Worked Example (Created): Applying Risk Storming to Sprint User Story Grooming (Section 22.4)
- **Scenario:** Before a two-week sprint, a team grooms four stories including a new third-party KYC webhook integration nobody has used before.
- **Implementation:** Score each story independently on Impact of missing sprint (1–3) × Likelihood of missing sprint (1–3), flagging unfamiliar vendor integrations automatically at 9.

```text
Story                                | Impact | Likelihood | Risk | Action
S1: Update invoice PDF header        |   1    |     1      |  1   | Normal flow
S2: Add CSV export filter            |   2    |     1      |  2   | Normal flow
S3: Migrate tax table schema         |   3    |     2      |  6   | Pair + start Day 1
S4: New KYC vendor webhook (unknown) |   3    |     3*     |  9   | Timeboxed Day-1 spike + fallback
```

- **Outcome:** S4 starts on Day 1 with a sandbox spike rather than blowing up the sprint on Day 9.

### How to Apply
1. Send an updated architecture diagram + ONE target criterion/context to architects, senior developers, and tech leads ahead of the meeting.
2. Have every participant rate risks privately on green (1–2), yellow (3–4), and red (6–9) sticky notes before convening.
3. Post all stickies simultaneously, skip unanimous cells, resolve every discrepancy openly, and enforce the 'unfamiliar technology = 9' rule.
4. Invite budget-owning business stakeholders into Phase 3 Mitigation to compare costed architectural options ($50k vs. $16k compromise).
- **Where to use:** Before major greenfield builds, after big feature additions, during architecture refactoring, or at the end of iterations (including sprint story grooming).
- **When NOT to use:** Never run Phase 1 collaboratively in a group (causes anchoring bias) and never exclude senior developers or business budget owners from Phases 2 and 3.
- **Verification:** Did participants score privately before posting, were senior developers present, did every unfamiliar tech receive a 9, and did business owners approve Phase 3 cost trade-offs?

### Trade-Offs & Common Mistakes
- **Single-criterion Risk Storming vs. multi-criterion sessions (p. 681)** Running separate focused sessions per characteristic takes more calendar slots, but keeps cognitive focus razor-sharp and avoids conflating availability and performance risks on the same node.
- [Anti-pattern] Solo architect risk assessment—misses implementation risks and team skill gaps.
- [Anti-pattern] Brainstorming risks aloud before individual sticky placement—lets loud voices anchor the room.
- [Anti-pattern] Dismissing a lone developer's 9 ('I don't know Redis') instead of treating unfamiliarity itself as a top-tier delivery risk.

### Links
- [requires] **diagramming-architecture/sec-23-1-diagramming-tools-standards-and-guidelines**: Effective Risk Storming depends directly on Chapter 23's clear, unambiguous architecture diagrams shared with all participants before Phase 1.

- **Search terms:** risk storming phase 1 identification phase 2 consensus phase 3 mitigation facilitator senior developers sticky notes green yellow red unknown technology 9 Devon Redis Austen Logan Addison Push Expansion Servers $50000 $16000 user story risk analysis tempestade de riscos

---

## §22.5–22.6 · End-to-End Risk Storming Case Study: Nurse Hotline Diagnostic System & Continuous Cadence (pp. 688–700)

> **Plain idea:** Architect Logan's initial Nurse Hotline architecture looked 'ready to build'—until three focused Risk Storming passes transformed it completely: (1) Availability split the single Central DB into a clustered Nurse Profile DB + single-instance Case DB and verified contractual SLAs (99.99% and 99.9%); (2) Elasticity added the Ambulance pattern (separate priority Nurse queue vs. Self-service queue) plus a Diagnostics Outbreak Cache to protect a 500 req/s engine during flu/COVID surges; and (3) Security split one shared API Gateway into three role-isolated gateways so Admin and Self-service traffic can never reach HIPAA-protected Medical Records.

**System Requirements & Initial Architecture** (**Figure 22-8**, pp. 688–691): A call-center nurse diagnostic system with seven core constraints: (1) Third-party **Diagnostics Engine** handling ~**500 requests/second**; (2) Patients either phone a nurse or use a **self-service website** hitting the same Diagnostics Engine; (3) Must support **250 concurrent nurses** nationwide and **hundreds of thousands of concurrent self-service patients**; (4) Nurses access patient records via a **Medical Records Exchange**, whereas patients cannot; (5) Strict **HIPAA (Health Insurance Portability and Accountability Act)** compliance—ONLY nurses may reach medical records (self-service cannot guarantee HIPAA); (6) Massive surges during **cold, flu, and COVID outbreaks**; (7) Calls routed by **nurse skill profile** (languages, specializations). Architect **Logan** designs **Figure 22-8**: 3 web UIs (`Nurse`, `Admin`, `Self-service`), `Call Accepter` -> `Call Router` (proprietary), single clustered `Diagnostics system API Gateway` (+ `Authentication system`), 4 services (`Nurse Profile Management`, `Case Management`, `Medical Records Interface`, `Diagnostics Engine Interface`) over REST, one `Central database`, and 2 external systems over proprietary protocols. Vital characteristics: **Availability, Elasticity, and Security**.

**Pass 1 — Availability Risk Storming** (**Figures 22-9 & 22-10**, pp. 691–694): Consensus flags three hotspots (**Figure 22-9**): `Central database` = **6** (high impact 3 × medium likelihood 2), `Diagnostics Engine` = **9** (high impact 3 × unknown likelihood 3), `Medical Records Interface` = **2** (not mandatory for medical guidance). Other services/gateways are multi-instance/clustered. **Mitigations (Figure 22-10)**: (a) Split Central DB into a **clustered Nurse Profile DB** (keeps Call Router alive—nurses can take handwritten case notes temporarily if Case DB drops) and a **single-instance Case DB** (also better isolating case notes); (b) Research third-party **SLAs** (legally binding contractual agreements) vs. **SLOs** (typically non-binding objectives): `Diagnostics Engine` has a **99.99% SLA** (**52.60 minutes downtime/year**) and `Medical Records Interface` has a **99.90% SLA** (**8.77 hours downtime/year**)—retiring both external availability risks and documenting SLAs directly on the diagram.

**Pass 2 — Elasticity Risk Storming** (**Figure 22-11**, pp. 695–697): Elasticity = spikes in user load (*variable scalability*). While max 250 nurses hit the engine, hundreds of thousands of self-service patients during flu/COVID surges will crush the **500 req/s** `Diagnostics Engine Interface`—unanimously scored **9**. Layered mitigations (**Figure 22-11**): (a) Replace REST with **asynchronous message queues** for backpressure; (b) Apply the **Ambulance pattern**—**two separate message channels** (`Nurse queue` and `Self-service queue`) so nurse requests get priority over self-service; (c) Add a **`Diagnostics Outbreak Cache Server`** handling common flu/COVID outbreak questions so surge traffic never even reaches the 500 req/s engine.

**Pass 3 — Security Risk Storming (HIPAA)** (**Figure 22-12**, pp. 698–700): Logan initially scored the single `Diagnostics system API Gateway` as **2 (low)**, trusting per-call auth checks. Every other participant scored it **6 (high)** (impact 3 if Admin or Self-service reaches HIPAA records × medium likelihood 2 because ALL traffic shares one gateway!) and convinced Logan. **Mitigation (Figure 22-12)**: Split into **three separate clustered API Gateways**—`Admin API Gateway`, `Nurse API Gateway`, and `Diagnostics API Gateway` (all backed by `Authentication system`)—so ONLY `Nurse API Gateway` has a network/routing path to `Medical Records Management`.

**Continuous Lifecycle Cadence** (Section 22.6 Summary, p. 700): Risk storming is **never a one-time event**. Repeat targeted risk-storming sessions throughout the system lifecycle—after adding major features, during architectural refactoring, or at the end of iterations—with cadence governed by three explicit factors: **(1) frequency of changes**, **(2) architectural refactoring efforts**, and **(3) incremental architectural development**.

### Principle: Run Iterative Single-Characteristic Risk Storming Passes Until Topology Matches Critical -ilities
- **Rule:** Subject 'ready-to-build' architectures to separate Risk Storming passes for each top architecture characteristic (e.g., Availability -> Elasticity -> Security), verifying third-party SLAs, applying targeted patterns (DB split, Ambulance priority queues, Outbreak Cache, role-isolated gateways), and repeating across the system's lifecycle.
- **Rationale:** Each single-characteristic pass exposes distinct structural blind spots that even a conscientious solo architect (like Logan scoring the shared gateway as 2) initially misses.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Specifies all 7 Nurse Hotline requirements (500 req/s engine, 250 nurses, hundreds of thousands self-service patients, HIPAA, flu/COVID surges, skill routing) and architect Logan's initial design (Figure 22-8, pp. 688–691).
- Walks through Pass 1 Availability (Figures 22-9 & 22-10: DB 6, Engine 9, Medical Records 2 -> split clustered Nurse DB + single Case DB; legally binding SLA vs. non-binding SLO; 99.99% = 52.60 min/yr & 99.90% = 8.77 hr/yr).
- Walks through Pass 2 Elasticity (Figure 22-11: Engine 9 -> async queues + Ambulance pattern 2 channels + Diagnostics Outbreak Cache Server) and Pass 3 Security (Figure 22-12: Logan's 2 overruled to 6 -> 3 separate clustered API Gateways for HIPAA), plus continuous lifecycle cadence (Section 22.6, p. 700).

**What we infer:**
- Splitting API Gateways by user persona (Admin, Nurse, Self-service) turns security from a fragile code-level check inside one shared perimeter into a structural architectural boundary—mirroring defense-in-depth.

*The transformation summary below synthesizes the exact architectural evolution from Figure 22-8 to Figure 22-12 across all three book passes.*

### Worked Example (Created): Nurse Hotline Architectural Evolution Across 3 Risk Storming Passes (Figs. 22-8 -> 22-12)
- **Scenario:** Validating Logan's 'ready-to-implement' Figure 22-8 design against Availability, Elasticity (flu/COVID surges on a 500 req/s engine), and HIPAA Security.
- **Implementation:** Run three separate passes—one per critical characteristic—updating the baseline diagram after each pass.

```text
Pass 1 (Availability, Figs 22-9..10):
  Central DB (6) -> Clustered Nurse Profile DB + Single-Instance Case DB
  Diagnostics Engine (9) + Medical Records (2) -> Verified SLAs: 99.99% (52.60m/yr) & 99.90% (8.77h/yr)

Pass 2 (Elasticity, Fig 22-11):
  Diagnostics Engine 500 req/s (9) -> Async queues + Ambulance Pattern (Nurse Q vs Self-service Q)
                                      + Diagnostics Outbreak Cache Server for flu/COVID FAQs

Pass 3 (Security / HIPAA, Fig 22-12):
  Single API Gateway (6, overruling Logan's 2) -> 3 Clustered Gateways (Admin, Nurse, Diagnostics)
                                                  Only Nurse Gateway reaches Medical Records Management
```

- **Outcome:** Three severe production failure modes (Call Router DB outage, flu-season engine collapse, HIPAA cross-persona exposure) are eliminated before a single line of production code is written.

### How to Apply
1. List the system's top 3–4 critical architecture characteristics and schedule a dedicated Risk Storming pass for each one.
2. For third-party dependencies, distinguish legally binding SLAs from non-binding SLOs and annotate verified availability numbers right on your diagram.
3. When high-priority and bulk users contend for a rate-limited backend, combine async backpressure queues, the Ambulance pattern (separate priority channels), and surge caching.
4. When strict regulatory boundaries (like HIPAA) apply, enforce structural isolation (separate gateways/paths per persona) rather than relying solely on shared-gateway auth logic.
5. Schedule recurring Risk Storming checkpoints after major features or iterations.
- **Where to use:** High-stakes regulated, bursty, or multi-persona systems before initial implementation and after every major architectural evolution.
- **When NOT to use:** Do not treat a single pre-launch Risk Storming workshop as permanent sign-off—new features and load profiles introduce new risks continuously.
- **Verification:** Did every pass focus on one characteristic, were external SLAs verified contractually, and is a recurring post-iteration Risk Storming cadence scheduled?

### Trade-Offs & Common Mistakes
- **Three persona-isolated API Gateways vs. one shared API Gateway (Fig. 22-12, pp. 698–700)** Adds gateway clusters to deploy and monitor, in exchange for eliminating cross-persona routing bugs that could violate HIPAA medical-record access rules.
- [Anti-pattern] Confusing a non-binding vendor SLO with a legally binding SLA when retiring availability risk.
- [Anti-pattern] Adding a single async queue without prioritizing critical users (leaving 250 nurses stuck behind hundreds of thousands of self-service requests).
- [Anti-pattern] Running Risk Storming once before v1 and never repeating it as features accumulate.

### Links
- [applies] **event-driven-architecture/sec-15-3-async-capabilities-and-trade-offs**: Pass 2's backpressure queues and Ambulance priority channels directly apply Chapter 15's asynchronous load-leveling mechanics to protect a 500 req/s external bottleneck.

- **Search terms:** nurse hotline diagnostic system HIPAA 500 requests per second 250 nurses SLA vs SLO 99.99% 52.60 minutes 99.90% 8.77 hours Ambulance pattern Diagnostics Outbreak Cache Server three API Gateways Logan continuous risk storming padrão ambulance

---

## All 12 Inspected Figures (Original Redraws)

### Figure 22-1 (p. 669, PDF 669) — Matrix for Determining Architecture Risk
- **What it shows:** A 3×3 matrix multiplying Overall Impact (1–3) by Likelihood (1–3) yielding Low (1–2, green), Medium (3–4, yellow), and High (6–9, red).
- **How to read:** Select Impact row first, then Likelihood column (defaulting unknown to 3), and read the product at the intersection.
- **Key insight:** Turning subjective risk opinions into Impact × Likelihood numbers creates a shared baseline for architectural triage.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-1.svg

```text
Impact\Likelihood | Low(1) | Med(2) | High(3)
Low(1)            |   1    |   2    |    3
Med(2)            |   2    |   4    |    6
High(3)           |   3    |   6    |    9
```

### Figure 22-2 (p. 672, PDF 672) — Example of a Standard Risk Assessment
- **What it shows:** A 5×4 e-commerce Risk Assessment grid scoring Scalability, Availability, Performance, Security, and Data Integrity across Customer registration, Catalog checkout, Order fulfillment, and Order shipment with row and column totals.
- **How to read:** Compare row totals (Data integrity=17 highest, Availability=10 lowest) and column totals (Customer registration=24 highest, Order fulfillment=8 lowest).
- **Key insight:** Aggregating quantified risk across domain contexts immediately identifies both the riskiest characteristic and the riskiest business domain.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-2.svg

```text
Criteria: Scalability(11) Availability(10) Performance(15) Security(11) DataIntegrity(17) | Domains: CustReg(24) CatChk(21) Fulfill(8) Ship(11)
```

### Figure 22-3 (p. 674, PDF 674) — Filtering the Risk Assessment to Show Only High Risks
- **What it shows:** The same 5×4 e-commerce grid stripped of low (1–2) and medium (3–4) scores so only 6–9 cells remain visible (totals: Data integrity 15, Customer registration 15, Catalog checkout 12, Order shipment 6).
- **How to read:** Contrast blank cells against the five highlighted 6–9 hotspots to grasp executive remediation priorities in seconds.
- **Key insight:** Improving signal-to-noise ratio by filtering low/medium cells makes stakeholder briefings dramatically clearer.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-3.svg

```text
High-only (>=6): Scalability[Chk=6], Performance[Ship=6], Security[Reg=6], DataIntegrity[Reg=9,Chk=6]
```

### Figure 22-4 (p. 676, PDF 676) — Showing Risk Direction Using Triangles
- **What it shows:** The 5×4 Risk Assessment augmented with directional shapes driven by fitness functions: up-triangle = worsening, down-triangle = improving, circle = unchanged, plus a clear legend.
- **How to read:** Check both color/number and triangle direction: Data integrity is worsening across 3 domains while Security and Availability improve in Registration and Checkout.
- **Key insight:** Adding trajectory turns a static risk snapshot into an actionable early-warning dashboard—always include a symbol legend.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-4.svg

```text
Legend: ^ worsening | v improving | o unchanged -> DataIntegrity: 9(o) 6(^) 1(^) 1(^); Security: 6(v) 3(v) 1(o) 1(o)
```

### Figure 22-5 (p. 680, PDF 680) — Example Architecture Diagram for a Risk Storming Session
- **What it shows:** Baseline architecture showing Elastic Load Balancer -> EC2 instances (Nginx web servers + 3 Application services) -> MySQL DB, Redis cache, MongoDB logging, and Push Expansion / iOS / Android push servers.
- **How to read:** Follow request flow top-down from ELB through EC2 app services to data stores and sideways to push servers.
- **Key insight:** Every Risk Storming session starts by distributing one shared, up-to-date architecture diagram so participants inspect the same topology.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-5.svg

```text
ELB -> EC2[Nginx -> 3x App Services] -> {MySQL, Redis, MongoDB} & [Push Expansion / iOS / Android]
```

### Figure 22-6 (p. 684, PDF 684) — Initial Identification of Risk Areas
- **What it shows:** All participants' solo Phase 1 sticky notes placed on Figure 22-5: ELB [3,3,6], Push Expansion Servers [9], MySQL [3,3,3], Redis [9], MongoDB [2,2,2].
- **How to read:** Spot unanimous nodes (MySQL=3, MongoDB=2) versus divergent or single-voice nodes (ELB 3/3/6, Push Expansion 9, Redis 9) that require Phase 2 debate.
- **Key insight:** Posting solo scores simultaneously preserves minority warnings (like crash history or unfamiliar tech) that groupthink would otherwise erase.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-6.svg

```text
Stickies: ELB[3,3,6] | PushExpansion[9] | MySQL[3,3,3] | Redis[9] | MongoDB[2,2,2]
```

### Figure 22-7 (p. 687, PDF 687) — Consensus on Risk Areas
- **What it shows:** Consolidated Phase 2 sticky notes after group debate: ELB [3], Push Expansion Servers [9], MySQL [3], Redis [9], MongoDB [2].
- **How to read:** Compare with Figure 22-6: ELB converged to 3 (clustered), while both single-person 9s (Push Expansion crash history and Devon's unfamiliar Redis) stood at 9.
- **Key insight:** Consensus prioritizes mitigation onto genuine 9-level risks—including team unfamiliarity with a chosen technology.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-7.svg

```text
Consensus: ELB[3] | PushExpansion[9] | MySQL[3] | Redis[9] | MongoDB[2]
```

### Figure 22-8 (p. 690, PDF 690) — High-Level Architecture for a Nurse Hotline Diagnostic System
- **What it shows:** Logan's initial design: Call Accepter/Router, 3 web UIs (Nurse, Admin, Self-service), one clustered Diagnostics API Gateway + Auth, 4 backend services over REST, one Central DB, and 2 external systems.
- **How to read:** Trace how all three user personas pass through one shared API Gateway and how Call Router, Nurse Profile, and Case Management share one Central DB.
- **Key insight:** Even a clean, well-reviewed initial diagram can harbor critical Availability, Elasticity, and HIPAA risks until tested by Risk Storming.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-8.svg

```text
[Nurse/Admin/Self-svc UIs] -> [Single API Gateway] -> {NurseProfile, CaseMgmt, MedRecords, DiagEngine} -> (Central DB) + [Ext MedRec / Ext Diag]
```

### Figure 22-9 (p. 692, PDF 692) — Availability Risk Areas Identified by the Risk Storming Team
- **What it shows:** Pass 1 availability stickies overlaid on Figure 22-8: Central database [6], External medical records exchange [2], External third-party diagnostics engine [9].
- **How to read:** Focus on the three bottom dependencies: clustered services/gateways are resilient, while the single Central DB (6) and unverified external engine (9) threaten uptime.
- **Key insight:** Unknown third-party availability automatically receives a 9 until contractual SLAs are verified.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-9.svg

```text
Availability stickies: Central DB [6] | External Medical Records [2] | External Diagnostics Engine [9]
```

### Figure 22-10 (p. 694, PDF 694) — Mitigating Availability Risks with Separate Databases and SLAs
- **What it shows:** Central DB split into clustered Nurse Profile DB + single-instance Case DB, plus verified SLA annotations (99.9% = 8.77 h/yr and 99.99% = 52.60 min/yr) under the two external systems.
- **How to read:** Check the circled database split (keeping Call Router running even if Case DB fails) and the contractual SLA callouts.
- **Key insight:** Targeted DB splitting + contractual SLA verification mitigates availability without over-engineering non-critical case-note persistence.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-10.svg

```text
Split DB: [Clustered Nurse Profile DB] + [Case DB] | External SLAs: MedRec 99.9% (8.77h/yr) | DiagEngine 99.99% (52.60m/yr)
```

### Figure 22-11 (p. 697, PDF 697) — Architecture Modifications to Address Elasticity Risk
- **What it shows:** API Gateway now communicates with Diagnostics Engine Interface through two async priority channels (Nurse queue & Self-service queue — Ambulance pattern) and offloads surge FAQs to a new Diagnostics Outbreak Cache service.
- **How to read:** Inspect the highlighted right section: outbreak traffic hits cache via REST, while non-outbreak calls queue with nurse priority ahead of the 500 req/s bottleneck.
- **Key insight:** Combining backpressure queues, Ambulance priority separation, and outbreak caching solves elasticity without upgrading the third-party 500 req/s cap.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-11.svg

```text
API Gateway --[Nurse Q | Self-svc Q]--> Diagnostics Engine Interface | API Gateway --{REST}--> Diagnostics Outbreak Cache
```

### Figure 22-12 (p. 700, PDF 700) — Architecture Modifications to Address Security Risk (HIPAA)
- **What it shows:** Final Nurse Hotline architecture replacing the single API Gateway with three clustered gateways—Admin API Gateway, Nurse API Gateway, and Diagnostics API Gateway—so only Nurse UI traffic can ever reach Medical Records Management.
- **How to read:** Trace each UI downward: Admin -> Admin Gateway -> Nurse Profile; Self-service -> Diagnostics Gateway -> Queues/Cache; Nurse -> Nurse Gateway (Case + Medical Records) & Diagnostics Gateway.
- **Key insight:** Isolating API Gateways by user role turns HIPAA compliance into an enforceable structural boundary rather than a single-gateway auth hope.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-22-12.svg

```text
Admin UI -> Admin GW -> NurseProfile | Nurse UI -> Nurse GW -> {CaseMgmt, MedRecords} & Diag GW | Self-svc -> Diag GW -> {Queues, Outbreak Cache}
```
