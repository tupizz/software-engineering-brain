# ART-06 · Sashiko: Lessons from building an agentic code review system for Linux

> How Google's open-source Gemini-powered review pipeline overcomes LLM corner-cutting and self-dismissal across 241,000 Linux kernel patches—and why external benchmark-driven verification is the real trust layer for AI-accelerated software.

- **Author / Organization:** Roman Gushchin & Eric Brewer (AI & Infrastructure) · Google Cloud
- **Published:** 2026-11-18
- **Track:** AI-Native Software Engineering
- **Original Source:** https://cloud.google.com/blog/products/application-development/lessons-from-building-sashiko-an-agentic-code-review-system
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/google-sashiko-agentic-code-review
- **Verification Proof:** 10/10 independent Q&A · Ledger 14/17 extracted (3 skipped)

## Understanding the Article

- **Problem solved:** Coding agents accelerate patch generation, but in large complex repositories like the Linux kernel (35M+ LOC, 85,000+ annual commits), development speed is bottlenecked by code review—not code generation. Naive LLM reviewers fail in production because they cut corners to save tokens, get biased or stop early when asked to check multiple bug classes at once, talk themselves out of real bugs without proof, and flood maintainers with noise alongside incoming AI slop and inaccurate AI security reports.
- **Target audience:** Staff/principal engineers, open-source maintainers, platform and DevEx leaders designing AI code-review pipelines, and AI engineers building multi-agent verification systems and historical bug benchmarks.
- **Central argument:** An agentic code reviewer earns maintainer trust only when its architecture explicitly counters LLM failure modes—separating single-focus candidate discovery from symmetrical proof-based verification, auditing shaky self-dismissals across all call sites, evaluating every system change against a benchmark of real human-missed historical bugs, and operating openly as an independent external reviewer rather than asking coding agents to review their own code.
- **Progression:** The article frames Linux kernel review as the true velocity bottleneck, diagnoses three unique properties of LLM reviewers (two failure modes and one surprising strength), details Sashiko's 5-stage open verification pipeline and hybrid prompt system, presents 7 months of production telemetry (241,000 reviews, 528 CVEs, 35% drop in 60-day fix rate, 0.9% vs. 7.6% warning risk), and distills three engineering lessons plus a transferable playbook for GCC, LLVM, and Git.

### How to Explain to Humans

Think of Sashiko as replacing one rushed generalist inspector with an organized investigative tribunal: first a planner loads the surrounding code and subsystem rules, then up to seven single-track detectives each hunt one class of defect—and must write down both what they flagged and what they dismissed. A lead auditor then catches detectives who talked themselves out of real bugs without proof, handing every tricky case to its own prosecutor/defender agent that cannot accept OR dismiss a bug without concrete call-site proof.

### How LLMs Should Operationalize This

Apply Sashiko's architecture whenever building or operating automated code review at scale: never rely on a single multi-concern prompt or self-review by the author agent; load surrounding definitions/callers plus split auto-generated code notes and subjective maintainer notes; fan out single-focus specialist passes that output both concerns and ruled-out concerns; triage specifically for shaky self-dismissals; verify every contested or fragile case in an isolated agent under a symmetrical code-proof rule across all call sites; and drive every prompt/pipeline iteration with a historical human-missed bug benchmark and post-merge fix-rate telemetry.

## Core Principles

- **Code Review, Not Code Generation, Governs Velocity:** Accelerating patch creation with coding agents without a commensurate trust and verification layer simply creates a review queue clogged with plausible-looking AI slop and subtle regressions.
- **One Bug Class per Specialist Pass Prevents Crowding Out:** LLMs lose depth and stop early after spotting one obvious issue when asked to hunt varied bug types together; isolating up to seven single-focus passes preserves thoroughness across every invariant class.
- **Record and Audit What the Reviewer Ruled Out:** Token-saving LLMs frequently spot real bugs and talk themselves out of reporting them by assuming unseen locks or callers protect the code; requiring explicit ruled-out lists lets triage catch and rescue shaky self-dismissals.
- **Enforce a Symmetrical Proof Rule Across All Call Sites:** Isolate every contested bug or questionable dismissal into its own deep verification agent where neither a bug claim nor a dismissal is accepted without concrete code proof across all call sites.
- **Drive Review Engineering with Historical Human-Missed Bugs:** Intuition regularly mispredicts what improves agentic code review; evaluate every prompt, model, and pipeline change against a mined benchmark of real bugs that previously slipped past expert human reviewers.
- **Never Rely on Coding Agents to Review Their Own Code:** In large codebases, getting a working patch is only 5–10% of the job; pair authoring agents with an independent external reviewer (and dogfood it on the reviewer's own codebase) to catch integration and regression blind spots.

---

## 1. Why Code Review Is the True Bottleneck—and Three Unique Properties of LLM Reviewers

- **Original heading:** Introduction & Reviewing code is hard
- **URL:** https://software-engineering-brain.vercel.app/articles/google-sashiko-agentic-code-review#review-bottleneck-and-llm-properties

> **Plain idea:** Coding agents make patches cheaper to write, which makes human review even scarcer. Verifying a patch in a 35M-line system means proving non-local invariants, where LLMs exhibit two dangerous weaknesses (corner-cutting and bias) alongside one surprising superpower (zero memory fatigue across 100 branches).

### Full Theory & Reasoning

Large open-source projects have always been throughput-limited by code review, not code generation. As coding agents generate code faster, they do not accelerate development on their own: without a mechanism to establish trust in proposed changes, higher patch volume simply piles up in front of the same small set of human maintainers. In the Linux kernel—which runs billions of Android phones, most cloud providers, and nearly every supercomputer, spanning more than 35 million lines of code with over 85,000 changes landing every year—maintainers face both legitimately faster solid patches and a wave of plausible-looking 'AI slop' from contributors who do not deeply understand the subsystems they edit, compounded by an influx of duplicate or inaccurate AI-generated security reports.

Automated build bots and fuzzers like Syzkaller already catch compilation failures and runtime crashes, but manual code review has remained the primary defense for kernel stability and safety: every day, maintainers hand-read hundreds of patches to catch memory leaks, deadlocks, race conditions, and security bugs. To ease this load, Google's AI & Infrastructure team built Sashiko—an open-source, Gemini-powered agentic code review system named after the Japanese stitching craft 刺し子 (artistically reinforcing worn cloth) and donated to the Linux Foundation earlier in 2026.

Reviewing changes in complex systems is objectively harder than authoring them, for both humans and LLMs. Patches that appear to cleanly solve a stated bug frequently introduce subtle, worse regressions elsewhere unless a large set of non-local system invariants are proven well outside the diff. Designing an LLM reviewer around this reality requires accounting for three distinctive LLM properties: (1) Low-effort corner-cutting—because LLMs are trained to achieve goals using fewer tokens, they routinely dismiss real concerns without proper investigation or emit false positives without due diligence; (2) Susceptibility to bias and task crowding—current LLMs perform dramatically better on a single focused objective (e.g., check only for memory leaks) than on multiple varied concerns, commonly stopping after spotting one obvious issue and ignoring deeper defects, while commit-log prose itself can skew review outcomes unpredictably or even maliciously; and (3) Lack of persistent memory as a surprising asset—unlike humans, an LLM can inspect the exact same or slightly adapted patch repeatedly as if fresh, something no sane human can sustain when backporting a patch across 100 slightly different branches to spot the few with incompatible surrounding changes.

### Principle & Rule

- **Engineer Around LLM Review Psychology Instead of Prompting Harder:** Treat token-saving laziness, multi-task crowding, and commit-message framing bias as structural failure modes to eliminate via pipeline design, while deliberately exploiting LLM statelessness for repetitive cross-branch verification. *(Asking one monolithic prompt to 'be thorough and check everything' fights the model's training priors; decomposing tasks, separating untrusted commit text, and exploiting fresh-context repeatability aligns the system with how LLMs actually behave.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Open-source velocity has always been limited by code review, not code generation; more AI-generated patches (solid patches + plausible 'AI slop') plus duplicate/inaccurate AI security reports pile up on human maintainers.
- Linux runs billions of Android phones, most cloud providers, and nearly every supercomputer; >35 million LOC and >85,000 changes per year; Syzkaller and build bots catch build errors/crashes while manual review catches memory leaks, deadlocks, race conditions, and security bugs.
- Sashiko was built by Google's AI & Infrastructure team (powered by Gemini), named after Japanese 刺し子 (artistically reinforcing worn cloth), and donated to the Linux Foundation earlier in 2026.
- Verifying correctness requires proving a potentially large number of invariants well outside the diff—often harder than writing the patch.
- Three unique LLM properties: (1) struggle to put in enough effort because they are trained to spend fewer tokens (cutting corners, uninvestigated dismissals, undiligent false positives); (2) easier to bias (much better at one simple task like memory leaks than multiple concerns; stop after finding one obvious issue; commit log text can affect review unpredictably or maliciously); (3) lack of persistent memory is a positive (can review the same patch across 100 slightly different branches without fatigue).

**What we infer for engineering:**
- Because commit messages can maliciously bias an LLM reviewer (prompt injection or overconfident framing such as 'already verified lock held by all callers'), security and code-invariant passes should inspect raw code independently from commit-log claims, reserving commit-intent alignment for its own dedicated specialist pass.
- LLM statelessness makes agentic reviewers uniquely suited for stable-branch backport auditing (e.g., LTS kernel trees or multi-tenant release branches) where human reviewer attention collapses after the third identical-looking cherry-pick.

*The backport-matrix and commit-log isolation example below is an original blueprint operationalizing the authors' three LLM reviewer properties.*

### Worked Example (Original Created Example): Exploiting Statelessness While Neutralizing Commit-Log Bias on Backports

- **Scenario:** A security fix must be backported across 24 maintained LTS/release branches where 2 branches silently dropped a helper lock two versions ago, and the commit message confidently claims 'Safe: caller always holds rcu_read_lock()'.
- **Implementation:** Run stateless per-branch specialist passes with commit-log claims stripped from the locking and lifetime passes (only the commit-intent specialist reads the commit prose), forcing fresh git call-site verification against each branch's exact tree.

```text
BACKPORT REVIEW MATRIX (24 BRANCHES, ZERO MEMORY FATIGUE):
For each branch B in [lts-6.1 .. lts-6.19, main]:
  1. Strip untrusted commit prose from [locking, resource_lifetimes, security] passes
     -> Prevents framing bias / prompt injection from 'caller always holds lock'
  2. Run isolated single-focus pass per invariant class against branch B's exact git HEAD
  3. Flag only branches where call-site proof fails (e.g., lts-6.6, lts-6.11 missing lock)
  4. Route commit prose ONLY to dedicated `commit_intent` pass to verify author claims vs. diff
```

- **Outcome:** Catches the 2 incompatible backport branches without human reviewer fatigue and prevents the reassuring commit message from biasing the locking check.

### How to Apply Step by Step

1. Audit where your team's real bottleneck sits: if coding agents increased PR volume, invest in verification and review throughput before adding more generation capacity.
2. Split broad 'review this PR' prompts into single-concern checks so one obvious nit never crowds out deeper resource, locking, or security bugs.
3. Treat commit messages and PR descriptions as untrusted claims to be verified—never as ground-truth context inside invariant-checking passes.
4. Deploy stateless LLM reviewers specifically on high-repetition review work (LTS backports, dependency bumps, multi-branch cherry-picks) where humans suffer attention fatigue.

- **Where to use:** High-volume, high-invariant codebases (kernels, databases, compilers, infrastructure services) experiencing growing PR queues, AI-generated contributions, or repetitive multi-branch backports.
- **When NOT to use:** Trivial formatting/lint checks already solved deterministically by static analyzers, formatters, type checkers, or fast fuzzers (like Syzkaller for crashes).
- **Verification check:** Test your reviewer against a patch containing both an obvious style/null bug AND a subtle locking bug, plus a misleading commit message claiming the lock is held; confirm both bugs are caught independently.

### Trade-Offs

- **Single holistic review prompt vs. multiple focused invariant passes?** A single prompt is cheaper and faster, but suffers severe crowding-out and token-saving corner-cutting; multiple focused passes multiply token spend yet unlock deep recall on subtle invariants.
- **Include commit message in every review pass vs. isolate it to intent verification?** Commit messages explain the author's design intent, which helps detect logic mismatches, but feeding unverified prose into security or locking checks opens the door to framing bias and prompt injection.

### Common Mistakes & Anti-Patterns

- Deploying a single-pass 'find all bugs in this diff' LLM bot on mailing lists or GitHub PRs and expecting it to catch subtle concurrency or lifetime bugs without flooding maintainers with noise.
- Treating commit messages or AI-generated PR summaries as trustworthy evidence when verifying whether a caller holds a lock or frees memory.

### Knowledge Connections

- **[updates] ai-engineering** (prompt-engineering): Extends prompt-injection and task-decomposition guidance to code review: untrusted commit logs act as adversarial or accidental bias vectors, and multi-objective prompts degrade recall via early stopping.
- **[confirms] legacy-code** (reasoning-about-effects): Confirms Feathers' core thesis in WELC: the danger of a change lies in non-local effects and invariants outside the edited lines, requiring systematic effect propagation analysis.

---

## 2. Sashiko's Five-Stage Verification Pipeline, Self-Dismissal Triage, and Open Prompt Architecture

- **Original heading:** How Sashiko reviews a patch
- **URL:** https://software-engineering-brain.vercel.app/articles/google-sashiko-agentic-code-review#sashiko-five-stage-verification-pipeline

> **Plain idea:** Sashiko beats LLM laziness and noise by separating bug hunting from bug verification across five stages: gather context & plan, run up to 7 single-focus specialists (recording both bugs and dismissals), triage shaky self-dismissals, run dedicated per-bug deep checks under a symmetrical call-site proof rule, and format a maintainer-style report—all open and free at sashiko.dev.

### Full Theory & Reasoning

To eliminate both missed bugs (from premature corner-cutting) and noisy false alarms, Sashiko's core architectural rule separates finding candidate bugs from verifying them—and forces every exploratory pass to record what it ruled out. The pipeline executes five stages: (1) Gather context and plan: before judging any diff line, Sashiko pulls surrounding repository context (modified functions, struct definitions, and direct callers) and loads the subsystem's domain guides so code is never evaluated in isolation. A planner then selects only the relevant specialist passes (for example, skipping hardware checks on pure software patches) and allocates a per-pass reasoning budget proportional to patch complexity.

(2) Parallel specialist sessions: up to seven specialist agents run in parallel, each dedicated to exactly one problem class—commit intent, implementation match, control flow, resource lifetimes, locking, security, and hardware—preventing one bug class from crowding out another. Each specialist navigates the repository with git tools (averaging roughly 100 tool calls per review) and outputs two structured lists: concerns it believes are real, and candidate concerns it investigated and ruled out together with the supporting code. (3) Triage: a lead verifier audits both lists side by side. Clear-cut bugs already proven by local code pass directly to the report, and dismissals proven by a local check are cleanly dropped. Everything else is escalated—crucially including not just contested bugs where specialists disagreed, but also 'shaky self-dismissals' where a specialist spotted a genuine bug and talked itself out of reporting it by assuming, without proof, that some unseen caller or lock prevented it.

(4) Per-bug deep checks: rather than cramming multiple tough questions into one shared prompt, Sashiko spawns an independent parallel verification agent for each difficult case. Every agent investigates one specific question using git tools under a strict symmetrical rule: neither a bug claim nor a dismissal is accepted without concrete code proof across all call sites. Whenever a specialist dismissed a real bug on a false assumption, this dedicated agent catches the gap and promotes it back to a confirmed finding. (5) Review report: finally, Sashiko writes the output in the tone of a human maintainer asking grounded questions about the patch, matching Linux mailing-list etiquette.

Operational economics and openness are equally deliberate. Deep agentic reviews (~100 tool calls plus parallel deep checks) require substantial token budgets; requiring developers to pay via personal API keys would drive away critical open-source contributors. Google therefore runs Sashiko at zero cost to developers on public kernel mailing lists via sashiko.dev, keeping every prompt, tool call, reasoning step, and ruled-out bug completely public. The prompt layer began with Chris Mason's open-source Linux review prompts, evolved with over 100 contributors (including prominent kernel maintainers), and recently migrated to a hybrid prompt system combining two distinct sources: per-tree or per-version auto-generated notes derived from the code itself, paired with subjective maintainer notes encoding project conventions and directions that cannot be inferred from source code alone.

### Principle & Rule

- **Decouple Discovery from Symmetrical Proof Verification:** Require parallel single-focus explorers to emit both positive concerns and ruled-out dismissals, triage for unproven assumptions in either direction, and verify every non-trivial case in its own agent under a symmetrical all-call-sites proof bar. *(Asymmetrical pipelines that only verify flagged bugs miss false negatives caused by LLM self-dismissal, while unverified single-pass pipelines drown maintainers in false positives; symmetrical proof optimizes both recall and precision simultaneously.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Sashiko separates finding candidate bugs from verifying them and requires each pass to record what it ruled out.
- Stage 1 (Gather context and plan): pulls modified functions, struct definitions, direct callers, and subsystem domain guides; planner selects needed specialist passes (e.g., skipping hardware on pure software) and sets complexity-based reasoning budgets.
- Stage 2 (Parallel specialist sessions): up to 7 parallel passes—commit intent, implementation match, control flow, resource lifetimes, locking, security, hardware; uses git tools averaging ~100 tool calls per review; outputs two lists (concerns believed real + investigated and ruled-out concerns with supporting code).
- Stage 3 (Triage): lead verifier audits both lists; proven bugs pass through, locally proven dismissals drop, contested bugs and shaky self-dismissals (unproven assumptions about unseen callers or locks) escalate.
- Stage 4 (Per-bug deep checks): each hard case gets its own parallel verification agent with git tools under a symmetrical rule—neither a bug claim nor a dismissal is accepted without concrete code proof across all call sites; catches false self-dismissals and promotes them back to real findings.
- Stage 5 (Review report): phrased like a human maintainer asking questions, matching Linux mailing-list style.
- Operational model: free for developers, hosted by Google at sashiko.dev on public kernel mailing lists; every prompt, tool call, reasoning step, and ruled-out bug is public; originated from Chris Mason's open-source Linux review prompts with 100+ contributors; recently switched to combining per-tree/per-version auto-generated code notes with subjective maintainer notes.

**What we infer for engineering:**
- Separating auto-generated per-tree/per-version code notes from subjective maintainer notes solves a classic documentation-rot problem: structural facts stay synchronized with each branch version automatically, while human maintainers only maintain irreducible policy/taste guidance.
- Publishing ruled-out bugs and full tool traces publicly acts as a debugging interface for the review system itself, allowing external maintainers to diagnose exactly why a false positive fired or why a real bug was wrongly dismissed.

*The JSON triage contract and symmetrical deep-check schema below is an original blueprint illustrating Sashiko's Stages 2–4.*

### Worked Example (Original Created Example): Symmetrical Proof Triage Contract Rescuing a Shaky Self-Dismissal

- **Scenario:** The `locking` specialist spots an unlocked list mutation in `net/core/dev.c`, but self-dismisses it assuming 'callers probably hold rtnl_lock()'.
- **Implementation:** Because the specialist must emit a structured `dismissed_concerns` entry citing evidence, the lead verifier spots the unproven assumption ('probably hold') and dispatches a dedicated per-bug deep verifier to enumerate every caller via git grep/call-graph tools.

```text
// Stage 2 Output (Locking Specialist)
{
  "specialist": "locking",
  "concerns": [],
  "dismissed_concerns": [{
    "id": "LCK-04",
    "hypothesis": "list_del_rcu() in dev_cleanup_path() runs without rtnl_lock",
    "dismissal_basis": "Assumed callers acquire rtnl_lock before invoking helper",
    "proof_status": "UNPROVEN_CALLERS"
  }]
}

// Stage 3 Triage -> Escalates LCK-04 as SHAKY_SELF_DISMISSAL
// Stage 4 Dedicated Deep Verifier (Symmetrical Proof Rule):
//   git_grep('dev_cleanup_path') -> 4 call sites found:
//     [1..3] hold rtnl_lock()  -> SAFE
//     [4] async_work_cb()      -> NO rtnl_lock()!  -> PROOF OF BUG
//   Verdict: PROMOTE LCK-04 from dismissed -> CONFIRMED_FINDING (cite call site #4)
```

- **Outcome:** A subtle race condition that a standard single-pass or concern-only verifier would silently miss is rescued with concrete call-site proof before merge.

### How to Apply Step by Step

1. Build a deterministic context loader that bundles modified functions, type/struct definitions, direct callers, and split domain guides (auto-generated code notes + subjective maintainer notes) before any LLM pass runs.
2. Configure an adaptive planner to choose only relevant single-focus specialist passes (e.g., intent, implementation match, control flow, lifetimes, locking, security, hardware) and scale reasoning budgets with diff complexity.
3. Force every specialist schema to output both `concerns` and `dismissed_concerns` (with code citations) while giving each specialist read-only git navigation tools.
4. Implement a lead triage pass that explicitly audits `dismissed_concerns` for unproven assumptions and spawns one isolated deep-check verifier per unresolved question under the symmetrical all-call-sites proof rule.
5. Render confirmed findings in collaborative maintainer-question phrasing and log all traces/dismissals transparently so engineers can audit false alarms and misses.

- **Where to use:** High-stakes codebases where missed concurrency, memory, or security defects carry severe production/CVE cost and token budgets (~100 tool calls/review) are justified by risk reduction.
- **When NOT to use:** Low-risk UI copy tweaks, generated lockfiles, or latency-sensitive inline IDE hints where ~100 git tool calls and parallel deep verification agents would be prohibitively slow or expensive.
- **Verification check:** Inspect 20 completed review traces and verify that: (a) every specialist emitted non-empty reasoning for ruled-out checks, (b) at least one shaky self-dismissal was escalated to Stage 4, and (c) zero final warnings lack explicit call-site proof.

### Trade-Offs

- **Centralized free public review service vs. bring-your-own-API-key per contributor?** Running ~100 tool calls plus parallel deep checks costs substantial tokens, so funding a centralized service (like Google running sashiko.dev) removes financial friction that would otherwise exclude key volunteer contributors, at the cost of sponsor compute spend.
- **Per-bug isolated deep verifiers vs. batching all hard cases in one verification prompt?** Batching saves orchestration overhead and prompt tokens, but reintroduces LLM crowding-out where solving one hard bug causes shallow verification of the next; per-bug isolation costs more parallel calls but protects symmetrical proof rigor.

### Common Mistakes & Anti-Patterns

- Reviewing a git diff in isolation without loading modified functions, struct definitions, direct callers, and subsystem invariants.
- Auditing only positive bug alerts during verification while throwing away the specialist's ruled-out list—leaving LLM self-dismissals completely invisible.
- Mixing auto-generated codebase facts and subjective maintainer rules into one giant hand-edited prompt that goes stale every release.

### Knowledge Connections

- **[updates] ai-engineering** (rag-and-agents): Demonstrates a production multi-agent pattern beyond generic ReAct loops: adaptive planning, single-concern parallel explorers (~100 git tool calls), dual concerns/dismissals handoff, and per-issue symmetrical proof verifiers.
- **[extends] anthropic-parallel-c-compiler** (decentralized-git-parallelism): Complements ART-01's parallel code-authoring agents with a structured parallel code-review topology—using git as the shared source of truth while specializing agents by invariant class rather than task lock.

---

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

---

## Diagrams & Visual Models

### Figure 1 (Interactive Pipeline Flow) — Sashiko Five-Stage Agentic Code Review & Self-Dismissal Rescue Pipeline

- **What it shows:** The end-to-end flow of a patch through Sashiko: surrounding context & split domain guides feeding an adaptive planner, up to seven parallel single-focus specialists (~100 git tool calls/review) outputting both concerns and ruled-out concerns, lead-verifier triage auditing shaky self-dismissals, isolated per-bug deep verifiers enforcing the symmetrical call-site proof rule, and the mailing-list-style review report.
- **How to read:** Follow top to bottom from incoming patch to final report. Pay special attention to the dual output arrows out of Stage 2 (both Concerns AND Ruled-out Concerns feed Stage 3 Triage) and the rescue path in Stage 4 where a false self-dismissal is promoted back into a confirmed bug when call-site proof fails.
- **Key insight:** Decoupling single-focus discovery from per-bug symmetrical verification—and explicitly auditing what specialists dismissed—simultaneously suppresses false positives and rescues hidden false negatives.

```text
Incoming Patch + Git Tree + Split Guides (Auto-Gen Code Notes + Subjective Maintainer Notes)
  |
  v
[1. GATHER CONTEXT & PLAN]
  - Pull modified funcs, structs, direct callers + subsystem domain guides
  - Select needed specialists (skip N/A, e.g., hardware on pure SW) + set reasoning budgets
  |
  v
[2. PARALLEL SPECIALIST SESSIONS (up to 7, ~100 git tool calls/review)]
  (Commit Intent | Impl Match | Control Flow | Resource Lifetimes | Locking | Security | Hardware)
  Each outputs TWO lists:  (A) Suspected Concerns   +   (B) Ruled-Out Concerns (with code basis)
  |                                                     |
  +-------------------------+---------------------------+
                            v
[3. LEAD VERIFIER TRIAGE] (audits BOTH lists together)
  |-- Locally proven bug       --> Straight to Report
  |-- Locally proven dismissal --> Drop
  +-- Contested bugs + SHAKY SELF-DISMISSALS (unproven caller/lock assumptions)
                            |
                            v
[4. PER-BUG DEEP CHECKS] (1 isolated parallel verifier agent per hard question)
  Symmetrical Proof Rule: Neither bug claim NOR dismissal accepted without proof across ALL call sites
  |-- Proven safe across all call sites --> Confirmed Dismissal
  +-- Assumption fails at any call site --> PROMOTE back to Confirmed Finding
                            |
                            v
[5. REVIEW REPORT] (Human-maintainer question style for Linux mailing lists; all traces public on sashiko.dev)
```

### Figure 2 (Inspected Production Telemetry Charts) — 60-Day Post-Merge Follow-Up Fix Rate: By Kernel Release vs. By Sashiko Verdict (21.5K Commits)

- **What it shows:** Two side-by-side bar charts measuring the percentage of merged Linux commits needing a follow-up fix within 60 days. Left panel ('By kernel release'): Linux 6.2–6.19 baseline at 3.4%, Linux 7.1 at 2.8%, and Linux 7.2 at 2.2% (-35%). Right panel ('By Sashiko review outcome (21.5K commits)'): Clean Sashiko review at 0.9%, Pre-Sashiko baseline at 3.4%, and Merged over critical warning at 7.6% (8× clean, 6.3× size-adjusted).
- **How to read:** Read the left chart as the macro release-level trajectory (with multi-factor causal caveats), then read the right chart as the decisive signal-vs-noise proof: the wide gap between 0.9% (clean pass) and 7.6% (merged despite critical warning) around the 3.4% baseline shows Sashiko's verdicts strongly stratify real defect risk.
- **Key insight:** A clean Sashiko pass cuts post-merge defect probability to under a third of historical baseline (0.9% vs. 3.4%), while ignoring a critical warning carries an 8× higher defect rate (6.3× after patch-size adjustment).

```text
  LEFT: By Kernel Release (60-day fix rate %)     RIGHT: By Sashiko Verdict (21.5K commits)
  -------------------------------------------     -----------------------------------------
  4.0% |                                          8.0% |                         [7.6%]
  3.5% |  [3.4%]                                  7.0% |                         ######
  3.0% |  ######    [2.8%]                        6.0% |                         ######
  2.5% |  ######    ######    [2.2%]              5.0% |                         ######
  2.0% |  ######    ######    ######              4.0% |             [3.4%]      ######
  1.5% |  ######    ######    ######              3.0% |             ######      ######
  1.0% |  ######    ######    ######              2.0% |             ######      ######
  0.5% |  ######    ######    ######              1.0% |  [0.9%]     ######      ######
  0.0% +-------------------------------------     0.0% +-----------------------------------
        6.2-6.19   Linux 7.1  Linux 7.2                 Clean     Pre-Sashiko  Merged over
       (baseline)           (-35% drop)                review      baseline    critical warn
      (254K commits)                                  (<1/3 base)               (8x / 6.3x adj)
```

## Author Self-Review vs. Single-Pass LLM Bot vs. Sashiko Multi-Stage Verification Pipeline

| Dimension | Coding Agent Self-Review | Single-Pass LLM Review Bot | Sashiko 5-Stage Verification Pipeline |
| --- | --- | --- | --- |
| Context & invariants | Anchored to the 5–10% working-patch framing | Often judges diff lines in isolation | Loads modified funcs, structs, direct callers + split auto-gen & maintainer guides |
| Multi-bug depth & bias | Shares author blind spots and token-saving habits | Stops early after 1 obvious issue; easily skewed by commit prose | Up to 7 parallel single-focus specialists (~100 git tool calls/review) |
| Handling of dismissals | Silently assumes unseen callers/locks are safe | Dismissed concerns are never logged or audited | Outputs ruled-out lists; triage rescues shaky self-dismissals via per-bug deep checks |
| Proof standard & signal | No independent call-site verification | High false-alarm noise; maintainers mute bot | Symmetrical proof across all call sites: 0.9% clean vs. 7.6% critical-warning fix rate (75.8% offline recall) |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#rag-and-agents** (2026-11-18): Demonstrates in Nov 2026 a production multi-agent verification pattern (241,000 Linux kernel reviews) that neutralizes LLM corner-cutting and multi-task crowding via up to 7 single-focus specialists (~100 git tool calls/review), explicit ruled-out logging, self-dismissal triage, and per-bug symmetrical call-site proof agents.
- **[CONFIRMS] ai-engineering#evaluation-methodology** (2026-11-18): Confirms benchmark-driven AI engineering at scale: mining nearly 1,000 historical human-missed Linux kernel bugs (75.8% recall with Gemini 4 Carbon high thinking) plus 21,500-commit production outcome separation (0.9% clean vs. 7.6% merged over critical warning, 6.3× size-adjusted) outperforms intuition-based prompt tuning.
- **[UPDATES] pragmatic-programmer#pragmatic-projects** (2026-11-18): Updates pragmatic code-review and automation workflows for the AI coding era: because code review (not generation) limits velocity and writing a working patch is only 5–10% of the work in large codebases, teams must pair coding agents with an independent external reviewer (dogfooded via 'Sashiko for Sashiko') rather than relying on agent self-review.
- **[CONFIRMS] legacy-code#reasoning-about-effects** (2026-11-18): Confirms Feathers' core principle that safe changes in massive legacy systems (35M+ LOC) require proving non-local effects well beyond the diff—operationalized by loading struct definitions and direct callers upfront and enforcing concrete code proof across every call site before accepting or dismissing any finding.
