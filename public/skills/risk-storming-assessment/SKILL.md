---
name: risk-storming-assessment
description: "Use before implementing a new architecture, after major features/refactors, or when auditing operational/security risks. Runs the 3-phase Risk Storming protocol (Identification -> Consensus -> Mitigation) using the 3x3 Impact x Probability Risk Matrix and tracks ongoing risk trajectories via fitness functions."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Fundamentals of Software Architecture (Mark Richards, Neal Ford)"
  source_sections: "Ch. 22: Analyzing Architecture Risk (pp. 667–700); Ch. 23: Diagramming Architecture (pp. 701–714); Ch. 24: Making Teams Effective (pp. 715–748); Ch. 25: Negotiation and Leadership Skills (pp. 749–775)"
  domain: "architecture-foundations"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/risk-storming-assessment"
  raw_url: "https://software-engineering-brain.vercel.app/skills/risk-storming-assessment/SKILL.md"
---

# Collaborative Risk Storming & Directional Risk Assessment

> Source: **Fundamentals of Software Architecture (Mark Richards, Neal Ford)** — Ch. 22: Analyzing Architecture Risk (pp. 667–700); Ch. 23: Diagramming Architecture (pp. 701–714); Ch. 24: Making Teams Effective (pp. 715–748); Ch. 25: Negotiation and Leadership Skills (pp. 749–775).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never assess architecture risk solo: run silent individual Impact x Probability scoring (marking unfamiliar technology as Risk 9), converge collaboratively on one criterion per session, and negotiate cost-proportional mitigations with business sponsors.

## Workflow checklist

Progress:
- [ ] Step 1: Prepare an up-to-date C4/topological architecture diagram (Solid=Sync, Dashed=Async, Legend included) and select ONE driving criterion (e.g., Availability, Elasticity, or Security).
- [ ] Step 2: Phase 1 (Individual Identification): Have architects, senior devs, and tech leads privately score areas on 1–9 (Impact 1–3 x Probability 1–3; unknown probability = 3; unfamiliar/unproven tech = 9).
- [ ] Step 3: Phase 2 (Collaborative Consensus): Post all stickies onto the diagram, skip unanimous agreements, and facilitate psychologically safe debate over every discrepancy (watching for Pluralistic Ignorance).
- [ ] Step 4: Phase 3 (Mitigation & Negotiation): Design concrete mitigations for High risks (6–9)—such as DB splits, Ambulance priority queues, outbreak caches, or isolated API gateways—and negotiate cost vs. risk with business sponsors.
- [ ] Step 5: Publish the Domain x Criteria Risk Assessment table (filtered High-Risk view for executives) and overlay continuous fitness-function Risk Direction triangles (up/down/flat).

## Structural blueprint

```text
Updated C4 Diagram + Single Risk Criterion (e.g., Availability / Elasticity / Security)
  |
  +-> [Phase 1: Silent Individual Scoring]  (Impact 1-3 x Prob 1-3 | Unknown Tech = 9)
  |
  +-> [Phase 2: Collaborative Consensus]    (Post Stickies -> Debate Divergences Only)
  |
  +-> [Phase 3: Mitigation + Biz Trade-Off] (Redesign 6-9 Risks -> Verify SLAs -> Cost Sign-Off)
  |
  v
[Living Risk Assessment Table: Domain x '-ilities' + Fitness Direction (^ / v / o)]
```

## Gotchas & LLM anti-patterns

- Excluding developers from Risk Storming—missing Risk 9 technology skill gaps ('What is Redis?') and real production failure scars.
- Skipping silent Phase 1 so the highest-ranking architect anchors everyone's risk scores.
- Trying to risk-storm 4–5 criteria in one chaotic meeting instead of focusing on one criterion at a time.
- Showing an unfiltered low/medium/high clutter matrix to executives instead of filtering for High-risk signal.
- Treating Risk Storming as a one-time upfront waterfall gate instead of a recurring lifecycle practice.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every Risk 6–9 hotspot has an updated architecture mitigation diagram, verified external vendor SLA/SLO, team training plan, or documented business risk acceptance—and Risk Direction trends are tracked continuously.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** Nurse Hotline + unfamiliar cache architecture across Availability, 500 req/s flu-surge Elasticity, HIPAA Gateway Security, and team familiarity
- **Without skill:** Solo architect bias (gateway=2, unknown cache=3, surge=4) -> detects only 1/4 high risks, 4 unmitigated high risks, total residual risk=30
- **With skill:** 3-phase Risk Storming + unknown-tech=9 rule + DB split/SLA + Ambulance/Outbreak Cache + 3 HIPAA Gateways -> detects 4/4 high risks, 0 unmitigated high risks, residual risk=7 (-76.7%)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-fsa2.mjs`

## Why this matters in the AI coding era

Use AI tools (like vision-capable diagram reviewers) as ONE extra participant in Phase 1 to spot structural SPOFs or missing backpressure queues, while relying on real developers and SREs in Phase 2 to surface team skill gaps (Risk 9) and production operational history.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#analyzing-architecture-risk
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#diagramming-and-presenting-architecture
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#making-teams-effective
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#negotiation-and-leadership-skills
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/fundamentos-arq.md
