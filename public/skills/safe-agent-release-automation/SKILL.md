---
name: safe-agent-release-automation
description: "Use when automating multi-platform store releases (screenshots, localized metadata, icons, form-filling) and historical user-review defect discovery with coding agents. Enforces real-engine deterministic screenshot rendering with font glyph checks, API-first with draft-only browser fallback, strict human gates on login/pricing/publish, and full-history review mining."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Porting my 1993 Amiga game to Godot, with an LLM reading the 68000 assembly (Rabah Shihab · Rabah Shihab, 2026-09-01)"
  source_sections: "Sec. 5: Deterministic Release Automation, Review Mining, and Irreversible Human Gates"
  domain: "ai-native-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/safe-agent-release-automation"
  raw_url: "https://software-engineering-brain.vercel.app/skills/safe-agent-release-automation/SKILL.md"
---

# Deterministic Multi-Store Release Automation & Historical Review Triage

> Source: **Porting my 1993 Amiga game to Godot, with an LLM reading the 68000 assembly (Rabah Shihab · Rabah Shihab, 2026-09-01)** — Sec. 5: Deterministic Release Automation, Review Mining, and Irreversible Human Gates.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Render localized release visuals deterministically from the real app with verified font glyphs, automate draft prep via APIs or browser, and reserve every login, pricing, submission, and publish action strictly for humans.

## Workflow checklist

Progress:
- [ ] Step 1: Generate store screenshots deterministically by launching the real app at each target resolution/locale via CLI flags and compositing captions with real app fonts and real translated strings (never let generative AI render store text).
- [ ] Step 2: Run an automated font glyph-coverage check across every locale script (e.g., Latin, Cyrillic, Korean, CJK) AND perform a human visual check on the output folder before upload.
- [ ] Step 3: Prefer official store APIs (App Store Connect, Google Play) for metadata/asset uploads; where dashboards lack APIs (e.g., Steamworks), restrict browser automation to draft form-filling only.
- [ ] Step 4: Enforce a hard human boundary: the human always executes authentication (login) and manually clicks Submit, Publish, Set Price, or Release.
- [ ] Step 5: Mine historical customer reviews beyond short official API windows (e.g., 7-day caps), use an LLM to filter noisy/misspelled low-star reviews into literal bug candidates, and require human approval before scheduling fixes.

## Structural blueprint

```text
i18n Strings + Real App Fonts
  ├── [1] Glyph Coverage Gate (block missing Cyrillic/CJK/Korean glyphs)
  ├── [2] Real App CLI Capture (5 sizes x N locales) + Real Font Caption Band
  ├── [3] Human Visual Spot-Check on Staging Output Folder
  ├── [4] Draft Upload (Store APIs where available; Browser form-fill on Steamworks)
  ├── [5] HARD HUMAN GATE: Login + Review + Pricing + Submit/Publish Clicks
  └── [6] Post-Ship Loop: Full-History Review Scraper -> LLM Literal Defect Triage -> Human Approval
```

## Gotchas & LLM anti-patterns

- Letting an image model generate localized screenshot text, causing subtle typos, garbled non-Latin scripts, or off-brand typography.
- Skipping glyph-coverage checks or staging folder inspection, shipping Russian or Korean screenshots with empty tofu boxes.
- Handing store login credentials or live Publish/Pricing authority to a browser-driving agent.
- Relying only on a 7-day official review API window and ignoring misspelled 1-star reviews that literally describe chronic conversion-killing UX bugs.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Verify 100% glyph coverage across all target locales, confirm visual sign-off on rendered screenshot outputs, audit that agent workflows contain zero credentials or submit/publish calls, and confirm every mined review defect has explicit human approval.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Misspelled 1-star reviews are goldmines for LLM triage: models do not get defensive or skim past bad grammar, surfacing literal onboarding bugs that human teams missed for over a decade.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/amiga-68000-assembly-to-godot#release-automation-review-mining-and-human-gates
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/amiga-68000-assembly-to-godot.md
- Original primary source: https://www.babyloniantwins.com/blog/porting-a-1993-amiga-game-to-godot/
