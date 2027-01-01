# FSA2 Chapter 23: Diagramming Architecture

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 701–714 (PDF 701–714)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch23-diagramming-architecture
- **Verification:** 10/10 (2027-01-01) · Ledger 19/19 extracted

> **Plain-language summary:** Brilliant technical ideas never ship unless architects communicate them so managers fund them and developers build them. Richards and Ford distill architectural diagramming into four durable disciplines: preserve context across views via Representational Consistency; start with ephemeral low-fidelity sketches to avoid Irrational Artifact Attachment before moving to layered stencil/magnet tools used semantically; choose lightweight pragmatic standards (UML class/sequence, Simon Brown's C4, or Open Group's ArchiMate) without heavy CASE bloat; and follow crisp visual craft rules (solid=sync, dashed=async, accessible iconography beyond color alone, and explicit keys whenever ambiguity could arise).

## §23.1.1–23.1.2 · Representational Consistency, Tools, Semantic Layers & Standards (UML, C4, ArchiMate) (pp. 701–711)

> **Plain idea:** Never zoom into a subsystem without first showing where it sits in the bigger architecture (Representational Consistency). Sketch on throwaway low-fidelity media early—or a tablet hooked to a projector—so you don't fall victim to Irrational Artifact Attachment (refusing to discard a bad design just because you spent 4 hours polishing it in Visio). Once the design stabilizes, build layered diagrams where each layer carries semantic meaning (base topology vs. implementation protocols vs. DDD/transaction overlays) using UML class/sequence, Simon Brown's C4, or Open Group's ArchiMate.

**Communication & Representational Consistency** (**Figure 23-1**, pp. 701–704): Effective communication is decisive—however brilliant your ideas, if you cannot persuade managers to fund them and developers to build them, they never materialize. **Representational Consistency** is the practice of ALWAYS showing the relationship between parts of an architecture before switching views (vital in both diagrams and presentations). Figure 23-1 demonstrates zooming out of `Recipes` inside Silicon Sandwiches' `Local` plugin container (`Recipes`, `Inventory`, `Promotion`, `Location` + `Database`) via dotted callout lines into the internal `code` blocks of `Recipes`, keeping viewer scope unmistakable.

**Tools & Irrational Artifact Attachment** (pp. 704–707, **Sidebars 1 & 2**): Learn your diagramming tool deeply (the authors drew every original book diagram in **OmniGraffle**, later refined by O'Reilly illustrators), yet rely on **low-fidelity ephemeral artifacts** early in design to avoid the **Irrational Artifact Attachment** antipattern (**Sidebar 1, p. 705**): a person's irrational attachment to an artifact is proportional to the time invested producing it (spending 4 hours polishing a Visio diagram makes you far more defensive than spending 2 hours; Agile index cards/stickies let people throw away flawed designs freely). Beyond classic smartphone photos of *'Do not erase!'* whiteboards, a **tablet connected to a projector** yields **four advantages**: (1) unlimited canvas; (2) easy copy/paste *'what-if'* scenarios without cluttering the original; (3) already-digitized glare-free images; (4) effortless remote collaboration.
Three baseline tool capabilities to look for (pp. 706–707): **(1) Layers** (toggle logical groups and build presentations progressively), **(2) Stencils/Templates** (reusable org-wide icons for consistency and speed), and **(3) Magnets** (snap anchor points for clean line alignment). **Sidebar 2 (p. 707) — Use Layers Semantically, Not Decoratively**: base layer = **architecture topology** (containers, DBs, dependencies, brokers, abstract *'synchronous communication'* without naming a protocol); next layer = **implementation details** (DB vendor, specific protocols); optional overlay layers = **DDD bounded contexts, transactional scopes, or other architectural metadata**.

**Formal Diagramming Standards: UML, C4 & ArchiMate** (**Figure 23-2**, pp. 707–711):
1. **UML (Unified Modeling Language, p. 707)**: Created in the **1980s** by **Grady Booch, Ivar Jacobson, and Jim Rumbaugh** to unify competing design philosophies; committee design limited adoption outside mandated orgs, though **class diagrams** and **sequence diagrams** remain widely used while most other UML diagram types fell into disuse.
2. **C4 Model (pp. 708–711, Figure 23-2)**: Developed by **Simon Brown between 2006 and 2011** to fix UML's shortcomings and modernize architectural diagramming around **four Cs**: **(a) Context** (whole system, user roles, external dependencies), **(b) Container** (physical/often logical deployment boundaries—great meeting point between Ops and architects), **(c) Component** (architect's core component view, shown for Silicon Sandwiches in Figure 23-2), and **(d) Class** (reuses UML class diagrams since they already work). Actively maintained with rich ecosystem templates.
3. **ArchiMate (p. 711)**: Portmanteau of ***architecture*** and ***animate***—an open-source enterprise architecture modeling language from **The Open Group** for describing, analyzing, and visualizing architectures within and across business domains; intentionally designed to be *'as small as possible'* rather than covering every edge case.

### Principle: Sketch Cheaply First, Keep Context Visible Across Zooms & Layer Semantics Cleanly
- **Rule:** Use low-fidelity ephemeral sketches (or a tablet) until design debates stabilize to prevent Irrational Artifact Attachment, maintain Representational Consistency whenever zooming between views, organize diagram tool layers semantically (topology -> implementation -> overlays), and adopt lightweight standards (C4, ArchiMate, UML class/sequence).
- **Rationale:** Cheap early drawings protect architectural objectivity, representational consistency prevents audience disorientation, and semantic layers make one diagram reusable across executive, Ops, and developer audiences.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Defines Representational Consistency (Figure 23-1, pp. 701–704) and Irrational Artifact Attachment (Sidebar 1, p. 705: 4h vs. 2h Visio example, Agile stickies/index cards, 4 advantages of tablet+projector over whiteboard, OmniGraffle book workflow).
- Lists 3 core tool capabilities (Layers, Stencils/templates, Magnets) and Sidebar 2 (Semantic vs. Decorative layers: topology base -> implementation layer -> DDD/transactional overlays, pp. 706–707).
- Reviews UML (1980s: Grady Booch, Ivar Jacobson, Jim Rumbaugh; class & sequence survive), C4 (Simon Brown 2006–2011: Context, Container, Component, Class + Figure 23-2 Silicon Sandwiches), and ArchiMate (architecture + animate, The Open Group, 'as small as possible', pp. 707–711).

**What we infer:**
- Semantic layering (base topology vs. protocol implementation vs. bounded contexts) pairs naturally with diagrams-as-code tools (Structurizr/C4, Mermaid, PlantUML) where views project different semantic slices from one model.

*The 4-layer semantic diagramming blueprint below is an original created example implementing Sidebar 2 (p. 707) for an e-commerce checkout review.*

### Worked Example (Created): Structuring One Diagram File with 4 Semantic Layers for Three Audiences
- **Scenario:** An architect must brief executives, SRE/Ops, and developers on a new Order Processing topology without maintaining three diverging diagrams.
- **Implementation:** Build one master diagram with toggleable semantic layers following Sidebar 2 (p. 707) and C4 zoom consistency.

```text
Layer 1 (Base Topology - Executive & All):   Containers, DBs, Sync vs Async links (no tech names)
Layer 2 (Implementation - Dev & SRE):        PostgreSQL 16, Kafka, gRPC, Kubernetes Ingress
Layer 3 (DDD Bounded Contexts - Architects): Ordering vs Fulfillment vs Billing boundaries
Layer 4 (Transaction Scope - Risk Storming): Distributed saga boundaries & compensation paths
```

- **Outcome:** Executives see Layer 1 cleanly; Ops toggles Layer 1+2; Risk Storming toggles Layer 1+3+4—zero duplicate files and zero drift.

### How to Apply
1. Explore early designs on sticky notes, whiteboard, or a tablet+projector—never polish in Visio/OmniGraffle until major debates settle.
2. Whenever zooming from topology to internals, keep an inset or dotted callout showing exact placement inside the parent diagram (Representational Consistency).
3. Configure org-wide stencils/templates and separate diagram layers semantically (Layer 1: topology; Layer 2: tech/protocols; Layer 3+: DDD/transactions).
4. Standardize on C4 (Context/Container/Component/Class) for software architecture, ArchiMate for enterprise cross-domain views, and UML only for class/sequence details.
- **Where to use:** Every architecture review, Risk Storming prep, onboarding doc, and executive presentation.
- **When NOT to use:** Avoid spending hours perfecting vector diagrams during Day-1 discovery, and avoid forcing all 14 UML diagram types or rigid CASE tools onto agile teams.
- **Verification:** Does every zoomed-in slide/diagram show its parent context first, and are diagram layers organized semantically rather than purely visually?

### Trade-Offs & Common Mistakes
- **Low-fidelity ephemeral sketches vs. polished formal diagrams (pp. 704–706)** Low-fidelity sketches look rough for formal docs, but prevent Irrational Artifact Attachment and accelerate early iteration; polish only after consensus emerges.
- [Anti-pattern] Irrational Artifact Attachment: defending a bad architecture because you invested 4+ hours polishing its diagram.
- [Anti-pattern] Contextless zoom-ins: jumping straight into plugin internals without showing where they live in the overall system.
- [Anti-pattern] Decorative layering: grouping layers by visual styling rather than semantic slices (topology vs. implementation vs. domain).

### Links
- [complements] **architecture-decisions/sec-21-3-storing-applying-adrs-and-genai-llms**: Chapter 21 noted C4 and ArchiMate cover visual structure while ADRs supply the missing 'why' documentation; Chapter 23 details how to draw those diagrams effectively.

- **Search terms:** representational consistency Irrational Artifact Attachment Visio 4 hours tablet projector OmniGraffle layers stencils magnets semantic layers UML Grady Booch Ivar Jacobson Jim Rumbaugh C4 Simon Brown 2006 2011 Context Container Component Class ArchiMate Open Group architecture animate consistência de representação apego irracional a artefatos

---

## §23.1.3–23.2 · Practical Diagram Guidelines, Colorblind Accessibility & Pragmatic Exceptions (pp. 711–714)

> **Plain idea:** Every architect can develop a personal visual style as long as six practical craft rules hold: title every element, make lines thick with solid=synchronous and dashed=asynchronous, keep shapes consistent (e.g., 3D boxes for deployables, rectangles for containers, cylinders for DBs), label anything ambiguous, pair color with distinct iconography/shapes so colorblind readers never lose meaning (like traffic lights with distinct symbols), and include a Key—because an easily misinterpreted diagram is worse than no diagram at all.

**Six Practical Diagram Guidelines** (pp. 711–714, **Figure 23-3**):
1. **Titles (p. 711)**: Give every diagram element a title unless universally known to the audience; use rotation or visual anchoring so titles clearly 'stick' to the right element while using space efficiently.
2. **Lines (p. 711)**: Make lines thick enough to be clearly legible; use directional/bidirectional arrows for information flow and keep arrow semantics consistent. **Universal architecture diagram convention**: **solid lines almost always mean synchronous communication**, and **dashed lines mean asynchronous communication**.
3. **Shapes (p. 712)**: No universal standard shape set exists across all software engineering, so architects adopt consistent personal or organizational conventions—the authors use **3D boxes for deployable artifacts**, **rectangles for containers**, and **cylinders for databases**.
4. **Labels (p. 712)**: Label every item whenever any possibility of ambiguity exists.
5. **Color & Accessibility (pp. 712–714, Figure 23-3)**: Architects often underuse color due to decades of black-and-white technical books; color helps distinguish artifacts (as Figure 23-3 reproduces Ch. 19's GGG microservices grouped in distinct shades of gray). **Critical accessibility rule (p. 714)**: never rely on color ALONE to convey critical distinctions because colorblind or visually impaired readers will miss them—ALWAYS pair color with **unique iconography/shapes/badges**, just as street crosswalk lights pair green ('Go') and red ('Stop') with distinct figures/symbols.
6. **Keys / Legends (p. 714)**: Whenever shapes or notation could be ambiguous for any reason, include an explicit key/legend. ***"An easily misinterpreted diagram is worse than no diagram at all."***

**Summary — Pragmatic Standards vs. Heavy CASE Tools** (Section 23.2, p. 714): Standards promote consistent organizational communication, yet architects routinely bend rules when a rigid standard fails to express a design cleanly—establish org standards while permitting reasonable exceptions. Contrast modern lightweight diagrams with legacy **CASE (Computer-Aided Software Engineering)** tools that forced architects to build elaborate noisy models to express simple ideas. Favor lightweight tools and fast rough artifacts early, and never fall so in love with your drawings that you lose objectivity.

### Principle: Optimize Every Diagram for Zero Misinterpretation and Universal Accessibility
- **Rule:** Enforce solid=synchronous and dashed=asynchronous lines, consistent shapes (3D deployables, rectangles for containers, cylinders for DBs), explicit titles/labels/keys, and dual visual encoding (color + iconography) for colorblind accessibility—allowing pragmatic exceptions over rigid CASE bureaucracy.
- **Rationale:** An easily misinterpreted diagram actively causes architectural bugs and misaligned implementations—making clarity, legend completeness, and accessibility non-negotiable.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Details all 6 guidelines: Titles, Lines (solid=sync, dashed=async), Shapes (3D boxes=deployables, rectangles=containers, cylinders=DBs), Labels, Color + colorblind iconography (crosswalk lights analogy, Figure 23-3), and Keys ('easily misinterpreted diagram is worse than no diagram at all', pp. 711–714).
- Contrasts lightweight modern diagramming with legacy heavy CASE tools and endorses org standards with reasonable exceptions (Section 23.2, p. 714).

**What we infer:**
- The solid=sync / dashed=async convention doubles as an immediate architectural smell detector: chains of solid arrows across 5+ services instantly expose synchronous distributed coupling during reviews.

*The pre-review 6-point diagram audit checklist below is an original created example operationalizing Section 23.1.3.*

### Worked Example (Created): 6-Point Diagram Pre-Flight Check Before an Architecture Review
- **Scenario:** Before publishing a new checkout microservices diagram to a 40-person engineering org, an architect audits it against Chapter 23's guidelines.
- **Implementation:** Verify all six visual rules plus grayscale printability in 2 minutes.

```text
[x] Titles: Every container, service, and DB named; parent context shown first
[x] Lines:  REST/gRPC = solid arrows; Kafka/SQS = dashed arrows; thick strokes
[x] Shapes: 3D/stacked = deployables; rectangles = containers; cylinders = DBs
[x] Labels: Protocol + payload direction labeled on every ambiguous hop
[x] Color:  Converted to grayscale test -> badges/icons (S1-S8) still clear for colorblind readers
[x] Key:    Legend box in footer explains solid/dashed lines, borders, and badges
```

- **Outcome:** Zero audience confusion during review; colorblind colleagues and printed PDF readers interpret every boundary identically.

### How to Apply
1. Audit every diagram for explicit Titles and Labels on all non-obvious components and links.
2. Enforce thick directional Lines using solid for synchronous calls and dashed for asynchronous messaging.
3. Maintain consistent Shapes (e.g., 3D boxes = deployables, rectangles = containers, cylinders = DBs) across your org stencil pack.
4. Pair every color distinction with a shape, pattern, or badge/icon so grayscale and colorblind viewers read it accurately, and add a Key whenever any symbol could be misread.
- **Where to use:** Every published architecture diagram, ADR visual, RFC, and presentation deck.
- **When NOT to use:** Never blindly enforce a formal notation rule when it obscures rather than clarifies the architectural message—take pragmatic exceptions and document them in the Key.
- **Verification:** If you view your diagram in grayscale with a stranger for 10 seconds, can they distinguish sync vs. async flows and every artifact type using only labels, shapes, and the Key?

### Trade-Offs & Common Mistakes
- **Strict standard adherence vs. pragmatic custom visual notation (p. 714)** Strict standards reduce onboarding friction across teams, while pragmatic exceptions with explicit Keys prevent CASE-style noise when modeling unconventional topologies.
- [Anti-pattern] Color-only semantic encoding—breaks accessibility for colorblind viewers and grayscale printouts.
- [Anti-pattern] Missing Key/Legend on custom shapes—produces misinterpretations worse than having no diagram.
- [Anti-pattern] Heavy CASE-tool over-modeling that buries simple architectural intent under useless boilerplate.

### Links
- [references] **choosing-the-appropriate-architecture-style/sec-19-3-distributed-case-study-going-going-gone**: Figure 23-3 directly reproduces Chapter 19's Going, Going, Gone microservices diagram (Figure 19-6) to illustrate accessible shading and service grouping.

- **Search terms:** diagram guidelines titles lines solid synchronous dashed asynchronous shapes 3D boxes deployables rectangles containers cylinders databases labels color colorblind iconography crosswalk lights keys legend misinterpreted diagram CASE tools computer-aided software engineering orientações diagrama linhas sólidas tracejadas daltonismo legenda

---

## All 3 Inspected Figures (Original Redraws)

### Figure 23-1 (p. 704, PDF 704) — Using Representational Consistency to Indicate Context in a Larger Diagram
- **What it shows:** Stacked Local plugin container (Recipes, Inventory, Promotion, Location) connected to a clustered Database, with dotted zoom callout lines expanding Recipes into four internal green code blocks.
- **How to read:** Read left-to-right: anchor your mental model in the full Local container first, then follow the dotted lines into Recipes' internals.
- **Key insight:** Always show how a detailed view connects to its parent architecture before switching zoom levels.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-23-1.svg

```text
[Local: Recipes | Inventory | Promotion | Location] <--> (DB)   ===zoom===>   [Recipes: code, code, code, code]
```

### Figure 23-2 (p. 711, PDF 711) — Silicon Sandwiches Component Diagram in C4
- **What it shows:** A C4 Component view inside the Silicon Sandwiches system boundary: Web application (Angular) and Mobile app (iOS) containers feeding Purchase, Promotion, Deliver, MakeOrder, Recipes, Location, ManageInventory, and Overrides components.
- **How to read:** Note C4's standard metadata tags ([container: ...], [component]) and short responsibility notes inside every box plus dashed dependency arrows.
- **Key insight:** C4 gives teams a clean, modern, self-describing vocabulary (Context, Container, Component, Class) without UML's committee complexity.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-23-2.svg

```text
[Web App] & [Mobile App] -> [Purchase] -> {Promotion, MakeOrder, Overrides}; [MakeOrder] -> {Deliver->Location, Recipes, ManageInventory} -> [Overrides]
```

### Figure 23-3 (p. 714, PDF 714) — Reproduced GGG Microservices Example Showing Distinct Service Grouping & Accessibility
- **What it shows:** Going, Going, Gone's 8 microservices (Auction Session, Auctioneer Capture, Bid Capture, Bid Streamer, Video Streamer, Video Capture, Bid Tracker, Payment) paired with API layer proxies, protocols (REST, AMQP, BLS, RTP), queues, and colorblind-safe shading + S1–S8 badges + explicit key.
- **How to read:** Match each API proxy's shade/badge to its corresponding service, and use the bottom key to separate solid synchronous flows from dashed asynchronous queues.
- **Key insight:** Always pair color or shading with distinct iconography/badges and a Key so every viewer—including colorblind readers—interprets boundaries unambiguously.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-23-3.svg

```text
[Auctioneer/Bidders/Camera] -> [API layer: REST|AMQP|AMQP|BLS|BLS|RTP] -> [S1..S6] --(async queues)--> [S7 Bid Tracker] -> [S8 Payment]
```
