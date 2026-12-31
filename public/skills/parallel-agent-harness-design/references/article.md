# Reference Article Sections for `parallel-agent-harness-design`

- Original source: https://www.anthropic.com/research/building-c-compiler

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

