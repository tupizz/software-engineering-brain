# FSA2 Chapter 12: Pipeline Architecture Style

- **Book:** Fundamentals of Software Architecture (Mark Richards, Neal Ford)
- **Edition:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Pages:** pp. 288–307 (PDF 288–307)
- **URL:** https://software-engineering-brain.vercel.app/books/fundamentos-arq/ch12-pipeline-architecture
- **Ledger Coverage:** 17 extracted, 0 merged, 0 skipped (17/17 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Also known as Pipes and Filters—and familiar from Unix shells (Bash, Zsh), functional programming (`map`/`reduce`), and MapReduce—the Pipeline architecture splits deterministic, one-way processing into self-contained, stateless, single-purpose Filters connected by unidirectional point-to-point Pipes (isomorphic shape: single technically partitioned monolith, quantum = 1, optionally distributed via serverless workflows like AWS Step Functions). Four canonical filter roles (Producer, Transformer, Tester, Consumer) encourage extraordinary compositional reuse, governed structurally via `@Filter`/`@FilterEntrypoint` tags in Java or C# custom attributes, excelling in EDI, ETL, Apache Camel, and streaming telemetry processing.

## §12.1 · Pipeline Topology, Four Filter Types, Compositional Reuse & Pipes (pp. 288–291)

> **Plain idea:** Pipeline (Pipes and Filters) is built from just two architectural elements: self-contained, single-purpose, generally stateless Filters (Producer, Transformer, Tester, Consumer) and unidirectional point-to-point Pipes transferring payloads from one filter to the next. Its isomorphic shape is a single monolith, though filters can be deployed as distributed services; the same simple unidirectional composition that powers 6-line Unix shell pipelines scales cleanly to high-level business workflows.

The **Pipeline** (also called **Pipes and Filters**) architecture is one of software architecture's foundational styles, recognizable from Unix terminal shells (**Bash**, **Zsh**), functional programming constructs (`map`, `reduce`), and **MapReduce** tools—and equally applicable to high-level business applications (p. 288). Its topology (**Figure 12-1**, pp. 288–289) consists of only two component types: **Filters** holding discrete business/processing functionality and **Pipes** providing **unidirectional, point-to-point** data flow between filters. Its isomorphic shape is a **single deployment unit (monolith)**, though individual filters or groups of filters can also be deployed as separate services in a distributed architecture using synchronous or asynchronous remote calls (p. 289).

**Filters** (pp. 289–291) are autonomous, mutually independent, generally **stateless** architectural components (per Chapter 8, even a single-class filter is a component, and complex filters may span multiple class files) that must perform **only one task**—composite tasks are solved by chaining a sequence of filters rather than bloating one filter. There are exactly **four filter types**: (1) **Producer** (*source*, outbound-only starting point, e.g., a UI or external system request); (2) **Transformer** (functional **`map`**, accepts input, optionally transforms/enriches/calculates on some or all data, forwards to outbound pipe); (3) **Tester** (functional **`reduce`**, tests input against one or more criteria and conditionally emits or halts—e.g., data validation or a gate like *do not forward if order value is under $5*); and (4) **Consumer** (*sink*, pipeline endpoint that persists final results to a database or displays them on a UI).

Unidirectional simplicity drives remarkable **compositional reuse**. The authors recount the famous *"More Shell, Less Egg"* blog story (pp. 290–291): asked to read a text file, find the *n* most frequently used words, and print them ordered by frequency, **Donald Knuth** wrote **over 10 pages of Pascal** designing and documenting a brand-new algorithm—whereupon **Doug McIlroy** solved the exact problem with a **6-line Unix shell script** short enough for a social media post (`tr -cs A-Za-z '\n' | tr A-Z a-z | sort | uniq -c | sort -rn | sed ${1}q`).

**Pipes** (p. 291) form the unidirectional, point-to-point communication channel from one source filter to one target filter. Payloads may use any data format, but architects prefer **small payloads** to sustain high throughput and responsiveness. When filters are deployed as distributed services, pipes emit unidirectional remote calls via **REST, messaging, streaming**, or other remote protocols. Regardless of monolithic or distributed deployment, pipes can be **synchronous or asynchronous** (monolithic deployments use **threads** or **embedded messaging** for async pipes).

### Principle: Single-Purpose Stateless Filters Connected by Small, Strictly Unidirectional Pipes
- **Rule:** Keep every filter stateless and dedicated to exactly one role (Producer, Transformer, Tester, or Consumer), compose complex processing by chaining filters, and pass compact payloads strictly one way.
- **Rationale:** Stateless single-purpose filters can be reordered, replaced, or reused across pipelines without side effects, while small unidirectional payloads eliminate circular coupling and preserve throughput.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Defines Pipeline (Pipes and Filters) with Bash/Zsh, functional programming (`map`/`reduce`), and MapReduce analogies; clarifies it serves high-level business apps too (p. 288).
- Defines isomorphic shape as a single deployment unit with unidirectional point-to-point pipes (Figure 12-1), noting optional distributed deployment per filter/group (pp. 288–289).
- Specifies all four filter roles (Producer/source, Transformer/map, Tester/reduce with <$5 order example, Consumer/sink) and recounts Knuth's 10+ page Pascal vs. McIlroy's 6-line Unix shell script from 'More Shell, Less Egg' (pp. 289–291).
- Defines pipe semantics: unidirectional, point-to-point, small payloads preferred, sync or async via threads/embedded messaging (monolith) or REST/messaging/streaming (distributed) (p. 291).

**What we infer:**
- Keeping filter payloads immutable and versioned prevents hidden shared-memory coupling in monolithic Java/.NET pipelines where object references pass over in-process pipes.

*The Knuth vs. McIlroy 6-line shell script is directly cited from pp. 290–291; the invoice-validation pipeline example below is an original created example illustrating all four filter types.*

### Worked Example (Created): Book Benchmark (McIlroy's 6-Line Shell Pipeline) & Typed 4-Filter Order Pipeline
- **Scenario:** Comparing Donald Knuth's 10+ page Pascal program against Doug McIlroy's 6-line Unix pipeline (pp. 290–291), followed by an original business order pipeline illustrating all four filter types (Producer, Tester >= $5 gate, Transformer, Consumer).
- **Implementation:** Chain small, stateless, single-purpose filters via strictly unidirectional point-to-point pipes so each stage reads one compact payload and forwards only transformed or qualified records.

```text
# 1) Doug McIlroy's 6-line Unix shell pipeline (Book pp. 290-291):
tr -cs A-Za-z '\n' |   # Transformer: tokenize into 1 word per line
tr A-Z a-z         |   # Transformer: normalize to lowercase
sort               |   # Transformer: sort lexicographically
uniq -c            |   # Transformer/Reduce: count consecutive duplicates
sort -rn           |   # Transformer: sort descending by frequency
sed ${1}q              # Tester/Consumer: emit top N lines and stop

# 2) Created Example: 4-Filter Monolithic Order Pipeline (TypeScript)
const orderPipeline = (rawOrder: RawOrder) =>
  pipe(
    produceOrder(rawOrder),      // Producer (source)
    ensureMinOrderValue(5.00),   // Tester (halt if total < $5)
    enrichWithTaxAndFx,          // Transformer (map)
    persistToOrderLedger         // Consumer (sink)
  );
```

- **Outcome:** Each filter can be tested, swapped, or reused independently across pipelines without editing upstream or downstream stages as long as pipe contracts hold.

### How to Apply
1. Map the business workflow as a linear, one-way sequence of discrete transformations and gates.
2. Classify every step explicitly as Producer, Transformer, Tester, or Consumer; split any step combining two roles.
3. Define compact, explicit payload contracts for each pipe and choose sync (in-process call) vs. async (threads/embedded messaging or remote broker).
- **Where to use:** Any deterministic, ordered, step-by-step unidirectional data processing flow (CLI utilities, EDI, ETL, telemetry enrichment, fitness-function pipelines).
- **When NOT to use:** Interactive workflows requiring back-and-forth bidirectional negotiation between components or heavily branching non-deterministic workflows (prefer Event-Driven Architecture, Ch. 15).
- **Verification:** Can every component be assigned exactly one of the four filter roles with strictly unidirectional pipes and zero back-channels?

### Trade-Offs & Common Mistakes
- **Monolithic in-process pipes vs. distributed remote pipes (REST/messaging/streaming)** Monolithic pipes maximize simplicity, `$` cost, and throughput via compact in-memory calls or threads, but cap scalability, elasticity, and fault tolerance at 1★; distributed async pipes raise those operational ratings at the expense of cost, latency, and operational complexity.
- [Anti-pattern] Building a stateful Swiss-Army filter that validates, transforms, caches mutable state, and writes directly to a database in one component.
- [Anti-pattern] Passing huge unpruned payload graphs across every pipe hop, hurting throughput and coupling filters to irrelevant fields.

### Links
- [builds-on] **component-based-thinking/sec-8-1-component-scope-and-role**: Chapter 8 explains why even a single-class filter counts as an architectural component with a well-defined role and boundary.
- [contrasts-with] **layered-architecture/sec-10-1-topology-and-physical-variants**: Both are `$` technically partitioned monoliths (1 quantum), but Pipeline partitions by sequential filter roles rather than horizontal technical layers.

- **Search terms:** pipeline architecture pipes and filters producer transformer tester consumer map reduce unix shell bash zsh Donald Knuth Pascal Doug McIlroy More Shell Less Egg unidirectional point-to-point stateless filter

---

## §12.2 · Data Topologies, Cloud (AWS Step Functions), Four Common Risks & Tag Governance (pp. 292–298)

> **Plain idea:** Pipeline data topologies range from one monolithic database to one dedicated database per filter (as in a continuous fitness-function pipeline reading raw metrics, selection config, and writing analytics + graphical reports). In the cloud, pipelines run either as compact monoliths or distributed AWS Step Functions (Standard = exactly-once vs. Express = at-least-once Lambda steps), guarded against four key risks (filter overloading, bidirectional pipes, error recovery, and pipe-contract drift) using programmatic metadata tags (`@Filter`, `@FilterEntrypoint`) in Java or C#.

**Data Topologies (§12.3, pp. 292–293, Figure 12-2):** Because most pipelines deploy as monoliths, they often pair with a single monolithic database—yet the style comfortably spans **anywhere from a single database to one database per filter**. Figure 12-2 illustrates a production **continuous fitness-function** pipeline analyzing an operational characteristic (such as responsiveness or scalability): **Capture Raw Data** (producer) loads from a dedicated **Raw Data** database → **Time Series Selector** (transformer) reads time-window parameters from a separate **Selection Rules** config database → **Trend Analyzer** (transformer) computes trends and persists them to a dedicated **Analytics** database → **Graphing Tool** (consumer) renders the final graphical report.

**Cloud Considerations (§12.4, pp. 293–295):** Because pipelines are modular and typically compact, deploying all filters together as a **single cloud monolithic deployment unit** works very well. Alternatively, filters map naturally onto **distributed serverless or containerized functions**. On AWS, **AWS Step Functions** deploys each filter as an independent AWS Lambda task inside a state-machine workflow (pp. 294–295 shows the complete JSON state machine for the Figure 12-2 fitness-function pipeline: `Capture Raw Data` → `Time Series Selector` → `Trend Analyzer` → `Graphing Tool`, `"End": true`). Crucially, AWS Step Functions offers **two workflow modes**: **Standard** (each step executes **exactly once**) and **Express** (each step may execute **more than once**, requiring idempotent filters).

**Four Common Risks (§12.5, pp. 295–296):** (1) **Overloading filters with too much responsibility**—violates single-purpose separation and erodes the pipeline into an unstructured monolith; (2) **Introducing bidirectional communication between filters**—pipes MUST remain unidirectional only; needing back-and-forth calls signals either the wrong architecture style or poorly demarcated, overly complex filters; (3) **Error-handling conditions**—once a pipeline starts, gracefully exiting and recovering mid-stream is difficult, so architects must enumerate **all possible fatal error conditions upfront** before finalizing the architecture; and (4) **Managing pipe contracts between filters**—every pipe carries a data (and optional type) contract whose modification requires strict governance and regression testing so downstream filters do not break.

**Governance via Metadata Tags (§12.6, pp. 296–298):** Operational governance (responsiveness, scalability, availability) varies per use case, but structural governance centers on honoring each filter's role. Because it is very difficult to write an automated fitness function verifying whether a Producer is truly the pipeline entry point or whether a Tester genuinely performs conditional gating, Richards & Ford recommend **programmatic metadata tags**—implemented as **Java annotations** (`@Retention(RetentionPolicy.RUNTIME) @Target(ElementType.TYPE)`) and **C# custom attributes** (`[System.AttributeUsage(System.AttributeTargets.Class)]`). Two tags work together: `@Filter` carrying `enum FilterType { PRODUCER, TESTER, TRANSFORMER, CONSUMER }`, and `@FilterEntrypoint` marking the entry class of a multi-class filter component (e.g., annotating `TrendAnalyzerFilter` with `@FilterEntrypoint` and `@Filter(FilterType.TRANSFORMER)`). While tags do not mechanically block a developer from sneaking tester logic into a transformer, they make architectural intent explicit right in the code and enable tooling/review checks.

### Principle: Design Fatal Error Exits Upfront, Freeze Pipe Contracts & Tag Every Filter Entrypoint
- **Rule:** Annotate every filter component entrypoint with its exact `FilterType`, enforce strict contract tests on every pipe boundary, forbid reverse calls, and specify Standard (exactly-once) vs. Express (idempotent at-least-once) semantics in cloud workflows.
- **Rationale:** Explicit metadata and contract tests stop role creep and silent downstream breakage, while upfront error modeling prevents half-processed corrupted pipeline runs.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Illustrates single-DB to per-filter-DB topologies using the continuous fitness-function pipeline (Capture Raw Data, Time Series Selector + Selection Rules DB, Trend Analyzer + Analytics DB, Graphing Tool) in Figure 12-2 (pp. 292–293).
- Presents AWS Step Functions cloud deployment with Standard (exactly-once) vs. Express (may execute more than once) workflows and complete JSON state machine for Figure 12-2 (pp. 293–295).
- Lists all four common risks: overloading filters, bidirectional communication, fatal error handling/recovery, and managing pipe contracts (pp. 295–296).
- Provides Java `@Filter` / `@FilterEntrypoint` annotations and C# `[Filter]` / `[FilterEntrypoint]` custom attributes applied to `TrendAnalyzerFilter` (pp. 296–298).

**What we infer:**
- Pairing `@FilterEntrypoint` / `@Filter` annotations with an ArchUnit rule (e.g., disallowing `TESTER` filters from accessing write repositories or banning reverse package dependencies between pipeline stages) upgrades passive metadata into active CI governance.

*The AWS Step Functions state machine structure and Java/C# `@Filter` / `@FilterEntrypoint` tag definitions directly reflect the book's listings on pp. 294–298.*

### Worked Example (Created): AWS Step Functions Pipeline Definition & Java/C# `@Filter` Governance Tags (pp. 294–298)
- **Scenario:** Deploying the continuous scalability fitness-function pipeline (Figure 12-2) as four Lambda tasks in AWS Step Functions, and tagging the multi-class `TrendAnalyzerFilter` component in Java and C#.
- **Implementation:** Declare each filter as a Step Functions `Task` (choosing Standard for exactly-once or Express with idempotent writes), and annotate each filter's entry class with `@FilterEntrypoint` and `@Filter(FilterType.*)`.

```text
// 1) AWS Step Functions JSON (Standard = exactly-once; Express = at-least-once)
{
  "Comment": "Measure and analyze scalability trends.",
  "StartAt": "Capture Raw Data",
  "States": {
    "Capture Raw Data":     { "Type": "Task", "Resource": "arn:aws:lambda:region:acct:function:raw_data_capture",     "Next": "Time Series Selector" },
    "Time Series Selector": { "Type": "Task", "Resource": "arn:aws:lambda:region:acct:function:time_series_selector", "Next": "Trend Analyzer" },
    "Trend Analyzer":       { "Type": "Task", "Resource": "arn:aws:lambda:region:acct:function:trend_analyzer",       "Next": "Graphing Tool" },
    "Graphing Tool":        { "Type": "Task", "Resource": "arn:aws:lambda:region:acct:function:graphing_tool",        "End": true }
  }
}

// 2) Java Governance Tags (pp. 297-298; C# uses [AttributeUsage(AttributeTargets.Class)])
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
public @interface Filter {
  FilterType[] value();
  enum FilterType { PRODUCER, TESTER, TRANSFORMER, CONSUMER }
}
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
public @interface FilterEntrypoint {}

@FilterEntrypoint
@Filter(FilterType.TRANSFORMER)
public class TrendAnalyzerFilter { /* multi-class component entrypoint */ }
```

- **Outcome:** Cloud operators gain visual workflow execution and per-stage scaling while developers see explicit filter-role metadata directly on every multi-class filter entrypoint.

### How to Apply
1. Decide per-filter data isolation: keep one monolithic DB for simplicity, or give specialized filters (raw data, selection rules, analytics) dedicated stores.
2. Choose monolith-in-cloud vs. distributed AWS Step Functions (Standard for exactly-once; Express with idempotent consumers for high throughput).
3. Map all fatal error exit paths upfront, annotate every filter entrypoint with `@Filter`/`@FilterEntrypoint`, and regression-test every pipe contract change.
- **Where to use:** Cloud ETL, continuous fitness-function pipelines, and telemetry workflows where per-filter data ownership and clear role governance matter.
- **When NOT to use:** Ultra-low-latency synchronous APIs where serverless Step Functions transition overhead between tiny filters exceeds actual compute time.
- **Verification:** Are all fatal error conditions documented upfront, all pipe contracts version-tested, and every filter entrypoint tagged with `@FilterEntrypoint` + `@Filter`?

### Trade-Offs & Common Mistakes
- **AWS Step Functions Standard (exactly-once) vs. Express (may execute >1 time)** Standard simplifies filter logic by guaranteeing each step executes exactly once, whereas Express trades exactly-once semantics for higher throughput and lower per-execution cost—requiring idempotent downstream filters.
- [Anti-pattern] Adding bidirectional back-channels between filters when downstream filters need missing fields instead of enriching the forward pipe contract.
- [Anti-pattern] Overloading a single filter with both Tester branching and Transformer calculation, eroding the pipeline into an unstructured monolith.
- [Anti-pattern] Ignoring fatal error recovery until production, leaving half-processed runs with no clean exit or replay path.

### Links
- [implements] **measuring-governing-characteristics/sec-6-2-fitness-functions**: Figure 12-2 applies Pipeline directly to implement a continuous production fitness function measuring operational characteristics.
- [contrasts-with] **modular-monolith-architecture/sec-11-3-governance-teams-and-ratings**: Contrasts hard ArchUnit dependency rules in Modular Monoliths with metadata tag governance (`@Filter`) when behavioral filter roles resist pure package-level enforcement.

- **Search terms:** pipeline data topology continuous fitness function AWS Step Functions Standard exactly once Express idempotent Lambda common risks bidirectional error handling pipe contracts Java annotations @Filter @FilterEntrypoint C# custom attributes

---

## §12.3 · Team Topologies, 2e Characteristic Ratings, When to Use/Avoid & Kafka-to-MongoDB Case Study (pp. 298–307)

> **Plain idea:** Pipeline is team-topology agnostic (fitting Stream-aligned, Enabling, Complicated-subsystem, and Platform teams cleanly). Rated in the 2nd Edition as Cost `$`, Technical partitioning, 1 quantum, Simplicity 4★, Testability/Evolvability/Responsiveness 3★, Modularity/Maintainability/Deployability 2★, and Scalability/Elasticity/Fault tolerance 1★ (monolithic deployment), it dominates EDI, ETL, Apache Camel, and deterministic streaming telemetry like Kafka → Service Info Capture → Duration/Uptime filters → MongoDB.

**Team Topology Considerations (§12.7, pp. 298–300):** Unlike styles tied to one organizational shape, Pipeline is largely **team-topology agnostic** and supports all four Team Topologies well: (1) **Stream-aligned teams**—small, self-contained single flows align naturally with end-to-end stream ownership; (2) **Enabling teams**—high technical modularity lets specialists run experiments by inserting parallel filters without disrupting the main path (e.g., adding an alternative trend-analysis transformer after `Time Series Selector` sharing the same input without touching `Trend Analyzer`); (3) **Complicated-subsystem teams**—unidirectional handoffs isolate specialized mathematical/algorithmic logic cleanly inside one filter; and (4) **Platform teams**—leverage filter modularity through shared tools, services, APIs, and common tasks.

**2nd Edition Characteristic Ratings (§12.8, pp. 300–302, Figure 12-3 p. 301):** Pipeline is **technically partitioned** (by filter types) with **1 architectural quantum** in its standard monolithic form. Strengths: **Overall cost `$`**, **Simplicity (4★)**, and **Testability / Evolvability / Responsiveness (3★)**—slightly ahead of Layered Architecture on testability and evolvability because individual filters (e.g., `Duration Calculator` in Figure 12-4) can be edited or swapped in isolation. **Modularity, Maintainability, and Deployability sit at 2★** because monolithic deployment still entails ceremony, release risk, and full-unit regression scope. **Scalability, Elasticity, and Fault tolerance score 1★**: an out-of-memory crash in one small filter takes down the entire monolithic process, and monolithic restarts impose high **MTTR (startup measured in minutes)**. Distributing filters asynchronously across separate deployment units significantly raises scalability, elasticity, and fault tolerance—at the classic architectural trade-off of higher overall cost and lower simplicity.

**When to Use & When Not to Use (§12.8.1–12.8.2, pp. 302–303):** **Use** Pipeline for systems of any complexity with **distinct, ordered, deterministic, one-way processing steps**, especially under tight deadlines and budget constraints. **Do NOT use** monolithic Pipeline when high scalability, elasticity, or fault tolerance is mandatory (unless distributed), when components require **back-and-forth bidirectional communication**, or for **non-deterministic workflows**—attempting non-deterministic branching by piling up Tester filters over-complicates the architecture and hurts maintainability, testability, deployability, and reliability (use **Event-Driven Architecture, Ch. 15** instead).

**Industry Examples & Kafka-to-MongoDB Telemetry Case Study (§12.9, pp. 303–307, Figure 12-4 p. 305):** Classic real-world users include **EDI (Electronic Data Interchange)** document converters, **ETL (Extract, Transform, Load)** data tools, and enterprise orchestrators/mediators like **Apache Camel**. In **Figure 12-4**, service telemetry streams into **Apache Kafka**: (1) **Service Info Capture** (*producer*) subscribes to the Kafka topic and forwards payloads; (2) **Duration filter** (*tester*) checks whether the message carries service request duration (ms)—if yes, routes to **Duration Calculator** (*transformer*); if no, forwards to **Uptime filter** (*tester*); (3) **Uptime filter** (*tester*) checks whether the message relates to uptime metrics—if yes, routes to **Uptime Calculator** (*transformer*); if no, the pipeline terminates (`end`, irrelevant payload); (4) both calculators forward enriched metrics to **Database Output** (*consumer*), which persists them in **MongoDB**. Extending this pipeline for a new metric (e.g., *database connection wait time*) simply appends one new Tester + Transformer pair after `Uptime filter` without modifying existing filters.

### Principle: Match Deterministic One-Way Flows to Monolithic Pipelines—and Reserve EDA for Non-Determinism
- **Rule:** Choose Pipeline when processing is linear, deterministic, and budget-constrained; distribute filters asynchronously only if 1★ operational characteristics become real bottlenecks, and switch to Event-Driven Architecture if tester branching proliferates.
- **Rationale:** Preserves 4★ simplicity and `$` cost where they pay off most while preventing Pipeline from turning into an unmaintainable tangle of conditional Tester branches.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Shows Pipeline fits all four Team Topologies (Stream-aligned, Enabling with parallel experimental transformer example, Complicated-subsystem, Platform) (pp. 298–300).
- Publishes exact 2nd Edition ratings in Figure 12-3 (p. 301): Cost `$`, Technical, 1 quantum, Simplicity 4★, Modularity 2★, Maintainability 2★, Testability 3★, Deployability 2★, Evolvability 3★, Responsiveness 3★, Scalability 1★, Elasticity 1★, Fault tolerance 1★.
- Explains OOM full-unit crash and minutes-long MTTR for 1★ fault tolerance, and distributed async trade-off vs. cost/simplicity (p. 302).
- Cites EDI, ETL, Apache Camel, explicitly redirects non-deterministic workflows to Event-Driven Architecture (Ch. 15), and walks through the Kafka → MongoDB telemetry pipeline (Figure 12-4) plus extensibility for database connection wait time (pp. 302–307).

**What we infer:**
- If more than ~30–40% of filters in a business pipeline are conditional Testers routing across divergent branches, the workflow is effectively non-deterministic and should be re-evaluated as a Broker/Mediator Event-Driven Architecture.

*The Kafka-to-MongoDB telemetry topology and the database-connection-wait-time extension come directly from Figure 12-4 and pp. 304–306; the Apache Camel DSL snippet below is a created example illustrating the book's exact topology.*

### Worked Example (Created): Kafka Telemetry-to-MongoDB Pipeline (Figure 12-4) Expressed in Apache Camel Route DSL
- **Scenario:** Implementing the book's Figure 12-4 streaming telemetry pipeline—plus the chapter's proposed extensibility step for `dbWaitTime` (p. 306)—using Apache Camel (cited on p. 303).
- **Implementation:** Separate Kafka consumption (`Service Info Capture`), metric gating (`Duration filter`, `Uptime filter`, and new `DB wait` filter), metric calculation (`DurationCalculator`, `UptimeCalculator`), and MongoDB persistence (`Database Output`).

```text
// Created Example modeling FSA2 Figure 12-4 (p. 305) in Apache Camel DSL
from("kafka:service-telemetry")                          // Producer: Service Info Capture
  .choice()
    .when(simple("${header.metricType} == 'DURATION'"))  // Tester: Duration filter
      .bean(DurationCalculator.class)                    // Transformer: Duration Calculator
      .to("mongodb:telemetryDb?collection=metrics&operation=insert") // Consumer: DB Output
    .when(simple("${header.metricType} == 'UPTIME'"))    // Tester: Uptime filter
      .bean(UptimeCalculator.class)                      // Transformer: Uptime Calculator
      .to("mongodb:telemetryDb?collection=metrics&operation=insert")
    .when(simple("${header.metricType} == 'DB_WAIT'"))   // Extensibility (p. 306): DB wait filter
      .bean(DbWaitCalculator.class)
      .to("mongodb:telemetryDb?collection=metrics&operation=insert")
    .otherwise()
      .stop();                                           // End: drop irrelevant telemetry
```

- **Outcome:** Appending the new database-connection wait-time metric requires zero edits to `DurationCalculator` or `UptimeCalculator`, demonstrating Pipeline's 3★ evolvability and testability.

### How to Apply
1. Verify against Figure 12-3 that 1★ Scalability, Elasticity, and Fault Tolerance fit your SLA—or budget for distributed async filters.
2. Confirm the workflow is deterministic and unidirectional rather than conversational or heavily event-branching.
3. Assign end-to-end ownership to a Stream-aligned team while letting Enabling or Complicated-subsystem teams plug in experimental or specialized filters.
- **Where to use:** EDI document translators, ETL batch/stream jobs, Apache Camel integrations, and telemetry ingestion pipelines under tight budgets and deadlines.
- **When NOT to use:** Non-deterministic workflows (which devolve into Tester-filter spaghetti—use Event-Driven Architecture, Ch. 15) or 24x7 high-elasticity/fault-tolerant systems if kept monolithic.
- **Verification:** Have you confirmed that OOM blast radius and minutes-long monolithic MTTR are acceptable, and that Tester branching stays minimal and deterministic?

### Trade-Offs & Common Mistakes
- **Monolithic Pipeline (`$` cost, 4★ simplicity) vs. Distributed Async Pipeline** Keeping Pipeline monolithic preserves `$` cost and 4★ simplicity with 3★ testability/evolvability, while accepting 1★ scalability, elasticity, and fault tolerance (OOM kills entire unit; MTTR in minutes). Distributing filters asynchronously flips those operational limits upward while sacrificing cost and simplicity.
- [Anti-pattern] Simulating non-deterministic workflows by piling up cascading Tester filters, destroying maintainability, testability, deployability, and reliability.
- [Anti-pattern] Running a single-process monolithic pipeline on workloads with strict sub-second failover SLAs where one filter's OOM crashes the entire service.

### Links
- [contrasts-with] **layered-architecture/sec-10-3-governance-teams-ratings-and-use-cases**: Pipeline improves Testability (3★ vs. 2★) and Evolvability (3★ vs. 1★) over Layered Architecture while keeping `$` cost and 1 quantum.
- [contrasts-with] **modular-monolith-architecture/sec-11-3-governance-teams-and-ratings**: Contrasts technically partitioned filter pipelines (Simplicity 4★, Evolvability 3★) with domain-partitioned Modular Monoliths (Simplicity 5★, Evolvability 2★).

- **Search terms:** pipeline team topologies stream-aligned enabling complicated-subsystem platform 2e star ratings Figure 12-3 cost simplicity 4 stars testability evolvability responsiveness 3 stars scalability elasticity fault tolerance 1 star MTTR OOM EDI ETL Apache Camel Kafka MongoDB Duration Uptime filter

---

## All 4 Inspected Figures (Original Redraws)

### undefined (p. 289, PDF 289) — Basic Topology for Pipeline (Pipes and Filters) Architecture
- **What it shows:** Five autonomous single-purpose Filter components linked sequentially by unidirectional point-to-point Pipe arrows forming a one-way processing chain (Producer → Transformers → Tester → Consumer).
- **How to read:** Follow the directional Pipe arrows from the entry Producer filter through intermediate transformation/testing filters to the final Consumer filter; note that no arrow ever points backward.
- **Key insight:** Enforcing strictly one-way point-to-point pipes keeps every filter independent, stateless, and composable—preventing conversational coupling between stages.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-12-1.svg

```text
[Filter: Producer] --Pipe--> [Filter: Transformer] --Pipe--> [Filter: Transformer]
                                                                     |
                                                                    Pipe
                                                                     v
                             [Filter: Consumer] <--Pipe-- [Filter: Tester]
```

### undefined (p. 293, PDF 293) — Pipeline Data Topologies: Single or Per-Filter Databases
- **What it shows:** A production continuous fitness-function pipeline where Capture Raw Data (producer) reads a Raw Data DB, Time Series Selector (transformer) reads a Selection Rules DB, Trend Analyzer (transformer) writes to an Analytics DB, and Graphing Tool (consumer) outputs a Graph Report.
- **How to read:** Trace the horizontal pipeline flow from left to right while noticing each stage's independent vertical data attachment (read input DBs on the first two stages, persist analytics DB on stage 3, render visual report on stage 4).
- **Key insight:** Even within a monolithic pipeline, databases need not be monolithic—giving specialized filters dedicated stores decouples raw telemetry, configuration rules, and analytical projections.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-12-2.svg

```text
  [Raw Data DB]
        |
        v
[Capture Raw Data] --> [Time Series Selector] --> [Trend Analyzer] --> [Graphing Tool]
                                ^                        |                    |
                                |                        v                    v
                       [Selection Rules DB]        [Analytics DB]      [Graph Report]
```

### undefined (p. 301, PDF 301) — Pipeline Architecture: 2nd Edition Characteristic Ratings
- **What it shows:** Exact 2nd Edition star-rating scorecard for Pipeline Architecture: Cost $, Technical partitioning, 1 quantum, Simplicity 4★, Testability 3★, Evolvability 3★, Responsiveness 3★, Modularity 2★, Maintainability 2★, Deployability 2★, Scalability 1★, Elasticity 1★, Fault tolerance 1★.
- **How to read:** Compare the strong structural simplicity and low cost on the left against the 3★ engineering/responsiveness ratings and the 1★ operational ceilings (scalability, elasticity, fault tolerance) on the right.
- **Key insight:** Monolithic pipelines beat Layered Architecture on Testability (3★) and Evolvability (3★) while staying `$` cheap, but lifting 1★ operational limits requires distributing filters asynchronously at higher cost and complexity.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-12-3.svg

```text
Cost: $ | Partition: Technical | Quanta: 1
Simplicity: 4/5 | Modularity: 2/5 | Maintainability: 2/5
Testability: 3/5 | Deployability: 2/5 | Evolvability: 3/5
Responsiveness: 3/5 | Scalability: 1/5 | Elasticity: 1/5 | Fault tolerance: 1/5
```

### undefined (p. 305, PDF 305) — Pipeline Architecture Example: Kafka Telemetry to MongoDB
- **What it shows:** Streaming telemetry pipeline from Kafka → Service Info Capture (producer) → Duration filter (tester) → Uptime filter (tester) → end, branching conditionally down to Duration Calculator (transformer) and Uptime Calculator (transformer), both feeding Database Output (consumer) → MongoDB.
- **How to read:** Follow solid arrows for unconditional forward flow and dashed arrows out of the two Tester filters showing conditional dispatch to metric calculators vs. passing unmatched events forward until `end`.
- **Key insight:** Separating Kafka ingestion, metric qualification (testers), metric calculation (transformers), and MongoDB persistence (consumer) lets teams append new metrics (such as DB wait time) without modifying existing calculators.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-12-4.svg

```text
[Kafka] -> [Service Info Capture (producer)] -> [Duration filter (tester)] - -> [Uptime filter (tester)] - -> end
                                                       |                                |
                                                       v                                v
                                              [Duration Calculator]            [Uptime Calculator]
                                                  (transformer)                    (transformer)
                                                       \________________ ______________/
                                                                        v
                                                            [Database Output (consumer)] -> [MongoDB]
```
