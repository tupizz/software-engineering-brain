---
name: ui-icon-usability-audit
description: "Use when designing, reviewing, or auditing iconography in desktop/web menus, toolbars, dropdowns, and design systems. Enforces visual sparsity budgets, 1-to-1 cross-surface semantic registries, blind label-removal metaphor testing, action symmetry, physical-mm/pixel-grid legibility below 380 DPI, and unbroken left-edge text scanlines."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "It’s hard to justify Tahoe icons (Nikita Prokopov · Nikita Prokopov, 2026-01-05)"
  source_sections: "Sec. 1: Icons Should Differentiate: Why Ubiquitous Monochrome Icons Destroy Visual Salience; Sec. 2: Consistency Across Apps, Within Apps, and the Cardinal Sin of Icon Reuse; Sec. 3: Micro-Nuance Overload, 2.4 mm Physical Legibility, and the Vector Pixel-Grid Trap; Sec. 4: Metaphor Failure Modes, the Label-Removal Test, and Action Symmetry; Sec. 5: Text-in-Icons, OS Meta-Signifiers, and How Mixed Icons Break Vertical Menu Scanning"
  domain: "engineering-practice"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/ui-icon-usability-audit"
  raw_url: "https://software-engineering-brain.vercel.app/skills/ui-icon-usability-audit/SKILL.md"
---

# UI Menu & Design-System Icon Usability Audit

> Source: **It’s hard to justify Tahoe icons (Nikita Prokopov · Nikita Prokopov, 2026-01-05)** — Sec. 1: Icons Should Differentiate: Why Ubiquitous Monochrome Icons Destroy Visual Salience; Sec. 2: Consistency Across Apps, Within Apps, and the Cardinal Sin of Icon Reuse; Sec. 3: Micro-Nuance Overload, 2.4 mm Physical Legibility, and the Vector Pixel-Grid Trap; Sec. 4: Metaphor Failure Modes, the Label-Removal Test, and Action Symmetry; Sec. 5: Text-in-Icons, OS Meta-Signifiers, and How Mixed Icons Break Vertical Menu Scanning.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Default menu items to text-only and ship an icon only when it earns visual salience within a sparse landmark budget, passes the blind label-removal test, maps 1-to-1 across toolbars and menus, and renders crisply on the pixel grid at physical viewing size.

## Workflow checklist

Progress:
- [ ] Step 1: Audit menu icon saturation: cap menu icons to a sparse set of primary/destructive landmarks (<=30% of rows in long menus) and consider deliberate color design rather than uniform monochrome coverage on every row.
- [ ] Step 2: Bind menus and toolbars to a single canonical Command registry enforcing 1-to-1 semantics: identical foundational commands (New, Open, Save, Close, Find, Delete, Info, Zoom) share one icon across surfaces, and zero distinct commands reuse the same icon.
- [ ] Step 3: Run a 5-minute blind Label-Removal Test on all non-standard icons; drop any symbol that fails comprehension, depicts a wrong/mobile-only object, contradicts its action (e.g., Check icon for Uncheck), or relies on two-level rebus puzzles.
- [ ] Step 4: Verify opposite-action symmetry (Undo/Redo, Import/Export, Show/Hide, Expand/Collapse): paired opposites share mirrored metaphors, and no unrelated command (such as Share) steals a mirror glyph.
- [ ] Step 5: Verify physical-scale legibility at 100% viewing distance (~2.4–5.6 mm): reject outline-vs-fill or sub-pixel stroke differentiators, provide dedicated 16px optical-size pixel-aligned SVGs/bitmaps on sub-380 DPI displays, and ban sub-3px nested glyphs.
- [ ] Step 6: Protect menu typography and scanlines: ban plain-text icons (`Abc`), replace formatting icons (`B Bold ⌘B`) with inline-styled labels, ban OS-reserved signifiers (arrows, shortcuts, ellipsis `...`) inside icons, and lock all labels to one unbroken vertical left alignment track.

## Structural blueprint

```text
ICON USABILITY AUDIT PIPELINE
1. Sparsity Gate     : Iconed rows / Total rows <= 30% (landmarks only; color if designed for color)
2. Bijective Registry: 1 Command -> 1 Icon across Apps/Toolbars/Menus; 0 reused glyphs in same menu
3. Metaphor & Mirror : Blind Label-Removal Test PASS + True Opposites mirrored + 0 rebus/inverted icons
4. Physical DPI Grid : Check mm = px/DPI*25.4 at 100% zoom; 16px optical-size pixel-snapped (<380 DPI)
5. Typography & Grid : 0 text-in-icons | Inline Bold/Italic | 0 OS signs (...) | Unbroken left scanline
```

## Gotchas & LLM anti-patterns

- Approving 12–16px icons at 800% zoom in Figma/Illustrator, hiding the fact that nested 2px details vanish at 2.4 mm on a 254 DPI display.
- Making `icon` a required prop on a design-system `<MenuItem>` component, which forces engineers to recycle icons or invent rebus puzzles for abstract verbs.
- Declaring toolbar buttons and menu items in separate codepaths, causing silent single-window mismatches like `info.circle` vs. `info`.
- Putting text letters (`B`, `I`, `U`, `Abc`) inside icons—breaking both visual separation from labels and localization into non-English languages.
- Allowing mixed checkmark + icon + empty-row combinations without fixed grid tracks, punching ragged visual holes in the vertical reading margin.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run CI bijective-icon and sparsity lints (zero duplicate icons per menu, <=30% icon saturation on menus >=8 items), complete a 3-reviewer blind label-removal check, and visually inspect rendered menus at 100% scale on both 1× and 2× displays confirming unbroken left-edge label alignment.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI UI generators (v0, Lovable, Cursor, Claude) default to slapping a monochrome Lucide/SF icon onto every single menu item, tab, and dropdown row because it looks 'complete' in generated mocks—explicitly instruct coding agents to keep menu items text-only by default and audit generated menus with this checklist before merging.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/tonsky-tahoe-icons-usability#visual-differentiation-and-sparsity
- Interactive section: https://software-engineering-brain.vercel.app/articles/tonsky-tahoe-icons-usability#consistency-and-semantic-uniqueness
- Interactive section: https://software-engineering-brain.vercel.app/articles/tonsky-tahoe-icons-usability#perceptual-nuance-physical-dpi-and-pixel-grid
- Interactive section: https://software-engineering-brain.vercel.app/articles/tonsky-tahoe-icons-usability#metaphors-and-action-symmetry
- Interactive section: https://software-engineering-brain.vercel.app/articles/tonsky-tahoe-icons-usability#menu-typography-system-signs-and-scanning
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/tonsky-tahoe-icons-usability.md
- Original primary source: https://tonsky.me/blog/tahoe-icons/
