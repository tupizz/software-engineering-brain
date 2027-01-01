# FSA2 Chapter 11: Modular Monolith Architecture Style

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 268–287 (PDF 268–287)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch11-modular-monolith-architecture
- **Verification:** 10/10 (2027-01-01) · Ledger 28/28 extracted

> **Plain-language summary:** Newly added in the 2nd Edition due to widespread DDD and domain-partitioning adoption, the Modular Monolith deploys as a single monolithic unit (WAR, EAR, .NET assembly; quantum = 1) whose code is organized around business domains/modules (`com.app.<domain>`) rather than technical layers. Modules can be structured inside one repository (Monolithic structure, simple but needing strict governance against Big Ball of Mud) or as standalone JAR/DLL artifacts assembled at deploy time (Modular structure, cleaner boundaries but risking JAR/DLL Hell if chatty), communicating via Peer-to-Peer or a decoupling Mediator, enforced by automated namespace/coupling fitness functions (ArchUnit, ArchUnitNet, NetArchTest, PyTestArch, TSArch) and demonstrated end-to-end with the EasyMeals restaurant system.

## §11.1 · Modular Monolith Topology & Monolithic vs. Modular Structure Options (pp. 268–272)

> **Plain idea:** Added as a brand-new chapter in the 2nd Edition, the Modular Monolith deploys as one monolithic artifact (WAR, EAR, .NET assembly) whose third namespace node is a domain (`com.app.customer.profile`) instead of a technical layer (`com.app.presentation.customer.profile`). Teams choose between two structural options: Monolithic Structure (one repository split by top-level directories—simplest, best when modules must interact, needs strict governance) versus Modular Structure (independent JAR/DLL artifacts assembled at deploy time—cleanest boundaries and separate team repos, loses effectiveness when modules chat frequently).

Added to the **2nd Edition** following the explosive adoption of Domain-Driven Design (DDD) and domain partitioning since the 2020 first edition (p. 268), the **Modular Monolith** has an isomorphic shape of a **single deployment unit** (a Java WAR/EAR, a single .NET assembly) with functionality grouped by **business domain area** (**Figure 11-1**, p. 269). Contrast namespaces directly against Layered Architecture: Layered puts the technical layer in the third node (`com.app.presentation.customer.profile`), whereas Modular Monolith puts the **domain** in the third node (`com.app.customer.profile`), optionally nesting technical sub-packages *inside* the domain (`com.app.customer.profile.presentation`, `com.app.customer.profile.business`).

Domains (or subdomains) are called **modules**, organized via **two structural options** (pp. 269–272): **1. Monolithic Structure (Figure 11-2, pp. 270–271):** All modules live in a **single source repository** delineated by top-level directories/namespaces (`com.orderentry.orderplacement`, `inventorymanagement`, `paymentprocessing`, `notification`, `fulfillment`, `shipping`). It is simplest to maintain, test, and deploy, and handles inter-module interaction smoothly—but because everything sits in one repo, developers easily over-reuse code and over-communicate between modules, rapidly degrading a clean modular monolith into an unstructured **Big Ball of Mud** unless strict automated governance is enforced.

**2. Modular Structure (Figure 11-3, pp. 271–272):** Each module is packaged as an **independent, autonomous build artifact** (e.g., `order_placement.jar`, `payment.jar`, `shipping.jar`, or .NET DLLs)—often in each team's own dedicated repository—and assembled into one monolithic deployment unit at deploy time. It enforces cleaner boundaries, reduces accidental code sharing, and excels on larger, domain-specialized systems where modules are largely independent, **but loses effectiveness when interdependent modules must communicate frequently** (where Monolithic Structure works better).

### Principle: Put Domain First in Your Namespace & Match Monolithic vs. Modular Packaging to Module Coupling
- **Rule:** Structure namespaces as `<org>.<app>.<domain>` (nesting technical layers inside domains only when needed); start with Monolithic Structure plus automated CI governance, upgrading to Modular JAR/DLL artifacts only when teams need independent repos for largely autonomous domains.
- **Rationale:** Putting domain at the top level localizes business changes inside one folder, while choosing packaging aligned to inter-module chat avoids both unstructured Big Ball of Mud decay and compile-time JAR/DLL Hell.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Explains Chapter 11 was added specifically for the 2nd Edition due to rising DDD and domain-partitioning adoption since 2020 (p. 268).
- Contrasts Layered (`com.app.presentation.customer.profile`) vs. Modular Monolith (`com.app.customer.profile` and optional `.presentation`/`.business` sub-namespaces) with Figure 11-1 (pp. 268–269).
- Compares Monolithic Structure (Figure 11-2, single repo, 6 `com.orderentry.*` namespaces, simpler but needs strict governance against Big Ball of Mud) vs. Modular Structure (Figure 11-3, standalone JAR/DLL artifacts assembled at deploy time, cleaner boundaries & separate repos, loses effectiveness when modules must communicate) (pp. 269–272).

**What we infer:**
- Java's JPMS (`module-info.java`), Spring Modulith, Gradle multi-project builds, and TypeScript project references offer modern middle grounds that deliver Modular Structure's compile-time encapsulation inside a single monorepo.
- If you start with Monolithic Structure and enforce strict module boundaries from week 1, converting a module later to a standalone JAR or separate service requires minimal refactoring.

*The Monolithic vs. Modular packaging layout below is an original created example illustrating the structural choice for a 4-module commerce app.*

### Worked Example (Created): Choosing Monolithic vs. Modular Structure for a 4-Domain Commerce App
- **Scenario:** A 12-person engineering org builds `OrderPlacement`, `Inventory`, `Payments`, and `TaxCompliance`. `OrderPlacement` interacts tightly with `Inventory` and `Payments`, whereas `TaxCompliance` is maintained by a separate specialist team.
- **Implementation:** Use Monolithic Structure for the cohesive core modules (protected by ArchUnit) and optionally package `TaxCompliance` as a standalone Modular JAR if its team needs an independent repo.

```text
Monolithic Structure (1 repo, fast cross-module refactoring + ArchUnit CI rules):
  com.shop.orderplacement.{api,business,persistence}
  com.shop.inventory.{api,business,persistence}
  com.shop.payments.{api,business,persistence}

Modular Structure option (independent repo -> versioned artifact assembled into WAR):
  tax-compliance-2.4.jar (zero compile-time cycle with orderplacement)
```

- **Outcome:** Core teams avoid JAR Hell on chatty order workflows while keeping clean domain boundaries enforced on every build.

### How to Apply
1. Name top-level packages after business domains (`com.app.<domain>`)—never technical layers.
2. Nest technical sub-folders (`.presentation`, `.business`, `.persistence`) inside a domain only when its internal complexity warrants it.
3. Default to Monolithic Structure (single repo) backed by automated module-boundary tests; adopt Modular Structure (JAR/DLL artifacts) only when modules are largely independent and owned by distinct teams.
4. Re-verify module boundaries whenever inter-module references climb.
- **Where to use:** Greenfield systems, DDD projects, domain-aligned teams, and stepping stones before deciding if distributed services are ever needed.
- **When NOT to use:** Avoid Modular Structure (separate JARs/DLLs) when modules have dense mutual dependencies—otherwise compile-time interface JARs rapidly snowball into JAR/DLL Hell.
- **Verification:** Does your repository's third namespace/folder level name business domains rather than `presentation`/`service`/`persistence`?

### Trade-Offs & Common Mistakes
- **Monolithic Structure (single repo directories) vs. Modular Structure (separate JAR/DLL artifacts)** Monolithic Structure is simpler to test, refactor, and deploy and handles inter-module calls smoothly, but relies heavily on CI governance to stop Big Ball of Mud decay; Modular Structure enforces physical encapsulation and allows separate team repos, but suffers compile-time friction and JAR/DLL Hell when modules depend heavily on each other.
- [Anti-pattern] Running Monolithic Structure with zero automated boundary checks, letting arbitrary cross-module imports recreate a Big Ball of Mud.
- [Anti-pattern] Forcing tightly interdependent modules into separate JAR/DLL repos, creating JAR Hell / DLL Hell.
- [Anti-pattern] Calling a layered `com.app.presentation.*` repository a 'modular monolith' without actually partitioning by domain.

### Links
- [contrasts-with] **layered-architecture/sec-10-1-topology-and-physical-variants**: Chapter 10's Layered Architecture puts technical role (`presentation`) at the top namespace node, whereas Chapter 11 puts business domain (`customer.profile`) first.
- [implements] **architecture-styles-foundations/sec-9-2-top-level-partitioning**: Chapter 9 introduced Simon Brown's Modular Monolith as the flagship monolithic example of domain top-level partitioning; Chapter 11 unpacks its full engineering mechanics.

- **Search terms:** modular monolith single deployment unit WAR EAR assembly domain partitioned namespace monolithic structure modular structure JAR DLL JAR Hell DLL Hell monólito modular estrutura monolítica estrutura modular

---

## §11.2 · Inter-Module Communication (Peer-to-Peer vs. Mediator), Data, Cloud & Common Risks (pp. 272–276)

> **Plain idea:** Inter-module communication is never ideal in a Modular Monolith, yet often unavoidable—choosing between Peer-to-Peer (direct class invocation; risks Big Ball of Mud in monolithic repos or compile-time shared interface JAR/DLL Hell in modular repos) and Mediator (an orchestrator layer decoupling modules from each other while coupling each module to the mediator). Data is usually one shared monolithic DB (or per-module contextual DBs), cloud elastic provisioning fits poorly, and four concrete warning signs reveal when a monolith has grown 'too large'.

**Module Communication (Section 11.2.3, pp. 272–274):** Although ideally autonomous, modules in workflows like order placement must collaborate (`OrderPlacement` → `InventoryManagement` and `PaymentProcessing`). Two communication patterns exist: **1. Peer-to-Peer Approach (Figure 11-4, pp. 272–273):** A class in one module directly instantiates and invokes a class in another. In Monolithic Structure, this extreme convenience tempts developers to call anything anywhere—sliding straight into a **Big Ball of Mud**. In Modular Structure (separate JARs/DLLs), direct calls create **compile-time dependencies** requiring a separately packaged shared interface JAR/DLL; excessive cross-module communication produces **DLL Hell** or **JAR Hell**. **2. Mediator Approach (Figure 11-5, pp. 273–274):** An orchestrating **Mediator** sits between modules accepting requests and delegating to target modules. Modules stay mutually independent—though astute architects recognize coupling did not vanish completely; each module now couples to the Mediator, and only the Mediator requires invocation interfaces/APIs into other modules.

**Data Topologies & Cloud (Sections 11.3–11.4, pp. 274–275):** Typically a Modular Monolith uses a **single monolithic database** (shared data reduces inter-module communication), though independent contextual modules may each own **separate databases** while remaining a single monolithic deployment (**Figure 11-6**, p. 274). For **Cloud** (pp. 274–275), Modular Monoliths generally fit poorly with on-demand cloud provisioning because of monolithic packaging, though smaller systems still productively leverage managed cloud services like **file storage, databases, and messaging**.

**Common Risks (Section 11.5, pp. 275–276):** Three major risks threaten Modular Monoliths: (1) **Growing too large**—monoliths aren't inherently bad, they fail when overgrown; Richards and Ford list **four explicit warning signs**: **(a) changes take too long to make, (b) changing one area unexpectedly breaks other areas, (c) team members step on each other's toes applying changes, and (d) the system takes too long to start up**. (2) **Overdoing code reuse**—excessive code sharing blurs module boundaries into an **unstructured monolith** that can no longer be untangled. (3) **Excessive inter-module communication**—a strong signal that **domain boundaries were poorly defined** and need rethinking.

### Principle: Minimize Inter-Module Chat & Treat Excessive Cross-Module Traffic as a Domain-Boundary Smell
- **Rule:** Decouple multi-module workflows with a Mediator (or clean explicit module facades), prefer slight code duplication over boundary-blurring shared libraries, and monitor the four 'monolith too large' warning signs continuously.
- **Rationale:** Heavy inter-module coupling destroys the modular monolith's primary advantage over Layered Architecture—turning clean domain seams into an untangleable monolith or JAR Hell.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Contrasts Peer-to-Peer module calls (Figure 11-4, risking Big Ball of Mud in monolithic repos or shared-interface JAR/DLL Hell in modular repos) against the Mediator orchestrator pattern (Figure 11-5, keeping modules mutually independent while coupling each to the mediator) (pp. 272–274).
- Illustrates single monolithic DB vs. per-module contextual DBs (Figure 11-6, p. 274) and notes poor fit for cloud on-demand provisioning despite useful cloud file storage, databases, and messaging (pp. 274–275).
- Lists four warning signs that a monolith has become too large (changes take too long, edits break unrelated areas, team members step on each other, startup takes too long), plus over-reusing code (unstructured monolith) and excessive inter-module communication indicating poorly defined domains (pp. 275–276).

**What we infer:**
- Combining a single physical database with logical schema separation (e.g., PostgreSQL schemas `order_placement.*`, `inventory.*`) gives the single-DB simplicity of Figure 11-6 left while preserving an easy path to separate DBs later.
- In-process domain event dispatchers (e.g., Spring `ApplicationEventPublisher` or MediatR in .NET) are a popular lightweight way to implement Figure 11-5's Mediator pattern.

*The in-process `OrderWorkflowMediator` snippet below is an original created example illustrating Figure 11-5's Mediator decoupling pattern.*

### Worked Example (Created): Replacing Chatty Peer-to-Peer Imports with an In-Process Mediator
- **Scenario:** `OrderPlacement`, `InventoryManagement`, and `PaymentProcessing` import each other directly in circular patterns whenever checkout runs.
- **Implementation:** Introduce an in-process `CheckoutMediator` that owns orchestration so none of the three domain modules references the others.

```text
// Peer-to-Peer (coupled): OrderPlacement -> InventoryManagement & PaymentProcessing
// Mediator (decoupled modules; only Mediator depends on module APIs):
export class CheckoutMediator {
  constructor(orders, inventory, payments) { this.orders = orders; this.inventory = inventory; this.payments = payments; }
  submitOrder(cmd) {
    const order = this.orders.create(cmd);
    this.inventory.reserve(order.items);
    this.payments.charge(order.id, order.total);
    return order;
  }
}
```

- **Outcome:** Direct module-to-module dependencies drop to zero; each module compiles and unit-tests completely independently without shared interface JAR Hell.

### How to Apply
1. Audit direct imports between domain modules; keep Peer-to-Peer minimal or route multi-module orchestrations through a Mediator.
2. Choose a single monolithic DB by default unless independent modules genuinely require separate contextual DBs (Figure 11-6).
3. Favor small localized duplication over giant shared 'common-domain' libraries that blur module boundaries.
4. Track all four 'too large' warning signs (slow changes, unexpected cross-area breaks, merge contention, slow startup) every quarter.
- **Where to use:** Growing modular monoliths coordinating 3+ domain modules or deciding when to migrate toward Service-Based or Microservices architecture.
- **When NOT to use:** Do not let the Mediator itself turn into a giant god-class holding all business logic—keep domain rules inside their modules and limit the Mediator to workflow delegation.
- **Verification:** When two modules communicate heavily, have you asked whether their domain boundary was drawn in the wrong place rather than just adding more interfaces?

### Trade-Offs & Common Mistakes
- **Peer-to-Peer direct calls vs. Mediator orchestration** Peer-to-Peer has zero extra abstraction layer and minimal latency, but encourages Big Ball of Mud coupling (or JAR/DLL Hell); Mediator isolates modules from each other cleanly at the cost of coupling every participating module to the Mediator and adding indirection.
- [Anti-pattern] JAR Hell / DLL Hell from excessive peer-to-peer calls across independently compiled modular artifacts.
- [Anti-pattern] Over-reusing shared domain utility code across modules until boundaries dissolve into an unstructured monolith.
- [Anti-pattern] Ignoring the four 'too large' warning signs until startup and change lead times paralyze delivery.

### Links
- [applies] **component-based-thinking/sec-8-4-component-coupling-and-law-of-demeter**: Chapter 8's Law of Demeter and static CA/CE coupling directly govern why peer-to-peer inter-module dependencies must be capped or mediated here.
- [migrates-to] **service-based-architecture/sec-14-1-topology-and-variants**: When a Modular Monolith hits the four 'too large' warning signs, its domain-partitioned modules map almost 1-to-1 into Chapter 14's Service-Based domain services.

- **Search terms:** peer-to-peer mediator orchestrator JAR Hell DLL Hell monolithic database per-module database cloud file storage messaging warning signs too large unstructured monolith over reuse mediador monólito não estruturado

---

## §11.3 · Automated Module Governance (Ex 11-1..11-4), Team Topologies, 2e Ratings & When to Use/Avoid (pp. 276–283)

> **Plain idea:** Modular Monoliths stay healthy only with automated fitness functions across four governance patterns (Examples 11-1 to 11-4) built with ArchUnit (Java), ArchUnitNet/NetArchTest (.NET), PyTestArch (Python), or TSArch (TypeScript/JS): validating allowed top-level modules, per-repo module validation, capping total incoming+outgoing dependencies per module (e.g. <=5), and banning forbidden module-to-module access. They thrive with cross-functional domain teams and score Cost $, Simplicity 5★, Modularity/Maintainability/Testability/Deployability/Evolvability all 2★, Responsiveness 3★, and Scalability/Elasticity/Fault Tolerance 1★.

**Governance (Section 11.6, pp. 276–279):** Because modules manifest as directories/namespaces, architects enforce boundaries using **ArchUnit (Java), ArchUnitNet & NetArchTest (.NET), PyTestArch (Python), and TSArch (TypeScript/JavaScript)** across **four concrete automated checks**: (1) **Example 11-1 (pp. 276–277):** Verify every namespace in the repo starts with one of the approved `module_list` prefixes (`com.orderentry.orderplacement`, etc.)—alerting immediately if a developer invents an unauthorized top-level folder. (2) **Example 11-2 (p. 277):** For Modular Structure (separate repos), test each module repo individually so every namespace starts with its single assigned root (`com.orderentry.inventorymanagement`). (3) **Example 11-3 (p. 278):** Cap total inter-module coupling (`total_count = incoming_count + outgoing_count > 5`) per module to stop chatty coupling creep. (4) **Example 11-4 (pp. 278–279):** Explicitly forbid specific cross-module access in ArchUnit (`noClasses().that().resideInAPackage("..com.orderentry.orderplacement..").should().accessClassesThat().resideInAPackage("..com.orderentry.shipping..").check(myClasses)`).

**Team Topologies (Section 11.7, pp. 279–280):** Because it is **domain-partitioned**, Modular Monolith excels with **cross-functional domain-aligned teams** working end-to-end from UI to DB, whereas **technically siloed teams** (UI team, backend team, DBA team) struggle with heavy cross-team coordination. Across Skelton & Pais's four types: *Stream-Aligned* teams fit naturally owning an autonomous domain flow; *Enabling* teams safely introduce experimental modules with minimal ripple; *Complicated-Subsystem* teams own complex modules like `PaymentProcessing` independently; and *Platform* teams leverage high modularity for shared tooling and APIs.

**2nd Edition Star Ratings (Section 11.8, Figure 11-7, pp. 280–282):** Overall Cost = **`$`**; Structural: Partitioning = **`Domain`**, Quanta = **`1`**, Simplicity = **`★★★★★` (5★)**, Modularity = **`★★` (2★)**; Engineering: Maintainability = **`★★` (2★)**, Testability = **`★★` (2★)**, Deployability = **`★★` (2★)**, Evolvability = **`★★` (2★)**; Operational: Responsiveness = **`★★★` (3★)**, Scalability = **`★` (1★)**, Elasticity = **`★` (1★)**, Fault Tolerance = **`★` (1★)** (one OOM still crashes the entire app, MTTR measured in minutes). Notice the exact upgrade over Layered Architecture (Ch. 10): Modularity, Maintainability, Deployability, and Evolvability all rise from 1★ → **2★**! However, Deployability and Testability remain capped at **2★** because of low deployment frequency, higher deployment risk/ceremony, and full regression-testing scope across the single monolithic deployment unit (pp. 280–281).

**When to Use / Avoid (Sections 11.8.1–11.8.2, pp. 282–283):** **Use** under tight budget/time constraints, as an ideal greenfield **starting point / stepping stone** before deciding whether to migrate to Service-Based (Ch. 14) or Microservices (Ch. 18), with cross-functional domain teams / DDD, and when most changes are **domain-driven** (e.g., adding expiration dates to wishlist items). **Avoid** when high **operational '-ilities'** (scalability, elasticity, availability, fault tolerance, performance) dominate, OR when most changes are **technically driven** (e.g., repeatedly swapping the UI or database technology across all modules—where **Layered Architecture, Ch. 10**, is a far better choice!).

### Principle: Enforce Module Boundaries Automatically & Use Modular Monolith as Your Greenfield Stepping Stone
- **Rule:** Automate all three governance axes (approved module roots, max coupling count cap, forbidden module-pair rules) in CI, pair with cross-functional domain teams, and start greenfield domain systems here before paying distributed taxes.
- **Rationale:** Automated boundary enforcement keeps the Modular Monolith's 2★ modularity and evolvability intact, making future migration to Service-Based or Microservices straightforward if operational scale eventually demands it.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Names five automated governance tools: ArchUnit (Java), ArchUnitNet & NetArchTest (.NET), PyTestArch (Python), and TSArch (TypeScript/JavaScript) (p. 276).
- Provides four governance code listings: Ex 11-1 (approved module namespace allowlist), Ex 11-2 (per-repo validation in Modular Structure), Ex 11-3 (capping incoming + outgoing coupling count at <=5 per module), and Ex 11-4 (ArchUnit banning OrderPlacement -> Shipping) (pp. 276–279).
- Contrasts cross-functional domain teams (ideal) vs. technically siloed teams (poor fit) across all 4 Team Topologies (pp. 279–280) and presents exact 2e ratings in Figure 11-7 (p. 282).
- Recommends Modular Monolith as a greenfield starting point prior to Service-Based/Microservices and warns to avoid it when changes are primarily technical (UI/DB swaps -> use Layered Architecture) or operational '-ilities' are high (pp. 282–283).

**What we infer:**
- Compare Figure 11-7 directly with Figure 10-6: Modular Monolith strictly dominates or ties Layered Architecture on EVERY engineering characteristic when changes are domain-driven, with the sole caveat that technical cross-cutting swaps (UI/DB replacement) favor Layered.
- Setting the Example 11-3 coupling threshold (e.g., 5) as a ratchet that can only go down prevents slow boundary erosion over multi-year lifespans.

*The TSArch / Vitest governance test below is an original created example translating Examples 11-1 and 11-4 into TypeScript.*

### Worked Example (Created): Enforcing Modular Monolith Boundaries in TypeScript with `tsarch`
- **Scenario:** A Node/TypeScript modular monolith wants CI enforcement mirroring Examples 11-1 and 11-4: no stray top-level folders outside approved domains, and `orderplacement` must never import `shipping`.
- **Implementation:** Add a fast `tsarch` architectural test suite to the standard Vitest/Jest run.

```text
import { filesOfProject } from 'tsarch';

test('Ex 11-4 equivalent: orderplacement cannot depend on shipping', async () => {
  const rule = filesOfProject()
    .inFolder('src/modules/orderplacement')
    .shouldNot()
    .dependOnFiles()
    .inFolder('src/modules/shipping');
  await expect(rule).toPassAsync();
});
// Companion check (Ex 11-1): assert every folder under src/modules/ is in APPROVED_MODULES.
```

- **Outcome:** Unauthorized folders and forbidden cross-module imports fail PR checks in <3 seconds before human review.

### How to Apply
1. Pick the native architecture-test library for your stack (ArchUnit, ArchUnitNet/NetArchTest, PyTestArch, TSArch).
2. Implement Ex 11-1 (approved module namespace allowlist) or Ex 11-2 (per-repo check for Modular Structure).
3. Implement Ex 11-3 (incoming + outgoing dependency count cap per module) and Ex 11-4 (explicit forbidden module pairs).
4. Align squads into cross-functional domain teams rather than UI/backend/DBA silos.
5. Re-evaluate style choice against Figure 11-7 if operational scalability, elasticity, or fault tolerance enters your Top 3.
- **Where to use:** Every Modular Monolith codebase from sprint 1 onward, and architecture selection workshops weighing Layered vs. Modular Monolith vs. Microservices.
- **When NOT to use:** Avoid choosing Modular Monolith when high operational scale/fault tolerance is mandatory from launch, or when repeated technical UI/DB replacements dominate roadmap changes.
- **Verification:** Are all three governance dimensions—approved roots, dependency count cap, and forbidden pairs—running automatically on every pull request?

### Trade-Offs & Common Mistakes
- **Domain-driven changes (Modular Monolith) vs. Technically-driven changes (Layered Architecture)** Modular Monolith boosts Modularity, Maintainability, Deployability, and Evolvability to 2★ for domain changes, but makes sweeping technical UI or database replacements touch every module (where Layered Architecture isolates technical swaps in one layer).
- [Anti-pattern] Deploying a Modular Monolith into a technically siloed org (separate UI, backend, and DBA teams) without reorganizing into cross-functional teams.
- [Anti-pattern] Expecting a Modular Monolith to deliver 4★ scalability, elasticity, or fault tolerance simply because the code is cleanly modularized (it is still 1 quantum!).
- [Anti-pattern] Omitting automated namespace/coupling fitness functions, letting module boundaries erode invisibly.

### Links
- [extends] **measuring-and-governing-architecture-characteristics/sec-6-4-layer-governance-chaos-and-checklists**: Section 11.6 extends Chapter 6's ArchUnit/NetArchTest governance to domain-partitioned modules, adding ArchUnitNet, PyTestArch, and TSArch plus coupling-count caps.
- [contrasts-with] **layered-architecture/sec-10-4-governance-teams-ratings**: Comparing Figure 11-7 vs. Figure 10-6 highlights the exact 1★ → 2★ engineering jump of domain partitioning while keeping Cost ($) and Simplicity (5★) identical.

- **Search terms:** ArchUnit ArchUnitNet NetArchTest PyTestArch TSArch Example 11-1 11-2 11-3 11-4 total dependency count 5 cross-functional teams Figure 11-7 star ratings 2 stars stepping stone domain changes vs technical changes

---

## §11.4 · Case Study: EasyMeals Neighborhood Delivery Restaurant (6 Modules, 20 Components) (pp. 283–287)

> **Plain idea:** EasyMeals—a small neighborhood dinner-delivery restaurant with modest scalability needs and a tight budget—illustrates a complete Modular Monolith in action (Figure 11-8): two HTTP UIs (Customer and Restaurant Staff), six domain modules (`PlaceOrder`, `PaymentProcessing`, `PrepareOrder`, `Delivery`, `Recipes`, `IngredientsInventory` including an AI sales-forecasting component), 20 leaf component namespaces, and one shared relational database.

**EasyMeals** (pp. 283–287, **Figure 11-8**) is a small neighborhood delivery-based restaurant letting busy workers order dinner online for delivery within an hour. Low scalability/responsiveness pressure paired with a tight budget makes the **Modular Monolith** a near-perfect match. Two distinct HTTP clients connect into one monolithic deployment backed by a single database: **Customers** use `PlaceOrder` and `PaymentProcessing`, while **Restaurant Staff** use `PrepareOrder`, `Delivery`, `Recipes`, and `IngredientsInventory`.

The case study demonstrates concretely how **each module in a Modular Monolith contains one or more logical components** (from Chapter 8), mapping all **6 modules and 20 component namespaces** explicitly (pp. 285–287): (1) **`com.easymeals.placeorder`** → `.menu`, `.shoppingcart`, `.customerdata`, `.paymentdata`, `.checkout`; (2) **`com.easymeals.payment`** → `.creditcard`, `.debitcard`, `.paypal` (making it trivial to add loyalty points later); (3) **`com.easymeals.prepareorder`** → `.displayorder`, `.ready`; (4) **`com.easymeals.delivery`** → `.assign`, `.issues` (e.g., aggressive dog at front gate or customer not home), `.complete`; (5) **`com.easymeals.recipes`** → `.view`, `.maintenance`; and (6) **`com.easymeals.inventory`** (`IngredientsInventory`, featuring a sophisticated **AI forecasting component** predicting weekly sales volume to automate ingredient procurement) → `.maintenance`, `.forecasting`, `.ordering`, `.suppliers`, `.invoices`.

### Principle: Compose Each Domain Module from Cohesive Leaf Components Inside One Simple Deployable
- **Rule:** Structure each domain module as a cohesive parent package containing discrete leaf components (`<org>.<app>.<module>.<component>`), isolating even specialized capabilities (like AI demand forecasting) inside their owning domain module until scale requires extraction.
- **Rationale:** Grouping components inside domain modules keeps bug fixes and new features (like adding loyalty-point payments) localized to one small folder while preserving single-unit simplicity and cost ($).

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Presents the EasyMeals neighborhood delivery restaurant case study (Figure 11-8, pp. 283–287) with two HTTP clients (customer & restaurant staff), six modules, and one monolithic database.
- Lists all 6 top-level module namespaces and all 20 component leaf namespaces explicitly across pp. 285–287, highlighting loyalty-point extensibility in `payment`, delivery issue logging (aggressive dog / customer absent), and an AI sales-forecasting component inside `com.easymeals.inventory.forecasting`.

**What we infer:**
- Notice how EasyMeals' `com.easymeals.inventory.forecasting` AI module could easily be owned by a Complicated-Subsystem specialist inside the modular monolith today—and extracted later into a Python GPU service if EasyMeals expands into a national chain.
- Only three inter-module calls exist in Figure 11-8 (`PlaceOrder → PaymentProcessing`, `PlaceOrder → PrepareOrder`, `PrepareOrder → Delivery`), keeping coupling well below Example 11-3's threshold of 5.

*The loyalty-points extension blueprint below is an original created example demonstrating how EasyMeals' namespace layout localizes a new feature.*

### Worked Example (Created): Adding 'Loyalty Points' Payment to EasyMeals in One Isolated Module
- **Scenario:** EasyMeals wants to add loyalty points alongside credit card, debit card, and PayPal without risking regressions in kitchen prep, delivery, or inventory.
- **Implementation:** Add one new leaf component `com.easymeals.payment.loyaltypoints` inside `PaymentProcessing` and verify no other module namespace changes.

```text
com.easymeals.payment/
  ├── creditcard/
  ├── debitcard/
  ├── paypal/
  └── loyaltypoints/   <-- NEW component (zero edits to prepareorder, delivery, recipes, inventory)
// ArchUnit confirms: payment only invoked by placeorder; zero forbidden module imports.
```

- **Outcome:** Feature ships in two days with focused payment-module tests and zero blast radius to kitchen or delivery workflows.

### How to Apply
1. Map user personas (like Customer vs. Staff) to separate UI clients while keeping backend domain modules in one deployable unit.
2. List top-level module namespaces (`<org>.<app>.<module>`) and break each module into explicit leaf components (`<module>.<component>`).
3. Keep inter-module arrows unidirectional and minimal (like `PlaceOrder → PrepareOrder → Delivery`).
4. Place specialized capabilities (like AI forecasting) inside their natural domain module until real scaling limits justify extraction.
- **Where to use:** Small-to-medium local/regional businesses, multi-persona B2B/B2C web apps on lean budgets, and first-version commercial platforms.
- **When NOT to use:** If EasyMeals scaled to 500 national franchises with independent peak dinner bursts and zero-downtime kitchen SLAs, extract high-scale modules into Service-Based or Microservices.
- **Verification:** Does every module in your modular monolith map cleanly to explicit leaf components with minimal cross-module arrows like EasyMeals Figure 11-8?

### Trade-Offs & Common Mistakes
- **Keeping AI sales forecasting inside `IngredientsInventory` vs. deploying it as a separate microservice** Keeping forecasting inside the monolith eliminates network latency, separate CI/CD, and cloud infrastructure cost ($) for a neighborhood restaurant, trading off independent GPU/CPU scaling that EasyMeals does not yet need.
- [Anti-pattern] Over-engineering a small local business like EasyMeals into 6 distributed microservices and 6 cloud databases on a tight budget.
- [Anti-pattern] Stuffing all 20 EasyMeals components into flat unorganized folders without the 6 domain module boundaries.
- [Anti-pattern] Allowing `Recipes` or `Delivery` to reach directly into `PaymentProcessing` internals.

### Links
- [exemplifies] **component-based-thinking/sec-8-1-logical-components-and-logical-vs-physical**: EasyMeals' 20 leaf namespaces directly exemplify Chapter 8's rule that leaf directories represent logical components nested under domain modules.

- **Search terms:** EasyMeals restaurant case study Figure 11-8 placeorder payment prepareorder delivery recipes inventory AI forecasting loyalty points aggressive dog 20 namespaces estudo de caso EasyMeals

---

## All 8 Inspected Figures (Original Redraws)

### Figure 11-1 (p. 269, PDF 269) — Modular Monolith Topology: Functionality Grouped by Domain Area
- **What it shows:** A single 3D monolithic deployment block containing a 3×3 grid of nine domain Modules, representing one deployable artifact partitioned internally by business domain.
- **How to read:** Compare the outer shell (single deployable unit = 1 quantum) against the inner grid (vertical domain modules rather than horizontal technical layers).
- **Key insight:** Modular Monolith combines single-deployable simplicity with DDD domain-first namespaces (`com.app.<domain>`).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-1.svg

```text
  +--------------------------------+
  | [Module]  [Module]  [Module]   |
  | [Module]  [Module]  [Module]   |  Single deployable unit
  | [Module]  [Module]  [Module]   |  (Domain-partitioned)
  +--------------------------------+
```

### Figure 11-2 (p. 270, PDF 270) — Monolithic Structure Option (Single Repository & Namespaces)
- **What it shows:** One deployable codebase holding six domain modules—Order placement, Inventory management, Order fulfillment, Payment processing, Customer notification, and Shipping—delineated by top-level namespaces (`com.orderentry.*`).
- **How to read:** Notice the namespace callouts pointing directly into internal directory blocks inside one repository.
- **Key insight:** Monolithic Structure is simplest to build, test, and deploy, but demands automated CI governance to keep cross-module imports from eroding into a Big Ball of Mud.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-2.svg

```text
  com.orderentry.placement -> [Order placement] [Inventory mgmt] [Fulfillment]
  com.orderentry.payment   -> [Payment proc.  ] [Notification  ] [Shipping   ] <- .shipping
```

### Figure 11-3 (p. 271, PDF 271) — Modular Structure Option Using Independent JAR / DLL Artifacts
- **What it shows:** Ten autonomous JAR artifacts (`order_placement.jar`, `payment.jar`, `shipping.jar`, etc.) assembled together into one monolithic deployment unit at deployment time.
- **How to read:** Each inner JAR/DLL can live in its own team repository with compile-time isolation before final assembly.
- **Key insight:** Modular Structure enforces stronger boundaries for independent domains, but suffers compile-time friction and JAR/DLL Hell when modules chat heavily.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-3.svg

```text
  order_placement.jar -> [JAR] [JAR] [JAR] [JAR] [JAR]
  payment.jar         -> [JAR] [JAR] [JAR] [JAR] [JAR] <- shipping.jar
```

### Figure 11-4 (p. 272, PDF 272) — Peer-to-Peer Communication Between Modules
- **What it shows:** Inside a single deployable unit, Order placement directly calls Inventory management and Payment processing via direct class instantiation and method invocation.
- **How to read:** Trace the direct solid arrows leaving Order placement: convenient in-process calls, but every arrow creates direct module coupling.
- **Key insight:** Direct peer-to-peer calls invite Big Ball of Mud decay in monolithic repos and JAR/DLL Hell in modular artifact repos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-4.svg

```text
                     +--> [Inventory management]
  [Order placement] -+
                     +--> [Payment processing]
```

### Figure 11-5 (p. 273, PDF 273) — Mediator Approach Decoupling Inter-Module Communication
- **What it shows:** A central Mediator component inside the monolith dispatching calls downward to Order placement, Payment processing, and Inventory management so no module calls another directly.
- **How to read:** Notice zero horizontal arrows between the three bottom domain modules; all orchestration flows through the Mediator.
- **Key insight:** The Mediator does not eliminate all coupling—it moves coupling onto the Mediator while keeping domain modules mutually independent.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-5.svg

```text
                 [    Mediator    ]
                 /       |        \
                v        v         v
  [Order placement]  [Payment]  [Inventory]
```

### Figure 11-6 (p. 274, PDF 274) — Modular Monolith Data Topologies: Single DB vs. Per-Module DBs
- **What it shows:** Two side-by-side 9-module monoliths: left connected to a single shared monolithic Database; right showing independent modules connected to their own contextual Databases.
- **How to read:** Compare left (lowest inter-module calls via shared data) against right (stronger contextual data isolation even inside one deployable).
- **Key insight:** Modular Monoliths default to one monolithic DB, yet support per-module contextual databases when independent modules justify separation.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-6.svg

```text
  [9 Modules] --> (Single DB)   |   [9 Modules] --> (DB1) (DB2) (DB3) (DB4)
```

### Figure 11-7 (p. 282, PDF 282) — Modular Monolith Architectural Characteristic Star Ratings (2e)
- **What it shows:** Exact FSA 2e ratings: Overall cost ($), Domain partitioning, 1 quantum, Simplicity (5★), Modularity (2★), Maintainability (2★), Testability (2★), Deployability (2★), Evolvability (2★), Responsiveness (3★), Scalability (1★), Elasticity (1★), Fault tolerance (1★).
- **How to read:** Compare directly with Layered Architecture (Figure 10-6): Modularity, Maintainability, Deployability, and Evolvability all gain +1 star (2★) at the same $ cost and 5★ simplicity.
- **Key insight:** Modular Monolith improves engineering agility over Layered Architecture while still sharing every monolith's 1★ ceiling on Scalability, Elasticity, and Fault Tolerance.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-7.svg

```text
  Cost: $ | Partition: Domain | Quanta: 1
  Simplicity: ***** (5) | Responsiveness: *** (3)
  Modularity / Maintainability / Testability / Deployability / Evolvability: ** (2)
  Scalability / Elasticity / Fault tolerance: * (1)
```

### Figure 11-8 (p. 284, PDF 284) — EasyMeals Neighborhood Delivery Restaurant Modular Monolith
- **What it shows:** Two HTTP clients (customer and restaurant staff) accessing a single modular monolith containing Place order, Payment processing (customer zone) and Prepare order, Delivery, Recipes, Ingredients inventory (staff zone), all backed by one Database.
- **How to read:** Follow customer flow left-to-right: Customer → Place order → Payment processing & Prepare order → Delivery; Staff manages Recipes and AI-assisted Ingredients inventory.
- **Key insight:** Six crisp domain modules housing 20 leaf components deliver clean maintainability at minimal cost ($) for a local business.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-11-8.svg

```text
  [HTTP customer]              [HTTP staff]
         |                          |
  +------|------+    +--------------|---------------+
  | [PlaceOrder]|--->| [PrepareOrder]   [Recipes]   |
  |      v      |    |       v                      |
  | [Payment   ]|    | [Delivery    ]  [Inventory]  |
  +-------------+    +------------------------------+
                         v
                    ( Database )
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [CONFIRMS] Spring Modulith 2.0 GA (Nov 2025): Startup Module Verification, Module-Specific Flyway Migrations & Overhauled Event Publication (2025-11-24)
- **Primary source:** https://github.com/spring-projects/spring-modulith/releases (Oliver Drotbohm & Spring Modulith Team (Broadcom / Spring) · Spring Modulith Official Releases (GitHub / spring.io))
- **What changed:** Following FSA2's addition of a dedicated Modular Monolith chapter in March 2025, Spring Modulith 2.0 GA (built on Spring Boot 4 and Spring Framework 7) operationalized modular monolith governance out of the box—introducing startup verification of application module structures, module-specific Flyway database migrations, an overhauled transactional Event Publication Registry (JDBC/JPA/MongoDB/Neo4j), and automatic module documentation extracted from package-info Javadocs.
- **Relation to Ch. 5:** Strongly confirms Chapter 11's thesis that Modular Monoliths have matured into a first-class greenfield stepping stone, and updates Section 11.6 by showing how modern frameworks now embed ArchUnit-backed module verification and module-scoped migrations directly into the application runtime and build.
- **Engineering takeaway:** On JVM stacks, prefer framework-native modular-monolith support (like Spring Modulith) over hand-rolled convention docs so module boundaries, transactional outbox events, and per-module Flyway migrations stay verifiable from Sprint 1.
