---
name: pull-complexity-downwards
description: "Use when designing infrastructure modules, SDKs, network/storage clients, or reviewing PRs that add configuration parameters or caller workarounds. Absorbs related complexity internally through self-tuning logic and automatic defaults."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "A Philosophy of Software Design (John K. Ousterhout)"
  source_sections: "Ch. 4: Modules Should Be Deep (pp. 34–43); Ch. 6: General-Purpose Modules are Deeper (pp. 54–64); Ch. 8: Pull Complexity Downwards (pp. 75–78); Ch. 21: Decide What Matters (pp. 184–187)"
  domain: "software-design"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/pull-complexity-downwards"
  raw_url: "https://software-engineering-brain.vercel.app/skills/pull-complexity-downwards/SKILL.md"
---

# Pull Complexity Downwards & Zero-Config Defaults

> Source: **A Philosophy of Software Design (John K. Ousterhout)** — Ch. 4: Modules Should Be Deep (pp. 34–43); Ch. 6: General-Purpose Modules are Deeper (pp. 54–64); Ch. 8: Pull Complexity Downwards (pp. 75–78); Ch. 21: Decide What Matters (pp. 184–187).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Prioritize a simple module interface over a simple implementation: absorb unavoidable related complexity internally and compute operational parameters dynamically instead of exporting config knobs or punting work to callers.

## Workflow checklist

Progress:
- [ ] Step 1: Audit every new configuration parameter or constructor option: ask 'Will callers/operators genuinely determine a better value than this module can compute dynamically?'
- [ ] Step 2: Replace static tuning knobs (retry intervals, buffer sizes, pool limits) with adaptive runtime self-tuning (e.g., RTT-derived timeouts) or strong automatic defaults.
- [ ] Step 3: Check caller code for recurring transformation boilerplate (e.g., splitting/joining lines for a line-oriented store) and pull that related capability down into the module.
- [ ] Step 4: Verify all three APOSD guardrails before pulling complexity down: (a) closely related to the module's core role, (b) simplifies callers, and (c) simplifies the module's own interface.
- [ ] Step 5: Isolate any truly necessary expert override (e.g., disabling buffering, setting explicit SLA deadline) into optional secondary methods so common callers never encounter it (prevent Overexposure).

## Structural blueprint

```text
  Caller 1   Caller 2   ...   Caller N  (Simple 1-line call, 0 tuning knobs!)
      \          |              /
  =====+=========+=============+=====  <-- Simple Interface (common case = default)
  |   Module Absorbs Complexity:     |
  |   - Self-tunes retry from RTT    |  <-- 1 implementer suffers once,
  |   - Auto-buffers & splits ranges |      N callers & SREs never suffer!
  |   - Infers headers & defaults    |
  +----------------------------------+
```

## Gotchas & LLM anti-patterns

- Pulling UNRELATED application/UI policy down into general infrastructure (e.g., putting UI `backspace` into a text store), which leaks information and bloats the interface.
- Hiding genuinely business-driven external constraints (like request priority or durability SLAs) that low-level code cannot infer.
- Exporting 'flexible' YAML/options bags with 25 parameters that operators copy-paste blindly and let go stale.
- Forgetting to auto-populate obvious response metadata (like HTTP protocol version and Date header) that the module already knows.
- Turning one class into a god object by pulling unrelated application subsystems downward.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Common instantiation requires <=2 arguments with zero infrastructure tuning knobs, caller sites have zero workaround loops for internal storage representation, and the module interface stays concise.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI agents reflexively generate 'configurable' options objects and pass edge cases up to callers to avoid making opinionated policy choices—prompt agents explicitly to pull related complexity downward with smart defaults.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#modules-should-be-deep
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#general-purpose-modules
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#pull-complexity-downwards
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#decide-what-matters
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/philosophy-design.md
