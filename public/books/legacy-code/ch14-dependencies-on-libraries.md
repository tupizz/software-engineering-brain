# WELC Chapter 14: Dependencies on Libraries Are Killing Me

- **Book:** Working Effectively with Legacy Code (Michael C. Feathers)
- **Edition:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Pages:** pp. 197–198 (PDF 220–221)
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code/ch14-dependencies-on-libraries
- **Ledger Coverage:** 1 extracted, 0 merged, 0 skipped (1/1 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Buying or adopting a third-party or platform library accelerates initial delivery, but littering direct calls to library classes across your codebase turns 'we will never replace it' into a self-fulfilling prophecy—even when a vendor hikes royalties past profitability. Worse, library authors who enforce production design constraints via final/sealed classes, singletons (the Once Dilemma), or non-virtual methods (the Restricted Override Dilemma) forget that good code must run in BOTH production and test environments; thin wrappers and coding conventions instead of hard language locks give you the best of both worlds.

## §14.1 · Promiscuous Direct Library Calls, Vendor Royalty Risk & Why Good Code Runs in Both Production and Test Environments (p. 197)

> **Plain idea:** Every hard-coded call to an external or platform library class (Java/Sun, .NET/Microsoft, or commercial SDKs) is a missed seam. When a commercial vendor hikes royalties past profitability, promiscuous direct calls turn switching vendors into a complete rewrite. When library vendors ship `final`/`sealed` or non-virtual concrete classes without interfaces, wrap them thinly—and write the vendor to give them grief because good code must run in BOTH production and test environments.

**Promiscuous Library Calls & The Vendor Royalty-Hike Story (p. 197):** Code reuse through commercial or platform libraries saves real schedule time, yet over-reliance quietly traps teams. Feathers recounts a real team whose third-party vendor **raised royalties so high that the application could no longer make money in the marketplace**, yet switching to a competitor's library was impossible because stripping out promiscuous direct calls would have amounted to a complete rewrite. Feathers' callout rule (p. 197): **'Avoid littering direct calls to library classes in your code. You might think that you'll never change them, but that can become a self-fulfilling prophecy.'**

**Missing Seams Across Platform & Vendor Libraries (p. 197):** Even broad platform libraries (Sun's Java APIs, Microsoft's .NET libraries) create lock-in: **every hard-coded use of a library class is a place where you could have had a seam.** Well-designed libraries expose interfaces for concrete classes so callers can fake them cleanly; poorly designed libraries ship concrete classes marked `final` or `sealed` or make key methods non-virtual, blocking faking under test.

**Thin Wrappers, Giving Vendors Grief & The Production-vs-Test Callout (p. 197):** Feathers' dual prescription when a library blocks testing is: (1) write a **thin wrapper** around the classes you need to separate out, AND (2) **write your vendor and give them grief about making development work difficult!** Callout (p. 197): **'Library designers who use language features to enforce design constraints are often making a mistake. They forget that good code runs in production and test environments. Constraints for the former can make working in the latter nearly impossible.'**

### Principle: Confine Direct External Library Calls Behind Thin Project-Owned Seams
- **Rule:** Never scatter direct calls to commercial or sealed/final library classes across domain code; isolate them behind thin wrappers so vendor swaps and unit-test substitution remain local.
- **Rationale:** Good code runs in two environments—production and tests; preserving seams protects both business economics (vendor royalty shifts) and unit-testability.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Recounts the vendor royalty-hike story where promiscuous direct calls made switching vendors equivalent to a complete rewrite (p. 197).
- Warns against littering direct calls ('self-fulfilling prophecy'), cites Sun/Java and Microsoft/.NET, and recommends thin wrappers plus giving vendors grief (p. 197).
- States library designers forget good code runs in BOTH production and test environments (p. 197).

**What we infer:**
- Even if you never swap vendors, wrapping a third-party library pays off immediately by establishing object seams for fast unit tests.

*The worked example illustrates isolating a commercial `final` SDK (`VendorPdfEngine`) behind a single project-owned interface.*

### Worked Example (Created): Surviving Vendor Royalty Lock-In and `final` SDK Classes with a Thin Wrapper Interface
- **Scenario:** A billing app calls `VendorPdfEngine.getInstance().render(doc)` (a `final` third-party singleton with non-virtual methods) across 40 domain classes, blocking unit tests and exposing the business to vendor royalty hikes.
- **Implementation:** Introduce a thin `DocumentRenderer` interface owned by your codebase and a single `VendorPdfRenderer` delegating to `VendorPdfEngine.getInstance()`. Domain classes accept `DocumentRenderer`, tests inject `FakeDocumentRenderer`, and swapping vendors touches exactly ONE class.

```text
public interface DocumentRenderer { byte[] render(InvoiceDoc doc); }
public class VendorPdfRenderer implements DocumentRenderer {
    public byte[] render(InvoiceDoc doc) {
        return VendorPdfEngine.getInstance().render(doc); // Isolates vendor + Once Dilemma
    }
}
// Tests pass FakeDocumentRenderer; swapping vendor replaces only VendorPdfRenderer.
```

- **Outcome:** Restores unit-test seams immediately and prevents vendor royalty changes from triggering an application rewrite.

### How to Apply
1. Audit third-party and platform libraries before adoption for interfaces vs. `final`/`sealed`/non-virtual locks.
2. Confine vendor calls behind thin project-owned wrappers rather than scattering direct calls through business logic.
3. Send direct feedback to library vendors whose production-only locks break unit-testability.
- **Where to use:** Any commercial SDK, platform framework (Java/.NET), or closed shared library called frequently by domain classes.
- **When NOT to use:** Do not wrap stable, side-effect-free language primitives/collections (`List`, `String`, `Map`) that never hinder testing or create vendor lock-in.
- **Verification:** Zero domain classes import vendor `final`/singleton types directly; all calls flow through thin project-owned interfaces.

### Trade-Offs & Common Mistakes
- **Direct library calls everywhere vs. a thin project-owned wrapper?** Direct calls save a few lines on day one but forfeit testing seams and turn vendor replacement into a rewrite; a thin wrapper adds minimal indirection while protecting both testability and vendor independence.
- [Anti-pattern] Littering direct calls to a commercial vendor library across the codebase under the assumption 'we will never replace it'.
- [Anti-pattern] Accepting `final`/`sealed` vendor classes directly inside core domain logic without isolating them behind a thin project-owned wrapper seam.

### Links
- [extends] **legacy-code/application-all-api-calls**: Chapter 15 provides the two concrete refactoring patterns (`Skin and Wrap the API` vs. `Responsibility-Based Extraction`) to rescue codebases already littered with library calls.
- [relates-to] **legacy-code/method-into-test-harness**: Chapter 10's 'Helpful Language Feature' (`sealed` `HttpFileCollection`/`HttpPostedFile`) demonstrates the exact library test-blocking problem generalized in Chapter 14.

- **Search terms:** Dependencies on Libraries vendor royalties rewrite self-fulfilling prophecy Java Sun .NET Microsoft final sealed non-virtual thin wrapper give vendor grief production and test environments

---

## §14.2 · The Once Dilemma (Library Singletons), The Restricted Override Dilemma & Coding Conventions Over Restrictive Language Features (p. 198)

> **Plain idea:** Two named dilemmas expose the conflict between language-enforced production rules and testability: the **Once Dilemma** (a third-party singleton you cannot edit forces wrapping because `Introduce Static Setter` is unavailable) and the **Restricted Override Dilemma** (locking methods non-virtual cripples sensing and separation, whereas Smalltalk, Java, and pragmatic C++ teams get the best of both worlds by pretending public methods are non-virtual in production while overriding them selectively in tests).

**The Once Dilemma (Library Singletons, p. 198):** A deep tension exists between language features that enforce design rules and what we need for testing. Under the **once dilemma**, a library assumes only one instance of a class can ever exist in a system (a hard-coded singleton inside code you do not own). Unlike your own singletons, you **cannot** apply `Introduce Static Setter (372)` or other singleton dependency-breaking techniques—leaving **wrapping the singleton** as your only viable escape.

**The Restricted Override Dilemma Across OO Languages (p. 198):** OO languages diverge sharply on method overriding: all methods virtual (Smalltalk), virtual by default unless locked (Java `final`), or non-virtual by default unless declared `virtual` (C++/C#). Making as many methods non-virtual as possible makes sensing and separation deeply painful under test. Yet Feathers observes that excellent production software is routinely written in **Smalltalk** (where non-virtual methods are impossible), in **Java** (where developers rarely declare methods `final`), and in **C++** without aggressive non-virtual locking.

**Coding Conventions vs. Restrictive Language Keywords (p. 198):** Feathers' pragmatic synthesis gets the best of both worlds: **pretend a public method is non-virtual in production code while selectively overriding it in tests.** Closing callout (p. 198): **'Sometimes using a coding convention is just as good as using a restrictive language feature. Think about what your tests need.'**

### Principle: Prefer Team Coding Conventions Over Restrictive `final`/`sealed`/Non-Virtual Locks in Your Own Code
- **Rule:** Wrap third-party singletons you cannot modify (Once Dilemma), and in your own classes keep methods overridable via team conventions (treat as non-virtual in production, override selectively in tests) rather than locking them with language keywords (Restricted Override Dilemma).
- **Rationale:** Smalltalk, Java, and pragmatic C++ prove that conventions preserve production invariants without destroying `Subclass and Override Method` seams in tests.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Names the 'once dilemma': unmodifiable library singletons block `Introduce Static Setter (372)`, leaving wrapping as the only option (p. 198).
- Names the 'restricted override dilemma', compares Smalltalk, Java, and C++, and recommends pretending public methods are non-virtual in production while overriding them selectively in tests (p. 198).
- Closes with the callout: 'Sometimes using a coding convention is just as good as using a restrictive language feature. Think about what your tests need.' (p. 198).

**What we infer:**
- In C++/C#, choosing `virtual` (or non-`sealed`) by convention on seam methods avoids forcing callers to build heavy wrappers around your own internal libraries.

*The C++ example contrasts a non-virtual lock that blocks `Subclass and Override Method` against a `virtual` seam governed by a production convention.*

### Worked Example (Created): Resolving the Restricted Override Dilemma in C++ via Virtual Seam + Production Convention
- **Scenario:** An internal C++ billing component declares `bool postCharge(Money)` non-virtual to discourage production subclassing, accidentally blocking `TestingBillingService` from faking the network call in unit tests.
- **Implementation:** Mark `postCharge` `virtual` with a team convention comment (`// Seam for testing; do not override in production`) so production code treats it as non-virtual while unit tests override it cleanly.

```text
class BillingService {
public:
    virtual ~BillingService() = default;
    // Convention: treat as non-virtual in production; override only in TestingBillingService
    virtual bool postCharge(const Money& amount);
};
class TestingBillingService : public BillingService {
public:
    bool postCharge(const Money& amount) override { lastCharged = amount; return true; }
    Money lastCharged;
};
```

- **Outcome:** Eliminates test friction without sacrificing production design discipline.

### How to Apply
1. When facing a third-party singleton (Once Dilemma), wrap it behind a project-owned interface rather than trying to inject static setters into code you don't own.
2. In your own libraries (C++/C#/Java), keep seam methods `virtual`/non-`final` and document production non-override rules as team conventions.
3. Review PRs for unnecessary `final`/`sealed`/non-virtual locks that prevent `Subclass and Override Method`.
- **Where to use:** Internal shared libraries, C++/C#/Java service classes, and third-party singletons encountered during legacy test-harness setup.
- **When NOT to use:** Do not expose unsafe virtual calls inside constructors (where derived vtables are not yet initialized in C++) or security-critical final value primitives.
- **Verification:** Team-owned classes support `Subclass and Override Method` without wrapper bloat, and unmodifiable library singletons are isolated behind thin wrappers.

### Trade-Offs & Common Mistakes
- **Restrictive language features (`final`/`sealed`/non-virtual/private singleton) vs. coding conventions?** Language locks enforce production constraints at compile time yet cripple testing environments; coding conventions (treating methods as non-virtual in production while overriding selectively in tests) preserve both safety and testability.
- [Anti-pattern] Making every method non-virtual or every class `sealed`/`final` by default without thinking about what unit tests need for sensing and separation.
- [Anti-pattern] Assuming a third-party singleton can be broken with `Introduce Static Setter` instead of recognizing the Once Dilemma and wrapping it.

### Links
- [relates-to] **legacy-code/class-into-test-harness**: Chapter 9's `Introduce Static Setter (372)` solves singletons you own, whereas Chapter 14's Once Dilemma explains why unmodifiable library singletons force wrapping instead.

- **Search terms:** once dilemma library singleton Introduce Static Setter restricted override dilemma Smalltalk Java C++ C# virtual non-virtual final sealed pretend non-virtual in production override in tests coding convention

---

## All 0 Inspected Figures (Original Redraws)
