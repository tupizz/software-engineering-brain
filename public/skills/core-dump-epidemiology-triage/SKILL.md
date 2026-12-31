---
name: core-dump-epidemiology-triage
description: "Use when investigating recurring, seemingly impossible production crashes, segfaults, stack/register corruption, or heisenbugs where single-case debugging produces contradictory counterexamples. Guides engineers to build an automated parallel crash-artifact prefix classifier, stratify crashes by signature and infrastructure dimensions to separate conflated hardware vs. software bugs, validate narrow races with Fermi estimation, audit live dynamic-linker bindings, and harden fatal telemetry."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "Core dump epidemiology: fixing an 18-year-old bug (Nathan Bronson (Member of Technical Staff) · OpenAI, 2026-06-30)"
  source_sections: "Sec. 1: From Doctor Mode to Core Dump Epidemiology: Separating Conflated Crash Populations; Sec. 2: x86_64 Red-Zone Forensics, Signal-Based CPU Accounting, and Isolating Silent Hardware Corruption; Sec. 3: Inside Bug #2: Dynamic Linking Surprises and the 1-Instruction Signal Race in GNU libunwind; Sec. 4: Fermi Validation of a 100-Picosecond Race, Multiplicative Activation, and Resolution; Sec. 5: Operationalizing Reliability: Deep Instrumentation and Automated Investigation Tooling"
  domain: "systems-reliability"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/core-dump-epidemiology-triage"
  raw_url: "https://software-engineering-brain.vercel.app/skills/core-dump-epidemiology-triage/SKILL.md"
---

# Core Dump Epidemiology & Fleet Crash Stratification

> Source: **Core dump epidemiology: fixing an 18-year-old bug (Nathan Bronson (Member of Technical Staff) · OpenAI, 2026-06-30)** — Sec. 1: From Doctor Mode to Core Dump Epidemiology: Separating Conflated Crash Populations; Sec. 2: x86_64 Red-Zone Forensics, Signal-Based CPU Accounting, and Isolating Silent Hardware Corruption; Sec. 3: Inside Bug #2: Dynamic Linking Surprises and the 1-Instruction Signal Race in GNU libunwind; Sec. 4: Fermi Validation of a 100-Picosecond Race, Multiplicative Activation, and Resolution; Sec. 5: Operationalizing Reliability: Deep Instrumentation and Automated Investigation Tooling.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

When single-case crash forensics hits contradictory counterexamples, stop deep-diving individual cores and build an automated population-level classifier across historical crash artifacts before forming unified root-cause theories.

## Workflow checklist

Progress:
- [ ] Step 1: Check for hypothesis contradictions: if counterexamples refute every plausible single-bug theory, explicitly hypothesize two or more conflated failure populations.
- [ ] Step 2: Build a parallel script that fetches only the header/register prefix (e.g., ELF `PT_NOTE`/`NT_PRSTATUS`) of stored core dumps over the past months/year, filters known false positives, and labels each crash by register/stack signature (`return-to-null`, `misaligned-stack`, `other`).
- [ ] Step 3: Stratify and plot labeled crashes across cluster, geographic region, physical host ID, hardware SKU, VM uptime/age, kernel version, and release date to isolate localized hardware faults from fleet-wide software defects.
- [ ] Step 4: Quarantine/denylist statistically implicated single physical hosts even if synthetic stress tests fail to reproduce silent CPU corruption, then re-evaluate remaining crashes with false counterexamples removed.
- [ ] Step 5: Inspect running production binaries (`LD_DEBUG=bindings` / `gdb`) to verify which dynamic-linked runtime library actually won symbol resolution (never rely on theoretical symbol-versioning expectations).
- [ ] Step 6: Run a 4-line Fermi calculation (`(race_window / interrupt_period) * event_rate * hosts`) before dismissing ultra-narrow (sub-nanosecond / 1-instruction) races, and check recent commits that altered multiplicative factors such as signal-handler stack depth or workload mix.
- [ ] Step 7: Convert the investigation into permanent reliability tooling: emit async-signal-safe CPU register dumps in fatal signal handlers, prefer VM reuse (or physical-host tagging) for bad-node attribution, and upstream a self-contained accelerated reproducer + fix.

## Structural blueprint

```text
PHASE 1: STOP DOCTOR MODE ON CONTRADICTIONS
  └─> Build parallel core-prefix extractor (HTTP range -> ELF NT_PRSTATUS regs)
        └── Label each historical crash + join {cluster, region, host, SKU, vm_age, release}
PHASE 2: STRATIFY & SEPARATE POPULATIONS
  ├── Localized (1 cluster/host, sharp onset, young VMs) -> Silent HW fault
  │     └── Denylist host + add fatal-handler register logs + VM reuse policy
  └── Fleet-wide (multi-region, gradual rise) -> Software / runtime / ABI bug
        ├── Re-check live binary symbol bindings (LD_DEBUG=bindings / gdb)
        ├── Audit stack/signal ABI invariants (no reads below %rsp after switch)
        └── Validate rate via Fermi: (window / signal_dt) * event_rate * hosts
PHASE 3: COMPOUND RELIABILITY
  └── Upstream accelerated reproducer + keep population classifier in ops tooling
```

## Gotchas & LLM anti-patterns

- Relying on text-log regex searches for stack-corruption crashes: corrupted or missing stack traces produce both false positives and false negatives that obscure population patterns.
- Prematurely ruling out hardware bugs because total crashes span multiple regions—before stratifying by exact register/crash signature.
- Waiting weeks to reproduce silent CPU corruption with synthetic stress tests before denylisting a statistically isolated physical host.
- Dismissing a 1-instruction (~100 ps) signal race by intuition instead of running Fermi math against fleet-scale event rates (e.g., 10⁴ exceptions/s).
- Assuming build-time symbol versioning guarantees `libgcc` wins over GNU `libunwind` without inspecting the running production binary.
- Overlooking a seemingly harmless addition inside a POSIX signal handler (like calling `timer_getoverrun`) that deepens the handler stack frame just enough to clobber stale memory.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Confirm the population classifier cleanly partitions historical crashes into internally consistent clusters with zero unexplained counterexamples, Fermi predictions match observed fleet crash rates within ~1 order of magnitude, live binary inspection confirms the patched unwinder/runtime binding, and fatal signal logs now capture raw CPU registers.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When an AI coding assistant cannot explain an 'impossible' crash from a single dump or log snippet, stop asking it to guess root causes—pivot and have the LLM write a parallel core-prefix/register extraction and stratification script over your full crash archive to generate clean epidemiological evidence first.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/openai-core-dump-epidemiology#epidemiological-crash-analysis
- Interactive section: https://software-engineering-brain.vercel.app/articles/openai-core-dump-epidemiology#stack-forensics-and-bad-hardware
- Interactive section: https://software-engineering-brain.vercel.app/articles/openai-core-dump-epidemiology#libunwind-single-instruction-race
- Interactive section: https://software-engineering-brain.vercel.app/articles/openai-core-dump-epidemiology#fermi-math-and-latent-bug-activation
- Interactive section: https://software-engineering-brain.vercel.app/articles/openai-core-dump-epidemiology#instrumentation-and-population-debugging
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/openai-core-dump-epidemiology.md
- Original primary source: https://openai.com/index/core-dump-epidemiology-data-infrastructure-bug/
