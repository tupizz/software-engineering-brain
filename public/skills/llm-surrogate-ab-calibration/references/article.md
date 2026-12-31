# Reference Article Sections for `llm-surrogate-ab-calibration`

- Original source: https://engineering.atspotify.com/2026/8/when-can-llms-replace-humans-in-a-b-tests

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

