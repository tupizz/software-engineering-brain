# ART-24 · How to serve trillions of tokens for trillion-parameter coding agents

> How Modal scaled Moonshot AI's 1T-parameter Kimi K2.6 on B200 GPUs by 2.8x per-user interactivity and 5.6x per-GPU throughput—via TP4, custom DFlash speculative decoding, eval-gated FP8/NVFP4 quantization, HiCache L2, and sub-Poisson KV-aware routing.

- **Author / Organization:** Janelle Cai, Charles Frye, James Liu, Timothy Feng, Richard Gong · Modal
- **Published:** 2026-09-23
- **Track:** Performance Engineering
- **Original Source:** https://modal.com/blog/trillion-tokens-trillion-parameters
- **Interactive Reader:** https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents
- **Verification Proof:** 10/10 independent Q&A · Ledger 18/22 extracted (3 skipped)

## Understanding the Article

- **Problem solved:** Serving trillion-parameter coding-agent models naïvely collapses past ~6 concurrent users per replica, delivering sluggish interactivity and ruinous GPU economics because agent sessions have extreme 200:1 input-to-output token ratios (~100k input / ~500 output), HBM bandwidth stalls decode, HBM capacity caps KV cache concurrency, and stateless consistent hashing causes scale-invariant Poisson tail latencies and 'regrettably cold prefills' at fleet scale.
- **Target audience:** ML systems engineers, inference performance engineers, distributed systems architects, and platform teams operating or evaluating self-hosted high-throughput LLM serving for coding agents and long-context multi-turn workflows.
- **Central argument:** Economically viable trillion-parameter coding-agent inference requires lifting bottlenecks in strict order—understand the 200:1 prefix-overlapping session structure first, maximize single-replica interactivity (compact TP4 NVLink domains + domain-fine-tuned DFlash speculative decoding), reclaim and tier KV cache capacity without regressing quality (HBM buffer cleanup + eval-gated FP8/NVFP4 quantization + CPU RAM HiCache L2), and finally replace stateless session hashing with fine-grained load-aware, KV-aware routing that splits concurrent 'thicc sessions' and shields warm caches on scale-ups.
- **Progression:** The article progresses from workload anatomy (hybrid-attention MoE Transformers, NVFP4 on Blackwell, 200:1 multi-turn prefix towers), to single-replica interactivity optimization (Little's Law, 4–8 GPU NVLink domains vs. NVL72, custom DFlash speculative decoding, TP4 vs. TP8 controlled proof), to KV cache capacity expansion (Marie Kondo HBM cleanup, eval-gated FP8/NVFP4 quantization, HiCache L2), to multi-replica stateful routing (Poisson hashing limits, thicc-session splitting, load-aware placement, scale-up relocation avoidance), and closes with hard-won benchmarking pitfalls ('Science is a liar sometimes').

### How to Explain to Humans

Think of serving a coding agent like running a high-speed kitchen where every table keeps re-ordering the exact same 200-item starter platter plus one tiny new dish. First make one chef blazing fast on a small counter (TP4 + speculative decoding guessing 5–6 tokens ahead), then clear clutter off the prep table, pack ingredients tighter (FP8/NVFP4), and add a nearby pantry shelf (CPU RAM HiCache) so rush spikes don't force cooking from scratch. Only after one station flies do you replace random table seating with a smart host who watches real kitchen load and splits noisy group orders.

### How LLMs Should Operationalize This

Apply this playbook whenever designing, tuning, or troubleshooting production LLM inference for coding agents or multi-turn long-context sessions: (1) anchor benchmarks on realistic 200:1 prefix-heavy trajectories and controlled ablations; (2) prioritize interactivity first on compact 4–8 GPU NVLink domains (verify TP4 vs. TP8 empirically rather than assuming more HBM wins); (3) train/fine-tune representation-reusing speculators (DFlash) on raw token IDs to avoid detokenize/retokenize drift; (4) recover HBM via buffer pre-allocation, eval-gated FP8 KV/drafter and NVFP4 shared-expert quantization, and L2 CPU RAM caching (HiCache) to convert HBM cliffs into smooth slopes; and (5) replace stateless session hashing with sub-Poisson KV-aware routing that breaks up concurrent 'thicc sessions', places new sessions by live running requests + KV utilization, and avoids 1/N cache eviction on scale-ups.

## Core Principles

- **Model Session Prefix Structure, Not Flat Token Counts:** Coding-agent traffic is a multi-turn prefix tower (200:1 input/output, ~100k→500 tokens) where turn-1 tokens recur T times; optimizing inference means managing the recomputation-versus-KV-state tradeoff above all else.
- **Interactivity-Maxx First on Compact NVLink Domains:** Optimize per-user decode speed before scaling throughput: fast closed-loop turns indirectly raise throughput, 4–8 GPU single-host NVLink replicas match peak per-GPU efficiency without NVL72 operational rigidity, and empirical tests beat raw HBM math (TP4 beat TP8 prefill-only).
- **Treat Speculative Decoding as a Custom Learned Accelerator:** Lift the HBM-bandwidth decode wall with target-state-reusing speculators (DFlash) fine-tuned on raw production token IDs—capturing integral speedups from repetitive coding and chat-template structure without altering the target distribution.
- **Reclaim, Quantize (With Evals), and Tier KV Cache Capacity:** Eliminate HBM buffer waste first, apply lossy FP8/NVFP4 quantization only behind rigorous capability evals, and add CPU RAM L2 caching (HiCache) to turn catastrophic HBM eviction cliffs into graceful load slopes.
- **Replace Stateless Session Hashing with Load- and KV-Aware Routing:** Uniform hashing obeys scale-invariant Poisson variance and breaks under concurrent 'thicc sessions' and 1/N scale-up remapping; sub-Poisson fleet performance requires breaking up hot concurrent sessions, placing new sessions via live running requests + KV utilization, and preserving warm caches on scale-ups.
- **Every Inference Metric Is System × Workload Data:** Because output length, code-vs-prose mix, and prefix-breaking edits swing TPM/GPU, accept length, and CHR without touching code, combine realistic production-matched traces with controlled laboratory ablations to isolate causal wins.

---

## 1. Workload & Sequence Model Anatomy: Hybrid MoE Transformers, NVFP4, and 200:1 Prefix-Heavy Sessions

- **Original heading:** How to serve trillions of tokens... / First, understand the workload. / To optimize UX and cost-performance, you must understand the structure of these sequences across requests.
- **URL:** https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents#coding-agent-workload-anatomy

> **Plain idea:** Serving a 1-trillion-parameter coding-agent model is economically viable only at trillion-token scale and looks nothing like generic chat: each turn sends ~100k overlapping input tokens to generate ~500 output tokens (a 200:1 ratio), making KV cache management—not raw FLOPs—the central engineering problem.

### Full Theory & Reasoning

Modal frames coding-agent inference around two simultaneous demands: extremely high *relative* performance (capturing a large share of hardware 'speed of light') and extremely high *absolute* performance (Tensor Cores operating at petaFLOP/s scale accessing trillions of floating-point weights many times per second, even for a single active request). Because hardware and engineering fixed costs are huge, economically viable coding-agent inference currently works only at a scale of trillions of input and output tokens—the scale Modal operates directly via Shared and Dedicated Endpoints and indirectly through routers like OpenRouter and Vercel AI Gateway. Using Moonshot AI's Kimi K2.6 as the primary case study (whose fundamentals carry directly to newer models like Kimi K3), Modal's end-to-end optimizations delivered a 2.8x speedup in per-user interactivity and a 5.6x gain in replica-level throughput efficiency across users.

Under the hood, frontier coding models are hybrid-attention, mixture-of-experts (MoE) Transformer neural networks pre-trained via unsupervised masked sequence prediction and post-trained primarily via reinforcement of software correctness. Attention handles cross-token computation while dynamically routed block-sparse MoE matrix multiplications perform the bulk of per-token computation. Autoregressive serving chains parallel *prefill* forward passes (populating internal state and tracked by time-to-first-token, TTFT) with sequential *decode* forward passes (producing output tokens and tracked by output tokens per second, TPS), though mixed passes blur the terminology and client-side vs. server-side measurement frequently causes confusion. Per-token math amortizes by batching sequences together, whereas cross-token math amortizes by caching internal state—still called the KV cache even in models like Kimi that do not store distinct keys and values.

Kimi K2.6 stores the majority of its ~1 trillion parameters as 4-bit integers (INT4), but Modal serves it in 4-bit floating point (FP4). Because 4 bits represent only 16 distinct values, serving requires a block-level micro-scaling format: Modal chose **NVFP4**, which enjoys native petaFLOP/s Tensor Core acceleration on Nvidia Blackwell GPUs (B200 and B300). All reported benchmarks run on B200 GPUs (with deployments also prepared for B300s, which behave similarly while supporting higher concurrency thanks to larger HBM capacity for caching), built atop the open-source **SGLang** inference engine with Modal's patches upstreamed.

Naïvely serving Kimi K2.6 on coding-agent traffic collapses rapidly past 6 concurrent users while delivering subpar interactivity even before peak. The reason lies in cross-request session structure: user turns, model outputs, and tool calls assemble a growing 'tower' where turn T's input is the entire history of turns 1..T-1 plus new tokens. Over dozens of turns, Modal's core workload exhibited a **200:1 input-to-output ratio** (~100k input tokens vs. ~500 output tokens per request) and extreme prefix overlap—turn 1's tokens are processed T times by turn T. Caching eliminates linearly scaling recomputation, but introduces linearly scaling state whose memory footprint, hit rate, and placement govern the entire system.

### Principle & Rule

- **Profile Session Shape Before Touching Engine Knobs:** Measure input-to-output token ratio, turn depth, prefix overlap, and server- vs. client-side TTFT/TPS before optimizing an LLM serving stack. *(A 200:1 prefix-overlapping coding-agent workload behaves fundamentally differently from 2:1 summarization or single-turn chat: KV cache retention dominates cost and latency far more than raw prefill FLOPs.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Authors: Janelle Cai, Charles Frye, James Liu, Timothy Feng, and Richard Gong (Members of Technical Staff at Modal), published September 23, 2026.
- Optimizations on Moonshot AI's Kimi K2.6 scaled per-replica performance by 2.8x per user (interactivity) and 5.6x across users (throughput efficiency); one production service processed hundreds of billions of tokens/day and trillions in aggregate.
- Kimi K2.6 has ~1T weights mostly stored as INT4, served by Modal in NVFP4 micro-scaled FP4 on Blackwell B200/B300 Tensor Cores (results all on B200; B300 similar with higher concurrency due to larger HBM), using patched SGLang.
- Naïve serving collapses above 6 concurrent users; core coding-agent workload has a 200:1 input:output ratio (~100k input tokens, ~500 output tokens per request) across dozens of turns, reprocessing turn-1 tokens T times without caching.
- Cites Anthropic's 'A Mathematical Framework for Transformer Circuits' (2021) and Kipply's 'Transformer Inference Arithmetic' (2022), and notes contemporary models like Kimi lack distinct keys and values despite the 'KV cache' name.

**What we infer for engineering:**
- At a 200:1 input-to-output ratio, even a 10-percentage-point drop in prefix cache hit rate injects ~10,000 extra prefill tokens per 500-token decode—completely swamping modest decode micro-optimizations.
- Standardizing explicit telemetry labels (`server_ttft_ms`, `client_ttft_ms`, `prefix_overlap_ratio`, `cached_tokens / prompt_tokens`) early prevents teams from chasing network-jitter ghosts or misaligned vendor benchmarks.

*The workload profiling script below is an original creation illustrating how to quantify the exact session-tower metrics (input:output ratio, prefix overlap, and server vs. client TTFT/TPS) Modal used to diagnose Kimi K2.6.*

### Worked Example (Original Created Example): Coding-Agent Workload Profiler: Quantifying 200:1 Ratio & Prefix Reuse

- **Scenario:** Before tuning an SGLang deployment on Blackwell GPUs, a platform team wants to verify whether its traffic resembles Modal's 200:1 prefix-heavy coding-agent profile or short single-turn chat.
- **Implementation:** Aggregate anonymized session traces by session ID to compute median/p95 input and output token counts, input:output ratio, turn depth, theoretical prefix-cache hit ceiling, and separate server-side vs. client-side TTFT/TPS.

```text
from collections import defaultdict

def summarize_agent_workload(traces: list[dict]) -> dict:
    by_sess = defaultdict(list)
    for t in traces:
        by_sess[t["session_id"]].append(t)
    in_toks, out_toks, overlap_toks, turns = 0, 0, 0, []
    for sess_turns in by_sess.values():
        sess_turns.sort(key=lambda x: x["turn_idx"])
        turns.append(len(sess_turns))
        prev_prefix = []
        for req in sess_turns:
            toks = req["prompt_token_ids"]
            in_toks += len(toks)
            out_toks += req["output_tokens"]
            # Longest shared prefix with prior turn in same session
            lcp = 0
            for a, b in zip(prev_prefix, toks):
                if a != b: break
                lcp += 1
            overlap_toks += lcp
            prev_prefix = toks
    return {
        "input_output_ratio": round(in_toks / max(out_toks, 1), 1),
        "theoretical_chr_pct": round(100.0 * overlap_toks / max(in_toks, 1), 2),
        "avg_turns_per_session": round(sum(turns) / max(len(turns), 1), 1),
    }
```

- **Outcome:** Immediately reveals if your workload sits in the 100:1–200:1, >90% theoretical CHR regime where KV cache capacity and sticky routing dominate GPU cost.

### How to Apply Step by Step

1. Log raw session turn trajectories (input length, output length, longest common prefix with turn T-1) on a representative traffic slice.
2. Split latency telemetry explicitly into server-side vs. client-side TTFT and TPS so network/gateway overhead never pollutes GPU optimization.
3. Match weight serving format to native accelerator Tensor Core support (e.g., NVFP4 micro-scaled FP4 on Blackwell B200/B300) rather than serving raw INT4 through slow dequantization paths.
4. Run a naïve concurrency sweep (1, 2, 4, 6, 8+ users) on a single replica to locate the exact concurrency cliff before applying optimizations.

- **Where to use:** Self-hosted or dedicated LLM inference pipelines serving coding agents, deep-research loops, or any multi-turn tool-calling workflow with high context accumulation.
- **When NOT to use:** Low-volume workloads (millions rather than billions/trillions of tokens) where engineering amortization fails and managed shared endpoints are far cheaper, or stateless single-turn classification with tiny prompts.
- **Verification check:** Verify that you have a baseline interactivity-vs-throughput curve (tok/s/user vs. tok/min/GPU) annotated by concurrent user count and know your exact input:output ratio and theoretical CHR.

### Trade-Offs

- **Dedicated self-optimized inference stack vs. generic multi-tenant API?** Self-hosted optimization unlocks 2.8x–5.6x gains and workload-specific quantization/specdec, but only amortizes engineering and GPU commitments at very high volume (hundreds of billions to trillions of tokens).
- **Recompute prefix tokens on every turn vs. retain linearly growing KV cache state?** Caching avoids O(T^2) cumulative recomputation across T turns, but introduces stateful memory pressure, eviction cliffs, and stateful routing complexity across replicas.

### Common Mistakes & Anti-Patterns

- Benchmarking coding-agent inference with 1:1 synthetic prompts that hide the 200:1 prefix-cache bottleneck.
- Mixing client-side and server-side TTFT/TPS measurements when comparing inference engines or routing changes.

### Knowledge Connections

- **[updates] ai-engineering** (inference-optimization): Updates AIE Ch. 9 with 2026 trillion-parameter MoE coding-agent workload characteristics (200:1 input/output ratio, NVFP4 Blackwell serving, hybrid-attention KV state).
- **[confirms] ai-engineering** (understanding-foundation-models): Confirms how autoregressive tokenization, MoE sparsity, and prefill/decode mechanics directly shape production latency and hardware utilization.

---

## 2. Interactivity-First Optimization, Little's Law, and Compact NVLink Domains (TP4 vs. TP8 vs. NVL72)

- **Original heading:** Then, optimize a single replica. / We started by maximizing interactivity. / Tensor parallel was the best parallelism strategy for maximum interactivity.
- **URL:** https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents#interactivity-first-and-replica-sizing

> **Plain idea:** Optimize single-replica speed per user before scaling concurrency or fleet size. Counterintuitively, smaller 4–8 GPU single-host NVLink replicas match or beat massive 72-GPU NVL72 domains on interactivity and per-GPU throughput—and on Kimi K2.6 B200, TP4 running both prefill and decode beat TP8 running prefill alone.

### Full Theory & Reasoning

Modal decomposed service optimization into two layers—optimize one replica first, then scale to many—and split single-replica tuning into two sequential sub-problems: first maximize *interactivity* (per-user decode speed, driving latency), then maximize *throughput* without sacrificing interactivity. By a rearrangement of Little's Law, latency, concurrency (in-flight requests), and throughput are tightly coupled. In GPU HBM, this creates a two-stage bottleneck chain: decode latency is bounded first by **HBM bandwidth** (lifted by tensor parallelism and custom DFlash speculative decoding), which in turn shifts the concurrency bottleneck to **HBM capacity** (tracked via Cache Hit Rate, CHR, where one to two 9s—90% to 99%—is achievable on coding-agent workloads).

Prioritizing interactivity ('interactivity-maxxing') pays off across four dimensions. First, coding-agent users demonstrably enjoy and pay more for faster token streaming. Second, interactivity unlocks speculative decoding—a learning-based accelerator obeying ML's 'bitter lesson' by scaling with data and compute. Third, coding-agent sessions are approximately **closed-loop**: after a response finishes, the session is latent outside the inference system during tool calls (10s of ms to seconds, tail of minutes) or human turns (seconds to minutes, tail of hours+). Finishing each turn faster frees replica capacity sooner for other waiting sessions, indirectly raising throughput when paired with fast autoscaling.

Fourth—and operationally decisive—maximum-interactivity replicas are smaller and vastly easier to operate. Nvidia's lowest-latency interconnect, **NVLink**, spans up to 8 GPUs under a single host OS kernel, whereas the largest generally available NVLink domain (**NVL72**, 72 GPUs) stitches **9 host OS subsystems** into a multi-node IMEX shared address space ('yes, you should be shuddering'), suffering constrained availability and inflexible long-term contracts; going past 72 GPUs forces slower IB/RoCE or Ethernet where communication dominates latency. SemiAnalysis InferenceX benchmarks for NVFP4 Kimi K2.6 on B200 show peak interactivity is achieved at just **8 GPUs** (and 4–8 GPUs across models/accelerators) with comparable per-GPU throughput. Standard 8-GPU Blackwell boxes are liquid on on-demand and spot markets, and 1-, 2-, or 4-GPU replicas can even be packed onto one physical 8-GPU host already holding weights and JIT artifacts.

Evaluating all six inference parallelism strategies—prefill-decode disaggregation (across forward passes), pipeline parallelism (across layers), data parallelism (across sequences), context parallelism (across tokens), expert parallelism (across matmuls in a layer), and tensor parallelism (across rows/columns within a matmul, per Megatron 2019)—only CP, EP, and TP split work within a single request to directly boost interactivity, and TP is lowest-level and composes cleanest. Empirically, 'Tensor Parallelism Is All You Need' held: data-parallel attention raised concurrency via sharded KV cache, yet degraded latency so badly that overall throughput per GPU fell. On B200 (180 GB HBM/GPU) with Kimi K2.6's 595 GB weights (1 nybble/weight) and ~72 KB/token BF16 KV (`576 elements × 2 bytes × 61 layers`), TP1 (-415 GB) and TP2 (-235 GB) cannot fit weights; TP4 leaves 125 GB total (~31.3 GB/GPU, ~0.45M tokens KV) while TP8 leaves 845 GB (~105.6 GB/GPU, ~3.0M tokens KV—6x capacity for 2x hardware). Despite TP8's alluring HBM headroom, a controlled test showed **TP8 running prefill-only** merely matched **TP4 running both prefill and decode** at interactivity-compatible concurrencies—an unfair comparison slanted in TP8's favor that TP8 still failed. Modal therefore chose TP4 and attacked its KV capacity constraint directly.

### Principle & Rule

- **Choose the Smallest NVLink TP Degree That Clears Latency & Weight Bounds:** Run controlled interactivity-constrained ablations between compact single-host TP degrees (TP4 vs. TP8) instead of defaulting to larger multi-node domains or extra GPUs purely for raw KV headroom. *(Adding GPUs increases all-reduce communication overhead and operational rigidity (NVL72 IMEX vs. spot-available 8-GPU hosts); if a smaller TP degree matches or beats per-GPU throughput at target interactivity, solving KV capacity in software/memory tiers yields far better unit economics.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Decomposed optimization: single replica → many replicas; interactivity → throughput without losing interactivity; linked via Little's Law.
- NVLink single host OS supports up to 8 GPUs; largest GA NVLink domain is 72 GPUs (NVL72, 9 host OS subsystems in IMEX); beyond 72 requires IB/RoCE or Ethernet.
- SemiAnalysis InferenceX benchmarks on NVFP4 Kimi K2.6 B200 show highest interactivity at 8 GPUs with comparable per-GPU throughput; 8-GPU Blackwell hosts are available on-demand/spot and can pack 1/2/4-GPU replicas sharing weights and JIT artifacts.
- Closed-loop agent inter-request latency: tool calls take 10s of ms to seconds (tail of minutes); user responses take seconds to minutes (tail of hours+).
- Lists all 6 parallelism dimensions (PD disaggregation, PP, DP, CP, EP, TP; cites Megatron 2019); DP-attention raised concurrency by sharding KV cache but worsened latency so much that throughput/GPU dropped.
- B200 HBM napkin math: 180 GB/GPU, 595 GB Kimi K2.6 weights, 576×2×61 bytes ≈ 72 KB/token BF16 KV; table: TP1 (180 GB, -415 GB), TP2 (360 GB, -235 GB), TP4 (720 GB, 125 GB free, 31.3 GB/GPU, 0.45 Mtokens), TP8 (1.44 TB, 845 GB free, 105.6 GB/GPU, 3.0 Mtokens).
- Controlled experiment: TP8 running prefill-only achieved roughly the same throughput/GPU as TP4 running both prefill and decode at interactivity-compatible concurrencies—so TP4 won.

**What we infer for engineering:**
- Notice how TP4 packing two 4-GPU replicas inside a single 8-GPU Blackwell host doubles independent failure/scaling granularity while sharing disk-cached model weights and compiled JIT kernels.
- The TP8 prefill-only vs. TP4 prefill+decode test is a reusable 'upper-bound falsification' pattern: if a more complex/expensive config cannot beat a simpler config even with half its workload removed, you can prune it immediately without tuning both fully.

*The HBM & KV-capacity calculator below is an original creation encoding Modal's exact B200 napkin math to screen feasible TP degrees before running GPU benchmarks.*

### Worked Example (Original Created Example): TP Degree & KV Headroom Screening Calculator (B200 Napkin Math)

- **Scenario:** An inference engineer needs to evaluate TP1/TP2/TP4/TP8 feasibility for a 595 GB weight model with 61 layers and 576 KV elements per layer on 180 GB B200 GPUs before booking multi-node clusters.
- **Implementation:** Compute total HBM minus weight footprint and divide by per-token KV size (for both BF16 and FP8) to compare maximum concurrent 100k-token sessions per replica across TP degrees.

```text
def tp_kv_budget(gpu_hbm_gb=180.0, weights_gb=595.0, kv_elems=576, layers=61, bytes_per_elem=2):
    kv_bytes_per_tok = kv_elems * bytes_per_elem * layers  # ~70.3 KB (article approx ~72 KB)
    for tp in (1, 2, 4, 8):
        free_gb = tp * gpu_hbm_gb - weights_gb
        if free_gb <= 0:
            print(f"TP{tp}: INFEASIBLE ({free_gb:.0f} GB)")
            continue
        # Reserve ~25% headroom for activations/buffers before Marie Kondo cleanup
        usable_bytes = free_gb * 0.75 * (1024**3)
        mtok = usable_bytes / kv_bytes_per_tok / 1e6
        print(f"TP{tp}: free={free_gb:.0f}GB ({free_gb/tp:.1f}GB/GPU) -> ~{mtok:.2f} Mtok KV")

# BF16 baseline (2 bytes): TP4 ~1.3x-1.4x raw -> ~0.45 Mtok after runtime buffers
# FP8 KV (1 byte): doubles token capacity on the exact same TP4 footprint
```

- **Outcome:** Eliminates infeasible TP1/TP2 immediately, highlights TP4's tight HBM KV budget upfront, and frames the exact TP4-vs-TP8 controlled benchmark plus KV optimization targets.

### How to Apply Step by Step

1. Run HBM napkin math (weights + activations + `kv_elements × bytes × layers`) to identify the smallest feasible single-host NVLink TP degrees (typically TP4 or TP8 on 8-GPU nodes).
2. Set an explicit per-user interactivity floor (tok/s/user) aligned with UX willingness-to-pay before sweeping concurrency.
3. Test candidate parallelism strategies (TP vs. DP-attention vs. higher TP) under that interactivity constraint—using upper-bound falsification (like TP8 prefill-only vs. TP4 PD) to kill weak options fast.
4. Prefer single-host 4–8 GPU replicas over multi-node NVL72 IMEX domains unless empirical benchmarks prove per-GPU throughput and interactivity genuinely require >8 GPUs.

- **Where to use:** GPU sizing, parallelism selection, and hardware procurement (on-demand/spot 8-GPU nodes vs. dedicated multi-node NVLink racks) for interactive LLM serving.
- **When NOT to use:** Offline batch inference with no interactivity SLA (where throughput-first large-batch pipeline/data parallelism or prefill-decode disaggregation can outperform TP4), or models whose weights exceed 8 GPUs of HBM.
- **Verification check:** Confirm your chosen TP degree meets the interactivity SLA at target concurrency and outperforms larger TP or DP-attention alternatives on tokens/min/GPU in a matched-workload benchmark.

### Trade-Offs

- **TP4 (tight 125 GB KV budget, high GPU efficiency) vs. TP8 (845 GB KV budget, 6x raw cache)?** TP8 looks easier on paper because 2x GPUs yield 6x KV space, but higher TP communication overhead meant TP8 prefill-only merely tied TP4 prefill+decode; picking TP4 required deeper KV engineering (cleanup, FP8, HiCache) but unlocked far better per-GPU economics.
- **8-GPU single-host NVLink nodes vs. 72-GPU multi-node NVL72 IMEX domains?** NVL72 offers massive unified NVLink fabric for ultra-giant models or extreme batch sizes, but couples 9 OS kernels, suffers scarce supply and rigid contracts, and brings no interactivity advantage on Kimi K2.6 over 4–8 GPU spot/on-demand nodes.

### Common Mistakes & Anti-Patterns

- Assuming higher concurrency automatically increases throughput/GPU (data-parallel attention increased concurrency while tanking latency and total throughput/GPU).
- Procuring inflexible multi-node NVL72 clusters before checking whether 4-GPU or 8-GPU single-host replicas already sit on the Pareto frontier of interactivity and per-GPU throughput.

### Knowledge Connections

- **[confirms] philosophy-design** (designing-for-performance): Confirms Ousterhout's principle of identifying and attacking the true critical-path bottleneck (HBM bandwidth first, then HBM capacity) rather than optimizing intuitively appealing secondary metrics.
- **[updates] ai-engineering** (inference-optimization): Adds concrete 2026 empirical evidence on Blackwell B200 that compact TP4 single-host NVLink replicas can beat TP8 prefill-only and DP-attention on interactivity-constrained coding workloads.

---

## 3. Custom DFlash Speculative Decoding: Re-Using Target State, KL Fine-Tuning, and Raw Token Logging

- **Original heading:** Use custom speculative decoding to do more work each time you hit the bottleneck on interactivity.
- **URL:** https://software-engineering-brain.vercel.app/articles/modal-trillion-tokens-coding-agents#custom-dflash-speculative-decoding

> **Plain idea:** Sequential decode wastes GPU compute waiting for gigabytes of weights and KV cache to stream from HBM for one token at a time. A tiny DFlash draft model that reads the target model's existing KV representations—and is fine-tuned on raw coding token IDs—guesses ~5.84 tokens per step so the target verifies them in parallel for integral speedups without changing the output distribution.

### Full Theory & Reasoning

Autoregressive decode is trapped by Amdahl's Law and HBM memory bandwidth: producing a single token requires loading gigabytes or more of model weights and KV cache from GPU HBM into Streaming Multiprocessor L1 caches, which takes far longer than executing the math for one token. While tensor parallelism aggregates bandwidth, cross-token attention over long coding-agent sequences still leaves Tensor Cores starved during single-token steps. Speculative decoding applies the exact same insight as CPU speculative execution: spend idle operational bandwidth guessing several upcoming tokens with a much smaller, faster draft model ('speculator'), then validate all guesses in a single parallel forward pass of the served model ('target' or 'verifier'). Crucially, mathematically exact verification preserves the target model's output probability distribution unchanged while yielding **integral-factor** speedups (2x–3x+, not mere tens of percent).

Two structural properties explain why speculators routinely average 4, 8, or more accepted tokens on coding agents. First, state-of-the-art speculator architectures like **DFlash** (and derivatives like **DSpark**) re-use the richly contextualized internal representations the target model already computed and stored in its KV cache up to the language modeling head—allowing the speculator to be orders of magnitude smaller and faster while 'standing on the shoulders of giants'. Second, coding-agent output sequences are surprisingly repetitive and low in information density: conversational boilerplate (`"You're absolutely right!"`), verbatim quotes from user prompts, and verbose chat-template control tags (`<|im_assistant|>`, `<|tool_calls_section_begin|>`, `<|tool_call_begin|>functions.Read:0`, JSON argument wrappers) do not require trillion-parameter reasoning to emit. Modern Transformers and linear/hybrid-attention models natively support both sequential and parallel forward passes (unlike classic RNNs), making speculative verification a durable architectural advantage.

To push acceptance length even further, Modal trained a **custom speculator** for Kimi K2.6. Because draft models are tiny, their capacity is precious, and their training objective—**Kullback-Leibler (KL) divergence** against the target model—is *mode-seeking* rather than mode-covering. Spending that limited capacity on the exact distribution seen in production pays off directly: Modal first pre-trained a DFlash speculator on a generic data mixture, then **fine-tuned it on coding traces** generated by the target model, and designed the pipeline for continual training on live production outputs. On representative coding traces, domain fine-tuning raised average acceptance length from **5.00 to 5.84 tokens per step**, delivering an **incremental 20% speedup** on top of the generic speculator.

Collecting production training traces exposed a subtle systems pitfall: standard HTTP logging captures decoded UTF-8 strings, yet **detokenizing token IDs to a string and re-tokenizing is NOT an identity map** ('tokenization is fundamentally a cursed hack'). Training a speculator on re-tokenized strings introduces token-boundary mismatches that degrade acceptance rates against the live target model. Modal solved this at the engine layer by patching SGLang to emit **raw token IDs** via `sglext` and contributing the patch upstream.

### Principle & Rule

- **Fine-Tune Target-State Speculators on Raw Production Token IDs:** Use representation-reusing speculators (DFlash/DSpark), pre-train broadly then fine-tune on domain traces with KL loss, and log raw token IDs directly from the inference engine—never string-round-tripped logs. *(KL divergence concentrates small-model capacity on high-probability production modes (like tool-call templates and code syntax), while raw token IDs prevent silent tokenization drift that wastes draft guesses.)*

### Provenance (Author Says vs. Inferred)

**What the author says (primary source):**
- Sequential autoregressive decode hits Amdahl's Law and GPU HBM-to-SM-L1 bandwidth; speculative decoding trades spare compute bandwidth for parallel verification without altering target model probability distribution.
- Gains are integral factors (citing Modal's Qwen 3.5/3.6 DFlash speculator blog post and speedup-vs-accept-length chart).
- DFlash (and derivatives like DSpark) re-uses target KV cache representations so the draft model is orders of magnitude smaller/faster.
- Illustrates repetitive coding output (`You're absolutely right! ... "straight yeeted it to prod" ... Tool call: Read src/config.py L42-L96`) and chat-template control tokens (`<|im_assistant|>`, `<|tool_calls_section_begin|>`, `<|tool_call_begin|>functions.Read:0`, JSON arguments).
- Speculator loss is KL divergence from the target model (mode-seeking); Modal pre-trained DFlash on a generic mixture, fine-tuned on target-generated coding traces, and supports continual production training.
- Detokenizing tokens to string and re-tokenizing is not an identity map; Modal patched SGLang to emit raw token IDs via `sglext` and upstreamed it.
- Fine-tuning increased accept length from 5.00 to 5.84 tokens/step on representative traces (+20% incremental speedup).

**What we infer for engineering:**
- Because acceptance length is tightly tied to exact chat templates and tool schemas, changing an agent harness's system prompt or tool-calling JSON format can silently erode speculative speedup unless the speculator is re-evaluated or continually fine-tuned.
- Raw token ID capture also benefits offline replay benchmarks and prefix-cache diagnostics by guaranteeing byte-for-byte identical token boundaries between production and staging.

*The raw-token capture and continual DFlash fine-tuning pipeline blueprint below is an original creation illustrating Modal's `sglext` raw-token logging and pre-train → fine-tune workflow.*

### Worked Example (Original Created Example): Zero-Drift Raw Token ID Capture & Domain Speculator Fine-Tuning Pipeline

- **Scenario:** Your coding-agent inference service already gets ~5.0 tokens/step from a generic DFlash speculator, and you want the extra ~20% speedup from domain fine-tuning without corrupting token boundaries via HTTP string logs.
- **Implementation:** Emit exact prompt and completion token IDs directly from the inference engine (`sglext`-style hook), verify round-trip invariance against string logs, and schedule periodic KL-divergence fine-tuning from the generic DFlash checkpoint.

```text
# 1. Engine-side raw token telemetry (avoids string -> retokenize non-identity)
record = {
    "model_rev": "kimi-k2.6-nvfp4",
    "prompt_token_ids": req.input_ids,       # exact engine input IDs
    "output_token_ids": req.output_ids,      # exact verified target output IDs
    "chat_template_hash": template_sha256,   # track harness format shifts
    "accepted_tokens_per_step": req.spec_stats.mean_accept_len,
}

# 2. Continual speculator training loop
# Stage A: Pre-train DFlash on broad mixture -> baseline ~5.00 tok/step
# Stage B: Fine-tune with KL(target || draft) on scrubbed raw coding traces
# Gate   : Promote checkpoint only if held-out coding trace accept_len improves
#          (e.g., 5.00 -> 5.84 tok/step = +20% incremental decode speedup)
```

- **Outcome:** Captures exact tool-call and code token sequences with zero tokenization drift and sustains high speculative acceptance even as agent prompts evolve.

### How to Apply Step by Step

1. Adopt a target-representation-reusing speculator (such as DFlash/DSpark) rather than an independent small LLM that must re-read the entire 100k-token context.
2. Start from a generically pre-trained speculator checkpoint, then fine-tune with KL divergence on target-generated coding traces from your workload.
3. Patch or configure your inference engine to log raw `prompt_token_ids` and `output_token_ids` (as Modal upstreamed via `sglext` in SGLang) instead of re-tokenizing HTTP response strings.
4. Monitor mean accepted tokens per step in production segmented by traffic type (code vs. prose) and re-tune whenever agent chat templates or tools change.

- **Where to use:** Any memory-bandwidth-bound interactive LLM serving workload, especially coding agents, structured tool-calling pipelines, and repetitive JSON/XML/markup generation.
- **When NOT to use:** High-entropy creative prose at very high batch sizes (compute-bound regime where extra verification tokens compete directly with batch throughput and acceptance lengths are ~2x lower than code).
- **Verification check:** Verify zero divergence between logged raw token IDs and engine forward-pass IDs, confirm lossless target output distribution under specdec verification, and measure end-to-end tok/s/user gain on held-out production coding traces.

### Trade-Offs

- **Generic off-the-shelf speculator vs. domain fine-tuned + continually trained speculator?** Generic speculators deploy immediately with big integral wins, while domain fine-tuning adds training pipeline and raw-token logging overhead—paid back by +20% incremental speedup (5.00→5.84 tok/step) at high token volume.
- **Higher draft depth (guessing more tokens) vs. verification compute and HBM overhead?** Longer speculative drafts raise single-user speed when acceptance is high, but consume extra verification FLOPs and intermediate HBM (which directly competes with KV cache capacity at higher concurrency).

### Common Mistakes & Anti-Patterns

- Training a domain speculator by re-tokenizing HTTP JSON string logs, silently introducing token-boundary mismatches that cap acceptance length.
- Running an unoptimized DFlash implementation without checking its HBM intermediate footprint, accidentally starving the KV cache.

### Knowledge Connections

- **[updates] ai-engineering** (inference-optimization): Updates AIE Ch. 9 speculative decoding coverage from generic small-model drafting to KV-state-reusing DFlash/DSpark architectures, KL fine-tuning, and raw-token engine telemetry.
- **[extends] ai-engineering** (finetuning): Extends fine-tuning beyond improving model intelligence: fine-tuning tiny mode-seeking KL speculators turns training infrastructure into a pure inference-latency accelerator.

---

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

---

## Diagrams & Visual Models

### Figure 1 (Inspected Hero Chart) — Single-Replica Pareto Shift: 2.8x Faster Per User & 5.6x More Efficient Per GPU

- **What it shows:** Plots individual user interactivity (decode tokens/s/user, x-axis 0–400) against system cost-efficiency (throughput in tokens/min/GPU, y-axis 0–2.5M+) at 1, 2, 4, and 6 concurrent users for the naïve baseline versus Modal's fully optimized replica.
- **How to read:** Move up-and-right for strictly better performance (higher throughput per GPU AND faster tokens per user). Each numbered marker (1, 2, 4, 6) shows the concurrency level; moving left along either curve adds concurrent users, trading some per-user speed for higher aggregate GPU throughput.
- **Key insight:** Rather than merely sliding along the baseline trade-off curve, lifting HBM bandwidth (TP4 + custom DFlash) and HBM capacity (buffer cleanup + FP8/NVFP4 + HiCache) pushed the entire Pareto frontier outward by 2.8x in interactivity and 5.6x in GPU efficiency.

```text
Throughput
(tok/min/GPU)
  2.5M |                        [6]-----[4]         <-- OPTIMIZED REPLICA
       |                                  \             (TP4 + DFlash + FP8/NVFP4 + HiCache)
  2.0M |                  ^                \ 
       |                  |                 \
  1.5M |                  | 5.6x more        [2]
       |      [6]-[4]     | efficient          \
  1.0M |            \     |                     [1] (~395 tok/s/user)
       |             [2]  |
  0.5M |               \  |    2.8x faster per user
       |       BASELINE [1]    ------------------->
    0  +---------+---------+---------+---------+--> Interactivity (tok/s/user)
       0        100       200       300       400

  Baseline : 1u (~140 tok/s, ~0.45M) -> 4u (~90, ~1.1M) -> 6u (~68, ~1.25M)
  Optimized: 1u (~395 tok/s, ~1.0M)  -> 4u (~250, ~2.5M) -> 6u (~175, ~2.55M)
```

### Figure 2 (Inspected HiCache Chart + Multi-Replica KV-Aware Routing Synthesis) — HiCache L2 Cliff-Elimination & Sub-Poisson Multi-Replica KV-Aware Routing

- **What it shows:** Top panel redraws the inspected HiCache OFF vs. ON curves across 1–16 users (Throughput and Cache Hit Rate), showing how CPU RAM L2 eliminates the 8→10 user eviction cliff; bottom schematic shows how Modal's stateful KV-aware router keeps fleet load sub-Poisson (variance < 0.5x mean) across replicas.
- **How to read:** Compare the purple/OFF cliff vs. green/ON smooth slope in the top panel to see why single replicas can safely absorb burst load, then trace incoming agent sessions through the router's three control gates (new-session live-load placement, thicc-session splitting, and scale-up warm-cache preservation).
- **Key insight:** HiCache L2 protects each individual replica from transient overload cliffs (>90% CHR at 16 users), while sub-Poisson KV-aware routing prevents overload from concentrating on unlucky replicas in the first place.

```text
PART A: SINGLE-REPLICA HICACHE L2 (CPU RAM) EFFECT (1 -> 16 USERS)
  CHR (%)  100 | ===*===*===*===*===*===*===*===  HiCache ON  (>90% CHR through 16u)
            50 |           \                      Throughput: 2.35M (6u) -> 1.3M (16u)
             0 |            \___*___*___*___      HiCache OFF (~93% -> 16% @10u -> 5% @16u)
                 1   4   6   8   10  12  14  16   Throughput: 2.05M (6u) -> 0.45M (10u)

PART B: STATEFUL KV-AWARE SUB-POISSON FLEET ROUTER (Variance < 0.5x Mean)
  Agent Turn (Modal-Session-Id)
        |
        v
  +------------------------------------------------------------------+
  | 1. Existing session?                                             |
  |    - In-flight < threshold -> Keep warm affinity replica (CHR!)  |
  |    - Concurrent 'thicc session' (/btw) -> Spill to least-loaded  |
  | 2. New session?                                                  |
  |    - Score by (running_reqs + KV_util) -> Auto-fills new scale-up|
  |      replicas first without 1/N rendezvous-hashing cache churn   |
  +--------------+----------------------------------+----------------+
                 v                                  v
        [TP4 Replica A: HBM + L2]          [TP4 Replica B (New): 0 load]
```

## Modal's Five-Layer Optimization Stack for Trillion-Parameter Coding-Agent Inference

| Optimization Layer | Bottleneck Lifted | Concrete Mechanism (Kimi K2.6 / B200) | Measured or Structural Impact | Primary Trade-Off / Caveat |
| --- | --- | --- | --- | --- |
| Compact NVLink Tensor Parallelism | Decode HBM bandwidth & multi-node interconnect overhead | TP4 on 180 GB B200 (NVFP4 weights, 595 GB) over TP8 / NVL72 / DP-attention | TP4 prefill+decode matched/beat TP8 prefill-only; spot/on-demand 8-GPU hosts pack two TP4 replicas | Leaves tight 125 GB raw HBM (~0.45M BF16 KV tokens, ~4 users @100k) requiring KV optimizations |
| Custom Speculative Decoding (DFlash) | Sequential autoregressive Amdahl's Law / HBM-to-L1 wall | KV-reusing DFlash pre-trained + KL fine-tuned on raw coding token IDs (`sglext` patch) | Integral speedups; fine-tuning raised accept length 5.00 → 5.84 tok/step (+20% incremental speedup) | Domain-dependent (code ~2x prose accept length); detokenize/retokenize breaks alignment without raw token IDs |
| HBM Cleanup & Eval-Gated Quantization | GPU HBM capacity capping concurrent 100k-token sessions | Pre-allocated DFlash buffer (-50% peak HBM), FP8 drafter, BF16→FP8 KV, FP8→NVFP4 shared experts | Doubles KV token capacity in HBM with negligible quality change vs. run-to-run non-determinism | KV/weight quantization is lossy—requires rigorous automated evals and verifiers (Kimi Vendor Verifier) |
| Multilayer KV Cache (SGLang HiCache L2) | Binary HBM eviction cliff during transient load bursts | Enable host CPU RAM as L2 KV cache tier (L3 distributed storage optional) | Eliminates 8→10 user cliff (HiCache OFF 16% CHR / 0.45M TPM vs. ON >90% CHR / 1.3M–1.7M TPM through 16u) | Higher tiers are slower than HBM; use as excess-load cushion, not primary steady-state working set |
| Stateful KV-Aware Sub-Poisson Routing | Scale-invariant Poisson hashing tails, thicc sessions, 1/N scale-up cold prefills | Live running-request + KV-util placement, per-session concurrency splitting, scale-up new-session steering | Drops load variance from >2x mean to <0.5x mean; stabilizes fleet TTFT at 100s B tokens/day | Requires stateful affinity tracking and live replica telemetry; splits duplicate some KV cache on bursts |

## Impact on Foundational Books (2026 Evidence)

- **[UPDATES] ai-engineering#inference-optimization** (2026-09-23): Updates AIE Ch. 9 with 2026 production data for trillion-parameter MoE coding agents on Blackwell B200 (NVFP4, TP4 beating TP8 prefill-only, representation-reusing DFlash specdec fine-tuned on raw token IDs for +20% speedup, FP8 KV + NVFP4 shared experts, and CPU RAM HiCache L2), achieving 2.8x per-user interactivity and 5.6x per-GPU throughput.
- **[CONFIRMS] ai-engineering#evaluate-ai-systems** (2026-09-23): Confirms AIE Ch. 4 that automated capability evals and external vendor verifiers (such as Moonshot's Kimi Vendor Verifier) are essential to safely ship lossy serving optimizations (FP8 KV cache, NVFP4 shared experts), and adds concrete evidence that inference benchmarks are coupled to workload data (code ~2x prose accept length, post-hoc edits breaking CHR).
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-09-23): Confirms Ousterhout's critical-path performance methodology in trillion-parameter GPU systems: identifying and lifting one bottleneck at a time—eliminating a 2x HBM intermediate buffer copy in SGLang DFlash and falsifying TP8/NVL72 via controlled measurement—outperformed brute-force hardware scaling.
- **[UPDATES] arch-hard-parts#managing-distributed-workflows** (2026-09-23): Updates distributed routing trade-offs for ephemeral-state AI inference fleets: stateless consistent/rendezvous hashing suffers scale-invariant Poisson variance (~4% <=1 and ~0.5% >=12 sessions at target 5) and ~1/N scale-up cache churn, whereas telemetry-driven stateful KV routing with thicc-session splitting achieves sub-Poisson dispersion (variance < 0.5x mean).
