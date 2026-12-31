# Reference Article Sections for `agent-harness-regression-governance`

- Original source: https://www.anthropic.com/research/april-23-postmortem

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

