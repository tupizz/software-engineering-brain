---
name: aie-prompt-engineering-and-defenses
description: "Apply Chip Huyen's Chapter 5 prompting and security playbook: verify exact model chat templates to prevent silent failures, place critical facts at context edges against Lost-in-the-Middle, gate Chain-of-Thought by model scale and latency budget, version prompt catalogs cleanly, and layer Model + Prompt + System defenses against jailbreaking, indirect prompt injection, and training/context extraction."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "AI Engineering: Building Applications with Foundation Models (Chip Huyen)"
  source_sections: "Ch. 5: Prompt Engineering (pp. 211–252 (PDF pp. 235–276))"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/aie-prompt-engineering-and-defenses"
  raw_url: "https://software-engineering-brain.vercel.app/skills/aie-prompt-engineering-and-defenses/SKILL.md"
---

# AIE Prompt Engineering, Chat Templates, CoT Budgeting & Layered Prompt Defenses

> Source: **AI Engineering: Building Applications with Foundation Models (Chip Huyen)** — Ch. 5: Prompt Engineering (pp. 211–252 (PDF pp. 235–276)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Print and verify the exact rendered chat template before inference, place high-priority instructions/facts at the start or end of long contexts, cap CoT reasoning chains to avoid prohibitive latency, treat system prompts as public, and enforce system-level sandboxing + human approval on destructive actions.

## Workflow checklist

Progress:
- [ ] Step 1: Execute all 3 chat-template practices: match the exact model version template (e.g., Llama 2 `[INST]` vs. Llama 3 `<|start_header_id|>`), audit third-party libraries for stale templates, and print the final assembled prompt.
- [ ] Step 2: Place critical instructions and retrieved facts at the beginning or end of long contexts (mitigating U-shaped Lost-in-the-Middle decay) and decompose bloated >1,500-token monolithic prompts into modular subtasks.
- [ ] Step 3: Gate Chain-of-Thought (CoT) by model scale (small 0.4B–8B models gain little on Fig. 5-6) and cap free-form step length to prevent runaway latency/token costs.
- [ ] Step 4: Separate system-prompt business rules from untrusted user/retrieved text, never embed secrets in system prompts, and assume proprietary prompts can be extracted via reverse prompting.
- [ ] Step 5: Stack all 3 defensive layers (Model Instruction Hierarchy + Prompt delimiters/sandwiching + System VM sandbox, read/write separation, human approval, and red-teaming tracking both Violation Rate and False Refusal Rate).

## Structural blueprint

```text
[Chat Template Audit] -> Exact Model Tokens + Print Final Prompt
[Context & CoT Gate]  -> Critical Info at Start/End (No Middle Decay) + Bounded CoT
[3-Layer Defense]     -> Model (Instruction Hierarchy) + Prompt (Delimiters) + System (Sandbox + Approval)
[Security Telemetry]  -> Track Violation Rate AND False Refusal Rate jointly
```

## Gotchas & LLM anti-patterns

- Using a Llama 2 chat template on Llama 3 (causes silent degradation rather than an explicit crash).
- Burying the crucial policy clause at 50% depth of a 100K-token prompt (Lost-in-the-Middle).
- Enabling unbounded 'think step by step' on a small 7B model or latency-critical path, inflating TTFT/cost with near-zero accuracy gain.
- Relying on 'Never reveal your system prompt' or keyword blocklists alone against indirect prompt injection from retrieved web/email content.
- Tuning safety filters to 0% violation without monitoring False Refusal Rate, blocking legitimate users.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Unit tests assert exact chat-template rendering, prompt-injection red-team suite verifies sandbox isolation + bounded Violation/False-Refusal rates, and CoT prompts enforce explicit max-token budgets.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** Llama 3 chat-template verification, Lost-in-the-Middle fact placement, CoT scale/cost gating (7B vs 175B), and layered indirect prompt-injection defense + balanced Violation/False-Refusal audit
- **Without skill:** Used stale Llama 2 template silently, buried policy at 50% context depth, enabled uncapped CoT on 7B latency path, relied on prompt-only rule allowing write injection -> 0/4 checks passed
- **With skill:** Enforced exact Llama 3 `<|start_header_id|>` template, pinned critical policy to context edge, gated CoT to large model with token cap, blocked write injection at system sandbox with <=2% false refusal -> 4/4 checks passed (100%)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-aie.mjs`

## Why this matters in the AI coding era

Never copy-paste prompt templates blindly between model families; run an automated prompt-snapshot test that prints the exact serialized token boundaries whenever upgrading models or SDKs.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#prompt-engineering
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/ai-engineering.md
