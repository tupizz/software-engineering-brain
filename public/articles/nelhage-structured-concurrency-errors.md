# ART-41 · From error-handling to structured concurrency

> How asking a single practical question—where should an unhandled error in a concurrent task go?—inevitably derives task trees, cancellation, and structured concurrency, and why it pays off on Day 0 of development.

- **Author / Organization:** Nelson Elhage · Nelson Elhage
- **Published:** 2026-03-23
- **Track:** Engineering Practice
- **Original Source:** https://blog.nelhage.com/post/concurrent-error-handling/
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/nelhage-structured-concurrency-errors
- **Verification Proof:** 10/10 independent Q&A · Ledger 13/14 extracted (1 skipped)

## Understanding the Article

- **Problem solved:** Single-threaded programs enjoy a universal, battle-tested error model—propagate up the call stack while unwinding frames to clean up resources—whereas concurrent programs lack a single caller or stack. Every naive default fails badly: keeping the process alive (Python/Java threads) leaves half-dead, untested states and exit-code-0 lies; aborting the whole process (Go/Rust/C++) lets a trivial background panic kill a critical daemon; and unawaited futures (`asyncio.Task`) silently swallow exceptions into inexplicable deadlocks.
- **Target audience:** Backend, systems, and platform engineers writing concurrent services or CLI tools in Python, Go, Rust, Java, or C++, as well as engineering leads evaluating why async/multithreaded codebases feel brittle to debug even during early prototyping.
- **Central argument:** Structured concurrency is not an abstract academic elegance—it is the logical, minimal solution to concurrent error-handling. Once you require every spawned task to have a lexical parent that awaits its errors, you immediately hit deadlocks and sibling resource leaks unless you add reciprocal cancellation across the task tree. That exact triad—scoped parent-child task lifetimes, automatic sibling/parent cancellation on error, and guaranteed cleanup wait before re-raising—is structured concurrency (`asyncio.TaskGroup`, Trio nurseries, Go `errgroup`), and its biggest immediate payoff is turning silent hangs into fast, debuggable stack traces during everyday development.
- **Progression:** Elhage opens with the single-threaded stack-unwinding consensus, demonstrates why both mainstream concurrent crash defaults fail (via a Python 3.11 threading demo and a production Go monitoring goroutine incident), inspects Python `asyncio`'s waitable `Task` handles and their silent-swallowing flaw, derives a scoped `TaskLauncher` context manager, exposes the twin problems of deadlocks (a 4-job `asyncio.Event` hang) and sibling resource leaks, accepts the hard necessity of cancellation to build a 4-step cancelling task tree, reveals this exact structure as Structured Concurrency (2016, Trio/njs, Python 3.11 `TaskGroup`, Go `errgroup`), and closes by reframing error-handling as a Day-0 developer-experience multiplier.

### How to Explain to Humans

Think of single-threaded error handling like a chain of command: when someone drops a crate, the boss immediately hears about it and every station on the way up cleans its workbench. Unstructured threads break that chain—either the worker quietly vanishes while the shift finishes and reports 'success', or one tripped intern evacuates the entire factory. Structured concurrency restores the chain of command for concurrent teams: every task belongs to a supervisor block, and if anyone fails, the supervisor immediately whistles for every sibling to stop, clean up, and report out before escalating the error upstairs.

### How LLMs Should Operationalize This

Operationalize this article whenever authoring, reviewing, or debugging concurrent code: forbid fire-and-forget background task spawning (`threading.Thread(...).start()`, unawaited `asyncio.create_task`, bare `go func()`) without an enclosing lifetime scope; enforce structured concurrency primitives (`asyncio.TaskGroup` in Python 3.11+, Trio nurseries, Go `errgroup.WithContext`) so that any error in a child or parent cancels all sibling tasks, allows normal cleanup (`finally`/`defer`/context managers) via cancellation propagation, waits for all children to exit before leaving the scope, and re-raises errors to the enclosing caller; never buffer concurrent errors until whole-job completion when fast failure visibility matters.

## Core Principles

- **Every Concurrent Task Must Belong to a Lexical Parent:** Enforce the invariant that whoever spawns a concurrent task is responsible for awaiting its completion and receiving its escaped errors within a bounded lexical scope.
- **Waiting Without Cancellation Trades Leaks for Deadlocks:** Merely awaiting child tasks on scope exit fails whenever the parent blocks on work from a dead child or waits unboundedly for siblings; prompt error response and resource cleanup both require reciprocal cancellation.
- **Route Cancellation Through Standard Cleanup Mechanics:** Make cancellation surface at well-defined cooperative or checked points (e.g., `await` with `CancelledError`, Go `Context`) so existing `finally`, context manager, `drop`, or `defer` cleanup idioms work automatically.
- **Structured Error-Handling Is a Day-0 Dev-Loop Tool, Not Just Production Hardening:** Adopting structured concurrency immediately accelerates early prototyping by turning typos and logic bugs into fast, visible stack traces instead of silent hangs or delayed end-of-pipeline error dumps.

---

## 1. From Single-Threaded Stack Unwinding to the Two Broken Defaults of Concurrent Crashes

- **Original heading:** Introduction & Unhandled errors
- **URL:** https://software-engineering-brain.vercel.app/articles/nelhage-structured-concurrency-errors#single-threaded-unwinding-to-unhandled-concurrent-errors

> **Plain idea:** Single-threaded languages converged on one clean rule: bubble an error up the call stack while unwinding each frame to clean up resources. Once a program runs multiple concurrent tasks with no shared call stack, both obvious defaults fail: letting the process keep running hides bugs behind silent exit-0 lies and deadlocks, while crashing the whole process lets one trivial monitoring bug take down a critical daemon.

### Full Theory & Reasoning

In single-threaded programming, the industry has converged on a single unifying error-handling pattern despite wildly different surface syntaxes: when an error occurs, propagate it up the call stack until a frame handles it, unwinding intermediate stack frames in order so every frame can release resources. This describes explicit exceptions with RAII, `finally` blocks, and Python context managers (C++, Python, Java), explicit return values in Rust (`Result`, the `?` operator, and `drop` on unwind), Go's `if err != nil { return err }` paired with `defer`, and even modern C's `goto error` idiom seen throughout the Linux kernel. That convergence was not inevitable—older or mostly-abandoned models included Lisp's restarts, C's `longjmp` (a much lower-level primitive that can be used to help implement exceptions and unwinding, but by itself admits a wide variety of alternate patterns), UNIX signals/traps, and Visual Basic's `on error` clause—and stack unwinding itself only became possible after the structured call stack was invented and popularized.

Elhage frames the core problem around logical concurrency rather than hardware parallelism, defining a 'task' as a separate linear sequence of execution that may be interleaved in time with any number of other such sequences (using Python examples because Python supports both OS threading and cooperative asynchrony). When an unhandled error escapes a task in a concurrent program, there is no single call stack to unwind to an entrypoint. Language runtimes broadly split into two default behaviors: (1) print the error, terminate only that thread, and keep running until the main or non-daemon threads finish (Java, Python); or (2) print the error and immediately terminate the entire process (Go, Rust, C++).

A minimal Python 3.11.0 script (`exception_thread.py`) exposes the failure of option (1): `main()` starts `threading.Thread(target=background_thread).start()`, sleeps 5 seconds (`time.sleep(5)`), and prints `All done, exiting!`, while `background_thread()` immediately raises `ValueError("oops")`. Even though the traceback prints right away, the program sits for the full 5-second sleep (`0.03s user`, `0.02s system`, `0% cpu`, `5.124 total`), prints `All done, exiting!`, and exits with status `$? = 0`. Continuing after a dead task places the process in an almost certainly untested, unanticipated state where sibling tasks waiting on the dead thread risk deadlocking—and during local development, trivial developer mistakes (typos, simple logic errors, and other local messups) keep the process running, forcing manual restarts while other tasks bury the traceback in terminal scrollback.

Option (2)—killing the entire program—is equally unsatisfactory as a blunt hammer. Elhage recounts personally responding to high-severity production incidents where the proximate cause was an unhandled panic in a background monitoring goroutine crashing a critical daemon, when the operators would much rather have kept the core work running uninterrupted. Neither 'ignore the dead task and carry on' nor 'nuke the entire process globally' respects the actual blast-radius boundary of concurrent work.

### Principle & Rule

- **Reject Both Silent Continuation and Unscoped Global Process Aborts:** Never rely on raw thread/goroutine crash defaults for concurrent error policy; route task failures to an explicit owning boundary that decides whether to isolate, recover, or escalate. *(Silent continuation creates untested zombie processes and false zero exit codes, whereas unscoped process crashes turn non-critical helper panics into total service outages.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Single-threaded unwinding spans C++/Python/Java (exceptions + RAII/`finally`/context managers), Rust (`Result`, `?`, `drop`), Go (`if err != nil { return err }`, `defer`), and modern C (`goto error`, e.g., Linux kernel).
- Mostly-abandoned alternatives cited: Lisp restarts, C `longjmp` (fn1: lower-level primitive usable to help implement exceptions and unwinding, but by itself admitting a wide variety of alternate patterns), UNIX signals ('trap' mechanisms), and Visual Basic's `on error` clause; unwinding also required inventing the structured call stack.
- Focus is logical concurrency, not hardware parallelism; 'task' means a separate linear sequence of execution that may be interleaved in time with any number of other such sequences (fn2); Python is used for concreteness because it supports both threading and cooperative asynchrony (fn3).
- Two mainstream unhandled-error defaults: terminate thread & continue (Java, Python) vs. terminate entire program immediately (Go, Rust, C++).
- In `exception_thread.py` (Python 3.11.0), `background_thread` raises `ValueError("oops")`, `main()` sleeps 5s (`0.03s user`, `0.02s system`, `0% cpu`, `5.124 total`), prints `All done, exiting!`, and exits with `$? = 0`.
- Elhage personally responded to high-severity incidents where an unhandled panic in a background monitoring goroutine crashed a critical daemon when keeping the real work alive would have been far preferable.
- Letting the program continue leaves it in an almost certainly untested state (risking deadlocks) and hurts development (typos and simple logic errors keep the program running, requiring manual restarts while exceptions get buried in scrollback).

**What we infer for engineering:**
- The Go monitoring-goroutine incident illustrates that error propagation and fault isolation are complementary: you need a structured supervisor boundary both to propagate critical failures upward AND to explicitly catch/contain non-critical telemetry failures before they reach the process root.
- Returning exit code `0` after a background thread exception is especially hazardous in CI pipelines and batch scripts, which silently mark failed jobs green and promote corrupted outputs.

*The Go daemon/monitoring containment example below is an original creation contrasting an unscoped panic crash with an explicit fault-containment boundary.*

### Worked Example (Original Created Example): Explicit Fault Boundary for a Non-Critical Background Monitor vs. Critical Daemon

- **Scenario:** A Go network daemon launches a background metrics exporter goroutine. A nil-pointer bug in metrics formatting triggers a panic during a traffic spike.
- **Implementation:** Instead of letting a bare `go exportMetrics()` crash the entire process (or silently vanishing in Python), run the monitor under a supervised wrapper that converts panics into structured errors reported to the supervisor boundary—which explicitly decides to log, increment a health metric, and restart with backoff without killing the serving loop.

```text
// Unscoped Go default: one bug in monitoring kills the whole daemon
// go exportMetrics(ctx) // <- unhandled panic crashes entire process!

// Explicit boundary: convert panic -> error & contain non-critical subsystem
func runIsolatedMonitor(ctx context.Context, onFailure func(error)) {
    defer func() {
        if r := recover(); r != nil {
            onFailure(fmt.Errorf("monitor panic (contained): %v", r))
        }
    }()
    if err := exportMetrics(ctx); err != nil && ctx.Err() == nil {
        onFailure(err)
    }
}
```

- **Outcome:** Critical request serving stays online during telemetry bugs while the error is surfaced loudly through an explicit supervisory policy rather than silently swallowed.

### How to Apply Step by Step

1. Audit existing code for bare background spawns (`threading.Thread(...).start()`, raw `go func()`, detached Java `Thread`) that rely on language-default crash semantics.
2. Classify each concurrent task's blast radius: should its failure abort the enclosing operation, or is it an explicitly isolated auxiliary subsystem (like optional telemetry)?
3. Verify CLI tools and batch jobs propagate any critical background task failure into a non-zero process exit code.
4. In Go/Rust/C++, wrap auxiliary non-critical tasks in an explicit panic-to-error boundary so they report errors to a supervisor instead of crashing critical daemons.

- **Where to use:** Any multithreaded or multi-goroutine application, CLI, daemon, or batch worker where background tasks run alongside primary business logic.
- **When NOT to use:** Purely single-threaded scripts with no concurrent tasks, where standard call-stack unwinding already enforces propagation and cleanup.
- **Verification check:** Inject a synthetic exception/panic in a background task during an integration test and verify that the expected owning boundary catches or escalates it immediately—never exiting with code `0` on a critical failure and never crashing an unrelated critical daemon on an isolated monitor failure.

### Trade-Offs

- **Continue process on thread crash (Java/Python) vs. crash entire process (Go/Rust/C++)?** Continuing preserves unrelated work at the cost of untested zombie states, silent deadlocks, false exit-0 results, and painful dev-loop debugging; crashing guarantees loud failure at the cost of turning minor auxiliary bugs (like a monitoring goroutine panic) into severe outages. Neither replaces explicit scoped ownership.
- **Implicit stack unwinding vs. explicit error-return plumbing?** Exceptions (`try`/`finally`), Rust `Result`/`?`, Go `err`/`defer`, and C `goto error` differ ergonomically in single-threaded code, but all rely on the exact same structural premise—a caller-callee call stack—which breaks down identically once concurrency splits execution into independent tasks.

### Common Mistakes & Anti-Patterns

- Spawning fire-and-forget `threading.Thread(...).start()` workers in Python/Java and trusting process exit code `0` as proof that background work succeeded.
- Launching unrecovered auxiliary goroutines (metrics, logging, health checks) inside a critical Go daemon where one nil-pointer dereference kills the entire production service.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Reinforces PRAG's 'Crash Early' principle: letting a program limp forward in an untested, corrupted state after a background failure causes worse harm than surfacing the error cleanly at a defined boundary.
- **[extends] philosophy-design** (define-errors-out-of-existence): Extends Ousterhout's error-handling design lens into concurrency: before scattering ad-hoc try/catch wrappers everywhere, fix the structural execution model so unhandled task crashes cannot silently vanish.

---

## 2. From Waitable `asyncio.Task` Handles to Enforced Parent-Child Task Scopes

- **Original heading:** Where do I deliver the error? & What if we always waited on tasks?
- **URL:** https://software-engineering-brain.vercel.app/articles/nelhage-structured-concurrency-errors#task-handles-and-scoped-task-hierarchies

> **Plain idea:** Python's `asyncio` tries a flexible 'third way': every task is an object you can await to receive its exception. That works only if you remember to await every task—forgetting turns exceptions into silent, mysterious hangs. Turning task spawning into an async context manager (`TaskLauncher`) enforces 'whoever spawns a task must wait on it', restoring a parent-child hierarchy where errors bubble up just like a call stack.

### Full Theory & Reasoning

In single-threaded code, the destination for an unhandled error is obvious: 'the caller.' In concurrent code, spawned tasks do not return to a caller, creating the routing question: where should an escaped error be delivered? Python's `asyncio` offers an unopinionated 'third way' distinct from both thread-local continuation and whole-process crashes: each concurrent task is represented as a first-class `Task` object that can be awaited like an event, lock, or socket. Waiting on a `Task` blocks until it finishes and redelivers any exception raised inside that task directly to whoever awaits it.

While that unopinionated design gives developers flexibility to choose who handles errors, it carries a steep default trap. If nobody ever awaits a `Task` and that task raises an exception, the exception is effectively swallowed until program exit, when the runtime finally prints a warning. Worse, if another task is waiting on the dead task indirectly—for example, waiting for items to arrive via a queue—the program never exits and simply hangs forever, silent and inscrutable. Elhage notes that while not literally true, the mental model 'by default, `asyncio` completely swallows exceptions off the main task' accurately reflects many developers' day-to-day experience.

The `asyncio` model works well whenever you actually await every `Task`—so the next design move is enforcing that invariant structurally via a simple ownership rule: if you spawn a task, you are responsible for waiting on it. Elhage first sketches a hypothetical single-task async context manager (`async with asyncio.create_task(background_task()) as task:`, explicitly noted as not real Python API) that awaits the task and re-raises any exception upon leaving the `async with` block.

Because real programs regularly launch multiple or dynamically sized sets of tasks, Elhage generalizes the sketch using the idiom of Python's `contextlib.ExitStack`: a multi-task async context manager (`async with TaskLauncher() as tasks:`) where tasks are spawned only via `tasks.create_task(...)` and every spawned task is awaited before exiting the block. Restricting task creation to `TaskLauncher` establishes an explicit parent-child tree: every task belongs to a clear parent responsible for awaiting its escaped exceptions. Any unhandled exception bubbles upward through the parent-child hierarchy until caught or until it bottoms out in the root task and `asyncio.run`, turning concurrent error propagation back into something closely resembling the familiar single-threaded call stack.

### Principle & Rule

- **Bind Task Lifetime to Lexical Scope Ownership:** Replace unowned fire-and-forget task creation with a scoped launcher (inspired by `ExitStack`) so every spawned task has an explicit parent guaranteed to await its outcome. *(Unawaited handles rely on programmer memory and silently swallow errors into hangs, whereas lexical scopes turn task ownership into a structural invariant.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Concurrent tasks have no caller to return errors to; Python `asyncio` takes a 'third way' by representing tasks as waitable `Task` objects (like events, locks, or sockets) that redeliver exceptions to anyone waiting on them.
- Downside: if no one waits on a `Task` that raises an exception, the exception is effectively swallowed until program exit (when a warning prints); if another task waits on it via a queue, the program hangs forever, silent and inscrutable.
- Author's practical mental model: 'by default, `asyncio` completely swallows exceptions off the main task' (not literally true, but accurately captures many developers' experiences).
- Simple invariant: if you spawn a task, you are responsible for waiting on it; sketched first as a non-real single-task `async with asyncio.create_task(background_task()) as task:`, then generalized via `contextlib.ExitStack` idiom into `async with TaskLauncher() as tasks:` with `tasks.create_task(...)`.
- Spawning only via `TaskLauncher` creates a clear parent-child hierarchy where unhandled exceptions bubble upward until caught or bottoming out in the root task and `asyncio.run`.

**What we infer for engineering:**
- In addition to swallowing exceptions, unreferenced `asyncio.create_task(...)` objects in CPython can even be garbage-collected mid-flight unless stored in a strong reference set—another structural bug eliminated automatically when tasks live inside a parent scope.
- The `ExitStack` analogy highlights why dynamic fan-out needs a container object passed into the `async with` body rather than one nested `with` block per task.

*The queue producer-consumer comparison below is an original creation contrasting a raw unawaited `asyncio.create_task` hang against scoped task ownership.*

### Worked Example (Original Created Example): Replacing an Unawaited `asyncio.create_task` Queue Hang with a Scoped Task Owner

- **Scenario:** A producer coroutine fetches records and pushes them into an `asyncio.Queue` consumed by `main()`. When the producer hits a malformed payload and raises `KeyError`, the consumer waits on `queue.get()` forever.
- **Implementation:** Ban bare `asyncio.create_task(producer(q))` calls and place both producer and consumer inside an enclosing structured scope (`asyncio.TaskGroup` in Python 3.11+) so the producer has a parent that immediately receives its failure.

```text
# BAD: producer crashes -> exception swallowed -> consumer hangs forever on q.get()
async def broken_pipeline():
    q = asyncio.Queue()
    asyncio.create_task(producer(q))  # unawaited handle!
    while (item := await q.get()) is not None:
        process(item)

# BETTER: scoped parent owns both tasks (with cancellation, see Section 4)
async def scoped_pipeline():
    q = asyncio.Queue()
    async with asyncio.TaskGroup() as tg:
        tg.create_task(producer(q))
        tg.create_task(consumer(q))
```

- **Outcome:** Every background coroutine has an explicit lexical parent; no exception can sit unawaited until process shutdown while consumers hang indefinitely.

### How to Apply Step by Step

1. Search the codebase for raw `asyncio.create_task`, `loop.create_task`, `Promise` calls without `await`/`.catch`, or detached `Future` spawns.
2. Introduce a single scoped task-group / nursery entry point for each logical concurrent operation rather than spawning tasks globally.
3. Pass the task-group handle explicitly as a parameter when helper functions need to spawn background subtasks so lifetime ownership stays visible in function signatures.
4. Ensure the root entrypoint (`asyncio.run` or top-level supervisor) catches and logs/reports unhandled errors cleanly with a non-zero exit code.

- **Where to use:** Async Python services, producer-consumer pipelines, request fan-outs, and any concurrent code using waitable task/future handles.
- **When NOT to use:** Do not stop at a wait-only `TaskLauncher` without cancellation—as Section 3 proves, awaiting on scope exit without cancellation still deadlocks when the parent awaits child progress.
- **Verification check:** Enable strict linting or code-review rules flagging unowned `asyncio.create_task` calls, and confirm that raising a synthetic error inside any spawned task propagates out of the enclosing scope rather than printing `Task exception was never retrieved` at exit.

### Trade-Offs

- **Unopinionated waitable `Task` handles vs. enforced lexical parent scopes?** Unopinionated handles let tasks outlive their creator freely, which suits fire-and-forget hacks but makes dropped exceptions and silent hangs the default failure mode. Enforced lexical scopes restrict lifetimes to a tree, trading away arbitrary task detachment for guaranteed error delivery.
- **Single-task `async with` vs. `ExitStack`-style multi-task launcher?** A single-task context manager handles fixed pairs cleanly but cannot express dynamic fan-out counts; an `ExitStack`-style container handles arbitrary N tasks uniformly at the cost of holding a collection of child tasks inside one lifecycle boundary.

### Common Mistakes & Anti-Patterns

- Calling `asyncio.create_task(coro())` without storing or awaiting the returned `Task` inside a managed scope, hoping it will 'just run in the background.'
- Relying on Python's interpreter-shutdown warning ('Task exception was never retrieved') to notice bugs in long-lived servers that never shut down cleanly.

### Knowledge Connections

- **[confirms] philosophy-design** (better-together-or-better-apart): Confirms Ousterhout's principle that tightly coupled lifecycle operations (spawning a task and awaiting its error/completion) belong together inside one abstraction rather than separated across call sites.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Matches PRAG's 'Finish What You Start' resource-allocation rule: the same lexical scope that allocates a concurrent execution task should take responsibility for retiring it.

---

## 3. Why Wait-on-Exit Scopes Still Fail: Fan-Out Deadlocks and Sibling Resource Leaks

- **Original heading:** Two problems (Deadlocks & Resource leaks)
- **URL:** https://software-engineering-brain.vercel.app/articles/nelhage-structured-concurrency-errors#deadlocks-and-resource-leaks-without-cancellation

> **Plain idea:** Simply making a parent scope wait for all child tasks on exit is not enough. If the parent blocks inside the block waiting for a child that already crashed, it deadlocks before ever reaching exit; and if one child fails while siblings keep running, those sibling tasks become leaked resources—yet blindly waiting for them to finish only makes deadlocks far worse.

### Full Theory & Reasoning

At first glance, `TaskLauncher` appears to solve concurrent error handling by guaranteeing the parent will eventually wait on every child task when exiting the `async with` block. Elhage exposes why that promise breaks down in practice through two serious, tightly linked failure modes: deadlocks and resource leaks.

First, deadlocks: the parent only waits on its children *if* the parent actually reaches the exit of the context manager. In real concurrent programs—especially fan-out / fan-in patterns—the parent spawns tasks and then waits inside the block for those tasks to produce results or signal completion. Elhage illustrates this with a stylized 4-job script: `main()` opens `async with TaskLauncher() as tasks:`, creates four `asyncio.Event()` objects (`range(4)`), spawns `do_work(i, done)` for each, and then loops `for ev in events: await ev.wait()`. Because `do_work` raises `ValueError("Oops, job 1 failed!")` when `job_id == 1` before calling `done_event.set()`, `events[1]` is never set. `main()` hangs forever on `await ev.wait()`, never exits `TaskLauncher`, and never discovers the exception. As Elhage clarifies in footnote 4, while this specific toy can be patched by deleting the `asyncio.Event`s and calling `asyncio.gather` on the `Task` objects directly, that ad-hoc fix breaks down whenever there is no clean 1:1 mapping between 'units of work' and 'child tasks.' In practice, developers stumble into this exact deadlock constantly when building concurrent systems.

Second, resource leaks: in single-threaded programs, error recovery is not just unwinding control flow—it means undoing or cleaning up in-flight state associated with the failed operation (freeing memory, closing file handles, restoring data structures to a consistent state). In a concurrent program, the in-flight resources tied to a failed operation include *other active tasks of execution*. If one task inside `TaskLauncher` fails, its sibling tasks must be stopped or given an opportunity to clean up abandoned work rather than running orphaned in the background.

Crucially, the two problems form a vise: the simplest naive fix for resource leaks—having `TaskLauncher` block on exit until every sibling task finishes naturally—dramatically *worsens* the deadlock problem. If sibling tasks are waiting on queues, barriers, or channels fed by the dead task (or simply executing long-running loops), waiting for them to exit peacefully either hangs forever or delays error response for an unbounded duration.

### Principle & Rule

- **Treat Active Sibling Tasks as In-Flight Resources That Require Active Teardown:** Never assume a parent scope can wait passively for sibling tasks or child-signaled events after a failure; any waiting boundary must actively interrupt blocked peers. *(Passive waiting breaks whenever work-units and tasks lack a 1:1 mapping or when sibling tasks communicate through events, queues, or channels that cease making progress after one task dies.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Waiting 'eventually' on exit only works if the parent actually exits the context manager; if the parent awaits work from a child that errored, it deadlocks.
- Stylized fan-out / fan-in example: `main()` uses `TaskLauncher` to launch 4 `do_work(i, done)` tasks (`range(4)`) with `asyncio.Event()`; `job_id == 1` raises `ValueError("Oops, job 1 failed!")` before `done_event.set()`, hanging `for ev in events: await ev.wait()` indefinitely.
- Footnote 4: removing `asyncio.Event`s and calling `asyncio.gather` on `Task` objects fixes this toy bug, but fails when there is no 1:1 mapping between 'units of work' and 'child tasks.'
- Author's experience: it is extraordinarily easy to hit these deadlocks, especially when first developing a concurrent system; a general/automatic pattern is needed rather than ad-hoc fixes.
- Resource leaks: concurrent error recovery must stop or allow cleanup of associated tasks alongside memory, file handles, and data-structure invariants.
- Simply making `TaskLauncher` wait for all spawned tasks before exiting makes the deadlock problem drastically worse.

**What we infer for engineering:**
- The non-1:1 work-to-task caveat applies directly to real worker pools (e.g., 4 worker tasks processing 1,000 queued jobs): `gather` on worker handles cannot notify a parent blocked on per-job `Event`s or `Queue.join()` unless the pool scope cancels the parent or unblocks waiters on worker crash.
- Orphaned sibling tasks don't merely waste CPU/memory—they can continue mutating shared state, holding DB connections, or firing duplicate external HTTP calls for an operation the caller has already aborted.

*The worker-pool `Queue.join()` deadlock diagnostic below is an original creation showing Elhage's non-1:1 work-to-task deadlock scenario beyond the 4-job `Event` toy.*

### Worked Example (Original Created Example): Diagnosing a Non-1:1 Worker-Pool Deadlock (`Queue.join()` + Dead Worker)

- **Scenario:** A batch processor spawns 4 persistent worker tasks pulling 500 items from an `asyncio.Queue` and calls `await queue.join()` inside a wait-only scope. All 4 workers crash on an expired API token before calling `queue.task_done()`.
- **Implementation:** Observe why `asyncio.gather` cannot naively replace `queue.join()` (500 jobs != 4 workers), and verify that only cancelling the parent task when a worker fails breaks the `await queue.join()` freeze.

```text
# DEADLOCK PATTERN (wait-only launcher without parent cancellation):
# 1. Parent enqueues 500 jobs & blocks at `await queue.join()`
# 2. Worker #2 raises AuthExpiredError before `queue.task_done()`
# 3. `queue.join()` NEVER returns -> parent NEVER exits launcher block
# 4. Sibling workers keep hammering expired API -> leaked tasks + hang
#
# STRUCTURAL FIX (requires Section 4 cancellation):
# Scope detects Worker #2 error -> cancels Workers #1,#3,#4 AND cancels Parent
# -> `await queue.join()` immediately wakes with CancelledError
# -> scope awaits all 4 workers' cleanup -> re-raises AuthExpiredError!
```

- **Outcome:** Clarifies why neither `asyncio.gather` nor wait-on-exit scopes generalize to real fan-out/worker-pool architectures without reciprocal cancellation.

### How to Apply Step by Step

1. Audit every `await event.wait()`, `await queue.get()`, `await queue.join()`, or channel receive inside a parent scope to ask: 'What unblocks this line if a worker dies?'
2. Identify every concurrent operation where work items outnumber worker tasks (non-1:1 mapping) so you do not rely on brittle `gather`-only assumptions.
3. Inventory in-flight resources owned by sibling tasks (open sockets, DB transactions, temp files, rate-limited upstream calls) that leak if siblings keep running after a peer fails.
4. Upgrade any wait-only task wrapper to a cancellation-aware structured scope (`asyncio.TaskGroup`, Trio nursery, Go `errgroup.WithContext`).

- **Where to use:** Fan-out / fan-in pipelines, worker pools, multi-stage queues, and any parent task coordinating children via events, barriers, or channels.
- **When NOT to use:** Trivial 1:1 pure-function fan-outs where every unit of work is one self-contained coroutine with no inter-task channels or shared coordination state (though even there, `TaskGroup` is safer than raw `gather`).
- **Verification check:** Write a fault-injection test where job 1 of N raises immediately before signaling its completion event/queue, and assert that the parent aborts within milliseconds with zero lingering sibling tasks.

### Trade-Offs

- **Ad-hoc `asyncio.gather` on 1:1 tasks vs. general cancelling scope?** `gather` removes `Event` boilerplate for simple 1:1 lists, but fails to cancel siblings cleanly by default and breaks down on worker pools or streaming queues where tasks and work items do not map 1:1.
- **Wait passively for all siblings on error vs. leave siblings detached on error?** Detaching siblings leaks tasks and in-flight resources; waiting passively without cancelling them drastically worsens deadlocks. That impossible trade-off is precisely what proves cancellation is necessary.

### Common Mistakes & Anti-Patterns

- Blocking the parent on `await ev.wait()` or `await queue.join()` without wiring child failures to cancel the parent.
- Implementing a homegrown `TaskLauncher` that catches an error and loops `await task` on all remaining siblings without cancelling them first—turning one bug into an infinite hang.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (concurrency): Confirms PRAG's warning that temporal coupling and hidden coordination dependencies (like events and queues across tasks) are primary sources of concurrent deadlocks.
- **[extends] arch-hard-parts** (managing-distributed-workflows): Mirrors workflow failure compensation at the in-process concurrency level: when one branch of a coordinated fan-out fails, sibling work must be actively aborted and cleaned up rather than abandoned.

---

## 4. Reciprocal Cancellation, the 4-Step Task Tree, and the Structured Concurrency Reveal

- **Original heading:** I hate to cancel, but…, A tree of tasks with cancellation & Structured Concurrency
- **URL:** https://software-engineering-brain.vercel.app/articles/nelhage-structured-concurrency-errors#cancellation-and-structured-concurrency-trees

> **Plain idea:** To both wait for complete cleanup AND react immediately to errors, any general composable concurrency paradigm must include cancellation—even though cancellation is notoriously hard. Pairing cancellation with a parent-child task tree yields a 4-step protocol that restores single-threaded error and cleanup semantics, which turns out to be the exact paradigm known since 2016 as Structured Concurrency (`asyncio.TaskGroup`, Trio nurseries, Go `errgroup`).

### Full Theory & Reasoning

Elhage reaches a reluctantly inevitable conclusion: if we want *both* to wait for all child tasks before returning (capturing additional errors and guaranteeing resource cleanup) *and* to respond promptly to any child error without unbounded waiting, we need a general-purpose cancellation mechanism that requests arbitrary tasks to exit early in response to events in another task. While bespoke concurrent programs can sometimes dodge cancellation via ad-hoc protocols and careful reasoning, no general, composable concurrency paradigm can avoid it.

Elhage openly acknowledges why cancellation is unpleasant: it injects an additional, asynchronous error path into virtually every piece of code, making reasoning and testing harder. Historical OS and runtime cancellation APIs—C's `pthread_cancel`, Java's `Thread.stop`, and Ruby's `Thread.terminate`—were notoriously subtle and error-prone at best, or fundamentally unusable at worst. Yet modern designs have made cancellation workable in practice for two reasons: concurrent code already deals with asynchronous events, and newer systems constrain where cancellation happens. Cooperative frameworks like Python's `asyncio` (which has a pervasive cancellation mechanism, fn5) restrict cancellation to explicit `await` points, dramatically shrinking the chaos window; Go takes a different set of trade-offs by encoding cancellation into `context.Context` and requiring code to check it explicitly.

Combining cancellation with the parent-child task tree yields a clean 4-step algorithm for `TaskLauncher`: (1) if *any* task launched by `TaskLauncher` raises an exception—including the **parent task itself** running the context manager body—cancel every other task (all child tasks *and* the parent task itself); (2) let tasks detect cancellation and run normal cleanup by reusing standard error-handling mechanics (e.g., raising `CancelledError`, which tasks can catch and re-raise, or letting `finally` blocks and context managers unwind); (3) on exit from the `TaskLauncher` context, wait for *all* child tasks to exit—whether successfully, with an unhandled exception, or due to cancellation; (4) finally, if any child raised an error, re-raise it into the parent task. With this protocol, concurrent errors propagate, catch, and trigger single-threaded cleanup idioms uniformly, at the explicit structural cost that tasks must nest into a parent/child hierarchy with nested lifetimes.

Elhage then reveals the punchline: this exact paradigm—a tree of tasks with nested lifetimes and automatic cancellation up and down the tree—is **Structured Concurrency**. Though he had not seen another essay derive it strictly from error-handling, Elhage notes that many of the underlying ideas and components have a long lineage: the concept was first named (as far as he knows) in 2016 (he does not name the 2016 coiner in the text) and best popularized by the **Trio** framework and the classic in-depth essay by **njs** (Trio's creator and lead maintainer). Production implementations already ship in mainstream ecosystems: Python 3.11+ added `asyncio.TaskGroup` (a production-ready version of the `TaskLauncher` sketch), Trio calls the construct a **nursery**, and Go's `errgroup` package provides essentially the same semantics on top of Go's `context` package. Other concurrency challenges certainly remain, but writing programs in this style makes correct, safe concurrent code dramatically easier to achieve.

### Principle & Rule

- **Enforce the 4-Step Cancelling Task-Tree Invariant:** Use structured concurrency scopes (`asyncio.TaskGroup`, Trio `nursery`, Go `errgroup.WithContext`) so any child or parent failure triggers reciprocal cancellation, standard resource cleanup, a full exit barrier for all children, and upward error propagation. *(Bounded cancellation points (`await` or explicit `Context`) avoid the memory/invariant corruption of preemptive kills (`Thread.stop`/`pthread_cancel`) while guaranteeing no orphaned tasks or indefinite hangs escape a scope.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Simultaneously waiting for all child tasks (for errors & cleanup) and responding promptly without unbounded wait requires a general-purpose cancellation mechanism; bespoke code can avoid it ad-hoc, but a general composable paradigm cannot.
- Cancellation is hard because it adds an asynchronous error path virtually everywhere; historical mechanisms—C `pthread_cancel`, Java `Thread.stop`, Ruby `Thread.terminate`—were subtle/error-prone at best or fundamentally unusable at worst.
- Modern cancellation is workable: cooperative systems like Python `asyncio` (which has a pervasive cancellation mechanism, fn5) restrict cancellation to `await` points; Go encodes cancellation into `Context` with explicit checking and different trade-offs.
- 4-step cancelling task tree: (1) any error in a child OR the parent cancels every other task (children AND parent); (2) tasks detect cancellation and clean up via normal error idioms (`CancelledError` catch/re-raise, `finally`, context managers); (3) on exit, wait for all children to exit (success, error, or cancellation); (4) re-raise child error(s) into the parent.
- Trade-off: requires nesting tasks into a parent/child hierarchy with appropriately nested lifetimes.
- Named 'Structured concurrency' (many ideas/components have a long lineage; first named in 2016 as far as the author knows, without naming a 2016 coiner in the text), best popularized by Trio and the in-depth essay by `njs` (Trio's creator and lead maintainer).
- Production equivalents: Python 3.11+ `asyncio.TaskGroup`, Trio 'nursery', Go `errgroup` built on Go's `context` package.

**What we infer for engineering:**
- Because multiple sibling tasks can fail concurrently during cancellation teardown, Python 3.11+ pairs `TaskGroup` with `ExceptionGroup` / `except*`, whereas Go's `errgroup.Wait()` returns the first non-nil error—a key API difference engineers must account for when porting patterns across languages.
- Catching `CancelledError` in Python (or ignoring `ctx.Done()` in Go) without re-raising or exiting breaks the entire structured-concurrency liveness contract and reintroduces the exact hangs the tree was designed to prevent.

*The side-by-side Python 3.11 `asyncio.TaskGroup` and Go `errgroup.WithContext` implementations below are original creations demonstrating Elhage's 4-step cancelling task tree on the 4-job fan-out problem.*

### Worked Example (Original Created Example): Production Structured Concurrency in Python 3.11 (`TaskGroup`) and Go (`errgroup`)

- **Scenario:** Four concurrent jobs hold network connections and signal completion; job 1 fails immediately while jobs 0, 2, and 3 are still running and must close their connections cleanly without hanging the parent.
- **Implementation:** Use `asyncio.TaskGroup` in Python (with `async with` / `finally` cleanup on `CancelledError`) or `errgroup.WithContext` in Go (checking `ctx.Done()` and using `defer` cleanup) so sibling cancellation, exit barrier, and error re-raising are automatic.

```text
# Python 3.11+ (asyncio.TaskGroup)
async def do_work(job_id: int) -> None:
    conn = await open_conn(job_id)
    try:
        if job_id == 1:
            raise ValueError("Oops, job 1 failed!")
        await process_job(conn, job_id)  # awaits -> cooperative cancel point
    finally:
        await conn.close()  # runs on success, error, OR CancelledError

async def main() -> None:
    async with asyncio.TaskGroup() as tg:
        for i in range(4):
            tg.create_task(do_work(i))
    # Reaches here ONLY if all 4 succeeded; otherwise cancels siblings,
    # awaits all finally cleanups, and raises ExceptionGroup!

// Go (golang.org/x/sync/errgroup + context)
g, ctx := errgroup.WithContext(parentCtx)
for i := 0; i < 4; i++ {
    id := i
    g.Go(func() error {
        conn, err := openConn(ctx, id)
        if err != nil { return err }
        defer conn.Close() // runs on normal exit, error, or ctx cancellation
        return processJob(ctx, conn, id)
    })
}
if err := g.Wait(); err != nil { return err }
```

- **Outcome:** Job 1's error cancels jobs 0, 2, and 3 immediately at their next `await` / `ctx.Done()` check, runs every connection `close()` cleanup, waits until all 4 tasks finish unwinding, and surfaces the error cleanly to the caller.

### How to Apply Step by Step

1. Adopt your runtime's native structured-concurrency primitive (`asyncio.TaskGroup` in Python 3.11+, Trio `open_nursery()`, Go `errgroup.WithContext`).
2. Thread cancellation tokens (`ctx context.Context` in Go) or cooperative `await` points through every I/O call and long loop so sibling tasks exit promptly when cancelled.
3. Keep resource cleanup in standard unwinding constructs (`finally`, `async with`, `defer`, RAII/`drop`) and NEVER swallow `CancelledError` without re-raising.
4. Design task hierarchies with nested lifetimes: pass a parent nursery/`TaskGroup` inward only when a callee's background task is genuinely meant to share that outer lifetime.

- **Where to use:** Every concurrent fan-out, request handler spawning helper tasks, background pipeline, or service lifecycle manager in Python, Go, and other structured-concurrency-capable runtimes.
- **When NOT to use:** Do not force truly independent tenant/request lifetimes into one shared cancelling group where one failing client request would cancel every other client's request—each independent request should own its own isolated task tree.
- **Verification check:** Test both failure directions: (1) a child raises an exception and cancels the parent + siblings, and (2) the parent raises an exception inside the scope body and cancels all children; verify all cleanup hooks execute before the scope exits.

### Trade-Offs

- **Cooperative implicit cancellation (`asyncio` `await` + `CancelledError`) vs. explicit token checking (Go `context.Context`)?** Implicit `await`-point cancellation reduces plumbing boilerplate and propagates automatically across nested async libraries, but means almost any `await` can raise `CancelledError` (including inside cleanup code unless shielded carefully). Go's explicit `Context` makes every cancellation point visible and local, at the cost of verbose `ctx` threading and the risk of ignoring `ctx.Done()` in tight loops.
- **Strict nested task lifetimes vs. freely detached background tasks?** Structured concurrency imposes real architectural discipline—a function cannot silently spawn a background task that outlives its return unless the caller explicitly hands it an outer nursery/`TaskGroup`. That constraint prevents invisible leaks and dangling state at the cost of upfront lifetime design.

### Common Mistakes & Anti-Patterns

- Writing a bare `except Exception:` (or worse, `except BaseException:`) in Python async code that accidentally catches and suppresses `CancelledError`, breaking scope teardown.
- Using `errgroup.Group{}` without `errgroup.WithContext` in Go—or passing `context.Background()` instead of the group's derived `ctx` into child I/O calls—so sibling goroutines never notice a peer's failure.

### Knowledge Connections

- **[updates] pragmatic-programmer** (concurrency): Updates PRAG's concurrency chapter with modern structured-concurrency primitives (`asyncio.TaskGroup`, Trio nurseries, Go `errgroup`) that eliminate whole classes of orphaned tasks and shutdown races.
- **[confirms] philosophy-design** (modules-should-be-deep): A `TaskGroup` or nursery is a textbook deep module: behind a tiny `async with` interface it hides child registration, reciprocal cancellation, barrier waiting, and error aggregation.

---

## 5. Coda: Why Structured Error-Handling Pays Off on Day 0, Even in Throwaway Prototypes

- **Original heading:** Coda: Why error-handling?
- **URL:** https://software-engineering-brain.vercel.app/articles/nelhage-structured-concurrency-errors#error-handling-as-development-experience

> **Plain idea:** Engineers usually treat error-handling as a 'production robustness' chore you add later for scale or weird network inputs. Elhage flips that framing: structured concurrency pays its biggest immediate dividend in the messy early dev loop—churning through typos and 'dumb bugs' fast—because without it, trivial mistakes become deadlocks, swallowed exceptions, or errors hidden until the entire run finishes.

### Full Theory & Reasoning

Programmers routinely categorize error-handling as a 'serious software' or 'production' discipline—something you invest in for scale, high reliability, multi-environment deployments, or adversarial network inputs. While all of those production concerns are genuinely important, Elhage explains that his entire path to structured concurrency started from the exact opposite end of the software lifecycle: the developer experience (DX) of writing brand-new code from scratch.

Every new program—concurrent or single-threaded—goes through an intense early phase dominated by 'dumb bugs' (typos, misnamed fields, simple logic slips) where productivity depends on running a tight inner loop: 'run program, see dumb bug, fix dumb bug.' In single-threaded code, standard stack unwinding serves this inner loop effortlessly: a dumb bug immediately prints a crisp stack trace and exits so you can fix it and re-run within seconds.

Outside a structured concurrency framework, that simple dev loop breaks down painfully. Dumb bugs that should crash immediately with a readable traceback instead morph into mysterious deadlocks, silently swallowed task failures, or hung processes whose errors get scrolled off-screen by noisy sibling tasks. Even worse, seemingly 'natural' ad-hoc error-handling attempts frequently degrade DX further: Elhage cites the common instinct to forward errors down a pipeline so they can be collected and logged in one place at the end of a large concurrent operation. While functional on paper, that pattern means you do not learn about *any* failure until the entire concurrent job finishes—making interactive debugging miserable.

Consequently, adopting structured concurrency—either through a native library (`TaskGroup`, nursery, `errgroup`) or simply as a guiding mindset and design pattern when no library exists in your environment—pays dividends almost immediately, even on throwaway prototypes. Rather than an 'eventually in production' tax, structured concurrency is a Day-0 speed and debuggability upgrade.

### Principle & Rule

- **Optimize Concurrent Error Paths for Immediate Feedback, Not End-of-Run Aggregation:** Start every concurrent prototype inside a fail-fast structured scope so trivial bugs abort immediately with a clear stack trace instead of hanging or buffering until job completion. *(Fast feedback loops dominate early development velocity; deferring error reporting to the end of a pipeline hides bugs behind minutes of wasted execution and obscures root causes.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Error-handling is usually framed as a 'robustness,' 'production,' 'at scale,' or 'serious software' concern (unexpected network input, varied environments).
- Elhage arrived at this lens from the opposite direction: the developer experience of writing new code from scratch, where an early phase of 'dumb bugs' demands a fast 'run program, see dumb bug, fix dumb bug' dev loop.
- Outside structured concurrency, dumb bugs that would print a clean stack trace and exit in single-threaded code turn into deadlocks, swallowed exceptions, or more perverse failures.
- Ad-hoc error-handling attempts can make DX worse—e.g., forwarding errors through a pipeline to collect and log them at the end of a big concurrent operation delays seeing any error until the entire program finishes.
- Adopting structured concurrency—as a library or even just as a mindset/paradigm when no library is available—makes concurrent code drastically easier to write and debug immediately, even for throwaway prototypes.

**What we infer for engineering:**
- In environments lacking native structured-concurrency libraries (e.g., older runtimes or shell/subprocess orchestration), applying the mindset manually means: track child PIDs/handles in one owner, wire first-failure signals (`SIGTERM`/abort channel) to every sibling, wait for all children to exit, and surface the first error immediately.
- For AI coding agents iterating on concurrent code, fail-fast structured concurrency is doubly valuable: an agent running a test against an unstructured hang wastes its entire tool timeout without a stack trace, whereas a structured scope hands back the exact failing line in milliseconds.

*The comparison below between an ad-hoc end-of-pipeline error collector and a fail-fast structured scope is an original creation illustrating Elhage's Coda warning.*

### Worked Example (Original Created Example): Fail-Fast Dev Loop vs. Delayed End-of-Pipeline Error Collection

- **Scenario:** You prototype a concurrent scraper processing 500 pages across 10 workers, with a typo in the parser (`row['titel']`) that fails on page #1 while each batch takes 3 minutes.
- **Implementation:** Compare pushing errors into an `errors` list logged after all 500 pages finish against running workers in an `asyncio.TaskGroup` (with an optional `--collect-all` flag only when explicitly desired for partial-success batch production runs).

```text
# SLOW DEV LOOP (ad-hoc error forwarding to end of pipeline):
# errors = []
# for page in 500_pages: worker catches KeyError('titel') -> errors.append(e)
# ...wait 3 full minutes... -> prints 500 identical KeyErrors at the end!

# FAST DEV LOOP (structured concurrency default):
async def run_prototype(pages: list[str]) -> None:
    async with asyncio.TaskGroup() as tg:
        for batch in chunk(pages, 10):
            tg.create_task(scrape_batch(batch))
# Page #1 raises KeyError('titel') -> remaining 9 workers cancel in <50ms
# -> clean traceback printed immediately -> fix typo & re-run in 2 seconds!
```

- **Outcome:** Cuts each 'dumb bug' debug cycle from minutes of silent waiting or noisy scrollback to instant, actionable stack traces from the very first prototype.

### How to Apply Step by Step

1. Reach for `TaskGroup`, Trio `nursery`, or `errgroup.WithContext` on Day 0 of a prototype—do not defer structured concurrency until 'production hardening.'
2. Default to fail-fast cancellation for unexpected programmer errors (typos, type errors, assertion failures) even in batch jobs; only catch and aggregate *expected* domain errors explicitly.
3. When working in a language or script without a built-in nursery library, apply the structured-concurrency mindset manually (explicit owner, abort signal on first error, wait-for-all cleanup).
4. Time your inner debug loop: if a deliberate typo in a worker takes longer than ~1 second to surface a stack trace and exit, fix the concurrency scope before writing more business logic.

- **Where to use:** Greenfield concurrent prototypes, data scripts, CLI tools, test harnesses, and production services alike.
- **When NOT to use:** Only separate partial-failure collection from fail-fast cancellation when a batch job explicitly requires best-effort completion of independent items—and even then, catch only narrow expected per-item exceptions while letting unexpected bugs cancel the group immediately.
- **Verification check:** Introduce a deliberate `NameError` or nil dereference inside one worker of a prototype and confirm the entire run aborts immediately with a crisp traceback and non-zero exit code.

### Trade-Offs

- **Fail-fast structured cancellation vs. collect-all-errors pipeline?** Collecting all errors can be useful for final validation reports over independent records, but during development or for unexpected code bugs it hides failure until the entire job completes—delaying feedback and wasting compute. Distinguish expected domain rejections (collected) from unexpected bugs (fail-fast cancel).
- **Adding structured concurrency in a throwaway prototype vs. 'quick' raw threads?** Raw threads save two lines upfront but cost multiples of that time chasing silent hangs, manual Ctrl-C kills, and buried tracebacks during early bug churn. Structured concurrency is actually faster for throwaway scripts.

### Common Mistakes & Anti-Patterns

- Wrapping every worker body in a broad `try/except Exception as e: error_queue.put(e)` during prototyping, hiding a line-1 typo until a 10-minute batch finishes.
- Skipping structured concurrency in prototypes under the assumption that error-handling is 'only for production robustness.'

### Knowledge Connections

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Directly confirms PRAG's 'Dead Programs Tell No Lies' and 'Crash Early': fast, unmistakable failure accelerates debugging far more than swallowing or deferring errors.
- **[extends] legacy-code** (working-with-feedback): Extends Feathers' emphasis on tight feedback loops to concurrent codebases: structured concurrency restores fast, deterministic failure feedback where unstructured tasks destroy it.

---

## Diagrams & Visual Models

### Diagnostic Matrix (Original Synthesis) — Four Failure Modes of Unstructured Concurrent Error Handling

- **What it shows:** Traces what happens when one background task raises an error across four non-structured approaches: thread-local crash (Python/Java), whole-process crash (Go/Rust/C++), unawaited `asyncio.Task`, and a wait-on-exit `TaskLauncher` lacking cancellation.
- **How to read:** Read each horizontal lane left-to-right from the background error trigger to the resulting system state—seeing how every lane fails either via silent corruption/hang or via excessive blast radius.
- **Key insight:** Every step short of a cancelling task tree merely trades one bad failure mode (zombie exit-0, daemon outage, silent queue hang) for another (fan-out `Event.wait()` deadlock).

```text
1) PYTHON / JAVA THREADS (thread dies, process continues)
   background_thread() --[ValueError]--> [X] thread dead
   main()              --[sleep(5s)]---> "All done, exiting!" -> exit code 0 (!)

2) GO / RUST / C++ (unscoped global abort)
   monitoring_goroutine() --[panic]----> [X] ENTIRE CRITICAL DAEMON CRASHED (!)

3) RAW ASYNCIO TASK (unawaited handle)
   producer_task() --[error]-----------> [X] swallowed until exit warning
   consumer_task() --[await q.get()]---> ...HANGS FOREVER (silent)...

4) WAIT-ONLY TASKLAUNCHER (no cancellation)
   do_work(job=1)  --[ValueError]------> [X] never calls done_event.set()
   main()          --[await ev.wait()]--> ...DEADLOCK (never exits block)...
```

### Protocol Flow (Original Synthesis) — The 4-Step Structured Concurrency Task Tree (`TaskGroup` / Nursery / `errgroup`)

- **What it shows:** Visualizes the nested parent-child task tree and the exact four-step lifecycle triggered when either a child task or the parent body raises an exception inside a structured concurrency scope.
- **How to read:** Follow steps [1] to [4] from the fault origin (`Child 1` or `Parent`) outward through reciprocal cancellation, downward into each task's standard cleanup (`finally`/`defer`), across the wait-for-all exit barrier, and finally upward as an error re-raised into the enclosing caller.
- **Key insight:** Nested lifetimes + reciprocal cancellation turn concurrent errors back into single-threaded stack unwinding: prompt interruption, deterministic resource cleanup, zero leaked siblings, and clean upward propagation.

```text
               +--------------------------------------------+
               |    ENCLOSING CALLER  (receives error [4])  |
               +---------------------+----------------------+
                                     ^  [4] Re-raise child error(s)
               +---------------------+----------------------+
               |  STRUCTURED SCOPE (TaskGroup/nursery/errgp)|
               |  Parent Body   <----[1] cancel parent too  |
               +----+----------------+----------------+-----+
                    |                |                |
         [1] cancel |     [FAULT!]   |     [1] cancel |
                    v                |                v
              +----------+     +-----+----+     +----------+
              | Child 0  |     | Child 1  |     | Child 2  |
              | [2] clean|     | raises   |     | [2] clean|
              | finally/ |     | Error!   |     | finally/ |
              | defer    |     +----------+     | defer    |
              +----+-----+          |           +----+-----+
                   |                |                |
                   +----------------+----------------+
                                    v
               [3] EXIT BARRIER: wait until ALL children exit
                   (normal, error, or CancelledError cleanup)
```

## Comparison of Concurrent Error-Handling Models

| Model | Representative Runtimes | Behavior on Unhandled Task Error | Primary Failure Mode | Cleanup & Dev-Loop DX |
| --- | --- | --- | --- | --- |
| Single-threaded stack unwinding (baseline) | C++/Python/Java exceptions, Rust `Result`/`drop`, Go `err`/`defer`, C `goto error` | Bubbles up call stack to caller or entrypoint | Does not apply directly across multiple tasks | Ordered frame cleanup; instant stack trace on dumb bugs |
| Thread-local crash & continue | Python `threading`, Java `Thread` | Logs error, kills only failing thread, keeps process alive | Untested zombie state, deadlocks, misleading exit code `0` | Siblings keep running; manual restarts & buried scrollback |
| Whole-process abort | Go goroutine panic, Rust thread/abort, C++ unhandled exception | Prints error and terminates entire process immediately | Blunt hammer: auxiliary monitoring panic crashes critical daemon | Loud dev feedback, but poor blast-radius isolation in daemons |
| Unstructured waitable handles | Raw Python `asyncio.create_task` | Redelivers exception only if/when someone awaits the `Task` | Unawaited tasks swallow errors until exit -> silent forever hangs | Flexible but fragile; `asyncio` appears to swallow background errors |
| Structured concurrency (cancelling tree) | Python 3.11+ `asyncio.TaskGroup`, Trio `nursery`, Go `errgroup` + `context` | Cancels siblings + parent, awaits all cleanup, re-raises into parent | Requires nested parent-child lifetime structure & cancellation hygiene | Reuses `finally`/`defer` cleanup; immediate stack traces even in prototypes |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] pragmatic-programmer#concurrency** (2026-03-23): Updates PRAG's concurrency guidance with 2026 mainstream structured concurrency (`asyncio.TaskGroup` in Python 3.11+, Trio nurseries, Go `errgroup` + `context`), showing how deriving task trees from error-handling systematically prevents deadlocks, leaked sibling tasks, and silent hangs.
- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-03-23): Confirms 'Crash Early' and 'Finish What You Start' for concurrent systems: letting a dead background thread exit `0` or deferring errors to the end of a pipeline sabotages both production invariants and Day-0 dev speed, while scoped task trees surface failures immediately at the right fault boundary.
- **[UPDATES] philosophy-design#define-errors-out-of-existence** (2026-03-23): Extends Ousterhout's structural error-design principle to concurrent code: rather than bolting ad-hoc error-forwarding queues onto raw tasks, constraining execution to cancelling parent-child scopes eliminates entire classes of unawaited exceptions, orphaned siblings, and fan-out deadlocks by construction.
- **[CONFIRMS] philosophy-design#better-together-or-better-apart** (2026-03-23): Confirms that tightly coupled lifecycle responsibilities—spawning concurrent tasks, cancelling peers on failure, awaiting cleanup, and propagating errors—belong together inside one scoped construct (`TaskGroup` / nursery / `errgroup`) rather than split across unrelated call sites.
