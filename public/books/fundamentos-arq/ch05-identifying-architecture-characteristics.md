# FSA2 Chapter 5: Identifying Architecture Characteristics

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 120–143 (PDF 120–143)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch05-identifying-architecture-characteristics
- **Ledger Coverage:** 11 extracted, 6 merged, 0 skipped (17/17 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Architects discover driving architecture characteristics from three sources: business domain concerns (bridging the 'lost in translation' gap via Table 5-1 and decomposing composite characteristics like agility or end-of-day fund pricing into measurable parts), explicit project requirements, and implicit domain knowledge (like student last-10-minute procrastination or medical data integrity). Practiced through Ted Neward's Architecture Katas (walked through end-to-end with Silicon Sandwiches, contrasting scalability vs. elasticity and architecture vs. design), the final step prevents Vasa-style over-specification by capping driving characteristics to ~7 on the Architecture Characteristics Worksheet and collaboratively choosing an unordered Top 3.

## §5.1 · Translating Domain Concerns (Table 5-1) & Decomposing Composite Characteristics (pp. 120–124)

> **Plain idea:** Business stakeholders speak in mergers, time to market, and user satisfaction while architects speak in interoperability, deployability, and fault tolerance. Translate domain goals systematically using Table 5-1, and always unpack composite business terms (like 'agility' or 'on-time end-of-day pricing') into every underlying measurable '-ility' so you don't bake a cake without flour.

Richards and Ford identify at least **three places** to discover architecture characteristics (p. 120): (1) **domain concerns** voiced by business stakeholders, (2) **explicit project requirements**, and (3) **implicit domain knowledge** internalized by domain-fluent architects (e.g., a medical-device architect automatically knows data integrity and zero message loss are non-negotiable). Because stakeholders talk about *mergers & acquisitions, user satisfaction, time to market, competitive advantage, and time & budget* while architects talk about *interoperability, deployability, fault tolerance, and scalability*, teams suffer a classic **'lost in translation'** breakdown (p. 121). **Table 5-1** (p. 122) translates five recurring domain concerns directly into candidate '-ilities': e.g., *Mergers & acquisitions* → interoperability, scalability, adaptability, extensibility; *Time to market* → agility, testability, deployability; *Time & budget* → simplicity, feasibility.

Section 5.2 warns against a subtle trap: **composite architecture characteristics** (pp. 122–124)—umbrella terms with no single objective metric that are composed of multiple measurable characteristics. For instance, **agility** cannot be measured directly; it decomposes into *deployability, modularity, and testability*. Focusing on just one piece of a composite is like *forgetting flour in cake batter*. Richards and Ford prove this with a regulatory finance example (p. 123): a stakeholder states, *'We must finish end-of-day fund pricing on time.'* A naive architect optimizes only **performance**, yet the system still fails unless it equally supports **availability** (online at end of day), **scalability** (handles growing fund counts), **reliability** (doesn't crash mid-run), **recoverability** (resumes from 85% completion after a failure), and **auditability** (proves prices were computed accurately).

### Principle: Translate Business Language & Unpack Every Composite '-ility'
- **Rule:** Translate every stakeholder domain concern into explicit '-ilities' via Table 5-1, and decompose any composite capability (like agility or regulatory batch SLAs) into its full set of individually measurable sub-characteristics.
- **Rationale:** Optimizing only the most obvious slice of a composite (e.g., raw batch speed while ignoring crash recoverability at 85% or price accuracy) leaves critical business risks unaddressed.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Identifies three sources of architecture characteristics: domain concerns, explicit project requirements, and implicit domain knowledge (citing medical diagnostic equipment data integrity) (p. 120).
- Describes the 'lost in translation' gap between domain stakeholders and architects, providing Table 5-1 mapping 5 domain concerns (Mergers & acquisitions, Time to market, User satisfaction, Competitive advantage, Time & budget) to concrete '-ilities' (pp. 121–122).
- Defines composite architecture characteristics (e.g., agility = deployability + modularity + testability) and illustrates the 'cake without flour' antipattern via regulatory end-of-day fund pricing requiring performance + availability + scalability + reliability + recoverability (restart at 85%) + auditability (pp. 122–124).

**What we infer:**
- Every time an executive states a single broad business outcome ('faster launches', 'zero regulatory fines', 'acquire 3 competitors next year'), treat it as a composite prompt and ask 'what fails if we only solve the most obvious part?'
- Mapping domain concerns to Table 5-1 inside an ADR creates an auditable trace from engineering spend back to executive priorities.

*The payroll close composite decomposition below is an original created example modeled on the book's end-of-day fund pricing decomposition (p. 123).*

### Worked Example (Created): Decomposing a Composite Business Concern: 'Monthly Payroll Must Settle by 17:00'
- **Scenario:** HR leadership tells engineering: 'Payroll processing takes too long—we must finish all 250,000 employee calculations before the 17:00 bank cutoff.'
- **Implementation:** Reject optimizing only CPU speed; decompose the composite business concern into all six measurable underlying characteristics.

```text
Stakeholder Concern: 'Finish 250k payroll calculations before 17:00 bank cutoff'

Composite Unpacking (Avoiding 'Cake Without Flour'):
  1. Performance    -> Batch completes in < 45 min at 250k rows
  2. Availability   -> Processing cluster & tax-table API reachable on cutoff day
  3. Scalability    -> Stays < 45 min as company acquires subsidiaries (250k -> 1M employees)
  4. Reliability    -> Zero silent row drops under DB contention
  5. Recoverability -> Idempotent checkpoints resume from row 210,000 if worker crashes at 84%
  6. Auditability   -> Immutable calculation trace per employee for labor-law audits
```

- **Outcome:** Adding checkpointed recoverability and auditability alongside batch speed prevents a mid-run crash at 16:40 from forcing a full restart that would miss the bank cutoff.

### How to Apply
1. Interview business stakeholders in their own domain language (never open with a 30-item '-ility' questionnaire).
2. Map every stated business concern through Table 5-1 to candidate architecture characteristics.
3. Flag every umbrella/composite goal ('agility', 'on-time batch close', 'user satisfaction') and ask what else must hold for it not to fail.
4. Attach a concrete objective metric to each decomposed sub-characteristic (setting up Chapter 6 fitness functions).
- **Where to use:** Stakeholder discovery interviews, SLA decomposition, M&A integration planning, and regulatory batch systems.
- **When NOT to use:** Do not decompose composites into 20 competing top-level priorities—decompose for completeness first, then filter and cap in Section 5.5.
- **Verification:** For every high-level business goal in your brief (e.g., 'agility' or 'fast settlement'), have you listed every atomic measurable '-ility' required so no 'flour' is missing?

### Trade-Offs & Common Mistakes
- **Treating 'Agility' as a single goal vs. decomposing it into Deployability + Modularity + Testability?** Leaving agility undecomposed invites lip service and unmeasurable promises; decomposing it exposes concrete bottlenecks (like slow manual releases or untested monolith modules) that teams can actually fix.
- [Anti-pattern] The 'Lost in Translation' gap: asking business executives 'Do you need interoperability or fault tolerance?' instead of translating their domain concerns.
- [Anti-pattern] The 'Cake Without Flour' antipattern: optimizing only raw performance on a composite SLA while omitting recoverability, reliability, and auditability.

### Links
- [prerequisite] **fundamentos-arq/measuring-and-governing-architecture-characteristics**: Decomposing composite '-ilities' into atomic measurable traits is the mandatory prerequisite for Chapter 6's operational, structural, and process fitness functions.

- **Search terms:** domain concerns lost in translation Table 5-1 mergers acquisitions time to market user satisfaction competitive advantage time budget composite characteristics agility deployability modularity testability end-of-day fund pricing 85% recoverability auditability

---

## §5.2 · Architecture Katas & Silicon Sandwiches Walkthrough: Explicit, Implicit, Scalability vs. Elasticity & Design vs. Architecture (pp. 124–139)

> **Plain idea:** Because architects build only half a dozen major systems in a career, Ted Neward's Architecture Katas provide a structured practice lab. Walking through Silicon Sandwiches shows how to decode domain text into explicit and implicit '-ilities', sharply separate Scalability (steady growth, Fig. 5-1) from Elasticity (meal-time bursts, Fig. 5-2), avoid brittle third-party dependencies, and decide collaboratively whether Customizability belongs in Architecture (Microkernel) or Design (Template Method).

Extracting characteristics combines written specs with lived domain intuition—vividly shown by the **university class-registration example** (p. 124): 1,000 students with a 10-hour window do *not* trickle in smoothly at 100/hour; domain knowledge of student procrastination tells you all 1,000 will slam the system in the **last 10 minutes**. To train this skill deliberately, Ted Neward created **Architecture Katas** (sidebar, p. 125, quoting Fred Brooks: *'How do we get great designers? Great designers design, of course'*), updated by Richards and Ford with four standardized sections: **Description, Users, Requirements, and Additional Context**.

The **Silicon Sandwiches** kata (national franchised sandwich shop adding online ordering, *thousands—someday millions—of users*, pickup/delivery, external map/traffic integration, mobile accessibility, national & local promotions, online/in-store/delivery payment, overseas expansion, low-cost labor, pp. 126–139) demonstrates disciplined extraction: (1) **Scalability** (Fig. 5-1: gradual steady growth, e.g., hotel reservations) comes from *thousands → millions of users*; (2) **Elasticity** (Fig. 5-2: abrupt traffic bursts, e.g., concert ticket drops or meal-time sandwich rushes) is hidden in domain behavior; (3) **Performance** must be defined *together* with scalability baselines; (4) **Integration resilience without brittleness**—external map/traffic APIs affect reliability, so degrade gracefully rather than failing sandwich orders if traffic APIs go down; (5) **Design/UX vs. Architecture triage**—mobile access → mobile-optimized web app (collaborating with UX/stakeholders rather than over-building native apps), overseas expansion → i18n design, low-cost labor → UX usability, franchised owners → feasibility/cost constraints, third-party online payments → standard security coding hygiene rather than heavy custom security structure (remembering over-specification is just as harmful as under-specification!); and (6) **Implicit characteristics**—Availability, Stability (no dropped sessions mid-order), and baseline Security.

Finally, **Customizability** (local recipes, local specials, local directions) highlights the classic **Design vs. Architecture trade-off** (sidebar, p. 138): support it structurally via a **Microkernel** plugin architecture OR inside application design via the **Template Method** pattern—deciding collaboratively with developers, tech leads, Ops, and domain analysts to avoid the **Ivory Tower Architecture Antipattern**. Echoing Mark Richards's quote (p. 137)—*'There are no wrong answers in architecture, only expensive ones'*—Richards and Ford close with a pruning exercise (p. 139): ask *'Which characteristic is least important if we had to drop one?'* For Silicon Sandwiches, Customizability (moved to application design) or Performance (not bad performance, just lower relative priority than Scalability/Availability) can be dropped from the top architectural tier.

Key operational details from the kata workflow and Silicon Sandwiches walkthrough (pp. 125–126, 134–139): (1) The word **kata** derives from **Japanese martial arts**, referring to an individual training exercise emphasizing proper form and technique (p. 125); when adapting Ted Neward's format on `fundamentalsofsoftwarearchitecture.com`, **Richards and Ford specifically added the `Additional context` section** to make exercises more realistic (p. 126). (2) For Silicon Sandwiches' mobile accessibility requirement (p. 134), choosing a mobile-optimized web app drives specific performance concerns such as **optimizing page load time** and other mobile-sensitive performance characteristics; under franchised stores/feasibility (p. 135), architects also evaluate whether a simple or **sacrificial architecture** is warranted. (3) In the *Design Versus Architecture and Trade-Offs* sidebar (p. 138), deciding between a **Microkernel architecture** vs. the **Template Method** design pattern hinges on **three exact trade-off questions**: **(a) Are there good reasons *not* to implement a microkernel architecture (such as performance and coupling)? (b) Are other desirable architecture characteristics harder in one design than the other? (c) How much would it cost to support all architecture characteristics in architecture versus in design?** (4) Under implicit characteristics (pp. 137, 139), security hygiene means basic practices like not transmitting credit card numbers in plaintext and not over-storing data; and in the *'eliminate the least important'* prioritization exercise (p. 139), architects are generally **more likely to drop explicit architecture characteristics than implicit ones**, because many implicit characteristics underpin overall project success.

### Principle: Distinguish Growth from Bursts & Prune Least-Important '-ilities' Collaboratively
- **Rule:** Extract both explicit and domain-hidden '-ilities' (separating Scalability from Elasticity), avoid adding brittle third-party failure dependencies, test 'architecture vs. design' collaboratively to avoid the Ivory Tower antipattern, and prune the least critical candidates.
- **Rationale:** Over-specifying characteristics (such as forcing custom security infrastructure or Microkernel plugins when coding hygiene or Template Method suffices) inflates cost and complexity just as dangerously as missing critical drivers.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Illustrates implicit domain knowledge with 1,000 university students registering in the last 10 minutes of a 10-hour window (p. 124).
- Credits Ted Neward for Architecture Katas (quoting Fred Brooks) and lists the 4 kata sections: Description, Users, Requirements, Additional Context (pp. 125–126).
- Walks line-by-line through Silicon Sandwiches (pp. 126–139), contrasting Scalability (Fig. 5-1, hotel reservations) vs. Elasticity (Fig. 5-2, concert tickets / meal-time spikes), graceful degradation when external map/traffic APIs fail, mobile web vs. native apps, i18n, franchise feasibility, third-party payment hygiene, and implicit availability/stability.
- Quotes Mark Richards ('There are no wrong answers in architecture, only expensive ones', p. 137), presents the Microkernel vs. Template Method sidebar warning against the Ivory Tower Architecture Antipattern (p. 138), and recommends pruning the least important characteristic (dropping Customizability to design or deprioritizing Performance relative to Scalability/Availability, p. 139).
- Explains kata's Japanese martial-arts etymology (individual training emphasizing proper form/technique, p. 125) and notes that Richards & Ford added the 'Additional context' section to Ted Neward's original format for realism (p. 126).
- Notes under mobile accessibility (p. 134) that a mobile-optimized web app requires optimizing page load time and mobile-sensitive performance traits, and mentions evaluating sacrificial architecture under feasibility (p. 135).
- Lists the exact three Microkernel-vs-Template-Method trade-off questions on p. 138 and states on p. 139 that architects are generally more likely to drop explicit characteristics before implicit ones (plus p. 137 plaintext credit-card/data-storage security hygiene).

**What we infer:**
- Running 60-minute internal Architecture Katas on realistic company problems is one of the highest-ROI ways to train senior developers in trade-off analysis without risking production budgets.
- Notice how 'Performance' in Silicon Sandwiches is explicitly coupled to 'Scalability' (baseline latency at 1 user vs. acceptable latency at 100k concurrent users)—never specify latency numbers without their concurrent-load condition.

*The line-by-line requirement decoding checklist below synthesizes the exact Silicon Sandwiches triage pattern for reuse on any real product brief.*

### Worked Example (Created): Silicon Sandwiches Extraction Blueprint: Separating Architecture from Design & UX
- **Scenario:** A team runs a 60-minute kata on Silicon Sandwiches and must avoid over-specifying 14 characteristics into an expensive unbuildable architecture.
- **Implementation:** Classify every requirement/context bullet into Architecture Characteristic, Application Design, UX, or Graceful Degradation.

```text
Kata Input                                | Classification & Architectural Decision
------------------------------------------|------------------------------------------------------------------
Thousands -> millions of users            | ARCH (Explicit): Scalability (Fig. 5-1)
Meal-time ordering rushes                 | ARCH (Domain-Implicit): Elasticity (Fig. 5-2)
External map/traffic API integration      | RESILIENCE: Degrade gracefully (never fail checkout if map down)
Mobile accessibility                      | UX + Perf budget: Mobile-first Web App (avoid costly native apps)
National & local specials/recipes         | TRADE-OFF: Architecture (Microkernel) vs. Design (Template Method)
Online payment (via 3rd-party gateway)    | DESIGN HYGIENE: Standard TLS/tokenization; no custom security arch
Overseas expansion + low-cost labor       | DESIGN/UX: i18n patterns + intuitive UI (not macro-structure)
Franchised owners                         | CONSTRAINT: Feasibility (cost/time) -> keep architecture lean
```

- **Outcome:** A sprawling 10-bullet kata collapses cleanly to 3–5 true structural drivers (Scalability, Elasticity, Availability/Stability, plus optional Performance/Customizability) ready for Top-3 prioritization.

### How to Apply
1. Read every user-count, requirement, and additional-context line separately and tag whether it affects macro-structure, application design, or UX.
2. Check traffic shape explicitly: steady long-term growth (Scalability, Fig. 5-1), sudden bursts (Elasticity, Fig. 5-2), or both.
3. Inspect external integrations for unnecessary brittleness: define graceful fallback behavior when third-party APIs fail.
4. For borderline traits (like Customizability), collaborate with developers and Ops to weigh structural style (Microkernel) vs. code pattern (Template Method).
5. Run the 'drop the least important' stress test to prevent over-specification before locking the final list.
- **Where to use:** Product discovery workshops, Architecture Kata team training sessions, and preventing Ivory Tower over-engineering.
- **When NOT to use:** Do not run architecture discovery solo in a closed room—Richards & Ford explicitly warn that deciding Microkernel vs. Template Method without developers and Ops creates the Ivory Tower Antipattern.
- **Verification:** Did your team explicitly distinguish Scalability from Elasticity, identify at least one implicit domain burst/survival pattern, and test which characteristic could safely move from architecture down into design?

### Trade-Offs & Common Mistakes
- **Supporting Customizability via Architecture (Microkernel plugins) vs. Design (Template Method)?** Microkernel isolates store-specific customizations structurally for frequent independent rule changes, but may conflict with high elasticity/scalability; Template Method keeps macro-architecture free to optimize Elasticity/Availability while handling local overrides cleanly inside code.
- [Anti-pattern] Confusing Scalability (steady growth) with Elasticity (sudden bursts like meal times or last-10-minute registrations).
- [Anti-pattern] Building brittle hard dependencies on non-critical third-party APIs (letting a traffic-map outage take down core sandwich checkout).
- [Anti-pattern] The Ivory Tower Architecture Antipattern: deciding structural vs. design trade-offs in isolation from developers, UX, and Ops.

### Links
- [extends] **fundamentos-arq/microkernel-architecture**: Chapter 13 deepens the Microkernel plugin topology evaluated here for Silicon Sandwiches' local customizability.
- [extends] **fundamentos-arq/architecture-styles-foundations**: Chapter 9 revisits Silicon Sandwiches to compare technical vs. domain top-level partitioning.

- **Search terms:** architecture katas Ted Neward Fred Brooks Silicon Sandwiches university registration 1000 students 10 minutes scalability elasticity Fig 5-1 Fig 5-2 graceful degradation microkernel template method ivory tower antipattern no wrong answers only expensive ones Japanese martial arts kata Additional context mobile page load time sacrificial architecture Microkernel vs Template Method three questions drop explicit before implicit

---

## §5.3 · Preventing the Vasa: Capping at ~7 & Choosing an Unordered Top 3 (Fig. 5-3) (pp. 140–143)

> **Plain idea:** If you hand stakeholders a giant menu of '-ilities' and ask which ones they want, they will always answer 'All of them!'—sinking your project like Sweden's top-heavy 1628 warship Vasa. Use the Architecture Characteristics Worksheet (Fig. 5-3) to cap driving characteristics at ~7 slots, pull critical implicits left only when structurally demanded, park overflow in 'Others considered', and choose the Top 3 in *any* order to reach fast consensus.

Every extra architecture characteristic complicates design *before* developers even touch the business problem. Trying to build a 'generic architecture' supporting everything reproduces history's quintessential over-specification catastrophe: **Case Study: The Vasa** (sidebar, p. 140). Built between 1626 and 1628 for Sweden's King Gustavus Adolphus, the warship broke every naval trade-off—combining troop transport and battleship roles, adding a second gun deck, and doubling cannon weight because expert shipbuilders couldn't say 'no' to the king. When the Vasa sailed into Stockholm harbor and fired a single broadside salute, the top-heavy hull capsized and sank immediately (salvaged in 1961 and now displayed in a Stockholm museum).

To stop stakeholders from answering 'All of them!' during discovery, Richards and Ford provide the **Architecture Characteristics Worksheet** (Figure 5-3, pp. 141–143, downloadable at `developertoarchitect.com/resources.html`) designed for interactive facilitated workshops. Its layout enforces deliberate scarcity: (1) **Left column — Driving characteristics (7 slots + Top 3 checkboxes)**: 7 is an intentional cognitive constraint (6 or 8 works too) preventing wish-list bloat; (2) **Top-right column — Implicit characteristics** pre-populated with **Feasibility (cost/time), Security, Maintainability, and Observability**: pulled into the left column *only* when an implicit concern demands special structural design; (3) **Bottom-right column — Others considered**: captures displaced candidates whenever a stronger characteristic bumps one out of the 7 slots (giving stakeholders psychological validation without cluttering the design); and (4) **Final step — Select the Top 3 in ANY order**: attempting to force strict 1-through-7 stack-ranking is a fool's errand that wastes time and triggers stakeholder deadlocks, whereas agreeing on an **unordered Top 3** builds swift consensus and supplies decisive tie-breakers for every downstream trade-off.

### Principle: Cap at ~7 Driving Characteristics; Consensus on Unordered Top 3
- **Rule:** Run a collaborative worksheet workshop capping driving characteristics to ~7 slots, moving bumped items to 'Others considered', and locking an unordered Top 3 instead of wasting weeks arguing over strict #1 vs. #2 rankings.
- **Rationale:** Explicit scarcity forces real business trade-offs upfront (preventing a sinking Vasa) while dropping rigid rank-ordering eliminates stakeholder stalemate.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Warns against 'generic architectures' supporting every '-ility' and recounts the Swedish warship Vasa case study (1626–1628, King Adolphus, two gun decks, double-sized cannons, capsized on maiden broadside salute in Stockholm harbor, salvaged 1961) (p. 140).
- Notes that handing stakeholders a long list and asking which they want always yields 'All of them!' (p. 141).
- Introduces the Architecture Characteristics Worksheet (Figure 5-3, pp. 141–143, downloadable at developertoarchitect.com/resources.html) with 7 Driving slots + Top 3 checkboxes on left, Implicit characteristics (`Feasibility (cost/time)`, `Security`, `Maintainability`, `Observability`) top-right, and `Others considered` bottom-right.
- Explicitly explains why strict priority-ordering is a 'fool's errand' causing frustration and disagreement, and recommends selecting the Top 3 in *any* order to build consensus (p. 143).

**What we infer:**
- The 'Others considered' box is a masterstroke of political facilitation (Chapter 1 Expectation 8): stakeholders accept deprioritization far more willingly when their concern is visibly recorded rather than verbally dismissed.
- Never start Part II's architecture style selection (Ch. 19) without a signed-off Top 3 worksheet—without it, every style star-rating comparison degenerates into subjective opinion.

*The facilitated 45-minute Top-3 workshop script below is an original created operationalization of Figure 5-3 for real stakeholder alignment sessions.*

### Worked Example (Created): Running a 45-Minute Architecture Characteristics Worksheet Workshop
- **Scenario:** Four VPs (Product, Sales, Security, Ops) submit 14 conflicting '-ilities' for a new B2C ticketing launch.
- **Implementation:** Project Figure 5-3 on a whiteboard, enforce the 7-slot ceiling, park overflow in 'Others considered', and converge on an unordered Top 3.

```text
Step 1 (15 min): Fill 7 Driving slots from domain concerns (e.g., Elasticity, Availability, Performance,
                 Fault Tolerance, Scalability, Deployability, Auditability).
Step 2 (10 min): Review Implicit column (Feasibility, Security, Maintainability, Observability).
                 Security VP pulls 'Security' left -> 'Auditability' moves to 'Others considered' (recorded!).
Step 3 (15 min): Dot-vote / negotiate UNORDERED Top 3 checkboxes:
                 [x] Elasticity (concert drop bursts)
                 [x] Availability (zero downtime during drops)
                 [x] Fault Tolerance (isolated payment failures don't crash queue)
Step 4 ( 5 min): Attach signed worksheet to ADR-001 as the binding tie-breaker for style selection.
```

- **Outcome:** All four VPs leave aligned in 45 minutes with zero rank-order fighting, and the team immediately knows Space-Based or Event-Driven architectures beat a basic Layered monolith for concert-drop elasticity.

### How to Apply
1. Open the Architecture Characteristics Worksheet (Fig. 5-3) live with stakeholders—never hand out an unbounded menu of 30 '-ilities'.
2. Enforce the ~7-slot ceiling for Driving characteristics; when an 8th contender enters, explicitly negotiate which existing item moves to 'Others considered'.
3. Review the 4 baseline Implicit characteristics (`Feasibility`, `Security`, `Maintainability`, `Observability`) and pull one left only if it demands dedicated structural support.
4. Ask stakeholders to check the **Top 3 in any order** (explicitly forbid arguing over #1 vs. #2 vs. #3).
5. Archive the completed worksheet as the binding trade-off compass for Part II style selection and ADRs.
- **Where to use:** Architecture discovery workshops, executive trade-off alignment, and pre-style-selection gating.
- **When NOT to use:** Do not mistake leaving an item out of the Top 3 for ignoring it completely—implicit baselines (Feasibility, Security, Maintainability, Observability) still hold via standard engineering hygiene.
- **Verification:** Does your active system have a completed worksheet with <=7 driving characteristics and exactly 3 checked Top-3 drivers agreed upon by business stakeholders?

### Trade-Offs & Common Mistakes
- **Strict 1..N priority stack-ranking vs. unordered Top 3 selection?** Strict stack-ranking looks tidy on paper but provokes endless political deadlock among stakeholders; an unordered Top 3 reaches fast consensus and still provides ample signal for trade-off analysis.
- [Anti-pattern] The Vasa Antipattern: saying 'yes' to every executive's pet '-ility' until the system collapses under its own structural weight.
- [Anti-pattern] Handing business stakeholders an uncurated list of 25 '-ilities' and asking which ones they want (guaranteed answer: 'All of them!').
- [Anti-pattern] Spending weeks trying to force stakeholders to agree on a strict #1–#7 priority ordering.

### Links
- [prerequisite] **fundamentos-arq/choosing-the-appropriate-architecture-style**: Chapter 19 uses the prioritized Top-3 driving characteristics from Figure 5-3 directly as the decision input for choosing among the 9 macro-styles.
- [extends] **fundamentos-arq/analyzing-architecture-risk**: Chapter 22's Risk Storming evaluates architectural risk specifically along the prioritized characteristics locked in Figure 5-3.

- **Search terms:** Vasa warship 1626 1628 Stockholm King Adolphus generic architecture over-specification Architecture Characteristics Worksheet Fig 5-3 seven slots driving characteristics implicit Feasibility Security Maintainability Observability Others considered unordered Top 3

---

## All 3 Inspected Figures (Original Redraws)

### Figure 5-1 (p. 131, PDF 131) — Scalability: Gradual User Growth Over Time
- **What it shows:** A step-function plot with Users on the vertical axis and Time on the horizontal axis rising steadily in predictable incremental steps (mirroring seasonal or organic user growth such as hotel reservations or growing from thousands to millions of customers).
- **How to read:** Compare the smooth upward staircase here directly against the violent vertical spikes of Figure 5-2: scalability measures sustained capacity as baseline load climbs.
- **Key insight:** A system can be scalable without being elastic—predictable steady growth requires different structural capacity planning than sudden traffic bursts.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-5-1.svg

```text
  Users
   ^                          +---+
   |                    +-----+   +--
   |              +-----+
   |        +-----+
   |   +----+
   |---+
   +-----------------------------------> Time (Steady growth)
```

### Figure 5-2 (p. 132, PDF 132) — Elasticity: Handling Sudden User Bursts and Spikes
- **What it shows:** A Users-versus-Time step plot characterized by abrupt, tall vertical spikes followed by steep drops back toward baseline—modeling bursty workloads like concert ticket drops or meal-time sandwich rushes.
- **How to read:** Observe the extreme vertical transitions over short time intervals: an elastic system must spin capacity up fast enough to absorb spikes without failing, then scale back down cleanly.
- **Key insight:** Elasticity is often unstated in requirements yet hidden in domain rhythms (meal rushes, exam deadlines, ticket drops), and demands far faster scaling dynamics than steady scalability.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-5-2.svg

```text
  Users
   ^     +--+       +--+      +--+
   |     |  |       |  |      |  |
   |     |  |   +---+  |      |  | +--+
   |     |  +---+      |   +--+  +-+  |
   |  +--+             +---+          |
   +--+-------------------------------+--> Time (Sudden bursts)
```

### Figure 5-3 (p. 143, PDF 143) — Architecture Characteristics Worksheet
- **What it shows:** A structured facilitation worksheet containing project/team headers, a left column with 7 Driving characteristics slots paired with Top 3 checkboxes, a top-right Implicit characteristics list pre-filled with Feasibility (cost/time), Security, Maintainability, and Observability, and a bottom-right 'Others considered' overflow area.
- **How to read:** Use left-to-right during stakeholder workshops: fill up to 7 driving characteristics on the left, pull implicit traits left only if structurally critical, park bumped candidates in 'Others considered', and check exactly 3 Top-3 boxes in any order.
- **Key insight:** The worksheet imposes constructive scarcity (~7 cap + unordered Top 3) that stops stakeholders from demanding 'all of them' and aligns everyone on the real trade-off tie-breakers.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-5-3.svg

```text
  +--------------------------------------------------------------+
  |             Architecture Characteristics Worksheet           |
  | System/project: ________________   Architect/team: _________ |
  | Top 3  Driving characteristics     Implicit characteristics  |
  |  [x] 1. _______________________    - Feasibility (cost/time) |
  |  [x] 2. _______________________    - Security                |
  |  [x] 3. _______________________    - Maintainability         |
  |  [ ] 4. _______________________    - Observability           |
  |  [ ] 5..7. ____________________    Others considered: ______ |
  +--------------------------------------------------------------+
```
