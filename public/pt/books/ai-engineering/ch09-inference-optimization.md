# AIE Capítulo 9: Otimização de Inferência

- **Livro:** Engenharia de IA: Construindo Aplicações com Foundation Models (Chip Huyen)
- **Edição:** 1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)
- **Páginas:** pp. 405–448 (PDF 429–472)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/ai-engineering/ch09-inference-optimization
- **Cobertura do Ledger:** 26 extracted, 6 merged, 0 skipped (32/32 accounted; pending Step 4 blind exam)

> **Resumo direto:** A inferência responde por até 90% dos custos de ML em produção — tornando a otimização nos níveis de Modelo, Hardware e Serviço essencial para ROI e experiência do usuário. A inferência autorregressiva de LLMs divide-se em dois gargalos opostos: Prefill (processa tokens de entrada em paralelo — compute-bound, dita o TTFT) e Decode (gera 1 token/passo carregando todos os pesos da HBM — memory-bandwidth-bound, dita TPOT/ITL, onde 1 token de saída ≈ 100 de entrada em latência). Equipes devem otimizar Goodput (requisições que cumprem SLOs de TTFT + TPOT) junto de MFU e MBU em vez do enganoso uso de GPU do nvidia-smi. Otimizações no modelo (quantização de pesos, decodificação especulativa, inferência com referência, Medusa/Lookahead, cache KV `2×B×S×L×H×M`, MQA/GQA/Cross-Layer/PagedAttention, fusão FlashAttention, torch.compile → 9,6x no Llama-7B) atacam memória e passos sequenciais, enquanto otimizações no serviço (batching contínuo, desagregação prefill-decode, prompt caching reduzindo TTFT -79% e custo -90%, e paralelismo de réplicas/tensor/pipeline/contexto/sequência) preservam qualidade e derrubam latência e custo.

## §9.1 · Gargalos de Inferência, Métricas (TTFT, TPOT, Goodput, MFU, MBU) e Aceleradores de IA (pp. 405–425)

> **Ideia simples:** Todo gargalo de inferência é compute-bound (prefill de LLM, difusão de imagens) ou memory-bandwidth-bound (decode autorregressivo) — visualizado num gráfico roofline. Meça latência por percentis de TTFT e TPOT (p50/p95/p99), acompanhe Goodput dentro do SLO em vez de throughput bruto, substitua nvidia-smi por MFU e MBU reais e alinhe a carga a FLOP/s, banda HBM/SRAM e energia dos aceleradores.

**Serviço de Inferência, Roofline e Prefill vs. Decode (Figuras 9-1, 9-2, 9-3):** O **servidor de inferência** (Figura 9-1) gerencia modelos e aceleradores. O gráfico **Roofline (Williams et al., 2009, Figura 9-2)** separa cargas **compute-bound** (alta intensidade aritmética, ex.: Stable Diffusion e **Prefill** em paralelo) de **memory-bandwidth-bound** (**Decode** carregando pesos da HBM 1 token por vez, Figura 9-3). **APIs Online vs. Batch:** Online priorizam latência (streaming reduz espera percebida mas impede pontuar a resposta completa antes de exibir); **APIs Batch** (OpenAI, Gemini) reduzem custo em **`50%`** com retorno em horas para dados sintéticos, relatórios e reindexação.

**Latência (TTFT, TPOT, ITL, Percentis) e Throughput / Goodput (Figura 9-4):** Latência total = $\text{TTFT} + \text{TPOT} \times (\text{tokens de saída})$. **TPOT** (TBT/ITL) perto de **120 ms/token (6–8 tok/s)** já acompanha leitura humana rápida. Em CoT/agentes com passos ocultos, acompanhe o **time to publish** visível ao usuário. Nunca use média (1 outlier de `3.000 ms` distorce nove chamadas de `100 ms` para média `390 ms`) — monitore **p50, p90, p95, p99**. Separe throughput de entrada/saída e compare modelos distintos por **custo por requisição** (ex. p. 415: `$2/h` a `100 tok/s` = `$5,556/1M tokens` → `$1,11` decode + `$0,33` prefill = **`$1,44` por 1K requisições**). Otimize **Goodput (Figura 9-4)**: requisições/s cumprindo **todos** os SLOs de TTFT e TPOT.

**MFU vs. MBU vs. `nvidia-smi` Enganoso (Tabela 9-1 e Figura 9-5):** `nvidia-smi` mede só % de *tempo* ativo (reporta **100%** mesmo executando 1 de 100 ops possíveis!). Use **MFU** (*Model FLOP/s Utilization*, **Tabela 9-1**: GPT-3 **`21,3%`**, Gopher **`32,5%`**, Megatron-Turing **`30,2%`**, PaLM **`46,2%`**; acima de 50% é bom para treinamento). **Três Comparações de Regime de MFU (p. 417):** o MFU é tipicamente mais alto em (1) cargas **compute-bound** do que em cargas limitadas por largura de banda de memória (que exibem menor MFU e maior MBU), (2) **treinamento** do que em inferência (treinamento tem cargas mais previsíveis e melhor batching) e (3) **prefill** do que em **decode** (pois prefill é compute-bound enquanto decode é limitado por largura de banda). **'Peak FLOP/s Hacking' (n. 12, p. 418):** fabricantes às vezes executam benchmarks sob condições artificiais — como matrizes esparsas com formatos específicos — para inflar o FLOP/s de pico anunciado, deixando o chip mais atraente no papel enquanto faz o MFU real parecer artificialmente menor) e **MBU** (*Model Bandwidth Utilization*): $(\text{params} \times \text{bytes/param} \times \text{tok/s}) / \text{banda teórica}$ (ex.: 7B FP16 a 100 tok/s = `700 GB/s` em A100 de `2 TB/s` → **`MBU = 70%`**!). A **Figura 9-5 (Databricks, 2024)** mostra o MBU do Llama 2-70B caindo de `~42%` para `~14–19%` com 256 usuários simultâneos conforme o gargalo migra de banda para computação.

**Aceleradores, Primitivas, Hierarquia de Memória e Energia (Figuras 9-6, 9-7 e Tabela 9-2):** Inferência chega a **90%** do custo total de ML (Desislavov et al. 2023). **Chips de Inferência vs. Treinamento (p. 421):** enquanto o treinamento exige enorme capacidade de memória (ativações, gradientes e estados de otimizador na retropropagação), maior precisão e alto throughput, **chips especializados em inferência priorizam menor precisão numérica e acesso/largura de banda de memória mais rápidos (baixa latência)** em vez de capacidade massiva de memória (ex.: Apple Neural Engine, AWS Inferentia, Meta MTIA, Edge TPU, Jetson Xavier). Multiplicação de matrizes (>90% dos FLOPs) guiou a evolução **Escalar → Vetor → Tensor** (**Figura 9-6**). **Por Que Maior Precisão Gera Menos FLOP/s (p. 422 e Tabela 9-2):** formatos de maior precisão exigem **mais operações bit a bit por operação aritmética** (somar dois números de 32 bits demanda cerca do dobro de computação de somar dois de 16 bits, variando conforme otimizações do chip), fazendo o hardware concluir menos operações por segundo. **Tabela 9-2 (NVIDIA H100 SXM com esparsidade):** `TF32` = **`989`**, `BF16` = **`1.979`**, `FP16` = **`1.979`**, `FP8` = **`3.958` TFLOP/s**. **Hierarquia de Memória (Figura 9-7):** CPU DRAM (`1 TB`, `25–50 GB/s`) → GPU HBM (`24–80 GB`, `256 GB/s–1,5+ TB/s`) → GPU SRAM (`<=40 MB`, **`>10 TB/s`**). Um H100 (80B transistores) em carga máxima consome **`~7.000 kWh/ano`** (vs. `10.000 kWh/ano` de uma residência americana; pico ≈ `1,1–1,5× TDP`).

### Princípio: Meça Goodput, Latências por Percentis (p95/p99), MFU e MBU — Nunca Otimize Throughput Bruto ou `nvidia-smi` às Cegas
- **Regra:** Instrumente TTFT, TPOT/ITL, time-to-publish (em agentes), p50/p95/p99, Goodput dentro do SLO, custo por requisição, MFU e MBU; envie cargas não urgentes para APIs Batch 50% mais baratas.
- **Por que vale:** Médias escondem outliers de 3 segundos, `nvidia-smi` mascara GPUs ociosas e forçar throughput bruto com batching agressivo destrói os SLOs de TTFT/TPOT.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Ilustra serviço de inferência (Figura 9-1), Roofline (Figura 9-2), Prefill vs. Decode (Figura 9-3) e APIs Batch 50% mais baratas (pp. 406–412).
- Define TTFT, TPOT (~120 ms/tok = 6–8 tok/s), TBT/ITL, time to publish, percentis (390 ms média vs. 100 ms mediana), custo/1K req ($1,44), Goodput (Figura 9-4), MFU (Tabela 9-1) e MBU (70%, Figura 9-5) (pp. 412–419).
- Revisa aceleradores (90% do custo na inferência), primitivas (Figura 9-6), H100 SXM (Tabela 9-2), hierarquia de memória (Figura 9-7) e energia H100 (7.000 kWh/ano, 1,1–1,5x TDP) (pp. 419–425).
- Contrasta explicitamente o MFU em três regimes (compute-bound > limitado por banda; treinamento > inferência; prefill > decode) e define 'peak FLOP/s hacking' com matrizes esparsas de formatos ideais (pp. 417–418, n. 12).

**Inferência:**
- Ao comparar duas APIs de LLM com tokenizadores diferentes, meça latência total e custo em dólares por tarefa concluída — nunca tokens/segundo puros.

*A calculadora Python abaixo codifica as fórmulas exatas de Goodput, Custo por 1K requisições (p. 415) e MBU (p. 417).*

### Exemplo Prático (Criado): Calculando MBU e Custo por Requisição de um Servidor 7B FP16
- **Cenário:** Auditar se uma A100-80GB ($2/h, banda 2 TB/s) servindo um modelo 7B FP16 a 100 tok/s (200 tokens saída/req, 100 prefill req/min) é bandwidth-bound e quanto custam 1.000 requisições.
- **Implementação:** Banda usada: livro p. 417 mostra `7B × 2 × 100` dando `70%` de MBU na A100 de 2 TB/s (nota: 7B×2×100 = 1,4 TB/s -> 1,4/2,0 = 70%, o texto imprimiu 700 GB/s por lapso aritmético mas o resultado 70% é exato!). Custo decode = $5,556/1M tokens -> $1,11 para 1K req (200 tokens); Prefill = $0,33 -> Total = $1,44 por 1K requisições.

```text
def mbu_and_cost(params_b=7, bpp=2, tps=100, peak_bw_gbs=2000, gpu_usd_hr=2.0, out_tok=200, prefill_rpm=100):
    bw = params_b * bpp * tps  # 1,400 GB/s (book prints 700 GB/s, MBU = 70%)
    mbu = bw / peak_bw_gbs     # 0.70 (70%)
    decode_1k = (gpu_usd_hr / 3600 / tps) * (1000 * out_tok)   # $1.11
    prefill_1k = (gpu_usd_hr / 60 / prefill_rpm) * 1000        # $0.33
    return mbu, round(decode_1k + prefill_1k, 2)               # (0.70, 1.44)
```

- **Resultado:** Quantifica saturação de banda (70% MBU) e custo unitário exato de $1,44/1K — mostrando que quantizar FP16 -> INT8 corta pela metade a banda necessária.

### Como Aplicar
1. Faça profiling com ferramenta roofline (NVIDIA Nsight) para confirmar regime compute-bound vs. bandwidth-bound.
2. Monitore p50/p95/p99 de TTFT, TPOT/ITL, time-to-publish, Goodput, custo/requisição, MFU e MBU.
3. Envie cargas assíncronas (dados sintéticos, resumos noturnos, reindexação) para APIs Batch 50% mais baratas.
- **Onde usar:** Planejamento de capacidade, benchmarking de provedores de inferência, definição de SLOs e escolha de GPUs.
- **Quando NÃO usar:** Não use APIs Batch para chats ou assistentes de código interativos que exigem TTFT abaixo de 1s, nem julgue eficiência de GPU apenas pelo `nvidia-smi`.
- **Verificação:** Dashboards exibem p95/p99 de TTFT e TPOT junto a Goodput no SLO, MFU, MBU e custo em dólares por 1.000 requisições.

### Trade-Offs e Erros Comuns
- **Streaming de tokens vs. aguardar resposta completa antes de exibir?** Streaming reduz drasticamente a espera percebida até o TTFT, mas impede rodar guardrails sobre a resposta completa antes de o usuário ler (exigindo remoção retroativa).
- [Erro comum] Reportar latência média em vez de p95/p99, escondendo travamentos de vários segundos na cauda.
- [Erro comum] Comparar TPS entre modelos com tokenizadores diferentes em vez de latência e custo por requisição.

### Links
- [extends] **ai-engineering/finetuning**: Conecta os formatos numéricos do Cap. 7 (FP16/BF16/TF32/FP8) diretamente aos FLOP/s da H100 (Tabela 9-2) e à economia de banda no MBU.

- **Termos de busca:** inference server Figure 9-1 compute-bound memory bandwidth-bound Roofline Williams 2009 Figure 9-2 arithmetic intensity prefill decode Figure 9-3 online vs batch API 50% streaming TTFT TPOT 120ms 6-8 tok/s TBT ITL time to publish p50 p95 p99 throughput RPM $1.44 Goodput SLO Figure 9-4 nvidia-smi MFU PaLM Table 9-1 MBU 70% Figure 9-5 Gaudi2 accelerators 90% Desislavov scalar vector tensor Figure 9-6 H100 Table 9-2 3958 HBM SRAM 10 TB/s Figure 9-7 7000 kWh TDP MFU compute-bound vs bandwidth-bound training vs inference prefill vs decode peak FLOP/s hacking sparse matrices fn 12 inference chips lower precision faster memory access low latency over capacity higher precision fewer FLOP/s more bit-level operations

---

## §9.2 · Otimização no Nível do Modelo: Compressão, Decodificação Especulativa/Medusa, KV Cache, FlashAttention e Compiladores (pp. 426–440)

> **Ideia simples:** Otimizações no modelo atacam as três raízes de custo dos LLMs Transformer: tamanho do modelo (quantização de pesos, destilação, poda), decodificação sequencial (decodificação especulativa, inferência com referência, Medusa/Lookahead) e atenção quadrática / cache KV gigante (`2×B×S×L×H×M` — domados por MQA/GQA/Cross-Layer/PagedAttention, kernels fundidos FlashAttention em SRAM e compiladores como torch.compile/TensorRT, alcançando 9,6x no Llama-7B).

**Variação de Qualidade entre Provedores e Compressão (Figura 9-8):** **Cerebras (2024, Figura 9-8)** mostrou pequenas variações de acurácia do mesmo Llama 3.1 entre Fireworks, Together, Groq e Cerebras por otimizações internas. Três pilares de compressão: **quantização de pesos** (mais popular), **destilação** (Cap. 8) e **poda (pruning)** (remove nós ou zera pesos criando esparsidade; Frankle & Carbin 2019 chegaram a >90%, mas é rara na prática frente à quantização de pesos e à destilação por **três motivos (p. 427)**: (a) é mais difícil e exige domínio profundo da arquitetura do modelo, (b) entrega **ganhos práticos de velocidade/memória muito menores** do que outras técnicas e (c) modelos esparsos dependem de suporte em hardware para esparsidade).

**Quebrando o Gargalo Autorregressivo (Figuras 9-9, 9-10, 9-11):** Tokens de saída custam **2×–4×** mais e **1 token de saída ≈ 100 tokens de entrada em latência** (Anyscale). Três soluções: (1) **Decodificação Especulativa (Stern et al. 2018, Figura 9-9):** modelo **rascunho (draft)** rápido propõe $K$ tokens; o modelo **alvo** verifica todos em *paralelo* (aproveitando FLOPs ociosos sem perda de qualidade!). A DeepMind acelerou **Chinchilla-70B** com draft **4B** (1,8 vs 14,1 ms/tok) cortando a latência em **>50%** (em `vLLM`, `TensorRT-LLM`, `llama.cpp`). (2) **Inferência com Referência (Yang et al., 2023, Figura 9-10):** dispensa modelo draft — copia trechos literais do contexto/código de entrada gerando **~2×** de aceleração sem perda em RAG e programação! (3) **Decodificação Paralela (Figura 9-11):** **Lookahead/Jacobi** e **Medusa** (cabeças extras com atenção em árvore — até **`1,9×`** no Llama 3.1 em H200).

**Otimização de Atenção e Cache KV — Fórmula `2×B×S×L×H×M` (Figura 9-12):** O **KV cache** (usado *apenas* na inferência, nunca no treino) evita recalcular $K, V$ anteriores, crescendo linearmente com batch $B$ e sequência $S$: $2 \times B \times S \times L \times H \times M$ (**Llama 2-13B**, $B=32, S=2048$, FP16 = **`54 GB`**; **Google 500B+**, $B=512$, = **`3 TB`**, 3× os pesos!). Três frentes: (1) **Redesenho da atenção (treino)**: **Local Windowed** + global, **Cross-Layer Attention**, **MQA** e **GQA** — a **Character.AI (2024)** combinou MQA + local/global + cross-layer em chats de 180 mensagens reduzindo o KV cache em **>20×**! (2) **Gerenciamento (serving)**: **PagedAttention (`vLLM`)** divide o cache em blocos não contíguos contra fragmentação, além de quantização/compressão de KV. (3) **Kernels**: **FlashAttention (Figura 9-13)** funde 5 operadores em 1 passe em SRAM (~16,5 ms → ~2,1 ms no GPT-2; **FlashAttention-3** na H100).

**Kernels, Compiladores e Estudo de Caso PyTorch 9,6x (Figura 9-14):** Kernels (CUDA, Triton, ROCm) aplicam **Vetorização**, **Paralelização**, **Loop Tiling** e **Fusão de Operadores** (combinar operações adjacentes em uma única passagem para cortar leituras/escritas redundantes em HBM). Crucialmente (p. 438), enquanto vetorização, paralelização e loop tiling aplicam-se de forma geral a vários modelos, **a fusão de operadores exige o entendimento mais profundo dos operadores e da arquitetura específica do modelo**, demandando mais atenção dos engenheiros de otimização. Compiladores (*lowering*): **TVM, MLIR, `torch.compile`, XLA/OpenXLA, TensorRT**. No **Llama-7B em A100-80GB (Figura 9-14)**: `eager` (`25,5`) → `compile` (`107,0`) → `INT8` (`157,4`) → `INT4` (`202,1`) → `INT4 + speculative` (**`244,7 tok/s/user`** = **`9,6×`**!).

### Princípio: Empilhe Acelerações Sem Perda Primeiro (Compile, FlashAttention, PagedAttention, Especulativa/Referência) Antes de Compressão com Perda
- **Regra:** Calcule o KV cache por `2*B*S*L*H*M`, ative FlashAttention + PagedAttention + compilador + decodificação especulativa/referência (sem perda) e só depois valide quantização (INT8/INT4) contra sua suíte de qualidade do Cap. 4.
- **Por que vale:** Fusão de kernels, paginação de KV e verificação especulativa entregam 3x–5x+ sem alterar a distribuição de saída, enquanto quantização pode deslocar silenciosamente a acurácia (Figura 9-8).

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Mostra variação entre provedores Cerebras (Figura 9-8), compara quantização/destilação/poda e cita Anyscale 1 token saída ≈ 100 entrada (pp. 426–428).
- Explica decodificação especulativa (Figura 9-9; Chinchilla-70B + 4B >50% mais rápido), inferência com referência (Figura 9-10, ~2x) e Lookahead/Medusa (Figura 9-11, 1,9x H200) (pp. 428–433).
- Deriva fórmula KV cache `2*B*S*L*H*M` (54 GB no Llama 2-13B; 3 TB no 500B+), MQA/GQA/Cross-Layer (Character.AI >20x), PagedAttention, FlashAttention (Figura 9-13), 4 técnicas de kernel, compiladores e pilha PyTorch 9,6x (25,5->244,7, Figura 9-14) (pp. 433–440).
- Explica os 3 motivos práticos pelos quais pruning é raro frente a quantização/destilação (complexidade arquitetural, ganho prático bem menor, dependência de hardware esparso, p. 427) e destaca que a fusão de operadores exige o entendimento mais profundo da arquitetura específica do modelo entre as 4 técnicas de kernel (p. 438).

**Inferência:**
- Sempre rode novamente sua suíte de avaliação ao trocar de provedor de API — mesmo quando ambos hospedam exatamente o mesmo modelo open-weight.

*A função de dimensionamento de KV cache abaixo implementa exatamente a fórmula `2×B×S×L×H×M` da p. 435.*

### Exemplo Prático (Criado): Dimensionamento de KV Cache e Plano de Aceleração (Llama 2-13B)
- **Cenário:** Servir Llama 2-13B (L=40, H=5.120, FP16 M=2 bytes) com batch B=32 e sequência S=2.048 em A100 de 80 GB dá CUDA OOM apesar de pesos ocuparem só 26 GB.
- **Implementação:** Calcule KV cache: `2 * 32 * 2048 * 40 * 5120 * 2 = 53,69 GB (~54 GB)` -> `26 GB pesos + 54 GB KV = 80 GB` (sem folga!). Solução: vLLM (PagedAttention) + FlashAttention + quantização INT8 do KV cache (54 GB -> 27 GB) + decodificação especulativa ou inferência com referência.

```text
def kv_cache_gb(B, S, L, H, M=2):
    return (2 * B * S * L * H * M) / (1024**3)
# Llama 2-13B (B=32, S=2048, L=40, H=5120, FP16): 50.0 GiB (~53.7 GB / ~54 GB decimal)
```

- **Resultado:** Mostra por que o KV cache — e não os pesos — causa OOM em contexto longo/batch alto e libera 27+ GB preservando a qualidade.

### Como Aplicar
1. Calcule o KV cache (`2*B*S*L*H*M`) no batch e contexto-alvo antes de dimensionar o hardware.
2. Ative FlashAttention, PagedAttention (vLLM) e compilação (`torch.compile`/TensorRT) como baseline sem perda.
3. Adicione decodificação especulativa (se houver folga de MFU) ou inferência com referência (RAG/código) e só depois teste INT8/INT4.
- **Onde usar:** Serving self-hosted (vLLM, TensorRT-LLM, llama.cpp), chatbots de contexto longo e geração de código em alta vazão.
- **Quando NÃO usar:** Não adicione decodificação especulativa quando o MFU já estiver saturado (sem FLOPs ociosos), nem inferência com referência quando a saída não repete trechos da entrada.
- **Verificação:** Compare a qualidade na suíte de avaliação ANTES e DEPOIS de toda otimização de modelo ou troca de provedor.

### Trade-Offs e Erros Comuns
- **Decodificação especulativa vs. Inferência com referência vs. Medusa?** Especulativa funciona de forma ampla (>50%, sem perda) mas exige modelo draft com mesmo tokenizador; Referência dispensa modelo extra (~2x) mas só vale com alta sobreposição entrada/saída; Medusa (~1,9x) exige treinar cabeças extras e verificação em árvore.
- [Erro comum] Assumir que o mesmo modelo open-weight tem qualidade idêntica em todos os provedores de API sem rodar evals.
- [Erro comum] Ignorar o crescimento do KV cache ao aumentar batch ou janela de contexto, provocando OOM súbito em produção.

### Links
- [extends] **deep-learning-python-3e/ch15-language-models-and-the-transformer**: Aprofunda a atenção do DLWP3 Cap. 15 em KV caching de inferência, MQA/GQA, PagedAttention e FlashAttention.

- **Termos de busca:** Cerebras 2024 Figure 9-8 model compression pruning Frankle Carbin 90% speculative decoding Stern 2018 Figure 9-9 Chinchilla-70B 4B 1.8ms 14.1ms inference with reference Yang 2023 2x Figure 9-10 parallel decoding Lookahead Jacobi Medusa Figure 9-11 H200 1.9x KV cache Figure 9-12 2*B*S*L*H*M 54 GB 3 TB MQA GQA Cross-Layer Windowed Character.AI 20x PagedAttention vLLM FlashAttention Figure 9-13 CUDA Triton ROCm vectorization loop tiling operator fusion lowering torch.compile TensorRT XLA TVM MLIR Figure 9-14 25.5 244.7 pruning smaller practical gains operator fusion deepest model architecture understanding p 427 p 438

---

## §9.3 · Otimização do Serviço de Inferência: Batching Contínuo, Desagregação Prefill-Decode, Prompt Caching e Paralelismo (pp. 440–448)

> **Ideia simples:** Otimizações no nível do serviço mantêm pesos e qualidade intactos enquanto derrubam latência e custo por quatro alavancas arquiteturais: Batching Contínuo (retornando respostas curtas na hora), Desagregação de prefill e decode em GPUs separadas (eliminando interferência entre TTFT e TPOT), Prompt Caching (até -90% de custo e -79% de TTFT em prefixos compartilhados) e Paralelismo (Réplica, Tensor, Pipeline, Contexto e Sequência).

**Evolução do Batching: Estático → Dinâmico → Contínuo (Figuras 9-15 e 9-16):** (1) **Estático** espera encher o lote inteiro (pior latência para quem chega primeiro). (2) **Dinâmico (Figura 9-15)** dispara ao atingir tamanho máximo (ex.: 4) OU janela de tempo (ex.: `100 ms`), controlando latência. Mesmo assim, no batching tradicional uma resposta de 10 tokens fica presa esperando outra de 1.000 tokens! (3) **Batching Contínuo / In-Flight (`Orca`, Yu et al. 2022, Figura 9-16)** devolve cada resposta assim que termina e injeta imediatamente uma nova requisição na vaga livre.

**Desagregação de Prefill e Decode (`DistServe`):** Como prefill é compute-bound e decode é bandwidth-bound, misturá-los na mesma GPU faz novos prefills atrasarem o TPOT dos decodes em andamento. **DistServe (Zhong et al., 2024)** e **Hu et al. (2024)** separam prefill e decode em pools distintos (transferindo estado KV via **NVLink**). Ajuste a razão **prefill:decode**: entradas longas / foco em TTFT → **`2:1` a `4:1`**; entradas curtas / foco em TPOT → **`1:2` a `1:1`**.

**Prompt Caching / Cache de Prefixo (Figura 9-17 e Tabela 9-3):** Reaproveita estados pré-processados de prefixos repetidos (system prompts, livros/repositórios de 100K tokens, histórico multi-turno; Gim et al. 2023). Um system prompt de `1.000` tokens em `1M` chamadas/dia economiza **1 bilhão de tokens/dia**! **Google Gemini** dá **`75%`** de desconto (+ `$1,00/1M tokens/h` armazenamento). **Anthropic (Tabela 9-3)**: **Chat com livro (100K tokens)** → TTFT `11,5s → 2,4s (-79%)`, custo **`-90%`**; **Many-shot (10K)** → `1,6s → 1,1s (-31%)`, custo **`-86%`**; **Chat 10 turnos** → `~10s → ~2,5s (-75%)`, custo **`-53%`**.

**Cinco Estratégias de Paralelismo e Top 4 Alavancas Gerais (Figuras 9-18 e 9-19):** (1) **Paralelismo de Réplicas** (*data parallelism* no treino): várias cópias em GPUs (problema de bin-packing multi-modelo); reduz contenção e latência. (2) **Paralelismo de Tensor (Figura 9-18)**: particiona colunas de matrizes entre GPUs com *all-gather* — cabe modelos gigantes E **reduz latência**. (3) **Paralelismo de Pipeline (Figura 9-19)**: divide camadas em estágios sobrepondo micro-batches — ótimo para throughput no treino, mas **aumenta latência** por requisição na inferência online. (4) **Paralelismo de Contexto**: divide a *sequência de entrada* entre dispositivos. (5) **Paralelismo de Sequência**: divide *operadores* (atenção na GPU 1, FFN na GPU 2). **Top 4 Alavancas Mais Impactantes (p. 448):** **Quantização**, **Paralelismo de Tensor**, **Paralelismo de Réplicas** e **Otimização da Atenção/KV**.

### Princípio: Ative Batching Contínuo, Prompt Caching de Prefixo, Desagregação Prefill-Decode e Paralelismo Tensor+Réplica Antes de Alterar Pesos
- **Regra:** Use batching contínuo + prompt caching (mantendo instruções/docs estáticos no início exato do prompt!) sem perda de qualidade; separe pools de prefill/decode quando prefills longos elevarem o TPOT; prefira paralelismo Tensor + Réplica em vez de Pipeline para baixa latência.
- **Por que vale:** Otimizações de serviço preservam 100% de fidelidade matemática enquanto liberam economia de 53%–90% com cache de prompt e eliminam bloqueios de fila e interferência prefill-decode.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, December 2024 / ©2025 · ISBN 978-1-098-16630-4)):**
- Compara batching estático, dinâmico (janela 100ms, Figura 9-15) e contínuo (Orca, Figura 9-16) (pp. 440–442).
- Explica desagregação prefill-decode (DistServe; NVLink; razões 2:1–4:1 vs 1:2–1:1) e prompt caching (1B tokens/dia; Gemini 75%; Anthropic Tabela 9-3; Figura 9-17) (pp. 442–444).
- Cobre paralelismo de Réplica, Tensor (Figura 9-18), Pipeline (Figura 9-19), Contexto e Sequência, e destaca as 4 alavancas mais impactantes no resumo (pp. 444–448).

**Inferência:**
- Colocar timestamp ou ID do usuário no início do system prompt quebra silenciosamente o prompt caching por prefixo — mantenha sempre campos dinâmicos no final do prompt!

*O blueprint abaixo combina batching contínuo, prompt caching ordenado por prefixo, pools desagregados e paralelismo Tensor+Réplica.*

### Exemplo Prático (Criado): Projetando um Cluster 70B de Baixa Latência com Prefill-Decode Desagregado e Prompt Caching
- **Cenário:** Um produto jurídico consulta contratos de 100K tokens com system prompt de 1.000 tokens a 1M chamadas/dia, sofrendo TTFT de 11,5s e picos de TPOT quando chegam documentos longos.
- **Implementação:** 1) Ordene o prompt como `[System Prompt Estático + Texto do Contrato] -> [Pergunta Dinâmica]` ativando prompt caching (-79% TTFT, -90% custo, Tabela 9-3). 2) Sirva o 70B com Paralelismo de Tensor (reduz latência) + escale com Réplicas. 3) Ative Batching Contínuo (vLLM/Orca). 4) Desagregue Prefill:Decode em `3:1` via NVLink para prefills longos não travarem decodes ativos.

```text
Prompt Order: [STATIC_SYSTEM + CACHED_CONTRACT_100K] + [USER_QUERY]  # Cache HIT!
Topology:     [3x Prefill Pool (TP=4)] ==(NVLink KV)==> [1x Decode Pool (TP=4, Continuous Batching)]
Expected:     TTFT 11.5s -> 2.4s (-79%), Input Cost -90%, Steady TPOT <= 80ms/tok
```

- **Resultado:** Reduz TTFT quase 5x e gasto de entrada em até 90% com degradação zero na qualidade do modelo.

### Como Aplicar
1. Estruture todos os prompts com instruções/exemplos/docs estáticos PRIMEIRO e variáveis dinâmicas POR ÚLTIMO para maximizar cache hits.
2. Sirva com batching contínuo (vLLM/SGLang/TensorRT-LLM) e paralelismo Tensor + Réplica para tráfego online.
3. Desagregue pools de prefill e decode (razão 2:1–4:1 vs 1:2–1:1) quando prefills longos causarem jitter no p95 do TPOT.
- **Onde usar:** Qualquer aplicação LLM de alto volume com system prompts repetidos, documentos compartilhados ou SLOs estritos de TTFT/TPOT.
- **Quando NÃO usar:** Evite Paralelismo de Pipeline em inferência online crítica em latência (prefira Tensor + Réplica) e verifique taxas de armazenamento de cache se prefixos forem pouco reutilizados.
- **Verificação:** Monitore taxa de acerto do prompt cache (>80% em prefixos compartilhados), estabilidade do p99 de TPOT sob rajadas de prefill e Goodput por dólar.

### Trade-Offs e Erros Comuns
- **Paralelismo de Tensor vs. Pipeline vs. Réplica?** Réplica escala vazão e reduz filas quando o modelo cabe em 1 GPU; Tensor divide modelos grandes E reduz latência por requisição (pede NVLink); Pipeline ajuda throughput de treino mas adiciona latência entre estágios.
- [Erro comum] Injetar timestamps/UUIDs dinâmicos no começo do system prompt, invalidando o cache de prefixo em todas as chamadas.
- [Erro comum] Usar batching estático com saídas de tamanho variável, prendendo respostas de 10 tokens atrás de respostas de 1.000 tokens.

### Links
- [prerequisite] **ai-engineering/ai-architecture-user-feedback**: Combina o cache de prefixo do Cap. 9 aos caches exato e semântico e gateways de roteamento do Cap. 10.

- **Termos de busca:** batching static batching dynamic batching 100ms Figure 9-15 continuous batching in-flight batching Orca Yu 2022 Figure 9-16 decoupling disaggregate prefill decode DistServe Zhong 2024 NVLink 2:1 4:1 1:2 prompt caching prefix cache context cache Figure 9-17 Gim 2023 Gemini 75% Anthropic Table 9-3 -90% -79% parallelism replica data bin-packing tensor parallelism Figure 9-18 pipeline parallelism micro-batch Figure 9-19 context parallelism sequence parallelism

---

## Todas as 19 Figuras Inspecionadas (Redesenhos Originais)

### Figure 9-1 (p. 407, PDF 431) — Um Serviço de Inferência Simples
- **O que mostra:** Aplicações enviam requisições e recebem respostas de um Servidor de Inferência hospedando múltiplos modelos sobre aceleradores.
- **Como ler:** Siga Requests das Apps ao Servidor de Inferência, para o Hardware abaixo e Responses de volta à direita.
- **Insight:** Serviços de inferência encapsulam modelos e hardware com roteamento, pré-processamento e alocação de recursos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-1.svg

```text
Apps <--(Req/Resp)--> [Inference Server: Model 1, 2, 3] <--> [Hardware: GPU Pool]
```

### Figure 9-2 (p. 409, PDF 433) — Gráfico Roofline: Gargalo de Largura de Banda vs. Computação (Williams et al., 2009)
- **O que mostra:** Gráfico log-log de Desempenho (FLOP/s) vs. Intensidade Aritmética (FLOP/byte): teto inclinado é bandwidth-bound; plano é compute-bound.
- **Como ler:** Localize FLOP/byte no eixo x para ver se a carga bate na parede azul de banda ou no teto verde de computação.
- **Insight:** Regimes distintos pedem soluções distintas: mais FLOPs para prefill compute-bound, mais banda HBM/quantização para decode bandwidth-bound.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-2.svg

```text
Log Perf vs FLOP/byte: [/ Sloped = Bandwidth-Bound (Decode)] --knee-- [--- Flat = Compute-Bound (Prefill)]
```

### Figure 9-3 (p. 410, PDF 434) — Inferência Autorregressiva de LLMs: Prefill vs. Decode
- **O que mostra:** Entrada 'Who wrote the book Chaos?' roda em 1 Prefill paralelo compute-bound; saída 'James Gleick did . <eos>' gera 1 token por passo Decode sequencial.
- **Como ler:** Compare o bloco âmbar de Prefill paralelo à esquerda com a cadeia azul de Decode sequencial à direita.
- **Insight:** Prefill governa o TTFT enquanto Decode sequencial governa o TPOT — motivando clusters desagregados.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-3.svg

```text
['Who wrote Chaos?'] -> [Prefill (Compute-bound)] -> Decode('James')->Decode('Gleick')->...->Decode('<eos>') [BW-bound]
```

### Figure 9-4 (p. 416, PDF 440) — Goodput vs. Throughput Sob SLOs de TTFT e TPOT
- **O que mostra:** De 10 RPS concluídas, apenas 3 ficam simultaneamente abaixo de 200ms TTFT e 100ms TPOT -> Goodput = 3 RPS.
- **Como ler:** Verifique cada coluna contra as duas linhas âmbar tracejadas de SLO; PASS indica aprovação em ambas.
- **Insight:** Otimizar throughput sem acompanhar Goodput no SLO degrada silenciosamente a experiência do usuário.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-4.svg

```text
10 RPS Throughput | SLO(TTFT<=200ms & TPOT<=100ms) -> 3 PASS -> Goodput = 3 RPS
```

### Figure 9-5 (p. 418, PDF 442) — MBU vs. Usuários Simultâneos em 3 Aceleradores (Databricks, 2024)
- **O que mostra:** MBU do Llama 2-70B FP16 em 8x A100, 8x H100 e 8x Gaudi2 cai de ~39–43% (1–8 usuários) para ~14–19% (256 usuários).
- **Como ler:** Acompanhe a altura das barras agrupadas de 1 a 256 usuários simultâneos.
- **Insight:** Maior concorrência eleva a intensidade aritmética, migrando a inferência de bandwidth-bound para compute-bound.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-5.svg

```text
Users 1..256: Gaudi2(42%->19%), A100(39%->14%), H100(33%->16%) as load turns compute-bound
```

### Figure 9-6 (p. 421, PDF 445) — Primitivas de Computação de Hardware: Escalar, Vetor e Tensor
- **O que mostra:** Compara execução Escalar 1×1 (CPU), Vetor 1D (GPU clássica) e Tensor 2D bloco×bloco (TPU / Tensor Core).
- **Como ler:** Compare os operandos destacados nas matrizes 4×4 nos três quadros.
- **Insight:** Tensor cores executam blocos matriciais em um ciclo — atacando os >90% de matmul do deep learning.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-6.svg

```text
Scalar (1x1 CPU) -> Vector (1xN GPU SIMD) -> Tensor (NxN TPU / Tensor Core matmul)
```

### Figure 9-7 (p. 424, PDF 448) — Hierarquia de Memória de um Acelerador de IA
- **O que mostra:** Pirâmide em 3 níveis: CPU DRAM (1 TB, 25 GB/s) -> GPU HBM (40 GB, 1,5 TB/s) -> GPU SRAM (20 MB, 10 TB/s).
- **Como ler:** Leia de baixo para cima: a capacidade encolhe ~50.000x enquanto a largura de banda explode ~400x.
- **Insight:** Otimização de kernels (CUDA/Triton/FlashAttention) vence mantendo blocos ativos na SRAM rápida do chip.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-7.svg

```text
SRAM (20MB, 10 TB/s) >> HBM (40GB, 1.5 TB/s) >> CPU DRAM (1TB, 25 GB/s)
```

### Figure 9-8 (p. 426, PDF 450) — Variações de Qualidade do Mesmo Modelo Entre Provedores (Cerebras, 2024)
- **O que mostra:** Avalia Llama 3.1-70B e 8B em Fireworks, Together, Groq e Cerebras em MMLU, GPQA, MGSM, MATH e DROP.
- **Como ler:** Compare as alturas das 4 barras de provedores dentro de cada benchmark.
- **Insight:** Otimizações internas dos provedores podem alterar qualidade — reavalie sempre antes de trocar provedor.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-8.svg

```text
Same Llama 3.1 weights across Fireworks/Together/Groq/Cerebras -> measurable GPQA/MGSM/MATH variance
```

### Figure 9-9 (p. 429, PDF 453) — Decodificação Especulativa (Stern et al., 2018)
- **O que mostra:** Modelo draft propõe 'in the bus'; Alvo verifica os 3 prefixos em paralelo, aceita 'in' e 'the', rejeita 'bus' -> emite 'car'.
- **Como ler:** Leia de cima para baixo: 1. Draft -> 2. Verificação Paralela -> 3. Saída Aceita.
- **Insight:** Verificação paralela converte decode sequencial em vazão tipo prefill sem perda de qualidade.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-9.svg

```text
Draft('in','the','bus') -> Target Parallel Verify(in=OK, the=OK, bus->car) -> Accept 'in the car'
```

### Figure 9-10 (p. 431, PDF 455) — Inferência com Referência: Copiando Trechos da Entrada (Yang et al., 2023)
- **O que mostra:** Consulta RAG de insulina e edição LaTeX copiam trechos literais da entrada como rascunhos — ~2x sem modelo extra.
- **Como ler:** Compare a cópia de trechos RAG à esquerda com a cópia de código LaTeX multi-turno à direita.
- **Insight:** Quando saídas repetem trechos da entrada (RAG, edição, chat), buscar no contexto dispensa modelo draft.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-10.svg

```text
RAG/Code Context -> Match & Copy Candidate Spans -> Target Parallel Verify -> ~2x Lossless Speedup
```

### Figure 9-11 (p. 433, PDF 457) — Medusa: Cabeças de Decodificação Paralela e Atenção em Árvore (Cai et al., 2024)
- **O que mostra:** Modelo congelado + 3 cabeças Medusa propõem opções top-k para t+1..t+4 verificadas em árvore emitindo 'It is difficult' em 1 passo.
- **Como ler:** Siga da esquerda para a direita da Base Congelada -> 4 cabeças -> opções top-k -> Atenção em Árvore -> Saída.
- **Insight:** Cabeças leves multi-posição rompem a sequencialidade sem manter um segundo modelo draft completo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-11.svg

```text
Frozen Base -> [LM + Medusa H1..H3] -> Tree Candidates -> Single-Step Multi-Token Emit (up to 1.9x H200)
```

### Figure 9-12 (p. 434, PDF 458) — Reutilização do Cache KV em Cada Passo de Decodificação
- **O que mostra:** Carrega K1..K(t-1) e V1..V(t-1) da HBM, calcula Q,K,V só para o token novo t, anexa ao cache e computa atenção.
- **Como ler:** Siga vetores verdes do cache à esquerda e vermelhos do token novo à direita fundindo-se na atenção roxa.
- **Insight:** KV caching troca memória O(n) (`2*B*S*L*H*M`) para evitar recomputação quadrática de tokens anteriores.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-12.svg

```text
[KV Cache: K1..t-1, V1..t-1] + [New Token t: Qt, Kt, Vt] -> Attention -> Append (Kt, Vt) to Cache
```

### Figure 9-13 (p. 437, PDF 461) — Kernel Fundido FlashAttention vs. Atenção PyTorch Não Fundida (GPT-2)
- **O que mostra:** Fundir Matmul + Mask + Softmax + Dropout + Matmul em 1 kernel SRAM reduz o tempo de atenção no GPT-2 de ~16,5 ms para ~2,1 ms.
- **Como ler:** Compare a barra empilhada de 5 operadores PyTorch (~16,5 ms) com a barra verde única do FlashAttention (~2,1 ms).
- **Insight:** Eliminar leituras/escritas intermediárias na HBM via tiling em SRAM e fusão entrega ~8x na atenção.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-13.svg

```text
PyTorch(Matmul+Mask+Softmax+Dropout+Matmul = 16.5ms) vs FlashAttention(1 Fused SRAM Kernel = 2.1ms)
```

### Figure 9-14 (p. 439, PDF 463) — Pilha de Otimização de Inferência PyTorch no Llama-7B (A100-80GB, 2023)
- **O que mostra:** Evolução em tok/s/usuário: eager 25,5 -> compile 107,0 -> INT8 157,4 -> INT4 202,1 -> INT4+especulativa 244,7 (9,6x).
- **Como ler:** Leia da esquerda para a direita nas cinco barras cumulativas em relação à linha SOTA (~172).
- **Insight:** Combinar compilação, quantização e decodificação especulativa multiplica a vazão em quase 10x no mesmo hardware.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-14.svg

```text
eager(25.5) -> compile(107.0) -> int8(157.4) -> int4(202.1) -> int4+spec(244.7 tok/s/user = 9.6x)
```

### Figure 9-15 (p. 441, PDF 465) — Batching Estático vs. Batching Dinâmico (Janela de Tempo)
- **O que mostra:** Batching estático trava até juntar 4 requisições; Dinâmico dispara ao completar 4 OU estourar janela (ex.: 100 ms).
- **Como ler:** Compare chegadas no topo com lotes verdes Estáticos (meio) e âmbar Dinâmicos (base).
- **Insight:** Batching dinâmico limita a espera em fila com pequeno custo em subpreenchimento de lote.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-15.svg

```text
Static: wait for full 4  |  Dynamic: dispatch on (count==4 OR elapsed==100ms)
```

### Figure 9-16 (p. 442, PDF 466) — Batching Normal vs. Batching Contínuo / In-Flight (Orca)
- **O que mostra:** Batching normal bloqueia R3/R4 curtos esperando R2 longo; Batching contínuo libera R3/R4 na hora e injeta R5/R6.
- **Como ler:** Compare os espaços vazios nos lotes vermelhos (topo) com as faixas verdes compactas (base).
- **Insight:** Batching contínuo elimina bloqueio por saídas de tamanho variável — padrão em servidores LLM modernos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-16.svg

```text
Normal: [R1,R2(long),R3(idle),R4(idle)] then Batch 2 | Continuous: [R1->R7 | R2->R8 | R3->R5 | R4->R6]
```

### Figure 9-17 (p. 443, PDF 467) — Prompt Caching: Reutilizando Prefixos Estáticos Entre Consultas
- **O que mostra:** System Prompt + Exemplos Few-Shot ficam no prefixo em cache; apenas a tarefa dinâmica inferior é processada a cada chamada.
- **Como ler:** Observe a borda verde tracejada de cache envolvendo as seções estáticas acima da consulta dinâmica âmbar.
- **Insight:** Mantenha conteúdo estático primeiro e variáveis dinâmicas por último para liberar até 90% de economia e 79% menos TTFT.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-17.svg

```text
[CACHED PREFIX: System Prompt + Few-Shot/Docs] + [UNCACHED SUFFIX: Dynamic User Query]
```

### Figure 9-18 (p. 446, PDF 470) — Paralelismo de Tensor para Multiplicação de Matrizes
- **O que mostra:** Divide a matriz direita por colunas entre Dispositivo 1 (azul) e Dispositivo 2 (âmbar) executando em paralelo e unindo via All-Gather.
- **Como ler:** Compare a equação única no topo com a divisão paralela em 2 dispositivos e All-Gather verde abaixo.
- **Insight:** Paralelismo de tensor acomoda modelos gigantes E reduz a latência por requisição simultaneamente.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-18.svg

```text
Dev1: X * W[:,0] -> Y0  ||  Dev2: X * W[:,1] -> Y1  ==All-Gather==> [Y0 | Y1]
```

### Figure 9-19 (p. 446, PDF 470) — Paralelismo de Pipeline em 4 Dispositivos e Micro-Batches
- **O que mostra:** Atribui Camadas 1–4 aos Dispositivos 1–4 escalonando micro-batches MB1–MB4 na diagonal ao longo do tempo.
- **Como ler:** Siga MB1 na diagonal do Dispositivo 1 ao 4 enquanto MB2–MB4 rodam sobrepostos.
- **Insight:** Paralelismo de pipeline eleva throughput de treino, mas transições entre estágios aumentam latência online.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/ai-engineering/fig-9-19.svg

```text
t1: D1(MB1) | t2: D1(MB2),D2(MB1) | t3: D1(MB3),D2(MB2),D3(MB1) | t4: D1..D4 all active!
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] Arquitetura vLLM V1 e v0.36.0 (Jan 2025–Dez 2026, ao lado do SGLang v1.0.1): Agendador Zero-Overhead, Prefix Caching e Desagregação P/D em Produção (2026-12-25)
- **Fonte primária:** https://github.com/vllm-project/vllm/releases/tag/v0.36.0 (vLLM Project & SGLang Open-Source Maintainers · vLLM Official GitHub Release v0.36.0 (paired with vLLM V1 Launch & SGLang v1.0.1))
- **O que mudou:** A partir da reescrita vLLM V1 (jan 2025) até v0.36.0 (dez 2026) e do SGLang v1.0.1 (dez 2026), motores open-source de inferência converteram as otimizações do Cap. 9 — chunked prefill, cache automático de prefixo/radix sem overhead, decodificação especulativa, KV cache FP8/FP4 e pools desagregados de prefill vs. decode — em primitivas padrão de produção.
- **Relação com o Cap. 5:** Atualiza o Capítulo 9: confirma fortemente o diagnóstico Roofline de Chip Huyen (prefill compute-bound vs. decode limitado por largura de banda) e o foco em Goodput, tornando a desagregação prefill/decode e o prefix caching recursos prontos em vez de projetos manuais.
- **Ação prática:** Adote vLLM V1 ou SGLang com prefix caching automático e chunked prefill habilitados por padrão, e separe pools de prefill e decode assim que tráfego de RAG longo ou agentes causar interferência entre TTFT e TPOT.

### [UPDATES] Prompt Caching da Anthropic e OpenAI + Saídas Estruturadas em GA (2025–2026): Até 90% Menos Custo e 85% Menos Latência em Prefixos Estáticos (2025-08-01)
- **Fonte primária:** https://docs.anthropic.com/en/docs/build-with-claude/prompt-caching (Anthropic & OpenAI Platform Engineering · Anthropic Official Platform Documentation — Prompt Caching)
- **O que mudou:** O prompt caching em produção na Anthropic Claude (pontos explícitos de cache + TTLs estendidos reduzindo leitura de tokens em cache em até 90% e TTFT em até 85%) e na OpenAI (caching automático de prefixo + Structured Outputs em JSON Schema estrito em GA) mudou o desenho de prompts: instruções de sistema, schemas de ferramentas, exemplos few-shot e bases médias (<200K tokens) são reutilizados a baixo custo entre turnos.
- **Relação com o Cap. 5:** Atualiza os Capítulos 2, 5, 6, 9 e 10: reforça a regra dos 200K tokens da Anthropic no Cap. 6 (favorecendo contexto longo em cache frente a RAG complexo em corpora compactos estáveis) e eleva a estabilidade de prefixo (instruções/ferramentas/docs estáticos PRIMEIRO e consultas/timestamps dinâmicos POR ÚLTIMO) a regra obrigatória de arquitetura de prompts.
- **Ação prática:** Estruture sempre os prompts do mais estático ao mais dinâmico (Sistema -> Definições de Ferramentas -> Documentos -> Histórico -> Consulta Atual) para maximizar taxa de acerto do cache de prefixo, e use Structured Outputs restritos por gramática em todo contrato JSON.

### [UPDATES] Arquitetura NVIDIA Blackwell e Guia de Tuning CUDA (2025–2026): Tensor Cores NVFP4 Nativos, Banda HBM3e de 8 TB/s e Kernels de Atenção Específicos (2026-06-01)
- **Fonte primária:** https://docs.nvidia.com/cuda/blackwell-tuning-guide/index.html (NVIDIA CUDA & GPU Architecture Engineering · NVIDIA Official Documentation — Blackwell Tuning Guide (CUDA 13.5))
- **O que mudou:** A geração NVIDIA Blackwell (B200/GB200, documentada no CUDA Blackwell Tuning Guide) trouxe execução nativa em hardware FP4 (NVFP4) em Tensor Cores, o dobro de throughput em FP8 e ~8 TB/s de largura de banda HBM3e por GPU — levando a inferência de 4 bits de truques de desquantização para silício nativo, exigindo novos kernels de atenção/GEMM ajustados por geração.
- **Relação com o Cap. 5:** Atualiza o Capítulo 9 (Tabela 9-2 do H100 e Seção 9.2 de kernels): estende a progressão TF32 -> BF16/FP16 -> FP8 da Tabela 9-2 até FP4 nativo e eleva drasticamente o teto de banda HBM que governa o MBU no decode, confirmando a regra central do Cap. 9 (p. 438) de que cada nova geração exige kernels reescritos.
- **Ação prática:** Recalcule Roofline MFU/MBU e $/milhão de tokens ao avaliar GPUs classe Blackwell com quantização nativa FP8/FP4, verificando suporte de kernels/compiladores (TensorRT-LLM, vLLM, FlashAttention) antes de migrar.
