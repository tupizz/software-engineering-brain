---
name: sahp-contracts-datamesh-tradeoffs
description: "Use when designing inter-service contracts, architecting analytical Data Mesh DPQs, or running executive trade-off workshops. Places each integration edge on the strict-to-loose contract spectrum with Consumer-Driven Contracts, eliminates stamp-coupling bandwidth waste, enforces async-only cooperative DPQs with completeness fitness functions (ADR-14), and runs MECE context-weighted trade-off analyses that defeat the Out-of-Context Trap and technology evangelism."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)"
  source_sections: "Ch. 13: Contracts (pp. 365–380 (PDF pp. 383–398)); Ch. 14: Managing Analytical Data (pp. 381–398 (PDF pp. 399–416)); Ch. 15: Build Your Own Trade-Off Analysis (pp. 399–418 (PDF pp. 417–436))"
  domain: "distributed-systems"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/sahp-contracts-datamesh-tradeoffs"
  raw_url: "https://software-engineering-brain.vercel.app/skills/sahp-contracts-datamesh-tradeoffs/SKILL.md"
---

# SAHP Contracts, Data Mesh (DPQs) & MECE Trade-Off Analysis

> Source: **Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)** — Ch. 13: Contracts (pp. 365–380 (PDF pp. 383–398)); Ch. 14: Managing Analytical Data (pp. 381–398 (PDF pp. 399–416)); Ch. 15: Build Your Own Trade-Off Analysis (pp. 399–418 (PDF pp. 417–436)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Keep contracts on a 'need to know' basis matched per edge to semantic coupling and release cadence, feed Data Mesh DPQs strictly via async eventual consistency, and never pick a matrix winner without applying narrow system context and concrete domain scenarios.

## Workflow checklist

Progress:
- [ ] Step 1: Decide strict vs. loose contracts per edge BEFORE picking transport (gRPC/REST/GraphQL/KVP); use loose extensible contracts when external release gates (e.g., public app store, ADR-13) slow client deployment, and govern loose microservice contracts with pull-model Consumer-Driven Contracts in CI/CD.
- [ ] Step 2: Audit high-frequency payloads for accidental 'just in case' stamp coupling (`payload_KB x req/s` bandwidth calculation); allow stamp coupling only when deliberately carrying workflow state in choreography.
- [ ] Step 3: Architect analytical data via domain-owned cooperative Data Product Quanta (Source-aligned, Aggregate, Fit-for-purpose) fed strictly via Parallel Saga(aeo) or Anthology Saga(aec)—never synchronous transactions—and guard ML/trend DPQs with all-or-none completeness fitness functions (e.g., >1 min timestamp gap marks day exempt, ADR-14).
- [ ] Step 4: Build MECE comparison lists (zero overlaps like Queue vs. whole ESB; zero omissions like skipping Kafka) and highlight ONLY the 2-3 context-critical rows to avoid the Out-of-Context Trap.
- [ ] Step 5: Model at least 3 concrete domain scenarios (easy maintenance, extensibility, and hard cross-entity/PII/scaling cases), distill one business bottom-line question for nontechnical stakeholders, and convert shortlisted qualitative hypotheses into quantitative facts via spikes & automated fitness functions.

## Structural blueprint

```text
[Contracts]   Strict(XSD/JSON Schema/gRPC) <-> GraphQL/REST <-> Loose(KVP JSON + Pull CDCs)
              Audit bandwidth (bytes x req/s) | App-store lag -> Loose + Extension (ADR-13)
[Data Mesh]   [Service] --Tight/Async(aeo/aec)--> [Native DPQ] --Loose--> [Aggregate/ML DPQ]
              Guard trends w/ All-or-None Gap Fitness (>1 min -> exempt day) + CDC test
[Trade-Offs]  MECE List -> Highlight Context Rows -> Model 3 Scenarios -> 1-Line Bottom Line -> Test!
```

## Gotchas & LLM anti-patterns

- Falling into the Out-of-Context Trap by picking the column with more raw checkmarks (5-3 Shared Library) when polyglotism and high volatility require Shared Service.
- Coupling a Wishlist consumer strictly to a 500 KB Profile payload just to read `name` (1,000,000 KB/s vs. 400 KB/s at 2,000 req/s).
- Ingesting partial-day outage feeds into ML/trend DPQs instead of exempting incomplete days, making outages look like real demand drops.
- Letting technology evangelists bait the architect into debating the opposite extreme instead of reframing around trade-offs and protective fitness functions.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every inter-service contract is scoped 'need to know' with CDC CI tests on loose links; every DPQ is fed asynchronously with a completeness fitness function; every major ADR includes a MECE context-weighted trade-off table, 3 domain scenarios, and a 1-sentence stakeholder bottom line.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** 2,000 req/s Wishlist-Profile payload sizing (500 KB vs 200 B), polyglot/high-volatility 8-row matrix (Figs. 15-3/15-4), and 95s-gap daily ML feed (ADR-14)
- **Without skill:** Consumed 1,000,000 KB/s via stamp coupling, fell into Out-of-Context Trap (5-3 -> Shared Library), ingested 95s-gap partial day into ML forecast
- **With skill:** Cut bandwidth to 400 KB/s (-99.96%), context-weighted matrix (12 vs 2) flipped accurately to Shared Service, exempted 95s-gap day via ADR-14 fitness function
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-sahp.mjs`

## Why this matters in the AI coding era

Never ask an LLM 'which technology is best?' out of context—supply your 2-3 governing constraints, demand a MECE comparison table with explicit disadvantages for the recommended choice, and verify claims with a small spike or fitness function.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#contracts
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#managing-analytical-data
- Interactive chapter: https://software-engineering-brain.vercel.app/books/arch-hard-parts#build-your-own-trade-off-analysis
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/arch-hard-parts.md
