# Reference Article Sections for `kv-aware-subpoisson-inference-routing`

- Original source: https://modal.com/blog/trillion-tokens-trillion-parameters

## 4. Breaking the HBM Concurrency Wall: Buffer Cleanup, Eval-Gated Quantization, and HiCache L2

- **Original heading:** We lifted the concurrency bottleneck on throughput with better KV caching. / Go Marie Kondo on the HBM. / Free up HBM with quantization. / Expand KV cache capacity with HiCache
- **URL:** https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents#kv-cache-capacity-hbm-quantization-hicache

> **Plain idea:** Choosing TP4 maximized interactivity but left room for only ~4 concurrent 100k-token sessions before cache hit rate collapsed. Modal broke that ceiling in three clean steps: halving DFlash intermediate HBM via buffer pre-allocation, doubling KV token capacity with eval-gated FP8/NVFP4 quantization, and adding SGLang HiCache L2 (CPU RAM) so overload degrades smoothly instead of falling off a cliff.

### Full Theory & Reasoning

Running TP4 on Kimi K2.6 B200 left ~125 GB of HBM beyond model weights (~0.45M tokens of BF16 KV cache), which at ~100k max input tokens per request meant only **~4 users' conversations** could reside simultaneously in GPU HBM without triggering evictions. Once concurrency crossed that threshold, Cache Hit Rate (CHR) plummeted and both interactivity and throughput collapsed because recomputing 100k-token prefills is dramatically slower than loading cached KV entries from HBM. Modal attacked this HBM capacity bottleneck using three escalating levers: eliminate pure waste, lower numeric precision safely, and extend the cache hierarchy beyond GPU HBM.

First—'Go Marie Kondo on the HBM'—Modal audited memory allocations and discovered that SGLang's DFlash draft model implementation incurred **twice the necessary peak HBM** for target intermediates: it collected intermediates as a list of pointers during the forward pass and then copied them into contiguous memory at the end. By rewriting the path to pre-allocate a contiguous buffer upfront and push intermediates directly into it during the forward pass (keeping the existing append-based logic intact via 'a bit of Python magic', without detailing the exact Python class/dunder mechanism in prose beyond linking the upstream PR), Modal cut peak intermediate HBM in half and upstreamed the PR to SGLang—a zero-loss win that handed precious gigabytes straight back to the KV cache.

Second, Modal reclaimed HBM via **quantization**, carefully separating lossless-for-output optimizations from lossy ones. Quantizing the **DFlash draft model to FP8** (upstreamed FP8 support PR to SGLang; the post does not specify the drafter's pre-quantization precision) is a fundamentally lower-risk win because its target outcome—decode speed—degrades smoothly, unlike intelligence, and drafter correctness does not impact application outcomes outside of performance while verification guarantees identical target output distributions. By contrast, quantizing the target model's KV cache or weights is genuinely lossy and can wreck application outcomes (as illustrated by Modal's block-quantization visualizer in the LLM Engineer's Almanac). Relying on rigorous evaluations—'Evals, evals, evals!'—and supporting external verification initiatives like Moonshot's **Kimi Vendor Verifier**, Modal confirmed two major wins that caused no meaningful quality degradation relative to run-to-run non-determinism: (1) quantizing the **KV cache from BF16 to FP8**, **doubling token capacity**, and (2) quantizing the always-activated **shared experts from FP8 to NVFP4** (joining the already-NVFP4 routed experts). Being able to validate workload-specific lossy optimizations via evals is a structural advantage of custom self-hosted inference over generic multi-tenant APIs.

Third, Modal converted the binary HBM eviction cliff ('keep in ultra-fast GPU HBM or chuck it in the bin') into a multilayer cache hierarchy using **SGLang's HiCache**, which adds **L2 (host CPU RAM)** and **L3 (distributed storage)** tiers. Although higher tiers are slower and must not become the steady-state hot path, enabling **CPU RAM L2 alone** transformed overload behavior. As shown in Modal's inspected HiCache OFF vs. ON benchmark across 1–16 users, HiCache OFF peaks around 4–6 users (~2.15M→2.05M tok/min/GPU, ~98%→93% CHR) and then falls off a cliff between 8 and 10 users (CHR plunging from ~86% to ~16% and down to ~5% at 16 users; throughput collapsing from ~1.5M to ~0.45M tok/min/GPU). With HiCache ON, peak throughput climbs higher (~2.35M at 6 users) and transient overloads degrade gracefully, sustaining **>90% CHR** and **~1.3M–1.7M tok/min/GPU** all the way to 16 users—allowing Modal to safely operate replicas right at their peak concurrency without fear of catastrophic thrashing.

### Principle & Rule

- **Order Memory Optimizations by Risk: Waste Removal → Lossless Drafter Quant → Eval-Gated Target Quant → L2 Spillover:** Exhaust zero-risk HBM buffer fixes and drafter FP8 first, gate target KV/weight quantization strictly behind automated quality evals, and add CPU RAM L2 KV caching as a shock absorber so replicas can safely run near peak HBM utilization. *(Each layer compounds KV capacity while containing risk: buffer cleanup and FP8 drafting cannot hurt intelligence, eval-gated FP8 KV doubles HBM tokens safely, and L2 RAM eliminates the thrashing cliff caused by unavoidable traffic bursts.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- On TP4 with ~100k max input tokens/request, only ~4 conversations fit before CHR plummeted and interactivity/throughput collapsed.
- SGLang DFlash collected target intermediates as a list of pointers then copied to contiguous memory at end of forward pass (2x HBM); pre-allocating a contiguous buffer and pushing during forward pass cut peak intermediate HBM in half without changing the append-based logic, thanks to 'a bit of Python magic' (upstreamed PR; exact Python construct not detailed in prose).
- Block quantization is lossy (references visualizer in Modal's LLM Engineer's Almanac); FP8 support for the DFlash speculator was upstreamed to SGLang (pre-quantization precision not stated in the post) as a low-risk win because its target outcome (decode speed) degrades smoothly—unlike intelligence—and drafter correctness does not impact application outcomes outside of performance.
- Using internal evals and supporting Moonshot's Kimi Vendor Verifier, Modal quantized KV cache BF16→FP8 (doubling token capacity) and shared experts FP8→NVFP4 (routed experts already NVFP4) with no meaningful quality drop vs. run-to-run non-determinism.
- SGLang HiCache adds L2 (host CPU RAM) and L3 (distributed storage); using CPU RAM L2 alone to absorb transient excess load eliminated the sharp HBM eviction cliff (inspected chart: HiCache OFF drops ~93%→16% CHR and ~2.05M→0.45M TPM across 6–10 users; HiCache ON sustains >90% CHR and ~1.3M–1.7M TPM up to 16 users).

**What we infer for engineering:**
- HiCache's biggest operational payoff is not higher steady-state concurrency, but *operating-point courage*: without L2 cushioning, SREs must over-provision replicas far below peak throughput to stay safely left of the eviction cliff.
- Auditing inference-engine activation/speculator memory peaks under realistic 100k-token contexts routinely uncovers duplicate copy buffers that were invisible in 4k-token unit benchmarks.

*The HBM pre-allocation pattern and eval-gated quantization rollout checklist below are original creations translating Modal's SGLang DFlash PR and quantization workflow into reusable engineering artifacts.*

### Worked Example (Original Created Example): Zero-Copy Pre-Allocated Speculator Buffer & Eval-Gated FP8/NVFP4 Rollout

- **Scenario:** Your TP4 replica hits OOM/evictions at 4 concurrent 100k-token coding sessions, and profiling reveals duplicate HBM copies during draft-model hidden-state collection.
- **Implementation:** Replace list-then-`torch.cat` hidden-state collection with a pre-allocated contiguous buffer wrapper (halving peak intermediate HBM), then progressively enable FP8 drafter, eval-verified FP8 KV + NVFP4 shared experts, and CPU RAM L2 HiCache.

```text
class PreallocatedIntermediateBuffer:
    """Drop-in append interface avoiding 2x peak HBM from list + torch.cat."""
    def __init__(self, num_layers: int, max_tokens: int, hidden_dim: int, dtype, device):
        self.buf = torch.empty((num_layers, max_tokens, hidden_dim), dtype=dtype, device=device)
        self.idx = 0

    def append(self, layer_tensor):
        n = layer_tensor.shape[0]
        self.buf[self.idx, :n].copy_(layer_tensor, non_blocking=True)
        self.idx += 1

    def view_contiguous(self, active_tokens: int):
        return self.buf[:self.idx, :active_tokens]  # Zero-copy view

# Progressive Memory Recovery & Eval Gate:
# Step 1: Pre-allocate intermediates (0% quality risk, -50% peak draft HBM)
# Step 2: FP8 DFlash drafter         (0% distribution shift, verify tok/s)
# Step 3: BF16->FP8 KV + FP8->NVFP4 shared experts (gate on coding evals + vendor verifier)
# Step 4: Enable SGLang HiCache L2 (host CPU RAM)  (verify smooth CHR >90% at 2x peak users)
```

- **Outcome:** Doubles effective HBM KV capacity without degrading coding accuracy and converts sudden 10-user eviction collapses into smooth >90% CHR operation across transient bursts.

### How to Apply Step by Step

1. Profile peak HBM allocations under 100k-token contexts and eliminate redundant intermediate copies (e.g., list + `cat` buffers in speculators or attention wrappers).
2. Quantize the speculative draft model to FP8 first—verifying smooth decode speed retention with zero impact on target output quality.
3. Run automated capability evals (and external verifier suites like Kimi Vendor Verifier where available) across multiple seeds to distinguish real quantization regression from run-to-run non-determinism before enabling FP8 KV cache and NVFP4 shared experts.
4. Enable CPU RAM L2 KV spillover (HiCache) and sweep concurrency up to 2–3x your target load to confirm CHR stays high (>90%) and throughput degrades gradually rather than cliff-dropping.

- **Where to use:** Any HBM-capacity-constrained long-context LLM deployment where prefix caching is critical and bursty multi-user concurrency causes sudden CHR drops.
- **When NOT to use:** Shipping aggressive KV or shared-expert quantization without an automated eval suite (silent intelligence regressions are hard to detect from user logs alone), or relying on slow L2/L3 tiers as the primary steady-state working set rather than burst absorption.
- **Verification check:** Verify peak HBM dropped post-cleanup, automated evals show no statistically meaningful drop vs. BF16/FP8 baseline, and a concurrency sweep to 2x target users maintains >90% CHR without a throughput cliff.

### Trade-Offs

- **FP8 KV cache & NVFP4 shared experts vs. keeping higher precision?** Lower precision doubles KV capacity and frees HBM immediately, but is inherently lossy and model-dependent—safe only when backed by rigorous domain evals confirming changes stay within normal non-determinism.
- **CPU RAM L2 (HiCache) vs. distributed L3 storage vs. HBM-only?** HBM-only maximizes latency at low load but collapses abruptly under bursts; CPU RAM L2 provides a huge operational cushion with modest host-memory latency, whereas slower L3 tiers risk hurting TTFT/throughput if hit too frequently.

### Common Mistakes & Anti-Patterns

- Applying FP8 KV or NVFP4 shared-expert quantization on faith without multi-seed coding evals or vendor verification suites.
- Operating an HBM-only replica near its concurrency peak without L2 spillover, where a 2-user routing imbalance triggers an 80-point CHR cliff.

### Knowledge Connections

- **[confirms] ai-engineering** (evaluate-ai-systems): Confirms AIE Ch. 4: production evals are not just for prompt/model selection—they are the mandatory safety gate for unlocking lossy systems optimizations like FP8 KV and NVFP4 shared experts.
- **[updates] ai-engineering** (inference-optimization): Updates AIE Ch. 9 with multilayer KV cache hierarchies (SGLang HiCache L2 CPU RAM) and granular selective quantization (FP8 drafter, FP8 KV, NVFP4 shared experts).

---

## 5. Scaling Beyond Unlucky Hashing: Sub-Poisson KV-Aware Routing for Agent Fleets

- **Original heading:** Finally, scale to many replicas. / We started with stateless 'session-affinity' routing. / We rewrote our routing system to handle coding agent workloads better. / Deploy and enjoy.
- **URL:** https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents#kv-aware-stateful-routing-at-scale

> **Plain idea:** Even after perfecting a single replica, stateless session hashing fails at scale because Poisson load variance never shrinks as you add servers—and clients fire concurrent requests under one session ID ('thicc sessions') while scale-ups evict 1/N of warm caches. Modal's stateful KV-aware router achieved variance under half the mean by splitting thicc sessions, placing new sessions via live running requests + KV utilization, and steering new sessions onto fresh scale-up replicas.

### Full Theory & Reasoning

Scaling from one optimized replica to an autoscaling pool behind a Modal Server shifted almost all remaining performance engineering into the **routing layer** (since the Modal platform already handled scaling triggers, provisioning, fast replica boot, fault recovery, and observability without 'spaghetti Kubernetes YAML'). Because KV caches introduce *ephemeral state*—not needed for correctness, yet painfully expensive to recompute on a miss—routing directly controls both throughput and tail latency. In production, Modal initially saw recurring spikes in queued requests, tail TTFT, and end-to-end latency alongside lower-than-expected per-replica throughput, all driven by **'regrettably cold prefills'** on prefixes the fleet had already seen.

Modal's first attempt used stateless session-affinity routing: clients passed a `Modal-Session-Id` header hashed uniformly onto a container. At low per-replica concurrency (~5 sessions/replica for high interactivity), however, **scale cannot save you from unlucky hashing**. Session counts per replica follow a Binomial($N, p=1/S$) distribution converging rapidly to **Poisson($\lambda = Np$)**, where autoscaling holds $\lambda$ fixed at the target concurrency. Because a Poisson distribution has variance equal to $\lambda$—completely **independent of total scale**—running 50 replicas serving 250 sessions (target $\lambda = 5$) still leaves ~4% of replicas underutilized at **≤1 session** and ~0.5% overloaded at **≥12 sessions** (causing tail spikes). Worse still, real production load showed severe **over-dispersion** (variance several times the mean, with a heavy right tail) due to model violations.

Modal rewrote its routing layer into a stateful, KV cache-aware system that achieved **strongly sub-Poisson dispersion (variance under half the mean)** by solving three distinct root causes: (1) **Breaking up concurrent 'thicc sessions'**—the single biggest source of over-dispersion occurred when clients sent multiple concurrent requests with the same `Modal-Session-Id` (such as tree-structured coding sessions using `/btw` that share a prefix), creating hot replicas several times above target load (e.g., replica 6 in Modal's snapshot). Checking a per-session load threshold and spilling excess concurrent requests to another replica traded modest cache duplication for dramatically better tail latency. (2) **Fine-grained load-aware session placement**—because overloaded replicas process requests more slowly (keeping load elevated longer) and sessions vary wildly from a few thousand to hundreds of thousands of tokens, Modal placed new sessions using live **running requests** (not merely assigned sessions) and **KV utilization**, while maintaining session affinity afterward to preserve CHR. (3) **Minimizing cache relocation on scale-ups**—consistent/rendezvous hashing still remaps ~1/N of in-flight sessions whenever a replica is added, triggering cold prefills. Steering newly arriving sessions preferentially onto newly spun-up (zero-load) replicas—and applying load-awareness to session reassignment only when arrival rates lag scale-up—protected warm caches.

With these routing fixes deployed, multi-replica TTFT stabilized dramatically and per-replica throughput stayed close to single-replica extrapolations even at massive fleet scale. Modal operated multiple Kimi K2.6 services at **hundreds of billions of tokens per day** (trillions cumulative) and then rapidly repeated the exact same playbook on Moonshot's newer **Kimi K3**, where Modal repeatedly served the **plurality of Kimi-K3 tokens on the competitive OpenRouter marketplace**, which routes live demand toward providers with superior inference quality.

### Principle & Rule

- **Treat Ephemeral KV Affinity as a Soft Load-Bounded Hint, Never a Hard Lock:** Place new sessions by live running requests and KV utilization, preserve affinity for normal closed-loop turns, spill concurrent 'thicc sessions' past a threshold, and absorb scale-up capacity with new sessions rather than rendezvous-hashing churn. *(In low-concurrency stateful inference (~5 sessions/replica), stateless hashing guarantees scale-invariant Poisson spikes, while rigid affinity lets a single bursting session collapse an entire GPU replica.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Modal Servers autoscaling handled scaling/boot/recovery without Kubernetes YAML; KV cache is ephemeral state (not needed for correctness, costly to recompute).
- Observed routing symptoms: spikes in queued requests, tail TTFT/e2e latencies, and lower-than-expected per-replica throughput due to 'regrettably cold prefills'.
- Stateless `Modal-Session-Id` hashing yields Binomial(N, 1/S) → Poisson(lambda=Np) with variance = lambda independent of scale: at target 5 sessions/replica across 50 replicas (250 sessions), ~4% probability of <=1 session and ~0.5% probability of >=12 sessions; observed stateless production had variance several times the mean.
- Rewritten stateful KV-aware router achieved strongly sub-Poisson dispersion (variance under half the mean).
- Three fixes: (1) split concurrent 'thicc sessions' (e.g., tree-structured `/btw` overloading replica 6) via per-session load threshold; (2) place new sessions using running requests + KV utilization while retaining affinity afterward; (3) avoid ~1/N rendezvous-hashing cache relocation on scale-ups by routing new sessions to new zero-load replicas and using load-aware reassignment.
- Outcome: stable TTFT, hundreds of billions of tokens/day on Kimi K2.6, and repeated playbook on Kimi K3 serving the plurality of Kimi-K3 tokens on OpenRouter.

**What we infer for engineering:**
- Client-side agent harnesses can also cooperate by minting child session IDs for truly independent sub-agents while reserving shared session IDs only for shared-prefix branches—reducing accidental thicc sessions at the source.
- Tracking the variance-to-mean ratio (index of dispersion / Fano factor) of active requests per replica is an ideal production SLI for inference routers: >1 signals over-dispersion/hotspots, ≈1 signals Poisson hashing limits, and <0.5 confirms healthy sub-Poisson load balancing.

*The stateful KV-aware router pseudocode below is an original creation synthesizing Modal's three routing rules (thicc-session threshold spilling, running-request + KV-utilization placement, and scale-up cold-cache avoidance).*

### Worked Example (Original Created Example): Sub-Poisson KV-Aware Router with Thicc-Session Splitting & Scale-Up Protection

- **Scenario:** A 50-replica coding-agent deployment targeting 5 concurrent sessions/replica suffers p99 TTFT spikes whenever users trigger parallel `/btw` branches or autoscaling adds fresh GPUs.
- **Implementation:** Maintain a lightweight session-to-replica map backed by live replica telemetry (`running_reqs`, `kv_util_pct`, `session_inflight`). Reuse the affinity replica unless per-session concurrency breaches a threshold or the replica is saturated; assign new sessions to the least-loaded replica (naturally draining onto newly scaled-up nodes without moving warm sessions).

```text
def route_request(session_id: str, replicas: list[ReplicaState], sess_map: dict, max_sess_inflight=2):
    def load_score(r: ReplicaState) -> float:
        # Fine-grained signal: active running requests + KV utilization (new scale-up nodes score 0.0)
        return r.running_reqs + 4.0 * r.kv_util_pct

    assigned = sess_map.get(session_id)
    if assigned and assigned.healthy:
        # Break up 'thicc sessions' (e.g., concurrent /btw trees) before replica goes hot
        if assigned.inflight_for(session_id) < max_sess_inflight and assigned.kv_util_pct < 0.90:
            return assigned
        # Spill concurrent burst to least-loaded peer (modest cache duplication beats hot-node collapse)
        return min((r for r in replicas if r.healthy and r.id != assigned.id), key=load_score)

    # New session: pick least-loaded replica -> automatically favors fresh scale-up replicas
    # without 1/N rendezvous-hashing eviction of warm in-flight sessions!
    chosen = min((r for r in replicas if r.healthy), key=load_score)
    sess_map[session_id] = chosen
    return chosen
```

- **Outcome:** Compresses replica load variance from >2x mean (over-dispersed stateless hashing) down below 0.5x mean (sub-Poisson), eliminating cold-prefill TTFT spikes during bursts and scale-ups.

### How to Apply Step by Step

1. Measure per-replica active request variance-to-mean ratio (Fano factor) and track cold-prefill rate on repeat-turn requests to diagnose routing-induced TTFT spikes.
2. Replace pure stateless session hashing with a stateful affinity map seeded by fine-grained live load (`running_requests` and `kv_cache_utilization`, not just assigned session count).
3. Enforce a per-session in-flight concurrency threshold that intentionally spills 'thicc sessions' across secondary replicas before a single client can saturate one node.
4. Remove rendezvous-hashing remapping for active sessions during scale-ups; let load-aware placement route fresh sessions onto zero-load new replicas first, using load-aware reassignment only if imbalance persists.

- **Where to use:** Multi-replica LLM inference fleets running low per-replica concurrency (e.g., 4–16 active long-context sessions/replica) where KV cache reuse drives throughput and TTFT.
- **When NOT to use:** Stateless short-prompt workloads with zero prefix reuse (where plain power-of-two-choices least-loaded routing suffices without affinity tables) or high-concurrency (>100 req/replica) workloads where Poisson variance is negligible.
- **Verification check:** Verify that steady-state per-replica request dispersion is sub-Poisson (variance < 0.5x mean), synthetic concurrent `/btw` bursts do not spike p99 TTFT on one replica, and adding 25% replicas does not drop fleet CHR.

### Trade-Offs

- **Strict single-replica session affinity vs. spilling 'thicc sessions' with cache duplication?** Strict affinity maximizes theoretical prefix locality on paper, but when one session fires concurrent requests, queueing delay and HBM eviction wreck latency far worse than duplicating KV state on a second replica.
- **Stateless consistent/rendezvous hashing vs. stateful load- and KV-aware router?** Stateless hashing is trivial to replicate across proxies with zero coordination, whereas stateful KV-aware routing requires fresh load telemetry and shared affinity state—a complexity justified by eliminating Poisson tails and 1/N scale-up cold prefills.

### Common Mistakes & Anti-Patterns

- Assuming consistent or rendezvous hashing solves stateful LLM load balancing at low concurrency—Poisson dispersion stays fixed regardless of fleet size and scale-ups still evict ~1/N of warm sessions.
- Routing solely by 'assigned session count' while ignoring actual in-flight running requests and KV cache utilization (treating a 3k-token session identically to a 200k-token session).

### Knowledge Connections

- **[updates] arch-hard-parts** (managing-distributed-workflows): Demonstrates how ephemeral-state distributed AI fleets break stateless consistent-hashing assumptions and require telemetry-driven stateful routing to stay sub-Poisson.
- **[extends] fundamentos-arq** (space-based-architecture): Extends space-based in-memory locality ideas to GPU KV-cache routing, where routing affinity protects hot in-HBM state while load thresholds prevent hotspot collapse.

---

## 6. 'Science Is a Liar Sometimes': Controlled Experiments and Data-Dependent Inference Benchmarking

- **Original heading:** 'Science is a liar sometimes.' / Then what?
- **URL:** https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents#workload-dependent-benchmarking-discipline

> **Plain idea:** Modal spent nearly as much engineering time understanding its benchmarks as optimizing the inference stack because every serving metric is a joint function of system × workload data. Reliable performance engineering pairs realistic production-matched traces with deliberate controlled laboratory experiments—and watches out for three sneaky data traps (output length, code vs. prose accept length, and prefix-breaking message edits).

### Full Theory & Reasoning

In a candid closing methodology section ('Science is a liar sometimes'), Modal emphasizes that they invested almost as much time understanding benchmarks and workload behavior as building optimizations. The core pitfall is that nearly every inference metric—tokens/min/GPU, interactivity, acceptance length, and Cache Hit Rate—is a function of **both the serving system and the workload data** fed into it. Swapping or subtly drifting the benchmark dataset can move headline metrics dramatically without a single code or config change in the server.

The textbook answer—'always benchmark on the exact same dataset matching production'—is necessary but insufficient in practice. Production traffic is often privacy-sensitive (limiting engineer access) and exhibits wide natural variability across requests and over time. Aggregate production averages also blur distinct operating regimes. Modal therefore borrows directly from experimental science: alongside production-matched replay, engineers deliberately run **controlled laboratory experiments outside normal production regimes** to (1) build mechanistic theory and (2) cleanly isolate an intervention's causal effect—just as running TP8 in prefill-only mode cleanly falsified TP8 against TP4 prefill+decode.

Modal documents three concrete cases where hidden data-dependence can mislead inference engineers: (1) **TPM/GPU depends heavily on output length**—in closed-loop benchmarks, many typical short-output requests complete in the time needed to generate a single long sequence, skewing apparent aggregate throughput; (2) **Speculative decoding acceptance length depends strongly on domain**—code achieves roughly **2x the acceptance length of prose**, so evaluating a coding speculator on prose (or vice versa) produces wildly misleading speedups; and (3) **Cache Hit Rate depends on individual trajectory patterns**—cache-unfriendly client behaviors such as **post-hoc edited messages** silently invalidate the shared prefix and make genuine caching optimizations look broken.

Finally, Modal highlights why it publishes its inference 'alpha' openly: the playbook generalized rapidly from one customer's Kimi K2.6 workload to other models (like Kimi K3) and distinct workloads such as high-latency/throughput-sensitive analytical processing, motivating shared investments in an eval platform, stateful routing, and better benchmarking. Rather than keeping the tuning secret, Modal upstreamed its SGLang patches and open-sourced the backing configuration powering **Modal Auto Endpoints** (reproducible via `modal endpoint create` for a Dedicated Kimi K2.6 endpoint), letting teams inspect and adapt the exact production recipe.

### Principle & Rule

- **Pair Production-Matched Replays with Controlled Causal Ablations:** Pin fixed workload traces segmented by output length, code/prose mix, and prefix-mutating edits for apples-to-apples regressions, and run targeted controlled experiments outside normal regimes whenever isolating a causal bottleneck. *(Without dataset stratification and controlled ablations, workload drift easily masquerades as system wins or hides real regressions in throughput, specdec acceptance, and cache hit rate.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Modal spent almost as much time understanding benchmarks and workloads as optimizing the service itself; every metric is a function of both system and workload data.
- Production data is sensitive and variable across requests and time; teams must combine fixed production-matched benchmarks with controlled laboratory experiments outside normal regimes (citing TP8 prefill-only vs. TP4 PD as an example).
- Three concrete data-dependence cases: (1) TPM/GPU depends on output length in closed-loop runs (many typical requests finish during one long generation); (2) speculative accept length depends on data (code has ~2x accept length of prose); (3) CHR depends on trajectories (post-hoc edited messages make caching improvements appear ineffective).
- Playbook generalized to other models (Kimi K3) and workloads (analytical processing); Modal upstreamed SGLang patches and open-sourced the setup backing Modal Auto Endpoints (`modal endpoint create` for Kimi K2.6 Dedicated Endpoints).

**What we infer for engineering:**
- Because post-hoc message edits destroy prefix caches, agent-framework authors and inference teams share a joint optimization surface: keeping system prompts, tool definitions, and earlier turns append-only is worth as much as an entire tier of server-side caching.
- Publishing benchmark cards that explicitly report dataset output-length percentiles, code/prose share, and prefix-edit rate prevents misleading vendor apples-to-oranges comparisons.

*The stratified inference benchmark manifest below is an original creation encoding Modal's three data-dependence guards alongside a controlled-ablation harness structure.*

### Worked Example (Original Created Example): Stratified Inference Benchmark Card & Controlled Ablation Harness

- **Scenario:** Two engineers disagree on whether a new SGLang speculator + HiCache release actually improved throughput because staging numbers shifted +18% on Monday and -12% on Tuesday.
- **Implementation:** Freeze a versioned benchmark suite with explicit workload metadata (output-length buckets, code vs. prose split, zero-edit vs. post-hoc-edit trajectories) plus a controlled-ablation suite for causal isolation.

```text
benchmark_suite: kimi-coding-v2
dataset_sha256: "pinned-immutable-trace-snapshot"
stratification_slices:
  - name: closed_loop_typical_code
    input_output_ratio: "200:1 (~100k -> ~500)"
    content_mix: "code + tool_calls (expect ~2x prose accept_len)"
    prefix_mutations: "0% post-hoc edits (append-only sessions)"
  - name: long_output_tail
    purpose: "Detect closed-loop TPM/GPU distortion from long-generation stragglers"
  - name: prose_control
    purpose: "Separate generic language speed from code-specific specdec gains"
  - name: prefix_edit_stress
    purpose: "Quantify CHR degradation when clients edit prior messages post-hoc"
controlled_ablations:
  - name: upper_bound_tp8_prefill_only_vs_tp4_pd
    goal: "Falsify TP8 cleanly before full end-to-end tuning"
```

- **Outcome:** Eliminates phantom Monday-vs-Tuesday metric swings and proves causally which change moved interactivity, TPM/GPU, accept length, or CHR.

### How to Apply Step by Step

1. Pin immutable, privacy-scrubbed replay datasets versioned by content hash so every optimization run tests identical request sequences.
2. Report and stratify every benchmark across the three data-dependence axes: output-length distribution, code-vs-prose mix, and prefix-mutating (post-hoc edit) rate.
3. Design targeted controlled experiments (like prefill-only upper-bound tests or synthetic fixed-concurrency sweeps) to isolate one bottleneck at a time rather than relying solely on noisy aggregate production metrics.
4. Codify winning engine patches, flags, and benchmark configs in version control (and upstream/open-source reusable improvements where possible) so the playbook transfers cleanly to the next model release.

- **Where to use:** Any inference benchmarking, hardware evaluation, engine upgrade, or vendor comparison where workload shifts can invalidate system measurements.
- **When NOT to use:** Over-fitting a synthetic lab benchmark and never validating against real multi-turn production traffic—both controlled lab tests and production-matched replays are required.
- **Verification check:** Verify that running the same system twice on your pinned stratified suite reproduces TPM/GPU, accept length, and CHR within tight variance, and that each reported chart names its exact workload slice.

### Trade-Offs

- **Production replay fidelity vs. controlled laboratory ablations?** Production replay guarantees business relevance but is noisy and privacy-constrained; controlled lab ablations cleanly prove causality and falsify bad designs quickly, but can mislead if extrapolated without replay confirmation.
- **Keeping inference tuning proprietary vs. upstreaming patches & open-sourcing configs?** Hiding internal SGLang forks creates ongoing rebase tax and slows adoption on newer models like Kimi K3; upstreaming patches and publishing Auto Endpoint recipes lowers maintenance burden while proving platform execution.

### Common Mistakes & Anti-Patterns

- Comparing speculative decoding benchmarks collected on prose against benchmarks collected on code (~2x acceptance-length difference).
- Declaring a KV caching layer ineffective without checking whether client trajectories perform post-hoc message edits that bust prefixes.

### Knowledge Connections

- **[confirms] ai-engineering** (evaluation-methodology): Confirms that evaluation metrics are meaningless without explicit specification of dataset distribution, sampling regime, and confounding variables.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Reinforces pragmatic skepticism toward unverified measurements: always question whether a benchmark shift came from the system or from hidden drift in input data.

