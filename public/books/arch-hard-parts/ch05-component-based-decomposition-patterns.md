# SAHP Chapter 5: Component-Based Decomposition Patterns

- **Book:** Software Architecture: The Hard Parts (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edition:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Pages:** pp. 81–130 (PDF 99–148)
- **URL:** https://software-engineering-brain.vercel.app/books/arch-hard-parts/ch05-component-based-decomposition-patterns
- **Verification:** 10/10 (2027-01-01) · Ledger 57/77 extracted

> **Plain-language summary:** Breaking apart a decomposable monolith safely is a disciplined six-pattern refactoring pipeline—not ad-hoc service slicing: (1) Identify and Size Components (split oversized outliers like 33% Reporting via statement counts & std devs), (2) Gather Common Domain Components (consolidate duplicated domain logic like Notification only after verifying CA), (3) Flatten Components (eliminate orphaned classes in root namespaces so every component is a leaf node), (4) Determine Component Dependencies (plot the golf-ball/basketball/airliner radar filtering compile-time shared libraries), (5) Create Component Domains (align namespaces with product owners & lock via ArchUnit), and (6) Create Domain Services (incrementally extract aligned domains into a Service-Based Architecture).

## §5.1 · The Six-Pattern Roadmap, Architecture Stories & Identify and Size Components Pattern (pp. 81–94)

> **Plain idea:** Do not yank services out of a monolith blindly—walk a disciplined six-pattern refactoring pipeline (Figure 5-1) backed by Architecture Stories, starting by cataloging every logical component and measuring its percentage of statements and standard deviations from the mean so oversized blobs (like Sysops Squad's 33% Reporting component) are split into balanced building blocks before anything else.

Chapter 5 operationalizes Component-Based Decomposition through six refactoring patterns (Figure 5-1, p. 82): (1) Identify and Size Components, (2) Gather Common Domain Components, (3) Flatten Components, (4) Determine Component Dependencies, (5) Create Component Domains, and (6) Create Domain Services (producing a Service-Based Architecture, with optional further evolution to Microservices in Chapters 6–7). Crucially, the authors specify WHEN the patterns run sequentially versus individually (p. 82, PDF p. 100): initially, these patterns are used together in sequence when moving a monolithic application to a distributed one, and then individually as maintenance is applied to the monolithic application during migration. To drive structural code changes inside agile iterations without conflating them with routine cleanup, the authors introduce Architecture Stories (sidebar, p. 84): unlike User Stories (new/changed features) or Technical Debt Stories (deferred developer cleanup), an Architecture Story captures urgent structural refactoring tied directly to an architectural characteristic or business driver (e.g., 'As an architect, I need to decouple the payment service to support better extensibility and agility when adding additional payment types').

The first pattern, Identify and Size Components, inventories all logical components (identified via namespaces, package paths, or directory trees) into a 5-column matrix (Table 5-1, pp. 84–86): Component name (self-describing—avoid vague names like 'Ticket Manager'), Component namespace, Percent of overall codebase statements, total Statements, and Files. Why Statements instead of source file count, class count, or lines of code (LOC)? The book's exact rationale (p. 84, PDF p. 102) is that the number of source files, classes, and total LOC are NOT good metrics 'because every programmer designs classes, methods, and functions differently.' A statement is defined as a single complete action performed in source code, usually terminated by a special character: a semicolon in languages such as Java, C, C++, C#, Go, and JavaScript, or a newline in languages such as F#, Python, and Ruby (pp. 84–85). Sizing & refactoring rules (pp. 85–87): generally, component sizes should fall between 1 to 2 standard deviations from the average (mean) component size, with percentages reasonably evenly distributed; the Files column has little to do with overall size but reveals class-structure issues—for example, a component with 18,409 statements in only 2 files is a prime candidate for refactoring into smaller, more contextual classes (p. 86). When resizing a large component, apply functional decomposition or DDD to locate subdomains (e.g., splitting a 22% Trouble Ticket component into Creation, Assignment, Routing, Completion); however, if NO clear subdomains exist within a large component, the explicit rule is: 'leave the component as is' (p. 87).

Three automated holistic CI/CD fitness functions govern this pattern continuously (pp. 87–89): (1) Example 5-1 maintains the component inventory datastore and alerts whenever developers add or remove components; (2) Example 5-2 alerts when any component exceeds a configurable percentage threshold—the book's exact scaling guidance (p. 88, PDF p. 106) is: for a relatively small application with only 10 components, ~30% sufficiently flags an oversized outlier, whereas for a large application with 50 components, ~10% is more appropriate; and (3) Example 5-3 alerts when any component exceeds a threshold number of standard deviations from the mean (example threshold >3 standard deviations) using exact sample standard deviation s = sqrt((1/(N-1)) * sum((x_i - x_bar)^2)) and mean x_bar = (1/N) * sum(x_i). In the Sysops Squad Saga (Tuesday, November 2, 09:12), Addison inventories all 18 components totaling 82,931 statements (Table 5-2) and spots Reporting (ss.reporting) dominating at 33% (27,765 statements, 162 files — Figure 5-2). Working with developer Sydney via an Architecture Story, they split ss.reporting into four balanced components covering its exact functional subtypes (pp. 91–92): Reporting Shared (7%, 5,309 stmts, 20 files — shared utilities, calculators, shared data queries, report distribution, formatters), Ticket Reports (8%, 6,955 stmts, 58 files — ticket demographics, volume per day/week/month, resolution time), Expert Reports (9%, 7,734 stmts, 48 files — expert utilization and distribution), and Financial Reports (9%, 7,767 stmts, 36 files — repair cost, expert cost, profit), turning ss.reporting into a subdomain and yielding 21 balanced components (Table 5-3, Figure 5-3).

### Principle: Inventory and Right-Size Components Before Extracting Anything
- **Rule:** Measure every component by statement count, percentage of codebase, and standard deviations from the mean—and split oversized outliers inside the monolith before analyzing dependencies or extracting services.
- **Rationale:** Extracting an oversized, multi-responsibility component (like 33% Reporting) simply moves a mini-monolith across a network boundary while inflating coupling and skewing every downstream metric.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Introduces the six-pattern component-based decomposition flow (Figure 5-1, p. 83) and distinguishes Architecture Stories from User Stories and Technical Debt Stories (sidebar, p. 84).
- Defines the 5-column component inventory table (Table 5-1, pp. 85–86), rejects file/class/LOC counts because 'every programmer designs classes, methods, and functions differently', defines statements via semicolon (Java, C, C++, C#, Go, JS) vs. newline (F#, Python, Ruby), specifies 1–2 SD sizing, the Files-column clue (18,409 statements in 2 files), 'leave the component as is' when no subdomains exist (p. 87), and calibrates percent caps as ~30% for 10 components vs. ~10% for 50 components (p. 88).
- Provides exact pseudocode for three automated CI/CD fitness functions: inventory tracking (Example 5-1, p. 87), >10% size cap (Example 5-2, p. 88), and >3 standard deviations from mean with exact sample std-dev & mean equations (Example 5-3, pp. 88–89).
- Walks through Sysops Squad Saga (Nov 2, 09:12): 18 components / 82,931 statements (Table 5-2, p. 90), Reporting at 33% / 27,765 statements / 162 files (Figure 5-2, p. 91), split with Sydney into 4 balanced components (Table 5-3 & Figure 5-3, pp. 92–93).

**What we infer:**
- Notice that in Table 5-2, the mean of 18 components is 4,607 statements and sample standard deviation is ~6,036—so Reporting (27,765) sits at 3.84 standard deviations above the mean, tripping BOTH the >10% (Example 5-2) and >3 std dev (Example 5-3) fitness functions simultaneously.

*The code blueprint below reproduces the exact logic of Examples 5-1, 5-2, and 5-3 plus the exact mean & sample standard deviation equations from pp. 87–89.*

### Worked Example (Created): Three Governance Fitness Functions (Examples 5-1, 5-2 & 5-3) + Std Dev Equations
- **Scenario:** Addison automates component inventory and size governance in Sysops Squad's CI/CD pipeline so oversized components like Reporting (33%, 27,765 stmts) never silently re-emerge.
- **Implementation:** Run all three holistic fitness functions on deployment: inventory diff (Ex. 5-1), percentage threshold >10% (Ex. 5-2), and standard deviation threshold >3 (Ex. 5-3).

```text
# Example 5-1: Maintain component inventory (p. 87)
LIST prior_list   = read_from_datastore()
LIST current_list = identify_components(root_directory)
LIST added_list   = find_added(current_list, prior_list)
LIST removed_list = find_removed(current_list, prior_list)
IF added_list NOT EMPTY   { add_to_datastore(added_list);      send_alert(added_list) }
IF removed_list NOT EMPTY { remove_from_datastore(removed_list); send_alert(removed_list) }

# Example 5-2: Component size <= 10% of overall codebase (p. 88)
LIST component_list = identify_components(root_directory)
total_statements    = accumulate_statements(root_directory)
FOREACH component IN component_list {
  percent = accumulate_statements(component) / total_statements
  IF percent > .10 { send_alert(component, percent) }
}

# Example 5-3: Component size <= 3 standard deviations from mean (pp. 88-89)
# Equations:  mean x_bar = (1/N) * sum(x_i)
#             std_dev s  = sqrt( (1/(N-1)) * sum((x_i - x_bar)^2) )
mean    = total_statements / num_components
std_dev = square_root(square_diff_sum / (num_components - 1))
FOREACH component, size IN component_size_map {
  num_std_devs = absolute_value(size - mean) / std_dev
  IF num_std_devs > 3 { send_alert(component, num_std_devs) }
}
```

- **Outcome:** Detects Sysops Squad's Reporting outlier (33%, 3.84 std devs) automatically and verifies that post-split components (Reporting Shared 7%, Ticket 8%, Expert 9%, Financial 9%) all pass below 10%.

### How to Apply
1. Walk the directory/namespace tree to build the 5-column Component Inventory (Name, Namespace, Percent, Statements, Files).
2. Rename vague components (such as *Manager or *Utils) to clarify domain responsibility.
3. Flag components exceeding >10% of codebase or >3 standard deviations from the mean, as well as tiny 1–2% slivers that may be over-fragmented.
4. Write an Architecture Story (tied to a concrete business/architectural driver) to split oversized components into cohesive subcomponents under a subdomain namespace.
5. Wire Examples 5-1, 5-2, and 5-3 into CI/CD as automated holistic fitness functions.
- **Where to use:** Always as Step 1 of Component-Based Decomposition whenever Chapter 4's decomposability analysis confirms the monolith has definable components.
- **When NOT to use:** Skip Component-Based Decomposition altogether if the codebase is a structureless Big Ball of Mud with no definable namespaces/components—use Tactical Forking (Ch. 4) or a clean rewrite instead.
- **Verification:** Sum of statements across all cataloged components matches total application statements (e.g., 82,931 for Sysops Squad). · Zero components exceed your chosen percentage cap (e.g., 10%) or standard deviation threshold without an explicit architectural exception. · Every oversized split converts the former component namespace (e.g., ss.reporting) into a code-free subdomain.

### Trade-Offs & Common Mistakes
- **Gains vs. Costs & Decision Criteria** GAINS: Objective baseline metrics (statements, percent, 1–2 SD target) replace guesswork about which parts of a monolith are bloated.; Architecture Stories secure sprint prioritization by connecting refactoring directly to business drivers rather than vague 'tech debt' cleanup.; Standard-deviation checks adapt automatically as codebase size evolves.. COSTS: Fixed percentage thresholds must be calibrated to total component count (e.g., ~30% fits a small 10-component app, whereas ~10% fits a large 50-component app, p. 88).; Most static analysis tools count statements per file rather than accumulating per component, requiring manual or automated post-processing (p. 85).; Splitting a giant component like Reporting requires real refactoring effort before new visible features ship (and when no clear subdomains exist, leave the component as is, p. 87).. DECISION CRITERIA: Calibrate the percentage cap to application scale (30% at 10 components vs. 10% at 50 components) and pair it with standard-deviation governance (>3 SD alert in Ex. 5-3; 1–2 SD sizing target) plus Files-column inspection (e.g., 18,409 statements in 2 files).
- [Anti-pattern] Measuring component size by source file count, class count, or lines of code (LOC)—which fail because every programmer designs classes, methods, and functions differently (p. 84)—or ignoring a Files-column red flag like 18,409 statements packed into 2 files (p. 86).
- [Anti-pattern] Labeling structural decomposition work as 'Technical Debt Stories,' causing product owners to perpetually deprioritize it behind feature work.
- [Anti-pattern] Leaving vague component names like TicketManager or CoreHelper intact, hiding multi-responsibility bloat.

### Links
- [applies] **fundamentos-arq/ch06-measuring-governing-architecture**: Applies FSA2's holistic automated CI/CD fitness functions directly to component inventory and size thresholds.
- [connects] **arch-hard-parts/ch04-architectural-decomposition**: Executes the Component-Based Decomposition branch selected by Chapter 4's decomposability decision tree (Figure 4-1).

- **Search terms:** component-based decomposition identify and size components architecture stories statements vs LOC standard deviation fitness function ss.reporting 82931 statements Example 5-1 Example 5-2 Example 5-3

---

## §5.2 · Gather Common Domain Components Pattern (Consolidation vs. Coupling Trade-Off) (pp. 94–101)

> **Plain idea:** Before turning components into services, scan for duplicated domain capabilities (like audit or customer notification) scattered across namespaces—not technical plumbing like logging—and weigh eliminating duplication against the resulting afferent coupling (CA) increase on the consolidated component.

Step 2 of the pipeline—Gather Common Domain Components—identifies duplicated business/domain functionality spread across multiple components and decides whether to consolidate it into a single shared component (which may later become a shared library or a shared domain service). Crucially, the authors define the exact scope distinction (p. 94, PDF p. 112): shared DOMAIN functionality is part of business processing logic (such as notification, data formatting, and data validation) and is common to ONLY SOME PROCESSES, whereas shared INFRASTRUCTURE functionality is operational in nature (such as logging, metrics gathering, and security) and is common to ALL PROCESSES. Two practical identification clues (pp. 94–95): (1) Shared classes or a common inheritance structure used across components—exemplified by an SMTPConnection class file used by five classes located across different namespaces, signaling duplicated email notification logic; and (2) Repeated leaf names in namespaces—illustrated by Ticket Auditing (penultimate.ss.ticket.audit), Billing Auditing (penultimate.ss.billing.audit), and Survey Auditing (penultimate.ss.survey.audit) consolidating into penultimate.ss.shared.audit.

Two automated fitness functions assist manual review continuously (pp. 95–97): (1) Example 5-4 inspects the last node (leaf name) of every component namespace and alerts when two or more components share the same leaf name, using a datastore exclusion file to silence false positives that are NOT common domain logic—specifically exemplified by multiple namespaces ending in .calculate or .validate (p. 95, PDF p. 113); and (2) Example 5-5 scans source filenames across all components and alerts whenever the same source file name appears in more than one component (again with an exclusion list). Neither heuristic is 100% foolproof—similar code can hide under distinct names—so architectural review remains essential.

In the Sysops Squad Saga (Friday, November 5, 10:34), Addison inspects Table 5-3 and identifies three notification components with duplicated customer-messaging code (Table 5-4, Figure 5-4): Customer Notification (ss.customer.notification — general notification), Ticket Notify (ss.ticket.notify — notify that expert is en route), and Survey Notify (ss.survey.notify — send survey email). When Austen raises a sharp architectural objection—that consolidating them might spike incoming coupling—Addison performs an explicit Afferent Coupling (CA) trade-off analysis: before consolidation (Table 5-5), Customer Notification has CA=2 (Billing Payment, Support Contract), Ticket Notify has CA=2 (Ticket, Ticket Route), and Survey Notify has CA=1 (Survey); after consolidation into Notification (ss.notification, Table 5-6), CA becomes 5 (all five callers). Because total system-wide afferent coupling for customer notification stayed constant at 5 (rather than multiplying) and a single owner simplifies email/SMS template changes, both architects approve consolidating into ss.notification, bringing the monolith from 21 to 19 components (Figure 5-5, Table 5-7).

### Principle: Verify Afferent Coupling (CA) Before Consolidating Common Domain Logic
- **Rule:** Consolidate duplicated domain functionality only after measuring before/after afferent coupling (CA) and confirming the single shared component will not become an overly coupled bottleneck.
- **Rationale:** Blindly obeying DRY across domain boundaries trades code duplication for tight fan-in coupling; quantifying CA makes the exact trade-off visible before refactoring.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Defines shared domain logic (business processing like notification, formatting, validation—common to ONLY SOME processes) vs. shared infrastructure logic (operational like logging, metrics gathering, security—common to ALL processes), gives the SMTPConnection shared-class/inheritance clue across 5 classes, the exact .audit example (penultimate.ss.{ticket,billing,survey}.audit -> penultimate.ss.shared.audit), and .calculate / .validate exclusion-list false positives (pp. 94–95).
- Provides pseudocode for leaf-node duplicate detection with datastore exclusion list (Example 5-4, pp. 95–96) and duplicate source-file detection across components (Example 5-5, pp. 96–97).
- Documents Sysops Squad Saga (Nov 5, 10:34): 3 duplicated notification components (Table 5-4, Figure 5-4), Austen's coupling concern, before/after CA analysis 2+2+1 -> 5 (Tables 5-5 & 5-6, p. 99), and consolidated 19-component result (Figure 5-5, Table 5-7, pp. 100–101).

**What we infer:**
- Note why Addison & Austen's CA check matters even more later in Chapter 5 and Chapter 8: a consolidated ss.notification component with CA=5 will eventually sit in a Shared domain service (or shared library), meaning every change to its contract impacts 5 callers across Billing, Support Contract, Ticket, and Survey.

*The blueprint below reproduces the exact logic of Examples 5-4 and 5-5 (pp. 95–97) alongside the exact CA consolidation tally from Tables 5-5 and 5-6 (p. 99).*

### Worked Example (Created): Duplicate Leaf & Source-File Fitness Functions (Examples 5-4 & 5-5) + Notification CA Audit
- **Scenario:** Detect duplicated domain responsibilities across namespaces and audit whether merging three Sysops Squad notification components degrades overall coupling.
- **Implementation:** Run Examples 5-4 and 5-5 to surface candidate duplicates, then tabulate before/after CA before approving consolidation.

```text
# Example 5-4: Find common namespace leaf node names (pp. 95-96)
LIST excluded_leaf_node_list = read_datastore()
FOREACH component IN identify_components(root_directory) {
  leaf_name = get_last_node(component)
  IF leaf_name IN leaf_node_list AND leaf_name NOT IN excluded_leaf_node_list {
    ADD component TO common_component_list
  } ELSE { ADD leaf_name TO leaf_node_list }
}
IF common_component_list NOT EMPTY { send_alert(common_component_list) }

# Example 5-5: Find common source files across components (pp. 96-97)
FOREACH source_file IN source_file_list {
  count = number_of_components_containing(source_file, component_source_file_map)
  IF count > 1 AND source_file NOT IN excluded_source_file_list {
    ADD source_file TO common_source_file_list
  }
}
IF common_source_file_list NOT EMPTY { send_alert(common_source_file_list) }

# Sysops Squad CA Trade-Off Audit (Tables 5-5 & 5-6, p. 99):
#   BEFORE: Customer Notification (CA=2) + Ticket Notify (CA=2) + Survey Notify (CA=1) => Total CA = 5
#   AFTER:  Notification (ss.notification) => CA = 5 (Billing Payment, Support Contract, Ticket, Ticket Route, Survey)
```

- **Outcome:** Consolidating eliminates 3x duplicated customer-notification code while keeping aggregate afferent coupling flat at CA = 5.

### How to Apply
1. Scan the component inventory for repeated leaf names (.notify, .audit, .export) and repeated source file names (Examples 5-4 & 5-5).
2. Filter out infrastructure/operational plumbing (logging, monitoring, generic security)—focus strictly on shared domain logic.
3. Inspect source code inside candidate components to confirm true functional duplication rather than mere naming coincidence.
4. Measure before and after Afferent Coupling (CA) on the proposed consolidated component.
5. If CA remains manageable, create an Architecture Story to merge into a single component; if CA spikes excessively or contexts diverge, intentionally leave them duplicated and record exclusions in the fitness function datastore.
- **Where to use:** Immediately after Step 1 (Identify & Size) so duplicated domain components are merged before flattening and dependency analysis.
- **When NOT to use:** Do not consolidate when two same-named components represent genuinely distinct bounded contexts (e.g., Customer in Billing vs. Customer in Shipping) or when merging creates a massive fan-in bottleneck (CA=20+).
- **Verification:** Before/after CA table documented for every consolidated component. · Intentional non-duplicates added to datastore exclusion lists so Examples 5-4 & 5-5 produce zero false-positive alert fatigue. · Component inventory updated (e.g., Sysops Squad reduced cleanly from 21 to 19 components in Table 5-7).

### Trade-Offs & Common Mistakes
- **Gains vs. Costs & Decision Criteria** GAINS: Eliminates duplicated domain rules and bug fixes across multiple components.; Establishes a single consistent home for cross-domain capabilities (e.g., customer notifications) before service extraction.; Reduces total component count and avoids spawning three near-identical services later.. COSTS: Concentrates afferent coupling (CA) onto a single shared component, increasing blast radius of contract changes.; Introduces a future reuse decision (shared library vs. shared service — Chapter 8) once services become distributed.; Name-based fitness functions (Ex. 5-4 & 5-5) can miss functionally identical code hidden under different class names.. DECISION CRITERIA: Consolidate when domain behavior is truly shared, evolves under one policy, and resulting CA stays modest; duplicate intentionally when bounded contexts evolve independently or CA would create a central coupling magnet.
- [Anti-pattern] Consolidating common domain logic without checking whether CA turns the new component into a single point of failure/coupling.
- [Anti-pattern] Conflating technical infrastructure libraries (logging, serialization) with shared domain components during Step 2.
- [Anti-pattern] Treating Example 5-4/5-5 alerts as automatic refactor orders instead of human-verified architectural signals.

### Links
- [connects] **arch-hard-parts/ch08-reuse-patterns**: Components consolidated in Chapter 5 directly feed Chapter 8's trade-off analysis between Code Replication, Shared Libraries, Shared Services, and Sidecars.
- [applies] **pragmatic-programmer/ch02-a-pragmatic-approach**: Tempers naive DRY ('Don't Repeat Yourself') by demonstrating that in distributed architecture, bounded-context independence often outweighs eliminating superficial duplication.

- **Search terms:** gather common domain components afferent coupling CA ss.notification Customer Notification Ticket Notify Survey Notify Example 5-4 Example 5-5 domain vs infrastructure logic

---

## §5.3 · Flatten Components Pattern (Leaf-Node Rule, Orphaned Classes & Downward vs. Upward Flattening) (pp. 101–111)

> **Plain idea:** Define a component strictly as a namespace leaf node—never nest source code inside parent ('root') namespaces that also have child components. Eliminate every 'orphaned class' either by collapsing a trivial child downward into the parent or by raising orphaned parent classes upward into new sibling leaf components (including a dedicated .shared/.sharedcode leaf for shared utilities).

When components are built on top of other components—creating visual namespace 'hills' (Figure 5-6)—service extraction breaks down because boundaries become ambiguous: should ss.survey and ss.survey.templates become one service or two? Step 3 (Flatten Components) solves this dilemma with a crisp structural invariant: a component is ONLY the last node (leaf node) of a namespace/directory tree. Any parent namespace extended by child namespaces (like ss.survey or ss.ticket) is a root namespace (subdomain), and any source files residing directly inside that root namespace are orphaned classes (Table 5-8, Figure 5-6).

There are exactly two ways to eliminate orphaned classes: (1) Flatten downward—collapse the child namespace's classes into the parent so the parent becomes a single leaf-node component (Figure 5-7, moving .templates into .survey); or (2) Flatten upward—move the orphaned classes out of the root namespace up into new peer leaf-node components (Figure 5-8, creating .create and .process beside .templates so .survey becomes a pure code-free subdomain). Crucially, developers often leave shared interfaces, abstract classes, or utilities inside the root namespace (Figure 5-9)—the authors forbid this! Shared code in a root namespace is STILL orphaned classes and must be moved into its own leaf component (e.g., ss.survey.shared, Figure 5-10). Picking a unique leaf name unused elsewhere in the domain—such as .sharedcode or .commoncode—unlocks TWO critical migration-feasibility metrics (p. 106, PDF p. 124): (a) Percentage of shared source code across the application: for example, if the sum of statements across all namespaces ending in .sharedcode reaches 45% of the overall source code, moving to a distributed architecture will likely produce too many shared libraries and become a shared-library dependency nightmare; and (b) Total count of components ending in .sharedcode: predicts how many shared libraries (JAR, DLL, etc.) or shared services will result from breaking apart the monolith.

Example 5-6 provides the automated CI/CD fitness function governing this rule: walk every node in every component namespace and alert whenever any non-leaf node contains source code (p. 107). In the Sysops Squad Saga (Wednesday, November 10, 11:10), Addison audits Table 5-7 and flags two root namespaces holding orphaned classes (Figure 5-11, Table 5-9): Ticket (ss.ticket — 45 orphaned files, 7,009 statements, above Ticket Assign & Ticket Route) and Survey (ss.survey — 5 orphaned files, 2,204 statements, above Survey Templates with 7 files / 1,672 statements). Collaborating with developer Sydney, Addison applies BOTH strategies contextually: (a) for Ticket, high complexity and frequent changes in Ticket Assign justify flattening UPWARD—raising the 45 orphaned files into three new leaf components (Ticket Shared ss.ticket.shared, Ticket Maintenance ss.ticket.maintenance, Ticket Completion ss.ticket.completion) alongside Ticket Assign and Ticket Route (Table 5-10); (b) for Survey, low volatility and a chat with Skyler (the developer who created ss.survey.templates simply because 'it just seemed like a good idea at the time') justify flattening DOWNWARD—folding the 7 template files into ss.survey and deleting ss.survey.templates (Table 5-11). The result (Figure 5-12, Table 5-12) is 20 completely flat leaf-node components with zero orphaned classes.

### Principle: The Leaf-Node Component Invariant (Zero Code in Root Namespaces)
- **Rule:** Source code may reside ONLY in leaf-node namespaces—never in parent/root namespaces that have subpackages, not even for shared interfaces or helper classes.
- **Rationale:** A flat leaf-node topology guarantees an unambiguous 1:1 mapping from directory paths to architectural components, making automated sizing, dependency graphing, and service extraction deterministic.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Defines leaf-node components, root namespaces, and orphaned classes with the Survey example (Table 5-8, Figure 5-6, pp. 102–103).
- Illustrates both downward flattening (Figure 5-7, p. 104) and upward flattening (Figure 5-8, p. 105), explicitly ruling that shared code in root namespaces is still orphaned (Figure 5-9, p. 105) and recommending dedicated .shared / .sharedcode / .commoncode leaf nodes for automated shared-code percentage metrics (Figure 5-10, p. 106).
- Provides Example 5-6 pseudocode alerting whenever a non-leaf namespace node contains source files (p. 107).
- Walks through Sysops Squad Saga (Nov 10, 11:10): Ticket (45 files, 7,009 stmts) raised upward into 3 new components (Ticket Shared, Maintenance, Completion) with Sydney (Tables 5-9 & 5-10), Survey Templates (7 files, 1,672 stmts created by Skyler) collapsed downward into ss.survey (Table 5-11), resulting in 20 flat components (Figure 5-12, Table 5-12, pp. 108–111).
- Specifies two shared-code migration-feasibility metrics using a unique leaf suffix (.sharedcode / .commoncode, p. 106, PDF p. 124): (1) total shared-code statement percentage (warning that 45% predicts a shared-library dependency nightmare) and (2) count of components ending in .sharedcode (predicting total shared libraries like JAR/DLL or shared services).

**What we infer:**
- Skyler's remark ('It just seemed like a good idea at the time') illustrates how ad-hoc developer sub-packaging silently creates artificial component hills that inflate architectural complexity unless governed by Example 5-6.

*The blueprint below reproduces Example 5-6 (p. 107) and contrasts Sysops Squad's upward (Ticket) and downward (Survey) flattening outcomes from Tables 5-10 and 5-11.*

### Worked Example (Created): Root-Namespace Fitness Function (Example 5-6) + Upward (Ticket) vs. Downward (Survey) Flattening
- **Scenario:** Enforce the leaf-node invariant across Sysops Squad and resolve orphaned classes in ss.ticket (45 files) and ss.survey (5 files).
- **Implementation:** Run Example 5-6 on the codebase, interview developers about volatility/reasons for subpackages, and flatten Ticket upward while flattening Survey downward.

```text
# Example 5-6: Find source code in non-leaf (root) namespaces (p. 107)
LIST component_list = identify_components(root_directory)
FOREACH component IN component_list {
  LIST component_node_list = get_nodes(component)
  FOREACH node IN component_node_list {
    IF contains_code(node) AND NOT last_node(component_node_list) {
      send_alert(component)
    }
  }
}

# Sysops Squad Flattening Decisions (Tables 5-9, 5-10, 5-11, 5-12):
#   1. UPWARD (high complexity & volatility in Ticket Assign):
#      ss.ticket (45 orphaned files) -> ss.ticket.shared, ss.ticket.maintenance, ss.ticket.completion
#      (alongside existing ss.ticket.assign & ss.ticket.route => 5 flat leaf nodes)
#   2. DOWNWARD (low churn; Skyler created .templates without strong reason):
#      ss.survey.templates (7 files) folded into ss.survey (5 files) => 1 flat leaf node (12 files)
```

- **Outcome:** Produces 20 clean, flat leaf-node components (Table 5-12) ready for accurate component dependency graphing in Step 4.

### How to Apply
1. Run Example 5-6 (or inspect directory paths) to list every root namespace that holds source files while also having child namespaces.
2. For each flagged root namespace, check size, code churn, and developer rationale for the child subpackages.
3. If the subpackage is small, low-churn, and lacks independent deployment rationale, flatten DOWNWARD (merge child code into parent).
4. If the orphaned parent code is large or subcomponents have distinct volatility/scaling needs, flatten UPWARD (move orphaned code into new cohesive leaf components).
5. Move any shared interfaces/helpers out of the root namespace into a dedicated leaf node named consistently (e.g., .sharedcode or .commoncode) and re-run Example 5-6 until zero alerts fire.
- **Where to use:** As Step 3 of Component-Based Decomposition, right after consolidating common domain components and strictly BEFORE generating component dependency graphs.
- **When NOT to use:** Do not flatten upward into dozens of tiny 1–2 file leaf components; keep Step 1's component-size balance in mind so you do not create nano-components.
- **Verification:** Example 5-6 reports zero non-leaf namespaces containing source files. · Zero shared interfaces or utility classes remain parked in root/subdomain namespaces. · Every namespace in the updated inventory (Table 5-12) is a true leaf node.

### Trade-Offs & Common Mistakes
- **Gains vs. Costs & Decision Criteria** GAINS: Eliminates ambiguity about component boundaries and enables accurate dependency graphing.; Dedicated .sharedcode/.commoncode leaf nodes make hidden shared-code coupling directly measurable as a percentage of the monolith.; Prevents 'nested service' confusion during downstream service extraction.. COSTS: Requires modifying package/namespace declarations and import statements across existing files (and tests).; Flattening upward increases total component count (Sysops Squad went from 19 to 20 components), adding more nodes to govern.. DECISION CRITERIA: Choose downward flattening for small, stable, artificially split subpackages; choose upward flattening for large, volatile, multi-responsibility root namespaces.
- [Anti-pattern] Exempting 'just interfaces and DTOs' from the leaf-node rule and leaving them inside root namespaces (Figure 5-9).
- [Anti-pattern] Preserving legacy subpackages purely out of inertia ('it seemed like a good idea at the time') without verifying volatility or business justification.
- [Anti-pattern] Running dependency analysis on unflattened 'hills,' which blurs parent vs. child coupling.

### Links
- [applies] **clean-architecture/ch13-component-cohesion**: Applies Common Closure (CCP) and Common Reuse (CRP) principles when deciding whether to collapse subpackages downward or elevate orphaned classes upward.
- [applies] **aposd/ch04-modules-should-be-deep**: Flattening artificial shallow subpackages like ss.survey.templates aligns with Ousterhout's warning against shallow modules that add interface complexity without hiding real complexity.

- **Search terms:** flatten components leaf node root namespace orphaned classes flatten upward flatten downward sharedcode Example 5-6 ss.ticket.shared Skyler

---

## §5.4 · Determine Component Dependencies Pattern (Golf Ball / Basketball / Airliner Radar & Governance) (pp. 111–120)

> **Plain idea:** Ignore messy dependencies INSIDE a component and graph ONLY cross-component dependencies (Example 5-7) to answer three executive questions—is migration feasible, is effort a golf ball / basketball / airliner, and should we refactor or rewrite? Filter out compile-time shared libraries (which stay libraries, not remote services) so you see true runtime domain coupling.

Step 4 (Determine Component Dependencies) answers the three questions stakeholders always ask before funding a monolith migration (p. 111): (1) Is it feasible to break apart the existing monolithic application? (2) What is the rough overall level of effort? (3) Should this be a refactoring of existing code or a rewrite? Critically, only INTER-component dependencies matter here (e.g., Example 5-7 where ss.survey.CustomerSurvey calls ss.notification.CustomerNotification.send — an efferent dependency for Survey and an afferent dependency for Notification); tangled classes INSIDE a single component do not impede service extraction because the entire component moves together.

Visualizing the component dependency matrix as a circular graph acts as architectural radar (pp. 113–116), expressed in a pragmatic CIO sizing scale—golf ball, basketball, or airliner (and if airliner, whether an Embraer 190 regional jet or a Boeing 787 Dreamliner!): (a) Figure 5-13 (Golf Ball): minimal dependencies (e.g., 1 line across 18 components) -> Feasible: Yes / Effort: Golf ball / Strategy: Refactoring; (b) Figure 5-14 (Basketball): heavy asymmetric coupling (typical enterprise monolith) -> Feasible: Maybe / Effort: Basketball / Strategy: Mixed refactor of clean components + targeted rewrite of tangled clusters; (c) Figure 5-15 (Airliner): dense all-to-all spiderweb -> Feasible: No / Effort: Airliner / Strategy: Total rewrite. Dependency refactoring via component splitting (p. 116, PDF p. 134): analyzing afferent (CA), efferent (CE), and total coupling (CT = CA + CE) reveals concrete refactoring opportunities BEFORE breaking apart the application. Many times, breaking apart a component CAN REDUCE the level of coupling of that component: for example, suppose component A has CA = 20 (20 other components depend on it), yet 14 of those callers need only a small subset of A's functionality. Breaking component A into component A1 (containing the smaller, heavily coupled functionality, CA = 14) and component A2 (containing the majority of the functionality) reduces afferent coupling on the bulk component A2 from 20 down to 6!

Two automated fitness functions govern dependencies (pp. 117–118): (1) Example 5-8 computes total incoming + outgoing cross-component dependencies per component and alerts if total exceeds a ceiling (e.g., >15, set higher than initial counts as a guardrail against creeping coupling); and (2) Example 5-9 uses ArchUnit in Java to forbid specific undesired cross-component calls (noClasses().that().resideInAPackage('..ss.ticket.maintenance..').should().accessClassesThat().resideInAPackage('..ss.expert.profile..')). In the Sysops Squad Saga (Monday, November 15, 09:45), Addison generates the 20-component dependency ring via an IDE plug-in (Figure 5-16) and initially feels discouraged by all the lines—until noticing that six of the lines come from Ticket shared (to Ticket completion, route, assign) and Reporting shared (to Ticket, Expert, Financial reports), which are compile-time shared libraries (interfaces, helpers, entities) rather than runtime services. Filtering those two shared-library nodes out produces Figure 5-17: only 6 clean runtime dependencies across 18 core components (4 into Notification from Billing payment, Survey, Ticket completion, and Ticket assign, plus Ticket route <-> Ticket assign and Expert profile <-> Ticket assign)—confirming Sysops Squad is a strong, feasible refactoring candidate!

### Principle: Graph Inter-Component Coupling and Filter Compile-Time Shared Libraries Before Judging Feasibility
- **Rule:** Evaluate migration feasibility strictly on cross-component runtime dependencies—ignoring internal intra-component tangles and filtering out compile-time shared-library components.
- **Rationale:** Internal component tangles move intact with their component, and compile-time libraries stay packaged libraries; only cross-component runtime dependencies turn into painful distributed calls.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Frames the 3 executive migration questions (feasibility, rough effort, refactor vs. rewrite) and shows cross-component dependency detection via Example 5-7 (pp. 111–113).
- Introduces the visual dependency ring radar and CIO sizing metaphor (golf ball Fig. 5-13, basketball Fig. 5-14, airliner — Embraer 190 vs. Boeing 787 Dreamliner — Fig. 5-15, pp. 113–116).
- Demonstrates how splitting a heavily coupled component A (CA=20) into A1 (small coupled subset, CA=14) and A2 (majority of functionality, CA=6) reduces afferent coupling on A2 before migration (p. 116, PDF p. 134).
- Provides Example 5-8 (total dependencies >15 cap, p. 117) and Example 5-9 (ArchUnit rule blocking ss.ticket.maintenance -> ss.expert.profile, p. 118).
- Walks through Sysops Squad Saga (Nov 15, 09:45): full 20-component ring (Figure 5-16, p. 119) vs. filtered 18-component ring without Ticket shared & Reporting shared (Figure 5-17, p. 120).

**What we infer:**
- Using IDE dependency matrices (IntelliJ DSM, JDepend, NDepend, Sonargraph, Structure101) takes minutes and can save months of wasted sprint capacity when a codebase turns out to be an 'airliner' (Figure 5-15).

*The blueprint below reproduces Examples 5-7, 5-8, and 5-9 verbatim in structure from pp. 112, 117, and 118.*

### Worked Example (Created): Cross-Component Coupling Detection & Governance (Examples 5-7, 5-8 & 5-9)
- **Scenario:** Identify cross-namespace calls, cap total per-component dependencies at 15, and enforce forbidden cross-component access in CI using ArchUnit.
- **Implementation:** Combine dependency inspection (Ex. 5-7), total dependency ceiling fitness function (Ex. 5-8), and ArchUnit architectural unit test (Ex. 5-9).

```text
// Example 5-7: Cross-component dependency (Survey -> Notification, p. 112)
namespace ss.survey
class CustomerSurvey {
  function createSurvey { ... }
  function sendSurvey {
    ss.notification.CustomerNotification.send(customer_id, survey) // Ce for Survey, Ca for Notification
  }
}

# Example 5-8: Limit total incoming + outgoing dependencies per component (p. 117)
FOREACH component, component_source_file_list IN component_source_file_map {
  FOREACH source_file IN component_source_file_list {
    incoming_count = used_by_other_components(source_file, component_source_file_map)
    outgoing_count = uses_other_components(source_file)
    total_count    = incoming_count + outgoing_count
  }
  IF total_count > 15 { send_alert(component, total_count) }
}

// Example 5-9: ArchUnit rule restricting component dependencies (p. 118)
public void ticket_maintenance_cannot_access_expert_profile() {
  noClasses().that()
    .resideInAPackage("..ss.ticket.maintenance..")
    .should().accessClassesThat()
    .resideInAPackage("..ss.expert.profile..")
    .check(myClasses);
}
```

- **Outcome:** Prevents coupling regression during migration and gives leadership an indisputable visual feasibility verdict (Fig. 5-17).

### How to Apply
1. Generate an inter-component dependency graph on the flattened leaf components from Step 3 using an IDE plug-in or static analyzer.
2. Separate compile-time shared-library components (entities, interfaces, helpers) from runtime domain components and inspect both views (Figures 5-16 and 5-17).
3. Classify the filtered graph as Golf Ball (refactor), Basketball (selective refactor + rewrite), or Airliner (keep monolith or full rewrite) and report the 3 answers to stakeholders.
4. Add automated guardrails: a total dependency ceiling (Example 5-8) and explicit forbidden-dependency ArchUnit/NetArchTest rules (Example 5-9).
- **Where to use:** As Step 4 right after flattening components—serving as the formal Go/No-Go feasibility gate before committing to domain restructuring and service extraction.
- **When NOT to use:** Do not run this before Step 3 (Flatten Components), because unflattened root namespaces distort afferent/efferent counts.
- **Verification:** Both raw (with shared libs) and filtered (core runtime) dependency rings reviewed. · All 3 feasibility questions explicitly answered and backed by the visual diagram. · ArchUnit / CI dependency ceiling rules pass in build pipeline.

### Trade-Offs & Common Mistakes
- **Gains vs. Costs & Decision Criteria** GAINS: Provides a fast, objective Go/No-Go radar before teams spend months attempting an impossible 'airliner' refactor.; Separating compile-time shared libraries from runtime calls avoids false panic over benign helper references.; ArchUnit rules lock in clean boundaries so feature teams cannot re-tangle components mid-migration.. COSTS: Static analysis detects compile-time code dependencies, NOT hidden runtime database-table coupling (which requires Chapter 6's data decomposition analysis) or reflection/dynamic dispatch.; Setting the dependency ceiling too low (Example 5-8) causes alert noise on legitimately shared hubs like Notification.. DECISION CRITERIA: Proceed to Step 5 when the filtered runtime ring shows clean clusters (Golf Ball or selective Basketball); halt and reconsider rewrite/monolith when the ring forms an Airliner web.
- [Anti-pattern] Jumping straight into microservice extraction without ever plotting a component dependency matrix.
- [Anti-pattern] Leaving a high-CA component monolithic when a small subset causes most fan-in (e.g., failing to split CA=20 into A1=14 and bulk A2=6 before service extraction, p. 116).
- [Anti-pattern] Abandoning a clean refactoring candidate because compile-time shared libraries made the unfiltered dependency diagram look dense.

### Links
- [connects] **arch-hard-parts/ch02-discerning-coupling**: Maps static code dependencies here before Chapter 6 addresses database coupling and Chapters 9–11 address dynamic/operational coupling.
- [applies] **legacy-code/ch09-cant-get-class-into-test-harness**: When a 'Basketball' diagram reveals tightly coupled clusters, Feathers's seam and dependency-breaking techniques help untangle individual boundaries safely.

- **Search terms:** determine component dependencies golf ball basketball airliner Embraer 190 Boeing 787 ArchUnit Example 5-7 Example 5-8 Example 5-9 shared libraries filter dependency matrix

---

## §5.5 · Create Component Domains Pattern (Namespace Alignment, ArchUnit Domain Locks & Sysops Squad's 5 Domains) (pp. 120–126)

> **Plain idea:** Because a coarse-grained service usually owns multiple components (1-to-many), group logically related leaf components under explicit Domain namespace nodes inside the monolith FIRST (e.g., ss.<domain>.<subdomain>.<component>, Figure 5-18), align with product owners, and lock allowed domains via ArchUnit (Example 5-10) before pulling a single service out.

In real distributed architectures—especially Service-Based Architecture—the relationship between a service and components is typically one-to-many, not one-to-one. Step 5 (Create Component Domains) logically groups related components into coarse-grained domains inside the monolith by aligning their second namespace node (Figure 5-18: ss [Application] . customer [Domain] . billing [Subdomain] . payment [Component] . MonthlyBilling [Class]). For example, Tables 5-13 and 5-14 show refactoring ss.billing.payment, ss.billing.history, and ss.supportcontract under ss.customer.* (creating a Billing subdomain ss.customer.billing.* alongside ss.customer.profile and ss.customer.supportcontract).

Once namespaces align to domains, Example 5-10 governs them automatically in CI/CD via ArchUnit's restrict_domains() rule: classes().should().resideInAPackage('..ss.ticket..').orShould().resideInAPackage('..ss.customer..').orShould().resideInAPackage('..ss.admin..').check(myClasses). Any developer who accidentally adds a stray root package outside approved domains immediately fails the build!

In the Sysops Squad Saga (Thursday, November 18, 13:15), Addison and Austen collaborate with product owner Parker to define five business-aligned domains across all 20 components (Figure 5-19): (1) Ticket domain (ss.ticket, 8 components, Table 5-15)—absorbing KB Maint (ss.ticket.kb.maintenance), KB Search (ss.ticket.kb.search), and Survey (ss.ticket.survey) alongside the five existing ss.ticket.* components; (2) Customer domain (ss.customer, 4 components, Table 5-16)—moving Billing Payment & History under ss.customer.billing.* and Support Contract to ss.customer.supportcontract alongside ss.customer.profile; (3) Reporting domain (ss.reporting, 4 components, Table 5-17)—already 100% aligned from Step 1, requiring zero changes; (4) Admin domain (ss.admin, 2 components, Table 5-18)—moving Expert Profile (renamed from ss.expert.profile to ss.admin.experts to avoid an unnecessary Expert subdomain) and User Maintenance (ss.users -> ss.admin.users); and (5) Shared domain (ss.shared, 2 components, Table 5-18)—moving Login (ss.login -> ss.shared.login; note the printed book's Table 5-18 contains a minor print typo 'aa.shared.login') and Notification (ss.notification -> ss.shared.notification). Each domain refactoring is executed cleanly via its own Architecture Story inside the monolith.

### Principle: Align Component Domains Inside the Monolith With Business Owners Before Extracting Services
- **Rule:** Encode agreed business domains in the namespace hierarchy (app.domain.[subdomain].component) and enforce them via ArchUnit across the entire monolith before moving any domain out-of-process.
- **Rationale:** Moving a component like Survey between domains inside a monolith is a cheap IDE rename; moving it between separately deployed services after extraction requires distributed contract, deployment, and data migrations.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Explains the 1-to-many relationship between services and components and the 5-level namespace anatomy Application.Domain.Subdomain.Component.Class (Figure 5-18, p. 121).
- Demonstrates Customer domain namespace refactoring (Tables 5-13 & 5-14, pp. 121–122) and provides ArchUnit governance code restrict_domains() (Example 5-10, p. 123).
- Walks through Sysops Squad Saga (Nov 18, 13:15) with product owner Parker defining all 5 domains (Figure 5-19, p. 124) and exact namespace refactorings across Tables 5-15 (Ticket, 8 comps), 5-16 (Customer, 4 comps), 5-17 (Reporting, 4 comps, no change), and 5-18 (Admin & Shared, 4 comps; explicitly noting Expert Profile -> ss.admin.experts to avoid an unnecessary subdomain, pp. 125–126).

**What we infer:**
- Notice two subtle editorial errata in the 1st-edition print text on pp. 125–126: p. 125 prose briefly mentions 'billing and survey' under Customer right above Table 5-16 (which actually lists Billing & Support Contract—Survey belongs to Ticket in Table 5-15!), and Table 5-18 prints 'aa.shared.login' instead of 'ss.shared.login'. Recording both transparently prevents confusion for readers cross-checking the printed book.

*The blueprint below reproduces Example 5-10 (p. 123) and summarizes Sysops Squad's 5-domain mapping across all 20 components from Tables 5-15 through 5-18.*

### Worked Example (Created): ArchUnit Domain Enforcement (Example 5-10) & Five-Domain Namespace Map
- **Scenario:** Lock Sysops Squad's five product-owner-approved domains in CI so no rogue namespaces drift outside ss.ticket, ss.customer, ss.reporting, ss.admin, or ss.shared.
- **Implementation:** Apply Example 5-10's ArchUnit package whitelist alongside the exact namespace moves in Tables 5-15 through 5-18.

```text
// Example 5-10: ArchUnit code for governing domains within an application (p. 123)
public void restrict_domains() {
  classes()
    .should().resideInAPackage("..ss.ticket..")
    .orShould().resideInAPackage("..ss.customer..")
    .orShould().resideInAPackage("..ss.admin..")
    // Extend in Sysops Squad with .orShould().resideInAPackage("..ss.reporting..")
    // and .orShould().resideInAPackage("..ss.shared..")
    .check(myClasses);
}

# Sysops Squad 5-Domain Alignment (20 components total, Tables 5-15..5-18):
#   ss.ticket.*    (8): kb.maintenance, kb.search, shared, maintenance, completion, assign, route, survey
#   ss.customer.*  (4): billing.payment, billing.history, profile, supportcontract
#   ss.reporting.* (4): shared, tickets, experts, financial
#   ss.admin.*     (2): experts (from ss.expert.profile), users (from ss.users)
#   ss.shared.*    (2): login (ss.shared.login), notification (ss.shared.notification)
```

- **Outcome:** Every single class in the monolith now sits inside one of five well-governed business domains, making Step 6's service extraction clean and mechanical.

### How to Apply
1. Sit down with product owners / domain experts (not architects alone) to group all flattened components into cohesive business domains.
2. Draw the bordered domain map over the monolith (Figure 5-19) and verify every component belongs to exactly one domain.
3. Create one Architecture Story per domain to refactor namespaces into <app>.<domain>.[<subdomain>].<component>, trimming unnecessary single-child subdomains (like ss.expert.profile -> ss.admin.experts).
4. Add ArchUnit / NetArchTest restrict_domains() governance (Example 5-10) in CI to forbid unapproved top-level packages.
- **Where to use:** As Step 5 whenever Step 4's dependency radar confirms the monolith is feasible to decompose—and even if you decide to keep a modular monolith rather than extracting distributed services!
- **When NOT to use:** Do not invent domains solely from technical layers (ss.controllers, ss.services, ss.daos)—domains must reflect business capabilities (domain partitioning, FSA2 Ch. 2).
- **Verification:** 100% of components mapped into agreed domains with zero stragglers. · Product owner signed off on cross-cutting placements (e.g., KB and Survey inside Ticket). · Example 5-10 ArchUnit test passes in CI covering every approved domain.

### Trade-Offs & Common Mistakes
- **Gains vs. Costs & Decision Criteria** GAINS: Creates a clean modular monolith immediately—yielding agility and clarity even before paying any distributed-systems tax.; Aligns code structure with business ownership (Conway's Law / Inverse Conway Maneuver).; Makes domain boundaries enforceable by automated CI tests.. COSTS: Namespace refactoring touches imports across the codebase and requires coordination to avoid merge conflicts during active feature work.; Shared domains (like ss.shared for Login & Notification) still concentrate cross-cutting dependencies.. DECISION CRITERIA: Complete domain alignment across ALL domains inside the monolith before extracting the first service—never interleave partial domain alignment with premature service extraction.
- [Anti-pattern] Defining domains in an architecture ivory tower without product owner involvement (missing business cohesion like KB/Survey inside Ticket).
- [Anti-pattern] Keeping redundant single-component subdomains (e.g., ss.admin.expert.profile instead of ss.admin.experts).
- [Anti-pattern] Skipping ArchUnit domain enforcement, allowing developers to create new ad-hoc top-level packages a week later.

### Links
- [applies] **fundamentos-arq/ch02-architectural-thinking**: Implements FSA2's domain partitioning over technical partitioning directly inside the monolith's package structure.
- [applies] **fundamentos-arq/ch13-service-based-architecture**: Each component domain created here maps 1:1 to a coarse-grained domain service in FSA2's Service-Based Architecture style.

- **Search terms:** create component domains namespace nodes ArchUnit restrict_domains Example 5-10 Parker ss.ticket ss.customer ss.reporting ss.admin ss.shared

---

## §5.6 · Create Domain Services Pattern (Service-Based Architecture, Sequencing Rule & Chapter Summary) (pp. 126–130)

> **Plain idea:** Only AFTER all component domains are aligned inside the monolith, extract each domain one by one into a separately deployed coarse-grained Domain Service accessed remotely by the UI over the existing shared database (Service-Based Architecture, Figures 5-20..5-22)—and govern each extracted service with an ArchUnit single-domain lock (Example 5-11).

Step 6 (Create Domain Services) performs the physical leap from modular monolith to a distributed Service-Based Architecture (SBA, Figure 5-20): coarse-grained, separately deployed domain services (each housing multiple related components) accessed remotely by the UI while initially continuing to share the existing monolithic database. Extracting a domain (e.g., pulling Reporting out into an external Reporting Domain Service, Figure 5-21) requires creating a new project/repository workspace, moving the aligned component domain code, exposing remote access protocols (REST/messaging) for the UI, and establishing separate deployment pipelines.

The authors emphasize a critical sequencing warning (p. 128): NEVER start extracting domain services until Step 5 (Create Component Domains) is complete across the ENTIRE monolith! Suppose you extracted Ticket into its own deployed service early—and only later discovered while aligning remaining domains that Survey belongs in the Ticket domain. Moving Survey after extraction means refactoring across separate codebases, remote contracts, and deployments instead of a trivial in-monolith package move. Once a domain service IS extracted, Example 5-11 enforces domain purity inside its workspace via ArchUnit: classes().should().resideInAPackage('..ss.ticket..').check(myClasses)—preventing cross-domain code from creeping back into the Ticket service.

In the Sysops Squad Saga (Tuesday, November 23, 09:04), Addison and Austen partner with the development team to stage extraction one domain at a time from Figure 5-19, arriving at a clean five-service Service-Based Architecture (Figure 5-22): Customer Domain Service (4 components), Admin Domain Service (2 components), Shared Domain Service (2 components), Ticket Domain Service (8 components), and Reporting Domain Service (4 components). As Chapter 5's Summary (p. 130) concludes, applying these six patterns produces a real distributed architecture—often sufficient as a final destination—or serves as a solid stepping-stone to finer-grained microservices once operational data decomposition (Chapter 6) and service granularity trade-offs (Chapter 7) are tackled.

### Principle: Finish All Domain Alignment Before Extracting the First Service, Then Lock Each Service to One Domain
- **Rule:** Extract domains incrementally into separately deployed SBA domain services only after every domain in the monolith is aligned, and guard each service repo with a single-domain ArchUnit test.
- **Rationale:** Deferring extraction until full alignment eliminates expensive cross-repo component relocations, while SBA delivers distributed agility immediately without forcing premature database splitting.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Defines Service-Based Architecture's basic topology: UI remotely accessing coarse-grained domain services over a shared database (Figure 5-20, p. 127).
- Illustrates incremental extraction of Reporting (Figure 5-21, p. 128) and explicitly warns against extracting any service before all component domains are aligned using the Ticket/Survey relocation scenario (p. 128).
- Provides ArchUnit single-domain workspace rule restrict_domain_within_ticket_service() (Example 5-11, p. 129).
- Completes Sysops Squad Saga (Nov 23, 09:04) with all five separately deployed domain services (Figure 5-22, p. 130) and closes Chapter 5 by transitioning to data decomposition (Ch. 6) and granularity (Ch. 7) (Summary, p. 130).

**What we infer:**
- Notice that after Step 6, Sysops Squad still shares a single monolithic database (so all 5 services still belong to one architectural quantum per Chapter 2!)—which is precisely why Chapter 6 immediately tackles Pulling Apart Operational Data.

*The blueprint below reproduces Example 5-11 (p. 129) alongside the 5 extracted Sysops Squad domain services from Figure 5-22 (p. 130).*

### Worked Example (Created): Single-Domain Service Governance (Example 5-11) & Final Sysops Squad SBA Topology
- **Scenario:** Extract Sysops Squad's five aligned component domains into five separately deployed services and enforce single-domain purity inside each service workspace.
- **Implementation:** Move one domain at a time into its own deployment project, convert UI in-process calls to remote calls, and add Example 5-11 to each service's CI pipeline.

```text
// Example 5-11: ArchUnit code for governing components within the Ticket domain service (p. 129)
public void restrict_domain_within_ticket_service() {
  classes()
    .should().resideInAPackage("..ss.ticket..")
    .check(myClasses);
}

# Final Sysops Squad Service-Based Architecture (Figure 5-22, p. 130):
#   UI (Remote Access)
#     ├── Customer Domain Service   (Profile, Support contracts, Billing payments, Billing history)
#     ├── Admin Domain Service      (Expert profile, User maintenance)
#     ├── Shared Domain Service     (Login, Notification)
#     ├── Ticket Domain Service     (Maint, Shared, Completion, Assign, Route, Survey, KB maint, KB search)
#     └── Reporting Domain Service  (Reporting shared, Financial, Ticket, Expert reports)
#   All 5 services still share the monolithic DB until Chapter 6 decomposes operational data.
```

- **Outcome:** Achieves independent deployment, focused test scopes, and domain fault isolation across five clean services without the upfront complexity of microservices.

### How to Apply
1. Confirm Step 5 is 100% complete across every domain in the monolith (zero pending cross-domain moves).
2. Pick the cleanest, highest-value domain first (e.g., Reporting in Figure 5-21) to validate remote UI integration, CI/CD pipelines, and observability.
3. Create a new project/repository workspace, move the aligned domain package out of the monolith, and expose a coarse-grained remote interface for the UI.
4. Add a single-domain ArchUnit test (Example 5-11) to the extracted service's test suite so foreign domain code never sneaks in.
5. Repeat domain by domain until the target Service-Based Architecture (Figure 5-22) is reached—then evaluate whether SBA meets your architectural characteristics or whether database decomposition (Ch. 6) and finer granularity (Ch. 7) are warranted.
- **Where to use:** As Step 6 once all five prerequisite patterns are complete and architectural drivers (deployment agility, fault tolerance, independent scaling) justify paying remote-call latency and operational overhead.
- **When NOT to use:** Stop at Step 5 (modular monolith) if your team lacks distributed DevOps maturity or if deployment agility is already satisfied inside a single cleanly partitioned deployable.
- **Verification:** Every extracted domain service deploys independently and passes its single-domain ArchUnit check (Example 5-11). · UI communicates with extracted services exclusively via explicit remote interfaces (zero leftover in-process imports). · All 20 Sysops Squad components accounted for across the 5 domain services (Figure 5-22).

### Trade-Offs & Common Mistakes
- **Gains vs. Costs & Decision Criteria** GAINS: Immediate improvements in deployment frequency, testability, maintainability, and fault isolation per domain.; Deferring database decomposition keeps ACID transactions intact while teams adapt to distributed operations.; Provides a low-risk, reversible stopping point (SBA) that may eliminate the need for full microservices altogether.. COSTS: Introduces network latency, remote failure modes, versioning, and distributed monitoring overhead between UI and domain services.; Shared monolithic database remains a single architectural quantum (Ch. 2) and potential schema-change bottleneck until Chapter 6.; Extracting prematurely before Step 5 finishes creates painful cross-service refactoring.. DECISION CRITERIA: Adopt Service-Based Architecture as your first distributed milestone; move further toward Microservices ONLY if shared-database coupling (Ch. 6) or intra-domain scaling/agility demands (Ch. 7) prove SBA insufficient.
- [Anti-pattern] Extracting the first domain service while other component domains are still unaligned (forcing cross-repo relocations like Survey -> Ticket later).
- [Anti-pattern] Replicating shared-monolith spaghetti inside each extracted service by skipping Example 5-11's single-domain package check.
- [Anti-pattern] Assuming SBA is 'incomplete' and rushing straight into 50 fine-grained microservices when 5 domain services already meet every SLA.

### Links
- [connects] **arch-hard-parts/ch02-discerning-coupling**: Explains why all 5 SBA services still form 1 architectural quantum until their shared database is decomposed in Chapter 6.
- [connects] **arch-hard-parts/ch04-architectural-decomposition**: Delivers the Service-Based Architecture stepping-stone strategy that Chapter 4 recommended over big-bang microservice leaps.
- [applies] **fundamentos-arq/ch13-service-based-architecture**: Directly realizes FSA2's Service-Based Architecture topology (coarse-grained domain services + shared database) through a repeatable refactoring recipe.

- **Search terms:** create domain services service-based architecture SBA ArchUnit restrict_domain_within_ticket_service Example 5-11 Figure 5-20 Figure 5-22 incremental extraction Sysops Squad 5 services

---

## All 22 Inspected Figures (Original Redraws)

### Figure 5-1 (p. 83, PDF 101) — Component-Based Decomposition Pattern Flow and Usage
- **What it shows:** The six sequential refactoring patterns connecting a Monolithic Application to Service-Based Architecture (Step 6) and optionally onward to Microservices.
- **How to read:** Follow the dashed serpentine path: Monolith -> 1. Identify & Size -> 2. Gather Common Domain Components -> 3. Flatten Components -> 4. Determine Component Dependencies -> 5. Create Component Domains -> 6. Create Domain Services (SBA) -> optional Microservices.
- **Key insight:** Each pattern cleans up internal structural prerequisites for the next; skipping straight from monolith to service extraction creates distributed mud.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-1.svg

```text
[Monolithic App] -> (1) Identify & Size -> (2) Gather Common -> (3) Flatten
                                                                   |
[Microservices]  <- (6) Domain Services <- (5) Component Domains <- (4) Dependencies
```

### Figure 5-2 (p. 91, PDF 109) — The Reporting Component Is Too Big (33% of Codebase)
- **What it shows:** Sysops Squad's 18 initial components inside the monolith with Reporting highlighted in red as an extreme outlier (33%, 27,765 statements, 162 files).
- **How to read:** Compare Reporting's oversized red block against the 17 sibling components ranging from 2% to 9% of total codebase statements.
- **Key insight:** Component size skew (>10% or >3 std devs from mean) reveals hidden multi-responsibility modules that must be decomposed before domain alignment.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-2.svg

```text
[UI] / Login, Billing*, Customer/Expert Profile, KB*, Ticket*, Survey*, Support, Users
[REPORTING: 33% · 27,765 stmts · 162 files  <-- OUTLIER!]
```

### Figure 5-3 (p. 92, PDF 110) — Reporting Split Into Four Balanced Components
- **What it shows:** The refactored Sysops Squad monolith after breaking ss.reporting into four balanced components (Reporting shared 7%, Financial 9%, Ticket reports 8%, Expert reports 9%).
- **How to read:** Inspect the bottom-right teal quadrant: ss.reporting is no longer a component itself, but a subdomain housing four evenly sized leaf components.
- **Key insight:** Breaking a 33% component into four 7%–9% components eliminates size skew and brings all 21 Sysops Squad components under the 10% threshold.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-3.svg

```text
ss.reporting (subdomain) -> [Reporting shared 7%] [Financial 9%] [Ticket reports 8%] [Expert reports 9%]
```

### Figure 5-4 (p. 98, PDF 116) — Notification Functionality Is Duplicated Across Three Components
- **What it shows:** Highlights Customer notification, Ticket notify, and Survey notify across three different areas of the monolith performing duplicated customer notification logic.
- **How to read:** Spot the three highlighted cyan boxes scattered across the top row, inside Ticket, and inside Survey.
- **Key insight:** Common domain behavior (notifying a customer) hidden under slightly different names/namespaces causes duplicated maintenance and fragmented future services.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-4.svg

```text
[Customer notification] + [Ticket -> Ticket notify] + [Survey -> Survey notify]  ==> 3x duplicated logic
```

### Figure 5-5 (p. 100, PDF 118) — Notification Consolidated Into a Single Component
- **What it shows:** Post-consolidation monolith showing the single Notification (ss.notification) component replacing Customer notification, Ticket notify, and Survey notify.
- **How to read:** Notice Ticket notify and Survey notify have disappeared from Ticket and Survey, leaving one consolidated Notification component with unchanged aggregate CA = 5.
- **Key insight:** Always check afferent coupling (CA) before consolidating: here CA went from 2+2+1 to 5 total—acceptable coupling in exchange for eliminating 3x duplication.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-5.svg

```text
[Notification (ss.notification, CA=5)] <-- Billing payment, Support contract, Ticket, Ticket route, Survey
```

### Figure 5-6 (p. 103, PDF 121) — Components, Root Namespaces, and Orphaned Classes
- **What it shows:** Bottom-up namespace 'hills' illustrating leaf-node components (.templates, .login, .assign, .route) versus extended root namespaces (.survey, .ticket) holding orphaned source code (red C).
- **How to read:** Read from base namespace ss upward: green C badges sit safely in leaf nodes; red C badges inside .survey and .ticket mark orphaned classes violating the leaf-node rule.
- **Key insight:** A component is strictly the leaf node of a namespace; any source file sitting inside a parent/root namespace is an orphaned class that creates service-boundary ambiguity.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-6.svg

```text
  [C .templates]             [C .assign] [C .route]   <-- Leaf-node components
[RED-C .survey] [C .login] [RED-C .ticket]            <-- Root namespaces with orphaned classes
[==================== ss =========================]
```

### Figure 5-7 (p. 104, PDF 122) — Option 1: Flatten Survey Downward Into .survey
- **What it shows:** Collapsing the child namespace .templates downward into .survey so both sets of classes live inside a single leaf-node component ss.survey.
- **How to read:** Follow the amber arrow showing template classes folded into .survey, removing the .templates hill and leaving .survey and .login as clean peer leaf nodes.
- **Key insight:** Flatten downward when the subcomponent is small, low-volatility, and has no independent deployment or scaling reason to exist separately.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-7.svg

```text
[C C .survey]   [C .login]   <-- Both clean leaf-node components
[========== ss ==========]
```

### Figure 5-8 (p. 105, PDF 123) — Option 2: Flatten Survey Upward Into New Leaf Components
- **What it shows:** Raising orphaned classes out of .survey upward into new leaf components (.create and .process) alongside .templates, turning .survey into a pure code-free subdomain.
- **How to read:** Notice the blue .survey bar now has zero C badges; all source code resides in leaf nodes (.templates, .create, .process, .login).
- **Key insight:** Flatten upward when the orphaned code is large or changes independently of sibling subcomponents, preserving fine-grained modularity.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-8.svg

```text
[C .templates] [C .create] [C .process]               <-- Leaf nodes
[  .survey (clean subdomain, 0 code)  ] [C .login]
[======================= ss ======================]
```

### Figure 5-9 (p. 105, PDF 123) — Shared Code in a Root Namespace Is Still Orphaned
- **What it shows:** Warns that leaving shared interfaces, abstract classes, or utilities inside root namespace .survey beneath .templates/.create/.process still violates the leaf-node rule.
- **How to read:** Look at the red C badge inside .survey: even 'helper' or 'shared' classes count as orphaned classes if placed in a non-leaf node.
- **Key insight:** Shared code left in root namespaces becomes invisible coupling when extracting services and must never be exempted from flattening.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-9.svg

```text
[C .templates] [C .create] [C .process]
[RED-C .survey (shared code = STILL ORPHANED!)]
[===================== ss ====================]
```

### Figure 5-10 (p. 106, PDF 124) — Shared Survey Code Moved Into Its Own Leaf Component
- **What it shows:** Moves shared code from ss.survey up into a dedicated leaf component ss.survey.shared (or uniquely named .sharedcode / .commoncode for automated metric tracking).
- **How to read:** Inspect the amber .shared box sitting at the leaf level beside .templates, .create, and .process, leaving .survey completely free of source files.
- **Key insight:** Giving shared-code leaf nodes a consistent unique suffix (like .sharedcode) lets teams automatically calculate the exact percentage of shared code across the monolith.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-10.svg

```text
[C .shared] [C .templates] [C .create] [C .process]
[             .survey (clean subdomain)            ]
[======================== ss ======================]
```

### Figure 5-11 (p. 108, PDF 126) — Survey and Ticket Contain Orphaned Classes and Need Flattening
- **What it shows:** Sysops Squad monolith highlighting Ticket (45 orphaned classes enclosing Ticket route & Ticket assign) and Survey (5 orphaned classes enclosing Survey templates).
- **How to read:** Spot the two cyan enclosing boxes on the left side—both hold source code directly inside parent namespaces while also having nested child components.
- **Key insight:** Visualizing nested component boxes exposes structural 'hills' immediately before dependency analysis begins.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-11.svg

```text
[Ticket (45 orphaned) -> [Ticket route] [Ticket assign]]
[Survey (5 orphaned)  -> [Survey templates]]
```

### Figure 5-12 (p. 110, PDF 128) — Sysops Squad After Flattening Ticket and Survey Components
- **What it shows:** Resulting flat 20-component monolith: Ticket raised upward into 5 leaf components (shared, maintenance, completion, route, assign) and Survey collapsed downward into 1 leaf component.
- **How to read:** Verify that zero boxes sit inside another component box—every single component across the entire monolith is now a flat leaf node.
- **Key insight:** Choosing upward vs. downward flattening is context-driven: Ticket's volatility & size justified 5 leaves, while Survey's simplicity & low churn justified collapsing into 1.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-12.svg

```text
[Ticket shared] [Ticket maint] [Ticket completion] [Ticket route] [Ticket assign]
[Survey (flattened ss.survey)]   --> ZERO nested component hills (20 flat leaves)
```

### Figure 5-13 (p. 113, PDF 131) — Minimal Component Dependencies (Golf Ball Sizing)
- **What it shows:** Circular dependency matrix of 18 components with only 1 cross-component dependency line, paired with the three feasibility answers (Yes / Golf ball / Refactoring).
- **How to read:** Look at the nearly empty ring interior on the left and the green verdict card on the right answering feasibility, effort, and refactor-vs-rewrite.
- **Key insight:** Sparse component dependency diagrams confirm low inter-component coupling, making straightforward refactoring into distributed services highly feasible.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-13.svg

```text
18 components in circle, 1 edge -> Feasible: YES | Effort: Golf ball | Strategy: Refactor
```

### Figure 5-14 (p. 114, PDF 132) — High Component Dependencies (Basketball Sizing)
- **What it shows:** Circular dependency matrix typical of real-world business monoliths: heavy amber coupling concentrated on one side while right-side components remain relatively clean (Maybe / Basketball / Mixed refactor + rewrite).
- **How to read:** Contrast the dense left-side chords with the cleaner upper-right nodes—clean components can be refactored out while tangled clusters may require targeted rewrites.
- **Key insight:** Dependency matrices act as radar showing exactly where coupling hotspots hide so teams can decide component-by-component between refactoring and rewriting.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-14.svg

```text
18 components in circle, ~20 asymmetric edges -> Feasible: MAYBE | Effort: Basketball | Strategy: Mixed
```

### Figure 5-15 (p. 115, PDF 133) — Excessive Component Dependencies (Airliner Sizing)
- **What it shows:** Circular dependency matrix filled with a dense red spiderweb connecting nearly every component (No / Airliner — Embraer 190 or Boeing 787 / Total rewrite).
- **How to read:** Notice the solid red mesh across the ring: pulling out any single component drags almost the entire monolith with it.
- **Key insight:** When component coupling forms an all-to-all web, attempting code-level refactoring is a doomed time sink—acknowledge reality early and choose keep-monolith or full rewrite.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-15.svg

```text
18 components in circle, dense web -> Feasible: NO | Effort: Airliner (E190/787) | Strategy: Total rewrite
```

### Figure 5-16 (p. 119, PDF 137) — Component Dependencies in the Sysops Squad Application
- **What it shows:** All 20 flattened Sysops Squad components arranged in a ring showing amber runtime links (centered on Notification, Ticket assign, Survey) plus dashed blue compile-time links from Ticket shared and Reporting shared.
- **How to read:** Distinguish the two blue shared-library nodes at bottom-left (Ticket shared -> 3 ticket leaves; Reporting shared -> 3 report leaves) from the 7 amber core runtime edges.
- **Key insight:** Raw dependency diagrams often look scarier than reality until compile-time shared libraries (which remain libraries, not remote services) are separated from runtime domain coupling.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-16.svg

```text
20 components: Notification hub (4 amber edges) + Ticket/Expert/Survey (3 amber) + Ticket/Reporting shared (6 blue compile-time)
```

### Figure 5-17 (p. 120, PDF 138) — Sysops Squad Dependencies Without Shared Library Components
- **What it shows:** The same Sysops Squad dependency ring after filtering out Ticket shared and Reporting shared (18 core components), revealing clean, minimal runtime dependencies.
- **How to read:** Count the remaining amber chords: exactly 6 links across 18 components (4 into Notification from Billing payment, Survey, Ticket completion, and Ticket assign, plus Ticket route–Ticket assign and Expert profile–Ticket assign), with zero cross-coupling among Billing history, Customer profile, KB, Support contract, Reports, Login, or User maintenance.
- **Key insight:** Filtering out compile-time shared libraries gives architects an accurate signal: Sysops Squad sits close to 'golf ball' complexity and is a strong candidate for distributed decomposition.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-17.svg

```text
18 core components, exactly 6 runtime edges (4->Notification, route-assign, expert-assign) -> Clean candidate for Service-Based Architecture!
```

### Figure 5-18 (p. 121, PDF 139) — Component Domains Identified Through Namespace Nodes
- **What it shows:** Anatomy of a hierarchical namespace (ss.customer.billing.payment.MonthlyBilling) mapping each segment to Application, Domain, Subdomain, Component, and Class.
- **How to read:** Read left to right: ss = Application, customer = Domain, billing = Subdomain, payment = Component (leaf node), MonthlyBilling = Class inside the component.
- **Key insight:** Encoding domains directly into the second namespace node makes architectural boundaries machine-verifiable via ArchUnit/NetArchTest before a single service is extracted.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-18.svg

```text
ss          . customer . billing   . payment   . MonthlyBilling
Application   Domain     Subdomain   Component   Class
```

### Figure 5-19 (p. 124, PDF 142) — The Five Component Domains Identified in Sysops Squad
- **What it shows:** All 20 Sysops Squad components logically grouped inside the monolith into five bordered domains agreed with product owner Parker: Customer, Admin, Shared, Ticket, and Reporting.
- **How to read:** Check each colored domain frame: Customer (4), Admin (2), Shared (2), Ticket (8, absorbing KB & Survey), and Reporting (4)—still deployed inside the single monolith.
- **Key insight:** Aligning domains inside the monolith first (with product owner collaboration) resolves cross-cutting placement decisions (like putting KB and Survey under Ticket) cheaply via IDE refactors.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-19.svg

```text
[UI] -> [Customer (4)] [Admin (2)] [Shared (2)] [Ticket (8: KB+Ticket+Survey)] [Reporting (4)]
```

### Figure 5-20 (p. 127, PDF 145) — The Basic Topology for a Service-Based Architecture
- **What it shows:** Canonical Service-Based Architecture topology: a single User Interface making remote calls to four coarse-grained Domain Services (each housing multiple components) over a shared Database.
- **How to read:** Follow arrows top-down: UI -> 4 separately deployed domain service boxes (each containing 4 internal components) -> shared central Database cylinder.
- **Key insight:** Service-Based Architecture gives most of the agility, testability, and fault-isolation benefits of distributed systems while deferring hard database decomposition (Ch. 6) until needed.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-20.svg

```text
[User Interface] --remote--> [Domain Svc 1..4 (multi-component)] --> [(Shared Database)]
```

### Figure 5-21 (p. 128, PDF 146) — Component Domains Are Moved to External Domain Services
- **What it shows:** Incremental extraction step showing the aligned Reporting component domain pulled out of the monolith into an external Reporting Domain Service called remotely by the UI over the shared DB.
- **How to read:** Follow the green dashed extraction arrow from the vacated Reporting slot inside the monolith to the external Reporting Domain Service, plus the blue remote UI call.
- **Key insight:** Only begin extracting domain services AFTER all component domains are refactored inside the monolith—otherwise late domain reassignments (like moving Survey into Ticket) become costly distributed refactors.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-21.svg

```text
[Monolith: UI + Customer/Admin/Shared/Ticket + (Reporting vacated)] --extract--> [Reporting Service] <--remote-- UI
```

### Figure 5-22 (p. 130, PDF 148) — Separately Deployed Domain Services for Sysops Squad
- **What it shows:** Final Chapter 5 target state: User Interface remotely accessing all five separately deployed Sysops Squad domain services (Customer, Admin, Shared, Ticket, Reporting) with their exact constituent components.
- **How to read:** Trace the vertical remote-access trunk from the UI into each of the five domain service boxes and verify all 20 flattened components mapped on the right.
- **Key insight:** By executing all six component-based decomposition patterns in order, the team transformed an 18-component tangled monolith into a clean 5-service Service-Based Architecture ready for database decomposition (Ch. 6) and granularity decisions (Ch. 7).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-5-22.svg

```text
[UI (Remote Access)] ==> Customer (4) | Admin (2) | Shared (2) | Ticket (8) | Reporting (4)  [20 components total]
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [CONFIRMS] Spring Modulith 2.2.0 (Nov 2026): First-Class Application Module Verification, Transactional Event Outbox & Per-Module Schema Evolution (2026-11-19)
- **Primary source:** https://github.com/spring-projects/spring-modulith/releases/tag/2.2.0 (Oliver Drotbohm & Spring Modulith Maintainers · Spring Modulith Official GitHub Release 2.2.0)
- **What changed:** Spring Modulith 2.2.0 (Nov 2026) operationalizes Chapters 4–6's component-based decomposition directly inside the monolith before network extraction: it verifies domain package boundaries automatically on build/startup, prevents cross-module internal class leaks, ships a transactional Event Publication Registry (outbox pattern), and supports module-scoped schema migrations so teams can achieve Chapter 5's clean component boundaries and Chapter 6's Step 2 logical schemas without prematurely paying microservices overhead.
- **Relation to Ch. 5:** Confirms Chapters 4–6: makes the Component-Based Decomposition staging ground (clean flattened components + isolated logical schemas) enforceable in code so teams can stay monolithic longer or extract cleanly when disintegrators justify it.
- **Engineering takeaway:** After flattening namespaces via Chapter 5's six patterns, lock the new domain boundaries with framework-native modular verification (e.g., Spring Modulith on JVM) before deciding which components truly require network extraction.
