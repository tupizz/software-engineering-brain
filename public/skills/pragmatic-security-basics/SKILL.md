---
name: pragmatic-security-basics
description: "Use when building internet-facing endpoints, handling user input, managing credentials/secrets, configuring authentication/passwords, or reviewing PRs before release. Enforces the 5 Pragmatic Security Principles, NIST password hygiene, zero DIY crypto, and ethical user protection."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "book"
  source_work: "The Pragmatic Programmer (David Thomas, Andrew Hunt)"
  source_sections: "Ch. 7: While You Are Coding (pp. 324–402); Ch. 9: Pragmatic Projects (pp. 435–473)"
  domain: "pragmatic-craft"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/pragmatic-security-basics"
  raw_url: "https://software-engineering-brain.vercel.app/skills/pragmatic-security-basics/SKILL.md"
---

# Pragmatic Security Basics & Pre-Release Hardening Gate

> Source: **The Pragmatic Programmer (David Thomas, Andrew Hunt)** — Ch. 7: While You Are Coding (pp. 324–402); Ch. 9: Pragmatic Projects (pp. 435–473).
> Load [references/chapter.md](references/chapter.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Treat every internet-facing service as actively targeted within minutes: minimize attack surface area, enforce least privilege and secure defaults, encrypt PII and keep secrets out of VCS, patch dependencies rapidly, never roll your own crypto/auth, and verify user-harm ethics.

## Workflow checklist

Progress:
- [ ] Step 1: Minimize Attack Surface: simplify complex code paths, never interpolate untrusted input into SQL/shell/HTML (use parameterized queries & native APIs), remove unauthenticated/public cloud buckets and unused admin accounts, and scrub stack traces/sensitive details from external errors.
- [ ] Step 2: Enforce Principle of Least Privilege: run processes, DB roles, cloud IAM policies, and user permissions with fine-grained minimum privilege for the shortest necessary duration.
- [ ] Step 3: Ship Secure Defaults: default to strictest privacy/security settings (masked passwords, closed access, HTTPS, authenticated diagnostic test windows) and let users opt into convenience intentionally.
- [ ] Step 4: Encrypt Sensitive Data & Ban Secrets in VCS: encrypt PII and financial data at rest/in transit, store API/SSH/encryption keys exclusively in secret managers/env vars, and never roll your own cryptography or password hashing (use vetted open-source libs or established auth providers).
- [ ] Step 5: Apply Security Patches Quickly & Honor NIST Password Rules: automate CVE patching across servers/deps/dev machines; allow >=64-char Unicode passphrases and browser paste, ban arbitrary rotation and security-question hints; verify Postface check ('Have I protected the user? Would I use this myself?').

## Structural blueprint

```text
  [External Request]
         |
         v
  1. Minimal Surface   -> Parameterized queries, zero shell interp, no stack traces
  2. Least Privilege   -> Fine-grained scoped roles, drop root immediately
  3. Secure Defaults   -> Closed-by-default, private buckets, auth'd diagnostics
  4. Encrypted Secrets -> KMS/Env secrets (NEVER Git), vetted crypto/auth only
  5. Rapid Patching    -> Automated CVE scanning + fast rollout + Ethics check
```

## Gotchas & LLM anti-patterns

- Committing `.env`, API tokens, or private keys into version control—even in a 'private' repo.
- Relying on 'security through obscurity' ('nobody knows about this internal URL or staging bucket').
- Enforcing anti-NIST password rules (16-char max, blocking special chars or paste, forced 90-day rotation) that reduce entropy and push users to weak predictable passwords.
- Exposing helpful diagnostic 'test windows' or full stack traces on public endpoints without authentication.
- Deferring critical dependency/OS security patches because upgrading might break a minor feature.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Secret-scanning pre-commit/CI checks report zero credentials in VCS, dependency vulnerability scanners show zero unpatched critical CVEs, unauthenticated probes receive sanitized errors with zero stack traces, and IAM/DB roles pass least-privilege review.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

LLMs happily generate shell-interpolated commands, permissive `0.0.0.0`/`*` IAM policies, hardcoded fallback secrets, and obsolete regex password validators. Run this 5-point Pragmatic Security Gate on every AI-authored PR before merge.

## References

- Detailed reference: [references/chapter.md](references/chapter.md)
- Interactive chapter: https://software-engineering-brain.vercel.app/books/pragmatic-programmer#while-you-are-coding
- Interactive chapter: https://software-engineering-brain.vercel.app/books/pragmatic-programmer#pragmatic-projects
- Full book Markdown mirror: https://software-engineering-brain.vercel.app/books/pragmatic-programmer.md
