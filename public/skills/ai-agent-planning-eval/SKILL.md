---
name: ai-agent-planning-eval
description: "Design safe, reliable tool-using AI agents with decoupled planning/validation/execution, tiered memory, and systematic failure evaluation. Use when adding function calling, multi-step ReAct/Reflexion loops, write actions, or diagnosing agent planning, tool, and efficiency failures."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "AI Engineering: Building Applications with Foundation Models (Chip Huyen)"
  source_sections: "Ch. 5: Prompt Engineering (pp. 211–252 (PDF pp. 235–276)); Ch. 6: RAG and Agents (pp. 253–306 (PDF pp. 277–330))"
  domain: "ai-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/ai-agent-planning-eval"
  raw_url: "https://software-engineering-brain.vercel.app/skills/ai-agent-planning-eval/SKILL.md"
---

# AI Agent Planning, Tool Inventory & Failure Evaluation

> Source: **AI Engineering: Building Applications with Foundation Models (Chip Huyen)** — Ch. 5: Prompt Engineering (pp. 211–252 (PDF pp. 235–276)); Ch. 6: RAG and Agents (pp. 253–306 (PDF pp. 277–330)).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Decouple plan generation from validated execution, minimize and ablate the tool inventory, bound steps against compound errors, gate all write actions behind human approval, and evaluate planning, tool, and efficiency failure modes separately.

## Workflow checklist

Progress:
- [ ] Step 1: Model compound error math upfront (95%/step drops to 60% over 10 steps): pick stronger reasoning models for planning and minimize required step depth.
- [ ] Step 2: Decouple Planner, Plan Validator (checking tool existence, argument schemas, step cap, and policy), and Executor so bad plans never execute.
- [ ] Step 3: Add an intent classifier upfront to reject out-of-scope queries and scope each request to only the minimal subset of tools it needs.
- [ ] Step 4: Run tool ablation studies and tool-transition analysis: remove unused tools, simplify error-prone signatures, and combine frequently chained tool pairs.
- [ ] Step 5: Separate read-only tools from write actions; execute untrusted code only in isolated VMs and require explicit human approval for destructive or financial writes.
- [ ] Step 6: Log every tool name, argument value, observation, step count, latency, and cost; evaluate invalid tool rate, invalid/wrong parameter rate, goal/time/reflection failure, and tool accuracy independently.

## Structural blueprint

```text
[Query] -> [Intent Router] --(Out-of-Scope)--> [Polite Refusal]
                 |
                 v
         [Planner (FM)] --> [Plan Validator (Schema, Max-Steps, Policy)]
                 ^                      | (valid)
                 | (replan/reflect)     v
         [Evaluator/Memory] <--- [Executor: Read-Only Tools | Sandboxed Write Gate]
```

## Gotchas & LLM anti-patterns

- Coupling planning and execution in one unguarded ReAct loop that burns API credits across 50 fruitless steps.
- Giving an agent 40 overlapping tools, bloating context and skyrocketing parameter-hallucination rates.
- Missing reflection failures where the agent stops early and confidently declares victory despite violating constraints (e.g., assigning 40 of 50 rooms).
- Inspecting only tool call names without logging and validating exact argument values passed to each function.
- Letting an autonomous agent execute SQL DELETE/UPDATE or external emails without human-in-the-loop confirmation.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Agent benchmark tracks valid-plan rate, invalid-tool/param rates, task success rate under time/budget constraints, and average steps/cost per task, with zero unapproved write actions.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

Autonomous coding and ops agents fail most often from poor tool ergonomics and unverified assumptions—design deep, unambiguous tool APIs with structured error messages so reflection loops can self-correct.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#prompt-engineering
- Interactive chapter: https://software-engineering-brain.vercel.app/books/ai-engineering#rag-and-agents
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/ai-engineering.md
