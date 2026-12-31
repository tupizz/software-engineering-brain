---
name: crdt-block-editor-architecture
description: "Use when designing or migrating a collaborative block-based rich-text editor from Last-Write-Wins (LWW) to CRDTs—especially when blocks are stored as separate database records and must support Offline Mode or concurrent AI agent editing. Produces an RGA run-compressed sequence model, Peritext extendable/non-extendable boundary anchors, and a prefix-indexed text-instance routing layer for concurrent block splits."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "How Notion handles concurrent editing with CRDTs (Angelique Nehmzow, Emma Guo, Fabricio Pontes Harsich, Stephan Boyer · Notion, 2026-09-18)"
  source_sections: "Sec. 1: From Last-Write-Wins Block Overwrites to RGA Sequence CRDTs; Sec. 2: Conflict-Free Rich-Text Formatting with Peritext Boundary Anchors; Sec. 3: Concurrent Block Splits via Text Slices, Text Instances, and Search Labels"
  domain: "engineering-practice"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/crdt-block-editor-architecture"
  raw_url: "https://software-engineering-brain.vercel.app/skills/crdt-block-editor-architecture/SKILL.md"
---

# Block-Based CRDT Rich-Text & Cross-Block Split Architecture

> Source: **How Notion handles concurrent editing with CRDTs (Angelique Nehmzow, Emma Guo, Fabricio Pontes Harsich, Stephan Boyer · Notion, 2026-09-18)** — Sec. 1: From Last-Write-Wins Block Overwrites to RGA Sequence CRDTs; Sec. 2: Conflict-Free Rich-Text Formatting with Peritext Boundary Anchors; Sec. 3: Concurrent Block Splits via Text Slices, Text Instances, and Search Labels.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Combine run-compressed RGA + Peritext boundary anchors with immutable text-instance IDs and compact prefix-matched binary search labels whenever CRDT text can split across separate database records.

## Workflow checklist

Progress:
- [ ] Step 1: Model plain text as an RGA tree with `start`/`end` sentinels, globally unique `(sessionId, lamportClock)` IDs, tombstone deletes (never physical removal while offline/in-flight ops exist), highest-Lamport-clock-first same-origin sorting with session ID tie-breaking, and contiguous run-length grouping.
- [ ] Step 2: Model rich text via Peritext add/remove annotation operations stored as arrays on the first item of each span only, using `end = before(nextItem)` for extendable styles (bold, italic) and `end = after(lastItem)` for non-extendable marks (hyperlinks, mentions).
- [ ] Step 3: Decouple cross-block splits from mutable database record IDs by wrapping items in `text slices` organized into block-local `text slice trees` under an immutable `text_instance_id`.
- [ ] Step 4: Assign every text slice a binary split path (`""` -> `L`/`R` -> `RL`/`RR`), include the label in client operations, and index `(text_instance_id, compact_encoded_label, block_id)` in Postgres for B-tree prefix range scans.
- [ ] Step 5: Always query the instance-to-block mapping by **prefix** (`starts with`)—never exact equality—so concurrent re-splits (`R` -> `RL`/`RR`) still route stale edits to the right block.
- [ ] Step 6: Assign AI co-editing agents and offline clients first-class CRDT session IDs so humans, offline queues, and asynchronous agents converge deterministically without LWW overwrites.

## Structural blueprint

```text
BLOCK-BASED CRDT EDITOR ARCHITECTURE
1. Sequence Layer (RGA): [start] <- (session@lamport, runLen, deleted?) -> [end]
   - Same-origin tie-break: Lamport clock DESC, then sessionId
2. Rich-Text Layer (Peritext): annotations[] stored on FIRST item of span
   - Extendable (bold/italic):   end = before(nextItem)
   - Non-extendable (link/ref):  end = after(lastIncludedItem)
3. Cross-Block Split Layer:
   - Block record holds a `text slice tree` (slices may come from multiple text instances)
   - Every op addresses `(text_instance_id, search_label_prefix, origin_id)`
   - Mapping table `(text_instance_id, compact_bit_label, block_id)` queried via PREFIX range
   - Eliminates O(splits) fan-out (99 splits -> 100 blocks) & shrinks Postgres label storage ~5x
```

## Gotchas & LLM anti-patterns

- Physically deleting RGA nodes instead of keeping tombstones—silently breaking or misplacing any offline or in-flight insert whose origin was just deleted.
- Using wall-clock time instead of Lamport clocks + unique session IDs, causing replicas with skewed device clocks to diverge permanently.
- Anchoring hyperlink end boundaries `before(nextItem)` like bold—trapping subsequent user typing inside the link URL.
- Querying `text_instance <-> block` search labels with exact equality (`=`) instead of prefix (`starts with`), dropping edits whenever the target slice was concurrently split (`R` -> `RL`/`RR`).
- Storing literal ASCII `'LRL'` paths with `LIKE 'LR%'` in Postgres instead of a compact bit/range encoding, inflating index size ~5× on heavily split documents.
- Modeling block splits as delete-in-block-A + insert-in-block-B when cross-split concurrent edits must follow the moved text into Block B.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Run a deterministic concurrency test suite verifying: (1) permutation-invariant RGA convergence with tombstones and run splits; (2) concurrent bold + italic merge plus extendable bold vs. non-extendable hyperlink typing at `A@12`; (3) 99 sequential splits + concurrent append to stale label `R` fetching only `R*` blocks and landing in the exact post-split block.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When wiring AI writing or coding agents into a collaborative editor, never let agents POST full-block LWW replacements—assign each agent a CRDT session ID and emit fine-grained RGA/Peritext operations (optionally grouped into a reviewable suggestion batch) so 10-second LLM latency never clobbers live human typing.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/notion-concurrent-editing-crdts#rga-sequence-crdt-foundations
- Interactive section: https://software-engineering-brain.vercel.app/articles/notion-concurrent-editing-crdts#peritext-rich-text-annotations
- Interactive section: https://software-engineering-brain.vercel.app/articles/notion-concurrent-editing-crdts#concurrent-block-splits-text-slices
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/notion-concurrent-editing-crdts.md
- Original primary source: https://www.notion.com/blog/how-notion-handles-concurrent-editing-with-crdts
