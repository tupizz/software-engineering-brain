# ART-09 · Making the internet faster: Shopify’s 90-day Storefront Renderer rewrite in Rust

> How a small Shopify team built a closed-loop AI agent factory—backed by 34,000+ declarative parity specs, compile-time pit-of-success architecture, and production traffic battle-testing—to rewrite millions of lines of Ruby into Rust serving 80 billion Black Friday requests with zero incidents.

- **Author / Organization:** Logan Martel · Shopify
- **Published:** 2026-12-08
- **Track:** AI-Native Software Engineering
- **Original Source:** https://shopify.engineering/rust
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/shopify-rust-storefront-renderer
- **Verification Proof:** 10/10 independent Q&A · Ledger 15/18 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** Shopify's Ruby Storefront Renderer (serving 5.5% of the web and >14% of US ecommerce) hit an architectural performance wall: even with a Rust Liquid VM inside Ruby, nearly half of CPU time was trapped crossing the Rust-to-Ruby FFI boundary and hitting Ruby's Global VM Lock, while over a third of request time waited on sequential IO. Yet rewriting millions of lines of 20-year-old Liquid-rendering code with ~140 dynamic endpoints in 90 days before Black Friday seemed impossible without risking silent Hyrum's Law regressions or flash-sale outages.
- **Target audience:** Staff and principal engineers, platform architects, SREs, and AI-native engineering leaders planning large-scale legacy rewrites, multi-agent coding factories, or pre-fork-to-async runtime migrations under extreme traffic.
- **Central argument:** A high-stakes rewrite with AI agents succeeds not by trusting code generation or raw test coverage, but by mapping every defect class to an engineering instrument across three pillars: (1) a sub-second local declarative spec contract fed by both AST-mined legacy tests and out-of-band production differential shadowing, (2) a compile-time 'pit of success' architecture (typed request stages, Rust traits, SSA LiquidVM, coalescing IO) that makes invalid agent code fail to compile, and (3) production-grade multi-threaded resiliency controls (binomial circuit breakers, Little's Law pressure autoscaling, TLA+ verification, 50M+ mirrored requests, and reversible Envoy session-pinned routing).
- **Progression:** The article diagnoses why Ruby's split-brain FFI/GVL architecture hit diminishing returns, defines byte-for-byte parity across 5 rendering layers and Hyrum's Law quirks, details the local Given-When-Then JSON spec format and Usenet-coordinated closed-loop agent factory (~20,000 PRs), explains the Rust LiquidVM and data-oriented IO architecture, rebuilds multi-threaded resiliency (binomial circuit breakers, slot/queue admission control, Little's Law pressure autoscaling), documents Envoy mirroring, TLA+ model checking, and staged cutover, and closes with Black Friday / Cyber Monday results (80B requests/day, ~350B in 5 days, zero incidents).

### How to Explain to Humans

Think of rebuilding a jet engine in 90 days while flying 5.5% of the internet. Shopify didn't ask AI agents to 'rewrite Ruby in Rust and hope.' First, they built a sub-second local lie detector (34,000+ JSON Given-When-Then specs mined from Ruby tests and live production diffs) plus a Usenet task board so parallel agents wouldn't step on each other. Second, they built a Rust architecture where wrong code literally wouldn't compile (typed request stages, Rust traits, automatic IO batching). Third, because replacing pre-fork Ruby workers with multi-threaded Rust pods breaks old safety limits, they engineered volume-invariant binomial circuit breakers and Little's Law autoscaling pressure, then rehearsed everything on 50M+ mirrored requests and TLA+ before moving real Black Friday traffic.

### How LLMs Should Operationalize This

Apply this blueprint to any high-stakes legacy rewrite or runtime migration with coding agents: (1) establish byte-for-byte parity via language-agnostic Given-When-Then JSON specs (AST-mined from legacy tests + distilled from out-of-band production diffs where old passes and new fails) with strict known_failure marks; (2) coordinate parallel agents via path-scoped task leases (Usenet pattern) and gate PRs with deterministic lints plus a small classifier LLM for judgment rules; (3) encode invariants in compile-time typed stages, explicit endpoint input structs, and coalescing IO clients; (4) when moving from pre-fork workers to multi-threaded pods, replace fixed-count circuit breakers with binomial statistical tests, cap per-tenant slots/queue with 503 shedding, and autoscale on Little's Law pressure counting refused arrivals; (5) validate via read-only Envoy mirroring, TLA+ models, failover drills, and session-pinned Strangler Fig cutover with a pre-tested kill-switch.

## Core Principles

- **Build the Closed-Loop Verification Factory Before Scaling Agents:** Rewriting a legacy system with AI agents requires turning real production behavior and legacy tests into sub-second local declarative specs with strict known_failure tracking—never relying on slow deploy-and-diff loops or upfront paper specs.
- **Architecture Creates a Pit of Success Before Code Is Written:** Lints and code reviews only catch agent mistakes after the fact; compile-time typed request stages ('parse, don't validate'), explicit input structs, trait boundaries, and centralized coalescing IO prevent entire defect classes upfront.
- **Explicitly Rebuild the Resiliency That Pre-Fork Workers Gave for Free:** Moving from multi-process pre-fork workers to a single multi-threaded process per pod invalidates fixed-count circuit breakers and implicit connection caps; replace them with volume-invariant statistical tests (binomial breakers), per-tenant slot/queue admission control, and Little's Law pressure autoscaling that counts shed traffic.
- **Match Every Failure Class to Its Verification Instrument:** Test coverage alone correlates poorly with fault detection; combine local parity specs for behavior, compiler types and lint/classifier checkers for code invariants, TLA+ for concurrent logic, and production mirroring plus failover drills for scale resiliency.

---

## 1. Breaking the Split-Brain Ruby/Rust Wall and Defining Byte-Exact Parity

- **Original heading:** Why rewrite? & Parity: the complexity of replacing Storefront
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-rust-storefront-renderer#why-unified-rust-rewrite

> **Plain idea:** Shopify's Ruby Storefront Renderer already ran a Rust Liquid VM inside Ruby, but every template read crossed the FFI boundary into Ruby's object model and Global VM Lock—burning nearly half of CPU like a fast car stuck between stop signs. Replacing it meant matching 20 years of undocumented Liquid quirks across ~140 endpoints byte-for-byte behind an Envoy Strangler Fig.

### Full Theory & Reasoning

Shopify's Storefront Renderer powers 5.5% of all websites and over 14% of US ecommerce, serving millions of online storefronts and billions of daily requests. The Ruby renderer was itself the result of a multi-year manual extraction from Shopify's Rails monolith dating back to 2019, globally deployed and heavily tuned—earlier in 2026, months of runtime work and out-of-band garbage-collector tuning had cut fleetwide latency by more than 20%, yet gains were flattening out. Even though the Liquid template VM was already written in Rust inside the Ruby process (with roots dating to `liquid-c` in 2014), every single value a template read from a shop object had to cross a foreign function interface (FFI) boundary from Rust back into Ruby. Nearly half of CPU time was trapped inside Ruby's object model and lock contention, spread thinly across the request lifecycle with no single remaining smoking gun.

Incremental Ruby optimizations could not overcome this split-brain boundary. YJIT could compile hot Ruby methods, but it could not remove the cost of frequent VM exits via generic dispatch over the C API, and Liquid's flexibility created a long tail of cold paths never executed often enough to JIT-compile. Adding threads could not scale throughput because Ruby's Global VM Lock (GVL, analogous to Python's GIL) permits only one thread to execute Ruby at a time. Worse, more than a third of remaining request time was spent waiting on data, and the hybrid Ruby/Rust runtime was poorly suited for concurrent IO. Porting one more slice to native code would merely shift the FFI boundary—only rewriting the entire renderer into one unified Rust runtime could eliminate it.

Yet replacing Storefront ran straight into two daunting realities: extreme dynamic surface area and Hyrum's Law. Far from being static cacheable pages, storefront responses personalize on buyer market and language, sign-in identity and product availability, cart contents, live exchange-rate currency, and whether the caller is a human or a shopping agent. The same codebase serves roughly 140 endpoints—including the GraphQL Storefront API, Theme JS endpoints, Search APIs, and the Universal Commerce Protocol for agents—while still supporting untouched Liquid pages from as far back as 2006. Rendering any single Liquid page involves five interacting layers: over 300 domain-specific Shopify objects, filters, and tags; the merchant's theme (Shopify's flagship Horizon theme alone exposes 555 drop-down settings in Admin); shop data and settings; the dynamic request; and raw Liquid semantics.

Under Hyrum's Law, 20 years of merchant themes mean someone depends on every observable byte of HTML, documented or not—including counterintuitive Liquid rules such as `{% if cart.item_count %}` evaluating truthy on an empty cart (`0`) because only `nil` and `false` count as falsy. Writing a specification upfront would only describe the renderer engineers *thought* they had, not real production behavior. Therefore, Shopify defined correctness operationally: rendering the exact same bytes as the Ruby renderer for the same request against the same state, rolled out incrementally via the Strangler Fig pattern at the Envoy routing layer (moving path by path and shop by shop in reversible steps). While Shopify already had open-source Liquid conformance tests with fuzzing and an out-of-band shadowing service called the Verifier, iterating through the Verifier alone failed: every guess required a >40-minute deploy and clustering a spiderweb of HTML diffs into grouped root causes for LLMs to further investigate, while still leaving most of the ~140 endpoints uncovered. A fast local verification loop covering all five layers became the prerequisite for everything that followed.

### Principle & Rule

- **Eliminate Split-Runtime Boundaries; Define Parity Against Reality:** Rewrite holistically only when cross-runtime FFI/lock overhead caps piecemeal optimization, and anchor correctness to byte-for-byte parity with the live legacy oracle behind a reversible Strangler Fig router. *(Porting components piecemeal across an FFI wall just relocates dispatch tax, while upfront human specs miss decades of undocumented Hyrum's Law dependencies.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Storefront Renderer serves 5.5% of all websites (>14% of US ecommerce), millions of storefronts, billions of daily requests, and 20 years of Liquid themes (in production since 2006).
- Prior Ruby optimizations (runtime improvements + out-of-band GC tuning) cut fleetwide latency by >20% earlier in the year, but returns flattened out; the Ruby renderer had been carved out of the Rails monolith starting in 2019, and the Rust Liquid VM dated back to `liquid-c` in 2014.
- Nearly half of CPU time was stuck in Ruby's object model and lock contention across the Rust->Ruby FFI boundary ('like a fast car stuck between stop signs'); YJIT could not eliminate generic C-API VM exits or Liquid's long tail of uncompiled paths; Ruby's GVL allowed only one Ruby thread; >1/3 of remaining request time waited on data.
- Codebase serves ~140 endpoints (GraphQL Storefront API, Theme JS, Search APIs, Universal Commerce Protocol for agents); 5 interacting rendering layers include >300 Shopify objects/filters/tags and Horizon theme's 555 Admin drop-down settings.
- Hyrum's Law quirk: `{% if cart.item_count %}` passes on an empty cart because only `nil` and `false` are falsy in Liquid.
- Strangler Fig applied at Envoy routing layer (path by path, shop by shop, undoable); Verifier-only iteration failed because each deploy took >40 minutes and required clustering a spiderweb of HTML diffs into grouped root causes for LLMs while leaving most of the ~140 endpoints uncovered.

**What we infer for engineering:**
- The FFI 'ping-pong' penalty is a general anti-pattern in hybrid native-extension architectures (Python/Rust, Ruby/Rust, Node/N-API): native acceleration only pays full dividends when the hot loop and its object graph reside in the same memory/runtime boundary.
- A >40-minute feedback cycle destroys agentic rewrite economics because autonomous agents rely on tight hypothesis-test loops; shrinking verification latency by 3+ orders of magnitude is the prerequisite to multiplying agent throughput.

*The diagnostic rubric below is an original decision checklist synthesizing Shopify's split-runtime criteria and Strangler Fig parity prerequisites.*

### Worked Example (Original Created Example): Rewrite Readiness Audit: FFI Wall & 5-Layer Parity Checklist

- **Scenario:** Your Python web service uses Rust PyO3 bindings for template evaluation, yet p50 latency remains flat after GC tuning because templates call back into Python ORM objects hundreds of times per request.
- **Implementation:** Profile CPU split across FFI/GIL/IO wait, inventory every endpoint and Hyrum's Law quirk, and place an Envoy Strangler Fig seam in front of both runtimes before writing the new renderer.

```text
REWRITE GO / NO-GO DIAGNOSTIC:
[1] Runtime Ceiling Check:
    - FFI + dynamic object model + GIL/GVL CPU share > 40%?
    - IO wait > 30% blocked by single-threaded/split-brain runtime?
    - Prior JIT/GC tuning returns flattening (<5% marginal gain)?
    -> If YES to all 3: piecemeal native porting only moves the FFI wall.

[2] Operational Correctness Contract:
    - Oracle   : Live legacy runtime (NOT hand-written design doc)
    - Criterion: Byte-identical response + side effects for same (req, DB state)
    - Cutover  : Envoy Strangler Fig (route + tenant + session-hash rules)
    - Gate     : Local verification loop MUST run in <1s (reject >40m deploy loops)
```

- **Outcome:** Establishes an objective engineering justification for a full unified-runtime rewrite while preventing a high-risk big-bang cutover or spec-from-memory disaster.

### How to Apply Step by Step

1. Profile the existing service to verify whether FFI boundary crossings, VM lock contention (GVL/GIL), and blocked IO represent a structural ceiling rather than a localized hotspot.
2. Catalog every endpoint, personalization input, and interacting layer (domain objects, templates, settings, dynamic request, language semantics) rather than modeling only the primary page route.
3. Define correctness explicitly against the running legacy oracle (byte-for-byte output + side effects on identical state) to automatically absorb Hyrum's Law quirks.
4. Deploy a reversible Strangler Fig proxy (such as Envoy) capable of routing by path, tenant, and session hash before migrating a single production user.

- **Where to use:** Mature, performance-bound dynamic applications hitting FFI/GVL ceilings where decades of implicit client dependencies make specification-from-scratch impossible.
- **When NOT to use:** Systems with obvious unoptimized SQL queries, missing caches, or localized hotspots where targeted profiling fixes latency in days without rewriting the runtime.
- **Verification check:** Confirm flamegraphs attribute >40% CPU to runtime/FFI/lock overhead with no single remaining smoking gun, and confirm Envoy can shift and revert a synthetic tenant route in seconds.

### Trade-Offs

- **Unified full-runtime rewrite vs. porting one more hotspot over FFI?** Piecemeal native extensions minimize upfront risk, but once FFI crossings dominate CPU across hundreds of domain objects, every new port merely shifts the stop-sign boundary without unlocking concurrent IO or eliminating the GVL.
- **Byte-for-byte legacy parity vs. 'clean up quirks during the rewrite'?** Cleaning up legacy quirks feels cleaner architecturally, but under Hyrum's Law across 20 years of customer code it breaks production silently and makes automated differential verification impossible.

### Common Mistakes & Anti-Patterns

- Designing a rewrite specification from engineers' mental model instead of recording actual legacy behavior, guaranteeing Hyrum's Law regressions on launch.
- Relying on slow deploy-and-shadow cycles (>40 minutes per guess) as the inner development loop for AI coding agents.

### Knowledge Connections

- **[updates] arch-hard-parts** (architectural-decomposition): Demonstrates how Envoy Strangler Fig routing turns a full-runtime rewrite into reversible path-by-path and shop-by-shop increments rather than a big-bang cutover.
- **[confirms] legacy-code** (characterization-tests): Confirms Feathers' characterization-test philosophy at web scale: true behavior is defined by what the running legacy system actually outputs, quirks and all.

---

## 2. Local-First Declarative JSON Specs, Prism AST Mining, and Strict Known Failures

- **Original heading:** The specs: a shared JSON contract for rendering Storefronts
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-rust-storefront-renderer#local-json-spec-contract

> **Plain idea:** To replace a 40-minute deploy loop with sub-second local feedback, Shopify created a language-agnostic Given-When-Then JSON spec format covering DB patches, HTTP assertions, and side effects—mining half the suite from Ruby tests via Prism ASTs and enforcing strict `known_failure` marks so every PR permanently burns down the backlog.

### Full Theory & Reasoning

During the final weeks of summer, before unleashing agents on the Rust codebase, the team built the contract that would judge every renderer change: a language-agnostic, declarative JSON format describing end-to-end requests and responses, a local runner, and an initial set of saved examples. Each spec follows a Given-When-Then structure running against a fixed baseline of database rows, carrying only the delta rows it adds or mutates as a compact `patch`. When its `steps` send the HTTP request, each of its `checks` must hold against the response. For example, a migrated Ruby money test models a buyer in Sweden opening a product page (`?country=SE`) on a Canadian-dollar shop, asserting conversion of 100.00 CAD to `714,00 SEK` (explicitly preserving the European comma decimal separator). Beyond response bytes, specs also declare observable side `effects`, including timing metrics, tracking events, expected log lines, outbound service calls, and cache or database writes.

Rather than hand-writing thousands of specs, Shopify mined roughly half of its entire spec library directly from Ruby's existing integration tests. They parsed the syntax tree of every Ruby test with Prism, translated each assertion into a declarative check retaining auditable provenance (the exact Ruby source file and line number), executed each test against an unchanged Ruby renderer to capture full request inputs and database state requirements, and then used AI agents to minimize the test set—and fold in white-box assertions—to the smallest corpus offering comparable coverage. Because the JSON spec is completely decoupled from Ruby, the exact same file can judge Ruby, Rust, or any future implementation behind a thin adapter.

For every spec JSON file, Shopify's build pipeline automatically generates a Rust test that loads the spec's database patch into a local database and drives the request through the exact same service layers used in production. This collapsed the verification cycle from a >40-minute deploy through the Verifier to a fraction of a second on a developer's laptop (or agent container). Crucially, the runner implements `known_failure` with the exact semantics of pytest's strict expected failure (`xfail(strict=True)`): any spec the Rust renderer cannot yet pass carries a `known_failure` mark, and if a marked spec starts passing, the test run fails. Agents are therefore forced to strip the `known_failure` mark in the same PR that implements the behavior—guaranteeing zero silent drift between backlog accounting and real parity. Starting Week 1 with just a skeleton that loaded data and rendered basic JSON—12 weeks before Black Friday—the Rust renderer passed its first 20 specs on Day 1, including imported tests such as pagination specs.

### Principle & Rule

- **Compile Legacy Tests into Language-Agnostic, Strict-Xfail Local Contracts:** Represent cross-language rewrite requirements as declarative Given-When-Then JSON contracts asserting both responses and side effects locally in milliseconds, and fail CI whenever a `known_failure` spec unexpectedly passes. *(Sub-second local adapters decouple verification from the legacy runtime, provenance links preserve debugging context, and strict `known_failure` keeps the agent backlog honest and monotonic.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Each spec is a language-agnostic, declarative JSON Given-When-Then description running against a fixed baseline of DB rows plus a `patch` of added/changed rows, `steps`, `checks`, and side `effects` (timing metrics, tracking events, expected log lines, outbound service calls, cache/DB writes).
- Concrete example: Ruby money test of a buyer in Sweden (`?country=SE`) on a Canadian-dollar shop displaying `714,00 SEK` (with comma) for a 100.00 CAD price, plus timing metric side effect; also cites an imported pagination spec.
- About half of the spec library was imported by parsing Ruby integration tests with Prism, keeping each check's Ruby file and line provenance, running against unchanged Ruby to record request/state, and using agents to reduce tests and fold in white-box assertions.
- Build pipeline generates a Rust test per spec running against a local DB through production service layers in a fraction of a second (down from >40-minute deploys).
- Strict `known_failure` behaves like pytest strict expected failure: a marked spec that begins passing fails the run, requiring mark removal in the same change.
- Week 1 started 12 weeks before Black Friday with a basic Rust skeleton; Day 1 passed the first 20 specs.

**What we infer for engineering:**
- Recording database state as a small patch over a fixed baseline solves fixture bloat and makes thousands of integration specs fast to boot in parallel local databases.
- Strict `known_failure` also acts as an unintentional-fix detector: if an agent solves Spec A and accidentally makes Spec B pass, CI immediately reveals the coupled behavior so both specs are locked in against future regression.

*The Given-When-Then JSON spec schema below is an original illustrative blueprint modeling Shopify's described `patch`/`steps`/`checks`/`effects`, provenance metadata, and `known_failure` contract for the Sweden/CAD scenario.*

### Worked Example (Original Created Example): Declarative Given-When-Then Parity Spec with Provenance & Side Effects

- **Scenario:** You are porting a legacy Ruby/Rails currency-formatting test into a shared contract that both the legacy app and the new Rust service must pass locally in under 100 ms.
- **Implementation:** Store only the minimal DB delta over a fixed seed baseline, list HTTP steps, attach Ruby file/line provenance to each check, capture observable side effects, and gate migration progress with strict `known_failure`.

```text
{
  "id": "money_conversion_sweden_cad_to_sek",
  "known_failure": true,
  "given": {
    "baseline": "default_shop_v1",
    "patch": {
      "shops": [{ "id": 1, "currency": "CAD" }],
      "products": [{ "id": 42, "handle": "mug", "price_cents": 10000 }],
      "fx_rates": [{ "from": "CAD", "to": "SEK", "rate": 7.14 }]
    }
  },
  "when": {
    "steps": [{ "method": "GET", "path": "/products/mug?country=SE" }]
  },
  "then": {
    "checks": [
      {
        "type": "body_contains",
        "expected": "714,00 SEK",
        "provenance": "test/integration/money_test.rb:148"
      }
    ],
    "effects": [
      { "type": "metric", "name": "storefront.render.duration_ms", "present": true },
      { "type": "io_round_trips", "max": 2 }
    ]
  }
}
```

- **Outcome:** Both legacy and target runtimes execute the same JSON contract locally in milliseconds; once Rust implements localized SEK formatting, CI forces removing `known_failure: true` in that exact PR.

### How to Apply Step by Step

1. Design a declarative, language-agnostic JSON spec format with Given (DB patch over a fixed baseline), When (request steps), and Then (response checks + side effects like logs, metrics, outbound calls, and cache/DB writes).
2. Parse legacy integration tests via AST (e.g., Prism for Ruby) to extract assertions with file/line provenance, execute them against the untouched legacy app to record exact request and DB deltas, and shrink redundant tests.
3. Generate native local tests in the target language running through real production service layers against a local database so every check finishes in <1 second.
4. Enforce strict `known_failure` (strict xfail) in the test runner so passing a marked spec fails the build until the mark is removed in the implementing PR.

- **Where to use:** Cross-language service rewrites, API migrations, and multi-endpoint applications where behavioral parity includes both response payloads and operational side effects.
- **When NOT to use:** Greenfield products with no legacy oracle to mine or simple pure-function libraries where standard unit and property-based tests already run in milliseconds.
- **Verification check:** Verify that the exact same JSON spec passes against the legacy adapter, fails cleanly when unmarked on the unimplemented target, and fails CI if marked `known_failure` after the target starts passing.

### Trade-Offs

- **Declarative language-agnostic JSON specs vs. porting Ruby tests directly to Rust?** JSON contracts require building an upfront runner and two adapters, but let the exact same file verify both Ruby and Rust—eliminating translation bugs where an agent misports the test itself.
- **Patch over fixed DB baseline vs. full standalone database dump per spec?** Patches keep 34,000+ specs readable and fast to instantiate locally, at the cost of requiring discipline whenever the shared baseline schema evolves.

### Common Mistakes & Anti-Patterns

- Asserting only HTTP response bodies while ignoring side effects (metrics, tracking events, log lines, cache/DB writes, outbound service calls), causing silent observability or downstream regressions.
- Allowing soft/non-strict `known_failure` marks that stay ignored even after tests pass, turning the parity tracker into stale fiction.

### Knowledge Connections

- **[updates] legacy-code** (characterization-tests): Automates Feathers' manual characterization testing via Prism AST extraction, live legacy state recording, and declarative cross-runtime JSON specs.
- **[extends] anthropic-parallel-c-compiler** (verifier-and-llm-ergonomics): Both ART-01 and ART-09 prove that sub-second, deterministic local verifiers—not smarter prompts—are the real velocity multiplier for autonomous agent fleets.

---

## 3. The Closed-Loop Agent Factory: Out-of-Band Discovery, Usenet Coordination, and Two-Phase Code Checking

- **Original heading:** The factory: a fleet of agents shipping the rewrite
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-rust-storefront-renderer#closed-loop-agent-factory

> **Plain idea:** Shopify closed the loop by combining two concurrent streams: agents burning down `known_failure` specs locally while an out-of-band Verifier mined live production diffs into new specs (keeping only cases passing in Ruby and failing in Rust). Parallel agents avoided collisions via a shared Usenet-style task board with expiring claims, and a two-phase lint + small-classifier checker stopped green-but-wrong code.

### Full Theory & Reasoning

Once the local JSON spec contract existed, Shopify turned the rewrite into a closed-loop software factory with two decoupled loops feeding the same backlog. In the inner implementation loop, a failing spec entered the queue marked `known_failure`; an agent picked it up, implemented the missing Rust behavior until the spec passed locally, removed the `known_failure` mark, and opened a pull request where CI ran every already-passing spec and an independent agent reviewed the diff. In the outer discovery loop, the Verifier's differential testing pipeline—initially part of the main loop before being moved out of band—analyzed behavioral differences from deployed Rust builds against production traffic and distilled them directly into the shared JSON spec format. Crucially, Shopify filtered out noise by keeping only candidate specs that passed locally in Ruby and failed in Rust. Roughly half of the final 34,000+ spec library came from Prism-mined Ruby tests, and the other half arrived through this out-of-band production discovery loop (a pattern Shopify notes Anthropic's engineers independently converged on when migrating their Messages API to Rust).

Running a fleet of agents concurrently across machines introduced a coordination hazard: multiple agents editing overlapping files or racing on the same spec. In Week 3, Shopify solved this with a minimal, plain shared message board across machines named **Usenet** (inspired by classic newsgroups). Each task took the form of a post naming the specs it intended to close and the file paths it expected to modify. Before touching any file, an agent read the board, checked which live posts overlapped its target paths, and claimed an uncontested task. To handle crashed or stalled workers without permanent deadlocks, each claim automatically lapsed unless its owning agent kept posting heartbeats/updates.

Even when all specs turned green, agents could still submit structurally wrong code—for instance, repeatedly re-implementing small Ruby helper routines that already existed inside shared Rust utilities. Shopify addressed this with a multi-phase **code checker**: first, deterministic lints analyzed each diff for mechanical violations; second, a small classifier model answered targeted yes-or-no judgment questions (such as whether the diff failed to reuse an existing shared utility). With the factory humming, human engineering focus shifted away from typing boilerplate toward sharpening guardrails, owning high-risk trade-offs, and designing architecture, infrastructure, and resiliency. By Week 5, the team was merging hundreds of pull requests daily—with median PR merge latency around one hour despite a merge queue—reaching nearly 20,000 merged PRs and an average of 1.4 million lines changed per week by Black Friday.

### Principle & Rule

- **Decouple Discovery From Implementation; Coordinate by File Path Leases:** Run production diff mining out-of-band into a filtered failing-spec queue, coordinate parallel agents via expiring file-path claims, and pair deterministic lints with a small binary classifier LLM to block green-but-wrong diffs. *(Separating slow production discovery from sub-second local fixes maximizes throughput, expiring path claims prevent merge thrashing and deadlocks, and fast yes/no classifiers catch semantic duplication cheaply.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Inner loop: agent picks a `known_failure` spec, implements behavior until passing locally, removes `known_failure`, opens PR where every already-passing spec runs in CI, and gets an independent agent review.
- Out-of-band discovery: Verifier differential pipeline (moved out of band after starting inline) distilled production differences into JSON specs; kept ONLY candidates that passed locally in Ruby and failed in Rust (accounting for the other ~half of the spec library).
- Week 3 Usenet board: plain message board shared across machines where each post names the specs to close and expected file paths; agents check live path overlap before editing, and claims lapse unless the agent keeps posting.
- Multi-phase code checker: deterministic lints over each diff + a small classifier model answering yes/no judgment questions (e.g., whether to reuse shared utilities instead of re-implementing Ruby routines).
- Humans shifted to improving guardrails, owning tradeoffs on riskiest changes, and deciding architecture, infrastructure, and resiliency.
- By Week 5: merging hundreds of PRs daily with ~1 hour median time to merge despite a merge queue; by Black Friday: nearly 20,000 PRs merged averaging 1.4 million lines changed/week.

**What we infer for engineering:**
- Filtering production-mined specs by 'passes in Ruby AND fails in Rust' is critical because production shadowing inevitably captures flaky timing, non-deterministic external calls, or state skew that would otherwise poison the agent queue with unfixable specs.
- Using a small specialized binary classifier for yes/no PR checks keeps merge-queue latency low (~1 hour even at hundreds of PRs/day) compared to running full frontier models on every rubric rule.

*The Usenet lease entry and two-phase PR checker workflow below are original creations illustrating Shopify's Week 3 coordination board and lint + binary-classifier gate.*

### Worked Example (Original Created Example): Usenet Path-Lease Post + Two-Phase Diff Checker Pipeline

- **Scenario:** Thirty coding agents are pulling from a 5,000-spec backlog across multiple machines, causing frequent merge conflicts in `src/liquid/filters/` and duplicated currency helpers.
- **Implementation:** Require every agent to check and post a path-scoped lease with a 20-minute TTL on a shared Usenet board before editing, and gate every PR with fast deterministic lints followed by targeted yes/no classifier prompts.

```text
# 1. Usenet Shared Board Entry (expires if heartbeat > 20m old)
{
  "agent_id": "worker-14",
  "specs": ["money_conversion_sweden_cad_to_sek", "money_zero_decimals_jpy"],
  "paths": ["src/liquid/filters/money.rs", "src/currency/format.rs"],
  "heartbeat_utc": "2026-10-12T14:22:00Z",
  "ttl_seconds": 1200
}

# 2. Multi-Phase PR Code Checker (Merge Queue Gate)
PHASE 1 [Deterministic Lints - <2s]:
  - Reject sequential `.await` calls on independent IO reads
  - Reject `known_failure` still present on passing spec
  - Enforce formatting / clippy / forbidden unsafe blocks

PHASE 2 [Small Classifier Model - Yes/No Questions]:
  - Q1: "Does this diff re-implement a helper already in `src/shared/`? (YES/NO)"
  - Q2: "Does this diff bypass typed request stages to read raw headers? (YES/NO)"
  -> Any YES blocks merge with pinpoint feedback for the author agent.
```

- **Outcome:** Eliminates path collisions across distributed workers, auto-recovers abandoned tasks via TTL expiry, and catches semantic helper duplication before human review.

### How to Apply Step by Step

1. Decouple slow production diff discovery (out-of-band shadowing) from the fast local agent implementation loop, admitting only diffs that deterministically pass on the legacy oracle and fail on the new target.
2. Stand up a lightweight shared task board (Usenet pattern) where agents publish target specs, expected file paths, and periodic heartbeats with automatic lease expiration.
3. Add a two-phase PR checker: deterministic static lints for structural rules plus a small yes/no classifier model for recurring judgment calls (like utility reuse).
4. Pair every implementing agent PR with an independent agent reviewer and a full-regression CI merge queue so humans focus on guardrails, architecture, and high-risk trade-offs.

- **Where to use:** Multi-agent fleets merging dozens to hundreds of PRs per day against a shared monorepo or rewrite codebase.
- **When NOT to use:** Single-agent or 2-person experiments where ordinary git branches and direct human review carry lower overhead than a merge queue and classifier pipeline.
- **Verification check:** Confirm that an agent skips claiming a task whose paths overlap an active lease, that a lapsed lease becomes claimable after TTL expiry, and that a planted duplicate helper triggers a classifier block in CI.

### Trade-Offs

- **Out-of-band diff discovery vs. inline deploy-and-diff inside the agent loop?** Moving discovery out of band breaks strict lockstep between deploy and fix, but unblocks sub-second local agent throughput while still feeding every genuine production discrepancy back into the spec queue.
- **Small yes/no classifier LLM vs. complex custom AST lints for judgment rules?** Deterministic lints belong on exact syntax rules (like sequential awaits), whereas a small binary classifier catches fuzzy semantic anti-patterns (like re-implementing shared utilities) in hours rather than weeks of custom AST engineering, at a minor false-positive risk.

### Common Mistakes & Anti-Patterns

- Feeding raw, unvalidated production diffs straight into an agent backlog without verifying that they reproduce locally (pass in legacy, fail in target).
- Coordinating parallel agents with non-expiring locks or no path-overlap visibility, causing either stalled queues from crashed workers or constant merge-queue rebases.

### Knowledge Connections

- **[extends] anthropic-parallel-c-compiler** (decentralized-git-parallelism): Evolves Carlini's bare-git `current_tasks/` lock files into a cross-machine Usenet board declaring expected file paths with automatic lease expiration for hundreds of daily PRs.
- **[confirms] google-sashiko-agentic-code-review** (benchmark-driven-lessons-and-trust-layer): Confirms that coding agents should be paired with independent agent reviewers and multi-phase automated checkers rather than trusting self-reviewed green diffs.

---

## 4. Pit-of-Success Architecture: SSA LiquidVM, Typed Request Stages, and Coalesced IO

- **Original heading:** LiquidVM & Data-oriented request architecture
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-rust-storefront-renderer#pit-of-success-architecture

> **Plain idea:** Guardrails only fire after agents write bad code; Shopify engineered a Rust architecture that makes wrong code fail to compile and makes fast data loading automatic—unifying Liquid objects behind Rust traits, compiling templates to SSA with loop vectorization, passing data through typed stages ('parse, don't validate'), and coalescing same-request DB reads into multi-statement batches.

### Full Theory & Reasoning

Lints, classifiers, and reviews catch mistakes only *after* code is written. Shopify deliberately designed its Rust architecture as a **pit of success** that guided agents onto the correct, fast path upfront and made entire classes of bugs unrepresentable at compile time. At the template layer (**LiquidVM**), migrating Shopify objects such as `cart` or `product` piecemeal from Ruby to Rust had previously yielded diminishing returns. After the rewrite, every Liquid object sits behind a Rust `trait`, replacing cross-runtime Ruby FFI dispatches with simple in-VM state lookups. Before execution, LiquidVM's compiler lowers each parsed template into **Static Single Assignment (SSA) form**—a graph of basic blocks where every value is assigned exactly once—and runs **six optimization passes**. On a template loop containing a constant false branch (`{% if 3 > 5 %}SALE {% endif %}`) and `{{ product.title | downcase }}`, dead-branch removal combines with **loop vectorization** across iterations to eliminate classic N+1 database lookups and batch reads alongside other lookups for the same handle with zero VM exits.

At the HTTP layer, Shopify applied **data-oriented design** and the **'parse, don't validate'** principle: data flows unidirectionally through explicitly typed pipeline stages rather than mutating a global bag of untyped values. Any code that asks for `shop` before the stage that resolves it simply **fails to compile**. Furthermore, each of the ~140 endpoints declares the exact inputs it needs as a typed Rust `struct` and receives nothing else. Contrast this with Ruby's single shared request object, where any endpoint could silently read any HTTP header—forcing engineers to hand-maintain fragile lists of which inputs determined whether a rendered page could be cached or reused.

For database reads, every query leaves the renderer through **one centralized IO client** that automatically batches beneath every call site, modeled on GraphQL's DataLoader pattern. The first read opens a batch and yields to the async scheduler; concurrent reads from the **same request targeting the same replica** are coalesced and dispatched together as a single **multi-statement call** (for example, collapsing **six statements into two round trips** with zero mixing across distinct requests). Asynchronously, the data loader also **preemptively reuses query plans** recorded from similar page renders to batch-load data early in the request, and shares values reused across independent template sections that know nothing about each other. Because two independent reads cannot share a batch if an agent carelessly awaits the first before initiating the second, Shopify closed the last loophole with two automated defenses: a **code-checker rule blocking sequential awaits** on independent reads, and **parity specs explicitly asserting exact IO round-trip counts** to block performance regressions.

### Principle & Rule

- **Encode Request Invariants in Types and Make IO Batching the Default:** Replace untyped request bags with unidirectional typed stages and explicit per-endpoint input structs, funnel all reads through a single request-scoped coalescing IO client, and enforce concurrency with lints and round-trip assertions. *(AI agents excel when the compiler rejects ordering/cache-key mistakes instantly and the runtime automatically coalesces and preloads queries without manual optimization at every call site.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Liquid objects (`cart`, `product`, etc.) moved behind Rust `trait`s for simple state lookups inside LiquidVM with zero Ruby exits.
- LiquidVM compiler lowers parsed templates to SSA form (basic-block graph where every value is assigned once) and runs six optimization passes; concrete example `{% for product in products %}{% if 3 > 5 %}SALE {% endif %}<li>{{ product.title | downcase }}</li>{% endfor %}` demonstrates dead-branch elimination plus loop vectorization avoiding N+1 DB lookups and batching same-handle lookups.
- Data-oriented request flow passes data unidirectionally through typed stages ('parse, don't validate'); asking for `shop` before its resolving stage fails to compile; each endpoint declares required inputs as a `struct` and receives nothing else (eliminating Ruby's shared request object and manual cache-reuse input lists).
- One IO client batches under every call site (akin to GraphQL): first read opens a batch and yields to scheduler; same-request/same-replica reads coalesce into multi-statement calls (e.g., 6 statements into 2 round trips, no mixing between requests).
- Data loader preemptively reuses plans recorded from similar renders early in the request and shares values reused across template sections.
- A code-checker rule blocks sequential awaiting of independent reads (which breaks batching), and many specs assert IO round-trip counts.

**What we infer for engineering:**
- Declaring per-endpoint input structs automatically derives sound HTTP/edge cache keys—eliminating an entire class of cache-poisoning and cache-miss bugs that plague dynamic web apps.
- Request-scoped coalescing with strict non-mixing across requests preserves multi-tenant data isolation and deterministic tail latency, avoiding the head-of-line blocking that cross-request micro-batching can introduce.

*The Rust typed-stage pipeline and `tokio::join!` coalescing IO example below is an original creation illustrating Shopify's 'parse, don't validate' request stages and sequential-await prevention.*

### Worked Example (Original Created Example): Typed Request Stages + Coalesced Multi-Statement IO in Rust

- **Scenario:** An autonomous agent needs to implement a new storefront endpoint without accidentally reading unparsed headers, accessing `shop` before resolution, or introducing N+1 sequential DB round trips.
- **Implementation:** Model stage progression via distinct Rust structs (`RawRequest -> ResolvedShop -> ProductEndpointInput`) and join independent reads concurrently so the request-scoped IO client coalesces them into a single replica batch.

```text
// Stage 1 -> Stage 2 -> Endpoint Input (Parse, Don't Validate)
struct ResolvedShop { shop_id: ShopId, currency: Currency }

// Endpoint receives ONLY its declared inputs -> exact cache-key provenance
struct ProductPageInput {
    shop: ResolvedShop,
    country: CountryCode,
    handle: ProductHandle,
}

async fn render_product(io: &RequestIoClient, input: ProductPageInput) -> Html {
    // GOOD: concurrent futures yield to scheduler -> coalesced into 1 multi-statement RT
    let (product, fx_rate, theme) = tokio::join!(
        io.load_product(input.shop.shop_id, &input.handle),
        io.load_fx_rate(input.shop.currency, input.country),
        io.load_theme(input.shop.shop_id),
    );
    // BAD (blocked by code checker + IO round-trip spec):
    // let product = io.load_product(...).await;
    // let fx_rate = io.load_fx_rate(...).await; // breaks batching!
    render_liquid_vm(&theme, &product, fx_rate)
}
```

- **Outcome:** Any agent attempting to read `shop` prematurely or pull an undeclared header gets an instant compiler error; sequential awaits fail the static checker and round-trip spec.

### How to Apply Step by Step

1. Refactor request middleware from mutating a shared untyped context bag into unidirectional typed stages where each stage produces a new strongly typed struct.
2. Require every endpoint handler to declare its exact input struct (eliminating ambient header/cookie reads) and derive cache-vary keys directly from that struct.
3. Route all replica reads through one request-scoped coalescing IO client that yields on first read and flushes same-replica queries as multi-statement batches without cross-request mixing.
4. Add a static lint blocking sequential `.await` calls on independent IO futures, and assert maximum IO round-trip counts inside end-to-end parity specs.

- **Where to use:** High-fanout web renderers, GraphQL/BFF aggregators, and agent-built services where compile-time guardrails and automatic query batching protect both correctness and latency.
- **When NOT to use:** Tiny CRUD endpoints executing a single primary-key lookup where an async coalescing scheduler and preemptive query-plan cache add complexity without reducing round trips.
- **Verification check:** Confirm that referencing an unresolved stage field fails compilation, and verify in local specs that 6 independent reads to the same replica execute in <=2 database round trips.

### Trade-Offs

- **Compile-time typed request stages vs. flexible dynamic request context?** Typed stages require explicit plumbing whenever a new input is needed by an endpoint, but eliminate hidden header dependencies, make cache keys provably complete, and steer AI agents mechanically.
- **Preemptive query-plan reuse vs. strictly on-demand template loading?** Preemptive plan reuse hides IO latency by firing batches early before template evaluation hits each section, at the minor cost of occasionally over-fetching when a page's dynamic branch diverges from similar historical renders.

### Common Mistakes & Anti-Patterns

- Leaving an untyped global request object in a rewrite, allowing agents to silently read headers/cookies and break cacheability invariants.
- Relying on an automatic IO batcher without linting against sequential `.await` calls—which silently serializes batches back into N+1 round trips.

### Knowledge Connections

- **[confirms] philosophy-design** (define-errors-out-of-existence): Realizes Ousterhout's principle via Rust's type system: requesting an unresolved shop or an undeclared header is not a runtime error to catch—it is unrepresentable.
- **[extends] philosophy-design** (designing-for-performance): Extends clean critical-path performance design with SSA template compilation, loop vectorization, request-scoped multi-statement IO coalescing, and spec-enforced round-trip budgets.

---

## 5. Rebuilding Worker Safety in Multi-Threaded Rust: Binomial Breakers & Little's Law Pressure

- **Original heading:** Scale and resiliency: Circuit breakers & Admission Control
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-rust-storefront-renderer#multi-threaded-resiliency-and-control

> **Plain idea:** Ruby's pre-fork workers gave concurrency caps and per-worker Semian circuit breakers for free; moving to one multi-threaded Rust process per Kubernetes pod broke those rules. Shopify replaced fixed-count breakers with a volume-invariant binomial statistical test, added slot+queue admission control with per-shop caps and 503 load shedding, and drove Kubernetes autoscaling with a Little's Law `pressure` signal that counts refused traffic.

### Full Theory & Reasoning

While AI agents closed the behavioral parity gap spec by spec, Shopify engineers ran a parallel infrastructure track that ramped sharply in the week parity work peaked. The root engineering challenge was a concurrency paradigm shift: every Ruby Kubernetes pod ran many **pre-fork worker processes**, each rendering only one page at a time. That architecture implicitly capped database connection concurrency, isolated worker failures, and calibrated per-worker resiliency rules. In contrast, the Rust renderer runs as **one multi-threaded process per Kubernetes pod** serving many requests concurrently—meaning every safety rule tuned to a single-request worker stopped working.

Circuit breakers illustrated this immediately. In Ruby, every worker maintained a per-database-shard breaker via **Semian** (Shopify's open-source resiliency library) that tripped after a fixed count of errors within a window. Copying that window-tracking rule verbatim into Rust failed because one multi-threaded Rust process handles the traffic of many former Ruby workers, so fixed error counts trip prematurely at high volume or too late at low volume. Shopify replaced the fixed count with a **one-sided binomial test** per database shard (shared across all requests in the process), alongside a **memory watchdog** rotating pods as needed. The breaker opens when observing `k` failures among the `n` most recent requests would be statistically improbable at confidence `γ` if the shard's true failure share sat at or below a healthy ceiling `c`: `∑_{i=k}^{n} binom(n, i) * c^i * (1 - c)^(n - i) <= 1 - γ`. Before allowing the new binomial breaker to reject real traffic, Shopify ran it in **shadow mode** beside the old breaker in production until confident in its behavior at scale.

To replace the connection-concurrency cap Ruby workers provided automatically, Rust introduced explicit **admission control**: a fixed number of concurrency slots `C` fronted by a short queue. The queue length establishes a strict upper bound before worst-case **load shedding with HTTP 503**. To contain noisy neighbors during flash sales, any individual shop can occupy at most a **fixed share of active slots and queue positions**. Rather than replicating Ruby's per-shard bulkheads, Shopify moved to a **bounded connection pool** where any wait timeout counts as a failure toward that shard's binomial circuit breaker.

Finally, traditional CPU-only or utilization-only autoscaling breaks under admission control because a saturated pod shedding 503s caps its own busy slots and looks deceptively 'busy at 100%' rather than 'overloaded by 5x'. Shopify engineered a `pressure` signal grounded in **Little's Law** measuring requested work as a multiple of capacity: `pressure = max(CPU, (λ · S) / C)`, where `λ` is the arrival rate of renders, `S` is the mean time a render holds a slot, and `C` is total slots. Rewritten operationally as `(λ · S) / C = (busy slots / C) × (arrivals / admissions)`, the second ratio equals `1` when every arrival is admitted—but as soon as admission control refuses requests, `arrivals / admissions` grows proportionally above `1` because **refused requests still count toward pressure**. The Kubernetes autoscaler resizes each pod pool rapidly based on the pool's average pressure.

### Principle & Rule

- **Use Volume-Invariant Breakers and Load-Shed-Aware Pressure Scaling:** When consolidating pre-fork workers into multi-threaded processes, replace fixed error counts with statistical binomial shard breakers, enforce per-tenant slot/queue caps with 503 shedding, and include refused requests in Little's Law autoscaling pressure. *(Statistical failure-rate tests adapt smoothly from 10 to 100,000 req/s, per-tenant caps isolate flash-sale spikes, and counting refused arrivals keeps autoscaling proportional to true demand during overload.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Infrastructure work took off in the week parity work peaked; Ruby pods used pre-fork multi-process workers (1 page each), whereas Rust runs one multi-threaded process per Kubernetes pod serving many concurrent requests.
- Ruby workers kept per-shard circuit breakers via Semian (open-source) opening after a fixed error count; copying that rule verbatim failed in multi-threaded Rust.
- Replaced with a per-shard shared one-sided binomial test: `∑_{i=k}^{n} binom(n, i) c^i (1 - c)^(n - i) <= 1 - γ` (opens when `k` failures in `n` recent requests are improbable at confidence `γ` given ceiling `c`), validated in shadow mode before gating; paired with a memory watchdog rotating pods.
- Admission control uses fixed slots `C` behind a short queue bounding worst-case load before 503 shedding; individual shops are capped at a fixed share of occupied slots and queue positions to limit noisy neighbors.
- Replaced Ruby per-shard bulkheads with a bounded connection pool where wait timeouts count toward the shard's binomial circuit breaker.
- Autoscaler `pressure` from Little's Law: `pressure = max(CPU, (λ · S) / C)` = `max(CPU, (busy slots / C) × (arrivals / admissions))`; requests refused by admission still count toward pressure, and Kubernetes scales each pool on average pressure.

**What we infer for engineering:**
- Because the binomial upper-tail p-value depends only on `(n, k, c, γ)`, precomputing lookup thresholds `k_min(n)` for small ring buffers makes evaluating the breaker O(1) per request on the hot path.
- Feeding connection-pool wait timeouts directly into the shard's binomial breaker prevents slow/grey-failing shards (high latency without hard TCP resets) from silently tying up all slots across every tenant.

*The Rust binomial-breaker threshold check and Little's Law pressure calculation below are original implementations directly encoding the exact formulas published in Shopify's post.*

### Worked Example (Original Created Example): Binomial Shard Breaker + Little's Law Load-Shed Pressure Calculator

- **Scenario:** A multi-threaded Rust pod with `C = 64` slots faces both a grey-failing database shard (pool wait timeouts rising) and a sudden 4x arrival burst where admission control begins shedding 503s.
- **Implementation:** Evaluate the exact one-sided binomial upper tail against ceiling `c` and confidence `gamma` on every shard error/timeout, and publish `pressure = max(cpu, (busy / C) * (arrivals / admissions))` every metrics interval.

```text
// 1. One-sided binomial breaker: open iff P(X >= k | n, c) <= 1 - gamma
fn should_open_breaker(n: u32, k: u32, ceiling_c: f64, gamma: f64) -> bool {
    if k == 0 || n == 0 { return false; }
    let mut tail_prob = 0.0;
    for i in k..=n {
        tail_prob += binom_pmf(n, i, ceiling_c);
    }
    tail_prob <= (1.0 - gamma)
}

// 2. Little's Law autoscaler pressure (counts refused 503 arrivals!)
fn compute_pressure(cpu_util: f64, busy_slots: f64, total_slots: f64,
                    arrivals: f64, admissions: f64) -> f64 {
    let slot_util = busy_slots / total_slots;
    let demand_ratio = if admissions > 0.0 { arrivals / admissions } else { arrivals.max(1.0) };
    cpu_util.max(slot_util * demand_ratio)
}
// Example: 64/64 busy slots, 200 arrivals, 50 admissions -> pressure = 1.0 * 4.0 = 4.0x!
```

- **Outcome:** High-volume pods stop false-tripping breakers on normal background error rates, while Kubernetes immediately sees `4.0x` pressure during load shedding and scales the pool out instead of plateauing at 1.0.

### How to Apply Step by Step

1. Audit every implicit safety guarantee provided by pre-fork workers (connection concurrency, per-worker error windows, memory leak recycling) before deploying a multi-threaded replacement.
2. Replace fixed-error-count circuit breakers with a per-dependency binomial test calibrated with ceiling `c` and confidence `γ`, validating it in shadow mode before enabling enforcement.
3. Add explicit slot + short-queue admission control with per-tenant share caps, 503 load shedding, a bounded connection pool feeding timeouts to the breaker, and a memory watchdog for pod rotation.
4. Drive HPA/autoscaling from `pressure = max(CPU, (busy_slots / C) * (arrivals / admissions))` so refused arrivals amplify the scaling signal proportionally.

- **Where to use:** Multi-tenant, high-throughput async/multi-threaded services (Rust, Go, JVM, Node) replacing pre-fork Ruby, Python, or PHP fleets behind Kubernetes autoscalers.
- **When NOT to use:** Low-traffic internal tools or single-tenant batch jobs where simple retry budgets and CPU-based scaling already handle peak variance cleanly.
- **Verification check:** Under synthetic overload (3x slot capacity), verify that 1 noisy tenant is capped while other tenants stay healthy, `pressure` reports ~3.0x rather than capping at 1.0, and injecting shard timeouts opens only that shard's binomial breaker.

### Trade-Offs

- **Bounded connection pool + binomial timeout feedback vs. strict per-shard bulkheads?** A bounded pool eliminates fragmented idle connections across shards and uses capacity more efficiently under skewed flash-sale traffic, while feeding wait timeouts into the per-shard binomial breaker still isolates failing shards quickly.
- **Short admission queue + early 503 load shedding vs. deep queue absorbing bursts?** Short queues sacrifice a tiny fraction of extreme bursts to 503s, but prevent catastrophic tail-latency pileups and retry storms while immediately elevating `pressure` so Kubernetes scales out in time.

### Common Mistakes & Anti-Patterns

- Copying fixed-count circuit-breaker thresholds verbatim from pre-fork workers into a multi-threaded process handling 20x–100x more concurrent requests.
- Autoscaling solely on CPU or active slot utilization when admission control sheds excess traffic—masking severe overload and starving the cluster of new pods.

### Knowledge Connections

- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Provides concrete mathematical observability and resiliency controls (binomial shard breakers and Little's Law pressure) for governing elasticity and fault tolerance in multi-threaded Kubernetes services.
- **[extends] pragmatic-programmer** (concurrency): Shows how shifting concurrency models (pre-fork processes to multi-threaded async pods) exposes hidden shared-resource limits that must be redesigned from first principles.

---

## 6. Production Battle-Testing, Reversible Envoy Cutover, and Zero-Incident BFCM Proof

- **Original heading:** Mirroring and simulation, The ramp, Black Friday week & Closing the loop
- **URL:** https://software-engineering-brain.vercel.app/articles/shopify-rust-storefront-renderer#battle-testing-ramp-and-bfcm-proof

> **Plain idea:** Specs alone cannot prove scale resiliency. Shopify mirrored >50 million production requests via Envoy, checked TLA+ models across 9 million states, ran scale tests, fault injection, SRE Game Days, and intentional failover drills before ramping traffic via session-pinned Envoy rules—landing 80 billion Black Friday requests (~350B in 5 days) with zero incidents and up to 3x faster storefront loads.

### Full Theory & Reasoning

To validate circuit breakers, admission control, and autoscaling under real production bursts, Shopify moved far beyond parity specs into multi-layered battle-testing. Using **Envoy request mirroring**, Ruby continued answering buyers normally while copies of read-only requests dispatched to Rust. More than **50 million mirrored requests** uncovered operational flaws that local specs could never see: breakers opening too early or too late, autoscaling ramping too slowly or too aggressively, missing retries, and missing load guardrails. Load testing began in **Week 7**, followed by the first **company-wide scale test in Week 8**—both completed *before a single shop migrated*. For rare concurrent failure modes, engineers built a **fault-injection suite**, verified **TLA+ formal models** of key concurrent designs across **up to nine million states**, and ran a **Game Day** rehearsing recovery protocols alongside Shopify SREs.

Every live traffic shift was expressed as a routing rule published to Envoy's control plane matching **route, set of shops, and share of buyer sessions**. Before moving any traffic, the team validated an emergency **kill-switch**. A hash of each buyer's session pinned them consistently to one renderer to prevent mixed state, while shared carts and sessions guaranteed complete **rollback safety**—returning a buyer to Ruby preserved both cart and session intact. Canary migration started in **Week 9** with initial shops and session shares, expanding across larger cohorts until engineers concluded that **going all-in on Rust** was safer than permanently operating two parallel renderers. In **Week 11**, during the second company-wide scale test, the team intentionally failed Rust traffic over to Ruby and back to rehearse worst-case recovery. In **Week 12**, Shopify's largest merchants migrated, putting most traffic on Rust before Black Friday week even started.

The Black Friday / Cyber Monday (BFCM) results validated all three mechanisms under one of the internet's largest commerce peaks. Merchants sold **$7.6 billion** on Black Friday alone (peaking at **$6.8 million per minute**) and **$18.1 billion** across BFCM to **over 94 million shoppers**. Entering the weekend with **>34,000 passing specs**, **>1 billion live comparisons** against Ruby, and **>60 billion requests/day**, the Rust renderer served **80 billion requests on Black Friday** and crossed **1 million requests per second** for the first time. During the opening minute of one of the season's largest flash sales, a single shop spiked **49×** its traffic from ten minutes prior across millions of requests—and Rust sustained an **18-millisecond median response time**. Across the fleet, Rust cut CPU to **less than half**, memory to **about half**, median server response time by **48%**, and fresh-rendered p90 latency by **~40%**. Because LiquidVM's reads were unified in a single runtime without a garbage collector or Ruby interpreter at play, speedups reached buyers at every step of page load, delivering **up to 3× faster browser FCP and LCP** for several of Shopify's largest merchants (illustrated via the median of five phone-sized browser loads).

Reflecting on when a rewrite is 'tested enough' for production scale, Martel rejects raw test coverage as a weak proxy for fault detection. Instead, Shopify asked how every class of defect could escape and assigned a dedicated instrument to block it—combining formal methods like TLA+ with three primary pillars: (1) the **spec framework** (fast local parity + test-mined and production-fed backlog preventing regressions, where production traffic comparisons surfaced requirements missed by ported tests—mirroring what Anthropic's engineers independently found when migrating their Messages API to Rust), (2) the **pit-of-success architecture** (failing invalid behavior at compile time), and (3) **production simulation and shadowing** (turning the final traffic ramp into a footnote relative to what had already been tested at scale). Twelve weeks after passing its first 20 specs, Rust handled **~350 billion requests in five days** across BFCM **without a single incident**, becoming Shopify's largest buyer-facing application.

### Principle & Rule

- **Rehearse Scale, Failure, and Rollback Until Cutover Is a Footnote:** Layer Envoy read-only traffic mirroring, formal concurrency model checking (TLA+), fault injection, SRE Game Days, and live failover rehearsals on top of session-pinned reversible routing before migrating critical tenants. *(Behavioral specs cannot surface distributed overload bugs, and unexercised rollback plans fail under panic; rehearsing scale and failover turns peak-season cutover into routine operations.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Envoy read-only request mirroring dispatched >50 million mirrored requests to Rust, catching miscalibrated breakers, slow/fast autoscaling, and missing retries.
- Timeline: Week 7 load tests, Week 8 first company-wide scale test (before first shops moved), fault-injection suite, TLA+ models checked across up to 9 million states, and an SRE Game Day.
- Envoy control-plane routing rules matched route, set of shops, and share of buyer sessions; pre-validated kill-switch; buyer session-hash pinning avoided mixed state; shared carts/sessions ensured rollback safety.
- Ramp timeline: Week 9 canary of first shops & session shares -> all-in decision on Rust -> Week 11 second scale test intentionally failing Rust traffic over to Ruby and back -> Week 12 largest shops moved.
- BFCM scale & perf: $7.6B Black Friday ($6.8M/min peak), $18.1B BFCM (>94M shoppers); entered BFCM with >34,000 specs, >1B live Ruby comparisons, >60B req/day; 80B req on Black Friday, >1M req/s milestone; ~350B req in 5 days with zero incidents.
- Flash sale burst: 49x single-shop spike in 1 minute (millions of requests) at 18 ms median response time; server efficiency <half CPU, ~half memory, -48% median latency, ~-40% p90 fresh renders; up to 3x faster browser FCP & LCP.
- Coverage alone isn't strongly correlated with fault detection; leaned on 3 mechanisms (spec framework—whose production-traffic comparisons surfaced requirements missed by ported tests, paralleling Anthropic engineers' Messages API migration to Rust—pit-of-success architecture, and production battle-testing/shadowing) plus formal methods like TLA+.

**What we infer for engineering:**
- Deciding to go 'all-in' rather than leaving two renderers permanently side by side eliminates dual-maintenance drift and halves operational cognitive load right before peak traffic.
- Comparing Shopify's TLA+ use (targeted specifically at key concurrent resiliency designs like admission control/breakers up to 9M states) with ART-02 (Dan Luu) shows where formal methods genuinely pay off: narrow, human-scoped concurrency protocols rather than generic 'use TLA+' prompts.

*The 12-week battle-testing and cutover playbook below is an original checklist codifying Shopify's Weeks 7–12 verification ladder and defect-to-instrument matrix.*

### Worked Example (Original Created Example): Defect-to-Instrument Matrix & Pre-Peak Cutover Ladder (Weeks 7–12)

- **Scenario:** Your rewritten Rust service passes 100% of unit and parity specs, and leadership wants to flip 100% of production traffic next Monday ahead of a major sales event.
- **Implementation:** Refuse a direct cutover; run a staged battle-testing ladder mapping each unverified failure class (concurrency races, overload breakers, rollback mechanics) to its concrete verification instrument.

```text
DEFECT-TO-INSTRUMENT MATRIX:
  Behavioral / Hyrum quirks  -> Local JSON parity specs + Out-of-band Verifier diffs
  Code / IO regressions      -> Rust typed stages + Lint/Classifier PR checker
  Concurrency state bugs     -> TLA+ model checking (millions of states) + Fault injection
  Breaker / autoscaler bugs  -> Envoy read-only mirroring (50M+ reqs) + Load/Scale tests
  Operational / rollback gap -> Validated kill-switch + SRE Game Day + Live failover drill

STAGED CUTOVER LADDER:
  Stage A (No live traffic) : Envoy read-only mirroring + Load test + Company scale test
  Stage B (Canary)          : Test kill-switch -> Route small tenants + session-hash % share
  Stage C (Rehearsal)       : Intentional live failover (New -> Legacy -> New) under load
  Stage D (All-in)          : Migrate largest tenants -> Retire dual-mode operational risk
```

- **Outcome:** Surfaces autoscaling, retry, and failover bugs weeks before peak traffic so migrating flagship tenants becomes a low-drama routine operation.

### How to Apply Step by Step

1. List every defect class that could cause a production incident and assign a dedicated verification instrument rather than relying on code coverage percentages.
2. Enable read-only Envoy request mirroring to feed millions of real production traffic patterns into the new service before shifting any live user response.
3. Model core concurrent resiliency state machines in TLA+, run fault injection, and rehearse recovery procedures with SREs in a Game Day.
4. Verify the routing kill-switch, pin buyer sessions by hash over shared session/cart state, and execute an intentional live failover drill (New -> Old -> New) before migrating flagship tenants.

- **Where to use:** High-traffic cutovers, peak-season launches, and mission-critical migrations where zero-incident reliability is mandatory.
- **When NOT to use:** Non-critical internal prototypes where brief downtime is acceptable and Envoy mirroring plus formal TLA+ modeling would outweigh incident impact.
- **Verification check:** Confirm that kill-switch activation reverts 100% of traffic cleanly with zero lost carts/sessions during a live scale test, and that mirrored traffic produces zero uncalibrated breaker trips.

### Trade-Offs

- **Going all-in on the new renderer vs. maintaining a permanent 50/50 dual-runtime split?** Once rollback safety and scale failover are rehearsed, going all-in removes the operational tax of managing two runtime failure modes and autoscaling pools side by side during peak events.
- **Targeted TLA+ model checking on concurrency protocols vs. trying to formally verify the whole app?** Applying TLA+ strictly to high-leverage concurrent resiliency designs (checking up to 9M states) catches rare race conditions cheaply while parity specs handle the sprawling 140-endpoint business logic.

### Common Mistakes & Anti-Patterns

- Equating high test-coverage percentages or green local specs with production readiness under 49x flash-sale bursts.
- Building a routing kill-switch and rollback plan on paper without ever rehearsing an intentional live failover under load.

### Knowledge Connections

- **[updates] ai-engineering** (evaluate-ai-systems): Shows that evaluating AI-generated production systems requires a multi-instrument verification stack (parity specs + static/classifier checks + TLA+ + production mirroring), never single-metric coverage.
- **[confirms] dan-luu-agentic-testing** (formal-methods-superficial-use): Confirms why formal methods like TLA+ shine when scoped by humans to small critical concurrency designs rather than handed generically to unguided agents.

---

## Diagrams & Visual Models

### Figure 1 (Closed-Loop Software Factory Synthesis) — Shopify's Closed-Loop Agentic Rewrite Factory

- **What it shows:** How two decoupled spec sources (~50% Prism AST-mined Ruby tests + ~50% out-of-band Verifier production diffs filtered for Ruby-pass/Rust-fail) feed a shared JSON `known_failure` queue processed by Usenet-coordinated parallel agents and gated by sub-second local tests, two-phase code checks, and independent agent reviews.
- **How to read:** Start at the top-left and top-right spec feeders merging into the strict `known_failure` backlog, follow an agent claiming non-overlapping file paths on Usenet, iterating locally in milliseconds, passing the two-phase PR gate (~1h median merge), and feeding deployed builds back into the out-of-band Verifier.
- **Key insight:** Decoupling slow production diff discovery from sub-second local spec execution let Shopify scale from 20 passing specs to >34,000 specs and ~20,000 merged PRs in 12 weeks.

```text
  [Ruby Integration Tests]                  [Production Traffic + Envoy]
             |                                           |
     Prism AST Mining                           Out-of-Band Verifier
   + Live Ruby Recording                       (Keep ONLY: Ruby PASS
   + Agent Test Reduction                       AND Rust FAIL diffs)
        (~50% specs)                                (~50% specs)
             \                                           /
              v                                         v
       +-------------------------------------------------------+
       |     SHARED JSON SPEC LIBRARY (20 -> 34,000+ specs)    |
       |  Given(DB patch) -> When(steps) -> Then(checks+fx)    |
       |  Strict `known_failure` (passes while marked = FAIL)  |
       +---------------------------+---------------------------+
                                   |
                                   v
       +-------------------------------------------------------+
       |  USENET BOARD (Week 3): Claim specs + expected paths  |
       |  (Check live path overlap; claim lapses without post) |
       +---------------------------+---------------------------+
                                   |
                                   v
       +-------------------------------------------------------+
       |  PARALLEL AGENT FLEET (Local DB + Rust test < 1 sec)  |
       |  Implement -> Pass locally -> Strip `known_failure`   |
       +---------------------------+---------------------------+
                                   |
                                   v
       +-------------------------------------------------------+
       |  PR GATE (~1h median merge | ~20,000 PRs in 90 days)  |
       |  1. All passing specs in CI   3. Small LLM Classifier |
       |  2. Deterministic diff lints  4. Independent AI Review|
       +---------------------------+---------------------------+
                                   |
                                   +----> Deploy Rust -> Back to Verifier
```

### Figure 2 (Multi-Threaded Rust Pod & Envoy Topology) — Single-Process Multi-Threaded Rust Pod: Admission, Pit-of-Success Pipeline & Binomial Breakers

- **What it shows:** The end-to-end production request lifecycle from Envoy session-pinned routing and mirroring through slot/queue admission control, Little's Law pressure autoscaling, typed request stages, SSA LiquidVM, coalescing multi-statement IO, and per-shard binomial circuit breakers.
- **How to read:** Trace traffic left-to-right across Envoy (live pinning + kill-switch + read-only mirror) into one multi-threaded Rust pod: notice how refused 503 arrivals feed the autoscaler pressure signal upward while DB pool timeouts feed back into each shard's shared binomial breaker.
- **Key insight:** Every implicit guardrail lost when leaving Ruby's pre-fork workers is rebuilt explicitly inside the multi-threaded pod—while compile-time types and coalesced IO eliminate FFI and N+1 latency.

```text
                     +--> [Legacy Ruby Pods] (Shared carts/sessions; instant kill-switch)
                     |
[Buyer] -> [ENVOY] --+-- (session-hash pin + 50M+ read-only mirror)
                     |
                     v
+================== ONE MULTI-THREADED RUST POD (Memory Watchdog) =================+
|                                                                                  |
|  [ADMISSION CONTROL: Slots C + Short Queue + Per-Shop Cap] ---overflow---> 503   |
|           |                                                      |               |
|           | (admitted)       pressure = max(CPU, (busy/C)*(arr/adm)) --> [K8s]   |
|           v                                                                      |
|  [TYPED STAGES: Parse, Don't Validate] -> [ENDPOINT INPUT STRUCT (exact inputs)] |
|           |                                                                      |
|           v                                                                      |
|  [LIQUIDVM: Rust Traits + SSA + 6 Passes (dead-branch + loop vectorization)]     |
|           |                                                                      |
|           v                                                                      |
|  [SINGLE COALESCING IO CLIENT: 6 stmts -> 2 multi-stmt RTs + Preemptive Plans]   |
|           |                                                                      |
|           v                                                                      |
|  [BOUNDED CONN POOL] --(wait timeout)--> [PER-SHARD BINOMIAL BREAKER (n,k,c,γ)]  |
+==================================================================================+
```

## Legacy Ruby Renderer vs. Verifier-Only Loop vs. Unified Rust Storefront & Agent Factory

| Dimension | Legacy Ruby + Liquid-C (Pre-Fork) | Early Verifier-Only Rewrite Loop | Unified Rust Renderer + Closed-Loop Factory |
| --- | --- | --- | --- |
| Runtime & FFI Boundary | Rust LiquidVM inside Ruby; ~50% CPU in FFI + Ruby object model/GVL; >1/3 IO wait | Rust candidate but unverified locally across 5 rendering layers | Unified Rust runtime: Liquid objects behind traits, SSA + 6 passes, zero FFI exits |
| Verification Feedback Loop | Ruby integration suite + out-of-band Verifier on deploys | >40-minute deploy per guess; clustering spiderweb of HTML diffs | Fraction-of-a-second local JSON specs (34,000+) + strict `known_failure` + out-of-band Verifier |
| Request State & IO Batching | Global untyped request object; manual cache-reuse lists; split-brain IO | Ad-hoc ports vulnerable to agent helper duplication & sequential awaits | Typed stages ('parse, don't validate'), per-endpoint input structs, coalesced multi-stmt IO (6->2 RTs) |
| Concurrency & Resiliency | Pre-fork multi-process workers; per-worker Semian fixed-count breakers & shard bulkheads | Copying fixed-count breakers verbatim broke under multi-threaded volume | Multi-threaded pod: shared binomial shard breakers, slot/queue + per-shop caps, memory watchdog |
| Autoscaling & BFCM Outcome | Flattening gains after >20% earlier Ruby/GC tuning | Unsustainable velocity for 140 endpoints ahead of BFCM | Little's Law `pressure` (counts 503s); 80B BF reqs, <50% CPU, -48% p50, up to 3x FCP/LCP, 0 incidents |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] legacy-code#characterization-tests** (2026-12-08): Updates Feathers' Characterization Tests for the AI-agent era: Shopify compiled 20 years of Hyrum's Law quirks into >34,000 language-agnostic Given-When-Then JSON specs (~50% Prism AST-mined from Ruby tests, ~50% distilled from out-of-band Verifier production diffs) with strict `known_failure` marks, shrinking feedback from >40 minutes to milliseconds.
- **[UPDATES] arch-hard-parts#architectural-decomposition** (2026-12-08): Updates the classic 'never rewrite from scratch' rule with a 2026 production case study: pairing Envoy Strangler Fig routing (session-hash pinning, shared cart/session state, pre-tested kill-switch, live failover drills) with a closed-loop agent factory let Shopify safely replace a multi-million-line Ruby renderer in 90 days across 80B Black Friday requests with zero incidents.
- **[CONFIRMS] philosophy-design#define-errors-out-of-existence** (2026-12-08): Confirms Ousterhout's design thesis in high-velocity AI codebases (~20,000 PRs in 90 days): post-hoc lints and reviews only catch mistakes after they are written, whereas a 'pit of success' architecture (typed request stages enforcing 'parse, don't validate', explicit endpoint input structs, and Rust trait boundaries) makes wrong agent code fail to compile upfront.
- **[UPDATES] ai-engineering#evaluate-ai-systems** (2026-12-08): Demonstrates at 80B-req/day scale that coverage alone correlates weakly with fault detection: shipping an agent-built production system required matching every defect class to a specific verification instrument—sub-second parity specs, deterministic lints + small binary classifier PR checks, TLA+ (9M states), >50M mirrored requests, and live failover rehearsals.
