---
name: comments-first-design-review
description: "Use when authoring new modules, reviewing docstrings, or maintaining existing code. Enforces writing interface and field comments before implementation bodies to detect 'Hard to Describe' abstractions early and keep living documentation crisp and non-repetitive."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "A Philosophy of Software Design (John K. Ousterhout)"
  source_sections: "Ch. 12: Why Write Comments? The Four Excuses (pp. 109–115); Ch. 13: Comments Should Describe Things that Aren't Obvious from the Code (pp. 116–135); Ch. 15: Write The Comments First (Use Comments As Part Of The Design Process) (pp. 145–149); Ch. 16: Modifying Existing Code (pp. 150–155)"
  domain: "software-design"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/comments-first-design-review"
  raw_url: "https://software-engineering-brain.vercel.app/skills/comments-first-design-review/SKILL.md"
---

# Comments-First Design & Non-Obvious Documentation

> Source: **A Philosophy of Software Design (John K. Ousterhout)** — Ch. 12: Why Write Comments? The Four Excuses (pp. 109–115); Ch. 13: Comments Should Describe Things that Aren't Obvious from the Code (pp. 116–135); Ch. 15: Write The Comments First (Use Comments As Part Of The Design Process) (pp. 145–149); Ch. 16: Modifying Existing Code (pp. 150–155).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Write class, method interface, and instance-variable comments BEFORE implementing method bodies; describe only what is not obvious from code at a different level of detail (precision or intuition), keep internals out of interface docs, and put durable rationale in source code rather than commit logs.

## Workflow checklist

Progress:
- [ ] Step 1: Write the class interface comment and key public method comments + empty signatures FIRST; iterate until every comment is both complete and concise.
- [ ] Step 2: Fire the 'Hard to Describe' alarm immediately if a method or variable needs a long, convoluted comment—simplify the design before writing code.
- [ ] Step 3: Audit every comment against 'Comment Repeats Code': use DIFFERENT words from identifier names and add lower-level precision (units, inclusive/exclusive bounds, null meaning, ownership, invariants using nouns) or higher-level intuition (block intent & 'why').
- [ ] Step 4: Enforce the interface/implementation wall: strip internal RPCs, algorithms, and private constants from public docstrings ('Implementation Documentation Contaminates Interface').
- [ ] Step 5: Keep comments adjacent to the code they describe, document cross-module decisions once (central enum checklist or `designNotes` with short pointers), and copy durable bug-fix 'why' from commit messages into source comments.
- [ ] Step 6: Scan the full `git diff` before committing to ensure every code edit updated adjacent comments.

## Structural blueprint

```text
  1. Class Interface Doc (Abstraction + Limits)  \
  2. Public Method Docs + Empty Signatures       |-- Design Gate: Hard to Describe? REDESIGN!
  3. Instance Field Docs (Precision: Nouns!)     /
  4. Implement Bodies + High-Level Phase 'What/Why' Comments
  5. Pre-Commit Diff Scan --> Zero Stale / Zero Duplicate / Rationale In Code
```

## Gotchas & LLM anti-patterns

- Delaying comments until 'code stabilizes'—almost always results in skipped docs or low-value code-repeating prose.
- Writing JSDoc/Javadoc that merely echoes parameter names (`@param offset The offset`) while omitting units, 0-based bounds, or null semantics.
- Leaking internal implementation choices (e.g., private cache keys or internal RPC names) into public API docstrings.
- Burying critical race-condition or bug-fix explanations solely in git commit messages or PR threads where future maintainers never look.
- Accepting 'good code is self-documenting' and forcing callers to read method bodies to learn preconditions and edge cases.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every public interface can be called accurately without reading implementation bodies; zero comments repeat adjacent code; zero public docstrings leak internal mechanics; git diff updates comments alongside code.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Asking an AI coding agent to output the Comments-First interface skeleton BEFORE generating implementation bodies gives humans a fast, high-leverage design review gate—and clean interface docs shrink the context tokens future AI agents need to use the module.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#why-write-comments
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#comments-describe-non-obvious
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#write-comments-first
- Interactive chapter: https://software-engineering-brain.vercel.app/books/philosophy-design#modifying-existing-code
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/philosophy-design.md
