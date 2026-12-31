# ART-37 · The Standard Burn-Rate Alert Pages Once Per Failed Request on a Low-Traffic Service

> A NumPy simulation of Google SRE Workbook multi-window burn-rate alerts on a 99.9% SLO shows they cap budget loss and reset faster—but below ~900 requests/day precision collapses to one page per error.

- **Author / Organization:** Lleg · Lleg
- **Published:** 2026-10-22
- **Track:** Systems Reliability
- **Original Source:** https://lleg.dev/posts/burn-rate-alert-pages-per-failed-request/
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/lleg-burn-rate-alert-low-traffic
- **Verification Proof:** 10/10 independent Q&A · Ledger 15/15 extracted (0 skipped)

## Understanding the Article

- **Problem solved:** Teams routinely copy Google SRE Workbook multi-window, multi-burn-rate (MWMB) paging rules across all services without knowing the exact traffic floor where those rules break. Below roughly 900 requests/day on a 99.9% SLO, a completely healthy service operating right on its 0.1% error budget wakes engineers up for almost every single failed request.
- **Target audience:** Site Reliability Engineers (SREs), observability and platform engineers, backend developers configuring Prometheus/SLO alerting rules, and engineering managers responsible for on-call health.
- **Central argument:** Standard MWMB burn-rate alerts mathematically guarantee an upper bound on error budget consumed before paging (~2% or ~5%) and dramatically accelerate reset after short blips, but they implicitly assume enough request volume for a single failure to be statistical noise. Across just one order of magnitude in traffic—from 0.1 req/s (~8,640/day, zero false pages) down to 0.01 req/s (~864/day, 25.8 pages for 26 errors)—precision collapses completely while recall stays fast, forcing teams either to apply Workbook system remedies or accept the small-incident trade-off of a minimum-failure floor.
- **Progression:** The article defines SLO, error budget, and burn-rate arithmetic (14.4x and 6x for 99.9%/30d), explains the two-window agreement rule, documents a ~160-line NumPy simulation (`burn-rate-sim.py`) comparing MWMB, LONG, and TEN, empirically validates the ~2%/~5% budget cap and 5-minute vs. 34-minute reset dynamics, maps the sharp low-traffic precision cliff across 0.003–100 req/s, tests an alert-only minimum-failure floor heuristic, and closes with five operational caveats.

### How to Explain to Humans

Think of a burn-rate alert like a speedometer for your monthly error allowance. On a highway (1,000 cars/sec), measuring speed over a mile is smooth and reliable. On a quiet country lane (36 cars/hour), a single flat tire looks like 2.8% of traffic breaking down—almost double the 1.44% emergency limit—so the alarm screams for every single flat tire even when your road is perfectly within its annual safety target.

### How LLMs Should Operationalize This

Whenever designing, reviewing, or auditing SLO burn-rate alerts (e.g., Prometheus/Sloth/Pyrra rules derived from Google SRE Workbook Ch. 5), never apply 14.4x/6x multi-window defaults blindly across heterogeneous services or endpoints. First compute each target's daily/hourly request volume and busiest-to-quietest endpoint ratio: for a 99.9% 30-day SLO, MWMB loses precision sharply below ~8,640 req/day (0.1 req/s) and pages ~1:1 per error below ~900 req/day (0.01 req/s). Verify the slow-burn ticket row (<6x), account for bursty/clustered real errors via historical replay, check whether 44-minute detection at 2% error or 34-minute reset after 5-minute outages fits user expectations, and for low-traffic targets choose deliberately between Workbook system remedies (grouping, synthetic traffic, retries, lower SLO) or a minimum-failure count guard in the long window.

## Core Principles

- **Burn-Rate Alerts Bound Budget Loss, Not Detection Time:** Multi-window burn-rate thresholds guarantee that an outage consumes a fixed share of the 30-day error budget (~2% or ~5%) before paging, regardless of severity—which also means moderate burns (e.g., 2% errors) intentionally wait tens of minutes (44 min) before firing.
- **Short Windows Cut Blip Tail Noise, But Slow-Burn Rows Still Linger:** Requiring a 1/12 short window to agree resets 1-minute blips in 5 minutes instead of 60, yet a 5-minute full outage still activates the 6h/30m row and keeps the page firing for 34 minutes until the 30-minute window drains.
- **Burn-Rate Rules Assume One Failure Is Statistical Noise:** Standard burn-rate math collapses once a single failed request pushes the hourly ratio above the fast-burn threshold; on a 99.9% SLO, precision drops from 0 false pages at ≥8,640 req/day to ~1 page per error below ~900 req/day.
- **Check Busiest-to-Quietest Endpoint Ratio Before Standardizing Rules:** A single burn-rate ruleset that works cleanly on high-volume routes will silently create severe alert fatigue on quiet endpoints or microservices within the same fleet.
- **Alert-Only Guards Trade Tiny-Incident Recall for On-Call Precision:** When you cannot add synthetic traffic, group services, retry, or lower the SLO, a minimum-failure floor on the trailing hour silences false pages—at the explicit price of missing brief outages where only 1–2 user requests fail.

---

## 1. SLO Burn-Rate Arithmetic and the Two-Window Agreement Rule

- **Original heading:** Three terms, defined once & The rule: two windows that must agree
- **URL:** https://software-engineering-brain.vercel.app/articles/lleg-burn-rate-alert-low-traffic#slo-burn-rate-and-mwmb-mechanics

> **Plain idea:** Burn rate translates a 30-day reliability budget into an hourly consumption speed, and Google SRE Workbook paging rules pair each long damage-sizing window with a 1/12-length short window so pages fire only when a meaningful chunk of budget is burning right now.

### Full Theory & Reasoning

Lleg anchors the analysis on three tightly defined terms from Chapter 5 of Google's Site Reliability Workbook. An SLO (service level objective) is a reliability target such as 99.9% of requests succeeding over 30 days. The error budget is its complement: 0.1% of requests may fail across that entire 30-day window. Burn rate measures how fast a service consumes that allowance relative to the steady pace that would exhaust it in exactly 30 days. A burn rate of 1× consumes the budget over the full 30 days; on a 99.9% SLO, a burn rate of 14.4× corresponds to a 1.44% error ratio and empties the entire monthly budget in 50 hours.

The Workbook's famous 14.4× constant is pure arithmetic rather than magic. A 30-day window contains 720 hours; spending 2% of the 30-day error budget inside a single hour requires burning at 0.02 × 720 = 14.4 times the baseline pace. Likewise, spending 5% of the monthly budget over 6 hours requires burning at (0.05 / 6) × 720 = 6× the baseline pace (a 0.6% error ratio on a 99.9% SLO). The Workbook recommends 2% in 1 hour and 5% in 6 hours as reasonable starting numbers for paging.

However, alerting on a single long window (such as 'error ratio over the last hour > 14.4×') suffers from severe reset lag: after an outage finishes, the trailing 1-hour average remains elevated until the bad minutes scroll out of the window, keeping the page firing long after recovery. The Workbook solves this by requiring a second, much shorter window—1/12 of the long window—to exceed the same burn-rate threshold simultaneously. For a 99.9% SLO, the standard two-row paging setup is: Row 1 = 1-hour long window AND 5-minute short window at burn rate 14.4× (2% budget consumed); Row 2 = 6-hour long window AND 30-minute short window at burn rate 6× (5% budget consumed). Evaluated every minute, the rule pages if either row has both windows above its threshold: the long window confirms the damage is large enough to matter, and the short window confirms it is still happening. A third Workbook row (3-day long window, 6-hour short window, burn rate 1×) opens a ticket rather than paging and was deliberately excluded from Lleg's paging simulation.

### Principle & Rule

- **Pair Damage-Sizing Windows with Active-Incident Short Windows:** Derive burn-rate thresholds directly from your SLO error budget share and window length (`budget_share * window_hours / alert_hours`), and pair each long window with a 1/12 short window so alerts reflect both cumulative budget impact and ongoing failures. *(Without explicit budget derivation, alert constants become cargo-culted magic numbers; without the 1/12 short window, transient incidents leave pages ringing for hours after recovery.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- SLO example: 99.9% of requests succeed over 30 days; error budget = 0.1% of requests may fail over 30 days.
- Burn rate definition (Google SRE Workbook Ch. 5): 'how fast, relative to the SLO, the service consumes the error budget.' Burn rate 1 lasts 30 days; burn rate 14.4 = 1.44% error ratio on 99.9% SLO, emptying the budget in 50 hours.
- Derivation: 30 days = 720 hours; 2% budget in 1 hour = 0.02 × 720 = 14.4x; Workbook recommends 2% in 1h and 5% in 6h as 'reasonable starting numbers for paging.'
- Short window guideline: 1/12 of the long window. Paging table: (1h long, 5m short, burn rate 14.4, 2% budget) OR (6h long, 30m short, burn rate 6, 5% budget). Evaluated every minute.
- Third Workbook row (3 days long, 6 hours short, burn rate 1) opens a ticket instead of paging and was omitted from the simulation.

**What we infer for engineering:**
- Because burn rate multiplies the error budget `(1 - SLO)`, changing an SLO from 99.9% to 99.99% keeps the 14.4× and 6× multipliers identical for a 30-day window while shrinking the raw error-ratio thresholds by 10× (to 0.144% and 0.06%), which raises the required traffic floor by 10× as well.
- Expressing Prometheus rules in terms of explicit error-budget ratios (or generating them via recording rules) makes SLO changes and multi-service reviews less error-prone than hardcoding raw percentages like `0.0144`.

*The PromQL rule definition below is an original creation faithfully encoding the exact two-row 99.9% MWMB paging structure described in Lleg's article.*

### Worked Example (Original Created Example): Standard Two-Row MWMB Paging Rule in PromQL (99.9% / 30d SLO)

- **Scenario:** You need to implement Google SRE Workbook Chapter 5 paging alerts for an HTTP API with a 99.9% 30-day availability SLO using 1-minute evaluation intervals.
- **Implementation:** Pre-compute error-ratio recording rules over 5m, 30m, 1h, and 6h trailing windows and page when either the fast-burn pair (1h AND 5m > 14.4 × 0.001) or the medium-burn pair (6h AND 30m > 6 × 0.001) is active, alongside a separate non-paging ticket rule for 3d/6h at 1×.

```text
# Prometheus alerting rules (evaluation_interval: 1m, SLO = 99.9%, budget = 0.001)
groups:
  - name: slo_burn_rate_99_9
    interval: 1m
    rules:
      - alert: HighErrorBudgetBurnPage
        expr: |
          (
            job:http_error_ratio:rate1h  > (14.4 * 0.001)
            and
            job:http_error_ratio:rate5m  > (14.4 * 0.001)
          )
          or
          (
            job:http_error_ratio:rate6h  > (6 * 0.001)
            and
            job:http_error_ratio:rate30m > (6 * 0.001)
          )
        labels:
          severity: page
      - alert: SlowErrorBudgetBurnTicket
        expr: |
          job:http_error_ratio:rate3d > (1 * 0.001)
          and
          job:http_error_ratio:rate6h > (1 * 0.001)
        labels:
          severity: ticket
```

- **Outcome:** Encodes the exact 2%/1h and 5%/6h paging bounds with 1/12 short-window reset checks while explicitly separating slow-burn ticket routing.

### How to Apply Step by Step

1. Define the SLO target and measurement period (e.g., 99.9% over 30 days = 720 hours) so error budget `B = 1 - SLO` is explicit.
2. Compute burn-rate multipliers from desired budget-loss caps (`burn_rate = budget_share * period_hours / long_window_hours`), e.g., 14.4× for 2% in 1h and 6× for 5% in 6h.
3. Attach a 1/12 short window to every long window (5m for 1h, 30m for 6h) and require BOTH windows in a row to exceed the threshold before paging.
4. Configure the slow-burn ticket row (3d/6h at 1×) separately so sub-6× leaks do not silently exhaust the monthly budget.

- **Where to use:** Request-driven services with clear success/failure SLIs and sufficient traffic for ratio-based statistics (typically ≥0.1 req/s for a 99.9% SLO).
- **When NOT to use:** Low-traffic services or quiet endpoints where a single failed request pushes the hourly ratio above `14.4 * (1 - SLO)`, or batch/cron jobs without continuous request streams.
- **Verification check:** Confirm that multiplying each row's burn rate by `(1 - SLO)` matches the intended raw error percentage (1.44% and 0.6% for 99.9%) and that both short and long windows are joined with logical `AND`.

### Trade-Offs

- **Two-window agreement (MWMB) vs. single long-window burn-rate rule?** Adding the 1/12 short window preserves nearly the same budget-cap protection while cutting post-recovery alert linger dramatically, at the cost of slightly more complex recording rules and missing extremely brief spikes that recover before the long window crosses threshold.
- **Using 14.4×/6× Workbook defaults vs. custom SLO window constants?** Workbook defaults standardize on-call semantics across teams for 30-day 99.9% SLOs, but non-30-day windows or stricter/looser budget tolerances require recalculating burn rates from first principles.

### Common Mistakes & Anti-Patterns

- Hardcoding 14.4% or 1.44% raw error thresholds without tying them to the service's actual SLO error budget and window duration.
- Deploying only the two paging rows while omitting the 3-day/6-hour 1× ticket row, leaving sub-6× slow burns completely invisible.

### Knowledge Connections

- **[extends] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Operationalizes FSA2's governance of reliability architecture characteristics into concrete dual-window error-budget fitness functions.
- **[confirms] fundamentos-arq** (identifying-architecture-characteristics): Confirms FSA2's principle that availability targets must be translated into objective, measurable thresholds rather than vague aspirations.

---

## 2. Empirical Verification: Bounded Budget Loss, Edge Cases, and 5-Min vs. 34-Min Resets

- **Original heading:** How I tested it, What the rules guarantee: a cap on budget lost & What the short window buys: faster reset
- **URL:** https://software-engineering-brain.vercel.app/articles/lleg-burn-rate-alert-low-traffic#simulation-budget-cap-and-reset-behavior

> **Plain idea:** Simulating 1,000 req/s in NumPy proves MWMB caps budget loss near 2% or 5% across any outage size and cuts 1-minute blip alerts from 60 minutes down to 5—but reveals three subtleties: exact 1.44% waits 151 minutes, sub-0.6% burns 17%/day silently, and a 5-minute full outage still lingers for 34 minutes via Row 2.

### Full Theory & Reasoning

To verify what the Workbook rules guarantee in practice, Lleg built `burn-rate-sim.py` (~160 lines of Python 3.12.10 with NumPy 2.5.3, fixed random seed, ~6 seconds runtime across Experiments E1–E5). Traffic is synthesized in 1-minute buckets: request counts are drawn from a Poisson distribution and failures from a binomial distribution on top. Every minute, each alerting rule evaluates trailing-window `failures / requests` ratios just like a Prometheus recording rule; a window with zero requests yields no value and evaluates to false. Lleg compared three rules: MWMB (the two-row multiwindow rule), LONG (the same 1h and 6h long windows without short-window checks), and TEN (the Workbook's simplest baseline: error ratio over 10 minutes at or above the SLO threshold). Upfront limitations are explicit: independent coin-flip errors (no real-world bursts), constant traffic, no `for:` delay, no ticket row, and 99.9% SLO only.

Under steady high traffic (1,000 req/s) with a sudden constant error rate (Experiment E2), MWMB delivers on its core promise: error budget consumed before paging is bounded by the alert threshold, not by outage severity. A 100% outage pages in 1 minute (2.31% budget spent), a 50% error rate also lands at 2.31%, a 10% error rate pages in 9 minutes (2.08%), a 5% rate spends 2.08%, and a 2% error rate pages in 44 minutes (2.04%). Slower burns between 6× and 14.4× are caught by Row 2 right around 5% budget consumed: 0.72% spends 5.02%, 1% spends 5.02%, and 1.44% spends 5.03%. Two boundary details stand out: first, at an error rate of exactly 1.44% (14.4× on the nose), the 1-hour window sits AT rather than strictly ABOVE the threshold, so Row 1 never fires and Row 2 catches it after 151 minutes (5.03% spent); second, any error rate below 0.6% (6×) never pages at all—a 0.5% error rate held for 24 hours silently consumes roughly 17% of the monthly budget with zero pages, proving why the 3-day/6-hour ticket row is mandatory.

In the reset experiment (Experiment E3), Lleg triggered full 100% outages of 1 to 60 minutes at 1,000 req/s and measured total minutes the page stayed active from outage start. Comparing MWMB vs. LONG: a 1-minute outage kept MWMB firing for 5 minutes vs. 60 minutes for LONG; 2 minutes -> 6 vs. 61 minutes; 5 minutes -> 34 vs. 362 minutes; 10 minutes -> 39 vs. 367 minutes; 30 minutes -> 59 vs. 387 minutes; and 60 minutes -> 89 vs. 417 minutes. While the 1-minute blip reproduces the Workbook's famous 'five minutes later, rather than one hour later' headline, the 5-minute outage exposes a non-obvious interaction: MWMB stayed firing for 34 minutes—not 5—because 5 minutes of 100% failure equals 1.4% of a 6-hour window, exceeding Row 2's 0.6% threshold and forcing the page to stay active until Row 2's 30-minute short window drains after recovery. That ~30-minute linger is operationally reasonable for a real 5-minute outage, but contradicts naive expectations of a 5-minute reset.

### Principle & Rule

- **Simulate Multi-Row Interactions Instead of Trusting Single-Row Intuition:** Test compound alerting rules across both severity sweeps and duration sweeps before deployment to expose exact-threshold handoffs, unpaged slow-burn gaps, and cross-row reset linger. *(When two OR-combined rows share an error stream, the slower row (6h/30m) governs both boundary handoffs (exact 1.44% -> 151 min) and post-recovery reset times (5-min outage -> 34 min) in ways single-row mental models miss.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Simulation script: `burn-rate-sim.py`, ~160 lines of NumPy (Python 3.12.10, NumPy 2.5.3, fixed random seed, ~6s runtime); Experiments E1–E5 map to traffic-floor table, budget chart, reset chart, real-outage detection times, and failure-floor table.
- Model mechanics: 1-minute buckets, Poisson draw for requests, binomial draw for failures, 1-minute evaluation of trailing ratio; empty window (0 requests) produces no value so condition is false. Compares MWMB, LONG, and TEN (10-min error ratio >= SLO threshold).
- Stated setup limits: independent coin-flip errors (real failures burst), constant traffic, no `for:` delay, no ticket rule, 99.9% SLO only.
- Budget spent before MWMB page at 1,000 req/s (1-min eval): 0.72%->5.02%, 1%->5.02%, 1.44%->5.03%, 2%->2.04%, 5%->2.08%, 10%->2.08%, 50%->2.31%, 100%->2.31%. Time to page: 100%->1 min, 10%->9 min, 2%->44 min.
- Edge cases: at exactly 1.44% (14.4x), 1h window sits at threshold rather than above it -> Row 1 never fires -> Row 2 catches it after 151 minutes (5% spent); under 0.6% (6x) never pages (0.5% for 1 day burns ~17% of monthly budget with no page).
- Total minutes page stayed on from start of full outage (1,000 req/s), MWMB vs LONG: 1m->5 vs 60; 2m->6 vs 61; 5m->34 vs 362; 10m->39 vs 367; 30m->59 vs 387; 60m->89 vs 417. At 5-min outage, 5 min of 100% failure = 1.4% of 6h (>0.6% Row 2 threshold), so 30m short window must drain (34 min total).

**What we infer for engineering:**
- Using strict inequality (`>`) vs. non-strict (`>=`) changes boundary handoff behavior right at 14.4× (1.44%), though in noisy real traffic exact constant error rates rarely sit precisely on the boundary.
- The 100% outage spending 2.31% instead of exactly 2.00% reflects discrete 1-minute evaluation quantization: at 1,000 req/s, one full minute of outage consumes `1 / (720 * 60 * 0.001) = 2.31%` of the 30-day error budget before the first evaluation tick fires.

*The compact NumPy simulation harness below is an original pedagogical snippet reproducing the trailing-window MWMB evaluation loop and reset-time check described by Lleg.*

### Worked Example (Original Created Example): Deterministic Burn-Rate Severity & Reset Simulator (NumPy Blueprint)

- **Scenario:** Before rolling out new SLO alerting rules, you want to verify both the maximum budget spent before paging and how long a 5-minute full outage keeps the alert firing.
- **Implementation:** Compute rolling sums over 1-minute buckets for 5m, 30m, 1h, and 6h windows, evaluate `(rate1h > 0.0144 & rate5m > 0.0144) | (rate6h > 0.006 & rate30m > 0.006)`, and inspect both first-fire budget burned and total firing minutes.

```text
import numpy as np

def rolling_ratio(errs, reqs, w):
    cs_e = np.cumsum(np.insert(errs, 0, 0))
    cs_r = np.cumsum(np.insert(reqs, 0, 0))
    win_e = cs_e[w:] - cs_e[:-w]
    win_r = cs_r[w:] - cs_r[:-w]
    ratio = np.zeros_like(win_e, dtype=float)
    mask = win_r > 0
    ratio[mask] = win_e[mask] / win_r[mask]
    return ratio  # empty windows stay 0.0 (condition False)

# 5-min full outage at 1,000 req/s (60,000 req/min) inside a 12-hour trace
reqs = np.full(720, 60_000)
errs = np.zeros(720)
errs[360:365] = 60_000  # 5-minute 100% outage starting at t=360

r5, r30 = rolling_ratio(errs, reqs, 5)[355:], rolling_ratio(errs, reqs, 30)[330:]
r60, r360 = rolling_ratio(errs, reqs, 60)[300:], rolling_ratio(errs, reqs, 360)
row1 = (r60 > 0.0144) & (r5 > 0.0144)
row2 = (r360 > 0.006) & (r30 > 0.006)
print('Total MWMB firing minutes for 5m outage:', int((row1 | row2).sum()))  # ~34 min
```

- **Outcome:** Confirms in milliseconds that Row 2 keeps the alert active for ~34 minutes after a 5-minute outage and lets teams test custom SLOs before shipping rules to Alertmanager.

### How to Apply Step by Step

1. Write a lightweight offline simulation (or replay against real 1-minute request/error logs) covering your exact SLO target and evaluation interval.
2. Run a severity sweep from `0.5 * (1 - SLO)` up to 100% error rate to confirm where Row 1 hands off to Row 2 and where paging stops entirely.
3. Verify that a slow-burn ticket rule covers the unpaged band below `6 * (1 - SLO)` (e.g., 0.5% error burning ~17% monthly budget per day).
4. Run a duration sweep (1m, 2m, 5m, 10m, 30m full outages) so on-call responders know that a 5-minute outage intentionally stays firing for ~34 minutes rather than assuming the alert is stuck.

- **Where to use:** Whenever onboarding a new SLO alerting policy, changing SLO targets (e.g., 99.9% → 99.95%), or adjusting evaluation intervals and window lengths.
- **When NOT to use:** Do not mistake synthetic constant-traffic, independent-error simulation numbers for exact production predictions when your real error stream is heavily bursty or diurnal.
- **Verification check:** Confirm your test harness reproduces both the bounded budget cap (~2% Row 1 / ~5% Row 2) and the unpaged slow-burn ticket handoff before enabling paging routes.

### Trade-Offs

- **Keep Row 2 (6h/30m) reset linger of 34 min after a 5-min outage vs. shorten the medium window?** A 34-minute firing duration after a 5-minute total outage ensures a human inspects a real incident that burned ~11% of a day's budget; shortening the window resets faster but weakens detection of medium-speed burns (6×–14.4×).
- **Synthetic Monte Carlo simulation vs. historical production log replay?** Synthetic NumPy simulations reveal exact mathematical guarantees and cliffs in ~6 seconds without needing months of data, while production replay is necessary to capture real burst clustering and diurnal traffic valleys.

### Common Mistakes & Anti-Patterns

- Assuming MWMB always resets in 5 minutes after any outage ends without accounting for Row 2's 30-minute short window.
- Relying exclusively on paging rows and assuming slow 0.3%–0.5% error leaks will eventually page before consuming a large chunk of the monthly budget.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirms PRAG's advice to test boundary conditions and invariants explicitly—revealing the 1.44% exact-threshold 151-min handoff and 34-min Row 2 linger.
- **[confirms] legacy-code** (working-with-feedback): Echoes Feathers' emphasis on fast, deterministic feedback loops: a 6-second fixed-seed simulation surfaces alerting bugs long before they wake engineers at 3 AM.

---

## 3. The Low-Traffic Floor: Why Precision Collapses Within a 10× Traffic Cliff

- **Original heading:** Where it breaks: the traffic floor
- **URL:** https://software-engineering-brain.vercel.app/articles/lleg-burn-rate-alert-low-traffic#low-traffic-precision-collapse

> **Plain idea:** On a 99.9% SLO, standard MWMB rules break abruptly across a 10× drop in traffic: at ≥0.1 req/s (~8,640/day) false pages are zero, whereas at ≤0.01 req/s (~864/day) a single failed request pushes both windows above 14.4×, paging once per error on a completely healthy service.

### Full Theory & Reasoning

The Google SRE Workbook warns in a single sentence that burn-rate alerting can cause problems for low-request-rate systems, illustrating with 10 requests per hour where a single failure equals a 10% error rate—a 1,000× burn on a 99.9% SLO. Lleg quantifies the exact boundary in Experiment E1 by running 24 simulated months per traffic level on a service whose true error rate is exactly 0.1% (meaning it is 100% on budget and should ideally produce zero pages).

The 24-month simulation table maps a razor-sharp precision cliff across six traffic tiers. At 0.003 req/s (260 req/day, 7 failed requests/month), MWMB paged 7.0 times/month (TEN: 7.0). At 0.01 req/s (864 req/day, 1 request every 100 seconds, 26 failed requests/month), MWMB paged 25.8 times/month (TEN: 25.7)—nearly one page for every single failed request. At 0.03 req/s (2,592 req/day, 78 failed requests/month), MWMB dropped to 9.2 pages/month (TEN: 76.6). By 0.1 req/s (8,640 req/day, 261 failed requests/month), MWMB hit 0.0 pages/month while TEN still fired 244.8 times/month. At 1 req/s (86,400 req/day, 2,585 failures/month), MWMB stayed at 0.0 vs. 1,380 TEN pages/month; at 100 req/s (8,640,000 req/day, 259,060 failures/month), MWMB stayed at 0.0 vs. 3,072 TEN pages/month. Thus TEN confirms the Workbook's low-precision verdict at every traffic scale, while MWMB transitions from one page per error to zero false pages inside a single 10× traffic factor (0.01 → 0.1 req/s).

The underlying cause is elementary discrete arithmetic. At 0.01 req/s, one trailing hour contains roughly 36 requests, and Row 1 fires when more than 1.44% fail. A single failure out of 36 requests is 2.8%—nearly double the threshold—and the 5-minute short window contains only ~3 requests (so 1 failure is ~33%), meaning both windows agree immediately on one unlucky error. At 0.03 req/s (~108 req/hour), breaching 1.44% requires 2 failures close together; by 0.1 req/s (~360 req/hour), it requires 6 failures inside an hour, which virtually never happens by chance at a true 0.1% rate. Crucially, Experiment E4 proves that recall does not fail at low traffic: during a 100% outage, MWMB still paged quickly with a median time of 4 minutes at 0.003 req/s, 2 minutes at 0.01 req/s, and 1 minute from 0.03 req/s upward. Detection remains fast; precision collapses because at low volume one normal error is statistically indistinguishable from a real outage.

### Principle & Rule

- **Verify Discrete Sample-Size Sufficiency Before Enabling Ratio Alerts:** Before enabling a burn-rate rule, compute `k = ceil(hourly_requests * burn_rate * (1 - SLO))`: if `k <= 2` (roughly <2,600 req/day on a 99.9% SLO), expect false pages from normal budget-compliant errors; target `k >= 6` (~8,640 req/day on 99.9%) for clean MWMB precision. *(Integer quantization of small error counts (1 failure in 36 requests = 2.8% > 1.44%) makes ratio thresholds fire on single random errors regardless of how well the service meets its monthly SLO.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Google SRE Workbook warning: burn-rate approaches 'can cause problems for systems that receive a low rate of requests'; Workbook example: 10 req/hour -> 1 failure = 10% error rate = 1,000x burn on 99.9% SLO.
- 24-month simulation at exact 0.1% true error rate (on SLO): 0.003 req/s (260/day, 7 failed/mo) -> 7.0 MWMB, 7.0 TEN; 0.01 req/s (864/day, 26 failed/mo) -> 25.8 MWMB, 25.7 TEN; 0.03 req/s (2,592/day, 78 failed/mo) -> 9.2 MWMB, 76.6 TEN; 0.1 req/s (8,640/day, 261 failed/mo) -> 0.0 MWMB, 244.8 TEN; 1 req/s (86,400/day, 2,585 failed/mo) -> 0.0 MWMB, 1,380 TEN; 100 req/s (8,640,000/day, 259,060 failed/mo) -> 0.0 MWMB, 3,072 TEN.
- Arithmetic: at 0.01 req/s, 1 hour has ~36 requests (1/36 = 2.8% > 1.44%), 5m short window has ~3 requests -> 1 failure pages; at 0.03 req/s needs 2 close failures; at 0.1 req/s (~360 req/h) needs 6 failures.
- Sharp cliff: from 1 page per failure to nearly none within a 10x factor in traffic. TEN pages hundreds to thousands of times/month at every level (low precision).
- Real 100% outage recall stays fast: median detection time is 4 minutes at 0.003 req/s, 2 minutes at 0.01 req/s, and 1 minute from 0.03 req/s upward. Precision collapses, not detection.

**What we infer for engineering:**
- Even a service averaging 50,000 req/day overall can fall below the 0.01–0.03 req/s floor during overnight off-peak troughs (e.g., 3 AM local time), triggering false pages precisely when waking an engineer is most disruptive.
- Over-splitting a monolith into dozens of thinly used microservices directly pushes per-service traffic below the ~8,640 req/day observability floor, making standard SRE alerting unusable without alert re-aggregation.

*The traffic-floor pre-flight calculator below is an original utility applying Lleg's exact discrete-threshold arithmetic to arbitrary SLO targets and off-peak hourly rates.*

### Worked Example (Original Created Example): SLO Traffic-Floor & Off-Peak Precision Preflight Check

- **Scenario:** Your platform team is enabling a standard 99.9% MWMB burn-rate alert template across 12 API endpoints whose overnight minimum rates range from 0.005 req/s to 25 req/s.
- **Implementation:** For every endpoint, calculate the minimum integer failures `k` required to breach `14.4 * (1 - SLO)` during its quietest hour (`p05_hourly_reqs`). Flag any endpoint with `k <= 2` as unsafe for bare MWMB and `k < 6` as borderline.

```text
import math

def audit_mwmb_floor(endpoint, quiet_rps, slo=0.999, fast_burn=14.4):
    req_per_hour = quiet_rps * 3600
    err_thresh = fast_burn * (1.0 - slo)  # 0.0144 for 99.9%
    # Strict > threshold: smallest integer failures k with k / req_per_hour > err_thresh
    k = math.floor(req_per_hour * err_thresh) + 1
    status = 'UNSAFE (pages ~1/error)' if k <= 1 else ('NOISY (borderline)' if k < 6 else 'SAFE')
    return f'{endpoint:18s} | {quiet_rps:6.3f} rps ({req_per_hour:6.0f}/h) | k={k:2d} fails/h | {status}'

for ep, rps in [('billing-export', 0.003), ('webhook-retry', 0.01), ('auth-refresh', 0.03), ('checkout-api', 0.1), ('search-api', 1.0)]:
    print(audit_mwmb_floor(ep, rps))
# billing-export -> k=1 (UNSAFE), webhook-retry -> k=1 (UNSAFE), auth-refresh -> k=2 (NOISY), checkout-api -> k=6 (SAFE)
```

- **Outcome:** Identifies before rollout which exact endpoints sit below the ~8,640 req/day clean-precision floor so they are routed to grouped alerts, synthetic probes, or minimum-failure guards.

### How to Apply Step by Step

1. Measure both daily volume and off-peak (quietest-hour) request rate per service and per alerted endpoint—not just fleet-wide averages.
2. Compute how many failed requests in 1 hour are needed to exceed `fast_burn * (1 - SLO)` (`>1.44%` for 99.9%/30d).
3. Treat any target needing 1–2 failures/hour (≤~2,600 req/day on 99.9%) as incompatible with unguarded MWMB paging, and treat ≥6 failures/hour (~8,640 req/day) as the clean-precision floor.
4. Never substitute naive short-window threshold rules like TEN (10-minute error ratio ≥ SLO threshold), which generate hundreds to thousands of false pages/month across all traffic tiers.

- **Where to use:** SLO onboarding audits, Prometheus/Sloth template rollouts, microservice splits, and on-call alert-fatigue postmortems.
- **When NOT to use:** High-volume services staying comfortably above 1 req/s (~86,400 req/day) even during their deepest overnight troughs do not suffer from low-traffic precision collapse.
- **Verification check:** Compare monthly page counts against monthly failed requests on healthy low-traffic services: if `pages_per_month / failed_requests_per_month` approaches `1.0` while the service meets its SLO, you are below the traffic floor.

### Trade-Offs

- **Alert per individual endpoint vs. aggregate across a service tier?** Per-endpoint alerts pinpoint failures immediately on hot routes but push long-tail endpoints below 0.01–0.03 req/s where every single error pages; aggregating quiet endpoints restores statistical precision at the cost of coarser initial triage.
- **Keep a tight 99.9%/99.99% SLO on a low-traffic internal service vs. relax SLO?** Every extra 'nine' cuts the allowed error ratio by 10× and raises the clean-precision traffic floor by 10×; relaxing an artificially strict SLO lowers the traffic floor and aligns alert sensitivity with real business impact.

### Common Mistakes & Anti-Patterns

- Applying the exact same 99.9% MWMB paging template across every microservice and endpoint in an organization without checking quiet-hour request counts.
- Falling back to simple 10-minute SLO threshold alerts (TEN) when burn-rate rules feel complex—creating hundreds to thousands of false pages/month across all traffic levels.

### Knowledge Connections

- **[confirms] arch-hard-parts** (service-granularity): Confirms SAHP Ch. 7's granularity trade-offs: disintegrating services too finely fragments traffic below observability floors where standard SLO burn-rate alerts lose precision.
- **[confirms] philosophy-design** (decide-what-matters): Reinforces Ousterhout's focus on signal vs. noise: waking engineers 26 times/month for 26 budget-compliant errors trains teams to ignore pages.

---

## 4. Workbook System Remedies vs. an Alert-Only Minimum-Failure Floor

- **Original heading:** A cheap fix I tried, and its price
- **URL:** https://software-engineering-brain.vercel.app/articles/lleg-burn-rate-alert-low-traffic#minimum-failure-floor-and-remedies

> **Plain idea:** The Google SRE Workbook's four low-traffic fixes all require changing the system, so Lleg tested a pure alert-rule heuristic—requiring a minimum number of failures in the trailing hour—which wiped out false pages at 0.01 req/s (25.9 → 0.0/month) while adding 3 minutes to outage detection, at the hidden cost of missing tiny 1–2-request outages.

### Full Theory & Reasoning

Google's Site Reliability Workbook prescribes four remedies for low-traffic services: (1) generating synthetic traffic (probes/canaries) to push request volume above the statistical floor, (2) grouping several small services into a single aggregated alert, (3) configuring clients to retry with backoff so transient single errors do not register as user-facing failures, or (4) lowering the SLO target so the allowed error budget is wider. Notice what all four share: every one of them changes the system, its architecture, its client behavior, or its business contract.

As an experiment, Lleg evaluated a pure alerting-layer heuristic—explicitly flagged as the author's own heuristic and NOT a Workbook recommendation: require a minimum count of failed requests in the trailing 1-hour window before the page can fire (Experiment E5). At 0.01 req/s (exact 0.1% true error rate), requiring no floor produced 25.9 false pages/month with a 2-minute median time to page during a real 100% outage. Requiring at least 2 failures in 1 hour slashed false pages to 0.7/month with a 3-minute median outage page. Requiring at least 3 failures eliminated false pages completely (0.0/month) while extending real-outage median detection from 2 minutes to 5 minutes. Requiring 5 failures kept false pages at 0.0/month and pushed median detection to 8 minutes. At 0.03 req/s, no floor yielded 8.5 false pages/month (1-minute median outage detection), minimum 3 failures dropped false pages to 0.3/month (2-minute median), and minimum 5 failures reached 0.0/month (3-minute median).

At first glance, 'min 3 failures in 1 hour' at 0.01 req/s looks like a clean win: zero false pages in exchange for 3 extra minutes during a real outage. Yet Lleg highlights the hidden cost that the summary table cannot show: on a service that quiet (~36 requests/hour), a real outage might fail only 2 user requests before users give up trying, and a min-3 guard would stay completely silent. Therefore, a minimum-failure floor does not eliminate the fundamental information limit of low traffic—it explicitly converts meaningless pages into missed tiny incidents, leaving the engineering team to decide which failure mode hurts their users and on-call rotation more.

### Principle & Rule

- **Treat Alert-Only Failure Floors as Explicit Recall-vs-Precision Contracts:** Prefer Google SRE Workbook remedies (grouping, synthetic probes, client retries, or adjusted SLOs) when you need small-incident visibility; when you add a trailing-hour minimum-failure floor instead, document the exact minimum outage size (`N` failed requests) you are choosing not to page on. *(Low request volume imposes a hard statistical limit—no alerting formula can distinguish 1 unlucky request from a 1-request outage without either adding signal (probes/grouping) or accepting a minimum failure count.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Four Google SRE Workbook low-traffic remedies: (1) synthetic traffic, (2) grouping several small services into one alert, (3) making clients retry with backoff, (4) lowering the SLO — all change the system.
- Author's own alert-only heuristic (explicitly NOT proposed by the Workbook): require a minimum number of failures in the trailing 1-hour window before the page can fire.
- Experiment E5 results at 0.01 req/s (on SLO vs. 100% real outage median): none -> 25.9 pages/mo, 2 min; min 2 -> 0.7 pages/mo, 3 min; min 3 -> 0.0 pages/mo, 5 min; min 5 -> 0.0 pages/mo, 8 min.
- Experiment E5 results at 0.03 req/s: none -> 8.5 pages/mo, 1 min; min 3 -> 0.3 pages/mo, 2 min; min 5 -> 0.0 pages/mo, 3 min.
- Unseen cost: on a quiet service, a real outage might fail only 2 requests before users stop trying, and a min-3 floor stays silent—trading missed small incidents for fewer meaningless pages.

**What we infer for engineering:**
- A minimum-failure floor works best for low-traffic services where individual failures are low-consequence (e.g., an internal admin tool or asynchronous webhook consumer), whereas high-stakes low-volume endpoints (e.g., enterprise wire-transfer settlement or login) are better served by synthetic probes + dedicated health checks so even 1–2 user failures cannot go unnoticed.
- Pairing a minimum-failure paging floor (e.g., `>= 3` failures in 1h for paging) with a low-urgency ticket or Slack notification on 1–2 failures lets teams protect sleep without being completely blind to tiny outages.

*The PromQL alert guard below is an original creation implementing Lleg's trailing-1h minimum-failure floor alongside the standard MWMB rule and explicit incident-size annotation.*

### Worked Example (Original Created Example): MWMB Rule Hardened with a Trailing-1h Minimum-Failure Floor Guard

- **Scenario:** A quiet webhook-processing service handles ~0.01 req/s (~864 req/day) on a 99.9% SLO, cannot run synthetic write probes safely, and is waking on-call engineers ~26 times/month while meeting its SLO.
- **Implementation:** Add `and increase(http_requests_errors_total[1h]) >= 3` as a guard on the MWMB paging expression, document the accepted blind spot (<3 failed requests in 1h will not page) in the alert annotations, and route single failures to a non-paging dashboard/ticket.

```text
- alert: QuietWebhookHighBurnPage
  expr: |
    (
      (
        job:http_error_ratio:rate1h  > (14.4 * 0.001)
        and
        job:http_error_ratio:rate5m  > (14.4 * 0.001)
      )
      or
      (
        job:http_error_ratio:rate6h  > (6 * 0.001)
        and
        job:http_error_ratio:rate30m > (6 * 0.001)
      )
    )
    and
    increase(http_requests_errors_total{job="quiet-webhook"}[1h]) >= 3
  labels:
    severity: page
  annotations:
    summary: "Quiet webhook burning SLO (>=3 failures in 1h)"
    blind_spot: "By design, outages failing <=2 requests in 1h will not page; covered by async error log triage."
```

- **Outcome:** Cuts on-budget false pages from ~26/month to ~0/month while preserving ~5-minute median detection on sustained 100% outages and making the small-outage trade-off explicit.

### How to Apply Step by Step

1. First evaluate the four Google SRE Workbook remedies: can you group adjacent low-traffic endpoints, add safe synthetic probes, enable idempotent client retries with backoff, or lower an over-tight SLO?
2. If none of the system remedies fit, add a minimum-failure count floor on the trailing 1-hour window (`>= 3` at ~0.01 req/s or `>= 5` at ~0.03 req/s as calibrated against your real error stream).
3. Replay historical errors (and simulated 100% outages) to measure both the resulting false-page rate and the added median detection delay (e.g., 2 min → 5 min).
4. Explicitly document in the runbook and alert annotation that outages failing fewer than `N` requests will not page, and confirm stakeholders accept that risk.

- **Where to use:** Low-traffic services (~0.003–0.03 req/s on 99.9% SLO) where synthetic traffic is unsafe/unrepresentative, grouping hides ownership, and on-call precision is currently broken.
- **When NOT to use:** High-value, ultra-low-volume endpoints (e.g., single-shot financial settlements or critical control-plane switches) where even 1–2 failed user requests represent a severe incident requiring immediate human response.
- **Verification check:** Verify via replay that healthy months produce near-zero pages, sustained outages still fire within acceptable TTD, and the runbook explicitly records the `<N` failed-request blind spot.

### Trade-Offs

- **Synthetic traffic probes (Workbook) vs. alert-only minimum-failure floor (Lleg)?** Synthetic traffic detects outages even when zero real users arrive and preserves standard MWMB math, but only tests the probed happy path and adds infrastructure/side-effect risk; a failure floor changes zero production code but stays blind to outages that fail fewer than N real requests.
- **Lower failure floor (min=2) vs. stricter floor (min=3 or min=5)?** At 0.01 req/s, min=2 keeps median outage detection fast (3 min) with 0.7 false pages/month; min=3 reaches 0.0 false pages at 5 min median detection; min=5 pushes median detection to 8 min with no extra false-page gain on independent errors (though it may help if real errors arrive in small bursts).

### Common Mistakes & Anti-Patterns

- Adding a high minimum-failure floor (e.g., `>= 10`) to silence alerts without calculating how long a real outage takes to accumulate that many requests on a quiet service.
- Deploying synthetic health probes that hit a trivial `/healthz` endpoint instead of exercising the real dependency path, creating an illusion of SLO coverage while real user calls fail.

### Knowledge Connections

- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Demonstrates SAHP's core rule that there are no free fixes: every low-traffic remedy trades off either system complexity (probes/grouping/retries), contract strictness (lower SLO), or small-incident recall (failure floor).
- **[extends] fundamentos-arq** (analyzing-architecture-risk): Turns silent small-outage blind spots under minimum-failure guards into an explicit, quantifiable operational risk rather than an accidental alert-rule side effect.

---

## 5. Five Operational Pitfalls and Auditing Endpoint Traffic Heterogeneity

- **Original heading:** Trade-offs and pitfalls & Takeaways
- **URL:** https://software-engineering-brain.vercel.app/articles/lleg-burn-rate-alert-low-traffic#operational-caveats-and-endpoint-heterogeneity

> **Plain idea:** Simulated traffic floors are directional maps, not universal constants: budget caps are not time caps (2% error takes 44 minutes to fire), real failures cluster into bursts, changing SLO targets moves the floor, coarse evaluation intervals add detection lag, and mixed hot/quiet endpoints break uniform rule templates.

### Full Theory & Reasoning

Lleg deliberately enumerates five trade-offs and pitfalls that determine how simulation results translate to production systems. First, MWMB caps error budget spent, NOT wall-clock time to detect: a 100% outage and a 2% error rate both spend roughly 2% of monthly budget before paging, yet the 100% outage fires in 1 minute while the 2% error rate waits 44 minutes. If users notice and escalate a 2% checkout failure within 5 minutes, error budget is not the only clock that matters. Second, slow burns under 6× (below 0.6% on a 99.9% SLO) never page at all; they depend entirely on the 3-day/6-hour ticket row, which Lleg did not simulate and whose noise characteristics must be evaluated separately.

Third, the simulation models errors as independent coin flips, whereas real production failures arrive in correlated clusters and bursts (deploy regressions, upstream timeouts, retry storms, expired certificates). Clustered errors can push multiple failures into a single hour even at medium traffic or change false-page rates on quiet services—so teams must measure against their own historical error traces rather than trusting synthetic traffic thresholds verbatim. Fourth, the 14.4× and 6× multipliers and the ~900 / ~8,600 req/day thresholds are tied specifically to the 99.9% 30-day SLO example; changing the SLO target recalculates burn-rate thresholds and shifts the traffic floor accordingly. Fifth, the simulation evaluated rules every 1 minute; running a coarser evaluation interval (such as every 5 minutes) adds up to that full interval of delay to every single detection time reported.

Synthesizing all five experiments, Lleg highlights a practical fleet-wide takeaway that many platform teams overlook: because false pages disappear above roughly 8,600 requests/day (0.1 req/s) yet degrade to ~1 page per failed request below roughly 900 requests/day, you must audit your busiest-to-quietest endpoint ratio before rolling out a single burn-rate ruleset across an API or microservice fleet. Uniform alert templates routinely succeed on the top 10% of traffic while drowning on-call engineers in noise from the long tail of quiet endpoints.

### Principle & Rule

- **Calibrate Alerting Rules Against Real Error Clustering, User Clocks, and Endpoint Skew:** Treat simulated burn-rate thresholds as a starting diagnostic only: validate against your own clustered historical error stream, check busiest-to-quietest endpoint skew, enforce <=1-minute evaluation intervals for fast pages, and add time-bounded or ticket rules where budget clocks diverge from user pain. *(Real production systems violate every simplifying simulation assumption—bursty failures, heterogeneous endpoints, different SLOs, and impatient users—so uncalibrated copy-pasted rules inevitably misfire.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Pitfall 1: The cap is on budget, not time — 100% outage and 2% error both spend ~2% budget, but 2% takes 44 minutes to fire; if users notice in minutes, budget is not the only clock.
- Pitfall 2: Slow burns under 6x never page and need the ticket row; author did not simulate the ticket rule so its noise behavior is unmeasured.
- Pitfall 3: Simulation uses independent errors, whereas real failures cluster; measure your own error history before trusting the simulated traffic thresholds.
- Pitfall 4: Constants 14.4 and 6 come from the 99.9% example; other SLO targets recalculate burn rates from budget percentages and move the traffic floor.
- Pitfall 5: Evaluated once per minute; a coarser evaluation interval adds up to that much delay to every detection time.
- Takeaway on heterogeneity: false pages were gone above ~8,600 req/day (0.1 req/s) vs ~1 page per failed request under ~900 req/day, so check your busiest-to-quietest endpoint ratio before using one rule set for everything.

**What we infer for engineering:**
- Because clustered errors increase the probability of seeing 3+ failures in a single hour even when monthly error rate is 0.1%, a min-3 failure floor calibrated on independent coin flips may still produce residual false pages on bursty real traffic—making 30–90 days of historical replay mandatory before finalizing the floor.
- Tiering endpoints by volume (e.g., Tier A ≥0.1 req/s gets per-endpoint MWMB; Tier B <0.1 req/s gets grouped service-level MWMB or synthetic probes + failure floor) scales cleanly across large API catalogs.

*The tiered endpoint-alerting policy matrix below is an original blueprint translating Lleg's five pitfalls and busiest-to-quietest endpoint takeaway into a production governance standard.*

### Worked Example (Original Created Example): Tiered Endpoint Alerting Policy for Skewed API Traffic

- **Scenario:** An e-commerce API gateway serves 50 endpoints ranging from 120 req/s (`/catalog`) down to 0.004 req/s (`/tax-exemption-upload`) with a 1,000×–30,000× busiest-to-quietest skew.
- **Implementation:** Classify routes by quietest-hour traffic (p05) and user latency/impact clock before generating Prometheus rules via IaC, enforcing 1m evaluation intervals and historical-replay sign-off.

```text
ENDPOINT ALERTING TIERS (99.9% 30d SLO, eval_interval = 1m):
------------------------------------------------------------------------------
Tier 1 (p05 >= 0.1 req/s | >=8,640/day):  Per-endpoint standard MWMB (14.4x/6x)
                                          + 3d/6h 1x ticket row
                                          + fast symptom alert if 44m @ 2% is too slow

Tier 2 (0.01 - 0.1 req/s | 864-8,640/d):  Group sibling endpoints into domain SLO OR
                                          MWMB + replay-calibrated min_failures guard
                                          (verified on 60d real clustered error history)

Tier 3 (p05 < 0.01 req/s | <864/day):     NEVER bare per-endpoint MWMB.
                                          Use domain-level grouped SLO + synthetic
                                          canary probes (if critical) OR ticket-only.
```

- **Outcome:** Eliminates long-tail alert storms across the 50-endpoint gateway while preserving fast budget-capped paging on high-traffic routes and explicit coverage of quiet critical paths.

### How to Apply Step by Step

1. Measure the busiest-to-quietest endpoint traffic ratio across your service or API gateway using quiet-hour percentiles, not just peak or daily totals.
2. Replay candidate MWMB rules (including the 3d/6h 1× ticket row) over 30–90 days of real production metrics so correlated failure bursts are captured accurately.
3. Audit user-facing detection expectations: if waiting 44 minutes on a 2% error rate is unacceptable for a flagship flow, supplement burn-rate paging with a higher-sensitivity rule or tighter SLO.
4. Recalculate burn rates and traffic floors whenever changing SLO targets (e.g., 99.5% vs. 99.9% vs. 99.99%), and keep alert evaluation intervals at <=1 minute to avoid hidden detection lag.

- **Where to use:** Multi-endpoint API gateways, platform-wide SLO-as-code generators, SRE alert reviews, and observability migrations.
- **When NOT to use:** Single-endpoint high-volume pipelines with homogeneous steady traffic where no quiet long-tail routes exist.
- **Verification check:** Confirm every generated paging rule passes a 60-day historical replay with acceptable false-page rate, includes a ticket row for <6× burns, and runs at <=1-minute evaluation interval.

### Trade-Offs

- **Uniform platform SLO template vs. traffic-tiered alerting policies?** Uniform templates minimize configuration boilerplate initially, but once endpoint traffic spans >100×, quiet endpoints generate constant false pages that erode trust in the entire alerting platform.
- **1-minute evaluation interval vs. 5-minute evaluation interval to save TSDB query load?** Coarser evaluation intervals save monitoring CPU/cost, but directly add up to one full interval (up to 5 minutes) of blind delay to every single severe outage—doubling or quintupling detection latency on 100% outages.

### Common Mistakes & Anti-Patterns

- Copying 99.9% traffic-floor numbers (~900 and ~8,600 req/day) blindly onto a 99.99% or 99.5% SLO service without recalculating the discrete failure count.
- Assuming independent-error simulation results guarantee zero false pages in production without checking for bursty/clustered real errors.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (a-pragmatic-approach): Confirms PRAG's principle of questioning assumptions and measuring real context rather than treating canonical textbook recipes as universal laws.
- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Adds concrete 2026 operational guardrails to FSA2's governance guidance: reliability fitness functions must account for endpoint traffic skew, error clustering, and evaluation cadence.

---

## Diagrams & Visual Models

### Figure 1 (Two-Window Decision & Reset Dynamics) — MWMB Two-Window Paging Logic and the 5-Minute Outage 34-Minute Reset Tail

- **What it shows:** Top: the minute-by-minute OR-of-ANDs paging decision combining Row 1 (1h & 5m > 14.4x, 2% budget) and Row 2 (6h & 30m > 6x, 5% budget), with Row 3 (3d & 6h > 1x) routed to tickets. Bottom: simulated total firing time after 1-min and 5-min full outages comparing MWMB vs. LONG.
- **How to read:** Trace incoming 1-minute error ratios left to right through Row 1 and Row 2; both the long window ('damage matters') and 1/12 short window ('still happening') must fire for a row to page. Then compare the two outage timelines at the bottom to see why a 5-minute full outage crosses Row 2's 6h threshold (1.4% > 0.6%) and lingers for 34 minutes.
- **Key insight:** The short window cuts a 1-minute blip from 60 minutes down to 5 minutes, but any 5-minute full outage activates Row 2 (6h/30m) and keeps paging for 34 minutes until the 30-minute window drains.

```text
EVALUATED EVERY 1 MINUTE (99.9% / 30d SLO -> 0.1% error budget)

  [Row 1: Fast Burn (2% budget)]  1h > 1.44%  AND   5m > 1.44%  ---\
                                   (matters)       (still on)       |--> [ PAGE ON-CALL ]
  [Row 2: Med Burn  (5% budget)]  6h > 0.60%  AND  30m > 0.60%  ---/
  [Row 3: Slow Burn (ticket)   ]  3d > 0.10%  AND   6h > 0.10%  ------> [ OPEN TICKET  ]

POST-RECOVERY RESET DURATION (100% Outage @ 1,000 req/s):
  1-min blip  : MWMB [=====] 5m              vs. LONG [====================] 60m
  5-min outage: MWMB [=============] 34m*    vs. LONG [================================] 362m
                *5m failure = 1.4% of 6h (>0.6% Row 2) -> waits for 30m short window to drain
```

### Figure 2 (Low-Traffic Precision Cliff & Failure-Floor Trade-Off) — The 10× Low-Traffic Precision Cliff and Minimum-Failure Floor Trade-Off

- **What it shows:** Top: 24-month simulated MWMB false pages/month vs. monthly failed requests on a service operating right on its 99.9% SLO (0.1% error rate) from 0.003 to 100 req/s. Bottom: effect of Lleg's trailing-1h minimum-failure floor at 0.01 req/s on false pages vs. real-outage detection latency.
- **How to read:** Read top rows downward as traffic increases: compare failed requests/month against MWMB pages/month to see the sharp 10× drop between 0.01 req/s (25.8 pages for 26 errors) and 0.1 req/s (0.0 pages for 261 errors). Then read the bottom block to compare false-page elimination against added outage detection time.
- **Key insight:** Real-outage recall stays fast (1–4 min) at every traffic tier, but precision collapses from 0 false pages at ≥8,640 req/day to 1 page per error at ≤864 req/day because 1 error in ~36 hourly requests equals 2.8% (>1.44%).

```text
ON-SLO SERVICE (True Error Rate = 0.1% | 24 Simulated Months)
Traffic       Req/Day     Fails/Mo   MWMB Pages/Mo              Ratio   100% Outage Med.
----------------------------------------------------------------------------------------
0.003 req/s       260            7 | #######  7.0               1.00/err   4 min
0.01  req/s       864           26 | ######################### 25.8  0.99/err   2 min  <-- 1/36 = 2.8% > 1.44%
0.03  req/s     2,592           78 | #########  9.2             0.12/err   1 min  <-- needs 2 close fails
0.1   req/s     8,640          261 | .  0.0                     0.00/err   1 min  <-- needs 6 fails/1h (SAFE)
1.0   req/s    86,400        2,585 | .  0.0                     0.00/err   1 min
100   req/s 8,640,000      259,060 | .  0.0                     0.00/err   1 min

ALERT-ONLY HEURISTIC @ 0.01 req/s (Min Failures in Trailing 1h):
  none  -> 25.9 false pages/mo | 2 min real outage med.
  min=2 ->  0.7 false pages/mo | 3 min real outage med.
  min=3 ->  0.0 false pages/mo | 5 min real outage med. (blind to <=2-req outages)
  min=5 ->  0.0 false pages/mo | 8 min real outage med. (blind to <=4-req outages)
```

## SLO Paging Strategies Compared Across High and Low Traffic (99.9% / 30d SLO)

| Dimension | TEN (10m >= 0.1% SLO) | LONG (1h/6h, No Short Window) | MWMB (Workbook 1h/5m + 6h/30m) | MWMB + Min-Failure Floor (e.g. >=3 in 1h) |
| --- | --- | --- | --- | --- |
| Budget loss cap at 1,000 req/s | Uncapped / fires immediately on tiny noise | Bounded (~2% Row 1 / ~5% Row 2) | Bounded (~2.04–2.31% Row 1 / ~5.02–5.03% Row 2) | Bounded (~2% / ~5% at high traffic; slightly higher at tiny traffic) |
| Alert duration after 1m / 5m full outage | Short, but overwhelmed by noise | 60 min (1m blip) / 362 min (5m outage) | 5 min (1m blip) / 34 min (5m outage via Row 2) | Same as MWMB once floor is met (5m / 34m at high traffic) |
| False pages/mo at 0.01 req/s (864/day, on SLO) | 25.7 pages/mo (~1 per error) | High (~1 per error + long reset tail) | 25.8 pages/mo (for 26 errors — precision collapses) | 0.0 pages/mo (at min=3) or 0.7/mo (at min=2) |
| False pages/mo at 0.1–100 req/s (on SLO) | 244.8 to 3,072 pages/mo (unusable precision) | 0.0 pages/mo (clean precision, bad reset) | 0.0 pages/mo (clean precision & fast reset) | 0.0 pages/mo (guard is non-binding at high volume) |
| 100% outage median TTD (0.01 req/s) & main blind spot | Fast, but drowned by chronic alert fatigue | ~2 min; alert outlives 1m blip by 1h and 5m outage by 6h | 2 min; precision unusable below ~900–2,600 req/day; misses <6x burns without ticket row | 5 min (at min=3); silent on small outages failing <=2 requests before users stop trying |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-10-22): Adds concrete 2026 quantitative thresholds to FSA2's governance of reliability fitness functions: standard Google SRE multi-window burn-rate alerts only achieve clean precision above ~8,640 req/day (0.1 req/s) on a 99.9% SLO and degrade to ~1 page per error below ~900 req/day, requiring endpoint traffic-skew audits before uniform rollout.
- **[CONFIRMS] arch-hard-parts#service-granularity** (2026-10-22): Confirms SAHP's warning about over-fragmented microservice granularity from an observability angle: splitting traffic across too many tiny services drops per-service volume below the ~900–8,640 req/day floor where ratio-based SLO paging loses statistical precision and forces teams to re-aggregate alerts or inject synthetic traffic.
- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-10-22): Confirms PRAG's discipline of testing assumptions and boundary cases against small simulations instead of copying industry defaults blindly—surfacing the 151-minute exact-1.44% handoff, 34-minute reset linger on 5-minute outages, 17%/day silent slow burns below 6×, and the 10× low-traffic precision cliff.
- **[CONFIRMS] philosophy-design#decide-what-matters** (2026-10-22): Confirms Ousterhout's principle of separating signal from noise: waking engineers 26 times/month for 26 budget-compliant errors destroys on-call signal, while explicit traffic-floor tiering or documented minimum-failure guards focus human attention on real incidents.
