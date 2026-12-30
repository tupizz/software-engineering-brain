# Reference Chapters for `concurrency-actors-temporal-coupling`

## Ch. 6: Concurrency

- **Book:** The Pragmatic Programmer (PRAG)
- **Part:** II · Paranoia, Flexible Design, Concurrency & Coding
- **Pages:** pp. 289–323
- **Focus:** Temporal Coupling, State & Actors
- **URL:** https://software-engineering-brain.vercel.app/books/pragmatic-programmer#concurrency

> **Core idea:** Concurrency is software structure (multiple executions progressing as if simultaneous); parallelism is hardware execution (multiple cores/machines running at once). Break unnecessary Temporal Coupling using workflow activity diagrams, recognize that shared mutable state is fundamentally error-prone ('Shared State Is Incorrect State'), and adopt share-nothing Actors/Processes or Blackboard/event-log coordination to achieve safe, scalable concurrency without lock-juggling nightmares.

### Section-by-Section Map

- **Topic 33 · Breaking Temporal Coupling:** Linear thinking ('do A then B') injects unnecessary temporal coupling—forcing serial ordering where concurrency or parallelism is possible. Use UML Activity Diagrams with synchronization bars (Tip 56: 'Analyze Workflow to Improve Concurrency')—illustrated by the robotic piña colada maker and the authors' own parallelized book build pipeline—to uncover I/O wait windows (concurrency opportunities) and independent CPU-bound chunks (parallelism opportunities, like Elixir's parallel module compiler).
  - Concurrency = software capability to interleave independent work (crucial during DB/network/user waits); Parallelism = hardware capability to run independent chunks across cores/nodes simultaneously.
  - Tip 56 (Analyze Workflow to Improve Concurrency): map dependencies in an activity diagram so tasks without incoming arrows start immediately in parallel up to synchronization bars.
  - Distinguish theoretical concurrency from worthwhile concurrency: prioritize overlapping long blocking operations (like blending for 1 minute or waiting on external services).
- **Topic 34 · Shared State Is Incorrect State:** Whenever two concurrent executions access mutable shared state—two waiters promising the last slice of apple pie, joint bank accounts, files, or even a process's shared current working directory—non-atomic read-then-update races corrupt invariants (Tip 57). External semaphores rely on fragile caller convention, moving locks inside transactional resource methods still breaks on exceptions without `ensure`/`protect`, and multi-resource transactions (pie à la mode = pie + ice cream) quickly turn into rollback spaghetti; remember Tip 58 ('Random Failures Are Often Concurrency Issues') and note language-level ownership like Rust or immutability.
  - Tip 57 (Shared State Is Incorrect State): shared mutable state extends far beyond RAM globals to files, DB rows, external services, and OS process state (like `cwd`).
  - If you must synchronize shared resources, encapsulate locking inside transactional resource APIs with exception-safe guards (`protect`/`ensure`) and unify multi-resource ops into composite resources.
  - Tip 58 (Random Failures Are Often Concurrency Issues): intermittent, irreproducible 'ghost' bugs in parallelized code almost always signal unsynchronized shared state—best solved by eliminating shared state altogether.
- **Topic 35 · Actors and Processes:** Actors eliminate shared-state concurrency pain completely (Tip 59): each actor is an independent virtual processor owning strictly private local state and a mailbox, processing one message to completion at a time. Actors communicate solely through one-way asynchronous messages (including reply mailbox addresses when needed) with zero central orchestrator—running identically on one core, many cores, or across networked clusters, as proven by Erlang/Elixir's lightweight processes, supervision trees, and nine-nines reliability.
  - Tip 59 (Use Actors For Concurrency Without Shared State): no mutexes, no lock ordering, and no shared mutable memory—each actor serializes access to its own private state via its mailbox.
  - In the Actor Diner (Customer, Waiter, PieCase actors), concurrent pie orders naturally resolve without race conditions or explicit locking code.
  - Erlang/Elixir combine isolated actor processes with supervisor trees and hot-code loading for extraordinary fault tolerance.
- **Topic 36 · Blackboards:** Modeled on detectives pinning clues to a shared investigation room board, Blackboards provide 'laissez-faire concurrency' where heterogeneous, autonomous agents post facts, watch for pattern matches, and contribute deductions without even knowing each other exist (Tip 60). Ideal for messy, order-independent, regulation-heavy workflows like mortgage/loan processing combined with rules engines, modern persistent messaging/event-log platforms (Kafka, NATS) deliver practical blackboard semantics—requiring central message-schema registries and propagated trace IDs to remain observable.
  - Tip 60 (Use Blackboards to Coordinate Workflow): decouple arrival order, participant identity, and shifting business rules by posting facts to a shared pattern-matchable board.
  - Modern event-log brokers (Kafka, NATS) act as distributed blackboards/actor substrates with durable history and pattern-based consumption.
  - Trade-off mitigation: indirect architectures are harder to trace—always maintain a central message-format registry and propagate a unique correlation/trace ID across every actor and fact.

### Theoretical Foundation

Chapter 6 reframes concurrency from an exotic low-level threading trick into an everyday architectural requirement. The chapter begins by rigorously separating *concurrency* (designing independent execution paths that can interleave around I/O waits) from *parallelism* (executing independent computations simultaneously across multiple cores or hosts). Activity diagrams strip away our natural linear bias, revealing hidden temporal coupling that wastes latency and hardware capacity.

Once work runs concurrently, Topic 34 proves why classic lock-based shared-memory programming is a trap. Even a trivial single-resource counter (one slice of pie) requires atomic transactional APIs plus exception-safe lock guards; scaling to two resources (pie + ice cream) triggers nested rollback choreography and deadlock hazards; and hidden OS globals (like current working directory) trigger mysterious intermittent failures. The pragmatic diagnosis follows the punchline 'Doctor, it hurts when I do this' -> 'Then don't do that!': eliminate shared mutable state whenever possible.

Topics 35 and 36 present the two clean share-nothing concurrency architectures: Actors (private state + mailbox + asynchronous one-way messages, scaling transparently from 1 CPU to distributed clusters) and Blackboards (shared durable fact space / event log with pattern matching, decoupling both *who* participates and *in what order* facts arrive). Crucially, Thomas & Hunt end with clear-eyed trade-offs: indirect message-driven systems eliminate locks and races, but demand disciplined schema registries, distributed trace IDs, and operational maturity.

### Principles & Heuristics

- **Analyze Workflows to Break Temporal Coupling (Tip 56):** Model workflows with dependency/activity diagrams before coding so independent I/O waits and CPU tasks run concurrently or in parallel. *(Arbitrary sequential ordering ('tick before tock') creates sluggish apps and leaves multicore hardware idle.)*
- **Shared State Is Incorrect State (Tips 57–58):** Never assume non-atomic read-modify-write sequences on shared memory, files, DBs, or OS process state are safe; suspect concurrency on every intermittent failure. *(Manual locks across multiple resources are brittle, leak on exceptions, and break whenever one caller forgets the locking convention.)*
- **Actors Over Shared-Memory Locks (Tip 59):** Isolate mutable state inside single-threaded actors that communicate strictly through asynchronous one-way messages. *(Eliminates entire classes of race conditions and deadlocks while letting the same code scale from one core to a cluster.)*
- **Blackboard Coordination with Traceability (Tip 60):** Use persistent event-log/blackboard spaces for order-independent multi-agent workflows, paired with central message schemas and propagated trace IDs. *(Handles asynchronous, evolving, multi-actor rules cleanly without losing end-to-end observability.)*

### Inspected Diagrams & Visual Models

#### images/pina-colada.png (Topic 33) (p. 295) — Activity Diagram — Breaking Temporal Coupling (Piña Colada Workflow)

- **What it shows:** A UML activity diagram decomposing 12 seemingly sequential drink-making steps into parallel branches joined by synchronization bars: top-level tasks (1 Open blender, 2 Open mix, 4 Measure rum, 10 Get glasses, 11 Get umbrellas) can run concurrently up front, pouring tasks (3, 5, 6) run in parallel after opening, and glasses/umbrellas can be fetched during the 1-minute Liquefy step.
- **Key insight:** Mapping true causal dependencies exposes massive concurrency hidden behind linear verbal requirements—especially overlapping long wait steps (like Liquefy / network I/O).

```text
  [1.Open Blender]  [2.Open Mix]  [4.Measure Rum]     [10.Glasses] [11.Umbrellas]
         |               |               |                  |            |
    =====+===============+===============+===== (Sync Bar)  |            |
         |               |               |                  |            |
    [3.Add Mix]     [5.Pour Rum]    [6.Add Ice]             |            |
         |               |               |                  |            |
    =====+===============+===============+===== (Sync Bar)  |            |
                         |                                  |            |
                  [7.Close Blender]                         |            |
                  [8.Liquefy 1 min] <--- overlap 10 & 11!   |            |
                  [9.Open Blender]                          |            |
    =====================+==================================+============+
                         v
                    [12.Serve!]
```

#### images/pie_case.png (Topic 34) (p. 300) — Non-Atomic Shared State Race Condition (The Last Pie Slice)

- **What it shows:** Two waiters concurrently inspect the same diner display case holding `pie_count = 1`. Both copy `1` into their own local view, both promise apple pie to their respective customers, one grabs the sole slice, and the second crashes into an error state.
- **Key insight:** The root bug is not merely concurrent writes, but stale local copies between check (`pie_count > 0`) and act (`take_pie()`)—making any non-atomic check-then-act on shared state fundamentally unsafe.

```text
  Waiter 1                 [Pie Case: count=1]               Waiter 2
     |-- read count -> 1 --------->|                             |
     |-- promise pie to Cust 1     |<-------- read count -> 1 ---|
     |                             |     promise pie to Cust 2 --|
     |-- take_pie() -> OK (0 left)>|                             |
     |                             |<------ take_pie() -> FAIL! -|
```

#### Figure 2 / images/blackboard.png (Topic 36) (p. 318) — Detective Blackboard — Laissez-Faire Concurrent Knowledge Sharing

- **What it shows:** An investigation blackboard titled 'H. Dumpty (Male, Egg): Accident? Murder?' holding asynchronous heterogeneous clues (forensic facts, witness statements, gambling debts, phone logs) where an independent detective connects Humpty's gambling debts to phone logs without ever coordinating directly with the detectives who posted them.
- **Key insight:** Blackboards decouple producers and consumers in space, time, identity, and arrival order—allowing independent specialists or rules engines to converge on solutions asynchronously.

```text
  [Forensics Agent]    [Finance Agent]    [Telecom Agent]    [Rules Engine]
         |                   |                  |                  ^
         | post fact         | post debt        | post call logs   | watch/match
         v                   v                  v                  |
  +----------------------------------------------------------------------+
  |  BLACKBOARD / EVENT LOG:  Case H. Dumpty (TraceID: #9841)            |
  |  [Fact: Wall height]  [Debt: $50k] <==LINK==> [Threatening Calls]    |
  +----------------------------------------------------------------------+
```

### Worked Practical Examples

#### Share-Nothing Actor Implementation of the Diner (Topic 35)

- **Scenario:** Two hungry customers simultaneously order five total slices of pie when only three slices (`apple`, `peach`, `cherry`) exist—without mutexes, semaphores, or race conditions.
- **Implementation:** Give `pieCaseActor` sole private ownership of `state.slices`. Customers send one-way messages to `waiterActor`, which forwards to `pieCaseActor`; because an actor processes one mailbox message to completion at a time, all three slices dispense atomically and the fourth/fifth trigger polite apologies.

```text
// Actor Diner — Zero Locks, Zero Shared State (Topic 35, pp. 311–314)
const pieCaseActor = {
  'get slice': (msg, _ctx, state) => {
    if (state.slices.length === 0) {
      dispatch(msg.waiter, { type: 'error', msg: 'no pie left', customer: msg.customer });
      return state;
    }
    const [first, ...rest] = state.slices;
    const slice = `${first} pie slice`;
    dispatch(msg.customer, { type: 'put on table', food: slice });
    dispatch(msg.waiter,   { type: 'add to order', food: slice, customer: msg.customer });
    return { slices: rest }; // private next state — processed 1 msg at a time!
  }
};
```

- **Outcome:** Zero explicit locking code, zero double-promised slices, and identical semantics whether deployed on one thread or across distributed cluster nodes.

#### Fixing Shared-State Locking with Exception-Safe Transactional APIs (Topic 34)

- **Scenario:** Legacy code cannot yet move to actors, and callers are forgetting to acquire `case_semaphore` or leaving the lock permanently deadlocked when `update_sales_data` throws an exception.
- **Implementation:** Centralize check-and-take inside a single transactional method `get_pie_if_available()` guarded by an exception-safe `protect` block, and wrap composite multi-resource orders ('pie à la mode') into a dedicated composite menu-item resource.

```text
# Encapsulated Exception-Safe Transactional Resource (Topic 34, p. 304)
class DisplayCase
  def get_pie_if_available
    @case_semaphore.protect do          # lock + ensure unlock even on throw!
      return false if @slices.empty?
      update_sales_data(:pie)
      @slices.shift
    end
  end
end

# Callers never touch the lock or split check-from-act:
if (slice = display_case.get_pie_if_available)
  give_pie_to_customer(slice)
end
```

- **Outcome:** No caller can bypass synchronization by mistake, exceptions never permanently deadlock the resource, and business code stays clean.

### How to Apply

1. Draw a quick activity diagram for every multi-step backend flow or build pipeline to spot independent I/O calls (`Promise.all`/parallel fetches) and independent CPU chunks.
2. Audit concurrent code for hidden shared state—not just memory variables, but shared files, process `cwd`, env vars, and non-atomic DB check-then-update queries.
3. Prefer share-nothing concurrency (Actors/Elixir/Go channels/Rust ownership/immutability) over manual mutexes; when locks are unavoidable, encapsulate them inside exception-safe transactional APIs.
4. For event-log/blackboard/actor systems (Kafka, NATS, microservices), mandate a central schema registry and propagate a unique correlation/trace ID on every message.

- **Where to use:** High-concurrency APIs, async microservices, real-time messaging/telecom backends, multi-stage data pipelines, complex approval workflows, and multicore build/compute systems.
- **When to avoid:** Avoid introducing distributed actors or Kafka blackboards into tiny single-process scripts where sequential code is fast enough and the operational/observability overhead outweighs the benefit.
- **Verification check:** Are all independent remote calls overlapped instead of awaited serially, is zero mutable state shared without atomic ownership or actor isolation, and does every async message carry a trace ID?

### Engineering Trade-Offs

- **Shared-Memory Locks vs. Share-Nothing Actors/Message Passing?** Shared-memory mutexes can achieve ultra-low local latency for single-resource hot paths, but become fragile, deadlock-prone, and unscalable across multi-resource transactions. Actors trade a tiny message-passing overhead and indirect control flow for complete elimination of shared-state races and seamless multi-node scaling.
- **Explicit Workflow Orchestrator vs. Blackboard / Event Log?** Explicit orchestrators make linear flows easy to inspect in one file, but turn brittle whenever inputs arrive in arbitrary order or regulations shift. Blackboards + rules engines handle out-of-order asynchronous evidence gracefully, provided you invest in schema registries and distributed tracing.

### Concurrency Architecture Models Compared (Chapter 6)

| Model | State Sharing | Synchronization Mechanism | Strengths | Key Trade-Off / Risk |
| --- | --- | --- | --- | --- |
| Manual Semaphores / Mutexes | Shared mutable state | Caller-managed `lock()` / `unlock()` | Low-level control, minimal runtime dependency | Fragile convention, exception leaks, multi-resource deadlocks |
| Transactional Resource APIs | Encapsulated shared state | Resource-internal `protect` + composite resources | Hides locking from callers, exception-safe | Still complex across distributed multi-resource transactions |
| Actors & Processes (Erlang/Elixir/Nact) | Zero shared state (private per actor) | Mailbox FIFO + one-way async messages | No locks or races; transparent 1-core to cluster scale; supervisors | Indirect control flow; requires message schemas & tracing |
| Blackboards / Event Logs (Kafka/NATS) | Shared immutable facts/events | Pattern-matched publish & watch on durable log | Decouples participant identity & arrival order; fits evolving rules | More moving parts; requires schema registry + correlation trace IDs |

### Anti-Patterns & AI-Era Traps

- Temporal-coupling waterfall in async code: writing `const a = await fetchA(); const b = await fetchB();` when A and B are completely independent.
- Check-then-act race conditions (`if (stock > 0) takeStock()`) across concurrent web requests or database transactions without atomic guards.
- Assuming 'no global variables' means thread-safe while mutating shared process state like working directory (`chdir`), temp filenames, or singleton caches.
- Deploying an event-driven/blackboard Kafka mesh without a central schema contract or correlation `trace_id`, making production debugging nearly impossible.

### Big-Picture Connections

- **arch-hard-parts** (Distributed Transactions, Sagas & Eventual Consistency): Topic 34's 'pie à la mode' multi-resource transaction problem and Topic 35–36's Actors/Blackboards map directly onto Ford et al.'s distributed Sagas, compensating actions, and choreography vs. orchestration trade-offs.
- **fundamentos-arq** (Event-Driven Broker vs. Mediator Topologies): Topic 36's Blackboard model directly parallels Richards & Ford's Broker event-driven topology—high decoupling and scalability traded against observability and workflow visibility.

