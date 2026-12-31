# Reference Article Sections for `sashiko-agentic-code-review-pipeline`

- Original source: https://cloud.google.com/blog/products/application-development/lessons-from-building-sashiko-an-agentic-code-review-system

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

