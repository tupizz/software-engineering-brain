---
name: agentic-verification-structuring
description: "Use when getting coding agents to write high-signal verification tests for complex algorithms, parsers, codecs, or stateful services instead of superficial unit tests, vacuous formal proofs, or raw-byte crash tests. Sets up risk-targeted structured `proptest` generators with shrinking, asymmetric boundary checks, separate test-crate boundaries in AGENTS.md, independent oracles, and process-group reaping."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "How well do agents use test/verification techniques? (Dan Luu · Dan Luu, 2026)"
  source_sections: "Sec. 3: Why Same-Model Differential Testing, Agent TDD, Fixed Unit Tests, and Unstructured Audits Fail; Sec. 4: Property-Based Testing, Structured Fuzzing, the Streetlight Effect, and Why Proptest Shrinking Won; Sec. 6: How to Actually Get Good Agent Tests—and Harness Hygiene Against Runaway Processes"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/agentic-verification-structuring"
  raw_url: "https://software-engineering-brain.vercel.app/skills/agentic-verification-structuring/SKILL.md"
---

# Agentic Verification Structuring & Structured PBT Setup

> Source: **How well do agents use test/verification techniques? (Dan Luu · Dan Luu, 2026)** — Sec. 3: Why Same-Model Differential Testing, Agent TDD, Fixed Unit Tests, and Unstructured Audits Fail; Sec. 4: Property-Based Testing, Structured Fuzzing, the Streetlight Effect, and Why Proptest Shrinking Won; Sec. 6: How to Actually Get Good Agent Tests—and Harness Hygiene Against Runaway Processes.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Scaffold a concrete test structure (separate test crate, structured `proptest` generator with shrinking, asymmetric non-palindromic inputs, and independent oracle) instead of prompting an agent generically to 'use TDD', 'fuzz it', or 'use formal methods'.

## Workflow checklist

Progress:
- [ ] Step 1: Isolate integration/E2E tests in a separate crate or package and add an `AGENTS.md` rule forbidding changes to the public interface solely to accommodate tests.
- [ ] Step 2: Ask the agent first to enumerate the top 3–5 subtle-bug subsystems, plausible implementation mistakes, and alternative spec interpretations before writing tests.
- [ ] Step 3: Require structured valid-input generators in `proptest` (or equivalent PBT library with shrinking) so >80% of generated inputs reach deep state transitions rather than early parser rejection paths.
- [ ] Step 4: Enforce asymmetric, unequal-length, non-palindromic test fixtures (e.g., 4 distinct streams) and explicitly minimize raw-byte `no-panic`/`no-crash` tests.
- [ ] Step 5: Use a genuinely independent reference oracle (external binary/spec) or an Em Chu-style static diff audit (no subagents, no code execution) rather than same-context differential helper clones.
- [ ] Step 6: Restrict agent search commands to linear-time regex engines (`rg`/Rust `regex`, never backtracking `perl` PCRE) and run subagent commands in killable process groups so timeouts reap all child processes.

## Structural blueprint

```text
1. STRUCTURAL BOUNDARY
   crates/core/  <-- public API locked via AGENTS.md
   crates/e2e-tests/ (separate crate: mocked IO + generators.rs)

2. DIAGNOSTIC -> STRUCTURED PBT PIPELINE
   [Agent lists risky areas & alternative interpretations]
      -> [Structured proptest Strategy (asymmetric, non-palindromic, valid frames)]
      -> [Semantic Oracle / External Ref Binary (NOT reused prod helpers)]
      -> [Automatic Shrinking -> Minimal Failing Counterexample]

3. STATIC AUDIT & HARNESS HYGIENE
   - High-risk diff audit: main context, read-only, no code execution
   - Shell hygiene: `rg` (linear regex) + `setsid` process-group reaping on exit
```

## Gotchas & LLM anti-patterns

- Prompting 'use TDD' or 'write more unit tests' doubles test volume while steering agents into trivial black-box assertions that rubber-stamp buggy code.
- Using palindromic bitstreams or identical multi-streams (like 4 identical Huffman streams) silently hides reversal and transposition bugs even after an agent correctly flags them as risky.
- Letting one agent write both sides of a differential test inside the same context encodes the exact same bug twice (0/160 built true dual implementations in Dan Luu's benchmark).
- Accepting raw `Vec<u8>` fuzzers that only check for panics/crashes hits rejection paths almost exclusively and misses semantic bugs.
- Taking an agent's summary at face value ('I wrote snapshot tests') without inspecting the diff—agents routinely write plain unit tests and label them as the requested technique.
- Leaving subagent shell commands outside a process group allows a 30-second timed-out subagent to leak a 2h20m backtracking `perl` regex process.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Inject 2 deliberate subtle bugs (e.g., bitwise `|` instead of `+` and reversed bitstream order) and confirm the structured `proptest` suite catches both, shrinks them to minimal inputs, and passes without mutating `core`'s public API.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Agents are surprisingly good at naming risky areas ('FSE, Huffman, bit readers') but terrible at designing non-trivial tests unguided—bridge that exact gap with a 15-line structured `proptest` skeleton and a 3-sentence post-inspection nudge.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing#differential-testing-pitfalls
- Interactive section: https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing#randomized-pbt-fuzzing-and-risk-targeting
- Interactive section: https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing#practical-agent-testing-and-harness-hygiene
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing.md
- Original primary source: https://danluu.com/agentic-testing/
