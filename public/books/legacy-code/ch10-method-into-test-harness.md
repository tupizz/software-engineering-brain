# WELC Chapter 10: I Can't Run This Method in a Test Harness

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 137–150 (PDF 160–173)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch10-method-into-test-harness
- **Ledger Coverage:** 5 extracted, 0 merged, 0 skipped (5/5 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Instantiating a class is only half the battle; running a specific method under test can still be blocked by private accessibility, unconstructible sealed/final parameters, dangerous side effects, or undetectable void outputs. Rather than sneaking around encapsulation with reflection (which hides rotting design), expose private logic safely via public methods, protected testing subclasses, or extracted classes; wrap sealed/final library types with Adapt Parameter and Skin and Wrap the API; and separate GUI side effects from business commands using conservative Extract Method + Command/Query Separation before splitting collaborators.

## §10.1 · The 4 Method-Testing Obstacles & The Case of the Hidden (Private) Method (`CCAImage`, `protected` + C++ `using`, and Why Reflection Is a Cheat) (pp. 137–141)

> **Plain idea:** Sometimes you can test a method without instantiating its host class (`Expose Static Method` or `Break Out Method Object`), yet four recurring barriers block method testing: access modifiers, hard parameters, bad side effects, and hidden sensing points. For a private method, first test through a public caller; if you truly must test it directly, make it public—and if making it public feels dangerous, that's proof the class has too many responsibilities (split it into a helper class, or temporarily widen `private` -> `protected` + `TestingCCAImage` / C++ `using`). Avoid keeping reflection-based private-access tests because hiding design pain delays the bill until cleanup becomes impossibly expensive.

**Bypassing Instantiation & The 4 Method Obstacles (p. 137):** Before wrestling with constructors, check two shortcuts: if the method touches little instance data, use **`Expose Static Method` (345)**; if long and complex, use **`Break Out Method Object` (330)**. Once instantiated, four obstacles recur: (1) method isn't accessible (`private` or scope restrictions); (2) parameters are hard to construct; (3) bad side effects (modifying a DB, launching a cruise missile); (4) needing to sense through an internal collaborator.

**Testing Private Methods: Public Caller First, Then Expose or Extract (pp. 138–139):** Always ask first: **can we test through a public method?** Testing via public methods avoids accessibility workarounds AND guarantees you test the private helper *as the codebase actually uses it* (preventing wasted effort over-generalizing dubious legacy helpers). When a private method is buried deep or painful to test publicly, Feathers' direct answer is: **make it public!** Why would making it public bother you? Two reasons: (1) it's merely a utility clients don't care about (minor—forgivable, or move to another class); (2) **clients calling it could corrupt state needed by other methods** (serious—remedy: **move those private methods to a new class where they are public**, and let the original class hold an internal instance). Feathers states bluntly (p. 139): **'Good design is testable, and design that isn't testable is bad.'**

**Pragmatic C++ Bridge — `CCAImage::setSnapRegion` (`protected` + `using`, pp. 139–140):** In a security-camera system, C++ `CCAImage::snap()` drives a low-level C camera API and calls `private: void setSnapRegion(int x, int y, int dx, int dy);` dynamically based on subject motion. Making `setSnapRegion` public could let production callers break camera tracking, yet release-cycle deadlines may forbid splitting `CCAImage` right now (Ch. 20). Feathers' pragmatic trade: change `private` to `protected`, then subclass `class TestingCCAImage : public CCAImage` exposing `setSnapRegion` either via manual delegation OR modern C++ **`public: using CCAImage::setSnapRegion;`**—accepting a tiny encapsulation widening now as a reminder to split responsibilities on the next visit.

**Sidebar — Subverting Access Protection (p. 141):** Newer OO runtimes (Java/C#) let reflection and special permissions bypass `private` at runtime. Feathers warns this is **'a bit of a cheat'**: fine temporarily while breaking dependencies, **but NEVER keep reflection-based private-access tests permanently**. That subterfuge prevents the team from feeling how tangled the codebase has become—**'the pain that we feel working in a legacy code base can be an incredible impetus to change'**—and delaying the root-cause fix lets remediation costs spiral until they are ridiculous.

### Principle: Test Private Logic Through Public Methods First; If Forced Direct, Extract a Class or Widen to `protected` — Never Hide Design Pain Behind Reflection
- **Rule:** Follow the escalation ladder for private methods: (1) test via public caller -> (2) make public or move to a new internal helper class -> (3) widen to `protected` + testing subclass (`using` in C++) under deadline; do not retain reflection hacks in permanent test suites.
- **Rationale:** Inability to test private methods cleanly is a diagnostic signal of bloated responsibilities; permanent reflection workarounds mute that signal and accelerate architectural rot.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Lists `Expose Static Method` (345), `Break Out Method Object` (330), and the 4 method-testing obstacles (p. 137).
- Gives the public-first rule, the two reasons making a private method public bothers developers, and the aphorism 'Good design is testable, and design that isn't testable is bad' (pp. 138–139).
- Walks through C++ `CCAImage::setSnapRegion` -> `protected` + `TestingCCAImage` with `using CCAImage::setSnapRegion;` (pp. 139–140).
- Presents the 'Subverting Access Protection' sidebar warning against keeping reflection-based private-access tests around (p. 141).

**What we infer:**
- Using C++ `using Base::method;` in a testing subclass avoids brittle signature duplication if overloaded `setSnapRegion` methods exist.

*The code below reproduces Feathers' exact C++ `CCAImage` / `TestingCCAImage` `using` declaration from p. 140.*

### Worked Example (Created): Exposing Private `CCAImage::setSnapRegion` via `protected` + C++ `using` Declaration (pp. 139–140)
- **Scenario:** A camera API change requires modifying `private: void setSnapRegion(int x, int y, int dx, int dy)` on `CCAImage`, which cannot safely be public or fully split before release.
- **Implementation:** Widen `setSnapRegion` from `private` to `protected` in `CCAImage`, then subclass `TestingCCAImage` with `public: using CCAImage::setSnapRegion;` to test directly without exposing it on production `CCAImage`.

```text
class CCAImage {
protected:
    void setSnapRegion(int x, int y, int dx, int dy);
public:
    void snap();
};

class TestingCCAImage : public CCAImage {
public:
    using CCAImage::setSnapRegion; // Exposes & delegates automatically in modern C++
};
```

- **Outcome:** Unit tests directly verify `setSnapRegion` changes while keeping production callers insulated and flagging `CCAImage` for future Ch. 20 responsibility extraction.

### How to Apply
1. First check whether you can test the private method cleanly through its calling public method.
2. If you must test it directly, evaluate making it public or moving the private method cluster onto a new internal helper class where it is public.
3. Under tight release pressure, change `private` to `protected` and expose it in a `Testing*` subclass (`using Base::method;` in C++), resisting permanent reflection hacks.
- **Where to use:** Deeply buried private methods in legacy classes that carry too many responsibilities to split immediately.
- **When NOT to use:** Do not bypass `private` via reflection as a permanent testing strategy across your codebase.
- **Verification:** Private behavior is covered by tests without reflection hacks, and any temporary `protected` widening is tracked for future class decomposition.

### Trade-Offs & Common Mistakes
- **Widen `private` -> `protected` + Testing Subclass vs. Reflection Private Access?** `protected` + Testing Subclass is type-safe, refactor-safe, and visibly signals an unfinished Ch. 20 responsibility split; reflection breaks silently on renames and numbs the team to architectural decay.
- [Anti-pattern] Building a test suite full of Java/C# reflection helpers (`setAccessible(true)`) that permanently test private methods and fields.
- [Anti-pattern] Blindly making state-corrupting private methods (`setSnapRegion`) public on a god class instead of extracting a helper class or using a `protected` testing subclass.

### Links
- [extends] **legacy-code/big-class-responsibilities**: Chapter 20 provides the full decomposition playbook explicitly referenced on p. 139 when private methods really belong publicly on a separate class.

- **Search terms:** Hidden Method private method Expose Static Method Break Out Method Object CCAImage setSnapRegion snap protected TestingCCAImage using declaration Subverting Access Protection reflection cheat Good design is testable

---

## §10.2 · The Case of the 'Helpful' Language Feature: Breaking C# `sealed` & Java `final` Library Lock-In via `Adapt Parameter` and `Skin and Wrap the API` (pp. 141–144)

> **Plain idea:** Security keywords like C# `sealed` and Java `final` block both subclassing and instantiation when library classes also lack public constructors (`HttpFileCollection` and `HttpPostedFile` in ASP.NET). Because you cannot edit library source to run `Extract Interface` or `Extract Implementer`, break the dependency in two steps: `Adapt Parameter` using an unsealed base/wrapper (`OurHttpFileCollection : NameObjectCollectionBase`) and `Skin and Wrap the API` (`IHttpPostedFile`, `HttpPostedFileWrapper`, `FakeHttpPostedFile`)—remembering the real mistake was depending directly on third-party library types in the first place.

**The `sealed` / `final` Security Trap (`getKSRStreams`, pp. 141–142):** Language designers add C# `sealed` and Java `final` for legitimate security reasons (stopping malicious subclasses of `String` or `HttpPostedFile`). Yet when C# method `IList getKSRStreams(HttpFileCollection files)` iterates `HttpFileCollection` and inspects `HttpPostedFile` (`FileName`, `ContentLength`, `InputStream`), BOTH .NET library classes have **no public constructors AND are `sealed`**—meaning you cannot instantiate them, cannot subclass them, and cannot apply `Extract Interface` (362) or `Extract Implementer` (356) because you don't own their source code!

**Two-Step Breakout — `Adapt Parameter` (326) + `Skin and Wrap the API` (205) (pp. 142–143):** Step 1 notices `getKSRStreams` only iterates `HttpFileCollection` and that `HttpFileCollection` inherits from an **unsealed abstract superclass `NameObjectCollectionBase`**. Applying **`Adapt Parameter` (326)** + `Lean on the Compiler` (315), we subclass `OurHttpFileCollection : NameObjectCollectionBase` and change the parameter type. Step 2 isolates `HttpPostedFile` via **`Skin and Wrap the API` (205)**: define interface `IHttpPostedFile` with only the needed properties (`FileName`, `ContentLength`, `InputStream`), create thin production `HttpPostedFileWrapper : IHttpPostedFile` delegating to the real `HttpPostedFile`, and create `FakeHttpPostedFile : IHttpPostedFile` for tests. Production callers pay the minor wrapper loop cost of copying real `HttpPostedFile` entries into wrapped entries inside `OurHttpFileCollection`—'the price of security'.

**Root Accountability (p. 144):** Feathers refuses to blame language designers alone: **'the real fault lies with us. When we depend directly on libraries that are out of our control, we are just asking for trouble.'** Use `sealed` and `final` sparingly in your own classes, and wrap uncontrollable third-party libraries behind thin interfaces you own (cross-referencing Ch. 14 *Dependencies on Libraries Are Killing Me* and Ch. 15 *My Application Is All API Calls*).

### Principle: Wrap Third-Party `sealed`/`final` Library Parameters Behind Interfaces You Own Using `Adapt Parameter` + `Skin and Wrap the API`
- **Rule:** When a third-party `sealed`/`final` class lacks public constructors and blocks testing, change the method to accept an adapted parameter type or thin wrapper interface (`IHttpPostedFile`) backed by a production delegator and an in-memory fake.
- **Rationale:** Owning the parameter seam shields business logic from unmockable vendor APIs and gives you wiggle room for future library upgrades and unit tests.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks through C# `getKSRStreams(HttpFileCollection)` blocked by `sealed` + non-public constructors on `HttpFileCollection` and `HttpPostedFile` (and notes Java `final` equivalence) (pp. 141–142).
- Combines `Adapt Parameter` (`OurHttpFileCollection : NameObjectCollectionBase`) with `Skin and Wrap the API` (`IHttpPostedFile`, `HttpPostedFileWrapper`, `FakeHttpPostedFile`) + `Lean on the Compiler` (pp. 142–143).
- Concludes 'the real fault lies with us' for direct vendor-library coupling, advising sparing use of `sealed`/`final` and wrapping external libraries (p. 144).

**What we infer:**
- Modern web frameworks eventually added abstract base classes (`HttpPostedFileBase` / `IFormFile`) precisely to cure the testability pain Feathers documents here.

*The C# blueprint reproduces Feathers' exact `OurHttpFileCollection` + `IHttpPostedFile` / `HttpPostedFileWrapper` / `FakeHttpPostedFile` refactor from pp. 142–143.*

### Worked Example (Created): Decoupling `getKSRStreams` from Sealed .NET `HttpFileCollection` & `HttpPostedFile` (pp. 142–143)
- **Scenario:** C# `getKSRStreams(HttpFileCollection)` filters uploaded `.ksr`/`.txt` streams but cannot be unit-tested because both `HttpFileCollection` and `HttpPostedFile` are `sealed` with no public constructors.
- **Implementation:** Adapt the collection parameter to `OurHttpFileCollection : NameObjectCollectionBase`, wrap each item behind `IHttpPostedFile` (`HttpPostedFileWrapper` in prod, `FakeHttpPostedFile` in tests), and update `getKSRStreams` using `Lean on the Compiler`.

```text
public interface IHttpPostedFile { string FileName { get; } int ContentLength { get; } Stream InputStream { get; } }
public class HttpPostedFileWrapper : IHttpPostedFile {
    private HttpPostedFile file;
    public HttpPostedFileWrapper(HttpPostedFile file) { this.file = file; }
    public int ContentLength { get { return file.ContentLength; } }
    // FileName, InputStream...
}
public class FakeHttpPostedFile : IHttpPostedFile { /* in-memory ctor & getters */ }
public IList getKSRStreams(OurHttpFileCollection files) { /* iterates IHttpPostedFile */ }
```

- **Outcome:** Stream-filtering rules run completely in-memory without ASP.NET web server hosting.

### How to Apply
1. Check if the `sealed`/`final` third-party type has an unsealed superclass or interface you can adapt to (`Adapt Parameter`).
2. Define a minimal interface exposing ONLY the properties/methods your code actually reads (`Skin and Wrap the API`).
3. Write a thin production wrapper delegating to the real vendor object and a lightweight fake for unit tests, using `Lean on the Compiler` to update call sites safely.
- **Where to use:** Any method accepting unmockable third-party HTTP, framework, OS, or SDK classes marked `sealed`/`final` or lacking public constructors.
- **When NOT to use:** Avoid wrapping simple value types (`String`, `DateTime`) that are trivially constructible and side-effect-free in unit tests.
- **Verification:** Business method runs in-memory against `Fake*` wrappers with zero web container or external SDK runtime required.

### Trade-Offs & Common Mistakes
- **Direct vendor types everywhere vs. thin wrapper translation at the boundary?** Wrapping adds a tiny loop/adapter at the application edge ('the price of security'), yet unlocks fast unit testing and shields core logic from vendor lock-in.
- [Anti-pattern] Spreading `sealed`/`final` third-party framework types (`HttpPostedFile`, `HttpServletRequest`) deep into domain methods instead of wrapping them at the edge.
- [Anti-pattern] Marking your own domain classes `sealed`/`final` reflexively without a concrete security requirement.

### Links
- [extends] **legacy-code/application-all-api-calls**: Chapter 15 details `Skin and Wrap the API` (p. 205) and contrasts it with Responsibility-Based Extraction for API-heavy legacy applications.

- **Search terms:** Helpful Language Feature sealed C# final Java HttpFileCollection HttpPostedFile getKSRStreams NameObjectCollectionBase OurHttpFileCollection Adapt Parameter Skin and Wrap the API IHttpPostedFile HttpPostedFileWrapper FakeHttpPostedFile

---

## §10.3 · The Case of the Undetectable Side Effect: Conservative `Extract Method`, Command/Query Separation (Bertrand Meyer), `Subclass & Override`, and Splitting `AccountDetailFrame` (Figures 10.1–10.2) (pp. 144–150)

> **Plain idea:** Void event handlers like Java AWT `AccountDetailFrame.actionPerformed(ActionEvent)` mix business formatting with modal windows (`new DetailFrame().show()`) and UI widgets (`display.setText(...)`), leaving nowhere to sense results. Use conservative automated `Extract Method` steps to isolate the command logic (`performCommand(String)`) and extract domain-named Command or Query hooks (`setDescription`, `getAccountSymbol`, `setDisplayText` — obeying Bertrand Meyer's Command/Query Separation), then apply `Subclass and Override Method` (`TestingAccountDetailFrame`) to get tests in place safely before splitting out `SymbolSource` and `AccountDetailDisplay` (Figures 10.1–10.2).

**The Void Side-Effect Trap (`AccountDetailFrame`, pp. 144–145):** Objects that don't collaborate are rare; most void methods mutate other objects silently. Java's `AccountDetailFrame extends Frame implements ActionListener, WindowListener` builds GUI widgets, listens for `ActionEvent`, checks `source.equals("project activity")`, creates and shows a `new DetailFrame()`, fetches `detailDisplay.getAccountSymbol()`, appends `": "` + details, and updates `display.setText(accountDescription)`. Calling `actionPerformed` in a test pops up live windows with nowhere to sense the computed string!

**Conservative Automated `Extract Method` Sequence (pp. 145–148):** Leveraging a safe IDE `Extract Method` (415) tool:
1. Extract the body of `actionPerformed` into **`performCommand(String source)`**, immediately breaking dependency on `ActionEvent`.
2. Promote `detailDisplay` to an instance variable `private DetailFrame detailDisplay;`.
3. Extract every chunk touching `detailDisplay` or `display` into **domain-named methods that HIDE display-component names**: `setDescription(String description)`, `getAccountSymbol() : String`, and `setDisplayText(String description)`.

**Sidebar — Command/Query Separation (p. 147):** First formulated by **Bertrand Meyer**: **a method should be either a command OR a query, never both.** A **command** modifies object state and returns no value; a **query** returns a value and does NOT modify object state. Primary purpose: **communication**—callers can invoke any query repeatedly without reading its body to worry about hidden side effects.

**Sensing via `Subclass and Override` & Coarse First Split (`Figures 10.1–10.2`, pp. 148–150):** Subclass `TestingAccountDetailFrame extends AccountDetailFrame` overriding `setDescription` (no-op), `getAccountSymbol` (returns test-controlled `accountSymbol`), and `setDisplayText` (records `displayText` for `assertEquals("SYM: basic account", frame.displayText)`). Feathers stresses **safety first (pp. 149–150)**: even if `setDescription` creating and showing a frame makes you flinch ('what happens if called twice?'), **coarse/ugly extractions are fine to get tests in place safely** because manual edits *between* automated refactorings are the most hazardous part! Once tested, inspecting field usage in `AccountDetailFrame` (Fig. 10.1) reveals two crisp field-method clusters: `detailDisplay` is used ONLY by `getAccountSymbol` & `setDescription`, while `display` is used ONLY by `setDisplayText`. Extracting **`SymbolSource`** and **`AccountDetailDisplay`** (Fig. 10.2, named from `AccountDetailFrame`'s viewpoint so `SymbolSource` can naturally become an interface later) turns GUI side effects into clean injectable seams.

### Principle: Extract Coarse Command/Query Sensing Hooks Safely First, Cover with Subclass & Override, Then Split Collaborators by Field Usage
- **Rule:** Break undetectable void side effects in two stages: (1) use automated Extract Method to isolate business commands and hide UI/IO widgets behind Command/Query hooks tested via Subclass and Override; (2) under tests, split field-coupled clusters into dedicated collaborators (`SymbolSource`, `AccountDetailDisplay`).
- **Rationale:** Safety precedes elegance: automated extractions with imperfect intermediate structure get behavior under test quickly so subsequent class splits happen without guesswork.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks through Java `AccountDetailFrame.actionPerformed` -> `performCommand(String)` -> `setDescription`, `getAccountSymbol`, `setDisplayText` -> `TestingAccountDetailFrame` (pp. 144–149).
- Presents the 'Command/Query Separation' sidebar crediting Bertrand Meyer and explaining why communication is its primary benefit (p. 147).
- Shows field-cluster analysis from Figure 10.1 (`AccountDetailFrame`) to Figure 10.2 (`SymbolSource` + `AccountDetailDisplay`), emphasizing 'Safety first' and warning that manual edits between automated refactorings are the most hazardous part (pp. 149–150).

**What we infer:**
- Naming extracted hooks after domain intent (`SymbolSource`, `getAccountSymbol`) rather than widget mechanics (`DetailFrame`) naturally steers the refactored design toward MVP/hexagonal ports.

*The code reproduces Feathers' exact `TestingAccountDetailFrame` sensing subclass and test from pp. 148–149.*

### Worked Example (Created): Sensing `AccountDetailFrame.performCommand` via `TestingAccountDetailFrame` (pp. 148–149)
- **Scenario:** `AccountDetailFrame.actionPerformed(ActionEvent)` pops up a `DetailFrame` window and writes directly to a `TextField` widget, blocking automated verification.
- **Implementation:** Extract `performCommand(String)`, `setDescription(String)`, `getAccountSymbol()`, and `setDisplayText(String)`, then override the 3 UI hooks in `TestingAccountDetailFrame` to assert `displayText` without opening any GUI window.

```text
public class TestingAccountDetailFrame extends AccountDetailFrame {
    String displayText = "";
    String accountSymbol = "";
    void setDescription(String description) {}
    String getAccountSymbol() { return accountSymbol; }
    void setDisplayText(String text) { displayText = text; }
}

public void testPerformCommand() {
    TestingAccountDetailFrame frame = new TestingAccountDetailFrame();
    frame.accountSymbol = "SYM";
    frame.performCommand("project activity");
    assertEquals("SYM: basic account", frame.displayText);
}
```

- **Outcome:** Command formatting runs headlessly under JUnit and prepares the field-clustered extraction of `SymbolSource` and `AccountDetailDisplay` (Figure 10.2).

### How to Apply
1. Extract the body of the UI/framework callback into a framework-free method (`performCommand(String)`).
2. Extract each UI/IO interaction into a separate Command (void mutator) or Query (side-effect-free getter) named after domain intent rather than widget types.
3. Apply `Subclass and Override Method` to stub inputs and capture outputs in tests—tolerating coarse intermediate code until tests pass.
4. Group extracted methods by which fields they touch (`detailDisplay` vs. `display`) and extract cohesive collaborators (`SymbolSource`, `AccountDetailDisplay`).
- **Where to use:** Void event handlers, GUI frames/controllers, message consumers, or batch runners whose work disappears into side effects.
- **When NOT to use:** Do not hand-edit complex logic between automated `Extract Method` calls without tests—keep manual edits minimal until the sensing test passes.
- **Verification:** Void business logic executes headlessly in <10ms, every extracted hook obeys Command/Query Separation, and collaborators map cleanly to field clusters.

### Trade-Offs & Common Mistakes
- **Coarse automated `Extract Method` (even ugly `setDescription` creating a Frame) vs. hand-refactoring cleanly before tests?** Safety first: automated extractions preserve behavior reliably so tests get green fast; once tests protect the method, cleaning up `setDescription` and splitting `SymbolSource` becomes low-risk.
- [Anti-pattern] Naming extracted sensing hooks after GUI widgets (`setTextFieldText`, `showDetailFrame`) instead of domain roles (`setDisplayText`, `SymbolSource`).
- [Anti-pattern] Mixing state mutation and value return in the same extracted helper, violating Command/Query Separation.

### Links
- [extends] **legacy-code/big-class-responsibilities**: Chapter 20 formalizes the exact field-usage clustering visual inspection introduced in Figures 10.1–10.2 into Feature Sketches.

- **Search terms:** Undetectable Side Effect AccountDetailFrame actionPerformed performCommand DetailFrame TextField Extract Method Command Query Separation Bertrand Meyer TestingAccountDetailFrame setDescription getAccountSymbol setDisplayText SymbolSource AccountDetailDisplay Safety first

---

## All 2 Inspected Figures (Original Redraws)

### Figure 10.1 (p. 149, PDF 172) — AccountDetailFrame (After Separating Command & Sensing Methods)
- **What it shows:** UML class box for `AccountDetailFrame` with fields `- display : TextField` and `- detailDisplay : DetailFrame`, and five methods: `+ performAction(ActionEvent)`, `+ performCommand(String)`, `+ getAccountSymbol() : String`, `+ setDisplayText(String)`, `+ setDescription(String)`.
- **How to read:** Map each method to the field it uses: `getAccountSymbol` and `setDescription` touch ONLY `detailDisplay`, while `setDisplayText` touches ONLY `display`—revealing two clean extractions.
- **Key insight:** Coarse automated method extraction exposes hidden field-method clusters inside a tangled GUI class, turning invisible side effects into obvious class boundaries.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-10-1.svg

```text
+--------------------------------------+
|          AccountDetailFrame          |
+--------------------------------------+
| - display : TextField                |
| - detailDisplay : DetailFrame        |
+--------------------------------------+
| + performAction(ActionEvent)         |
| + performCommand(String)             |
| + getAccountSymbol() : String        |
| + setDisplayText(String)             |
| + setDescription(String)             |
+--------------------------------------+
```

### Figure 10.2 (p. 150, PDF 173) — AccountDetailFrame Crudely Refactored
- **What it shows:** UML diagram where slimmed `AccountDetailFrame` (`+ performAction(ActionEvent)`, `+ performCommand(String)`) delegates to two newly split classes: `SymbolSource` (`- detailDisplay : DetailFrame` | `+ getAccountSymbol() : String`, `+ setDescription(String)`) and `AccountDetailDisplay` (`- display : TextField` | `+ setDisplayText(String)`).
- **How to read:** Follow the two arrows out of `AccountDetailFrame`: the top green path delegates symbol lookup/description to `SymbolSource`, while the bottom orange path delegates text rendering to `AccountDetailDisplay`.
- **Key insight:** Even a crude initial split separates GUI display mechanics from command orchestration and positions `SymbolSource` to evolve cleanly into an interface.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-10-2.svg

```text
                           +---> [SymbolSource: -detailDisplay | +getAccountSymbol, +setDescription]
[AccountDetailFrame] ------|
  +performAction()         +---> [AccountDetailDisplay: -display | +setDisplayText]
  +performCommand()
```
