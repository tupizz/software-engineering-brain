---
name: service-kb-two-pass-build
description: "Use when building a structured knowledge base for a backend service consumed by coding agents and human engineers. Builds the KB in two passes—deterministic AST/call-graph/config extraction first, LLM synthesis plus deterministic verification second—sequenced by Grab's empirical ablation order (flow docs, impact maps, live config first; non-code decisions second) and versioned in Git with incremental MR updates."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Replaying merged changes: how we test whether a knowledge base makes coding agents better (Sayam Bohra, Haotian Mi, Victor Huang · Grab, 2026-11-23)"
  source_sections: "Sec. 1: Two-Pass Service Knowledge Base Architecture & Why Context Needs a Score; Sec. 4: Empirical Results Across 50 MRs: Context Outweighs Model Tier and Code-Derived Layers Lead"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/service-kb-two-pass-build"
  raw_url: "https://software-engineering-brain.vercel.app/skills/service-kb-two-pass-build/SKILL.md"
---

# Two-Pass Deterministic Service Knowledge Base Architecture

> Source: **Replaying merged changes: how we test whether a knowledge base makes coding agents better (Sayam Bohra, Haotian Mi, Victor Huang · Grab, 2026-11-23)** — Sec. 1: Two-Pass Service Knowledge Base Architecture & Why Context Needs a Score; Sec. 4: Empirical Results Across 50 MRs: Context Outweighs Model Tier and Code-Derived Layers Lead.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Parse syntax trees, entry points, call graphs, reverse impact maps, and live config bindings deterministically before letting LLMs write prose summaries—and ship code-derived layers before ingesting non-code docs.

## Workflow checklist

Progress:
- [ ] Step 1: Build Pass 1 with zero LLM involvement: parse the service repo at a recorded Git commit SHA into ASTs to extract entry points, imports, configuration keys, and the exact call graph.
- [ ] Step 2: Generate the highest-leverage code-derived layers first: Flow documents (call chain, external calls, config gates, error/timeout behavior per entry point), Reverse Impact maps (file/symbol -> affected flows), and Live Configuration bindings (prod/staging values attached to reader code).
- [ ] Step 3: Run Pass 2 LLM sub-agents strictly over Pass 1 structure to generate the Vocabulary map, Flow narratives, and per-file summaries/symbol index, then enforce a deterministic verifier on every batch checking file/line citations and graph edge fidelity.
- [ ] Step 4: Package KB access as an on-demand agent skill enforcing lookup discipline (Vocabulary map first, search symbol index for hits without reading whole, cite file and line for every factual claim) and allow engineers to read the exact same Git files.
- [ ] Step 5: Wire merged MRs to rebuild only touched files/flows and open owner-reviewed knowledge MRs, adding Non-code knowledge (decisions, glossary, conventions from MRs, tickets, design docs, review comments) once incremental updates flow reliably.

## Structural blueprint

```text
Service Repo @ recorded_commit
  ├─> PASS 1 (Deterministic, 0 LLM): ASTs -> Entry points, Imports, Config keys, Call graph
  ├─> PASS 2 (LLM Sub-Agents over Pass-1 graph):
  │     [Priority 1 - Code-Derived] Flow Docs | Impact Maps | Live Config | Symbol Index (search-only)
  │     [Priority 2 - Non-Code]     Vocabulary Map | Decisions, Glossary & Conventions
  ├─> VERIFIER (Deterministic batch gate): valid file:line citations + zero invented graph edges
  └─> GIT KNOWLEDGE BASE (read by agents via Skill & by engineers directly)
        └── Merged MR Hook -> Incremental rebuild of touched flows -> Knowledge MR for owners
```

## Gotchas & LLM anti-patterns

- Letting LLMs guess inter-file links or dumping docs into flat chunked similarity search, which fails on chronological ordering and current-vs.-superseded decisions.
- Building manual non-code wikis first instead of computable flow documents, impact maps, and live configuration bindings that drive most of the empirical planning lift.
- Allowing agents to read the entire symbol index file into context instead of searching it for targeted hits, blowing attention budget and increasing cost.
- Forgetting to record the exact `indexed_commit` SHA in every KB build, which makes leak-free historical replay impossible.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Verify Pass 1 produces a complete call graph and reverse impact map with zero LLM calls, verify the batch verifier blocks fabricated citations, confirm a 1-file MR triggers an incremental diff only on affected flows, and measure marginal lift of each layer on a 50-MR replay.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Because Grab's 50-MR results showed even budget-tier (7.0/8) and previous-gen models (6.8/8) with a structured KB beat an unassisted frontier model (6.4/8), benchmark cheaper models on top of your two-pass KB before assuming you need frontier pricing for every agent task.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/grab-replaying-merged-changes-kb#service-kb-two-pass-architecture
- Interactive section: https://software-engineering-brain.vercel.app/articles/grab-replaying-merged-changes-kb#empirical-findings-context-vs-models
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/grab-replaying-merged-changes-kb.md
- Original primary source: https://engineering.grab.com/replaying-merged-changes-knowledge-base-coding-agents-better
