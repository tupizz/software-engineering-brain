---
name: ai-dataset-curation-synthesis
description: "Curate, synthesize, deduplicate, clean, and format high-leverage datasets for SFT, preference tuning, distillation, or evaluation. Use when scaling small seed sets with AI synthesis, avoiding train/test leakage and model collapse, stripping noisy markup/PII, or aligning chat templates."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "AI Engineering: Building Applications with Foundation Models (Chip Huyen)"
  source_sections: "Ch. 8: Dataset Engineering (pp. 363–404 (PDF pp. 387–428))"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/ai-dataset-curation-synthesis"
  raw_url: "https://software-engineering-brain.vercel.app/skills/ai-dataset-curation-synthesis/SKILL.md"
---

# AI Dataset Curation, Verified Synthesis & Cleaning Pipeline

> Source: **AI Engineering: Building Applications with Foundation Models (Chip Huyen)** — Ch. 8: Dataset Engineering (pp. 363–404 (PDF pp. 387–428)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Optimize data quality and task diversity over raw volume, verify every synthetic example programmatically or with debiased judges, deduplicate before train/test splitting, and always preserve immutable raw data with manual inspection.

## Workflow checklist

Progress:
- [ ] Step 1: Audit all 6 quality criteria (relevant, aligned, consistent, formatted, unique, compliant/licensed) and reuse eval rubrics as written annotation guidelines.
- [ ] Step 2: Validate finetuning lift on a small 50–100 sample gold slice and plot 25%/50%/100% learning curves before scaling annotation or synthesis spend.
- [ ] Step 3: Choose verification-friendly synthesis patterns: execution/linter self-correction for code/SQL, back-translation for translation/docs, reverse instructions for long-form writing, and swapped-order judges for preferences.
- [ ] Step 4: Anchor synthetic datasets with real human data to prevent recursive model collapse, and verify teacher model Terms of Service permit distillation.
- [ ] Step 5: Spend >=15 minutes manually inspecting samples alongside length/topic/annotator distributions to catch markup noise, annotator fatigue, and edge bugs.
- [ ] Step 6: Process immutably (never overwrite raw data): deduplicate via MinHash/Bloom BEFORE train/test splitting, strip HTML/Markdown noise and PII, and match inference prompt/chat-template formatting down to whitespace.

## Structural blueprint

```text
[Raw / Seed Data (Immutable Copy)] --> [Manual 15m Inspection + Stats]
               |
               v
[Verified Synthesis: Exec/Lint | Back-Translation | Reverse Inst] + [Real Data Mix]
               |
               v
[MinHash/Bloom Dedup] --> [Train/Val/Test Split] --> [Clean HTML/PII] --> [Exact Chat Template]
```

## Gotchas & LLM anti-patterns

- Splitting train and test sets BEFORE deduplicating, leaking near-duplicates into eval and inflating accuracy.
- Leaving 0.1% highly repeated sequences in training data—repeating 0.1% 100× can halve effective model capacity.
- Training on raw scraped HTML/Markdown instead of cleaning markup (Databricks gained +20% accuracy and -60% tokens just by stripping it).
- Distilling from a proprietary API whose license prohibits training derivative models, creating legal/IP exposure.
- Introducing subtle whitespace or delimiter skew between finetuning samples (`item -->`) and production prompts (`item --> `).

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Dataset manifest verifies license compliance, zero PII detections, <1% cross-split MinHash overlap, cleaned markup, and 100% pass on exact chat-template round-trip formatting tests.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Never outsource dataset inspection completely to scripts or agents—15 minutes of direct human inspection catches systemic prompt/annotation artifacts faster than hours of hyperparameter tuning.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#dataset-engineering
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/ai-engineering.md
