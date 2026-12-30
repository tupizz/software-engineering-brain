# Reference Chapters for `service-granularity-tradeoffs`

## Ch. 7: Service Granularity

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** I · Pulling Things Apart
- **Pages:** pp. 185–216 (PDF pp. 203–234)
- **Focus:** Disintegrators vs. Integrators
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#service-granularity

> **Core idea:** Modularity is breaking a system apart; granularity is choosing the right size of each piece—and 'single responsibility' is far too subjective to decide alone. Finding optimal service size requires balancing six Granularity Disintegrators against four Granularity Integrators and negotiating the resulting trade-off statements directly with business stakeholders.

### Section-by-Section Map

- **7.1 · Modularity vs. Granularity & Objective Size Signals:** Most distributed-system pain stems from wrong granularity, not modularity. Because 'micro' and the Single Responsibility Principle invite endless opinion wars (is Notification 1 service or 3 services for SMS/Email/Letter?), architects measure size via code statements and public entrypoints—and ground every split/merge debate in Disintegrators vs. Integrators (Figure 7-1).
  - Not every part of a distributed architecture needs to be a tiny microservice.
  - Never split solely on subjective interpretations of 'single responsibility.'
  - Equilibrium between disintegrators and integrators determines right-sized granularity.
- **7.2 · The Six Granularity Disintegrators (When to Break Apart):** Six forces push toward smaller services: (1) Service Scope & Function—weak cohesion / doing unrelated things (Customer Profile + Preferences + Comments); (2) Code Volatility (volatility-based decomposition)—isolating high-churn areas (e.g., Postal Letter changing weekly vs. SMS/Email every 6 months); (3) Scalability & Throughput—extreme load divergence (SMS 220k/min vs. Email 500/min vs. Letter 1/min); (4) Fault Tolerance—isolating crash-prone modules (e.g., OOM in Email) while checking 'leftover cohesion' so you don't create awkward 'Non-Email' services; (5) Security—restricting access paths to PCI/PII operations like credit cards separately from basic profile reads; (6) Extensibility—isolating planned, recurring additions like new payment methods (ApplePay, Reward Points) once an expansion pattern is confirmed.
  - Always check 'leftover cohesion': if the remaining combined service is impossible to name cleanly ('SMS-Letter Service'), split cleanly into 3 cohesive services.
  - Verify volatility and throughput from version-control logs and production telemetry rather than guessing.
  - Apply Extensibility only when ongoing contextual additions are confirmed, not speculative.
- **7.3 · The Four Granularity Integrators (When to Keep Together):** Four forces pull services back together: (1) Database Transactions—when an atomic ACID unit of work is mandatory (e.g., Profile + Password creation/deletion without orphan records); (2) Workflow & Choreography—excessive synchronous east-west calls ruin fault tolerance (transitive SPOF), latency (5 hops x 300ms = 1,500ms), and partial-commit integrity (keep separate if ~70% atomic / 30% non-critical workflow; consolidate if reversed or latency-critical); (3) Shared Code—when >40% of domain code is shared, changes frequently, or bug fixes cannot be versioned independently; (4) Data Relationships—the strongest integrator with the fewest workarounds: when split services constantly cross-read each other's owned tables (Service B needs Table 5, Service C needs Table 3), consolidate them.
  - Data Relationships is the hardest integrator to bypass because reorganizing entity relationships solely to split services is rarely viable.
  - If split services must synchronously talk to each other on every call, splitting buys you ZERO fault tolerance.
  - Cross-cutting infra shared code (logging, auth) is NOT a granularity integrator; high-churn shared domain code IS.
- **7.4 · Sysops Squad Sagas: Ticket Assignment & Customer Registration Granularity:** Two rich negotiation stories demonstrate trade-off facilitation in action. First, Ticket Assignment (changes 2–3x/month) vs. Ticket Routing (stable): because failed routing forces immediate reassignment in a tight synchronous loop with identical scale, Addison consolidates them into 1 service with 3 clean internal namespaces (assignment, routing, shared)—resolving volatility via internal modularity. Second, Customer Registration (Profile, Credit Card, Password, Products): Parker insists on strict all-or-nothing ACID registration while Security (Sam) wants isolated access to PCI/password ops. Austen facilitates a design-vs-architecture compromise: keep 1 consolidated Customer Service for ACID transactions, and satisfy security via double-check Tortoise security libraries in both API Gateway and Service Mesh.
  - Phrase trade-offs as clear business questions ('Which matters more here: ACID integrity or isolated PCI deployment?').
  - Sometimes a design-level control (internal namespaces, API/mesh security libraries) mitigates a disintegrator so you can preserve an essential integrator.

### Theoretical Foundation

The most destructive myth in microservices adoption is that 'smaller is always better'—invoking Robert Martin's Single Responsibility Principle without objective metrics. Because responsibility scope is inherently fractal (notifying customers vs. sending SMS vs. formatting SMS headers), opinion-driven splitting creates nanoservices crippled by distributed transactions, cascading timeouts, and 1.5-second multi-hop latencies. Granularity must therefore be treated as a force-equilibrium problem between six Disintegrators (scope/function, code volatility, scalability/throughput, fault tolerance, security, extensibility) and four Integrators (database transactions, workflow/choreography, shared domain code, data relationships).

Crucially, architects must inspect hidden interactions between forces. Splitting a service for Fault Tolerance fails completely if the resulting pieces remain synchronously coupled via Workflow. Splitting for Fault Tolerance on a single unstable capability (e.g., Email) can also destroy cohesion in the leftover bundle ('SMS + Postal Letter'), forcing a cleaner 3-way split. Conversely, Data Relationships act as architectural gravity: if Service B and Service C constantly require cross-reads of each other's owned tables, splitting them simply trades cheap local SQL joins for fragile bidirectional network chatter.

Resolving deadlocks between strong disintegrators and strong integrators is an architect's highest-leverage facilitation skill. By framing concise trade-off statements for business sponsors and security leads—and knowing when design-level mitigations (such as internal component namespaces or gateway+mesh security libraries) satisfy a concern without paying for a network split—architects avoid dogmatism and arrive at defensible, right-sized service boundaries.

### Principles & Heuristics

- **Balance Disintegrators Against Integrators Before Splitting:** Require at least one quantified Disintegrator (volatility, throughput, fault isolation, security, confirmed extensibility) to outweigh all four Integrators before splitting any service. *(Prevents subjective SRP nanoservices that destroy ACID transactions, latency, and fault tolerance.)*
- **Check Leftover Cohesion & Design-Level Mitigations:** Whenever extracting a piece, verify the remaining service still has a crisp cohesive name; whenever an integrator blocks splitting, check if internal namespaces or security libraries mitigate the disintegrator. *(Avoids incoherent 'Other/Misc' services and lets teams preserve critical ACID/workflow integrity without ignoring volatility or security.)*

### Inspected Diagrams & Visual Models

#### Figure 7-1 (p. 206) — Service Granularity Balance: Disintegrators vs. Integrators

- **What it shows:** A two-column opposing force diagram (PDF p. 206) pitting the 6 Granularity Disintegrators on the left (pushing toward smaller services) against the 4 Granularity Integrators on the right (pulling back into larger consolidated services).
- **Key insight:** Optimal service size is never fixed—it sits at the exact equilibrium point where disintegrator gains stop outweighing integrator penalties for that specific domain.

```text
  DISINTEGRATORS (Break Apart ->)         INTEGRATORS (<- Put Back Together)
  +-----------------------------+         +--------------------------------+
  | 1. Service Scope & Function |         | 1. Database Transactions (ACID)|
  | 2. Code Volatility          |   <=>   | 2. Workflow & Choreography     |
  | 3. Scalability & Throughput |  TRADE  | 3. Shared Domain Code (>40%)   |
  | 4. Fault Tolerance          |   OFF   | 4. Data Relationships (joins)  |
  | 5. Security Access          |         +--------------------------------+
  | 6. Confirmed Extensibility  |
  +-----------------------------+
```

### Worked Practical Examples

#### Stakeholder Trade-Off Matrix for Customer Registration Granularity

- **Scenario:** Developers debate splitting Customer Registration (Profile, Credit Card, Password, Products) into 1 service, 2 services (Profile + Secure), or 4 services.
- **Implementation:** Map the forces explicitly with Product Owner (Parker) and Security (Sam): Disintegrator = PCI/PII access isolation; Integrator = non-negotiable ACID all-or-nothing registration/unsubscribe. Resolve with 1 consolidated service + Tortoise double-check security libraries at API Gateway & Service Mesh, captured in an ADR.

```text
GRANULARITY TRADE-OFF STATEMENT (Facilitating PO + Security)
  Question: "Splitting Customer into Profile + Secure isolates PCI/password endpoints,
             but breaks all-or-nothing ACID registration/unsubscribe. Which dominates?"
  PO Verdict:       "Zero orphaned customer records without payment/password—ever." (ACID wins)
  Security Verdict: "If Tortoise enforces authz at BOTH API Gateway & Service Mesh + DB
                     encryption/tokenization, 1 service is acceptable."

RESULTING ARCHITECTURE (1 Consolidated Customer Service):
  [API Gateway + Tortoise] --> [Service Mesh + Tortoise] --> [Customer Service]
                                                              ├── .profile
                                                              ├── .payment (tokenized)
                                                              ├── .security (encrypted)
                                                              └── .products
                                                                    |
                                                             [ACID Customer DB]
```

- **Outcome:** Eliminates fragile 4-service registration sagas while meeting strict PCI/PII access controls through design-level defense in depth.

### How to Apply

1. Measure baseline statements, public entrypoints, git commit volatility, per-operation throughput, and table read/write matrices for the candidate domain service.
2. Score all 6 Granularity Disintegrators with concrete data (never gut feelings).
3. Score all 4 Granularity Integrators—paying special attention to ACID boundaries, % of multi-service workflow requests, shared domain code %, and cross-table read loops.
4. Formulate a crisp 2-sentence trade-off statement pitting the strongest Disintegrator against the strongest Integrator.
5. Facilitate a decision with Product Owner / Security / Ops, explore design-level mitigations, and record the final granularity boundary in an ADR.

- **Where to use:** Deciding whether to decompose a coarse-grained domain service into finer microservices or consolidate chatty/fragile microservices back into a coarser service.
- **When to avoid:** Avoid endlessly re-splitting services purely for ideological purity ('every table gets a microservice') when telemetry shows uniform scale, low volatility, and tight transactional workflows.
- **Verification check:** Every service split or merge is backed by an ADR naming the decisive Disintegrator(s) and Integrator(s), with >=70% atomic requests or explicit async decoupling for workflows.

### Engineering Trade-Offs

- **Volatility Isolation vs. Tight Synchronous Workflow (Ticket Assignment & Routing)** Splitting volatile assignment algorithms from stable routing shrinks deployment scope for algorithm tweaks, but forces tight synchronous retry loops whenever routing fails—degrading performance, error handling, and fault tolerance. Consolidating with separate internal namespaces yields the least worst trade-off.
- **Architectural Security Isolation vs. ACID Transactionality (Customer Registration)** Dedicated PCI/password services isolate access at the network boundary, but sacrifice single-unit ACID registration. A consolidated service preserves ACID guarantees and relies on layered design controls (encryption, tokenization, gateway + service mesh authorization).

### Granularity Disintegrators vs. Granularity Integrators Decision Guide

| Force Type | Driver | Diagnostic Question / Threshold | Architectural Signal |
| --- | --- | --- | --- |
| Disintegrator | Service Scope & Function | Is cohesion weak or statement/entrypoint count huge? | Split unrelated sub-domains (verify leftover cohesion) |
| Disintegrator | Code Volatility | Does one area change weekly while peers change every 6 months? | Isolate volatile code to reduce testing & deploy risk |
| Disintegrator | Scalability & Throughput | Do functions differ by orders of magnitude (e.g., 220k vs. 1/min)? | Split to avoid over-scaling idle code and improve MTTS |
| Disintegrator | Fault Tolerance | Does one crash-prone capability kill critical operations? | Split (if callers are async) so faults stay contained |
| Disintegrator | Security | Do PCI/PII endpoints need stricter access isolation? | Split OR mitigate via Gateway + Mesh security libraries |
| Disintegrator | Extensibility | Is a pattern of new contexts (e.g., payment types) confirmed? | Split per pluggable context to avoid retesting existing ones |
| Integrator | Database Transactions | Is an atomic all-or-nothing ACID unit of work mandatory? | Keep consolidated to avoid error-prone compensating sagas |
| Integrator | Workflow & Choreography | Do >30% (or latency-critical) requests require multi-hop chatter? | Consolidate to restore latency, integrity & fault tolerance |
| Integrator | Shared Domain Code | Is >40% domain code shared, high-churn, or unversionable? | Consolidate to avoid lockstep multi-service redeployments |
| Integrator | Data Relationships | Do split services constantly cross-read each other's owned tables? | Consolidate—strongest integrator with fewest workarounds |

### Anti-Patterns & AI-Era Traps

- Microservices Dogmatism ('Micro Means Small'): Breaking every entity or verb into its own service based solely on subjective SRP.
- Awkward Residual Services: Extracting one failing module (Email) and leaving behind an incoherent 'Non-Email / SMS-Letter Service'.
- Speculative Extensibility Splitting: Pre-splitting services for hypothetical future variants that never materialize.
- LLM Trap — Entity-Per-Microservice Generation: When asked to design a microservices architecture from a PRD, LLMs reflexively map every noun/table (User, Profile, Address, Preference, Billing) to its own service, ignoring ACID registration boundaries and bidirectional data relationships.

### Big-Picture Connections

- **philosophy-design** (Deep Modules vs. Over-Fragmented Shallow Modules): Ousterhout warns that splitting classes too finely multiplies interface complexity; SAHP proves the exact same principle at distributed service granularity via Integrators.
- **fundamentos-arq** (Microservices Granularity & Bounded Contexts): Deepens FSA2's Microservices chapter by providing the full 6-vs-4 analytical rubric and stakeholder trade-off phrasing.

