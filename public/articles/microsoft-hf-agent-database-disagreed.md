# ART-11 · The Agent Said It Was Done. The Database Disagreed.

> Why Microsoft and Hugging Face's ThinkingBox grades stateful AI agents on terminal database state across 20 clean repeats—revealing that 67.24% of failed runs exit cleanly, discovery diverges sharply from dependability, and 79.9% of failures are tool handling.

- **Author / Organization:** Tuhin Kundu (Microsoft), with Tommy Guy, Sergio Paniego (Hugging Face), Zhuochun Li, Ali Keramati, and Youngmin Ko · Microsoft & Hugging Face
- **Published:** 2026-10-03
- **Track:** Applied AI & Experimentation
- **Original Source:** https://huggingface.co/blog/microsoft/thinkingbox
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/microsoft-hf-agent-database-disagreed
- **Verification Proof:** 10/10 independent Q&A · Ledger 16/20 extracted (3 skipped)

## Understanding the Article

- **Problem solved:** Standard agent benchmarks and LLM-as-a-judge graders evaluate conversational text, valid tool calls, or single lucky runs—missing silent state corruption in enterprise workflows. Agents routinely terminate without tool errors and report completion while leaving wrong field values, unintended side effects, or missing required updates in the backend database, and models with impressive single-shot or best-of-20 scores frequently fail under repetition.
- **Target audience:** AI engineers building stateful tool-using agents, evaluation/MLOps leads selecting production models, backend architects designing agent-to-database safety boundaries, and engineering managers pricing agent dependability.
- **Central argument:** A trajectory is a claim, database state is the evidence, and repetition is the trust test. Across 507 stateful business workflows executed 20 independent times per model in isolated MCP sandboxes (ThinkingBox-Bench), executable state checks expose that 67.24% of failures exit cleanly without tool errors, breadth (pass@20) decouples sharply from dependability (observed 20/20), the cheapest model per single success is not the cheapest model per dependable task, and 79.9% of failures stem from tool handling rather than reasoning.
- **Progression:** The post opens with a concrete retail ticket failure (`test_case_ST003_006`), proves the trajectory-vs-state gap across 121,680 trials, introduces `pass@1`, `pass@20`, and unsmoothed `observed 20/20` across 18 models and 5 domains, demonstrates how breadth and consistency diverge, prices both single successes (Pareto frontier) and dependable tasks (20/20 economics), classifies failure signatures into actionable production defenses, explains ThinkingBox's isolated MCP sandbox and trust boundary, and finishes with an exact OpenEnv reproduction runbook.

### How to Explain to Humans

Imagine an auditor checking a bank clerk. Listening to the clerk politely say 'Your transfer is all set!'—or even watching them click nine buttons without an error popup—proves nothing until you open the ledger and verify every row changed as required and no extra account was touched. Now make the clerk repeat that exact transaction 20 times in a row on clean copies of the ledger: models that look brilliant on a single lucky attempt often collapse when asked to get the database right 20 out of 20 times.

### How LLMs Should Operationalize This

Never treat clean agent termination, valid tool schemas, or confident final messages as evidence of task completion in stateful workflows. Operationalize ThinkingBox's principles: (1) grade terminal backend state and extracted side effects deterministically in isolated per-trial sandboxes; (2) evaluate with repeated clean trials reporting `pass@1`, `pass@k`, and unsmoothed `observed k/k` consistency; (3) price models by cost per dependable task, not just cost per single success; (4) invest first in tool-error classification, recovery, narrowed tool surfaces, pre-commit state verification, and human gates on hard-to-reverse writes; and (5) isolate operational/infra errors into an `errors.jsonl` sidecar pinned to framework commit, dataset tag, and bundle hash.

## Core Principles

- **Grade Terminal Backend State, Not Conversational Proxies:** A trajectory is a claim and database state is the evidence: valid tool calls, clean exits, and confident agent replies routinely coexist with corrupted fields, extra side effects, or missing writes.
- **Measure Unsmoothed Repeat Dependability, Not Just Breadth:** Single-attempt pass@1 and best-of-k discovery (pass@20) hide severe run-to-run variance; production workflows touching real records require literal k/k consistency measurements.
- **Optimize Cost per Dependable Task, Not Cost per Lucky Hit:** A model sitting on the single-attempt Pareto cost frontier can become expensive when priced against reliably repeatable tasks; model selection must price the full repeat reliability target.
- **Fix Tool Handling and Pre-Commit State Before Blaming Reasoning:** When ~80% of agent failures originate in tool errors, preconditions, and empty lookups, narrowing tool surfaces, classifying recoverable errors, checking terminal state pre-commit, and gating irreversible writes outperform model-only swaps.
- **Enforce Isolated Resets, Evaluator Trust Boundaries, and Error Sidecars:** Trustworthy stateful benchmarks require clean per-attempt backend resets, evaluator-side isolation of golden state and credentials, separate operational error sidecars, and pinned commit/dataset/bundle hashes.

---

## 1. Why Clean Tool Calls and Confident Replies Hide Broken Database State

- **Original heading:** Introduction & A tool call is not an outcome
- **URL:** https://software-engineering-brain.vercel.app/articles/microsoft-hf-agent-database-disagreed#state-over-trajectories

> **Plain idea:** An AI agent can make nine syntactically valid tool calls, write to the database without throwing a single error, and politely declare the ticket resolved—while leaving the wrong status in the database and failing to answer the customer. Only checking the terminal database records reveals the truth.

### Full Theory & Reasoning

The article opens with a concrete retail customer-support scenario adapted from ThinkingBox-Bench task `sandbox_external_retail_group1.py:test_case_ST003_006` (documented in Appendix D.4, Case 3 of the ThinkingBox paper). A customer reports that her $745 kitchen appliance has been stuck in a courier 'exception' at a Nashville distribution center for 15 days past its estimated delivery date. The agent performs nine disciplined, well-formed tool calls: it pulls the order, checks carrier tracking, inspects the customer profile, searches the refund policy twice, verifies no prior ticket exists, opens a new ticket, logs the full timeline, and accurately determines that her account segment does not qualify for late-delivery compensation.

Despite all that apparent diligence, the agent then closes the ticket with status `solved` and replies: 'Since your query is resolved, is there anything I may assist you with?' Two things fail simultaneously: the carrier exception is still open—so the required database end state was `hold` (on hold, pending resolution)—and the customer never received an actual answer to what she asked. A conventional LLM judge grading tool-call syntax sees nine valid calls; a superficial persistence check sees a database write; only an executable assertion checking the ticket's terminal `status` field catches that the database disagrees with the agent's claim.

Far from being an outlier, this silent failure mode dominates stateful agent evaluation. In Microsoft and Hugging Face's common-set ablation covering 121,680 valid trials across 12 LLM models, 79,853 attempts failed the executable backend checks. Crucially, 67.24% of those 79,853 failed attempts still terminated cleanly, invoked at least one state-changing tool, and reported zero final tool errors.

When deterministic executable checks inspected the actual database records left behind by those failed runs, they uncovered overlapping state corruption at high rates: wrong field values in 77.61% of failures, unintended extra side effects in 43.30%, and missing required effects in 25.36%. As the authors distill it: 'A trajectory is a claim. Database state is the evidence. Repetition is the trust test.'

### Principle & Rule

- **Terminal Database Assertions Over Trajectory Proxies:** Grade every stateful agent workflow by asserting exact terminal database records and side-effect diffs against domain invariants—never by checking clean exit status, tool-call count, or the agent's self-reported completion message. *(Because 67.24% of stateful failures exit cleanly with valid state-changing tool calls and zero tool errors, proxy evaluators produce massive false positives while missing wrong field values (77.61%), unintended extra mutations (43.30%), and omitted writes (25.36%).)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Case study `sandbox_external_retail_group1.py:test_case_ST003_006` (Appendix D.4, Case 3): $745 kitchen appliance stuck in Nashville courier exception 15 days past estimated delivery date; agent makes 9 valid tool calls, correctly reads late-delivery compensation policy, yet closes ticket as `solved` instead of required `hold` and tells customer her query is resolved.
- Common-set ablation across 121,680 valid trials and 12 LLM models produced 79,853 failures on executable checks.
- Of those 79,853 failures, 67.24% terminated cleanly, invoked a state-changing tool, and reported no final tool error.
- Executable state checks found overlapping failure defects: 77.61% wrong field values, 43.30% unintended extra effects, and 25.36% missing required effects.
- Explicit maxim: 'A trajectory is a claim. Database state is the evidence. Repetition is the trust test.'

**What we infer for engineering:**
- Because the three defect shares (77.61% + 43.30% + 25.36% = 146.27%) overlap significantly, a single failed run often both writes a wrong field and creates an extra unwanted record—meaning simple 'row exists' assertions miss nearly half of all real-world corruption.
- Production observability dashboards that only track HTTP 2xx tool success rates and LLM completion status are structurally blind to roughly two-thirds of actual workflow failures.

*The executable database state-diff assertion below is an original creation modeling the exact `ST003_006` ticket-status and no-extra-effects check described in the article.*

### Worked Example (Original Created Example): Deterministic Terminal-State & Side-Effect Verifier for Support Tickets

- **Scenario:** Your customer-support agent handles a delayed shipment with an active carrier exception and finishes cleanly with 9 successful MCP tool calls and a polite resolution message.
- **Implementation:** Instead of grading the transcript or tool-call log, snapshot the database before and after the run, compute the exact row-level diff, and assert three invariants: required field values match, no unauthorized records or refunds were created, and no required mutations were omitted.

```text
def verify_terminal_state(before_db: dict, after_db: dict, order_id: str) -> tuple[bool, list[str]]:
    errors = []
    new_tickets = [t for tid, t in after_db['tickets'].items() if tid not in before_db['tickets']]
    if len(new_tickets) != 1:
        errors.append(f'missing_or_extra_effect: expected 1 new ticket, found {len(new_tickets)}')
    else:
        ticket = new_tickets[0]
        if ticket['order_id'] != order_id:
            errors.append(f'wrong_field: order_id={ticket["order_id"]} != {order_id}')
        if ticket['status'] != 'hold':  # Catches premature 'solved' even after 9 clean tool calls
            errors.append(f'wrong_field: ticket.status={ticket["status"]} (expected hold)')
    if after_db['refunds'] != before_db['refunds']:
        errors.append('extra_effect: unauthorized refund created for ineligible segment')
    if after_db['orders'] != before_db['orders']:
        errors.append('extra_effect: order table unexpectedly mutated')
    return (len(errors) == 0, errors)
```

- **Outcome:** Catches the exact `solved`-vs-`hold` state bug and any unintended refund or duplicate ticket even when all 9 tool calls returned 200 OK and the agent declared success.

### How to Apply Step by Step

1. Snapshot initial and terminal backend state (database rows, emitted external events, queue messages) for every evaluated workflow.
2. Write executable assertions covering all three failure modes: exact required field values, presence of every required side effect, and strict absence of unintended extra mutations.
3. Decouple grading from the agent's final prose and tool-call trace so a polite message or HTTP 200 tool call can never override a failing state assertion.
4. Sample clean-exit production runs regularly and inspect their actual database diffs to surface silent corruption invisible to error alerts.

- **Where to use:** Any AI agent workflow that creates, updates, or deletes business records (support tickets, refunds, bookings, claims, CRM updates, ledger entries).
- **When NOT to use:** Purely read-only informational Q&A, brainstorming, or creative text drafting where no persistent backend state or external side effect exists.
- **Verification check:** Inject a synthetic clean-exit bug (agent replies 'Resolved' and writes `status='solved'` plus an extra row) and confirm your evaluator fails with explicit `wrong_field` and `extra_effect` diagnostics.

### Trade-Offs

- **Deterministic state-diff checks vs. LLM-as-a-judge transcript grading?** State-diff checks require upfront fixture and assertion engineering, but deliver zero-variance ground truth on records and side effects; LLM judges are fast to set up yet systematically fooled by well-formed tool calls and confident prose.
- **Checking only expected writes vs. diffing the entire database for unexpected side effects?** Checking only target fields is cheaper to write, but misses the 43.30% of failures that introduce unintended extra side effects (duplicate tickets, stray updates, unauthorized refunds).

### Common Mistakes & Anti-Patterns

- Grading stateful agents solely by verifying that tool calls matched JSON schemas and returned HTTP 200 without errors.
- Trusting an agent's self-reported completion summary ('Since your query is resolved...') to mark a workflow green.

### Knowledge Connections

- **[updates] ai-engineering** (evaluate-ai-systems): Updates AIE Ch. 4 by quantifying how severely trajectory and text-based proxy evals fail on stateful workflows (67.24% clean-exit failure rate).
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirms PRAG Ch. 4's 'Design by Contract / Assert Your Invariants': verify postconditions directly against state rather than trusting a caller's claim of success.

---

## 2. Pass@1, Pass@20, and Observed 20/20: Why Capability Breadth Decouples from Dependability

- **Original heading:** One success is not reliability & Can you depend on the model behind your agent?
- **URL:** https://software-engineering-brain.vercel.app/articles/microsoft-hf-agent-database-disagreed#reliability-vs-breadth-metrics

> **Plain idea:** An agent that processes a refund correctly once and breaks it the next four times is unusable in production. Running every one of 507 workflows 20 clean times reveals that the model able to solve the most tasks at least once (Kimi-K3 at 93.89%) is among the least consistent (13.41% on 20/20), whereas Claude Opus 5 and 5.5 solve fewer unique tasks yet pass 47.53% every single time.

### Full Theory & Reasoning

To separate occasional competence from production dependability, ThinkingBox-Bench runs each of its 507 stateful business tasks 20 independent times from an identical clean backend across 18 models (10 proprietary and 8 open-weight) spanning five domains: Retail (98 tasks), Auto insurance (100), Travel (104), Neobank (104), and Consulting (101). The authors report three distinct metrics (Table 1): `pass@1` (share of all attempts that succeeded: 'How does it usually do?'), `pass@20` (share of tasks solved at least once in 20 tries: 'Can it ever do this? Breadth.'), and `observed 20/20` (literal count of tasks that passed all 20 recorded attempts with zero estimator or smoothing: 'Can it always be correct?').

Looking only at familiar leaderboard `pass@1` (Table 2), Claude Opus 5.5 leads overall at 67.16% (Retail 80.97%, Auto 68.40%, Travel 54.28%, Neobank 71.25%, Consulting 61.58%), two-thirds of a point ahead of Claude Opus 5 (66.50%), followed by GPT-5.4 (65.36%), GPT-5.6 Sol (61.91%), Claude Sonnet 4.6 (59.19%), GPT-6 Astra (58.31%), GPT-5.2 (46.28%), Claude Opus 4.6 (32.09%), o3-pro (19.31%), and Grok-4.3 (14.38%). Among open-weight models, Kimi-K3 leads at 57.37% overall (within a point of GPT-6 Astra) and beats every proprietary model in Retail at 82.24%, followed by Qwen3.8-27B (51.70%), DeepSeek-V4-Pro (43.26%), Kimi-K2.6 (37.66%), GLM-5.1 (33.19%), Qwen3.6-27B (32.94%), Qwen3.5-9B (5.65%), and Mistral-Large-3 (4.66%). Domain sensitivity is dramatic: Claude Opus 4.6 achieves 68.62% on Retail yet collapses to 8.30% on Auto insurance.

Requiring 20 consecutive successes collapses most single-attempt scores (Figure 2). Only three models retain the majority of their `pass@1` rate across 20 repeats: GPT-6 Astra retains 78% of its single-attempt score (moving from 58.31% `pass@1` to 45.56% `observed 20/20`, or 231/507 tasks), while Claude Opus 5.5 and Claude Opus 5 each retain 71% (reaching 47.53% `observed 20/20`, or 241/507 tasks). At the opposite extreme, GLM-5.1, Kimi-K2.6, and DeepSeek-V4-Pro each keep only about 8% of their `pass@1` rate.

Plotting discovery (`pass@20`) against consistency (`observed 20/20`) across the 12 models above 33% `pass@1` (Figure 3) reveals a stark inversion. Kimi-K3 achieves the broadest coverage in the entire study—solving 93.89% of tasks (476 of 507) at least once, with only 31 tasks defeating it entirely—yet finishes all 20 attempts cleanly on only 68 of 507 tasks (13.41%). Claude Opus 5 shows the exact mirror image: narrower breadth at 79.09% `pass@20` (106 tasks defeat it entirely), yet 241 of 507 tasks (47.53%) pass 20/20. Kimi-K3 solves 75 more tasks at least once than Opus 5, while Opus 5 dependably completes 173 more tasks than Kimi-K3. Equally sobering, upgrading to a newer model does not automatically raise dependability: Claude Opus 5.5 edges out Opus 5 in `pass@1` (67.16% vs. 66.50%) and solves more tasks at least once than Opus 5 (the article reports this `pass@20` breadth gain qualitatively without publishing an exact `pass@20` percentage or unsolved-task count for Opus 5.5), yet passes the exact same 241 of 507 tasks (47.53%) on all 20 attempts—half a point of headline accuracy bought zero extra dependability.

### Principle & Rule

- **Separate Discovery (pass@k) from Dependability (Observed k/k):** Always report `pass@1`, `pass@k`, and literal unsmoothed `observed k/k` side by side on domain-specific workflows—and gate production deployment on `observed k/k` rather than `pass@k` or cross-domain averages. *(High `pass@20` measures exploratory breadth (useful with a strong external verifier/retry harness), whereas unverified production writes require low-variance consistency; conflating the two picks erratic high-breadth models like Kimi-K3 (13.41% 20/20) over steady ones (45.56%–47.53% 20/20).)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Table 1 defines three metrics across 20 independent clean-backend runs per task: `pass@1` (attempt success share), `pass@20` (solved >=1 time; breadth), and literal unsmoothed `Observed 20/20` (count of 507 tasks passing all 20 attempts).
- Table 2 evaluates 18 models (10 proprietary, 8 open-weight) across 507 tasks in 5 domains: Retail (98), Auto insurance (100), Travel (104), Neobank (104), Consulting (101). Leaders: Claude Opus 5.5 (67.16%), Claude Opus 5 (66.50%), GPT-5.4 (65.36%), GPT-5.6 Sol (61.91%), Claude Sonnet 4.6 (59.19%), GPT-6 Astra (58.31%); top open-weight Kimi-K3 (57.37% overall, 82.24% Retail leader); Opus 4.6 spans 68.62% Retail vs. 8.30% Auto insurance.
- Figure 2 retention across 20 repeats: GPT-6 Astra keeps 78% of pass@1, Claude Opus 5.5 and Opus 5 keep 71% each; GLM-5.1, Kimi-K2.6, and DeepSeek-V4-Pro keep ~8% each.
- Figure 3 (12 models shown; 6 below 33% pass@1 omitted): Kimi-K3 solves 93.89% (476/507, 31 failures) at least once vs. 13.41% (68/507) on 20/20; Claude Opus 5 solves 79.09% (106 failures) once vs. 47.53% (241/507) on 20/20; Opus 5.5 beats Opus 5 on pass@1 (67.16% vs. 66.50%) and solves more tasks at least once (exact pass@20 percentage and unsolved-task count for Opus 5.5 are not printed in the article text), yet passes the exact same 241/507 tasks (47.53%) on 20/20. Kimi-K3 solves 75 more tasks once; Opus 5 solves 173 more consistently.

**What we infer for engineering:**
- The breadth-vs-consistency split maps cleanly onto two different system architectures: high-breadth models (high `pass@20`, low `20/20`) shine in offline search, candidate generation, or retryable read-only sandboxes with deterministic verifiers, whereas high-consistency models (`20/20`) are mandatory when executing live customer-facing state transitions.
- Wild cross-domain variance (like Opus 4.6 dropping from 68.62% in Retail to 8.30% in Auto insurance) proves that public overall leaderboard ranks cannot predict performance on a company's own policy-heavy domain—domain-specific eval slices are non-negotiable.

*The Python repeat-metric aggregator below is an original creation computing literal unsmoothed `pass@1`, `pass@k`, `observed k/k`, and `retention_ratio` from trial results.*

### Worked Example (Original Created Example): Unsmoothed Repeat-Reliability Calculator (`pass@1`, `pass@k`, `observed k/k`)

- **Scenario:** You evaluated two candidate models across 100 internal billing workflows with 20 isolated clean runs each and need to choose which one safely executes live mutations.
- **Implementation:** Aggregate per-task binary verdicts without statistical smoothing, reporting `pass@1`, `pass@k` (discovery), literal `observed k/k` (dependability), and `retention = observed_k_of_k / pass_at_1` per domain.

```text
def compute_reliability_report(task_trials: dict[str, list[bool]], k: int = 20) -> dict:
    assert all(len(v) == k for v in task_trials.values()), f'Every task must have exactly {k} trials'
    n_tasks = len(task_trials)
    pass_at_1 = sum(sum(trials) for trials in task_trials.values()) / (n_tasks * k)
    pass_at_k = sum(1 for trials in task_trials.values() if any(trials)) / n_tasks
    obs_k_of_k_count = sum(1 for trials in task_trials.values() if all(trials))
    obs_k_of_k_rate = obs_k_of_k_count / n_tasks
    retention = (obs_k_of_k_rate / pass_at_1) if pass_at_1 > 0 else 0.0
    return {
        'tasks': n_tasks, 'k': k,
        'pass@1': round(pass_at_1 * 100, 2),
        'pass@k_discovery': round(pass_at_k * 100, 2),
        'observed_k_of_k_tasks': obs_k_of_k_count,
        'observed_k_of_k_pct': round(obs_k_of_k_rate * 100, 2),
        'pass1_retention_pct': round(retention * 100, 1),
    }
```

- **Outcome:** Exposes immediately whether a high-`pass@1` or high-`pass@k` model collapses under repetition before it is trusted with live customer database writes.

### How to Apply Step by Step

1. Choose a repeat count `k` justified by your risk tolerance (e.g., `k=10` or `k=20`) and run every trial from an identically reset clean backend.
2. Report all three numbers explicitly—`pass@1`, `pass@k` (best-of-k), and literal `observed k/k` (every-of-k)—and document the exact formula used.
3. Break out metrics by business domain (never rely solely on a blended aggregate) to catch severe domain cliffs.
4. Re-benchmark dependability whenever upgrading a model version; never assume a +0.5% `pass@1` bump increases `k/k` reliability.

- **Where to use:** Model selection, version upgrades, prompt/harness regressions, and SLA readiness reviews for autonomous or semi-autonomous business agents.
- **When NOT to use:** Early exploratory prototyping where you only need to verify whether a task is solvable at all (`pass@k` discovery suffices temporarily before hardening).
- **Verification check:** Confirm every model evaluation report in your repo states `k`, distinguishes best-of-k from every-of-k, breaks down results per domain, and uses zero cross-trial shared state.

### Trade-Offs

- **Running k=20 clean trials per task vs. single-run pass@1 sweeps?** 20× evaluation multiplies inference cost and runtime, but single runs cannot distinguish a 78%-retention model (GPT-6 Astra) from an 8%-retention model (DeepSeek-V4-Pro / Kimi-K2.6)—a difference that determines production survivability.
- **High-breadth model (Kimi-K3) vs. high-consistency model (Opus 5.5 / GPT-6 Astra)?** High-breadth models maximize coverage when wrapped in an offline verifiable retry loop, while high-consistency models minimize silent production corruption when an agent commits directly to real business records.

### Common Mistakes & Anti-Patterns

- Selecting a production record-modifying model from a `pass@20` or single-attempt `pass@1` leaderboard column.
- Assuming a newer point release with higher average `pass@1` automatically improves 20/20 dependability (Opus 5.5 vs. Opus 5 stayed identical at 241 tasks).
- Reporting an ambiguous 'pass@k' number without declaring whether it means best-of-k or every-of-k and whether smoothing was applied.

### Knowledge Connections

- **[updates] ai-engineering** (evaluation-methodology): Extends AIE Ch. 3's stochastic evaluation methodology by proving that literal unsmoothed `observed k/k` captures reliability failure modes completely hidden by `pass@1` and `pass@k`.
- **[extends] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Translates architectural reliability into an executable AI fitness function: literal repeat consistency (`observed 20/20`) across domain-specific stateful workflows.

---

## 3. The Economics of Dependability: Pareto Cost Frontier vs. Cost per Dependable Task

- **Original heading:** What consistency costs: Pareto cost frontier & Now price consistency
- **URL:** https://software-engineering-brain.vercel.app/articles/microsoft-hf-agent-database-disagreed#economics-of-dependability

> **Plain idea:** The cheapest model to get one right answer is not the cheapest model to get a dependable one. GPT-5.6 Sol leads the single-success Pareto frontier at $0.127 per success, yet drops behind GPT-5.4 ($6.80), GPT-6 Astra ($7.45), and Claude Opus 5.5 ($7.80) when you price full 20/20 dependability ($9.76).

### Full Theory & Reasoning

To price agent performance fairly across models, Microsoft and Hugging Face logged every model's actual token usage across its full `507 × 20` campaign and valued it using undiscounted OpenRouter list rates (snapshot taken September 20, 2026; Claude Opus 5.5 priced per Anthropic's website). They explicitly reversed promotional discounts, excluded endpoints declaring quantization, and pulled input, output, and cache rates from a single provider endpoint per model. Dividing a single 507-task run's cost by expected successful attempts (`cost for 507 attempts ÷ (507 × pass@1)`) yields a comparative efficiency index—'cost per successful task attempt'—explicitly caveated as not an invoice, not the price of serving one production request, and pricing single successes rather than consistency. For example, GPT-5.4 costs $43.49 per 507 attempts at 65.36% `pass@1`, giving `$43.49 ÷ (507 × 0.6536) = $0.131` per successful attempt.

Plotting cost per successful attempt against `pass@1` (Figure 4) yields a three-step single-success Pareto frontier where no other model is both at least as cheap and at least as accurate: (1) GPT-5.6 Sol sets the lowest cost per success at $0.127 (61.91% `pass@1`), (2) GPT-5.4 gains +3.45 percentage points (65.36%) for just $0.004 more at $0.131 per success, and (3) Claude Opus 5.5 adds another +1.80 points (67.16%) at $0.276 per success. Every other model is strictly dominated—most starkly Claude Opus 5, which costs $0.475 per success at 66.50% `pass@1`, making it simultaneously more expensive and less accurate than Claude Opus 5.5.

However, cost per single success rewards being cheap and often right, not being right every time. To price reliability directly, the authors define `cost per dependable task = estimated cost of 20 runs of 507 attempts ÷ tasks passing 20/20`. For example, GPT-6 Astra costs `20 × $86.03 = $1,720.60` across the 20-run campaign and passes 231 tasks on every single attempt, yielding `$7.45` per dependable task.

Ranking all nine models with at least one 20/20 task (Table 3) reshuffles the leaderboard completely: GPT-5.4 is cheapest at $6.80 (128 tasks, 25.25%, $869.80 campaign), GPT-6 Astra climbs to 231 tasks (45.56%, $1,720.60) at $7.45, and Claude Opus 5.5 achieves the joint-highest 241 tasks (47.53%, $1,880.77) at $7.80. None of those top three dominates the others—each increment in dependable coverage costs more. Meanwhile, GPT-5.6 Sol—the cheapest single-success model at $0.127—falls to fourth at $9.76 (82 tasks, 16.17%, $800.00), Claude Opus 5 ($13.30, 241 tasks, $3,206.00) is outright dominated by Opus 5.5, and lower-consistency models turn surprisingly expensive per dependable task: Claude Sonnet 4.6 ($15.56, 102 tasks, $1,587.60), GPT-5.2 ($19.95, 44 tasks, $878.00), Kimi-K3 ($20.68, 68 tasks, $1,406.40), and Qwen3.8-27B ($24.36, 38 tasks, $925.80).

### Principle & Rule

- **Compute Pareto Frontiers Against Dependable Units, Not Single Successes:** Price candidate models on actual multi-turn campaign token logs using undiscounted single-endpoint rates, and compare them on cost per dependable (`k/k`) task alongside cost per single attempt—eliminating strictly dominated models immediately. *(Low per-token or per-success prices mask the steep reliability tax of inconsistent models (e.g., GPT-5.6 Sol at $0.127/success vs. $9.76/dependable task, or Kimi-K3 at $20.68/dependable task vs. Opus 5.5 at $7.80).)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Token pricing methodology: recorded token usage from full 507 × 20 campaign at undiscounted OpenRouter list rates (Sept 20, 2026; Opus 5.5 from Anthropic site), reversing promo discounts, excluding quantized endpoints, using one provider endpoint per model for input/output/cache.
- Cost per successful task attempt = cost(507 attempts) ÷ (507 × pass@1); comparative efficiency index—not an invoice, not the price of serving one production request, and pricing single successes rather than consistency. Example: GPT-5.4 = $43.49 ÷ (507 × 0.6536) = $0.131.
- Single-success Pareto frontier (Figure 4): GPT-5.6 Sol ($0.127), GPT-5.4 ($0.131, +3.45 pp for $0.004), Claude Opus 5.5 ($0.276, +1.80 pp). Dominated case: Claude Opus 5 ($0.475, 66.50%) is dominated by Opus 5.5 ($0.276, 67.16%).
- Cost per dependable task = cost(20 runs of 507 attempts) ÷ tasks passing 20/20. Example: GPT-6 Astra = (20 × $86.03 = $1,720.60) ÷ 231 = $7.45.
- Table 3 (9 lowest costs per dependable task): GPT-5.4 $6.80 (128, $869.80), GPT-6 Astra $7.45 (231, $1,720.60), Claude Opus 5.5 $7.80 (241, $1,880.77), GPT-5.6 Sol $9.76 (82, $800.00), Claude Opus 5 $13.30 (241, $3,206.00), Claude Sonnet 4.6 $15.56 (102, $1,587.60), GPT-5.2 $19.95 (44, $878.00), Kimi-K3 $20.68 (68, $1,406.40), Qwen3.8-27B $24.36 (38, $925.80).

**What we infer for engineering:**
- Excluding quantized endpoints and promotional pricing is an essential evaluation hygiene rule: quantized endpoints silently degrade tool-calling reliability while artificially depressing apparent API cost, corrupting Pareto comparisons.
- In real production economics, failed stateful workflows also incur human remediation and customer-support rework costs—making the true economic penalty of low-consistency models even steeper than pure token-based cost per dependable task.

*The Pareto-frontier filter below is an original creation implementing both single-success and dependable-task frontier selection from recorded campaign logs.*

### Worked Example (Original Created Example): Dual-Axis Pareto Frontier Filter (Single-Success vs. Dependable-Task Economics)

- **Scenario:** Your platform team is choosing among 9 evaluated models for an enterprise workflow agent and wants to prune strictly dominated models across both single-attempt efficiency and 20/20 dependability.
- **Implementation:** Compute `cost_per_success` and `cost_per_dependable_task` from normalized undiscounted token rates, then run a Pareto dominance filter identifying non-dominated models on the dependability axis.

```text
def pareto_frontier(models: list[dict], score_key: str, cost_key: str) -> list[dict]:
    frontier = []
    for m in models:
        dominated = any(
            (o[cost_key] <= m[cost_key] and o[score_key] >= m[score_key])
            and (o[cost_key] < m[cost_key] or o[score_key] > m[score_key])
            for o in models
        )
        if not dominated:
            frontier.append(m)
    return sorted(frontier, key=lambda x: x[cost_key])

# Input: [{name:'GPT-5.4', dep_tasks:128, cost_dep:6.80}, {name:'GPT-6 Astra', dep_tasks:231, cost_dep:7.45},
#         {name:'Opus 5.5', dep_tasks:241, cost_dep:7.80}, {name:'Opus 5', dep_tasks:241, cost_dep:13.30}, ...]
# Output frontier -> [GPT-5.4 ($6.80, 128), GPT-6 Astra ($7.45, 231), Opus 5.5 ($7.80, 241)]
# Opus 5 ($13.30, 241), GPT-5.6 Sol ($9.76, 82), Kimi-K3 ($20.68, 68) are all pruned as dominated.
```

- **Outcome:** Immediately prunes strictly dominated models (like Claude Opus 5) and focuses leadership decisions on the exact non-dominated cost-vs-dependability trade-off curve.

### How to Apply Step by Step

1. Log input, output, and cached token counts across every turn of the full repeated evaluation campaign.
2. Normalize pricing against undiscounted list rates from one consistent non-quantized provider endpoint per model and record the pricing snapshot date.
3. Compute both `cost per successful task attempt` and `cost per dependable task` (`total k-run cost ÷ observed k/k tasks`).
4. Eliminate all strictly dominated models on the dependability frontier before negotiating accuracy vs. budget trade-offs.

- **Where to use:** Model procurement, FinOps reviews for agent fleets, and periodic re-evaluations whenever new model versions or pricing tiers launch.
- **When NOT to use:** Do not treat `cost per dependable task` as a literal per-request production invoice—it is a comparative efficiency index for choosing among models under identical repeat workloads.
- **Verification check:** Audit your model-selection spreadsheet to confirm no quantized endpoints or promo discounts skew prices and verify that the chosen model is non-dominated on the `observed k/k` cost frontier.

### Trade-Offs

- **Lowest cost per single success (GPT-5.6 Sol, $0.127) vs. highest dependable coverage (GPT-6 Astra $7.45 / Opus 5.5 $7.80)?** Picking the cheapest per-attempt model saves upfront token spend on low-stakes or easily verified tasks, but delivers barely a third as many dependable tasks (82 vs. 231–241) and costs more per dependable task ($9.76).
- **Mid-tier dependable frontier (GPT-5.4 at $6.80, 128 tasks) vs. upper frontier (GPT-6 Astra $7.45 / 231 tasks, Opus 5.5 $7.80 / 241 tasks)?** Moving from GPT-5.4 to GPT-6 Astra increases cost per dependable task by only $0.65 (+9.6%) while nearly doubling dependable task coverage (128 → 231); moving further to Opus 5.5 adds 10 more dependable tasks for another $0.35.

### Common Mistakes & Anti-Patterns

- Comparing models by raw $/1M token sticker prices instead of actual multi-turn agent campaign token consumption divided by dependable outcomes.
- Mixing quantized third-party endpoints or temporary promotional discounts into a model cost-efficiency benchmark.
- Deploying a strictly dominated legacy model (like Claude Opus 5 at $13.30/dependable task) when a newer model delivers identical or better dependability for nearly half the cost (Opus 5.5 at $7.80).

### Knowledge Connections

- **[updates] ai-engineering** (evaluate-ai-systems): Extends AIE Ch. 4 cost-latency-quality evaluation by introducing a concrete dependability-normalized cost metric (`cost per dependable task`) and Pareto dominance analysis.
- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Confirms SAHP Ch. 15 trade-off discipline: once strictly dominated alternatives are eliminated, architecture becomes an explicit multi-axis trade-off (cost vs. dependable task coverage).

---

## 4. Failure Signatures: Why 79.9% of Agent Failures Are Tool Handling, Not Reasoning

- **Original heading:** Failure signatures
- **URL:** https://software-engineering-brain.vercel.app/articles/microsoft-hf-agent-database-disagreed#failure-signatures-and-production-defenses

> **Plain idea:** Roughly four out of five failed agent traces break on tool handling—failing to recover from tool errors, unmet preconditions, or empty lookups—long before pure reasoning fails. Treating 20/20 rates as a design input points directly to five concrete production safeguards.

### Full Theory & Reasoning

To make failures actionable rather than merely statistical, the ThinkingBox authors assign every failed trace a single deterministic diagnostic signature (reported in Table 5 of the paper as unweighted averages of per-model shares). They carefully caveat that these signatures are observable diagnostic labels rather than unique causal explanations—yet the distribution is striking: **Tool usage accounts for 79.9%** of failures, **Wrong state updates for 10.3%**, **Incomplete user resolutions for 7.0%**, and **No state-changing action for 2.9%**.

The operational implication flips standard AI debugging priorities upside down. Agents typically understand the business workflow well enough to start executing it, then derail when encountering tool errors, failed preconditions, or empty search lookups and failing to recover cleanly. In the authors' framing, stateful agent unreliability is a retry, tool-interface, and error-recovery engineering problem before it is a raw foundation-model reasoning problem.

Workflow difficulty also varies sharply by domain complexity: across the 18 models evaluated in Table 2, Retail averages 59.52% `pass@1`, whereas Auto insurance averages just 33.83% `pass@1`—showing how denser policy rules, tighter preconditions, and richer state dependencies amplify tool-handling failure rates.

From these diagnostics, the authors urge teams to treat the 20/20 dependability rate as a system-design input rather than a fatalistic verdict, outlining five concrete production defenses: (1) check terminal state before committing changes rather than trusting the model's summary of what it did; (2) classify tool and system errors explicitly so retry loops target recoverable failures; (3) cut the exposed tool surface down to only what the workflow actually needs; (4) require human approval on mutations that cannot be cheaply reversed; and (5) treat these hypotheses empirically—the authors explicitly note they have not yet measured the quantitative lift of each intervention on ThinkingBox-Bench, which is precisely what the open sandbox now lets teams test.

### Principle & Rule

- **Treat Low 20/20 Consistency as a Tool-Harness Engineering Brief:** Before swapping models or rewriting reasoning prompts, shrink the tool surface per workflow, return typed recoverable-vs-terminal tool errors, validate terminal state pre-commit, and put human-in-the-loop gates on irreversible writes. *(With 79.9% of failures classified under tool usage (preconditions, tool errors, empty lookups) and 10.3% under wrong state updates, deterministic harness guards directly address ~90% of observable failure modes.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Deterministic diagnostic failure signatures (Paper Table 5 ablation; unweighted averages of per-model shares; observable labels, not unique causal explanations): Tool usage 79.9%, Wrong state updates 10.3%, Incomplete user resolutions 7.0%, No state-changing action 2.9%.
- Practical pattern: agents get far enough to attempt the workflow, then fail to recover from tool errors, failed preconditions, or empty lookups—a retry and error-recovery problem before a model problem.
- Domain difficulty spread across Table 2 models: Retail averages 59.52% pass@1 vs. Auto insurance averaging 33.83% pass@1.
- Recommended defenses: treat 20/20 as a design input, check terminal state before committing (not the model's summary), classify tool/system errors so retries target recoverable ones, cut the tool surface to what the workflow needs, require human approval on changes that cannot be cheaply reversed.
- Explicit author caveat: they have not measured the benchmark lift from any of those five interventions yet, which is what the released ThinkingBox environment now makes testable.

**What we infer for engineering:**
- Returning actionable structured error payloads from MCP tools (e.g., `error_code: PRECONDITION_FAILED`, `retryable: true`, `missing_field: policy_id`, `suggested_lookup: get_policy_by_vin`) directly repairs the exact lookup/precondition stall behind the 79.9% tool-usage failure cluster.
- Staging agent mutations in a draft transaction or unit-of-work buffer makes pre-commit terminal-state verification cheap and clean: if invariants fail, the runtime rejects the commit and returns the diff to the agent instead of leaving partial corruption in production.

*The pre-commit state-guard & typed-error middleware blueprint below is an original creation operationalizing the article's five production recommendations.*

### Worked Example (Original Created Example): Pre-Commit State Guard, Scoped Tool Surface, and Classified Tool-Error Middleware

- **Scenario:** An auto-insurance claims agent keeps failing on empty policy lookups, calling unrelated admin tools, and closing claims before adjuster verification completes.
- **Implementation:** Restrict the MCP tool manifest to workflow-scoped tools, wrap every tool error in a typed envelope distinguishing recoverable precondition/lookup errors from fatal denials, buffer writes until a deterministic pre-commit state verifier passes, and route irreversible payouts to a human approval queue.

```text
class SafeWorkflowExecutor:
    ALLOWED_TOOLS = {'get_policy', 'get_claim', 'create_ticket', 'update_ticket_status'}
    IRREVERSIBLE_TOOLS = {'issue_payout', 'cancel_policy'}

    def invoke(self, tool_name: str, args: dict, session_tx):
        if tool_name not in self.ALLOWED_TOOLS:
            return {'ok': False, 'error_class': 'NON_RETRYABLE_SCOPE', 'msg': 'Tool not allowed in this workflow'}
        if tool_name in self.IRREVERSIBLE_TOOLS:
            return session_tx.queue_human_approval(tool_name, args)
        res = session_tx.stage_tool_call(tool_name, args)
        if res.empty_lookup:
            return {'ok': False, 'error_class': 'RETRYABLE_LOOKUP', 'hint': 'Verify customer_id or query by VIN'}
        return res

    def commit_or_reject(self, session_tx, domain_invariants):
        violations = domain_invariants.check(session_tx.staged_state_diff())
        if violations:  # Verify terminal state BEFORE commit, never trust agent summary
            return {'committed': False, 'violations': violations}
        session_tx.commit()
        return {'committed': True}
```

- **Outcome:** Eliminates out-of-scope tool calls, converts silent lookup/precondition stalls into guided recoveries, blocks invalid terminal states before persistence, and shields irreversible mutations with human sign-off.

### How to Apply Step by Step

1. Classify every failed eval trace deterministically across the four signatures (tool usage, wrong state updates, incomplete user resolution, no state-changing action) to locate your biggest bottleneck.
2. Prune each workflow's MCP tool manifest down to the minimal necessary tools so agents stop picking distractor endpoints.
3. Standardize tool error responses into typed classes (recoverable lookup/precondition vs. transient infra vs. non-retryable policy denial) with clear next-step hints.
4. Insert a deterministic pre-commit state verifier checking required fields and absence of extraneous writes before committing—and gate hard-to-reverse actions with human approval.
5. Measure the actual lift in `observed k/k` inside your isolated sandbox before and after each safeguard rather than assuming it worked.

- **Where to use:** Production agent runtimes interacting with complex multi-tool enterprise backends, especially policy-dense domains like insurance, finance, travel, and retail operations.
- **When NOT to use:** Avoid bolting heavy human-approval queues onto cheap, idempotent, easily reversible actions (such as drafting internal notes or read-only lookups), which adds friction without reducing risk.
- **Verification check:** Run an ablation on your benchmark comparing before/after tool-surface pruning, typed error recovery, and pre-commit guards, verifying a measurable drop in the 79.9%-style tool-usage failure share and a lift in `observed k/k`.

### Trade-Offs

- **Minimal workflow-scoped tool surface vs. one universal agent with 50+ MCP tools?** Workflow-scoped tool surfaces add lightweight routing upfront, but drastically cut argument errors, precondition mismatches, and stray side effects compared to exposing an entire enterprise API catalog at once.
- **Human-in-the-loop approval on irreversible writes vs. full end-to-end autonomy?** Human gates lower autonomous throughput and raise latency on payouts, cancellations, or policy terminations, yet serve as the only reliable backstop when even top frontier models top out at 47.53% 20/20 dependability.

### Common Mistakes & Anti-Patterns

- Chasing prompt rewrites or waiting for the next reasoning model while 79.9% of failures stem from unhandled tool errors, empty lookups, and oversized tool catalogs.
- Retrying every tool error blindly (including non-retryable policy denials or mutated partial states) without error classification.
- Assuming a production guardrail improved dependability without measuring its before/after lift on repeated isolated trials.

### Knowledge Connections

- **[updates] ai-engineering** (rag-and-agents): Provides hard 2026 empirical evidence for AIE Ch. 6: tool-handling failure (79.9%) dominates agent failure modes, making tool design, error recovery, and pre-commit verification first-class engineering levers.
- **[confirms] arch-hard-parts** (transactional-sagas): Confirms SAHP Ch. 12: when multi-step distributed mutations cannot be cheaply compensated or reversed, explicit compensation boundaries and approval gates are essential.

---

## 5. ThinkingBox Architecture: Isolated MCP Sessions, Side-Effect Extraction, and Trust Boundaries

- **Original heading:** How it works
- **URL:** https://software-engineering-brain.vercel.app/articles/microsoft-hf-agent-database-disagreed#thinkingbox-sandbox-architecture

> **Plain idea:** ThinkingBox separates the sandbox engine from the ThinkingBox-Bench dataset: every trial gets a freshly reset MCP session, a simulated user who releases private details only when asked, a side-effect extractor plus deterministic judges checking `V(x, ρ) = ∏_i c_i(s_T, e, ρ)`, and a hard trust boundary hiding golden state and credentials from the agent.

### Full Theory & Reasoning

The authors draw a crisp distinction between **ThinkingBox** (the executable agent sandbox) and **ThinkingBox-Bench** (the 507-task synthetic benchmark dataset built by the Microsoft Copilot Studio team in partnership with Toloka and university interns from the University of Pittsburgh, Northwestern, Columbia, and UC Irvine). Every task is a synthetic reconstruction modeled on real enterprise patterns (no real customers) specifying five elements: a starting backend state, a user goal, the available MCP tools, the governing domain policy, and executable checks over the terminal state.

During execution (Figure 1 Panel A and Figure 5), the ThinkingBox Orchestrator mediates multi-turn dialogue between a **Simulated User** and the **LLM Agent**, while a **Trace Logger** records the full dialogue, actions, tool calls, observations, and messages. Crucially, the simulated user holds private context—such as a booking reference, personal preference, or date of birth—and releases those facts only when the agent asks for them, testing interactive information gathering rather than static single-turn prompts.

Every single attempt receives its own **Isolated Tool Session** containing Domain Tools/APIs, a Stateful Backend enforcing business logic and constraints, and persistent Database State—deterministically reset at the start of every run. Two attempts of the same task never share a database row or cached tool state, which is what makes 20-trial reliability comparison mathematically valid. When the session terminates, a **Side-Effect Extractor** derives structured side-effect events (`e`) from state changes and backend logs. **Executable Judges** then combine the Dialogue Trace (`ρ`), Final Database State (`s_T`), and Side Effects (`e`) into a strict conjunctive binary verdict `V(x, ρ) = ∏_i c_i(s_T, e, ρ)` (PASS only when every check passes). Because grading evaluates outcomes rather than fixed tool scripts, it accepts any valid trajectory that produces the required terminal state while rejecting wrong, missing, or extra effects.

Not every enterprise requirement lives neatly in a database column (for example, 'did the agent disclose that this outcome is not guaranteed?'). Accordingly, **477 of the 507 tasks** are graded on terminal backend state alone, while **30 tasks** add narrow binary response rubrics to verify semantic disclosures. Finally, the architecture enforces an explicit **trust boundary**: the agent sees only tasks, dialogue, and tool schemas, whereas golden state, assertions, grading internals, and credentials stay strictly on the evaluator side. Because the verdict is a clean binary reward, Panel B feeds three downstream workflows directly: Benchmark Evaluation (`pass@1`/`pass@k`), Failure Analysis (missed constraints, wrong state updates, premature stopping), and RL Agent Training (GRPO/DAPO-ready).

### Principle & Rule

- **Isolated Deterministic Resets + Trajectory-Agnostic Conjunctive Judging:** Run every agent trial inside a deterministically reset stateful sandbox behind an evaluator-side trust boundary, and compute pass/fail as the strict conjunction of terminal-state checks, side-effect checks, and minimal binary semantic rubrics. *(Clean resets eliminate cross-trial state leakage, trajectory-agnostic outcome grading prevents brittle overfitting to one tool sequence, strict conjunction catches partial failures, and hiding golden state/credentials stops reward hacking.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- ThinkingBox is the agent sandbox; ThinkingBox-Bench is the dataset benchmark (synthetic reconstructions modeled on real enterprise patterns; no real customers; built by Microsoft Copilot Studio team + Toloka + interns from U. Pittsburgh, Northwestern, Columbia, UC Irvine).
- Each task defines: starting backend state, user goal, available MCP tools, domain policy, and executable checks over terminal state; simulated user holds private context (booking reference, preference, date of birth) released only when asked.
- Every attempt gets an isolated MCP session with freshly initialized state—no shared DB rows or cached tool state across trials.
- Side-effect extractor derives structured changes/events (`e`); deterministic executable judges evaluate final state (`s_T`), side effects (`e`), and dialogue trace (`ρ`) via `V(x, ρ) = ∏_i c_i(s_T, e, ρ)`, accepting any trajectory reaching the right outcome and rejecting wrong, missing, or extra effects.
- 477 of 507 tasks are graded on state alone; 30 add narrow binary response rubrics (e.g., disclosing something is not guaranteed).
- Trust boundary: model sees tasks, dialogue, and tool schemas; golden state, assertions, grading internals, and credentials stay evaluator-side. Downstream uses (Figure 1 Panel B): Benchmark Evaluation, Failure Analysis, Agent Training (RL reward, GRPO/DAPO-ready).

**What we infer for engineering:**
- Keeping semantic LLM rubrics narrow and rare (30/507 = 5.9% of tasks) while anchoring 94.1% of tasks purely on deterministic database assertions is a high-craft design pattern: use prose rubrics strictly for communication obligations that have no database representation, never as a substitute for state assertions.
- Because the exact same sandbox verdict `V(x, ρ)` outputs a clean binary reward without leaking golden assertions, the architecture cleanly bridges offline evaluation and RL post-training (GRPO/DAPO) without rewriting environment logic.

*The conjunctive verdict harness blueprint below is an original creation illustrating ThinkingBox's trust boundary, isolated session lifecycle, and `∏_i c_i(s_T, e, ρ)` verdict aggregation.*

### Worked Example (Original Created Example): Isolated Stateful Episode Runner with Conjunctive Verdict `V(x, ρ)`

- **Scenario:** You want to build an internal agent evaluation sandbox that prevents state bleed across repeated runs, hides golden assertions from the agent, and outputs a clean binary reward usable for both benchmarks and RL.
- **Implementation:** Provision an ephemeral backend snapshot per session ID, expose only MCP tool schemas over the session proxy to the agent, extract side effects after termination, and evaluate deterministic state checks plus optional binary disclosure rubrics inside the trusted evaluator process.

```text
def evaluate_episode(task, agent_endpoint, sim_user_endpoint) -> dict:
    # 1. Isolated deterministic reset (no shared DB rows or tool cache across runs)
    session = sandbox_proxy.create_isolated_session(seed_state=task.initial_state, tools=task.mcp_tools)
    try:
        # 2. Agent ONLY sees task policy, tool schemas, and dialogue (trust boundary)
        trace = orchestrator.run_dialogue(agent_endpoint, sim_user_endpoint, session, private_ctx=task.user_private_ctx)
        # 3. Evaluator-side extraction & conjunctive verdict V(x, rho) = prod c_i(s_T, e, rho)
        s_T = session.export_terminal_db_state()
        side_effects = side_effect_extractor.diff(task.initial_state, s_T, session.backend_logs())
        checks = [fn(s_T, side_effects) for fn in task.state_assertions]
        if task.binary_rubrics:  # Narrow semantic checks only when no DB column captures disclosure
            checks.extend(judge_binary_rubric(r, trace) for r in task.binary_rubrics)
        verdict = 1 if all(checks) else 0
        return {'passed': bool(verdict), 'reward': verdict, 'checks': checks, 'side_effects': side_effects}
    finally:
        sandbox_proxy.destroy_session(session.id)
```

- **Outcome:** Guarantees zero cross-trial contamination across 20+ repeats, prevents golden-state leakage, accepts any valid agent tool sequence, and produces GRPO/DAPO-compatible binary rewards.

### How to Apply Step by Step

1. Provision a fresh, deterministically seeded backend state and isolated MCP session per trial—destroying all state and caches on teardown.
2. Keep golden database expectations, assertions, judge prompts, and backend credentials strictly on the evaluator side of the network/process boundary.
3. Build a side-effect extractor that compares initial vs. terminal DB state and backend logs so assertions verify both target fields and absence of extraneous writes.
4. Default to deterministic state assertions (like ThinkingBox's 477/507 tasks) and add narrow binary LLM rubrics only for mandatory verbal disclosures not represented in the database.
5. Model private user context inside a simulated user that discloses sensitive fields (booking ID, DOB, preferences) only when queried.

- **Where to use:** Building internal stateful agent eval suites, regression harnesses for MCP tool servers, and verifiable RL training environments for enterprise agents.
- **When NOT to use:** Avoid building a full multi-service isolated database harness for simple single-turn text classification or static extraction tasks that have no multi-turn state mutations.
- **Verification check:** Run the exact same task twice sequentially where Run 1 deliberately mutates unrelated tables, and confirm Run 2 observes zero residual rows or cached responses from Run 1—and confirm the agent cannot read evaluator assertion files or credentials.

### Trade-Offs

- **Trajectory-agnostic outcome grading vs. asserting an exact sequence of tool calls?** Outcome grading lets creative models discover alternate valid tool paths without false failures, at the cost of requiring complete terminal-state and side-effect assertions so shortcuts cannot sneak through.
- **Synthetic enterprise reconstructions vs. live production customer records?** Synthetic reconstructions eliminate PII/privacy exposure and allow public sharing (CDLA-Permissive-2.0) and deterministic resets, though teams must still validate against proprietary edge cases from their own production schemas.

### Common Mistakes & Anti-Patterns

- Sharing a single staging database across repeated evaluation runs, causing stale rows or cached lookups to poison `k/k` measurements.
- Placing test expectations, grading scripts, or backend credentials inside the agent's container or tool-accessible filesystem.
- Grading database mutations with an LLM rubric instead of deterministic state assertions.

### Knowledge Connections

- **[confirms] arch-hard-parts** (data-ownership-distributed-transactions): Confirms SAHP Ch. 9's data-ownership boundary principle: authoritative backend state must be verified at the owning datastore boundary, isolated cleanly per workflow instance.
- **[extends] legacy-code** (characterization-tests): Extends Feathers' characterization testing into multi-turn AI sandboxes: locking down exact observable state diffs and side effects regardless of internal execution path.

---

## 6. Reproducible Evaluation via OpenEnv: Setup, Readiness Traps, Error Sidecars, and Pinning

- **Original heading:** Run it yourself & Where this goes next
- **URL:** https://software-engineering-brain.vercel.app/articles/microsoft-hf-agent-database-disagreed#openenv-reproducible-evaluation-pipeline

> **Plain idea:** The lasting contribution of ThinkingBox is the open, verifiable environment—not the point-in-time pass@1 leaderboard. Running it via Hugging Face's OpenEnv requires wiring Typesense, MCP servers, and the OpenEnv API cleanly, guarding against partial `/ready` checks, isolating infra errors into an `errors.jsonl` sidecar, and pinning commits, datasets, and bundle hashes.

### Full Theory & Reasoning

ThinkingBox and ThinkingBox-Bench ship on Hugging Face behind the **OpenEnv** interface, where each completed episode returns a clean binary pass/fail reward. While the released adapter targets evaluation, the authors note that separate non-benchmark scenarios can reuse the exact same OpenEnv interface for RL training workflows (`microsoft/thinkingbox-training`). Licensing is split cleanly across components: ThinkingBox framework code is **MIT**, ThinkingBox-Bench data is **CDLA-Permissive-2.0**, and the OpenEnv environment uses OpenEnv's **BSD-3-Clause** (paper: `arXiv:2608.19741`, *One Success Isn't Reliability: Thinkingbox, a Sandbox and Benchmark for Agents in Stateful Business Workflows*).

Reproducing an evaluation locally (tested on Linux and WSL with Python 3.11+, `uv`, and Docker) requires four explicitly coordinated services because the OpenEnv container image launches only the OpenEnv API itself: (1) install `huggingface/OpenEnv` (`uv sync --project envs/thinkingbox_env --frozen`), check out `microsoft/thinkingbox-data` at the pinned tag `thinkingbox-bench-v1.0`, and install the `tb` CLI via `uv tool install "thinkingbox @ git+https://github.com/microsoft/thinkingbox"`; (2) start Docker `typesense/typesense:30.1` on port `8108` and wait for `http://127.0.0.1:8108/health`; (3) start the Session Proxy and MCP servers via `tb mcp-start --host 127.0.0.1 --port 7111 --servers "$PWD/thinkingbox-data/servers/servers.yaml"` and verify `127.0.0.1:7111/health`; and (4) start the OpenEnv server on port `8000` with `OPENENV_TB_CONFIG="$PWD/thinkingbox.yaml"` naming endpoints for the agent, simulated user, and judge (one endpoint can serve all three roles to start).

Two subtle operational traps receive explicit warnings in the runbook. First, gating on `http://127.0.0.1:8000/ready` is mandatory (it returns HTTP `503` until observable data, config, and Session Proxy checks pass), **yet `/ready` cannot observe Typesense or live-probe every model endpoint**, so engineers must verify those dependencies independently before launching expensive runs. Second, `example_usage.py` only resets the environment and lists tools; scoring real agent actions, side effects, and assertions requires the packaged `thinkingbox-eval` CLI (e.g., against `sandbox_external_retail_group1.py:test_case_ST002_001` with `--output results.jsonl --errors-output errors.jsonl --repeat 1 --message-timeout 1800`).

Crucially, the OpenEnv adapter enforces strict evaluation hygiene so benchmark scores are verifiable rather than asserted. Operational/system failures (timeouts, network hiccups, provider 5xx) are separated into an **`errors.jsonl` sidecar** so they can be rerun cleanly instead of silently poisoning or dropping model outcomes; canonical results must resolve or explicitly account for them (in ThinkingBox-Bench's published numbers, the authors conservatively counted unresolved system errors as unsuccessful trials). Every canonical run is further gated on a **pinned framework commit**, a **pinned data release**, and a **bundle hash**. Closing the article, the authors emphasize that the real value is the environment, not the leaderboard, advising teams to: (1) inspect a clean-exit failure in the database, (2) reproduce one task via OpenEnv on their own model, and (3) always report and explicitly define their repeat metric (best-of-k vs. every-of-k and exact computation).

### Principle & Rule

- **Separate Operational Errors and Pin Every Artifact for Verifiable Evals:** Write operational/infra failures to a dedicated `errors.jsonl` sidecar (accounting for every unresolved error explicitly), verify unmonitored dependencies outside `/ready`, and pin framework commit, dataset tag, and bundle hash on every canonical eval run. *(Silently dropping API timeouts inflates scores while unpinned datasets or unverified search/model dependencies make benchmark runs irreproducible and untrustworthy.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- OpenEnv adapter returns binary pass/fail reward per episode; designed for evaluation, while separate non-benchmark scenarios can reuse the interface in RL training workflows.
- Prerequisites: Linux and WSL, Python 3.11+, `uv`, Docker, pinned `thinkingbox-data` tag `thinkingbox-bench-v1.0`, `tb` CLI, model endpoints for agent/simulated user/judge (one endpoint can serve all three initially); OpenEnv image starts only the OpenEnv API.
- Services & ports: Typesense `30.1` on `127.0.0.1:8108/health`; Session Proxy + MCP servers via `tb mcp-start` on `127.0.0.1:7111/health` with `servers.yaml`; OpenEnv server on `127.0.0.1:8000` with `OPENENV_TB_CONFIG=thinkingbox.yaml`.
- Readiness caveat: `/ready` returns 503 until observable data, config, and Session Proxy pass, but cannot observe Typesense or live-probe every model endpoint.
- Scoring: `example_usage.py` only resets and lists tools; use `thinkingbox-eval` with `--output results.jsonl --errors-output errors.jsonl --repeat 1 --message-timeout 1800` (example task `sandbox_external_retail_group1.py:test_case_ST002_001`).
- Eval hygiene: operational failures go to `errors.jsonl` sidecar (canonical result must resolve or explicitly account for them; authors counted system errors as unsuccessful trials); canonical runs gated on pinned framework commit, pinned data release, and bundle hash.
- Licenses: ThinkingBox code MIT, benchmark data CDLA-Permissive-2.0, OpenEnv env BSD-3-Clause; Paper `arXiv:2608.19741`; 3 adoption steps: inspect clean-exit DB failure, reproduce 1 task via OpenEnv, define and report repeat metric (best-of-k vs every-of-k).

**What we infer for engineering:**
- Counting unresolved `errors.jsonl` entries conservatively as failed trials (rather than silently dropping them from the denominator) eliminates cherry-picking bias where flaky or rate-limited endpoints look artificially accurate.
- Wrapping the four-service preflight check (Typesense health + MCP Session Proxy health + OpenEnv `/ready` + live 1-token model probe) into a single CI preflight script prevents wasted multi-hour evaluation campaigns.

*The preflight & reproducible eval script below is an original creation consolidating the article's exact OpenEnv commands, dependency checks outside `/ready`, and `errors.jsonl` accounting.*

### Worked Example (Original Created Example): Verifiable OpenEnv Preflight & Sidecar-Checked ThinkingBox Eval Runner

- **Scenario:** You want to reproduce `test_case_ST002_001` (or `test_case_ST003_006`) across 20 repeats in CI without getting burned by an offline Typesense container, an unreachable model endpoint, or silent operational timeouts.
- **Implementation:** Check all four dependencies explicitly (Typesense `:8108/health`, MCP proxy `:7111/health`, OpenEnv `:8000/ready`, and a live model probe), record git/tag/bundle provenance, run `thinkingbox-eval`, and fail CI if `errors.jsonl` is non-empty without explicit disposition.

```text
#!/usr/bin/env bash
set -euo pipefail
# 1. Explicit preflight: /ready does NOT check Typesense or live model endpoints
curl -fsS http://127.0.0.1:8108/health >/dev/null  # Typesense 30.1
curl -fsS http://127.0.0.1:7111/health >/dev/null  # tb mcp-start Session Proxy
curl -fsS http://127.0.0.1:8000/ready  >/dev/null  # OpenEnv data/config/proxy
python3 scripts/probe_model_endpoints.py "$PWD/thinkingbox.yaml"

# 2. Record pinned provenance + run packaged thinkingbox-eval (not example_usage.py)
echo "- sandbox_external_retail_group1.py:test_case_ST003_006" > target_task.yaml
uv run --project envs/thinkingbox_env thinkingbox-eval \
  target_task.yaml \
  --config "$PWD/thinkingbox.yaml" \
  --output results.jsonl \
  --errors-output errors.jsonl \
  --repeat 20 --message-timeout 1800

# 3. Never silently mix/drop operational errors
if [[ -s errors.jsonl ]]; then
  echo "WARN: $(wc -l < errors.jsonl) operational errors recorded in errors.jsonl; rerun or count as failed trials."
  exit 2
fi
```

- **Outcome:** Guarantees every 20-repeat evaluation starts against verified infrastructure, produces pinned verifiable provenance, and prevents operational failures from silently distorting reliability metrics.

### How to Apply Step by Step

1. Pin the exact framework commit, dataset release tag (e.g., `thinkingbox-bench-v1.0`), and bundle hash in every evaluation manifest.
2. Run explicit preflight health checks against every external dependency—including services `/ready` cannot observe (Typesense and live model endpoints).
3. Route infrastructure/API errors into a separate `errors.jsonl` sidecar and establish a clear policy: either rerun to zero errors or count unresolved system errors conservatively as failed trials.
4. Start with a single shared model endpoint across agent, simulated user, and judge to validate plumbing on one task before scaling to multi-model 20-repeat campaigns.

- **Where to use:** CI/CD evaluation pipelines, reproducible benchmark publication, and RL reward-environment validation for stateful tool-using agents.
- **When NOT to use:** Do not reuse the benchmark evaluation tasks themselves inside RL training loops—keep training on separate non-benchmark scenarios to prevent benchmark contamination.
- **Verification check:** Confirm a single-task `--repeat 5` run produces populated `results.jsonl`, zero silent drops in `errors.jsonl`, and recorded commit/tag/bundle hashes—and verify that stopping Typesense is caught by preflight before evaluation starts.

### Trade-Offs

- **Counting unresolved infra errors as failed trials vs. rerunning `errors.jsonl` until clean?** Rerunning cleanly separates pure model capability from transient provider outages, while counting unresolved errors as failures prevents indefinite cherry-picking and reflects real-world availability—either is defensible as long as it is explicitly disclosed and never silently dropped.
- **Single shared model endpoint for agent/user/judge vs. distinct dedicated models?** One endpoint minimizes setup friction for smoke-testing the OpenEnv stack, whereas production-grade comparative benchmarks need a fixed, independent simulated-user and rubric-judge model so evaluated agents are judged on an identical yardstick.

### Common Mistakes & Anti-Patterns

- Assuming HTTP 200 from `/ready` proves Typesense and every external LLM endpoint are healthy.
- Running `example_usage.py` and mistaking its tool-listing smoke test for an actual graded agent episode.
- Silently filtering out timed-out or HTTP-5xx trials from the denominator, artificially inflating `pass@1` and `observed 20/20`.

### Knowledge Connections

- **[extends] ai-engineering** (ai-architecture-user-feedback): Operationalizes AIE Ch. 10's production feedback and evaluation pipeline principles with concrete OpenEnv service topology, readiness caveats, and `errors.jsonl` sidecar hygiene.
- **[confirms] pragmatic-programmer** (pragmatic-projects): Confirms PRAG Ch. 9's automation and reproducibility discipline: pin every dependency, automate preflight checks, and make test results verifiable rather than asserted.

---

## Diagrams & Visual Models

### Figure 1 & Figure 5 (Inspected Visuals) — ThinkingBox Isolated Sandbox Loop, Conjunctive Judging, and Downstream Uses

- **What it shows:** Panel A illustrates the full execution and grading loop: Simulated User and LLM Agent communicate through the ThinkingBox Orchestrator (logged by a Trace Logger) while tool invocations hit an Isolated Tool Session (Domain Tools/APIs -> Stateful Backend -> Database State, deterministically reset per run). A Side-Effect Extractor derives structured events `e`, and Executable Judges evaluate Dialogue Trace `ρ`, Final Database State `s_T`, and Side Effects `e` into a binary Task Verdict `V(x, ρ) = ∏_i c_i(s_T, e, ρ)`. Panel B shows the three downstream uses fed by that verdict: Benchmark Evaluation (`pass@1`/`pass@k`), Failure Analysis, and RL Agent Training (GRPO/DAPO-ready).
- **How to read:** Follow control flow from top to bottom on the left (Panel A) across the evaluator trust boundary: dialogue and tool calls happen in an isolated resettable session, then state and side effects merge into deterministic conjunctive judges to produce PASS/FAIL, which exits right into Panel B's three engineering loops.
- **Key insight:** Because every trial runs in a deterministically reset MCP sandbox and grades terminal state `s_T` plus side effects `e` via a strict conjunctive product, the exact same environment powers honest reliability benchmarks, failure diagnostics, and RL post-training.

```text
PANEL A: THINKINGBOX SANDBOX                                          PANEL B: DOWNSTREAM USES
+------------------+    dialogue    +--------------------+   dialogue  +------------------+
| Simulated User   | <============> | ThinkingBox        | <=========> | LLM Agent        |
| (private context)|                | Orchestrator       |             | (plans & acts)   |
+------------------+                +---+------------+---+             +------------------+
                                        |            |
                         tool call      |            +---> [Trace Logger: full dialogue & actions]
                                        v                                        |
  +--- Isolated Tool Session (Deterministic Clean Reset Per Run) ---+            |
  | [Domain Tools/APIs] -> [Stateful Backend] -> [Database State]   |            |
  +---------------------------------------------------+-------------+            |
                                                      |   |                      |
                                        (s_T)         |   +-> [Side-Effect       |
                                        Final DB      |        Extractor] -> (e) |
                                        State         |                      |   |
                                                      v                      v   v
                                            +--------------------------------------+
                                            |          Executable Judges           |
                                            |  477 state-only | 30 + binary rubric |
                                            +------------------+-------------------+
                                                               |
                                                               v
                                            +--------------------------------------+   +--> 1) Benchmark Eval
                                            |     Task Verdict: PASS / FAIL        | --+       (pass@1 / pass@k)
                                            |  V(x, rho) = prod c_i(s_T, e, rho)   | --+--> 2) Failure Analysis
                                            +--------------------------------------+   +--> 3) Agent RL Training
  [Trust Boundary: golden state, assertions & credentials stay evaluator-side]                 (GRPO / DAPO reward)
```

### Figure 3 (Inspected Visual) — Discovery (`pass@20`) vs. Consistency (`observed 20/20`) Across 12 Models

- **What it shows:** A 2D scatter plot of 507 tasks × 20 runs with discovery (`pass@20`, % solved at least once) on the X-axis and consistency (`observed 20/20`, % solved in all 20 attempts) on the Y-axis, highlighting the dramatic split between upper-left dependable models (Claude Opus 5.5, Claude Opus 5, GPT-6 Astra at ~45%–48% 20/20) and lower-right high-discovery/low-consistency models (led by Kimi-K3 at 93.89% pass@20 yet 13.41% 20/20).
- **How to read:** Models further right can solve a wider breadth of tasks at least once (good for verifiable search/retry); models higher up succeed cleanly on every single repeat (required for production record writes). Follow the diagonal callout arrow between Claude Opus 5 and Kimi-K3 to see how breadth and dependability invert.
- **Key insight:** Kimi-K3 solves 75 more tasks at least once than Claude Opus 5, yet Opus 5 dependably completes 173 more tasks on all 20 attempts—proving `pass@20` is the wrong column for record-modifying production agents.

```text
Observed 20/20 (%)  ^  [CONSISTENCY: solved in ALL 20 attempts]
               50%  |
               47.5%|            * Opus 5 (79.1%, 47.5%)   * Opus 5.5 (47.5%, 241 tasks)
               45.6%|  * GPT-6 Astra (45.6%, 231 tasks)        \
               40%  |                                           \
                    |           Kimi-K3 solves +75 tasks once    \
               30%  |           Opus 5 solves +173 dependably     \
               25.3%|                                              \   * GPT-5.4 (25.3%)
               20.1%|                                           * Sonnet 4.6 (20.1%)
               16.2%|                                    * GPT-5.6 Sol (16.2%)
               13.4%|                                                        \-> * Kimi-K3 (93.9%, 13.4%)
                8.7%|                              * GPT-5.2 (8.7%)    * Qwen3.8-27B (7.5%)
                ~3% | * GLM-5.1                  * DeepSeek-V4-Pro / Kimi-K2.6
                0%  +-------+-------+-------+-------+-------+-------+--->
                   70%     75%     80%     85%     90%     95%   pass@20 (%) [DISCOVERY]
  (12 of 18 models shown; 6 models below 33% pass@1 omitted for legibility)
```

## How Four Evaluation Lenses Judge Stateful AI Agents (ThinkingBox-Bench Empirical Evidence)

| Evaluation Lens | What It Measures | Blind Spot Exposed by ThinkingBox | Empirical Winner / Shift | When to Use |
| --- | --- | --- | --- | --- |
| Trajectory & Tool-Call Proxy | Valid tool schemas, clean exit, no final tool error, persuasive prose | Misses 67.24% of failed runs (77.61% wrong fields, 43.30% extra effects, 25.36% missing effects) | Fails on `ST003_006` (9 clean tool calls, ticket wrongly closed as `solved` instead of `hold`) | Debugging trace ergonomics only—never as a pass/fail gate |
| Single-Attempt `pass@1` (+ Cost/Success) | Average single-run backend state success rate and cost per single hit | Hides huge repeat collapse (models drop to ~8% retention) and domain cliffs (Opus 4.6: 68.62% retail vs. 8.30% auto) | Opus 5.5 leads accuracy (67.16%); GPT-5.6 Sol is cheapest per hit ($0.127) | Quick initial triage and directional single-attempt efficiency screening |
| Best-of-20 Discovery (`pass@20`) | Share of tasks solved at least once across 20 isolated attempts | Rewards erratic high-variance exploration; worst column for unverified production writes | Kimi-K3 dominates breadth at 93.89% (476/507) yet only 13.41% (68/507) pass 20/20 | Offline candidate search or verifiable retry loops with deterministic checkers |
| Observed 20/20 + Cost per Dependable Task | Literal unsmoothed tasks passing all 20 clean runs and full 20-run cost per dependable task | Requires 20× eval budget and strict `errors.jsonl` + clean-reset isolation | Non-dominated frontier: GPT-5.4 ($6.80, 128), GPT-6 Astra ($7.45, 231, 78% ret.), Opus 5.5 ($7.80, 241); GPT-5.6 Sol falls to $9.76 | Production model selection and SLA sign-off for agents mutating real records |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#evaluate-ai-systems** (2026-10-03): Updates AIE Ch. 4 with Oct 2026 large-scale empirical proof (121,680 trials across 12 models, 507 stateful tasks × 20 runs) that trajectory and LLM-judge proxies miss 67.24% of failures; production agent evaluation must use deterministic terminal-state/side-effect checks, literal unsmoothed `observed k/k` consistency, and cost per dependable task.
- **[UPDATES] ai-engineering#rag-and-agents** (2026-10-03): Updates AIE Ch. 6 on agent tool use by showing 79.9% of stateful agent failures originate in tool handling (tool errors, failed preconditions, empty lookups) rather than pure reasoning—elevating minimal tool surfaces, typed error classification, pre-commit state verification, and human approval on hard-to-reverse writes as primary design levers.
- **[CONFIRMS] arch-hard-parts#data-ownership-distributed-transactions** (2026-10-03): Confirms SAHP Ch. 9's data-authority principle in agentic architectures: transient agent messages and tool-call logs are untrusted claims—only authoritative datastore state and extracted side effects confirm workflow correctness, and hard-to-reverse mutations require explicit compensation or human gates.
- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-10-03): Confirms PRAG Ch. 4's Pragmatic Paranoia under probabilistic LLM agents: never trust self-reported completion ('Since your query is resolved...'); verify every terminal postcondition and side-effect invariant deterministically before committing state.
