# ART-25 · Aumentando a performance de inferência multimodal em >10% com um único dicionário Python

> Como um flamegraph de 30 segundos com py-spy flagrou book-keeping de CUDA IPC no PyTorch travando o scheduler single-threaded do SGLang — e como um cache em dict de 16 linhas elevou a vazão na H100 em 16,2% e reduziu a latência de decode em 17,2%.

- **Autor / Organização:** Saatwik Nagpal & Charles Frye (Members of Technical Staff) · Modal
- **Publicado em:** 2026-05-04
- **Trilha:** Engenharia de Performance
- **Fonte Original:** https://modal.com/blog/boosting-multimodal-inference-performance-by-greater-than-10-with-a-single-python-dictionary
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/modal-multimodal-inference-python-dict
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 14/18 extracted (3 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Modelos multimodais de visão e linguagem (VLMs) como o Qwen2.5-VL-3B-Instruct frequentemente estagnam bem abaixo da capacidade real da GPU em motores open-source como o SGLang porque caminhos Python recém-criados no host — em especial reabrir handles de pools de memória CUDA IPC a cada tensor de imagem dentro do scheduler single-threaded — travam o despacho de batches na GPU tanto para prefill quanto para decode.
- **Público-alvo:** Engenheiros de infraestrutura de ML, times de serving de inferência operando SGLang ou vLLM em GPUs, engenheiros de performance investigando baixa utilização de GPU e arquitetos de plataformas de IA rodando VLMs multimodais em produção.
- **Argumento central:** A regra de ouro da engenharia de performance de inferência é 'nunca bloqueie a GPU'. Antes de abrir o Nsight Compute ou investigar kernels CUDA, faça profiling do scheduler Python no host com amostragem de baixo overhead (`py-spy`). Eliminar book-keeping repetitivo do wrapper PyTorch (`torch.UntypedStorage._new_shared_cuda`) com um único dicionário Python muda o trabalho de IPC por tensor de O(entradas × iterações) para O(pools), gerando ganhos de dois dígitos em vazão e latência tanto no prefill quanto no decode.
- **Progressão:** O artigo evolui de um platô de vazão em VLMs de cliente em GPUs H100, para a identificação do scheduler single-threaded do SGLang como porteiro na CPU, para um flamegraph de 30 segundos com `py-spy` apontando `process_input_requests -> hash_feature -> reconstruct_on_target_device -> _new_shared_cuda`, para a substituição da reabertura por tensor por um cache em `dict` Python de 16 linhas com double-checked locking, encerrando com a validação ponta a ponta de ganhos de >10%–17% (incluindo TPOT de decode) e o merge no SGLang v0.5.10.

### Como Explicar para Humanos

Pense em uma GPU H100 como uma cozinha de alta velocidade e no scheduler single-threaded do SGLang como o único chefe de fila gritando os pedidos. Toda vez que chegava um pedido com imagem da estação de preparo (tokenizer), esse chefe perdia milissegundos preciosos refazendo do zero a papelada de acesso à mesma geladeira compartilhada em vez de só consultar um post-it com a prateleira — atrasando o prato de todos os clientes, até dos pedidos que já estavam no fogo.

### Como Operacionalizar em LLMs

Aplique esta sequência diagnóstica sempre que a vazão de inferência em GPU estagnar abaixo da capacidade do hardware — especialmente em caminhos novos multimodais ou de entrada customizada: (1) investigue o overhead de CPU no scheduler do host com `py-spy` antes de tocar em profilers de kernel CUDA; (2) examine platôs ('mesas') no flamegraph durante preparo de requisições ou hashing de features; (3) audite reconstrução de tensores via CUDA IPC entre processos buscando alocações repetidas do wrapper PyTorch (`StorageImpl`, registro de eventos, GIL, book-keeping do alocador) escalando por tensor em vez de por pool; (4) faça cache de handles imutáveis de pool em um `dict` Python com leituras sem lock e double-checked locking; e (5) valide vazão, TTFT, TPOT, ITL e E2E p99 ponta a ponta em vez de confiar apenas no flamegraph.

## Princípios Centrais

- **Nunca Bloqueie a GPU (Faça Profiling do Host Antes dos Kernels):** Quando a vazão de inferência em GPU estagnar abaixo dos limites do hardware, verifique o overhead de CPU no scheduler do host com amostragem leve antes de mergulhar em warp stalls no Nsight Compute ou micro-otimização de kernels.
- **Lentidão em Qualquer Ponto de um Scheduler Single-Threaded Atrasa Tudo:** Cada milissegundo gasto em book-keeping de CPU dentro de um scheduler de inferência single-threaded trava o despacho de prefill e decode para todas as requisições em voo — transformando um hotspot de ~3% de CPU em um ganho de >16% na vazão ponta a ponta.
- **Amortize a Abertura de Handles Entre Processos por Pool, Não por Tensor:** Mesmo quando a API subjacente do SO ou CUDA usa contagem de referências barata para reaberturas, wrappers de framework (`StorageImpl`, registro de eventos, GIL, rastreamento do alocador) tornam a reabertura por objeto cara; faça cache de handles imutáveis uma vez por pool.
- **Trate Flamegraphs como Pistas Diagnósticas, Não como Prova Final:** Remover um hotspot no flamegraph confirma economia local de CPU, mas apenas benchmarks ponta a ponta cobrindo vazão, latência média e caudas p99 (TTFT, TPOT, ITL, E2E) provam que o gargalo realmente moveu o ponteiro do sistema.

---

## 1. A Regra de Ouro: Nunca Bloqueie a GPU com Overhead no Scheduler do Host

- **Seção original:** Identifying host overhead
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/modal-multimodal-inference-python-dict#host-overhead-single-threaded-scheduler

> **Em linguagem simples:** Quando um modelo multimodal estagna bem abaixo do que uma H100 consegue entregar, resista ao reflexo de inspecionar warp stalls em CUDA primeiro. Em motores como o SGLang, um processo Python single-threaded de scheduler fica entre todos os workers de CPU e a GPU — então cada milissegundo desperdiçado no host trava prefill e decode de todas as requisições em voo.

### Teoria Completa e Raciocínio

Modelos multimodais de visão e linguagem (VLMs) cresceram rapidamente em produção — a Modal relata usuários implantando VLMs menores para extrair dados de documentos não estruturados com eficiência e VLMs maiores para alimentar agentes multimodais de código capazes de enxergar os aplicativos que projetam. Contudo, motores open-source como SGLang e vLLM foram originalmente lapidados para LLMs somente de texto, deixando os novos caminhos multimodais bem menos otimizados.

Ao fazer benchmark do `Qwen2.5-VL-3B-Instruct` em GPUs H100 para um cliente, os engenheiros da Modal notaram que a vazão de requisições do SGLang estagnou bem abaixo do que o hardware da H100 suportava. Em vez de entrar imediatamente no modo 'CUDA MODE' — analisando warp stalls no Nsight Compute ou sequer subindo o pesado Torch Profiler — eles aplicaram a regra fundamental da engenharia de performance de inferência: checar primeiro o que é simples no host, pois overhead no host destrói a eficiência da GPU.

O SGLang divide o serving de inferência em vários processos de sistema operacional na CPU: um `Server I/O Process`, múltiplos `Tokenizer Processes` em paralelo (pré-processando entradas brutas em tensores), um `Detokenizer Process` e um único `Scheduler Process`, todos trocando dados via Interprocess Communication (IPC). O ponto crítico é que o `Scheduler Process` é a única ponte cruzando a fronteira CPU/GPU para disparar os `Model Forward Passes`, e ele roda em um loop single-threaded. Cada milissegundo gasto nesse loop em tarefas de CPU bloqueia diretamente a submissão de batches à GPU e trava iterações de prefill e decode para todas as requisições em andamento.

### Princípio e Regra

- **Inspecione o Porteiro do Host Antes de Fazer Profiling de Kernels de GPU:** Sempre que a vazão de serving em GPU estagnar abaixo da capacidade do hardware, verifique a saturação do scheduler na CPU e a latência de despacho no host antes de investigar kernels CUDA ou warp stalls. *(Um scheduler single-threaded no host controla cada forward pass na GPU; bolhas de ociosidade causadas por overhead Python na CPU não se resolvem com kernels CUDA mais rápidos.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Usuários da Modal implantam VLMs menores para parsing eficiente de documentos não estruturados e VLMs maiores para agentes multimodais de código que enxergam os apps que projetam.
- Ao fazer benchmark do `Qwen2.5-VL-3B-Instruct` em H100s com um cliente, a vazão do SGLang estagnou bem abaixo do que a GPU conseguia processar.
- A 'regra de ouro' da engenharia de performance de inferência é: nunca bloqueie a GPU; antes de usar Nsight Compute (warp stalls) ou mesmo Torch Profiler, verifique o que acontece no host.
- A arquitetura do SGLang (conforme diagrama de processos inspecionado) roda `Server I/O Process`, `Tokenizer Processes` paralelos, `Detokenizer Process` e `Scheduler Process` na CPU ligados por IPC, sendo o `Scheduler Process` o único processo acionando `Model Forward Passes` na GPU.
- O scheduler do SGLang é um loop single-threaded que controla a submissão de trabalho à GPU; cada milissegundo gasto nele trava iterações de prefill e decode de todas as requisições em voo.

**O que inferimos para engenharia:**
- Modelos menores (como VLMs de 3B parâmetros) rodando em aceleradores muito rápidos (como H100s) são desproporcionalmente vulneráveis a overhead do host porque cada forward pass termina tão rápido que poucos milissegundos de trabalho Python no scheduler geram grandes bolhas de ociosidade na GPU.
- Qualquer modalidade recém-adicionada (imagens, áudio, vídeo, payloads estruturados) em um motor originalmente focado em texto deve ser tratada como suspeita prioritária de overhead não otimizado no pré-processamento e agendamento no host.

*O checklist de triagem GPU vs. host e o comando shell abaixo são criações originais traduzindo a regra da Modal ('cheque o host antes do Nsight Compute') em uma rotina rápida para os primeiros 5 minutos de diagnóstico.*

### Exemplo Prático (Exemplo Criado para Ensino): Triagem Host-First de 5 Minutos para Gargalos de Inferência

- **Cenário:** Seu serviço de VLM multimodal de 3B em uma H100 estagna em ~22 req/s enquanto o `nvidia-smi` mostra utilização intermitente da GPU bem abaixo de 100%.
- **Implementação:** Antes de abrir o Nsight Compute ou ligar o Torch Profiler (que adiciona overhead alto), verifique se o PID do scheduler está cravado perto de 100% de um núcleo de CPU enquanto a atividade da GPU cai entre batches.

```text
# Step 1: Locate the SGLang scheduler process and check single-core CPU saturation
SCHED_PID=$(pgrep -f 'sglang::scheduler' | head -n 1)
pidstat -u -p "$SCHED_PID" 1 10 &

# Step 2: Watch GPU compute duty-cycle concurrently
nvidia-smi dmon -s u -d 1 -c 10

# Interpretation:
# - Scheduler CPU ~90-100% of 1 core + GPU SM utilization oscillating/low
#   => HOST-BOUND (profile Python scheduler with py-spy immediately!)
# - Scheduler CPU low + GPU SM pegged ~95-100%
#   => GPU-BOUND (now inspect kernels / quantization / batching)
```

- **Resultado:** Em menos de 60 segundos, confirma se a GPU está esperando pelo scheduler Python single-threaded — evitando dias perdidos em otimização de kernels.

### Como Aplicar Passo a Passo

1. Mapeie a topologia exata de processos do seu servidor de inferência e identifique qual processo controla o loop de submissão de batches à GPU.
2. Meça o uso de CPU de um único núcleo do scheduler em paralelo à utilização de SMs da GPU sob tráfego sustentado.
3. Se a utilização da GPU estagnar abaixo do limite do hardware enquanto a thread do scheduler estiver quente, priorize profiling de CPU no host antes de ferramentas de kernel CUDA.
4. Audite primeiro os caminhos de entrada recém-adicionados (imagens multimodais, áudio, tokenizers customizados), que costumam ter menos otimização histórica que caminhos só de texto.

- **Onde usar:** Qualquer ambiente de serving de inferência em GPU (SGLang, vLLM, frontends Python do TensorRT-LLM) sofrendo platô de vazão, especialmente com modelos pequenos/médios em GPUs rápidas ou cargas multimodais.
- **Quando evitar:** Cargas já comprovadamente limitadas em 98%+ por computação ou largura de banda de memória da GPU com tempo de CPU desprezível no scheduler (ex.: batches gigantes em modelos só de texto 70B+).
- **Verificação:** Confirme que você cruzou o uso de núcleo único de CPU do PID do scheduler com logs de ciclo de trabalho de SM da GPU antes de abrir qualquer profiler de kernel.

### Trade-Offs

- **Profiler de amostragem no host primeiro vs. Torch Profiler / Nsight Compute primeiro?** A amostragem no host leva 30 segundos com perturbação quase zero e flagra travamentos de Python/IPC na hora, enquanto Torch Profiler e Nsight Compute são mais pesados, distorcem tempos em loops apertados e só brilham depois que a GPU está devidamente alimentada.
- **Loop de scheduler single-threaded vs. arquitetura de scheduler multi-threaded?** Um scheduler single-threaded mantém a contabilidade do KV cache, formação de batches e transições de estado simples e livres de race conditions, mas transforma cada milissegundo de trabalho solto no host em travamento global para todas as requisições.

### Erros Comuns e Anti-Padrões

- Pular direto para análise de warp stalls no Nsight Compute ('CUDA MODE') quando o verdadeiro culpado é overhead Python no host deixando a GPU ociosa.
- Assumir que os caminhos multimodais de um motor otimizado para texto têm a mesma eficiência no host sem fazer profiling sob tráfego multimodal real.

### Conexões no Cérebro

- **[updates] ai-engineering** (inference-optimization): Estende o guia de otimização de inferência de AIE além de quantização e batching na GPU para destacar gargalos do scheduler Python no host em motores multimodais.
- **[confirms] philosophy-design** (designing-for-performance): Confirma a regra de Ousterhout de localizar o verdadeiro caminho crítico por meio de medição antes de otimizar componentes caros de baixo nível.

---

## 2. Localizando Overhead Multimodal Oculto com Flamegraphs do `py-spy`

- **Seção original:** Introspecting overhead with py-spy & Spot-checking the fix with another flamegraph
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/modal-multimodal-inference-python-dict#py-spy-flamegraph-triage

> **Em linguagem simples:** Anexar o `py-spy` por 30 segundos (~3.000 amostras) expôs um platô ('mesa') de ~13% da CPU em `process_input_requests`, levando direto para `hash_feature` (hashing de imagens multimodais para consulta ao KV cache) e revelando que >3% do tempo total do scheduler queimava em `reconstruct_on_target_device -> torch.UntypedStorage._new_shared_cuda`.

### Teoria Completa e Raciocínio

Para inspecionar o scheduler do SGLang em execução sem perturbar a latência de serving, a Modal anexou o `py-spy` diretamente ao processo ativo com `py-spy record --pid ${scheduler_pid} --duration 30`. Como o `py-spy` coleta pilhas de chamadas fora do processo com overhead mínimo, 30 segundos de tráfego multimodal sustentado geraram cerca de 3.000 amostras — suficientes para montar um flamegraph de alto sinal.

No flamegraph resultante, uma faixa larga e plana ('mesa') à esquerda saltou aos olhos imediatamente: `process_input_requests`, a função responsável por preparar requisições multimodais recebidas para que o scheduler monte o batch e despache para a GPU. Ela consumia aproximadamente 13% do tempo total de CPU do scheduler. Aprofundando em `process_input_requests`, viu-se que a maior parte desse tempo estava em `hash_feature`.

Por que `hash_feature` existe apenas para entradas multimodais? Tokens de texto já chegam com um identificador inteiro natural — seu índice no vocabulário — tornando a busca no KV cache trivial. Imagens de entrada não têm índice de vocabulário, então `hash_feature` mapeia features de imagem para IDs baseados em hash visando consultas baratas no KV cache. Por ser um caminho multimodal relativamente novo, havia recebido muito menos atenção de otimização. Dando zoom em `hash_feature`, surgiu a pista definitiva: cerca de 25% de `hash_feature` (pouco acima de 3% do tempo total do scheduler) era gasto em `reconstruct_on_target_device`, especificamente chamando `torch.UntypedStorage._new_shared_cuda`.

Após implementar o cache, a Modal rodou o `py-spy` novamente sob a mesma carga como verificação rápida. O hotspot `_new_shared_cuda` desapareceu completamente do flamegraph, e o total de amostras no processamento de entrada caiu mais da metade — confirmando que o gargalo alvo no host fora eliminado antes de partir para o benchmark ponta a ponta.

### Princípio e Regra

- **Cace 'Mesas' no Flamegraph em Caminhos de Código Recém-Adicionados:** Anexe um profiler de amostragem leve (`py-spy`) sob carga sustentada semelhante à produção por 30 segundos, inspecione platôs largos de pilha e dê zoom em caminhos recém-adicionados antes de mexer em loops centrais maduros. *(Caminhos de features novas (como hashing de imagens multimodais em um motor nascido para texto) concentram desproporcionalmente book-keeping acidental O(N) que, mesmo com 3% de um loop single-threaded, se amplifica em latência ponta a ponta de dois dígitos.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Comando usado: `py-spy record --pid ${scheduler_pid} --duration 30`.
- 30 segundos de tráfego multimodal sustentado geraram ~3 mil amostras e um flamegraph utilizável com overhead mínimo.
- `process_input_requests` consumiu ~13% do tempo total de CPU do scheduler e apareceu como uma 'mesa' suspeita à esquerda do flamegraph.
- A maior parte do tempo em `process_input_requests` ocorreu em `hash_feature`, que mapeia imagens para IDs de hash para consultas baratas ao KV cache (diferente de tokens de texto, que já têm índices naturais de vocabulário).
- Dentro de `hash_feature`, ~25% do tempo (pouco mais de 3% do tempo total do scheduler) foi gasto em `reconstruct_on_target_device` -> `torch.UntypedStorage._new_shared_cuda`.
- Após habilitar o cache sob a mesma carga, o hotspot `_new_shared_cuda` desapareceu do perfil `py-spy` e o total de amostras no processamento de entrada caiu mais da metade.

**O que inferimos para engenharia:**
- O fato de remover um hotspot de >3% do tempo total do scheduler cortar as amostras de processamento de entrada em mais da metade (e elevar a vazão em +16,2%) indica amplificação secundária — como contenção de GIL, registro de eventos CUDA e efeito cascata de filas — que a porcentagem isolada de amostras de CPU subestima.
- Capture sempre flamegraphs pareados de antes e depois sob carga e duração idênticas para confirmar tanto que a pilha alvo sumiu quanto se um gargalo secundário oculto assumiu o lugar imediatamente.

*O fluxo repetível de captura e comparação antes/depois com `py-spy` abaixo é uma criação original construída diretamente sobre o comando exato `py-spy record` e o loop de verificação da Modal.*

### Exemplo Prático (Exemplo Criado para Ensino): Captura e Diff de Amostras Antes/Depois com `py-spy` na Triagem do Scheduler

- **Cenário:** Você suspeita que um novo hook multimodal de pré-processamento ou cache está desacelerando seu scheduler Python sob tráfego estável e quer prova quantitativa de pilhas antes/depois.
- **Implementação:** Grave tanto o flamegraph SVG quanto pilhas em formato raw/collapsed por 30 segundos sob carga estacionária idêntica antes e depois da mudança, comparando então a fatia exata de amostras da função alvo.

```text
# 1. Baseline capture under steady multimodal traffic (Modal's command + raw stacks)
py-spy record --pid "${scheduler_pid}" --duration 30 -o before.svg
py-spy record --pid "${scheduler_pid}" --duration 30 --format raw -o before.raw

# 2. Apply fix / enable flag and warm up under identical traffic
py-spy record --pid "${scheduler_pid}" --duration 30 -o after.svg
py-spy record --pid "${scheduler_pid}" --duration 30 --format raw -o after.raw

# 3. Quantify sample reduction for target call path
for f in before.raw after.raw; do
  echo "=== $f ==="
  awk 'BEGIN{tot=0; inp=0; ipc=0} {n=$NF; tot+=n; if($0~/process_input_requests/) inp+=n; if($0~/_new_shared_cuda/) ipc+=n} END{printf "total=%d input=%.1f%% _new_shared_cuda=%.1f%%\n", tot, 100*inp/tot, 100*ipc/tot}' "$f"
done
```

- **Resultado:** Gera um diff objetivo de amostras antes/depois confirmando que o hotspot sumiu e quantificando a redução de CPU no processamento de entrada antes dos benchmarks completos de latência.

### Como Aplicar Passo a Passo

1. Aqueça o servidor de inferência sob tráfego real sustentado (evitando ruído de cold-start e carregamento de pesos).
2. Execute `py-spy record --pid ${scheduler_pid} --duration 30` (coletando ~3 mil amostras) para gerar um flamegraph do processo scheduler.
3. Procure platôs ('mesas') largos e planos — especialmente em ingestão de requisições, hashing de features multimodais ou serialização — e dê zoom até a chamada folha do framework.
4. Após o patch, rode o `py-spy` novamente sob carga idêntica para confirmar que o hotspot sumiu e inspecionar a próxima maior faixa.

- **Onde usar:** Serviços Python em produção ou staging (schedulers de inferência, tokenizers, orquestradores, data loaders) onde profilers intrusivos (`cProfile`, Torch Profiler) distorceriam loops apertados de agendamento.
- **Quando evitar:** Hotspots puramente em kernels C++/CUDA onde a pilha Python mostra apenas uma chamada opaca `forward()` aguardando streams da GPU (use Nsight Systems/Compute assim que o tempo de host for comprovadamente mínimo).
- **Verificação:** Verifique se o perfil `py-spy` pós-correção coletou quantidade comparável de amostras sob carga idêntica e se a função folha alvo desapareceu do flamegraph.

### Trade-Offs

- **Amostragem com `py-spy` vs. profiling determinístico Python (`cProfile`)?** O `py-spy` se anexa externamente a processos vivos com overhead mínimo e preserva o timing real de concorrência/IPC, enquanto `cProfile` instrumenta cada chamada Python e inflaciona artificialmente funções pequenas.
- **Janela de amostragem de 30 segundos vs. perfil de vários minutos?** 30 segundos a ~100 Hz geram ~3 mil amostras — rápido o bastante para iterar hipóteses com agilidade e denso o suficiente para enxergar faixas >1% de CPU; janelas maiores só ajudam em travamentos periódicos raros (como pausas de GC).

### Erros Comuns e Anti-Padrões

- Descartar um hotspot de 3% de CPU no flamegraph de um scheduler single-threaded como 'pequeno demais para importar' sem checar se ele dispara contenção de GIL, sincronização CUDA ou amplificação de fila.
- Fazer profiling de um servidor ocioso ou em cold-start, poluindo o flamegraph com carregamento de pesos e compilação JIT em vez de agendamento em regime permanente.

### Conexões no Cérebro

- **[confirms] philosophy-design** (designing-for-performance): Ilustra diretamente a disciplina de medição empírica de Ousterhout: faça profiling antes de chutar, isole o caminho quente específico e meça de novo após a correção.
- **[confirms] pragmatic-programmer** (the-basic-tools): Reforça o princípio de PRAG de manter ferramentas CLI diagnósticas simples e afiadas (`py-spy`) à mão para descoberta rápida de causa raiz.

---

## 3. Eliminando Book-Keeping de CUDA IPC por Tensor com um Cache `dict` Python de 16 Linhas

- **Seção original:** Avoiding book-keeping in the hot path with a Python dict
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/modal-multimodal-inference-python-dict#cuda-ipc-pool-handle-caching

> **Em linguagem simples:** Os workers de tokenizer do SGLang compartilham tensores de imagem com o scheduler via fatias zero-copy de CUDA IPC em pools fixos de memória GPU por worker. Chamar `_new_shared_cuda` em todo tensor forçava o PyTorch a recriar `StorageImpl`, registrar eventos CUDA, interagir com o GIL e fazer book-keeping de alocador a cada iteração — resolvido cacheando cada handle imutável de pool uma única vez em um `dict` Python com leituras sem lock.

### Teoria Completa e Raciocínio

Assim como a memória virtual na CPU, alocações de memória de dispositivo em CUDA pertencem por padrão a um único processo do sistema operacional. Como o SGLang executa workers de tokenizer em processos separados para pré-processar entradas multimodais em tensores enquanto o scheduler orquestra a inferência na GPU em outro processo, tensores grandes já na GPU precisam cruzar a fronteira entre processos sem cópias caras. O SGLang resolve isso com CUDA Interprocess Communication (IPC): cada worker de tokenizer possui seu próprio pool de memória GPU, cada tensor é uma fatia desse pool, e os metadados enviados ao scheduler identificam cada tensor pelo handle IPC do pool somado a um offset dentro do pool.

Revisar o código à luz do flamegraph revelou um erro clássico de escala. Durante o hashing de features multimodais, o scheduler chamava `torch.UntypedStorage._new_shared_cuda` para cada tensor individual — reabrindo o mesmo conjunto pequeno de handles de pool repetidamente a cada iteração do scheduler, apenas para descartar o objeto de storage ao fim da iteração. O trabalho no host escalava, portanto, com `entradas × iterações` em vez do número constante de pools de workers (`uma chamada por pool`).

Um detalhe essencial: o custo não estava na API de baixo nível do driver CUDA, onde reaberturas repetidas de handles IPC são baratas por serem baseadas em contagem de referências. Na verdade, os milissegundos perdidos vinham do wrapper do PyTorch em torno de `_new_shared_cuda`: alocação de um novo `StorageImpl`, registro de eventos CUDA, interação com o GIL do Python e book-keeping do alocador do PyTorch — tudo acontecendo bem no caminho quente do scheduler.

A correção — batizada com pompa de 'CUDA IPC Pool Handle Cache' — é um `dict` Python de 16 linhas (`_pool_storage_cache`) combinado a um `threading.Lock()` (`_pool_cache_lock`). Como os pools de memória GPU dos workers nunca são realocados, não é necessária nenhuma invalidação de cache. As buscas usam a chave `(pool_device_index, tuple(pool_handle))` com double-checked locking: o caminho rápido de leitura executa `_pool_storage_cache.get(cache_key)` sem adquirir lock algum, e o lock só entra em cena no raríssimo cache miss para chamar `torch.UntypedStorage._new_shared_cuda(*pool_handle)` uma única vez e gravar no cache.

### Princípio e Regra

- **Faça Inicialização em Nível de Pool Uma Única Vez, Nunca por Fatia:** Quando tensores ou buffers são fatias de pools de memória compartilhada de longa duração, memorize o storage aberto do pool indexado pela identidade imutável do pool usando leituras sem lock e double-checked locking. *(Separar a vinculação de recurso O(pools) do fatiamento por offset O(tensores) elimina alocações repetidas do wrapper do framework, viagens ao GIL e overhead de registro de eventos do loop quente.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Alocações de memória CUDA pertencem por padrão a um único processo; o SGLang separa workers de tokenizer e o scheduler entre processos e usa CUDA IPC para compartilhar tensores grandes na GPU sem cópias.
- Cada worker tem seu próprio pool de memória GPU; cada tensor é uma fatia identificada pelo handle do pool e um offset.
- Antes, o scheduler chamava `_new_shared_cuda` em todo tensor e descartava ao fim da iteração — trabalho escalando com número de entradas no pool e iterações em vez de uma chamada por pool ('Faça uma vez, não repita!').
- No nível da API CUDA, aberturas repetidas são baratas (contagem de referências); a maior parte do overhead vem do wrapper PyTorch: novo `StorageImpl`, registro de eventos CUDA, interação com o GIL e book-keeping do alocador.
- Os pools nunca são realocados, logo invalidação de cache é desnecessária; escritas são muito raras e somente escritas adquirem `_pool_cache_lock`.
- O código exato usa `_pool_storage_cache: dict = {}`, `_pool_cache_lock = threading.Lock()`, chave `(pool_device_index, tuple(pool_handle))`, double-checked locking e `torch.UntypedStorage._new_shared_cuda(*pool_handle)`.

**O que inferimos para engenharia:**
- Se uma arquitetura futura redimensionar, reiniciar ou realocar dinamicamente os pools de workers de tokenizer (ex.: autoscaling ou recuperação após crash de worker), o invariante de 'sem invalidação' quebra — exigindo um epoch/geração na chave do cache ou limpeza/LRU no encerramento do worker para evitar vazamento de mapeamentos IPC obsoletos.
- A mesma armadilha de 'API C/SO barata encapsulada em ciclo de vida caro de objeto Python' surge com frequência em pipelines PyTorch/NumPy/Arrow/FFI (ex.: reencapsular regiões mmap, buffers pinned ou descritores de arquivo dentro de loops internos).

*O código abaixo reproduz a implementação exata de 16 linhas de `_pool_handle_cache_get` do artigo da Modal acompanhada de um esboço original de uso mostrando como o fatiamento por tensor reutiliza o storage cacheado sem chamar `_new_shared_cuda` novamente.*

### Exemplo Prático: CUDA IPC Pool Handle Cache da Modal (`_pool_handle_cache_get`) e Reúso de Fatias

- **Cenário:** Vários workers de tokenizer enviam milhares de descritores de tensores de imagem multimodal `(pool_device_index, pool_handle, byte_offset, shape, dtype)` por segundo ao scheduler do SGLang.
- **Implementação:** Abra o handle IPC do pool de cada worker uma única vez via double-checked locking em `_pool_storage_cache` (sem lock nos acertos) e construa cada view de tensor diretamente a partir do `UntypedStorage` cacheado em seu offset.

```text
import threading
import torch

# Exact implementation from Modal's article (merged in sgl-project/sglang#21418)
_pool_storage_cache: dict = {}
_pool_cache_lock = threading.Lock()

def _pool_handle_cache_get(pool_device_index, pool_handle):
    """Open a pool IPC handle once, return cached storage."""
    cache_key = (pool_device_index, tuple(pool_handle))
    storage = _pool_storage_cache.get(cache_key)
    if storage is None:
        with _pool_cache_lock:
            storage = _pool_storage_cache.get(cache_key)
            if storage is None:
                storage = torch.UntypedStorage._new_shared_cuda(
                    *pool_handle
                )
                _pool_storage_cache[cache_key] = storage
    return storage

# Conceptual caller sketch: O(1) dict hit per tensor instead of reopening IPC handle
def view_shared_tensor(pool_device_index, pool_handle, storage_offset, size, stride, dtype):
    storage = _pool_handle_cache_get(pool_device_index, pool_handle)
    return torch.empty(0, dtype=dtype, device=f'cuda:{pool_device_index}').set_(
        storage, storage_offset, size, stride
    )
```

- **Resultado:** Reduz as chamadas a `_new_shared_cuda` de uma por tensor por iteração do scheduler para uma por pool de memória GPU de worker durante toda a vida do servidor.

### Como Aplicar Passo a Passo

1. Audite toda chamada de reconstrução de tensor/buffer entre processos (`_new_shared_cuda`, `frombuffer`, views `mmap`) em loops quentes para checar se escala com itens ou com pools.
2. Verifique o invariante de tempo de vida do pool subjacente: confirme se os pools são alocados estaticamente pela vida do processo ou se podem ser reciclados/liberados.
3. Introduza uma chave composta hashable (ex.: `(device_index, tuple(pool_handle))`) apoiada por um `dict` Python com leituras sem lock e double-checked locking em misses.
4. Se pools de workers puderem reiniciar ou realocar no seu sistema, adicione um ID de geração ou política limitada de despejo para evitar vazamento de mapeamentos de GPU obsoletos.

- **Onde usar:** Pipelines multiprocesso PyTorch/CUDA compartilhando tensores de pools fixos de memória GPU (tokenizers multimodais, dataloaders distribuídos, workers de rollout RL, pools de pré-processamento de visão/áudio).
- **Quando evitar:** Alocações CUDA efêmeras por tensor que são liberadas após cada requisição (fazer cache de handles de memória liberada gera handles inválidos ou impede a liberação de memória na GPU).
- **Verificação:** Assegure via teste unitário ou contador de telemetria que `_new_shared_cuda` é chamado no máximo uma vez por `(pool_device_index, pool_handle)` único ao longo de milhares de fatias de tensores reconstruídas.

### Trade-Offs

- **Cache em dict sem limite e sem invalidação vs. LRU limitado / limpeza explícita de pool?** Sem invalidação, o caminho quente fica reduzido a um único `dict.get()` em velocidade C e é totalmente seguro quando pools duram a vida do servidor, mas exige remoção explícita caso workers escalem para baixo ou reiniciem após falha.
- **Leitura sem lock + double-checked locking vs. sempre adquirir `threading.Lock()`?** No CPython, `dict.get()` é atômico sob o GIL, então pular o lock nos 99,9999% de cache hits evita o custo de aquisição de lock a cada tensor preservando segurança entre threads na escrita rara do primeiro acesso.

### Erros Comuns e Anti-Padrões

- Assumir que uma primitiva C/CUDA é gratuita em Python só porque a chamada no driver usa contagem de referências — ignorando alocação do wrapper Python (`StorageImpl`), interação com o GIL e registro de eventos.
- Aplicar um cache sem limite de handles cegamente a alocações efêmeras por requisição em vez de pools estáticos de longa duração, causando vazamento de VRAM.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (while-you-are-coding): Confirma a atenção à complexidade algorítmica de PRAG: reduzir trabalho no host de O(entradas × iterações) para O(pools) com um dict de 16 linhas supera micro-otimizações complexas.
- **[confirms] philosophy-design** (modules-should-be-deep): Mostra uma otimização interna profunda e enxuta: `_pool_handle_cache_get` esconde concorrência e reúso de handles IPC atrás de um helper de dois argumentos sem mudar a superfície de API para quem chama.

---

## 4. Benchmarks Ponta a Ponta na H100, Acoplamento Input-Decode e Adoção no SGLang v0.5.10

- **Seção original:** Measuring end-to-end outcomes, Decode latency improved too! & Released in SGLang
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/modal-multimodal-inference-python-dict#end-to-end-gains-and-decode-coupling

> **Em linguagem simples:** Flamegraphs sozinhos nunca provam ganho ponta a ponta — então a Modal refez o benchmark do `Qwen2.5-VL-3B-Instruct` em uma única H100 e mediu +16,2% de vazão, -13,2% no TTFT médio, -14,9% no E2E p99 e uma queda surpreendente de -17,2% no TPOT de decode causada por mixed-chunk scheduling e pelo scheduler single-threaded. A correção entrou no SGLang v0.5.10 (`sgl-project/sglang#21418`).

### Teoria Completa e Raciocínio

A Modal reforça uma disciplina central da engenharia de performance: flamegraphs são ótimos para depuração, mas nunca garantem ganho ponta a ponta no sistema. Voltando ao benchmark do cliente (`Qwen2.5-VL-3B-Instruct` em uma única GPU H100), ativar o CUDA IPC Pool Handle Cache trouxe ganhos amplos de dois dígitos em vazão, latência média e caudas p99: a vazão subiu de 22,2 para 25,7 req/s (+16,2%); o TTFT médio caiu de 965 para 838 ms (-13,2%) e o TTFT p99 de 2058 para 1819 ms (-11,6%); o TPOT médio caiu de 72 para 60 ms (-17,2%) e o ITL p99 de 627 para 556 ms (-11,4%); e a latência ponta a ponta caiu de 1979 para 1768 ms na média (-10,6%) e de 4309 para 3666 ms no p99 (-14,9%).

Um resultado parece paradoxal à primeira vista: o tempo médio por token de saída (TPOT) caiu 17,2% (72 ms → 60 ms) mesmo com o cache vivendo 100% no caminho de entrada/prefill (`process_input_requests -> hash_feature`). A Modal explica dois mecanismos acoplados por trás desse ganho cruzado. Primeiro, com mixed-chunk scheduling ativado, tokens de prefill e tokens de decode compartilham o mesmo batch na GPU — logo atrasar o preparo dos elementos de prefill atrasa diretamente os decodes que viajam naquele batch.

Segundo — e mais profundo — o scheduler do SGLang faz tudo em uma única thread: receber e preparar requisições entrantes, montar batches e despachá-los para a GPU. Em um loop single-threaded de despacho, 'lentidão em qualquer lugar significa lentidão em todo lugar'. Cada milissegundo queimado dentro de `process_input_requests` é um milissegundo sem despachar o próximo batch de decode à GPU, inflacionando a latência inter-token (ITL) e o TPOT de todas as gerações ativas.

Embora o benchmark tenha usado `Qwen2.5-VL-3B-Instruct`, a Modal destaca que a melhoria vale para qualquer modelo multimodal servido pelo transporte CUDA IPC do SGLang, e que os ganhos escalam com o volume total de entradas multimodais. O patch foi integrado no PR `sgl-project/sglang#21418`, lançado no SGLang `v0.5.10`, e pode ser ativado ao usar CUDA IPC com `export SGLANG_USE_IPC_POOL_HANDLE_CACHE=1`.

### Princípio e Regra

- **Meça Todos os SLIs de Serving — Correções de Entrada Frequentemente Destravam o Decode:** Valide sempre otimizações de inferência ponta a ponta cobrindo vazão, prefill (TTFT), decode (TPOT/ITL) e cauda p99, pois batching compartilhado e schedulers single-threaded acoplam fases aparentemente independentes. *(Micro-métricas como porcentagem de amostras de CPU não preveem dinâmica de filas nem atrasos cruzados de despacho; suítes de SLIs ponta a ponta capturam tanto o ganho direto no prefill quanto o alívio indireto no decode e na cauda.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Flamegraphs ajudam a depurar mas não garantem ganho ponta a ponta; validado com `Qwen2.5-VL-3B-Instruct` em uma única H100.
- Resultados exatos do benchmark (Handle Cache OFF → ON): Vazão 22,2 → 25,7 req/s (+16,2%), TTFT médio 965 → 838 ms (-13,2%), TTFT p99 2058 → 1819 ms (-11,6%), TPOT médio 72 → 60 ms (-17,2%), ITL p99 627 → 556 ms (-11,4%), E2E médio 1979 → 1768 ms (-10,6%), E2E p99 4309 → 3666 ms (-14,9%).
- A latência de decode (TPOT) caiu 17% apesar da correção ser só no caminho de entrada/prefill por dois motivos: (1) mixed-chunk scheduling compartilha batches entre tokens de prefill e decode, e (2) o scheduler single-threaded do SGLang faz com que 'lentidão em qualquer lugar signifique lentidão em todo lugar' — tempo em `process_input_requests` atrasa o despacho do próximo batch.
- Aplica-se a qualquer modelo multimodal usando o transporte CUDA IPC do SGLang; benefícios escalam com o total de entradas multimodais.
- Enviado via PR `sgl-project/sglang#21418`, incluído no SGLang `v0.5.10`, habilitado via `export SGLANG_USE_IPC_POOL_HANDLE_CACHE=1`.

**O que inferimos para engenharia:**
- Como o SGLang protegeu o recurso atrás de uma variável de ambiente opt-in (`SGLANG_USE_IPC_POOL_HANDLE_CACHE=1`) na `v0.5.10`, times em produção que atualizarem o SGLang para VLMs precisam verificar explicitamente se a flag está configurada nos manifestos de deploy — atualizar apenas a versão do pacote não ativa o ganho enquanto permanecer opt-in.
- Ao diagnosticar picos repentinos de TPOT/ITL em clusters de produção com mixed-chunk scheduling, engenheiros devem correlacionar os picos com rajadas de requisições multimodais entrantes (batches de imagens/documentos) em vez de olhar apenas para concorrência ativa de decode ou despejo de KV cache.

*O script de rollout e verificação A/B abaixo é um blueprint operacional original envolvendo a variável exata do SGLang v0.5.10 (`SGLANG_USE_IPC_POOL_HANDLE_CACHE=1`) com um gate ponta a ponta de 7 SLIs.*

### Exemplo Prático (Exemplo Criado para Ensino): Ativando e Validando em A/B `SGLANG_USE_IPC_POOL_HANDLE_CACHE` no SGLang v0.5.10+

- **Cenário:** Você está atualizando um cluster VLM de produção (`Qwen2.5-VL-3B-Instruct` ou outro modelo multimodal em H100s) para o SGLang `v0.5.10+` e quer prova controlada nos sete SLIs de serving antes do rollout global.
- **Implementação:** Execute tráfego multimodal idêntico contra o mesmo build SGLang `v0.5.10` com `SGLANG_USE_IPC_POOL_HANDLE_CACHE=0` (baseline) vs. `=1` (candidato), capturando vazão, TTFT médio/p99, TPOT médio, ITL p99 e E2E médio/p99.

```text
# Production rollout flag (requires SGLang >= v0.5.10, PR sgl-project/sglang#21418)
export SGLANG_USE_IPC_POOL_HANDLE_CACHE=1

# Launch SGLang server with CUDA IPC transport enabled
python3 -m sglang.launch_server \
  --model-path Qwen/Qwen2.5-VL-3B-Instruct \
  --host 0.0.0.0 --port 30000

# Controlled A/B Verification Gate (compare OFF=0 vs ON=1 on identical VLM traffic):
# [1] Throughput (req/s) : expect significant gain on image-heavy workloads (Modal: +16.2%)
# [2] TTFT mean & p99    : verify prefill dispatch relief (Modal: -13.2% / -11.6%)
# [3] TPOT mean & ITL p99: verify cross-phase decode relief (Modal: -17.2% / -11.4%)
# [4] E2E mean & p99     : verify user-perceived latency win (Modal: -10.6% / -14.9%)
# [5] Output correctness : confirm identical image hashes / KV cache hit parity
```

- **Resultado:** Confirma ganhos reais ponta a ponta no seu mix exato de tráfego VLM e evita má configuração silenciosa onde a flag foi esquecida após atualizar para a `v0.5.10`.

### Como Aplicar Passo a Passo

1. Atualize o SGLang para `v0.5.10` ou superior (contendo o PR `sgl-project/sglang#21418`) ao servir modelos multimodais sobre CUDA IPC.
2. Configure explicitamente `export SGLANG_USE_IPC_POOL_HANDLE_CACHE=1` no startup do contêiner / manifestos de deploy.
3. Faça benchmark OFF vs. ON sob sua distribuição exata de requisições multimodais (quantidade de imagens, resoluções, concorrência), medindo os 7 SLIs: vazão, TTFT médio/p99, TPOT médio, ITL p99 e E2E médio/p99.
4. Verifique a taxa de acerto do KV cache e a paridade de saída antes de expandir para todas as réplicas.

- **Onde usar:** Qualquer implantação de SGLang `v0.5.10+` servindo VLMs multimodais sobre CUDA IPC, especialmente cargas com alta taxa de chegada de imagens/frames por segundo.
- **Quando evitar:** Implantações de LLMs somente de texto (que não passam pela reconstrução CUDA IPC de `hash_feature` de imagens) ou configurações que não utilizam transporte CUDA IPC.
- **Verificação:** Verifique se `SGLANG_USE_IPC_POOL_HANDLE_CACHE=1` está presente no ambiente do scheduler ativo (`/proc/${scheduler_pid}/environ`) e confirme ganhos ponta a ponta tanto nas métricas de prefill (TTFT) quanto de decode (TPOT/ITL).

### Trade-Offs

- **Flag de ambiente opt-in vs. habilitado por padrão no primeiro release?** Lançar atrás de `SGLANG_USE_IPC_POOL_HANDLE_CACHE=1` na `v0.5.10` reduz o risco de bugs de borda no ciclo de vida de CUDA IPC para usuários existentes, ao custo de exigir que operadores ativem a flag explicitamente para colher o ganho de >10%.
- **Mixed-chunk scheduling (batches compartilhados prefill+decode) vs. prefill/decode desagregado?** O mixed-chunk scheduling maximiza a utilização da GPU em nó único sem overhead de transferência de KV entre nós, mas acopla fortemente travamentos de prefill no scheduler ao TPOT e ITL de decode — tornando a eficiência de prefill no host duplamente crítica.

### Erros Comuns e Anti-Padrões

- Encerrar a validação de performance após ver um flamegraph mais limpo sem medir vazão ponta a ponta, TTFT, TPOT, ITL e latências de cauda p99.
- Assumir que uma regressão de latência de decode (TPOT/ITL) só pode vir de código do caminho de decode, ignorando travamentos do scheduler single-threaded e acoplamento via mixed-chunk prefill.

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (architecture-characteristics-defined): Confirma a visão sistêmica de características de performance em FSA2: gargalos em um componente se propagam por todos os percentis de latência (TTFT, TPOT, ITL, E2E p99) quando compartilham um caminho crítico single-threaded.
- **[updates] ai-engineering** (inference-optimization): Fornece benchmarks concretos de 2026 em H100 para serving multimodal mostrando que corrigir um único bug de cache IPC no host melhora simultaneamente TTFT (-13,2%) e TPOT (-17,2%).

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected Process Architecture Diagram) — Topologia Multiprocesso do SGLang: Scheduler Single-Threaded Controlando Forward Passes na GPU

- **O que mostra:** Quatro grupos de processos na CPU — `Server I/O Process`, múltiplos `Tokenizer Processes` empilhados em paralelo, `Detokenizer Process` e `Scheduler Process` — ligados em anel via `IPC`, com uma fronteira tracejada CPU/GPU abaixo da qual `Model Forward Passes` são alimentados exclusivamente pelo `Scheduler Process`.
- **Como ler:** Acompanhe requisições entrantes de `Server I/O Process` → `Tokenizer Processes` paralelos (que colocam tensores multimodais em pools de memória GPU por worker) → via `IPC` até o `Scheduler Process` single-threaded → cruzando a fronteira CPU/GPU para `Model Forward Passes`, voltando pelo `Detokenizer Process` até `Server I/O Process`.
- **Insight central:** Mesmo com workers de tokenizer em paralelo e uma GPU H100 rápida, o `Scheduler Process` single-threaded é o único ponto de estrangulamento controlando cada forward pass na GPU — logo qualquer travamento de CPU ali bloqueia tanto prefill quanto decode para todas as requisições em voo.

```text
CPU
+--------------------+         IPC         +----------------------+
| Server I/O Process |<------------------->| Tokenizer Processes  |
+--------------------+                     |  (parallel workers)  |
          ^                                +----------+-----------+
          |                                           |
          | IPC                                   IPC | (CUDA IPC handle+offset)
          v                                           v
+--------------------+         IPC         +----------------------+
|Detokenizer Process |<------------------->|  Scheduler Process   | <-- SINGLE-THREADED
+--------------------+                     | (process_input_reqs) |     BOTTLENECK!
- - - - - - - - - - - - - - - - - - - - - - - - - - - | - - - - - - - - - - - - - CPU/GPU
GPU                                                   |
                                                      v
                                           +----------------------+
                                           | Model Forward Passes |
                                           |  (Prefill & Decode)  |
                                           +----------------------+
```

### Figure 2 (Inspected Before vs. After CUDA IPC Diagrams) — Abertura de Handles CUDA IPC: O(tensores × iterações) Antes vs. O(pools) Depois

- **O que mostra:** Contrasta o desenho anterior — no qual cada mensagem `Handle + offset` de tensor vinda do `Tokenizer Process` dispara uma nova chamada `_new_shared_cuda()` no `Scheduler Process` — contra o desenho com cache onde `_pool_storage_cache` abre o handle de cada pool de worker uma única vez e atende todas as fatias seguintes via busca O(1) em dicionário.
- **Como ler:** Compare o número de chamadas `_new_shared_cuda()` à direita: em ANTES, 5 offsets de tensor causam 5 reconstruções do wrapper PyTorch (`StorageImpl` + registro de eventos + GIL + rastreamento do alocador); em DEPOIS, N offsets de tensor compartilham 1 abertura cacheada por pool de worker.
- **Insight central:** Handles de pool são estáticos por processo worker enquanto offsets de tensor chegam a cada imagem; cachear por `(pool_device_index, tuple(pool_handle))` transforma overhead repetido do wrapper PyTorch por tensor em configuração única O(pools).

```text
BEFORE (scales with tensors x iterations):
+-------------------+   Handle + offset #1  +---------------------------+
|                   |---------------------->| _new_shared_cuda() [slow] |
| Tokenizer Process |   Handle + offset #2  | _new_shared_cuda() [slow] |  Scheduler
| (1 GPU Mem Pool)  |---------------------->| _new_shared_cuda() [slow] |  Process
|                   |   Handle + offset #N  | _new_shared_cuda() [slow] |
+-------------------+---------------------->+---------------------------+
  (Each call pays: fresh StorageImpl + CUDA event + GIL + allocator book-keeping)

AFTER (scales with # of pools = 1 per worker):
+-------------------+   Handle + offset #1..N  +----------------------------------+
| Tokenizer Process |=========================>| _pool_storage_cache.get(key)     |
| (1 GPU Mem Pool)  |                          |  ├─ Miss (1x): _new_shared_cuda()|
+-------------------+                          |  └─ Hit  (Nx): O(1) lock-free    |
                                               +----------------------------------+
```

## Benchmark e Comportamento Multimodal no SGLang: Handle Cache OFF vs. Handle Cache ON (Qwen2.5-VL-3B-Instruct, 1× H100)

| Métrica / Dimensão | Handle Cache OFF | Handle Cache ON | Delta Medido / Efeito |
| --- | --- | --- | --- |
| Vazão (req/s) | 22,2 req/s | 25,7 req/s | +16,2% maior vazão de requisições |
| TTFT (média / p99) | 965 ms / 2058 ms | 838 ms / 1819 ms | -13,2% média / -11,6% p99 |
| Latência de Decode (TPOT média / ITL p99) | 72 ms / 627 ms | 60 ms / 556 ms | -17,2% TPOT / -11,4% ITL p99 |
| Latência E2E (média / p99) | 1979 ms / 4309 ms | 1768 ms / 3666 ms | -10,6% média / -14,9% p99 |
| Complexidade e perfil de `_new_shared_cuda` | O(entradas × iterações); >3% CPU total do scheduler (~25% de `hash_feature`) | O(pools) (1× por pool); `dict.get()` sem lock no hit | Hotspot sumiu; amostras de input caíram >50% |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#inference-optimization** (2026-05-04): Atualiza o playbook de otimização de inferência de AIE com evidência de serving multimodal de 2026: overhead do scheduler Python no host em caminhos novos de VLMs (`hash_feature` → book-keeping do wrapper CUDA IPC no PyTorch) pode travar a vazão na H100 e inflar tanto TTFT (-13,2%) quanto TPOT (-17,2%) até ser amortizado com um cache simples de handles de pool.
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-05-04): Confirma os princípios de medir antes de otimizar e focar no caminho crítico de Ousterhout: um flamegraph de 30 segundos com `py-spy` expôs um gargalo de wrapper no host (>3%) dentro do loop crítico de despacho do SGLang cuja correção de 16 linhas rendeu +16,2% de vazão — provando que profiling barato vence otimização especulativa de kernels.
- **[CONFIRMS] fundamentos-arq#architecture-characteristics-defined** (2026-05-04): Confirma a visão sistêmica de características de performance em FSA2: quando prefill e decode compartilham um scheduler single-threaded e batches mixed-chunk, travamentos de host no hashing de entrada degradam o TPOT de decode (-17,2%) e o E2E p99 (-14,9%), exigindo validação ponta a ponta dos SLIs.
- **[CONFIRMS] pragmatic-programmer#while-you-are-coding** (2026-05-04): Confirma a disciplina de complexidade algorítmica de O Programador Pragmático: reduzir a reabertura repetida de handles IPC entre processos de O(entradas × iterações) para O(pools) com um único `dict` Python e double-checked locking gera ganhos desproporcionais sem inchaço arquitetural.
