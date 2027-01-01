---
name: welc-procedural-and-duplication-removal
description: "Safely test and evolve procedural C/legacy systems and eliminate cross-class code duplication under tests. Chooses cleanly among Link Seams, Preprocessing Seams (`#ifdef TESTING`), pure computational extraction (`form_command`), function-pointer structs (`struct database`), and C -> C++ Object-Seam migration (`Encapsulate Global References`), plus small-step duplication removal (`Command` hierarchy) yielding orthogonal 'single-knob' Open/Closed designs."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Working Effectively with Legacy Code (Michael C. Feathers)"
  source_sections: "Ch. 15: My Application Is All API Calls (pp. 199–208); Ch. 19: My Project Is Not Object Oriented. How Do I Make Safe Changes? (pp. 231–244); Ch. 21: I'm Changing the Same Code All Over the Place (pp. 269–288); Ch. 23: How Do I Know That I'm Not Breaking Anything? (pp. 309–318)"
  domain: "legacy-evolution"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/welc-procedural-and-duplication-removal"
  raw_url: "https://software-engineering-brain.vercel.app/skills/welc-procedural-and-duplication-removal/SKILL.md"
---

# WELC Procedural/C Seams, API Extraction & Emergent Orthogonal Design

> Source: **Working Effectively with Legacy Code (Michael C. Feathers)** — Ch. 15: My Application Is All API Calls (pp. 199–208); Ch. 19: My Project Is Not Object Oriented. How Do I Make Safe Changes? (pp. 231–244); Ch. 21: I'm Changing the Same Code All Over the Place (pp. 269–288); Ch. 23: How Do I Know That I'm Not Breaking Anything? (pp. 309–318).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

In procedural C, get under test via Link/Preprocessing seams or function-pointer structs and migrate toward Object Seams whenever an OO path exists; under tests, remove tiny duplications first and extract differences until orthogonal single-knob designs emerge without inconsistent abbreviations.

## Workflow checklist

Progress:
- [ ] Step 1: In procedural C, isolate pure logic into new functions (`form_command`), use Link Substitution for external data sinks, Preprocessing Seams (`#ifdef TESTING`) when link separation fails, or function-pointer structs (`struct database`) for call-sequencing seams.
- [ ] Step 2: If an OO successor exists (C -> C++), use `Encapsulate Global References` + `Parameterize Constructor` (`ResultNotifier` / `Scanner`) because Link and Preprocessing seams enable testing but do NOT improve design beyond that.
- [ ] Step 3: For API-heavy monoliths (`MailingListServer`), pick `Skin and Wrap the API` (small API / full vendor decoupling / no refactoring tool) vs. `Responsibility-Based Extraction` (complex API like JavaMail's `final Session` with safe extraction) or layer both.
- [ ] Step 4: Remove duplication bottom-up under tests: eliminate tiny repeated pairs first (`writeField`), extract differences (`writeBody`, `getBodySize`, `getCommandChar`) so identical templates collapse into `Command`, keep thin subclasses rather than breaking clients with static factories, and eliminate inconsistent abbreviations (`Mgr`/`Mngr`).

## Structural blueprint

```text
[Procedural C] -> Pure Core (form_command) | Link/Macro Seam | Func-Ptr Struct -> C++ Object Seam Wedge
[Duplication Under Tests] -> Tiny Extract (writeField) -> Extract Differences (writeBody/getBodySize)
                          -> Pull Up Template (Command) -> Orthogonal 'One Knob Per Behavior' (OCP)
```

## Gotchas & LLM anti-patterns

- Assuming Link Seams or `#ifdef TESTING` macros will improve procedural architecture over time (they only unlock testing!).
- Replacing thin polymorphic subclasses (`LoginCommand`, `AddEmployeeCommand`) with static `Command.send(stream, 0x01, args)` methods that leak magic codes and break every caller.
- Mixing inconsistent abbreviations (`XXXXMgr` vs. `XXXXMngr`, `Cmd` vs. `Command`) so teammates guess wrong >50% of the time.
- Attempting to Skin-and-Wrap a massive `final`-heavy SDK like JavaMail when a 1-method `MailService` responsibility interface solves it cleanly.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Procedural modules execute under automated unit tests cleanly, duplicated protocol/domain behavior sits behind a single orthogonal knob (1 edit site per rule), and naming uses zero inconsistent abbreviations.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** Choosing Responsibility-Based Extraction over Skin & Wrap for complex `final`-heavy JavaMail API, C -> C++ Object Seam wedge over permanent `#ifdef` macros, keeping thin subclasses vs. client-breaking static `Command.send`, and 1-knob Orthogonality + consistent naming
- **Without skill:** Tried skinning `final`-heavy JavaMail, stayed on permanent `#ifdef` macros, broke callers with static `Command.send`, left 7 terminator knobs + inconsistent `Cmd`/`Command` -> 0/4 checks passed
- **With skill:** Picked Responsibility-Based Extraction, planned C -> C++ Object Seam wedge, kept thin subclasses + `AddEmployeeCommand`, achieved 1 orthogonal `writeField` knob -> 4/4 checks passed (100%)
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-welc.mjs`

## Why this matters in the AI coding era

When asking an AI to remove duplication, explicitly ban breaking public caller signatures with raw-arg static factories and require verifying orthogonality via one concrete extension scenario (like `AggregateCommand`).

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#application-all-api-calls
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#non-oo-legacy-code
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#removing-code-duplication
- Interactive chapter: https://software-engineering-brain.vercel.app/books/legacy-code#safe-editing-without-tests
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/legacy-code.md
