---
name: legacy-oracle-porting-protocol
description: "Use when porting undocumented legacy software, engines, or proprietary binary formats into a modern stack with coding agents. Builds a byte-identical legacy build oracle and zero-diff output verification before translating, instruments the target app with deterministic headless CLI flags, preserves original clocks and fudge constants verbatim, and audits six silent semantic porting hazards."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Porting my 1993 Amiga game to Godot, with an LLM reading the 68000 assembly (Rabah Shihab · Rabah Shihab, 2026-09-01)"
  source_sections: "Sec. 1: Headless Agent Instrumentation and Fidelity-First C++ Porting; Sec. 2: Reconstructing a Byte-Identical Legacy Build Oracle Before Translating; Sec. 3: Code-First Binary Archaeology, Pixel-Diff Oracles, and Dual-Engine Embedding; Sec. 4: Silent Semantic Porting Bugs, Hidden Invariants, and Tacit Hardware History"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/legacy-oracle-porting-protocol"
  raw_url: "https://software-engineering-brain.vercel.app/skills/legacy-oracle-porting-protocol/SKILL.md"
---

# Legacy Oracle & Headless Instrumentation Porting Protocol

> Source: **Porting my 1993 Amiga game to Godot, with an LLM reading the 68000 assembly (Rabah Shihab · Rabah Shihab, 2026-09-01)** — Sec. 1: Headless Agent Instrumentation and Fidelity-First C++ Porting; Sec. 2: Reconstructing a Byte-Identical Legacy Build Oracle Before Translating; Sec. 3: Code-First Binary Archaeology, Pixel-Diff Oracles, and Dual-Engine Embedding; Sec. 4: Silent Semantic Porting Bugs, Hidden Invariants, and Tacit Hardware History.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Rebuild the legacy artifact byte-for-byte and wire deterministic headless telemetry before translating logic; preserve original clocks, units, and fudge constants verbatim until parity is proven.

## Workflow checklist

Progress:
- [ ] Step 1: Freeze original archival sources as read-only and write a non-destructive compatibility preprocessor until a modern toolchain reproduces shipped binaries byte-for-byte (auditing any residual diff bytes via symbol/write-before-read checks).
- [ ] Step 2: Decode undocumented binary formats backwards from every code path that reads them (both render/output and physics/business logic) into portable offline assets (PNG/WAV/JSON), requiring zero differing pixels/records against historical captures.
- [ ] Step 3: Instrument the target application early with deterministic headless CLI flags (`--level`, `--pose`, `--drive`, `--probe`, `--screenshot`) plus headless script-compile and content-build pre-checks.
- [ ] Step 4: Preserve original fixed tick rates (e.g., 50 Hz vs. 60 Hz), unit systems, multiplicative per-tick constants, and legacy fudge numbers verbatim—do not 'clean up' onto idiomatic framework physics before parity.
- [ ] Step 5: Escalate every byte-equivalent structural ambiguity (e.g., double-width frames vs. stacked directional rows) directly to a human domain owner instead of guessing.
- [ ] Step 6: Run a 6-axis semantic port audit checking dual-sided range bounds, conditional/hidden layers, tick update order, composite delimiter parsing, media channel math, Chesterton's Fence invariants before deleting any legacy guard, and event-vs-poll input semantics.

## Structural blueprint

```text
Read-Only Legacy Sources + Shipped Binaries
  ├── [1] Dialect Preprocessor -> Modern Build == Shipped Bytes (0 unverified diffs)
  ├── [2] Reader-Code Archaeology -> Offline Decoders (PNG/WAV/JSON)
  │         └── Pixel/Output Diff vs. Historical Captures (must hit 0 diffs; escalate byte ties)
  ├── [3] Target App Port (Exact Tick Rate + Verbatim Fudge Constants)
  │         └── Headless CLI Harness: --level --pose --drive --probe --screenshot
  └── [4] 6-Axis Semantic Audit + Human Feel/Playtest Sign-Off
            (Bounds | Order | Hidden Layers | Parsers | Invariants | Event-vs-Poll Input)
```

## Gotchas & LLM anti-patterns

- Equating 'assembles and boots in emulator' with layout correctness (a rewound `org` + `ds.b` bug shifted data by 944 bytes while still booting).
- Unifying two legacy clocks (50 Hz and 60 Hz) into one tick rate, silently corrupting every multiplicative per-tick drag/acceleration curve.
- Trusting the original author's memory over contradicting runtime code (e.g., assuming doors live in tile maps when runtime objects stamp them).
- Accepting a persuasive LLM explanation for residual byte diffs (like 108 dirty-RAM bytes) without independently verifying write-before-read safety.
- Removing a 'pointless' legacy guard (like swap proximity) without checking whether shared memory/tile storage relies on it to prevent corruption.
- Dismissing human 'feels wrong' feedback when physics equations match—tacit platform input quirks (event-driven vs. polled holds) do not appear in source code.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Confirm bit-exact (or symbol-audited) legacy build parity, zero differing pixels/records on all extracted assets, deterministic CLI telemetry parity at original tick rates, and completed 6-axis semantic + human playtest sign-off.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Frontier coding agents can port 34k lines in an evening—far faster than humans can code-review. Shift your human time budget from line-by-line transcription to oracle construction, ambiguity resolution, invariant checks, and hands-on playtesting.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/amiga-68000-assembly-to-godot#headless-harness-and-fast-porting
- Interactive section: https://software-engineering-brain.vercel.app/articles/amiga-68000-assembly-to-godot#byte-identical-oracle-reconstruction
- Interactive section: https://software-engineering-brain.vercel.app/articles/amiga-68000-assembly-to-godot#code-first-binary-archaeology-and-pixel-verification
- Interactive section: https://software-engineering-brain.vercel.app/articles/amiga-68000-assembly-to-godot#semantic-bugs-hidden-invariants-and-tacit-physics
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/amiga-68000-assembly-to-godot.md
- Original primary source: https://www.babyloniantwins.com/blog/porting-a-1993-amiga-game-to-godot/
