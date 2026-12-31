# ART-40 · Core dump epidemiology: fixing an 18-year-old bug

> How population-level analysis of a year of Rockset core dumps untangled silent Azure CPU corruption from a 100-picosecond, single-instruction race in GNU libunwind.

- **Author / Organization:** Nathan Bronson (Member of Technical Staff) · OpenAI
- **Published:** 2026-06-30
- **Track:** Systems Reliability
- **Original Source:** https://openai.com/index/core-dump-epidemiology-data-infrastructure-bug/
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/openai-core-dump-epidemiology
- **Verification Proof:** 10/10 independent Q&A · Ledger 16/17 extracted (1 skipped)

## Understanding the Article

- **Problem solved:** Production C++ data-infrastructure services (Rockset inside ChatGPT) suffered more than a dozen daily post-return segfaults—some returning to NULL, others with `%rsp` misaligned by 8 bytes—where every single-case hypothesis was refuted by counterexamples, making the crashes appear impossible.
- **Target audience:** Systems engineers, SREs, C++/Rust infrastructure developers, incident commanders, and performance/reliability architects debugging low-probability fleet-scale crashes, runtime/ABI bugs, or silent hardware faults.
- **Central argument:** When single-case debugging ('doctor mode') hits contradictory evidence, the highest-leverage move is not deeper assembly heroics—it is shifting to 'epidemiologist mode' and building a clean, automated population data set across all crash artifacts. Clean population data instantly separates conflated failure modes, removes poisoned counterexamples, and turns 'impossible' bugs into tractable engineering diagnoses.
- **Progression:** The article moves from failed single-core 'doctor mode' forensics inside Rockset's `DocumentTree::updateDocument` and stack/red-zone clues, to building an automated parallel core-prefix pipeline over a full year of crashes ('epidemiologist mode'), to splitting out Bug #1 (one silently corrupting Azure physical host) and its operational hardenings, to uncovering Bug #2 (a 1-instruction, ~100 ps signal race in GNU libunwind's `_Ux86_64_setcontext`), validating its fleet frequency via Fermi math, explaining its 18-year dormancy and upstream fix, and distilling the operational lesson on population-level instrumentation.

### How to Explain to Humans

Imagine trying to diagnose one mysterious disease when half your patients actually have food poisoning from one broken cafeteria fridge and the other half have a rare allergy triggered only when three habits coincide. Looking harder at a single patient keeps generating contradictions. The moment you plot the whole population by location and date, the two illnesses split cleanly apart—one points straight to a single faulty server, and the other unlocks an 18-year-old one-instruction bug in an open-source library.

### How LLMs Should Operationalize This

Apply this article whenever debugging inexplicable or contradictory production crashes: never assume a single root cause until crash artifacts are classified across the full population by signature, cluster/region, physical host, VM uptime, and release. Prefer fast automated artifact-prefix extraction over fragile text-log queries when stack traces are corrupted. Validate ultra-narrow race windows with Fermi math (window / interrupt period × event rate) instead of dismissing them by intuition, inspect live binaries to verify which dynamic-linked runtime library actually won symbol resolution, and harden fatal signal handlers to log register state.

## Core Principles

- **Switch from Doctor Mode to Epidemiologist Mode on Contradictory Bugs:** When every plausible hypothesis for an anomalous crash is refuted by counterexamples, stop inspecting individual cases and classify the entire historical crash population to test whether multiple distinct bugs are being conflated.
- **Mine Crash Artifacts Directly When Logs Are Corrupted:** Stack-corruption bugs destroy the very stack traces text logs rely on; build lightweight parallel pipelines that read core-dump prefixes and CPU registers instead of chasing noisy log regexes.
- **Never Dereference Memory Below `%rsp` After Updating the Stack Pointer:** In low-level unwinding and context switches, updating `%rsp` immediately surrenders memory outside the active stack and 128-byte red zone to asynchronous kernel signal frames; even a single-instruction window will be hit at fleet scale.
- **Use Fermi Estimation Before Dismissing 'Impossibly Narrow' Races:** Human intuition chronically underestimates rare events multiplied by fleet rates; compute (race window / interrupt interval) × event rate before concluding a 100-picosecond bug is too rare to explain production crashes.
- **Verify Runtime Linkage Empirically and Harden Fatal Telemetry:** Never assume build-time symbol versioning matches what the dynamic linker loads, and permanently upgrade signal handlers and VM lifecycle policies so future hardware or runtime anomalies are visible directly in logs.

---

## 1. From Doctor Mode to Core Dump Epidemiology: Separating Conflated Crash Populations

- **Original heading:** First debugging attempt: carefully examining a few core dumps & Doctor or epidemiologist? & Cleaning the data
- **URL:** https://software-engineering-brain.vercel.app/articles/openai-core-dump-epidemiology#epidemiological-crash-analysis

> **Plain idea:** Deeply inspecting individual Rockset crashes failed because two unrelated bugs were hiding under the same symptom. Writing a parallel script to extract registers from core-dump prefixes across an entire year instantly split the crashes into two clean clusters.

### Full Theory & Reasoning

OpenAI uses Rockset—a cloud-native C++ data system for search and real-time analytics acquired in 2024—as a core part of ChatGPT's inference-time data infrastructure (powering sync connectors, data plugins, workspace knowledge-base streaming indexes, and conversation search). Rockset's C++ execution layer delivers low-level CPU efficiency and compact memory usage, but lacks memory safety. When a crash occurs, folly's fatal signal handler logs a stack trace and uploads the core dump to Azure blob storage. Although replicated query processing leaves minimize client-visible impact, every segfault represents a defect that undermines reliability goals.

The crashes looked deeply anomalous: a normal C++ function finished and returned to a non-executable address, triggering a kernel stop. Most crashes appeared inside `DocumentTree::updateDocument`—a huge, heavily inlined method—making it look as if `updateDocument` called an unknown function `X` whose stack frame corrupted before returning. Two variants appeared: in some cores, `X`'s popped return address slot was `NULL`; in others, the stack pointer `%rsp` itself was misaligned by 8 bytes without any inline assembly, `setcontext`, or `longjmp` (none of which Rockset's application code uses). Application log queries failed with both false positives and false negatives because stack corruption mangles or omits logged stack traces, ASAN staging caught nothing, and manual core inspection could not scale. Worse, because crashes appeared across multiple regions and hardware types, the team prematurely ruled out hardware bugs and spent days reconstructing one misaligned-`%rsp` crash under the false assumption of a single root cause.

The breakthrough was conceptual: shifting from 'doctor mode' (exhaustive diagnosis of one patient/core) to 'epidemiologist mode' (searching the entire population for correlations with release dates, hardware SKUs, regions, kernel versions, or distinct sub-clusters). Because full core dumps are huge and manual triage does not scale, the team had ChatGPT write an automated script that downloaded only a prefix of each core file, extracted CPU registers, filtered known false positives using logs, and labeled every crash as `return-to-null`, `misaligned-stack`, or `other`. Running that script in parallel over every production Rockset core dump from the previous year created a clean population data set.

Once plotted by Rockset cluster (#1–#7) over ~70 days, two completely separate populations jumped off the page. `return-to-null` crashes were distributed broadly across clusters (heavily in clusters 2, 3, and 6, intermittently in 4, appearing in 7 and 1, absent in 5) and geographic regions, with gradually rising frequency and no crisp start date or infrastructure boundary. In sharp contrast, `misaligned-stack` crashes appeared exclusively in one region (cluster 1 only), started abruptly around day 55 through ~day 67, never occurred on long-running nodes, and hit multiple Azure VMs—matching a single defective physical machine corrupting whichever Azure VM happened to land on it. Conflating those two populations had caused counterexamples from one bug to falsify every valid theory about the other.

### Principle & Rule

- **Population Stratification Precedes Deep Forensics:** When a recurring crash resists single-case diagnosis due to conflicting counterexamples, first build an automated classification dataset across all historical crash artifacts and stratify by signature, cluster, host, uptime, and release. *(Single-case deduction assumes homogeneity; if two rare failures overlap in time or hot functions, clean population data is the only reliable way to prevent cross-contamination of hypotheses.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Rockset (acquired by OpenAI in 2024) powers ChatGPT search over conversations, data plugins, and sync connectors with streaming updates to workspace knowledge-base indexes; its C++ execution layer uses folly's fatal signal handler and uploads core dumps to Azure blob storage; query leaves are replicated.
- Crashes showed two post-return symptoms mostly in `DocumentTree::updateDocument`: `NULL` saved return address slot, or `%rsp` misaligned by 8 bytes (despite using no inline assembly, `setcontext`, or `longjmp`); ASAN staging did not catch it; log searches suffered both false positives and false negatives.
- The team initially ruled out hardware bugs because crashes spanned multiple regions and hardware types, and lost days deep-diving a single misaligned-`%rsp` crash while assuming one root cause.
- ChatGPT generated a script to download a prefix of each core file, extract CPU registers, filter known false positives via logs, and label crashes (`return-to-null`, `misaligned-stack`, `other`); running it in parallel across a full year of production cores cleanly separated the two populations (verified in the Cluster 1–7 / 70-day plot).

**What we infer for engineering:**
- Downloading only the ELF core header/prefix (where `PT_NOTE` segments store `NT_PRSTATUS` register sets) shrinks transfer and compute costs by orders of magnitude—turning a multi-terabyte blob archive into a minutes-long parallel classification sweep.
- Even when an organization maintains 99.9%+ availability via replicated query leaves, silently tolerating 'low-impact' segfaults delays discovery of compounding defects (hardware + library races) until they collide.

*The parallel ELF core-prefix register classifier blueprint below is an original engineering illustration showing how to operationalize OpenAI's prefix-extraction epidemiology pipeline using HTTP range requests and `PT_NOTE` parsing.*

### Worked Example (Original Created Example): Parallel ELF Core-Prefix Register Classifier (Epidemiology Pipeline)

- **Scenario:** Your C++ service uploads thousands of 10 GB core dumps to object storage over a year, and corrupted stack traces make text-log aggregation unreliable.
- **Implementation:** Fetch only the first 256 KB (containing the ELF header and `NT_PRSTATUS` register notes) via range reads across workers, extract `%rip`, `%rsp`, and `%rbp`, join with node/cluster/uptime metadata, and classify each crash deterministically.

```text
# Conceptual Python worker for parallel core-prefix epidemiology
from concurrent.futures import ThreadPoolExecutor

def classify_core_prefix(blob_url, meta, log_filter):
    if log_filter.is_known_false_positive(meta.crash_id):
        return None
    prefix = fetch_http_range(blob_url, start=0, end=262144)  # 256 KB ELF + PT_NOTE
    regs = parse_elf_nt_prstatus_x86_64(prefix)
    if regs.rip == 0:
        label = "return-to-null"
    elif (regs.rsp & 0xF) != 0 and abs(regs.rbp - regs.rsp) % 16 == 8:
        label = "misaligned-stack"
    else:
        label = "other"
    return {
        "ts": meta.timestamp, "cluster": meta.cluster, "region": meta.region,
        "host_id": meta.physical_host, "vm_age_h": meta.vm_uptime_hours,
        "label": label, "rip": hex(regs.rip), "rsp": hex(regs.rsp)
    }
```

- **Outcome:** Classifies thousands of historical multi-GB core dumps in minutes, exposing geographic, host-level, or release-date clusters that single-core inspection cannot see.

### How to Apply Step by Step

1. Audit whether your current crash hypotheses have conflicting counterexamples; if two or more mutually contradictory clues exist, explicitly test for multiple distinct bug populations.
2. Write a lightweight parallel script that reads only the header/register prefix of stored core dumps (or minidumps) rather than downloading full memory images or scraping mangled text logs.
3. Join each classified crash signature with infrastructure dimensions: cluster, region, physical host ID, hardware SKU, VM uptime/age, kernel version, and binary release SHA.
4. Plot crash counts by signature across time and infrastructure dimensions before returning to deep single-case debugging on each separated cluster.

- **Where to use:** Fleet-scale production crashes, intermittent segfaults, memory corruption, kernel panics, or any heisenbug where individual case analysis hits contradictory counterevidence.
- **When NOT to use:** Deterministic, locally reproducible bugs with clean stack traces and a clear single commit regression where standard `git bisect` or a local debugger solves the issue in minutes.
- **Verification check:** Confirm every classified crash cluster exhibits an internally consistent infrastructure/temporal profile (or splits cleanly into sub-clusters) with zero unresolved contradictory counterexamples.

### Trade-Offs

- **Upfront investment in a core-analysis pipeline vs. continuing manual gdb deep dives?** Building a parallel prefix-extraction script takes hours upfront (accelerated dramatically with LLMs), whereas manual gdb inspection feels faster on day 1 but burns days chasing false unified theories when two bugs overlap.
- **Core-dump prefix extraction vs. text-log regex classification?** Text logs are already indexed and cheap to query, but stack corruption destroys the stack traces logs depend on—producing both false positives and false negatives—whereas core prefixes preserve exact hardware register state.

### Common Mistakes & Anti-Patterns

- Assuming Occam's razor guarantees a single root cause when two rare failure modes share a hot function (`DocumentTree::updateDocument`) and similar terminal symptoms.
- Ruling out hardware faults prematurely solely because crashes appear across multiple regions before verifying that every signature spans those regions.

### Knowledge Connections

- **[updates] pragmatic-programmer** (the-basic-tools): Extends Pragmatic Programmer's debugging discipline from single-repro deduction to automated population-level triage when multiple rare defects overlap in production fleets.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirms that measurable, structured telemetry—not ad-hoc intuition—is required to govern system reliability characteristics at scale.

---

## 2. x86_64 Red-Zone Forensics, Signal-Based CPU Accounting, and Isolating Silent Hardware Corruption

- **Original heading:** Clues from the stack & Bug #1: the bad host
- **URL:** https://software-engineering-brain.vercel.app/articles/openai-core-dump-epidemiology#stack-forensics-and-bad-hardware

> **Plain idea:** Frame pointers and the AMD64 128-byte red zone preserved just enough popped stack history to show `%rsp` shifting mid-function without any software explanation. Population data traced those crashes to one bad Azure physical host—and removing it unblocked the real software bug.

### Full Theory & Reasoning

Understanding post-return stack crashes on Linux `x86_64` depended on two low-level invariants. First, Rockset is compiled with `-fno-omit-frame-pointer`, guaranteeing that `%rbp` always points to the active stack frame and that callers form an intact linked list of saved frame pointers. Second, the AMD64 System V ABI reserves 128 bytes directly below `%rsp` as the 'red zone', and the Linux kernel contractually promises not to overwrite those 128 bytes when delivering a signal. Because folly's fatal `SIGSEGV` handler runs directly on the crashing thread's stack, it clobbers inactive (already-returned) stack frames below the active frame—except for the protected 128-byte red zone. That preserved window allowed engineers to inspect the just-popped header of `FUNC X` (its saved `%rbp` pointer still intact, but its `RETURN ADDRESS` corrupted to `NULL`, or `%rsp` visibly shifted by 8 bytes).

One misaligned-stack core involved only tiny, simple functions, proving that `%rsp` shifted mid-execution, subsequent calls succeeded, and the crash occurred only when the active function finally returned—with zero exceptions, inline assembly, `setcontext`, or `longjmp` anywhere on those paths. That pushed suspicion onto the Linux kernel because Rockset delivers POSIX signals far more aggressively than typical servers. To handle high-QPS query execution efficiently, Rockset breaks queries into many lightweight tasks that exchange data on a shared thread pool, making per-query CPU accounting awkward. To solve this, Rockset built `coarse_thread_cputime_clock`: an approximation of `clock_gettime(CLOCK_THREAD_CPUTIME_ID, ...)` cheap enough to sample at every task boundary. It uses the Linux `timer_create` API to schedule periodic `SIGUSR2` delivery every few milliseconds of accumulated CPU time, at which point the signal handler updates a thread-local counter. Even though many individual tasks finish without seeing the coarse clock advance while they execute, summing all per-task deltas across a query yields an unbiased estimate of the query's actual CPU time. Yet reading kernel source, bug reports, Azure kernel patches, and running kernel stress tests turned up nothing.

Population data solved Bug #1 immediately. Using the clean list of Kubernetes nodes and crash timestamps from the `misaligned-stack` cluster, OpenAI traced every single misaligned-`%rsp` crash back to one physical Azure host—a machine whose CPU was silently miscomputing register/stack arithmetic. Remarkably, even several weeks of targeted stress testing on that isolated host failed to reproduce the register corruption, yet the moment the host was denylisted and removed from service, misaligned-stack crashes dropped to zero.

Crucially, OpenAI did not stop at denylisting one server, because silent hardware faults will inevitably recur on another machine in any large cloud fleet. They shipped three systemic defenses: (1) updated folly's fatal signal handler to include CPU register state directly in crash logs so future recurrences are detectable from logs without inspecting core dumps; (2) changed the control plane so VMs are usually reused rather than constantly recycled, making bad physical node attribution dramatically easier at their infrastructure layer; and (3) updated runbooks and team mental models to treat silent CPU corruption as a real operational failure mode. Equally important, separating Bug #1 shattered the false counterexamples that had made them rule out C++ exception unwinding earlier—every crash on non-exception code paths had come from the bad host, and every remaining `return-to-null` crash turned out to happen during exception unwinding.

### Principle & Rule

- **Treat Silent Hardware Corruption as an Expected Fleet Phenomenon:** Build crash telemetry and VM placement policies so single-host hardware anomalies surface directly in logs and can be quarantined without requiring deterministic stress-test reproduction. *(At cloud scale, silent CPU miscomputations occur intermittently and often evade weeks of synthetic stress tests; rapid host attribution and denylisting prevent bad silicon from poisoning both production stability and software debugging.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Rockset compiles with `-fno-omit-frame-pointer` (linking callers via `%rbp`); on Linux `x86_64`, the AMD64 System V ABI reserves a 128-byte red zone below `%rsp` that the kernel promises not to clobber during signal delivery, preserving popped frame tails when folly's `SIGSEGV` handler runs on the crashing stack.
- `coarse_thread_cputime_clock` approximates `clock_gettime(CLOCK_THREAD_CPUTIME_ID, ...)` cheaply enough to sample at every task boundary across multiplexed lightweight tasks on a shared thread pool: it uses `timer_create` to fire `SIGUSR2` every few milliseconds of accumulated CPU time, updating a thread-local value in the signal handler; even though many individual tasks complete without observing the coarse clock advance while executing, summing all task deltas produces an unbiased estimate of a query's actual CPU time.
- Clean Kubernetes node + timestamp correlation traced all misaligned-stack crashes to one physical Azure host; weeks of stress testing failed to reproduce the register corruption, yet denylisting the host eliminated the crashes completely.
- Three systemic follow-ups: log CPU register state in folly's fatal signal handler, reuse VMs instead of recycling them in the control plane to aid bad-node detection, and update runbooks/mental models. Isolating the bad host invalidated all non-exception counterexamples.

**What we infer for engineering:**
- Aggressive VM churn/recycling in cloud control planes actively destroys statistical signal for silent hardware bugs by spreading a single faulty host's failures across many short-lived VM identities.
- Configuring an alternate signal stack (`sigaltstack` + `SA_ONSTACK`) for fatal signal handlers can further protect inactive stack frames below `%rsp` from being clobbered during `SIGSEGV` handling, extending forensic visibility beyond 128 bytes.
- Periodic CPU-time sampling remains unbiased across zero-delta tasks because task boundaries occur at random phase relative to the timer tick: tasks that complete between ticks record 0 while tasks that straddle a tick boundary record the full tick quantum, so the sum of deltas across a query equals its true CPU time in expectation without paying a `clock_gettime` syscall per task.

*The fatal signal handler register-logging and bad-host quorum rule below is an original blueprint illustrating OpenAI's post-incident hardening strategy.*

### Worked Example (Original Created Example): Async-Signal-Safe Register Dump & Bad-Host Auto-Quarantine Rule

- **Scenario:** Your C++ fleet runs on cloud VMs and you want silent CPU/register anomalies to trigger automatic host quarantine from logs alone—without manual core downloads.
- **Implementation:** In your `SA_SIGINFO` fatal handler, format key registers from `ucontext_t` using async-signal-safe `write()` calls alongside host/VM metadata, then run a streaming detector that flags any physical host exhibiting impossible register invariants (e.g., misaligned `%rsp` on return).

```text
// Inside SA_SIGINFO fatal handler (async-signal-safe hex formatting only)
void log_fatal_registers(int sig, siginfo_t* info, void* uctx_raw) {
  const auto* uctx = static_cast<const ucontext_t*>(uctx_raw);
  const auto& g = uctx->uc_mcontext.gregs;
  // Emit structured line to stderr/log fd without malloc:
  // FATAL_REGS sig=11 rip=0x... rsp=0x... rbp=0x... rsp_mod16=8 host=<node_id>
  write_fatal_regs_safe(sig, g[REG_RIP], g[REG_RSP], g[REG_RBP], info->si_addr);
}

# Fleet anomaly detector rule (logs-only, no core dump required):
# IF count(rsp_mod16 != expected_alignment AND host == H over 24h) >= 2
#    AND other_hosts_rate == 0:
# THEN cordon_and_denylist(host=H, reason="suspected-silent-cpu-corruption")
```

- **Outcome:** Surfaces silent hardware register corruption directly in structured logs within hours and isolates bad hosts automatically while preserving clean signal for software debugging.

### How to Apply Step by Step

1. Compile critical production C++ binaries with `-fno-omit-frame-pointer` so frame chains remain walkable even under stack corruption.
2. Extend fatal signal handlers (`SA_SIGINFO`) to emit async-signal-safe CPU register snapshots (`%rip`, `%rsp`, `%rbp`, fault address) directly into crash logs.
3. Prefer VM reuse over unnecessary VM recycling in cloud control planes (or log underlying physical host/hypervisor identifiers) so repeated anomalies accumulate on an attributable host identity.
4. Update incident runbooks to check single-host localization before spending days chasing impossible userspace bugs, and quarantine suspect hosts based on statistical concentration even if synthetic stress tests pass.

- **Where to use:** Large cloud-hosted native (C++/Rust/Go) fleets where silent hardware errors (mercurial cores / silent data corruption) have non-zero fleet probability.
- **When NOT to use:** Do not blame hardware prematurely when crashes distribute uniformly across dozens of unrelated physical hosts, regions, and CPU SKUs without host-level clustering.
- **Verification check:** Trigger a controlled crash in staging and verify that fatal logs include exact `%rip`, `%rsp`, and `%rbp` hex values plus node/host identifiers without needing to fetch the core dump.

### Trade-Offs

- **Reusing VMs vs. frequently recycling ephemeral VMs?** Frequent recycling mitigates slow memory leaks and configuration drift, but erases host-affinity signals that expose bad physical silicon; reusing VMs makes faulty-node detection far faster at the application control-plane layer.
- **Keeping `-fno-omit-frame-pointer` in production vs. reclaiming `%rbp` for compiler optimization?** Keeping frame pointers costs a tiny CPU overhead (typically ~1–2%) but makes production profiling and corrupted-stack core forensics viable when DWARF unwind info alone is broken.

### Common Mistakes & Anti-Patterns

- Refusing to denylist a statistically implicated physical host until engineers can deterministically reproduce silent CPU corruption with a synthetic stress test.
- Leaving fatal signal handlers logging only symbolized stack traces—which vanish or corrupt precisely during stack-corruption crashes—without raw CPU register state.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirms Pragmatic Paranoia: even the underlying CPU silicon is not guaranteed infallible at cloud fleet scale—defensive telemetry and quarantine runbooks must anticipate 'impossible' faults.
- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Reinforces systematic operational risk analysis: removing one bad host is only remediation, whereas register logging and VM reuse change the structural detectability of future hardware risks.

---

## 3. Inside Bug #2: Dynamic Linking Surprises and the 1-Instruction Signal Race in GNU libunwind

- **Original heading:** Exception handling is a dynamic control transfer & Undoing one last assumption & Bug #2: the libunwind bug & Why the cores masked as ordinary bad returns
- **URL:** https://software-engineering-brain.vercel.app/articles/openai-core-dump-epidemiology#libunwind-single-instruction-race

> **Plain idea:** Rockset's binary unexpectedly resolved C++ exception unwinding to GNU libunwind instead of libgcc. In `_Ux86_64_setcontext`, libunwind updated `%rsp` one instruction before reading the target `%rip` from a stack-allocated `ucontext_t`—exposing it to `SIGUSR2` clobbering—and then used `push` + `retq`, disguising the corrupted unwind as an ordinary bad function return.

### Full Theory & Reasoning

With bad-host counterexamples stripped out, every remaining `return-to-null` crash mapped to C++ exception unwinding. When C++ executes `throw`, the compiled code invokes runtime helper routines that inspect the call stack, read compiler-emitted DWARF unwind metadata to locate destructors (cleanup handlers) and `catch` blocks, and dynamically transfer control to the target frame while unwinding all intervening frames (including the runtime helpers themselves). Operationally, this transfer behaves like `longjmp` or a fiber switch rather than a normal function return: callee-saved registers, `%rbp`, and `%rsp` must all be restored. Inspecting running production binaries also revealed an unexpected build/linking surprise: Rockset linked against both `libgcc` and GNU `libunwind`, and although the team assumed `libgcc` would win via symbol versioning rules, the dynamic linker had actually selected GNU `libunwind`.

Relaxing one final assumption cracked the mystery: instead of an ordinary function returning to a corrupt slot on its stack, the crash could be an unwind control transfer—a `setcontext`-style register restore—whose target instruction pointer became `NULL` before transfer completed. Reading GNU `libunwind`'s source confirmed how the transfer works: the unwinder synthesizes a `ucontext_t` struct on the stack inside one of the frames being unwound, populates the desired register state for the cleanup handler, and passes its address in `%rdi` to an internal assembly routine, `_Ux86_64_setcontext`.

Inspecting the last six instructions of `_Ux86_64_setcontext` (lines 74–82) exposed the exact defect. Line 74 executes `mov UC_MCONTEXT_GREGS_RSP(%rdi), %rsp`, switching `%rsp` to the new bottom of the active stack. At that exact instant, the `ucontext_t` struct pointed to by `%rdi` ceases to be part of the active stack (and falls outside the 128-byte red zone), making it fair game for the kernel. If a signal such as Rockset's frequent `SIGUSR2` arrives right after line 74 and before line 77 executes `mov UC_MCONTEXT_GREGS_RIP(%rdi), %rcx`, the Linux kernel builds its signal frame starting at `%rsp - 128`—overwriting the stale `ucontext_t` memory pointed to by `%rdi` and corrupting the restored `%rip` (in Rockset's crashes, turning it into `NULL`).

The remaining instructions of `_Ux86_64_setcontext` also explain the optical illusion that fooled engineers for days: because `setcontext` must restore every register including `%rdi` itself, it cannot use `%rdi` on the final jump instruction. Instead, line 77 loads `UC_MCONTEXT_GREGS_RIP(%rdi)` into `%rcx`, line 78 runs `push %rcx` to place that target address onto the new stack, lines 80–81 restore `%rcx` and `%rdi`, and line 82 executes `retq` to pop the address and transfer control. Consequently, what looked in the core dumps like 'unknown function X's return address slot was overwritten in-place with NULL' was actually the unwinder deliberately pushing a synthesized return address onto the stack after its source `ucontext_t` had been clobbered by a signal.

### Principle & Rule

- **Complete All Stack-Resident Reads Before Advancing `%rsp`:** In any assembly context-switch or stack-unwinding routine, read every needed value from stack-allocated state (or copy it onto/above the destination stack) before moving `%rsp` past that memory, or mask asynchronous signals across the transition. *(Asynchronous POSIX signals can fire between any two instructions; once `%rsp` moves above a stack-allocated struct outside the 128-byte red zone, the kernel is contractually permitted to overwrite that memory with a signal frame.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Rockset linked against both `libgcc` and GNU `libunwind`; despite expecting `libgcc` to win via symbol versioning rules, inspecting running binaries showed GNU `libunwind`'s definitions were selected by the dynamic linker.
- GNU `libunwind` synthesizes a `ucontext_t` on an unwound stack frame and passes `%rdi` pointing to it into `_Ux86_64_setcontext`.
- Exact final 6 instructions of `_Ux86_64_setcontext` (L74–L82): `mov UC_MCONTEXT_GREGS_RSP(%rdi),%rsp`, `mov UC_MCONTEXT_GREGS_RIP(%rdi),%rcx`, `push %rcx`, `mov UC_MCONTEXT_GREGS_RCX(%rdi),%rcx`, `mov UC_MCONTEXT_GREGS_RDI(%rdi),%rdi`, `retq`.
- Moving `%rsp` at line 74 exposes `%rdi`'s `ucontext_t` to signal frame construction at `%rsp-128` before line 77 reads `%rip`; pushing `%rcx` and returning via `retq` disguised the corrupted unwind transfer as an ordinary bad function return.

**What we infer for engineering:**
- Notice that lines 80–81 (`mov UC_MCONTEXT_GREGS_RCX(%rdi), %rcx` and `mov UC_MCONTEXT_GREGS_RDI(%rdi), %rdi`) also read from `%rdi` after `%rsp` was updated—meaning `%rcx` and `%rdi` restoration are likewise exposed to signal clobbering, though corrupting `%rip` produces the immediate return-to-NULL segfault.
- Moving the target `%rip` (and any saved registers) onto the destination stack BEFORE updating `%rsp`—using `%rsp` itself only once all reads from `%rdi` are complete, or staging `%rip` via the destination stack pointer stored in a scratch register—eliminates the post-`%rsp` read window without adding syscall overhead (`sigprocmask`).

*The side-by-side assembly comparison below reproduces the exact 6 buggy lines from the article alongside an original signal-safe staging pattern showing how to close the post-`%rsp` read window and verify live runtime symbol resolution.*

### Worked Example (Original Created Example): Closing the `_Ux86_64_setcontext` Window & Auditing Live Unwinder Linkage

- **Scenario:** You maintain a low-level runtime/unwinder on Linux x86_64 that runs alongside high-frequency POSIX signals (`SIGUSR2`/`SIGPROF`), and you also want to verify which unwinder (`libgcc` vs `libunwind`) your production binary actually binds.
- **Implementation:** Stage all values loaded from `ucontext_t` onto the destination stack BEFORE switching `%rsp` (so `%rdi` is never dereferenced after `%rsp` moves), and audit live symbol binding with `LD_DEBUG=bindings` or `gdb`.

```text
# BUGGY (GNU libunwind _Ux86_64_setcontext L74-L82):
#   mov  UC_MCONTEXT_GREGS_RSP(%rdi), %rsp   # <-- Window OPENS: ucontext_t now below %rsp!
#   mov  UC_MCONTEXT_GREGS_RIP(%rdi), %rcx   # <-- SIGUSR2 here clobbers (%rdi) via %rsp-128!
#   push %rcx
#   mov  UC_MCONTEXT_GREGS_RCX(%rdi), %rcx
#   mov  UC_MCONTEXT_GREGS_RDI(%rdi), %rdi
#   retq

# SIGNAL-SAFE PATTERN (stage on target stack BEFORE updating %rsp):
  mov  UC_MCONTEXT_GREGS_RSP(%rdi), %rax   # %rax = target stack pointer (old %rsp still active)
  sub  $24, %rax                           # reserve 3 slots on destination stack
  mov  UC_MCONTEXT_GREGS_RIP(%rdi), %rcx
  mov  %rcx, 16(%rax)                      # slot 2: return address
  mov  UC_MCONTEXT_GREGS_RCX(%rdi), %rcx
  mov  %rcx,  8(%rax)                      # slot 1: saved %rcx
  mov  UC_MCONTEXT_GREGS_RDI(%rdi), %rcx
  mov  %rcx,  0(%rax)                      # slot 0: saved %rdi
  mov  %rax, %rsp                          # atomic switch: zero reads from %rdi after this!
  pop  %rdi
  pop  %rcx
  retq

# Verify actual unwinder resolved at runtime (never guess symbol versioning):
LD_DEBUG=bindings ./my_service 2>&1 | grep -E '_Unwind_Resume|_Unwind_RaiseException'
```

- **Outcome:** Eliminates all memory reads from the unwound `ucontext_t` after `%rsp` transitions and guarantees production binaries bind the intended unwinder implementation.

### How to Apply Step by Step

1. Audit native C++ binaries linked against multiple runtime/profiling libraries using `LD_DEBUG=bindings`, `nm -D`, or live `gdb info symbol _Unwind_RaiseException` to verify which unwinder actually resolves.
2. Eliminate accidental dual-linking of `libgcc` and GNU `libunwind` (or pin explicitly to `libgcc` / patched `libunwind`) in build flags and link order.
3. When writing or auditing assembly context-switch, fiber, coroutine, or unwind trampolines, verify that zero loads from stack-allocated memory occur after `%rsp` moves above that memory.
4. Include asynchronous signal storm stress tests (combining tight exception-throwing loops with high-rate `SIGUSR2`/`SIGPROF` timers) in CI for any low-level runtime library.

- **Where to use:** C++/Rust native services using exceptions, stackful coroutines/fibers, custom profilers/timers (`SIGPROF`/`SIGUSR2`), or third-party unwinding libraries on Linux.
- **When NOT to use:** High-level managed runtimes without custom native signal handlers or C++ exception unwinders—though the runtime linkage verification principle still applies to native FFI extensions.
- **Verification check:** Inspect a running production-built binary with `LD_DEBUG=bindings` or `gdb` to confirm `_Unwind_RaiseException` / `_Unwind_Resume` resolve exclusively to the expected library (`libgcc_s` or patched `libunwind`).

### Trade-Offs

- **Staging registers on destination stack vs. masking signals with `sigprocmask` during unwind?** Staging values onto the destination stack before updating `%rsp` is purely userspace and costs only a few nanoseconds, whereas `sigprocmask` adds two kernel syscalls per unwind frame—prohibitive under 10⁴ exceptions/second.
- **GNU `libunwind` vs. `libgcc` unwinder for C++ exceptions?** GNU `libunwind` is often pulled in transitively for stack sampling/profilers, but `libgcc`'s unwinder avoided this signal race and has received substantial lock-contention optimizations critical when scaling to large multi-core VMs.

### Common Mistakes & Anti-Patterns

- Assuming build-system symbol versioning rules guarantee which duplicate runtime symbol wins at load time without inspecting the actual running binary.
- Treating a `NULL` return address in a popped stack frame as proof of an in-place buffer overflow without considering dynamic control transfers (`retq` inside `setcontext`/unwinders).

### Knowledge Connections

- **[confirms] pragmatic-programmer** (concurrency): Demonstrates that POSIX signal delivery is hidden single-thread concurrency: any non-atomic invariant transition (even a 1-instruction gap) can be preempted and corrupted.
- **[updates] legacy-code** (understanding-unfamiliar-code): Updates strategies for diagnosing unfamiliar dependency code: always verify dynamic runtime bindings and read upstream assembly when runtime invariants fail.

---

## 4. Fermi Validation of a 100-Picosecond Race, Multiplicative Activation, and Resolution

- **Original heading:** A single-instruction race window & Why did the libunwind bug appear now?
- **URL:** https://software-engineering-brain.vercel.app/articles/openai-core-dump-epidemiology#fermi-math-and-latent-bug-activation

> **Plain idea:** A single-instruction (~100 ps) race sounds too rare to cause >12 crashes/day, until Fermi math shows 10⁴ backpressure exceptions/s × 10⁻⁸ loss odds equals a crash every few hours per busy host. An 18-year-old bug surfaced only after adding `timer_getoverrun` grew the `SIGUSR2` handler's stack deep enough to hit stale `ucontext_t` memory.

### Full Theory & Reasoning

The race window in `_Ux86_64_setcontext` is literally one instruction wide: a signal must arrive after `%rsp` is updated and before the very next instruction loads `%rip`. Because modern superscalar out-of-order CPUs execute multiple simple instructions per clock cycle, that window is roughly 100 picoseconds (10⁻¹⁰ seconds). Intuitively, a 100-picosecond race seemed absurdly unlikely to explain more than a dozen return-to-null crashes per day across the Rockset fleet.

Fermi estimation immediately overturned intuition. With a vulnerable window on the order of 10⁻¹⁰ seconds and `SIGUSR2` delivered roughly every 10⁻² seconds of CPU time, each exception cleanup handler or catch block faces a ~10⁻⁸ probability of losing the race. Because Rockset uses C++ exceptions for its internal ingest backpressure mechanism, a single overloaded host can throw on the order of 10⁴ exceptions per second. Multiplying those rates yields a mean time between failures of 1 / (10⁻⁸ × 10⁴) = 10⁴ seconds—roughly one crash every few hours on a single overloaded host. Across a production fleet, that easily accounts for more than a dozen daily crashes.

Fermi thinking also explained why a bug more than 18 years old—present in the very first `x86_64` version of GNU `libunwind` supporting C++ exception unwinding—suddenly became operationally visible. The crash rate scales with the product of three independent axes: exception throw rate, signal delivery rate, and signal-handler stack depth. Rockset was unusual on all three: high exception rates for normal overload backpressure, unusually frequent `SIGUSR2` delivery via `coarse_thread_cputime_clock`, and a recent change earlier that year adding a `timer_getoverrun` call inside the `SIGUSR2` handler (to account for merged signals). That third change increased the signal handler's stack footprint just enough to reach down and overwrite the stale `ucontext_t` memory; before `timer_getoverrun`, zero crashes were observed, and after it the rate stayed low until workload growth stressed backpressure and pushed the three-factor product past the visibility threshold.

Finally, this mechanism dissolved the last baffling coincidence: why both completely unrelated bugs crashed predominantly inside `DocumentTree::updateDocument`. The `libunwind` race concentrated there because `updateDocument` is always on the call stack when ingest backpressure throws an exception; meanwhile, the silent hardware `%rsp`-misalignment bug concentrated there because the bad physical server belonged to a bulk-ingest SKU whose CPU spends most of its time inside `updateDocument`. OpenAI mitigated immediately by switching from GNU `libunwind` to `libgcc`'s unwinder—which also delivered better scalability on large VMs thanks to `libgcc`'s reduced lock contention—and upstreamed a self-contained reproducer and fix to GNU `libunwind` while verifying that other unwinders lacked the defect.

### Principle & Rule

- **Rare Fleet Failures Follow Multiplicative Exposure Equations:** Quantify suspected narrow races with a quick Fermi model (`(window / interrupt_period) * event_rate * hosts`) and inspect benign-looking changes that shift any multiplicative factor (including stack depth or load mix). *(Decades-old latent bugs remain invisible while any single factor in the activation product is zero or small, then erupt into daily incidents the moment a routine change pushes all factors above threshold simultaneously.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Race window is literally 1 instruction (~100 picoseconds / 10⁻¹⁰ s on superscalar out-of-order CPUs); fleet saw >12 ('more than a dozen') return-to-null crashes/day.
- Fermi estimate: 10⁻¹⁰ s window / 10⁻² s SIGUSR2 CPU-time period = ~10⁻⁸ loss probability per cleanup/catch; Rockset ingest backpressure throws ~10⁴ exceptions/s per overloaded host -> MTBF = 10⁴ s (~1 crash every few hours per overloaded host).
- GNU libunwind bug is >18 years old (since first x86_64 C++ unwind release); became visible due to the product of exception rate × SIGUSR2 rate × signal handler stack depth after adding `timer_getoverrun` to account for merged signals (zero crashes before that change; low until backpressure load ramped up).
- Dual `DocumentTree::updateDocument` coincidence: libunwind crashes occurred at the backpressure throw site, while the bad physical node was a bulk-ingest SKU spending most CPU time in `updateDocument`.
- Resolution: immediate switch to `libgcc` unwinder (bonus: reduced lock contention important on large VMs), upstreamed self-contained reproducer and fix to GNU `libunwind`, verified other unwinders do not share the bug.

**What we infer for engineering:**
- Using C++ exceptions for high-frequency control flow (`~10⁴` throws/s for normal ingest backpressure) carries hidden operational tail risks beyond raw CPU cost: it exercises cold runtime paths (DWARF unwinding, unwinder locks, signal interactions) at orders-of-magnitude higher volume than libraries were tested for.
- Any small addition inside a POSIX signal handler (even a single helper call like `timer_getoverrun`) can enlarge the compiler-generated stack frame and change which stale stack addresses get clobbered—making signal-handler stack discipline critical.

*The Fermi fleet-MTBF calculator and stress-reproducer harness below are original creations turning OpenAI's rate calculation and upstream reproduction strategy into a reusable verification tool.*

### Worked Example (Original Created Example): Fermi Race-Rate Sanity Check & Self-Contained Signal-Unwind Stress Reproducer

- **Scenario:** You suspect a 1-instruction race window in a runtime library explains daily production crashes and need both a quick quantitative sanity check and a fast standalone reproducer to verify a patch.
- **Implementation:** Compute expected fleet crashes/day from window width, signal period, and exception rate; then compress the MTBF from hours to seconds in a standalone C++ reproducer by cranking `SIGUSR2` frequency (e.g., 10⁻⁴ s) and throwing in a tight loop with a deep signal handler frame.

```text
# 1. Fermi Fleet Sanity Check (exact Rockset order-of-magnitude math)
window_s     = 1e-10   # ~100 ps (1 instruction on superscalar CPU)
signal_dt_s  = 1e-2    # SIGUSR2 every ~10 ms CPU time
p_per_unwind = window_s / signal_dt_s        # 1e-8
throws_per_s = 1e4     # overloaded host ingest backpressure
mtbf_host_s  = 1.0 / (p_per_unwind * throws_per_s)  # 1e4 s (~2.78 hours)
# Across 2 overloaded hosts -> ~17 crashes/day (matches '>12 crashes/day' observed)

# 2. Accelerating the reproducer by 1000x (MTBF ~10s on 1 core):
#   - Set ITIMER_PROF / timer_create(CLOCK_THREAD_CPUTIME_ID) to 100 us (1e-4 s) -> 100x
#   - Tight throw/catch loop (~1e5 throws/s) -> 10x
#   - Add volatile char pad[512] in SIGUSR2 handler so frame reliably reaches stale ucontext_t
#   => Expected crash within ~10 seconds on unpatched GNU libunwind; 0 crashes after fix.
```

- **Outcome:** Confirms quantitatively that a 100-picosecond race explains fleet crash volume and turns an hours-long production failure into a 10-second deterministic regression test.

### How to Apply Step by Step

1. Before dismissing any narrow concurrency/signal race as 'too rare', run a 4-line Fermi calculation: `(race_window / trigger_period) * event_rate * active_hosts`.
2. Identify every multiplicative term in the failure rate (event frequency, interrupt rate, memory/stack overlap) and check recent commits or traffic shifts that moved any term from near-zero to active.
3. Avoid using C++ exceptions for high-frequency expected control flow (like routine overload backpressure at 10⁴/s); prefer explicit status/error return codes (`std::expected` / `StatusOr`) on hot paths.
4. When fixing an upstream runtime bug, build a self-contained accelerated reproducer (cranking trigger rates by 100×–1000×), upstream the fix, and audit sibling libraries/unwinders for the same pattern.

- **Where to use:** Evaluating low-probability race conditions in production fleets, designing hot-path backpressure/error-handling mechanisms, and creating reproducers for upstream runtime fixes.
- **When NOT to use:** Do not treat Fermi estimates as exact statistical proofs when rate parameters are unmeasured; always corroborate order-of-magnitude math with actual telemetry or an accelerated reproducer.
- **Verification check:** Confirm the Fermi-predicted fleet crash rate lands within an order of magnitude of observed production frequency, and verify the accelerated reproducer crashes unpatched binaries reliably while passing zero-crash soak tests on the fix.

### Trade-Offs

- **C++ exceptions for overload backpressure vs. explicit return-value error propagation?** Exceptions simplify aborting deeply nested query/ingest call stacks without threading error checks everywhere, but throwing ~10⁴/s turns cold DWARF-unwinding machinery into a hot path—exposing lock contention (in unwinder tables) and rare signal races.
- **Immediate library swap (`libgcc`) vs. waiting to patch and redeploy GNU `libunwind`?** Switching to `libgcc` mitigated production crashes immediately and delivered lower lock contention on large VMs, while still allowing OpenAI to upstream a clean self-contained reproducer and fix to GNU `libunwind` for the broader ecosystem.

### Common Mistakes & Anti-Patterns

- Dismissing a 1-instruction race window on gut instinct without multiplying by fleet-wide event rates and interrupt frequency.
- Assuming a bug cannot be decades old simply because production crashes only started after a seemingly unrelated change (like adding `timer_getoverrun` or ramping traffic).

### Knowledge Connections

- **[confirms] philosophy-design** (define-errors-out-of-existence): Confirms Ousterhout's caution on exception proliferation: treating routine overload backpressure as C++ exceptions turns normal operation into heavy runtime unwinding.
- **[confirms] philosophy-design** (designing-for-performance): Reinforces measuring real hot-path costs and lock contention: switching to `libgcc` resolved both the signal race and multi-core VM lock contention during exception unwinding.

---

## 5. Operationalizing Reliability: Deep Instrumentation and Automated Investigation Tooling

- **Original heading:** The power of a population-level diagnosis
- **URL:** https://software-engineering-brain.vercel.app/articles/openai-core-dump-epidemiology#instrumentation-and-population-debugging

> **Plain idea:** The decisive breakthrough was not assembly wizardry—it was building a high-quality data set. Reliability engineering means investing continuously in instrumentation and automated forensic workflows so tomorrow's 'impossible' bugs become routine diagnoses.

### Full Theory & Reasoning

Looking back across dynamic linking, DWARF unwind metadata, Linux signal delivery, the AMD64 System V ABI, and C++ exception machinery, Nathan Bronson emphasizes a deliberately humbling conclusion: none of those low-level specialties was the most important step. The true inflection point was building a high-quality, complete population data set. Without clean data, skilled engineers spent days forcing two unrelated phenomena into a single narrative and trying to out-reason contradictory evidence. The moment data quality improved, the structure of both bugs became obvious and the debugging became straightforward.

This reframes how infrastructure teams should invest in reliability. Treating reliability purely as reactive heroics—fixing individual bugs after they strike—leaves organizations vulnerable whenever multiple subtle defects coincide at scale. Instead, sustainable reliability for services like Rockset comes from compounding investments in deep instrumentation (capturing raw register state in fatal handlers, preserving frame pointers, tagging infrastructure identity), automated investigation pipelines (LLM-assisted scripts that sweep a year of crash artifacts in parallel), and operational workflows/runbooks that codify newly learned failure classes like silent CPU corruption.

Crucially, LLMs play a subtle, high-leverage role in this workflow: early on, asking ChatGPT to brainstorm root-cause hypotheses directly over contradictory single-case symptoms failed just like human experts did. Where ChatGPT delivered massive leverage was writing the data-engineering script that downloaded core prefixes, parsed registers, filtered false positives, and classified an entire year of production cores in parallel—turning raw opaque artifacts into clean epidemiological evidence.

### Principle & Rule

- **Better Data Beats Cleverer Reasoning:** Invest in high-fidelity crash telemetry and automated artifact-mining pipelines before relying on heroic manual forensics—and use AI assistants to build data-cleaning pipelines rather than guessing root causes from incomplete symptoms. *(No level of human or LLM reasoning can deduce a coherent single cause from a mixed dataset; clean population data makes hard bugs self-evident and compounds organizational capability across future incidents.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- The most important step was not clever assembly reading or deep DWARF/ABI/linking knowledge, but building a high-quality, complete population data set.
- Without that data set, engineers mixed two distinct phenomena into one story; once data got better, debugging got easier.
- Reliability is not only fixing bugs after they happen—it is building deep instrumentation, automated investigations, operational tooling, workflows, and skills that turn impossible problems into diagnosable, solvable ones.

**What we infer for engineering:**
- In AI-assisted debugging, the highest-ROI prompt pattern when stuck on an 'impossible' incident is not 'guess what caused this stack trace', but 'write a parallel script to extract structured invariants from all crash artifacts and join them with host/release metadata'.
- Every postmortem of a multi-day incident should leave behind a permanent observability upgrade (like register dumps in fatal logs) and a reusable population-query script so the next recurrence takes minutes instead of weeks.

*The post-incident reliability compounding checklist below is an original synthesis operationalizing Nathan Bronson's concluding principle into concrete engineering deliverables.*

### Worked Example (Original Created Example): Post-Incident Reliability Compounding Template (Instrumentation + Tooling)

- **Scenario:** Your team just resolved a gnarly multi-week production crash involving both an infrastructure fault and a third-party library bug, and wants to make sure the next similar incident is diagnosed in under an hour.
- **Implementation:** Require four concrete postmortem outputs beyond the bug patch: (1) richer log-level telemetry eliminating manual core downloads, (2) checked-in parallel artifact classifier, (3) infrastructure attribution policy, and (4) runbook + upstream regression test.

```text
POSTMORTEM COMPOUNDING DELIVERABLES (BEYOND THE IMMEDIATE FIX):
[1] Log-Level Telemetry Upgrade : Fatal handler emits raw regs (%rip/%rsp/%rbp) + host/SKU/VM-age
[2] Checked-in Epidemiology CLI : `tools/crash-epidemiology --since 90d --group-by cluster,host,release`
[3] Attribution-Friendly Infra  : Prefer VM reuse over churn; expose physical-host/rack correlation IDs
[4] Runbook & Upstream Hygiene  : Document silent-hardware triage path + upstream minimal reproducer
```

- **Outcome:** Converts one-off debugging heroics into permanent institutional capability that compresses future incident MTTR from weeks to minutes.

### How to Apply Step by Step

1. Time-box single-case ('doctor mode') investigations on recurring fleet crashes; if contradictions remain after 1 day, mandate building a population dataset.
2. Use coding LLMs primarily to build fast artifact-extraction and stratification scripts rather than endlessly hypothesizing over one incomplete crash dump.
3. Convert every manual forensic extraction that solved an incident into permanent structured log telemetry so future detection requires zero manual core downloads.
4. Preserve and version-control your crash-classification scripts and host-correlation dashboards as first-class operational tooling.

- **Where to use:** Infrastructure teams operating large stateful or compute-intensive fleets (databases, search engines, inference runtimes, storage nodes) with ongoing reliability SLOs.
- **When NOT to use:** Over-investing in heavy custom crash-mining infrastructure for tiny, low-traffic prototypes before basic structured logging and crash reporting exist.
- **Verification check:** Verify that any on-call engineer can classify the last 30 days of production crashes by register signature, cluster, host, and release in a single command without opening gdb manually.

### Trade-Offs

- **Shipping permanent observability tooling vs. moving immediately to the next feature after patching the bug?** Building automated crash-analysis tooling and upgrading signal handlers costs extra engineering days post-incident, but pays back exponentially when the next rare hardware or runtime anomaly appears.
- **Using LLMs to brainstorm hypotheses vs. using LLMs to build data-cleaning pipelines?** LLMs struggle just as humans do when prompted with conflated single-case symptoms, whereas using an LLM to rapidly author parallel artifact-parsing scripts creates clean ground truth that makes diagnosis trivial.

### Common Mistakes & Anti-Patterns

- Closing a multi-week debugging saga with only a narrow patch or denylist entry while leaving fatal telemetry and investigation tooling unchanged.
- Glorifying heroic low-level assembly debugging over systematic data engineering and instrumentation hygiene.

### Knowledge Connections

- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirms that operational excellence and reliability require automated measurement and feedback tooling, not one-off manual heroics.
- **[confirms] pragmatic-programmer** (the-basic-tools): Echoes PRAG's principle of sharpening and automating your diagnostic tools so hard bugs stay easy to detect permanently.

---

## Diagrams & Visual Models

### Figure 1 (Inspected SVG: Corrupted-stack crashes) — Corrupted-Stack Crashes and the AMD64 128-Byte Red Zone

- **What it shows:** A vertical stack layout divided into three zones: live stack frames above `%RSP` (with `%RBP` pointing to the active frame's `RETURN ADDRESS` and `SAVED FRAME PTR %RBP`, and `%RSP` highlighted in orange as a corrupted value), the 128-byte inactive red zone below `%RSP` preserving `FUNC X`'s corrupted orange `RETURN ADDRESS` and intact `SAVED FRAME PTR %RBP`, and deeper inactive stack frames (`Callee saved registers`, `Local variables...`) clobbered by folly's `SIGSEGV` handler.
- **How to read:** Read top-to-bottom from higher stack addresses (live callers) down to lower addresses (just-popped frames). Follow the right-hand arrows upward to trace the `-fno-omit-frame-pointer` linked list of saved `%RBP` pointers, and note the two horizontal boundaries separating live frames, the 128-byte kernel-protected red zone, and the lower region overwritten when folly's fatal signal handler executes on the crashing thread's stack.
- **Key insight:** Because the AMD64 System V ABI forbids the kernel from touching the 128 bytes below `%rsp`, popped frame headers survive `SIGSEGV` handling—exposing corrupted `RETURN ADDRESS` slots (`NULL`) and shifted `%RSP` values while deeper locals are wiped.

```text
High Addresses (Caller)                                   ^ Saved %RBP chain
  +---------------------------------------+               | (-fno-omit-frame-pointer)
  | [ Caller Frame ]                      |---------------+      
  +---------------------------------------+               |
%RBP -> | RETURN ADDRESS                  |               |  ^ Live stack frames
        | SAVED FRAME PTR %RBP            |<--------+     |
%RSP*-> | (corrupted %RSP in Bug #1)      |         |     |
  +---------------------------------------+         |     |
====================================================|=====|======================
        | [FUNC X] RETURN ADDRESS* (NULL) |         |     |  v Inactive frames
        | [FUNC X] SAVED FRAME PTR %RBP   |---------+     |    (128-byte Red zone:
        |                                 |               |     preserved by ABI)
==========================================================|======================
        | Callee saved registers          |<--+           |  v Inactive frames
        | Local variables...              |   |           |    (Clobbered by folly
  +---------------------------------------+   |           |     SIGSEGV handler)
  | [ Older popped frame ... ]            |---+           |
Low Addresses (* = corrupted values highlighted in orange)
```

### Figure 2 (Inspected SVG: Crash rate by cluster) — Population Stratification: Crash Rate by Rockset Cluster Over ~70 Days

- **What it shows:** Daily crash-rate vertical bars across Rockset clusters #1 through #7 over a ~70-day timeline (X-axis `Days` 0–70, Y-axis `Rockset cluster #` 1–7), color-coded by automated core-prefix label: `RETURN-TO-NULL` (light orange) vs. `MISALIGNED-STACK` (dark brown).
- **How to read:** Scan horizontally along each cluster row from Day 0 to Day 70. Notice `RETURN-TO-NULL` (light orange) running steadily across clusters 2, 3, and 6 (plus intermittently in 4, and later in 7 and 1, with 5 empty), whereas `MISALIGNED-STACK` (dark brown, taller spikes) appears strictly inside cluster 1 with a sharp onset around Day 55 through ~Day 67.
- **Key insight:** Visualizing the cleaned population immediately proves two independent root causes: a fleet-wide software race (`return-to-null`) and a time-bounded, single-cluster/single-host hardware fault (`misaligned-stack`).

```text
Rockset Cluster #  (o = RETURN-TO-NULL [libunwind] | # = MISALIGNED-STACK [bad host])
 7 |                                         o o         o o o o o o o o o o o
 6 |     o o  o o   o o o o    o o o o o o o o o o o   o o o o o o o o o   o o o o
 5 |                                (no crashes)
 4 |       o o o     o o  o o o o   o o o o o o o     o o o   o o o     o o o o o o
 3 | o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o
 2 | o o o   o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o o
 1 |                   o o                     o o   o o o o o # # # # # # # # o o
   +---------+---------+---------+---------+---------+---------+---------+
   0        10        20        30        40        50        60        70  Days
                                                            ^ Day ~55: single bad
                                                              Azure host onset (Cluster 1 ONLY)
```

## The Two Conflated Rockset Crash Populations Compared

| Dimension | Bug #1: Silent Hardware Corruption | Bug #2: 18-Year-Old GNU libunwind Race |
| --- | --- | --- |
| Register / Stack Symptom | `%rsp` misaligned by 8 bytes mid-function; crash on return even in simple non-exception code | `RETURN ADDRESS` slot holds `NULL` on `retq` during C++ exception unwinding |
| Population Signature | 1 region / Cluster 1 only, sharp onset (~Day 55–67), never on long-running nodes, traced to 1 physical Azure host | Spread across multiple clusters (2, 3, 6, 4, 7, 1) and regions; gradual rise; >12 crashes/day fleet-wide |
| Why It Hit `DocumentTree::updateDocument` | The defective physical server belonged to a bulk-ingest SKU spending most CPU time in `updateDocument` | `updateDocument` is always active when ingest backpressure throws ~10⁴ C++ exceptions/s |
| Mechanism & Reproducibility | Silent CPU arithmetic/register corruption; not reproduced even after weeks of stress testing on the isolated host | 1-instruction (~100 ps) race in `_Ux86_64_setcontext` + `SIGUSR2` + `timer_getoverrun` stack growth; reproducible standalone |
| Mitigation & Systemic Fix | Denylisted bad host; added register dumps to folly fatal handler logs, VM reuse over recycling, updated runbooks | Switched to `libgcc` unwinder (lower lock contention on large VMs); upstreamed reproducer & fix to GNU `libunwind` |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] pragmatic-programmer#the-basic-tools** (2026-06-30): Updates Pragmatic Programmer's classic single-case debugging discipline for 2026 cloud fleets: when individual crashes yield conflicting counterexamples, automated population-level classification over crash-dump prefixes must precede deep single-case forensics to separate conflated hardware and software bugs.
- **[CONFIRMS] pragmatic-programmer#concurrency** (2026-06-30): Confirms PRAG's concurrency warnings at the assembly/ABI boundary: asynchronous POSIX signals (`SIGUSR2`) act as hidden intra-thread concurrency, turning a 1-instruction (~100 ps) post-`%rsp` read in GNU libunwind into >12 daily fleet crashes once backpressure exception rates reach 10⁴/s.
- **[CONFIRMS] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-06-30): Confirms FSA2's governance thesis with a concrete 2026 reliability case: long-term resilience required upgrading fatal signal handlers with raw register dumps, switching control planes from VM recycling to VM reuse for bad-host attribution, and institutionalizing automated crash-epidemiology pipelines.
- **[UPDATES] legacy-code#understanding-unfamiliar-code** (2026-06-30): Extends Feathers' methods for reasoning about unfamiliar third-party/legacy runtime code: never rely on theoretical symbol-versioning assumptions when binaries link overlapping runtimes (`libgcc` + GNU `libunwind`)—inspect running production binaries and audit upstream assembly when stack invariants break.
