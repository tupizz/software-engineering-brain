# Reference Article Sections for `closed-loop-parity-rewrite-factory`

- Original source: https://shopify.engineering/rust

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

