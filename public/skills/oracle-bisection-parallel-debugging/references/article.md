# Reference Article Sections for `oracle-bisection-parallel-debugging`

- Original source: https://www.anthropic.com/research/building-c-compiler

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

