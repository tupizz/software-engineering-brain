# Reference Article Sections for `service-kb-two-pass-build`

- Original source: https://engineering.grab.com/replaying-merged-changes-knowledge-base-coding-agents-better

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

