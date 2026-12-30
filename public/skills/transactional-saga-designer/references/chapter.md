# Reference Chapters for `transactional-saga-designer`

## Ch. 12: Transactional Sagas

- **Book:** Software Architecture: The Hard Parts (SAHP)
- **Part:** II · Putting Things Back Together
- **Pages:** pp. 323–364 (PDF pp. 341–382)
- **Focus:** Eight Transactional Saga Patterns
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts#transactional-sagas

> **Core idea:** Crossing Communication (Sync/Async), Consistency (Atomic/Eventual), and Coordination (Orchestrated/Choreographed) yields eight distinct Transactional Saga patterns—ranging from maximally coupled Epic Saga(sao) to anti-pattern Horror Story(aac) to scalable sweet spots Fairy Tale(seo), Parallel(aeo), and Anthology(aec). Because compensating transactions lack isolation, trigger side effects, and can fail mid-rollback, finite state machines with eventual consistency often beat distributed atomicity.

### Section-by-Section Map

- **12.1 · Synchronous Sagas: Epic(sao), Phone Tag(sac), Fairy Tale(seo), Time Travel(sec):** The four synchronous sagas trade coordination and atomicity: (1) Epic Saga(sao) (Sync, Atomic, Orchestrated) mimics monoliths using compensating transactions—very high coupling, low complexity, low responsiveness, very low scale; (2) Phone Tag Saga(sac) (Sync, Atomic, Choreographed) removes the mediator like the children's Telephone game, forcing a front controller and chain-unwinding rollbacks—high coupling & high complexity, suitable only for simple workflows; (3) Fairy Tale Saga(seo) (Sync, Eventual, Orchestrated) drops global atomicity so each service owns local transactions while the mediator handles eventual errors—high coupling, very low complexity, medium responsiveness, high scale (a very popular pragmatic sweet spot); (4) Time Travel Saga(sec) (Sync, Eventual, Choreographed) behaves like Pipes-and-Filters/Chain of Responsibility with gradual temporal consistency—medium coupling, low complexity, high scale, great on-ramp to Anthology.
  - Dropping global atomicity (Epic -> Fairy Tale) slashes complexity and boosts scale dramatically.
  - A pattern's existence proves commonality, NOT that it is a clean solution—distributed atomicity always hurts scale.
  - Superscripts encode the 3 dimensions alphabetically: (s/a) Communication, (a/e) Consistency, (o/c) Coordination.
- **12.2 · Asynchronous Sagas: Fantasy Fiction(aao), Horror Story(aac), Parallel(aeo), Anthology(aec):** Adding asynchronicity unlocks parallelism—but clashes violently with atomicity: (5) Fantasy Fiction Saga(aao) (Async, Atomic, Orchestrated) attempts to speed up Epic Saga via async calls while keeping atomicity, causing pending-state tracking nightmares, deadlocks, and out-of-order race conditions (high coupling/complexity, low scale); (6) Horror Story(aac) (Async, Atomic, Choreographed) is the ultimate anti-pattern—combining strict atomicity with zero mediator and async out-of-order messages yields very high complexity and massive error chatter; (7) Parallel Saga(aeo) (Async, Eventual, Orchestrated) is the high-scale complex-workflow champion—low coupling, low complexity, high responsiveness, high scale; (8) Anthology Saga(aec) (Async, Eventual, Choreographed) is the opposite extreme of Epic—very low coupling, very high scale/elasticity, high complexity on errors, ideal for high-throughput linear pipelines.
  - Never combine Asynchronous + Atomic unless forced—Fantasy Fiction(aao) and Horror Story(aac) invite race conditions and rollback chaos.
  - Parallel Saga(aeo) is the go-to pattern for complex workflows needing high scalability and responsiveness.
  - Anthology Saga(aec) delivers peak scalability/elasticity for simple high-throughput pipelines.
- **12.3 · Saga State Machines & Programmatic Saga Tracking (@Saga Annotations):** Rather than rolling back synchronously while users wait, eventual-consistency sagas (Fairy Tale / Parallel) model explicit Finite State Machines (Figure 12-21 & Table 12-10: START -> CREATED -> ASSIGNED -> ACCEPTED -> COMPLETED/REASSIGN -> CLOSED/NO_SURVEY). If Survey Service is down when an expert completes a ticket, the orchestrator transitions to NO_SURVEY, immediately lets the expert move on, and retries asynchronously behind the scenes. To govern which services participate in which sagas (impact/testing scope), mark service entrypoints with custom metadata annotations (@Saga(Transaction.NEW_TICKET) in Java/C#) and query them via a lightweight CLI walker (sagatool.sh).
  - Explicit state transition tables (Initiating State -> Transition State -> Action) prevent missed edge cases in distributed sagas.
  - Error states like NO_SURVEY decouple end-user workflows from non-critical downstream outages.
  - Metadata annotations (@Saga) + code walkers make cross-service saga blast radius discoverable in seconds.
- **12.4 · Sysops Squad Saga: Why Compensating Updates Fail (Side Effects, Lock Dilemma & Starbucks):** Walking through marking a ticket complete in an Epic Saga(sao) reveals four brutal flaws of atomic compensating updates: (1) Lack of isolation causes irreversible side effects—Ticket Service already pushed completion metrics to Analytics Service before Survey Service failed (Fig 12-23: 'turtles all the way down'); (2) Compensation itself can fail (Fig 12-24), leaving Ticket stuck in 'completed' so retries fail with 'already completed'; (3) End users block waiting for rollbacks and are semantically coupled to irrelevant steps (why should an expert care if an email survey failed?); (4) Locking participants during flight destroys scale. Quoting Gregor Hohpe's 'Starbucks Does Not Use Two-Phase Commit,' Logan recommends replacing Epic Saga with Fairy Tale(seo) or Parallel(aeo) + state management.
  - Always challenge business assumptions about 'atomic everything'—real-world businesses (like Starbucks) rely on eventual consistency and corrective actions.
  - Compensating updates are NOT true rollbacks: side effects already leaked to downstream consumers cannot simply vanish.

### Theoretical Foundation

The classic 1987 Saga paper (and Chris Richardson's microservices adaptation) presented sagas as local transaction chains undone by compensating updates on failure. Ford, Richards, Sadalage, and Dehghani show that this 'Epic Saga(sao)' is merely one corner of an eight-pattern 3D space formed by crossing Communication (Sync/Async), Consistency (Atomic/Eventual), and Coordination (Orchestrated/Choreographed). Naming all eight patterns with alphabetical superscripts—Epic(sao), Phone Tag(sac), Fairy Tale(seo), Time Travel(sec), Fantasy Fiction(aao), Horror Story(aac), Parallel(aeo), and Anthology(aec)—reveals a stark structural law: trying to combine Asynchronous communication with Atomic consistency (Fantasy Fiction and Horror Story) produces catastrophic race conditions, pending-state explosions, and rollback chaos.

Even synchronous Epic Sagas suffer deep cracks in production because distributed sagas lack ACID isolation. Once Service A commits locally and emits downstream events (e.g., to Analytics), a subsequent failure in Service B triggers a compensating update that cannot erase side effects already processed elsewhere—and the compensating update itself may fail, leaving both state and user experience corrupted. Locking services across network calls restores isolation only by obliterating scalability and availability.

Therefore, modern distributed architects strongly favor eventual-consistency sagas—specifically Fairy Tale(seo) (simpler synchronous orchestration), Parallel(aeo) (scalable asynchronous orchestration), or Anthology(aec) (ultra-scalable linear choreography)—paired with explicit Finite State Machines (handling error states like NO_SURVEY asynchronously behind the scenes) and code-level @Saga metadata annotations to govern cross-service impact.

### Principles & Heuristics

- **Avoid Async + Atomic Combinations (Horror Story & Fantasy Fiction):** Whenever you move a saga to asynchronous communication for performance/scale, relax atomic consistency to eventual consistency (Parallel or Anthology) rather than forcing distributed atomicity. *(Combining async out-of-order execution with atomic rollbacks introduces deadlocks, concurrent pending-state explosions, and extreme complexity.)*
- **Prefer State-Machine Forward Recovery Over Synchronous Compensating Rollbacks:** Model explicit intermediate and error states (e.g., NO_SURVEY, REASSIGN) in a saga state machine and repair non-critical failures asynchronously instead of rolling back already-valid user work. *(Eliminates side-effect rollback bugs, failed compensations, and user-blocking delays on peripheral failures.)*

### Inspected Diagrams & Visual Models

#### Figure 12-16 (p. 364) — Parallel Saga(aeo) in the 3D Dynamic Coupling Cube

- **What it shows:** Shows the three dimension sliders at the top (Communication=Async, Consistency=Eventual, Coordination=Orchestrated) and plots the orange sphere in the top-back-right corner of the 3D dynamic coupling cube (PDF p. 364)—maximizing responsiveness and scale while retaining mediator-led control.
- **Key insight:** Parallel Saga(aeo) relaxes the two heaviest speed governors (synchronicity and global atomicity) while keeping an orchestrator to tame complex error handling.

```text
  Sliders: Comm [=====>|Async]   Consist [=====>|Eventual]   Coord [Orch|<=====]

              Async ^
                    |        +-----------------(*) Parallel Saga (aeo)
                    |       /|                 /|
                    |      +------------------+ |
                    |      | |                | |
               Sync +------|-+----------------+--> Eventual
                   / Atomic|                  |
                  /        +------------------+
        Choreo  v
  Ratings: Coupling=Low | Complexity=Low | Responsiveness=High | Scale=High
```

#### Figure 12-21 (p. 371) — Saga Finite State Machine for Problem Ticket Lifecycle

- **What it shows:** A directed state-transition diagram (PDF p. 371) tracing START -> CREATED -> ASSIGNED -> ACCEPTED, branching from ACCEPTED to either REASSIGN (looping back to ASSIGNED) or COMPLETED, and branching from COMPLETED to either CLOSED or NO_SURVEY (which retries asynchronously until reaching CLOSED).
- **Key insight:** Explicitly modeling error states (REASSIGN, NO_SURVEY) lets the orchestrator keep forward progress and responsiveness without brittle compensating rollbacks.

```text
  (START) --> [CREATED] --> [ASSIGNED] <--------+
                                |               |
                                v               |
                            [ACCEPTED] --> [REASSIGN]
                                |
                                v
                            [COMPLETED] --> [NO_SURVEY] (async retry)
                                |               |
                                +-------+-------+
                                        v
                                    (CLOSED)
```

### Worked Practical Examples

#### Saga State Table + @Saga Metadata Annotation for Impact Discovery

- **Scenario:** Multiple teams maintain services participating in overlapping Sysops Squad sagas (NEW_TICKET, CANCEL_TICKET, UNSUBSCRIBE) and need deterministic state transitions plus fast blast-radius discovery before changing a service.
- **Implementation:** Implement the ticket workflow as a Fairy Tale / Parallel Saga backed by an explicit state transition table (Table 12-10), annotate every participating service entrypoint with @Saga (Examples 12-1 & 12-3), and run a CI/CLI code-walker (`sagatool.sh NEW_TICKET -services`) to list all affected services.

```text
// Example 12-1 & 12-3: Declarative Saga Membership Annotations (Java)
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
public @interface Saga {
  Transaction[] value();
  enum Transaction { NEW_TICKET, CANCEL_TICKET, NEW_CUSTOMER, UNSUBSCRIBE }
}

@ServiceEntrypoint
@Saga({ Transaction.NEW_TICKET, Transaction.CANCEL_TICKET })
public class TicketServiceAPI { /* ... */ }

@ServiceEntrypoint
@Saga(Transaction.NEW_TICKET)
public class SurveyServiceAPI { /* ... */ }

// CLI Impact Query:
// $ ./sagatool.sh NEW_TICKET -services
// -> Ticket Service, Assignment Service, Routing Service, Survey Service
```

- **Outcome:** Developers immediately know which sagas and peer services require regression testing before touching an endpoint, while forward-recovery states prevent expert-blocking rollbacks.

### How to Apply

1. Question whether true atomic consistency is genuinely required by the business (apply the Starbucks Two-Phase-Commit test); if not, pick Eventual Consistency.
2. Select the saga pattern from the 8-pattern matrix matching workflow complexity and scale: default to Fairy Tale(seo) or Parallel(aeo) for complex flows, Time Travel(sec) or Anthology(aec) for linear high-scale flows, and avoid Horror Story(aac) / Fantasy Fiction(aao).
3. Draw the full Finite State Machine and state-transition table including every error, retry, and manual-escalation state.
4. If compensating updates are unavoidable (Epic Saga), design idempotency, handle compensation failures explicitly, and verify no irreversible downstream side effects occur before commit.
5. Tag every participating service entrypoint with @Saga metadata annotations and automate saga-membership reporting in CI.

- **Where to use:** Any multi-service distributed transaction spanning separate databases where partial failure must be handled cleanly.
- **When to avoid:** Avoid distributed sagas altogether if the participating services can simply be consolidated into one service with a local ACID transaction (Chapter 7 Integrator).
- **Verification check:** Every saga has a documented pattern classification (sao/seo/aeo/aec/etc.), a complete state-transition table with failure/retry states, chaos-tested mid-flight failure handling, and up-to-date @Saga annotations.

### Engineering Trade-Offs

- **Atomic Compensating Updates (Epic Saga) vs. Eventual State Machine (Fairy Tale / Parallel Saga)** Compensating updates aim to restore all stores to prior state for clean restart, but suffer no isolation, leaked side effects, compensation failures, and poor user responsiveness. State-machine eventual consistency delivers fast responsiveness and isolates users from peripheral errors, at the cost of temporary cross-service inconsistency until async repair converges.
- **Fairy Tale Saga(seo) vs. Parallel Saga(aeo) vs. Anthology Saga(aec)** Fairy Tale(seo) has the lowest complexity (sync + orchestrator + eventual) with solid scale; Parallel(aeo) trades modest async complexity for high responsiveness and scale on complex workflows; Anthology(aec) delivers maximum scale/elasticity and minimum coupling, but high complexity if error handling is nontrivial.

### Consolidated Matrix of All Eight Transactional Saga Patterns (Tables 12-1 to 12-9 & 15-2)

| Saga Pattern | Comm / Consist / Coord | Coupling / Complexity | Resp-Avail / Scale-Elast | Verdict / Best Fit |
| --- | --- | --- | --- | --- |
| Epic Saga(sao) | Sync / Atomic / Orch | Very High / Low | Low / Very Low | Traditional compensating saga; avoid if eventual consistency works |
| Phone Tag Saga(sac) | Sync / Atomic / Choreo | High / High | Low / Low | Rare; only simple workflows with easy idempotent retries |
| Fairy Tale Saga(seo) | Sync / Eventual / Orch | High / Very Low | Medium / High | Pragmatic sweet spot: simplest orchestrated eventual consistency |
| Time Travel Saga(sec) | Sync / Eventual / Choreo | Medium / Low | Medium / High | One-way Pipes & Filters / bulk ingestion; on-ramp to Anthology |
| Fantasy Fiction(aao) | Async / Atomic / Orch | High / High | Low / Low | Anti-pattern trap: async races + atomic locks -> use Parallel(aeo) |
| Horror Story(aac) | Async / Atomic / Choreo | Medium / Very High | Low / Medium | Worst anti-pattern: out-of-order async rollbacks -> use Anthology(aec) |
| Parallel Saga(aeo) | Async / Eventual / Orch | Low / Low | High / High | Champion for complex workflows needing high scale & responsiveness |
| Anthology Saga(aec) | Async / Eventual / Choreo | Very Low / High | High / Very High | Peak scale & elasticity for simple, linear, high-throughput flows |

### Anti-Patterns & AI-Era Traps

- The Horror Story(aac) Optimization Trap: Trying to speed up a slow Epic Saga by blindly switching to async + choreography while keeping atomic rollback requirements.
- Assuming Compensations Always Succeed: Failing to handle compensation errors or side effects already emitted to downstream queues/analytics.
- Treating Peripheral Steps as Atomic Blockers: Failing an expert's ticket completion just because a post-repair customer survey service is temporarily down.
- LLM Trap — Naive 'Try/Catch Distributed Rollback' Code: AI coding agents frequently generate sequential `try { step1(); step2(); step3(); } catch { undo2(); undo1(); }` blocks across remote services without persisted state machines, idempotency keys, or compensation-failure recovery.

### Big-Picture Connections

- **pragmatic-programmer** (State Machines & Crash-Safe Concurrency): Applies Pragmatic Programmer's advocacy of explicit state tables/machines to tame partial failures and concurrency across distributed services.
- **fundamentos-arq** (Microservices Distributed Transactions & Eventual Consistency): Expands FSA2's introductory saga discussion into a complete 8-pattern taxonomy with state-machine design and failure-mode analysis.

