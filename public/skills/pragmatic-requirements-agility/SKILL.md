---
name: pragmatic-requirements-agility
description: "Use when starting a new product initiative, clarifying ambiguous stakeholder requests, breaking through 'impossible' project constraints, dismantling cargo-cult Scrum theater, or standing up a reliable CI/CD delivery pipeline. Produces user-outcome aligned stories, policy metadata, a project glossary, and an automated on-demand delivery loop."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "The Pragmatic Programmer (David Thomas, Andrew Hunt)"
  source_sections: "Ch. 8: Before the Project (pp. 403–434); Ch. 9: Pragmatic Projects (pp. 435–473)"
  domain: "pragmatic-craft"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/pragmatic-requirements-agility"
  raw_url: "https://software-engineering-brain.vercel.app/skills/pragmatic-requirements-agility/SKILL.md"
---

# Pragmatic Requirements Discovery, Recursive Agility & Starter Kit Delivery

> Source: **The Pragmatic Programmer (David Thomas, Andrew Hunt)** — Ch. 8: Before the Project (pp. 403–434); Ch. 9: Pragmatic Projects (pp. 435–473).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Treat every initial requirement as an exploration feedback loop anchored on real business outcomes ('Delight Users'), store volatile policies as metadata, find real vs. imagined constraints, and drive small recursive Agile steps on the 3-legged Pragmatic Starter Kit (VCS + Ruthless Testing + Zero Manual Procedures).

## Workflow checklist

Progress:
- [ ] Step 1: Ask the Delight-Your-Users anchor question first: 'How will you know we succeeded a month or a year after launch?'—challenge amateur implementation guesses dressed up as requirements.
- [ ] Step 2: Probe edge cases diplomatically (like the $50 free-shipping gaming loophole), shadow real users in their actual environment, maintain a single Project Glossary, and keep volatile business rules out of code as metadata.
- [ ] Step 3: When blocked by an 'impossible' puzzle, 'Find the Box': list all assumed constraints, prove which are immovable vs. preconceived, and solve the tightest constraint first (using Pair/Mob sessions with domain experts).
- [ ] Step 4: Reject cargo-cult ceremonies ('Coconuts Don't Cut It'): run the Recursive 3-Step Agility Loop (1. Locate where you are -> 2. Smallest meaningful step -> 3. Evaluate & fix) on code, product, and team process.
- [ ] Step 5: Enforce the Pragmatic Starter Kit: small stable cross-functional team (<10–12), VCS driving ephemeral builds/tag releases, trunk + feature switches, automated testing nets, zero manual deploy steps, and explicit backlog time for maintenance and learning.

## Structural blueprint

```text
  [Ask Outcome: Success in 1yr?] -> [User Shadowing + Glossary + Policy Metadata]
                                                   |
        +------------------- Recursive 3-Step Agility Loop -------------------+
        v                                                                     |
  (1. Where are we?) -> (2. Smallest Step / Story Card) -> (3. Demo & Fix) ---+
                                     |
        Powered by PRAGMATIC STARTER KIT: [VCS] + [Ruthless Tests] + [0 Manual Steps]
        Goal: Shorten cycle -> Years -> Months -> Weeks -> Daily -> ON DEMAND
```

## Gotchas & LLM anti-patterns

- Writing a 200-page specification upfront and treating a client's rubber-stamp signature as genuine validation.
- Implementing a stakeholder's literal UI/architecture prescription ('make modal gray', 'split into 4 microservices') without asking WHY.
- Copying Spotify/Netflix org models or rigid Scrum ceremonies without matching context, scale, or engineering automation.
- Separating dev, QA, DBA, and ops into handoff silos—creating approval queues and Conway's Law stovepipes.
- Allowing 'just one manual step' in release procedures or starving legacy maintenance and team learning out of the schedule.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Every active initiative has a stated user business-outcome metric and shared glossary, releases run 100% automatically from VCS tags on ephemeral runners with feature flags, and burnup charts + retrospectives visibly drive continuous process adjustments.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

AI accelerates code generation dramatically, which makes building the WRONG thing faster than ever if requirements aren't tested in tight user feedback loops. Use AI to produce rapid 'is this what you meant?' mockups while keeping VCS automation, testing nets, and human user-outcome alignment non-negotiable.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/pragmatic-programmer#before-the-project
- Interactive chapter: https://software-engineering-brain.vercel.app/books/pragmatic-programmer#pragmatic-projects
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/pragmatic-programmer.md
