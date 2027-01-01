---
name: aie-eval-pipeline-and-judges
description: "Operationalize Chip Huyen's Chapters 3–4 evaluation rigor: compute tokenizer-fair BPC/BPB compression metrics instead of raw post-trained perplexity, enforce exact-before-subjective evaluation layering, debias AI-as-a-Judge prompts (discrete 1-5/classification scales, A/B position swapping, cross-family judging, length control), slice evaluation data against Simpson's paradox, and size datasets for 95% statistical power."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "AI Engineering: Building Applications with Foundation Models (Chip Huyen)"
  source_sections: "Ch. 3: Evaluation Methodology (pp. 113–158 (PDF pp. 137–182)); Ch. 4: Evaluate AI Systems (pp. 159–210 (PDF pp. 183–234))"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/aie-eval-pipeline-and-judges"
  raw_url: "https://software-engineering-brain.vercel.app/skills/aie-eval-pipeline-and-judges/SKILL.md"
---

# AIE Evaluation Pipeline, Information Metrics & Debiased AI Judges

> Source: **AI Engineering: Building Applications with Foundation Models (Chip Huyen)** — Ch. 3: Evaluation Methodology (pp. 113–158 (PDF pp. 137–182)); Ch. 4: Evaluate AI Systems (pp. 159–210 (PDF pp. 183–234)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never rank models by raw post-trained perplexity or unswapped single-family AI judges; normalize cross-tokenizer LM loss to BPB, slice every eval against Simpson's paradox, swap A/B pairwise orderings, and scale sample size 10x for every 3x smaller delta you must detect.

## Workflow checklist

Progress:
- [ ] Step 1: Use BPB (`BPC / (encoding_bits / 8)`) for cross-tokenizer pre-training checks and NEVER use perplexity to rank SFT/RLHF assistants (entropy collapse).
- [ ] Step 2: Separate exact deterministic checks (unit tests, SQL execution, JSON schema, exact/NLI) from subjective AI judges; remember semantic cosine similarity is exact once embeddings are fixed (`+1` identical, `-1` opposite) but depends on embedding quality.
- [ ] Step 3: Specify all 3 formal judge prompt elements (Task, Criteria + anchored examples, Scoring system) following the empirical hierarchy: classification > discrete numerical (typical 1–5) > continuous numerical.
- [ ] Step 4: Cancel first-position bias by running `(A, B)` and `(B, A)` and marking order-flips as TIE; avoid self-bias (+10% GPT-4 / +25% Claude-v1) via cross-family or specialized judges (Cappy/Prometheus/PandaLM) and inspect verbosity bias.
- [ ] Step 5: Slice evaluation metrics by user tier, channel, and input length to catch Simpson's paradox, and size test sets via OpenAI's 95% power rule (~10 for 30% delta, ~100 for 10%, ~1,000 for 3%, ~10,000 for 1%).

## Structural blueprint

```text
[Cross-Tokenizer Base] -> CE(bits)/chars = BPC -> BPB = BPC/(enc_bits/8)
[Open-Ended App]       -> Layer 1 Exact (Tests/SQL/Schema)
                       -> Layer 2 Debiased Judge (Task+Criteria+Discrete 1-5, Swap A/B, Cross-Family)
                       -> Layer 3 Sliced Report (Simpson's Paradox Guard + 10x/3x Sample Power)
```

## Gotchas & LLM anti-patterns

- Confusing raw token cross-entropy with BPB across different tokenizers or encodings (ASCII 7-bit vs. UTF-8 8–32-bit).
- Accepting substring containment on factual QA (e.g., `'September 12, 1929'` wrongly matching reference `'1929'`).
- Comparing 'Faithfulness' scores across MLflow (1–5), Ragas (0/1), and LlamaIndex (YES if ANY context supports) as interchangeable.
- Shipping Model B over Model A from aggregate accuracy (83% vs 78%) when Simpson's paradox means Model A wins EVERY subgroup.
- Treating a 51% comparative win rate as proof of production readiness when both models could still be failing absolute thresholds.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every model/prompt PR runs sliced exact+debiased-judge evaluation with pinned judge version hashes, zero Simpson's paradox reversals, and statistically powered sample counts.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** Cross-tokenizer BPB calculation (6 bits/tok, 2 chars/tok, ASCII 7-bit), Anne Frank substring trap, Simpson's paradox subgroup reversal (Table 4-6), A/B position-bias cancellation, and 3% delta sample-size power
- **Without skill:** Ranked by raw PPL (wrong), accepted 'September 12, 1929' substring match, picked aggregate winner losing both subgroups, kept order-flipped judge wins, used 50 samples for 3% delta -> 0/5 checks passed
- **With skill:** Computed exact BPC=3 & BPB=3.43 (<50% size), rejected false substring, caught Simpson's paradox reversal, converted order-flipped pairs to TIE, sized 1,000 samples for 3% delta -> 5/5 checks passed (100%)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-aie.mjs`

## Why this matters in the AI coding era

AI agents love summarizing eval outputs into one headline accuracy number; enforce automated per-slice regression assertions and A/B flip-rate checks directly in CI.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#evaluation-methodology
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#evaluate-ai-systems
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/ai-engineering.md
