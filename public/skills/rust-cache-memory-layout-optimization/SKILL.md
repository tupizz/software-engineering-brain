---
name: rust-cache-memory-layout-optimization
description: "Use when optimizing RAM footprint, allocation count, or CPU cache locality of a high-cardinality in-memory cache in Rust (or similar systems languages). Guides a five-stage measurement-backed compaction workflow: custom-allocator production-mix benchmarking, freezing immutable `Vec`/`String` to `Box<[T]>`/`Box<str>`, flattening multi-section lists with compact offsets and bitflags, key-context field elision (`Option<Box<T>>`), diagnosing enum size skew and jemalloc bin rounding, and packing payloads into a contiguous wire-format `Box<[u8]>` via reusable scratchspace."
license: MIT
metadata:
  author: software-engineering-brain
  version: "1.0.0"
  source_type: "article-2026"
  source_work: "How we saved 100 terabytes of memory by optimizing 1.1.1.1’s DNS cache (Sebastiaan Neuteboom · Cloudflare, 2026-08-27)"
  source_sections: "Sec. 1: Fleet-Scale Byte Economics, ECS Amplification, and Custom-Allocator Benchmarking; Sec. 2: Freezing Growable Collections (`Box<[T]>`) and Flattening Multi-List Headers with Alignment Packing; Sec. 3: Context-Inferred Field Elision: Dropping Redundant Record Owners via `Option<Box<Name>>`; Sec. 4: Enum Size Skew (`NAPTR` vs. `A`/`AAAA`), Boxing Variants, and Hidden jemalloc & Locality Costs; Sec. 5: Hybrid Structured Metadata + Contiguous Wire-Format `Box<[u8]>` and Reusable Scratchspace Insertion; Sec. 6: Stepped Production Rollout, Steady-State Plateau Analysis, and Reinvesting Freed RAM"
  domain: "performance-engineering"
  canonical_url: "https://software-engineering-brain.vercel.app/skills/rust-cache-memory-layout-optimization"
  raw_url: "https://software-engineering-brain.vercel.app/skills/rust-cache-memory-layout-optimization/SKILL.md"
---

# High-Cardinality Rust Cache Memory Layout Optimization

> Source: **How we saved 100 terabytes of memory by optimizing 1.1.1.1’s DNS cache (Sebastiaan Neuteboom · Cloudflare, 2026-08-27)** — Sec. 1: Fleet-Scale Byte Economics, ECS Amplification, and Custom-Allocator Benchmarking; Sec. 2: Freezing Growable Collections (`Box<[T]>`) and Flattening Multi-List Headers with Alignment Packing; Sec. 3: Context-Inferred Field Elision: Dropping Redundant Record Owners via `Option<Box<Name>>`; Sec. 4: Enum Size Skew (`NAPTR` vs. `A`/`AAAA`), Boxing Variants, and Hidden jemalloc & Locality Costs; Sec. 5: Hybrid Structured Metadata + Contiguous Wire-Format `Box<[u8]>` and Reusable Scratchspace Insertion; Sec. 6: Stepped Production Rollout, Steady-State Plateau Analysis, and Reinvesting Freed RAM.
> Load [references/article.md](references/article.md) only when you need the full section extraction, diagrams, worked examples, or provenance details.

## Default recommendation

Measure allocations, footprint, insert throughput, and lookup latency together first, then eliminate unused capacity, alignment padding, key duplication, enum bloat, and scattered heap boxes in order before validating on steady-state production RSS plateaus.

## Workflow checklist

Progress:
- [ ] Step 1: Compute fleet byte leverage (`entries × 1 byte`) and build a production-weighted benchmark wrapped in a counting `GlobalAlloc` that logs net bytes/entry, allocated bytes/entry, allocation count/entry, insert ops/s, and lookup ns.
- [ ] Step 2: Convert every post-write-immutable `Vec<T>` and `String` in cached entries to `Box<[T]>` and `Box<str>` to drop 8-byte capacity words and spare heap slots.
- [ ] Step 3: Merge bounded sibling lists into one contiguous `Box<[T]>` with `u16`/`u32` offsets, pack booleans into a bitflag, and lock struct sizes with `size_of` unit tests to catch Rust alignment padding.
- [ ] Step 4: Elide child fields that usually match the parent lookup key using `Option<Box<T>>` (`None` = reconstruct from key on read, zero heap allocation, zero extra tag byte via niche optimization).
- [ ] Step 5: Audit every cached enum’s `size_of` against traffic frequency; box rare giant variants first, then check whether jemalloc size-class rounding and heap-scatter cache misses justify moving to a packed byte buffer.
- [ ] Step 6: For wire-forwarded payloads with metadata filtering (e.g., DNSSEC `DO`), split structured `Box<[Meta]>` from one contiguous length-prefixed `Box<[u8]>` built in a reusable scratchspace buffer (`scratch.as_slice().into()`) so hot types direct-copy on lookup.
- [ ] Step 7: Roll out changes in stepped releases and verify steady-state `p90`/`p98`/`p99` production RSS plateaus (ignoring cold-start refill dips) before harvesting RAM or raising `max_entries`.

## Structural blueprint

```text
STAGE 0: Benchmark Harness (Custom GlobalAlloc + Prod Traffic Mix)
  └─ Tracks: net B/entry | alloc B/entry | alloc count | insert ops/s | lookup ns
STAGE 1: Freeze Containers
  └─ Vec<T> -> Box<[T]>, String -> Box<str>  (drops 8 B cap + heap slack)
STAGE 2: Flatten & Pack Structs
  └─ N sibling lists -> 1 Box<[T]> + u16 offsets; bools -> bitflag; assert size_of
STAGE 3: Context Field Elision
  └─ child.owner -> Option<Box<Name>>  (None => borrow key.qname, 0 heap alloc)
STAGE 4: Enum Skew & Allocator Audit
  └─ Check largest variant vs traffic % -> Box rare giants -> inspect jemalloc bins & cache locality
STAGE 5: Hybrid Metadata + Contiguous Wire Buffer
  ├─ Box<[Meta]> (structured filtering/TTL/rtype)
  ├─ Box<[u8]>   ([2B len][raw wire bytes]... built via reusable scratchspace -> 1 exact memcpy)
  └─ Lookup fast path: direct memcpy for raw-safe types; parse only context-compressed types
STAGE 6: Stepped Prod Rollout
  └─ Compare steady-state p90/p98/p99 RSS plateaus -> bank RAM or raise max_entries
```

## Gotchas & LLM anti-patterns

- Judging memory savings from `size_of::<Entry>()` alone while missing indirect heap allocations, over-allocated `Vec` tails, and jemalloc size-class rounding.
- Calling `Vec::shrink_to_fit()` per entry instead of copying from a persistent scratchspace into an exact `Box<[u8]>`, leaving un-reclaimed tail memory in the allocator.
- Stopping at `Box<Variant>` without realizing that boxed mid-frequency variants still incur jemalloc bin rounding (e.g., 40 B → 48 B) and L1/L2 cache misses from scattered pointers.
- Caching full serialized wire responses blindly when conditional client flags (like DNSSEC `DO`) require storing duplicate variants or parsing/stripping packets on every lookup.
- Reading post-restart cold-start RSS dips as steady-state memory savings or forgetting that fixed non-cache process memory dilutes whole-process RSS % drops compared to isolated cache benchmarks.
- Letting a thread-local reusable scratchspace buffer grow unboundedly after a single rare jumbo payload without resetting/capping its retained capacity.

## Validation loop & acceptance gate

1. Apply the pattern behind an explicit module, container, or harness boundary.
2. Run verification: Confirm `size_of` regression tests pass, differential serialization tests verify byte-identical wire output across all record types and conditional flags (including round-robin and name compression), custom-allocator benchmark shows lower net bytes, lower allocation bytes, higher or equal insert throughput, and lower or equal lookup latency, and production steady-state `p90`/`p99` RSS plateaus drop as predicted.
3. If the gate fails, diagnose the violated invariant or bottleneck, fix it, and re-verify before shipping.

## Why this matters in the AI coding era

When delegating Rust struct compaction to an AI coding agent, always require it to write the counting `GlobalAlloc` benchmark and `assert_eq!(size_of::<T>(), ...)` tests BEFORE editing structs, and instruct it to output a table of every variant’s `size_of` alongside production traffic shares so it never proposes naive `Box<T>` everywhere or breaks wire-format equivalence.

## References

- Detailed reference: [references/article.md](references/article.md)
- Interactive section: https://software-engineering-brain.vercel.app/articles/cloudflare-dns-cache-100tb-memory#scale-economics-and-measurement-harness
- Interactive section: https://software-engineering-brain.vercel.app/articles/cloudflare-dns-cache-100tb-memory#immutable-collections-and-struct-packing
- Interactive section: https://software-engineering-brain.vercel.app/articles/cloudflare-dns-cache-100tb-memory#context-inferred-record-owners
- Interactive section: https://software-engineering-brain.vercel.app/articles/cloudflare-dns-cache-100tb-memory#enum-sizing-and-boxing-tradeoffs
- Interactive section: https://software-engineering-brain.vercel.app/articles/cloudflare-dns-cache-100tb-memory#hybrid-wire-format-and-scratchspace
- Interactive section: https://software-engineering-brain.vercel.app/articles/cloudflare-dns-cache-100tb-memory#production-rollout-and-steady-state-results
- Full article Markdown mirror: https://software-engineering-brain.vercel.app/articles/cloudflare-dns-cache-100tb-memory.md
- Original primary source: https://blog.cloudflare.com/dns-cache-memory-optimization-1111/
