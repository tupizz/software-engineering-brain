---
name: foundation-model-selection-sampling
description: "Select the right commercial or self-hosted foundation model and configure sampling, test-time compute, and structured-output enforcement. Use when evaluating Build vs. Buy across 7 axes, auditing multilingual token costs, tuning temperature/top-p, or guaranteeing JSON/YAML/SQL schema reliability."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "AI Engineering: Building Applications with Foundation Models (Chip Huyen)"
  source_sections: "Ch. 2: Understanding Foundation Models (pp. 49–112 (PDF pp. 73–136)); Ch. 4: Evaluate AI Systems (pp. 159–210 (PDF pp. 183–234))"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/foundation-model-selection-sampling"
  raw_url: "https://software-engineering-brain.vercel.app/skills/foundation-model-selection-sampling/SKILL.md"
---

# Foundation Model Selection, Sampling & Structured Outputs

> Source: **AI Engineering: Building Applications with Foundation Models (Chip Huyen)** — Ch. 2: Understanding Foundation Models (pp. 49–112 (PDF pp. 73–136)); Ch. 4: Evaluate AI Systems (pp. 159–210 (PDF pp. 183–234)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Narrow models through hard attributes → low-correlation public benchmarks → private task evals, set explicit per-task sampling parameters, and enforce structured outputs via schema constraints plus defensive parsing.

## Workflow checklist

Progress:
- [ ] Step 1: Filter candidates by hard constraints first across the 7 Build-vs-Buy axes: data privacy, data lineage/IP, performance, functionality (logprobs/tools), cost curve, version freezing, and edge/on-device needs.
- [ ] Step 2: Shortlist 3–5 models via relevant, low-correlation public benchmarks while discounting saturated or contaminated scores, then run your private eval suite.
- [ ] Step 3: Measure tokenizer fertility (tokens per 100 words) across every user language to catch hidden 3×–10× non-English latency and API cost multipliers.
- [ ] Step 4: Set explicit sampling defaults per task: T=0.0–0.2 for extraction/classification/tools, T≈0.7 with top-p 0.9–0.95 for creative tasks, and generous max_tokens to avoid mid-JSON truncation.
- [ ] Step 5: Layer structured-output reliability: explicit schema + defensive parser (e.g., stripping fences, repairing trailing syntax) + constrained sampling/tool schemas; use compact formats like YAML when output token cost dominates.
- [ ] Step 6: For high-value brittle tasks (SQL, code, math), test Best-of-N with execution verification or self-consistency before upgrading to a 10× pricier model.

## Structural blueprint

```text
[Hard Reqs (7 Axes)] --> [Public Benchmarks] --> [Private Eval + Tokenizer Audit]
                                                              |
                                                              v
[Task Config: T, top_p, max_tokens] --> [Model Call] --> [Constrained / Defensive Parser]
                                                              |
                                          (High-stakes?) --> [Best-of-N Verifier]
```

## Gotchas & LLM anti-patterns

- Picking a production model solely from an unweighted public leaderboard average contaminated by web scraping.
- Assuming T=0 plus a fixed seed yields 100% deterministic outputs across heterogeneous cloud GPU hardware.
- Relying on API 'JSON mode' alone without validating required keys or guarding against max_tokens truncation.
- Ignoring non-English token inflation when estimating latency and per-user unit economics.
- Using Best-of-N blindly with large N in interactive chat, multiplying token bills by N×.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Model selection ADR documents 7-axis trade-offs and private eval scores; production clients enforce explicit sampling params and achieve >=99.5% valid schema parsing.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI coding assistants default to copying generic API calls without explicit temperature, max_tokens, or schema validators—always audit generated SDK calls for sampling and truncation hygiene.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#understanding-foundation-models
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#evaluate-ai-systems
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/ai-engineering.md
