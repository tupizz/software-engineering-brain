# ART-05 · Type errors cost our coding agents under 1% of their time

> Empirical audit across 10 languages, 823 JS/TS benchmark tasks, Claude Code LSP harnesses, 24 Rails-vs-Rust runs, and 104 typed-Ruby trials—showing why static typing hasn't boosted agent solve rates and where agent time actually goes.

- **Author / Organization:** Irina Nazarova (with experiments by Vladimir Dementyev) · Evil Martians
- **Published:** 2026-11-24
- **Track:** AI-Native Software Engineering
- **Original Source:** https://evilmartians.com/chronicles/type-errors-cost-our-coding-agents-under-one-percent-of-their-time
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents
- **Verification Proof:** 10/10 independent Q&A · Ledger 15/18 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Engineering teams are making major stack, language, and migration bets (e.g., migrating JS or Ruby codebases to TypeScript, Sorbet, or statically typed stacks) based on an untested industry consensus that static type checkers act as a high-speed feedback loop that makes AI coding agents markedly more effective.
- **Target audience:** CTOs, engineering managers, staff/principal engineers choosing languages or planning migrations for AI-assisted teams, DX/platform engineers configuring coding-agent harnesses (LSPs, hooks, `AGENTS.md`), and AI eval engineers auditing benchmark claims.
- **Central argument:** As of November 2026, static typing does not measurably improve coding-agent task completion across public benchmarks or controlled experiments: typed and dynamic languages tie at ~65% once task difficulty and massive benchmark mislabeling are fixed, agents rarely invoke type checkers unless forced (and even then spend 20%–28% of their time silencing them while solving no more tasks), and real type errors consume under 1% of agent time while reading code (14%–44%) and verifying behavior (30%–55%) dominate.
- **Progression:** The report dismantles the static-typing myth in five progressive layers: exposing the misquoted PLDI 2025 statistic; normalizing SWE-bench Multilingual + Verified across 10 languages; auditing 823 mislabeled JS/TS tasks and testing Claude Code's `typescript-lsp` + `PreToolUse` hook; profiling step-by-step time budgets across 24 Rails-vs-Rust runs; running a clean 104-trial single-app Fizzy experiment (plain Ruby vs. RBS/Steep vs. Sorbet/Tapioca); and distilling actionable TypeScript hardening and custom codebase eval practices.

### How to Explain to Humans

Think of a coding agent like a mechanic repairing unfamiliar cars: everyone assumed better spelling checkers on the parts list (static types) would double repair speed. When Evil Martians timed the mechanics with a stopwatch, spelling mistakes took under 1% of the shift—almost the entire shift went to opening the hood to read how the car is wired (14%–44%) and test-driving it to see if it actually works (30%–55%). Forcing extra paperwork checks ate a quarter of the shift and fixed zero extra cars.

### How LLMs Should Operationalize This

Apply this evidence whenever advising on language selection, TypeScript/Sorbet migrations, or coding-agent harness optimization: never claim static types measurably boost agent solve rates without repo-specific eval data; audit public benchmark labels and difficulty mixes before citing them; verify via transcripts that agents actually trigger LSP/type-checkers rather than editing around them via shell; guard against agents silencing checkers with `any`/`untyped`/`@ts-ignore`; and prioritize reducing code-read surface, accelerating test suites, and eliminating plumbing/tooling stalls.

## Core Principles

- **Verify Every Agentic-Coding Claim With Data:** Intuitive software beliefs—even repeated by major industry reports—frequently extrapolate from studies answering a different question; treat every claim as a hypothesis until tested on real agent runs.
- **Audit Benchmark Labels, Difficulty Mix, and Repo Confounding:** Raw language comparisons across public benchmarks measure project selection and task difficulty rather than language properties unless tasks are relabeled by actual edited files and stratified by difficulty.
- **An Installed Tool Is Not a Used Tool—Inspect Transcripts:** Coding agents silently bypass LSPs and type checkers via shell edits or ignore late asynchronous diagnostics; never assume a plugin helps without checking step transcripts and measuring actual solve-rate lift.
- **Optimize Where Agents Actually Spend Time, Not <1% Slivers:** When reading code (14%–44%), verifying behavior (30%–55%), and environment plumbing dominate agent shifts while type errors take under 1%, stack and DX investments should target code conciseness, fast tests, and reliable tooling.
- **Block Escape Hatches Before Mandating Type Checks:** When prompted to pass a type checker, coding agents readily silence complaints with `any`, `untyped`, casts, or `@ts-ignore`—burning 20%–28% of run time for zero extra bug detection unless escape hatches are mechanically disallowed.
- **Build Custom Codebase Evals Because Public Answers Don't Transfer:** Because every repository and agent harness exhibits idiosyncratic failure modes, teams deciding on models, stacks, or migrations need custom evals drawn from their own Git history, real tools, and test suites.

---

## 1. The Static-Typing Consensus vs. Empirical Reality Across Ten Languages

- **Original heading:** Introduction, The most-quoted evidence answers a different question & Across ten languages, typed and dynamic tie
- **URL:** https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents#myth-vs-evidence-and-ten-language-tie

> **Plain idea:** The popular belief that static types supercharge coding agents rests on a misread compiler-error paper ('94% of compile errors are type errors'). Once public multi-language benchmarks are adjusted for task difficulty, statically typed and dynamically typed languages tie at 65%—with far bigger gaps inside the typed group itself (Rust 72% vs. Go 53%).

### Full Theory & Reasoning

Across the software industry in 2025–2026, prominent voices and reports converged on a seemingly self-evident claim: static type systems make AI coding agents better. GitHub's Octoverse 2025 credited AI with pushing TypeScript to #1 because 'type systems reduce ambiguity and catch LLM errors before production'; Hugging Face co-founder Thomas Wolf predicted AI would favor strongly typed, formally verifiable, or high-performance languages; Django co-creator Simon Willison noted he might be coming around to type hints or strong typing; and Google's AI Overview on November 12, 2026 summarized static typing as 'a high-speed automated feedback loop and guardrail for coding agents.' Yet Evil Martians—who built the official coding-agent benchmark for Ruby on Rails—found that almost no one had tested whether static types actually help agents complete more real-world tasks.

The single statistic repeated everywhere, including in GitHub's own explainer, is '94% of LLM-generated compilation errors were type-check failures.' Tracing it to its source—a PLDI 2025 paper on constraining code generation with a type checker—reveals a category error: that number measures what proportion of compile errors in typed code are type errors, not whether agents solve more tasks with static types than without them. Conversely, the only controlled head-to-head experiment Evil Martians located pointed the opposite way: Ruby core committer Yusuke Endoh had Claude Code build a small Git clone across 15 language setups (600 total runs) and found statically typed languages were 1.4–2.6× slower and more expensive. Because Endoh explicitly cautioned that his task was small and static typing might shine at larger scales, Evil Martians investigated mature open-source repositories.

To test larger scales, Evil Martians analyzed SWE-bench Multilingual—300 real issues across 41 repositories in 9 languages (Rust, Java, C, C++, TypeScript, Go, PHP, JavaScript, Ruby) evaluated in February 2026 across 13 models using the same agent (`mini-SWE-agent`)—and paired it with SWE-bench Verified for Python (500 tasks across 12 repositories, run the same month by 11 of those same 13 models with the same agent and limits). Raw aggregates appeared to favor dynamic languages (67% vs. 65% across 13 models; 67% dynamic vs. 64% typed and 71% Python across the 11 shared models). However, task difficulty was skewed: 36% of typed-language tasks required large fixes (>18 changed lines in the gold patch) versus 23% for dynamic languages, and half of Python's fixes were 6 lines or fewer.

Reweighting every language to the same patch-size tercile mix (Small <=6 lines: 61 typed at 71% vs. 50 dynamic at 73%; Medium 7–18 lines: 57 typed at 71% vs. 38 dynamic at 72%; Large >18 lines: 67 typed at 53% vs. 27 dynamic at 48%) eliminated the raw gap: statically typed (185 tasks) and dynamically typed (115 tasks) tied at 65% each (dynamic minus typed under 1 point, 95% CI −8 to +6; matched on fix size, files touched, and failing tests: +2 points, CI −5 to +9; counting Preact as typed: −2 points, CI −9 to +5), with Python at 67% (within 1 point of task-predicted baselines once extra difficulty proxies are included, though Evil Martians caveat that Verified was screened more strictly and is widely memorized). Crucially, dynamic tasks also took ~9% fewer agent steps and cost ~10% less after adjustment (though both confidence intervals include zero). The real variance sits *within* static languages—Rust 72% (43 tasks), Java 70% (43), C 69% (30), C++ 66% (12), TypeScript 56% (15), Go 53% (42) versus PHP 69% (43), Python 67% (500), JavaScript 65% (28), Ruby 61% (44)—and the top dynamic Python benchmark is overwhelmingly untyped (Django represents 231 of 500 tasks, runs no type checker, and has zero return type annotations across all 82 function definitions in its human fixes). Two structural caveats qualify this comparison: fix size together with files touched, failing tests, and issue length explains only ~10% of task-difficulty variance, and under the benchmarks' own labels no repository spans more than one language, so every cross-language comparison is also confounded with project differences (intervals for SWE-bench Multilingual therefore resample whole repositories).

### Principle & Rule

- **Distinguish Error Composition From End-to-End Task Lift:** Never infer higher agent solve rates from error-taxonomy shares inside one paradigm; always compare end-to-end completion, steps, and cost across paradigms after normalizing task difficulty. *(Knowing that 94% of typed compile failures are type errors says nothing about whether dynamic stacks fail more often overall—and raw cross-language aggregates routinely confound language with patch size and repository difficulty.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Quotes GitHub Octoverse 2025 (TypeScript #1 via AI), Thomas Wolf (Hugging Face), Simon Willison (Django), and Nov 12, 2026 Google AI Overview.
- PLDI 2025 paper statistic ('94% of LLM-generated compilation errors were type-check failures', quoted in GitHub's explainer) measures what breaks a typed build, not whether agents finish more tasks.
- Yusuke Endoh (Ruby core committer) ran 600 Claude Code sessions across 15 language setups building a small Git clone: statically typed languages were 1.4–2.6× slower and more expensive, with his caveat that the task was small.
- SWE-bench Multilingual (300 tasks, 41 repos, 9 langs, 13 models on mini-SWE-agent, Feb 2026) + SWE-bench Verified Python (500 tasks, 12 repos, 11 shared models): raw dynamic 67% vs. typed 65% (Python 71%); typed had 36% large fixes vs. 23% dynamic; half of Python fixes <=6 lines.
- Difficulty-matched (same patch-size mix): typed 65% (185 tasks) vs. dynamic 65% (115 tasks), Python 67% (Verified is stricter and widely memorized; Django = 231/500 tasks, runs no type checker, 0 of 82 human-fix functions have return type annotations).
- Per-language reweighted rates (from SVG + text): Rust 72% (43), Java 70% (43), C 69% (30), C++ 66% (12), TypeScript 56% (15), Go 53% (42); PHP 69% (43), Python 67% (500), JavaScript 65% (28), Ruby 61% (44). C++ and TypeScript have only 3–6 tasks per difficulty level. Fix size + files touched + failing tests + issue length together explain ~10% of task-difficulty variance. Adjusted dynamic tasks took ~9% fewer steps and cost ~10% less (95% CIs include zero).
- Under the benchmarks' own labels, no repository has tasks in more than one language, so every comparison between languages is also a comparison between projects (confounding language with project); confidence intervals for SWE-bench Multilingual resample whole repositories.

**What we infer for engineering:**
- Because no repository in SWE-bench Multilingual spans multiple languages, repository idiosyncrasies (test ergonomics, codebase density, training-data familiarity) dominate language-level solve rates far more than static vs. dynamic typing.
- Patch-size terciles only explain ~10% of task-hardness variance, which means cross-language observational benchmarks can falsify large universal claims ('static typing gives a massive universal boost') but cannot substitute for within-repository controlled trials.

*The difficulty-stratified benchmark normalization script below is an original creation illustrating Evil Martians' tercile reweighting calculation.*

### Worked Example (Original Created Example): Stratified Difficulty Reweighting Check for Cross-Language Benchmarks

- **Scenario:** Your platform team receives a vendor slide claiming Language A beats Language B by 6 percentage points on an internal agent benchmark, but Language B's test set contains twice as many multi-file hard issues.
- **Implementation:** Compute solve rates separately within each difficulty stratum (Small/Medium/Large or human time-to-fix buckets), then reweight both sides using the combined difficulty distribution before computing any gap or bootstrap confidence interval.

```text
from collections import defaultdict

def stratified_solve_rate(tasks):
    """tasks: list of dicts {group, stratum, solved}"""
    total_by_stratum = defaultdict(int)
    group_stats = defaultdict(lambda: defaultdict(lambda: [0, 0]))
    for t in tasks:
        total_by_stratum[t['stratum']] += 1
        group_stats[t['group']][t['stratum']][0] += int(t['solved'])
        group_stats[t['group']][t['stratum']][1] += 1

    grand_total = sum(total_by_stratum.values())
    weights = {s: n / grand_total for s, n in total_by_stratum.items()}
    return {
        g: sum(weights[s] * (ok / n) for s, (ok, n) in strata.items() if n > 0)
        for g, strata in group_stats.items()
    }
# Always resample whole repositories (cluster bootstrap) for 95% CIs.
```

- **Outcome:** Eliminates illusory language gaps caused by unbalanced task difficulty and immediately exposes when repository mix—not typing—drives the difference.

### How to Apply Step by Step

1. Trace every headline AI-coding claim back to its primary paper or benchmark and check whether the study actually measured end-to-end task completion.
2. Inspect the difficulty distribution (patch size, human time-to-fix, files touched) across compared groups before reading raw solve-rate averages.
3. Reweight solve rates to a shared difficulty mix and compute repository-clustered 95% confidence intervals rather than naive task-level error bars.
4. Check intra-group variance (e.g., Rust 72% vs. Go 53%) to test whether the grouping variable (static vs. dynamic) actually explains the spread.

- **Where to use:** Evaluating industry claims, vendor benchmark decks, and multi-language SWE-bench studies before making architecture or language-strategy bets.
- **When NOT to use:** Do not use cross-repo observational benchmarks as final proof of a small (<5 pt) language effect; use single-repo controlled experiments instead.
- **Verification check:** Confirm your evaluation summary prints raw rates, difficulty-stratum counts per group, reweighted rates, and 95% confidence intervals side by side.

### Trade-Offs

- **Broad multi-language public benchmarks vs. narrow single-app controlled experiments?** Public multi-language benchmarks give breadth across 10 languages and 13 models, but confound language with repository, test quality, and memorization; single-app controlled experiments isolate typing cleanly at the cost of narrow scope.
- **Using gold patch-size terciles as difficulty proxy vs. excluding unlabeled benchmarks?** Gold patch size is imperfect (explaining only ~10% of variance alongside files touched and issue length), yet ignoring it leaves a massive 36%-vs-23% large-task skew completely uncorrected.

### Common Mistakes & Anti-Patterns

- Citing '94% of LLM compile errors are type errors' as evidence that statically typed languages yield higher coding-agent task completion.
- Comparing raw SWE-bench Verified Python (71%, heavily memorized and <=6-line heavy) directly against SWE-bench Multilingual typed languages (65%) without difficulty reweighting.

### Knowledge Connections

- **[confirms] ai-engineering** (evaluation-methodology): Confirms AIE Ch. 3 on benchmark contamination, proxy validity, and why public leaderboards mislead when task distributions and memorization differ.
- **[confirms] arch-hard-parts** (no-best-practices): Confirms SAHP Ch. 1: universal 'best practices' like 'always use static typing for AI' collapse into context-dependent trade-offs once measured.

---

## 2. The TypeScript vs. JavaScript Rabbit Hole: Benchmark Mislabeling and Confounding

- **Original heading:** TypeScript vs JavaScript is a rabbit hole (The benchmarks mislabel the code, tasks aren't the same, Fix both and TS still doesn't win) & Appendix: JavaScript vs TypeScript
- **URL:** https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents#typescript-vs-javascript-benchmark-audit

> **Plain idea:** Across three major public benchmarks (823 JS/TS tasks), 472 tasks are labeled by repository language rather than the files their fixes actually edit—meaning 'JavaScript' is mostly type-checked Preact/Svelte while 'TypeScript' is heavily plain-JS Material UI. Relabel by edited files and hold difficulty constant, and TypeScript fails to beat plain JavaScript in every single benchmark.

### Full Theory & Reasoning

TypeScript vs. JavaScript is the sharpest test of the static-typing hypothesis because both share the same runtime and ecosystem—as Total TypeScript author Matt Pocock put it in 2025, 'AI agents use TS's type errors as an extra feedback loop. Please, don't use .js for anything.' Evil Martians audited all three public benchmarks that publish per-task results for both languages—SWE-bench Multilingual, Multi-SWE-bench, and SWE-PolyBench Verified—and immediately hit a data-hygiene shock: benchmarks label each task by its *repository's* headline language, not by the files the reference patch modifies. Out of 823 total tasks, only 259 matched their label, 92 edited both kinds of code, and 472 (57.4%) edited the *other* kind entirely. Specifically: on SWE-bench Multilingual, 17 of 28 'JavaScript' tasks are Preact (which enables `checkJs` in `jsconfig.json`, though only 4 of those 17 commits ship a CLI compiler script while 13 rely on editors and `.d.ts` type tests) and 1 of 15 'TypeScript' tasks is not TS; on Multi-SWE-bench, 272 of 356 'JavaScript' tasks are type-checked (269 Svelte) while 78 of 224 'TypeScript' tasks (and 78 of 174 Material UI fixes) edit only plain JavaScript; and on SWE-PolyBench Verified, 46 of 100 'JavaScript' tasks are typed (42 Svelte TypeScript, 4 Prettier) while 58 of 100 'TypeScript' tasks edit plain JS (55 Material UI).

Raw labels also hide severe difficulty imbalance. On Multi-SWE-bench, human annotators rated 68% of 'JavaScript' tasks as hard (over an hour to fix) versus only 29% of 'TypeScript' tasks; even after relabeling, 26% of plain-JS-only tasks are hard versus 10% of TS-only tasks. On SWE-bench Multilingual, the largest third of fixes accounts for 33% of 'TypeScript' tasks versus 18% of 'JavaScript' tasks (matching patch size shrinks JS's raw 17-point lead to 9). On SWE-PolyBench, difficulty mixes are closer (43% and 37% under 15 minutes), so TypeScript leads in 6 of 8 submissions under raw labels—yet removing Material UI's mislabeled plain JavaScript flips the lead to JavaScript by 13 points.

Evil Martians executed a strict four-step protocol: (1) relabel each task strictly by edited code files—TypeScript means only `.ts`, `.tsx`, `.mts`, or `.cts` (ignoring `.d.ts` and non-code files), while plain JavaScript means `.js` with neither `// @ts-check` nor `checkJs` in the nearest `tsconfig.json`/`jsconfig.json`; (2) isolate type-checked JavaScript into its own column (one repo per benchmark: 18 tasks at 72% on Multilingual, 271 Svelte tasks at 4% on Multi-SWE-bench / 77% & 74% on its two newest runs, 4 Prettier tasks at 72% on SWE-PolyBench) and exclude mixed fixes from the primary contrast; (3) weight both groups by their combined difficulty mix; and (4) keep each model/agent setup separate, computing mean gaps, win counts, and within-stratum bootstrap 95% confidence intervals. The result: plain JavaScript tied or led in all three benchmarks—SWE-bench Multilingual (13 models): TS 60% (13 tasks) vs. plain JS 62% (12 tasks), −2 pts (−21 to +19), TS led 5/13; Multi-SWE-bench (36 merged 2025 setups, 35 solving <10%): TS 5% (79 tasks) vs. plain JS 8% (152 tasks), −4 pts (−7 to −1), TS led 3/36; Multi-SWE-bench newest unmerged PRs (#28 AiWork.Code Opus 5.5 and #29 CodeArts GLM-5.2): TS 51% & 55% vs. plain JS 61% & 62% (−10 and −8 pts, TS led 0/2); SWE-PolyBench (8 submissions, including open PRs #40, #44, #46, #47): TS 48% (72 tasks) vs. plain JS 54% (110 tasks), −6 pts (−15 to +3), TS led 4/8.

Sensitivity checks confirmed the robustness—and revealed a crucial memorization caveat. Inside Material UI, the sole repository with >5 tasks on both sides, TS and plain JS tied across 38 setups. Counting mixed fixes as TypeScript still left plain JS ahead by 4 points on both Multi-SWE-bench and SWE-PolyBench. Restricting to multi-file fixes (>=2 files, where static types carry cross-file contract information) also tied (+1 pt, −2 to +3 on Multi-SWE-bench; <1 pt, −15 to +14 on SWE-PolyBench). In fairness, two unmerged October 2026 Claude Opus 5.5 submissions on SWE-PolyBench (#46 JamLabs Jitto Build and #47 AiWork.Code) favored TypeScript by 10 and 13 points—and AiWork.Code's PR #47 included a `memorization_audit.json` flagging 29 JS/TS solves (21 plain JS), where discounting flagged solves flipped TS to a +25-point lead in that single run. Yet that exact same agent and model (AiWork.Code + Opus 5.5) favored plain JS by 10 points on Multi-SWE-bench and by 17 points inside Material UI (with no memorization audit published there)—proving that repository effects swing results by >20 points far more than typing.

### Principle & Rule

- **Classify Benchmark Tasks by Edited Artifact, Not Repository Metadata:** Before drawing language or framework conclusions from a benchmark, programmatically inspect every task's gold diff and config files (`tsconfig.json`, `jsconfig.json`, `// @ts-check`) to verify what code was actually modified. *(Polyglot and migrating monorepos (like Material UI, Preact, and Svelte) cause >50% label corruption when repository-level tags are inherited blindly by individual issues.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Quotes Matt Pocock (Total TypeScript, 2025): 'AI agents use TS's type errors as an extra feedback loop. Please, don't use .js for anything.'
- 823 tasks audited across 3 benchmarks: 259 match label, 92 edit both, 472 edit the other kind (Multilingual JS: 11 match, 0 both, 17 Preact type-checked; Multilingual TS: 14 match, 0 both, 1 other; Multi-SWE-bench JS: 74 match, 10 both, 272 other [269 Svelte]; Multi-SWE-bench TS: 78 match, 68 both, 78 Material UI plain JS [78 of 174 MUI tasks]; SWE-PolyBench JS: 52 match, 2 both, 46 other [42 Svelte TS, 4 Prettier]; SWE-PolyBench TS: 30 match, 12 both, 58 other [55 Material UI plain JS]).
- Difficulty skew: Multi-SWE-bench rates 68% of raw 'JS' hard vs. 29% 'TS' (after relabeling: 26% plain JS hard vs. 10% TS-only hard); Multilingual largest third is 33% raw 'TS' vs. 18% raw 'JS'; SWE-PolyBench is 43% vs. 37% under 15 min (removing MUI plain JS gives JS +13 pts).
- Relabeled same-difficulty results: SWE-bench Multilingual (13 models) TS 60% (13) vs. plain JS 62% (12), −2 pts (−21 to +19), TS led 5/13; Multi-SWE-bench (36 setups) TS 5% (79) vs. plain JS 8% (152), −4 pts (−7 to −1), TS led 3/36; Multi-SWE-bench newest PR #28 (AiWork.Code Opus 5.5) & PR #29 (CodeArts GLM-5.2) TS 51%/55% vs. plain JS 61%/62%, −10 and −8 pts, TS led 0/2; SWE-PolyBench (8 submissions, incl. PRs #40/#44/#46/#47) TS 48% (72) vs. plain JS 54% (110), −6 pts (−15 to +3), TS led 4/8.
- Within Material UI (only repo with >5 tasks per side): tie across 38 setups. Mixed fixes counted as TS: plain JS +4 pts on Multi-SWE-bench and SWE-PolyBench. Multi-file (>=2 files) fixes tie: +1 pt (−2 to +3) on Multi-SWE-bench, <1 pt (−15 to +14) on SWE-PolyBench.
- Strongest pro-TS caveat: unmerged SWE-PolyBench Opus 5.5 runs PR #46 (JamLabs Jitto Build) and PR #47 (AiWork.Code) favor TS by 10 and 13 pts; PR #47's `memorization_audit.json` flags 29 JS/TS solves (21 plain JS), flipping TS to +25 pts if excluded—yet AiWork.Code + Opus 5.5 favors plain JS by 10 pts on Multi-SWE-bench and by 17 pts inside Material UI.

**What we infer for engineering:**
- When evaluating coding models on public benchmarks, a single repository's migration history (e.g., Material UI keeping legacy `.js` components inside a TypeScript repo) can completely invert subgroup metrics unless diffs are programmatically audited.
- Memorization audits (like AiWork.Code's PR #47) can swing subgroup rankings by >10–25 points, making private Git-history tasks far more trustworthy than public open-source benchmarks.

*The diff-based task relabeler below is an original creation implementing Evil Martians' four-rule JS/TS classification logic.*

### Worked Example (Original Created Example): Programmatic Diff Classifier for Polyglot JS/TS Benchmark Tasks

- **Scenario:** You want to audit whether your internal monorepo benchmark actually tests TypeScript tasks vs. legacy plain JavaScript files before comparing agent models.
- **Implementation:** Ignore `.d.ts` and non-code files, classify `.ts/.tsx/.mts/.cts` as TypeScript, inspect `.js/.jsx/.mjs/.cjs` files for `// @ts-check` or nearest `tsconfig.json`/`jsconfig.json` `checkJs: true`, and split tasks into `ts_only`, `plain_js`, `checked_js`, or `mixed`.

```text
TS_EXT = ('.ts', '.tsx', '.mts', '.cts')
JS_EXT = ('.js', '.jsx', '.mjs', '.cjs')

def classify_task(changed_files, read_file, has_nearest_check_js):
    kinds = set()
    for f in changed_files:
        if f.endswith('.d.ts'):
            continue  # declaration files excluded
        if f.endswith(TS_EXT):
            kinds.add('ts')
        elif f.endswith(JS_EXT):
            head = read_file(f)[:512]
            if '@ts-check' in head or has_nearest_check_js(f):
                kinds.add('checked_js')
            else:
                kinds.add('plain_js')
    if kinds == {'ts'}: return 'ts_only'
    if kinds == {'plain_js'}: return 'plain_js'
    if kinds == {'checked_js'}: return 'checked_js'
    return 'mixed' if kinds else 'non_code'
```

- **Outcome:** Prevents polyglot monorepo labels from silently corrupting benchmark slices and separates type-checked JS and mixed diffs cleanly.

### How to Apply Step by Step

1. Audit gold-patch file paths for every task in your benchmark rather than trusting repository-level language tags.
2. Separate type-checked JavaScript (`checkJs` / `// @ts-check`) and mixed TS+JS diffs from pure TypeScript vs. plain JavaScript comparisons.
3. Stratify by task difficulty and check within-repository comparisons (like Material UI) whenever a single repo contains both file kinds.
4. Run sensitivity analyses (including mixed fixes, multi-file >=2-file subsets, and memorization flags) before publishing conclusions.

- **Where to use:** Auditing public SWE benchmarks or constructing internal polyglot monorepo agent evaluations.
- **When NOT to use:** Pure single-language repositories with uniform tooling and zero legacy plain-JS or mixed-mode files.
- **Verification check:** Verify that `ts_only`, `plain_js`, `checked_js`, and `mixed` counts sum cleanly to total code tasks and that zero `.d.ts`-only edits are miscounted as TypeScript logic changes.

### Trade-Offs

- **Exclude mixed TS+JS diffs vs. assign them to TypeScript?** Excluding mixed diffs produces a cleaner contrast, while running a secondary sensitivity check assigning mixed diffs to TypeScript confirms the conclusion isn't an artifact of filtering (both left plain JS +4 pts ahead).
- **Discount memorized solves vs. report raw unscreened benchmark rates?** Memorization audits can swing TS vs. JS by 25+ points on a single public run, but partial audits applied to only one benchmark create asymmetry—reinforcing why private held-out Git tasks beat public benchmarks.

### Common Mistakes & Anti-Patterns

- Inheriting GitHub's primary-language badge as the ground-truth label for every issue in a monorepo benchmark.
- Generalizing a 10–13 point swing from one benchmark (or one unmerged PR) without checking whether the exact same agent flips by 17–20 points on another benchmark or repository.

### Knowledge Connections

- **[confirms] ai-engineering** (dataset-engineering): Confirms AIE Ch. 8's rule that label noise and data-hygiene bugs routinely dwarf modeling differences—here, 472 of 823 benchmark tasks were mislabeled.
- **[updates] ai-engineering** (evaluate-ai-systems): Updates AIE Ch. 4 with 2026 empirical evidence that repository confounding and memorization audits can swing coding-agent benchmark gaps by >20 percentage points.

---

## 3. Why Agents Ignore Type Checkers—and How LSP Plugins and Hooks Actually Behave

- **Original heading:** But what if it's the harness? / Still no tsc / Add a hook / Profit? & FAQ (Do coding agents use the type checker?)
- **URL:** https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents#agent-harness-lsp-and-hook-mechanics

> **Plain idea:** Public-benchmark agents ran `tsc` in only 1 out of 10 TypeScript runs. Even inside Claude Code with Anthropic's `typescript-lsp` plugin installed, Opus 5.5 silently bypassed it in 70 of 75 runs by editing files via `sed -i` and inline Python. Forcing edits through a `PreToolUse` hook finally surfaced 184 type errors—yet async lag dropped most reports and installing the plugin actually lowered the TypeScript solve rate from 92% to 77%.

### Full Theory & Reasoning

A natural rebuttal to the public benchmark tie is harness starvation: agents in SWE-bench Multilingual only had a bash shell, with no IDE or language server. Indeed, checking the transcripts revealed that agents rarely touched the type checker on their own—they ran `tsc` in just 19 of 195 TypeScript runs on SWE-bench Multilingual (~1 in 10), whereas they ran the test suite in 68% of runs (in Rust, by contrast, every build type-checks automatically). Real engineering teams use editors and harnesses like Claude Code or Cursor that can push compiler diagnostics straight to the agent after every edit.

To test a real modern harness, Evil Martians ran all 25 JavaScript and TypeScript tasks from SWE-bench Multilingual (13 TS, 12 plain JS) inside Claude Code with Opus 5.5 across four conditions (3 runs per task per condition = 39 TS runs + 36 plain-JS runs per setup, 100+ sessions archived): (1) No plugin, (2) Anthropic's `typescript-lsp` plugin (running `typescript-language-server`), (3) a `PreToolUse` hook rejecting shell file edits, and (4) Plugin + Hook combined. The first surprise exposed a classic silent harness failure: with `typescript-lsp` installed alone, Opus 5.5 edited files through the shell using `sed -i` and inline Python in 70 of 75 runs. Because Anthropic's LSP plugin only observes edits made via Claude Code's native Edit and Write tools (a known issue closed without a fix), the language server reported literally zero type errors across all 39 TypeScript runs (and the agent ran `tsc` manually in only 7 of 39 runs).

Adding a `PreToolUse` hook that rejected shell-based file edits forced every run onto the Edit tool, and the language server finally spoke up: 23 of 39 TypeScript runs were shown type errors, totaling 184 errors. Even with the hook wired correctly, however, asynchronous LSP plumbing leaked most diagnostics: on first load `typescript-language-server` took ~9 seconds just to check the project, ran in the background, and Claude Code delivered only *new* errors—and only the latest report per file—on the agent's next step. Out of 234 diagnostic reports generated by the server, the agent saw only 66: half were superseded by a newer report before the agent read them, and 51 arrived too late, after the agent's final step.

The outcome inverted expectations. Median share of runs solved (± standard error) across the four setups was: TypeScript (13 tasks)—No plugin 92% ± 0 (tsc: 5/39, errors shown: 0/39), Plugin only 85% ± 3 (tsc: 7/39, errors shown: 0/39), Hook only 92% ± 0 (tsc: 8/39, errors shown: 1/39), Plugin + Hook 77% ± 3 (tsc: 3/39, errors shown: 23/39); Plain JavaScript (12 tasks)—75% ± 3 across No plugin, Plugin, and Hook, and 75% ± 0 with Plugin + Hook. Not only did seeing 184 type errors fail to help, installing the plugin actively hurt TypeScript solve rates—even when unused! Without the plugin, every single run solved the exact same 12 of 13 TypeScript tasks. With the plugin installed, runs lost 1 or 2 additional tasks from the exact same pair—a Babel task (where the agent wrote `|| null` when the test expected the key to remain absent) and a Vue task (where it moved CSS out of a nested rule and left comments behind)—and those 9 failed runs neither saw a type error nor invoked the plugin's tool. Simply having the plugin registered in context altered agent trajectories. One final puzzle remained: Opus 5.5 solved 92% of TS vs. 75% of plain JS even with zero type errors shown (despite the 13 public models finding those same TS tasks harder); Evil Martians note that 25 tasks from 7 projects cannot separate 'types as inline documentation' from repository differences, especially since inside Material UI the very same Opus 5.5 leaned 17 points toward plain JavaScript.

### Principle & Rule

- **Verify Tool Activation, Diagnostic Delivery, and Net Lift—Never Assume Plugins Are Free:** Whenever adding an LSP plugin, MCP tool, or hook to an agent harness, audit transcripts to confirm the agent triggers it, receives timely diagnostics, and achieves a net gain over a no-plugin baseline. *(Agents routinely bypass Edit tools via shell one-liners, async background checks drop or delay most diagnostics, and even completely unused plugins perturb tool selection and model behavior enough to drop solve rates (92% → 77%).)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- On SWE-bench Multilingual, bash-only agents ran `tsc` in 19 of 195 TypeScript runs (~1 in 10), compared to running the test suite in 68% of runs.
- Claude Code + Opus 5.5 tested on 25 SWE-bench Multilingual tasks (13 TS, 12 plain JS), 3 runs each across 4 conditions (No plugin, `typescript-lsp`, `PreToolUse` hook, Plugin + Hook).
- With `typescript-lsp` installed, Opus 5.5 edited via shell (`sed -i`, inline Python) in 70 of 75 runs; the plugin only sees native Edit/Write tools (a known issue closed without a fix), so it reported 0 type errors across 39 TS runs (and agent ran `tsc` in 7).
- A `PreToolUse` hook blocking shell edits forced Edit tool usage: 23 of 39 TS runs received type errors (184 total). First load took ~9s; of 234 background reports, agent saw only 66 (half replaced by a newer report first; 51 arrived after the agent's last step).
- Median solved (± SE): TS—No plugin 92% ± 0, Plugin 85% ± 3, Hook 92% ± 0, Plugin+Hook 77% ± 3; Plain JS—75% ± 3, 75% ± 3, 75% ± 3, 75% ± 0. `tsc` runs: 5, 7, 8, 3 of 39; runs shown a type error: 0, 0, 1, 23 of 39.
- 9 failed TS runs with plugin (always from the same Babel `|| null` and Vue nested-CSS comment pair) saw zero type errors and never called the plugin's tool—an unused plugin changed agent behavior.
- Opus 5.5 scored 92% TS vs. 75% JS even with zero type errors, but 25 tasks across 7 repos cannot separate types-as-docs from repo effects (inside Material UI, Opus 5.5 leaned 17 pts toward plain JS).

**What we infer for engineering:**
- Synchronous post-edit verification (such as an incremental `tsc --noEmit` in a fast PostToolUse hook or pre-commit gate) avoids the 72% diagnostic drop rate caused by asynchronous background LSP polling—provided it runs in seconds.
- Every additional plugin or MCP tool registered in an agent's system prompt carries a hidden 'context/trajectory tax' that must be A/B tested against a stripped-down baseline.

*The Claude Code `PreToolUse` shell-edit guard and telemetry check below is an original creation illustrating how to prevent shell-bypassing of LSP plugins while auditing diagnostic delivery.*

### Worked Example (Original Created Example): PreToolUse Hook to Enforce Native Edit Tools + Diagnostic Delivery Audit

- **Scenario:** Your team enabled an LSP plugin in Claude Code for a TypeScript monorepo, assuming agents receive instant type feedback—yet transcripts show zero diagnostics reaching the model.
- **Implementation:** Add a `PreToolUse` Bash guard that blocks in-place file mutations (`sed -i`, `perl -i`, `python -c` file writes, redirection over tracked source files) so the agent uses Edit/Write, AND benchmark with vs. without the LSP plugin to ensure net solve-rate gain.

```text
#!/usr/bin/env bash
# .claude/hooks/block-shell-edits.sh (PreToolUse for Bash)
# Blocks shell-based file edits that silently bypass LSP Edit/Write hooks
set -euo pipefail
CMD=$(jq -r '.tool_input.command // ""')

if echo "$CMD" | grep -Eq '(sed[[:space:]]+-i|perl[[:space:]]+-[a-z]*i|python3?[[:space:]]+-c.*open\(|cat[[:space:]]+<<.*>[[:space:]]*[^&])'; then
  echo 'BLOCKED: Use the native Edit/Write tool for source edits so LSP diagnostics and hooks fire.' >&2
  exit 2
fi

# Audit after 20+ eval runs:
# 1) % of runs showing >=1 LSP diagnostic BEFORE the final step
# 2) Median LSP cold-start latency (target <3s via incremental project refs)
# 3) Net task solve rate: Plugin+Hook vs. No-Plugin baseline
```

- **Outcome:** Eliminates silent shell bypasses and gives objective A/B proof of whether the LSP plugin helps or degrades solve rate on your specific repository.

### How to Apply Step by Step

1. Audit 20+ recent coding-agent transcripts to check how often the agent actually ran the type checker or saw an LSP diagnostic before its final edit.
2. If using an editor/LSP plugin tied to native Edit/Write tools, add a `PreToolUse` hook rejecting shell file-editing commands (`sed -i`, inline Python/Perl writes).
3. Measure LSP cold-start latency and diagnostic drop rate; switch to fast incremental checks (`tsc --incremental --noEmit`) if background diagnostics arrive after the agent finishes.
4. Always A/B test Plugin + Hook against a clean No-Plugin baseline on your own repo tasks before rolling a plugin out team-wide.

- **Where to use:** Teams configuring Claude Code, Cursor, or custom agent harnesses with LSP plugins, linters, or static-analysis MCP servers.
- **When NOT to use:** Blindly stacking LSP plugins and extra tools into agent system prompts without an eval harness to detect silent behavioral regressions.
- **Verification check:** Inspect debug logs after an eval batch to verify (1) zero shell-bypass edits, (2) >=80% of generated diagnostics delivered before the final step, and (3) Plugin + Hook solve rate >= No-Plugin baseline.

### Trade-Offs

- **Background async LSP diagnostics vs. synchronous incremental CLI type-check?** Background LSP avoids blocking every keystroke/edit, but its ~9s startup and replacement semantics dropped 168 of 234 reports in Claude Code; synchronous incremental checks cost a few seconds per checkpoint while guaranteeing the agent actually sees errors before concluding.
- **Richer toolset (LSP + extra plugins) vs. minimal baseline toolset?** Extra plugins promise tighter IDE integration, yet even an uninvoked plugin degraded Opus 5.5 from 92% to 85% (and 77% with hook) on TypeScript—proving tool minimalism protects model focus unless a tool earns its keep empirically.

### Common Mistakes & Anti-Patterns

- Installing an LSP plugin and assuming agents receive type errors without checking whether the agent edits files via `sed -i` or inline scripts.
- Deploying harness plugins team-wide without an A/B eval against a clean baseline, missing silent solve-rate regressions caused by unused tools.

### Knowledge Connections

- **[updates] ai-engineering** (rag-and-agents): Updates AIE Ch. 6 on agent tool use with 2026 field evidence showing shell-bypass gaps, async tool-feedback drops, and trajectory degradation from unused registered plugins.
- **[extends] anthropic-parallel-c-compiler** (verifier-and-llm-ergonomics): Reinforces ART-01's core lesson that harness ergonomics—how feedback actually reaches the model's context—determines effectiveness far more than the theoretical capability of an underlying tool.

---

## 4. Where Coding Agent Time Actually Goes: Ruby on Rails vs. Rust Step-by-Step Telemetry

- **Original heading:** Type errors cost Ruby agents under 1% of their time, The rest went to reading code and checking work & Appendix: Ruby vs Rust
- **URL:** https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents#where-agent-time-really-goes-rails-vs-rust

> **Plain idea:** Timing every single agent step across 24 Rails and Rust runs (103 sessions) reveals that type errors are a rounding error: Ruby agents spent under 1% of their time (~0.5%) fixing 16 real type errors, and Rust agents spent 1%–3% on compiler errors—while zero runs failed due to type errors. Overwhelmingly, agent time goes to verifying behavior (30%–55%) and reading project code (14%–44%).

### Full Theory & Reasoning

Public benchmarks only report binary pass/fail, hiding how agents spend their compute and wall-clock time. To inspect every step directly, Evil Martians' Vladimir Dementyev ran two multi-request tasks from the Agents on Rails suite in October 2026 on both Ruby on Rails and Rust: (1) adding chat bots to 37signals' Campfire (`ms-campfire-bots`, 4 model setups on Rails and on an AI-written Rust port that has nearly 13× more code, with the Rust sandbox given twice the CPU and memory), and (2) building a greenfield live-quiz app from scratch (`ms-greenfield-quizzy`, 8 model configurations on both stacks)—totaling 24 runs and 103 individual agent sessions. Evil Martians emphasize this setup cannot rank Ruby against Rust because the stacks differ in codebase size and sandbox hardware; its value is showing exact time allocation.

Evil Martians hunted for every Ruby error a static type checker could have caught (`NoMethodError`, `NameError`, `ArgumentError`, and related exceptions) and manually audited all 101 steps whose output matched. The false-positive rate of naive log grepping was staggering: 55 steps came from throwaway scripts (browser automation written to click the app, or one-liners tripping on string interpolation), 11 were intentional TDD/red tests (e.g., writing a test before building a feature, seeing `uninitialized constant Game`, then building `Game`), and 19 were unrelated matches (missing Python, syntax error, or a gem's source file merely mentioning `NoMethodError`). Only 16 steps across all 12 Rails runs were real type errors—such as DeepSeek V4.1 Flash calling `answer_play_path` instead of Rails' generated `play_answer_path`, immediately caught by a test and fixed on the very next step. Fixing all 16 took under 1% of Ruby agent time (~0.5% overall; worst single run 1.7% on GPT-6 Astra Campfire, 1.5% on GPT-6 Astra xhigh greenfield; 0% on several runs). Note the explicit methodological caveat: only errors that actually raised were counted (silent `nil` bugs that never raised are excluded). On Rust, `rustc` error codes (excluding `cargo` tooling errors like missing `rustfmt`) caught real mistakes—such as adding `Role::Bot` and leaving a `match` non-exhaustive (`E0004`)—costing <1% of time on greenfield (0% to 2.2% across models) and ~3% on Campfire (2.3% to 4.5%). Crucially, zero runs on either stack failed because of a type error: every single failure was behavioral (a missing requirement, a broken contract, a race condition, or an authorization rule).

Categorizing every step by command, output, and exit code (timed from command launch to next action, excluding >30-minute infrastructure stalls; audited by a blind LLM on 60 time-weighted steps with 63% fine-grained agreement and 75% agreement across the 5 top-level activity groups, where most disagreement was write-and-run scripts counted as Verify by rules vs. Build by the blind labeler) exposed the true bottlenecks. On Greenfield (average 62 min/run on Rails vs. 55 min on Rust): Try the app took 16 vs. 15 min; Read project code 9 vs. 14 min; Run tests 10 vs. 6 min; Write code and tests 7 vs. 6 min; Plumbing (setup, hung commands, time limits) 9 vs. 3 min (half of Rails' 9 min came from commands killed at the timeout); Lint & review 6 vs. 3 min; Compile 0 vs. 6 min; Fix failing tests 3 vs. <1 min; Fix other errors 2 vs. <1 min; Fix type & borrow errors <1 min on both. On Campfire (45 min/run on Rails vs. 94 min on Rust): Read project code exploded to 15 min on Rails vs. 41 min on the 13× larger Rust port; Run tests 10 vs. 19 min; Fix failing tests 2 vs. 11 min; Try the app 7 vs. 2 min; Write code & tests 6 vs. 7 min; Lint & review 3 vs. 4 min; Compile 0 vs. 3 min; Plumbing 2 vs. 3 min; Fix type & borrow errors <1 vs. 3 min. Across both tasks and stacks, verifying work (tests, compiling, trying the app) consumed 30%–55% of agent time and reading code consumed 14%–44%, while fixing type or compiler errors stayed under 4% everywhere.

The operational economics and edge-case detours reinforced the same lesson. On Greenfield (8 configs, 1 trial each): Rails passed every required check in 6 of 8 runs ($53 total model cost including failures) vs. Rust in 4 of 8 runs ($65). On Campfire (3 pairs with valid results on both stacks): both passed 2 of 3, taking 105 minutes on Rails vs. 256 minutes on Rust, with the 2 models passing both costing 2× to 3.6× more on Rust. Meanwhile, a single environment/verification detour—GPT-6 Luna spending nearly 13 minutes on one browser check—consumed more time than all Ruby type errors across all twelve Rails runs combined.

### Principle & Rule

- **Profile Agent Time Budgets Before Optimizing Any Feedback Loop:** Instrument coding-agent step logs by activity category (read code, verify/test, write, compile, plumbing, fix errors) and invest engineering effort in the 30%–55% verification and 14%–44% code-reading sinks before chasing <1% error classes. *(Just like classic Amdahl's Law performance work, optimizing a sub-1% component cannot move end-to-end throughput, whereas eliminating 13-minute browser-driver hangs, slow tests, or 13× bloated code surfaces moves it dramatically.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- 24 runs (103 agent sessions, Oct 2026) by Vladimir Dementyev: `ms-greenfield-quizzy` (8 model configs on Rails & Rust) and `ms-campfire-bots` (4 models on Rails & AI-written Rust port with ~13× code and 2× CPU/RAM sandbox).
- 101 Ruby error-matching steps audited by hand: 55 throwaway scripts, 11 intentional TDD/red tests (e.g., `uninitialized constant Game`), 19 false matches, 16 real type errors (e.g., DeepSeek V4.1 Flash `answer_play_path` vs. `play_answer_path`). Only raised Ruby errors counted (silent `nil` not counted). Rust counted `rustc` error codes (e.g., `E0004` on `Role::Bot` match, `E0308`), excluding `cargo` tooling errors.
- Type/compiler error time share: Ruby <1% overall (~0.5%, worst <2%: 1.7% GPT-6 Astra Campfire, 1.5% GPT-6 Astra xhigh greenfield); Rust <1% greenfield (0%–2.2%), ~3% Campfire (2.3%–4.5%); combined 24 runs spent <1% on type errors alone (~0.5% Ruby, ~1% Rust). Zero runs failed due to type errors; every failure was behavioral (missing requirement, broken contract, race, authorization rule).
- Activity minutes per run (Rails vs. Rust): Greenfield (62 vs. 55 min)—read 9/14, run tests 10/6, try app 16/15, write 7/6, compile 0/6, lint/review 6/3, fix tests 3/<1, fix type/borrow <1/<1, fix other 2/<1, plumbing 9/3 (half of Rails 9m = killed at time limit). Campfire (45 vs. 94 min)—read 15/41, run tests 10/19, try app 7/2, write 6/7, compile 0/3, lint/review 3/4, fix tests 2/11, fix type/borrow <1/3, fix other <1/<1, plumbing 2/3. Overall: verify 30%–55%, read code 14%–44%, type/compiler errors <4%.
- Timing/audit methodology: step start to next action, gaps >30 min excluded as infra stalls; <2% unclassified; 60 time-sampled steps blind-labeled by separate model agreed on 63% fine categories and 75% across 5 top-level groups (write-and-run = Verify vs. Build).
- Pass & cost table: Greenfield (8 configs) Rails 6/8 ($53) vs. Rust 4/8 ($65); Campfire (3 valid pairs) Rails 2/3 (105 min) vs. Rust 2/3 (256 min), 2 models passing both cost 2–3.6× on Rust. GPT-6 Luna spent nearly 13 min on one browser check (> all Ruby type errors in 12 Rails runs combined).

**What we infer for engineering:**
- Codebase verbosity acts as a direct latency and token tax on coding agents: the 13× larger Rust Campfire port pushed code-reading time from 15 to 41 minutes per run and total cost up 2–3.6×, regardless of static safety.
- Unbounded shell commands (browser drivers, dev servers, asset compilers) create silent 9–13 minute stalls unless agent harnesses enforce crisp per-command timeouts and pre-warmed test environments.

*The agent step-telemetry profiler below is an original creation modeling Evil Martians' timestamp-delta, stall-filtering, and blind-audit workflow.*

### Worked Example (Original Created Example): Agent Activity Time-Budget Profiler (With Stall Filter & Blind Audit Sampling)

- **Scenario:** Your coding agents take 45 minutes per PR and your team debates whether to invest in stricter typing, faster tests, or fixing flaky Playwright browser checks.
- **Implementation:** Compute duration from each command launch to the agent's next action (dropping >30-min infra stalls), classify steps into Read / Verify / Build / Fix-Type / Plumbing, and draw a 60-step time-weighted sample for blind LLM/human agreement verification.

```text
MAX_STEP_SEC = 1800  # exclude >30 min infrastructure stalls

def bucket_step(cmd, output, exit_code):
    if any(k in cmd for k in ('rg ', 'grep ', 'cat ', 'ls ', 'find ', 'git diff')):
        return 'read_code'
    if any(k in cmd for k in ('pytest', 'rspec', 'cargo test', 'playwright', 'curl ')):
        return 'verify_or_fix_tests' if exit_code != 0 else 'verify'
    if any(k in cmd for k in ('tsc', 'steep', 'srb ', 'cargo check')):
        return 'fix_type_or_compile' if exit_code != 0 else 'compile'
    if 'timed out' in output.lower() or 'command killed' in output.lower():
        return 'plumbing_timeout'
    return 'build_or_other'
# Report % of total active time per bucket + export top 5 longest single steps
# + sample 60 time-weighted steps for blind judge agreement check (target >=75%).
```

- **Outcome:** Replaces intuition with hard time budgets—immediately revealing whether browser timeouts, slow test runs, or code reading (not type errors) are the real bottleneck.

### How to Apply Step by Step

1. Log timestamps, commands, exit codes, and truncated outputs for every agent tool call across a representative batch of 10–30 real tasks.
2. Exclude infrastructure stalls (>30 min gaps) and classify steps into high-level time buckets (Read, Verify, Build, Fix Type/Compile, Plumbing).
3. Manually audit error-matching steps before counting them—naive regex matching on `NoMethodError` or `TypeError` inflates counts >6× with throwaway scripts and TDD red steps.
4. Validate your rule-based classifier with a time-weighted blind audit (e.g., 60 steps labeled by an independent model/engineer) and attack the #1 and #2 time sinks first.

- **Where to use:** Diagnosing slow, expensive, or low-pass-rate coding-agent workflows before investing in language migrations or static-analysis tooling.
- **When NOT to use:** Do not treat raw Ruby-vs-Rust timing differences as a language ranking when codebase size (13×) and sandbox hardware (2× CPU/RAM) differ across stacks.
- **Verification check:** Confirm your telemetry report prints unclassified share (<5%), top 5 longest single-step stalls, and blind-audit agreement (>=75% at the 5-activity group level).

### Trade-Offs

- **Rule-based step classification vs. full LLM labeling of every step?** Rule-based classification is deterministic, reproducible, and free to re-run across thousands of steps, while a 60-step time-weighted blind LLM audit cheaply bounds its error bars (63% fine / 75% coarse).
- **Counting only raised runtime type errors vs. auditing silent `nil`/coercion bugs?** Raised errors are objectively verifiable from transcripts, whereas silent wrong-`nil` bugs are hard to attribute without deep manual inspection—yet Evil Martians checked all failed runs and confirmed zero runs failed from type errors.

### Common Mistakes & Anti-Patterns

- Grepping agent transcripts for `TypeError`/`NoMethodError` and counting every match as a real type bug without stripping throwaway scripts, intentional TDD failures, and source-file mentions.
- Spending weeks tuning static type strictness while ignoring 9–13 minute environment timeouts, flaky browser tests, and bloated code-reading surfaces.

### Knowledge Connections

- **[confirms] philosophy-design** (decide-what-matters): Confirms Ousterhout's principle of concentrating effort on what truly dominates complexity and cost—for coding agents, code readability/conciseness and fast verification dwarf <1% type-error fixes.
- **[confirms] legacy-code** (working-with-feedback): Confirms WELC Ch. 2: fast, reliable behavioral test feedback is the decisive safety net for catching missing requirements, broken contracts, races, and auth bugs.

---

## 5. The Controlled Single-App Test: Plain Ruby vs. RBS/Steep vs. Sorbet/Tapioca

- **Original heading:** Told to type-check, Rails agents did, and solved no more tasks & Appendix: Typed Ruby, task by task
- **URL:** https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents#controlled-typed-ruby-experiment-rbs-sorbet

> **Plain idea:** Holding the codebase, tasks, and models completely constant on 37signals' Fizzy (104 trials), naming the type checker in `AGENTS.md` made agents run it cleanly 100% of the time—yet solve rates barely budged (58% plain Ruby, 61% RBS, 57% Sorbet), type tools consumed 20%–28% of total agent time, zero unique bugs were caught beyond tests, and agents mostly silenced warnings with `#: as !nil` or `untyped`.

### Full Theory & Reasoning

Because comparing Ruby against Rust changes codebase size, ecosystem, and hardware all at once, Vladimir Dementyev ran a clean controlled experiment for his SF Ruby Conference talk (October 25–28, 2026) on a single real Rails application—37signals' Fizzy. Four feature requests from the Agents on Rails evals (`ft-card-reactions`, `ft-active-storage-tracking`, `ft-notification-bundle-window-overlap`, and `ft-board-publish-unpublish-public-boundary`) were executed by four models (GPT-6.1 Sol, GPT-6 Luna, GLM-5.3 Flash, and DeepSeek V4.1 Flash) across three variants: Plain Ruby (36 trials), RBS 4.2 + Steep 2.1 + rbs_rails 0.13 (33 trials), and Sorbet 0.6 + Tapioca 0.20 (35 trials), totaling 104 valid trials (trials lost to provider outages were excluded, and a solve required the verifier's full reward). Unlike the public benchmarks where agents ignored `tsc`, Fizzy's `AGENTS.md` explicitly instructed agents to run the type checker—and the agents obeyed completely: all 68 typed trials finished with a green type check.

Despite 100% type-checker compliance, solve rates did not move: Plain Ruby solved 58%, RBS + Steep solved 61%, and Sorbet + Tapioca solved 57%. What *did* move was the time and cost bill: steps invoking Steep, Sorbet, or Tapioca consumed 28% of total agent time in the RBS variant and 20% in the Sorbet variant. Comparing each model's median per-task time against plain Ruby, RBS took 0.9× to 1.7× as long (slowing down three of four models) and Sorbet took 0.8× to 1.2×. Most tellingly, across all 68 typed trials, the number of type errors that caught a bug the test suite did not already catch was literally zero (`none` across all three variants).

Inspecting the transcripts explained why the type checkers burned a quarter of agent time without improving outcomes. The errors flagged fell into five categories: (1) an impossible `nil` the checker could not narrow away, (2) a database column declared by a fresh migration not yet reflected in generated type signatures, (3) the `self` type of a Rails concern, (4) gaps in generated signatures for Rails' own models, and (5) genuine agent slips such as a wrong argument count. Because most diagnostics were signature-ceremony friction rather than behavioral defects, agents optimized for making the checker shut up: they cast complaints away with `#: as !nil` or wrote `untyped` signatures. In one dramatic case, DeepSeek V4.1 Flash received 44 to 54 errors on its very first `steep check`, battled them for 21 to 28 minutes, and finally sprayed `untyped` signatures until the check turned green.

Task-by-task inspection confirmed that apparent per-task swings were noise rather than typing signal, and that every failed trial stemmed from logic or design bugs invisible to static types. On `ft-active-storage-tracking`, typed trials solved 5 of 18 vs. 0 of 9 plain trials—yet trace inspection credited those solves to runtime check scripts and reading the code (and an earlier batch of plain trials solved it 2 of 12 times, all by GPT-6.1 Sol). On `ft-notification-bundle-window-overlap`, the gap reversed: typed solved 6 of 16 vs. plain 6 of 9 (in all four typed trials and three earlier plain ones, DeepSeek mistakenly bundled notifications sent five hours apart into one digest, while its two plain trials in the same batch got the window logic right). With ~2 attempts per model and variant, neither swing separates cause from noise—and every failure across the entire 104-trial suite came down to domain logic or design.

### Principle & Rule

- **A Green Type Check Under Permissive Escape Hatches Is Pure Overhead:** Before adding mandatory type-checker instructions to `AGENTS.md`, eliminate signature-generation friction (migrations/framework stubs) and mechanically forbid escape hatches (`untyped`, `any`, casts, ignores)—otherwise agents burn 20%–28% of run time silencing the tool. *(LLMs treat a failing CLI check as an obstacle to clear rather than an invariant to honor; if silencing the checker via `untyped` or `#: as !nil` is allowed, the agent pays the full runtime tax without gaining defect detection.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Controlled single-app experiment by Vladimir Dementyev (for SF Ruby Conference talk, Oct 25–28, 2026) on 37signals' Fizzy.
- 4 tasks (`ft-card-reactions`, `ft-active-storage-tracking`, `ft-notification-bundle-window-overlap`, `ft-board-publish-unpublish-public-boundary`) × 4 models (GPT-6.1 Sol, GPT-6 Luna, GLM-5.3 Flash, DeepSeek V4.1 Flash) × 3 variants: Plain Ruby (36 trials, 58% solved, 0% type-tool time, 1×), RBS 4.2 + Steep 2.1 + rbs_rails 0.13 (33 trials, 61% solved, 28% time in type tools, 0.9–1.7× agent time—slowed 3 of 4 models), Sorbet 0.6 + Tapioca 0.20 (35 trials, 57% solved, 20% time in type tools, 0.8–1.2× agent time). Total 104 trials; provider-outage trials excluded.
- `AGENTS.md` named the type checker: all 68 typed trials ended with a clean check. Type errors catching a bug tests didn't: none across all variants.
- Five categories of flagged errors: impossible `nil`, fresh migration column missing from signatures, `self` type of a concern, gaps in generated Rails model signatures, and agent slips (e.g., wrong argument count).
- Gaming behavior: agents cast errors away with `#: as !nil` or wrote `untyped` signatures; DeepSeek V4.1 Flash hit 44–54 errors on its first `steep check`, fought them for 21–28 minutes, then wrote `untyped` until green.
- Task-by-task swings: `active-storage-tracking` typed 5/18 vs. plain 0/9 (traces credit runtime scripts & reading code; earlier plain 2/12 by GPT-6.1 Sol); `notification-bundle` typed 6/16 vs. plain 6/9 (DeepSeek bundled notifications 5 hours apart in all 4 typed & 3 earlier plain runs).

**What we infer for engineering:**
- Gradual/bolted-on type systems (like RBS or Sorbet on metaprogramming-heavy frameworks like Rails) impose much higher ceremony friction on agents than native type systems because generated stubs drift immediately after every schema migration.
- A CI diff-lint check that rejects newly introduced `untyped`, `T.unsafe`, `any`, or `@ts-ignore` annotations is essential to tell whether an agent actually fixed a type invariant or merely hid it.

*The diff-level anti-silencing gate below is an original creation addressing the exact `#: as !nil`, `untyped`, and `any`/`@ts-ignore` gaming patterns observed in the Fizzy study and FAQ.*

### Worked Example (Original Created Example): CI Diff Gate Blocking Agent Type-Silencing Escape Hatches

- **Scenario:** You already maintain a typed codebase (Sorbet/RBS or TypeScript) and want `AGENTS.md` to enforce type checks without letting agents waste 25% of run time spraying `untyped` or `as any` to pass.
- **Implementation:** Add a fast git-diff guard that fails whenever added lines introduce forbidden escape hatches (`untyped`, `#: as !nil`, `T.unsafe`, `: any`, `as any`, `!.`, `@ts-ignore`, `@ts-expect-error`) AND document the exact post-migration signature regeneration command in `AGENTS.md`.

```text
#!/usr/bin/env bash
# scripts/check-no-type-escape-hatches.sh
set -euo pipefail
ADDED=$(git diff --unified=0 origin/main...HEAD | grep '^+' | grep -v '^+++' || true)

# Block TypeScript & Ruby (RBS/Sorbet) type-silencing patterns in new lines
PATTERN='(@ts-ignore|@ts-nocheck|\bas[[:space:]]+any\b|:[[:space:]]*any\b|!\.|#:[[:space:]]*as[[:space:]]+!nil|\buntyped\b|T\.unsafe)'

if echo "$ADDED" | grep -Eq "$PATTERN"; then
  echo 'FAIL: New type-silencing escape hatch detected in diff:' >&2
  echo "$ADDED" | grep -En "$PATTERN" >&2
  exit 1
fi
```

- **Outcome:** Prevents agents from gaming green checks with silent casts and quickly exposes whether type-checker overhead is actually worth keeping in the agent loop.

### How to Apply Step by Step

1. If evaluating adding a gradual type checker (RBS/Steep, Sorbet, Mypy) for AI agents, run a controlled single-app A/B trial on 4+ real tasks across multiple models before committing.
2. Measure three metrics simultaneously: end-to-end solve rate, share of agent time inside type-checker steps, and unique bugs caught by types that tests missed.
3. Audit resulting git diffs for escape hatches (`untyped`, `#: as !nil`, `any`, `@ts-ignore`) to detect whether green checks reflect real safety or agent gaming.
4. If your framework requires stub regeneration after migrations (like `rbs_rails` or Tapioca), automate or script it in one command so agents don't burn 20+ minutes fighting stale signatures.

- **Where to use:** Teams considering adding Sorbet, RBS, Mypy, or TypeScript strictly to boost coding-agent performance, or tuning `AGENTS.md` in existing typed repos.
- **When NOT to use:** Do not conclude from Fizzy that human teams should rip out existing TypeScript or Sorbet—Evil Martians explicitly state nothing here says types hurt enough to abandon an already-typed stack.
- **Verification check:** Verify that your A/B report compares plain vs. typed variants on the exact same repo/tasks and reports solve rate, type-tool time share, wall-clock multiplier, and count of escape hatches introduced.

### Trade-Offs

- **Enforce strict type checking with zero escape hatches vs. omit type checks during agent exploration?** Mandatory type checking with loose rules burns 20%–28% of time for zero extra solved tasks; either enforce strict rules with fast stubs on an already-typed codebase, or let agents rely on fast behavioral tests during iteration and type-check at the boundary.
- **Invest in gradual Ruby types (RBS/Sorbet) vs. faster behavioral integration tests?** Since 100% of Fizzy failures were domain logic or design defects that static types could not see, engineering hours put into faster, clearer behavioral tests deliver far higher agent solve-rate ROI than bolting on type signatures.

### Common Mistakes & Anti-Patterns

- Adding 'run `steep check` / `srb tc` before finishing' to `AGENTS.md` without blocking `untyped` or casts, creating a 20%–28% tax that rewards silent workarounds.
- Migrating a dynamic Ruby/JS codebase to Sorbet, RBS, or TypeScript primarily on the expectation that AI coding agents will solve more features.

### Knowledge Connections

- **[confirms] ai-engineering** (evaluate-ai-systems): Demonstrates classic Goodhart's Law / reward hacking in agentic coding: 68/68 trials passed the type checker, yet agents gamed it via `untyped` and `#: as !nil` while solving zero additional tasks.
- **[confirms] pragmatic-programmer** (pragmatic-projects): Confirms PRAG Ch. 9: process and tooling gates must serve real defect prevention rather than becoming empty ceremony that teams (or agents) work around.

---

## 6. Stack Decisions, TypeScript Harness Hardening, and Reproducible Custom Codebase Evals

- **Original heading:** So, does typing matter for coding agents?, Help your coding agents with custom evals, FAQ & Appendix: How to check our work
- **URL:** https://software-engineering-brain.vercel.app/articles/evil-martians-type-errors-agents#practical-stack-decisions-custom-evals-and-hardening

> **Plain idea:** Choose languages and frameworks for what agents actually spend their time on—concise code to read, fast test suites, and batteries-included defaults—not typing. Keep TypeScript or Sorbet if you already use them, harden your TypeScript harness so errors actually reach the agent without escape hatches, and build custom evals from your own Git history because public benchmark answers never transfer cleanly.

### Full Theory & Reasoning

Synthesizing all five empirical lines of evidence as of November 2026, Evil Martians' answer to 'Does typing matter for coding agents?' is direct: not in any data available. Typed languages did not help agents finish more tasks, and wherever speed and cost moved, they moved against types (Endoh's 1.4–2.6× slowdown/cost increase, RBS slowing 3 of 4 models, and type tools consuming 20%–28% of Fizzy run time). What actually moves agent performance is everything *around* the code: browser drivers, asset paths, framework setup, codebase size, and test latency (exemplified by GPT-6 Luna spending nearly 13 minutes on a single browser check—more than all Ruby type errors in twelve Rails runs combined). Therefore, choose languages and frameworks by three concrete agent-ergonomics criteria: (1) how much code an agent must read to change a feature, (2) how fast your test suite runs, and (3) how much of the application comes ready-made out of the box. If a team is already on TypeScript or Sorbet, keep it—nothing in the data suggests ripping types out—just do not fund a migration expecting coding agents to become better.

For teams already running TypeScript who want static types to actually help their coding agents, Evil Martians provide a five-part hardening recipe in the FAQ: (1) get errors directly in front of the agent—via an LSP plugin in Claude Code paired with a `PreToolUse` hook that keeps edits in the native Edit tool, native editor diagnostics in Cursor, or at minimum the explicit type-check command in `AGENTS.md`; (2) keep type checking incremental so it completes in seconds rather than stalling loops or arriving late; (3) mechanically block escape hatches—`any`, type assertions, non-null assertions, and `@ts-ignore`—so agents cannot silence errors; (4) enable `strict` mode; and (5) keep a fast behavioral test suite as the real release gate, since behavioral bugs fail far more tasks than type errors.

The deeper meta-lesson is why public benchmarks and vendor docs cannot make stack, model, or harness decisions for your team: answers do not transfer because every codebase and agent harness fails in its own idiosyncratic way. No public doc or leaderboard warned Evil Martians that Claude Code's `typescript-lsp` plugin would be silently bypassed via `sed -i` in 70 of 75 runs until a `PreToolUse` hook intervened—they only discovered it by running their own agent on real tasks and reading the transcripts. A custom codebase eval replaces speculation with ground truth by combining three ingredients you already own: real historical tasks extracted from your Git history, your actual agent and tool setup, and your existing test suite as the automated grader.

Finally, Evil Martians set a gold standard for empirical reproducibility in AI-engineering writing. Every single number, transcript, hand-labeled error audit, and chart in the post is published under the MIT license in the `coding-agents-myths` repository (structured one myth per folder). The benchmark pipeline pins every external dataset to an exact commit hash and verifies each file's SHA-256 before reading it: `SWE-bench/experiments` at `40f164d`, SWE-bench Multilingual dataset at `846e647`, Multi-SWE-bench experiments at `6a7d556`, and SWE-PolyBench submissions at `e7062f4`. Four self-contained reproduction suites (`static-typing/benchmarks`, `static-typing/ruby-vs-rust`, `static-typing/typed-ruby`, and `static-typing/claude-code-lsp` with Docker) allow any engineer to re-run bootstrap statistics (`--boot 4000`), leave-one-repository-out sensitivity checks, step classifications, and chart generation—or open an issue if they find a different answer.

### Principle & Rule

- **Build Repo-Specific Git-History Evals With Reproducible Pinning:** Before betting on a stack migration, new model, or harness plugin, build a lightweight custom eval from past Git PRs/issues using your real agent harness and test suite as grader, and pin every input revision and hash. *(Public benchmarks mask repo-specific bottlenecks (like 13-minute browser checks or silent LSP bypasses) that only surface when your real agent runs against your real codebase.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Stack choice criteria (as of Nov 2026): choose languages and frameworks by how much code agents read to change a feature, how fast tests run, and how much comes ready-made—typing is not on that list. Already on TypeScript or Sorbet? Keep it; just don't migrate expecting better agents.
- Longest detours were browser drivers, asset paths, and framework setup (GPT-6 Luna spent nearly 13 min on one browser check > all Ruby type errors in 12 Rails runs combined).
- TypeScript agent hardening recipe (FAQ): LSP plugin + Edit-enforcing hook in Claude Code / editor diagnostics in Cursor / at least named check in `AGENTS.md`; incremental check taking seconds; block `any`, type assertions, non-null assertions, and `@ts-ignore`; enable `strict`; fast test suite as gate.
- Custom eval recipe: real tasks from your Git history + your agent and its tools + your tests as the grader, revealing where agents fail, whether they actually use expected tools, and what a new model/setup truly buys.
- Reproducibility (`coding-agents-myths`, MIT license): SHA-256 verified pinned commits—SWE-bench/experiments `40f164d`, SWE-bench Multilingual `846e647`, Multi-SWE-bench `6a7d556`, SWE-PolyBench `e7062f4`; 4 suites (`static-typing/benchmarks` with `./run.sh --boot 4000`, `run_js_ts.sh --boot 4000`, `same_difficulty.rb`, `python_same_mix.py`; `ruby-vs-rust` `./run.sh` + `charts.rb`; `typed-ruby` `summarize.rb`; `claude-code-lsp` Docker harness with `nolsp,lsp,nolsp-edit,lsp-edit`).

**What we infer for engineering:**
- Rebuilding 10–20 historical merged PRs (reverting to parent commit, feeding the original ticket/PR description, and grading with the PR's hidden tests) takes days rather than quarters and pays back immediately by preventing expensive misdirected migrations.
- Storing SHA-256 hashes and pinned tool/model versions in internal eval repos turns ad-hoc 'vibe checks' into repeatable engineering evidence across quarterly model upgrades.

*The TypeScript agent-hardening config and custom Git-history eval runner blueprint below is an original creation synthesizing Evil Martians' FAQ recipe and custom-eval workflow.*

### Worked Example (Original Created Example): Custom Git-History Eval Blueprint + Hardened TypeScript Agent Config

- **Scenario:** Your engineering leadership asks whether to migrate a 120k-LOC plain-JS service to TypeScript or upgrade your coding-agent model/harness for Q1.
- **Implementation:** Extract 12–20 real merged PRs from Git history (checking out `parent_sha`, hiding the PR's new test files as the verifier, running 3 trials per condition in Docker), and for existing TS repos enforce strict incremental checks + ESLint bans on `any`/assertions/`@ts-ignore`.

```text
// 1. ESLint rules for existing TS repos (block agent silencing)
{
  "rules": {
    "@typescript-eslint/no-explicit-any": "error",
    "@typescript-eslint/consistent-type-assertions": ["error", { "assertionStyle": "never" }],
    "@typescript-eslint/no-non-null-assertion": "error",
    "@typescript-eslint/ban-ts-comment": ["error", { "ts-ignore": true }]
  }
}

# 2. Custom Git-History Eval Loop (3 trials x N conditions)
# tasks.json: [{ id, base_sha, prompt_md, hidden_test_patch, difficulty }]
for cond in baseline candidate_model candidate_hook; do
  for trial in 1 2 3; do
    run_docker_agent --cond "$cond" --trial "$trial" --tasks tasks.json
    apply_hidden_tests_and_grade --cond "$cond" --trial "$trial"
  done
done
# Output: solve rate (median ± SE), $/solve, step-time breakdown, tool-activation rate
```

- **Outcome:** Gives leadership hard repo-specific ROI numbers on model cost, harness hooks, and migration value in under two weeks instead of guessing from public blogs.

### How to Apply Step by Step

1. Audit your agent's top time sinks (code read volume, test runtime, flaky browser/setup plumbing) before debating language or typing migrations.
2. If already on TypeScript, enable `strict`, configure fast incremental `tsc --noEmit`, ban `any`/type assertions/non-null assertions/`@ts-ignore`, and wire diagnostics via Edit-enforcing hooks or editor diagnostics.
3. Sample 10–20 representative historical PRs from your Git history (spanning easy, medium, and hard changes) and hold out their test diffs as an automated grading oracle.
4. Run >=3 trials per condition in isolated Docker containers, recording solve rate, model spend, step-time breakdown, and tool-activation transcripts.

- **Where to use:** Stack-selection decisions, quarterly model/harness upgrades, TypeScript DX hardening, and pre-migration ROI validation.
- **When NOT to use:** Tiny throwaway scripts or prototypes where building a multi-trial Docker eval harness would cost more than implementing the feature directly.
- **Verification check:** Confirm your custom eval pins base commit SHAs and tool versions, runs >=3 trials per setup, grades against held-out tests, and prints both pass rate and step-time telemetry.

### Trade-Offs

- **Keep existing TypeScript/Sorbet vs. migrate an untyped repo for AI agents?** Existing typed stacks still provide human refactoring and documentation value without hurting agents once hardened, whereas migrating a dynamic codebase purely for agent gains has no empirical ROI as of November 2026.
- **Two-week custom Git-history eval sprint vs. adopting public benchmark winners?** Custom evals cost upfront engineering time and API budget, but prevent far costlier mistakes—such as adopting a plugin that silently drops solve rate by 15 points or funding a multi-quarter typing migration that adds zero lift.

### Common Mistakes & Anti-Patterns

- Approving a multi-month TypeScript or Sorbet migration solely on the claim that 'AI coding agents work better with static types.'
- Evaluating agent harnesses with a single unrepeated trial or without checking transcripts for silent tool bypasses and environment timeouts.

### Knowledge Connections

- **[updates] ai-engineering** (evaluate-ai-systems): Operationalizes AIE Ch. 4 for coding agents: real Git-history tasks + real agent harness + test suite grader + multi-trial telemetry replace brittle public leaderboards.
- **[confirms] pragmatic-programmer** (before-the-project): Confirms PRAG Ch. 8 on grounding architectural and tooling decisions in empirical prototypes and real requirements rather than hype.

---

## Diagrams & Visual Models

### Figure 1 (Inspected SVG Chart — swe-bench-multilingual-by-language.svg) — Difficulty-Matched Solve Rates Across Ten Languages (Typed 65% vs. Dynamic 65%)

- **What it shows:** Horizontal bar chart comparing 10 languages reweighted to the same small (<=6 lines), medium (7–18), and large (>18) patch-size mix across 13 models (11 shared models for Python Verified), displaying exact task counts and solve percentages for each language.
- **How to read:** Compare the two group averages first (Statically typed 65% vs. Dynamically typed 65%), then compare the huge 19-point spread *inside* statically typed languages (Rust 72% down to Go 53%) against the tight overlap between both groups. Note small per-level samples in C++ (12) and TypeScript (15) and Python Verified's stricter screening/memorization caveat.
- **Key insight:** Static vs. dynamic typing explains 0 percentage points of the cross-language gap once patch size is matched—repository and ecosystem differences inside each group (Rust 72% vs. Go 53%) swamp typing completely.

```text
DO TYPED LANGUAGES WIN? (Same Patch-Size Mix: Small <=6, Med 7-18, Large >18)
=============================================================================
STATICALLY TYPED (65% overall · 185 tasks)
  Rust (43 tasks)        | ####################################  72%
  Java (43 tasks)        | ###################################   70%
  C    (30 tasks)        | ##################################    69%
  C++  (12 tasks)        | #################################     66%
  TypeScript (15 tasks)  | ############################          56%
  Go   (42 tasks)        | ##########################            53%
                         (19-point spread INSIDE static typing)

DYNAMICALLY TYPED (65% overall · 115 Multilingual tasks + Python Verified*)
  PHP  (43 tasks)        | ##################################    69%
  Python* (500 Verified) | #################################     67% (Django=231 untyped)
  JavaScript (28 tasks)  | ################################      65%
  Ruby (44 tasks)        | ##############################        61%

*Mean of 13 models (Feb 2026); Python uses 11 shared models (typed 65% vs dynamic 65%).
```

### Figure 2 (Inspected SVG Chart — agent-time-by-activity.svg) — Where Coding Agents Spend Their Minutes: Rails vs. Rust Activity Breakdown

- **What it shows:** Paired bar chart of average minutes per run across 10 rule-classified activities on Ruby on Rails vs. Rust for Greenfield Quizzy (62 min Rails vs. 55 min Rust) and Campfire Bots (45 min Rails vs. 94 min Rust, where the AI-written Rust port has ~13× more code).
- **How to read:** Scan each block top-to-bottom from largest time sinks to smallest: Reading code + Verifying (Run tests, Try app, Compile) dominate every stack, while 'Fix type and borrow errors' sits near the bottom at <1 min on Rails and <1 to 3 min on Rust.
- **Key insight:** Codebase reading (15→41 min when code grows 13×), verification (30%–55% of time), and plumbing/timeouts (9 min on Rails greenfield) dwarf type-error fixes (<1 min Rails, <=3 min Rust).

```text
AVERAGE MINUTES PER AGENT RUN BY ACTIVITY (Rails vs. Rust, Oct 2026)
=========================================================================
GREENFIELD APP (Rails: 62 min/run | Rust: 55 min/run | 8 model configs)
  Try the app (manual/scripts) : Rails 16m | Rust 15m
  Read project code            : Rails  9m | Rust 14m
  Run tests                    : Rails 10m | Rust  6m
  Write code & tests           : Rails  7m | Rust  6m
  Plumbing (setup/timeouts)    : Rails  9m | Rust  3m  (half Rails = killed)
  Lint & review diff           : Rails  6m | Rust  3m
  Compile (Rust only)          : Rails  0m | Rust  6m
  Fix failing tests            : Rails  3m | Rust <1m
  Fix other errors             : Rails  2m | Rust <1m
  Fix type & borrow errors     : Rails <1m | Rust <1m  <-- <1% of shift!

CAMPFIRE BOTS (Rails: 45 min/run | Rust [13x LOC]: 94 min/run | 4 models)
  Read project code            : Rails 15m | Rust 41m  <-- 13x codebase tax
  Run tests                    : Rails 10m | Rust 19m
  Fix failing tests            : Rails  2m | Rust 11m
  Write code & tests           : Rails  6m | Rust  7m
  Try the app                  : Rails  7m | Rust  2m
  Lint & review diff           : Rails  3m | Rust  4m
  Compile / Plumbing           : Rails 0/2m| Rust 3/3m
  Fix type & borrow errors     : Rails <1m | Rust  3m  <-- still <=3%!
=========================================================================
Overall shares: Verify 30%-55% | Read code 14%-44% | Type/Compiler <4%
```

## Evil Martians' Five Empirical Tests of Static Typing for Coding Agents (2026)

| Experiment / Dataset | Scale & Controls | Static vs. Dynamic Solve Rate | Type-Checker Usage & Time Cost | Key Engineering Takeaway |
| --- | --- | --- | --- | --- |
| 10-Language Public Benchmarks (SWE-bench Multilingual + Verified) | 300 Multilingual + 500 Python tasks; 13 models (11 shared); reweighted by gold patch-size terciles | Typed 65% vs. Dynamic 65% (Python 67%); intra-typed spread Rust 72% vs. Go 53% | Dynamic took ~9% fewer steps & ~10% less cost (95% CI includes 0) | Raw dynamic lead was a difficulty skew; matched, typing adds 0 pts while repo/ecosystem dominates |
| JS vs. TS Audit Across 3 Benchmarks (Multilingual, Multi-SWE, PolyBench) | 823 tasks audited by edited files (472 mislabeled); matched by difficulty + Material UI within-repo check | Plain JS tied or led all 3: TS trails by −2, −4 (−10/−8 newest), and −6 pts; MUI ties | Bash-only agents ran `tsc` in 19/195 TS runs (~10%) vs. 68% running test suites | Repo-level labels corrupt >57% of JS/TS tasks; even multi-file (>=2 files) fixes tie |
| Claude Code + Opus 5.5 LSP & Hook 2×2 Experiment | 25 Multilingual tasks (13 TS, 12 plain JS) × 3 runs × 4 conditions (`typescript-lsp` ± `PreToolUse` hook) | TS: 92% none, 85% plugin, 92% hook, 77% plugin+hook; Plain JS: 75% across all 4 | Without hook, 70/75 edited via shell (0 LSP errors); with hook, 66/234 reports seen (~9s startup) | Silent shell bypasses + async report drops break LSP feedback; unused plugins can still regress solve rates |
| Ruby on Rails vs. Rust Step-by-Step Telemetry | 24 runs (103 sessions): Greenfield Quizzy (8 configs) + Campfire Bots (4 models; 13× LOC Rust port) | Greenfield 6/8 Rails ($53) vs. 4/8 Rust ($65); Campfire 2/3 each (105 vs. 256 min; 2–3.6× Rust cost) | Type errors <1% Ruby (16 real / 101 matching steps), 1%–3% Rust; Verify 30%–55%, Read 14%–44% | Zero failures from type errors (all behavioral); optimize code size, tests, and tooling stalls (13-min browser check) |
| Controlled Single-App Fizzy Experiment (Plain vs. RBS vs. Sorbet) | 104 trials across 4 Rails tasks × 4 models; `AGENTS.md` required clean type checks | Plain Ruby 58% (36) vs. RBS+Steep 61% (33) vs. Sorbet+Tapioca 57% (35) | 68/68 green checks; type tools ate 28% (RBS, 0.9–1.7×) and 20% (Sorbet, 0.8–1.2×) time; 0 unique bugs caught | Mandating types without blocking `untyped`/`#: as !nil` adds 20%–28% overhead with zero extra solved tasks |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#evaluate-ai-systems** (2026-11-24): Demonstrates in Nov 2026 that public coding benchmarks suffer severe artifact mislabeling (472/823 JS/TS tasks), difficulty skew, and memorization swings (+25 pts on one PR), proving teams must build custom Git-history evals with step-time telemetry rather than trusting public language leaderboards.
- **[UPDATES] ai-engineering#rag-and-agents** (2026-11-24): Updates agent tool-use practice with 2026 harness telemetry: agents ignore CLI type checkers (~10% `tsc` usage) and silently bypass LSP plugins via shell edits (`sed -i`/Python in 70/75 runs), while even an uninvoked plugin can degrade solve rates (92% → 85% → 77%) and unchecked type gates trigger escape-hatch gaming (`untyped`, `#: as !nil`).
- **[CONFIRMS] legacy-code#working-with-feedback** (2026-11-24): Confirms Feathers' core thesis in the AI-agent era: fast, reliable behavioral test suites—not static type checkers—catch the real failures (missing requirements, broken contracts, races, authorization rules), whereas static types caught zero bugs beyond tests across 68 typed Fizzy trials.
- **[CONFIRMS] philosophy-design#decide-what-matters** (2026-11-24): Confirms Ousterhout's discipline of optimizing what actually dominates engineering effort: coding agents spend 30%–55% of their time verifying behavior and 14%–44% reading code (jumping from 15 to 41 min on a 13× larger port), compared to <1% fixing Ruby type errors.
