---
name: orchestration-vs-choreography
description: "Choose objectively between dedicated per-workflow Orchestration and peer-to-peer Choreography by modeling failure, cancellation, and reassignment paths rather than happy paths alone, and explicitly designing workflow state ownership. Use when designing multi-service business processes across microservices or multi-agent pipelines. Produces failure-path topology diagrams, non-zero-sum trade-off table, state-management strategy, and workflow ADR."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)"
  source_sections: "Ch. 11: Managing Distributed Workflows (pp. 299–322 (PDF pp. 317–340))"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/orchestration-vs-choreography"
  raw_url: "https://software-engineering-brain.vercel.app/skills/orchestration-vs-choreography/SKILL.md"
---

# Distributed Workflow Coordination: Orchestration vs. Choreography

> Source: **Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)** — Ch. 11: Managing Distributed Workflows (pp. 299–322 (PDF pp. 317–340)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never use absolutes like 'always use choreography'—implementation cannot reduce inherent semantic coupling; use one dedicated orchestrator per complex error-prone workflow (never a global ESB) and reserve choreography for high-scale linear flows with simple error paths.

## Workflow checklist

Progress:
- [ ] Step 1: Diagram the happy path AND the top 3 real-world error/cancellation/timeout scenarios in BOTH Orchestration and Choreography.
- [ ] Step 2: Count how many extra peer-to-peer communication links choreography requires to handle cancellations and partial failures.
- [ ] Step 3: Build a non-zero-sum trade-off table scoring Workflow Control, State Queries, Error Handling, Recoverability, Scalability, and Responsiveness.
- [ ] Step 4: If choosing Orchestration, scope strictly to one orchestrator per workflow (never a global ESB) and plan orchestrator horizontal scaling.
- [ ] Step 5: If choosing Choreography, explicitly pick one state strategy—Front Controller, Stateless Queries, or Stamp Coupling—and document its trade-offs.

## Structural blueprint

```text
WORKFLOW COMPLEXITY VS. COORDINATION STYLE (Fig 11-14)
  Low Error Complexity / High Scale       High Error Complexity / State & Retries
  +-------------------------------+       +-------------------------------------+
  |         CHOREOGRAPHY          | ----> |    DEDICATED ORCHESTRATOR / FLOW    |
  |  + Max scale & responsiveness |       |  + Centralized control & recovery   |
  |  + High decoupling            |       |  + Zero extra error-path links      |
  |  - Pick state: FrontCtrl |    |       |  - Monitor hub scalability & HA     |
  |    Stateless | Stamp Coupling |       |  - NEVER build a global ESB!        |
  +-------------------------------+       +-------------------------------------+
```

## Gotchas & LLM anti-patterns

- Evaluating choreography only on its clean happy-path diagram hides the explosion of peer-to-peer error links.
- Consolidating unrelated domain workflows into one 'Workflow Engine / ESB' creates a quantum-of-one coupling singularity.
- Treating trade-off scoring as zero-sum leads to false arguments—both options can satisfy status queries.
- Using Front Controller in choreography silently turns a domain service into a chatty pseudo-orchestrator.
- Stateless choreography degrades latency and scale sharply if customers frequently query live mid-flight order status.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every multi-service workflow ADR includes both happy-path and failure-path diagrams, explicit state ownership, and verified single-workflow orchestrator scoping.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI agents prompted to 'design an event-driven workflow' default to fragile uncoordinated event chains with no failure handling or state owner; always force the agent to draw the back-order/cancellation error paths before generating code.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#managing-distributed-workflows
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/arch-hard-parts.md
