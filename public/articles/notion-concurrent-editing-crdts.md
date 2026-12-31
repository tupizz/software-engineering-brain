# ART-42 · How Notion handles concurrent editing with CRDTs

> How Notion replaced Last-Write-Wins block overwrites with RGA sequence CRDTs, Peritext rich-text anchors, and search-labeled cross-block text slices—handling millions of CRDT operations per minute.

- **Author / Organization:** Angelique Nehmzow, Emma Guo, Fabricio Pontes Harsich, Stephan Boyer · Notion
- **Published:** 2026-09-18
- **Track:** Engineering Practice
- **Original Source:** https://www.notion.com/blog/how-notion-handles-concurrent-editing-with-crdts
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/notion-concurrent-editing-crdts
- **Verification Proof:** 10/10 independent Q&A · Ledger 12/15 extracted (3 skipped)

## Understanding the Article

- **Problem solved:** Until July 2025, Notion processed block text updates with Last-Write-Wins (LWW) semantics, silently discarding concurrent edits to the same block—a data-loss risk amplified by large teams and Offline Mode. Solving this inside a block-per-database-record architecture required merging not only plain characters and rich-text formatting, but also edits whose target characters moved to another database record during a concurrent block split.
- **Target audience:** Staff/principal engineers, collaborative editor developers, distributed-data architects, and backend engineers building offline-first or human-plus-agent multiplayer applications on relational block stores.
- **Central argument:** Textbook CRDTs (RGA for characters, Peritext for rich-text annotations) solve single-document convergence, but real block-based editors backed by per-block database records break down on concurrent block splits unless you decouple logical text lineage from physical storage—using text slices, stable text instances, and compact prefix-matched binary search labels to route edits across split blocks without unbounded database fan-out.
- **Progression:** The article progresses from the LWW overwrite failure mode (and Offline Mode risk), to RGA character-tree foundations (origins, Lamport clocks, tombstones, run-length compression), to Peritext rich-text annotations (extendable vs. non-extendable boundary anchors), to Notion's original cross-block splitting model (text slices, text slice trees, text instances, L/R search labels, and 5x compact Postgres encoding), and concludes with July 2025 production scale and future platform unlocks.

### How to Explain to Humans

Think of a Notion page as a binder of index cards stored in separate database drawers. Before 2025, if two people edited the same card, whoever saved last threw away the other person's ink. RGA + Peritext turned each card into a tamper-proof family tree of letters and formatting tags that merges cleanly—and when someone rips a card in half with Enter while a teammate is still writing on the bottom half, Notion gives each half a binary GPS tag (`L`, `R`, `RL`, `RR`) so the teammate's words still find the right drawer without opening 100 drawers.

### How LLMs Should Operationalize This

Apply this architecture whenever designing conflict-free collaborative editing over record-partitioned documents: use RGA with (session_id, lamport_clock) IDs, tombstones, and contiguous run-length encoding for text; use Peritext boundary anchors (`before` next item for extendable styles like bold, `after` last item for non-extendable annotations like hyperlinks) stored on the first item only; decouple cross-record splits using immutable text instances, block-local text slice trees, and prefix-queried L/R search labels in a compact relational encoding to avoid O(splits) database read amplification.

## Core Principles

- **Record-Level LWW Fails Once Edits Collide or Go Offline:** Granular database records (one row per block) only mask Last-Write-Wins data loss while users edit different blocks; concurrent same-block editing and Offline Mode require deterministic character-level CRDT merging.
- **Preserve Deleted Origins and Break Ties Deterministically:** Sequence CRDTs keep deleted nodes as tombstones so in-flight and offline inserts never lose their origin pointers, and order concurrent siblings at the same origin by highest Lamport clock first with unique session ID as tie-breaker.
- **Encode Formatting Extendability Directly in Boundary Anchors:** In Peritext rich-text CRDTs, anchoring an annotation's end `before` the next item makes it naturally extendable (bold), whereas anchoring `after` the last included item keeps subsequent typing unformatted (hyperlinks).
- **Decouple Stable Text Lineage from Mutable Block Records:** When a block split moves characters across database records, operations must target an immutable text instance rather than a mutable block ID—using prefix-matched binary search labels to bound read amplification.

---

## 1. From Last-Write-Wins Block Overwrites to RGA Sequence CRDTs

- **Original heading:** Introduction & An intro to CRDTs
- **URL:** https://software-engineering-brain.vercel.app/articles/notion-concurrent-editing-crdts#rga-sequence-crdt-foundations

> **Plain idea:** Before 2025, Notion felt collaborative only because separate blocks lived in separate database rows; editing the same block concurrently—or offline—silently dropped one user's work via Last-Write-Wins. Notion replaced that with an RGA character-tree CRDT using Lamport-clock IDs, tombstones, deterministic same-origin ordering, and contiguous run-length compression.

### Full Theory & Reasoning

Until July 2025, Notion was not truly collaborative at the intra-block text level. Pages felt reasonably collaborative because a page is composed of many blocks stored as separate database records—so users editing different blocks did not overwrite each other. However, when two collaborators (Emma and Charlie) concurrently updated the same block from Version 1 (`"Build things"`) to Version 2 (`"Build cool things"` and `"Build things quickly"`), the server applied updates in arrival order under Last-Write-Wins (LWW), completely discarding whichever write arrived earlier. As team sizes grew to hundreds or thousands—and especially with Offline Mode, where offline edits might reconnect after others modified the same blocks—LWW data loss became unacceptable.

To merge simultaneous edits deterministically across local client copies without losing changes, Notion adopted a Conflict-free Replicated Data Type (CRDT) based on Replicated Growable Array (RGA). The authors add an important caveat about semantics: preventing lost edits does not always preserve every collaborator's exact intent (if Emma wanted the block to read *exclusively* `"Build cool things"`, merging it into `"Build cool things quickly"` violates that strict goal), though in longer documents where people edit more distant regions of text, CRDTs preserve intent well.

Structurally, Notion's RGA represents a text sequence as a tree containing every character ever inserted, initialized with `start` and `end` sentinel nodes. Each node is a "text item" with a unique, stable ID, and insert or delete operations reference existing IDs called "origins" (for example, inserting `'c'` after space item `A@6`, where `A@1..A@12` represent `"Build things"`). Each ID pairs a **session ID** (unique per client session, never colliding across clients) with a **Lamport clock** (an increasing logical timestamp updated from the client's highest observed clock value). When two concurrent inserts reference the same origin—such as `E@18` and `C@13` both targeting `A@12`—Notion deterministically sorts the **most recent (higher) Lamport clock first**, using **session ID as the tie-breaker**, so `18 > 13` always places `E@18` before `C@13`.

Two practical mechanisms make this RGA tree safe and space-efficient in production. First, deletions never physically remove nodes from the tree; they mark the text item as deleted while retaining it as a **tombstone**, because in-flight or offline operations may still reference the deleted character's ID as their origin. Second, rather than storing an individual ID for every single character, Notion exploits the fact that users typically type words in contiguous bursts: it assigns a single ID to a **contiguous run of characters** sharing the same session and sequential Lamport clock and stores the **run length**, drastically shrinking tree and tombstone overhead.

### Principle & Rule

- **Deterministic Convergence via Immutable Origins and Run Compression:** Replace Last-Write-Wins on shared text records with an RGA sequence CRDT using `(sessionId, lamportClock)` IDs, tombstone retention for deleted origins, highest-clock-first sibling sorting, and contiguous run-length encoding. *(Immutable origin IDs and tombstones ensure out-of-order or offline operations always find their exact insertion parent, Lamport+session ordering guarantees identical convergence on every replica, and run-length grouping keeps memory and storage tractable.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Until 2025, Notion processed block updates with Last-Write-Wins (LWW); pages felt collaborative mainly because separate blocks were stored as separate database records, but same-block concurrent edits and Offline Mode caused complete edit loss.
- CRDTs guarantee no lost edits via deterministic merges, though collaborator intent is not always preserved perfectly in tight overlapping edits (works better on distant parts of longer documents).
- Uses a sequence CRDT based on Replicated Growable Array (RGA): a tree of 'text items' referencing 'origins', initialized with `start` and `end` items.
- IDs combine session ID and Lamport clock (e.g., `A@1`, space at `A@6`, Emma inserting `'c'` after `A@6`, Charlie inserting `'quickly'` after `A@12`); same-origin siblings sort highest Lamport clock first (`E@18` before `C@13` after `A@12`) with session ID as tie-breaker.
- Deleted items stay in the tree as 'tombstones' so in-flight or offline operations referencing their IDs remain resolvable; storage efficiency is improved by assigning one ID + run length to contiguous runs of characters from the same session and Lamport clock.

**What we infer for engineering:**
- When run-length encoding is active, an insert or delete targeting the middle of a run (e.g., offset 3 of a 6-character run `A@7..A@12`) must deterministically split the run node into two sub-runs (`A@7..A@9` and `A@10..A@12`) while preserving exact per-character logical IDs.
- Because tombstones accumulate monotonically over long-lived documents, production RGA systems rely on run-length coalescing of adjacent deleted runs (and eventually version-vector garbage collection or snapshotting only once all offline clients have synchronized) to bound memory growth.

*The TypeScript RGA run-node insertion and deterministic sibling comparator below is an original pedagogical implementation modeling Notion's session+Lamport ordering, tombstones, and run splitting.*

### Worked Example (Original Created Example): RGA Run-Compressed Tree with Deterministic Lamport+Session Ordering

- **Scenario:** Two clients concurrently insert `'!'` (`E@18`) and `' quickly'` (`C@13`) after origin `A@12` (`'s'`) while a third offline client deletes `'cool '` (`E@13..E@17`). Every replica must converge to the exact same string regardless of network arrival order.
- **Implementation:** Store each contiguous run as a single node keyed by `(session, clock)` plus `length`, split a run only if a later operation targets an interior offset, mark deletes with `deleted: true` (tombstone), and sort children sharing an origin by descending `clock` then deterministic `session` tie-breaker.

```text
type ItemId = { session: string; clock: number };

interface RunNode {
  id: ItemId;          // Starting ID of the contiguous run (e.g., E@13)
  origin: ItemId;      // Parent item ID this run was inserted after (e.g., A@6)
  text: string;        // Contiguous characters (length === run length)
  deleted: boolean;    // Tombstone flag: never physically delete
  children: RunNode[]; // Sorted: highest Lamport clock first, session tie-breaker
}

function compareSameOrigin(a: RunNode, b: RunNode): number {
  if (a.id.clock !== b.id.clock) return b.id.clock - a.id.clock; // Higher clock first (E@18 before C@13)
  return b.id.session.localeCompare(a.id.session);               // Deterministic session tie-breaker
}

function renderTree(node: RunNode, out: string[] = []): string {
  if (!node.deleted) out.push(node.text);
  for (const child of node.children) renderTree(child, out);
  return out.join('');
}
```

- **Outcome:** Regardless of whether `E@18`, `C@13`, or the offline delete arrives first, every replica deterministically places `E@18` before `C@13`, retains `E@13..E@17` as a single tombstoned run node, and renders the exact same converged text.

### How to Apply Step by Step

1. Audit every editable entity in your system for LWW overwrites—especially any model that will support offline queues or concurrent multi-user/agent writes.
2. Assign globally unique `(sessionId, lamportClock)` IDs to every inserted text run and maintain `start`/`end` sentinel nodes so boundary inserts never require special-case null parents.
3. Implement deletions strictly as tombstones (`deleted = true`) while offline/in-flight clients can still reference those IDs as origins.
4. Compress contiguous same-session typing into run-length nodes and split runs deterministically only when an interior offset is referenced by an insert, delete, or annotation anchor.

- **Where to use:** Collaborative editors, comment/note fields with offline support, multiplayer canvases with rich text, and shared human+AI document workspaces.
- **When NOT to use:** Single-writer append-only logs, strictly transactional financial ledgers requiring serialized conflict rejection rather than optimistic merging, or short atomic fields (like status enums) where LWW or optimistic version locking is semantically clearer.
- **Verification check:** Run a property-based fuzz test shuffling 1,000+ concurrent inserts, interior run splits, and offline deletes across 3+ simulated replicas and assert byte-for-byte identical converged text across all delivery permutations.

### Trade-Offs

- **Keep deleted nodes as tombstones vs. immediately garbage-collecting deleted characters?** Retaining tombstones guarantees offline and in-flight operations referencing deleted origins never corrupt or drop edits, at the cost of monotonically growing state metadata—which Notion mitigates via contiguous run-length compression.
- **CRDT automatic merge vs. Last-Write-Wins or manual conflict dialogs?** CRDTs eliminate silent data loss and frictionless offline sync, but can occasionally produce unintended combined sentences when two people edit the exact same phrase simultaneously—a trade-off worth accepting in multi-paragraph documents.

### Common Mistakes & Anti-Patterns

- Assuming row-per-block database schemas make an editor 'collaborative enough' under LWW—leaving same-block edits and offline reconnection exposed to silent overwrites.
- Using wall-clock timestamps instead of Lamport clocks + unique session IDs to order concurrent inserts, which breaks determinism under client clock skew.
- Storing a separate heap object and ID for every single keystroke without run-length compression, inflating memory and storage by an order of magnitude.

### Knowledge Connections

- **[updates] arch-hard-parts** (data-ownership-distributed-transactions): Shows how RGA CRDTs achieve deterministic convergence across distributed replicas without centralized locking or distributed transactions.
- **[updates] pragmatic-programmer** (concurrency): Extends PRAG Ch. 6 concurrency principles into optimistic multi-master replication using Lamport clocks and immutable item origins.

---

## 2. Conflict-Free Rich-Text Formatting with Peritext Boundary Anchors

- **Original heading:** Supporting rich text
- **URL:** https://software-engineering-brain.vercel.app/articles/notion-concurrent-editing-crdts#peritext-rich-text-annotations

> **Plain idea:** Rich-text editors must merge concurrent formatting (like bold + italics) and control whether typing at a format's edge inherits that style. Notion uses Peritext annotation operations anchored `before` or `after` text-item boundaries—making bold extendable (`before` next item) and hyperlinks non-extendable (`after` last item)—stored only on the span's first item.

### Full Theory & Reasoning

Notion documents rely heavily on rich-text formatting—bold, italics, hyperlinks, and page mentions—so plain character convergence is only half the problem. When Charlie applies **bold** to Version 3 (`"Build cool things quickly"`) at the exact same moment Emma applies *italics*, the merged Version 5 must deterministically retain **both** annotations rather than letting one style overwrite the other.

To achieve this, Notion introduced rich-text annotation operations based on the **Peritext** algorithm. Rather than mutating per-character style flags directly during editing, the CRDT tree stores explicit operations to add and remove annotations on text items, and resolves the final active formatting when parsing the tree for rendering.

The elegance of Peritext lies in how it defines a formatted span's `start` and `end` **anchor points**: each anchor sits either **right before** or **right after** the boundary of a specific text item. In Notion's inspected example bolding `"cool things"` inside `"Build cool things quickly"` (`A@1..A@6` = `"Build "`, `E@13..E@17` = `"cool "`, `A@7..A@12` = `"things"`, `C@13..C@20` = `" quickly"`), the bold range anchors `start` **before `E@13`** and `end` **before `C@13`**. Because bold is an **extendable** annotation, anchoring its end *before `C@13`* ensures that any new text typed right after `A@12` (`'s'`) lands inside the span (after `A@12` and before `C@13`) and automatically inherits bold.

By contrast, a **hyperlink** is a **non-extendable** annotation: when a user types right after the `'s'` of a hyperlinked `"cool things"`, subsequent text should NOT become part of the link. Peritext handles this with zero special-case UI hacks simply by placing the hyperlink's end anchor **after `A@12`** instead of before `C@13`, so new text inserted after `A@12` falls outside the annotated range. Finally, to support overlapping annotations cleanly without duplicating metadata across every character in a span, each text item holds an **array of annotation operations**, and any annotation spanning multiple items is stored **only on the first item**, with its start/end ID range identifying the rest.

### Principle & Rule

- **Boundary-Side Anchor Semantics + First-Item Span Storage:** Model rich-text formatting as Peritext add/remove operations whose `before`/`after` boundary anchors directly encode extendability, attached as arrays only on each span's starting text item. *(Encoding expand-vs-stop behavior in boundary anchors eliminates divergent client cursor heuristics across concurrent edits, while storing multi-item annotations only on the first item avoids O(span length) write amplification.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Notion rich text includes bold, italics, hyperlinks, and page mentions; concurrent bold (Charlie) and italics (Emma) on Version 3 merge into Version 5 containing both.
- Rich text uses operations based on the Peritext algorithm: CRDT trees store add/remove annotation operations on text items and apply them when parsing the tree.
- `start` and `end` define anchor points right before or right after a text item's boundary; bolding `'cool things'` anchors `before E@13` to `before C@13`.
- Extendable annotations (like bold) anchor end `before` the following item (`C@13`) so text typed after `A@12` inherits bold; non-extendable annotations (like hyperlinks) anchor end `after` the last included item (`A@12`) so text typed after `'s'` is not hyperlinked.
- Each text item can store an array of annotation operations for overlaps; an annotation spanning multiple items stores its operation only on the first item, with the ID range identifying the rest.

**What we infer for engineering:**
- Because multi-item annotations are stored only on the first item of the span, splitting a block *inside* an active annotation requires care so the second block's parser still knows which annotations remain open—either by carrying open-annotation state across slice boundaries or re-anchoring/duplicating active marks at the split edge.
- Storing add/remove annotation ops with Lamport timestamps lets concurrent `add(bold)` and `remove(bold)` operations on overlapping ranges resolve deterministically during tree traversal without mutating historical character nodes.

*The Peritext annotation schema and boundary-resolution snippet below is an original pedagogical blueprint modeling Notion's extendable (`before C@13`) vs. non-extendable (`after A@12`) anchors and first-item storage.*

### Worked Example (Original Created Example): Peritext Extendable Bold vs. Non-Extendable Hyperlink Anchors

- **Scenario:** A user formats `'cool things'` (`E@13..A@12`) as both bold and a hyperlink, and a collaborator concurrently inserts `'!'` immediately after `A@12` (`'s'`). The `'!'` must become bold, but must NOT inherit the hyperlink.
- **Implementation:** Attach both annotation operations to the array on the first text item (`E@13`). Set bold's end anchor to `{ side: 'before', itemId: 'C@13' }` and the hyperlink's end anchor to `{ side: 'after', itemId: 'A@12' }`. During left-to-right tree parsing, enter/exit each annotation at the exact boundary side.

```text
type BoundarySide = 'before' | 'after';
interface Anchor { side: BoundarySide; itemId: string }

interface AnnotationOp {
  opId: string;           // e.g. 'C@21' (Lamport-ordered for add/remove conflicts)
  action: 'add' | 'remove';
  markType: 'bold' | 'italic' | 'link' | 'mention';
  payload?: string;       // URL for 'link', pageId for 'mention'
  start: Anchor;
  end: Anchor;
}

// Stored ONLY on first item E@13's `annotations[]` array:
const boldOp: AnnotationOp = {
  opId: 'C@21', action: 'add', markType: 'bold',
  start: { side: 'before', itemId: 'E@13' },
  end:   { side: 'before', itemId: 'C@13' } // Extendable: insert after A@12 stays BEFORE C@13 -> BOLD
};

const linkOp: AnnotationOp = {
  opId: 'E@22', action: 'add', markType: 'link', payload: 'https://notion.so',
  start: { side: 'before', itemId: 'E@13' },
  end:   { side: 'after',  itemId: 'A@12' } // Non-extendable: insert after A@12 lands AFTER end -> UNLINKED
};
```

- **Outcome:** Parsing the converged tree automatically renders `'cool things!'` in bold while closing the hyperlink cleanly right after `'s'`, with zero per-character style duplication.

### How to Apply Step by Step

1. Classify every rich-text mark in your schema as either **extendable** (bold, italic, underline, code, text color) or **non-extendable** (hyperlinks, inline comments, page/user mentions).
2. Anchor extendable marks with `end = before(nextItem)` (using the `end` sentinel if the span reaches the block tail) and non-extendable marks with `end = after(lastIncludedItem)`.
3. Store each multi-item annotation operation in an array on its starting text item only, resolving active spans in a single linear tree pass during rendering.
4. Ensure tombstoned items remain valid anchor targets so formatting boundaries do not shift unexpectedly when an edge character is concurrently deleted.

- **Where to use:** Any collaborative rich-text editor supporting overlapping inline formatting, links, mentions, or comments alongside concurrent typing.
- **When NOT to use:** Plain-text or Markdown-source-only editors where formatting characters (`**`, `[](url)`) are ordinary characters already handled by the plain sequence CRDT.
- **Verification check:** Write deterministic concurrency tests covering: (1) concurrent bold + italic on overlapping ranges, (2) typing at the end of bold (must extend), (3) typing at the end of a hyperlink (must not extend), and (4) deleting the boundary character while a concurrent insert lands next to it.

### Trade-Offs

- **Store multi-item annotation op on first item only vs. tagging every character in the span?** First-item storage keeps annotation writes O(1) regardless of span length and avoids redundant metadata bloat, at the cost of resolving open spans sequentially during tree traversal (and handling mid-span block splits carefully).
- **Peritext boundary anchors vs. storing Markdown/HTML tags inline in the character tree?** Inline formatting tokens break easily under concurrent overlaps (producing mismatched open/close tags or corrupted syntax), whereas Peritext annotations always parse into valid overlapping formatting regardless of operation arrival order.

### Common Mistakes & Anti-Patterns

- Using the same end-anchor rule for all annotations—causing users to accidentally trap newly typed sentences inside a hyperlink or lose bold mid-typing.
- Storing formatting as mutable per-character attributes overwritten via LWW, which drops one collaborator's italic when another concurrently toggles bold.
- Indexing annotation ranges by numeric string offsets (e.g., `start: 6, end: 17`) instead of stable CRDT item IDs, causing formatting to drift whenever concurrent edits shift character positions.

### Knowledge Connections

- **[confirms] philosophy-design** (define-errors-out-of-existence): Confirms Ousterhout's principle: choosing `before` vs. `after` boundary anchors defines the extendability edge case out of existence structurally instead of patching it with fragile cursor logic.
- **[confirms] philosophy-design** (designing-for-performance): Storing multi-item annotation operations only on the first item keeps operation payloads compact and avoids O(N) write amplification across long formatted paragraphs.

---

## 3. Concurrent Block Splits via Text Slices, Text Instances, and Search Labels

- **Original heading:** Splitting text concurrently
- **URL:** https://software-engineering-brain.vercel.app/articles/notion-concurrent-editing-crdts#concurrent-block-splits-text-slices

> **Plain idea:** When Emma presses Enter to split Block A into Block A and Block B while Charlie appends to the tail of Block A, Charlie's origin now lives in a different database record. Notion solves this by wrapping items in movable 'text slices' grouped under a stable 'text instance', routing edits via an instance-to-block mapping, and prefix-matching compact `L`/`R` 'search labels' to prevent 100-block database fan-out.

### Full Theory & Reasoning

The hardest practical challenge in Notion's CRDT rewrite came from Notion's block-based storage architecture, where each block is a separate database record. Pressing Enter in the middle of Block A (`"Build things"`) creates a new Block B and moves `"things"` into it. If Emma performs that split concurrently while Charlie appends `" quickly"` to Block A, and Emma's split lands first, Charlie's insert references an origin (`"s"`) that no longer lives in Block A's record—it must land in Block B so the final result is Block A = `"Build"` and Block B = `"things quickly"`.

To track text moving across database records without breaking origin pointers, Notion introduced three composable abstractions. First, every block's text items live inside a **text slice** (each block starts with an empty slice); splitting Block A divides its text slice in two and moves the right slice into Block B. Second, all slices currently residing in a block form a **text slice tree**—which can contain slices originating from different blocks (for instance after merges)—and traversing a block's slice tree reconstructs that block's text. Third, every slice permanently belongs to a **text instance**, a conceptual lineage group identified by the ID of the block that originally created the initial slice. Operations reference the stable **text instance ID** instead of a mutable block ID, and Notion maintains a `text_instance <-> block` mapping updated whenever a block receives a slice from a new instance.

This indirection guarantees correctness—after Emma's split, instance `A` maps to both Block A and Block B, so Charlie's operation referencing instance `A` loads both blocks and locates the moved target slice. However, it exposes a severe read-amplification bottleneck: there is no direct block lookup per slice, so splitting a block **99 times** leaves **100 blocks** holding slices from the same text instance. Inserting a single character into one slice would force the server to fetch all **100 blocks** and traverse all 100 text slice trees!

Notion solved this fan-out with **search labels**. Every slice starts with an empty label (`""`), and every binary split appends `L` to the left half and `R` to the right half (splitting `"Build things"` labels `"Build"` as `L` and `"things"` as `R`; splitting `"things"` into `"thing"` and `"s"` produces `RL` and `RR`). Storing search labels in the `text_instance <-> block` mapping and attaching the target slice's known label to each client operation lets the server query only blocks whose label **starts with** the operation's label (for instance, querying instance `A` with prefix `R` fetches 1 block instead of 2). Prefix matching—rather than exact matching—is essential for concurrency safety: if Charlie appends to `R` while Emma concurrently splits `R` into `RL` and `RR`, prefix `R` still matches `RR` so Charlie's edit finds its moved slice. In production Postgres, Notion does not literally store ASCII `'LRL'` strings or run `label LIKE 'LR%'`; they use a **compact encoding that improves storage efficiency fivefold (5×)**. Finally, the authors note (while explicitly stating they have not validated it) that this design could help other node-based editors such as ProseMirror with Yjs, which model splits as a delete in the first node plus an insert in the second—risking leaving concurrent edits stranded in the original node.

### Principle & Rule

- **Stable Lineage IDs + Prefix-Indexed Binary Split Paths:** Address cross-record CRDT operations by immutable text-instance ID plus the client's last-known binary split path (`L`/`R`), and query the instance-to-record index by prefix (`starts with`) using a compact bit/range encoding. *(Stable instance IDs decouple edits from physical block moves, binary split paths prune irrelevant sibling blocks from O(N) down to O(1) in the common case, and prefix matching remains sound when concurrent splits lengthen the target path.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Pressing Enter splits a block into two separate database records; if Emma splits Block A (`'Build things'`) after `'Build'` while Charlie concurrently appends `' quickly'`, Charlie's edit must land in Block B (`'things quickly'`).
- Introduces four concepts: 'text slice' (split into two and moved on Enter), 'text slice tree' (slices in a block, possibly from multiple originating blocks), 'text instance' (stable grouping carrying the originating block's ID), and the `text_instance <-> block` mapping.
- Scaling flaw without labels: splitting a block 99 times yields 100 blocks for one text instance, forcing the server to fetch all 100 blocks and traverse their slice trees for a single character insert.
- 'Search labels' start empty and append `L` or `R` on every split (`L`/`R`, then `RL`/`RR` when splitting `'things'` into `'thing'` and `'s'`); mapping queries use prefix matching ('starts with') rather than exact matching so edits targeting `R` still reach concurrently split `RL`/`RR`.
- In Postgres, Notion does not literally store `'LRL'` and run `label LIKE 'LR%'`; instead they use a compact encoding that improves storage efficiency fivefold (5×).
- Unvalidated comparison: authors suspect this helps other node-based editors like ProseMirror with Yjs, where splits are modeled as deletion in the first block + insertion in the second, causing concurrent edits to stay in the original node.

**What we infer for engineering:**
- A 5× storage gain over ASCII `'L'`/`'R'` strings (1 byte = 8 bits per split step) is consistent with packing 1 bit per binary split step plus a compact length header—or using a lexicographically sortable bit-packed `bytea`/range key (e.g., B-tree range scan `label >= prefix_lo AND label < prefix_hi`) so Postgres serves prefix lookups directly from a B-tree index without regex/LIKE overhead.
- When two blocks are later merged (pressing Backspace at the start of Block B), the block's text slice tree simply attaches the incoming slice without rewriting its text instance ID or search label—preserving routing validity for any delayed offline edits still targeting the pre-merge slice.

*The PostgreSQL schema and bit-packed prefix-range routing example below is an original creation illustrating how Notion's `text_instance <-> block` mapping and prefix search labels avoid 100-block fan-out.*

### Worked Example (Original Created Example): Prefix-Routed `text_instance <-> block` Index with Compact Binary Labels

- **Scenario:** Block A has been split 99 times into 100 separate Postgres rows, and Emma just split slice `R` (`'things'`) into `RL` (`'thing'`) and `RR` (`'s'`). Charlie's slightly stale client sends an insert targeting instance `A`, known search label `R`, origin `A@12` (`'s'`).
- **Implementation:** Represent each binary path (`L`=0, `R`=1) as a compact bit-packed/lexicographic key with B-tree prefix range bounds `[prefix_lo, prefix_hi)` on `(text_instance_id, encoded_label)`. Querying with Charlie's prefix `R` returns only the 2 candidate blocks (`RL`, `RR`) instead of all 100 blocks, and locates origin `A@12` inside `RR`.

```text
-- Conceptual mapping table (production uses compact 5x encoding instead of ASCII 'L'/'R')
CREATE TABLE text_instance_blocks (
  text_instance_id UUID NOT NULL,
  label_key        BYTEA NOT NULL, -- compact bit-packed encoding of L/R split path
  block_id         UUID NOT NULL,
  PRIMARY KEY (text_instance_id, label_key, block_id)
);

-- Routing Charlie's op: { instance: 'A', label: 'R', origin: 'A@12', insert: ' quickly' }
-- Prefix range query on B-tree index (safe under concurrent R -> RL / RR split):
SELECT DISTINCT block_id
FROM text_instance_blocks
WHERE text_instance_id = $1
  AND label_key >= $prefix_lo   -- encoded start of 'R'
  AND label_key <  $prefix_hi;  -- encoded exclusive upper bound of 'R*'

-- Result: fetches ONLY blocks holding RL and RR (2 rows) instead of 100 rows!
-- Server scans those 2 text slice trees -> finds origin A@12 in RR -> inserts in Block C.
```

- **Outcome:** Eliminates O(splits) database read amplification on steady-state edits (fetching 1 block when up to date, or only the small concurrently-split subtree when stale) while preserving 100% correctness across concurrent splits.

### How to Apply Step by Step

1. Separate logical text identity (`text_instance_id`) from physical storage identity (`block_id`) whenever a single user action can move text across database records.
2. Model each block's content as a tree of `text slices` so a block can hold slices descended from multiple originating blocks after splits and merges.
3. Assign every slice a binary split path (`""` -> `L`/`R` -> `RL`/`RR`), index `(text_instance_id, encoded_label, block_id)`, and include the slice's search label in every client mutation.
4. Always query the mapping table by **prefix** (`starts with` / B-tree range scan) rather than exact equality, and compactly bit-encode labels to avoid string bloat in relational indexes.

- **Where to use:** Block-based editors, outliners, Kanban/document hybrids, or hierarchical record stores where text is persisted in separate rows/documents per block and users can split or merge blocks concurrently.
- **When NOT to use:** Single-blob document editors (where the entire document lives inside one CRDT document record), because splitting a paragraph never crosses a database-record boundary.
- **Verification check:** Simulate 99 sequential splits of Block A plus a concurrent append referencing a pre-split label `R`; verify that steady-state edits fetch 1 block, stale edits against `R` fetch only `R*` descendants, and the appended text lands in the exact post-split block.

### Trade-Offs

- **Text-slice cross-block lineage vs. ProseMirror/Yjs delete-and-reinsert block splitting?** Delete-and-reinsert is simpler because every block remains an isolated sequence, but concurrent edits to the moved half can remain stranded in the original block. Notion's text slices preserve user intent across splits at the cost of maintaining an instance-to-block routing index and search labels.
- **Compact bit-packed search labels vs. literal ASCII `'LRL'` strings with `LIKE 'LR%'`?** Literal ASCII labels are trivial to inspect in SQL logs but waste 5× storage in Postgres indexes (especially on heavily split documents); compact encoding adds encode/decode logic in application code in exchange for a 5× storage reduction and tighter index pages.

### Common Mistakes & Anti-Patterns

- Querying the `text_instance <-> block` mapping by exact search-label equality (`label = 'R'`)—which silently drops or fails to route edits whenever a concurrent split turns `R` into `RL` and `RR`.
- Addressing operations by mutable `block_id` instead of immutable `text_instance_id`, causing edits concurrent with Enter-key splits to either fail with missing-origin errors or land in the wrong paragraph.
- Shipping an unindexed `text_instance <-> block` fan-out design without search labels—exposing the backend to O(N) block loads on heavily edited/split documents (99 splits → 100 block fetches per keystroke).

### Knowledge Connections

- **[confirms] arch-hard-parts** (pulling-apart-operational-data): Confirms SAHP Ch. 6: splitting operational state across fine-grained database records creates cross-record coordination and read-amplification hazards that demand explicit routing indexes.
- **[confirms] philosophy-design** (designing-for-performance): Illustrates Ousterhout's critical-path data-structure optimization: binary search labels cut a 100-block fan-out to 1 block, and compact Postgres encoding cuts index storage by 5×.

---

## 4. Production Scale at Millions of Ops/Min, Offline Mode, and AI Agent Collaboration

- **Original heading:** Takeaways
- **URL:** https://software-engineering-brain.vercel.app/articles/notion-concurrent-editing-crdts#production-scale-offline-and-agent-collab

> **Plain idea:** Deployed in July 2025, Notion's CRDT engine processes millions of operations per minute (~2.0M–3.88M shown in production telemetry), proving CRDTs work at massive relational-block scale—and turning collaborative text into a shared platform substrate for Offline Mode, AI agent collaboration, real-time presence, and batched suggestions.

### Full Theory & Reasoning

Turning academic CRDT algorithms (RGA and Peritext) into a production backbone for Notion required bridging research theory with both scale and a flexible block-based data model. Notion deployed the new CRDT system to production in **July 2025**, making it one of the largest CRDT deployments in the world.

In production, the system handles **millions of CRDT operations every minute**. The article's inspected production telemetry chart (`CRDT transaction counts`, spanning roughly 13:15 to 19:00 on a Y-axis from 1.40M to 4.20M) illustrates sustained high-volume load fluctuating between roughly **2.0M and 3.88M transactions** per reporting interval (peaking near 3.88M around 18:35, with brief momentary dips down to ~1.6M–1.9M). Sustaining this throughput on top of block records is precisely why optimizations like run-length compression, first-item-only annotation storage, prefix-indexed search labels, and 5× compact Postgres encoding were essential rather than optional micro-optimizations.

Beyond fixing same-block overwrites for teams of hundreds or thousands of human editors, the CRDT data model became a strategic multiplier for Notion's broader product roadmap. First, it directly underpins **Offline Mode**, ensuring disconnected edits merge cleanly on reconnect rather than wiping out or being wiped out by teammates. Second, it enables **agent collaboration**—allowing AI agents and humans to edit the same live blocks concurrently without colliding on LWW writes. Third, the authors highlight it as the foundation for upcoming capabilities including improved **real-time collaborator presence** and **batched suggestions** that can be published and accepted together as a coherent unit.

### Principle & Rule

- **Treat Conflict-Free State as a Platform Substrate for Offline and AI Agents:** Invest in CRDT data modeling not merely to patch rare human typing collisions, but as the unified concurrency substrate required for Offline Mode, concurrent AI agent editing, fine-grained presence, and batched review suggestions. *(AI agents edit asynchronously and rapidly against live user workspaces just like offline clients do; a CRDT substrate lets humans, offline devices, and agents compose changes safely through one shared deterministic protocol.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Notion deployed this CRDT system to production in July 2025, making it one of the largest CRDT deployments in the world.
- The production system processes millions of CRDT operations every minute.
- Inspected telemetry chart (`CRDT transaction counts`) plots roughly 13:15–19:00 on a 1.40M–4.20M Y-axis, showing ~2.0M–3.88M transactions per interval (peaking ~3.88M around 18:35 with brief momentary dips to ~1.6M–1.9M).
- The CRDT data model supports Offline Mode and agent collaboration, and provides a foundation for improved real-time collaborator presence and batched suggestions that can be published and accepted together.

**What we infer for engineering:**
- AI agents act like high-frequency asynchronous collaborators: without a CRDT substrate, an agent drafting edits over a 10-second LLM latency window would constantly clobber—or be clobbered by—a human typing in the same block under LWW.
- Stable text-item IDs and Peritext-style annotations naturally enable both cursor presence (anchoring a remote caret to an immutable item ID rather than a shifting character offset) and atomic batched suggestions (grouping related insert/delete/annotation operations under a single reviewable transaction ID).

*The human+agent concurrent editing flow below is an original architectural blueprint showing how CRDT session IDs, Lamport clocks, and batched suggestion groups unify human, offline, and AI agent edits.*

### Worked Example (Original Created Example): Unified Human, Offline Client, and AI Agent Collaboration over One CRDT Protocol

- **Scenario:** A user types live in Block A while an AI writing agent takes 8 seconds to propose a multi-phrase rewrite and a mobile device reconnects after 2 hours offline—all targeting the same document.
- **Implementation:** Assign the AI agent its own CRDT session ID (e.g., `Agent42`), emit its proposed edits as a tagged suggestion batch referencing the exact text-instance ID, search label, and origins it read 8 seconds earlier, and let the server merge all three streams deterministically without blocking the human.

```text
LIVE WORKSPACE CONCURRENCY OVER SHARED CRDT SUBSTRATE
-----------------------------------------------------
[Human Browser  | session=H1]  Live typing + Enter split (A -> L, R)  ─┐
[Offline Mobile | session=M9]  2h queued ops on instance A, label ''   ├─> Server CRDT Merge
[AI Agent       | session=AG7] 8s-delayed batch (suggestion_group=sg1) ┘     (Prefix Lookup + RGA + Peritext)
                                                                                  │
                                                                                  v
  1. Human's live keystrokes & Enter split never freeze waiting on AI agent or offline lock.
  2. Mobile's stale ops route via prefix match '' -> {L, R} and resolve cleanly via tombstones.
  3. Agent's batched suggestion ops attach to exact origins and can be accepted/rejected atomically.
```

- **Outcome:** Eliminates 'AI agent locked your paragraph' UX and silent LWW overwrites, allowing humans, offline devices, and LLM agents to edit the exact same blocks safely in parallel.

### How to Apply Step by Step

1. Model AI coding/writing agents as first-class CRDT sessions with distinct session IDs rather than privileged server-side full-block overwriters.
2. Track CRDT transaction throughput, average blocks fetched per operation (search-label selectivity), and tombstone-to-live-text ratio in production telemetry.
3. Anchor real-time collaborator cursors and reviewable suggestion batches to immutable CRDT item IDs rather than brittle character indices.
4. Stress-test offline reconnection storms and concurrent human+agent edit bursts before enabling offline or autonomous-agent write paths.

- **Where to use:** Collaborative SaaS platforms adding Offline Mode, live AI co-editing agents, or Google-Docs-style multi-change review suggestions over shared documents.
- **When NOT to use:** Early MVPs with single-user workflows and zero offline or concurrent-agent requirements, where full CRDT infrastructure introduces upfront schema and migration complexity before product-market fit.
- **Verification check:** Verify under load testing that concurrent human typing + 10-second-delayed AI agent writes + offline replay produce zero lost edits and keep median database block fetches per operation close to 1.

### Trade-Offs

- **Give AI agents CRDT-native operations vs. locking blocks while an agent generates text?** Locking blocks during LLM generation is trivial to build but degrades UX on 5–30 second agent latency windows; CRDT-native agent sessions let humans keep editing freely while agents stream or batch proposals onto stable item origins.
- **Full CRDT migration on existing block-based platform vs. incremental opt-in?** Retrofitting CRDTs onto an established multi-million-op/min relational block store requires careful migration and compact storage engineering, yet unlocks Offline Mode, agent collaboration, presence, and batched suggestions in one unified model.

### Common Mistakes & Anti-Patterns

- Letting AI agents write back full block snapshots via LWW REST endpoints while humans are actively typing in the same document.
- Shipping Offline Mode on top of an LWW backend and assuming users will rarely edit the same blocks while disconnected.

### Knowledge Connections

- **[confirms] fundamentos-arq** (architecture-characteristics-defined): Confirms FSA2 Ch. 4: architectural characteristics like offline resilience, high-concurrency integrity, and future evolvability (agent collaboration, batched suggestions) require foundational data-model decisions, not UI patches.
- **[updates] ai-engineering** (ai-architecture-user-feedback): Updates AIE Ch. 10 on human-AI collaborative product architecture: CRDTs solve the concurrency mismatch between slow asynchronous LLM edits and real-time human editing in shared documents.

---

## Diagrams & Visual Models

### Figure 1 (Inspected Character Tree + Peritext Anchors) — RGA Character Tree Origin Links & Peritext Extendable vs. Non-Extendable Anchors

- **What it shows:** The converged Version 3 RGA tree (`start` -> `A@1..A@6` ['Build '] -> `E@13..E@17` ['cool '] -> `A@7..A@12` ['things'] -> `C@13..C@20` [' quickly'] -> `end`) with origin arrows (both `E@13` and `A@7` point back to `A@6`) and the exact Peritext boundary anchors distinguishing extendable **bold** (`before C@13`) from non-extendable **hyperlink** (`after A@12`).
- **How to read:** Read left-to-right for rendered text order and follow top arrows backward to see each node's immutable origin parent. Compare the two lower span brackets at the right edge of `'s'` (`A@12`): a new character inserted after `A@12` falls inside `[before E@13 .. before C@13]` (inherits bold) but outside `[before E@13 .. after A@12]` (does not extend hyperlink).
- **Key insight:** Moving one anchor from `before C@13` to `after A@12` cleanly separates extendable formatting (bold) from non-extendable annotations (hyperlinks) under arbitrary concurrent insertions.

```text
Origin pointers (both E@13 'c' and A@7 't' reference origin A@6 ' '):
            +-----------------------(origin A@6)---------------------+
            |                                                        v
[start]<-[A@1..A@6]<-[E@13..E@17]   [A@7..A@12]<-[C@13..C@20]  [end]
  ' '     'Build '     'cool '       'things'     ' quickly'    ' '
                       ^                   ^      ^
                       |                   |      |
                       |  after A@6        |      | before C@13
                before E@13          after A@12   |
                       |                   |      |
   BOLD (extendable)   +-------------------|------+  <- Insert after A@12 lands INSIDE bold
   LINK (non-extend.)  +-------------------+         <- Insert after A@12 lands OUTSIDE link

Same-origin conflict rule (e.g., E@18 vs C@13 after A@12): highest Lamport clock first (18 > 13), session ID tie-breaker.
```

### Figure 2 (Cross-Block Split & Search-Label Routing Architecture) — Cross-Block Concurrent Splitting with Text Instances and Prefix-Matched Search Labels

- **What it shows:** How splitting Block A (`"Build things"`) twice produces slices labeled `L` (`"Build"`), `RL` (`"thing"`), and `RR` (`"s"`) across three separate database records while keeping the same `text_instance = A`, and how prefix matching (`starts with 'R'`) routes Charlie's concurrent edit cleanly without scanning unrelated slices.
- **How to read:** Follow top-to-bottom as splits partition the slice tree (`""` -> `L`/`R` -> `RL`/`RR`), then trace Charlie's concurrent operation on the right through the `text_instance <-> block` mapping table using a prefix query (`R*`) instead of exact equality.
- **Key insight:** Stable text instances preserve origin reachability across database records, while compact prefix-matched binary search labels eliminate the 99-split / 100-block read-amplification bottleneck.

```text
               Text Instance A  (initial slice label: "")
                     [ "Build things" ]  (Block A)
                             |
                    Split #1 (Emma presses Enter)
                 +-----------+-----------+
                 v                       v
        label: "L"                  label: "R"
     [ "Build" ] (Block A)      [ "things" ] (Block B)
                                         |
                                Split #2 (concurrent!)
                                   +-----+-----+
                                   v           v
                             label: "RL"   label: "RR"
                         [ "thing" ] (B)  [ "s" ] (Block C)

  MAPPING TABLE (compact 5x Postgres encoding)        CHARLIE'S CONCURRENT OP
  +----------+-------+----------+                     instance: A | label: "R"
  | Instance | Label | Block ID |                     origin: A@12 ('s') + " quickly"
  +----------+-------+----------+                            |
  | A        | L     | Block A  | <-- pruned!                v
  | A        | RL    | Block B  | <-- prefix "R*" matches -> scan B & C only
  | A        | RR    | Block C  | <-- origin A@12 found!  -> Block C = "s quickly"
  +----------+-------+----------+
```

## Concurrent Block-Editor Designs Compared (LWW vs. Delete+Insert CRDT vs. Notion's Text-Slice CRDT)

| Capability / Dimension | Legacy Block LWW (Pre-2025 Notion) | Per-Block CRDT (Delete + Insert Splits) | Notion CRDT (RGA + Peritext + Search-Labeled Slices) |
| --- | --- | --- | --- |
| Concurrent edits to same block | Silent data loss (last arrival overwrites earlier edit) | Deterministic merge via sequence CRDT | Deterministic RGA merge (Lamport clock desc, session ID tie-break) |
| Offline Mode & AI agent edits | High risk of wiping out offline/agent changes on sync | Safe within unchanged blocks; fragile across splits | First-class support via tombstones, stable origins, and cross-block lineage |
| Rich-text formatting edges | Block-wide overwrites drop concurrent styles | Varies; requires Peritext/anchor semantics for extendability | Peritext anchors (`before` next = bold extendable; `after` last = link non-extendable), stored on first item only |
| Concurrent Enter split + append | Overwrites split or drops appended text | Split as delete-in-A + insert-in-B can strand concurrent edit in Block A (e.g., ProseMirror+Yjs pattern) | Text slices + immutable text instance route edit to moved Block B cleanly |
| DB read fan-out after 99 splits | 1 block fetch (but corrupts/loses concurrent edits) | 1 block fetch (isolated per block, no cross-block routing) | 1 block fetch steady-state (or small `prefix*` subtree on concurrent split) via 5× compact Postgres search labels |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] arch-hard-parts#data-ownership-distributed-transactions** (2026-09-18): Demonstrates at millions of ops/min (deployed July 2025) how RGA + Peritext + cross-block text-instance CRDTs replace heavyweight distributed locks and lossy Last-Write-Wins for concurrent, offline-first, and AI-agent collaborative mutations.
- **[CONFIRMS] arch-hard-parts#pulling-apart-operational-data** (2026-09-18): Confirms SAHP Ch. 6's warning that fine-grained record partitioning introduces cross-record operational complexity: storing each document block as its own database row forced Notion to invent text slices, stable text instances, and prefix-queried search labels to prevent 100-block read fan-out after 99 splits.
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-09-18): Confirms Ousterhout's critical-path performance discipline: Notion kept its CRDT fast at millions of ops/min by fixing data-structure and index bottlenecks directly—run-length character grouping, first-item-only annotation storage, binary prefix search labels, and a 5× more compact Postgres label encoding.
- **[UPDATES] pragmatic-programmer#concurrency** (2026-09-18): Updates classic shared-state concurrency advice with modern optimistic replication: combining unique session IDs, Lamport clocks, tombstones, and prefix-matched split paths achieves deterministic lock-free convergence across humans, offline devices, and concurrent AI agents.
