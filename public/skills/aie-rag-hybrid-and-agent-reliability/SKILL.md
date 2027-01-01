---
name: aie-rag-hybrid-and-agent-reliability
description: "Design high-precision RAG and bounded-error agent systems from Chip Huyen's Chapter 6: combine term-based BM25 with embedding retrieval via Reciprocal Rank Fusion (RRF, k=60), size overlapping chunks with contextual headers, decide RAG vs. cached long context (<200K tokens), decouple Agent Planning/Validation/Execution to stop runaway loops, calculate compounding step reliability (p^n), and run tool ablation & transition-tree audits."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "AI Engineering: Building Applications with Foundation Models (Chip Huyen)"
  source_sections: "Ch. 6: RAG and Agents (pp. 253–306 (PDF pp. 277–330))"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/aie-rag-hybrid-and-agent-reliability"
  raw_url: "https://software-engineering-brain.vercel.app/skills/aie-rag-hybrid-and-agent-reliability/SKILL.md"
---

# AIE Hybrid RAG (BM25 + Vector RRF) & Reliable Multi-Step Agent Engineering

> Source: **AI Engineering: Building Applications with Foundation Models (Chip Huyen)** — Ch. 6: RAG and Agents (pp. 253–306 (PDF pp. 277–330)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Default to hybrid search (BM25 + dense embeddings merged via RRF k=60 with contextual chunk headers), decouple agent planning from execution behind a validator gate, cap step counts against p^n error compounding, and prune unused tools via ablation.

## Workflow checklist

Progress:
- [ ] Step 1: Check Anthropic's 200K-token (~500 pages) threshold first: if the entire KB is small, static, and cacheable, compare cached long-context prompting against full RAG.
- [ ] Step 2: Combine BM25 (exact IDs, error codes like `EADDRNOTAVAIL`, low latency) with dense embedding search using Reciprocal Rank Fusion (`Score(D) = sum(1 / (60 + r_i(D)))`) + cross-encoder reranking.
- [ ] Step 3: Use recursive boundary-preserving chunking with overlap and prepend contextual headers (title/section/summary) to every chunk; evaluate across all 3 RAG levels (Retrieval Precision/Recall/NDCG/ANN-Benchmarks, Embeddings MTEB, End-to-End Faithfulness).
- [ ] Step 4: Model multi-step agent reliability explicitly (`p_task = p_step^N` — e.g., 95% per step drops to 59.9% over 10 steps!), decouple `Planner -> Validator -> Executor -> Evaluator`, and cap max steps + tool retries.
- [ ] Step 5: Run tool ablation studies (drop tools with zero accuracy lift) and inspect Tool Transition Trees (`P(tool Y | tool X) = 1.0` -> merge into one composite tool) while separating planning failures, tool-call failures, and efficiency metrics.

## Structural blueprint

```text
[Query] -> Query Rewrite -> [BM25 Lexical] + [Dense Vector] -> RRF (k=60) -> Reranker -> Top-K Context
[Agent] -> Planner -> Validator (Schema/Valid Tools/Max Steps) -> Executor <-> Tools -> Evaluator
           Compounding Rule: 0.95^10 = 59.9% -> Fewer composite tools + Validation gate = Higher E2E reliability!
```

## Gotchas & LLM anti-patterns

- Relying on pure vector search for exact SKU/error-code lookups (fails where BM25 excels) or pure n-gram overlap on long documents.
- Halving chunk size blindly without accounting for 2× vector storage/search cost and severed context across boundaries.
- Attaching 50+ overlapping tools to an agent prompt without ablation, bloating tokens and degrading tool-selection accuracy.
- Coupling agent planning and write execution with zero validator or step cap, allowing 100-step API-burning infinite loops.
- Measuring only final RAG answer accuracy while ignoring retrieval Context Recall failures.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Hybrid RRF beats single-retriever Context Recall/MRR on domain evals, agent validator blocks invalid tool calls before execution, and step-budget tests keep multi-step completion above target SLO.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** Hybrid BM25+Vector RRF (k=60) exact error-code retrieval, 10-step agent compounding error reduction via tool composition (`P(B|A)=1.0`), validator gate blocking invalid tool call, and 200K-token long-context triage
- **Without skill:** Vector-only missed exact `EADDRNOTAVAIL` top-1, unmerged 10-step loop dropped reliability to 59.9%, executed hallucinated tool unchecked, overbuilt RAG for 45K-token static KB -> 0/4 checks passed
- **With skill:** Hybrid RRF (k=60) ranked exact doc #1, composite tool cut steps 10->5 boosting reliability 59.9%->77.4% (+17.5pp), validator blocked invalid tool pre-execution, routed 45K KB to cached prompt -> 4/4 checks passed (100%)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-aie.mjs`

## Why this matters in the AI coding era

Whenever an agent consistently chains two read tools in sequence (`P(B|A) ≈ 1.0`), collapse them into one deterministic composite tool to cut both latency and compounding step-error decay.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#rag-and-agents
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/ai-engineering.md
