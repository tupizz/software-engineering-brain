# SAHP Chapter 13: Contracts

- **Book:** Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edition:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Pages:** pp. 365–380 (PDF 383–398)
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts/ch13-contracts
- **Verification:** 9/10 (2027-01-01) · Ledger 21/27 extracted

> **Plain-language summary:** Chapter 13 introduces Contracts as an orthogonal fourth dimension across the 3D distributed messaging space, mapping the strict-to-loose contract spectrum (XML/JSON Schema and gRPC through GraphQL/REST to KVP JSON), Consumer-Driven Contracts (pull-model CI/CD governance), Stamp Coupling (both the over-coupling/bandwidth anti-pattern and its deliberate use for choreographed workflows), and Sysops Squad's ticketing contract topology plus ADR-13.

## §13.1 · Strict Versus Loose Contracts, Microservices Contracts & Consumer-Driven Contracts (365–375)

> **Plain idea:** A contract in distributed architecture is the agreed format by which parts of a system exchange information or dependencies, forming an orthogonal fourth dimension across the 3D space of communication, consistency, and coordination. Choosing a technology like gRPC before analyzing contract strictness puts implementation ahead of architecture; architects must instead place each integration point intentionally along the strict-to-loose spectrum and pair loose payloads with Consumer-Driven Contracts (CDCs) when both decoupling and build-time safety are required.

In the chapter opening (Friday, April 15, 12:01), Sydney asks whether Sysops Squad should standardize on gRPC for every service call. Addison pushes back: gRPC is an implementation detail, whereas the architectural decision is whether each integration requires a strict or loose contract. Ford et al. define a contract for distributed hard parts as 'the format used by parts of an architecture to convey information or dependencies' (p. 366). Because contracts cut orthogonally across communication, consistency, and coordination (Figure 13-1), architects can pair synchronous or asynchronous transport with either strict or loose formats.

Contracts span a continuous spectrum from strict to loose (Figure 13-2, p. 367). On the strict end sit XML Schema (XSD), JSON Schema, binary/object serialization (e.g., Java RMI), and RPC frameworks including gRPC. Strict contracts enforce exact field names, types, constraints, and ordering: Example 13-1 (p. 368) specifies a JSON Schema contract requiring `acct`, `cusip`, and `shares` (integer with `minimum: 100`) as mandatory properties. In the middle sit GraphQL and REST (whose strictness depends on payload typing). REST models resources rather than RPC procedures, making contracts less brittle: querying an airplane resource for `seats` does not break if `engine` details are later added (p. 368). GraphQL lets consumers declare the exact subset of fields they need—Example 13-2 shows Wishlist requesting only `name: String` out of the full Customer Profile in Example 13-3 (`name`, `addr1`, `addr2`, `addr3`, `country`, `state`, `zip`, `email`, `phone`). Including every Profile field 'just in case' Wishlist might need them later is a stamp-coupling anti-pattern; keeping contracts on a 'need to know' basis avoids needless fragility (p. 369). At the loose end sit value-driven contracts, simple JSON, and key-value pair (KVP) arrays/maps—illustrated in Example 13-4 (p. 369), a minimal JSON map (`name: Mark`, `status: active`, `joined: 2003`) carrying only raw values without an enforced schema.

Strict and loose contracts present mirror-image trade-offs (Tables 13-1 and 13-2, pp. 370–372). Strict contracts deliver guaranteed contract fidelity, explicit versioning, easier build-time verification, and stronger self-documentation—at the cost of tight coupling and versioning overhead (notably, the authors list 'Versioned' as BOTH an advantage and a disadvantage of strict contracts, because versioning protects existing callers while adding migration and maintenance friction). Loose contracts maximize decoupling and evolvability, making independent service deployment far easier—at the cost of manual contract management and the need for automated fitness functions to prevent silent semantic drift.

In microservices architectures, Domain-Driven Design bounded contexts intensify the contract problem. Two services such as `ShipToCustomer` and `CatalogCheckout` with independent transactionality must share domain information such as `Customer Address` (Figure 13-3, p. 372). Using the same technology stack with a strictly typed contract—either platform-specific like RMI or implementation-independent like gRPC—yields high contract fidelity but tightly couples both services. Instead, giving each microservice its own bounded-context representation and exchanging loose JSON name-value pairs (Figure 13-4, p. 373: `{cust_id: 1234, name: Fred, item_id: 8981}`) fulfills BOTH overarching microservices goals: (1) bounded-context decoupling so each team evolves internal models aggressively, and (2) implementation/technology-stack decoupling so one service can move to another platform or language without affecting partners—making name-value pairs the 'lingua franca of integration architecture' (p. 373). Because the biggest downside of loose contracts is 'contract fidelity' (verifying parameter count and types), architects pair loose payloads with JSON Schema overlays or Consumer-Driven Contracts (CDCs, Figure 13-5, p. 374). CDCs invert traditional provider-pushed contracts into a pull model: each consumer writes automated contract tests declaring only the fields and value constraints it depends on and hands those tests to the provider's CI/CD pipeline. The provider keeps every consumer's test suite green on every build, achieving loose coupling, per-consumer variability in strictness (even validating numeric ranges beyond JSON Schema), and evolvability—at the price of requiring high engineering maturity and managing two interlocking mechanisms (loose payloads plus contract test suites, Table 13-3, p. 375).

### Principle: Decide Contract Strictness Before Transport Implementation
- **Rule:** Match contract strictness per integration point to semantic coupling and release cadence; never default globally to strict RPC or untyped payloads, and pair loose microservice contracts with Consumer-Driven Contract fitness functions in CI/CD.
- **Rationale:** Strict contracts guarantee build-time fidelity but propagate breaking changes across bounded contexts, whereas unverified loose contracts silently break at runtime; CDCs bridge the gap only when teams possess the CI/CD discipline to keep consumer contract tests green.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Contracts form an orthogonal dimension intersecting the 3D dynamic quantum coupling space of communication, consistency, and coordination (Fig. 13-1, p. 366).
- Contract types form a spectrum from strict (XML Schema, JSON Schema, Object, RPC including gRPC) through GraphQL and REST to loose (value-driven contracts, simple JSON, KVP arrays/maps) (Fig. 13-2, p. 367).
- Strict contract trade-offs include 'Versioned' in both Advantage and Disadvantage columns (Table 13-1, p. 371); loose contracts trade decoupling and evolvability for contract management and required fitness functions (Table 13-2, p. 372).
- Consumer-Driven Contracts invert provider-pushed schemas into a pull model where consumers submit automated contract tests executed in the provider's CI/CD pipeline, allowing per-consumer strictness and range checks beyond schema types (Fig. 13-5 & Table 13-3, pp. 374–375).

**What we infer:**
- Choosing gRPC everywhere in a polyglot or fast-evolving microservice ecosystem silently couples release cadences across bounded contexts that only need a few shared identifiers.
- GraphQL's field-level query selection achieves consumer-specific projection dynamically without requiring separate REST endpoints per caller, explaining why it sits in the middle of the strict-to-loose spectrum.

*All four code listings (Examples 13-1 through 13-4) and the ShipToCustomer / CatalogCheckout and Wishlist / Profile examples are grounded directly in Chapter 13 (pp. 368–375); no fictional listings were invented.*

### Worked Example (Created): Examples 13-1 to 13-4: Strict JSON Schema, GraphQL Subset Projection, and Loose JSON Name-Value Pairs
- **Scenario:** Contrasting how the same domain exchange looks across three points on the contract spectrum: a strict trading order schema (Ex. 13-1), a GraphQL Wishlist-to-Profile projection (Ex. 13-2 vs. Ex. 13-3), and a loose name-value JSON payload (Ex. 13-4), plus bounded-context separation between ShipToCustomer and CatalogCheckout (pp. 368–373).
- **Implementation:** Strict JSON Schema enforces types, numeric minimums (`shares >= 100`), and required keys at parse/build time. GraphQL lets Wishlist request only `name: String` from the 9-field Profile schema so changes to `addr1..zip` never break Wishlist. Loose JSON sends flat key-value pairs (`name`, `status`, `joined`) validated by consumer-driven contract tests in the provider's CI/CD pipeline.

```text
// Example 13-1. Strict JSON contract (printed p. 368 / PDF p. 386)
{
  "$schema": "http://json-schema.org/draft-04/schema#",
  "properties": {
    "acct": { "type": "number" },
    "cusip": { "type": "string" },
    "shares": { "type": "number", "minimum": 100 }
  },
  "required": ["acct", "cusip", "shares"]
}

// Example 13-2. Customer Wishlist Profile representation (GraphQL, p. 368)
type Profile {
  name: String
}

// Example 13-3. Customer Profile representation (GraphQL, p. 368)
type Profile {
  name: String
  addr1: String
  addr2: String
  addr3: String
  country: String
  state: String
  zip: String
  email: String
  phone: String
}

// Example 13-4. Name-value pairs in JSON (printed p. 369 / PDF p. 387)
{
  "name": "Mark",
  "status": "active",
  "joined": "2003"
}
```

- **Outcome:** Illustrates cleanly how moving rightward along the spectrum trades compile-time rigidity for bounded-context autonomy—and why pairing loose payloads with Consumer-Driven Contracts recovers automated verification without sacrificing evolvability.

### How to Apply
1. 1. Map each inter-service integration point separately—do not mandate one contract technology (like gRPC) across the entire architecture.
2. 2. Assess semantic coupling and deployment cadence between provider and consumer (do their fields co-evolve tightly, or do they live in distinct bounded contexts with different release speeds?).
3. 3. Select strict contracts (JSON Schema, XSD, Protobuf/gRPC) where fidelity, build-time verification, and co-evolving semantics outweigh coupling costs.
4. 4. Select loose contracts (simple JSON, KVP maps, GraphQL projections) across loosely coupled bounded contexts or independently released clients.
5. 5. For loose microservice contracts, implement Consumer-Driven Contracts (pull model) so every consumer's test suite executes automatically in the provider's CI/CD pipeline.
- **Where to use:** Any distributed architecture choosing integration formats between microservices, external mobile/web clients, or bounded contexts that evolve at different speeds.
- **When NOT to use:** Do not adopt Consumer-Driven Contracts if teams lack CI/CD discipline and routinely ignore or skip failing contract tests—broken integration points will linger undetected longer than with strict compile-time schemas.
- **Verification:** Every inter-service contract is explicitly classified on the strict-to-loose spectrum with rationale tied to semantic coupling and release cadence. Loose contracts between microservices have automated consumer-driven contract tests wired into the provider's CI/CD pipeline (blocking deploys on red).

### Trade-Offs & Common Mistakes
- **Strict vs. Loose Contracts?** Strict contracts (Table 13-1): Guaranteed contract fidelity, Versioned, Easier to verify at build time, Better documentation vs. Tight coupling, Versioned.
- **Provider-Pushed Schemas vs. Consumer-Driven Contracts (CDCs)?** Loose contracts (Table 13-2): Highly decoupled, Easier to evolve vs. Contract management overhead, Requires fitness functions.
- [Anti-pattern] Choosing a transport protocol such as gRPC as a blanket architectural standard before analyzing which links need strict vs. loose contracts.
- [Anti-pattern] Sharing a canonical domain class (like `Customer`) across bounded contexts instead of exchanging minimal values.
- [Anti-pattern] Adopting loose JSON payloads without automated Consumer-Driven Contract fitness functions, turning compile-time errors into silent production outages.

### Links
- [extends] **fundamentos-arq/ch06-measuring-and-governing-architecture-characteristics**: Applies FSA2's automated architecture fitness functions to govern loose contracts and Consumer-Driven Contracts in CI/CD pipelines.
- [connects] **aposd/ch04-modules-should-be-deep**: Reinforces APOSD's information hiding: exposing only required values across bounded contexts prevents change amplification.

- **Search terms:** strict contracts loose contracts contract spectrum XML Schema JSON Schema gRPC GraphQL REST KVP bounded context consumer-driven contracts CDC pull model fitness functions

---

## §13.2 · Stamp Coupling: Over-Coupling, Bandwidth Fallacy & Choreographed Workflow Management (376–379)

> **Plain idea:** Stamp coupling passes a large shared data structure between services when each service only reads or writes a small slice of it. Used carelessly—as when Wishlist fetches Profile's entire 500 KB structure just to read `name`—it causes brittle breaking changes and egregious bandwidth waste (1,000,000 KB/s vs. 400 KB/s); used intentionally, however, carrying workflow and transactional state inside the contract unlocks complex choreographed workflows without a central orchestrator.

Stamp coupling is both a recognized distributed pattern and a frequent accidental anti-pattern: a large document or data structure flows across multiple services, while each participant reads or updates only a small portion (Figure 13-6, p. 376). It appears legitimately where industry-standard document formats exist—such as the travel industry's global XML itinerary document passed between booking, airline, hotel, and car-rental systems, each updating only its own section.

When used accidentally in microservice integration, stamp coupling causes two severe failures. First, over-coupling (Figure 13-7, pp. 376–377): if the Wishlist Service only needs the customer's `name` (looked up by `id=123`) but couples strictly to the entire Profile data structure (`id`, `name`, `email`, `sms`, `addr1`, `addr2`, `addr3`, `city`, `state`, `zipcode`, `...`) in a misguided attempt at 'future proofing', any change to an unused field like `state` breaks the Wishlist contract. Second, the Bandwidth Fallacy (one of the Fallacies of Distributed Computing: 'bandwidth is infinite', p. 377): in-process monolith method calls hide object-passing costs, whereas across a network, passing a 500 KB Profile payload at 2,000 requests/second consumes 1,000,000 KB/s (nearly 1 GB/s!) for a single request type. Returning only the required `name` field (~200 bytes) drops network consumption to a perfectly reasonable 400 KB/s—a 2,500x reduction.

Yet stamp coupling also has a powerful legitimate architectural use: Stamp Coupling for Workflow Management in choreography (Figure 13-8, p. 378). When scalability or throughput pushes an architect toward choreographed dynamic coupling (Chapter 12) for a complex workflow, the contract can carry both domain payload and workflow metadata (workflow status, transactional state, error details) inside a transactional boundary. Each domain service updates its slice of the document and workflow state before forwarding it. At completion, the receiver inspects the contract for success/failure and errors; if atomic transactional consistency is required on failure, services rebroadcast the contract back to previously visited services to trigger compensating updates. Semantic coupling cannot be eliminated via implementation—it must live somewhere—so Table 13-4 (p. 379) summarizes the core trade-off: enabling complex workflows within choreographed solutions versus introducing (sometimes artificially) high coupling between collaborators and potential bandwidth bottlenecks at high scale.

### Principle: Never Pass Whole Entities 'Just in Case'; Use Stamp Coupling Only When Deliberately Carrying Shared Workflow State
- **Rule:** Project payloads down to the exact attributes each consumer uses (calculating payload × req/s bandwidth impact), and accept stamp coupling only when deliberately trading higher payload coupling for choreographed workflow scalability.
- **Rationale:** Unused fields in a strict contract create zero-value fragility and multiply network bandwidth by thousands of times, whereas carrying explicit workflow state in a document intentionally relocates unavoidable semantic coupling out of a central orchestrator.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Stamp coupling passes a large data structure between services when each service interacts with only a small part—common in industry-standard XML formats like travel itineraries (Fig. 13-6, p. 376).
- Coupling Wishlist strictly to Profile's entire structure breaks Wishlist whenever an unused field like `state` changes (Fig. 13-7, pp. 376–377).
- Bandwidth calculation (p. 377): 2,000 req/s × 500 KB = 1,000,000 KB/s vs. returning only `name` at 200 bytes = 400 KB/s.
- Stamp coupling can manage choreographed workflows by embedding workflow status, transactional state, and errors inside the contract within a transactional boundary, rebroadcasting to previously visited services for atomic restoration (Fig. 13-8 & Table 13-4, pp. 378–379).

**What we infer:**
- Note the minor wording quirk on printed p. 377 ('200 bytes per second, for a perfectly reasonable 400 KB'): mathematically 200 bytes/request × 2,000 requests/second = 400,000 bytes/second ≈ 400 KB/s, confirming the authors' 2,500x bandwidth reduction comparison.

*Grounded directly in the book's travel itinerary XML example, Wishlist/Profile bandwidth calculation (pp. 376–377), and choreographed workflow boundary (p. 378).*

### Worked Example (Created): Wishlist-to-Profile Bandwidth Calculation & Choreographed Workflow Document
- **Scenario:** Wishlist Service calls `get profile (id=123)` at 2,000 req/s needing only `name`, contrasted with passing a workflow-annotated document across two choreographed domain services inside a transactional boundary (pp. 376–378).
- **Implementation:** Eliminate accidental stamp coupling by narrowing the Wishlist–Profile contract (via GraphQL projection or a minimal endpoint) from 500 KB to 200 bytes. Conversely, when eliminating an orchestrator for throughput, embed explicit workflow status, transactional state, and error fields in the travelling document so services can inspect or rebroadcast on rollback.

```text
Bandwidth Impact (p. 377):
  Accidental Stamp Coupling : 2,000 req/s × 500 KB    = 1,000,000 KB/s (~1 GB/s)
  Minimal Contract (`name`) : 2,000 req/s × 200 bytes =       400 KB/s (2,500x less)

Choreographed Stamp-Coupled Workflow (Fig. 13-8, p. 378):
  [Client] --in--> [Doc v0: wfState=INIT]
                     --> (Domain Svc A updates slice A + wfState)
                   [Doc v1: sliceA, wfState=STEP1_OK]
                     --> (Domain Svc B updates slice B + wfState)
                   [Doc v2: sliceA, sliceB, wfState=DONE]
  [Client] <--out- (inspect status/errors; on failure rebroadcast for compensation)
```

- **Outcome:** Prevents the Bandwidth Fallacy and brittle unrelated-field breaks on routine queries while giving architects a deliberate, trade-off-aware mechanism to manage complex choreographed workflows.

### How to Apply
1. 1. Audit existing inter-service DTOs to compute the ratio of fields actually consumed versus fields transmitted.
2. 2. Multiply payload size by peak request rate (`bytes × req/s`) to expose hidden Bandwidth Fallacy costs.
3. 3. Replace over-broad DTO contracts with minimal projections (GraphQL subsets, targeted REST responses, or CDC-governed loose payloads).
4. 4. Only adopt stamp coupling intentionally when industry document standards mandate it OR when choreographing a complex workflow that needs embedded workflow/transactional state without a central orchestrator.
- **Where to use:** High-throughput choreographed workflows needing embedded state propagation without a central orchestrator, or ecosystems bound to industry-standard shared XML/JSON documents.
- **When NOT to use:** Never use stamp coupling for simple point-to-point data lookups ('future proofing' a service by returning an entire entity) or at extreme request rates where large documents saturate network bandwidth.
- **Verification:** No consumer receives unused entity fields over high-frequency service calls without an explicit ADR justifying stamp coupling. Choreographed stamp-coupled workflows explicitly define error propagation and rebroadcasting semantics for rollback inside their transactional boundary.

### Trade-Offs & Common Mistakes
- **Minimal Projected Payloads vs. Deliberate Stamp Coupling for Choreography?** Advantage (Table 13-4): Allows complex workflows within choreographed solutions. Disadvantages (Table 13-4): Creates (sometimes artificially) high coupling between collaborators; Can create bandwidth issues at high scale.
- [Anti-pattern] Returning an entire entity record 'in case the consumer needs other fields later', causing unrelated schema changes to break downstream services.
- [Anti-pattern] Ignoring cumulative network bandwidth (`payload × req/s`) because developers are accustomed to near-zero-cost in-memory references inside a monolith.

### Links
- [extends] **fundamentos-arq/ch09-foundations**: Quantifies FSA2's Distributed Computing Fallacy #3 ('Bandwidth is infinite') with the Wishlist–Profile 500 KB × 2,000 req/s calculation.
- [connects] **arch-hard-parts/ch12-transactional-sagas**: Shows how deliberate stamp coupling carries workflow/transactional state through choreographed Chapter 12 sagas without an orchestrator.

- **Search terms:** stamp coupling over-coupling bandwidth fallacy 500 KB 2000 req/s 1000000 KB/s 400 KB/s Wishlist Profile workflow management choreography transactional boundary

---

## §13.3 · Sysops Squad Saga: Managing Ticketing Contracts & ADR-13 (Expert Mobile App) (379–380)

> **Plain idea:** Contract strictness must follow both semantic coupling and external deployment constraints. In Sysops Squad's ticketing workflow, Addison and Sydney choose tight contracts between the Ticket Orchestrator and the tightly co-evolving Ticket Management and Ticket Assignment services, loose async contracts for Notification and Survey, and—crucially—a loose name-value contract with a temporary extension mechanism for the Expert Mobile App because public app-store approval slows mobile releases.

In the closing Sysops Squad saga (Tuesday, May 10, 10:10, pp. 379–380), Addison sketches the contract topology for the entire ticket management workflow (Figure 13-9, p. 380) and reviews it with Sydney over coffee. Rather than applying one blanket contract policy, every collaborator link is assigned strictness based on how tightly its domain semantics evolve and how quickly it can deploy.

Between the Ticket Orchestrator and the two core ticketing services—Ticket Management (containing `Ticket Creation` and `Ticket Completion`, called synchronously) and Ticket Assignment (called asynchronously)—the contracts are **Tight**. Their data is highly semantically coupled and changes in lockstep: adding new ticket types immediately requires Ticket Assignment to synchronize. Conversely, the asynchronous links from the Ticket Orchestrator to Notification Service (`Customer Notification`) and Survey Service (`Customer Survey`) use **Loose** contracts because their information evolves more slowly and gains nothing from brittle schema coupling.

Sydney spots a subtle edge case: nominally, the bidirectional communication between the Ticket Orchestrator and the Sysops Expert Mobile Application has tight semantic affinity with ticket assignment—so shouldn't it also use a tight contract? Addison praises the catch and explains the decisive operational constraint: the Expert Mobile App deploys through a **public app store**, whose review and approval process introduces unpredictable release delays. Coupling the backend orchestrator tightly to an app-store-gated client would freeze backend evolution. Therefore, they choose a **Loose** name-value pair contract with a temporary extension mechanism and record the decision, trade-offs, and revisit trigger in ADR-13 (p. 380).

### Principle: Release-Cadence Asymmetry Overrides Semantic Affinity Toward Loose Contracts
- **Rule:** Even when two collaborators share tightly coupled domain semantics, use a loose, extensible contract whenever an external gatekeeper (such as a public app store or third-party release cycle) prevents synchronized deployment.
- **Rationale:** Tight contracts assume both ends can evolve and deploy together; when one side faces external approval lag, loose contracts plus explicit validation logic prevent the slowest-deploying client from blocking the entire backend.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- In Figure 13-9 (p. 380), Ticket Orchestrator uses Tight contracts with Ticket Management (sync) and Ticket Assignment (async), and Loose contracts with Notification Service (async), Survey Service (async), and the Sysops Expert Mobile Application (bidirectional sync).
- ADR-13 ('ADR: Loose Contract for Sysops Squad Expert Mobile Application', p. 380) records the Context (public app store deployment delays), Decision (loose name-value pair contract + temporary extension mechanism), and Consequences (revisit if app store allows faster/continuous deployment; more contract validation logic must reside in the orchestrator and mobile app).

**What we infer:**
- Notice that Figure 13-9 proves contract strictness is truly orthogonal to sync/async transport: Ticket Assignment is asynchronous yet Tight, while the Expert Mobile App is synchronous yet Loose.

*Verbatim ADR-13 structure and Figure 13-9 Sysops Squad contract topology extracted directly from printed pp. 379–380 (PDF pp. 397–398).*

### Worked Example (Created): ADR-13: Loose Contract for Sysops Squad Expert Mobile Application
- **Scenario:** Sysops Squad maps contract strictness across all five integration edges of the Ticket Orchestrator and documents the non-obvious decision to keep the Expert Mobile App contract loose despite tight semantic affinity with Ticket Assignment (pp. 379–380).
- **Implementation:** Assign Tight contracts to Ticket Management (sync) and Ticket Assignment (async), Loose contracts to Notification Service (async) and Survey Service (async), and a Loose name-value pair contract with an extension mechanism to the Expert Mobile App—shifting contract validation logic into both the orchestrator and mobile app.

```text
ADR: Loose Contract for Sysops Squad Expert Mobile Application (printed p. 380 / PDF p. 398)

Context:
  The mobile application used by Sysops Squad experts must be deployed through the
  public app store, imposing delays on the ability to update contracts.

Decision:
  - We will use a loose, name-value pair contract to pass information to and from
    the orchestrator and the mobile application.
  - We will build an extension mechanism to allow temporary extensions for
    short-term flexibility.

Consequences:
  - The decision should be revisited if the app store policy allows for faster
    (or continuous) deployment.
  - More logic to validate contracts must reside in the orchestrator and mobile
    application.
```

- **Outcome:** Decouples backend ticket-workflow releases from public app-store review delays while keeping tightly co-evolving internal ticket services strongly verified.

### How to Apply
1. 1. Draw every collaborator edge around your workflow orchestrator or hub, marking both transport mode (sync vs. async) and deployment gatekeepers.
2. 2. Apply Tight contracts to internal collaborators that share volatile domain semantics and deploy under your own CI/CD control.
3. 3. Apply Loose contracts to slow-changing peripheral services (notifications, surveys) and to externally gated clients (app stores, partner APIs).
4. 4. Document every non-obvious strictness choice in an ADR that explicitly names both the added validation burden and the revisit condition.
- **Where to use:** Mixed internal-and-external workflows combining tightly co-evolving core microservices, auxiliary notification/survey services, and app-store-distributed mobile clients.
- **When NOT to use:** Do not incur the extra validation logic of loose contracts if the client deploys continuously under your own control (e.g., an internal web frontend deployed alongside the backend) and shares tight domain coupling.
- **Verification:** ADR-13 explicitly records both the temporary extension mechanism and the validation logic obligation in orchestrator + mobile app. Every edge in the workflow diagram independently justifies its sync/async transport AND its tight/loose contract strictness.

### Trade-Offs & Common Mistakes
- **Tight vs. Loose Contract for Sysops Squad Expert Mobile App (ADR-13)?** Loose mobile contract gains deployment flexibility and shields backend cadence from public app-store delays, at the cost of extra contract validation logic inside both the orchestrator and mobile client. Heterogeneous per-edge strictness matches each link's true coupling profile rather than forcing a one-size-fits-all compromise.
- [Anti-pattern] Assuming synchronous calls must always be tight and asynchronous calls must always be loose (Fig. 13-9 shows both exceptions: async+Tight Ticket Assignment and sync+Loose Expert Mobile App).
- [Anti-pattern] Forgetting to document a revisit trigger in the ADR when the decision depends on an external constraint like app-store review policy.

### Links
- [extends] **fundamentos-arq/ch19-architecture-decisions**: Applies FSA2's ADR discipline (Context, Decision, Consequences) in ADR-13 to document app-store release constraints and revisit criteria.
- [connects] **working-effectively-legacy-code/ch04-the-seam-model**: Uses loose extension points as evolutionary seams shielding backend cadence from slow-deploying external mobile clients.

- **Search terms:** Sysops Squad Ticket Orchestrator Ticket Management Ticket Assignment Notification Service Survey Service Expert Mobile App public app store ADR-13 loose contract name-value pair

---

## All 9 Inspected Figures (Original Redraws)

### Figure 13-1 (p. 366, PDF 384) — Three-dimensional intersecting space for messaging forces in distributed architectures
- **What it shows:** The 3D dynamic quantum coupling cube (Communication: Synchronous–Asynchronous, Consistency: Atomic–Eventual, Coordination: Orchestrated–Choreographed) intersected orthogonally by Contracts as a fourth dimension.
- **How to read:** Read the three outer axes as the Chapter 12 saga design space and the purple cutting plane as the strict-to-loose contract axis that applies independently at any vertex.
- **Key insight:** Contract strictness is orthogonal to transport, consistency, and coordination—you can combine async messaging with tight contracts or sync calls with loose contracts.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-1.svg

```text
Consistency (Atomic..Eventual) x Communication (Sync..Async) x Coordination (Orch..Chor) intersected by Contracts (Strict..Loose)
```

### Figure 13-2 (p. 367, PDF 385) — The spectrum of contract types, from strict to loose
- **What it shows:** A continuum from Strict contracts (XML Schema, JSON Schema, Object, RPC including gRPC) through balanced middle formats (GraphQL, REST) to Loose contracts (value-driven contracts, simple JSON, KVP arrays/maps).
- **How to read:** Move left for stronger compile/build-time fidelity and tighter coupling; move right for looser coupling and easier independent evolution.
- **Key insight:** Contracts are a spectrum, not a binary choice—architects select the exact strictness needed per integration point.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-2.svg

```text
STRICT [XML Schema, JSON Schema, Object, RPC/gRPC] <---> [GraphQL, REST] <---> LOOSE [Value-driven, Simple JSON, KVP arrays/maps]
```

### Figure 13-3 (p. 372, PDF 390) — Two services that must share domain information about the customer
- **What it shows:** ShipToCustomer and CatalogCheckout microservices, each encapsulating its own database and referencing a Customer concept across bounded contexts.
- **How to read:** Observe that both boxes contain a Customer concept, yet belong to distinct fulfillment and checkout bounded contexts with different internal needs.
- **Key insight:** Sharing one rigid Customer contract between separate bounded contexts couples both teams to changes in attributes only one context cares about.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-3.svg

```text
[ShipToCustomer (Customer + DB)] <== shared concept ==> [CatalogCheckout (Customer + DB)]
```

### Figure 13-4 (p. 373, PDF 391) — Microservices with their own internal semantic representation can pass values in simple messages
- **What it shows:** ShipToCustomer and CatalogCheckout maintaining independent internal customer representations while exchanging only a minimal JSON payload (`cust_id: 1234`, `name: Fred`, `item_id: 8981`).
- **How to read:** Compare the rich internal domain models inside each bounded context against the tiny three-field JSON card crossing the boundary.
- **Key insight:** Bounded-context autonomy thrives when only minimal shared values cross the wire rather than shared internal object graphs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-4.svg

```text
[ShipToCustomer internal model] <-- {cust_id:1234, name:Fred, item_id:8981} --> [CatalogCheckout internal model]
```

### Figure 13-5 (p. 374, PDF 392) — Consumer-driven contracts allow the provider and consumers to stay in sync via automated architectural governance
- **What it shows:** Three consumer teams defining individual contract test suites and pushing/pulling them into the single Provider's CI/CD build pipeline.
- **How to read:** Follow the green arrows right-to-left: each consumer submits only the contract checks it requires, and the provider keeps all three suites green on every build.
- **Key insight:** Consumer-Driven Contracts invert contracts into a pull model, combining loose payloads with build-time automated verification and per-consumer strictness.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-5.svg

```text
[Provider Service + CI/CD (Tests A, B, C)] <--- Contract+Tests --- [Consumer A / B / C]
```

### Figure 13-6 (p. 376, PDF 394) — Stamp coupling between four services
- **What it shows:** A shared multi-section document passing sequentially through four services, where each service populates or reads only its own color-coded section.
- **How to read:** Track Doc v0 through Doc v4 from left to right as Service 1..4 each fill one horizontal band in turn.
- **Key insight:** Each collaborator carries the full document even though it interacts with only a small slice—useful for industry-standard XML itineraries, risky when accidental.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-6.svg

```text
Doc v0 -> Svc1 -> Doc v1 -> Svc2 -> Doc v2 -> Svc3 -> Doc v3 -> Svc4 -> Doc v4
```

### Figure 13-7 (p. 377, PDF 395) — The Wishlist Service is stamp coupled to the Profile Service
- **What it shows:** Wishlist Service calling `get profile (id=123)` and receiving all 10+ Profile fields (`id`, `name`, `email`, `sms`, `addr1..3`, `city`, `state`, `zipcode`, `...`) even though it only reads `name`.
- **How to read:** Notice the red highlight on `name` on the left versus the entire 500 KB structure returned from the right, creating 1,000,000 KB/s at 2,000 req/s.
- **Key insight:** Accidental stamp coupling creates both breaking fragility (changes to unused `state` break Wishlist) and massive network waste (2,500x excess bandwidth).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-7.svg

```text
[Wishlist (needs: name)] --get profile(id=123)--> [Profile] --returns ALL fields (500 KB)--> [Wishlist]
```

### Figure 13-8 (p. 378, PDF 396) — Using stamp coupling for workflow management
- **What it shows:** A travelling contract carrying both workflow/transactional state and domain sections through two choreographed domain services inside a dashed Transactional Boundary, returning the final contract status to the caller.
- **How to read:** Follow the green entry arrow into v0, through Domain Svc A (v1) and Domain Svc B (v2), and back along the top gold return arrow carrying final status/errors.
- **Key insight:** Embedding workflow state inside a stamp-coupled contract lets choreographed services execute complex multi-step workflows without a central orchestrator bottleneck.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-8.svg

```text
Request -> [Transactional Boundary: Doc(WF+A+B) -> SvcA -> Doc -> SvcB -> Doc] -> Return status/errors
```

### Figure 13-9 (p. 380, PDF 398) — Types of contracts between collaborators in the ticket management workflow
- **What it shows:** Sysops Squad's Ticket Orchestrator linked via Tight contracts to Ticket Management (sync) and Ticket Assignment (async), and via Loose contracts to Notification Service (async), Survey Service (async), and the Sysops Expert Mobile App (bidirectional sync).
- **How to read:** Solid arrows denote synchronous calls and dotted arrows denote asynchronous messaging; red badges mark Tight contracts and teal badges mark Loose contracts.
- **Key insight:** Both transport (sync/async) and contract strictness (tight/loose) vary independently per collaborator—app-store approval delays force the Expert Mobile App to stay Loose.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-13-9.svg

```text
Customer -> Ticket Orchestrator <=Loose=> Expert Mobile App; Orchestrator -> TicketMgmt(sync/Tight), TicketAssign(async/Tight), Notification(async/Loose), Survey(async/Loose)
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [CONFIRMS] AsyncAPI Specification v3.1.0 (Jan 2026) & Pact Broker v2.125.0 (Nov 2026): First-Class Multi-Format Async Contracts and Pull-Model CI Verification (2026-01-31)
- **Primary source:** https://github.com/asyncapi/spec/releases/tag/v3.1.0 (AsyncAPI Initiative (Linux Foundation) & Pact Foundation · AsyncAPI Official GitHub Release v3.1.0 (paired with Pact Broker v2.125.0))
- **What changed:** AsyncAPI v3.x (reaching v3.1.0 in Jan 2026) cleanly decoupled channels, operations, and multi-format message schemas (JSON Schema, Avro, Protobuf) for both pub/sub and request/reply workflows, while Pact Broker (v2.125.0 in Nov 2026) and Bi-Directional Contract Testing matured automated pull-model contract verification across HTTP/REST and asynchronous event streams (Kafka, SQS, SNS).
- **Relation to Ch. 5:** Strongly confirms Chapter 13's Consumer-Driven Contracts thesis (Fig. 13-5, Table 13-3): modern contract tooling now enforces loose name-value/event payloads in CI/CD pipelines across both synchronous and asynchronous transports without forcing monolithic shared classes.
- **Engineering takeaway:** Pair AsyncAPI 3.1+ channel definitions with Pact Consumer-Driven or Bi-Directional contract checks in provider CI pipelines to enforce Chapter 13's 'need to know' payloads on both REST and Kafka/SQS edges.
