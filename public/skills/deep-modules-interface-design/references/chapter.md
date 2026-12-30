# Reference Chapters for `deep-modules-interface-design`

## Ch. 4: Modules Should Be Deep

- **Book:** A Philosophy of Software Design (APOSD)
- **Part:** II · Deep Modules, Abstraction & Boundaries
- **Pages:** pp. 34–43
- **Focus:** Deep vs. Shallow Modules
- **URL:** https://software-engineering-brain.vercel.app/books/philosophy-design#modules-should-be-deep

> **Core idea:** The best modules are deep—they hide rich, powerful functionality (benefit) behind a small, simple interface (cost)—whereas 'classitis' splits code into many shallow modules whose accumulated interfaces amplify system complexity.

### Section-by-Section Map

- **4.1 · Modular Design (Interface vs. Implementation):** Modular design decomposes a system into relatively independent modules (classes, methods, subsystems, or services) so developers only face a fraction of total complexity at once. Each module has an interface (what callers must know to use it) and an implementation (how it fulfills its promises); modules whose interfaces are far simpler than their implementations minimize dependencies and isolate internal changes.
  - A developer working in module M needs to understand M's interface + implementation, plus ONLY the interfaces of modules M calls.
  - A module's interface applies equally to functions, classes, libraries, OS syscalls, and network services.
- **4.2 · What's in an Interface? (Formal vs. Informal):** Every interface has formal parts checked by the compiler (method signatures, parameter/return types, public members, declared exceptions) and informal parts that only comments can capture (high-level semantics, ordering constraints, side effects). Anything a developer must know to use a module is part of its interface—and informal parts are usually larger than formal parts.
  - Interface = EVERY piece of knowledge a caller needs to use the module correctly, not just its type signature.
  - Explicitly specifying informal interface contracts eliminates unknown unknowns.
- **4.3 · Abstractions & False Abstractions:** An abstraction is a simplified view of an entity that omits unimportant details. Abstractions fail in two opposite ways: including unimportant details (inflating cognitive load) or omitting truly important details (creating a 'false abstraction' that causes obscurity—like a file system hiding disk block allocation, which is great, vs. hiding fsync/durability flushing semantics needed by databases, which would be dangerous).
  - Good abstraction = omit as many unimportant details as possible while keeping every truly important detail crystal clear.
  - A false abstraction looks deceptively simple on the surface while forcing callers to guess or inspect internals.
- **4.4 · Deep Modules (Unix I/O & Garbage Collection):** Visualized as a rectangle whose area is functionality (benefit) and whose top edge is interface complexity (cost), a deep module hides huge capability behind a minimal interface. Unix file I/O exemplifies depth: five simple syscalls (open, read, write, lseek, close) conceal hundreds of thousands of lines handling block layout, directories, permissions, interrupts, caching, and storage drivers. Garbage collection goes even further, shrinking the system interface to zero.
  - Module depth is a cost-benefit ratio: functionality hidden (area) divided by interface complexity (top edge).
  - Unix I/O's 5 syscalls have survived decades of radical internal storage evolution without breaking callers.
- **4.5 · Shallow Modules, Classitis & Java I/O vs. Unix I/O:** A shallow module has an interface nearly as complex as its implementation (such as a linked list or a one-line wrapper like addNullValueForAttribute). Conventional dogma pushing tiny classes and methods causes 'classitis'—a proliferation of boilerplate and interfaces that increases total complexity. Java's FileInputStream + BufferedInputStream + ObjectInputStream chain forces callers to assemble three objects for the common case, whereas Unix makes sequential I/O the effortless default.
  - Red Flag — Shallow Module: if documenting a method takes more text than its body, it likely adds complexity rather than hiding it.
  - Classitis ('more small classes are better') optimizes local simplicity at the expense of global system complexity.
  - Design interfaces so the common case requires zero boilerplate (e.g., automatic buffering with opt-out for rare cases).

### Theoretical Foundation

Ousterhout's 'deep module' metaphor is the signature mental model of the entire book. Every module imposes a complexity tax on the rest of the system equal to its interface (both formal signatures and informal behavioral rules) and delivers a benefit proportional to the functionality it hides. A narrow, tall rectangle (deep module) maximizes complexity leverage; a wide, flat rectangle (shallow module) consumes cognitive budget without paying rent.

This directly challenges decades of object-oriented folklore claiming that smaller classes and shorter methods automatically yield cleaner code. When engineers suffer from 'classitis', they slice a cohesive mechanism into dozens of tiny classes and single-line wrappers. Each piece looks tidy in isolation, yet callers must learn, wire, and coordinate an explosion of interfaces—dramatically raising global complexity and creating boilerplate like Java's three-object file-reading ceremony.

Depth also relies on making the common case effortless. In Unix file I/O, sequential reading is the automatic default and random access (lseek) is tucked cleanly to the side so sequential callers need not even know it exists. Effective interface complexity is governed by what typical callers must confront, directly reflecting Chapter 2's C = sum(c_p * t_p) weighting.

### Principles & Heuristics

- **Modules Should Be Deep:** Design classes, functions, and services to conceal substantial functionality behind the smallest, cleanest interface possible. *(Simple interfaces minimize complexity exposed to callers and allow radical internal evolution without breaking dependents.)*
- **Make the Common Case Effortless:** Build universally desired capabilities (like I/O buffering or sequential access) in by default, separating rare opt-outs cleanly from the main path. *(Users shouldn't have to learn or assemble extra classes just to get sane default behavior.)*

### Inspected Diagrams & Visual Models

#### Figure 4.1 (p. 38) — Deep Module vs. Shallow Module Rectangle Model

- **What it shows:** Compares two rectangles: a narrow, tall 'Deep Module' on the left with a short thick top edge labeled 'Interface (cost: less is better)' and a large shaded interior labeled 'Functionality (benefit: more is better)', contrasted against a wide, flat 'Shallow Module' on the right with a long interface edge and tiny area.
- **Key insight:** Interfaces are a cost, not a goal; splitting one deep module into many shallow ones multiplies interface cost without adding functionality.

```text
           Interface (cost: less is better)
              |                     |
          ====+====       ==========+==================
          |       |       |      Shallow Module       |
          | Deep  |       +---------------------------+
          |Module |        (Wide interface, tiny benefit)
          | (lots |
          |  of   |  <-- Area = Functionality (benefit: more is better)
          |hidden |
          | work) |
          +-------+
```

### Worked Practical Examples

#### Eliminating Classitis: Collapsing Shallow Stream Wrappers into One Deep File Reader

- **Scenario:** Following classic Java I/O style, callers must instantiate three separate classes (FileInputStream, BufferedInputStream, ObjectInputStream) just to read serialized records with buffering.
- **Implementation:** Provide a single deep module that buffers by default and exposes an optional escape hatch for rare unbuffered needs, eliminating boilerplate and forgotten-buffer performance bugs.

```text
// BEFORE: Classitis (Java I/O style — 3 objects, buffering opt-in)
FileInputStream fileStream = new FileInputStream(fileName);
BufferedInputStream bufferedStream = new BufferedInputStream(fileStream);
ObjectInputStream objectStream = new ObjectInputStream(bufferedStream);
// First two objects are never used again; forgetting BufferedInputStream kills throughput!

// AFTER: Deep Module (buffering on by default; rare opt-out separated)
ObjectFileReader reader = ObjectFileReader.open(fileName); // Buffered automatically
Record rec = reader.readNext();
// Rare unbuffered case stays out of sight of 99% of callers:
// ObjectFileReader raw = ObjectFileReader.open(fileName, OpenOptions.unbuffered());
```

- **Outcome:** Call sites drop from 3 wired classes to 1, buffering bugs vanish, and internal I/O strategy can change freely without breaking callers.

### How to Apply

1. Sketch the rectangle for every new class or function: compare its interface surface (method count, parameters, informal preconditions) against the real complexity hidden inside.
2. Delete shallow one-line wrappers (like addNullValueForAttribute) that expose their entire behavior in their name.
3. Fold universally desired features (buffering, retries, pooling, encoding) into defaults inside the core module instead of separate opt-in wrapper classes.
4. Check for false abstractions: verify that no critical caller-needed semantic (e.g., durability, thread-safety, error bounds) is silently omitted from interface docs.

- **Where to use:** Designing library APIs, domain modules, service boundaries, SDKs, and refactoring over-fragmented OOP hierarchies.
- **When to avoid:** Simple fundamental data structures (like a small Pair-free value object or basic linked list) are inherently somewhat shallow and still fine—don't bloat them with unrelated methods just to look 'deep.'
- **Verification check:** For every public class in the PR, its interface description is markedly shorter and simpler than its implementation, and common usage requires at most 1–2 method calls.

### Engineering Trade-Offs

- **Deep cohesive class vs. many small single-responsibility classes?** Small classes reduce per-file size but multiply interfaces and cross-class dependencies. Prefer fewer, deeper classes that encapsulate a complete capability behind one clean API.
- **Omitting details for simplicity vs. risking a false abstraction?** Only omit details that callers genuinely do not need to know. If callers need durability guarantees, concurrency constraints, or performance bounds to use the module safely, hiding them creates dangerous obscurity.

### Deep Modules vs. Shallow Modules (Unix I/O vs. Java I/O)

| Property | Deep Module (e.g., Unix File I/O, GC) | Shallow Module / Classitis (e.g., Java I/O chain) |
| --- | --- | --- |
| Interface vs. Implementation | Tiny interface (5 syscalls) hiding 100k+ LOC of complex logic. | Complex multi-class interface nearly as big as the behavior it provides. |
| Common-Case Ergonomics | Common case (sequential I/O) works automatically by default. | Callers must wire 3 objects (File + Buffered + Object stream) or suffer slow I/O. |
| Evolution Safety | Disks, flash, caches, and filesystems evolved radically without changing the 5 syscalls. | Internal changes frequently ripple across wrapper layers and caller boilerplate. |

### Anti-Patterns & AI-Era Traps

- Classitis: creating FooReader, FooParser, FooValidator, FooMapper, and FooService for a 60-line cohesive domain task.
- Writing trivial one-line helper methods whose documentation is longer than their body.
- AI-coding trap: LLMs routinely generate enterprise-Java-style shallow service/repository/DTO wrapper chains unless explicitly instructed to design deep modules.

### Big-Picture Connections

- **arch-hard-parts** (Service granularity & distributed classitis (nanoservices)): Classitis at the microservice tier becomes 'nanoservices'—shallow network modules whose RPC interface tax dwarfs the tiny functionality each service hides.
- **pragmatic-programmer** (Orthogonality & decoupling): Deep modules are the concrete structural mechanism that achieves Hunt & Thomas's orthogonality: narrower interfaces mean fewer coupling points.

---

## Ch. 6: General-Purpose Modules are Deeper

- **Book:** A Philosophy of Software Design (APOSD)
- **Part:** II · Deep Modules, Abstraction & Boundaries
- **Pages:** pp. 54–64
- **Focus:** Generality & Specialization
- **URL:** https://software-engineering-brain.vercel.app/books/philosophy-design#general-purpose-modules

> **Core idea:** Over-specialization may be the single greatest cause of software complexity; designing modules in a 'somewhat general-purpose' style produces simpler, deeper interfaces with less code and cleaner information hiding—even if the module is never reused.

### Section-by-Section Map

- **6.1 · Make Classes Somewhat General-Purpose:** Counterintuitively, Ousterhout discovered in CS 190 that general-purpose interfaces are simpler, deeper, and require LESS implementation code than special-purpose ones—even with zero future reuse. The sweet spot is 'somewhat general-purpose': build functionality for today's needs, but design an interface general enough to support multiple uses cleanly without becoming awkward for current callers.
  - 'Somewhat general-purpose' = current-needs functionality behind a general, clean interface.
  - General-purpose wins TODAY (fewer methods, cleaner separation, less code), not merely as speculative future reuse.
- **6.2 · Text Editor Storage: Specialized vs. General-Purpose API:** Students building a GUI text editor often added UI-specific methods to the text storage class (`backspace(Cursor)`, `delete(Cursor)`, `deleteSelection(Selection)`), leaking UI concepts into text storage and creating false abstractions. Replacing them with three general primitives—`insert(Position, newText)`, `delete(Position start, Position end)`, and `changePosition(Position, numChars)`—makes UI code obvious, cuts total code, and cleanly separates UI from text storage.
  - UI developers NEED to know which character backspace deletes; hiding that behind `text.backspace(cursor)` is a false abstraction.
  - Three general primitives (`insert`, `delete`, `changePosition`) replace many single-use methods and enable search/replace or batch editing naturally.
- **6.5 · Three Diagnostic Questions & Pushing Specialization Up/Down:** Balance generality using three questions: (1) What is the simplest interface covering all current needs? (2) In how many situations will this method be used? (Single-use methods are a smell.) (3) Is this API easy to use for my current needs? (Single-char insert/delete goes too far.) When specialization is unavoidable, separate it cleanly by pushing it upwards (into top-level UI/application layers) or downwards (into pluggable device drivers).
  - Push specialization UP into top-level application/UI policy layers.
  - Push specialization DOWN into low-level pluggable implementations (e.g., OS device drivers behind a generic read/write block interface).
- **6.7 · Editor Undo Mechanism (History + History.Action + Fences):** Putting undo inside the text class entangles text storage with selection, cursor, and viewport callbacks. Extracting a general `History` class managing `History.Action` (`undo()`, `redo()`) objects plus `addFence()` grouping splits undo cleanly into three independent layers: general history mechanism (`History`), specialized action implementations pushed down into each subsystem (`UndoableInsert`, `UndoableSelection`), and grouping policy pushed up into the UI.
  - Separate general-purpose undo history from special-purpose undo actions AND from UI grouping policy.
  - Combining special-purpose code for mechanism A (text undo actions) inside general-purpose module B (text class) is fine because it belongs closely to text.
- **6.8 · Eliminate Special Cases in Code (Empty Selection Example):** Specialization inside method bodies takes the form of `if` branches for edge conditions. Eliminate special cases by designing the normal case to handle edges naturally: instead of a `boolean selectionExists` flag requiring guards everywhere, represent 'no selection' as an empty selection where `start == end`, so copy (0 bytes) and delete (prefix + suffix) work uniformly with zero special-case checks.
  - Design representations so edge cases (empty range, zero items) are valid normal instances rather than nullable/flagged special states.
  - Fewer special-case branches make code simpler, less bug-prone, and faster.

### Theoretical Foundation

Conventional agile advice ('YAGNI — build only the special-purpose thing you need today') led Ousterhout to initially favor specialized modules, until years of reviewing CS 190 projects proved the opposite: over-specialization is arguably the single biggest source of software complexity. Specialized lower-level APIs (`backspace`, `deleteSelection`) leak upper-layer UI concepts downward, bloat method counts, create false abstractions, and force cross-module edits for every new UI gesture.

The 'somewhat general-purpose' sweet spot avoids both traps—over-specialization and over-generalization (like a single-character `insertChar` API that forces callers to write loops everywhere). Implement only the functionality required today, but frame its interface in clean, general domain primitives (`insert(pos, str)`, `delete(start, end)`). Even if the module is never reused elsewhere, its interface is smaller, deeper, and cleaner right now.

When specialization is unavoidable, isolate it cleanly from general mechanisms: push application policy upward (UI decides what backspace deletes and where undo fences go), push concrete variants downward behind a uniform interface (OS device drivers or `History.Action` subclasses), and eliminate intra-method special cases by choosing representations where edge conditions fall seamlessly through the normal path.

### Principles & Heuristics

- **Somewhat General-Purpose Modules:** Build functionality for current requirements, but design the interface around general, reusable primitives rather than caller-specific features. *(Reduces method count, prevents upward/downward information leakage, and makes both caller and callee code clearer immediately.)*
- **Push Specialization Upwards or Downwards & Eliminate Special Cases:** Separate general mechanisms from specialized policies/variants, and model normal states so edge conditions need no special `if` branches. *(Prevents Special-General Mixture coupling and eliminates error-prone conditional tangles.)*

### Worked Practical Examples

#### Refactoring Specialized Text & Undo APIs into General Primitives + Empty Selection

- **Scenario:** A text editor's storage class has UI-coupled methods (`backspace`, `deleteSelection`), an embedded undo stack calling back into the UI, and a `boolean hasSelection` flag checked in 14 places.
- **Implementation:** Replace specialized text methods with range-based `insert`/`delete`/`changePosition`, extract a general `History` with `History.Action` + `addFence()`, and model 'no selection' as an empty range (`start == end`).

```text
// 1. General-purpose Text API (UI specialization pushed UP)
interface TextBuffer {
  insert(pos: Position, text: string): void;
  delete(start: Position, end: Position): void;
  changePosition(pos: Position, numChars: number): Position;
}
// In UI layer — exact behavior is immediately obvious:
// Backspace key: text.delete(text.changePosition(cursor, -1), cursor);
// Delete key:    text.delete(cursor, text.changePosition(cursor, 1));

// 2. General-purpose Undo History (Actions pushed DOWN, grouping fence policy pushed UP)
interface HistoryAction { undo(): void; redo(): void; }
class History {
  addAction(action: HistoryAction): void { /* append */ }
  addFence(): void { /* mark user-visible undo group boundary */ }
  undo(): void { /* walk backwards calling action.undo() until next fence */ }
  redo(): void { /* walk forwards calling action.redo() until next fence */ }
}

// 3. Eliminate 'no selection' special case: empty range (start === end)
function deleteSelection(line: string, start: number, end: number): string {
  // Works identically when start === end (no selection): returns original line with 0 if-checks!
  return line.slice(0, start) + line.slice(end);
}
```

- **Outcome:** TextBuffer drops from 10+ UI-coupled methods to 3 deep primitives, History is reusable across any app, and all `if (hasSelection)` checks vanish.

### How to Apply

1. Inspect every method in a new module: ask 'In how many situations will this method be called?' Flag any method built for a single caller action.
2. Replace multiple narrow methods with fewer general primitives—as long as each primitive's signature remains simple and ergonomic for today's callers.
3. Push business/UI policies upwards to callers and push concrete variant implementations downwards behind a clean plugin interface.
4. Hunt for boolean existence flags (`hasSelection`, `isInitialized`, `isEmpty`) and redesign data structures so the empty/default case flows through normal code.

- **Where to use:** Core domain libraries, storage engines, undo/history systems, UI state models, and any shared internal platform module.
- **When to avoid:** Avoid over-generalizing into overly primitive APIs (e.g., char-by-char text editing) or speculative frameworks full of unused hooks that make today's callers write awkward glue code.
- **Verification check:** Every method on the module can plausibly serve 2+ use cases, yet implementing today's primary caller takes 1–3 obvious lines without awkward loops.

### Engineering Trade-Offs

- **Somewhat general-purpose vs. YAGNI special-purpose?** Ousterhout respects YAGNI for functionality (don't build unused features today) while rejecting YAGNI for interfaces (a clean general interface covering today's needs is simpler and cheaper immediately than a bespoke special-purpose API).
- **Slightly longer caller line vs. hidden special-purpose helper?** `text.delete(text.changePosition(cursor, -1), cursor)` is slightly longer than `text.backspace(cursor)`, yet dramatically more obvious to UI engineers because it makes the exact deletion semantics explicit right where UI logic lives.

### Specialized vs. Somewhat General-Purpose vs. Over-Generalized APIs

| Design Style | Text Editor API Example | Complexity & Information Hiding Impact |
| --- | --- | --- |
| Over-Specialized | backspace(Cursor), deleteKey(Cursor), deleteSelection(Selection) | Shallow, single-use methods; leaks UI concepts into storage; false abstractions. |
| Somewhat General-Purpose (Sweet Spot) | insert(Position, String), delete(Position start, Position end), changePosition(Position, n) | Deepest & cleanest: minimal API, zero UI leakage, obvious caller code, reusable naturally. |
| Over-Generalized | insertChar(Position, char), deleteChar(Position) | Too low-level: forces callers to write repetitive loops and hurts bulk performance. |

### Anti-Patterns & AI-Era Traps

- Adding a new bespoke method to a lower-level library every time a new UI button or endpoint is created.
- Mixing a general-purpose mechanism (undo history list) with application-specific callbacks inside the same class.
- AI-coding trap: prompting an LLM with a single user story makes it tailor lower-level helper APIs narrowly to that story's UI/endpoint names instead of designing clean general primitives.

### Big-Picture Connections

- **pragmatic-programmer** (Separating policy from mechanism & decoupling): Pushing specialization upwards (policy) or downwards (drivers/actions) operationalizes classic Unix and Pragmatic Programmer separation of mechanism from policy.
- **fundamentos-arq** (Microkernel (Plug-in) Architecture): Ousterhout's `History` + `History.Action` and OS device drivers mirror the Microkernel architecture style in Richards & Ford: a general core system separated from specialized plug-ins.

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

---

## Ch. 21: Decide What Matters

- **Book:** A Philosophy of Software Design (APOSD)
- **Part:** IV · Trends, Performance & What Matters
- **Pages:** pp. 184–187
- **Focus:** Leverage & Engineering Taste
- **URL:** https://software-engineering-brain.vercel.app/books/philosophy-design#decide-what-matters

> **Core idea:** Good software design taste is the ability to separate what matters from what does not—finding high-leverage concepts, minimizing how much callers must care about, emphasizing the few critical ideas via prominence, repetition, and centrality, and hiding everything else.

### Section-by-Section Map

- **21.1 · Finding Leverage & Hypothesis-Driven Taste Building:** Every principle in APOSD—abstraction, naming, critical-path performance—boils down to separating what matters from what doesn't. Identify what matters by looking for LEVERAGE (one solution unlocking many problems, like range-based text ops or strong invariants) and comparing options ('design it twice'). When unsure as a less experienced designer, explicitly formulate a hypothesis ('I think X matters most'), commit to building around it, and retrospectively study why it succeeded or failed.
  - Look for leverage points: concepts or invariants that solve many problems or make many behaviors immediately predictable.
  - Build design taste systematically by forming explicit hypotheses and reviewing outcomes after shipping.
- **21.2 · Minimize What Matters, Emphasize What Matters & The Two Mistakes:** First, make as LITTLE matter as possible—hide details inside modules, mask low-level errors, auto-compute configs, and default common parameters. Second, emphasize the few things that DO matter via three levers: Prominence (names, interface docs, main signatures), Repetition (recurring core concepts), and Centrality (placing key abstractions like OS device-driver interfaces at the architectural heart). Avoid the two symmetric mistakes: treating too many things as important (Java buffered I/O, shallow classes, cluttered APIs) vs. failing to recognize something truly important (hiding needed info -> unknown unknowns). Distinguishing these is the essence of 'good taste'—in code, technical writing, and life.
  - Emphasize what matters via Prominence, Repetition, and Centrality; de-emphasize and hide everything else.
  - Two symmetric mistakes: over-importance (clutter & cognitive load) vs. under-importance (obscurity & unknown unknowns).

### Theoretical Foundation

Added as a brand-new chapter in the 2nd Edition (2021), Chapter 21 provides the unifying meta-principle behind the entire book: 'good taste' is not mystical innate genius—it is the practiced discipline of deciding what matters and structuring software around it. Every prior chapter becomes a special case of this lens: interfaces expose what matters to callers while hiding what doesn't; variable names highlight the 2–3 words that matter most; critical-path optimization centers the class around the one operation that dominates runtime.

Great designers operate in two moves. First, aggressively shrink the set of things that matter to outsiders (through defaults, information hiding, error masking, and self-tuning). Second, give the surviving essential ideas unmistakable architectural gravity through prominence (top-level names and interface docs), repetition, and centrality. Both failure modes—treating unimportant plumbing as important (creating shallow classes and overexposure) or hiding something truly essential (creating false abstractions and unknown unknowns)—stem from misjudging what matters.

### Principles & Heuristics

- **Separate, Minimize & Emphasize What Matters:** Identify the highest-leverage concepts, shrink everything else out of sight, and emphasize the surviving essentials through prominence, repetition, and centrality. *(Focuses scarce human comprehension on the few structural ideas that govern system behavior.)*

### Worked Practical Examples

#### Structuring a System Architecture Doc & SDK Around the 3 Concepts That Matter

- **Scenario:** A payments SDK exposes 28 public classes equally—mixing core concepts (`PaymentIntent`, `IdempotencyKey`) with transport retries, JSON serializers, and HTTP pool configs.
- **Implementation:** Hide 24 internal transport/serialization classes completely (minimize what matters), make `PaymentIntent`, `IdempotencyKey`, and `PaymentResult` central and prominent at the package root, and lead all docs with those three concepts.

```text
// BEFORE: 28 top-level exports -> treating everything as important!
// export { HttpPool, RetryBackoff, JsonCodec, HeaderSigner, PaymentIntent, ... }

// AFTER: Minimize what matters & emphasize the 3 high-leverage concepts!
// Top-level public API (Prominence + Centrality):
export { PaymentClient, PaymentIntent, IdempotencyKey, PaymentResult };
// Everything else (pooling, exponential backoff, HMAC signing, JSON encoding)
// is hidden internally with automatic defaults — callers never see it!
```

- **Outcome:** Onboarding time drops from days to 15 minutes because callers immediately grasp the 3 load-bearing concepts while zero critical semantics (like idempotency) are hidden.

### How to Apply

1. Before designing a module or writing a technical doc, list the 2–4 concepts with the highest leverage—everything else is secondary.
2. Actively delete, default, or hide every secondary parameter, helper class, and tuning knob so outsiders never encounter it.
3. Place the 2–4 core concepts at the center of the architecture, top-level exports, and opening paragraphs of docs (Prominence, Repetition, Centrality).
4. When unsure which concept matters most, write down your explicit hypothesis, ship, and review after 3 months to refine your taste.

- **Where to use:** Public API/SDK design, system architecture blueprints, technical RFCs/docs, naming, and prioritization of engineering investments.
- **When to avoid:** Do not over-simplify away essential constraints callers must handle (e.g., hiding idempotency keys or failure durability in payment/storage APIs).
- **Verification check:** A newcomer can name the 2–4 central abstractions of your package after a 3-minute scan of its public exports and top-level README.

### Engineering Trade-Offs

- **Hiding too much (risking unknown unknowns) vs. exposing too much (cognitive overload)?** Use leverage as the arbiter: hide implementation mechanics that callers can safely ignore, and surface behavioral invariants or external constraints (durability, idempotency, latency budgets) prominently so callers never trip over them.
- **Waiting for certainty vs. committing to a design hypothesis?** Waiting for perfect clarity causes paralysis; committing to an explicit hypothesis and auditing the real-world outcome builds true engineering taste far faster.

### Anti-Patterns & AI-Era Traps

- Exporting every internal class, helper, and config type at the top level with equal prominence.
- Hiding critical caller-facing semantics (such as non-idempotency or eventual consistency) behind a deceptively simple façade.
- AI-coding trap: LLMs tend to give equal verbosity and top-level prominence to trivial plumbing and core domain abstractions unless guided to emphasize what matters.

### Big-Picture Connections

- **fundamentos-arq** (Identifying Driving Architecture Characteristics (the top 3–5 '-ilities')): Ousterhout's 'Decide What Matters' at the code/module level mirrors Richards & Ford's rule to pick ONLY the top 3–7 driving architecture characteristics rather than trying to optimize every '-ility' at once.
- **ai-engineering** (Focusing evals & context engineering on high-leverage failure modes): In AI Engineering, deciding what matters translates directly to pruning noisy context tokens and focusing evaluation rubrics on the few product-critical failure modes.

