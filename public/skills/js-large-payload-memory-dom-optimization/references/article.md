# Reference Article Sections for `js-large-payload-memory-dom-optimization`

- Original source: https://pierre.computer/writing/on-rendering-diffs

## 4. Halving Browser Memory on >700 MB Diffs via Substring Detachment and Shadow DOM Pooling

- **Original heading:** DON’T FORGET ABOUT MEMORY, Detaching Parsed Strings & Pooling DOM Elements
- **URL:** https://software-engineering-brain.vercel.app/articles/pierre-on-rendering-diffs#string-detachment-and-dom-pooling

> **Plain idea:** Stress-testing `CodeView` on the >700 MB Linux `v6...v7` diff revealed two hidden memory traps: JS substrings silently pinning the entire giant raw patch in memory, and aggressive scrolling thrashing GC by destroying and recreating heavy Shadow DOM shells. Counter-intuitively copying parsed strings (refined via a 1-hour agent loop) cut memory from 2.4 GB to ~1.15 GB and parse time by ~80%, while pooling Shadow DOM containers calmed GC and exposed memory leaks.

### Full Theory & Reasoning

After `CodeView` comfortably handled massive real-world diffs like Bun's Zig-to-Rust rewrite and an even larger Node.js V8 update, Pierre intentionally searched for an even bigger stress test: the diff between Linux v6 and v7 (`Linux v6...v7`), containing more than 700 MB of patch text. Parsing a >700 MB patch into line content and hunk metadata exposed a classic JavaScript engine memory trap: depending on how a JS engine represents substrings (e.g., sliced string pointers), retaining a small parsed line string can keep an internal reference to the entire original giant source string alive, preventing garbage collection from reclaiming hundreds of megabytes of raw patch text.

The fix was delightfully counter-intuitive: **copying strings saved massive memory**. By explicitly forcing parsed line strings to detach from the original patch buffer, Diffs kept only the data structures it actually needed while letting the giant input string be freed. Because this optimization problem was narrow, deterministic, and easy to verify—a clear hypothesis, a parser function with well-tested inputs and outputs, and direct measurements of memory usage and parse time—it proved to be an ideal target for an automated **agent loop**. After roughly one hour of iteration, memory consumption on the Linux `v6...v7` diff plummeted from **2.4 GB to ~1.15 GB**, and parse time dropped by **about 80%**.

Memory pressure wasn't limited to parsing. Even though virtualization keeps the mounted DOM small, aggressive scrolling mounts and unmounts elements at high frequency, creating allocation churn across JS objects, derived data, event handlers, and DOM nodes that surfaces as main-thread garbage-collection pauses. Worse, each file or diff in `CodeView` lives inside a **Shadow DOM wrapper** carrying stylesheets, theme styles, and an **SVG icon atlas**—rebuilding that entire shell every time an item scrolled in or out of view wasted significant CPU and heap. Pierre added a **DOM container pool**: when a file or diff scrolls out of view, `CodeView` strips item-specific DOM and recycles the Shadow DOM shell for the next incoming item. Beyond slashing allocation churn and pushing GC off the scroll path, building the pool delivered an unexpected hygiene bonus: safely reusing containers forced the team to be explicit about clearing references and item-specific state, which directly uncovered and patched several memory leaks.

### Principle & Rule

- **Break Hidden Parent References and Recycle Heavy Shells:** When parsing multi-hundred-megabyte text payloads in JavaScript, explicitly detach retained substrings from the raw source buffer—and pool heavy Shadow DOM wrappers across virtualized scroll churn with explicit reset methods. *(Small string copies free hundreds of megabytes of pinned parent buffers, while DOM container pooling avoids repeated stylesheet/SVG setup, lowers GC pause frequency, and turns implicit memory leaks into explicit reset contracts.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Stress benchmarks: Bun's Zig-to-Rust rewrite, an even larger Node.js V8 update, and then Linux v6 to v7 diff (>700 MB of patch content).
- JS substring representations can retain references to the entire giant source string; copying parsed line strings detaches them and saves memory.
- Used an agent loop (~1 hour of iteration) because the parser problem was narrow, well-tested, and directly measurable; Linux diff memory dropped from 2.4 GB to ~1.15 GB and parse time dropped by ~80%.
- Each file/diff lives inside a Shadow DOM wrapper with stylesheets, theme styles, and an SVG icon atlas; pooling shells reduced allocation churn/GC pauses and explicit cleanup patched several memory leaks.

**What we infer for engineering:**
- Because JS engines optimize away naive `str.slice(0)` or `'' + str` copies, string detachment must be verified empirically in target engines (V8, JavaScriptCore, SpiderMonkey) using heap snapshots or `Buffer`/`TextDecoder` chunked decoding so the raw patch string truly becomes unreachable.
- DOM container pools should cap their maximum idle size (e.g., 1.5–2× max simultaneously visible items) so scrolling past a burst of tiny files does not permanently hoard hundreds of unused Shadow DOM shells.

*The string-detachment helper and Shadow DOM shell pool below are original creations demonstrating both memory techniques described by Pierre.*

### Worked Example (Original Created Example): Detached Chunked Patch Parsing + Shadow DOM Container Pool

- **Scenario:** Parsing a 700 MB patch holds >2 GB in heap after parsing finishes, and rapid scrolling triggers 40–80 ms GC pauses every few seconds while rebuilding Shadow DOM stylesheets and icon sprites.
- **Implementation:** Decode patch lines from `Uint8Array` slices (or explicitly materialize detached copies) so no giant parent JS string is retained, and acquire/release pre-hydrated Shadow DOM shells from a bounded pool with an explicit `reset()` contract.

```text
// 1) Avoid SlicedString retention of a 700MB raw string by decoding per-line from Uint8Array
const decoder = new TextDecoder();
function extractDetachedLine(rawBytes: Uint8Array, start: number, end: number): string {
  // Produces a fresh flat JS string with zero reference to any giant parent JS string
  return decoder.decode(rawBytes.subarray(start, end));
}

// 2) Bounded Shadow DOM shell pool reusing stylesheets, theme, and SVG icon atlas
class DiffShellPool {
  private idle: Array<{ host: HTMLElement; body: HTMLElement; cleanup?: () => void }> = [];
  constructor(private maxIdle = 32) {}

  acquire() {
    const reused = this.idle.pop();
    if (reused) return reused;
    const host = document.createElement('pierre-diff-shell');
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.adoptedStyleSheets = [baseDiffSheet, themeSheet];
    shadow.append(cloneSvgIconAtlas());
    const body = document.createElement('div');
    shadow.append(body);
    return { host, body };
  }

  release(shell: { host: HTMLElement; body: HTMLElement; cleanup?: () => void }) {
    shell.cleanup?.();           // Explicit reference & listener teardown (catches leaks)
    shell.cleanup = undefined;
    shell.body.replaceChildren(); // Strip item-specific DOM, keep styles + SVG atlas
    if (this.idle.length < this.maxIdle) this.idle.push(shell);
  }
}
```

- **Outcome:** Raw patch bytes can be released immediately after parsing, heap drops dramatically, Shadow DOM stylesheets/icon atlases are built only once per pool slot, and explicit `release()` cleanup prevents leaked listeners.

### How to Apply Step by Step

1. Profile your parser on a pathological payload (>100–700 MB) using browser heap snapshots to check whether small parsed strings retain references to the raw input string.
2. Detach parsed substrings (via chunked `TextDecoder` over bytes or verified engine-safe copy primitives) and run a tight automated benchmark/agent loop verifying both output equivalence and heap + parse-time drops.
3. Identify heavy per-item DOM wrappers (Shadow DOM roots, stylesheets, SVG icon atlases) and move them into a bounded container pool.
4. Implement an explicit `release()` teardown contract that clears item DOM, event listeners, and closures before returning a shell to the pool, then verify zero retained detached nodes across 100 scroll cycles.

- **Where to use:** Browser parsers ingesting tens to hundreds of megabytes of text (diffs, logs, CSV/JSON dumps) and virtualized UIs whose items carry non-trivial Shadow DOM or styling overhead.
- **When NOT to use:** Tiny payloads (<1 MB) where string copying only adds overhead, or lightweight plain `<div>` rows where pooling adds state-reset bugs without measurable GC savings.
- **Verification check:** Take a heap snapshot after parsing the stress payload to confirm the raw input string is absent from retained memory, and record a scroll performance trace verifying reduced GC pause time and zero stale-state artifacts on recycled shells.

### Trade-Offs

- **Zero-copy string slicing vs. deliberate substring detachment?** Zero-copy slicing looks faster in microbenchmarks, but if you discard 50% of a 700 MB patch (or drop the raw input after parsing) while keeping sliced lines, the parent string stays pinned in RAM; detaching costs a small copy upfront to reclaim gigabytes.
- **Fresh DOM allocation per mount vs. Shadow DOM shell pooling?** Fresh allocation is simpler and eliminates stale-state risk, whereas pooling introduces explicit cleanup responsibility—yet at high scroll velocities, pooling cuts GC pauses, skips stylesheet/SVG rebuilds, and exposes hidden leaks.

### Common Mistakes & Anti-Patterns

- Assuming `substring()` / `slice()` in JavaScript only retains the visible characters without checking heap snapshots on 100 MB+ inputs.
- Reusing pooled DOM containers without an explicit state/reference reset contract, causing ghost event handlers or leaked closures between files.

### Knowledge Connections

- **[confirms] philosophy-design** (designing-for-performance): Confirms Ousterhout's rule to measure real bottlenecks on critical paths rather than trusting intuition—copying strings sounds slower, yet cut memory in half and parse time by ~80%.
- **[updates] pragmatic-programmer** (while-you-are-coding): Updates Pragmatic Programmer's refactoring/optimization guidance for 2026: narrow, well-tested parser functions with objective memory/latency checks are an ideal fit for rapid ~1-hour agent optimization loops.

---

## 5. O(1) Shared Getter-Backed Options State and Deferred Worker-Pool Syntax Highlighting

- **Original heading:** Sharing `options` State & Deferred Syntax Highlighting
- **URL:** https://software-engineering-brain.vercel.app/articles/pierre-on-rendering-diffs#shared-options-and-deferred-highlighting

> **Plain idea:** Cloning per-file `options` objects turns a simple toggle into an expensive O(N) walk across tens of thousands of files, while synchronous syntax highlighting blows frame budgets. `CodeView` keeps options as shared state exposed through stable getter-backed objects (saving 20–30 MB on the Linux diff) and renders plain text immediately while a Shiki Web Worker pool highlights asynchronously behind a bounded LRU cache with a `prime` pre-warm API.

### Full Theory & Reasoning

Testing on the Linux `v6...v7` diff revealed a surprising bottleneck: changing simple display configuration options—such as split vs. unified layout, line numbers, or line wrapping—was extremely expensive. Originally, `File` and `FileDiff` were each designed to own their own `options` object. That API worked cleanly for a single diff, but when `CodeView` managed tens of thousands of instances, toggling a single setting forced walking every file and diff instance just to allocate and pass a newly spread options object.

Pierre fixed the scaling cliff without breaking the per-item API shape: `CodeView` became the single source of truth for current configuration, and each item received a stable `options` object backed by specialized getters reading directly from that shared state. From a `File` or `FileDiff` component's perspective, it still reads `options` identically, yet values always reflect the latest `CodeView` state. Cosmetic option changes now require zero per-instance object rewriting—`CodeView` updates shared state, re-renders only the currently mounted viewport range, and visible items read the latest settings automatically. Layout-affecting toggles still invalidate height estimates, which were already optimized earlier. Anecdotally, removing tens of thousands of per-instance options clones also saved **20–30 MB** of memory on the Linux diff.

On the processing side, syntax highlighting remained one of the heaviest operations. Diffs uses **Shiki** for its language breadth, solid baseline speed, and portability across browsers, Web Workers, and SSR. However, 'fast enough' breaks down under multiplication: even if a **2,000-line TypeScript file** takes only a few milliseconds to highlight, running that work synchronously inside a tight frame budget across many simultaneously mounted or scrolling files stalls the main thread. `CodeView` therefore makes highlighting strictly **deferred progressive enhancement**: files and diffs render immediately as readable plain text, then request highlighted tokens from a **Web Worker pool** where each worker owns its own Shiki highlighter so multiple jobs run concurrently off the main thread. A bounded **LRU cache** retains highlighted output—preventing redundant re-highlighting when users scroll back while enforcing a hard memory cap—and explicit **`prime` APIs** let callers pre-warm the cache when they know a file is about to enter view.

### Principle & Rule

- **Centralize Shared State Behind Stable Views and Progressively Enhance Heavy Passes:** Replace O(N) per-item configuration fan-outs with stable getter-backed views over one shared state object, and render readable plain content immediately while offloading heavy enrichment (syntax highlighting) to a bounded-LRU worker pool with pre-warming. *(Getter-backed shared views turn O(N) option updates into O(visible) re-renders while saving tens of megabytes, and plain-text-first worker highlighting guarantees zero-blocking readability inside strict frame budgets.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Walking tens of thousands of `File`/`FileDiff` instances to assign newly spread `options` objects made configuration toggles (split/unified, line numbers, line wrapping) extremely expensive.
- Fix: `CodeView` owns current options as source of truth; each item gets a stable options object with specialized getters; cosmetic toggles only re-render the mounted range; anecdotal 20–30 MB memory savings on the Linux diff.
- Uses Shiki (browser, web workers, SSR); even a few milliseconds for a 2,000-line TypeScript file breaks frame budgets when multiplied across many files.
- Deferred highlighting architecture: render plain text immediately → request highlighted output from Web Worker pool (each worker owns its own Shiki highlighter) → bounded LRU cache + `prime` cache pre-warming API.

**What we infer for engineering:**
- Getter-backed options also preserve referential stability (`item.options === prevOptions`), preventing unnecessary framework prop-diff invalidations on unmounted or unchanged items while letting layout-affecting options trigger targeted estimate invalidation.
- Worker highlight queues benefit from viewport-priority scheduling and cancellation tokens so rapidly scrolling past 50 files does not leave workers busy highlighting files the user already left behind.

*The TypeScript getter-backed shared options view and LRU-cached worker highlighter coordinator below are original creations translating Pierre's architecture into concrete code.*

### Worked Example (Original Created Example): Getter-Backed Shared Options View + Plain-Text-First Shiki Worker Pool with LRU & `prime()`

- **Scenario:** Toggling 'Show Line Numbers' across 15,000 diff files freezes the tab for 400 ms, and jumping to a 2,000-line TypeScript file stalls paint until Shiki finishes.
- **Implementation:** Expose one shared `CodeViewOptions` store via a single prototype/getter view shared across items, and paint plain text synchronously while dispatching async Shiki worker jobs behind an LRU cache with a `prime()` pre-warmer.

```text
// 1) Single-source-of-truth options via stable getters (zero O(N) spread walk)
interface ReviewOptions { layout: 'split' | 'unified'; lineNumbers: boolean; wrap: boolean; }

function createSharedOptionsView(getState: () => ReviewOptions): Readonly<ReviewOptions> {
  return {
    get layout() { return getState().layout; },
    get lineNumbers() { return getState().lineNumbers; },
    get wrap() { return getState().wrap; },
  };
}

// 2) Plain-text-first progressive highlighting with bounded LRU + prime()
class HighlightCoordinator {
  private lru = new Map<string, HighlightedTokens>();
  constructor(private pool: WorkerPool, private maxEntries = 200) {}

  renderFile(fileId: string, code: string, lang: string, paint: (res: string | HighlightedTokens) => void) {
    const cached = this.lru.get(fileId);
    if (cached) { this.touch(fileId, cached); paint(cached); return; }
    paint(code); // Immediate plain-text render — never blocks readability
    this.requestHighlight(fileId, code, lang).then(tokens => paint(tokens));
  }

  prime(fileId: string, code: string, lang: string) {
    if (!this.lru.has(fileId)) void this.requestHighlight(fileId, code, lang);
  }

  private async requestHighlight(fileId: string, code: string, lang: string) {
    const tokens = await this.pool.run({ fileId, code, lang }); // Worker owns Shiki instance
    this.touch(fileId, tokens);
    return tokens;
  }

  private touch(key: string, val: HighlightedTokens) {
    this.lru.delete(key); this.lru.set(key, val);
    if (this.lru.size > this.maxEntries) this.lru.delete(this.lru.keys().next().value!);
  }
}
```

- **Outcome:** Toggling cosmetic options updates only mounted items in <2 ms with zero object-cloning heap spike, while files appear instantly as readable plain text and upgrade smoothly to highlighted code.

### How to Apply Step by Step

1. Audit every per-item config/theme object in your virtualized list; move shared settings to the surface coordinator and expose them via stable getter-backed views so toggles never walk all N items.
2. Classify options into cosmetic (re-render mounted slice only) vs. layout-affecting (invalidate height estimates + re-render mounted slice).
3. Render code/diff lines as plain text on the first paint frame so readability is decoupled from syntax highlighting latency.
4. Run syntax highlighting (e.g., Shiki) inside a Web Worker pool where each worker owns its highlighter instance, wrap results in a bounded LRU cache, and expose a `prime` API for predictable next-up files.

- **Where to use:** Multi-thousand-item virtualized surfaces with global display settings (themes, wrap, density, split/unified) and expensive per-item enrichment passes (syntax highlighting, markdown/AST rendering, inline diff word-tokenization).
- **When NOT to use:** Small views (<50 items) or static server-rendered code snippets where passing plain immutable props and SSR highlighting is simpler and introduces zero client worker overhead.
- **Verification check:** Measure toggle latency across 10,000+ items (confirm O(visible), not O(N)), verify plain text paints on the first frame even when workers are throttled, and confirm highlighted cache memory stays flat under sustained scrolling.

### Trade-Offs

- **Shared getter-backed options vs. immutable per-item config props?** Immutable per-item spreads are idiomatic for small React/UI trees, but create O(N) CPU spikes and 20–30 MB heap overhead at tens of thousands of instances; getter-backed shared state breaks pure value-object semantics in exchange for O(1) global updates.
- **Plain-text-first deferred highlighting vs. waiting for highlighted tokens before paint?** Waiting avoids a brief flash of unstyled code, but stalls scrolling and readability whenever workers fall behind; plain-text-first plus `prime` caching keeps interaction instant while hiding the unstyled flash on predictable scrolls.

### Common Mistakes & Anti-Patterns

- Iterating over all N unmounted model instances to clone/spread a new `options` object whenever the user clicks a UI toggle.
- Caching syntax-highlighted output in an unbounded `Map` without LRU eviction, causing browser tabs to grow indefinitely during long review sessions.

### Knowledge Connections

- **[confirms] philosophy-design** (information-hiding-and-leakage): Preserves the public `options` interface shape on `File`/`FileDiff` while hiding the shared-state storage optimization cleanly behind getters.
- **[confirms] pragmatic-programmer** (bend-or-break): Decouples immediate code readability from syntax highlighting latency, letting the UI degrade gracefully to plain text under heavy load.

---

## 6. Remaining Browser Ceilings (CSS Paint, Worker Serialization, Minified Lines) and WebKit/Safari Reality

- **Original heading:** WRAP THIS UP ALREADY & P.S. Apple, Safari, Please
- **URL:** https://software-engineering-brain.vercel.app/articles/pierre-on-rendering-diffs#remaining-bottlenecks-and-webkit-reality

> **Plain idea:** Even after major wins in virtualization, layout, and memory, browser-only diff rendering still hits three hard ceilings—CSS layout/paint during aggressive scroll, worker-pool serialization on tens-of-thousands-line files, and unvirtualized ultra-long minified lines—plus five concrete Safari/WebKit gaps that matter deeply for macOS and Tauri developer tools.

### Full Theory & Reasoning

Pierre closes with refreshing architectural honesty ('Should all of this be happening in a browser? Probably not. But, you know, challenge accepted') by cataloging the three major rough edges that remain unresolved after all of `CodeView`'s wins. First, **CSS layout and paint** have now become the single largest bottleneck during aggressive scrolling; while fine in normal use, layout and paint dominate frame time when scrolling hard, and even throwing **agentic research loops** at the problem has yielded little progress so far. Second, **worker-pool serialization** creates a surprising main-thread tax: syntax-highlighting a file with tens of thousands of lines requires shipping large payloads across worker boundaries, which at times is expensive enough to dominate the main thread—pointing toward moving heavy highlighting/diff workloads into a **server-based streaming** pipeline where appropriate. Third, while `CodeView` virtualizes lines vertically, it does **not** virtualize horizontal scrolling or extremely long single lines (such as minified JS or CSS); mounting one such line still incurs a hefty DOM hit (distinct from Pierre's separate safeguards that stop the syntax highlighter from crashing on very long lines). Future plans for Diffs include lightweight editing, semantic diffs, and selectively offloading work to the server.

The postscript (`P.S. Apple, Safari, Please`) documents a critical cross-engine reality for anyone building modern developer tools: WebKit is not an optional edge case because of macOS and the growing popularity of **Tauri** desktop apps. Yet browser primitives that behaved reliably across Chrome and Firefox frequently regressed in WebKit—feeling like 'one step forward and then a half step back.' Pierre lists five concrete Safari/WebKit issues encountered while building `CodeView` and Diffs: (1) significantly worse **sticky compositing performance** than Chrome or Firefox, allowing the Inverse Sticky Technique to still blank under aggressive scrolling; (2) **Developer Tools observability gaps** making it hard to trace issues across JS, layout, paint, and compositing—specifically opaque gray **`other`** time blowing up frame buffers with no explanation; (3) **off-screen compositing rules** that are difficult to predict; (4) deep **scrolling/layout bugs when injecting slot containers**, filed upstream as **WebKit Bug 308027** (`https://bugs.webkit.org/show_bug.cgi?id=308027`); and (5) **`requestAnimationFrame` remaining capped at 60Hz** even on higher refresh-rate displays.

### Principle & Rule

- **Know Where Browser Primitives End and Server Streaming or Engine Testing Begins:** Track the non-JS bottlenecks that surface after optimizing JS (CSS paint, worker postMessage serialization, unvirtualized long lines) and test continuously on WebKit/Safari early—especially when shipping macOS or Tauri tools. *(Once JS algorithms and memory are fast, browser-engine internals (CSS layout/paint, structured-clone IPC, and WebKit compositing quirks) become the dominant ceiling and determine when workloads should shift to server streaming.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Three unresolved bottlenecks: (1) CSS layout and paint dominating aggressive scrolling (even after throwing agentic research loops at it); (2) worker-pool serialization dominating the main thread on tens-of-thousands-line highlighted files (pointing to server-based streaming); (3) no horizontal/ultra-long-line virtualization for minified JS/CSS (separate from highlighter crash safeguards).
- Future plans for Diffs: lightweight editing, semantic diffs, and moving some work onto the server where it makes sense.
- Five concrete Safari/WebKit issues (critical due to macOS and Tauri): worse sticky compositing performance (Inverse Sticky can still blank under aggressive scroll), DevTools opacity (gray `other` blowing up frame buffers), unpredictable off-screen compositing rules, slot container scroll/layout bug (`https://bugs.webkit.org/show_bug.cgi?id=308027`), and `requestAnimationFrame` capped at 60Hz on high-refresh-rate displays.

**What we infer for engineering:**
- Notice the sharp contrast between where Pierre's agentic loops succeeded vs. stalled: narrow, deterministic, locally measurable JS parser work dropped RAM by >50% and time by ~80% in one hour, whereas opaque browser-engine CSS layout/paint behavior (with black-box `other` frame costs) resisted agentic iteration—reinforcing that observability gates agentic optimization.
- For worker serialization bottlenecks before adopting full server streaming, chunking highlight requests by visible line windows (e.g., 200-line slices rather than whole 50k-line files) or transferring compact typed-array token buffers can shrink main-thread structured-clone spikes.

*The browser-vs-server boundary and WebKit verification matrix below is an original creation turning Pierre's unresolved bottlenecks and Safari postscript into an engineering decision gate.*

### Worked Example (Original Created Example): Cross-Engine Risk & Client-vs-Server Offload Decision Gate

- **Scenario:** A team shipping a Tauri/web AI code-review client hits 120 ms main-thread spikes on 30k-line highlighted files, DOM stalls on minified bundle diffs, and blanking complaints exclusively from macOS Safari/Tauri users.
- **Implementation:** Apply Pierre's four-point ceiling checklist: guard ultra-long lines at DOM mount time (not just in the highlighter), slice or server-stream huge highlighted files, apply CSS containment where measurable, and run a dedicated WebKit/Tauri regression matrix.

```text
BROWSER CEILING & WEBKIT RELEASE GATE
[1] Long-line DOM Guard   : Collapse/truncate lines > 4,000 chars before DOM mount
                            (highlighter crash guard alone still lets minified lines blow DOM)
[2] Worker IPC Budget     : Highlight by visible chunk OR stream pre-tokenized HTML/tokens
                            from server when file > 10k lines (avoid main-thread clone spike)
[3] CSS Paint Profiling   : Profile aggressive scroll separately from steady scroll;
                            avoid blind CSS tweaks without timeline attribution
[4] WebKit / Tauri Matrix : Test on real macOS WebKit (120Hz display):
                            - Sticky compositing drag test (blanking check)
                            - Shadow DOM / <slot> dynamic injection check (cf. WebKit #308027)
                            - Zero reliance on rAF for >60Hz scroll smoothness
```

- **Outcome:** Prevents browser-only architectures from silently failing on minified bundles, massive highlighted files, or macOS/Tauri WebKit engines.

### How to Apply Step by Step

1. Add explicit DOM-layer guards (collapse/preview toggle or horizontal windowing) for ultra-long single lines like minified JS/CSS—do not rely solely on syntax-highlighter crash guards.
2. Measure structured-clone / `postMessage` main-thread time when returning highlighted tokens for 10k–50k line files; switch to visible-window chunking or server-side streaming once worker IPC dominates frame time.
3. Profile aggressive scroll separately from normal scroll so CSS layout/paint bottlenecks surface early, and avoid burning agent loops on black-box engine behavior lacking fine-grained profiling signals.
4. Include real Safari / WebKit (and Tauri WebView if applicable) on high-Hz hardware in CI/QA gates—specifically testing sticky compositing, Shadow DOM slot injection, and high-refresh scroll smoothness.

- **Where to use:** Any high-performance browser or Tauri developer tool pushing Web Workers, Shadow DOM, and CSS compositing to their limits across Chrome, Firefox, and Safari/WebKit.
- **When NOT to use:** Internal Chrome-only utilities with small payloads where server streaming infrastructure or cross-engine WebKit workarounds would be premature complexity.
- **Verification check:** Verify minified single-line files do not stall mount, 30k-line highlighted files stay under frame budget during worker transfer/streaming, and macOS Safari/WebKit passes sticky-drag and dynamic-slot tests.

### Trade-Offs

- **100% client-side browser worker highlighting vs. server-based streaming?** Client-side workers avoid backend compute and work cleanly offline/locally (e.g., Tauri/DiffsHub edge), but hit main-thread serialization walls on tens-of-thousands-line files; server streaming removes client serialization/parse cost at the expense of server infra and network latency.
- **Vertical-only line virtualization vs. 2D (vertical + horizontal) virtualization?** Vertical-only keeps text selection, copy-paste, and wrapping natural for 99% of source code, whereas 2D horizontal virtualization adds major selection/DOM complexity—making explicit long-line truncation/collapse guards a pragmatic middle ground for minified assets.

### Common Mistakes & Anti-Patterns

- Assuming that moving heavy work to a Web Worker makes it 'free' on the main thread while ignoring structured-clone serialization time on massive return payloads.
- Developing and benchmarking exclusively in Chromium and treating Safari/WebKit testing as a late QA afterthought—especially for macOS/Tauri developer apps.

### Knowledge Connections

- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Illustrates risk-driven engineering: explicitly cataloging unresolved bottlenecks (CSS paint, worker IPC, minified lines, WebKit bugs) prevents silent production cliffs and guides the next architectural horizon (server streaming).
- **[confirms] legacy-code** (working-with-feedback): Shows why tight observability drives optimization speed: clear feedback made parser optimization fly in 1 hour, while opaque Safari `other` frame bars stalled debugging and agent loops.

