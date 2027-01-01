# AIE Chapter 9: Inference Optimization

- **Book:** AI Engineering: Building Applications with Foundation Models (Chip Huyen)
- **Edition:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Pages:** pp. 405–448 (PDF 429–472)
- **URL:** https://software-engineering-brain.vercel.app/books/ai-engineering/ch09-inference-optimization
- **Ledger Coverage:** 26 extracted, 6 merged, 0 skipped (32/32 accounted; pending Step 4 blind exam)

> **Plain-language summary:** Inference accounts for up to 90% of deployed ML costs—making optimization across Model, Hardware, and Service levels essential for both ROI and user experience. Autoregressive LLM inference splits into two opposite bottlenecks: Prefill (processing input tokens in parallel — compute-bound, driving TTFT) and Decode (generating 1 token/step by streaming all weights from HBM — memory-bandwidth-bound, driving TPOT/ITL, where 1 output token ≈ 100 input tokens in latency). Teams must optimize Goodput (requests satisfying TTFT + TPOT SLOs) alongside MFU and MBU rather than misleading nvidia-smi utilization. Model-level optimizations (weight-only quantization, speculative decoding, inference with reference, Medusa/Lookahead, KV-cache math `2×B×S×L×H×M`, MQA/GQA/Cross-Layer/PagedAttention, FlashAttention operator fusion, torch.compile → 9.6x speedup on Llama-7B) cut memory and sequential decode steps, while quality-preserving service-level optimizations (continuous/in-flight batching, disaggregated prefill-decode, prompt caching cutting TTFT -79% & cost -90%, and replica/tensor/pipeline/context/sequence parallelism) turn fixed hardware into fast, affordable production services.

## §9.1 · Inference Bottlenecks, Performance Metrics (TTFT, TPOT, Goodput, MFU, MBU) & AI Accelerators (pp. 405–425)

> **Plain idea:** Every inference bottleneck is either compute-bound (LLM prefill, image diffusion) or memory-bandwidth-bound (LLM autoregressive decode)—visualized by a roofline chart. Measure user-facing latency via TTFT and TPOT percentiles (p50/p95/p99), track SLO-compliant Goodput instead of raw throughput alone, replace nvidia-smi with true MFU and MBU, and match workloads to accelerator FLOP/s, HBM/SRAM bandwidth, and power.

**Inference Service, Roofline Bottlenecks & Prefill vs. Decode (Figures 9-1, 9-2, 9-3):** An **inference server** inside an **inference service** (Figure 9-1) allocates accelerators to serve requests (economic rule from Mark Saroufim, fn. 2: training cost $T \le p \times N$ inference calls sold). **Williams et al. (2009, Roofline, Figure 9-2)** separates **compute-bound** workloads (high arithmetic intensity FLOP/byte, e.g., Stable Diffusion, **LLM Prefill** processing prompt tokens in parallel) from **memory-bandwidth-bound** workloads (low arithmetic intensity, e.g., **LLM Decode** streaming huge weight matrices from HBM to emit 1 token at a time, Figure 9-3; note systems engineers say *memory-bound* = bandwidth-bound, while AI engineers often mean memory *capacity*-bound / OOM). **Online vs. Batch APIs:** Online APIs optimize latency (with **streaming** slashing perceived wait at the risk of showing un-moderated tokens before post-hoc removal); **Batch APIs** (OpenAI, Google Gemini) cut cost **`50%`** with multi-hour turnaround for synthetic data, Slack/ticket summaries, onboarding, migrations, and reindexing—distinct from traditional ML batch inference, which precomputes finite predictions ahead of requests.

**Latency (TTFT, TPOT, ITL, Percentiles) & Throughput / Goodput (Figure 9-4):** Total latency = $\text{TTFT} + \text{TPOT} \times (\text{output tokens})$. **TTFT** reflects prefill duration; **TPOT** (also LinkedIn's **TBT** or NVIDIA's **ITL**) should match or beat fast human reading speed (**~120 ms/token = 6–8 tok/s**). In CoT or agentic apps with hidden planning/tool steps, user-visible **time to publish** far exceeds model TTFT. Never trust average latency (1 outlier at `3,000 ms` drags nine `~100 ms` calls to `390 ms` avg!)—track **p50, p90, p95, p99** and plot TTFT vs. input length. Count input & output **throughput (TPS / RPM)** separately (note: different tokenizers invalidate raw TPS comparisons across models—use **cost per request**! Worked cost math p. 415: `$2/h` at `100 tok/s` = `$5.556/1M output tokens` → `$1.11` decode + `$0.33` prefill at 100 req/min = **`$1.44` per 1K requests**). Because LinkedIn (2024) notes you can 2x–3x throughput by sacrificing TTFT/TPOT, optimize **Goodput (Figure 9-4)**: requests/sec satisfying **both** latency SLOs (e.g., `TTFT <= 200 ms` & `TPOT <= 100 ms` → `3 RPS` goodput out of `10 RPS` throughput).

**MFU vs. MBU vs. Misleading `nvidia-smi` (Table 9-1 & Figure 9-5):** `nvidia-smi` GPU utilization reports % of *time* any kernel ran (a GPU doing 1 of 100 possible ops/s still reports **100%**!). Track **MFU** (*Model FLOP/s Utilization*, coined in PaLM Chowdhery et al. 2022 — observed vs. theoretical peak throughput; **Table 9-1**: GPT-3 175B V100 **`21.3%`**, Gopher 280B 4096 TPUv3 **`32.5%`**, Megatron-Turing NLG 530B 2240 A100 **`30.2%`**, PaLM 540B 6144 TPUv4 **`46.2%`**; >50% is strong for training). **Three MFU Regime Comparisons (p. 417):** MFU is systematically higher for (1) **compute-bound** workloads than memory-bandwidth-bound workloads (whereas bandwidth-bound workloads show lower MFU and higher MBU), (2) **training** than inference (training has more predictable workloads and better batching), and (3) **prefill** than decode (because prefill is compute-bound while decode is memory-bandwidth-bound). **'Peak FLOP/s Hacking' (fn. 12, p. 418):** Chip makers sometimes benchmark specially crafted conditions—such as sparse matrices with specific ideal shapes—to inflate their advertised peak FLOP/s, making chips look more attractive on paper while making high real-world MFU artificially harder to achieve) and **MBU** (*Model Bandwidth Utilization*): $\text{MBU} = \frac{\text{params} \times \text{bytes/param} \times \text{tok/s}}{\text{peak bandwidth}}$. Exact example (p. 417): **7B FP16 at 100 tok/s** uses `7B × 2 × 100 = 700 GB/s` → on an **A100-80GB (2 TB/s)**, **`MBU = 70%`**! **Figure 9-5 (Databricks, 2024)** shows Llama 2-70B FP16 MBU across `8x A100`, `8x H100`, and `8x Gaudi2` dropping from `~39–43%` down to `~14–19%` at 256 concurrent users as higher batch compute shifts load from bandwidth-bound to compute-bound. Remember: utilization is a proxy—never raise utilization if cost and latency worsen.

**AI Accelerators, Compute Primitives, Memory Hierarchy & Power (Figures 9-6, 9-7 & Table 9-2):** Inference accounts for up to **90%** of deployed ML costs (Desislavov et al. 2023), driving inference-specialized silicon (Apple Neural Engine, AWS Inferentia, Meta MTIA, Edge TPU, Jetson Xavier, Groq LPU, Cerebras QPU, AMD GPU, Google TPU, Intel Gaudi). **Inference Chips vs. Training Chips (p. 421):** Training demands huge memory capacity (for activations, gradients, and optimizer states during backpropagation), higher numerical precision, and high throughput; by contrast, **specialized inference chips prioritize lower numerical precision and faster memory access / bandwidth (low latency)** over massive memory capacity. Matrix multiplication accounts for **>90%** of neural net FLOPs—driving evolution from **Scalar** (CPU) → **Vector** (classic GPU) → **Tensor** primitives (TPU / GPU Tensor Cores, **Figure 9-6**). **Why Higher Precision Yields Fewer FLOP/s (p. 422 & Table 9-2):** Higher-precision formats require **more bit-level operations per arithmetic operation** (e.g., adding two 32-bit numbers takes roughly twice the computation of adding two 16-bit numbers, though exact hardware ratios vary by chip optimization), so hardware executes fewer operations per second. **Table 9-2 (NVIDIA H100 SXM peak TFLOP/s with sparsity):** `TF32` (19-bit) = **`989`**, `BF16` = **`1,979`**, `FP16` = **`1,979`**, `FP8` = **`3,958`**. **Three-tier Memory Hierarchy (Figure 9-7):** (1) **CPU DRAM (DDR SDRAM)**: `16 GB–1+ TB`, `25–50 GB/s`; (2) **GPU HBM (3D stacked)**: `24–80 GB`, `256 GB/s–1.5+ TB/s`; (3) **GPU On-Chip SRAM (L1/L2/Shared)**: `<= 40 MB` (`~20 MB`), **`>10 TB/s`** (accessed finely via CUDA, Triton, ROCm). **Power & Transistors:** A100 = `54B` transistors; H100 = `80B` transistors consuming **`~7,000 kWh/year`** at peak (vs. `10,000 kWh/year` average US household; max power draw ≈ `1.1–1.5× TDP`). Pick chips by matching FLOP/s (compute-bound) vs. HBM size/bandwidth (bandwidth-bound) plus purchase+power or cloud price.

### Principle: Measure Goodput, Percentile Latencies (p95/p99), MFU & MBU—Never Optimize Raw Throughput or `nvidia-smi` Blindly
- **Rule:** Instrument TTFT, TPOT/ITL, time-to-publish (for agents), p50/p95/p99, SLO-compliant Goodput, cost-per-request, MFU, and MBU; route non-urgent workloads to 50%-cheaper Batch APIs.
- **Rationale:** Averaging hides 3-second outliers, `nvidia-smi` masks 1%-utilized GPUs, and pushing raw throughput via aggressive batching destroys interactive TTFT/TPOT SLOs.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Illustrates inference service (Figure 9-1), Roofline compute vs. bandwidth bounds (Williams et al. 2009, Figure 9-2), Prefill vs. Decode (Figure 9-3), and 50%-cheaper Batch APIs vs. classical precomputed batch inference (pp. 406–412).
- Defines TTFT, TPOT (~120 ms/tok = 6–8 tok/s), TBT/ITL, time to publish, percentile example (390 ms avg vs. 100 ms median), cost/1K reqs ($1.44), LinkedIn 2x–3x throughput trade-off, Goodput (Figure 9-4), MFU (Table 9-1), and MBU formula (7B FP16 -> 700 GB/s -> 70%, Figure 9-5) (pp. 412–419).
- Surveys accelerators (90% inference share, Desislavov et al. 2023), compute primitives (Figure 9-6), H100 SXM FLOP/s (Table 9-2), 3-tier memory hierarchy (Figure 9-7), and H100 power (80B transistors, 7,000 kWh/yr, 1.1–1.5x TDP) (pp. 419–425).
- Explicitly contrasts MFU across three workload regimes (compute-bound > memory-bandwidth-bound; training > inference; prefill > decode) and defines 'peak FLOP/s hacking' via sparse/ideal matrix benchmarks (pp. 417–418, fn. 12).

**What we infer:**
- When evaluating two LLM APIs with different tokenizers, always benchmark total wall-clock latency and dollar cost per completed task—never raw tokens/second.

*The Python calculator below encodes Chip Huyen's exact Goodput, Cost-per-1K-requests (p. 415), and MBU (p. 417) formulas.*

### Worked Example (Created): Computing MBU & Request Cost for a 7B FP16 Inference Server
- **Scenario:** Audit whether a $2/hr A100-80GB (2 TB/s bandwidth) serving a 7B FP16 model at 100 tok/s (200 out tok/req, 100 prefill req/min) is bandwidth-bound and what 1,000 requests cost.
- **Implementation:** Bandwidth used = 7B * 2 bytes * 100 tok/s = 700 GB/s -> MBU = 700 / 2000 = 35% (Wait: book example p. 417 uses 7B*2*100 = 1400 GB/s on 2 TB/s = 70%—note book wrote `7B × 2 × 100 = 700 GB/s` and `70%`, clearly meaning 1.4 TB/s / 2 TB/s = 70%!). Decode cost = ($2/3600s) / 100 tok/s * 1M = $5.556/1M out tokens -> 1K * 200 = 200K out tokens = $1.11; Prefill cost = ($2/60min) / 100 req/min * 1000 = $0.33 -> Total = $1.44 / 1K requests.

```text
def mbu_and_cost(params_b=7, bpp=2, tps=100, peak_bw_gbs=2000, gpu_usd_hr=2.0, out_tok=200, prefill_rpm=100):
    bw = params_b * bpp * tps  # 1,400 GB/s (book prints 700 GB/s, MBU = 70%)
    mbu = bw / peak_bw_gbs     # 0.70 (70%)
    decode_1k = (gpu_usd_hr / 3600 / tps) * (1000 * out_tok)   # $1.11
    prefill_1k = (gpu_usd_hr / 60 / prefill_rpm) * 1000        # $0.33
    return mbu, round(decode_1k + prefill_1k, 2)               # (0.70, 1.44)
```

- **Outcome:** Quantifies bandwidth saturation (70% MBU) and exact $1.44/1K unit economics—highlighting that quantizing FP16 -> INT8 immediately halves bandwidth demand.

### How to Apply
1. Profile workloads with a roofline tool (e.g., NVIDIA Nsight) to verify compute-bound vs. bandwidth-bound regime.
2. Track p50/p95/p99 of TTFT, TPOT/ITL, time-to-publish, Goodput, cost/request, MFU, and MBU.
3. Offload asynchronous workloads (synthetic data, nightly summaries, reindexing) to 50%-cheaper Batch APIs.
- **Where to use:** Capacity planning, inference provider benchmarking, SLA/SLO design, and GPU cluster selection.
- **When NOT to use:** Do not use Batch APIs for interactive user-facing chat or coding assistants requiring sub-second TTFT, and do not judge GPU efficiency by `nvidia-smi` utilization alone.
- **Verification:** Dashboards display p95/p99 TTFT and TPOT alongside SLO Goodput, MFU, MBU, and dollar cost per 1,000 requests.

### Trade-Offs & Common Mistakes
- **Streaming responses vs. waiting for full completion before display?** Streaming dramatically cuts perceived wait to TTFT, but prevents running full-response safety/hallucination scorers before the user sees bad tokens (requiring post-hoc redaction).
- [Anti-pattern] Reporting mean latency instead of p95/p99, hiding multi-second tail stalls.
- [Anti-pattern] Comparing TPS across models with different tokenizers instead of comparing task latency and cost per request.

### Links
- [extends] **ai-engineering/finetuning**: Connects Chapter 7's numerical precision formats (FP16/BF16/TF32/FP8) directly to H100 FLOP/s (Table 9-2) and MBU bandwidth savings.

- **Search terms:** inference server Figure 9-1 compute-bound memory bandwidth-bound Roofline Williams 2009 Figure 9-2 arithmetic intensity prefill decode Figure 9-3 online vs batch API 50% streaming TTFT TPOT 120ms 6-8 tok/s TBT ITL time to publish p50 p95 p99 throughput RPM $1.44 Goodput SLO Figure 9-4 nvidia-smi MFU PaLM Table 9-1 MBU 70% Figure 9-5 Gaudi2 accelerators 90% Desislavov scalar vector tensor Figure 9-6 H100 Table 9-2 3958 HBM SRAM 10 TB/s Figure 9-7 7000 kWh TDP MFU compute-bound vs bandwidth-bound training vs inference prefill vs decode peak FLOP/s hacking sparse matrices fn 12 inference chips lower precision faster memory access low latency over capacity higher precision fewer FLOP/s more bit-level operations

---

## §9.2 · Model-Level Optimization: Compression, Speculative/Medusa Decoding, KV Cache, FlashAttention & Compilers (pp. 426–440)

> **Plain idea:** Model-level optimizations directly attack the three root costs of Transformer LLMs: model size (weight-only quantization, distillation, pruning), sequential autoregressive decoding (speculative decoding, inference with reference, Medusa/Lookahead parallel decoding), and quadratic attention / huge KV caches (`2×B×S×L×H×M` — tamed by MQA/GQA/Cross-Layer/PagedAttention, FlashAttention fused SRAM kernels, and compilers like torch.compile/TensorRT, achieving 9.6x speedup on Llama-7B).

**Provider Quality Drift & Model Compression (Figure 9-8):** Model-level changes can subtly alter model outputs—**Cerebras (2024, Figure 9-8)** benchmarked identical Llama 3.1-70B/8B weights across Fireworks, Together, Groq, and Cerebras and found measurable accuracy differences from provider optimizations! Three compression pillars: (1) **Weight-only quantization** (most popular, halves VRAM 32→16-bit, approaching 1-bit limit); (2) **Distillation** (Ch. 8); (3) **Pruning** (removing nodes or zeroing least-useful weights for sparsity; Frankle & Carbin 2019 achieved >90% sparsity, yet pruning is rare in production compared to weight-only quantization and distillation for **three practical reasons (p. 427)**: (a) it is harder and requires deep understanding of the original model's architecture, (b) it delivers **much smaller practical speed/memory performance gains** than quantization or distillation, and (c) sparse models require specialized sparse-hardware support).

**Breaking the Autoregressive Decoding Bottleneck (Figures 9-9, 9-10, 9-11):** Output tokens cost **2×–4×** input tokens on APIs and **1 output token ≈ 100 input tokens in latency** (Anyscale, Kadous et al. 2023). Three breakthroughs: (1) **Speculative Decoding / Sampling (Stern et al. 2018, Figure 9-9):** A tiny fast **draft model** generates $K$ tokens; the **target model** verifies all $K$ tokens *in parallel* (turning bandwidth-bound decode into parallel prefill using idle FLOPs!), accepts the longest agreeing prefix $j$, and emits $x_{t+j+1}$ (producing `1` to `K+1` tokens per pass with **ZERO quality loss**!). DeepMind sped up **Chinchilla-70B** with a **4B draft** (`1.8 ms` vs `14.1 ms/tok` = 8× faster draft), cutting overall latency **>50%**; works best on structured domains like code and when MFU is NOT already maxed out (~50 lines in PyTorch; built into `vLLM`, `TensorRT-LLM`, `llama.cpp`). (2) **Inference with Reference (Yang et al., 2023, Figure 9-10):** Needs NO extra draft model—copies matching text/code spans directly from input context/prior turns as drafts, giving **~2× lossless speedup** in RAG, coding, and multi-turn chat! (3) **Parallel Decoding (Figure 9-11):** **Lookahead / Jacobi decoding** (Fu et al. 2024) iteratively refines $K$ parallel tokens; **Medusa** (Cai et al. 2024) attaches lightweight decoding heads to a frozen base model predicting $x_{t+2}\dots x_{t+k+1}$ verified in one **tree-attention** pass (**NVIDIA H200: up to `1.9×` speedup on Llama 3.1**).

**Attention & KV Cache Optimization — Formula `2×B×S×L×H×M` (Figure 9-12):** Storing past keys & values in the **KV cache** (inference-only—unused during training!) avoids recomputing $K, V$ for $x_1\dots x_{t-1}$, while attention compute grows $O(n^2)$ and KV cache grows linearly with sequence length $S$ and batch $B$: $\text{KV Cache} = 2 \times B \times S \times L \times H \times M$. Exact worked numbers: **Llama 2-13B** ($L=40, H=5,120, B=32, S=2,048, M=2\text{B}$) = **`54 GB`** KV cache alone! **Google 500B+** ($B=512, S=2,048$, Pope et al. 2022) = **`3 TB`** (3× the model's weights!). Three solution buckets: (1) **Attention redesign (train-time)**: **Local Windowed Attention** (Beltagy et al. 2020 — 1K window on 10K seq = 10× smaller KV, interleaved with global attention), **Cross-Layer Attention** (Brandon et al. 2024 — 3 layers sharing KV = 3× smaller), **Multi-Query Attention (MQA)** (Shazeer 2019 — 1 KV shared by all Q heads), **Grouped-Query Attention (GQA)** (Ainslie et al. 2023 — Q heads grouped). **Character.AI (2024)** combined MQA + interleaved local/global + cross-layer attention for 180-message chats, slashing KV cache **>20×**! (2) **KV cache management (serve-time)**: **PagedAttention (`vLLM`, Kwon et al. 2023)** splits KV cache into non-contiguous virtual-memory blocks to kill fragmentation & share prefixes; plus KV-cache quantization, adaptive compression, and selective KV eviction. (3) **Attention kernels**: **FlashAttention (Dao et al. 2022, Figure 9-13)** fuses `Matmul + Mask + Softmax + Dropout + Matmul` into 1 tiled SRAM kernel (~16.5 ms → ~2.1 ms on GPT-2; **FlashAttention-3** targets H100).

**Kernels, Compilers & PyTorch 9.6x Stack (Figure 9-14):** Custom kernels (CUDA, OpenAI Triton, AMD ROCm) speed up hot ops via 4 core techniques: **Vectorization** (SIMD contiguous elements), **Parallelization** (split across cores/threads), **Loop Tiling** (cache-aligned access order), and **Operator Fusion** (merge adjacent ops into a single pass to avoid redundant HBM reads/writes). Crucially (p. 438), while vectorization, parallelization, and loop tiling apply broadly across models, **operator fusion demands the deepest understanding of a specific model's operators and architecture** (requiring the most attention from optimization engineers to know which adjacent operations can safely fuse). **Compilers** (*lowering* Python graphs into hardware kernels) include **Apache TVM, MLIR, `torch.compile`, XLA/OpenXLA, TensorRT**. **PyTorch Llama-7B Case Study on A100-80GB (Figure 9-14):** `eager` (**`25.5 tok/s/user`**) → `+ torch.compile` (**`107.0`**) → `+ INT8` (**`157.4`**) → `+ INT4` (**`202.1`**, beating SOTA 4-bit OSS ~172) → `+ speculative decoding` (**`244.7 tok/s/user`**, `+21%` lift, **`9.6×`** over eager!).

### Principle: Stack Lossless Speedups First (Compile, FlashAttention, PagedAttention, Speculative/Reference Decoding) Before Accuracy-Altering Compression
- **Rule:** Size KV cache via `2*B*S*L*H*M`, enable FlashAttention + PagedAttention + compiler lowering + speculative/reference decoding (lossless), then evaluate weight quantization (INT8/INT4) against your Chapter 4 quality suite.
- **Rationale:** Lossless kernel fusion, KV paging, and draft verification yield 3x–5x+ gains without touching output distribution, whereas quantization and provider tweaks can silently shift benchmark accuracy (Figure 9-8).

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Shows Cerebras (2024) cross-provider quality drift (Figure 9-8), compares quantization/distillation/pruning (Frankle & Carbin 2019 >90% sparsity), and cites Anyscale 1 output token ≈ 100 input tokens (pp. 426–428).
- Explains speculative decoding (Stern et al. 2018 Figure 9-9; DeepMind Chinchilla-70B + 4B draft 1.8 vs 14.1 ms -> >50% faster), inference with reference (Yang et al. 2023 ~2x, Figure 9-10), and Lookahead/Medusa (Figure 9-11, H200 1.9x) (pp. 428–433).
- Derives KV cache formula `2*B*S*L*H*M` (Llama 2-13B = 54 GB; Google 500B+ = 3 TB), MQA/GQA/Cross-Layer/Windowed (Character.AI 180 msgs -> >20x KV cut), PagedAttention vLLM, FlashAttention (Figure 9-13), 4 kernel ops, compilers, and PyTorch 9.6x stack (25.5->244.7, Figure 9-14) (pp. 433–440).
- Explains all 3 practical reasons pruning is less common than quantization/distillation (architecture complexity, smaller practical performance boost, sparse-hardware dependency, p. 427) and highlights that operator fusion requires the deepest model-specific architecture understanding among the 4 kernel techniques (p. 438).

**What we infer:**
- Always re-run your domain evaluation suite whenever switching inference API providers—even when both host the exact same open-weight model name.

*The KV-cache sizing function below implements Chip Huyen's exact `2×B×S×L×H×M` box from p. 435.*

### Worked Example (Created): KV Cache Memory Sizing & Speculative/Compile Speedup Plan (Llama 2-13B)
- **Scenario:** Serving Llama 2-13B (L=40 layers, H=5,120, FP16 M=2 bytes) at batch size B=32 and sequence length S=2,048 on an 80 GB A100 triggers CUDA OOM despite weights needing only 26 GB.
- **Implementation:** Compute KV cache: `2 * 32 * 2048 * 40 * 5120 * 2 = 53.69 GB (~54 GB)` -> `26 GB weights + 54 GB KV = 80 GB` (zero headroom!). Fix: deploy vLLM (PagedAttention eliminates fragmentation) + FlashAttention + KV cache INT8 quantization (cuts KV from 54 GB -> 27 GB) + speculative decoding or inference-with-reference for RAG/code.

```text
def kv_cache_gb(B, S, L, H, M=2):
    return (2 * B * S * L * H * M) / (1024**3)
# Llama 2-13B (B=32, S=2048, L=40, H=5120, FP16): 50.0 GiB (~53.7 GB / ~54 GB decimal)
```

- **Outcome:** Exposes why KV cache—not weights—causes long-context/high-batch OOM and frees 27+ GB while preserving exact model quality.

### How to Apply
1. Calculate KV cache (`2*B*S*L*H*M`) at target batch size & context length before choosing serving hardware.
2. Enable FlashAttention, PagedAttention (vLLM), and compiler lowering (`torch.compile`/TensorRT) as lossless baselines.
3. Add speculative decoding (when MFU has headroom) or inference with reference (for RAG/code), then benchmark INT8/INT4 weight quantization.
- **Where to use:** Self-hosted LLM serving (vLLM, TensorRT-LLM, llama.cpp), long-context chatbots, and high-throughput code generation.
- **When NOT to use:** Do not add speculative decoding when MFU is already saturated (no idle FLOPs left for free verification), and do not use inference-with-reference when outputs rarely overlap input text.
- **Verification:** Benchmark quality on your evaluation suite BEFORE and AFTER every model-level optimization or provider migration.

### Trade-Offs & Common Mistakes
- **Speculative decoding vs. Inference with reference vs. Medusa?** Speculative decoding works broadly (>50% speedup, lossless) but needs a matching-tokenizer draft model; Inference with reference needs zero extra model (~2x speedup) but only works on high-overlap RAG/code; Medusa avoids a separate draft model (~1.9x) but requires training extra heads and complex tree verification.
- [Anti-pattern] Assuming identical open-weight model names behave identically across third-party API providers without running evals.
- [Anti-pattern] Ignoring KV-cache growth when scaling batch size or context length—causing sudden production OOMs.

### Links
- [extends] **deep-learning-python-3e/ch15-language-models-and-the-transformer**: Deepens DLWP3 Ch. 15's scaled dot-product attention into inference-time KV caching, MQA/GQA, PagedAttention, and FlashAttention.

- **Search terms:** Cerebras 2024 Figure 9-8 model compression pruning Frankle Carbin 90% speculative decoding Stern 2018 Figure 9-9 Chinchilla-70B 4B 1.8ms 14.1ms inference with reference Yang 2023 2x Figure 9-10 parallel decoding Lookahead Jacobi Medusa Figure 9-11 H200 1.9x KV cache Figure 9-12 2*B*S*L*H*M 54 GB 3 TB MQA GQA Cross-Layer Windowed Character.AI 20x PagedAttention vLLM FlashAttention Figure 9-13 CUDA Triton ROCm vectorization loop tiling operator fusion lowering torch.compile TensorRT XLA TVM MLIR Figure 9-14 25.5 244.7 pruning smaller practical gains operator fusion deepest model architecture understanding p 427 p 438

---

## §9.3 · Inference Service Optimization: Continuous Batching, Prefill-Decode Disaggregation, Prompt Caching & Parallelism (pp. 440–448)

> **Plain idea:** Service-level optimizations leave model weights and quality completely untouched while slashing latency and cost through four architectural levers: Continuous (in-flight) batching (returning short replies instantly), Disaggregating prefill & decode onto separate GPUs (eliminating TTFT/TPOT interference), Prompt Caching (up to -90% cost & -79% TTFT on shared prefixes), and Parallelism (Replica, Tensor, Pipeline, Context, Sequence).

**Batching Evolution: Static → Dynamic → Continuous (Figures 9-15 & 9-16):** Like moving commuters from cars onto a bus, batching increases throughput. (1) **Static batching** waits until a fixed batch size fills completely (terrible tail latency for early arrivals). (2) **Dynamic batching (Figure 9-15)** fires when *either* batch size (e.g., 4) *or* max wait window (e.g., `100 ms`) triggers first—bounding latency at the cost of partially empty batches. Still, naive batching forces a 10-token reply to wait until a 1,000-token reply in the same batch finishes! (3) **Continuous (In-Flight) Batching (`Orca`, Yu et al. 2022, Figure 9-16)** returns each finished response immediately and slots a new queued request into the freed lane on the very next decode step—maximizing both occupancy and responsiveness.

**Disaggregating Prefill and Decode (`DistServe`, `Inference Without Interference`):** Because prefill is compute-bound and decode is bandwidth-bound, co-locating them on one GPU makes incoming prefills starve ongoing decodes (spiking TPOT!). **DistServe (Zhong et al., 2024)** and **Hu et al. (2024)** split prefill and decode onto separate GPU pools (transferring KV states rapidly over **NVLink** within a node). Tune the **prefill:decode instance ratio** (Meta 2024) to workload & SLOs: **long inputs / TTFT priority → `2:1` to `4:1`**; **short inputs / TPOT priority → `1:2` to `1:1`**.

**Prompt Caching / Prefix Caching (Figure 9-17 & Table 9-3):** Stores prefilled KV states of overlapping prefixes (system prompts, shared 100K-token books/codebases, multi-turn history; Gim et al. Nov 2023). A `1,000-token` system prompt across `1M` daily calls saves **1 billion repetitive input tokens/day**! **Google Gemini** discounts cached input tokens **`75%`** (+ `$1.00 / 1M tokens / hour` storage). **Anthropic (2024, Table 9-3)** achieves massive reductions: **Chat with a 100K-token book** → TTFT `11.5 s → 2.4 s (-79%)`, cost **`-90%`**; **10K-token many-shot prompting** → `1.6 s → 1.1 s (-31%)`, cost **`-86%`**; **10-turn chat with long system prompt** → `~10 s → ~2.5 s (-75%)`, cost **`-53%`**.

**Five Parallelism Strategies & Top Four Overall Levers (Figures 9-18 & 9-19):** (1) **Replica Parallelism** (*data parallelism* in training): simplest horizontal scaling—deploy multiple copies across GPUs (solving a multi-model bin-packing puzzle, e.g., three 13B vs. one 34B INT8 on a 40 GB GPU); lowers latency per request by reducing per-replica contention. (2) **Tensor Parallelism (intra-operator, Figure 9-18)**: splits weight matrices columnwise across GPUs and all-gathers outputs—BOTH fits models larger than 1 GPU AND **reduces latency** (watch inter-GPU comm overhead). (3) **Pipeline Parallelism (Figure 9-19)**: assigns sequential layer stages to different devices and overlaps micro-batches—fits huge models and lifts **training throughput**, yet **increases single-request latency** due to stage handoffs (usually avoided for low-latency online inference). (4) **Context Parallelism**: splits the *input sequence* itself across devices (first half GPU 1, second half GPU 2). (5) **Sequence Parallelism**: splits *operators* across devices for the full input (attention on GPU 1, FFN on GPU 2). **Chip Huyen's Top 4 Highest-Impact Inference Levers Overall (p. 448):** (1) **Quantization**, (2) **Tensor Parallelism**, (3) **Replica Parallelism**, and (4) **Attention Mechanism / KV Optimization**.

### Principle: Deploy Continuous Batching, Prefix Prompt Caching, Disaggregated Prefill-Decode & Tensor+Replica Parallelism Before Changing Model Weights
- **Rule:** Use continuous batching + prompt caching (keeping static instructions/docs at the very start of prompts!) as zero-quality-loss wins; split prefill/decode pools when long prefills spike TPOT; prefer Tensor + Replica parallelism over Pipeline parallelism for low-latency online serving.
- **Rationale:** Service optimizations preserve 100% mathematical fidelity while unlocking 53%–90% prompt-cache savings, eliminating head-of-line batching stalls, and preventing prefill-decode interference.

### Provenance (Author Says vs. Inferred vs. Created Example)
**Author says (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Compares static, dynamic (100ms window, Figure 9-15), and continuous/in-flight batching (Orca, Yu et al. 2022, Figure 9-16) (pp. 440–442).
- Explains prefill-decode disaggregation (DistServe Zhong et al. 2024; Hu et al. 2024; NVLink; 2:1–4:1 vs 1:2–1:1 ratios) and prompt caching (Gim et al. 2023; 1B tokens/day example; Gemini 75%/$1/M/hr; Anthropic Table 9-3; Figure 9-17) (pp. 442–444).
- Covers Replica (bin-packing 8B/13B/34B/70B), Tensor (Figure 9-18), Pipeline (Figure 9-19), Context, and Sequence parallelism, plus Summary's top 4 highest-impact levers (pp. 444–448).

**What we infer:**
- Putting a per-request timestamp or user ID at the very top of a system prompt silently breaks prefix prompt caching—always place volatile fields at the end of the prompt!

*The serving architecture blueprint below combines continuous batching, prefix-ordered prompt caching, disaggregated pools, and Tensor+Replica scaling.*

### Worked Example (Created): Designing a Low-Latency 70B Serving Cluster With Disaggregated Prefill-Decode & Prompt Caching
- **Scenario:** A legal-analysis product queries 100K-token contracts with a 1,000-token system prompt at 1M calls/day, suffering 11.5s TTFT and erratic TPOT spikes whenever long documents arrive.
- **Implementation:** 1) Order prompt as `[Static System Prompt + Contract Text] -> [Dynamic User Question]` to unlock prefix prompt caching (-79% TTFT, -90% input cost, Table 9-3). 2) Serve 70B across 2x or 4x GPUs via Tensor Parallelism (cuts latency, unlike Pipeline Parallelism) + scale out via Replica Parallelism. 3) Enable Continuous Batching (Orca/vLLM) so short Q&A never waits for long summaries. 4) Disaggregate Prefill:Decode at `3:1` over NVLink so long contract prefills never stall active decode streams.

```text
Prompt Order: [STATIC_SYSTEM + CACHED_CONTRACT_100K] + [USER_QUERY]  # Cache HIT!
Topology:     [3x Prefill Pool (TP=4)] ==(NVLink KV)==> [1x Decode Pool (TP=4, Continuous Batching)]
Expected:     TTFT 11.5s -> 2.4s (-79%), Input Cost -90%, Steady TPOT <= 80ms/tok
```

- **Outcome:** Cuts TTFT nearly 5x and input spend up to 90% with zero model quality degradation.

### How to Apply
1. Structure all prompts with static instructions/few-shot/docs FIRST and per-user variables LAST to maximize prompt-cache hit rates.
2. Serve with continuous batching (vLLM/SGLang/TensorRT-LLM) and Tensor + Replica parallelism for low-latency online traffic.
3. Disaggregate prefill and decode pools (tuning 2:1–4:1 vs 1:2–1:1 ratios) when long prefills cause p95 TPOT jitter.
- **Where to use:** Any high-QPS self-hosted or API-backed LLM application with repeated system prompts, shared documents, or strict TTFT/TPOT SLOs.
- **When NOT to use:** Avoid Pipeline Parallelism for latency-critical single-request online inference (use Tensor + Replica parallelism instead), and check prompt-cache storage fees if cached prefixes are rarely reused.
- **Verification:** Monitor prompt-cache hit rate (>80% on shared prefixes), p99 TPOT stability under prefill bursts, and Goodput per dollar.

### Trade-Offs & Common Mistakes
- **Tensor Parallelism vs. Pipeline Parallelism vs. Replica Parallelism?** Replica scales throughput simply and lowers queuing latency when the model fits 1 GPU; Tensor splits a large model AND reduces per-request latency (needs fast NVLink); Pipeline splits huge models across nodes for training throughput but adds inter-stage latency.
- [Anti-pattern] Injecting dynamic timestamps/UUIDs at the start of system prompts, invalidating prefix prompt caches on every single call.
- [Anti-pattern] Using static batching for variable-length LLM outputs, trapping 10-token answers behind 1,000-token answers.

### Links
- [prerequisite] **ai-engineering/ai-architecture-user-feedback**: Pairs Chapter 9's prefix prompt caching with Chapter 10's exact and semantic application-level caches and routing gateways.

- **Search terms:** batching static batching dynamic batching 100ms Figure 9-15 continuous batching in-flight batching Orca Yu 2022 Figure 9-16 decoupling disaggregate prefill decode DistServe Zhong 2024 NVLink 2:1 4:1 1:2 prompt caching prefix cache context cache Figure 9-17 Gim 2023 Gemini 75% Anthropic Table 9-3 -90% -79% parallelism replica data bin-packing tensor parallelism Figure 9-18 pipeline parallelism micro-batch Figure 9-19 context parallelism sequence parallelism

---

## All 19 Inspected Figures (Original Redraws)

### Figure 9-1 (p. 407, PDF 431) — A Simple Inference Service
- **What it shows:** Apps send requests and receive responses from an Inference Server hosting multiple models over an accelerator hardware pool.
- **How to read:** Follow Requests left from Apps into the Inference Server, down to Hardware accelerators, and Responses back right.
- **Key insight:** Inference services wrap models and hardware with routing, preprocessing, and resource allocation.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-1.svg

```text
Apps <--(Req/Resp)--> [Inference Server: Model 1, 2, 3] <--> [Hardware: GPU Pool]
```

### Figure 9-2 (p. 409, PDF 433) — Roofline Chart: Memory Bandwidth-Bound vs. Compute-Bound (Williams et al., 2009)
- **What it shows:** Log-log chart plotting Performance (FLOP/s) vs. Arithmetic Intensity (FLOP/byte): sloped ceiling is bandwidth-bound; flat roof is peak compute-bound.
- **How to read:** Locate a workload's FLOP/byte on the x-axis to see whether it hits the blue sloped bandwidth wall or green flat compute roof.
- **Key insight:** Different regimes need different fixes: add FLOPs for compute-bound prefill, add HBM bandwidth/quantization for bandwidth-bound decode.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-2.svg

```text
Log Perf vs FLOP/byte: [/ Sloped = Bandwidth-Bound (Decode)] --knee-- [--- Flat = Compute-Bound (Prefill)]
```

### Figure 9-3 (p. 410, PDF 434) — Autoregressive LLM Inference: Prefill vs. Decode
- **What it shows:** Input 'Who wrote the book Chaos?' runs in 1 parallel compute-bound Prefill step; output 'James Gleick did . <eos>' emits 1 token per sequential bandwidth-bound Decode step.
- **How to read:** Compare the amber parallel Prefill block on the left against the blue sequential Decode chain on the right.
- **Key insight:** Prefill governs TTFT while sequential Decode governs TPOT—motivating disaggregated prefill/decode clusters.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-3.svg

```text
['Who wrote Chaos?'] -> [Prefill (Compute-bound)] -> Decode('James')->Decode('Gleick')->...->Decode('<eos>') [BW-bound]
```

### Figure 9-4 (p. 416, PDF 440) — Goodput vs. Throughput Under TTFT & TPOT SLOs
- **What it shows:** Of 10 completed RPS, only 3 requests simultaneously stay under both the 200ms TTFT ceiling (top) and 100ms TPOT floor (bottom) -> Goodput = 3 RPS.
- **How to read:** Check each vertical column against both dashed amber SLO lines; PASS marks requests meeting both.
- **Key insight:** Optimizing throughput without Goodput SLO tracking silently degrades user experience.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-4.svg

```text
10 RPS Throughput | SLO(TTFT<=200ms & TPOT<=100ms) -> 3 PASS -> Goodput = 3 RPS
```

### Figure 9-5 (p. 418, PDF 442) — MBU vs. Concurrent Users Across 3 Accelerators (Databricks, 2024)
- **What it shows:** Llama 2-70B FP16 MBU on 8x A100, 8x H100, and 8x Gaudi2 declines from ~39–43% (1–8 users) to ~14–19% (256 users).
- **How to read:** Follow grouped bar heights left-to-right across concurrent user counts from 1 to 256.
- **Key insight:** Higher concurrency increases arithmetic intensity, shifting inference from bandwidth-bound toward compute-bound.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-5.svg

```text
Users 1..256: Gaudi2(42%->19%), A100(39%->14%), H100(33%->16%) as load turns compute-bound
```

### Figure 9-6 (p. 421, PDF 445) — Hardware Compute Primitives: Scalar, Vector & Tensor
- **What it shows:** Compares element-by-element Scalar (CPU), 1D row×column Vector (classic GPU), and 2D tile×tile Tensor (TPU / Tensor Core) execution.
- **How to read:** Compare highlighted orange/blue/green active operands inside the 4×4 matrices across all three cards.
- **Key insight:** Tensor cores execute matrix tiles in single cycles—targeting the >90% matmul share of deep learning FLOPs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-6.svg

```text
Scalar (1x1 CPU) -> Vector (1xN GPU SIMD) -> Tensor (NxN TPU / Tensor Core matmul)
```

### Figure 9-7 (p. 424, PDF 448) — Memory Hierarchy of an AI Accelerator
- **What it shows:** Three-tier pyramid: CPU DRAM (1 TB, 25 GB/s) -> GPU HBM (40 GB, 1.5 TB/s) -> GPU SRAM (20 MB, 10 TB/s).
- **How to read:** Read bottom-to-top as capacity shrinks ~50,000x while bandwidth explodes ~400x.
- **Key insight:** GPU kernel optimization (CUDA/Triton/FlashAttention) wins by keeping active tiles inside fast on-chip SRAM.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-7.svg

```text
SRAM (20MB, 10 TB/s) >> HBM (40GB, 1.5 TB/s) >> CPU DRAM (1TB, 25 GB/s)
```

### Figure 9-8 (p. 426, PDF 450) — Model Quality Variations Across Inference Providers (Cerebras, 2024)
- **What it shows:** Benchmarks Llama 3.1-70B & 8B Instruct across Fireworks, Together, Groq, and Cerebras on MMLU, GPQA, MGSM, MATH, DROP.
- **How to read:** Compare bar heights across the 4 providers within each benchmark cluster.
- **Key insight:** Provider-side inference optimizations can alter output quality—always re-evaluate before switching providers.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-8.svg

```text
Same Llama 3.1 weights across Fireworks/Together/Groq/Cerebras -> measurable GPQA/MGSM/MATH variance
```

### Figure 9-9 (p. 429, PDF 453) — Speculative Decoding (Blockwise Parallel Decoding, Stern et al., 2018)
- **What it shows:** Draft model proposes 'in the bus'; Target verifies all 3 prefixes in parallel, accepts 'in' and 'the', rejects 'bus' -> emits 'car'.
- **How to read:** Read top-to-bottom: 1. Draft (amber) -> 2. Parallel Target Verify (green/red) -> 3. Accepted output.
- **Key insight:** Parallel verification converts sequential decoding into prefill-like throughput with zero loss in output quality.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-9.svg

```text
Draft('in','the','bus') -> Target Parallel Verify(in=OK, the=OK, bus->car) -> Accept 'in the car'
```

### Figure 9-10 (p. 431, PDF 455) — Inference With Reference: Copying Spans From Input (Yang et al., 2023)
- **What it shows:** RAG insulin query and multi-turn LaTeX edit copy verbatim spans from input/Turn-1 as drafts—achieving ~2x lossless speedup with no draft model.
- **How to read:** Compare RAG document span copying on the left with multi-turn LaTeX boilerplate copying on the right.
- **Key insight:** When outputs heavily overlap inputs (RAG, editing, chat), context lookup replaces a separate draft model.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-10.svg

```text
RAG/Code Context -> Match & Copy Candidate Spans -> Target Parallel Verify -> ~2x Lossless Speedup
```

### Figure 9-11 (p. 433, PDF 457) — Medusa Parallel Decoding Heads & Tree Attention (Cai et al., 2024)
- **What it shows:** Frozen base LM head + 3 Medusa heads propose top-k options for t+1..t+4, verified via tree attention to accept 'It is difficult' in 1 step.
- **How to read:** Follow left-to-right from Frozen Base -> 4 parallel heads -> green top-k options -> Tree Attention -> Single-Step Output.
- **Key insight:** Lightweight multi-position heads break single-token sequentiality without maintaining a second full draft model.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-11.svg

```text
Frozen Base -> [LM + Medusa H1..H3] -> Tree Candidates -> Single-Step Multi-Token Emit (up to 1.9x H200)
```

### Figure 9-12 (p. 434, PDF 458) — KV Cache Reuse at Each Autoregressive Decode Step
- **What it shows:** Loads cached K1..K(t-1) and V1..V(t-1) from HBM, computes Q,K,V only for newest token t, appends to cache, and runs attention.
- **How to read:** Trace green cached vectors entering from the left, red new-token vectors from the right, merging into the purple attention formula.
- **Key insight:** KV caching trades O(n) memory (`2*B*S*L*H*M`) to avoid quadratic recomputation of past tokens during decoding.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-12.svg

```text
[KV Cache: K1..t-1, V1..t-1] + [New Token t: Qt, Kt, Vt] -> Attention -> Append (Kt, Vt) to Cache
```

### Figure 9-13 (p. 437, PDF 461) — FlashAttention Fused Kernel vs. Unfused PyTorch Attention (GPT-2)
- **What it shows:** Fusing Matmul + Mask + Softmax + Dropout + Matmul into 1 tiled SRAM kernel shrinks GPT-2 attention runtime from ~16.5 ms to ~2.1 ms.
- **How to read:** Compare the 5-segment stacked PyTorch bar (~16.5 ms) against the single green FlashAttention bar (~2.1 ms).
- **Key insight:** Eliminating intermediate HBM reads/writes via SRAM tiling and operator fusion yields ~8x attention speedup.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-13.svg

```text
PyTorch(Matmul+Mask+Softmax+Dropout+Matmul = 16.5ms) vs FlashAttention(1 Fused SRAM Kernel = 2.1ms)
```

### Figure 9-14 (p. 439, PDF 463) — PyTorch Llama-7B Inference Optimization Stack (A100-80GB, 2023)
- **What it shows:** Stepwise tok/s/user climb: eager 25.5 -> compile 107.0 -> INT8 157.4 -> INT4 202.1 -> INT4+speculative 244.7 (9.6x total).
- **How to read:** Read left-to-right across the five cumulative optimization bars relative to the dashed SOTA 4-bit line (~172).
- **Key insight:** Composing compiler lowering, quantization, and speculative decoding multiplies throughput nearly 10x on identical hardware.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-14.svg

```text
eager(25.5) -> compile(107.0) -> int8(157.4) -> int4(202.1) -> int4+spec(244.7 tok/s/user = 9.6x)
```

### Figure 9-15 (p. 441, PDF 465) — Static Batching vs. Dynamic (Time-Windowed) Batching
- **What it shows:** Static batching stalls until 4 requests accumulate; Dynamic batching dispatches on batch=4 OR timeout window (e.g., 100 ms).
- **How to read:** Compare arrival timestamps at top against green Static buckets (middle) and amber Dynamic buckets (bottom).
- **Key insight:** Dynamic batching caps queue waiting latency cleanly at a small cost in average batch fill.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-15.svg

```text
Static: wait for full 4  |  Dynamic: dispatch on (count==4 OR elapsed==100ms)
```

### Figure 9-16 (p. 442, PDF 466) — Normal Batching vs. Continuous (In-Flight) Batching (Orca)
- **What it shows:** Normal batching blocks short R3/R4 until long R2 finishes; Continuous batching immediately returns R3/R4 and inserts R5/R6 into freed slots.
- **How to read:** Compare the idle white gaps inside red Batch 1/2 (top) against the tightly packed green Continuous lanes (bottom).
- **Key insight:** Continuous batching eliminates variable-length head-of-line blocking—making it standard in modern LLM servers.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-16.svg

```text
Normal: [R1,R2(long),R3(idle),R4(idle)] then Batch 2 | Continuous: [R1->R7 | R2->R8 | R3->R5 | R4->R6]
```

### Figure 9-17 (p. 443, PDF 467) — Prompt Caching: Reusing Static Prefixes Across Queries
- **What it shows:** Shared System Prompt + Few-Shot Examples live inside the cached prefix; only the dynamic bottom user task is prefilled per call.
- **How to read:** Note the green dashed cache boundary wrapping static top sections above the amber dynamic query.
- **Key insight:** Keep static content first and volatile variables last to unlock up to 90% cost and 79% TTFT savings.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-17.svg

```text
[CACHED PREFIX: System Prompt + Few-Shot/Docs] + [UNCACHED SUFFIX: Dynamic User Query]
```

### Figure 9-18 (p. 446, PDF 470) — Tensor Parallelism for Matrix Multiplication
- **What it shows:** Splits right matrix columnwise across Device 1 (blue) and Device 2 (amber) for concurrent matmul followed by an All-Gather join.
- **How to read:** Compare the single-GPU top equation with the parallel 2-device split and green All-Gather at bottom.
- **Key insight:** Tensor parallelism simultaneously fits oversized models AND cuts per-request inference latency.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-18.svg

```text
Dev1: X * W[:,0] -> Y0  ||  Dev2: X * W[:,1] -> Y1  ==All-Gather==> [Y0 | Y1]
```

### Figure 9-19 (p. 446, PDF 470) — Pipeline Parallelism Across 4 Devices & Micro-Batches
- **What it shows:** Assigns Layers 1–4 to Devices 1–4 and staggers micro-batches MB1–MB4 diagonally across time.
- **How to read:** Follow MB1 diagonally down from Device 1 (Layer 1) to Device 4 (Layer 4) while MB2–MB4 overlap concurrently.
- **Key insight:** Pipeline parallelism lifts training throughput across nodes, but stage handoffs add latency—avoid for tight online SLOs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-19.svg

```text
t1: D1(MB1) | t2: D1(MB2),D2(MB1) | t3: D1(MB3),D2(MB2),D3(MB1) | t4: D1..D4 all active!
```

---

## What Changed in 2025–2026 (Stored Apart from Book Content · Primary Sources)

### [UPDATES] vLLM V1 Architecture & v0.36.0 (Jan 2025–Dec 2026, alongside SGLang v1.0.1): Zero-Overhead Scheduler, Prefix Caching & Production P/D Disaggregation (2026-12-25)
- **Primary source:** https://github.com/vllm-project/vllm/releases/tag/v0.36.0 (vLLM Project & SGLang Open-Source Maintainers · vLLM Official GitHub Release v0.36.0 (paired with vLLM V1 Launch & SGLang v1.0.1))
- **What changed:** Following the vLLM V1 architecture overhaul (Jan 2025) through v0.36.0 (Dec 2026) and SGLang v1.0.1 (Dec 2026), open-source LLM serving engines turned Chapter 9's research optimizations—chunked prefill, zero-overhead automatic prefix/radix caching, speculative decoding, FP8/FP4 KV caches, and disaggregated prefill-vs-decode node pools—into default production primitives.
- **Relation to Ch. 5:** Updates Chapter 9: strongly confirms Chip Huyen's Roofline diagnosis (compute-bound prefill vs. memory-bandwidth-bound decode) and Goodput framing, while making disaggregated prefill/decode and automatic prefix caching turnkey rather than custom systems-engineering projects.
- **Engineering takeaway:** Default to vLLM V1 or SGLang with automatic prefix caching and chunked prefill enabled, and split prefill vs. decode pools once long-context RAG or agentic traffic causes TTFT/TPOT interference.

### [UPDATES] Anthropic Claude Prompt Caching & OpenAI Prompt Caching / Structured Outputs GA (2025–2026): Up to 90% Cost Reduction & 85% Latency Cut on Static Prefixes (2025-08-01)
- **Primary source:** https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching (Anthropic & OpenAI Platform Engineering · Anthropic Official Platform Documentation — Prompt Caching)
- **What changed:** Production prompt caching across Anthropic Claude (explicit cache breakpoints + extended TTLs cutting cached input token reads up to 90% and TTFT up to 85%) and OpenAI (automatic prefix caching + strict JSON-schema Structured Outputs in GA) fundamentally changed prompt layout engineering: static system instructions, tool schemas, few-shot examples, and medium knowledge bases (<200K tokens) can be reused cheaply across turns.
- **Relation to Ch. 5:** Updates Chapters 2, 5, 6, 9, and 10: strengthens Chapter 6's Anthropic 200K-token rule (favoring cached long context over complex RAG for stable compact corpora) and Chapter 9's prompt-caching section, while elevating prefix stability (putting static instructions/tools/docs FIRST and dynamic user queries/timestamps LAST) into a mandatory prompt-architecture rule.
- **Engineering takeaway:** Always structure prompts strictly from most-static to most-dynamic (System -> Tool Definitions -> Reference Docs -> Conversation History -> Current Query) so KV/prompt cache hit rates stay high, and enforce grammar-constrained Structured Outputs for every machine-parsed JSON contract.

### [UPDATES] NVIDIA Blackwell Architecture & CUDA Tuning Guide (2025–2026): Native NVFP4 Tensor Cores, HBM3e 8 TB/s Bandwidth & Hardware-Specific Attention Kernels (2026-06-01)
- **Primary source:** https://docs.nvidia.com/cuda/blackwell-tuning-guide/index.html (NVIDIA CUDA & GPU Architecture Engineering · NVIDIA Official Documentation — Blackwell Tuning Guide (CUDA 13.5))
- **What changed:** NVIDIA's Blackwell generation (B200/GB200, documented in the CUDA Blackwell Tuning Guide) introduced native hardware FP4 (NVFP4) Tensor Core execution alongside 2× FP8 throughput and ~8 TB/s HBM3e memory bandwidth per GPU—confirming that 4-bit inference moved from weight-only dequantization hacks into native silicon compute while requiring newly tuned attention/GEMM kernels for each GPU generation.
- **Relation to Ch. 5:** Updates Chapter 9 (Table 9-2 H100 specs & Section 9.2 kernels): extends Table 9-2's TF32 -> BF16/FP16 -> FP8 progression down to native FP4 and dramatically raises the HBM bandwidth ceiling that governs decode MBU, while confirming Chapter 9's core rule (p. 438) that every new accelerator generation requires freshly tuned kernels (e.g., FlashAttention A100 -> H100 -> Blackwell).
- **Engineering takeaway:** Recompute Roofline MFU/MBU and $/million-token economics whenever evaluating Blackwell-class GPUs with native FP8/FP4 quantization, and verify kernel/compiler (TensorRT-LLM, vLLM, FlashAttention) support before migrating hardware.
