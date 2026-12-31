# ART-49 · We are Changing our Developer Productivity Experiment Design

> Why widespread agentic AI adoption broke METR's task-level randomized controlled trial through two-layer selection bias, async multitasking, and attrition—and the six-method measurement portfolio replacing it.

- **Author / Organization:** Joel Becker, Nate Rush, Tom Cunningham, David Rein, and Khalid Mahamud · METR
- **Published:** 2026-02-24
- **Track:** Engineering Practice
- **Original Source:** https://metr.org/blog/2026-02-24-uplift-update/
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/metr-developer-productivity-experiment-design
- **Verification Proof:** 10/10 independent Q&A · Ledger 13/15 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Measuring the true productivity impact of AI coding tools with task-level randomized controlled trials (RCTs) stops working once agentic tools become deeply integrated into daily engineering workflows: developers refuse to work without AI, censor high-uplift tasks before randomization, skip AI-disallowed assignments, alter output quality, and multitask asynchronously while waiting for agents—silently biasing raw speedup estimates downward.
- **Target audience:** Engineering leaders, developer-experience (DX) and productivity teams, AI evaluation researchers, and staff engineers designing internal AI adoption trials or interpreting published AI coding uplift studies.
- **Central argument:** Although METR's August 2025–February 2026 follow-up RCT flips direction from its early-2025 slowdown (+19%) toward modest raw speedups (-18% for repeat participants, -4% for new participants), escalating developer opt-out, 30%–50% pre-randomization task censoring, a $150/hr-to-$50/hr pay cut, and async multi-agent workflows make the raw numbers only a downward-biased lower bound—forcing a shift from a single self-selected task RCT to a multi-method portfolio combining intensive high-compliance RCTs, fixed-task RCTs, observational telemetry, structured time-use surveys, task evals, and developer-level experiments.
- **Progression:** The report contrasts METR's early-2025 slowdown benchmark with raw late-2025/early-2026 follow-up results (including the timeline plot), diagnoses two severe selection biases (developer opt-out and 30%–50% task censoring) alongside four secondary measurement confounders (task substitution, quality divergence, differential attrition, async agent timing), grounds those failure modes in verbatim developer quotes, and lays out six redesigned measurement tracks plus full cohort dataset details.

### How to Explain to Humans

Imagine trying to measure how much faster Uber is than walking by paying volunteers to flip a coin before every trip—heads you take Uber, tails you walk. Once people get used to Uber, avid riders quit the study and the remaining ones quietly stop submitting 20-mile airport trips because walking would be agony, leaving mostly 2-block errands in the coin-flip pool. Your stopwatch will still record valid times, yet it will massively underestimate how much faster Uber actually is.

### How LLMs Should Operationalize This

Use this article as an experimental-validity audit protocol whenever designing or interpreting AI developer-productivity studies: never read raw task-level RCT speedups at face value without auditing recruitment refusal rates, pre-randomization task censoring, incentive changes, post-randomization arm-specific attrition, task-type substitution, output quality deltas (tests/docs), and concurrent asynchronous agent time accounting; triangulate across fixed-task RCTs, short high-compliance intensive trials, observational telemetry (commits/transcripts), structured time-use surveys, and autonomous task evals.

## Core Principles

- **High Tool Utility Breaks Voluntary Self-Selected RCTs:** Once a tool delivers perceived 10× gains on specific tasks, letting volunteers opt out of participation or filter submitted tasks systematically strips the highest-uplift work from the sample, attenuating measured speedup toward zero.
- **Wall-Clock Task Time Breaks Under Concurrent Async Agents:** When engineers run multiple agents concurrently or switch to unrelated tasks while waiting for an agent, naive task-level duration ceases to measure true human effort or net throughput.
- **Triangulate Productivity Across Complementary Instruments:** No single measurement design survives fast-moving AI adoption intact; combine high-compliance intensive RCTs, fixed-task benchmarks, observational commit/transcript data, time-use studies, and autonomous task evals.
- **Measurement Methodology Has a Capability Shelf Life:** As AI capabilities and developer expectations shift from early-2025 assistants to late-2025/2026 coding agents, experimental designs that were valid six months earlier can silently turn into unreliable proxies.

---

## 1. From +19% Slowdown to Unreliable Speedup: Why Raw Follow-Up Numbers Are Only a Lower Bound

- **Original heading:** Introduction, uplift_timeline.png & Details of the productivity study
- **URL:** https://software-engineering-brain.vercel.app/articles/metr-developer-productivity-experiment-design#rct-results-and-selection-reversal

> **Plain idea:** METR's follow-up RCT (Aug 2025–Feb 2026) swung from a +19% slowdown in early 2025 to point estimates of -18% (repeat developers) and -4% (new developers)—yet METR refuses to claim those numbers as the true speedup because widespread selection effects and wide confidence intervals make them weak, downward-biased evidence.

### Full Theory & Reasoning

In its earlier landmark paper (collecting data from February to June 2025 across 16 experienced open-source developers completing 246 tasks at $150/hour), METR found that allowing AI tools caused tasks to take 19% longer (summarized as a ~20% slowdown), with a confidence interval spanning +2% to +39%. To track how rapidly improving models and agentic workflows changed that effect over time, METR launched a larger follow-up randomized controlled trial in August 2025 running through February 2026.

The follow-up study scaled to 57 experienced open-source contributors (median 10 years of experience) across 143 repositories and 800+ tasks (precisely 827 tasks in the timeline chart), paid $50/hour to work on their own open-source repositories under the same task-level 50/50 randomization into 'AI allowed' or 'AI disallowed' arms. The cohort combined two distinct groups: 10 repeat participants from the original study (contributing 137 tasks) and 47 newly recruited developers (contributing 690 tasks) drawn from a more diverse set of repositories—including smaller, more greenfield, and less mature codebases.

On paper, the raw point estimates reversed sign from slowdown to speedup: repeat participants showed an estimated -18% change in completion time (confidence interval -38% to +9%), while newly recruited participants showed an estimated -4% change (confidence interval -15% to +9%). Both intervals still cross 0%, and critically, participant interviews and surveys led METR to conclude that the follow-up dataset gives an unreliable signal of current productivity impact.

Three structural distortions undermine the raw estimates: an upsurge in developers refusing to participate because they will not work without AI, selection effects aggravated by cutting hourly pay from $150/hour to $50/hour, and unreliable task-time measurements among developers using multiple AI agents concurrently. METR judges from participant conversations that early-2026 developers are likely more sped up than in early 2025, and that the true speedup among excluded developers and tasks could be much higher—while explicitly warning against substituting developer self-reports, which METR's earlier study already demonstrated can be quite unreliable.

### Principle & Rule

- **Treat Biased RCT Estimates as Directional Bounds, Never Point Truths:** Whenever selection bias and wide confidence intervals contaminate an experiment, publish the bias direction and treat raw numbers as a lower/upper bound rather than quoting the point estimate as settled fact. *(Reporting a clean-looking '-18%' or '-4%' headline without exposing missing cohorts, incentive shifts, and overlapping confidence intervals misleads engineering leaders into bad tooling and headcount decisions.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Early-2025 study (Feb–Jun 2025; chart: 246 tasks, 16 devs; $150/hr) found AI caused tasks to take +19% longer (CI +2% to +39%; summarized in opening sentence as a 20% slowdown).
- Follow-up study (Aug 2025–Feb 2026; $50/hr) includes 57 experienced OSS devs (median 10 years experience) across 143 repos and 800+ tasks: 10 repeat devs (chart: 137 tasks) at -18% (CI -38% to +9%) and 47 new devs (chart: 690 tasks) from smaller, more greenfield, less mature repos at -4% (CI -15% to +9%).
- Three primary unreliability reasons highlighted upfront: (1) developers choosing not to participate to avoid working without AI, (2) selection effects from lowering pay from $150/hr to $50/hr, and (3) unreliable time measurements for developers running multiple AI agents concurrently.
- True speedup could be much higher among selected-out devs/tasks, yet self-reported very high speedups remain unreliable per METR's earlier study; full datasets for both studies are publicly linked.

**What we infer for engineering:**
- The 14-percentage-point gap between repeat developers (-18%) and newly recruited developers (-4%)—even though new developers worked on smaller, more greenfield repos—shows how strongly cohort composition, learning curves, and repo maturity can confound cross-wave comparisons.
- METR's decision to halt and publicly invalidate its own follow-up methodology before drawing headline conclusions is a model of scientific integrity that internal engineering DX teams rarely match when measuring AI ROI.

*The experiment validity scorecard below is an original reporting template demonstrating how engineering teams should present RCT uplift estimates alongside bias bounds instead of bare percentages.*

### Worked Example (Original Created Example): Bias-Bounded Reporting Card for an Internal AI Coding Trial

- **Scenario:** An engineering organization runs a voluntary 6-week AI coding RCT and sees a raw -9% cycle-time reduction (CI -21% to +5%) after a quarter of senior engineers declined to join the no-AI control arm.
- **Implementation:** Publish a structured validity header above the point estimate listing cohort composition, opt-out rate, CI crossing zero, incentive changes, and explicit bias direction so executives do not treat -9% as an exact ROI number.

```text
EXPERIMENT VALIDITY HEADER (INTERNAL AI TRIAL Q1)
-------------------------------------------------
Raw Point Estimate   : -9% task time (95% CI: -21% to +5% -> crosses 0%)
Cohort Split         : Repeat power-users (n=12) vs New adopters (n=38)
Control Opt-Out Rate : 26% declined control arm (heavy AI users over-represented)
Task Censoring Audit : 38% admitted withholding 'AI-obvious' boilerplate tickets
Bias Direction       : DOWNWARD (raw -9% is a conservative lower bound on speedup)
Executive Decision   : DO NOT extrapolate exact ROI; launch fixed-task + telemetry track
```

- **Outcome:** Leadership avoids both false-negative underinvestment (mistaking a censored -9% for weak impact) and false-positive hype (relying on uncalibrated self-reports).

### How to Apply Step by Step

1. Report confidence intervals, task counts, developer counts, and cohort splits (repeat vs. new, mature vs. greenfield repos) alongside every headline productivity percentage.
2. Keep participant incentives and recruitment criteria constant across longitudinal waves; if pay or participation rules change (e.g., $150/hr to $50/hr), flag the wave break explicitly.
3. Audit participant opt-out reasons and post-study survey responses before claiming causal magnitude, and label the direction of expected bias (lower vs. upper bound).
4. Never replace a biased RCT estimate with raw developer self-reports without independent behavioral calibration.

- **Where to use:** Publishing or reviewing longitudinal AI productivity studies, internal DX rollouts, and vendor ROI whitepapers.
- **When NOT to use:** Do not treat wide, zero-crossing confidence intervals or non-comparable study waves as statistically decisive proof of either a slowdown or a massive speedup.
- **Verification check:** Confirm every internal or external productivity report explicitly states sample sizes (devs + tasks), 95% CI, opt-out/compliance rate, and whether confounding biases push the estimate upward or downward.

### Trade-Offs

- **Lower per-hour compensation ($50/hr vs. $150/hr) to expand sample size vs. pay premium rates for strict compliance?** Cutting hourly pay tripled developer headcount (16 to 57 devs, 246 to 827 tasks), reducing sampling variance, but weakened compliance incentives and increased selection bias—proving that a larger biased sample can be less informative than a smaller high-compliance sample.
- **Publicly publish noisy follow-up data with caveats vs. quietly wait for a redesigned experiment?** Publishing the raw numbers, datasets, and exact failure diagnosis prevents the community from misusing the outdated early-2025 +19% result as timeless truth while transparently warning against over-interpreting the -18%/-4% follow-up.

### Common Mistakes & Anti-Patterns

- Citing METR's early-2025 +19% slowdown or late-2025 -18%/-4% point estimates out of context as definitive 2026 ground truth while ignoring selection bias and zero-crossing confidence intervals.
- Assuming that enlarging an experiment from 246 to 800+ tasks automatically yields a more trustworthy causal estimate when recruitment and task-submission filters systematically shift.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Updates AIE Ch. 3 by showing how real-world longitudinal AI evaluations can invalidate themselves within months as tool adoption shifts participant compliance.
- **[extends] booking-experiment-interference-randomization** (sutva-interference-reframing): Parallels Booking.com's experimentation findings: clean randomization math collapses whenever behavioral feedback loops violate independence or uniform compliance.

---

## 2. Two-Layer Selection Bias: Developer Opt-Out and 30%–50% Pre-Randomization Task Censoring

- **Original heading:** Wider adoption of AI has made it more difficult to measure task-level productivity & Selected developer quotes
- **URL:** https://software-engineering-brain.vercel.app/articles/metr-developer-productivity-experiment-design#two-layer-selection-bias

> **Plain idea:** As agentic tools like Claude Code and Codex went mainstream in 2025, METR's coin-flip task design broke at two gates before randomization even happened: power users declined to join the study at all, and 30%–50% of enrolled developers quietly held back their biggest AI-accelerated issues so they wouldn't be forced to do 20-hour grinds manually.

### Full Theory & Reasoning

METR's task-level RCT protocol required open-source developers to pre-specify each upcoming issue, submit the task description for 50/50 randomization into 'AI allowed' or 'AI disallowed', and log completion time. That design worked well in early 2025 when AI tools were optional helpers with modest perceived upside. Throughout 2025, however, rapid adoption of agentic tools—specifically Claude Code and Codex—dramatically raised developers' baseline expectations of AI uplift, breaking both stages of sample intake.

Layer 1 is developer-level recruitment and retention selection bias: an increasing share of experienced developers simply refused to commit to doing 50% of their coding without AI, even when paid $50/hour to work on tasks of their own choosing. One developer from the original early-2025 study captured the dilemma when invited back: "I'm torn. I'd like to help provide updated data on this question but also I really like using AI!" As a result, the study systematically loses the most optimistic and active AI adopters—precisely the subgroup of greatest interest. While reducing pay from $150/hour to $50/hour also contributed, METR's interviews and surveys indicate that higher expected AI uplift was the primary driver.

Layer 2 is task-level pre-randomization censoring among developers who did enroll: in surveys, 30% to 50% of participants admitted choosing not to submit certain tasks because they did not want to risk drawing the 'AI disallowed' condition. One new-study developer stated bluntly: "I found I am actually heavily biased sampling the issues … I avoid issues like AI can finish things in just 2 hours, but I have to spend 20 hours. I will feel so painful if the task is decided as AI-disallowed." Another compared working without AI to losing modern transit: "my head's going to explode if I try to do too much the old fashioned way because it's like trying to get across the city walking when all of a sudden I was more used to taking an Uber."

Together, these two filters create a self-reinforcing non-stationarity trap. Even if selection currently affects a minority share of developers and tasks (capping the bias magnitude somewhat today), it selectively amputates the right tail of AI productivity—the 10× issues and power-user workflows. Worse still, as model capabilities and developer expectations continue climbing, opt-out and task censoring will intensify further, progressively eroding the internal and external validity of voluntary self-selected task RCTs.

### Principle & Rule

- **Eliminate Pre-Randomization Task Filtering:** Never allow participants to cherry-pick which work items enter a randomization pool when one treatment arm feels significantly more painful than the other; freeze the full backlog or assign tasks externally before randomizing. *(Randomization only guarantees unbiased causal estimates over the pool that actually enters the lottery; if participants strip out 10×-uplift issues beforehand, the lottery measures only the residual low-uplift slice.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Follow-up study started in August (2025) with 10 repeat devs + 47 new devs paid $50/hr; tasks pre-specified and randomized to 'AI allowed' or 'AI disallowed'.
- Throughout 2025, open-source devs increasingly adopted agentic tools such as Claude Code and Codex.
- Primary bias 1: recruitment & retention worsened as devs refused to do 50% of work without AI even at $50/hr on self-chosen tasks; missing most optimistic/active AI adopters. Pay cut ($150/hr to $50/hr) contributed, but expected AI uplift was primary per interviews/surveys.
- Primary bias 2: 30% to 50% of surveyed developers chose not to submit some tasks because they did not want to do them without AI, systematically omitting high-uplift tasks.
- Three verbatim quotes included: early-2025 dev ('I'm torn...'), new dev avoiding 2h-AI vs. 20h-manual issues, and new dev comparing non-AI work to walking across the city after getting used to Uber.

**What we infer for engineering:**
- Pre-randomization censoring creates an ironic paradox in AI evaluation: the better AI tools become, the harder it gets to keep a voluntary no-AI control group intact—causing naive RCTs to look *less* impressive right as real-world utility surges.
- Internal company trials can detect task censoring quantitatively by comparing each participant's submitted-to-randomized ticket ratio against their total merged PRs during the study window.

*The backlog-freeze intake check below is an original audit script pattern showing how to detect and block pre-randomization cherry-picking in internal engineering trials.*

### Worked Example (Original Created Example): Backlog-Coverage Audit to Detect Pre-Randomization Task Censoring

- **Scenario:** A platform team runs an internal task-level AI experiment across 40 engineers and wants to verify whether participants are quietly routing high-uplift boilerplate migrations outside the randomization queue.
- **Implementation:** Cross-check every merged PR authored by enrolled engineers during the study window against the randomized task ledger, flagging any cohort with <85% backlog coverage or skewed issue-size distribution between submitted and unsubmitted PRs.

```text
# Audit pre-randomization censoring across enrolled engineers
for dev in enrolled_devs:
    merged_prs = fetch_merged_prs(dev, window=study_dates)
    submitted  = [pr for pr in merged_prs if pr.id in randomized_ledger]
    coverage   = len(submitted) / max(len(merged_prs), 1)
    unsub_ai_tags = count_boilerplate_or_migration_prs(set(merged_prs) - set(submitted))
    if coverage < 0.85:
        flag_censoring_risk(dev, coverage=coverage, omitted_high_uplift=unsub_ai_tags)
# Gate: if >15% of enrolled devs have coverage < 0.85, switch to frozen-sprint or fixed-task RCT
```

- **Outcome:** Surfaces hidden task censoring numerically in Week 1 rather than discovering via exit surveys after 800 tasks are collected.

### How to Apply Step by Step

1. Measure both recruitment refusal rate (invited vs. enrolled, segmented by prior AI usage intensity) and pre-randomization task coverage (submitted tasks vs. total completed PRs).
2. Freeze the sprint backlog or issue queue *before* randomization so participants cannot withhold 2h-vs-20h tasks selectively.
3. Include an anonymous mid-study compliance survey explicitly asking what share of tasks participants withheld to avoid the AI-disallowed arm.
4. If censoring exceeds ~15%–20% or heavy AI users opt out disproportionately, stop interpreting the voluntary task RCT as an unbiased estimate and pivot to fixed-task or observational designs.

- **Where to use:** Any randomized study of developer tooling where the treatment is strongly preferred by experienced practitioners (AI coding agents, modern IDEs, automated test generators).
- **When NOT to use:** Early-stage or low-adoption tools where developers are genuinely indifferent between treatment and control arms and no psychological switching pain exists.
- **Verification check:** Verify that enrolled participants match the prior AI-usage distribution of the target population and that >=85% of their real-world tasks during the trial window entered the randomization pool.

### Trade-Offs

- **Allow developers to pick their own real-world repo issues vs. force full-backlog randomization?** Self-selected tasks maximize ecological realism and participant autonomy, but open a wide door for 30%–50% pre-randomization censoring once AI creates dramatic per-task speed gaps (e.g., 2h vs. 20h).
- **Randomize 50/50 AI-allowed vs. AI-disallowed vs. asymmetric randomization (e.g., 80/20 AI-allowed)?** A 50/50 split maximizes statistical power per task, but maximizes participant refusal when working without AI feels like walking instead of taking an Uber; asymmetric splits reduce refusal pain at the cost of requiring more total tasks for equal precision.

### Common Mistakes & Anti-Patterns

- Assuming 'participants chose tasks before knowing the coin flip' guarantees zero selection bias—participants still filter out high-AI-leverage tasks *before* the coin flip to avoid the 50% risk of manual pain.
- Ignoring recruitment non-response rates and analyzing only the compliant volunteers, which systematically erases the most active AI adopters from the findings.

### Knowledge Connections

- **[confirms] ai-engineering** (ai-architecture-user-feedback): Confirms AIE Ch. 10's emphasis on selection and sampling bias in human behavioral feedback: users who opt in or selectively submit data systematically distort ground-truth distributions.
- **[extends] pragmatic-programmer** (pragmatic-projects): Extends PRAG Ch. 9's guidance on pragmatic teams and realistic measurement by showing why human workflow habits resist artificial control-group restrictions.

---

## 3. Four Secondary Confounders: Task Substitution, Quality Shift, Arm Attrition, and Async Agent Multitasking

- **Original heading:** Wider adoption of AI has made it more difficult to measure task-level productivity (Secondary Problems)
- **URL:** https://software-engineering-brain.vercel.app/articles/metr-developer-productivity-experiment-design#secondary-confounders-and-measurement-drift

> **Plain idea:** Even if no developer opted out or censored tasks, measuring raw 'time to finish a task' still drifts away from real productivity for four reasons: agents change *which* tasks people attempt, change *how good* the output is (code, tests, docs), trigger drop-offs in the no-AI arm, and let developers work on other tasks while agents run in the background.

### Full Theory & Reasoning

Beyond the two headline selection biases, METR documented four secondary methodological problems that—while individually judged smaller in magnitude—combine to make the central time-delta estimate a poor proxy for true developer productivity impact.

First, task-type substitution: developers reported attempting different kinds of tasks when working with agentic AI, leaning into AI's strengths. METR highlights two distinct consequences: (a) the mix of tasks inside the study diverges from real-world tasks outside the study, and (b) time differences measured within the study may no longer represent true value differences because the underlying tasks being substituted carry different engineering value.

Second, output quality divergence: for a given task, developers reported that the quality of the final work differed between the 'AI allowed' and 'AI disallowed' conditions—including differences in subjective code quality as well as the amount of documentation or automated tests they chose to write. A completion-time metric implicitly assumes identical deliverables across both arms; whenever one arm ships better tests/docs or incurs hidden technical debt, raw duration conflates speed with quality trade-offs.

Third, post-randomization differential attrition: some developers were less likely to finish tasks they had already submitted once those tasks were randomized to the 'AI disallowed' condition—in the extreme case, one developer did not complete *any* of the tasks assigned to 'AI disallowed'. Fourth, asynchronous agent time-accounting distortion: with autonomous coding agents, developers reported difficulty measuring time spent on a task because they frequently switched to an unrelated task while waiting for the agent to finish (and, as noted in the introduction, a fraction of developers run multiple AI agents concurrently). Wall-clock elapsed time overstates human effort when agents run asynchronously, whereas active human attention time undercounts agent-driven throughput unless concurrency is explicitly tracked.

### Principle & Rule

- **Control for Quality, Attrition, and Concurrency Whenever Measuring Agentic Time:** Decompose agentic productivity metrics into four orthogonal signals—active human time, concurrent throughput (wall-clock across parallel streams), arm-specific completion rate, and blind output-quality scores (code, tests, docs)—rather than single-task wall-clock duration. *(Single-task duration silently breaks when agents shift task scope, alter test/doc depth, cause control-arm dropouts, or unlock asynchronous parallel multitasking.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Four less-severe secondary problems documented in follow-up study: (1) Task-type substitution leaning on AI strengths -> task-selection differs inside vs. outside study AND within-study time differences may not represent value differences.
- (2) Output quality differences between AI-allowed and AI-disallowed for a given task (subjective code quality, amount of documentation or tests created).
- (3) Lower completion rates for submitted tasks randomized to AI-disallowed; one developer did not complete *any* tasks assigned to the AI-disallowed condition.
- (4) Challenging to report task time with agentic tools because developers worked on unrelated tasks while waiting for agents (plus intro note: unreliable time measurements for developers running multiple AI agents concurrently).

**What we infer for engineering:**
- Asynchronous multi-agent work converts software engineering from a single-threaded latency problem into a multi-stream throughput problem: a task taking 45 minutes of wall-clock time while consuming only 8 minutes of human steering across 3 parallel agent branches delivers >5× effective human-hour throughput even if single-task wall-clock looks flat.
- Differential non-completion in the AI-disallowed arm requires intent-to-treat (ITT) or survival/censoring analysis; simply dropping unfinished AI-disallowed tasks from the denominator biases the no-AI baseline to look artificially fast.

*The 4-channel telemetry schema below is an original data model illustrating how to separate wall-clock duration, active human time, concurrency, completion status, and blind quality scoring.*

### Worked Example (Original Created Example): Multi-Channel Task Telemetry Schema for Async Agentic Studies

- **Scenario:** An engineer launches two Claude Code agents on separate tickets while manually reviewing a PR during agent wait windows; a naive single timer would either double-count time or misattribute idle wait time.
- **Implementation:** Record separate fields for active human focus minutes, background agent runtime, concurrent active task count, completion outcome (including abandoned tasks for ITT analysis), and blind reviewer rubric scores for code, tests, and docs.

```text
{
  "task_id": "oss-4192",
  "arm": "ai_allowed",
  "status": "completed",                 // completed | abandoned | blocked (keep for ITT!)
  "wall_clock_min": 64,                  // start to PR ready
  "human_active_min": 19,                // foreground human steering/review only
  "agent_async_min": 45,                 // background agent execution
  "avg_concurrent_tasks": 2.3,           // parallel tasks worked during wait windows
  "blind_quality_rubric": {
    "code_quality_1_5": 4,
    "tests_added_loc": 118,
    "docs_updated": true
  }
}
```

- **Outcome:** Reveals both latency and human-effort throughput gains, catches control-arm attrition immediately, and detects whether speedups came at the expense of tests or code quality.

### How to Apply Step by Step

1. Track task completion status by arm and compute arm-specific attrition rates; never silently drop uncompleted AI-disallowed tasks from analysis (report ITT and sensitivity bounds).
2. Separate active human attention time from wall-clock elapsed time and record concurrent tasks/agents running in parallel.
3. Add blinded code-review scoring covering code quality, test coverage, and documentation depth so deliverables are comparable across arms.
4. Log task category/complexity tags to detect whether AI-allowed sessions shift toward different task types than baseline work.

- **Where to use:** Controlled engineering experiments and developer productivity studies involving asynchronous coding agents (Claude Code, Codex, background SWE agents).
- **When NOT to use:** Purely synchronous autocomplete benchmarks where developers cannot step away or multiplex unrelated work during single-token completions.
- **Verification check:** Verify that completion rates between AI-allowed and AI-disallowed arms are reported explicitly, that concurrent tasks do not double-count human hours, and that blind quality rubrics accompany every speed metric.

### Trade-Offs

- **Simple self-logged single stopwatch vs. granular active-time + concurrency + blind quality telemetry?** A single stopwatch is cheap to collect, but fails catastrophically under async agents and quality shifts; granular multi-channel telemetry increases instrumentation overhead and reviewer cost while preserving interpretability.
- **Drop incomplete tasks (per-protocol) vs. include unfinished tasks via intent-to-treat / censoring bounds?** Per-protocol analysis looks cleaner, but when a developer completes zero AI-disallowed tasks, dropping failures systematically removes the hardest no-AI tasks and understates AI speedup.

### Common Mistakes & Anti-Patterns

- Equating wall-clock task duration with human effort when developers multiplex unrelated work or orchestrate multiple background coding agents simultaneously.
- Excluding abandoned AI-disallowed tasks from the denominator without flagging differential attrition or running sensitivity bounds.

### Knowledge Connections

- **[confirms] ai-engineering** (evaluate-ai-systems): Confirms AIE Ch. 4: single-metric evaluation misses multi-dimensional trade-offs—speed metrics must always be paired with quality, completion, and human-effort dimensions.
- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Updates FSA2 Ch. 6 on measuring engineering characteristics by illustrating how unmeasured quality shifts (tests, docs, subjective code quality) distort raw velocity telemetry.

---

## 4. Redesigning Productivity Measurement: METR's Six-Pronged Research Portfolio

- **Original heading:** Other means of measuring productivity
- **URL:** https://software-engineering-brain.vercel.app/articles/metr-developer-productivity-experiment-design#multi-method-measurement-portfolio

> **Plain idea:** Because developer productivity is a critical input to forecasting AI R&D acceleration and no single experiment design survives rapid agent adoption, METR is replacing sole reliance on self-selected task RCTs with six complementary tracks: intensive high-pay experiments, observational commits/transcripts, structured time-use surveys, fixed-task RCTs, autonomous task evals, and developer-level randomization.

### Full Theory & Reasoning

METR frames developer productivity measurement not merely as a DevEx curiosity, but as an important input to understanding AI R&D acceleration. Recognizing that capability gains themselves break older experimental instruments, METR lays out six concrete lines of research—each trading off internal validity, ecological realism, compliance, and statistical power differently.

First, **more intensive experiments**: running shorter, high-intensity trials—and potentially paying higher hourly rates—to restore high compliance and curb both developer opt-out and task censoring. Second, **observational data**: analyzing real-world AI usage without imposing artificial control-group pain, spanning macro aggregate statistics (noting that approximately 4% of GitHub commits are already authored by Claude Code) down to fine-grained interaction transcripts (citing Sarkar, 2025), alongside continued longitudinal observation of METR's open-source developer pool.

Third, **questionnaires paired with time-use studies**: while acknowledging that self-reported productivity counterfactuals are biased and difficult to interpret, METR remains optimistic that carefully designed survey instruments combined with structured time-use diaries can extract useful signals. Fourth, **fixed-task experiments**: stepping back from METR's original innovation (letting developers choose their own repository tasks before randomization) to a simpler controlled setup where participants complete a standardized fixed task with or without AI—completely eliminating pre-randomization task censoring and task-type substitution at the cost of narrower ecological breadth.

Fifth, **autonomous task evaluations**: continuing METR's core benchmark work measuring how reliably AI agents complete software tasks autonomously, which directly informs the ceiling of agent-driven productivity. Sixth, **developer-level experiments**: randomizing at the participant level (each developer uses AI for *all* tasks or *none*) rather than at the task level. METR highlights the exact statistical trade-off: developer-level randomization alleviates task-level censoring, but makes developer-level recruitment selection worse (even fewer devs want 100% no-AI) and reduces statistical power compared to within-developer task pairing. METR concludes with a lasting operational rule: as model capabilities continue advancing, capability and productivity measurement techniques themselves must be continuously redesigned.

### Principle & Rule

- **Match Measurement Design to Compliance Reality and Triangulate:** Never stake strategic AI-productivity conclusions on one experimental design; pair at least one high-internal-validity intervention (fixed-task or intensive high-compliance RCT) with real-world observational traces and autonomous task evals. *(Every individual method has an irreducible blind spot—self-selected RCTs censor tasks, fixed-task RCTs narrow realism, developer-level RCTs lose power and amplify opt-out, observational data lacks clean counterfactuals, and surveys suffer perception bias—so only cross-method convergence yields trustworthy estimates.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Frames developer productivity impact as an important input to AI R&D acceleration.
- Lists six planned measurement directions: (1) More intensive experiments (shorter intense runs, possibly higher pay rates for compliance), (2) Observational data (aggregate stats such as ~4% of GitHub commits authored by Claude Code, fine-grained transcripts such as Sarkar (2025), and observing METR's OSS pool), (3) Questionnaires paired with time-use studies despite self-report counterfactual biases, (4) Fixed-task experiments instead of developer-chosen tasks, (5) Autonomous task evals, and (6) Developer-level randomization (all-AI vs. no-AI per dev).
- Explicitly states developer-level randomization trade-off: alleviates task-level selection, worsens developer-level selection, and has lower statistical power to detect productivity effects.
- Concludes that as model capabilities increase, METR expects to continue redesigning capability and measurement techniques.

**What we infer for engineering:**
- For enterprise engineering organizations (where forcing 50% no-AI sprints on senior staff is culturally infeasible), the highest-leverage immediate triad is: (1) quarterly 2-day fixed-task benchmark sprints on real repo snapshots, (2) passive observational telemetry (PR/commit attribution + agent session transcripts), and (3) structured weekly time-use diaries auditing where saved hours actually go.
- Watching macro adoption indicators like Claude Code reaching ~4% of GitHub commits serves as an early-warning sensor for when voluntary no-AI control groups become impossible to recruit.

*The quarterly 3-pillar engineering measurement blueprint below is an original synthesis operationalizing METR's six-method portfolio for an internal product-engineering organization.*

### Worked Example (Original Created Example): Quarterly 3-Pillar AI Productivity Measurement Program

- **Scenario:** A VP of Engineering with 120 engineers wants credible quarterly numbers on AI coding-agent ROI without triggering revolt by banning AI for half of every sprint.
- **Implementation:** Combine a paid 1-day intensive fixed-task benchmark (eliminating task censoring), passive git/transcript observational tracking (zero workflow friction), and a calibrated time-use diary + autonomous repo eval suite.

```text
QUARTERLY AI PRODUCTIVITY TRIANGULATION STACK
=============================================
[Pillar 1: Causal Core]  Intensive Fixed-Task Sprint (1 day/quarter, high incentive)
  - 24 engineers randomized to 4 standardized historical repo issues (AI vs No-AI)
  - Blind PR quality grading (correctness, tests, docs) -> zero task censoring

[Pillar 2: Wild Reality] Continuous Observational Telemetry (100% of org, 0 friction)
  - Track AI-authored commit share, session transcripts, multi-agent concurrency,
    rework/revert rates, and post-merge incident rates

[Pillar 3: Frontier & Allocation] Repo Task Evals + Structured Time-Use Study
  - Monthly autonomous agent pass rate on 50 frozen internal repo issues
  - 1-week structured time-use diary showing how freed hours reallocate
    (coding vs code review vs architecture vs waiting on CI)
```

- **Outcome:** Delivers unbiased causal anchors from fixed tasks, real-world adoption truth from observational traces, and bottleneck visibility from time-use diaries—without invalidating the study through opt-outs.

### How to Apply Step by Step

1. Replace long voluntary task-level coin-flip trials with short, high-incentive intensive experiments or standardized fixed-task benchmarks to guarantee high compliance.
2. Instrument passive observational telemetry (AI commit attribution, agent transcripts, rework rates) so real-world power users are never excluded from measurement.
3. Pair observational data with structured time-use diaries rather than bare 'how much faster do you feel?' survey questions.
4. Maintain a frozen internal suite of autonomous task evals and revisit the entire measurement methodology every 6 months as agent capabilities evolve.

- **Where to use:** AI labs forecasting AI R&D acceleration, DevEx/platform teams measuring internal coding-agent impact, and empirical software engineering researchers.
- **When NOT to use:** Avoid developer-level randomization when sample sizes are small (<100 developers) or when heavy AI users will disproportionately refuse the 100% no-AI arm.
- **Verification check:** Confirm your measurement program combines at least two orthogonal methods (e.g., fixed-task/intensive causal test + observational telemetry) and documents explicit trade-offs for each method's blind spots.

### Trade-Offs

- **Task-level randomization vs. Developer-level randomization?** Task-level randomization gives high statistical power (within-person pairing) but suffers 30%–50% task censoring; developer-level randomization cures task censoring but makes developer opt-out much worse and sharply lowers statistical power.
- **Fixed-task experiments vs. Real-world observational telemetry?** Fixed-task experiments restore clean causal comparison and zero task censoring, but miss long-lived codebase familiarity and task substitution; observational data captures authentic workflows (like ~4% Claude Code GitHub commits and fine-grained transcripts) at the cost of lacking an explicit randomized counterfactual.

### Common Mistakes & Anti-Patterns

- Relying solely on uncalibrated developer self-report surveys ('I feel 3× faster') without time-use diaries or behavioral anchors.
- Switching blindly from task-level to developer-level randomization without accounting for the drop in statistical power and spike in recruitment refusal.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Expands AIE Ch. 3's evaluation toolbox with six concrete empirical tracks tailored specifically to human+agent developer productivity.
- **[extends] metr-swe-bench-prs-not-merged** (benchmark-vs-maintainer-gap): Complements METR's SWE-bench mergeability analysis: while autonomous task evals are one pillar of METR's six-method portfolio, eval pass rates must still be grounded against real-world repository acceptance and human productivity data.

---

## Diagrams & Visual Models

### Figure 1 (Inspected Chart: uplift_timeline.png) — METR RCT Timeline: Early-2025 Slowdown vs. Selection-Biased Late-2025/Early-2026 Speedup

- **What it shows:** Change in task completion time when AI is allowed across two study windows: Initial study (Feb–Jun 2025, 16 devs, 246 tasks) at +19% slowdown (CI +2% to +39%) versus Follow-up study (Aug 2025–Feb 2026) split into Repeat participants (10 devs, 137 tasks) at -18% (CI -38% to +9%) and New participants (47 devs, 690 tasks) at -4% (CI -15% to +9%), annotated with an upward green arrow noting true speedups were likely higher due to selection effects.
- **How to read:** Negative percentages (above the 0% solid line) represent AI speedup (less time); positive percentages (below 0%) represent slowdown (more time). Vertical error bars show confidence intervals; note that both follow-up bars cross 0% and sit beneath the upward green arrow showing downward selection bias.
- **Key insight:** Raw estimates flipped from +19% slowdown to -18% (repeat) and -4% (new), yet wide zero-crossing CIs and severe upward selection bias mean the chart supports only a conservative lower bound—not a precise speedup magnitude.

```text
Change in time when AI allowed
   ^
-50%|     INITIAL STUDY               |          FOLLOW-UP STUDY ($50/hr)
    |     ($150/hr, Feb-Jun 2025)     |          (Aug 2025 - Feb 2026)
-40%|                                 |       T  (-38%)        ^
-30%|  [Speedup]                      |       |                | True speedup
-20%|                                 |  [*] -18% Repeat       | likely higher
    |                                 |   |  (137 tasks,       | (selection
-10%|                                 |   |   10 devs)   T -15%|  bias)
  0%|=================================|===|==============|=====================
+10%|         T (+2%)                 |   ┴ (+9%)       [*] -4% New (690 tasks,
+20%|        [*] +19% Initial         |                  ┴ (+9%)     47 devs)
    |         |  (246 tasks, 16 devs) |
+30%|  [Slow] |                       |
+40%|         ┴ (+39%)                |
    +---------------------------------+----------------------------------------
    Feb 2025                 Jun 2025  Aug 2025                        Feb 2026
```

### Figure 2 (Causal Bias Schematic — Original Synthesis) — How Two-Layer Selection & Four Confounders Attenuate Measured AI Speedup

- **What it shows:** The end-to-end funnel showing where high-uplift developers and tasks leak out before randomization (recruitment opt-out + pay cut, then 30%–50% task censoring) and how four post-randomization distortions (task substitution, quality shift, AI-disallowed attrition, async multi-agent timing) corrupt the final raw estimate.
- **How to read:** Trace top-to-bottom from the real-world OSS developer pool to the observed RCT estimate. Each side-exit arrow removes high-uplift signal (biasing speedup downward), while bottom boxes distort the remaining measured durations.
- **Key insight:** Randomization protects only the narrow slice of low-pain tasks and moderate-adoption developers that survive both pre-randomization gates—turning an unbiased coin flip into a downward-biased lower bound.

```text
      [ Real-World Experienced OSS Developers (Claude Code / Codex era) ]
                                      |
        +-----------------------------+----------------------------+
        | GATE 1: Recruitment/Retention                            v (LOST)
        |   $150/hr -> $50/hr + refuse 50% no-AI  -->  [ Most active / optimistic
        |                                                AI adopters opt out ]
        v
      [ Enrolled Cohort: 57 devs across 143 repos ]
                                      |
        +-----------------------------+----------------------------+
        | GATE 2: Pre-Randomization Censoring                      v (LOST)
        |   30%–50% of devs withhold issues       -->  [ 2h-AI vs 20h-manual
        |   ('Uber vs walking' pain)                     high-uplift tasks omitted ]
        v
      [ Residual Pool Enters 50/50 Coin Flip (AI-Allowed vs AI-Disallowed) ]
                                      |
        +-----------------------------+----------------------------+
        | POST-RANDOMIZATION CONFOUNDERS                           |
        |  1. Task-type substitution (time != value)               |
        |  2. Output quality divergence (code, tests, docs)        |
        |  3. Differential attrition (1 dev finished 0 no-AI)      |
        |  4. Async multi-agent multitasking breaks task clock     |
        +-----------------------------+----------------------------+
                                      v
      [ Raw Estimate (-18% repeat / -4% new) = Unreliable Lower Bound ]
```

## METR's Productivity Measurement Portfolio: Comparing Six Methodologies

| Method | Causal Strength & Selection Risk | Realism & Power | Primary Blind Spot / Trade-Off |
| --- | --- | --- | --- |
| Self-selected task RCT (METR 2025 design) | High within-sample validity, but broken by dev opt-out & 30%–50% task censoring | High repo realism & high statistical power (within-dev pairing) | Systematically omits top AI adopters and 10× uplift tasks; async timing noise |
| More intensive experiments (shorter + higher pay) | Restores compliance and curbs selection bias via stronger incentives | High realism on real tasks; shorter observation window | Higher cost per task; may still miss multi-week workflow adaptation |
| Fixed-task experiments | Eliminates pre-randomization task censoring and task-type substitution | Clean apples-to-apples comparison; lower ecological breadth | Standardized tasks may not reflect deep familiarity with long-lived codebases |
| Developer-level randomization (all-AI vs. no-AI) | Alleviates task-level selection, but worsens developer-level opt-out | Real workflows per dev; substantially lower statistical power | Hardest to recruit 100% no-AI control arm; noisy between-developer variance |
| Observational data (commits, transcripts, OSS pool) | No artificial control-arm opt-out, but lacks randomized counterfactual | Maximum real-world scale (~4% GitHub commits by Claude Code; Sarkar 2025 traces) | Confounded by unobserved task difficulty and self-selection into AI tools |
| Questionnaires + time-use studies & autonomous task evals | Surveys capture perceived uplift & time allocation; evals measure agent ceiling | Broad coverage & repeatable longitudinal tracking | Self-reported counterfactuals are unreliable; autonomous evals != full human+AI loop |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#evaluation-methodology** (2026-02-24): Demonstrates in Feb 2026 that voluntary task-level RCTs for AI coding tools degrade rapidly once agentic adoption surges (30%–50% task censoring, heavy-user opt-out), requiring triangulation across fixed-task RCTs, intensive high-compliance trials, observational commit/transcript data, time-use studies, and autonomous task evals.
- **[CONFIRMS] ai-engineering#evaluate-ai-systems** (2026-02-24): Confirms that single headline metrics and developer self-reports fail to capture real AI system impact: task completion time is simultaneously distorted by task-type substitution, output quality divergence (code, tests, docs), differential attrition, and concurrent asynchronous agent multitasking.
- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-02-24): Updates engineering governance measurement for the 2026 agentic era: naive cycle-time benchmarks collapse under self-selection and unmeasured quality shifts, so governance must pair causal spot-checks with passive observational telemetry and explicit quality rubrics.
