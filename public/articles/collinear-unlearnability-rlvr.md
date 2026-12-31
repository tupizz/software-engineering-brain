# ART-15 · Unlearnability in RLVR: What More Samples Reveal About Hard Tasks

> Measuring GRPO post-training on 8,139 MATH tasks with 256 rollouts per checkpoint separates genuine prompt-level stuckness from sampling noise, slow learning, and reward-parser bugs.

- **Author / Organization:** Chinmaya Andukuri and Guga Gogia · Collinear
- **Published:** 2026-10-27
- **Track:** Applied AI & Experimentation
- **Original Source:** https://blog.collinear.ai/p/unlearnability-in-rlvr-what-more
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/collinear-unlearnability-rlvr
- **Verification Proof:** 10/10 independent Q&A · Ledger 14/17 extracted (1 skipped)

## Understanding the Article

- **Problem solved:** Post-training teams using RL with Verifiable Rewards (RLVR) and GRPO struggle to decide which hard prompts to keep, filter out, or train differently. Coarse evaluation budgets (8–32 rollouts) blur together four distinct phenomena: sampling noise, slow-but-steady learning, reward-parser format bugs, and genuinely persistent task-level stuckness.
- **Target audience:** Applied AI researchers, LLM post-training engineers running GRPO/RLVR pipelines, evaluation engineers designing difficulty-filtering curricula, and ML platform leads auditing reward verifiers.
- **Central argument:** When evaluated at high resolution (256 rollouts per prompt every 20 steps), persistent RLVR unlearnability is real and highly reproducible across training seeds (94.9% agreement), yet starting difficulty alone cannot explain it. Instead, a prompt's fate hinges on whether correct rollouts pile up densely enough inside early GRPO groups (>=2/8 in the first 20 steps), while ~20% of 0/256 prompts still get learned, hardest learned tasks keep climbing at step 100, and ~10% of apparently stuck prompts are actually strict-parser grading artifacts.
- **Progression:** The study opens with formal definitions and GRPO experimental design on Qwen-2.5-0.5B across 8,139 MATH level 1–4 tasks, demonstrates how 256-rollout measurement eliminates 8-sample binomial distortion to expose a clean bimodal learned-vs-stuck split (35% stuck), proves 94.9%–95.5% cross-seed stability while showing base difficulty ranks outcomes (AUC 0.83) without fully explaining them, tracks checkpoint trajectories revealing slow continued learning (+18/256 in the final 20 steps) and ~20% recovery among 0/256 tasks, links learning to early within-group signal density (>=2/8 correct in steps 1–20 predicting 83% learning on base-unsolved prompts), and closes with two rigorous appendices auditing parser format artifacts (190/1,904 stuck prompts) and rollout-budget asymmetry.

### How to Explain to Humans

Think of 8-sample RL evaluation like looking at distant stars with blurry binoculars: a prompt with a 10% true solve rate looks completely dead (0/8) 43% of the time. Switching to a 256-rollout telescope brings the sky into focus—35% of hard tasks really do stay stuck across seeds, ~20% of tasks the base model never solved still wake up during training, the hardest learned tasks are still climbing when the run stops, ~10% of 'stuck' tasks were actually marked wrong by a pedantic grader, and what separates learning from stagnation at fixed difficulty is whether a prompt hits at least 2 right answers in the same 8-sample group early on.

### How LLMs Should Operationalize This

Apply this study whenever designing RLVR/GRPO data filters, curricula, or reward verifiers: (1) measure base difficulty with high rollout budgets (hundreds of samples, e.g., 256) rather than 8–32 because baseline difficulty estimation is far more sensitive to N than final outcome evaluation; (2) never blindly drop 0-base-solve prompts because ~20% become learned (likely aided by cross-task transfer); (3) diagnose stuck tasks by auditing programmatic parsers for strict-format false negatives before blaming model capacity; (4) monitor early within-group positive density (>=2/8 correct in steps 1–20) and remaining late-step slope (+18/256) to distinguish unspent compute from sparse-signal starvation.

## Core Principles

- **Measure With a Bigger Telescope Before Filtering Hard Prompts:** Low-N rollout budgets (8–32 samples) severely misclassify near-threshold tasks and distort difficulty rankings; evaluate base difficulty with hundreds of rollouts before discarding prompts.
- **Difficulty Ranks Outcomes Well Without Explaining Them:** High ROC AUC (0.83) proves easier tasks tend to learn more often, not that equally difficult tasks share the same fate; within the hardest band, learnability remains nearly a coin toss.
- **Zero Base Solves Do Not Mean Unlearnable:** Roughly 20% of prompts with 0/256 base solves cross the 10% learned threshold during mixed-pool GRPO—likely rescued in part by cross-task weight updates—and the hardest learned tasks keep gaining even at step 100.
- **Early Within-Group Positive Density Separates Learning From Stagnation:** Stuck prompts still produce occasional correct answers; what sharply predicts learning at fixed difficulty is piling up multiple correct rollouts (>=2 of 8) inside the same training batch early in training.
- **Audit Reward Parsers Before Declaring Prompts Unlearnable:** Strict format parsers silently convert valid model solutions into zero-reward, perfectly seed-reproducible 'stuck' tasks (~10% of stuck prompts here), making verifier auditing mandatory before architectural or curriculum interventions.

---

## 1. High-Resolution RLVR Measurement and the Bimodal Learned-vs-Stuck Split

- **Original heading:** Definitions, Introduction, Background & What changes when we measure difficulty with more attempts
- **URL:** https://software-engineering-brain.vercel.app/articles/collinear-unlearnability-rlvr#high-resolution-rlvr-measurement

> **Plain idea:** Evaluating hard math prompts with only 8 rollouts hides true capability behind massive binomial noise—a prompt with a 10% true solve rate returns 0/8 correct 43% of the time. Scaling evaluation to 256 rollouts drops that false-zero risk to 1e-12 and exposes a sharp bimodal split where 35% of difficult tasks stay stuck after 100 GRPO steps.

### Full Theory & Reasoning

Selecting tasks for Reinforcement Learning with Verifiable Rewards (RLVR) requires distinguishing prompts that will respond to training from those that will stall through the entire run—ideally before burning GPU compute. Prior work by Chen, He, and Zhao (2026) [1] documented an 'unlearnability phenomenon' in math RLVR where certain tasks remain poorly solved even under multiple targeted interventions, attributing the stall to gaps in the model's representations. Yet interpreting apparent stagnation demands disentangling three separate factors: starting task difficulty, finite-sample measurement uncertainty (formalized as a sampling-budget reliability problem by Chakma et al., 2026 [7]), and persistent prompt-model learning barriers.

Collinear formalizes the study around eleven explicit definitions (presented in the article's Definitions table): RLVR checks task success programmatically (here, final answers to math problems); GRPO (Group Relative Policy Optimization, Shao et al. 2024 [2]) computes each online RL update from the spread of rewards across a group of attempts at the same prompt; the base policy is `Qwen-2.5-0.5B`; a rollout/attempt is one sampled model response; a group is 8 attempts per prompt in one training step; a step is one GRPO optimizer update (100 steps total); a checkpoint is a saved model state captured every 20 steps; solve rate is the fraction of correct attempts measured over 256 rollouts per checkpoint; a difficult task has base solve rate <10%; a learned task is a difficult task crossing >10% by step 100; and a stuck task is a difficult task staying below 10% after 100 steps.

Under GRPO, any training group whose 8 responses receive identical rewards yields zero relative reward advantages and therefore zero reward-based policy-gradient signal (distinct from KL and entropy regularization terms). Existing methods like Dynamic Sampling in DAPO (Yu et al., 2025 [3]) discard uniform-reward groups, while Online Difficulty Filtering (Bae et al., 2026 [4]) uses estimated pass rates to keep prompts likely to yield mixed outcomes. However, zero gradient in one group does not seal a prompt's fate because weight updates from other tasks can lift it (curriculum learning [5, 6]), whereas sporadic correct answers do not guarantee full learning [1]. To measure these dynamics cleanly, Collinear trains `Qwen-2.5-0.5B` for 100 GRPO steps on all 8,139 MATH training problems at levels 1–4, using 8 attempts per prompt and 1,024 prompts per step across 2 independent seeds (each task is seen 12–13 times per run, varying only by random ordering).

Raising evaluation resolution from n=8 to n=256 fundamentally alters what the 10% difficulty threshold can resolve. With n=8 attempts, falling below 10% occurs ONLY at 0/8 correct (since 1/8 = 12.5%); for a task with a true independent 10% solve probability, 8 samples produce 0 correct attempts with probability 0.43 (43%). With n=256 rollouts, the 10% boundary sits cleanly between 25 and 26 correct attempts, and the probability of observing 0/256 drops to 1e-12. Viewed through this 256-sample lens across all 8,139 tasks, post-trained performance exhibits a stark bimodal split among tasks starting below 10%: many surge past 10% (all the way up to 100%), while exactly 35% of difficult tasks never cross the 10% solve-rate threshold after 100 GRPO steps.

### Principle & Rule

- **Match Rollout Budget to the Statistical Resolution Your Threshold Demands:** Never classify tasks around a low pass-rate threshold (like 10%) using small training-group budgets (n=8); size offline evaluation rollouts (e.g., n=256) so binomial false-zero probabilities become negligible. *(When a threshold lies below 1/n, an estimator collapses into a noisy binary detector with massive false-zero error (43% at p=10%, n=8), obscuring whether a bimodal stuck population even exists.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Definitions table (inspected image): RLVR = programmatic verification; GRPO = online RL from spread of rewards across a group; Base policy = Qwen-2.5-0.5B; Group = 8 attempts per task per step; Step = 1 GRPO update (100 total); Checkpoint = saved every 20 steps; Solve rate = fraction over 256 attempts per checkpoint; Difficult <10% base; Learned >10% by end; Stuck <10% after 100 steps.
- Training setup: Qwen-2.5-0.5B trained for 100 GRPO steps on all 8,139 MATH level 1–4 training problems, 8 attempts/prompt, 1,024 prompts/step, repeated across 2 seeds (each task seen 12–13 times, differing only by random task ordering).
- Sampling math: At true 10% solve rate (independent attempts), n=8 puts <10% at only 0/8 correct with 0.43 probability of observing 0 correct; n=256 places 10% between 25 and 26 correct and drops P(0 correct) to 1e-12.
- Bimodal outcome: 35% of difficult tasks never cross 10% solve rate across 256 attempts after 100 GRPO steps, whereas learned difficult tasks climb beyond 10% up to 100%.
- Citations grounded in Background/Intro: Chen et al. [1] (arXiv:2605.16787, 2026), Shao et al. [2] (DeepSeekMath/GRPO, 2024), Yu et al. [3] (DAPO, 2025), Bae et al. [4] (Online Difficulty Filtering, EACL 2026), Bengio et al. [5] (2009), Florensa et al. [6] (2018), Chakma et al. [7] (arXiv:2609.40115, 2026).

**What we infer for engineering:**
- Because offline high-N profiling (e.g., 256 rollouts) runs strictly at inference speed without backprop or optimizer state, teams can afford high-resolution measurement on a stratified diagnostic slice—or full training pool on smaller models—before committing expensive multi-seed RL runs.
- Any threshold tau requires `n >> 1/tau` (typically at least 10x–25x `1/tau`) so confidence intervals do not straddle the filtering boundary; for a 5% threshold, even n=256 has ~13 expected successes, whereas a 1% threshold would need ~1,000+ rollouts.

*The rollout-budget sizing calculator below is an original engineering utility illustrating Collinear's binomial false-zero analysis for arbitrary target pass-rate thresholds.*

### Worked Example (Original Created Example): Binomial Rollout Budget Sizer for RLVR Difficulty Thresholds

- **Scenario:** Your post-training team wants to classify prompts around a `tau = 10%` difficulty cutoff before a GRPO run and must justify why reusing the `n = 8` training group size for offline classification is statistically broken.
- **Implementation:** Compute exact false-zero rates `(1 - tau)^n` and Wilson/binomial margin of error around `tau` across candidate budgets (`n = 8, 32, 128, 256`) to pick the minimum rollout count where near-threshold prompts separate cleanly.

```text
import math

def audit_rollout_budget(tau=0.10, budgets=(8, 32, 128, 256)):
    print(f"Threshold tau={tau:.0%}:")
    for n in budgets:
        p_zero = (1.0 - tau) ** n
        cutoff_k = math.floor(tau * n)
        se = math.sqrt(tau * (1.0 - tau) / n)
        ci95 = 1.96 * se
        print(f"  n={n:3d} | <tau iff k<={cutoff_k:2d} | P(0/{n} | p=tau)={p_zero:.2e} | 95% MoE=+/-{ci95:.1%}")

audit_rollout_budget(0.10)
# n=  8 | <10% iff k<= 0 | P(0/8)  =4.30e-01 | 95% MoE=+/-20.8%
# n= 32 | <10% iff k<= 3 | P(0/32) =3.43e-02 | 95% MoE=+/-10.4%
# n=128 | <10% iff k<=12 | P(0/128)=1.39e-06 | 95% MoE=+/- 5.2%
# n=256 | <10% iff k<=25 | P(0/256)=1.93e-12 | 95% MoE=+/- 3.7%
```

- **Outcome:** Makes the measurement floor undeniable before compute is spent: n=8 has a ±20.8% margin of error and 43% false-zero rate at tau=10%, whereas n=256 resolves the threshold between 25 and 26 hits with 1e-12 false-zero probability.

### How to Apply Step by Step

1. Write down explicit operational definitions for base policy, difficult task threshold `tau`, checkpoint cadence, learned task, and stuck task before launching RLVR experiments.
2. Run the binomial false-zero and margin-of-error check at your target `tau`; choose an offline evaluation budget `N` (such as 256 for `tau=10%`) where `P(0/N | p=tau) << 1%`.
3. Decouple the training group size (e.g., 8 attempts/prompt for GRPO step efficiency) from the diagnostic evaluation budget (e.g., 256 attempts/prompt every 20 steps).
4. Plot the full post-training solve-rate distribution of difficult tasks to verify whether outcomes split bimodally (learned vs. stuck) or shift uniformly.

- **Where to use:** Any RLVR/GRPO post-training benchmark, curriculum design, or difficulty-filtering pipeline in math, code generation, or formal verification.
- **When NOT to use:** Non-verifiable preference tuning (RLHF with subjective reward models) where binary independent pass-rate assumptions do not hold, or tiny smoke tests purely checking training loop plumbing.
- **Verification check:** Confirm that the chosen evaluation rollout budget `N` yields `P(0/N | p=tau) < 0.001` and places the cutoff `tau * N` well above 10 correct counts (e.g., 25–26 at `tau=10%, N=256`).

### Trade-Offs

- **256-rollout checkpoint evals vs. cheap 8-rollout online logging?** High-N evals multiply inference cost by 32x per checkpoint, but 8-rollout logs mislabel 43% of true-10% tasks as 0-solve and hide the bimodal split; spending inference compute on periodic checkpoints prevents much larger wasted RL training runs.
- **Full-pool 256-rollout measurement vs. stratified diagnostic subset?** Measuring all 8,139 prompts is feasible for a 0.5B model and yields prompt-level cross-seed tables; for 70B+ models, a stratified 1,000–2,000 prompt diagnostic panel captures distribution shape and AUC trends at a fraction of the cost.

### Common Mistakes & Anti-Patterns

- Equating `0/8` training rollouts with 'impossible / unlearnable' when a true 10% prompt lands on `0/8` 43% of the time by pure chance.
- Assuming a group with zero GRPO reward advantage receives zero training influence across the run, ignoring both KL/entropy loss terms and cross-prompt weight updates.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Extends AIE Ch. 3 evaluation methodology with exact binomial resolution math for RLVR difficulty labeling (n=8 vs. n=256).
- **[updates] ai-engineering** (finetuning): Grounds AIE Ch. 7 post-training coverage with empirical GRPO dynamics across 8,139 verifiable math tasks.

---

## 2. Cross-Seed Reproducibility, Base-Difficulty AUC, and Rollout-Budget Asymmetry

- **Original heading:** Almost the same tasks remain stuck across runs & Appendix B: How robust is the difficulty result?
- **URL:** https://software-engineering-brain.vercel.app/articles/collinear-unlearnability-rlvr#reproducibility-and-difficulty-limits

> **Plain idea:** Almost the exact same tasks stay stuck across independent training seeds (94.9% agreement), proving unlearnability is a real prompt-level property rather than run luck. Base difficulty ranks outcomes well once measured cleanly (AUC 0.83 at 256 rollouts vs. 0.60 at 8), yet ranking is not explanation—inside the hardest band, two equally hard tasks are still a coin toss.

### Full Theory & Reasoning

A natural skepticism toward high-variance RL runs is that whichever prompts end up stuck might simply be unlucky victims of random data ordering or rollout sampling. Collinear rules that out decisively at 256-rollout resolution: across two independent GRPO runs with different data orderings, 94.9% of difficult tasks share the exact same learned-vs-stuck outcome, and 95.5% of tasks initially unsolved by the base model share the same final fate. The stuck subset is not random noise—it is a highly reproducible prompt-level property.

To test how much of that fate starting difficulty explains, the authors compute the Mann-Whitney / ROC AUC rank statistic predicting learned vs. stuck from base solve rate. Measurement resolution dramatically changes the apparent predictive power: measured from 8 base rollouts, AUC is just 0.60; at 32 rollouts (reported in Implications and Appendix B), AUC rises to 0.72; at 256 rollouts, AUC reaches 0.83 (agreeing across both seeds). Appendix B confirms this result is robust across choices of the difficulty threshold `tau` (holding around 0.83 at `tau=10%` with 300-resample 95% bootstrap CIs and rising as easier prompts are included).

Appendix B also uncovers a crucial operational asymmetry in rollout budgeting (tested via 400 draws of N-of-256 subsamples with ±1.96 SD 95% CIs): the rollout budget N matters FAR more when measuring starting base difficulty than when measuring the final post-training outcome. Subsampling base rollouts down to N=32 visibly degrades how well difficulty predicts the outcome, whereas keeping base difficulty fixed at 256 and subsampling final-checkpoint rollouts changes the relationship much less—because post-trained tasks have already split bimodally toward 0% or high solve rates, while base difficult tasks cluster tightly inside the 0%–10% band.

Most importantly, Collinear warns against conflating ranking power with explanatory power. An AUC of 0.83 means an easier task is very likely to outrank a harder task in learnability, NOT that two equally difficult tasks share the same fate. Bucketing tasks into narrow base-difficulty bands across 100 steps (with 95% CIs ±1.96 SEM across tasks) reveals three nuances: (1) the ratio of stuck to learned tasks increases smoothly toward harder bands; (2) even among learned tasks, easier bands improve faster during the first 20 GRPO steps than harder bands; and (3) easier bands still produce stuck tasks (just less often), while pulling a random prompt from the hardest band remains roughly a coin toss between stuck and learnable. Something beyond starting difficulty determines which hard prompts unlock.

### Principle & Rule

- **Spend Evaluation Rollouts Disproportionately on Baseline Difficulty—And Stratify Before Explaining:** Allocate your largest rollout budget to measuring base-policy difficulty (where tasks crowd into 0–10%) rather than final bimodal outcomes, and evaluate candidate predictors inside matched difficulty bands rather than trusting global ROC AUC alone. *(Baseline difficulty is compressed into a narrow band where low-N noise collapses AUC (0.60 vs. 0.83), while global AUC masks coin-toss variance among equally hard tasks.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Cross-seed agreement at 256 rollouts across two independent runs with different data orderings: 94.9% of difficult tasks and 95.5% of base-unsolved tasks share the exact same outcome.
- Mann-Whitney / ROC AUC of base difficulty predicting learned vs. stuck: 0.60 at 8 rollouts, 0.72 at 32 rollouts, and 0.83 at 256 rollouts (both seeds agree).
- Difficulty-banded 100-step trajectories (95% CIs ±1.96 SEM across tasks): stuck-to-learned ratio increases in harder bands; easier learned tasks rise faster in the first 20 steps; easier bands still contain stuck tasks; pulling a random task from the hardest band is still a coin toss between stuck and learnable.
- Appendix B: AUC holds across threshold tau (~0.83 at 10% and rises as easier prompts enter, 95% bootstrap CIs over 300 resamples); rollout budget N matters far more for measuring base difficulty than for measuring final outcome (400 draws of N-of-256, ±1.96 SD CIs).

**What we infer for engineering:**
- When inference budgets are tight, an asymmetric evaluation plan (e.g., 256 rollouts on the base checkpoint once, then 32–64 rollouts on intermediate checkpoints and 128–256 at the end) preserves almost all difficulty-prediction accuracy at a fraction of symmetric cost.
- Because cross-seed agreement reaches ~95%, running a 2-seed pilot on a representative prompt slice immediately separates deterministic prompt failures (worth investigating) from stochastic RL variance.

*The asymmetric evaluation schedule and within-band diagnostic checklist below are original engineering artifacts operationalizing Appendix B and Section 4.*

### Worked Example (Original Created Example): Asymmetric Rollout Budget & Cross-Seed Stability Audit Protocol

- **Scenario:** You have a fixed inference budget to evaluate a 2-seed GRPO run across 5 checkpoints and need both accurate base-difficulty stratification and verified cross-seed reproducibility.
- **Implementation:** Front-load 256 rollouts onto the shared base model (paid only once across both seeds), use 64 rollouts on intermediate checkpoints (steps 20, 40, 60, 80) to track slopes, and 128–256 rollouts at step 100, then compute cross-seed agreement both globally and inside narrow base-difficulty bands.

```text
ASYMMETRIC EVAL SCHEDULE (2 SEEDS, 5 CHECKPOINTS):
  Base policy (shared once) : N = 256 rollouts  -> clean base difficulty bands (AUC ~0.83)
  Steps 20, 40, 60, 80      : N =  64 rollouts  -> slope & early-velocity tracking
  Final Step 100 (Run A, B) : N = 128..256      -> bimodal learned/stuck classification

DIAGNOSTIC CHECKS:
  1. Global cross-seed agreement on difficult (<10%) tasks  (benchmark: ~95%)
  2. Within-band learned vs. stuck ratio (0%, 0-2%, 2-5%, 5-10%)
  3. Verify candidate predictors INSIDE each narrow band (avoid AUC confounding)
```

- **Outcome:** Cuts total evaluation rollouts by >50% compared to symmetric 256-every-checkpoint evaluation while preserving high-precision base difficulty estimates and unmasking within-band predictors.

### How to Apply Step by Step

1. Run at least two independent training seeds differing in random task ordering on your diagnostic benchmark to verify whether stuck prompts are reproducible or run noise.
2. Front-load your highest rollout budget (e.g., 256 samples) onto the base policy checkpoint before starting RL.
3. Compute both global Mann-Whitney/ROC AUC and narrow base-difficulty-band outcome tables so global ranking never hides coin-toss uncertainty inside hard bands.
4. Track sensitivity across multiple `tau` thresholds (e.g., 5%, 10%, 20%) with bootstrap CIs to ensure conclusions are not artifacts of a single cutoff.

- **Where to use:** Post-training ablations, curriculum predictor research, and RLVR reliability studies comparing multiple seeds or task-filtering heuristics.
- **When NOT to use:** Single-pass exploratory prototyping where you are still debugging reward-parser crashes or optimizer stability rather than studying task-level learnability.
- **Verification check:** Confirm that cross-seed agreement is reported both overall and inside narrow base-difficulty bands, and verify that any proposed learnability feature improves separation *within* fixed difficulty bands.

### Trade-Offs

- **Single seed with more steps vs. two seeds for reproducibility checks?** A second seed doubles RL compute, but without it you cannot tell whether 'unlearnable' tasks are consistent prompt failures (95% agreement) or fragile run-to-run drift; use 2 seeds on a diagnostic scale first.
- **Filtering solely by base difficulty vs. keeping a mix inside hard bands?** Base difficulty has strong global ranking power (AUC 0.83), making it a decent coarse prior, but because the hardest band is still a coin toss, hard-cutoff filtering discards roughly half of all learnable hard tasks.

### Common Mistakes & Anti-Patterns

- Citing a high global ROC AUC (like 0.83) as proof that base difficulty alone explains why specific hard prompts fail to learn.
- Spending equal rollout budgets on every checkpoint while starving the base policy at n=8 or n=32—the exact point where estimation error hurts most.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Demonstrates why rank correlation (AUC 0.83) must be paired with stratified within-band analysis and asymmetric sampling budgets in AI evals.

---

## 3. Slow Continued Learning on Hardest Tasks and 20% Recovery of 0/256 Prompts

- **Original heading:** The hardest tasks are learned, just slowly & Tasks the base model never solves still get learned
- **URL:** https://software-engineering-brain.vercel.app/articles/collinear-unlearnability-rlvr#slow-learning-and-zero-solve-recovery

> **Plain idea:** Hard tasks that look underwhelming at step 100 are often still climbing (+18/256 in the final 20 steps) long after easier tasks hit their ceiling—meaning unspent compute, not a hard capability wall. Even more surprisingly, ~20% of the ~1,016 prompts the base model solved 0 out of 256 times still cross the 10% threshold during training.

### Full Theory & Reasoning

Inspecting only the final checkpoint conceals how differently easy and hard tasks evolve across training. By evaluating every 20 steps and plotting each task's gain in correct rollouts (out of 256) against its base solve count—alongside the theoretical maximum gain line (`256 - # correct by base model`, with 95% CIs ±1.96 SEM for Run A)—Collinear shows that easier tasks rapidly saturate near their maximum possible improvement. In contrast, at low base solve rates, the checkpoint curves remain widely separated and are still actively climbing at step 100, gaining roughly +18/256 correct rollouts over just the final 20 steps (steps 80 to 100).

This slope changes how practitioners should interpret modest step-100 gains on very hard tasks: the remaining gap below the theoretical ceiling likely reflects unspent compute rather than a proven limit on learnability—directly corroborating Chakma et al. [7]. Cutting off RL runs prematurely and declaring slow-climbing tasks 'partially unlearnable' confuses training horizon with model incapacity.

The second major finding directly challenges standard offline pass-rate filtering: prompts the base model fails on 100% of attempts are not doomed. Out of roughly 1,016 MATH tasks where the base policy scores 0/256, about 20% cross the 10% success threshold after 100 steps of GRPO. Standard pass-rate filters drop these zero-solve tasks first on the assumption that uniform zero-reward groups contribute nothing and can never wake up.

Collinear carefully flags two caveats on this 20% zero-base recovery. First, observing 0/256 correct does not mathematically prove a true pass rate of 0%—it only upper-bounds the true rate below roughly 1.2% (small, yet nonzero). Second, it remains open whether these tasks are rescued by their own rare lucky rollouts or by cross-task transfer from weight updates on neighbouring problems. Citing Agrawal et al. (2026) [8] ('Off-Context GRPO'), where training vanilla GRPO exclusively on problems the model never solved yielded very little improvement, the authors note that updates from other solvable tasks likely help pull originally unsolvable prompts across the threshold.

### Principle & Rule

- **Keep Zero-Base Prompts in Mixed Pools and Judge Hard Tasks by Trajectory Slope:** Do not permanently delete 0-base-solve prompts from mixed-difficulty GRPO pools, and never declare slow-improving hard tasks saturated while their late-checkpoint gain slope remains positive. *(Cross-task weight updates can lift ~20% of 0/256 prompts over the 10% mark, and hardest tasks continue climbing (+18/256 in the final 20 steps) well after easier bands plateau.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Per-task improvement curves across checkpoints (every 20 steps, Run A, 95% CIs ±1.96 SEM, dashed ceiling = 256 - base correct): easier tasks reach maximum possible gain early while hardest tasks keep climbing at step 100, gaining about +18/256 over the last 20 steps.
- For hardest tasks, the gap below max improvement likely reflects unspent compute, not a proven limit on learnability, corroborating Chakma et al. [7].
- Of roughly 1,016 tasks starting at 0/256 correct on the base policy, around 20% cross the 10% solve-rate threshold after 100 GRPO steps.
- Caveat 1: 0/256 only bounds true pass rate below ~1.2% (small but nonzero).
- Caveat 2: Unclear whether recovery comes from own reward or neighbouring tasks; Agrawal et al. [8] (Off-Context GRPO, arXiv:2607.19313, 2026) trained vanilla GRPO only on unsolved problems and saw very little improvement, hinting that updates from other tasks drive recovery.

**What we infer for engineering:**
- Instead of static Day-0 deletion of 0-solve prompts, dynamic re-entry curricula (parking 0-solve prompts early while easy/medium neighbours shift model weights, then periodically re-probing them at steps 20/40/60) can capture the 20% cross-task wake-up without wasting early GPU steps on all-zero GRPO groups.
- When evaluating whether to extend an RL run, inspect the derivative `delta(solve_rate)` specifically on the bottom-decile base-difficulty band—global average accuracy plateaus early because easy tasks saturate.

*The staged re-entry curriculum and hard-band stopping rule below are original engineering designs synthesizing Collinear's slow-learning and 0/256 recovery results.*

### Worked Example (Original Created Example): Staged Re-Entry Curriculum & Hard-Band Slope Stopping Rule

- **Scenario:** Your GRPO pipeline currently drops every 0-base-solve prompt on Day 0 and stops training once overall dataset accuracy flattens, accidentally missing both waking 0-solve tasks and slow-climbing hard prompts.
- **Implementation:** Retain 0/256 prompts in a deferred 're-probe pool' that gets re-sampled after every 20 steps of mixed-difficulty training (or mixed at a low share alongside solvable neighbours), and base compute-extension decisions on the hard-band delta rather than overall accuracy.

```text
RLVR CURRICULUM & STOPPING POLICY:
  1. Pool Split at Step 0 (measured at N=256):
     - Active Core   : base solve rate in (0%, 80%]
     - Re-probe Pool : base solve rate == 0/256 (DO NOT DELETE)
  2. Mixed Training & Re-entry:
     - Train Active Core + 10-15% Re-probe Pool so neighbouring weights transfer
     - Every 20 steps, promote any Re-probe task crossing >=2/8 batch hits into Active Core
  3. Compute Extension Gate (check bottom-decile base band separately):
     - Continue RL if hard_band_delta(last_20_steps) >= +5% (e.g., Collinear saw +18/256 ~= +7.0%)
     - Stop only when hard_band_delta plateaus AND grader audit shows no parser bugs
```

- **Outcome:** Captures the ~20% of 0/256 tasks that wake up via cross-task transfer and avoids cutting off high-value hard tasks while they are still climbing steeply.

### How to Apply Step by Step

1. Log checkpoint trajectories every 20 steps split by base-difficulty band instead of monitoring only dataset-wide mean solve rate.
2. Plot per-band gain against the theoretical ceiling (`N - base_correct`) to see whether easy tasks are masking still-climbing hard bands.
3. Replace permanent deletion of 0-base-solve prompts with a deferred re-probe pool or low-weight inclusion inside a mixed-difficulty pool so neighbouring updates can unlock them.
4. Never train vanilla GRPO exclusively on 0-solve prompts alone without solvable neighbours or privileged scaffolding (per Agrawal et al. [8]).

- **Where to use:** Multi-stage RLVR training runs, curriculum scheduling for reasoning models, and compute-allocation decisions on hard benchmarks.
- **When NOT to use:** Ultra-short fine-tuning budgets (e.g., <10 RL steps) where there is no horizon for cross-task transfer or slow hard-task convergence to pay off.
- **Verification check:** Verify your training dashboard reports separate gain slopes for base=0/256, base=(0,10%), and base>=10% bands, and confirms what fraction of 0/256 tasks crossed 10% by final checkpoint.

### Trade-Offs

- **Keep 0/256 prompts in mixed pool vs. filter them out to maximize per-step gradient density?** Keeping all 0/256 prompts at full frequency spends rollouts on zero-advantage groups early on, whereas dropping them forever throws away ~20% of learnable hard frontier tasks; staged re-probing balances compute efficiency with frontier recall.
- **Stop RL when overall accuracy plateaus vs. extend for hard-band tail gains?** Extending past easy-task saturation yields smaller headline-average gains per GPU hour, yet delivers the exact hard-reasoning improvements (+18/256 in steps 80–100) that differentiate frontier models.

### Common Mistakes & Anti-Patterns

- Dropping all `0/N` prompts from an RLVR dataset permanently based on an upfront pass-rate filter.
- Assuming a flat dataset-average reward curve means hard tasks have stopped learning, without checking the low-base-rate band's slope.
- Running vanilla GRPO solely on a pure 0-solve subset and concluding those tasks are intrinsically unlearnable when neighbouring-task transfer is absent.

### Knowledge Connections

- **[contradicts] ai-engineering** (dataset-engineering): Challenges naive difficulty-based pruning of zero-pass examples by proving ~20% of 0/256 tasks become learned in a mixed GRPO pool.
- **[updates] ai-engineering** (finetuning): Updates RL fine-tuning stopping criteria by showing hard tasks continue climbing (+18/256 in the final 20 steps) after easier tasks hit ceiling.

---

## 4. Within-Group Rollout Density: Why >=2/8 Early Hits Predict Learning

- **Original heading:** Implications for post-training
- **URL:** https://software-engineering-brain.vercel.app/articles/collinear-unlearnability-rlvr#within-group-signal-density

> **Plain idea:** Stuck tasks are not tasks that never get an answer right—they do produce occasional correct rollouts during training. What sharply separates learned from stuck prompts at the exact same starting difficulty is whether correct answers pile up inside the same training batch early on: among base-unsolved prompts, hitting >=2 of 8 correct in the first 20 steps leads to learning 83% of the time.

### Full Theory & Reasoning

Looking across the base-difficulty spectrum, per-task improvement forms a distinctive mountain-shaped curve: tasks above a certain solve-rate threshold rapidly climb to their maximum gain, whereas below that threshold, gains within a fixed step budget fall off sharply. Collinear ties this pattern directly to GRPO's mechanics (consistent with DAPO [3] and Online Difficulty Filtering [4]): GRPO's policy-gradient signal depends on within-group reward variance, which peaks near a 50% success rate ([3, 6]) and collapses when groups are sparse.

A crucial insight refutes the simplest explanation of stuckness: stuck tasks do NOT fail simply because the model can never generate a correct solution. Stuck prompts actually produce occasional correct answers during training. What predicts final learning far better is whether correct rollouts ever *pile up inside the same training group*. Because easier tasks naturally produce >=2/8 correct batches more often, Collinear removes the confounding effect of base difficulty by conditioning inside matched base-difficulty bands (with 95% Wilson CIs across tasks for Run A).

Even at strictly fixed base difficulty, early within-group signal density cleanly separates outcomes. Specifically, splitting tasks by whether a prompt reached at least 2 of 8 correct attempts in a single batch during the first 20 GRPO steps reveals a dramatic jump in learning rate across every difficulty band. Among prompts completely unsolved by the base model (0/256), those whose training groups reached >=2 of 8 correct within the first 20 steps ended up learned 83% of the time!

With admirable scientific discipline, the authors highlight an unresolved causal fork: denser early groups (>=2/8) might *cause* rapid GRPO learning by supplying stronger positive reinforcement, OR they might simply *mark* prompts where learning was already under way via cross-task transfer. Testing causality directly—by giving stuck prompts extra correct rollouts (larger group sizes, best-of-N seeding, or off-policy/privileged correct traces)—is explicitly named as the decisive next intervention. Meanwhile, the practical synthesis stands: 35% of hard prompts stay stuck after 100 steps with 95% cross-seed agreement, 32-rollout eval blurs difficulty AUC down to 0.72 (vs. 0.83 at 256), and 20% of 0/256 prompts still learn—so GRPO practitioners must measure their hardest prompts with a 'bigger telescope' (a few hundred rollouts) before filtering them.

### Principle & Rule

- **Diagnose GRPO Stagnation by Within-Group Positive Density, Not Occasional Solves:** Instrument per-prompt peak within-group positive counts during early GRPO steps (e.g., reaching >=2/8 in steps 1–20), and treat persistently sparse prompts as candidates for rollout-amplification interventions rather than assuming zero capability. *(GRPO's reward-spread signal peaks near 50% and starves on isolated 1/8 hits; reaching >=2/8 early predicts 83% learning even on 0/256 base prompts, whereas testing extra correct rollouts directly resolves whether density is causal or merely diagnostic.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Observed improvement forms a mountain-shaped curve consistent with GRPO depending on within-group reward variation [3][4], which peaks near 50% success rate [3][6].
- Stuck tasks DO produce occasional correct answers during training; stuckness is not simply an inability to ever generate a correct solution.
- Controlling for base difficulty (matched bands, Run A, 95% Wilson CIs), reaching >=2 of 8 correct in a batch within the first 20 steps strongly predicts final learning.
- Among prompts unsolved by the base model (0/256), those reaching >=2 of 8 correct in a batch during the first 20 steps were learned 83% of the time.
- Causality caveat: denser groups may simply mark learning already under way; giving stuck prompts extra correct rollouts is the explicit next intervention to test.
- Summary call-to-action: 32 rollouts drops base-difficulty AUC to 0.72 vs. 0.83 at 256; re-measure hardest prompts with a few hundred rollouts ('a bigger telescope') before filtering them in GRPO.

**What we infer for engineering:**
- Adaptive group sizing—allocating larger groups (e.g., G=32 or G=64) selectively to hard prompts that hit 1/8 but rarely reach >=2/8, or injecting verified off-policy hints/demos—is a concrete, testable intervention directly motivated by this density threshold.
- Because early >=2/8 hits strongly forecast final learning within just 20 steps, post-training monitors can flag persistently sparse prompts early in a long run rather than waiting until step 100.

*The early-step GRPO group-density tracker and causal A/B intervention design below are original engineering blueprints grounded in Collinear's >=2/8 finding and causality caveat.*

### Worked Example (Original Created Example): Early GRPO Group-Density Telemetry & Causal Rollout-Injection Experiment

- **Scenario:** After step 20 of GRPO, you have hundreds of hard prompts that occasionally hit 1/8 correct but never pile up >=2/8 in a batch, and you want to test whether denser positive signal actually rescues them.
- **Implementation:** Log `peak_correct_in_group_by_step_20` per prompt, audit parser correctness first, then split persistently sparse (`peak < 2`) hard prompts into randomized Control (standard G=8) vs. Treatment (adaptive G=32 or 1–2 verified off-policy positive rollouts injected into the group) to test causality cleanly.

```text
# Track per-prompt peak positive density in steps 1..20
from collections import defaultdict

peak_hits = defaultdict(int)
def log_grpo_batch(step, prompt_ids, group_rewards):
    if step <= 20:
        for pid, rewards in zip(prompt_ids, group_rewards):
            peak_hits[pid] = max(peak_hits[pid], sum(1 for r in rewards if r > 0))

# Step-20 Triage (within matched base-difficulty bands):
#   peak_hits >= 2  -> High-confidence learners (~83% on 0/256) -> keep standard G=8
#   peak_hits <= 1  -> Audit reward parser first -> A/B test rollout amplification
#                      (Control: G=8 vs Treatment: G=32 or seeded positive rollouts)
```

- **Outcome:** Turns an observational correlation (>=2/8 -> 83% learned) into an early-warning monitor and a clean randomized causal experiment without wasting enlarged group sizes on prompts already learning.

### How to Apply Step by Step

1. Log per-prompt within-group positive counts (`k` of `G`) at every GRPO step rather than aggregating only batch-mean reward.
2. At step 20 (or ~20% of run horizon), stratify hard prompts by base difficulty and flag prompts that have never reached `>=2/G` positive rollouts in a single group.
3. Always run a reward-parser audit on flagged prompts before intervening so format bugs do not masquerade as sparse-signal tasks.
4. Test rollout-amplification interventions (higher `G`, SFT/off-policy seeding, or privileged hints) via randomized A/B split on the remaining sparse prompts to separate causality from correlation.

- **Where to use:** GRPO / DAPO / RLVR training pipelines diagnosing why hard tasks plateau or designing adaptive sampling and off-policy rollout-injection schemes.
- **When NOT to use:** Supervised fine-tuning (SFT) or non-group RL algorithms (e.g., PPO with a learned value critic) where gradient signal does not vanish solely from uniform within-group rewards.
- **Verification check:** Confirm your RLVR telemetry tracks per-prompt `peak_correct_in_group` through step 20 and reports learned-vs-stuck rates conditioned inside matched base-difficulty bands with Wilson CIs.

### Trade-Offs

- **Increase GRPO group size globally vs. selectively for sparse hard prompts?** Raising G globally (e.g., 8 -> 32) quadruples rollout cost across easy tasks that already learn fast; selective amplification focuses extra samples only on hard prompts below the >=2/8 signal threshold.
- **Act immediately on >=2/8 correlation vs. run a randomized causal intervention first?** Treating correlation as causation risks building complex rollout-injection machinery if >=2/8 merely marks prompts already boosted by transfer; a small randomized A/B test resolves causality cheaply.

### Common Mistakes & Anti-Patterns

- Assuming stuck prompts 'never get a right answer' without checking per-step rollout logs for isolated 1/8 hits.
- Claiming early group density (>=2/8) causes learning without running an interventional test against a control group.
- Using 32-rollout difficulty estimates (AUC 0.72) to make hard pruning decisions when 256 rollouts reveal much sharper structure (AUC 0.83).

### Knowledge Connections

- **[updates] ai-engineering** (finetuning): Refines RL post-training optimization mechanics by linking GRPO's 50%-variance peak to the empirical >=2/8 early within-group density predictor.

---

## 5. Reward-Parser Artifacts vs. True Persistent Unlearnability

- **Original heading:** Appendix A. Some stuck prompts are grader artifacts
- **URL:** https://software-engineering-brain.vercel.app/articles/collinear-unlearnability-rlvr#grader-artifacts-and-verifier-auditing

> **Plain idea:** Auditing model outputs against the training reward parser reveals that ~10% of all stuck prompts (190 out of 1,904) were actually solved correctly by Qwen2.5-0.5B all along—just rejected for formatting mismatches like `\boxed{100}` vs. `100\%` or matrix spacing. Even after removing these bugs, cross-seed agreement stays 91%–96%, proving true unlearnability is real too.

### Full Theory & Reasoning

In RLVR, a programmatic verifier defines ground truth—so any mismatch between valid model notation and rigid parser rules masquerades as model failure. Collinear inspected raw `Qwen2.5-0.5B` outputs, gold MATH answers, and the training reward parser, uncovering concrete recurring format rejections (documented in Appendix A's inspected table): (1) when the gold answer is `100\%` and the model writes `\boxed{100}`, the training parser interprets gold as the decimal fraction `1.0` and the model's output as the integer `100`, scoring it wrong; (2) when the gold answer is a LaTeX matrix such as `\begin{pmatrix} -1 & 0 \\ 0 & -1 \end{pmatrix}` and the model outputs the exact same matrix using different delimiters or spacing, the parser requires an exact-form string match and scores it wrong.

Regrading all final-checkpoint outputs with a lenient parser shows why global averages easily hide severe verifier bugs: across the entire 8,139-task dataset, 97.6% of prompts keep the exact same label—a tiny 2.4% global shift. Yet those flips concentrate overwhelmingly inside the stuck bucket: 190 prompts that appeared stuck under the training parser (roughly 10% of the 1,904 stuck prompts) were pure format artifacts that the model was answering correctly all along! In one dramatic case, a single prompt jumped from 0% under the training parser to 87% under the lenient parser.

Appendix A also catches a subtle methodological trap that could fool naive reproducibility checks: because the strict training parser scored responses *during* RL training as well as during evaluation, artifact prompts received little or no positive reward throughout training and therefore repeated *perfectly* across seeds. Without auditing the grader, perfect cross-seed reproducibility could be misread as proof of deep model representation limits when part of it is deterministic parser bias.

To test whether parser bugs explained away unlearnability altogether, Collinear reran the cross-seed analysis under the lenient parser. The core phenomenon survived intact: within narrow difficulty bands, the two independent runs still agreed 91% to 96% of the time (compared to 55% to 79% in a coin-flip baseline), and the share of spread attributable to the prompt stayed at about 96%—with the exact same result holding even after excluding tasks unsolved by the base policy. The dual lesson for practitioners is sharp: always audit stuck tasks for grader artifacts first (they inflate stuckness by ~10% and poison reward during training), yet expect a large core of genuinely reproducible stuck prompts to remain.

### Principle & Rule

- **Run a Differential Lenient-vs-Strict Verifier Audit Before Treating Stuck Tasks as Model Limits:** Regrade stuck-bucket rollouts with an independent lenient/semantic parser (and inspect top disagreements) before launching curriculum or model changes, because deterministic parser bugs concentrate in the stuck bucket and spoof 100% cross-seed reproducibility. *(A tiny 2.4% dataset-wide parser discrepancy hid 190 false-stuck prompts (~10% of 1,904) and zeroed out their RL reward across every seed; auditing recovers free accuracy and isolates true unlearnability.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Inspected Appendix A table examples: (1) Gold `100\%` vs. model `\boxed{100}` -> training parser reads gold as fraction 1.0 and model output as integer 100 (marked incorrect); (2) Gold `\begin{pmatrix} -1 & 0 \\ 0 & -1 \end{pmatrix}` vs. same matrix with different delimiters/spacing -> exact-form string match marks incorrect.
- Lenient-parser regrading of final-checkpoint outputs leaves 97.6% of all prompts unchanged, but flips 190 prompts (~10% of the 1,904 stuck prompts) that were format artifacts answered correctly all along.
- One example jumps from 0% under the training parser to 87% under the lenient parser.
- Because the strict parser also ran during RL training, format artifacts receive little/no reward and repeat perfectly across seeds.
- Rerunning cross-seed analysis under the lenient parser: within narrow difficulty bands, runs still agree 91% to 96% of the time (vs. 55% to 79% in a coin-flip world), prompt-attributable spread stays ~96%, and excluding base-unsolved prompts gives the same result.

**What we infer for engineering:**
- The exact same verifier-artifact failure mode generalizes beyond math to coding RLVR (whitespace/float tolerance/JSON key ordering in unit tests) and SQL/tool-use RLVR (equivalent queries failing strict AST or string diffs).
- Fixing parser bugs BEFORE training (via a pre-training differential audit on base-policy rollouts) is strictly superior to post-hoc regrading, because post-hoc regrading fixes evaluation metrics while leaving the RL policy starved of reward during training.

*The differential strict-vs-lenient reward-parser audit harness below is an original engineering script modeled directly on Appendix A's methodology.*

### Worked Example (Original Created Example): Pre-Training & Post-Checkpoint Differential Reward-Parser Auditor

- **Scenario:** Before scaling a GRPO math/code RLVR run—and again on the stuck bucket after step 100—you want to catch formatting false negatives like `100\%` vs. `\boxed{100}` or whitespace/delimiter mismatches before they silently poison training rewards.
- **Implementation:** Run both the production training parser and an independent lenient/symbolic verifier (e.g., SymPy equivalence + percentage-unit normalizer + canonical matrix parser) over all 256 rollouts of every stuck prompt, ranking prompts by `lenient_rate - strict_rate` for human inspection.

```text
def audit_stuck_bucket(tasks, strict_grader, lenient_grader, delta_alert=0.10):
    flagged = []
    for t in tasks:
        s_rate = sum(strict_grader(r, t.gold) for r in t.rollouts) / len(t.rollouts)
        l_rate = sum(lenient_grader(r, t.gold) for r in t.rollouts) / len(t.rollouts)
        if s_rate < 0.10 and (l_rate - s_rate) >= delta_alert:
            flagged.append((l_rate - s_rate, t.id, t.gold, s_rate, l_rate))
    flagged.sort(reverse=True)
    # Inspect top flips (e.g., 0% strict -> 87% lenient on '100\%' vs '\boxed{100}')
    # Patch training parser BEFORE next RL run; rerun cross-seed check on cleaned set
    return flagged
```

- **Outcome:** Surfaces ~10% hidden false-stuck prompts immediately, prevents deterministic parser bugs from starving GRPO rewards across every seed, and validates whether remaining stuckness is genuinely model-level.

### How to Apply Step by Step

1. Build a secondary lenient/symbolic equivalence grader (e.g., unit-aware percentage normalization, canonical LaTeX/matrix AST comparison, or LLM-assisted spot-check on disagreements).
2. Run a differential strict-vs-lenient audit on the base policy's 256-rollout sample BEFORE starting RL so parser bugs are fixed before they poison training rewards.
3. After RL training, specifically inspect the stuck bucket (`strict_rate < 10%`) sorted by `lenient_rate - strict_rate` rather than trusting a small dataset-wide disagreement rate (2.4% globally can mean 10% of stuck tasks!).
4. Recompute cross-seed agreement within narrow difficulty bands under the cleaned grader to confirm genuine task-level unlearnability persists.

- **Where to use:** Every RLVR training pipeline (math, coding, structured extraction, SQL, symbolic reasoning) using programmatic reward functions.
- **When NOT to use:** Do not replace the training parser with an overly permissive grader that introduces false positives (reward hacking); always verify top flips manually to ensure lenient equivalence is mathematically sound.
- **Verification check:** Verify that the strict training parser matches the lenient symbolic parser on >=99% of sampled stuck-bucket rollouts (with 0% false positives on adversarial formatting tests) before launching multi-seed RL.

### Trade-Offs

- **Strict exact-string parser vs. symbolic/lenient equivalence parser during RL?** Strict parsers are fast and resistant to trivial reward hacking, but silently zero out ~10% of hard tasks (like `100\%` vs `\boxed{100}`); canonical symbolic parsers add slight CPU cost and require reward-hacking unit tests, but unlock real learning signal.
- **Post-hoc lenient regrading vs. fixing the training parser and retraining?** Post-hoc regrading diagnoses evaluation contamination cheaply without GPU retraining, but only fixing the online training parser restores actual gradient updates for affected prompts.

### Common Mistakes & Anti-Patterns

- Trusting 97.6% dataset-wide parser agreement without checking whether the 2.4% errors concentrate inside the stuck/hardest subset.
- Citing high cross-seed reproducibility of stuck prompts as proof of model incapacity before ruling out deterministic reward-parser bugs that repeat identically across seeds.

### Knowledge Connections

- **[confirms] ai-engineering** (evaluate-ai-systems): Confirms AIE Ch. 4: silent grader/verifier mismatches distort both benchmark scores and RL optimization unless audited with differential checks.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirms Pragmatic Paranoia: never trust your measurement harness blindly—assert invariants on both model outputs and the grader itself.

---

## Diagrams & Visual Models

### Figures 2 & 3 (Binomial Resolution & Bimodal Post-RL Split) — How 256-Rollout Resolution Eliminates False Zeros and Exposes the Bimodal Split

- **What it shows:** Compares the sampling distribution of a task with true 10% solve rate at n=8 vs. n=256 rollouts, and shows how high-resolution measurement cleanly splits difficult tasks (<10% base) after 100 GRPO steps into 65% learned (climbing up to 100%) vs. 35% persistently stuck.
- **How to read:** Read top-to-bottom: Part A contrasts the noisy n=8 cutoff (where <10% means 0/8 only and 43% of true-10% tasks look dead) against the sharp n=256 cutoff (25–26/256, 1e-12 false-zero rate); Part B shows the post-GRPO bimodal fate of difficult tasks and their 94.9% cross-seed agreement.
- **Key insight:** Unlearnability is not a low-N illusion: tightening false-zero error from 0.43 to 1e-12 sharpens—rather than erases—the bimodal wall between 65% learned and 35% stuck hard tasks.

```text
PART A: MEASURING A TASK WITH TRUE SOLVE RATE p = 10%
  n = 8 rollouts  : [#### 43% observe 0/8 ####][ 38% (1/8=12.5%) ][ 19% (>=2/8) ]
                     ^-- ONLY 0/8 falls <10% (massive false-zero distortion; AUC=0.60)

  n = 256 rollouts: [.|......#### Peak around 25-26/256 ####......]
                     ^-- P(0/256) = 1e-12 | sharp 10% cutoff (25 vs 26) | AUC=0.83

PART B: POST-GRPO FATE OF DIFFICULT TASKS (Base <10%, 100 steps, 256-rollout eval)
  Count
    |  [STUCK: 35%]                                     [LEARNED: 65%]
    |  ########                                              .  . ####
    |  ########                                       .  .  ##########
    |  ########  |                                .  #################
    +------------+-----------------------------------------------------> Step-100 Solve Rate
    0%          10%                                                  100%
       (94.9% cross-seed agreement; ~10% of stuck = parser artifacts)
```

### Figures 6, 7 & Appendix A Synthesis (Trajectory, Density & Verifier Triage) — Hard-Task RLVR Diagnostic Funnel: Transfer, Early >=2/8 Signal, Slow Climb, and Grader Audit

- **What it shows:** Maps how hard and 0/256 base tasks flow through 100 steps of mixed-pool GRPO into learned tasks (via early >=2/8 batch density or slow continued climbing) vs. stuck tasks, and how lenient-parser auditing separates ~10% format artifacts from genuinely stuck prompts.
- **How to read:** Follow left to right from the 0/256 and <10% base pool through Step 20 early group-density telemetry (`>=2/8` hits -> 83% learned on base-unsolved), Step 80->100 slow-climb tracking (`+18/256`), and final stuck-bucket parser auditing (190/1,904 artifacts vs. 91%–96% cross-seed persistent core).
- **Key insight:** Four distinct mechanisms hide behind a 'hard prompt': cross-task wake-up (20% of 0/256), early within-group density (>=2/8 -> 83%), unspent compute (+18/256 late slope), and strict-parser bugs (~10% of stuck).

```text
HARD / 0-SOLVE POOL (measured at N=256; ~1,016 at 0/256)
   |
   +--> [Step 1..20 GRPO Telemetry: Peak Correct in 8-Sample Batch]
   |       |
   |       +--> Hits >=2/8 early ---> 83% LEARNED (even among 0/256 base!)
   |       |                          (20% of all 0/256 cross >10%; aided by transfer)
   |       |
   |       +--> Stays 0/8 or isolated 1/8 ---> Sparse GRPO variance
   |
   +--> [Step 80..100 Slope Check on Learned Hard Band]
   |       +--> Still climbing ~+18/256 in last 20 steps -> UNSPENT COMPUTE
   |
   +--> [Step 100 Stuck Bucket: 1,904 tasks (<10% strict)]
           |
           +--> Lenient Parser Audit (~10% / 190 tasks): FORMAT BUGS
           |    e.g. '100\%' vs '\boxed{100}' (0% -> 87%), matrix delimiters
           |
           +--> True Persistent Stuck Core (~90%): 91%-96% cross-seed agreement
                -> Next causal test: inject extra correct rollouts
```

## RLVR Measurement & Filtering Regimes: n=8 vs. n=32 vs. n=256 + Verifier Audit

| Dimension | n = 8 (Training Group Size) | n = 32 (Coarse Eval) | n = 256 + Lenient Parser Audit (Collinear) |
| --- | --- | --- | --- |
| 10% threshold granularity | Collapses to 0/8 only (1/8 = 12.5%) | Coarse (<=3/32 vs. >=4/32) | Sharp cutoff between 25 and 26 of 256 |
| False-zero rate at true p = 10% | 43% (0.43) misread as 0-solve | ~3.4% still misread as 0-solve | 1e-12 (virtually zero false zeros) |
| Base-difficulty ROC AUC (learned vs. stuck) | 0.60 (severely blurred) | 0.72 (still loses ~0.11 AUC) | 0.83 (stable across seeds & thresholds tau) |
| Risk of pass-rate filtering 0-solve tasks | Extreme: drops nearly half of true-10% tasks + 20% waking 0-solve tasks | High: drops ~20% of 0-solve tasks that learn via mixed pool | Controlled: bounds true rate <~1.2% and retains 0/256 for transfer/re-probe |
| Visibility into reward-parser artifacts | Invisible; repeats across seeds as 'unlearnable' | Invisible without differential grader check | Exposes 190/1,904 (~10%) format bugs while confirming 91%–96% true cross-seed stuckness |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#evaluation-methodology** (2026-10-27): Demonstrates in Oct 2026 that low-N evaluation budgets severely corrupt RLVR difficulty stratification (n=8 has 43% false zeros at true p=10% and ROC AUC 0.60; n=32 reaches 0.72; n=256 reaches 0.83 with 1e-12 false zeros), and proves rollout budget N matters far more for measuring starting base difficulty than for measuring final post-training outcomes.
- **[UPDATES] ai-engineering#finetuning** (2026-10-27): Updates RL post-training guidance with high-resolution GRPO evidence: 35% of difficult tasks (<10% base) stay persistently stuck (94.9% cross-seed agreement), harder learned tasks keep climbing at step 100 (+18/256 in the final 20 steps), and early within-group positive density (>=2/8 in steps 1–20) predicts 83% learning even on 0/256 base prompts.
- **[CONTRADICTS] ai-engineering#dataset-engineering** (2026-10-27): Contradicts aggressive offline pass-rate filtering that immediately discards 0-solve prompts: ~20% of ~1,016 MATH prompts at 0/256 base solve rate cross the 10% threshold during mixed-pool GRPO (likely aided by cross-task weight updates), and ~10% of apparently stuck tasks (190/1,904) are parser format bugs rather than bad data.
- **[CONFIRMS] ai-engineering#evaluate-ai-systems** (2026-10-27): Confirms that verifier/grader reliability directly poisons both training signals and evaluation conclusions: strict format parsing (`100\%` vs. `\boxed{100}`, matrix spacing) misclassified 190 stuck prompts (one jumping from 0% to 87% under a lenient parser) while appearing 100% seed-reproducible until audited separately.
