# WELC Chapter 25: Dependency-Breaking Techniques (All 24 Techniques)

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 325–414 (PDF 348–437)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch25-dependency-breaking-techniques
- **Ledger Coverage:** 30 extracted, 0 merged, 0 skipped (30/30 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Unlike traditional refactorings (Martin Fowler, 1999) performed AFTER tests exist, Chapter 25 catalogs **24 conservative, behavior-preserving dependency-breaking techniques designed to be executed WITHOUT tests—specifically to get tests in place!** Feathers warns upfront that some techniques will make developers with good design sense flinch—they do NOT immediately make design cleaner; they decouple classes enough to get them under test so real test-backed refactoring can follow. Always pair them with Chapter 23's safety disciplines (`Preserve Signatures`, `Lean on the Compiler`, `Pair Programming`). Every single one of the 24 techniques (alphabetically from `Adapt Parameter` to `Text Redefinition`) is preserved below in full fidelity with its exact steps, concrete book examples, language caveats (C++, Java, C#, Ruby), and all 6 UML/Paper-View figures (Figs. 25.1–25.6).

## §25.1 · Technique 01: Adapt Parameter (`ARMDispatcher` / `HttpServletRequest` -> `ParameterSource`) (pp. 326–329)

> **Plain idea:** Use `Adapt Parameter` when `Extract Interface (362)` is impossible or counterproductive on a method parameter—such as Sun J2EE's `HttpServletRequest` (already a standard interface with ~23+ methods you cannot make extend your narrower interface). Wrap the incoming parameter behind a narrow, responsibility-communicating interface (`ParameterSource.getParameterForName(String)`) with a production adapter (`ServletParameterSource`) and a trivial test fake (`FakeParameterSource`). Note: **`Adapt Parameter` is one case where we do NOT `Preserve Signatures (312)`—so use extra care and keep interface changes small!**

**When to Use & Problem Solved (pp. 326–328):** Prefer `Extract Interface (362)` first whenever you own a parameter's class. Reach for `Adapt Parameter` when the parameter's type is low-level, tied to an implementation technology, or impossible to extract an interface from—e.g., `ARMDispatcher.populate(HttpServletRequest request)` calling `request.getParameterValues(pageStateName)`. `HttpServletRequest` has ~23 declarations (plus superinterface methods) and cannot be edited to extend a new interface. While J2EE mock libraries exist, they keep production code coupled to the wide J2EE API. Wrapping it behind `ParameterSource { String getParameterForName(String name); }` (with `ServletParameterSource` returning `values[0]` or `null` and `FakeParameterSource` returning a public field `value`) creates a narrow seam AND removes J2EE coupling from domain logic.

**Safety Caveats & Callouts (pp. 327–328):** (1) *'Move toward interfaces that communicate responsibilities rather than implementation details.'* (2) **`Adapt Parameter` does NOT `Preserve Signatures (312)`**—keep the new interface close enough that edits inside the method stay trivial (don't redesign for `Null Object Pattern (112)` until AFTER tests exist: *'Safety first'*).

**Exact 6 Steps (p. 329):**
1. Create the new interface you will use in the method (simple and communicative, requiring only trivial changes inside the method).
2. Create a production implementer (`ServletParameterSource`) for the new interface.
3. Create a fake implementer (`FakeParameterSource`) for the interface.
4. Write a simple test case passing the fake to the method.
5. Make the changes needed in the method to use the new parameter.
6. Run your test to verify you can test the method using the fake.

### Principle: Wrap Unmodifiable Wide Parameters Behind a Minimal Responsibility Interface
- **Rule:** When you cannot apply Extract Interface to a parameter (like J2EE's `HttpServletRequest`), wrap it in a tiny domain-focused adapter (`ParameterSource`) while keeping method edits trivial until tests pass.
- **Rationale:** Eliminates giant fake/mock boilerplate and decouples core logic from framework APIs simultaneously.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstrates `ARMDispatcher.populate(HttpServletRequest)` -> `ParameterSource` (`ServletParameterSource` / `FakeParameterSource`), explicitly warns `Adapt Parameter` does NOT `Preserve Signatures (312)`, and lists exact 6 steps (pp. 326–329).

**What we infer:**
- Because `Adapt Parameter` alters the method signature without tests, verify every caller via the compiler (`Lean on the Compiler`) right after Step 5.

*Code reproduces Feathers' `ARMDispatcher`, `ServletParameterSource`, and `FakeParameterSource` from pp. 326–328.*

### Worked Example (Created): Adapting `HttpServletRequest` to `ParameterSource` in `ARMDispatcher` (pp. 326–328)
- **Scenario:** `ARMDispatcher.populate(HttpServletRequest)` only reads the first parameter value yet forces tests to fake 23+ J2EE servlet methods.
- **Implementation:** Define `ParameterSource.getParameterForName(String)`, wrap `HttpServletRequest` in `ServletParameterSource`, and pass `FakeParameterSource` in tests.

```text
interface ParameterSource { String getParameterForName(String name); }
class FakeParameterSource implements ParameterSource {
    public String value;
    public String getParameterForName(String name) { return value; }
}
public void populate(ParameterSource source) {
    String value = source.getParameterForName(pageStateName);
    if (value != null) marketBindings.put(pageStateName + getDateStamp(), value);
}
```

- **Outcome:** Replaces a 23-method framework interface with a 1-method seam that works in millisecond unit tests.

### How to Apply
1. Check if `Extract Interface (362)` works first; use `Adapt Parameter` only when you cannot modify the parameter's type or it is too low-level/wide.
2. Execute the 6 steps: define narrow interface -> write production wrapper -> write fake -> write test -> swap parameter minimally -> run test.
3. Defer extra polish (such as `Null Object Pattern`) until tests are green.
- **Where to use:** Methods accepting unmodifiable wide framework interfaces (`HttpServletRequest`, `ServletContext`, third-party SDK handles).
- **When NOT to use:** Avoid when you own the parameter class and `Extract Interface (362)` can preserve signatures safely.
- **Verification:** Unit tests invoke the target method with `FakeParameterSource` and production callers wrap the real parameter in `ServletParameterSource`.

### Trade-Offs & Common Mistakes
- **Download J2EE mock library vs. `Adapt Parameter`?** Mock libraries avoid changing production signatures yet leave domain code coupled to `HttpServletRequest`; `Adapt Parameter` risks a small non-signature-preserving edit upfront but cleans up the architecture permanently.
- [Anti-pattern] Redesigning the adapted interface aggressively (e.g., changing null semantics) before tests exist, multiplying bug risk without `Preserve Signatures`.
- [Anti-pattern] Implementing all 23+ methods of `HttpServletRequest` manually in every test instead of introducing a 1-method adapter.

### Links
- [relates-to] **legacy-code/method-into-test-harness**: Solves Chapter 10's unmockable framework-parameter trap (`HttpPostedFile`/`HttpServletRequest`) with a clean adapter seam.

- **Search terms:** Adapt Parameter ARMDispatcher populate HttpServletRequest 23 methods ParameterSource getParameterForName ServletParameterSource FakeParameterSource does not Preserve Signatures Null Object Pattern 6 steps

---

## §25.2 · Technique 02: Break Out Method Object (`GDIBrush::draw` -> `Renderer` + `PointRenderer`, Figure 25.1) (pp. 330–336)

> **Plain idea:** When a long method uses instance data/methods on a class that is too painful to instantiate in a test harness (so `Expose Static Method (345)` won't work), move the entire method into a dedicated **method object** class (`Renderer`), preserving signatures into constructor parameters and instance fields, delegating from the original method (`GDIBrush::draw`), and applying `Extract Interface (362)` (`PointRenderer`) to sever the method object's back-reference to the uninstantiable host class (Figure 25.1).

**When to Use & 3 Variations (pp. 330, 335):** If a method is small and touches NO instance state, use `Expose Static Method (345)`. If it is long OR uses instance fields/methods on a hard-to-instantiate class (`GDIBrush::draw(renderingRoots, colors, selection)` calling private `drawPoint`), move it into a method object (`Renderer`) so local variables can become instance variables for testing and decomposition. **Three variations (p. 335):** (1) **Simplest:** original method uses no instance state -> no host reference passed; (2) **Data-only:** method reads host fields -> pass a small data-holding class; (3) **Worst case (shown in Fig. 25.1):** method calls host methods (`drawPoint`) -> pass host pointer first, expose `drawPoint` publicly, then apply `Extract Interface (362)` (`PointRenderer`) so `Renderer` depends ONLY on `PointRenderer`!

**The 'Odd Ending Point' & Evolution (pp. 334–335):** Ending with `GDIBrush` implementing `PointRenderer` solely for `Renderer` (and making private `drawPoint` public) may give you *'a sick feeling in the pit of your stomach'*—Feathers reassures you this is an **intermediate stepping stone**, not the final architecture; once tests exist, you can refactor toward cleaner `PointRenderer` ownership.

**Exact 8 Steps (pp. 335–336):**
1. Create a new class to house the method code (`Renderer`).
2. Create a constructor using `Preserve Signatures (312)` to copy the method's exact arguments; if the method uses host instance data/methods, add a host reference (`GDIBrush *brush`) as the **first argument**.
3. For each constructor argument, declare an identically typed instance variable via `Preserve Signatures (312)` copy/paste and assign all arguments in the constructor.
4. Create an empty execution method on the new class (often `run()`, here `draw()`).
5. Copy the old method body into the execution method and compile (`Lean on the Compiler (315)`).
6. Resolve compiler errors for host fields/methods (qualify via host reference; make host methods public or add getters rather than exposing public fields).
7. Update the original method to instantiate the method object and delegate to it.
8. If needed, apply `Extract Interface (362)` (`PointRenderer`) to break the dependency on the original class.

### Principle: Extract Untestable Monster Methods Into Dedicated Method Objects and Sever Host Back-References via Extract Interface
- **Rule:** Follow the 8-step `Preserve Signatures` + `Lean on the Compiler` sequence to move long methods into a method object (`Renderer`), breaking host coupling via a minimal interface (`PointRenderer`).
- **Rationale:** Turns an uninstantiable host class's monster method into a standalone testable class whose local variables become clean instance state.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks through C++ `GDIBrush::draw` -> `Renderer` + `PointRenderer` (Fig. 25.1), notes all 3 variations, addresses the 'sick feeling' of temporarily exposing private `drawPoint`, and gives exact 8 steps (pp. 330–336).

**What we infer:**
- Pairs directly with Chapter 22's monster-method strategy whenever you want permanent tests rather than throwaway sensing flags.

*Code reproduces Feathers' C++ `PointRenderer` / `GDIBrush` / `Renderer` from pp. 333–334.*

### Worked Example (Created): C++ `GDIBrush::draw` Broken Out Into `Renderer` + `PointRenderer` (pp. 330–334, Fig. 25.1)
- **Scenario:** `GDIBrush` cannot be instantiated in tests due to OS graphics dependencies, yet its long `draw()` method needs changes.
- **Implementation:** Create `Renderer` taking `PointRenderer*` and the exact 3 `draw()` references, make `GDIBrush : public PointRenderer`, and delegate `GDIBrush::draw()` to `Renderer(this, ...).draw()`.

```text
class PointRenderer { public: virtual void drawPoint(int x, int y, COLOR color) = 0; };
class GDIBrush : public PointRenderer {
public:
    void draw(vector<point>& r, ColorMatrix& c, vector<point>& s) { Renderer(this, r, c, s).draw(); }
    void drawPoint(int x, int y, COLOR color);
};
class Renderer {
    PointRenderer *pointRenderer; vector<point>& renderingRoots; ColorMatrix& colors; vector<point>& selection;
public:
    Renderer(PointRenderer *r, vector<point>& rr, ColorMatrix& c, vector<point>& s) : pointRenderer(r), renderingRoots(rr), colors(c), selection(s) {}
    void draw();
};
```

- **Outcome:** `Renderer::draw()` compiles and runs in unit tests against a fake `PointRenderer` without linking GDI.

### How to Apply
1. Verify `Expose Static Method` isn't sufficient (the method is long or uses instance state/methods).
2. Execute Steps 1–7 using `Preserve Signatures` for constructor & fields and `Lean on the Compiler` for host references.
3. Apply Step 8 (`Extract Interface` -> `PointRenderer`) so tests instantiate `Renderer` without instantiating `GDIBrush`.
- **Where to use:** Long methods using host instance fields/methods inside hard-to-instantiate UI, graphics, or legacy framework classes.
- **When NOT to use:** Overkill for small static-friendly helper methods that touch zero instance data—use `Expose Static Method (345)` instead.
- **Verification:** Unit tests construct `Renderer` with a fake `PointRenderer` and verify `draw()` behavior completely decoupled from `GDIBrush`.

### Trade-Offs & Common Mistakes
- **Temporarily expose private `drawPoint` via `PointRenderer` vs. wrestle with instantiating `GDIBrush`?** Temporarily widening `drawPoint` feels impure yet gets the monster method under test in minutes; trying to instantiate `GDIBrush` directly may stall work for days.
- [Anti-pattern] Modifying parameter lists or renaming variables while copying the method body into the new method object before tests exist.
- [Anti-pattern] Leaving `Renderer` coupled directly to concrete `GDIBrush*` without Step 8 (`Extract Interface`), failing to solve the instantiation bottleneck.

### Links
- [extends] **legacy-code/monster-methods**: Supplies the full 8-step pre-test implementation referenced from Chapter 22's `Break Out a Method Object` section (p. 304).

- **Search terms:** Break Out Method Object GDIBrush draw Renderer PointRenderer drawPoint Figure 25.1 Preserve Signatures Lean on the Compiler Extract Interface 8 steps 3 variations

---

## §25.3 · Technique 03: Definition Completion (C/C++ Alternate Method Definitions in Test Files — `CLateBindingDispatchDriver`) (pp. 337–338)

> **Plain idea:** In C and C++, where declarations (`.h`) live separately from definitions (`.cpp`), you can exclude the real `.cpp` file from a separate test executable, include the class header (`LateBindingDispatchDriver.h`) in the test file, and write alternate/stub definitions (`BindName`, `GetROOTID`) directly above the tests (`CBOMTreeCtrl`). **Severe caveats:** requires a separate test executable to avoid link clashes, duplicates method definitions (maintenance burden), and can confuse debuggers—use ONLY as a last resort in the worst dependency situations and remove quickly.

**Mechanism & C++ Example (pp. 337–338):** `CLateBindingDispatchDriver` declares `GetROOTID(int)` and `BindName(int, OLECHAR FAR*)` in `LateBindingDispatchDriver.h` with bodies in a `.cpp` file. By excluding the `.cpp` from the test build, `#include "LateBindingDispatchDriver.h"` in the test file, and defining empty or sensing bodies inline (`CLateBindingDispatchDriver::CLateBindingDispatchDriver() {}`, `ROOTID GetROOTID(...) { return ROOTID(-1); }`, `void BindName(...) {}`), `TEST(AddOrder, BOMTreeCtrl)` constructs `CBOMTreeCtrl(&driver)` cleanly.

**3 Major Downsides — Last Resort Only (p. 338):** (1) **Separate test executable required** (otherwise duplicate symbols clash at link time); (2) **Maintenance burden** of maintaining two diverging sets of method definitions (production `.cpp` vs. test file); (3) **Can confuse debuggers** if environment setup isn't careful. Feathers recommends it ONLY for breaking initial worst-case dependencies and removing the duplicates as soon as the class is under test.

**Exact 6 Steps (p. 338):**
1. Identify a class with definitions you'd like to replace.
2. Verify method definitions live in a source (`.cpp`/`.c`) file, NOT inline in a header.
3. Include the header in the test source file of the class under test.
4. Verify the class's production source files are excluded from the test build.
5. Build to find missing method symbols via linker errors.
6. Add alternate method definitions to the test source file until the build links cleanly.

### Principle: Use C/C++ Definition Completion Strictly as an Emergency Link-Level Wedge and Retire It Quickly
- **Rule:** Exploit C/C++ header/source separation to stub out non-inline methods in an isolated test executable ONLY when object seams cannot be inserted first, then replace with clean seams.
- **Rationale:** Breaks impossible legacy C++ COM/MFC dependencies without touching production headers, while acknowledging its high long-term build and debugger cost.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstrates `CLateBindingDispatchDriver` / `CBOMTreeCtrl` in C++ (`BindName`, `GetROOTID`), warns about separate executable, duplicate maintenance, and debugger confusion, and lists exact 6 steps (pp. 337–338).

**What we infer:**
- Notice Step 2 is mandatory: inline methods defined inside `.h` headers cannot be replaced by Definition Completion because the compiler compiles them at every `#include` site.

*Code reproduces Feathers' `CLateBindingDispatchDriver` / `CBOMTreeCtrl` test stub from pp. 337–338.*

### Worked Example (Created): Stubbing `CLateBindingDispatchDriver` in C++ Test File for `CBOMTreeCtrl` (pp. 337–338)
- **Scenario:** `CBOMTreeCtrl` takes a `CLateBindingDispatchDriver*` whose `.cpp` drags in heavy OLE/COM infrastructure.
- **Implementation:** Exclude `LateBindingDispatchDriver.cpp` from the test executable, include `LateBindingDispatchDriver.h`, and define minimal stub bodies directly in the test file.

```text
#include "LateBindingDispatchDriver.h" // Production .cpp excluded from test target
CLateBindingDispatchDriver::CLateBindingDispatchDriver() {}
CLateBindingDispatchDriver::~CLateBindingDispatchDriver() {}
ROOTID CLateBindingDispatchDriver::GetROOTID(int id) const { return ROOTID(-1); }
void CLateBindingDispatchDriver::BindName(int id, OLECHAR FAR *name) {}
TEST(AddOrder, BOMTreeCtrl) { CLateBindingDispatchDriver driver; CBOMTreeCtrl ctrl(&driver); ... }
```

- **Outcome:** Links and tests `CBOMTreeCtrl` cleanly without pulling OLE/COM into the test binary.

### How to Apply
1. Confirm the target methods are defined in a `.cpp`/`.c` file (NOT inline in `.h`) and create a separate test executable.
2. Exclude the dependency's `.cpp`, include its `.h` in the test file, and let linker errors guide adding stub/sensing definitions.
3. Once tests protect the target class, refactor to an Object Seam (`Extract Interface`) and delete the duplicate definitions.
- **Where to use:** Worst-case C/C++ legacy dependencies (COM/OLE/hardware drivers) that block all initial test compilation.
- **When NOT to use:** Avoid in Java/C# (no separate declaration/definition) or whenever object seams (`Extract Interface`, `Subclass and Override`) work cleanly.
- **Verification:** Test binary links cleanly with zero symbol collisions and duplicate definitions are tracked for retirement.

### Trade-Offs & Common Mistakes
- **Zero edits to production code (`Definition Completion`) vs. editing production headers for Object Seams?** Definition Completion leaves production untouched initially yet incurs separate executables, duplicate maintenance, and debugger confusion—great only as a temporary wedge.
- [Anti-pattern] Leaving dozens of permanent Definition Completion stubs scattered across test executables instead of replacing them with Object Seams.
- [Anti-pattern] Attempting Definition Completion on inline methods defined directly inside `.h` files.

### Links
- [uses] **legacy-code/the-seam-model**: Operationalizes Chapter 4's Link Seam inside C/C++ by splitting `.h` declarations from `.cpp` definitions at link time.

- **Search terms:** Definition Completion C C++ CLateBindingDispatchDriver CBOMTreeCtrl BindName GetROOTID separate executable link clash debugger confusion 6 steps

---

## §25.4 · Technique 04: Encapsulate Global References (Global Data `Frame` / `AGGController` & Free Functions `OptionSource` / `ColumnModel`) (pp. 339–344)

> **Plain idea:** Facing problematic globals, you have 3 choices: make globals act differently under test, link to different globals, or **Encapsulate Global References** into a new 'smart' class so you can decouple cleanly. Works for BOTH **global data** (grouping co-used C++ arrays `AGG230_activeframe` + `AGG230_suspendedframe` into `class Frame` + global `frameForAGG230`, leaning on the compiler to prefix accesses, then parameterizing `AGGController`) AND **C/C++ free functions** (`::GetOption`/`::SetOption` wrapped in abstract `OptionSource` + `ProductionOptionSource` delegating to `::GetOption` + test fake, creating explicit Object Seams instead of hidden link/macro seams).

**Case A — Encapsulating Global Data (`AGGController` -> `class Frame`, pp. 339–342):** Rule (p. 339): *'If several globals are always used or are modified near each other, they belong in the same class.'* Name the new class thinking of the methods that will eventually move onto it (`Frame` for `AGG230_activeframe` + `AGG230_suspendedframe`—don't move big methods yet, start with data/small methods before tests exist!). Copy globals into `Frame` keeping original field names temporarily, declare global `Frame frameForAGG230;`, comment out bare globals, `Lean on the Compiler (315)` to add `frameForAGG230.` prefixes, and THEN follow up with `Introduce Static Setter (372)`, `Parameterize Constructor (379)`, `Parameterize Method (383)`, or `Replace Global Reference with Getter (399)` (afterward renaming to `activebuffer`/`suspendedbuffer`).

**Case B — Encapsulating Free Functions (`ColumnModel` -> `OptionSource`, pp. 342–344):** When C API free functions (`::GetOption`, `::SetOption`) are called across multiple classes, create an abstract interface class (`class OptionSource` with pure virtual `GetOption`/`SetOption` and pure virtual destructor), a `ProductionOptionSource` subclass doing nothing more than delegating to `::GetOption`/`::SetOption`, and a fake subclass (e.g., backed by a map/vector), then parameterize `ColumnModel`. Why virtual methods instead of static delegators? Static/free delegators only leave Link or Preprocessing Seams, whereas virtual methods + parameterization create explicit, manageable **Object Seams**!

**Exact 8 Steps (p. 344):**
1. Identify the globals you want to encapsulate.
2. Create a class to reference them from.
3. Copy the globals into the class (handling variable initialization in the class).
4. Comment out the original global declarations.
5. Declare a global instance of the new class.
6. `Lean on the Compiler (315)` to find every unresolved reference to the old globals.
7. Precede each unresolved reference with the name of the global instance of the new class.
8. Where fakes are needed, follow up with `Introduce Static Setter (372)`, `Parameterize Constructor (379)`, `Parameterize Method (383)`, or `Replace Global Reference with Getter (399)`.

### Principle: Bundle Co-Used Globals or Free Functions Into a Named Class First, Then Parameterize or Inject Fakes
- **Rule:** Group co-used global data into a minimally intrusive class via `Lean on the Compiler` (deferring method moves until tests exist), or wrap free C functions behind a virtual interface (`OptionSource`), then inject via constructor/method/getter/setter.
- **Rationale:** Transforms scattered, untestable global state into an explicit object seam that naturally attracts cohesive domain methods once tests exist.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Lists the 3 choices for globals, walks through C++ `AGGController` -> `Frame` (`frameForAGG230`) and `ColumnModel` -> `OptionSource` / `ProductionOptionSource` (`::GetOption`/`::SetOption`), explains why virtual methods beat static delegators, and provides exact 8 steps (pp. 339–344).

**What we infer:**
- Also serves as the mechanical foundation of Chapter 19's C -> C++ `ResultNotifier` / `Scanner` migration.

*Code reproduces Feathers' `Frame` (p. 340) and `OptionSource`/`ProductionOptionSource` (p. 343).*

### Worked Example (Created): Encapsulating C++ Global Arrays (`Frame`) & Free Functions (`OptionSource`, pp. 340–343)
- **Scenario:** `AGGController` mutates global arrays `AGG230_activeframe`/`AGG230_suspendedframe`; `ColumnModel` calls free C API functions `::GetOption`/`::SetOption`.
- **Implementation:** Wrap arrays in `class Frame` + global `frameForAGG230` (compile -> prefix -> parameterize), and wrap free functions in pure-virtual `OptionSource` + `ProductionOptionSource`.

```text
class Frame {
public: enum { AGG230_SIZE = 256 }; bool AGG230_activeframe[AGG230_SIZE]; bool AGG230_suspendedframe[AGG230_SIZE];
};
Frame frameForAGG230; // Step 6-7: prefix refs -> Step 8: Parameterize Constructor!

class OptionSource {
public: virtual ~OptionSource() = 0; virtual Option GetOption(const string&) = 0; virtual void SetOption(const string&, const Option&) = 0;
}; // ProductionOptionSource delegates directly to ::GetOption / ::SetOption
```

- **Outcome:** Converts raw global variables and C free functions into clean injectable Object Seams.

### How to Apply
1. Cluster globals that are always used/modified together and pick a class name hinting at future methods (`Frame`, `OptionSource`).
2. Run Steps 1–7 keeping field names identical while leaning on the compiler to prefix every site; don't move big methods yet.
3. Finish with Step 8 (`Parameterize Constructor`, `Parameterize Method`, `Introduce Static Setter`, or `Replace Global Reference with Getter`) to inject test fakes.
- **Where to use:** C/C++ modules tangled with shared global arrays, flags, or prolific free C API function calls across multiple classes.
- **When NOT to use:** If only one local call hits a single static/global in one class, `Extract and Override Call (348)` or `Replace Global Reference with Getter (399)` is lighter.
- **Verification:** All target globals live inside the encapsulating class/interface and tests inject a fake instance without mutating process-wide globals.

### Trade-Offs & Common Mistakes
- **Stop at `frameForAGG230.` global wrapper vs. complete Step 8 parameterization?** Prefixing with `frameForAGG230.` is purely step one (uglier but behavior-preserving); real testability and decoupling arrive ONLY when Step 8 injects the object or fake.
- [Anti-pattern] Trying to simultaneously move complex business methods onto `Frame` before tests exist instead of encapsulating data first.
- [Anti-pattern] Wrapping free C functions as `static` methods on a class (failing to create an Object Seam).

### Links
- [enables] **legacy-code/project-not-oo**: Powers Chapter 19's mechanical C -> C++ `ResultNotifier` / `Scanner` migration path away from Link/Preprocessing Seams.

- **Search terms:** Encapsulate Global References AGGController Frame AGG230_activeframe AGG230_suspendedframe frameForAGG230 OptionSource ProductionOptionSource ColumnModel GetOption SetOption virtual Object Seam 8 steps

---

## §25.5 · Technique 05: Expose Static Method (`RSCWorkflow.validate(Packet)` -> `validatePacket(Packet)`) (pp. 345–347)

> **Plain idea:** When a class is brutally hard to instantiate in a test harness (`RSCWorkflow`) yet the method you need to change (`validate(Packet)`) uses **zero instance variables or instance methods**, extract its body into a `static` method (`validatePacket(Packet)`) using `Preserve Signatures (312)` so tests can invoke `RSCWorkflow.validatePacket(packet)` without ever constructing `RSCWorkflow`! Feathers views a class's static area (metaclass) as a clean **'staging area'** signaling methods that really belong on another class (`Packet`) once tests are in place.

**When to Use & Static 'Staging Area' Insight (pp. 345–346):** `RSCWorkflow.validate(Packet)` checks `packet.getOriginator()`, `packet.getLength()`, and `packet.hasValidCheckSum()`—using ZERO `RSCWorkflow` instance state. Moving `validate` onto `Packet` immediately without tests violates `Preserve Signatures (312)`. Extracting `public static void validatePacket(Packet packet)` lets tests run directly without instantiating `RSCWorkflow` AND acts as a visible **'staging area'** (the static/metaclass area lives for the program's lifetime, not an instance's) flagging methods that don't truly belong on the host class until you move them under test protection.

**Shortcuts, Warnings & Restricting Visibility (pp. 346–347):** In some languages you can simply mark the original method `static` directly (instance calls like `workflow.validate(packet)` still compile in Java), **but this triggers compiler warnings—avoid compile warnings!** If you worry production callers will abuse a `public static`, restrict visibility via **package-private (Java)**, **`internal` (C#)**, **`protected` accessed via testing subclass**, or a **C++ namespace**.

**Exact 4 Steps (p. 347):**
1. Write a test accessing the method as a `public static` method of the class.
2. Extract the method body to a `static` method using `Preserve Signatures (312)` with a new name (often using parameter names: `validate(Packet)` -> `validatePacket(Packet)`).
3. Compile.
4. If compile errors flag instance data/methods accessed inside the body, inspect whether those features can also be made `static`; if so, make them `static` so the build succeeds.

### Principle: Expose Instance-Free Methods as Static Staging Points to Test Without Constructing Unwieldy Host Classes
- **Rule:** Extract the body of any instance-independent method into a `static` helper (`validatePacket`) with `Preserve Signatures` (restricting visibility via package/`internal`/`protected` if needed), test it immediately, and later relocate it to the right domain class.
- **Rationale:** Bypasses constructor dependency chains in seconds with near-zero refactoring risk and zero compile warnings.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstrates Java `RSCWorkflow.validate(Packet)` -> `validatePacket(Packet)`, describes the static metaclass as a 'staging area', warns against compiler warnings from static-via-instance calls, notes package/`internal`/`protected`/namespace visibility options, and gives exact 4 steps (pp. 345–347).

**What we infer:**
- In Java/C#, letting the compiler verify that a extracted method compiles as `static` provides a 100% mechanical proof that it touches zero hidden `this` state.

*Code reproduces Feathers' `RSCWorkflow.validatePacket` from p. 346.*

### Worked Example (Created): Extracting `RSCWorkflow.validatePacket(Packet)` Without Instantiating `RSCWorkflow` (p. 346)
- **Scenario:** `RSCWorkflow` is traumatic to construct in tests, yet `validate(Packet)` needs a new validation condition and uses zero instance members.
- **Implementation:** Extract the body into `public static void validatePacket(Packet)` preserving signature verbatim and have `validate(Packet)` delegate to `validatePacket(packet)`.

```text
public class RSCWorkflow {
    public void validate(Packet packet) throws InvalidFlowException { validatePacket(packet); }
    public static void validatePacket(Packet packet) throws InvalidFlowException {
        if (packet.getOriginator().equals("MIA") || packet.getLength() > MAX_LENGTH || !packet.hasValidCheckSum())
            throw new InvalidFlowException();
    }
}
```

- **Outcome:** Tests invoke `RSCWorkflow.validatePacket(packet)` directly in milliseconds, enabling safe later relocation onto `Packet`.

### How to Apply
1. Confirm the method touches no instance state (or only helper methods/constants that can also safely become `static`).
2. Run the 4 steps: write test -> extract `static` body via `Preserve Signatures` with parameter-inspired name -> compile -> promote any stateless helpers.
3. Restrict visibility (`package`, `internal`, `protected`, or C++ namespace) if external misuse of the static is a concern.
- **Where to use:** Small-to-medium stateless methods trapped inside hard-to-instantiate workflow/controller classes.
- **When NOT to use:** Cannot be used when the method depends on non-static instance variables/methods—use `Break Out Method Object (330)` or `Pull Up Feature (388)` instead.
- **Verification:** Tests pass calling the static method directly with zero compiler warnings and no host instantiation.

### Trade-Offs & Common Mistakes
- **Extract a new static method (`validatePacket`) vs. mark existing `validate` directly `static`?** Extracting a new static avoids Java/C# warnings from calling static methods on object instances (`workflow.validate(...)`) and cleanly preserves dynamic dispatch if subclasses override `validate`.
- [Anti-pattern] Marking the original method `static` directly and ignoring compiler warnings across dozens of instance call sites.
- [Anti-pattern] Leaving dozens of permanent public static methods piled on a God class forever instead of treating the static area as a temporary staging area.

### Links
- [uses] **legacy-code/safe-editing-without-tests**: Directly applies Chapter 23's `Preserve Signatures (312)` 6-step copy/paste technique (which used `Expose Static Method` as its primary example).

- **Search terms:** Expose Static Method RSCWorkflow validate validatePacket Packet metaclass staging area Preserve Signatures package internal protected namespace 4 steps

---

## §25.6 · Technique 06: Extract and Override Call (`PageLayout.rebindStyles` -> `formStyles` / `TestingPageLayout`) (pp. 348–349)

> **Plain idea:** When a single localized method call—especially a **static method** (`StyleMaster.formStyles(template, id)`) or global call inside `PageLayout.rebindStyles()`—causes awkward side effects or blocks sensing, extract JUST that call into a `protected` (or `virtual` in C++) local method (`protected List formStyles(StyleTemplate, int)`) via `Preserve Signatures (312)` and override it in a testing subclass (`TestingPageLayout`)! Feathers uses this technique *very often*; switch to `Replace Global Reference with Getter (399)` only when **many different calls** hit the same global.

**Mechanism & Example (`PageLayout` -> `TestingPageLayout`, pp. 348–349):** `PageLayout.rebindStyles()` assigns `styles = StyleMaster.formStyles(template, id);`. By wrapping that static call in `protected List formStyles(StyleTemplate template, int id) { return StyleMaster.formStyles(template, id); }` and calling `styles = formStyles(template, id);`, `TestingPageLayout extends PageLayout` overrides `formStyles(...)` to return `new ArrayList()` (or configurable test fixtures / sensing records).

**When to Prefer vs. Alternatives (p. 349):** Ideal for localized dependencies on globals or static methods; trivial with automated `Extract Method (415)`. When a class makes **many different calls against the same global**, prefer `Replace Global Reference with Getter (399)` instead of extracting a dozen separate calls.

**Exact 3 Steps (p. 349):**
1. Identify the call to extract, find its method declaration, and copy its exact signature (`Preserve Signatures (312)`).
2. Create a new overridable (`protected` / `virtual`) method on the current class with that exact signature.
3. Copy the call into the new method and replace the original call with a call to your new local method (then override in a testing subclass).

### Principle: Wrap Localized Static or Global Calls in a Local Overridable Method to Create an Instant Object Seam
- **Rule:** Extract a single offending static/global call verbatim via `Preserve Signatures` into a `protected`/`virtual` method and override it in a `Testing*` subclass.
- **Rationale:** Surgically isolates one bad dependency in 3 lines without restructuring callers or injecting new constructor parameters.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstrates Java `PageLayout.rebindStyles` -> `formStyles` (`StyleMaster.formStyles`) / `TestingPageLayout`, notes frequent use vs. `Replace Global Reference with Getter (399)` for many calls on one global, and lists exact 3 steps (pp. 348–349).

**What we infer:**
- In C++, remember to mark the extracted method `virtual` (it can stay `private` or `protected`) so the testing subclass can override it.

*Code reproduces Feathers' `PageLayout` / `TestingPageLayout` from pp. 348–349.*

### Worked Example (Created): Breaking `StyleMaster.formStyles` Dependency via `TestingPageLayout` (pp. 348–349)
- **Scenario:** `PageLayout.rebindStyles()` calls static `StyleMaster.formStyles(template, id)`, dragging in external stylesheet dependencies.
- **Implementation:** Extract `protected List formStyles(StyleTemplate, int)` delegating to `StyleMaster.formStyles`, then override in `TestingPageLayout` returning `new ArrayList()`.

```text
public class PageLayout {
    protected void rebindStyles() { styles = formStyles(template, id); }
    protected List formStyles(StyleTemplate template, int id) { return StyleMaster.formStyles(template, id); }
}
public class TestingPageLayout extends PageLayout {
    protected List formStyles(StyleTemplate template, int id) { return new ArrayList(); }
}
```

- **Outcome:** Breaks the static dependency in 3 lines with zero impact on `PageLayout` callers.

### How to Apply
1. Locate the static or global call and check its exact parameter/return signature.
2. Extract the single call into an overridable (`protected` in Java/C#, `virtual` in C++) method preserving signature verbatim.
3. Create `Testing<ClassName>` subclass overriding that method to return fake values or record sensing data.
- **Where to use:** One or two localized static/global calls inside an otherwise testable class.
- **When NOT to use:** If the class makes many different calls on the same global object, use `Replace Global Reference with Getter (399)` instead; in C++ constructors, virtual overrides won't fire (use `Extract and Override Getter` or `Supersede Instance Variable`).
- **Verification:** Testing subclass runs `rebindStyles()` without touching `StyleMaster` and senses/controls its return value cleanly.

### Trade-Offs & Common Mistakes
- **`Extract and Override Call` vs. `Replace Global Reference with Getter`?** Extract and Override Call is faster for 1–2 isolated static calls; Replace Global Reference with Getter avoids method proliferation when a class invokes many methods on one global.
- [Anti-pattern] Using Extract and Override Call on a call inside a C++ constructor (where virtual dispatch does not reach derived classes).
- [Anti-pattern] Extracting 12 separate methods for 12 calls to the same singleton instead of extracting one getter.

### Links
- [relates-to] **legacy-code/method-into-test-harness**: Directly addresses localized static/global side effects inside methods from Chapter 10.

- **Search terms:** Extract and Override Call PageLayout rebindStyles StyleMaster formStyles TestingPageLayout static method global Preserve Signatures Replace Global Reference with Getter 3 steps

---

## §25.7 · Technique 07: Extract and Override Factory Method (`WorkflowEngine` -> `makeTransactionManager` / C++ Virtual-in-Constructor Caveat) (pp. 350–351)

> **Plain idea:** Hard-coded `new` object creation inside constructors (`WorkflowEngine()` constructing `ModelReader`, `XMLStore`, and `TransactionManager`) blocks testing and sensing. Move all creation work into a `protected` factory method (`makeTransactionManager()`) and override it in `TestWorkflowEngine` to return `new FakeTransactionManager()`. **CRITICAL C++ CAVEAT:** You **CANNOT** do this in C++ because C++ disallows virtual function calls in base constructors from resolving to derived overrides—in C++, use `Supersede Instance Variable (404)` or `Extract and Override Getter (352)` instead!

**Mechanism & Java Example (`WorkflowEngine`, pp. 350–351):** `WorkflowEngine()` hard-codes `new ModelReader(AppConfig.getDryConfiguration())`, `new XMLStore(...)`, and `this.tm = new TransactionManager(reader, persister);`. Extracting all construction work into `protected TransactionManager makeTransactionManager()` and calling `this.tm = makeTransactionManager();` lets `TestWorkflowEngine extends WorkflowEngine` override `makeTransactionManager()` to return `new FakeTransactionManager()`—without changing `WorkflowEngine`'s public constructor signature or leaking `TransactionManager` to callers!

**Critical Language Caveat — C++ vs. Java/.NET (p. 350):** Java and many other languages dispatch overridden methods called from base constructors to the derived class, making this technique work cleanly in tests (though Feathers cautions against calling overridable methods in production constructors in Technique 22). **In C++, virtual calls inside a base constructor NEVER resolve to derived classes**—use `Extract and Override Getter (352)` (if not used during construction) or `Supersede Instance Variable (404)` (if used in construction or needing replacement before other calls).

**Exact 3 Steps (p. 351):**
1. Identify an object creation inside a constructor.
2. Extract ALL work involved in creating that object into a factory method (`makeTransactionManager()`).
3. Create a testing subclass (`TestWorkflowEngine`) and override the factory method to avoid problematic dependencies under test.

### Principle: Extract Hard-Coded Constructor Instantiations Into Overridable Factory Methods (Outside C++)
- **Rule:** In Java/C# and languages supporting derived dispatch during construction, extract complex `new` logic in constructors into a `protected` factory method and override it in a testing subclass—avoiding public constructor signature changes.
- **Rationale:** Preserves constructor encapsulation (unlike `Parameterize Constructor`) while cleanly substituting complex dependency graphs in tests.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstrates Java `WorkflowEngine` (`ModelReader`/`XMLStore`/`TransactionManager`) -> `makeTransactionManager()` / `TestWorkflowEngine`, explicitly flags the C++ virtual-in-constructor impossibility (pointing to `Supersede Instance Variable (404)` and `Extract and Override Getter (352)`), and gives exact 3 steps (pp. 350–351).

**What we infer:**
- Beware one subtle Java/C# pitfall when overriding factory methods called from a base constructor: the derived subclass's own field initializers have NOT run yet when `makeTransactionManager()` executes, so return a fresh `new FakeTransactionManager()` rather than reading a derived instance field!

*Code reproduces Feathers' `WorkflowEngine` / `TestWorkflowEngine` from pp. 350–351.*

### Worked Example (Created): Replacing `TransactionManager` Construction via `makeTransactionManager()` (pp. 350–351)
- **Scenario:** `WorkflowEngine()` constructs `ModelReader`, `XMLStore`, and `TransactionManager` internally, tying construction to `AppConfig.getDryConfiguration()`.
- **Implementation:** Extract `protected TransactionManager makeTransactionManager()` and override it in `TestWorkflowEngine` to return `new FakeTransactionManager()`.

```text
public class WorkflowEngine {
    public WorkflowEngine() { this.tm = makeTransactionManager(); }
    protected TransactionManager makeTransactionManager() {
        Reader r = new ModelReader(AppConfig.getDryConfiguration());
        Persister p = new XMLStore(AppConfig.getDryConfiguration());
        return new TransactionManager(r, p);
    }
}
public class TestWorkflowEngine extends WorkflowEngine {
    protected TransactionManager makeTransactionManager() { return new FakeTransactionManager(); }
}
```

- **Outcome:** Eliminates hidden constructor dependencies in tests without exposing `TransactionManager` on `WorkflowEngine`'s public constructor.

### How to Apply
1. Verify your language allows virtual/overridden dispatch from base constructors (Java/C# yes; C++ NO!).
2. Extract all setup + `new` logic from the constructor into a `protected` `make*` factory method.
3. Subclass in tests (`TestWorkflowEngine`) and return a freshly constructed fake (do not rely on derived constructor fields).
- **Where to use:** Java/C# classes with complex hidden `new` initialization inside constructors where you don't want to expose extra constructor parameters.
- **When NOT to use:** NEVER works in C++ (use `Extract and Override Getter` or `Supersede Instance Variable`); also avoid if `Parameterize Constructor (379)` is simpler and cleaner.
- **Verification:** `TestWorkflowEngine` constructs cleanly without triggering `ModelReader`/`XMLStore`/`AppConfig`.

### Trade-Offs & Common Mistakes
- **`Extract and Override Factory Method` vs. `Parameterize Constructor`?** Factory method avoids exposing internal collaborators (`TransactionManager`) in public constructor signatures; `Parameterize Constructor` works in C++ too and avoids virtual calls inside constructors.
- [Anti-pattern] Trying to use Extract and Override Factory Method in C++—the base factory method runs silently instead of the test override!
- [Anti-pattern] Returning an uninitialized derived-class field from the overridden factory method in Java/C# before the subclass constructor executes.

### Links
- [relates-to] **legacy-code/class-into-test-harness**: Directly resolves Chapter 9's Hidden Dependency and Construction Blob constructor problems in Java and .NET.

- **Search terms:** Extract and Override Factory Method WorkflowEngine ModelReader XMLStore TransactionManager makeTransactionManager TestWorkflowEngine C++ virtual constructor limitation 3 steps

---

## §25.8 · Technique 08: Extract and Override Getter (C++ Lazy Getter Workaround on `WorkflowEngine` + Lifetime Warning) (pp. 352–355)

> **Plain idea:** Closes the big **C++ hole** in `Extract and Override Factory Method (350)` whenever the constructor only *creates* the dependency (`tm`) without using it during construction: initialize `tm(0)` to null in the constructor, move creation into a **lazy getter** (`virtual TransactionManager* getTransactionManager()`), replace every field access with `getTransactionManager()`, and override the getter in `TestWorkflowEngine` to return `&transactionManager`! **Crucial C++ warning:** watch **object lifetime / `delete`** consistency in non-GC languages (don't `delete` a stack/member fake!) and ensure ALL accesses use the getter so nobody dereferences null.

**C++ Lazy Getter Workaround (`WorkflowEngine`, pp. 352–354):** Because C++ cannot call derived virtual functions from base constructors, move `tm = new TransactionManager(reader, persister);` out of `WorkflowEngine::WorkflowEngine()` into a **lazy getter** (`if (tm == 0) { ... tm = new TransactionManager(reader, persister); } return tm;`), initialize `: tm(0)` in all constructors, and route every access through `getTransactionManager()`. `TestWorkflowEngine` overrides `getTransactionManager()` to return `&transactionManager` (a public `FakeTransactionManager` member easily queried by `TEST(transactionCount, WorkflowEngine)` via `LONGS_EQUAL(0, engine->transactionManager.getTransactionCount())`).

**Sidebar — Lazy Getter, C++ Lifetime Warning & When to Use (pp. 354–355):**
- **Lazy Getter sidebar (p. 354):** Looks like a normal getter to callers while creating the object on first call (`if (thing == null) thing = new Thing(); return thing;` — also used in Singleton).
- **Object Lifetime Warning (p. 354):** In non-GC languages like C++, make sure deletion of the testing instance matches how production code deletes `tm` (e.g., if `~WorkflowEngine()` calls `delete tm;`, `tm` stays `0` in `TestWorkflowEngine` so `delete 0` is safe—never hand it a stack/member pointer if code deletes the returned pointer!).
- **Downside & Selection Rule (pp. 354–355):** Risk that someone accesses raw `tm` before initialization (so route ALL internal accesses through the getter). Feathers doesn't use it often—prefer `Extract and Override Call (348)` when only **one** method on an object is problematic, and use `Extract and Override Getter` when **many problematic methods** live on the same object!

**Exact 5 Steps (p. 355):**
1. Identify the object you need a getter for.
2. Extract all logic needed to create the object into a getter.
3. Replace ALL uses of the object with calls to the getter, and initialize the holding reference to `null`/`0` in all constructors.
4. Add first-time lazy initialization logic to the getter (construct & assign whenever null).
5. Subclass the class and override the getter to provide an alternative testing object.

### Principle: Defer C++ Constructor Instantiation Into an Overridable Lazy Getter When Many Collaborator Methods Block Testing
- **Rule:** Null-initialize the member in all constructors, lazy-construct inside a virtual getter, convert every field access to use the getter, and verify destructor/ownership safety in C++.
- **Rationale:** Circumvents C++'s prohibition on virtual constructor dispatch while replacing an entire multi-method collaborator in one seam.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Presents C++ `WorkflowEngine` -> lazy `getTransactionManager()` / `TestWorkflowEngine` (`FakeTransactionManager`), includes Lazy Getter sidebar and C++ object-lifetime warning, and compares against `Extract and Override Call` (1 method vs. many methods) with exact 5 steps (pp. 352–355).

**What we infer:**
- If the constructor itself ALSO *uses* `tm` (not merely creates it), lazy-getter deferral fails during construction—switch to `Supersede Instance Variable (404)` or `Parameterize Constructor (379)`.

*Code reproduces Feathers' C++ `WorkflowEngine` / `TestWorkflowEngine` from pp. 352–354.*

### Worked Example (Created): C++ Lazy Getter `getTransactionManager()` Bypassing Constructor Virtual Dispatch (pp. 352–354)
- **Scenario:** C++ `WorkflowEngine()` creates `TransactionManager* tm` (which isn't invoked inside the constructor), blocking `Extract and Override Factory Method`.
- **Implementation:** Initialize `: tm(0)`, move creation to virtual lazy `getTransactionManager()`, replace every `tm->` with `getTransactionManager()->`, and override in `TestWorkflowEngine`.

```text
WorkflowEngine::WorkflowEngine() : tm(0) {}
TransactionManager* WorkflowEngine::getTransactionManager() {
    if (tm == 0) { tm = new TransactionManager(new ModelReader(...), new XMLStore(...)); }
    return tm;
}
class TestWorkflowEngine : public WorkflowEngine {
public: TransactionManager* getTransactionManager() override { return &transactionManager; }
        FakeTransactionManager transactionManager;
};
```

- **Outcome:** Tests substitute `FakeTransactionManager` cleanly in C++ and sense `getTransactionCount()` directly.

### How to Apply
1. Confirm the constructor only creates (does not invoke) the collaborator, and multiple methods on that collaborator are problematic.
2. Execute Steps 1–4: initialize member to `0`/`null` in ALL constructors, write lazy virtual getter, convert ALL raw member uses to getter calls.
3. Audit destructor/`delete` ownership in C++, then subclass and override the getter in tests.
- **Where to use:** C++ classes that only construct (not use) a multi-method dependency inside their constructors.
- **When NOT to use:** Avoid when the constructor actively uses the object (use `Supersede Instance Variable`) or only 1 method is bad (use `Extract and Override Call`).
- **Verification:** Zero direct unguarded accesses to raw `tm` remain, destructor handles `tm == 0` safely, and `TestWorkflowEngine` passes without creating real `TransactionManager`.

### Trade-Offs & Common Mistakes
- **`Extract and Override Getter` vs. `Extract and Override Call`?** Getter risks null dereference if any raw field access is missed and adds C++ lifetime care, yet wins decisively when many methods on the same collaborator must be faked at once.
- [Anti-pattern] Missing one raw `tm->...` access in a method (causing a null-pointer crash before the lazy getter ever runs).
- [Anti-pattern] Returning a stack-allocated fake from the overridden getter when production code calls `delete getTransactionManager()`.

### Links
- [relates-to] **legacy-code/class-into-test-harness**: Solves Chapter 9's C++ Hidden Dependency constructor trap where virtual factory calls fail.

- **Search terms:** Extract and Override Getter C++ virtual constructor hole lazy getter WorkflowEngine TransactionManager TestWorkflowEngine FakeTransactionManager object lifetime delete null 5 steps

---

## §25.9 · Technique 09: Extract Implementer (`ModelNode` -> `ProductionModelNode` & Complex Hierarchy Figs. 25.2–25.4) (pp. 356–361)

> **Plain idea:** When a concrete class already has the **perfect name for an interface** (`ModelNode`) and you lack automated rename/extract tools—and refuse to pollute a codebase with inconsistent `I` prefixes (`IModelNode`)—turn the class ITSELF into the interface and push all concrete state/methods down into a new `ProductionModelNode` subclass! Works cleanly on standalone classes (8 steps; remember C++ pure virtual destructor `~ModelNode() = 0;` with empty `.cpp` definition!). When embedded inside a hierarchy (`Node -> ModelNode -> LinkageNode`, **Figs. 25.2–25.4**), you must extract `ProductionNode` AND `ProductionModelNode` into parallel hierarchies—at which point Feathers advises considering `Extract Interface (362)` with new names instead!

**Why Extract Implementer Beats Bad `I`-Prefixes (p. 356):** Naming is the hardest part of `Extract Interface`. Adding an `I` prefix (`IModelNode`) when it isn't already the codebase convention creates a mixed repo where **half the time you type a type name you're wrong**! When the existing class name (`ModelNode`) is ideal for the interface, copy its declaration into `ProductionModelNode`, strip all private fields/methods from `ModelNode`, make public methods pure virtual/abstract (in C++, also add `virtual ~ModelNode() = 0;` + empty `ModelNode::~ModelNode() {}` in `.cpp`), have `ProductionModelNode` inherit `ModelNode`, and update `new ModelNode` sites via compiler errors (also checking whether a factory can reduce creation coupling further).

**Exact 8 Steps (pp. 358–359):**
1. Copy the source class's declaration under a new name (convention: prefix **`Production`**, e.g., `ProductionModelNode`).
2. Turn the source class into an interface by deleting all non-public methods and all variables.
3. Make all remaining public methods abstract (in C++, verify none are overridden by non-virtual methods, and define pure virtual destructor).
4. Prune unnecessary imports/`#include`s from the interface file by deleting one by one and using `Lean on the Compiler (315)`.
5. Make the production class implement the new interface.
6. Compile the production class to verify all interface signatures match.
7. Compile the rest of the system to find every instantiation of the source class and replace with the production class.
8. Recompile and test.

**Complex Inheritance Example (`Node -> ModelNode -> LinkageNode`, Figures 25.2–25.4, pp. 359–361):** When `ModelNode` sits between concrete `Node` (using protected methods) and concrete subclass `LinkageNode` (**Fig. 25.2**): first Extract Implementer on `Node` (`«interface» Node` <- `ProductionNode` <- `ModelNode` <- `LinkageNode`, **Fig. 25.3**), then Extract Implementer on `ModelNode` creating parallel interface & concrete hierarchies (`«interface» ModelNode extends Node`, `ProductionModelNode extends ProductionNode implements ModelNode`, `LinkageNode extends ProductionModelNode`, **Fig. 25.4**). Feathers' candid verdict (p. 361): for a class embedded in a hierarchy like this, seriously consider whether **`Extract Interface (362)` with new names** is far more direct!

### Principle: Keep Clean Abstraction Names by Converting Standalone Concrete Classes Into Interfaces and Pushing Implementation Down
- **Rule:** Use the 8-step `Production*` subclass extraction for standalone concrete classes whose name already matches the ideal interface; switch to `Extract Interface` when the class sits mid-hierarchy.
- **Rationale:** Preserves clean domain naming across all client declarations without `I`-prefix pollution, while stripping header/import dependencies cleanly.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks through C++ `ModelNode` -> `ProductionModelNode` (including pure virtual destructor `~ModelNode() = 0` + `.cpp` definition), warns against inconsistent `I` prefixes, lists exact 8 steps, and shows Java `Node`/`ModelNode`/`LinkageNode` parallel hierarchies (Figs. 25.2–25.4, recommending `Extract Interface` for deep hierarchies) (pp. 356–361).

**What we infer:**
- Step 4 (pruning `#include`s from the new interface header) is what actually delivers massive C++ build-time savings from Chapter 7!

*Code reproduces Feathers' C++ `ModelNode` pure-virtual interface + destructor from pp. 357–358.*

### Worked Example (Created): Converting C++ `ModelNode` Into a Pure Interface + `ProductionModelNode` (pp. 356–358)
- **Scenario:** `ModelNode` is the ideal abstraction name, lacks automated refactoring tools, and holds private fields/headers blocking tests.
- **Implementation:** Copy concrete members to `ProductionModelNode : public ModelNode`, reduce `ModelNode` to pure virtual methods + `virtual ~ModelNode() = 0;` (defined empty in `.cpp`), prune `#include`s, and update `new ModelNode` sites.

```text
// ModelNode.h (now pure interface, pruned #includes)
class ModelNode {
public:
    virtual ~ModelNode() = 0;
    virtual void addExteriorNode(ModelNode *newNode) = 0;
    virtual void addInternalNode(ModelNode *newNode) = 0;
    virtual void colorize() = 0;
};
// ModelNode.cpp: ModelNode::~ModelNode() {}
// ProductionModelNode.h: class ProductionModelNode : public ModelNode { /* original fields & impl */ };
```

- **Outcome:** Keeps `ModelNode` as a clean, header-light interface across all callers without inconsistent `IModelNode` naming.

### How to Apply
1. Verify the class is standalone (no concrete superclass + subclass pair); otherwise prefer `Extract Interface (362)`.
2. Execute Steps 1–6: copy to `Production*`, strip original to abstract/pure-virtual (+ C++ pure virtual destructor body), prune imports/includes, implement interface.
3. Run Steps 7–8: compile whole system to update every `new SourceClass` to `new ProductionSourceClass`, then test.
- **Where to use:** Standalone C++/Java/C# concrete classes whose name is already the exact right abstraction name and where callers hold references everywhere.
- **When NOT to use:** Avoid when the class is buried inside a concrete inheritance chain (`Node -> ModelNode -> LinkageNode`, Figs. 25.2–25.4)—`Extract Interface` is far simpler.
- **Verification:** All client declarations remain `ModelNode`, unnecessary includes are pruned from `ModelNode.h`, and tests substitute fake `ModelNode` implementations cleanly.

### Trade-Offs & Common Mistakes
- **`Extract Implementer` vs. `Extract Interface`?** Extract Implementer avoids renaming references across the whole codebase and preserves clean names without `I`-prefixes, yet takes more steps and creates parallel hierarchies if subclasses/superclasses exist.
- [Anti-pattern] Forgetting to define the body of C++'s pure virtual destructor `ModelNode::~ModelNode() {}` in a `.cpp` file (causing linker errors).
- [Anti-pattern] Running Extract Implementer blindly across a 4-level concrete inheritance tree instead of using `Extract Interface`.

### Links
- [enables] **legacy-code/takes-forever-build-dependencies**: Step 4 (pruning headers from the extracted pure interface) directly breaks C++ transitive compilation firewalls from Chapter 7.

- **Search terms:** Extract Implementer ModelNode ProductionModelNode pure virtual destructor I prefix naming Node ProductionNode LinkageNode Figures 25.2 25.3 25.4 parallel hierarchies 8 steps

---

## §25.10 · Technique 10: Extract Interface (`PaydayTransaction` / `TransactionLog` -> `TransactionRecorder`, Fig. 25.5 + Non-Virtual C++ Trap) (pp. 362–368)

> **Plain idea:** One of the **safest** dependency-breaking techniques in statically typed languages—compiler errors catch mistakes immediately! Three ways to apply it: (1) automated IDE tool, (2) **incremental compiler-driven extraction** (`PaydayTransaction` / `TransactionLog` -> empty `TransactionRecorder` + `FakeTransactionLog`, leaning on the compiler to add ONLY used methods like `saveTransaction` while skipping unused `recordError`, Fig. 25.5), or (3) batch copy/paste when builds are very slow. **CRITICAL C++ GOTCHA (`BondRegistry` / `PremiumRegistry`, pp. 367–368):** pulling a **non-virtual** method signature into an interface in C++ makes subclass methods with the same signature `virtual` too, **silently changing production behavior** when a `PremiumRegistry` is passed as `BondRegistry*` (safe in Java where all instance methods are virtual, and safer in C#)!

**3 Ways & Incremental Compiler-Driven Extraction (`PaydayTransaction` / `TransactionLog`, Figure 25.5, pp. 362–366):** (1) Automated IDE refactoring; (2) Incremental compiler-driven (safest manually); (3) Batch copy/paste several methods at once (practical when builds are very slow). Creating an empty `interface TransactionRecorder {}`, making `TransactionLog` and `FakeTransactionLog` implement it, and changing `PaydayTransaction`'s parameter from `TransactionLog` to `TransactionRecorder` causes the compiler to flag ONLY `saveTransaction(Transaction)`—NOT `recordError(int)`! Key callout (p. 366): **'When you extract an interface, you don't have to extract all of the public methods on the class you are extracting from. Lean on the Compiler (315) to find the ones that are being used.'**

**Sidebar — Interface Naming (p. 364):** Avoid `I`-prefixes (`IAccount`) unless already a repo convention—otherwise callers become coupled to knowing whether a type is an interface, removing `I` later is pervasive, and leaving it stays as a 'subtle lie'. Start new classes with simple names (`Account`) and use `Extract Implementer (356)` later if needed, or pick a fresh role name (`TransactionRecorder`) during pre-test extraction.

**Exact 4 Steps (p. 366):**
1. Create a new empty interface with your chosen name (`TransactionRecorder`).
2. Make the concrete class (`TransactionLog`) implement the empty interface (cannot break anything; compile & verify).
3. Change the reference type at the target usage site (`PaydayTransaction`) from the class to the interface.
4. Compile and add a method declaration to the interface (and stub on the fake) for each method call reported as a compiler error.

**CRITICAL Sidebar — Extract Interface and Non-Virtual Functions (`BondRegistry` / `PremiumRegistry`, pp. 367–368):** In C++, if concrete `BondRegistry` has a **non-virtual** `newFixedYield(Client*)` AND subclass `PremiumRegistry` defines its own `newFixedYield(Client*)`, pulling `virtual Bond* newFixedYield(Client*) = 0;` into `BondProvider` makes `BondRegistry::newFixedYield`—and therefore `PremiumRegistry::newFixedYield`—**virtual**! Now `disperse(BondRegistry *registry)` given a `PremiumRegistry` silently switches from calling `BondRegistry::newFixedYield` to `PremiumRegistry::newFixedYield`! (No problem in **Java** where all instance methods are virtual; safer in **C#** where adding an interface doesn't alter existing non-virtual calls.) **C++ Fix (p. 368):** if the class has subclasses, add a **new virtual method with a new name** that delegates to the non-virtual/static method!

### Principle: Extract Narrow, Compiler-Driven Interfaces Incrementally—and Guard Against C++ Non-Virtual Subclass Hiding
- **Rule:** Start with an empty interface, add ONLY methods flagged by the compiler (`saveTransaction`, not unused `recordError`), avoid inconsistent `I` prefixes, and in C++ never virtualize a non-virtual method that has same-signature subclass methods.
- **Rationale:** Produces minimal ISP-friendly seams with near-zero bug risk while avoiding C++'s silent virtual-promotion trap.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Lists the 3 ways to perform `Extract Interface`, walks through Java `PaydayTransaction` / `TransactionLog` -> `TransactionRecorder` (`saveTransaction` only, skipping `recordError`, Fig. 25.5), includes Interface Naming sidebar (`IAccount` 'subtle lie') and the C++ Non-Virtual Functions sidebar (`BondRegistry`/`PremiumRegistry`/`BondProvider`), and gives exact 4 steps (pp. 362–368).

**What we infer:**
- Extracting only compiler-flagged methods automatically enforces the Interface Segregation Principle (Ch. 20) while minimizing test-fake boilerplate.

*Code reproduces Feathers' `TransactionRecorder` / `FakeTransactionLog` (pp. 365–366) and notes the C++ `BondRegistry` hazard (p. 367).*

### Worked Example (Created): Minimal `TransactionRecorder` Extraction for `PaydayTransaction` (pp. 363–366, Fig. 25.5)
- **Scenario:** `PaydayTransaction` requires a concrete `TransactionLog` (which has both `saveTransaction` and `recordError`) in its constructor.
- **Implementation:** Create empty `interface TransactionRecorder`, have `TransactionLog` & `FakeTransactionLog` implement it, change `PaydayTransaction` to accept `TransactionRecorder`, and add ONLY compiler-flagged `saveTransaction(Transaction)`.

```text
interface TransactionRecorder { void saveTransaction(Transaction transaction); }
public class TransactionLog implements TransactionRecorder { /* saveTransaction + recordError */ }
public class FakeTransactionLog implements TransactionRecorder { public void saveTransaction(Transaction t) {} }
// PaydayTransaction(PayrollDatabase db, TransactionRecorder log) -> compiles without recordError!
```

- **Outcome:** Gets `PaydayTransaction` into JUnit cleanly with a 1-method interface and zero risk of breaking callers.

### How to Apply
1. Pick a clean role-based interface name (`TransactionRecorder`; avoid `I` prefix unless already project convention).
2. Execute Steps 1–4: empty interface -> implement on concrete class -> change target reference type -> add ONLY compiler-flagged methods.
3. In C++, verify before adding any non-virtual method that the class has NO subclasses defining the same signature (if it does, add a newly named virtual delegator).
- **Where to use:** First-choice dependency breaker for modifiable concrete collaborator/parameter classes in Java, C#, and C++.
- **When NOT to use:** Cannot extract an interface from an unmodifiable standard interface/class (`HttpServletRequest`, `sealed`/`final` vendor classes -> use `Adapt Parameter`).
- **Verification:** Compiler confirms all calls resolve cleanly, fake implements only needed methods, and C++ non-virtual subclass behavior is unchanged.

### Trade-Offs & Common Mistakes
- **Extract ONLY compiler-flagged methods vs. all public methods on `TransactionLog`?** Compiler-driven minimal extraction gets tests running faster with smaller fakes and avoids speculative work; you can always grow the interface incrementally later.
- [Anti-pattern] Promoting a non-virtual C++ method on a base class with subclasses (`BondRegistry`/`PremiumRegistry`) to virtual via an interface without checking for silent dispatch changes.
- [Anti-pattern] Blindly copying all 40 public methods of a concrete class into a bloated interface when the class under test calls only 1.

### Links
- [relates-to] **legacy-code/class-into-test-harness**: The flagship technique used throughout Chapter 9 (Irritating Parameter, Hidden Dependency, Onion Parameter) to inject fakes safely.

- **Search terms:** Extract Interface PaydayTransaction TransactionLog TransactionRecorder FakeTransactionLog saveTransaction recordError Figure 25.5 Interface Naming IAccount subtle lie Non-Virtual Functions C++ BondRegistry PremiumRegistry BondProvider disperse 4 steps

---

## §25.11 · Technique 11: Introduce Instance Delegator (Breaking 'Static Cling' in Utility Classes — `BankingServices`) (pp. 369–371)

> **Plain idea:** Utility classes full of static methods (`BankingServices.updateAccountBalance`, or `java.lang.Math` because Java lacks methods on primitives like `1.sin()`) become painful when static calls carry hard-to-test dependencies—a condition Feathers dubs **'static cling'**. Add a delegating **instance method** on the utility class (`public void updateBalance(int, Money) { updateAccountBalance(...); }`), pass an instance (`BankingServices`) into callers via `Parameterize Method (383)` (or constructor), and gain a full **Object Seam**! Over time, once all callers go through instance delegators, move the bodies in and delete the static methods.

**Utility Classes & 'Static Cling' (pp. 369–370):** Utility classes hold only static methods and constants (`java.lang.Math` is a special case because Java primitives aren't objects 'all the way down'—you can't write `1.sin()`). Static methods are harmless UNTIL they touch databases/network/state needed in tests (**'static cling'**). Adding an instance delegator (`public void updateBalance(int userID, Money amount) { updateAccountBalance(userID, amount); }`) on `BankingServices` and changing `SomeClass.someMethod()` to `someMethod(BankingServices services)` calling `services.updateBalance(id, sum)` establishes a clean Object Seam (requiring an externally constructed `BankingServices`—use `Lean on the Compiler (315)` to wire it!).

**Temporary Weirdness & Long-Term Payoff (p. 370):** A utility class with 10 static methods and 1–2 delegating instance methods looks weird at first—ignore the awkwardness! It unlocks immediate Object Seam testing, and as more callers switch to delegating methods you can eventually move the static bodies into the instance methods and delete the static methods completely.

**Exact 3 Steps (p. 371):**
1. Identify a static method that is problematic to use in a test.
2. Create a delegating instance method on the class (`Preserve Signatures (312)`), having it delegate to the static method.
3. Find places where the static method is called in the class under test, and use `Parameterize Method (383)` (or another technique) to supply an instance so calls invoke the instance delegator.

### Principle: Convert 'Static Cling' Into Object Seams Incrementally via Delegating Instance Methods
- **Rule:** Add thin instance delegators onto static utility classes, supply instances via `Parameterize Method`/Constructor, and progressively replace static calls until the static methods can be retired.
- **Rationale:** Introduces polymorphism and test fakes onto static utility classes without a big-bang rewrite of all callers.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Coins/cites 'static cling', contrasts Java `Math` vs. ordinary utility classes, walks through `BankingServices.updateAccountBalance` -> `updateBalance` + `SomeClass`, notes eventual deletion of statics, and lists exact 3 steps (pp. 369–371).

**What we infer:**
- Once `BankingServices` is passed as an instance, you can either subclass/override `updateBalance` or apply `Extract Interface` cleanly.

*Code reproduces Feathers' `BankingServices` / `SomeClass` from pp. 369–370.*

### Worked Example (Created): Breaking Static Cling on `BankingServices.updateAccountBalance` (pp. 369–370)
- **Scenario:** `SomeClass.someMethod()` calls `BankingServices.updateAccountBalance(id, sum)` statically, hitting live banking infrastructure.
- **Implementation:** Add `public void updateBalance(int userID, Money amount)` delegating to the static method and pass `BankingServices` into `someMethod`.

```text
public class BankingServices {
    public static void updateAccountBalance(int userID, Money amount) { /* ... */ }
    public void updateBalance(int userID, Money amount) { updateAccountBalance(userID, amount); }
}
// In SomeClass: public void someMethod(BankingServices services) { services.updateBalance(id, sum); }
```

- **Outcome:** Unlocks an Object Seam for faking `BankingServices` without breaking other static callers across the repo.

### How to Apply
1. Identify the offending static utility call (`BankingServices.updateAccountBalance`).
2. Add a delegating instance method on the utility class (`Preserve Signatures`, make `virtual` in C++).
3. Supply an instance to the class under test (`Parameterize Method` / `Parameterize Constructor`) and substitute a fake/subclass in tests.
- **Where to use:** Static utility classes with I/O, DB, or global side effects called from many places across a codebase.
- **When NOT to use:** Unnecessary for pure deterministic math utilities (`Math.sin`) that never impede testing.
- **Verification:** Class under test calls the instance delegator on an injected fake without hitting live static side effects.

### Trade-Offs & Common Mistakes
- **`Introduce Instance Delegator` vs. `Extract and Override Call`?** Extract and Override Call is faster for a single caller; Introduce Instance Delegator scales cleanly across many callers and lets you retire the static utility class over time.
- [Anti-pattern] Skipping Introduce Instance Delegator because a hybrid static+instance class 'looks weird' temporarily.
- [Anti-pattern] Rewriting all 50 callers of a static utility class at once before tests exist.

### Links
- [enables] **legacy-code/the-seam-model**: Converts static calls lacking Object Seams into full Object Seams (Chapter 4, p. 40).

- **Search terms:** Introduce Instance Delegator static cling utility classes Math BankingServices updateAccountBalance updateBalance Object Seam Parameterize Method 3 steps

---

## §25.12 · Technique 12: Introduce Static Setter (Singletons `ExternalRouter`, Global Factories `RouterFactory` & `setUp`/`tearDown` Hygiene) (pp. 372–376)

> **Plain idea:** Global mutable data and Singletons cause 'spooky action at a distance' in tests. For unabashed public globals, drop `const`/`final` with a test-only comment. For **Singletons** (`ExternalRouter` — 3 properties: private ctor, static instance member, static `instance()` accessor), relax the constructor to `protected`, add `setTestingInstance(ExternalRouter*)` (destroying `_instance` cleanly in C++!), and pass `TestingExternalRouter`. For **Global Factories** (`RouterFactory.makeRouter()`), delegate to a static `RouterServer` interface with `setServer(RouterServer)`. **Always guard cross-test state pollution via xUnit `setUp()`/`tearDown()`**—and long-term, migrate globals toward constructor/superclass parameter passing!

**Singleton Pattern (3 Properties, p. 372) & C++ `ExternalRouter` Example (pp. 372–374):** Singletons share 3 traits: (1) private constructors, (2) a static member holding the sole instance, (3) a static accessor (`instance()`). They block multiple instances in tests too! Relaxing `ExternalRouter`'s constructor to `protected` and adding `setTestingInstance(ExternalRouter *newInstance) { delete _instance; _instance = newInstance; }` lets `TestingExternalRouter` override `getDispatcher()` to return `new FakeDispatcher`. Why relax access protection? *'Access protection prevents errors. Tests prevent errors too—in this case, we need the stronger tool.'* Rejects invasive boolean flags or `#ifdef` dispatchers inside production classes. Note alternative (p. 374): `Extract Interface (362)` on the singleton (more invasive, changing `_instance` and `instance()` return types—ultimate goal is eliminating global references so it becomes a normal class!).

**Global Factories (`RouterFactory` -> `RouterServer`, p. 375) & Cross-Test State Hygiene (`setUp`/`tearDown`, pp. 375–376):** When a static factory mints fresh objects (`RouterFactory.makeRouter()` -> `new EWNRouter()`), introduce `interface RouterServer { Router makeRouter(); }`, hold a static default `server`, delegate `makeRouter()` to `server.makeRouter()`, and add `static setServer(RouterServer)`. Because static setters mutate **shared global state across all tests**, reset stateful globals in BOTH `setUp()` and `tearDown()` (e.g., `Node.count = 0;`) whenever leftover state could mislead subsequent tests!

**Long-Term Escape & Embedded-System Story (p. 376):** Surgery is ugly at first; later, group classes needing a global under a common superclass and pass the service in upon creation (Feathers cites an embedded system passing memory-management & error-reporting objects cleanly at startup).

**Exact 3 Steps (p. 376):**
1. Decrease constructor protection (`private` -> `protected`) so you can create a fake by subclassing the singleton.
2. Add a static setter accepting a reference to the singleton class, making sure it destroys the previous instance properly before assigning the new one.
3. If you need private/protected access to configure the singleton for tests, subclass it or extract an interface and hold the static instance via that interface type.

### Principle: Trade Private-Constructor Enforcement for a Static Testing Setter + Strict `setUp`/`tearDown` Isolation
- **Rule:** Relax singleton constructors to `protected`, add `setTestingInstance` (or a replaceable `RouterServer` delegate for static factories), destroy old C++ instances cleanly, and reset shared global state in `setUp`/`tearDown`.
- **Rationale:** Automated tests prevent far more production errors than private-constructor locks, while `tearDown` prevents cross-test contamination.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Defines Singleton's 3 properties ('spooky action at a distance'), walks through C++ `ExternalRouter::setTestingInstance` / `TestingExternalRouter` and Java `RouterFactory` / `RouterServer`, prescribes `setUp`/`tearDown` cleanup (`Node.count = 0`), shares the embedded-system memory/error-reporter story, and lists exact 3 steps (pp. 372–376).

**What we infer:**
- Remember Chapter 14's Once Dilemma: `Introduce Static Setter` only works on singletons YOU own—unmodifiable third-party singletons must be wrapped instead.

*Code reproduces Feathers' C++ `ExternalRouter` (pp. 373–374) and Java `RouterFactory`/`RouterServer` (p. 375).*

### Worked Example (Created): C++ `ExternalRouter::setTestingInstance` & Java `RouterFactory.setServer` (pp. 373–375)
- **Scenario:** `MessageRouter` calls singleton `ExternalRouter::instance()->getDispatcher()`; another class calls static factory `RouterFactory.makeRouter()`.
- **Implementation:** Make `ExternalRouter` ctor `protected` + add `setTestingInstance` (with `delete _instance`); delegate `RouterFactory.makeRouter()` to swappable `RouterServer`.

```text
// C++ Singleton:
void ExternalRouter::setTestingInstance(ExternalRouter *newInstance) { delete _instance; _instance = newInstance; }
// Java Global Factory:
interface RouterServer { Router makeRouter(); }
public class RouterFactory { static RouterServer server = () -> new EWNRouter(); static Router makeRouter() { return server.makeRouter(); } static void setServer(RouterServer s) { server = s; } }
```

- **Outcome:** Substitutes fake dispatchers and fake routers under test without altering caller sites.

### How to Apply
1. Verify you own the singleton/factory source (otherwise wrap per Ch. 14 Once Dilemma).
2. Execute the 3 steps (`protected` ctor + `setTestingInstance` destroying prior C++ instance, or `RouterServer` delegate for static factories).
3. Add `setUp()` and `tearDown()` resets whenever global state could leak across tests.
- **Where to use:** Project-owned Singletons and static global factories blocking unit-test isolation across many callers.
- **When NOT to use:** Avoid adding boolean test flags or `#ifdef` branches inside production singletons; avoid if the singleton belongs to a closed third-party library.
- **Verification:** Tests pass in any execution order with zero cross-test global state leakage and zero C++ memory leaks.

### Trade-Offs & Common Mistakes
- **Relax constructor + `setTestingInstance` vs. `Extract Interface` on the singleton?** Protected constructor + static setter is far less invasive initially; `Extract Interface` requires changing `_instance` and `instance()` types everywhere without actually eliminating global access.
- [Anti-pattern] Forgetting to reset stateful globals in `tearDown()`, causing flaky order-dependent test suites.
- [Anti-pattern] Leaving `delete _instance` out of C++ `setTestingInstance` or injecting production `if (testingFlag)` switches inside the singleton.

### Links
- [contrasts-with] **legacy-code/dependencies-on-libraries**: Contrasts directly with Chapter 14's Once Dilemma (p. 198), which explains why `Introduce Static Setter` is unavailable on unmodifiable third-party singletons.

- **Search terms:** Introduce Static Setter spooky action at a distance Singleton 3 properties ExternalRouter setTestingInstance TestingExternalRouter FakeDispatcher RouterFactory RouterServer setUp tearDown Node.count embedded system 3 steps

---

## §25.13 · Technique 13: Link Substitution (C Dummy Libraries for Pure Data Sinks, Sensing Call Lists & Java Classpath Substitution) (pp. 377–378)

> **Plain idea:** In procedural languages like C (no inheritance/interfaces), swap production functions (`void account_deposit(int amount)`) at **link time** by building a dummy library with matching signatures—recording calls into a global sensing list (`g_calls`) when sensing is needed. Best suited for faking external libraries that are mostly **pure data sinks** (such as **graphics libraries** where return values rarely matter)! Impractical for C++ classes due to **compiler name mangling**, yet also works cleanly in **Java** by placing fake classes earlier on the **classpath**.

**C Link Substitution & Sensing (`account_deposit`, p. 377):** Create a dummy test library defining `void account_deposit(int amount)` with the exact signature; for sensing, record each invocation into a global call log (`struct Call *call = calloc(1, sizeof(struct Call)); call->type = ACC_DEPOSIT; call->arg0 = amount; append(g_calls, call);`) and assert call order/arguments in tests.

**Applicability Across Languages (p. 377):**
- **C external libraries (BEST):** Especially **pure data sinks** (e.g., **graphics libraries** where you fire calls and rarely inspect return values).
- **C++ classes (AVOID):** Compiler **mangled names** make linking fake C++ classes painful.
- **Java (SUPPORTED):** Create fake classes with identical package/class/method names and adjust the **classpath** so calls resolve to fakes instead of production dependencies.

**Exact 3 Steps (p. 378):**
1. Identify the functions or classes you want to fake.
2. Produce alternative definitions (dummy library or fake classes) with identical signatures.
3. Adjust your build/classpath so the alternative definitions link/load instead of the production versions.

### Principle: Substitute Procedural C Libraries (Especially Data Sinks) or Java Classes at Link/Classpath Time
- **Rule:** Keep production C code untouched by linking a test-only dummy library (recording calls into a global sensing list when needed), targeting pure data-sink APIs rather than C++ mangled classes.
- **Rationale:** Unlocks unit testing for legacy C modules and graphics/hardware sinks with zero edits to production source files.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstrates C `account_deposit` recording into `g_calls`, highlights pure data sinks like graphics libraries, warns against C++ name mangling, notes Java classpath substitution, and lists exact 3 steps (pp. 377–378).

**What we infer:**
- Remember Chapter 19's warning: Link Substitution gets procedural code under test but does NOT improve internal design—consider Object Seams or function-pointer structs if production flexibility is needed.

*Code reproduces Feathers' C `account_deposit` sensing fake from p. 377.*

### Worked Example (Created): C Link-Time Sensing Stub for `account_deposit(int amount)` (p. 377)
- **Scenario:** A procedural C module calls `account_deposit(int amount)` in an external library with no OO seams available.
- **Implementation:** Define `account_deposit` in a test dummy library that appends `ACC_DEPOSIT` records to `g_calls` and link against the dummy library in the test build.

```text
void account_deposit(int amount) {
    struct Call *call = (struct Call *)calloc(1, sizeof(struct Call));
    call->type = ACC_DEPOSIT;
    call->arg0 = amount;
    append(g_calls, call);
}
```

- **Outcome:** Tests verify exact call sequences and deposit arguments without modifying production C code.

### How to Apply
1. Identify external C functions (especially pure data sinks like graphics/logging) or Java classes to stub.
2. Write a dummy library (with global sensing logs if verifying calls) matching exact signatures.
3. Configure the test Makefile/linker/classpath to resolve symbols to the dummy library instead of production.
- **Where to use:** Procedural C codebases calling external graphics, hardware, or C library sinks; Java classpath isolation.
- **When NOT to use:** Avoid for C++ classes (name mangling) and avoid when you need production runtime flexibility (use `Replace Function with Function Pointer` or Object Seams).
- **Verification:** Test binary links cleanly against dummy library and assertions inspect `g_calls` without touching production libraries.

### Trade-Offs & Common Mistakes
- **`Link Substitution` vs. `Replace Function with Function Pointer`?** Link Substitution requires zero source edits yet demands build/library splitting and gives no production variability; function pointers require tiny source edits with zero build disruption.
- [Anti-pattern] Trying to hand-fake mangled C++ class methods via Link Substitution instead of using OO seams.
- [Anti-pattern] Hiding complex non-trivial build hacks in test Makefiles without documenting the Link Seam clearly (Ch. 4).

### Links
- [implements] **legacy-code/the-seam-model**: Implements Chapter 4's Link Seam (p. 36) directly for C libraries and Java classpaths.

- **Search terms:** Link Substitution C account_deposit g_calls ACC_DEPOSIT pure data sinks graphics libraries C++ name mangling Java classpath 3 steps

---

## §25.14 · Technique 14: Parameterize Constructor (`MailChecker` Chained Overloads & C++ Default-Argument Header-Coupling Caveat) (pp. 379–382)

> **Plain idea:** One of Feathers' most frequently used techniques! When a constructor creates a collaborator internally (`this.receiver = new MailReceiver();`), externalize creation by adding an overloaded constructor `MailChecker(MailReceiver, int)` while keeping the original `MailChecker(int)` forwarding via `this(new MailReceiver(), checkPeriodSeconds);` so **zero existing clients have to change**! **2 Key Caveats:** (1) exposes the collaborator type on the public interface (slight risk clients couple to it); (2) C++ **default arguments** (`EquipmentDispatcher *d = new EquipmentDispatcher`) avoid overload duplication BUT force the `.h` header to `#include` `EquipmentDispatcher.h` instead of using a forward declaration—so Feathers rarely uses default arguments!

**Chained Constructor Preservation (`MailChecker`, pp. 379–381):** People skip `Parameterize Constructor` assuming it forces every caller to pass a new argument. Instead, copy `MailChecker(int checkPeriodSeconds)`, add `MailReceiver receiver` to the copy, replace `new MailReceiver()` with `this.receiver = receiver;`, and turn the original constructor into a 1-line forwarder: `this(new MailReceiver(), checkPeriodSeconds);`. Existing callers stay untouched while tests inject fakes!

**Downside & C++ Default-Argument Header Caveat (pp. 381–382):**
- **Minor downside (p. 381):** Opening a constructor taking `MailReceiver` lets production clients depend on `MailReceiver` too (usually a small concern).
- **C++ Default-Argument Caveat (`AssemblyPoint`, pp. 381–382):** Writing `AssemblyPoint(EquipmentDispatcher *dispatcher = new EquipmentDispatcher);` looks simpler, yet forces `AssemblyPoint.h` to **`#include` `EquipmentDispatcher`'s header** instead of using a **forward declaration** (worsening Ch. 7 build times!). For this reason, Feathers rarely uses default arguments.
- **Languages without constructor chaining (Step 3, p. 382):** In older C++ (pre-C++11) where one constructor cannot call another, extract common initialization logic to a shared private `init(...)` helper method.

**Exact 3 Steps (p. 382):**
1. Identify the constructor to parameterize and make a copy of it.
2. Add a parameter for the object whose creation you're replacing; remove `new` and assign the parameter to the instance variable.
3. If your language allows constructor chaining (`this(...)`), replace the old constructor body with a call to the new constructor passing `new ...`; otherwise extract shared duplication into a helper method.

### Principle: Externalize Constructor Dependencies via Backward-Compatible Chained Overloads (Not C++ Default Arguments)
- **Rule:** Keep the original constructor signature forwarding to a new parameterized overload (`this(new Collaborator(), ...)`), avoiding C++ header-coupling default arguments.
- **Rationale:** Delivers clean constructor dependency injection for tests with zero edits to production callers and clean C++ forward declarations.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks step-by-step through Java `MailChecker` (`MailReceiver`), notes minor client-dependency risk, warns against C++ default arguments (`AssemblyPoint`/`EquipmentDispatcher`) breaking forward declarations, and lists exact 3 steps (pp. 379–382).

**What we infer:**
- Combine with `Extract Interface (362)` when `MailReceiver` itself is hard to instantiate or subclass in tests.

*Code reproduces Feathers' `MailChecker` (p. 381) and notes the `AssemblyPoint` C++ caveat (p. 382).*

### Worked Example (Created): Backward-Compatible `MailChecker` Constructor Parameterization (pp. 379–381)
- **Scenario:** `MailChecker(int checkPeriodSeconds)` hard-codes `this.receiver = new MailReceiver();` inside its constructor.
- **Implementation:** Add `MailChecker(MailReceiver, int)` and rewrite the 1-arg constructor to call `this(new MailReceiver(), checkPeriodSeconds);`.

```text
public class MailChecker {
    public MailChecker(int checkPeriodSeconds) { this(new MailReceiver(), checkPeriodSeconds); }
    public MailChecker(MailReceiver receiver, int checkPeriodSeconds) {
        this.receiver = receiver;
        this.checkPeriodSeconds = checkPeriodSeconds;
    }
}
```

- **Outcome:** Tests pass `FakeMailReceiver` while every production caller keeps calling `new MailChecker(60)` unchanged.

### How to Apply
1. Copy the existing constructor and add the dependency parameter (replacing `new` with assignment).
2. Forward the original constructor to the new overload (or extract shared init helper if chaining isn't available).
3. In C++, prefer separate overloads defined in `.cpp` over default `= new ...` arguments in `.h` headers.
- **Where to use:** Default choice whenever a constructor hides `new` instantiation of a collaborator (Java, C#, C++).
- **When NOT to use:** Avoid if exposing the dependency on the public constructor is unacceptable (`Extract and Override Factory Method`) or if adding a field hurts memory across thousands of instances (Ch. 9).
- **Verification:** All existing production callers compile unchanged and tests inject a fake via the new constructor overload.

### Trade-Offs & Common Mistakes
- **C++ overloaded constructor vs. default argument `= new EquipmentDispatcher`?** Default arguments save 3 lines yet require `#include` in the header instead of forward declaration; overloaded constructors preserve header firewalls.
- [Anti-pattern] Putting `= new HeavyDependency()` as a C++ default argument in a header file, destroying forward-declaration compilation speed.
- [Anti-pattern] Modifying the single existing constructor directly and breaking 40 production callers instead of keeping a forwarding constructor.

### Links
- [relates-to] **legacy-code/class-into-test-harness**: Core technique for Chapter 9's Hidden Dependency case (`MailingDispatcher`), also noting Chapter 9's memory-footprint trade-off.

- **Search terms:** Parameterize Constructor MailChecker MailReceiver constructor chaining this default arguments C++ AssemblyPoint EquipmentDispatcher forward declaration header coupling 3 steps

---

## §25.15 · Technique 15: Parameterize Method (`TestCase::run()` -> `run(TestResult*)` Forwarding Overload) (pp. 383–384)

> **Plain idea:** When a method creates a collaborator internally (`m_result = new TestResult;` inside C++ `TestCase::run()`), externalize it by adding a parameterized overload `run(TestResult *result)` while keeping the original `run()` as a 1-line forwarder (`run(new TestResult);`)! If overloading the same name feels confusing, give the new method an explicit parameter-typed name (`runWithTestResult(TestResult)`). Watch the same trade-off as `Parameterize Constructor`: clients can now depend on `TestResult`—if that's undesirable, consider `Extract and Override Factory Method (350)` instead.

**Mechanism & C++ Example (`TestCase::run`, p. 383):** `TestCase::run()` originally deletes `m_result`, assigns `m_result = new TestResult;`, runs `setUp()` / `runTest(m_result)` / `tearDown()`. Copying it into `void TestCase::run(TestResult *result)` with `m_result = result;` and turning `void TestCase::run()` into `{ run(new TestResult); }` lets tests pass a fake/sensing `TestResult*` with zero caller breakage.

**Naming Alternative & Trade-Off (p. 384):** Same-name overloading works cleanly in C++, Java, and C#, yet can occasionally confuse readers (or pile up distracting overloads, Ch. 9 p. 126); alternative: name the new method after the parameter type (`runWithTestResult(TestResult)`). As with `Parameterize Constructor (379)`, exposing `TestResult` on the interface allows clients to depend on it—consider `Extract and Override Factory Method (350)` if that exposure is undesirable.

**Exact 3 Steps (p. 384):**
1. Identify the method to parameterize and make a copy of it.
2. Add a parameter for the object whose creation you're replacing; remove the object creation and assign the parameter to the holding variable.
3. Delete the body of the original method and forward to the parameterized method passing the original object-creation expression.

### Principle: Externalize Method-Local Object Creation via a Forwarding Overload
- **Rule:** Duplicate the method with a new parameter for the internally constructed object and turn the original signature into a 1-line forwarding wrapper.
- **Rationale:** Enables sensing and separation in seconds with zero impact on production callers.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstrates C++ `TestCase::run()` -> `run(TestResult*)`, suggests `runWithTestResult(TestResult)` when overloading feels confusing, notes client-exposure trade-off vs. `Extract and Override Factory Method (350)`, and lists exact 3 steps (pp. 383–384).

**What we infer:**
- Avoids adding extra per-object member fields when a collaborator is only needed transiently during one method call (solving Chapter 9's memory-footprint concern).

*Code reproduces Feathers' C++ `TestCase::run` from p. 383.*

### Worked Example (Created): Forwarding Overload `TestCase::run()` -> `run(TestResult*)` (p. 383)
- **Scenario:** `TestCase::run()` constructs `new TestResult` internally, blocking sensing.
- **Implementation:** Add `run(TestResult *result)` taking the collaborator and have `run()` call `run(new TestResult);`.

```text
void TestCase::run() { run(new TestResult); }
void TestCase::run(TestResult *result) {
    delete m_result; m_result = result;
    try { setUp(); runTest(m_result); } catch (exception& e) { result->addFailure(e, this); }
    tearDown();
}
```

- **Outcome:** Allows unit tests to inject a sensing `TestResult` while keeping all production `run()` callers untouched.

### How to Apply
1. Copy the method, add the collaborator parameter, and replace `new ...` with assignment to the parameter.
2. Forward the original signature to the parameterized version using the original `new ...` expression.
3. Choose same-name overloading (`run(TestResult*)`) or explicit naming (`runWithTestResult`) based on team clarity.
- **Where to use:** Methods creating a collaborator transiently inside their body that tests need to sense or replace.
- **When NOT to use:** Avoid when exposing the collaborator type on the public interface is risky (`Extract and Override Factory Method`) or when overloads proliferate distractingly.
- **Verification:** Production callers invoke `run()` unchanged and tests invoke `run(fakeResult)` with full sensing.

### Trade-Offs & Common Mistakes
- **Same-name overload (`run(TestResult*)`) vs. distinct name (`runWithTestResult`)?** Same-name overload is idiomatic in Java/C++/C#; distinct name (`runWithTestResult`) prevents confusion when many overloads already exist.
- [Anti-pattern] Breaking all existing callers by adding a required parameter to the original method without keeping a forwarding overload.
- [Anti-pattern] Leaving memory ownership ambiguous when passing raw pointers in C++ (`delete m_result` on a stack-allocated test fake!).

### Links
- [relates-to] **legacy-code/class-into-test-harness**: Directly pairs with Chapter 9's trade-off comparison between `Parameterize Constructor` and `Parameterize Method` (p. 126).

- **Search terms:** Parameterize Method TestCase run TestResult forwarding overload runWithTestResult Extract and Override Factory Method 3 steps

---

## §25.16 · Technique 16: Primitivize Parameter (`Sequence::hasGapFor` -> `SequenceHasGapFor(vector<unsigned int>)` & Its 5 Horrible Downsides) (pp. 385–387)

> **Plain idea:** A **'back-against-the-wall' emergency technique**: when domain classes (`Sequence` and `Event` in a music-composition tool) transitively suck the entire system and persistence framework into the test harness, test-drive a free function operating on a **primitive intermediate representation** (`SequenceHasGapFor(vector<unsigned int>, vector<unsigned int>)`), and add a thin delegator on `Sequence` (`getDurationsCopy()`). Feathers candidly lists **5 horrible things** this does (exposes internals, hurts clarity, adds untested `getDurationsCopy`, duplicates data, prolongs root-cause dependency breaking)—use ONLY when confident you'll bring `Sequence` under test later (or evolve it into `Sprout Class (63)`, e.g., `GapFinder`)!

**Music-Composition Example (`Sequence::hasGapFor`, pp. 385–386):** Adding `bool Sequence::hasGapFor(Sequence& pattern) const` to find 'dead time' in musical event sequences seems blocked because both `Sequence` and `Event` transitively depend on nearly the entire codebase and persistence framework. Since the algorithm only needs event **durations**, we test-drive a C++ free function `SequenceHasGapFor(vector<unsigned int>, vector<unsigned int>)` and add `getDurationsCopy()` on `Sequence` to delegate.

**Feathers' Candid List of 5 Horrible Things Done (p. 386):**
1. **Exposed internal representation** of `Sequence`.
2. **Harder to understand** by pushing part of `Sequence` into a free function.
3. **Wrote untested code** (could not unit-test `getDurationsCopy()`).
4. **Duplicated data** in memory.
5. **Prolonged the real problem**—still haven't broken domain-to-infrastructure dependencies.
**When Acceptable (p. 387):** Only with your back against the wall AND confidence you'll bring the class under test later to fold the function back in—or as a predecessor to `Sprout Class (63)` (wrapping `SequenceHasGapFor` into a real `GapFinder` class!).

**Exact 2 Steps (p. 387):**
1. Develop a free function (under tests) doing the work using a simplified primitive intermediate representation.
2. Add a method to the untestable class that builds the intermediate representation and delegates to the new function.

### Principle: Treat `Primitivize Parameter` as an Emergency Escape Hatch—Then Fold Back In or Promote to `Sprout Class`
- **Rule:** Use primitive intermediate representations (`vector<unsigned int>`) ONLY when transitive dependencies make immediate class instantiation impossible under deadline pressure, and plan explicitly to fold the logic back in or wrap it in a `Sprout Class` (`GapFinder`).
- **Rationale:** Ships a unit-tested algorithm immediately when blocked, while explicitly acknowledging its 5 design costs so technical debt isn't normalized.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks through music-composition `Sequence::hasGapFor` -> `SequenceHasGapFor(vector<unsigned int>)` + `getDurationsCopy()`, lists all 5 exact downsides, suggests `Sprout Class` (`GapFinder`), and gives exact 2 steps (pp. 385–387).

**What we infer:**
- Explicitly contrasts with Chapter 6's `Sprout Class`: wrapping the free function into `GapFinder` immediately mitigates downside #2 while still letting you test cleanly.

*Code reproduces Feathers' `Sequence::hasGapFor` / `getDurationsCopy` from p. 386.*

### Worked Example (Created): Emergency Primitive Extraction for `Sequence::hasGapFor` (pp. 385–386)
- **Scenario:** `Sequence` and `Event` drag the entire persistence layer into unit tests, blocking `hasGapFor(Sequence& pattern)`.
- **Implementation:** Test-drive `SequenceHasGapFor(vector<unsigned int>, vector<unsigned int>)` and delegate via `Sequence::getDurationsCopy()`.

```text
bool Sequence::hasGapFor(Sequence& pattern) const {
    return SequenceHasGapFor(getDurationsCopy(), pattern.getDurationsCopy());
}
// Test-driven free function on primitive vector<unsigned int> durations (later wrap as GapFinder / fold back in).
```

- **Outcome:** Delivers a tested gap-finding algorithm despite an untestable domain graph, with a clear plan to pay down its 5 downsides.

### How to Apply
1. Confirm breaking domain dependencies directly or using `Sprout Class` truly exceeds current time budget.
2. Execute the 2 steps: test-drive a free function on minimal primitives -> add minimal converter + delegator on the host class.
3. Track follow-up debt to wrap as `Sprout Class` (`GapFinder`) or bring `Sequence` under test and fold the method back in.
- **Where to use:** Last-resort deadline crunch with persistence-tangled domain graphs where the core calculation depends only on simple extracted numbers/strings.
- **When NOT to use:** Do NOT use as a default habit—it leaves code in a poor state and postpones real architectural decoupling.
- **Verification:** Core primitive algorithm has full unit tests and the conversion glue (`getDurationsCopy`) is kept tiny and audited carefully.

### Trade-Offs & Common Mistakes
- **`Primitivize Parameter` vs. breaking persistence dependencies on `Sequence` now?** Primitivizing delivers a tested feature today at the cost of 5 known design warts; breaking `Sequence` properly takes longer upfront yet fixes the root problem for every future feature.
- [Anti-pattern] Treating Primitivize Parameter as a permanent architecture instead of folding it back in or wrapping it in a `Sprout Class`.
- [Anti-pattern] Putting complex branching logic inside the untested converter (`getDurationsCopy`) instead of inside the tested primitive function.

### Links
- [relates-to] **legacy-code/not-much-time-sprout-wrap**: Explicitly links to Chapter 6's `Sprout Class (63)` (`GapFinder`) as a cleaner evolution path off `Primitivize Parameter`.

- **Search terms:** Primitivize Parameter Sequence hasGapFor Event music composition SequenceHasGapFor getDurationsCopy 5 horrible things GapFinder Sprout Class back against the wall 2 steps

---

## §25.17 · Technique 17: Pull Up Feature (`Scheduler.getDeadtime` -> `abstract class SchedulingServices`) (pp. 388–391)

> **Plain idea:** When you need to change a cohesive **cluster of methods** on a class (`Scheduler.getDeadtime()` + `items`, `notShared`, `getClockTime`, `getStandardFinish`) that does **NOT directly or indirectly touch** the class's bad dependencies (`updateScheduleItem`/`validate` hitting a database), pull that feature cluster up into a new **abstract superclass** (`abstract class SchedulingServices`), leaving the bad dependencies behind in `Scheduler`, and instantiate a concrete testing subclass (`TestingSchedulingServices`)! Why make the superclass **`abstract`**? So readers know every concrete class in the app is genuinely instantiated (preventing false 'dead code' appearances).

**When to Use (`Scheduler` -> `SchedulingServices`, pp. 388–390):** `getDeadtime()` uses multiple non-static fields/methods (`items`, `notShared`, `clockTime`, `getStandardFinish`), so `Expose Static Method (345)` won't work, while `Break Out Method Object (330)` is heavier than needed for a small method. Since `getDeadtime()` never touches `validate()`'s database dependency, pulling `getDeadtime()` and its referenced members up into `abstract class SchedulingServices` (with `Scheduler extends SchedulingServices`) lets `TestingSchedulingServices` add a helper `addItem(ScheduleItem)` and test `getDeadtime()` in JUnit completely free of the database!

**Design Honesty & Why `abstract` Matters (p. 391):** Feathers candidly notes splitting features across inheritance is *'less than ideal'* compared to delegating validation to a separate validator object—yet using `Preserve Signatures (312)` + `Lean on the Compiler (315)` makes `Pull Up Feature` far less risky before tests exist; move toward delegation once tests cover you. **Why make `SchedulingServices` `abstract` (callout, p. 391)?** So developers searching the codebase know **every concrete class is actively instantiated** rather than looking like unused 'dead code'!

**Exact 5 Steps (p. 391):**
1. Identify the methods you want to pull up.
2. Create an `abstract` superclass for the class containing those methods (`SchedulingServices`).
3. Copy the methods to the superclass and compile.
4. Copy each missing reference flagged by the compiler to the superclass (`Preserve Signatures (312)`).
5. Once both classes compile, create a testing subclass (`TestingSchedulingServices`) with any setup helpers (`addItem`) needed by your tests.

### Principle: Pull Dependency-Free Feature Clusters Up Into an Abstract Superclass to Test Without Unrelated Dependencies
- **Rule:** When a cluster of methods has zero direct or indirect link to a class's bad dependencies, pull it into an `abstract` superclass via compiler errors and test through a concrete testing subclass.
- **Rationale:** Mechanically compiler-checked, avoids instantiating unrelated DB/UI dependencies, and keeps `abstract` intent clear until later refactoring to delegation.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstrates Java `Scheduler.getDeadtime` -> `abstract class SchedulingServices` / `TestingSchedulingServices`, explains why making the superclass `abstract` prevents 'dead code' confusion, notes moving to delegation later, and lists exact 5 steps (pp. 388–391).

**What we infer:**
- Notice the clean symmetry with Technique 18 (`Push Down Dependency`): `Pull Up Feature` lifts the *good* cluster up when bad dependencies are many; `Push Down Dependency` pushes the *bad* dependencies down when they are few/cohesive!

*Code reproduces Feathers' `SchedulingServices` / `TestingSchedulingServices` from pp. 389–390.*

### Worked Example (Created): Pulling `getDeadtime()` Up Into `abstract class SchedulingServices` (pp. 388–390)
- **Scenario:** `Scheduler` mixes DB-coupled `updateScheduleItem`/`validate` with pure `getDeadtime()`.
- **Implementation:** Extract `abstract class SchedulingServices` holding `items`, `notShared`, `getClockTime`, `getStandardFinish`, `getDeadtime()`, have `Scheduler` extend it, and test via `TestingSchedulingServices`.

```text
public abstract class SchedulingServices {
    protected List items;
    protected boolean notShared(ScheduleItem i) { ... }
    public int getDeadtime() { /* pure loop over items */ }
}
public class Scheduler extends SchedulingServices { /* DB-coupled updateScheduleItem/validate stays here */ }
public class TestingSchedulingServices extends SchedulingServices { public void addItem(ScheduleItem i) { items.add(i); } }
```

- **Outcome:** Tests exercise `getDeadtime()` with zero database dependencies.

### How to Apply
1. Verify the target feature cluster does not directly or indirectly touch the class's bad dependencies.
2. Execute Steps 1–4: create `abstract` superclass -> move target methods -> let compiler surface missing fields/helpers -> move them with `Preserve Signatures`.
3. Instantiate `Testing<Superclass>` with setup helpers, write tests, and plan future refactoring toward delegation.
- **Where to use:** Classes where an untouched cluster of instance methods is blocked from instantiation by unrelated DB/UI methods elsewhere in the class.
- **When NOT to use:** Won't work if the feature cluster itself calls the bad dependencies—use `Push Down Dependency (392)` or `Subclass and Override Method (401)` instead.
- **Verification:** Superclass is `abstract`, compiles free of DB/UI imports, and `TestingSchedulingServices` runs green in milliseconds.

### Trade-Offs & Common Mistakes
- **`Pull Up Feature` vs. extracting a separate validator delegate immediately?** Delegation is cleaner design yet riskier without tests; `Pull Up Feature` leans on the compiler safely to get tests in place first.
- [Anti-pattern] Making the newly extracted superclass concrete when production never instantiates it directly (creating misleading 'dead code' appearance).
- [Anti-pattern] Attempting Pull Up Feature when the target method transitively calls the bad database dependency.

### Links
- [relates-to] **legacy-code/big-class-responsibilities**: Helps isolate one cohesive responsibility out of a large tangled class (Ch. 20) before tests exist.

- **Search terms:** Pull Up Feature Scheduler getDeadtime abstract class SchedulingServices TestingSchedulingServices dead code Preserve Signatures Lean on the Compiler 5 steps

---

## §25.18 · Technique 18: Push Down Dependency (`OffMarketTradeValidator` -> `WindowsOffMarketTradeValidator` / `TestingOffMarketTradeValidator`) (pp. 392–395)

> **Plain idea:** When pervasive environment-specific dependencies (like Windows MFC `AfxMessageBox` and `SubmitDialog` inside C++ `OffMarketTradeValidator`) prevent even **compiling/linking** the class in a test harness—making `Subclass and Override Method (401)` impossible—make the original class **abstract** (`virtual void showMessage() = 0;`), push all environment-specific fields/methods down into a new production subclass named after that environment (`WindowsOffMarketTradeValidator`), and subclass the abstract original in tests (`TestingOffMarketTradeValidator` nulling out `showMessage()`)!

**When to Use & C++ Example (`OffMarketTradeValidator`, pp. 392–394):** `OffMarketTradeValidator::isValid()` calls `showMessage()`, which invokes Windows UI functions (`AfxMessageBox`, `SubmitDialog::DoModal`, `g_dispatcher`). Simple `Subclass and Override Method` still forces linking Windows UI code into the test binary! Pushing `showMessage()` down into `WindowsOffMarketTradeValidator : public OffMarketTradeValidator` and declaring `virtual void showMessage() = 0;` on abstract `OffMarketTradeValidator` lets `TestingOffMarketTradeValidator` compile and test `isValid()` completely free of Windows UI headers/libs! Afterward, pull non-UI retry logic back up and migrate pure UI calls to a delegated UI class.

**Exact 6 Steps (pp. 394–395):**
1. Attempt to build the class with dependency problems in your test harness.
2. Identify which dependencies break the build.
3. Create a new subclass whose name communicates the specific environment of those dependencies (`WindowsOffMarketTradeValidator`).
4. Copy instance variables and methods containing the bad dependencies into the new subclass (`Preserve Signatures`), making those methods `protected` and `abstract` (pure virtual) in the original class and making the original class `abstract`.
5. Create a testing subclass (`TestingOffMarketTradeValidator`) and update tests to instantiate it.
6. Build your tests to verify the new class instantiates cleanly.

### Principle: Push Build-Breaking Platform/UI Dependencies Down Into an Environment-Named Subclass
- **Rule:** Make the core class abstract with pure virtual hooks for platform/UI calls, move the build-breaking implementation into a production subclass (`Windows*`), and test the core via a stub subclass.
- **Rationale:** Removes platform headers and link dependencies completely from the test target so business logic builds headlessly.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstrates C++ `OffMarketTradeValidator` (`AfxMessageBox`, `SubmitDialog`) -> `WindowsOffMarketTradeValidator` & `TestingOffMarketTradeValidator`, explains post-test evolution toward delegation, and lists exact 6 steps (pp. 392–395).

**What we infer:**
- Remember to update production instantiation sites (`new OffMarketTradeValidator` -> `new WindowsOffMarketTradeValidator`) via compiler errors after making the base class abstract!

*Code reproduces Feathers' C++ `OffMarketTradeValidator` split from pp. 393–394.*

### Worked Example (Created): Pushing Windows MFC UI Down Out of `OffMarketTradeValidator` (pp. 392–394)
- **Scenario:** `OffMarketTradeValidator::isValid()` calls MFC `AfxMessageBox`/`SubmitDialog`, blocking compilation in a headless test harness.
- **Implementation:** Make `showMessage()` pure virtual (`= 0`) on `OffMarketTradeValidator`, move MFC body to `WindowsOffMarketTradeValidator`, and stub `showMessage() {}` in `TestingOffMarketTradeValidator`.

```text
class OffMarketTradeValidator : public TradeValidator {
protected: virtual void showMessage() = 0;
public: bool isValid() const { /* date/destination/hours check */ showMessage(); return flag; }
};
class WindowsOffMarketTradeValidator : public OffMarketTradeValidator { protected: void showMessage() override { /* AfxMessageBox / SubmitDialog */ } };
class TestingOffMarketTradeValidator : public OffMarketTradeValidator { protected: void showMessage() override {} };
```

- **Outcome:** Test binary compiles and verifies `isValid()` without linking MFC.

### How to Apply
1. Try compiling the class in your test harness to pinpoint build-breaking platform/UI dependencies.
2. Execute Steps 3–4: create `<Platform><Class>` subclass, move offending members down, declare pure virtual `protected` hooks on the now-abstract base.
3. Update production `new` sites via compiler errors, instantiate `Testing<Class>` in tests, and later refactor pushed-down logic into delegation.
- **Where to use:** C++/Java/C# classes whose platform/UI/DB dependencies break compilation or linking inside unit-test harnesses.
- **When NOT to use:** If the class already compiles/links cleanly in tests, simple `Subclass and Override Method (401)` avoids updating production instantiation sites.
- **Verification:** Base class compiles with zero Windows/UI includes and `TestingOffMarketTradeValidator` passes validation unit tests.

### Trade-Offs & Common Mistakes
- **`Push Down Dependency` vs. `Subclass and Override Method`?** Subclass and Override is cheaper when the code compiles in tests; Push Down Dependency is mandatory when the bad dependency prevents building/linking the class at all.
- [Anti-pattern] Keeping business logic (like retry rules) trapped permanently inside `WindowsOffMarketTradeValidator` instead of pulling it up once tests exist.
- [Anti-pattern] Forgetting to remove platform `#include` headers from the now-abstract base class file.

### Links
- [relates-to] **legacy-code/class-into-test-harness**: Complements Chapter 9's test-harness build recovery when UI/platform headers block compilation.

- **Search terms:** Push Down Dependency OffMarketTradeValidator WindowsOffMarketTradeValidator TestingOffMarketTradeValidator AfxMessageBox SubmitDialog MFC abstract pure virtual 6 steps

---

## §25.19 · Technique 19: Replace Function with Function Pointer (C `db_store` -> `db_store_production` + Pointer Seam) (pp. 396–398)

> **Plain idea:** In procedural languages with function pointers (especially C), when `Link Substitution (377)` causes heavy build changes or lacks **production runtime flexibility** (e.g., swapping DB backends), declare a function pointer with the original name (`void (*db_store)(...);`), rename the real function (`db_store_production`), and initialize `db_store = db_store_production;` in `initializeEnvironment()`! Happens completely at compile time with **minimal build-system impact**—and if using C, Feathers also recommends gradual C -> C++ compilation switches to unlock full Object Seams.

**C Function Pointers & `db_store` Walkthrough (pp. 396–398):** Teams split on function pointers (some fear memory corruption calling random addresses; others use them carefully for simple object-based programming, e.g., `struct base_operations { double (*project)(double,double); double (*maximize)(double,double); };` in `run_tesselation`). For a networking app calling `db_store(record, receive_time)`: declare pointer `void (*db_store)(...);` in `db.h`, rename original declaration & `db.c` definition to `db_store_production`, and wire `db_store = db_store_production;` in `main.c`'s `initializeEnvironment()`. All callers keep writing `db_store(...)` unchanged, while tests reassign `db_store = fake_db_store;`! Advantage over `Link Substitution`: zero library splitting AND works for varying production databases too. Note (p. 398): many C compilers support mixed C/C++ switches for gradual migration to C++ Object Seams.

**Exact 5 Steps (p. 398):**
1. Find the declarations of the functions to replace (`db.h`).
2. Create function pointers with the **same names** before each function declaration.
3. Rename the original function declarations (`db_store_production`) so they don't collide with the function pointers.
4. Initialize the pointers to the addresses of the old functions in a C file (`initializeEnvironment()`).
5. Run a build to find the old function bodies and rename them to match the new function names (`db.c`).

### Principle: Replace C Function Declarations with Same-Named Function Pointers for Zero-Build-Churn Seams
- **Rule:** Declare a same-named function pointer in the header, rename the concrete implementation (`*_production`), initialize the pointer at startup, and reassign it in tests.
- **Rationale:** Preserves every caller untouched, requires zero Makefile/linker surgery, and supports runtime polymorphism even in pure C.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Shows C `struct base_operations` (`project`/`maximize`/`run_tesselation`) and `db_store` -> `db_store_production` + `initializeEnvironment()`, notes team safety debate and mixed C/C++ migration switches, and lists exact 5 steps (pp. 396–398).

**What we infer:**
- In multi-translation-unit C programs, declare the pointer `extern void (*db_store)(...);` in `db.h` and define the single storage symbol in one `.c` file to satisfy strict C linkers (`-fno-common`).

*Code reproduces Feathers' C `db.h` / `main.c` / `db.c` pattern from pp. 397–398.*

### Worked Example (Created): Replacing C `db_store` with a Function Pointer Seam (pp. 397–398)
- **Scenario:** A C networking app calls `db_store(record, receive_time)` and Link Substitution would require splitting static libraries.
- **Implementation:** Declare `void (*db_store)(...)`, rename implementation to `db_store_production`, initialize `db_store = db_store_production;` in `main.c`, and point `db_store` to a fake in tests.

```text
// db.h:
void db_store_production(struct receive_record *r, struct time_stamp t);
extern void (*db_store)(struct receive_record *r, struct time_stamp t);
// main.c: void initializeEnvironment() { db_store = db_store_production; }
// test.c: db_store = fake_db_store; // All production call sites stay db_store(rec, ts)!
```

- **Outcome:** Swaps DB behavior cleanly at compile/runtime in pure C without touching Makefiles or callers.

### How to Apply
1. Verify your procedural language supports function pointers and the team accepts their disciplined use.
2. Execute Steps 1–5: declare same-named pointer -> rename original decl -> initialize in startup `.c` -> build & rename original body.
3. Reset the function pointer cleanly in test `setUp`/`tearDown` (never leave it null!).
- **Where to use:** Procedural C codebases where Link Substitution disrupts builds or production runtime flexibility is also desired.
- **When NOT to use:** In C++/Java/C# prefer Object Seams; in safety-critical C environments banning writable global function pointers, use Link Substitution or const vtables.
- **Verification:** Production initializes `db_store = db_store_production` before any call, and tests swap in `fake_db_store` cleanly.

### Trade-Offs & Common Mistakes
- **`Replace Function with Function Pointer` vs. `Link Substitution`?** Function pointers avoid build-system surgery and enable runtime swapping in production, at the cost of ensuring pointer initialization and guarding against memory corruption.
- [Anti-pattern] Calling `db_store(...)` in a test or early startup path before initializing the pointer (null-pointer jump crash!).
- [Anti-pattern] Using function pointers in a C++ codebase where virtual interfaces provide type-safe Object Seams.

### Links
- [relates-to] **legacy-code/project-not-oo**: Directly implements the function-pointer strategy discussed in Chapter 19 for procedural C systems.

- **Search terms:** Replace Function with Function Pointer C base_operations run_tesselation db_store db_store_production initializeEnvironment compile time minimal build impact mixed C C++ 5 steps

---

## §25.20 · Technique 20: Replace Global Reference with Getter (`RegisterSale` -> `protected Inventory getInventory()` / `TestingRegisterSale`) (pp. 399–400)

> **Plain idea:** Even in Java, calling a static singleton accessor (`Inventory.getInventory().itemForBarcode(code)`) counts as a **global** because the class itself is a global object holding state! Wrap the global reference in a `protected` getter on the consuming class (`protected Inventory getInventory() { return Inventory.getInventory(); }`), replace every global access in `RegisterSale` with `getInventory()`, relax `Inventory`'s constructor to `protected` (or `Extract Interface`) to build `FakeInventory`, and override `getInventory()` in `TestingRegisterSale`! Much cleaner than `Extract and Override Call` when a class invokes **many methods** on the same global.

**Why Java Static Accessors Are Globals (`RegisterSale`, pp. 399–400):** Inside `RegisterSale.addItem(Barcode)`, `Inventory.getInventory()` looks like 'just a static call'—yet in Java the class object itself is a **global** referencing state! Adding `protected Inventory getInventory() { return Inventory.getInventory(); }`, replacing `Inventory.getInventory()` with `getInventory()`, relaxing `Inventory`'s private constructor to `protected` to build `FakeInventory extends Inventory` (or using `Extract Interface (362)` on `Inventory`), and overriding `getInventory()` in `TestingRegisterSale` breaks the global cleanly WITHOUT modifying global static state across other tests!

**Exact 4 Steps (p. 400):**
1. Identify the global reference to replace.
2. Write a getter for the global reference with access protection loose enough (`protected` / `virtual`) to override in a subclass.
3. Replace all references to the global inside the class with calls to the getter.
4. Create a testing subclass (`TestingRegisterSale`) and override the getter to return a fake (`FakeInventory`).

### Principle: Route Local Singleton/Global Accesses Through an Overridable Getter to Isolate Tests Without Global Mutation
- **Rule:** Replace direct global/singleton accesses inside a class with a `protected`/`virtual` getter, then override the getter in a testing subclass to return a per-test fake.
- **Rationale:** Avoids cross-test global state contamination (`Introduce Static Setter`) and scales cleanly across many calls on the same global (`Extract and Override Call`).

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Explains why `Inventory.getInventory()` is a global in Java, walks through `RegisterSale` -> `protected Inventory getInventory()` / `FakeInventory` / `TestingRegisterSale` (noting `Inventory` ctor -> `protected` or `Extract Interface`), and gives exact 4 steps (pp. 399–400).

**What we infer:**
- Unlike `Introduce Static Setter`, each test creates its own isolated `TestingRegisterSale` with its own fresh `FakeInventory`—zero risk of `tearDown()` forgetfulness!

*Code reproduces Feathers' Java `RegisterSale` / `FakeInventory` / `TestingRegisterSale` from pp. 399–400.*

### Worked Example (Created): Isolating `RegisterSale` from Singleton `Inventory` via `getInventory()` (pp. 399–400)
- **Scenario:** `RegisterSale.addItem(Barcode)` calls `Inventory.getInventory().itemForBarcode(code)` directly.
- **Implementation:** Add `protected Inventory getInventory()`, call `getInventory().itemForBarcode(code)`, make `Inventory` ctor `protected`, and override in `TestingRegisterSale`.

```text
public class RegisterSale {
    public void addItem(Barcode code) { items.add(getInventory().itemForBarcode(code)); }
    protected Inventory getInventory() { return Inventory.getInventory(); }
}
class TestingRegisterSale extends RegisterSale {
    Inventory inventory = new FakeInventory();
    protected Inventory getInventory() { return inventory; }
}
```

- **Outcome:** Isolates `RegisterSale` tests cleanly without touching process-wide singleton state.

### How to Apply
1. Write a `protected` (`virtual` in C++) getter returning the global/singleton on the consuming class.
2. Replace all direct references to that global in the class with calls to the getter.
3. Ensure the global's type can be faked (`protected` ctor + subclass or `Extract Interface`) and override the getter in `Testing<Class>`.
- **Where to use:** A single class making multiple calls against a global variable or singleton.
- **When NOT to use:** If dozens of classes all read the same singleton deeply inside a cluster being tested together, `Introduce Static Setter (372)` is faster upfront.
- **Verification:** Zero direct calls to `Inventory.getInventory()` remain outside `getInventory()`, and tests pass in isolation.

### Trade-Offs & Common Mistakes
- **`Replace Global Reference with Getter` vs. `Introduce Static Setter`?** Getter keeps test isolation strictly per-instance (no cross-test pollution) for one class; Static Setter reaches deep call trees across many classes simultaneously at the cost of global test state.
- [Anti-pattern] Missing one direct `Inventory.getInventory()` call in another method of `RegisterSale` so tests accidentally hit the real singleton.
- [Anti-pattern] Leaving `getInventory()` as `private` or `final` in Java/C# so the testing subclass cannot override it.

### Links
- [relates-to] **legacy-code/class-into-test-harness**: Complements Chapter 9's Irritating Global Dependency strategies when you want per-test isolation without global static setters.

- **Search terms:** Replace Global Reference with Getter RegisterSale addItem Barcode Inventory getInventory FakeInventory TestingRegisterSale protected constructor 4 steps

---

## §25.21 · Technique 21: Subclass and Override Method (`MessageForwarder` / `Account` 'Paper View' Fig. 25.6 & C++ vs. Java/C# Visibility Rules) (pp. 401–403)

> **Plain idea:** **THE core OO dependency-breaking technique**—many other techniques in Chapter 25 are variations of it! Create a testing subclass (`TestingMessageForwarder extends MessageForwarder`) overriding the smallest set of methods (`createForwardMessage`) to nullify unwanted dependencies (`MimeMessage`/`Session`) or sense values—requiring minimal production change (often just `private` -> `protected`). Visualize it through Feathers' **'Paper View'** (**Figure 25.6**: placing a translucent sheet for `TestingAccount` over `Account` so `logDeposit` is covered while `deposit` shines through!). **Key Language Rule (Step 3, p. 403):** in **Java & C#**, methods must be at least **`protected`** to override; in **C++**, virtual methods can remain **`private`** and STILL be overridden in subclasses!

**Core Idea & `MessageForwarder` Example (pp. 401–402):** `MessageForwarder` has a `private Message createForwardMessage(Session, Message)` that builds a JavaMail `MimeMessage`. Changing ONLY its scope from `private` to `protected` lets `TestingMessageForwarder extends MessageForwarder` override `createForwardMessage` returning `new FakeMessage(message)`. Caveat: be mindful what you null out—returning an empty message only makes sense when testing routing/delivery rather than message addressing/content!

**The 'Paper View' Visual Metaphor (Figure 25.6, pp. 402–403):** Feathers describes programming as predominantly visual (non-UML mental pictures): imagine laying a **translucent sheet of paper (`TestingAccount`) on top of the production class (`Account`)**—the methods on the top sheet (`protected void logDeposit(Date, int) {}`) mask the matching snippets underneath while untouched methods (`public void deposit(int value)`) shine through and execute under test! **Practical warning (p. 403):** Start by overriding methods that **already exist**—extracting new methods without tests can be risky.

**Exact 4 Steps & Language Visibility Rules (p. 403):**
1. Identify the dependencies to separate or the sensing point; find the **smallest set of methods** to override.
2. Make each method **overridable** per language: **`virtual` in C++**, **non-`final` in Java**, explicit **`virtual`/`Overridable` in .NET (C#/VB.NET)**.
3. Adjust visibility if your language requires it: **Java & C# require at least `protected`**; **in C++, methods can remain `private` and still be overridden in subclasses!**
4. Create a testing subclass overriding the methods and verify it builds cleanly in your test harness.

### Principle: Override the Smallest Existing Method Set in a Testing Subclass Using the 'Paper View' Mental Model
- **Rule:** Prefer overriding existing methods first (`virtual` in C++, non-`final` + `protected` in Java/C#; C++ allows `private virtual` overrides!), making the smallest production visibility change needed to isolate or sense behavior.
- **Rationale:** Delivers instant Object-Seam testing with 1-word production edits (e.g., `private` -> `protected`) and zero caller impact.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Calls `Subclass and Override Method` THE core OO dependency-breaking technique, walks through Java `MessageForwarder.createForwardMessage` / `TestingMessageForwarder`, introduces the 'Paper View' (`Account` / `TestingAccount`, Fig. 25.6), advises overriding existing methods first, and details exact C++/Java/.NET overridability & visibility rules in 4 steps (pp. 401–403).

**What we infer:**
- Be careful not to override the very method whose logic you are trying to test—the top sheet must cover ONLY the awkward dependency or sensing hook!

*Code reproduces Feathers' `MessageForwarder` / `TestingMessageForwarder` from pp. 401–402.*

### Worked Example (Created): Overriding `createForwardMessage` in `TestingMessageForwarder` (pp. 401–402)
- **Scenario:** `MessageForwarder` calls `private Message createForwardMessage(Session, Message)` which constructs a JavaMail `MimeMessage` requiring a live `Session`.
- **Implementation:** Change `private` to `protected` on `createForwardMessage`, subclass as `TestingMessageForwarder`, and return `new FakeMessage(message)`.

```text
class TestingMessageForwarder extends MessageForwarder {
    protected Message createForwardMessage(Session session, Message message) {
        return new FakeMessage(message);
    }
}
```

- **Outcome:** Tests `MessageForwarder` routing logic with a single keyword change (`private` -> `protected`) in production code.

### How to Apply
1. Look for the smallest EXISTING method(s) isolating the bad dependency or sensing point.
2. Make overridable (`virtual` in C++, non-`final` in Java, `virtual` in C#) and visible (`protected` in Java/C#; `private virtual` still works in C++!).
3. Create `Testing<Class>` overriding those methods and verify your test asserts on the real uncovered production logic.
- **Where to use:** First-line OO technique whenever the class compiles/instantiates in tests and a method call causes unwanted side effects or hides state.
- **When NOT to use:** Won't work inside C++ constructors (use `Extract and Override Getter` or `Supersede Instance Variable`), on `final`/`sealed` classes, or when headers break compilation (`Push Down Dependency`).
- **Verification:** Production code changes are minimal (`protected`/`virtual`), and `Testing<Class>` exercises real uncovered methods without invoking real side effects.

### Trade-Offs & Common Mistakes
- **Override an existing slightly larger method vs. extract a tiny new method before tests exist?** Overriding an existing method avoids manual extraction risk before tests exist; extract finer seams afterward only if you need to test code inside that larger method.
- [Anti-pattern] Nulling out a method that actually computes the behavior your test claims to verify (testing nothing but your own fake!).
- [Anti-pattern] Assuming C++ requires changing `private` to `protected` to override a `virtual` method (C++ permits overriding `private virtual` methods cleanly).

### Links
- [relates-to] **legacy-code/test-code-in-the-way**: Connects directly to Chapter 18's `Testing*` naming convention (`TestingCheckingAccount`, `TestingAccount`) for testing subclasses.

- **Search terms:** Subclass and Override Method core OO technique MessageForwarder createForwardMessage TestingMessageForwarder Paper View Figure 25.6 Account TestingAccount logDeposit C++ private virtual Java protected C# Overridable 4 steps

---

## §25.22 · Technique 22: Supersede Instance Variable (C++ Constructor Virtual-Call Trap `Pager`/`A`/`B` & `BlendingPen::supersedeParameter`) (pp. 404–407)

> **Plain idea:** Explains WHY C++ forbids virtual calls in constructors (`Pager()` calling `formConnection()` still sends a flirty page `'5551212'` even from `TestingPager`, because `A()` runs before `B()` initializes `C *c`!). When a C++ constructor BOTH creates AND uses a member (`BlendingPen()` creating `m_param` via `ParameterFactory` and configuring it)—so `Extract and Override Getter (352)` won't work and `Parameterize Constructor (379)` is too tangled—add a deliberately rare-named method **`supersedeParameter(Parameter*)`** (`delete m_param; m_param = newParameter;`)! Why the fancy prefix **`supersede`**? Because it is uncommon enough that a quick search immediately confirms nobody abuses it in production!

**Why C++ Prohibits Virtual Calls in Constructors (`Pager` & `A`/`B`/`C`, pp. 404–406):** Calling virtual `formConnection()` inside `Pager::Pager()` ignores `TestingPager::formConnection()` during construction (accidentally paging `'5551212'`!). C++ enforces this for safety: in `class B : public A { C *c; B() { c = new C; } virtual void someMethod() { c->doSomething(); } }`, `A()` executes BEFORE `B()`, so dispatching `A()`'s call to `B::someMethod()` would dereference uninitialized `c`! (Java permits overridden calls from constructors, yet Feathers explicitly warns: *'I don't recommend doing it in production code.'*)

**When to Use `Supersede Instance Variable` (`BlendingPen`, pp. 406–407):** If the collaborator is NOT used in the constructor -> use `Extract and Override Getter (352)`. If it IS used in the C++ constructor (`BlendingPen()` creates `m_param = ParameterFactory::createParameter(...)` and calls `m_param->addChoice(...)`) and `Parameterize Constructor (379)` is too awkward due to tangled logic -> add `void BlendingPen::supersedeParameter(Parameter *newParameter) { delete m_param; m_param = newParameter; }` to swap in a sensing object AFTER construction and BEFORE exercising target methods! (In Java/C#, prefer `Extract and Override Factory Method (350)`.)
**Why avoid general setters & why `supersede` prefix (p. 407):** General setters let objects mutate identity mid-lifetime, making code history-dependent; choosing the uncommon word **`supersede`** lets you grep the repo in seconds to verify production never calls it!

**Exact 3 Steps (p. 407):**
1. Identify the instance variable to supersede.
2. Create a method named `supersedeXXX`, where `XXX` is the variable name.
3. Destroy the previous instance safely (`delete m_param;`) and set the new value—verifying no OTHER references inside the class point to the old object (update them too if they exist!).

### Principle: When C++ Constructors Both Create and Use a Member, Swap It Post-Construction via an Auditable `supersede*` Method
- **Rule:** Add a distinctively named `supersedeXXX` method that destroys the old member cleanly and checks for alias references, using the rare `supersede` prefix so production misuse stays easy to audit.
- **Rationale:** Works around C++'s constructor virtual-dispatch rule without invasive static setters on global factories.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Explains C++ virtual-in-constructor safety using `Pager`/`TestingPager` (`'5551212'`) and `A`/`B`/`C`, walks through `BlendingPen::supersedeParameter`, warns against general setters, explains why the fancy `supersede` prefix makes grepping easy, and lists exact 3 steps including alias-reference check (pp. 404–407).

**What we infer:**
- Note that `Supersede Instance Variable` requires the constructor itself to run harmlessly in the test harness; if the constructor triggers hardware/network directly (like `Pager`), you must break that constructor call via `Parameterize Constructor` or `Link Substitution` instead.

*Code reproduces Feathers' C++ `BlendingPen::supersedeParameter` from p. 406.*

### Worked Example (Created): Replacing `BlendingPen::m_param` Post-Construction via `supersedeParameter` (p. 406)
- **Scenario:** C++ `BlendingPen()` creates `m_param` via `ParameterFactory` AND calls `addChoice(...)` on it inside the constructor, blocking `Extract and Override Getter`.
- **Implementation:** Add `void supersedeParameter(Parameter *newParameter) { delete m_param; m_param = newParameter; }` so tests swap in a sensing fake right after constructing `BlendingPen`.

```text
void BlendingPen::supersedeParameter(Parameter *newParameter) {
    delete m_param;
    m_param = newParameter; // Verify no other aliases inside BlendingPen still point to old m_param!
}
```

- **Outcome:** Injects a sensing `Parameter` in C++ without rewriting a tangled constructor or adding invasive static setters on `ParameterFactory`.

### How to Apply
1. Confirm you're in C++ (or a language disallowing virtual constructor overrides), `Parameterize Constructor` is too tangled, and the constructor uses the member harmlessly.
2. Add `supersedeXXX(Type *newVal)` that safely deletes the old instance and assigns the new one.
3. Check every member of the class for dangling alias references to the superseded object, and periodically grep for `supersede` to confirm zero production usage.
- **Where to use:** C++ classes whose tangled constructors create and initialize a member that tests need to swap for sensing.
- **When NOT to use:** In Java/C#, prefer `Extract and Override Factory Method (350)`; if the member isn't used in the C++ constructor, prefer `Extract and Override Getter (352)`.
- **Verification:** No memory leaks on `delete`, zero dangling internal aliases, and grep confirms `supersede*` is called exclusively from tests.

### Trade-Offs & Common Mistakes
- **`Supersede Instance Variable` vs. `Introduce Static Setter` on `ParameterFactory`?** Supersede Instance Variable touches only `BlendingPen` with zero global test-state side effects; Static Setter on `ParameterFactory` is far more invasive across unrelated tests.
- [Anti-pattern] Naming the method `setParameter` like an ordinary setter so production developers start mutating core collaborators mid-lifetime.
- [Anti-pattern] Leaving another internal pointer/reference still pointing to the deleted `m_param` (use-after-free bug!).

### Links
- [relates-to] **legacy-code/class-into-test-harness**: Directly answers Chapter 9's C++ Hidden Dependency constructor trap when virtual factory methods cannot fire.

- **Search terms:** Supersede Instance Variable C++ virtual constructor Pager TestingPager 5551212 A B C BlendingPen ParameterFactory supersedeParameter delete m_param fancy prefix alias references 3 steps

---

## §25.23 · Technique 23: Template Redefinition (C++ `AsyncReceptionPortImpl<SOCKET>` + `typedef` Aliasing & Header-Bloat Caveat) (pp. 408–411)

> **Plain idea:** In languages with generics/templates + type aliasing (especially C++), turn a class owning a hard-to-fake concrete member (`CSocket m_socket;` inside `AsyncReceptionPort`) into a renamed template `template<typename SOCKET> class AsyncReceptionPortImpl`, add **`typedef AsyncReceptionPortImpl<CSocket> AsyncReceptionPort;`** so **zero existing callers change**, and instantiate `AsyncReceptionPortImpl<FakeSocket>` in tests! **Primary C++ Disadvantage:** moving method bodies from `.cpp` up into `.h` headers **increases compile-time dependencies** (recompiling every user on any change)—so Feathers biases toward inheritance seams EXCEPT when the target code is **already templatized** (`CollaborationManager<ArcContact>` -> `CollaborationManager<ArcContactManager>`).

**C++ `AsyncReceptionPort` + `typedef` Magic (pp. 408–410):** `AsyncReceptionPort::Run()` calls `m_socket.receive(...)` on value member `CSocket m_socket;`. Templatizing the class as `template<typename SOCKET> class AsyncReceptionPortImpl`, moving `Run()` into the header, and declaring `typedef AsyncReceptionPortImpl<CSocket> AsyncReceptionPort;` preserves 100% of production call sites unchanged! Tests simply define `class FakeSocket { public: void receive(char*, int); };` (no shared base class required!) and instantiate `AsyncReceptionPortImpl<FakeSocket> port;`. (In languages with generics but no `typedef`, use `Lean on the Compiler (315)` to update references.)

**Disadvantages & Sweet Spot (p. 410):** (1) **Primary C++ downside:** moving implementation code from `.cpp` into `.h` headers increases build coupling and forces recompiling all template users on every edit. (2) Trying to use templates solely to replace methods (not data) is messy (last resort only). (3) **Sweet Spot (`CollaborationManager`, p. 410):** When code is **ALREADY a template** (`template<typename ArcContact> class CollaborationManager { ContactManager<ArcContact> m_contactManager; };`), `Extract Interface` is awkward—re-parameterizing directly (`template<typename ArcContactManager> class CollaborationManager { ArcContactManager m_contactManager; };`) shines!

**Exact 5 Steps (p. 411):**
1. Identify the features to replace in the class under test.
2. Turn the class into a template parameterized by the types to replace, copying method bodies up into the header.
3. Give the template a new name (mechanical convention: suffix **`Impl`**, e.g., `AsyncReceptionPortImpl`).
4. Add a `typedef` right after the template binding the original arguments to the original class name (`typedef AsyncReceptionPortImpl<CSocket> AsyncReceptionPort;`).
5. Include the header in the test file and instantiate the template with fake types (`AsyncReceptionPortImpl<FakeSocket>`).

### Principle: Use Template Parameterization + `typedef` Aliasing for Value-Embedded or Already-Templatized C++ Dependencies
- **Rule:** Prefer inheritance seams by default in C++ to avoid header bloat; use `Template Redefinition` with `*Impl` + `typedef` when dependencies live inside existing templates or non-polymorphic value members.
- **Rationale:** Enables duck-typed compile-time fakes (`FakeSocket`) with zero caller edits via `typedef` and zero runtime virtual overhead.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks through C++ `AsyncReceptionPort` -> `AsyncReceptionPortImpl<SOCKET>` + `typedef AsyncReceptionPortImpl<CSocket> AsyncReceptionPort` + `FakeSocket`, warns about `.cpp` -> `.h` compile-time dependency bloat, highlights already-templatized `CollaborationManager<ArcContactManager>`, and lists exact 5 steps (pp. 408–411).

**What we infer:**
- Notice that `FakeSocket` only needs to implement the exact methods actually called by `Run()` (`receive`)—C++ template instantiation checks duck-typed signatures lazily!

*Code reproduces Feathers' C++ `AsyncReceptionPortImpl<SOCKET>` + `typedef` from p. 409.*

### Worked Example (Created): Zero-Caller-Change C++ `AsyncReceptionPortImpl<SOCKET>` + `typedef` (p. 409)
- **Scenario:** `AsyncReceptionPort` embeds `CSocket m_socket;` by value and calls `m_socket.receive(...)` inside `Run()`.
- **Implementation:** Templatize as `AsyncReceptionPortImpl<SOCKET>`, alias back via `typedef AsyncReceptionPortImpl<CSocket> AsyncReceptionPort;`, and test `AsyncReceptionPortImpl<FakeSocket>`.

```text
template<typename SOCKET> class AsyncReceptionPortImpl {
    SOCKET m_socket; Packet m_packet; int m_segmentSize;
public: AsyncReceptionPortImpl(); void Run() { /* calls m_socket.receive(...) */ }
};
typedef AsyncReceptionPortImpl<CSocket> AsyncReceptionPort;
// In test: AsyncReceptionPortImpl<FakeSocket> port;
```

- **Outcome:** Replaces non-polymorphic value-embedded `CSocket` in tests without changing a single production caller or touching `CSocket`.

### How to Apply
1. Check if inheritance-based seams work first (to avoid header recompilation penalties).
2. Execute Steps 1–4: templatize with `Impl` suffix -> move method bodies to header -> restore original class name via `typedef`.
3. In tests, define a minimal duck-typed fake (`FakeSocket`) implementing only the methods exercised and instantiate `ClassImpl<Fake>`.
- **Where to use:** C++ classes already written as templates (`CollaborationManager`) or holding non-virtual, value-embedded third-party members (`CSocket`).
- **When NOT to use:** Avoid on huge heavily-included C++ classes where moving `.cpp` into `.h` would wreck build times (Ch. 7).
- **Verification:** `typedef` compiles all existing callers untouched and `AsyncReceptionPortImpl<FakeSocket>` runs headlessly.

### Trade-Offs & Common Mistakes
- **`Template Redefinition` vs. inheritance-based `Extract Interface`?** Template Redefinition needs zero virtual dispatch or edits to `CSocket` and preserves callers via `typedef`, yet shifts `.cpp` code into `.h` headers (slower rebuilds); inheritance preserves `.cpp` compilation firewalls.
- [Anti-pattern] Templatizing a massive C++ class with 80 callers solely to replace one method call when `Subclass and Override Method` would keep `.cpp` out of headers.
- [Anti-pattern] Introducing a dummy random template parameter just to swap a method body when inheritance works cleanly.

### Links
- [contrasts-with] **legacy-code/takes-forever-build-dependencies**: Explicitly highlights Chapter 7's C++ build-dependency trade-off: moving `.cpp` bodies into `.h` templates increases header recompilation cascades.

- **Search terms:** Template Redefinition C++ AsyncReceptionPort AsyncReceptionPortImpl SOCKET CSocket FakeSocket typedef header bloat CollaborationManager ArcContactManager 5 steps

---

## §25.24 · Technique 24: Text Redefinition (Ruby Open-Class Method Replacement on `Account` & C/C++ Preprocessor Seam Cross-Ref) (pp. 412–413)

> **Plain idea:** In dynamic interpreted languages like **Ruby**, every line is an executable statement—so `class Account` in `AccountTest.rb` **reopens** the existing `Account` class and replaces **ONLY the single `report_deposit(value)` method** on the fly (leaving `deposit` and `withdraw` intact!), with zero edits to `Account.rb`! **Critical Downside:** in Ruby, the redefined method **replaces the old one until the entire test program ends**, which can silently break subsequent tests that expected the original method! Note: C and C++ achieve a compile-time version of Text Redefinition via the **Preprocessing Seam (Ch. 4, p. 33)**.

**Ruby Open-Class Mechanism (`Account.rb` / `AccountTest.rb`, p. 412):** `Account.rb` defines `report_deposit`, `deposit`, and `withdraw`. Inside `AccountTest.rb`, after `require "Account"`, writing `class Account; def report_deposit(value); end; end` does NOT replace the entire `Account` class—because Ruby interprets every line as an executable statement, `class Account` **reopens** `Account` and `def report_deposit` silently overwrites ONLY `report_deposit`, leaving `deposit` and `withdraw` completely intact!

**Critical Downside & C/C++ Equivalent (p. 413):**
- **Process-wide persistence trap (p. 413):** The redefined Ruby method replaces the original **until the program ends**—if an earlier test redefines `report_deposit`, later tests in the same run silently execute the overridden stub unless you restore or isolate it!
- **C/C++ Equivalent (p. 413):** Text Redefinition is also possible in C/C++ via preprocessor `#define` / `#include` macros (cross-referencing **Preprocessing Seam, Ch. 4, p. 33**).

**Exact 3 Steps (Ruby, p. 413):**
1. Identify a class with method definitions you want to replace.
2. Add a `require` clause loading the module containing that class at the top of the test source file.
3. Provide alternative method definitions (reopening the class) at the top of the test source file for each method to replace.

### Principle: Reopen Dynamic Classes (or Use Preprocessor Macros in C/C++) to Swap Single Methods—Guarding Against Process-Wide Pollution
- **Rule:** In Ruby/dynamic languages, require the target class and redefine only the offending method inside the test file, keeping strict awareness that the override persists for the remainder of the test process.
- **Rationale:** Breaks dependencies in dynamic languages with zero production edits, while alerting teams to process-lifetime monkey-patching leaks.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstrates Ruby `Account.rb` / `AccountTest.rb` (`RUNIT::TestCase`, reopening `class Account` to replace only `report_deposit`), warns the override persists until program end, notes C/C++ Preprocessing Seam (p. 33) equivalent, and lists exact 3 steps (pp. 412–413).

**What we infer:**
- In modern Ruby/Python/JS test suites, always pair open-class / monkey-patch overrides with `tearDown` restoration (or scoped stubbing frameworks) to prevent the exact process-wide leak Feathers warns about.

*Code reproduces Feathers' Ruby `Account.rb` / `AccountTest.rb` from p. 412.*

### Worked Example (Created): Ruby Open-Class `Account.report_deposit` Redefinition in `AccountTest.rb` (p. 412)
- **Scenario:** `Account#deposit` calls `report_deposit(value)` which triggers unwanted external reporting during unit tests.
- **Implementation:** In `AccountTest.rb`, `require "Account"` and reopen `class Account` defining an empty `def report_deposit(value); end` before `class AccountTest < RUNIT::TestCase`.

```text
# AccountTest.rb
require "runit/testcase"
require "Account"
class Account
  def report_deposit(value)
  end  # Replaces ONLY report_deposit; deposit & withdraw remain intact (persists until program ends!)
end
class AccountTest < RUNIT::TestCase; ... end
```

- **Outcome:** Tests `Account#deposit` and `Account#withdraw` cleanly with zero changes to `Account.rb`.

### How to Apply
1. Identify the single method blocking testing in an interpreted language (Ruby, Python, JS) or via C/C++ preprocessor.
2. Load the production module (`require`) and reopen the class to redefine ONLY the offending method in the test file.
3. Isolate or restore the original method after tests run so later test suites in the same process aren't surprised by the override.
- **Where to use:** Ruby/dynamic-language legacy scripts or C/C++ preprocessor macro seams where production edits are temporarily blocked.
- **When NOT to use:** Avoid leaving un-restored global monkey patches across large multi-file test runs (causes baffling order-dependent failures).
- **Verification:** Target tests pass without invoking `report_deposit`, and tests targeting real `report_deposit` run unaffected in isolation or after restoration.

### Trade-Offs & Common Mistakes
- **Ruby `Text Redefinition` vs. dependency injection / subclassing?** Text Redefinition requires zero production edits and takes 3 lines, yet mutates the class globally for the entire process; subclassing or injection stays strictly local to each test.
- [Anti-pattern] Redefining a Ruby method at the top of one test file and forgetting it stays replaced when a later test file tries to test the real method.
- [Anti-pattern] Thinking `class Account; def report_deposit; end; end` replaces the whole `Account` class (in Ruby it only reopens and patches that single method).

### Links
- [relates-to] **legacy-code/the-seam-model**: Explicitly cross-references Chapter 4's Preprocessing Seam (p. 33) as the C/C++ counterpart to Ruby's Text Redefinition.

- **Search terms:** Text Redefinition Ruby Account.rb AccountTest.rb report_deposit open class executable statements persists until program ends RUNIT TestCase C C++ Preprocessing Seam 3 steps

---

## All 6 Inspected Figures (Original Redraws)

### Figure 25.1 (p. 334, PDF 357) — GDIBrush After Break Out Method Object (+ PointRenderer Interface)
- **What it shows:** UML diagram of `«interface» PointRenderer (+ drawPoint(x, y, color))`, `GDIBrush` implementing `PointRenderer` and instantiating `Renderer`, and `Renderer` holding `PointRenderer*` plus the 3 `draw()` arguments.
- **How to read:** Follow the blue arrow from `GDIBrush` -> `Renderer` -> `PointRenderer` and green dashed realization from `GDIBrush` -> `PointRenderer`: `Renderer` never depends on concrete `GDIBrush`.
- **Key insight:** Even though `GDIBrush` implementing `PointRenderer` solely for `Renderer` looks odd temporarily, it unlocks instant unit testing of `Renderer::draw()` without GDI.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-25-1.svg

```text
        <<interface>> PointRenderer (+drawPoint)
                ^                         ^
                : (implements)            | (uses)
  [GDIBrush: +draw(), +drawPoint()] ---> [Renderer: +Renderer(PointRenderer*,...), +draw()]
```

### Figure 25.2 (p. 359, PDF 382) — ModelNode with Concrete Superclass Node and Subclass LinkageNode
- **What it shows:** Three-level concrete Java inheritance hierarchy: `Node` <-- `ModelNode (+ addExteriorNode(Node), + addInteriorNode(Node), + colorize())` <-- `LinkageNode`.
- **How to read:** Read bottom-to-top along inheritance arrows: `ModelNode` sits in the middle using protected methods from `Node` and supplying methods to `LinkageNode`.
- **Key insight:** Because all three classes are concrete, applying `Extract Implementer` to `ModelNode` requires careful multi-step restructuring (Figs. 25.3–25.4).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-25-2.svg

```text
  [Node] <--- [ModelNode: +addExteriorNode, +addInteriorNode, +colorize] <--- [LinkageNode]
```

### Figure 25.3 (p. 360, PDF 383) — After Extract Implementer on Node
- **What it shows:** Intermediate UML state where `Node` became `«interface» Node`, `ProductionNode` implements `Node`, and `ModelNode` now inherits `ProductionNode` (with `LinkageNode` still below `ModelNode`).
- **How to read:** Notice `ModelNode`'s superclass shifted from `Node` to `ProductionNode` so `ModelNode` retains access to concrete protected methods.
- **Key insight:** Converting the concrete parent first preserves protected-method inheritance before splitting the middle class.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-25-3.svg

```text
  <<interface>> Node <-.- [ProductionNode] <--- [ModelNode] <--- [LinkageNode]
```

### Figure 25.4 (p. 361, PDF 384) — Extract Implementer on ModelNode (Parallel Hierarchies)
- **What it shows:** Final parallel hierarchies: interface side `«interface» ModelNode extends «interface» Node`; concrete side `ProductionNode` <-- `ProductionModelNode implements ModelNode` <-- `LinkageNode`.
- **How to read:** Compare the green interface column on the left against the concrete `Production*` column on the right: full hierarchy duplication resulted.
- **Key insight:** When a class sits inside a concrete hierarchy like this, `Extract Interface (362)` with new names is usually far simpler and more direct than `Extract Implementer`!
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-25-4.svg

```text
  <<interface>> Node <-.- [ProductionNode]
          ^                      ^
  <<interface>> ModelNode <-.- [ProductionModelNode] <--- [LinkageNode]
```

### Figure 25.5 (p. 363, PDF 386) — PaydayTransaction Depending on TransactionLog
- **What it shows:** UML `* -> 1` association from `PaydayTransaction (+ PaydayTransaction(PayrollDatabase, TransactionLog), + run())` to `TransactionLog (+ saveTransaction(Transaction), + recordError(int))`.
- **How to read:** Note `TransactionLog` exposes two public methods (`saveTransaction` and `recordError`), yet `PaydayTransaction.run()` only calls `saveTransaction`.
- **Key insight:** Leaning on the compiler during `Extract Interface` (`TransactionRecorder`) pulls in ONLY `saveTransaction`, skipping unused `recordError` cleanly.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-25-5.svg

```text
  [PaydayTransaction: +PaydayTransaction(db, log), +run()]  * ---> 1  [TransactionLog: +saveTransaction(), +recordError()]
```

### Figure 25.6 (p. 403, PDF 426) — The 'Paper View' — TestingAccount Superimposed on Account
- **What it shows:** Two overlapping translucent code sheets: bottom production sheet `Account { deposit(int) { balance += value; logDeposit(...); } }` partially covered by top test sheet `TestingAccount extends Account { protected void logDeposit(...) {} }`.
- **How to read:** Everything visible through the top sheet (`deposit`) executes production logic; everything covered by the top sheet (`logDeposit`) executes the test override.
- **Key insight:** Feathers' signature visual model for `Subclass and Override Method`: substitute only the exact slice blocking tests while exercising the surrounding production code.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-25-6.svg

```text
  [Bottom Sheet: Account { deposit() -> balance += value; logDeposit(); }]
       [Top Translucent Sheet: TestingAccount extends Account { protected logDeposit() {} }]
```
