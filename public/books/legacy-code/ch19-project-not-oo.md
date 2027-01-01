# WELC Chapter 19: My Project Is Not Object Oriented. How Do I Make Safe Changes?

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 231–244 (PDF 254–267)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch19-project-not-oo
- **Ledger Coverage:** 5 extracted, 0 merged, 0 skipped (5/5 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Procedural legacy systems (C, COBOL, FORTRAN, Pascal, BASIC) lack the convenient Object Seams of OO and many functional languages, making it tempting to 'think really hard, patch, and pray'. Still, safe change is completely achievable: find Pinch Points and apply Link Seams or C Preprocessing Seams (`#ifdef TESTING` + separate `.h`/`.tst` includes), write new features via pure-logic extraction (`form_command` before `mart_key_send`) or function-pointer structs (`struct database`), and—whenever an OO successor like C++ exists—mechanically subdivide 'the one giant object' using `Encapsulate Global References` + `Parameterize Constructor` to unlock design-improving Object Seams.

## §19.1 · Procedural Seams: Easy Data Functions (`set_writetime`) vs. Hard Side-Effecting Functions (`scan_packets`: Link Seam vs. C Preprocessing Seam) (pp. 231–236)

> **Plain idea:** Procedural languages (C, COBOL, FORTRAN, Pascal, BASIC) lack built-in Object Seams, so the macro strategy is to target a Pinch Point (Ch. 12) and break dependencies via Link Seams or Preprocessing Seams. Pure struct/global functions like Linux's `set_writetime()` test cleanly out of the box; functions hitting external I/O like `scan_packets()` calling `ksr_notify()` can be isolated either with a Link Seam fake library (best for peripheral calls, tedious when varying return values per test because each executable allows only one definition) or with C `#ifdef TESTING` macro definitions cleanly factored into `scannertestdefs.h` and `testscanner.tst`.

**The Procedural Testing Dilemma (pp. 231–232):** Non-OO paradigms include rule-based, functional, and constraint-based languages, yet plain procedural languages (**C, COBOL, FORTRAN, Pascal, BASIC**) remain by far the most widespread. Lacking the seams of OO (and many functional) languages, procedural legacy code tempts teams to think hard, patch, and pray. Standard counter-strategy: find a **Pinch Point (180)** to cover a large chunk at once using a **Link Seam (36)**—and a **Preprocessing Seam (33)** if the language has a macro preprocessor.

**An Easy Case — Linux Kernel `set_writetime` (p. 232):** Not all procedural code is hard to test! Linux's `void set_writetime(struct buffer_head *buf, int flag)` reads global `jiffies` and `bdf_prm.b_un.age_super` / `age_buffer` and updates `buf->b_flushtime` based on `buffer_dirty(buf)`. A test simply sets `jiffies`, constructs a `buffer_head`, calls `set_writetime`, and inspects `buf->b_flushtime`.

**A Hard Case — `scan_packets` & `ksr_notify`: Link Seam vs. C Preprocessing Seam (pp. 232–236):** `scan_packets(struct rnode_packet *packet, int flag)` loops over packets calling `loc_scan` and external library function `ksr_notify(scan_result, current)` (sending third-party notifications).
- **Link Seam (pp. 233–234):** Link a fake library containing `void ksr_notify(...) {}`. Ideal when many vendor library calls are **peripheral** to main logic; **messy/tedious for sensing or varying return values across tests** because link-time substitution permits only **one function definition per executable**, forcing global flags/conditionals inside fake bodies.
- **C Preprocessing Seam (pp. 234–236):** Define `#ifdef TESTING` -> `#define ksr_notify(code, packet)` to compile the call away and run `<assert.h>` tests! To avoid polluting production `.c` files with inline tests, split into `#include "scannertestdefs.h"` (top) and `#include "testscanner.tst"` (bottom)—or forward-declare tested functions so everything moves to the top include—then run individual test functions (`test_port_invalid`, `test_body_not_corrupt`, `test_header`) from a separate `main()` (or C unit-test frameworks from `www.xprogramming.com`). Restrict rampant macro use strictly to `#ifdef TESTING` so production remains unharmed; procedural languages without macro preprocessors rely on Link Seams covering larger chunks.

### Principle: Isolate Procedural Side Effects via Link Seams for Peripheral Libraries and `#ifdef TESTING` Include Files for Surgical C Unit Tests
- **Rule:** Use Link Seam fake libraries to silence peripheral vendor calls across a procedural pinch point; in C, isolate test-only macro overrides and assertions into dedicated `*.h`/`*.tst` includes guarded by `#ifdef TESTING`.
- **Rationale:** Separate test includes keep production C files clean and readable while letting tests break thorny direct calls without modifying production logic.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Names C, COBOL, FORTRAN, Pascal, and BASIC; recommends Pinch Points + Link Seams + Preprocessing Seams (pp. 231–232).
- Contrasts Linux kernel `set_writetime` (easy case) with `scan_packets` / `ksr_notify` (hard case) (pp. 232–233).
- Explains Link Seam's one-definition-per-executable sensing limitation and shows C `#ifdef TESTING` separated into `scannertestdefs.h` + `testscanner.tst` + multi-test `main()` (pp. 233–236).

**What we infer:**
- Because `#include "testscanner.tst"` lives inside the same compilation unit as `scan_packets`, it can also reach file-scoped `static` C helper functions that a separate `.c` file could not link against.

*The code reproduces Feathers' exact `scannertestdefs.h` + `testscanner.tst` C separation pattern from p. 235.*

### Worked Example (Created): Clean C Preprocessing Seam Around `scan_packets` via `scannertestdefs.h` & `testscanner.tst` (pp. 234–235)
- **Scenario:** C function `scan_packets` calls side-effecting `ksr_notify(scan_result, current)`, and embedding `#ifdef TESTING` blocks inline clutters the production source file.
- **Implementation:** Factor `#ifdef TESTING` macro definitions (`#define ksr_notify(code, packet)`) into `scannertestdefs.h` and unit tests into `testscanner.tst`, compiling with `-DTESTING` only for the test executable.

```text
#include "ksrlib.h"
#include "scannertestdefs.h"   /* #ifdef TESTING: #define ksr_notify(c,p) */
int scan_packets(struct rnode_packet *packet, int flag) {
    /* ... calls loc_scan(...) and ksr_notify(scan_result, current) ... */
}
#include "testscanner.tst"     /* #ifdef TESTING: test_port_invalid(), ... */
```

- **Outcome:** Production C file stays clean while `-DTESTING` compiles and runs isolated tests with zero external notifications.

### How to Apply
1. Check first whether the procedural function only transforms structs/globals (`set_writetime`)—if so, test directly.
2. For peripheral vendor library calls, build a Link Seam fake library; when sensing or per-test variation is needed in C, use `#ifdef TESTING` macro substitution.
3. Factor macro overrides (`*testdefs.h`) and test routines (`*.tst`) into separate included files so production source remains clean.
- **Where to use:** Legacy C, COBOL, FORTRAN, Pascal, and embedded procedural modules lacking Object Seams.
- **When NOT to use:** Never allow test-only macro redefinitions to leak into production builds (`#ifdef TESTING` must be strictly excluded from release flags).
- **Verification:** Release build compiles identically without `-DTESTING`, while test build runs assertions deterministically with zero external I/O.

### Trade-Offs & Common Mistakes
- **Link Seam fake library vs. C Preprocessing Seam (`#ifdef TESTING`)?** Link Seams require zero edits to production `.c` files and work across non-C procedural languages, but limit you to one fake definition per binary; Preprocessing Seams allow surgical per-file macro overrides in C at the cost of two `#include` lines.
- [Anti-pattern] Embedding hundreds of lines of `#ifdef TESTING` macros and `main()` tests inline inside production `.c` files instead of factoring out `*testdefs.h` and `*.tst`.
- [Anti-pattern] Using rampant macro substitution in production code rather than restricting it strictly to test harnesses.

### Links
- [extends] **legacy-code/the-seam-model**: Applies Chapter 4's Preprocessing Seams (p. 33) and Link Seams (p. 36) to real procedural C legacy codebases.

- **Search terms:** procedural legacy code C COBOL FORTRAN Pascal BASIC set_writetime Linux buffer_head jiffies scan_packets ksr_notify Link Seam one definition per executable Preprocessing Seam ifdef TESTING scannertestdefs.h testscanner.tst

---

## §19.2 · Adding Procedural Behavior (`form_command` Pure Core & Function-Pointer `struct database`), C -> C++ Migration (`ResultNotifier` / `Scanner`) & 'All Procedural Programs Are One Object' (pp. 236–244)

> **Plain idea:** When adding new procedural features, bias toward new testable functions: peel pure computation (`form_command`) away from thin I/O wrappers (`send_command` -> `mart_key_send`), or pass a function-pointer struct (`struct database { (*retrieve); (*update); }`) when sequencing external calls (`calculate_loan_interest`). Better yet, if your language has an OO path (C -> C++, VB, OO COBOL/FORTRAN), realize every procedural program is already 'one giant object' (`class program`)—use `Encapsulate Global References` + `Parameterize Constructor` (`ResultNotifier` & `Scanner`) as a safe mechanical wedge to unlock Object Seams that actually improve design over time.

**Adding New Procedural Behavior — Pure Extraction & Function-Pointer Seams (pp. 236–239):** Bias toward introducing **new functions** rather than bloating old ones, using TDD to guide design cleanly.
1. **Pure Computational Extraction (`send_command` -> `form_command`, pp. 236–238):** Instead of burying string construction directly above `mart_key_send(message)` inside `send_command`, test-drive `char *form_command(int id, char *name, char *command_string)` returning the formatted message (`"<-rsp-Mike Ratledge><56:78:cusp-:78><-rspr>"`), leaving `send_command` as a tiny 3-line wrapper (`form_command` -> `mart_key_send` -> `free`).
2. **Function-Pointer Struct Seam (`calculate_loan_interest`, pp. 238–239):** When external call sequencing dominates (`db_retrieve`, `db_update`), define `struct database { void (*retrieve)(struct record_id id); void (*update)(struct record_id id, struct record_set *record); };`, wire pointers to real DB functions in production and fakes in tests, and invoke via old-style `(*db.update)(...)` or OO-like `db.update(...)` (works in any language with function pointers!). **Fallback Without Function Pointers (p. 238):** If your procedural language does **not** support function pointers when sequencing external calls (like `calculate_loan_interest`), Feathers advises a pragmatic fallback: **skip writing the test first, write the function as carefully as possible, and test it at a higher level.**

**Taking Advantage of Object Orientation — 3 Object-Seam Benefits & C -> C++ Wedge (pp. 239–242):** Object Seams offer **3 big advantages (p. 239)**: (1) easy to notice in code, (2) break code into smaller understandable pieces, (3) provide flexibility for future extension. Languages with OO successors include **Visual Basic, OO COBOL, OO FORTRAN, and C -> C++**. Mechanical C -> C++ recipe on `scan_packets` / `ksr_notify`:
1. Compile under C++ (whole project or piece by piece).
2. Wrap `ksr_notify` in `class ResultNotifier { public: virtual void ksr_notify(...); };` delegating to `extern "C" void ksr_notify(...)` (`::ksr_notify`) via `Preserve Signatures (312)`.
3. Create `ResultNotifier globalResultNotifier;` and let compiler errors guide updating call sites to `globalResultNotifier.ksr_notify(...)`.
4. Apply `Encapsulate Global References (339)` again to put `scan_packets` inside `class Scanner` holding `ResultNotifier& notifier;`, using `Parameterize Constructor (379)` (`Scanner() : notifier(globalResultNotifier) {}` + `Scanner(ResultNotifier& n) : notifier(n) {}`). Safe, mechanical wedge!

**'It's All Object Oriented' & Design Payoff (pp. 242–244):** Every procedural program is already object-oriented—**it just sadly contains ONE giant object!** Wrapping 100 C functions (`db_find`, `process_run`) inside `class program { ... };` with `int main(int ac, char **av) { program the_program; return the_program.main(ac, av); }` preserves 100% identical behavior; `Encapsulate Global References` simply carves that one object into testable pieces! Closing insight (p. 244): **Link and Preprocessing Seams get code under test, but do NOT improve design beyond that**—moving toward an OO successor unlocks Object Seams that steadily transform legacy architecture (Ch. 20).

### Principle: Separate Pure Procedural Logic or Inject Function-Pointer Structs—and Migrate Toward Object Seams Whenever an OO Successor Exists
- **Rule:** Test-drive pure helper functions (`form_command`) or function-pointer tables (`struct database`) in pure procedural code; when C++/OO migration is available, use `Encapsulate Global References` + `Parameterize Constructor` to subdivide the monolithic program object.
- **Rationale:** Link and macro seams only unlock testing, whereas pure separation, function-pointer tables, and Object Seams actively improve long-term modularity and extensibility.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks through C `send_command` -> pure `form_command` (`mart_key_send`) and `calculate_loan_interest` -> `struct database` function-pointer table (pp. 236–239).
- Lists the 3 benefits of Object Seams and walks through the 4-step C -> C++ `ResultNotifier` / `Scanner` migration using `extern "C"`, `Preserve Signatures`, `Encapsulate Global References`, and `Parameterize Constructor` (pp. 239–242).
- Demonstrates 'It's All Object Oriented' (`class program` wrapping `db_find` & `process_run`) and concludes Link/Preprocessing Seams don't improve design beyond testing while Object Seams do (pp. 242–244).
- Gives the pragmatic fallback for procedural languages without function pointers when sequencing external calls (`calculate_loan_interest`): skip writing the test first, write the function as carefully as possible, and test it at a higher level (p. 238).

**What we infer:**
- Passing a `struct database` table of function pointers in C is functionally identical to a vtable / dependency-injected interface in C++ or Java—bringing Object-Seam ergonomics to strict C environments.

*The code reproduces Feathers' exact C `struct database` function-pointer seam (p. 238) and C++ `ResultNotifier`/`Scanner` wedge (pp. 240–242).*

### Worked Example (Created): C Function-Pointer Seam (`struct database`) & Mechanical C -> C++ `Scanner`/`ResultNotifier` Wedge (pp. 238–242)
- **Scenario:** Procedural C code sequences DB calls (`calculate_loan_interest`) or calls global `ksr_notify` inside `scan_packets`.
- **Implementation:** In strict C, pass `struct database` function pointers; when C++ compilation is available, wrap `extern "C" ksr_notify` in `ResultNotifier` and `scan_packets` in `Scanner(ResultNotifier&)` with a default constructor pointing to `globalResultNotifier`.

```text
// Strict C Function-Pointer Seam (p. 238):
struct database {
    void (*retrieve)(struct record_id id);
    void (*update)(struct record_id id, struct record_set *record);
};

// Incremental C -> C++ Wedge (pp. 240-242):
class ResultNotifier { public: virtual void ksr_notify(int r, struct rnode_packet *p); };
class Scanner {
    ResultNotifier& notifier;
public:
    Scanner() : notifier(globalResultNotifier) {}
    Scanner(ResultNotifier& n) : notifier(n) {}
    int scan_packets(struct rnode_packet *packet, int flag);
};
```

- **Outcome:** Replaces brittle global/link dependencies with clean, per-test swappable seams while preserving 100% existing behavior.

### How to Apply
1. For new procedural features with computation + I/O, write pure computation functions (`form_command`) via TDD and call them from tiny I/O wrappers (`send_command`).
2. For call-sequencing functions in strict C, inject a `struct` of function pointers (`struct database`) swapped to fakes in tests.
3. If an OO successor (like C++) is viable, compile under C++ and mechanically apply `Encapsulate Global References` + `Preserve Signatures` + `Parameterize Constructor` (`ResultNotifier` & `Scanner`).
- **Where to use:** C, embedded firmware, COBOL/FORTRAN maintenance, and incremental C-to-C++ modernization.
- **When NOT to use:** Do not attempt a big-bang rewrite of a C system into 'deep OO'—start with mechanical `Encapsulate Global References` wedges only around code under active change.
- **Verification:** New procedural logic runs pure unit tests without live I/O, and any C++ wedge preserves identical `extern "C"` production delegation.

### Trade-Offs & Common Mistakes
- **Stay in C with Link/Macro/Function-Pointer seams vs. compile incrementally under C++?** Staying in C avoids compiler migration cost when hardware/toolchains prohibit C++; migrating incrementally to C++ unlocks visible, extensible Object Seams that steadily elevate system design.
- [Anti-pattern] Assuming procedural code cannot use TDD and stuffing new business logic directly into untestable I/O functions.
- [Anti-pattern] Dismissing OO migration as 'unnecessary complexity' when your procedural codebase is actually a single giant tangled object.

### Links
- [extends] **legacy-code/dependency-breaking-techniques**: Chapter 25 details the full mechanics of `Encapsulate Global References` (p. 339) and `Parameterize Constructor` (p. 379) used in the C -> C++ `Scanner` migration.

- **Search terms:** Adding New Behavior procedural TDD send_command form_command mart_key_send calculate_loan_interest struct database function pointers Object Seams Visual Basic OO COBOL FORTRAN C++ ResultNotifier extern C globalResultNotifier Scanner Encapsulate Global References class program one big object

---

## All 0 Inspected Figures (Original Redraws)
