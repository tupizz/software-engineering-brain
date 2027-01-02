# Reference Chapters for `welc-procedural-and-duplication-removal`

## Ch. 15: My Application Is All API Calls

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 199–208
- **Focus:** API-Heavy Codebases
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#application-all-api-calls

> **Core idea:** Applications composed almost entirely of third-party API calls hide core domain logic inside untestable glue code; reclaim testability and layering via two complementary strategies: Skin and Wrap the API (for small APIs or full vendor isolation) or Responsibility-Based Extraction (for complex APIs when safe extraction is available).

### Section-by-Section Map

- **15.1 · Why API-Glue Systems Degrade & Separating Core Logic:** Teams building thin glue apps around platform APIs (like a JavaMail `MailingListServer` in a single `main()` method) initially skip tests thinking 'we are just calling an API'. As business rules accumulate (loop headers, subject markers, roster lookups), core domain logic becomes trapped inside untestable `Session`/`Store`/`Transport` calls. Viewing the monolithic script as one giant object reveals distinct responsibilities—`ListDriver`, `MailReceiver`, `MailForwarder`, and `MailSender` separated by `MessageProcessor` and `MailService` interfaces—peeling core forwarding logic cleanly away from transport mechanics.
  - Even 'pure API glue' apps accumulate vital business rules buried between API calls.
  - Treat an API-heavy procedural script as one giant class and identify high-level domain responsibilities (driver, receiver, forwarder, sender).
  - Peeling core domain rules (MessageForwarder) behind narrow interfaces unlocks fast unit testing.
- **15.2 · Skin and Wrap the API vs. Responsibility-Based Extraction:** Feathers contrasts two surgical paths. (1) Skin and Wrap the API mirrors the vendor API closely with matching interfaces and delegating wrappers (using Preserve Signatures to minimize errors)—ideal when the API is small, no automated refactoring tool exists, or complete isolation from the vendor library is required (though `final` classes like JavaMail `Session` complicate mirroring). (2) Responsibility-Based Extraction groups clusters of low-level API calls into higher-level domain methods/classes like `MailSender.sendMessage(Message)`—ideal for complicated APIs when safe Extract Method tooling is available. Many teams combine both: thin low-level wrappers for testing plus high-level domain abstractions.
  - Skin and Wrap the API -> best for small APIs, zero-test environments, and total vendor decoupling.
  - Responsibility-Based Extraction -> best for large/complex APIs (like JavaMail) with safe method extraction to surface domain vocabulary.
  - Combining both gives thin test seams underneath and expressive domain concepts on top.

### Theoretical Foundation

API-heavy code suffers from two handicaps compared to homegrown code: you cannot see domain architecture through a wall of vendor calls, and you cannot rename or reshape vendor classes to clarify intent. Responsibility-Based Extraction restores architectural visibility by naming *what* your application is trying to accomplish (`MailSender.sendMessage`), while Skin and Wrap restores testability by ensuring every vendor touchpoint sits behind a substitutable interface.

In practice, both strategies often complement each other in layers: a thin Skin-and-Wrap seam isolates low-level vendor SDK objects so tests never touch live networks, while a higher-level Responsibility-Based abstraction (`MailForwarder`, `MailReceiver`, `MailSender`) gives business rules a clean, expressive domain language.

### Principles & Heuristics

- **Peel Domain Policy Away from Transport API Mechanics:** Extract application policy (loop checks, routing rules, message transforms) into plain testable classes separated from low-level transport APIs by narrow interfaces. *(Domain policies change frequently and carry business risk; isolating them from network/protocol glue makes them cheap to test and evolve.)*

### Inspected Diagrams & Visual Models

#### Figure 15.1 (p. 227) — Responsibility-Based Refactoring of an API-Heavy MailingListServer

- **What it shows:** UML diagram (PDF p. 227) showing the monolithic JavaMail script factored into four cohesive classes and two interfaces: `ListDriver` (+run, -sleep, -checkForMail) drives `MailReceiver` (+checkForMail, -processMessages), which delegates to `<<interface>> MessageProcessor` implemented by `MailForwarder` (+processMessage, -createForwardMessage), which sends via `<<interface>> MailService` implemented by `MailSender` (+sendMessage).
- **Key insight:** Introducing just two seams (`MessageProcessor` and `MailService`) turns an untestable 100%-API `main()` loop into four layered components where core forwarding logic (`MailForwarder`) is unit-testable with a `FakeMailSender`.

```text
  [ListDriver]
       |
       v
  [MailReceiver] ----> <<interface>> MessageProcessor <---- [MailForwarder]
                                                                   |
                                                                   v
                       [MailSender] ----implements----> <<interface>> MailService
                       (wraps SMTP API)                      ^
                                                      [FakeMailSender] (unit tests!)
```

### Worked Practical Examples

#### Extracting MailSender via Responsibility-Based Extraction

- **Scenario:** A monolithic `main()` method mixes POP3 polling, roster loading, header filtering, and 10 lines of JavaMail SMTP `Session`/`Transport` boilerplate.
- **Implementation:** Extract the SMTP block into `MailSender implements MailService` with a single domain method `sendMessage(Message)`. `MailForwarder` now depends only on `MailService`, hiding `Session` and `Transport` completely.

```text
interface MailService { void sendMessage(Message msg) throws Exception; }

class MailSender implements MailService {
    private final HostInformation host;
    private final Roster roster;
    public void sendMessage(Message msg) throws Exception {
        Transport t = getSMTPSession().getTransport("smtp");
        t.connect(host.smtpHost, host.smtpUser, host.smtpPassword);
        t.sendMessage(msg, roster.getAddresses());
    }
}
```

- **Outcome:** Business rules in `MailForwarder` run in milliseconds against `FakeMailService` without ever touching an SMTP server.

### How to Apply

1. Read the API-heavy script and mark every line that represents YOUR business policy vs. raw third-party API plumbing.
2. Evaluate API size and complexity: small API / full vendor decoupling -> Skin and Wrap; complex API with safe Extract Method -> Responsibility-Based Extraction.
3. Extract cohesive transport responsibilities (Receiver, Sender, Store) behind narrow domain interfaces.
4. Move core domain decision logic into plain classes taking those interfaces and cover them with fast unit tests.

- **Where to use:** Cloud serverless handlers, Express/FastAPI/Spring controllers, CLI integration scripts, and messaging/email daemons clogged with SDK calls.
- **When to avoid:** A 20-line one-off migration script with zero ongoing maintenance or branching business logic.
- **Verification check:** Core business policy classes compile and pass unit tests without initializing any network, SMTP, HTTP, or cloud SDK client.

### Engineering Trade-Offs

- **Skin and Wrap the API vs. Responsibility-Based Extraction?** Skin and Wrap gives maximum test coverage (only a trivial 1-to-1 delegation layer stays uncovered) and full vendor isolation, but creates heavy boilerplate on huge APIs. Responsibility-Based Extraction yields cleaner domain layers quickly on complex APIs, though the extracted transport adapter still holds multi-line API sequencing that may need integration checks.
- **Keep framework message types (e.g., `javax.mail.Message`) in domain interfaces vs. mapping to pure domain DTOs?** Keeping a simple vendor value type temporarily speeds up the first legacy refactoring step; map to pure domain DTOs once tests exist if vendor lock-in or `final` constructors get in the way.

### Skin and Wrap the API vs. Responsibility-Based Extraction

| Criterion | Skin and Wrap the API | Responsibility-Based Extraction |
| --- | --- | --- |
| Ideal API Size | Small to medium API surface | Large, intricate, multi-object APIs (e.g., JavaMail, AWS SDK) |
| Design Vocabulary | Mirrors vendor API names & signatures | Elevates to application domain concepts (MailSender, MailForwarder) |
| Tooling Needed | Safe even without refactoring tools (Preserve Signatures) | Works best with safe automated Extract Method support |
| Uncovered Boundary | Ultra-thin 1-line delegating wrappers | Cohesive transport classes bundling multi-step API sequences |

### Anti-Patterns & AI-Era Traps

- Skipping tests on 'glue code' until a 50-line API script silently mutates into a 1,500-line mission-critical daemon.
- LLM Trap: Trying to Skin-and-Wrap all 80 methods of a massive SDK instead of extracting 2 domain-level responsibilities like `MailSender` and `MailReceiver`.

### Big-Picture Connections

- **fundamentos-arq** (Layered & Hexagonal (Ports and Adapters) Architecture): Figure 15.1's `MailForwarder` flanked by `MessageProcessor` and `MailService` interfaces is a textbook incremental step toward Ports and Adapters architecture.

---

## Ch. 19: My Project Is Not Object Oriented. How Do I Make Safe Changes?

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 231–244
- **Focus:** Procedural & C Legacy Seams
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#non-oo-legacy-code

> **Core idea:** Procedural languages like C lack native Object Seams, but you can still test safely by finding Pinch Points, exploiting Link Seams, Preprocessing Seams (`#ifdef TESTING` + separate `.tst` includes), and Function Pointers—or incrementally wrapping global functions as objects when migrating C toward C++.

### Section-by-Section Map

- **19.1 · Easy vs. Hard Procedural Cases: Link Seams & Preprocessing Seams:** Pure C functions operating on passed structs (like Linux kernel `set_writetime(struct buffer_head *buf, int flag)`) are easy to unit test directly. Hard cases—like `scan_packets()` calling an external `ksr_notify()` library routine—require non-OO seams: (1) Link Seams (linking tests against a fake stub object file defining `ksr_notify`), or (2) Preprocessing Seams (`#include "scannertestdefs.h"` redefining `ksr_notify` under `#ifdef TESTING` and `#include "testscanner.tst"` at the bottom to keep tests out of the production `.c` file cleanly).
  - Start at a Pinch Point in procedural systems to cover larger swaths with fewer non-OO seam incisions.
  - Use Link Seams (stub `.o` libraries) or Preprocessing Seams (`#ifdef TESTING` via dedicated header/test includes) to intercept external C calls.
  - Separate `#include "testscanner.tst"` keeps production C files readable while allowing tests to access `static` file-scoped functions.
- **19.2 · Adding New Behavior in C & Function Pointer Seams:** When adding new behavior to procedural C code, apply Sprout-style design: write clean, self-contained new functions taking plain data structs and callbacks/function pointers rather than hard-coding external I/O calls. Replace Function with Function Pointer creates a runtime-swappable seam inside C structs or globals (`void (*notify)(int, struct rnode_packet*)`) so unit tests can inject fake handlers without recompiling macros or swapping linker archives.
  - Write new C behavior in decoupled functions accepting data structs and function pointers.
  - Function pointers provide explicit runtime seams in plain C—analogous to single-method interfaces in OO.
- **19.3 · Taking Advantage of Object Orientation ('It's All Object Oriented'):** Feathers offers a revelatory insight: every procedural C program is ALREADY object-oriented—it just tragically has only ONE giant object (`class program`). When a procedural language has an OO successor (like compiling C under C++), you can mechanically apply Encapsulate Global References (wrapping `extern "C" ksr_notify` in `ResultNotifier` with `virtual void ksr_notify(...)`, declaring `globalResultNotifier`, letting compiler errors guide call-site updates, and then injecting `ResultNotifier&` into a `Scanner` class). Unlike Link/Preprocessing seams, Object Seams actively improve long-term design.
  - A procedural program with 100 global functions is structurally identical to a single god-object class `program`.
  - When C -> C++ migration is available, Encapsulate Global References turns C functions into explicit Object Seams safely via compiler errors.
  - Link and Preprocessing seams get C under test, but only modularization/Object seams improve design over time.

### Theoretical Foundation

Procedural legacy systems (C, COBOL, embedded firmware, legacy PHP/Perl scripts) suffer acutely from the Legacy Code Dilemma because direct function calls bind symbols statically at compile/link time. Rather than surrendering to Edit-and-Pray, Feathers layers three practical escape valves: Preprocessing Seams for zero-architecture surgical interception, Link Seams for whole-library substitution, and Function Pointers (or incremental C++ object wrapping) to evolve lasting modular seams.

Feathers' observation that 'every procedural program is already object-oriented—just with one giant object' reframes C-to-C++ modernization from a scary paradigm leap into a purely mechanical refactoring: grouping related functions and globals with `Encapsulate Global References` creates true Object Seams that improve both testability and long-term modularity.

### Principles & Heuristics

- **Use Link/Macro Seams to Stabilize Procedural Code, Then Evolve Explicit Runtime Seams:** Start with Link or Preprocessing Seams at a procedural Pinch Point to establish tests fast; introduce Function Pointers or Encapsulated Objects as you add new behavior. *(Build-time seams unblock immediate testing without risky edits, while runtime function pointers and objects improve modularity permanently.)*

### Worked Practical Examples

#### Testing C `scan_packets()` via Separated Macro Header + Function Pointer Evolution

- **Scenario:** A legacy C packet scanner `scan_packets()` directly calls external hardware/alert routine `ksr_notify(scan_result, current)` inside a loop.
- **Implementation:** Step 1 (Fast Seam): add `#include "scannertestdefs.h"` (which under `-DTESTING` redirects `ksr_notify` to a recording stub) so tests run immediately. Step 2 (Clean Runtime Seam): introduce a function pointer `ksr_notify_fn` defaulting to `ksr_notify` so tests swap it directly at runtime.

```text
/* Step 1: scannertestdefs.h (Preprocessing Seam) */
#ifdef TESTING
static int notify_count = 0;
#define ksr_notify(code, pkt) (notify_count++)
#endif

/* Step 2: Explicit Function Pointer Seam (no recompilation needed!) */
typedef void (*notify_fn_t)(int, struct rnode_packet *);
notify_fn_t ksr_notify_fn = ksr_notify; /* default prod binding */
/* In test: ksr_notify_fn = fake_notify; scan_packets(&pkt, DUP_SCAN); */
```

- **Outcome:** Legacy C packet-scanning logic gets fast host-machine unit tests without hardware or external libraries, then progressively sheds macro complexity.

### How to Apply

1. Check if the target C/procedural function already operates purely on passed structs (if so, test directly!).
2. For functions calling external I/O/library routines, locate a Pinch Point and apply a Link Seam (stub `.o` in test Makefile) or Preprocessing Seam (`#ifdef TESTING` header).
3. Keep test code out of production `.c` files using dedicated `.h`/`.tst` includes or separate test translation units.
4. Write new procedural logic in pure functions taking data structs and function-pointer callbacks.
5. If migrating C to C++, use `extern "C"` + Encapsulate Global References to introduce clean Object Seams incrementally.

- **Where to use:** Embedded C firmware, OS/kernel utilities, COBOL/FORTRAN maintenance, and procedural scripting codebases lacking classes.
- **When to avoid:** Do not use `#define` macro seams in C++ or OO languages where virtual Object Seams or dependency injection already work cleanly.
- **Verification check:** The procedural unit test binary compiles and runs on the developer workstation in <2 seconds with zero hardware or live OS side effects.

### Engineering Trade-Offs

- **Link Seam vs. Preprocessing Seam vs. Function Pointer in C?** Link Seams touch zero production lines but apply globally per test executable and require Makefile wiring. Preprocessing Seams can override even macros/inline calls but risk preprocessor bugs. Function Pointers require small code edits yet make per-test runtime swapping explicit and clean.
- **Keep codebase in pure C vs. incrementally compiling under C++ for Object Seams?** Hardware/ABI constraints sometimes mandate pure C (where function pointers and struct vtables suffice). Where C++ compilation is feasible, wrapping globals into lightweight classes unlocks dramatically better modularization and testing seams.

### Anti-Patterns & AI-Era Traps

- Littering production `.c` files with inline `#ifdef TESTING` test runners and assertions instead of isolating them in separate test files.
- LLM Trap: Rewriting idiomatic C structs/functions into heavyweight C++ inheritance hierarchies all at once instead of using minimal `extern "C"` wrappers and function pointers.

### Big-Picture Connections

- **pragmatic-programmer** (Decoupling & Event/Callback Driven Design): Function pointers in C achieve the exact same inversion of control and decoupling that interfaces and closures provide in higher-level languages.

---

## Ch. 21: I'm Changing the Same Code All Over the Place

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 269–288
- **Focus:** Emergent Design via DRY
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#removing-code-duplication

> **Core idea:** Zealously removing small pockets of duplication step-by-step—making subtle differences uniform before extracting and pulling up shared behavior—causes orthogonal, Open/Closed abstractions to emerge naturally without big upfront rewrites.

### Section-by-Section Map

- **21.1 · Abbreviating & Unifying Similar Code Step-by-Step (Command Hierarchy):** Using Brian Button's classic Java networking example (`AddEmployeeCmd` and `LogonCommand` duplicating binary header, size calculation, null-terminated field serialization, and footer), Feathers demonstrates mechanical duplication removal under unit tests: introduce a common `Command` superclass, pull up shared constants (`header`, `footer`, `SIZE_LENGTH`, `CMD_BYTE_LENGTH`), extract `writeField()`, unify slightly differing variable names (`fields` list), and apply Template Method (`write()` calling `writeBody()`, `getSize()` calling `getBodySize()`, and abstract `getCommandChar()`).
  - Remove duplication incrementally in small, tested steps—no grand re-architecture required.
  - When two blocks are almost identical, first transform them to look identical (abbreviate/unify names and structures), then extract and pull up.
  - Remember the Normalized Hierarchy rule: make varying hooks (`getCommandChar()`) abstract in the superclass.
- **21.2 · Orthogonality ('Single Knobs') & The Open/Closed Principle:** The startling payoff of ruthless duplication removal is emergent design: concepts that never existed explicitly in the original code ('field', 'body', 'header', 'footer') crystallize into single-purpose methods—giving your system Orthogonality (one 'knob' per behavior: changing the field terminator from `0x00` to `0x01` touches exactly one line in `writeField()`). Naturally, the refactored design aligns with Bertrand Meyer's Open/Closed Principle: open for extension (new commands simply extend `Command` and populate `fields`) yet closed to modification.
  - Orthogonality = one single 'knob' to turn for each independent behavioral change.
  - Eliminating duplication mechanically causes clean abstractions and Open/Closed extensibility to emerge organically.

### Theoretical Foundation

Duplication is rarely 100% character-for-character copy-paste; it is usually structural similarity masked by slightly different variable names or ordering (`name`/`address`/`city` vs. `userName`/`passwd`). By iteratively making nearly identical code strictly identical—parameterizing the differences or moving fields into a uniform collection—you unlock clean extraction and pull-up refactorings without speculative upfront design.

Notice that Feathers is careful NOT to conflate accidental visual similarity with true conceptual duplication: pull up genuinely shared protocol mechanics (`writeField`, `getSize`, `write`) while keeping genuinely distinct variations parameterized.

### Principles & Heuristics

- **Make Nearly Identical Code Identical Before Extracting:** Normalize variable names, data structures, and statement ordering across duplicated blocks first, then extract the shared helper or pull up the template method under tests. *(Small, mechanical unifying steps preserve behavior continuously and reveal true domain abstractions like `fields` and `writeBody()`.)*

### Inspected Diagrams & Visual Models

#### Figure 21.5 (p. 306) — Command Hierarchy After Pulling Up Duplication (Template Method)

- **What it shows:** UML diagram (PDF p. 306) showing the final normalized `Command` superclass owning `-header`, `-footer`, `-SIZE_LENGTH`, `-CMD_BYTE_LENGTH`, `-fields: List`, abstract `#getCommandChar(): byte[]`, and shared `-writeField()`, `-writeBody()`, `-getFieldSize()`, `-getBodySize()`, `-getSize()`, `+write(OutputStream)`, with ultra-slim subclasses `AddEmployeeCmd` and `LoginCommand` only populating `fields` and returning their command byte.
- **Key insight:** Purely mechanical duplication removal distilled two copy-pasted networking classes into a textbook Open/Closed Template Method hierarchy where adding a third command takes 6 lines.

```text
                +-----------------------------------+
                |         {abstract} Command        |
                | - header, footer, fields : List   |
                | # getCommandChar() {abstract}     |
                | + write(OutputStream) [Template]  |
                | - writeField(), writeBody()       |
                | - getSize(), getBodySize()        |
                +-----------------------------------+
                                  ^
                   +--------------+--------------+
        +------------------+            +----------------+
        |  AddEmployeeCmd  |            |  LoginCommand  |
        | #getCommandChar()|            | #getCommandChar|
        +------------------+            +----------------+
```

### Worked Practical Examples

#### Eliminating Wire-Protocol Duplication into Single Orthogonal Knobs

- **Scenario:** Every command class repeats `outputStream.write(field.getBytes()); outputStream.write(0x00);` for each field and recalculates packet length manually.
- **Implementation:** Store fields in a `List<String> fields` on base `Command`, extract `writeField()` and `writeBody()`, and pull up `write()` and `getSize()`. Changing the terminator or adding a new command now touches a single place.

```text
abstract class Command {
    protected final List<String> fields = new ArrayList<>();
    protected abstract byte[] getCommandChar();
    public void write(OutputStream out) throws Exception {
        writeHeader(out); writeBody(out); writeFooter(out);
    }
    protected void writeField(OutputStream out, String f) throws Exception {
        out.write(f.getBytes()); out.write(0x00); // Single orthogonal knob!
    }
    protected void writeBody(OutputStream out) throws Exception {
        for (String f : fields) writeField(out, f);
    }
}
```

- **Outcome:** New protocol commands drop from ~50 error-prone lines to ~8 lines, and protocol framing changes require editing exactly one method.

### How to Apply

1. Ensure characterization or unit tests cover both duplicated areas before refactoring.
2. Align minor structural differences first (extract tiny helpers like `writeField()`, unify local names/collections).
3. Pull up identical constants and methods into a shared collaborator, utility, or normalized abstract base class.
4. Keep genuinely varying pieces parameterized via abstract hooks or strategy objects.
5. Re-run unit tests after every tiny extraction step.

- **Where to use:** Copy-pasted handlers, protocol serializers, CRUD controllers, or repeated business validation pipelines where every bug fix requires editing 5–10 files.
- **When to avoid:** Do not merge two code blocks that merely look syntactically similar today if they represent different domain policies destined to evolve independently (accidental duplication).
- **Verification check:** Verify that modifying one conceptual rule (e.g., field terminator byte) requires changing exactly one line across the codebase.

### Engineering Trade-Offs

- **Pull up duplication via Inheritance (Template Method) vs. Composition (shared Serializer/Formatter collaborator)?** Template Method is super fast and mechanical when classes already share a clear single taxonomy (`Command`). Composition is better when classes already inherit from different base classes or need multiple independent serialization formats.
- **Deduplicate immediately on the second occurrence vs. waiting for the Rule of Three?** For clear mechanical protocol duplication (same binary wire format), deduplicating on occurrence #2 pays off immediately. For evolving business rules whose common abstraction is still unclear, waiting for #3 avoids premature wrong abstractions.

### Anti-Patterns & AI-Era Traps

- Deduplicating unrelated domain rules into one bloated 'GodHelper' with 6 boolean flags just because their code looked visually similar.
- LLM Trap: Copy-pasting an existing 60-line command/handler class to add a new feature instead of pulling up the shared template method, multiplying the maintenance knobs.

### Big-Picture Connections

- **pragmatic-programmer** (DRY (Don't Repeat Yourself) & Orthogonality): Chapter 21 is a worked refactoring proof of Thomas & Hunt's DRY and Orthogonality principles—showing how mechanical deduplication produces single-purpose knobs.

---

## Ch. 23: How Do I Know That I'm Not Breaking Anything?

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 309–318
- **Focus:** Pre-Test Surgical Discipline
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#safe-editing-without-tests

> **Core idea:** Code never fatigues on its own—only human edits break it; before tests exist, keep dependency-breaking incisions ultra-safe through five disciplines: Hyperaware Editing, Single-Goal Editing, Preserve Signatures, Lean on the Compiler, and Pair Programming.

### Section-by-Section Map

- **23.1 · Hyperaware Editing & Single-Goal Editing:** Unlike physical steel or plastic, software never wears out—every fault enters via an edit. Hyperaware Editing means classifying every keystroke consciously as either behavior-preserving (comment, formatting, mechanical rename) or behavior-changing (literal edit, calling a new method). Single-Goal Editing enforces Feathers' mantra: 'Programming is the art of doing one thing at a time.' Never interrupt a refactoring mid-way to fix an unrelated method you just noticed—jot the side task on a notepad, finish your current single goal, verify tests/compile, and only then pick up the next item.
  - Code does not break until someone edits it—every keystroke either changes behavior or preserves it.
  - Single-Goal Editing: write discovered side-tasks on a scratchpad instead of nesting unfinished edits.
  - Doing one thing at a time is empirically faster than heroic multi-threaded firefighting.
- **23.2 · Preserve Signatures, Lean on the Compiler & Pair Programming:** Three mechanical and social safety nets protect uncovered incisions: (1) Preserve Signatures—copy/paste exact parameter lists, types, and names verbatim when extracting or delegating so you eliminate accidental argument-order or type-conversion mistakes; (2) Lean on the Compiler—deliberately alter a declaration (e.g., wrapping globals in a struct or swapping a type to an interface) so compiler errors deterministically point you to every call site, WHILE remembering the compiler's blind spot: inheritance (commenting out a method/field may silently fall back to a superclass definition with zero compiler errors!); and (3) Pair Programming—Feathers insists on pairing during pre-test dependency breaking because 'working in legacy code is surgery, and doctors never operate alone.'
  - Preserve Signatures: cut/copy/paste exact signatures verbatim during pre-test dependency breaks.
  - Lean on the Compiler: break a declaration intentionally, fix every compile error—but ALWAYS check inheritance/overriding/shadowing manually!
  - Pair Programming provides a live second pair of eyes during uncovered surgery.

### Theoretical Foundation

Chapter 23 directly answers the skeptic's biggest question about the Legacy Code Dilemma: 'If Chapter 25 techniques are performed BEFORE tests exist, why won't they introduce bugs?' The answer is stacking five orthogonal error-reduction layers—single-goal focus, keystroke awareness, verbatim signature copying, deterministic compiler type-checking, and real-time pair review—reducing pre-test defect probability to near zero.

Recognizing the inheritance blind spot in 'Lean on the Compiler' separates seasoned engineers from novices: static type systems catch missing symbols brilliantly, but silently resolve shadowed fields and overridden methods to parent classes unless you explicitly inspect the hierarchy.

### Principles & Heuristics

- **Do One Thing at a Time & Verify Before Switching:** Capture newly discovered cleanups on a scratchpad rather than stacking nested edits before the current edit compiles and passes tests. *(Unfinished multi-goal edits erase error localization and routinely consume 75% of a session untangling self-inflicted breakage.)*
- **Know the Inheritance Blind Spot of Lean on the Compiler:** Never assume zero compiler errors after removing/renaming a member proves it is unused—explicitly check superclasses and subclasses for overriding or field shadowing. *(In OO languages, removing a subclass member silently exposes an inherited superclass member with the exact same name.)*

### Worked Practical Examples

#### Lean on the Compiler + Preserve Signatures During Encapsulate Global References

- **Scenario:** Two global variables `domestic_exchange_rate` and `foreign_exchange_rate` are referenced across 18 C++ files without tests.
- **Implementation:** Move both declarations verbatim (Preserve Signatures) into `struct Exchange { double domestic_exchange_rate; double foreign_exchange_rate; };` with global instance `Exchange exchange;`, compile immediately, and jump from error to error prefixing `exchange.` with a pair partner watching.

```text
// Step 1: Alter declaration intentionally (zero logic edits!)
struct Exchange {
    double domestic_exchange_rate;
    double foreign_exchange_rate;
};
extern Exchange exchange;
// Step 2: Compile -> compiler lists all 18 sites deterministically!
// total = domestic_exchange_rate * shares;  -->  total = exchange.domestic_exchange_rate * shares;
```

- **Outcome:** All 18 sites update mechanically with compiler proof and zero behavioral drift.

### How to Apply

1. Keep a visible scratchpad next to you; enforce Single-Goal Editing by parking side ideas immediately.
2. Before every keystroke in uncovered code, verify whether the edit is strictly behavior-preserving.
3. Use Preserve Signatures (copy/paste exact parameter lists) when delegating or extracting seams.
4. Use Lean on the Compiler (deliberate declaration change -> fix compiler errors), checking superclasses/subclasses for inheritance/shadowing blind spots.
5. Pair with another engineer (or perform an explicit line-by-line diff audit with a human reviewer) on every pre-test dependency break.

- **Where to use:** Every Chapter 25 dependency-breaking edit performed BEFORE unit tests cover the target code.
- **When to avoid:** Do not use Lean on the Compiler blindly in dynamically typed languages (Python/JS/Ruby without strict typecheckers) or in huge slow-building C++ trees where search + incremental firewalls are needed first.
- **Verification check:** Review `git diff`: every single changed line belongs to ONE mechanical goal, preserves exact types/signatures, and compiles with zero warnings.

### Engineering Trade-Offs

- **Preserve Signatures verbatim vs. 'improving' parameter names/types during pre-test extraction?** Improving signatures mid-incision introduces subtle type narrowing, swapped arguments, or missed defaults. Preserve exact signatures until characterization tests turn green, then clean up signatures freely.
- **Solo pre-test edits vs. Pair Programming on risky legacy incisions?** Solo editing feels cheaper on paper, but one missed side effect or shadowing bug in uncovered legacy code can trigger a costly production outage. Pairing catches blind spots in real time and spreads legacy knowledge.

### Anti-Patterns & AI-Era Traps

- Turning a 5-minute dependency break into a 3-hour multi-goal cleanup spree across 14 unrelated files without tests.
- LLM Trap: Letting an AI agent run unchecked multi-file 'refactor + feature + cleanup' edits on an untested legacy repo—violating Hyperaware Editing, Single-Goal Editing, and Preserve Signatures simultaneously.

### Big-Picture Connections

- **pragmatic-programmer** (Programming Deliberately & Small Reversible Steps): Hyperaware Editing and Single-Goal Editing operationalize 'Avoid Programming by Coincidence' at the individual keystroke level.

