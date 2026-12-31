# ART-44 · Making View Transitions Interruptible using Relative Additive Animations

> How destination-relative WAAPI additive composition, split pseudo-element geometry tracks, and hidden style-mirror clones make View Transitions smoothly retargetable today.

- **Author / Organization:** Bramus Van Damme · Bramus Van Damme
- **Published:** 2026-12-20
- **Track:** Engineering Practice
- **Original Source:** https://www.bram.us/2026/12/20/retargetable-view-transitions/
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/bramus-interruptible-view-transitions
- **Verification Proof:** 10/10 independent Q&A · Ledger 10/12 extracted (1 skipped)

## Understanding the Article

- **Problem solved:** By default, calling `document.startViewTransition()` while a previous transition is still running causes the browser to immediately snap the active transition to its final state before capturing the next snapshot, creating jarring jumps during rapid user interactions—and naive cancel-and-restart workarounds kill velocity and produce sharp directional corners.
- **Target audience:** Frontend engineers, UI/design-systems engineers, web platform specialists, and interaction designers building high-frequency stateful transitions with the View Transitions API and Web Animations API (WAAPI).
- **Central argument:** Smooth, momentum-preserving interruptible (retargetable) View Transitions can be achieved in userland today—while waiting for native browser support—by stacking destination-relative WAAPI animations with `composite: "add"` across split geometry pseudo-elements (`translate()` on `::view-transition-group()` and `scale()` on `::view-transition-image-pair()`), sensing mid-flight geometry via `CSSPseudoElement#getBoxQuads()` (with hidden-mirror fallback), and mirroring non-positional styles (`background-color`, `opacity`) on lightweight hidden clones committed right before snapshot capture.
- **Progression:** The article introduces the default snap-to-end limitation of `document.startViewTransition()`, traces the nearly three-year cleanup from conference demos to `view-transitions-toolkit/retargetable`, presents a four-scenario CodePen demo with ¼× slow-motion inspection, breaks down the exact additive relative-keyframe, split-geometry, `getBoxQuads()`, and hidden-clone architecture, and finishes with the concise `startRetargetableViewTransition` API.

### How to Explain to Humans

Think of steering a rolling ball rather than teleporting it. Default View Transitions teleport the ball straight to target A the instant you click target B. Canceling and restarting from mid-air makes the ball slam to a stop and pivot at a sharp angle. Additive relative animations keep the old push decaying smoothly while adding a new push from the old target to the new one—so the ball curves naturally toward B without ever losing momentum.

### How LLMs Should Operationalize This

Apply this pattern whenever implementing rapidly interruptible View Transitions or evaluating browser transition libraries: never cancel in-flight geometry animations to restart from mid-flight; instead stack destination-relative WAAPI animations (`composite: "add"`, animating delta from previous discrete layout rect to new destination down to `0`), separate `transform: translate()` on `::view-transition-group()` from `transform: scale()` on `::view-transition-image-pair()`, sense live pseudo-element geometry via `CSSPseudoElement#getBoxQuads()` with hidden-mirror fallback, and mirror non-positional properties (`background-color`, `opacity`) in hidden clones committed right before snapshot capture.

## Core Principles

- **Retarget by Adding Momentum, Never by Snapping or Canceling:** Preserving smooth motion under rapid interruptions requires keeping in-flight animations running and composing new destination-relative deltas on top with `composite: "add"`, rather than skipping to end state or canceling mid-flight.
- **Express Keyframes as Destination-Relative Deltas to Zero:** When every stacked additive animation runs from `(previous discrete layout rect - new destination)` down to `0`, all active animations converge cleanly to the latest layout destination with zero residual offset.
- **Separate Geometry Composition from Non-Positional Style Continuity:** Split position (`translate` on `::view-transition-group()`) and size (`scale` on `::view-transition-image-pair()`) as additive transforms, while mirroring non-positional styles (`background-color`, `opacity`) in a hidden clone committed right before the next snapshot.
- **Adopt Modern Pseudo-Element Sensing with Graceful Fallback:** Read live mid-flight geometry directly via `CSSPseudoElement#getBoxQuads()` when the browser supports it, and fall back seamlessly to hidden mirror elements where it does not—hiding the complexity behind a single library entry point.

---

## 1. Why Native View Transitions Snap on Interruption and the 3-Year Path to a Packaged Workaround

- **Original heading:** Introduction & From hack to packaged up function
- **URL:** https://software-engineering-brain.vercel.app/articles/bramus-interruptible-view-transitions#default-view-transition-snap-and-evolution

> **Plain idea:** Calling `document.startViewTransition()` while a transition is already running forces the browser to fast-forward the active animation to its end state before taking the next snapshot. After almost three years of refining conference prototypes, Bramus packaged a modern, ready-to-use workaround into `view-transitions-toolkit/retargetable`.

### Full Theory & Reasoning

The native View Transitions API follows a strict discrete snapshot lifecycle: when `document.startViewTransition()` is invoked while an existing transition is still in flight, the browser immediately skips the active transition straight to its final state before capturing the old snapshot for the new transition. In UIs where users click rapidly—filtering lists, tapping interactive targets, shuffling cards, or triggering overlapping entry and exit states—that immediate skip manifests as a jarring visual teleport rather than a fluid physical redirection.

Bramus highlights that making View Transitions interruptible—or more accurately, **retargetable**—has been one of the top developer feature requests since day one of the API. The distinction in terminology matters: users do not merely want an animation stopped abruptly; they want an in-flight transition redirected cleanly toward the newly requested DOM state while awaiting an eventual native platform specification and implementation.

Rather than leaving developers to copy brittle conference demos, Bramus spent nearly three years iterating on the prototype first shown in his View Transitions talks. The resulting work received a thorough cleanup and modern platform refresh—most notably adding support for the upcoming `CSSPseudoElement#getBoxQuads()` API—and graduated from scattered standalone demo pens into a dedicated package entry point: `view-transitions-toolkit/retargetable` (published on npm under `view-transitions-toolkit`, with Bramus writing from his role as a Chrome Developer Relations Engineer at Google, licensing the article under CC BY 4.0 and code samples under MIT).

### Principle & Rule

- **Package Platform Workarounds Behind a Reversible Boundary:** When a high-demand browser capability lacks native support, consolidate scattered prototypes into a versioned, clean-interface module that progressively adopts emerging standards (`getBoxQuads()`) and can later delegate to native APIs. *(Scattered copy-pasted hacks drift across codebases and lock teams into obsolete fallbacks, whereas a clean wrapper encapsulates polyfill mechanics and preserves an easy migration path.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- By default, calling `document.startViewTransition()` while another transition is still running makes the browser immediately skip the active transition to its final state before capturing the next snapshot.
- Making View Transitions interruptible (or better said: retargetable) has been one of the top developer requests since day one.
- Bramus chewed on this problem for almost three years after demoing an early hacked prototype in previous View Transitions talks.
- The cleaned-up modern refresh adds support for the upcoming `CSSPseudoElement#getBoxQuads()` API and ships as `view-transitions-toolkit/retargetable` on npm instead of standalone demo pens.
- Author context: Bramus Van Damme (frontend web developer from Belgium, Chrome Developer Relations Engineer at Google, discovered view-source at age 14 in 1997); post licensed CC BY 4.0, code samples MIT.

**What we infer for engineering:**
- Calling an adapter wrapper around DOM-mutation transitions in application code ensures that if browsers later ship native retargetable View Transitions, teams can swap the adapter implementation in one file without rewriting call sites.
- The three-year gap between initial prototype and npm release underscores how subtle mid-flight pseudo-element measurement and non-positional style continuity are compared to toy single-element demos.

*The feature-flagged transition adapter below is an original creation showing how an application wraps `startRetargetableViewTransition` cleanly for progressive enhancement and future native migration.*

### Worked Example (Original Created Example): Reversible App-Level Transition Adapter with Reduced-Motion Guard

- **Scenario:** A product team wants retargetable View Transitions for rapid tab/card interactions today, while keeping reduced-motion accessibility intact and preserving a single-file swap when native retargeting arrives.
- **Implementation:** Centralize all interactive state transitions behind a thin `runStateTransition()` adapter that respects `prefers-reduced-motion`, delegates to `startRetargetableViewTransition` when available, and falls back directly to `update()` on unsupported environments.

```text
import { startRetargetableViewTransition } from "view-transitions-toolkit/retargetable";

export function runStateTransition({ elements, update, duration = 400 }) {
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (prefersReduced || typeof document.startViewTransition !== "function") {
    update();
    return;
  }
  // Single seam to swap once native retargetable View Transitions ship
  startRetargetableViewTransition({
    elements,
    animation: { duration, easing: "cubic-bezier(0.3333, 1, 0.6667, 1)" },
    update,
  });
}
```

- **Outcome:** Rapid clicks produce smooth retargeted motion immediately, accessibility preferences are respected, and zero application components couple directly to polyfill internals.

### How to Apply Step by Step

1. Audit every `document.startViewTransition()` call site where users can trigger overlapping actions faster than the animation duration (e.g., <400 ms apart).
2. Wrap those interactive transitions behind one application-level helper that delegates to `view-transitions-toolkit/retargetable`.
3. Test overlapping rapid clicks with animation playback slowed down (e.g., ¼× speed) to verify the snap-to-final jump is eliminated.
4. Document the wrapper seam in an ADR so the team can remove or switch the polyfill once native retargetable View Transitions reach target browsers.

- **Where to use:** High-frequency interactive SPA transitions (filter grids, movable indicators, draggable/clickable selectors, rapidly toggled drawers or cards) where users frequently interrupt in-flight motion.
- **When NOT to use:** Cross-document MPA navigations or infrequent, blocking full-page transitions where users rarely overlap triggers and native `document.startViewTransition()` is already sufficient.
- **Verification check:** Trigger three state mutations in rapid succession (<150 ms apart) while recording at ¼× playback speed and confirm the element never teleports to intermediate final states.

### Trade-Offs

- **Adopt userland `view-transitions-toolkit/retargetable` today vs. wait for native browser retargeting?** Using the toolkit delivers fluid UX immediately across current browsers, at the cost of a small runtime dependency and explicit element/property registration until a native spec ships.
- **Wrap all View Transitions globally vs. enable retargeting only on high-interruption interactive surfaces?** Targeted adoption avoids unnecessary mirror/clone overhead on static transitions while delivering maximum perceived responsiveness where rapid user clicks actually happen.

### Common Mistakes & Anti-Patterns

- Leaving raw `document.startViewTransition()` on rapidly clicked controls and assuming users will wait 400 ms between clicks.
- Copy-pasting ad-hoc CodePen animation hacks directly into multiple components instead of centralizing behind a single reversible module.

### Knowledge Connections

- **[confirms] philosophy-design** (pull-complexity-downwards): Confirms Ousterhout's rule of pulling complexity downwards: packaging three years of browser-quirk handling into `view-transitions-toolkit/retargetable` shields application authors from low-level snapshot math.
- **[confirms] pragmatic-programmer** (bend-or-break): Confirms PRAG Ch. 5 on reversible design: wrapping a temporary browser-platform workaround behind a clean seam lets teams adopt it now and drop it later with minimal churn.

---

## 2. Momentum-Preserving Retargeting via Destination-Relative Additive Animations

- **Original heading:** How it works — Relative Additive Animations
- **URL:** https://software-engineering-brain.vercel.app/articles/bramus-interruptible-view-transitions#relative-additive-animations-momentum

> **Plain idea:** Canceling an in-flight animation to start a new one from the current mid-air position kills existing velocity and creates an abrupt corner turn. Instead, keeping prior animations running and stacking a new WAAPI `composite: "add"` animation that moves from the old-to-new destination delta down to `0` preserves smooth, curved momentum.

### Full Theory & Reasoning

The most common mistake when implementing interruptible UI animations is the cancel-and-restart approach: on interruption, read the element's mid-flight position, cancel the active animation, and launch a fresh transition from the mid-flight coordinates to the new target. As Bramus explains, canceling an in-flight animation destroys its existing velocity vector, producing sharp, jarring directional turns that feel robotic whenever a user changes targets mid-motion.

The core mechanism behind smooth, momentum-preserving retargeting is **additive animation composition**—specifically Web Animations API (WAAPI) animations configured with `composite: "add"`, which is the JavaScript/WAAPI counterpart to CSS's `animation-composition: add`. Rather than canceling in-flight animations on interruption, every previous animation is allowed to keep running to natural completion while a new animation is stacked additively on top of it.

The crucial mathematical trick that makes additive stacking converge accurately without drift—a technique Bramus credits to **Kevin Doughty** from their meeting at **State of the Browser 2025**, and walked through visually in Bramus's **CSS Day 2026** talk *"Cranking View Transitions up to 11"*—is making all generated keyframes **relative to the new destination position**. Each new animation animates from the delta between the previous discrete layout rectangle and the new destination rectangle (`prevRect - nextRect`) down to `0`. Because the underlying DOM layout sits at the new destination and every older additive animation is already decaying toward `0`, summing all active deltas starts continuously from the element's exact mid-flight position and velocity, curves organically as old vectors decay, and lands precisely at the final destination (`delta = 0`) when the newest animation finishes.

### Principle & Rule

- **Superpose Decaying Relative Deltas Instead of Resetting Velocity:** On every retarget event, leave active additive animations running and append a new `composite: "add"` animation from `(previous discrete destination - new destination)` to `0`. *(Superposition preserves C1 velocity continuity across arbitrary rapid clicks while guaranteeing zero final-position drift because every term decays to zero at the new layout destination.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Smooth, momentum-preserving retargeting relies on additive animations: Web Animations with `composite: "add"` (the WAAPI counterpart to CSS's `animation-composition: add`).
- Canceling an in-flight animation and starting a fresh one from the mid-flight point kills velocity and produces sharp, jarring turns.
- Each interruption keeps the previous animations running and stacks a new one on top.
- The trick: generated keyframes are always relative to the new destination position—animating from the delta between the previous discrete layout rect and the new destination down to `0`.
- Attribution: learned from Kevin Doughty at State of the Browser 2025; explained in Bramus's CSS Day 2026 talk 'Cranking View Transitions up to 11'.

**What we infer for engineering:**
- Mathematically, if state jumps `A -> B` (delta `A - B`) and is interrupted by `B -> C` (delta `B - C`), at the exact instant of interruption the combined offset relative to `C` is `f_1(t)*(A - B) + 1.0*(B - C) = (B + f_1(t)*(A - B)) - C`, which equals the exact mid-flight offset from `C` with the existing velocity `f_1'(t)*(A - B)` intact.
- Easing curves with zero initial acceleration jump—such as smooth ease-out curves like `cubic-bezier(0.3333, 1, 0.6667, 1)`—pair especially well with additive stacking because each new delta blends smoothly into existing decay.

*The minimal WAAPI relative additive demonstration below is an original pedagogical snippet illustrating Kevin Doughty's destination-relative delta-to-zero composition math.*

### Worked Example (Original Created Example): Minimal WAAPI Destination-Relative Additive Retargeting

- **Scenario:** An interactive indicator moves between layout positions whenever the user clicks anywhere on the canvas, even 3–5 times per second.
- **Implementation:** Track the previous discrete destination rect, update layout to the new destination, compute `dx = prevRect.left - nextRect.left` and `dy = prevRect.top - nextRect.top`, and launch a new WAAPI animation from `translate(dx, dy)` to `translate(0, 0)` with `composite: "add"` without canceling earlier animations.

```text
let prevDiscreteRect = el.getBoundingClientRect();

function retargetTo(mutateLayout) {
  mutateLayout(); // Element now occupies new discrete destination
  const nextDiscreteRect = el.getBoundingClientRect();

  const dx = prevDiscreteRect.left - nextDiscreteRect.left;
  const dy = prevDiscreteRect.top - nextDiscreteRect.top;
  prevDiscreteRect = nextDiscreteRect;

  // Do NOT cancel prior animations: stack destination-relative delta -> 0
  el.animate(
    [
      { transform: `translate(${dx}px, ${dy}px)` },
      { transform: "translate(0px, 0px)" },
    ],
    {
      duration: 400,
      easing: "cubic-bezier(0.3333, 1, 0.6667, 1)",
      composite: "add",
    }
  );
}
```

- **Outcome:** Even under rapid zigzag clicks, the element curves fluidly between destinations without stopping, snapping, or accumulating rounding drift at rest.

### How to Apply Step by Step

1. Compute every new keyframe's start value as the difference between the previous discrete destination rect and the newly committed destination rect (not the visual mid-flight rect).
2. Always set the end keyframe to identity (`translate(0px, 0px)` or `scale(1, 1)`) so finished animations drop out cleanly with zero residual transform.
3. Configure `composite: "add"` on every stacked WAAPI animation and refrain from calling `.cancel()` on still-running additive geometry animations.
4. Use a monotonic ease-out curve (such as `cubic-bezier(0.3333, 1, 0.6667, 1)`) and verify smooth curved trajectories at ¼× slow-motion.

- **Where to use:** Any pointer-driven, keyboard-driven, or state-driven UI motion (dots, active indicators, reordered lists, expandable cards, entry/exit overlays) subject to frequent mid-flight retargeting.
- **When NOT to use:** Discrete non-additive properties (like `display` or discrete keyword swaps) or physics simulations that specifically require custom spring collision constraints beyond linear transform superposition.
- **Verification check:** Slow animations to ¼× and click in an L-shape (`A -> B`, interrupt mid-way to `C`): confirm the path traces a smooth arc instead of a sharp 90-degree corner and settles at exact destination `C`.

### Trade-Offs

- **Additive WAAPI stacking (`composite: "add"`) vs. custom JS spring physics loop (`requestAnimationFrame`)?** Additive WAAPI runs on the browser compositor with standard easing curves and integrates directly with View Transition pseudo-elements, whereas custom `rAF` springs allow arbitrary velocity/damping models at the cost of main-thread work and custom pseudo-element orchestration.
- **Destination-relative deltas vs. mid-flight-relative deltas?** Mid-flight-relative deltas require canceling active animations (killing velocity) or double-counting existing offsets; destination-relative deltas (`prevDiscrete - nextDiscrete -> 0`) automatically preserve prior velocity without double-counting.

### Common Mistakes & Anti-Patterns

- Calling `anim.cancel()` on every interruption and restarting from `getBoundingClientRect()` mid-flight, which destroys momentum and causes sharp directional snaps.
- Using `composite: "replace"` (the WAAPI default) when stacking destination-relative keyframes, which immediately discards prior motion vectors.

### Knowledge Connections

- **[extends] philosophy-design** (define-errors-out-of-existence): Extends Ousterhout's principle to interaction math: formulating keyframes as destination-relative deltas to zero defines velocity discontinuities and cancellation-state bugs out of existence.
- **[confirms] philosophy-design** (designing-for-performance): Confirms designing around the platform's fast path: composing `transform` animations via WAAPI `composite: "add"` keeps motion compositor-friendly instead of forcing per-frame JS layout ticks.

---

## 3. Splitting Geometry Pseudo-Elements, Live Mid-Flight Sensing, and Hidden Style Clones

- **Original heading:** How it works — Geometry Split, getBoxQuads(), and Hidden Style Clones
- **URL:** https://software-engineering-brain.vercel.app/articles/bramus-interruptible-view-transitions#split-geometry-and-non-positional-mirroring

> **Plain idea:** One animation track cannot cleanly handle position, size, and visual properties like `background-color` across interruptions. Bramus splits geometry into additive `translate()` on `::view-transition-group()` and additive `scale()` on `::view-transition-image-pair()`, reads live mid-flight geometry via `CSSPseudoElement#getBoxQuads()` (falling back to hidden mirror elements), and mirrors non-positional styles in a lightweight hidden clone committed right before the next snapshot.

### Full Theory & Reasoning

Applying relative additive animations inside the View Transitions pseudo-element tree requires handling both **geometry** and **non-positional visual styles** across overlapping snapshots. Bramus's architecture explicitly splits the work in two so neither concern corrupts the other when a new `startViewTransition()` interrupts an active one.

On the **geometry track**, translation and scaling are isolated onto two distinct pseudo-elements: **position** is animated with `transform: translate()` on `::view-transition-group()`, while **size** is animated with `transform: scale()` on `::view-transition-image-pair()`. Both run as accumulating additive animations. Separating translate onto the outer group pseudo-element and scale onto the inner image-pair pseudo-element keeps the two transform channels orthogonal and prevents scaling transforms from distorting translation deltas across stacked interruptions.

To bridge interruptions accurately across View Transition lifecycles—where the browser tears down the old pseudo-element tree and creates a fresh one on each call—the toolkit must know the element's live mid-flight geometry. Where supported, the code reads live mid-flight geometry directly from the pseudo-element using the upcoming **`CSSPseudoElement#getBoxQuads()`** API. In browsers that do not yet support `CSSPseudoElement#getBoxQuads()`, the implementation falls back cleanly to **hidden mirror elements** that track the active geometry animations.

On the **non-positional style track**, properties such as `background-color` or `opacity` cannot simply be re-expressed as transform deltas on `::view-transition-group()` snapshots because the browser bakes visual styles into the captured old/new snapshot bitmaps. To keep visual styles continuous across interruptions, a **lightweight hidden clone** mirrors those monitored property animations in the background. Right before the next View Transition snapshot is captured, the clone's current computed values are committed back onto the real DOM element—ensuring the newly captured old snapshot reflects the exact mid-flight color or opacity and the transition picks up smoothly from where it left off.

### Principle & Rule

- **Decouple Transform Channels and Commit Mirrored Styles Pre-Snapshot:** Assign additive `translate()` and `scale()` to separate View Transition pseudo-element layers, sense mid-flight geometry via `CSSPseudoElement#getBoxQuads()` (or hidden mirror fallback), and commit background-mirrored computed values of non-positional properties onto the real element immediately before snapshot capture. *(Isolating translate from scale avoids matrix-coupling artifacts under additive composition, while pre-snapshot commitment bridges the bitmap boundary that native View Transitions cannot interpolate after skipping.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- To handle both geometry and visual styles across interruptions, the animation logic splits the work in two.
- Position is animated with `transform: translate()` on `::view-transition-group()`, while size uses `transform: scale()` on `::view-transition-image-pair()`, both running as accumulating additive animations.
- Live mid-flight geometry is read via `CSSPseudoElement#getBoxQuads()` where available, falling back to hidden mirror elements in browsers that do not support it yet.
- Non-positional properties like `background-color` or `opacity` are handled separately: a lightweight hidden clone mirrors those animations in the background, and right before the next snapshot is captured, its current computed values are committed back onto the real element so the transition picks up smoothly.

**What we infer for engineering:**
- Because non-positional style mirroring commits computed styles inline onto the real element right before snapshot capture, those temporary inline overrides must be cleared once the DOM update runs so the new target state's CSS rules take effect cleanly for the new snapshot.
- Listing only truly animated visual properties in `propsToMonitor` keeps the hidden clone lightweight and avoids unnecessary `getComputedStyle()` reads or redundant style recalculations during rapid clicks.

*The pre-snapshot sensing and commit sequence below is an original blueprint illustrating how `getBoxQuads()`/mirror sensing and hidden-clone style commitment coordinate around `document.startViewTransition()`.*

### Worked Example (Original Created Example): Two-Track Pre-Snapshot Sensing & Style Commitment Sequence

- **Scenario:** A card changes position, width/height, and `background-color` (from blue to green), and the user clicks again mid-transition to send it to red at a third size and location.
- **Implementation:** Before starting the interrupting View Transition, read the live mid-flight geometry (`getBoxQuads()` on the pseudo-element or fallback hidden mirror), read the hidden clone's current computed `background-color` (mid-way teal), commit that inline style onto the real card for the old snapshot, clear it inside `update()` as the new state applies, then attach additive `translate()` on `::view-transition-group()` and additive `scale()` on `::view-transition-image-pair()`.

```text
// Conceptual lifecycle when an interruption fires mid-transition:
// 1. SENSE LIVE GEOMETRY (progressive enhancement)
const liveGeometry = hasPseudoBoxQuads()
  ? readPseudoElementBoxQuads(viewTransitionGroupPseudo)
  : hiddenGeometryMirror.getBoundingClientRect();

// 2. COMMIT NON-POSITIONAL MIRRORED STYLES RIGHT BEFORE OLD SNAPSHOT
const cloneComputed = getComputedStyle(hiddenStyleClone);
for (const prop of propsToMonitor) {
  realElement.style.setProperty(prop, cloneComputed.getPropertyValue(prop));
}

// 3. CAPTURE OLD SNAPSHOT (now captures mid-flight color/opacity) -> MUTATE DOM
const vt = document.startViewTransition(() => {
  for (const prop of propsToMonitor) realElement.style.removeProperty(prop);
  mutateTheDOM(); // Real element moves to new discrete layout & target CSS color
});

// 4. ONCE PSEUDO-ELEMENTS ARE READY, ATTACH SPLIT ADDITIVE ANIMATIONS
//    - ::view-transition-group(name)      -> additive transform: translate()
//    - ::view-transition-image-pair(name) -> additive transform: scale()
//    - hiddenStyleClone                   -> mirror new background-color/opacity WAAPI
```

- **Outcome:** Position, dimensions, and `background-color` all pivot smoothly from the exact mid-flight visual frame into the third state with no flash of the skipped green end state.

### How to Apply Step by Step

1. Keep position and size animations decoupled onto `::view-transition-group()` (`translate()`) and `::view-transition-image-pair()` (`scale()`) rather than combining both transforms on one pseudo-element.
2. Feature-detect `CSSPseudoElement#getBoxQuads()` at runtime and maintain the hidden mirror element fallback for browsers without pseudo-element `getBoxQuads()` support.
3. Explicitly declare every non-positional animated property (`background-color`, `opacity`, etc.) in `propsToMonitor` so the hidden clone mirrors and commits them before the next snapshot.
4. Verify that hidden mirrors and style clones are excluded from accessibility trees, pointer events, and layout flow so they never interfere with user input or screen readers.

- **Where to use:** Elements that simultaneously move, resize, and transition visual properties (`background-color`, `opacity`) across interruptible View Transitions across heterogeneous browser engines.
- **When NOT to use:** Monitoring dozens of non-animated CSS properties unnecessarily in `propsToMonitor`, or animating elements with heavy subtrees where hidden clones would duplicate expensive DOM structure.
- **Verification check:** Interrupt a transition halfway through a simultaneous move, resize, and color change at ¼× speed in both a `getBoxQuads()`-capable browser and a fallback browser, confirming zero jump in position, scale, or color.

### Trade-Offs

- **Using `CSSPseudoElement#getBoxQuads()` vs. always running hidden mirror elements?** `CSSPseudoElement#getBoxQuads()` reads live pseudo-element geometry directly without duplicate geometry mirror nodes, while retaining the hidden mirror fallback guarantees compatibility in browsers where `getBoxQuads()` on pseudo-elements has not shipped yet.
- **Explicit `propsToMonitor` allowlist vs. automatically cloning and committing all CSS properties?** An explicit allowlist (`propsToMonitor: ["background-color"]`) keeps clone animation and pre-snapshot computed-style reads minimal and predictable, at the cost of requiring developers to name each visual property they want retargeted.

### Common Mistakes & Anti-Patterns

- Forgetting to include animated visual styles like `background-color` or `opacity` in `propsToMonitor`, causing smooth geometry motion paired with a jarring snap in color or transparency.
- Combining additive `translate()` and `scale()` on the same pseudo-element layer without decoupling, causing scale factors to distort stacked translation coordinates.

### Knowledge Connections

- **[extends] legacy-code** (sensing-and-separation): Extends Feathers' sensing-and-separation pattern to browser rendering: hidden mirror elements and lightweight style clones act as non-invasive sensing proxies that read live mid-flight state when the underlying platform hides it.
- **[confirms] fundamentos-arq** (modularity): Confirms FSA2 Ch. 3 on structural modularity: splitting geometry (`translate` vs. `scale` pseudo-elements) from non-positional visual styles prevents cross-concern interference during interruptions.

---

## 4. Applying `startRetargetableViewTransition` and Verifying Four Interruption Scenarios

- **Original heading:** Demo & How to use
- **URL:** https://software-engineering-brain.vercel.app/articles/bramus-interruptible-view-transitions#toolkit-api-demo-scenarios-and-adoption

> **Plain idea:** Using the package reduces all additive math, pseudo-element splitting, and clone management to one `startRetargetableViewTransition({ elements, animation, update })` call—and Bramus's four-part CodePen demo with a ¼× slow-motion toggle shows exactly what edge cases (moving dots, multi-element shuffles, entry, and exit) you must verify.

### Full Theory & Reasoning

The public API exposed at `view-transitions-toolkit/retargetable` distills the entire retargeting engine into a single declarative entry point: `startRetargetableViewTransition`. Callers pass three top-level configuration fields: `elements` (an array of descriptor objects, each specifying an `element` reference such as `$box` and its `propsToMonitor` list such as `["background-color"]`), `animation` (timing parameters like `duration: 400` and `easing: "cubic-bezier(0.3333, 1, 0.6667, 1)"`), and `update` (the DOM mutation callback, e.g., `mutateTheDOM`).

Bramus explicitly notes a key capability beyond the minimal code snippet: the package also supports **entry and exit animation definitions**, even though those extra options are omitted from the introductory usage block. That distinction matters in production UIs because real state updates rarely only move persistent elements—items also mount (`entry`) and unmount (`exit`) mid-transition when users rapidly open, close, or filter components.

To make the behavioral difference unmistakable, Bramus published a multi-page CodePen demo (*Retargetable View Transitions* by `@bramus`) alongside the View Transitions Toolkit Demo Site and npm package (`view-transitions-toolkit`). The demo exercises four concrete interaction categories: (1) a **freely clickable dot** (rapid single-element positional retargeting), (2) a **multi-element shuffle** (simultaneous overlapping motion across multiple elements), (3) **retargetable entry animations**, and (4) **retargetable exit animations**. Two diagnostic controls—a **Retargetable View Transition** on/off toggle and a **Slow down time (¼×)** toggle—serve as a practical QA harness: turning retargeting off at ¼× speed makes native snap-to-end artifacts immediately obvious.

### Principle & Rule

- **Test Motion Interruptibility Across All Four Lifecycle Shapes in Slow Motion:** Validate retargetable UI transitions at ¼× playback speed with an A/B toggle across single-element moves, multi-element shuffles, entry animations, and exit animations—never only on happy-path single clicks. *(At full speed (400 ms), single-frame snaps and color flashes hide behind motion blur, whereas ¼× slow-motion with retargeting toggled on/off exposes every mid-flight discontinuity immediately.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- CodePen multi-page demo ('Retargetable View Transitions' by @bramus) includes four examples: freely clickable dot, multi-element shuffle, retargetable entry animations, and retargetable exit animations.
- Demo includes 'Retargetable View Transition' and 'Slow down time (¼×)' toggles; turning retargeting off makes the difference immediately obvious.
- Exact usage API: `import { startRetargetableViewTransition } from "view-transitions-toolkit/retargetable";` calling `startRetargetableViewTransition({ elements: [{ element: $box, propsToMonitor: ["background-color"] }], animation: { duration: 400, easing: "cubic-bezier(0.3333, 1, 0.6667, 1)" }, update: mutateTheDOM })`.
- Explicit note: definitions for entry and exit animations are not shown in the snippet, though they are also supported by the package.
- Published links: Retargetable View Transitions Demo on CodePen, View Transitions Toolkit Demo Site, and `view-transitions-toolkit` on npm.

**What we infer for engineering:**
- Passing an array of `{ element, propsToMonitor }` descriptors makes multi-element shuffle transitions straightforward: every participant in a reordered grid or list is registered in one `elements` array before `update` mutates the DOM.
- Adding a developer-mode slow-motion multiplier (e.g., `4×` duration when a debug flag is enabled) directly into your UI component storybook or QA bar replicates Bramus's ¼× toggle for ongoing regression verification.

*The multi-card shuffle example below is adapted from Bramus's `startRetargetableViewTransition` snippet to show multi-element registration and a QA slow-motion multiplier.*

### Worked Example (Original Created Example): Multi-Element Shuffle with `startRetargetableViewTransition` & ¼× QA Toggle

- **Scenario:** A filterable dashboard grid reorders cards and updates their highlight `background-color` and `opacity` whenever the user rapidly clicks sort buttons.
- **Implementation:** Register every card with its animated visual properties in `elements`, keep DOM mutation synchronous inside `update`, and support an optional `slowMo` debug flag multiplying duration by 4 (¼× speed) during QA.

```text
import { startRetargetableViewTransition } from "view-transitions-toolkit/retargetable";

function shuffleGrid($cards, mutateTheDOM, { slowMo = false } = {}) {
  startRetargetableViewTransition({
    elements: Array.from($cards, ($card) => ({
      element: $card,
      propsToMonitor: ["background-color", "opacity"],
    })),
    animation: {
      duration: slowMo ? 1600 : 400, // 1/4x time in QA slow-mo mode
      easing: "cubic-bezier(0.3333, 1, 0.6667, 1)",
    },
    update: mutateTheDOM,
  });
}
```

- **Outcome:** Rapid re-sorts smoothly redirect every moving card and its color/opacity transitions simultaneously, and QA engineers can inspect mid-flight curves at ¼× speed in one click.

### How to Apply Step by Step

1. Install `view-transitions-toolkit` from npm and import `startRetargetableViewTransition` from `view-transitions-toolkit/retargetable`.
2. Pass every participating DOM element in `elements`, enumerating only its animated non-positional CSS properties in `propsToMonitor` (e.g., `["background-color"]`, `["opacity"]`).
3. Configure `animation` (`duration`, `easing`) and pass the DOM state change inside `update`, adding entry/exit animation definitions from the package when elements mount or unmount mid-flight.
4. Add a temporary or dev-only ¼× slow-motion + retargeting on/off toggle and test all four interaction patterns: single target, multi-element shuffle, entry interruption, and exit interruption.

- **Where to use:** Interactive lists, kanban/card shuffles, active tab/pill indicators, filter transitions, and rapidly toggled overlays or panels.
- **When NOT to use:** Large virtualized tables with hundreds of simultaneous DOM nodes moving every frame where animating dozens of View Transition pseudo-element groups would saturate GPU compositing.
- **Verification check:** In ¼× slow-motion mode, toggle between retargeting ON and OFF while rapidly triggering a move, a multi-element shuffle, an entry, and an exit; confirm zero snap-to-final jumps when ON.

### Trade-Offs

- **Short duration (e.g., 200 ms) vs. expressive duration (e.g., 400 ms) with retargeting?** Without retargeting, teams are forced to shorten durations to hide interruption snaps; with additive retargeting, a 400 ms ease-out feels both expressive and instantaneously responsive because users never wait for completion.
- **Registering all child elements in `elements` vs. transitioning only top-level card containers?** Transitioning top-level containers minimizes pseudo-element and hidden-clone count, whereas registering inner elements gives finer visual fidelity at higher snapshot and clone cost.

### Common Mistakes & Anti-Patterns

- Testing transitions only at 1× speed with slow, patient clicks—missing subtle mid-flight snaps, scale glitches, or color jumps that ¼× rapid-click QA exposes immediately.
- Assuming the minimal snippet's persistent-element config handles mounting/unmounting elements automatically without configuring the package's entry and exit animation definitions.

### Knowledge Connections

- **[confirms] philosophy-design** (modules-should-be-deep): Confirms Ousterhout's deep-module ideal: a 12-line `startRetargetableViewTransition` interface conceals additive WAAPI stacking, pseudo-element split transforms, `getBoxQuads()` fallback, and hidden style-clone commitment.
- **[confirms] pragmatic-programmer** (a-pragmatic-approach): Confirms PRAG Ch. 2 on tracer bullets and demonstrable feedback: building a four-scenario interactive CodePen with ¼× slow-motion and an on/off toggle makes correctness immediately inspectable.

---

## Diagrams & Visual Models

### Figure 1 (Motion Behavior Synthesis from Demo Recording & CSS Day 2026 Talk Clip) — Interruption Trajectories: Native Snap-Skip vs. Cancel-and-Restart vs. Relative Additive Composition

- **What it shows:** Side-by-side comparison of an element moving `A -> B` and interrupted mid-flight toward `C` under three strategies: default `document.startViewTransition()` snapping to `B`, naive cancel-and-restart pivoting sharply from mid-flight, and WAAPI `composite: "add"` curving smoothly from decaying `(A-B)->0` plus `(B-C)->0`.
- **How to read:** Read each panel from start `A` through the interruption mark `*` to final target `C`. Notice how only Panel 3 preserves the rightward velocity vector from `A -> B` while smoothly curving downward to land cleanly at `C` (`delta = 0`).
- **Key insight:** Keeping prior animations running and stacking destination-relative deltas down to `0` preserves momentum without ever snapping to `B` or killing mid-flight velocity.

```text
1) DEFAULT startViewTransition()   2) CANCEL & RESTART           3) RELATIVE ADDITIVE (composite:"add")
   (Skips active transition)          (Kills mid-flight velocity)   (Stacks prev + new delta -> 0)

A -----> * ===SNAP===> B           A -----> *                    A -----> *
                       |                    | (sharp 90 deg)               \  (smooth momentum curve:
                       |                    |  abrupt turn                  \  anim1 (A-B->0) decaying
                       v                    v                                \ + anim2 (B-C->0) stacked)
                       C                    C                                 `---> C (sum = 0)
```

### Figure 2 (Architecture Schematic — Original Synthesis) — Two-Track Retargetable View Transition Engine (`view-transitions-toolkit/retargetable`)

- **What it shows:** How `startRetargetableViewTransition()` orchestrates geometry (additive `translate()` on `::view-transition-group()` + additive `scale()` on `::view-transition-image-pair()`, sensed via `CSSPseudoElement#getBoxQuads()` or hidden mirror fallback) separately from non-positional visual properties (lightweight hidden clone committing computed values to the real element right before snapshot capture).
- **How to read:** Follow top-to-bottom on an interrupting call: live sensing reads mid-flight geometry and commits mirrored non-positional computed styles onto the real element, then `startViewTransition(update)` captures a continuous old snapshot and mutates the DOM, and finally the two split additive transform tracks plus background style clone launch for the new destination.
- **Key insight:** Decoupling geometry transforms from bitmap-captured visual styles lets additive WAAPI handle smooth motion while hidden clones guarantee seamless mid-flight color and opacity snapshots.

```text
startRetargetableViewTransition({ elements, animation, update })
                       |
       +---------------+-------------------------------+
       |                                               |
       v  [TRACK 1: GEOMETRY]                          v  [TRACK 2: NON-POSITIONAL STYLES]
+-----------------------------------------+    +---------------------------------------------+
| Live Mid-Flight Geometry Sensing        |    | Lightweight Hidden Clone (propsToMonitor)   |
|  - Primary : CSSPseudoElement#getBoxQuads()  |  - Mirrors background-color, opacity, etc.  |
|  - Fallback: Hidden Mirror Elements     |    |  - Right before snapshot: commit computed   |
+--------------------+--------------------+    |    values back onto the real DOM element    |
                     |                         +----------------------+----------------------+
                     +----------------------+-------------------------+
                                            v
                  document.startViewTransition(() => update())
                  (Old snapshot captures seamless mid-flight styles)
                                            |
       +------------------------------------+--------------------------------+
       v                                    v                                v
::view-transition-group()       ::view-transition-image-pair()     Hidden Style Clone
  transform: translate()          transform: scale()                 Mirrors next style
  composite: "add" (delta->0)     composite: "add" (delta->1)        animation in bg
```

## Native Default vs. Cancel-and-Restart vs. Relative Additive Retargeting

| Dimension | Default `document.startViewTransition()` | Cancel & Restart from Mid-Flight | Relative Additive (`view-transitions-toolkit/retargetable`) |
| --- | --- | --- | --- |
| Behavior on mid-flight interruption | Immediately skips active transition to its final state before taking next snapshot | Cancels active animation and starts fresh from mid-flight point, killing velocity (sharp jarring turn) | Keeps prior animations running and stacks a destination-relative `composite: "add"` delta->0 animation |
| Position & size animation split | Single native group/image-pair animation per discrete transition | Manual recalculation of combined mid-flight transform | `transform: translate()` on `::view-transition-group()` + `transform: scale()` on `::view-transition-image-pair()` |
| Non-positional styles (`background-color`, `opacity`) | Snaps straight to previous end value before capturing next old snapshot | Prone to abrupt color/opacity jump on snapshot replacement | Lightweight hidden clone mirrors styles in background and commits computed values onto real element pre-snapshot |
| Mid-flight geometry sensing & portability | None needed (skips to final layout) | Repeated main-thread DOM rect reads on cancellation | `CSSPseudoElement#getBoxQuads()` where available, falling back to hidden mirror elements |

## Impact on Foundational Books (2026 Evidence)

- **[CONFIRMS] philosophy-design#modules-should-be-deep** (2026-12-20): Confirms Ousterhout's deep-module principle in modern frontend engineering (Dec 2026): `startRetargetableViewTransition()` exposes a tiny declarative interface (`elements`, `animation`, `update`) while hiding additive WAAPI composition, split pseudo-element transforms, `CSSPseudoElement#getBoxQuads()` fallback, and hidden style-clone commitment.
- **[CONFIRMS] philosophy-design#pull-complexity-downwards** (2026-12-20): Confirms pulling platform complexity downwards: after nearly three years of prototype refinement, moving retargeting mechanics into `view-transitions-toolkit/retargetable` relieves every application caller from re-implementing destination-relative delta math and browser-specific sensing fallbacks.
- **[UPDATES] legacy-code#sensing-and-separation** (2026-12-20): Extends Feathers' sensing-and-separation concept to browser rendering pipelines in 2026: when browsers lack direct mid-flight pseudo-element sensing (`CSSPseudoElement#getBoxQuads()`) or non-positional snapshot continuity, hidden mirror elements and background style clones act as decoupled sensing proxies committed only at the snapshot boundary.
- **[CONFIRMS] pragmatic-programmer#bend-or-break** (2026-12-20): Confirms PRAG's reversible-architecture advice: isolating a userland browser workaround behind a clean transition wrapper lets teams ship interruptible View Transitions today and seamlessly switch once browsers implement retargeting natively.
