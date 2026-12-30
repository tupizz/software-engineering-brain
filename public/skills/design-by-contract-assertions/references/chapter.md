# Reference Chapters for `design-by-contract-assertions`

## Ch. 4: Pragmatic Paranoia

- **Book:** The Pragmatic Programmer (PRAG)
- **Part:** II · Paranoia, Flexible Design, Concurrency & Coding
- **Pages:** pp. 188–225
- **Focus:** Contracts, Assertions & Small Steps
- **URL:** https://software-engineering-brain.vercel.app/books/pragmatic-programmer#pragmatic-paranoia

> **Core idea:** Accept as an axiom that nobody—including you—writes perfect software (Tip 36). Defend against your own future mistakes with explicit Design by Contract (preconditions, postconditions, invariants), crash early before corrupting data, keep side-effect-free assertions enabled in production, balance resource lifetimes locally, and never outrun your headlights with big speculative leaps.

### Section-by-Section Map

- **Topic 23 · Design by Contract:** Originating with Bertrand Meyer's Eiffel, Design by Contract (DBC, Tip 37) defines exact module obligations via Preconditions (caller's responsibility before entry), Postconditions (routine's guaranteed output and termination), and Invariants (state guarantees that hold before and after every call, in both OO and functional code). Write 'lazy' code—strict in what you accept and minimal in what you promise—and capture inviolate domain laws as Semantic Invariants (e.g., 'Err in favor of the consumer').
  - Tip 37 (Design with Contracts): preconditions are NOT user-input validation—a violated precondition is a caller bug that should fail loudly.
  - DBC complements TDD rather than replacing it: TDD tests individual cases at build time, while DBC verifies universal contracts and internal invariants continuously across design, development, and production.
  - Use language features like Clojure `:pre`/`:post`, Elixir guard clauses, or explicit comments/assertions, and separate fixed Semantic Invariants from changeable business policies.
- **Topic 24 · Dead Programs Tell No Lies:** Every unexpected error is critical diagnostic information; ignoring errors or continuing after an 'impossible' state risks silently corrupting databases and downstream systems. Avoid verbose 'catch-and-release' exception logging that hides logic and couples callers to every internal exception; instead follow Tip 38 ('Crash Early') and Erlang/Elixir's 'Let it crash!' philosophy backed by clean supervisor trees.
  - Tip 38 (Crash Early): a dead program almost always causes far less damage than a crippled one continuing with corrupted state.
  - Always include a `default` branch in `switch`/`case` statements to catch 'impossible' selector corruption immediately.
  - Avoid catch-log-rethrow clutter: let exceptions propagate cleanly to the boundary or supervisor designed to handle recovery and resource cleanup.
- **Topic 25 · Assertive Programming:** Whenever your brain whispers 'that could never happen', immediately add an assertion to enforce it (Tip 39). Never abuse assertions for expected user-input errors, never put side effects (like `iter.nextElement()`) inside an assertion expression (creating Heisenbugs), and NEVER strip assertions out of production builds—turning off assertions in production is like crossing a high wire without a safety net just because rehearsal went fine.
  - Tip 39 (Use Assertions to Prevent the Impossible): verify invariants, non-null results, and post-algorithm properties explicitly.
  - Keep assertion conditions 100% side-effect-free so turning an assertion on or off never alters program behavior.
  - Leave assertions ON in production (disabling only specific hot-path assertions proven by profiling to hurt latency)—real-world production assertions turn obscure failures into actionable bug reports.
- **Topic 26 · How to Balance Resources:** Every finite resource—files, memory, DB transactions, locks, sockets, timers, and even persistent log files—follows allocate -> use -> deallocate. Follow Tip 40 ('Finish What You Start') and Tip 41 ('Act Locally'): the routine or lexical scope (RAII in C++/Rust, Ruby blocks, Python `with`) that allocates a resource must deallocate it, nested allocations must be freed in reverse order and acquired in consistent global order to prevent deadlocks, and `allocate_resource()` must sit *before* `try...finally` so a failed allocation doesn't call `deallocate()` on unallocated state.
  - Tip 40 (Finish What You Start) & Tip 41 (Act Locally): tighten resource ownership to the smallest lexical scope (RAII / `with` / block closures) instead of sharing handles across methods via instance variables.
  - Acquire multiple resources in a fixed consistent order (prevents deadlocks) and release them in strict reverse LIFO order.
  - For dynamic aggregates that outlive one scope, define an explicit ownership semantic invariant (cascade free, orphan, or refuse) and use balance-checking wrappers/leak detectors—plus rotate long-lived logs and DB audit tables.
- **Topic 27 · Don't Outrun Your Headlights:** Car low-beam headlights illuminate ~160 feet, while stopping distance at 70 mph is 464 feet—meaning speeding drivers literally cannot react in time to curves or cliffs. Software headlights are equally short: take small, deliberate steps guided by fast feedback (REPLs, unit tests, user demos—Tip 42) and refuse fortune-telling (Tip 43) about distant months-out dates or unpredictable Black Swan disruptions; design code to be replaceable rather than speculatively 'future-proof'.
  - Tip 42 (Take Small Steps—Always): your rate of independent feedback (REPL, tests, user demos) is your safe speed limit.
  - Tip 43 (Avoid Fortune-Telling): never build elaborate speculative abstractions for imagined needs months away—remember the 1990s Motif vs. OpenLook debate wiped out by the web browser Black Swan.
  - Replaceability beats prediction: keep modules small, cohesive, and decoupled so whichever future arrives, you can swap components cleanly.

### Theoretical Foundation

Chapter 4 operationalizes Tip 36 ('You Can't Write Perfect Software') into a disciplined engineering stance: healthy paranoia aimed not only at untrusted users and external APIs, but at *yourself*. Ordinary defensive programming often degenerates into redundant null-checks scattered everywhere (violating DRY) or swallowed exceptions that mask corrupt state. Pragmatic paranoia is cleaner and sharper: establish crisp contracts at module boundaries (DBC), enforce internal impossibilities with live assertions, and terminate immediately when an invariant breaks.

A subtle insight in Topic 23–25 is the division of labor between Validation, Design by Contract, Assertions, and Testing. External boundaries validate untrusted user/network input and return graceful errors; internal module interfaces define Preconditions/Postconditions/Invariants so callers bear correctness duty without every callee repeating defensive checks; Assertions catch 'impossible' internal states in production; and automated tests exercise concrete scenarios at build time. Together they form defense-in-depth without drowning business logic in boilerplate.

Topics 26 and 27 extend paranoia to runtime resources and time horizons. Resource leaks and deadlocks disappear when allocation and deallocation live in the same tight lexical scope (Finish What You Start / Act Locally) and follow strict ordering rules. Similarly, architectural disasters disappear when teams respect their 'headlight throw'—limiting every step to the distance illuminated by rapid feedback and preferring replaceable modules over speculative fortune-telling.

### Principles & Heuristics

- **Design with Contracts (Tip 37):** Define explicit preconditions, postconditions, and invariants—be strict in what you accept and minimal in what you promise. *(Clear contracts stop programming by coincidence, localize bug blame at the exact boundary violated, and avoid redundant defensive checks.)*
- **Crash Early & Keep Assertions Live (Tips 38–39):** Fail fast when impossible conditions occur, and keep side-effect-free assertions enabled in production. *(Continuing after an invariant violation silently corrupts persistent state and turns trivial defects into catastrophic data incidents.)*
- **Finish What You Start & Act Locally (Tips 40–41):** Deallocate every resource in the same routine or lexical scope that allocated it, acquiring nested resources in consistent order and releasing in reverse. *(Local symmetric ownership prevents file/connection leaks, dangling handles, and lock-ordering deadlocks even when exceptions fire.)*
- **Small Feedback-Guided Steps Over Fortune-Telling (Tips 42–43):** Never take a step larger than your feedback loop can verify, and optimize for replaceability instead of predicting distant futures. *(Headlight distance is short and Black Swans invalidate long-range speculation; small verified steps keep course corrections cheap.)*

### Inspected Diagrams & Visual Models

#### Chapter 4 Conceptual Blueprint (Topics 23–26) (p. 193) — Pragmatic Paranoia Defense-in-Depth Boundary Model

- **What it shows:** Illustrates how untrusted external input passes through Boundary Validation before entering DBC-guarded internal routines (Precondition -> Routine + Live Assertions -> Postcondition & Invariant), with scoped RAII resource cleanup and supervisor crash recovery.
- **Key insight:** Each defensive mechanism owns a distinct responsibility—mixing user validation with assertions or preconditions creates brittle code, while layering them cleanly yields rock-solid systems.

```text
  Untrusted Input (User / HTTP / File)
         |
         v
  [1. Input Validation] --invalid--> Graceful 400 Error (NOT assert!)
         | valid
         v
  [2. DBC Precondition] --violated-> Bug! Crash Early (Caller fault)
         | met
         v
  [3. Local Resource Scope (RAII / with / try-finally)]
      -> Core Logic + Side-Effect-Free Live Assertions
         | exit
         v
  [4. DBC Postcondition + Invariant Check] -> Supervisor / Safe Caller
```

### Worked Practical Examples

#### Design by Contract with Pre/Postconditions & Elixir Guards (Topic 23)

- **Scenario:** A banking deposit service must guarantee that negative amounts or closed accounts can never be silently processed and that every completed deposit actually records a transaction.
- **Implementation:** Express preconditions and postconditions directly in Clojure `:pre`/`:post` maps or dispatch rules via Elixir guard clauses so out-of-contract calls fail immediately at the call boundary.

```text
;; Clojure Design by Contract (Topic 23, p. 193)
(defn accept-deposit [account-id amount]
  {:pre  [(> amount 0.00)
          (account-open? account-id)]
   :post [(contains? (account-transactions account-id) %)]}
  (create-transaction account-id :deposit amount))

# Elixir Guard Clauses (Topic 23, p. 194)
defmodule Deposits do
  def accept_deposit(id, amount) when amount > 100_000, do: escalate_manager(id, amount)
  def accept_deposit(id, amount) when amount > 10_000,  do: report_and_deposit(id, amount)
  def accept_deposit(id, amount) when amount > 0,       do: record_deposit(id, amount)
  # amount <= 0 raises FunctionClauseError immediately!
end
```

- **Outcome:** Invalid states can never propagate downstream as silent NaNs or phantom balances, and the contract doubles as live executable documentation.

#### Fixing the `try...finally` Resource Leak & Allocation Anti-Pattern (Topic 26)

- **Scenario:** A customer update routine opens a file in `read_customer` and closes it in `write_customer`, causing a production file-descriptor leak whenever a conditional branch skips `write_customer`; another routine places `allocate_resource()` inside `try`, crashing in `finally` when allocation fails.
- **Implementation:** Move open and close into the same lexical block (`File.open(...) do |file|`) so the handle is passed as a parameter and automatically closed on block exit; always allocate BEFORE `try` when using manual `try...finally`.

```text
# GOOD (Ruby scoped block — Topic 26, p. 215): Finish What You Start
def update_customer(transaction_amount)
  File.open(@name + '.rec', 'r+') do |file|   # >-- open
    read_customer(file)
    if transaction_amount >= 0.00
      @balance = @balance.add(transaction_amount, 2)
      write_customer(file)
    end
  end                                         # <-- ALWAYS closed!
end

# GOOD (Exception-safe manual balancing — Topic 26, p. 219):
thing = allocate_resource()   # BEFORE try! If this throws, finally won't run.
try {
  process(thing)
} finally {
  deallocate(thing)           # Guaranteed valid `thing`.
}
```

- **Outcome:** Zero leaked file descriptors on early returns or exceptions, elimination of shared mutable `@customer_file` state, and no secondary crash inside `finally`.

### How to Apply

1. Before implementing a public routine or service boundary, write down its Preconditions, Postconditions, and Invariants—and distinguish caller-bug contracts from untrusted user-input validation.
2. Remove noisy catch-log-rethrow blocks and replace silent sentinel fallbacks (like `NaN` or swallowed `null`) with fail-fast errors plus clean `default` branches on switches.
3. Audit all assertions to confirm zero side effects and keep them enabled in production (only selectively profiling and gating proven hot-loop checks).
4. Refactor every open/close, lock/unlock, or begin/commit pair into lexical scopes (RAII, `with`, `using`, blocks) and break large speculative tasks into small feedback-verified steps.

- **Where to use:** Financial ledgers, API boundaries, resource-intensive services (DB pools, file I/O, locks), critical domain state transitions, and any uncertain iterative feature rollout.
- **When to avoid:** Never use assertions to handle expected bad user input or transient network errors (which belong in real error-handling paths), and don't abruptly `exit(1)` a shared multi-tenant process without cleanup/supervision.
- **Verification check:** Are assertions active in production with zero side effects, does every allocated handle close in its owning lexical scope, and does every PR represent a small independently testable step?

### Engineering Trade-Offs

- **Crash early on broken invariants vs. attempt defensive in-place recovery?** Crashing early (especially under a supervisor that restarts clean workers) prevents corrupt state from poisoning databases or cascading silently. Only attempt graceful degradation for *expected* operational faults (timeouts, unavailable downstream), never for impossible corrupted internal state.
- **Leave assertions enabled in production vs. strip them for peak throughput?** Keep assertions on by default in production because tests only cover a tiny fraction of real-world permutations. Only disable a specific expensive assertion (such as O(n) sortedness checks inside a hot loop) after profiling proves it materially impacts latency.

### Input Validation vs. Design by Contract vs. Assertions vs. Exceptions

| Mechanism | What It Guards Against | Who Is At Fault If Triggered | Active in Production? |
| --- | --- | --- | --- |
| Input Validation | Untrusted external user/network/file payloads | External caller / user (expected failure) | Always — returns friendly structured error |
| Design by Contract (Pre/Post/Invariant) | Violated rights/obligations between internal modules | Caller (precondition) or Callee (postcondition/invariant) | Ideally yes (or enforced via guards/types/runtime checks) |
| Assertions | 'Impossible' internal logic states that must never occur | Program bug (never expected runtime condition) | YES — leave on unless profiling proves one check too slow |
| Exceptions / Result Errors | Exceptional operational faults (I/O, timeout, missing file) | Environment or runtime boundary | Always — propagate cleanly to boundary/supervisor |

### Anti-Patterns & AI-Era Traps

- Silent catch-and-swallow (`catch (e) {}`) or verbose catch-log-rethrow blocks that obscure logic and couple callers to every internal exception class.
- Side effects inside `assert(...)` (like advancing an iterator or mutating state), creating Heisenbugs whenever assertions are toggled.
- Allocating a resource inside `try { r = open(); ... } finally { close(r); }`, which throws a secondary crash if `open()` fails.
- AI-agent 'fortune-telling' over-engineering: prompting an LLM to scaffold a generic multi-cloud plugin framework for hypothetical features six months away instead of taking small verified steps.

### Big-Picture Connections

- **philosophy-design** (Define Errors Out of Existence & Strategic Exception Design): Ousterhout minimizes unnecessary error cases by tightening module semantics, complementing Topic 23–24's crisp contracts and avoidance of catch-and-release exception clutter.
- **ai-engineering** (Guardrails, Output Contracts & Iterative Evaluation): In LLM apps where non-deterministic outputs violate assumptions constantly, DBC-style schema contracts, production assertions/guardrails, and small eval-verified steps (Topic 27) are indispensable.

