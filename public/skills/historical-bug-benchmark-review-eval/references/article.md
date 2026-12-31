# Reference Article Sections for `historical-bug-benchmark-review-eval`

- Original source: https://cloud.google.com/blog/products/application-development/lessons-from-building-sashiko-an-agentic-code-review-system

## 3. Seven Months of Linux Production Telemetry: Adoption, CVEs, Fix-Rate Drop, and Signal-to-Noise Proof

- **Original heading:** What the data shows
- **URL:** https://software-engineering-brain.vercel.app/articles/google-sashiko-agentic-code-review#production-telemetry-and-signal-quality

> **Plain idea:** An automated reviewer only succeeds if maintainers trust it and its verdicts correlate with real post-merge defects. Across 241,000 Linux reviews, Sashiko was cited in 2,000+ commits and 528 CVEs, coincided with a 35% drop in 60-day fix rates (3.4% to 2.2%), and proved strong signal separation: clean reviews needed fixes 0.9% of the time vs. 7.6% for patches merged over critical warnings.

### Full Theory & Reasoning

The decisive test of an agentic code reviewer is not demo impressiveness but whether busy maintainers engage with its reports and whether those verdicts predict real software quality. Seven months of production data since March 2026 show Sashiko embedded directly into Linux's daily workflow: it has completed 241,000 patch reviews (~1,200+ reviews per day) across over 100 kernel mailing lists. Respecting maintainer autonomy, Sashiko emails review reports only to mailing lists whose maintainers explicitly opt in—and over 70 (75+ in the summary tally) kernel subsystem lists have already opted in. More than 1,500 kernel developers have replied directly to Sashiko reports on mailing lists, and their pushback on false alarms directly fed improvements back into prompts and the verification engine. LWN.net reported that Sashiko has become an important part of kernel development and was the top bug reporter of issues in the Linux 7.2 release cycle.

Measuring bug prevention directly is inherently hard because when Sashiko catches a bug in a proposed patch, the author fixes it in the next patch revision before merge—leaving zero trace in the git commit log—and many engineers also run Sashiko locally or inside private corporate instances. What IS directly countable are preexisting bugs that Sashiko uncovers as a byproduct while reviewing new changes: Sashiko is credited in over 2,000 mainline kernel commits and in over 500 (exact figure: 528) of 2026's official Linux kernel CVEs spanning drivers, core kernel code, networking, GPUs, memory management, and virtualization.

Mainline release quality also moved sharply in the right direction. Across the 18 kernel releases prior to Sashiko (Linux 6.2 through 6.19, covering 254,000 commits), an average of 3.4% of merged commits required a follow-up fix within 60 days. After Sashiko rolled out, that 60-day follow-up fix rate fell to 2.8% in Linux 7.1 and 2.2% in Linux 7.2—a 35% drop—while the 30-day fix rate fell from 2.3% to 1.4%. The authors explicitly add an intellectual-honesty caveat: it is too early for strong causal claims, and many confounding factors vary release to release, so Sashiko cannot be credited alone for the entire decline.

To directly separate true signal from noise independent of release-level confounders, Google tracked outcomes across 21,500 mainline commits grouped by Sashiko's verdict. If Sashiko's warnings were mostly noise, commits merged despite warnings would break no more often than clean passes. Instead, patches receiving a clean Sashiko review required a follow-up fix within 60 days only 0.9% of the time—less than one-third of the 3.4% historical baseline—whereas patches merged despite a critical Sashiko warning required a follow-up fix 7.6% of the time, an 8× higher risk (and still 6.3× higher even after adjusting for patch size). This empirical separation matches Linus Torvalds' early assessment on lore.kernel.org: 'As you say, Sashiko tends to be quite good. Even when it flags something unnecessarily and there's no actual problem, there's likely to be a reason for the question. And we've seen some truly stellar reports too. Things that are deep and subtle, and the AI is 100% correct. So anybody who thinks that all AI is slop is in denial about the current state.'

### Principle & Rule

- **Validate Reviewer Signal via Post-Merge Outcome Separation:** Measure automated code reviewers not by comment volume or thumbs-up clicks, but by opt-in maintainer retention and size-adjusted post-merge follow-up fix rates comparing clean passes against commits merged over critical warnings. *(Prevented pre-merge bugs leave no git trace and global release trends have confounders; comparing clean-pass vs. ignored-warning fix rates (controlling for patch size) directly proves whether warnings carry actionable predictive power.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- 7 months of production data (since March 2026): 241,000 patch reviews completed (~1,200+/day) across >100 kernel mailing lists; opt-in email policy with >70 (75+ in at-a-glance card) opted-in subsystem lists; >1,500 kernel developers replied on mailing lists, driving prompt and verifier improvements.
- LWN.net wrote Sashiko is an important part of kernel development and was the top bug reporter in the 7.2 release cycle.
- Pre-merge prevented bugs leave no git log trace (plus local/private corporate runs); preexisting bug citations: >2,000 mainline kernel commits and >500 (exact: 528) official 2026 Linux kernel CVEs across drivers, core kernel, networking, GPUs, memory management, and virtualization.
- Pre-Sashiko baseline across 18 releases (Linux 6.2–6.19, 254,000 commits): 3.4% 60-day follow-up fix rate -> fell to 2.8% (Linux 7.1) and 2.2% (Linux 7.2), a 35% drop; 30-day fix rate fell from 2.3% to 1.4%. Explicit caveat: too early for strong causal claims; other factors influence release-to-release numbers.
- Signal-vs-noise across 21,500 tracked mainline commits: clean Sashiko review = 0.9% 60-day fix rate (<1/3 of baseline); merged despite critical Sashiko warning = 7.6% — 8× higher risk (and 6.3× higher after adjusting for patch size).
- Linus Torvalds (on lore.kernel.org): praised Sashiko's 'truly stellar reports' that are 'deep and subtle, and the AI is 100% correct', noting even unnecessary flags usually have a reason for the question and calling 'all AI is slop' denial.

**What we infer for engineering:**
- Adjusting warning-vs-clean defect ratios for patch size (8× raw -> 6.3× size-adjusted) is an essential statistical hygiene check: larger diffs naturally attract both more review warnings AND more follow-up bug fixes, so unadjusted ratios overstate reviewer precision.
- Opt-in rollout per subsystem/team acts as an honest market signal for automated review tools: mandatory bot comments mask low precision behind compliance, whereas voluntary opt-in forces the tool to stay high-signal or lose adoption.

*The SQL/git post-merge telemetry query below is an original blueprint demonstrating how any engineering org can compute Sashiko-style clean-vs-warning fix rates adjusted for diff size.*

### Worked Example (Original Created Example): Computing Size-Adjusted 60-Day Follow-Up Fix Rates for an AI Reviewer

- **Scenario:** Your platform team runs an AI code reviewer on 50 internal repos and leadership asks whether its critical warnings actually predict production bugs or just complain about large PRs.
- **Implementation:** Join merged commits with reviewer verdict buckets (`clean` vs. `merged_over_critical`), link subsequent revert/fix commits (via `Fixes:` trailers or incident-linked PRs) within 30 and 60 days, and stratify or regress by diff-size bucket (LOC changed).

```text
WITH tracked AS (
  SELECT c.commit_sha, c.diff_loc_bucket, r.verdict,
         EXISTS (
           SELECT 1 FROM git_fixes f
           WHERE f.target_sha = c.commit_sha
             AND f.committed_at <= c.merged_at + INTERVAL '60 days'
         ) AS needed_fix_60d
  FROM merged_commits c
  JOIN ai_reviews r ON r.commit_sha = c.commit_sha
)
SELECT diff_loc_bucket, verdict,
       COUNT(*) AS commits,
       ROUND(100.0 * AVG(needed_fix_60d::int), 2) AS fix_rate_60d_pct
FROM tracked
GROUP BY diff_loc_bucket, verdict
ORDER BY diff_loc_bucket, verdict;
-- Goal: verify clean << baseline << merged_over_critical WITHIN every diff_loc_bucket
```

- **Outcome:** Proves objectively whether warnings reflect real defect risk rather than PR-size confounding, and exposes noisy rules when clean and warned cohorts converge.

### How to Apply Step by Step

1. Roll out automated review notifications strictly as opt-in per team or subsystem so adoption rate becomes an honest signal of maintainer trust.
2. Create a direct feedback loop where developer replies contesting false alarms are triaged weekly into prompt refinements and verifier proof rules.
3. Track post-merge follow-up fix rates (30-day and 60-day) via `Fixes:` tags, reverts, or bug-fix links across both historical baselines and reviewed cohorts.
4. Always stratify or control clean-vs-warning fix ratios by patch size so large-diff confounding cannot inflate perceived reviewer quality.

- **Where to use:** Any engineering organization operating AI code-review tools in CI, GitHub/GitLab PR workflows, or open-source mailing lists with git history linking fixes to prior commits.
- **When NOT to use:** Tiny repositories with too few commits (<500/quarter) to reach statistical significance on 60-day follow-up fix rates—rely on offline historical bug benchmarks there instead.
- **Verification check:** Confirm your telemetry dashboard reports both raw and patch-size-adjusted follow-up fix ratios between clean reviews and merged-over-warning commits, plus opt-in retention.

### Trade-Offs

- **Opt-in email/PR review rollout vs. mandatory org-wide enforcement?** Mandatory rollout maximizes immediate coverage but breeds maintainer resentment if early false-positive rates are high; opt-in grows more organically (75+ kernel lists) while keeping intense pressure on the review team to earn trust.
- **Measure prevented bugs directly vs. track post-merge follow-up fix rates?** Pre-merge fixes vanish from git history (and local/private runs are invisible), making direct counts incomplete; combining countable byproducts (CVEs/commits) with 30/60-day post-merge fix rates yields durable, game-resistant evidence.

### Common Mistakes & Anti-Patterns

- Claiming 100% causal credit for a release-to-release defect drop without controlling for confounding release factors or verifying clean-vs-warning separation.
- Reporting raw warning-vs-clean defect multiples without adjusting for patch size, which conflates 'this patch is huge' with 'this warning is accurate'.

### Knowledge Connections

- **[confirms] ai-engineering** (ai-architecture-user-feedback): Confirms AIE Ch. 10 on natural production user feedback loops: 1,500+ kernel developers pushing back on false alarms directly drove prompt and verifier accuracy gains.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Demonstrates an objective reliability fitness metric at scale (30/60-day post-merge fix rates across 254,000 baseline and 21,500 tracked commits) governing review quality.

---

## 4. Three Hard-Won Engineering Lessons, 'Sashiko for Sashiko', and the Transferable Trust-Layer Playbook

- **Original heading:** What we learned from building and running Sashiko
- **URL:** https://software-engineering-brain.vercel.app/articles/google-sashiko-agentic-code-review#benchmark-driven-lessons-and-trust-layer

> **Plain idea:** Google's three biggest takeaways are: evaluate every change against a benchmark of real historical human-missed bugs (Gemini 4 Carbon catches 75.8% of ~1,000 missed Linux bugs), never trust coding agents to review their own code (writing a working fix is only 5–10% of the job), and build trust through open community ownership—a language-agnostic playbook ready for GCC, LLVM, and Git.

### Full Theory & Reasoning

Lesson 1 — Benchmark-driven development beats intuition. While building Sashiko, the team tested many ideas that sounded completely reasonable on paper yet failed in practice, while several less obvious design choices worked surprisingly well. What kept development grounded was building an offline benchmark early on out of nearly 1,000 real Linux kernel bugs and running every major Sashiko change against it. Crucially, every single bug in that dataset was a real mistake that had passed human review by kernel experts, been merged into mainline Linux, and later required a fix commit. On this benchmark, Sashiko paired with the new Gemini 4 Carbon model (running at high thinking level) catches 75.8% of the bugs that expert human reviewers missed.

Lesson 2 — Coding agents are not great at reviewing their own code. Models are trained to reach a working solution within a limited token budget. Asking the authoring agent to self-review may suffice on small isolated tasks, but in real large codebases producing a functional solution is often just 5–10% of the total engineering work. The genuinely hard 90–95% is producing a change that works under every condition, integrates cleanly into surrounding subsystems, and introduces zero subtle regressions—work that is substantially more complex and demands extra dedicated effort. Just like human developers, coding agents benefit enormously from independent external code review, where a separate reviewer spots blind spots the original author missed even if the reviewer is no more experienced.

Lesson 3 — Open source and shared community ownership build trust. Operating completely open and transparent from day one allowed anyone to run Sashiko however they preferred—swapping in different models (including open-source and local models), customizing prompts, or adapting it to non-Linux projects. That openness drove real adoption and attracted over 100 contributors, including prominent kernel developers. Increasingly, engineers wire local Sashiko instances directly inside their coding-agent loops so proposed patches are checked against community review rules before a human maintainer ever sees them. Google dogfoods this exact pattern internally ('Sashiko for Sashiko'), running Sashiko locally and through a GitHub integration to review every change to Sashiko's own codebase and prompt pipeline.

Finally, the authors emphasize that the Linux kernel playbook generalizes far beyond C or kernel internals because Sashiko's core verification engine does not depend on C or kernel-specific rules. Any critical open-source or large-scale engineering project—such as GCC, LLVM, or Git—can replicate the same three-pillar agentic trust layer: (1) an open multi-stage verification pipeline, (2) community-owned domain guides, and (3) an evaluation benchmark mined from historically known issues and fixes. As Linus Torvalds summed it up on LKML: 'Now, I think the other side of AI - and this is where Sashiko comes in - is that it basically does end up being a tool that can then increase the trust in the patch. So AI giveth, and AI taketh away. But the basic issue shouldn't be AI per se, it should be that notion of "trust".'

### Principle & Rule

- **Close the Loop with Historical Benchmarks and Independent External Review:** Mine a historical benchmark of real human-missed bugs before tuning any review agent, wire the reviewer externally into coding-agent loops rather than trusting author self-review, and dogfood the reviewer on its own code and prompt changes. *(Historical missed bugs give an objective regression test for the reviewer itself, while independent external review breaks the author model's 5–10%-working-solution tunnel vision before patches ever consume human maintainer bandwidth.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Lesson 1: Benchmark-driven development beats intuition—many reasonable ideas failed while less obvious ones worked. Built an early benchmark of nearly 1,000 real Linux kernel bugs that had passed expert human review, merged into mainline, and later required fixes. With Gemini 4 Carbon (high thinking level), Sashiko catches 75.8% of these human-missed bugs.
- Lesson 2: Coding agents are not great at reviewing their own code—trained to produce a working solution within a limited token budget; in large codebases, a functional solution is often just 5–10% of the work (hard part: working all the time, well-integrated, zero subtle regressions). External review catches author blind spots even when reviewers are not more experienced.
- Lesson 3: Open source and shared community ownership build trust—supports different models (including open-source and local models), custom prompts, and non-Linux projects; attracted >100 contributors including prominent kernel developers.
- Engineers put local Sashiko instances into coding-agent loops before human maintainers see patches; Google runs 'Sashiko for Sashiko' locally and via GitHub integration on its own codebase and prompt pipeline.
- Core engine does not depend on C or kernel-specific rules; transferable playbook (open verification pipeline + community-owned domain guides + benchmark mined from historically known issues and fixes) applies to GCC, LLVM, or Git.
- Linus Torvalds (on LKML): 'AI giveth, and AI taketh away. But the basic issue shouldn't be AI per se, it should be that notion of "trust".' Links: sashiko.dev and GitHub.

**What we infer for engineering:**
- A historical missed-bug benchmark should also include a balanced clean-commit negative set (commits that stayed bug-free for >60 days) so tuning for higher recall (e.g., pushing past 75.8%) never silently degrades precision via false-alarm inflation.
- Wiring an external Sashiko-style reviewer directly into a coding agent's pre-PR loop shifts the cost of catching the hard 90–95% integration defects onto local/CI compute rather than scarce senior maintainer review cycles.

*The 3-pillar non-Linux adoption playbook below is an original blueprint adapting Sashiko's Linux kernel methodology to a large repository such as LLVM, Git, or an enterprise monorepo.*

### Worked Example (Original Created Example): Applying the 3-Pillar Sashiko Playbook to a Non-Linux Repository (e.g., LLVM / Enterprise Monorepo)

- **Scenario:** Your engineering org runs coding agents on a 10M-line C++/Go monorepo (or an open-source compiler like LLVM) and wants to stop subtle regressions from reaching senior reviewers.
- **Implementation:** Mine 500–1,000 historical bug-introducing commits paired with their fix commits from git history, split domain guides into auto-generated module notes + subjective team notes, gate every prompt/model upgrade on benchmark recall & false-positive rate, and wire the external reviewer into coding agents' pre-PR loop (plus dogfood it on the reviewer repo itself).

```text
3-PILLAR AGENT TRUST LAYER PLAYBOOK (LANGUAGE-AGNOSTIC):
[Pillar 1] Historical Missed-Bug Benchmark
  - Mine 500..1,000 pairs: (buggy_commit_that_passed_review, later_fix_commit)
  - Add >=500 clean commits (no fix in 60d) to guard precision
  - Gate EVERY prompt / verifier / model change on benchmark delta

[Pillar 2] Community-Owned Split Domain Guides
  - Auto-generated per-branch/version code architecture notes
  - Subjective maintainer notes (invariants & rules not derivable from code)

[Pillar 3] External Review in Coding-Agent Loop + Dogfooding
  - Coding Agent writes patch (5-10% work) -> Local External Reviewer checks invariants (90-95%)
  - Human maintainer sees PR ONLY after external reviewer passes cleanly
  - Dogfood ('Reviewer for Reviewer') on every PR to reviewer code & prompts
```

- **Outcome:** Creates an auditable, model-swappable trust layer that catches subtle bugs before human review and prevents intuition-driven regressions in the reviewer itself.

### How to Apply Step by Step

1. Mine your repository's git history (reverts, `Fixes:` commits, post-mortem bugfixes) to assemble a ground-truth benchmark of real bugs that previously passed human review.
2. Require every prompt edit, specialist change, or model upgrade (including open-source/local models) to prove net improvement on that benchmark before shipping.
3. Decouple patch authoring from patch review: wire an independent external reviewer into your coding-agent loop rather than asking the coding agent to self-review.
4. Dogfood the reviewer on its own codebase and prompt pipeline ('Sashiko for Sashiko') via local CLI and GitHub/CI integration.

- **Where to use:** Any large software project or foundational open-source codebase (GCC, LLVM, Git, databases, cloud infrastructure) integrating coding agents into contributor or team workflows.
- **When NOT to use:** Greenfield repositories with no historical bug/fix commit history yet—start with curated seed bugs and invariant checklists until enough real post-merge history accumulates to mine.
- **Verification check:** Verify that a deliberate regression injected into the reviewer's own prompt pipeline is caught by both the historical bug benchmark and the 'Reviewer for Reviewer' CI check before merge.

### Trade-Offs

- **Self-review inside the coding agent vs. external independent reviewer in the loop?** Self-review is cheap and instant, but inherits the author model's framing, token-budget shortcuts, and 5–10% working-solution tunnel vision; an external reviewer adds latency and compute cost yet catches far more subtle integration regressions.
- **Proprietary frontier model only vs. open model-swappable review engine?** Frontier models with high thinking (like Gemini 4 Carbon achieving 75.8% recall) deliver peak detection on hard invariants, while keeping the open-source engine swappable for local/open models builds community ownership and enables private corporate deployment.

### Common Mistakes & Anti-Patterns

- Iterating on code-review prompts by gut feel ('this sounds stricter') without measuring recall and false-positive deltas on a historical missed-bug benchmark.
- Assuming a coding agent that just wrote a passing patch can reliably audit its own edge cases, locks, and cross-module regressions in a large codebase.
- Building a closed-box AI reviewer for an open-source community whose prompts, traces, and domain guides maintainers cannot inspect, fork, or co-own.

### Knowledge Connections

- **[confirms] ai-engineering** (evaluation-methodology): Confirms AIE Ch. 3's core rule that domain-specific historical benchmarks (~1,000 real human-missed Linux bugs) outperform subjective vibe checks when engineering AI systems.
- **[confirms] philosophy-design** (working-code-isnt-enough): Echoes Ousterhout's central thesis with a concrete 2026 ratio: in large codebases, getting a working patch from a coding agent is only 5–10% of the work; true quality is integration, invariants, and zero subtle regressions.
- **[updates] pragmatic-programmer** (pragmatic-projects): Updates pragmatic team quality gates for AI-native engineering: dogfooding 'Sashiko for Sashiko' and putting external agentic review inside coding-agent loops restores trust without burning out human reviewers.

