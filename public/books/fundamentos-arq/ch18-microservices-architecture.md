# FSA2 Chapter 18: Microservices Architecture

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 545–596 (PDF 545–596)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch18-microservices-architecture
- **Verification:** 9.5/10 (2027-01-01) · Ledger 36/36 extracted

> **Plain-language summary:** Popularized early by Martin Fowler and James Lewis (2014) and deeply rooted in DDD's Bounded Context, Microservices is a domain-partitioned 'share-nothing' distributed architecture that physically isolates each cohesive business function or workflow into its own separately deployed process and private database—deliberately preferring duplication over coupling. Separating domain logic from operational reuse via Sidecars and a Service Mesh (e.g., Istio), avoiding cross-service transactions by fixing granularity (or falling back to Sagas with compensating transactions), and treating serverless as a deployment model yield seven 5★ superpowers (Modularity, Maintainability, Testability, Deployability, Evolvability, Scalability, Fault tolerance) at the steep cost of $$$$$, 1★ Simplicity, and 2★ Responsiveness.

## §18.1 · Bounded Context 'Share-Nothing' Philosophy, Topology, Granularity, Data Isolation & API Layer (pp. 545–553)

> **Plain idea:** Unlike most architecture styles named in hindsight, Microservices was named early by Martin Fowler and James Lewis (2014) to contrast against bloated 'giant services' SOA. Its driving philosophy is DDD's Bounded Context ('share nothing'): prefer duplication over coupling so each single-purpose service owns its own process, code, and private database—never sharing domain libraries (`Address`) or putting business orchestration inside the API Gateway.

Most architecture styles are named *after* recurring patterns appear in the wild, but **Microservices** was named remarkably early—popularized by **Martin Fowler and James Lewis's landmark 2014 blog post** (p. 545). Deeply inspired by **Domain-Driven Design's (DDD) Bounded Context**, Microservices is often called a **'share-nothing' architecture**: internal code and database schemas inside a bounded context (such as `CatalogCheckout`) may couple tightly to get work done, but **never couple to anything outside**—favoring **duplication over reuse** (e.g., duplicating a local `Address` class per bounded context instead of sharing one across services) because the First Law reminds us that reuse is achieved through coupling (pp. 545–546, 549–550).

**Topology** (**Figure 18-1**, pp. 546–549): Services are much smaller and single-purpose than in Orchestration-Driven SOA (Ch. 17), EDA (Ch. 15), or Service-Based Architecture (Ch. 14). Each service runs in **its own process** (VM or container) alongside **its own database**—eliminating multi-tenant application-server resource contention (network bandwidth, RAM, disk) and poor isolation—made economically viable only by free open-source OSes, containers, cloud provisioning, and automated DevOps. The primary distributed cost is **performance** (network calls + per-endpoint security checks), making service granularity the key to success.

**Granularity** (pp. 550–551): Taking *micro* literally creates overly fine services that must chat constantly—recreating a **distributed Big Ball of Mud**. As **Martin Fowler** warned: *'The term microservice is a label, not a description'*—coined around 2007 to contrast against SOA's 'humongous services', not as a commandment to build tiny services. Three practical **granularity guidelines** help locate right-sized bounded contexts iteratively: (1) **Purpose**—capture one functionally cohesive domain or workflow; (2) **Transactions**—entities that must participate in an atomic transaction belong together inside the *same* service boundary to avoid distributed transactions; (3) **Choreography**—if a cluster of services requires extensive chatty inter-service communication just to function, merge them into a coarser service.

**Data Isolation & API Layer** (pp. 551–553): Microservices strictly forbid shared databases as integration points—warning against the **Entity Trap** (never model 1 service per single DB table!). Without a single relational DB as single source of truth, architects either designate one owning domain as source of truth or replicate/cache data—unlocking **polyglot persistence** (each team picks and swaps its optimal DB technology independently). Sitting between consumers and services is the **API Layer** (often an **API Gateway** or simple reverse proxy). Crucial **Tip** (p. 553): include **only request routing and cross-cutting concerns** (security, naming, monitoring, logging) in the API Layer—**never put business logic, mediation, or orchestration** inside it, because all domain logic in this domain-partitioned style must live inside a bounded context.

### Principle: Bound Every Microservice by Cohesion, Transactions & Communication—Never by Line Count or Table Nouns
- **Rule:** Design each microservice as a physical DDD Bounded Context (process + private DB, preferring duplication over cross-context coupling), merge overly chatty or transaction-coupled services iteratively, and keep the API Layer strictly free of business logic.
- **Rationale:** Micro is a label, not a size rule; right-sized bounded contexts preserve independent deployability and polyglot autonomy without triggering distributed Big Ball of Mud latency and transaction chaos.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Credits Martin Fowler and James Lewis's 2014 blog post for early naming and DDD Bounded Context ('share-nothing' architecture, preferring duplication over reuse/coupling) as the core philosophy (pp. 545–546, 549–550).
- Presents Figure 18-1 (pp. 548–549), explains process isolation solving multi-tenant app-server contention, quotes Martin Fowler ('The term microservice is a label, not a description', ~2007 reaction to SOA), and gives the 3 granularity drivers: Purpose, Transactions, Choreography (pp. 550–551).
- Details Data Isolation (Entity Trap warning, source-of-truth vs. replication/caching, polyglot DB freedom) and the API Layer Tip: routing + cross-cutting concerns only, NEVER business logic or orchestration (pp. 551–553).

**What we infer:**
- Whenever an API Gateway script accumulates `if (customer.tier === 'VIP')` pricing or multi-step workflow branching, it is silently turning into a centralized SOA ESB.
- Right-sizing granularity is always iterative: starting slightly coarser (Service-Based / Modular Monolith) and splitting only along observed transaction/scaling seams avoids the expensive mistake of merging overly tiny services later.

*The 3-driver granularity audit below is an original created example applying Purpose, Transactions, and Choreography to merge an overly fragmented e-commerce design.*

### Worked Example (Created): Applying Purpose, Transactions & Choreography to Fix Over-Fragmented Order Services
- **Scenario:** A team split ordering into 4 entity-based micro-CRUD services (`OrderHeaderSvc`, `OrderLineItemSvc`, `OrderDiscountSvc`, `OrderTotalsSvc`) that make 14 synchronous calls per checkout and require 2PC rollbacks.
- **Implementation:** Apply Section 18.2.2's three granularity drivers (Purpose, Transactions, Choreography) and remove pricing rules that leaked into the API Gateway.

```text
BEFORE (Entity Trap + Chatty Distributed Big Ball of Mud):
  API Gateway (w/ VIP discount logic!) -> OrderHeaderSvc <-> OrderLineItemSvc <-> OrderDiscountSvc <-> OrderTotalsSvc

AFTER (Bounded-Context Granularity Fix):
  API Gateway : ONLY routing, JWT auth, rate limiting & request logging (zero domain logic!)
  OrderPlacement Service (1 cohesive bounded context + 1 private ACID PostgreSQL DB):
    - Owns order header, line items, discount calculation & totals atomically in 1 local DB tx
    - Duplicates lightweight local `Address` value object (zero shared `common-domain.jar`)
```

- **Outcome:** Checkout latency drops from 680 ms to 42 ms, distributed rollbacks vanish completely, and the team still keeps Catalog, Shipping, and Payment as cleanly isolated bounded contexts.

### How to Apply
1. Define each microservice around a cohesive DDD Bounded Context (purposeful workflow), never around individual database tables.
2. Group entities that require atomic consistency inside the same service boundary.
3. Merge services that chatter excessively over the network to complete a single domain action.
4. Duplicate small cross-context value objects (`Address`) rather than creating shared domain JARs/DLLs.
5. Enforce a strict rule that the API Gateway handles only routing, auth, rate limits, and telemetry—zero business rules.
- **Where to use:** Designing or refactoring microservice boundaries and configuring API Gateways.
- **When NOT to use:** Do not split a monolith into microservices when teams cannot sustain independent CI/CD pipelines, per-service data isolation, and distributed observability.
- **Verification:** Does every microservice own its private DB/schema, execute core domain mutations without distributed transactions, and keep zero business rules inside the API Gateway?

### Trade-Offs & Common Mistakes
- **Code/model duplication across bounded contexts vs. shared domain libraries** Duplication means updating minor concepts like `Address` independently when needed, but eliminates ripple-effect breaking changes and preserves full independent deployability.
- [Anti-pattern] Entity Trap microservices (1 CRUD service per database table).
- [Anti-pattern] Smart API Gateway / Mediator stuffing domain orchestration or business rules into the API Layer.
- [Anti-pattern] Taking 'micro' literally and building tiny chatty services (Distributed Big Ball of Mud).

### Links
- [builds-on] **component-based-thinking/sec-8-2-creating-logical-architecture-and-approaches**: Section 18.2.3 directly applies Chapter 8's Entity Trap warning to microservice data isolation so teams avoid 1-table-per-service designs.

- **Search terms:** microservices Martin Fowler James Lewis 2014 bounded context share-nothing duplication over reuse label not description granularity purpose transactions choreography data isolation polyglot persistence API layer gateway no business logic microsserviços contexto delimitado granularidade isolamento de dados camada API

---

## §18.2 · Operational Reuse (Sidecars & Service Mesh), Frontends & Polyglot Communication (pp. 553–565)

> **Plain idea:** Microservices forbid *domain* coupling but *benefit* from consistent *operational* coupling (logging, monitoring, circuit breakers, service discovery)—cleanly separated via the Sidecar pattern connected by a Service Plane (e.g., Istio) into a unified Service Mesh. On the UI side, teams pick between a pragmatic Monolithic UI and domain-aligned Microfrontends (Luca Mezzalira, 2025). Between services, communication uses protocol-aware heterogeneous interoperability—supporting polyglot stacks even to the extreme of 'Forced Heterogeneity' to prevent accidental class sharing.

**Operational Reuse: Sidecars, Service Plane, Service Mesh & Service Discovery** (**Figures 18-2 to 18-4**, pp. 553–559): Unlike SOA (which reused domain AND operational code together), Microservices **split domain coupling from operational coupling**. Every service needs consistent operational plumbing—**circuit breakers, logging, monitoring**—and letting each team roll or upgrade monitoring independently creates drift. The **Sidecar pattern** (**Figure 18-2**, pp. 554–555) extracts operational concerns into a separate component alongside each service (owned by a shared infrastructure/platform team so upgrading the sidecar updates every service uniformly). Wiring all sidecars to a **Service Plane** (integration software such as **Istio**, **Figure 18-3**, pp. 556–557) forms a **Service Mesh** (**Figure 18-4**, pp. 558–559)—turning every service into a mesh node controlled globally from one operational console. **Service Discovery**—often embedded in the service mesh and exposed via the API layer—automatically locates services on the network, monitors request volume/frequency, and spawns new instances to power microservice **elasticity** (p. 559).

**Frontends: Monolithic UI vs. Microfrontends** (**Figures 18-5 & 18-6**, pp. 559–563): Although the original pure bounded-context vision included the UI inside each microservice, web-app constraints lead to two real-world patterns: (1) **Monolithic User Interface** (**Figure 18-5**, pp. 560–561)—a single rich desktop, mobile, or JavaScript SPA frontend calling backend services through the API layer; and (2) **Microfrontends** (**Figure 18-6**, pp. 562–563)—decomposing the UI into independent UI components aligned in granularity and isolation with their matching backend microservices (citing **Luca Mezzalira, *Building Micro-Frontends, 2nd Edition*, O'Reilly, 2025**).

**Communication & Forced Heterogeneity** (pp. 563–565): Microservices use **protocol-aware heterogeneous interoperability**: (1) **Protocol-aware**—with no centralized integration hub, services must know/discover standardized calling protocols (REST, message queues, etc.); (2) **Heterogeneous**—fully polyglot, letting each service choose the best language, runtime, and database for its narrow scope; (3) **Interoperability**—services call one another across the network (or communicate asynchronously via Chapter 15's events/messages). The sidebar ***Forced Heterogeneity*** (p. 565) recounts a pioneering mobile-startup chief architect who mandated that **every development team use a different tech stack** (e.g., Java vs. .NET) specifically so teams would find it *impossible* to accidentally share classes—inverting corporate single-stack governance to match technology scale to each narrow problem scope.

### Principle: Decouple Domain Logic Completely While Standardizing Operational Plumbing via Sidecars & Mesh
- **Rule:** Never share domain libraries across services, but unify cross-cutting operational infrastructure (circuit breakers, logging, monitoring, discovery) through Sidecars managed by a Service Plane / Service Mesh.
- **Rationale:** Domain coupling breaks independent evolution, whereas operational inconsistency breaks production reliability and upgrades; Sidecars + Service Mesh solve the second without re-introducing the first.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Introduces Sidecar (Figure 18-2, pp. 554–555: circuit breaker, logging, monitoring), Service Plane connecting sidecars (Istio; Figure 18-3, pp. 556–557), holistic Service Mesh (Figure 18-4, pp. 558–559), and Service Discovery driving elasticity (p. 559).
- Contrasts Monolithic UI (Figure 18-5, pp. 560–561) with Microfrontends (Figure 18-6, pp. 562–563), citing Luca Mezzalira's Building Micro-Frontends, 2nd Edition (O'Reilly, 2025).
- Breaks down 'protocol-aware heterogeneous interoperability' into its 3 parts (pp. 563–564) and recounts the Forced Heterogeneity sidebar (mobile startup mandating Java vs. .NET across teams to make accidental class sharing impossible, p. 565).

**What we infer:**
- Notice how Sidecars + Service Mesh make polyglot microservices (like Forced Heterogeneity) operationally practical: an Envoy/Istio sidecar injects identical mTLS, tracing, and retries into both a Rust service and a Python service without duplicating SDKs.
- Microfrontends pay off primarily when many autonomous stream-aligned teams deploy UI slices independently; for 1–2 frontend teams, a Monolithic UI over microservices stays far simpler.

*The Istio sidecar operational policy example below is an original created example illustrating Figure 18-3's uniform operational control across polyglot services.*

### Worked Example (Created): Unifying Polyglot Services Under One Service Mesh Sidecar Policy
- **Scenario:** Three bounded contexts run on different stacks (`Catalog` in Go, `Pricing` in Python, `Billing` in Java), and security requires rolling out mTLS + uniform circuit breakers without touching business code.
- **Implementation:** Attach an identical sidecar proxy to every pod and configure circuit breaking and telemetry centrally through the Service Plane (Istio).

```text
# Service Plane Policy (applied uniformly across Go, Python & Java sidecars)
apiVersion: networking.istio.io/v1
kind: DestinationRule
metadata:
  name: uniform-circuit-breaker
spec:
  host: "*.prod.svc.cluster.local"
  trafficPolicy:
    tls: { mode: ISTIO_MUTUAL }
    outlierDetection:
      consecutive5xxErrors: 3
      baseEjectionTime: 30s
```

- **Outcome:** Platform engineers roll out mTLS and circuit-breaking upgrades across all polyglot teams simultaneously while domain teams remain 100% decoupled.

### How to Apply
1. Separate operational concerns (logging, monitoring, circuit breakers, mTLS, discovery) into a Platform-owned Sidecar rather than copy-pasting code or forcing shared domain libraries.
2. Adopt a Service Mesh (e.g., Istio) once service count makes individual operational upgrades painful (see Chapter 20 Table 20-1 trade-offs).
3. Start with a Monolithic UI unless multiple independent UI teams are blocking each other—then consider Microfrontends.
4. Standardize wire protocols (REST/gRPC/events) while allowing right-sized technology stacks per bounded context.
- **Where to use:** Medium-to-large polyglot microservice ecosystems struggling with inconsistent observability, resilience, or security rollouts.
- **When NOT to use:** Small 3-to-5 service systems where a full Istio Service Mesh and Microfrontend build pipeline add more operational overhead than value.
- **Verification:** Can your platform team upgrade logging, tracing, or circuit-breaker versions across every microservice without requiring code PRs in every domain repo?

### Trade-Offs & Common Mistakes
- **Monolithic UI vs. Microfrontends (Figs. 18-5 vs. 18-6)** Monolithic UI simplifies UX consistency, shared navigation, and bundle performance, while Microfrontends extend independent team deployment all the way to the browser at higher integration complexity.
- [Anti-pattern] Deploying a heavyweight Service Mesh before you have enough services or platform staff to justify its operational complexity.
- [Anti-pattern] Using polyglot 'Forced Heterogeneity' as an excuse for gratuitous stack sprawl when a small team cannot maintain 8 languages.
- [Anti-pattern] Embedding bespoke circuit-breaker and monitoring libraries differently in every microservice.

### Links
- [extended-by] **architecture-patterns/sec-20-1-reuse-hexagonal-and-service-mesh**: Chapter 20's orthogonal coupling analysis and Table 20-1 explicitly detail the full trade-offs of the Sidecar and Service Mesh patterns introduced here.

- **Search terms:** operational reuse sidecar pattern circuit breaker logging monitoring service plane Istio service mesh service discovery monolithic user interface microfrontends Luca Mezzalira protocol-aware heterogeneous interoperability forced heterogeneity Java .NET sidecar malha de serviços plano de serviço microfrontends heterogeneidade forçada

---

## §18.3 · Choreography vs. Orchestration, Sagas & Database-per-Service Topologies (pp. 565–585)

> **Plain idea:** Choreography keeps services maximally decoupled (e.g., `Customer wish list` calls `Customer demographics`), yet in complex workflows the first service mutates into an overloaded Front Controller—where a dedicated localized orchestrator (`Place order`) can concentrate workflow coupling cleanly. For cross-service transactions, the #1 rule is DON'T—fix service granularity instead! Only when conflicting '-ilities' truly force a split, use the Saga pattern with compensating transactions (undoing completed steps on error, generating heavy network traffic). Finally, Microservices is the ONLY style that mandates data partitioning: Database-per-Service is the default, while at most 5–6 services may share one database inside a deliberately broader bounded context.

**Choreography vs. Orchestration** (**Figures 18-7 to 18-10**, pp. 565–574): In **Choreography** (no central mediator), each service calls peers as needed: in **Figure 18-7** (p. 568), a user asks *'Get wish list for customer 123'* and `Customer wish list` calls `Customer demographics` (`get_name` -> `'Mark'`). In **localized Orchestration** (**Figure 18-8**, p. 570), a dedicated mediator service (`ReportCustomerInformation`) coordinates calls for *'Get all data for customer 123'*. For complex workflows like *'Place an order to purchase a book'*, pure choreography (**Figure 18-9**, p. 572) forces `Order placement` (`Workflow owner`) to act as a **Front Controller** coordinating `Payment` (`pay_for_order`) and `Inventory` (`update_inventory`) *on top of* its own domain work—adding complexity; localized orchestration (**Figure 18-10**, p. 574) isolates coordination in a dedicated `Place order` mediator so `Order placement`, `Inventory`, and `Payment` stay cleaner, trading off localized coupling.

**Transactions and Sagas** (**Figures 18-11 & 18-12**, pp. 574–579): Cross-service transactions violate bounded-context decoupling and create the worst form of dynamic connascence: **connascence of value**. The authors' #1 advice (**Tip**, p. 575): **don't do distributed transactions across microservices—fix your service granularity instead!** (And second **Tip**, p. 579: if cross-service transactions dominate the system, Microservices is probably the wrong style!) Only when conflicting architecture characteristics truly force separate services, use a **Saga pattern** (named after epic multi-event tales; **8 transactional Saga patterns** are covered deeply in Chapter 12 of *Software Architecture: The Hard Parts*, 2021, with Pramod Sadalage and Zhamak Dehghani). On the happy path (**Figure 18-11**, p. 577, *'Register a new customer'*), a mediator updates `Customer profile` and `Credit card wallet`. On error (**Figure 18-12**, pp. 578–579), a **compensating transaction framework** executes **7 exact steps**: (1) Request arrives at mediator -> (2) Mediator calls `Credit card wallet` -> (3) `Credit card wallet` succeeds (often held in `pending` state) -> (4) Mediator calls `Customer profile` -> (5) `Customer profile` **fails** -> (6) Mediator sends a **compensating undo request** to `Credit card wallet` -> (7) Mediator returns error to user—creating significant network coordination traffic and edge-case complexity when concurrent requests read `pending` state.

**Data Topologies: Database-per-Service vs. Broader Bounded Context** (**Figures 18-13 to 18-15**, pp. 579–585): Microservices is the **only architecture style that mandates separating data**—neither monolithic DBs nor large domain DBs work. Sharing one monolithic DB across **60 microservices** (**Figure 18-13**, p. 580) destroys **change control** (renaming a column or dropping a table forces coordinated edits, testing, and releases across five dozen deployables), **shatters the physical bounded context**, bottlenecks **scalability/elasticity** (exhausting connection pools -> waits and timeouts), and creates a **single point of failure** (DB maintenance/failure takes down the whole ecosystem). Therefore the default is **Database-per-Service** (**Figure 18-14**, p. 582): each microservice exclusively owns its private database/schema, forcing other services to access data via contracts and letting any team swap DB types (e.g., relational -> document) independently. When performance or shared writes genuinely demand it, **a few services may share a database** (**Figure 18-15**, p. 584)—**recommended maximum: no more than 5 or 6 services**—forming a deliberately **broader bounded context** (e.g., separate payment-type services for credit card, gift card, PayPal, rewards points, or separate shipping-method services sharing one DB), trading off harder schema change control and potential scale/fault-tolerance impact.

### Principle: Fix Granularity Before Reaching for Sagas, and Enforce Database-per-Service (≤5–6 Max in a Broader Context)
- **Rule:** Treat frequent cross-service transactions as a granularity smell; default to Database-per-Service, cap any justified shared-DB broader bounded context at 5–6 services, and use Saga compensating transactions only as a deliberate exception.
- **Rationale:** Cross-service transactions introduce connascence of value, pending-state race conditions, and heavy compensation traffic, while sharing a DB across dozens of services destroys bounded contexts, connection pools, and independent deploys.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Illustrates Choreography (`Customer wish list` -> `Customer demographics` `get_name`/`"Mark"`, Fig. 18-7, p. 568), localized Orchestration (`ReportCustomerInformation`, Fig. 18-8, p. 570), Front Controller complex choreography (`Order placement` -> `Payment`/`Inventory`, Fig. 18-9, p. 572), and complex orchestration (`Place order`, Fig. 18-10, p. 574).
- Warns cross-service transactions create connascence of value; issues two Tips ('fix service granularity' p. 575; 'if dominant, microservices is wrong' p. 579); walks through Saga happy path (Fig. 18-11) and 7-step compensating transaction on error with `pending` state (Fig. 18-12, pp. 576–579), citing 8 Saga patterns in Ch. 12 of Software Architecture: The Hard Parts (2021).
- Declares Microservices the ONLY style requiring separated data; illustrates 60-service monolithic DB hazards (Fig. 18-13, p. 580), Database-per-Service (Fig. 18-14, p. 582), and broader bounded context sharing a DB among at most 5–6 services (credit card/gift card/PayPal/rewards or shipping methods; Fig. 18-15, pp. 583–585).

**What we infer:**
- When evaluating whether to merge `Customer profile` and `Credit card wallet` vs. building a Figure 18-12 Saga, check if both services share identical scalability/compliance needs—if yes, merging eliminates the Saga completely.
- Monitoring DB connection-pool saturation per service provides early warning whenever a shared broader-bounded-context DB starts creeping past the 5–6 service threshold.

*The compensating Saga state machine below is an original created example implementing Figure 18-12's exact 7-step registration rollback with `pending` states.*

### Worked Example (Created): Implementing Figure 18-12's 7-Step Compensating Saga with `PENDING` State Safety
- **Scenario:** PCI-DSS compliance forces `CreditCardWallet` into a hardened separate quantum from `CustomerProfile`, yet new customer registration must succeed atomically across both.
- **Implementation:** Coordinate via a localized `CustomerRegistrationSaga` mediator using `PENDING` states and idempotent compensating undo calls on failure.

```text
async function registerCustomerSaga(cmd) {
  // Step 1->2->3: Create wallet record in PENDING state
  const wallet = await walletClient.createPending(cmd.cardToken, cmd.sagaId);
  try {
    // Step 4: Create customer profile
    const profile = await profileClient.createActive(cmd.profile, cmd.sagaId);
    await walletClient.confirmActive(wallet.id, cmd.sagaId);
    return { status: 'REGISTERED', profileId: profile.id };
  } catch (err) {
    // Step 5 (Profile FAILED) -> Step 6: Compensating undo on Wallet!
    await walletClient.compensateCancel(wallet.id, cmd.sagaId);
    // Step 7: Propagate failure back to caller
    throw new SagaRolledBackError('Customer registration rolled back', { cause: err });
  }
}
```

- **Outcome:** No orphaned active credit-card record survives a failed profile write, while PCI isolation remains intact—and idempotency keys (`sagaId`) protect against Fallacy #10 compensating retries.

### How to Apply
1. Prefer Choreography for simple 2-service interactions; introduce a localized workflow Orchestrator when a domain service starts mutating into a bloated Front Controller.
2. Before implementing a Saga, ask whether merging the two services fixes granularity and eliminates distributed transactions.
3. Default strictly to Database-per-Service; only allow a shared DB inside a documented broader bounded context of <=5–6 closely related services.
4. When a Saga is genuinely required, implement explicit `PENDING` states, idempotent compensations, and failure recovery for failed compensations (Fallacy #10).
- **Where to use:** Designing microservice workflows, resolving cross-service consistency conflicts, and decomposing shared legacy databases.
- **When NOT to use:** Do not build Sagas across 10+ tightly coupled tables that all belong to one business transaction—keep them in one coarser service or modular monolith.
- **Verification:** Can you rename a column in Service A's database without deploying or testing more than Service A (or at most 5–6 services inside a documented broader bounded context)?

### Trade-Offs & Common Mistakes
- **Database-per-Service vs. Broader Bounded Context Shared DB (≤5–6 services)** Database-per-Service delivers peak change control, polyglot freedom, scalability, and fault isolation, while sharing a DB across ≤5–6 sibling services (e.g., payment types) avoids complex data sync at the cost of coordinated schema deployments.
- [Anti-pattern] Sharing a monolithic DB across 60 microservices (destroying bounded contexts, connection pools, availability, and change control).
- [Anti-pattern] Over-using Sagas to patch overly tiny service boundaries instead of fixing granularity.
- [Anti-pattern] Letting a choreographed domain service silently morph into a giant Front Controller orchestrating unrelated workflows.

### Links
- [extended-by] **arch-hard-parts/ch12**: Richards and Ford explicitly reference Chapter 12 of Software Architecture: The Hard Parts (2021) for all eight transactional Saga patterns.
- [builds-on] **modularity/sec-3-2-cohesion-coupling-connascence**: Cross-service transactions exemplify Chapter 3's worst dynamic connascence—connascence of value—requiring coordinated updates across separate processes.

- **Search terms:** choreography orchestration Front Controller ReportCustomerInformation Place order Saga pattern compensating transactions pending state 7 steps connascence of value The Hard Parts 8 Saga patterns database per service 60 services monolithic DB broader bounded context 5 6 services coreografia orquestração transações compensatórias banco por serviço

---

## §18.4 · Cloud & Serverless, Common Risks (Grains of Sand), Governance, Team Topologies, 2e Ratings & Medical Monitoring Case Study (pp. 585–596)

> **Plain idea:** Microservices is 'cloud-native'—and Serverless (AWS Lambda, Google Cloud Functions, Azure Functions) is a deployment model of Microservices, NOT a separate architecture style! Four major risks dominate: Grains of Sand (services too small, coined by Mark Richards in 2016), excessive inter-service chat, over-sharing data, and sharing custom code libraries (JAR/DLL) that break bounded contexts. Govern static coupling via SBOMs/dependency tools and dynamic coupling via consistent inter-service logs or ZooKeeper/config registration; align with domain-based stream-aligned teams + platform sidecars; and weigh its unmatched seven 5★ superpowers against $$$$$ cost, 1★ Simplicity, and 2★ Responsiveness—beautifully demonstrated by a 6-vital-sign Medical Patient Monitoring system.

**Cloud Considerations & Serverless** (pp. 585–586): Microservices can run on-premises via **Kubernetes** or **Cloud Foundry**, yet fit cloud environments so naturally they are called **'cloud-native'** (on-demand VMs, containers, managed DBs, AWS services). Crucially, Richards and Ford explicitly explain why **Serverless** (**AWS Lambda, Google Cloud Functions, Azure Functions**) is NOT listed as a separate architecture style: **Serverless is a deployment model of the Microservices architecture style**, because an on-demand single-purpose function matches the exact definition of a fine-grained microservice (and teams deploy microservices equally smoothly as Kubernetes containers or serverless functions).

**Four Common Risks & Governance** (pp. 586–589): (1) **Grains of Sand antipattern** (coined by **Mark Richards in 2016**; expanded in Ch. 7 of *Software Architecture: The Hard Parts*)—making services too fine-grained like grains of sand on a beach (remembering *micro* refers to single purpose, not small size); (2) **Excessive inter-service communication** (workflow chatter or data-fetch hops—fixed by consolidating into coarser services); (3) **Over-sharing data** (degrading change control, scale, fault tolerance, agility); (4) **Code reuse & shared custom libraries (JARs/DLLs)**—breaking bounded contexts so a shared-library edit risks breaking unrelated services even with versioning. **Governance** fights structural decay across **static coupling** (shared libraries AND communication contracts—explicitly noting on p. 588 that *even when architects use asynchronous communication protocols to dynamically decouple services, those services remain statically coupled via their shared communication contract regardless of protocol type*—monitored via **SBOMs / Software Bills of Materials**, deployment scripts, and dependency-management tools) and **dynamic coupling** (much harder to measure! Governed via two techniques: (a) **inter-service call logging**—emitting caller/callee/protocol logs via a consistent compile-time logging API library and analyzing them with fitness functions; and (b) **startup registry entries**—on first startup, each service registers a JSON map of its outgoing inter-service calls to a custom config server or **Apache ZooKeeper** so architects can query the live ecosystem call graph).

**Team Topologies & 2nd Edition Style Ratings** (**Figure 18-16**, pp. 589–593): Strictly domain-partitioned, Microservices work best with **cross-functional domain-aligned teams** and **poorly with technically partitioned teams** (UI, backend, DBA silos). Across Team Topologies: **Stream-aligned teams** thrive when streams match bounded contexts (if streams cut across many services, realign granularity or pick another style); **Enabling teams** deliver specialized shared capabilities non-intrusively and partner with Platform teams on sidecars; **Complicated-subsystem teams** isolate hard sub-domains cleanly at service boundaries; **Platform teams** build and maintain shared Sidecars, Service Mesh, APIs, and DevOps automation. **Exact 2e Ratings (Figure 18-16, p. 592)**: **Overall cost = `$$$$$`** (the only 5-dollar style!), **Partitioning type = `Domain`**, **Number of quanta = `1 to many`**, **Simplicity = `1★`**, **Modularity = `5★`**, **Maintainability = `5★`**, **Testability = `5★`**, **Deployability = `5★`**, **Evolvability = `5★`**, **Responsiveness = `2★`** (network hops + per-endpoint security checks + multi-service data latency—mitigated via caching, replication, and choreography), **Scalability = `5★`**, **Elasticity = `4★`**, and **Fault tolerance = `5★`** (built on the DevOps automation revolution).

**Canonical Use Case: Medical Patient Monitoring System** (**Figure 18-17**, pp. 593–596): Systems with high functional and data modularity shine in Microservices. In a hospital patient monitoring system, **six independent vital-sign microservices**—**`Heart Rate service`, `Blood Pressure service`, `Oxygen Level service`, `Blood Sugar service`, `Respiration Rate service`, and `Body Temperature service`**—each maintain their own private **Database** for readings and history (with occasional cross-signal collaboration, e.g., Heart Rate consulting a Sleep Monitoring service). All six publish asynchronously upward to a shared **`Display vital signs service`** (bedside room monitor) and downward to a shared **`Alert Staff service`** (notifying nurses/doctors on anomalies). This showcases three microservices superpowers: **Fault tolerance** (one vital-sign service crashing leaves the other five fully operational), **Testability** (editing Blood Pressure tests a tiny isolated scope), and **Evolvability** (adding a new vital-sign monitor touches zero existing services). Further reading recommended (p. 596): Sam Newman (*Building Microservices, 2nd Ed.*, 2021), Luca Mezzalira (*Building Micro-Frontends, 2nd Ed.*, 2025), and Mark Richards (*Microservices vs. Service-Oriented Architecture*, 2016; *Microservices AntiPatterns and Pitfalls*, 2016).

### Principle: Treat Microservices as an Evolutionary Powerhouse—Not a Free Default—and Govern Both Static & Dynamic Coupling
- **Rule:** Adopt Microservices only when its 5★ engineering, scalability, and fault-tolerance superpowers outweigh $$$$$ cost, 1★ Simplicity, and 2★ Responsiveness—and continuously govern static (SBOM/contracts) and dynamic (logs/ZooKeeper call graph) coupling to prevent Grains of Sand decay.
- **Rationale:** Without active coupling governance and domain-aligned teams, microservices rapidly lose their agility advantage and devolve into high-cost, slow distributed monoliths.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Explains cloud-native fit (Kubernetes, Cloud Foundry, AWS) and explicitly classifies Serverless (AWS Lambda, Google Cloud Functions, Azure Functions) as a deployment model of Microservices rather than a separate style (pp. 585–586).
- Lists 4 common risks: Grains of Sand (coined by Mark Richards in 2016; Ch. 7 of The Hard Parts), excessive inter-service chatter, over-sharing data, and shared custom code libraries (JARs/DLLs) fracturing bounded contexts (pp. 586–587).
- Details governance of static coupling (SBOMs, deploy scripts, dependency managers, contracts) and dynamic coupling (consistent logging API library + fitness functions; startup JSON call-map registration to config server / Apache ZooKeeper) (pp. 587–589).
- Maps all 4 Team Topologies (pp. 589–590), presents Figure 18-16 exact 2e ratings ($$$$$, Domain, 1 to many; seven 5★ traits; 4★ Elasticity; 2★ Responsiveness; 1★ Simplicity, pp. 591–593), walks through the 6-vital-sign Medical Patient Monitoring System (Figure 18-17, pp. 593–596), and recommends 4 books (Newman 2021, Mezzalira 2025, Richards 2016 x2).

**What we infer:**
- Because Microservices scores 2★ in Responsiveness, teams must treat caching, data replication, and async choreography as first-class performance tools rather than afterthoughts.
- Comparing Figure 18-16 (`$$$$$`, 2★ Responsiveness, 5★ all Engineering) with Figure 16-18 (Space-Based: `$$$$`, 5★ Responsiveness/Elasticity, 1★ Testability) immediately clarifies why the two distributed styles solve completely opposite primary drivers.

*The startup ZooKeeper dynamic-coupling manifest & SBOM check below is an original created example implementing Section 18.6's static and dynamic governance techniques.*

### Worked Example (Created): Governing Static (SBOM) & Dynamic (Startup Call-Map Registry) Coupling Across Microservices
- **Scenario:** An ecosystem of 35 microservices is drifting toward Grains of Sand chatter and shared custom domain JARs.
- **Implementation:** Pair an automated CI SBOM check (flagging shared custom domain packages) with a startup JSON registration to a central config/ZooKeeper service for dynamic call-graph fitness checks.

```text
// 1. Startup Registry Manifest pushed to ZooKeeper / Config Server (/call-graph/heart-rate)
{
  "service": "heart-rate-service",
  "outboundCalls": [
    { "target": "display-vital-signs", "protocol": "async-event" },
    { "target": "alert-staff",         "protocol": "async-event" },
    { "target": "sleep-monitoring",    "protocol": "http-sync" }
  ]
}
// 2. Dynamic Coupling Fitness Function: FAIL if any service exceeds 4 sync outbound targets
// 3. Static Coupling Fitness Function (SBOM): FAIL if >2 services depend on any internal domain pkg
```

- **Outcome:** Architects gain an always-fresh map of inter-service call fan-out and catch Grains of Sand chatter or shared domain JAR creep on the very first PR.

### How to Apply
1. Confirm your domain has natural functional & data modularity (like 6 independent vital signs) and that organizational DevOps maturity supports $$$$$ cost.
2. Choose containers (Kubernetes) or Serverless (Lambda/Cloud Functions) purely as deployment models fitting each microservice's workload.
3. Enforce static coupling checks via SBOMs/dependency scanners and dynamic coupling checks via standardized inter-service logging or startup call-map registration.
4. Organize around domain-aligned stream teams supported by Platform teams maintaining Sidecars and DevOps pipelines.
- **Where to use:** Large, fast-evolving, highly modular domains requiring independent scaling, extreme fault isolation, and high-velocity multi-team continuous delivery.
- **When NOT to use:** Small teams, tight budgets, latency-sensitive monolithic transactions (2★ Responsiveness), or organizations organized into rigid UI/Backend/DBA technical silos.
- **Verification:** Can you add a brand-new bounded-context service (like a 7th vital-sign monitor) and deploy it to production without editing, retesting, or redeploying any existing service?

### Trade-Offs & Common Mistakes
- **Seven 5★ Engineering/Scale/Fault-Tolerance superpowers vs. $$$$$ Cost, 1★ Simplicity & 2★ Responsiveness** No other style matches Microservices' combined modularity, evolvability, deployability, testability, maintainability, scalability, and fault tolerance—yet it carries the highest cost ($$$$$) and low responsiveness due to network, security, and data-hop latency.
- [Anti-pattern] Grains of Sand (Mark Richards, 2016): slicing services too fine until network chatter overwhelms business work.
- [Anti-pattern] Treating Serverless as an architecture style instead of a microservice deployment model.
- [Anti-pattern] Sharing custom domain JARs/DLLs across services, quietly dissolving bounded contexts.
- [Anti-pattern] Running microservices with technically partitioned UI/Backend/DBA silo teams.

### Links
- [applied-in] **choosing-the-appropriate-architecture-style/sec-19-3-case-studies-silicon-sandwiches-and-ggg**: Chapter 19 directly applies this Microservices style to the distributed Going, Going, Gone online auction case study (Figures 19-5 & 19-6).

- **Search terms:** cloud-native serverless AWS Lambda Google Cloud Functions Azure Functions deployment model Kubernetes Cloud Foundry Grains of Sand Mark Richards 2016 shared JAR DLL SBOM ZooKeeper dynamic coupling governance team topologies Figure 18-16 $$$$$ 5 stars medical patient monitoring Heart Rate Blood Pressure Oxygen Level Blood Sugar Respiration Rate Body Temperature Display vital signs Alert Staff Sam Newman Luca Mezzalira serverless grãos de areia monitoramento médico

---

## All 17 Inspected Figures (Original Redraws)

### Figure 18-1 (p. 549, PDF 549) — Topology of the Microservices Architecture Style
- **What it shows:** Client requests entering an API layer fronting five independently deployed single-purpose Services (some scaled to multiple stacked instances), each encapsulating its own Modules and private Database, with optional sync/async inter-service links.
- **How to read:** Notice every blue vertical column is a self-contained bounded context (process + modules + private DB) capable of scaling independently.
- **Key insight:** Physical process and database isolation eliminates multi-tenant contention and creates true independent architecture quanta.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-1.svg

```text
  [Client Requests] -> [API Layer] -> [Svc 1 + DB1] [Svc 2 + DB2] [Svc 3 + DB3] [Svc 4 + DB4] [Svc 5 + DB5]
```

### Figure 18-2 (p. 555, PDF 555) — The Sidecar Pattern in Microservices
- **What it shows:** Two microservices each separating Domain components from an operational Sidecar component (Circuit breaker, Logging, Monitoring, ...) paired with its own Database.
- **How to read:** Compare the top domain grid (unique per service) against the identical bottom operational box (reusable across every service).
- **Key insight:** Sidecars enable clean operational reuse and centralized infrastructure upgrades without introducing domain coupling.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-2.svg

```text
  [Service 1: Domain | Sidecar(CB,Log,Mon) | DB]   [Service 2: Domain | Sidecar(CB,Log,Mon) | DB]
```

### Figure 18-3 (p. 557, PDF 557) — The Service Plane Connects Sidecars into a Service Mesh
- **What it shows:** Two microservices with detached Sidecars (Circuit breaker, Logging, Monitoring) wired horizontally into a central vertical Service plane (e.g., Istio).
- **How to read:** Notice that domain services and databases never touch the Service plane directly—only their uniform Sidecars do.
- **Key insight:** A Service Plane (like Istio) turns isolated per-service sidecars into a consistently governed Service Mesh.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-3.svg

```text
  [Svc 1 + DB1 / Sidecar] ---> [ Service Plane (Istio) ] <--- [Sidecar / Svc 2 + DB2]
```

### Figure 18-4 (p. 559, PDF 559) — Service Mesh Forming a Holistic Operational View of Microservices
- **What it shows:** A grid of microservices (each split into green domain half and blue sidecar half) linked exclusively across their blue sidecar halves by red mesh connections.
- **How to read:** Observe how every red mesh line attaches strictly to the blue sidecar side, leaving the green domain halves completely independent.
- **Key insight:** The service mesh provides a single global console for operational coupling (monitoring, logging, discovery) orthogonal to domain boundaries.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-4.svg

```text
  [Dom|SC]===mesh===[Dom|SC]===mesh===[Dom|SC]   (Domain isolated; Sidecars globally meshed)
```

### Figure 18-5 (p. 561, PDF 561) — Microservices Architecture with a Monolithic User Interface
- **What it shows:** A single Monolithic user interface (web SPA, mobile, or rich desktop) communicating through an API layer to five isolated backend microservices.
- **How to read:** Compare the unified top UI box against the five partitioned backend service columns below.
- **Key insight:** A monolithic frontend is the pragmatic default when web constraints or small UI teams make splitting the UI unnecessary.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-5.svg

```text
  [     Monolithic User Interface     ] -> [API Layer] -> [Svc1+DB1] [Svc2+DB2] ... [Svc5+DB5]
```

### Figure 18-6 (p. 563, PDF 563) — Microfrontend Pattern in Microservices
- **What it shows:** A Microfrontend container composed of five independent UI components communicating through the API layer to matching backend microservices.
- **How to read:** Trace vertical alignment from each independent UI component down through the API layer to its corresponding backend service.
- **Key insight:** Microfrontends extend bounded-context granularity and independent deployability into the user interface layer.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-6.svg

```text
  [UI Comp 1][UI Comp 2][UI Comp 3][UI Comp 4][UI Comp 5] -> [API Layer] -> [Svc 1..5 + DB 1..5]
```

### Figure 18-7 (p. 568, PDF 568) — Using Choreography in Microservices to Manage Coordination
- **What it shows:** User request 'Get wish list for customer 123' enters via API layer to Customer wish list, which directly calls Customer demographics (get_name -> 'Mark') and returns the combined result.
- **How to read:** Notice the absence of any central mediator box—peer services communicate directly.
- **Key insight:** Choreography preserves microservices' decoupled bounded-context philosophy for straightforward peer collaborations.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-7.svg

```text
  User -> [API] -> [Customer wish list] --get_name--> [Customer demographics]
                   [Customer wish list] <--"Mark"---- [Customer demographics]
```

### Figure 18-8 (p. 570, PDF 570) — Using Orchestration in Microservices
- **What it shows:** User request 'Get all data for customer 123' routes through the API layer to a dedicated localized orchestrator (ReportCustomerInformation) that calls both Customer wish list and Customer demographics.
- **How to read:** Compare with Figure 18-7: a stateless mediator service now sits between the API layer and the two domain services.
- **Key insight:** Localized orchestrator services let teams aggregate multi-service workflows cleanly without re-creating a global enterprise ESB.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-8.svg

```text
  User -> [API] -> [ReportCustomerInformation] -> [Customer wish list] & [Customer demographics]
```

### Figure 18-9 (p. 572, PDF 572) — Using Choreography for a Complex Business Process (Front Controller)
- **What it shows:** User request 'Place an order to purchase a book' hits Order placement (Workflow owner), which coordinates Payment (pay_for_order) and Inventory (update_inventory) alongside its own domain responsibilities.
- **How to read:** Notice Order placement wearing two hats: core order-placement domain service AND Front Controller workflow coordinator.
- **Key insight:** In complex choreographed flows, the entry service turns into a Front Controller whose dual responsibilities increase coupling and complexity.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-9.svg

```text
  User -> [API] -> [Order placement (Workflow owner)] ..pay_for_order..> [Payment]
                                                      ..update_inventory.> [Inventory]
```

### Figure 18-10 (p. 574, PDF 574) — Using Orchestration for a Complex Business Process
- **What it shows:** User request 'Place an order to purchase a book' hits a dedicated Place order mediator (Workflow owner) that orchestrates Order placement, Inventory, and Payment separately.
- **How to read:** Compare with Figure 18-9: workflow coordination is extracted into Place order, freeing Order placement to stay focused on its single domain job.
- **Key insight:** When a domain workflow is inherently coupled, concentrating orchestration in a dedicated mediator keeps participating services cleaner.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-10.svg

```text
  User -> [API] -> [Place order (Workflow owner)] ..> [Order placement], [Inventory], [Payment]
```

### Figure 18-11 (p. 577, PDF 577) — The Saga Pattern in Microservices Architecture
- **What it shows:** User request 'Register a new customer' goes through the API layer to a Saga mediator coordinating synchronous updates across Customer profile and Credit card wallet (each with its own DB) inside a dashed transaction boundary.
- **How to read:** Follow green request/response pairs from the mediator to both enclosed services when every step succeeds.
- **Key insight:** Sagas coordinate cross-service atomicity only when conflicting architecture characteristics prevent merging two services into one.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-11.svg

```text
  User -> [API] -> [Saga Mediator] <==> { [Customer profile + DB] , [Credit card wallet + DB] }
```

### Figure 18-12 (p. 579, PDF 579) — Saga Pattern Compensating Transactions for Error Conditions
- **What it shows:** Exact 7-step failure flow: (1) Request arrives -> (2) Call Credit card wallet -> (3) Wallet succeeds -> (4) Call Customer profile -> (5) Profile FAILS (red dashed) -> (6) Mediator sends compensating undo to Credit card wallet (red dashed) -> (7) Mediator returns error to user.
- **How to read:** Follow numbers 1 through 7 in sequence—notice how green forward calls (1–4) reverse into red dashed compensating calls (5–7).
- **Key insight:** Compensating transactions generate heavy network traffic and subtle `pending`-state edge cases—reinforcing why fixing granularity beats distributed transactions.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-12.svg

```text
  1:User->Med | 2:Med->Wallet | 3:Wallet OK->Med | 4:Med->Profile | 5:Profile FAIL->Med | 6:Med UNDO->Wallet | 7:Med ERR->User
```

### Figure 18-13 (p. 580, PDF 580) — Controlling Change with a Monolithic Database Is Very Difficult
- **What it shows:** Six microservices wired into one shared Monolithic DB; a single red change triangle on the database triggers red impact triangles across four separate services (representing 60 services coupled to one schema).
- **How to read:** Trace from the red Δ on the database upward to every red-flagged service that must be edited, tested, and released together.
- **Key insight:** A monolithic database breaks microservices' bounded contexts, change control, connection-pool scalability, and fault isolation simultaneously.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-13.svg

```text
  [Svc1 Δ] [Svc2 Δ] [Svc3 Δ] [Svc4] [Svc5] [Svc6 Δ] ---> (Monolithic DB Δ)  [Ripple blast radius!]
```

### Figure 18-14 (p. 582, PDF 582) — Database-per-Service Pattern (Typical Microservices Topology)
- **What it shows:** Eight independent microservices each paired 1-to-1 with its own private Database or isolated schema.
- **How to read:** Contrast directly with Figure 18-13: zero shared arrows cross between services and databases.
- **Key insight:** Database-per-Service preserves physical bounded contexts, isolates schema edits, enables polyglot persistence, and maximizes scale and fault tolerance.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-14.svg

```text
  [Svc1]->(DB1)  [Svc2]->(DB2)  [Svc3]->(DB3)  ...  [Svc8]->(DB8)  (Strict 1-to-1 data ownership)
```

### Figure 18-15 (p. 584, PDF 584) — Sharing Data Among a Few Microservices Inside a Broader Bounded Context
- **What it shows:** A dashed bounded-context boundary enclosing three sibling microservices (e.g., payment types or shipping methods) sharing one common database.
- **How to read:** Notice the outer dashed rectangle—the shared database stays strictly private to those few sibling services (recommended max: 5–6).
- **Key insight:** Sharing a DB among at most 5–6 tightly related microservices is a valid pragmatic broader bounded context, trading off coordinated schema changes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-15.svg

```text
  +--- Broader Bounded Context (<= 5-6 Services) ---+
  |  [CreditCard]   [PayPal]   [GiftCard] -> (DB)   |
  +-------------------------------------------------+
```

### Figure 18-16 (p. 592, PDF 592) — Microservices Architecture Characteristic Ratings (2nd Edition)
- **What it shows:** 2nd Edition star-rating card: Cost $$$$$, Domain partitioning, 1 to many quanta; seven 5★ ratings (Modularity, Maintainability, Testability, Deployability, Evolvability, Scalability, Fault tolerance); 4★ Elasticity; 2★ Responsiveness; 1★ Simplicity.
- **How to read:** Notice the extreme polarization: seven 5★ peaks versus $$$$$ cost, 1★ Simplicity, and 2★ Responsiveness.
- **Key insight:** Microservices maximizes engineering velocity, evolvability, scale, and fault tolerance—but demands the highest budget ($$$$$) and active latency mitigation.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-16.svg

```text
  Cost: $$$$$ | Part: Domain | Quanta: 1 to many
  5★: Mod, Maint, Test, Deploy, Evolv, Scale, FaultTol | 4★: Elasticity | 2★: Responsiveness | 1★: Simplicity
```

### Figure 18-17 (p. 595, PDF 595) — Medical Patient Monitoring System Implemented with Microservices
- **What it shows:** Six independent vital-sign microservices (Heart Rate, Blood Pressure, Oxygen Level, Blood Sugar, Respiration Rate, Body Temperature), each owning a private Database and publishing asynchronously up to Display vital signs service and down to Alert Staff service.
- **How to read:** Notice how each vital sign forms an autonomous vertical quantum while two shared services handle bedside display and clinical alerts asynchronously.
- **Key insight:** High natural domain and data modularity unlocks microservices' best traits: fault isolation (1 vital sign failing spares the rest), tiny test scope, and frictionless addition of new monitors.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-17.svg

```text
                     +---(async)---> [Display vital signs service]
  [HeartRate+DB] [BP+DB] [O2+DB] [Sugar+DB] [Resp+DB] [Temp+DB]
                     +---(async)---> [Alert Staff service]
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [CONTRADICTS] Istio Ambient Mode GA (Istio 1.24+, Nov 2024–2025): Node-Level ztunnel & Waypoint Proxies Eliminate Per-Pod Sidecar Overhead (2024-11-07)
- **Primary source:** https://istio.io/latest/blog/2024/ambient-reaches-ga/ (Istio Technical Oversight Committee (CNCF Graduated Project) · Istio Official Blog — Ambient Mode Reaches General Availability)
- **What changed:** Istio's sidecar-less Ambient Mode reached General Availability with Istio 1.24 and matured throughout 2025 releases, splitting mesh functionality into a lightweight per-node Layer-4 proxy (`ztunnel` for mTLS, identity, and L4 telemetry) and optional per-namespace Layer-7 `waypoint` proxies—removing the mandatory per-pod sidecar container that previously caused heavy memory overhead, pod startup races, and invasive upgrades across large microservice fleets.
- **Relation to Ch. 5:** Partially contradicts Chapter 18 (Figs. 18-2..18-4) and Chapter 20 (Table 20-1), which treat per-service Sidecars as the necessary implementation of a Service Mesh and cite per-platform sidecar overhead/complexity as an unavoidable trade-off—while confirming FSA2's deeper Chapter 20 principle ('identify the orthogonal operational-reuse pattern first, then pick the fittest implementation').
- **Engineering takeaway:** When adopting a Kubernetes Service Mesh in 2025–2026 for mTLS and cross-cutting observability, evaluate sidecar-less Ambient Mode before paying the RAM and lifecycle tax of injecting a proxy container into every pod.
