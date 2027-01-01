# FSA2 Chapter 24: Making Teams Effective

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 715–748 (PDF 715–748)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch24-making-teams-effective
- **Ledger Coverage:** 31 extracted, 0 merged, 0 skipped (31/31 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Great software architects do not throw diagrams over a wall—they join the development team as one collaborative virtual team, calibrate constraints to build the right-sized 'room', flex their involvement continuously via five Elastic Leadership factors (-100 to +100), watch oversized teams for Process Loss, Pluralistic Ignorance, and Diffusion of Responsibility, deploy short order-independent checklists backed by the Hawthorne Effect, and communicate crisp decision boundaries (such as the Special/General/Framework library pyramid) grounded in business justification.

## §24.1–24.4 · Bidirectional Collaboration, Boundaries, Three Architect Personalities & Elastic Leadership (pp. 715–732)

> **Plain idea:** Traditional one-way handoffs between architects and developers fail because architectures evolve every iteration—join one bidirectional virtual team instead. Think of constraints as building a 'room' for the team: Control-Freak architects make the room too tight (causing frustration and attrition), Armchair architects make it too loose (causing confusion and endless POCs), and Effective architects adapt their involvement dynamically from -100 to +100 using five Elastic Leadership factors (familiarity, size, experience, complexity, and duration).

**Collaboration vs. One-Way Silos** (**Figures 24-1 & 24-2**, pp. 715–719): Treating architecture (extracting characteristics, selecting styles, defining logical components) and development (class diagrams, UI screens, source code & tests) as separated by physical/virtual walls and a one-way arrow (**Figure 24-1**) fails because architect decisions miss devs and dev changes never reach the architect. **Figure 24-2** tears down those walls into one **virtual team** with bidirectional communication, **leadership**, and **mentoring/coaching** across every iteration.

**Boundaries & Constraints ('Room' Metaphor)** (**Figure 24-3**, pp. 719–721): Constraints form a 'room' for implementation. **Too tight** -> starves devs of needed tools/libraries, causes frustration and turnover. **Too loose** (or none) -> forces devs to act as architects, spawning excessive POCs, endless debates, confusion, and low productivity. **Appropriate boundaries** -> empower effective teams.

**Three Architect Personalities** (pp. 721–724):
1. **Control-Freak Architect (pp. 721–722)**: Produces tight boundaries by micromanaging low-level decisions (banning OSS libraries, dictating naming/method length, even writing pseudocode—robbing devs of the craft of programming). Especially tempting for newly promoted developers. Book example: for a logical `Reference Manager` component, the architect's job stops at identifying the component, its core operations (`GetData`, `SetData`, `ReloadCache`, `NotifyOnUpdate`), and collaborating components—designing an internal parallel-loader cache structure is the developer's job!
2. **Armchair Architect (pp. 722–724)**: Has not coded in a long time (if ever), ignores implementation realities, hands off high-level boxes and vanishes (e.g., a stock-trading diagram with just 2 boxes: Trading System and Trade Compliance Engine). Easy to fake ('everyone knows if you can code, nobody knows what an architect does!'). Indicators: disconnected/unavailable, weak grasp of domain/tech, lacks hands-on experience, ignores complexity/maintenance/testing impacts. Produces loose boundaries.
3. **Effective Architect (p. 724)**: Sets appropriate boundaries, ensures right tools/tech, removes obstacles, collaborates closely, and earns respect.

**How Much Involvement? Elastic Leadership (Roy Osherove)** (**Figures 24-4..24-6**, **Tables 24-1 & 24-2**, pp. 724–732): Adapted from author/consultant **Roy Osherove**'s *Elastic Leadership* to five architecture-specific factors scored on a fixed **±20 scale** (total range **-100 Armchair** to **+100 Control-Freak**, continuously re-evaluated over the project lifecycle and weightable when one factor dominates):
1. **Team familiarity**: Well-known (`-20`) vs. New team members (`+20`, need collaboration facilitation to prevent cliques).
2. **Team size**: Small (`<=5 devs`, `-20`) vs. Large (`>=12 devs`, `+20`).
3. **Overall experience**: Senior (`-20`, architect acts as facilitator) vs. Mostly junior (`+20`, architect acts as mentor; score tech vs. domain experience separately if domain is complex).
4. **Project complexity**: Simple (`-20`) vs. High complexity (`+20`).
5. **Project duration (counterintuitive!)**: **Short (e.g., 2 months) = `-20`** (team already has sharp urgency; tight control slows them down) vs. **Long (e.g., 2 years) = `+20`** (urgency fades, people take long lunches/vacations; architect must keep momentum and tackle hardest work first; medium ~6 months = `-20` in Scenario 2).
- **Scenario 1 (Table 24-1, Fig. 24-5)**: New members (`+20`), Small 4 (`-20`), All experienced (`-20`), Relatively simple (`-20`), 2 months (`-20`) = **`-60`** (facilitate lightly, stay out of their way).
- **Scenario 2 (Table 24-2, Fig. 24-6)**: Know each other well (`-20`), Large 12 (`+20`), Mostly junior (`+20`), High complexity (`+20`), 6 months (`-20`) = **`+20`** (active mentor/coach without disrupting).

### Principle: Join One Virtual Team and Calibrate Your Control Continuously with Elastic Leadership
- **Rule:** Replace one-way handoffs with bidirectional collaboration, define logical components and contracts without stealing class-level design, and score all five Elastic Leadership factors periodically to right-size team boundaries.
- **Rationale:** The same level of architectural control that helps a 12-person junior team on a complex project will suffocate a 4-person senior team on a 2-month sprint.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Contrasts traditional one-way walls (Figure 24-1) with bidirectional collaborative virtual teams (Figure 24-2) and tight/loose/appropriate 'room' boundaries (Figure 24-3, pp. 715–721).
- Profiles Control-Freak (`Reference Manager` operations vs. internal parallel loader), Armchair (2-box stock-trading diagram), and Effective architect personalities (pp. 721–724).
- Adapts Roy Osherove's Elastic Leadership into the 5-factor ±20 gauge (Figures 24-4..24-6, Tables 24-1 & 24-2: Scenario 1 = -60, Scenario 2 = +20, including the counterintuitive short-vs-long duration rule, pp. 724–732).

**What we infer:**
- Re-scoring the Elastic Leadership gauge every quarter also serves as a portfolio capacity planner: you can guide two `-60` teams in parallel far more safely than two `+60` teams.

*The worked example reproduces both book scenarios (Tables 24-1 and 24-2) alongside the exact Reference Manager component-vs-class boundary rule from p. 722.*

### Worked Example (Created): Calibrating Involvement Across Scenarios 1 & 2 (Tables 24-1 & 24-2) + Reference Manager Boundary
- **Scenario:** An architect oversees two projects simultaneously: a 4-senior 2-month tactical build (Scenario 1) and a 12-person mostly-junior 6-month complex platform (Scenario 2).
- **Implementation:** Score all 5 factors (±20 each) to allocate daily time and hold the logical-component vs. class-design boundary cleanly.

```text
Scenario 1: Familiarity(+20) + Size4(-20) + Senior(-20) + Simple(-20) + 2mo(-20) = -60 -> Light facilitator
Scenario 2: Familiarity(-20) + Size12(+20) + Junior(+20) + Complex(+20) + 6mo(-20) = +20 -> Active mentor

Boundary Check (Reference Manager, p. 722):
  Architect owns: Component identity, core API (GetData, SetData, ReloadCache, NotifyOnUpdate), collaborators
  Developer owns: Internal parallel-loader pattern, data structures, class diagrams, code
```

- **Outcome:** The architect spends ~80% of daily mentoring time with Scenario 2 while letting Scenario 1 ship fast without micromanagement.

### How to Apply
1. Embed directly with the dev team (shared standups, Slack/chat, pairing) to turn one-way handoffs into bidirectional collaboration.
2. Stop architectural specifications at logical components, core operations, and external collaborators—leave internal class designs and patterns to developers.
3. Score all five Elastic Leadership factors at project kickoff and re-score periodically as familiarity, team size, and complexity shift.
4. Remember the counterintuitive duration rule: stay hands-off on urgent 2-month builds (-20) and stay actively engaged on multi-year projects (+20).
- **Where to use:** Kickoff of every new team assignment, multi-team capacity planning, and coaching newly promoted architects.
- **When NOT to use:** Never treat the ±20 score as rigid math frozen on Day 1—weight dominant factors (like junior experience) and adjust as the team matures.
- **Verification:** Can you state your current Elastic Leadership score for each team you support, and confirm you are neither writing pseudocode nor vanishing after kickoff?

### Trade-Offs & Common Mistakes
- **Higher involvement (+20..+60) vs. lighter facilitation (-20..-60)** Higher involvement protects junior/large/complex projects from architectural drift, at the cost of reduced architect bandwidth across other teams and risk of slipping into Control-Freak behavior.
- [Anti-pattern] Control-Freak Architect: writing pseudocode or dictating internal data structures for logical components.
- [Anti-pattern] Armchair Architect: drawing 2-box diagrams and disappearing onto the next project.
- [Anti-pattern] Over-controlling short 2-month urgent projects where tight oversight destroys velocity.

### Links
- [extends] **negotiation-and-leadership-skills/sec-25-2-architect-as-leader-and-team-integration**: Chapter 25 extends Chapter 24's Elastic Leadership and virtual-team collaboration into concrete calendar management, 4 Cs leadership, and hands-on team integration.

- **Search terms:** collaboration virtual team boundaries constraints room metaphor control-freak architect armchair architect effective architect Reference Manager Elastic Leadership Roy Osherove 5 factors familiarity size experience complexity duration Table 24-1 Table 24-2 liderança elástica arquiteto controlador arquiteto de poltrona

---

## §24.5–24.8 · Team Warning Signs, Effective Checklists, Hawthorne Effect & Layered-Stack Guidance (pp. 732–748)

> **Plain idea:** When is a team too big? Watch for three warning signs: Process Loss (frequent merge conflicts per Brooks's Law), Pluralistic Ignorance (people staying silent during bad decisions for fear of missing something obvious), and Diffusion of Responsibility (tasks falling through the cracks like cars passing a stranded driver on a busy highway). Strengthen teams with short, order-independent checklists (Code Completion, Unit/Functional Tests, Software Release—automating anything automatable and backing adoption with the Hawthorne Effect) and graphic library-governance rules requiring both technical and business justification.

**Three Team-Size Warning Signs** (**Figures 24-7 & 24-8**, pp. 732–737):
1. **Process Loss (Brooks's Law, Figure 24-7, pp. 732–734)**: Coined by **Fred Brooks** in *The Mythical Man-Month* (Addison-Wesley, 1995)—adding people lengthens projects because **actual productivity is always lower than collective group potential** (the gap = process loss). Observable symptom: frequent **merge conflicts** showing developers stepping on each other in the same code. Remedy: find **parallelism** (separate services/areas); if no parallel workstreams exist when a PM wants to add headcount, warn the PM it will hurt team output.
2. **Pluralistic Ignorance (pp. 734–735)**: Everyone privately rejects a norm/decision yet publicly agrees fearing they missed something obvious (famed via Hans Christian Andersen's *The Emperor's New Clothes*). Example: a large team agrees to use messaging between remote services while one member privately realizes a secure firewall blocks it, yet stays silent (in a smaller team they would speak up and pivot to REST). Remedy: read facial expressions and body language in meetings, explicitly invite skeptics' views, and back them up even if wrong so psychological safety thrives.
3. **Diffusion of Responsibility (Figure 24-8, pp. 735–737)**: As teams grow, communication degrades and tasks drop because everyone assumes someone else owns them—like a stranded car on a rural road (everyone stops) versus a busy city highway (thousands drive past assuming someone already called help).

**Effective Checklists & The Hawthorne Effect** (**Figures 24-9 & 24-10**, **Sidebar 1**, pp. 737–744): Inspired by airline pilots (e.g., setting flaps to 10 degrees before takeoff) and **Dr. Atul Gawande**'s *The Checklist Manifesto* (Picador, 2011—cutting hospital staph infection rates near zero). **When NOT to use checklists (Figure 24-9, p. 738)**: NEVER turn sequential dependent procedures (like the 5-step DB table request workflow where verifying depends on submitting) or simple error-free tasks into checklists, and avoid creating too many checklists (**Law of Diminishing Returns**). **Good checklists**: non-sequential, error-prone, short, stating the obvious (obvious steps are skipped most under rush!), and **automating + removing** any item that can be checked in code/CI.
**Sidebar 1 — The Hawthorne Effect (p. 740)**: People change behavior for the better when they believe they are being observed/monitored (like dummy cameras or rarely-read monitoring reports). Explain checklist value, let the team co-own checklist items, and announce that checklists will be audited—in practice occasional spot checks suffice to prevent rubber-stamping.
**Three Most Useful Software Checklists (pp. 741–744)**:
- **1. Developer Code Completion Checklist ('Definition of Done', Figure 24-10, pp. 741–742)**: Covers non-automated coding/formatting standards, commonly overlooked items (absorbed exceptions), project standards, team procedures. All 7 items in Fig. 24-10: *(1) Run code cleanup and code formatting; (2) Execute custom source validation tool; (3) Verify audit log is written for all updates; (4) Make sure there are no absorbed exceptions; (5) Check for hardcoded values and convert to constants; (6) Verify only public methods are calling `setFailure()` [automate & remove!]; (7) Include `@ServiceEntrypoint` on service API class [hard to automate -> keep]*.
- **2. Unit and Functional Testing Checklist (pp. 742–743)**: Usually the **longest** checklist; grows whenever QA finds a missed edge case (special characters in text/numeric fields, min/max value ranges, unusual/extreme edge cases, missing fields)—bridging Dev and QA.
- **3. Software Release Checklist (pp. 743–744)**: Usually the **most volatile** checklist—updated after every build/deployment root-cause failure (config changes on servers/external config servers, added third-party JAR/DLL libraries, DB updates & migration scripts).

**Providing Guidance & Layered-Stack Governance** (**Figure 24-11**, **Sidebar 2**, pp. 744–748): Communicate design principles graphically to shape the team's 'room'. For the **layered stack** (third-party libraries), ask devs two questions first: *(1) Does the library overlap existing system functionality/libraries?* *(2) What is the technical AND business justification?* **Sidebar 2 — The Impact of Business Justifications (p. 746)**: On a complex Java project, a disruptive developer obsessed with switching to **Scala** drove two key teammates to threaten quitting; the architect offered to support Scala IF the enthusiast produced a business justification covering training and rewrite costs -> next day the developer returned humbled, realizing zero business value existed in cost/budget/schedule, stopped disrupting, became a star teammate, and the two key devs stayed!
**Figure 24-11 Graphic Library Pyramid (pp. 747–748)**: **(1) Special purpose** (PDF rendering, barcode reading -> **Developer decision**, no architect consult needed); **(2) General purpose** (language wrappers like Apache Commons, Guava -> devs run overlap/justification analysis, **Architect approval** required); **(3) Framework** (invasive layer frameworks like Hibernate, Spring -> **Architect decision** exclusively; devs don't even evaluate). **Summary (p. 748)**: Explicitly rejects claims that team effectiveness belongs only to dev/project managers—technical leadership and team dynamics sit squarely inside the software architect's role.

### Principle: Spot Oversized-Team Dysfunction Early, Use Short Non-Procedural Checklists, and Draw Explicit Autonomy Pyramids
- **Rule:** Guard against Process Loss (merge conflicts -> split parallel streams), Pluralistic Ignorance (invite quiet skeptics), and Diffusion of Responsibility (keep teams small); deploy short order-independent checklists (automating anything automatable) reinforced by spot checks; and publish visual decision boundaries requiring business justification.
- **Rationale:** Small psychological and procedural safeguards eliminate recurring quality slips, toxic tech evangelism, and silent design failures far more reliably than heavy top-down bureaucracy.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Details three oversized-team warning signs: Process Loss / Brooks's Law (Fred Brooks, The Mythical Man-Month 1995, Figure 24-7), Pluralistic Ignorance (Emperor's New Clothes, messaging/firewall example), and Diffusion of Responsibility (rural road vs. busy highway, Figure 24-8, pp. 732–737).
- Cites Atul Gawande's The Checklist Manifesto (Picador, 2011), Law of Diminishing Returns, bad sequential checklist (Figure 24-9), Hawthorne Effect (Sidebar 1, p. 740), and 3 checklists: Developer Code Completion (all 7 items in Figure 24-10, automating setFailure() vs. keeping @ServiceEntrypoint), Unit/Functional Testing (longest), and Software Release (most volatile, pp. 737–744).
- Shares the Scala enthusiast business-justification story (Sidebar 2, p. 746) and Figure 24-11 layered-stack library pyramid (Special purpose = dev decision, General purpose = architect approval, Framework = architect decision, pp. 744–748).

**What we infer:**
- The Release Checklist's volatility mirrors modern postmortem action items: every deployment outage becomes a concrete regression check—and eventually an automated CI/CD pipeline gate.

*The release-checklist evolution log below is an original created example illustrating Section 24.6.3 alongside the exact book items from Figs. 24-9..24-11.*

### Worked Example (Created): Growing & Automating a Software Release Checklist After Production Slips
- **Scenario:** Two consecutive production releases fail—one due to a missing Vault feature flag in staging-to-prod config and one due to an unapplied SQL migration index.
- **Implementation:** Add both root causes immediately to the volatile Release Checklist (Section 24.6.3), spot-check via Hawthorne Effect, and automate the migration diff check next sprint so it can be removed from the manual list.

```text
Release Checklist (v1 -> v2 -> v3):
  [ ] External config server / Vault keys diffed for prod env       (Added after outage #1)
  [ ] New third-party JAR/NPM licenses & versions recorded          (Baseline)
  [x] DB migration scripts verified against prod schema             (Added after outage #2 -> automated in CI in v3 & REMOVED from manual list!)
```

- **Outcome:** Checklist stays tiny, high-signal, and directly reflects real production failure modes while automation steadily absorbs repeatable checks.

### How to Apply
1. Audit teams for frequent merge conflicts (Process Loss), silent head-nodding (Pluralistic Ignorance), and dropped tasks (Diffusion of Responsibility); split workstreams or teams when triggered.
2. Introduce at most three short non-procedural checklists (Code Completion, Unit/Functional Tests, Software Release), built collaboratively with the team.
3. Automate every automatable checklist item (like verifying `setFailure()` callers) and remove it from the manual list; apply occasional spot checks (Hawthorne Effect).
4. Publish a visual autonomy pyramid (Special purpose = dev decision; General purpose = architect approval; Framework = architect decision) and require both technical and business justification for new tech.
- **Where to use:** Growing engineering teams (>6–12 devs), teams suffering recurring PR/release defects, or teams facing ad-hoc framework/library sprawl.
- **When NOT to use:** Never turn step-by-step dependent workflows (Fig. 24-9) into checklists or spam teams with dozens of long checklists (Law of Diminishing Returns).
- **Verification:** Are all checklists short and order-independent, have automatable items been migrated to CI, and do developers know their exact library decision tier?

### Trade-Offs & Common Mistakes
- **Using the Hawthorne Effect (announced spot-checks) to reinforce checklists (p. 740)** Dramatically curtails rubber-stamping with minimal management overhead, though it works best AFTER building team ownership and explaining why checklists prevent production pain—never as punitive policing.
- [Anti-pattern] Turning dependent multi-step workflows (Fig. 24-9) into checklists.
- [Anti-pattern] Creating dozens of long checklists until developers ignore all of them (Law of Diminishing Returns).
- [Anti-pattern] Adding more developers to a conflicted codebase without parallel workstreams (Brooks's Law).
- [Anti-pattern] Dismissing team dynamics and mentoring as 'only the project manager's job'.

### Links
- [reinforces] **architecture-decisions/sec-21-1-decision-antipatterns-and-architectural-significance**: Sidebar 2's Scala enthusiast story directly reinforces Chapter 21's rule that business justification is the ultimate litmus test for technical proposals.

- **Search terms:** process loss Fred Brooks Mythical Man-Month 1995 Brooks Law merge conflicts pluralistic ignorance Emperor New Clothes diffusion of responsibility rural road highway Atul Gawande Checklist Manifesto 2011 Law of Diminishing Returns Hawthorne Effect code completion checklist setFailure ServiceEntrypoint unit functional testing checklist release checklist layered stack pyramid special purpose general purpose framework Scala enthusiast business justification perda de processo ignorância pluralista efeito hawthorne

---

## All 0 Inspected Figures (Original Redraws)
