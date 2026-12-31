# Reference Article Sections for `agent-skill-delta-auditing`

- Original source: https://danluu.com/agentic-testing/

## 1. 30-Condition Benchmark Design, Pre-Registered Predictions, and Why Default Beats Almost Everything

- **Original heading:** Introduction, Predictions, Overall results, Prediction accuracy & Experimental Details
- **URL:** https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing#experiment-setup-and-overall-findings

> **Plain idea:** Across 30 testing/verification conditions (160 runs each on Rust Zstd plus 40 on IMAP), giving coding agents NO testing instructions at all (Default) beat almost every named formal method, TDD prompt, and popular third-party testing skill—because agents do not know how to apply these techniques effectively by default.

### Full Theory & Reasoning

Dan Luu motivated this study by an apparent paradox: coding agents make it easier than ever for a testing expert to hit a high quality bar, yet real-world software quality seems to be getting worse—implying that common developer defaults work poorly. To test whether non-expert prompts ('use TDD', 'use Lean 4', 'use QuickCheck') improve correctness, he re-used his Rust Zstd implementation benchmark (previously used to compare agentic programming language effectiveness) and supplemented it with the IMAP RFC (40 runs per condition/effort, i.e., 80 runs total per condition across both efforts) plus a few runs on other random RFCs. All Zstd runs used Codex with GPT-5.6 Sol across `medium` and `xhigh` effort levels—averaging 80 runs per condition and effort (160 runs total per condition across `medium` and `xhigh`)—measuring total cost versus the fraction of runs passing 100% of hidden tests (with bootstrap covariance and 50% uncertainty). Note that `max` effort was also observed (not plotted): it tracked `xhigh` closely (unlike `medium`) and achieved slightly better correctness than `xhigh` at substantially better cost.

The study tested 26 prompt conditions—ACL2, Alloy, 'Audit and fuzz risky areas', 'Audit first', Creusot, Default (no additional instructions), Differential testing, Fuzzing, Hegel, Insta, Judgement (use the best technique), Kani, Lean 4, 'Make no mistakes', Metamorphic testing, Mutation testing, Property-based testing, Proptest, QuickCheck, rstest, Rust built-in test framework, SMT solvers (with Z3, cvc5, and Yices installed), Spin, TDD, TLA+, and Verus—plus 4 Agent Skills: the official Hegel skill, the ECC Rust test skill (from ECC, a 250k-star / 38k-fork skill collection), the Trail of Bits property-test skill, and a quick custom skill Dan wrote himself. All 6 pre-registered predictions proved true on headline outcomes: TDD underperformed (55% confidence), formal methods did not overperform (52%—true, though because agents couldn't use them rather than parity on simple tasks), 'Make no mistakes' did not beat Default (95%), ECC skill did not outperform (65%), Hegel skill (>20k tokens) did not outperform (65%), and Trail of Bits skill did not outperform (55%). Two implicit unregistered guesses turned out false: Dan expected Lean 4 to do well among formal methods and expected his own 2-minute custom skill to be mediocre to bad.

The headline empirical finding is stark: nothing wildly outperformed, and Default (no extra instructions) scored well above average. At `xhigh`, fuzzing and property-based testing slightly edged out formal methods on average (while `medium` was far more mixed), and all three Codex-recommended third-party testing skills underperformed. Tracing actual runs explained why: echoing Gary Bernhardt's quip that AI agents build their testing strategy around 'the pathological cases dreamed up by someone objecting to mocks 15 years ago', agents either wrote their usual weak unit tests inside a new framework or applied techniques superficially (proving irrelevant properties, throwing random invalid bytes at rejection paths, or testing four identical bitstreams that cannot catch transposition bugs). On `xhigh`, agents reliably made their own tests pass, but the tests themselves were poor; looping at lower effort (`medium`) stalled out even worse. On IMAP—more of a 'business logic' task, cheaper than Dan's Pandoc eval which cost >$1k/run on weak languages and $700/run in Rust for only 30% passing tests—only 1 run across all conditions achieved a perfect 100% score ('Make no mistakes' on `medium`, 2.5% vs. 0% elsewhere). Crucially, Dan notes RFCs are *clearer and less ambiguous* than real-world specs, so real-world agentic testing failures are likely the same or worse.

Dan highlights two deeper methodological lessons. First, as of September 2026, AI labs appear not to have built serious RL environments for effective testing (unlike bounded runtime optimization, where agents excel); when Dan asked ChatGPT to fact-check that claim, it cited three papers that trained agents to write small unit tests—the exact opposite of the randomized/invariant techniques serious verification subfields converged on—while early academic RL+randomized-testing work has not visibly landed in frontier lab training. Second, failures are deeply idiosyncratic (just like agents misusing Clojure `byte` instead of `unchecked-byte` despite knowing Java semantics, whereas Rust's memory safety was the one rare claim validated against C/C++ in Pandoc), much like poker 'range advantage' cocktail-party heuristics invalidated by actual solver data. Even more subtly, Dan warns that short-prompt agent scripts setting up the experiment initially produced compelling-looking fake winners that vanished into a boring negative result once experimental setup errors were fixed.

### Principle & Rule

- **Benchmark Interventions Against a No-Instruction Baseline:** Always measure any testing prompt, methodology, or Agent Skill against a plain Default baseline across sufficient samples and audit the generated tests and harness setup before declaring a win. *(Unguided verification directives frequently degrade correctness and inflate cost compared to doing nothing, while small-N runs and agent-scripted eval bugs easily manufacture illusory wins.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Evaluated 26 prompt conditions + 4 skills on Rust Zstd using Codex with GPT-5.6 Sol at `medium` and `xhigh` efforts (averaging 80 runs per condition/effort = 160 runs total per condition), measuring cost vs. fraction passing 100% of hidden tests (bootstrap covariance, 50% uncertainty). Also ran 40 runs/condition per effort (80 total per condition) on IMAP RFC and a few runs on other RFCs.
- Observed `max` effort (not plotted) correlated highly with `xhigh` (distinct from `medium`) and achieved slightly better correctness than `xhigh` at substantially better cost.
- Pre-registered predictions (all 6 True on outcome): TDD underperforms (55%), Formal methods do not overperform (52%, true for wrong reason), Make no mistakes does not outperform (95%), ECC skill 250k stars/38k forks does not outperform (65%), Hegel skill >20k tokens does not outperform (65%), Trail of Bits skill does not outperform (55%). Unregistered implicit guesses (both False): Lean would do well; custom skill would be mediocre/bad.
- Gary Bernhardt quote: AI agents take pathological mocking cases dreamed up 15 years ago and make them the backbone of their testing strategy.
- On IMAP, only 1 run achieved a perfect 100% score ('Make no mistakes' on `medium` = 2.5% vs. 0% others). Pandoc eval context: >$1k/run on weak languages, $700/run in Rust for 30% passing tests. RFC specs are clearer and less ambiguous than real-world specs.
- As of September 2026, ChatGPT fact-check cited 3 papers training agents to write poor small unit tests; short agent-written experimental setup prompts initially created fake compelling results before fixing; Clojure `unchecked-byte` vs. `byte` and poker 'range advantage' illustrate idiosyncratic failures vs. folk heuristics.

**What we infer for engineering:**
- Before rolling out any org-wide testing prompt or AGENTS.md mandate, engineering teams should run a controlled A/B against a zero-instruction Default arm—because well-intentioned testing mandates routinely produce negative ROI.
- Using higher reasoning effort (`xhigh`/`max`) with a lean prompt can outperform both lower effort loops (`medium`) and heavily prompted runs on both correctness AND dollar cost.

*The A/B verification-intervention evaluation protocol below is an original creation operationalizing Dan Luu's baseline-first benchmarking discipline and setup-audit guardrails.*

### Worked Example (Original Created Example): Baseline-First A/B Harness for Evaluating Agent Testing Prompts & Skills

- **Scenario:** Your platform team wants to adopt a popular third-party testing skill and a TDD rule in AGENTS.md across 50 developers using coding agents.
- **Implementation:** Run a hidden-test benchmark comparing Default (no extra instructions) against each candidate prompt/skill across >=30 trials per effort tier, log actual skill-invocation timestamps and token/cache spend, and manually audit a stratified sample of both passing and failing traces for setup bugs or fake compliance.

```text
EVAL_PROTOCOL (Pre-Registered Before Running):
1. Arms       : [Default (Control), Candidate_Prompt_A, Candidate_Skill_B]
2. Efforts    : [medium, xhigh] x N>=30 trials per (arm, effort)
3. Hidden Gate: Independent hidden test suite (never visible to agent)
4. Telemetry  : { pass_100pct, total_usd, raw_tokens, cache_hit_rate,
                  skill_opened_bool, skill_opened_turn_idx, tests_written }
5. Human Audit: Inspect >=10 traces per arm BEFORE publishing top-line chart:
   - Did the harness script itself contain setup bugs?
   - Did the agent actually apply the technique or just wrap plain unit tests?
   - Segment score by (never_read vs. late_read vs. early_read) to catch exposure bias.
```

- **Outcome:** Prevents rolling out negative-ROI testing rules or bloated skills, exposing both cost spikes (+26%–41%) and exposure-gradient mirages before they hit developer workflows.

### How to Apply Step by Step

1. Pre-register your hypotheses and define an unprompted Default control arm before evaluating any testing technique or Agent Skill.
2. Score against an independent hidden verification suite (strict 100% pass rate alongside cost) rather than the agent's own self-written tests.
3. Audit the experimental harness itself by hand—never trust a short-prompt agent script to build and score your benchmark without verification.
4. Manually read a sample of agent transcripts across both medium and high effort tiers to verify whether the technique was genuinely used or merely mimicked.

- **Where to use:** Evaluating new coding-agent prompts, AGENTS.md testing rules, formal-method workflows, or third-party Agent Skills before team-wide rollout.
- **When NOT to use:** One-off interactive sessions where a human developer actively reads every test the agent writes and steers it turn-by-turn.
- **Verification check:** Confirm the candidate intervention beats Default on hidden-suite pass rate without hidden exposure bias, excluded OOM crashes, or unacceptable cost inflation.

### Trade-Offs

- **Large-N statistical evals (160 runs) + human trace audit vs. quick 3-run vibe checks?** Quick 3-run tests are cheap but hopelessly noisy for stochastic LLMs, regularly tricking teams into adopting harmful skills; large-N trials plus human trace reading cost real API budget but distinguish genuine signal from variance.
- **Running higher effort (`xhigh`/`max`) once vs. looping `medium` effort repeatedly?** Dan found naive loops at lower effort (`medium`) stall at lower correctness while `max` delivered slightly higher correctness than `xhigh` at substantially lower cost—meaning under-provisioning reasoning effort often costs more overall.

### Common Mistakes & Anti-Patterns

- Trusting top-line public LLM benchmark numbers or letting another LLM summarize eval traces without human inspection (Dan found even SOTA LLMs made basic reasoning errors analyzing the results).
- Assuming a technique that works for human experts will automatically help coding agents when passed as a one-line prompt.

### Knowledge Connections

- **[updates] ai-engineering** (evaluate-ai-systems): Adds 2026 empirical evidence on high variance, setup-script bugs, and the need for human trace audits in agentic coding benchmarks.
- **[confirms] anthropic-parallel-c-compiler** (verifier-and-llm-ergonomics): Reinforces ART-01's core lesson: agents optimize whatever tests exist, so weak self-written tests yield an illusion of correctness even when 100% of agent tests pass.

---

## 5. Agent Skills Under the Microscope: Cost Explosions, Exposure Mirages, and Behavior-Nudging Deltas

- **Original heading:** Hegel Skill, ToB skill, ECC, Skill, Skills, Naive thoughts on skill writing & Appendix: some responses
- **URL:** https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing#agent-skills-economics-and-design

> **Plain idea:** All three popular third-party testing skills (Hegel, Trail of Bits, ECC) hurt correctness or blew up costs by up to 41% because they read like bloated human tutorials—whereas Dan Luu's 2-minute, 5-bullet custom skill targeting concrete agent failure modes scored highest overall.

### Full Theory & Reasoning

All three Codex-recommended third-party skills underperformed, each revealing a distinct failure mode. The official **Hegel Skill** was enormous—**34k characters** for `SKILL.md` plus a **45k-character** linked Rust reference (**>20k tokens** total), loaded at the start of the run and repeatedly re-read—and was invoked in **157/160 runs** (showing skill triggering itself is stochastic!). Even with a **99.85% prompt cache hit rate** after the initial read, re-reading those 20k+ tokens across actions added an average of **+900k raw tokens on `medium`** and **+1.8M raw tokens on `xhigh`**, adding **+16% (`medium`) / +18% (`xhigh`)** in dollar cost from skill-token overhead (**already including the multiplicative effect of extra structured operations** triggering more re-reads), while **total** cost rose **+26% (`medium`) / +41% (`xhigh`)**. Correctness was *worse* than plain Hegel because its structured operations mostly generated redundant **no-panic checks on malformed inputs** and **trivial round-trip tests outside bug-prone areas**. In the appendix, Hegel/Hypothesis creator **David R. MacIver** candidly confirmed this ('Regrettably, @danluu is right. The Hegel skill sortof sucks right now'), blaming a systemic root cause: *'agents suck at writing agent skills and also everyone (including us) uses an agent to write their skills'*, and subsequently set up a benchmark to measure and fix it.

The **Trail of Bits (ToB) skill** exposed silent friction: described qualitatively as 'fairly big', only **108/160 runs** even opened it, and because the skill instructed agents to ask approval before adding `proptest` as a dependency, single-turn autonomous runs simply could not follow its core recommendation. Most astonishing was the **ECC Rust test skill** (from a 250k-star, 38k-fork repository), read in **153/160 runs**. On raw top-line averages, ECC looked nearly as good as Default—and strangely scored identically on `medium` and `xhigh`. Trace inspection uncovered a textbook statistical mirage: there was a clean **exposure-based gradient** where reading ECC earlier caused agents to write more tests and get *worse* correctness! ECC's top-line score was rescued purely because the **7 runs that never read the skill** AND **9 runs that read it late** (barely influenced)—**all but one** occurring on `medium`—scored **100%** (explaining why `medium` tied `xhigh`), a 'good luck charm' illusion. Scoring only runs where ECC actually influenced behavior dropped it well below average (between Rust built-in test and Creusot), driven by its red-green TDD instructions generating lots of small, unmeaningful tests. Dan warns that even **160 runs** can fool superficial top-line analysis (mirroring Caveman mode variance and fatally flawed benchmarks like Senior SWE-Bench).

By contrast, **Dan Luu's 2-minute custom skill** (written after Max Bittker suggested encoding Dan's testing instincts) scored **highest overall** despite being a rough first draft. Its five concise rules were: (1) before implementing, identify subtle-bug areas, state likely mistakes and alternative interpretations, and craft checks where they differ (preferring asymmetric/boundary cases on both sides); (2) after implementing, independently re-derive high-risk outputs in a fresh context without reusing helper functions; (3) use PBT/randomized inputs while minimizing no-panic/no-crash effort; (4) use structured random inputs hitting interesting states instead of uniform error paths; (5) use fresh-context independent reasoning when unsure. Even this winner was imperfect: agents almost never obeyed the fresh-context rule, wrote PBT by hand instead of using `proptest`, and in **`medium` run #35** an agent identified bitstream reversal as risky, did independent derivations and an audit, yet *still* failed because its test input was palindromic!

Combined with two unpublished experiments where 'official' product skills (one from a big AI lab, one from a multi-billion-dollar company) *also* made results worse—and Thorsten Ball's remark that he does not rely heavily on skills—Dan distills a core skill-authoring principle: models already possess latent topic knowledge and a default behavior distribution, so **human-style tutorial skills waste tokens and introduce unintended pushes**. Effective skills are short **behavior-nudging deltas** calibrated to a specific harness, model, and effort level. Because behavior shifts sharply even across point releases (e.g., **GPT-5.5 to GPT-5.6** broke several reliable prompts), universal generic 'testing' skills are brittle—whereas API/workflow-driving skills with concrete scripts (like Sawyer Hood's browser-driving skill) are far more naturally reusable.

### Principle & Rule

- **Keep Agent Skills Short, Behavior-Nudging, Model-Calibrated, and Empirically Benchmarked:** Author skills as compact behavioral deltas (<2k tokens) countering specific observed failure modes rather than 20k-token tutorials, never let an unguided agent auto-generate your skill unchecked, and re-benchmark skills whenever models or effort tiers change. *(Prompt caching (even at 99.85% hit rate) does not make 20k-token tutorial skills free across long loops, and unmeasured skills routinely lower correctness while inflating spend by 26%–41%.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Hegel Skill: 34k chars SKILL.md + 45k chars Rust reference (>20k tokens), loaded at start and repeatedly re-read; invoked in 157/160 runs; 99.85% cache hit rate after initial read; +900k raw tokens (`medium`) / +1.8M (`xhigh`); +16%/+18% dollar cost from skill-token overhead (including the multiplicative effect of extra structured operations); +26%/+41% total cost; worse correctness than plain Hegel due to redundant no-panic checks on malformed inputs and trivial round-trip tests outside bug-prone areas.
- David R. MacIver response: 'Regrettably, @danluu is right. The Hegel skill sortof sucks right now' + 'agents suck at writing agent skills and also everyone (including us) uses an agent to write their skills'; later set up a benchmark confirming the deficiency.
- ToB skill: described as 'fairly big'; opened in only 108/160 runs; suggested proptest but required approval to add a dependency, blocked in single-turn autonomous runs.
- ECC Rust test skill (250k GitHub stars, 38k forks): read in 153/160 runs; exposure-based gradient (earlier read -> more tests -> worse correctness); 7 unread + 9 late (barely influenced) runs scored 100% (all but one on `medium`, explaining why `medium` tied `xhigh`); influenced-only score fell between Rust built-in test and Creusot due to red-green TDD generating many small unmeaningful tests; cites Caveman mode variance and Senior SWE-Bench.
- Dan's 5-bullet custom skill (Max Bittker suggestion): scored highest overall; rarely obeyed fresh-context rule; did PBT by hand instead of proptest; `medium` run #35 identified bitstream reversal as risky, audited & re-derived, yet failed due to palindromic input.
- Two unpublished official company skills (1 big AI lab, 1 multi-billion-dollar company) both worsened results; Thorsten Ball does not rely heavily on skills; GPT-5.5 -> GPT-5.6 substantially shifted prompt reliability; contrasts generic test skills with Sawyer Hood's browser-driving workflow skill.

**What we infer for engineering:**
- GitHub star count (e.g., 250k stars on ECC) is completely uncorrelated with empirical Agent Skill effectiveness—popular skills are often agent-generated tutorials that actively degrade agent output.
- Combining Dan's 5-bullet behavior-nudging delta with an explicit `proptest` instruction and an anti-palindrome rule directly fixes the two main gaps Dan observed in his highest-scoring draft.

*The distilled v2 behavior-delta testing skill below is an original creation refining Dan Luu's 5-bullet custom skill with his two noted improvements (`proptest` + non-palindromic guard) while staying under ~350 tokens.*

### Worked Example (Original Created Example): 300-Token Behavior-Delta Testing Skill (Refining Dan Luu's Top-Scoring Draft)

- **Scenario:** You want to replace a 20k-token tutorial testing skill (which added +41% cost and lowered pass rates) with a lean, high-signal behavior delta for Rust algorithmic/protocol tasks.
- **Implementation:** Strip all tutorial prose and dependency-approval blockers; keep only crisp behavioral deltas that counter the exact observed defaults (fixed tests, raw-byte fuzzing, symmetric inputs, reused buggy helpers).

```text
---
name: lean-verification-delta
description: Behavior-nudging verification rules for algorithmic/protocol Rust code.
---
1. BEFORE CODING: Name the top 3-5 subtle-bug areas, plausible mistakes, and
   alternative spec interpretations. Design checks where those interpretations diverge.
2. ASYMMETRIC BOUNDARIES: Never use palindromic bitstreams or identical multi-streams.
   Always test both sides of every boundary with distinct, unequal-length inputs.
3. STRUCTURED PROPTEST: Use `proptest` (shrinking enabled) with structured generators
   producing valid domain states. Minimize raw-byte no-panic/no-crash tests.
4. INDEPENDENT ORACLE: Compare high-risk outputs against an external reference or an
   independently derived spec function—NEVER reuse production helpers in test oracles.
5. STATIC CHECK: Audit the final diff for operator/bit-order bugs (+ vs |, reverse order).
```

- **Outcome:** Cuts skill token footprint by >98% (~300 tokens vs. >20,000 tokens), eliminates approval-gate deadlocks, and directly targets every observed failure mode including `medium` run #35's palindromic trap.

### How to Apply Step by Step

1. Audit every installed third-party Agent Skill for token size (including linked reference files), cache-amplified cost, and hidden interactive gates (like 'ask approval before adding dependency').
2. Rewrite skills from human tutorials ('how library X works') into concise behavioral deltas ('counter model default Y with action Z').
3. Benchmark every skill against a Default no-skill arm and segment metrics by invocation timing (never read vs. late read vs. early read) to detect exposure-gradient illusions.
4. Re-verify personal/team skills after every major model or effort-tier upgrade (e.g., GPT-5.5 -> GPT-5.6).

- **Where to use:** Teams curating internal Agent Skills, evaluating community skill packs (like ECC), or debugging unexplained token-cost spikes in coding-agent workflows.
- **When NOT to use:** Over-investing weeks polishing a generic universal skill for personal use when models shift rapidly—Dan notes workflow/API-driving skills justify curation far more than generic one-size-fits-all testing scripts.
- **Verification check:** Confirm the skill is invoked reliably, keeps total loaded context compact, does not degrade correctness with earlier exposure, and beats Default on both pass rate and cost-per-solved-task.

### Trade-Offs

- **Concise behavior-nudging skill vs. comprehensive reference/tutorial skill?** Comprehensive tutorial skills (>20k tokens like Hegel) look thorough to humans and get 99.85% cache hits, yet still bloat total cost by 26%–41% and worsen correctness; concise deltas (<1k tokens) preserve reasoning budget and steer model defaults directly.
- **Front-loaded universal testing skill vs. interactive mid-run prompting?** Dan notes reacting to what an agent actually produced with a few targeted sentences is much easier and more effective than trying to anticipate every failure mode upfront in a static skill—though personal delta skills help for repeated autonomous loops.

### Common Mistakes & Anti-Patterns

- Letting an AI coding agent auto-generate your `SKILL.md` tutorial unchecked and shipping it without an empirical benchmark (David MacIver's exact warning).
- Assuming a 99.85% prompt cache hit rate makes a 20k-token skill practically free across multi-turn agent loops.
- Evaluating a skill by top-line pass rate alone without checking whether passing runs actually opened and followed the skill (the ECC 'good luck charm' trap).

### Knowledge Connections

- **[updates] ai-engineering** (prompt-engineering): Updates prompt engineering guidance for 2026 Agent Skills: long tutorial instructions hurt models that already know the domain, whereas concise behavior deltas calibrated per model release outperform.
- **[extends] ai-engineering** (inference-optimization): Demonstrates a crucial 2026 prompt-caching nuance: even at 99.85% cache hit rate, a 20k-token skill re-read across turns still adds 16%–18% direct token cost (+26%–41% total with induced work).

