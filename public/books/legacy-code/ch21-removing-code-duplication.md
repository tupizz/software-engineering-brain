# WELC Chapter 21: I'm Changing the Same Code All Over the Place

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 269–288 (PDF 292–311)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch21-removing-code-duplication
- **Verification:** 9/10 (undefined) · Ledger 6/6 extracted

> **Plain-language summary:** Duplication forces repetitive, error-prone edits across a legacy codebase—yet removing it does NOT require a grand reengineering project. Working incrementally under tests on two Java wire-protocol commands (`AddEmployeeCmd` and `LoginCommand`, Figs. 21.1–21.5), Feathers demonstrates how removing tiny pieces of duplication first (`writeField`), extracting differences (`writeBody`, `getCommandChar`, `getBodySize`, `getFieldSize`), and generalizing via a `fields` `List` distills an emergent design with **orthogonality** ('a big box with one knob per behavior') that naturally obeys Bertrand Meyer's **Open/Closed Principle** (adding `AggregateCommand` by pure subclassing).

## §21.1 · Small-Step Duplication Removal (`AddEmployeeCmd` & `LoginCommand` -> `Command`, Figs. 21.1–21.5), Deciding Where to Start & Extracting Differences (pp. 269–283)

> **Plain idea:** Don't over-think the final class hierarchy up front—ensure tests exist, then remove tiny pieces of duplication first because small cleanups expose larger patterns. Starting from `AddEmployeeCmd` and `LoginCommand` (Fig. 21.1), extract `writeField`, pull it up to `Command` (Fig. 21.2), extract differences (`writeBody`, `getCommandChar`, `getBodySize`, `getFieldSize`, Figs. 21.3–21.4) so identical methods collapse into `Command`, and generalize via `protected List fields` until all duplication vanishes (Fig. 21.5).

**Duplication in Legacy Code & The Java Networking Example (Figure 21.1, pp. 269–272):** Removing duplication does NOT require reengineering or re-architecting; you squeeze it out in small chunks during normal work (as long as teammates aren't adding duplication behind your back—'steps short of physical violence'). Feathers inspects two Java command classes sending binary packets to a server: `AddEmployeeCmd` (fields `name`, `address`, `city`, `state`, `yearlySalary`; `commandChar = {0x02}`) and `LoginCommand` (`userName`, `passwd`; `commandChar = {0x01}`). Both duplicate static constants `header = {(byte)0xde, (byte)0xad}`, `footer = {(byte)0xbe, (byte)0xef}`, `SIZE_LENGTH = 1`, `CMD_BYTE_LENGTH = 1`, null-terminated field writes (`outputStream.write(x.getBytes()); outputStream.write(0x00);`), and `getSize()`. Prerequisite: **have tests in place** and run them after each small step.

**Sidebar — Deciding Where to Start (`c()` -> `aa/bb` vs. `ab/ab`, p. 273):** When stepping back feels like over-thinking, start small. Given `void c() { a(); a(); b(); a(); b(); b(); }`, you could group it as `void c() { aa(); b(); a(); bb(); }` OR `void c() { a(); ab(); ab(); b(); }`. Structurally both beat the original and neither is final—choose by **which grouping yields the more meaningful name in context**, and always **start with tiny pieces of duplication** because removing them makes larger duplication obvious.

**Step-by-Step Collapse Into `Command` (Figures 21.2–21.5, pp. 272–283):**
1. Extract `writeField(OutputStream, String)` (string bytes + `0x00`), introduce superclass `Command`, and pull `writeField` up (**Fig. 21.2**).
2. **Core Callout Rule (p. 275):** *'When two methods look roughly the same, extract the differences to other methods. When you do that, you can often make them exactly the same and get rid of one.'* Extract `writeBody(OutputStream)` from both `write()` methods.
3. Pull shared constants (`header`, `footer`, `SIZE_LENGTH`, `CMD_BYTE_LENGTH`, temporarily `protected`) up to `Command`; replace differing `commandChar` fields with abstract `protected abstract char[] getCommandChar();` (`0x02` vs. `0x01`); pull up `write()` with abstract `writeBody()` (**Fig. 21.3**). **Checkpoint right after pulling up `write()` (p. 278):** Feathers explicitly pauses to note that *'the only things that remain in each of the subclasses are the `getSize` methods, the `getCommandChar` method, and the constructors'* (alongside their fields and `writeBody` shown in Fig. 21.3).
4. Extract differing payload size calculation from `getSize()` into abstract `getBodySize()`; pull up `getSize()` (**Fig. 21.4**).
5. Zealous micro-cleanup: extract `getFieldSize(String field) { return field.getBytes().length + 1; }` and pull it up to `Command`.
6. **Generalize via `protected List fields = new ArrayList();` (pp. 281–283):** Subclass constructors simply `fields.add(...)`; now `getBodySize()` and `writeBody()` iterate `fields` identically and pull up into `Command` as `private` methods (**Fig. 21.5**), leaving `AddEmployeeCmd` and `LoginCommand` as ultra-thin 10-line shells implementing only constructor + `getCommandChar()`.

### Principle: Remove Tiny Duplications First, Then Extract Differences Until Identical Methods Collapse Together
- **Rule:** Under test protection, extract micro-duplications (`writeField`, `getFieldSize`) before big abstractions; whenever two methods look roughly alike, extract their differences (`writeBody`, `getBodySize`, `getCommandChar`) so the remaining identical bodies unify.
- **Rationale:** Small, reversible extractions guided by meaningful names avoid upfront design paralysis and mechanically surface shared structure (`Command` + `fields`).

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Walks through `AddEmployeeCmd` and `LoginCommand` (pp. 269–283, Figs. 21.1–21.5), including exact hex constants (`0xde,0xad`, `0xbe,0xef`, `0x01`, `0x02`, `0x00`).
- Provides 'Deciding Where to Start' sidebar (`aa/bb` vs. `ab/ab`, name-driven & start-small heuristics, p. 273) and the extract-differences callout (p. 275).
- Explicitly checkpoints immediately after pulling up `write()`: the only things remaining in each subclass are `getSize`, `getCommandChar`, and the constructors (plus fields and `writeBody` in Fig. 21.3) (p. 278).

**What we infer:**
- The mechanical sequence naturally discovers the Gang-of-Four Template Method pattern (`Command.write` calling hooks `getCommandChar` and `writeBody`) without ever needing to design it upfront.

*The code reproduces Feathers' final distilled `Command` + `LoginCommand` / `AddEmployeeCmd` from pp. 281–283.*

### Worked Example (Created): Distilled `Command` Base Class + Thin `LoginCommand` After Zealous Duplication Removal (pp. 281–283)
- **Scenario:** `AddEmployeeCmd` and `LoginCommand` originally duplicated header/footer framing, null-terminated writes, and payload size calculations.
- **Implementation:** Pull framing, `fields` iteration, `writeField`, `writeBody`, `getFieldSize`, `getBodySize`, `getSize`, and `write` into `Command`, leaving subclasses with only constructor field registration and `getCommandChar()`.

```text
public abstract class Command {
    private static final byte[] header = {(byte)0xde, (byte)0xad};
    private static final byte[] footer = {(byte)0xbe, (byte)0xef};
    protected List fields = new ArrayList();
    protected abstract char[] getCommandChar();
    private int getFieldSize(String f) { return f.getBytes().length + 1; }
    private void writeField(OutputStream out, String f) throws Exception { out.write(f.getBytes()); out.write(0x00); }
    public void write(OutputStream out) throws Exception { /* header, getSize(), getCommandChar(), writeBody(), footer */ }
}
public class LoginCommand extends Command {
    public LoginCommand(String userName, String passwd) { fields.add(userName); fields.add(passwd); }
    protected char[] getCommandChar() { return new char[] { 0x01 }; }
}
```

- **Outcome:** Eliminates all copy-paste framing bugs and shrinks new command classes to ~10 lines.

### How to Apply
1. Ensure automated tests cover the duplicated classes before refactoring.
2. Remove tiny repeated idioms first (`writeField`, `getFieldSize`), choosing groupings by the clearest contextual name.
3. Whenever two methods share structure, extract their differences into hooks (`writeBody`, `getBodySize`, `getCommandChar`) and pull the identical template up into a shared superclass.
- **Where to use:** Sibling command, handler, serializer, or report classes repeatedly edited together for every format or protocol tweak.
- **When NOT to use:** Do not unify two snippets that look superficially identical by coincidence when they represent unrelated domain concepts likely to diverge.
- **Verification:** All protocol constants and null-termination logic live in a single place (`Command`), and all existing tests stay green after each extraction.

### Trade-Offs & Common Mistakes
- **Upfront hierarchy design vs. bottom-up small duplication removal?** Upfront design invites over-thinking and speculative abstractions; starting with tiny extractions (`writeField`) under tests reveals the real hierarchy incrementally and reversibly.
- [Anti-pattern] Copy-pasting an existing command class to add a new command, multiplying protocol framing bugs across files.
- [Anti-pattern] Waiting for a mythical 'grand reengineering sprint' instead of removing duplication incrementally during feature work.

### Links
- [relates-to] **legacy-code/adding-a-feature-tdd-difference**: Connects directly to Chapter 8's Programming by Difference (p. 101): subclassing to add features quickly, then eliminating duplication via refactoring.

- **Search terms:** duplication AddEmployeeCmd LoginCommand Command writeField writeBody getCommandChar getSize getBodySize getFieldSize fields List Deciding Where to Start aa bb ab extract differences Figure 21.1 21.2 21.3 21.4 21.5

---

## §21.2 · Keeping Thin Subclasses Over Static Churn, Naming Consistency (Abbreviations), `AggregateCommand`, Orthogonality ('Knobs') & Open/Closed Principle (pp. 284–287)

> **Plain idea:** Don't collapse thin subclasses into static methods (`Command.send` / `Command.SendLogin`) if it shifts burden onto clients or forces pervasive caller edits—simply rename `AddEmployeeCmd` -> `AddEmployeeCommand` for consistency (avoiding inconsistent abbreviations like `Mgr`/`Mngr` that make you guess wrong >50% of the time). Zealous duplication removal yields **emergent design** and **orthogonality** ('one knob per behavior'—like `writeField`, `writeHeader`, `writeBody`, `writeFooter`), naturally satisfying Bertrand Meyer's **Open/Closed Principle** so even a nested `AggregateCommand` (`0x03`) plugs in cleanly by overriding `writeBody`.

**Should We Eliminate the Tiny Subclasses? (p. 284):** Once `AddEmployeeCmd` and `LoginCommand` become tiny shells, Feathers evaluates two static-method alternatives and rejects BOTH: (1) `Command.send(stream, 0x01, arguments)` forces clients to build `ArrayList`s and remember raw hex command chars (`0x01`); (2) `Command.SendAddEmployee(...)` / `Command.SendLogin(...)` forces changing every existing client call site that constructs `AddEmployeeCmd` and `LoginCommand`. Keeping the thin subclasses costs nothing and preserves client stability!

**Consistent Naming & Sidebar — Abbreviations (p. 284):** Rename `AddEmployeeCmd` to **`AddEmployeeCommand`** to match `LoginCommand`. Sidebar rule (p. 284): abbreviations can be acceptable ONLY when used **completely consistently across the entire codebase** (otherwise avoid abbreviations altogether in favor of full names like `AddEmployeeCommand`); inconsistent abbreviations are toxic—Feathers cites a team that put *manager/management* in nearly every class name while abbreviating it inconsistently (`XXXXMgr` vs. `XXXXMngr`), forcing developers to look up class names constantly and **guessing wrong more than 50% of the time**.

**Flexibility Check — Non-String Types & `AggregateCommand` (p. 285):** Adding new commands now requires subclassing `Command` instead of error-prone copy/paste. Non-string inputs (like `int yearlySalary`) convert cleanly in the subclass constructor. Even a completely different nested wire format—**`AggregateCommand`** (`commandChar = {0x03}`, `appendCommand(Command)`)—simply subclasses `Command` and overrides `writeBody(OutputStream)` to write `commands.getSize()` and call `innerCommand.write(out)`; everything else just works!

**Orthogonality ('Big Box with Knobs'), Emergent Design & Open/Closed Principle (pp. 285–287):**
- **Orthogonality = independence (p. 286):** When there is **exactly one place** to change an existing behavior, your app acts like a **big box with knobs—one single-purpose knob per behavior** (changing `0x00` field terminator to `0x01` or double `0x00` touches ONLY `writeField`; extracting `writeHeader(out)`, `writeBody(out)`, `writeFooter(out)` adds header/footer knobs cleanly).
- **Emergent Design (p. 286):** Almost every step was mechanical duplication removal; the only creative act was **naming** (`field`, `body`), yet an orthogonal design emerged without upfront design planning.
- **Sidebar — Open/Closed Principle (p. 287):** First articulated by **Bertrand Meyer**—*code should be open for extension but closed to modification.* Zealous duplication removal naturally aligns legacy code with OCP (cross-referencing *Programming by Difference*, p. 101).

### Principle: Let Zealous Duplication Removal Distill Orthogonal 'Single-Knob' Designs That Naturally Satisfy the Open/Closed Principle
- **Rule:** Keep thin subclasses when they protect callers from protocol details, standardize inconsistent abbreviations (`AddEmployeeCommand`), and isolate single-purpose hooks (`writeHeader`, `writeBody`, `writeField`, `writeFooter`) so new variants (`AggregateCommand`) extend without modifying base logic.
- **Rationale:** Orthogonality guarantees one edit site per behavioral change, eliminating shotgun surgery and making extension safe and fast.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Rejects `Command.send(stream, 0x01, args)` and `Command.SendLogin(...)`, renames `AddEmployeeCmd` -> `AddEmployeeCommand`, and shares the `XXXXMgr`/`XXXXMngr` >50% wrong-guess abbreviation anecdote (p. 284).
- Demonstrates `AggregateCommand` (`0x03`, overriding `writeBody`, p. 285), defines Orthogonality via the 'big box with knobs' metaphor (`0x01` / double `0x00` terminators, `writeHeader`/`writeBody`/`writeFooter`, pp. 285–287), and attributes Open/Closed Principle to Bertrand Meyer (p. 287).
- States the positive rule for abbreviations: if used at all, apply them completely consistently across the entire codebase—otherwise avoid abbreviations altogether in favor of full names like `AddEmployeeCommand` (p. 284).

**What we infer:**
- Notice that Feathers' 'one knob per behavior' orthogonality is the practical dual of DRY: removing duplication concentrates every axis of variation into a single, overridable method.

*The code reproduces Feathers' `AggregateCommand` (`0x03`) extension from p. 285 and the orthogonal `writeHeader`/`writeBody`/`writeFooter` split from p. 287.*

### Worked Example (Created): Open/Closed Extension via `AggregateCommand` (`0x03`) & Orthogonal `write()` Knobs (pp. 285–287)
- **Scenario:** A new requirement needs a compound command that nests child commands inside its wire body without modifying existing `Command` framing logic.
- **Implementation:** Subclass `Command` as `AggregateCommand`, return `0x03` from `getCommandChar()`, and override `writeBody(OutputStream)` to emit child count and delegate to each `innerCommand.write(out)`.

```text
public class AggregateCommand extends Command {
    private List commands = new ArrayList();
    protected char[] getCommandChar() { return new char[] { 0x03 }; }
    public void appendCommand(Command c) { commands.add(c); }
    protected void writeBody(OutputStream out) throws Exception {
        out.write(commands.size());
        for (Iterator it = commands.iterator(); it.hasNext(); ) ((Command)it.next()).write(out);
    }
}
// Orthogonal Command.write() knobs (p. 287):
// writeHeader(out); writeBody(out); writeFooter(out);
```

- **Outcome:** Adds nested command packets purely by extension without touching `AddEmployeeCommand` or `LoginCommand`.

### How to Apply
1. Audit newly thinned subclasses: keep them if collapsing into static factories would expose magic codes or break callers.
2. Eliminate inconsistent abbreviations across sibling classes (`AddEmployeeCmd` -> `AddEmployeeCommand`).
3. Verify orthogonality by testing 'what if?' change scenarios (new field terminator, new header format, nested `AggregateCommand`)—each should require touching exactly one knob.
- **Where to use:** After pulling shared structure into a base class, while validating extensibility and finalizing naming.
- **When NOT to use:** Do not pre-build speculative 'knobs' (`writeHeader`, `writeFooter`) before duplication or a concrete change scenario justifies them.
- **Verification:** Changing field termination (`0x00` -> `0x01`) touches 1 method (`writeField`), and adding a new command variant requires 0 edits to existing sibling classes.

### Trade-Offs & Common Mistakes
- **Keep thin command subclasses vs. replace them with static methods on `Command`?** Static methods either leak raw command bytes to clients or break every caller site; keeping thin subclasses preserves client compatibility and keeps OCP extension natural.
- [Anti-pattern] Mixing inconsistent abbreviations (`Mgr` vs. `Mngr`, `Cmd` vs. `Command`) across the same family of classes.
- [Anti-pattern] Deleting clean polymorphic subclasses solely because they look small after duplication removal, forcing client churn.

### Links
- [relates-to] **pragmatic-programmer/orthogonality**: Reinforces The Pragmatic Programmer's Orthogonality and DRY principles by showing orthogonality emerge mechanically from test-backed duplication removal.

- **Search terms:** Command.send SendAddEmployee SendLogin AddEmployeeCommand Abbreviations Mgr Mngr 50 percent AggregateCommand 0x03 writeBody Orthogonality knobs big box 0x01 terminator writeHeader writeFooter emergent design Open/Closed Principle Bertrand Meyer

---

## All 5 Inspected Figures (Original Redraws)

### Figure 21.1 (p. 272, PDF 295) — AddEmployeeCmd and LoginCommand (Duplicated Protocol)
- **What it shows:** Side-by-side UML of `AddEmployeeCmd` and `LoginCommand` before refactoring, showing identical underlined static constants (`header`, `commandChar`, `footer`, `SIZE_LENGTH`, `CMD_BYTE_LENGTH`) and duplicated `getSize()` / `write(OutputStream)`.
- **How to read:** Compare the underlined static constants and method signatures across both amber cards—nearly the entire wire-protocol machinery is duplicated.
- **Key insight:** Even small duplicated classes hide systemic framing duplication that makes every protocol change risky.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-21-1.svg

```text
[AddEmployeeCmd: name..yearlySalary, static header/cmdChar/footer/SIZE_LENGTH/CMD_BYTE_LENGTH, getSize(), write()]
[LoginCommand:   userName, passwd,   static header/cmdChar/footer/SIZE_LENGTH/CMD_BYTE_LENGTH, getSize(), write()]
```

### Figure 21.2 (p. 274, PDF 297) — Command Hierarchy — Pulling Up writeField
- **What it shows:** UML hierarchy introducing `Command` (`# writeField(OutputStream, String)`) as superclass of `AddEmployeeCmd` and `LoginCommand` (each still defining `+ write(OutputStream)`).
- **How to read:** Follow the inheritance arrows up to `Command`: only the tiniest duplicated unit (`writeField`) moved first.
- **Key insight:** Starting with one small helper (`writeField`) creates the superclass anchor needed to unify larger methods safely.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-21-2.svg

```text
           [Command: # writeField(OutputStream, String)]
                     ^                      ^
    [AddEmployeeCmd: +write()]   [LoginCommand: +write()]
```

### Figure 21.3 (p. 278, PDF 301) — Pulling Up write() via Abstract writeBody()
- **What it shows:** UML hierarchy showing `Command` now owning `# writeField(OutputStream, String)`, `# writeBody(OutputStream) {abstract}`, and `+ write(OutputStream)`, while both subclasses implement only `+ writeBody(OutputStream)`.
- **How to read:** Notice `write()` moved from both subclasses up into `Command` once their differences were extracted into `writeBody()`.
- **Key insight:** Extracting the differing part (`writeBody`) makes two similar methods identical so one disappears completely.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-21-3.svg

```text
  [Command: #writeField(), #writeBody() {abstract}, +write()]
                ^                              ^
  [AddEmployeeCmd: +writeBody()]  [LoginCommand: +writeBody()]
```

### Figure 21.4 (p. 280, PDF 303) — Pulling Up getSize() via Abstract getBodySize()
- **What it shows:** UML hierarchy after extracting `getBodySize() : int {abstract}` and pulling `+ getSize() : int` up into `Command`, leaving subclasses with `# writeBody` and `# getBodySize`.
- **How to read:** Compare against Fig. 21.3: fixed framing size math now lives exclusively in `Command.getSize()`.
- **Key insight:** Repeating the 'extract difference -> pull up identical body' cycle shrinks subclasses step by step.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-21-4.svg

```text
  [Command: #writeField, #writeBody{abs}, #getBodySize{abs}, +getSize, +write]
                   ^                                        ^
  [AddEmployeeCmd: #writeBody, #getBodySize]  [LoginCommand: #writeBody, #getBodySize]
```

### Figure 21.5 (p. 283, PDF 306) — Command Hierarchy with All Duplication Pulled Up
- **What it shows:** Final UML hierarchy where `Command` owns static framing constants, `fields : List`, abstract `# getCommandChar() : byte[]`, private helpers (`writeField`, `writeBody`, `getFieldSize`, `getBodySize`, `getSize`), and `+ write(OutputStream)`, while subclasses hold only constructors and `getCommandChar()`.
- **How to read:** Every protocol operation is now a private single-purpose 'knob' on `Command`; subclasses merely register fields and return their command byte.
- **Key insight:** Zealous duplication removal organically distills an orthogonal, Open/Closed hierarchy without upfront architectural speculation.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-21-5.svg

```text
  [Command: static header/footer/SIZE/CMD, fields:List, #getCommandChar{abs}, -writeField/-writeBody/-getFieldSize/-getBodySize/-getSize, +write]
                      ^                                      ^
  [AddEmployeeCmd: #getCommandChar, ctor]    [LoginCommand: #getCommandChar, ctor]
```
