---
name: closed-loop-parity-rewrite-factory
description: "Use when planning or running a high-stakes legacy rewrite with parallel AI coding agents. Establishes a language-agnostic Given-When-Then JSON spec contract (AST-mined from legacy tests + out-of-band production diffs filtered by legacy-pass/target-fail) with strict `known_failure` discipline, expiring Usenet path-lease coordination, two-phase lint + small-classifier PR checks, and compile-time 'pit of success' typed stages."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Making the internet faster: Shopify’s 90-day Storefront Renderer rewrite in Rust (Logan Martel · Shopify, 2026-12-08)"
  source_sections: "Sec. 1: Breaking the Split-Brain Ruby/Rust Wall and Defining Byte-Exact Parity; Sec. 2: Local-First Declarative JSON Specs, Prism AST Mining, and Strict Known Failures; Sec. 3: The Closed-Loop Agent Factory: Out-of-Band Discovery, Usenet Coordination, and Two-Phase Code Checking; Sec. 4: Pit-of-Success Architecture: SSA LiquidVM, Typed Request Stages, and Coalesced IO"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/closed-loop-parity-rewrite-factory"
  raw_url: "https://software-engineering-brain.vercel.app/skills/closed-loop-parity-rewrite-factory/SKILL.md"
---

# Closed-Loop AI Parity Rewrite Factory

> Source: **Making the internet faster: Shopify’s 90-day Storefront Renderer rewrite in Rust (Logan Martel · Shopify, 2026-12-08)** — Sec. 1: Breaking the Split-Brain Ruby/Rust Wall and Defining Byte-Exact Parity; Sec. 2: Local-First Declarative JSON Specs, Prism AST Mining, and Strict Known Failures; Sec. 3: The Closed-Loop Agent Factory: Out-of-Band Discovery, Usenet Coordination, and Two-Phase Code Checking; Sec. 4: Pit-of-Success Architecture: SSA LiquidVM, Typed Request Stages, and Coalesced IO.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Build the sub-second local parity spec contract, expiring file-path task board, and compile-time pit-of-success architecture BEFORE scaling parallel coding agents on a legacy rewrite.

## Workflow checklist

Progress:
- [ ] Step 1: Define correctness operationally as byte-for-byte + side-effect parity against the live legacy oracle (never a hand-written spec from memory) to absorb Hyrum's Law quirks automatically.
- [ ] Step 2: Create a declarative, language-agnostic Given-When-Then JSON spec format (DB delta patch over fixed baseline, HTTP steps, checks with file/line provenance, and side effects like metrics, logs, outbound calls, and IO round-trip budgets).
- [ ] Step 3: Populate the backlog from two decoupled streams: AST-mined/reduced legacy integration tests AND out-of-band production shadow diffs strictly filtered to cases passing locally in legacy and failing in the target.
- [ ] Step 4: Enforce strict `known_failure` (pytest strict xfail semantics) so passing a marked spec fails CI until the mark is removed in the implementing PR.
- [ ] Step 5: Coordinate distributed agents via a shared Usenet-style board declaring target specs and expected file paths with automatic TTL lease expiration unless heartbeats continue.
- [ ] Step 6: Gate every PR with deterministic lints (blocking patterns like sequential `.await` on independent reads) PLUS a small yes/no classifier model catching semantic issues like re-implementing shared utilities, backed by an independent agent reviewer.
- [ ] Step 7: Design compile-time 'pit of success' boundaries: unidirectional typed request stages ('parse, don't validate'), per-endpoint input structs, trait abstractions, and a single request-scoped coalescing IO client.

## Structural blueprint

```text
LEGACY ORACLE (Tests + Prod Shadow) -> Dual Spec Feeders:
  [1] AST-Mined Legacy Tests (provenance + agent reduction)
  [2] Out-of-Band Prod Diffs (filter: Legacy PASS && Target FAIL)
        |
        v
  JSON Given-When-Then Backlog (strict `known_failure`)
        |
        v
  USENET BOARD (claim specs + file paths + heartbeat TTL)
        |
        v
  AGENT WORKERS (Sub-second local DB + Target Adapter)
  Guided by Pit-of-Success Architecture:
    - Typed request stages (compile error on wrong order)
    - Per-endpoint input structs (no global request bag)
    - Single coalescing IO client + round-trip assertions
        |
        v
  MERGE QUEUE GATE:
    Deterministic Lints -> Small Yes/No Classifier -> Independent Agent Review -> Full CI
```

## Gotchas & LLM anti-patterns

- Iterating through slow deploy-and-shadow loops (>40 minutes) instead of building a sub-second local adapter destroys agent velocity and burns human debugging time on clustered HTML diffs.
- Admitting noisy production diffs into the backlog without checking 'passes locally in legacy AND fails in target' fills the queue with non-deterministic unfixable failures.
- Ignoring side effects (metrics, tracking events, log lines, cache writes, IO round trips) lets agents pass HTTP body checks while silently breaking observability or database latency.
- Skipping path-overlap leases or lease expiration causes constant merge conflicts across agents or permanently stuck tasks when a worker crashes.
- Relying only on post-hoc lints without typed request stages and per-endpoint input structs lets agents smuggle ambient header reads that corrupt edge caching.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run one migrated JSON spec against both legacy and target adapters in <1 second, confirm CI rejects a passing spec still marked `known_failure`, verify Usenet skips overlapping file paths until TTL expiry, and confirm the two-phase PR checker blocks both a sequential `.await` and a duplicated utility helper.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

At hundreds of AI-generated PRs per day, human leverage moves out of code authoring into two compounding assets: compiler-enforced 'pit of success' APIs and fast yes/no classifier rules distilled from the exact bad habits your agents repeat.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/shopify-rust-storefront-renderer#why-unified-rust-rewrite
- Interactive section: https://software-engineering-brain.vercel.app/articles/shopify-rust-storefront-renderer#local-json-spec-contract
- Interactive section: https://software-engineering-brain.vercel.app/articles/shopify-rust-storefront-renderer#closed-loop-agent-factory
- Interactive section: https://software-engineering-brain.vercel.app/articles/shopify-rust-storefront-renderer#pit-of-success-architecture
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/shopify-rust-storefront-renderer.md
- Original primary source: https://shopify.engineering/rust
