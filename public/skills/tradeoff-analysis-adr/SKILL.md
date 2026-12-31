---
name: tradeoff-analysis-adr
description: "Conduct rigorous, context-grounded trade-off analyses for novel architectural decisions with no 'best practice': untangle coupled dimensions, construct MECE candidate sets, escape the Out-of-Context Trap by modeling concrete domain scenarios, avoid silver-bullet evangelism, distill the bottom line for stakeholders, and document choices in concise ADRs guarded by fitness functions. Use for any consequential architecture decision (messaging, data platforms/Data Mesh, repo strategy, service splits). Produces a MECE qualitative matrix, 3+ domain scenario models, stakeholder bottom-line brief, ADR, and CI fitness function plan."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)"
  source_sections: "Ch. 1: What Happens When There Are No \"Best Practices\"? (pp. 1–22 (PDF pp. 19–40)); Ch. 14: Managing Analytical Data (pp. 381–398 (PDF pp. 399–416)); Ch. 15: Build Your Own Trade-Off Analysis (pp. 399–418 (PDF pp. 417–436))"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/tradeoff-analysis-adr"
  raw_url: "https://software-engineering-brain.vercel.app/skills/tradeoff-analysis-adr/SKILL.md"
---

# Bespoke Trade-Off Analysis, MECE Evaluation & ADR Authoring

> Source: **Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)** — Ch. 1: What Happens When There Are No "Best Practices"? (pp. 1–22 (PDF pp. 19–40)); Ch. 14: Managing Analytical Data (pp. 381–398 (PDF pp. 399–416)); Ch. 15: Build Your Own Trade-Off Analysis (pp. 399–418 (PDF pp. 417–436)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Seek the least worst combination of trade-offs inside concrete domain context: build MECE options, score independently before merging, model >=3 real domain scenarios (including complex error/multi-entity cases), distill 1 stakeholder bottom-line fork, and guard accepted downsides with automated fitness functions and tests.

## Workflow checklist

Progress:
- [ ] Step 1: Untangle dimensions: inventory static/dynamic coupling points and identify which variables force downstream changes.
- [ ] Step 2: Construct a MECE option list—verify zero category overlap (Mutually Exclusive) and zero missing modern alternatives (Collectively Exhaustive).
- [ ] Step 3: Evaluate each option independently, assemble a qualitative comparison matrix, and weight rows strictly by the real business/technical context (escaping the Out-of-Context Trap).
- [ ] Step 4: Model at least 3 concrete domain scenarios (including multi-entity workflows, PII/security, and failure cases) to expose hidden tipping points.
- [ ] Step 5: Distill the matrix into a 1–2 sentence bottom-line stakeholder trade-off question, publish a concise Context/Decision/Consequences ADR, and attach automated fitness functions/spikes to verify the riskiest accepted downsides.

## Structural blueprint

```text
3-STEP TRADE-OFF ENGINE (Ch. 2 & Ch. 15)
  1. UNTANGLE  --> Static & Dynamic Coupling Map (what changes together?)
  2. ANALYZE   --> MECE Options + Independent Qualitative Scoring + 3 Domain Scenarios
  3. ASSESS    --> Context-Weighted Winner + 1-Line Stakeholder Bottom Line
                         |
                         v
         [ Concise 1-2p ADR ]  +  [ Automated CI Fitness Functions / Tests ]
         (Context/Decision/       (Turns qualitative speculation into
          Consequences)            verifiable engineering!)
```

## Gotchas & LLM anti-patterns

- The Out-of-Context Trap: counting raw unweighted checkmarks picks the wrong winner when 2 high-priority domain constraints dominate.
- Non-MECE comparisons (e.g., comparing a raw queue to an entire ESB, or omitting Kafka/Data Mesh) invalidate the entire trade-off analysis.
- Drowning executives in 20-row technical matrices instead of 1 crisp business outcome trade-off stalls decision making.
- Allowing technology evangelists to force you into arguing the opposite extreme turns objective trade-off analysis into a religious war.
- Choosing a solution without attaching tests/fitness functions to guard its known downsides guarantees silent architectural decay.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every consequential decision has a versioned 1–2 page ADR with MECE alternatives, >=3 modeled domain scenarios, explicit Consequences/trade-offs accepted, and automated tests or fitness functions guarding the top risk.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

LLMs naturally produce symmetrical, out-of-context pro/con tables and lean toward popular industry buzzwords; explicitly prompt AI agents to construct MECE options, weight criteria by your actual constraints, model the hardest multi-entity scenario, and emit an executable fitness function alongside the ADR.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#no-best-practices
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#managing-analytical-data
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#build-your-own-trade-off-analysis
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/arch-hard-parts.md
