---
name: sahp-component-decomposition
description: "Use when decomposing a monolith into well-formed domain components before extracting services. Applies the 6 component-based decomposition patterns sequentially, sizes components by statements (1-2 SD & 10-comp ~30% vs. 50-comp ~10% rules), flattens orphan root namespaces without breaking .calculate/.validate leaves, flags >45% shared code, and evaluates afferent coupling splits."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)"
  source_sections: "Ch. 4: Architectural Decomposition (pp. 63–80 (PDF pp. 81–98)); Ch. 5: Component-Based Decomposition Patterns (pp. 81–130 (PDF pp. 99–148))"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/sahp-component-decomposition"
  raw_url: "https://software-engineering-brain.vercel.app/skills/sahp-component-decomposition/SKILL.md"
---

# SAHP Component-Based Decomposition & 6 Tactical Patterns

> Source: **Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)** — Ch. 4: Architectural Decomposition (pp. 63–80 (PDF pp. 81–98)); Ch. 5: Component-Based Decomposition Patterns (pp. 81–130 (PDF pp. 99–148)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Run the 6 component-based decomposition patterns sequentially first (then individually as needed), measuring component size by executable statements rather than file or class counts.

## Workflow checklist

Progress:
- [ ] Step 1: Decide Component-Based Decomposition vs. Tactical Forking by inspecting codebase modularity and coupling first (Ch. 4).
- [ ] Step 2: Identify & Size Components using total executable statements (semicolon/newline delimited), flagging outliers >1-2 SD above mean or exceeding ~30% (10-component app) / ~10% (50-component app); inspect the Files column to catch giant single-file blobs.
- [ ] Step 3: Gather Common Domain Components using both percent-of-codebase (>45% ceiling) and shared-component count metrics (e.g., .audit, .sharedcode).
- [ ] Step 4: Flatten Components by moving orphan root classes down to leaf namespaces while excluding false-positive leaf verb packages like .calculate or .validate.
- [ ] Step 5: Determine Component Dependencies (afferent CA / efferent CE) and verify that splitting a high-CA domain (e.g., CA=20 -> A1=14 + A2=6) genuinely isolates incoming coupling before creating domain services.

## Structural blueprint

```text
[Monolith Codebase] -> 1. Identify & Size (Statements, 1-2 SD, 30%/10% rule)
                    -> 2. Gather Common Domain (>45% shared code + count)
                    -> 3. Flatten Components (Orphan roots -> leaves; skip .calculate/.validate)
                    -> 4. Determine Dependencies (CA/CE graph; split CA=20 -> A1=14 / A2=6)
                    -> 5. Create Component Domains -> 6. Create Domain Services
```

## Gotchas & LLM anti-patterns

- Ranking component size by file or class count—missing an 18,409-statement monster packed into 2 files.
- Treating helper leaf packages like .calculate or .validate as separate domain components during flattening.
- Forcing decomposition when no clear subdomains exist ('leave as is' is a valid Chapter 5 outcome).
- Forgetting to lock the newly flattened boundaries with automated CI fitness functions (ArchUnit / Spring Modulith).

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Component statement distribution has zero >2 SD unaddressed outliers, zero orphan root classes remain, shared-code hotspots (>45%) are explicitly classified, and CI fitness tests enforce the component dependency graph.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** 10-component Sysops-style codebase with an 18,409-stmt 2-file outlier, 2 orphan roots, 2 .calculate/.validate leaves, 72% shared audit code, and a CA=20 domain split
- **Without skill:** Ranked by file count (picked wrong outlier), triggered 2 calculate/validate false positives, missed 72% shared code, miscalculated CA split -> 0/4 checks passed
- **With skill:** Statement-based 1-2 SD + 30% rule caught 18,409-stmt outlier, 0 false positives, flagged >45% shared code, verified CA=20 -> 14/6 split -> 4/4 checks passed (100%)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-sahp.mjs`

## Why this matters in the AI coding era

Before asking an AI coding agent to extract a microservice from a legacy monolith, run a static statement-count and namespace-dependency audit first so the agent flattens orphan roots and avoids splitting false-positive .validate/.calculate helper packages.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#architectural-decomposition
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#component-based-decomposition-patterns
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/arch-hard-parts.md
