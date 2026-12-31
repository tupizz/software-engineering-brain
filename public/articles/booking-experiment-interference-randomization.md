# ART-18 · Measuring the Difference in Interference Level between Two Online Experiment Randomization Strategies

> How Booking.com used a cost-neutral simultaneous 2×2 pricing design and Theorem 1 to prove that cookies-mobile devices randomization suffers ~2pp more upward interference bias than search-query randomization—without sacrificing power to clustering.

- **Author / Organization:** Aurelius Zilko, Edoardo Guarnerio · Booking.com
- **Published:** 2026-12-17
- **Track:** Applied AI & Experimentation
- **Original Source:** https://booking.ai/measuring-the-difference-in-interference-level-between-two-online-experiment-randomization-5edfbc355e3f
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/booking-experiment-interference-randomization
- **Verification Proof:** 10/10 independent Q&A · Ledger 10/13 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Online marketplaces conducting pricing or ranking experiments face persistent SUTVA violations when the same user is exposed to both control and treatment—either by clearing cookies, switching between desktop web and smartphone apps, or using multiple accounts under user-level units, or by issuing multiple searches under search-query units. Standard cluster randomization mitigates interference only by severely reducing effective sample size, inflating variance, and adding costly cluster-modeling maintenance, while measuring true absolute interference bias is impossible without universal user identity and zero network spillover.
- **Target audience:** Experimentation platform engineers, applied data scientists, pricing/ranking ML leads, and product engineers designing trustworthy online A/B evaluation pipelines in multi-device digital marketplaces.
- **Central argument:** Instead of trying to estimate absolute interference bias (impossible in digital marketplaces) or paying the statistical power penalty of cluster randomization, teams can run two equal-power randomization strategies head-to-head on identical, cost-neutral markup/markdown pricing treatments and apply Theorem 1 (`sign(OU_k - OU_l) = sign(I_k - I_l)`): the strategy showing a larger observed relative uplift is actually suffering greater cross-arm interference bias.
- **Progression:** The article frames cross-device and multi-query SUTVA violations alongside legal pricing constraints and clustering trade-offs; introduces Booking.com's simultaneous 2×2 factorial markup/markdown design (Table 1); proves Theorem 1 linking observed uplift differences directly to interference differences; presents an adapted switchback alternative relaxing simultaneousness and additivity; reports two replicated production measurements showing a consistent, statistically significant ~2pp uplift gap (Figure 2); and concludes with the fundamental limits of absolute interference measurement and why search-query randomization wins for both bias and user experience.

### How to Explain to Humans

Suppose you want to know which of two A/B test buckets leaks less when shoppers hunt for cheaper prices. You cannot count every leaky shopper directly because people switch phones, laptops, and incognito windows—and talk to travel companions. So Booking.com ran both buckets at the exact same time on identical +2% markup vs. -2% markdown price tests. Whenever a shopper leaks across arms, they ignore the marked-up price and book the discounted price, which artificially inflates the apparent lift. Therefore, counterintuitively, the randomization unit with the *higher* observed uplift (~2pp higher for cookies/devices than search queries, confirmed twice) is actually the *leakiest* one.

### How LLMs Should Operationalize This

When evaluating or selecting randomization units for online A/B experiments subject to cross-arm leakage (pricing, ranking, promotions, marketplace search), never treat higher observed uplift as proof of superior randomization quality. Apply Booking.com's relative interference protocol: pit two candidate units of similar statistical power against each other using identical symmetric cost-neutral markup/markdown pricing treatments (calibrating each arm to half a typical discount so double-discount cells remain realistic) either simultaneously (assuming independence and additivity) or via an adapted switchback (if seasonality is well corrected). Use Theorem 1 (`OU_k - OU_l > 0 <=> I_k > I_l`) to diagnose which unit leaks more, replicate the run at least once to control false discovery, and recognize that true absolute interference `I_k` remains unidentifiable due to identity fragmentation and user-to-user network spillovers.

## Core Principles

- **Measure Relative Interference When Absolute Bias Is Unidentifiable:** In digital marketplaces where true cross-device user identity and zero network spillover are unattainable, benchmark two equal-power randomization units head-to-head rather than attempting to estimate absolute interference bias.
- **Higher Observed Uplift Signals Greater Cannibalization Bias:** Under identical markup/markdown treatments, cross-arm exposure shifts conversions out of Control and into Treatment (`OU_k = (TU + 2I_k) / (C - I_k)`), so a larger observed uplift indicates more interference, not a stronger true effect.
- **Choose a Lower-Leakage Unit Before Paying the Clustering Tax:** Cluster randomization shrinks effective sample size, inflates variance, and adds cluster-modeling maintenance; empirically selecting a cleaner equal-power randomization unit preserves statistical power while improving product consistency.
- **Calibrate Treatment Dose, Relax Assumptions Explicitly, and Retest:** Keep dual-experiment probes cost-neutral and realistic (e.g., half-typical discounts so double-discounts match normal offers), fall back to seasonality-corrected switchbacks if simultaneous independence fails, and replicate the measurement to guard against false discovery.

---

## 1. SUTVA Violations, Randomization Unit Trade-offs, and Booking.com's Relative Interference Reframing

- **Original heading:** Introduction (SUTVA Violations, Randomization Units & Clustering Trade-offs)
- **URL:** https://software-engineering-brain.vercel.app/articles/booking-experiment-interference-randomization#sutva-interference-reframing

> **Plain idea:** Every practical online randomization unit leaks: cookies and mobile devices split the same person across browsers, phones, and accounts, while search-query splits expose repeat searchers to both arms. Instead of paying the heavy power and maintenance cost of cluster randomization, Booking.com reframed the problem into comparing two equal-power units head-to-head on relative interference bias.

### Full Theory & Reasoning

Maintaining a consistent user experience across online experiments is both a product requirement and a statistical foundation. Traditional simple randomization units—web cookies (for desktop activities), mobile device identifiers (for smartphone apps), or user accounts—break consistency whenever users clear cookies, switch between desktop web and mobile apps, or operate multiple accounts. Beyond jarring UX (such as seeing different prices for the exact same hotel on laptop vs. phone), cross-exposure lets a single user experience both Control and Treatment simultaneously. That directly violates the Stable Unit Treatment Value Assumption (SUTVA), introducing interference between experimental arms and biasing estimated treatment effects.

To work around user-level fragmentation and regulatory risk, industry experimentation teams have increasingly adopted more complex randomization units such as splitting by search query—especially in ranking and pricing problems where legal concerns arise around showing different prices for the same product to different users. Yet search-query randomization does not eliminate SUTVA violations; it merely opens a different leakage pathway because a single user issuing multiple search queries can still land in both Control and Treatment.

The textbook, intuitive remedy for interference is cluster randomization—grouping correlated units into coarse clusters (such as geographies, hotels, or user-graph components) before assigning treatment. Booking.com highlights two steep engineering and statistical penalties of clustering: (1) loss of statistical power driven by effective sample size reduction and variance inflation, and (2) ongoing development and maintenance complexity of the cluster modeling pipeline itself.

Rather than trying to estimate and debias the absolute interference of a single unit or defaulting to low-power clusters, Booking.com shifts perspective: start from two candidate randomization strategies that already have similar statistical power, and directly measure the *difference* in interference bias between them. Quantifying which equal-power unit leaks less turns an abstract statistical debate into an empirical product and platform decision.

### Principle & Rule

- **Benchmark Equal-Power Units Before Accepting Clustering Loss:** When two candidate randomization units share comparable statistical power, empirically measure their relative interference difference before investing in power-degrading cluster randomization. *(Relative head-to-head measurement preserves full experimental power and avoids cluster-modeling maintenance while still identifying the lower-bias, better-UX unit.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Simple units (cookies, mobile devices, accounts) suffer inconsistency when users clear cookies, switch devices, or use multiple accounts, exposing the same user to both control and test, violating SUTVA and biasing treatment effects.
- Footnote 1 clarifies: cookies are for web (desktop) activities, and mobile devices are for apps (smartphones).
- Search-query randomization has gained popularity for ranking and pricing, including where legal concerns arise around showing different prices for the same product to different users—but introduces a different interference path when users make multiple search queries.
- Clustering randomization units causes loss of statistical power (effective sample size reduction and increased variance) plus development and maintenance cost of cluster modeling.
- Booking.com's approach: rather than estimating and correcting absolute interference bias of a single unit type, compare and measure two randomization strategies with similar statistical power in terms of the interference bias each has.

**What we infer for engineering:**
- Which unit leaks less is highly domain- and behavior-dependent: in travel/accommodation marketplaces (high consideration, multi-device comparison across desktop and mobile app for the same trip dates/destination), cross-device switching can outweigh cross-query switching—whereas in impulse single-device apps with broad browsing, the ranking could invert. That makes empirical measurement mandatory rather than assuming one universal winner.
- Search-query randomization's legal advantage in pricing stems from pegging price offers to query attributes (e.g., destination/dates/property query context) rather than discriminating across individual consumer identities for the exact same query.

*The unit-selection decision rubric below is an original synthesis operationalizing Booking.com's SUTVA, legal, UX, and statistical-power criteria before running a relative interference test.*

### Worked Example (Original Created Example): Pre-Experiment Randomization Unit Audit for a Multi-Device Marketplace

- **Scenario:** A travel or e-commerce experimentation platform team wants to run pricing A/B tests across web desktop and iOS/Android apps. Product wants user-cookie/device splits; Legal flags price-consistency concerns; Data Science proposes geo-clustering.
- **Implementation:** Before committing to geo-clustering, audit candidate units on four dimensions: leakage pathways, legal/UX price consistency, effective statistical power (MDE), and engineering maintenance cost. Shortlist two equal-power units (cookies/devices vs. search-query key) for a head-to-head relative interference probe.

```text
RANDOMIZATION UNIT CANDIDATE AUDIT:
1. Cookies (web) + Mobile Device IDs (app)
   - Leakage path : cookie clears, desktop<->app switching, multi-account
   - Power / Cost : High power, low maintenance
   - Legal / UX   : Different users see different prices for same query
2. Search Query Key (e.g., hash(query_params + salt))
   - Leakage path : user submits multiple distinct queries
   - Power / Cost : Similar high power, moderate key-normalization cost
   - Legal / UX   : Consistent price per identical search query
3. Geo / Inventory Clusters
   - Leakage path : Minimal cross-cluster leakage
   - Power / Cost : LOW power (high variance, small effective N) + high modeling cost
DECISION -> Hold off on (3); run head-to-head relative interference test: (1) vs (2).
```

- **Outcome:** Avoids premature loss of experimental velocity from clustering and sets up an objective, high-power test to select between the two viable randomization units.

### How to Apply Step by Step

1. Catalog all concrete SUTVA leakage pathways for each candidate randomization unit (cookie deletion, web-to-app switches, multi-account usage, repeat search queries).
2. Check legal and UX invariants (e.g., whether showing two users different prices for the exact same product/search creates regulatory or trust risk).
3. Verify that your two shortlisted randomization units offer comparable statistical power before comparing their interference levels.
4. Defer cluster randomization unless neither equal-power unit achieves acceptable leakage or cross-user marketplace network effects dominate.

- **Where to use:** Two-sided marketplaces, travel/booking platforms, e-commerce pricing, search ranking, and cross-device consumer products running continuous online A/B tests.
- **When NOT to use:** Logged-in-only B2B SaaS workflows where a single authenticated tenant/account ID is strictly enforced across all devices and no cross-account price comparison occurs.
- **Verification check:** Confirm both shortlisted randomization strategies are instrumented cleanly across web (cookies) and app (mobile devices) vs. query keys with comparable daily sample sizes and minimum detectable effect (MDE).

### Trade-Offs

- **Relative unit comparison vs. cluster randomization?** Relative comparison keeps high statistical power and avoids building/maintaining cluster models, at the cost of accepting whichever residual interference remains in the winning unit; clustering reduces leakage further only by severely reducing effective sample size and experimental throughput.
- **Cookies/mobile devices vs. search-query randomization?** Cookies/mobile devices are trivial to implement across surfaces but fracture when users switch devices or clear cookies and can show inconsistent prices to different users; search-query splits align better with pricing legal norms and cross-device consistency for the same query, but expose users who tweak search parameters to multiple arms.

### Common Mistakes & Anti-Patterns

- Defaulting to cluster randomization without first testing whether an alternative equal-power randomization unit already cuts interference substantially.
- Assuming user/cookie-level randomization is automatically 'cleaner' than query-level randomization in multi-device, high-consideration marketplaces without measuring cross-device leakage.

### Knowledge Connections

- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Exemplifies quantitative trade-off analysis: evaluating statistical power, modeling maintenance cost, legal pricing constraints, and UX consistency instead of seeking a non-existent best practice.
- **[extends] ai-engineering** (evaluation-methodology): Extends evaluation design from offline metrics to online causal randomization-unit selection where SUTVA violations silently distort observed lifts.

---

## 2. The Simultaneous 2×2 Cost-Neutral Pricing Design and Theorem 1 Proof

- **Original heading:** ## The Methodology & ### Theorem 1 (Proof)
- **URL:** https://software-engineering-brain.vercel.app/articles/booking-experiment-interference-randomization#factorial-design-and-theorem-one

> **Plain idea:** Run both randomization strategies simultaneously on identical symmetric pricing treatments (e.g., +2% Control markup vs. -2% Test markdown). When users leak across arms they abandon the marked-up arm and buy in the discounted arm—double-counting the bias—so Theorem 1 proves algebraically that the experiment with the *higher* observed relative uplift is guaranteed to have the *higher* interference level.

### Full Theory & Reasoning

Booking.com's measurement protocol runs two independent pricing experiments simultaneously: Experiment 1 splits by search query, and Experiment 2 splits by traditional cookies (web desktop) and mobile devices (smartphone apps). Both experiments apply the exact same symmetric price adjustments—a markup in Control (illustrated as `+2%`) and a markdown in Test/Treatment (illustrated as `-2%`). Symmetry makes the overall probe cost-neutral on average. Every eligible user enters both experiments orthogonally, forming a 2×2 factorial grid (Table 1). Because pricing treatments are additive, a user assigned to Control in both sees `+2% + 2% = +4%`, mixed Control/Test cells cancel to `0%`, and a user in Treatment of both receives a double discount (`-2% - 2% = -4%`). Footnote 2 adds a crucial practical calibration: set each experiment's treatment to *half* a typical discount so the double-discount cell simply matches a standard production discount.

Evaluating each experiment marginally (the green summaries in Table 1: `Avg.~ +2%` Control vs. `Avg.~ -2%` Test for Experiment 1, and identically `Avg.~ +2%` vs. `Avg.~ -2%` for Experiment 2) isolates how each randomization strategy responds to the exact same underlying price elasticity. Under the null hypothesis that both strategies have identical interference levels, both experiments must yield identical observed relative uplifts in transactions.

Theorem 1 formalizes the exact relationship between observed relative uplift `OU_k` and transaction interference `I_k` for Experiment `k`: `sign(OU_k - OU_l) = sign(I_k - I_l)`, meaning without loss of generality `OU_k - OU_l > 0` if and only if `I_k > I_l`. Why does more interference inflate observed uplift? When a user sees both Control (`+2%`) and Test (`-2%`), they rationally avoid the higher price and transact in the discounted arm, shifting `I_k` transactions *out* of Control and *into* Test.

The algebraic proof is crisp and exact. Let `n_k` be the number of visitor units in Experiment `k`, `C_k` the pre-interference transactions per unit in Control, and `TU_k` the true treatment uplift in transactions per unit. Because the two experiments are independent and apply identical treatments, aggregate baselines and true uplifts match: `n_k * C_k = n_l * C_l = C` and `n_k * TU_k = n_l * TU_l = TU`. After `I_k` transactions leak from Control to Test, observed Control transactions drop to `C - I_k` while observed Test transactions rise to `C + TU + I_k`, giving an observed absolute difference of `(C + TU + I_k) - (C - I_k) = TU + 2*I_k` and an observed relative uplift of `OU_k = (TU + 2*I_k) / (C - I_k)`. Subtracting Experiment `l` from Experiment `k` yields: `OU_k - OU_l = (I_k - I_l) * (2*C + TU) / [(C - I_k) * (C - I_l)]`. Since interference cannot exceed total Control transactions (`C > I_k` for both `k, l`) and `2*C + TU` is strictly positive, the entire factor multiplying `(I_k - I_l)` is strictly positive—completing the proof [QED].

### Principle & Rule

- **Use Symmetric Incentive Probes to Turn Leakage into a Directional Signal:** Run identical symmetric markup/markdown treatments orthogonally across two randomization units so cross-arm cherry-picking translates monotonically into `OU_k - OU_l > 0 <=> I_k > I_l`. *(Symmetric cost-neutral pricing maximizes behavioral contrast (making leakage easy to detect) while keeping total unit baselines `C` and true uplift `TU` identical so they cancel out of the sign comparison.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Two independent experiments run simultaneously: Exp 1 using search-query randomization and Exp 2 using cookies-mobile devices randomization.
- Control has a price markup and Treatment has a price markdown of identical magnitude for cost-neutrality (illustrated in Table 1 as Control +2% and Test -2%).
- Pricing treatments are additive: joint combinations in Table 1 are `+2%+2% = +4%`, `+2%-2% = 0%`, `-2%+2% = 0%`, and `-2%-2% = -4%` (double discount), while marginal green summaries for both Exp 1 and Exp 2 are `Avg.~ +2%` (Control) vs. `Avg.~ -2%` (Test).
- Footnote 2: for practical purposes, each experiment's treatment can be set to half a typical discount so the double-discount equals a typical treatment.
- Theorem 1: `sign(OU_k - OU_l) = sign(I_k - I_l)`, i.e., `OU_k - OU_l > 0` iff `I_k > I_l`.
- Exact Proof equations: `n_k*C_k = n_l*C_l = C`, `n_k*TU_k = n_l*TU_l = TU`, `OU_k = (TU + 2*I_k) / (C - I_k)`, and `OU_k - OU_l = (I_k - I_l)*(2*C + TU) / [(C - I_k)*(C - I_l)]`, noting `C > I_k` for `k,l` and `2*C + TU` can only be positive.

**What we infer for engineering:**
- Because `I_k` appears with a factor of `2` in the numerator (`TU + 2I_k`) AND subtracts from the denominator (`C - I_k`), interference creates a super-linear upward distortion in relative uplift—which is why even modest user leakage can produce a multi-percentage-point mirage in pricing tests.
- If you extend this design beyond pricing to non-monetary features (like ranking or UI changes), Theorem 1's sign direction requires a clearly monotone user preference for Treatment over Control (so cross-exposed users systematically shift conversions from Control into Treatment rather than randomly splitting or losing trust in both).

*The Python verification snippet below is an original worked example simulating Booking.com's exact Theorem 1 algebra and 2×2 orthogonal assignment logic.*

### Worked Example (Original Created Example): Simulating Theorem 1: Why +2pp Higher Observed Uplift Exposes Higher Leakage

- **Scenario:** Two orthogonal experiments share identical true baseline transactions `C = 100,000` and identical true treatment uplift `TU = 6,000` (+6.0% true uplift). Experiment 1 (Search Queries) leaks `I_1 = 500` transactions from Control to Test; Experiment 2 (Cookies/Mobile Devices) leaks `I_2 = 1,450` transactions.
- **Implementation:** Apply Booking.com's exact formula `OU_k = (TU + 2*I_k) / (C - I_k)` and verify both the observed ~2pp gap and the closed-form difference identity `OU_2 - OU_1 = (I_2 - I_1)*(2*C + TU) / ((C - I_2)*(C - I_1))`.

```text
C, TU = 100_000, 6_000        # True baseline & true uplift (+6.00%)
I_query, I_cookie = 500, 1450 # Cross-arm leaked transactions (unknown in prod)

def observed_uplift(C, TU, I):
    return (TU + 2 * I) / (C - I)

ou_query  = observed_uplift(C, TU, I_query)   # 0.07035 (+7.04%)
ou_cookie = observed_uplift(C, TU, I_cookie)  # 0.09031 (+9.03%)
diff_direct  = ou_cookie - ou_query           # +0.01996 (~+2.00 pp)
diff_theorem = ((I_cookie - I_query) * (2 * C + TU)) / ((C - I_cookie) * (C - I_query))
assert abs(diff_direct - diff_theorem) < 1e-12
assert (diff_direct > 0) == (I_cookie > I_query)  # Theorem 1: True
```

- **Outcome:** Even though both experiments have the exact same +6.0% true effect, Cookies/Mobile Devices reports +9.03% vs. +7.04% for Search Queries (~2.0pp higher)—proving via Theorem 1 that Cookies/Mobile Devices suffers strictly greater interference.

### How to Apply Step by Step

1. Configure two orthogonal randomization layers (e.g., Layer 1 keyed by search query, Layer 2 keyed by cookie/mobile device ID) using independent hashing salts.
2. Choose a symmetric, cost-neutral markup/markdown price delta (setting each layer's discount to half a typical production discount so the double-discount cell remains realistic).
3. Verify additive price composition in production so the 2×2 cells accurately render `+2δ`, `0`, `0`, and `-2δ`, while marginal arms average `~+δ` vs. `~-δ`.
4. Compute each experiment's marginal observed relative uplift `OU_k` and test `OU_k - OU_l` for statistical significance; interpret `OU_k > OU_l` as greater interference `I_k > I_l`.

- **Where to use:** Pricing, promotion, fee, or incentive experiments where treatments are naturally additive, cost-neutral symmetry is feasible, and user preference for lower prices creates clear directional arbitrage under cross-exposure.
- **When NOT to use:** Features whose treatments cannot be combined additively (e.g., mutually exclusive checkout redesigns) or where users exposed to conflicting treatments abandon the site entirely instead of converting in the favored arm.
- **Verification check:** Confirm 25%/25%/25%/25% balanced exposure across the four 2×2 cells (zero sample ratio mismatch), verify marginal average price delta is symmetric (`~+δ` vs. `~-δ`) for both experiments, and check that `C > I_k` holds.

### Trade-Offs

- **Large treatment delta (high power) vs. half-typical discount calibration?** Larger price deltas amplify signal-to-noise and shrink test duration, but additive stacking doubles exposure (`-2δ` and `+2δ`), risking margin loss or sticker shock—calibrating each layer to half a typical discount preserves realism while keeping the combined effect strong.
- **Symmetric markup/markdown (cost-neutral) vs. discount-only treatment?** Symmetric markup/markdown makes the measurement budget-neutral and widens the Control-to-Test price gap (2δ per experiment), whereas discount-only tests burn marketing budget and halve the price contrast per dollar spent.

### Common Mistakes & Anti-Patterns

- Misreading a larger observed uplift (`OU_k > OU_l`) as proof that randomization strategy `k` 'converts better' instead of recognizing upward interference bias under Theorem 1.
- Forgetting additive stacking in simultaneous pricing layers, accidentally handing 25% of users an unintended double discount (`-2δ`) or double markup (`+2δ`) beyond business guardrails.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Provides a formal theorem (`sign(OU_k - OU_l) = sign(I_k - I_l)`) demonstrating how metric inflation in online experiments can be mathematically inverted into an interference diagnostic.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Validates healthy skepticism toward unusually strong headline metrics: when an experimental arm looks +2pp better than an identical treatment, verify structural leakage before celebrating.

---

## 3. Experimental Power, the Independence Assumption, and the Adapted Switchback Relaxation

- **Original heading:** ## The Methodology (Power, Independence & Adapted Switchback Design)
- **URL:** https://software-engineering-brain.vercel.app/articles/booking-experiment-interference-randomization#simultaneous-vs-switchback-assumptions

> **Plain idea:** Running both experiments simultaneously works cleanly for pricing because price deltas create large, high-power effects and stack additively—but simultaneousness is only a sufficient condition, not a necessary one. When dual exposure violates independence or treatments cannot be added together, an adapted switchback design running each experiment exclusively in alternating time windows preserves Theorem 1, provided seasonality is well controlled.

### Full Theory & Reasoning

Two practical properties make pricing an especially favorable testbed for Booking.com's simultaneous design. First, pricing treatments typically generate large treatment effects (`TU`), which boosts experimental power and allows statistically significant detection of interference differences (`OU_k - OU_l`) within a practical runtime. Second, percentage price markups and markdowns compose naturally via additivity across two overlapping experiments.

However, the authors carefully point out that simultaneous execution is a *sufficient, not a necessary* condition for Theorem 1. Simultaneousness relies on a specific behavioral assumption: **independence between the two experiments**—meaning a user does not behave differently merely because they are simultaneously exposed to both experiments (for example, nonlinear price-elasticity kinks between `+4%`, `0%`, and `-4%`, or heightened price suspicion from seeing combined shifts).

When simultaneousness is operationally unattainable to wire up, when treatments are non-additive (e.g., two different ranking algorithms or UI layouts that cannot be stacked), or when teams want to relax the cross-experiment independence assumption, Booking.com proposes an **adapted switchback design**. In this variant, each randomization strategy runs *exclusively* during dedicated alternating time periods (e.g., Period A runs search-query randomization only; Period B runs cookies-mobile devices randomization only; cycling across multiple windows).

The adapted switchback cleanly drops both the simultaneous-independence assumption and the treatment-additivity requirement. Crucially, Theorem 1 (`sign(OU_k - OU_l) = sign(I_k - I_l)`) still holds under the switchback adaptation—because expected `C` and `TU` still equalize across strategies—under one explicit new condition: **the switchback schedule must correct well for seasonality** (day-of-week, holidays, demand spikes, and carryover across window boundaries).

### Principle & Rule

- **Trade Simultaneous Independence for Switchback Seasonality Only When Needed:** Use simultaneous orthogonal layers when treatments are additive and approximately independent; switch to an adapted exclusive-period switchback when treatments cannot stack or dual exposure distorts behavior, while explicitly balancing seasonality. *(Theorem 1 holds under either design as long as aggregate `C` and `TU` remain equal across the two strategies—the engineering choice is simply which nuisance factor (interaction vs. temporal seasonality) is easier to control.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Pricing treatments typically generate large effects, which helps experimental power.
- Simultaneousness in the design is a sufficient, but not a necessary condition.
- Simultaneousness assumes independence between the two experiments: a user would not act differently because they are exposed to both.
- If simultaneousness is unattainable to set up (or to relax independence), run an adapted switchback design where each experiment runs exclusively for a period of time.
- The switchback design also drops the treatment additivity requirement; Theorem 1 still holds under this design with the assumption that the switchback corrects well for seasonality.

**What we infer for engineering:**
- In high-consideration marketplaces (like hotel bookings where users research over days before purchasing), overly short switchback windows (e.g., hourly flips) could introduce cross-window carryover where a user sees Exp 1 on Monday morning and Exp 2 on Monday afternoon—so switchback window length must balance seasonality control against booking-cycle carryover.
- Using a counterbalanced calendar schedule (e.g., ABBA / BAAB across matched weekdays rather than naive A-week vs. B-week) helps satisfy the seasonality-correction assumption without losing half the calendar.

*The counterbalanced switchback blueprint below is an original worked design showing how to apply Booking.com's adapted switchback when testing non-additive ranking experiments.*

### Worked Example (Original Created Example): Adapted Counterbalanced Switchback for Non-Additive Ranking Randomization Tests

- **Scenario:** A search-ranking team wants to compare cookies/devices vs. search-query randomization using a strong ranking boost treatment. Unlike price percentages, two simultaneous ranking permutations cannot be added cleanly.
- **Implementation:** Replace the simultaneous 2×2 grid with an exclusive-period ABBA/BAAB switchback schedule across matched days of week and include washout boundary logging so seasonality balances out while dropping additivity and dual-exposure interaction.

```text
ADAPTED SWITCHBACK SCHEDULE (2-WEEK COUNTERBALANCED BLOCKS)
Unit A = Search Query Split | Unit B = Cookies-Mobile Devices Split
(Each window runs ONE strategy exclusively; identical ranking treatment)

Week 1: Mon[A] Tue[B] Wed[B] Thu[A] Fri[A] Sat[B] Sun[B]
Week 2: Mon[B] Tue[A] Wed[A] Thu[B] Fri[B] Sat[A] Sun[A]

INVARIANT CHECKS:
- Exact weekday balance: A and B each cover every weekday once
- Zero additive stacking needed (only 1 experiment active per period)
- Theorem 1 holds: sign(OU_B - OU_A) == sign(I_B - I_A) if seasonality balanced
```

- **Outcome:** Allows Theorem 1 interference comparison on non-additive ML ranking or UI treatments while neutralizing weekday seasonality and avoiding dual-exposure artifacts.

### How to Apply Step by Step

1. Audit whether your chosen treatment probe has a sufficiently large effect size (`TU`) to power a second-order difference test (`OU_k - OU_l`).
2. Check two prerequisites for simultaneous execution: (a) additive treatment composition and (b) approximate behavioral independence under dual exposure.
3. If either prerequisite fails or engineering cannot support simultaneous layers, deploy an adapted exclusive-period switchback with counterbalanced weekdays/time-of-day blocks.
4. Validate seasonality balance across A vs. B switchback periods (traffic volume, baseline conversion rate, holiday exclusions) before interpreting `OU_k - OU_l`.

- **Where to use:** Non-additive ML ranking, recommendation, search UI, or single-layer experimentation platforms where simultaneous dual-assignment is impossible or risks cross-experiment interaction.
- **When NOT to use:** Volatile flash-sale weeks, major holiday spikes, or unpredictable macro shocks where time-period seasonality cannot be reliably balanced in a switchback.
- **Verification check:** For simultaneous runs, verify interaction term `(Ctrl,Ctrl)+(Test,Test) vs (Ctrl,Test)+(Test,Ctrl)` shows no severe non-linear behavioral break; for switchbacks, verify matched baseline traffic and conversion parity across strategy A and B windows.

### Trade-Offs

- **Simultaneous 2×2 design vs. adapted switchback design?** Simultaneous runs eliminate calendar/seasonality drift completely and finish faster, but require additive treatments and cross-experiment independence; switchbacks drop additivity and independence, but introduce seasonality risk and typically need longer calendar horizons to balance time blocks.
- **High-effect pricing probe vs. small-effect feature probe?** Comparing two uplifts (`OU_k - OU_l`) is a difference-of-differences problem requiring higher power than a normal A/B test—using a high-signal pricing probe makes the interference gap detectable rapidly, whereas a weak feature change can leave both arms buried in noise.

### Common Mistakes & Anti-Patterns

- Running a naive sequential test (Week 1 = Unit A, Week 2 = Unit B) without counterbalancing seasonality and falsely attributing calendar shifts to interference differences.
- Assuming simultaneous experiments are always strictly independent without checking whether extreme double-markup (`+4%`) or double-discount (`-4%`) cells trigger non-linear user drop-off.

### Knowledge Connections

- **[confirms] ai-engineering** (evaluate-ai-systems): Reinforces making hidden evaluation assumptions explicit—identifying exactly when simultaneous independence vs. switchback seasonality control is the binding validity condition.
- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Mirrors risk-driven experimentation: swapping one failure risk (dual-exposure interaction) for another controllable risk (calendar seasonality) with explicit mitigation bounds.

---

## 4. Replicated Production Results (~2pp Gap), Impossibility of True I_k, and UX Verdict

- **Original heading:** ## Results & ## Summary and Conclusion
- **URL:** https://software-engineering-brain.vercel.app/articles/booking-experiment-interference-randomization#empirical-results-and-marketplace-limits

> **Plain idea:** Across two full production runs (the second explicitly a retest against false discovery), cookies-mobile devices randomization produced a statistically significant ~2 percentage-point higher observed uplift than search queries—proving via Theorem 1 that cookies/devices suffers substantially greater interference. Although the true absolute interference `I_k` is impossible to measure in any digital marketplace, the relative proof robustly establishes search-query randomization as better for both bias and user experience at Booking.com.

### Full Theory & Reasoning

To protect against false discovery, Booking.com executed the entire dual-experiment measurement *twice*, treating Measurement 2 explicitly as an independent retest of Measurement 1. Both runs converged to the same conclusion: cookies-mobile devices randomization generated an observed relative uplift roughly **2 percentage points (~2pp) larger** than search-query randomization. The authors emphasize that ~2pp represents a **substantial proportion of the treatment effect** and was **statistically significant in both runs**.

Inspecting Figure 2 (anonymized cumulative observed uplift from `start` to `end` with shaded confidence intervals across both runs) reveals an additional operational lesson about online experimentation stability. In Measurement 1, Cookies-Mobile Devices starts above Search Queries with wide, overlapping uncertainty bands before stabilizing cleanly ~2pp higher with non-overlapping confidence intervals. In Measurement 2, Search Queries actually starts *above* Cookies-Mobile Devices at `start` (again with wide early overlapping bands) before crossing over early in the run and converging to the exact same statistically significant ~2pp separation by `end`—demonstrating why early peeking is misleading and why full-horizon convergence plus replication matters.

Applying Theorem 1 (`OU_k - OU_l > 0 <=> I_k > I_l`), the ~2pp higher observed uplift directly proves that in Booking.com's context, interference is larger under cookies-mobile devices randomization than under search-query randomization. Crucially, the authors acknowledge an inherent boundary of their method: it compares `I_k` vs. `I_l` without measuring the true absolute interference level `I_k` of experiment `k`.

Rather than treating that as a flaw, Booking.com notes why measuring true absolute `I_k` is fundamentally impossible in digital marketplace reality for two structural reasons: (1) it would require true universal identification of every individual user across all devices, browsers, cookies, and accounts, and (2) even if perfect user identification existed, users interact with one another (e.g., family members, travel companions, or shared marketplace supply), generating another layer of interference via **spillover / network effects**. Even without absolute `I_k`, the relative measurement robustly establishes search-query randomization as the superior design for Booking.com pricing experiments—delivering both lower interference bias and a more consistent, user-friendly product experience.

### Principle & Rule

- **Replicate Before Standardizing and Accept Unidentifiable Absolutes:** Run a full replication retest before changing platform-wide randomization standards, wait for cumulative confidence bands to converge past early crossovers, and optimize reliably measurable relative bias when absolute truth is fundamentally unidentifiable. *(Early cumulative uplift curves cross over noisily and single runs risk false discovery, while chasing unmeasurable absolute `I_k` stalls practical bias reduction that improves both causal accuracy and UX today.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Booking.com ran the methodology twice, with the second measurement serving as a retest of the first to tackle false discovery concerns.
- Consistent results across both runs: cookies-mobile devices randomization generated a ~2pp larger observed uplift compared to search queries randomization—representing a substantial proportion of the treatment effect and statistically significant in both runs.
- By Theorem 1, interference is larger with cookies-mobile devices than with search queries randomization in Booking.com's context.
- Figure 2 shows the anonymized cumulative uplift (from start to end) with shaded uncertainty bands for both Measurement 1 and Measurement 2 (Cookies-Mobile Devices in orange, Search Queries in blue), showing early overlap/crossover in Measurement 2 and clean final separation in both runs.
- The design does not measure true absolute interference `I_k`, which is impossible in digital marketplace reality anyway because (a) it requires true identification of a user, and (b) users also interact with each other, creating interference via spillover/network effects.
- Search-query randomization is robustly the better design for pricing experiments at Booking.com, providing both lower interference bias and a more consistent, user-friendly product experience.

**What we infer for engineering:**
- A ~2pp upward bias that constitutes a 'substantial proportion' of a pricing treatment effect is large enough to cause serious business misallocation—for instance, overestimating price elasticity and over-funding permanent discounts whose real incremental ROI is materially smaller.
- Because Measurement 2 started with Search Queries temporarily above Cookies-Mobile Devices before flipping, teams running this diagnostic MUST pre-register sample size / stopping horizons and forbid peeking during the early high-variance period.

*The replication & decision-gate protocol below is an original checklist operationalizing Booking.com's retest discipline, Figure 2 convergence behavior, and residual-bias awareness.*

### Worked Example (Original Created Example): Two-Run Replication Gate for Platform Randomization Standard Changes

- **Scenario:** Measurement 1 of a head-to-head randomization test shows Unit B (cookies/devices) sitting +2pp above Unit A (search queries) at end-of-horizon. Stakeholders want to ship the platform migration immediately after Run 1.
- **Implementation:** Enforce a two-run replication gate: lock horizon duration up front (no early stopping during initial CI overlap/crossover), execute an independent Measurement 2 retest, require matching sign and statistical significance in both runs, and document that residual spillover/network interference still exists even in the winning unit.

```text
PLATFORM STANDARDIZATION GATE (BOOKING.COM RETEST PATTERN)
[1] Pre-register horizon T & alpha (prohibit early peeking on cumulative plots)
[2] Measurement 1: Wait until t = T -> verify OU_B - OU_A > 0 (stat. sig.)
[3] Measurement 2 (Retest): Independent window, fresh salt
    - Expect early noise/crossover near start; evaluate only at t = T
    - Require SAME direction (OU_B > OU_A) AND stat. significance
[4] Adopt Unit A (lower OU -> lower interference I_A) as default pricing unit
[5] Caveat in Platform Docs: I_A < I_B, NOT I_A == 0 (spillover/network effects remain)
```

- **Outcome:** Eliminates false-discovery migrations triggered by single-run anomalies or early peeking, while grounding platform defaults in replicated causal evidence and realistic caveats.

### How to Apply Step by Step

1. Pre-register experiment duration and statistical power before starting; plot cumulative uplift curves for monitoring only, never for early stopping.
2. After Measurement 1 reaches full horizon with a statistically significant gap, run an independent Measurement 2 retest to rule out false discovery.
3. Adopt the lower-uplift unit (lower interference per Theorem 1) when both runs agree in direction and significance, checking alignment with UX consistency.
4. Document clearly for downstream analysts that winning the relative comparison minimizes—rather than eliminates—interference, since cross-user network spillovers and imperfect identity still persist.

- **Where to use:** High-stakes experimentation platform architecture decisions (changing default randomization units across a pricing, search, or marketplace org) where a false discovery would miscalibrate hundreds of future experiments.
- **When NOT to use:** Low-stakes, reversible one-off UI copy tweaks where running two full replicated methodology probes costs more than the underlying feature decision.
- **Verification check:** Confirm both Measurement 1 and Measurement 2 show non-overlapping confidence intervals (or p < alpha on `OU_k - OU_l`) in the same direction at their pre-registered end times.

### Trade-Offs

- **Run a full Measurement 2 retest vs. act immediately on Measurement 1?** Retesting doubles calendar time and measurement traffic, but for foundational platform choices that govern all future pricing experiments, eliminating false discovery far outweighs the extra run.
- **Accept relative superiority (`I_A < I_B`) vs. invest heavily in estimating absolute `I_A`?** Chasing true absolute `I_k` hits an unsolvable wall (no universal user ID + human-to-human spillover/network effects); acting on replicated relative superiority captures immediate bias and UX wins cleanly.

### Common Mistakes & Anti-Patterns

- Peeking early at cumulative uplift curves during the noisy start window (when Measurement 2 briefly showed Search Queries higher) and calling the wrong winner.
- Claiming the winning randomization unit has 'zero interference' while ignoring residual multi-query leakage and user-to-user spillover/network effects.

### Knowledge Connections

- **[confirms] ai-engineering** (evaluate-ai-systems): Confirms that reliable online AI/ML evaluation demands replication against false discovery, patience past early sample variance, and honesty about unmeasurable real-world confounders like network spillovers.
- **[confirms] arch-hard-parts** (no-best-practices): Demonstrates that Booking.com's conclusion holds specifically 'for Booking.com's context'—every marketplace must measure its own relative interference rather than blindly copying another company's randomization unit.

---

## Diagrams & Visual Models

### Table 1 (Inspected Visual) — Simultaneous 2×2 Cost-Neutral Interference Measurement Design

- **What it shows:** A 2×2 orthogonal pricing matrix crossing Experiment 1 (Search Queries Split: Control +2% markup vs. Test -2% markdown) with Experiment 2 (Cookies-Mobile Devices Split: Control +2% markup vs. Test -2% markdown), yielding additive joint cells (+4%, 0%, 0%, -4%) and identical green marginal averages (Avg.~ +2% vs. Avg.~ -2%) for each individual experiment.
- **How to read:** Read the interior 2×2 cells to see the additive price an eligible user experiences when assigned to both experiments simultaneously (including the -4% double discount and +4% double markup). Then read the green right column (Experiment 1) and green bottom row (Experiment 2): both compare an identical marginal ~+2% vs. ~-2% price shift, so any statistically significant difference in observed transaction uplift `OU_k` between them isolates the difference in interference `I_k` via Theorem 1.
- **Key insight:** Orthogonal symmetric markups and markdowns keep both marginal experiments cost-neutral and identically powered while turning cross-arm arbitrage into a strict monotone signal (`OU_k > OU_l <=> I_k > I_l`).

```text
                      Experiment 2: Cookies-Mobile Devices Split
                     +-------------------+-------------------+------------------+
                     | Control (Markup)  |  Test (Markdown)  | [Experiment 1]   |
+--------------------+-------------------+-------------------+------------------+
| Exp 1: Search      |  +2% + 2% = +4%   |   +2% - 2% = 0%   |  Avg.~ +2%       |
| Control (Markup)   |  (double markup)  |   (cancels out)   |  (marginal ctrl) |
+--------------------+-------------------+-------------------+------------------+
| Exp 1: Search      |  -2% + 2% = 0%    |  -2% - 2% = -4%   |  Avg.~ -2%       |
| Test (Markdown)    |  (cancels out)    | (double discount) |  (marginal test) |
+--------------------+-------------------+-------------------+------------------+
| [Experiment 2]     |  Avg.~ +2%        |  Avg.~ -2%        | Compare OU_1 vs  |
| (marginal summary) |  (marginal ctrl)  |  (marginal test)  | OU_2 (Theorem 1) |
+--------------------+-------------------+-------------------+------------------+
   Theorem 1: OU_k = (TU + 2*I_k) / (C - I_k)  ==>  OU_k > OU_l  <==>  I_k > I_l
```

### Figure 2 (Inspected Visual) — Anonymized Cumulative Observed Uplift Across Measurement 1 and Retest Measurement 2

- **What it shows:** Two side-by-side time-series plots (Measurement 1 on the left, Measurement 2 retest on the right) tracking cumulative Observed Uplift (%) from `start` to `end` with shaded confidence intervals for Cookies-Mobile Devices (orange) and Search Queries (blue).
- **How to read:** Follow each panel left-to-right from `start` to `end`. Notice wide overlapping confidence intervals early on—including Measurement 2 where Search Queries initially starts higher than Cookies-Mobile Devices before crossing over. As sample size accumulates toward `end`, bands narrow and separate cleanly in both runs, leaving Cookies-Mobile Devices consistently ~2pp higher than Search Queries.
- **Key insight:** Consistent ~2pp separation across two independent runs rules out false discovery and proves higher interference in Cookies-Mobile Devices—while the early crossover in Measurement 2 warns against peeking before sample convergence.

```text
        Measurement 1 (Initial Run)                  Measurement 2 (Retest)
  Uplift                                       Uplift
    ^   \ (wide early CIs)                       ^      /---o---o---o---o---o  Cookies/Devices
    |    o----o---o---o---o---o  Cookies/Devices |     /         (~+2pp gap)
    |            (~+2pp gap)                     |  s-s   (early crossover!)
    |   s---s---s---s---s---s--- Search Queries  | /   \s---s---s---s---s---s  Search Queries
    +--------------------------->                +--------------------------->
      start                  end                   start                  end

  [Both runs converge to non-overlapping CIs: OU_cookie - OU_query ~= +2pp ==> I_cookie > I_query]
```

## Comparison of Online Experiment Randomization & Interference Strategies

| Strategy | Interference & Bias Profile | Power & Engineering Cost | Operational & Legal/UX Fit |
| --- | --- | --- | --- |
| Cookies & Mobile Devices Split | Leaks via cookie clears, web<->app switching, multi-account; ~2pp higher upward uplift bias at Booking.com | High statistical power; low implementation complexity | Risk of inconsistent cross-device prices and legal concerns showing different prices to different users |
| Search Query Split | Leaks when users submit multiple search queries; empirically lower interference (~2pp lower OU) at Booking.com | Comparable high statistical power; moderate query-key normalization | Better pricing legal alignment and consistent user experience for identical queries |
| Cluster Randomization | Reduces cross-arm leakage by grouping correlated units into coarse clusters | Severe statistical power loss (smaller effective N, higher variance) + cluster-modeling maintenance | Best reserved for strong network/marketplace spillover where no equal-power unit suffices |
| Dual-Unit Relative Measurement (Simultaneous 2×2 / Switchback) | Identifies exact sign of `I_k - I_l` via Theorem 1 without needing unmeasurable absolute `I_k` | High power on pricing probes; 2 runs recommended for false-discovery protection | Simultaneous needs additive/independent treatments; adapted switchback drops both if seasonality is controlled |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#evaluation-methodology** (2026-12-17): Adds a formal 2026 online evaluation theorem (Booking.com Theorem 1: `sign(OU_k - OU_l) = sign(I_k - I_l)`) proving that higher observed relative uplift between identical pricing treatments reveals *higher* SUTVA interference bias (~2pp gap), giving teams a high-power head-to-head diagnostic when absolute bias `I_k` is unidentifiable.
- **[CONFIRMS] ai-engineering#evaluate-ai-systems** (2026-12-17): Confirms that production online evaluation requires disciplined replication (Booking.com's Measurement 2 retest against false discovery), full-horizon convergence past early cumulative crossovers, and explicit awareness of real-world confounders such as fragmented device identity and user-to-user network spillovers.
- **[CONFIRMS] arch-hard-parts#build-your-own-trade-off-analysis** (2026-12-17): Confirms that experimentation platform design is a domain-specific trade-off analysis: instead of blindly accepting cluster randomization's power loss and modeling overhead, Booking.com quantified relative interference across equal-power units alongside legal pricing compliance and UX consistency.
- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-12-17): Confirms pragmatic skepticism toward suspiciously strong experimental numbers: a ~2pp higher observed uplift under cookies-mobile devices randomization turned out to be upward cannibalization bias rather than superior conversion, reinforcing the habit of checking structural invariants and running retests.
