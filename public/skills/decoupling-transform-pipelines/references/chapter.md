# Reference Chapters for `decoupling-transform-pipelines`

## Ch. 5: Bend, or Break

- **Book:** The Pragmatic Programmer (PRAG)
- **Part:** II · Paranoia, Flexible Design, Concurrency & Coding
- **Pages:** pp. 226–288
- **Focus:** Decoupling, Events, Pipelines & Config
- **URL:** https://software-engineering-brain.vercel.app/books/pragmatic-programmer#bend-or-break

> **Core idea:** To survive relentless change, code must bend rather than shatter. Eliminate transitive coupling (train wrecks, globals, and inheritance tax), model messy real-world responsiveness with FSMs, Observer, Pub/Sub, and Reactive Streams, shift from state-hoarding objects to clean data-transformation pipelines, replace class inheritance with interfaces, delegation, and mixins, and externalize volatile parameters via dynamic configuration.

### Section-by-Section Map

- **Topic 28 · Decoupling:** Coupling is transitive and is the arch-enemy of change (Tip 44): rigid bridge trusses hold shape, whereas software needs flexible links. Eliminate 'train wrecks' of chained calls by applying Tell, Don't Ask (Tip 45) and the one-dot rule (Tip 46: Don't Chain Method Calls—except across ultra-stable language stdlib pipelines), eradicate global data and disguised-global Singletons (Tip 47), and wrap any unavoidably global external resource behind an API you control (Tip 48).
  - Tips 44–46: Decoupled Code Is Easier to Change; Tell, Don't Ask (push behavior to the object owning the state); Don't Chain Method Calls (avoid >1 dot, even split across temp variables!).
  - The book updates its 1st-edition view on the Law of Demeter: drop its outdated 'global variables' allowance and use the simpler one-dot heuristic pragmatically on top-level domain concepts.
  - Tips 47–48: Avoid Global Data (including Singletons and external DBs/filesystems); If It's Important Enough to Be Global, Wrap It in an API.
- **Topic 29 · Juggling the Real World:** Real-world apps must respond gracefully to asynchronous, out-of-order events rather than forcing rigid linear flows. Thomas & Hunt compare four progressively decoupled event strategies: data-driven Finite State Machines (tables of state + event -> next state & action), the Observer pattern (direct callback registration—simple but coupled and synchronous), Publish/Subscribe (named channels decouple publishers from subscribers asynchronously, at the cost of trace visibility), and Reactive Programming/Streams (RxJS observables unifying sync/async events as composable collections over time).
  - Finite State Machines are vastly underused: a 10-line transition table cleanly tames parsers, WebSocket protocols, and multi-step persisted signup workflows.
  - Observer is trivial to hand-roll without a library, but introduces registration coupling and synchronous callback bottlenecks.
  - Pub/Sub decouples producers and consumers via channels; Reactive Streams (RxJS `zip`, `mergeMap`) add time-aware composition and parallel async collection operators.
- **Topic 30 · Transforming Programming:** All programs convert inputs into outputs (Tip 49: 'Programming Is About Code, But Programs Are About Data'). Instead of hoarding mutable state inside chattering OO objects (Tip 50: 'Don't Hoard State; Pass It Around'), model systems top-down as pipelines of pure data transformations (`input |> step1 |> step2 |> output`, or clean sequential assignments in languages without `|>`). Handle errors cleanly without breaking pipelines by wrapping values in Result/Option/Either (`{:ok, val}` / `{:error, reason}`) and chaining with a short-circuiting `and_then` bind function.
  - Tips 49–50: think of data as a flowing river (`code -> data -> code -> data`) rather than stagnant pools trapped inside stateful classes.
  - Break complex problems top-down into nested pipelines (like the Unix `find | xargs wc -l | sort -n | tail -6 | head -5` or the Elixir anagram finder).
  - Propagate failures cleanly through pipelines using `{:ok, value}` / `{:error, reason}` wrappers and `and_then` (monadic bind) so transforms stay small and focused.
- **Topic 31 · Inheritance Tax:** Both classical motives for OO inheritance—code reuse ('don't like typing', Smalltalk style) and type taxonomies ('like types', Simula style)—impose severe coupling: changing a base class silently breaks subclasses and callers, and single inheritance cannot model multi-faceted entities (a `Car` is a `Vehicle`, `Asset`, `InsuredItem`, `LoanCollateral`). Refuse the Inheritance Tax (Tip 51) by replacing subclassing with three cleaner tools: Interfaces/Protocols for polymorphism (Tip 52), Delegation ('Has-A Trumps Is-A', Tip 53), and Mixins/Traits for shared functionality (Tip 54).
  - Tip 51 (Don't Pay Inheritance Tax): as Joe Armstrong said, 'You wanted a banana, but what you got was a gorilla holding the banana and the entire jungle.'
  - Tip 52 (Prefer Interfaces to Express Polymorphism): express capabilities (`Drivable`, `Locatable`) without inheriting implementation baggage.
  - Tip 53 (Delegate to Services: Has-A Trumps Is-A) & Tip 54 (Use Mixins to Share Functionality): keep control of your class's API and compose role-specific validations (`AccountForCustomer` vs. `AccountForAdmin`) cleanly.
- **Topic 32 · Configuration:** Keep environment-specific, customer-specific, and post-launch mutable values (credentials, log levels, ports, tax rates, feature parameters) outside application code (Tip 55) so your software adapts without rebuilds instead of going extinct like the dodo. Wrap static config files/tables behind a thin API, prefer dynamic Configuration-as-a-Service (with access control and live updates without restarts), yet beware overdoing it—don't create 40,000 knobs or punt product decisions to config out of laziness.
  - Tip 55 (Parameterize Your App Using External Configuration): externalize volatile parameters so runtime changes require zero code redeploys.
  - Never expose raw config structures as globals—hide static JSON/YAML/DB config behind a thin API or adopt Configuration-as-a-Service with push updates for high availability.
  - Don't overdo it: excessive configurability explodes admin complexity and testing matrices—only externalize what truly varies across environments, customers, or runtime operations.

### Theoretical Foundation

Chapter 5 delivers the tactical mechanics behind Chapter 2's ETC value. Its central observation is that coupling is *transitive*: if A depends on B and B depends on C and D, A secretly inherits the fragility of the entire chain. Train wrecks (`customer.orders.find(id).getTotals().grandTotal`), global/singleton state, and multi-level class inheritance are three pervasive engines of transitive coupling—each forcing unrelated code to move in lockstep.

The 20th Anniversary Edition makes a bold, modern architectural pivot in Topics 29, 30, and 31. First, instead of deep OO hierarchies, it advocates composition via Interfaces, Delegation, and Mixins—completely eliminating classical inheritance tax. Second, it champions Transforming Programming (data pipelines + `Result`/`Option` short-circuiting) as a flatter, lower-coupling alternative to state-hoarding objects that chatter back and forth mutating each other. Third, it lays out an explicit spectrum for real-world events—from ultra-simple table-driven FSMs up through Observer, Pub/Sub, and time-composable Reactive Streams.

Finally, Topic 32 closes the adaptability loop by distinguishing *logic* (which belongs in clean, minimal code) from *policy/environment parameters* (which belong in external, ideally dynamic configuration behind an API)—while prudently warning against the '40,000 config flags' over-engineering trap.

### Principles & Heuristics

- **Tell, Don't Ask & One-Dot Rule (Tips 45–46):** Never pull internal state out of an object to make decisions and write it back; command the owning object directly and avoid chaining >1 method dot on volatile app types. *(Preserves encapsulation and stops business rules (like a 40% discount cap) from leaking across callers.)*
- **Pass Data Through Pipelines, Don't Hoard State (Tips 49–50):** Structure logic as composable input-to-output transformations using Result/Option wrappers for clean error short-circuiting. *(Flattens control flow, eliminates hidden object chatter, and turns every stage into a reusable, testable pure step.)*
- **Interfaces + Delegation + Mixins Over Inheritance (Tips 51–54):** Express polymorphism with interfaces/protocols, reuse services via delegation (Has-A), and share cohesive behavior via mixins/traits instead of subclassing. *(Eliminates fragile base-class coupling, bloated inherited APIs, and single-inheritance taxonomy dead-ends.)*
- **Externalize Volatile Configuration Behind an API (Tips 48 & 55):** Move environment and runtime-varying parameters out of code into external/dynamic configuration wrapped behind a narrow API. *(Allows zero-redeploy adaptation across environments and tenants without creating global coupling.)*

### Inspected Diagrams & Visual Models

#### images/links-01.png & images/links-02.png (Topic 28) (p. 228) — Rigid Coupled Truss vs. Flexible Decoupled Links

- **What it shows:** Compares a triangulated rigid bridge-like link structure (where every bar locks all others in place—ideal for bridges, disastrous for evolving software) against loosely joined links where one link can move freely while neighbors accommodate effortlessly.
- **Key insight:** Software coupling is transitive: minimizing direct links dramatically shrinks the blast radius of every change.

```text
  RIGID (Coupled — Bridge)          FLEXIBLE (Decoupled — Software)
       A --- B                           A --- B
      / \   / \                                |
     C---D---E                            C    D --- E
  Move A -> stresses B,C,D,E!        Change B -> A & D adjust cleanly
```

#### images/events_simple_fsm.png & images/event_simple_fsm_table.png (Topic 29) (p. 241) — WebSocket Multipart Message Finite State Machine & Table

- **What it shows:** A four-state FSM (`Initial` -> `Reading message` -> `Done`, plus `Error` on unexpected `*` events) alongside its pure data transition table where rows are current states, columns are incoming events (`header`, `data`, `trailer`, `*`), and cells hold the next state.
- **Key insight:** Representing protocol or workflow rules as a compact transition table eliminates tangled nested `if/else` spaghetti and guarantees every illegal event routes explicitly to `:error`.

```text
                 data (loop)
                   +---+
                   v   |
  [Initial] --header--> [Reading] --trailer--> ((Done))
      |                     |
      *                     *
      +----------> [Error] <+

  TRANSITION TABLE (Data, Not Nested Ifs):
  State    | header   | data     | trailer | * (other)
  ---------+----------+----------+---------+----------
  initial  | reading  | error    | error   | error
  reading  | error    | reading  | done    | error
```

#### Figure 1 / images/wc-pipeline.png (Topic 30) (p. 257) — The `find` Pipeline as a Series of Data Transformations

- **What it shows:** Visualizes `$ find . -type f | xargs wc -l | sort -n | tail -6 | head -5` as an assembly line of transformations where each stage takes one clean data shape and emits the next (`directory name -> list of files -> list with line counts -> sorted list -> highest 5 + total -> highest 5`).
- **Key insight:** Framing programs as `code -> data -> code -> data` assembly lines eliminates shared mutable state and lets each tiny transformation be tested and reused anywhere its data shape matches.

```text
  [dir] -> (find -type f) -> [file list] -> (xargs wc -l) -> [counts]
                                                                 |
  [top 5] <- (head -5) <- [top 5 + total] <- (tail -6) <- (sort -n)

  River of Data: No hidden mutable state; each stage is pure & composable.
```

#### images/events_three_users.png (Topic 29) (p. 252) — Reactive Streams Parallel Fetch Timeline (RxJS `mergeMap`)

- **What it shows:** Shows the timestamped output log of `Observable.of(3, 2, 1).pipe(mergeMap(id => ajax.getJSON(...)))` where three HTTP requests execute concurrently as async streams—id 2 returns first at 82ms, followed 50ms and 51ms later by the other two—unifying static lists and live login event streams behind one API.
- **Key insight:** Reactive streams treat asynchronous events over time as ordinary collections (`map`, `filter`, `zip`, `mergeMap`), removing manual callback plumbing and temporal fragility.

```text
  Source Stream:  --(3)--(2)--(1)--|
                    \    |    /
       mergeMap()    +---+---+  (3 concurrent HTTP streams)
                    /    |    \
  Output Stream: --[id:2 @82ms]--[id:3 @132ms]--[id:1 @133ms]--|
```

### Worked Practical Examples

#### Eliminating a 5-Level Train Wreck with Tell, Don't Ask (Topic 28)

- **Scenario:** Top-level code traverses `customer.orders.find(order_id).getTotals()` and directly mutates `grandTotal` and `discount`, making it impossible to reliably enforce a new 40% max-discount rule.
- **Implementation:** Move discount calculation inside `Totals`, hide `Totals` behind `Order.applyDiscount()`, and expose `customer.findOrder(order_id)`—stopping pragmatically at top-level domain concepts (`Customer` and `Order`).

```text
// BEFORE: 5-level Train Wreck (breaks encapsulation & leaks business rule)
public void applyDiscount(Customer customer, String orderId, Money discount) {
  Totals totals = customer.orders.find(orderId).getTotals();
  totals.grandTotal = totals.grandTotal.minus(discount);
  totals.discount = discount;
}

// AFTER: Tell, Don't Ask (Topic 28, p. 232) — 40% cap enforced in ONE place
public void applyDiscount(Customer customer, String orderId, Money discount) {
  customer
    .findOrder(orderId)
    .applyDiscount(discount); // Order delegates to Totals with 40% invariant
}
```

- **Outcome:** The 40% discount invariant lives in a single authoritative place (DRY + ETC), and internal `Totals` storage can be refactored freely without touching callers.

#### Short-Circuiting Error-Safe Transformation Pipeline (Topic 30)

- **Scenario:** A file-search pipeline must read a file, filter matching lines, and truncate each line to 20 chars—short-circuiting cleanly on `:enoent` or empty matches without littering every transformation with error-handling branches.
- **Implementation:** Introduce a tiny `and_then` bind helper that only invokes the next stage on `{:ok, value}` and forwards `{:error, reason}` untouched (adapted directly from Topic 30's `Grep1`).

```text
# Elixir Error-Safe Pipeline via `and_then` bind (Topic 30, p. 269)
defmodule Grep1 do
  def and_then({:ok, value}, func), do: func.(value)
  def and_then(error, _func),       do: error

  def find_all(file_name, pattern) do
    File.read(file_name)
    |> and_then(&find_matching_lines(&1, pattern))
    |> and_then(&truncate_lines(&1))
  end

  defp find_matching_lines(content, pattern) do
    content |> String.split(~r/\n/) |> Enum.filter(&String.match?(&1, pattern))
    |> case do [] -> {:error, "nothing found"}; lines -> {:ok, lines} end
  end

  defp truncate_lines(lines), do: {:ok, Enum.map(lines, &String.slice(&1, 0, 20))}
end
```

- **Outcome:** Each stage remains tiny, pure, and ignorant of upstream failures, while the top-level pipeline reads like a crisp specification.

### How to Apply

1. Scan PRs for multi-dot chains on domain objects and refactor them using Tell, Don't Ask—stopping at natural top-level domain concepts.
2. Replace stateful boolean-flag spaghetti (`isLoading && !hasError && step === 2`) with explicit data-driven Finite State Machine transition tables.
3. Refactor complex state-mutating service classes into top-down data transformation pipelines with Result/Option error wrappers.
4. Eliminate new subclass hierarchies by using interfaces/protocols for polymorphism, delegation (`Has-A`) for services, and mixins/traits for cohesive shared behaviors; wrap external config behind an API.

- **Where to use:** Domain modeling, protocol/UI workflow parsers, ETL and request-processing backends, microservice/event-driven architectures, and multi-environment cloud deployments.
- **When to avoid:** Avoid heavy Pub/Sub or RxJS streams for simple local in-memory flows where an FSM or direct function call is far easier to trace, and never externalize every trivial constant into config flags.
- **Verification check:** Can you add a new domain rule (like a discount limit or validation role) in one place without hunting callers, are there zero new implementation-inheritance trees, and can runtime parameters change without rebuilding?

### Engineering Trade-Offs

- **Observer Pattern vs. Publish/Subscribe vs. Reactive Streams?** Observer is lightweight and easy to debug locally but couples observers to the observable and runs synchronously. Pub/Sub removes coupling and scales asynchronously across services, at the cost of reduced static traceability. Reactive Streams shine when combining, throttling, or zipping multiple asynchronous event streams over time, at the cost of a steeper learning curve.
- **External Configuration Flexibility vs. Configuration Sprawl?** Externalizing volatile environment/tenant parameters prevents rebuilds and Dodo-code extinction. However, making every field configurable ('40,000 knobs') creates an untestable combinatorial explosion and delays every feature—test a sensible default with users before adding a config knob.

### Four Event-Handling Strategies Compared (Topic 29)

| Strategy | Coupling Level | Execution Model | Best Fit | Primary Watch-Out |
| --- | --- | --- | --- | --- |
| Finite State Machine (FSM) | Very Low (data table) | Deterministic state transitions (sync or persisted) | Parsers, protocols, multi-step UI/signup workflows | Only handles one event stream at a time; needs actions for side effects |
| Observer Pattern | Moderate (direct registration) | Typically synchronous inline callbacks | Local UI listeners, shutdown/lifecycle hooks | Slow observer blocks publisher; explicit registration coupling |
| Publish / Subscribe (Pub/Sub) | Very Low (named channels) | Asynchronous, decoupled broker/middleware | Cross-service notifications, pluggable event handlers | Hard to see statically which subscribers react to a message |
| Reactive Programming & Streams | Low (composable operators) | Async push collections over time (`zip`, `mergeMap`) | Combining/filtering multiple async event/HTTP streams | Higher conceptual ramp-up and subscription lifecycle discipline |

### Anti-Patterns & AI-Era Traps

- Splitting a train wreck across four local variables (`orders = c.orders; last = orders.last(); ...`) and pretending it obeys the one-dot rule.
- Deep OOP inheritance hierarchies (`class Account < PersistenceBaseClass`) that leak 20 framework methods onto domain entities and break when base classes shift.
- Wrapping global mutable state in a `Singleton` and claiming 'no global variables!'—it is still global data with a longer name.
- AI-coding class-hierarchy bloat: letting an LLM default to abstract base classes and getter/setter-heavy mutable DTOs instead of clean data-transformation pipelines and interfaces + delegation.

### Big-Picture Connections

- **philosophy-design** (Information Leakage & Deep Modules): Tell, Don't Ask (Topic 28) and replacing Inheritance Tax with Delegation (Topic 31) directly enforce Ousterhout's rule against information leakage across module boundaries.
- **fundamentos-arq** (Event-Driven Architecture & Pipe-and-Filter Style): Topic 29's Pub/Sub & Reactive Streams and Topic 30's Transformation Pipelines scale directly from code-level design to Richards & Ford's Event-Driven and Pipeline architecture styles.

