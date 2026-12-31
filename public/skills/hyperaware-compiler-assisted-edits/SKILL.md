---
name: hyperaware-compiler-assisted-edits
description: "Use whenever performing conservative dependency-breaking refactorings on code that does NOT yet have unit-test coverage. Enforces Hyperaware Editing, Single-Goal Editing, Preserve Signatures, Lean on the Compiler (with inheritance checks), IDE tool sanity checks, and pair review."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Working Effectively with Legacy Code (Michael C. Feathers)"
  source_sections: "Ch. 5: Tools (pp. 45–54); Ch. 23: How Do I Know That I'm Not Breaking Anything? (pp. 309–318); Ch. 25: Dependency-Breaking Techniques (All 24 Techniques) (pp. 325–414)"
  domain: "legacy-evolution"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/hyperaware-compiler-assisted-edits"
  raw_url: "https://software-engineering-brain.vercel.app/skills/hyperaware-compiler-assisted-edits/SKILL.md"
---

# Hyperaware, Single-Goal & Compiler-Assisted Pre-Test Editing

> Source: **Working Effectively with Legacy Code (Michael C. Feathers)** — Ch. 5: Tools (pp. 45–54); Ch. 23: How Do I Know That I'm Not Breaking Anything? (pp. 309–318); Ch. 25: Dependency-Breaking Techniques (All 24 Techniques) (pp. 325–414).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Before tests exist, edit strictly one mechanical goal at a time, preserve exact signatures verbatim, lean on compiler errors (auditing inheritance blind spots manually), and never combine behavioral changes with dependency-breaking incisions.

## Workflow checklist

Progress:
- [ ] Step 1: Sanity-check automated IDE refactorings on edge cases (superclass name collisions, side-effect ordering) before trusting them on uncovered code.
- [ ] Step 2: Enforce Single-Goal Editing: park every discovered side cleanup onto a scratchpad until the current mechanical edit compiles cleanly.
- [ ] Step 3: Classify every keystroke (Hyperaware Editing): zero functional/literal/control-flow changes allowed during pre-test incisions.
- [ ] Step 4: Use Preserve Signatures: copy/paste parameter types, order, and names verbatim when extracting or delegating.
- [ ] Step 5: Use Lean on the Compiler to locate every call site—explicitly checking superclasses/subclasses for silent overriding or field shadowing—and review the diff with a pair partner.

## Structural blueprint

```text
  [Single Mechanical Goal] --> [Preserve Signatures Verbatim]
            │                             │
            v                             v
  [Park Side Ideas on Pad]     [Lean on Compiler + Audit Inheritance Hierarchy]
                                          │
                                          v
                               [Pair / Diff Review -> Clean Compile -> Write Tests!]
```

## Gotchas & LLM anti-patterns

- Trusting zero compiler errors after commenting out a method/field when a superclass silently defines the exact same name.
- Drifting into a second or third cleanup goal mid-edit and losing track of what broke compilation.
- Tweaking parameter types or defaults 'while I'm here' during Preserve Signatures, causing silent coercion bugs.
- Relying on Lean on the Compiler in untyped dynamic languages without strict static typechecking.
- Operating solo on high-risk uncovered dependency breaks instead of getting a second pair of eyes.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every line in `git diff` maps to exactly one behavior-preserving mechanical goal, all copied signatures match verbatim, inheritance hierarchy was audited, and build succeeds with zero new warnings.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI agents are NOT deterministic AST refactoring engines; they routinely drift across goals and subtly alter signatures or null checks. Constrain pre-test agent prompts to single-goal mechanical diffs and verify every line manually plus via strict compiler/typecheck runs.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#tools
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#safe-editing-without-tests
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#dependency-breaking-techniques
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/legacy-code.md
