---
name: structured-concurrency-error-scoping
description: "Use when writing, refactoring, or debugging concurrent Python, Go, or async code that spawns background tasks, fan-out workers, or producer-consumer pipelines. Replaces fire-and-forget threads/tasks and hang-prone wait-only wrappers with scoped cancelling task trees (`asyncio.TaskGroup`, Trio nurseries, Go `errgroup.WithContext`) so errors propagate cleanly, siblings clean up resources, and prototypes fail fast."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "From error-handling to structured concurrency (Nelson Elhage · Nelson Elhage, 2026-03-23)"
  source_sections: "Sec. 2: From Waitable `asyncio.Task` Handles to Enforced Parent-Child Task Scopes; Sec. 3: Why Wait-on-Exit Scopes Still Fail: Fan-Out Deadlocks and Sibling Resource Leaks; Sec. 4: Reciprocal Cancellation, the 4-Step Task Tree, and the Structured Concurrency Reveal; Sec. 5: Coda: Why Structured Error-Handling Pays Off on Day 0, Even in Throwaway Prototypes"
  domain: "engineering-practice"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/structured-concurrency-error-scoping"
  raw_url: "https://software-engineering-brain.vercel.app/skills/structured-concurrency-error-scoping/SKILL.md"
---

# Structured Concurrency Error & Cancellation Scoping

> Source: **From error-handling to structured concurrency (Nelson Elhage · Nelson Elhage, 2026-03-23)** — Sec. 2: From Waitable `asyncio.Task` Handles to Enforced Parent-Child Task Scopes; Sec. 3: Why Wait-on-Exit Scopes Still Fail: Fan-Out Deadlocks and Sibling Resource Leaks; Sec. 4: Reciprocal Cancellation, the 4-Step Task Tree, and the Structured Concurrency Reveal; Sec. 5: Coda: Why Structured Error-Handling Pays Off on Day 0, Even in Throwaway Prototypes.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never spawn an unowned background task; bind every concurrent task to a cancelling lexical scope (`TaskGroup`, nursery, `errgroup.WithContext`) that cancels siblings and parent on error, awaits full resource cleanup, and re-raises failures immediately.

## Workflow checklist

Progress:
- [ ] Step 1: Eliminate fire-and-forget task spawns (`threading.Thread(...).start()`, unawaited `asyncio.create_task`, bare `go func()`) and enclose every concurrent operation in a lexical scope (`asyncio.TaskGroup`, Trio `open_nursery()`, or Go `errgroup.WithContext`).
- [ ] Step 2: Separate fault-isolation boundaries deliberately: put cooperating tasks of one operation in the same cancelling tree, while giving independent client requests or non-critical monitors their own explicit boundary (converting panics to contained errors in Go/Rust).
- [ ] Step 3: Wire cooperative cancellation (`await` points in Python; derived `ctx` checked via `ctx.Done()` in Go) through every I/O call, queue wait, event wait, and long loop so sibling tasks terminate promptly when any peer or the parent fails.
- [ ] Step 4: Place all resource teardown (closing sockets, files, DB transactions, temp state) in standard unwinding blocks (`finally`, `async with`, `defer`, RAII/`drop`) so cancellation automatically triggers the same cleanup as normal errors.
- [ ] Step 5: Never swallow `CancelledError` (in Python) or ignore derived `ctx` cancellation (in Go), and avoid buffering unexpected programmer errors into an end-of-pipeline error list that delays failure visibility during development.
- [ ] Step 6: Verify the exit barrier: confirm the enclosing scope waits for every child task to finish unwinding before returning or re-raising to the caller.

## Structural blueprint

```text
SCOPE ENTRY (TaskGroup / Trio nursery / errgroup.WithContext)
  ├── Spawn children ONLY through scope handle (never detached global spawns)
  ├── Pass derived cancellation context (`ctx`) or cooperative `await`s to every child
  ├── Standard cleanup in every child (`finally` / `async with` / `defer`)
  ├── ON ANY ERROR (child OR parent body):
  │     1. Cancel ALL sibling tasks AND parent body immediately
  │     2. Allow every task to unwind & clean up resources via normal error path
  │     3. Wait at scope exit barrier until ALL children have exited
  │     4. Re-raise error(s) upward to enclosing caller (non-zero exit at root)
  └── ISOLATION BOUNDARY: non-critical monitors / separate requests own separate scopes
```

## Gotchas & LLM anti-patterns

- Trusting `asyncio.gather` on 1:1 toy fan-outs and assuming the same pattern works when tasks and work items lack a 1:1 mapping (worker pools, queues, `asyncio.Event` barriers), leading to silent deadlocks.
- Writing a wait-on-exit wrapper without cancellation—when a child crashes before signaling an event or closing a queue, the parent freezes forever before reaching scope exit.
- Accidentally catching `CancelledError` in broad `except BaseException:` blocks (or swallowing errors into an end-of-run list), defeating prompt cancellation and turning trivial typos into long hangs.
- Using Go's `errgroup.Group` without `WithContext`, or accidentally passing `parentCtx` / `context.Background()` instead of the group's derived `ctx`, leaving sibling goroutines running orphaned after a failure.
- Placing unrelated client requests or an optional monitoring goroutine inside the same cancelling scope as a critical daemon, letting one minor failure abort unrelated production work.
- Skipping structured concurrency in 'quick' prototypes and losing hours chasing exit-code-0 background thread failures or buried terminal scrollback.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run two fault-injection tests against every concurrent scope: (1) inject an immediate exception in one child task before it signals its queue/event and assert the scope aborts promptly, executes all sibling cleanup hooks, leaves zero lingering tasks, and propagates the exception; (2) inject an exception in the parent body and assert all children cancel and clean up before exiting.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When instructing AI coding agents to write concurrent Python or Go code, explicitly require `asyncio.TaskGroup` (Python 3.11+) or `errgroup.WithContext` (Go) in the prompt—otherwise models routinely default to fire-and-forget `create_task` or raw `go func()` patterns that stall agent test loops on silent hangs instead of returning immediate stack traces.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/nelhage-structured-concurrency-errors#task-handles-and-scoped-task-hierarchies
- Interactive section: https://software-engineering-brain.vercel.app/articles/nelhage-structured-concurrency-errors#deadlocks-and-resource-leaks-without-cancellation
- Interactive section: https://software-engineering-brain.vercel.app/articles/nelhage-structured-concurrency-errors#cancellation-and-structured-concurrency-trees
- Interactive section: https://software-engineering-brain.vercel.app/articles/nelhage-structured-concurrency-errors#error-handling-as-development-experience
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/nelhage-structured-concurrency-errors.md
- Original primary source: https://blog.nelhage.com/post/concurrent-error-handling/
