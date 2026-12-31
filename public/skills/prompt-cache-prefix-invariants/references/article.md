# Reference Article Sections for `prompt-cache-prefix-invariants`

- Original source: https://www.anthropic.com/research/april-23-postmortem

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

