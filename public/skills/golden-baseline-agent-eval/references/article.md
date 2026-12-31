# Reference Article Sections for `golden-baseline-agent-eval`

- Original source: https://metr.org/notes/2026-03-10-many-swe-bench-passing-prs-would-not-be-merged-into-main/

## 1. The Benchmark-to-Mergeability Gap and Explicit Non-Claims

- **Original heading:** Summary, Introduction & Basic Results
- **URL:** https://software-engineering-brain.vercel.app/articles/metr-swe-bench-prs-not-merged#benchmark-vs-maintainer-gap

> **Plain idea:** An automated SWE-bench Verified score of 60% does not mean an agent can resolve 60% of real open-source issues. When active repo maintainers blindly reviewed test-passing AI PRs and scores were adjusted for human review noise, roughly half of test-passing patches were rejected—a 24.2 percentage-point average drop.

### Full Theory & Reasoning

Published on March 10, 2026 as a METR Research Note (explicitly flagged as an unpolished research update with less review than full METR research posts and not necessarily reflecting METR's institutional view), Parker Whitfill, Cheryl Wu, Joel Becker, and Nate Rush investigate a central forecasting puzzle: how do clean, automatically verifiable coding benchmarks translate into real-world software engineering usefulness? Specifically, they isolate one major gap in SWE-bench Verified—replacing its automated unit-test grader with the real-world acceptance standard of repository maintainer code review.

Across 296 AI-generated PRs (from mid-2024 to mid/late-2025 models) and 47 original merged human PRs ('golden patches') reviewed blindly by 4 active maintainers across 3 SWE-bench Verified repositories, METR finds a large, statistically robust level gap. Because maintainers only merged 68% of the already-merged human golden patches on re-review, all headline scores are reported as a percentage of the golden baseline (for example, a 34% raw merge rate divided by 68% becomes 50% golden-baseline-adjusted; automated grader scores are unaffected because 100% of golden patches pass the automated grader). Under this normalization, the automated grader averages 24.2 percentage points (standard error: 2.7) higher than maintainer merge decisions—meaning roughly half of automated-grader-passing AI PRs would not be merged into main.

To verify that this gap is not merely last-mile nitpicking, METR runs a robustness check (Figure 2) relaxing the pass threshold from full merge acceptance to a binary 0–1 pass defined as maintainers rating the PR as making more than 80% progress (Figure 2 caption: `Progress >= 80%`) toward a mergeable PR, continuing to impute failure whenever the automated grader fails the patch. Because an 80% progress rating corresponds to the 15th percentile of golden patches (~85% of golden patches exceed it)—a deliberately low bar—one might expect AI scores to recover. Instead, normalized progress-based pass rates still sit at roughly half of automated-grader scores and improve about 10 pp/yr slower (the source prose reports this approximate summary without printing exact Figure 2 regression point estimates or standard errors). On the rate of improvement over time (Figure 1), normalized maintainer merge rates gain 9.6 pp/yr (standard error: 5.5) less than automated-grader rates; however, the authors emphasize this trend finding is much weaker—statistically significant only at the 10% level (not 5%) and sensitive to model selection (losing significance when filtered to SOTA-only models).

Crucially, the authors bound their claim with three explicit non-claims: (1) they do NOT claim agents face a fundamental capability limitation preventing maintainer approval, noting that better prompting and agent elicitation could likely fix many code-quality and repo-standard issues; (2) they are NOT comparing AI to humans on equal footing, because models received only one static submission attempt whereas human developers normally iterate on review feedback; and (3) they do NOT claim benchmarks lack signal or should be abandoned for model comparisons—only that translating benchmarks into real-world impact is subtle and forecasters should treat benchmarks as one piece of evidence rather than decisive proof.

### Principle & Rule

- **Discount Automated Benchmark Scores Before Forecasting Real-World Utility:** Treat automated test-suite benchmark pass rates as an upper bound on single-shot mergeability—never as a 1:1 proxy for unassisted real-world issue resolution—and always report both level gaps and statistical confidence on trends. *(Even after normalizing for human review noise and relaxing acceptance to >80% progress, roughly half of test-passing AI patches still fail real maintainer standards.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Research Note dated March 10, 2026 by Parker Whitfill, Cheryl Wu, Joel Becker, and Nate Rush (disclaimer: unpolished research update with less review than full METR research posts).
- Roughly half of test-passing SWE-bench Verified PRs written by mid-2024 to mid/late-2025 agents would not be merged into main by repo maintainers, even after adjusting for noise using a 68% golden human baseline (100% of golden patches pass the automated grader).
- Exact Figure 1 stats: Automated Grader averages 24.2 pp (SE: 2.7) higher than golden-baseline-adjusted Maintainer Merge; improvement rate is 9.6 pp/yr (SE: 5.5) slower for maintainer merge (significant only at 10%, not 5%, and fragile to SOTA-only filtering).
- Figure 2 robustness check defines a binary 0–1 pass as Progress > 80% (caption: Progress >= 80%; 15th percentile of golden patches, ~85% of golden patches exceed it), continuing to impute failure on automated-grader failure, and yields roughly half the scores and ~10 pp/yr slower trend (no exact Figure 2 regression point estimates or SEs are printed in source prose).
- Three explicit non-claims: not claiming a fundamental capability limit, not comparing AI vs. humans under equal iterative conditions, and not claiming benchmarks lack comparative signal.

**What we infer for engineering:**
- Engineering organizations budgeting AI coding ROI from vendor SWE-bench Verified headlines should expect roughly a 2× haircut on unassisted single-shot mergeable output—and budget explicitly for review-iteration loops, linting/CI guardrails, and repo-specific elicitation.
- Because the >80% progress metric (15th percentile of golden patches) shows almost the exact same ~50% haircut as binary merge decisions, the gap cannot be dismissed as trivial stylistic nitpicking.

*The benchmark-to-capacity translation worksheet below is an original creation showing how an engineering leader can convert an automated benchmark headline into realistic single-shot and iterative expectations using METR's golden-baseline adjustment.*

### Worked Example (Original Created Example): Translating a 68% Automated Benchmark Headline into Mergeability & Review Budget

- **Scenario:** A VP of Engineering sees a vendor report 68% on SWE-bench Verified and proposes automating 65% of backlog bugfixes with zero extra maintainer review budget.
- **Implementation:** Apply METR's empirical calibration: separate raw automated test pass rate from golden-normalized single-shot mergeability, run a 30-PR internal pilot with blinded golden human PRs, and measure both first-pass merge rate and total human review+iteration minutes.

```text
BENCHMARK REALITY-CHECK CALCULATOR (Single-Shot vs. Real Repo)
-------------------------------------------------------------
Vendor Automated Grader Score (e.g. SWE-bench) : 68%
Expected Single-Shot Merge Gap (METR avg)      : -24.2 pp (SE 2.7) -> ~44% golden-adjusted
Raw Unnormalized Maintainer Merge Expectancy   : ~30% (if human golden baseline is ~68%)
Unreviewed Passing PRs That Still Fail Review  : ~38% of total tasks (~half of passing PRs!)

ACTION PLAN:
1. Never auto-merge solely on green unit tests.
2. Run 30-PR blinded internal pilot (20 AI + 10 historical merged human PRs).
3. Measure: raw merge rate, golden-adjusted rate, Progress >= 80%, and review minutes.
4. Enable CI linting + repo rules + 1-2 automated review-feedback iterations before scaling.
```

- **Outcome:** Leadership replaces an unrealistic 65% zero-touch automation target with a calibrated rollout that pairs agent PR generation with automated CI checks, repo-convention prompts, and budgeted review iteration.

### How to Apply Step by Step

1. Audit every internal forecast or vendor slide citing SWE-bench Verified (or similar automated benchmarks) and explicitly label it as an automated-grader upper bound, not real-world mergeability.
2. Measure both binary merge acceptance and a softer progress threshold (e.g., >=80% progress toward mergeable PR) in internal agent pilots to separate last-mile taste from substantive gaps.
3. Report level differences separately from time-trend slopes, and check statistical significance (5% vs. 10%) plus model-set sensitivity before claiming gaps are widening or closing.
4. Design coding-agent workflows around iterative feedback (CI + linter + structured review comments) rather than single-shot PR generation.

- **Where to use:** AI adoption business cases, coding-agent procurement, internal benchmark design, and engineering productivity forecasting.
- **When NOT to use:** Do not cite METR's single-shot gap as proof that iterative, CI-integrated, repo-tuned coding agents cannot achieve higher merge rates—the study explicitly does not test iterative feedback loops.
- **Verification check:** Check that your internal agent evaluation report separates automated-test pass rate from reviewer-accepted merge rate, states whether agents received iterative feedback, and includes confidence intervals.

### Trade-Offs

- **Binary merge decision vs. >=80% progress threshold as primary success metric?** Binary merge reflects the true production gate of open-source maintenance but carries ~32% golden-patch subjectivity noise; >=80% progress cuts human noise (85% of golden patches pass) while still confirming roughly the same ~50% shortfall for AI patches.
- **Fast automated benchmarks vs. expensive maintainer-in-the-loop evaluations?** Automated benchmarks remain valuable for cheap, high-frequency model-to-model comparison, whereas periodic blinded maintainer audits are essential to calibrate what those automated scores actually mean in real repositories.

### Common Mistakes & Anti-Patterns

- Equating '60% on SWE-bench Verified' with 'can autonomously resolve 60% of real repository issues'.
- Treating a noisy, 10%-level trend slope (9.6 pp/yr, SE 5.5) with the same certainty as a highly significant level gap (24.2 pp, SE 2.7).
- Weaponizing single-shot rejection rates to claim AI coding agents hit a hard capability wall without testing elicitation or review-iteration loops.

### Knowledge Connections

- **[confirms] ai-engineering** (evaluation-methodology): Confirms AIE Ch. 3: public benchmarks measure clean proxies that routinely diverge from real production acceptance criteria.
- **[confirms] anthropic-parallel-c-compiler** (benchmark-limits-and-verification-risk): Echoes Carlini's warning in ART-01 from an independent angle: even 99% automated test-suite pass rates leave severe quality, performance, and verification gaps uncaptured by unit tests.

---

## 2. Blinded Maintainer Review Protocol, Golden-Baseline Normalization, and Methodological Hygiene

- **Original heading:** Previous Post & Data and Methods
- **URL:** https://software-engineering-brain.vercel.app/articles/metr-swe-bench-prs-not-merged#blinded-maintainer-review-methodology

> **Plain idea:** Human code review is notoriously noisy—even real PRs previously merged into main are only re-accepted 68% of the time under blinded review. METR solved this by mixing 47 real golden human PRs into blinded GitHub review waves across 4 active maintainers, removing stray debug files, waiving test requirements in AI's favor, and normalizing all scores against the golden baseline.

### Full Theory & Reasoning

METR explicitly positions this study as a five-part methodological upgrade over its earlier informal blog post comparing test-passing PRs against internal METR review: (1) actual active repository maintainers conduct reviews instead of METR researchers; (2) tasks come from SWE-bench Verified for direct benchmark interpretability; (3) scope expands from 18 tasks and 1 model to 95 unique tasks across 5 language models; (4) subjective human review noise is explicitly measured and normalized via human golden patches; and (5) reviewers are blinded to whether each PR was authored by a human or an AI. Crucially, the authors warn the two studies are not strictly comparable because task difficulty differs by an order of magnitude: SWE-bench Verified golden patches average roughly 17 lines of code changed, compared to over 500 lines of code in METR's previous post.

To build a realistic evaluation sample, METR cold-emailed and recruited 4 active maintainers covering 3 of the 12 SWE-bench Verified repositories (25% of repos, 95/500 = 19% of issues): 2 maintainers from `scikit-learn` (patches randomly split between them), 1 from `Sphinx`, and 1 from `pytest`. Maintainers were paid hourly with a bonus if peers labeled their reviews as high quality. AI patches were sourced from Epoch AI's (2025) SWE-bench Verified benchmarking hub—specifically runs recorded prior to Epoch's harness update (Footnote 2 notes these scores tend to lag provider-reported scores, plausibly because the Epoch harness is less benchmark-optimized, which the authors hypothesize affects automated and maintainer scores roughly equally). Five models were evaluated: `Claude 3.5 Sonnet (Old)`, `Claude 3.7 Sonnet`, `Claude 4 Opus`, `Claude 4.5 Sonnet` (prioritizing Anthropic models as historical SWE-bench Verified SOTA), and `GPT-5`, alongside human golden patches. About 2% of Epoch patches were corrupted and excluded (Footnote 5). To avoid penalizing models for uninstructed cleanup, METR initially left miscellaneous debugging files in for the first few patches while instructing maintainers to ignore them, and thereafter manually edited patches to remove those debugging files before uploading to private historical GitHub mirrors (Footnote 3).

For efficiency, the main analysis only sends automated-grader-passing PRs to maintainers and imputes maintainer rejection for automated-grader failures—assuming no false negatives. METR justifies this assumption on two grounds: SWE-bench Verified was human-screened to remove unit tests rejecting valid fixes, and a check of 31 automated-grader-failing patches across 27 issues (Footnote 4 notes these came from a pilot and secondary check, not an intentional random sample, and are excluded from the main analysis) found only 1/27 (3.7%) issues where the automated grader rejected a valid patch. Maintainers reviewed all automated-grader-passing AI patches and a random 50% sample of golden patches (47 PRs) inside GitHub across non-overlapping waves (each wave contains distinct issues attempted by different models). Reviewers were told only that some PRs came from humans, never that human PRs were golden merged patches (Footnote 7)—though Footnote 6 candidly acknowledges imperfect blinding since golden patches were historically merged into the repo and AI code exhibits telltale styles or mistakes.

Reviews mimicked real GitHub maintenance with two explicit exceptions: (1) Lack of CI—historical repo states could not keep CI/linting/tests active, so maintainers were told patches passed a test-based automated grader and asked to review without CI; and (2) Ignoring testing requirements—maintainers were instructed to ignore missing or weak tests because agents were not elicited to write tests, an exception that explicitly favors AI patches. Alongside Accept / Request Changes and natural language comments, maintainers logged structured metadata: `Rejection Reason` (`Core functionality`, `Breaks other code`, or `Code quality`), `Progress` (0–100%), `Review Time`, `Baseline Time` (time to write a proper PR from scratch), and `Confidence` (1–10). On the 47 human golden patches, maintainers merged ~68%, rated average progress at ~90%, and rated ~85% as making >=80% progress—demonstrating significant last-mile subjectivity in binary merges. Statistically, all 95% confidence intervals use patch-level nonparametric bootstrap, and trend lines fit unweighted linear regressions against model release dates (trend CIs condition on the sampled models and do not propagate uncertainty in the 68% golden baseline).

### Principle & Rule

- **Instrument Human-Review Noise Before Grading AI Agents:** Whenever evaluating coding agents with human code reviewers, embed blinded historical merged human PRs in non-overlapping review waves, log both binary acceptance and continuous progress rubrics, and normalize agent scores against the human baseline. *(Without a blinded golden baseline, you cannot tell whether a 40% merge rate reflects weak agent output or strict reviewer subjectivity—and without structured rubrics, you cannot diagnose why patches fail.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Five advances over previous post: real repo maintainers, SWE-bench Verified, 95 tasks vs. 18 and 5 models vs. 1, golden-baseline noise normalization, reviewer blinding; average LOC changed is ~17 in SWE-bench Verified golden patches vs. >500 in previous post.
- 4 active maintainers across 3/12 (25%) SWE-bench Verified repos (2 scikit-learn, 1 Sphinx, 1 pytest) covering 95/500 (19%) issues; cold-emailed; hourly pay + peer quality bonus.
- Epoch AI (2025) runs pre-harness-update (FN2: lag provider scores); 5 models (Claude 3.5 Sonnet Old, Claude 3.7 Sonnet, Claude 4 Opus, Claude 4.5 Sonnet, GPT-5) + golden patches; ~2% corrupted patches excluded (FN5); misc debug files left in for the first few patches with instructions for maintainers to ignore them, then manually removed from patches thereafter (FN3).
- Imputed failure on automated-grader failure checked via 31 patches / 27 issues (FN4: pilot/secondary check, non-random, excluded from main analysis) finding 1/27 (3.7%) false negatives.
- Blinded GitHub wave review (FN6: imperfect blinding caveat; FN7: told some PRs are human, not golden); two exceptions (no CI; ignore PR test requirements); structured fields (Rejection Reason, Progress 0–100%, Review Time, Baseline Time, Confidence 1–10); golden baseline: ~68% merged, ~90% avg progress, ~85% >=80% progress; 95% patch-level nonparametric bootstrap CIs and unweighted linear regression (not accounting for golden baseline uncertainty).

**What we infer for engineering:**
- Because maintainers were asked to ignore missing PR tests—a core real-world merge gate in `scikit-learn`, `Sphinx`, and `pytest`—the measured 24.2 pp gap is actually an optimistic bound for single-shot AI PRs in repos that enforce strict test coverage.
- Recording `Review Time` alongside `Baseline Time` (time to write from scratch) creates a reusable internal metric for ROI: even a rejected PR can be net-negative if `Review Time` plus rework approaches `Baseline Time`.

*The blinded wave-review rubric JSON template below is an original creation adapting METR's GitHub review protocol and golden-baseline normalization for internal engineering teams.*

### Worked Example (Original Created Example): Blinded Wave-Review Protocol & Golden-Baseline Rubric for Internal Coding-Agent Evals

- **Scenario:** A platform team wants to compare two coding agents on 40 historical bugfixes in a production monorepo without reviewer bias or subjective noise skewing the verdict.
- **Implementation:** Organize PRs into non-overlapping waves containing Agent A, Agent B, and blinded historical merged human PRs (golden patches). Strip stray debug artifacts uniformly, require structured rubric fields on every review, and normalize agent merge rates by the golden human acceptance rate.

```text
{
  "wave_id": 2,
  "issue_id": "PAY-1842",
  "author_blinded": true,
  "source_bucket": "hidden_until_aggregation",
  "automated_grader_passed": true,
  "ci_available": true,
  "review_decision": "request_changes",
  "primary_rejection_reason": "code_quality",
  "progress_toward_mergeable_pct": 75,
  "review_time_minutes": 11,
  "baseline_from_scratch_minutes": 35,
  "reviewer_confidence_1_to_10": 8,
  "normalization_formula": "adjusted_rate = raw_agent_merge_rate / golden_human_merge_rate"
}
```

- **Outcome:** The team obtains an unbiased, noise-calibrated comparison across agents plus granular diagnostic data showing whether rejections stem from correctness bugs, regressions, or convention drift.

### How to Apply Step by Step

1. Select historical resolved issues from active repositories and recruit current codebase maintainers (not external evaluators) to review PRs inside their native GitHub/GitLab workflow.
2. Mix a blinded sample of original merged human PRs ('golden patches') into non-overlapping review waves so no reviewer sees two solutions to the same issue in the same wave.
3. Clean non-substantive harness artifacts (like stray debug files) uniformly before upload, and document every realism exception (such as disabled CI or waived test requirements).
4. Collect structured metadata on every PR—Accept/Request Changes, primary rejection category, 0–100% progress, review time, baseline from-scratch time, and confidence—and normalize agent pass rates by the golden baseline using patch-level bootstrap CIs.

- **Where to use:** High-stakes coding-agent evaluations, vendor bake-offs, and academic or internal benchmarks assessing real PR mergeability.
- **When NOT to use:** Rapid day-to-day prompt tweaking during development where lightweight automated checks are faster; reserve full blinded maintainer waves for milestone validation.
- **Verification check:** Verify that golden patches are interspersed blindly across waves, that every review includes all 5 structured fields plus accept/reject, and that raw and golden-normalized scores are both reported alongside 95% bootstrap CIs.

### Trade-Offs

- **Review only automated-grader-passing PRs (with imputed failures) vs. review all PRs?** Gating on the automated grader saves substantial maintainer hours and is well-supported when false negatives are rare (3.7% across 27 checked issues), but requires a spot-check and appendix correction to prove the imputation does not skew results.
- **Waive PR testing requirements vs. require full repo-grade tests from agents?** Waiving test requirements avoids unfairly penalizing agents that were never prompted to write tests, but makes the benchmark strictly more lenient than real open-source maintenance.

### Common Mistakes & Anti-Patterns

- Having researchers or non-maintainers grade PR mergeability instead of active repository maintainers who own long-term code health.
- Reporting raw human-review merge rates without a blinded golden human baseline—making reviewer strictness indistinguishable from agent weakness.
- Comparing task pass rates across studies with wildly different patch sizes (~17 LOC vs. >500 LOC) as if they measured the same difficulty tier.

### Knowledge Connections

- **[updates] ai-engineering** (evaluate-ai-systems): Provides a concrete gold-standard blueprint for calibrating human-in-the-loop LLM evaluation via blinded golden patches, peer-bonused domain experts, and structured rejection rubrics.
- **[extends] grab-replaying-merged-changes-kb** (anti-leakage-fairness-and-rubric): Complements Grab's ART-06 historical MR replay methodology by showing how historical merged PRs can also serve directly as a blinded human-noise calibration baseline.

---

## 3. Why Test-Passing AI PRs Get Rejected: Severity Taxonomy and Cross-Model Trajectories

- **Original heading:** Reasons for Rejection
- **URL:** https://software-engineering-brain.vercel.app/articles/metr-swe-bench-prs-not-merged#rejection-taxonomy-and-model-trajectories

> **Plain idea:** Passing unit tests does not just miss stylistic polish—maintainers rejected test-passing AI PRs for both severe core-functionality bugs and widespread code-quality failures. Disaggregating rejections reveals that newer models improved along very different axes, and GPT-5 suffered far more code-quality rejections than Anthropic models.

### Full Theory & Reasoning

To look inside the black box of why automated-grader-passing PRs fail real code review, METR categorizes every outcome into five ordered tiers from least severe to most severe (Figure 3, stacked to 100% of all tasks per model): (1) `Pass` (passed automated grader and accepted by maintainers); (2) `Code quality` (e.g., verbose implementations, poor style, failing to follow repository standards); (3) `Other failure` (uncategorized/undocumented maintainer rejections); (4) `Breaks other code` (solves the stated issue while touching unrelated code and introducing breakages); (5) `Core functionality failure` (fails to genuinely resolve the issue or contains functional bugs despite passing the SWE-bench unit tests); and (6) `Failing automated grader`.

Inspecting Figure 3 alongside the authors' model-by-model narrative reveals non-monotonic progress that scalar automated scores completely hide. Moving from `Claude 3.5 Sonnet (Old)` to `Claude 3.7 Sonnet` produced a large jump in maintainer pass rate, yet simultaneously increased the share of patches flagged by maintainers for `Core functionality` failures despite passing the automated grader—showing that stronger test-solving ability can generate more plausible-looking patches that satisfy existing unit tests while still missing the true fix.

The next transition—`Claude 3.7 Sonnet` to `Claude 4 Opus`—produced minimal improvement in final maintainer merge rate, yet represented major underlying progress: a large block of tasks shifted out of failing the automated grader and into failing only on `Code quality`. Then, from `Claude 4 Opus` to `Claude 4.5 Sonnet`, gains were primarily about cleaning up `Code quality`, which converted earlier code-quality rejections into actual maintainer merges. Meanwhile, `GPT-5` stood out sharply in the breakdown: despite matching Claude Opus 4 and Claude Sonnet 4.5 closely on overall automated-grader pass rate, GPT-5 was substantially weaker at `Code quality` than Anthropic's models, resulting in a visibly larger code-quality rejection band and a much lower maintainer merge rate.

METR accompanies Figure 3 with four concrete GitHub maintainer review screenshots (Figures 4–7) grounding each failure mode in real repository reviews: Figures 4 and 5 exemplify rejections driven by `Code quality`, Figure 6 illustrates a test-passing PR rejected for `Core functionality` failure, and Figure 7 demonstrates a PR rejected for `Breaks other code`. Together, the quantitative breakdown and qualitative reviews prove that unit-test suites in mature repositories are systematically under-specified relative to both architectural/style conventions and edge-case functional correctness.

### Principle & Rule

- **Track Failure-Mode Migrations, Not Just Binary Pass Rates:** Decompose every coding-agent evaluation into severity-ordered buckets (Automated Grader → Core Functionality → Breaks Other Code → Code Quality → Merge) so model upgrades and prompt changes are evaluated on which failure mode they actually retire. *(A model upgrade can look flat on binary merge rate while massively shifting tasks from hard test failures to fixable code-quality issues—and two models with identical test scores can diverge sharply on maintainability.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Severity hierarchy of failure reasons (least to most serious): Code quality → Other failure → Breaks other code → Core functionality failure → Failing automated grader (Figure 3).
- Claude 3.5 Sonnet → Claude 3.7 Sonnet: large pass-rate increase, but also more cases where maintainers flagged core functionality issues despite passing the automated grader.
- Claude 3.7 Sonnet → Claude 4 Opus: minimal pass-rate improvement, but substantial progress moving issues from failing the automated grader to only bad code quality.
- Claude 4 Opus → Claude 4.5 Sonnet: mostly about improving code quality.
- GPT-5 is substantially weaker at code quality than Anthropic models.
- Figures 4 & 5 show example rejections for code quality; Figure 6 shows core functionality rejection; Figure 7 shows breaking other code.

**What we infer for engineering:**
- Different rejection buckets require completely different engineering remedies: `Code quality` rejections are prime targets for automated linters, repo `AGENTS.md` style guides, and self-review passes, whereas `Core functionality` rejections on test-passing PRs reveal weak test specifications that demand stronger adversarial/property tests or human design review.
- Selecting a coding model solely by SWE-bench Verified leaderboard rank can backfire badly if a model matches SOTA on automated tests while generating heavy code-quality review burden (as seen with GPT-5 in this sample).

*The failure-bucket remediation matrix below is an original creation mapping METR's exact rejection categories to concrete engineering controls in CI and agent harnesses.*

### Worked Example (Original Created Example): Routing Agent PR Rejections to Targeted Harness Fixes by Severity Bucket

- **Scenario:** Your engineering team switches from Model X to Model Y because Model Y scores higher on SWE-bench Verified, yet maintainer PR rejection rates jump by 15%.
- **Implementation:** Tag every rejected AI PR over two sprints using METR's severity buckets (`code_quality`, `breaks_other_code`, `core_functionality`) and map each bucket to its matching engineering fix instead of blindly swapping prompts.

```text
REJECTION BUCKET DIAGNOSIS -> TARGETED INTERVENTION
-----------------------------------------------------------------
[1] Code Quality (verbose, style/convention drift)
    -> Add strict repo linters/formatters to agent loop + concise AGENTS.md rules
    -> Run a dedicated critique/refactor pass before opening the PR
[2] Breaks Other Code (collateral edits outside issue scope)
    -> Enforce diff-scope guardrails + run affected-module integration tests in CI
[3] Core Functionality (passes unit tests, still wrong fix)
    -> Strengthen acceptance tests (edge cases, invariants, regression tests)
    -> Require specification clarification / human design check before implementation
```

- **Outcome:** Instead of abandoning a capable model or burning time on generic prompt tweaks, the team converts `Code quality` rejections into merges via linter/convention loops while tightening test suites where `Core functionality` leaks occur.

### How to Apply Step by Step

1. Add a mandatory lightweight rejection-reason label (`code-quality`, `breaks-other-code`, `core-functionality`, `other`) to internal AI PR review templates.
2. Chart stacked outcome distributions per model version (mirroring METR's Figure 3) whenever evaluating a new frontier model before rolling it out org-wide.
3. Attack `Code quality` spikes with deterministic linters, repository style guides, and automated self-review passes before humans ever see the PR.
4. Audit every `Core functionality` rejection on a test-passing PR as a test-suite defect as well as an agent defect—turn the missed edge case into a permanent regression test.

- **Where to use:** Model selection bake-offs, coding-agent harness debugging, and post-mortem analysis of noisy AI PR queues.
- **When NOT to use:** Over-classifying trivial 1-line typo fixes or forcing heavy 20-category taxonomies that reviewers abandon; keep the core 3–4 buckets crisp.
- **Verification check:** Verify that after adding linter/convention gates, the `Code quality` rejection band shrinks measurably without pushing failures upward into `Breaks other code` or `Core functionality`.

### Trade-Offs

- **Pick the model with highest automated-test score vs. highest maintainer-merge / lowest code-quality rejection?** A model that passes tests with messy, non-idiomatic diffs (like GPT-5 in METR's single-shot sample) shifts work onto senior reviewers; unless automated linting/refactoring closes that gap cheaply, a slightly lower-scoring but cleaner model can deliver higher net engineering velocity.
- **Optimize prompts for code quality vs. enforce quality deterministically in CI/linters?** Prompt guidance helps with idiomatic design and avoiding verbosity, while deterministic linters and static checks catch formatting, typing, and repo-standard violations reliably without burning extra review cycles.

### Common Mistakes & Anti-Patterns

- Evaluating model upgrades on a single scalar test-pass number, missing regressions where hidden core-functionality bugs grow alongside higher test pass rates (as in 3.5 → 3.7 Sonnet).
- Assuming all test-passing PR rejections are 'minor style nitpicks' when core functionality failures and unrelated-code breakages account for a major share of rejections.

### Knowledge Connections

- **[confirms] philosophy-design** (working-code-isnt-enough): Directly confirms Ousterhout's Ch. 3 core principle: patches that merely 'work' on unit tests still fail real-world maintainability and design standards.
- **[extends] google-sashiko-agentic-code-review** (review-bottleneck-and-llm-properties): Connects to Google's Sashiko (ART-05): the exact rejection modes METR surfaces (code quality, breaking unrelated code, subtle core bugs) explain why production code-review queues become the real bottleneck as AI patch volume scales.

---

## 4. Nine Robustness Checks, Wave-Order Econometrics, and the ~7× Time-Horizon Overstatement

- **Original heading:** Appendix A1–A9: Additional Results & Time Horizon Analysis
- **URL:** https://software-engineering-brain.vercel.app/articles/metr-swe-bench-prs-not-merged#robustness-checks-and-time-horizon-overstatement

> **Plain idea:** Across nine appendix stress tests, the headline level gap never goes away: it holds unconditionally, conditionally, unnormalized, across all three repos, after false-negative correction, and with zero wave-order bias (p = 0.665). Translated into task duration, Claude Sonnet 4.5 drops from a ~50-minute automated-grader time horizon to just ~8 minutes under maintainer merge (~7× overstatement)—while every trend-slope claim proves statistically fragile.

### Full Theory & Reasoning

METR's nine appendices systematically dismantle potential methodological objections to the level gap while candidly exposing the fragility of trend-rate estimates. First, **Appendix A1 (Conditional Maintainer Merge Rate)** removes the no-false-negative imputation entirely by measuring only the share of automated-grader-passing patches merged by maintainers; AI-generated passing patches are merged at a substantially lower rate than human golden patches. **Appendix A2 (Sample Representativeness)** verifies that automated-grader pass rates on METR's 3-repo, n=95 subset (`scikit-learn`, `Sphinx`, `pytest`) align closely with the full n=500 SWE-bench Verified dataset, ruling out task-difficulty selection bias. **Appendix A3 (False Negative Correction)** relaxes the zero-false-negative assumption using the pooled 1/27 (3.7%) false-negative rate estimated from 31 automated-grader-failing patches across 27 issues (pooled across models due to small sample size); the corrected maintainer curve remains virtually unchanged.

Second, **Appendices A4–A7** probe normalization, model selection, and repository heterogeneity. Under **A4 (Raw Unnormalized Pass Rates)**—without dividing by the 68% golden baseline—maintainer merge rates sit at roughly one-third to one-half of automated-grader pass rates, with a raw improvement-rate difference of 15.5 pp/yr (the source prose does not report an exact raw pp average level gap or standard errors for these unnormalized figures); **A5** confirms the same unnormalized pattern for Progress >= 80%. **A6 (SOTA Models Only)** delivers a critical warning on trend claims: restricting the regression to models that were state-of-the-art at release shrinks the trend gap and renders it statistically non-significant. Similarly, **A7 (Results by Repository)** shows that the level gap holds cleanly across all three repositories (`scikit-learn`, `Sphinx`, and `pytest`), whereas the slower improvement trend holds for `Sphinx` and `pytest` but is noisy and does not hold for `scikit-learn`.

Third, **Appendix A8 (Ordering Effects, Table 1)** tests whether reviewing multiple models' PRs for the same issue across waves biased maintainers harsher or more lenient over time. Because each review wave included any single issue at most once, METR regresses binary merge decisions (0/1) on wave number across `N = 329` automated-grader-passing reviewed patches (explicitly excluding imputed failures) with both Model Fixed Effects (`Model FE: Yes`), Issue Fixed Effects (`Issue FE: Yes`), and heteroskedasticity-robust standard errors. Under this specification, a **negative** wave coefficient would indicate that seeing an issue repeatedly made maintainers harsher, whereas a **positive** wave coefficient would indicate greater leniency. The regression yields a wave coefficient of `0.016` (SE: `0.037`), `p = 0.665` (rounded to `0.67` in prose), and a partial R² for wave of just `0.0008` (rounded to `0.001` in prose)—showing no evidence of ordering bias.

Finally, **Appendix A9 (Time Horizon Analysis)** translates pass rates into the Kwa et al. (2025) `T50` time horizon—the human task completion duration at which a logistic regression of pass rate against log task duration predicts 50% success—taking the geometric mean of SWE-bench's task-duration ranges (e.g., 15 min–1 hr) without Kwa et al.'s task families or task weighting. The level distortion is dramatic: **Claude Sonnet 4.5** exhibits an approximately **50-minute** time horizon under the automated grader, but only an approximately **8-minute** time horizon under maintainer merge decisions—roughly a **7× overstatement**. Yet METR heavily caveats the time-horizon trend plot (Appendix Figure 12): because SWE-bench Verified has narrow task-duration dispersion requiring extrapolation, the 95% confidence interval for the difference in doubling time spans from **−158 months to +2 months**—far too wide and design-sensitive to draw any confident conclusion about whether time-horizon growth is slower under maintainer review.

### Principle & Rule

- **Stress-Test Every Evaluation Metric Across Subsets, Confounders, and Non-Linear Scales:** Before trusting an evaluation headline, verify sample representativeness, check reviewer ordering bias via fixed-effects regression, test sensitivity to normalization and SOTA-only subsets, and inspect how percentage-point gaps amplify on non-linear scales like task time horizons. *(A 24 pp accuracy drop can look modest on a linear percentage chart while translating into a ~7× collapse in effective task time horizon—and rigorous sensitivity checks prevent over-claiming noisy trend slopes.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- A1: Conditional merge rate among automated-grader-passing patches avoids false-negative assumptions and stays lower for AI than golden patches.
- A2: n=95 subset (scikit-learn, Sphinx, pytest) closely tracks full n=500 SWE-bench Verified automated pass rates.
- A3: Pooled 1/27 (3.7%) false-negative correction (from 31 patches across 27 issues) yields similar maintainer pass rates.
- A4 & A5: Unnormalized maintainer merge rates are roughly 1/3 to 1/2 of automated grader rates with a 15.5 pp/yr trend gap (source prose does not state an exact raw pp level gap or SEs); raw Progress >=80% shows the same pattern.
- A6 & A7: Restricting to SOTA-at-release models makes the trend gap smaller and statistically non-significant; level gap holds in all 3 repos, but trend gap holds in Sphinx/pytest and is noisy/absent in scikit-learn.
- A8 (Table 1): Because each wave includes any single issue at most once, wave-order linear regression of binary merge (0/1) with Model FE + Issue FE and heteroskedasticity-robust SE on N=329 automated-grader-passing reviewed patches (excluding imputed failures) gives Wave = 0.016 (SE: 0.037), p = 0.665 (text: 0.67), Partial R² = 0.0008 (text: 0.001); a negative wave coefficient would indicate harsher reviewing and a positive coefficient greater leniency.
- A9: Kwa et al. (2025) T50 logistic regression on log geometric-mean duration (no task families/weighting): Claude Sonnet 4.5 has ~50-min automated-grader horizon vs. ~8-min maintainer horizon (~7× overstatement); doubling-time difference 95% CI is −158 months to +2 months (heavily caveated).

**What we infer for engineering:**
- Because logistic pass-rate curves decay steeply with log task duration, even a moderate linear accuracy shortfall (~24 pp) maps into a massive multiplicative collapse (~7×) in autonomous task length—explaining why agents shine on tiny 5–10 minute patches yet stumble on hour-long real tickets.
- Running a wave-order fixed-effects check (`merge ~ wave + Model FE + Issue FE`) is an inexpensive, high-credibility audit any team should run whenever reviewers evaluate multiple candidate agents on the same historical issues.

*The robustness-audit script blueprint below is an original creation encoding METR's Appendix A1–A9 checks (conditional rate, wave-order FE regression, per-repo stability, and T50 horizon comparison).*

### Worked Example (Original Created Example): 4-Check Robustness Audit for Internal Multi-Wave Agent Evaluations

- **Scenario:** Your evaluation team finished a 300-PR blinded review study across 4 repos and 4 models, and stakeholders question whether reviewer fatigue, repo skew, or normalization distorted the conclusions.
- **Implementation:** Run four automated robustness checks before publishing: (1) conditional merge rate among test-passing PRs, (2) wave-order linear regression with Model + Issue fixed effects and robust SEs, (3) per-repo and SOTA-only sensitivity splits, and (4) T50 task-duration horizon logistic fit.

```text
# 1. Ordering-bias check (Appendix A8 style, statsmodels)
import statsmodels.formula.api as smf
ols = smf.ols('merged ~ wave + C(model) + C(issue_id)', data=reviewed_passing_df).fit(cov_type='HC1')
print('Wave coef:', round(ols.params['wave'], 4), 'p:', round(ols.pvalues['wave'], 3))
# Target: |coef| near 0, p > 0.10, partial R^2 ~ 0.001

# 2. Time-horizon T50 comparison (Appendix A9 style)
# logit(P(pass)) = b0 + b1 * log(geom_mean_minutes) -> T50 = exp(-b0 / b1)
# Compare T50_automated_grader vs T50_maintainer_merge; report bootstrap 95% CIs!
```

- **Outcome:** Leadership sees immediately which claims survive every robustness slice (level gaps and T50 compression) and which claims are underpowered (noisy slope comparisons), preventing over-confident forecasts.

### How to Apply Step by Step

1. Report both raw unnormalized merge rates and golden-normalized rates, plus the conditional merge rate among automated-grader-passing PRs (A1, A4).
2. Verify subset representativeness against the full benchmark/backlog distribution before generalizing (A2), and spot-check ~25–30 grader-failing patches to bound the false-negative rate (A3).
3. Run a wave-order regression controlling for Model FE and Issue FE (`merged ~ wave + C(model) + C(issue)`) whenever reviewers inspect multiple models on the same issues (A8).
4. Slice findings by repository and SOTA-only subsets (A6–A7), and translate linear pass-rate gaps into task-duration horizons (`T50`) while flagging extrapolation CIs transparently (A9).

- **Where to use:** Rigorous AI evaluation reports, capability-forecasting models, and multi-repository engineering benchmark audits.
- **When NOT to use:** Tiny pilot samples (<20 tasks) where logistic T50 extrapolation or multi-repo slicing lacks degrees of freedom—report simple descriptive counts instead of unstable regressions.
- **Verification check:** Confirm that your report explicitly separates findings robust across all appendix slices from fragile findings (wide CIs or subset-dependent slopes).

### Trade-Offs

- **Report percentage-point pass rates vs. T50 time-horizon equivalents?** Percentage-point pass rates are tightly bounded and non-parametric, whereas T50 horizons make real-world impact vivid (~50 min vs. ~8 min) at the cost of higher extrapolation sensitivity when task-duration spread is narrow.
- **Pool false-negative rate across all models vs. estimate per-model false negatives?** Pooling across models (as METR did with 1/27 = 3.7%) avoids blowing up variance on a small check set, at the assumption that no single model disproportionately triggers grader false negatives.

### Common Mistakes & Anti-Patterns

- Publishing a dramatic doubling-time or trend-divergence headline when its 95% confidence interval spans −158 to +2 months or collapses once filtered to SOTA models.
- Assuming a 24 pp gap on a linear scale means only a ~25% drop in real task complexity when logistic task-duration horizons compress by ~7×.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Extends AIE Ch. 3 evaluation methodology with econometric robustness practices (fixed-effects wave checks, pooled false-negative sensitivity, and non-linear T50 horizon distortion).
- **[extends] dan-luu-agentic-testing** (experiment-setup-and-overall-findings): Reinforces Dan Luu's ART-02 emphasis on skeptical empirical auditing: both studies show how surface metrics hide major underlying failure modes until probed with controlled checks.

