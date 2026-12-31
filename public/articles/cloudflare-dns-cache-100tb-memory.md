# ART-26 · How we saved 100 terabytes of memory by optimizing 1.1.1.1’s DNS cache

> How five successive Rust data-layout optimizations in Cloudflare’s Big Pineapple DNS cache cut per-entry memory by 56%, freed ~100 TB of RAM across >250 billion entries, raised insert throughput 43%, and lowered lookup latency 19%.

- **Author / Organization:** Sebastiaan Neuteboom · Cloudflare
- **Published:** 2026-08-27
- **Track:** Performance Engineering
- **Original Source:** https://blog.cloudflare.com/dns-cache-memory-optimization-1111/
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/cloudflare-dns-cache-100tb-memory
- **Verification Proof:** 10/10 independent Q&A · Ledger 15/17 extracted (2 skipped)

## Understanding the Article

- **Problem solved:** At Cloudflare’s Big Pineapple scale—storing over 250 billion DNS cache entries simultaneously across 1.1.1.1, Gateway DNS, DNS Firewall, and AS112—a single wasted byte per entry costs more than 250 GB of RAM fleet-wide. Idiomatic Rust data structures (`Vec<T>`, `String`, separate section lists, always-allocated owner names, and unboxed `RecordData` enums padded to the 136-byte `NAPTR` variant) silently inflated per-entry memory to 953 bytes net (1.1 KB allocated) and fragmented allocations across the heap.
- **Target audience:** Systems and Rust engineers, performance engineers optimizing high-cardinality in-memory caches, infrastructure teams operating large-scale DNS/networking services, and architects deciding between parsed object graphs and packed binary layouts.
- **Central argument:** At hundreds of billions of immutable in-memory entries, memory optimization is not a speed-for-space trade-off—it is a data-layout and allocation-elimination discipline that improves memory footprint, insert throughput, and lookup latency simultaneously. By freezing growable collections (`Box<[T]>`/`Box<str>`), flattening multi-list headers into compact offsets and bitflags, eliding key-redundant fields (`Option<Box<Name>>`), removing worst-case enum padding, and converging on a hybrid structured-metadata plus contiguous wire-format `Box<[u8]>` buffer built via a reusable scratchspace, Cloudflare cut per-entry footprint by 56% while lifting insert throughput 43% and cutting lookup latency 19%.
- **Progression:** The article establishes fleet-scale byte economics (>250B entries, ECS multiplication) and a custom-allocator benchmark harness before walking step-by-step through five compounding Rust layout optimizations: (1) `Vec`/`String` → `Box<[T]>`/`Box<str>`, (2) single flattened record list + `u16` offsets + bitflag alignment packing, (3) `Option<Box<Name>>` owner elision inferred from `CacheKey`, (4) boxing large `RecordData` enum variants and diagnosing jemalloc size-class rounding + heap scatter, and (5) hybrid structured metadata + contiguous length-prefixed wire-format `Box<[u8]>` with direct-copy lookups and a reusable scratchspace insert buffer—closing with May–July 2026 production resident memory plateaus (~100 TB freed).

### How to Explain to Humans

Imagine storing 250 billion shipping parcels where every tiny envelope is placed inside a giant accordion binder with extra empty slots (just in case it grows, even though it never will), given three separate sub-folders, stamped with the destination address twice, and packed inside a box sized for the rarest grand piano in your catalog. Cloudflare froze the binders, combined the folders, stopped repeating the address, and packed the variable payloads tightly into one flat strip—cutting warehouse space in half while making packers and pickers significantly faster.

### How LLMs Should Operationalize This

Apply this five-stage audit whenever optimizing high-cardinality immutable in-memory caches in Rust or systems languages: (1) wrap the system allocator in a production-mix benchmark that tracks allocation count, allocation bytes, insert throughput, and lookup latency together; (2) replace post-write-immutable `Vec<T>`/`String` with `Box<[T]>`/`Box<str>`; (3) collapse multi-section slices into one contiguous slice with compact `u16` offsets and bitflag-packed booleans to eliminate alignment padding; (4) elide fields that usually duplicate the lookup key via `Option<Box<T>>`; (5) check enum size skew against traffic distribution, and when boxing rare variants still suffers jemalloc bin rounding and heap-scatter cache misses, pivot to structured metadata paired with a single contiguous length-prefixed wire-format `Box<[u8]>` populated via a persistent reusable scratchspace buffer.

## Core Principles

- **At Billion-Entry Scale, Every Struct Byte Is Infrastructure:** When a fleet holds hundreds of billions of cache entries, saving even a handful of bytes per struct multiplies directly into dozens of terabytes and scores of physical servers.
- **Never Pay Growth Overhead for Post-Write-Immutable Data:** Growable containers like `Vec<T>` and `String` belong to construction time; once stored immutably in a cache, convert them to fixed-size boxed slices (`Box<[T]>`, `Box<str>`) to shed capacity words and spare heap slots.
- **Prevent Rare Variants from Taxing the Common Path:** Sum-type enums size every instance to their largest variant; always inspect enum byte size against real traffic frequency so a rare 136-byte variant does not silently pad >80% of traffic.
- **Contiguous Packed Buffers Beat Both Enum Bloat and Heap Boxing:** Replacing per-item boxed heap objects with a single contiguous length-prefixed byte buffer eliminates allocator size-class rounding, cuts allocation count to one, and restores CPU cache locality.
- **Measure Allocations, Throughput, Latency, and Steady-State RSS Together:** Memory optimizations must be gated by both a custom-allocator microbenchmark (tracking byte footprint, allocation count, throughput, and latency) and steady-state production resident memory plateaus.

---

## 1. Fleet-Scale Byte Economics, ECS Amplification, and Custom-Allocator Benchmarking

- **Original heading:** Introduction, What we cache & Benchmarking memory usage
- **URL:** https://software-engineering-brain.vercel.app/articles/cloudflare-dns-cache-100tb-memory#scale-economics-and-measurement-harness

> **Plain idea:** When Cloudflare’s Big Pineapple DNS cache holds over 250 billion entries, every single wasted byte costs over 250 GB across the fleet—especially where EDNS Client Subnet multiplies cached variants. Before touching any data structure, the team built a production-weighted benchmark with a custom Rust allocator wrapper so every memory win could be verified alongside insert throughput and lookup latency.

### Full Theory & Reasoning

Big Pineapple is the shared Rust platform powering Cloudflare’s 1.1.1.1 public resolver, Gateway DNS, DNS Firewall, AS112, and several other DNS services. At any given moment, the fleet holds over 250 billion DNS cache entries in memory. That cardinality turns micro-level struct layout into a fleet-wide hardware budget: a single wasted byte per entry translates directly into more than 250 gigabytes of RAM across the fleet. On cold start, each instance begins with an empty cache and fills up to its configured maximum entry count before evicting older or less popular items. Cache sizes vary by data center, and locations with heavy EDNS Client Subnet (ECS) usage face compounded pressure: because authoritative nameservers return network-specific answers per client subnet, Big Pineapple must cache multiple distinct versions of the same query, increasing both entry count and memory consumed per entry.

Every cached item is a key-value pair modeled by two Rust structs. `CacheKey` identifies the query via `qname: Name`, `qtype: Rtype`, `authenticated: bool`, and `tag: Vec<u8>`. `CacheEntry` holds the DNS response and bookkeeping metadata: `timestamp: UnixTimeStamp`, `inception: Instant`, `ttl: Ttl`, `hits: u32`, `answers: Vec<Record>`, `authority: Vec<Record>`, `additional: Vec<Record>`, and `errors: Vec<ExtendedError>` (plus additional metadata fields). Because these structs were originally written with ergonomic, general-purpose Rust types, several fields carried runtime overhead that became completely dead weight once an entry was inserted into the cache.

To evaluate optimizations rigorously without regressing speed, Cloudflare built a synthetic benchmark that fills the cache with randomly generated entries approximating production traffic: 56% `A` records, 25% `AAAA` records, and 19% `TXT` records, with 1 to 4 records per entry. In this harness, `TXT` records act as a stand-in for all variable-length non-`A`/`AAAA` record types, with payload sizes randomized between 64 and 224 bytes to match the average response size seen for variable-length records in production. Rather than guessing memory consumption from `std::mem::size_of`, the benchmark wraps Rust’s `System` allocator with a custom tracking allocator that records both the exact number of heap allocations and the exact allocated bytes per cache entry, while simultaneously measuring insert throughput and lookup latency across the full cache flow.

Crucially, the author highlights why microbenchmarks alone are never sufficient. Synthetic inputs approximate production rather than reproducing it identically, and real process resident set size (RSS) also depends on shifting traffic mixes, cache occupancy levels, allocator fragmentation state, and memory allocated outside the cache itself. Therefore, every change was validated twice: first in the custom-allocator benchmark (tracking both space and speed) and then by observing steady-state resident memory across production Big Pineapple instances during rollout.

### Principle & Rule

- **Instrument Heap Allocations and Speed Before Optimizing Layout:** Before modifying high-cardinality cache structs, build a production-weighted benchmark wrapped in a counting allocator that records allocation count, allocated bytes, insert throughput, and lookup latency together. *(`size_of::<T>()` hides indirect heap allocations, over-allocated capacities, and allocator bin rounding, while memory-only benchmarks miss CPU regressions on the hot path.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Big Pineapple powers 1.1.1.1, Gateway DNS, DNS Firewall, AS112, and other Cloudflare DNS services, storing over 250 billion DNS cache entries at any given time; wasting 1 byte per entry costs >250 GB fleet-wide.
- On cold start, cache fills to maximum entry count before evicting older or less popular items; cache size varies by data center; EDNS Client Subnet (ECS) requires caching multiple versions of the same query, increasing entry count and per-entry memory.
- Original `CacheKey` fields: `qname: Name`, `qtype: Rtype`, `authenticated: bool`, `tag: Vec<u8>`. Original `CacheEntry` fields: `timestamp: UnixTimeStamp`, `inception: Instant`, `ttl: Ttl`, `hits: u32`, `answers: Vec<Record>`, `authority: Vec<Record>`, `additional: Vec<Record>`, `errors: Vec<ExtendedError>`.
- Benchmark distribution: 56% `A`, 25% `AAAA`, 19% `TXT` (randomized 64–224 bytes as stand-in for all variable-length non-`A`/`AAAA` types), 1–4 records per entry; uses a custom allocator wrapping Rust’s `System` allocator to track allocation count and size per entry alongside insert throughput and lookup latency; validated with production resident memory during rollout.

**What we infer for engineering:**
- Note a subtle distinction between the benchmark allocator (`System`) and production (`jemalloc`, noted later in Section 4): a `System` wrapper accurately counts requested allocation bytes and allocation counts, whereas production RSS also reflects jemalloc size-class rounding and arena overhead—explaining why benchmark net footprint (953 B) differs from benchmark allocations (1.1 KB) and production RSS deltas.
- Any multi-tenant or personalized cache (e.g., GeoIP, A/B cohort, or auth-scoped caches) exhibits the exact same cardinality amplification as ECS and benefits disproportionately from per-entry layout compaction.

*The Rust `GlobalAlloc` counting wrapper below is an original creation illustrating how to measure per-entry allocation count and bytes alongside throughput/latency in a Rust benchmark harness.*

### Worked Example (Original Created Example): Counting `GlobalAlloc` Wrapper for Per-Entry Cache Benchmarking

- **Scenario:** You maintain a Rust service caching 50 million parsed HTTP/API responses in RAM and need a repeatable baseline of heap bytes, allocation counts, insert ops/sec, and lookup nanoseconds before refactoring structs.
- **Implementation:** Wrap `std::alloc::System` in a `#[global_allocator]` backed by atomic counters, snapshot counters before and after inserting a production-weighted synthetic batch, and divide by entry count.

```text
use std::alloc::{GlobalAlloc, Layout, System};
use std::sync::atomic::{AtomicUsize, Ordering::Relaxed};

struct CountingAlloc;
static LIVE_BYTES: AtomicUsize = AtomicUsize::new(0);
static ALLOC_COUNT: AtomicUsize = AtomicUsize::new(0);

unsafe impl GlobalAlloc for CountingAlloc {
    unsafe fn alloc(&self, layout: Layout) -> *mut u8 {
        let ptr = unsafe { System.alloc(layout) };
        if !ptr.is_null() {
            LIVE_BYTES.fetch_add(layout.size(), Relaxed);
            ALLOC_COUNT.fetch_add(1, Relaxed);
        }
        ptr
    }
    unsafe fn dealloc(&self, ptr: *mut u8, layout: Layout) {
        LIVE_BYTES.fetch_sub(layout.size(), Relaxed);
        unsafe { System.dealloc(ptr, layout) };
    }
}

#[global_allocator]
static GLOBAL: CountingAlloc = CountingAlloc;
// Report: bytes_per_entry = delta_live_bytes / N, allocs_per_entry = delta_allocs / N
```

- **Outcome:** Exposes hidden per-entry heap allocations (such as inner `Vec`/`String` buffers) that `std::mem::size_of` misses, providing an exact before/after scorecard for every layout change.

### How to Apply Step by Step

1. Compute your fleet byte multiplier (`live_entries_fleet_wide × 1 byte`) so engineering effort is anchored to real RAM and server savings.
2. Sample production cache traffic to establish record/payload type percentages and size distributions (e.g., Cloudflare’s 56% `A`, 25% `AAAA`, 19% `TXT` 64–224 B, 1–4 records/entry).
3. Instrument a benchmark binary with a custom `GlobalAlloc` wrapper tracking net bytes, total allocation bytes, and allocation count per entry.
4. Run insert throughput and lookup latency benchmarks in the same CI/local suite so no space optimization silently regresses hot-path speed.

- **Where to use:** High-cardinality in-memory caches, routing tables, session stores, feature stores, and indexes holding millions to billions of entries across a fleet.
- **When NOT to use:** Low-cardinality caches (<100k entries) where total RAM is a few megabytes and micro-layout optimization adds maintenance complexity without measurable infrastructure savings.
- **Verification check:** Confirm the benchmark prints net bytes/entry, allocated bytes/entry, allocation count/entry, insert entries/s, and lookup ns on a single repeatable command before making the first struct edit.

### Trade-Offs

- **Synthetic production-weighted benchmark vs. full production traffic replay?** Synthetic distributions (56% A / 25% AAAA / 19% TXT) iterate in seconds and isolate layout mechanics cleanly, but cannot capture allocator fragmentation or non-cache RSS—so they must be paired with steady-state production rollout metrics.
- **Wrapping `System` allocator vs. benchmarking directly under production `jemalloc`?** Wrapping `System` gives deterministic, allocator-agnostic allocation counts and exact requested sizes across changes, whereas `jemalloc` adds real size-class rounding and thread-cache behavior that later affects production RSS.

### Common Mistakes & Anti-Patterns

- Relying solely on `std::mem::size_of::<CacheEntry>()` while ignoring heap-allocated children (`Vec`, `String`, `Box`) that dominate actual per-entry RAM.
- Benchmarking with uniform or single-type synthetic payloads (e.g., 100% `A` records), which hides variable-length `TXT` and rare `NAPTR` layout distortions.

### Knowledge Connections

- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirms FSA2’s rule that architecture characteristics like memory footprint and latency must be objectively instrumented with fitness benchmarks before and during architectural changes.
- **[confirms] philosophy-design** (designing-for-performance): Aligns with Ousterhout’s discipline in APOSD Ch. 20: measure before optimizing so design effort targets the true dominant cost on the critical path.

---

## 2. Freezing Growable Collections (`Box<[T]>`) and Flattening Multi-List Headers with Alignment Packing

- **Original heading:** The cost of capacity & Fewer lists, fewer pointers
- **URL:** https://software-engineering-brain.vercel.app/articles/cloudflare-dns-cache-100tb-memory#immutable-collections-and-struct-packing

> **Plain idea:** Cached DNS responses never grow after insertion, so every `Vec<T>` and `String` wastes an 8-byte capacity word plus unused heap slots. Converting 8 growable fields to `Box<[T]>`/`Box<str>` saved over 15 TB fleet-wide, and collapsing three separate DNS section lists into one list with two 2-byte `u16` offsets—plus packing booleans into a bitflag—shaved another 28+ bytes per entry including hidden Rust alignment padding.

### Full Theory & Reasoning

In Rust on 64-bit platforms, `Vec<T>` is a 24-byte triple: an 8-byte heap pointer, an 8-byte length, and an 8-byte capacity. When elements are pushed, `Vec` checks whether length exceeds capacity and typically grows exponentially—leaving unused tail slots allocated on the heap (for example, a `Vec` with capacity 8 holding 5 items wastes 3 entire slots on the heap). `String` wraps `Vec<u8>` and pays the identical capacity tax. While essential during response parsing and construction, DNS responses in Big Pineapple are strictly immutable once stored in the cache: they are never pushed to again. Replacing `Vec<T>` with `Box<[T]>` (16 bytes: pointer + length, exact heap size) and `String` with `Box<str>` eliminates both the 8-byte inline capacity word and all excess reserved heap slots. Because each Big Pineapple cache entry carried 8 `Vec` and `String` fields, this single conversion saved 64 bytes per entry in struct header size alone (8 × 8 bytes) plus over-allocated heap slack—totaling over 15 terabytes freed across 250+ billion entries.

The second structural inefficiency came from storing the three DNS response sections—`answers`, `authority`, and `additional`—in three separate `Box<[Record]>` fields. Even after dropping capacity, each `Box<[Record]>` still requires 16 bytes (an 8-byte pointer and an 8-byte length) and a separate heap allocation when non-empty. Because DNS wire-format record counts per section always fit inside a `u16` (2 bytes, up to 65,535 records), Cloudflare merged all three sections into a single contiguous list and replaced the two extra `Box<[Record]>` headers (2 × 16 = 32 bytes) with two `u16` section-start offsets (2 × 2 = 4 bytes), saving 28 bytes per entry directly while also reducing heap allocation count.

Cloudflare emphasizes an important compiler-level nuance: byte savings from removing or shrinking fields rarely map 1-to-1 to final struct size because Rust inserts alignment padding between fields and rounds the overall struct size up to a multiple of its largest field alignment (typically 8 bytes on 64-bit CPUs). That rounding cuts both ways: shaving 2 bytes might save 0 bytes if alignment pads them right back, whereas shrinking fields across an alignment boundary yields a bonus drop. For instance, Cloudflare also packed multiple separate `bool` fields into a single bitflag; by eliminating surrounding alignment padding, the struct shrank by more than the raw byte sum of the individual booleans.

### Principle & Rule

- **Flatten Multi-Segment Immutable Data and Audit Alignment Boundaries:** Convert post-write-immutable `Vec<T>`/`String` fields to `Box<[T]>`/`Box<str>`, merge sibling slices into one backing allocation with compact integer offsets, and pack boolean flags into bitflags while inspecting `size_of` for alignment padding. *(Dropping unused capacity, redundant pointer/length pairs, and alignment gaps removes both inline struct bloat and extra heap allocations without sacrificing type safety or slice ergonomics.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- `Vec<T>` stores pointer, length, and capacity; DNS responses are never modified after caching, making the 8-byte capacity field and over-allocated heap slots (e.g., capacity 8 with 5 items leaving 3 slots unused) pure waste.
- Replacing 8 `Vec` and `String` fields per cache entry with `Box<[T]>` and `Box<str>` saves 8 bytes per field (64 bytes per entry) plus excess heap growth space, totaling over 15 terabytes across >250 billion entries.
- Combining `answers`, `authority`, and `additional` into a single list with two `u16` (2-byte) offsets removes two `Box<[T]>` headers (each 8-byte pointer + 8-byte length), saving 28 bytes per entry.
- Rust inserts alignment padding and rounds struct size to a multiple of alignment; packing multiple booleans into a single bitflag reduced surrounding padding and shrank the struct by more than the sum of the individual booleans.

**What we infer for engineering:**
- Calling `.into_boxed_slice()` on a `Vec<T>` whose capacity exceeds its length triggers a shrink/reallocation; for short-lived builders, pre-sizing with `Vec::with_capacity(exact)` or copying from a reusable scratch buffer avoids double-allocation overhead.
- Using `#[test]` assertions on `std::mem::size_of::<CacheEntry>()` (and `RUSTFLAGS="-Zprint-type-sizes"` on nightly) prevents future PRs from accidentally re-introducing 8 bytes of alignment padding via a casual `bool` or `Vec` field.

*The `CompactSections` Rust struct and `size_of` guard test below are original creations demonstrating single-list `u16` section offsets, `Box<[T]>`, and bitflag packing.*

### Worked Example (Original Created Example): Flattening Three `Vec<T>` Sections into One `Box<[T]>` + `u16` Offsets and Bitflags

- **Scenario:** A cached response struct stores `answers`, `authority`, and `additional` as three `Vec<Record>` (72 bytes inline + 3 heap allocations) plus four boolean flags.
- **Implementation:** Concatenate all sections into one `Box<[Record]>`, record `authority_start: u16` and `additional_start: u16`, pack booleans into a `u8` bitflag, and expose zero-cost slice accessors.

```text
pub struct CompactSections<R> {
    records: Box<[R]>,       // 16 B (ptr + len), 1 heap allocation
    authority_start: u16,    // 2 B
    additional_start: u16,   // 2 B
    flags: u8,               // 1 B (packs up to 8 booleans)
} // 24 B total (vs. 72+ B for three Vec<R> + bools)

impl<R> CompactSections<R> {
    pub fn answers(&self) -> &[R] {
        &self.records[..self.authority_start as usize]
    }
    pub fn authority(&self) -> &[R] {
        &self.records[self.authority_start as usize..self.additional_start as usize]
    }
    pub fn additional(&self) -> &[R] {
        &self.records[self.additional_start as usize..]
    }
}

#[test]
fn compact_sections_size_budget() {
    assert_eq!(std::mem::size_of::<CompactSections<u64>>(), 24);
}
```

- **Outcome:** Cuts section header storage from 72+ bytes across up to 3 heap allocations down to 24 bytes and 1 allocation while keeping clean `&[R]` slice APIs for callers.

### How to Apply Step by Step

1. Audit every long-lived cached struct for `Vec<T>`, `String`, `HashMap`, or `VecDeque` fields that are never mutated after insertion; convert them to `Box<[T]>` and `Box<str>`.
2. Identify groups of sibling lists that share the same element type and bounded lengths (fitting in `u16` or `u32`), and merge them into one `Box<[T]>` with integer boundary offsets.
3. Collapse multiple `bool` or tiny enum flags into a bitflag (`u8`/`u16` or `bitflags!`) and inspect total struct size with `size_of` or `-Zprint-type-sizes` to catch alignment padding.
4. Lock the resulting struct sizes with unit tests (`assert_eq!(size_of::<Entry>(), EXPECTED)`) so future feature additions cannot silently regress memory.

- **Where to use:** Read-heavy immutable caches, AST/IR nodes after parsing, compiled routing/ACL tables, and frozen telemetry snapshots.
- **When NOT to use:** Structures mutated in place frequently (where repeated `Box<[T]>` rebuilds would thrash the allocator) or sections whose element counts can legitimately overflow `u16` without explicit bounds checking.
- **Verification check:** Verify `size_of` unit tests pass, confirm `authority_start <= additional_start <= records.len()` invariants hold on boundary inputs (0 records, max `u16` records), and confirm benchmark allocation count drops.

### Trade-Offs

- **`Box<[T]>` exact-fit slice vs. `Vec<T>` with `.shrink_to_fit()`?** `shrink_to_fit()` is only a non-binding hint and still retains the 8-byte `capacity` field inside every struct; `Box<[T]>` drops the 8-byte field at the type level and encodes immutability in the compiler.
- **Single flattened list with `u16` offsets vs. three separate `Box<[Record]>` fields?** Flattening saves 28 bytes/entry and collapses up to 3 heap allocations into 1, at the modest cost of enforcing section-order construction and bounds-checking `u16` offsets.

### Common Mistakes & Anti-Patterns

- Leaving mutable builder types (`Vec<T>`, `String`) inside read-only cache entries out of convenience, paying 8 bytes + heap slack per collection across billions of entries.
- Adding standalone `bool` fields to hot structs without checking `size_of`, inadvertently triggering an entire 8-byte alignment rounding jump.

### Knowledge Connections

- **[confirms] philosophy-design** (modules-should-be-deep): Hiding the flattened single-list + `u16` offset storage behind clean `answers()`/`authority()`/`additional()` slice accessors is a textbook deep module: compact internal complexity behind a simple interface.
- **[confirms] pragmatic-programmer** (while-you-are-coding): Reinforces PRAG’s guidance to understand the concrete resource cost of standard data structures rather than treating library containers as free abstractions.

---

## 3. Context-Inferred Field Elision: Dropping Redundant Record Owners via `Option<Box<Name>>`

- **Original heading:** Dropping the owner
- **URL:** https://software-engineering-brain.vercel.app/articles/cloudflare-dns-cache-100tb-memory#context-inferred-record-owners

> **Plain idea:** In most DNS answers, every record’s owner name is identical to the domain already stored in the `CacheKey`. Instead of storing a duplicate heap-allocated domain name on every record—or paying hot-path CPU cost to follow RFC 1035 wire compression pointers—Cloudflare changed `owner` to `Option<Box<Name>>`, leaving it `None` for the common case and restoring it from `CacheKey` at lookup time.

### Full Theory & Reasoning

Every DNS record carries an owner field identifying the domain name it belongs to. For a standard query like `dig example.com A`, all returned answer records (`example.com. 300 IN A 198.51.100.1` and `198.51.100.2`) share the exact same owner as the queried `qname`. However, owners are not always identical to the query: when a `CNAME` chain is returned (`example.com. 300 IN CNAME cdn.example.com.`, followed by `cdn.example.com. 300 IN A 198.51.100.1` and `.2`), the subsequent `A` records belong to `cdn.example.com.` rather than `example.com.`.

The DNS wire protocol solves repeated domain names via RFC 1035 name compression: after a domain appears once, later occurrences store a 2-byte pointer back to the earlier offset (allowing `www.example.com` to encode `www` plus a 2-byte pointer to `example.com`). While highly space-efficient on the network wire, Big Pineapple intentionally chose NOT to retain wire-format compression pointers inside cached records because dereferencing compression chains during cache lookups is too expensive on the hot path—a deliberate memory-for-speed trade-off that originally stored the full owner name alongside every cached record.

Cloudflare realized they could eliminate the memory duplication for the dominant case without reintroducing wire pointer chasing. Because most cached records have an owner identical to the queried domain—and the `CacheKey` containing `qname` is already in hand during every cache lookup—they changed `Record` to hold `owner: Option<Box<Name>>` alongside `class: Class`, `ttl: Ttl`, `rtype: Rtype`, and `data: RecordData`. When a record’s owner matches the queried domain, `owner` is stored as `None`, avoiding a heap allocation entirely and letting response construction restore the domain directly from `CacheKey`. Only when the owner actually differs (such as `A` records behind a `CNAME`) does `Some(Box<Name>)` allocate the distinct name on the heap. The deliberate architectural trade-off is that `Record` is no longer strictly self-contained—it depends on the surrounding `CacheKey` at read time—in exchange for eliminating heap allocations for the majority of cached records.

### Principle & Rule

- **Elide Value Fields Already Guaranteed by Lookup Context:** When a high-cardinality child object repeats a field from its parent lookup key in the common case, represent it as `Option<Box<T>>` (`None` = inherit from key, `Some` = explicit override) instead of duplicating the allocation. *(In Rust, `Option<Box<T>>` benefits from null-pointer niche optimization (occupying the same 8 bytes as a raw pointer) while eliminating heap allocations and memory duplication whenever the common-case invariant holds.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Illustrates with `dig example.com A`: normal responses return multiple `A` records whose owner matches `example.com.`, whereas `CNAME` responses return `cdn.example.com.` as owner of the subsequent `A` records.
- RFC 1035 wire-format name compression uses 2-byte pointers to earlier domain occurrences (e.g., `www` + pointer to `example.com`), but following compression pointers on cache lookups is expensive on the hot path.
- Updated `Record` struct: `owner: Option<Box<Name>>`, `class: Class`, `ttl: Ttl`, `rtype: Rtype`, `data: RecordData`.
- When `owner` is `None`, response construction restores the queried domain from `CacheKey` (already available during every lookup), avoiding a heap allocation; when different (e.g., behind a `CNAME`), `Some` stores a heap pointer to the full name; `Record` is no longer self-contained, but most cached records require no owner heap allocation.

**What we infer for engineering:**
- Because `Box<Name>` is non-null, Rust’s niche optimization stores `Option<Box<Name>>` in exactly 8 bytes (null = `None`, non-null = `Some`), meaning zero tag overhead inside `Record` while cutting heap allocations to zero for matching owners.
- The same key-elision pattern generalizes cleanly to multi-tenant caches (eliding `tenant_id` on child rows), time-series blocks (eliding metric tags already in the series key), and HTTP caches (eliding canonical host/path on variant records).

*The `resolve_owner` helper below is an original creation illustrating `Option<Box<Name>>` insertion normalization and zero-allocation read resolution from `CacheKey`.*

### Worked Example (Original Created Example): Zero-Allocation Owner Resolution with `Option<Box<Name>>` and `CacheKey`

- **Scenario:** A DNS cache stores both direct `A` answers (same owner as query) and `CNAME` chains (different owner on target `A` records) and needs to reconstruct full wire responses on lookup.
- **Implementation:** During cache insertion, compare each record’s owner against `key.qname`; store `None` when equal and `Some(Box::new(owner))` only on mismatch. During response serialization, borrow `&Name` from `owner.as_deref().unwrap_or(&key.qname)`.

```text
pub struct CachedRecord {
    owner: Option<Box<Name>>, // 8 bytes via niche optimization (None => use key.qname)
    class: Class,
    ttl: Ttl,
    rtype: Rtype,
}

impl CachedRecord {
    pub fn from_parsed(key: &CacheKey, owner: Name, class: Class, ttl: Ttl, rtype: Rtype) -> Self {
        let stored_owner = if owner == key.qname { None } else { Some(Box::new(owner)) };
        Self { owner: stored_owner, class, ttl, rtype }
    }

    #[inline]
    pub fn effective_owner<'a>(&'a self, key: &'a CacheKey) -> &'a Name {
        self.owner.as_deref().unwrap_or(&key.qname)
    }
}
```

- **Outcome:** Eliminates heap allocation for every record matching the queried domain with a single branchless/predictable null check at read time, while preserving exact semantics for `CNAME` and authority/additional records.

### How to Apply Step by Step

1. Inspect cached value structs alongside their lookup key and list every field that frequently duplicates data already stored in the key.
2. Measure what percentage of production entries match the key verbatim (e.g., direct answers vs. `CNAME` chains) to verify the common-case payoff.
3. Replace the always-owned field with `Option<Box<T>>` (so `None` costs 0 heap bytes and 0 extra tag bytes via niche optimization) and normalize on insert.
4. Require callers to pass `&CacheKey` (or a thin lookup view pairing `(&CacheKey, &CacheEntry)`) so non-self-contained records cannot be misused without context.

- **Where to use:** Any key-value cache where child records share a key-derived identifier (domain name, tenant ID, URL host, partition key) in the vast majority of entries and lookups always have the key available.
- **When NOT to use:** APIs that frequently detach and pass individual `Record` values around long after the lookup key is discarded, or workloads where the child field differs from the key in >50% of records.
- **Verification check:** Write unit tests covering both direct `A` answers (`owner.is_none()`) and `CNAME` chains (`owner.is_some()` with target domain preserved verbatim, including case-sensitivity/canonicalization rules), plus `size_of::<Option<Box<Name>>>() == size_of::<usize>()`.

### Trade-Offs

- **Non-self-contained `Record` (`Option<Box<Name>>`) vs. self-contained `Record`?** Giving up strict self-containment couples `Record` reads to `CacheKey`, slightly narrowing where a bare `Record` can be used, but eliminates a heap allocation per matching record across hundreds of billions of entries.
- **Key-elision (`Option<Box<Name>>`) vs. RFC 1035 wire-format 2-byte compression pointers?** RFC 1035 pointers compress even partial suffixes (`www` + pointer to `example.com`), but require multi-hop offset chasing on the hot path; `Option<Box<Name>>` captures the bulk of full-name duplication with a single branch and zero pointer-chasing loops.

### Common Mistakes & Anti-Patterns

- Insisting on pure domain-object self-containment inside a high-cardinality internal cache even when the parent lookup key is guaranteed to exist on every read path.
- Reusing network wire compression tricks (like RFC 1035 pointer chains) directly in hot in-memory lookup structures without measuring pointer-following CPU cost.

### Knowledge Connections

- **[updates] philosophy-design** (better-together-or-better-apart): Demonstrates a concrete systems case where coupling child record resolution to the parent `CacheKey` beats strict object independence because both are always accessed together on the hot path.
- **[confirms] arch-hard-parts** (no-best-practices): Confirms SAHP’s core lesson: 'every domain record must be self-contained' is not a universal best practice—it is a trade-off against heap allocations and memory footprint at fleet scale.

---

## 4. Enum Size Skew (`NAPTR` vs. `A`/`AAAA`), Boxing Variants, and Hidden jemalloc & Locality Costs

- **Original heading:** Enum sizing, Boxing the variants & The costs of boxing
- **URL:** https://software-engineering-brain.vercel.app/articles/cloudflare-dns-cache-100tb-memory#enum-sizing-and-boxing-tradeoffs

> **Plain idea:** A Rust enum is always as big as its largest variant: one rare 136-byte `NAPTR` variant inflated `RecordData` to 144 bytes, wasting >120 bytes on every 4-byte `A` and 16-byte `AAAA` record (>80% of traffic). Boxing large variants shrank the enum to 24 bytes—but exposed two second-order costs: jemalloc size-class rounding (e.g., 40-byte `MX` rounding to 48 bytes) and heap-scattered pointer chasing that hurt CPU cache locality.

### Full Theory & Reasoning

Rust enums are tagged sum types: every instance reserves space for a discriminant tag plus the byte size of the largest variant (rounded for alignment), regardless of which variant is currently active—just as `Option<T>` consumes the same stack/struct footprint whether it holds `Some(T)` or `None`. Modeling DNS record payloads as a flat enum (`RecordData::A(Ipv4Addr)`, `Aaaa(Ipv6Addr)`, `Txt(Txt)`, `Naptr(Naptr)`, `Svcb(Svcb)`, etc.) looks clean and idiomatic, until you inspect the largest variant. In Big Pineapple, `NAPTR` carries three variable-length text fields, a domain name, and two integers, totaling 136 bytes. Adding the variant tag and alignment padding inflated every single `RecordData` instance to 144 bytes.

Crossing that 144-byte size against production traffic exposed massive waste: an `A` record only needs 4 bytes (`Ipv4Addr`) and an `AAAA` record only needs 16 bytes (`Ipv6Addr`), yet `A` and `AAAA` together account for over 80% of Cloudflare’s DNS traffic. Consequently, the overwhelming majority of cached records wasted over 120 bytes of empty padding each—compounded across multiple records per cache entry. Cloudflare’s fourth optimization boxed the larger and less common variants (`Txt(Box<Txt>)`, `Naptr(Box<Naptr>)`, `Svcb(Box<Svcb>)`, etc.) while keeping the tiny, high-frequency `A(Ipv4Addr)` and `Aaaa(Ipv6Addr)` variants inline. That dropped `RecordData` from 144 bytes down to 24 bytes—immediately saving 120 bytes per `A` and `AAAA` record. Even smaller boxed types like `TXT` and `CNAME` came out ahead (24-byte enum + right-sized heap allocation instead of a 144-byte padded enum). Only `NAPTR` paid slightly more (an extra 8-byte pointer + allocation overhead), an easy win given how rare `NAPTR` records are.

Rather than stopping at the textbook Clippy fix (`large_enum_variant`), Cloudflare analyzed the two hidden costs that boxing introduced. First is allocator size-class rounding: Big Pineapple runs on jemalloc (chosen for multithreaded, allocation-heavy workloads), which buckets heap allocations into fixed-size bins. While a 32-byte `TXT` allocation fits cleanly into a 32-byte bin with zero internal fragmentation, an `MX` record requesting 40 bytes is rounded up to a 48-byte bin, silently wasting 8 bytes per record. Second is degraded CPU memory locality: before boxing, all record enum values in an entry resided in a single contiguous allocation; after boxing, each boxed record payload lives in a separate heap region. Reading it requires dereferencing a pointer that often lands in a cold memory page, forcing the CPU to fetch a new cache line. Across millions of entries per instance, boxed payloads scatter across the heap. Neither cost was catastrophic on its own, yet both directly motivated the fifth and most impactful optimization.

### Principle & Rule

- **Treat Enum Boxing as an Intermediate Step When Heap Scatter Matters:** Always eliminate large-variant enum bloat on hot data structures, but measure jemalloc size-class rounding and pointer-chasing cache misses before treating `Box<Variant>` as the final representation. *(Boxing removes catastrophic inline padding (144 B → 24 B) quickly, yet exchanges internal enum waste for allocator bin rounding and fragmented cache lines on every boxed variant.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Rust enums are sum types sized to their largest variant plus tag and padding (illustrated with `Option<T>` and `RecordData`).
- `NAPTR` is the largest `RecordData` variant at 136 bytes (three variable-length text fields, a domain name, and two integers), making the full `RecordData` enum 144 bytes.
- `A` needs 4 bytes and `AAAA` needs 16 bytes; together they make up over 80% of traffic, wasting >120 bytes per record on padding.
- Boxing larger variants (`Txt(Box<Txt>)`, `Naptr(Box<Naptr>)`, `Svcb(Box<Svcb>)`) while keeping `A` and `AAAA` inline shrinks `RecordData` to 24 bytes (saving 120 bytes per `A`/`AAAA`, benefiting `TXT`/`CNAME`, slightly increasing cost on rare `NAPTR`).
- Two costs of boxing: (1) jemalloc rounds allocations to fixed-size bins (32-byte `TXT` -> 32-byte bin = 0 waste; 40-byte `MX` -> 48-byte bin = 8 bytes wasted); (2) poor memory locality—each boxed variant lives in a separate heap region, forcing pointer chasing and extra CPU cache-line fetches across millions of entries.

**What we infer for engineering:**
- Note why the boxed `RecordData` enum was 24 bytes rather than 16 bytes: `Ipv6Addr` is 16 bytes (alignment 1, or 8 bytes when paired with `Box<T>` pointers of alignment 8), plus a 1-byte discriminant tag rounded up to the next multiple of 8 bytes = 24 bytes.
- Enabling Clippy’s `clippy::large_enum_variant` lint in CI catches gross enum skew early, but teams running high-cardinality caches should still inspect actual traffic-weighted variant histograms because even a 24-byte vs. 16-byte enum difference costs terabytes at scale.

*The traffic-weighted enum waste diagnostic snippet below is an original creation showing how to spot `NAPTR`-style skew and jemalloc bin rounding before choosing between boxing and packed buffers.*

### Worked Example (Original Created Example): Traffic-Weighted Enum Bloat & jemalloc Size-Class Audit

- **Scenario:** A protocol parser caches a Rust enum with 12 variants where two tiny variants cover 85% of traffic and one rare metadata variant spans 128+ bytes.
- **Implementation:** Add a diagnostic unit test asserting the enum’s total size and comparing each variant’s payload size against both the enum footprint and jemalloc’s 8/16/32/48/64-byte size classes.

```text
use std::mem::size_of;
use std::net::{Ipv4Addr, Ipv6Addr};

enum RecordDataBoxed {
    A(Ipv4Addr),          // 4 B inline -> 24 B enum (was 144 B)
    Aaaa(Ipv6Addr),       // 16 B inline -> 24 B enum (was 144 B)
    Txt(Box<[u8; 32]>),   // 24 B enum + 32 B jemalloc bin (0 B bin waste)
    Mx(Box<[u8; 40]>),    // 24 B enum + 48 B jemalloc bin (8 B bin waste!)
}

fn jemalloc_small_bin(bytes: usize) -> usize {
    [8, 16, 32, 48, 64, 80, 96, 112, 128]
        .into_iter().find(|&b| b >= bytes).unwrap_or(bytes)
}

#[test]
fn audit_enum_and_bin_rounding() {
    assert_eq!(size_of::<RecordDataBoxed>(), 24);
    assert_eq!(jemalloc_small_bin(32) - 32, 0); // TXT: 0 B rounding waste
    assert_eq!(jemalloc_small_bin(40) - 40, 8); // MX: 8 B rounding waste -> candidate for packed buffer
}
```

- **Outcome:** Quantifies both inline padding saved by boxing (120 B/record on `A`/`AAAA`) and residual jemalloc rounding waste (e.g., 8 B on 40-byte `MX`), revealing exactly when to move past boxing to a contiguous buffer.

### How to Apply Step by Step

1. Run `std::mem::size_of` (and nightly `-Zprint-type-sizes` or `clippy::large_enum_variant`) on every enum stored inside cached collections.
2. Compare variant payload sizes against actual production traffic shares to spot rare giants padding high-frequency variants.
3. As a fast low-risk step, keep the top small/common variants inline and `Box<T>` the rare large ones, checking that the resulting enum size hits your target (e.g., 16 or 24 bytes).
4. If boxed variants still represent a meaningful share of traffic (e.g., 19%+ `TXT`/`MX`/`CNAME`), measure jemalloc size-class rounding and L2/L3 cache misses to evaluate migrating to a contiguous packed buffer.

- **Where to use:** Any Rust/C++ tagged-union or sum-type representation of heterogeneous protocol messages, AST nodes, events, or cache records with skewed variant sizes and frequencies.
- **When NOT to use:** Enums where all variants are roughly equal in size (<=16–24 bytes) or short-lived stack-only enums where boxing would add unnecessary heap allocation overhead on the hot path.
- **Verification check:** Confirm `size_of::<RecordData>()` shrinks to the expected ceiling (e.g., 24 bytes), verify total allocated bytes per entry in the benchmark, and check whether boxed-variant lookup latency shows cache-miss regression.

### Trade-Offs

- **Unboxed flat enum vs. selectively boxed enum variants?** Flat enums maximize contiguity but force every 4-byte `A` record to pay 144 bytes for `NAPTR`; selective boxing cuts 120 bytes/record on >80% of traffic while adding small pointer/allocator overhead to rarer variants.
- **Stop at `Box<Variant>` vs. advance to a contiguous packed byte buffer?** `Box<Variant>` is a tiny, local code diff that preserves typed pattern matching, whereas a packed byte buffer requires custom encoding/iteration logic—worth it only when jemalloc rounding and pointer chasing across boxed variants remain a major fleet cost.

### Common Mistakes & Anti-Patterns

- Adding a large, rare protocol variant directly into a high-cardinality enum without boxing it, silently multiplying RAM usage across every common variant.
- Assuming `Box<T>` uses only `size_of::<T>()` heap bytes while ignoring allocator size-class rounding (e.g., 40 B → 48 B in jemalloc) and L1/L2 cache-line misses from scattered pointers.

### Knowledge Connections

- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Exemplifies iterative trade-off analysis: solving first-order enum padding with `Box<T>` surfaced second-order jemalloc bin rounding and locality costs, guiding the next architectural step.
- **[confirms] philosophy-design** (designing-for-performance): Shows how understanding memory hierarchy (allocator bins and CPU cache lines) uncovers structural performance traps invisible at the high-level language syntax layer.

---

## 5. Hybrid Structured Metadata + Contiguous Wire-Format `Box<[u8]>` and Reusable Scratchspace Insertion

- **Original heading:** Storing records in wire format
- **URL:** https://software-engineering-brain.vercel.app/articles/cloudflare-dns-cache-100tb-memory#hybrid-wire-format-and-scratchspace

> **Plain idea:** Caching complete DNS wire messages breaks down on conditional DNSSEC (`DO` flag) filtering and re-parsing cost. Instead, Cloudflare kept `Record` metadata structured (`Box<[Record]>`) and packed all record payloads into one contiguous length-prefixed `Box<[u8]>` buffer—enabling direct byte copies on lookups (-5% latency) and single-allocation inserts from a reusable scratchspace buffer (+13% insert throughput).

### Full Theory & Reasoning

After exposing the allocator rounding and heap-scatter costs of boxed enum variants, an intuitive next idea is to cache the entire DNS response verbatim in DNS wire format and simply patch per-client fields (such as the message ID) on every lookup. Cloudflare explicitly rejected full-message wire caching for two concrete reasons. First, DNSSEC records are included only when the requesting client sets the `DO` (DNSSEC OK) flag: caching whole wire messages would force either storing two separate cached variants (with and without DNSSEC) or scanning and stripping DNSSEC records out of an already-built wire packet on every non-`DO` lookup. Second, full wire messages incur per-lookup parsing cost that the structured-record approach avoided.

Cloudflare found a far cleaner middle ground: keep the cache entry and per-record metadata (`owner`, `class`, `ttl`, `rtype`) as structured fields inside `Box<[Record]>`, while replacing the `RecordData` enum and all boxed heap allocations with a single contiguous `Box<[u8]>` buffer storing each record’s data as a 2-byte length prefix immediately followed by its raw DNS wire-format bytes. This simultaneously eliminates the 24-byte enum footprint per record, every separate boxed heap allocation, jemalloc per-record size-class rounding, and heap scattering—packing every record payload back-to-back for optimal CPU cache-line locality. The deliberate trade-off is losing O(1) random indexing into record payloads: readers must iterate sequentially through the length-prefixed buffer. Although that adds minor bookkeeping for features such as round-robin rotation of `A`/`AAAA` records, record counts per DNS entry are small enough (1–4 in typical traffic) that sequential iteration overhead is negligible.

The hybrid layout delivered a major bonus on the read hot path. Previously, constructing an outgoing DNS response required serializing every parsed Rust record field by field back into wire format. With pre-encoded raw bytes in `Box<[u8]>`, Cloudflare can copy encoded bytes directly into the outgoing message for `A`, `AAAA`, `TXT`, and all DNSSEC record types—skipping serialization completely. Only record types whose payloads embed domain names (`CNAME`, `NS`, `MX`, and `SOA`) still require parsing at read time so DNS name compression can be applied to the outgoing packet. Because direct-copy types represent the vast majority of traffic, combining direct byte copies with contiguous memory locality reduced cache lookup latency by 5% in benchmarks from this step alone.

Equally clever is how Cloudflare writes variable-length records into the immutable `Box<[u8]>` without allocator churn. Because total encoded byte length is unknown until all records are serialized, building a fresh `Vec<u8>` per entry and shrinking it risks allocator waste (the allocator often cannot reclaim the unused tail of a shrunk `Vec<u8>` allocation) plus repeated growth reallocations. Instead, Cloudflare serializes into a persistent reusable scratchspace buffer that stays allocated across cache insertions—already grown by prior writes, so it rarely reallocates. Once every record is encoded into the scratchspace, they allocate one exact-sized `Box<[u8]>` and `memcpy` the bytes into it. Replacing separate boxed allocations per record with a single exact allocation (and avoiding `Vec::shrink_to_fit` tail waste) boosted cache insert throughput by 13% on its own.

### Principle & Rule

- **Split Hot Metadata from Contiguous Pre-Encoded Payloads via Scratchspace Allocation:** Keep filtering and routing fields structured, pack variable-length payloads into one contiguous length-prefixed `Box<[u8]>` in wire format for direct-copy reads, and assemble them through a persistent scratchspace buffer before a single exact `memcpy`. *(Hybrid representation captures the compactness and zero-serialization speed of wire format without losing per-record metadata filtering (like DNSSEC `DO`), while scratchspace-to-`Box<[u8]>` eliminates both per-item allocations and `Vec` shrink tail waste.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Full-message wire-format caching fails cleanly because DNSSEC records are included only when clients set the `DO` (DNSSEC OK) flag (forcing two cached variants or filtering an already-built message) and incurs full-message parsing cost on lookups.
- Middle ground: keep cache entry and record metadata (`Box<[Record]>`) structured, and store all record data in a single `Box<[u8]>` where each record is a 2-byte length prefix followed by its raw encoded bytes.
- Trade-off: loses random indexing and requires sequential iteration through the buffer, adding slight complexity for round-robin rotation of `A`/`AAAA` records, but negligible cost because record counts per entry are small.
- Direct copy on lookup: `A`, `AAAA`, `TXT`, and all DNSSEC record types copy encoded bytes directly into outgoing messages; only domain-name-bearing types (`CNAME`, `NS`, `MX`, `SOA`) still require parsing to apply DNS name compression. Combined with better locality, this cut lookup latency by 5% in benchmarks.
- Insertion path: write into a persistent reusable scratchspace buffer across cache insertions (rarely reallocating), then allocate one exact `Box<[u8]>` and `memcpy`—replacing per-boxed-record allocations with one allocation and avoiding `Vec<u8>` shrink tail-reclaim waste; boosted insert throughput by 13% alone.

**What we infer for engineering:**
- In multi-threaded Rust caches, the reusable scratchspace buffer is naturally scoped per worker thread (`thread_local!` or passed `&mut Vec<u8>` from the worker loop) so zero locking is needed; capping its retained capacity (e.g., shrinking if an anomalous jumbo response grew it >64 KB) prevents per-thread memory high-water marks from sticking forever.
- Separating structured metadata (`Box<[Record]>`) from raw wire bytes (`Box<[u8]>`) is a classic Structure-of-Arrays (SoA) / data-oriented design split that also lets filters (like skipping DNSSEC records when `DO=0`) inspect only the compact metadata array before touching payloads.

*The Rust scratchspace packer and sequential wire-buffer iterator below are original creations illustrating Cloudflare’s `[u16 len][raw bytes]` `Box<[u8]>` layout and direct-copy vs. domain-compression dispatch.*

### Worked Example (Original Created Example): Scratchspace Packer & Direct-Copy Sequential Reader for `Box<[u8]>`

- **Scenario:** You need to cache 1–4 variable-length DNS records per entry with 1 exact heap allocation on insert and zero re-serialization for `A`/`AAAA`/`TXT`/DNSSEC on lookup.
- **Implementation:** Clear a reusable `Vec<u8>` scratch buffer, append `[len: u16][rdata bytes]` for each record, clone the exact slice into `Box<[u8]>` (`scratch.as_slice().into()` -> single exact allocation + `memcpy`), and walk `(meta, bytes)` pairs sequentially on lookup.

```text
pub fn pack_rdata(scratch: &mut Vec<u8>, raw_records: &[&[u8]]) -> Box<[u8]> {
    scratch.clear(); // Reuses grown capacity across inserts (rarely reallocates)
    for rdata in raw_records {
        let len = u16::try_from(rdata.len()).expect("DNS RDATA fits in u16");
        scratch.extend_from_slice(&len.to_le_bytes());
        scratch.extend_from_slice(rdata);
    }
    // Single exact-sized heap allocation + memcpy; avoids Vec shrink tail waste
    scratch.as_slice().into()
}

pub fn iter_packed<'a>(mut buf: &'a [u8]) -> impl Iterator<Item = &'a [u8]> + 'a {
    std::iter::from_fn(move || {
        if buf.len() < 2 { return None; }
        let len = u16::from_le_bytes([buf[0], buf[1]]) as usize;
        let (payload, rest) = buf[2..].split_at(len);
        buf = rest;
        Some(payload)
    })
}
// On lookup: for (meta, raw) in entry.meta.iter().zip(iter_packed(&entry.data)) {
//   if !do_flag && meta.is_dnssec() { continue; }
//   match meta.rtype {
//     Rtype::Cname | Rtype::Ns | Rtype::Mx | Rtype::Soa => write_with_name_compression(out, raw),
//     _ => out.extend_from_slice(raw), // Direct copy for A, AAAA, TXT, DNSSEC
//   }
// }
```

- **Outcome:** Replaces N boxed allocations with 1 exact contiguous allocation, skips field-by-field serialization on the majority of lookups (-5% lookup latency), and lifts insert throughput (+13%) by avoiding repeated heap resizing.

### How to Apply Step by Step

1. Separate fields needed for filtering, TTL/expiry, and routing (keep structured in `Box<[Meta]>`) from variable-length payloads that mostly pass through to wire output.
2. Classify payload types into direct-copy (raw bytes safe to `memcpy` straight into responses, e.g., `A`/`AAAA`/`TXT`/DNSSEC) vs. context-dependent rewrite types (e.g., `CNAME`/`NS`/`MX`/`SOA` needing name compression).
3. Encode all payloads into one contiguous `Box<[u8]>` using fixed-width length prefixes (`u16` when bounded <=64 KB) and verify sequential iteration cost against typical item counts.
4. Build the packed buffer in a thread-local or worker-owned reusable `Vec<u8>` scratchspace (with a high-water shrink cap) and finalize via `scratch.as_slice().into()` (`Box<[u8]>` exact `memcpy`).

- **Where to use:** High-throughput network proxies, DNS/HTTP/gRPC/Protobuf caches, and storage engines where payloads are mostly forwarded in wire format while metadata still drives per-client filtering or policy decisions.
- **When NOT to use:** Entries with hundreds or thousands of records requiring frequent O(1) random access by index, or workloads where nearly every record payload must be deeply mutated or re-parsed on every read.
- **Verification check:** Verify round-robin `A`/`AAAA` rotation, `DO=0` vs. `DO=1` DNSSEC filtering, and RFC 1035 compression on `CNAME`/`NS`/`MX`/`SOA` responses produce byte-identical wire output to the parsed enum implementation.

### Trade-Offs

- **Hybrid metadata + wire `Box<[u8]>` vs. full wire-format response caching?** Full wire caching saves even metadata bytes on homogeneous traffic, but breaks cleanly when per-client flags like DNSSEC `DO` vary—requiring duplicate cache entries or expensive wire stripping; hybrid caching keeps filtering cheap while preserving direct-copy reads for most types.
- **Sequential length-prefixed buffer vs. adding an offset table for O(1) random indexing?** Sequential scanning requires slightly more care for round-robin `A`/`AAAA` rotation, but avoids storing an extra offset array and is negligible in CPU cost because DNS entries contain very few records (1–4).

### Common Mistakes & Anti-Patterns

- Calling `vec.shrink_to_fit()` after serializing variable-length data into a fresh `Vec<u8>` per entry and assuming the allocator reclaims the unused tail without waste.
- Blindly caching full serialized wire messages without auditing client-dependent conditional sections (like DNSSEC `DO` or header negotiation) that force duplicate cache variants.

### Knowledge Connections

- **[confirms] philosophy-design** (designing-for-performance): Illustrates Ousterhout’s core performance insight: redesigning the fundamental data representation around the critical path yields simultaneous gains in memory, insert speed (+13%), and lookup speed (-5%).
- **[confirms] philosophy-design** (decide-what-matters): Reflects APOSD’s principle of separating what matters on the hot path (`A`/`AAAA`/`TXT`/DNSSEC direct copy) from rare special cases (`CNAME`/`NS`/`MX`/`SOA` name compression).

---

## 6. Stepped Production Rollout, Steady-State Plateau Analysis, and Reinvesting Freed RAM

- **Original heading:** The results
- **URL:** https://software-engineering-brain.vercel.app/articles/cloudflare-dns-cache-100tb-memory#production-rollout-and-steady-state-results

> **Plain idea:** Across a stepped seven-week production rollout (May 18 to July 6, 2026), Big Pineapple’s steady-state resident memory dropped 43% at p99 (9.3 GB → 5.3 GB) and 42% at p90 (6.5 GB → 3.8 GB), freeing ~100 TB of fleet RAM (= 130 Gen 13 servers) while benchmarks proved 56% lower per-entry footprint, 58% lower allocations, +43% insert throughput, and -19% lookup latency.

### Full Theory & Reasoning

To prove that benchmark savings translated to real whole-process memory reductions, Cloudflare rolled out the five optimizations incrementally across Big Pineapple services from May 18, 2026 to July 6, 2026. Because each release shipped one or more of the layout changes, fleet resident memory stepped down in distinct plateaus rather than dropping in one cliff. Critically, interpreting cache memory graphs requires accounting for cold-start refill dynamics: every release restart resets instances to empty caches, creating sharp temporary dips in resident memory before traffic refills the cache to steady state. Cloudflare explicitly notes that the stable plateaus—not the post-restart valleys—represent true steady-state memory usage.

Comparing steady-state plateaus before May 18 and after July 6 confirmed massive gains across every percentile: p99 per-instance resident memory fell from 9.3 GB to 5.3 GB (a 43% reduction), and p90 fell from 6.5 GB to 3.8 GB (a 42% reduction), with fuller-cache instances capturing the largest absolute savings. Once the rollouts settled, aggregate working-set memory across the global fleet was roughly 100 terabytes lower—equivalent to the RAM installed in 130 of Cloudflare’s Gen 13 servers.

The controlled benchmark scorecard quantifies the exact micro-level transformation behind those production numbers: per-entry net footprint fell from 953 bytes to 420 bytes (-56%), per-entry allocations dropped from 1.1 KB to 461 bytes (-58%), cache insert throughput climbed from 625,000 to 893,000 entries/s (+43%), and cache lookup latency dropped from 828 ns to 670 ns (-19%). Notice why the production resident memory drop (42%–43%) is smaller than the benchmark cache reduction (56%–58%): process-wide resident memory includes both the DNS cache and all other non-cache process memory, so cache-only savings are diluted by fixed process overhead.

Finally, Cloudflare treats the freed 100 TB not merely as a hardware cost reduction, but as performance headroom: their plan is to reinvest the freed memory into raising cache entry capacity without increasing total memory usage—directly boosting cache hit rates and cutting upstream authoritative query volume—while continuing to explore further cache optimizations.

### Principle & Rule

- **Evaluate Cache Memory Rollouts on Steady-State Plateaus, Not Cold-Start Dips:** Measure fleet memory optimizations by comparing post-warmup steady-state RSS plateaus across percentiles (p90/p98/p99), accounting for non-cache baseline RSS, and decide deliberately whether to bank freed RAM or reinvest it into higher cache capacity. *(Deploy restarts create misleadingly deep memory drops while caches refill; steady-state plateaus reveal true working-set savings and accurately size safe capacity increases.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Rollout started May 18, 2026 and completed across all Big Pineapple services on July 6, 2026; stepped releases caused multi-step drops; stable plateaus (not initial empty-cache restart dips) represent steady-state usage.
- Production resident memory: p99 dropped 9.3 GB → 5.3 GB (-43%); p90 dropped 6.5 GB → 3.8 GB (-42%); fuller-cache instances saw the largest absolute savings; aggregate fleet working-set dropped ~100 TB (= RAM in 130 Gen 13 servers).
- Benchmark table: per-entry net footprint 953 B → 420 B (-56%); per-entry allocations 1.1 KB → 461 B (-58%); cache insert throughput 625,000 → 893,000 entries/s (+43%); cache lookup latency 828 ns → 670 ns (-19%).
- Production % drop is smaller than benchmark % drop because process resident memory includes both the cache and all other process data.
- Next step: reinvest freed memory into increasing cache capacity without raising memory usage to improve hit rates and lower upstream query volume.

**What we infer for engineering:**
- Using the 56% per-entry footprint cut (953 B → 420 B), reinvesting the freed memory back to the original cache RAM ceiling can theoretically support >2× as many cached entries (~2.27× at constant cache bytes), which yields an asymmetric latency and egress win on long-tail queries and ECS-heavy PoPs.
- Rolling out the five changes across multiple releases over 7 weeks rather than one monolithic drop isolates any subtle protocol correctness or allocator regression to a single small diff.

*The rollout verification scorecard below is an original template showing how to reconcile benchmark per-entry deltas with production steady-state RSS plateaus and capacity reinvestment math.*

### Worked Example (Original Created Example): Reconciling Benchmark Savings with Steady-State Production RSS & Capacity Reinvestment

- **Scenario:** After shipping a stepped cache optimization rollout, leadership asks why p99 process RSS fell 43% when your benchmark promised 56%, and how safely you can raise `max_entries`.
- **Implementation:** Model `RSS_steady = RSS_non_cache + (entries × bytes_per_entry)` on post-warmup plateaus (ignoring deploy restart windows), verify the implied `RSS_non_cache`, and compute the safe new `max_entries` cap with headroom.

```text
STEADY-STATE ROLLOUT RECONCILIATION (EXAMPLE AT p99):
  Pre-rollout steady plateau  : 9.3 GB RSS  (953 B/entry benchmark)
  Post-rollout steady plateau : 5.3 GB RSS  (420 B/entry benchmark)
  Observed RSS reduction      : -4.0 GB (-43.0%)

  Implied cache share before  : 4.0 GB / 0.56 ≈ 7.14 GB cache + ~2.16 GB non-cache RSS
  Implied cache share after   : ~3.14 GB cache + ~2.16 GB non-cache RSS = 5.3 GB

  CAPACITY REINVESTMENT GATE:
  - Wait until cache occupancy >= 95% (past cold-start sawtooth refill)
  - Raise max_entries in +25% steps while tracking p99 RSS <= 8.5 GB safety budget
  - Verify cache hit rate climbs and upstream query QPS drops per step
```

- **Outcome:** Explains the benchmark-vs-RSS gap quantitatively to stakeholders and converts freed memory into measured cache hit-rate gains without risking OOMs.

### How to Apply Step by Step

1. Ship memory layout changes in incremental releases (one optimization per release) so each plateau step is attributable and independently rollbackable.
2. Annotate fleet RSS dashboards (`p90`, `p98`, `p99`) with release markers and wait for full cache refill before reading steady-state deltas.
3. Reconcile benchmark cache % reductions against total process RSS by separating non-cache baseline memory from cache working set.
4. Decide explicitly whether to harvest freed RAM (fewer servers / smaller instances) or reinvest it into higher `max_entries` to improve hit rates and lower upstream load.

- **Where to use:** Production rollouts of any high-memory caching or indexing optimization across distributed fleets.
- **When NOT to use:** Avoid drawing conclusions from single-hour post-deploy graphs on large caches whose warmup/fill time spans hours or days.
- **Verification check:** Confirm that p90, p98, and p99 RSS plateaus remain stable for at least one full cache eviction cycle after the final release, with zero increase in lookup p99 latency or error rates.

### Trade-Offs

- **Bank freed 100 TB as hardware savings vs. reinvest into larger cache capacity?** Banking RAM reduces fleet CapEx immediately, whereas reinvesting into higher `max_entries` on existing servers raises cache hit rates and reduces upstream authoritative traffic and tail latency—Cloudflare chose reinvestment.
- **Stepped multi-week rollout vs. single big-bang optimization release?** Stepped releases take longer (May 18 → July 6) and produce multiple cold-start cache refill dips, but provide clean attribution per optimization and dramatically lower blast radius on critical DNS infrastructure.

### Common Mistakes & Anti-Patterns

- Declaring victory from the post-restart empty-cache RSS trough instead of waiting for steady-state plateaus after caches refill.
- Expecting whole-process RSS percentage drops to equal cache-only benchmark percentages while ignoring fixed non-cache process memory.

### Knowledge Connections

- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Demonstrates real-world governance of memory and latency characteristics: multi-percentile steady-state production telemetry (`p90`/`p98`/`p99`) validating controlled benchmarks.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Stepped multi-release rollout over 7 weeks embodies pragmatic risk containment on tier-0 global internet infrastructure.

---

## Diagrams & Visual Models

### Figure 8 (Inspected Diagram — 8.png) — Hybrid Structured Metadata (`Box<[Record]>`) + Contiguous Wire-Format Buffer (`Box<[u8]>`)

- **What it shows:** A two-tier memory layout where per-record structured metadata (`owner`, `class`, `ttl`, `rtype`) lives in a compact `Box<[Record]>` array while all variable-length record payloads sit sequentially inside one contiguous `Box<[u8]>` buffer, each preceded by a 2-byte length prefix.
- **How to read:** Match each structured `Record[i]` box on top vertically to its corresponding `[len 2B | encoded bytes]` slice in the contiguous `Box<[u8]>` strip below, reading left-to-right via sequential iteration (no per-record pointers or boxed heap allocations).
- **Key insight:** Separating structured metadata from a single contiguous length-prefixed wire buffer eliminates both 144-byte enum padding and jemalloc/cache-miss boxing penalties, while unlocking direct-copy lookups (-5% latency) and single-allocation scratchspace inserts (+13% throughput).

```text
record metadata: Box<[Record]>  (structured fields for filtering, TTL, rtype)
+--------------------+  +--------------------+  +-----------------------+
| Record[0]          |  | Record[1]          |  | Record[2]             |
| owner: None        |  | owner: None        |  | owner: Some(...)      |
| class: IN          |  | class: IN          |  | class: IN             |
| ttl:   300         |  | ttl:   300         |  | ttl:   300            |
| rtype: A           |  | rtype: TXT         |  | rtype: CNAME          |
+---------+----------+  +---------+----------+  +-----------+-----------+
          |                       |                         |
          v                       v                         v
record data: Box<[u8]>  (single exact heap allocation via reusable scratchspace)
+------+-------------+------+-----------------+------+------------------+
| len  | A           | len  | TXT             | len  | CNAME            |
| 2 B  | 4 enc bytes | 2 B  | encoded bytes   | 2 B  | encoded bytes    |
+------+-------------+------+-----------------+------+------------------+
  [direct memcpy]         [direct memcpy]       [parse for compression]
----------------------> sequential iteration (1 contiguous buffer) ----->
```

### Figure 9 (Inspected Chart — 9.png) — Big Pineapple Production Resident Memory Stepped Rollout (p90 / p98 / p99)

- **What it shows:** Three months (Apr 20 – Jul 19, 2026) of Big Pineapple resident memory at p90, p98, and p99, framed by vertical dashed markers at rollout start (May 18) and full-fleet completion (July 6), illustrating stepped steady-state plateau reductions punctuated by brief cold-start restart dips.
- **How to read:** Compare the flat upper plateaus before May 18 against the settled plateaus after July 6 (ignoring the sharp downward spikes when restarted instances start with empty caches and refill). Note p99 dropping 9.3 GB → 5.3 GB (-43%) and p90 dropping 6.5 GB → 3.8 GB (-42%).
- **Key insight:** Steady-state RSS plateaus—not transient post-deploy empty-cache troughs—prove ~100 TB of real fleet working-set savings across 130 Gen 13 servers’ worth of RAM.

```text
RSS (GiB)   Big Pineapple Resident Memory (p90 / p98 / p99)
10.0 |                     | May 18 (Start)                     | Jul 6 (Done)
 9.3 |..____   ____        :                                    :
 8.5 |     \_/    \___    :  p99 (~9.3 -> 5.3 GB, -43%)        :
 7.5 |  ____   ____   \   :  /\    ___                         :
 6.5 | /    \_/    \   \__:_/  \__/   \___   ____   ____       :
 5.3 |/ p90 (~6.5 GB)\     :              \_/    \_/    \___    :  ____  p99 ~5.3 GB
 4.5 |                \____:      ___   ___   ___   ___     \___:_/    \ p98 ~4.8 GB
 3.8 |                     :_____/   \_/   \_/   \_/   \_______ :  ____  p90 ~3.8 GB
 2.5 |  (cold-start dips)  :  (stepped multi-release plateaus)  : (steady state)
     +---------------------+------------------------------------+-----------> Date
    04/20                05/18                                07/06       07/19
```

## Five Successive DNS Cache Memory Layout Optimizations in Big Pineapple

| Stage | Change | Waste Eliminated | Measured Impact | Key Trade-Off |
| --- | --- | --- | --- | --- |
| 1. Freeze Collections | `Vec<T>`/`String` → `Box<[T]>`/`Box<str>` (8 fields/entry) | 8 B capacity word/field + over-allocated heap slots | 64 B/entry struct + heap slack; >15 TB fleet-wide | Entries become immutable after creation (already true in cache) |
| 2. Flatten Lists & Pack | 3 section lists → 1 list + two `u16` offsets + bitflag bools | Two 16 B `Box<[T]>` headers + Rust alignment padding | 28 B/entry from offsets + bonus padding reduction | Requires ordered section construction & `u16` length bounds |
| 3. Drop Owner | `Record.owner` → `Option<Box<Name>>` (`None` = `CacheKey.qname`) | Duplicate full domain heap allocations on matching records | Zero owner heap alloc for most cached records | `Record` is no longer self-contained (needs `CacheKey` on read) |
| 4. Box Large Enum Variants | Keep `A`/`AAAA` inline; `Box` `Txt`/`Naptr`/`Svcb` | 136 B `NAPTR` inflating enum to 144 B on >80% `A`/`AAAA` traffic | `RecordData` 144 B → 24 B (-120 B per `A`/`AAAA`) | Introduces jemalloc bin rounding (40→48 B `MX`) & heap scatter |
| 5. Hybrid Wire + Scratchspace | `Box<[Record]>` meta + 1 `Box<[u8]>` `[2B len][raw]` via scratchspace | Enum overhead, boxed allocs, jemalloc rounding, `Vec` shrink waste | -5% lookup latency (direct copy), +13% insert throughput; total -56% footprint / ~100 TB | Loses O(1) random indexing (sequential scan for round-robin); still parses `CNAME`/`NS`/`MX`/`SOA` |

## Impact on Foundational Books (2026 Evidence)

- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-08-27): Confirms Ousterhout’s thesis with 2026 fleet-scale Rust evidence: redesigning fundamental data representations around the critical path (eliminating capacity fields, enum bloat, and scattered heap boxes in favor of contiguous wire buffers) wins space (-56% footprint, ~100 TB) and speed (+43% insert, -19% lookup) simultaneously rather than trading one for the other.
- **[UPDATES] philosophy-design#better-together-or-better-apart** (2026-08-27): Updates cohesion guidance for billion-entry caches: deliberately breaking strict child self-containment (`Record.owner: Option<Box<Name>>` resolved via `CacheKey`) and splitting metadata from raw wire bytes (`Box<[Record]>` + `Box<[u8]>`) eliminates massive heap overhead whenever lookup context is guaranteed on every read.
- **[CONFIRMS] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-08-27): Confirms FSA2’s measurement discipline: combining a production-weighted custom-allocator microbenchmark with multi-percentile (`p90`/`p98`/`p99`) steady-state production RSS plateaus prevents being misled by `size_of`, non-cache baseline memory, or post-restart cold-start valleys.
- **[CONFIRMS] arch-hard-parts#build-your-own-trade-off-analysis** (2026-08-27): Confirms SAHP’s iterative trade-off methodology: boxing large enum variants solved 144-byte `NAPTR` padding (-120 B on `A`/`AAAA`) but surfaced second-order jemalloc size-class rounding and cache-line scatter—which directly drove the superior hybrid wire-format + scratchspace architecture.
