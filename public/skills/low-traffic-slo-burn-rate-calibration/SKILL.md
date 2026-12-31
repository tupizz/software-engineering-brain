---
name: low-traffic-slo-burn-rate-calibration
description: "Use when designing, migrating, or auditing SLO multi-window multi-burn-rate (MWMB) paging alerts across services or API endpoints, or diagnosing false-page fatigue on healthy low-traffic services. Computes per-endpoint traffic floors and discrete failure counts, checks quiet-hour skew, validates slow-burn ticket coverage and reset times, and selects between Google SRE Workbook system remedies or a replay-calibrated minimum-failure floor."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "The Standard Burn-Rate Alert Pages Once Per Failed Request on a Low-Traffic Service (Lleg · Lleg, 2026-10-22)"
  source_sections: "Sec. 1: SLO Burn-Rate Arithmetic and the Two-Window Agreement Rule; Sec. 2: Empirical Verification: Bounded Budget Loss, Edge Cases, and 5-Min vs. 34-Min Resets; Sec. 3: The Low-Traffic Floor: Why Precision Collapses Within a 10× Traffic Cliff; Sec. 4: Workbook System Remedies vs. an Alert-Only Minimum-Failure Floor; Sec. 5: Five Operational Pitfalls and Auditing Endpoint Traffic Heterogeneity"
  domain: "systems-reliability"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/low-traffic-slo-burn-rate-calibration"
  raw_url: "https://software-engineering-brain.vercel.app/skills/low-traffic-slo-burn-rate-calibration/SKILL.md"
---

# Low-Traffic SLO Burn-Rate Alert Calibration & Endpoint Skew Audit

> Source: **The Standard Burn-Rate Alert Pages Once Per Failed Request on a Low-Traffic Service (Lleg · Lleg, 2026-10-22)** — Sec. 1: SLO Burn-Rate Arithmetic and the Two-Window Agreement Rule; Sec. 2: Empirical Verification: Bounded Budget Loss, Edge Cases, and 5-Min vs. 34-Min Resets; Sec. 3: The Low-Traffic Floor: Why Precision Collapses Within a 10× Traffic Cliff; Sec. 4: Workbook System Remedies vs. an Alert-Only Minimum-Failure Floor; Sec. 5: Five Operational Pitfalls and Auditing Endpoint Traffic Heterogeneity.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Never roll out bare multi-window burn-rate paging rules across endpoints without first verifying that quiet-hour traffic stays above the discrete-failure precision floor (~6 failures/hour required to breach fast burn, ~8,640 req/day on a 99.9% SLO).

## Workflow checklist

Progress:
- [ ] Step 1: Derive burn-rate thresholds explicitly from each service's SLO and measurement window (`budget_share * period_hours / long_window_hours`) instead of hardcoding 14.4×/6× from the 99.9%/30d example.
- [ ] Step 2: Measure both daily volume and quietest-hour (p05) request rate for every alerted service and endpoint, and inspect the busiest-to-quietest endpoint traffic ratio.
- [ ] Step 3: Compute `k = floor(quiet_hourly_reqs * fast_burn * (1 - SLO)) + 1`: flag targets with `k <= 2` (below ~2,600 req/day on 99.9%) as unsafe for bare MWMB paging and target `k >= 6` (~8,640 req/day) for clean precision.
- [ ] Step 4: Configure the slow-burn ticket row (e.g., 3d/6h at 1×) alongside the two paging rows so <6× leaks (e.g., 0.5% burning ~17% monthly budget/day) cannot go undetected, and keep evaluation intervals at <=1 minute.
- [ ] Step 5: For targets below the traffic floor, first evaluate Google SRE Workbook remedies (grouping small services, synthetic traffic probes, client retries with backoff, or lowering an over-tight SLO).
- [ ] Step 6: If system changes are infeasible, add a trailing-1h minimum-failure floor (e.g., `>= 3` at 0.01 req/s), replay it against 30–90 days of real clustered error history, and document the exact `<N`-failure outage blind spot and 34-minute Row-2 reset behavior in the runbook.

## Structural blueprint

```text
SLO Alerting Calibration Pipeline (eval_interval <= 1m):
  1. Inventory Services/Endpoints -> measure p05 quiet-hour RPS & max/min skew
  2. Compute discrete fast-burn trigger count: k = floor(quiet_req_h * burn * (1 - SLO)) + 1
  3. Route by Precision Tier:
     ├── k >= 6 (>=0.1 rps @ 99.9%) -> Bare MWMB (1h/5m @ 14.4x OR 6h/30m @ 6x) + 3d/6h 1x ticket
     ├── 2 <= k < 6                 -> Group sibling routes OR replay-tuned min_failures guard
     └── k <= 1 (<~900 req/d @99.9%)-> NEVER bare MWMB -> Group / Synthetic probes / Retries / Lower SLO
                                       OR explicit min_failures>=3 guard + documented <3-req blind spot
  4. Replay 30-90d real clustered error history + 1m/5m/100% synthetic outage injection
  5. Verify user-clock alignment (is 44m TTD at 2% error acceptable?) before enabling pager
```

## Gotchas & LLM anti-patterns

- Evaluating traffic volume only on peak or fleet-wide averages, hiding overnight off-peak valleys or quiet endpoints that sit below 0.01 req/s and page 1:1 per error.
- Trusting independent-error Monte Carlo thresholds without replaying against real production error logs where failures arrive in correlated bursts.
- Omitting the 3-day/6-hour 1× ticket row, allowing a 0.5% slow error leak on a 99.9% SLO to silently burn ~17% of the monthly budget every day with zero alerts.
- Assuming MWMB always clears in 5 minutes after recovery, surprising responders when a 5-minute full outage keeps Row 2 (6h/30m) firing for 34 minutes.
- Adding a high minimum-failure floor on a quiet, high-stakes endpoint without realizing a real outage that fails only 1–2 user requests will stay completely silent.
- Using a coarse 5-minute Prometheus evaluation interval or falling back to a naive 10-minute SLO threshold alert (TEN), either adding blind detection lag or flooding on-call with hundreds to thousands of false pages/month.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run a 30–90 day historical replay confirming near-zero false pages during SLO-compliant months, inject synthetic 1m/5m/100% outages verifying acceptable median TTD and expected Row-2 reset duration, confirm <6× slow burns trigger the ticket row, and confirm any minimum-failure floor blind spot is explicitly documented.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When asking an AI coding agent to generate Prometheus, Datadog, or Sloth SLO alert templates across a microservice repo, always instruct it to inspect quiet-hour traffic metrics per endpoint first and emit tiered policies—agents overwhelmingly copy-paste Google SRE Workbook 14.4×/6× defaults verbatim without checking the traffic floor or adding the slow-burn ticket row.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/lleg-burn-rate-alert-low-traffic#slo-burn-rate-and-mwmb-mechanics
- Interactive section: https://software-engineering-brain.vercel.app/articles/lleg-burn-rate-alert-low-traffic#simulation-budget-cap-and-reset-behavior
- Interactive section: https://software-engineering-brain.vercel.app/articles/lleg-burn-rate-alert-low-traffic#low-traffic-precision-collapse
- Interactive section: https://software-engineering-brain.vercel.app/articles/lleg-burn-rate-alert-low-traffic#minimum-failure-floor-and-remedies
- Interactive section: https://software-engineering-brain.vercel.app/articles/lleg-burn-rate-alert-low-traffic#operational-caveats-and-endpoint-heterogeneity
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/lleg-burn-rate-alert-low-traffic.md
- Original primary source: https://lleg.dev/posts/burn-rate-alert-pages-per-failed-request/
