# SAHP Chapter 12: Transactional Sagas

- **Book:** Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edition:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Pages:** pp. 323–364 (PDF 341–382)
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts/ch12-transactional-sagas
- **Verification:** 9.5/10 (2027-01-01) · Ledger 42/53 extracted

> **Plain-language summary:** Every distributed workflow occupies one vertex of a 3D dynamic-coupling cube (Communication × Consistency × Coordination), yielding eight Transactional Saga patterns (Table 12-1)—from monolith-mimicking Epic Saga(sao) to maximally decoupled Anthology Saga(aec), with Fairy Tale(seo) and Parallel(aeo) as balanced workhorses and Horror Story(aac) as the notorious anti-pattern. Because atomic compensating updates lack isolation, create irreversible side effects, and can fail mid-rollback ('Starbucks Does Not Use Two-Phase Commit'), explicit Saga State Machines (Table 12-10) plus @Saga code metadata (Examples 12-1..12-3) deliver far cleaner resilience.

## §12.1 · The Eight Transactional Saga Patterns (3D Coupling Matrix & Complete Ratings) (pp. 323–351)

> **Plain idea:** The saga concept originated in the 1987 ACM paper on limiting DB locks and was popularized for microservices by Chris Richardson as local transactions chained with compensating updates—yet that traditional Epic Saga(sao) is only ONE of eight possible saga permutations across Communication (Sync/Async) × Consistency (Atomic/Eventual) × Coordination (Orchestrated/Choreographed). Using alphabetical 3-letter superscripts (Table 12-1), isomorphic diagrams (Figure 12-1), and full qualitative ratings (Tables 12-2 to 12-9), architects can choose balanced patterns like Fairy Tale(seo) or Parallel(aeo) instead of stumbling into anti-patterns like Horror Story(aac).

Opening Saga (Thursday, March 31, 16:55, p. 323) & Matrix (Table 12-1, Figure 12-1): Austen accidentally designs an async + atomic + choreographed ticketing workflow—which Logan immediately names the Horror Story(aac) anti-pattern. To avoid rote memorization, every pattern carries a 3-letter superscript in alphabetical dimension order (Communication, Consistency, Coordination): (s/a)(a/e)(o/c). Each is illustrated with a 3D cube + sliders and an isomorphic interaction diagram (Figure 12-1 legend).

The Four Synchronous Saga Patterns (pp. 325–339, Figures 12-2 to 12-11, Tables 12-2 to 12-5):
1. Epic Saga(sao) (Sync, Atomic, Orchestrated — Table 12-2: Coupling Very high, Complexity Low, Resp Low, Scale Very low): Traditional orchestrated saga mimicking a monolith (origin 0,0,0). Mediator monitors calls and sends sync compensating updates on failure (Figures 12-4 & 12-5). Popular out of familiarity, but creates bottlenecks and fragile rollbacks.
2. Phone Tag Saga(sac) (Sync, Atomic, Choreographed — Table 12-3: Coupling High, Complexity High, Resp Low, Scale Low): Named after Telephone game; removes the orchestrator ('coupling singularity') so the first service acts as front controller and peers unwind compensations on failure. Slightly fewer bottlenecks on happy path, much slower on errors; fits only simple low-error flows.
3. Fairy Tale Saga(seo) (Sync, Eventual, Orchestrated — Table 12-4: Coupling High, Complexity Very low, Resp Medium, Scale High): 'Happy ending' favorite! Drops holistic atomicity (each service owns its own local transaction box, Figure 12-9) while keeping easy sync orchestration.
4. Time Travel Saga(sec) (Sync, Eventual, Choreographed — Table 12-5: Coupling Medium, Complexity Low, Resp Medium, Scale High): Chain of Responsibility / Pipes & Filters with temporally gradual consistency; great on-ramp to Anthology(aec) for high-throughput ingestion/bulk one-way workflows.

The Four Asynchronous Saga Patterns (pp. 340–351, Figures 12-12 to 12-19, Tables 12-6 to 12-9):
5. Fantasy Fiction Saga(aao) (Async, Atomic, Orchestrated — Table 12-6: Coupling High, Complexity High, Resp Low, Scale Low): Usually a misguided attempt to speed up Epic(sao) while keeping atomicity—overlapping async transactions (Alpha, Beta, Gamma depending on pending Alpha!) cause deadlocks and race conditions. Use Parallel(aeo) instead.
6. Horror Story(aac) (Async, Atomic, Choreographed — Table 12-7: Coupling Medium, Complexity Very high, Resp Low, Scale Medium): Worst complexity of all 8! Combines strictest atomicity with async + no mediator, forcing every service to track and unwind out-of-order concurrent Alpha/Beta rollbacks. Classic proof you cannot optimize async + choreography in isolation when entangled with atomicity. Use Anthology(aec) instead.
7. Parallel Saga(aeo) (Async, Eventual, Orchestrated — Table 12-8: Coupling Low, Complexity Low, Resp High, Scale High): Drops both atomicity and synchronicity from Epic(sao) while keeping a mediator for complex workflows—top choice for complex, high-scale workflows, while trading off asynchronous distributed headaches called out on p. 347: timing and synchronization issues, race conditions, deadlocks, and queue reliability.
8. Anthology Saga(aec) (Async, Eventual, Choreographed — Table 12-9: Coupling Very low, Complexity High, Resp High, Scale Very high): Exact opposite of Epic(sao)—lowest coupling and highest scale/elasticity (no speed governors; ideal for Pipes & Filters), but coordination complexity prohibits complex error workflows (may use stamp coupling).

### Principle: Never Pair Distributed Atomicity With Asynchrony (Especially Choreography)
- **Rule:** Evaluate all three entangled dimensions together via Table 12-1: when moving from Epic(sao) toward higher scale, relax Consistency to Eventual (Fairy Tale(seo), Parallel(aeo), or Anthology(aec)) rather than keeping Atomic in Fantasy Fiction(aao) or Horror Story(aac).
- **Rationale:** Adding asynchrony and choreography in isolation boosts throughput, but combining them with global atomic rollback introduces out-of-order concurrent transaction races and deadlocks.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Cites the 1987 ACM saga paper and Chris Richardson's Microservices Patterns (p. 323), reproduces Table 12-1 with alphabetical 3-letter superscripts (p. 324), and defines ISO symbols in Figure 12-1 (p. 325).
- Walks through all 8 patterns with 3D coordinate cubes, isomorphic diagrams, Alpha/Beta/Gamma concurrent failure analyses, and full qualitative ratings across Tables 12-2 through 12-9 (pp. 325–351).

**What we infer:**
- Notice a clean practical short-list across all 8 cells: Fairy Tale(seo) and Parallel(aeo) cover most complex enterprise workflows, Time Travel(sec) and Anthology(aec) cover high-throughput pipelines, and Fantasy Fiction(aao) / Horror Story(aac) are warning beacons.

*The consolidated matrix below reproduces every exact rating from Tables 12-2 through 12-9 (SAHP pp. 329–351).*

### Worked Example (Created): Consolidated 8-Saga Ratings Matrix (Tables 12-1 through 12-9)
- **Scenario:** Comparing all eight dynamic coupling permutations across Coupling, Complexity, Responsiveness/Availability, and Scale/Elasticity.
- **Implementation:** Use this exact lookup table during architecture trade-off reviews to escape monolithic Epic(sao) defaults and avoid Horror Story(aac).

```text
All 8 Transactional Saga Patterns (SAHP Tables 12-1 to 12-9, pp. 324–351):
  Pattern              | Code | Coupling  | Complexity | Resp/Avail | Scale/Elast | Sweet Spot / Warning
  ---------------------+------+-----------+------------+------------+-------------+--------------------------------------
  Epic Saga            | sao  | Very high | Low        | Low        | Very low    | Monolith habit; bottlenecks & undos
  Phone Tag Saga       | sac  | High      | High       | Low        | Low         | Simple atomic flows, rare errors
  Fairy Tale Saga      | seo  | High      | Very low   | Medium     | High        | Popular balanced orchestrated choice
  Time Travel Saga     | sec  | Medium    | Low        | Medium     | High        | Sync high-throughput Pipes & Filters
  Fantasy Fiction Saga | aao  | High      | High       | Low        | Low         | Anti-pattern trap -> use Parallel(aeo)
  Horror Story         | aac  | Medium    | Very high  | Low        | Medium      | Worst complexity -> use Anthology(aec)
  Parallel Saga        | aeo  | Low       | Low        | High       | High        | Top pick: complex + high scale
  Anthology Saga       | aec  | Very low  | High       | High       | Very high   | Max scale simple linear pipelines
```

- **Outcome:** Gives architects an instant 8-row compass showing why relaxing Atomicity unlocks scale without triggering Horror Story complexity.

### How to Apply
1. Classify your workflow's three coordinates (Communication, Consistency, Coordination) using the 3-letter superscript notation.
2. If your design lands on Fantasy Fiction(aao) or Horror Story(aac), stop and challenge whether global atomicity is truly required—switch to Parallel(aeo) or Anthology(aec) whenever eventual consistency is acceptable.
3. For complex workflows needing central error handling, compare Fairy Tale(seo) (simpler sync) vs. Parallel(aeo) (higher async scale).
4. For simple linear high-throughput pipelines, compare Time Travel(sec) (simpler sync) vs. Anthology(aec) (maximum async scale).
- **Where to use:** Designing any multi-service transactional workflow in microservices or event-driven architectures.
- **When NOT to use:** Avoid Epic(sao) when stakeholders merely assume atomicity out of monolithic habit; avoid Fantasy Fiction(aao) and Horror Story(aac) unless extreme domain constraints leave zero alternatives.
- **Verification:** Can every architect on the team name the exact 3-letter saga pattern code ((sao)..(aec)) used by each critical workflow and justify its Table 12-2..12-9 trade-offs?

### Trade-Offs & Common Mistakes
- **Fairy Tale Saga(seo) vs. Parallel Saga(aeo) vs. Anthology Saga(aec)?** Fairy Tale(seo) achieves Very low complexity via synchronous orchestration; Parallel(aeo) adds asynchronous parallelism to lift Responsiveness to High and lower Coupling to Low while keeping orchestration for complex errors; Anthology(aec) maximizes Scale/Elasticity to Very high at the expense of High coordination complexity.
- [Anti-pattern] Stumbling into Horror Story(aac) by bolting async messaging and choreography onto an atomic workflow to chase performance.
- [Anti-pattern] Building Fantasy Fiction(aao) without modeling concurrent overlapping transactions (Alpha, Beta, Gamma).
- [Anti-pattern] Treating a named pattern as proof of solvability ('pattern is recognition of commonality, not solvability', p. 327).

### Links
- [extends] **arch-hard-parts/ch02-discerning-coupling**: Fleshes out Chapter 2's introductory Table 2-1 matrix with full isomorphic diagrams, failure modes, and Tables 12-2..12-9 ratings.
- [connects] **arch-hard-parts/ch15-build-your-own-trade-off-analysis**: Chapter 15 reproduces Parallel Saga's ratings and consolidates all 8 saga patterns into a side-by-side comparison table (Tables 15-1 & 15-2).

- **Search terms:** transactional sagas 1987 ACM Chris Richardson Epic sao Phone Tag sac Fairy Tale seo Time Travel sec Fantasy Fiction aao Horror Story aac Parallel aeo Anthology aec Tables 12-1 to 12-9

---

## §12.2–12.3 · Saga State Machines, Eventual Consistency & Programmatic @Saga Management (pp. 351–358)

> **Plain idea:** Instead of forcing brittle synchronous rollbacks when a non-critical downstream service fails, manage saga state explicitly with a Finite State Machine (FSM): transition to an error state like NO_SURVEY, return OK to the end user immediately, and retry or escalate asynchronously behind the scenes (Table 12-11). And because distributed transactions cannot be 'dropped in' from a framework, document and govern every saga directly in code via @Saga annotations (Java) / [Saga] attributes (C#) plus a lightweight CLI code-walker (sagatool.sh).

State Management vs. Compensating Updates (pp. 351–352, Figure 12-20, Table 12-11): In the Fairy Tale Saga(seo) ticket-completion flow (Figure 12-20), Survey Service is down during step 6. Rather than reverting Ticket Service and throwing an error at the Sysops Expert, Ticket Orchestrator sets saga state to NO_SURVEY, sends OK to the expert (step 7) so they can move to the next job, and asynchronously retries or escalates to an administrator/supervisor if automated repair fails. Trade-offs (Table 12-11): Good responsiveness & less user impact on errors vs. temporary data out-of-sync and eventual-consistency delay.

Saga State Machines (pp. 352–355, Figure 12-21, Table 12-10): Every saga FSM begins with a start state (START) and terminates in an exit state (CLOSED), mapping all 8 states and 9 valid transitions for Sysops Squad's new problem ticket:
- START -> CREATED (verify support plan, validate & insert ticket; errors prevent saga start).
- CREATED -> ASSIGNED (wait in CREATED until an expert is available; sole transition).
- ASSIGNED -> ACCEPTED (route to expert mobile; wait in ASSIGNED until routed & acknowledged; sole transition).
- ACCEPTED -> COMPLETED (expert fixes issue) OR REASSIGN (wrongly assigned / cannot finish).
- REASSIGN -> ASSIGNED (wait in REASSIGN until another expert is assigned; sole transition).
- COMPLETED -> CLOSED (survey sent) OR NO_SURVEY (Survey Service down/error).
- NO_SURVEY -> CLOSED (retry sending survey until succeeded; sole transition).
Translating the diagram into a 3-column transition table (Initiating state, Transition state, Transaction action — Table 12-10) lets developers code orchestrator or choreography handlers mechanically.

Techniques for Managing Sagas in Code (pp. 356–358, Examples 12-1 to 12-3): Distributed transactions cannot be downloaded like ACID transaction managers—they must be designed, coded, and maintained. Authors recommend marker annotations (Java @Saga, Example 12-1) or custom attributes (C# [Saga], Example 12-2) parameterized by a centralized Transaction enum (NEW_TICKET, CANCEL_TICKET, NEW_CUSTOMER, UNSUBSCRIBE, NEW_SUPPORT_CONTRACT). Applied alongside @ServiceEntrypoint on service API classes (Example 12-3: SurveyServiceAPI in NEW_TICKET; TicketServiceAPI in NEW_TICKET & CANCEL_TICKET), teams run a simple CLI code-walker (`./sagatool.sh NEW_TICKET -services` -> Ticket, Assignment, Routing, Survey Services) to discover exact testing and impact scope in real time!

### Principle: Encode Every Saga as an Explicit State Machine and Discoverable Code Metadata
- **Rule:** Model all happy, wait, retry, and error states in an FSM transition table (Table 12-10) and tag every participating service entrypoint with a @Saga / [Saga] metadata annotation scanned by a CLI tool.
- **Rationale:** Explicit FSM states eliminate hidden error limbo while live code annotations keep saga-impact maps perpetually synchronized with reality, unlike stale wiki diagrams.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Illustrates NO_SURVEY eventual-consistency recovery in Figure 12-20 and full FSM (8 states, 9 transitions) in Figure 12-21 & Table 12-10, plus trade-off Table 12-11 (pp. 351–356).
- Provides verbatim Java @Saga (Example 12-1), C# [Saga] (Example 12-2), @ServiceEntrypoint + @Saga usage (Example 12-3), and `./sagatool.sh NEW_TICKET -services` CLI output (pp. 356–358).

**What we infer:**
- Notice a tiny syntax typo in the 1st-edition print of Example 12-3 (p. 357): `@Saga({Transaction.NEW_TICKET,) Transaction.CANCEL_TICKET})` has a stray closing parenthesis after the comma; valid Java is `@Saga({Transaction.NEW_TICKET, Transaction.CANCEL_TICKET})`.

*The code blueprint below reproduces Examples 12-1, 12-2, 12-3, and the sagatool.sh CLI query faithfully from SAHP pp. 356–358.*

### Worked Example (Created): Examples 12-1, 12-2 & 12-3: @Saga Annotations (Java/C#) & sagatool.sh CLI
- **Scenario:** Tracking which distributed services belong to NEW_TICKET and CANCEL_TICKET sagas directly from source code.
- **Implementation:** Define runtime-retained @Saga (Java) or [Saga] (C#) annotations with a shared Transaction enum, annotate @ServiceEntrypoint classes, and scan repos via CLI.

```text
// Example 12-1 (Java, p. 356):
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
public @interface Saga {
  public Transaction[] value();
  public enum Transaction {
    NEW_TICKET, CANCEL_TICKET, NEW_CUSTOMER, UNSUBSCRIBE, NEW_SUPPORT_CONTRACT
  }
}

// Example 12-2 (C#, p. 357):
[AttributeUsage(AttributeTargets.Class)]
class Saga : System.Attribute {
  public Transaction[] transaction;
  public enum Transaction {
    NEW_TICKET, CANCEL_TICKET, NEW_CUSTOMER, UNSUBSCRIBE, NEW_SUPPORT_CONTRACT
  };
}

// Example 12-3 (Java usage, p. 357):
@ServiceEntrypoint
@Saga(Transaction.NEW_TICKET)
public class SurveyServiceAPI { ... }

@ServiceEntrypoint
@Saga({Transaction.NEW_TICKET, Transaction.CANCEL_TICKET})
public class TicketServiceAPI { ... }

# Real-time CLI discovery (p. 358):
$ ./sagatool.sh NEW_TICKET -services
-> Ticket Service
-> Assignment Service
-> Routing Service
-> Survey Service
```

- **Outcome:** Gives developers, architects, and analysts instant blast-radius and testing-scope visibility for every distributed saga.

### How to Apply
1. Draw the complete saga state diagram (start, happy, wait, retry, error, terminal states) and write its 3-column transition table (Table 12-10).
2. Separate non-critical downstream failures (like Survey delivery) into recoverable eventual-consistency states (NO_SURVEY) with async retry + human escalation.
3. Add @Saga / [Saga] annotations paired with @ServiceEntrypoint (from Chapter 8) and ship a CLI scanner to query saga participants before modifying any contract.
- **Where to use:** Every distributed architecture managing multi-service workflows across independent codebases.
- **When NOT to use:** Do not leave saga transitions undocumented in ad-hoc if/else flags across scattered services.
- **Verification:** Can a developer run one CLI command to list every service participating in a given saga and verify every error state has an automated retry + manual fallback path?

### Trade-Offs & Common Mistakes
- **State Management + Eventual Consistency (Table 12-11) vs. Atomic Compensating Updates (Table 12-12)?** State management gives fast end-user responsiveness and insulates users from downstream outages while accepting temporary data drift; atomic compensating updates aim to restore all data to prior state and support restarts, at the severe cost of no isolation, irreversible side effects, compensation failures, and slow user error waits.
- [Anti-pattern] Assuming distributed transactions can be 'dropped in' via an off-the-shelf framework like a monolithic ACID transaction manager.
- [Anti-pattern] Relying on manually maintained Confluence pages instead of code-derived @Saga metadata to track saga participants.

### Links
- [connects] **arch-hard-parts/ch08-reuse-patterns**: Builds directly on Chapter 8's replicated @ServiceEntrypoint marker annotation (Examples 8-1 & 8-2) by pairing it with @Saga for real-time saga discovery.
- [extends] **arch-hard-parts/ch09-data-ownership-and-distributed-transactions**: Formalizes Chapter 9's BASE eventual-consistency discussion into finite state machines and programmatic saga governance.

- **Search terms:** saga state machine finite state machine NO_SURVEY START CREATED ASSIGNED ACCEPTED REASSIGN COMPLETED CLOSED Table 12-10 Table 12-11 @Saga annotation Example 12-1 12-2 12-3 sagatool.sh

---

## §12.4 · Sysops Squad Saga: Side Effects, Compensation Failures & 'Starbucks Does Not Use Two-Phase Commit' (pp. 358–364)

> **Plain idea:** Walking through Sysops Squad's 9-step ticket completion as an Epic Saga(sao) exposes four lethal cracks in atomic compensating transactions: (1) semantic coupling of the expert to unrelated Survey outages, (2) lack of isolation causing irreversible downstream side effects (Analytics already processed the ticket—'turtles all the way down'), (3) compensating updates themselves failing (leaving the ticket stuck 'complete'), and (4) lock-vs-no-lock concurrency dilemmas. As Gregor Hohpe observed in 'Starbucks Does Not Use Two-Phase Commit', much of the real world runs on eventual consistency and state management (Fairy Tale(seo) or Parallel(aeo)).

Sysops Squad Saga (Tuesday, April 5, 09:44, pp. 358–364): Logan walks Addison and Austen through marking a ticket 'complete' as an Epic Saga(sao) across 9 numbered steps (Figure 12-22): (1) Expert marks complete -> Ticket Orchestrator; (2–3) Ticket Service updates DB to 'complete' & commits; (4–5) Ticket Service asynchronously pushes repair/wait metrics to Analytics Service; (6–8) Orchestrator synchronously calls Survey Service -> inserts survey & emails customer; (9) Orchestrator replies OK so expert can pick the next ticket.

Four Fatal Flaws Exposed When Survey Fails (Figures 12-23 & 12-24, Table 12-12):
1. Unnecessary End-User Semantic Coupling (p. 360): Returning ERROR to the expert because Survey is down forces the field technician to worry about a customer email instead of moving to the next repair job—merely mimicking an arbitrary monolithic transaction boundary.
2. Lack of Isolation & Irreversible Side Effects (Figure 12-23, pp. 360–361): When step 7/8 reverts Ticket from 'completed' back to 'in-progress', Analytics Service (step 5) ALREADY consumed and processed the completion metrics! Sending an 'ignore prior event' pump message adds complex timing code and may fail to undo further downstream analytical actions—'turtles all the way down.'
3. Compensation Failures (Figure 12-24, pp. 361–362): Architects assume undo always works—yet if step 8's compensating update fails inside Ticket Service, the ticket stays 'complete' while the orchestrator has no safe answer ('?') for the expert (retrying 'mark complete' now triggers 'Ticket already marked as complete'!).
4. Poor Responsiveness & Locking Dilemma (pp. 362–363): End users must wait through all undo steps before seeing an error; meanwhile, locking participating services during a saga preserves isolation but destroys scalability, while NOT locking exposes concurrent requests to uncommitted intermediate state.

Philosophical Conclusion — Gregor Hohpe's 'Starbucks Does Not Use Two-Phase Commit' (pp. 363–364): Transactions force participants to freeze their worlds and synchronize—overused in monoliths simply because relational DBs made them cheap. For Sysops Squad ticket completion, Logan recommends Fairy Tale Saga(seo) or Parallel Saga(aeo) using asynchronous eventual consistency and state management (Table 12-11) over Epic Saga(sao) compensating updates (Table 12-12).

### Principle: Prefer Eventual-Consistency State Management Over Atomic Distributed Compensations
- **Rule:** Challenge every inherited monolithic transaction boundary: whenever downstream work (like customer surveys) is not semantically coupled to the user's action, use Fairy Tale(seo) or Parallel(aeo) state management instead of Epic(sao) compensating rollbacks.
- **Rationale:** Compensating updates cannot recreate ACID isolation, trigger cascading side effects, and can fail mid-rollback—making eventual-consistency state machines far more resilient and responsive.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Walks through all 9 numbered Epic Saga steps (Fig. 12-22), Analytics side effect on compensation (Fig. 12-23, 'turtles all the way down'), compensation failure dilemma (Fig. 12-24), Table 12-12, lock-vs-no-lock trade-off, and Gregor Hohpe's 'Starbucks Does Not Use Two-Phase Commit' recommending Fairy Tale(seo) or Parallel(aeo) (pp. 358–364).

**What we infer:**
- Logan's remark ('If developers are confused, there may be a good reason', p. 362) is a valuable architectural heuristic: developer confusion over edge-case error responses often exposes a flawed transaction boundary.

*The failure-mode audit below maps directly to SAHP Figures 12-22 through 12-24 and Table 12-12 (pp. 359–364).*

### Worked Example (Created): Diagnosing Sysops Squad Ticket Completion: Epic(sao) Failures vs. Fairy Tale/Parallel Fix
- **Scenario:** Survey Service is unavailable while a Sysops Squad technician clicks 'Complete' on their mobile app.
- **Implementation:** Trace all four failure points of Epic(sao) (Table 12-12) and replace with Fairy Tale(seo) / Parallel(aeo) state management (NO_SURVEY).

```text
Sysops Squad Ticket Completion Audit (SAHP Figs. 12-22..12-24, Table 12-12):
  Failure Mode             | What Happens in Epic Saga(sao)             | Fix in Fairy Tale(seo) / Parallel(aeo)
  -------------------------+--------------------------------------------+---------------------------------------
  1. Semantic coupling     | Expert gets ERROR over missing survey      | Expert gets OK (step 7, Fig 12-20)
  2. No isolation          | Analytics(5) already processed metrics!    | No rollback needed; ticket stays done
  3. Compensation fails    | Step 8 undo fails -> '?' stuck 'complete'  | State = NO_SURVEY -> async retry/ops
  4. Responsiveness & lock | User waits for full undo; lock kills scale | Fast response; zero distributed locks
```

- **Outcome:** Demonstrates concretely why 'Starbucks Does Not Use Two-Phase Commit' applies directly to real-world microservice workflows.

### How to Apply
1. Audit every proposed atomic distributed transaction for asynchronous side effects (analytics pumps, emails, webhooks) that cannot be cleanly undone.
2. Ask: 'Should the end user actually fail their task if this downstream step is temporarily unavailable?'—if no, decouple it via an eventual-consistency FSM state.
3. Never design compensating transactions without explicitly modeling what happens when the compensating call ITSELF fails.
- **Where to use:** Architecture reviews challenging legacy monolithic transaction boundaries during microservices design.
- **When NOT to use:** Only use atomic compensating updates when business/regulatory invariants truly require rolling back every participant AND all side effects can be deferred or reversed.
- **Verification:** Have you tested both (a) downstream side effects during rollback and (b) failure of the compensating update itself?

### Trade-Offs & Common Mistakes
- **Locking Participating Services During a Saga vs. Non-Locking Eventual State?** Locking participating services during an active saga preserves strict transactional validity at the cost of destroying throughput and scalability; non-locking eventual consistency preserves scale and responsiveness while requiring explicit state handling for concurrent requests.
- [Anti-pattern] Copying a monolithic database transaction boundary blindly into an Epic Saga(sao) across microservices.
- [Anti-pattern] Assuming compensating updates cannot fail or ignoring async side effects emitted before rollback.

### Links
- [extends] **arch-hard-parts/ch09-data-ownership-and-distributed-transactions**: Completes the story opened in Chapter 9's Orchestrated Request-Based failure diagram (Figure 9-19) with concrete side-effect and compensation-failure mechanics.
- [connects] **arch-hard-parts/ch13-contracts**: With workflows (Ch. 11) and sagas (Ch. 12) designed, Chapter 13 tackles the Contracts governing communication across every saga edge.

- **Search terms:** Sysops Squad Epic Saga compensating updates side effects Analytics Service turtles all the way down compensation failure lock Table 12-12 Gregor Hohpe Starbucks Does Not Use Two-Phase Commit

---

## All 24 Inspected Figures (Original Redraws)

### Figure 12-1 (p. 325, PDF 343) — Legend for ISO Architecture Interaction Diagrams
- **What it shows:** Defines the 9 standard visual primitives used across all 8 saga patterns: transaction boundary, domain service, mediator service, error red X, async/sync one-way, sync two-way, sync compensation, and async compensation.
- **How to read:** Keep this legend handy to distinguish single-box atomic sagas from per-service eventual sagas and solid sync arrows from dashed async arrows.
- **Key insight:** Standardized isomorphic notation makes structural coupling differences among all 8 saga permutations visually obvious at a glance.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-1.svg

```text
[Dashed Box=Tx Boundary] [Domain Svc] [Mediator Svc] [X=Error] [dotted=Async] [solid=Sync] [red=Compensation]
```

### Figure 12-2 (p. 326, PDF 344) — Epic Saga(sao) — Dynamic Coupling Coordinates
- **What it shows:** Places the orange orb at the (Sync, Atomic, Orchestrated) origin corner closest to a traditional monolith.
- **How to read:** Read all three sliders at their tightest left poles: Sync, Atomic, Orchestrated.
- **Key insight:** Most tightly coupled of all 8 patterns (Table 12-2: Coupling Very high, Scale Very low), yet popular purely out of monolithic habit.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-2.svg

```text
Cube vertex: (Sync, Atomic, Orchestrated)
```

### Figure 12-3 (p. 326, PDF 344) — Epic Saga(sao) — Isomorphic Communication Diagram
- **What it shows:** Mediator sits inside one unified transaction boundary calling three domain services synchronously; an error triggers rollback.
- **How to read:** Notice the single outer dashed rectangle enclosing the mediator and all three domain services.
- **Key insight:** Either all three calls succeed or none do—mimicking monolith ACID at severe operational cost.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-3.svg

```text
[Tx: Mediator <--> {Svc1, Svc2(X), Svc3}]
```

### Figure 12-4 (p. 327, PDF 345) — Successful Orchestrated Epic Saga(sao)
- **What it shows:** Happy-path orchestrated compensating transaction where all three domain services complete cleanly.
- **How to read:** Follow green two-way synchronous arrows from mediator to all three services inside the single transaction box.
- **Key insight:** Happy paths hide the brutal complexity of compensating rollbacks.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-4.svg

```text
[Tx: Mediator <==OK==> {Svc1, Svc2, Svc3}]
```

### Figure 12-5 (p. 328, PDF 346) — Epic Saga(sao) Failure & Compensating Requests
- **What it shows:** Third service fails (red X), forcing the mediator to issue synchronous red compensating undo requests to the first two services.
- **How to read:** Trace the red X on the bottom branch triggering red solid undo arrows to the top and right services.
- **Key insight:** Compensating updates add undo complexity, suffer lack of isolation (side effects), and can themselves fail.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-5.svg

```text
Svc3(Error X) -> Mediator --sync undo--> Svc1 & Svc2
```

### Figure 12-6 (p. 330, PDF 348) — Phone Tag Saga(sac) — Dynamic Coupling Coordinates
- **What it shows:** Shifts Coordination from Orchestrated to Choreography while keeping Communication=Sync and Consistency=Atomic.
- **How to read:** See the Coordination slider moved right while Sync and Atomic remain left.
- **Key insight:** Named after the children's game Telephone; eliminates mediator choke point but shifts workflow complexity into every peer.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-6.svg

```text
Cube vertex: (Sync, Atomic, Choreographed)
```

### Figure 12-7 (p. 331, PDF 349) — Phone Tag Saga(sac) — Isomorphic Communication Diagram
- **What it shows:** Single atomic boundary with no mediator: services chain synchronously and unwind red compensating calls backward on failure.
- **How to read:** Trace blue forward calls (top->right->bottom) and red compensating unwind arrows back from the red-X service.
- **Key insight:** Works only for simple workflows with rare errors—otherwise the Front Controller becomes as complex as a mediator.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-7.svg

```text
[Tx: Svc1 -> Svc2 -> Svc3(X) --undo--> Svc2 & Svc1]
```

### Figure 12-8 (p. 334, PDF 352) — Fairy Tale Saga(seo) — Dynamic Coupling Coordinates
- **What it shows:** Relaxes Consistency from Atomic to Eventual while keeping Communication=Sync and Coordination=Orchestrated.
- **How to read:** Notice the Consistency slider moved right to Eventual.
- **Key insight:** A 'happy ending' balance (Table 12-4: Complexity Very low, Scale High): removes distributed atomicity while keeping easy sync orchestration.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-8.svg

```text
Cube vertex: (Sync, Eventual, Orchestrated)
```

### Figure 12-9 (p. 335, PDF 353) — Fairy Tale Saga(seo) — Isomorphic Interaction
- **What it shows:** Each domain service owns its OWN dashed transaction boundary; mediator orchestrates sync calls and eventual compensations outside a global tx.
- **How to read:** Compare with Fig. 12-5: three separate dashed boxes replace the single outer transaction rectangle.
- **Key insight:** Dropping holistic transactions unlocks independent service scaling and dramatically lowers design complexity.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-9.svg

```text
Mediator <--> [Tx: Svc1], [Tx: Svc2], [Tx: Svc3] (separate local ACID boundaries)
```

### Figure 12-10 (p. 337, PDF 355) — Time Travel Saga(sec) — Dynamic Coupling Coordinates
- **What it shows:** Combines Sync communication with two decoupling poles: Eventual consistency and Choreographed coordination.
- **How to read:** See Consistency=Eventual and Coordination=Choreography moved right while Communication stays Sync.
- **Key insight:** Serves as a simpler synchronous on-ramp to Anthology Saga(aec) for high-throughput one-way pipelines (Pipes & Filters).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-10.svg

```text
Cube vertex: (Sync, Eventual, Choreographed)
```

### Figure 12-11 (p. 337, PDF 355) — Time Travel Saga(sec) — Isomorphic Interaction
- **What it shows:** Three independently transactional services chained synchronously without an orchestrator.
- **How to read:** Follow solid one-way arrows hopping across three separate dashed service transaction boxes.
- **Key insight:** State converges gradually over time ('Time Travel'); great for ingestion/bulk pipelines, tough for complex error handling.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-11.svg

```text
[Tx: Svc1] --sync--> [Tx: Svc2] --sync--> [Tx: Svc3]
```

### Figure 12-12 (p. 340, PDF 358) — Fantasy Fiction Saga(aao) — Dynamic Coupling Coordinates
- **What it shows:** Combines Asynchronous communication with Atomic consistency and Orchestrated coordination.
- **How to read:** Notice Communication moved up/right to Async while Atomic and Orchestrated remain left.
- **Key insight:** Usually a misguided attempt to speed up Epic Saga(sao) without dropping atomicity—Parallel Saga(aeo) is almost always superior.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-12.svg

```text
Cube vertex: (Async, Atomic, Orchestrated)
```

### Figure 12-13 (p. 341, PDF 359) — Fantasy Fiction Saga(aao) — Isomorphic Interaction
- **What it shows:** Single outer atomic transaction box with asynchronous dotted calls and async red compensations—exposing concurrent Alpha/Beta/Gamma race conditions.
- **How to read:** Notice dashed async arrows trapped inside a single outer atomic transaction boundary.
- **Key insight:** Async breaks serial ordering assumptions, creating deadlocks, race conditions, and complex pending-transaction tracking in the mediator.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-13.svg

```text
[Tx: Mediator --async--> {Svc1, Svc2, Svc3(X)} + async red compensations]
```

### Figure 12-14 (p. 343, PDF 361) — Horror Story(aac) — Dynamic Coupling Coordinates
- **What it shows:** Combines Atomic consistency with the two loosest poles: Asynchronous communication and Choreographed coordination.
- **How to read:** Observe Async + Choreography paired awkwardly with Atomic consistency.
- **Key insight:** The textbook anti-pattern Austen stumbled into (p. 323): Complexity = Very high (worst of all 8); switch to Anthology Saga(aec) instead.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-14.svg

```text
Cube vertex: (Async, Atomic, Choreographed)
```

### Figure 12-15 (p. 344, PDF 362) — Horror Story(aac) — Isomorphic Interaction
- **What it shows:** Single atomic boundary with NO mediator and async dotted calls + out-of-order async red compensation chatter between peers.
- **How to read:** Trace dotted blue forward calls and dotted red backward compensations inside one atomic box with no mediator.
- **Key insight:** Illustrates entangled dimensions: adding async + choreography to an Epic Saga in isolation destroys simplicity instead of helping.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-15.svg

```text
[Tx: Svc1 --async--> Svc2 --async--> Svc3(X) --async undo--> Svc2 --async undo--> Svc1]
```

### Figure 12-16 (p. 346, PDF 364) — Parallel Saga(aeo) — Dynamic Coupling Coordinates
- **What it shows:** Combines Asynchronous communication and Eventual consistency with Orchestrated coordination.
- **How to read:** See Communication=Async and Consistency=Eventual right, while Coordination stays Orchestrated.
- **Key insight:** Sweet spot for complex high-scale workflows (Table 12-8: Coupling Low, Complexity Low, Responsiveness High, Scale High).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-16.svg

```text
Cube vertex: (Async, Eventual, Orchestrated)
```

### Figure 12-17 (p. 347, PDF 365) — Parallel Saga(aeo) — Isomorphic Interaction
- **What it shows:** Mediator dispatches parallel asynchronous messages to three independently transactional domain services.
- **How to read:** Notice green dotted async arrows fanning out from mediator to three separate dashed transaction boundaries.
- **Key insight:** Each service scales independently around its own domain footprint while the mediator centralizes async retries and error remediation.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-17.svg

```text
Mediator --async parallel--> [Tx: Svc1], [Tx: Svc2], [Tx: Svc3]
```

### Figure 12-18 (p. 349, PDF 367) — Anthology Saga(aec) — Dynamic Coupling Coordinates
- **What it shows:** Exact opposite extreme of Epic Saga(sao): Asynchronous communication, Eventual consistency, Choreographed coordination.
- **How to read:** All three sliders sit at their loosest right-hand poles.
- **Key insight:** Lowest coupling and highest scale/elasticity (Table 12-9: Coupling Very low, Scale Very high)—ideal for simple high-throughput pipelines, prohibitive for complex error coordination.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-18.svg

```text
Cube vertex: (Async, Eventual, Choreographed)
```

### Figure 12-19 (p. 350, PDF 368) — Anthology Saga(aec) — Isomorphic Interaction
- **What it shows:** Three independently transactional services passing asynchronous messages with zero mediator.
- **How to read:** Follow dotted async arrows hopping across three separate dashed service boxes with no orchestrator.
- **Key insight:** Removes every choke point (ideal for Pipes & Filters); can pair with Stamp Coupling (Ch. 13) to propagate context.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-19.svg

```text
[Tx: Svc1] --async--> [Tx: Svc2] --async--> [Tx: Svc3]
```

### Figure 12-20 (p. 352, PDF 370) — Fairy Tale Saga(seo): State Management (NO_SURVEY)
- **What it shows:** When Survey Service fails at step 6, Ticket Orchestrator sets saga state to NO_SURVEY (try later) and returns OK (step 7) to the Expert mobile device while retrying asynchronously.
- **How to read:** Follow steps 1–7: Expert gets immediate OK despite the red X on Survey Service.
- **Key insight:** Managing state + eventual consistency decouples end-user responsiveness from non-critical downstream outages.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-20.svg

```text
1.Complete -> 2/3.Ticket OK -> 4/5.Analytics -> 6.Survey(X) -> State=NO_SURVEY -> 7.OK to Expert
```

### Figure 12-21 (p. 353, PDF 371) — Saga State Machine for Creating a New Problem Ticket
- **What it shows:** Complete finite state machine with 8 states (START, CREATED, ASSIGNED, ACCEPTED, REASSIGN, COMPLETED, NO_SURVEY, CLOSED) and all 9 labeled transitions matching Table 12-10.
- **How to read:** Follow the main vertical happy path down from START to CLOSED, plus the amber REASSIGN loop and red/green NO_SURVEY recovery branch on the left.
- **Key insight:** A saga state machine makes every valid path and error recovery state explicit, auditable, and directly translatable to Table 12-10 code.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-21.svg

```text
START->CREATED->ASSIGNED<->REASSIGN<-ACCEPTED->COMPLETED->(CLOSED | NO_SURVEY->CLOSED)
```

### Figure 12-22 (p. 359, PDF 377) — Sysops Squad Epic Saga(sao): Synchronous Atomic Completion
- **What it shows:** Illustrates all 9 numbered steps of completing a ticket synchronously across Ticket Orchestrator, Ticket Service, Analytics queue/Service, and Survey Service.
- **How to read:** Trace numbered circles 1 through 9 from Expert mobile device to Ticket (2–3), async Analytics (4–5), Survey (6–8), and final OK (9).
- **Key insight:** Forces the Sysops Expert to wait synchronously until customer survey email delivery succeeds before picking up the next ticket.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-22.svg

```text
1.Complete->2/3.Ticket->4/5.Analytics->6/7/8.Survey->9.OK
```

### Figure 12-23 (p. 361, PDF 379) — Epic Saga(sao) Compensation & Analytics Side Effect
- **What it shows:** Survey Service fails at step 6 -> step 7/8 compensating update reverts Ticket to 'in-progress' and returns ERROR (9) -> BUT Analytics Service (5) already processed the ticket metrics!
- **How to read:** Spot the red '!' beside Analytics Service highlighting the irreversible side effect caused by lack of distributed isolation.
- **Key insight:** Distributed transactions lack isolation—compensating updates leave downstream side effects ('turtles all the way down') and semantically couple end users to unrelated failures.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-23.svg

```text
Survey(X) -> 7/8.Revert Ticket + 9.ERROR -> BUT Analytics(5!) already processed stale completion!
```

### Figure 12-24 (p. 362, PDF 380) — Epic Saga(sao): Compensation Failure Dilemma
- **What it shows:** Compensating update at step 7 fails inside Ticket Service at step 8 ('!'), leaving the ticket marked 'complete' and leaving the Orchestrator with '?' on what to tell the Expert at step 9.
- **How to read:** Follow red '!' at step 8 and red '?' at step 9 returning to the Expert mobile device.
- **Key insight:** Never assume compensating updates always succeed—Fairy Tale(seo) or Parallel(aeo) with state management avoids exposing compensation failures to end users.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-12-24.svg

```text
Survey(X) -> 7.Compensate -> 8.Ticket Error(!) -> 9.'?' to Expert (Ticket stuck 'complete')
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] Temporal Server v1.33.0 (Dec 2026): Event-Sourced Durable Execution Eliminates Hand-Rolled Saga State Stores & Retry Plumbing (2026-12-17)
- **Primary source:** https://github.com/temporalio/temporal/releases/tag/v1.33.0 (Temporal Technologies & Temporal Open-Source Maintainers · Temporal Official GitHub Release v1.33.0)
- **What changed:** By late 2026 (Temporal Server v1.33.0), durable execution engines became the mainstream runtime for orchestrated sagas. Rather than hand-coding custom mediator state tables, timers, dead-letter queues, and compensating rollback coordinators (as illustrated in Chapter 12's Epic/Fairy Tale/Parallel Saga patterns and Table 12-10 FSM), Temporal persists every workflow step in an event history so orchestrators survive process crashes, automatically replay state, execute bounded retries with backoff, and run registered compensating activities deterministically.
- **Relation to Ch. 5:** Updates Chapters 11 and 12: confirms the authors' core insight that orchestrated state management beats fragile ad hoc compensating updates, while dramatically lowering the implementation complexity of Parallel Saga(aeo) and Fairy Tale Saga(seo) orchestrators through durable execution.
- **Engineering takeaway:** Before hand-building a custom saga orchestrator database, retry daemon, and state-transition engine for complex distributed workflows, evaluate a durable execution platform like Temporal—while still keeping compensating actions idempotent and explicit.
