# ART-04 · Replaying merged changes: how we test whether a knowledge base makes coding agents better

> How Grab turned Git merge history into a leak-proof 50-MR backtesting exam—proving that structured service context beats upgrading model tiers and gating every knowledge update like production code.

- **Author / Organization:** Sayam Bohra, Haotian Mi, Victor Huang · Grab
- **Published:** 2026-11-23
- **Track:** AI-Native Software Engineering
- **Original Source:** https://engineering.grab.com/replaying-merged-changes-knowledge-base-coding-agents-better
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/grab-replaying-merged-changes-kb
- **Verification Proof:** 10/10 independent Q&A · Ledger 23/25 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Coding agents start every session with zero institutional memory—they read code fast but do not know why limits live in config, which nightly job breaks on a shared client, or what past reviews settled. Yet blindly adding context files bloats attention, introduces contradictions, goes stale immediately, and cannot be judged reliably by opinions or public benchmarks.
- **Target audience:** Platform/DX engineers building coding-agent context systems, AI engineering leads designing offline evaluations, backend architects maintaining large services, and staff engineers deciding between pricier frontier models versus investing in codebase knowledge bases.
- **Central argument:** Every merged merge request is a solved engineering problem with its answer key attached. By rewinding Git to the pre-merge commit, scrubbing solution leaks from the request, and grading paired plans (code-only vs. code + two-pass knowledge base) against the shipped diff on a strict 8-point rubric, teams can measure context quality objectively—and Grab's 50-MR replay across five stacks proved that deterministic code-derived knowledge (flow docs, impact maps, live config) outweighs model tier and should be regression-gated just like code.
- **Progression:** The article progresses from the cold-start memory gap and why context quality cannot be judged by intuition, to Grab's two-pass Git-versioned service knowledge base (6 layers + deterministic verifier), to the 6-step merged-MR replay harness and five fairness/anti-leakage controls (including the 8-point rubric and refund case study), then to empirical 50-MR findings across five model stacks and layer ablations, and finally to CI-style knowledge update gating and generalizing replay beyond code.

### How to Explain to Humans

Think of Git merge history as a vault of past exams with graded answer keys, just like traders backtesting a strategy against historical markets. Instead of asking engineers whether a new agent docs file 'feels helpful', rewind the repo right before 50 real merged changes, strip out how the team solved each one, have two identical agents write plans (one blind, one with the knowledge base), and grade both against what actually shipped. At Grab, that test proved a cheaper model armed with a real call-graph and impact map beats the strongest frontier model flying blind.

### How LLMs Should Operationalize This

Apply this article whenever designing service context for coding agents or evaluating context/RAG changes: (1) build knowledge in two passes—deterministic AST/call-graph/config extraction first, LLM synthesis + deterministic verifier second—and version it in Git with recorded commit cutoffs; (2) prioritize computable code-derived layers (flow documents, impact maps, live config) before non-code decision records; (3) evaluate via paired historical MR replay on pre-merge worktrees with 4-path anti-leakage controls, non-trivial MR filtering, diff-grounded 8-point grading with an open-decision penalty cap, and repeat averaging; (4) gate material KB updates with replay regression checks before shipping.

## Core Principles

- **Known Structure Beats Guessed Structure:** Parse syntax trees, entry points, config keys, and call graphs deterministically first, then let LLMs summarize and narrate on top of that verified graph rather than discovering structure through chunked similarity search.
- **Use Merged Git History as a Backtesting Answer Key:** Replace subjective opinions about agent context with paired replays of historical merged changes rewound to their exact pre-merge commits and graded against the shipped diff.
- **Close Every Leakage Path Before Trusting a Score:** A replay benchmark measures nothing unless temporal KB cutoffs, request scrubbing, pre-merge worktree isolation, and blind single-variant grading keep the shipped solution out of the exam.
- **High-Signal Service Context Outweighs Model Tier:** Computable code-derived layers (flow documents, impact maps, live configuration) eliminate repeated exploration and variance so effectively that budget and previous-generation models with a KB beat frontier models without one.
- **Hold Knowledge Bases to the Same Testing Bar as Code:** Any self-updating context system can silently regress agent behavior; gate material schema, source, or auto-learned updates behind the same replay exam before shipping.

---

## 1. Two-Pass Service Knowledge Base Architecture & Why Context Needs a Score

- **Original heading:** Introduction, Why context is hard to judge & What the knowledge base holds
- **URL:** https://software-engineering-brain.vercel.app/articles/grab-replaying-merged-changes-kb#service-kb-two-pass-architecture

> **Plain idea:** Coding agents read code quickly but start every session with zero memory of your service's runtime config, hidden blast radius, or past design calls. Grab builds a six-layer, Git-versioned knowledge base in two passes—deterministic static parsing first, LLM narration and verification second—so agents traverse an exact call graph instead of guessing, while a recorded commit cutoff makes the whole KB testable.

### Full Theory & Reasoning

Every coding-agent session introduces a brand-new teammate that has seen vast amounts of code but retains zero memory of how a specific production service evolved. It can inspect what a function currently does, yet cannot tell why a rate limit lives in live configuration rather than a constant, which nightly job breaks if a shared client changes, or what an old code-review thread already settled. Without that institutional memory, the agent either interrupts engineers with settled questions or guesses wrong. Grab built a per-service knowledge base—consumed by agents via an on-demand skill (a packaged set of instructions) and read directly by engineers—where every factual claim an agent makes from the KB must cite a specific file and line.

Intuition fails when curating agent context because adding more files always feels like progress while silently degrading performance and cost: each extra file consumes attention budget, risks contradicting earlier guidance, and begins going stale the day it merges. Grab needed an objective numeric score for three concrete reasons: (1) opinions do not add up—asking engineers or an LLM whether a doc is useful yields subjective impressions that cannot rank which of ten additions actually helped; (2) public benchmarks measure something else—they test models on public repos potentially seen in training, and even Grab's internal Grab Bench evaluates models and agents on Grab-shaped tasks rather than holding the model fixed to isolate context changes on Grab's own code; and (3) the KB updates itself continuously on merged MRs while expanding to design docs and discussion threads, so a self-rewriting artifact requires an automated score before updates go live.

To prevent hallucinations and structural drift, Grab builds each service KB offline in two strict passes (Figure 1b). Pass 1 is purely deterministic code analysis with zero LLM involvement: it parses the service repository (at a recorded commit) into syntax trees and extracts entry points, imports, configuration keys, and the actual call graph. Only in Pass 2 do LLM sub-agents write human- and agent-readable layers over that ground-truth structure, followed by a deterministic verifier that checks every batch before the build accepts it. Because the model describes a call graph handed to it rather than guessing one, structural links remain grounded in real code.

The resulting KB is organized into six distinct layers (Figure 1a): (1) Vocabulary map—team terms mapped to flows, symbols, and files (used as the first lookup for most questions); (2) Flow documents—one traced path per entry point detailing call chain, external calls, configuration gates, and error/timeout behavior (read to trace request movement); (3) File summaries and symbol index—per-file summaries plus every symbol, import, and call (searched for a hit, never read whole); (4) Live configuration—production and staging values attached directly to the code that reads them (checked for actual environment values); (5) Impact maps—reverse indexes from any file or symbol to every flow it affects (queried before edits to identify blast radius); and (6) Non-code knowledge—decisions, glossary, and conventions distilled from MRs, tickets, design documents, and review comments (consulted for the rationale behind the code). Crucially, the KB lives in Git so every update is a reviewed diff: after an initial full-service index, merged MRs trigger an incremental update job that rebuilds only touched files and flows and opens a knowledge MR for service owners to approve, recording the exact commit indexed to anchor future evaluation cutoffs.

### Principle & Rule

- **Deterministic Skeleton First, LLM Prose Second:** Extract structural truth (ASTs, entry points, call graphs, reverse impact indexes, live config bindings) deterministically without an LLM, then constrain LLM writers to narrate over that verified structure and validate every batch before committing to Git. *(Separating deterministic extraction from semantic summarization eliminates hallucinated call chains, makes incremental MR updates cheap and auditable, and establishes an exact commit snapshot for leak-free evaluation.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Every session yields a stateless agent that sees what code does but not why a limit lives in config, which nightly job breaks on a shared client, or what an old review thread settled.
- Adding context consumes attention, can contradict existing context, and starts going stale the day it lands—making agents worse and more expensive simultaneously.
- Three reasons for numeric scoring: (1) opinions do not add up, (2) public benchmarks test public repos (and Grab Bench tests models/agents, whereas Grab wanted to hold the model fixed and vary only context), (3) the KB updates itself on merged MRs and is adding design docs and discussion threads.
- Two-pass build (Figure 1b): Pass 1 deterministic code analysis (no LLM) parses syntax trees, entry points, imports, configuration keys, and actual call graph; Pass 2 LLM sub-agents write vocabulary map, flow docs, file summaries, impact maps, and non-code knowledge over that structure; a deterministic verifier checks every batch before acceptance.
- Six KB layers (Figure 1a): Vocabulary map (first lookup), Flow documents (one traced path per entry point: call chain, external calls, config gates, error/timeout behavior), File summaries & symbol index (searched for a hit, never read whole), Live configuration (prod/staging values attached to reader code), Impact maps (reverse indexes from file/symbol to affected flows), Non-code knowledge (decisions, glossary, conventions from MRs, tickets, design docs, review comments).
- Agents load KB via a skill; engineers read the same files directly; any factual claim an agent makes from the KB must cite a file and line; KB lives in Git; initial build indexes the whole service while merged MRs trigger incremental rebuilds of only touched files/flows and open a knowledge MR for service owners; every build records the commit it indexed.

**What we infer for engineering:**
- Requiring file-and-line citations plus 'searched for a hit, never read whole' on the symbol index directly prevents context-window pollution—a design convergence with harness ergonomics in long-running agent teams.
- Binding live staging and production configuration values directly to the reader code eliminates an entire class of silent planning errors where defaults in source code diverge sharply from runtime flags and thresholds.

*The repository layout and verifier checks below are an original blueprint concretizing Grab's six KB layers, two-pass build pipeline, and recorded commit manifest.*

### Worked Example (Original Created Example): Git-Versioned Two-Pass Service Knowledge Base Layout & Verifier Contract

- **Scenario:** A payments backend service with 400 files, 18 HTTP/gRPC entry points, and 60 runtime config flags needs a maintainable knowledge base that coding agents can query without hallucinating call paths.
- **Implementation:** Run an AST/call-graph extractor at a pinned Git SHA to emit deterministic graph artifacts, feed bounded per-entry-point slices to LLM sub-agents to draft flow docs and summaries, run a deterministic verifier validating every cited file/line/symbol against the AST, and commit to `service-kb/` with a manifest recording `indexed_commit`.

```text
service-kb/
├── manifest.json               # { "service": "refunds", "indexed_commit": "a8f31c2", "built_at": "..." }
├── vocabulary-map.md           # Team terms -> flow docs, symbols, file paths (first lookup)
├── flows/
│   ├── post-refund.md          # Entry point -> call chain, external RPCs, config gates, timeouts
│   └── nightly-reconcile.md    # Shared ledger client caller surfaced in impact map
├── index/
│   └── symbols.jsonl           # One line/symbol (grep/search only — NEVER load whole file)
├── live-config/
│   └── bindings.yaml           # config_key -> { reader: "ledger/client.go:84", prod: 5, staging: 20 }
├── impact-maps/
│   └── reverse-index.json      # "ledger/client.go" -> ["post-refund", "nightly-reconcile"]
└── non-code/
    ├── decisions.md            # ADR snippets distilled from merged MRs & review threads
    └── conventions.md          # Standard throttle reply (429 + Retry-After), error patterns

# Deterministic Verifier Gate (runs on every LLM batch before build accepts it):
# 1. Every cited path:line exists at manifest.indexed_commit
# 2. Every flow edge matches Pass-1 call_graph.json (zero invented edges)
# 3. Every impact-map entry is the exact transpose of Pass-1 flow dependencies
```

- **Outcome:** Agents orient on any task via `vocabulary-map.md` → `flows/` → `impact-maps/` with verified file-and-line citations, while incremental MR builds touch only affected flows and preserve a clean snapshot cutoff.

### How to Apply Step by Step

1. Implement Pass 1 with deterministic static analysis (tree-sitter / language server / AST parser) to extract entry points, imports, call edges, and config key reads at a recorded Git commit SHA.
2. Generate reverse impact maps and live prod/staging config bindings directly from Pass 1 outputs so blast radius and runtime values are computed rather than guessed.
3. Run Pass 2 LLM sub-agents strictly over Pass 1 graph slices to write vocabulary maps, flow documents, and per-file summaries, then validate every batch with deterministic citation and edge checks.
4. Store the KB in Git, expose it to coding agents via a skill with explicit lookup rules (never load the whole symbol index; cite file and line), and wire merged MRs to open incremental knowledge MRs for service owners.

- **Where to use:** Actively developed, medium-to-large backend services with shared internal clients, live runtime configuration, non-obvious invariants, and frequent coding-agent sessions.
- **When NOT to use:** Small, self-contained repositories (<50 files) that fit cleanly inside an agent's direct exploration budget or throwaway prototypes whose architecture changes daily without stable owners.
- **Verification check:** Confirm `manifest.json` records an exact commit SHA, Pass 1 runs with zero LLM calls, the deterministic verifier rejects a deliberately fabricated file/line citation, and a 1-file MR rebuilds only the flows referencing that file.

### Trade-Offs

- **Two-pass deterministic + LLM build vs. pure LLM codebase indexing?** A two-pass build requires upfront investment in language-specific AST/call-graph extractors, but eliminates hallucinated links, enables cheap incremental updates on merged MRs, and yields substantially higher retrieval accuracy than LLM-guessed graphs.
- **Owner-reviewed knowledge MRs in Git vs. silent background KB auto-writes?** Opening knowledge MRs adds light review overhead for service owners, but keeps every change auditable, lets humans read the exact same source of truth as agents, and prevents unreviewed drift from poisoning plans.

### Common Mistakes & Anti-Patterns

- Dumping ever-growing markdown manuals into an agent's default system prompt without measuring whether new files help or crowd out critical instructions.
- Letting an agent load an entire file-summary/symbol index into context instead of searching it for targeted hits after checking the vocabulary map and flow docs.

### Knowledge Connections

- **[updates] ai-engineering** (rag-and-agents): Advances AIE Ch. 6 retrieval architectures for codebases by replacing flat chunk retrieval with a six-layer, deterministically parsed service knowledge graph versioned in Git.
- **[extends] legacy-code** (understanding-unfamiliar-code): Operationalizes Feathers' code-orientation workflow (tracing call paths and blast radius) as pre-computed, incrementally updated flow documents and impact maps for stateless AI agents.

---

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

## 4. Empirical Results Across 50 MRs: Context Outweighs Model Tier and Code-Derived Layers Lead

- **Original heading:** What we found
- **URL:** https://software-engineering-brain.vercel.app/articles/grab-replaying-merged-changes-kb#empirical-findings-context-vs-models

> **Plain idea:** Across 50 real backend MRs and five agent stacks from three providers, Grab's knowledge base boosted every single stack—so much that budget and previous-generation models with the KB beat the strongest frontier model without it. Layer-by-layer ablations revealed that computable code-derived layers (flow docs, impact maps, live config) delivered most of the gain.

### Full Theory & Reasoning

Grab executed a 50-MR replay sweep on a large, actively developed backend service across five distinct agent stacks spanning three model providers (Figure 3). Planning scores (out of 8) improved across the board, and context quality decisively outweighed model tier: Frontier model B rose from `6.4` without the KB to `7.2` with it (+0.8); Mid-tier model rose from `6.2` to `7.0` (+0.8); Frontier model A jumped from `5.9` to `7.1` (+1.2); Budget-tier model surged from `5.6` to `7.0` (+1.4); and Previous-generation mid-tier model climbed from `5.5` to `6.8` (+1.3). Every single stack equipped with the knowledge base (`6.8`–`7.2`) outperformed the strongest stack running without it (Frontier model B at `6.4`). Stronger baselines saw smaller marginal lifts, turning the classic architecture choice—paying for a bigger frontier model versus investing in structured service context—into a straightforward cost-optimization trade-off.

To pinpoint *which* parts of the knowledge base earned their keep, Grab ran an incremental layer ablation on one stack, enabling layers one at a time. Most of the uplift came from code-derived layers—specifically **flow documents, impact maps, and live configuration values**—while non-code layers (**decisions, glossary, and conventions**) contributed the remaining incremental gain. Grab emphasizes a subtle, high-leverage insight here: flow documents and impact maps contain nothing that is not already present somewhere in the repository. Their value lies in eliminating the repeated ad-hoc searching, symbol tracing, and guessing that every fresh agent session would otherwise repeat—and stripping out the run-to-run variance that exploration introduces.

That ablation yields a concrete build-order roadmap for engineering teams: if you build only one thing first, start with **flow documents and impact maps**, because they are computed directly from the code, can be deterministically verified, and drove the bulk of the score lift. Add non-code decisions and conventions second, once incremental update pipelines from merged MRs are already flowing smoothly.

Looking beyond averages at the per-MR score distribution on the stack Grab ran most often, the knowledge base improved plans on more than half of the 50 MRs and tied on almost all the rest. Perfect 8/8 full-mark plans nearly tripled, and the biggest rescue happened at the tail: the weakest quartile of plans jumped from roughly half marks (~50%) to roughly three-quarters (~75%). Breaking down the 50 MRs by rubric dimension (Figure 4) shows exactly where the lift occurred: **Found the right code** surged from `64%` to `88%` (+24 percentage points), **Understood the intent** jumped from `65%` to `86%` (+21pp), and **Was honest about uncertainty** rose from `54%` to `76%` (+22pp)—each gaining more than a fifth of its total range. Meanwhile, **Saw the risks** (`89%` → `94%`, +5pp) and **Planned verification** (`100%` → `100%`) were already at or near ceiling, leaving minimal headroom.

### Principle & Rule

- **Invest in Computable Context Before Upgrading Model Tiers:** Prioritize building verifiable code-derived context layers (flow documents, impact maps, live config bindings) before paying for pricier frontier models or curating manual prose wikis. *(Pre-computed structural context cuts search variance across sessions and lifts even budget and previous-generation models above frontier baselines—especially rescuing the weakest quartile of hard tasks.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Replayed 50 recent MRs from a large, actively developed backend service across 5 agent stacks from 3 model providers.
- Figure 3 exact scores out of 8 (without KB -> with KB): Frontier model B 6.4 -> 7.2; Mid-tier model 6.2 -> 7.0; Frontier model A 5.9 -> 7.1; Budget-tier model 5.6 -> 7.0; Previous-generation mid-tier model 5.5 -> 6.8.
- Every stack with KB beat the strongest stack without it (including budget-tier and previous-generation models); stronger baselines gained less; choosing between a bigger model and better context comes down to cost.
- Layer ablation on one stack: flow documents, impact maps, and live configuration values delivered most of the lift; decisions, glossary, and conventions added the rest. Flow docs and impact maps contain nothing the code does not already say, but save repeated searching, guessing, and variance.
- Recommended starting order: start with flow documents and impact maps (straight from code, computable and checkable), then add decisions and conventions once updates from merged MRs are flowing.
- Distribution on most-run stack: KB improved plans on >50% of MRs and tied on almost all the rest; plans with full marks nearly tripled; weakest quarter rose from about half marks to about three quarters.
- Figure 4 exact dimension percentages (50 MRs, one stack, without KB -> with KB): Found the right code 64% -> 88%, Understood the intent 65% -> 86%, Saw the risks 89% -> 94%, Planned verification 100% -> 100%, Was honest about uncertainty 54% -> 76%. Top three jumped by more than a fifth of their range.

**What we infer for engineering:**
- Because `Planned verification` sat at 100% even without the KB and `Saw the risks` started at 89%, Grab's rubric already shows ceiling saturation on those two dimensions—meaning future rubric iterations could tighten risk/test specificity (e.g., requiring exact blast-radius job names rather than generic test mentions) to regain discriminative power.
- The fact that Budget-tier + KB (`7.0`) matched Mid-tier + KB (`7.0`) and beat Frontier B without KB (`6.4`) unlocks tiered routing economics: organizations can deploy cheaper, faster models backed by a curated KB for routine planning and reserve frontier models for cross-service architecture or novel debugging.

*The phased KB investment and model-routing decision plan below is an original synthesis translating Grab's layer ablation and Figure 3 cost-performance curve into a practical engineering rollout.*

### Worked Example (Original Created Example): Phased Context-First Rollout & Layer-Ablation Budget Plan

- **Scenario:** An engineering org spends heavily on frontier coding models across 12 backend services yet still sees agents miss shared-client side effects and ask basic repo questions.
- **Implementation:** Roll out the KB in two empirically sequenced phases, running a 50-MR ablation after each phase to verify score lift and measure whether budget/mid-tier models + KB beat unassisted frontier baselines.

```text
PHASE 1 (Code-Derived High-Leverage Core — build first):
  - Deterministic Pass-1 parser -> Flow Documents + Reverse Impact Maps + Live Config bindings
  - Replay Check (50 MRs): Expect largest jumps in Found Right Code (+20pp), Intent (+20pp),
    Uncertainty Calibration (+20pp), and Weakest-Quartile rescue (~50% -> ~75%).

PHASE 2 (Non-Code Institutional Memory — add once incremental MR updates flow):
  - Distill Decisions, Glossary, Conventions from merged MRs, tickets, design docs, review threads
  - Replay Check (50 MRs): Verify incremental gain over Phase-1 baseline before shipping.

COST-ROUTING DECISION MATRIX (using Figure 3 empirical pattern):
  - Routine service planning: Budget/Mid-tier + KB (7.0/8) beats Frontier w/o KB (6.4/8)
  - High-stakes / complex MRs: Frontier + KB (7.2/8) for maximum ceiling.
```

- **Outcome:** Captures the majority of planning quality uplift early using verifiable static artifacts, avoids premature wiki bloat, and uses replay scores to right-size model spend.

### How to Apply Step by Step

1. Build and benchmark flow documents, impact maps, and live configuration bindings first before investing in scraping Slack threads or design docs.
2. Run an incremental layer-by-layer ablation on your 50-MR replay set so every KB layer proves positive marginal lift rather than riding along as dead weight.
3. Benchmark at least one budget/mid-tier stack alongside your frontier stack on the same 50 MRs to quantify the context-vs.-model cost frontier.
4. Track tail performance (weakest quartile, win/tie/loss ratio, full-mark rate) and per-dimension scores—not just the headline mean.

- **Where to use:** Prioritizing engineering investment between AI model spend, deterministic codebase indexing, and institutional knowledge capture across backend services.
- **When NOT to use:** Extrapolating exact numerical gaps (e.g., assuming a budget model always beats a frontier model on every task type) without running a local replay on your own codebase and task mix (such as deep code generation vs. service planning).
- **Verification check:** Verify your ablation report records mean score, weakest-quartile score, full-mark count, and per-dimension percentages for Base, +Code-Derived Layers, and +Non-Code Layers across at least two model tiers.

### Trade-Offs

- **Pay for frontier models without KB vs. build a service KB and run cheaper/mid-tier models?** Frontier models require zero upfront KB engineering, but cap out below even budget models with a strong KB (`6.4` vs. `7.0`) and incur recurring per-token premiums on every session; building a KB pays upfront engineering cost to lift all models permanently.
- **Start with code-derived layers vs. start by ingesting wikis/design docs?** Wikis and design docs are often stale and hard to verify, whereas flow documents, impact maps, and live config are deterministically grounded in the repo and delivered the majority of Grab's empirical uplift.

### Common Mistakes & Anti-Patterns

- Assuming 'the code already says everything' so pre-computed flow docs and impact maps are redundant—ignoring the search cost and stochastic variance agents suffer when rediscovering paths from scratch every session.
- Celebrating a small overall mean increase while ignoring that weakest-quartile performance stagnated or specific rubric dimensions stayed noisy.

### Knowledge Connections

- **[updates] ai-engineering** (rag-and-agents): Provides hard 2026 empirical proof that structured context quality dominates raw foundation-model tier on proprietary codebase planning.
- **[extends] ai-engineering** (inference-optimization): Shows a complementary cost-optimization lever alongside inference tuning: investing in verifiable service context lets budget-tier models (`7.0/8`) beat unassisted frontier models (`6.4/8`).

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

---

## Diagrams & Visual Models

### Figures 2 & 5 (Inspected Visuals) — Leak-Proof 6-Step Merged-MR Replay Loop & Material Knowledge Update Gate

- **What it shows:** End-to-end architecture connecting historical post-snapshot merged MRs to isolated pre-merge worktrees, scrubbed requests, paired Agent A vs. Agent B planning (1-line prompt delta), blind diff-grounded 8-point grading, paired reporting, and the ship-or-wait gate for material KB updates.
- **How to read:** Follow top-to-bottom for evaluation: each eligible merged MR splits into three strictly separated channels so the answer key never touches the worktree or prompt, then both agents plan under identical budgets before blind grading; follow the right/bottom branch to see how material KB changes reuse the same suite as a CI ship/wait gate.
- **Key insight:** The exact same leak-proof Git replay harness solves both initial measurement (does our KB beat code-only?) and continuous governance (did this new KB source or format silently regress agents?).

```text
                +-----------------------------------------------------+
                |   MERGED MR (merged strictly AFTER KB snapshot SHA) |
                |   Filtered: skip reverts, dep bumps, test-only,     |
                |   moves, outside-service, 1-file < ~15 LOC          |
                +----------+---------------+---------------+----------+
                           |               |               |
          +----------------+               |               +----------------+
          v                                v                                v
 +------------------+            +-------------------+            +-------------------+
 | SCRUBBED REQUEST |            | PRE-MERGE WORKTREE|            |    ANSWER KEY     |
 | Need + Outcome   |            | git parent_commit |            |   Merged Diff     |
 | (No paths/How)   |            | (No MR/history)   |            | (Kept OUTSIDE wt) |
 +--------+---------+            +---------+---------+            +---------+---------+
          |                                |                                |
          +---------------+----------------+                                |
                          | (Identical ask, repo & time budget;             |
                          |  ONLY 1 prompt line differs)                    |
                +---------+---------+                                       |
                v                   v                                       |
       +-----------------+ +----------------------+                         |
       |    AGENT A      | |       AGENT B        |                         |
       |   Code only     | | Code + KB Skill (6L) |                         |
       +--------+--------+ +----------+-----------+                         |
                | (Plan A)            | (Plan B)                            |
                +----------+----------+                                     |
                           v (Graded BLIND, 1 plan at a time)               |
                +-----------------------------------------------------------+
                |   DIFF-GROUNDED LLM GRADER (8 pts · 5 dims · award-only)  |
                |   Cap <=1 on Dims 1-2 if core decision punted to human    |
                +-----------------------------+-----------------------------+
                                              v
                +-----------------------------------------------------------+
                | PAIRED REPORT (avg repeats; timeouts separate, never = 0) |
                | paired_means() | better / tied / worse | largest_movers() |
                +-----------------------------+-----------------------------+
                                              |
      [Material KB Change: new source / format / auto-learned context]
                     +------------------------+------------------------+
                     v                                                 v
      +-----------------------------+                   +-----------------------------+
      |   SCORE HOLDS -> SHIPS      |                   |    SCORE DROPS -> WAITS     |
      | (Routine MR syncs keep      |                   | (Owner receives exact list  |
      |  flowing as usual)          |                   |  of regressed MRs + cites)  |
      +-----------------------------+                   +-----------------------------+
```

### Figures 3 & 4 (Inspected Visuals) — 50-MR Replay Benchmarks: Context Outweighs Model Tier & Per-Dimension Uplift

- **What it shows:** Exact side-by-side scores from Grab's 50-MR sweep: Panel A compares average plan scores out of 8 across all five agent stacks from three model providers (without vs. with KB); Panel B breaks down percentage of maximum points across all five rubric dimensions on one stack.
- **How to read:** In Panel A, compare the lowest green bar (+KB: 6.8) against the highest gray bar (no KB: 6.4) to see that context quality beat model tier across every stack. In Panel B, note the >20pp jumps on the three non-saturated dimensions versus ceiling effects on Risks (89%→94%) and Verification (100%→100%).
- **Key insight:** Every stack with the knowledge base (6.8–7.2) beat the strongest frontier model without it (6.4), driven primarily by +24pp in finding the right code, +21pp in intent, and +22pp in uncertainty honesty.

```text
PANEL A: AVERAGE PLAN SCORE OUT OF 8 (50 MRs · 5 STACKS · 3 PROVIDERS)
Legend: [....] Without KB   [####] With KB   | = Frontier B no-KB ceiling (6.4)
--------------------------------------------------------------------------------
Frontier model B     [................|   ] 6.4  ->  [##################] 7.2 (+0.8)
Mid-tier model       [............... |   ] 6.2  ->  [################# ] 7.0 (+0.8)
Frontier model A     [..............  |   ] 5.9  ->  [##################] 7.1 (+1.2)
Budget-tier model    [.............   |   ] 5.6  ->  [################# ] 7.0 (+1.4)
Prev-gen mid-tier    [.............   |   ] 5.5  ->  [################# ] 6.8 (+1.3)
                                      ^-- ALL 5 stacks WITH KB (6.8-7.2) beat 6.4!

PANEL B: SCORE SHARE PER RUBRIC DIMENSION (50 MRs · 1 STACK)
--------------------------------------------------------------------------------
Found the right code (0-2)  : 64% -> 88%  (+24pp)  [############.... -> #################.]
Understood the intent (0-2) : 65% -> 86%  (+21pp)  [#############... -> #################.]
Saw the risks (0-2)         : 89% -> 94%  (+5pp)   [################ -> ##################]
Planned verification (0-1)  : 100%-> 100% ( 0pp)   [################ -> ##################]
Honest on uncertainty (0-1) : 54% -> 76%  (+22pp)  [###########..... -> ###############...]
```

## Code-Only Exploration vs. Chunked Vector RAG / Guessed Graphs vs. Grab's Two-Pass Service KB

| Dimension | Code-Only Agent (No KB) | Chunked Vector RAG / LLM-Guessed Graph | Grab's Two-Pass Git Service KB |
| --- | --- | --- | --- |
| Structure & call paths | Re-discovers handlers from scratch every session with high variance | LLM-guessed links miss real edges; flat chunks lose call-graph topology | Pass-1 deterministic AST/call-graph extraction; LLM only narrates verified edges |
| Freshness & event ordering | Always reads current code, but blind to live config and history | Struggles with chronological order and which decision is still current | Git-versioned with recorded commit cutoff, live prod/staging config, and incremental MR sync |
| Blast radius & rationale | Often misses shared-client jobs (e.g., nightly reconciliation) and punts config/error choices to reviewers | Surface-similar snippets may miss reverse callers or cite superseded design docs | Reverse impact maps expose hidden callers; MR-distilled decision records explain 'why' (e.g., on-call tuning without deploy) |
| Empirical planning score & governance | 5.5–6.4 / 8 across 5 stacks; weakest quartile ~50%; no context gate | Underperformed code-built link graph in Grab's experiments; hard to gate deterministically | 6.8–7.2 / 8 across all 5 stacks; ~3× full marks; weakest quartile ~75%; material updates gated by 50-MR replay |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#evaluation-methodology** (2026-11-23): Adds a November 2026 production blueprint for Git-history backtesting ('merged-MR replay'): sealing four leakage paths (temporal KB cutoff, request scrubbing with LLM rewrite fallback, pre-merge worktree isolation, blind single-plan grading), applying an 8-point diff-grounded rubric with an open-decision cap, and excluding timeouts from numeric zeros.
- **[UPDATES] ai-engineering#rag-and-agents** (2026-11-23): Demonstrates across 50 backend MRs and five agent stacks from three providers that a two-pass deterministic service knowledge base (flow docs, reverse impact maps, live config, verified by static checks) beats both LLM-guessed graphs and chunked similarity search—lifting budget (7.0/8) and previous-gen models (6.8/8) above unassisted frontier models (6.4/8).
- **[CONFIRMS] philosophy-design#comments-describe-non-obvious** (2026-11-23): Confirms Ousterhout's principle in the AI-agent era: raw code shows where a limit is read, but only non-code decision records distilled from merged MRs explain why limits live in live configuration (so on-call engineers can raise them during incidents without deploying), preventing agents from hardcoding constants or punting settled decisions.
- **[UPDATES] legacy-code#understanding-unfamiliar-code** (2026-11-23): Updates Feathers' techniques for orienting in unfamiliar codebases for stateless AI teammates: pre-computed flow documents and reverse-indexed impact maps systematically surface hidden shared-client dependencies (such as a nightly reconciliation job) before any edit begins, raising 'Found the right code' from 64% to 88%.
