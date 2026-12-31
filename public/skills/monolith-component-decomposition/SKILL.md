---
name: monolith-component-decomposition
description: "Assess whether a monolithic codebase is business-justified and structurally decomposable (via Ca, Ce, Abstractness, Instability, and Main Sequence metrics), choose between Component-Based Decomposition and Tactical Forking, and execute all six sequential component refactoring patterns with CI/CD fitness functions. Use before migrating any monolith to Service-Based Architecture or Microservices. Produces a modularity business case, Main Sequence triage, 6-step refactoring backlog, and ArchUnit/CI governance rules."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)"
  source_sections: "Ch. 3: Architectural Modularity (pp. 45–62 (PDF pp. 63–80)); Ch. 4: Architectural Decomposition (pp. 63–80 (PDF pp. 81–98)); Ch. 5: Component-Based Decomposition Patterns (pp. 81–130 (PDF pp. 99–148))"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/monolith-component-decomposition"
  raw_url: "https://software-engineering-brain.vercel.app/skills/monolith-component-decomposition/SKILL.md"
---

# Monolith Decomposability & 6-Pattern Component Migration

> Source: **Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)** — Ch. 3: Architectural Modularity (pp. 45–62 (PDF pp. 63–80)); Ch. 4: Architectural Decomposition (pp. 63–80 (PDF pp. 81–98)); Ch. 5: Component-Based Decomposition Patterns (pp. 81–130 (PDF pp. 99–148)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never eat a monolith 'one bite at a time' ad hoc; verify modularity drivers and Main Sequence health first, complete all 5 in-monolith component patterns before extracting Pattern 6 domain services, and use Service-Based Architecture as a stepping-stone before microservices.

## Workflow checklist

Progress:
- [ ] Step 1: Map quantified production/delivery pain to the 5 modularity drivers (Maintainability, Testability, Deployability, Scalability/Elasticity, Availability).
- [ ] Step 2: Compute Ca, Ce, Abstractness (A), Instability (I), and Distance from Main Sequence (D = |A + I - 1|) to detect Zone of Pain / Zone of Uselessness clusters.
- [ ] Step 3: Select strategy: Component-Based Decomposition (structured namespaces) vs. Tactical Forking (unstructured Big Ball of Mud) vs. Keep/Rewrite.
- [ ] Step 4: Execute Patterns 1–5 inside the monolith: Identify & Size (by statements/%/std dev) -> Gather Common Domain -> Flatten (zero orphaned classes in root namespaces) -> Determine Dependencies (Golf Ball/Basketball/Airliner) -> Create PO-validated Component Domains.
- [ ] Step 5: Execute Pattern 6 (Create Domain Services -> Service-Based Architecture) ONLY after Pattern 5 is complete across all domains, backed by CI fitness functions (ArchUnit/NetArchTest) at every stage.

## Structural blueprint

```text
[Monolith] -> Gate 1: Modularity Drivers? -> Gate 2: Main Sequence D=|A+I-1|?
                                                |
                 +------------------------------+------------------------------+
                 | Unstructured Big Ball of Mud                                | Clear Namespaces
                 v                                                             v
       [Tactical Forking]                                       [6 Component Patterns]
       (Clone -> Delete unwanted)                               1. Identify & Size (statements)
                                                                2. Gather Common Domain (check CA)
                                                                3. Flatten (leaf-node only!)
                                                                4. Component Dependencies (CT)
                                                                5. Create Component Domains
                                                                6. Create Domain Services (SBA)
```

## Gotchas & LLM anti-patterns

- Elephant Migration Anti-Pattern: pulling random features out one bite at a time creates a Big Ball of Distributed Mud.
- Measuring component size by raw LOC or file count instead of code statements skews sizing across coding styles.
- Leaving orphaned utility classes in parent root namespaces breaks clean service extraction boundaries.
- Executing Pattern 6 (extracting services) before finishing Pattern 5 (aligning all domains) causes painful cross-service component moves later.
- Checking >45% statements in *.sharedcode components is a red flag that distributed migration will create shared-library hell.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: CI fitness functions pass with zero orphaned files in root namespaces, zero oversized outlier components (>3σ), bounded inter-component coupling, and strict domain package isolation inside every extracted domain service.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Coding agents love dropping new helper files into parent folders or importing across domain packages to fix tests quickly; enforcing leaf-node-only and ArchUnit domain-restriction fitness functions keeps AI-assisted feature work from eroding ongoing monolith migrations.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#architectural-modularity
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#architectural-decomposition
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#component-based-decomposition-patterns
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/arch-hard-parts.md
