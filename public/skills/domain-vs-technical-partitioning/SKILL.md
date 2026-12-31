---
name: domain-vs-technical-partitioning
description: "Use when designing a codebase's logical architecture, organizing top-level directories/namespaces, or refactoring entity-trap '*Manager' blobs. Guides Workflow and Actor/Action discovery, checks conjunction-heavy responsibilities, and chooses deliberately between Domain and Technical top-level partitioning."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Fundamentals of Software Architecture (Mark Richards, Neal Ford)"
  source_sections: "Ch. 8: Component-Based Thinking (pp. 182–215); Ch. 9: Foundations (pp. 217–250); Ch. 10: Layered Architecture Style (pp. 251–267); Ch. 11: Modular Monolith Architecture Style (pp. 268–287)"
  domain: "architecture-foundations"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/domain-vs-technical-partitioning"
  raw_url: "https://software-engineering-brain.vercel.app/skills/domain-vs-technical-partitioning/SKILL.md"
---

# Logical Component Discovery & Top-Level Partitioning

> Source: **Fundamentals of Software Architecture (Mark Richards, Neal Ford)** — Ch. 8: Component-Based Thinking (pp. 182–215); Ch. 9: Foundations (pp. 217–250); Ch. 10: Layered Architecture Style (pp. 251–267); Ch. 11: Modular Monolith Architecture Style (pp. 268–287).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Design logical components via Workflow or Actor/Action modeling BEFORE choosing a physical style, map leaf namespaces 1-to-1 to behavioral components, and choose Domain Partitioning whenever business features change faster than technical layers.

## Workflow checklist

Progress:
- [ ] Step 1: Derive initial 'empty bucket' logical components using Workflow modeling (linear processes) or Actor/Action modeling (multi-role + System actor)—never Entity nouns.
- [ ] Step 2: Eliminate Entity Trap names (*Manager, *Supervisor, *Controller, *Handler, *Engine, *Processor) in favor of crisp behavioral names.
- [ ] Step 3: Assign user stories iteratively and write a 1–2 sentence responsibility statement per component; split any component chaining multiple 'and/also/in addition' clauses.
- [ ] Step 4: Re-evaluate component boundaries against Architecture Characteristics (splitting functionally similar actions with divergent '-ilities', like GGG's Bid Capture vs. Auctioneer Capture).
- [ ] Step 5: Align top-level directory partitioning (Domain vs. Technical) with both the dominant axis of change and Team Topologies (Inverse Conway Maneuver).

## Structural blueprint

```text
[Workflow / Actor-Action] -> Empty Buckets -> Assign User Stories
                                                    |
        +-------------------------------------------+
        v
[Check Responsibility Statement (no 'and/also')] -> [Check '-ilities' Split (GGG)]
        |                                                     |
        +-------------------> [Leaf Namespaces] <-------------+
           Domain Partition:   com.app.<domain>.<component>  (Default for business apps)
           Technical Partition: com.app.<layer>.<component>  (When tech layers churn most)
```

## Gotchas & LLM anti-patterns

- Falling into the Entity Trap: creating CustomerManager and OrderManager kitchen-sink components.
- Jumping straight to physical microservice/database diagrams while skipping logical component architecture.
- Forgetting the 'System' actor in Actor/Action discovery (missing scheduled billing, inventory replenishment, or payment jobs).
- Ignoring architectural characteristics during component design—merging high-elasticity bidder inputs with mission-critical auctioneer inputs.
- Picking Domain Partitioning while keeping rigid UI/Backend/DBA technical-silo teams (fighting Conway's Law).

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every leaf namespace maps 1-to-1 to a single cohesive behavioral component with zero '*Manager/*Handler' blobs, and top-level folders match the chosen Domain or Technical partitioning strategy.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When prompting AI coding agents to scaffold a project, explicitly provide your top-level domain namespaces and forbid `controllers/services/managers` Entity Trap folders—otherwise agents default to technical MVC scaffolding.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#component-based-thinking
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#architecture-styles-foundations
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#layered-architecture
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#modular-monolith-architecture
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/fundamentos-arq.md
