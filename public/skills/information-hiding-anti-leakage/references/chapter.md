# Reference Chapters for `information-hiding-anti-leakage`

## Ch. 5: Information Hiding (and Leakage)

- **Book:** A Philosophy of Software Design (APOSD)
- **Part:** II · Deep Modules, Abstraction & Boundaries
- **Pages:** pp. 44–53
- **Focus:** Information Hiding vs. Leakage
- **URL:** https://software-engineering-brain.vercel.app/books/philosophy-design#information-hiding-and-leakage

> **Core idea:** Deep modules arise from encapsulating design decisions inside a single module (Parnas's information hiding); organizing code by execution order ('temporal decomposition') causes information leakage across classes and destroys modularity.

### Section-by-Section Map

- **5.1 · Information Hiding (Not Just Private Keywords):** Building on David Parnas's 1972 paper, each module encapsulates key design decisions (data structures, algorithms, page sizes, protocol details, domain assumptions) inside its implementation rather than its interface. Declaring fields private is NOT information hiding if getters/setters still expose them; partial information hiding via separate rare-use methods also reduces cognitive load.
  - Information hiding simultaneously simplifies interfaces (lower cognitive load) and isolates future changes to one module.
  - Private fields paired with public getters/setters still leak representation just as badly as public fields.
- **5.2 · Information Leakage & Back-Door Leakage:** Information leakage occurs whenever one design decision is reflected in multiple modules—either visibly through an interface or invisibly via 'back-door leakage' (e.g., separate FileReader and FileWriter classes both hardcoding the same file format). Fix leakage by merging tightly coupled classes or extracting one deep class that hides the shared knowledge.
  - Red Flag — Information Leakage: back-door leakage is worse than interface leakage because the coupling is invisible.
  - Extracting a shared helper only fixes leakage if the new class hides the details behind a genuinely simpler interface.
- **5.3 · Temporal Decomposition:** Temporal decomposition splits modules according to runtime execution order ('first read, then modify, then write'). Because the same knowledge (such as a file or wire format) is needed at multiple stages, temporal decomposition systematically causes information leakage. Decompose around pieces of knowledge, not chronological steps.
  - Red Flag — Temporal Decomposition: code structure mirroring execution sequence usually duplicates format/protocol knowledge.
  - Combine reading and writing of a format in one module used during both execution phases.
- **5.4 · HTTP Server Case Studies (Too Many Classes, Parameters & Defaults):** Using CS 190 HTTP server projects, Ousterhout illustrates four lessons: (1) splitting socket reading and HTTP parsing into two classes leaks Content-Length parsing across both—merge them into one deeper class; (2) hide URL encoding and query-vs-body parameter origin; (3) never return internal Map<String,String> via getParams()—expose getParameter(name) and getIntParameter(name) instead; (4) compute HTTP response version and Date headers automatically as defaults so classes 'do the right thing' without overexposing rare options.
  - Making a class slightly larger often deepens it by eliminating cross-class leakage and raising the abstraction level.
  - Avoid returning internal data structures (e.g., internal Map); expose typed query methods instead.
  - Red Flag — Overexposure: forcing common-case callers to pass or learn rarely customized details (like HTTP response version or Date).
- **5.8 · Information Hiding Within a Class & Taking It Too Far:** Apply information hiding internally too: structure private methods to encapsulate sub-capabilities and restrict how many methods touch each instance variable. However, never hide information that callers genuinely need (such as workload-specific performance tuning knobs that cannot be auto-tuned); minimize what must be exposed, then expose what remains cleanly.
  - Minimize the blast radius of instance variables inside a class just as you minimize public APIs across classes.
  - Taking it too far: hiding genuinely needed caller configuration causes obscurity rather than elegance.

### Theoretical Foundation

Information hiding—originally articulated by David Parnas in 1972—is the primary engine for building deep modules. Each module should own a cohesive set of design secrets (file formats, wire encodings, memory layouts, caching policies) that never escape its boundary. When a secret changes, only one module changes. Crucially, Ousterhout dispels the misconception that language visibility (`private`) equals information hiding: exposing internal collections via getters (`getParams()` returning `Map<String, String>`) leaks internal representation, forces multi-step caller code, and invites accidental mutation.

The most common enemy of information hiding is temporal decomposition. Because humans naturally think chronologically ('Step 1: read bytes from TCP socket; Step 2: parse HTTP request'), engineers routinely create one class per pipeline stage. Yet HTTP framing depends on parsing headers like `Content-Length`, so both the reader and the parser must understand HTTP syntax—classic back-door leakage. Merging reading and parsing into one `HttpRequest` module eliminates duplicated parsing logic, shrinks the external API from two ordered calls to one, and deepens the module.

Equally powerful is partial information hiding via sensible defaults. When an HTTP response automatically inherits the request's protocol version and populates the `Date` header, common callers never even learn those fields exist—avoiding the Overexposure Red Flag while still offering override hooks for rare edge cases.

### Principles & Heuristics

- **Decompose by Knowledge, Not by Time:** Group code that depends on the same format, protocol, or design secret into a single module—even if executed at different times (read vs. write). *(Prevents back-door information leakage and guarantees format changes touch only one module.)*
- **Do the Right Thing Automatically (Defaults):** Infer obvious values and apply sensible defaults internally so callers only configure rare exceptions. *(Eliminates overexposure and shrinks effective interface complexity for the vast majority of users.)*

### Inspected Diagrams & Visual Models

#### Figure 5.1 (p. 48) — HTTP POST Request Wire Format Anatomy

- **What it shows:** An annotated HTTP/1.1 POST request sent over TCP showing: Method (POST), URL (/comments/create), Query Parameter (photo_id=246), Protocol Version (HTTP/1.1), Headers (Host, User-Agent, Accept, Content-Length: 40), empty separator line, and URL-encoded Body parameters (comment=What+a+cute+baby%21&priority=low).
- **Key insight:** Because determining message length requires parsing Content-Length headers and parameters live in both URL and URL-encoded body, reading, parsing, and decoding HTTP belong inside one deep module rather than temporally split classes.

```text
  Method        URL          Query Param   Version
    |            |                |           |
  POST /comments/create?photo_id=246 HTTP/1.1
  Host: www.example.com                       \
  Accept-Charset: ISO-8859-1,utf-8             } Headers (Content-Length
  Content-Length: 40                          /  needed just to read body!)

  comment=What+a+cute+baby%21&priority=low  <-- Body (URL-encoded params)
  ========================================================================
  => Hide framing + header parsing + URL-decoding + query/body merge in ONE class.
```

### Worked Practical Examples

#### Deepening HTTPRequest: Fixing Temporal Decomposition & Leaked Internal Map

- **Scenario:** An HTTP server splits reading and parsing into SocketRequestReader and HttpRequestParser, exposes getParams() returning its internal Map, and forces callers to pass HTTP/1.1 and Date when creating responses.
- **Implementation:** Merge reading + parsing + URL-decoding into one HttpRequest class with typed parameter getters, and auto-populate protocol version and Date inside HttpResponse.

```text
// BEFORE: Temporal decomposition + leaked internal Map + overexposure
String raw = new SocketRequestReader(socket).read();
HttpRequest req = new HttpRequestParser().parse(raw);
int photoId = Integer.parseInt(req.getParams().get("photo_id")); // leaks Map + conversion
HttpResponse res = new HttpResponse("HTTP/1.1", Instant.now(), 200, body); // overexposed!

// AFTER: Single deep module with information hiding + sensible defaults
HttpRequest req = HttpRequest.readFrom(socket); // reads, parses headers/body, URL-decodes
int photoId = req.getIntParameter("photo_id"); // hides Map storage + string->int parsing
String comment = req.getParameter("comment");  // hides query-vs-body & URL-encoding
HttpResponse res = req.createResponse(200, body); // inherits version + sets Date automatically
```

- **Outcome:** Eliminates duplicated HTTP header parsing, hides internal storage so it can be optimized later, and cuts caller boilerplate in half.

### How to Apply

1. List every design secret (wire format, schema, encoding, algorithm, caching policy) in your feature.
2. Verify that each secret lives inside exactly ONE module; if two modules share a secret (e.g., Reader and Writer), merge them or isolate the secret behind a deep abstraction.
3. Audit every public getter: replace methods returning raw internal collections (`getParams()`, `getList()`) with intention-revealing query/action methods.
4. Audit every constructor/method parameter: infer or default anything the module can determine on its own so common callers never pass it.

- **Where to use:** Protocol parsers/serializers, file format codecs, API clients/servers, configuration loaders, and domain aggregates.
- **When to avoid:** Do not hide parameters that genuinely vary by caller workload and cannot be inferred automatically (e.g., explicit business SLAs or domain-specific tuning thresholds).
- **Verification check:** Ask: 'If our wire format or internal map representation changes tomorrow, how many classes must be edited?' If the answer is >1, you have information leakage.

### Engineering Trade-Offs

- **Merge Reader + Writer into one class vs. keep pipeline stages separate?** Separate pipeline stages ONLY when each stage operates on completely different knowledge (e.g., a generic byte transport vs. an application-level JSON codec). Whenever two stages share format knowledge, temporal separation leaks details and should be unified.
- **Automatic defaults vs. explicit caller control?** Provide automatic defaults on the primary path and expose explicit overrides via secondary methods/options. Callers get zero-friction simplicity in the 95% case and full control in the 5% case.

### Anti-Patterns & AI-Era Traps

- Temporal decomposition: creating ReadConfigClass, ValidateConfigClass, and WriteConfigClass that all hardcode the same YAML/JSON keys.
- Returning mutable internal collections (e.g., `Map<String, String> getParams()`) directly from a class.
- AI-coding trap: asking an LLM to 'implement a clean pipeline' frequently triggers step-by-step temporal decomposition with duplicated schema knowledge across files.

### Big-Picture Connections

- **fundamentos-arq** (Connascence & architectural encapsulation): Back-door information leakage corresponds directly to high-strength connascence (of meaning, algorithm, or format) across component boundaries in Richards & Ford.
- **pragmatic-programmer** (DRY — Single authoritative representation of knowledge): Information leakage is a direct violation of Hunt & Thomas's DRY principle: knowledge—not just identical lines of code—must live in a single authoritative module.

---

## Ch. 7: Different Layer, Different Abstraction

- **Book:** A Philosophy of Software Design (APOSD)
- **Part:** II · Deep Modules, Abstraction & Boundaries
- **Pages:** pp. 65–74
- **Focus:** Layer Boundaries & Pass-Throughs
- **URL:** https://software-engineering-brain.vercel.app/books/philosophy-design#different-layer-different-abstraction

> **Core idea:** Every layer in a well-designed system must present a genuinely different abstraction from the layers above and below it; pass-through methods, shallow decorators, and pass-through variables are red flags that an element adds complexity without contributing abstraction.

### Section-by-Section Map

- **7.1 · Pass-Through Methods & Blurred Responsibilities:** A pass-through method does nothing except forward its arguments to another method with a similar or identical signature (like 13 of 15 methods in a student's TextDocument delegating to TextArea). Pass-throughs make classes shallower, create tight signature dependencies, and signal confusion over class responsibilities. Fix them by exposing the lower class directly, redistributing responsibilities, or merging the classes.
  - Red Flag — Pass-Through Method: the interface to a capability should live in the same class that implements it.
  - Three fixes (Fig 7.1): call C2 directly (b), redistribute responsibilities between C1 and C2 (c), or merge C1 and C2 (d).
- **7.2 · When Is Interface Duplication OK? (Dispatchers & Drivers):** Matching signatures across methods are fine whenever each method contributes substantial distinct functionality. Two prime examples are dispatchers (e.g., an HTTP router examining a URL and dispatching to one of many handlers with the same signature) and peer implementations of a shared interface (e.g., OS disk drivers in the same layer that reduce cognitive load via consistency).
  - Dispatchers provide genuine routing logic even though they forward arguments to handlers with identical signatures.
  - Multiple same-layer implementations of one interface reduce cognitive load—unlike vertical pass-through chains.
- **7.3 · Decorators (Wrappers) & Their Alternatives:** The Decorator pattern (e.g., Java BufferedInputStream or ScrollableWindow) duplicates APIs vertically and breeds shallow classes full of pass-through boilerplate. Before reaching for a decorator, consider adding the feature directly to the base class, merging it into the specific use case, consolidating into an existing decorator, or building an independent non-wrapping class. Wrappers are rarely justified except when adapting an unmodifiable external interface.
  - Decorators tend to be shallow and multiply boilerplate; check four alternatives before wrapping an existing API.
  - Legitimate niche: adapting a third-party class whose interface you cannot modify.
- **7.4 · Interface vs. Implementation Abstraction Gap:** The 'different layer, different abstraction' rule also applies between a class's public interface and its internal data structure. In the text editor, storing text internally as lines while exposing a line-oriented API (`getLine`, `putLine`) made the class shallow and forced UI callers to split/join lines. Keeping line-based storage internally while exposing a character-range interface creates real depth.
  - If a class's public interface mirrors its internal data representation, the class is probably shallow.
  - The gap between internal representation (lines) and external abstraction (arbitrary character ranges) IS the value the module provides.
- **7.5 · Pass-Through Variables & The Context Object:** A pass-through variable (such as TLS `cert` threaded from `main` through `m1` and `m2` down to `m3`) forces every intermediate method to know about state it does not use and amplifies changes whenever new config arrives. Alternatives include storing it in an already-shared object, using a global variable (breaks multi-instance testing), or introducing an immutable per-instance `Context` object stored in major objects' constructors.
  - Context objects consolidate instance-global state (config, certs, timeouts, metrics) while allowing multiple isolated instances in tests.
  - Discipline required: keep Context fields immutable and avoid letting Context devolve into an undocumented grab-bag.

### Theoretical Foundation

Every piece of design infrastructure—an extra layer, class, method, wrapper, or parameter—carries an unavoidable complexity cost because engineers must learn and navigate it. Therefore, any layer that merely echoes the abstraction below it yields a net negative return. Classic layered systems prove the rule: a filesystem shifts from variable-length byte files -> fixed-size cached disk blocks -> device driver block transfers; TCP shifts from reliable ordered byte streams -> unreliable bounded network packets.

Two structural smells betray violated layer abstraction: pass-through methods (vertical forwarding without new behavior, frequently produced by overused Decorators or muddled class boundaries) and pass-through variables (parameters plumbed through uninvolved intermediate call frames). Notice how this same principle governs the boundary inside a single class: if your public API exposes the same abstraction as your internal storage (line-oriented API over line-oriented arrays), the class is shallow and pushes transformation logic onto every caller.

For unavoidable cross-cutting instance state like TLS certificates, timeouts, and metrics, Ousterhout favors a per-instance Context object stored as a field via object constructors rather than method-level plumbing or process globals—acknowledging openly that Contexts are an imperfect trade-off requiring immutability and discipline to avoid becoming hidden globals.

### Principles & Heuristics

- **Different Layer, Different Abstraction:** Ensure every layer crossing (and the gap between a module's interface and implementation) transforms the abstraction meaningfully instead of forwarding identical APIs. *(Every layer adds interface complexity; without a genuine abstraction shift, the layer provides negative leverage.)*
- **Eliminate Pass-Through Plumbing via Clear Ownership or Context:** Remove pass-through methods by reassigning or merging class ownership, and replace long chains of pass-through variables with a shared object or immutable per-instance Context. *(Prevents intermediate layers from acquiring irrelevant dependencies and change amplification.)*

### Inspected Diagrams & Visual Models

#### Figure 7.1 (p. 68) — Eliminating Pass-Through Methods Across Classes C1 and C2

- **What it shows:** Four panels showing method signatures (square, star, circle, pentagon, diamond) across classes C1 and C2: (a) C1 has three pass-through methods (star, circle, pentagon) merely forwarding to identical signatures in C2; (b) callers invoke C2 directly for star/circle/pentagon; (c) responsibilities are redistributed so C1 owns square+star and C2 owns circle+pentagon+diamond with no pass-throughs; (d) C1 and C2 are merged into one class.
- **Key insight:** Pass-through methods are never fixed by renaming them—they require restructuring class ownership via direct exposure, redistribution, or merging.

```text
  (a) Pass-through smell          (b) Expose C2 directly       (c) Redistribute        (d) Merge C1+C2
    |    |    |    |                |      |    |    |    |      |    |    |    |    |   |  |  |  |  |
  C1[sq][* ][o ][p ]              C1[sq]   |    |    |    |    C1[sq][* ] C2[o ][p ][x] C1[sq][*][o][p][x]
         |    |    |   |                   v    v    v    v
  C2    [* ][o ][p ][x]                 C2[* ][o ][p ][x]
  (3 useless forwards!)            (Clean: 0 pass-throughs)     (Distinct roles!)        (One deep class)
```

#### Figure 7.2 (p. 72) — Four Techniques for Handling a Pass-Through Variable (cert)

- **What it shows:** Four call chains from main(argc, argv) -> m1 -> m2 -> m3 -> openSocket(cert): (a) cert passed explicitly through m1 and m2; (b) cert stored in an already-shared object {x, y, cert} accessible to main and m3; (c) cert stored in a global variable; (d) cert stored in an instance Context object {timeout, metrics, cert} referenced by major objects.
- **Key insight:** Storing system-wide instance state in an immutable Context object eliminates intermediate parameter pollution while preserving multi-instance testability that global variables break.

```text
  (a) Pass-through param       (b) Shared object        (c) Global var (avoid)    (d) Context object (preferred)
  main()                       main()                   main()                    main()
    | cert                       |   \                    |   \                     |   \
  m1(cert)                     m1()  [shared: x,y,cert] m1()  (global cert)       m1()  [Context: timeout,
    | cert                       |   /                    |   /                     |   /  metrics, cert]
  m2(cert)                     m2() /                   m2() /                    m2() /
    | cert                       | /                      | /                       | /
  m3(cert)->openSocket(cert)   m3()->openSocket(o.cert) m3()->openSocket(cert)    m3()->openSocket(ctx.cert)
```

### Worked Practical Examples

#### Collapsing Pass-Through Service Layers & Threading TLS Config via Immutable Context

- **Scenario:** An OrderController calls OrderService which merely forwards 11 identical methods to OrderRepository, while `tlsCert` and `requestTimeoutMs` are passed through 6 intermediate function parameters.
- **Implementation:** Merge the pass-through service layer into a single deep domain module (or expose repository directly where no domain logic exists) and inject an immutable `AppContext` via object constructors.

```text
// BEFORE: Pass-through layer + pass-through variable chain
class OrderService {
  getOrder(id: string, cert: TlsCert, timeoutMs: number) {
    return this.repo.getOrder(id, cert, timeoutMs); // pure pass-through!
  }
}

// AFTER: Distinct abstraction + immutable per-instance Context stored in constructor
interface AppContext {
  readonly tlsCert: TlsCert;
  readonly timeoutMs: number;
  readonly metrics: MetricsSink;
}
class OrderStore {
  constructor(private readonly ctx: AppContext) {} // ctx passed ONLY in constructors
  // Deep operation: handles caching, retry, and TLS socket using this.ctx internally
  async fetchWithItems(orderId: string): Promise<OrderAggregate> {
    return openSocket(this.ctx.tlsCert, this.ctx.timeoutMs).queryOrder(orderId);
  }
}
```

- **Outcome:** Eliminates an entire redundant layer of forwarding methods and removes cross-cutting config parameters from every intermediate method signature.

### How to Apply

1. Audit adjacent classes in your call graph: flag any method whose body just calls another method with almost the same signature.
2. For each pass-through cluster, choose one of Figure 7.1's fixes: expose the lower class directly, redistribute responsibilities cleanly, or merge the classes.
3. Before writing a Decorator/Wrapper class, test all 4 alternatives (add to base class, merge with caller use case, combine into existing decorator, or build standalone).
4. Replace multi-hop pass-through variables with an already-shared object or an immutable per-instance Context injected in constructors.

- **Where to use:** Layered web backends (Controller -> Service -> Manager -> DAO), SDK wrappers, RPC/middleware stacks, and long call chains carrying config/auth/tracing state.
- **When to avoid:** Do not remove genuine dispatchers/routers or legitimate anti-corruption wrappers around third-party APIs you cannot modify.
- **Verification check:** Tracing a typical request from top to bottom shows the abstraction level changing at every layer boundary, with zero classes where >30% of public methods are pass-throughs.

### Engineering Trade-Offs

- **Context object vs. explicit parameter passing?** Explicit parameters make dependencies obvious when only 1–2 hops deep; beyond 3+ intermediate uninvolved layers, a disciplined, immutable Context object dramatically reduces signature churn and cognitive noise.
- **Strict layered architecture vs. letting callers skip redundant layers?** Mandatory 'closed layer' dogma breeds pass-through methods (the 'lasagna' or sinkhole anti-pattern). Letting callers access a lower module directly (Fig 7.1b) is cleaner whenever an upper layer adds zero abstraction.

### Anti-Patterns & AI-Era Traps

- Boilerplate 'Controller -> Service -> Manager -> Repository' chains where middle layers only forward calls verbatim.
- Creating a new Decorator class for every tiny cross-cutting option (caching, logging, retries, buffering).
- Letting a Context object grow into a mutable, undocumented god-bag of random state.
- AI-coding trap: LLMs love scaffolding 'clean architecture' boilerplate layers full of 1-to-1 pass-through methods unless explicitly constrained.

### Big-Picture Connections

- **fundamentos-arq** (Architecture Sinkhole Anti-Pattern in Layered Architecture): Ousterhout's pass-through methods at the class level are the exact micro-level twin of Richards & Ford's Architecture Sinkhole anti-pattern in Layered Architecture.
- **legacy-code** (Replacing process globals with injectable seams/context): Ousterhout's per-instance Context object directly solves Feathers' testability problem with global state, enabling parallel isolated tests.

---

## Ch. 9: Better Together Or Better Apart?

- **Book:** A Philosophy of Software Design (APOSD)
- **Part:** II · Deep Modules, Abstraction & Boundaries
- **Pages:** pp. 79–90
- **Focus:** Cohesion, Merging & Splitting
- **URL:** https://software-engineering-brain.vercel.app/books/philosophy-design#better-together-or-better-apart

> **Core idea:** Subdividing code always adds interface and separation overhead, so bring pieces together when they share information, simplify interfaces, or eliminate repetition—and split methods only for cleaner abstractions, never merely for short line counts (a direct critique of Clean Code).

### Section-by-Section Map

- **9.1 · The Hidden Costs of Subdivision & Four Signals of Relatedness:** Subdivision is not free: it increases component and interface counts, adds coordination code, physically separates interdependent code (causing back-and-forth flipping and missed dependencies), and often introduces duplication. Two pieces belong together when they share information, are used together bidirectionally, overlap conceptually under a clean category, or cannot be understood independently.
  - Co-usage justifies merging ONLY if bidirectional (block cache always uses hash table, but hash tables don't need block caches -> keep apart).
  - Physical separation is wonderful for independent components and harmful for coupled ones.
- **9.2 · Four Structural Rules: Shared Info, Simpler Interface, Repetition & General/Special Split:** Bring code together if (9.1) it shares secret knowledge (HTTP reading + parsing), (9.2) merging eliminates intermediate interfaces or enables automatic defaults (Java FileInputStream + BufferedInputStream), or (9.3) it removes nontrivial repetition—either by extracting a clean helper with a simple signature or consolidating error-handling tails via a single exit label (`goto packetTooShort` in C/C++, Figs 9.1–9.2). Separate (9.4) general-purpose mechanisms from special-purpose policies.
  - Red Flag — Repetition: recurring nontrivial code blocks mean you haven't found the right abstraction yet.
  - Red Flag — Special-General Mixture: mixing use-case specialization into a general mechanism causes leakage.
  - Controlled forward `goto` to a shared error/cleanup tail eliminates repetition cleanly in languages like C/C++.
- **9.5 · Worked Contrast: Cursor/Selection (Apart) vs. NetworkErrorLogger (Together):** Two concrete student projects prove why decisions must follow complexity, not reflex. Combining insertion cursor and selection into one object required awkward boolean flags and gave the UI no simplification; separating them into one generic `Position` class (1 Position for cursor, 2 for selection) simplified everything. Conversely, extracting one-line error logs into a separate `NetworkErrorLogger` class created shallow, single-use conjoined methods that belonged inline at each catch site.
  - Separate Selection and Cursor -> both reduce cleanly to a reusable `Position` primitive.
  - Inline shallow single-use `NetworkErrorLogger` methods -> removes useless interfaces and flipping back and forth.
- **9.7 · Splitting & Joining Methods + Direct Critique of Clean Code:** Length alone is rarely a valid reason to split a method: a 100-line deep method with a simple signature and sequential blocks is far better than ten conjoined 10-line helpers. Split a method only by extracting a cleanly independent, general subtask (Fig 9.3b) or—rarely—splitting unrelated responsibilities into simpler independent APIs (Fig 9.3c), never into shallow conjoined fragments (Fig 9.3d). Ousterhout explicitly rebuts Robert Martin's Clean Code ('functions should be <10 lines'): depth beats length; never sacrifice depth for brevity.
  - Each method should do one thing and do it completely; depth matters far more than line count.
  - Red Flag — Conjoined Methods: if you must flip back and forth between parent and child to understand either one, the split made things worse.
  - APOSD vs. Clean Code: once a method is a few dozen lines, splitting it into 3–5 line fragments destroys independence and multiplies interfaces.

### Theoretical Foundation

Deciding whether two pieces of logic belong together or apart is the core decision of modular decomposition at every granularity (methods, classes, services). Conventional advice treats splitting as an unconditional good, ignoring four real costs of subdivision: extra components/interfaces to remember, coordination glue code, physical separation that hides couplings, and duplicated logic.

Ousterhout replaces vague intuition with concrete complexity criteria. Merge when code shares secret knowledge (like HTTP framing and header parsing), when combining simplifies caller interfaces or enables automatic defaults, or when joining eliminates nontrivial repetition. Split when separating a general-purpose mechanism from special-purpose use cases, or when extracting a genuinely independent subtask whose implementation the parent reader can ignore completely.

This leads to the book's most famous clash with Robert C. Martin's Clean Code. While Clean Code insists functions should be tiny (<10 lines, 1-line `if` bodies calling helper functions), Ousterhout argues that extreme length-based splitting creates 'Conjoined Methods'—shallow fragments that cannot be understood independently, forcing readers to bounce across a file like a pinball. First make methods deep and cohesive; only then shorten them if doing so preserves or improves abstraction.

### Principles & Heuristics

- **Depth Beats Length (Never Sacrifice Depth for Short Functions):** Keep cohesive logic together in one deep method rather than splitting by arbitrary line limits into shallow, conjoined methods. *(Reading one clear 80-line method top-to-bottom imposes far lower cognitive load than jumping across 10 tightly coupled 8-line methods.)*
- **Split Only for Independent Abstractions; Merge Shared Secrets:** Merge modules that share hidden information, simplify caller APIs, or remove repetition; split only to separate general vs. special code or extract a standalone subtask. *(Every split introduces interface overhead that must be paid back by genuine independence and information hiding.)*

### Inspected Diagrams & Visual Models

#### Figure 9.1 (p. 83) — Repetition Red Flag: Duplicated Packet-Too-Short Logging in Switch Cases

- **What it shows:** C++ switch statement over `common->opcode` (`DATA`, `GRANT`, `RESEND`), where every case casts a header, checks `if (header == NULL)`, and duplicates the exact same 4-line `LOG(WARNING, "%s packet from %s too short (%u bytes)", ...)` + `return;` block.
- **Key insight:** Duplicated multi-line error/cleanup blocks clutter the main control flow and amplify maintenance changes whenever logging format changes.

```text
  switch (common->opcode) {
    case DATA:   if (!hdr) { LOG(WARNING, "...too short..."); return; } // DUPLICATED!
    case GRANT:  if (!hdr) { LOG(WARNING, "...too short..."); return; } // DUPLICATED!
    case RESEND: if (!hdr) { LOG(WARNING, "...too short..."); return; } // DUPLICATED!
  }
```

#### Figure 9.2 (p. 84) — Eliminating Duplication via Single Consolidated Error Exit (`goto packetTooShort`)

- **What it shows:** Reorganized version of Figure 9.1 where each `if (header == NULL)` executes `goto packetTooShort;`, jumping to a single shared `packetTooShort:` label at the end of the function containing the one `LOG(WARNING, ...)` and `return;`.
- **Key insight:** A disciplined forward-only escape to a single shared error/cleanup tail eliminates duplication without inventing awkward helper signatures.

```text
  switch (common->opcode) {
    case DATA:   if (!hdr) goto packetTooShort;
    case GRANT:  if (!hdr) goto packetTooShort;
    case RESEND: if (!hdr) goto packetTooShort;
  }
  ...
  packetTooShort:
    LOG(WARNING, "%s packet from %s too short (%u bytes)", ...);
    return; // Single authoritative copy!
```

#### Figure 9.3 (p. 88) — Method Splitting Topologies: Valid Splits vs. Shallow Fragmentation

- **What it shows:** Four diagrams using deep/shallow rectangles under Callers: (a) one deep original method; (b) extracting a cleanly separable child subtask called by the parent (parent interface unchanged — best split); (c) dividing into two independent caller-facing methods ('rarely works'); (d) splitting into multiple shallow interdependent methods ('avoid!').
- **Key insight:** Good method decomposition preserves caller simplicity by extracting independent, reusable child subtasks (b), rather than shattering one deep method into shallow conjoined pieces (d).

```text
    Callers          Callers            Callers               Callers
       |                |               /     \            /     |     \
  [=========]      [=========]      [====]   [====]     [====] [====] [====]
  |  Deep   |      | Parent  |      | M1 |   | M2 |     | S1 | | S2 | | S3 |
  | Method  |      |    |    |      +----+   +----+     +----+ +----+ +----+
  +---------+      +----|----+     (rarely works:       (AVOID! Shallow &
      (a)               v           callers juggle 2)    conjoined methods)
                    [=======]
                    | Child | (b) BEST: clean standalone subtask
                    +-------+
```

### Worked Practical Examples

#### Eliminating Conjoined Single-Use Logger Methods & Replacing Combined SelectionCursor

- **Scenario:** A codebase extracts single-line catch-block logs into `NetworkErrorLogger.logRpcOpenError(...)` (each called once, forcing readers to jump files) while cramming selection and cursor into one boolean-ridden `SelectionAndCursor` class.
- **Implementation:** Inline the shallow single-use logger methods right at the catch site (together), and replace the tangled `SelectionAndCursor` class with a clean, general `Position` value type used independently by cursor and selection (apart).

```text
// 1. BETTER TOGETHER: Inline shallow 1-line single-use logger
try {
  rpcConn = connectionPool.getConnection(dest);
} catch (IOException e) {
  logger.warn("Cannot send RPC {} to {}: {}", req, dest, e.getMessage());
  return null; // Immediately obvious; eliminates shallow NetworkErrorLogger interface
}

// 2. BETTER APART: Replace boolean-flag SelectionCursor with simple Position primitive
record Position(int line, int column) {}
class EditorState {
  Position cursor;               // Direct representation (no cursorAtStart boolean!)
  Position selectionStart;
  Position selectionEnd;         // Empty selection when selectionStart.equals(selectionEnd)
}
```

- **Outcome:** Removes shallow boilerplate interfaces where code belonged inline AND removes twisted boolean logic where separate clean primitives belonged apart.

### How to Apply

1. Before splitting any class or method, check the 4 relatedness signals: shared secret knowledge, bidirectional co-usage, conceptual overlap, or joint comprehension.
2. If splitting a method, verify the child is a cleanly separable subtask (Fig 9.3b): you can understand the child without reading the parent AND understand the parent without reading the child's body.
3. If you catch yourself flipping back and forth between two methods (Conjoined Methods Red Flag), merge them back together immediately.
4. Reject purely length-based splitting mandates ('max 10–20 lines per function') in favor of depth and single complete abstraction.

- **Where to use:** Refactoring long methods, resolving debates over microservice/module boundaries, reviewing Clean Code-style over-fragmented PRs.
- **When to avoid:** Do not use 'long methods are fine' as an excuse for 500-line spaghetti methods with tangled state and multiple unrelated responsibilities.
- **Verification check:** A reader can understand every non-trivial helper method in isolation without opening its caller, and can read the caller without opening the helper's implementation.

### Engineering Trade-Offs

- **APOSD Deep Cohesive Methods vs. Clean Code Tiny Functions (<10 lines)?** Short functions help until roughly a few dozen lines; pushing down to 3–5 lines forces private state sharing and conjoined methods, increasing cognitive load via constant context-switching.
- **Inline short duplication vs. extract a shared helper?** Extract a helper only when the repeated logic is substantial and the extracted signature is simple. Extracting a 1–2 line snippet that needs 5 parameters makes the code harder to read than keeping it inline.

### Better Together vs. Better Apart Decision Matrix (and APOSD vs. Clean Code)

| Criterion / Signal | Bring Together (Merge) | Keep Apart (Split) |
| --- | --- | --- |
| Knowledge / Format Sharing | Both pieces depend on the same format/protocol (e.g., HTTP read + parse). | Pieces rely on completely independent knowledge domains. |
| Interface Simplicity | Merging removes intermediate APIs or enables defaults (e.g., buffered file I/O). | Splitting removes unrelated responsibilities and simplifies caller APIs (e.g., separate Position for cursor & selection). |
| General vs. Special Code | Only combine special code for mechanism A with general module B when tightly related (e.g., text undo actions in Text). | Always separate general mechanism (History, TextBuffer) from use-case policy (UI backspace, grouping fences). |
| Method Length & Comprehension | Keep together if splitting creates Conjoined Methods (reader flips back and forth); 50–100 line deep method beats 10 tiny fragments. | Extract child subtask (Fig 9.3b) ONLY when child and parent can each be understood completely independently. |

### Anti-Patterns & AI-Era Traps

- Enforcing rigid linter rules like 'max-lines-per-function: 15', creating chains of private conjoined methods.
- Creating one-line static helper classes (`NetworkErrorLogger`) invoked from a single call site.
- Combining two concepts just because they happen near each other (e.g., Selection + Cursor via awkward booleans).
- AI-coding trap: asking an LLM to 'refactor into small clean functions' often shatters a readable 60-line function into 8 conjoined 7-line helpers.

### Big-Picture Connections

- **arch-hard-parts** (Service Disintegration vs. Integration Drivers): Ousterhout's 'Better Together or Better Apart?' criteria at the module/method level parallel Ford & Richards's service integration vs. disintegration drivers at the distributed-system level.
- **legacy-code** (Safe method extraction vs. preserving cohesion): While Feathers uses Extract Method tactically to create test seams in legacy monsters, APOSD warns not to turn every normal method into shallow conjoined fragments once tests exist.

