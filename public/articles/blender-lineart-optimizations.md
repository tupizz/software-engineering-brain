# ART-28 · Blender LineArt optimizations

> How unglamorous profiling-led fixes cut Blender 5.4 LineArt time by 2.7× across standard scenes (175 → 65 ms) and 75.8× on a many-objects shadow scene (39.6 s → 0.52 s)—while using less memory and less code.

- **Author / Organization:** Aras Pranckevičius · Aras Pranckevičius
- **Published:** 2026-12-16
- **Track:** Performance Engineering
- **Original Source:** https://www.aras-p.info/blog/2026/12/16/Blender-LineArt-optimizations/
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/blender-lineart-optimizations
- **Verification Proof:** 10/10 independent Q&A · Ledger 10/14 extracted (4 skipped)

## Understanding the Article

- **Problem solved:** Blender's CPU-based LineArt modifier (which generates 2D Grease Pencil strokes from 3D scene geometry, occlusion depth, and optional light-space shadow boundaries) was taking up most of export time on a test file and collapsing to ~40 seconds per frame on scenes combining many objects with shadow-boundary lines—due to hidden quadratic O(n²) object lookups and mutex/allocator contention designed for 4-thread CPUs rather than modern 16+ thread hardware.
- **Target audience:** Performance engineers, graphics/DCC/game-engine developers working on CPU geometry pipelines, systems engineers debugging multi-core scaling bottlenecks, and maintainers of long-lived C/C++ codebases.
- **Central argument:** Major performance breakthroughs in mature CPU pipelines rarely require exotic algorithms—they come from profiling representative and combinatorial stress scenes before forming hypotheses. Fixing untested O(n²) scaling (Dawson's First Law) and replacing legacy mutex/shared-free-list bottlenecks that break down on 16+ thread CPUs beat rewriting the spatial acceleration structure that codebase experts assumed was the culprit—delivering 2.7× to 75.8× speedups alongside lower memory usage and smaller code.
- **Progression:** The article moves from an accidental profiling discovery during FBX exporter work, to an architectural overview of Blender's NPR line systems and LineArt's 7-stage CPU pipeline, to two incremental 12-step Apple M4 Max benchmark waterfalls (4-scene geomean and a many-objects shadow stress scene) illustrating Dawson's First Law, to three durable performance-engineering lessons (measure instead of guessing, core-count scaling, triple-win stopping criteria), closing with an honest end-of-2026 reflection on maintaining mature projects in the era of LLM ('lollum') agent swarms.

### How to Explain to Humans

Imagine trying to speed up a busy drafting studio where everyone swears the bottleneck is the blueprint filing cabinet (the quad-tree). Instead of rebuilding the cabinet first, you time the studio with a stopwatch—and discover two much sillier problems: when a project has lots of rooms and shadows, every drafter re-checks every single room against every other room (O(n²)), and 16 drafters are standing in line for one shared eraser box (mutex contention). Replacing the room scan with an index map and giving each drafter their own tray makes normal jobs 2.7× faster and worst-case jobs 76× faster—before you even touch the filing cabinet.

### How LLMs Should Operationalize This

Operationalize this article when optimizing mature multi-threaded CPU pipelines: (1) always pair typical-workload geomean benchmarks with combinatorial stress tests (high entity count × optional flags like shadows) to expose hidden O(n²) loops per Dawson's First Law; (2) never rely on domain-expert intuition about which stage is slowest—profile end-to-end and rank optimizations by measured impact; (3) eliminate quadratic lookups first (`Map lookups`), then remove cross-core contention (`Per-thread free lists`, `Batch allocation`, `Per-thread markers`) written for ~4-thread CPUs that stall on 16+ threads, and only touch spatial acceleration structures (`Tile limit`, `Change tree build`) once larger, simpler wins are exhausted; (4) treat faster + less memory + smaller code as an ideal pragmatic stopping bar.

## Core Principles

- **Profile Before Optimizing—Never Trust Bottleneck Intuition:** Even engineers deeply familiar with a codebase routinely misidentify the primary bottleneck; measure real workloads before rewriting complex structures like spatial trees.
- **Hunt Untested O(n²) Feature Combinations (Dawson's First Law):** Quadratic algorithms slip past small test scenes into production and collapse at scale; explicitly benchmark high-entity counts combined with optional feature flags.
- **Re-Audit Legacy Synchronization for Modern Core Counts:** Mutexes and shared allocators that scaled adequately on 4-thread CPUs ten years ago turn into primary bottlenecks on 16+ thread CPUs and should be replaced with thread-local structures and batching.
- **Stop at the Triple Win: Faster, Less Memory, Less Code:** Optimization work does not need exotic complexity to be complete; landing a PR that improves speed while simultaneously reducing memory footprint and code size is an ideal pragmatic stopping point.

---

## 1. Why Blender LineArt Runs on CPU and How Its 7-Stage Geometry Pipeline Works

- **Original heading:** Introduction & Line Art in Blender
- **URL:** https://software-engineering-brain.vercel.app/articles/blender-lineart-optimizations#lineart-cpu-pipeline-architecture

> **Plain idea:** While profiling a new FBX exporter, Aras discovered that LineArt calculation was consuming most of the export time. Unlike screen-space GPU shaders, LineArt runs on the CPU because it produces real editable geometry—including hidden occluded lines—through a 7-stage projection, quad-tree tiling, intersection, occlusion, and chaining pipeline.

### Full Theory & Reasoning

The optimization effort began serendipitously—fitting Aras Pranckevičius's self-described habit of diving into off-tangent problems (his Blender contributions since 2022 originally started partly from a tweet by Arseny and partly while he was building a house). While developing a new FBX exporter and profiling export times on a test file, he noticed that 'Line Art calculation' accounted for most of the total export time.

Blender offers three main non-photorealistic (NPR) line-drawing systems, each from a different architectural era: (1) Grease Pencil, introduced in 2008 (Blender 2.48) as a simple viewport annotation tool ('scribble little notes over viewport') that evolved into a full production drawing toolset (highlighted by the 2023 *Inklines Across the Spider-Verse* talk); (2) FreeStyle, introduced in 2013 (Blender 2.67) as a separate render-engine-style system that computes 2D strokes from scene geometry with rich procedural rendering and compositing control; and (3) LineArt, introduced in 2021 (Blender 2.93) as a Grease Pencil modifier rather than a standalone render engine, generating stroke geometry that feeds directly into Grease Pencil—and since 2024 (Blender 4.3), directly into Geometry Nodes for procedural control and custom tooling.

Both FreeStyle and LineArt execute on the CPU for fundamental architectural reasons: they are not render-time image-space edge filters. Instead, they synthesize actual stroke geometry, including potentially occluded lines, so downstream tools can join, smooth, restyle, or transform those strokes—all operations that currently live on the CPU. Blender 3.3 (2022) previously delivered an earlier wave of LineArt optimizations by multi-threading parts of the computation and simplifying portions of the code.

LineArt's CPU computation follows seven sequential stages: (1) Load geometry—iterate scene objects to gather vertices, triangles, edges, and metadata; (2) Project—project geometry into active camera clip space and cull irrelevant elements; (3) Build acceleration structure—partition the screen into tiles, bin triangles into tiles, and recursively subdivide crowded tiles into a quad-tree; (4) Intersect triangles—while building tiles, compute triangle-triangle intersections and record intersection lines; (5) Line occlusion—query the tile structure to determine which lines are occluded by triangles, split partially occluded lines, and record 'occlusion depth' (how many surfaces cover a segment) so different drawing styles can target different depths; (6) Chain lines—connect lines sharing endpoints into continuous strips/chains; and (7) Convert chains into Grease Pencil strokes. When shadows are enabled, a very similar pass also runs from the perspective of the light.

### Principle & Rule

- **Understand Pipeline Output Contracts Before Proposing Architectural Rewrites:** Before asking 'why isn't this on the GPU?', map what downstream consumers require (exact topology, occluded segments, occlusion-depth counts, endpoint chains) and profile the actual stages on the current execution model. *(Jumping straight to a GPU rewrite breaks downstream CPU geometry contracts (like Grease Pencil/Geometry Nodes chaining and occlusion depth), whereas understanding the 7-stage pipeline reveals orders-of-magnitude CPU wins with zero behavioral breakage.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Aras started contributing to Blender in 2022 partly because of a tweet by Arseny and partly because he was building a house; he stumbled into LineArt while profiling export times on a test file for a new FBX exporter.
- Blender's 3 NPR line tools: Grease Pencil (2008, Blender 2.48; 2023 'Inklines Across the Spider-Verse' talk), FreeStyle (2013, Blender 2.67, separate render engine), LineArt modifier (2021, Blender 2.93; combinable with Geometry Nodes since 2024, Blender 4.3).
- FreeStyle and LineArt run on CPU because they are not image-space render features; they generate actual geometry including potentially occluded geometry that can be joined, smoothed, or altered on the CPU.
- 7 stages: (1) Load geometry, (2) Project to camera clip space & cull, (3) Screen-tile quad-tree acceleration structure, (4) Triangle-triangle intersection during tile build, (5) Tile-based line occlusion splitting + occlusion-depth count, (6) Chain lines sharing endpoints, (7) Convert to Grease Pencil strokes. Shadows run a very similar pass from the light's perspective. Blender 3.3 (2022) previously multi-threaded parts of LineArt.

**What we infer for engineering:**
- Because export pipelines (such as FBX export) evaluate scene dependency graphs including active modifiers, slow viewport/modifier code silently degrades unrelated workflows—making end-to-end profiling across adjacent tools a high-leverage bug finder.
- Adding a light-perspective shadow pass effectively doubles the geometry pipeline work and multiplies cross-object state interactions, creating an especially fertile surface for untested performance regressions.

*The instrumented 7-stage CPU pipeline profiler harness below is an original blueprint illustrating how to instrument each LineArt-style stage (plus optional shadow pass) so profiling exposes real stage dominance before changing architecture.*

### Worked Example (Original Created Example): Stage-Level Scoped Timing Harness for a Multi-Stage CPU Geometry Pipeline

- **Scenario:** An exporter or CAD/DCC evaluation step feels unexpectedly slow, and teammates debate whether to port stroke generation to GPU compute shaders or rewrite the quad-tree.
- **Implementation:** Wrap each of the 7 logical stages (plus the optional light-perspective shadow pass) in zero-overhead scoped timers alongside object/triangle counters so wall-clock time is attributed accurately across both typical and stress scenes.

```text
struct PipelineTimings {
  double load_geom_ms = 0, project_cull_ms = 0, quadtree_build_ms = 0;
  double tri_intersect_ms = 0, line_occlusion_ms = 0, chain_lines_ms = 0;
  double emit_strokes_ms = 0, shadow_pass_ms = 0;
  size_t objects = 0, triangles = 0, edges = 0;
};

void evaluate_line_pipeline(Scene& scene, bool shadows, PipelineTimings& t) {
  SCOPED_MS(t.load_geom_ms)      load_objects_and_meshes(scene, t);
  SCOPED_MS(t.project_cull_ms)   project_clip_space_and_cull(scene);
  SCOPED_MS(t.quadtree_build_ms) build_screen_tile_quadtree(scene);
  SCOPED_MS(t.tri_intersect_ms)  intersect_tile_triangles(scene);
  SCOPED_MS(t.line_occlusion_ms) split_occluded_and_count_depth(scene);
  if (shadows) {
    SCOPED_MS(t.shadow_pass_ms)  run_light_space_shadow_pipeline(scene);
  }
  SCOPED_MS(t.chain_lines_ms)    chain_shared_endpoints(scene);
  SCOPED_MS(t.emit_strokes_ms)   convert_chains_to_strokes(scene);
}
```

- **Outcome:** Exposes exact per-stage wall-clock percentages and scaling exponents across object counts before anyone invests weeks in an unnecessary GPU port or wrong-stage rewrite.

### How to Apply Step by Step

1. Audit downstream consumers of the pipeline (editable geometry, occluded topology, occlusion depth, procedural nodes) to confirm which execution constraints are non-negotiable.
2. Map the pipeline into crisp logical stages (ingest, transform/cull, spatial index, intersections, visibility/occlusion, chaining, output) plus optional modes like shadow passes.
3. Profile the full caller workflow (e.g., export or frame evaluation) rather than only isolated microbenchmarks so unexpected modifier dominance surfaces immediately.
4. Record both runtime per stage and entity counts (objects, triangles, threads) to establish a repeatable baseline before editing any algorithm.

- **Where to use:** CPU-bound geometry, CAD, vector-graphics, compiler, or ETL pipelines where downstream stages require exact structured topology rather than approximate raster output.
- **When NOT to use:** Pure screen-space visual effects (such as Sobel/depth-normal edge shaders) where no downstream tool needs vector topology or occluded-line depth metadata.
- **Verification check:** Confirm that generated output geometry (visible strokes, occluded segments, occlusion-depth values, and chained strips) remains bit-for-bit or geometrically equivalent across all test scenes after pipeline changes.

### Trade-Offs

- **CPU topological stroke generation vs. GPU image-space NPR edge detection?** GPU image-space filters are much faster for pure final-pixel outlines, but cannot natively yield editable vector geometry, occluded hidden lines with occlusion-depth counts, or Geometry Nodes modifier inputs the way CPU LineArt does.
- **Embedded modifier (LineArt -> Grease Pencil) vs. standalone render engine (FreeStyle)?** Embedding LineArt as a modifier unlocks composability with Grease Pencil and Geometry Nodes, but couples its calculation latency directly into interactive scene evaluation and exporters like FBX.

### Common Mistakes & Anti-Patterns

- Assuming 'CPU = inherently slow, must rewrite on GPU' before measuring whether algorithmic bugs and lock contention explain 95%+ of CPU runtime.
- Benchmarking a modifier only in isolation while ignoring how callers like exporters invoke it across complex multi-object dependency graphs.

### Knowledge Connections

- **[confirms] fundamentos-arq** (pipeline-architecture): Illustrates FSA2's Pipeline Architecture in a graphics engine: each discrete filter stage (load, project, tile, intersect, occlude, chain, emit) transforms geometry cleanly, making stage-level instrumentation straightforward.
- **[confirms] philosophy-design** (designing-for-performance): Aligns with APOSD Ch. 20: before making invasive architectural changes, measure the real critical path end-to-end.

---

## 2. Dawson's First Law of Computing: Untested O(n²) Combinations and the 76× Many-Objects Fix

- **Original heading:** Let's speed it up some more then! — Quadratic Scaling & Dawson's First Law
- **URL:** https://software-engineering-brain.vercel.app/articles/blender-lineart-optimizations#quadratic-scaling-dawsons-law

> **Plain idea:** Why did one test scene take 40 seconds per frame while four standard scenes averaged 175 ms? Combining many LineArt objects with shadow-boundary lines hit untested O(n²) object-count scaling—proving Dawson's First Law of Computing. Fixing just the quadratic map lookups dropped that scene from 39,577 ms to 1,900 ms (20.8×) in one step, and the full PR brought it to 522 ms (75.8×).

### Full Theory & Reasoning

Aras followed a classic, disciplined optimization loop—gather several test scenes, profile, inspect what is slow, and fix it—resulting in a pull request already merged for upcoming Blender 5.4. Yet when presenting his benchmark charts on an Apple M4 Max, he deliberately separated one custom scene from the 4-scene geometric mean: the 4 standard scenes improved from 175 ms to 65 ms (2.69× faster, summarized by Aras as ~2.5×), whereas the excluded scene started at an astonishing 39,577 ms (~40 seconds per frame).

The culprit was a classic combinatorial testing blind spot: the excluded scene combined many objects having LineArt applied with the 'plz lines on shadow boundaries' option enabled. Because that specific combination had never been performance-tested at scale, quadratic O(n²) complexity with respect to object count survived in several places throughout the code.

Aras invokes Dawson's First Law of Computing verbatim: 'O(n^2) is the sweet spot of badly scaling algorithms: fast enough to make it into production, but slow enough to make things fall down once it gets there.' In small developer test files with a handful of objects, linear scans inside per-object loops finish in milliseconds and never raise alarms. Once a real user scene has hundreds or thousands of objects plus shadow boundaries enabled, n² explodes into 40-second stalls.

The empirical chart for the many-objects scene makes the impact unmistakable: the very first optimization step—'Map lookups'—collapsed frame time from 39,577 ms straight down to 1,900 ms, a 20.8× speedup (95.2% runtime reduction) from eliminating quadratic lookups alone, while also cutting the 4-scene geometric mean by 21.1% (175 ms → 138 ms). Subsequent unglamorous improvements across contention, object loading, allocation, shadows, and chaining drove the many-objects scene all the way down to 522 ms (~0.5 seconds per frame, a 75.8× total speedup).

### Principle & Rule

- **Test Scaling Exponents Across Feature Combinations, Not Just Typical Inputs:** Always pair representative geometric-mean benchmarks with high-N combinatorial stress tests (large entity counts × optional feature flags) so O(n²) loops fail loudly in development instead of production. *(By Dawson's First Law, O(n²) algorithms hide effortlessly behind small N or default flags; separating outlier scaling benchmarks from the geomean keeps both everyday performance and catastrophic scaling cliffs visible.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Pull request is already merged for upcoming Blender 5.4; Aras describes the optimizations as 'nothing fancy or very interesting, to be honest.'
- On 4 test scenes (geomean, Apple M4 Max): Initial 175 ms -> Final 65 ms (~2.5× faster; exact ratio 2.69×).
- Excluded scene had many objects with LineArt applied + 'plz lines on shadow boundaries' enabled; untested combination had quadratic complexity with object count in several places.
- Quotes Dawson's First Law of Computing: 'O(n^2) is the sweet spot of badly scaling algorithms: fast enough to make it into production, but slow enough to make things fall down once it gets there.'
- On many-objects scene (Apple M4 Max): Initial 39,577 ms -> Map lookups 1,900 ms -> Final Endpoint link 522 ms ('40 seconds per frame -> half a second per frame').

**What we infer for engineering:**
- Reporting a single aggregate metric across mixed scenes would either hide a 40-second cliff (if weighted lightly) or drown out subtle 5–10% improvements on normal scenes (if weighted heavily); reporting a standard-scene geomean alongside dedicated stress-scene charts is a superior benchmarking practice.
- Automated complexity regression checks (running the same feature-flag matrix at N=100 and N=1,000 and flagging any runtime ratio >25× instead of ~10×) catch Dawson's First Law violations before code ever merges.

*The C++ linear-scan-to-hash-map refactor and 10× scaling-exponent CI check below are original creations illustrating how to eliminate and prevent Dawson's First Law O(n²) object lookups.*

### Worked Example (Original Created Example): Replacing O(n²) Object Lookups with O(1) Map Lookups + Scaling-Exponent Guard

- **Scenario:** A shadow-boundary pass resolves each generated edge back to its source object metadata. With 10 objects it takes <1 ms, but with 2,000 objects linear search across the object list creates a 40-second quadratic cliff.
- **Implementation:** Build a flat hash map (`ObjectKey -> ObjectIndex`) once during object loading so shadow and edge passes perform O(1) lookups instead of O(n) scans inside per-object/per-edge loops, then enforce a scaling-ratio check at N and 10×N.

```text
// BEFORE: O(N_objects * N_edges) — passes tiny tests, collapses at scale
ObjectInfo* find_object_linear(Span<ObjectInfo> objs, ObjectID id) {
  for (ObjectInfo& o : objs) { if (o.id == id) return &o; } // O(n) per lookup!
  return nullptr;
}

// AFTER: O(N_objects) build once + O(1) map lookup per edge/shadow check
Map<ObjectID, int> build_object_index(Span<ObjectInfo> objs) {
  Map<ObjectID, int> index;
  index.reserve(objs.size());
  for (int i = 0; i < objs.size(); ++i) index.add_new(objs[i].id, i);
  return index;
}

// CI Dawson's First Law Guard (feature flag matrix: shadows=ON/OFF):
// Measure t(N=200) vs t(N=2000). Linear ~10x; O(n log n) ~13x; O(n^2) ~100x.
// FAIL if t(2000) / t(200) > 25.0
```

- **Outcome:** Eliminates quadratic object-count explosions immediately (mirroring Aras's 39,577 → 1,900 ms drop) and prevents future PRs from silently reintroducing O(n²) loops under optional feature flags.

### How to Apply Step by Step

1. List every optional mode or modifier flag (e.g., shadow boundaries, occlusion depth, multi-collection filtering) and build at least one high-entity-count stress scene testing non-default combinations.
2. Keep stress-outlier benchmarks separate from your typical-scene geometric mean so catastrophic cliffs neither hide nor distort everyday gains.
3. Inspect profiles on the stress scene for inner-loop linear scans (`find`, linked-list walks, repeated array searches over object/edge lists) and replace them with pre-indexed hash maps or direct integer IDs.
4. Add an automated scaling-exponent test comparing N vs. 10×N runtime so any O(n²) regression is caught before release.

- **Where to use:** Any system where entity counts can span 3+ orders of magnitude (10 to 10,000+ objects, nodes, services, rows, or files) and optional flags enable cross-entity passes.
- **When NOT to use:** Tiny, provably bounded sets (e.g., <=8 fixed enum slots or <=16 stack elements) where a linear array scan beats hash-map hashing and pointer chasing in L1 cache.
- **Verification check:** Run the stress benchmark at N and 10×N with optional flags enabled (e.g., shadows ON) and confirm runtime scales near-linearly (~10–15×) instead of quadratically (~100×).

### Trade-Offs

- **Pre-built hash map index vs. keeping simple linear object scans?** A hash map adds modest build overhead and memory for tiny scenes, yet on Aras's benchmark 'Map lookups' improved BOTH the 4-scene geomean (175 → 138 ms) and the many-objects stress scene (39,577 → 1,900 ms).
- **Include stress outlier in geomean vs. track it in a separate chart?** Separating the many-objects shadow scene prevents a 75.8× O(n²) outlier from distorting the 2.69× speedup signal on normal scenes, while giving worst-case scalability first-class visibility.

### Common Mistakes & Anti-Patterns

- Testing performance only on default flags and small demo scenes, letting O(n²) bugs in secondary features (like shadow-boundary lines) ship unnoticed.
- Micro-optimizing inner-loop math or SIMD instructions while an outer O(n²) lookup still consumes 95% of frame time.

### Knowledge Connections

- **[confirms] pragmatic-programmer** (while-you-are-coding): Directly confirms PRAG Ch. 7 ('Algorithm Speed'): always estimate and verify Big-O growth with realistic N before shipping, because O(n²) looks benign on small inputs and explodes in production.
- **[extends] modal-multimodal-inference-python-dict** (python-dict-cache-fix): Mirrors ART-25's theme across a totally different domain (GPU inference vs. Blender CPU geometry): replacing repeated O(entries × iterations) lookups with a simple map/dict cache delivers massive gains before touching complex low-level subsystems.

---

## 3. 12 Incremental Steps, Core-Count Lock Contention, and Why Expert Bottleneck Guesses Fail

- **Original heading:** Let's speed it up some more then! — Optimization Breakdown, Lock Contention & Stopping Criteria
- **URL:** https://software-engineering-brain.vercel.app/articles/blender-lineart-optimizations#profiling-vs-intuition-and-core-scaling

> **Plain idea:** People who knew LineArt well assumed its quad-tree acceleration build was the main bottleneck—yet in Aras's 12-step Apple M4 Max benchmark, changing the tree build was only the 2nd-to-last step (saving just 7 ms). Far bigger wins came from fixing O(n²) lookups and removing lock/allocator contention that was harmless on 4-thread CPUs ten years ago but stalls 16+ thread CPUs today.

### Full Theory & Reasoning

The two benchmark waterfall charts on an Apple M4 Max capture the exact cumulative impact of all 12 incremental optimizations merged for Blender 5.4 (listed as 4-scene geomean / many-objects scene in milliseconds): (0) Initial: 175 / 39,577; (1) Map lookups: 138 / 1,900; (2) Per-thread free lists: 105 / 1,340; (3) Tri bounds: 91 / 1,307; (4) Object loading: 91 / 1,072; (5) Batch allocation: 91 / 804; (6) Per-thread markers: 90 / 780; (7) Parallel shadows: 87 / 638; (8) Tile limit 192: 80 / 625; (9) Faster rounding: 76 / 625; (10) Skip shadow line link: 76 / 581; (11) Change tree build: 69 / 571; and (12) Endpoint link: 65 / 522 ms.

Reading those 12 steps reveals Aras's first major engineering lesson: do not guess what the slowest part or highest-leverage optimization will be. People with direct LineArt codebase knowledge were under the impression that building the acceleration structure was the main bottleneck. In reality, 'Change tree build' was only the 2nd-to-last step—trimming 76 → 69 ms (−7 ms) on the 4-scene geomean and 581 → 571 ms (−10 ms) on the many-objects scene. Meanwhile, much easier and higher-impact wins sat elsewhere: 'Map lookups' (−37 ms / −37,677 ms), 'Per-thread free lists' (−33 ms / −560 ms), 'Tri bounds' (−14 ms / −33 ms), 'Object loading' (0 ms / −235 ms), 'Batch allocation' (0 ms / −268 ms), and 'Parallel shadows' (−3 ms / −142 ms).

Aras's second lesson addresses hardware evolution: algorithms and synchronization primitives written for 'just a handful' of CPU cores in the past do not automatically scale to modern core counts. A mutex that caused negligible overhead ten years ago when a typical workstation had ~4 threads becomes a primary bottleneck on modern 16+ thread machines (such as an Apple M4 Max). That dynamic shows up directly across the chart steps targeting thread contention and shared allocation: 'Per-thread free lists' alone cut 33 ms off the 4-scene geomean (23.9% of remaining time) and 560 ms off the many-objects scene, complemented by 'Batch allocation' (−268 ms on many-objects), 'Per-thread markers' (−1 ms / −24 ms), and 'Parallel shadows' (−3 ms / −142 ms).

Finally, Aras highlights a pragmatic engineering stopping rule. Even though further LineArt speedups remain possible, he considered the PR 'good enough for now' once it achieved a rare triple win: faster execution, less memory usage, and a smaller amount of code. Optimizing until complexity explodes is a trap; landing clean, simpler, lower-memory improvements first leaves the codebase healthier for any future pass.

### Principle & Rule

- **Eliminate Contention Before Rewriting Algorithms, and Stop While Code Shrinks:** Stack-rank profiling hotspots across both typical and stress workloads—attacking O(n²) complexity and 16+ thread lock/allocator contention before touching complex data structures—and ship when speed, memory, and code simplicity all improve together. *(Lock contention and shared allocators silently serialize multi-core pipelines and yield large, low-risk wins via thread-local free lists and batching; stopping at the triple-win boundary captures 80%+ of the gain without burdening maintainers with brittle micro-optimizations.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Exact Apple M4 Max 4-scene geomean progression (ms): Initial 175 -> Map lookups 138 -> Per-thread free lists 105 -> Tri bounds 91 -> Object loading 91 -> Batch allocation 91 -> Per-thread markers 90 -> Parallel shadows 87 -> Tile limit 192 80 -> Faster rounding 76 -> Skip shadow line link 76 -> Change tree build 69 -> Endpoint link 65.
- Exact Apple M4 Max many-objects scene progression (ms): Initial 39,577 -> Map lookups 1,900 -> Per-thread free lists 1,340 -> Tri bounds 1,307 -> Object loading 1,072 -> Batch allocation 804 -> Per-thread markers 780 -> Parallel shadows 638 -> Tile limit 192 625 -> Faster rounding 625 -> Skip shadow line link 581 -> Change tree build 571 -> Endpoint link 522.
- Lesson 1: Do not guess bottlenecks—people with LineArt code knowledge thought the acceleration structure build was the main bottleneck, yet it is only the 2nd-to-last step in the charts, while easier and more important wins lived elsewhere (e.g., lock contention).
- Lesson 2: Algorithms written for 'just a handful' of cores (~4 threads ten years ago) do not necessarily scale to modern 16+ thread CPUs, turning previously harmless mutexes into the actual bottleneck.
- Stopping criterion: Although more LineArt optimizations remain possible, this PR stopped at 'good enough for now' when the result was faster, used less memory, and resulted in a smaller amount of code.

**What we infer for engineering:**
- Notice how different optimizations behave across workloads: `Object loading` (−235 ms), `Batch allocation` (−268 ms), and `Skip shadow line link` (−44 ms) produced 0 ms visible change on the 4-scene geomean yet cut 547 ms combined off the many-objects shadow scene—proving why single-scene optimization runs miss real user pain.
- Tracking every commit incrementally in a waterfall chart makes code review dramatically easier and prevents 'bundled PR illusions' where one accidental regression hides behind another commit's speedup.

*The C++ thread-local slab/free-list pool pattern below is an original creation illustrating how to replace a contended 4-thread-era mutex pool with lock-free per-thread free lists and batch allocation on 16+ thread CPUs.*

### Worked Example (Original Created Example): Replacing a Contended Global Mutex Free List with Per-Thread Free Lists & Batch Allocation

- **Scenario:** A geometry worker pool written ten years ago allocates line segments from one shared free list guarded by a `std::mutex`. On 4 threads it barely showed up; on a 16-core Apple M4 Max, lock contention stalls worker threads.
- **Implementation:** Give each worker thread its own thread-local free list backed by fixed-size contiguous batch chunks (e.g., 1,024 nodes per slab). Workers allocate and recycle nodes with zero locks on the hot path, merging or freeing slabs only at pass boundaries.

```text
template <typename T, size_t BatchSize = 1024>
struct ThreadLocalPool {
  struct Chunk { T items[BatchSize]; size_t used = 0; };
  std::vector<std::unique_ptr<Chunk>> chunks;
  T* free_head = nullptr;

  // Zero mutexes on the hot path across 16+ cores:
  T* alloc() {
    if (free_head) {
      T* node = free_head;
      free_head = *reinterpret_cast<T**>(node);
      return node;
    }
    if (chunks.empty() || chunks.back()->used == BatchSize) {
      chunks.push_back(std::make_unique<Chunk>()); // Batch allocation!
    }
    return &chunks.back()->items[chunks.back()->used++];
  }
  void release(T* node) {
    *reinterpret_cast<T**>(node) = free_head;
    free_head = node;
  }
};
```

- **Outcome:** Eliminates cross-core mutex ping-pong and per-node heap overhead, matching the combined win of Aras's 'Per-thread free lists' (−33 ms geomean / −560 ms stress) and 'Batch allocation' (−268 ms stress) steps while simplifying lifetime management.

### How to Apply Step by Step

1. Capture a sampling CPU profile AND off-CPU/lock-contention trace on a modern 16+ thread CPU before discussing which subsystem to rewrite.
2. Measure each optimization as its own isolated step in a cumulative waterfall table across both standard (geomean) and stress benchmarks.
3. Prioritize structural contention fixes (per-thread free lists, per-thread markers, batch allocations, parallelizing serial passes like shadows) ahead of tuning or rewriting spatial acceleration structures.
4. Check memory footprint and diff size after each milestone; stop and merge once you hit a clean 'faster + less memory + smaller code' plateau rather than over-complicating the final 5%.

- **Where to use:** Any multi-threaded C/C++/Rust/Go engine or service originally written in the 2–4 core era that now runs on 16–128 thread workstations or servers.
- **When NOT to use:** Single-threaded workloads or I/O-bound pipelines where CPU lock contention is zero and thread-local pools would only increase peak memory retention without speeding up execution.
- **Verification check:** Compare thread-scaling efficiency at 1, 4, 8, and 16+ threads alongside peak RSS memory and net LOC diff; confirm wall-clock drops cleanly at 16+ threads without regressions on any benchmark scene.

### Trade-Offs

- **Per-thread pools/markers vs. single shared pool with mutex?** Per-thread pools eliminate cross-core lock contention and cache-line bouncing on 16+ thread CPUs, at the cost of slight per-thread memory fragmentation if batch chunk sizes are oversized.
- **Ship 'good enough for now' triple-win PR vs. chase every theoretical speedup?** Shipping a smaller, cleaner, lower-memory PR delivers immediate 2.7×–75.8× value to Blender 5.4 users and keeps review/maintenance risk low, leaving deeper algorithmic rewrites as optional follow-ups.

### Common Mistakes & Anti-Patterns

- Starting an optimization sprint by rewriting the most 'interesting' data structure (like the quad-tree) based on folklore instead of profiler evidence.
- Leaving 10-year-old global mutexes untouched while benchmarking only on a low thread count or without checking lock-wait traces on 16+ core machines.

### Knowledge Connections

- **[confirms] philosophy-design** (designing-for-performance): Textbook confirmation of APOSD Ch. 20: measure before optimizing, focus on the real critical path, and prefer clean design simplifications that speed up code while reducing complexity.
- **[updates] pragmatic-programmer** (concurrency): Updates PRAG Ch. 6 concurrency guidance for 2026 high-core-count workstations: shared-state mutexes that worked fine on 4 threads fail under 16+ threads and must be replaced with thread-isolated state.

---

## 4. Craft, Motivation, and Long-Lived Open-Source Systems in a 'Lollum' (LLM) Future

- **Original heading:** Aside: what's the point in a lollum future?
- **URL:** https://software-engineering-brain.vercel.app/articles/blender-lineart-optimizations#maintaining-mature-systems-in-ai-era

> **Plain idea:** In a candid end-of-2026 aside, Aras jokes that 'LLM' should be pronounced 'lollum' (like Gollum) and voices the genuine existential tension felt by veteran systems engineers: if agent swarms can prompt entire apps into existence, what is the point of carefully optimizing decades-old projects like Blender?

### Full Theory & Reasoning

Right after documenting a classic, meticulous C/C++ performance engineering win for Blender 5.4, Aras closes his December 2026 post with an unusually candid aside titled 'what's the point in a lollum future?' (proposing that 'LLM' be pronounced 'lollum', similar to Gollum). Rather than offering a triumphant manifesto either for or against AI coding tools, he voices genuine uncertainty about how software engineering will look even one or two years ahead.

He points directly to the psychological shock experienced by maintainers of mature, deeply engineered projects: when 'seemingly whole applications can be prompted into existence, with swarms of agents or whatever,' veteran contributors naturally ask whether 'old' projects like Blender even still make sense to maintain. He describes his own emotional state as 'a very strange mix of curiosity, demotivation, excitement, bewilderment, sadness, anger and confusion. Some days it feels like going through all five stages of grief at once,' concluding simply: 'Oh well. Let's see what happens.'

Viewed alongside the technical half of the very same post, that tension carries an important practical insight for engineering leaders and individual contributors. Mature open-source systems like Blender embody decades of interoperable contracts (Grease Pencil since 2008, FreeStyle since 2013, LineArt since 2021, Geometry Nodes since 2024), real production assets, and subtle multi-core/algorithmic interactions that generated demo apps rarely confront. Yet ignoring maintainer demoralization is a real organizational risk: acknowledging the emotional disruption honestly—while continuing to value verifiable craft that makes real software faster, leaner, and simpler—helps teams adapt without burning out or abandoning critical infrastructure.

### Principle & Rule

- **Anchor Long-Lived Engineering Craft in Measurable Real-World Impact:** Acknowledge the psychological disruption of AI coding swarms honestly on engineering teams, while grounding work in verifiable user outcomes (speed, memory, reliability, and simpler maintainable code) that demo-grade generated apps do not automatically replace. *(Pretending AI disruption is trivial alienates veteran engineers, while assuming mature systems are obsolete prematurely abandons high-leverage infrastructure used daily in production.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Proposes pronouncing 'LLM' as 'lollum' (similar to Gollum) at the end of 2026.
- Asks 'what's the point in doing anything at all?' and whether it still makes sense for 'old' projects like Blender to exist when seemingly whole applications can be prompted into existence with swarms of agents.
- Admits not knowing how to proceed or what anything will look like in a year or two; describes feeling 'a very strange mix of curiosity, demotivation, excitement, bewilderment, sadness, anger and confusion' and 'going through all five stages of grief at once.'

**What we infer for engineering:**
- The contrast inside Aras's own post answers part of the question implicitly: prompt-generated greenfield apps rarely wrestle with 18 years of backwards-compatible DCC formats, multi-core memory budgets, or 75.8× real-world regressions—so deep profiling and simplification skills remain high-leverage whether executed by humans alone or with AI assistance.
- Engineering leaders overseeing veteran teams in 2026+ should address morale and craft identity openly (mirroring Feathers' advice on overwhelmed legacy-code teams) rather than treating AI adoption solely as a tooling mandate.

*The team evaluation rubric below is an original creation helping maintainers decide where mature systems need careful human/verified optimization vs. where agentic prototyping actually fits.*

### Worked Example (Original Created Example): Mature-Codebase Value & AI-Delegation Triage Matrix

- **Scenario:** A veteran C++/systems team maintaining a 15-year-old production engine feels demoralized watching AI agent demos build greenfield apps in hours and wonders where their craft still matters.
- **Implementation:** Run a concrete quarterly triage separating (a) greenfield throwaway tools where agent swarms shine, (b) verification-heavy mature-system bottlenecks where profiling + benchmark harnesses govern every change, and (c) explicit team retrospectives addressing morale and craft evolution.

```text
MATURE SYSTEM TRIAGE (2026+ ENGINEERING TEAMS):
[1] High-Leverage Human/Verified Craft (Keep Deep Ownership):
    - Cross-version compatibility & real user file ecosystems (e.g., 2008-2026)
    - Multi-core profiling, lock contention, memory budgets, O(n^2) hunting
    - Triple-win simplifications (faster + less memory + smaller code)
[2] Safe AI/Agent Acceleration (With Strict Benchmark Harness):
    - Synthetic combinatorial stress-scene generators (high N x feature flags)
    - Automated profiling-waterfall plotting & regression bisection scripts
[3] Team Health Check:
    - Normalize candid discussion of AI uncertainty without hype or fatalism
```

- **Outcome:** Channels existential uncertainty into concrete, verifiable work—preserving veteran domain depth where it compounds while safely using automation on stress-test generation and measurement harnesses.

### How to Apply Step by Step

1. Measure and celebrate concrete user-facing wins in mature systems (latency cuts, memory savings, code deletion) so the value of maintenance craft stays tangible.
2. Create explicit space for engineers to voice mixed reactions to AI coding tools instead of enforcing blind enthusiasm or total rejection.
3. Pair human systems intuition with automated stress-test harnesses so both humans and AI assistants are judged by the same empirical benchmark waterfall.

- **Where to use:** Open-source communities, mature product engineering teams, and technical leadership navigating AI-era morale, identity, and maintenance prioritization.
- **When NOT to use:** Do not mistake emotional candor for a technical argument to ignore AI tooling entirely, nor use AI hype to dismiss profiling and maintenance discipline.
- **Verification check:** Verify that both human and AI-assisted PRs against mature subsystems meet identical benchmark, memory, and code-size quality bars.

### Trade-Offs

- **Continue investing in mature ecosystems (like Blender) vs. bet on greenfield AI-generated replacements?** Greenfield AI apps spin up rapidly for narrow tasks, but mature ecosystems carry decades of workflows, file formats, plugins, and battle-tested edge cases that cannot be prompted away overnight.
- **Candidly discussing AI uncertainty vs. projecting artificial certainty?** Honest acknowledgment builds trust and psychological safety on engineering teams, whereas dogmatic predictions (either 'everything is dead' or 'nothing changed') erode credibility quickly.

### Common Mistakes & Anti-Patterns

- Equating 'an agent can prompt a demo app' with 'decades-old production engines no longer need profiling, memory discipline, or maintenance.'
- Dismissing veteran engineers' motivation struggles as mere resistance to change instead of engaging with the real craft transition.

### Knowledge Connections

- **[updates] legacy-code** (overwhelmed-morale-improvement): Updates WELC Ch. 24 ('We Feel Overwhelmed. It Isn't Going to Get Any Better'): in late 2026, maintainer demoralization comes not only from legacy complexity, but from questioning the purpose of craft alongside LLM agent swarms.
- **[extends] anthropic-parallel-c-compiler** (benchmark-limits-and-verification-risk): Connects Aras's 'lollum agent swarm' anxiety directly to ART-01's empirical reality: even a $20k 16-agent swarm building a 100k-line compiler hit non-functional performance ceilings (< GCC -O0), confirming that deep performance craft still matters.

---

## Diagrams & Visual Models

### Figures 1 & 2 (Inspected Benchmark Charts: lineart_perf.png & lineart_many_objects_perf.png) — Blender 5.4 LineArt 12-Step Optimization Waterfalls (Apple M4 Max, ms)

- **What it shows:** Side-by-side cumulative timings (in milliseconds on an Apple M4 Max) for every optimization step across the 4-scene geometric mean (175 → 65 ms, 2.69×) and the excluded many-objects shadow stress scene (39,577 → 522 ms, 75.8×).
- **How to read:** Read top-to-bottom as each optimization stacks on the previous ones. Compare the left column (typical scenes) against the right column (many objects + shadow boundaries) to see where O(n²) fixes, lock contention, allocation batching, and the 2nd-to-last quad-tree build actually contributed.
- **Key insight:** Fixing O(n²) map lookups and 16+ thread lock contention delivered the lion's share of gains long before touching 'Change tree build' (the 2nd-to-last step, saving only 7 ms / 10 ms).

```text
Step (Blender 5.4 PR)     | 4-Scene Geomean (ms)           | Many Objects + Shadows (ms)
--------------------------+--------------------------------+-----------------------------
0. Initial                | #################### 175       | ######################### 39,577
1. Map lookups  [O(n^2)!] | ################     138 (-37) | ##                         1,900 (-37,677!)
2. Per-thread free lists  | ############         105 (-33) | #                          1,340 (-560)
3. Tri bounds             | ##########            91 (-14) | #                          1,307 (-33)
4. Object loading         | ##########            91 (  0) | #                          1,072 (-235)
5. Batch allocation       | ##########            91 (  0) | #                            804 (-268)
6. Per-thread markers     | ##########            90 ( -1) | #                            780 (-24)
7. Parallel shadows       | ##########            87 ( -3) | #                            638 (-142)
8. Tile limit 192         | #########             80 ( -7) | #                            625 (-13)
9. Faster rounding        | #########             76 ( -4) | #                            625 (  0)
10. Skip shadow line link | #########             76 (  0) | #                            581 (-44)
11. Change tree build [*] | ########              69 ( -7) | #                            571 (-10)
12. Endpoint link         | #######               65 ( -4) | #                            522 (-49)
--------------------------+--------------------------------+-----------------------------
Total Speedup (M4 Max)    | 2.69x (~2.5x) | 175 -> 65 ms   | 75.8x (~40s -> ~0.5s) | 39,577 -> 522 ms
[*] Experts guessed tree build was the main bottleneck, yet it was only step 11 of 12!
```

### Architecture Schematic (Synthesized from 'Line Art in Blender') — Blender LineArt 7-Stage CPU Pipeline & Optimization Touchpoints

- **What it shows:** How scene geometry flows through LineArt's 7 CPU stages (plus the optional light-space shadow pass) to produce Grease Pencil strokes and Geometry Nodes inputs, mapped to where Aras's 12 optimizations landed.
- **How to read:** Follow the geometry pipeline top-to-bottom from scene objects to Grease Pencil strokes; bracketed annotations on the right identify which PR optimizations accelerated each stage or cross-cutting infrastructure layer.
- **Key insight:** Cross-cutting data structures (O(1) map lookups, per-thread free lists, batch allocation, per-thread markers) impacted multiple stages simultaneously—explaining why they outperformed tuning any single geometric stage.

```text
  [Scene Objects: Meshes, Vertices, Triangles, Edges]
                         |
  1. Load Geometry ------+--> [Map lookups (O(n^2)->O(1)), Object loading, Batch allocation]
                         v
  2. Project & Cull -----+--> [Camera clip-space projection, Tri bounds, Faster rounding]
                         v
  3. Quad-Tree Tiles ----+--> [Tile limit 192, Change tree build (only step 11/12!)]
     & 4. Tri Intersect  |    (Cross-cutting: Per-thread free lists & Per-thread markers)
                         v
  5. Line Occlusion -----+--> [Split partially occluded lines + record occlusion depth]
                         |
         (If Shadows ON) +--> [Light-perspective pass: Parallel shadows, Skip shadow line link]
                         v
  6. Chain Lines --------+--> [Endpoint link: join shared endpoints into longer strips]
                         v
  7. Emit Strokes -------+--> [Grease Pencil strokes -> optional Geometry Nodes (Blender 4.3+)]
```

## Impact of Optimization Families Across Standard vs. Stress Workloads (Apple M4 Max)

| Optimization Family | Exact Chart Steps | 4-Scene Geomean Delta | Many-Objects Shadow Delta | Primary Root Cause Addressed |
| --- | --- | --- | --- | --- |
| Algorithmic O(n²) Fix | Map lookups | -37 ms (175 → 138 ms) | -37,677 ms (39,577 → 1,900 ms) | Untested quadratic object-count scans (Dawson's First Law) |
| Multi-Core Contention & Memory | Per-thread free lists, Batch allocation, Per-thread markers | -34 ms (138→105, 91→91, 91→90 ms) | -852 ms (-560, -268, -24 ms) | Legacy 4-thread-era mutexes & shared allocators stalling on 16+ threads |
| Geometry, Loading & Shadows | Tri bounds, Object loading, Parallel shadows, Skip shadow line link | -17 ms (-14, 0, -3, 0 ms) | -454 ms (-33, -235, -142, -44 ms) | Serial object/shadow work and redundant shadow-line linking |
| Spatial Tree & Micro-Tuning | Tile limit 192, Faster rounding, Change tree build, Endpoint link | -22 ms (-7, -4, -7, -4 ms) | -72 ms (-13, 0, -10, -49 ms) | Quad-tree threshold/build (wrongly guessed as #1) & endpoint chaining |

## Impact on Foundational Books (2026 Evidence)

- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-12-16): Confirms Ousterhout's Ch. 20 thesis with concrete 2026 Blender 5.4 benchmarks: codebase experts misguessed the quad-tree build as the main bottleneck (only −7 ms, step 11 of 12), while measuring real workloads uncovered O(n²) lookups and lock contention delivering 2.7×–75.8× speedups with less memory and smaller code.
- **[CONFIRMS] pragmatic-programmer#while-you-are-coding** (2026-12-16): Confirms PRAG Ch. 7 on estimating algorithm speed via Dawson's First Law: untested O(n²) object lookups under the many-objects + shadow-boundaries combination passed small tests into production and stalled at 39,577 ms/frame before a single map-lookup fix dropped it 20.8× to 1,900 ms.
- **[UPDATES] pragmatic-programmer#concurrency** (2026-12-16): Updates PRAG Ch. 6 concurrency guidance for 2026 workstations: mutexes and shared free lists that scaled fine on ~4-thread CPUs ten years ago become primary bottlenecks on 16+ thread hardware (Apple M4 Max), requiring per-thread free lists, per-thread markers, and batch allocation.
- **[CONFIRMS] legacy-code#working-with-feedback** (2026-12-16): Confirms Feathers' principle in WELC Ch. 2 on building fast empirical feedback before modifying mature subsystems: pairing a 4-scene geomean harness with an outlier many-objects stress scene let Aras verify all 12 incremental changes safely and stop cleanly at a smaller, faster, lower-memory PR.
