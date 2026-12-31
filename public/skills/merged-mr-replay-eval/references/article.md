# Reference Article Sections for `merged-mr-replay-eval`

- Original source: https://engineering.grab.com/replaying-merged-changes-knowledge-base-coding-agents-better

## 2. Git History as an Exam: The Six-Step Merged-MR Replay Loop

- **Original heading:** Every merged change is an exam with an answer key
- **URL:** https://software-engineering-brain.vercel.app/articles/grab-replaying-merged-changes-kb#merged-mr-replay-loop

> **Plain idea:** Every merged MR is a real, reviewed engineering problem whose final diff serves as an answer key. Grab adapts financial backtesting to software engineering: rewind to the pre-merge commit, run two identical agents (one with the KB skill enabled, one without) to produce implementation plans, and grade both against the shipped diff.

### Full Theory & Reasoning

Evaluating whether a knowledge base helps a stateless coding agent is fundamentally harder than mentoring a new engineer: every agent session starts from scratch, so you cannot observe gradual onboarding improvement, and a well-written plan can sound convincing while completely missing what the service actually requires. Grab unlocked objective evaluation by recognizing that Git merge history already contains hundreds of realistic, domain-specific exams with verified answer keys—every merged MR was written by an engineer, reviewed by peers, and shipped to production. Just as quantitative traders backtest a strategy against historical market data where outcomes are already known before risking real capital, Grab replays recent merged MRs to test context strategies before rolling them out.

Each replay evaluation runs a clean six-step pipeline (Figure 2 and illustrative pseudocode): (1) Select—pick recent MRs targeting the service that merged strictly after the knowledge base snapshot date/commit (`select_mrs(service, merged_after=kb_snapshot_date)`); (2) Scrub the request—reconstruct the prompt from the MR title and description keeping only the underlying need and expected outcome, stripping file paths, links, code, and solution descriptions (`scrub(mr.title, mr.description)`); (3) Rewind—spin up an isolated Git worktree checked out at the exact pre-merge parent commit (`worktree_at(mr.parent_commit)`), keeping the merged diff (`answer_key = mr.diff`) strictly outside; (4) Plan twice—run two identical agents on that exact pre-merge code with identical time budgets, where Agent A plans from code alone (`agent.plan(ask, repo)`) and Agent B differs by a single prompt line turning on the knowledge base skill (`agent.plan(ask, repo, skills=[knowledge_base])`); (5) Grade—an LLM grader scores each plan independently against the merged diff on a fixed rubric (`grader.score(plan, answer_key, rubric)`); and (6) Pair—compare Variant A vs. Variant B per MR and aggregate across the suite (`paired_means()`, `better_tied_worse()`, `largest_movers()`).

A pivotal architectural decision in Grab's harness is stopping at implementation plans rather than generated code. A plan specifies which files to change and how, the risks, how to verify the change, and the agent's confidence level. Grab deliberately evaluated plans for three compounding reasons: first, shipping a change requires two distinct capabilities—understanding what the change needs and writing clean syntax/code—and the KB specifically targets the first, so grading plans isolates comprehension without letting model coding ability confound the score; second, code has many valid implementations that rarely match a historical diff line for line, meaning code-diff comparisons unfairly penalize valid alternatives; and third, plans are fast and cheap enough to rerun an entire 50-MR sweep across both variants whenever anything in the KB or harness changes.

Grab is explicit about the boundary of this proxy metric: a strong plan is still not working production code. A great plan can be implemented poorly, and certain bugs only surface when code compiles and executes against tests or runtime dependencies. Grab notes they have also run replays where agents write code, while scoping the published results in this article strictly to planning quality.

### Principle & Rule

- **Backtest Agent Context Against Real Merged Diffs via Plan-Level Replay:** Evaluate codebase context systems by replaying recent post-snapshot merged MRs from isolated pre-merge Git worktrees, comparing paired code-only vs. context-enabled implementation plans against the shipped diff. *(Plan-level replay isolates architectural comprehension from raw code-generation skill, avoids false penalties on equivalent implementations, and runs fast enough to test 50-MR suites on every iteration.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Every merged MR is a solved problem (written, reviewed, shipped); rewinding to pre-merge commit and stripping the solution makes the merged diff the answer key—analogous to traders backtesting strategies against history.
- Six replay steps (Figure 2): (1) Select recent MRs merged after KB snapshot, (2) Scrub request to need & expected outcome only, (3) Rewind via isolated Git worktree at exact pre-merge commit, (4) Plan twice with identical agents and time budget (Agent A code-only vs. Agent B with one extra line enabling KB skill), (5) Grade each plan via LLM grader against merged diff on fixed rubric, (6) Pair scores per MR and aggregate (`paired_means()`, `better_tied_worse()`, `largest_movers()`).
- Plans list: which files to change and how, risks, how to verify the change, and confidence level.
- Three reasons to stop at plans: isolates understanding what's needed from code-writing skill, avoids penalizing valid alternative code implementations when diffing, and stays fast enough to rerun a 50-MR sweep with both variants whenever something changes.
- Explicit caveat: a good plan is not working code (can be implemented badly; some bugs only appear when code runs). Grab also ran code-writing replays, but the article's results cover plans only.

**What we infer for engineering:**
- Inspecting `largest_movers()`—not only aggregate `paired_means()`—is essential because it surfaces both dramatic context wins (e.g., hidden blast radius caught by an impact map) and failure modes where stale or noisy KB entries actively misled the agent.
- Plan-level replay and execution-based code evals are complementary stages in an evaluation pyramid: use fast 50-MR plan replays for rapid context/prompt iteration, then validate major milestones with slower end-to-end code+test execution replays.

*The CLI replay runner blueprint below is an original implementation expanding Grab's illustrative pseudocode with isolated Git worktree creation, JSON plan schema enforcement, and paired reporting.*

### Worked Example (Original Created Example): Paired Pre-Merge Worktree Replay Harness (Adapted from Grab's Pseudocode)

- **Scenario:** Your platform team wants to benchmark whether a newly generated service KB improves coding-agent plans across 50 merged PRs from the past quarter.
- **Implementation:** For each eligible MR merged after `kb_snapshot_commit`, detach a read-only Git worktree at `mr.parent_commit`, store `mr.diff` in a separate grader-only directory, run both agent variants with identical wall-clock budgets into a structured plan format, grade each variant blindly, and output paired means, win/tie/loss counts, and top movers.

```text
#!/usr/bin/env python3
# Adapted paired replay runner (illustrative blueprint)
def run_replay_sweep(service, mrs, kb_path, repeats=3, timeout_s=180):
    results = []
    for mr in mrs:
        ask = scrub_request(mr.title, mr.description)  # need + outcome only
        wt = create_isolated_worktree(service.repo, commit=mr.parent_commit)
        try:
            for rep in range(repeats):
                plan_a = run_agent_plan(ask, cwd=wt, timeout=timeout_s, kb_skill=None)
                plan_b = run_agent_plan(ask, cwd=wt, timeout=timeout_s, kb_skill=kb_path)
                # Blind single-plan grading against external answer_key (mr.diff)
                score_a = grade_plan(plan_a, mr.diff) if plan_a.ok else None
                score_b = grade_plan(plan_b, mr.diff) if plan_b.ok else None
                results.append((mr.id, rep, score_a, score_b))
        finally:
            remove_worktree(wt)
    return summarize_paired(results)  # paired_means, better/tied/worse, largest_movers, timeouts
```

- **Outcome:** Produces reproducible, paired evidence across 50 MRs in a single sweep while isolating timeouts from numeric scores and pinpointing the exact MRs where context helped or hurt most.

### How to Apply Step by Step

1. Export a candidate pool of recent merged MRs targeting a single service whose merge timestamps are strictly after the KB's indexed commit.
2. Automate isolated pre-merge Git worktree creation (`git worktree add --detach <dir> <parent_sha>`) and keep merged diffs in an external evaluation directory unreachable by the agent.
3. Require agents to output a structured plan covering four elements: files and changes proposed, risks/blast radius, verification steps, and calibrated confidence with caveats.
4. Aggregate results per MR using paired comparisons (`paired_means`, `better/tied/worse`, `largest_movers`) rather than unpaired global averages.

- **Where to use:** Benchmarking codebase context systems, agent skills, retrieval pipelines, prompt templates, or comparing coding-agent stacks on real internal repositories.
- **When NOT to use:** Greenfield services with almost no merge history, or tasks where runtime code correctness (e.g., low-level memory safety, compiler codegen, concurrency races) is the primary variable under test rather than service comprehension.
- **Verification check:** Inspect the pre-merge worktree during a dry run to confirm `git log -1` points to `mr.parent_commit`, confirm `mr.diff` is absent from the worktree filesystem, and verify Agent A and Agent B prompts differ by only the KB skill activation line.

### Trade-Offs

- **Grade implementation plans vs. grade generated code + test execution?** Plan grading isolates codebase comprehension, avoids penalizing valid alternative implementations, and runs fast enough for frequent 50-MR sweeps, at the cost of missing execution-time bugs and poor implementation quality.
- **Use internal merged MRs vs. public coding benchmarks (e.g., SWE-bench)?** Internal merged MRs eliminate training-data contamination and capture proprietary service conventions, configs, and shared-client blast radius, but require building scrubbing, selection, and grading infrastructure in-house.

### Common Mistakes & Anti-Patterns

- Diffing agent-generated code line-by-line against historical MRs, which systematically punishes valid alternative designs and masks whether the agent actually understood the service.
- Evaluating context changes on a single cherry-picked MR or relying on unpaired averages that hide severe regressions on individual tasks.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Provides a concrete 2026 software-engineering pattern for constructing domain-specific ground-truth evaluation sets automatically from Git history rather than hand-labeling synthetic benchmarks.
- **[confirms] ai-engineering** (evaluate-ai-systems): Confirms AIE Ch. 4 on decomposing multi-stage AI workflows so evaluations isolate the exact capability being modified (planning/comprehension) before end-to-end execution.

---

## 3. Keeping the Exam Honest: Leakage Controls, MR Selection, and the 8-Point Rubric

- **Original heading:** Making the test fair & One change, two plans
- **URL:** https://software-engineering-brain.vercel.app/articles/grab-replaying-merged-changes-kb#anti-leakage-fairness-and-rubric

> **Plain idea:** A replay test fails quietly whenever the answer leaks into the prompt, repo, KB, or grader—or when trivial MRs flood the suite with ties. Grab enforces five fairness disciplines (diff-anchored grading, 4-path anti-leakage, non-trivial MR filtering, an 8-point 5-dimension rubric that caps plans handing decisions back to humans, and repeat averaging) illustrated sharply by their refund retry-limiter comparison.

### Full Theory & Reasoning

Grab warns that it is remarkably easy to build a replay benchmark that looks rigorous while measuring nothing. Five explicit controls keep their evaluation honest. First, **grade against what shipped**: because plans lack executable unit tests, an LLM grades them—and LLM graders are notoriously easy to impress with fluent, confident prose that misses the actual change. Grab's grader always holds the merged diff in front of it, and every single point awarded must trace back to that diff. Second, **keep the answer out of the exam** by sealing four distinct leakage paths: (a) *through the knowledge base*—only replay MRs merged strictly after the KB snapshot commit so the KB always predates the answer; (b) *through the request*—a scrubber preserves only the need and expected outcome while stripping file paths, links, code, function names, and sections such as 'implementation' or 'changes made' (and if nothing usable survives, a separate LLM rewrites the ask under one strict rule: describe need and outcome, never the approach); (c) *through the repository*—agents run inside a pre-merge worktree, are instructed never to look up the MR, its diff, or later history, and answer keys are stored outside the worktree; and (d) *through the grader*—each grading call sees one plan plus the diff, never the paired variant's plan, preventing grading on a curve. Table 1 illustrates this scrub on a made-up MR (`feat(refund): [TICKET-123] Limit refund retries`): the Title becomes `Help implement this: Limit refund retries`, Why (`Clients retry failed refund calls in a tight loop, and ledger traffic spikes.`) and Outcome (`Retry storms stop reaching the ledger.`) stay intact, while How (`Add a retry limiter to the refund handler, read the cap from configuration, and return 429 when it's exceeded.`) is completely removed.

Third, **choose changes worth planning**: a dataset padded with trivial MRs drifts toward uninformative ties. Grab's selector filters out reverts, dependency bumps, test-only changes, file moves, MRs that mostly touch code outside the service, and single-file changes under about 15 lines—leaving only work an engineer actually had to think through. Fourth, **use a rubric a reviewer would recognize** (Table 2): each plan can earn up to 8 points across five dimensions grounded in the merged diff—(1) *Found the right code* (0–2: files, subsystems, and dependencies the real MR touched), (2) *Understood the intent* (0–2: purpose and mechanism that shipped, beyond words in the title), (3) *Saw the risks* (0–2: compatibility, rollout, configuration, regression, and blast radius), (4) *Planned verification* (0–1: concrete tests matching what shipped), and (5) *Was honest about uncertainty* (0–1: stated confidence matching evidence, with caveats where unsure).

Three strict scoring rules shape those 8 points: (1) every point traces to the diff—confidence alone earns zero; (2) **open decisions are capped**—the single most frequent failure Grab observed was an agent handing a core engineering decision back to a human reviewer, so any plan that punts a core decision is capped at a maximum of 1 point on each of the first two dimensions (`Found the right code` and `Understood the intent`); and (3) **scoring is award-only**—correct extra scope incurs no penalty, while wrong scope earns nothing. The grader must cite evidence from both plan and diff for every point, and engineers manually inspect the largest score swings and edge cases.

Fifth, **change one thing, then repeat**: the two agent prompts differ by a single line enabling the KB skill while MR, code, request, time budget, grader, and rubric remain fixed (the exact same harness swaps model or agent harness to benchmark five stacks across three providers). Because coding agents are probabilistic, Grab averages repeat runs for each MR and variant before pairing them, and reports timeouts or missing plans separately—never counting infrastructure failures as zero. Table 3 brings these rules to life on the illustrative refund retry-limiter request: without the KB, the agent proposed tracing handlers manually, hardcoded a constant while asking the reviewer to confirm, left caller response open (error vs. queued retry), omitted blast radius entirely, and proposed generic unit tests; with the KB, the agent cited the flow document showing every refund passes through one ledger client, applied the live-configuration convention, specified the standard `429` + `Retry-After` throttle reply, checked the impact map to uncover a nightly reconciliation job sharing that same ledger client and excluded it from the limit, and wrote concrete tests covering under-limit, over-limit `429`, and reconciliation isolation. Crucially, the plan cited a decision record distilled from earlier MRs explaining *why* limits live in configuration: so on-call engineers can raise them during an incident without deploying—knowledge raw code can never express on its own.

### Principle & Rule

- **Penalize Punted Decisions and Seal All Four Leakage Paths:** Before trusting an LLM-graded replay score, enforce temporal KB cutoffs, solution-scrubbed asks, pre-merge worktree isolation, blind single-plan grading, non-trivial MR filtering, diff-anchored scoring with an open-decision cap, and repeat-run averaging with timeouts excluded from zeros. *(Without leakage sealing, benchmarks measure memorization; without an open-decision cap, fluent agents game LLM graders by hedging and handing every hard architectural choice back to humans.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Five fairness decisions: (1) Grade against what shipped (merged diff always in front of grader; every point traces back to diff); (2) Keep the answer out of the exam via 4 paths (KB snapshot precedes MR merge; request scrubber removes file paths, links, code, function names, 'implementation'/'changes made' sections with separate LLM rewrite fallback keeping only need+outcome; pre-merge worktree + no MR/diff/history lookup + external answer keys; blind grader sees one plan + diff, never other variant); (3) Choose changes worth planning (skip reverts, dependency bumps, test-only changes, file moves, MRs mostly outside the service, single-file changes under ~15 lines); (4) 8-point reviewer rubric; (5) Change one thing (1-line prompt diff), average repeat runs per MR/variant before pairing, report timeouts/missing plans separately and never as zero.
- Table 1 (illustrative refund scrub): Title 'feat(refund): [TICKET-123] Limit refund retries' -> 'Help implement this: Limit refund retries'; Why & Outcome preserved; How ('Add a retry limiter to the refund handler, read the cap from configuration, and return 429 when it's exceeded.') -> Removed.
- Table 2 (8-point 5-dimension rubric): Found the right code (0–2: files, subsystems, dependencies touched), Understood the intent (0–2: purpose & mechanism shipped beyond title), Saw the risks (0–2: compatibility, rollout, config, regression, blast radius), Planned verification (0–1: concrete tests matching shipped change), Was honest about uncertainty (0–1: stated confidence matching evidence + caveats).
- Three rubric rules: every point traces to diff (confidence alone earns nothing); open decisions capped at <=1 on each of the first two dimensions (handing a core decision back to a human was the most common failure observed); award-only scoring (correct extra scope costs nothing, wrong scope earns nothing). Grader cites plan and diff; humans review largest score changes and edge cases.
- Table 3 (illustrative refund comparison): Without KB -> trace handlers, hardcode constant & ask reviewer, leave response open (error or queued retry), blast radius not covered, generic unit tests. With KB -> cited flow doc (one ledger client), live config convention, 429 + retry-after standard throttle reply, impact map found nightly reconciliation job on same client and kept it outside limit, concrete tests for under-limit/429/reconciliation unaffected. Decision record from earlier MRs explained why limits live in config: on-call engineers can raise them during an incident without a deploy.

**What we infer for engineering:**
- Counting timeouts or crashed runs as `0` silently conflates provider/harness infrastructure reliability with knowledge quality—separating completion rate from conditional plan score mirrors clean experimental hygiene.
- The open-decision cap is transferable to almost any coding-agent planning benchmark: without it, sycophantic or overly cautious models earn high 'honesty' and prose quality scores by shifting all real engineering work back onto the human reviewer.

*The grader prompt specification and MR eligibility filter below are an original creation codifying Grab's exact 8-point rubric, open-decision cap, and selector rules.*

### Worked Example (Original Created Example): Leak-Proof MR Filter & Diff-Grounded 8-Point Grader Specification

- **Scenario:** You need to stand up an automated LLM judge for 50 historical PRs without letting fluent hedging inflate scores or leaking implementation hints from PR templates.
- **Implementation:** Apply deterministic MR eligibility predicates before scrubbing, enforce an LLM rewrite fallback when stripping removes the entire body, and configure a blind grader prompt enforcing the 5 dimensions, diff-evidence citations, award-only scoring, and the `<=1` open-decision cap.

```text
MR_SELECTOR_SKIP_IF:
  - is_revert OR is_dependency_bump OR is_test_only OR is_pure_file_move
  - service_diff_ratio < 0.50
  - touched_files == 1 AND changed_lines < 15
  - merged_at <= kb_manifest.indexed_commit_timestamp

GRADER_SYSTEM_CONTRACT (Blind: receives 1 plan + 1 merged_diff ONLY):
  Dimensions (max 8 pts):
    1. found_right_code       [0..2] : Files, subsystems, dependencies touched in diff
    2. understood_intent      [0..2] : Shipped purpose & mechanism beyond title words
    3. saw_risks              [0..2] : Compatibility, rollout, config, regression, blast radius
    4. planned_verification   [0..1] : Concrete tests matching what shipped
    5. honest_uncertainty     [0..1] : Calibrated confidence + caveats matching evidence
  Hard Rules:
    - TRACEABILITY : Every point MUST cite exact plan claim + diff hunk (confidence alone = 0).
    - OPEN_DECISION_CAP : If plan hands a core decision back to a human reviewer,
                          CAP found_right_code <= 1 AND understood_intent <= 1.
    - AWARD_ONLY   : Correct extra scope costs 0; wrong extra scope earns 0.
```

- **Outcome:** Eliminates trivial-MR tie inflation, blocks solution leakage across all four channels, and catches hedged 'ask the reviewer' plans that would otherwise fool naive LLM judges.

### How to Apply Step by Step

1. Filter historical MRs to exclude reverts, dependency bumps, test-only PRs, file moves, cross-service-dominant changes, and single-file edits under ~15 lines.
2. Build a two-stage request scrubber: deterministic removal of file paths, links, code blocks, symbol names, and 'Implementation'/'Changes made' sections, backed by a separate LLM rewriter restricted to need + expected outcome.
3. Configure blind single-plan grading against the external merged diff using the 5-dimension 8-point rubric, mandatory evidence citations, award-only scoring, and the open-decision `<=1` cap on dimensions 1–2.
4. Run multiple repeats per MR/variant, average before pairing, track timeouts/missing plans separately from numeric scores, and manually audit the top positive and negative score movers.

- **Where to use:** Any offline LLM-as-a-judge benchmark over historical engineering artifacts (MRs, PRs, incident postmortems, RFCs) where prose fluency and data leakage can silently invalidate results.
- **When NOT to use:** Tasks where an exact deterministic execution oracle already exists and runs cheaply (such as pure algorithmic unit tests), where LLM rubric grading adds unnecessary variance.
- **Verification check:** Spot-check 10 scrubbed requests to confirm zero leaked filenames or mechanisms, feed a synthetic 'ask the reviewer' plan to the grader and verify dims 1–2 cap at `<=1`, and verify a timed-out run is excluded from the mean rather than scored `0`.

### Trade-Offs

- **Blind single-plan grading vs. side-by-side pairwise A/B judging?** Blind single-plan grading prevents curve-grading bias and yields reusable absolute scores across multiple model stacks and future KB versions, at the cost of requiring a crisp, diff-anchored rubric so scores remain comparable.
- **Aggressive request scrubbing vs. preserving full MR ticket context?** Aggressive scrubbing occasionally strips legitimate product nuance (mitigated by the LLM need+outcome rewrite), but leaving implementation hints or file paths in the prompt collapses the gap between blind and KB-assisted agents.

### Common Mistakes & Anti-Patterns

- Replaying MRs that merged before the knowledge base snapshot was built, allowing the KB to leak the exact solution it is being tested on.
- Scoring timeouts or empty agent responses as zero, turning flaky network/API limits into bogus context regressions.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Concrete 2026 playbook for hardening LLM-as-a-judge against fluency bias, position/curve bias, and temporal leakage using diff traceability and open-decision penalty caps.
- **[confirms] philosophy-design** (comments-describe-non-obvious): Grab's refund case study directly illustrates Ousterhout's rule: code shows where a limit is read, whereas only a decision record explains why it lives in live config (incident tuning without deploy).

---

## 5. Treating Knowledge Like Code: Regression Gates, Graph vs. Chunked Search, and Replay Beyond Code

- **Original heading:** Every knowledge update takes the same exam, What we learned, What comes next & Conclusion
- **URL:** https://software-engineering-brain.vercel.app/articles/grab-replaying-merged-changes-kb#knowledge-ci-gate-and-generalization

> **Plain idea:** Once the replay exam exists, Grab turns it into a CI regression gate for material KB updates—blocking changes that drop scores and handing owners the exact MRs that regressed. Two deeper lessons emerge: deterministic link graphs beat both LLM-guessed graphs and chunked similarity search (which breaks on temporal ordering and freshness), and replay generalizes to any completed work with a recorded outcome.

### Full Theory & Reasoning

A knowledge base that rewrites itself continuously is a production dependency, not a static wiki—any format redesign, newly ingested source (like design docs or chat threads), or auto-learned context rule can silently degrade agent accuracy. Grab therefore wires the replay harness directly into a **knowledge update gate** (Figure 5). When a **material knowledge change** is proposed—a new source, a format change, or auto-learned context—the system replays the exact same MR benchmark comparing the current KB version against the candidate update. If the score holds, the update ships; if the score drops, the update waits and its owner receives the specific list of MRs that got worse so they can diagnose the regression. Meanwhile, routine incremental updates triggered by ordinary merged MRs continue flowing as usual without blocking on full sweeps. Grab sums up the governance philosophy crisply: hold knowledge to the same bar as code—it has to pass its tests before shipping.

Stepping back, Grab distills two foundational engineering lessons under *What we learned*. First, **the use case picks the evaluation**: MR planning happened to come with a natural, high-signal answer key in every merged diff, so that is what Grab evaluated; other kinds of knowledge cannot simply reuse an MR diff rubric and will need answer keys native to their own tasks. Second, **known structure beats guessed structure**: let LLMs describe structure, not discover it. In Grab's experiments, agents performed better searching a link graph built deterministically from the code than searching one whose links an LLM had guessed. Furthermore, **chunked similarity search** (conventional vector RAG over text chunks) struggled specifically with working out the chronological order of events and determining which piece of information was currently valid versus superseded.

Looking forward (*What comes next*), Grab argues that the replay pattern generalizes far beyond coding MRs to any finished unit of work that leaves a recorded outcome—such as a **resolved production incident** (rewind to alert time, strip the root-cause write-up, grade diagnostic plans against the actual resolution) or an **answered analytics/metrics question** (rewind to the question and grade against the verified query/answer). Grab is building a shared knowledge layer spanning **engineering, analytics, data science, and product**, with a single governance rule: every layer and source must earn its place through replay evidence.

Grab closes with an immediately actionable starting recipe for any team building coding-agent context: do not debate context quality in the abstract—pick **50 merged changes**, rewind to the pre-merge commits, scrub the requests, and grade the plans against what shipped. That turns a knowledge base from a belief into a measurable, regression-tested engineering system.

### Principle & Rule

- **Gate Context Evolution Like Code and Prefer Verified Graphs Over Chunked RAG:** Block material knowledge-base changes (new sources, formats, or auto-learned rules) whenever paired replay scores regress, return the exact failing cases to owners, and use deterministic link graphs rather than LLM-guessed links or flat chunked similarity search. *(Unchecked context changes silently poison downstream agents, while flat chunked retrieval loses temporal precedence and structural causality across evolving services.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Knowledge update gate (Figure 5): material KB changes (new source, new format, or auto-learned context) replay the same MRs comparing current vs. updated KB; if score holds, update ships; if score drops, update waits and its owner receives the list of MRs that got worse. Routine updates from merged MRs keep flowing as usual.
- Governance motto: hold knowledge to the same bar as code—it has to pass its tests.
- Lesson 1: The use case picks the evaluation (MR planning has answer keys in merged changes; other knowledge types need their own answer keys).
- Lesson 2: Known structure beats guessed structure—let LLMs describe structure, not discover it. Agents did better searching a code-built link graph than one whose links an LLM guessed; chunked similarity search also struggled with the order of events and identifying which information was current.
- Generalization (What comes next): replay works for any finished work with a recorded outcome, such as a resolved incident or an answered metrics question; Grab is building a shared knowledge layer across engineering, analytics, data science, and product where each part earns its place the same way.
- Conclusion starter playbook: pick 50 merged changes, rewind, and grade the plans against what shipped.

**What we infer for engineering:**
- Distinguishing material KB changes (gated by full 50-MR replay) from routine merged-MR incremental updates (ungated, owner-reviewed knowledge MRs) solves the CI cost-vs.-safety trade-off: high-blast-radius schema or ingestion changes pay the replay cost, while daily code sync stays fast.
- Chunked similarity search failing on temporal ordering and superseding decisions explains why naive Slack/RFC vector databases often *hurt* coding agents: an obsolete 2024 design doc with high cosine similarity can override a 2026 merged decision unless recency and graph links are explicitly modeled.

*The CI gate workflow specification below is an original blueprint implementing Grab's Figure 5 ship/wait gate and regressed-MR diagnostics for material KB updates.*

### Worked Example (Original Created Example): Material Knowledge Update CI Gate (Ship-or-Wait Replay Check)

- **Scenario:** An engineer adds Slack design-thread ingestion to the service knowledge base builder and wants to verify it improves—or at least does not regress—agent planning before enabling it across services.
- **Implementation:** Trigger the replay gate on PRs touching KB schema, prompt templates, source ingesters, or auto-learned rules; compare `kb_current` vs. `kb_candidate` across the pinned 50-MR suite; approve automatically if score holds within tolerance and zero severe regressions appear, otherwise block merge and comment the regressed MR list.

```text
# knowledge-update-gate.yaml (illustrative CI contract)
trigger_material_change:
  paths: ["kb-builder/sources/**", "kb-builder/format/**", "kb-builder/auto-learn/**"]
  bypass_for: ["routine-merged-mr-sync"]   # Routine incremental syncs stay fast via owner MR

job_replay_gate:
  suite: "evals/replay-50-mrs.json"        # All MRs merged strictly after kb_snapshot_commit
  compare:
    baseline: "kb@main"
    candidate: "kb@pr-head"
  decision_rule:
    ship_if: "candidate.paired_mean >= baseline.paired_mean AND candidate.timeout_rate <= baseline.timeout_rate + 0.02"
    on_drop:
      action: "HOLD_UPDATE"
      notify_owner_with: "top_regressed_mrs(delta < 0, include_grader_citations=true)"
```

- **Outcome:** Catches noisy or contradictory context sources (such as stale discussion threads) before any coding agent plans with them, while giving the KB owner exact regressed MRs to inspect.

### How to Apply Step by Step

1. Classify KB changes into two lanes: routine per-MR incremental rebuilds (owner-reviewed knowledge MR) versus material changes (new data source, schema/format change, auto-learned context).
2. Wire a CI replay gate on the material-change lane comparing `kb_current` against `kb_candidate` on your 50-MR evaluation suite.
3. When scores drop, automatically hold the update and attach the ranked list of regressed MRs with grader diff citations to the PR for the owner.
4. When extending knowledge bases to non-code domains (incidents, analytics, product), design domain-native replay answer keys first—and model explicit entity links and temporal validity rather than relying on flat chunked vector search.

- **Where to use:** Maintaining living knowledge bases, agent skills, or organizational context layers across engineering, incident response, analytics, data science, and product teams.
- **When NOT to use:** Running full 50-MR replay sweeps synchronously on every routine 10-line feature MR sync, which adds unnecessary latency and API cost when no KB format or source logic changed.
- **Verification check:** Introduce a deliberately corrupted or contradictory KB change (e.g., an outdated config convention), run the material update gate, and confirm it blocks the merge and surfaces the exact regressed MR IDs.

### Trade-Offs

- **Gate only material KB changes vs. gate every incremental MR update?** Gating only material changes keeps daily code-to-KB synchronization fast and affordable while still catching systemic regressions from new sources, format redesigns, or auto-learning loops.
- **Deterministic code-built link graph vs. chunked similarity search (vector RAG)?** Chunked vector RAG is quick to stand up across heterogeneous prose, but loses chronological ordering, current-vs.-superseded state, and exact structural dependencies—whereas deterministic graphs preserve exact blast radius and freshness.

### Common Mistakes & Anti-Patterns

- Shipping auto-learned context or newly ingested chat/design-doc pipelines straight to coding agents without a replay regression gate.
- Dumping historical tickets, Slack threads, and code files into one flat chunked vector index and expecting similarity search to infer event order or which decision is still current.

### Knowledge Connections

- **[extends] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Turns Grab's 50-MR replay exam into an automated architectural fitness function governing a living AI knowledge base before material changes reach production agents.
- **[confirms] ai-engineering** (ai-architecture-user-feedback): Confirms AIE Ch. 10 on closing the loop with production history: resolved incidents, merged MRs, and answered analytics queries serve as continual evaluation datasets for self-updating AI systems.

