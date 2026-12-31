---
name: seam-model-dependency-injection
description: "Use when isolating hard-coded collaborators, third-party SDKs, hardware drivers, or API-heavy glue code for unit testing. Identifies Sensing vs. Separation goals, locates Seams and Enabling Points (Object, Link, Preprocessing), and builds clean two-sided Fakes or thin wrappers."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Working Effectively with Legacy Code (Michael C. Feathers)"
  source_sections: "Ch. 3: Sensing and Separation (pp. 21–28); Ch. 4: The Seam Model (pp. 29–44); Ch. 14: Dependencies on Libraries Are Killing Me (pp. 197–198); Ch. 15: My Application Is All API Calls (pp. 199–208)"
  domain: "legacy-evolution"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/seam-model-dependency-injection"
  raw_url: "https://software-engineering-brain.vercel.app/skills/seam-model-dependency-injection/SKILL.md"
---

# Seam Model & Sensing/Separation Decoupling

> Source: **Working Effectively with Legacy Code (Michael C. Feathers)** — Ch. 3: Sensing and Separation (pp. 21–28); Ch. 4: The Seam Model (pp. 29–44); Ch. 14: Dependencies on Libraries Are Killing Me (pp. 197–198); Ch. 15: My Application Is All API Calls (pp. 199–208).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Prefer explicit Object Seams (injected narrow interfaces + two-sided Fake objects) over hidden Link or Preprocessing Seams, and always verify an Enabling Point actually exists before assuming a call site is a seam.

## Workflow checklist

Progress:
- [ ] Step 1: Diagnose explicitly whether each dependency blocks Separation (cannot run alone), Sensing (cannot observe outputs), or both.
- [ ] Step 2: Inspect the target call site and verify whether an Enabling Point exists (inline `new Concrete()` kills the enabling point!).
- [ ] Step 3: Select the cleanest seam type: Object Seam first, Link Seam or Preprocessing Seam only for pervasive/non-OO/uneditable boundaries.
- [ ] Step 4: Build a slim two-sided Fake (production interface side for SUT; concrete sensing getters held by the test) rather than reimplementing prod logic.
- [ ] Step 5: For third-party SDKs or API-heavy code, choose Skin and Wrap (small API / full vendor decoupling) or Responsibility-Based Extraction (complex API).

## Structural blueprint

```text
  [Test Code] --- holds concrete FakeDisplay ---> [FakeDisplay] <--- implements --- <<interface>> Display
  (Enabling Point:                                | - lastLine (Sensing side)              ^
   injects Fake)                                  | + showLine() (Separation side)         |
                                                  +-------------------------------> [SUT: Sale]
                                                                                     (Seam: display.showLine())
```

## Gotchas & LLM anti-patterns

- Mistaking a polymorphic method call for a seam when `new ConcreteClass()` is hard-coded right above it (no enabling point).
- Typing the test variable as the interface (`Display d = new FakeDisplay()`) and losing access to sensing methods (`getLastLine()`).
- Over-mocking every internal helper instead of placing fakes at genuine architectural/IO seams.
- Wrapping pure standard-library types (`String`, `List`) while leaving sealed vendor HTTP/DB SDKs scattered across domain classes.
- Using hidden Link/Classpath seams without making test-vs-production build differences unmistakably clear.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: You can name both the exact Seam line and its Enabling Point, domain classes contain zero direct imports of sealed external I/O SDKs, and tests fail when collaborator arguments are perturbed.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI agents reflexively reach for global module monkey-patching (`jest.mock`, `unittest.mock.patch`) because it requires zero design thought. Prompting for explicit Object Seams and two-sided Fakes produces lasting architectural decoupling instead of brittle test hacks.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#sensing-and-separation
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#the-seam-model
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#library-dependencies
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#application-all-api-calls
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/legacy-code.md
