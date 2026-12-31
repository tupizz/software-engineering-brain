---
name: retargetable-view-transitions-additive
description: "Use when implementing rapidly interruptible View Transitions in web apps (moving indicators, multi-element shuffles, entry/exit panels, or color/opacity state transitions) where default `document.startViewTransition()` snaps to the final state or cancel-and-restart kills momentum. Guides adoption of `view-transitions-toolkit/retargetable`, destination-relative WAAPI `composite: \"add\"` mechanics, split pseudo-element transforms, `propsToMonitor` cloning, and ¼× slow-motion QA."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Making View Transitions Interruptible using Relative Additive Animations (Bramus Van Damme · Bramus Van Damme, 2026-12-20)"
  source_sections: "Sec. 1: Why Native View Transitions Snap on Interruption and the 3-Year Path to a Packaged Workaround; Sec. 2: Momentum-Preserving Retargeting via Destination-Relative Additive Animations; Sec. 3: Splitting Geometry Pseudo-Elements, Live Mid-Flight Sensing, and Hidden Style Clones; Sec. 4: Applying `startRetargetableViewTransition` and Verifying Four Interruption Scenarios"
  domain: "engineering-practice"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/retargetable-view-transitions-additive"
  raw_url: "https://software-engineering-brain.vercel.app/skills/retargetable-view-transitions-additive/SKILL.md"
---

# Interruptible / Retargetable View Transitions with Relative Additive Animations

> Source: **Making View Transitions Interruptible using Relative Additive Animations (Bramus Van Damme · Bramus Van Damme, 2026-12-20)** — Sec. 1: Why Native View Transitions Snap on Interruption and the 3-Year Path to a Packaged Workaround; Sec. 2: Momentum-Preserving Retargeting via Destination-Relative Additive Animations; Sec. 3: Splitting Geometry Pseudo-Elements, Live Mid-Flight Sensing, and Hidden Style Clones; Sec. 4: Applying `startRetargetableViewTransition` and Verifying Four Interruption Scenarios.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never cancel in-flight View Transitions or rely on raw `document.startViewTransition()` for rapid user interactions; wrap interactive transitions with destination-relative additive composition (`composite: "add"`), split `translate`/`scale` pseudo-element tracks, and pre-snapshot style mirroring.

## Workflow checklist

Progress:
- [ ] Step 1: Identify interactive transitions where users can overlap triggers faster than the transition duration and wrap them behind a single app-level adapter calling `startRetargetableViewTransition` from `view-transitions-toolkit/retargetable` (with `prefers-reduced-motion` guard).
- [ ] Step 2: Keep prior additive geometry animations running on interruption using WAAPI `composite: "add"` with destination-relative keyframes animating from `(previous discrete layout rect - new destination)` down to `0`.
- [ ] Step 3: Separate geometry transforms across pseudo-elements: `transform: translate()` on `::view-transition-group()` and `transform: scale()` on `::view-transition-image-pair()`.
- [ ] Step 4: Ensure live mid-flight geometry sensing uses `CSSPseudoElement#getBoxQuads()` where available and falls back cleanly to hidden mirror elements in browsers lacking support.
- [ ] Step 5: Explicitly list every animated non-positional CSS property (such as `background-color`, `opacity`) in `propsToMonitor` so a lightweight hidden clone mirrors them and commits computed values onto the real element right before snapshot capture.
- [ ] Step 6: Configure entry and exit animation definitions when elements mount or unmount mid-transition, and verify all four patterns (single target, multi-element shuffle, entry, exit) at ¼× slow-motion with retargeting toggled ON vs. OFF.

## Structural blueprint

```text
App Transition Adapter (prefers-reduced-motion + future native swap seam)
  └─> startRetargetableViewTransition({ elements, animation, update })
        ├── Geometry Track (accumulating WAAPI composite: "add", delta -> 0)
        │     ├── Position : transform: translate() on ::view-transition-group()
        │     ├── Size     : transform: scale()     on ::view-transition-image-pair()
        │     └── Sensing  : CSSPseudoElement#getBoxQuads() -> fallback hidden mirrors
        ├── Style Track (non-positional propsToMonitor: background-color, opacity)
        │     └── Lightweight hidden clone -> commit computed values pre-snapshot
        └── QA Gate (¼× slow-mo + ON/OFF toggle): dot | shuffle | entry | exit
```

## Gotchas & LLM anti-patterns

- Calling `anim.cancel()` and restarting from the mid-flight rect kills existing velocity and produces sharp, robotic 90-degree turns instead of smooth momentum curves.
- Omitting animated visual properties like `background-color` or `opacity` from `propsToMonitor` causes geometry to curve smoothly while color or opacity snaps abruptly on interruption.
- Combining additive `translate()` and `scale()` on the same pseudo-element couples the two transform spaces and introduces drift or distortion during stacked interruptions.
- Testing only at 1× speed hides single-frame snaps and color flashes; always test rapid overlapping interruptions at ¼× playback speed.
- Assuming `CSSPseudoElement#getBoxQuads()` is universally available without keeping the hidden mirror fallback breaks mid-flight sensing on browsers that have not shipped it yet.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run a ¼× slow-motion QA check triggering rapid overlapping clicks across four cases (single target move, multi-element shuffle, entry interruption, exit interruption) in both a `getBoxQuads()`-enabled browser and a fallback browser, verifying smooth curved trajectories, zero snap-to-final jumps, and continuous `background-color`/`opacity` interpolation.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When prompting coding agents to build View Transitions, explicitly prohibit cancel-and-restart workarounds and require `view-transitions-toolkit/retargetable` (or destination-relative `composite: "add"` with split pseudo-element transforms and `propsToMonitor`), because LLMs frequently default to naive `getBoundingClientRect()` cancellation loops that kill velocity.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/bramus-interruptible-view-transitions#default-view-transition-snap-and-evolution
- Interactive section: https://software-engineering-brain.vercel.app/articles/bramus-interruptible-view-transitions#relative-additive-animations-momentum
- Interactive section: https://software-engineering-brain.vercel.app/articles/bramus-interruptible-view-transitions#split-geometry-and-non-positional-mirroring
- Interactive section: https://software-engineering-brain.vercel.app/articles/bramus-interruptible-view-transitions#toolkit-api-demo-scenarios-and-adoption
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/bramus-interruptible-view-transitions.md
- Original primary source: https://www.bram.us/2026/12/20/retargetable-view-transitions/
