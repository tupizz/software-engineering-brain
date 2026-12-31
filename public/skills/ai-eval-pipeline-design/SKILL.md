---
name: ai-eval-pipeline-design
description: "Design an Evaluation-Driven Development (EDD) pipeline before building or scaling any LLM/LMM feature. Use when scoping an AI product, replacing ad hoc vibe checks, defining usefulness thresholds, slicing evaluation sets against Simpson's paradox, or sizing test datasets for statistical confidence."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "AI Engineering: Building Applications with Foundation Models (Chip Huyen)"
  source_sections: "Ch. 1: Introduction to Building AI Applications with Foundation Models (pp. 1–48 (PDF pp. 25–72)); Ch. 3: Evaluation Methodology (pp. 113–158 (PDF pp. 137–182)); Ch. 4: Evaluate AI Systems (pp. 159–210 (PDF pp. 183–234))"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/ai-eval-pipeline-design"
  raw_url: "https://software-engineering-brain.vercel.app/skills/ai-eval-pipeline-design/SKILL.md"
---

# AI Evaluation Pipeline & EDD Design

> Source: **AI Engineering: Building Applications with Foundation Models (Chip Huyen)** — Ch. 1: Introduction to Building AI Applications with Foundation Models (pp. 1–48 (PDF pp. 25–72)); Ch. 3: Evaluation Methodology (pp. 113–158 (PDF pp. 137–182)); Ch. 4: Evaluate AI Systems (pp. 159–210 (PDF pp. 183–234)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Define component-level and end-to-end evaluation guidelines, anchored rubrics, sliced datasets, and business-mapped usefulness thresholds before optimizing prompts, RAG, or finetuning.

## Workflow checklist

Progress:
- [ ] Step 1: Map AI technical criteria (domain accuracy, factual consistency, instruction-following, safety, cost/latency) directly to business KPIs and explicit usefulness thresholds.
- [ ] Step 2: Decompose evaluation across every pipeline component (extraction, retrieval, tool calls, generation) plus per-turn and end-to-end task completion.
- [ ] Step 3: Write unambiguous guidelines defining both what the app must do and what out-of-scope inputs it must refuse, validated on sample cases by humans.
- [ ] Step 4: Create explicit evaluation slices (production distribution, high-value tiers, known failures, typos/noise, out-of-scope) to expose Simpson's paradox.
- [ ] Step 5: Size datasets for target detection deltas (~100 samples for 10% delta, ~1,000 for 3% delta at 95% confidence) and verify variance via bootstrapping.
- [ ] Step 6: Tier evaluation coverage: run fast exact/NLI/schema checks on 100% of traffic, deep AI judges on 1–5% samples, and recurring human expert audits.

## Structural blueprint

```text
[Business KPI & Usefulness Thresholds]
                  |
                  v
[Step 1: Decompose] --> Component Evals (OCR/RAG/SQL) + Turn & Task Evals
                  |
                  v
[Step 2: Rubric]    --> In-Scope + Out-of-Scope Rules + Human-Validated Anchors
                  |
                  v
[Step 3: Tiered Run]--> 100% Exact/NLI/Schema + 1-5% AI Judge + Daily Human Audit
                  |
                  v
[Sliced Report]     --> Prod | VIP | Edge/Typos | Out-of-Scope + Bootstrap 95% CI
```

## Gotchas & LLM anti-patterns

- Running A/B prompt tests on 15–20 prompts and shipping noise as a '+5% win'.
- Reporting only an aggregate average while Simpson's paradox hides a regression in paying customers or high-risk intents.
- Measuring only end-to-end generation scores without isolating retriever or parser failures.
- Deploying an AI feature without a usefulness threshold or Crawl-Walk-Run gate, then spending months firefighting the 80%→95% last mile.
- Failing to version eval datasets, rubrics, and judge settings alongside code releases.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: CI executes the versioned sliced eval harness automatically, outputs 95% bootstrap confidence intervals per slice, and blocks merges that breach any usefulness threshold.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Coding agents can rewrite prompts and pipelines in seconds; without a locked, statistically sized EDD harness, AI-accelerated iteration quickly becomes high-speed regression.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#intro-ai-engineering
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#evaluation-methodology
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#evaluate-ai-systems
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/ai-engineering.md
