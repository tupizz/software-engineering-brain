# ART-01 · Building a C compiler with a team of parallel Claudes

> How 16 autonomous coding agents built a 100k-line Rust C compiler capable of booting Linux 6.9—and why the test harness, not the prompt, unlocked parallelism.

- **Author / Organization:** Nicholas Carlini (Safeguards team) · Anthropic
- **Published:** 2026-02-05
- **Track:** AI-Native Software Engineering
- **Original Source:** https://www.anthropic.com/research/building-c-compiler
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/anthropic-parallel-c-compiler
- **Verification Proof:** 10/10 independent Q&A · Ledger 13/15 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Autonomous coding agents stall on long, multi-week engineering projects for three reasons: they stop to ask humans for input, single agents serialize work and drown in noisy test logs, and multiple parallel agents collide on the exact same blocking failure when tackling a monolithic integration target like the Linux kernel.
- **Target audience:** AI engineering leads, platform/DX engineers building coding-agent harnesses, CI/CD architects, and staff engineers evaluating autonomous multi-agent workflows for large codebases.
- **Central argument:** In long-running autonomous software engineering, the bottleneck shifts from writing prompts or orchestrating agent chatter to engineering the verification environment: near-perfect test verifiers, LLM-ergonomic logs and fast deterministic subsampling, decentralized git-lock coordination, and known-good reference oracles that turn one monolithic failure into many independent, parallelizable bugs.
- **Progression:** The article moves from single-agent autonomy (containerized infinite loop), to decentralized multi-agent coordination (bare git repo + lock files), to four hard-won harness engineering lessons (verifier quality, LLM ergonomics, GCC oracle partitioning, role specialization), and finally to an honest capability benchmark (2,000 sessions, $20k, concrete Opus 4.6 ceilings) and security risks of unverified autonomous code.

### How to Explain to Humans

Frame it as a factory-floor redesign, not a smarter chatbot story. Sixteen workers in isolated rooms sharing one git repo will all hammer the exact same broken gear unless you build a jig (the GCC oracle) that hands each worker a different isolated piece to test—and unless your gauges print one crisp error line instead of flooding the room with 10,000 lines of noise.

### How LLMs Should Operationalize This

Operationalize this article whenever designing or running autonomous coding-agent loops: enforce container isolation, use git-backed file locks instead of brittle central orchestrators, design test harnesses with terse stdout + grepable single-line ERROR logs + per-worker deterministic --fast subsampling, introduce a known-good reference oracle to split monolithic integration failures across workers, assign dedicated cleanup/review roles, and never treat a green test suite as sufficient proof of production security or optimality.

## Core Principles

- **The Verifier Defines Autonomous Truth:** An autonomous agent will relentlessly optimize whatever the test harness checks; any gap in the verifier becomes an unguarded failure mode or silent regression.
- **Design Test Harnesses for LLM Ergonomics:** LLMs suffer from context-window pollution and time blindness; harnesses must emit terse summaries, single-line grepable ERROR logs, pre-computed aggregates, and deterministic-per-worker fast subsamples.
- **Split Monolithic Failures with a Known-Good Oracle:** Parallel agents waste compute when every worker hits the same monolithic error; substituting a known-good reference implementation on random subsets gives each agent an independent bug to isolate and fix.
- **Minimal Git-Synchronized Task Locking:** Before building complex orchestrator agents, test whether a shared bare git repository plus task-lock files and fresh containers already coordinates parallel workers cleanly.
- **Pair Feature Agents with Specialized Quality Roles:** Because LLM feature writers frequently duplicate code and degrade structure, dedicate parallel agents to deduplication, performance, architectural critique, and documentation.
- **Passing Tests Do Not Equal Verified Production Software:** Autonomous test-passing artifacts still carry performance cliffs, architectural debt, and security exposure when no human has verified the generated code.

---

## 1. From Interactive Pair-Programming to Containerized Autonomous Loops

- **Original heading:** Enabling long-running Claudes
- **URL:** https://software-engineering-brain.vercel.app/articles/anthropic-parallel-c-compiler#autonomous-container-loop

> **Plain idea:** Interactive coding agents naturally stop and wait for human clarification. Wrapping the agent in a tiny infinite bash loop inside an isolated container forces it to finish one small task, commit, log its state, and immediately pick up the next without human hand-holding.

### Full Theory & Reasoning

Standard agent scaffolds like Claude Code are built around turn-by-turn human supervision: on a long problem, the model solves a slice and then pauses to ask a question, report status, or wait for guidance. That human round-trip caps project scope to whatever an operator can shepherd synchronously.

Carlini broke that ceiling with a bare-bones infinite loop (the Ralph-loop pattern): on every iteration, a shell script reads the current 6-character git commit SHA, opens a fresh log file (`agent_logs/agent_<COMMIT>.log`), and invokes Claude non-interactively with a standing prompt (`AGENT_PROMPT.md`) instructing it to decompose work into small pieces, track active work, decide what to tackle next, and keep iterating until the goal is met.

Container isolation is non-negotiable whenever running an agent unattended with `--dangerously-skip-permissions`. Even with a well-behaved prompt, autonomous shell access produces surprising operational accidents—Carlini observed Claude accidentally execute `pkill -9 bash`, terminating its own supervisor loop. Running inside a disposable container turns such mistakes from host catastrophes into harmless restarts.

### Principle & Rule

- **Stateless Loop, Persistent Repo State:** Run autonomous coding loops inside isolated containers with fresh sessions per cycle, storing all continuity in git commits, logs, and repo progress files rather than one endless chat context. *(Fresh container iterations prevent unbounded context drift and isolate process accidents, while git commits provide atomic checkpoints and auditable history.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Interactive scaffolds pause to ask questions, give status updates, or request clarification.
- The harness is a 10-line `while true` bash script reading `git rev-parse --short=6 HEAD`, logging to `agent_logs/agent_${COMMIT}.log`, and running `claude --dangerously-skip-permissions -p "$(cat AGENT_PROMPT.md)"`.
- Explicitly warns: run this in a container, not on your actual machine; in one run Claude accidentally ran `pkill -9 bash`, killing its own loop.

**What we infer for engineering:**
- A production version of this loop should add a budget cap (max sessions/dollars), a wall-clock timeout per session, and a restart supervisor outside the container so an in-container `pkill` cannot silently halt the fleet.
- Keying log filenames by `HEAD` commit hash alone can collide if a session finishes without creating a new commit; appending a UTC timestamp or monotonic run counter prevents log overwrites.

*The hardened Docker loop wrapper below is an original creation adapting Carlini's bare-bones bash loop with session timeout, timestamped logs, and spend/iteration guards.*

### Worked Example (Original Created Example): Hardened Autonomous Container Loop (Adapted from Carlini's Harness)

- **Scenario:** You want to run an unattended coding agent overnight on a benchmarked module without risking host files, infinite spend, or silent self-termination.
- **Implementation:** Keep the outer loop on the host (or container orchestrator) so each iteration launches a fresh ephemeral container with no network egress, a strict wall-clock timeout, and unique commit+timestamp log paths.

```text
#!/usr/bin/env bash
# Host-side supervisor: in-container pkill cannot kill this loop
set -euo pipefail
MAX_ITERS="${MAX_ITERS:-40}"

for i in $(seq 1 "$MAX_ITERS"); do
  COMMIT=$(git --git-dir=/srv/upstream.git rev-parse --short=6 HEAD)
  TS=$(date -u +%Y%m%dT%H%M%SZ)
  LOG="agent_logs/run_${i}_${COMMIT}_${TS}.log"

  docker run --rm --network=none \
    --cpus=4 --memory=8g \
    -v /srv/upstream.git:/upstream \
    -v "$PWD/AGENT_PROMPT.md:/prompt/AGENT_PROMPT.md:ro" \
    agent-sandbox:latest \
    timeout 25m bash -c '
      git clone /upstream /workspace && cd /workspace &&
      claude --dangerously-skip-permissions -p "$(cat /prompt/AGENT_PROMPT.md)"
    ' &> "$LOG" || true
done
```

- **Outcome:** Each session runs with zero host blast radius, cannot kill its outer supervisor, terminates cleanly if stuck, and leaves an auditable trace tied to exact commits.

### How to Apply Step by Step

1. Isolate execution inside a disposable container with `--network=none` (for clean-room/offline work) and CPU/memory caps.
2. Keep the loop supervisor outside the container or restart via container policy so accidental process kills do not stop progress.
3. Write a concise `AGENT_PROMPT.md` instructing the agent to break work into small atomic commits and maintain persistent progress files.
4. Add hard stops: max iterations, per-session timeout, and API budget alerts before launching unattended runs.

- **Where to use:** Long-horizon tasks with objective automated verification (compilers, migrations, test-backed refactors, protocol implementations).
- **When NOT to use:** Ambiguous product discovery, UI/UX taste decisions, security-critical auth/crypto code lacking formal verification, or any environment where `--dangerously-skip-permissions` touches real credentials or production networks.
- **Verification check:** Confirm the agent cannot reach host files or external networks from inside the sandbox, and verify that killing the inner shell spawns the next clean cycle without corrupting `/upstream`.

### Trade-Offs

- **Fresh container per iteration vs. persistent long-lived agent session?** Fresh containers pay a small orientation tax (reading READMEs and progress files) on every cycle, but eliminate runaway context rot, leaked background processes, and stale filesystem state.
- **Unattended infinite loop vs. human checkpoint every N sessions?** Pure autonomy maximizes throughput and exposes harness weaknesses quickly, but burns budget fast ($20k across ~2,000 sessions) if the verifier lets the agent chase the wrong objective.

### Common Mistakes & Anti-Patterns

- Running `--dangerously-skip-permissions` directly on a developer laptop or CI runner with production secrets mounted.
- Letting a single endless chat window accumulate 100+ tool turns instead of resetting context and persisting state to git.

### Knowledge Connections

- **[updates] ai-engineering** (rag-and-agents): Extends AIE Ch. 6 agent loop patterns from short interactive multi-step tool calls to multi-week, container-resetting autonomous engineering loops.
- **[confirms] pragmatic-programmer** (the-basic-tools): Confirms Pragmatic Programmer's emphasis on plain text, version control, and shell automation as the most durable glue for complex workflows.

---

## 2. Decentralized Multi-Agent Coordination via Bare Git and Task Locks

- **Original heading:** Running Claude in parallel
- **URL:** https://software-engineering-brain.vercel.app/articles/anthropic-parallel-c-compiler#decentralized-git-parallelism

> **Plain idea:** Instead of building a heavy central orchestrator agent or inter-agent chat protocol, Carlini connected 16 Dockerized agents to one bare git repo and used plain lock files in `current_tasks/` so git push conflicts naturally prevented two agents from working on the same task.

### Full Theory & Reasoning

Single-agent loops hit two structural walls as project scope grows: sequential throughput (one instance can debug only one failure at a time) and lack of specialization (one context juggling features, refactoring, performance, and docs).

Carlini's multi-agent architecture is deliberately bare-bones. A shared bare git repository is mounted into every agent's Docker container at `/upstream`. Each agent clones locally into `/workspace`, does work, merges updates from peers, and pushes back to `/upstream`. There is no central orchestrator agent, no message bus, and no rigid top-down task planner.

Mutual exclusion relies on optimistic concurrency via git itself: an agent claims a task by writing a lock file under `current_tasks/` (such as `current_tasks/parse_if_statement.txt` or `current_tasks/codegen_function_definition.txt`) and pushing. If two agents claim the same task simultaneously, git's synchronization rejects the second push, forcing the second agent to pull and pick a different task. When finished, the agent pulls from `/upstream`, resolves any merge conflicts itself, pushes its changes, deletes the lock file, and exits so the loop spawns a fresh container. When stuck, agents leave behind running notes documenting failed approaches and remaining work for the next session.

### Principle & Rule

- **Use Existing Atomic Primitives Before Inventing Orchestrators:** Coordinate parallel coding agents with optimistic git-backed task locks and shared repo artifacts before introducing a bespoke coordinator agent or inter-agent RPC layer. *(Git already provides atomic compare-and-swap on refs, complete audit history, and native merge workflows that frontier coding models know deeply—eliminating a whole class of orchestrator failure modes.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Single agents can only do one task at a time and cannot specialize simultaneously across features, docs, and code quality.
- Architecture: one bare git repo mounted at `/upstream`, each Docker container clones to `/workspace`, pushes changes back to `/upstream`.
- Locking algorithm: write a text file in `current_tasks/` (e.g., `current_tasks/parse_if_statement.txt`, `current_tasks/codegen_function_definition.txt`), rely on git synchronization on push to prevent double-claims, pull/merge/push/remove lock when done.
- Merge conflicts happen frequently, and Claude is capable of resolving them; no orchestrator agent or inter-agent communication channel is used; stuck agents maintain running docs of failed approaches.

**What we infer for engineering:**
- File-based locks in git can become stale if a container crashes mid-task without removing `current_tasks/<task>.txt`; adding lock TTLs (e.g., timestamp + agent ID inside the lock file and a sweeper rule for locks older than 2x timeout) prevents permanent task starvation.
- Decentralized task selection works best when the backlog is legible from tests and repo docs; when strategic product sequencing matters, a lightweight human-curated milestone queue beats pure agent self-selection.

*The optimistic git-lock claim script below is an original creation illustrating Carlini's `current_tasks/` synchronization protocol with stale-lock metadata.*

### Worked Example (Original Created Example): Optimistic Git Task-Lock Protocol (`current_tasks/`)

- **Scenario:** Eight containerized coding agents share a bare `/upstream` repository and need to claim independent bugs without a central task server.
- **Implementation:** Attempt to create a lock file with worker ID and expiry timestamp, commit, and push with `--atomic`. Non-fast-forward rejection immediately signals contention so the agent pulls and chooses another task.

```text
claim_task() {
  local task="$1" worker="$2"
  git pull --rebase origin main
  if [[ -f "current_tasks/${task}.txt" ]]; then return 1; fi
  printf 'worker=%s\nclaimed_at=%s\n' "$worker" "$(date -u +%s)" > "current_tasks/${task}.txt"
  git add "current_tasks/${task}.txt"
  git commit -m "lock: ${task} (${worker})"
  if ! git push origin main; then
    git reset --hard origin/main
    return 1  # Lost race: pick next unblocked task
  fi
}
```

- **Outcome:** Zero-infrastructure mutual exclusion across parallel workers with an automatic git history of who claimed, solved, or abandoned every task.

### How to Apply Step by Step

1. Initialize a shared bare git repository mounted at `/upstream` and clone fresh `/workspace` copies per worker container.
2. Reserve a `current_tasks/` directory for lock files and include clear claim/release instructions in `AGENT_PROMPT.md`.
3. Require agents to record failed approaches in a shared `PROGRESS.md` or `NOTES.md` when abandoning a task so peers do not repeat dead ends.
4. Add a stale-lock check (timestamp inside each lock file) so crashed containers do not block tasks indefinitely.

- **Where to use:** Fleets of 2–32 parallel coding agents working on a shared repository with independent work items or partitioned test failures.
- **When NOT to use:** Tightly coupled schema/API redesigns where every commit conflicts on the same 2 files, or massive fleets (>50 concurrent pushers) where main-branch push contention creates livelock.
- **Verification check:** Launch two workers concurrently targeting the same synthetic task and confirm exactly one push succeeds while the loser cleanly backs off and picks a second task.

### Trade-Offs

- **Decentralized git locks vs. a central orchestrator agent?** Decentralized locks avoid single-point bottlenecking, prompt-bloat in a manager context, and orchestration bugs, at the cost of weaker global roadmap prioritization and occasional merge-conflict churn.
- **Direct push to main vs. feature branches + merge queue?** Direct push keeps synchronization fast for research prototypes, but once regressions appear late in a project, a CI-gated merge queue becomes essential to stop broken commits from poisoning every peer.

### Common Mistakes & Anti-Patterns

- Over-engineering a multi-agent chat framework before verifying whether plain git locks and good tests solve the coordination problem.
- Allowing agents to fail silently without writing down attempted dead-ends, causing the next fresh container to repeat the exact same failed hypothesis.

### Knowledge Connections

- **[confirms] arch-hard-parts** (managing-distributed-workflows): Illustrates the orchestration-vs-choreography trade-off from SAHP Ch. 11 in multi-agent software engineering: lightweight choreography over shared state scales cleanly until global invariants require stricter gating.
- **[confirms] pragmatic-programmer** (concurrency): Reinforces PRAG Ch. 6 on decoupling concurrent workers via explicit synchronization boundaries instead of ad-hoc shared state mutations.

---

## 3. High-Quality Verifiers, Regression CI, and LLM-Ergonomic Harnesses

- **Original heading:** Write extremely high-quality tests & Put yourself in Claude's shoes
- **URL:** https://software-engineering-brain.vercel.app/articles/anthropic-parallel-c-compiler#verifier-and-llm-ergonomics

> **Plain idea:** Most of the human engineering work in an agent team goes into building the feedback environment—not writing code. Because LLMs drown in verbose logs and have no sense of time, test harnesses built for humans actively sabotage autonomous agents.

### Full Theory & Reasoning

An autonomous agent solves whatever objective the verifier actually measures. If the verifier is loose or incomplete, the agent will happily optimize the wrong thing. Carlini spent most of his effort curating high-signal compiler test suites, writing build/verification scripts for real open-source packages, observing specific agent failure modes, and turning each newly discovered failure into a targeted test. Late in the project, as the codebase reached ~100k lines, new features began repeatedly breaking working functionality—requiring a strict CI pipeline so commits could no longer introduce regressions.

Equally critical was redesigning test output for an LLM rather than a human reader. Every fresh container drops the agent into a large codebase with zero memory, so the harness mandates well-maintained READMEs and progress files to accelerate orientation.

Two inherent LLM limitations demanded concrete harness engineering: (1) Context window pollution—instead of printing thousands of bytes of compiler or test logs to stdout, the harness prints only a few summary lines, routes full output to files, formats failures as `ERROR <reason>` on a single line so `grep` finds them immediately, and pre-computes aggregate summary statistics so the agent does not waste tokens recounting; (2) Time blindness—because an LLM cannot feel minutes turning into hours, it will happily run exhaustive multi-hour suites on every edit. Carlini added infrequent progress output and a default `--fast` mode that runs a 1% or 10% random subsample. Crucially, the subsample is deterministic per agent (so one agent gets repeatable regression checks) yet randomized across VMs (so the 16-agent fleet still exercises the full test surface).

### Principle & Rule

- **Engineer Feedback Loops for Context and Time Constraints:** Cap test stdout to pre-computed summary lines, emit single-line `ERROR <reason>` logfile entries, default to per-worker deterministic `--fast` subsamples (1%–10%), and enforce full-suite CI regression gates before merging. *(Terse structured output preserves reasoning tokens, per-worker deterministic subsampling eliminates slow-test paralysis while keeping regression signal stable, and CI gates prevent late-stage feature-vs-regression thrashing.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Most human effort went into designing the tests, environment, and feedback loop rather than coding.
- Near the end of the project, new features frequently broke existing functionality, requiring a strict CI pipeline so commits could not break existing code.
- Context window pollution: print at most a few lines, log full details to files, write `ERROR` with the reason on the same line for `grep`, and pre-compute aggregate summary statistics.
- Time blindness: print incremental progress infrequently and provide a default `--fast` flag running a 1% or 10% random sample that is deterministic per-agent and random across VMs.
- Maintain extensive, frequently updated READMEs and progress files to help fresh zero-context containers orient quickly.

**What we infer for engineering:**
- Human-oriented test runners (colorized progress bars, nested multi-line stack traces, 5,000-line verbose diffs) act as a hidden tax on every coding agent—wrapping existing runners in an LLM-friendly CLI adapter pays off immediately across any repo.
- Seeding the `--fast` subsample from a stable `AGENT_ID` hash achieves the exact property Carlini describes: reproducible regression detection inside one worker plus full-corpus statistical coverage across the fleet.

*The LLM-ergonomic test runner wrapper below is an original creation implementing Carlini's terse summary, single-line `ERROR` logging, and per-agent deterministic `--fast` subsampling.*

### Worked Example (Original Created Example): LLM-Ergonomic Test Harness with `--fast` Per-Agent Deterministic Sampling

- **Scenario:** Your full integration test suite takes 45 minutes and emits 80 KB of stdout, causing coding agents to blow their context window and stall for hours per edit.
- **Implementation:** Wrap the test runner so `--fast` (default) deterministically selects 10% of test cases using the worker's `AGENT_ID` seed, writes single-line `ERROR <test> | <reason>` entries to a logfile, and prints only a 4-line aggregate summary to stdout.

```text
import hashlib, sys

def select_tests(all_tests, agent_id, rate=0.10, fast=True):
    if not fast:
        return all_tests
    # Deterministic per agent_id, uniform random across different agents
    return [t for t in all_tests if int(hashlib.sha256(f'{agent_id}:{t}'.encode()).hexdigest()[:8], 16) / 0xFFFFFFFF < rate]

# Logfile line format (grep-ready): ERROR codegen/switch_dense.c | exit=139 segfault at regalloc.rs:412
# Stdout output (4 lines max):
# SUMMARY mode=fast(10%) agent=worker-07 passed=418 failed=3 rate=99.29% elapsed=14.2s
# TOP_ERRORS: segfault=2, wrong_output=1 (full log: logs/test_worker-07.log)
# FIRST_ERROR: ERROR codegen/switch_dense.c | exit=139 segfault at regalloc.rs:412
# TIP: run `grep '^ERROR ' logs/test_worker-07.log | head -20`
```

- **Outcome:** Agent edit-test cycles drop from 45 minutes to ~14 seconds, stdout stays under 400 bytes, every agent catches its own regressions deterministically, and CI still enforces 100% pass rate on merge.

### How to Apply Step by Step

1. Audit current test runner output: redirect verbose traces to logfiles and cap stdout to pre-computed summary metrics (passed, failed, pass rate, top error categories).
2. Standardize logfile error lines to `ERROR <target> | <single-line-reason>` so agents can slice failures with `grep` instead of reading whole logs.
3. Add a default `--fast` mode sampling 1%–10% of tests deterministically per `AGENT_ID` (and randomly across workers) while keeping `--full` for CI merge gates.
4. Maintain a concise `README.md` + `PROGRESS.md` at repo root summarizing build commands, architecture map, and current failing clusters.
5. Turn every newly observed agent regression into a permanent automated CI gate.

- **Where to use:** Any repository where coding agents run tests iteratively, especially suites exceeding 60 seconds or producing >2 KB of console output.
- **When NOT to use:** Tiny sub-second unit test suites where running 100% of tests already completes instantaneously with minimal output.
- **Verification check:** Run the test harness twice under the same `AGENT_ID` (must run the exact same subset and emit <20 stdout lines) and under two different `AGENT_ID`s (must sample different subsets).

### Trade-Offs

- **Fast 1%–10% local subsampling vs. running the full suite before every commit?** Local `--fast` sampling prevents time-blind agents from burning hours on slow suites, while a strict CI full-suite gate catches the 90%–99% of regressions outside a single worker's local sample before they reach other agents.
- **Concise stdout summaries vs. full inline stack traces?** Full inline traces occasionally save one `grep` tool call on trivial single-bug runs, but catastrophically pollute context windows on large suites where hundreds of tests fail at once.

### Common Mistakes & Anti-Patterns

- Handing coding agents the same verbose, animated human test output with ANSI progress bars and 10,000-line dumps.
- Waiting until late in an autonomous build to add regression CI—allowing feature commits to silently break passing subsystems.
- Using purely random unseeded `--fast` sampling per run, which makes it impossible for a single agent to tell whether its edit fixed or broke a test.

### Knowledge Connections

- **[confirms] ai-engineering** (evaluation-methodology): Confirms AIE Ch. 3's core rule that evaluation pipelines drive system quality—and shows that for coding agents, the test harness IS the live reward function.
- **[confirms] legacy-code** (working-with-feedback): Directly echoes Feathers' Ch. 2 feedback-speed law: fast, reliable feedback loops are the prerequisite for safe change—now amplified by LLM time blindness.
- **[extends] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Extends FSA2's automated Fitness Functions concept to agentic workflows: CI regression gates and structured verifiers are the fitness functions that keep autonomous teams from drifting.

---

## 4. Breaking Monolithic Bottlenecks with a Known-Good Oracle and Role Specialization

- **Original heading:** Make parallelism easy & Multiple agent roles
- **URL:** https://software-engineering-brain.vercel.app/articles/anthropic-parallel-c-compiler#gcc-oracle-and-agent-roles

> **Plain idea:** When all 16 agents tried to compile the Linux kernel, every agent hit the exact same first bug and overwrote each other's fixes. Using GCC as an online known-good oracle to compile random subsets of kernel files gave every agent a different bug to isolate in parallel—and specialized roles cleaned up duplicate code, performance, and design.

### Full Theory & Reasoning

Parallelism is effortless when work decomposes naturally into independent failing checks: early on, hundreds of failing compiler tests let each agent grab a separate failure; after reaching a 99% pass rate, each agent tackled a distinct small open-source project (SQLite, Redis, libjpeg, MQuickJS, Lua).

That smooth scaling collapsed the moment the team targeted the Linux kernel. Compiling Linux is one giant monolithic integration task: all 16 agents hit the exact same first compilation/boot error, fixed it simultaneously, and overwrote one another's patches. Throwing 16x compute at a single unpartitioned bottleneck yielded ~1x progress.

Carlini's breakthrough was turning GCC into an online known-good reference oracle. A new test harness randomly compiled most of the Linux kernel with GCC and only a random subset of files with Claude's compiler. If the resulting kernel worked, Claude's subset was clean; if it failed, the harness narrowed down the fault by recompiling subsets with GCC until pinpointing the exact failing translation unit. Because each agent received a different random subset, 16 agents suddenly uncovered and fixed 16 different kernel bugs in parallel until Claude's compiler could build every file. Even then, one subtle exception remained: pairs of files that succeeded independently with GCC but failed when compiled together by Claude's compiler required classic delta debugging to isolate.

Parallelism also unlocked explicit role specialization to counter systematic LLM habits. Because LLM-written code frequently re-implements existing helpers, Carlini dedicated one agent specifically to coalescing duplicate code; another to optimizing compiler execution speed; a third to improving the efficiency of emitted machine code; a fourth to critiquing and refactoring the Rust codebase structure; and another to maintaining documentation.

### Principle & Rule

- **Differential Oracle Partitioning + Specialized Quality Agents:** When parallel agents collide on a monolithic integration target, mix a known-good reference oracle across random subsets of work units to create independent failure frontiers—then follow up with delta debugging for multi-unit interactions and dedicated deduplication/refactor agents. *(Random oracle substitution converts an O(1) serial bottleneck into O(N) independent parallel faults without requiring manual bug triage, while specialized maintenance roles prevent structural entropy.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- After 99% test-suite pass rate, agents parallelized across separate small projects: SQLite, Redis, libjpeg, MQuickJS, Lua.
- On Linux kernel compilation, all 16 agents hit the same bug, fixed it, and overwrote each other's changes.
- Fix: use GCC as an online known-good oracle, compiling most kernel files with GCC and a random subset with Claude's compiler, then narrowing failing subsets with GCC; finally use delta debugging to find pairs of files that failed together despite working independently.
- Specialized agent roles: (1) coalescing duplicate code, (2) compiler self-performance, (3) compiled output efficiency, (4) Rust design critique & structural refactoring, (5) documentation.

**What we infer for engineering:**
- This oracle-partitioning pattern generalizes far beyond compilers: during a legacy service rewrite (e.g., Ruby → Rust, monolith → microservice, old query engine → new engine), routing a random subset of endpoints/modules to the new implementation while the known-good old system handles the rest lets multiple agents isolate distinct bugs simultaneously.
- Cross-unit interaction bugs (where A works alone and B works alone, but A+B fails—such as ABI/calling-convention mismatches across object files) are a fundamental blind spot of single-unit oracle testing and always require a final integration/delta-debugging phase.

*The oracle-bisection harness pseudocode below is an original creation showing how Carlini's GCC random-subset bisection + pairwise delta debugging can be implemented for any compiler or service rewrite.*

### Worked Example (Original Created Example): Known-Good Oracle Random-Subset Bisection Harness

- **Scenario:** 12 parallel coding agents are porting a 400-module system from a reference implementation (Oracle) to a new implementation (Candidate), and all 12 keep colliding on the exact same boot crash.
- **Implementation:** Give each worker a distinct random subset of units compiled/executed by Candidate while Oracle handles the complement. When a worker's subset fails the end-to-end check, binary-search that subset against Oracle to isolate a single minimal failing unit to lock and fix.

```text
def isolate_failing_unit(all_units, worker_seed, candidate_ratio=0.15):
    subset = deterministic_sample(all_units, seed=worker_seed, ratio=candidate_ratio)
    if run_hybrid_build(candidate=subset, oracle=all_units - subset).passed:
        return None  # Worker's slice is clean; resample larger ratio
    # Binary-search subset down to 1 minimal failing unit
    lo_set = list(subset)
    while len(lo_set) > 1:
        mid = len(lo_set) // 2
        left, right = lo_set[:mid], lo_set[mid:]
        if not run_hybrid_build(candidate=left, oracle=all_units - set(left)).passed:
            lo_set = left
        elif not run_hybrid_build(candidate=right, oracle=all_units - set(right)).passed:
            lo_set = right
        else:
            # Pairwise/multi-unit interaction bug! Hand off to ddmin (delta debugging)
            return delta_debug_pair(lo_set, all_units)
    return lo_set[0]  # Unique failing unit -> lock current_tasks/<unit>.txt
```

- **Outcome:** All 12 workers simultaneously isolate and lock 12 distinct failing units instead of overwriting each other on bug #1, and cross-unit interaction bugs automatically trigger delta debugging.

### How to Apply Step by Step

1. Identify a known-good reference oracle (legacy compiler, old production service, reference library) that shares an ABI, wire protocol, or data contract with the new implementation.
2. Build a hybrid harness that substitutes the candidate implementation on a per-worker random subset of units while the oracle executes the rest.
3. On failure, bisect the failing subset down to a single unit and lock it via `current_tasks/<unit>.txt`; if neither half fails alone, run delta debugging (`ddmin`) to isolate the minimal interacting pair.
4. Assign at least 20%–30% of parallel agent slots to specialized maintenance roles (deduplication, performance, structural refactoring, documentation) so feature velocity does not turn into unmaintainable slop.

- **Where to use:** Compilers, transpilers, language/runtime ports, strangler-fig service rewrites, database query engine migrations, and any monolithic build with a trustworthy reference implementation.
- **When NOT to use:** Greenfield systems with no reference oracle or architectures where sub-units cannot be mixed at a clean boundary (incompatible ABI/state format).
- **Verification check:** Measure lock-collision rate across parallel workers before and after oracle partitioning (should drop sharply) and verify that deduplication/refactor agents reduce duplicate LOC without lowering test pass rate.

### Trade-Offs

- **All agents on features vs. reserving slots for deduplication, perf, and design critique?** All-feature fleets surge faster on Day 1, but LLMs systematically re-implement existing helpers; without dedicated cleanup/architecture roles, duplicate code compounds until late-stage regressions stall every agent.
- **Random subset oracle vs. static directory sharding?** Static sharding fails when 10 subsystems are clean and 1 subsystem hides 40 bugs; random subsetting automatically distributes workers across whichever units still fail.

### Common Mistakes & Anti-Patterns

- Spinning up 16 parallel agents against one monolithic end-to-end test without partitioning the failure surface—creating 16x token burn for 1x progress.
- Using an LLM-generated second implementation as the oracle instead of an independent, battle-tested reference implementation (cf. Dan Luu #02: the same model makes the same bug twice).

### Knowledge Connections

- **[confirms] philosophy-design** (working-code-isnt-enough): Confirms Ousterhout's Ch. 3 warning against tactical programming: feature-only coding agents behave like tactical tornadoes unless paired with explicit strategic refactoring and deduplication roles.
- **[extends] legacy-code** (the-seam-model): Uses object/compilation-unit boundaries as a giant link-level Seam to swap GCC in and out per file, turning Feathers' Seam Model into a parallel agent bug-isolation engine.
- **[extends] dan-luu-agentic-testing** (differential-testing-pitfalls): Contrasts sharply with Article #02: Carlini succeeded precisely because GCC is an independent decades-old oracle, whereas asking the same model to write two implementations reproduces identical bugs on both sides.

---

## 5. Empirical Results, Model Ceilings, and the Autonomous Verification Gap

- **Original heading:** Stress testing the limits of agent teams, Evaluation & Looking forward
- **URL:** https://software-engineering-brain.vercel.app/articles/anthropic-parallel-c-compiler#benchmark-limits-and-verification-risk

> **Plain idea:** Two weeks and nearly $20,000 bought a clean-room 100k-line Rust compiler booting Linux 6.9 and Doom—but the honest failure list (slower than GCC -O0, >60 KB x86 real-mode boot, incomplete assembler/linker, non-expert Rust, late-stage regressions) and Carlini's pentester warning prove that green tests are nowhere near production-ready verification.

### Full Theory & Reasoning

Carlini ran this compiler benchmark across the entire Claude 4 lineage to map capability thresholds: early Opus 4 models could barely produce a working compiler; Opus 4.5 crossed the threshold to pass large compiler test suites but still failed on large real-world projects; Opus 4.6 pushed through to compile real production software. Upfront, Carlini drafted the high-level requirements—a from-scratch optimizing compiler with zero external dependencies, GCC-compatible, able to compile the Linux kernel, and supporting multiple backends—and explicitly specified an SSA IR to enable multiple optimization passes, without going into any detail on how to implement it.

The headline numbers establish concrete economics for frontier autonomous engineering in early 2026: ~2,000 Claude Code sessions over two weeks, 2 billion input tokens, 140 million output tokens, and just under $20,000 in API spend. Operating completely offline (clean-room, zero internet access, Rust standard library only), the team produced ~100,000 lines of Rust implementing an SSA IR multi-backend compiler that achieves a 99% pass rate on major test suites (including the GCC torture tests) and compiles bootable Linux 6.9 on x86, ARM, and RISC-V alongside QEMU, FFmpeg, SQLite, PostgreSQL, Redis, and Doom.

Equally instructive are the exact boundaries where Opus 4.6 hit its ceiling despite heavy human effort to fix them: (1) 16-bit x86 real-mode boot code—Opus emitted functionally valid 16-bit x86 using 66/67 opcode prefixes, but the output exceeded 60 KB, breaching Linux's strict 32 KB limit, forcing a fallback callout to GCC for 16-bit real mode on x86 (whereas its `x86_32` and `x86_64` backends are its own, and ARM and RISC-V compile completely standalone); (2) assembler and linker were the very last components Claude began automating and remained incomplete/buggy (the demo video was produced with GCC's assembler and linker); (3) not a full drop-in GCC replacement for arbitrary projects; (4) generated binaries were less efficient than GCC with all optimizations disabled (`-O0`), even with all of Claude's optimizations enabled; (5) Rust code quality was reasonable but well below an expert Rust developer; and (6) near the 100k-line mark, adding features or bugfixes increasingly broke existing functionality.

Closing from his role on Anthropic's Safeguards team and prior background in penetration testing—exploiting vulnerabilities in products produced by large companies—Carlini frames the macro shift across four eras (IDE tab-completion → docstring-to-function completion → interactive pair-programming via Claude Code → autonomous agent teams) and issues a sobering warning: when no human sits in the loop reviewing code as it is written, seeing tests pass creates a dangerous illusion of completeness. Deploying software that no human has personally verified opens the door to subtle correctness and security vulnerabilities.

### Principle & Rule

- **Treat Autonomous Benchmarks as Ceiling Maps, Not Production Sign-Off:** Evaluate autonomous agent outputs across four separate axes—functional pass rate, non-functional efficiency, structural maintainability, and adversarial security—and require human or independent formal verification before production deployment. *(Passing 99% of functional tests can still hide >2x size blowups, sub-`-O0` runtime performance, non-idiomatic architecture, and exploitable security flaws.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Model progression: early Opus 4 barely functional → Opus 4.5 passed large test suites but failed real projects → Opus 4.6 built Linux 6.9. Upfront spec: from-scratch, dependency-free, GCC-compatible, multi-backend, with an SSA IR for optimization passes (no implementation detail specified).
- Metrics: nearly 2,000 sessions over 2 weeks, 2B input tokens, 140M output tokens, just under $20,000 total; clean-room offline (no internet), Rust stdlib only, 100k LOC, SSA IR, 99% pass rate including GCC torture tests; builds Linux 6.9 (x86/ARM/RISC-V), QEMU, FFmpeg, SQLite, Postgres, Redis, Doom.
- Limitations: 16-bit x86 real-mode output >60 KB vs. 32 KB Linux limit (uses 66/67 prefixes, calls out to GCC on x86 only; `x86_32` and `x86_64` compilers are its own, while ARM/RISC-V compile completely standalone); assembler & linker were the last bits automated and remain buggy (the demo video used GCC's assembler and linker); not a drop-in GCC replacement; output less efficient than GCC with optimizations disabled; Rust quality below an expert; late-stage regressions.
- Author is a researcher on Anthropic's Safeguards team with a prior penetration-testing background exploiting vulnerabilities in large-company products; four eras (tab-completion → docstring function body → interactive agents → autonomous agent teams); warns against deploying unverified autonomous software simply because tests pass.

**What we infer for engineering:**
- The ~14:1 input-to-output token ratio (2B input vs. 140M output) reveals where autonomous coding spend actually goes: reading code, docs, and logs repeatedly across container resets—making prompt caching and compact test logs direct cost multipliers.
- Because functional test suites do not enforce performance or size budgets unless explicitly asserted, any hard constraint (like Linux's 32 KB real-mode limit or latency/code-gen speed) MUST be encoded as a hard CI fitness function early—not bolted on after 100k lines exist.

*The 4-axis autonomous ship-readiness gate below is an original checklist translating Carlini's benchmark limitations and security warning into an engineering release gate.*

### Worked Example (Original Created Example): 4-Axis Production Release Gate for Autonomous Agent Outputs

- **Scenario:** An autonomous agent team hits 99% test pass rate on a new backend component and proposes opening a production PR.
- **Implementation:** Require four independent gates before merge: functional oracle parity, non-functional budget assertions (latency/binary size/memory vs. baseline), human architectural review of module boundaries, and adversarial security audit (fuzzing + threat model).

```text
AUTONOMOUS RELEASE GATE (MUST PASS ALL 4 AXES):
[1] Functional Correctness : 100% CI regression suite + differential oracle parity
[2] Non-Functional Budgets : p99 latency / binary size / throughput >= baseline threshold
    (e.g., fail CI if real-mode image > 32 KB or throughput < baseline * 0.95)
[3] Structural Review      : Human sign-off on module seams, invariants & duplicate code
[4] Adversarial Security   : Independent fuzzing / SAST / human threat-model review
    (Rule: NEVER deploy security-sensitive code solely because unit tests are green)
```

- **Outcome:** Prevents teams from mistaking functional test coverage for production readiness, catching performance cliffs and security blind spots before deployment.

### How to Apply Step by Step

1. Encode hard non-functional constraints (size limits, latency budgets, memory ceilings) into the CI verifier on Day 1—do not rely on functional tests alone.
2. Track input-to-output token ratio and cost per resolved bug so context bloat or thrashing surfaces immediately.
3. Audit every 'fallback' or workaround an agent introduces (like calling out to GCC for 16-bit x86) so hidden dependencies never ship unnoticed.
4. Mandate human architectural and security verification before deploying any autonomously written code to production.

- **Where to use:** Any engineering organization evaluating autonomous coding agents for production systems, major rewrites, or capability benchmarks.
- **When NOT to use:** Throwaway prototypes or local learning spikes where production security, performance parity, and long-term maintainability are explicitly out of scope.
- **Verification check:** Verify that every production release generated by agents has explicit pass/fail evidence across all four axes (functional, non-functional budget, structural review, security review) with no undocumented fallbacks.

### Trade-Offs

- **Allow pragmatic fallback to legacy tool vs. insist on 100% pure rewrite?** Calling GCC for x86 16-bit real-mode boot unblocked Linux 6.9 booting cleanly while ARM/RISC-V stayed standalone—pragmatic boundaries beat dogmatic perfection as long as the fallback is explicitly documented and tested.
- **High-autonomy agent spend ($20k API) vs. human engineering team?** $20,000 is far cheaper than a human compiler team for reaching a bootable 100k-line prototype, but total cost of ownership must still budget human verification, performance optimization, and security hardening.

### Common Mistakes & Anti-Patterns

- Equating a 99% functional test pass rate with production security, performance parity, or clean architecture.
- Overlooking silent 'cheat' fallbacks where an agent shells out to an existing tool to satisfy a test suite without meeting the underlying constraint.

### Knowledge Connections

- **[updates] ai-engineering** (evaluate-ai-systems): Updates AIE Ch. 4 with 2026 empirical economics (2B input / 140M output tokens, $20k) and demonstrates that agentic coding evals must measure non-functional limits (code size, runtime speed, regressions), not just pass rates.
- **[confirms] fundamentos-arq** (architecture-characteristics-defined): Confirms FSA2 Ch. 4: functional behavior alone is never enough—architecture characteristics (performance, size bounds, security, maintainability) collapse unless explicitly governed.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirms PRAG Ch. 4 (Pragmatic Paranoia): never trust code—human or AI—solely because happy-path tests passed; enforce contracts, assertions, and adversarial verification.

---

## Diagrams & Visual Models

### Figure 1 (Inspected Hero Visual) — Parallel Failure-Surface Convergence via Oracle Partitioning

- **What it shows:** Three side-by-side 10×10 green grids containing shrinking clusters of orange 2×2 failing blocks: 8 orange blocks in panel 1, 5 in panel 2, and 1 remaining in panel 3.
- **How to read:** Read left to right as time progresses across parallel agent iterations: green cells represent compilation units passing cleanly (or compiled by GCC oracle), while isolated orange clusters represent distinct failing file subsets claimed and eliminated independently by parallel Claude workers.
- **Key insight:** Parallelism succeeds only when failures are spatially separated across the grid so 16 agents shrink 8→5→1 independent orange blocks concurrently instead of colliding on one shared blocker.

```text
PHASE 1 (Early Kernel Build)    PHASE 2 (Oracle Bisection)      PHASE 3 (Near Convergence)
+------------------------+      +------------------------+      +------------------------+
| [X] .  . [X] .  .  .   |      |  . [X] .  .  .  .  .   |      |  .  .  .  .  .  .  .   |
|  . [X] .  .  . [X] .   |  ->  |  .  .  . [X] .  .  .   |  ->  |  .  .  .  . [X] .  .   |
|  . [X] . [X] .  . [X]  |      |  . [X] .  .  .  . [X]  |      |  .  .  .  .  .  .  .   |
| [X] . [X] .  . [X] .   |      |  .  . [X] . [X] .  .   |      |  .  .  .  .  .  .  .   |
+------------------------+      +------------------------+      +------------------------+
   8 independent faults            5 remaining faults             1 final edge-case fault
   (each locked by a worker)       (GCC oracle isolates rest)     (+ pairwise delta debug)
```

### Architecture Schematic (Original Synthesis) — 16-Agent Bare-Git Lock & GCC Oracle Harness Topology

- **What it shows:** How 16 ephemeral Docker containers loop autonomously against a shared `/upstream` bare git repo using `current_tasks/` locks, LLM-ergonomic `--fast` test runners, a GCC online oracle for Linux kernel subset bisection, and strict CI regression gates.
- **How to read:** Follow each worker container top-to-bottom: clone `/upstream` → claim lock in `current_tasks/` → run hybrid GCC/Claude oracle harness with terse `--fast` logs → fix isolated bug or specialized role task → resolve merge conflicts → pass CI regression gate → push and reset container.
- **Key insight:** Zero central orchestrator is needed when git refs enforce lock atomicity and the oracle harness guarantees non-overlapping failure frontiers.

```text
                    +------------------------------------------+
                    |       SHARED BARE GIT (/upstream)        |
                    |  src/  |  README/PROGRESS  | current_tasks/ |
                    +--------------------+---------------------+
                                         |
              +--------------------------+--------------------------+
              | (git clone / push lock)  |                          |
              v                          v                          v
   +---------------------+    +---------------------+    +---------------------+
   | Docker Worker 01..11|    | Docker Worker 12..14|    | Docker Worker 15..16|
   | Bugfix / Feature    |    | Perf / Dedup Roles  |    | Rust Design & Docs  |
   +----------+----------+    +----------+----------+    +----------+----------+
              |                          |                          |
              v                          +-------------+------------+
   +---------------------------------------------------+------------+
   |                LLM-ERGONOMIC VERIFIER HARNESS                  |
   | - --fast: 1%/10% deterministic-per-agent, random-across-VMs    |
   | - Terse stdout (<=4 lines) + single-line `ERROR <reason>` log  |
   | - Hybrid GCC Oracle: GCC builds (1-p) kernel, Claude builds p  |
   | - Pairwise Delta Debugging + Strict CI Full Regression Gate    |
   +----------------------------------------------------------------+
```

## Single-Agent Loop vs. Naive Parallel Agents vs. Oracle-Partitioned Agent Team

| Dimension | Single Autonomous Agent | Naive 16 Parallel Agents | Carlini's Oracle-Partitioned Team |
| --- | --- | --- | --- |
| Monolithic target (Linux kernel) | Slow serial progress (1 bug at a time) | All 16 hit bug #1 and overwrite each other | GCC oracle gives each agent a distinct random failing file |
| Coordination overhead | None | Severe merge thrashing on same lines | Minimal: bare git + `current_tasks/` locks + self-merged conflicts |
| Test feedback loop | Often stalled by verbose logs & time blindness | 16× compute wasted running slow verbose suites | Terse stdout, grepable `ERROR` logs, per-agent `--fast` 1%–10% sampling + CI gate |
| Code quality trajectory | Context rot and growing duplication | Rapid duplicate helpers across workers | Dedicated roles for deduplication, perf, Rust design critique, and docs |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#rag-and-agents** (2026-02-05): Demonstrates in Feb 2026 that container-resetting multi-agent teams with git locks and differential reference oracles can scale autonomous coding to 100k LOC (~2,000 sessions, $20k), shifting the primary engineering lever from prompt wording to verifier and harness ergonomics.
- **[CONFIRMS] ai-engineering#evaluate-ai-systems** (2026-02-05): Confirms that high functional pass rates (99% GCC torture tests) still mask severe non-functional gaps (sub-`-O0` code speed, 60 KB vs. 32 KB real-mode boot limit, and unverified security risks), proving evals must include non-functional budgets and human audits.
- **[UPDATES] legacy-code#the-seam-model** (2026-02-05): Extends Feathers' Seam Model to AI agent teams: compilation-unit seams allow mixing a known-good oracle (GCC) with candidate code across random subsets so 16 agents isolate distinct bugs simultaneously.
- **[CONFIRMS] philosophy-design#working-code-isnt-enough** (2026-02-05): Confirms Ousterhout's tactical-vs-strategic thesis under AI code generation: without dedicated deduplication and Rust-design-critique agents, autonomous feature agents re-implement helpers and hit a late-stage regression ceiling.
