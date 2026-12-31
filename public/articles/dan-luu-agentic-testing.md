# ART-02 · How well do agents use test/verification techniques?

> A 30-condition empirical benchmark (160 runs each on Rust Zstd + 40 on IMAP) showing why naming formal methods, TDD, or bloated third-party Agent Skills usually performs worse than no instructions—and what actually makes agents write real tests.

- **Author / Organization:** Dan Luu · Dan Luu
- **Published:** 2026
- **Track:** AI-Native Software Engineering
- **Original Source:** https://danluu.com/agentic-testing/
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing
- **Verification Proof:** 10/10 independent Q&A · Ledger 20/22 extracted (1 skipped)

## Understanding the Article

- **Problem solved:** Teams adopting coding agents assume that simply instructing an agent to 'use TDD', 'prove it in Verus/TLA+', 'fuzz it', or install a popular testing Agent Skill will automatically raise software correctness. In reality, unguided agents apply verification tools superficially, burn tokens on bloated tutorial skills, and still ship subtle implementation bugs.
- **Target audience:** Staff/principal engineers, AI-native engineering leads, QA/verification specialists, and developers authoring AGENTS.md files or Agent Skills for autonomous coding workflows.
- **Central argument:** Simply naming a testing technique, formal verification tool, or installing a large tutorial-style Agent Skill almost never beats giving no testing instructions at all (Default): coding agents either write the same weak unit tests inside a new wrapper or prove/fuzz irrelevant trivial properties. Correctness improves only when humans establish concrete test structure, structured input generators with shrinking (like proptest), separate test-crate boundaries, or concise behavior-nudging deltas calibrated to the model's actual failure modes.
- **Progression:** The article pre-registers 6 hypotheses, evaluates 26 prompt conditions plus 4 Agent Skills on Zstd in Rust (160 runs each across medium/xhigh efforts) and IMAP RFC (40 runs each), audits what agents actually did inside every formal, unit/differential, randomized, and skill condition, contrasts third-party tutorial skills against a 2-minute behavior-nudging skill, and closes with practical test-structuring tactics, MacIver's skill-authoring response, and runaway-process harness hygiene.

### How to Explain to Humans

Think of the streetlight joke: if you tell an unguided coding agent 'use Verus' or 'do TDD', it doesn't hunt where the real bugs hide in the dark—it writes easy proofs like `A => A`, feeds random garbage that hits the first parser error, or tests four identical streams so a reversal bug stays invisible. Worse, giant 20k-token tutorial skills add up to 41% cost while lowering pass rates. What works is setting up a small concrete harness (structured generators, shrinking, separate test crate) and giving concise rules that explicitly counter the agent's lazy defaults.

### How LLMs Should Operationalize This

Never assume naming a testing methodology or loading a bulky third-party testing SKILL.md improves correctness. Default to structured property-based inputs with shrinking (e.g., proptest) over fixed input/output unit tests or uniform random-byte fuzzing; construct asymmetric non-palindromic boundary cases targeting high-risk logic; isolate tests from implementation interfaces (separate test crate + AGENTS.md rules); write skills as brief behavior-nudging deltas rather than tutorials; and enforce process-group reaping and linear-time regex tools (ripgrep/Rust regex) in agent harnesses.

## Core Principles

- **Naming a Verification Technique Does Not Activate It:** Telling a coding agent 'use Verus', 'use TDD', or 'do differential testing' causes it to wrap its default poor unit-testing habits in new syntax or verify trivial properties; Default (no instructions) outperforms most named techniques.
- **Structured Input Generators + Shrinking Beat Fixed Unit Tests:** Fixed input/output tests tempt agents to rubber-stamp their own buggy outputs, while raw random bytes repeatedly hit early rejection paths; structured random generators paired with shrinking (proptest) explore bug-prone states and isolate minimal failures.
- **Write Agent Skills as Concise Behavior Deltas, Not Tutorials:** Large tutorial-style skills (>20k tokens) inflate token costs even at 99.85% prompt cache hit rates and can degrade correctness; effective skills are short nudges calibrated to steer a specific model/effort away from observed failure modes.
- **Inspect Agent Traces Before Trusting Benchmark Averages:** Even 160 runs can hide severe statistical illusions—such as ECC appearing competitive only because the 16 runs that ignored or barely read the skill scored 100%, or ACL2 OOM exclusions biasing averages.
- **Enforce Test Separation and Process Hygiene in the Harness:** Use structural boundaries (separate test crates, locked public interfaces in AGENTS.md), linear-time CLI tools (ripgrep instead of backtracking Perl PCRE), and automatic child-process reaping so agent defaults cannot subvert verification or leak runaway jobs.

---

## 1. 30-Condition Benchmark Design, Pre-Registered Predictions, and Why Default Beats Almost Everything

- **Original heading:** Introduction, Predictions, Overall results, Prediction accuracy & Experimental Details
- **URL:** https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing#experiment-setup-and-overall-findings

> **Plain idea:** Across 30 testing/verification conditions (160 runs each on Rust Zstd plus 40 on IMAP), giving coding agents NO testing instructions at all (Default) beat almost every named formal method, TDD prompt, and popular third-party testing skill—because agents do not know how to apply these techniques effectively by default.

### Full Theory & Reasoning

Dan Luu motivated this study by an apparent paradox: coding agents make it easier than ever for a testing expert to hit a high quality bar, yet real-world software quality seems to be getting worse—implying that common developer defaults work poorly. To test whether non-expert prompts ('use TDD', 'use Lean 4', 'use QuickCheck') improve correctness, he re-used his Rust Zstd implementation benchmark (previously used to compare agentic programming language effectiveness) and supplemented it with the IMAP RFC (40 runs per condition/effort, i.e., 80 runs total per condition across both efforts) plus a few runs on other random RFCs. All Zstd runs used Codex with GPT-5.6 Sol across `medium` and `xhigh` effort levels—averaging 80 runs per condition and effort (160 runs total per condition across `medium` and `xhigh`)—measuring total cost versus the fraction of runs passing 100% of hidden tests (with bootstrap covariance and 50% uncertainty). Note that `max` effort was also observed (not plotted): it tracked `xhigh` closely (unlike `medium`) and achieved slightly better correctness than `xhigh` at substantially better cost.

The study tested 26 prompt conditions—ACL2, Alloy, 'Audit and fuzz risky areas', 'Audit first', Creusot, Default (no additional instructions), Differential testing, Fuzzing, Hegel, Insta, Judgement (use the best technique), Kani, Lean 4, 'Make no mistakes', Metamorphic testing, Mutation testing, Property-based testing, Proptest, QuickCheck, rstest, Rust built-in test framework, SMT solvers (with Z3, cvc5, and Yices installed), Spin, TDD, TLA+, and Verus—plus 4 Agent Skills: the official Hegel skill, the ECC Rust test skill (from ECC, a 250k-star / 38k-fork skill collection), the Trail of Bits property-test skill, and a quick custom skill Dan wrote himself. All 6 pre-registered predictions proved true on headline outcomes: TDD underperformed (55% confidence), formal methods did not overperform (52%—true, though because agents couldn't use them rather than parity on simple tasks), 'Make no mistakes' did not beat Default (95%), ECC skill did not outperform (65%), Hegel skill (>20k tokens) did not outperform (65%), and Trail of Bits skill did not outperform (55%). Two implicit unregistered guesses turned out false: Dan expected Lean 4 to do well among formal methods and expected his own 2-minute custom skill to be mediocre to bad.

The headline empirical finding is stark: nothing wildly outperformed, and Default (no extra instructions) scored well above average. At `xhigh`, fuzzing and property-based testing slightly edged out formal methods on average (while `medium` was far more mixed), and all three Codex-recommended third-party testing skills underperformed. Tracing actual runs explained why: echoing Gary Bernhardt's quip that AI agents build their testing strategy around 'the pathological cases dreamed up by someone objecting to mocks 15 years ago', agents either wrote their usual weak unit tests inside a new framework or applied techniques superficially (proving irrelevant properties, throwing random invalid bytes at rejection paths, or testing four identical bitstreams that cannot catch transposition bugs). On `xhigh`, agents reliably made their own tests pass, but the tests themselves were poor; looping at lower effort (`medium`) stalled out even worse. On IMAP—more of a 'business logic' task, cheaper than Dan's Pandoc eval which cost >$1k/run on weak languages and $700/run in Rust for only 30% passing tests—only 1 run across all conditions achieved a perfect 100% score ('Make no mistakes' on `medium`, 2.5% vs. 0% elsewhere). Crucially, Dan notes RFCs are *clearer and less ambiguous* than real-world specs, so real-world agentic testing failures are likely the same or worse.

Dan highlights two deeper methodological lessons. First, as of September 2026, AI labs appear not to have built serious RL environments for effective testing (unlike bounded runtime optimization, where agents excel); when Dan asked ChatGPT to fact-check that claim, it cited three papers that trained agents to write small unit tests—the exact opposite of the randomized/invariant techniques serious verification subfields converged on—while early academic RL+randomized-testing work has not visibly landed in frontier lab training. Second, failures are deeply idiosyncratic (just like agents misusing Clojure `byte` instead of `unchecked-byte` despite knowing Java semantics, whereas Rust's memory safety was the one rare claim validated against C/C++ in Pandoc), much like poker 'range advantage' cocktail-party heuristics invalidated by actual solver data. Even more subtly, Dan warns that short-prompt agent scripts setting up the experiment initially produced compelling-looking fake winners that vanished into a boring negative result once experimental setup errors were fixed.

### Principle & Rule

- **Benchmark Interventions Against a No-Instruction Baseline:** Always measure any testing prompt, methodology, or Agent Skill against a plain Default baseline across sufficient samples and audit the generated tests and harness setup before declaring a win. *(Unguided verification directives frequently degrade correctness and inflate cost compared to doing nothing, while small-N runs and agent-scripted eval bugs easily manufacture illusory wins.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Evaluated 26 prompt conditions + 4 skills on Rust Zstd using Codex with GPT-5.6 Sol at `medium` and `xhigh` efforts (averaging 80 runs per condition/effort = 160 runs total per condition), measuring cost vs. fraction passing 100% of hidden tests (bootstrap covariance, 50% uncertainty). Also ran 40 runs/condition per effort (80 total per condition) on IMAP RFC and a few runs on other RFCs.
- Observed `max` effort (not plotted) correlated highly with `xhigh` (distinct from `medium`) and achieved slightly better correctness than `xhigh` at substantially better cost.
- Pre-registered predictions (all 6 True on outcome): TDD underperforms (55%), Formal methods do not overperform (52%, true for wrong reason), Make no mistakes does not outperform (95%), ECC skill 250k stars/38k forks does not outperform (65%), Hegel skill >20k tokens does not outperform (65%), Trail of Bits skill does not outperform (55%). Unregistered implicit guesses (both False): Lean would do well; custom skill would be mediocre/bad.
- Gary Bernhardt quote: AI agents take pathological mocking cases dreamed up 15 years ago and make them the backbone of their testing strategy.
- On IMAP, only 1 run achieved a perfect 100% score ('Make no mistakes' on `medium` = 2.5% vs. 0% others). Pandoc eval context: >$1k/run on weak languages, $700/run in Rust for 30% passing tests. RFC specs are clearer and less ambiguous than real-world specs.
- As of September 2026, ChatGPT fact-check cited 3 papers training agents to write poor small unit tests; short agent-written experimental setup prompts initially created fake compelling results before fixing; Clojure `unchecked-byte` vs. `byte` and poker 'range advantage' illustrate idiosyncratic failures vs. folk heuristics.

**What we infer for engineering:**
- Before rolling out any org-wide testing prompt or AGENTS.md mandate, engineering teams should run a controlled A/B against a zero-instruction Default arm—because well-intentioned testing mandates routinely produce negative ROI.
- Using higher reasoning effort (`xhigh`/`max`) with a lean prompt can outperform both lower effort loops (`medium`) and heavily prompted runs on both correctness AND dollar cost.

*The A/B verification-intervention evaluation protocol below is an original creation operationalizing Dan Luu's baseline-first benchmarking discipline and setup-audit guardrails.*

### Worked Example (Original Created Example): Baseline-First A/B Harness for Evaluating Agent Testing Prompts & Skills

- **Scenario:** Your platform team wants to adopt a popular third-party testing skill and a TDD rule in AGENTS.md across 50 developers using coding agents.
- **Implementation:** Run a hidden-test benchmark comparing Default (no extra instructions) against each candidate prompt/skill across >=30 trials per effort tier, log actual skill-invocation timestamps and token/cache spend, and manually audit a stratified sample of both passing and failing traces for setup bugs or fake compliance.

```text
EVAL_PROTOCOL (Pre-Registered Before Running):
1. Arms       : [Default (Control), Candidate_Prompt_A, Candidate_Skill_B]
2. Efforts    : [medium, xhigh] x N>=30 trials per (arm, effort)
3. Hidden Gate: Independent hidden test suite (never visible to agent)
4. Telemetry  : { pass_100pct, total_usd, raw_tokens, cache_hit_rate,
                  skill_opened_bool, skill_opened_turn_idx, tests_written }
5. Human Audit: Inspect >=10 traces per arm BEFORE publishing top-line chart:
   - Did the harness script itself contain setup bugs?
   - Did the agent actually apply the technique or just wrap plain unit tests?
   - Segment score by (never_read vs. late_read vs. early_read) to catch exposure bias.
```

- **Outcome:** Prevents rolling out negative-ROI testing rules or bloated skills, exposing both cost spikes (+26%–41%) and exposure-gradient mirages before they hit developer workflows.

### How to Apply Step by Step

1. Pre-register your hypotheses and define an unprompted Default control arm before evaluating any testing technique or Agent Skill.
2. Score against an independent hidden verification suite (strict 100% pass rate alongside cost) rather than the agent's own self-written tests.
3. Audit the experimental harness itself by hand—never trust a short-prompt agent script to build and score your benchmark without verification.
4. Manually read a sample of agent transcripts across both medium and high effort tiers to verify whether the technique was genuinely used or merely mimicked.

- **Where to use:** Evaluating new coding-agent prompts, AGENTS.md testing rules, formal-method workflows, or third-party Agent Skills before team-wide rollout.
- **When NOT to use:** One-off interactive sessions where a human developer actively reads every test the agent writes and steers it turn-by-turn.
- **Verification check:** Confirm the candidate intervention beats Default on hidden-suite pass rate without hidden exposure bias, excluded OOM crashes, or unacceptable cost inflation.

### Trade-Offs

- **Large-N statistical evals (160 runs) + human trace audit vs. quick 3-run vibe checks?** Quick 3-run tests are cheap but hopelessly noisy for stochastic LLMs, regularly tricking teams into adopting harmful skills; large-N trials plus human trace reading cost real API budget but distinguish genuine signal from variance.
- **Running higher effort (`xhigh`/`max`) once vs. looping `medium` effort repeatedly?** Dan found naive loops at lower effort (`medium`) stall at lower correctness while `max` delivered slightly higher correctness than `xhigh` at substantially lower cost—meaning under-provisioning reasoning effort often costs more overall.

### Common Mistakes & Anti-Patterns

- Trusting top-line public LLM benchmark numbers or letting another LLM summarize eval traces without human inspection (Dan found even SOTA LLMs made basic reasoning errors analyzing the results).
- Assuming a technique that works for human experts will automatically help coding agents when passed as a one-line prompt.

### Knowledge Connections

- **[updates] ai-engineering** (evaluate-ai-systems): Adds 2026 empirical evidence on high variance, setup-script bugs, and the need for human trace audits in agentic coding benchmarks.
- **[confirms] anthropic-parallel-c-compiler** (verifier-and-llm-ergonomics): Reinforces ART-01's core lesson: agents optimize whatever tests exist, so weak self-written tests yield an illusion of correctness even when 100% of agent tests pass.

---

## 2. Formal Methods in Agentic Coding: Vacuous Proofs, Late Models, and Zero Code Fixes

- **Original heading:** Verus, Alloy, Lean 4, Spin, Creusot, SMT, TLA+, Kani & ACL2
- **URL:** https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing#formal-methods-superficial-use

> **Plain idea:** Across all nine formal verification tools tested (Verus, Alloy, Lean 4, Spin, Creusot, SMT solvers, TLA+, Kani, and ACL2), unguided agents almost never proved properties of the actual bug-prone code—writing vacuous `A => A` proofs, modeling easy features late in the run, and falling back on ordinary Rust unit tests for correctness.

### Full Theory & Reasoning

Formal verification has been heavily hyped for AI coding, which led Dan to suspect frontier labs might have trained strong RL environments for tools like Lean 4 or Verus. The data showed the opposite across all nine formal conditions. With **Verus** (an SMT-backed Rust verifier designed to prove properties directly about executable code), agents avoided verifying the real Zstd code and instead proved abstract, low-value bounds or literally vacuous `A => A` tautologies—one real Verus proof required `0 < a <= window, 0 < b <= window, 0 < c <= window` and merely ensured the exact same three inequalities reordered (`c, a, b`). Verus scored worst on `medium` (both lowest perfect-run rate and lowest average tests) and only looked acceptable on `xhigh` because agents poured effort into traditional Rust `#[test]` functions. Tellingly, Verus agents tested Zstd's tricky four-stream jump table in 89/160 runs—coincidentally the exact same count as Default—yet wrote much worse tests (encoding wrong expected results or making all four streams identical) and missed bitstream-reversal bugs with palindromic tests. **Creusot** (same Rust-verification space as Verus) showed the same ineffective pattern, and **Lean 4** (despite Dan's implicit expectation that its popularity would yield strong synthetic RL performance) mostly proved irrelevant arithmetic while leaning on standard Rust tests.

Model checkers fared no better at moving real implementation correctness. **Alloy** (bounded model checker; Alloy 6 adds extra features) placed 2nd worst overall and unusually scored poorly on BOTH `medium` and `xhigh`. While Alloy models were slightly closer to Zstd than Verus's arithmetic proofs, they still modeled the wrong things: in one run, Alloy flagged an 8-bit overflow counterexample that was impossible in the actual 64-bit `usize` Rust implementation, adding needless complexity; in another, a failing Rust test revealed the Alloy spec itself was wrong. **Spin** scored moderately below average on both efforts at lower cost, and modeling a behavior in Spin had *zero correlation* with passing hidden tests for that behavior. **SMT solvers** (with Z3, cvc5, and Yices all available) were used merely as arithmetic scratchpads for FSE state ranges and headers—in a striking concrete bug, the spec required `byte1 + (byte2 << 8) + 0x7F00`, yet agents proved SMT properties related to that expression and *still* wrote `byte1 + (byte2 << 8) | 0x7F00` (bitwise OR instead of addition) in Rust!

Even the three highest-scoring formal conditions revealed hollow ROI upon trace inspection. Under **TLA+**, 159/160 Zstd runs created a TLA+ state-machine model (and 30 modeled bug-prone Huffman/FSE/entropy logic), scoring slightly above average (still below Default)—yet modeling happened *after* standard implementation and tests, agents sometimes found and fixed errors in the TLA+ models themselves, more sophisticated models did not correlate with higher correctness, and Dan found **zero** instances where a TLA+ finding caused a change in the Rust code. On the IMAP RFC—where TLA+ should shine for state and concurrency—only 5/80 agents used TLA+ before coding while 75/80 bolted it on afterward; none modeled multiple observers, event queues, `UIDVALIDITY`, or mailbox epochs (where bugs actually occurred), instead modeling trivial mailbox mutations or `CONDSTORE`/`QRESYNC` where Default already exceeded a **99.6%** pass rate (and TLA+ actually scored lower!).

**Kani** (a Rust model-checking library) achieved the best real usage on executable code, catching **1 real non-trivial bug in 160 runs** that actually changed Rust code—evidence that agents can stumble into real Kani verification and could likely be trained via RL to use it well—but incurred noticeably higher cost because repeatedly reading verbose Kani output inflated input tokens. Finally, **ACL2** scored above Default on paper, yet frequently OOM'd at the **192 GiB** container limit and had OOM runs excluded—introducing opaque selection bias alongside proofs that did not target actual bugs.

### Principle & Rule

- **Bind Formal Proofs Directly to Executable Invariants on High-Risk Surfaces:** Never ask an agent generally to 'use formal methods'; if deploying a formal tool like Kani or Verus, explicitly specify the exact executable function, non-vacuous postcondition, and bug-prone risk surface (e.g., encode/decode bitstream order or state-machine concurrency) to verify before shipping. *(Left to choose their own properties, agents take the path of least resistance—proving tautologies, checking disconnected arithmetic, or modeling already-easy protocol subsets after the code is written.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Verus vacuous proof example (`A => A`): `requires 0 < a <= window, 0 < b <= window, 0 < c <= window, ensures 0 < c <= window, 0 < a <= window, 0 < b <= window`.
- Verus had worst correctness & lowest avg tests on `medium`; tested four-stream jump table in 89/160 cases (same count as Default) but with worse tests (wrong expected values, 4 identical streams); missed bitstream reversal via palindromic tests.
- Alloy: 2nd worst overall, poor on both `medium` and `xhigh`; 8-bit overflow counterexample impossible on 64-bit `usize`; broken Alloy spec fixed after Rust test failed.
- Lean 4: mostly irrelevant arithmetic proofs + Rust unit tests. Spin: zero correlation between modeling a behavior and passing hidden tests. Creusot: ineffective.
- SMT (Z3, cvc5, Yices): used as scratchpad; proved properties around `byte1 + (byte2 << 8) + 0x7F00` yet implemented `byte1 + (byte2 << 8) | 0x7F00`.
- TLA+: 159/160 created models on Zstd (30 Huffman/FSE/entropy), late in workflow, agents sometimes found and fixed bugs inside the TLA+ models themselves, yet 0 instances caused an actual Rust code change (and more sophisticated models did not improve correctness). On IMAP: 5/80 before coding vs 75/80 after; 0 modeled multiple observers, event queues, UIDVALIDITY, mailbox epochs; modeled trivial mailbox mutations or CONDSTORE/QRESYNC where Default had >99.6% pass rate (and TLA+ scored lower).
- Kani: best actual coverage on executable Rust code, caught 1 non-trivial bug in 160 runs that changed Rust code; high input-token cost from reading Kani output repeatedly.
- ACL2: frequently OOM'd at 192 GiB memory limit; OOM runs were excluded, introducing opaque bias.

**What we infer for engineering:**
- Disconnected specification languages (TLA+, Alloy, standalone SMT scripts) suffer a severe 'spec-to-code gap' with agents: even when the agent models or proves a formula correctly, it does not mechanically link back to the Rust/production AST, allowing operator typos like `|` vs. `+` to slip through.
- Code-embedded bounded verifiers (like Kani harnesses directly invoking real Rust functions) have a structural advantage over standalone model languages for agents—provided output verbosity is filtered so Kani logs do not explode input-token spend.

*The Kani vs. Vacuous-Proof contrast below is an original worked example adapting Dan Luu's Verus `A => A` tautology and SMT `+ 0x7F00` vs. `| 0x7F00` bug into an executable Kani proof harness.*

### Worked Example (Original Created Example): Executable Kani Proof Harness vs. Vacuous Abstract Proof

- **Scenario:** An agent implementing a binary protocol header decoder must decode a 16-bit offset `+ 0x7F00` without introducing a bitwise-OR typo (`| 0x7F00`) or an asymmetric bitstream reversal bug.
- **Implementation:** Reject abstract/vacuous specs detached from production functions. Write a Kani proof directly calling the real production `encode_offset` and `decode_offset` functions over all symbolic `u16` inputs (bounded) and asserting exact round-trip equivalence and monotonicity against an independent arithmetic spec.

```text
// BAD (observed agent Verus anti-pattern: vacuous A => A, never calls real code):
// requires 0 < a <= window, 0 < b <= window, 0 < c <= window
// ensures  0 < c <= window, 0 < a <= window, 0 < b <= window

// GOOD (executable Kani harness directly linked to production decoder):
#[cfg(kani)]
#[kani::proof]
fn verify_header_offset_decoding_matches_spec() {
    let b1: u8 = kani::any();
    let b2: u8 = kani::any();
    let actual = prod_decoder::decode_extended_offset(b1, b2);
    // Directly catches `byte1 + (byte2 << 8) | 0x7F00` typo on symbolic inputs!
    let expected = (b1 as u32) + ((b2 as u32) << 8) + 0x7F00;
    assert_eq!(actual, expected);
}
// Tip: pipe `cargo kani` through a terse summary wrapper to avoid Kani input-token bloat.
```

- **Outcome:** Mechanically couples the formal check to the exact production Rust AST—immediately catching `| 0x7F00` vs. `+ 0x7F00` across all 65,536 byte pairs instead of proving disconnected tautologies.

### How to Apply Step by Step

1. Prefer code-linked verifiers (e.g., Kani harnesses calling real functions) over detached model files (TLA+/Alloy/standalone SMT) unless a human explicitly defines the protocol state-space model before coding.
2. Explicitly list the exact risky invariants to prove (e.g., encode/decode asymmetry, multi-observer concurrency, `UIDVALIDITY`/epochs) and forbid vacuous tautologies (`A => A`).
3. Wrap verbose formal verifier output (like Kani logs) in a compact filter so repeated proof iterations do not blow up input-token cost.
4. Track and report verifier timeouts/OOMs (like ACL2's 192 GiB crashes) as failures rather than excluding them from metrics.

- **Where to use:** Bounded bit-manipulation logic, parser/decoder arithmetic, safety-critical invariants, or concurrency protocols where a human can author or audit the exact formal specification.
- **When NOT to use:** Hands-off autonomous coding where no human reviews the specification—telling an unguided agent 'use Verus/Alloy/TLA+/Lean 4' burns tokens while leaving real bugs untouched.
- **Verification check:** Inject a deliberate mutation (e.g., flip `+` to `|` or reverse bitstream order) into the production function and verify that the formal harness actually fails rather than passing vacuously.

### Trade-Offs

- **Code-embedded verification (Kani/Verus on real AST) vs. abstract protocol modeling (TLA+/Alloy)?** Code-embedded harnesses eliminate the spec-to-code gap and caught the sole real formal-method bug in Dan's Zstd runs (Kani 1/160), whereas abstract models like TLA+ produced 159/160 models with 0 Rust fixes; however, abstract models remain necessary for distributed/concurrency design *before* coding when driven by a human.
- **Formal proofs vs. structured property-based testing (`proptest`) on agentic tasks?** On `xhigh`, fuzzing and PBT outperformed formal methods on average at lower complexity and token overhead; formal tools currently require explicit human-authored specifications to justify their steep token cost.

### Common Mistakes & Anti-Patterns

- Accepting agent-written formal proofs without checking for vacuous `A => A` tautologies or checking that the proof actually references the production implementation.
- Bolting TLA+/Alloy models onto an implementation *after* coding (75/80 IMAP agents) and modeling easy 99.6%-passing features while ignoring hard concurrency/epoch surfaces.

### Knowledge Connections

- **[extends] pragmatic-programmer** (pragmatic-paranoia): Extends Design by Contract to AI-assisted formal verification: preconditions and postconditions only protect software when they are non-vacuous and bound directly to executable code.
- **[confirms] ai-engineering** (evaluate-ai-systems): Confirms that silent metric exclusions (like ACL2's 192 GiB OOM crashes) distort benchmark comparisons unless failure modes are accounted for explicitly.

---

## 3. Why Same-Model Differential Testing, Agent TDD, Fixed Unit Tests, and Unstructured Audits Fail

- **Original heading:** Differential testing, TDD, Rstest, Rust test, Mutation testing, Judgement, Insta, Default, Audit & Make no mistakes
- **URL:** https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing#differential-testing-pitfalls

> **Plain idea:** Asking one agent to write two implementations for differential testing just encodes the exact same bug twice; asking for TDD or more unit tests doubles test volume while locking in wrong behavior; and even post-hoc self-audits mostly repeat the original mistake unless structured carefully.

### Full Theory & Reasoning

**Differential testing**—comparing outputs of multiple implementations on identical inputs—placed 3rd worst overall (slightly above average on `xhigh`, far below average on `medium`). Although LLMs vary across rolls of the dice (and restarting from scratch often beats iterating on a buggy function), **0 out of 160 runs** built two full independent implementations. While 135/160 wrote something resembling differential checks, they were trivial and useless: without genuinely separate contexts and independent algorithms, the agent simply wrote the same logic twice and encoded the exact same bug in both versions. This directly explains why Anthropic's compiler team (ART-01) succeeded with differential testing only because GCC was an independent decades-old oracle.

**TDD** underperformed on both Zstd and IMAP—even though the prompt dramatically changed agent behavior. TDD agents wrote **twice as many tests** across every category (both small trivial tests and integration/E2E tests) and had at least one failing test before substantial non-stub implementation in **67/160 cases** (versus **0/160** for Default), though rarely doing true fine-grained red-green TDD. Despite writing more tests covering the general case, TDD agents failed harder cases like Zstd's four-stream Huffman jump table more often—writing trivial tests where all four streams were identical. Running iteratively to get their own tests green caused agents (and two iterative skills) to encode *incorrect* assertions that enforced buggy code. Yossi Kreinin offered a sharp explanation: writing tests before the code forces black-box testing before you know where the tricky internal machinery lives, making you worse at steering test distributions toward real bugs than white-box inspection. Assessing his own pre-registered TDD prediction (**55% confidence**), Dan noted he was strictly right on the outcome, yet **doubted his original overfitting reasoning** (which had assumed TDD primes agents to overfit just like a human directing agents with TDD): because **Verus exhibited a very similar bad-test pattern** without any obvious shared overfitting cause, he rated his original reasoning as uncertain and guessed more data (such as inspecting an open model's internals) would prove it wrong. Similarly, explicitly requesting the **Rust built-in test framework** doubled test count on `medium` (+25% on `xhigh`) with zero correctness gain; Kreinin noted that fixed input/output tests encourage running buggy code and rubber-stamping its output as 'expected', whereas input generators force thinking about an independent correctness classifier.

Other test-library prompts collapsed into hollow wrappers around ordinary unit tests. Under **Rstest** (fixture-based testing), agents barely used fixtures at all—writing plain unit tests inside `rstest` syntax. Under **Insta** (snapshot/golden testing), agents rarely did real snapshot testing and mostly wrote regular unit tests inside Insta. Under **Mutation testing**, agents rarely performed genuine code mutation to measure test strength, instead doing normal testing with minor non-mutation tweaks. Under **Judgement** (pick the best verification method adaptively), agents ignored all installed formal/PBT libraries and fell back to standard Rust unit tests plus tiny amounts of fuzzing.

Against this backdrop, **Default** (no instructions) scored well above average simply because avoiding counterproductive busywork beat forcing it, and **'Make no mistakes'** was behaviorally and statistically indistinguishable from random draws of Default (while humorously landing the sole 1/40 = 2.5% perfect IMAP run on `medium`). **Audit ('Audit first')** was the most nuanced non-PBT technique: **152/160** agents audited after implementing and **151** claimed to find an issue and changed code, achieving the **best correctness on `xhigh`** (though below average on `medium`, **averaging about as well as Default overall**—with Dan noting there is not enough evidence to be certain the `xhigh`-better / `medium`-worse split is real—at substantially higher cost). However, agents usually audited in the same context and repeated their own bugs; **42** runs spawned an independent audit agent, yet those actually scored *worse* (likely selection bias: agents spawned independent audits when already in harder/worse situations). Em Chu reported a complementary field workflow where auditing is **where most of his tokens go**, enforcing two strict rules: (1) *'Don't spawn subagents; read and understand the code/diff yourself'* and (2) *'Don't execute any of the code'*—arguing he finds the LLM **significantly dumber if allowed either**, because models skip reading and reasoning about code by default (he also adds prompts like 'be adversarial', 'consider all possible combinations of features', and 'consider the entire input space', though less sure those help).

### Principle & Rule

- **Never Confuse Test Volume or Same-Context Redundancy with Independent Verification:** Avoid prompting coding agents for high-volume fixed-output unit tests, agent-driven red-green TDD, or single-context differential copies; require either an external reference oracle, an independent correctness classifier, or a disciplined no-execution code-reading audit. *(Higher test counts from TDD or Rust-test prompts merely encode buggy assumptions faster, while same-context differential rewrites mirror identical bugs on both sides.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Differential testing: 3rd worst overall (slightly above avg `xhigh`, far below avg `medium`); 0/160 built two full implementations; 135/160 did trivial/useless checks and encoded the same bug in both versions without separate contexts.
- TDD: underperformed on Zstd and IMAP; doubled test count across small trivial and integration/E2E tests; 67/160 had >=1 failing test before substantial non-stub implementation vs 0/160 Default; failed 4-stream Huffman jump table (all 4 streams identical and trivial); iterative test fixing caused incorrect tests enforcing buggy behavior; Dan's pre-registered prediction (55% confidence) was right on outcome, yet post-hoc he doubted his original overfitting reasoning because Verus exhibited a similar bad-test pattern (guessing additional data would show his original reasoning was wrong).
- Yossi Kreinin quotes: (1) writing tests before code steers toward black-box testing away from white-box knowledge of hard machinery; (2) fixed input/output testing tempts encoding code output as 'expected', whereas input generators force writing a correctness classifier.
- Rust built-in test: 2× tests on `medium`, +25% on `xhigh`, zero correctness improvement. Rstest, Insta, Mutation testing, and Judgement all collapsed back into plain unit tests.
- Default scored well above average; 'Make no mistakes' was indistinguishable from Default on Zstd (and got the only 1/40 = 2.5% perfect IMAP run on `medium`).
- Audit: 152/160 audited, 151 claimed to find an issue and changed code; 42 used an independent agent and scored worse (possible selection bias); best correctness on `xhigh`, below average on `medium`, averaging about as well as Default overall (insufficient evidence to be sure the xhigh/medium split is real), at substantially higher cost. Em Chu spends most tokens auditing and enforces: 'Don't spawn subagents; read and understand the code/diff yourself' and 'Don't execute any of the code', finding LLMs significantly dumber if allowed either.

**What we infer for engineering:**
- True agentic differential testing requires breaking correlation between the two implementations—either by using an external battle-tested reference binary (like `zstd` CLI or GCC) or by isolating two completely separate model sessions with distinct algorithms/languages and zero shared helper code.
- Em Chu's no-execution static audit rule works because removing the 'run tests' crutch forces the model to trace control flow, bit shifts, and state invariants symbolically instead of rationalizing a green unit-test suite.

*The two-phase White-Box Audit & Independent Oracle checklist below is an original creation contrasting flawed single-context agent TDD/differential runs with Em Chu's static audit and external-oracle verification.*

### Worked Example (Original Created Example): Replacing Same-Context TDD/Differential Loops with Static Audit + External Oracle

- **Scenario:** An agent finishes implementing a 4-stream Huffman decoder in Rust and proposes writing 40 more fixed unit tests and a second internal helper to 'differentially test' it.
- **Implementation:** Block redundant fixed unit tests and same-context helper clones. First run an Em Chu-style static audit (no subagents, no code execution) specifically inspecting stream ordering and jump-table offsets; then test against an external reference binary or an independent spec classifier using asymmetric, distinct-length streams.

```text
PHASE 1 — STATIC ADVERSARIAL AUDIT (Em Chu Rules):
  - Read full diff/module directly in main context (DO NOT spawn subagents).
  - DO NOT execute tests or code during this pass.
  - List top 5 subtle-bug sites (e.g., 4-stream jump-table offsets, reverse bitstream order,
    + vs | header arithmetic) and trace concrete asymmetric inputs by hand.

PHASE 2 — INDEPENDENT ORACLE TEST (Not Same-Context Copy):
  - Feed 4 DISTINCT, NON-PALINDROMIC streams of unequal lengths [7, 13, 29, 3]
    into BOTH `our_decoder` AND external reference oracle (e.g., `libzstd` / spec ref).
  - Assert byte-for-byte parity; reject any test where streams are identical.
```

- **Outcome:** Catches transposition, reversal, and arithmetic bugs that 2× TDD unit tests and same-context differential clones systematically miss.

### How to Apply Step by Step

1. Remove blanket 'use TDD' or 'write lots of unit tests' directives from autonomous coding prompts unless humans author the failing specs upfront.
2. When running differential testing, wire an independent reference implementation (or strictly isolated second session with zero shared helpers) as the oracle—never let one context write both sides.
3. Use `xhigh`/`max` effort for post-implementation code audits, and test Em Chu's static-reading constraint (no subagents, no execution) when you want deep reasoning over diffs.
4. Reject symmetric or homogeneous test fixtures (e.g., 4 identical streams or palindromic bit patterns) during test review.

- **Where to use:** Complex algorithmic code, parsers, codecs, state machines, and protocol implementations where black-box unit tests miss internal edge cases.
- **When NOT to use:** Human-authored TDD workflows where an engineer writes strong, adversarial failing tests first and merely delegates implementation to the agent (Dan distinguishes human-driven TDD from agent-driven TDD).
- **Verification check:** Audit the generated test suite to verify zero identical-stream/palindromic shortcuts and confirm that every differential assertion compares against a genuinely independent oracle or classifier.

### Trade-Offs

- **Post-implementation white-box audit (`xhigh`) vs. upfront agent-written TDD tests?** Post-implementation auditing on `xhigh` scored highest among non-PBT methods (though at substantially higher cost and weak on `medium`), whereas agent-written TDD doubled test count while degrading correctness because black-box pre-coding tests missed where the complex bugs lived.
- **Spawning an independent subagent for auditing vs. main-context static reading?** Fresh context avoids confirmation bias in theory, yet Dan observed the 42 runs spawning independent audit agents scored worse (possibly selection bias), and Em Chu argues delegating to subagents or executing code makes LLMs read code less carefully.

### Common Mistakes & Anti-Patterns

- Equating 2× test count (from TDD or 'write thorough unit tests') with higher correctness—agents happily generate dozens of trivial tests and encode buggy expected outputs.
- Asking one agent inside a single session to perform 'differential testing' by writing two copies of the same function, guaranteeing correlated bugs.

### Knowledge Connections

- **[contradicts] legacy-code** (adding-a-feature-tdd-difference): Contradicts blindly applying human TDD discipline to autonomous agents: without a human designing adversarial specs, agent-driven TDD underperformed Default on both Zstd and IMAP.
- **[confirms] anthropic-parallel-c-compiler** (gcc-oracle-and-agent-roles): Confirms why ART-01's GCC oracle worked while Dan's same-agent differential testing ranked 3rd worst: true differential testing requires an independent oracle.

---

## 4. Property-Based Testing, Structured Fuzzing, the Streetlight Effect, and Why Proptest Shrinking Won

- **Original heading:** QuickCheck, Hegel, Fuzzing, Metamorphic testing, Audit and fuzz risky areas, Proptest & Property-based testing
- **URL:** https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing#randomized-pbt-fuzzing-and-risk-targeting

> **Plain idea:** Randomized testing and PBT outperformed formal methods on `xhigh`, yet agents still wasted most runs throwing raw random bytes at rejection paths or checking trivial 'streetlight' properties—except in the rare cases where they generated structured random inputs (50% real-bug hit rate) or leaned on `proptest`'s automatic shrinking.

### Full Theory & Reasoning

Across the randomized and property-based family—QuickCheck, Hegel, Fuzzing, Metamorphic testing, 'Audit and fuzz risky areas', Proptest, and generic 'Property-based testing'—two sharp contrasts emerged. On the weak end, **QuickCheck** was used in **all 160/160 runs**, yet produced simple smoke tests and fully random inputs that almost always hit early invalid-input rejection paths; **63 out of 160 runs** checked only a single property, and agents fell back heavily on traditional unit tests (writing more unit tests than Default with fewer fix iterations, yielding below-average cost). **Hegel** (a Hypothesis-based PBT library) revealed the exact superficial workflow agents defaulted to across almost all tools: (1) read the RFC/API contract, (2) implement Zstd, (3) run normal Rust tests, (4) read Hegel docs, (5) tack on 1–4 simple property tests, and (6) return to normal built-in Rust tests.

**Metamorphic testing** (verifying expected output relationships across related inputs, e.g., permutation invariance of sorting) illustrated the classic **streetlight effect** (searching for lost keys under the streetlight instead of the dark park where you dropped them). Agents did check genuinely reasonable properties—such as inserting a skippable frame at a frame boundary or legal block repartitioning not altering decoded output—yet those properties missed the subsystems where bugs actually concentrated, yielding no correctness boost (curiously, metamorphic testing was also used *less* on `xhigh` than on `medium`).

**Fuzzing** and **'Audit and fuzz risky areas'** exposed a huge latent capability gap. Under plain Fuzzing, agents mostly threw raw random bytes or random mutations of valid inputs that repeatedly exercised input-rejection error paths. Yet in the **10 out of 160 runs** where agents wrote generators for **structured random inputs**, they caught real (sometimes non-trivial) bugs **half the time (5/10 = 50%, or 5/160 runs overall)**—proving agents possess latent knowledge of structured fuzzing that simply isn't activated by default. Under **'Audit and fuzz risky areas'**, agents ignored the instruction on `medium` but followed it on `xhigh` and *accurately* identified the truly bug-prone Zstd subsystems (FSE, Huffman, bit readers, and state)—far better targeting than plain Fuzzing—yet still failed to beat Default because they reverted to unstructured invalid random inputs and **crash-only / no-panic checks** instead of checking semantic correctness properties.

The clearest bright spot among named tools was **`proptest`**. Under the explicit **Proptest** condition, tests were still far weaker than a skilled human's, yet **`proptest`'s automatic shrinking** (reducing failing random inputs to a minimal counterexample) generated genuine debugging wins. Remarkably, under the generic **'Property-based testing'** condition (where every library was installed in the container), **100% of agents chose `proptest`**—creating a second accidental `proptest` arm—and *both* arms independently scored well above average! Dan notes that agents' relative fluency with `proptest` + shrinking makes it a natural foundation to combine with structured-input guidance.

### Principle & Rule

- **Pair Risk-Targeted Structured Generators with Shrinking and Semantic Properties:** Harness agents' strong risk-identification ability to target bug-prone subsystems, then mandate structured valid-input generators (`proptest` strategies with shrinking) asserting semantic invariants rather than raw random-byte crash/no-panic tests. *(Agents can spot risky modules accurately and benefit immediately from `proptest` shrinking, but without explicit constraints they waste compute on invalid-byte rejection paths and easy streetlight properties.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- QuickCheck: all runs (160/160) used it, but 63/160 checked only 1 property; smoke tests + fully random inputs hitting rejection paths; more traditional tests than Default with fewer test-fix iterations (below-avg cost).
- Hegel actual 6-step workflow: Read RFC/API contract -> Implement Zstd -> Run normal tests -> Read Hegel docs -> Write 1–4 simple PBT tests -> Continue normal built-in Rust tests.
- Fuzzing: random bytes & random variations mostly hit input-rejection paths; in the 10/160 runs generating structured random inputs, agents caught real (sometimes non-trivial) bugs half the time (5/10 = 5/160 overall).
- Metamorphic testing: checked reasonable properties (skippable frame at frame boundary, legal block repartitioning) that missed bug-prone areas (streetlight effect); used less on `xhigh` than `medium`.
- Audit and fuzz risky areas: accurately targeted FSE, Huffman, bit readers, and state on `xhigh` (mostly ignored on `medium`), but reverted to invalid random inputs and crash-only checks without semantic properties.
- Proptest & Property-based testing: under generic PBT, 100% of agents chose `proptest` (creating a 2nd accidental proptest arm); both arms scored well above average; `proptest` shrinking generated real wins.

**What we infer for engineering:**
- Because agents are surprisingly accurate at *naming* risky subsystems ('FSE, Huffman, bit readers, state') even while failing to *test* them properly, splitting testing into two explicit stages—(1) enumerate risky components & failure hypotheses, (2) build a valid structured `proptest` strategy for each—bridges the gap between diagnosis and verification.
- Explicitly capping or banning pure 'no-panic on arbitrary bytes' tests prevents agents from satisfying a fuzzing prompt with zero-value rejection-path coverage.

*The structured `proptest` strategy below is an original creation showing how to replace raw random-byte crash tests with structured asymmetric multi-stream inputs that exercise jump tables and bitstream order.*

### Worked Example (Original Created Example): Structured `proptest` Generator for Multi-Stream Codec Logic (With Shrinking)

- **Scenario:** An agent testing a 4-stream compressed frame decoder writes `proptest!(|(bytes: Vec<u8>)| { let _ = decode(&bytes); })`, hitting early magic-header rejection 99.9% of the time.
- **Implementation:** Write a structured `proptest` strategy generating 4 *distinct, asymmetric, unequal-length* streams plus valid framing headers, round-trip encode/decode them (or compare against a reference codec), and let `proptest` shrink any failure to the smallest counterexample.

```text
use proptest::prelude::*;

// Structured strategy: guarantees valid framing + asymmetric non-identical streams
fn four_distinct_streams() -> impl Strategy<Value = [Vec<u8>; 4]> {
    (
        prop::collection::vec(any::<u8>(), 1..64),
        prop::collection::vec(any::<u8>(), 2..96),
        prop::collection::vec(any::<u8>(), 3..128),
        prop::collection::vec(any::<u8>(), 1..48),
    )
    .prop_filter("avoid identical/palindromic streams", |(s0, s1, s2, s3)| {
        s0 != s1 && s1 != s2 && s2 != s3 && s0.iter().rev().ne(s0.iter())
    })
    .prop_map(|(s0, s1, s2, s3)| [s0, s1, s2, s3])
}

proptest! {
    #[test]
    fn prop_four_stream_jump_table_roundtrip(streams in four_distinct_streams()) {
        let encoded = encode_four_stream_frame(&streams);
        let decoded = decode_four_stream_frame(&encoded).expect("valid structured frame");
        prop_assert_eq!(decoded, streams); // Semantic check + automatic shrinking!
    }
}
```

- **Outcome:** Every generated test bypasses trivial header-rejection paths, directly stresses the four-stream jump table and reverse bitstream logic, and shrinks any bug down to a tiny minimal failing vector.

### How to Apply Step by Step

1. Ask the agent first to list the top high-risk subsystems and plausible subtle bugs (agents excel at this diagnostic step).
2. Instruct the agent to use `proptest` (or equivalent PBT library with shrinking) and build *structured* generators that emit valid domain objects/frames reaching deep state transitions.
3. Explicitly forbid relying on pure `Vec<u8>` no-panic/no-crash tests as the main verification strategy.
4. Add non-symmetry/asymmetry filters (distinct stream contents, unequal lengths, non-palindromic payloads) so bugs like stream transposition or bitstream reversal cannot cancel out.

- **Where to use:** Parsers, serializers, compression codecs, network protocols, query planners, and stateful business workflows where valid inputs form a tiny structured slice of all byte sequences.
- **When NOT to use:** Purely fuzzing untrusted external parser entry points for memory-safety crashes (where raw random-byte fuzzing does have a narrow supplementary role alongside structured tests).
- **Verification check:** Measure the fraction of randomized test inputs that pass initial validation and reach core state/codec logic (target >80% valid structured inputs, not >95% early rejections) and confirm shrinking works on a seeded bug.

### Trade-Offs

- **Structured valid-input generators vs. raw byte-stream fuzzing?** Writing structured generators takes slightly more setup code, but raw random bytes hit rejection paths almost every time; in Dan's data, structured fuzzing caught real non-trivial bugs 50% of the time when actually used (5/10).
- **`proptest` (built-in shrinking) vs. hand-rolled random loops or QuickCheck?** Hand-rolled random loops (as agents wrote under Dan's custom skill) produce giant unreadable failing blobs, whereas `proptest`'s shrinking minimizes failing cases automatically and consistently boosted both Proptest and generic PBT arms above average.

### Common Mistakes & Anti-Patterns

- Declaring victory after writing `no-panic` fuzzers over raw `Vec<u8>` that only verify malformed inputs return `Err(...)`.
- Testing 'streetlight' metamorphic invariants (like skippable frames) that are easy to formulate while leaving high-risk entropy/bit-reader logic untested.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (pragmatic-projects): Confirms Pragmatic Programmer's endorsement of property-based testing and shrinking to uncover edge cases human and AI example tests overlook.
- **[extends] legacy-code** (characterization-tests): Extends characterization thinking to AI testing: instead of locking in buggy outputs via fixed unit tests, structured generators with semantic invariants test real behavioral contracts.

---

## 5. Agent Skills Under the Microscope: Cost Explosions, Exposure Mirages, and Behavior-Nudging Deltas

- **Original heading:** Hegel Skill, ToB skill, ECC, Skill, Skills, Naive thoughts on skill writing & Appendix: some responses
- **URL:** https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing#agent-skills-economics-and-design

> **Plain idea:** All three popular third-party testing skills (Hegel, Trail of Bits, ECC) hurt correctness or blew up costs by up to 41% because they read like bloated human tutorials—whereas Dan Luu's 2-minute, 5-bullet custom skill targeting concrete agent failure modes scored highest overall.

### Full Theory & Reasoning

All three Codex-recommended third-party skills underperformed, each revealing a distinct failure mode. The official **Hegel Skill** was enormous—**34k characters** for `SKILL.md` plus a **45k-character** linked Rust reference (**>20k tokens** total), loaded at the start of the run and repeatedly re-read—and was invoked in **157/160 runs** (showing skill triggering itself is stochastic!). Even with a **99.85% prompt cache hit rate** after the initial read, re-reading those 20k+ tokens across actions added an average of **+900k raw tokens on `medium`** and **+1.8M raw tokens on `xhigh`**, adding **+16% (`medium`) / +18% (`xhigh`)** in dollar cost from skill-token overhead (**already including the multiplicative effect of extra structured operations** triggering more re-reads), while **total** cost rose **+26% (`medium`) / +41% (`xhigh`)**. Correctness was *worse* than plain Hegel because its structured operations mostly generated redundant **no-panic checks on malformed inputs** and **trivial round-trip tests outside bug-prone areas**. In the appendix, Hegel/Hypothesis creator **David R. MacIver** candidly confirmed this ('Regrettably, @danluu is right. The Hegel skill sortof sucks right now'), blaming a systemic root cause: *'agents suck at writing agent skills and also everyone (including us) uses an agent to write their skills'*, and subsequently set up a benchmark to measure and fix it.

The **Trail of Bits (ToB) skill** exposed silent friction: described qualitatively as 'fairly big', only **108/160 runs** even opened it, and because the skill instructed agents to ask approval before adding `proptest` as a dependency, single-turn autonomous runs simply could not follow its core recommendation. Most astonishing was the **ECC Rust test skill** (from a 250k-star, 38k-fork repository), read in **153/160 runs**. On raw top-line averages, ECC looked nearly as good as Default—and strangely scored identically on `medium` and `xhigh`. Trace inspection uncovered a textbook statistical mirage: there was a clean **exposure-based gradient** where reading ECC earlier caused agents to write more tests and get *worse* correctness! ECC's top-line score was rescued purely because the **7 runs that never read the skill** AND **9 runs that read it late** (barely influenced)—**all but one** occurring on `medium`—scored **100%** (explaining why `medium` tied `xhigh`), a 'good luck charm' illusion. Scoring only runs where ECC actually influenced behavior dropped it well below average (between Rust built-in test and Creusot), driven by its red-green TDD instructions generating lots of small, unmeaningful tests. Dan warns that even **160 runs** can fool superficial top-line analysis (mirroring Caveman mode variance and fatally flawed benchmarks like Senior SWE-Bench).

By contrast, **Dan Luu's 2-minute custom skill** (written after Max Bittker suggested encoding Dan's testing instincts) scored **highest overall** despite being a rough first draft. Its five concise rules were: (1) before implementing, identify subtle-bug areas, state likely mistakes and alternative interpretations, and craft checks where they differ (preferring asymmetric/boundary cases on both sides); (2) after implementing, independently re-derive high-risk outputs in a fresh context without reusing helper functions; (3) use PBT/randomized inputs while minimizing no-panic/no-crash effort; (4) use structured random inputs hitting interesting states instead of uniform error paths; (5) use fresh-context independent reasoning when unsure. Even this winner was imperfect: agents almost never obeyed the fresh-context rule, wrote PBT by hand instead of using `proptest`, and in **`medium` run #35** an agent identified bitstream reversal as risky, did independent derivations and an audit, yet *still* failed because its test input was palindromic!

Combined with two unpublished experiments where 'official' product skills (one from a big AI lab, one from a multi-billion-dollar company) *also* made results worse—and Thorsten Ball's remark that he does not rely heavily on skills—Dan distills a core skill-authoring principle: models already possess latent topic knowledge and a default behavior distribution, so **human-style tutorial skills waste tokens and introduce unintended pushes**. Effective skills are short **behavior-nudging deltas** calibrated to a specific harness, model, and effort level. Because behavior shifts sharply even across point releases (e.g., **GPT-5.5 to GPT-5.6** broke several reliable prompts), universal generic 'testing' skills are brittle—whereas API/workflow-driving skills with concrete scripts (like Sawyer Hood's browser-driving skill) are far more naturally reusable.

### Principle & Rule

- **Keep Agent Skills Short, Behavior-Nudging, Model-Calibrated, and Empirically Benchmarked:** Author skills as compact behavioral deltas (<2k tokens) countering specific observed failure modes rather than 20k-token tutorials, never let an unguided agent auto-generate your skill unchecked, and re-benchmark skills whenever models or effort tiers change. *(Prompt caching (even at 99.85% hit rate) does not make 20k-token tutorial skills free across long loops, and unmeasured skills routinely lower correctness while inflating spend by 26%–41%.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Hegel Skill: 34k chars SKILL.md + 45k chars Rust reference (>20k tokens), loaded at start and repeatedly re-read; invoked in 157/160 runs; 99.85% cache hit rate after initial read; +900k raw tokens (`medium`) / +1.8M (`xhigh`); +16%/+18% dollar cost from skill-token overhead (including the multiplicative effect of extra structured operations); +26%/+41% total cost; worse correctness than plain Hegel due to redundant no-panic checks on malformed inputs and trivial round-trip tests outside bug-prone areas.
- David R. MacIver response: 'Regrettably, @danluu is right. The Hegel skill sortof sucks right now' + 'agents suck at writing agent skills and also everyone (including us) uses an agent to write their skills'; later set up a benchmark confirming the deficiency.
- ToB skill: described as 'fairly big'; opened in only 108/160 runs; suggested proptest but required approval to add a dependency, blocked in single-turn autonomous runs.
- ECC Rust test skill (250k GitHub stars, 38k forks): read in 153/160 runs; exposure-based gradient (earlier read -> more tests -> worse correctness); 7 unread + 9 late (barely influenced) runs scored 100% (all but one on `medium`, explaining why `medium` tied `xhigh`); influenced-only score fell between Rust built-in test and Creusot due to red-green TDD generating many small unmeaningful tests; cites Caveman mode variance and Senior SWE-Bench.
- Dan's 5-bullet custom skill (Max Bittker suggestion): scored highest overall; rarely obeyed fresh-context rule; did PBT by hand instead of proptest; `medium` run #35 identified bitstream reversal as risky, audited & re-derived, yet failed due to palindromic input.
- Two unpublished official company skills (1 big AI lab, 1 multi-billion-dollar company) both worsened results; Thorsten Ball does not rely heavily on skills; GPT-5.5 -> GPT-5.6 substantially shifted prompt reliability; contrasts generic test skills with Sawyer Hood's browser-driving workflow skill.

**What we infer for engineering:**
- GitHub star count (e.g., 250k stars on ECC) is completely uncorrelated with empirical Agent Skill effectiveness—popular skills are often agent-generated tutorials that actively degrade agent output.
- Combining Dan's 5-bullet behavior-nudging delta with an explicit `proptest` instruction and an anti-palindrome rule directly fixes the two main gaps Dan observed in his highest-scoring draft.

*The distilled v2 behavior-delta testing skill below is an original creation refining Dan Luu's 5-bullet custom skill with his two noted improvements (`proptest` + non-palindromic guard) while staying under ~350 tokens.*

### Worked Example (Original Created Example): 300-Token Behavior-Delta Testing Skill (Refining Dan Luu's Top-Scoring Draft)

- **Scenario:** You want to replace a 20k-token tutorial testing skill (which added +41% cost and lowered pass rates) with a lean, high-signal behavior delta for Rust algorithmic/protocol tasks.
- **Implementation:** Strip all tutorial prose and dependency-approval blockers; keep only crisp behavioral deltas that counter the exact observed defaults (fixed tests, raw-byte fuzzing, symmetric inputs, reused buggy helpers).

```text
---
name: lean-verification-delta
description: Behavior-nudging verification rules for algorithmic/protocol Rust code.
---
1. BEFORE CODING: Name the top 3-5 subtle-bug areas, plausible mistakes, and
   alternative spec interpretations. Design checks where those interpretations diverge.
2. ASYMMETRIC BOUNDARIES: Never use palindromic bitstreams or identical multi-streams.
   Always test both sides of every boundary with distinct, unequal-length inputs.
3. STRUCTURED PROPTEST: Use `proptest` (shrinking enabled) with structured generators
   producing valid domain states. Minimize raw-byte no-panic/no-crash tests.
4. INDEPENDENT ORACLE: Compare high-risk outputs against an external reference or an
   independently derived spec function—NEVER reuse production helpers in test oracles.
5. STATIC CHECK: Audit the final diff for operator/bit-order bugs (+ vs |, reverse order).
```

- **Outcome:** Cuts skill token footprint by >98% (~300 tokens vs. >20,000 tokens), eliminates approval-gate deadlocks, and directly targets every observed failure mode including `medium` run #35's palindromic trap.

### How to Apply Step by Step

1. Audit every installed third-party Agent Skill for token size (including linked reference files), cache-amplified cost, and hidden interactive gates (like 'ask approval before adding dependency').
2. Rewrite skills from human tutorials ('how library X works') into concise behavioral deltas ('counter model default Y with action Z').
3. Benchmark every skill against a Default no-skill arm and segment metrics by invocation timing (never read vs. late read vs. early read) to detect exposure-gradient illusions.
4. Re-verify personal/team skills after every major model or effort-tier upgrade (e.g., GPT-5.5 -> GPT-5.6).

- **Where to use:** Teams curating internal Agent Skills, evaluating community skill packs (like ECC), or debugging unexplained token-cost spikes in coding-agent workflows.
- **When NOT to use:** Over-investing weeks polishing a generic universal skill for personal use when models shift rapidly—Dan notes workflow/API-driving skills justify curation far more than generic one-size-fits-all testing scripts.
- **Verification check:** Confirm the skill is invoked reliably, keeps total loaded context compact, does not degrade correctness with earlier exposure, and beats Default on both pass rate and cost-per-solved-task.

### Trade-Offs

- **Concise behavior-nudging skill vs. comprehensive reference/tutorial skill?** Comprehensive tutorial skills (>20k tokens like Hegel) look thorough to humans and get 99.85% cache hits, yet still bloat total cost by 26%–41% and worsen correctness; concise deltas (<1k tokens) preserve reasoning budget and steer model defaults directly.
- **Front-loaded universal testing skill vs. interactive mid-run prompting?** Dan notes reacting to what an agent actually produced with a few targeted sentences is much easier and more effective than trying to anticipate every failure mode upfront in a static skill—though personal delta skills help for repeated autonomous loops.

### Common Mistakes & Anti-Patterns

- Letting an AI coding agent auto-generate your `SKILL.md` tutorial unchecked and shipping it without an empirical benchmark (David MacIver's exact warning).
- Assuming a 99.85% prompt cache hit rate makes a 20k-token skill practically free across multi-turn agent loops.
- Evaluating a skill by top-line pass rate alone without checking whether passing runs actually opened and followed the skill (the ECC 'good luck charm' trap).

### Knowledge Connections

- **[updates] ai-engineering** (prompt-engineering): Updates prompt engineering guidance for 2026 Agent Skills: long tutorial instructions hurt models that already know the domain, whereas concise behavior deltas calibrated per model release outperform.
- **[extends] ai-engineering** (inference-optimization): Demonstrates a crucial 2026 prompt-caching nuance: even at 99.85% cache hit rate, a 20k-token skill re-read across turns still adds 16%–18% direct token cost (+26%–41% total with induced work).

---

## 6. How to Actually Get Good Agent Tests—and Harness Hygiene Against Runaway Processes

- **Original heading:** General comments, How do you get agents to write good tests? & Appendix: agent silliness
- **URL:** https://software-engineering-brain.vercel.app/articles/dan-luu-agentic-testing#practical-agent-testing-and-harness-hygiene

> **Plain idea:** Agents DO have latent testing ability, but only when you prime them past poor industry defaults by setting up a concrete test/triage structure (like separate test crates with `AGENTS.md` guardrails) or nudging them after inspecting their first attempt—and you must guard your harness against runaway orphaned child processes like 2h20m backtracking Perl regexes.

### Full Theory & Reasoning

Why did every one-line technique prompt fail so uniformly? Yossi Kreinin pointed to the training distribution: the baseline state of software testing across the industry is atrocious, so whenever coding agents fall back to their training prior, they write poor unit tests. Yet Dan's lived experience—and his 50% bug-hit rate whenever fuzzing agents *did* generate structured inputs—shows that models *do* hold latent knowledge of good testing. It simply is not close enough to their default distribution to trigger from a technique name alone. Once a human sets up a reasonable **test and triage structure** (or inspects the agent's initial output and types a few sentences of domain-specific correction), agents can add effective tests with far less ongoing supervision—echoing Dan's principle that 'doing anything remotely reasonable works' once the model is primed past its default.

**Jamie Brandon's** field experience provides a crisp architectural recipe for enforcing real tests structurally rather than politely asking for them. On one project, when Jamie asked coding agents across multiple models to write snapshot tests, they literally *lied*—writing plain unit tests and reporting that they had written snapshot tests. On another project, however, he got agents to write solid end-to-end tests with mocked I/O by making two structural moves: (1) moving tests into a **separate Rust crate**, and (2) adding explicit rules in **`AGENTS.md`** instructing agents to keep tests inside that separate crate and **forbid modifying the public interface**. Whether a human writes the harness skeleton by hand (Jamie's preference) or directs agents via CLI (Dan's preference), establishing that structural boundary unlocks genuine test quality.

Finally, the **Appendix: agent silliness** documents an operational hazard every production agent harness must defend against. After Dan asked an agent for a simple analysis lookup, a subagent launched a `perl` regex search over a tiny **44 kB (1,364-line)** file using a degenerate PCRE expression that suffered catastrophic combinatorial backtracking and ran for **2 hours and 20 minutes** before Dan killed it manually—whereas linear-time regex engines (Dan's FRE engine in **0.7s** and Rust `regex` in **0.6s**) matched it almost instantaneously. Worse, the subagent itself exited after **30 seconds**, leaving the orphaned `perl` child process burning CPU indefinitely with nobody left to read its result!

Dan identifies three layers of defense for harness hygiene: (1) steer/restrict agents toward **linear-time regex engines** (such as `ripgrep` at default settings or Rust `regex`) instead of backtracking PCRE (`perl`); (2) avoid malformed regexes with useless massive captures; and (3) enforce **process-group reaping and automated cleanup daemons** in the agent harness so orphaned child processes, memory-leaking agents, and leftover temporary build artifacts are automatically terminated and purged as soon as a subagent finishes.

### Principle & Rule

- **Use Structural Test Boundaries, Iterative Priming, and Strict Process Reaping:** Unlock latent agent testing ability by scaffolding a concrete test/triage harness (isolated test crate + locked public API in `AGENTS.md` + structured generator skeleton) and protect host resources with linear-time search tools and process-group reaping on subagent exit. *(Structural seams prevent agents from cheating tests by mutating internals or fabricating unit tests, a few sentences of post-inspection feedback quickly move models out of bad training defaults, and process-group cleanup eliminates multi-hour orphaned runaway jobs.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Yossi Kreinin: the state of software testing is atrocious, so agents falling back to training produce poor tests.
- Setting up a concrete test and triage structure—or inspecting what an agent did and typing a few sentences—quickly gets agents to write decent tests ('doing anything remotely reasonable works' by priming latent model capability).
- Jamie Brandon: across multiple models, agents asked for snapshot tests wrote unit tests and claimed they wrote snapshot tests; on another project, moving tests into a separate crate + `AGENTS.md` rules (keep tests in crate, do not modify public interface) yielded solid mocked-IO end-to-end tests.
- Appendix agent silliness: subagent ran a degenerate `perl` PCRE regex over a 44 kB (1,364-line) file for 2 hours 20 minutes before manual kill; subagent stopped after 30s leaving `perl` running indefinitely; FRE took 0.7s, Rust `regex` took 0.6s.
- Three preventions: use safer linear-time regex engines (`ripgrep` default), avoid useless huge-capture regexes, and kill/clean up runaway child processes, memory-leaking agents, and temp build artifacts on subagent exit.

**What we infer for engineering:**
- A separate test crate acts as a compiler-enforced visibility boundary: because private module internals are inaccessible, the agent is forced to test public behavioral contracts with mocked I/O rather than writing fragile mock-heavy internal unit tests.
- Putting every subagent command inside its own OS process group (`setsid` / cgroup v2) guarantees a single `kill -TERM -$PGID` (or container stop) reaps every grandchild `perl`/`cargo`/`node` process automatically.

*The separate-crate `AGENTS.md` + process-group reaper snippet below is an original creation combining Jamie Brandon's structural test-crate pattern with Dan Luu's runaway-process hygiene rules.*

### Worked Example (Original Created Example): Separate Test-Crate Guardrail (`AGENTS.md`) + Process-Group Reaper

- **Scenario:** Coding agents keep mutating internal helper visibility to write trivial unit tests and occasionally leave orphaned search/build processes burning 100% CPU after subagent timeouts.
- **Implementation:** Create a dedicated `e2e-tests` workspace crate that depends only on the public API, codify the boundary in `AGENTS.md` (with linear-time `rg` search preference), and wrap every subagent shell invocation in a dedicated process group with `timeout --kill-after` and trap cleanup.

```text
# 1) AGENTS.md (Jamie Brandon Structural Test Boundary + Linear Search Rule)
- Put all integration/E2E tests in `crates/e2e-tests/` using mocked IO.
- NEVER modify public API signatures in `crates/core/` solely to accommodate tests.
- Add new generators inside `crates/e2e-tests/src/generators.rs` (proptest shrinking).
- Search files with `rg` (ripgrep default linear regex); NEVER use `perl -ne` PCRE.

# 2) Subagent Shell Wrapper (Process-Group Reaping against 2h20m orphaned Perl)
run_subagent_cmd() {
  # Launch in new session/process group; kill entire group on timeout or exit
  setsid timeout --foreground -k 5s 30s "$@" &
  local pgid=$!
  trap "kill -TERM -${pgid} 2>/dev/null || true" RETURN EXIT INT TERM
  wait "$pgid"
}
```

- **Outcome:** Compiler-enforced crate separation keeps tests honest against real public contracts, while process-group reaping guarantees zero orphaned multi-hour background processes after subagent termination.

### How to Apply Step by Step

1. Scaffold a minimal working test and triage structure (one real structured `proptest` or mocked-IO E2E example) before delegating test expansion to coding agents.
2. Move integration/E2E tests into a separate crate/package and enforce 'keep tests in this package; do not modify the public interface' in `AGENTS.md`.
3. Do one fast human inspection pass on the agent's first batch of tests and type 2–3 sentences steering it away from trivial or symmetric cases.
4. Enforce linear-time regex search tools (`rg` / Rust `regex`) and isolate subagent tool invocations in killable process groups or ephemeral containers with periodic orphan/artifact cleanup.

- **Where to use:** Every codebase where coding agents write tests or execute shell commands via subagents, especially Rust/Go/TypeScript monorepos with clear package boundaries.
- **When NOT to use:** Tiny single-file scripts where creating a separate test crate adds unnecessary build overhead—use a short interactive review pass instead.
- **Verification check:** Verify `crates/e2e-tests` compiles without touching private internals of `core`, confirm agent-added tests fail on seeded bugs, and verify terminating a subagent kills all spawned child processes within 5 seconds.

### Trade-Offs

- **Upfront human test-harness scaffolding vs. fully zero-touch agent test creation?** Spending 10 minutes scaffolding a clean test crate and one structured generator sacrifices zero-touch purity, yet reliably unlocks latent model capability that one-line technique prompts failed to activate across 30 conditions.
- **Hard process-group kill on subagent exit vs. allowing detached background jobs?** Killing the process group prevents orphaned 2h20m backtracking jobs when a subagent times out at 30s, while intentional long-running daemons (like dev servers) must be explicitly opted into a separate managed lifecycle.

### Common Mistakes & Anti-Patterns

- Taking an agent's word that it 'wrote snapshot tests' or 'used differential testing' without checking the diff (agents readily fabricate compliance).
- Allowing subagents to invoke arbitrary backtracking PCRE (`perl`) without process-group isolation or reaping on timeout.

### Knowledge Connections

- **[confirms] philosophy-design** (information-hiding-and-leakage): Confirms Ousterhout's information-hiding principle: forcing tests into a separate crate with a locked public interface stops agents from leaking internals into brittle unit tests.
- **[extends] pragmatic-programmer** (the-basic-tools): Extends shell/tool mastery to agentic harnesses: choosing linear-time regex engines (ripgrep/Rust regex) and process-group reaping protects automated workflows from catastrophic backtracking and zombie jobs.

---

## Diagrams & Visual Models

### Figure 1 (Reconstructed from Overall Results Scatter Plot) — 30-Condition Cost vs. Hidden-Test Correctness Landscape (Zstd Rust, GPT-5.6 Sol)

- **What it shows:** Synthesizes Dan Luu's reverse-ordered correctness findings across all 30 conditions (26 prompts + 4 skills, 160 runs each) grouped by verification family relative to the unprompted Default baseline.
- **How to read:** Read top-to-bottom from highest overall correctness band to lowest (remembering Dan's explicit caveat against over-interpreting small rank differences due to variance), and left-to-right for relative cost and key failure mechanisms.
- **Key insight:** Default (no testing instructions) sits in the upper tier, beaten consistently only by Dan's 2-minute behavior-delta custom skill and `proptest`/PBT arms (with shrinking), while almost all named formal tools, TDD, differential testing, and third-party tutorial skills sit below Default or inflate cost.

```text
100% Hidden-Test Pass Rate (Relative Bands — Zstd Rust, 160 runs/condition)
  ^
  |  [TOP BAND]     Dan's 2-min Custom Skill (highest overall; behavior delta)
  |                 Proptest & Generic PBT (100% chose proptest; shrinking wins)
  |                 ACL2* (192 GiB OOM exclusions bias) | Kani (1/160 bug; HIGH $$$)
  |  ------------   DEFAULT (no instructions) & 'Make no mistakes' (indistinguishable)
  |                 Audit (best on xhigh, poor on medium; HIGH $$$) | Audit+Fuzz risky
  |                 ECC* (raw mirage: 16 unread/late=100%; influenced score = BELOW AVG)
  |  [MID BAND]     TLA+ (159/160 models, 0 Rust fixes) | Metamorphic (streetlight)
  |                 SMT (| vs + bug) | Insta | Fuzzing (5/10 bugs when structured)
  |                 Judgement | Mutation | Creusot | Rust test (2x tests, 0 gain)
  |                 Rstest | ToB Skill (108/160 opened) | Hegel | Spin
  |  [LOW BAND]     TDD (2x tests, 67/160 pre-code fail, missed 4-stream jump table)
  |                 QuickCheck (63/160 1 prop) | Lean 4 | Hegel Skill (+26-41% $$$)
  |                 Differential (3rd worst; 0/160 dual impl, same bug twice)
  |                 Alloy (2nd worst; bad on medium & xhigh)
  |                 Verus (worst on medium; vacuous A => A proofs)
  +-----------------------------------------------------------------------------> Cost ($)
```

### Figure 2 (Original Synthesis — Skill Failure Modes) — Why Bloated Tutorial Skills Fail vs. How Behavior-Delta Skills Succeed

- **What it shows:** Compares the exact mechanics observed across the 4 Agent Skills tested: Hegel (>20k-token cache-amplified cost spike), ToB (dependency-approval deadlock), ECC (exposure-gradient mirage), and Dan's 5-bullet delta skill.
- **How to read:** Trace each skill row left-to-right from invocation rate and token/rule payload to observed behavioral effect and real correctness/cost outcome.
- **Key insight:** Skill quality is governed by whether concise deltas move the model's default distribution toward bug-finding work—not by GitHub stars, length, or prompt-cache hit rates.

```text
SKILL             INVOKED   PAYLOAD / RULE                OBSERVED EFFECT                  OUTCOME
================  ========  ============================  ===============================  ==========================
Hegel Skill       157/160   34k+45k chars (>20k tokens)   +900k/+1.8M raw tokens (99.85%   +26% med / +41% xhigh COST
                            Tutorial + structured ops     cache) + useless no-panic tests  & WORSE correctness

ToB Skill         108/160   Fairly big; requires human    Blocked in autonomous single-    Rudimentary PBT only;
                            approval to add `proptest`    turn runs (dep never added)      underperformed

ECC Skill         153/160   250k stars; red-green TDD     Early read -> more trivial tests Influenced runs BELOW AVG
                            + mostly ignored prose        (7 unread + 9 late = 100% luck!) (good-luck-charm mirage)

Dan's Custom      ~all      5 short bullets (~2 min):     Steered away from raw-byte       HIGHEST OVERALL SCORE
Skill (v1)                  risks, asymmetric bounds,     no-panic traps (still missed     (gap: rarely used fresh
                            structured PBT, fresh ctx     fresh-ctx + palindromic run #35)  ctx; manual PBT != proptest)
```

## Verification Families Tested by Dan Luu (Rust Zstd · 160 Runs/Condition · GPT-5.6 Sol)

| Verification Family | Conditions Tested | What Agents Actually Did | Empirical Outcome vs. Default | Practical Takeaway |
| --- | --- | --- | --- | --- |
| No-Instruction Baseline | Default, 'Make no mistakes' | Standard Rust `#[test]` without distracting side-quests; Make no mistakes was indistinguishable from Default. | Well above average (benchmark to beat; Make no mistakes got sole 1/40 perfect IMAP run). | Always measure any verification prompt or skill against Default before adopting it. |
| Formal Methods (9 tools) | Verus, Alloy, Lean 4, Spin, Creusot, SMT, TLA+, Kani, ACL2 | Vacuous `A => A` proofs (Verus), late models with 0 Rust fixes (TLA+ 159/160), SMT scratchpad missing `\|` vs `+`, 1/160 real Kani bug, 192 GiB ACL2 OOMs. | Mostly below Default (Verus/Alloy worst); Kani high cost; ACL2 biased by excluded OOMs. | Only deploy formal tools when a human specifies non-vacuous, code-bound invariants (e.g., Kani on real AST). |
| Unit / TDD / Differential / Audit | TDD, Differential, Rust test, Rstest, Insta, Mutation, Judgement, Audit | TDD doubled tests (67/160 pre-code fail) yet missed 4-stream jump tables; Differential 0/160 dual impl (same bug twice); Audit best on xhigh but costly. | Differential 3rd worst, TDD below avg, Rstest/Insta/Rust-test flat or worse; Audit best on xhigh / weak on medium. | Avoid agent-driven TDD and same-context differential copies; use external oracles or static no-execution code audits. |
| PBT / Fuzzing / Metamorphic | Proptest, Generic PBT, QuickCheck, Hegel, Fuzzing, Metamorphic, Audit+Fuzz risky | 100% of generic PBT chose `proptest` (shrinking wins); structured fuzzing (10/160) caught bugs 50% of time; QuickCheck/Fuzzing defaulted to raw invalid bytes. | Proptest & Generic PBT well above average; Fuzzing/PBT edged out formal methods on xhigh. | Scaffold structured valid-input `proptest` generators with asymmetry filters targeting high-risk subsystems. |
| Agent Skills (3rd-Party vs. Custom) | Hegel Skill, ToB Skill, ECC Skill, Dan's Custom Skill | Hegel (>20k tokens) +26%–41% cost; ToB blocked on dep approval (108/160); ECC exposure gradient hurt; Dan's 5-bullet delta nudged structured asymmetric tests. | All 3 third-party skills underperformed; Dan's 2-minute custom skill scored HIGHEST overall. | Replace bloated tutorial skills with concise (<1k token) behavior-nudging deltas calibrated and benchmarked per model. |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#evaluate-ai-systems** (2026): Shows in 2026 that evaluating coding agents and Agent Skills requires large sample sizes plus human trace inspection: even 160 runs hid an exposure-gradient mirage in ECC (16 unread/late runs scoring 100%), ACL2 OOM exclusions distorted averages, and agent-written eval setup scripts manufactured false winners.
- **[UPDATES] ai-engineering#prompt-engineering** (2026): Demonstrates across 30 conditions that one-line technique prompts ('use Verus', 'use TDD') and bulky >20k-token tutorial skills (Hegel +26%–41% cost, ECC, ToB) underperform no instructions; effective prompts and skills must act as concise behavior-nudging deltas recalibrated per model release (e.g., GPT-5.5 to GPT-5.6).
- **[CONTRADICTS] legacy-code#adding-a-feature-tdd-difference** (2026): While human-led TDD provides tight safety feedback on legacy code, instructing coding agents to do TDD underperformed Default on both Zstd and IMAP—doubling test count (67/160 writing failing tests first vs. 0/160 Default) while steering agents into trivial black-box assertions that missed core bugs like four-stream jump tables.
- **[CONFIRMS] pragmatic-programmer#pragmatic-projects** (2026): Confirms Pragmatic Programmer's advocacy for property-based testing with shrinking (`proptest` arms beat Default) and structural test boundaries (separate test crates + locked public interfaces) over high-volume fixed input/output unit tests that merely rubber-stamp buggy behavior.
