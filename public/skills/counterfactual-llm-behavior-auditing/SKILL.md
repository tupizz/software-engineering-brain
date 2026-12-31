---
name: counterfactual-llm-behavior-auditing
description: "Use when investigating unexpected LLM behaviors in the wild, auditing causal claims in AI safety/system-card reviews, benchmarking interpretability or observability tools (AOs, NLAs, SAEs, trace analyzers), or preparing self-prediction fine-tuning datasets. Runs CHIVE-style multi-sample counterfactual prompt edits (30 samples, 5–15 minimal edits), enforces paired transcript-only uplift baselines (Accuracy + AUROC), separates transcript-visible vs. tool-only signals, and rejects unverified prose explanations as ground truth."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Would this change your answer? Evaluating explanations of LLM behavior in the wild with counterfactual experiments (Adam Karvonen (Anthropic Fellows Program), Euan Ong, Subhash Kantamneni, Samuel Marks · Anthropic, 2026-08-21)"
  source_sections: "Sec. 1: Counterfactual Simulatability and the Four-Stage CHIVE Pipeline; Sec. 2: Zero Uplift from Activation-Reading Interpretability Tools—and Why They Fail; Sec. 3: System Card Caveats: Proxy Distribution Shift, Belief Claims, and Suggestive Evidence; Sec. 4: Fine-Tuning Models on In-the-Wild Counterfactuals for OOD Self-Prediction"
  domain: "applied-ai-evals"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/counterfactual-llm-behavior-auditing"
  raw_url: "https://software-engineering-brain.vercel.app/skills/counterfactual-llm-behavior-auditing/SKILL.md"
---

# Counterfactual LLM Behavior Auditing & Tool Uplift Evaluation

> Source: **Would this change your answer? Evaluating explanations of LLM behavior in the wild with counterfactual experiments (Adam Karvonen (Anthropic Fellows Program), Euan Ong, Subhash Kantamneni, Samuel Marks · Anthropic, 2026-08-21)** — Sec. 1: Counterfactual Simulatability and the Four-Stage CHIVE Pipeline; Sec. 2: Zero Uplift from Activation-Reading Interpretability Tools—and Why They Fail; Sec. 3: System Card Caveats: Proxy Distribution Shift, Belief Claims, and Suggestive Evidence; Sec. 4: Fine-Tuning Models on In-the-Wild Counterfactuals for OOD Self-Prediction.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never treat an LLM's prose self-explanation or a passive activation readout as causal proof; verify causal claims with multi-sample counterfactual prompt edits and benchmark every diagnostic tool against an identical transcript-only baseline.

## Workflow checklist

Progress:
- [ ] Step 1: Establish baseline behavior rate by sampling 30 responses from the target model on the triggering prompt rather than diagnosing a single anecdotal generation.
- [ ] Step 2: Generate 5–15 minimal, single-variable counterfactual prompt edits (identifier names, strict formatting rules like `no-other-text`, tone adjectives, defaults) and resample each variant 30 times to measure exact frequency shifts.
- [ ] Step 3: Have an independent verifier confirm that the winning edit isolates the hypothesized cause without altering the underlying task, and store ONLY the measured Yes/No counterfactual outcomes as ground truth (never LLM-generated open-ended prose).
- [ ] Step 4: When evaluating any interpretability or diagnostic tool (AO, NLA, SAE, or trace plugin), run a paired Transcript-Only Baseline with the exact same predictor model, reporting both Accuracy and AUROC with error bars across >=2 target models and inspecting helped-vs-misled flips.
- [ ] Step 5: In safety reports and system cards, write out the implicit counterfactual behind every belief claim, partition transcript-visible vs. tool-only signals (noting pre- vs. post-action timing), and label any passive readout lacking interventional verification as 'suggestive evidence only'.
- [ ] Step 6: When fine-tuning models for self-prediction, supervise on single-claim binary counterfactual follow-up turns across diverse in-the-wild transcripts and verify zero-shot OOD transfer on an unseen causal family (e.g., planted hints) plus held-out OOD transcript sources.

## Structural blueprint

```text
CHIVE AUDIT & UPLIFT WORKFLOW
  1. SAMPLE     : Run target model x30 on prompt -> measure baseline rate (e.g., 26/30)
  2. INVESTIGATE: Run 5-15 single-variable prompt edits x30 -> measure deltas (e.g., 1/30)
  3. VERIFY     : Independent judge confirms isolation -> emit Ground-Truth Yes/No label
  4. UPLIFT GATE: Predictor(Transcript Only) vs Predictor(Transcript + <=5 Tool Calls)
                  ├── Metrics: Accuracy + AUROC + error bars across >=2 target models
                  └── Audit  : Separate transcript-visible cues vs tool-only signals
  5. REPORT     : Passive activation readout without intervention => "SUGGESTIVE EVIDENCE ONLY"
  6. FINE-TUNE  : Append verified binary claim as follow-up turn -> test OOD zero-shot transfer
```

## Gotchas & LLM anti-patterns

- Treating plausible open-ended LLM explanations as ground truth; they frequently omit important causal factors or contain partial inaccuracies and yielded weaker mixed results as fine-tuning targets.
- Cherry-picking one vivid interpretability win (like NLA mentioning `min`/`max`) while ignoring offsetting cases where thousands of correlational tool tokens mislead the predictor and neutralize net uplift.
- Publishing system-card interpretability conclusions without a transcript-only reference baseline, conflating corroboration of text-visible cues with novel internal-state discovery.
- Conflating post-action activation representations (e.g., recognizing past deception during cleanup) with pre-action causal intent to deceive.
- Reporting only Accuracy without AUROC (or skipping probability calibration), which hides strong ranking models whose default threshold is miscalibrated (e.g., 0.96 AUROC vs. 0.64 Accuracy).

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Confirm every claimed causal factor reproduces a statistically clear rate shift across 30 resamples, every diagnostic tool report includes a paired transcript-only Accuracy/AUROC baseline, and every passive-readout safety claim carries an explicit epistemic qualifier.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When an agent starts failing mysteriously after a prompt tweak, resist asking the agent why it failed—run a 10-edit × 30-sample counterfactual sweep on single clauses (especially formatting rules like `no-other-text` or tone lines like `direct, honest, and bold`) to expose the true trigger in minutes.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-counterfactual-llm-explanations#counterfactual-simulatability-and-chive
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-counterfactual-llm-explanations#interpretability-tools-zero-uplift
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-counterfactual-llm-explanations#system-card-implications-and-proxy-limits
- Interactive section: https://software-engineering-brain.vercel.app/articles/anthropic-counterfactual-llm-explanations#training-counterfactual-self-prediction
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/anthropic-counterfactual-llm-explanations.md
- Original primary source: https://alignment.anthropic.com/2026/chive/
