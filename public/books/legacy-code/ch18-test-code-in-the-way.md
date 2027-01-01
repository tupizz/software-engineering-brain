# WELC Chapter 18: My Test Code Is in the Way

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 227–230 (PDF 250–253)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch18-test-code-in-the-way
- **Ledger Coverage:** 2 extracted, 0 merged, 0 skipped (2/2 accounted; pending Step 4 blind exam)

> **Plain-language summary:** As unit test suites grow, teams without crisp naming and placement conventions get swamped and lose track of what is production code versus test code. Prioritize navigation ergonomics: name test classes with the `*Test` suffix (so alphabetical IDE lists pair each class directly beside its tests), prefix fake collaborators with `Fake*` and testing subclasses with `Testing*` so each category clusters cleanly, and keep tests in the same directory as production code unless real deployment-size constraints require parallel trees (like Java's `source/` + `test/` unified package view) or build-script stripping—never separating tests merely for aesthetic dislike.

## §18.1 · Class Naming Conventions (`*Test` Suffix, `Fake*` Collaborators, `Testing*` Subclasses & Alphabetical Navigation Ergonomics) (pp. 227–228)

> **Plain idea:** When test code starts feeling 'in the way', establish three distinct naming conventions optimized for alphabetical IDE/directory browsing: (1) `*Test` suffix (`DBEngineTest`, `CheckingAccountTest`) so each production class sits immediately next to its test; (2) `Fake*` prefix (`FakeAccountOwner`, `FakeTransaction`) grouping fake collaborators together away from main production classes; and (3) `Testing*` prefix (`TestingCheckingAccount`, `TestingSavingsAccount`) grouping Subclass-and-Override testing subclasses together—prioritizing effortless navigation ergonomics over dogma.

**Unit Test Class Naming (`Test*` Prefix vs. `*Test` Suffix, p. 227):** Usually each class under work has at least one unit test class named as a variation of the production class (e.g., `TestDBEngine` vs. `DBEngineTest` for `DBEngine`). Feathers prefers the **`Test` suffix** because in any IDE or browser that sorts classes alphabetically, **each production class lines up directly next to its test class**, making back-and-forth navigation effortless.

**Fake Collaborators (`Fake*` Prefix, p. 227):** Fake classes impersonating collaborators in a package or directory receive the **`Fake` prefix**. Alphabetical sorting clusters all fakes neatly together—slightly separated from the package's main production classes (convenient because fakes often subclass or implement classes from other directories).

**Testing Subclasses (`Testing*` Prefix, pp. 227–228):** A **testing subclass** is a subclass created specifically to test a class by breaking dependencies via **`Subclass and Override Method` (401)**. Prefixing with **`Testing`** clusters all testing subclasses together alphabetically in the package.

**Exact 8-Class Accounting Package Example & Ergonomics Principle (p. 228):** Alphabetical listing in a small accounting package:
- `CheckingAccount` & `CheckingAccountTest` (paired adjacent!)
- `FakeAccountOwner` & `FakeTransaction` (grouped together!)
- `SavingsAccount` & `SavingsAccountTest` (paired adjacent!)
- `TestingCheckingAccount` & `TestingSavingsAccount` (grouped together!)
Feathers stresses he is **not dogmatic**: the governing principle is **ergonomics**—making it frictionless to jump back and forth between production classes and their tests.

### Principle: Design Test Naming Conventions Around Alphabetical Navigation Ergonomics (`*Test`, `Fake*`, `Testing*`)
- **Rule:** Pair unit tests beside production classes via the `*Test` suffix while clustering test doubles under `Fake*` and Subclass-and-Override harnesses under `Testing*`.
- **Rationale:** Distinct suffixes and prefixes prevent production/test confusion at a glance and enable automated build scripts to filter test classes cleanly.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Compares `TestDBEngine` vs. `DBEngineTest` and explains why the `Test` suffix lines up each class next to its test alphabetically (p. 227).
- Recommends `Fake*` prefix for fake collaborators and `Testing*` prefix for `Subclass and Override Method` testing subclasses (pp. 227–228).
- Provides the exact 8-class accounting package listing (`CheckingAccount`, `CheckingAccountTest`, `FakeAccountOwner`, `FakeTransaction`, `SavingsAccount`, `SavingsAccountTest`, `TestingCheckingAccount`, `TestingSavingsAccount`) and highlights navigation ergonomics (p. 228).

**What we infer:**
- Consistent `*Test` / `Fake*` / `Testing*` patterns directly unlock Section 18.2's build-script stripping option without needing fragile manual file lists.

*The directory listing reproduces Feathers' exact 8-class accounting package from p. 228.*

### Worked Example (Created): Alphabetical Package Layout for a Small Accounting Module (p. 228)
- **Scenario:** An accounting package holds two production classes (`CheckingAccount`, `SavingsAccount`), two unit test classes, two fake collaborators, and two Subclass-and-Override testing subclasses.
- **Implementation:** Apply `*Test` suffix to unit tests, `Fake*` prefix to fake collaborators, and `Testing*` prefix to testing subclasses.

```text
accounting/
  CheckingAccount            <-- production class
  CheckingAccountTest        <-- paired immediately below!
  FakeAccountOwner           <-- fakes clustered together
  FakeTransaction
  SavingsAccount             <-- production class
  SavingsAccountTest         <-- paired immediately below!
  TestingCheckingAccount     <-- testing subclasses clustered together
  TestingSavingsAccount
```

- **Outcome:** Instant visual clarity separating production code, tests, fakes, and testing subclasses with zero directory jumping.

### How to Apply
1. Adopt `*Test` suffix for unit test classes so alphabetical listings pair every class with its test.
2. Prefix test-only collaborator doubles with `Fake*` so they cluster neatly away from main domain classes.
3. Prefix Subclass-and-Override classes with `Testing*` so test-only subclasses are unmistakably identified and strip-ready.
- **Where to use:** Any growing OO test suite in Java, C#, C++, or TypeScript where test classes coexist alongside production code.
- **When NOT to use:** Do not invent conflicting ad-hoc suffixes (`*UT`, `*Spec`, `*Mock`, `*Test2`) inside the same module—consistency beats personal preference.
- **Verification:** A developer can tell production, test, fake, and testing-subclass files apart in 1 second from filenames alone.

### Trade-Offs & Common Mistakes
- **`*Test` suffix (`DBEngineTest`) vs. `Test*` prefix (`TestDBEngine`)?** `Test*` prefix clusters all tests far away from production classes alphabetically; `*Test` suffix places each test immediately beside its class under test for faster navigation.
- [Anti-pattern] Naming fakes and testing subclasses ambiguously (`MockCheckingAccount`, `AccountHelper`) so teammates mistake test helpers for production code.
- [Anti-pattern] Enforcing a naming convention dogmatically even when it hurts editor navigation ergonomics.

### Links
- [complements] **legacy-code/class-into-test-harness**: Standardizes the exact `Fake*` (`FakeConnection`, `FakeOriginationPermit`) and `Testing*` (`TestingPermitRepository`, `TestingFocusWidget`) naming patterns introduced across Chapter 9.

- **Search terms:** Class Naming Conventions DBEngineTest TestDBEngine Test suffix Fake prefix Testing prefix testing subclass CheckingAccount CheckingAccountTest FakeAccountOwner FakeTransaction SavingsAccount SavingsAccountTest TestingCheckingAccount TestingSavingsAccount ergonomics

---

## §18.2 · Test Location: Same Directory vs. Parallel Trees (`source/` & `test/`), Deployment Size, Build Stripping & The Navigation Tax (pp. 228–229)

> **Plain idea:** Placing test code in the same directory as production code is the easiest default. Separate them ONLY for a real constraint—primarily deployment size on commercial customer machines (whereas server apps you control can often tolerate ~2x binary size). Java allows parallel trees (`source/com/orderprocessing/dailyorders` & `test/com/orderprocessing/dailyorders`) merged into one logical package view by IDEs, whereas in other languages navigating up and down separate trees imposes a 'navigation tax' that causes people to stop writing tests. Alternatively, keep them in the same directory and strip test classes via build scripts—and NEVER separate tests purely for aesthetic dislike!

**Same Directory as Default & Deployment Size Constraints (p. 228):** Placing tests alongside production files in the same directories is generally the simplest structure. The main legitimate reason to reconsider is **deployment size**: for a server application you control, tolerating roughly **twice the deployment binary size** (production + test binaries) is often trivial; for a **commercial product shipped onto customers' computers**, doubled package size can be unacceptable.

**Java's Parallel Package-Tree Advantage (p. 229):** In Java, a single package can span two parallel directory trees:
- `source/com/orderprocessing/dailyorders`
- `test/com/orderprocessing/dailyorders`
Production and test classes still belong to the same logical package (keeping package-private access), and many IDEs display both directories merged into one view—eliminating navigation friction.

**The Navigation Tax & Build-Script Stripping Alternative (p. 229):** In languages/environments without merged IDE views, climbing up and down separate directory trees to switch between code and tests **'is like paying a tax as you work. People will just stop writing tests, and the work will go slower.'** A clean alternative: **keep production and test code in the same directory, and use build scripts or build settings + naming conventions (`*Test`, `Fake*`, `Testing*`) to strip test code from production deployments**.

**Warning Against Aesthetic Separation (p. 229):** Above all, separate test and production code **only for a real technical reason**, NEVER merely for **aesthetic reasons** ('not standing the idea of seeing tests next to production code'). Painful navigation outlives aesthetic discomfort, whereas having tests right next to production source quickly feels completely normal.

### Principle: Co-locate Tests with Production Code Unless Deployment Size Demands Separation—and Never Pay a Navigation Tax for Pure Aesthetics
- **Rule:** Default to same-directory test placement (stripping `*Test`/`Fake*`/`Testing*` at build time if deployment size matters), or use parallel trees only when language/IDE tooling merges them transparently (e.g., Java `source/` + `test/`).
- **Rationale:** Every extra folder jump between source and test acts as a behavioral tax that quietly kills test writing across the team.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Contrasts controlled server deployments (tolerating ~2x binary size) vs. commercial products on customers' machines (p. 228).
- Shows the exact Java parallel package tree (`source/com/orderprocessing/dailyorders` & `test/com/orderprocessing/dailyorders`) merged by IDEs (p. 229).
- Warns of the directory-navigation 'tax' causing people to stop writing tests, offers same-directory + build-script stripping, and warns against separating for purely aesthetic reasons (p. 229).

**What we infer:**
- Modern JS/TS/Go/Rust ecosystems (`foo.ts` + `foo.test.ts`, `foo.go` + `foo_test.go`) converged directly on Feathers' same-directory + build-strip philosophy.

*The directory tree reproduces Feathers' exact Java `dailyorders` parallel layout from p. 229 alongside the same-directory build-strip option.*

### Worked Example (Created): Java Parallel Package Tree (`source/` + `test/`) vs. Same-Directory Build Stripping (p. 229)
- **Scenario:** A commercial Java/C++ product cannot ship doubled binaries containing unit tests onto customer machines.
- **Implementation:** In Java (with merged IDE package view), split `source/com/orderprocessing/dailyorders` and `test/com/orderprocessing/dailyorders`. In C++/other languages without merged views, keep tests beside source in the same directory and exclude `*Test`, `Fake*`, and `Testing*` in release build scripts.

```text
Option A (Java parallel package tree — 1 logical package, merged IDE view):
  source/com/orderprocessing/dailyorders/OrderProcessor.java
  test/com/orderprocessing/dailyorders/OrderProcessorTest.java

Option B (C++/non-merged IDEs — zero navigation tax + clean release):
  dailyorders/OrderProcessor.cpp + OrderProcessorTest.cpp + FakeDB.h
  Release build script excludes: *Test.*, Fake*.*, Testing*.*
```

- **Outcome:** Keeps release artifacts lean without imposing a daily navigation tax that discourages testing.

### How to Apply
1. Start with tests in the same directory as production source so navigation friction is zero.
2. Check whether deployment binary size is a genuine constraint (commercial desktop/embedded vs. owned server).
3. If tests must be excluded from deployment, either use build scripts filtering `*Test`/`Fake*`/`Testing*` or—only when IDEs unify the view cleanly—parallel package trees.
- **Where to use:** Structuring any legacy codebase as its first unit-test suite grows beyond a handful of files.
- **When NOT to use:** Never move tests into a distant separate tree purely because seeing tests beside production code feels 'messy'.
- **Verification:** Switching between any production class and its unit test takes 1 click/keystroke, and release builds meet size constraints.

### Trade-Offs & Common Mistakes
- **Same directory (+ build strip) vs. separate `test/` directory tree?** Same directory eliminates navigation tax across all tools and languages (requiring a simple build exclude rule for commercial packages); separate `test/` trees isolate deployment binaries trivially but hurt test velocity unless IDEs merge both trees.
- [Anti-pattern] Separating test and production code into distant trees solely for aesthetic neatness in a language/IDE without merged package views.
- [Anti-pattern] Letting directory-navigation friction quietly cause developers to stop writing tests.

### Links
- [complements] **legacy-code/takes-forever-build-dependencies**: Directly explains the package layout shown in Chapter 7 Figure 7.5 (`OpportunityProcessing` containing both `AddOpportunityFormHandler` and `AddOpportunityFormHandlerTest`).

- **Search terms:** Test Location same directory deployment size commercial product twice binary size Java parallel package source com orderprocessing dailyorders test com orderprocessing dailyorders navigation tax build scripts aesthetic reasons

---

## All 0 Inspected Figures (Original Redraws)
