# Reference Chapters for `define-errors-out-of-existence`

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

## Ch. 10: Define Errors Out Of Existence

- **Book:** A Philosophy of Software Design (APOSD)
- **Part:** II · Deep Modules, Abstraction & Boundaries
- **Pages:** pp. 91–105
- **Focus:** Exception Complexity Elimination
- **URL:** https://software-engineering-brain.vercel.app/books/philosophy-design#define-errors-out-of-existence

> **Core idea:** Exception handling is a disproportionate source of complexity and >90% of catastrophic distributed-system failures; slash exception-handling sites using four techniques—define errors out of existence, mask at low levels, aggregate at top levels, or crash cleanly.

### Section-by-Section Map

- **10.1 · Why Exceptions Add Disproportionate Complexity & Too Many Exceptions:** Exceptions (formal throws or special error returns) disrupt normal flow, force painful state unwinding, trigger secondary exceptions during recovery, bloat code with clunky try-catch boilerplate, and rarely execute in tests ('code that hasn't been executed doesn't work'—citing Ding Yuan et al.'s 2014 USENIX study showing >90% of catastrophic distributed-system failures came from broken error handling). Over-defensive programmers throw unnecessary exceptions—like Ousterhout's own regret in Tcl's `unset` throwing on non-existent variables—punting complexity up the call stack.
  - Throwing exceptions is easy; handling them is hard—every thrown exception is part of a module's interface cost.
  - >90% of catastrophic failures in distributed data-intensive systems stemmed from defective error-handling code (Yuan et al., 2014).
  - Goal: minimize the total number of places where exceptions must be handled.
- **10.3 · Technique 1: Define Errors Out of Existence (Tcl unset, Unix vs. Windows Delete, Java substring):** Redefine operation semantics so formerly 'exceptional' inputs become normal valid cases with zero error to report. Three classic examples: (1) Tcl `unset` should mean 'ensure variable no longer exists' (idempotent no-op if absent); (2) Unix file deletion unlinks the directory name immediately and reclaims data once open handles close, defining away both Windows's 'cannot delete open file' error and reader failures; (3) Java's `String.substring` throws `IndexOutOfBoundsException`, forcing 5–10 lines of clamping, whereas Python slicing clamps gracefully and returns characters in overlap.
  - Simpler, error-free semantics prevent MORE bugs overall than defensive throws because callers don't write error-prone clamping/catch wrappers.
  - Unix unlink-while-open eliminates two error classes simultaneously without hurting reliability.
- **10.6 · Technique 2: Mask Exceptions (TCP & NFS):** Detect and resolve an error at a low level so higher layers never see it. TCP masks dropped/corrupted packets by retransmitting internally; NFS clients mask file-server crashes by retrying indefinitely (printing a console warning) rather than failing every file syscall in compilers and editors that cannot meaningfully recover anyway. Masking pulls complexity downward and deepens low-level modules.
  - Masking works best in low-level library/infrastructure layers shared by many callers who cannot recover better themselves.
  - Masking shrinks the module's interface while adding cohesive recovery functionality.
- **10.7 · Technique 3: Exception Aggregation (Web Dispatcher & RAMCloud Error Promotion):** Handle many distinct errors with one generic handler higher up the stack (opposite direction of masking, same goal of minimizing handler count). In a Web server, instead of wrapping every `getParameter` call in individual `try-catch` blocks (Fig 10.1), let `RequestAbortException` subclasses carrying human-readable messages bubble to one top-level dispatcher handler (Fig 10.2). Similarly, RAMCloud promotes rare corrupted-object errors into full server crashes so one well-tested crash-recovery mechanism handles both.
  - Request-processing servers benefit hugely from a single top-level request-abort exception boundary separating per-request errors from fatal process errors.
  - Error promotion (RAMCloud) replaces many rarely tested recovery paths with one general, heavily exercised recovery mechanism.
- **10.8 · Technique 4: Just Crash? & Taking It Too Far:** For rare, unrecoverable conditions—like out-of-memory (`ckalloc` aborting instead of checking every `malloc` for NULL), hard disk I/O errors in ordinary apps, or internal invariant corruption—print clear diagnostics and crash immediately. Context decides: a replicated storage engine MUST recover from disk errors. Finally, never take hiding too far: silently swallowing network failures needed by distributed applications makes robustness impossible.
  - Fail fast with clear diagnostics on unrecoverable bugs or OOM rather than littering code with untested recovery paths.
  - Taking it too far: never swallow errors that higher layers genuinely need to know (e.g., lost RPCs or peer server failures).

### Theoretical Foundation

Exception handling carries an extraordinary complexity multiplier: it disrupts control flow, risks half-mutated inconsistent state, spawns secondary exceptions during recovery, inflates code with try-catch noise, and almost never runs until an actual production crisis. Empirical research confirms this cost—Yuan et al. (OSDI 2014) found that over 90% of catastrophic failures in distributed data-intensive systems resulted from defective error handling.

Most engineers make this worse by treating defensive exception throwing as a virtue, forgetting that throwing is trivial while every thrown exception adds an interface tax across callers up the stack. Ousterhout reframes the objective: minimize the number of places where errors must be handled. His four-tier hierarchy moves from best to last resort: (1) redefine semantics so no error exists (idempotent `unset`, Unix `unlink`, clamped `substring`); (2) mask transient errors inside low-level modules (TCP retries, NFS hangs); (3) aggregate diverse errors into one high-level handler or unified recovery mechanism (Web dispatcher, RAMCloud error promotion); and (4) crash fast with diagnostics on rare unrecoverable faults.

Notice the symmetry between Masking and Aggregation: masking places one handler at the BOTTOM (shared library used by many callers) while aggregation places one handler at the TOP (dispatcher catching errors from many lower routines). Both maximize the number of errors handled per handler written—subject to the golden limit that errors callers truly need must never be silently discarded.

### Principles & Heuristics

- **Define Errors Out of Existence:** Design operation semantics so edge inputs (deleting a missing key, out-of-bounds slices, unlinking an open file) have clean, well-defined normal behavior with no exception thrown. *(Simpler error-free APIs eliminate caller try-catch clutter and reduce net bugs far more effectively than over-defensive throws.)*
- **Maximize Errors Handled Per Handler (Mask Low or Aggregate High):** When an error cannot be defined away, either mask it once in the lowest shared layer or let it propagate cleanly to a single aggregated top-level handler. *(Concentrating handlers minimizes rarely tested error code and keeps domain logic readable and consistent.)*

### Inspected Diagrams & Visual Models

#### Figure 10.1 (p. 99) — Scattered Exception Handlers Around Every `getParameter` Call

- **What it shows:** A top Dispatcher box invoking `handleUrl1`, `handleUrl2`, and `handleUrl3` below. Inside each URL handler, every single call to `getParameter("photo_id")`, `getParameter("message")`, `getParameter("user_id")`, `getParameter("login")`, `getParameter("password")` is individually wrapped in its own `try { ... } catch (NoSuchParameter e) { ... }` block.
- **Key insight:** Catching exceptions immediately at every call site multiplies nearly identical error-response boilerplate across every endpoint.

```text
                  +-------------------------+
                  | Dispatcher:             |
                  |   handleUrl1 / 2 / 3    |
                  +-------------------------+
                   /           |           \
  +--------------------+ +-------------+ +--------------------+
  | handleUrl1:        | | handleUrl2: | | handleUrl3:        |
  | try { getParam.. } | | try { ... } | | try { getParam.. } |
  | catch (NoSuchP) {} | | catch {}    | | catch (NoSuchP) {} |
  | try { getParam.. } | |             | | try { getParam.. } |
  | catch (NoSuchP) {} | |             | | catch (NoSuchP) {} |
  +--------------------+ +-------------+ +--------------------+
  (5+ duplicated catch blocks doing the exact same thing!)
```

#### Figure 10.2 (p. 100) — Aggregated Top-Level Exception Handler in the Web Dispatcher

- **What it shows:** The refactored architecture where `handleUrl1`, `handleUrl2`, and `handleUrl3` contain clean, try-catch-free `getParameter(...)` calls, while the top `Dispatcher` wraps the entire dispatch block in a single `try { ... } catch (NoSuchParameter e) { send error response; }` handler.
- **Key insight:** Aggregating request-abort exceptions at the dispatcher encapsulates HTTP error formatting in one place while letting `getParameter` craft rich domain error messages.

```text
               +------------------------------------+
               | Dispatcher:                        |
               |   try {                            |
               |     handleUrl1 / 2 / 3             |
               |   } catch (RequestError e) {       |
               |     sendErrorResponse(e.message);  |
               |   }                                |
               +------------------------------------+
                 /               |                \
  +------------------+  +------------------+  +------------------+
  | handleUrl1:      |  | handleUrl2:      |  | handleUrl3:      |
  | getParam(photo)  |  | getParam(user)   |  | getParam(login)  |
  | getParam(msg)    |  | ...              |  | getParam(pass)   |
  +------------------+  +------------------+  +------------------+
  (Zero scattered try-catch blocks; new error subclasses plug in automatically!)
```

### Worked Practical Examples

#### Defining Out-of-Range Substring & Missing-Key Deletion Out of Existence + Aggregated HTTP Error Boundary

- **Scenario:** Callers write 8 lines of bounds checks around `substring`, catch `KeyNotFoundError` around `deleteSession`, and repeat try-catch blocks in 40 HTTP handlers.
- **Implementation:** Redefine `sliceText` to clamp bounds gracefully, make `ensureSessionRemoved` idempotent (zero error if absent), and aggregate all request-level validation errors into one dispatcher error boundary.

```text
// 1. Define errors out of existence: clamped substring & idempotent delete
function safeSubstring(text: string, begin: number, end: number): string {
  const start = Math.max(0, Math.min(begin, text.length));
  const stop  = Math.max(start, Math.min(end, text.length));
  return text.slice(start, stop); // Never throws IndexOutOfBoundsException!
}
function ensureVariableUnset(env: Map<string, string>, name: string): void {
  env.delete(name); // Already absent -> work is already done (no error!)
}

// 2. Exception Aggregation: single top-level request error boundary
class RequestError extends Error { constructor(public status: number, msg: string) { super(msg); } }
function dispatch(req: HttpRequest): HttpResponse {
  try {
    return routeHandler(req); // Handlers call req.getIntParameter('qty') with ZERO try-catch
  } catch (err) {
    if (err instanceof RequestError) return req.createErrorResponse(err.status, err.message);
    throw err; // Distinguish request errors from fatal process bugs
  }
}
```

- **Outcome:** Removes dozens of defensive checks and duplicated catch blocks while keeping fatal system errors cleanly separated from per-request user errors.

### How to Apply

1. Before throwing an exception from a new method, ask: 'Can I redefine the method's semantics slightly so this case is valid normal behavior?'
2. If the error is real and transient (network retry, cache miss), check whether a low-level module can mask it cleanly without hiding critical failures.
3. For request-driven systems, define a base `RequestAbortError` carrying a user-facing message and catch it once at the top dispatcher boundary.
4. For rare, unrecoverable faults (corrupted invariants, OOM in ordinary apps), log diagnostics and fail fast instead of writing untested recovery code.

- **Where to use:** Library API design, file/collection utilities, HTTP/RPC servers, distributed storage recovery design, and cleaning up try-catch-heavy enterprise code.
- **When to avoid:** Never define away or silently mask errors that callers MUST react to for correctness or safety (e.g., payment authorization failures, dropped consensus messages, security violations).
- **Verification check:** Count `try/catch` blocks across business handlers: routine handlers have zero local error-formatting catches, and every remaining exception class has a verified automated test exercising its handler.

### Engineering Trade-Offs

- **Define errors out of existence vs. throwing to catch caller bugs early?** Defensive throws occasionally catch a caller bug, but they force extra clamping/handling code at every call site—introducing new bugs and runtime crashes when forgotten. Simpler error-free semantics usually yield fewer total bugs.
- **Error promotion (crash server on corrupt object) vs. fine-grained per-object recovery?** Promotion increases per-incident recovery cost, so it works brilliantly for RARE faults (like RAMCloud object corruption) by reusing one heavily tested crash-recovery path—but would be disastrous for frequent faults like lost packets.

### Four Techniques to Eliminate Exception-Handling Complexity

| Technique | Where Handled | Classic Examples | When It Shines / Guardrail |
| --- | --- | --- | --- |
| 1. Define Errors Out of Existence | Nowhere (semantics eliminate the error condition) | Idempotent Tcl unset, Unix unlink of open file, clamped substring/Python slicing | First choice whenever an edge condition has a natural valid meaning. Don't hide genuinely critical failures. |
| 2. Mask Exceptions | Low-level shared library / infrastructure layer | TCP packet retransmission, NFS retrying crashed file server | Best when many callers share a low-level module and couldn't recover any better themselves. Never silently drop errors callers need. |
| 3. Exception Aggregation | Single high-level boundary / unified recovery path | Web dispatcher catching RequestError subclasses; RAMCloud promoting corrupt object to server crash | Best when many diverse low-level errors map to one uniform response or recovery mechanism. Don't promote frequent errors. |
| 4. Just Crash | Process abort with clear diagnostics | Out-of-memory (`ckalloc`), corrupted internal invariants, hard disk errors in CLI tools | Best for rare, unrecoverable faults. Unacceptable when fault recovery is core to the product (e.g., replicated DB). |

### Anti-Patterns & AI-Era Traps

- Defensive throwing on harmless edge cases (throwing when deleting an already-absent key or slicing past string end).
- Swallowing exceptions silently (`catch (e) {}`) on critical network/storage failures where callers need to react.
- Wrapping every single helper call in its own repetitive try-catch block instead of aggregating at the request dispatcher.
- AI-coding trap: LLMs instinctively wrap every function body in defensive `try/catch` and throw custom exceptions for every null/empty case unless instructed to define errors out of existence.

### Big-Picture Connections

- **pragmatic-programmer** (Dead Programs Tell No Lies (Crash Early) & Design by Contract): APOSD's 'Just Crash' aligns directly with Hunt & Thomas's 'Crash Early', while 'Define Errors Out of Existence' softens overly strict preconditions so fewer exceptions exist at all.
- **arch-hard-parts** (Distributed failure handling & Sagas): In distributed architectures, secondary recovery exceptions (highlighted in APOSD Ch. 10.1) are why compensating transactions in Sagas are so notoriously hard and why masking/idempotency are prized.

