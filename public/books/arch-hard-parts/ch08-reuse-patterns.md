# SAHP Chapter 8: Reuse Patterns

- **Book:** Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edition:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Pages:** pp. 219–248 (PDF 237–266)
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts/ch08-reuse-patterns
- **Verification:** 9.5/10 (2027-01-01) · Ledger 32/47 extracted

> **Plain-language summary:** Code reuse in distributed architectures demands deliberate trade-off choices across four patterns—Code Replication (static zero-logic markers only), Shared Library (functionally partitioned, always versioned, never LATEST, best for homogeneous low/moderate churn), Shared Service (composition-based runtime reuse for polyglot or high-volatility logic, trading latency/scaling/SPOF/runtime risk), and Sidecars + Service Mesh (orthogonal operational coupling ONLY, never domain entities). Ultimately, reuse is derived via abstraction but operationalized by SLOW RATE OF CHANGE.

## §8.1 · Code Replication & Shared Libraries: Granularity, Versioning & the Ninth Fallacy (pp. 219–227)

> **Plain idea:** In distributed systems, reuse is no longer a free import (Figure 8-1). Code Replication works ONLY for tiny static marker code (like @ServiceEntrypoint in Ex. 8-1/8-2) or tactical-forking migration utilities (Table 8-1); for most homogeneous, low-to-moderate churn code, choose functionally partitioned, ALWAYS-versioned Shared Libraries—never use LATEST and never ignore deprecation communication ('the ninth fallacy: versioning is simple', Table 8-2).

Chapter 8 opens (Wednesday, February 2, 15:15) with Skyler, Sydney, and Taylen arguing loudly over whether Sysops Squad's shared code belongs in one giant DLL, multiple fine-grained DLLs, or a separate shared authorization service—until Addison steps in to guide structured trade-off analysis. Counter-DRY slogans like 'reuse is abuse!', 'share nothing!', and WET ('Write every time' / 'Write everything twice') warn against blind coupling, yet four concrete reuse patterns cover every real distributed need: Code Replication, Shared Library, Shared Service, and Sidecars/Service Mesh.

Pattern 1 — Code Replication (pp. 221–223, Figure 8-2, Table 8-1): copies shared code directly into each service repository, preserving bounded contexts and zero code sharing at the severe cost of inconsistent copies, painful bug fixes, and zero versioning. Valid ONLY for (a) bug-free, completely static one-off marker annotations/attributes—illustrated by Java @ServiceEntrypoint (Example 8-1, citing Kevlin Henney & Trisha Gee's 97 Things Every Java Programmer Should Know Ch. 89) and C# [ServiceEntrypoint] (Example 8-2)—or (b) tactical-forking a legacy Utility.cs across services during monolith migration so each service trims and evolves its own copy.

Pattern 2 — Shared Library (pp. 223–227, Figures 8-3..8-5, Table 8-2): external compile-time artifact (JAR, DLL, GEM) offering zero runtime latency, zero remote SPOF, and compile-time safety, governed by two core trade-offs: (1) Granularity (Dependency Management vs. Change Control): one coarse-grained SharedStuff.jar keeps dependency wiring trivial but forces ALL 5 services to retest/redeploy whenever C7 changes (Figure 8-4); fine-grained functionally partitioned libraries isolate C7 strictly to Services D & E (Figure 8-5) at the cost of a denser dependency matrix that quickly resembles a 'big ball of distributed mud' or 'distributed monolith' (p. 225; imagine 200 services x 40 libraries). Authors advise favoring CHANGE CONTROL—carve out static areas (formatters, security) into smaller functionally partitioned libraries! (2) Versioning ('the ninth fallacy of distributed computing: versioning is simple', p. 226): ALWAYS version libraries (e.g., Validation.jar v1.5 lets 1 service adopt immediately while 9 keep running), manage communication (even with JFrog Artifactory!), choose Custom Deprecation (2–3 versions for slow Security.jar vs. 10 versions for weekly Calculators.jar) over Global Deprecation (fixed 4 versions causes significant churn—'the constant retesting and redeploying of services', p. 226), remember severe defects invalidate all deprecation policies, and NEVER pin LATEST (breaks emergency hotfixes!).

### Principle: Favor Functionally Partitioned, Versioned Shared Libraries Over Monolithic JARs or LATEST Pins
- **Rule:** Reserve Code Replication strictly for zero-logic static markers; for homogeneous shared code with low-to-moderate churn, use functionally partitioned shared libraries with explicit pinned versions and per-library custom deprecation windows.
- **Rationale:** Fine-grained versioned libraries preserve zero-latency compile-time safety while preventing a single volatile class from forcing ecosystem-wide redeploys.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Introduces WET vs. DRY and the 4 reuse patterns (pp. 220–221, Figure 8-1).
- Provides Code Replication Java & C# marker examples (Examples 8-1 & 8-2, p. 222) and full trade-off Table 8-1 (p. 223).
- Analyzes Shared Library coarse vs. fine granularity (Figures 8-3..8-5), coins the 'ninth fallacy of distributed computing: versioning is simple', compares Custom vs. Global deprecation (Security.jar 2–3 vs. Calculators.jar 10 vs. global 4), bans LATEST, and gives full trade-off Table 8-2 (pp. 223–227).

**What we infer:**
- Combining CI dependency-pin checks (blocking LATEST/SNAPSHOT) with per-library deprecation calendars turns 'the ninth fallacy' into manageable operational hygiene.

*The code blueprint below reproduces Examples 8-1 and 8-2 verbatim from p. 222 alongside the custom deprecation policy contrast from p. 226.*

### Worked Example (Created): Static Marker Replication (Examples 8-1 & 8-2) & Custom Shared Library Deprecation Policy
- **Scenario:** Tag service entrypoints via code replication without creating a micro-library, and govern shared library versions across fast- and slow-changing modules.
- **Implementation:** Replicate empty marker annotations (Ex. 8-1/8-2) and apply custom version retention windows by change rate rather than a global 4-version cap.

```text
// Example 8-1 (Java, p. 222) — zero logic -> safe to replicate!
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
public @interface ServiceEntrypoint {}

// Example 8-2 (C#, p. 222) — zero logic -> safe to replicate!
[AttributeUsage(AttributeTargets.Class)]
class ServiceEntrypoint : Attribute {}

# Shared Library Versioning Policy (pp. 225-227):
#   - Partition by stability: Security.jar (slow -> keep 2-3 versions) vs. Calculators.jar (weekly -> keep 10 versions)
#   - NEVER pin LATEST (breaks emergency production hotfixes!)
#   - Alert impacted teams explicitly on release (do not rely passively on Artifactory)
```

- **Outcome:** Avoids over-packaging trivial markers while protecting team velocity against shared-library upgrade churn.

### How to Apply
1. Use Code Replication ONLY for zero-logic annotations/attributes or one-time monolith-migration tactical forks.
2. Split shared libraries along functional/stability boundaries (formatters, security, calculators) rather than one SharedStuff.jar.
3. Enforce explicit semantic version pinning in build scripts (CI-reject LATEST).
4. Define per-library custom deprecation windows matched to each library's commit cadence and communicate releases to consuming teams.
- **Where to use:** Homogeneous technology stacks (all Java, all .NET, etc.) with low-to-moderate rate of change on shared code.
- **When NOT to use:** Polyglot environments (Java + Python + Go + Node) where shared libraries force re-implementing logic in every language, or extremely high-churn code.
- **Verification:** Do zero production service builds reference LATEST, and is every shared library scoped to a single cohesive functional capability?

### Trade-Offs & Common Mistakes
- **Coarse-Grained vs. Fine-Grained Shared Libraries?** Coarse libraries minimize dependency wiring but maximize blast radius and retesting churn on every change; fine-grained libraries isolate blast radius at the cost of managing more library versions and matrices (authors favor fine-grained change control).
- [Anti-pattern] Pinning shared libraries to LATEST, breaking urgent production hotfixes with unverified transitive changes.
- [Anti-pattern] Dumping all shared classes into one SharedStuff.jar / Common.dll.
- [Anti-pattern] Applying a single global deprecation cap (e.g., 4 versions) to both yearly security libs and weekly calculator libs.

### Links
- [extends] **pragmatic-programmer/ch02-a-pragmatic-approach**: Refines DRY in distributed systems by showing when strategic duplication (WET / replication) beats premature coupling.

- **Search terms:** code replication WET DRY ServiceEntrypoint Example 8-1 Example 8-2 shared library coarse fine granularity ninth fallacy versioning custom global deprecation LATEST JFrog Artifactory Table 8-1 Table 8-2

---

## §8.2 · Shared Service Pattern: Runtime Reuse Trade-Offs vs. Shared Libraries (pp. 228–234)

> **Plain idea:** A Shared Service exposes common functionality across the network at runtime (requiring composition, never inheritance)—eliminating polyglot duplication and caller redeploys for volatile logic, but introducing four severe operational costs absent from shared libraries: live runtime breakage risk & complex URI/protocol versioning (Example 8-3), network/security latency, coupled scaling, and fault-tolerance outage exposure (Table 8-3).

The Shared Service pattern (Figure 8-6, pp. 228–234) places shared functionality into a separately deployed runtime service—requiring architectural composition rather than inheritance (citing Thoughtworks & Martin Fowler). It shines in polyglot environments (eliminating multi-language library duplication) and for highly volatile shared logic where redeploying dozens of callers would crush agility.

However, switching from compile-time libraries to runtime shared services creates four concrete architectural penalties illustrated directly against shared libraries in Figures 8-7 through 8-11: (1) Change Risk & Runtime Versioning (Figures 8-7 & 8-8): deploying a change once updates every caller without redeploying them, BUT any bug breaks all callers live in production! API endpoint versioning (Example 8-3: app/1.0/discountcalc -> app/1.4/discountcalc) forces caller config changes anyway, makes deciding when to bump versions subjective (error message tweak vs. formula change?), and breaks down when callers mix REST, gRPC, and async messaging. (2) Performance / Latency (Figure 8-9): every invocation pays network + security hop latency (mitigated partially via gRPC or async request/reply queues with correlation IDs, citing Mark Richards's Java Message Service 2e). (3) Scalability (Figure 8-10): whenever caller services autoscale under load, the shared service must scale in lockstep. (4) Fault Tolerance (Figure 8-11): if the shared service crashes, every dependent service becomes nonoperational.

Table 8-3 summarizes all 4 Advantages (high volatility, zero polyglot duplication, preserves bounded context, no static code sharing) against all 5 Disadvantages (hard versioning, latency, fault tolerance/availability risk, scalability bottleneck, runtime change risk). Use Shared Services primarily for highly polyglot ecosystems or high-volatility capabilities—never by default on stable homogeneous code.

### Principle: Pay Shared-Service Runtime Overhead Only for Polyglot Stacks or Truly High-Volatility Logic
- **Rule:** Before wrapping shared code in a remote Shared Service, verify in VCS history that change frequency is genuinely high OR that heterogeneous languages make compiled libraries impractical.
- **Rationale:** If shared code rarely changes in a homogeneous stack, a Shared Service pays latency, SPOF, scaling, and runtime-risk taxes for zero real agility gain.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Requires composition over inheritance for Shared Services (p. 228, citing Thoughtworks & Fowler).
- Compares Shared Service vs. Shared Library across Change Risk (Figs. 8-7 & 8-8 + URI versioning Ex. 8-3 p. 230), Performance (Fig. 8-9, gRPC & async correlation-ID queues p. 231), Scalability (Fig. 8-10, p. 232), Fault Tolerance (Fig. 8-11, p. 233), and full Table 8-3 (p. 233).

**What we infer:**
- Notice Example 8-3's printed caption typo ('Discount calendar' instead of 'Discount calculator', while the URI clearly reads discountcalc)—recording the exact URI prevents confusion.

*The blueprint below reproduces Example 8-3 verbatim from p. 230 alongside the 4-axis Shared Service vs. Shared Library check.*

### Worked Example (Created): Shared Service URI Versioning (Example 8-3) & 4-Axis Operational Risk Checklist
- **Scenario:** Version a volatile Discount Calculator shared service accessed by multiple polyglot services.
- **Implementation:** Compare endpoint versioning (Ex. 8-3) and latency/scaling/SPOF mitigations (gRPC, async queues, replicas) against a shared library.

```text
# Example 8-3: Endpoint versioning for a shared service (p. 230)
app/1.0/discountcalc?orderid=123
app/1.1/discountcalc?orderid=123
app/1.2/discountcalc?orderid=123
app/1.3/discountcalc?orderid=123
latest change -> app/1.4/discountcalc?orderid=123

# Shared Service Mitigations (pp. 231-233):
#   - Performance:     gRPC or async request/reply queues with correlation ID
#   - Scalability:     Autoscale shared service in lockstep with caller spikes
#   - Fault Tolerance: Multiple redundant instances + circuit breakers/fallbacks
```

- **Outcome:** Clarifies why shared services carry significantly higher operational complexity than compiled libraries unless polyglot reuse or high volatility justifies them.

### How to Apply
1. Confirm the shared logic works cleanly via composition (stateless remote call) rather than inheritance.
2. Verify either heterogeneous polyglot stacks OR high VCS commit volatility justifies remote invocation.
3. Plan multi-protocol versioning strategy (REST/gRPC/messaging) and backward compatibility before launch.
4. Provision redundant instances, autoscaling tied to caller volume, and gRPC/async messaging for latency-sensitive paths.
- **Where to use:** Polyglot microservice ecosystems or rapidly evolving cross-service domain calculators/rules.
- **When NOT to use:** Stable shared code in a single-language stack or ultra-low-latency hot paths.
- **Verification:** Have you checked VCS history to confirm actual high volatility before paying Shared Service latency and SPOF costs?

### Trade-Offs & Common Mistakes
- **Shared Service (Runtime) vs. Shared Library (Compile-Time)?** Shared Service wins on polyglot reuse and high-volatility agility without caller redeploys; Shared Library wins on latency, automatic scaling, fault tolerance, and compile-time safety.
- [Anti-pattern] Assuming shared code is 'too volatile for a library' from gut feeling without checking git commit history (as Taylen did in ADR-08!).
- [Anti-pattern] Exposing a Shared Service with a single unversioned endpoint and breaking all live callers during routine deploys.

### Links
- [connects] **arch-hard-parts/ch13-contracts**: Shared-service runtime breakage motivates Chapter 13's strict vs. loose contracts and consumer-driven contract testing.

- **Search terms:** shared service composition vs inheritance runtime change risk endpoint versioning Example 8-3 discountcalc gRPC correlation ID scalability fault tolerance Table 8-3

---

## §8.3 · Sidecars, Service Mesh, Orthogonal Coupling & ADR-07 (Operational Plumbing Only) (pp. 234–242)

> **Plain idea:** In microservices, duplicate domain models to stay decoupled—but CONSOLIDATE cross-cutting operational capabilities (monitoring, logging, service discovery, auth, circuit breakers) into a Sidecar attached to every service via a Service Mesh. This orthogonal reuse pattern (architectural Decorator, inspired by Cockburn's Hexagonal Architecture) is strictly for operational coupling—NEVER domain classes like Address or Customer, and skip niche utilities used by <50% of teams (ADR-07).

While microservices intentionally prefer duplication over coupling for DOMAIN entities ('Duplication is preferable to coupling', p. 234—passing Customer as loose JSON name-value pairs), leaving OPERATIONAL capabilities (monitoring, logging, authn/authz, circuit breakers) to individual teams creates operational chaos and impossible unified upgrades. Drawing on Alistair Cockburn's Hexagonal / Ports-and-Adapters Architecture (Figure 8-12—noting the modern DDD difference that microservices keep DB schemas/transactionality INSIDE the interior rather than as a pluggable adapter), teams split domain code from operational plumbing (Figure 8-13), extract operational concerns into a Sidecar component attached via a Service Plane (Figure 8-14), and interconnect every service's sidecar (governed by fitness functions) into a Service Mesh (Figure 8-15).

The Sidecar/Service Mesh is an ORTHOGONAL REUSE pattern (sidebar 'Orthogonal Coupling', p. 238): just as orthogonal lines intersect at right angles independently, operational concerns intersect domain services cleanly at right angles without entangling business logic—serving as the architectural equivalent of the Gang-of-Four Decorator pattern (p. 239). Table 8-4 captures its trade-offs: consistent isolated coupling, unified infrastructure coordination, and flexible ownership (per-team, centralized, or hybrid) vs. needing a sidecar per platform (in polyglot environments without a standard mesh) and risk of sidecar bloat.

In the Sysops Squad Saga (Thursday, February 10, 10:34, pp. 239–242), Sydney and Taylen hit duplicate log messages (both the shared Message Dispatch library and the calling service write logs) and consult Addison. Addison explains that a dedicated shared infrastructure team will own a Sidecar + Service Mesh (governed by automated pipeline fitness functions) covering exactly five operational capabilities—Monitoring, Logging, Service discovery, Authentication, and Authorization—while strictly FORBIDDING domain classes like Address or Customer (which belong in contracts, not sidecars). For niche technical utilities like JSONtoXML used by only 5 of 16–17 mainframe-integrating teams (<50%), Sydney and Addison apply the exact sidecar utility trade-off (how many teams need it vs. overhead added to every service that doesn't) and leave JSONtoXML OUT of the sidecar—ratified in complete ADR-07 ('ADR: Using a Sidecar for Operational Coupling', pp. 241–242).

### Principle: Use Sidecars & Service Meshes Strictly for Orthogonal Operational Coupling—Never Domain Models
- **Rule:** Put universal operational plumbing (monitoring, logging, discovery, auth) in the sidecar, exclude domain classes entirely, and only admit shared utilities used by a clear majority (>50%) of teams.
- **Rationale:** Keeping the sidecar lean and strictly operational prevents it from mutating into a bloated distributed monolith shared across every service.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Contrasts 'Duplication is preferable to coupling' in microservices vs. coupling in SBA (p. 234) and traces Sidecars back to Alistair Cockburn's Hexagonal Architecture (Figure 8-12, p. 235), showing operational split (Fig. 8-13), Service Plane (Fig. 8-14), Service Mesh (Fig. 8-15), Orthogonal Coupling sidebar (p. 238), GoF Decorator analogy (p. 239), and full Table 8-4 (p. 239).
- Chronicles Sysops Squad Saga (Feb 10, 10:34, pp. 239–242): duplicate logs from Message Dispatch library, forbidding Address/Customer in sidecar, leaving JSONtoXML (5 of 16–17 teams, <50%) out of sidecar, and complete ADR-07 listing all 5 sidecar capabilities (Monitoring, Logging, Service discovery, Authentication, Authorization).

**What we infer:**
- Note how fitness functions in CI/CD (automated pipeline tests verifying sidecar binding) are what make a Service Mesh trustworthy—without automated governance, teams drift out of compliance.

*The blueprint below reproduces complete ADR-07 (pp. 241–242) plus the >50% utility inclusion rule.*

### Worked Example (Created): Complete ADR-07 (Sidecar for Operational Coupling) & Sidecar Inclusion Gate
- **Scenario:** Resolve duplicate logging across Sysops Squad services and decide whether JSONtoXML and Address belong in the new sidecar.
- **Implementation:** Ratify ADR-07 with 5 universal operational capabilities owned by the shared infrastructure team, blocking domain models and <50% utilities.

```text
=== ADR-07: Using a Sidecar for Operational Coupling (pp. 241-242) ===
Context:      Every microservice needs consistent operational behavior; per-team ownership causes drift & double logging.
Decision:     Use a Sidecar + Service Mesh owned by a dedicated Shared Infrastructure Team (service teams = customers).
              Provided capabilities: (1) Monitoring, (2) Logging, (3) Service discovery, (4) Authentication, (5) Authorization.
Consequences: (1) NEVER add domain classes (e.g., Address, Customer) to the sidecar -> use contracts instead!
              (2) Only admit shared operational utilities when enough teams need them (JSONtoXML: 5/16-17 < 50% -> EXCLUDED).
```

- **Outcome:** Eliminates duplicate logging and guarantees consistent upgrades across all services without bloating the sidecar.

### How to Apply
1. List cross-cutting operational concerns every service must implement uniformly (monitoring, logging, discovery, auth, circuit breakers).
2. Assign clear sidecar ownership (central shared infra team treating service teams as customers, or federated) with automated pipeline fitness functions.
3. Reject every proposal to put domain entities (Address, Customer) into the sidecar.
4. Gate technical utility additions on team adoption ratio (>50%) vs. runtime/size overhead on non-users.
- **Where to use:** Multi-team or polyglot microservices ecosystems needing uniform observability, security, routing, and resilience.
- **When NOT to use:** Small monolithic or 3–5 service SBA systems where a service mesh adds far more operational complexity than value.
- **Verification:** Does an automated CI fitness function verify sidecar binding AND confirm zero domain packages live inside the sidecar artifact?

### Trade-Offs & Common Mistakes
- **Centralized Sidecar/Service Mesh vs. Per-Team Operational Libraries?** Sidecars give uniform upgrades and orthogonal governance across teams, but add infrastructure complexity, per-platform sidecar builds if heterogeneous without a standard mesh, and risk growing bloated if poorly gated.
- [Anti-pattern] Stuffing domain entities (Address, Customer) into a sidecar, silently re-creating tight domain coupling across microservices.
- [Anti-pattern] Adding niche libraries used by <50% of teams (like mainframe JSONtoXML) into every service's sidecar.

### Links
- [connects] **arch-hard-parts/ch14-managing-analytical-data**: Chapter 14 reuses the exact same Sidecar/Mesh orthogonal coupling idea for Data Mesh operational/analytical data planes.

- **Search terms:** sidecar service mesh hexagonal architecture Alistair Cockburn ports adapters orthogonal coupling GoF Decorator Table 8-4 ADR-07 JSONtoXML 50% rule Message Dispatch double logging

---

## §8.4 · When Reuse Adds Value (Abstraction + Slow Rate of Change), Platforms & ADR-08 (pp. 242–247)

> **Plain idea:** Reuse is one of software architecture's most abused abstractions—early SOA failed by centralizing volatile entities like an insurance company's Customer across 6 divisions (Figures 8-16 & 8-17). The golden rule: 'Reuse is derived via abstraction, but operationalized by SLOW RATE OF CHANGE' (like OSes, mature OSS, and well-encapsulated Platforms). In ADR-08, checking actual git commit history proves Sysops Squad's ticketing SQL logic is stable—favoring a Shared Library DLL over a Shared Ticket Data Service.

Why do developers effortlessly reuse operating systems and mature open-source frameworks while internal enterprise 'reuse' initiatives collapse into brittle chaos? Using a large insurance company with six divisions (Auto & Homeowners, Life, Commercial, Disability, Casualty, Travel — Figure 8-16), the authors show how early 2000s orchestration-driven SOA tried to unify every division's view of Customer into one centralized Customer service (Figure 8-17). That produced a dual disaster: (1) bloated entity complexity trying to handle every division's edge cases, and (2) severe architectural brittleness where any single division's request ripples breaking changes across the entire company. The missing variable was RATE OF CHANGE: 'Reuse is derived via abstraction, but operationalized by slow rate of change' (p. 244). Modern organizations operationalize safe reuse via Platforms—building well-encapsulated, loosely coupled APIs around distinguishable domain capabilities so internal implementation can evolve rapidly while the external contract changes slowly (previewing Ch. 13)—with one critical limitation: loosely coupled APIs still CANNOT protect an organization from changes to the semantics of the information passed between domains, though careful encapsulation and contract design limit breaking change and brittleness (p. 244).

The closing Sysops Squad Saga (Tuesday, February 8, 12:50, pp. 244–247) puts all of Chapter 8 into practice: Ticket Creation (customer-facing!), Ticket Assignment, and Ticket Completion share common ticketing SQL logic. Taylen proposes a remote Shared Ticket Data Service (Figure 8-18) for database abstraction and centralized connection pooling; Skyler proposes a compiled Shared Library DLL (Figure 8-19). Addison guides a hypothesis-based trade-off analysis ('Hypothesize the Shared Data Service is best—now test it'): (a) Ticket Creation is customer-facing, so remote calls hit performance and fault tolerance directly; (b) runtime changes raise outage risk and force testing all 3 services anyway; (c) scaling Ticket Creation forces coordinated scaling of the Data Service; and (d) the clincher—inspecting actual git repository history proves the shared DB code RARELY changes! Even Taylen concedes once empirical repo evidence replaces intuition. Addison records complete ADR-08 ('ADR: Use of a Shared Library for Common Ticketing Database Logic', p. 247) selecting the versioned Shared DLL and accepting its two Consequences (retesting/redeploying ticketing services on DB logic changes + per-instance DB connection pools).

### Principle: Reuse Is Derived via Abstraction, Operationalized by Slow Rate of Change
- **Rule:** Never judge reuse candidates by abstraction similarity alone—measure historical rate of change in version control before sharing code, services, or canonical domain entities.
- **Rationale:** High-churn shared assets become organizational bottlenecks and brittle blast zones, whereas low-churn abstractions (OSes, stable libraries, encapsulated platform APIs) compound engineering leverage safely.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Illustrates early-SOA over-reuse disaster via the 6-division insurance company Customer entity (Figures 8-16 & 8-17, pp. 242–243), states the golden maxim 'Reuse is derived via abstraction but operationalized by slow rate of change' (p. 244), and connects it to Reuse via Platforms (p. 244).
- Walks through Sysops Squad Saga (Feb 8, 12:50, pp. 244–247): Taylen's Ticket Data Service (Fig. 8-18) vs. Skyler's Shared DLL (Fig. 8-19), Addison's hypothesis-based trade-off method + git commit history check, and complete ADR-08 (p. 247).

**What we infer:**
- Note Addison's hypothesis-based facilitation technique ('Hypothesize Option A is best, then list negatives AND positives before checking repo data')—it disarms defensiveness and converts polarized developer debates into joint empirical discovery.

*The blueprint below reproduces complete ADR-08 (p. 247) alongside the 4-pattern reuse selector.*

### Worked Example (Created): Complete ADR-08 (Shared Library DLL for Ticketing DB Logic) & Reuse Pattern Selector
- **Scenario:** Choose between a remote Shared Ticket Data Service and a compiled Shared DLL across Ticket Creation, Assignment, and Completion.
- **Implementation:** Run hypothesis-based trade-off analysis, check actual git commit churn, and ratify ADR-08.

```text
=== ADR-08: Use of a Shared Library for Common Ticketing Database Logic (p. 247) ===
Context:      Ticket Creation (customer-facing!), Assignment, and Completion share common SQL query/update logic.
Decision:     Use a versioned Shared Library (DLL) instead of a Shared Ticket Data Service:
              (1) Better perf, scalability & fault tolerance for customer-facing Ticket Creation;
              (2) Git repo history proves DB logic is stable (low churn);
              (3) Compile-time versioning lowers change risk & cuts extra HTTP traffic/service coupling.
Consequences: (1) DB logic changes require retesting & redeploying ticketing services (lower agility for DB logic);
              (2) Each service instance must manage its own database connection pool.

=== Chapter 8 Quick Reuse Pattern Selector ===
  Static zero-logic marker / one-off fork  -> Code Replication (Table 8-1)
  Homogeneous + low/moderate churn         -> Fine-grained versioned Shared Library (Table 8-2)
  Polyglot OR high volatility (composition)-> Shared Service (Table 8-3)
  Universal operational plumbing (>50%)    -> Sidecar + Service Mesh (Table 8-4)
```

- **Outcome:** Replaces developer opinion with empirical git-history evidence and matches each reuse problem to the exact pattern whose trade-offs fit best.

### How to Apply
1. Before consolidating any 'common' entity (like Customer), check whether different divisions have divergent views and high change rates—if so, keep separate bounded-context models.
2. When debating Shared Library vs. Shared Service, run a hypothesis-based trade-off session and inspect actual git commit frequency on the shared files.
3. For cross-organization domain capabilities that must be shared, expose an encapsulated Platform with a stable, loosely coupled API contract.
- **Where to use:** Enterprise architecture governance, platform engineering design, and microservice code-sharing debates.
- **When NOT to use:** Never chase canonical enterprise 'single Customer service' models purely because multiple teams use the same English noun.
- **Verification:** Have you measured actual commit rate of change in git before proposing a shared library, shared service, or platform API?

### Trade-Offs & Common Mistakes
- **Bounded-Context Duplication vs. Centralized Canonical Reuse?** Centralized canonical services maximize theoretical reuse but create bloated schemas and enterprise-wide ripple breaks whenever rate of change is high; bounded-context duplication accepts controlled redundancy in exchange for independent evolution.
- [Anti-pattern] Building a centralized enterprise 'Customer' uber-service across 6 unrelated business divisions (Figure 8-17).
- [Anti-pattern] Choosing Shared Service over Shared Library without inspecting actual VCS commit churn on the shared code.

### Links
- [connects] **arch-hard-parts/ch05-component-based-decomposition-patterns**: Resolves how common components consolidated in Chapter 5 (like Notification or shared DB code) should be packaged once services are distributed.
- [applies] **aposd/ch04-modules-should-be-deep**: Platform reuse with narrow, stable APIs hiding rapid internal implementation change directly mirrors Ousterhout's deep-module ideal.

- **Search terms:** reuse adds value slow rate of change abstraction insurance company centralized Customer service platforms hypothesis-based trade-off Ticket Data Service shared DLL ADR-08 Taylen Skyler Addison

---

## All 19 Inspected Figures (Original Redraws)

### Figure 8-1 (p. 220, PDF 238) — Code Reuse Is a Hard Part of Distributed Architecture
- **What it shows:** Five distributed services trying to share common classes C1–C7 (formatters, calculators, validators, logging), posing the choice among 4 reuse patterns.
- **How to read:** Notice dashed arrows with red question marks connecting shared classes C1–C7 upward to Services A–E.
- **Key insight:** Phrases like 'reuse is abuse' and WET ('write every time') react against blind DRY, yet real systems must pick deliberately among Replication, Libraries, Services, and Sidecars.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-1.svg

```text
[Service A..E] <--?-- [C1 C2 C3 C4 C5 C6 C7 shared class files]
```

### Figure 8-2 (p. 221, PDF 239) — Code Replication: Shared Functionality Copied Into Each Service
- **What it shows:** Copies class C1 directly into every service repository (Services A–E) for a share-nothing architecture.
- **How to read:** See five identical C1 boxes embedded inside Services A through E with zero external dependencies.
- **Key insight:** Useful ONLY for tiny static marker code (like @ServiceEntrypoint in Ex. 8-1/8-2) or tactical-forking migration utilities—terrible if bugs or changes ever arise.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-2.svg

```text
[Svc A: C1] [Svc B: C1] [Svc C: C1] [Svc D: C1] [Svc E: C1]
```

### Figure 8-3 (p. 224, PDF 242) — Shared Library: Common Code Consolidated at Compile Time
- **What it shows:** Classes C1–C7 are packaged in an external JAR/DLL artifact bound into Services A–E at compile time.
- **How to read:** Trace dashed compile-time arrows from the single Custom Shared Library into each service.
- **Key insight:** Compile-time binding eliminates runtime latency, scaling, and fault-tolerance penalties while enabling safe versioning.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-3.svg

```text
[Service A..E] <--compile-- [Custom Shared Library: C1..C7]
```

### Figure 8-4 (p. 224, PDF 242) — Coarse-Grained Shared Library: Low Dependencies, Poor Change Control
- **What it shows:** A single coarse-grained library (SharedStuff.jar) keeps dependency wiring simple, but changing C7 forces ALL 5 services (red triangles) to eventually retest and redeploy.
- **How to read:** Follow the red triangle on C7 propagating upward to every single service A–E.
- **Key insight:** Avoid monolithic 'SharedStuff.jar' libraries—version deprecation or urgent fixes trigger ecosystem-wide churn.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-4.svg

```text
[A▲] [B▲] [C▲] [D▲] [E▲] <-- [1 Coarse Library: C1..C7▲]
```

### Figure 8-5 (p. 225, PDF 243) — Fine-Grained Shared Libraries: Tight Change Control, Complex Dependencies
- **What it shows:** Splitting C1–C7 into 5 functionally partitioned libraries limits a C7 change strictly to Services D and E (red triangles), at the cost of a denser dependency matrix.
- **How to read:** Compare the green untouched Services A, B, and C against impacted D and E.
- **Key insight:** Authors recommend favoring change control over dependency management: partition libraries by functional stability (e.g., separate static formatters/security from volatile calculators).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-5.svg

```text
[A✓ B✓ C✓ D▲ E▲] <-- [C1] [C2,C3] [C4] [C5,C6] [C7▲]
```

### Figure 8-6 (p. 228, PDF 246) — Shared Service: Common Functionality at Runtime
- **What it shows:** Services A, B, and C invoke shared capabilities C1–C3 remotely across the network via composition (never inheritance).
- **How to read:** Trace remote dashed lines from Services A, B, and C into the standalone Shared Service on the right.
- **Key insight:** Ideal for polyglot stacks and high-volatility logic where shared code works via composition—but introduces runtime risk, latency, scaling, and fault-tolerance trade-offs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-6.svg

```text
[Svc A, B, C] --remote--> [Shared Service: C1, C2, C3]
```

### Figure 8-7 (p. 229, PDF 247) — Shared Service Benefit: Changes Deploy Without Redeploying Callers
- **What it shows:** Modifying C1 (red triangle) inside the Shared Service makes the change immediately available to Services A, B, and C without redeploying them.
- **How to read:** Notice green Services A, B, and C remain untouched while C1 updates inside Shared Service.
- **Key insight:** High deployment agility is the double-edged sword of runtime binding—great when changes are backward compatible, dangerous when they break.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-7.svg

```text
[A✓ B✓ C✓ (no redeploy)] --remote--> [Shared Service: C1▲, C2, C3]
```

### Figure 8-8 (p. 229, PDF 247) — Shared Service Risk: Runtime Changes Can Break All Callers
- **What it shows:** Because binding occurs at runtime rather than compile time, a defective change in C1 breaks Services A, B, and C live in production (red exclamation marks).
- **How to read:** Contrast this live failure blast radius against Figure 8-7's optimistic deployment view.
- **Key insight:** Runtime endpoint versioning (Example 8-3: app/1.0..1.4/discountcalc) is far harder and more subjective than compile-time library versioning, especially across REST/gRPC/messaging.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-8.svg

```text
[A !] [B !] [C !] --remote--> [Shared Service: C1▲ BROKEN!]
```

### Figure 8-9 (p. 231, PDF 249) — Shared Service Introduces Network & Security Latency
- **What it shows:** Side-by-side comparison: Shared Service pays network+security latency on every call (mitigated partly by gRPC or async request/reply queues with correlation IDs), whereas Shared Library executes in-process with zero latency.
- **How to read:** Compare the remote dashed hop on the left against the embedded green C1–C3 calls on the right.
- **Key insight:** Never move hot-path, low-volatility code across a network hop without measuring latency impact.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-9.svg

```text
Shared Svc: [A] --net/sec latency--> [Shared]  |  Shared Lib: [A (C1..C3)] 0ms latency
```

### Figure 8-10 (p. 232, PDF 250) — Shared Services Must Scale Along With Dependent Services
- **What it shows:** Side-by-side comparison: scaling Service A forces coordinated scaling of Shared Service, whereas compiled Shared Library code scales automatically inside each Service A instance.
- **How to read:** Notice two stacked service groups on the left vs. one self-scaling stack on the right.
- **Key insight:** Shared services become hidden scalability bottlenecks whenever multiple caller services spike concurrently.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-10.svg

```text
Shared Svc: [A xN] --> [Shared xN] (coordinated)  |  Shared Lib: [A(C1..C3) xN] (automatic)
```

### Figure 8-11 (p. 233, PDF 251) — Shared Services Introduce Fault-Tolerance Risks
- **What it shows:** Side-by-side comparison: if Shared Service goes down (red X), caller Service A fails (!); compiled Shared Library has zero remote fault-tolerance failure mode.
- **How to read:** Contrast the red failure pair on the left against the self-contained green Service A on the right.
- **Key insight:** Every synchronous shared service dependency multiplies outage exposure unless mitigated by replication and fallbacks.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-11.svg

```text
Shared Svc: [A !] --> [Shared ✖]  |  Shared Lib: [A (C1..C3)] ✓
```

### Figure 8-12 (p. 235, PDF 253) — Hexagonal Architecture (Ports & Adapters — Alistair Cockburn)
- **What it shows:** Interior Business Logic hexagon isolated via orange Ports from external adapters (REST API, Command Adapter, Event Adapter, Database Adapter)—conceptual ancestor of the Sidecar pattern.
- **How to read:** Read outside-in: callers/queues/DB hit adapters, which connect to interior business logic strictly through ports.
- **Key insight:** Cockburn's Hexagonal Architecture inspired sidecars—with one key modern DDD difference: microservices keep data schema/transactionality INSIDE the bounded context rather than treating DB as a pluggable adapter.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-12.svg

```text
[Client/Queues/DB] -> [Adapters] -> (Ports) -> [Business Logic Hexagon]
```

### Figure 8-13 (p. 236, PDF 254) — Two Microservices Sharing Operational Capabilities
- **What it shows:** Each microservice splits cleanly between unique Domain components (top) and identical Operational plumbing (Circuit breaker, Logging, Monitoring, Auth) above its DB.
- **How to read:** Spot the identical purple Operational Component boxes duplicated inside both microservices.
- **Key insight:** Recognizing the seam between domain concerns and operational plumbing unlocks orthogonal reuse.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-13.svg

```text
[Svc 1: Domain + Operational(CB,Log,Mon) + DB]  |  [Svc 2: Domain + Operational(CB,Log,Mon) + DB]
```

### Figure 8-14 (p. 237, PDF 255) — Sidecars Attached via a Consistent Service Plane
- **What it shows:** Separates operational plumbing into a dedicated Sidecar component in each microservice, linked through a shared Service Plane for unified governance and upgrades.
- **How to read:** Trace the center purple Service Plane bar connecting to the Sidecar box inside both microservices.
- **Key insight:** A sidecar enforces uniform monitoring, logging, auth, and circuit breakers across polyglot teams without leaking domain coupling.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-14.svg

```text
[Svc 1 (Domain+DB | Sidecar)] <---[Service Plane]---> [(Sidecar | Domain+DB) Svc 2]
```

### Figure 8-15 (p. 238, PDF 256) — A Service Mesh Is an Operational Link Among Services
- **What it shows:** Grid of 30 microservices (green domain + blue sidecar) whose blue sidecars interconnect via amber links to form a unified orthogonal Service Mesh.
- **How to read:** Notice green domain halves stay decoupled while blue sidecar halves weave a cross-cutting operational mesh.
- **Key insight:** Acts as an architectural Gang-of-Four Decorator: decorates every service with consistent cross-cutting operational behavior orthogonal to domain seams.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-15.svg

```text
[Domain|Sidecar] ==mesh== [Domain|Sidecar] ==mesh== [Domain|Sidecar] (orthogonal control plane)
```

### Figure 8-16 (p. 242, PDF 260) — Each Domain in an Insurance Company Has Its Own View of Customer
- **What it shows:** Six divisions (Auto & Homeowners, Life, Commercial, Disability, Casualty, Travel) each hold a distinct, specialized Customer representation.
- **How to read:** Compare the six colored C badges showing different bounded-context projections of Customer.
- **Key insight:** Bounded contexts intentionally let each domain model only the attributes of Customer it actually needs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-16.svg

```text
[Auto(C)] [Life(C)] [Commercial(C)] [Disability(C)] [Casualty(C)] [Travel(C)]
```

### Figure 8-17 (p. 243, PDF 261) — Anti-Pattern: Unifying on a Centralized Customer Service
- **What it shows:** Early-SOA reuse anti-pattern forcing all 6 divisions onto one bloated centralized Customer service—making simple use hard and turning every change into an enterprise-wide ripple.
- **How to read:** Trace all 6 red arrows converging onto the overloaded center box and read the golden rule at bottom.
- **Key insight:** Reuse is derived via abstraction, but operationalized by SLOW RATE OF CHANGE—fast-changing internal domain entities make terrible shared services!
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-17.svg

```text
[6 Divisions] ===brittle coupling===> [Bloated Centralized Customer Service] (FAIL)
```

### Figure 8-18 (p. 245, PDF 263) — Option 1 (Rejected): Shared Ticket Data Service
- **What it shows:** Taylen's proposal placing common ticketing SQL logic behind a remote Ticket Data Service called by Ticket Creation, Assignment, and Completion.
- **How to read:** Note customer-facing Ticket Creation paying remote latency, SPOF, scaling, and runtime-change risk on every query.
- **Key insight:** Using Addison's hypothesis-based trade-off analysis and inspecting git commit history proves the DB logic is too stable to justify shared-service penalties.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-18.svg

```text
[Creation, Assignment, Completion] --remote--> [Ticket Data Svc] -> [(Ticket DB)] (REJECTED)
```

### Figure 8-19 (p. 245, PDF 263) — Option 2 (CHOSEN · ADR-08): Shared Library DLL
- **What it shows:** Skyler's chosen option embedding stable ticketing DB logic in a compiled Shared DLL inside Ticket Creation, Assignment, and Completion.
- **How to read:** Notice zero remote hop between services and Ticket DB, with independent per-instance connection pools.
- **Key insight:** Low-churn shared domain code in a homogeneous stack is the textbook sweet spot for a versioned Shared Library (ADR-08).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-8-19.svg

```text
[Creation(DLL)] [Assignment(DLL)] [Completion(DLL)] ---> [(Ticket DB)] (CHOSEN · ADR-08)
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [CONTRADICTS] Istio Ambient Mode GA & Cilium v1.20.6 (2024–Dec 2026): Per-Node ztunnel/eBPF Dataplanes Eliminate Per-Service Sidecar Memory & Lifecycle Tax (2026-12-17)
- **Primary source:** https://github.com/cilium/cilium/releases/tag/v1.20.6 (Cilium & Istio Maintainers (CNCF Graduated Projects) · Cilium Official GitHub Release v1.20.6 (paired with Istio Ambient GA))
- **What changed:** Both CNCF-graduated Kubernetes service meshes—Cilium (v1.20.6 in Dec 2026, running L4 mTLS, observability, and policy in the Linux kernel via eBPF) and Istio Ambient Mode (GA since v1.24 and matured through v1.32.2 in Dec 2026 using per-node Rust ztunnel + opt-in L7 waypoint proxies)—eliminated the requirement to inject a dedicated Envoy sidecar container alongside every single microservice instance.
- **Relation to Ch. 5:** Partially contradicts Chapter 8's assumption (Figs. 8-13..8-15) that orthogonal operational reuse in a Service Mesh requires a per-service sidecar container—while strongly confirming Chapter 8's deeper architectural principle of separating orthogonal operational concerns from domain code.
- **Engineering takeaway:** Keep Chapter 8's orthogonal coupling boundary for mTLS, logging, tracing, and circuit breaking, but default to sidecar-less Cilium eBPF or Istio Ambient Mode on Kubernetes instead of paying O(N) per-pod sidecar memory and upgrade overhead.
