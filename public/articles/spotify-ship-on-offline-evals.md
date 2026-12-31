# ART-17 · When Can You Ship on Offline Evals Alone?

> Why A/B tests bound product risk by design while offline evals only bound it by fragile assumptions—from measurement-error attenuation (24% vs. 60% R²) to Simpson's paradox, arm-dependent LLM-judge bias, and post-deployment drift.

- **Author / Organization:** Mårten Schultzberg (Principal Product Manager, Data Science) · Spotify
- **Published:** 2026-11-19
- **Track:** Applied AI & Experimentation
- **Original Source:** https://engineering.atspotify.com/2026/11/when-can-you-ship-on-offline-evals-alone
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/spotify-ship-on-offline-evals
- **Verification Proof:** 10/10 independent Q&A · Ledger 15/18 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Teams iterating on prompts, agent architectures, and underlying LLMs want to replace days-or-weeks online A/B tests with hours-long offline evals, yet lack a principled way to know when an offline eval score genuinely bounds the risk of shipping a change that harms real users.
- **Target audience:** Applied AI engineers, experimentation/data scientists, ML platform leads, and product managers designing release gates, LLM-as-a-judge pipelines, and A/B testing strategies for LLM-powered features.
- **Central argument:** Online A/B tests bound the risk of harming users by design through randomization, whereas shipping on offline evals alone can only offer comparable guarantees by relying on strong, hard-to-verify, and time-drifting assumptions—requiring a homogeneous exchangeable experiment corpus, meta-analytic correction for measurement-error attenuation, arm-independent LLM-judge errors, surrogacy-scaled Kill/A/B/Ship thresholds, and continuous random A/B audits on the decision tails.
- **Progression:** The article formalizes the decision problem as estimating the conditional distribution of true online effects given observed offline eval effects, defines a 4-assumption bivariate-normal working model, demonstrates how measurement error attenuates R² (24% naive vs. 60% true), derives a 3-way Kill/A/B/Ship decision gate whose thresholds widen as surrogacy weakens, and then stress-tests three fatal real-world failure modes—heterogeneous pooling (Simpson's paradox), arm-dependent LLM-judge bias, and post-deployment ground-truth censoring—before concluding why Spotify keeps pairing offline evals with online experiments.

### How to Explain to Humans

Think of an offline eval like a wind-tunnel test and an A/B test like flying the plane with passengers. You can only skip test flights if you have proven how wind-tunnel scores map to real flight safety for this exact aircraft class—without mixing jetliners and gliders (Simpson's paradox), without a wind-tunnel sensor that flatters one manufacturer's wing (arm-dependent judge bias), and without stopping check-flights once you trust the tunnel (drift blindness). Even when the tunnel is great, noisy gauges make a 60% true match look like 24% unless you strip out measurement noise.

### How LLMs Should Operationalize This

When evaluating whether an AI team can ship changes from offline evals without an A/B test: (1) frame the target quantity as the conditional distribution of true online effect given observed offline effect; (2) never trust naive R²—apply meta-analytic measurement-error de-attenuation before declaring an eval weak or strong; (3) stratify paired historical experiments into homogeneous classes to rule out Simpson's paradox; (4) test LLM judges specifically for arm-dependent bias (critical during model swaps where self-preference arises) rather than generic constant bias; (5) deploy a 3-region Kill/A/B/Ship gate calibrated to de-attenuated R² plus a mandatory random A/B audit pool on Ship/Kill tails; and (6) default to pairing offline evals (for fast filtering) with online A/B tests whenever assumptions cannot be validated or long-term outcomes matter.

## Core Principles

- **A/B Tests Bound Risk by Design; Offline Evals Only by Assumption:** Randomization in online A/B tests directly bounds the risk of harming real users, whereas offline evals can only offer comparable guarantees under strong distributional, homogeneity, error, and stability assumptions.
- **Always De-Attenuate Measurement Error Before Judging Surrogacy:** Sampling error in offline evals, LLM-judge variance, and online A/B noise systematically dilute naive R² estimates (e.g., 24% observed vs. 60% true); use meta-analytic error models before dismissing or calibrating an eval.
- **Scale Ship/Kill Thresholds to Surrogacy Strength:** Whenever R² < 1, weakly positive offline gains can still harm online metrics; weaker offline-online correlation demands stricter offline thresholds, routing most changes back to A/B tests.
- **Test LLM Judges for Arm-Dependent Bias, Not Generic Bias:** Constant arm-independent judge bias cancels out in treatment-minus-control deltas, but arm-dependent bias (such as self-preference during model swaps) distorts both effect estimates and surrogacy—and can flip the sign.
- **Audit Ship and Kill Tails to Counter Post-Deployment Censoring:** Deploying an offline gate stops A/B tests precisely in the regions where it makes decisions; only a random audit pool preserves ground truth across all regions to detect surrogacy drift.

---

## 1. Formalizing Eval-Only Shipping Risk and the Four-Assumption Working Model

- **Original heading:** TL;DR, What do we need to know? & A simplified working model
- **URL:** https://software-engineering-brain.vercel.app/articles/spotify-ship-on-offline-evals#conditional-online-risk-and-working-model

> **Plain idea:** Shipping from offline evals alone is not about whether an eval looks 'correlated'—it requires knowing the conditional probability distribution of the true online user impact given any observed offline eval delta, which depends on four strict statistical assumptions.

### Full Theory & Reasoning

Modern LLM and agentic product teams rely on a four-part evaluation toolkit: offline evals, human evaluations, online A/B tests, and user surveys. Whenever a team modifies an AI feature—such as rewriting a prompt or swapping the underlying LLM—the primary tension sits between offline evals (fast checks run in hours on a fixed set of sample prompts before real users see the change, typically graded by LLM-as-a-judge) and online A/B tests (randomizing real users across old and new variants over days or weeks). Figure 1 depicts the idealistic sequential workflow where every product decision passes through offline evals first and an A/B test second; skipping the A/B step promises dramatically shorter feedback loops.

In Spotify's companion paper ('When Can You Ship on Evals Alone?'), Schultzberg formalizes what 'shipping on offline evals alone' must guarantee: making launch decisions solely from offline eval outcomes while strictly bounding the risk of shipping a change that actually harms the target online metric. Mathematically, achieving that bound requires knowing the conditional distribution of the true online treatment effect given the observed offline eval treatment effect. As illustrated in Figure 2, taking a vertical 'slice' through the joint distribution of observed offline eval effects and true online effects at any specific offline delta yields the conditional distribution answering how likely a change is to help or hurt real users.

Learning this joint-to-conditional mapping from historical data immediately runs into two structural challenges. First, the historical corpus must consist of paired offline eval effects and online treatment effects drawn from the exact same underlying relationship—you cannot pool heterogeneous experiments where an offline gain predicts an online gain in one class of changes but behaves differently or reverses in another. Second, both paired numbers are noisy estimates rather than ground-truth parameters: offline evals suffer sampling variance from drawing prompts from a broader distribution plus grading noise from LLM-as-a-judge, while online A/B treatment effects carry their own user-sampling error.

To analyze how risk bounds behave and how assumption violations break them, Spotify introduces a simplified working model resting on four explicit assumptions: (1) a sufficiently large, homogeneous pool of paired offline and online treatment effects, together with exchangeability—future candidate changes must come from the same class and follow the same offline-online relationship; (2) the true offline and true online treatment effects follow a bivariate normal distribution; (3) measurement errors are centered at zero with known variances and are independent across interventions; and (4) any errors introduced by using an LLM as a judge are independent of the treatment arm.

### Principle & Rule

- **Target the Conditional Online Effect Distribution, Not Point Correlation:** Before authorizing offline-eval-only launches, explicitly state and check the four working-model assumptions (homogeneity/exchangeability, joint effect distribution, known zero-mean measurement error variances, and arm-independent judge error) needed to estimate P(true online effect | observed offline effect). *(Bounding the probability of user harm requires a calibrated conditional uncertainty distribution; treating a raw offline delta as a deterministic proxy hides both sampling noise and structural assumption failures.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Standard AI quality toolkit: offline evals, human evaluations, online A/B tests, and surveys; typical changes include a new prompt or a different underlying LLM.
- Speed contrast: offline evals take hours (fixed sample prompts before real users see the change, often graded by LLM-as-judges); A/B tests take days or weeks (random real users vs. old version).
- Figure 1 shows the idealistic sequential decision flow (offline evals -> A/B test per product decision); Figure 2 shows the joint distribution of observed offline eval effects and true online effects, where a slice at any eval effect gives the conditional distribution of the true online effect.
- Companion paper titled 'When Can You Ship on Evals Alone?' formalizes bounding the risk of shipping something that harms the online metric.
- Two learning challenges: (1) paired offline/online observations from the same homogeneous relationship; (2) measurement error in both offline evals (sampling examples + LLM-as-a-judge) and online treatment effects.
- Simplified working model assumes: (1) large homogeneous pool + exchangeability for future changes; (2) bivariate normal true offline/online effects; (3) zero-mean, known-variance measurement errors independent across interventions; (4) LLM-judge errors independent of the treatment arm.

**What we infer for engineering:**
- Most teams fail at Step 1 before any statistics even run: they never archive paired offline-eval deltas and standard errors alongside every historical online A/B readout in a structured experiment registry.
- Because measurement error variance must be known (or accurately estimated) for each historical intervention, logging only point-estimate eval scores without sample size and per-item variance makes proper surrogacy calibration impossible later.

*The paired experiment registry schema below is an original creation illustrating the exact fields required to estimate Spotify's working model cleanly.*

### Worked Example (Original Created Example): Paired Offline-Online Experiment Registry Schema for Surrogacy Modeling

- **Scenario:** An AI search team wants to evaluate whether its offline relevance eval can eventually gate prompt tweaks without waiting two weeks per A/B test.
- **Implementation:** Log every paired historical change with its homogeneous change class, offline delta + offline standard error (combining prompt sampling and judge variance), online delta + online standard error, and judge/model metadata so the conditional distribution can be estimated without throwing away error structure.

```text
{
  "experiment_id": "exp-2026-104",
  "change_class": "prompt_instruction_refinement",
  "treatment_model": "llm-v4.2",
  "control_model": "llm-v4.2",
  "judge_model": "judge-v3.1",
  "offline_eval": {
    "delta": 0.042,
    "se": 0.011,
    "n_prompts": 1200,
    "judge_repeats": 3
  },
  "online_ab": {
    "metric": "7d_search_success_rate",
    "delta": 0.0085,
    "se": 0.0032,
    "n_users": 180000
  }
}
```

- **Outcome:** Within one quarter of paired launches in the same change class, the team has clean inputs to test homogeneity, compute de-attenuated R², and derive risk-bounded thresholds.

### How to Apply Step by Step

1. Define the single target online metric whose harm risk you want to bound (e.g., retention, task completion, or satisfaction) and the exact offline eval intended as its surrogate.
2. Record paired observations (offline delta + offline variance, online delta + online variance) for every shipped or tested change in a dedicated registry.
3. Tag every record with its change class (e.g., prompt tweak vs. retriever change vs. base LLM swap) and judge model version to verify exchangeability and arm-independence.
4. Verify that enough historical paired observations exist within a single homogeneous class before fitting the bivariate-normal working model.

- **Where to use:** Mature AI features running recurring, homogeneous iterations (e.g., frequent prompt refinements on a fixed base model) with an established online A/B experimentation platform.
- **When NOT to use:** Greenfield 0-to-1 AI features with fewer than a few dozen paired online experiments, or architectural overhauls where past offline-online relationships have no plausible exchangeability.
- **Verification check:** Inspect the paired experiment registry and verify that 100% of records include both point deltas AND variance/SE estimates for both offline and online sides, plus change-class and model/judge tags.

### Trade-Offs

- **Bivariate normal working model vs. distribution-free (non-parametric) bounds?** Bivariate normality yields closed-form conditional distributions and tighter, more actionable decision gates, but risks miscalibrated harm probabilities if real treatment effects are heavy-tailed or skewed.
- **Narrow change-class scope vs. broad cross-feature corpus?** Narrowing to one change class (e.g., prompt tweaks on one surface) protects exchangeability but shrinks sample size and increases estimation uncertainty; pooling broadly inflates sample size at the cost of violating homogeneity.

### Common Mistakes & Anti-Patterns

- Storing only offline point scores without offline sampling/judge standard errors, making measurement-error modeling impossible.
- Treating 'directionally aligned on 5 past launches' as proof of bounded online risk without estimating the conditional effect distribution.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Formalizes the link between offline evals and online product metrics in AIE Ch. 3 through a bivariate-normal conditional risk framework and explicit exchangeability requirements.

---

## 2. Measurement-Error Attenuation: Why Noise Hides Strong Offline-Online Surrogacy

- **Original heading:** The importance of handling measurement error correctly
- **URL:** https://software-engineering-brain.vercel.app/articles/spotify-ship-on-offline-evals#measurement-error-attenuation-and-deattenuation

> **Plain idea:** Because both offline eval scores and online A/B test results are noisy estimates, computing a naive R² between them systematically understates the true relationship—turning a strong 60% true R² into a discouraging 24% naive estimate unless you adjust for measurement error with meta-analytic methods.

### Full Theory & Reasoning

Under Spotify's simplified working model, once the joint relationship is estimated, the conditional distribution of the true online treatment effect given the observed offline eval effect is completely specified. The central summary parameter governing decision power is the squared correlation R² (ranging from 0% to 100%), which roughly quantifies how much of the variation in true online outcomes the offline eval explains. A high R² means observing the offline eval eliminates most uncertainty about real-user impact; a low R² means large online uncertainty persists no matter how precisely or cheaply you measure the offline eval.

Here lies a subtle statistical trap that trips up teams at the very earliest feasibility stage: attenuation bias from measurement error. Because both the observed offline eval delta (noisy due to prompt sampling and LLM-judge variability) and the observed online treatment effect (noisy due to user-level A/B variance) contain measurement error, taking a naive squared correlation across observed pairs dilutes the true relationship. Noise on both axes spreads the scatter cloud outward and systematically pulls observed R² toward zero.

Spotify's paper illustrates the magnitude of this distortion with a stark working example: a naive estimator reports an R² of only 24%, suggesting the offline eval is a weak, barely usable proxy—when the true underlying squared correlation is actually 60%. Teams relying on naive scatter plots or raw Pearson/R² calculations risk prematurely discarding genuinely predictive offline evals simply because their historical A/B tests and eval suites had realistic sampling noise.

Under the working model's zero-mean, known-variance error assumptions, Spotify resolves attenuation using classical meta-analytic methods. By explicitly modeling the known offline and online sampling error variances alongside the latent true-effect covariance matrix, meta-analytic estimators separate true signal variance from measurement noise variance and recover an error-adjusted estimate of the underlying offline-online relationship.

### Principle & Rule

- **Separate True-Effect Covariance from Measurement-Error Variance:** Never compute naive Pearson R² on raw observed offline/online deltas to evaluate an offline eval's predictive power; always apply a bivariate errors-in-variables / meta-analytic variance-component adjustment using per-experiment standard errors. *(Measurement noise on both axes strictly attenuates naive R² (e.g., 60% -> 24%), causing false rejections of viable surrogates and miscalibrated decision gates.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Short version: if we ignore noise, a strong offline-online relation can look weak.
- R² (squared correlation, 0% to 100%) determines how much uncertainty remains in the online effect after observing the eval; low R² leaves substantial uncertainty regardless of how precisely we measure the eval.
- Working example from the paper: naive estimator gives R² = 24%, whereas the true squared correlation is 60%.
- Naive squared correlation is attenuated by measurement errors because noise in both offline and online measurements dilutes the observed correlation.
- Matters even at the initial feasibility stage when assessing whether offline evals might be good enough proxies for A/B outcomes.
- Under the working model, classical meta-analytic methods model the error structure and adjust for measurement errors when estimating the underlying relationship.

**What we infer for engineering:**
- Even after correctly de-attenuating the true latent R² to 60%, a noisy future offline eval still delivers a wider conditional predictive interval than a low-noise eval—so reducing offline sampling/judge variance still tightens real-time gate decisions up to the ceiling imposed by true R².
- Teams with underpowered online A/B tests (large online SEs) will suffer the heaviest naive R² attenuation, often mistaking low A/B statistical power for a 'bad offline eval'.

*The bivariate meta-analytic de-attenuation snippet below is an original pedagogical implementation illustrating how subtracting known measurement variances recovers true R² from noisy paired estimates.*

### Worked Example (Original Created Example): Method-of-Moments De-Attenuation of Offline-Online Squared Correlation (R²)

- **Scenario:** An experimentation team plots 40 paired prompt-tuning experiments and sees a naive R² of 0.24, about to cancel investment in its offline eval suite.
- **Implementation:** Subtract the average known offline and online measurement error variances from the observed sample variances (the core idea behind bivariate random-effects meta-analysis / REML) before computing the latent correlation.

```text
import numpy as np

# Paired historical observations: x_hat (offline), y_hat (online), known SEs
def estimate_deattenuated_r2(x_hat, x_se, y_hat, y_se):
    cov_obs = np.cov(x_hat, y_hat, ddof=1)
    var_x_obs, var_y_obs, cov_xy = cov_obs[0, 0], cov_obs[1, 1], cov_obs[0, 1]
    naive_r2 = (cov_xy ** 2) / (var_x_obs * var_y_obs)

    # Subtract average measurement-error variance (independent zero-mean errors)
    var_x_true = max(var_x_obs - np.mean(np.square(x_se)), 1e-12)
    var_y_true = max(var_y_obs - np.mean(np.square(y_se)), 1e-12)
    true_r2 = min((cov_xy ** 2) / (var_x_true * var_y_true), 1.0)
    return naive_r2, true_r2
# In Spotify's paper example: naive_r2 ~= 0.24 while true_r2 ~= 0.60
# Production code should fit bivariate REML meta-analysis with confidence bounds.
```

- **Outcome:** The team discovers the eval actually explains ~60% of true online variance (masked by A/B and judge noise), justifying better eval variance reduction instead of abandoning a strong surrogate.

### How to Apply Step by Step

1. Compute both the offline standard error (incorporating prompt sampling and judge stochasticity) and online A/B standard error for every paired historical experiment.
2. Fit a bivariate random-effects meta-analysis (e.g., REML) rather than ordinary least squares or naive Pearson correlation.
3. Report both the naive R² and the de-attenuated latent R² with confidence intervals so stakeholders see how much apparent weakness came from noise vs. true misalignment.
4. If true R² is high but observed noise is large, invest in reducing offline eval variance (larger eval sets, variance reduction, multi-pass judge averaging) before re-checking gate efficiency.

- **Where to use:** Initial surrogate-metric validation studies, quarterly eval calibration reviews, and any meta-analysis correlating noisy offline benchmarks against noisy online A/B outcomes.
- **When NOT to use:** When measurement-error variances are systematically misestimated or correlated across offline and online arms (e.g., shared data leakage), which can cause naive variance subtraction to over-correct R² above truth.
- **Verification check:** Run a synthetic Monte Carlo check with known true R² = 0.60 and realistic offline/online SEs, confirming your meta-analytic estimator recovers ~0.60 while naive R² drops toward ~0.24.

### Trade-Offs

- **Naive R² vs. meta-analytic de-attenuated R²?** Naive R² is trivial to compute in one line but systematically biased downward under noise; meta-analytic estimation removes attenuation bias but requires trustworthy per-experiment SEs and larger paired sample sizes to avoid high-variance estimates.
- **Investing in larger offline eval sets vs. redesigning the eval rubric?** If de-attenuated R² is already high (e.g., 60%+) and only naive R² is low (24%), bigger eval sets and variance reduction pay off; if true R² itself is low, no amount of offline precision removes online uncertainty—you must redesign what the eval measures.

### Common Mistakes & Anti-Patterns

- Killing a promising offline eval suite after seeing a ~0.20–0.25 raw R² without checking whether noisy A/B tests attenuated a strong underlying relationship.
- Assuming that making an offline eval 10× more precise (zero offline variance) eliminates online risk when true R² is inherently low.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Adds errors-in-variables attenuation and meta-analytic R² correction to AIE Ch. 3's evaluation correlation workflows.
- **[extends] anthropic-infra-noise-coding-evals** (resource-config-variance): Complements ART-13's finding that infrastructure noise perturbs offline eval scores by showing how offline + online noise mathematically attenuates observed offline-to-online R².

---

## 3. Constructing a Three-Way Kill / A/B Test / Ship Decision Gate

- **Original heading:** Constructing a decision gate
- **URL:** https://software-engineering-brain.vercel.app/articles/spotify-ship-on-offline-evals#surrogacy-calibrated-decision-gate

> **Plain idea:** When offline-online correlation is imperfect (R² < 1), a single 'ship if positive' cutoff fails to bound risk; you must build a three-region gate (Kill, A/B Test, Ship) whose thresholds push further into the extreme tails the weaker the surrogacy relationship becomes.

### Full Theory & Reasoning

Assuming the working model's assumptions hold and the conditional distribution of true online effects given observed offline effects has been estimated, a team can translate that distribution into an operational decision gate. Rather than making a binary ship/no-ship call on every change, the gate is explicitly designed to bound two symmetric risks: (1) shipping a change that actually harms the online metric, and (2) killing (deciding not to ship) a change that would actually improve the online metric.

The crucial statistical consequence of imperfect surrogacy is that unless R² = 1 (perfect surrogacy), there will always be changes whose observed offline eval effect is positive while their true online effect is negative, and vice versa. Making launch or kill decisions on weakly positive or weakly negative offline eval deltas therefore violates the desired risk bounds—even if the offline delta itself is statistically significant relative to zero.

Consequently, the upper (Ship) and lower (Kill) thresholds must scale directly with the strength of the surrogate relationship. Under perfect surrogacy (R² = 1), a team could test directly on the offline eval using standard significance levels and inherit identical risk guarantees for the online metric. As surrogacy weakens, however, far stronger offline eval evidence is required before taking an eval-only decision.

Figures 3 and 4 make this operational geometry concrete. Figure 4 maps the three-way gate: sufficiently positive offline deltas route straight to Ship, sufficiently negative deltas route straight to Kill, and ambiguous cases in the middle route to an online A/B test. Figure 3 compares two observed-eval-delta distributions side by side: under a 'Strong relationship (more eval-only decisions)', the dashed Kill and Ship thresholds sit closer to the center, allowing a meaningful share of launches and kills to bypass A/B testing; under a 'Weak relationship (nearly everything routes to A/B testing)', those thresholds retreat to the extreme tails so almost every candidate still requires an online A/B test.

### Principle & Rule

- **Use a Three-Region Surrogacy Gate, Never a Zero-Centered Binary Cutoff:** Compute explicit Kill and Ship thresholds from the conditional tail risk P(online < 0 | offline = x) <= alpha_ship and P(online > 0 | offline = x) <= alpha_kill, routing every intermediate delta to an online A/B test. *(Statistical significance on an offline metric only bounds offline sampling noise—not the residual online uncertainty remaining whenever R² < 1.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Using the conditional distribution of true online effect given observed offline eval effect, we construct a decision gate bounding both shipping something harmful and killing something that would improve the online metric.
- Unless squared correlation R² = 1, positive offline eval effects can correspond to negative online effects and vice versa; acting on weakly positive/negative eval effects fails to achieve risk guarantees.
- Thresholds for shipping and killing must depend on the strength of the surrogate relationship: perfect surrogacy permits usual significance testing on the offline eval, whereas weaker relationships require stronger offline evidence.
- Figure 3 (inspected): compares 'Strong relationship (more eval-only decisions)' with wider red KILL and green SHIP tails against 'Weak relationship (nearly everything routes to A/B testing)' where thresholds sit far in the tails leaving almost all mass in gray A/B TEST.
- Figure 4: the 3-way offline-eval decision gate (sufficiently positive -> Ship, sufficiently negative -> Kill, middle region -> A/B test).

**What we infer for engineering:**
- Before deploying a gate in engineering operations, teams should simulate its 'bypass yield' (% of historical candidates landing in Ship or Kill): if weak surrogacy forces 92% of changes into the A/B region anyway, maintaining the statistical gate machinery costs more than simply running A/B tests.
- Risk budgets can be asymmetric in practice (e.g., stricter alpha_ship = 1% against harming users vs. looser alpha_kill = 10% against missing an upside), shifting the Ship threshold further out than the Kill threshold.

*The conditional tail-probability gate evaluator below is an original creation showing how bivariate-normal conditional parameters turn R² and risk tolerances into exact Kill/A/B/Ship routing.*

### Worked Example (Original Created Example): Risk-Bounded Kill / A/B Test / Ship Decision Gate Function

- **Scenario:** Given a calibrated bivariate-normal model for prompt refinements (true R² = 0.60), route a candidate change with observed offline delta x_hat and offline SE s_x.
- **Implementation:** Compute the conditional posterior mean and SD of the true online effect given x_hat (accounting for both residual surrogacy variance 1 - R² and candidate offline error s_x²), then check whether tail harm or tail upside risk stays below alpha_ship or alpha_kill.

```text
from math import erf, sqrt

def norm_cdf(z):
    return 0.5 * (1.0 + erf(z / sqrt(2.0)))

def route_decision(x_hat, s_x, mu_x, mu_y, var_x, var_y, cov_xy,
                   alpha_ship=0.05, alpha_kill=0.05):
    # Total variance of observed offline delta = true var_x + measurement var s_x^2
    var_x_obs = var_x + s_x ** 2
    slope = cov_xy / var_x_obs
    cond_mean_y = mu_y + slope * (x_hat - mu_x)
    cond_var_y = max(var_y - (cov_xy ** 2) / var_x_obs, 1e-12)
    cond_sd_y = sqrt(cond_var_y)

    p_harm = norm_cdf((0.0 - cond_mean_y) / cond_sd_y)       # P(true_online < 0 | x_hat)
    p_gain = 1.0 - p_harm                                    # P(true_online > 0 | x_hat)

    if p_harm <= alpha_ship:
        return "SHIP"        # Bounded risk of online harm
    if p_gain <= alpha_kill:
        return "KILL"        # Bounded risk of killing a winner
    return "AB_TEST"         # Middle uncertainty zone -> run online A/B test
```

- **Outcome:** Every weak or noisy offline delta automatically routes to A/B testing; only extreme, high-precision deltas under strong surrogacy qualify for fast-track Ship or Kill.

### How to Apply Step by Step

1. Agree upfront on explicit maximum risk tolerances for both harmful launches (alpha_ship) and wrongly killed wins (alpha_kill).
2. Derive the Kill and Ship offline thresholds from the de-attenuated conditional distribution—never from an arbitrary +1% or p < 0.05 offline significance rule.
3. Backtest the gate on historical paired experiments to measure bypass yield (% Ship, % Kill, % A/B Test) and verify whether speed savings justify operational complexity.
4. Wire the three-way routing into CI/experimentation tooling so middle-zone changes automatically queue an online A/B test instead of letting teams eyeball 'green enough' offline bars.

- **Where to use:** High-velocity AI iteration pipelines where surrogacy is verified strong and enough candidate changes land in the Ship/Kill tails to save meaningful A/B testing capacity.
- **When NOT to use:** Low-surrogacy regimes (like Figure 3 right panel) where thresholds sit so far out that nearly everything routes to A/B testing anyway, or high-stakes launches where zero assumption risk is acceptable.
- **Verification check:** Verify on held-out historical paired experiments that the empirical rate of harmful launches inside the SHIP region stays at or below alpha_ship, and check the fraction of experiments actually bypassing A/B testing.

### Trade-Offs

- **Tight harm bound (low alpha_ship) vs. high eval-only bypass rate?** Tighter harm guarantees push the Ship threshold further into the right tail, directly shrinking the fraction of changes that can skip A/B testing—especially under moderate R².
- **Using offline evals as a fast pre-filter ('funnel') vs. an A/B replacement ('fork')?** Using offline evals to kill clearly broken drafts before A/B testing (a funnel) captures huge speed gains with far lower risk of shipping harm than using offline evals to bypass A/B tests on launches.

### Common Mistakes & Anti-Patterns

- Shipping every change that achieves p < 0.05 on an offline eval as if offline statistical significance guaranteed online safety when R² < 1.
- Using fixed hard-coded offline delta cutoffs (e.g., '+2% = ship') without recalibrating them to the strength of the offline-online relationship and eval variance.

### Knowledge Connections

- **[updates] ai-engineering** (evaluate-ai-systems): Translates offline eval pipelines in AIE Ch. 4 into a formal three-region Kill/A/B/Ship gate calibrated by surrogacy strength.

---

## 4. Two Silent Killers of Eval Gates: Simpson's Paradox Pooling and Arm-Dependent Judge Bias

- **Original heading:** Questioning the assumptions: Homogeneous dataset & Bias from LLMs as judges
- **URL:** https://software-engineering-brain.vercel.app/articles/spotify-ship-on-offline-evals#corpus-homogeneity-and-arm-dependent-judge-bias

> **Plain idea:** Even a statistically sophisticated gate collapses if you pool different classes of experiments (creating illusory correlation via Simpson's paradox) or if your LLM judge has arm-dependent bias—such as favoring its own model family during LLM swaps—which can literally flip a worse model into looking better.

### Full Theory & Reasoning

The first major assumption breakdown hits the historical corpus itself: homogeneity. Suppose an organization combines paired experiments from two distinct experimentation programs or classes of changes whose offline-online relationships differ. Pooling them triggers a classic Simpson's-paradox-type effect. As shown directly in Figure 5, Class A (green dots, lower-left) and Class B (blue dots, upper-right) each sit along completely flat horizontal lines—meaning the offline eval has zero predictive slope for online impact inside either class. Yet when pooled together, the dotted 'Pooled trend' slopes steeply upward across both clusters, fooling naive estimators into reporting strong surrogacy where none exists within any actual decision class.

Inspecting the relationship separately within each change class is the natural safeguard, but Spotify highlights two tough obstacles: measurement error makes within-class estimation noisy and harder to verify on smaller per-class subsets, and maintaining a clean, homogeneous historical corpus mirrors the exact difficulty of maintaining a historical Bayes prior (as discussed in Spotify's post 'Why Spotify Is Not Using Bayesian A/B Testing'). In both domains, decision validity rests entirely on the hygiene and stability of a historical archive that is hard to curate and audit.

The second major assumption breakdown comes from LLM-as-a-judge bias, widely used to grade free-text LLM outputs. Referencing Ye et al. (2025) on systematic forms of judge bias, Spotify sharpens the exact distinction that governs decision validity: the critical question is NOT whether an LLM judge is biased in general, but whether its bias depends on the treatment arm. If judge bias is arm-independent (constant across control and treatment), it is not a problem for estimating treatment effects because the shared offset cancels out when subtracting control from treatment. If bias is arm-dependent, however, it drastically distorts both the observed treatment effect and the estimated offline-online surrogacy—and can even flip the sign, making an objectively worse variant look better.

Arm-dependent judge bias is far more common in agentic engineering than teams expect. Growing evidence shows that LLM judges can exhibit self-preference, favoring generations produced by their own model family—though Spotify notes Chen et al. (2025) show apparent self-preference can partly reflect genuine differences in output quality rather than pure bias alone. Because comparing and switching underlying LLMs powering an agent is a routine, recurring step in developing agentic products, arm-dependent judge bias is likely widespread in practice and directly invalidates offline-eval decision gates across model-swap comparisons.

### Principle & Rule

- **Stratify by Change Class and Isolate Arm-Dependent Judge Bias:** Never pool heterogeneous experiment types into one surrogacy estimate, and audit every LLM judge specifically for treatment-arm-dependent bias (such as self-preference or length/style asymmetry across model swaps) against human-labeled anchors. *(Pooling across classes fabricates strong R² from zero-correlation groups (Simpson's paradox), while arm-dependent judge bias does not cancel in treatment-minus-control differences and can invert shipping decisions.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Pooling experiments from different classes of changes with different offline-online relationships causes Simpson's-paradox-type effects: a strong trend appears in pooled data even with zero relationship inside any individual class.
- Figure 5 (inspected): Class A (green, lower-left, flat zero slope) and Class B (blue, upper-right, flat zero slope) produce a steeply rising dotted Pooled trend when combined.
- Inspecting within individual classes is made harder by measurement error; parallels the difficulty of maintaining a historical Bayes prior (referencing Spotify's blog post on Bayesian A/B testing).
- Cites Ye et al. (2025) on systematically investigating forms of LLM judge bias.
- Two judge-bias cases: (1) arm-independent bias cancels out when taking the treatment-minus-control difference (not a problem for estimating treatment effect); (2) arm-dependent bias drastically affects both observed treatment effect and estimated offline-online surrogacy, and can flip the sign (making a worse version look better).
- Key rule: the important distinction is not whether the judge is biased, but whether the bias depends on the treatment arm.
- LLM judges can favor their own generations (self-preference); cites Chen et al. (2025) showing apparent self-preference can partly reflect genuine output quality differences rather than bias alone.
- Because switching/comparing underlying LLMs is routine in agentic system development, arm-dependent bias is likely widespread and undermines offline-eval decision gates.

**What we infer for engineering:**
- Whenever an experiment swaps the underlying model (e.g., Model Family A -> Model Family B), using a single judge from either family without a human-calibrated differential bias check is an automatic disqualifier for eval-only shipping.
- A practical diagnostic for arm-dependent bias is measuring the residual difference (judge_score - human_score) separately on treatment outputs vs. control outputs: a nonzero gap between those two residuals proves arm-dependent bias directly, separating genuine quality gains (Chen et al. 2025) from judge favoritism.

*The two-check pre-gate audit script below is an original creation operationalizing Spotify's homogeneity stratification check and differential arm-bias test against human labels.*

### Worked Example (Original Created Example): Simpson's Paradox & Arm-Dependent Judge-Bias Diagnostic

- **Scenario:** Before trusting an offline eval gate to approve a swap from Model A to Model B, an AI team checks (1) whether historical surrogacy holds inside the 'model_swap' class alone, and (2) whether its Model-B-family judge exhibits arm-dependent bias relative to blinded human ratings.
- **Implementation:** Compare pooled vs. within-class slopes to catch Simpson's paradox, and compute the difference-in-residuals between judge and blinded human scores across treatment vs. control arms to isolate arm-dependent bias from genuine quality differences.

```text
import numpy as np

# 1) Arm-dependent bias check: separate true quality delta from judge favoritism
def arm_dependent_bias(judge_ctrl, human_ctrl, judge_trt, human_trt):
    # Residual = judge error on each arm
    err_ctrl = np.mean(judge_ctrl - human_ctrl)   # arm-independent part if equal
    err_trt  = np.mean(judge_trt  - human_trt)
    differential_bias = err_trt - err_ctrl        # MUST be ~0 for valid delta
    true_human_delta  = np.mean(human_trt - human_ctrl)
    judge_delta       = np.mean(judge_trt - judge_ctrl)
    sign_flipped = (judge_delta * true_human_delta) < 0
    return {
        "err_ctrl": round(err_ctrl, 4),
        "err_trt": round(err_trt, 4),
        "arm_dependent_bias": round(differential_bias, 4),
        "sign_flipped": sign_flipped,
    }
# 2) Homogeneity guard: require de-attenuated R^2 inside each change_class >= target
#    NEVER approve a gate solely from a pooled cross-class regression line!
```

- **Outcome:** Catches both illusory cross-class surrogacy and sign-flipping self-preference bias before a model swap ships unvetted to production users.

### How to Apply Step by Step

1. Partition your historical paired experiment archive by change class (e.g., prompt edits, retrieval tuning, tool-use changes, base-model swaps) and compute surrogacy separately per class.
2. Compare within-class slopes against the pooled slope; if pooled R² far exceeds within-class R², halt and split the gate—you have a Simpson's-paradox artifact.
3. On a blinded human-labeled sample spanning both control and treatment arms, compute residual judge error per arm (`judge - human`) and verify the difference across arms is statistically near zero.
4. For base-LLM swaps in agentic systems, default to cross-family judge panels or mandatory online A/B tests rather than trusting a same-family LLM judge to clear a Ship threshold.

- **Where to use:** Any eval-calibration review spanning multiple teams/product programs, and every LLM-as-a-judge comparison involving different model families, verbosity profiles, or agent scaffolds.
- **When NOT to use:** Do not mistake a constant offset between judge and human scores (arm-independent bias) for a fatal blocker on relative A-vs-B treatment deltas if residual errors are confirmed identical across both arms.
- **Verification check:** Confirm that within-class R² matches the target surrogacy bar for the exact change class being gated, and verify `|mean(judge - human)_trt - mean(judge - human)_ctrl|` is within tolerance on a blinded human audit slice.

### Trade-Offs

- **Single cheap LLM judge vs. cross-family judge panel + human bias checks?** A single judge is fast and cheap for same-model prompt iterations where bias is plausibly arm-independent, but becomes dangerous during model swaps; cross-family judges and periodic blinded human checks add latency/cost while preventing sign-flipping self-preference.
- **Strict per-class stratification vs. larger pooled calibration set?** Strict stratification guards against Simpson's paradox but lowers per-class sample size (magnifying measurement-error uncertainty); pooling buys narrower variance only if domain evidence proves classes share the same offline-online mechanism.

### Common Mistakes & Anti-Patterns

- Computing one company-wide offline-to-online R² across completely different AI programs (search, recommendations, chat) and deploying a unified shipping threshold.
- Using Model X as the LLM judge to prove Model X outperforms Model Y without checking arm-dependent differential bias against blinded human labels.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Sharpens AIE Ch. 3's discussion of LLM-as-a-judge biases (citing Ye et al. 2025 and Chen et al. 2025) by isolating arm-dependent bias—not generic bias—as the exact failure mode that breaks A-vs-B treatment decisions.
- **[extends] shopify-sidekick-llm-judge-curation** (judge-curation-and-alignment): Extends ART-12's judge-curation workflow by adding an explicit arm-independence requirement whenever judges drive treatment-vs-control shipping gates.

---

## 5. Post-Deployment Censoring, Random Audit Pools, and Spotify's Production Verdict

- **Original heading:** What happens once we deploy the gate? & So, when can we ship based on offline evals alone?
- **URL:** https://software-engineering-brain.vercel.app/articles/spotify-ship-on-offline-evals#post-deployment-drift-audits-and-production-verdict

> **Plain idea:** The moment you turn on an offline decision gate, you stop A/B-testing Ship and Kill decisions—blinding yourself to drift in the exact regions where the gate acts. Adding a random A/B audit pool restores visibility at the cost of efficiency, which is why Spotify still pairs offline evals with online experiments in production.

### Full Theory & Reasoning

Even if a team validates homogeneity, de-attenuates measurement error, and verifies arm-independent judging on historical data, exchangeability is only a snapshot in time. As products mature, users adapt, and models evolve, surrogacy can strengthen, weaken, or vanish altogether (drift). Yet deploying the gate creates a perverse post-deployment censoring paradox: once changes in the Ship and Kill regions bypass A/B testing, the team continues seeing their offline eval deltas but loses all online ground truth in the exact regions where the gate makes autonomous decisions. Although experiments in the middle uncertainty band still go to A/B testing, observing the middle band cannot tell you whether the offline-online relationship has drifted in the Ship and Kill tails.

Figure 6 illustrates Spotify's operational remedy: introducing a Random Audit Pool. The system randomly selects a small proportion of candidate changes that the gate would otherwise ship or kill directly and still runs full online A/B tests on them. This random audit restores paired offline-online observations across every decision region, enabling continuous validation, drift detection, and threshold recalibration. The unavoidable trade-off is lower efficiency: every audited launch or kill re-consumes A/B test time and traffic, shrinking the fraction of decisions actually made without an A/B test.

Bringing all threads together, Schultzberg delivers a candid verdict on when teams can ship on offline evals alone: in principle, yes—if you are willing to adopt strong assumptions and believe they hold—but in practice, the bar is very high and demands continuous reevaluation. Three practical barriers compound against eval-only shipping: (1) constructing and maintaining a clean, homogeneous corpus is hard initially and gets harder over time as standard product development hits diminishing returns and distributional shifts; (2) relaxing strong distributional assumptions (like bivariate normality) for more robust rules comes at the cost of efficiency—with weak surrogacy and conservative thresholds, so few changes qualify that the efficiency gain may not justify the approach; and (3) reliably characterizing LLM-judge errors and arm-dependent bias while continuously monitoring drift remains difficult.

Consequently, Spotify's production practice uses offline evals extensively to iterate rapidly on LLM-based and generative AI offerings, but continues to pair them with online experiments. Pairing both lets Spotify not only bound launch risks directly, but also evaluate and optimize for longer-term user outcomes that offline evals may fail to capture. The article closes on its enduring distinction: A/B tests let teams bound risks by design, whereas offline evals can only deliver comparable guarantees through additional assumptions about the offline-online relationship—assumptions that are hard to validate and maintain over time.

### Principle & Rule

- **Pair Fast Offline Evals with Online Experiments; Audit Any Deployed Gate Continuously:** Treat offline evals as a rapid iteration and pre-filtering layer paired with online A/B tests by default; if you do deploy an eval-only Ship/Kill gate, mandate a permanent random A/B audit pool on Ship and Kill tails plus scheduled drift checks. *(Without random tail audits, an autonomous gate destroys the exact ground-truth feedback needed to detect surrogacy drift, and offline evals alone remain blind to longer-term user outcomes.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Exchangeability between historical and future experiments is only a snapshot in time; surrogacy can grow stronger, weaker, or disappear (drift).
- Post-deployment censoring: once the gate deploys, we stop running A/B tests in Ship and Kill regions, losing online ground truth in the exact regions where the gate makes decisions; middle-region A/B tests cannot detect drift in Ship/Kill regions.
- Figure 6: decision gate with a random audit pool—randomly A/B testing a small proportion of changes that would otherwise be shipped or killed directly to validate the gate, detect drift, and update thresholds, at the cost of fewer eval-only decisions.
- Three practical barriers: (1) constructing and maintaining a clean corpus is hard and worsens under diminishing returns and product shifts; (2) relaxing strong distributional assumptions increases robustness at the cost of efficiency until too few changes qualify; (3) characterizing LLM-judge measurement errors and bias while monitoring drift remains hard.
- Spotify's actual practice: uses offline evals extensively to iterate on LLM/genAI offerings, but continues pairing them with online experiments to manage risk and optimize longer-term outcomes offline evals may not capture.
- Final distinction: A/B tests bound risks by design, whereas offline evals only provide comparable guarantees through additional assumptions that are difficult to validate and maintain in practice.

**What we infer for engineering:**
- Goodhart's Law accelerates surrogacy drift once teams optimize directly against a Ship-gated offline eval: as teams Hill-climb the offline rubric, offline deltas keep rising while true online impact flattens (diminishing returns), making random tail audits indispensable precisely when the gate looks 'most successful'.
- Even a 10%–20% random audit rate on Ship decisions only yields useful drift-detection power if the team ships dozens of changes per quarter within the same class; low-frequency teams will never accumulate enough audit pairs to detect drift before harm compounds.

*The gate-plus-audit lifecycle policy below is an original blueprint operationalizing Figure 6's random audit pool with explicit drift triggers and fallback to paired A/B testing.*

### Worked Example (Original Created Example): Production Offline-Gate Policy with Random Tail Audit & Drift Circuit-Breaker

- **Scenario:** A high-volume AI assistant team deploys a surrogacy-calibrated gate for prompt refinements and needs automated protection against silent surrogacy drift.
- **Implementation:** Intercept a fixed random audit fraction (e.g., 15%) of both SHIP and KILL candidates into full online A/B tests, refit de-attenuated R² on a rolling window, and trip a circuit-breaker back to mandatory A/B testing whenever audited tail harm exceeds alpha_ship or rolling R² drops below the efficiency floor.

```text
GATE_POLICY (change_class = 'prompt_refinement_v2'):
  1. Pre-check : same base LLM + arm-independent judge audit passed
  2. Route     : compute conditional tail risks (p_harm, p_gain)
     - if p_harm <= 0.05  -> candidate = SHIP
     - if p_gain <= 0.05  -> candidate = KILL
     - else               -> route = AB_TEST
  3. Audit Hook (Figure 6):
     - if candidate in {SHIP, KILL} and rand() < AUDIT_RATE (e.g. 0.15):
         override route = AB_TEST (tag: 'tail_audit_pool')
  4. Rolling Drift Circuit-Breaker (every 20 audited + middle pairs):
     - Refit meta-analytic R^2 on recent window
     - If audited SHIP harm rate > alpha_ship OR bypass_yield < 20%:
         DISABLE eval-only gate -> revert to Offline-Funnel + Online A/B
```

- **Outcome:** Prevents silent calibration decay from shipping regressions over months and automatically retires the gate if diminishing returns reduce its net speed benefit.

### How to Apply Step by Step

1. Default to pairing offline evals (for rapid hourly iteration and killing poor drafts) with online A/B tests (for risk-bounded launch verification and long-term metric tracking).
2. Only activate an eval-only Ship/Kill gate when historical within-class R², bypass yield, and experiment velocity justify maintaining continuous drift monitoring.
3. Attach an immutable random audit pool (e.g., 10%–20% of Ship and Kill decisions routed to online A/B tests) from Day 1—never deploy an unaudited gate.
4. Track rolling de-attenuated R², audited tail harm rate, and long-term guardrail metrics; trip back to full paired A/B testing automatically on drift or diminishing returns.

- **Where to use:** Production experimentation governance for LLM/agentic features deciding how to combine offline eval suites with online A/B testing capacity.
- **When NOT to use:** Do not deploy a random-audited eval-only gate on low-volume features (too few experiments per quarter to power drift audits) or whenever long-term user behavior (retention, trust, churn) cannot be proxied by single-turn offline evals.
- **Verification check:** Audit the last quarter's shipped changes to verify that random audit pairs exist inside both the SHIP and KILL tails (not only the middle A/B zone) and that long-term online guardrails are tracked post-launch.

### Trade-Offs

- **Higher random audit rate vs. faster eval-only throughput?** A higher audit fraction detects surrogacy drift faster across Ship and Kill regions, but directly reduces the number of decisions made without an A/B test—eventually eroding the original speed advantage.
- **Conservative distribution-free thresholds vs. parametric bivariate-normal thresholds?** Relaxing distributional assumptions protects against model misspecification, but pushes thresholds so far into the tails that too few changes qualify for eval-only shipping to justify the engineering overhead.

### Common Mistakes & Anti-Patterns

- Monitoring drift solely from middle-region A/B tests while assuming the unmonitored Ship and Kill tails remain well-calibrated.
- Eliminating online A/B tests entirely and optimizing exclusively for short-horizon offline eval metrics while long-term user satisfaction silently degrades.

### Knowledge Connections

- **[confirms] ai-engineering** (ai-architecture-user-feedback): Confirms AIE Ch. 10: real user feedback loops and online experiments remain essential because offline evals miss longer-term outcomes and drift once deployed.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Applies continuous fitness-function governance from FSA2 Ch. 6 to AI experimentation: a static calibration snapshot decays unless governed by ongoing random audits.

---

## Diagrams & Visual Models

### Figure 3 (Inspected) + Figures 4 & 6 (Gate & Audit Flow) — Surrogacy-Scaled Decision Thresholds and Random Audit Loop

- **What it shows:** Top: side-by-side distributions of Observed Eval Delta showing how a Strong Relationship yields sizable KILL (left) and SHIP (right) tails, whereas a Weak Relationship pushes thresholds to the extreme ends so nearly everything routes to A/B TEST. Bottom: the operational 3-way gate augmented with a Random Audit Pool redirecting a fraction of Ship/Kill decisions to A/B tests to detect drift.
- **How to read:** Compare the width of the central A/B TEST band between Strong and Weak relationships first; then follow an incoming candidate delta down through the gate and note the random audit branch feeding paired online ground truth back into drift monitoring.
- **Key insight:** Weaker surrogacy automatically collapses eval-only efficiency back into A/B testing, and even strong surrogacy requires a random tail audit loop to avoid flying blind to post-deployment drift.

```text
STRONG RELATIONSHIP (more eval-only)     WEAK RELATIONSHIP (mostly A/B test)
           |      ###      |                  |          ###          |
           |    #######    |                  |        #######        |
         **|  ###########  |**                |      ###########      |
       ****| ############# |****              |    ###############    |
     ******|###############|******          **|  ###################  |**
    -------+---------------+-------        ---+-----------------------+---
      KILL |   A/B TEST    | SHIP         KILL|       A/B TEST        |SHIP
           Observed eval delta                      Observed eval delta

                    +-----------------------------------------+
   Observed Eval -> |   SURROGACY-CALIBRATED DECISION GATE    |
                    +------+--------------------+------+------+
                           |                    |      |
           <= Kill thresh  |     middle band    |      | >= Ship thresh
                           v                    v      v
                   +--------------+       +--------+  +--------------+
                   |     KILL     |       |  A/B   |  |     SHIP     |
                   +------+-------+       |  TEST  |  +------+-------+
                          | (audit %)     +---+----+         | (audit %)
                          +--------->---------+<-------------+
                                              |
                         Paired online ground truth -> Drift Detection & Refit
```

### Figure 5 (Inspected) — Simpson's Paradox in Pooled Experimentation Programs

- **What it shows:** Online Effect (y-axis) plotted against Eval Effect (x-axis) for two separate classes of changes: Class A (lower-left cluster) and Class B (upper-right cluster). Within each class, the trend line is completely horizontal (zero correlation), yet the dotted Pooled Trend line cuts steeply upward across both clusters.
- **How to read:** Inspect the horizontal solid lines inside Class A (`a`) and Class B (`b`) first: higher eval scores do NOT predict higher online effects inside either group. Then trace the dotted diagonal (`...`) connecting the two clusters to see how a naive pooled estimator hallucinates strong surrogacy.
- **Key insight:** Pooling heterogeneous change classes can produce high apparent R² even when the offline eval has zero predictive power for every actual decision you make inside each class.

```text
Online
effect ^
       |                                                      . '
       |                                   b   b   b     . ' b
       |                             --b---b---b---b---b---b---  Class B (slope = 0)
       |                                      . '    b     b
       |                                 . '
       |                            . '
       |                       . '
       |                  . '
       |       a     . ' a     a
       |     --a---a---a---a---a---a---  Class A (slope = 0)
       |         a   . '   a     a
       |        . '
       +---------------------------------------------------------> Eval effect

  Legend:  a = Class A (flat)   b = Class B (flat)   . ' = Pooled trend (illusory!)
```

## Comparison of Shipping Strategies for LLM & Agentic Features

| Dimension | Naive Offline-Eval-Only Shipping | Surrogacy-Calibrated Gate + Random Audit | Paired Offline Funnel + Online A/B Test |
| --- | --- | --- | --- |
| Risk-bounding mechanism | None (uncalibrated point delta) | By assumption (conditional distribution + meta-analytic R² + tail audit) | By design (randomization directly on real users) |
| Decision turnaround time | Hours | Hours for extreme Ship/Kill tails; days/weeks for middle band + audit fraction | Hours to prune drafts offline; days/weeks for final A/B launch decision |
| Handling of measurement noise | Naive R² severely attenuated (e.g., 24% vs. 60% true) | Classical meta-analytic error adjustment using offline & online SEs | Directly captured in online A/B confidence intervals |
| Exposure to Simpson's paradox & arm-dependent judge bias | Severe (illusory correlation or sign-flipped model swaps) | Requires strict per-class stratification + arm-independence judge audits | Online readout immune to offline LLM-judge self-preference |
| Drift & long-term outcome visibility | Blind to both drift and long-term user effects | Detects drift via random tail audits; still limited on long-term metrics | Full visibility into real user behavior and longer-term outcomes (Spotify default) |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#evaluation-methodology** (2026-11-19): Updates AIE Ch. 3 with Spotify's 2026 statistical formalization of offline-to-online surrogacy: proves naive R² severely underestimates strong evals under measurement noise (24% naive vs. 60% true) requiring classical meta-analytic adjustment, and sharpens LLM-as-a-judge bias analysis to focus specifically on arm-dependent bias (citing Ye et al. 2025 and Chen et al. 2025).
- **[UPDATES] ai-engineering#evaluate-ai-systems** (2026-11-19): Updates AIE Ch. 4 by deriving a three-way Kill/A/B/Ship decision gate whose thresholds widen as surrogacy weakens, exposing how deploying an offline gate censors ground truth in the Ship/Kill regions, and introducing random audit pools to monitor drift.
- **[CONFIRMS] ai-engineering#ai-architecture-user-feedback** (2026-11-19): Confirms AIE Ch. 10's emphasis on production user-feedback loops: Spotify uses offline evals heavily for fast iteration but continues pairing them with online A/B tests because A/B tests bound risk by design and capture longer-term outcomes offline evals miss.
- **[CONFIRMS] arch-hard-parts#build-your-own-trade-off-analysis** (2026-11-19): Confirms SAHP Ch. 15's trade-off discipline in AI experimentation: relaxing fragile distributional assumptions or funding random audit pools steadily trades away eval-only speed until paired A/B testing becomes the cleaner engineering choice.
