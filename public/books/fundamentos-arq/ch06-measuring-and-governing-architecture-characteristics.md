# FSA2 Chapter 6: Measuring and Governing Architecture Characteristics

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 144–162 (PDF 144–162)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch06-measuring-and-governing-architecture-characteristics
- **Verification:** 10/10 (2027-01-01) · Ledger 0/0 extracted

> **Plain-language summary:** Architecture characteristics remain ambiguous until teams decompose composites into a ubiquitous language of objective operational (tail latency, statistical baselines, First Contentful Paint, K-weight budgets), structural (Cyclomatic Complexity, Distance from the Main Sequence, acyclic dependencies), and process (testability, deployability) measures. Because structural health is important but rarely urgent under delivery pressure, architects automate governance through architectural fitness functions—repurposing metrics, monitors, unit-test rules (JDepend, ArchUnit, NetArchTest), and production chaos engineering (Netflix's Simian Army) as lightweight, Atul Gawande-style checklists embedded directly into the architecture.

## §6.1 · Measuring Architecture Characteristics: Operational & Process Measures (pp. 144–147, 152–153)

> **Plain idea:** Vague words like 'fast' or 'agile' fail because they are non-physical, mean different things to different departments, and hide composite sub-goals. Define concrete, shared metrics—measuring tail outliers and statistical models for runtime behavior, K-weight and First Contentful Paint for frontend performance, and deployment success/duration plus meaningful test assertions for process health.

Richards and Ford open Chapter 6 by naming **three root reasons** architects struggle to define architecture characteristics (pp. 144–145): (1) **They are not physical**—terms like *agility*, *deployability*, or *blazingly fast* lack physical units; (2) **Wildly varying definitions**—even within one company, developers, architects, and operations disagree on what 'performance' means; and (3) **Too composite**—umbrella terms like *agility* bundle smaller traits (*modularity, deployability, testability*). Decomposing composites into concrete, organization-wide standard definitions establishes a **ubiquitous language** around architecture so teams can debate measurable targets rather than vague adjectives.

Under **Operational Measures** (pp. 145–147), even seemingly obvious metrics hide traps. Tracking only *average* request response time masks boundary conditions where 1% of requests take 10× longer; high-traffic sites must also track **maximum / tail response times**. Mature teams go beyond static thresholds to **statistical analysis and predictive models** (e.g., a video streaming service modeling scale over time and alerting whenever live traffic deviates from the forecast—surfacing either a broken model or a real incident). The sidebar *The Many Flavors of Performance* (p. 147) highlights nuanced frontend budgets driven by physical constraints: **First Contentful Paint (FCP)** (first visible sign of progress in a browser, ideally sub-second), **First CPU Idle**, and **K-weight budgets** capping maximum kilobytes of JS/libraries per page for low-bandwidth mobile users.

Under **Process Measures** (pp. 152–153), engineering workflow qualities intersect directly with architecture structure. **Testability** can be gauged with code coverage tools, yet coverage alone never replaces intent—100% coverage with weak assertions gives false confidence. **Deployability** is objectively tracked through *percentage of successful deployments, deployment duration, and post-deploy defects raised*. Crucially, process priorities drive structural design: when high deployability and testability are top priorities, architects intentionally design stronger modularity and architectural isolation.

### Principle: Replace Vague Adjectives with Ubiquitous, Multi-Dimensional Metrics
- **Rule:** Establish shared definitions for every driving characteristic, measure tail behavior and statistical baselines rather than averages alone, and pair process metrics with structural modularity decisions.
- **Rationale:** Teams cannot govern what they define inconsistently, and averages conceal the worst user experiences while vanity coverage hides untested logic.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Lists three reasons architecture characteristics are hard to define: not physical, wildly varying definitions across departments, and too composite (pp. 144–145).
- Explains that decomposing composite characteristics into standard definitions creates a ubiquitous language around architecture (p. 145).
- Warns that average response time hides 1% outliers taking 10× longer, recommends maximum response times and statistical trend models (video streaming example), and cites FCP, First CPU Idle, and K-weight page-byte budgets for low-bandwidth mobile networks (pp. 145–147).
- Defines process measures for testability (coverage vs. poor assertions) and deployability (success rate, deploy time, bugs raised), showing how process characteristics drive architectural modularity and isolation (pp. 152–153).

**What we infer:**
- Modern DORA metrics (deployment frequency, lead time, change failure rate, MTTR) map cleanly onto the chapter's deployability measures and pair well with p95/p99 latency SLOs.
- Enforcing a K-weight budget in CI (e.g., failing PRs that add >15 KB gzipped) turns a frontend performance aspiration into an automated operational fitness check.

*The checkout SLA & bundle-budget specification below is an original created example applying the chapter's operational and process measurement rules.*

### Worked Example (Created): Converting 'Fast & Agile Checkout' into Objective Operational and Process Budgets
- **Scenario:** Product says the mobile checkout must be 'fast and agile'. Backend celebrates a 140 ms mean API latency while mobile shoppers abandon carts on 3G networks and Friday deploys break 18% of the time.
- **Implementation:** Replace the two vague adjectives with a shared measurement contract spanning backend tails, mobile K-weight/FCP budgets, and deployability/testability gates.

```text
Operational Measures (Performance):
  - API checkout latency: p95 <= 250 ms, max/p99.9 <= 1200 ms (no mean-only reporting)
  - Anomaly alert: real-time latency > 2.5 sigma above seasonal statistical baseline
  - Mobile FCP: <= 900 ms on simulated 3G; First CPU Idle <= 2.0 s
  - K-weight budget: initial JS+CSS payload <= 170 KB gzipped (CI-enforced)

Process Measures (Agility = Deployability + Testability + Modularity):
  - Deployability: >= 98% successful deploys, pipeline duration <= 12 min, <= 1% rollback rate
  - Testability: >= 85% branch coverage on pricing rules + mandatory assertions check
```

- **Outcome:** Within two sprints, removing a 240 KB unused analytics SDK cuts mobile FCP by 1.4 s, and p99 tracking uncovers a lock contention bug invisible in the 140 ms average.

### How to Apply
1. Audit every driving characteristic from your Top-3 worksheet and flag any composite or adjective-only labels.
2. Convene dev, architecture, and ops to write one shared definition per characteristic (ubiquitous language).
3. For operational traits, define tail percentiles/maximums and statistical baselines alongside budgets like FCP or K-weight.
4. For process traits (deployability, testability), instrument CI/CD success rates, durations, defect leakage, and assertion quality.
5. Review metrics quarterly as devices, traffic profiles, and tooling evolve.
- **Where to use:** During initial SLO/SLA definition, release-readiness reviews, performance tuning, and whenever cross-functional teams argue over whether a system is 'fast enough' or 'agile enough'.
- **When NOT to use:** Avoid freezing arbitrary static thresholds forever without re-evaluating whether the underlying statistical baseline or business goal has shifted.
- **Verification:** Can a developer, architect, and SRE independently read your characteristic spec and run the exact same query or CI check to decide pass/fail?

### Trade-Offs & Common Mistakes
- **Fixed static thresholds vs. statistical predictive baselines** Static thresholds are trivial to configure early on but trigger alert fatigue during legitimate seasonal traffic growth; statistical models adapt to growth trends and catch subtle anomalies, at the cost of higher observability maturity and model maintenance.
- **Strict K-weight / FCP budgets vs. rapid feature assembly with heavy third-party libraries** Capping bundle bytes protects mobile users on constrained networks and improves conversion, but slows teams down when every new dependency must justify its byte cost or be replaced by lighter native code.
- [Anti-pattern] Mean-only SLA reporting: celebrating low average latency while 1% of users endure 10× slower timeouts.
- [Anti-pattern] Departmental vocabulary drift: Ops measures server CPU, Dev measures local API time, and Product measures page load, all calling it 'performance'.
- [Anti-pattern] Coverage theater: demanding 100% code coverage without checking whether tests make meaningful assertions.

### Links
- [prerequisite] **identifying-architecture-characteristics/sec-5-1-domain-concerns-and-composites**: Chapter 5 introduces composite characteristics like agility; Section 6.1 turns those decomposed parts into concrete operational and process metrics.
- [extends] **architecture-characteristics-defined/sec-4-2-three-categories-and-implicit**: Chapter 4 classifies operational, structural, and cross-cutting characteristics; Chapter 6 defines how to measure each category objectively.

- **Search terms:** operational measures process measures ubiquitous language architecture first contentful paint first cpu idle k-weight budget tail latency outliers deployability metrics testability code coverage medidas operacionais medidas de processo linguagem onipresente arquitetura first contentful paint orçamento de desempenho latência de cauda métricas de implantabilidade testabilidade cobertura de código

---

## §6.2 · Structural Measures & Cyclomatic Complexity (McCabe's CC) (pp. 147–152)

> **Plain idea:** No single metric measures overall architectural quality, so architects combine targeted structural probes—starting with Cyclomatic Complexity (CC = E - N + 2), which counts independent execution paths through code. Keep methods under CC 5 (well below the industry's <10 ceiling), remember CC cannot distinguish essential domain complexity from accidental bad design, and watch AI-generated code closely because LLMs often brute-force solutions with high accidental complexity.

Unlike runtime latency, **structural characteristics** such as well-defined modularity are implicit architectural responsibilities without a single comprehensive score (pp. 147–148). Architects instead rely on focused code- and package-level metrics, starting with **Cyclomatic Complexity (CC)**, invented by **Thomas McCabe Sr. in 1976** (p. 149). CC applies graph theory to control-flow decision points: a straight-line function with no branches has `CC = 1`; one `if` statement yields `CC = 2`. For a single function or method, the simplified formula is `CC = E - N + 2` (where `N` = nodes / code blocks and `E` = edges / decision paths); when accounting for fan-out calls across `P` connected components, the general formula is `CC = E - N + 2P` (p. 150). In **Example 6-1** and **Figure 6-1** (pp. 149–150), the `decision(int c1, int c2)` function with an `if` / `else if` / `else` chain produces `CC = 3 - 2 + 2 = 3`.

Excessively complex code is a universal **code smell** that degrades modularity, testability, and deployability simultaneously (p. 150). Yet CC illustrates the inherent blurriness of structural metrics: it measures raw branching complexity without distinguishing **essential complexity** (an inherently intricate algorithm or domain rule) from **accidental complexity** (poor design or bloated nesting). In a notable **2nd Edition observation** (p. 150), Richards and Ford point out that CC is equally valuable for evaluating code written by **generative AI**, because generative AI tends to solve problems by brute force and frequently introduces accidental complexity.

In the sidebar *What Is a Good Value for Cyclomatic Complexity?* (pp. 151–152), the answer follows the classic architectural rule: *it depends* on the problem domain—and whether a giant method could be factored into smaller, cohesive methods. Industry guidelines generally accept **CC < 10**, whereas Richards and Ford consider 10 too high and **prefer CC < 5**. The Java tool **Crap4J** combines CC and code coverage to score code quality: once **CC exceeds 50**, no amount of test coverage can rescue the method. Neal Ford recounts the worst artifact he encountered professionally: a single **4,000+ line C function with CC > 800** using liberal `GOTO` statements to escape deeply nested loops. Finally, engineering practices like **Test-Driven Development (TDD)** naturally lower average CC because writing minimal code to pass one discrete test at a time encourages small, highly cohesive methods.

### Principle: Cap Method Complexity Early & Audit Essential vs. Accidental Branching
- **Rule:** Monitor Cyclomatic Complexity continuously across human- and AI-written code (targeting CC < 5 where feasible, investigating any method >= 10), and refactor accidental branching before it compounds.
- **Rationale:** Every extra decision path multiplies testing effort and cognitive load; once CC climbs above ~50 (per Crap4J), test coverage alone can no longer restore maintainability.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Notes that no comprehensive single metric evaluates overall architecture quality, introducing Thomas McCabe Sr.'s 1976 Cyclomatic Complexity (CC = E - N + 2, general CC = E - N + 2P) with Example 6-1 and Figure 6-1 yielding CC = 3 (pp. 147–150).
- Distinguishes essential complexity (complicated problem) from accidental complexity (bad design), adding in 2e that CC is highly useful for auditing generative AI code that brute-forces solutions into accidental complexity (p. 150).
- Contrasts industry CC < 10 against authors' preference for CC < 5, cites Crap4J's >50 unsalvageable threshold, recounts Neal's >800 CC / 4,000-line C function with GOTOs, and notes TDD produces smaller, lower-CC methods (pp. 151–152).

**What we infer:**
- Adding a complexity linter rule (`complexity: ['error', 10]` in ESLint or PMD/SonarQube warnings at CC >= 6) catches both human shortcuts and verbose AI-generated nested conditionals during PR review.
- When a domain algorithm genuinely requires CC > 10 (e.g., tax brackets or state machines), replacing nested `if/else` trees with table-driven dispatch or Strategy objects separates essential domain rules from control-flow clutter.

*The discount-eligibility refactoring below is an original created example demonstrating accidental vs. essential complexity reduction from CC=9 to CC<=3.*

### Worked Example (Created): Taming an AI-Generated Discount Evaluator from CC = 9 Down to CC <= 3
- **Scenario:** An LLM generated a single 85-line `calculateDiscount()` method with nested `if/else` branches for VIP status, coupons, region taxes, and weekend promotions (CC = 9, flagged by SonarQube).
- **Implementation:** Decompose the monolithic decision tree into small, single-purpose discount rule predicates (each CC <= 3) composed in an ordered pipeline.

```text
// Before: single brute-force function (CC = 9, hard to test combinations)
// After: cohesive rule functions (each CC = 2..3)
const discountRules = [
  (ctx) => (ctx.isVip && ctx.subtotal > 200 ? 0.15 : 0),       // CC = 3
  (ctx) => (ctx.couponValid ? ctx.couponRate : 0),              // CC = 2
  (ctx) => (ctx.isWeekendPromo && !ctx.excludedSku ? 0.05 : 0), // CC = 3
];

export function calculateDiscount(ctx) {                        // CC = 2
  const best = Math.max(...discountRules.map((rule) => rule(ctx)));
  return Math.min(best, 0.25);
}
```

- **Outcome:** Maximum method CC drops from 9 to 3, each rule is unit-tested in isolation with two clear assertions, and adding a new promo rule never increases complexity of existing functions.

### How to Apply
1. Enable automated CC reporting in your static analyzer (PMD, Checkstyle, SonarQube, ESLint `complexity`, Radon for Python).
2. Set a warning threshold at CC >= 6 (authors' preferred <5 target) and a hard CI review threshold at CC >= 10.
3. Inspect flagged methods to classify whether the branching is essential domain logic or accidental nesting/duplication.
4. Refactor accidental complexity using guard clauses, lookup tables, or cohesive helper methods guided by TDD.
5. Apply the exact same CC gate to AI-generated pull requests.
- **Where to use:** Across core business logic modules, legacy hotspots before refactoring, and CI quality gates auditing both human and LLM-generated code.
- **When NOT to use:** Avoid blindly splitting a clean, flat 12-case `switch` dispatcher (essential branching) into artificially fragmented indirection just to chase a rigid CC number.
- **Verification:** Does your CI report show zero newly introduced methods above CC 10 and a declining trend in hotspots over CC 5?

### Trade-Offs & Common Mistakes
- **Strict CC < 5 threshold vs. pragmatic CC < 10 ceiling** Targeting <5 keeps methods highly cohesive and easy to test, but enforcing it as a hard build failure on every file can cause excessive micro-method fragmentation in algorithm-heavy domains; warning at 6 and blocking at 10 balances discipline with pragmatism.
- [Anti-pattern] Ignoring complexity creep until a function reaches Crap4J's >50 'unsalvageable' zone (or worse, Neal's 4,000-line / CC>800 monster).
- [Anti-pattern] Accepting verbose AI-generated nested conditionals without running structural complexity checks.
- [Anti-pattern] Treating CC as an absolute measure of badness without asking whether the complexity is essential or accidental.

### Links
- [complements] **modularity/sec-3-2-cohesion-coupling-connascence**: Chapter 3 defines package-level coupling and cohesion metrics (Ca, Ce, I, A, D); Section 6.2 adds method-level Cyclomatic Complexity as a companion structural probe.
- [related] **legacy-code/ch01**: High-CC legacy methods (>50) are precisely the untestable hotspots Michael Feathers targets with seam-finding and characterization tests before refactoring.

- **Search terms:** cyclomatic complexity thomas mccabe E - N + 2 essential vs accidental complexity crap4j generative ai accidental complexity tdd lowers cyclomatic complexity structural measures complexidade ciclomática thomas mccabe complexidade essencial e acidental crap4j complexidade acidental ia generativa tdd complexidade ciclomática medidas estruturais

---

## §6.3 · Architectural Governance & Fitness Functions (Cycles & Distance from Main Sequence) (pp. 153–158)

> **Plain idea:** Governance (from Greek kubernan, 'to steer') protects important-but-not-urgent qualities like modularity when delivery pressure mounts. Borrowed from genetic algorithms by Dr. Rebecca Parsons, an architectural fitness function is any automated mechanism—metric, monitor, unit test, or chaos probe—that objectively verifies an architecture characteristic in CI, catching IDE auto-import cycles (JDepend CycleTest) and Distance-from-Main-Sequence drift before code reviews ever happen.

Once driving architecture characteristics are chosen and prioritized, schedule pressure routinely pushes teams toward urgent feature work at the expense of **important-but-not-urgent** traits like modularity (p. 153). **Governance**—derived from the Greek *kubernan* ('to steer')—is the architect's ongoing responsibility to steer any aspect of the software process that affects architectural health. Following the industry's automation trajectory from Extreme Programming → Continuous Integration (CI) → DevOps, Neal Ford et al. (*Building Evolutionary Architectures*, O'Reilly, 2022) extend automation into architectural governance via **architectural fitness functions** (pp. 153–154).

The term *evolutionary* comes from **evolutionary computing** rather than biology (p. 154): Dr. Rebecca Parsons adapted the **fitness function** from genetic algorithms—an objective function scoring how close a candidate solution (such as a Traveling Salesperson route optimizing distance, cost, and time away) is to its goal. Transferred to software architecture, an **architectural fitness function** is defined as **any mechanism that provides an objective integrity assessment of some architecture characteristic or combination of architecture characteristics** (p. 154). Crucially, fitness functions are not a single new framework to download; as **Figure 6-2** (p. 155) illustrates, they are a unifying lens overlapping existing mechanisms—*Metrics, Monitors, Unit tests, Chaos engineering, and more*.

Two classic structural fitness functions show this automation in action (pp. 155–158). First, **Cyclic Dependencies** (**Figure 6-3**, p. 156): modern Java/.NET IDEs trigger reflexive auto-import popups that silently weave mutual dependencies between components, destroying independent reuse and accelerating drift toward a **Big Ball of Mud**. Code reviews occur too late—after a week of unconstrained imports. **Example 6-2** (pp. 156–157) wires **JDepend** into a JUnit `@Test` (`assertEquals("Cycles exist", false, jdepend.containsCycles())`) inside CI so any accidental cycle fails the build immediately. Second, **Distance from the Main Sequence** (**Example 6-3**, p. 157) uses JDepend's `p.distance()` against `ideal = 0.0` with a project-dependent `tolerance = 0.5` to guard package balance continuously. Richards and Ford end with an essential collaboration **Tip** (p. 158): architects must never build ivory-tower esoteric checks—*always ensure developers understand the purpose of a fitness function before enforcing it*.

### Principle: Automate Important-but-Not-Urgent Structural Guardrails in CI
- **Rule:** Encode critical modularity invariants (acyclic packages, distance bounds) as fast automated fitness functions in continuous integration, and explain their rationale to developers before enabling enforcement.
- **Rationale:** Human code reviews happen too late and lose to schedule urgency; fast CI fitness functions catch IDE auto-import accidents within seconds at the exact moment they are cheapest to fix.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Derives governance from Greek kubernan ('to steer') and traces the automation arc from XP → CI → DevOps → Building Evolutionary Architectures (Neal Ford et al., O'Reilly 2022) (p. 153).
- Credits Dr. Rebecca Parsons' evolutionary computing background (genetic algorithms, Traveling Salesperson Problem) and defines an architectural fitness function as 'any mechanism that provides an objective integrity assessment of some architecture characteristic or combination of architecture characteristics' (p. 154, Figure 6-2 p. 155).
- Explains how IDE auto-import reflexes cause Cyclic Dependencies (Figure 6-3, p. 156) leading toward Big Ball of Mud, and provides JDepend fitness functions for cycle detection (Example 6-2, pp. 156–157) and Distance from the Main Sequence with tolerance 0.5 (Example 6-3, p. 157).
- Includes an explicit Tip: architects must make sure developers understand the purpose of a fitness function before enforcing it, avoiding ivory-tower governance (p. 158).

**What we infer:**
- In TypeScript/JavaScript repositories, `dependency-cruiser` or `eslint-plugin-import/no-cycle` plays the exact role of JDepend's `CycleTest` (Example 6-2) in seconds per PR.
- Rolling out a new fitness function in 'warn-only' mode for one sprint while educating the team honors the p. 158 collaboration Tip before flipping CI to fail-hard.

*The TypeScript `dependency-cruiser` fitness rule below is an original created example translating Example 6-2's JDepend cycle test to a modern Node/TS CI pipeline.*

### Worked Example (Created): Blocking Component Cycles in a TypeScript Monolith with `dependency-cruiser`
- **Scenario:** Developers accept VS Code auto-imports between `billing/`, `orders/`, and `inventory/`, creating a 3-way circular dependency that breaks isolated module tests.
- **Implementation:** Add a fast CI fitness function failing any circular dependency across top-level domain modules, plus a clear remediation message in the rule comment.

```text
// .dependency-cruiser.cjs (CI fitness function mirroring JDepend Ex. 6-2)
module.exports = {
  forbidden: [
    {
      name: 'no-circular-components',
      comment: 'Breaks modularity and prevents isolated reuse (FSA2 Ch. 6). Extract shared interface or publish an event.',
      severity: 'error',
      from: { path: '^src/modules/' },
      to: { circular: true }
    }
  ]
};
// CI step: npx depcruise src/modules --config .dependency-cruiser.cjs
```

- **Outcome:** Every PR runs the graph check in <2 seconds, blocking accidental IDE auto-import cycles immediately with an actionable explanation before human code review.

### How to Apply
1. Pick one high-leverage structural invariant currently eroding under deadline pressure (start with package/module cycles).
2. Explain the architectural 'why' to developers in a short pairing or ADR session before turning on enforcement.
3. Implement the fitness function using native ecosystem tooling (JDepend/ArchUnit in Java, NetArchTest in .NET, dependency-cruiser in JS/TS, import-linter in Python).
4. Wire it into CI so violations fail fast on every pull request rather than waiting for weekly reviews.
5. Calibrate tolerances (like Distance from Main Sequence tolerance) with the team based on real codebase baselines.
- **Where to use:** Any growing codebase with multiple developers where IDE auto-imports or tight sprints gradually erode package boundaries.
- **When NOT to use:** Avoid deploying opaque, uncommunicated fitness functions from an ivory tower—developers who don't understand why a build failed will either disable the check or route around it.
- **Verification:** If you intentionally introduce a circular import between two components locally, does your CI test fail in under 10 seconds with a message explaining how to fix it?

### Trade-Offs & Common Mistakes
- **Automated CI fitness functions vs. manual architecture review boards** Automated fitness functions provide continuous, instant, low-friction feedback for objective invariants, whereas manual boards catch nuanced contextual trade-offs that cannot be coded—use automation for repeatable rules and humans for novel decisions.
- [Anti-pattern] Ivory-tower governance: imposing esoteric Distance-from-Main-Sequence checks without explaining their meaning to developers.
- [Anti-pattern] Relying solely on weekly code reviews to stop cyclic dependencies caused by daily IDE auto-imports.
- [Anti-pattern] Treating 'fitness functions' as a single vendor tool instead of combining metrics, monitors, unit tests, and chaos probes.

### Links
- [applies] **modularity/sec-3-2-cohesion-coupling-connascence**: Example 6-3 directly automates Chapter 3's Distance from the Main Sequence (D = |A + I - 1|) metric as a continuous JDepend fitness function.
- [prevents] **architecture-styles-foundations/sec-9-1-styles-and-fundamental-patterns**: Unchecked cyclic dependencies (Figure 6-3) directly accelerate architectural decay into the Big Ball of Mud antipattern visualized in Chapter 9.

- **Search terms:** architectural governance kubernan fitness function rebecca parsons evolutionary architecture cyclic dependencies jdepend distance from main sequence fitness ide auto-import cycle governança arquitetural kubernan função de aptidão rebecca parsons arquitetura evolutiva dependências cíclicas jdepend distância da sequência principal

---

## §6.4 · Layer Governance (ArchUnit & NetArchTest), Gaming Metrics, Chaos Engineering & Checklists (pp. 158–162)

> **Plain idea:** Purpose-built test libraries like ArchUnit (Java) and NetArchTest (.NET) enforce layered boundaries and even catch metric gaming like zero-assertion unit tests. In production, Netflix's Simian Army (Chaos, Latency, Conformity, Security, and Janitor Monkeys plus Chaos Kong) acts as continuous runtime fitness functions—all embodying Atul Gawande's Checklist Manifesto: lightweight automated reminders that prevent busy professionals from missing critical details.

Special-purpose architectural testing frameworks have raised the bar for automated structural governance (pp. 158–160). In Java, **ArchUnit** builds on JUnit to express dependency rules directly as readable unit tests. Given a layered monolith (**Figure 6-4**, p. 159: *Presentation → Controller → Service → Persistence → Database*), developers under pressure may adopt an *'ask forgiveness rather than permission'* mindset to bypass a layer for local performance—eroding long-term architectural health. **Example 6-4** (p. 159) locks down the topology declaratively: `layeredArchitecture()` declares `Controller`, `Service`, and `Persistence` packages and asserts `Controller` may not be accessed by any layer, `Service` only by `Controller`, and `Persistence` only by `Service`. In .NET, **NetArchTest** (**Example 6-5**, p. 160) provides the C# equivalent (`Types.InCurrentDomain().That().ResideInNamespace("NetArchTest.SampleLibrary.Presentation").ShouldNot().HaveDependencyOn("NetArchTest.SampleLibrary.Data")`).

Any metric introduces the risk of **gaming the system** (p. 160): once developers know how compliance is measured, shortcuts emerge—such as writing unit tests that execute code lines to inflate coverage **without a single assertion**. Fitness functions counter accidental gaming too: architects can write an ArchUnit rule verifying that every unit test includes at least one assertion (dedicated rule-breakers can still work around anything, but automated checks prevent careless lapses).

Extending fitness functions into live production, Richards and Ford examine **Netflix's Chaos Monkey and Simian Army** (pp. 160–161; citing Casey Rosenthal & Nora Jones, *Chaos Engineering*, O'Reilly 2020). Moving to AWS cost Netflix direct hardware control, so they invented **chaos engineering**—treating failure as *when*, not *if*: **Chaos Monkey** injects general production failures; **Latency Monkey** simulates high AWS instance latency; **Chaos Kong** simulates an entire Amazon datacenter/region outage; **Conformity Monkey** enforces production service rules (e.g., clean error-free responses); **Security Monkey** hunts known security misconfigurations and open ports; and **Janitor Monkey** terminates orphaned cloud instances receiving no routing traffic to stop wasted cloud spend.

The chapter closes with **Atul Gawande's *The Checklist Manifesto*** (2009) (pp. 161–162): pilots and surgeons use checklists not because they lack skill, but because complex, repetitive work under competing priorities makes details easy to miss. That is the right mental model for **fitness functions**—not heavy-handed bureaucracy, but succinct, automated verification embedded into the architectural substrate.

### Principle: Embed Lightweight Automated Checklists Across Build Time and Production
- **Rule:** Combine static architecture unit tests (ArchUnit/NetArchTest) at build time with continuous production verification (conformity, security, cost cleanup, and chaos probes), treating them as protective checklists rather than policing bureaucracy.
- **Rationale:** Skilled engineers still miss non-urgent invariants when juggling dozens of priorities; automated build and runtime checklists preserve architectural intent continuously without slowing down everyday coding.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Demonstrates layered monolith governance (Figure 6-4, p. 159) via ArchUnit in Java (Example 6-4, p. 159) and NetArchTest in C#/.NET (Example 6-5, p. 160) to stop 'ask forgiveness rather than permission' layer erosion.
- Warns about gaming metrics—citing zero-assertion unit tests inflating coverage—and shows how ArchUnit can verify every test contains at least one assertion (p. 160).
- Presents Netflix's Simian Army as production fitness functions: Chaos Monkey, Latency Monkey, Chaos Kong (full AWS datacenter outage), Conformity Monkey, Security Monkey, and Janitor Monkey (eliminating orphaned cloud services), referencing Rosenthal & Jones' Chaos Engineering (2020) (pp. 160–161).
- Frames fitness functions through Atul Gawande's The Checklist Manifesto (2009): succinct automated reminders embedded in the architectural substrate rather than heavy-handed governance (pp. 161–162).

**What we infer:**
- You do not need Netflix scale to adopt the Simian Army pattern: a scheduled GitHub Action scanning idle staging environments (mini Janitor Monkey), cloud posture checks (Security Monkey), and quarterly failover drills capture most of the resilience benefit.
- Pairing an 'at least one assertion' fitness check with mutation testing on critical financial/security modules closes the gap left by coverage gaming.

*The ArchUnit assertion-gaming guard and lightweight chaos checklist below are original created examples extending Examples 6-4/6-5 and pp. 160–162.*

### Worked Example (Created): Layered Boundary + Anti-Gaming + Production Checklist Suite
- **Scenario:** A Java banking monolith enforces Presentation → Controller → Service → Persistence layers, wants to stop zero-assertion coverage padding, and wants a lightweight cloud hygiene check in staging.
- **Implementation:** Combine an ArchUnit layered architecture test (build time), a custom ArchUnit test-assertion check (anti-gaming), and a scheduled staging conformity/orphan check.

```text
// 1. Build-time Layer Governance (ArchUnit, Java)
@ArchTest
static final ArchRule layersRespected = layeredArchitecture()
    .consideringAllDependencies()
    .layer("Presentation").definedBy("..presentation..")
    .layer("Controller").definedBy("..controller..")
    .layer("Service").definedBy("..service..")
    .layer("Persistence").definedBy("..persistence..")
    .whereLayer("Presentation").mayNotBeAccessedByAnyLayer()
    .whereLayer("Controller").mayOnlyBeAccessedByLayers("Presentation")
    .whereLayer("Service").mayOnlyBeAccessedByLayers("Controller")
    .whereLayer("Persistence").mayOnlyBeAccessedByLayers("Service");

// 2. Anti-Gaming Guard: every @Test method must invoke an assertion library
// 3. Staging Checklist (Nightly): verify TLS/port policy (Security), 0 orphan ECS tasks >14d (Janitor), 1 injected 500ms latency probe (Latency)
```

- **Outcome:** Shortcut persistence calls from controllers are blocked in seconds during local builds, zero-assertion tests stop slipping into PRs, and orphaned staging services are reaped automatically each week.

### How to Apply
1. Encode your physical/logical layer boundaries in ArchUnit (Java), NetArchTest (.NET), or equivalent structural test library.
2. Identify the top metric most vulnerable to gaming (e.g., coverage without assertions) and add a companion quality check.
3. Start production fitness checks with low-blast-radius read-only audits (Conformity/Security/Janitor rules) before injecting live faults.
4. Graduate to controlled fault injection (Latency/Chaos experiments) in staging first, then bounded production windows.
5. Keep the checklist short and high-signal—following Gawande's principle that overly bloated checklists get ignored.
- **Where to use:** Layered monoliths, modular monoliths, and cloud-hosted distributed systems where structural drift, security misconfigurations, or untested failure modes create operational risk.
- **When NOT to use:** Never unleash live production chaos injection (Chaos Monkey / Chaos Kong) before you have basic observability, automated rollback, and redundant failover—chaos without observability only creates blind outages.
- **Verification:** Are both your build-time structural rules (layers/cycles) and your runtime resilience/hygiene checks automated, fast, and framed as helpful checklists that developers actually trust?

### Trade-Offs & Common Mistakes
- **Production chaos engineering vs. staging-only resilience testing** Staging rarely reproduces real production traffic mixes, cloud noisy neighbors, or hidden state dependencies, so production chaos uncovers true failure modes—but requires higher maturity in monitoring, blast-radius containment, and executive buy-in.
- **Strict layer enforcement vs. documented pragmatic exceptions** Blanket layer enforcement prevents slow erosion ('ask forgiveness later'), while explicit, time-boxed allowlist exceptions inside the ArchUnit test make intentional performance bypasses visible and auditable rather than invisible tech debt.
- [Anti-pattern] Gaming metrics with zero-assertion unit tests solely to hit an arbitrary code-coverage mandate.
- [Anti-pattern] Heavyweight governance checklists that slow every PR with low-value bureaucracy instead of automating high-signal invariants.
- [Anti-pattern] Running Chaos Monkey in production without automated alerting, circuit breakers, or clear incident-abort switches.

### Links
- [reused-in] **layered-architecture/sec-10-4-governance-teams-ratings**: Chapter 10 directly reuses Example 6-4's ArchUnit layered-architecture fitness function (as Example 10-1) to govern closed vs. open layers of isolation.
- [related] **pragmatic-programmer/ch01**: Automated fitness functions operationalize The Pragmatic Programmer's Broken Windows principle by blocking structural decay before bad patterns spread.

- **Search terms:** archunit netarchtest layered architecture fitness function gaming metrics zero assertion unit tests chaos monkey simian army latency monkey chaos kong conformity monkey security monkey janitor monkey checklist manifesto atul gawande archunit netarchtest função de aptidão camadas burlar métricas testes sem asserções chaos monkey exército simiano engenharia do caos checklist manifesto atul gawande

---

## All 4 Inspected Figures (Original Redraws)

### Figure 6-1 (p. 150, PDF 150) — Cyclomatic Complexity Graph for the `decision` Function
- **What it shows:** A control-flow graph of Example 6-1's `decision(c1, c2)` function plotting code blocks as Nodes (`if (c1 < 100) return 0;`, `else if (c1 + c2 > 500)`, `return -1;`, `else return 1;`) and branch transitions as Edges, computing `CC = E - N + 2 = 3 - 2 + 2 = 3`.
- **How to read:** Follow arrows top-to-bottom from the first conditional through the second branch into the terminal return blocks; each branching split adds an edge and increases the minimum number of independent test paths required.
- **Key insight:** Cyclomatic Complexity turns branching structure into an objective graph-theory count (`CC = E - N + 2`, or `E - N + 2P` with fan-out), exposing both human complexity creep and brute-force AI accidental complexity.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-6-1.svg

```text
  [ if (c1 < 100) / return 0; ] <--- Nodes
         |
         +------> [ else if (c1 + c2 > 500) ]   (CC = E - N + 2 = 3)
                        |             |
         Edges --->     v             v
                  [ return -1; ]  [ else / return 1; ]
```

### Figure 6-2 (p. 155, PDF 155) — The Mechanisms of Architectural Fitness Functions
- **What it shows:** A central circle labeled 'Fitness functions' overlapped by five surrounding circles—Metrics, Monitors, Unit tests, Chaos engineering, and '...'—showing how fitness functions repurpose diverse verification mechanisms.
- **How to read:** Read from the center outward: any existing tool in the overlapping rings qualifies as a fitness function the moment it objectively verifies an architecture characteristic.
- **Key insight:** Fitness functions are a governance perspective—not a single monolithic framework—uniting build-time tests, static metrics, runtime monitors, and chaos engineering under one objective-verification umbrella.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-6-2.svg

```text
           ( Metrics )        ( ... )
                 \              /
            [==== Fitness functions ====]
                 /       |        \
          ( Monitors ) (Unit) (Chaos eng.)
```

### Figure 6-3 (p. 156, PDF 156) — Cyclic Dependencies Between Components
- **What it shows:** Three 3D code components arranged in a triangle with bidirectional arrows connecting every pair, illustrating a closed web of mutual references.
- **How to read:** Trace any arrow from one component: every path loops back through the other two, meaning none of the three components can be extracted, tested, or reused in isolation.
- **Key insight:** Reflexive IDE auto-imports rapidly create cyclic webs that pull systems toward a Big Ball of Mud; automated CI cycle checks (like JDepend Example 6-2) stop them long before weekly code reviews.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-6-3.svg

```text
                 [  code  ]
                  ^      ^
                 /        \
                v          v
          [ code ] <====> [ code ]   (Dependency Cycle)
```

### Figure 6-4 (p. 159, PDF 159) — Layered Architecture Governed by ArchUnit / NetArchTest
- **What it shows:** A monolith block containing four stacked layers—Presentation, Controller, Service, and Persistence—connected bidirectionally at the bottom to a Database cylinder, paired with automated layer-dependency rules.
- **How to read:** Read top-to-bottom as strict permitted access flow: requests enter Presentation/Controller, call Service, reach Persistence, and talk to Database—never skipping layers via shortcut imports.
- **Key insight:** Declarative rules in ArchUnit (Example 6-4) and NetArchTest (Example 6-5) turn architectural layer diagrams from passive wall art into enforceable CI tests.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-6-4.svg

```text
  +-----------------------------+
  |        Presentation         |
  |         Controller          |
  |           Service           |
  |         Persistence         |
  +-----------------------------+
                 |
                 v
            ( Database )   <-- Governed by ArchUnit / NetArchTest
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] ArchUnit 1.4.0 (Feb 2025): Transitive Dependency Performance Gains & Java 24 Class-File Support (2025-02-10)
- **Primary source:** https://github.com/TNG/ArchUnit/releases/tag/v1.4.0 (TNG Technology Consulting / ArchUnit Maintainers · ArchUnit Official GitHub Release v1.4.0)
- **What changed:** ArchUnit 1.4.0 shipped official support for Java 24 bytecode (class file major version 68) alongside substantial evaluation speedups for transitive dependency rules and cycle checks, keeping automated structural fitness functions fast even on large multi-module enterprise repositories.
- **Relation to Ch. 5:** Confirms and updates Chapter 6's ArchUnit governance tooling by lowering CI execution overhead for transitive coupling and cycle checks on current JVM releases.
- **Engineering takeaway:** Upgrade Java architectural fitness test suites to ArchUnit 1.4+ so transitive dependency and slice-cycle rules run quickly enough on every pull request without slowing developer feedback loops.
