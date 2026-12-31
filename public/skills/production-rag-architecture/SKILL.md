---
name: production-rag-architecture
description: "Architect and optimize production Retrieval-Augmented Generation (RAG) systems over text, multimodal, and tabular/SQL sources. Use when deciding RAG vs. long-context, choosing BM25 vs. vector ANN indices, implementing hybrid search with RRF and reranking, or fixing low context recall and multi-turn retrieval failures."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "AI Engineering: Building Applications with Foundation Models (Chip Huyen)"
  source_sections: "Ch. 6: RAG and Agents (pp. 253–306 (PDF pp. 277–330))"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/production-rag-architecture"
  raw_url: "https://software-engineering-brain.vercel.app/skills/production-rag-architecture/SKILL.md"
---

# Production RAG & Hybrid Retrieval Architecture

> Source: **AI Engineering: Building Applications with Foundation Models (Chip Huyen)** — Ch. 6: RAG and Agents (pp. 253–306 (PDF pp. 277–330)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Start with a BM25 baseline (or direct cached long-context if corpus <200K tokens), then evolve to hybrid BM25 + semantic retrieval fused via RRF, contextual chunk enrichment, multi-turn query rewriting, and reranking—evaluating retrieval separately from generation.

## Workflow checklist

Progress:
- [ ] Step 1: Verify corpus size and freshness: if static and <200K tokens, benchmark direct prompt-cached long context before building vector infrastructure.
- [ ] Step 2: Establish a term-based baseline (BM25/Elasticsearch) with recursive overlapping chunking and measure Context Precision, Context Recall (or MRR/NDCG), and end-to-end Faithfulness.
- [ ] Step 3: Add multi-turn query rewriting so ambiguous follow-ups ('How about Emily Doe?') become self-contained search queries before hitting retrievers.
- [ ] Step 4: Implement hybrid search combining BM25 (preserves exact error codes/IDs) + dense embeddings (ANN via HNSW/IVF-PQ) fused with Reciprocal Rank Fusion (k=60) and a cross-encoder/recency reranker.
- [ ] Step 5: Apply Contextual Retrieval: prepend 50–100 token document-situating context, metadata, and extracted entities to each chunk prior to indexing.
- [ ] Step 6: Route structured analytical/aggregation queries to a Text-to-SQL + read-only execution pipeline rather than embedding raw database rows as text.

## Structural blueprint

```text
[Multi-Turn Query] --> [Query Rewriter] --> Standalone Query
                                                  |
                         +------------------------+------------------------+
                         v                        v                        v
               [Contextual BM25]       [Contextual Vector ANN]     [Tabular Text-to-SQL]
               (Exact IDs/Codes)         (HNSW / Semantic)         (Read-Only SQL Exec)
                         \                        /                        |
                          v                      v                         |
                   [Reciprocal Rank Fusion (k=60)] --> [Reranker Top-N] ---+
                                                                           v
                                                  [Grounded Generator + Faithfulness Eval]
```

## Gotchas & LLM anti-patterns

- Spending 20–50% of AI budget on vector DBs and embedding churn before benchmarking a fast BM25 baseline.
- Chunking without overlap or document context, severing pronouns and headings so chunks become unretrievable orphans.
- Using pure semantic embeddings on technical/enterprise corpora where exact SKUs or error codes (`EADDRNOTAVAIL`) disappear.
- Skipping multi-turn query rewriting so follow-up questions retrieve completely irrelevant chunks.
- Tuning the generator prompt for weeks without checking Context Recall to see if the right chunk was ever retrieved.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Component evals report Retriever Context Precision, Context Recall (or NDCG/MRR), and Generator local factual consistency (NLI/AI judge) independently across single-turn and multi-turn slices.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI agents scaffold vector-only RAG demos in minutes using fixed character splitters; always upgrade those scaffolds with hybrid BM25+RRF, contextual chunking, query rewriting, and separate retrieval metrics.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#rag-and-agents
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/ai-engineering.md
