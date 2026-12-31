---
name: modular-monolith-blueprint
description: "Use when building a new domain-driven business application under tight budget/time constraints or creating a clean stepping stone before distributed services. Defines domain module structure (monolithic repo vs. modular JAR/DLL), Mediator vs. peer-to-peer comms, data partitioning, and CI boundary governance."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Fundamentals of Software Architecture (Mark Richards, Neal Ford)"
  source_sections: "Ch. 11: Modular Monolith Architecture Style (pp. 268–287); Ch. 19: Choosing the Appropriate Architecture Style (pp. 597–616)"
  domain: "architecture-foundations"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/modular-monolith-blueprint"
  raw_url: "https://software-engineering-brain.vercel.app/skills/modular-monolith-blueprint/SKILL.md"
---

# Modular Monolith Design & Automated Boundary Blueprint

> Source: **Fundamentals of Software Architecture (Mark Richards, Neal Ford)** — Ch. 11: Modular Monolith Architecture Style (pp. 268–287); Ch. 19: Choosing the Appropriate Architecture Style (pp. 597–616).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Default to a Modular Monolith (`$` cost, 1 quantum, 3★ Modularity/Evolvability) governed from Day 1 by CI namespace, coupling-cap, and forbidden-dependency fitness functions.

## Workflow checklist

Progress:
- [ ] Step 1: Define top-level domain modules (e.g., `placeorder`, `payment`, `prepareorder`, `delivery`, `recipes`, `inventory`) containing leaf logical components.
- [ ] Step 2: Choose Monolithic Structure (single repo directories + strict CI) for cohesive teams or Modular Structure (separate JAR/DLL packages) for independent domain teams.
- [ ] Step 3: Minimize cross-module communication; expose narrow public module facades or introduce an in-process Mediator to decouple peer modules.
- [ ] Step 4: Implement 3 CI fitness functions (ArchUnit/NetArchTest/PyTestArch/TSArch): approved module allowlist, max cross-module dependency cap (e.g., <=5), and forbidden module-pair assertions.
- [ ] Step 5: Optionally partition database tables/schemas logically by module so hot domains can later extract cleanly to Service-Based or Microservices.

## Structural blueprint

```text
+===========================================================+
|         MODULAR MONOLITH (Single Deploy Unit - $)         |
|  [com.app.orders]   [com.app.payment]   [com.app.shipping]|
|   |-> public API     |-> public API      |-> public API   |
|   |-> internal/*     |-> internal/*      |-> internal/*   |
|          \                 |                 /            |
|           +-------- [ In-Process Mediator ]-+             |
+===========================================================+
  CI Gates: 1) Allowlist namespaces  2) Total cross-deps <= 5  3) Forbidden pairs blocked
  Data: Single DB with module-scoped schemas (future extraction ready)
```

## Gotchas & LLM anti-patterns

- Over-reusing 'shared domain code' across modules until boundaries blur into an unstructured monolith.
- Choosing Modular Structure (separate JAR/DLLs) when modules communicate heavily—triggering JAR/DLL Hell.
- Ignoring size warning signs: slow changes, unexpected cross-module breaks, frequent merge conflicts, and multi-minute startup.
- Using Modular Monolith when most changes are cross-cutting technical swaps (UI/DB rewrites—Layered fits better) or when extreme elastic scale is mandatory.
- Skipping CI fitness functions—turning a Modular Monolith into a Big Ball of Mud within two sprints.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: CI passes all three boundary fitness checks (approved namespaces, cross-module dependency cap, forbidden-pair blocks), and a feature change inside one domain touches only that module.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Modular Monoliths are ideal for AI coding agents because the entire domain context lives in one searchable repository while CI boundary fitness functions prevent the agent from leaking cross-module imports.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#modular-monolith-architecture
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#choosing-the-appropriate-architecture-style
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/fundamentos-arq.md
