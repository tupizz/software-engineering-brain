---
name: code-obviousness-naming-audit
description: "Use during PR reviews, refactoring, and naming audits to eliminate obscurity and unknown unknowns. Enforces precise image-creating names, three-part consistency, dedicated return structs instead of generic Pairs, structured whitespace, and reader-first clarity."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "A Philosophy of Software Design (John K. Ousterhout)"
  source_sections: "Ch. 2: The Nature of Complexity (pp. 19–26); Ch. 14: Choosing Names (pp. 136–144); Ch. 17: Consistency (pp. 156–159); Ch. 18: Code Should be Obvious (pp. 160–165)"
  domain: "software-design"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/code-obviousness-naming-audit"
  raw_url: "https://software-engineering-brain.vercel.app/skills/code-obviousness-naming-audit/SKILL.md"
---

# Code Obviousness, Naming Precision & Consistency Audit

> Source: **A Philosophy of Software Design (John K. Ousterhout)** — Ch. 2: The Nature of Complexity (pp. 19–26); Ch. 14: Choosing Names (pp. 136–144); Ch. 17: Consistency (pp. 156–159); Ch. 18: Code Should be Obvious (pp. 160–165).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Design code for ease of reading rather than ease of writing: choose precise 2–3 word names consistent across narrow concepts, follow 'When in Rome' conventions, ban generic Pair/Tuple containers, and surface non-obvious control flow or expectations explicitly.

## Workflow checklist

Progress:
- [ ] Step 1: Run the Isolation Test on every public or multi-line identifier: replace vague names (`block`, `status`, `count`, `x`, `data`) with sharp 2–3 word mental images (`fileBlock`, `diskBlock`, `cursorVisible`, `numActiveIndexlets`).
- [ ] Step 2: Name all booleans as clear predicates (`cursorVisible`, `isReady`), strip noise words (`fileObject` -> `file`, Hungarian prefixes, repeated class names), and flag 'Hard to Pick Name' as a structural design flaw.
- [ ] Step 3: Verify three-part naming consistency: always use canonical name X for narrow concept P, never reuse X for non-P, and scale name length with scope distance.
- [ ] Step 4: Replace generic containers (`Pair<A, B>`, `std::pair`, positional tuples) with dedicated named structs/records, and match private field declaration types to allocated types.
- [ ] Step 5: Improve visual scannability with blank lines before phase comments, structured parameter-doc indentation, and clean operator whitespace.
- [ ] Step 6: Document non-obvious control flow explicitly: state when/on-which-thread every event callback fires and flag expectation-violating behavior (like background threads outliving `main()`).

## Structural blueprint

```text
  Obviousness Formula (Eliminate Obscurity & Unknown Unknowns):
  1. REDUCE needed info  --> Deep abstractions + clear invariants + zero special cases
  2. REUSE reader habits --> 'When in Rome' conventions + automated CI style checkers
  3. SURFACE the rest    --> Precise 2-3 word names + named structs (no Pair!) + whitespace + docs
```

## Gotchas & LLM anti-patterns

- Reusing one generic word (`block`) for two distinct domain entities (`fileBlock` vs `diskBlock`), creating invisible 6-month corruption bugs.
- Introducing a 'slightly better' coding convention in new files without migrating 100% of existing files, fragmenting codebase consistency.
- Returning `Pair<Integer, Boolean>` or `[ok, count]` tuples to save 20 seconds while writing, forcing `.getKey()`/`.getValue()` guesswork forever.
- Over-forcing consistency by giving genuinely dissimilar concepts identical names or patterns.
- Arguing with a code reviewer who says code is non-obvious—remember obviousness is defined exclusively by readers, never authors.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Zero vague names or generic Pair/Tuple returns appear in non-trivial scopes; automated linters/formatters pass; a peer unfamiliar with the PR accurately predicts behavior on a single quick read.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

LLMs frequently emit generic variable names (`data`, `res`, `item`), ad-hoc tuples, and inconsistent local conventions when editing existing repos—running this audit forces 'When in Rome' consistency and sharp domain naming.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#nature-of-complexity
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#choosing-names
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#consistency
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#code-should-be-obvious
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/philosophy-design.md
