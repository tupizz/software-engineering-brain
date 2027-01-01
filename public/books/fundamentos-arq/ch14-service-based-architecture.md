# FSA2 Chapter 14: Service-Based Architecture Style

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 332–361 (PDF 332–361)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch14-service-based-architecture
- **Ledger Coverage:** 22 extracted, 0 merged, 0 skipped (22/22 accounted; pending Step 4 blind exam)

> **Plain-language summary:** A pragmatic hybrid variant of Microservices, Service-Based Architecture distributes an application into a small set of coarse-grained, independently deployed Domain Services (recommended <= 12 when sharing one monolithic database), one or more UIs, and an optional API Gateway. Uniquely among distributed styles, it supports a monolithic database and full ACID transactions inside each domain service—mitigating schema-change coupling through fine-grained logical database partitioning and per-domain entity libraries—delivering 4★ Maintainability, Testability, Deployability, and Evolvability at pragmatic `$$` cost while serving as an ideal stepping stone before deciding which high-churn domains truly need microservices.

## §14.1 · Service-Based Topology, Coarse-Grained Domain Services (ACID vs. BASE), UI & API Gateway Variants (pp. 332–343)

> **Plain idea:** Service-Based Architecture uses a macro-layered distributed topology: separately deployed UI(s), separately deployed coarse-grained domain services (<= 12 with one monolithic DB), and an optional monolithic DB. Because each coarse-grained service orchestrates an entire domain flow internally behind an API Facade (Layered or Modular), it supports standard ACID rollbacks instead of distributed BASE compensating updates—while flexibly adding domain/service UIs or an API Gateway as needed.

**Pragmatic Hybrid Topology (§14.1, Figure 14-1, pp. 332–335):** Service-Based Architecture is a hybrid variant of Microservices regarded as one of the **most pragmatic** distributed styles because it delivers flexibility without the steep cost and complexity of Microservices or Event-Driven Architecture. Its basic macro-layered topology pairs a separately deployed **User Interface**, separately deployed coarse-grained **Domain Services** (such as Order Fulfillment or Shipping, deployed like monoliths without mandating Docker/Kubernetes, though containers remain an option), and optionally a **centrally shared monolithic database**. When using a single monolithic DB, Richards & Ford recommend **no more than ~12 domain services** to prevent change-control, scalability, and fault-tolerance bottlenecks (and with <=12 services, exhausting DB connections is rarely an issue). Typically each domain service runs as a **single instance** (adding multiple instances plus load balancing only when throughput or failover requires it), accessed remotely via **REST** (or messaging, RPC, API gateway/proxy, or SOAP) using an embedded **service locator pattern**.

**Domain Service Internal Design & ACID vs. BASE (§14.2, Figure 14-2, pp. 335–338):** Internally, each coarse-grained domain service is designed as either a **Layered design** (`API Facade layer` → `Business Logic layer` → `Persistence layer`) or a **Modular Domain design** (`API Facade layer` → sub-domain components, matching Ch. 11). The **API Facade** orchestrates incoming business requests internally at class level—for example, `OrderService` places an order, generates an Order ID, applies payment, and updates inventory within one service. Consequently, Service-Based Architecture preserves standard **ACID** (*Atomicity, Consistency, Isolation, Durability*) commits and rollbacks: if a customer's credit card has expired at checkout, `OrderService` performs a clean standard DB rollback. Contrast fine-grained Microservices using **BASE** (*Basically Available, Soft state, Eventually consistent*): `OrderPlacement` inserts the order and remotely calls `PaymentService`, which rejects the expired card—leaving inconsistent data that requires a separate **compensating update** (Ch. 9).

**Granularity Trade-Off (§14.2.1, p. 338):** Coarse-grained domain services buy stronger data integrity and consistency at the price of wider test and release scope: changing order-placement code inside `OrderService` requires retesting and redeploying all of `OrderService` (including payment processing) with greater risk of breaking sibling functionality, whereas a single-purpose `OrderPlacement` microservice isolates edits from `PaymentService`.

**UI Variants (§14.2.2, Figure 14-3, pp. 339–341) & API Gateway (§14.2.3, Figure 14-4, pp. 341–343):** The monolithic UI can be split into **Domain-based UIs** (e.g., customer-facing ordering UI plus internal UIs for order packers and customer support) or 1-to-1 **Service-based UIs**, boosting scalability, fault tolerance, and agility. Optionally inserting an **API layer (reverse proxy or API Gateway)** between UI(s) and domain services exposes domain capabilities to external systems, centralizes cross-cutting concerns (**metrics, security, auditing, service discovery**), and load-balances multi-instance domain services.

### Principle: Keep Domain Services Coarse Enough for ACID Transactions and <= 12 Services on a Shared DB
- **Rule:** Design each domain service with an API Facade orchestrating cohesive workflows inside a single ACID transaction, cap shared-DB domain services at ~12, and add domain UIs or an API Gateway only where scaling, security, or external access demands them.
- **Rationale:** Preserves atomic database integrity without distributed BASE compensating updates while keeping distributed operational overhead far below Microservices.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Defines Service-Based Architecture as a pragmatic hybrid variant of Microservices with separately deployed UI, coarse-grained domain services (recommended <= 12 with 1 DB), and optional monolithic DB (Figure 14-1, pp. 332–335).
- Contrasts Layered vs. Modular Domain internal service design (Figure 14-2) and explains class-level API Facade orchestration + ACID rollback vs. Microservices BASE + compensating update on expired credit card checkout (pp. 335–338).
- Details the granularity trade-off in §14.2.1 (retesting/redeploying `OrderService` including payment processing vs. isolated `OrderPlacement` microservice) (p. 338).
- Presents 3 UI variants (Figure 14-3: monolithic, domain-based with customer/packers/support example, service-based) and optional API Gateway / reverse proxy for external exposure, metrics, security, auditing, service discovery, and load balancing (Figure 14-4) (pp. 339–343).

**What we infer:**
- Using an API Gateway with a Backend-for-Frontend (BFF) or service locator keeps UI code insulated from service instance hostnames as individual services scale from 1 to N instances.

*The expired-credit-card ACID vs. BASE checkout comparison comes directly from pp. 337–338; the side-by-side pseudocode below is a created example illustrating the exact workflow contrast.*

### Worked Example (Created): Checkout with Expired Credit Card: Single-Service ACID Rollback vs. Microservices BASE Compensation (pp. 337–338)
- **Scenario:** A customer submits an e-commerce order using an expired credit card. Compare how coarse-grained `OrderService` in Service-Based Architecture handles consistency versus fine-grained `OrderPlacement` + `PaymentService` microservices.
- **Implementation:** Inside `OrderService`'s API Facade, execute order insert, payment attempt, and inventory decrement inside one local ACID DB transaction; if payment fails, issue one atomic `ROLLBACK`.

```text
// Service-Based Architecture: Coarse-grained OrderService (ACID, pp. 337-338)
@Transactional
OrderReceipt checkout(OrderRequest req) {
  var orderId = orderRepo.insert(req);       // Same service & DB
  paymentProcessor.charge(orderId, req.card);// Throws ExpiredCardException
  inventoryManager.reserve(req.items);
  return new OrderReceipt(orderId);          // Automatic DB ROLLBACK on exception!
}

// Microservices contrast: BASE + Compensating Update (p. 338)
// 1) OrderPlacement commits order row to Orders DB
// 2) Remote call to PaymentService -> FAILS (expired card)
// 3) System now inconsistent -> must fire compensating cancelOrder(orderId)!
```

- **Outcome:** Zero distributed sagas or orphaned unpaid orders—at the trade-off that editing order placement requires retesting and redeploying `OrderService`'s payment logic too.

### How to Apply
1. Partition the system into ~4–12 coarse-grained business domain services, each exposing an API Facade.
2. Choose Layered or Modular internal design per domain service and keep cohesive multi-step writes inside one ACID transaction.
3. Start with 1 instance per service (scaling only high-traffic services with a load balancer) and split UIs or insert an API Gateway as security and scale needs grow.
- **Where to use:** Business-focused distributed applications needing domain autonomy, ACID consistency, and moderate cost (`$$`) without full Microservices machinery.
- **When NOT to use:** Ultra-elastic internet-scale platforms requiring fine-grained independent scaling of dozens of single-purpose endpoints (prefer Microservices or Event-Driven).
- **Verification:** Are you staying at or below ~12 domain services on any shared database, and does every domain service expose a clear API Facade with local ACID transactions?

### Trade-Offs & Common Mistakes
- **Coarse-grained Domain Services (ACID) vs. Fine-grained Microservices (BASE)** Coarse-grained services keep standard ACID commits/rollbacks and cut distributed complexity, but force larger regression test scope and higher redeployment risk across sibling features inside the same domain service.
- [Anti-pattern] Creating 20+ domain services all pointing at one shared monolithic database, exceeding the practical ~12 ceiling and causing testing, connection, and change-control gridlock.
- [Anti-pattern] Splitting tightly coupled transactional steps across two domain services prematurely, losing ACID rollbacks and forcing compensating updates unnecessarily.

### Links
- [builds-on] **architecture-styles-foundations/sec-9-1-monolithic-vs-distributed-and-fallacies**: Contrasts Chapter 9's distributed BASE compensating updates against Service-Based Architecture's ability to keep local ACID transactions inside coarse domain services.
- [extends] **modular-monolith-architecture/sec-11-1-topology-and-structural-options**: Figure 14-2 uses Chapter 11's Modular Monolith structure as one of the two recommended internal layouts for each separately deployed domain service.

- **Search terms:** service-based architecture pragmatic hybrid microservices domain services 12 limit API facade layered modular ACID BASE compensating update OrderService OrderPlacement PaymentService UI variants monolithic domain-based service-based API gateway reverse proxy service locator

---

## §14.2 · Data Topologies, Logical Partitioning & Entity Libraries, Cloud, Common Risks, Governance & Team Topologies (pp. 343–352)

> **Plain idea:** Service-Based Architecture uniquely supports monolithic, partially split, or per-service DBs—preferring shared data over chatty inter-service calls. To prevent schema changes from breaking every service, avoid the Single Shared Entity Library antipattern and instead logically partition the database into fine-grained domain entity libraries (locking `common_entities_lib` in VCS to the DB team), govern against cross-service edits/calls, containerize in the cloud, and organize cross-functional domain-aligned teams.

**Flexible Data Topologies (§14.3, Figure 14-5, pp. 343–344):** Service-Based Architecture is **unique among distributed styles** in effectively supporting a **single monolithic database**—yet also scales cleanly to **partially split databases** or **domain-scoped per-service databases**. Crucially, if you split databases, verify that no other domain service needs tables inside another service's database: **sharing data is usually preferred over inter-service calls** in Service-Based Architecture.

**Controlling Shared-DB Schema Changes: Antipattern vs. Logical Partitioning (Figures 14-6 & 14-7, pp. 344–349):** Shared entity classes (and optional SQL) typically live in a custom shared library (JAR/DLL). **Antipattern (Figure 14-6, pp. 345–347):** Packing all entity objects into a **`single_shared_lib`** means ANY change to ANY database table forces EVERY domain service to be rebuilt, retested, and redeployed—even services that never touch the altered table (versioning only partially helps and still requires manual impact analysis). **Solution (Figure 14-7, pp. 347–349):** Logically partition the monolithic database into fine-grained data domains—the book illustrates **five logical domains** (`common`, `customer`, `invoicing`, `order`, `tracking`) paired with **five matching libraries** (`common_entities_lib`, `customer_entities_lib`, `invoicing_entities_lib`, `order_entities_lib`, `tracking_entities_lib`). Now changing an `invoicing` table impacts ONLY services importing `invoicing_entities_lib`! Because `common_entities_lib` is still imported by all services, **lock common entity objects in version control** and grant edit permission **only to the database team**. Book **TIP (p. 349):** make logical DB partitioning as fine-grained as possible while maintaining well-defined data domains.

**Cloud (§14.4, p. 349), Common Risks (§14.5, pp. 349–350) & Governance (§14.6, pp. 350–351):** Because domain services are coarse-grained, deploy them as **containerized services** rather than serverless functions, leveraging managed cloud file storage, DBs, and messaging. Two **common risks**: (1) **Too much inter-service communication** (domains should stay independent with coupling concentrated at the DB; chatty inter-service traffic signals bad domain boundaries or wrong style); (2) **Too many domain services** (practical ceiling **~12**; exceeding it degrades testing, deployment, monitoring, DB connections, and schema change control). **Governance** tracks two structural invariants: (1) ensure feature changes do **not span multiple domain services**; (2) limit and monitor inter-service calls (occasional exceptions like `OrderProcessing` notifying `CustomerNotification` by email are fine, while routine orchestration belongs in the UI or API Gateway).

**Team Topology Considerations (§14.7, pp. 351–352):** Domain partitioning demands **cross-functional, domain-aligned teams** so a team can implement domain features inside its service without interfering with other teams; **technically partitioned teams (UI, backend, DB) perform poorly** due to painful cross-team coordination. Across Team Topologies: **Stream-aligned teams** work well when streams stay inside a single domain service (if streams routinely cross domain services, realign boundaries or pick another style); **Enabling teams** are less effective than in finer distributed styles due to coarse services, unless architects define clean internal components for experimentation; **Complicated-subsystem teams** cleanly isolate tough domains/subdomains; and **Platform teams** exploit high modularity via shared tools, services, APIs, and common tasks.

### Principle: Partition Shared Databases Logically into Per-Domain Entity Libraries & Lock Common Schemas
- **Rule:** Never bundle all database entities into one shared library; split entity libraries finely by logical data domain, lock `common_entities_lib` in VCS to the DB team, minimize cross-service calls, and align cross-functional teams to domain services.
- **Rationale:** Restricts schema-change blast radius to only affected domain services while keeping the simplicity and SQL/ACID advantages of a shared database.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Illustrates 3 DB topologies (Figure 14-5: monolithic, partially split, domain-scoped) and states sharing data is usually preferred over inter-service calls (pp. 343–344).
- Contrasts the `single_shared_lib` antipattern (Figure 14-6) against 5 logical DB partitions + 5 entity libraries (`common`, `customer`, `invoicing`, `order`, `tracking`) in Figure 14-7, locking `common_entities_lib` in VCS for the DB team, plus the p. 349 fine-grained logical partitioning TIP (pp. 345–349).
- Recommends containerized cloud services over serverless, warns of excessive inter-service calls and the ~12 service ceiling, and defines governance checks (changes shouldn't span multiple services; allow rare calls like `OrderProcessing` -> `CustomerNotification` while keeping orchestration in UI/Gateway) (pp. 349–351).
- Maps Team Topologies: cross-functional domain teams win, technically partitioned UI/backend/DB teams fail; details Stream-aligned, Enabling, Complicated-subsystem, and Platform fits (pp. 351–352).

**What we infer:**
- Enforcing `CODEOWNERS` on `common_entities_lib/` in GitHub/GitLab implements the authors' VCS locking recommendation cleanly in modern Git workflows without legacy check-out locks.

*The five logical domains (`common`, `customer`, `invoicing`, `order`, `tracking`) and `CODEOWNERS` lock pattern directly implement Figure 14-7 and p. 349.*

### Worked Example (Created): Refactoring `single_shared_lib` into Five Logically Partitioned Entity Libraries + VCS Lock (Fig 14-7)
- **Scenario:** Four domain services (`Customer`, `Invoicing`, `Order`, `Tracking`) share one relational database. Adding a tax-rate column to `invoicing_items` currently breaks CI and forces redeployment of all four services.
- **Implementation:** Split the monolithic entity JAR into five domain-aligned libraries matching logical DB partitions and protect `common_entities_lib` via `CODEOWNERS` restricted to the DB team.

```text
# Logical DB Partitions -> Per-Domain Entity Libraries (Fig 14-7, pp. 348-349)
Service 1 (Customer):  imports [customer_entities_lib, common_entities_lib]
Service 2 (Invoicing): imports [invoicing_entities_lib, common_entities_lib]  <-- ONLY impacted by invoicing Δ!
Service 3 (Order):     imports [order_entities_lib, customer_entities_lib, common_entities_lib]
Service 4 (Tracking):  imports [tracking_entities_lib, common_entities_lib]

# .github/CODEOWNERS (implements p. 349 VCS lock for shared tables)
/libs/common_entities_lib/**   @org/database-architecture-team
```

- **Outcome:** Schema edits to `invoicing` require testing and redeploying ONLY Service 2, while edits to `common` tables undergo mandatory DB-team review and cross-service coordination.

### How to Apply
1. Map every database table to a fine-grained logical domain (`common`, `customer`, `invoicing`, `order`, `tracking`, etc.) and publish one entity library per logical domain.
2. Lock `common_entities_lib` in version control so only the DB team approves changes.
3. Package domain services in containers, monitor cross-service calls and cross-service PRs in governance checks, and align cross-functional teams to domain services.
- **Where to use:** Any Service-Based system sharing one relational database across 4–12 domain services where schema evolution must stay fast and safe.
- **When NOT to use:** Avoid splitting physical databases if multiple domain services genuinely require frequent joins across those tables—logical partitioning avoids distributed service chatter.
- **Verification:** If you add a column to one domain table (e.g., `invoicing`), how many domain services must be rebuilt and redeployed—only the dependent ones, or all of them?

### Trade-Offs & Common Mistakes
- **Shared Monolithic DB with Logical Partitioning vs. Per-Service Physical Databases** A logically partitioned shared DB preserves cross-domain SQL joins, ACID consistency, and low operational cost while capping change blast radius via per-domain libraries; physical per-service DBs create separate quanta and stronger fault/security isolation but force cross-service calls or data sync if another domain needs those records.
- [Anti-pattern] Maintaining a `single_shared_lib` containing all database entity objects so every table edit forces all services to retest and redeploy (Figure 14-6).
- [Anti-pattern] Organizing teams technically (UI team, backend team, DBA team) over a domain-partitioned Service-Based Architecture (Inverse Conway friction).
- [Anti-pattern] Allowing features to routinely modify 3–4 domain services in lockstep or letting services chat heavily instead of coordinating at the UI/API Gateway.

### Links
- [builds-on] **architecture-styles-foundations/sec-9-2-top-level-partitioning**: Conway's Law and Team Topologies from Chapter 9 explain why cross-functional domain teams flourish on Service-Based Architecture while technically partitioned teams stall.
- [related] **arch-hard-parts/ch06-pulling-apart-operational-data**: Software Architecture: The Hard Parts expands deeply on breaking apart shared databases and handling bounded-context entity ownership when Service-Based evolves toward Microservices.

- **Search terms:** service-based database topologies monolithic split domain-scoped single_shared_lib antipattern logical partitioning common_entities_lib customer invoicing order tracking lock version control containers serverless 12 services governance team topologies cross-functional

---

## §14.3 · 2nd Edition Ratings, Multi-Quantum Federation, Go Green Case Study & Microservices Stepping Stone (pp. 352–361)

> **Plain idea:** Rated in the 2nd Edition as Cost `$$`, Domain-partitioned, `1 to many` quanta, Simplicity/Modularity/Responsiveness/Scalability/Fault tolerance 3★, Maintainability/Testability/Deployability/Evolvability all 4★, and Elasticity 2★, Service-Based Architecture is the pragmatic sweet spot (avoiding the 'Ferrari in rush-hour traffic' over-engineering trap). Demonstrated end-to-end with Go Green's 7 domain services, 3 UIs, and 2 firewall-separated quanta, it is also the premier stepping stone before deciding which high-churn domains (like `Assessment`) genuinely warrant Microservices.

**2nd Edition Characteristic Ratings & Multiple Quanta (§14.8, Figures 14-8 & 14-9, pp. 352–357):** Service-Based Architecture is **domain-partitioned** with **Overall cost `$$`** and **`1 to many` architectural quanta**. If all domain services share one UI or one DB, the entire system has only 1 quantum; federating BOTH UI and DB splits the system into multiple independent quanta (**Figure 14-9**, p. 355: Go Green splits into a **Customer-facing quantum** [`Customer UI`, `Quoting`, `Item Status`, `Customer DB`] and an **Internal operations quantum** [`Receiving UI`, `Recycling & Accounting UI`, 5 internal services, shared `Internal DB`—still 1 quantum internally because those 5 share one DB]). In **Figure 14-8 (p. 353)**, although it earns zero 5★ ratings, it shines across all four engineering traits (**Maintainability 4★, Testability 4★, Deployability 4★, Evolvability 4★**), yielding fast time-to-market, paired with solid **3★ Simplicity, Modularity, Responsiveness, Scalability, and Fault tolerance** and **2★ Elasticity**. *(Note: Figure 14-8 prints 3★ for Fault tolerance, while p. 356's prose also praises its high/4★ fault isolation because autonomous services avoid inter-service calls—if Go Green's `Receiving` crashes, none of the other 6 services fail.)* Scalability (3★) and Elasticity (2★) trail Microservices because scaling a coarse service replicates more functionality per instance, consuming more memory/compute.

**Why Pragmatism Beats Over-Engineering (p. 357):** Richards & Ford liken buying full Microservices/EDA/Space-Based power when a business does not need it to **buying a Ferrari just to commute in rush-hour traffic**—it looks impressive while wasting power, speed, and agility. Service-Based Architecture fits **Domain-Driven Design (DDD)** naturally, supports **ACID transactions better than any other distributed style**, and achieves strong modularity without diving into distributed service granularity and orchestration/choreography complexity (Ch. 18).

**Go Green 6-Step Case Study (§14.9, Figure 14-10, pp. 357–360):** Go Green recycles old electronics (iPhone, Galaxy) across six workflow steps mapped to **7 independently deployed domain services**: (1) **Quoting** (web/kiosk quote), (2) **Receiving** (intake), (3) **Assessment** (condition evaluation—highest churn as new devices launch), (4) **Accounting** (payout) + **Item Status** (customer status lookup), (5) **Recycling** (safe destruction or resale on **Facebook Marketplace** or **eBay**), and (6) **Reporting** (financial/operational reports). Only high-volume customer services (`Quoting`, `ItemStatus`) run **multiple instances**; the 5 internal services run as **single instances**, simplifying in-memory caching and DB connection pooling. Three domain UIs (`Customer`, `Receiving`, `Recycling & Accounting`) improve UI fault tolerance, scale, and security. Two physical databases sit across a **network-zone firewall** (horizontal line in Fig 14-10) creating 2 quanta: **one-way firewall access** lets internal services update customer-facing data, **never vice versa** (or teams use **internal-to-external DB table mirroring/synchronization**).

**Stepping Stone to Target Architectures (pp. 360–361):** Service-Based Architecture is an ideal migration target and stepping stone, captured by Mark Richards's maxim: ***"Not all parts of an application need to be microservices."*** Building Service-Based first lets teams inspect real domain churn: stable Go Green domains (`Recycling`, `Accounting`) stay coarse-grained domain services, whereas high-churn `Assessment` can later split into per-device-type microservices—avoiding premature micro-decomposition of everything.

### Principle: Don't Drive a Ferrari in Rush-Hour Traffic—Use Service-Based as a Pragmatic Target or Stepping Stone
- **Rule:** Adopt Service-Based Architecture whenever 4★ engineering traits, ACID consistency, and `$$` distributed cost satisfy business SLAs; split UIs and databases across security/scale quanta, and extract fine-grained microservices only for proven high-churn domains.
- **Rationale:** Captures ~80% of distributed agility and fault isolation at a fraction of Microservices cost while preserving optionality to evolve selectively.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Publishes exact 2nd Edition ratings in Figure 14-8 (p. 353): Cost `$$`, Domain, `1 to many` quanta, Simplicity 3★, Modularity 3★, Maintainability/Testability/Deployability/Evolvability 4★, Responsiveness 3★, Scalability 3★, Elasticity 2★, Fault tolerance 3★ (and notes p. 356's fault-isolation autonomy prose).
- Demonstrates multi-quantum federation on Go Green (Figure 14-9, pp. 354–355) and compares over-engineering to buying a Ferrari to commute in rush-hour traffic (p. 357).
- Walks through Go Green's 6 steps, 7 domain services (`Quoting`/`ItemStatus` multi-instance vs. 5 single-instance internal services), Facebook Marketplace / eBay resale, 3 domain UIs, 2 physical DBs across a firewall with one-way internal-to-external access or table mirroring (Figure 14-10, pp. 357–360).
- Quotes Mark Richards ('Not all parts of an application need to be microservices') showing `Recycling`/`Accounting` staying domain services while high-churn `Assessment` splits into microservices (pp. 360–361).

**What we infer:**
- Documenting both the Figure 14-8 2e chart (`3★` Fault tolerance) and p. 356 prose prevents confusion when comparing Service-Based (`3★` chart) against Microservices (`4★`–`5★`) in Architecture Decision Records.

*The Go Green 2-quantum firewall architecture and selective `Assessment` migration plan come directly from Figures 14-9, 14-10, and pp. 354–361.*

### Worked Example (Created): Go Green 2-Quantum Service-Based Architecture & Selective Evolution Roadmap (Figs 14-9 & 14-10)
- **Scenario:** Go Green needs high customer-facing uptime and security for web/kiosk quotes, low-cost single-instance internal operations, and high agility specifically for device `Assessment`.
- **Implementation:** Isolate external and internal zones into two network-separated quanta with one-way firewall updates (internal → external) and selectively split only `Assessment` later if device churn demands microservices.

```text
QUANTUM 2 (External DMZ — High Scale & Security):
  Customer UI (web/kiosk) -> Quoting (N inst) + ItemStatus (N inst) -> Customer DB
==================== ONE-WAY FIREWALL (Internal -> External ONLY) ====================
QUANTUM 1 (Internal Operations — Low Cost, ACID, Single Instance):
  Receiving UI           -> Receiving (1 inst), Assessment (1 inst)  --\
  Recycling/Acct UI      -> Recycling (1), Accounting (1), Reporting (1) -> Internal DB
  Sync: Receiving writes status across one-way firewall OR Internal DB mirrors tables to Customer DB

Selective Evolution (Mark Richards, pp. 360-361):
  KEEP as coarse domain services: Recycling, Accounting, Reporting
  EXTRACT to microservices later: Assessment -> per-device-type microservices
```

- **Outcome:** Delivers network-enforced security, independent scaling on customer endpoints, ACID consistency internally, and a safe evolutionary path without unnecessary microservices sprawl.

### How to Apply
1. Group domain services into distinct quanta whenever security zones (external vs. internal) or scaling profiles diverge sharply.
2. Run single instances for steady internal services and multi-instance load-balanced replicas only for high-volume services.
3. Review domain churn after launch and break out microservices ONLY for domains proving extreme agility or elasticity needs.
- **Where to use:** Enterprise migrations off monoliths, greenfield distributed business systems, and organizations testing domain boundaries before committing to full Microservices.
- **When NOT to use:** Systems where extreme bursty elasticity (5★) or ultra-high asynchronous event throughput is mandatory from day one (choose Event-Driven, Microservices, or Space-Based).
- **Verification:** Have you explicitly justified why each service stays coarse-grained versus splitting into microservices—and verified no external-to-internal firewall path exists across security quanta?

### Trade-Offs & Common Mistakes
- **Service-Based (`$$`, 4★ Engineering, 2★ Elasticity) vs. Full Microservices (`$$$`, 5★ Elasticity)** Service-Based sacrifices peak elasticity and fine-grained resource efficiency to deliver 4★ engineering traits, ACID transactions, lower cost (`$$`), and far simpler operations—avoiding the 'Ferrari in rush-hour traffic' trap.
- [Anti-pattern] Jumping straight from a monolith to dozens of fine-grained microservices for stable domains like `Recycling` and `Accounting` that never needed microservice granularity.
- [Anti-pattern] Assuming multiple independently deployed services sharing one monolithic database form multiple architectural quanta (they remain 1 quantum until UI and DB are also separated).

### Links
- [contrasts-with] **microkernel-architecture/sec-13-1-topology-and-core-system**: Go Green was modeled as a 1-quantum Microkernel monolith in Chapter 13 (1★ scale/fault) and evolves into a 2-quantum Service-Based Architecture in Chapter 14 (4★ engineering, 3★ scale/fault).
- [extends] **modular-monolith-architecture/sec-11-3-governance-teams-and-ratings**: Service-Based is the natural first distributed upgrade from a Modular Monolith, jumping Maintainability/Testability/Deployability/Evolvability from 2★ to 4★ while keeping ACID semantics.

- **Search terms:** service-based 2e star ratings Figure 14-8 cost $$ domain 1 to many quanta maintainability testability deployability evolvability 4 stars elasticity 2 stars fault tolerance 3 stars Ferrari rush hour ACID Go Green 7 services firewall one-way table mirroring Mark Richards stepping stone

---

## All 10 Inspected Figures (Original Redraws)

### undefined (p. 334, PDF 334) — Basic Topology of Service-Based Architecture
- **What it shows:** A separately deployed User Interface calling four separately deployed coarse-grained Domain Services (each containing multiple internal Components) backed by a single centrally shared monolithic Database.
- **How to read:** Read top-to-bottom across the three macro-layers: separate UI deployable -> independent coarse-grained domain service cubes -> shared relational database.
- **Key insight:** Distributing coarse-grained domain services (<= 12) over a shared database captures major engineering gains without full Microservices operational overhead.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-1.svg

```text
+--------------------------------------------------------+
|                     User Interface                     |
+--------------------------------------------------------+
      |              |              |              |
      v              v              v              v
 [Domain Svc 1] [Domain Svc 2] [Domain Svc 3] [Domain Svc 4]
      \______________\______________/______________/
                            v
                      [ Database ]
```

### undefined (p. 337, PDF 337) — Domain Service Internal Design Variants
- **What it shows:** Two internal architectures for a coarse-grained domain service: Layered design (API Facade layer -> Business Logic layer -> Persistence layer) vs. Domain design (API Facade layer -> 3x3 grid of domain Components).
- **How to read:** Notice that BOTH internal designs start with an API Facade layer responsible for orchestrating incoming UI requests inside the service.
- **Key insight:** Class-level internal orchestration behind an API Facade enables standard ACID database rollbacks inside each domain service.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-2.svg

```text
Layered Design:               Domain Design:
[ API Facade layer ]          [ API Facade layer ]
         |                      |      |      |
         v                      v      v      v
[ Business Logic   ]          [Comp] [Comp] [Comp]
         |                    [Comp] [Comp] [Comp]
         v                    [Comp] [Comp] [Comp]
[ Persistence      ]
```

### undefined (p. 340, PDF 340) — Three User Interface Variants in Service-Based Architecture
- **What it shows:** Three progressive UI layouts over four domain services and a shared database: (1) Single monolithic UI, (2) Domain-based UIs (2 UIs covering 2 services each), and (3) Service-based UIs (4 UIs, 1 per domain service).
- **How to read:** Move left to right to observe how splitting the presentation tier aligns UIs with business domains (e.g., customer vs. packers vs. support) or individual services.
- **Key insight:** Federating the UI layer raises frontend scalability, fault tolerance, security isolation, and team agility without altering backend domain services.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-3.svg

```text
1) [       Monolithic UI       ] -> [S1][S2][S3][S4] -> [DB]
2) [ Domain UI 1 ][ Domain UI 2 ] -> [S1][S2][S3][S4] -> [DB]
3) [UI1] [UI2]   [UI3]  [UI4]    -> [S1][S2][S3][S4] -> [DB]
```

### undefined (p. 343, PDF 343) — Adding an API Layer (Reverse Proxy or API Gateway)
- **What it shows:** An orange API Layer (reverse proxy or API Gateway) inserted between the User Interface and four domain services backed by a shared Database.
- **How to read:** Follow requests flowing from User Interface -> API layer (proxy/gateway) -> Domain Services -> Database.
- **Key insight:** Inserting an API layer centralizes external API exposure, security, metrics, auditing, service discovery, and load balancing across multi-instance services.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-4.svg

```text
[         User Interface         ]
       |      |      |      |
[ API Layer (Proxy / Gateway)    ]
       |      |      |      |
     [S1]   [S2]   [S3]   [S4]
       \______\______/______/
                 v
            [ Database ]
```

### undefined (p. 344, PDF 344) — Service-Based Architecture Database Topologies
- **What it shows:** Three database configurations side by side: (1) Single Monolithic DB shared by all 4 services, (2) Partially Split DBs (DB 1 for Service 1; DB 2 shared by Services 2–4), and (3) Domain-Scoped DBs (DB 1..DB 4, one per domain service).
- **How to read:** Compare data coupling from left (simplest SQL joins, 1 DB quantum) to right (strict domain data ownership, multiple DB boundaries).
- **Key insight:** Split databases only when other domain services do not need those tables—otherwise prefer logical partitioning inside a shared DB over cross-service chatter.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-5.svg

```text
1) [S1][S2][S3][S4] -> [ Single DB ]
2) [S1]->[DB1]  |  [S2][S3][S4]->[DB2]
3) [S1]->[DB1] [S2]->[DB2] [S3]->[DB3] [S4]->[DB4]
```

### undefined (p. 347, PDF 347) — Antipattern: Single Shared Entity Library
- **What it shows:** Four domain services all importing one `single_shared_lib (all entity objects)` over a shared Database; a single red delta change in the Schema propagates red deltas to ALL four domain services.
- **How to read:** Trace the red triangle (Δ) on Database Schema propagating upward to every `single_shared_lib` copy on all four domain services.
- **Key insight:** Bundling all database entity classes in one shared library forces every service to retest and redeploy on any table change, even if it never queries that table.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-6.svg

```text
[S1+single_shared_lib Δ] [S2+single_shared_lib Δ] [S3+single_shared_lib Δ] [S4+single_shared_lib Δ]
              \_______________________\______________________/_______________________/
                                                 v
                                       [ Database (Schema Δ) ]
```

### undefined (p. 349, PDF 349) — Multiple Shared Libraries by Logical DB Partition
- **What it shows:** One monolithic database logically partitioned into 5 domains (`tracking`, `order`, `invoicing`, `customer`, `common`) with 5 corresponding entity libraries; a change Δ in `invoicing` impacts ONLY Service 2 (`invoicing_entities_lib`), leaving Services 1, 3, and 4 untouched.
- **How to read:** Match each logical band inside the Database cylinder to the green/red entity libraries imported by each service; observe that only Service 2 carries the red Δ for `invoicing_entities_lib`.
- **Key insight:** Fine-grained logical DB partitioning plus VCS-locked `common_entities_lib` gives teams safe, localized schema evolution on a shared relational database.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-7.svg

```text
S1: [customer_lib, common_lib]
S2: [invoicing_lib Δ, common_lib]   <-- ONLY service impacted by invoicing Δ
S3: [order_lib, customer_lib, common_lib]
S4: [tracking_lib, common_lib]
   --> DB Logical Domains: [tracking | order | invoicing Δ | customer | common]
```

### undefined (p. 353, PDF 353) — Service-Based Architecture: 2nd Edition Characteristic Ratings
- **What it shows:** Exact 2nd Edition scorecard: Cost $$, Domain partitioning, 1 to many quanta, Simplicity 3★, Modularity 3★, Maintainability 4★, Testability 4★, Deployability 4★, Evolvability 4★, Responsiveness 3★, Scalability 3★, Elasticity 2★, Fault tolerance 3★.
- **How to read:** Notice the sweep of 4★ ratings across all four engineering characteristics paired with pragmatic `$$` cost and solid 3★ operational baselines (with 2★ Elasticity as the main ceiling).
- **Key insight:** Zero 5★ extremes yet four 4★ engineering ratings make Service-Based Architecture the most pragmatic distributed architecture for everyday business systems.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-8.svg

```text
Cost: $$ | Partition: Domain | Quanta: 1 to many
Simplicity: 3/5 | Modularity: 3/5 | Maintainability: 4/5
Testability: 4/5 | Deployability: 4/5 | Evolvability: 4/5
Responsiveness: 3/5 | Scalability: 3/5 | Elasticity: 2/5 | Fault tolerance: 3/5
```

### undefined (p. 355, PDF 355) — Separating Quanta in Service-Based Architecture (Go Green)
- **What it shows:** Go Green federated into two distinct architectural quanta: Quantum 1 (Internal operations: Receiving UI, Recycling & Accounting UI, 5 internal services, Internal DB) and Quantum 2 (Customer-facing: Customer UI web/kiosk, Quoting & Item Status services, Customer DB).
- **How to read:** Observe the two dashed quantum boxes separated by the solid horizontal divider; inside Quantum 1, all five separately deployed services remain ONE quantum because they share the Internal DB.
- **Key insight:** True multi-quantum separation requires federating BOTH the user interface and the database—not merely splitting backend services.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-9.svg

```text
QUANTUM 1 (Internal): [Receiving UI] [Recycling/Acct UI] -> [Rec][Assess][Recyc][Acct][Rep] -> [Internal DB]
========================================================================================================
QUANTUM 2 (External):        [Customer UI (web/kiosk)]   -> [Quoting][Item Status]          -> [Customer DB]
```

### undefined (p. 359, PDF 359) — Go Green Electronics Recycling Service-Based Architecture
- **What it shows:** Complete Go Green deployment showing 7 domain services, 3 domain UIs, 2 physical databases across a network-zone firewall, and one-way dotted arrows showing Receiving service (or Internal DB table mirroring) updating Customer DB without any external-to-internal network path.
- **How to read:** Follow the horizontal firewall line separating internal and external zones and note the strictly downward dotted arrows updating Customer DB (plus multi-instance scaling on Quoting and Item Status).
- **Key insight:** Combining network-zone DB separation, one-way firewall sync, selective multi-instance scaling, and single-instance internal services maximizes security and cost-efficiency.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-10.svg

```text
[Receiving UI]  [Recycling & Accounting UI]
      |                     |
[Receiving][Assess] [Recyc][Acct][Report] -> [Internal DB]
   |                                               |
===|========== ONE-WAY FIREWALL ZONE ==============|====
   | (one-way update)           (or DB table sync) |
   |    [Customer UI (web & kiosk)]                |
   |         |               |                     |
   |    [Quoting xN]   [Item Status xN]            |
   +------------> [Customer DB] <------------------+
```
