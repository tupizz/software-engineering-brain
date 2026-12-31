---
name: tracer-bullets-vs-prototypes
description: "Use when starting a greenfield system, kicking off a high-uncertainty feature, deciding between a disposable spike and a permanent vertical slice, or producing realistic schedule/capacity estimates without fortune-telling. Produces a clear reconnaissance vs. tracer-slice plan and calibrated parameter-based estimates."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "The Pragmatic Programmer (David Thomas, Andrew Hunt)"
  source_sections: "Ch. 2: A Pragmatic Approach (pp. 73–142); Ch. 4: Pragmatic Paranoia (pp. 188–225)"
  domain: "pragmatic-craft"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/tracer-bullets-vs-prototypes"
  raw_url: "https://software-engineering-brain.vercel.app/skills/tracer-bullets-vs-prototypes/SKILL.md"
---

# Tracer Bullets, Throwaway Prototypes & Model-Based Estimation

> Source: **The Pragmatic Programmer (David Thomas, Andrew Hunt)** — Ch. 2: A Pragmatic Approach (pp. 73–142); Ch. 4: Pragmatic Paranoia (pp. 188–225).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Use disposable prototypes solely to answer specific high-risk unknowns (then delete them), build production-quality end-to-end Tracer Bullets early across every layer, and iterate model-based estimates with accuracy-matched units after each vertical slice.

## Workflow checklist

Progress:
- [ ] Step 1: List the top technical, UX, and data-access unknowns—run cheap disposable prototypes (Post-it notes, whiteboards, Python scripts) ONLY for questions where dropping correctness/robustness speeds learning.
- [ ] Step 2: Before coding a prototype, get explicit stakeholder agreement that the code is throwaway; if management might ship it anyway, skip prototyping and fire a Tracer Bullet instead.
- [ ] Step 3: Build the very first Tracer Bullet immediately: a compiling, tested, deployed end-to-end skeleton piercing every architectural layer (UI -> API -> Domain -> DB) on one thin high-risk path.
- [ ] Step 4: Keep every step within your feedback headlights (REPL, automated tests, user demo)—avoid designing speculative abstractions for imagined needs months out.
- [ ] Step 5: When asked for an estimate, say 'I'll get back to you', build a rough model highlighting multiplying parameters, quote ranges in precision-matched units (days/weeks/months), and update the schedule after each slice.

## Structural blueprint

```text
  [High Uncertainty?] --yes--> [Disposable Prototype] -> Learn -> DELETE!
         |
         v (Recon complete)
  [Tracer Bullet #1]:  UI ===> API ===> Domain ===> DB  (Production quality!)
         |
         v (User & CI Feedback -> Adjust Aim + Re-estimate Schedule)
  [Tracer Slice #2..N]: Fleshing out layers incrementally on live skeleton
```

## Gotchas & LLM anti-patterns

- Letting a 'balsa wood and duct tape' prototype graduate into production because the UI demo looked polished.
- Building horizontal layers in isolation (all DB tables, then all APIs, then UI), delaying integration surprises until month three.
- Giving off-the-cuff single-number estimates ('130 days') at the coffee machine, implying false precision and inviting schedule blowups.
- Skipping the architectural prototype check: 'Does every module actually have access to the data it needs at the moment it needs it?'
- Outrunning headlights by spending weeks architecting for hypothetical future scale before validating the first real user workflow.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Within the first sprint/week, a thin production-grade vertical slice runs end-to-end in CI/staging, any prototype branches are explicitly archived/deleted, and schedule estimates document assumptions, units, and post-iteration actuals.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI coding tools can generate deceptive prototype UIs in minutes, amplifying the danger of shipping unmaintainable prototype code. Pair AI-assisted disposable prototypes with strict 'delete and rebuild on the Tracer Bullet skeleton' discipline.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/pragmatic-programmer#a-pragmatic-approach
- Interactive chapter: https://software-engineering-brain.vercel.app/books/pragmatic-programmer#pragmatic-paranoia
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/pragmatic-programmer.md
