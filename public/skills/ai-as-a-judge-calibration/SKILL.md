---
name: ai-as-a-judge-calibration
description: "Design, debias, version, and calibrate LLM-as-a-Judge or specialized evaluator scorers (NLI/reward/preference models) for open-ended evaluation. Use when grading relevance, RAG faithfulness, tone, or pairwise preference without exhaustive ground-truth references."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "AI Engineering: Building Applications with Foundation Models (Chip Huyen)"
  source_sections: "Ch. 3: Evaluation Methodology (pp. 113–158 (PDF pp. 137–182)); Ch. 4: Evaluate AI Systems (pp. 159–210 (PDF pp. 183–234))"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/ai-as-a-judge-calibration"
  raw_url: "https://software-engineering-brain.vercel.app/skills/ai-as-a-judge-calibration/SKILL.md"
---

# AI-as-a-Judge Design, Debiasing & Calibration

> Source: **AI Engineering: Building Applications with Foundation Models (Chip Huyen)** — Ch. 3: Evaluation Methodology (pp. 113–158 (PDF pp. 137–182)); Ch. 4: Evaluate AI Systems (pp. 159–210 (PDF pp. 183–234)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Treat every AI judge as a pinned, versioned system (model + rubric + T=0), use discrete classification or anchored 1–5 scales, swap A/B order on pairwise checks, and calibrate against human labels.

## Workflow checklist

Progress:
- [ ] Step 1: Verify whether exact functional checks (unit tests, schema validation, DeBERTa NLI entailment) can replace or pre-filter before calling an LLM judge.
- [ ] Step 2: Specify task, explicit criteria, and a compact discrete scale (PASS/FAIL, Entail/Contradict/Neutral, or anchored 1–5)—never wide continuous floats.
- [ ] Step 3: Require concise reasoning BEFORE the final verdict token and pin temperature=0, exact model snapshot ID, and judge prompt version hash.
- [ ] Step 4: Mitigate biases: swap (A, B) vs. (B, A) orderings for pairwise judges (treating flips as TIE), penalize verbosity fluff in the rubric, and avoid judging a model against rivals using itself.
- [ ] Step 5: Calibrate judge agreement against a 30–100 sample human-annotated gold set before trusting automated scores, and use Bradley-Terry (not order-sensitive Elo) for multi-model rankings.

## Structural blueprint

```text
[Sample: Query, Context, Resp A / B]
                 |
      +----------+----------+
      v                     v
[Judge (A, B) T=0]    [Judge (B, A) T=0]   <-- Versioned Model + Anchored Rubric
      |                     |
      +---------->+<--------+
                  v
      [Order Consistent? Yes -> Winner | No -> TIE + Flag]
                  |
                  v
      [Calibrate vs. Human Gold Set (>=80% Agreement)]
```

## Gotchas & LLM anti-patterns

- Comparing 'faithfulness' scores across MLflow (1–5), Ragas (0/1), and LlamaIndex (YES/NO) as if they measured the same scale.
- Using GPT-4 to benchmark GPT-4 against Claude without accounting for +10%–25% self-bias.
- Silently editing the judge prompt mid-project, turning historical quality dashboards into apples-to-oranges noise.
- Running synchronous frontier-LLM judges on 100% of live traffic, doubling both API cost and user-facing latency.
- Trusting verbosity-biased judges that reward 100-word wrong answers over 50-word accurate ones.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Judge-to-human agreement meets or exceeds calibration target (e.g., >=80%), pairwise position-flip rate is logged, and every eval run records immutable judge model + prompt hashes.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Never allow an AI coding agent to modify both the system prompt under test and the AI judge prompt in the same PR—separate judge governance prevents reward hacking.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#evaluation-methodology
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#evaluate-ai-systems
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/ai-engineering.md
