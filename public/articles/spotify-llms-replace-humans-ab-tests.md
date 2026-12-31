# ART-16 · When Can LLMs Replace Humans in A/B Tests?

> Formalizing LLM-simulated A/B tests through biostatistics surrogate endpoint theory: why raw predictions recover only 39% of human effects, how nonlinear calibration works only under untestable future assumptions, and why LLMs belong upstream as filters and variance-reduction covariates.

- **Author / Organization:** Sebastian Ankargren, Joel Persson, and Mårten Schultzberg · Spotify
- **Published:** 2026-08-13
- **Track:** Applied AI & Experimentation
- **Original Source:** https://engineering.atspotify.com/2026/8/when-can-llms-replace-humans-in-a-b-tests
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/spotify-llms-replace-humans-ab-tests
- **Verification Proof:** 10/10 independent Q&A · Ledger 15/17 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Product and AI teams are tempted to replace slow, traffic-consuming human A/B tests with fast LLM simulations that deliver results in hours instead of weeks—yet almost all proposals skip the core causal-inference question of when an LLM-simulated experiment actually identifies the human treatment effect of interest.
- **Target audience:** Experimentation platform engineers, applied data scientists, product analytics leads, and AI engineers evaluating synthetic users, LLM judges, or offline simulations as substitutes for online controlled experiments.
- **Central argument:** Randomized human experiments causally identify treatment effects by design, whereas replacing user outcomes with LLM predictions achieves identification only by assumption—specifically Surrogacy and Comparability from biostatistics surrogate endpoint theory. Even on a near-ideal text benchmark (Upworthy), raw `gpt-4o-mini` predictions recover only 39% of human effects, linear OLS calibration fails falsification by 3.8 standard errors, and although nonlinear ML calibration (random forest / gradient-boosted trees) plus multi-draw temperature averaging recovers historical effects, the required assumptions are untestable for genuinely novel interventions and decay with model drift. Teams should therefore use LLMs to pre-filter weak ideas and reduce variance as covariates inside human A/B tests rather than surrendering identification by design.
- **Progression:** The article frames LLM A/B replacement through biostatistics surrogate endpoint theory, demonstrates systematic directional attenuation bias on the Upworthy Research Archive (39% recovery), formalizes the Surrogacy and Comparability assumptions with two visual schematics, contrasts linear OLS failure (3.8 SE) against nonlinear ML calibration (random forest / GBT) and multi-draw averaging for temperature noise, exposes the novelty paradox and the historical-data/model-drift paradox, and concludes with constructive roles for LLMs inside human experimentation pipelines.

### How to Explain to Humans

Compare LLM-simulated A/B tests to using a blood lab biomarker instead of waiting years for a clinical survival outcome. The biomarker only tells you whether a new drug saves lives if (1) everything the drug does to survival passes through that biomarker, and (2) the biomarker-to-survival link stays identical for the new drug. On Spotify's headline test, raw AI predictions undervalued real user gains by more than half (39%), a straight-line fix failed badly, and even a flexible ML fix only works for new headlines that closely resemble thousands of past human tests—never for a truly novel UI or pricing change. Use AI to throw out bad ideas early and sharpen real human tests, not to fire the human test.

### How LLMs Should Operationalize This

Invoke this framework whenever a team proposes replacing online A/B tests with synthetic LLM user simulations or offline LLM scoring: distinguish identification by design (randomization) from identification by assumption (Surrogacy + Comparability); warn that uncalibrated LLM predictions systematically attenuate treatment effects (39% recovery on Upworthy with gpt-4o-mini); mandate multi-draw averaging per experimental unit to counter sampling-temperature measurement error, nonlinear calibration (Random Forest / GBT over OLS), and held-out experiment falsification testing; block substitution for genuinely novel treatments (new UI paradigms, pricing, algorithms) or heterogeneous uncalibrated surfaces; enforce <=6-month recalibration on fresh human tests against provider drift; and redirect LLM predictions into pre-experiment idea screening and variance-reduction covariates.

## Core Principles

- **Never Surrender Identification by Design for Assumption:** Randomization in human A/B tests guarantees causal identification by design; replacing users with LLM outputs replaces that guarantee with untestable structural assumptions.
- **Both Surrogacy and Comparability Must Hold Jointly:** An LLM surrogate identifies the human treatment effect only if it fully mediates the treatment's impact (Surrogacy) and preserves a stable calibration relationship across experiments (Comparability); violating either produces bias that infinite LLM samples cannot cure.
- **Calibrate Nonlinearly and Average Out Temperature Noise:** Raw LLM predictions suffer systematic attenuation toward zero and single-draw sampling-temperature noise; recovering historical effects requires multi-draw averaging per unit, flexible nonlinear calibrators (RF/GBT), and held-out falsification tests.
- **LLM Surrogates Are Least Valid Exactly Where Innovation Matters Most:** The further a new intervention departs from past human experiments (new UI paradigms, pricing models, novel features), the less plausible Surrogacy and Comparability become—making human experiments irreplaceable for true product innovation.
- **Use LLMs to Pre-Screen Ideas and Reduce Variance in Human Tests:** The highest-ROI, statistically sound use of LLM predictions is upstream filtering of weak candidates before consuming experiment slots and serving as variance-reduction covariates inside real randomized user experiments.

---

## 1. Identification by Design vs. Assumption & Raw LLM Attenuation Bias

- **Original heading:** TL;DR, Introduction & Raw LLM predictions are biased, not just noisy
- **URL:** https://software-engineering-brain.vercel.app/articles/spotify-llms-replace-humans-ab-tests#identification-by-design-vs-assumption

> **Plain idea:** Swapping real users for LLM simulations trades the mathematical guarantee of randomization for unverified assumptions—and on thousands of real Upworthy headline tests, raw `gpt-4o-mini` predictions missed over 60% of the true human effect.

### Full Theory & Reasoning

The pitch for LLM-based A/B testing is seductive: run the experiment on a language model rather than live users, collect results in hours instead of weeks, and bypass traffic allocation altogether. Yet Spotify's Data Science team (Sebastian Ankargren, Joel Persson, and Mårten Schultzberg) points out that most proposals skip the foundational statistical question of experimentation: under what conditions does the procedure causally identify the treatment effect of interest? Randomized experiments are the gold standard precisely because random assignment guarantees causal identification by design. Once real user responses are replaced by LLM-generated predictions, that guarantee disappears and identification holds only by assumption.

To make those hidden assumptions explicit, the authors borrow surrogate endpoint theory from biostatistics. In clinical trials, lab biomarkers are routinely evaluated as fast, inexpensive surrogates for long-term clinical outcomes: if a surrogate captures everything about a treatment that matters for the true outcome, experimenting on the surrogate recovers the right causal answer. In digital product experimentation, LLM predictions act as candidate surrogates promising to sidestep the effort, calendar time, and opportunity cost of online A/B tests.

Testing this promise empirically on the Upworthy Research Archive—the largest open-access A/B testing dataset, containing click-through rates (CTRs) across thousands of news headline experiments—the authors prompted `gpt-4o-mini` to predict the CTR of a typical user separately for each treatment and control headline. Plugging those raw LLM predictions into a standard experimental analysis recovered only 39% of the observed human treatment effect. Treating raw LLM outputs as human data would lead a team to conclude that product treatments are less than half as effective as they truly are.

Crucially, this discrepancy is not harmless zero-mean random noise. The error is systematic and directional: raw LLM outcomes attenuate treatment effects toward zero, compressing real user lift. If an organization relies on uncalibrated LLM experiments across multiple features and product areas, that downward attenuation systematically causes it to underestimate the value delivered to users and make wrong shipping decisions—killing winning features that actually move user metrics.

### Principle & Rule

- **Treat Raw LLM Predictions as Biased Surrogates, Never Synthetic Users:** Never plug raw LLM-predicted user outcomes directly into A/B test effect estimators or shipping gates; audit both the causal identification assumptions and directional attenuation bias against real human experiments first. *(Raw LLM outputs systematically compress treatment deltas toward zero (recovering only 39% on Upworthy), turning viable product improvements into false negatives and eroding causal validity.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Promise of LLM A/B testing: run on a model instead of users, get results in hours instead of weeks, skip traffic allocation entirely.
- Randomized experiments causally identify treatment effects by design; replacing user responses with LLM predictions removes that guarantee so identification holds only by assumption.
- Authors formalized these assumptions in a paper using surrogate endpoint theory from biostatistics, analogizing LLM predictions to lab biomarkers used as fast, cheap surrogates in clinical trials.
- Empirical evaluation on the Upworthy Research Archive (largest open-access A/B test dataset, CTRs for news headline variants across thousands of A/B tests): prompting `gpt-4o-mini` separately for treatment and control headlines recovered only 39% of the observed human treatment effect.
- The error is systematic and directional attenuation toward zero, not just random noise—causing organizations to underestimate user value and make incorrect shipping decisions.

**What we infer for engineering:**
- Directional attenuation means that even if rank-ordering across headline variants partially correlates with human preference, effect-size thresholds (Minimum Detectable Effect / ROI payback gates) will systematically misclassify profitable launches as non-viable.
- Prompting treatment and control variants separately (pointwise scoring) avoids direct pairwise comparison anchors, which likely contributes to compressed variance in predicted probabilities around a safe central CTR prior.

*The raw-vs-human attenuation diagnostic script below is an original creation illustrating how an experimentation team quantifies the exact recovery ratio (such as Spotify's 39% finding) before trusting any LLM proxy.*

### Worked Example (Original Created Example): Attenuation Bias Audit on Historical A/B Test Pairs

- **Scenario:** A growth team wants to replace 2-week push-notification copy A/B tests with raw `gpt-4o-mini` predicted click-through rates and launch variants whenever simulated lift exceeds +0.5 percentage points.
- **Implementation:** Score 200 historical completed A/B tests separately for treatment and control using the candidate LLM, compute the raw simulated delta versus observed human delta, and regress `delta_llm` on `delta_human` to measure recovery slope and directional attenuation.

```text
import numpy as np

# Paired historical A/B tests: observed human ATE vs. raw LLM-predicted ATE
delta_human = np.array([e.ctr_treat - e.ctr_ctrl for e in historical_tests])
delta_llm   = np.array([e.llm_ctr_treat - e.llm_ctr_ctrl for e in historical_tests])

# Directional recovery ratio (slope through origin & mean magnitude ratio)
recovery_slope = np.dot(delta_human, delta_llm) / np.dot(delta_human, delta_human)
mean_recovery  = np.mean(np.abs(delta_llm)) / np.mean(np.abs(delta_human))

print(f"Raw LLM ATE recovery slope: {recovery_slope:.1%}")  # e.g., ~39.0%
if recovery_slope < 0.85:
    raise ValueError(
        "BLOCKED: Systematic attenuation detected. "
        "Do NOT use raw LLM outputs as human A/B outcomes; calibrate or screen only."
    )
```

- **Outcome:** Immediately exposes severe downward attenuation (e.g., ~39% recovery) before shipping decisions are corrupted, blocking raw LLM substitution and forcing either formal calibration or upstream screening only.

### How to Apply Step by Step

1. Audit every proposed synthetic-user or LLM-A/B workflow by asking whether causal identification comes from randomization (design) or proxy assumptions (surrogacy).
2. Benchmark raw LLM predictions against a large archive of completed historical human A/B tests from the exact same surface before using them in any decision.
3. Measure both sign agreement and effect-size recovery slope to detect systematic directional attenuation toward zero.
4. Hard-block any pipeline that feeds uncalibrated LLM deltas directly into MDE power calculators, ROI gates, or automated ship/kill decisions.

- **Where to use:** Initial feasibility audits whenever product, marketing, or ML teams propose replacing online A/B tests with LLM-predicted user outcomes.
- **When NOT to use:** Do not treat a raw attenuation audit as a substitute for full Surrogacy/Comparability validation; even an apparently small historical attenuation can mask broken mediation on new treatments.
- **Verification check:** Confirm that raw LLM predictions are never consumed as ground-truth human lift metrics anywhere in the experimentation dashboard and that historical recovery slope is documented alongside confidence intervals.

### Trade-Offs

- **Fast LLM simulation (hours) vs. randomized human A/B test (weeks)?** LLM runs save calendar time and traffic allocation, but surrender causal identification by design and systematically attenuate true effects unless strict, untestable surrogate assumptions and calibration hold.
- **Raw LLM scores for relative ranking vs. calibrated effect-size estimation?** Using raw scores strictly to discard obviously weak drafts before human testing tolerates downward scale compression, whereas using raw scores for go/no-go magnitude decisions guarantees systematic underestimation of user value.

### Common Mistakes & Anti-Patterns

- Treating synthetic LLM user panels as drop-in replacements for randomized traffic splits without formal surrogate validation.
- Assuming raw LLM prediction errors are zero-mean random noise that averages out by querying more synthetic personas.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Extends AIE Ch. 3 evaluation methodology by grounding LLM-based proxy metrics in biostatistics surrogate endpoint theory and quantifying systematic 39% attenuation bias.
- **[confirms] ai-engineering** (evaluate-ai-systems): Confirms AIE Ch. 4's warning that automated model-based evaluations can diverge sharply from real-world human preferences and business outcomes.

---

## 2. The Two Formal Conditions: Surrogacy and Comparability

- **Original heading:** Two conditions make LLM outputs valid surrogates
- **URL:** https://software-engineering-brain.vercel.app/articles/spotify-llms-replace-humans-ab-tests#surrogacy-and-comparability-conditions

> **Plain idea:** An LLM prediction can legally stand in for a human outcome only if two strict conditions hold simultaneously: the LLM captures 100% of how the treatment affects humans (Surrogacy), and the LLM-to-human mapping stays unchanged in the new experiment (Comparability). Break either one, and infinite LLM calls still recover the wrong answer.

### Full Theory & Reasoning

Spotify's paper formalizes exactly two statistical conditions under which LLM predictions can identify a human average treatment effect (ATE). The first condition is Surrogacy: the LLM output must fully mediate the treatment effect on the human outcome. Conditioned on the LLM's prediction and pre-treatment covariates capturing baseline characteristics independent of treatment, knowing whether a user was assigned to treatment or control must tell you nothing additional about what that user will do. Visually (Fig. 1), the causal path runs strictly from Treatment through LLM prediction to Human outcome, while the direct edge from Treatment to Human outcome is completely blocked (with Covariates influencing both LLM prediction and Human outcome). In plain terms, the LLM captures everything about the treatment that matters for the human response—an assumption routinely taken for granted yet rarely stated or tested in LLM A/B proposals.

The second condition is Comparability: the calibration function—the statistical relationship mapping LLM predictions (given covariates) to human outcomes—must remain identical in the new experiment as in the historical human A/B data used to estimate it. Visually (Fig. 2), the conditional distribution of outcomes generated in the Human experiment must overlap stably with the LLM simulation sample. If the way LLM predictions translate into human behavior shifts when the treatment changes, the calibration function breaks. The authors further note a powerful generalization: if Comparability holds over the full joint distribution of pre-treatment characteristics and LLM predictions across experiments, it becomes possible to identify not just the average treatment effect (ATE), but other quantities of the effect distribution as well.

When both Surrogacy and Comparability hold, calibrating LLM outputs on historical user A/B test data recovers the true human treatment effect. When either condition fails, however, the resulting estimate is structurally biased. Spotify emphasizes a critical statistical subtlety that trips up engineering teams used to fixing noisy metrics by scaling sample size: this bias is NOT caused by insufficient data, but because the procedure is mathematically identifying a different estimand altogether. Even if you generated an infinite number of LLM predictions, you would never recover the treatment effect on users—only the treatment effect on the LLM. Unlike random assignment in a live user test, neither Surrogacy nor Comparability is guaranteed by design.

### Principle & Rule

- **Structural Identification Bias Cannot Be Solved by More Samples:** Before trusting any calibrated LLM surrogate, explicitly map the causal DAG for unmediated treatment channels (Surrogacy breaches) and covariate/distribution shifts (Comparability breaches) rather than scaling synthetic sample size. *(Scaling LLM queries to infinity shrinks sampling variance to zero while leaving identification bias 100% intact—yielding high-precision estimates of the effect on the LLM, not on users.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Surrogacy: LLM output fully mediates the treatment effect on the human outcome; conditioned on the LLM prediction and baseline covariates independent of treatment, treatment/control assignment adds zero information about human behavior.
- Fig 1 visually depicts Treatment -> LLM prediction -> Human outcome, with the direct Treatment -> Human outcome path dashed and labeled 'blocked', and Covariates pointing into both LLM prediction and Human outcome.
- Comparability: the calibration function mapping LLM predictions to human outcomes remains stable between historical calibration data and the new experiment; generalized to stability of the full distribution over pre-treatment covariates and LLM predictions, enabling identification of non-ATE distributional quantities.
- Fig 2 visually depicts Human experiment -> Distribution of outcomes and LLM simulation -> Distribution of outcomes connected by a bidirectional 'Overlap' arrow.
- If either condition fails, bias is structural rather than a data-volume issue: even an infinite number of LLM predictions recovers only the effect on the LLM, never the effect on users.

**What we infer for engineering:**
- Any treatment mechanism invisible to the LLM prompt—such as page render latency, visual hierarchy, notification delivery timing, or real wallet friction—opens an unblocked direct path `Treatment -> Human outcome`, immediately violating Surrogacy.
- Standard p-values computed on large synthetic LLM panels create a dangerous illusion of statistical power: tighter confidence intervals merely converge faster onto the biased LLM estimand.

*The pre-experiment Surrogacy & Comparability diagnostic checklist below is an original engineering design gate translating Spotify's two formal conditions into concrete go/no-go audit questions.*

### Worked Example (Original Created Example): Causal Assumption Gate Before Running an LLM-Simulated Experiment

- **Scenario:** A team proposes simulating two experiments via LLM: (A) minor wording tweaks on email subject lines already tested 500 times on the same user segment, and (B) a new checkout page adding a one-click Apple Pay button plus 180ms latency reduction.
- **Implementation:** Run both proposals through a formal Surrogacy & Comparability gate checking whether every causal channel is visible to the LLM prompt and whether the covariate/prediction distribution overlaps historical calibration data.

```text
SURROGACY & COMPARABILITY PRE-FLIGHT GATE
=========================================
Proposal A: Email subject-line wording tweak (same template & segment)
  [Surrogacy]     Direct unmediated channels?  LOW (text-only delta visible in prompt)
  [Comparability] Overlap with 500 past tests? HIGH (same surface, binary open rate, same LLM)
  --> VERDICT: Eligible for calibrated LLM pre-screening (still validate top pick on humans)

Proposal B: Checkout Apple Pay button + 180ms latency drop
  [Surrogacy]     Direct unmediated channels?  CRITICAL VIOLATION!
                  (Latency, biometric trust, visual prominence bypass text LLM -> direct T->Y edge)
  [Comparability] Overlap with past tests?     NONE (new payment affordance & UX flow)
  --> VERDICT: HARD REJECT LLM replacement. Route directly to randomized human A/B test.
```

- **Outcome:** Prevents the team from wasting compute and making broken checkout decisions on Proposal B where Surrogacy is structurally impossible, while scoping Proposal A safely to calibrated screening.

### How to Apply Step by Step

1. Draw the explicit causal graph for the proposed experiment and list every mechanism by which treatment affects user behavior (copy, visual layout, latency, price, friction, ranking).
2. Reject LLM surrogacy immediately if any material treatment mechanism is absent from the LLM's input representation (unblocked `Treatment -> Human outcome` path).
3. Verify Comparability by checking covariate and LLM-prediction distribution overlap between historical calibration experiments and the candidate experiment.
4. If distributional outcomes beyond the mean (quantiles, heterogeneous effects) are needed, explicitly verify full joint-distribution stability rather than mean calibration alone.

- **Where to use:** Experiment design reviews, RFCs proposing synthetic user testing, and experimentation platform guardrails deciding which tests may use surrogate estimators.
- **When NOT to use:** Do not mistake high statistical precision (tiny synthetic p-values from large N) for satisfaction of Surrogacy or Comparability.
- **Verification check:** Verify every surrogate experiment design doc lists (1) potential direct treatment-to-outcome bypasses and (2) quantitative covariate/prediction overlap diagnostics against the historical calibration pool.

### Trade-Offs

- **Mean-only comparability (ATE) vs. full joint-distribution comparability?** Mean calibration is less demanding and suffices only for average treatment effects, whereas requiring full distribution stability over covariates and predictions unlocks quantiles and subgroup effects at a much steeper validity bar.
- **Enriching LLM prompts with more covariates vs. keeping simple baseline features?** Adding pre-treatment user/context covariates can help close direct bypasses toward Surrogacy, but shrinks covariate overlap (hurting Comparability) and risks conditioning on post-treatment variables if logging is sloppy.

### Common Mistakes & Anti-Patterns

- Running 100,000 synthetic LLM personas to 'shrink error bars' when Surrogacy is violated—converging precisely onto the wrong estimand.
- Assuming Surrogacy implicitly without listing physical, visual, latency, or economic treatment channels invisible to the LLM.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Provides formal causal identification criteria (Surrogacy DAG mediation and Comparability distribution overlap) missing from conventional LLM evaluation checklists.
- **[extends] anthropic-counterfactual-llm-explanations** (system-card-implications-and-proxy-limits): Parallels Article #14's faithfulness gap: an LLM can produce plausible responses to a treatment while failing to mediate the true causal mechanism driving behavior.

---

## 3. Nonlinear ML Calibration, Held-Out Falsification & Measurement-Error Averaging

- **Original heading:** Calibration recovers the effect, but only with the right method
- **URL:** https://software-engineering-brain.vercel.app/articles/spotify-llms-replace-humans-ab-tests#nonlinear-calibration-and-measurement-error

> **Plain idea:** Even when Surrogacy and Comparability plausibly hold, simple linear calibration (OLS) fails badly—landing 3.8 standard errors off the human truth. Recovering the human effect requires flexible tree models (random forest / GBT), a held-out falsification test, and averaging multiple LLM draws per unit to cancel sampling-temperature noise.

### Full Theory & Reasoning

Calibration is not a one-size-fits-all regression step. Testing two calibration families on the Upworthy dataset, Spotify demonstrated that functional form matters critically. To evaluate whether a calibrated estimator is trustworthy, the authors apply a held-out falsification test: a statistical test comparing calibrated treatment effects estimated from LLM responses against observed human treatment effects on historical experiments strictly held out from calibration training. If the falsification test rejects the null hypothesis of zero difference between calibrated LLM effects and human effects, the estimator is demonstrably unreliable on past data and must not be trusted on new experiments either.

Linear calibration via ordinary least squares (OLS) failed this falsification test decisively. Because the true relationship between `gpt-4o-mini`'s predicted probabilities and real human click-through rates is nonlinear, OLS proved too rigid—landing 3.8 standard errors away from the human benchmark. By contrast, flexible machine learning models—specifically random forest and gradient-boosted trees (GBTs)—learned the nonlinear mapping between LLM predictions and human outcomes effectively. On the held-out experiments, the calibrated estimates from these tree ensembles fell within the sampling error of the observed human effect, yielding a difference that was not statistically significant.

Alongside calibration model flexibility, Spotify highlights a second, independent statistical pitfall rooted in LLM inference mechanics: sampling temperature introduces token-generation randomness into every single LLM prediction. Viewed through measurement error theory, using a single noisy LLM prediction per experimental unit acts as classical measurement error in the surrogate—which simultaneously biases the estimated treatment effect toward zero (additional attenuation) and inflates estimator variance. Drawing directly on measurement error theory, the paper shows a clean, practical remedy: draw several outputs from the LLM for each experimental unit and average them to form the surrogate input. Averaging cancels the zero-mean stochastic temperature component, leaving a cleaner estimate closer to the true underlying LLM signal before calibration.

### Principle & Rule

- **Falsify Nonlinear Calibrators on Held-Out Experiments After Multi-Draw Averaging:** Always average multiple LLM draws per experimental unit to suppress temperature measurement error, fit nonlinear calibrators (random forest / gradient-boosted trees) rather than OLS, and gate deployment on passing a held-out experiment falsification test. *(Rigid linear calibration mis-maps LLM probabilities (3.8 SE error on Upworthy) and single noisy draws attenuate effects and inflate variance; held-out falsification catches bad calibrators before they touch live decisions.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Falsification test checks whether calibrated effects from LLM responses differ statistically from human effects on historical experiments held out from calibration training; rejecting the null means the estimator is unreliable and must not be trusted on new data.
- Linear calibration using ordinary least squares (OLS) failed the falsification test on Upworthy, landing 3.8 standard errors from the human benchmark because it was too rigid.
- Machine learning models—specifically random forest and gradient-boosted trees—succeeded: calibrated estimates fell within the sampling error of the human effect (difference not statistically significant) by learning the nonlinear mapping.
- A single LLM prediction is noisy due to sampling temperature (randomness in token generation), which biases effect estimates toward zero and increases variance.
- Drawing on measurement error theory, taking several outputs from the LLM per experimental unit and averaging them averages out the noise component and mitigates attenuation and variance inflation.

**What we infer for engineering:**
- Train/validation splits for the falsification test MUST be grouped by experiment ID (not randomly split at the headline or user-row level), otherwise shared experiment context leaks across folds and makes a broken calibrator falsely pass.
- Setting `temperature=0` alone does not eliminate all LLM variance (batching/floating-point non-determinism still occurs, and greedy decoding can collapse probability calibration), which is why repeated stochastic draws averaged per unit—or exact token logprobs where supported—is a more robust measurement-error control.

*The Python calibration + experiment-grouped falsification pipeline below is an original implementation illustrating Spotify's multi-draw averaging, GBT vs. OLS comparison, and held-out falsification gate.*

### Worked Example (Original Created Example): Multi-Draw Averaging + GBT Calibration with Held-Out Experiment Falsification Test

- **Scenario:** An experimentation platform team has 800 past headline A/B tests and wants to validate whether a gradient-boosted tree calibrator passes falsification where linear OLS fails.
- **Implementation:** Average K repeated LLM predictions per variant to suppress temperature measurement error, split strictly by experiment ID (75% train / 25% held-out falsification set), fit a GradientBoostingRegressor on `(llm_mean, covariates) -> human_ctr`, and test whether mean `(calibrated_ate - human_ate)` on held-out experiments is within sampling error (`|z| < 1.96`).

```text
import numpy as np
from sklearn.ensemble import GradientBoostingRegressor
from sklearn.model_selection import GroupShuffleSplit

# 1. Measurement-error mitigation: average K repeated LLM draws per unit
llm_bar = llm_draws.mean(axis=1, keepdims=True)  # shape: (n_units, 1)
X = np.hstack([llm_bar, pre_treatment_covariates])

# 2. Split strictly by experiment_id (never leak variants of same test!)
splitter = GroupShuffleSplit(n_splits=1, test_size=0.25, random_state=42)
train_idx, holdout_idx = next(splitter.split(X, y_human, groups=exp_ids))

# 3. Fit flexible nonlinear calibrator (RF or GBT, NOT linear OLS)
calibrator = GradientBoostingRegressor(max_depth=4, n_estimators=200, random_state=42)
calibrator.fit(X[train_idx], y_human[train_idx])
y_hat_holdout = calibrator.predict(X[holdout_idx])

# 4. Held-out experiment falsification test (H0: calibrated ATE == human ATE)
diffs = []
for exp in np.unique(exp_ids[holdout_idx]):
    m = (exp_ids[holdout_idx] == exp)
    t = is_treatment[holdout_idx][m]
    ate_cal = y_hat_holdout[m][t == 1].mean() - y_hat_holdout[m][t == 0].mean()
    ate_hum = y_human[holdout_idx][m][t == 1].mean() - y_human[holdout_idx][m][t == 0].mean()
    diffs.append(ate_cal - ate_hum)

z_stat = np.mean(diffs) / (np.std(diffs, ddof=1) / np.sqrt(len(diffs)))
assert abs(z_stat) < 1.96, f"FALSIFICATION FAILED: z={z_stat:.2f} SE from human benchmark"
```

- **Outcome:** Reproduces Spotify's exact verification barrier: rejects rigid linear calibrators (which land ~3.8 SE off) while admitting nonlinear tree models only when held-out calibrated effects stay statistically indistinguishable from human outcomes.

### How to Apply Step by Step

1. Query the LLM multiple times (`K >= 5`–`10` stochastic draws) per experimental unit and average the predictions to reduce sampling-temperature measurement error before calibration.
2. Partition historical A/B tests strictly by `experiment_id` into calibration-training and held-out falsification sets (prefer temporal hold-outs where the newest tests form the validation set).
3. Train nonlinear calibrators (Random Forest, Gradient-Boosted Trees) taking the averaged LLM prediction plus pre-treatment covariates as features, benchmarking them explicitly against an OLS baseline.
4. Run the held-out falsification test on treatment-effect deltas (not just row-level R²); block any calibrator that rejects the null hypothesis of zero difference against human ATEs.

- **Where to use:** Building and validating surrogate calibration layers on large, homogeneous historical A/B test archives (e.g., recurring copy, notification, or headline tests).
- **When NOT to use:** Small historical archives (<50–100 experiments) where flexible tree models overfit noise and the falsification test lacks statistical power to detect severe calibration bias.
- **Verification check:** Confirm the falsification test is computed on experiment-level treatment effects from strictly unseen experiments, reports standard errors / z-score (failing if statistically significant), and verifies variance reduction from K-draw averaging.

### Trade-Offs

- **More LLM draws per unit (K=10–20) vs. API latency & token cost?** Increasing K cuts sampling-temperature measurement error and its resulting attenuation bias at a 1/sqrt(K) rate, multiplying inference spend linearly—still cheap compared to multi-week traffic experiments when using compact models like `gpt-4o-mini`.
- **Flexible nonlinear calibrators (RF/GBT) vs. interpretable linear OLS?** Tree ensembles capture threshold and saturation nonlinearities between LLM scores and human CTRs (passing falsification where OLS fails by 3.8 SE), at the cost of poorer extrapolation outside the historical feature support—reinforcing Comparability limits.

### Common Mistakes & Anti-Patterns

- Evaluating a surrogate calibrator only on row-level MSE/R² instead of running an experiment-level held-out falsification test on treatment effects.
- Drawing a single stochastic LLM prediction per variant at non-zero temperature and ignoring measurement-error attenuation.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Adds concrete 2026 empirical evidence to AIE Ch. 3 showing linear calibration fails by 3.8 SE while RF/GBT nonlinear calibration + multi-draw averaging passes held-out falsification.
- **[extends] anthropic-infra-noise-coding-evals** (eval-governance-and-uncertainty-budget): Connects with Article #13 on evaluation noise: just as infrastructure variance distorts coding benchmarks, token-sampling variance acts as classical measurement error that attenuates LLM surrogate treatment effects.

---

## 4. The Novelty Paradox & Why Upworthy Is a Near-Ideal Best Case

- **Original heading:** The real limitation is about future interventions
- **URL:** https://software-engineering-brain.vercel.app/articles/spotify-llms-replace-humans-ab-tests#novelty-paradox-and-external-validity

> **Plain idea:** You can only partially check Surrogacy and Comparability on past experiments—never prove them for an invention you have never shipped. That creates a brutal irony: LLM A/B testing is least justified on the genuinely novel features, UIs, and pricing models where skipping slow human tests would be most valuable.

### Full Theory & Reasoning

Passing a historical falsification test does not grant a blank check for future experiments. Spotify emphasizes that Surrogacy and Comparability can only be partially assessed on historical data; they can NEVER be proved to hold for a treatment you have never tested before. This introduces the central constraint of LLM-based experimentation: the further a new treatment departs from past tested interventions, the weaker the empirical basis for trusting LLM outputs as valid proxies for human responses.

Consider the changes product organizations care about most—a genuinely new UI paradigm, a new pricing model, or a product feature unlike anything previously shipped. In every one of those high-stakes settings, Surrogacy and Comparability are inherently untestable prior to collecting real human data. Hence Spotify's core paradox: the setting in which LLMs offer the greatest potential benefit for A/B testing is precisely the setting where they are least likely to work. Human randomized experiments therefore remain indispensable for true product innovation.

Spotify also supplies an essential external-validity warning about its own positive calibration result: the Upworthy Research Archive is a near-ideal best-case scenario for LLM surrogacy. Three structural traits stack the deck in favor of LLMs there: (1) the outcome is simple and binary (click or not), (2) treatments are purely text-based and linguistically similar (alternative news headlines), and (3) frontier LLMs are pretrained on vast amounts of internet text about what makes headlines engaging. When treatments instead modify visual layouts, recommendation algorithms, or pricing structures, justifying Surrogacy and Comparability becomes far harder. Today, there is no empirical evidence that these conditions hold generally across a company's full portfolio of innovations as would be required to deploy LLM replacement at scale.

### Principle & Rule

- **Restrict Surrogate Extrapolation to Incremental, In-Distribution Variants:** Classify every proposed experiment by novelty distance from historical calibration data; permit calibrated LLM surrogates only for incremental text/copy tweaks within proven domains and mandate human A/B tests for novel UIs, algorithms, pricing, or cross-surface changes. *(Historical validity on near-ideal binary text benchmarks (like Upworthy headlines) does not transfer to structurally novel or non-textual interventions where surrogate assumptions are untestable.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Surrogacy and comparability can be partially assessed on historical data, but can never be proved to hold for a treatment never tested before.
- The further a new treatment departs from past tested treatments, the weaker the basis for trusting LLM output; for genuinely new interventions (a different UI paradigm, a new pricing model, a feature unlike anything shipped), assumptions are inherently untestable.
- The setting in which LLMs offer the most benefit for A/B testing is precisely where they are least likely to work; human experiments remain indispensable for true product innovation.
- Upworthy is a near-ideal test case for LLM surrogacy: (1) binary outcome (click or not), (2) text-based and linguistically similar treatments (headline variants), and (3) LLMs are trained on vast text about what makes headlines engaging.
- For treatments changing layouts, algorithms, or pricing, the conditions are harder to justify; there is no empirical evidence they hold generally across a company's innovation portfolio at scale.

**What we infer for engineering:**
- Publishing an internal 'Surrogate Eligibility Taxonomy' prevents teams from over-generalizing a successful headline/copy pilot into pricing or ranking experiments where failure modes are silent and expensive.
- Because tree-based calibrators (RF/GBT) flatten out outside their training support, out-of-distribution novelty simultaneously degrades both the theoretical assumptions AND the mechanical calibration predictor.

*The 3-tier Novelty Distance Governance Matrix below is an original decision rubric operationalizing Spotify's external-validity boundary between Upworthy-like text tweaks and genuine product innovation.*

### Worked Example (Original Created Example): 3-Tier Experiment Novelty Governance Matrix

- **Scenario:** A VP of Product asks the experimentation platform team to write clear rules governing when teams may rely on calibrated LLM predictions versus mandatory live user A/B tests across Q4 launches.
- **Implementation:** Encode a three-tier novelty rubric into experiment review templates separating incremental copy tests from structural layout/algorithm/pricing launches.

```text
TIER 1 — Incremental In-Distribution (Upworthy-like)
  Examples : Headline / push-copy / email-subject variants; binary CTR; same surface
  Policy   : Calibrated RF/GBT surrogate ALLOWED for pre-filtering & ranking; human A/B for final ship

TIER 2 — Adjacent / Multi-Modal Changes
  Examples : New card layout, visual hierarchy changes, composite retention metrics
  Policy   : Surrogate replacement FORBIDDEN; LLM permitted ONLY as variance-reduction covariate

TIER 3 — Genuine Product Innovation (Untestable Assumptions)
  Examples : New UI paradigm, new pricing/packaging tier, novel ML ranking algorithm, 0->1 feature
  Policy   : MANDATORY randomized human A/B test; zero decision weight on LLM simulated ATEs
```

- **Outcome:** Aligns leadership expectations with causal reality: captures speed gains on repetitive copy triage without exposing strategic pricing, UI, or algorithmic bets to untestable surrogate errors.

### How to Apply Step by Step

1. Audit whether your experiment shares Upworthy's three enabling traits (binary outcome, text-only linguistically similar variants, strong LLM pretraining relevance).
2. Tag every experiment proposal with its novelty tier (incremental text vs. layout/algorithm vs. pricing/new paradigm) before allowing surrogate tooling.
3. Enforce a hard platform policy forbidding LLM-only ship/kill decisions on Tier 2 and Tier 3 innovations.
4. Whenever extrapolating even within Tier 1, require periodic randomized human spot-checks to detect silent external-validity breakdown.

- **Where to use:** Experimentation governance policies, AI-eval platform guardrails, and executive reviews of synthetic user research vendors.
- **When NOT to use:** Do not use a positive text-headline benchmark (like Upworthy) as sales proof that LLM A/B replacement works across your entire product roadmap.
- **Verification check:** Confirm that every pricing, algorithmic, and new-UI-paradigm launch in the last quarter used a live randomized human A/B test with zero reliance on simulated LLM treatment effects for the ship decision.

### Trade-Offs

- **Conservative novelty bans vs. permissive surrogate adoption across product teams?** Permissive rollout speeds up low-level experimentation on paper, but silently introduces unmeasurable causal bias on high-stakes launches where a single wrong pricing or UI call dwarfs months of saved experiment time.
- **Investing in multimodal/UI-aware LLMs vs. running faster human experiments?** Multimodal models may narrow representational gaps on layouts, yet cannot eliminate the fundamental untestability of Surrogacy and Comparability for genuinely novel interventions—making faster human experimentation infrastructure (e.g., variance reduction) a higher-certainty investment.

### Common Mistakes & Anti-Patterns

- Extrapolating positive headline-CTR LLM benchmark results to pricing, checkout, visual redesign, or recommendation-algorithm decisions.
- Using synthetic LLM experiments precisely on high-uncertainty 0-to-1 bets because 'we don't have enough traffic or time for a real A/B test'.

### Knowledge Connections

- **[confirms] ai-engineering** (ai-architecture-user-feedback): Confirms AIE Ch. 10: live user feedback loops cannot be eliminated by offline or synthetic models whenever user preferences encounter novel product paradigms.
- **[confirms] arch-hard-parts** (no-best-practices): Confirms SAHP Ch. 1: context governs validity—a method that works cleanly in a homogeneous binary-text archive fails when lifted blindly onto heterogeneous product portfolios.

---

## 5. The Historical-Data Paradox, Model Drift & Temporal Bias

- **Original heading:** Calibration needs the data you are trying to avoid collecting
- **URL:** https://software-engineering-brain.vercel.app/articles/spotify-llms-replace-humans-ab-tests#data-paradox-and-calibration-drift

> **Plain idea:** Trustworthy calibration demands thousands of homogeneous past human A/B tests—the exact data teams hoped to avoid collecting—and then decays anyway whenever LLM providers update models (potentially invalidating calibration within six months), forcing continuous fresh human experiments.

### Full Theory & Reasoning

A second structural paradox undermines the 'skip user experiments' narrative: trustworthy calibration requires the very human experimentation data teams are trying to avoid collecting. The Upworthy Research Archive succeeded as a calibration substrate because it provides thousands of past A/B tests of a single, uniform type with consistent outcome logging. Real product organizations rarely resemble Upworthy. Most product teams hold a heterogeneous collection of experiments spanning different UI surfaces, product areas, user intents, and often inconsistent logging schemas—preventing them from pooling past runs into one clean calibration model.

Consequently, Spotify's framework does NOT eliminate the need for user experiments. At best, it reduces how many future user experiments are needed when upcoming tests closely resemble a large body of experiments already run, allowing statistical extrapolation to fill the gap. The upfront investment in running rigorous human A/B tests is not optional; it is the exact foundation that makes calibrated LLM surrogacy trustworthy in the first place.

Even after paying that upfront data cost, calibration is not a one-time asset. Any calibration function is fitted to a specific LLM at a specific point in time. Because LLM providers continuously update, fine-tune, or replace hosted models, Spotify warns that a calibration function learned today may no longer be valid six months from now—even under the same nominal model name. Worse, refitting a calibration function after a model change cannot simply replay stale historical experiments indefinitely: any new calibration should ideally be fitted on fresh user experiments to prevent temporal bias as user behavior and platform context evolve. Even if future model improvements, better prompting, or fine-tuning make Surrogacy and Comparability more realistic over time, organizations still need live user experiments to calibrate outputs and verify that they map faithfully to human behavior. Better LLMs are not an exit ramp from human validation.

### Principle & Rule

- **Pin Calibration Artifacts to Exact Model Snapshots & Refresh on Live Human Tests:** Treat every LLM calibration function as a perishable artifact version-pinned to an exact model checkpoint, surface schema, and expiration window (<=6 months), requiring fresh randomized human experiments for periodic refitting and falsification. *(Provider model updates, heterogeneous product logging, and shifting user behavior silently invalidate historical calibration functions and introduce temporal bias if stale training experiments are reused.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Upworthy includes thousands of past experiments of a single type, whereas most product teams have a diverse collection of experiments across different surfaces and product areas, often with different logging.
- The framework does not eliminate user experiments; it only reduces how many are needed when new experiments resemble past ones via extrapolation. Upfront investment in actual user responses is not optional.
- Any calibration function is fit to a specific model at a specific point in time; LLM providers update and replace models, so a calibration learned today may not be valid six months from now, even for the same model.
- Any new calibration function should ideally be fitted on new user experiments, otherwise it may suffer temporal bias.
- Even if better LLMs, prompting, or fine-tuning make surrogacy and comparability more realistic over time, teams still need user experiments to calibrate outputs or check they map to user outcomes; advances in LLM predictions are not a way out of human validation.

**What we infer for engineering:**
- Teams using hosted API aliases (like `gpt-4o-mini` without a pinned date snapshot) face unannounced silent drift—so production surrogate pipelines must pin immutable model versions or self-host open-weights checkpoints AND still monitor temporal user drift.
- Maintaining a standing 'sentinel' allocation of real human A/B tests (e.g., 10%–20% of ongoing homogeneous experiments) provides the fresh ground-truth stream required to detect calibration decay and refit without temporal bias.

*The version-pinned calibration lifecycle registry below is an original operational blueprint implementing Spotify's model-snapshot binding, 6-month expiry, and fresh-human-data refit policy.*

### Worked Example (Original Created Example): Version-Pinned Calibration Registry with 6-Month TTL & Sentinel Refit

- **Scenario:** An ML experimentation team deployed an RF calibrator for home-feed promo copy in January, and the LLM provider silently rolled a minor model weight update in May while user seasonality shifted.
- **Implementation:** Store every calibrator in a registry keyed by `(surface_id, schema_version, pinned_model_snapshot, fit_date)` with a hard 180-day TTL and automated falsification checks against a rolling stream of fresh sentinel human A/B tests.

```text
calibrator_artifact:
  id: "home-feed-promo-copy-calibrator-v4"
  surface_id: "mobile_home_card_v2"
  logging_schema_hash: "sha256:9f4c...a12"
  model_snapshot: "gpt-4o-mini-2026-01-15"   # NEVER use unpinned rolling alias
  prompt_hash: "sha256:3b18...e09"
  draws_per_unit: 8
  model_family: "GradientBoostingRegressor"
  trained_on_human_tests:
    count: 420
    date_window: "2025-07-01..2026-01-15"
  governance:
    max_ttl_days: 180                        # Hard block after 6 months
    sentinel_human_test_rate: 0.15           # 15% of tests run on live humans
    auto_falsification_z_limit: 1.96         # Auto-revoke if sentinel z > 1.96
    refit_policy: "fresh_human_window_only"  # Avoid temporal bias from stale tests
```

- **Outcome:** Blocks stale or provider-drifted calibrators automatically before silent bias corrupts decisions, and guarantees fresh human experiments continuously renew the calibration window.

### How to Apply Step by Step

1. Audit historical experiment homogeneity first: never pool experiments across different surfaces, metrics, or logging schemas into a single calibrator.
2. Pin immutable model checkpoints and prompt hashes inside every calibration artifact metadata record.
3. Enforce a hard expiration TTL (<=6 months) and immediately invalidate calibration whenever the underlying LLM, system prompt, or product logging changes.
4. Reserve a continuous sentinel budget of fresh human A/B tests both to run rolling falsification checks and to supply non-temporally-biased training data for refits.

- **Where to use:** Production experimentation platforms operating calibrated LLM surrogates over months or years across evolving LLM APIs.
- **When NOT to use:** Do not invest engineering effort building a calibration pipeline for a low-volume surface (<100 homogeneous experiments/year); the upfront human data and maintenance cost exceeds simply running human A/B tests.
- **Verification check:** Confirm the surrogate serving layer throws a hard error if `model_snapshot` changes, `logging_schema_hash` drifts, `age_days > 180`, or rolling sentinel falsification fails.

### Trade-Offs

- **Upgrading to a newer frontier LLM vs. preserving calibration continuity?** Upgrading models may improve raw signal quality, but immediately invalidates the existing calibration function and requires paying a fresh human-experiment recalibration tax.
- **Pooling heterogeneous past experiments for volume vs. strict single-surface training?** Cross-surface pooling inflates apparent sample size but mixes incompatible logging and outcome mappings, breaking Comparability; strict single-surface scoping preserves validity at the cost of fewer eligible surfaces.

### Common Mistakes & Anti-Patterns

- Fitting a calibration function once against an unpinned hosted LLM alias and trusting it indefinitely across quarters.
- Refitting a drifted calibrator exclusively on 2-year-old historical experiments, silently baking temporal bias into new product decisions.

### Knowledge Connections

- **[updates] ai-engineering** (ai-architecture-user-feedback): Updates AIE Ch. 10 with concrete operational decay horizons (<=6 months under provider updates) proving why continuous fresh user feedback is required even for calibrated surrogate pipelines.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirms FSA2 Ch. 6 on continuous governance: proxy metrics and fitness checks decay as systems evolve and must be continuously re-anchored against ground truth.

---

## 6. Constructive Roles: Pre-Experiment Idea Filtering & Variance Reduction

- **Original heading:** Final words: User experiments work by design, LLM-based experiments by assumption
- **URL:** https://software-engineering-brain.vercel.app/articles/spotify-llms-replace-humans-ab-tests#llms-as-experiment-accelerators-not-replacements

> **Plain idea:** Rejecting LLMs as human replacements does not make them useless in experimentation. Used upstream to filter weak ideas before they burn traffic slots, or inside real A/B tests as covariates for variance reduction, LLM predictions make human experiments faster and sharper without ever giving up identification by design.

### Full Theory & Reasoning

In its closing synthesis, Spotify situates LLM predictions inside the broader history of proxy metrics in product experimentation. Like every proxy metric ever adopted by tech organizations, LLM surrogates work right up until the relationship between the proxy and the true user outcome shifts. The value of the surrogate endpoint framework is that it makes that hidden relationship explicit, testable on historical archives, and transparent about the exact failure mode when it breaks—while staying honest that it cannot guarantee validity for the experiment a team cares about most: testing something genuinely new.

Crucially, rejecting full substitution opens two high-leverage, statistically sound roles where LLM predictions make human experiments demonstrably better. First, pre-experiment filtering (idea screening): when strong historical data exist and candidate variants resemble past tests, LLM predictions can screen out weak ideas before they consume scarce experiment slots, engineering bandwidth, and user traffic—raising the hit rate of the ideas that reach online testing. Second, variance reduction covariates: inside a real randomized user experiment, pre-computed LLM predictions can be incorporated as regression-adjustment covariates (analogous to CUPED / covariate-adjusted ATE estimation) to reduce outcome variance and shrink confidence intervals, allowing real human experiments to reach statistical significance faster or with less traffic.

The mathematical difference between these two worlds is night and day. When an LLM prediction serves as a covariate for variance reduction inside a randomized experiment, causal identification STILL holds strictly by design via random assignment—even if the LLM proxy is imperfect or drifts, a poor covariate simply yields less variance reduction rather than introducing causal bias. Substituting LLMs for human outcomes is an entirely different move: it trades identification by design for identification by assumption. Spotify's parting mandate is unambiguous: do not give that up.

### Principle & Rule

- **Keep Randomization as the Causal Anchor; Use LLMs for Selection and Efficiency:** Deploy LLM predictions in experimentation pipelines as upstream idea filters and in-experiment variance-reduction covariates, preserving randomized human measurement as the unbiased decision authority. *(Variance-reduction covariates and upstream screening improve experiment throughput and sensitivity while retaining unbiased causal identification by design even if the LLM proxy degrades.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Like all proxy metrics, LLM surrogates work until the relationship between proxy and outcome shifts; the surrogacy framework makes that relationship explicit and testable, but cannot guarantee it holds for testing something new.
- LLM predictions can make human experiments better in two concrete ways: (1) filtering out weak ideas before they consume an experiment slot, and (2) serving as covariates for variance reduction.
- These roles improve experimental selection and efficiency when strong historical data exist and new treatments resemble past ones.
- Substituting LLMs for human outcomes trades identification by design for identification by assumption; final admonition: 'Do not give that up.'

**What we infer for engineering:**
- Using an LLM prediction as a pre-treatment / item-level covariate in CUPED or Lin's regression-adjusted ATE estimator is bias-safe by design (provided the covariate is computed identically and independently of treatment assignment, or properly cross-fitted in prediction-powered inference / PPI setups).
- Upstream idea filtering still carries a false-negative risk if raw LLM attenuation or Surrogacy gaps discard an unconventional breakout idea—so teams should periodically let a small randomized 'wild-card' fraction of low-scoring ideas enter human tests.

*The two-stage Hybrid Experimentation Funnel (LLM pre-screening + CUPED-style LLM covariate adjustment in a live human A/B test) below is an original blueprint operationalizing Spotify's constructive recommendations.*

### Worked Example (Original Created Example): Hybrid Funnel: LLM Idea Screening + Covariate-Adjusted Human A/B Test

- **Scenario:** A content team generates 25 candidate notification copy variants each week, has traffic capacity for only 3 online A/B slots, and wants faster human readouts without sacrificing causal validity.
- **Implementation:** Stage 1 scores all 25 drafts with multi-draw calibrated LLM predictions to select the top 2 candidates plus 1 random wild-card for the 3 live slots. Stage 2 runs a standard randomized human A/B test and uses the pre-treatment user/item LLM score as a CUPED variance-reduction covariate—preserving 100% identification by design.

```text
import numpy as np

# STAGE 1: Upstream Idea Filtering (conserve scarce experiment slots)
# Rank 25 copy drafts via K-draw calibrated LLM score; advance top-2 + 1 wild-card
selected_variants = top_k_by_calibrated_llm(drafts, k=2) + random_wildcard(drafts, k=1)

# STAGE 2: Live Randomized Human A/B Test + LLM Covariate Variance Reduction (CUPED)
# X_llm is strictly pre-treatment (independent of random assignment T)
theta = np.cov(y_human, x_llm_pretreatment, ddof=1)[0, 1] / np.var(x_llm_pretreatment, ddof=1)
y_cuped = y_human - theta * (x_llm_pretreatment - x_llm_pretreatment.mean())

ate_unbiased = y_cuped[T == 1].mean() - y_cuped[T == 0].mean()
var_reduction = 1.0 - (np.var(y_cuped, ddof=1) / np.var(y_human, ddof=1))
print(f"Unbiased Human ATE: {ate_unbiased:+.4f} | Variance reduced by: {var_reduction:.1%}")
# Note: Even if x_llm drifts, ate_unbiased remains causally unbiased BY DESIGN!
```

- **Outcome:** Reclaims traffic efficiency (only strong drafts enter scarce A/B slots) and speeds up human test convergence via variance reduction while keeping 100% causal identification guaranteed by randomization.

### How to Apply Step by Step

1. Position LLM predictions strictly upstream of experiment slot allocation to rank and filter out clearly weak drafts on historically well-covered surfaces.
2. Include a small randomized wild-card pass-through rate (e.g., 10%–15%) during pre-screening so unexpected innovations are never silently killed by LLM attenuation or novelty blind spots.
3. Feed strictly pre-treatment LLM predictions into live randomized A/B analyses as variance-reduction covariates (CUPED / regression adjustment) to tighten confidence intervals without introducing bias.
4. Keep final ship/kill authority exclusively on randomized human outcomes—never allowing surrogate estimates to override or replace online causal measurement.

- **Where to use:** Mature experimentation funnels facing high idea volume, scarce traffic slots, or slow MDE convergence on high-variance metrics.
- **When NOT to use:** Never use post-treatment LLM predictions (predictions that depend on the treatment arm itself) inside naive CUPED without proper causal adjustment—doing so injects post-treatment collider/mediation bias and breaks identification by design.
- **Verification check:** Confirm that any LLM covariate used for variance reduction passes an A/A balance check (zero correlation with treatment assignment `T`), yields measurable variance reduction, and leaves the randomized human ATE estimator unbiased.

### Trade-Offs

- **Aggressive LLM pre-filtering (top 5% only) vs. moderate filtering with wild-cards?** Aggressive filtering maximizes short-term hit rate on incremental tweaks but risks censoring genuinely novel ideas where the LLM lacks Surrogacy; reserving wild-card slots protects innovation discovery and supplies calibration feedback.
- **LLM covariates for variance reduction vs. historical user-metric CUPED covariates?** Historical user behavior is usually the strongest covariate for returning users, whereas LLM predictions shine for cold-start items or new content variants where prior item metrics do not yet exist—and both can be combined safely when strictly pre-treatment.

### Common Mistakes & Anti-Patterns

- Substituting human A/B outcomes with LLM surrogates on strategic launches to 'save two weeks', silently forfeiting causal identification by design.
- Plugging treatment-dependent (post-treatment) LLM predictions into a naive CUPED variance-reduction formula, corrupting unbiasedness.

### Knowledge Connections

- **[updates] ai-engineering** (evaluate-ai-systems): Operationalizes AIE Ch. 4's hybrid evaluation guidance into a concrete two-stage funnel: LLM screening upstream + variance-reduction covariates inside live randomized user tests.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirms PRAG Ch. 4's defensive engineering ethos: design statistical pipelines that fail safely—a drifted variance-reduction covariate degrades efficiency gracefully rather than silently corrupting causal truth.

---

## Diagrams & Visual Models

### Figure 1 (Inspected Causal DAG) — The Surrogacy Assumption — Full Causal Mediation DAG

- **What it shows:** A causal directed acyclic graph (DAG) with three horizontal nodes—Treatment (blue), LLM prediction (green), and Human outcome (orange)—connected left-to-right, plus a Covariates node (grey) below pointing into both LLM prediction and Human outcome. A dashed arc directly from Treatment to Human outcome is explicitly labeled 'blocked'.
- **How to read:** Trace every causal arrow leaving Treatment: under Surrogacy, 100% of the treatment effect must pass through LLM prediction before reaching Human outcome. Because the direct Treatment -> Human outcome path is blocked (after conditioning on Covariates and LLM prediction), treatment assignment carries zero extra predictive power for human behavior.
- **Key insight:** Any aspect of a treatment that affects real users without altering the LLM prediction (latency, visual layout, pricing friction) reopens the dashed direct arrow—breaking Surrogacy and causing permanent identification bias.

```text
                     - - - - - - blocked - - - - - - >
             .-----------------------------------------------.
             :                                               v
   +-------------------+       +-------------------+       +-------------------+
   |     Treatment     | ----> |  LLM prediction   | ----> |   Human outcome   |
   +-------------------+       +-------------------+       +-------------------+
                                         ^                         ^
                                         |                        /
                                         |                       /
                               +-------------------+            /
                               |    Covariates     |-----------'
                               +-------------------+

   Condition: Treatment _|_ Human outcome  |  (LLM prediction, Covariates)
```

### Figure 2 (Inspected Distribution Overlap Schematic) — The Comparability Assumption — Cross-Sample Outcome Distribution Overlap

- **What it shows:** Two parallel vertical pipelines: on the left, Human experiment (blue) feeds into Distribution of outcomes; on the right, LLM simulation (green) feeds into Distribution of outcomes. An orange double-headed arrow labeled 'Overlap' links the two outcome distributions.
- **How to read:** Compare left (historical human A/B data used to fit the calibration function) against right (the new LLM-simulated experiment). Comparability holds only when the conditional mapping from covariates and LLM predictions to human outcomes remains stable and overlaps across both samples.
- **Key insight:** Whenever a new treatment departs from past experiments or an LLM provider updates weights, the Overlap breaks—invalidating the learned calibration function even if Surrogacy held historically.

```text
   +-----------------------+                     +-----------------------+
   |   Human experiment    |                     |    LLM simulation     |
   |  (Historical archive) |                     |   (New candidate)     |
   +-----------+-----------+                     +-----------+-----------+
               |                                             |
               v                                             v
   +-----------------------+      Overlap        +-----------------------+
   |     Distribution      | <=================> |     Distribution      |
   |      of outcomes      |  (Stable P(Y|S,X))  |      of outcomes      |
   +-----------------------+                     +-----------------------+

   Breaks under: novel UI/pricing/algorithms, surface shifts, or <=6m LLM drift
```

## Comparison of Experimentation Approaches Using LLMs vs. Live Human A/B Tests

| Approach | Causal Basis | Empirical Performance (Spotify / Upworthy) | Best Valid Use Case & Core Risk |
| --- | --- | --- | --- |
| Raw LLM Predictions (Direct Substitution) | Unvalidated assumption only | Recovered only 39% of observed human ATE (`gpt-4o-mini`); systematic attenuation toward zero | Never use for shipping decisions; underestimates product value by >50% |
| Linear Calibration (OLS) | Assumption (Surrogacy + Comparability + Linearity) | Failed held-out falsification test: 3.8 standard errors from human benchmark | Do not deploy; too rigid to map LLM probabilities to human behavior |
| Nonlinear ML Calibration (RF / GBT) + K-Draw Averaging | Assumption (Surrogacy + Comparability); untestable on novel treatments | Passed held-out falsification (within human sampling error) on homogeneous Upworthy headlines | Only incremental variants matching large homogeneous archives; decays in <=6 months under model drift and fails on novel UI/pricing |
| Hybrid: LLM Pre-Screening + Variance-Reduction Covariates in Human A/B | Identification BY DESIGN (randomization preserved) | Improves idea selection and statistical efficiency while remaining unbiased even under proxy drift | Recommended production default: filter weak ideas before slots + tighten human A/B confidence intervals |
| Full Randomized Human A/B Test | Identification BY DESIGN (gold standard) | Ground-truth benchmark; indispensable for novel UIs, pricing models, and new algorithms | Mandatory for true product innovation and periodic sentinel recalibration; higher calendar/traffic cost |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#evaluation-methodology** (2026-08-13): Updates AIE Ch. 3 with Spotify's Aug 2026 biostatistics surrogate-endpoint formalization (Surrogacy + Comparability) and Upworthy benchmarks showing raw `gpt-4o-mini` recovers only 39% of human ATEs, OLS calibration fails by 3.8 SE, and valid historical recovery requires multi-draw temperature averaging plus nonlinear RF/GBT calibration validated via held-out falsification tests.
- **[UPDATES] ai-engineering#evaluate-ai-systems** (2026-08-13): Updates AIE Ch. 4 by separating unsafe LLM substitution (trading identification by design for untestable assumptions) from two statistically sound hybrid roles: pre-experiment filtering of weak ideas before consuming experiment slots and using LLM predictions as variance-reduction covariates inside real randomized human A/B tests.
- **[CONFIRMS] ai-engineering#ai-architecture-user-feedback** (2026-08-13): Confirms AIE Ch. 10 on the irreplaceability of live user feedback loops: genuinely novel interventions (UI paradigms, pricing models, unprecedented features) violate testable surrogate assumptions, and provider model drift can invalidate learned calibrations within 6 months unless continuously re-anchored on fresh user experiments.
- **[CONFIRMS] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-08-13): Confirms FSA2 Ch. 6 on proxy-metric governance: like architectural fitness proxies, LLM surrogate metrics hold only until the underlying proxy-to-outcome mapping shifts across surfaces or time, requiring explicit falsification gates and continuous ground-truth verification.
