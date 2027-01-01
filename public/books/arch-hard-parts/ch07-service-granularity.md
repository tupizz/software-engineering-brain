# SAHP Chapter 7: Service Granularity

- **Book:** Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edition:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Pages:** pp. 185–216 (PDF 203–234)
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts/ch07-service-granularity
- **Verification:** 9.5/10 (2027-01-01) · Ledger 27/40 extracted

> **Plain-language summary:** Modularity breaks systems apart; granularity chooses the right SIZE of each part—and is where most distributed architectures succeed or fail. Replace subjective 'single responsibility' arguments with an objective equilibrium between six Granularity Disintegrators (Scope/Cohesion, Code Volatility, Scalability, Fault Tolerance, Security, Planned Extensibility) and four Granularity Integrators (ACID Transactions, Workflow/Choreography, Shared Domain Code, Data Relationships), facilitated with business stakeholders and formalized via ADRs (ADR-05 & ADR-06).

## §7.1 · Modularity vs. Granularity & The Six Granularity Disintegrators (pp. 185–197)

> **Plain idea:** Modularity is breaking a system into parts; granularity is the SIZE of those parts—measured by statements and public entrypoints, not classes or LOC. Because 'single responsibility' is wildly subjective (is Notification 1 service or 3?), apply six objective Granularity Disintegrators—Service Scope/Cohesion, Code Volatility, Scalability/Throughput, Fault Tolerance (+ leftover cohesion naming test), Security, and Planned Extensibility.

Chapter 7 opens (Thursday, October 14, 13:33) with Addison, Austen, and tech lead Taylen clashing with lead architect Logan over how small Sysops Squad services should be. Taylen argues 'micro means small' and cites the Single-Responsibility Principle (SRP); Logan exposes SRP's subjectivity on the spot with Customer Notification (SMS, email, postal letters): Taylen says 3 services, Addison says 1, Austen wants to flip a coin! The authors sharply separate Modularity (breaking systems into parts, Ch. 3) from Granularity (the size of those parts—where most distributed-systems failures actually live, p. 187). Because coding styles skew class counts and LOC, architects measure service granularity using total statements (semicolon- or newline-terminated actions) and number of public interfaces/entrypoints, balancing opposing Granularity Disintegrators vs. Integrators (Figure 7-1).

The SIX Granularity Disintegrators (pp. 188–197): (1) Service Scope and Function: combines cohesion (how tightly operations interrelate, referencing Robert C. Martin's SOLID SRP & LCOM) and component size. Notification (SMS, Email, Postal letter) has strong cohesion—NOT a valid split on scope alone (Figure 7-2)—whereas Customer Service mixing Profile, Preferences, and Website Comments has weak cohesion and splits cleanly into 3 services (Figure 7-3). (2) Code Volatility (volatility-based decomposition): objective VCS change frequency breaks ties—if Postal letter changes weekly while SMS & Email change every ~6 months, split into 2 services (Electronic Notification + Postal Letter Notification, Figure 7-4) to shrink testing scope and deployment risk. (3) Scalability and Throughput: if SMS runs at 220,000/min, Email at 500/min, and Postal letter at 1/min, split into 3 services (Figure 7-5) so quiet code doesn't waste resources or hurt MTTS elasticity.

(4) Fault Tolerance: if Email suffers fatal OOM crashes, isolate Email—AND apply the crucial 'leftover cohesion' naming check (Figure 7-6, p. 194): combining SMS + Postal letter yields terrible names ('Other Notification', 'Non-Email Service', 'SMS-Letter Service'), proving you must split into 3 clean services (SMS, Letter, Email) rather than leaving an uncohesive leftover pair! (5) Security (p. 195): protecting storage (separate PCI schemas) isn't enough if a Customer Profile Service combines basic customer profile maintenance (name, address) with customer credit card maintenance (PCI); split into Profile Service (low security) + Wallet Service handling credit card info (high PCI security, Figure 7-7) to restrict operational access surface. (6) Extensibility: if new contexts are CONFIRMED or planned (Payment adding reward points, store credit, ApplePay, SamsungPay), split by payment method (Credit Card, Gift Card, PayPal — Figure 7-8) so new methods deploy independently; wait to apply this driver until continued extensibility is confirmed, never on pure speculation.

### Principle: Replace Subjective SRP Debates With Objective Disintegration Metrics & the Leftover-Cohesion Test
- **Rule:** Never split a cohesive service on 'single responsibility' opinion alone—justify splits with measurable volatility, throughput divergence, crash isolation, security boundaries, or confirmed extensibility, and verify the remaining pieces still form cohesive, nameable services.
- **Rationale:** Objective metrics (commits/month, req/min, OOM incidents, PCI scope) eliminate bike-shedding while preventing weak 'Non-X' leftover services.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Distinguishes Modularity vs. Granularity (pp. 186–187) and recommends statements + public entrypoints over class count or LOC.
- Demonstrates all 6 Granularity Disintegrators on Notification (SMS, Email, Postal letter), Customer, Profile/Wallet, and Payment examples (Figures 7-1..7-8, pp. 188–197), including exact numbers (6-month vs. weekly churn; 220,000 vs. 500 vs. 1/min; poor leftover names 'Other Notification', 'Non-Email Service', 'SMS-Letter Service').

**What we infer:**
- Notice how the exact same Notification Service produces three DIFFERENT optimal topologies depending on which disintegrator dominates: 1 service (scope alone), 2 services (code volatility), or 3 services (scalability or fault tolerance + leftover cohesion)—proving there is no universal 'right' service size without context.

*The decision matrix below summarizes all 4 Notification Service outcomes directly from Figures 7-2, 7-4, 7-5, and 7-6.*

### Worked Example (Created): One Service, Four Different Granularities: Notification Service Under Different Drivers
- **Scenario:** Determine whether Notification (SMS, Email, Postal letter) should be 1, 2, or 3 services under differing operational realities.
- **Implementation:** Evaluate Scope, Code Volatility, Scalability, and Fault Tolerance sequentially on the exact same domain.

```text
Same Service (SMS, Email, Postal Letter) -> Context Changes Optimal Granularity:
  1. Scope/Cohesion ONLY (Fig. 7-2):   Strong cohesion ("notify customer") -> KEEP 1 SERVICE
  2. Code Volatility (Fig. 7-4):       SMS/Email: 6mo | Letter: weekly     -> SPLIT INTO 2 (Electronic + Postal Letter)
  3. Scalability (Fig. 7-5):           SMS: 220k/m | Email: 500/m | Ltr: 1 -> SPLIT INTO 3 (SMS + Email + Letter)
  4. Fault Tolerance (Fig. 7-6):       Email OOMs; SMS+Letter unnameable!  -> SPLIT INTO 3 (SMS + Letter + Email)
```

- **Outcome:** Demonstrates concretely why 'how big should a microservice be?' can ONLY be answered with measured drivers.

### How to Apply
1. Measure baseline statement count and public entrypoint count for each candidate service.
2. Run git commit-frequency histograms per sub-capability to test Code Volatility objectively.
3. Profile per-capability request throughput, crash/OOM rates, and PCI/PII security tiers.
4. Verify confirmed product roadmap items before invoking Planned Extensibility.
5. Apply the Leftover-Cohesion naming test to every proposed split before moving to Integrator checks.
- **Where to use:** When right-sizing coarse SBA domain services (Ch. 5) into finer microservices or auditing bloated existing services.
- **When NOT to use:** Never apply Disintegrators in a vacuum without checking Section 7.2's four Granularity Integrators.
- **Verification:** Can every resulting service after a split be named clearly without 'Other', 'Misc', or hyphenated 'X-Y' leftovers?

### Trade-Offs & Common Mistakes
- **Fine-Grained Microservices (Disintegrators) vs. Coarser Domain Services?** Finer services improve deployment agility, independent scaling, fault isolation, security isolation, and extensibility—but increase operational overhead, network hops, distributed transactions, and shared-code coordination.
- [Anti-pattern] Splitting every service to minimum LOC because 'micro means small.'
- [Anti-pattern] Creating uncohesive leftover services like 'Non-Email Notification Service' when isolating a single unstable capability.
- [Anti-pattern] Speculatively splitting services for hypothetical future extensibility that is not on the business roadmap.

### Links
- [extends] **arch-hard-parts/ch03-architectural-modularity**: Builds directly on Chapter 3's modularity drivers (maintainability, testability, deployability, scalability, availability) by quantifying service sizing.
- [extends] **fundamentos-arq/ch17-microservices-architecture**: Operationalizes FSA2's microservice granularity guidance with concrete disintegrator metrics and the leftover-cohesion test.

- **Search terms:** modularity vs granularity service scope cohesion LCOM SRP code volatility scalability throughput 220000/min fault tolerance leftover cohesion naming security PCI Wallet Service extensibility Taylen Logan

---

## §7.2 · The Four Granularity Integrators: When to Consolidate Services Back Together (pp. 197–207)

> **Plain idea:** Whenever disintegrators push you to split a service, test four counter-forces that pull services back together: (1) Database Transactions (ACID all-or-nothing), (2) Workflow & Choreography (transitive failure, 5x300ms=1,500ms latency, partial commits), (3) Shared Domain Code (>40% shared business logic, high churn, or unversionable defects), and (4) Data Relationships (mutual cross-table read dependencies forcing chatter on every request).

The FOUR Granularity Integrators (pp. 197–207) provide objective reasons NOT to split (or to merge services back together): (1) Database Transactions (pp. 198–200): splitting Profile Service and Password Service gives great service-level security for atomic ops (Figure 7-9), yet breaks ACID atomicity for combined operations like 'Register a new customer' or 'Unsubscribe' (Figure 7-10)—a crash in Password Service leaves an orphaned committed Profile record requiring fragile compensating logic (Ch. 12). Consolidating into one Profile Service restores a single ACID unit of work (Figure 7-11).

(2) Workflow and Choreography (east-west interservice communication, pp. 200–203): excessive synchronous communication hurts THREE architectural characteristics simultaneously: (a) Fault Tolerance (Figure 7-12)—if A->B->C, A->C, D->E->C, a crash in Service C cascades transitively to ALL 5 services, wiping out any fault-tolerance gain from splitting; (b) Performance & Responsiveness (Figure 7-13)—fetching all customer data across 5 choreographed hops at 300 ms/hop adds 1,500 ms latency alone! Apply the ratio + criticality rule of thumb: if 70% of requests are atomic and 30% require workflow, splitting may be OK UNLESS a latency-critical user-facing request sits inside that 30%; if 70% require workflow, consolidate; (c) Reliability & Data Integrity (Figure 7-14)—Services A, B, and C commit partial customer data before D fails, causing inconsistency.

(3) Shared Code (pp. 203–205): compile-time shared libraries (JAR, GEM, DLL) force coordinated multi-service changes/redeployments when domain code changes (Figure 7-15). Infrastructure libraries (logging, auth, monitoring) are NOT integrators, but THREE shared-code conditions ARE strong integrators: (a) High share of specific domain logic (e.g., >40% of collective codebase shared across 3 customer services); (b) Frequent changes to shared domain code forcing repeated coordinated deploys; and (c) Unversionable defects or mandatory simultaneous business-rule changes. (4) Data Relationships (pp. 205–207): the integrator with the FEWEST trade-offs—because while a monolith migration occasionally requires refactoring how data is organized, in most cases it is not feasible to reorganize database table entity relationships solely for the sake of breaking apart a service (p. 207). Mapping functions to tables (Figure 7-16, Table 7-1: A owns T1,2,4,6; B owns T3 & reads T5; C owns T5 & reads T3) shows that splitting B and C into separate bounded contexts forces back-and-forth chatter on EVERY request (Figure 7-17)—so B and C should stay consolidated.

### Principle: Never Split Services That Share Mandatory ACID Transactions, Heavy Sync Workflows, >40% Domain Code, or Mutual Table Reads
- **Rule:** Build a Function-to-Table ownership matrix (Table 7-1) and measure workflow ratio/latency before approving any fine-grained split—consolidate whenever integrator penalties dominate.
- **Rationale:** Over-splitting turns fast in-process calls and ACID joins into brittle, high-latency distributed mud.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Illustrates Database Transactions integrator on Profile vs. Password registration (Figures 7-9..7-11, pp. 198–200).
- Quantifies Workflow/Choreography damage across Fault Tolerance (Fig. 7-12), Latency (5 hops x 300 ms = 1,500 ms, Fig. 7-13 + 30%/70% ratio & criticality rule), and Data Integrity (Fig. 7-14, pp. 200–203).
- Distinguishes infrastructure vs. domain Shared Code (>40% threshold, frequent changes, unversionable defects, Fig. 7-15, pp. 203–205) and demonstrates Function-to-Table mapping (Fig. 7-16, Table 7-1, Fig. 7-17, pp. 205–207).

**What we infer:**
- Note the printed-book formatting quirk on p. 197 where Shared Code and Data Relationships were concatenated inside the Workflow bullet—yet each gets its own full subsection right below on pp. 203 and 205, confirming 4 distinct integrators (also listed cleanly as 4 rows in Table 7-3).

*The checklist below operationalizes Table 7-1 and the 30%/70% workflow + >40% shared-code heuristics from pp. 202–207.*

### Worked Example (Created): Granularity Integrator Quantitative Audit (Latency, Shared Code & Table 7-1 Matrix)
- **Scenario:** Audit a proposed 5-service customer split before approving implementation.
- **Implementation:** Check ACID atomicity, workflow hop latency (5 x 300ms), shared domain code %, and function-to-table ownership (Table 7-1).

```text
4-Point Granularity Integrator Gate:
  1. ACID Transactions:     Does Register/Unsubscribe require all-or-nothing commit? (Yes -> consolidate!)
  2. Workflow & Latency:    5 hops x 300 ms = 1,500 ms! Check atomic vs. workflow ratio (70/30 rule + SLA criticality).
  3. Shared Domain Code:    >40% shared business code OR high churn OR unversionable defect fixes? (Yes -> consolidate!)
  4. Data Relationships:    Table 7-1 check -> B owns T3 & reads T5; C owns T5 & reads T3 => 100% chatter -> MERGE B+C!
```

- **Outcome:** Catches distributed-monolith traps on paper before writing a single line of microservice boilerplate.

### How to Apply
1. List every multi-entity business workflow requiring strict all-or-nothing atomicity.
2. Count synchronous hops for top user-facing requests and multiply by realistic network+security latency (e.g., 300 ms/hop).
3. Measure % of shared domain code (excluding logging/auth/infra) and how often it changes.
4. Fill out Table 7-1 (Function -> Table owner/access) and merge any functions with mutual cross-table reads on every call.
- **Where to use:** As a mandatory counterbalance check on every proposed microservice split—or when diagnosing slow, chatty existing microservices.
- **When NOT to use:** Do not treat shared infrastructure libraries (logging, telemetry, auth SDKs) as a reason to merge unrelated business domains.
- **Verification:** Have you completed Table 7-1 (Function-to-Table owner/access) for every proposed service split?

### Trade-Offs & Common Mistakes
- **Accept Distributed Sagas/Latency vs. Consolidate Into Coarser Services?** Consolidating eliminates network latency, transitive outages, partial-commit corruption, and shared-domain library coordination, at the cost of larger test/deploy blast radius and coarser scaling.
- [Anti-pattern] Splitting a service for 'fault tolerance' while keeping synchronous chains that turn one crash into a 100% outage (Figure 7-12).
- [Anti-pattern] Treating 70% atomic / 30% workflow as safe to split without checking whether the single most latency-critical checkout/registration flow is inside that 30%.
- [Anti-pattern] Ignoring mutual read dependencies across bounded contexts (Table 7-1), creating permanent ping-pong chatter.

### Links
- [connects] **arch-hard-parts/ch08-reuse-patterns**: Expands the Shared Code integrator into Chapter 8's full analysis of Code Replication, Shared Libraries, Shared Services, and Sidecars.
- [connects] **arch-hard-parts/ch11-managing-distributed-workflows**: Connects Figure 7-13's choreography latency trap to Chapter 11's orchestration vs. choreography workflow trade-offs.

- **Search terms:** granularity integrators ACID transactions Profile Password workflow choreography 300ms 1500ms latency 70/30 rule shared code 40% threshold function-to-table mapping Table 7-1 data relationships

---

## §7.3 · Finding the Right Balance: Trade-Off Statements, ADR-05 (Ticket Assignment) & ADR-06 (Customer Registration) (pp. 208–216)

> **Plain idea:** Turn Tables 7-2 (6 Disintegrators) and 7-3 (4 Integrators) into crisp, business-language trade-off questions for product owners and sponsors—never hide architectural trade-offs behind technical jargon. Both Sysops Squad sagas (Ticket Assignment ADR-05 & Customer Registration ADR-06) show how facilitating trade-offs cleanly combines ARCHITECTURE (keeping 1 consolidated service) with DESIGN (internal namespaces or Tortoise security libraries).

Tables 7-2 and 7-3 summarize all 6 Disintegrators and 4 Integrators into crisp business outcomes (agility, cost/responsiveness, uptime, security access vs. data integrity, workflow reliability/performance, maintainability). Section 7.3 (pp. 208–209) models three exemplary Architect-to-Sponsor trade-off dialogues: (1) Code Volatility vs. ACID Transaction -> Sponsor picks data integrity over slightly faster time-to-market (keep 1 service); (2) ACID Transaction vs. Security -> CIO's security priority wins (split services and mitigate consistency); (3) Payment Extensibility vs. Multi-Payment Checkout Latency -> with only 2–3 new payment types expected over years, Sponsor prioritizes checkout responsiveness (keep 1 service).

In Sysops Squad Saga 1 — Ticket Assignment Granularity (Monday, October 25, 11:08, pp. 209–212, Figure 7-18): Taylen wants to split Ticket Assignment (changing 2–3 times/month via volatility-based decomposition) from Ticket Routing (mobile dispatch + SMS). Skyler argues they are one function. Addison asks one decisive diagnostic question: 'What happens if a ticket can't be routed to the expert?' Answer: 'Another expert is selected!' That exposes a tight synchronous callback loop between Assignment and Routing—one cannot finish without the other, both scale identically, and splitting offers zero fault tolerance. Addison frames the exact trade-off (change isolation vs. performance, error handling, and workflow control), and solves Taylen's code-isolation need via DESIGN rather than architecture: 1 consolidated service containing 3 distinct internal namespaces (assignment, routing, shared code), ratified in complete ADR-05 ('ADR: Consolidated Service for Ticket Assignment and Routing', pp. 211–212).

In Sysops Squad Saga 2 — Customer Registration Granularity (Friday, January 14, 13:15, pp. 212–216, Figure 7-19): four data areas (Profile, Credit Card, Password, Supported Products) spark 3 options—1 consolidated service, 2 services (Skyler's Profile + Customer Secure for PCI/PII), or 4 fine-grained services. Austen facilitates a joint meeting with product owner Parker and security expert Sam. Parker states a non-negotiable business rule: customer registration and unsubscribing MUST be all-or-nothing ('We absolutely cannot have a customer record without a credit card or password record. Ever.'). Sam confirms credit cards and passwords are already tokenized & encrypted in the DB, and agrees to 1 consolidated service once Austen confirms the custom Tortoise security libraries enforce double-check access control at BOTH the API gateway and the service mesh! This teaches the golden distinction between ARCHITECTURE (separately deployed services) and DESIGN (internal security libraries / namespaces), formalized in complete ADR-06 ('ADR: Consolidated Service for Customer-Related Functionality', pp. 215–216).

### Principle: Facilitate Business Trade-Offs & Solve Non-Structural Concerns With Design Instead of Extra Services
- **Rule:** Translate every disintegrator vs. integrator conflict into a clear business trade-off question for stakeholders, and check whether internal design (namespaces, security libraries) can satisfy a secondary driver without splitting the deployment unit.
- **Rationale:** Architecture (separate deployables) carries permanent distributed-systems tax; solving code organization (ADR-05) or endpoint authorization (ADR-06) via design preserves ACID atomicity and low latency.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Summarizes all 6 disintegrators (Table 7-2) and 4 integrators (Table 7-3) and provides 3 verbatim Architect-Sponsor trade-off dialogues (pp. 208–209).
- Chronicles Ticket Assignment Saga (Oct 25, 11:08, Figure 7-18) with Taylen, Skyler, Addison -> 1 service with 3 internal namespaces, documented in ADR-05 (pp. 209–212).
- Chronicles Customer Registration Saga (Jan 14, 13:15, Figure 7-19) with Austen, Parker, Sam -> 1 service with Tortoise security libraries at API gateway + service mesh, explicitly highlighting Design vs. Architecture and documented in ADR-06 (pp. 212–216).

**What we infer:**
- Both Sysops Squad ADRs (ADR-05 and ADR-06) intentionally land on CONSOLIDATED services—a deliberate corrective from the authors showing that disciplined microservice teams say 'keep it as one service' far more often than hype-driven teams assume.

*The blueprint below captures complete ADR-05 (pp. 211–212) and complete ADR-06 (pp. 215–216) faithfully.*

### Worked Example (Created): Complete ADR-05 (Ticket Assignment & Routing) & ADR-06 (Customer Registration)
- **Scenario:** Ratify two high-stakes Sysops Squad granularity decisions balancing volatility/security against synchronous workflows and ACID atomicity.
- **Implementation:** Record Context, Decision rationales, and accepted Consequences for both ADR-05 and ADR-06.

```text
=== ADR-05: Consolidated Service for Ticket Assignment and Routing (pp. 211-212) ===
Context:      Created ticket must be assigned to an expert and routed to their mobile device (1 service vs. 2).
Decision:     Single consolidated Ticket Assignment service (with 3 internal namespaces: assignment, routing, shared).
              (1) Tightly bound synchronous loop (failed route picks another expert); (2) Same scaling/no back-pressure;
              (3) Zero fault-tolerance gain from splitting; (4) Splitting adds workflow perf/reliability issues.
Consequences: Regular assignment algorithm edits (2-3x/mo) require testing & deploying routing too (higher scope/risk).

=== ADR-06: Consolidated Service for Customer-Related Functionality (pp. 215-216) ===
Context:      Customer registration needs Profile, Credit Card, Password & Products (1 vs. 2 vs. 4 services).
Decision:     Single consolidated Customer service: (1) Registration & unsubscribe require atomic ACID unit of work;
              (2) Custom Tortoise security libraries in API gateway + service mesh mitigate PCI/PII access risk.
Consequences: (1) Mandatory Tortoise security library in gateway & mesh; (2) Changes to any of the 4 areas increase
              test scope & deploy risk; (3) All 4 functions must scale as one unit.
```

- **Outcome:** Demonstrates facilitating stakeholder trade-offs cleanly and solving secondary concerns through internal design rather than unnecessary distributed hops.

### How to Apply
1. Map the winning disintegrators (Table 7-2) against the winning integrators (Table 7-3) for each contested service.
2. Draft a one-sentence business trade-off question ('Which matters more for our business: X or Y?') and facilitate—do not dictate—the decision with PO and security/ops stakeholders.
3. Check whether internal design (namespaces, modular packages, security libraries) mitigates the losing side cleanly.
4. Write an ADR capturing Context, Decision, and every accepted Consequence.
- **Where to use:** Every architecture review or design debate where engineers disagree on whether to split or combine services.
- **When NOT to use:** Never let technical 'winning' ('OK, you both win') drive architecture—reframe every debate around objective trade-offs.
- **Verification:** Does your ADR explicitly state both the business trade-off resolved and any design-level mitigation (like namespaces or security libraries)?

### Trade-Offs & Common Mistakes
- **Architectural Isolation (Separate Services) vs. Design Isolation (Namespaces / Security Libraries)?** Design isolation preserves ACID transactions, zero network latency, and simpler ops inside 1 service, while accepting shared scaling and broader regression testing; architectural isolation yields independent deploy/scale boundaries at the cost of distributed transactions and workflow complexity.
- [Anti-pattern] Asking business sponsors technical questions ('Should we use 2PC or Sagas?') instead of business trade-off questions ('Agility vs. all-or-nothing integrity?').
- [Anti-pattern] Splitting a service solely for code readability when internal namespaces solve it with zero network hops.

### Links
- [applies] **fundamentos-arq/ch01-introduction**: Reinforces FSA2's core Law of Software Architecture: everything is a trade-off, and facilitating stakeholder trade-offs beats dictating solutions.

- **Search terms:** Table 7-2 Table 7-3 trade-off statements ADR-05 Ticket Assignment Routing 3 namespaces ADR-06 Customer Registration Tortoise security library API gateway service mesh design vs architecture Parker Sam Taylen Skyler

---

## All 19 Inspected Figures (Original Redraws)

### Figure 7-1 (p. 188, PDF 206) — Service Granularity Depends on a Balance of Disintegrators and Integrators
- **What it shows:** Opposing forces pushing downward (6 Granularity Disintegrators: when to split) and upward (4 Granularity Integrators: when to consolidate) across fine, medium, and coarse services.
- **How to read:** Read top-to-bottom: equilibrium between the two opposing arrows determines right-sized services.
- **Key insight:** Teams routinely fail at microservices by obeying disintegrators while ignoring integrators.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-1.svg

```text
[6 Disintegrators ↓] ---> [Fine | Medium | Coarse Service] <--- [↑ 4 Integrators]
```

### Figure 7-2 (p. 189, PDF 207) — Strong Cohesion Is Not Enough to Justify Disintegration Alone
- **What it shows:** Notification Service handling SMS, Email, and Postal letter already has strong cohesion ('notify customer'), so splitting into 3 services on functionality alone is rejected (red X).
- **How to read:** Note the three red X gates blocking an unjustified split into SMS, Email, and Letter services.
- **Key insight:** 'Single responsibility' is subjective at service level—strong cohesion requires other objective disintegrators before splitting.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-2.svg

```text
[Notification (SMS, Email, Letter)] --✖--> [SMS] [Email] [Letter]  (strong cohesion already)
```

### Figure 7-3 (p. 190, PDF 208) — Weak Cohesion Is a Good Candidate for Disintegration
- **What it shows:** Customer Service mixing Profile, Preferences, and Website Comments has weak cohesion (broad multipurpose scope) and splits cleanly into three single-purpose services (green checkmarks).
- **How to read:** Compare the green checkmarks here against the red Xs in Figure 7-2.
- **Key insight:** When unrelated sub-domains huddle under a vague umbrella noun like 'Customer', scope-and-function disintegration applies cleanly.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-3.svg

```text
[Customer (Profile, Preferences, Comments)] --✓--> [Profile] [Preferences] [Comments]
```

### Figure 7-4 (p. 192, PDF 210) — Code Volatility: Isolating High-Churn Functionality
- **What it shows:** Because Postal letter changes weekly while SMS & Email change every ~6 months, Notification splits cleanly into 2 services: Electronic Notification (SMS + Email) and Postal Letter Notification.
- **How to read:** Trace green low-churn paths (SMS, Email) vs. red weekly-churn path (Postal letter).
- **Key insight:** Volatility-based decomposition uses objective VCS commit history to shrink testing scope and deployment risk.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-4.svg

```text
[Notification] -> [Electronic Notification (SMS+Email: 6mo)] + [Postal Letter (weekly)]
```

### Figure 7-5 (p. 193, PDF 211) — Differing Scalability and Throughput Needs
- **What it shows:** Throughput metrics—SMS 220,000/min, Email 500/min, Postal letter 1/min—justify splitting Notification into 3 independently scaled services to lower cost and improve MTTS elasticity.
- **How to read:** Compare the 220,000x throughput spread between SMS and Postal letter.
- **Key insight:** Extreme throughput divergence forces unnecessary scaling of quiet features unless split into independent deployment units.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-5.svg

```text
[Notification] -> [SMS: 220k/min] + [Email: 500/min] + [Letter: 1/min]
```

### Figure 7-6 (p. 194, PDF 212) — Fault Tolerance & Checking 'Leftover' Cohesion
- **What it shows:** Email's fatal OOM crashes pull Email out—and because 'SMS + Postal letter' has weak leftover cohesion (unnameable!), Notification splits into 3 clean services: SMS, Letter, and Email.
- **How to read:** Notice SMS and Letter stay green ('Rarely fails') while Email is isolated in red ('Always fails').
- **Key insight:** Whenever extracting one failing function, ALWAYS test whether the leftover combination still has strong cohesion and a clear name.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-6.svg

```text
[Notification] -> [SMS (stable)] + [Letter (stable)] + [Email (OOM isolated)]
```

### Figure 7-7 (p. 195, PDF 213) — Security & Data Access as a Disintegration Driver
- **What it shows:** Separates low-security Profile info from high-security PCI Credit card info by splitting Profile Service into Profile Service + Wallet Service.
- **How to read:** Contrast green low-security Profile Service against red PCI-scoped Wallet Service.
- **Key insight:** Securing storage alone isn't enough—separating high-sensitivity operations into dedicated services restricts attack surface at the service boundary.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-7.svg

```text
[Profile Service] -> [Profile Service (low sec)] + [Wallet Service (high PCI sec)]
```

### Figure 7-8 (p. 197, PDF 215) — Planned Extensibility as a Disintegration Driver
- **What it shows:** Breaks Payment Service into Credit Card, Gift Card, and PayPal services so planned future methods (reward points, store credit, ApplePay, SamsungPay) deploy independently.
- **How to read:** Observe dashed future payment method slots becoming standalone future services without touching existing ones.
- **Key insight:** Apply extensibility ONLY when new contexts are confirmed or planned—avoid speculative splitting on vague guesses.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-8.svg

```text
[Payment] -> [Credit Card] [Gift Card] [PayPal] + [Future Payment Services...]
```

### Figure 7-9 (p. 198, PDF 216) — Separate Services With Atomic Operations (Better Security)
- **What it shows:** Independent Profile Service and Password Service isolate atomic profile reads/updates from password resets and lookups at the service boundary.
- **How to read:** Trace the two parallel vertical flows touching completely separate tables.
- **Key insight:** For purely atomic single-service requests, separating sensitive services works cleanly.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-9.svg

```text
[Profile ops -> Profile Svc -> Profile tbl]  |  [Pwd ops -> Password Svc -> Pwd tbl]
```

### Figure 7-10 (p. 199, PDF 217) — Separate Services Break ACID on Combined Operations
- **What it shows:** 'Register a new customer' writes profile data, commits, then calls Password Service remotely—losing single-unit ACID rollback if Password Service fails.
- **How to read:** Spot the red remote arrow passing {pwd info} between two independent DB commits.
- **Key insight:** Combined all-or-nothing operations (register, unsubscribe) turn ACID transactions into a strong Granularity Integrator.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-10.svg

```text
Register -> [Profile Svc -> commit] --{pwd}--> [Password Svc -> commit/FAIL!] (No ACID)
```

### Figure 7-11 (p. 200, PDF 218) — A Single Service Supports ACID Database Transactions
- **What it shows:** Consolidating Profile and Password maintenance into one Profile Service restores a single atomic ACID transaction across both tables.
- **How to read:** Notice both tables now sit inside one green consolidated service boundary.
- **Key insight:** When business rules strictly demand all-or-nothing atomicity, consolidating services avoids fragile compensating sagas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-11.svg

```text
Register -> [Consolidated Profile Svc -> Profile tbl + Pwd tbl (1 ACID tx)]
```

### Figure 7-12 (p. 201, PDF 219) — Too Much Workflow Impacts Fault Tolerance
- **What it shows:** Synchronous choreography chain (A->B->C, A->C, D->E->C) creates transitive dependencies on Service C—so a crash in C cascades to ALL five services.
- **How to read:** Trace every red arrow converging directly or transitively on the crossed-out Service C.
- **Key insight:** Splitting services for fault tolerance achieves ZERO fault tolerance if they still synchronously depend on each other.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-12.svg

```text
[A!] -> [B!] -> [C ✖] <- [E!] <- [D!]  (transitive failure knocks out all 5)
```

### Figure 7-13 (p. 202, PDF 220) — Too Much Workflow Impacts Performance and Responsiveness
- **What it shows:** Retrieving all customer data across 5 choreographed services takes 5 hops (A->B->C->E->D->A); at 300 ms network/security latency per hop, latency spikes to 1,500 ms.
- **How to read:** Follow numbered amber badges 1 through 5 summing to 1,500 ms before even adding processing time.
- **Key insight:** Weigh workflow ratio (e.g., 30% workflow vs. 70% atomic) AND latency criticality of user-facing requests before splitting.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-13.svg

```text
Get Customer -> A -(1)-> B -(2)-> C -(3)-> E -(4)-> D -(5)-> A  [5 x 300ms = 1,500ms!]
```

### Figure 7-14 (p. 203, PDF 221) — Too Much Workflow Impacts Reliability and Data Integrity
- **What it shows:** Adding a new customer across 5 services commits data in A, B, and C (green checks) before Service D fails (red X), leaving half-created customer state.
- **How to read:** Spot the three committed DBs on the left vs. the failed Service D on the right.
- **Key insight:** Partial multi-service commits require messy compensating transactions or state-machine restarts (Ch. 12) unless services are consolidated.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-14.svg

```text
Add Customer: A(✓) -> B(✓) -> C(✓) -> D(✖ ERROR!) -> E (corrupt partial state)
```

### Figure 7-15 (p. 204, PDF 222) — A Change in Shared Code Requires Coordinated Change to All Services
- **What it shows:** Five services bound at compile time to a Shared Library containing domain logic must all be rebuilt, tested, and deployed together when a breaking/unversionable change occurs (red triangles).
- **How to read:** Match the red triangle inside Shared Library to all five services above it.
- **Key insight:** High shared domain code (>40%), frequent shared-code changes, or unversionable business-rule defects act as strong Granularity Integrators (unlike infrastructure logging/auth libs).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-15.svg

```text
[A ▲] [B ▲] [C ▲] [D ▲] [E ▲] ---> [Shared Domain Library ▲]
```

### Figure 7-16 (p. 206, PDF 224) — Database Table Relationships of a Consolidated Service
- **What it shows:** Consolidated service housing Functions A, B, and C over Tables 1–6: solid green write ownership (A->1,2,4,6; B->3; C->5) and dashed amber cross-reads (B reads 5; C reads 3) matching Table 7-1.
- **How to read:** Verify solid green arrows (owner) vs. dashed amber arrows (access) against every cell of Table 7-1.
- **Key insight:** Function-to-table ownership mapping immediately exposes mutual read dependencies hidden inside a monolith.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-16.svg

```text
A owns T1,2,4,6 | B owns T3 & reads T5 | C owns T5 & reads T3
```

### Figure 7-17 (p. 207, PDF 225) — Database Table Relationships Impact Service Granularity
- **What it shows:** Splitting A, B, and C forces Service B (Table 3) and Service C (Table 5) to chat back and forth on EVERY request due to bounded-context isolation—arguing strongly to consolidate B + C.
- **How to read:** Compare the crossed dashed read arrows at top with the bidirectional red chatter arrows at bottom.
- **Key insight:** Data Relationships is the integrator with the fewest trade-offs: if two services require each other's tables on every request, merge them.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-17.svg

```text
[A: T1,2,4,6] | [B: T3] <==chat every req==> [C: T5]  ==> Consolidate B + C!
```

### Figure 7-18 (p. 210, PDF 228) — Options for Ticket Assignment and Routing (ADR-05)
- **What it shows:** Contrasts 1 consolidated Ticket Assignment service (Assign + Route inside, CHOSEN with 3 internal namespaces) against 2 separate services with a synchronous retry loop.
- **How to read:** Compare the green chosen single service at top against the split pair linked by an amber sync arrow below.
- **Key insight:** When two activities are tightly bound synchronously with retry callbacks, keep 1 service and use internal namespaces (design) to isolate volatile code.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-18.svg

```text
CHOSEN: [Ticket Assignment (Assign + Route, 3 namespaces)]  vs.  [Assign] --sync--> [Route]
```

### Figure 7-19 (p. 213, PDF 231) — Options for Customer Registration Granularity (ADR-06)
- **What it shows:** Compares 3 options: 1 consolidated Customer Registration service (CHOSEN + Tortoise security), 2 services (Skyler's Profile + Customer Secure), and 4 fine-grained services.
- **How to read:** Scan top to bottom across 1 service (ACID intact), 2 services (1 remote hop), and 4 services (3 remote hops).
- **Key insight:** Shows Architecture vs. Design: Parker's mandatory all-or-nothing ACID registration kept 1 service (architecture), while Tortoise security libraries in API + mesh satisfied Sam's PCI/PII control (design).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-7-19.svg

```text
CHOSEN: [Customer Registration (4 modules + Tortoise)] vs. [Profile -> Secure] vs. [4 services]
```
