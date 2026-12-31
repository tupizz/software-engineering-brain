---
name: architecture-characteristics-discovery
description: "Use when starting a new system, reviewing a PRD, or translating business goals into structural '-ilities'. Filters candidates via the 3-criteria triangle, decomposes composites like agility, distinguishes scalability vs. elasticity, and produces a signed-off <=7 worksheet with an unordered Top 3."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Fundamentals of Software Architecture (Mark Richards, Neal Ford)"
  source_sections: "Ch. 4: Architecture Characteristics Defined (pp. 98–119); Ch. 5: Identifying Architecture Characteristics (pp. 120–143)"
  domain: "architecture-foundations"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/architecture-characteristics-discovery"
  raw_url: "https://software-engineering-brain.vercel.app/skills/architecture-characteristics-discovery/SKILL.md"
---

# Architecture Characteristics Discovery & Top-3 Prioritization

> Source: **Fundamentals of Software Architecture (Mark Richards, Neal Ford)** — Ch. 4: Architecture Characteristics Defined (pp. 98–119); Ch. 5: Identifying Architecture Characteristics (pp. 120–143).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Cap driving architecture characteristics at 7 maximum and align business + engineering on the Top 3 in any order before selecting an architecture style.

## Workflow checklist

Progress:
- [ ] Step 1: Translate business concerns (M&A, time to market, user satisfaction, budget) into concrete '-ilities' using the domain translation map.
- [ ] Step 2: Filter every candidate through the 3 criteria: nondomain consideration, structural design impact, and criticality to success.
- [ ] Step 3: Decompose composite characteristics (e.g., Agility -> deployability + testability + modularity) into objectively measurable targets.
- [ ] Step 4: Surface implicit domain characteristics (e.g., mealtime bursts -> elasticity vs. sustained growth -> scalability; cloud residency).
- [ ] Step 5: Facilitate the Architecture Characteristics Worksheet: cap at <=7 slots, park overflow in 'Others Considered', and mark Top 3 in any order.

## Structural blueprint

```text
Business Concerns + Requirements + Implicit Domain Knowledge
                         |
                         v
        [ 3-Criteria Filter: Nondomain + Structural + Critical ]
                         |
                         v
        [ Decompose Composites (Agility -> Test/Deploy/Mod) ]
                         |
                         v
   +------------------------------------------------------+
   | Architecture Characteristics Worksheet (MAX 7 SLOTS) |
   | [x] Top 3 Driving (Any Order) | [ ] Remaining 4      |
   | Implicit Reviewed -> Promoted | Others Considered    |
   +------------------------------------------------------+
```

## Gotchas & LLM anti-patterns

- The Vasa Antipattern: saying yes to every stakeholder '-ility' until architectural complexity sinks the project.
- Composite Tunnel Vision: optimizing only performance while neglecting availability, recoverability, and auditability.
- Confusing scalability (sustained user growth) with elasticity (sharp unpredictable bursts).
- Elevating design-level hygiene (basic TLS/password hashing) into unnecessary structural microservices.
- Wasting workshops fighting over strict 1-to-7 ordinal stack-ranking instead of agreeing on an unordered Top 3.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every selected characteristic passes all 3 criteria, has an explicit objective metric (not vague adjectives), totals <=7 items, and carries joint business/tech sign-off on the Top 3.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

LLMs eagerly generate 20+ generic NFRs when summarizing a PRD; enforce the 3-criteria filter and 7-slot worksheet strictly so AI coding agents optimize for the actual Top 3 instead of over-engineering everything.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#architecture-characteristics-defined
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#identifying-architecture-characteristics
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/fundamentos-arq.md
