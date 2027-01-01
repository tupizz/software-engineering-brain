# FSA2 Chapter 21: Architecture Decisions

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 641–666 (PDF 641–666)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch21-architecture-decisions
- **Verification:** 9.5/10 (2027-01-01) · Ledger 26/26 extracted

> **Plain-language summary:** Part III opens by framing architecture decisions as the architect's core responsibility: guiding development teams to the right technical choices through evidence, business + technical justification, concise documentation, and targeted communication. Overcoming the progressive antipattern chain (Covering Your Assets -> Groundhog Day -> Email-Driven Architecture) requires filtering scope via Michael Nygard's five architecturally significant areas, authoring 1–2 page 7-section ADRs (adding Compliance fitness functions and Notes metadata to Nygard's five core sections), centralizing ADR storage by scope outside individual app repos, applying ADRs to documentation, standards, and existing systems, and confining Generative AI/LLMs to brainstorming missed trade-offs rather than making probabilistic architectural decisions.

## §21.1–21.2 · Architecture Decision Antipatterns & Architecturally Significant Decisions (pp. 641–647)

> **Plain idea:** Architecture decision habits fail in a predictable progressive chain: fear makes you stall (Covering Your Assets); once you finally decide, omitting the business 'why' makes teams re-argue endlessly (Groundhog Day); once you justify it, embedding the decision inside emails makes people lose or ignore it (Email-Driven Architecture). Filtering your scope with Michael Nygard's five 'architecturally significant' areas ensures you govern structural and characteristic-driving technology choices without micromanaging trivial code.

**Architecture Decisions & The Progressive Antipattern Chain** (pp. 641–642): Making architecture decisions—covering both system structure and technology choices whenever technology impacts architecture characteristics—guides development teams to the right technical choices via four duties: gathering sufficient relevant information, justifying the choice, documenting it, and communicating it to the right stakeholders. Citing programmer **Andrew Koenig**'s definition of an antipattern (*'something that seems like a good idea when you start, but leads you into trouble'*) alongside an alternate definition (*'a repeating process that produces negative results'*), Richards and Ford show a progressive chain: overcoming **Covering Your Assets** leads to **Groundhog Day**, and overcoming **Groundhog Day** leads to **Email-Driven Architecture**—effective architects must overcome all three.

**1. Covering Your Assets Antipattern** (**Figure 21-1**, pp. 642–643): Occurs when an architect avoids or defers a decision out of fear of making the wrong choice. Two remedies overcome it: (a) wait until the **Last Responsible Moment**—when sufficient evidence exists to justify and validate the decision without delaying dev teams or slipping into **Analysis Paralysis**—identified graphically where the rising solid **Cost** curve crosses and exceeds the falling dotted **Risk** curve; and (b) **collaborate closely with development teams** to verify implementability and pivot rapidly. Book example (p. 643): an architect specifies a read-only replicated in-memory cache owned by the `Catalog` service for product reference data (description, weight, dimensions) to cut interservice coupling; dev teams discover scalability requirements exceed available in-process memory, and close collaboration enables immediate adjustment.

**2. Groundhog Day Antipattern** (pp. 643–644): Named after the 1993 Bill Murray film (reliving February 2 endlessly), it happens when stakeholders repeatedly re-debate a decision because the architect failed to justify it—especially omitting **business justification** alongside technical justification. Book example: splitting a monolith into services (technical rationale: functional decoupling, smaller VM footprint, independent maintenance/deployment; missing business rationale: faster time to market or lower cost of developing/releasing new features). Business value also serves as a litmus test for whether a decision should be made at all. The **four most common business justifications** are: **(1) cost, (2) time to market, (3) user satisfaction, and (4) strategic positioning**—always match whichever ones stakeholders actually care about.

**3. Email-Driven Architecture Antipattern** (pp. 644–646): People lose, forget, or never know about a decision because email is a great communication tool but a terrible document repository. Never include the decision text inside an email body—it creates multiple competing systems of record, strips rationale (re-triggering Groundhog Day), and breaks change tracking when decisions are revised/superseded. Instead, mention ONLY the nature/context plus a link to one single system of record (wiki/shared filesystem) and apply a recipient litmus test: notify directly ONLY directly affected stakeholders/developers (book example, p. 645: *"Hi Sandra, I made an important decision regarding interservice communication that directly affects you. Please review the decision at the following link: ..."*).

**Architecturally Significant (Michael Nygard)** (pp. 646–647): Refutes the myth that technology-specific choices are merely 'technical' rather than 'architectural'—if a product/framework directly supports a vital characteristic like performance or scalability, it IS an architecture decision. Adopts **Michael Nygard**'s (*Release It!*, 2nd ed., Pragmatic Bookshelf, 2018) five **architecturally significant** areas: **(1) Structure** (affecting architecture patterns/styles, e.g., sharing code across microservices impacting bounded contexts), **(2) Nonfunctional characteristics** (impacting key architecture characteristics such as performance), **(3) Dependencies** (coupling points among components/services affecting scalability, modularity, agility, testability, reliability), **(4) Interfaces** (access/orchestration via gateway, integration hub, service bus, adapter, API proxy, contracts, versioning, deprecation), and **(5) Construction techniques** (platforms, frameworks, tools, and even processes impacting the architecture).

### Principle: Time at the Last Responsible Moment, Justify with Business Value, Notify with a Single-Source Link
- **Rule:** Scope formal decisions to Michael Nygard's five architecturally significant dimensions, commit when cost of delay overtakes risk with dev-team validation, pair technical rationale with stakeholder-matched business value, and point targeted notifications to one canonical record.
- **Rationale:** Each safeguard breaks one link in the Covering Your Assets -> Groundhog Day -> Email-Driven Architecture failure chain.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Cites Andrew Koenig's antipattern definition and maps the progressive chain: Covering Your Assets -> Groundhog Day -> Email-Driven Architecture (pp. 641–646).
- Presents Figure 21-1 (Last Responsible Moment: solid Cost vs. dotted Risk), Analysis Paralysis, Catalog replicated-cache dev-collaboration example (p. 643), 1993 Bill Murray Groundhog Day film + four business justifications (cost, time to market, user satisfaction, strategic positioning, p. 644), and Sandra email example (p. 645).
- Defines Michael Nygard's (Release It! 2e, 2018) five architecturally significant areas: Structure, Nonfunctional characteristics, Dependencies, Interfaces, Construction techniques (pp. 646–647).

**What we infer:**
- Screening decisions against Nygard's five lenses before drafting an ADR prevents both under-governance (ignoring performance-critical technology picks) and over-governance (policing local coding style).

*The fintech gRPC/Protobuf triage checklist below is an original created example applying Nygard's five criteria alongside the book's Catalog, monolith-split, and Sandra vignettes.*

### Worked Example (Created): Applying Nygard's 5 Criteria & Breaking All 3 Antipatterns on a Checkout-to-Ledger Protocol Decision
- **Scenario:** A fintech team debates replacing JSON/REST with gRPC + Protobuf between Checkout and Ledger services while hitting sprint deadlines.
- **Implementation:** Screen via Nygard's 5 lenses, run a 2-day dev load spike at the Last Responsible Moment, pair latency metrics with user-satisfaction/checkout-conversion value, and notify only Checkout + Ledger owners with a single ADR link.

```text
1. Nygard Filter: YES (Nonfunctional: p99 < 40ms; Dependencies: schema coupling; Interfaces: Protobuf versioning)
2. Anti-Covering-Your-Assets: 2-day load spike with Checkout/Ledger devs confirms memory & serialization gains
3. Anti-Groundhog-Day: Technical (p99 drops 110ms -> 22ms) + Business (User Satisfaction: -1.8% checkout drop-off)
4. Anti-Email-Driven: Slack/Email to Checkout & Ledger leads ONLY -> "Interservice protocol decision affecting Checkout/Ledger: <ADR-URL>"
```

- **Outcome:** The decision ships on time, stays aligned with business KPIs, avoids re-debates next quarter, and leaves one authoritative source of truth.

### How to Apply
1. Filter candidate decisions using Michael Nygard's 5 architecturally significant areas (Structure, Nonfunctional characteristics, Dependencies, Interfaces, Construction techniques).
2. Identify the Last Responsible Moment (when rising cost of delay crosses falling risk) and run collaborative spikes with dev teams before finalizing.
3. Document BOTH technical rationale and business rationale matched to stakeholder priorities (cost, time to market, user satisfaction, or strategic positioning).
4. Store the decision in one single system of record and email/message ONLY directly affected stakeholders with context + link—never paste the decision body into email.
- **Where to use:** Whenever structural, nonfunctional, coupling, interface, or cross-cutting technology/construction choices arise.
- **When NOT to use:** Do not apply formal architecture-decision governance to local code details outside all five of Nygard's areas.
- **Verification:** Does the decision name its Nygard area(s), include a stakeholder-matched business justification, and circulate only as a link to one canonical location?

### Trade-Offs & Common Mistakes
- **Waiting for the Last Responsible Moment (Figure 21-1, p. 642)** Reduces wrong-choice risk by gathering evidence and dev feedback, at the cost of rising delay cost—overshooting turns caution into Analysis Paralysis and blocked teams.
- [Anti-pattern] Covering Your Assets: deferring decisions indefinitely out of fear until teams stall in Analysis Paralysis.
- [Anti-pattern] Groundhog Day: giving only technical rationale (or none at all), causing endless re-debates.
- [Anti-pattern] Email-Driven Architecture: pasting decision text into company-wide emails, creating stale competing records.

### Links
- [extends] **architectural-thinking/sec-2-3-analyzing-trade-offs**: Chapter 21 extends Chapter 2's Andrew Koenig antipattern lens and trade-off thinking directly into the human decision-making and communication lifecycle.

- **Search terms:** Covering Your Assets Last Responsible Moment Analysis Paralysis Catalog replicated cache Groundhog Day 1993 Bill Murray business justification cost time to market user satisfaction strategic positioning Email-Driven Architecture Sandra email Architecturally Significant Michael Nygard Release It 2018 Structure Nonfunctional Dependencies Interfaces Construction techniques antipadrões decisão arquitetura último momento responsável dia da marmota

---

## §21.3.1–21.3.2 · Architecture Decision Records (ADRs): 7-Section Structure, Governance & GGG ADR 76 (pp. 647–659)

> **Plain idea:** An Architecture Decision Record (ADR) is a concise 1–2 page document capturing one decision across seven sections: Nygard's five core sections (Title, Status, Context, Decision, Consequences) plus Richards and Ford's two governance extensions (Compliance—ideally an automated ArchUnit/NetArchTest fitness function—and Notes metadata). Explicit RFC deadlines, quantitative approval criteria (Cost = licensing + hardware + hours × FTE rate, Cross-team impact, Security), commanding Decision prose explaining WHY, and immutable bidirectional superseding links turn architectural history into an executable institutional memory.

**Origins & Tooling** (pp. 647–648): **Michael Nygard** first publicized ADRs in a **2011 blog post**, and the **ThoughtWorks Technology Radar (2017)** recommended wide adoption. ADRs are short 1–2 page text files (plain text, wiki template, AsciiDoc, or Markdown) recording one specific decision. **Nat Pryce** (coauthor of *Growing Object-Oriented Software, Guided by Tests*, Addison-Wesley, 2009) created the open-source CLI **ADR Tools** automating numbering, storage locations, and superseding links; German engineer **Micha Kops** published practical examples using ADR Tools.

**Basic 7-Section Structure** (**Figure 21-2**, pp. 648–656): Five core sections (**Title, Status, Context, Decision, Consequences**) + two strongly recommended Richards/Ford additions (**Compliance, Notes**) + optional **Alternatives** section if detailed option analysis would bloat Context (keeping the template concise and consistent):
- **Title (p. 649)**: Sequentially numbered unambiguous phrase (e.g., *"42. Use of asynchronous messaging between Order and Payment services"*).
- **Status (pp. 650–652)**: Three core states—**`Proposed`** (needs senior/ARB approval), **`Accepted`** (approved & ready to implement), **`Superseded`** (replaced by another ADR; **ONLY an Accepted ADR can be Superseded**—a Proposed ADR is simply modified until Accepted). Bidirectional cross-linking prevents re-debates: `ADR 42` (`Status: Superseded by 68`) <-> `ADR 68` (*"Use of REST between Order and Payment services"*, `Status: Accepted, supersedes 42`).
- **Sidebar — ADRs and Requests for Comments (RFC) (p. 651)**: Add a temporary **`Request for Comments`** status with an explicit review deadline (e.g., **`STATUS: Request for Comments, deadline: 09 JAN 2026`**) to engage developers and validate assumptions before moving to `Proposed` or `Accepted`.
- **Approval Criteria & Thresholds (pp. 651–652)**: Status forces explicit agreement between the architect and lead architect/manager on self-approval vs. ARB approval across **three starting criteria**: **(1) Cost** (software/licensing + extra hardware + implementation effort = `estimated hours × standard company FTE rate` from PO/PM; e.g., *"costs exceeding $5,000 must be approved by the ARB"*), **(2) Cross-team impact** (impacts other teams/systems), and **(3) Security** (any security implications).

**Context, Decision, Consequences, Compliance & Notes** (pp. 652–656):
- **Context (p. 652)**: Forces at play (*"What situation is forcing me to make this decision?"*) + concise list of alternatives (e.g., Order passing payment info to Payment via REST or async messaging); doubles as architecture documentation.
- **Decision (pp. 652–653)**: Affirmative, **commanding voice** per Nygard (*"We will use asynchronous messaging between services"* rather than passive *"I think ... would be the best choice"*), spotlighting **WHY** over **HOW**. Cautionary vignette: an architect chooses **gRPC** between two services to cut latency (accepting tighter coupling); years later, lacking an ADR, a new architect switches to **REST** for consistency, causing upstream **timeouts**.
- **Consequences (pp. 653–654)**: Positive and negative impacts + full trade-off analysis. Vignette: fire-and-forget async messaging for posting website reviews cuts response time from **3,100 ms to 25 ms** at the cost of complex async error handling (e.g., profanity moderation without sync user feedback)—documenting joint business+architecture acceptance prevents dev disputes.
- **Compliance (pp. 654–655, Figure 21-3)**: Manual verification vs. automated fitness functions (**ArchUnit** in Java, **NetArchTest** in C#). Book example: n-tier layered rule requiring all shared Business-layer objects to live in the open `Services` layer via `@SharedService` Java annotation + ArchUnit `@Test public void shared_services_should_reside_in_services_layer()` checking `.resideInAPackage("..services..")` (generating backlog stories to create & apply `@SharedService`).
- **Notes (pp. 655–656)**: Seven audit metadata fields beyond Git history: *Original author, Approval date, Approved by, Superseded date, Last modified date, Modified by, Last modification*.

**Complete Book Example — Going, Going, Gone ADR 76** (**Figure 21-4**, pp. 656–659): Among dozens of GGG decisions (splitting bidder/auctioneer UIs, hybrid microservices+EDA, RTP video capture, single API gateway, separate queues), **ADR 76 (`Separate Queues for Bid Streamer and Bidder Tracker Services`, Status: `Accepted`)** justifies why `Bid Capture` forwards bids over two **separate point-to-point FIFO queues** instead of one pub/sub topic or REST via Online Auction API: (1) unidirectional flow; (2) strict FIFO ordering for `Bid Streamer`; (3) duplicate bid amounts (*"Do I hear one hundred?"*) require `Bid Streamer` to take only the first bid per amount while `Bidder Tracker` records all bids—pub/sub would force shared dedupe state across `Bid Streamer` instances; (4) `Bid Streamer` uses an in-memory cache while `Bidder Tracker` persists to a slower DB, so a dedicated queue gives `Bidder Tracker` isolated backpressure. **Consequences**: queue clustering/HA, multi-queue publish in `Bid Capture`, and bypassing API-layer security checks (**`UPDATE: 14 JAN 2025`** ARB meeting accepted the security trade-off). **Compliance**: enforced through **periodic manual code reviews** (p. 659). **Notes**: Author `Subashini Nadella`, Approved `ARB Members Meeting, 14 JAN 2025`, Last updated `14 JAN 2025`. *(Editorial transparency note: in the printed edition, Figure 21-4's caption and ADR 76's Compliance line still mention `pub/sub`, whereas the diagram, prose, and ADR 76 Decision explicitly specify separate point-to-point FIFO queues.)*

### Principle: One Decision per 7-Section ADR with Immutable Superseding and Automated Compliance
- **Rule:** Write concise 1–2 page ADRs in commanding voice emphasizing WHY, enforce explicit Cost/Cross-Team/Security approval thresholds, cross-link Superseded records bidirectionally, and back Compliance with automated ArchUnit/NetArchTest checks whenever feasible.
- **Rationale:** Documenting WHY and accepted trade-offs prevents future engineers from breaking load-bearing constraints (like gRPC latency budgets), while automated Compliance turns decisions into self-enforcing CI guardrails.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Credits Michael Nygard (2011 blog post), ThoughtWorks Technology Radar (2017), Nat Pryce (ADR Tools, Growing Object-Oriented Software, Guided by Tests 2009), and Micha Kops (pp. 647–648).
- Specifies all 7 sections (Figure 21-2, pp. 648–656), ADR 42 <-> ADR 68 superseding example, RFC sidebar ('deadline: 09 JAN 2026', p. 651), 3 approval criteria (Cost = hours × FTE rate e.g. >$5,000, Cross-team impact, Security), gRPC-vs-REST timeout story, 3,100 ms -> 25 ms async review trade-off, and Figure 21-3 ArchUnit @SharedService Java test.
- Provides full GGG ADR 76 (pp. 656–659, Figure 21-4, Author Subashini Nadella, ARB 14 JAN 2025).

**What we infer:**
- Even the printed book's tiny caption mismatch in Figure 21-4 ('pub/sub' caption vs. 'separate queues' Decision) proves why treating the ADR as the single authoritative contract and keeping diagrams synchronized during revisions is critical.

*The worked example reproduces the book's exact ArchUnit Java fitness test (p. 655) and full GGG ADR 76 structure (pp. 658–659) with zero invented figures.*

### Worked Example (Created): ArchUnit Compliance Test (Fig. 21-3) & Complete GGG ADR 76 (pp. 655–659)
- **Scenario:** Two book artifacts: (1) governing shared Business-layer objects in an n-tier layered architecture via automated CI fitness functions; and (2) deciding messaging topology between GGG's Bid Capture, Bid Streamer, and Bidder Tracker services.
- **Implementation:** Express Compliance as executable ArchUnit code (requiring @SharedService stories) and capture full multi-factor rationale + ARB security sign-off inside ADR 76.

```text
// 1. Automated ADR Compliance Fitness Function (Java / ArchUnit, p. 655)
@Test
public void shared_services_should_reside_in_services_layer() {
    classes().that().areAnnotatedWith(SharedService.class)
        .should().resideInAPackage("..services..")
        .check(myClasses);
}

// 2. GGG ADR 76 Summary (pp. 658-659)
TITLE:  ADR 76. Separate Queues for Bid Streamer and Bidder Tracker Services
STATUS: Accepted
DECISION: Separate point-to-point FIFO queues (unidirectional; strict FIFO order;
          avoids shared dedupe state across Bid Streamer instances for duplicate
          "Do I hear one hundred?" bids; dedicated DB backpressure for Bidder Tracker)
CONSEQUENCES: HA queue clustering; multi-queue publish; bypasses API security checks
              (UPDATE 14 JAN 2025: ARB approved security trade-off)
NOTES:  Author: Subashini Nadella | Approved: ARB Members Meeting, 14 JAN 2025
```

- **Outcome:** Both architectural rules stay enforceable and auditable long after original authors move on, eliminating silent drift and Groundhog Day re-debates.

### How to Apply
1. Standardize on the 7-section ADR template (Title, Status, Context, Decision, Consequences, Compliance, Notes) in Markdown/AsciiDoc (optionally via Nat Pryce's ADR Tools CLI), 1–2 pages max.
2. Publish agreed self-approval vs. ARB thresholds across Cost (software + hardware + hours × FTE rate, e.g., >$5,000), Cross-team impact, and Security.
3. Circulate early drafts with 'Request for Comments, deadline: <date>' status before finalizing to Proposed/Accepted.
4. Write Decision in commanding voice ('We will...') stressing WHY, record accepted negatives in Consequences, wire Compliance into ArchUnit/NetArchTest CI rules, and link Superseded ADRs bidirectionally.
- **Where to use:** Every architecturally significant decision across greenfield and brownfield initiatives.
- **When NOT to use:** Do not supersede a Proposed ADR (edit it directly until Accepted) and do not merge multiple unrelated decisions into one sprawling ADR.
- **Verification:** Does every Accepted ADR use commanding voice, explain WHY, document negative trade-offs, specify manual or automated Compliance, and fill out Notes metadata?

### Trade-Offs & Common Mistakes
- **Adding RFC window & automated Compliance fitness functions (pp. 651, 654–655)** Adds upfront review turnaround time and extra engineering stories (e.g., creating @SharedService annotations), in exchange for far higher developer buy-in and continuous automated drift prevention.
- [Anti-pattern] Passive/hedged Decision wording ('I think maybe we should...') leaving ambiguity over whether a decision was made.
- [Anti-pattern] Marking a Proposed ADR as Superseded instead of editing it until Accepted.
- [Anti-pattern] Omitting Compliance or Notes, leaving architectural rules unenforced and unattributed.

### Links
- [applies] **measuring-and-governing-architecture-characteristics/sec-6-2-governance-and-fitness-functions**: The ADR Compliance section directly operationalizes Chapter 6's ArchUnit and NetArchTest architectural fitness functions.
- [extends] **choosing-the-appropriate-architecture-style/sec-19-3-distributed-case-study-going-going-gone**: ADR 76 formalizes the interservice FIFO queue decision inside Chapter 19's Going, Going, Gone microservices+EDA case study.

- **Search terms:** ADR Architecture Decision Record Michael Nygard 2011 ThoughtWorks Technology Radar 2017 Nat Pryce ADR Tools Micha Kops Title Status Proposed Accepted Superseded RFC Request for Comments deadline 09 JAN 2026 FTE rate approval threshold $5000 Context Decision commanding voice gRPC REST timeout Consequences 3100ms 25ms Compliance ArchUnit NetArchTest SharedService Notes ADR 76 Subashini Nadella ARB 14 JAN 2025 Bid Streamer Bidder Tracker

---

## §21.3.3–21.3.7 · Storing ADRs, Documentation, Standards, Existing Systems & Generative AI / LLMs (pp. 659–666)

> **Plain idea:** In larger organizations, keep ADRs outside individual application code repositories so everyone can access them and integration/enterprise decisions have a proper home (`architecture decisions/` -> `application/{common, app1, app2}`, `integration/`, `enterprise/`). Beyond new builds, ADRs serve as living architecture documentation (complementing C4 and ArchiMate diagrams), turn resented corporate standards into justified rules, and uncover institutional memory in existing production systems. Finally, Generative AI and LLMs rely on probability and generic 'best practices'—they possess knowledge but lack architectural wisdom, so use them to surface missed trade-offs while humans translate business priorities into architecture characteristics.

**Storing ADRs Outside App Repos in Larger Orgs** (**Figure 21-5**, pp. 659–663): Every ADR gets its own file or wiki page. Richards and Ford warn AGAINST storing ADRs inside an application's source Git repo in larger organizations for **two reasons**: (1) not everyone who needs to read an ADR has access to that app's Git repo; and (2) an app repo is the wrong home for integration, enterprise, or cross-application ADRs. Recommend instead a **dedicated org-wide ADR Git repo**, a **wiki with a template**, or a **shared file server** rendered by docs/wiki tooling, structured consistently across four scopes (**Figure 21-5**): `application/common/` (rules applying to all apps, e.g., `@Framework` in Java or `[Framework]` in C#), `application/<app>/` (`app1`, `app2` specific ADRs), `integration/` (cross-app/service/system communication ADRs), and `enterprise/` (global rules affecting all systems, e.g., *"All access to a system database shall be only from the owning system"*).

**ADRs as Documentation, for Standards & for Existing Systems** (pp. 663–664):
- **ADRs as Documentation (p. 663)**: While diagramming standards are emerging (**Simon Brown's C4 Model** and **The Open Group's ArchiMate**), there is no agreed universal standard for architecture documentation. ADRs bridge this gap: `Context` documents the architecture area & options, `Decision` captures WHY (the best form of architecture documentation), and `Consequences` records trade-offs (e.g., performance over scalability).
- **Using ADRs for Standards (pp. 663–664)**: Developers dislike control-driven standards. Writing standards as ADRs forces the architect to articulate forcing `Context`, WHAT + WHY (`Decision`), and impacts (`Consequences`). If you cannot justify a standard in an ADR, don't impose it; explaining why boosts adoption and reduces resistance.
- **Using ADRs with Existing Systems (p. 664)**: Retroactive ADRs for key choices in already-running systems (e.g., why services share a single DB) pay huge dividends—even when original authors have left, investigating alternatives and trade-offs builds institutional 'brain trust', validates or invalidates legacy choices, and reveals hidden inefficiencies and flawed designs.

**Leveraging Generative AI and LLMs in Architecture Decisions** (pp. 665–666, 2nd-edition section): Can LLMs decide messaging vs. streaming vs. event sourcing, monolithic vs. domain databases, or single `Payment Processing` service vs. one service per payment type? Per the **First Law of Software Architecture**, the answer is always **'it depends!'**—there are no context-free 'best practices' for structural choices. Most LLMs generate outputs driven by **probability** (most likely 'best practice' for a prompt), whereas architecture requires **translating business concerns** (time to market, sustained growth) into **architecture characteristics** (maintainability, testability, deployability) and weighing context-specific trade-offs—a skill built over years. Book example (p. 666): single `Payment Processing` service vs. per-payment-type services reduces to **maintainability vs. performance** (single service = better performance; multiple services = better maintainability -> when **time to market** dominates, maintainability beats performance -> separate services). **Best GenAI use case**: ask an LLM to **outline possible trade-offs** of a candidate decision so you spot any missed trade-offs. Closing thesis: ***"Although generative AI tools have a lot of knowledge, they lack the wisdom required to make the most appropriate architecture decision."***

### Principle: Centralize ADRs by Scope, Reuse Them Across Lifecycle, and Confine LLMs to Trade-Off Discovery
- **Rule:** Store ADRs in an accessible scope-partitioned central repo/wiki (`application/common`, `application/<app>`, `integration`, `enterprise`), pair them with C4/ArchiMate diagrams, justified standards, and legacy audits, and use LLMs to enumerate missed trade-offs—never to pick your architecture probabilistically.
- **Rationale:** Cross-team visibility makes integration and enterprise governance real, while separating LLM breadth-of-knowledge from human contextual wisdom prevents cargo-cult 'best practice' architectures.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Warns against storing ADRs in app Git repos in large orgs (access + non-app scopes) and defines the 4-scope taxonomy in Figure 21-5 (pp. 659–663), citing @Framework/[Framework] (`common`) and DB-access-only-by-owning-system (`enterprise`).
- Cites Simon Brown's C4 Model and The Open Group's ArchiMate (p. 663), ADRs for justified standards (pp. 663–664), and retroactive ADRs for existing production systems (p. 664).
- Evaluates Generative AI & LLMs (pp. 665–666): probability vs. trade-offs, single vs. per-type Payment Processing (maintainability vs. performance under time-to-market priority), best use = listing missed trade-offs, 'knowledge vs. wisdom' conclusion.

**What we infer:**
- Prompting an LLM as an adversarial trade-off reviewer during the RFC phase directly strengthens the Consequences section without surrendering human ownership of business-to-characteristic translation.

*The LLM red-team prompt pattern below is an original created example implementing Section 21.3.7's Payment Processing scenario.*

### Worked Example (Created): Using an LLM Correctly on the Payment Processing Split Trade-Off (p. 666)
- **Scenario:** A payments architect must decide between one unified Payment Processing service vs. separate services per payment type (Card, Pix, Boleto, Wallet) under aggressive time-to-market goals.
- **Implementation:** Human translates business driver (time to market -> maintainability > performance), selects per-type services, and prompts an LLM solely to audit blind spots for the ADR Consequences section.

```text
BAD Prompt:  "What is the best practice: single Payment service or one per payment type?"
             -> Produces probabilistic consensus divorced from your business context.

GOOD Prompt: "We translated our #1 business goal (time to market) into Maintainability > Performance
             and tentatively chose separate services per payment type. List 8 non-obvious negative
             trade-offs, failure modes, and operational costs we may have missed for our ADR Consequences."
             -> Surfaces reconciliation joins, PCI scope duplication, shared fraud-rule drift.
```

- **Outcome:** Human wisdom owns the business-aligned trade-off decision while LLM knowledge widens risk coverage in minutes.

### How to Apply
1. Provision one org-accessible ADR store (dedicated Git repo or wiki) partitioned consistently into `application/common`, `application/<app>`, `integration`, and `enterprise`.
2. Link every C4 or ArchiMate diagram box/boundary to the ADR(s) documenting WHY that structural choice exists.
3. Convert corporate engineering standards into ADRs; drop any standard you cannot justify in Context/Decision/Consequences.
4. Author retroactive ADRs for top legacy structural choices (especially shared databases) to expose inefficiencies and build team brain trust.
5. Use LLMs strictly to enumerate missed trade-offs during ADR drafting—keep business-to-characteristic translation and final selection human-owned.
- **Where to use:** Scaling ADRs across multi-team enterprises, pairing docs with C4/ArchiMate diagrams, reforming standards, auditing legacy systems, and integrating LLMs into architecture reviews.
- **When NOT to use:** Never trap integration or enterprise ADRs inside a single private app repo, and never delegate structural trade-off choices to probabilistic LLM 'best practices'.
- **Verification:** Can any stakeholder find application, integration, and enterprise ADRs in one place, does every standard have a justified ADR, and do LLM-assisted ADRs trace choices to explicit business drivers?

### Trade-Offs & Common Mistakes
- **Dedicated central ADR repo/wiki vs. app source Git repo (pp. 659–662)** Central storage slightly decouples ADR commits from code PRs, but unlocks org-wide accessibility and gives `application/common`, `integration`, and `enterprise` ADRs a coherent single home.
- **Using LLMs in architecture decision making (pp. 665–666)** Provides broad knowledge to uncover overlooked trade-offs quickly, at the risk of misleading teams with probabilistic 'best practices' if treated as a decision authority rather than a checklist partner.
- [Anti-pattern] Burying enterprise or integration ADRs inside a restricted single-application Git repository.
- [Anti-pattern] Imposing corporate standards purely by mandate without an ADR justifying Context, Decision, and Consequences.
- [Anti-pattern] Asking an LLM for 'the best practice architecture' and pasting its probabilistic answer into an Accepted ADR.

### Links
- [applies] **introduction/sec-1-4-laws-of-software-architecture**: Both the ADR Decision rationale and Section 21.3.7's critique of probabilistic LLM 'best practices' directly apply Chapter 1's First Law (everything is a trade-off) and Second Law (why beats how).

- **Search terms:** storing ADRs Figure 21-5 architecture decisions application common app1 app2 integration enterprise Framework attribute database owning system ADRs as documentation Simon Brown C4 Model Open Group ArchiMate ADRs for standards existing systems legacy brain trust Generative AI LLMs architecture decisions probability best practices Payment Processing maintainability vs performance time to market knowledge vs wisdom

---

## All 5 Inspected Figures (Original Redraws)

### Figure 21-1 (p. 642, PDF 642) — The Last Responsible Moment
- **What it shows:** A two-curve chart plotting magnitude (Low to High) against Time: a falling dotted Risk curve intersects a rising solid Cost curve at the annotated crossover point 'Time to make a decision'.
- **How to read:** Read left-to-right across Time: deciding too early incurs high uncertainty risk; waiting too long spikes delay cost and triggers Analysis Paralysis. Commit right where rising Cost crosses falling Risk.
- **Key insight:** Overcoming Covering Your Assets is neither reckless speed nor endless deferral—it is committing at the Cost/Risk intersection while collaborating closely with development teams.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-21-1.svg

```text
High | Risk (dotted) \        / Cost (solid)
     |                \  (*) /
Low  |________________/___\_____ Time ->  [(*) = Time to make a decision]
```

### Figure 21-2 (p. 649, PDF 649) — Basic Structure of an ADR
- **What it shows:** The 7-section ADR template combining Michael Nygard's five core sections (TITLE, STATUS, CONTEXT, DECISION, CONSEQUENCES) with Richards and Ford's two recommended extensions (COMPLIANCE, NOTES).
- **How to read:** Scan top-to-bottom from identity/lifecycle (Title, Status), through forces and commanding rationale (Context, Decision), to impact trade-offs (Consequences), enforcement (Compliance), and metadata (Notes).
- **Key insight:** A crisp 1–2 page 7-section structure keeps rationale, trade-offs, and automated compliance bound together in one readable contract.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-21-2.svg

```text
[TITLE] -> [STATUS] -> [CONTEXT] -> [DECISION] -> [CONSEQUENCES] -> [COMPLIANCE] -> [NOTES]
```

### Figure 21-3 (p. 655, PDF 655) — Example Architecture Decision Governed by ArchUnit
- **What it shows:** A 5-layer stack (Presentation [Closed], Business [Closed], Services [Open], Persistence [Closed], Database [Closed]) where two Business components call a shared @SharedService component inside the open Services layer, paired with its Java ArchUnit test.
- **How to read:** Trace the two Business-layer components pointing down to the circled Services-layer shared component, then inspect the ArchUnit rule enforcing '..services..' placement in CI.
- **Key insight:** Defining automated Compliance inside an ADR surfaces concrete engineering work (creating @SharedService) that turns architectural intent into continuous verification.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-21-3.svg

```text
[Presentation:Closed] -> [Business:Closed (Comp A, Comp B)] -> [Services:Open (@SharedService)] -> [Persistence:Closed] -> [DB:Closed]
```

### Figure 21-4 (p. 657, PDF 657) — GGG ADR 76: Separate Point-to-Point FIFO Queues Between Bid Services
- **What it shows:** Bids flow into Bid Capture, which publishes to two separate FIFO queues feeding Bid Streamer (-> Winner) and Bidder Tracker (-> Bids DB). Note: the printed caption says 'pub/sub', while the diagram, text, and ADR 76 Decision explicitly mandate separate point-to-point FIFO queues.
- **How to read:** Follow Bids left-to-right through Bid Capture into the two independent queues—matching Bid Streamer's in-memory first-bid-per-amount semantics and Bidder Tracker's DB backpressure needs.
- **Key insight:** Separate queues avoid shared deduplication state across Bid Streamer instances and isolate DB backpressure for Bidder Tracker, while ADR 76 records the ARB's explicit 14 JAN 2025 security trade-off approval.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-21-4.svg

```text
[Bids] -> [Bid Capture] --+--> [FIFO Queue 1] -> [Bid Streamer] -> [Winner]
                          +--> [FIFO Queue 2] -> [Bidder Tracker] -> (Bids DB)
```

### Figure 21-5 (p. 661, PDF 661) — Example Directory Structure for Storing ADRs
- **What it shows:** A dedicated ADR repository/wiki folder hierarchy rooted at `architecture decisions/` with branches `application/` (`common/`, `app1/`, `app2/`), `integration/`, and `enterprise/`.
- **How to read:** Map each ADR to its scope folder—cross-app framework rules under `application/common`, app-specific choices under `application/app1|app2`, cross-system comms under `integration`, and global rules under `enterprise`.
- **Key insight:** Storing ADRs outside individual app repos guarantees cross-team visibility and gives integration and enterprise decisions a permanent authoritative home.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-21-5.svg

```text
architecture decisions/ -> { application/{common, app1, app2}, integration, enterprise }
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] Thoughtworks Technology Radar Vol. 32 (April 2025): Architecture Advice Process (Trial) Replaces Bottleneck ARBs (2025-04-09)
- **Primary source:** https://www.thoughtworks.com/en-us/radar/techniques/architecture-advice-process (Thoughtworks Technology Advisory Board (incl. Neal Ford & Rebecca Parsons) · Thoughtworks Technology Radar Volume 32 — Techniques (Trial))
- **What changed:** In April 2025 (Volume 32, Trial ring), Thoughtworks highlighted the Architecture Advice Process as a practical replacement for centralized Architecture Review Boards (ARBs). Rather than routing every decision above a threshold through a central approval committee, any engineer or team closest to the problem may make an architectural decision provided they seek structured advice from affected peers and domain experts and record the rationale in lightweight ADRs.
- **Relation to Ch. 5:** Updates Chapter 21.3.1's Status/Approval workflow (which models `Proposed` -> central ARB sign-off above thresholds like $5,000) by showing how high-performing organizations pair FSA2's RFC + lightweight ADR discipline with decentralized advice rather than centralized ARB gating.
- **Engineering takeaway:** Keep FSA2's 7-section ADRs and timed RFC windows, but shift senior architects and ARBs from approval gatekeepers to mandatory advisors so stream-aligned teams retain delivery flow without losing architectural coherence.
