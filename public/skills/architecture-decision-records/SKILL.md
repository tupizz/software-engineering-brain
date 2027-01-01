---
name: architecture-decision-records
description: "Use when making or documenting any architecturally significant decision (structure, '-ilities', dependencies, interfaces, construction techniques), defining standards, or auditing legacy systems. Prevents Covering Your Assets, Groundhog Day, and Email-Driven Architecture using the 7-section ADR format."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "Fundamentals of Software Architecture (Mark Richards, Neal Ford)"
  source_sections: "Ch. 1: Introduction (pp. 15–35); Ch. 21: Architecture Decisions (pp. 641–666); Ch. 27: The Laws of Software Architecture, Revisited (pp. 801–816)"
  domain: "architecture-foundations"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/architecture-decision-records"
  raw_url: "https://software-engineering-brain.vercel.app/skills/architecture-decision-records/SKILL.md"
---

# Architecture Decision Records (ADRs) & Decision Governance

> Source: **Fundamentals of Software Architecture (Mark Richards, Neal Ford)** — Ch. 1: Introduction (pp. 15–35); Ch. 21: Architecture Decisions (pp. 641–666); Ch. 27: The Laws of Software Architecture, Revisited (pp. 801–816).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Record every architecturally significant decision at the Last Responsible Moment in a concise 1–2 page canonical ADR containing both technical and business 'why', explicit Consequences, and a Compliance verification mechanism.

## Workflow checklist

Progress:
- [ ] Step 1: Verify architectural significance via Nygard's 5 triggers (Structure, Nonfunctional '-ilities', Dependencies, Interfaces, Construction Techniques) and wait until the Last Responsible Moment.
- [ ] Step 2: Draft a 1–2 page ADR with all 7 sections: Numbered Title, Status (RFC w/ deadline -> Proposed -> Accepted -> Superseded), Context, Decision (commanding voice 'We will...'), Consequences, Compliance, and Notes.
- [ ] Step 3: Include BOTH technical rationale AND business value (cost, time to market, user satisfaction, or strategic positioning) to kill Groundhog Day debates.
- [ ] Step 4: Specify automated CI fitness tests (or explicit manual review cadence) in Compliance, and link superseded ADRs bidirectionally (never overwrite history).
- [ ] Step 5: Store in a single cross-org accessible repo/wiki (`application/common`, `application/<app>`, `integration`, `enterprise`) and notify impacted people with context + link only.

## Structural blueprint

```text
ADR-NNN: Short Unambiguous Decision Title
  STATUS:       RFC (deadline) -> Proposed (if >cost/cross-team/sec) -> Accepted
                (if changed later: Superseded by ADR-MMM <-> Supersedes ADR-NNN)
  CONTEXT:      Forces + alternatives evaluated
  DECISION:     'We will...' + Technical WHY + Business WHY
  CONSEQUENCES: Weighted trade-offs & explicitly accepted downsides
  COMPLIANCE:   ArchUnit/TSArch/CI check OR periodic audit
  NOTES:        Author | Approver | Dates
```

## Gotchas & LLM anti-patterns

- Covering Your Assets: stalling past the Last Responsible Moment until Analysis Paralysis blocks the team.
- Groundhog Day: omitting business justification so stakeholders re-litigate the decision every quarter.
- Email-Driven Architecture: pasting the decision body into emails or Slack threads instead of linking to the canonical ADR.
- Writing passive hedging Decisions ('I think maybe we should consider...') instead of clear affirmative commitments.
- Storing enterprise/integration ADRs inside a restricted single-app Git repo invisible to other teams.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: ADR fits cleanly in 1–2 pages, states Decision in affirmative commanding voice, captures both technical and business rationale, lists >=2 honest downsides in Consequences, and defines a verifiable Compliance check.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Controlled Before-vs-After Benchmark

- **Task:** 5 architectural decision artifacts containing Email-Driven, Groundhog Day, passive voice, illegal Proposed->Superseded, and missed >$5,000 FTE ARB gates
- **Without skill:** Ad-hoc email/wiki notes -> 0/5 passing ADRs, 19 governance/antipattern defects
- **With skill:** 7-section ADR template + link-only publishing + hours*FTE ARB gate + Accepted-only superseding -> 5/5 passing ADRs (100%), 0 defects
- **Reproduce locally (US$ 0):** `node test/skill-benchmarks-fsa2.mjs`

## Why this matters in the AI coding era

Use LLMs to red-team your draft ADR and surface missed trade-offs for Consequences—and feed your Accepted ADRs into AI coding agents' project context so agents never accidentally revert historical architectural decisions.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#introduction
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#architecture-decisions
- Interactive chapter: https://software-engineering-brain.vercel.app/books/fundamentos-arq#laws-of-software-architecture-revisited
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/fundamentos-arq.md
