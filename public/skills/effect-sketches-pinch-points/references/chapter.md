# Reference Chapters for `effect-sketches-pinch-points`

## Ch. 11: I Need to Make a Change. What Methods Should I Test?

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 151–172
- **Focus:** Effect Sketches & Propagation
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#reasoning-about-effects

> **Core idea:** Every code edit sends ripples outward along three propagation channels—return values, mutated parameters, and global/static state—and drawing lightweight Effect Sketches lets you trace forward from change points to identify the exact methods that must be tested.

### Section-by-Section Map

- **11.1 · Reasoning About Effects & Drawing Effect Sketches:** Testing only the modified method is not enough when hidden side effects ripple into callers or sibling methods. Feathers introduces Effect Sketches: simple bubble-and-arrow diagrams where each bubble is a variable, object, or method, and an arrow A -> B means 'a change in A can affect B'. Starting from the change point, you sketch outward (both backward to understand inputs on CppClass and forward from generateIndex()/addElement() on InMemoryDirectory) until you reach observable methods at the class or subsystem boundary.
  - An arrow A -> B in an Effect Sketch means 'changes in A can alter the behavior or state of B'.
  - Trace forward from every change point until reaching public query/output endpoints where tests can observe effects.
  - Always check superclasses, subclasses, and package-visible fields—non-private variables expand the effect graph silently.
- **11.2 · The Three Channels of Effect Propagation & Language Subtlety:** Effects propagate across software in exactly three basic ways: (1) return values used by a caller, (2) modification of objects passed as parameters that are used later (object handles passed by value in Java/C# allow mutating the referee!), and (3) modification of static or global data used later (the sneakiest channel, invisible in method signatures, e.g., Element.addText calling View.getCurrentDisplay()). Feathers warns 'Know your language': non-private visibility, Java package scope, or C++ `mutable` fields inside `const` methods can create hidden propagation paths.
  - Three propagation channels: (1) return values, (2) mutated arguments, (3) static/global state.
  - Method signatures lie when global/static state is mutated inside the body.
  - Know your language's escape hatches (C++ mutable, package visibility, shared mutable references, monkey-patching).
- **11.3 · Simplifying Effect Sketches & Encapsulation vs. Test Coverage:** Removing tiny pieces of duplication (such as having CppClass.getInterface() call getDeclaration() instead of indexing declarations directly) collapses separate effect branches into fewer endpoints, making testing easier. Addressing critics who complain that dependency-breaking techniques 'break encapsulation', Feathers states a profound principle: encapsulation is not an end in itself—it is a tool for reasoning about code. When encapsulation and test coverage temporarily conflict, bias toward test coverage, because fast tests let you regain even stronger encapsulation later.
  - Removing internal duplication shrinks effect sketches and reduces the number of distinct endpoints needing tests.
  - Encapsulation isn't an end in itself; it is a tool for understanding—when it conflicts with testability, favor tests first.

### Theoretical Foundation

Effect reasoning turns vague anxiety ('what might break if I edit this?') into a concrete directed graph. Crucially, you do not need deep domain expertise to draw an Effect Sketch—only mechanical attention to reads, writes, returns, parameter mutations, and global calls.

Feathers' framing of encapsulation as an instrument for reasoning—rather than religious dogma—dissolves endless code-review arguments. Good encapsulation limits the arrows in an effect sketch; good unit tests verify those arrows dynamically. Temporarily opening a constructor parameter or protected seam to gain automated verification is a net win for understandability.

### Principles & Heuristics

- **Trace All Three Propagation Channels:** For every change point, inspect return values, mutated input parameters, and static/global/singleton state before finalizing which methods to test. *(Relying only on return values misses silent side effects through mutable references and global singletons.)*
- **Bias Toward Test Coverage Over Purist Encapsulation:** When strict encapsulation blocks writing fast tests, relax encapsulation conservatively to get tests green, then re-encapsulate cleanly under test cover. *(Encapsulation exists to aid reasoning; executable unit tests provide direct, living verification of behavior.)*

### Inspected Diagrams & Visual Models

#### Figures 11.6, 11.8 & 11.9 (p. 183) — Forward Effect Sketch for InMemoryDirectory & Element Propagation

- **What it shows:** Figs 11.6–11.8 (PDF pp. 183–184) trace forward from two change points (generateIndex and addElement) into the private elements collection, which then feeds observable public queries getElementCount() and getElement(). Fig 11.9 (PDF p. 185) zooms into how generateIndex creates newElement and calls newElement.addText() -> newElement.text, which flows back into elements.
- **Key insight:** Tracing forward from internal mutations (generateIndex/addElement) proves that asserting on getElementCount(), getElement(), and element.getText() covers 100% of observable effects.

```text
               (addElement)
                     |
                     v
(generateIndex) --> (elements) --> (getElementCount)  [TEST ENDPOINT]
   |                     |
   +--creates--> (newElement) --> (getElement)        [TEST ENDPOINT]
   +--calls----> (newElement.addText) -> (newElement.text) -> getText()
```

### Worked Practical Examples

#### Drawing a 3-Minute Effect Sketch Before Refactoring an Order Cache

- **Scenario:** You must change OrderBook.rebalance() which returns void, mutates an internal map `slots`, updates a passed-in `AuditTrail`, and increments a static `Metrics.rebalanceCount`.
- **Implementation:** Sketch all three channels forward from rebalance(): (1) internal state `slots` -> observable via `getSlot()` and `count()`; (2) parameter mutation -> `auditTrail.entries()`; (3) global/static -> `Metrics.rebalanceCount`.

```text
Effect Sketch from OrderBook.rebalance(auditTrail):
  rebalance() --writes--> slots ------> getSlot(), count()         [Test Point 1]
  rebalance() --mutates-> auditTrail -> auditTrail.entries()       [Test Point 2]
  rebalance() --writes--> Metrics.rebalanceCount (STATIC!)         [Test Point 3]

// Without checking Channel 2 & 3, a test checking only getSlot() misses two effects!
```

- **Outcome:** Three targeted assertions capture every behavioral ripple before editing rebalance(), preventing silent audit or metrics regressions.

### How to Apply

1. Circle each exact change point (method or line you plan to modify) on paper or a whiteboard.
2. Draw forward arrows to every field written, return value produced, parameter object mutated, and global/static variable touched.
3. Follow each touched variable outward to every method, subclass, or caller that reads it.
4. Check language-specific escape hatches (package/protected visibility, mutable fields, shared references).
5. Write characterization tests covering the resulting boundary endpoints.

- **Where to use:** Whenever modifying unfamiliar, stateful, or heavily coupled classes where it is unclear which public methods could break.
- **When to avoid:** Pure stateless functions with no globals or mutable arguments—the single return value is already the entire effect graph.
- **Verification check:** Temporarily introduce a small deliberate bug at the change point: at least one test at your chosen endpoints must immediately fail.

### Engineering Trade-Offs

- **Informal mental tracing vs. explicit written Effect Sketch?** Mental tracing suffices for 2–3 method classes, but fails rapidly in tangled legacy code with shared mutable state and subclasses. A 3-minute paper sketch exposes missed global channels and doubles as a team discussion artifact.
- **Preserve strict private encapsulation vs. temporarily widening access to enable tests?** Keeping strict encapsulation with zero tests leaves the team blind. Relaxing encapsulation minimally to achieve fast test coverage buys safety now and lets you restore even cleaner encapsulation later.

### Anti-Patterns & AI-Era Traps

- Assuming a `void` method or `const` method has no side effects without inspecting parameter mutations, globals, or C++ `mutable` fields.
- LLM Trap: Relying solely on reading a method's signature and body without searching the codebase for subclasses or package-level direct field accesses.

### Big-Picture Connections

- **philosophy-design** (Unknown Unknowns & Change Amplification): Effect sketches explicitly surface Ousterhout's 'unknown unknowns'—invisible dependencies through global state and parameter mutation that cause unexpected regressions.

---

## Ch. 12: I Need to Make Many Changes in One Area

- **Book:** Working Effectively with Legacy Code (WELC)
- **Part:** II · Changing Software
- **Pages:** pp. 173–184
- **Focus:** Interception & Pinch Points
- **URL:** https://software-engineering-brain.vercel.app/books/legacy-code#many-changes-pinch-points

> **Core idea:** When changes span several closely related untested classes, look 'one level back' in the Effect Sketch for a Pinch Point—a natural narrowing where tests at one or two methods detect effects from many underlying changes, giving cover for deep refactoring before replacing them with fine-grained unit tests.

### Section-by-Section Map

- **12.1 · Interception Points & Distance Trade-Offs:** An Interception Point is any place in a program where you can detect the effects of a change. In general, pick interception points close to your change points (e.g., Invoice.getValue() rather than a distant caller), because every hop between the change point and interception point adds logical uncertainty and setup complexity. However, when multiple coordinated changes span Invoice, Item, and BillingStatement, stepping back to a shared higher-level interception point (BillingStatement.makeStatement()) saves breaking dependencies on every individual class upfront and allows radical internal refactoring beneath the test.
  - Interception Point = any accessible point in the effect chain where a test can sense a change's effect.
  - For isolated changes, prefer close interception points to minimize reasoning steps and setup friction.
  - For clustered multi-class changes, step one level back to cover the whole cluster while refactoring.
- **12.2 · Pinch Points & Judging Design Boundaries:** A Pinch Point is a narrowing in an effect sketch—a chokepoint of one or two methods (such as BillingStatement.makeStatement(), or the pair makeStatement() + InventoryControl.run()) through which effects from many underlying methods funnel. Pinch points are determined relative to your specific set of change points, not the entire application. Bonus insight: pinch points also reveal natural encapsulation boundaries inside large classes (e.g., Parser's getToken/hasMoreTokens hiding stringToParse/currentPosition, revealing a Tokenizer class).
  - Pinch Point = a narrowing funnel in an effect sketch covering many changes with few test points.
  - If no pinch point appears, narrow your batch of simultaneous changes to one or two change points at a time.
  - Natural narrowings in an effect sketch expose hidden encapsulation boundaries for Extract Class.
- **12.3 · Pinch Point Traps:** Pinch point tests are a tactical foothold, NOT a permanent substitute for class-level unit tests. The Pinch Point Trap occurs when teams keep growing multi-class pinch-point tests into slow, bulky mini-integration suites. Feathers uses a vivid metaphor: pinch point tests are like walking into a forest and drawing a boundary saying 'I own this territory.' Once you claim the territory and refactor safely inside it, write fast focused unit tests for each individual class and eventually retire or shrink the coarse pinch-point tests.
  - Pinch point tests establish temporary cover to carve out and refactor an untested cluster.
  - Trap: letting pinch-point tests metastasize into slow mini-integration suites instead of migrating down to isolated unit tests.
  - After breaking classes apart under pinch-point cover, add per-class unit tests and delete redundant coarse pinch-point tests.

### Theoretical Foundation

Pinch points reconcile a perennial testing debate: 'Should we write coarse behavioral tests so we can refactor internals freely, or fine-grained unit tests for speed and localization?' Feathers shows the answer is temporal, not binary. Use coarse pinch-point tests FIRST to claim untested legacy territory and allow radical restructuring of classes underneath; THEN write crisp per-class unit tests as the new design stabilizes, and retire redundant pinch-point scaffolding.

To verify that a distant pinch-point test actually covers a deep change point, use mutation verification: temporarily perturb the deep change point and ensure the pinch-point test turns red.

### Principles & Heuristics

- **Claim Territory with Pinch Points, Settle It with Unit Tests:** Use pinch-point tests as a temporary refactoring umbrella over multi-class changes, then add isolated unit tests for each class and prune bulky pinch-point tests. *(Prevents the test suite from degenerating into slow, brittle mini-integration tests while maximizing upfront refactoring freedom.)*

### Inspected Diagrams & Visual Models

#### Figures 12.3, 12.5 & 12.7 (p. 200) — Interception Chain, Single Pinch Point, and Two-Method Pinch Point in Billing System

- **What it shows:** Fig 12.3 (PDF p. 200) shows a linear chain constructor -> shippingPricer -> getValue -> makeStatement. Fig 12.5 (PDF p. 202) shows effects from Invoice.constructor, shippingPricer, getValue, and Item.shippingCarrier all funneling cleanly through a single pinch point: BillingStatement.makeStatement(). Fig 12.7 (PDF p. 204) expands the scenario with supplier changes touching InventoryControl, narrowing 8+ change points down to a two-method pinch point: makeStatement() + InventoryControl.run().
- **Key insight:** Covering 1–2 pinch-point methods protects 8 underlying methods/fields from regression simultaneously without breaking dependencies on every class upfront.

```text
Fig 12.5 (Single Pinch Point):
  (Invoice.ctor) -> (shippingPricer) -> (Invoice.getValue) --+
                                                             v
                         (Item.shippingCarrier) ----> [BillingStatement.makeStatement()]  <== PINCH POINT!
                                                             |
                                                     <-------+-------> (clients)

Fig 12.7 (Multi-Client Pinch Point Pair):
  8+ changed methods/fields  ==funnel==>  { BillingStatement.makeStatement(), InventoryControl.run() }
```

### Worked Practical Examples

#### Characterizing a Billing Cluster Through BillingStatement.makeStatement()

- **Scenario:** You need to refactor shipping calculation in Invoice, add shippingCarrier to Item, and update per-carrier breakdown in BillingStatement—all three classes currently lack tests.
- **Implementation:** Write characterization tests directly at the pinch point BillingStatement.makeStatement() across representative Invoice/Item combinations, verify mutation sensitivity, perform the multi-class refactoring freely, and then add fine-grained unit tests for Invoice and Item.

```text
@Test void characterizesSimpleBillingStatementPinchPoint() {
    Invoice invoice = new Invoice();
    invoice.addItem(new Item(0, new Money(10)));
    BillingStatement statement = new BillingStatement();
    statement.addInvoice(invoice);
    // Covers Invoice.ctor, shippingPricer, Invoice.getValue, Item, AND makeStatement!
    assertEquals("Item 0: $10.00\nShipping: $2.50\nTotal: $12.50", statement.makeStatement());
}
```

- **Outcome:** All three classes are safely refactored under one fast characterization umbrella before settling into clean per-class unit suites.

### How to Apply

1. Sketch effects outward from all planned change points across the cluster of classes.
2. Look for a narrowing funnel (1–2 methods) where all change effects converge—that is your Pinch Point.
3. If the graph fans out everywhere with no narrowing, split your work into smaller change sets.
4. Write characterization tests at the Pinch Point and prove coverage by deliberately mutating each deep change point to watch tests fail.
5. Refactor the underlying classes freely, then add narrow per-class unit tests and retire oversized pinch-point tests.

- **Where to use:** Coordinated features or structural refactorings spanning 3–6 tightly coupled legacy classes.
- **When to avoid:** Single-method isolated edits where a direct close interception point already exists, or as a permanent excuse to skip unit testing extracted classes.
- **Verification check:** A deliberate 1-line mutation in each underlying class breaks at least one pinch-point test, AND every newly extracted class ends up with its own fast unit test file.

### Engineering Trade-Offs

- **Test at Close Interception Point vs. Higher-Level Pinch Point?** Close interception points localize bugs instantly and require tiny setups, but lock down internal class boundaries. Pinch points permit sweeping internal redesign across several classes at the cost of coarser error localization and heavier setup.
- **Keep Pinch Point tests permanently vs. deleting them after per-class unit tests exist?** Keeping a few fast high-value integration smoke tests is fine, but accumulating dozens of redundant pinch-point tests slows down the unit suite and recreates the Pinch Point Trap. Prune overlapping ones once unit coverage is solid.

### Choosing the Right Test Level: Close Interception Point vs. Pinch Point vs. Full E2E

| Test Point Strategy | Scope Covered | Refactoring Freedom Below | Speed & Localization | Lifecycle Role |
| --- | --- | --- | --- | --- |
| Close Interception Point | 1 class / 1–2 methods | Low across classes, high inside method | Fastest (<5ms), pinpoints exact line | Permanent fast unit-test foundation |
| Pinch Point | Cluster of 3–6 collaborating classes | High — internal classes can be reshaped freely | Fast-Medium (5–30ms), localizes to cluster | Temporary bridge during refactoring; prune later |
| Full End-to-End / System Test | Entire application + real DB/HTTP | Maximum internal freedom | Slow (seconds-minutes), poor error localization | Sparse critical-path release gate |

### Anti-Patterns & AI-Era Traps

- Falling into the Pinch Point Trap: never writing per-class unit tests and letting every test instantiate 10 collaborating classes until the suite crawls.
- LLM Trap: Writing distant controller/API tests for a deep domain change without checking via mutation whether the test actually executes the modified branch.

### Big-Picture Connections

- **arch-hard-parts** (Component Facades & Monolith Modularization): Finding Pinch Points in code directly mirrors locating narrow component entry facades before extracting a modular boundary or microservice.

