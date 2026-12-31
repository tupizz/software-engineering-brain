---
name: decoupling-transform-pipelines
description: "Use when refactoring train-wreck method chains, bloated OOP class hierarchies, tangled boolean-flag workflows, or global/singleton state. Guides refactoring toward Tell-Don't-Ask, table-driven FSMs, Result-wrapped data transformation pipelines, interfaces/delegation/mixins, and clean external configuration."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "The Pragmatic Programmer (David Thomas, Andrew Hunt)"
  source_sections: "Ch. 5: Bend, or Break (pp. 226–288)"
  domain: "pragmatic-craft"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/decoupling-transform-pipelines"
  raw_url: "https://software-engineering-brain.vercel.app/skills/decoupling-transform-pipelines/SKILL.md"
---

# Decoupling, Transformation Pipelines, Event Models & Composition Over Inheritance

> Source: **The Pragmatic Programmer (David Thomas, Andrew Hunt)** — Ch. 5: Bend, or Break (pp. 226–288).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Eliminate transitive coupling: replace train wrecks with Tell-Don't-Ask (one-dot heuristic), model workflows as table-driven FSMs or pure Result-wrapped transformation pipelines, replace class inheritance with interfaces + delegation + mixins, and wrap volatile configuration behind a narrow API.

## Workflow checklist

Progress:
- [ ] Step 1: Hunt and fix Train Wrecks: remove multi-dot navigation across mutable domain objects (even split across temp vars) by pushing behavior to the owning object via Tell, Don't Ask.
- [ ] Step 2: Eliminate globals and disguised-global Singletons; wrap any unavoidably global external resource (DB, filesystem, config) behind an API you control.
- [ ] Step 3: Choose the lightest right-sized event model: table-driven FSM for sequential state protocols/workflows, Observer for tiny local hooks, Pub/Sub for async decoupled services, Reactive Streams for composing multiple async event streams.
- [ ] Step 4: Refactor state-hoarding orchestrator classes into flat data-transformation pipelines (`input -> step1 -> step2 -> output`) with `{ok, val}` / `{error, reason}` short-circuiting (`and_then`).
- [ ] Step 5: Refuse Inheritance Tax: use Interfaces/Protocols for polymorphism, Delegation (`Has-A`) to hide third-party/persistence APIs, Mixins/Traits for cohesive shared behaviors, and external/dynamic config only for genuinely varying parameters.

## Structural blueprint

```text
  BEFORE: c.orders.find(id).getTotals().grandTotal -= d   +  class Account < BaseORM

  AFTER:
    1. Tell, Don't Ask:  customer.findOrder(id).applyDiscount(d)
    2. Transform Pipe:   input |> validate() |> and_then(calc) |> and_then(format)
    3. FSM Table:        TRANSITIONS[state][event] -> [next_state, action]
    4. Composition:      implements Interface + delegates(Service) + with Mixin
```

## Gotchas & LLM anti-patterns

- Hiding a train wreck across four intermediate local variables (`a = x.b; c = a.d; ...`)—it still has identical transitive coupling.
- Blindly applying Tell-Don't-Ask so rigidly that top-level domain concepts (`Order`) disappear behind giant god-methods on `Customer`.
- Deploying Pub/Sub everywhere for simple synchronous local calls, destroying static traceability without gaining real decoupling.
- Over-configuring everything into 40,000 knobs instead of shipping sensible defaults and externalizing only true environment/customer variance.
- Subclassing a persistence or UI framework base class (`ActiveRecord`, `BaseController`) and leaking 20 unwanted framework methods into domain logic.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Zero new implementation-inheritance hierarchies added, domain objects expose zero multi-dot mutable traversal chains, complex conditional state logic is expressed as an explicit FSM or flat pure pipeline, and config changes require zero code rebuilds.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

LLMs trained on legacy enterprise Java/C# frequently default to abstract base classes, anemic getter/setter chains, and singleton registries. Prompt explicitly for Tell-Don't-Ask, Result-wrapped transformation pipelines, and interfaces + delegation.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/pragmatic-programmer#bend-or-break
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/pragmatic-programmer.md
