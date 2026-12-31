# ART-08 · Selective Test Execution at Stripe: Fast CI for a 50M-line Ruby monorepo

> How Stripe cuts CI execution to ~5% of tests on average (0.5% median) and <10% compute spend across 50,000 weekly builds using LD_PRELOAD open-syscall interception, roaring bitmaps, hashdeep, and Monotonic Revision IDs.

- **Author / Organization:** Aditya Anchuri (Tech Lead, Ruby Infra Platform) · Stripe
- **Published:** 2026-04-09
- **Track:** AI-Native Software Engineering
- **Original Source:** https://stripe.dev/blog/selective-test-execution-at-stripe-fast-ci-for-a-50m-line-ruby-monorepo
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/stripe-selective-test-execution
- **Verification Proof:** 10/10 independent Q&A · Ledger 14/18 extracted (1 skipped)

## Understanding the Article

- **Problem solved:** Running a 100,000-file, 1.2M-unit Ruby test suite across 50,000 weekly builds (a rate accelerating further with AI-assisted coding) is economically and operationally untenable—yet static dependency analysis fails in Ruby because metaprogramming, dynamic dispatch, environment-driven branches, and non-Ruby inputs (YAML, JSON, fixtures, templates, generated files) cause dangerous underselection or slow overselection.
- **Target audience:** Developer productivity and CI/CD platform engineers, monorepo infrastructure architects, staff engineers operating large dynamic-language test suites (Ruby, Python, JS/TS), and engineering leaders scaling verification pipelines for AI-accelerated commit rates.
- **Central argument:** To make selective test execution both fast and safe in a massively dynamic monorepo, stop guessing dependencies statically and stop paying per-line execution tracing costs: instead, observe actual OS-level `open` syscalls via an `LD_PRELOAD` interceptor with hierarchical scopes, invert those logs into roaring bitmaps (3B data points), detect both tracked and generated file changes with `hashdeep`, layer pragmatic safety guardrails, and anchor every build deterministically with a single-query Monotonic Revision ID baseline.
- **Progression:** The article establishes Stripe's 50M-line scale and AI-driven CI volume growth, explains why static analysis breaks on Ruby and introduces the `LD_PRELOAD` `file_access_interceptor`, details syscall edge cases, hot-path performance, and hierarchical scopes, walks through the distributed scheduler pipeline and 3B-entry roaring-bitmap index, explains `hashdeep` change detection and special-case guardrails, and finishes with MongoDB + Monotonic Revision IDs for reproducible baselines and four portable design rules.

### How to Explain to Humans

Think of a 100,000-room warehouse where reading blueprints (static analysis) misses hidden side doors and paper checklists (YAML, fixtures). Instead of installing slow motion-capture cameras on every step (code coverage), Stripe puts a featherweight door sensor (`LD_PRELOAD` on `open`) at every doorway, writes down which rooms each inspector actually entered, packs that map into a compact bitmap index, and when a room changes, only dispatches the inspectors who ever opened that door—plus a few mandatory patrols.

### How LLMs Should Operationalize This

Apply this architecture whenever designing or troubleshooting selective test execution (test impact analysis) in dynamic-language or polyglot monorepos: observe file opens at the OS syscall boundary (`LD_PRELOAD` propagated to children) rather than parsing ASTs or tracing line execution; keep hot-path interception to append-only per-process temp logs; attribute accesses with a hierarchical scope stack (`r` root -> test file); invert logs into roaring bitmaps for fast multi-file unions; hash the full workspace (git + generated artifacts) via `hashdeep`; enforce explicit guardrails (previously failing tests, mandatory globbing tests, selective linters); and fetch reproducible baselines via a single DB query keyed by Monotonic Revision IDs.

## Core Principles

- **Choose a Dependency Signal Robust to Language Dynamism:** In dynamic languages with metaprogramming, config-driven branches, and non-code assets, observing actual runtime file accesses beats brittle static import graphs.
- **Instrument at the Syscall Boundary, Not Per-Line Execution:** Intercepting OS-level `open` syscalls and appending raw records off the hot path captures code and non-code dependencies at a fraction of execution-tracing overhead.
- **Model Global Dependencies Honestly via Scope Stacks:** Hierarchical scopes (`root -> test file`) ensure shared preloaded primitives automatically expand blast radius to all dependent tests rather than hiding global coupling.
- **Serve Reproducible Baselines via Monotonic Single-Query Metadata:** Ordering completed selection datasets by Monotonic Revision IDs in a database eliminates slow git-history walks at build start and makes every selection deterministically debuggable.
- **Layer Pragmatic Guardrails Over Algorithmic Selection:** Pure file-diff intersection misses directory globs, breaks developer expectations on prior failures, and over-triggers repo-wide linters; explicit overrides close all three gaps.

---

## 1. 50M-Line CI Scale and Dynamic File-Access Interception via LD_PRELOAD

- **Original heading:** Introduction & Building a dependency graph by intercepting file opens
- **URL:** https://software-engineering-brain.vercel.app/articles/stripe-selective-test-execution#ste-scale-and-dynamic-file-interception

> **Plain idea:** When a monorepo hits 50 million lines of Ruby and 50,000 weekly builds (accelerated by AI adoption), static dependency graphs fail on metaprogramming and config files. Stripe solves this dynamically with a lightweight C++ `LD_PRELOAD` shared library (`file_access_interceptor`) that records every file a test actually opens—including across forked child processes.

### Full Theory & Reasoning

Stripe's Ruby monorepo spans roughly 50 million lines of code backed by ~100,000 Ruby test files and ~1.2 million test units. Executing the entire suite sequentially end to end would take four months; even across massively parallel workers finishing in minutes, Stripe runs around 50,000 builds per week—a volume growing steadily as AI adoption accelerates commit rates and engineering throughput. Selective Test Execution (internally 'STE') keeps CI fast and economical by running roughly 5% of the full Ruby test suite on average, with a median of 0.5% (at least half of builds run under 0.5% of tests, often a few hundred tests for a typical change), spending under 10% of the compute of an 'always run everything' strategy without sacrificing safety.

While static dependency analysis—parsing source files and following explicit imports—works well in ecosystems with strict module boundaries (including other codebases inside Stripe), Ruby retains runtime escape hatches that defeat general static prediction even with strict internal conventions. Specifically, Aditya Anchuri highlights three blockers: (1) metaprogramming and dynamic dispatch alter runtime behavior dynamically; (2) configuration and environment variables decide which code branches execute; and (3) tests routinely depend on non-Ruby artifacts such as YAML/JSON configs, templates, fixtures, and generated artifacts. Any static approximation therefore fails in one of two directions: dangerous underselection (missing a real dependency and skipping a test that should fail) or slow overselection (conservatively collapsing toward 'run everything').

Instead of predicting what a test might touch, Stripe records what each test actually touched at runtime and reruns tests whose previously opened files intersect with changed files. A file-level dependency graph yields two critical advantages: it captures non-Ruby inputs automatically and operates at very low overhead compared to per-line code execution tracing. The core mechanism is `file_access_interceptor`, an in-house dynamically linked C++ shared library injected via `LD_PRELOAD` that performs exactly three jobs: (1) exposing an external API so the test runner sets the active execution 'scope' for the currently running test; (2) intercepting OS-level `open` syscalls (and variants) to map every opened path to the active scope; and (3) propagating `LD_PRELOAD` into forked or spawned subprocesses (which the author analogizes to a worm or virus) so child-process file reads are still attributed to the parent test's scope.

### Principle & Rule

- **Observe Runtime File I/O Instead of Guessing Dynamic Imports:** When a language permits metaprogramming, config-driven dispatch, or non-code test inputs, derive test dependencies by intercepting OS file opens across the entire process tree rather than relying solely on static AST analysis. *(File-open observation automatically captures dynamic code loads, fixtures, YAML/JSON configs, and subprocess reads without risking silent underselection or prohibitive per-line tracing overhead.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Author Aditya Anchuri is the tech lead of the Ruby Infra Platform team at Stripe (published 2026-04-09).
- Stripe's Ruby monorepo is on the order of 50M lines of Ruby code, ~100,000 Ruby test files, ~1.2M test units; sequential end-to-end execution would take four months; Stripe runs ~50,000 builds/week, increasing with AI adoption accelerating commit rates.
- STE runs ~5% of the full Ruby test suite on average (median 0.5%; Fig. 1 notes at least half of builds execute <0.5% of tests), spending <10% in compute compared to running everything; typical changes run a few hundred tests instead of 100,000.
- Static analysis works for other Stripe codebases with explicit boundaries, but fails in Ruby due to metaprogramming/dynamic dispatch, config/environment-driven branching, and non-Ruby inputs (YAML, JSON, templates, fixtures, generated artifacts), failing via dangerous underselection or slow overselection.
- `file_access_interceptor` is an in-house dynamically linked C++ shared library loaded via `LD_PRELOAD` that (1) provides an external API for the test runner to set scopes, (2) intercepts `open` syscalls and variants, and (3) propagates `LD_PRELOAD` into forked/spawned child processes (analogous to a worm or virus).

**What we infer for engineering:**
- AI-assisted coding changes CI economics non-linearly: as agents and engineers push smaller, more frequent PRs, median test selectivity (<0.5%) matters far more than worst-case build time because build frequency multiplies every minute saved.
- Propagating `LD_PRELOAD` across `execve` requires intercepting or preserving the environment array in `exec*` wrappers (or sanitizing against child scripts that clear `LD_PRELOAD`), otherwise helper CLIs spawned by tests become invisible blind spots.

*The conceptual C++ `LD_PRELOAD` interceptor skeleton below is an original pedagogical illustration of Stripe's three-part `file_access_interceptor` design (`open`/`openat` hook, scope API, and `LD_PRELOAD` propagation).*

### Worked Example (Original Created Example): Minimal LD_PRELOAD File-Access Interceptor with Child Propagation

- **Scenario:** A Python or Ruby test suite reads YAML fixtures and shells out to a helper script; static import graphs miss both the YAML file and the helper script's template reads.
- **Implementation:** Load a small C++ shared library with `LD_PRELOAD` that wraps `open`/`openat` via `dlsym(RTLD_NEXT, ...)`, reads the active scope exposed by the test runner API, appends `(scope, path)` to a per-PID log file, and ensures `LD_PRELOAD` stays present in `execve` environments.

```text
// Conceptual C++ LD_PRELOAD interceptor (illustrative, non-Stripe code)
extern "C" void ste_set_scope(const char* scope); // Called by test runner via FFI

int openat(int dirfd, const char* pathname, int flags, ...) {
  static auto real_openat = reinterpret_cast<decltype(&openat)>(dlsym(RTLD_NEXT, "openat"));
  if (pathname && is_inside_repo(pathname)) {
    append_pid_log(current_scope(), pathname); // Cheap buffered write only
  }
  mode_t mode = 0;
  if (flags & O_CREAT) { va_list ap; va_start(ap, flags); mode = va_arg(ap, mode_t); va_end(ap); }
  return real_openat(dirfd, pathname, flags, mode);
}
// In execve(...) wrapper: preserve LD_PRELOAD=libfile_access_interceptor.so
// so forked/spawned child processes continue attributing opens to current_scope().
```

- **Outcome:** Every Ruby source file, YAML fixture, JSON schema, and subprocess-read template is recorded automatically under the executing test's scope with negligible CPU cost.

### How to Apply Step by Step

1. Audit whether static import analysis already covers your language cleanly (e.g., Go/Rust with strict module graphs); switch to dynamic file-open interception when metaprogramming, dynamic dispatch, or non-code assets dominate.
2. Implement a thin `LD_PRELOAD` (Linux) shared library wrapping `open`, `open64`, `openat`, and `fopen`/libc entry points relevant to your runtime.
3. Expose a tiny C/FFI API (or environment/shared-memory hook) so the test runner signals scope transitions before and after each test file.
4. Verify child-process propagation by writing an integration test that forks/execs a subprocess reading a fixture and confirming the fixture maps back to the parent test scope.

- **Where to use:** Large dynamic-language monorepos (Ruby, Python, Node/JS, PHP) running on Linux CI workers where test suites rely heavily on runtime loading, configs, fixtures, and helper subprocesses.
- **When NOT to use:** Small repositories where the full test suite finishes in under 1–2 minutes, or strictly compiled single-binary projects (e.g., statically linked Go/Rust without runtime fixtures) where build-system dependency graphs like Bazel already provide exact static selectivity.
- **Verification check:** Run a shadow validation over 1 week of commits comparing STE-selected runs against full-suite runs and measure false-negative rate (escaped failures) alongside mean and median % of tests executed.

### Trade-Offs

- **Dynamic OS file-open interception vs. static AST/import dependency analysis?** Static analysis works before execution and needs no baseline runs, but underselects dynamic dispatch, config-driven branches, and YAML/fixture files in Ruby; dynamic `open` interception captures all runtime reads accurately at the cost of maintaining a fresh baseline index and handling non-`open` edge cases.
- **File-level `LD_PRELOAD` interception vs. VM/interpreter per-line code coverage tracing?** Per-line coverage gives finer granularity (method/line level) but imposes heavy CPU overhead on interpreted VMs and still misses non-Ruby assets like YAML and templates; file-level `open` interception is language-agnostic, ultra-cheap, and catches every file read by the process tree.

### Common Mistakes & Anti-Patterns

- Trusting static import graphs alone in Ruby/Python monorepos, silently skipping tests broken by YAML configs, fixtures, or metaprogrammed hooks.
- Intercepting `open` only in the parent test process without propagating `LD_PRELOAD` into forked/spawned subprocesses, creating invisible dependency gaps.

### Knowledge Connections

- **[confirms] legacy-code** (working-with-feedback): Confirms Feathers' principle that fast, safe test feedback loops are essential for high-velocity change—showing how Stripe preserves minute-scale feedback even as AI adoption drives 50,000 builds/week.
- **[extends] legacy-code** (the-seam-model): Uses POSIX dynamic linking (`LD_PRELOAD`) as a clean link-time Seam to observe every file dependency across a 50M-line Ruby codebase without modifying application code.

---

## 2. Hot-Path Syscall Performance, Hierarchical Scopes, and Non-Open Edge Cases

- **Original heading:** Edge cases with instrumenting open syscalls, Making interception fast & Scopes
- **URL:** https://software-engineering-brain.vercel.app/articles/stripe-selective-test-execution#syscall-hot-path-scopes-and-edge-cases

> **Plain idea:** Intercepting every `open` syscall only stays fast if the hook does almost nothing—just appending a line to a per-process temp log. Dependencies are attributed using a hierarchical scope stack (`r` root -> test file) so shared preloaded files honestly trigger full runs, while directory-globbing tests that don't `open` new files are marked mandatory.

### Full Theory & Reasoning

Intercepting `open` is uniquely powerful for dynamically interpreted languages like Ruby because every piece of code or configuration a process depends on must be accessed during its runtime lifecycle. Anchuri explicitly contrasts this with compiled languages (barring dynamic linking), where source file dependencies are statically baked into compiled binaries during compilation rather than opened at test runtime. Even in Ruby, however, `open` interception has a concrete blind spot: tests that rely on directory globbing or file discovery can change behavior when a brand-new file is added to a directory without ever having `open`-ed that file on a previous run. At Stripe, only a small, limited set of tests behave this way—typically codebase health tests performing linting rather than verifying production behavior—so STE classifies them as 'mandatory' and selects them unconditionally regardless of the selectivity algorithm.

Performance inside the `open` hook is make-or-break: Ruby tests at Stripe's scale already consume massive CPU, so heavyweight instrumentation would erase STE's compute savings. Stripe's core engineering rule is 'do almost nothing inside `open`.' On the hot syscall path, `file_access_interceptor` strictly appends a raw record to a per-process log file stored under a temp directory—avoiding locks, cross-process coordination, deduplication, or indexing during test execution. All expensive work (aggregation, indexing, inversion) happens asynchronously outside the hot syscall path.

Because STE selects tests at the **test file level**, attribution uses a clean hierarchical **scope stack**. Every process starts in the root scope, labeled simply `r`. When the test runner forks to execute tests for a specific test file, it pushes a child scope formatted with `//` delimiters—for example, `//r/file-/cibot/test/tasks/cancel_build_test.rb`. When deciding whether to select a test file, STE checks files opened in that test file's scope AND any parent scope(s). Consequently, any file opened in root scope `r` (such as `file1` and `file2` in Fig. 3, or core primitives preloaded by Stripe's CI runner before forking to speed up test execution) becomes a global dependency whose modification triggers many or all tests. Stripe treats this as a feature, not a bug: the system is being honest about shared global coupling.

### Principle & Rule

- **Keep the Hot Syscall Path Append-Only and Honor Scope Inheritance:** Defer all deduplication and indexing out of intercepted syscalls into per-process temp logs, model shared preloaded dependencies explicitly via a root scope `r`, and mark directory-discovery tests as mandatory. *(Per-process append-only logging prevents lock contention and CPU blowups, hierarchical scopes guarantee zero silent misses on preloaded code, and mandatory tags close the directory-globbing gap cleanly.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Observing `open` works in interpreted Ruby because every code/config dependency is accessed during process lifecycle, unlike compiled languages (barring dynamic linking) where source deps are baked into compiled artifacts during build.
- Edge case: directory globbing / file discovery tests can change behavior when a new file is added without any previously `open`-ed file signal; at Stripe this is a small set of typically codebase-health/linting tests, marked `mandatory` so they always run.
- Hot-path design: inside intercepted `open`, only append a record to a per-process file under a temp directory; all expensive work (aggregation, indexing, inversion) runs outside the hot path.
- Selection granularity is the test file level using a scope stack: every process starts in root scope `r`; when the runner forks for a test file it pushes a `//`-separated scope (e.g., `//r/file-/cibot/test/tasks/cancel_build_test.rb`).
- Scopes are hierarchical (test scope inherits parent scopes); files opened in root scope (like preloaded test-runner primitives, or `file1`/`file2` in Fig. 3 vs `file3`/`file4` in test scopes) become global dependencies triggering many/all tests—explicitly viewed as a feature, not a bug.

**What we infer for engineering:**
- The gap between Stripe's 0.5% median and ~5% average test selection (Fig. 1) is directly explained by root-scope coupling: most commits touch leaf modules (<0.5% tests), while occasional edits to root-scope preloaded primitives fan out to ~100% of tests and lift the weekly mean to 4%–11%.
- Tracking root-scope file bloat over time doubles as an architectural health metric: pruning unnecessary files out of test-runner preloading immediately shrinks average CI cost across all 50,000 weekly builds.

*The scope-stack trace and root-scope audit blueprint below is an original worked example illustrating Stripe's `//r/file-...` hierarchy and mandatory-tag separation.*

### Worked Example (Original Created Example): Hierarchical Scope Attribution & Root-Scope Blast Radius Audit

- **Scenario:** Your weekly average test selection spikes from 5% to 12% even though median stays at 0.5%, and a new lint rule file added to `config/rules/` failed to trigger the repo-health spec.
- **Implementation:** Inspect the per-process raw logs to see which newly added `require` entered root scope `r` before fork, move non-universal helpers into lazy per-test requires, and tag the directory-globbing health spec as `mandatory: true`.

```text
# Raw per-process temp log (/tmp/ste/pid_48291.log)
//r	lib/core/boot_primitives.rb
//r	lib/core/test_harness.rb
//r/file-/cibot/test/tasks/cancel_build_test.rb	lib/cibot/tasks/cancel_build.rb
//r/file-/cibot/test/tasks/cancel_build_test.rb	fixtures/cibot/build_payload.json

# Attribution resolution:
# cancel_build_test.rb depends on:
#   {boot_primitives.rb, test_harness.rb} (inherited from //r)
#   U {cancel_build.rb, build_payload.json} (own scope)
#
# Guardrail manifest (mandatory_tests.yml):
# - test/codebase_health/rules_glob_lint_test.rb  # uses Dir.glob('config/rules/*.yml')
```

- **Outcome:** Editing `cancel_build.rb` runs only its owning tests (<0.5%), editing `boot_primitives.rb` safely triggers the entire suite, and adding a file under `config/rules/` is always caught by the mandatory health test.

### How to Apply Step by Step

1. Write intercepted `open` records strictly as append-only lines to per-PID files under local temp storage (e.g., `/tmp/ste/<pid>.log`) with zero mutex contention or regex parsing on the hot path.
2. Structure scopes hierarchically starting at root `r` and pushing `//r/file-<path>` upon runner fork so every preloaded dependency naturally inherits downward.
3. Audit the codebase for `Dir.glob`, `Find.find`, `readdir`, or dynamic directory scanning inside tests; register those tests in an explicit `mandatory` list.
4. Monitor the set of files recorded in root scope `r` every week to prevent accidental global preloading from inflating average build size.

- **Where to use:** Forking test runners that preload shared framework primitives (Rails/Ruby, pytest-xdist, Jest/Node workers) and run thousands of files per build.
- **When NOT to use:** Compiled-language unit tests where source files are never opened at test runtime (use compiler dependency outputs like `.d` depfiles or Bazel action graphs instead), or suites where heavy multi-threading inside one process shares scopes across unrelated tests without isolation.
- **Verification check:** Benchmark test execution CPU time with and without `LD_PRELOAD` enabled (verify minimal overhead) and confirm that modifying a root-scope preloaded file selects 100% of forked test scopes.

### Trade-Offs

- **Test-file-level scope granularity vs. individual test-case granularity?** Test-file-level scopes align cleanly with process forks, keep the scope stack simple, and shrink index cardinality dramatically (100k test files vs 1.2M test units), while already achieving a 0.5% median selection rate.
- **Allowing root-scope edits to trigger full runs vs. manually excluding preloaded core files?** Manually filtering out root-scope dependencies creates silent test escapes whenever shared primitives break; honoring root-scope inheritance trades occasional full runs for honesty and safety while incentivizing teams to keep root preloads small.

### Common Mistakes & Anti-Patterns

- Running path canonicalization, deduplication hash maps, or network RPCs directly inside the intercepted `open` syscall hot path.
- Ignoring `Dir.glob` / directory-discovery tests and assuming `open` interception catches newly added files that didn't exist on the baseline run.

### Knowledge Connections

- **[confirms] philosophy-design** (designing-for-performance): Exemplifies Ousterhout's critical-path design principle: strip everything non-essential out of the hot path (`open` syscall) and move heavy work off-path.
- **[confirms] fundamentos-arq** (modularity): Root-scope blast radius makes hidden afferent coupling visible: every file preloaded globally into `r` increases change fan-out across all 100,000 test files.

---

## 3. Distributed Log Aggregation and 3-Billion-Point Roaring Bitmap Selection Index

- **Original heading:** Going from raw logs to a compact selection index & Selecting tests for a new build
- **URL:** https://software-engineering-brain.vercel.app/articles/stripe-selective-test-execution#roaring-bitmap-index-and-distributed-pipeline

> **Plain idea:** Per-process file logs are useless until inverted at scale. Stripe's build scheduler streams indexed logs from parallel workers, inverts them into a global `file -> impacted tests` roaring bitmap holding ~3 billion data points, uploads the artifact to S3 alongside a complete file inventory, and performs build-time test selection via lightning-fast bitmap unions.

### Full Theory & Reasoning

Turning raw `opened file -> scope` logs into sub-second build-time decisions follows a five-stage distributed pipeline. (1) Tests run under a wrapper script that enables tracing and `LD_PRELOAD` interception. (2) Each worker process emits per-process `opened file -> scope` logs to local temp storage. (3) As workers stream test unit results back to the **build scheduler**—a sidecar process coordinating test distribution across Stripe's massively parallel worker pool—worker tooling reads the opened-file logs and sends indexed representations upstream. (4) The build scheduler aggregates and inverts all worker streams into a single global `opened file -> scopes` map called the **selection index**. (5) At build completion, the scheduler writes out the compact selection index (explicitly shown in Fig. 4 as `Aggregate -> Upload opened files data to S3`) to power future builds.

Alongside the selection index, the scheduler produces a **file inventory** recording every file currently in the repository source tree—crucially capturing **both git-tracked source files and generated artifacts** produced prior to test execution. Each file in this inventory gets a stable global numeric index for that build, allowing the inverted selection index to drop verbose path strings completely.

To store and query approximately **three billion (3B) data points** performantly, Stripe encodes the selection index using **roaring bitmaps**: each key is a file's global numeric index in the inventory, and each value is a roaring bitmap of numeric indexes of test files that must run if that file changes. Bitmaps are ideal here because combining impacted tests across dozens or hundreds of changed files reduces to bitwise OR (union) or intersection operations over compressed integer sets. At new-build start, selection runs in four crisp steps: (1) determine changed files (including generated files); (2) translate changed file paths into numeric inventory indexes; (3) union the roaring bitmaps of impacted tests across all changed indexes; and (4) layer safety and ergonomics rules ('special cases').

### Principle & Rule

- **Integer-Intern Paths and Store Inverted Dependencies in Roaring Bitmaps:** Assign every repository and generated file a numeric inventory ID and encode the inverted `file_id -> test_file_ids` graph in roaring bitmaps so multi-file impact queries execute as compressed set unions. *(String-keyed JSON or naive edge lists explode in memory and latency at billions of edges, whereas roaring bitmaps compress both sparse leaf dependencies and dense root-scope sets while enabling SIMD-speed unions.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- 5-step pipeline: (1) wrapper script enables tracing/interception; (2) per-process `opened file -> scope` logs; (3) workers send test results & indexed opened-file representations to a build scheduler sidecar; (4) scheduler aggregates & inverts into global `opened file -> scopes` 'selection index'; (5) writes out compact index at build end (Fig. 4 explicitly labels final stages `Aggregate -> Upload opened files data to S3`).
- Scheduler also maintains a 'file inventory' of the repository source tree including both git-tracked code and generated artifacts.
- Selection index uses roaring bitmaps: key = global numeric index of the file in the inventory; value = list/bitmap of indexes of test files to run if that file changed; supports fast union/intersection across approximately three billion (3B) data points.
- Build-time 4-step selection: (1) determine changed files (including generated); (2) translate changed files to file indexes; (3) union bitmap of impacted tests for each changed index; (4) apply safety and ergonomics rules ('special cases').

**What we infer for engineering:**
- Roaring bitmaps shine specifically because STE's degree distribution is bimodal: leaf source files impact a handful of tests (stored as compact sorted 16-bit arrays inside Roaring containers), whereas root-scope files impact ~100,000 tests (stored as dense bitsets or run-length containers).
- Piggybacking opened-file log shipping onto the existing test-result stream back to the build scheduler avoids spinning up a separate telemetry ingestion cluster and guarantees index completeness whenever the build finishes.

*The Python/pseudocode roaring-bitmap selection query below is an original worked example illustrating Stripe's 4-step index lookup and union algorithm.*

### Worked Example (Original Created Example): Roaring Bitmap Multi-File Impact Union Query

- **Scenario:** A PR modifies 42 Ruby files and 6 generated protobuf/schema files; the build scheduler must compute the exact set of impacted test files from a 3B-edge index in milliseconds.
- **Implementation:** Map each changed path to its numeric `file_id` from the baseline inventory, bitwise-OR the corresponding roaring bitmaps together, decode test IDs back to test file paths, and union in guardrail sets.

```text
from pyroaring import BitMap  # Illustrative example of Roaring Bitmap union

def select_tests(changed_paths, path_to_file_id, selection_index, test_id_to_path,
                 prev_failed_tests, mandatory_tests):
    impacted_ids = BitMap()
    for path in changed_paths:
        file_id = path_to_file_id.get(path)
        if file_id is not None and file_id in selection_index:
            impacted_ids |= selection_index[file_id]  # Fast roaring union

    selected = {test_id_to_path[tid] for tid in impacted_ids}
    # Step 4: Apply safety & ergonomics guardrails
    selected |= set(prev_failed_tests)
    selected |= set(mandatory_tests)
    return sorted(selected)
```

- **Outcome:** Impact computation across dozens of changed files finishes in milliseconds with compact S3-downloadable index footprints.

### How to Apply Step by Step

1. Launch test workers via a wrapper that sets `LD_PRELOAD` and points per-process logs to a job-scoped temp directory.
2. Have workers compress/index local file-access logs against a dictionary and stream them to the build scheduler alongside test results.
3. In the scheduler, invert `(test_scope -> opened_files)` into `(file_id -> RoaringBitmap<test_file_id>)` using a build-wide file inventory covering both tracked and generated files.
4. Upload the serialized roaring-bitmap index and file inventory atomically to object storage (e.g., S3) only after build aggregation completes.

- **Where to use:** Distributed CI architectures with tens to thousands of parallel workers and millions-to-billions of file-to-test dependency edges.
- **When NOT to use:** Small single-machine CI pipelines with <500 test files where a plain SQLite table or JSON adjacency map takes <1 MB and already resolves in milliseconds.
- **Verification check:** Verify round-trip integrity by comparing raw per-process logs on a sample build against the deserialized S3 roaring bitmap to confirm zero dropped edges and sub-second union latency.

### Trade-Offs

- **Roaring bitmaps in object storage (S3) vs. querying a live graph/relational DB per changed file?** Live DB queries per file create severe read amplification across 50,000 weekly builds and large PRs; immutable roaring-bitmap snapshots in S3 cache cleanly, avoid DB load spikes, and execute unions locally in memory.
- **Aggregating in the build scheduler sidecar vs. post-processing raw logs in a separate batch job?** Streaming to the scheduler produces an up-to-date selection index immediately at build end (minimizing baseline lag for the next commit), at the cost of extra memory/CPU budget on the scheduler node.

### Common Mistakes & Anti-Patterns

- Storing 3 billion `(file_path, test_path)` string pairs in uncompressed JSON or CSV, turning index downloads and parsing into a multi-minute bottleneck.
- Building the file inventory strictly from `git ls-files`, silently omitting generated code and artifacts from numeric indexing.

### Knowledge Connections

- **[confirms] philosophy-design** (designing-for-performance): Shows how selecting the right data structure (roaring bitmaps over interned numeric IDs) solves a 3-billion-edge scaling problem cleanly rather than throwing hardware at naive formats.
- **[updates] legacy-code** (takes-forever-build-dependencies): Updates Feathers' dependency-reduction strategies for massive polyglot/dynamic monorepos by using inverted roaring-bitmap impact graphs to cut executed work by >90%.

---

## 4. Content Hashing with hashdeep and Pragmatic Safety/Ergonomics Guardrails

- **Original heading:** Detecting file changes with hashdeep & Special cases
- **URL:** https://software-engineering-brain.vercel.app/articles/stripe-selective-test-execution#hashdeep-change-detection-and-guardrails

> **Plain idea:** `git diff` alone misses code-generated files created before tests run. Stripe runs parallelized `hashdeep` over the entire workspace to compare file hashes against the baseline build's inventory, then layers three pragmatic guardrails: always rerun prior failures, always run mandatory directory-globbing tests, and feed changed-file lists into linters like RuboCop and YAML lint.

### Full Theory & Reasoning

A subtle trap in monorepo test selection is assuming `git diff` enumerates every changed input. In Stripe's monorepo, code-generation steps execute after checkout and before tests run—meaning a change to a schema, template, or generator script can mutate generated files that are not checked into git. To detect changes uniformly across both git-tracked source code and generated artifacts, Stripe uses **`hashdeep`**, a parallelized hash computation utility. Every build generates a **file inventory** pairing each file path with its computed content hash (for example: `9d27e374ddab7b5af150ebaa203d180d,/path/to/file1.rb`). When a new build starts, Stripe computes the current file inventory first and diffs its hashes against the previous baseline build's inventory to obtain the exact set of modified files.

Even with exact content-based change detection and a 3B-point dependency index, naively executing *only* the tests linked to changed files causes serious safety and developer-experience regressions. Stripe therefore layers three explicit operational guardrails ('special cases') on top of the bitmap union:

First, **always rerun previously failing tests**: if a test failed on the prior build of a branch, engineers expect that failure to stay red until fixed—even if their latest follow-up commit touched an unrelated file. Second, **always run mandatory directory-globbing and file-discovery tests**: because adding a new file alters glob results without any prior `open` signal on that new path, those codebase-health tests bypass selectivity completely. Third, **selective linting integration**: linters such as **RuboCop** or **YAML lint–style tools** would otherwise scan the entire 50M-line repository (either looking like root-scope monsters or wasting massive compute); STE integrates with them explicitly by passing changed-file data so they lint selectively.

### Principle & Rule

- **Hash Post-Codegen Workspaces and Encode Everyday CI Guardrails Explicitly:** Compute content hashes across the post-codegen workspace (not just `git diff`) and explicitly layer prior-failure persistence, mandatory discovery tests, and changed-file linting onto every selective run. *(Content hashing catches invisible codegen mutations, while explicit guardrails protect both correctness (new files, prior failures) and ergonomics (fast selective linting) against real-world developer expectations.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Stripe uses `hashdeep`, a parallelized hash computation utility, to detect file changes between the current commit and the baseline commit associated with STE data.
- `git` alone is insufficient because Stripe tracks both code checked into the source tree and code built by code-generation steps before tests run.
- File inventory lists hashes and paths (`9d27e374ddab7b5af150ebaa203d180d,/path/to/file1.rb`, `bb5a16e1ba70ab96a2d84e1d43c2cb3d,/path/to/file2.rb`, `f87fdb23e667f0f055af660aadac4c60,/path/to/file3.rb`); new builds compute current inventory first and compare hashes against a previous build's inventory.
- Three explicit special-case guardrails: (1) always rerun previously failing tests (users expect failures to persist until fixed); (2) always run directory-globbing / file-discovery tests as mandatory; (3) special handling for linters (RuboCop or YAML lint–style tools) passing changed-file data so they lint selectively instead of scanning the entire repo.

**What we infer for engineering:**
- Rerunning previously failing tests is doubly vital for AI coding agents: if a selective CI run turns falsely green on a second commit that didn't touch the broken file, an autonomous agent will immediately interpret CI green as permission to merge broken code.
- Comparing content hashes rather than filesystem `mtime` avoids massive false-positive invalidations whenever code generators rewrite identical files with fresh timestamps.

*The post-codegen `hashdeep` diff and selective-linter invocation snippet below is an original worked example adapting Stripe's inventory CSV format and three guardrails.*

### Worked Example (Original Created Example): Post-Codegen hashdeep Inventory Diff & Selective RuboCop Dispatch

- **Scenario:** A commit edits `schemas/invoice.proto`, which regenerates `gen/ruby/invoice_pb.rb` (gitignored); meanwhile `test/billing/tax_test.rb` failed on the previous commit of the same PR.
- **Implementation:** Run codegen first, hash the full workspace with `hashdeep`, diff against the baseline inventory to catch both the `.proto` and generated `_pb.rb` files, union impacted tests with `tax_test.rb` and mandatory glob tests, and pass only changed `.rb`/`.yml` files to RuboCop/YAML lint.

```text
# 1. Run pre-test code generation
bin/codegen --all

# 2. Compute parallel content-hash inventory (git-tracked + generated files)
hashdeep -r -l -c md5 lib/ app/ config/ gen/ test/ \
  | awk -F',' '!/^#/ && NF>=3 {print $2 "," $3}' | sort -t',' -k2 > current_inventory.csv

# 3. Diff against STE base inventory (detects mutated gen/ruby/invoice_pb.rb)
python3 scripts/diff_inventory.py base_inventory.csv current_inventory.csv > changed_files.txt

# 4. Selective linting instead of repo-wide 50M-line scan
grep '\.rb$' changed_files.txt | xargs -r bundle exec rubocop --force-exclusion
grep -E '\.ya?ml$' changed_files.txt | xargs -r yamllint
```

- **Outcome:** Generated protobuf consumers are reliably tested even though `_pb.rb` is untracked in git, the previous PR failure stays visible until fixed, and RuboCop finishes in seconds instead of scanning 50M lines.

### How to Apply Step by Step

1. Run all pre-test code-generation steps before computing the workspace file inventory so generated artifacts are included in hash comparison.
2. Use a parallelized content hasher (`hashdeep`, `b3sum`, or equivalent) to produce deterministic `(hash, path)` inventories and diff against the baseline inventory.
3. Persist each branch/PR's previously failing test files and unconditionally union them into the next build's selected test set until they pass.
4. Decouple static linters (RuboCop, ESLint, YAML lint) from generic test selection by explicitly feeding them the `changed_files` list (while still running full lint if linter config files change).

- **Where to use:** Any monorepo with pre-test codegen (protobufs, GraphQL, Thrift, OpenAPI, Sorbet RBIs), iterative PR workflows, and repo-wide linting suites.
- **When NOT to use:** Purely static repositories with zero code generation where `git diff --name-only` is provably complete—though even there, the three guardrails (prior failures, mandatory glob tests, selective linting) remain valuable.
- **Verification check:** Test all four cases in CI: (1) mutate a gitignored generated file and verify dependent tests run; (2) push an unrelated commit on a failing PR and verify the prior failing test still runs; (3) add a new file in a globbed directory and verify the mandatory test runs; (4) confirm RuboCop inspects only changed files.

### Trade-Offs

- **Workspace-wide `hashdeep` content hashing vs. fast `git diff`?** `git diff` runs in milliseconds but misses every gitignored generated file and build artifact; parallel `hashdeep` adds a small startup cost to hash the workspace in exchange for complete change visibility across tracked and generated code.
- **Special-casing linters with changed-file lists vs. treating linters as normal STE tests?** As normal tests, linters open every file in the repo and would either run on every commit or scan all 50M lines; explicit changed-file dispatch requires a small integration hook per linter but eliminates enormous wasted CPU.

### Common Mistakes & Anti-Patterns

- Computing changed files via `git diff` alone in a repo with pre-test code generation, missing regressions in generated clients or schemas.
- Dropping previously failing tests from the next CI run on the same branch, creating phantom 'green builds' that fool engineers and merge queues.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (pragmatic-projects): Reinforces PRAG Ch. 9 on ruthless, trustworthy CI automation: test pipelines must never produce misleading green signals when prior failures or generated code are broken.
- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Shows how automated fitness functions (linting, codebase health checks) stay fast at 50M-line scale by separating mandatory directory-discovery checks from changed-file selective linters.

---

## 5. MongoDB + Monotonic Revision IDs for Single-Query, Reproducible STE Baselines

- **Original heading:** Making it reliable at scale & Wrapping up
- **URL:** https://software-engineering-brain.vercel.app/articles/stripe-selective-test-execution#monotonic-revision-ids-and-reproducible-baselines

> **Plain idea:** At 50,000 builds per week, hunting through git history to find a usable baseline index is slow and flaky. Stripe persists completed build metadata in MongoDB ordered by Monotonic Revision IDs (MRIs) where ancestry implies `MRI(A) < MRI(B)`, letting every build pick its exact 'STE base' in one fast query—making selection both reliable and deterministically reproducible.

### Full Theory & Reasoning

A test-selection algorithm is only as reliable as its ability to fetch a recent, coherent baseline dataset quickly at the start of every build. Walking git commit history and probing storage buckets across concurrent in-flight builds turns build startup into a slow, failure-prone multistep discovery chain. Stripe eliminates that fragility by persisting STE build completion state and metadata in a database—internally **MongoDB**.

To order build datasets without consulting git history during CI startup, Stripe tags commits with an internal primitive called **Monotonic Revision IDs (MRIs)**: strictly increasing identifiers with the invariant that commit ancestry implies numeric ordering—if commit `A` is an ancestor of commit `B`, then `MRI(A) < MRI(B)`. At the start of a new build, STE executes a single fast MongoDB query keyed by MRI to retrieve the latest completed STE dataset(s) needed for selection. Stripe calls the build corresponding to this chosen dataset the **'STE base.'** As illustrated in Fig. 5, concurrent downstream builds for `Head` and `M2` commits can both cleanly and immediately use the completed baseline metadata from an earlier ancestor commit `M1` whose build finished before they started.

This single-query architecture delivers two decisive operational properties: (1) **reliability and performance**—selection never stalls on slow, multi-hop git/storage discovery at build start; and (2) **reproducibility**—'which baseline did you select?' becomes an explicit, debuggable input, allowing engineers to rerun selection against the exact same STE base and reproduce test-selection decisions deterministically. Wrapping up, Anchuri notes that this entire strategy transfers cleanly to any similarly dynamic language via four enduring patterns: choose a dependency signal robust to dynamism (file access), implement it at an efficient boundary (syscall/file I/O, not per-line tracing), store and serve baselines in an operationally scalable way (single query, monotonic ordering, reproducible baselines), and layer pragmatic guardrails for everyday edge cases.

### Principle & Rule

- **Decouple Baseline Lookup from Git History via Monotonic Revision IDs:** Index completed selection baselines in a metadata database using strictly increasing ancestry-preserving revision IDs (`MRI(A) < MRI(B)`) and log the chosen baseline ID on every build for deterministic replay. *(A single indexed range query eliminates flaky multi-step git/object-store probing under concurrent CI traffic and turns mysterious test-selection bugs into deterministic replays against a pinned baseline.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- STE persists build completion state and metadata in a database (internally MongoDB).
- Orders build data using Monotonic Revision IDs (MRIs): strictly increasing identifiers where commit ancestry implies ordering (`if commit A is an ancestor of commit B, then MRI(A) < MRI(B)`), eliminating the need to consult git history during the build.
- Fig. 5 illustrates builds for `Head` and `M2` commits powered by baseline metadata from prior commit `M1` whose build completed before they began.
- At build start, a single fast DB query keyed by MRI finds the latest completed STE dataset(s); the corresponding build is called the 'STE base'.
- Two benefits: (1) reliability and performance (avoids slow, failure-prone multistep discovery at build start); (2) reproducibility ('What baseline did you select?' is a debuggable input enabling deterministic reruns).
- Wrapping up: strategy applies to any dynamic language via 4 patterns—(1) dynamism-robust dependency signal (file access), (2) efficient boundary (syscall/file I/O, not per-line execution), (3) operationally scalable storage/serving (single query, monotonic ordering, reproducible baselines), (4) pragmatic guardrails for everyday edge cases.

**What we infer for engineering:**
- Because `MRI(A) < MRI(B)` is only guaranteed on main-line ancestry (and concurrent merges can complete out of order), storing the explicit `ste_base_build_id` + `s3_index_uri` + `s3_inventory_uri` in build telemetry is essential so an engineer investigating a missed test can replay the exact baseline even days later.
- When main-branch builds fail or lag, bounding maximum MRI staleness (e.g., falling back to full suite if the newest completed STE base is older than N commits or K hours) prevents silent drift after a prolonged CI outage.

*The MongoDB schema and single-query `find_ste_base` lookup below is an original worked example illustrating Stripe's MRI ordering, `STE base` selection, and deterministic replay CLI.*

### Worked Example (Original Created Example): Single-Query MongoDB STE Base Lookup via Monotonic Revision IDs

- **Scenario:** Commit M2 and branch Head start CI simultaneously while M2's parent build is still running, but ancestor M1 (MRI 104218) has already uploaded a complete selection index and file inventory.
- **Implementation:** Index completed baseline documents by `(branch, status, mri: -1)` in MongoDB; query `mri <= target_base_mri` with `limit(1)` to select M1 in one round trip, and record `ste_base_build_id` so anyone can pass `--ste-base=<build_id>` to reproduce selection.

```text
// MongoDB compound index on ste_baselines:
// db.ste_baselines.createIndex({ branch: 1, status: 1, mri: -1 })

// Single fast query at build start (zero git-log traversal):
const steBase = await db.ste_baselines.findOne(
  {
    branch: "master",
    status: "COMPLETED",
    mri: { $lte: currentCommitBaseMRI } // Ancestry invariant: MRI(ancestor) < MRI(child)
  },
  { sort: { mri: -1 } }
);

// Record steBase.build_id in build metadata for deterministic debugging:
// $ ste-select --commit=HEAD --ste-base=build_m1_104218 --dry-run
```

- **Outcome:** Both M2 and Head immediately bind to M1's coherent dataset in a single indexed DB query, and any unexpected test selection can be replayed deterministically offline using `--ste-base`.

### How to Apply Step by Step

1. Assign a strictly increasing Monotonic Revision ID (e.g., linear merge-queue sequence number or commit-graph generation number) to every main-branch commit.
2. Write a completion record to a metadata database (MongoDB, Postgres, DynamoDB) only *after* both the roaring-bitmap selection index and file inventory are durably uploaded to object storage.
3. Query the latest completed baseline with `mri <= merge_base_mri` in a single indexed query at CI start, falling back safely to full-suite execution if no fresh baseline exists.
4. Persist the chosen `ste_base` build ID in CI logs and expose a `--ste-base=<id>` flag so engineers can deterministically reproduce and debug selection decisions.

- **Where to use:** High-concurrency CI fleets (thousands to tens of thousands of builds per week) where multiple commits are in flight simultaneously and deterministic debugging of test selection is mandatory.
- **When NOT to use:** Low-frequency repositories running only a handful of sequential builds per day where simply pointing to `latest-main-index` in CI artifacts causes zero race conditions.
- **Verification check:** Verify that starting two concurrent builds while an intermediate main build is still running causes both to select the prior completed MRI in a single <50ms DB query, and confirm `--ste-base=<id>` reproduces the exact identical test list.

### Trade-Offs

- **Metadata DB + Monotonic Revision IDs vs. walking git history to probe S3 keys?** Walking git history avoids running a metadata DB, but turns every build start into variable-latency N+1 probes that break on shallow clones and concurrent failures; MongoDB + MRI adds minimal infra while guaranteeing O(1) lookup and deterministic replay.
- **Using the latest completed ancestor (`M1`) vs. waiting for the immediate parent (`M2`) build to finish?** Using `M1` lets `Head` start immediately with zero queuing delay (at the tiny cost of diffing against a slightly older inventory); waiting for `M2` would serialize CI builds and destroy developer velocity.

### Common Mistakes & Anti-Patterns

- Recording a baseline as 'ready' in the database before its S3 roaring-bitmap index and file inventory upload finishes, causing cascading build startup crashes.
- Failing to log which baseline commit/build powered a selective run, making missed-regression postmortems impossible to reproduce.

### Knowledge Connections

- **[confirms] arch-hard-parts** (discerning-coupling): Decouples CI build-time test selection from git-graph traversal by introducing an explicit monotonic-ID metadata contract between completed builds and incoming builds.
- **[confirms] pragmatic-programmer** (the-basic-tools): Demonstrates Pragmatic Programmer's focus on deterministic, reproducible tooling: pinning the exact `STE base` turns distributed CI behavior into a repeatable local command.

---

## Diagrams & Visual Models

### Fig. 1 (Inspected Chart — Test selectivity at Stripe) — Weekly Test Selectivity Distribution: ~5% Mean vs. <0.5% Median

- **What it shows:** A 26-week bar chart titled 'Test selectivity at Stripe' plotting 'Average percent tests run by builds' (0%–12% y-axis) across weeks: weekly averages oscillate between ~3.2% and a ~11.3% mid-series spike before settling around 4.3%–5.0%, averaging ~5% overall while the median stays below 0.5%.
- **How to read:** Compare the bar heights (weekly mean, ~5% overall) against the heavy-tail reference line (median <0.5%): at least half of all builds run a few hundred tests (<0.5% of 100,000 files), while occasional edits to root-scope preloaded primitives trigger full-suite runs that pull the weekly average up to 4%–11%.
- **Key insight:** The 10x gap between mean (~5%) and median (0.5%) proves that leaf changes are isolated to tiny slices while occasional global root-scope changes honestly trigger broad safety runs—yielding <10% total compute spend.

```text
Avg % tests run by builds (Stripe ~26-week trend)
12% |                            #
10% |                       #    #
 8% |                 #  #  #  # #        #  #
 6% | #  #  #        #  #  #  # #     #  #  #  #
 4% | #  #  #  #  #  #  #  #  # #  #  #  #  #  #  #  #  #  #  #  #  <-- ~5% Mean
 2% | #  #  #  #  #  #  #  #  # #  #  #  #  #  #  #  #  #  #  #  #
 0% +-------------------------------------------------------------
     |<================ Weeks (~3.2% to ~11.3%) ================>|
     .... Median < 0.5% (at least half of builds run a few hundred of 100k test files)
```

### Fig. 4 + Fig. 5 (Inspected Architecture — Distributed Build, S3 Index & MongoDB MRI) — End-to-End Stripe STE Distributed Build, Roaring Bitmap Index & MRI Lookup

- **What it shows:** How the Build Scheduler dispatches tests to parallel Workers running `LD_PRELOAD` `file_access_interceptor`, streams indexed opened-file logs back upstream, aggregates and inverts them into a 3B-point roaring bitmap uploaded to S3, and records completion metadata in MongoDB keyed by Monotonic Revision IDs for single-query `STE base` selection on future builds.
- **How to read:** Read the top loop left-to-right for index production (Scheduler -> Workers -> Aggregate Roaring Bitmap -> Upload to S3 -> Record MRI in MongoDB), then read the bottom path for a new build (hashdeep workspace inventory -> single MongoDB MRI query for STE base -> roaring bitmap union -> + guardrails -> dispatch ~0.5%–5% tests).
- **Key insight:** Separating ultra-cheap hot-path syscall logging on workers from off-path roaring-bitmap aggregation, S3 storage, and O(1) MongoDB MRI lookup enables fast, reproducible selectivity across 50,000 weekly builds.

```text
INDEX PRODUCTION (Completed Build, e.g. M1)
+-------------------+  stream indexed logs   +-------------+   +---------------------------+
|  Build Scheduler  | <====================  |  Aggregate  |-->| Upload opened files +     |
|  (sidecar node)   | =====================> |  & Invert   |   | Roaring Bitmaps (3B) -> S3|
+---+-----+---------+    (Roaring Bitmaps)   +-------------+   +-------------+-------------+
    |     | Send tests                                                       |
    v     v                                                        Record MRI + status
  +-------------------------+   +-------------------------+                  v
  | Worker 1 (LD_PRELOAD)   |   | Worker N (LD_PRELOAD)   |      +-----------------------+
  | open() -> /tmp/pid.log  |   | open() -> /tmp/pid.log  |      | MongoDB (MRI-ordered) |
  +-------------------------+   +-------------------------+      +-----------+-----------+
                                                                             |
NEW BUILD SELECTION (e.g. M2 / Head)                             Single MRI query -> STE base
  [hashdeep: git + codegen] -> diff vs base inventory -> union bitmaps + guardrails -> ~0.5%-5% tests
```

## CI Test Selection Strategies for a 50M-Line Dynamic Monorepo

| Strategy | Dynamic Ruby & Non-Code Files (YAML/Fixtures) | Runtime Overhead | Failure Modes & Operational Trade-Off |
| --- | --- | --- | --- |
| Always run everything | 100% covered (no selection) | None extra, but 10×+ CI compute cost | 4 months sequential; economically unsustainable at 50k builds/week |
| Static dependency analysis (AST/imports) | Misses metaprogramming, env branches, YAML/JSON/templates/fixtures | Zero runtime overhead (pre-run) | Dangerous underselection (escaped bugs) or slow overselection near 'run all' |
| VM per-line code coverage tracing | Captures Ruby execution lines, still misses non-Ruby assets & subprocesses | High CPU overhead on interpreted VMs | Heavy slowdown on massive Ruby suites; noisy per-line data volume |
| Stripe STE (LD_PRELOAD `open` + Roaring Bitmaps + hashdeep + MRI) | Captures Ruby, metaprogramming, YAML/JSON/fixtures, generated files & child processes | Ultra-low (append-only temp log inside `open`) | Requires mandatory list for directory-globbing tests, baseline DB (MongoDB + MRI) & selective linter hooks; runs ~5% avg (0.5% median) at <10% compute |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] legacy-code#takes-forever-build-dependencies** (2026-04-09): Updates Feathers' build-dependency reduction playbook for 2026 50M-line dynamic monorepos: when compile-time dependency breaking isn't enough, OS-level `LD_PRELOAD` `open` interception, 3B-point roaring bitmaps, and `hashdeep` inventories cut CI execution to ~5% avg (0.5% median) and <10% compute without touching application code.
- **[CONFIRMS] legacy-code#working-with-feedback** (2026-04-09): Confirms Feathers' core thesis that rapid, safe test feedback is the bedrock of software change—demonstrating at 50,000 builds/week (accelerating under AI coding adoption) that minute-scale CI feedback requires selective execution backed by honest global-scope attribution and prior-failure persistence.
- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-04-09): Updates architectural fitness-function governance for massive monorepos: hierarchical scope stacks (`r` root scope) automatically expose shared global coupling by triggering full runs on preloaded primitives, while mandatory globbing specs and selective RuboCop/YAML linters keep codebase-health fitness functions fast without blind spots.
- **[CONFIRMS] pragmatic-programmer#pragmatic-projects** (2026-04-09): Confirms PRAG Ch. 9's emphasis on ruthless, trustworthy automated testing: algorithmic test selection succeeds in production only when paired with pragmatic guardrails (always rerunning prior failures, mandatory discovery tests) and deterministic reproducibility via MongoDB + Monotonic Revision IDs.
