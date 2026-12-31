---
name: taming-god-classes-monster-methods
description: "Use when facing 500–5,000 line god classes, deeply nested monster methods, or copy-pasted logic scattered across classes. Combines disposable Scratch Refactoring, Feature Sketches, ISP, low-coupling micro-extractions, Sensing Variables, Break Out Method Object, and mechanical DRY extraction."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Working Effectively with Legacy Code (Michael C. Feathers)"
  source_sections: "Ch. 16: I Don't Understand the Code Well Enough to Change It (pp. 209–214); Ch. 17: My Application Has No Structure (pp. 215–226); Ch. 20: This Class Is Too Big and I Don't Want It to Get Any Bigger (pp. 245–268); Ch. 21: I'm Changing the Same Code All Over the Place (pp. 269–288); Ch. 22: I Need to Change a Monster Method and I Can't Write Tests for It (pp. 289–308)"
  domain: "legacy-evolution"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/taming-god-classes-monster-methods"
  raw_url: "https://software-engineering-brain.vercel.app/skills/taming-god-classes-monster-methods/SKILL.md"
---

# Taming God Classes, Monster Methods & Code Duplication

> Source: **Working Effectively with Legacy Code (Michael C. Feathers)** — Ch. 16: I Don't Understand the Code Well Enough to Change It (pp. 209–214); Ch. 17: My Application Has No Structure (pp. 215–226); Ch. 20: This Class Is Too Big and I Don't Want It to Get Any Bigger (pp. 245–268); Ch. 21: I'm Changing the Same Code All Over the Place (pp. 269–288); Ch. 22: I Need to Change a Monster Method and I Can't Write Tests for It (pp. 289–308).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Understand first via disposable Scratch Refactoring (always reverted!), carve monster methods from lowest-coupling inner blocks into the current class first, and decompose god classes via Feature Sketches into internal delegation before segregating ISP interfaces.

## Workflow checklist

Progress:
- [ ] Step 1: If code is opaque, run a 20-minute Scratch Refactoring on a throwaway git branch to map structure, capture notes, and DELETE the branch.
- [ ] Step 2: For monster methods: classify Bulleted (Find Sequences) vs. Snarled (Skeletonize); extract tiny Coupling-Count 0–1 pockets into the current class first (or Break Out Method Object if 15+ locals span blocks).
- [ ] Step 3: If extracting manually without automated tools, use temporary Sensing Variables and delete them once extracted methods are covered directly.
- [ ] Step 4: For god classes: draw a Feature Sketch (arrows = uses), circle the tightest cluster with minimal crossing lines, check superclass shadowing/overrides, and extract behind internal delegation first, then ISP interfaces.
- [ ] Step 5: For scattered duplication: unify minor structural differences first, then pull up shared protocol steps into orthogonal single-knob methods.

## Structural blueprint

```text
  Opaque God Class / Monster Method
       │
       ├── [1. Throwaway Scratch Refactor] ──> revert & delete branch!
       ├── [2. Feature Sketch / Coupling Count 0-1] ──> find clean seams
       ├── [3. Micro-extract to Current Class / Method Object] ──> cover with unit tests
       └── [4. Internal Delegation (SRP) -> Client Interfaces (ISP) -> Pull Up DRY]
```

## Gotchas & LLM anti-patterns

- Committing a Scratch Refactoring branch directly to production without tests.
- Moving a shadowed instance variable or overriding method during Extract Class—causing silent superclass fallback with zero compiler errors.
- Attempting to slice a 1,000-line monster into 5 large final methods in one leap instead of tiny reversible pieces.
- Leaving temporary Sensing Variables behind in production code.
- Merging accidentally similar domain logic into a single over-flagged helper instead of pulling up genuinely shared mechanics.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Zero temporary sensing variables remain, max indentation depth and class method count drop measurably, every extracted unit has isolated fast tests, and no superclass shadowing regressions exist.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI agents excel at generating Feature Sketches (field-to-method dependency matrices) and computing per-block Coupling Counts on monster methods—use them as analytical scanners first, then execute micro-extractions one verified step at a time.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#understanding-unfamiliar-code
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#no-structure-system-story
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#big-class-responsibilities
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#removing-code-duplication
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#monster-methods
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/legacy-code.md
