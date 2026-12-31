---
name: production-ai-gateway-guardrails
description: "Design and operate a production AI application platform progressively—from Context Construction and PII/Safety Guardrails to Model Router/Gateway, privacy-safe Caching, Agent Write Loops, full-path Tracing, and Conversational Feedback flywheels. Use when hardening a prototype for production, designing AI FinOps/failover, or building implicit user-feedback pipelines."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "AI Engineering: Building Applications with Foundation Models (Chip Huyen)"
  source_sections: "Ch. 10: AI Engineering Architecture and User Feedback (pp. 449–494 (PDF pp. 473–518))"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/production-ai-gateway-guardrails"
  raw_url: "https://software-engineering-brain.vercel.app/skills/production-ai-gateway-guardrails/SKILL.md"
---

# Progressive 5-Step AI Architecture, Guardrails, Observability & Feedback Loops

> Source: **AI Engineering: Building Applications with Foundation Models (Chip Huyen)** — Ch. 10: AI Engineering Architecture and User Feedback (pp. 449–494 (PDF pp. 473–518)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Evolve AI infrastructure across the 5 progressive layers only as measured needs arise, unify all model access behind a Model Gateway with full-path tracing and drift alerts, scope caches strictly by tenant privacy, and pair implicit workflow feedback with factual accuracy checks.

## Workflow checklist

Progress:
- [ ] Step 1: Route all commercial and self-hosted model calls through a centralized Model Gateway managing credentials, RBAC, token budgets, provider fallbacks, and structured logging.
- [ ] Step 2: Implement Input Guardrails (PII redaction with per-request reverse dictionary, prompt-injection filters) and Output Guardrails (schema validation, toxicity/faithfulness checks, retries, human escalation), running independent checks in parallel.
- [ ] Step 3: Add a fast, cheap intent router upfront to block out-of-scope queries and send simple intents to smaller models before invoking frontier LLMs.
- [ ] Step 4: Enable Exact Caching keyed strictly by tenant/ACL/membership (never sharing user-specific responses); require empirical ROI proof before adding Semantic Caching.
- [ ] Step 5: Instrument full-path traces (query → retrieval → prompt version → model ID → tool calls → latency/cost), monitor MTTD/MTTR/CFR plus 3 drift sources (prompt, user behavior, silent API model updates), and inspect real traces daily.
- [ ] Step 6: Capture frictionless implicit feedback (edits, Tab-accept, early stops, rephrasing, regenerations) with user privacy consent, debiasing against leniency/position/filter-bubble/sycophancy effects.

## Structural blueprint

```text
[User] -> [Tenant-Scoped Exact Cache] -> [Parallel: Intent Router + PII Mask + RAG]
                                                      |
                                                      v
                 [Model Gateway: RBAC | Budgets | Fallback | Trace Logging]
                                                      |
                                                      v
                 [Output Guardrails: Schema | Safety | Escalate | Unmask PII]
                                                      |
                 [Implicit Workflow Feedback + Drift Alerts] --> [Eval & Data Flywheel]
```

## Gotchas & LLM anti-patterns

- Sharing an exact or semantic cache across users without tenant/tier keys, leaking User X's private policy or data to User Y.
- Streaming unmoderated tokens directly to users on high-liability domains without a chunked moderation or retrospective redaction strategy.
- Deploying heavy orchestration frameworks on Day 1 that obscure prompts, trigger hidden retries, and make latency debugging opaque.
- Monitoring only HTTP 200 status codes while silent upstream model updates or prompt edits degrade answer quality by 10%+.
- Fine-tuning or optimizing directly on raw thumbs-up clicks without factual accuracy anchors, creating sycophantic models and degenerate filter bubbles.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Chaos test confirms gateway failover under 429/5xx, PII never leaves VPC unmasked, cache isolation test prevents cross-tenant hits, every request emits a versioned trace, and drift alerts catch snapshot changes.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Never let AI coding agents scatter raw provider SDK calls and API keys across services—mandate a single Model Gateway seam so security, FinOps, tracing, and model swaps stay one change away.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#ai-architecture-user-feedback
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/ai-engineering.md
