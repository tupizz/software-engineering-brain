# Reference Article Sections for `ai-delivery-bottleneck-audit`

- Original source: https://www.nber.org/papers/w35275

## 2. Three Generations of AI Coding Tools and Matched One-Year-Lag Identification

- **Original heading:** Three generations of AI coding tools
- **URL:** https://software-engineering-brain.vercel.app/articles/nber-writing-code-vs-shipping-code-ai#three-generations-and-event-study-design

> **Plain idea:** The authors track three distinct waves of AI coding tools—autocomplete, local sync agents, and remote async agents—across 100k to 500k GitHub developers using a clever causal trick: matching each adopter to a near-identical developer from exactly one year earlier so 'quiet AI adopters' cannot contaminate the control group.

### Full Theory & Reasoning

Software engineering is unique because it has already cycled through three distinct, widely adopted generations of AI tools in half a decade: (1) Autocomplete (available since 2021, exemplified by GitHub Copilot at launch), which suggests inline code completions as the developer types; (2) Synchronous / interactive coding agents (exemplified by Claude Code running locally), which write, edit, and run code alongside the developer in real time; and (3) Asynchronous / autonomous coding agents (exemplified by GitHub's Coding Agent and OpenAI's Codex running remotely), which execute assigned tasks autonomously without continuous developer oversight. While autocomplete has been available since 2021, the authors note that capable agentic coding tools (sync and async agents, for which the source does not split out separate individual launch dates) have only been widely available since 2025. Because teams adopt newer generations alongside earlier ones, the paper measures cumulative productivity effects across the tool stack.

To trace whether coding gains actually reach users, the authors define an explicit five-stage software production hierarchy in the text: Lines of Code -> Commits -> Pull Requests (bundles of changes submitted for review and integration) -> Projects -> Shipped Releases (and in Figure 1 they additionally plot Files Touched between Lines of Code and Commits, giving six plotted layers: Lines of Code, Files Touched, Commits, Pull Requests, Repos Touched / Projects, and Releases). They merge public GitHub developer histories with internal usage records from Microsoft (which owns GitHub). The June 2026 CEPR/VoxEU column (summarizing the May 28, 2026 initial NBER working paper) analyzes more than 100,000 GitHub developers, while the expanded September 2026 NBER Working Paper 35275 revision scales the panel to more than 500,000 GitHub developers. For some tools, adoption is observed directly via subscription records; for others, it is detected through publicly visible GitHub traces (for example, Claude Code leaves recognizable footprints in commit histories).

Measuring causal AI impact in observational developer data carries a notorious trap: comparing visible adopters against contemporaneous 'non-adopters' fails because many nominal non-adopters are quietly using other AI tools that leave no trace. Demirer, Musolff, and Yang solve this with a matched event-study design: each adopter is paired with a control developer exhibiting near-identical prior activity exactly one year earlier (when the newer tool generation did not yet exist or had minimal diffusion). They validate the causal interpretation via three independent checks: placebo tests using non-AI tools, flat pre-adoption trends between treated and matched controls, and close agreement between their autocomplete estimate and the randomized field-experimental estimate of Cui et al. (2026) for the exact same tool in the same period. For full provenance transparency, the NBER record notes partial funding from Wharton's Mack Institute for Innovation Management and the Chicago AI Incubator, and discloses that Mert Demirer and Leon Musolff previously held postdoctoral positions at Microsoft and work as paid research consultants for Microsoft.

### Principle & Rule

- **Defeat Quiet-Adopter Contamination with Lagged Matched Controls:** When evaluating AI developer tools without clean randomization, match adopters against peers with identical baseline activity from a pre-tool historical window and validate with flat pre-trends and non-AI placebos. *(Unobserved 'shadow AI' usage biases contemporaneous non-adopter comparisons downward and confounds tool attribution across generations.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Defines three generations: autocomplete (available since 2021, e.g. GitHub Copilot at launch), sync agents (real-time alongside developer, e.g. Claude Code run locally), and async agents (autonomous without oversight, e.g. GitHub's Coding Agent, OpenAI's Codex run remotely); notes capable agentic tools have only been widely available since 2025 (without splitting separate individual launch dates for sync vs. async agents).
- Defines an explicit five-stage software production hierarchy in the text—lines of code -> commits -> pull requests (bundles of changes submitted for review and integration) -> projects -> shipped releases—and additionally plots Files Touched between Lines of Code and Commits in Figure 1 (six plotted layers).
- Sample: >100,000 GitHub developers + Microsoft internal usage records in the June 21, 2026 VoxEU column (May 28, 2026 draft), expanded to >500,000 GitHub developers in the September 2026 NBER Working Paper 35275 revision.
- Adoption measured via direct subscription data for some tools and public GitHub commit traces (e.g., Claude Code footprints) for others.
- Matched event-study compares each adopter to a control developer with near-identical activity exactly one year earlier, validated by non-AI placebo tests, flat pre-trends, and agreement with Cui et al. (2026).
- Disclosures: partially funded by Mack Institute for Innovation Management at Wharton and Chicago AI Incubator; Demirer and Musolff previously held postdocs at Microsoft and work as paid research consultants for Microsoft.

**What we infer for engineering:**
- Internal engineering teams rolling out Claude Code, Cursor, or Codex face the exact same 'quiet adopter' problem—developers often use personal accounts or unlogged CLI tools, making naive 'licensed vs. unlicensed' comparisons unreliable.
- Because public GitHub commit footprints capture only explicitly tagged or self-identifying agent usage, observational telemetry systematically undercounts total AI adoption even while cleanly identifying treated adopters.

*The SQL cohort-matching blueprint below is an original implementation illustrating how an engineering analytics team can apply a one-year-lag matched event study internally.*

### Worked Example (Original Created Example): Internal Matched One-Year-Lag Event Study for AI Tool Rollouts

- **Scenario:** A 400-engineer company rolls out synchronous coding agents to half the org, but suspects many 'control' engineers already use personal AI tools quietly.
- **Implementation:** Match each adopter at rollout month `t0` against historical developer-months from `t0 - 12 months` with matching pre-window commits, PRs, and releases, verify flat pre-trends over `[t0-3, t0-1]`, and run a placebo check on a non-AI workflow change (e.g., IDE theme or linter upgrade).

```text
-- Matched 1-year-lag control pairing (avoids contemporaneous shadow-AI bias)
WITH adopter_pre AS (
  SELECT dev_id, adopt_month,
         AVG(commits) AS base_commits, AVG(prs_merged) AS base_prs, AVG(releases) AS base_rel
  FROM dev_monthly_metrics
  WHERE month BETWEEN adopt_month - INTERVAL '3 months' AND adopt_month - INTERVAL '1 month'
  GROUP BY 1, 2
),
lagged_pool AS (
  SELECT dev_id AS ctrl_id, ref_month,
         AVG(commits) AS base_commits, AVG(prs_merged) AS base_prs, AVG(releases) AS base_rel
  FROM dev_monthly_metrics_hist
  WHERE month BETWEEN ref_month - INTERVAL '3 months' AND ref_month - INTERVAL '1 month'
  GROUP BY 1, 2
)
SELECT a.dev_id, p.ctrl_id, a.adopt_month
FROM adopter_pre a
JOIN lagged_pool p
  ON p.ref_month = a.adopt_month - INTERVAL '12 months'
 AND ABS(a.base_commits - p.base_commits) <= 0.1 * GREATEST(a.base_commits, 1)
 AND ABS(a.base_prs     - p.base_prs)     <= 0.1 * GREATEST(a.base_prs, 1);
```

- **Outcome:** Produces an uncontaminated baseline across all six hierarchy metrics while exposing whether pre-adoption trends were genuinely flat before claiming causal AI impact.

### How to Apply Step by Step

1. Classify your organization's AI tooling explicitly into generations (autocomplete, local sync agents, remote async agents) rather than lumping all AI spend together.
2. Instrument all six production-hierarchy stages—lines of code, files touched, commits, pull requests, repositories/projects, and shipped releases—in one unified schema.
3. Evaluate rollout lift using one-year-lag matched controls (or randomized phased rollouts) plus flat pre-trend and non-AI placebo checks.

- **Where to use:** Measuring organizational productivity effects when transitioning from autocomplete to synchronous and asynchronous coding agents.
- **When NOT to use:** Tiny teams (<20 engineers) undergoing simultaneous product pivots or re-orgs where one-year-earlier baselines reflect a completely different codebase and release cadence.
- **Verification check:** Plot treated vs. lagged-control metrics for the 3–6 months prior to tool adoption and confirm pre-trends are statistically flat and non-AI placebo events yield ~0% lift.

### Trade-Offs

- **One-year-lag matched controls vs. contemporaneous non-adopter controls?** Lagged controls eliminate contamination from unmeasured contemporaneous AI users, at the trade-off of requiring seasonality and macro-year adjustments if company-wide release policies changed between years.
- **Track cumulative multi-generation effects vs. isolate each tool in a vacuum?** Because real developers layer sync and async agents on top of autocomplete, cumulative stack measurement reflects real-world workflows—though standalone sync-agent cuts remain useful for marginal license ROI.

### Common Mistakes & Anti-Patterns

- Comparing 'developers who signed up for Copilot/Claude Code' against 'everyone else' without checking whether 'everyone else' is using untracked AI tools.
- Evaluating an async coding agent solely on commit velocity while omitting PR merge rates and production release counts.

### Knowledge Connections

- **[extends] ai-engineering** (evaluation-methodology): Extends AIE's evaluation methodology into quasi-experimental organizational measurement with matched lagged controls, placebo checks, and pre-trend validation.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirms that objective multi-layer telemetry is required to govern engineering claims rather than relying on anecdotal speed impressions.

---

## 3. Steep Attenuation Across the Production Hierarchy and the 0.23 Elasticity Ceiling

- **Original heading:** Task-level gains grow with each generation & Writing code versus shipping code
- **URL:** https://software-engineering-brain.vercel.app/articles/nber-writing-code-vs-shipping-code-ai#hierarchy-attenuation-and-human-bottlenecks

> **Plain idea:** Each generation of AI coding tools multiplies raw coding output—up to 17.3× more lines of code and 180%–240% more commits—yet those gains collapse to +50%–80% more projects and only +30% more shipped releases because human reviewing, integrating, testing, and releasing are strong complements (elasticity 0.23).

### Full Theory & Reasoning

At the coding-activity layer, every successive tool generation delivers dramatically larger gains than its predecessor, and effects expand over time in step with major model releases. In the June 2026 VoxEU column (initial May 2026 draft, >100,000 developers), cumulative commit output rises by roughly 40% after adopting autocomplete, climbs to roughly 140% when adding synchronous agents, and reaches roughly 180% (2.8×, 'roughly triples') when adding asynchronous agents. In the expanded September 2026 NBER Working Paper 35275 revision (>500,000 developers), cumulative commit effects are estimated at 30% for autocomplete, 180% for interactive coding agents, and 240% for autonomous coding agents. Across the developer distribution, percentage gains are larger for less active developers while remaining substantial at every activity level.

The study's headline empirical finding is how sharply these gains attenuate as work ascends the software production hierarchy (defined in the prose as five stages—lines of code -> commits -> pull requests -> projects -> shipped releases—with Figure 1 additionally plotting Files Touched as an intermediate layer). On Figure 1 (cumulative effects of adopting all three generations), the average percentage change drops monotonically across all six plotted layers: **17.3× Lines of Code** (~+1,630%) -> **3.9× Files Touched** (~+290%) -> **2.8× Commits** (~+180%) -> **2.5× Pull Requests** (~+150%) -> **1.5× Repos Touched / Projects** (~+50%) -> **1.3× Releases** (~+30%). In the September 2026 NBER revision, the same steep funnel holds: the **240%** cumulative commit effect falls to **80%** for the number of projects and to **30%** for actual releases. Even looking at synchronous agents alone, a **more than sevenfold (>7×)** surge in lines of code shrinks to a **65%** increase in pull requests and just a **20%** increase in shipped releases. Notably, Figure 1 shows that adding async agents on top of sync agents lifts lines of code, files, commits, and PRs substantially while barely moving the Releases bar (~30% for both `+ Sync Agent` and `+ Async Agent`, with overlapping confidence intervals).

To explain this collapse mathematically, the authors calibrate a multi-stage weak-link production model in which each stage's output must be combined with human effort at the next stage: AI-written code still requires human expertise and judgment to review, integrate, test, and release (Acemoglu et al. 2023). Calibrating the model to the empirical attenuation curve yields an estimated **elasticity of substitution of 0.23** between AI and human effort—well below 1, signaling strong complementarity. Under strong complementarity, even unbounded automation of code generation yields strictly bounded gains in shipped software because the binding constraint shifts decisively from writing code to reviewing, integrating, testing, and releasing it.

### Principle & Rule

- **Attenuation Ratio Exposes the True Delivery Bottleneck:** Track stage-to-stage pass-through ratios (LOC -> Commits -> PRs -> Projects -> Releases) whenever upgrading AI coding generations; whenever upper-stage lift flattens while lower-stage volume surges, stop optimizing code generation and invest in downstream human bottlenecks. *(With an AI–human elasticity of substitution around 0.23, extra generated code amplifies review, integration, and testing load faster than it increases shipped releases.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Sep 2026 NBER revision (>500k devs): cumulative commit gains = 30% (autocomplete), 180% (interactive coding agents), 240% (autonomous coding agents); 240% commits attenuates to 80% projects and 30% actual releases; estimated elasticity of substitution between AI and human effort = 0.23.
- Jun 2026 VoxEU column (>100k devs): cumulative commit gains = ~40% (autocomplete), ~140% (+ sync agents), ~180% (+ async agents); ~50% more projects and ~30% more releases.
- Figure 1 cumulative multipliers (all 3 generations): 17.3× Lines of Code, 3.9× Files Touched, 2.8× Commits, 2.5× Pull Requests, 1.5× Repos Touched, 1.3× Releases.
- Sync agents alone: >7× increase in lines of code -> 65% increase in pull requests -> only 20% increase in releases.
- Heterogeneity & dynamics: gains are larger for less active developers (yet substantial across the whole activity distribution) and grow over time with major model releases.
- Downstream human stages driving strong complementarity: reviewing, integrating, testing, and releasing code (citing Acemoglu et al. 2023).

**What we infer for engineering:**
- The 17.3× LOC vs. 2.5× PRs ratio implies average PR diff size grows dramatically under coding agents—directly explaining why human reviewers become the dominant chokepoint unless teams enforce small-PR norms and automated pre-review gates.
- The flat marginal release lift from `+ Sync Agent` to `+ Async Agent` on Figure 1 suggests remote autonomous agents cannot unlock additional release throughput without autonomous verification harnesses and merge-queue automation.

*The funnel attenuation telemetry script below is an original engineering artifact for computing stage-by-stage AI pass-through efficiency inside a CI/Git warehouse.*

### Worked Example (Original Created Example): Computing Hierarchy Attenuation Ratios in Engineering Analytics

- **Scenario:** After adopting local sync agents and remote async coding agents, a platform team wants to pinpoint exactly which delivery stage is absorbing the extra code volume.
- **Implementation:** Compute post/pre multipliers for all six hierarchy layers, flag any stage drop >50% as a primary choke point, and compute LOC-per-PR bloat alongside PR-to-Release conversion.

```text
def audit_ai_attenuation(pre: dict, post: dict) -> dict:
    stages = ["loc", "files_touched", "commits", "prs_merged", "projects", "releases"]
    mult = {s: round(post[s] / max(pre[s], 1), 2) for s in stages}
    loc_per_pr_ratio = round(mult["loc"] / max(mult["prs_merged"], 0.01), 2)
    # NBER benchmark reference: 17.3x LOC -> 2.5x PRs -> 1.3x Releases (sigma = 0.23)
    chokepoints = [
        f"{stages[i]}->{stages[i+1]} ({mult[stages[i]]}x -> {mult[stages[i+1]]}x)"
        for i in range(len(stages) - 1)
        if mult[stages[i+1]] / max(mult[stages[i]], 0.01) < 0.65
    ]
    return {
        "multipliers": mult,
        "pr_diff_bloat_factor": loc_per_pr_ratio,
        "detected_chokepoints": chokepoints,
        "pass_through_to_release": round(mult["releases"] / max(mult["commits"], 0.01), 2),
    }
```

- **Outcome:** Makes PR diff bloat (e.g., 6.9× more LOC per PR) and commit-to-release attenuation explicit so platform engineers target the exact saturated stage rather than buying another coding agent.

### How to Apply Step by Step

1. Publish a 6-stage AI delivery funnel (LOC, files touched, commits, merged PRs, active projects, shipped releases) on a shared engineering dashboard.
2. Monitor PR diff size (LOC/PR), PR review wait time, and CI failure/retry rates alongside AI coding adoption.
3. Cap PR size and automate deterministic checks (typechecking, linting, contract/integration tests, AI pre-review triage) before expanding asynchronous agent usage.
4. Compare junior/less-active vs. senior/high-activity cohort gains separately—remembering that percentage gains are largest for less active developers who still rely on senior reviewers.

- **Where to use:** Any engineering org transitioning from autocomplete to sync or async coding agents, especially when senior engineers report drowning in AI-generated PR reviews.
- **When NOT to use:** Do not use raw developer-level LOC, commit, or token counts for individual performance reviews—this directly triggers Goodhart's Law and worsens downstream review bottlenecks.
- **Verification check:** Confirm that investments in review/testing automation increase the PR-to-Release pass-through ratio and shrink median review wait time rather than merely growing commit volume.

### Trade-Offs

- **Deploy remote async coding agents broadly vs. harden CI and review automation first?** Figure 1 shows async agents push commits (2.8×) and PRs (2.5×) higher than sync agents while leaving releases essentially flat (~1.3×). Hardening review and CI first prevents flooding humans with unmergeable diffs.
- **Celebrate larger percentage gains among less active developers vs. guard senior reviewer bandwidth?** AI acts as a powerful equalizer for less active developers, broadening participation—but unless review capacity scales alongside, senior maintainers absorb an asymmetric verification tax.

### Common Mistakes & Anti-Patterns

- Rewarding engineers or teams by token spend, AI lines of code, or commit count (creating massive 17× code churn that clogs human review).
- Assuming that adding autonomous async agents will linearly stack release velocity on top of sync agents when downstream QA and release gates are unchanged.

### Knowledge Connections

- **[updates] legacy-code** (working-with-feedback): Updates Feathers' feedback-loop thesis: when AI multiplies raw code output by 17.3×, slow manual verification becomes the binding weak link, making fast automated harnesses essential.
- **[confirms] philosophy-design** (working-code-isnt-enough): Confirms Ousterhout's warning that rapid tactical code output creates downstream comprehension and review drag that caps long-run shipping velocity.

---

## 4. Aggregate Supply Expansion vs. Flat Consumption Across Four Software Marketplaces

- **Original heading:** More apps, but no more usage
- **URL:** https://software-engineering-brain.vercel.app/articles/nber-writing-code-vs-shipping-code-ai#marketplace-supply-boom-vs-flat-usage

> **Plain idea:** Developer activity really is surging in aggregate—Claude Code alone accounts for over 5% of public GitHub commits by early 2026 and monthly new iOS apps roughly double—yet first-3-month user engagement per monthly cohort is flat or declining on every major app marketplace, with more apps failing to attract even a modest audience.

### Full Theory & Reasoning

To verify whether individual developer gains show up in aggregate ecosystems, the authors first inspect public GitHub totals. Both completed code changes (merged pull requests) and newly created projects (repositories) visibly accelerate starting in early 2025, coinciding with the rise of agent-authored commits. By early 2026, more than 5% of all public GitHub commits are attributable to a single tool—Claude Code—which the authors emphasize is strictly a lower bound on AI's true share because most AI coding tools leave no publicly visible trace.

Because GitHub activity remains a supply-side developer metric, the authors assemble monthly panels across four major consumer and developer software marketplaces—the Apple App Store, Google Play, the Chrome Web Store, and SourceForge—observing every app's entry date and early usage. Consistent with releases sitting at the top of the attenuated production hierarchy, supply expansion is moderate and uneven across platforms: monthly new iOS apps roughly double between early 2025 and April 2026—where the authors note the pattern is cleanest for iOS (Figure 2 left, jumping from a ~30k–50k/month pre-2025 baseline past 90k–100k+/month in the shaded Agentic Coding Era from February 2025 onward)—new Chrome Web Store extensions accelerate as well, Google Play breaks out of a years-long decline, while SourceForge shows little change.

The sharpest reality check appears on the demand side. Measuring total engagement accumulated by each monthly cohort of new apps during its first three months—proxied by total ratings in Figure 2 right for iOS, with the paper reporting analogous early-usage series for Google Play, the Chrome Web Store, and SourceForge (the VoxEU column does not name distinct proxy metrics for those other three marketplaces)—total usage is flat or declining on every single marketplace, while the share of newly launched apps failing to reach even a modest audience has risen. Flat aggregate usage rules out market-expansion effects, and the growing share of near-zero-usage apps also offers little support for a 'long-tail' niche-matching channel—an explicit contrast with Reimers and Waldfogel (2026), who do find a long-tail channel for AI-assisted books on Amazon. The authors note two interpretations that current data cannot yet separate: (1) lower marginal quality, because falling build costs allow weaker projects to clear the publication bar; or (2) a further downstream bottleneck beyond software production itself, because consumer attention and app discovery are scarce and do not automatically expand when supply doubles.

### Principle & Rule

- **Distribution and Product Quality Become the Post-Build Bottleneck:** Never declare victory on AI-accelerated product launches; gate product success on 90-day cohort retention, activation, and active usage because lower build costs flood marketplaces with low-adoption entrants. *(When everyone can ship software twice as fast, code production loses differentiation while quality bar, distribution, and scarce user attention dominate outcomes.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Aggregate GitHub merged PRs and new repositories accelerate from early 2025; by early 2026, >5% of public GitHub commits are attributable to Claude Code alone (a lower bound since most AI use leaves no visible trace).
- Monthly marketplace panels cover four platforms: Apple App Store, Google Play, Chrome Web Store, and SourceForge.
- Supply trends: monthly new iOS apps roughly double (early 2025 to April 2026; shaded Agentic Coding Era starts February 2025 in Figure 2; the authors note the pattern is cleanest for iOS), Chrome extensions accelerate, Google Play breaks a years-long decline, SourceForge shows little change.
- Usage trends: total first-3-month cohort engagement (proxied by total ratings in Figure 2 for iOS, with analogous series reported in the paper for Google Play, Chrome Web Store, and SourceForge) is flat or declining on every marketplace, and the share of new apps failing to reach even a modest audience has risen.
- Rules out market-expansion effects and finds little support for a 'long-tail' channel (contrasting with Reimers & Waldfogel 2026 for AI-assisted Amazon books).
- Two indistinguishable hypotheses: (1) lower marginal quality as entry costs fall, or (2) scarce consumer attention and discovery bottleneck beyond production.

**What we infer for engineering:**
- Inside enterprises, the exact same 'supply boom, flat usage' failure mode appears as internal tool sprawl and feature bloat—teams ship twice as many micro-features or dashboards while active weekly usage stays flat and maintenance debt compounds.
- Because AI commoditizes baseline software assembly, competitive advantage shifts upstream to user research/problem selection and downstream to polish, reliability, distribution, and onboarding.

*The 90-day cohort ship-value scorecard below is an original product-engineering template designed to catch supply-without-usage inflation.*

### Worked Example (Original Created Example): 90-Day Cohort Value Gate Against AI-Driven Feature Sprawl

- **Scenario:** A SaaS product org uses coding agents to double quarterly feature releases, but support load rises and retention does not improve.
- **Implementation:** Pair every monthly release cohort with a mandatory 90-day adoption audit (mirroring the NBER 3-month marketplace window): track total cohort active engagement AND the share of shipped features falling below a minimum adoption threshold, triggering sunset/consolidation when low-usage share rises.

```text
MONTHLY RELEASE COHORT HEALTH CHECK (90-Day Window)
Metric                              | Pre-Agent Baseline | Post-Agent Q1 | Action
------------------------------------+--------------------+---------------+---------------------------
New features / apps shipped         |  12 / quarter      |  25 (+108%)   | Supply doubled
Total 90-day active user actions    |  1.40M             |  1.38M (-1%)  | FLAT -> No market expansion
Share below modest-usage floor      |  25% (3/12)        |  60% (15/25)  | ALERT -> Quality/Discovery gap
------------------------------------+--------------------+---------------+---------------------------
Policy: Freeze net-new launches when >40% of cohort misses 90-day floor;
        reinvest capacity into onboarding, polish, discovery & sunsetting unused code.
```

- **Outcome:** Stops AI-accelerated supply from turning into unmaintained feature graveyard by forcing product and engineering teams to separate 'shipped' from 'adopted'.

### How to Apply Step by Step

1. Track a 90-day post-launch engagement cohort metric for every release wave rather than stopping measurement at deploy/App Store approval.
2. Measure the share of new apps, endpoints, or features failing to reach a modest usage floor—not just top-line release counts.
3. When supply rises while cohort usage stays flat, diagnose explicitly whether the cause is falling marginal quality or a user-discovery/onboarding bottleneck before shipping more.

- **Where to use:** Consumer app studios, SaaS product orgs, and internal platform teams seeing rapid growth in AI-generated launches, microservices, or dashboards.
- **When NOT to use:** Mandatory regulatory, security, or compliance releases where user engagement growth is not the objective.
- **Verification check:** Confirm that quarterly release reviews display both release count AND 90-day cohort adoption rate, with an explicit sunsetting or quality-bar trigger when low-usage share rises.

### Trade-Offs

- **Ship many rapid AI-built experiments vs. concentrate effort on fewer high-craft launches?** Cheap launches increase option value only when discovery and curation separate winners quickly; in crowded marketplaces with scarce user attention, flooding supply dilutes polish and raises failure rates.
- **Optimize for 'long-tail' niche software vs. deep engagement on core workflows?** Unlike AI-assisted books on Amazon (Reimers & Waldfogel 2026), app marketplaces show weak long-tail traction so far—meaning bespoke micro-apps need built-in distribution channels, not passive store listings.

### Common Mistakes & Anti-Patterns

- Counting doubled app or feature launches as customer value growth without checking 90-day cohort usage.
- Assuming software marketplaces automatically absorb infinite niche supply the way long-tail content catalogs sometimes do.

### Knowledge Connections

- **[extends] arch-hard-parts** (build-your-own-trade-off-analysis): Extends architectural trade-off analysis beyond internal build cost to include downstream maintenance debt and scarce user adoption when build costs drop.
- **[confirms] pragmatic-programmer** (before-the-project): Confirms PRAG's emphasis on validating real user problems before coding—making code cheaper only magnifies the waste of building things nobody uses.

---

## 5. Shifting Downstream Bottlenecks and the General-Purpose Technology J-Curve

- **Original heading:** Looking ahead
- **URL:** https://software-engineering-brain.vercel.app/articles/nber-writing-code-vs-shipping-code-ai#shifting-the-bottlenecks-and-measurement

> **Plain idea:** A +50%–80% rise in projects and +30% rise in shipped releases is already economically huge—even if far below the 180%–240% commit surge—and history shows general-purpose technologies unlock their full J-Curve payoff only once complementary tools shift the downstream bottlenecks: code review, automated integration/testing, and user discovery.

### Full Theory & Reasoning

The authors draw a balanced, rigorous conclusion for both macroeconomists and engineering leaders. First, task-level AI gains cannot be extrapolated naively to aggregate output when production stages are strong complements: in software—AI's most advanced real-world domain—a 180% (VoxEU) to 240% (NBER revision) jump in coding activity attenuates to a 30% gain in shipped releases and, so far, zero detectable gain in consumer usage. Any growth model or executive forecast that plugs raw task speedups (or token/commit volume) directly into output projections without adjusting for downstream bottlenecks will systematically overstate near-term impact.

Second, the authors explicitly warn against dismissing the attenuated gains as small. A 50% (VoxEU) to 80% (Sep 2026 NBER revision) increase in projects and a 30% increase in shipped releases represent a remarkable productivity effect for any workplace technology, even before showing up in marketplace consumption. Moreover, capable agentic coding tools have only been widely available since 2025, and the authors' event-study estimates rise steadily with each major model release—suggesting that final-output effects can still grow meaningfully as models mature and diffuse.

Third, the weak-link framework specifies the exact three margins organizations and toolmakers must watch and engineer next: (1) producing code that requires less human review—and maturing AI tools dedicated to code review; (2) automating integration and testing so verification scales alongside generation; and (3) improving consumer-side discovery and adoption. Echoing the historical pattern of general-purpose technologies documented in Brynjolfsson, Rock, and Syverson's (2021) Productivity J-Curve—where complementary intangible investments eventually reorganize workflows and shift bottlenecks—the authors update Solow's aphorism for 2026: until those downstream bottlenecks move, 'one can see the AI age everywhere in the code, but only partly in the output statistics.'

### Principle & Rule

- **Engineer Complementary Verification to Cross the Productivity J-Curve:** Treat +30% shipped releases as a strong early baseline—not the final ceiling—and allocate AI-era engineering capital across the three binding margins: review-light verifiable code, automated integration/testing, and user discovery. *(General-purpose technologies realize their largest aggregate payoff only after complementary processes and tooling dissolve the bottlenecks exposed by initial adoption.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Warns that extrapolating task-level gains (180% in VoxEU / 240% in NBER rev -> 30% releases -> no detectable usage gain) without adjusting for downstream bottlenecks overstates AI's near-term impact.
- Emphasizes that +50% (+80% in Sep rev) projects and +30% shipped releases are still economically meaningful for any workplace technology.
- Notes capable agentic tools have only been widely available since 2025, effects rise with each major model release, and providers are already targeting bottlenecks (e.g., AI code review tools).
- Identifies three margins to monitor: producing code needing less human review, automating integration and testing, and improving consumer discovery and adoption.
- Cites Brynjolfsson et al. (2021) Productivity J-Curve for general-purpose technologies and concludes: 'one can see the AI age everywhere in the code, but only partly in the output statistics.'

**What we infer for engineering:**
- High-performing engineering teams in 2026–2027 will differentiate not by which code-generation model they buy, but by how effectively they lower review burden (typed contracts, formal specs, AI pre-review) and automate end-to-end verification and deployment.
- Platform teams should explicitly budget 'J-Curve complementary intangibles'—test harness modernization, hermetic CI environments, canary rollouts, and telemetry—as part of every AI coding investment.

*The 3-margin AI engineering investment roadmap below is an original blueprint operationalizing Demirer, Musolff & Yang's closing margins inside an engineering organization.*

### Worked Example (Original Created Example): 3-Margin Complementary Investment Plan for Crossing the AI J-Curve

- **Scenario:** An engineering org already achieved +180% commit volume and +30% releases with coding agents, and wants to unlock the next tier of shipped impact without burning out reviewers.
- **Implementation:** Split annual AI-enablement engineering investment explicitly across the paper's three downstream margins rather than putting 100% into code-generation seat upgrades.

```text
AI ENGINEERING J-CURVE ALLOCATION (Post-Code-Gen Phase)
---------------------------------------------------------------------------
Margin 1: Lower Human Review Burden (35%)
  - Strict static types, architectural fitness functions & small-PR limits
  - AI pre-review triage (style, nullability, contract diffs) before human eyes
  - KPI: Median human review hours per merged PR (-40% target)

Margin 2: Automate Integration & Testing (40%)
  - Deterministic integration harnesses, hermetic test envs, merge queues
  - Automated canary verification + auto-rollback release pipelines
  - KPI: PR-to-Release pass-through ratio & flake-free CI time (<10 min)

Margin 3: User Discovery, Onboarding & Adoption (25%)
  - Instrumented 90-day cohort retention, in-product discovery & UX polish
  - Sunset budget for features below modest-usage floor
  - KPI: 90-day active user engagement per release cohort (+15% target)
```

- **Outcome:** Directly raises the effective AI–human substitutability in downstream stages, converting raw agent code output into higher release throughput and real user adoption.

### How to Apply Step by Step

1. Audit what fraction of your AI engineering budget currently funds code generation vs. review, automated testing, release pipelines, and user-adoption instrumentation.
2. Adopt strict machine-checkable invariants (types, schema contracts, automated test suites) so generated code requires less human cognitive effort to review.
3. Pair every AI coding rollout with explicit investment in merge queues, hermetic integration testing, and automated progressive delivery.
4. Track whether each model upgrade moves Releases and 90-day Active Usage—not just Commits—to confirm bottlenecks are actually shifting.

- **Where to use:** Multi-quarter engineering roadmaps, platform-team charters, and board-level AI productivity expectation setting.
- **When NOT to use:** Prematurely automating complex release pipelines for an unvalidated early-stage prototype that has not yet found a single active user.
- **Verification check:** Review quarterly metrics to confirm that human review queue time and CI integration failures decline while shipped releases and 90-day cohort engagement trend upward.

### Trade-Offs

- **Wait passively for smarter foundation models vs. build complementary verification infrastructure now?** Even though gains grow with each major model release, stronger models still collide with manual review, flaky tests, and slow release gates unless teams invest in complementary J-Curve infrastructure.
- **Relax human review rigor to unblock releases vs. automate verification to earn safe speed?** Rubber-stamping AI diffs temporarily boosts release count at the cost of outages, security defects, and lower marginal quality; automated testing, contracts, and AI pre-review preserve quality while lifting throughput.

### Common Mistakes & Anti-Patterns

- Declaring AI coding a failure because aggregate usage is flat—ignoring that +50%–80% projects and +30% releases are already historically large workplace gains still early in the J-Curve.
- Rubber-stamping human code reviews to force release counts upward instead of investing in machine-verifiable contracts and automated test suites.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (pragmatic-projects): Confirms PRAG's insistence on ruthless automation of testing, builds, and releases—the exact complementary investments required to cross the AI Productivity J-Curve.
- **[updates] ai-engineering** (rag-and-agents): Updates AIE's agent engineering outlook by showing that next-wave agent value shifts from coding generation to agentic code review, test automation, and release verification.

