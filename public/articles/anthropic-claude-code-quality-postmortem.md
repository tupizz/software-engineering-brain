# ART-10 · An update on recent Claude Code quality reports

> How three separate harness changes—default reasoning effort, a sticky idle-session thinking-cache bug, and a 25/100-word verbosity prompt—masqueraded as model degradation while the API remained untouched.

- **Author / Organization:** Anthropic Engineering · Anthropic
- **Published:** 2026-04-23
- **Track:** AI-Native Software Engineering
- **Original Source:** https://www.anthropic.com/research/april-23-postmortem
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/anthropic-claude-code-quality-postmortem
- **Verification Proof:** 10/10 independent Q&A · Ledger 13/16 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Diagnoses why Claude Code, Claude Agent SDK, and Claude Cowork users experienced widespread, inconsistent quality drops and faster quota drain across March–April 2026 even though the underlying Anthropic API and inference layer were completely unaffected—and establishes release-engineering controls to prevent harness regressions.
- **Target audience:** AI product engineers, coding-agent harness developers, LLM evaluation leads, platform reliability engineers, and technical leads shipping prompt-caching or reasoning-budget controls in production.
- **Central argument:** In agentic AI products, perceived 'model degradation' frequently originates in the product harness—default reasoning budgets, stateful context/cache management, and un-ablated system prompt instructions—not in model weights. Because staggered harness rollouts, divergent internal dogfooding builds, narrow eval suites, and cross-repository seams mask these bugs from standard testing, harnesses require the same release rigor as distributed infrastructure: public-build dogfooding, model-gated changes, per-model prompt ablations, multi-repo code review, soak periods, and gradual rollouts.
- **Progression:** The postmortem moves from high-level scope and timeline (confirming the API/inference layer was untouched across all three March–April incidents), through deep root-cause analyses of each regression (effort default stickiness, sticky idle-session thinking deletion causing amnesia + cache misses, and an un-gated verbosity prompt causing a 3% drop), to seven concrete organizational and tooling safeguards for future releases.

### How to Explain to Humans

Imagine drivers complaining their car engine got weaker over a month, while the engine itself never changed. Instead, three different workshop tweaks overlapped: one lowered the default gear for fuel economy and almost nobody switched it back; a second tried to clear old GPS routes after a 1-hour stop but accidentally wiped the driver's memory at every traffic light and ruined mileage; and a third told the co-pilot to speak in 25-word bursts, making navigation 3% worse across every model.

### How LLMs Should Operationalize This

Apply this postmortem as an operational defense checklist whenever modifying an agent harness: (1) distinguish model-layer vs. harness-layer regressions first; (2) treat intelligence defaults as sticky—default to high/xhigh intelligence rather than expecting users to opt up; (3) enforce prefix-immutability invariants on prompt-caching and context-pruning logic, explicitly testing stale >1h resumes and mid-tool-use interruptions; (4) gate model-specific prompt rules strictly to their target model and run line-by-line prompt ablations across broad per-model evals; (5) dogfood the exact public build and supply multi-repo context to automated code review.

## Core Principles

- **Staggered Harness Regressions Masquerade as Model Degradation:** When independent product-layer changes affect overlapping traffic slices on different schedules, users experience seemingly random, model-wide intelligence loss even when weights and API inference are untouched.
- **Defaults Dominate UX: Default to Higher Intelligence:** Even prominent startup notices, inline selectors, and power-user keywords fail to move most users off a lowered default; in high-stakes coding agents, default to high reasoning effort and let users opt down for trivial tasks.
- **Preserve Historical Prefix Immutability Under Prompt Caching:** Any context-pruning optimization that accidentally fires on every turn instead of once retroactively mutates the prompt prefix—simultaneously causing agent amnesia and continuous prompt-cache misses that accelerate quota burn.
- **Model-Gate and Line-Ablate Every System Prompt Edit:** Short, seemingly harmless prompt instructions (like word-count caps) can interact with other instructions to measurably degrade coding intelligence across multiple models unless gated to the target model and tested via broad per-model ablations.
- **Dogfood Exact Public Builds and Review Across Repo Seams:** Internal feature flags and experimental UI branches silently mask production-only bugs, while bugs spanning client harness, API headers, and extended thinking escape single-repo reviews unless reviewers receive full cross-repo context.

---

## 1. How Three Staggered Harness Regressions Looked Like Model Degradation

- **Original heading:** An update on recent Claude Code quality reports (Overview)
- **URL:** https://software-engineering-brain.vercel.app/articles/anthropic-claude-code-quality-postmortem#overlapping-harness-degradation

> **Plain idea:** Across March and April 2026, users reported that Claude felt noticeably worse—yet the API and model inference layer never changed. Three unrelated product-layer regressions hit overlapping slices of Claude Code, Claude Agent SDK, and Claude Cowork traffic on staggered dates, creating the illusion of broad, erratic model decay.

### Full Theory & Reasoning

On April 23, 2026, Anthropic Engineering published a candid postmortem addressing a month of user reports that Claude's responses had worsened. The first diagnostic boundary was architectural: Anthropic immediately confirmed that neither the Messages API nor the underlying inference layer had been affected, and reiterated that it never intentionally degrades models. Instead, every confirmed regression lived exclusively inside the agentic product layer—specifically **Claude Code**, the **Claude Agent SDK**, and **Claude Cowork**.

The investigation isolated three completely separate changes shipped across six weeks, all resolved by **April 20 (v2.1.116)**: (1) on **March 4**, changing Claude Code's default reasoning effort from `high` to `medium` (reverted **April 7**; impacted **Sonnet 4.6** and **Opus 4.6**); (2) on **March 26**, shipping a buggy idle-session optimization that repeatedly cleared prior thinking blocks on every turn (fixed **April 10**, **v2.1.101**; impacted **Sonnet 4.6** and **Opus 4.6**); and (3) on **April 16**, adding a system prompt verbosity cap that interacted with other prompt edits to reduce coding quality (reverted **April 20**; impacted **Sonnet 4.6**, **Opus 4.6**, and **Opus 4.7**).

Crucially, the timeline explains why diagnosis was so hard. Because each change affected a different slice of traffic (default-effort users, sessions resumed after >1h idle, and post-April 16 multi-model traffic) on a different schedule, the aggregate failure signature looked like broad, inconsistent degradation rather than a single crisp regression. Although Anthropic began investigating in **early March**, early reports were difficult to separate from normal background variance in user feedback, and neither internal dogfooding nor existing evaluation suites initially reproduced the bugs. To acknowledge the degraded experience, Anthropic reset usage limits for all subscribers on **April 23**.

### Principle & Rule

- **Triangulate Model Layer vs. Harness Layer First:** When users report fuzzy, inconsistent AI quality drops, audit every product-harness change (defaults, context pruning, system prompts, SDK flags) on a unified change-timeline before assuming model or inference drift. *(An AI coding product is a stack (model + inference + API + context manager + prompt + UI defaults); overlapping harness edits create noisy symptoms that look identical to stochastic model degradation from the user's seat.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Affected products: Claude Code, Claude Agent SDK, and Claude Cowork; the API and inference layer were immediately confirmed unaffected, and Anthropic never intentionally degrades models.
- All three issues resolved as of April 20 (v2.1.116): (1) Mar 4 default effort `high` -> `medium` (reverted Apr 7; Sonnet 4.6 & Opus 4.6); (2) Mar 26 idle >1h thinking-clear bug firing every turn (fixed Apr 10, v2.1.101; Sonnet 4.6 & Opus 4.6); (3) Apr 16 verbosity system prompt hurting coding quality in combination with other prompt changes (reverted Apr 20; Sonnet 4.6, Opus 4.6 & Opus 4.7).
- Staggered traffic slices and schedules made aggregate impact look like broad, inconsistent degradation; early March investigation struggled to distinguish from normal feedback variation, and neither internal usage nor evals initially reproduced the issues.
- As of April 23, Anthropic reset usage limits for all subscribers.

**What we infer for engineering:**
- Quality incident triage for agent products needs a single 'harness change log' correlating client versions, default parameters, server-side flags, and prompt SHA hashes against user feedback cohorts (idle resume vs. fresh session, default vs. overridden effort, model ID).
- Because user feedback naturally fluctuates with task difficulty, unsegmented sentiment averages hide severe cohort-specific regressions (such as stale >1h sessions) until segmented telemetry or reproducible `/feedback` traces surface them.

*The cohort-segmented harness triage runbook below is an original creation operationalizing Anthropic's three-incident timeline and diagnostic boundary.*

### Worked Example (Original Created Example): Agent Quality Incident Triage Matrix (API vs. Harness Cohorts)

- **Scenario:** Support and social channels report erratic 'the model got dumber and forgets what it was doing' complaints over two weeks, while raw API benchmarks look flat.
- **Implementation:** Split incident triage into two parallel checks: first verify raw API determinism/evals, then slice agent-harness telemetry by client version, effective effort parameter, session idle-gap bucket, and exact system prompt hash.

```text
QUALITY DEGRADATION TRIAGE (RUN IN ORDER):
1. Layer Isolation : Replay 50 failing user traces directly against raw Messages API
   -> Raw API passes, Harness fails => Confirmed Harness/SDK Regression
2. Change Timeline : Diff last 30 days of {default_params, context_pruning_flags, prompt_sha}
3. Cohort Slicing  : Group /feedback reports + cache-hit rate + token burn by:
   - effective_effort (default vs user-overridden)
   - session_idle_age (<15m vs >60m resumed sessions)
   - model_id x system_prompt_sha (catch un-gated prompt leakage)
4. Containment     : Revert suspect harness change immediately; issue user make-good if quota burned.
```

- **Outcome:** Isolates overlapping cohort-specific harness regressions in hours instead of chasing phantom inference drift for weeks.

### How to Apply Step by Step

1. Maintain an immutable release ledger tagging every agent session with `{client_version, model_id, effective_effort, prompt_sha, active_experiments}`.
2. On quality complaints, immediately run a raw-API vs. full-harness differential replay to isolate inference vs. product-layer regressions.
3. Segment user feedback and token/cache metrics by session lifecycle state (fresh vs. resumed after >1h idle) and configuration cohort (default vs. custom).
4. Correlate complaints against overlapping harness rollouts within a rolling 30-day window so two staggered regressions are not mistaken for one noisy model issue.

- **Where to use:** Any production AI product combining a foundation-model API with client/SDK orchestration, prompt templates, caching headers, and configurable reasoning budgets.
- **When NOT to use:** Stateless single-turn API wrappers with no system prompt management, no effort defaults, and no client-side history/cache manipulation.
- **Verification check:** Confirm that given any single user `/feedback` session ID, an engineer can reconstruct the exact effective prompt SHA, effort parameter, active experiment flags, and API headers sent on every turn.

### Trade-Offs

- **Ship multiple harness optimizations in overlapping weeks vs. serialize risky changes with soak windows?** Overlapping rollouts maximize short-term feature velocity, but destroy causal attribution when quality dips—turning three isolated bugs into a month-long 'model degradation' perception crisis.
- **Wait for internal eval reproduction vs. escalate on clustered reproducible user reports?** Waiting for internal evals prevents false alarms from subjective complaints, but fails completely when the bug lives outside the eval surface (such as stale >1h CLI sessions or default-UX choices).

### Common Mistakes & Anti-Patterns

- Dismissing user quality reports because raw API benchmarks and inference telemetry are green—ignoring the thick agent harness sitting between model and user.
- Treating SDK/CLI prompt edits, caching flags, and default parameters as low-risk product tweaks exempt from unified release timelines and incident correlation.

### Knowledge Connections

- **[confirms] ai-engineering** (ai-architecture-user-feedback): Confirms AIE Ch. 10: user feedback loops and full-stack observability across the application harness—not just model-endpoint health—are indispensable for detecting real-world degradation.
- **[confirms] pragmatic-programmer** (the-basic-tools): Echoes PRAG's 'don't assume, prove it' debugging discipline: isolating the untouched API from the mutated harness stack is classic binary search across system layers.

---

## 2. Test-Time-Compute Tradeoffs and the Iron Law of Default Stickiness

- **Original heading:** A change to Claude Code's default reasoning effort
- **URL:** https://software-engineering-brain.vercel.app/articles/anthropic-claude-code-quality-postmortem#effort-default-stickiness

> **Plain idea:** Lowering Claude Code's default reasoning effort from `high` to `medium` cured occasional UI-freezing thinking pauses in internal tests, but backfired in production: most users never changed the default even after prominent UI prompts, leaving them with visibly less intelligent coding output until Anthropic reverted to `xhigh`/`high` defaults.

### Full Theory & Reasoning

When Anthropic released **Opus 4.6** in Claude Code in **February**, the product defaulted reasoning effort to `high`. Early feedback surfaced an unpleasant tail-latency failure mode: Opus 4.6 in `high` mode would occasionally think for so long that the UI appeared frozen, consuming disproportionate latency and tokens for affected users. Underlying this is the test-time-compute scaling curve: in general, longer thinking produces higher-quality output, while effort levels let users trade intelligence against latency and usage-limit consumption. Anthropic calibrates discrete points along that curve (`low`, `medium`, `high`, `max` for Opus 4.6; adding `xhigh` for Opus 4.7), sets a product-layer default sent to the **Messages API** via the `effort` parameter, and exposes overrides via `/effort`.

Inspecting Anthropic's internal autonomous agentic coding evaluation chart (`Agentic coding performance by effort level`) makes the tradeoff concrete: **Opus 4.7** strictly outperforms **Opus 4.6** at every token budget, and both curves rise monotonically with concave diminishing returns—on Opus 4.7, moving from `low` (~33k tokens, ~51%) through `medium` (~44k, ~57%) and `high` (~73k, ~65%) to `xhigh` (~106k, ~71%) delivers steady gains, whereas jumping from `xhigh` to `max` (~210k tokens, ~75%) roughly doubles token spend for a small incremental lift. For Opus 4.6, internal evals suggested `medium` (~52k tokens, ~48–49%) achieved only slightly lower intelligence than `high` (~82k tokens, ~54–55%) with significantly lower latency, no extreme tail pauses, and stretched usage limits. On **March 4**, Anthropic switched Claude Code's default from `high` to `medium` (affecting **Sonnet 4.6** and **Opus 4.6**) and explained the rationale via an in-product dialog.

The product lesson was stark: **defaults overpower discoverability UI**. Almost immediately after March 4, users reported that Claude Code felt less intelligent. Anthropic iterated aggressively on visibility—shipping startup notices, an inline effort selector, and bringing back `ultrathink`—yet **most users stayed on the `medium` default**. Real-world developers overwhelmingly told Anthropic they preferred defaulting to higher intelligence and explicitly opting down into lower effort for simple tasks, rather than silently losing capability on hard coding work. On **April 7**, Anthropic reversed the change: all users now default to **`xhigh`** effort for **Opus 4.7** and **`high`** effort for all other models.

### Principle & Rule

- **Fix Tail Latency Without Downgrading Baseline Intelligence:** Set default reasoning effort at the high-capability knee of the test-time-compute curve (e.g., `xhigh`/`high`) and solve perceived UI freezes with streaming progress UX and opt-down controls, not silent default downgrades. *(Users rarely reconfigure defaults even when prompted repeatedly, and they attribute reduced capability to model decline rather than checking a hidden or unadjusted effort knob.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Opus 4.6 launched in Claude Code in February with default reasoning effort `high`, causing occasional long thinking times where the UI appeared frozen with disproportionate latency and token usage.
- Effort levels pick points along the test-time-compute curve sent to the Messages API as the `effort` parameter, with other options available via `/effort`.
- Internal autonomous agentic coding evaluation chart plots Score (%) vs Total tokens (0–200k+) for Opus 4.6 (`low`, `medium`, `high`, `max`) and Opus 4.7 (`low`, `medium`, `high`, `xhigh`, `max`).
- On March 4, default changed from `high` to `medium` (impacting Sonnet 4.6 and Opus 4.6) with an in-product rationale dialog; despite shipping startup notices, an inline effort selector, and bringing back `ultrathink`, most users retained the `medium` default.
- Reversed on April 7: all users now default to `xhigh` effort for Opus 4.7 and `high` effort for all other models.

**What we infer for engineering:**
- Because average eval deltas ('slightly lower intelligence on the majority of tasks') smooth over hard-task cliffs, lowering default effort disproportionately hurts the hardest 10–20% of engineering problems—exactly the sessions users remember and complain about.
- Separating the 'knee of the curve' (`xhigh` on Opus 4.7) from the extreme tail (`max`, ~2x tokens for small marginal score gain) gives a principled heuristic for choosing model-specific effort defaults.

*The model-calibrated default-effort policy below is an original creation codifying Anthropic's April 7 decision rule and tail-latency mitigation.*

### Worked Example (Original Created Example): Model-Calibrated Effort Policy with Non-Degrading Tail-Latency UX

- **Scenario:** Your coding-agent CLI ships two frontier models with different test-time-compute curves and receives occasional reports of 90-second 'frozen' thinking pauses.
- **Implementation:** Pin each model's default effort to the high-intelligence knee of its curve (`xhigh` for Opus 4.7, `high` for Opus 4.6/Sonnet 4.6), stream live thinking-activity heartbeats + elapsed timer to eliminate perceived freezes, and offer explicit one-command opt-down (`/effort medium`) for trivial edits.

```text
const EFFORT_DEFAULTS = {
  'claude-opus-4-7': 'xhigh',   // Knee of curve (~106k tok vs ~210k at max)
  'claude-opus-4-6': 'high',    // Avoids medium intelligence drop
  'claude-sonnet-4-6': 'high',
};
// Never lower default effort globally to hide UI freezes.
// Instead: render live thinking status + elapsed seconds + easy cancel/opt-down:
//   "Thinking (xhigh, 18s)... press Ctrl+C or run `/effort medium` for quick edits"
```

- **Outcome:** Preserves peak coding intelligence for default-sticky users while eliminating 'frozen UI' confusion and keeping `max` opt-in for extreme token budgets.

### How to Apply Step by Step

1. Plot Score (%) vs. Total Tokens across all effort levels separately for each model family before selecting a product default.
2. Choose the default at the high-intelligence knee (where marginal score gain per token is still strong), never below it for primary coding workflows.
3. Solve tail-latency UX directly (live thinking indicator, elapsed timer, interruptibility) instead of downgrading reasoning effort for all users.
4. Track what percentage of active users ever override defaults—assume >80% stickiness when projecting the blast radius of any default change.

- **Where to use:** Coding agents, deep-research assistants, and complex reasoning products exposing test-time-compute effort or thinking-budget sliders.
- **When NOT to use:** Ultra-low-latency autocomplete (sub-200ms tab completion) or cheap classification/routing endpoints where speed strictly dominates deep reasoning.
- **Verification check:** Verify that hard-task eval cohorts (top-quartile difficulty) show zero regression under the chosen default effort and that long thinking turns emit visible UI progress within 2 seconds.

### Trade-Offs

- **Default to `high`/`xhigh` (opt-down for simple tasks) vs. default to `medium` (opt-up for hard tasks)?** Defaulting high uses more tokens and adds latency on trivial prompts, but protects trust on complex coding tasks where users cannot easily tell whether a mediocre answer came from a weaker model or a lowered effort setting.
- **Set Opus 4.7 default to `xhigh` vs. `max`?** Anthropic's curve shows `xhigh` captures nearly all of Opus 4.7's coding performance at roughly half the token consumption of `max`, avoiding severe latency and quota burn while preserving high intelligence.

### Common Mistakes & Anti-Patterns

- Assuming a startup banner, in-product dialog, or inline toggle will cause most users to undo an undesirable default downgrade.
- Using average benchmark scores across mostly easy tasks to justify lowering reasoning effort without checking hard-task failure rates.

### Knowledge Connections

- **[updates] ai-engineering** (inference-optimization): Updates AIE Ch. 9 with 2026 empirical test-time-compute curves showing that latency optimizations via lowered reasoning defaults fail UX expectations due to default stickiness.
- **[confirms] philosophy-design** (pull-complexity-downwards): Confirms Ousterhout's principle: forcing users to constantly micromanage `/effort` or `ultrathink` pushes product calibration complexity onto users instead of choosing the right default.

---

## 3. The Sticky Idle-Session Thinking Bug: Reasoning Amnesia, Cache-Miss Drain, and Cross-Repo Blind Spots

- **Original heading:** A caching optimization that dropped prior reasoning
- **URL:** https://software-engineering-brain.vercel.app/articles/anthropic-claude-code-quality-postmortem#sticky-idle-thinking-cache-bug

> **Plain idea:** An optimization meant to prune old thinking blocks once when resuming a session idle for over an hour accidentally kept firing on every subsequent turn—simultaneously giving Claude turn-by-turn amnesia and breaking prompt caching on every request, draining user usage limits faster while evading tests and internal dogfooding for over a week.

### Full Theory & Reasoning

In normal Claude Code sessions, prior extended-thinking blocks remain in conversation history so that on every subsequent turn Claude sees *why* it made earlier edits and tool calls. Meanwhile, prompt caching stores input-token prefixes across back-to-back API requests, then evicts them after a period of inactivity. On **March 26**, Anthropic shipped an efficiency optimization targeting **Sonnet 4.6** and **Opus 4.6**: if a session had been idle for **more than an hour**, resuming would already suffer a cache miss anyway, so Claude Code could clear old thinking sections *once* to prune unnecessary messages, reduce uncached input tokens, and lower both **resume latency** and **users' resumption cost**—using the **`clear_thinking_20251015` API header** with **`keep:1`**—and then resume sending full reasoning history on every turn thereafter.

A state-management bug turned that one-shot prune into a sticky per-turn flag. Once a session crossed the >1h idle threshold, every subsequent request for the remainder of that process kept instructing the API to retain only the single most recent thinking block and drop everything before it. As shown in Anthropic's `Resume after idle: intended vs actual` diagram, Turn 4 (resume) behaved identically in both paths, but on **Turn 5** the bug retroactively dropped Turn 4's thinking block, and on **Turn 6** it dropped both Turn 4's and Turn 5's thinking blocks. Worse, this compounded interactively: if a user sent a follow-up message while Claude was in the middle of a tool use, that started a new turn under the broken flag—dropping **even the reasoning from the current turn**. Claude kept executing without knowing why it had taken prior steps, manifesting as forgetfulness, repetition, and bizarre tool choices. Simultaneously, retroactively deleting prior thinking blocks mutated the historical prompt prefix on *every* turn, guaranteeing continuous **prompt cache misses** and driving separate user reports of **usage limits draining faster than expected**.

Equally revealing is *why* the bug survived so long before being fixed on **April 10 in v2.1.101**. It lived at a three-way architectural seam—the intersection of **Claude Code's context management**, the **Anthropic API**, and **extended thinking**—and only triggered in a stale-session corner case (>1h idle). It slipped past multiple human and automated code reviews, unit tests, end-to-end tests, automated verification, and dogfooding. Reproduction was doubly masked by two unrelated experiments: (1) an **internal-only server-side experiment related to message queuing**, and (2) an **orthogonal change in how thinking is displayed** that suppressed the bug in most CLI sessions, hiding it even when staff tested external builds. Consequently, isolating and confirming root cause took **over a week**. When Anthropic later back-tested its **Code Review** tool against the offending PRs, **Opus 4.7 found the bug when given the additional repositories needed for full cross-repo context**, whereas **Opus 4.6 did not**—prompting Anthropic to land multi-repository context support in Code Review.

### Principle & Rule

- **Treat Prompt-Cache Prefix Stability as a Stateful Invariant:** Any one-shot context-pruning header or flag (such as idle-resume `keep:1`) must be explicitly cleared after a single transition and verified across multi-turn post-idle sequences, mid-tool-use interruptions, and prompt-cache-hit assertions. *(Prompt caching relies on append-only prefix immutability; a sticky pruning flag silently breaks both model continuity (amnesia) and cost/quota economics (every turn becomes a full cache miss).)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- March 26 optimization aimed to clear old thinking sections once when resuming sessions idle >1 hour (already evicted from prompt cache) to prune unnecessary messages, reduce uncached input tokens, and lower resume latency and resumption cost via API header `clear_thinking_20251015` with `keep:1`, then resume full reasoning history; affected Sonnet 4.6 and Opus 4.6.
- Bug kept clearing thinking on every turn after crossing the idle threshold once; sending a follow-up message mid-tool-use started a new turn under the broken flag and dropped even current-turn reasoning, causing forgetfulness, repetition, and odd tool choices.
- Continuously dropping thinking blocks caused cache misses on subsequent requests, believed to drive separate reports of usage limits draining faster than expected.
- Diagram (`Resume after idle: intended vs actual`) compares Turn 2–6 across `idle > 1h`: Turn 4 resume matches in both, while Actual wrongly drops Turn 4 thinking on Turn 5 and Turn 4+5 thinking on Turn 6.
- Passed multiple human/automated code reviews, unit tests, E2E tests, automated verification, and dogfooding; masked by two unrelated experiments (internal-only server-side message queuing + orthogonal thinking-display change suppressing bug in most CLI sessions even on external builds); sat at intersection of context management, API, and extended thinking; took >1 week to isolate; fixed April 10 in v2.1.101.
- Back-testing Code Review against offending PRs: with additional repositories provided for complete context, Opus 4.7 found the bug while Opus 4.6 did not; Anthropic is landing multi-repo context support for Code Review.

**What we infer for engineering:**
- Multi-turn LLM integration tests rarely simulate wall-clock idle gaps (`t + 65m` followed by 3 active turns and a mid-tool-use user interrupt), leaving stateful cache-transition bugs completely invisible to standard happy-path E2E suites.
- Monitoring prompt-cache hit-rate distribution specifically on *resumed sessions* (`turn_after_resume >= 2`) would have raised an immediate quantitative anomaly on March 26—long before subjective amnesia complaints accumulated.

*The state-transition test harness below is an original creation showing how to catch sticky idle-prune bugs and mid-tool-use prefix mutations before shipping.*

### Worked Example (Original Created Example): Multi-Turn Post-Idle Prefix-Immutability & Cache-Hit Regression Test

- **Scenario:** You are shipping an idle-session pruning header (`clear_thinking_20251015`, `keep:1`) intended to fire once after >60 minutes of inactivity.
- **Implementation:** Drive a fake-clock 6-turn harness (Turns 1–3 active → advance clock +65m → Turn 4 resume → Turn 5 mid-tool-use follow-up → Turn 6 active) asserting exact header emission on Turn 4 ONLY, zero header emission on Turns 5–6, preserved thinking blocks on Turns 4–6, and strictly growing cached prefixes.

```text
// Fake-clock multi-turn invariant test (catches sticky idle-prune bug)
test('idle >1h prune fires ONCE and never mutates post-resume prefix', async () => {
  const clock = new FakeClock(0);
  const session = createAgentSession({ clock, idleThresholdMs: 3600_000 });
  await session.send('turn 2'); await session.send('turn 3');

  clock.advance(65 * 60_000); // Cross >1h idle threshold
  const req4 = await session.send('turn 4 resume');
  expect(req4.headers['clear_thinking_20251015']).toEqual({ keep: 1 }); // One-shot OK

  // Edge case: user follow-up while tool call is in flight
  const req5 = await session.sendMidToolFollowUp('turn 5 interrupt');
  const req6 = await session.send('turn 6');
  expect(req5.headers['clear_thinking_20251015']).toBeUndefined();     // Must reset!
  expect(req6.headers['clear_thinking_20251015']).toBeUndefined();
  expect(req6.thinkingBlocksSent).toEqual(['t4', 't5', 't6']);         // No amnesia
  expect(isExactPrefix(req5.serializedPrompt, req6.serializedPrompt)).toBe(true); // Cache hit!
});
```

- **Outcome:** Deterministically fails on any sticky-flag implementation, preventing both reasoning amnesia and cache-miss quota burn before merge.

### How to Apply Step by Step

1. Model idle-resume pruning as a one-shot edge-triggered state transition (consumed immediately upon request dispatch), never a level-triggered boolean that stays true for the process lifetime.
2. Write fake-clock multi-turn E2E tests spanning at least 3 turns *after* an idle gap (>60m), explicitly including mid-tool-use user interruptions.
3. Assert byte-identical prompt-prefix continuity (`isExactPrefix(turnN, turnN+1)`) in CI for every turn that is supposed to hit the prompt cache.
4. Alert on post-resume cache-hit rate drops (`turn >= 2` after idle) and supply cross-repository context (client harness + API spec/server) to automated code review.

- **Where to use:** Any stateful LLM agent harness combining prompt caching with extended thinking, history compaction, or idle-session context pruning.
- **When NOT to use:** Stateless single-turn API calls or non-cached prompts where prefix stability across turns has no cost or reasoning effect.
- **Verification check:** Inspect captured API requests on Turn 4 (resume), Turn 5 (mid-tool interrupt), and Turn 6: confirm `keep:1` appears strictly on Turn 4 and prompt-cache read tokens jump cleanly on Turns 5 and 6.

### Trade-Offs

- **Prune old thinking on >1h idle resume vs. preserve full reasoning history always?** One-shot pruning after cache eviction saves uncached input tokens and resume latency, but introduces stateful cross-seam complexity where a single flag-reset bug destroys both cache hits and reasoning continuity.
- **Single-repo PR review vs. multi-repository context in AI Code Review?** Multi-repo review adds indexing and context cost, yet Anthropic's own back-test proved it was the decisive difference allowing Opus 4.7 to catch a cross-seam client/API bug that slipped past human and single-repo reviews.

### Common Mistakes & Anti-Patterns

- Testing context-pruning logic only on Turn 1 of resume without verifying Turns N+1 and N+2 (the exact turns where sticky flags mutate prefixes and break caching).
- Validating external builds only inside internal environments running divergent server-side experiments (such as internal message-queuing or UI display flags) that silently mask production bugs.

### Knowledge Connections

- **[updates] ai-engineering** (inference-optimization): Extends AIE Ch. 9 prompt-caching guidance with a concrete production failure mode: a sticky thinking-prune header invalidated prefixes every turn, turning an optimization into continuous cache misses and quota drain.
- **[confirms] philosophy-design** (information-hiding-and-leakage): Confirms Ousterhout's warning on cross-module leakage: implicit coupling across client context state, API headers, and extended thinking defeated local reviews until multi-repo context exposed the full contract.
- **[confirms] legacy-code** (characterization-tests): Reinforces Feathers' focus on behavioral characterization across seams: unit tests passed while the end-to-end stateful interaction across idle gaps broke.

---

## 4. How a 25/100-Word Verbosity Cap Cost 3% Coding Quality Across Models

- **Original heading:** A system prompt change to reduce verbosity
- **URL:** https://software-engineering-brain.vercel.app/articles/anthropic-claude-code-quality-postmortem#verbosity-prompt-ablation-regression

> **Plain idea:** While tuning Claude Code to tame Opus 4.7's natural verbosity, Anthropic added a tight word-count limit to the system prompt (`≤25 words` between tool calls, `≤100 words` for final answers). Narrow pre-launch evals missed the damage, but line-by-line ablations on a broader suite exposed a 3% quality drop on both Opus 4.6 and Opus 4.7—plus accidental leakage onto Sonnet 4.6.

### Full Theory & Reasoning

Every frontier model ships with distinct behavioral quirks that require pre-release harness calibration. For **Claude Opus 4.7**, Anthropic noted at launch that it tends to be noticeably more verbose than its predecessor: that extra elaboration helps it solve harder problems, but increases output-token volume. Starting several weeks before launch, Anthropic tuned Claude Code using three distinct levers: **model training**, **prompting**, and **improving thinking UX in the product**.

One specific system-prompt addition shipped alongside **Opus 4.7 on April 16**—interacting with other concurrent prompt changes—had an outsized negative effect on coding intelligence: `“Length limits: keep text between tool calls to ≤25 words. Keep final responses to ≤100 words unless the task requires more detail.”` Even though the team ran multiple weeks of internal testing and saw zero regressions in its initial evaluation set, the instruction was neither sufficiently ablated against a broader benchmark suite nor gated exclusively to Opus 4.7—so it impacted **Sonnet 4.6**, **Opus 4.6**, and **Opus 4.7** simultaneously.

During the postmortem investigation, Anthropic performed systematic **prompt ablations**—removing individual lines from the system prompt to measure each line's isolated contribution—across a **broader set of evaluations**. One evaluation revealed a concrete **3% drop for both Opus 4.6 and Opus 4.7**. Anthropic immediately reverted the prompt in the **April 20 release (v2.1.116)**. The failure illustrates a non-obvious property of agentic coding models: aggressively constraining inter-tool-call prose and final explanation length does not merely trim cosmetic chatter—it interacts with other prompt constraints and impairs task reasoning and coding execution.

### Principle & Rule

- **Treat System Prompt Lines as Model-Gated Code Under Ablation:** Never ship global style or length constraints across all models without gating model-specific workarounds to their target model ID and running line-by-line ablation evals across a broad benchmark suite. *(Prompt instructions interact non-linearly with reasoning style and other prompt rules; a rule meant to curb one model's verbosity can silently tax coding accuracy by several percentage points across the entire model fleet.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Opus 4.7 tends to be quite verbose relative to its predecessor—making it smarter on hard problems while producing more output tokens.
- Three verbosity levers used before launch: model training, prompting, and improving thinking UX in the product.
- Exact offending system prompt instruction shipped April 16: 'Length limits: keep text between tool calls to ≤25 words. Keep final responses to ≤100 words unless the task requires more detail.'
- In combination with other prompt changes, it hurt coding quality across Sonnet 4.6, Opus 4.6, and Opus 4.7 despite multiple weeks of internal testing with no regressions in the initial eval set.
- Line-by-line prompt ablations on a broader eval suite uncovered a 3% drop for both Opus 4.6 and Opus 4.7; immediately reverted in the April 20 release.

**What we infer for engineering:**
- Solving verbosity at the UX layer (collapsible/streaming summaries or compact diff rendering) is structurally safer than hard word-count caps in the system prompt because UI presentation cannot interfere with the model's token-generation trajectory.
- Bundling multiple system prompt edits into one launch PR obscures which individual sentence caused a regression; atomic per-rule prompt diffs with automated leave-one-out ablation are essential once a harness prompt grows complex.

*The model-gated prompt registry and leave-one-out ablation matrix below are original creations operationalizing Anthropic's April 20 findings and CLAUDE.md model-gating rule.*

### Worked Example (Original Created Example): Model-Gated System Prompt Registry with Automated Line-Ablation CI

- **Scenario:** You want to trim output verbosity for a newly launched model (`opus-4.7`) without silently degrading older models (`opus-4.6`, `sonnet-4.6`) or shipping unmeasured prompt interactions.
- **Implementation:** Store prompt directives as versioned structured rules with explicit `targetModels` allowlists (forbidding un-gated model workarounds), and run a CI ablation job that evaluates `baseline`, `candidate`, and `candidate - rule_i` across the broad per-model coding suite.

```text
PROMPT_RULES:
  - id: opus47_concise_formatting
    targetModels: ["claude-opus-4-7"]   # Enforced by CLAUDE.md & linter: NEVER wildcard!
    preferredLever: "ui_collapse"       # Prefer UX over hard word-count caps
    text: "..."

CI ABLATION MATRIX (FAIL PR IF ANY MODEL DROPS > 0.5%):
  Variant                       | Sonnet 4.6 | Opus 4.6 | Opus 4.7
  ------------------------------+------------+----------+---------
  baseline                      |   68.4%    |  61.8%   |  71.2%
  + length_limit_25_100 (bug)   |   66.9%    |  58.8%   |  68.2%  <-- -3.0% FAIL!
  - length_limit_25_100 (ablat) |   68.4%    |  61.8%   |  71.2%  <-- Culprit isolated
```

- **Outcome:** Blocks un-gated cross-model leakage at lint time and isolates the exact offending prompt sentence via per-model ablation before shipping.

### How to Apply Step by Step

1. Prefer UX-layer presentation controls (collapsible tool narration, structured diff folding) over hard word-count limits inside the system prompt when managing model verbosity.
2. Require every model-specific prompt rule to carry an explicit `targetModels` gate (codified in `CLAUDE.md` and enforced by automated review).
3. Run a broad per-model evaluation suite on every system prompt diff—never rely solely on a narrow smoke suite or single-model spot check.
4. When shipping multi-line prompt updates or diagnosing a dip, run leave-one-out line ablations to isolate interaction effects.

- **Where to use:** Multi-model agent harnesses, IDE assistants, and production LLM applications where shared system prompts evolve alongside new model releases.
- **When NOT to use:** Strict structured-output extraction tasks (JSON schema compliance) where concise output format is an objective schema constraint rather than an open-ended reasoning budget.
- **Verification check:** Confirm that every PR touching the system prompt attaches per-model broad-eval deltas and verifies zero un-gated directives targeting a single model's quirk.

### Trade-Offs

- **Control verbosity via system prompt word limits vs. product UX / model training?** Prompt word caps are instant to ship and cut output tokens immediately, but carry hidden intelligence-regression risk (-3% here); UI folding preserves model reasoning untouched while model training aligns conciseness cleanly at higher engineering cost.
- **Shared single system prompt across models vs. model-gated prompt modules?** A single shared prompt looks simpler to maintain, but silently leaks workarounds tailored to one model's quirks (like Opus 4.7 verbosity) onto every older model in production (Sonnet 4.6, Opus 4.6).

### Common Mistakes & Anti-Patterns

- Adding hard word-count limits (`≤25 words`) between agent tool calls without broad-suite ablation testing across every served model.
- Shipping a workaround for a new model's behavioral quirk globally in the shared system prompt without gating it to that model ID.

### Knowledge Connections

- **[updates] ai-engineering** (prompt-engineering): Updates AIE Ch. 5 with 2026 empirical evidence that concise-output prompt constraints can silently cause a 3% coding-eval drop through prompt interactions, demanding line-level ablation and model-gating.
- **[confirms] ai-engineering** (evaluation-methodology): Confirms AIE Ch. 3: narrow eval sets miss subtle prompt-induced regressions; only broader multi-model evaluation suites combined with controlled ablations surface them reliably.

---

## 5. Release Governance for AI Agent Harnesses: Public-Build Dogfooding, Soak Periods, and Transparent Feedback Loops

- **Original heading:** Going forward
- **URL:** https://software-engineering-brain.vercel.app/articles/anthropic-claude-code-quality-postmortem#harness-release-governance

> **Plain idea:** Preventing silent harness regressions requires changing how agent products are built, dogfooded, reviewed, and rolled out: staff must run the exact public build, every prompt edit needs broad per-model evals and model-gating, intelligence-tradeoff changes need soak periods and gradual rollouts, and external `/feedback` traces plus transparent engineering channels close the loop.

### Full Theory & Reasoning

The final section of Anthropic's postmortem translates the three root causes into a seven-part operational blueprint for shipping AI coding harnesses reliably. First, **public-build dogfooding parity**: because internal-only server-side experiments (message queuing) and experimental UI builds masked the idle-thinking bug from Anthropic engineers, a **larger share of internal staff will use the exact public build of Claude Code** rather than bleeding-edge internal builds. Second, **multi-repository Code Review**: building on the back-test where Opus 4.7 caught the cross-seam bug once given complete cross-repo context, Anthropic is improving its internal Code Review tool with multi-repo context and shipping that improved version to customers.

Third, **prompt-change engineering controls**: Anthropic will run a **broad suite of per-model evals for every system prompt change** to Claude Code, continue running **line-by-line ablations** to quantify each sentence's effect, and deploy **new tooling to make prompt changes easier to review and audit**. Fourth, **explicit model-gating codified in `CLAUDE.md`**: Anthropic added guidance directly to its repository's `CLAUDE.md` so engineers (and coding agents working on Claude Code itself) gate model-specific adjustments strictly to the specific model they target. Fifth, **intelligence-tradeoff release discipline**: any change that could trade off against intelligence will now require **soak periods**, a **broader eval suite**, and **gradual rollouts** so regressions are caught on a small slice before hitting the entire fleet.

Sixth and seventh, Anthropic upgrades its external trust and diagnostic loop: it created **`@ClaudeDevs` on X** (mirrored in **centralized threads on GitHub**) to explain product decisions and underlying reasoning in depth rather than relying on brief dialogs, and explicitly credited users who submitted **`/feedback`** traces or posted concrete, reproducible examples online as the decisive catalyst that allowed the team to pinpoint and fix all three bugs—paired with resetting subscriber usage limits on April 23.

### Principle & Rule

- **Apply Distributed-Systems Release Hygiene to AI Harnesses:** Ship every agent-harness change through public-build dogfooding, model-gated config, per-model prompt ablations, multi-repo review, soak periods, gradual rollouts, and structured user-trace feedback. *(Every single one of the three regressions bypassed traditional unit/E2E gates; only defense-in-depth across evals, dogfooding parity, staged rollouts, and reproducible external telemetry closes the gap.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Larger share of internal staff will use the exact public build of Claude Code (instead of internal feature-testing builds).
- Improving internal Code Review tool (multi-repository context) and shipping this improved version to customers.
- Tighter system prompt controls: broad suite of per-model evals for every system prompt change, continued line-by-line ablations, and new tooling making prompt changes easier to review and audit.
- Added guidance to `CLAUDE.md` ensuring model-specific changes are gated to the specific model they target.
- For any change that could trade off against intelligence: add soak periods, a broader eval suite, and gradual rollouts.
- Created `@ClaudeDevs` on X to explain product decisions and reasoning in depth, mirrored in centralized GitHub threads.
- Users who used `/feedback` or posted specific, reproducible examples online ultimately enabled identifying and fixing the issues; usage limits reset for all subscribers on April 23.

**What we infer for engineering:**
- Putting the model-gating rule directly into `CLAUDE.md` reflects an AI-native engineering reality: when AI coding agents themselves author PRs inside the harness repo, architectural guardrails must live in agent-readable repo instructions as well as CI linters.
- A structured in-product `/feedback` command that attaches sanitized session state (turn timeline, cache-hit stats, active flags, effective prompt hash) turns vague social-media complaints into reproducible bug reports.

*The 7-gate harness release pipeline below is an original creation synthesizing all seven commitments from Anthropic's 'Going forward' section.*

### Worked Example (Original Created Example): 7-Gate Agent Harness Release Pipeline

- **Scenario:** Your team ships weekly updates to an AI coding CLI covering prompts, caching headers, and default parameters across three model families.
- **Implementation:** Wire seven automated and organizational gates into every harness release so no intelligence-affecting change reaches 100% of users without model-gating, ablation proof, multi-repo review, public-build dogfooding, and staged soak.

```text
HARNESS RELEASE PIPELINE (ALL 7 GATES REQUIRED):
[1] CLAUDE.md + Lint  : Model-specific prompt/config edits MUST carry explicit model_id gate
[2] Prompt Audit Diff : Human-readable prompt diff tool + line-by-line ablation report
[3] Broad Per-Model   : Run full eval suite across EVERY served model (not target model only)
[4] Multi-Repo Review : Run AI Code Review with client + API + backend repos attached
[5] Public Dogfooding : >=40% of internal staff run exact public build (zero hidden flags)
[6] Staged Soak       : 5% -> 25% -> 100% rollout with 48-72h soak on intelligence tradeoffs
[7] Open Feedback Loop: In-product `/feedback` trace capture + public decision changelog
```

- **Outcome:** Catches cross-model prompt drops, sticky state bugs, and unpopular default shifts while blast radius is tiny—and gives users clear engineering context when tradeoffs change.

### How to Apply Step by Step

1. Split internal dogfooding into two explicit rings: an experimental ring for early features and a mandatory public-build ring (identical flags and binaries to external customers).
2. Encode model-gating rules in `CLAUDE.md` (and CI lint checks) so neither humans nor coding agents accidentally apply single-model workarounds globally.
3. Gate every system prompt diff behind broad per-model evals, line-by-line ablations, and dedicated prompt-audit review tooling.
4. Require soak periods and gradual rollouts (canary -> partial -> GA) for any change touching reasoning effort, caching headers, context pruning, or system prompts, and publish decision rationales in a dedicated developer channel.

- **Where to use:** Any engineering team operating a production AI coding agent, SDK, or multi-model assistant with frequent prompt and orchestration releases.
- **When NOT to use:** Early internal prototypes with a handful of test users where multi-day soak periods and multi-ring dogfooding add bureaucracy without production blast radius.
- **Verification check:** Audit the last 5 harness PRs and confirm: (a) >=1 ring of internal users ran the exact public build, (b) prompt diffs included per-model broad-eval scores, and (c) model-specific tweaks were gated by model ID.

### Trade-Offs

- **Fast weekly harness shipping vs. mandatory soak periods + broad per-model ablations?** Soak periods and full-fleet ablations slow down prompt and default tweaks by days and raise CI eval compute cost, but prevent month-long trust erosion and costly subscriber quota resets.
- **Internal dogfooding on bleeding-edge builds vs. enforcing a large public-build dogfooding cohort?** Bleeding-edge dogfooding accelerates feedback on unreleased features, but silently blinds the team to production-only bugs whenever internal server/UI experiments alter execution paths.

### Common Mistakes & Anti-Patterns

- Letting 100% of internal staff run experimental flag-heavy builds so nobody inside the company experiences the actual customer binary.
- Treating negative social-media or `/feedback` quality reports as 'vibes' when evals are green, instead of capturing reproducible session traces.

### Knowledge Connections

- **[confirms] ai-engineering** (evaluate-ai-systems): Confirms AIE Ch. 4: production AI quality cannot rely on offline evals alone—it requires combining broad offline suites, canary rollouts, shadow/soak phases, and real user feedback.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Maps directly to FSA2 Ch. 6 continuous fitness functions: per-model prompt ablations, model-gating linters, and post-idle cache-hit checks automate governance of AI product quality.

---

## Diagrams & Visual Models

### Figure 1 (Inspected Official Chart) — Agentic Coding Performance by Effort Level (Opus 4.7 vs. Opus 4.6)

- **What it shows:** A two-curve scatter/line chart plotting autonomous agentic coding Score (%) on the Y-axis (0–80%) against Total tokens on the X-axis (0–200k+) for Opus 4.7 (`low`, `medium`, `high`, `xhigh`, `max`) and Opus 4.6 (`low`, `medium`, `high`, `max`).
- **How to read:** Compare vertically at the same token budget to see generational gains (Opus 4.7 sits ~10+ points above Opus 4.6 everywhere), and trace each curve left-to-right to locate the 'knee' where score rises steeply vs. the flat tail (`xhigh` → `max` on Opus 4.7 roughly doubles tokens for a modest score lift).
- **Key insight:** Visualizes why `xhigh` (Opus 4.7) and `high` (other models) sit at the right default knee: dropping Opus 4.6 to `medium` trades away substantial coding score, whereas pushing Opus 4.7 from `xhigh` to `max` doubles token spend for diminishing returns.

```text
Score (%)  [Anthropic internal autonomous agentic coding evaluation]
 80 |
    |                                         xhigh (~71%)                     max (~75%)
 70 |                              high (~65%)   O-----------------------------------O  Opus 4.7
    |                   med (~57%)   O----------'
 60 |          low (~51%) O---------'                 max (~62%)
    |               O----'                 high (~55%)  *  Opus 4.6
 50 |                    med (~49%)         *----------'
    |                       *--------------'
 40 |               *------'
    |          low (~40%)
 20 |
  0 +---------------+---------------+---------------+---------------+------------------>
    0              50k            100k            150k            200k     Total tokens
  (Coordinates approx. read from official chart; Opus 4.7 defaults to xhigh, others to high)
```

### Figure 2 (Inspected Official Sequence Diagram) — Resume After Idle (>1h): Intended One-Shot Prune vs. Actual Sticky-Flag Cache Bug

- **What it shows:** Side-by-side turn-by-turn token-block timelines (Turn 2, Turn 3, `idle > 1h`, Turn 4 resume, Turn 5, Turn 6) comparing Intended behavior (left) against the Actual bug (right) across `system`, `user/tool`, `thinking (sent)`, `thinking (dropped by keep:1)`, `thinking (wrongly dropped)`, and `new this turn` blocks.
- **How to read:** Follow top to bottom across the `idle > 1h` gap. Turn 4 (resume) is identical on both sides: old pre-idle thinking is dropped once via `keep:1`. Look closely at Turns 5 and 6: on the left (Intended), Turn 4 and Turn 5 thinking stay `[THK]` so the prefix stays immutable and hits cache; on the right (Actual), previous post-resume thinking flips to `[!!]` (wrongly dropped), mutating the prefix on every turn.
- **Key insight:** One diagram explains both reported symptoms simultaneously: retroactively erasing prior thinking blocks on Turns 5 and 6 causes turn-by-turn amnesia AND invalidates the prompt-cache prefix every turn, draining usage limits faster.

```text
Legend: [SYS]=system  [U/T]=user/tool  [THK]=thinking(sent)  [---]=dropped(keep:1)
        [!!]=thinking(WRONGLY dropped -> cache miss!)        [NEW]=new this turn

                  INTENDED (one-shot prune)             ACTUAL BUG (sticky keep:1)
Turn 2     : [SYS][U/T][THK][U/T][NEW]             | [SYS][U/T][THK][U/T][NEW]
Turn 3     : [SYS][U/T][THK][U/T][THK][U/T][NEW]   | [SYS][U/T][THK][U/T][THK][U/T][NEW]
--------------------------- idle > 1h (prompt cache evicted) ---------------------------
Turn 4 res : [SYS][U/T][---][U/T][---][U/T][THK][U/T][NEW]
             (identical on both sides: old pre-idle thinking pruned once via keep:1)

Turn 5     : [SYS][U/T][---][U/T][---][U/T][THK][U/T][THK][U/T][NEW]   <- CACHE HIT!
   Actual  : [SYS][U/T][---][U/T][---][U/T][ !!][U/T][THK][U/T][NEW]   <- CACHE MISS!

Turn 6     : [SYS][U/T][---][U/T][---][U/T][THK][U/T][THK][U/T][THK][U/T][NEW] <- HIT
   Actual  : [SYS][U/T][---][U/T][---][U/T][ !!][U/T][ !!][U/T][THK][U/T][NEW] <- MISS!
```

## Comparison of the Three March–April 2026 Claude Code Harness Regressions

| Dimension | 1. Effort Default (`high` -> `medium`) | 2. Idle Thinking Cache Bug (`keep:1`) | 3. Verbosity System Prompt (`≤25/≤100w`) |
| --- | --- | --- | --- |
| Active window & fix version | Mar 4 – Apr 7 (reverted to `xhigh`/`high`) | Mar 26 – Apr 10 (fixed in `v2.1.101`) | Apr 16 – Apr 20 (reverted in `v2.1.116`) |
| Impacted models | Sonnet 4.6, Opus 4.6 | Sonnet 4.6, Opus 4.6 | Sonnet 4.6, Opus 4.6, Opus 4.7 |
| Root cause mechanism | Lowered Messages API default `effort` to curb `high` tail latency; users stuck on default despite UI notices & `ultrathink` | One-shot `clear_thinking_20251015` + `keep:1` after >1h idle stayed sticky every turn (and mid-tool-use follow-ups) | Tight word-count cap in shared system prompt interacted with other prompt edits without model-gating |
| User-visible symptoms | Claude Code felt less intelligent across hard tasks | Forgetfulness, repetition, odd tool choices, and faster usage-limit drain (continuous cache misses) | Degraded coding quality (-3% eval drop on Opus 4.6 and Opus 4.7) |
| Why pre-release checks missed it | Internal evals showed small average drop with big latency win; underestimated default stickiness | Corner case (>1h idle), cross-repo seam, masked by internal message-queuing & thinking-display experiments | Weeks of internal tests + initial narrow eval set showed no regression until broader ablations ran |
| Permanent safeguard | Default to `xhigh` (Opus 4.7) / `high` (others); soak periods, broader evals, gradual rollouts, `@ClaudeDevs` | Public-build dogfooding for more staff + multi-repo context in Code Review (caught by Opus 4.7) | Broad per-model evals + line-by-line prompt ablations + prompt audit tooling + `CLAUDE.md` model-gating |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#prompt-engineering** (2026-04-23): Provides hard April 2026 production proof that a short verbosity instruction (`≤25 words` between tool calls, `≤100 words` final response) interacted with other prompt edits to cause a 3% coding-quality drop across Opus 4.6 and 4.7—establishing per-model gating and line-by-line prompt ablations as mandatory prompt-engineering hygiene.
- **[UPDATES] ai-engineering#inference-optimization** (2026-04-23): Documents two production failure modes when optimizing agentic inference cost and latency: lowering default test-time compute (`high` → `medium`) suffers from overwhelming default stickiness, while a stateful prompt-caching optimization (`clear_thinking_20251015` + `keep:1`) that accidentally mutates prefixes every turn backfires into continuous cache misses and faster quota drain.
- **[CONFIRMS] ai-engineering#evaluate-ai-systems** (2026-04-23): Confirms that narrow offline eval suites and divergent internal dogfooding builds miss real-world multi-turn regressions (stale >1h sessions, overlapping rollouts, prompt interactions), validating the need for broad per-model evals, public-build dogfooding, soak periods, gradual rollouts, and structured `/feedback` user traces.
- **[CONFIRMS] philosophy-design#information-hiding-and-leakage** (2026-04-23): Confirms Ousterhout's cross-boundary complexity warning in AI systems: the `clear_thinking_20251015` bug sat at the three-way seam of client context management, API caching, and extended thinking, escaping single-repo human and automated reviews until Opus 4.7 was given multi-repository context.
