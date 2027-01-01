# FSA2 Chapter 13: Microkernel Architecture Style

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 308–331 (PDF 308–331)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch13-microkernel-architecture
- **Ledger Coverage:** 25 extracted, 0 merged, 0 skipped (25/25 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Also known as Plug-in Architecture, Microkernel is a monolithic style (quantum = 1) composed of a stable minimal Core System (or happy path) plus independent, autonomous Plug-in Components that isolate volatile, specialized, and customizable logic. Unique as the ONLY architectural style supporting BOTH domain and technical partitioning, it balances Cost `$`, Simplicity 4★, and solid 3★ Modularity/Maintainability/Testability/Deployability/Evolvability/Responsiveness—powering product tools (Eclipse, PMD, Jira, Jenkins, Chrome, WildFly) and high-customization enterprise systems (US IRS Form 1040 tax software, multi-jurisdiction insurance claims, Go Green device assessment).

## §13.1 · Microkernel Topology, Core System Definitions, Core Variations & UI Variants (pp. 308–315)

> **Plain idea:** Microkernel (Plug-in Architecture) splits a monolithic application into two parts: a stable Core System (either the minimal functionality required to run, like Eclipse's basic text editor, or the general happy path) and independent Plug-in Components that absorb cyclomatic complexity and domain customization. The core itself may be layered, modular, or split into domain services, while the UI can be embedded, deployed separately, or built as its own microkernel.

Invented decades ago and still ubiquitous today, the **Microkernel** (or **Plug-in**) architecture is a natural match for **product-based applications** packaged for download and single-monolith on-premises customer installation—and equally valuable for **custom business applications** facing heavy domain customization, such as a US insurer obeying unique rules per state or an international shipping firm handling varied legal and logistical regulations (p. 308). Its basic topology (**Figure 13-1**, p. 309) comprises exactly two component types inside a relatively simple monolith: a **Core System** and independent **Plug-in Components**.

Richards & Ford give **two complementary definitions of the Core System** (§13.2.1, p. 309): (1) formally, the **minimal functionality required to run the system**—exemplified by **Eclipse IDE**, whose core is just a bare text editor (open file, edit text, save file) that only becomes a usable IDE once plug-ins are added; and (2) the **happy path**—the general processing flow through the application involving little or no custom processing. By pulling high **cyclomatic complexity** (e.g., giant `if/else if` chains per customer or device) out of the core into separate plug-ins, Microkernel dramatically improves extensibility, maintainability, and testability.

Revisiting **Go Green** (the electronics recycling app from Chapter 7, pp. 310–311): instead of hardcoding `if (deviceID.equals("iPhone6s")) ... else if ("iPad1") ... else if ("Galaxy5")` inside `assessDevice()`, the core looks up the plug-in class name in `pluginRegistry.get(deviceID)`, instantiates it via reflection (`Class.forName(plugin).getConstructor().newInstance()`), and invokes `devicePlugin.assess()`. Adding a new device requires only adding a plug-in and updating the registry—without touching the core.

**Core & UI Structural Variants (pp. 311–315):** Depending on size and complexity, the core system can be implemented internally as a **Layered core (technically partitioned)** or a **Modular core (domain partitioned)** (**Figure 13-2**, p. 312)—or even split into separately deployed domain services each hosting plug-ins for its domain (e.g., a `Payment Processing` domain core with individual plug-ins for credit card, PayPal, store credit, gift card, and purchase order). Likewise, **Figure 13-3** (image p. 314, caption p. 315) illustrates **three UI variants**: (1) **Embedded UI** inside the single deployment unit, (2) **Separate UI** as an independent deployment unit calling backend core services, and (3) **Both Microkernel**—a separate microkernel UI calling a separate microkernel backend core.

### Principle: Keep the Core Minimal and Stable; Move Cyclomatic Customization into Isolated Plug-ins
- **Rule:** Restrict the Core System to the invariant happy path and plug-in orchestration, refactoring per-device, per-state, or per-customer branching out into standalone plug-ins invoked via a registry.
- **Rationale:** Isolating volatile conditional branches stops high-churn customizations from forcing risky edits and full regression cycles across the core flow.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Defines Microkernel (Plug-in) for product-based software and high-customization business domains (US state insurance rules, international shipping regulations) with Figure 13-1 (pp. 308–309).
- Gives both definitions of Core System: minimal functionality (Eclipse IDE basic text editor) and happy path removing cyclomatic complexity (p. 309).
- Demonstrates Go Green `assessDevice()` refactoring from `if/else if` branching to dynamic `pluginRegistry` reflection lookup (pp. 310–311).
- Illustrates Layered vs. Modular core variations (Figure 13-2), Payment Processing domain-service plug-ins (credit card, PayPal, store credit, gift card, purchase order), and three UI deployment variants (Figure 13-3, pp. 311–315).

**What we infer:**
- In modern strongly typed codebases, dependency-injection containers or `ServiceLoader` (Java) / assembly scanning (.NET) often replace raw `Class.forName` reflection while keeping the exact same registry-to-plug-in decoupling.

*The Go Green `assessDevice` before-and-after code is drawn directly from p. 310 of the book.*

### Worked Example (Created): Go Green `assessDevice()` — Removing Cyclomatic Complexity into Device Plug-ins (p. 310)
- **Scenario:** Go Green recycles hundreds of electronic devices, each requiring unique assessment logic (`iPhone6s`, `iPad1`, `Galaxy5`, etc.). Hardcoding branches in the core bloats cyclomatic complexity and forces core rewrites on every new model.
- **Implementation:** Extract each device's rules into an autonomous `DevicePlugin` implementation and let the Core System resolve and invoke it generically via `pluginRegistry`.

```text
// BEFORE: High cyclomatic complexity embedded in Core System (p. 310)
public void assessDevice(String deviceID) {
  if (deviceID.equals("iPhone6s"))      { assessiPhone6s(); }
  else if (deviceID.equals("iPad1"))    { assessiPad1(); }
  else if (deviceID.equals("Galaxy5"))  { assessGalaxy5(); }
  else { /* hundreds more device models... */ }
}

// AFTER: Generic Microkernel Core dispatching to isolated DevicePlugin (p. 310)
public void assessDevice(String deviceID) {
  String plugin = pluginRegistry.get(deviceID);
  Class<?> theClass = Class.forName(plugin);
  Constructor<?> constructor = theClass.getConstructor();
  DevicePlugin devicePlugin = (DevicePlugin) constructor.newInstance();
  devicePlugin.assess();
}
```

- **Outcome:** Supporting a new smartphone model requires zero edits to the Core System—only adding a new plug-in and updating the registry.

### How to Apply
1. Identify the stable happy path or minimal runtime core versus the volatile, customer/region/item-specific customization branches.
2. Choose core internal partitioning (Layered vs. Modular) and UI deployment topology (Embedded, Separate, or Dual-Microkernel).
3. Replace core conditional chains with a standard plug-in interface and registry lookup.
- **Where to use:** Downloadable on-prem products, developer tools/IDEs, and enterprise workflows with heavy per-jurisdiction, per-device, or per-client rule variations.
- **When NOT to use:** Applications whose core domain rules change every sprint with minimal pluggable variation (where a Modular Monolith or Service-Based style fits better).
- **Verification:** Can you onboard a new client/device/jurisdiction variant by adding a plug-in and registry entry without editing Core System code?

### Trade-Offs & Common Mistakes
- **Embedded UI (1 deploy) vs. Separate UI / Dual-Microkernel UI (2 deploys)** Embedded UI preserves maximum single-package simplicity for downloadable products, whereas a separate (or microkernel) UI decouples presentation evolution and front-end extensibility at the cost of managing two deployment units and remote API contracts.
- [Anti-pattern] Leaving growing `if/else` customization switches inside the Core System instead of extracting plug-ins.
- [Anti-pattern] Over-engineering a Dual-Microkernel UI when the user interface has no real customer-extensible screens.

### Links
- [builds-on] **layered-architecture/sec-10-1-topology-and-physical-variants**: Figure 13-2 shows how a Layered Architecture can serve directly as the technically partitioned internal structure of a Microkernel core system.
- [builds-on] **modular-monolith-architecture/sec-11-1-topology-and-structural-options**: Figure 13-2 also shows a Modular Monolith serving as a domain-partitioned Microkernel core system.

- **Search terms:** microkernel plug-in architecture core system minimal functionality Eclipse IDE happy path cyclomatic complexity Go Green assessDevice layered core modular core Payment Processing UI variants embedded separate dual microkernel

---

## §13.2 · Plug-in Packaging & Remote Access, Microkern-ality Spectrum, Registry & Contracts (pp. 315–321)

> **Plain idea:** Plug-ins isolate volatile code and should not depend on each other. They connect point-to-point (compile-time packages/namespaces like `app.plugin.<domain>.<context>` or runtime shared libraries via OSGi/Penrose/Jigsaw/Prism) OR remotely via REST/async messaging (which still remains 1 quantum because every request enters the monolithic core). Systems sit along the 'microkern-ality' spectrum from pure microkernels (Eclipse, linters) to plug-in-capable products (web browsers), wired through a Registry and standardized Contracts (with Adapters for third-party plug-ins).

**Plug-in Components & Point-to-Point Packaging (§13.2.2, pp. 315–317):** Plug-ins are autonomous, independent components isolating specialized, customizable, highly volatile logic—ideally with **zero dependencies on other plug-ins**. Point-to-point plug-ins (method/function call to entrypoint) come in two lifecycles: **runtime-based** (added/removed without redeploying the core or sibling plug-ins via **OSGi** [Java], **Penrose** [Java], **Jigsaw** [Java], or **Prism** [.NET]) and **compile-time-based** (far simpler to manage, but any add/edit/remove requires redeploying the entire monolith). Physically, point-to-point plug-ins are packaged as **shared libraries** (**Figure 13-4**, p. 316: JAR, DLL, Ruby Gem such as `assessment_iphone6s.jar`, `assessment_ipad4.jar`, `assessment_galaxy5.jar`) or, more simply, as **packages/namespaces inside the same codebase** (**Figure 13-5**, p. 317) following the authors' recommended 4-node convention: **`app.plugin.<domain>.<context>`** (e.g., `app.plugin.assessment.iphone6s`—node 2 `plugin` signals strict plug-in independence rules, node 3 `assessment` groups by domain, node 4 `iphone6s` identifies the exact context).

**Remote Plug-in Access (§13.2.2, Figure 13-6, pp. 317–318):** Plug-ins can instead run as standalone services (or containerized microservices) invoked via **REST or async messaging**. **Crucial architectural nuance:** even with remote plug-ins, this topology is **still a single architectural quantum (1)** because every request must pass through the monolithic core first! **Benefits:** stronger decoupling, better scalability/throughput, runtime updates without OSGi/Jigsaw/Prism, and asynchronous user responsiveness (in Go Green, the core fires an async assessment request and the plug-in replies later over a separate async channel). **Trade-offs:** turns the app into a distributed architecture (hurting on-prem third-party product installation), raises cost and deployment complexity, and introduces network failure risk (if a REST plug-in stops responding, the request fails).

**The Spectrum of "Microkern-ality" (§13.2.3, Figure 13-7, pp. 318–319):** *"Not all systems that support plug-ins are microkernels, but all microkernels support plug-ins."* The degree of microkern-ality depends on how much standalone functionality (and volatility) lives in the core. On the **left (Less functional / "pure" microkernels)** sit tools like **Eclipse IDE** or **AST linters** (the core parses source code into an Abstract Syntax Tree, offering little utility until plug-in rules are attached). On the **right (More functional)** sit **web browsers** (Chrome, Firefox)—fully functional without any plug-ins installed. Evaluating core volatility guides architects on where to sit along this spectrum.

**Registry (§13.2.4, pp. 319–320) & Contracts (§13.2.5, pp. 320–321):** The core discovers plug-ins through a **Registry** storing each plug-in's name, data contract, and remote protocol details (e.g., tax software entry `AuditChecker` with input/output contract and XML format). Implementations range from an internal `Map<String, String>` inside the core (p. 320 shows point-to-point `"Iphone6sPlugin"`, messaging `"iphone6s.queue"`, and RESTful `"https://atlas:443/assess/iphone6s"`) to embedded/external registry tools like **Apache ZooKeeper** or **Consul**. **Contracts** standardize behavior, input, and output across a plug-in domain (in XML, JSON, or objects). When third-party plug-ins impose custom contracts, insert an **Adapter** between the plug-in contract and the standard contract so the core stays clean. On pp. 320–321, Go Green's `AssessmentPlugin` interface (`assess()`, `register()`, `deregister()`) returns `AssessmentOutput` (`assessmentReport` formatted string, `resell` Boolean, `value` Double, `resellPrice` Double)—notably, formatting `assessmentReport` belongs to the plug-in, while the core merely prints/displays it without understanding its internal details.

### Principle: Standardize Plug-in Contracts & Namespaces; Adapt Third-Party Plug-ins Without Polluting the Core
- **Rule:** Use `app.plugin.<domain>.<context>` (or shared libraries) backed by a registry and uniform domain contract, wrap third-party custom contracts with Adapters, and adopt remote REST/messaging plug-ins only when runtime decoupling justifies distributed complexity.
- **Rationale:** Uniform contracts and explicit role boundaries keep the core completely blind to plug-in internals while preventing leaky third-party logic from creeping into core workflows.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Contrasts runtime plug-ins (OSGi, Penrose, Jigsaw for Java; Prism for .NET) vs. compile-time plug-ins, shared library packaging (Figure 13-4), and 4-node namespace convention `app.plugin.<domain>.<context>` (Figure 13-5) (pp. 315–317).
- Explains remote REST/messaging plug-ins (Figure 13-6), explicitly stating it remains a single quantum (1) because all requests enter through the monolithic core, and details async responsiveness vs. distributed trade-offs (pp. 317–318).
- Defines the Spectrum of 'Microkern-ality' (Figure 13-7): pure microkernels (Eclipse IDE, AST linters) vs. standalone plug-in-capable browsers (Chrome, Firefox) (pp. 318–319).
- Provides Registry details (`AuditChecker` XML example, ZooKeeper, Consul, 3-mode Java `HashMap` listing) and Contract details (Adapter for 3rd-party plug-ins, `AssessmentPlugin` & `AssessmentOutput` Java listing, core displays `assessmentReport` without parsing it) (pp. 319–321).

**What we infer:**
- Versioning the plug-in contract interface (e.g., `AssessmentPluginV1` vs. `AssessmentPluginV2`) lets an Adapter bridge older third-party plug-ins safely while newer ones return richer fields.

*Both the 3-protocol Registry `HashMap` and the `AssessmentPlugin` / `AssessmentOutput` contract listing come directly from pp. 320–321 of the book.*

### Worked Example (Created): Go Green Multi-Protocol Registry & Standardized `AssessmentPlugin` Contract (pp. 320–321)
- **Scenario:** Registering the `iPhone6s` assessment plug-in for point-to-point, messaging, or RESTful access, and defining the uniform Java contract returning a pre-formatted `assessmentReport`.
- **Implementation:** Keep plug-in endpoints in the Core's registry map (or ZooKeeper/Consul) and require every assessment plug-in (or third-party Adapter) to implement `AssessmentPlugin`.

```text
// 1) Simple Registry inside Core System showing 3 access styles (p. 320)
Map<String, String> registry = new HashMap<String, String>();
static {
  // point-to-point access example
  registry.put("iPhone6s", "Iphone6sPlugin");
  // messaging example
  registry.put("iPhone6s", "iphone6s.queue");
  // restful example
  registry.put("iPhone6s", "https://atlas:443/assess/iphone6s");
}

// 2) Standard Domain Contract (p. 321)
public interface AssessmentPlugin {
  public AssessmentOutput assess();
  public String register();
  public String deregister();
}
public class AssessmentOutput {
  public String  assessmentReport; // formatted by plug-in; core just displays it
  public Boolean resell;           // true = third-party resale; false = safe disposal
  public Double  value;            // calculated value (when resell == true)
  public Double  resellPrice;      // recommended resale price (when resell == true)
}
```

- **Outcome:** The Core System prints or renders `assessmentReport` and acts on `resell`/`resellPrice` without knowing any device-specific rules or formatting logic.

### How to Apply
1. Start with compile-time namespace plug-ins (`app.plugin.<domain>.<context>`) unless hot runtime swapping (OSGi/Jigsaw/Prism) or remote scaling is genuinely required.
2. Define one standard contract per plug-in domain (XML, JSON, or typed interface) and wrap any third-party plug-in behind an Adapter.
3. Start with an in-memory registry map and graduate to ZooKeeper/Consul only when dynamic remote plug-in discovery is needed.
- **Where to use:** Any microkernel needing clear plug-in boundaries, third-party extensibility, or optional async remote plug-in execution.
- **When NOT to use:** Avoid remote REST plug-ins for on-prem downloadable products or whenever the core makes high-frequency synchronous calls to plug-ins.
- **Verification:** Does every plug-in namespace follow `app.plugin.<domain>.<context>` (or an isolated JAR/DLL), and does the Core stay free of third-party contract parsing?

### Trade-Offs & Common Mistakes
- **Point-to-point (compile-time namespace / runtime OSGi) vs. Remote REST/Messaging plug-ins** Point-to-point namespaces are simplest and lowest-latency (compile-time requires full monolith redeploy; OSGi/Jigsaw/Prism add runtime hot-swap complexity). Remote REST/messaging enables runtime updates without special frameworks, better plug-in decoupling, and async responsiveness—but remains 1 quantum while incurring distributed complexity, cost, and network failure risk.
- [Anti-pattern] Assuming remote REST plug-ins turn a Microkernel into a multi-quantum architecture when every request still traverses the single monolithic Core System.
- [Anti-pattern] Writing custom `if (pluginName == ...)` parsing code inside the Core for third-party plug-ins instead of inserting an Adapter to the standard contract.

### Links
- [builds-on] **architecture-styles-foundations/sec-9-1-monolithic-vs-distributed-and-fallacies**: Remote REST plug-ins immediately trigger Chapter 9's Fallacies of Distributed Computing (latency, failure risk, bandwidth) even though the core keeps the system at 1 quantum.
- [extends] **component-based-thinking/sec-8-1-component-scope-and-role**: Applies Chapter 8's namespace conventions (`app.plugin.<domain>.<context>`) to make plug-in architectural boundaries immediately discoverable and governable.

- **Search terms:** OSGi Penrose Jigsaw Prism shared library JAR DLL Gem app.plugin domain context remote REST messaging single quantum microkern-ality spectrum linter AST browser Chrome Firefox registry AuditChecker ZooKeeper Consul HashMap Adapter AssessmentPlugin AssessmentOutput

---

## §13.3 · Data Topologies, Cloud Options, Common Risks (Volatile Core & Plug-in Dependencies), Governance & Team Topologies (pp. 321–326)

> **Plain idea:** The Core System owns the central database and passes needed data into plug-ins (so schema changes never break plug-ins), while individual plug-ins may own private external or embedded stores (e.g., per-device rules). The two defining Microkernel risks are a volatile core and inter-plug-in transitive dependency hell—governed via version-control core-churn fitness functions, contract tests, and clear team splits across Stream-aligned, Enabling (A/B tests), Complicated-subsystem, and Platform teams.

**Data Topologies (§13.3, Figure 13-8, pp. 321–323):** Most microkernels run as monoliths backed by a **single (usually relational) database**. Crucially, **plug-ins should NOT connect directly to the central shared database**; instead, the **Core System** queries the central DB and passes required data to each plug-in so database schema changes affect only the core, maximizing decoupling. However, any plug-in **may own its own private data store** accessible exclusively to that plug-in—either **external** (as drawn in Figure 13-8) or **embedded/in-memory** inside the plug-in or monolith (e.g., a Go Green device plug-in owning a simple database or rules engine containing that product's assessment rules).

**Cloud Considerations (§13.4, p. 324):** Because microkernels are typically monolithic, cloud options are coarse-grained: (1) deploy the **entire application in the cloud** (cloud installations or containers); (2) place **only data in the cloud** while running the microkernel **on-premises**; or (3) run the **core on-premises** and host **plug-ins in the cloud**. The authors explicitly warn against Option 3's **responsiveness penalty**: microkernel workflows invoke plug-ins frequently and pass substantial payloads, so cross-network latency between an on-prem core and cloud plug-ins creates severe overhead.

**Two Common Risks (§13.5, pp. 324–325):** (1) **Volatile core (§13.5.1):** The core must stay **as stable as possible** after initial development because the entire philosophy of Microkernel is isolating change inside plug-ins. Constant core churn signals misjudged volatility and must be fixed via refactoring. (2) **Plug-in dependencies (§13.5.2):** Microkernels work best with **dependency-free plug-ins** (plug-ins depending only on the core, never on each other). Complex microkernels like **Eclipse IDE** sometimes permit inter-plug-in dependencies, forcing the core to resolve **transitive dependency** version conflicts (e.g., two plug-ins needing conflicting versions of the same base library)—an operational headache to avoid whenever possible.

**Governance (§13.6, p. 325) & Team Topologies (§13.7, p. 326):** Microkernel governance verifies adherence to its core-stability philosophy via **four checks**: (1) **Core volatility checks**—fitness functions hooked into **version-control churn** rather than only static code analysis; (2) **Rate of change of the core**; (3) **Contract tests** (vital when plug-ins support staggered contract versions during gradual evolution); and (4) **Structural topology checks**. Organizationally, teams naturally divide around Core vs. Plug-ins: **Stream-aligned teams** own the core (and optionally plug-ins); **Enabling teams** thrive because behavior isolated in plug-ins simplifies **A/B testing and experiments**; **Complicated-subsystem teams** isolate specialized processing (such as analytics) in sophisticated plug-ins called by stream-aligned core teams; and **Platform teams** manage operational infrastructure as with other monoliths.

### Principle: Measure Core Churn in Git, Ban Central-DB Access from Plug-ins & Keep Plug-ins Dependency-Free
- **Rule:** Route all shared-database reads/writes through the Core, run CI fitness functions checking both version-control core churn and zero plug-in-to-plug-in imports, and enforce versioned contract tests.
- **Rationale:** Protecting core stability and eliminating transitive plug-in graphs preserve Microkernel's 3★ deployability, testability, and evolvability over years of product growth.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Forbids direct plug-in access to the central shared DB (core passes data for decoupling) while allowing plug-in-owned external or embedded/in-memory stores (Figure 13-8, pp. 321–323).
- Lists 3 coarse-grained cloud options and warns that on-prem core + cloud plug-ins hurts responsiveness due to frequent high-payload plug-in calls (p. 324).
- Highlights Volatile Core (§13.5.1) and Plug-in Dependencies / transitive version conflicts citing Eclipse IDE (§13.5.2) (pp. 324–325).
- Enumerates 4 governance checks (version-control core volatility churn, core rate of change, contract tests, structural topology checks) and maps all 4 Team Topologies including Enabling teams' A/B tests and Complicated-subsystem analytics plug-ins (pp. 325–326).

**What we infer:**
- Tracking the ratio `core_commits / (core_commits + plugin_commits)` over rolling 90-day windows turns the authors' version-control volatility check into an actionable CI/dashboard threshold (e.g., alert if >20% post-launch).

*The git-churn fitness script and ArchUnit plug-in isolation rule below are original created examples implementing the four governance checks described on p. 325.*

### Worked Example (Created): Automating Microkernel Governance: Core-Churn Git Check & Zero Plug-in Coupling (p. 325)
- **Scenario:** An enterprise insurance microkernel sees rising release regressions because developers keep editing the Core System and importing helper classes from sibling state plug-ins.
- **Implementation:** Combine a version-control churn fitness function (monitoring core stability) with an ArchUnit structural rule banning plug-in-to-plug-in imports and direct central-DB repository access from `app.plugin..`.

```text
# 1) Core Volatility / Churn Fitness Check (version-control metric, p. 325)
CORE_COMMITS=$(git log --since='90 days ago' --oneline -- src/core | wc -l)
TOTAL_COMMITS=$(git log --since='90 days ago' --oneline -- src/ | wc -l)
# Alert architect to refactor if CORE_COMMITS / TOTAL_COMMITS > 0.20 post-MVP

// 2) Structural & Data-Isolation ArchUnit Rules (Java)
@ArchTest
static final ArchRule plugins_cannot_access_central_db_or_each_other =
  noClasses().that().resideInAPackage("..app.plugin..")
    .should().dependOnClassesThat().resideInAPackage("..app.core.persistence..");
// Plus slice rule: slices().matching("..app.plugin.(*)..").should().notDependOnEachOther();
```

- **Outcome:** Core churn spikes trigger timely refactoring before core stability erodes, while plug-ins remain strictly dependency-free and decoupled from central database schemas.

### How to Apply
1. Pass data from the Core into plug-ins via contract DTOs; let plug-ins own external/embedded private stores only for plug-in-specific rules.
2. Keep Core and plug-ins co-located (both on-prem or both in cloud) unless async remote plug-ins are explicitly engineered for latency.
3. Automate version-control core-churn checks, zero inter-plug-in dependency rules, and multi-version contract tests.
- **Where to use:** Long-lived product platforms and regulated enterprise apps where plug-ins evolve continuously via Enabling or Complicated-subsystem teams while the Core stays rock-solid.
- **When NOT to use:** Avoid splitting an on-prem Core from cloud-hosted synchronous plug-ins over WAN links.
- **Verification:** Are plug-ins barred from querying the central shared database directly, free of sibling plug-in dependencies, and protected by automated version-control core-churn alerts?

### Trade-Offs & Common Mistakes
- **Dependency-free plug-ins vs. Inter-plug-in dependencies (e.g., Eclipse IDE)** Dependency-free plug-ins keep the Core simple, eliminate version conflicts, and simplify testing; allowing inter-plug-in dependencies enables richer ecosystems (like Eclipse) but forces the Core into complex transitive-dependency version resolution.
- [Anti-pattern] Letting plug-ins issue direct SQL queries against the Core's central relational database, coupling every plug-in to central schema migrations.
- [Anti-pattern] Deploying the Core on-premises and chatty synchronous plug-ins in the cloud, crippling user responsiveness with WAN round-trips.
- [Anti-pattern] Allowing unconstrained Core edits every sprint without tracking version-control churn, turning a Microkernel into an unstable monolith.

### Links
- [implements] **measuring-governing-characteristics/sec-6-2-fitness-functions**: Core-volatility governance illustrates a non-code fitness function operating on version-control history rather than source ASTs.
- [related] **modular-monolith-architecture/sec-11-2-communication-data-cloud-risks**: Both styles balance a central monolithic database against selective per-component private data stores (Figure 11-6 vs. Figure 13-8).

- **Search terms:** microkernel data topology central database plugin data store cloud responsiveness volatile core plugin dependencies transitive dependency version conflict Eclipse governance version control churn contract tests team topologies A/B testing

---

## §13.4 · 2nd Edition Characteristic Ratings, Domain & Technical Partitioning & Real-World Case Studies (pp. 326–331)

> **Plain idea:** Microkernel is unique as the ONLY architectural style that can be BOTH domain- and technically partitioned (quantum = 1). Its 2nd Edition ratings score Cost `$`, Simplicity 4★, Modularity/Maintainability/Testability/Deployability/Evolvability/Responsiveness all at 3★ (even allowing speed boosts by turning off unneeded plug-ins, as in WildFly/JBoss), and 1★ for Scalability/Elasticity/Fault tolerance—shining across tools (Eclipse, PMD, Jira, Jenkins, Chrome, Firefox) and giant enterprise apps (US IRS Form 1040 tax software and multi-state insurance claims).

**Unique Dual Partitioning & Single Quantum (§13.8, pp. 326–327):** Microkernel is the **only architectural style** in the book that can be **both domain- and technically partitioned**. Although most microkernels are technically partitioned, strong domain-to-architecture isomorphism produces domain-partitioned microkernels whenever problems require distinct configurations per location/customer or user-driven feature extensibility (e.g., **Jira**, **Eclipse IDE**). Its architectural quantum is **always 1** because all requests pass through the core system to reach independent plug-ins.

**Exact 2nd Edition Star Ratings (Figure 13-9, pp. 327–329):** Cost `$`, Simplicity **4★**, and **six characteristics all at 3★**: **Modularity, Maintainability, Testability, Deployability, Evolvability, and Responsiveness**—the strongest all-around engineering scorecard of any monolithic style! Why? Isolating volatile features in autonomous plug-ins shrinks test scope and deployment risk (especially with runtime plug-ins) and lets teams add/remove/update features rapidly (e.g., adding or retiring a US tax form as tax law changes). **Responsiveness earns 3★** because microkernel apps stay compact, suffer less from Layered Architecture's **Architecture Sinkhole** antipattern (Ch. 10), and can be streamlined by **disabling unneeded plug-ins**—exemplified by **WildFly** (formerly **JBoss Application Server**), which runs markedly faster when unused clustering, caching, and messaging features are switched off. Conversely, **Scalability, Elasticity, and Fault tolerance score 1★** due to monolithic deployment.

**Product & Enterprise Case Studies (§13.9, pp. 329–331):** Beyond developer/release tools (**Eclipse IDE, PMD, Jira, Jenkins**) and web browsers (**Chrome, Firefox**), the authors showcase two flagship large-enterprise examples: (1) **US Tax Preparation Software (IRS Form 1040):** The 2-page **Form 1040** acts as the **Core System (driver)** summarizing total tax liability, while every supporting tax form and worksheet feeding a single line item (such as gross income) is built as an independent **plug-in**—isolating frequent US tax-law changes safely. (2) **Insurance Claims Processing:** Every jurisdiction (e.g., US states) has unique rules—for example, some states require insurers to provide **free windshield replacement** when damaged by a rock, while others do not. Monolithic **rules engines** (declarative visual/DSL workflow tools) frequently degenerate into a **Big Ball of Mud** requiring an army of analysts, developers, and testers for a single rule edit. With Microkernel, the standard claim-filing workflow stays in the stable **Core System**, while each jurisdiction's rules live in an isolated plug-in (as source code or a dedicated rules-engine instance), allowing jurisdictions or rules to be added, modified, or removed cleanly.

### Principle: Exploit Microkernel's 3★ Engineering Sweet Spot Whenever Customization Is the Dominant Axis of Change
- **Rule:** Choose Microkernel when a stable workflow must absorb many independent customer, jurisdiction, product, or regulatory rule sets—and disable unused plug-ins to keep runtime lean.
- **Rationale:** Achieves 3★ across every engineering characteristic at `$` monolithic cost while avoiding Big Ball of Mud decay inside centralized rules engines.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Identifies Microkernel as the ONLY style supporting both Domain and Technical partitioning (quanta = 1) (p. 327).
- Publishes exact 2nd Edition ratings in Figure 13-9 (p. 328): Cost `$`, Domain and technical, 1 quantum, Simplicity 4★, Modularity/Maintainability/Testability/Deployability/Evolvability/Responsiveness 3★, Scalability/Elasticity/Fault tolerance 1★.
- Explains 3★ Responsiveness via smaller footprint, less Architecture Sinkhole (Ch. 10), and disabling unused plug-ins citing WildFly (formerly JBoss Application Server) turning off clustering, caching, and messaging (p. 329).
- Details real-world examples: Eclipse IDE, PMD, Jira, Jenkins, Chrome, Firefox, US IRS 2-page Form 1040 tax software, and multi-jurisdiction insurance claims (free rock-damaged windshield replacement example; preventing rules-engine Big Ball of Mud) (pp. 329–331).

**What we infer:**
- Comparing monolithic styles across Ch. 10–13, Microkernel is the highest-scoring monolith on Maintainability, Deployability, Modularity, Testability, and Evolvability (all 3★), making it the premier monolithic choice whenever extensibility and rule isolation dominate over horizontal scale.

*The IRS Form 1040 and multi-state insurance claims case studies come directly from pp. 329–331; the jurisdiction plug-in blueprint below is an original created example synthesizing the book's insurance claims architecture.*

### Worked Example (Created): Multi-State Insurance Claims Microkernel Replacing a Big-Ball-of-Mud Rules Engine (pp. 330–331)
- **Scenario:** A US auto insurer must enforce divergent state mandates (such as zero-deductible rock-damaged windshield replacement in Florida/Kentucky/South Carolina vs. standard deductibles elsewhere) without breaking other states on every legislative change.
- **Implementation:** Keep standard claim intake, fraud checks, and payout orchestration in a stable Core System; package each state's regulatory rules as an isolated `app.plugin.claims.<state>` plug-in backed by code or a per-state rules-engine instance.

```text
Core System (stable claim lifecycle: File -> Verify Policy -> Assess -> Settle)
  Registry lookup by jurisdictionCode -> ClaimJurisdictionPlugin
    ├── app.plugin.claims.fl  (Florida: free rock-damaged windshield rule + FL rules DB)
    ├── app.plugin.claims.tx  (Texas: standard deductible + TX regulatory rules)
    └── app.plugin.claims.ca  (California: CA consumer-protection endorsements)

Change impact when Florida updates windshield law:
  • Edit/test/deploy ONLY app.plugin.claims.fl
  • Zero regression risk to TX, CA, or Core claim workflow
```

- **Outcome:** Eliminates the army of analysts and testers previously required to touch a monolithic shared rules engine, delivering 3★ testability, deployability, and evolvability.

### How to Apply
1. Audit your domain for strong core-vs.-customization isomorphism (products, jurisdictions, tax forms, device models, payment methods).
2. Validate that 1★ Scalability, Elasticity, and Fault Tolerance (monolithic deployment) meet your operational SLAs.
3. Strip unused plug-ins per deployment profile (WildFly pattern) to maximize 3★ responsiveness.
- **Where to use:** Product-based tools (IDEs, CI servers, browsers, application servers) and customizable enterprise workflows (tax prep, multi-jurisdiction insurance, compliance engines).
- **When NOT to use:** Systems requiring massive independent elastic scaling per capability or fault-isolated multi-quantum uptime (move to Service-Based, Event-Driven, or Microservices in Ch. 14–17).
- **Verification:** Can you add a new tax form or state jurisdiction—or turn off an unused module like WildFly—without modifying or slowing down the Core System?

### Trade-Offs & Common Mistakes
- **Microkernel (3★ across all engineering traits, 1★ scale/fault) vs. Distributed styles** Microkernel delivers the highest engineering ratings among `$` monoliths (all 3★ plus 4★ simplicity) with zero distributed networking overhead, trading away horizontal scalability, elasticity, and fault tolerance (all 1★) due to single-quantum monolithic deployment.
- [Anti-pattern] Dumping every jurisdiction's rules into one giant shared rules engine until a single rule change requires an army of analysts, developers, and testers (Big Ball of Mud).
- [Anti-pattern] Shipping every optional plug-in enabled by default in performance-sensitive deployments instead of disabling unused features like WildFly.

### Links
- [contrasts-with] **layered-architecture/sec-10-3-governance-teams-ratings-and-use-cases**: Microkernel avoids Layered Architecture's Architecture Sinkhole antipattern and upgrades Modularity, Maintainability, Testability, Deployability, and Evolvability all to 3★.
- [contrasts-with] **pipeline-architecture/sec-12-3-teams-ratings-use-cases**: Both are `$`, 1-quantum, 4★-simplicity monoliths, but Microkernel scores 3★ on Modularity, Maintainability, and Deployability (vs. Pipeline's 2★) by isolating plug-in extensions rather than linear steps.

- **Search terms:** microkernel 2e ratings Figure 13-9 domain and technical partitioning single quantum simplicity 4 stars modularity maintainability testability deployability evolvability responsiveness 3 stars scalability elasticity fault tolerance 1 star WildFly JBoss Eclipse PMD Jira Jenkins Chrome Firefox IRS Form 1040 insurance claims windshield rules engine

---

## All 9 Inspected Figures (Original Redraws)

### undefined (p. 309, PDF 309) — Basic Components of Microkernel Architecture Style
- **What it shows:** A single monolithic deployment unit enclosing a central Core System with six independent Plug-in Components plugged into both sides through standardized sockets.
- **How to read:** Notice the outer 3D deployment boundary (monolith, quantum = 1), the central stable Core System, and the autonomous Plug-in Components attaching only to the Core—never to one another.
- **Key insight:** Separating minimal/happy-path core logic from volatile plug-in extensions yields high extensibility and clean isolation inside a simple single deployable.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-1.svg

```text
+---------------------------------------------------+
| [Plug-in] --[ ]                   [ ]-- [Plug-in] |
| [Plug-in] --[ ]   Core System     [ ]-- [Plug-in] |
| [Plug-in] --[ ]                   [ ]-- [Plug-in] |
+---------------------------------------------------+
```

### undefined (p. 312, PDF 312) — Microkernel Core System Variations
- **What it shows:** Two internal Core System structures side by side: a Layered core (technically partitioned into Presentation, Business, and Persistence layers) versus a Modular core (domain partitioned into 6 Domain components), each flanked by Plug-in components.
- **How to read:** Compare the horizontal technical bands inside the left Core System against the vertical domain component grid inside the right Core System while keeping the external plug-in topology identical.
- **Key insight:** The Core System itself is flexible—architects can structure it as Layered, Modular Monolith, or even separate domain services hosting domain-specific plug-ins.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-2.svg

```text
Layered Core (Technical):                 Modular Core (Domain):
[Plug-in]-[ Presentation ]-[Plug-in]      [Plug-in]-[ Domain ][ Domain ]-[Plug-in]
[Plug-in]-[   Business   ]-[Plug-in]      [Plug-in]-[ Domain ][ Domain ]-[Plug-in]
[Plug-in]-[ Persistence  ]-[Plug-in]      [Plug-in]-[ Domain ][ Domain ]-[Plug-in]
```

### undefined (p. 315, PDF 315) — Microkernel User Interface Variants
- **What it shows:** Three UI deployment options: (1) Embedded UI inside the single deployment unit, (2) Separate UI deployment unit calling the backend Core System, and (3) Separate UI that is itself a Microkernel (UI Core + UI Plug-ins) calling a backend Microkernel.
- **How to read:** Move left to right to trace increasing decoupling: 1 deployable unit on the left, 2 deployable units in the center, and dual microkernel extensibility across both UI and backend on the right.
- **Key insight:** Presentation need not be locked inside the backend monolith—when UI screens also require customer extensibility, the frontend itself can adopt Microkernel.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-3.svg

```text
1) [ UI -> Core + Plug-ins ]  (1 deploy)
2) [ UI ]  -->  [ Core + Plug-ins ]  (2 deploys)
3) [ Plug-in - UI Core - Plug-in ]  -->  [ Core + Plug-ins ]  (both microkernel)
```

### undefined (p. 316, PDF 316) — Shared Library Plug-in Implementation (Go Green)
- **What it shows:** Four point-to-point plug-ins packaged as independent shared libraries (JAR/DLL/Ruby Gem) attached to Go Green's Core System, called out as `assessment_iphone6s.jar`, `assessment_ipad4.jar`, and `assessment_galaxy5.jar`.
- **How to read:** Follow each curved callout arrow from the artifact filename to its corresponding Shared Library box attached directly to the Core System.
- **Key insight:** Packaging each device assessment plug-in as its own JAR/DLL/Gem enables clean physical isolation and runtime hot-swapping when paired with OSGi, Jigsaw, or Prism.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-4.svg

```text
    assessment_iphone6s.jar              assessment_ipad4.jar
               v                                  v
+-------------------------------------------------------------------+
| [Shared library] --[ ]   Core system   [ ]-- [Shared library]     |
| [Shared library] --[ ]                 [ ]-- [Shared library]     |
+-------------------------------------------------------------------+
               ^
    assessment_galaxy5.jar
```

### undefined (p. 317, PDF 317) — Package or Namespace Plug-in Implementation
- **What it shows:** Four compile-time plug-ins inside the same codebase organized by the recommended 4-node naming semantic `app.plugin.<domain>.<context>`: `app.plugin.assessment.iphone6s`, `app.plugin.assessment.ipad4`, and `app.plugin.assessment.galaxy5`.
- **How to read:** Read each namespace from left to right: `app` (root) -> `plugin` (strict plug-in role) -> `assessment` (domain grouping) -> `iphone6s` (specific device context).
- **Key insight:** Compile-time namespace plug-ins eliminate shared-library/OSGi operational complexity while keeping boundaries crystal clear and easy to govern.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-5.svg

```text
  app.plugin.assessment.iphone6s       app.plugin.assessment.ipad4
                v                                  v
+-------------------------------------------------------------------+
| [Plug-in comp.] --[ ]   Core system   [ ]-- [Plug-in comp.]       |
| [Plug-in comp.] --[ ]                 [ ]-- [Plug-in comp.]       |
+-------------------------------------------------------------------+
                ^
  app.plugin.assessment.galaxy5
```

### undefined (p. 318, PDF 318) — Remote Plug-in Access Using REST (or Messaging)
- **What it shows:** A central Core System deployment unit invoking four separately deployed Plug-in Component services over `{REST}` network calls.
- **How to read:** Observe that every Plug-in Component sits inside its own deployable cube connected to the Core via `{REST}`—yet all external requests still enter through the single Core System.
- **Key insight:** Remote plug-ins unlock runtime decoupling and async responsiveness without OSGi/Jigsaw/Prism, but keep the architecture at 1 quantum while adding distributed cost and remote failure risk.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-6.svg

```text
[Plug-in] <--{REST}-- +-------------+ --{REST}--> [Plug-in]
                      | Core system |
[Plug-in] <--{REST}-- +-------------+ --{REST}--> [Plug-in]
                      (still 1 quantum)
```

### undefined (p. 319, PDF 319) — The Spectrum of "Microkern-ality"
- **What it shows:** A continuous gradient spectrum measuring core functionality and volatility from Less functional ('pure' microkernels like Eclipse IDE and AST linters) on the left to More functional (standalone plug-in-capable products like Chrome/Firefox web browsers) on the right.
- **How to read:** Locate how useful your Core System is with zero plug-ins installed: minimal utility places it on the left ('pure' microkernel), while complete standalone value places it on the right.
- **Key insight:** All microkernels support plug-ins, but not all plug-in systems are pure microkernels—measuring core volatility determines where on the spectrum your system belongs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-7.svg

```text
Less functional  <======== Degree of "microkern-ality" ========>  More functional
(Pure Microkernels:                                              (Plug-in Products:
 Eclipse IDE, AST linters)                                        Chrome, Firefox)
```

### undefined (p. 323, PDF 323) — Microkernel Data Topologies: Core DB & Plug-in Stores
- **What it shows:** A monolithic microkernel where the Core System exclusively accesses the central Database at the bottom, while each of four Plug-in Components owns its own isolated Data Store on the sides.
- **How to read:** Notice the strict ownership arrows: only the Core System connects to the central Database, whereas each Plug-in connects solely to its own private Data Store (external or embedded).
- **Key insight:** Insulating plug-ins from the central shared database shields them from central schema changes while letting specialized plug-ins store device/jurisdiction rules privately.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-8.svg

```text
[Data store] <-- [Plug-in] --[ ]               [ ]-- [Plug-in] --> [Data store]
[Data store] <-- [Plug-in] --[ ]  Core system  [ ]-- [Plug-in] --> [Data store]
                                       |
                                       v
                                  [Database]
```

### undefined (p. 328, PDF 328) — Microkernel Architecture: 2nd Edition Characteristic Ratings
- **What it shows:** Exact 2nd Edition scorecard for Microkernel: Cost $, Partitioning Domain and technical (unique!), 1 quantum, Simplicity 4★, Modularity/Maintainability/Testability/Deployability/Evolvability/Responsiveness all 3★, Scalability/Elasticity/Fault tolerance 1★.
- **How to read:** Scan the structural/cost column highlighting dual Domain & Technical partitioning and 4★ simplicity, then the right column showing consistent 3★ engineering/responsiveness ratings versus 1★ monolithic operational ceilings.
- **Key insight:** Microkernel delivers the strongest engineering scorecard (all 3★) of any `$` monolithic style, remaining the go-to choice when extensibility and rule isolation outweigh elastic scale.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-13-9.svg

```text
Cost: $ | Partition: Domain & Technical (UNIQUE) | Quanta: 1
Simplicity: 4/5 | Modularity: 3/5 | Maintainability: 3/5
Testability: 3/5 | Deployability: 3/5 | Evolvability: 3/5
Responsiveness: 3/5 | Scalability: 1/5 | Elasticity: 1/5 | Fault tolerance: 1/5
```
