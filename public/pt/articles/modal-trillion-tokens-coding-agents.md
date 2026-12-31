# ART-24 · Como servir trilhões de tokens para agentes de código de trilhões de parâmetros

> Como a Modal escalou o Kimi K2.6 de 1T de parâmetros da Moonshot AI em GPUs B200 com 2,8x mais interatividade por usuário e 5,6x mais vazão por GPU — combinando TP4, decodificação especulativa DFlash customizada, quantização FP8/NVFP4 validada por evals, HiCache L2 e roteamento stateful sub-Poisson ciente de KV.

- **Autor / Organização:** Janelle Cai, Charles Frye, James Liu, Timothy Feng, Richard Gong · Modal
- **Publicado em:** 2026-09-23
- **Trilha:** Engenharia de Performance
- **Fonte Original:** https://modal.com/blog/trillion-tokens-trillion-parameters
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/modal-trillion-tokens-coding-agents
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 18/22 extracted (3 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Servir modelos de trilhões de parâmetros para agentes de código de forma ingênua colapsa acima de ~6 usuários concorrentes por réplica, entregando interatividade lenta e economia inviável de GPU porque sessões agênticas têm razão extrema de 200:1 entre entrada e saída (~100k tokens de entrada / ~500 de saída), a largura de banda de HBM estrangula o decode, a capacidade de HBM limita a concorrência do KV cache e o hashing consistente sem estado gera caudas Poisson invariantes à escala e 'prefills lamentavelmente frios' na frota.
- **Público-alvo:** Engenheiros de sistemas de ML, engenheiros de performance de inferência, arquitetos de sistemas distribuídos e times de plataforma que operam ou avaliam serving próprio de LLMs de alta vazão para agentes de código e fluxos multi-turno de contexto longo.
- **Argumento central:** Inferência economicamente viável para agentes de código de trilhões de parâmetros exige remover gargalos em ordem estrita: entender primeiro a estrutura de sessões com sobreposição de prefixo 200:1, maximizar a interatividade em uma única réplica (domínios NVLink compactos TP4 + decodificação especulativa DFlash ajustada ao domínio), recuperar e hierarquizar a capacidade de KV cache sem degradar qualidade (limpeza de buffers HBM + quantização FP8/NVFP4 validada por evals + HiCache L2 em RAM de CPU) e, por fim, trocar o hashing sem estado por roteamento stateful ciente de carga e de KV que fatia sessões concorrentes pesadas ('thicc sessions') e protege caches quentes em scale-ups.
- **Progressão:** O artigo evolui da anatomia da carga de trabalho (Transformers MoE com atenção híbrida, NVFP4 em Blackwell, torres de prefixo multi-turno 200:1), para otimização de interatividade em réplica única (Lei de Little, domínios NVLink de 4–8 GPUs vs. NVL72, decodificação especulativa DFlash customizada, prova controlada TP4 vs. TP8), para expansão do KV cache (limpeza de HBM, quantização FP8/NVFP4 guiada por evals, HiCache L2), para roteamento stateful em múltiplas réplicas (limites Poisson do hashing, divisão de sessões concorrentes, alocação ciente de carga e preservação de cache em scale-ups), encerrando com armadilhas de benchmarking ('Science is a liar sometimes').

### Como Explicar para Humanos

Pense em servir um agente de código como operar uma cozinha de alta velocidade onde cada mesa reenvia sempre a mesma bandeja gigante de 200 itens mais um prato pequeno novo. Primeiro deixe um único cozinheiro voando em uma bancada compacta (TP4 + decodificação especulativa prevendo 5–6 tokens à frente), depois tire entulho da bancada, compacte ingredientes (FP8/NVFP4) e crie uma prateleira próxima (HiCache em RAM) para picos não forçarem tudo do zero. Só quando uma estação voa você troca a distribuição aleatória de mesas por um maitre inteligente que monitora a carga real e divide mesas barulhentas.

### Como Operacionalizar em LLMs

Aplique este playbook sempre que projetar, ajustar ou diagnosticar inferência de LLMs em produção para agentes de código ou sessões longas multi-turno: (1) ancore benchmarks em trajetórias realistas com razão 200:1 de prefixo e ablações controladas; (2) priorize interatividade primeiro em domínios NVLink compactos de 4–8 GPUs (valide TP4 vs. TP8 empiricamente em vez de assumir que mais HBM vence); (3) treine/ajuste especuladores que reutilizam representações (DFlash) sobre IDs brutos de tokens para evitar divergência de retokenização; (4) recupere HBM com pré-alocação de buffers, quantização FP8 de KV/drafter e NVFP4 de shared experts validada por evals e cache L2 em RAM de CPU (HiCache) para transformar penhascos de HBM em declives suaves; e (5) troque hashing sem estado por roteamento sub-Poisson ciente de KV que quebra sessões concorrentes ('thicc sessions'), aloca novas sessões por requisições em execução + uso de KV e evita despejo de 1/N do cache em scale-ups.

## Princípios Centrais

- **Modele a Estrutura de Prefixos da Sessão, Não Contagens Planas de Tokens:** Tráfego de agentes de código é uma torre de prefixos multi-turno (200:1 entrada/saída, ~100k→500 tokens) onde os tokens do turno 1 se repetem T vezes; otimizar inferência é governar o trade-off entre recomputação e estado de KV cache.
- **Maximize Interatividade Primeiro em Domínios NVLink Compactos:** Otimize a velocidade de decode por usuário antes de escalar vazão: turnos rápidos em malha fechada aumentam a vazão indiretamente, réplicas NVLink de 4–8 GPUs em um único host igualam a eficiência de pico por GPU sem a rigidez do NVL72 e testes empíricos superam contas brutas de HBM (TP4 venceu TP8 só-prefill).
- **Trate Decodificação Especulativa como um Acelerador Aprendido Customizado:** Rompa a barreira de banda de HBM no decode com especuladores que reutilizam o estado do alvo (DFlash) ajustados sobre IDs brutos de tokens de produção — obtendo ganhos inteiros sobre a repetição de código e chat templates sem alterar a distribuição do modelo alvo.
- **Recupere, Quantize (com Evals) e Hierarquize a Capacidade de KV Cache:** Elimine desperdício de buffers em HBM primeiro, aplique quantização com perda FP8/NVFP4 apenas atrás de evals rigorosos de qualidade e adicione cache L2 em RAM de CPU (HiCache) para transformar penhascos de despejo de HBM em declives suaves sob pico.
- **Troque Hashing de Sessão Sem Estado por Roteamento Ciente de Carga e KV:** Hashing uniforme obedece à variância Poisson invariante à escala e quebra sob sessões concorrentes pesadas ('thicc sessions') e remapeamento de 1/N em scale-ups; performance sub-Poisson exige dividir sessões quentes, alocar novas sessões por requisições ativas + uso de KV e preservar caches quentes ao escalar.
- **Toda Métrica de Inferência É Sistema × Dados da Carga:** Como tamanho de saída, proporção código/prosa e edições retroativas alteram TPM/GPU, aceitação especulativa e CHR sem mudar uma linha de código, combine traces fiéis à produção com ablações controladas de laboratório para isolar ganhos causais.

---

## 1. Anatomia da Carga e do Modelo de Sequência: Transformers MoE Híbridos, NVFP4 e Sessões com Razão 200:1

- **Seção original:** How to serve trillions of tokens... / First, understand the workload. / To optimize UX and cost-performance, you must understand the structure of these sequences across requests.
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/modal-trillion-tokens-coding-agents#coding-agent-workload-anatomy

> **Em linguagem simples:** Servir um modelo de agente de código de 1 trilhão de parâmetros só fecha a conta na escala de trilhões de tokens e não se parece com chat genérico: cada turno envia ~100k tokens de entrada sobrepostos para gerar ~500 tokens de saída (razão 200:1), tornando o gerenciamento de KV cache — e não FLOPs brutos — o problema central de engenharia.

### Teoria Completa e Raciocínio

A Modal enquadra a inferência para agentes de código em duas exigências simultâneas: performance *relativa* altíssima (capturar grande fração da 'velocidade da luz' do hardware) e performance *absoluta* extrema (Tensor Cores na escala de petaFLOP/s acessando trilhões de pesos de ponto flutuante várias vezes por segundo, mesmo para uma única requisição). Como os custos fixos de hardware e engenharia são altos, serviços economicamente viáveis hoje só fecham a conta na escala de trilhões de tokens de entrada e saída — escala operada pela Modal em Shared/Dedicated Endpoints e via roteadores como OpenRouter e Vercel AI Gateway. Usando o Kimi K2.6 da Moonshot AI como caso principal (cujos fundamentos valem diretamente para modelos mais novos como o Kimi K3), as otimizações entregaram ganho de 2,8x em interatividade por usuário e 5,6x em eficiência de vazão por réplica entre usuários.

Por baixo dos panos, modelos de fronteira para código são redes neurais Transformer de atenção híbrida e Mixture-of-Experts (MoE), pré-treinadas com predição mascarada não supervisionada e pós-treinadas principalmente por reforço de correção de software. A atenção executa o cálculo entre tokens, enquanto multiplicações matriciais esparsas em bloco dinamicamente roteadas (MoE) fazem a maior parte do cálculo por token. O serving autorregressivo encadeia forward passes paralelos de *prefill* (preenchendo o estado interno, medidos por TTFT) com forward passes sequenciais de *decode* (gerando tokens de saída, medidos por TPS), embora passes mistos embaralhem a nomenclatura e medições no cliente vs. servidor gerem confusão constante. O cálculo por token se amortiza via batching de sequências, enquanto o cálculo entre tokens se amortiza com cache de estado interno — ainda chamado de KV cache mesmo em modelos como o Kimi sem chaves e valores separados.

O Kimi K2.6 armazena a maioria de seus ~1 trilhão de parâmetros em inteiros de 4 bits (INT4), mas a Modal o serve em ponto flutuante de 4 bits (FP4). Como 4 bits oferecem apenas 16 valores distintos, é necessário um formato de micro-escala por bloco: a Modal escolheu o **NVFP4**, que tem suporte nativo em escala petaFLOP/s nos Tensor Cores das GPUs Nvidia Blackwell (B200 e B300). Todos os resultados publicados são em B200 (com frota preparada também para B300, que se comporta de forma semelhante porém suporta mais concorrência por ter mais HBM para cache), sobre a engine open-source **SGLang** com patches devolvidos ao projeto.

Servir o Kimi K2.6 de forma ingênua em tráfego de agente de código colapsa rapidamente acima de 6 usuários concorrentes, com interatividade ruim mesmo antes do pico. A causa está na estrutura entre requisições: turnos do usuário, saídas do modelo e chamadas de ferramentas empilham uma 'torre' onde a entrada do turno T é todo o histórico dos turnos 1..T-1 mais os tokens novos. Ao longo de dezenas de turnos, a carga central da Modal exibiu **razão entrada/saída de 200:1** (~100k tokens de entrada vs. ~500 de saída por requisição) e sobreposição altíssima de prefixo — os tokens do turno 1 são processados T vezes até o turno T. Fazer cache elimina recomputação linear, mas introduz estado que cresce linearmente e passa a ditar memória, taxa de acerto e roteamento.

### Princípio e Regra

- **Profile o Formato das Sessões Antes de Mexer na Engine:** Meça a razão de tokens entrada/saída, profundidade de turnos, sobreposição de prefixo e TTFT/TPS no servidor vs. cliente antes de otimizar qualquer stack de serving de LLM. *(Uma carga de agente de código 200:1 com sobreposição de prefixo comporta-se de forma radicalmente diferente de sumarização 2:1 ou chat de turno único: retenção de KV cache domina custo e latência muito mais do que FLOPs brutos de prefill.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Autores: Janelle Cai, Charles Frye, James Liu, Timothy Feng e Richard Gong (Members of Technical Staff na Modal), publicado em 23 de setembro de 2026.
- Otimizações no Kimi K2.6 da Moonshot AI escalaram a réplica em 2,8x por usuário (interatividade) e 5,6x entre usuários (eficiência de vazão); um serviço em produção processou centenas de bilhões de tokens/dia e trilhões no acumulado.
- O Kimi K2.6 tem ~1T de pesos armazenados majoritariamente em INT4, servidos pela Modal em FP4 micro-escalado NVFP4 em Tensor Cores Blackwell B200/B300 (todos os resultados em B200; B300 similar com mais concorrência por maior HBM), usando SGLang com patches upstream.
- O serving ingênuo colapsa acima de 6 usuários concorrentes; a carga central tem razão entrada/saída de 200:1 (~100k tokens de entrada, ~500 de saída por requisição) em dezenas de turnos, reprocessando os tokens do turno 1 T vezes sem cache.
- Cita 'A Mathematical Framework for Transformer Circuits' da Anthropic (2021) e 'Transformer Inference Arithmetic' de Kipply (2022), destacando que modelos como o Kimi não têm chaves e valores distintos apesar do nome 'KV cache'.

**O que inferimos para engenharia:**
- Com razão 200:1 de entrada/saída, uma queda de apenas 10 pontos percentuais na taxa de acerto do cache de prefixo injeta ~10.000 tokens extras de prefill para cada 500 tokens decodificados — anulando micro-otimizações de decode.
- Padronizar telemetria explícita (`server_ttft_ms`, `client_ttft_ms`, `prefix_overlap_ratio`, `cached_tokens / prompt_tokens`) cedo evita perseguir ruído de rede ou benchmarks incompatíveis de fornecedores.

*O script de profiling de carga abaixo é uma criação original ilustrando como quantificar as métricas exatas da torre de sessões (razão entrada/saída, sobreposição de prefixo e TTFT/TPS servidor vs. cliente) usadas pela Modal.*

### Exemplo Prático (Exemplo Criado para Ensino): Profiler de Carga de Agente de Código: Quantificando Razão 200:1 e Reuso de Prefixo

- **Cenário:** Antes de tunar um deploy SGLang em GPUs Blackwell, um time de plataforma quer verificar se seu tráfego segue o perfil 200:1 com forte reuso de prefixo da Modal ou chat curto de turno único.
- **Implementação:** Agrupe traces anonimizados por ID de sessão para calcular mediana/p95 de tokens de entrada e saída, razão entrada/saída, profundidade de turnos, teto teórico de acerto de cache de prefixo e TTFT/TPS separados no servidor e no cliente.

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

- **Resultado:** Revela imediatamente se a carga está no regime 100:1–200:1 com CHR teórico >90%, onde capacidade de KV cache e roteamento com afinidade dominam o custo de GPU.

### Como Aplicar Passo a Passo

1. Registre trajetórias de turnos por sessão (tamanho de entrada, tamanho de saída, maior prefixo comum com o turno T-1) em uma amostra representativa de tráfego.
2. Separe a telemetria de latência explicitamente em TTFT e TPS de servidor vs. cliente para que rede/gateway nunca poluam a otimização de GPU.
3. Alinhe o formato de pesos ao suporte nativo dos Tensor Cores do acelerador (ex.: FP4 micro-escalado NVFP4 em Blackwell B200/B300) em vez de servir INT4 bruto via dequantização lenta.
4. Rode uma varredura ingênua de concorrência (1, 2, 4, 6, 8+ usuários) em uma réplica para localizar o penhasco exato de colapso antes de otimizar.

- **Onde usar:** Pipelines próprios ou dedicados de inferência de LLM servindo agentes de código, loops de pesquisa profunda ou qualquer fluxo multi-turno com ferramentas e forte acúmulo de contexto.
- **Quando evitar:** Cargas de baixo volume (milhões em vez de bilhões/trilhões de tokens) onde a amortização de engenharia não se paga e endpoints compartilhados gerenciados são muito mais baratos, ou classificação stateless de turno único com prompts minúsculos.
- **Verificação:** Verifique se você possui uma curva baseline de interatividade vs. vazão (tok/s/usuário vs. tok/min/GPU) anotada por usuários concorrentes e conhece sua razão entrada/saída e CHR teórico.

### Trade-Offs

- **Stack dedicado auto-otimizado vs. API genérica multi-tenant?** Otimização própria destrava ganhos de 2,8x–5,6x e quantização/specdec sob medida para a carga, mas só amortiza o custo de engenharia e GPUs em volumes altíssimos (centenas de bilhões a trilhões de tokens).
- **Recomputar tokens de prefixo a cada turno vs. reter estado crescente de KV cache?** Fazer cache evita recomputação acumulada O(T^2) ao longo de T turnos, mas introduz pressão de memória com estado, penhascos de despejo e complexidade de roteamento stateful entre réplicas.

### Erros Comuns e Anti-Padrões

- Fazer benchmark de inferência para agentes de código com prompts sintéticos 1:1 que escondem o gargalo de cache de prefixo 200:1.
- Misturar medições de TTFT/TPS do cliente e do servidor ao comparar engines de inferência ou mudanças de roteamento.

### Conexões no Cérebro

- **[updates] ai-engineering** (inference-optimization): Atualiza o Cap. 9 de AIE com características empíricas de 2026 de cargas de agentes de código MoE de 1T parâmetros (razão 200:1, serving NVFP4 em Blackwell, estado KV em atenção híbrida).
- **[confirms] ai-engineering** (understanding-foundation-models): Confirma como tokenização autorregressiva, esparsidade MoE e mecânica de prefill/decode moldam diretamente latência e uso de hardware em produção.

---

## 2. Otimização Focada em Interatividade, Lei de Little e Domínios NVLink Compactos (TP4 vs. TP8 vs. NVL72)

- **Seção original:** Then, optimize a single replica. / We started by maximizing interactivity. / Tensor parallel was the best parallelism strategy for maximum interactivity.
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/modal-trillion-tokens-coding-agents#interactivity-first-and-replica-sizing

> **Em linguagem simples:** Otimize a velocidade por usuário em uma réplica antes de escalar concorrência ou frota. Contra-intuitivamente, réplicas compactas de 4–8 GPUs em um único host NVLink igualam ou superam domínios gigantes NVL72 de 72 GPUs em interatividade e vazão por GPU — e no Kimi K2.6 em B200, TP4 rodando prefill+decode venceu TP8 rodando apenas prefill.

### Teoria Completa e Raciocínio

A Modal decompôs a otimização do serviço em duas camadas — otimizar uma réplica primeiro e só depois escalar para várias — e dividiu o ajuste de réplica única em dois subproblemas sequenciais: primeiro maximizar *interatividade* (velocidade de decode por usuário, regendo latência) e depois maximizar *vazão* sem perder interatividade. Por um rearranjo da Lei de Little, latência, concorrência (requisições em voo) e vazão são acopladas. Na HBM da GPU, isso cria uma cadeia de dois gargalos: a latência de decode é limitada primeiro pela **largura de banda de HBM** (removida por paralelismo de tensor e decodificação especulativa DFlash), o que transfere o gargalo de concorrência para a **capacidade de HBM** (medida pela Taxa de Acerto de Cache, CHR, onde um a dois noves — 90% a 99% — são factíveis em agentes de código).

Priorizar interatividade ('interactivity-maxxing') compensa em quatro frentes. Primeiro, usuários de agentes de código valorizam e pagam mais por tokens mais rápidos. Segundo, interatividade destrava decodificação especulativa — técnica baseada em aprendizado que segue a 'bitter lesson' de ML ao escalar com dados e computação. Terceiro, sessões de agentes de código operam aproximadamente em **malha fechada (closed-loop)**: após uma resposta terminar, a sessão fica latente fora da inferência durante chamadas de ferramentas (dezenas de ms a segundos, cauda de minutos) ou respostas humanas (segundos a minutos, cauda de horas+). Concluir cada turno mais rápido libera a réplica mais cedo para outras requisições, aumentando a vazão indiretamente junto ao autoscaling rápido.

Quarto — e decisivo operacionalmente — réplicas de máxima interatividade são menores e muito mais fáceis de operar. A interconexão de menor latência da Nvidia, **NVLink**, cobre até 8 GPUs sob um único kernel de SO, enquanto o maior domínio NVLink disponível em larga escala (**NVL72**, 72 GPUs) une **9 subsistemas de SO** em um espaço de endereçamento IMEX multi-nó ('sim, você deve arrepiar'), com oferta restrita e contratos rígidos; passar de 72 GPUs exige IB/RoCE ou Ethernet mais lentos onde a comunicação domina a latência. Benchmarks InferenceX da SemiAnalysis para o Kimi K2.6 NVFP4 em B200 mostram que a maior interatividade ocorre com apenas **8 GPUs** (e 4–8 GPUs em geral) com vazão por GPU comparável. Máquinas Blackwell de 8 GPUs são padrão nos mercados on-demand e spot, e réplicas de 1, 2 ou 4 GPUs podem ser empacotadas no mesmo host físico de 8 GPUs já com pesos e artefatos JIT.

Avaliando as seis estratégias de paralelismo — desagregação prefill-decode (entre passes), pipeline (entre camadas), data (entre sequências), context (entre tokens), expert (entre matmuls numa camada) e tensor (entre linhas/colunas dentro de um matmul, ref. Megatron 2019) — apenas CP, EP e TP dividem trabalho dentro de uma única requisição para melhorar interatividade diretamente, sendo TP o nível mais baixo e mais componível. Empiricamente, 'Tensor Parallelism Is All You Need' se confirmou: atenção com data parallelism aumentou concorrência ao particionar KV cache, mas piorou tanto a latência que a vazão por GPU caiu. Em B200 (180 GB HBM/GPU) com 595 GB de pesos do Kimi K2.6 (1 nybble/peso) e ~72 KB/token de KV em BF16 (`576 elementos × 2 bytes × 61 camadas`), TP1 (-415 GB) e TP2 (-235 GB) não cabem; TP4 deixa 125 GB livres (~31,3 GB/GPU, ~0,45M tokens KV) e TP8 deixa 845 GB (~105,6 GB/GPU, ~3,0M tokens KV — 6x mais cache com 2x hardware). Apesar da folga aparente de HBM no TP8, um teste controlado mostrou que **TP8 rodando só prefill** apenas empatou em vazão/GPU com **TP4 rodando prefill e decode** nas concorrências compatíveis com interatividade — uma comparação injusta a favor do TP8 que ele ainda perdeu. A Modal escolheu TP4 e atacou diretamente a restrição de KV.

### Princípio e Regra

- **Escolha o Menor Grau de TP em NVLink Que Atenda Pesos e Latência:** Execute ablações controladas sob meta de interatividade entre graus compactos de TP em host único (TP4 vs. TP8) em vez de adotar domínios multi-nó maiores ou GPUs extras apenas por folga bruta de KV. *(Adicionar GPUs eleva o overhead de comunicação all-reduce e a rigidez operacional (NVL72 IMEX vs. hosts de 8 GPUs disponíveis em spot); se um grau menor de TP iguala ou supera a vazão por GPU na interatividade alvo, resolver capacidade de KV em software/camadas de memória entrega economia unitária muito superior.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Decomposição da otimização: réplica única → muitas réplicas; interatividade → vazão sem perder interatividade; conectadas pela Lei de Little.
- NVLink em um único SO suporta até 8 GPUs; o maior domínio NVLink GA tem 72 GPUs (NVL72, 9 subsistemas de SO via IMEX); acima de 72 exige IB/RoCE ou Ethernet.
- Benchmarks InferenceX da SemiAnalysis no Kimi K2.6 NVFP4 em B200 mostram maior interatividade em 8 GPUs com vazão por GPU comparável; hosts Blackwell de 8 GPUs existem em on-demand/spot e empacotam réplicas de 1/2/4 GPUs compartilhando pesos e artefatos JIT.
- Latência entre requisições em malha fechada: chamadas de ferramenta levam dezenas de ms a segundos (cauda de minutos); respostas de usuário levam segundos a minutos (cauda de horas+).
- Lista as 6 dimensões de paralelismo (desagregação PD, PP, DP, CP, EP, TP; cita Megatron 2019); atenção DP elevou concorrência particionando KV, mas piorou tanto a latência que a vazão/GPU caiu.
- Conta de padaria em B200: 180 GB/GPU, 595 GB de pesos do Kimi K2.6, 576×2×61 bytes ≈ 72 KB/token de KV em BF16; tabela: TP1 (180 GB, -415 GB), TP2 (360 GB, -235 GB), TP4 (720 GB, 125 GB livres, 31,3 GB/GPU, 0,45 Mtokens), TP8 (1,44 TB, 845 GB livres, 105,6 GB/GPU, 3,0 Mtokens).
- Experimento controlado: TP8 rodando apenas prefill alcançou aproximadamente a mesma vazão/GPU que TP4 rodando prefill e decode nas concorrências compatíveis com interatividade — logo TP4 venceu.

**O que inferimos para engenharia:**
- Repare que empacotar duas réplicas TP4 dentro de um único host Blackwell de 8 GPUs dobra a granularidade independente de escala/falha enquanto compartilha pesos em disco e kernels JIT compilados.
- O teste TP8 só-prefill vs. TP4 prefill+decode é um padrão reutilizável de 'falsificação de limite superior': se uma configuração mais complexa/cara não vence a simples nem com metade da carga removida, você pode descartá-la imediatamente sem tunar ambas por completo.

*A calculadora de HBM e capacidade de KV abaixo é uma criação original codificando a conta exata de B200 da Modal para filtrar graus viáveis de TP antes de rodar benchmarks em GPU.*

### Exemplo Prático (Exemplo Criado para Ensino): Calculadora de Triagem de Grau de TP e Folga de KV (Conta de B200)

- **Cenário:** Um engenheiro de inferência precisa avaliar a viabilidade de TP1/TP2/TP4/TP8 para um modelo com 595 GB de pesos, 61 camadas e 576 elementos KV por camada em GPUs B200 de 180 GB antes de reservar clusters multi-nó.
- **Implementação:** Calcule HBM total menos o tamanho dos pesos e divida pelo tamanho de KV por token (em BF16 e FP8) para comparar o máximo de sessões concorrentes de 100k tokens por réplica em cada grau de TP.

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

- **Resultado:** Elimina TP1/TP2 inviáveis na hora, evidencia de antemão o orçamento apertado de KV no TP4 e define o benchmark controlado TP4 vs. TP8 e as metas de otimização de KV.

### Como Aplicar Passo a Passo

1. Faça a conta de padaria de HBM (pesos + ativações + `elementos_kv × bytes × camadas`) para identificar os menores graus viáveis de TP em NVLink de host único (em geral TP4 ou TP8 em nós de 8 GPUs).
2. Defina um piso explícito de interatividade por usuário (tok/s/usuário) alinhado à disposição a pagar pela UX antes de variar concorrência.
3. Teste estratégias candidatas de paralelismo (TP vs. atenção DP vs. TP maior) sob essa restrição de interatividade — usando falsificação de limite superior (como TP8 só-prefill vs. TP4 PD) para descartar opções fracas rápido.
4. Prefira réplicas de 4–8 GPUs em host único frente a domínios multi-nó NVL72 IMEX, a menos que benchmarks empíricos provem que vazão/GPU e interatividade realmente exigem >8 GPUs.

- **Onde usar:** Dimensionamento de GPUs, escolha de paralelismo e contratação de hardware (nós de 8 GPUs on-demand/spot vs. racks NVLink multi-nó dedicados) para serving interativo de LLMs.
- **Quando evitar:** Inferência em lote offline sem SLA de interatividade (onde paralelismo de dados/pipeline com batches grandes ou desagregação prefill-decode pode superar TP4), ou modelos cujos pesos excedam a HBM de 8 GPUs.
- **Verificação:** Confirme que o grau de TP escolhido cumpre o SLA de interatividade na concorrência alvo e supera alternativas de TP maior ou atenção DP em tokens/min/GPU em benchmark com carga idêntica.

### Trade-Offs

- **TP4 (orçamento apertado de 125 GB para KV, alta eficiência/GPU) vs. TP8 (845 GB para KV, 6x cache bruto)?** TP8 parece mais fácil no papel pois 2x GPUs dão 6x espaço de KV, mas o overhead de comunicação fez o TP8 só-prefill apenas empatar com o TP4 prefill+decode; escolher TP4 exigiu engenharia mais funda de KV (limpeza, FP8, HiCache), mas destravou economia por GPU muito superior.
- **Nós de 8 GPUs em NVLink de host único vs. domínios NVL72 IMEX de 72 GPUs?** O NVL72 oferece malha NVLink unificada enorme para modelos colossais ou batches extremos, mas acopla 9 kernels de SO, tem oferta escassa e contratos rígidos e não traz ganho de interatividade no Kimi K2.6 sobre nós de 4–8 GPUs on-demand/spot.

### Erros Comuns e Anti-Padrões

- Assumir que maior concorrência aumenta automaticamente a vazão/GPU (atenção com data parallelism elevou concorrência enquanto derrubava latência e vazão total por GPU).
- Contratar clusters NVL72 multi-nó rígidos antes de verificar se réplicas de 4 ou 8 GPUs em host único já estão na fronteira de Pareto de interatividade e vazão por GPU.

### Conexões no Cérebro

- **[confirms] philosophy-design** (designing-for-performance): Confirma o princípio de Ousterhout de identificar e atacar o verdadeiro gargalo do caminho crítico (banda de HBM primeiro, depois capacidade de HBM) em vez de otimizar métricas secundárias sedutoras.
- **[updates] ai-engineering** (inference-optimization): Adiciona evidência empírica concreta de 2026 em Blackwell B200 mostrando que réplicas compactas TP4 em NVLink de host único superam TP8 só-prefill e atenção DP em cargas interativas de código.

---

## 3. Decodificação Especulativa DFlash Customizada: Reuso de Estado Alvo, Fine-Tuning com KL e Logs em Tokens Brutos

- **Seção original:** Use custom speculative decoding to do more work each time you hit the bottleneck on interactivity.
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/modal-trillion-tokens-coding-agents#custom-dflash-speculative-decoding

> **Em linguagem simples:** O decode sequencial desperdiça computação da GPU esperando gigabytes de pesos e KV cache virem da HBM para um único token por vez. Um pequeno modelo drafter DFlash que lê as representações já presentes no KV cache do alvo — e recebe fine-tuning sobre IDs brutos de tokens de código — prevê ~5,84 tokens por passo para o alvo verificar em paralelo, gerando acelerações inteiras sem alterar a distribuição de saída.

### Teoria Completa e Raciocínio

O decode autorregressivo fica preso pela Lei de Amdahl e pela largura de banda da HBM: produzir um único token exige carregar gigabytes ou mais de pesos e KV cache da HBM para o cache L1 dos Streaming Multiprocessors, o que demora muito mais que o cálculo de um token. Embora o paralelismo de tensor agregue banda, a atenção entre tokens em sequências longas de agentes ainda deixa os Tensor Cores ociosos a cada passo unitário. A decodificação especulativa aplica a mesma ideia da execução especulativa em CPUs: gastar banda computacional ociosa chutando vários tokens futuros com um modelo drafter muito menor e mais rápido ('especulador') e validar todos os palpites em um único forward pass paralelo do modelo servido ('alvo' ou 'verificador'). Crucialmente, a verificação matematicamente exata preserva intacta a distribuição de probabilidade do alvo enquanto entrega ganhos de **fatores inteiros** (2x–3x+, não meras dezenas de porcento).

Duas propriedades estruturais explicam por que especuladores atingem facilmente médias de 4, 8 ou mais tokens aceitos em agentes de código. Primeiro, arquiteturas estado da arte como **DFlash** (e derivadas como **DSpark**) reutilizam as representações internas ricas que o modelo alvo já calculou e guardou no KV cache até o LM head — permitindo que o especulador seja ordens de grandeza menor e mais rápido, 'apoiado nos ombros de gigantes'. Segundo, saídas de agentes de código são surpreendentemente repetitivas e de baixa densidade informacional: frases clichê (`"You're absolutely right!"`), citações literais da entrada do usuário e tokens de controle do chat template (`<|im_assistant|>`, `<|tool_calls_section_begin|>`, `<|tool_call_begin|>functions.Read:0`, wrappers JSON) não exigem inteligência de 1 trilhão de parâmetros. Transformers modernos e modelos de atenção linear/híbrida suportam nativamente passes paralelos e sequenciais (ao contrário de RNNs clássicas), tornando essa vantagem estrutural e duradoura.

Para ampliar ainda mais a aceitação, a Modal treinou um **especulador customizado** para o Kimi K2.6. Como modelos drafter são minúsculos, sua capacidade é limitada e sua função de perda — **divergência de Kullback-Leibler (KL)** em relação ao modelo alvo — é *mode-seeking* em vez de *mode-covering*. Concentrar essa capacidade na distribuição real de produção traz retorno imediato: a Modal primeiro pré-treinou o DFlash em uma mistura genérica de dados, depois fez **fine-tuning em traces de código** gerados pelo modelo alvo e estruturou o pipeline para treino contínuo com saídas reais de produção. Em traces representativos de código, o fine-tuning elevou o comprimento médio de aceitação de **5,00 para 5,84 tokens por passo**, entregando **+20% de aceleração incremental** sobre o especulador genérico.

Coletar traces reais de produção revelou uma armadilha sutil de sistemas: logs HTTP padrão gravam strings UTF-8 decodificadas, mas **converter tokens em string e retokenizar NÃO é uma função identidade** ('tokenização é fundamentalmente um hack amaldiçoado'). Treinar o especulador em strings retokenizadas cria desalinhamento de fronteiras de tokens que derruba a taxa de aceitação frente ao modelo alvo real. A Modal resolveu isso na engine aplicando um patch no SGLang para emitir **IDs brutos de tokens** via `sglext` e devolvendo a mudança ao upstream.

### Princípio e Regra

- **Ajuste Especuladores com Estado do Alvo Sobre IDs Brutos de Tokens de Produção:** Use especuladores que reutilizam representações do alvo (DFlash/DSpark), pré-treine de forma ampla e faça fine-tuning em traces do domínio com perda KL, registrando IDs brutos de tokens direto da engine — nunca logs reconvertidos de texto. *(A divergência KL concentra a capacidade do modelo pequeno nos modos mais prováveis de produção (como templates de tool-call e sintaxe de código), enquanto IDs brutos evitam deriva silenciosa de tokenização que desperdiça palpites.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O decode autorregressivo sequencial esbarra na Lei de Amdahl e na banda HBM→L1 dos SMs; decodificação especulativa troca banda computacional ociosa por verificação paralela sem alterar a distribuição do modelo alvo.
- Os ganhos são fatores inteiros (citando o post da Modal de especuladores DFlash para Qwen 3.5/3.6 e o gráfico speedup vs. accept length).
- DFlash (e derivadas como DSpark) reutiliza representações do KV cache do alvo, permitindo um drafter ordens de grandeza menor e mais rápido.
- Ilustra saída repetitiva de agente (`You're absolutely right! ... "straight yeeted it to prod" ... Tool call: Read src/config.py L42-L96`) e tokens de controle de chat template (`<|im_assistant|>`, `<|tool_calls_section_begin|>`, `<|tool_call_begin|>functions.Read:0`, argumentos JSON).
- A perda do especulador é divergência KL em relação ao alvo (mode-seeking); a Modal pré-treinou o DFlash em mistura genérica, fez fine-tuning em traces de código do alvo e prevê treino contínuo em produção.
- Detokenizar para string e retokenizar não é um mapa identidade; a Modal corrigiu o SGLang para emitir IDs brutos via `sglext` e enviou o patch upstream.
- O fine-tuning aumentou o tamanho médio de aceitação de 5,00 para 5,84 tokens/passo em traces representativos (+20% de aceleração incremental).

**O que inferimos para engenharia:**
- Como o tamanho de aceitação depende diretamente dos chat templates e schemas de ferramentas, alterar o system prompt ou o formato JSON de tool calls do harness pode corroer silenciosamente o ganho especulativo se o especulador não for reavaliado ou atualizado continuamente.
- Capturar IDs brutos de tokens também beneficia benchmarks de replay offline e diagnósticos de cache de prefixo ao garantir fronteiras de tokens idênticas entre produção e staging.

*O blueprint de captura de tokens brutos e pipeline contínuo de fine-tuning DFlash abaixo é uma criação original ilustrando o log de tokens brutos via `sglext` e o fluxo pré-treino → fine-tuning da Modal.*

### Exemplo Prático (Exemplo Criado para Ensino): Pipeline de Captura de IDs Brutos Sem Deriva e Fine-Tuning de Especulador de Domínio

- **Cenário:** Seu serviço de inferência para agentes de código já obtém ~5,0 tokens/passo com um especulador DFlash genérico, e você quer os ~20% extras de aceleração via fine-tuning de domínio sem corromper fronteiras de tokens por logs de texto HTTP.
- **Implementação:** Emita IDs exatos de tokens de prompt e completion direto da engine de inferência (hook no estilo `sglext`), verifique divergências de retokenização frente a logs de texto e agende fine-tuning periódico com perda KL a partir do checkpoint genérico do DFlash.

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

- **Resultado:** Captura sequências exatas de código e tool calls com deriva zero de tokenização e sustenta alta aceitação especulativa mesmo quando os prompts do agente evoluem.

### Como Aplicar Passo a Passo

1. Adote um especulador que reutilize representações do alvo (como DFlash/DSpark) em vez de um LLM pequeno independente que precisaria reler todo o contexto de 100k tokens.
2. Parta de um checkpoint de especulador pré-treinado em mistura genérica e faça fine-tuning com divergência KL sobre traces de código gerados pelo alvo na sua carga.
3. Configure ou aplique patch na engine de inferência para registrar `prompt_token_ids` e `output_token_ids` brutos (como a Modal enviou via `sglext` no SGLang) em vez de retokenizar strings de respostas HTTP.
4. Monitore a média de tokens aceitos por passo em produção segmentada por tipo de tráfego (código vs. prosa) e reajuste sempre que chat templates ou ferramentas do agente mudarem.

- **Onde usar:** Qualquer carga interativa de LLM limitada por banda de memória, especialmente agentes de código, pipelines estruturados de tool calling e geração repetitiva de JSON/XML/markup.
- **Quando evitar:** Prosa criativa de alta entropia em batches muito grandes (regime limitado por computação onde tokens extras de verificação competem diretamente com a vazão do batch e a aceitação é ~2x menor que em código).
- **Verificação:** Verifique divergência zero entre IDs brutos registrados e IDs do forward pass da engine, confirme preservação exata da distribuição do alvo sob verificação especulativa e meça o ganho de tok/s/usuário em traces de código retidos.

### Trade-Offs

- **Especulador genérico pronto vs. especulador com fine-tuning de domínio e treino contínuo?** Especuladores genéricos sobem imediatamente com grandes ganhos inteiros, enquanto o fine-tuning de domínio adiciona pipeline de treino e log de tokens brutos — compensados por +20% de aceleração incremental (5,00→5,84 tok/passo) em alto volume.
- **Maior profundidade de rascunho (chutar mais tokens) vs. custo de verificação e HBM?** Rascunhos mais longos aumentam a velocidade por usuário quando a aceitação é alta, mas consomem FLOPs extras de verificação e HBM de intermediários (competindo diretamente com a capacidade de KV cache em concorrência maior).

### Erros Comuns e Anti-Padrões

- Treinar um especulador de domínio retokenizando logs de strings JSON HTTP, introduzindo silenciosamente desalinhamentos de fronteiras de tokens que limitam a aceitação.
- Rodar uma implementação não otimizada de DFlash sem auditar seu consumo de HBM em intermediários, matando o KV cache de fome por acidente.

### Conexões no Cérebro

- **[updates] ai-engineering** (inference-optimization): Atualiza a cobertura de decodificação especulativa do Cap. 9 de AIE de drafters pequenos genéricos para arquiteturas DFlash/DSpark que reutilizam estado KV, fine-tuning KL e telemetria de tokens brutos.
- **[extends] ai-engineering** (finetuning): Estende o fine-tuning além de melhorar a inteligência do modelo: ajustar pequenos especuladores mode-seeking via KL transforma infraestrutura de treino em um acelerador puro de latência de inferência.

---

## 4. Rompendo o Teto de Concorrência da HBM: Limpeza de Buffers, Quantização com Evals e HiCache L2

- **Seção original:** We lifted the concurrency bottleneck on throughput with better KV caching. / Go Marie Kondo on the HBM. / Free up HBM with quantization. / Expand KV cache capacity with HiCache
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/modal-trillion-tokens-coding-agents#kv-cache-capacity-hbm-quantization-hicache

> **Em linguagem simples:** Escolher TP4 maximizou a interatividade, mas deixou espaço para apenas ~4 sessões concorrentes de 100k tokens antes de a taxa de acerto de cache colapsar. A Modal rompeu esse teto em três passos: cortar pela metade a HBM de intermediários do DFlash com pré-alocação de buffer, dobrar a capacidade de tokens do KV com quantização FP8/NVFP4 validada por evals e adicionar o SGLang HiCache L2 (RAM da CPU) para que picos degradem suavemente em vez de cair num penhasco.

### Teoria Completa e Raciocínio

Rodar TP4 no Kimi K2.6 em B200 deixou ~125 GB de HBM além dos pesos (~0,45M tokens de KV em BF16), o que com ~100k tokens de entrada por requisição significava que apenas **~4 conversas de usuários** cabiam simultaneamente na HBM da GPU sem despejos. Passado esse limiar, a Taxa de Acerto de Cache (CHR) despencava e tanto interatividade quanto vazão colapsavam, pois recomputar prefills de 100k tokens é drasticamente mais lento que ler entradas KV da HBM. A Modal atacou esse gargalo de capacidade em três alavancas crescentes: eliminar desperdício puro, reduzir precisão numérica com segurança e estender a hierarquia de cache além da HBM.

Primeiro — 'fazer Marie Kondo na HBM' — a Modal auditou alocações de memória e descobriu que a implementação do drafter DFlash no SGLang consumia **o dobro da HBM de pico necessária** para intermediários do modelo alvo: ela acumulava os intermediários como uma lista de ponteiros durante o forward pass e depois copiava tudo para memória contígua no final. Reescrevendo o caminho para pré-alocar o buffer contíguo e gravar diretamente nele durante o forward pass (mantendo intacta a lógica existente baseada em append graças a 'um pouco de mágica em Python', sem detalhar no texto o mecanismo exato da classe além de linkar o PR upstream), a Modal cortou o pico de HBM de intermediários pela metade e enviou o PR ao upstream do SGLang — ganho sem perda que devolveu gigabytes preciosos diretamente ao KV cache.

Segundo, a Modal liberou HBM via **quantização**, separando cuidadosamente otimizações sem risco de qualidade das otimizações com perda. Quantizar o **modelo drafter DFlash para FP8** (PR de suporte FP8 enviado ao SGLang; o artigo não informa a precisão anterior à quantização do drafter) é um ganho de risco fundamentalmente menor porque o resultado alvo do drafter — a velocidade de decode — degrada de forma suave, ao contrário da inteligência, e a correção do drafter não afeta resultados da aplicação fora de performance, enquanto a verificação garante distribuição idêntica do modelo alvo. Já quantizar KV cache ou pesos do alvo tem perda real e pode arruinar resultados da aplicação (como mostra o visualizador de quantização por bloco no LLM Engineer's Almanac da Modal). Apoiando-se em avaliações rigorosas — 'Evals, evals, evals!' — e em iniciativas como o **Kimi Vendor Verifier** da Moonshot, a Modal validou dois ganhos sem degradação significativa frente ao não-determinismo normal entre execuções: (1) quantizar o **KV cache de BF16 para FP8**, **dobrando a capacidade em tokens**, e (2) quantizar os **shared experts** sempre ativados de **FP8 para NVFP4** (alinhando-os aos routed experts já em NVFP4). Validar otimizações com perda em evals específicos da aplicação é uma vantagem diferenciadora do serving próprio frente a APIs multi-tenant genéricas.

Terceiro, a Modal converteu o penhasco binário da HBM ('manter na HBM ultra-rápida ou jogar fora') em uma hierarquia de cache multicamada usando o **HiCache do SGLang**, que adiciona camadas **L2 (RAM da CPU do host)** e **L3 (armazenamento distribuído)**. Embora camadas superiores sejam mais lentas e não devam virar o caminho principal em regime permanente, ativar apenas a **L2 em RAM da CPU** transformou o comportamento sob sobrecarga. No benchmark inspecionado HiCache OFF vs. ON de 1 a 16 usuários, o HiCache OFF atinge pico em 4–6 usuários (~2,15M→2,05M tok/min/GPU, ~98%→93% CHR) e despenca entre 8 e 10 usuários (CHR caindo de ~86% para ~16% e ~5% em 16 usuários; vazão colapsando de ~1,5M para ~0,45M tok/min/GPU). Com HiCache ON, o pico sobe (~2,35M em 6 usuários) e sobrecargas transitórias degradam suavemente, mantendo **CHR >90%** e **~1,3M–1,7M tok/min/GPU** até 16 usuários — permitindo operar réplicas perto do pico real sem medo de colapso catastrófico.

### Princípio e Regra

- **Ordene Otimizações de Memória por Risco: Limpeza → Quantização Sem Perda no Drafter → Quantização no Alvo com Evals → Camada L2:** Esgote primeiro correções sem risco de buffers HBM e FP8 no drafter, condicione quantização de KV/pesos do alvo estritamente a evals automatizados de qualidade e adicione cache KV L2 em RAM de CPU como amortecedor para operar perto do pico de HBM com segurança. *(Cada camada multiplica a capacidade de KV contendo o risco: limpeza de buffers e drafter FP8 não afetam inteligência, KV FP8 com evals dobra os tokens em HBM com segurança e a RAM L2 elimina o penhasco de thrashing sob picos inevitáveis.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- No TP4 com ~100k tokens máximos de entrada por requisição, apenas ~4 conversas cabiam antes de a CHR despencar e interatividade/vazão colapsarem.
- O DFlash no SGLang coletava intermediários do alvo como lista de ponteiros e copiava para memória contígua no fim do forward pass (2x HBM); pré-alocar buffer contíguo e gravar durante o forward pass cortou o pico de HBM pela metade sem alterar a lógica baseada em append, graças a 'um pouco de mágica em Python' (PR upstream; o mecanismo exato em Python não é detalhado no texto).
- Quantização por bloco tem perda (cita visualizador no LLM Engineer's Almanac da Modal); suporte a FP8 para o especulador DFlash foi enviado upstream ao SGLang (precisão pré-quantização não informada no artigo) como ganho de baixo risco porque seu resultado alvo (velocidade de decode) degrada suavemente — ao contrário da inteligência — e a correção do drafter não afeta resultados da aplicação fora de performance.
- Usando evals internos e apoiando o Kimi Vendor Verifier da Moonshot, a Modal quantizou KV cache BF16→FP8 (dobrando capacidade em tokens) e shared experts FP8→NVFP4 (routed experts já em NVFP4) sem queda significativa de qualidade frente ao não-determinismo normal.
- O SGLang HiCache adiciona L2 (RAM da CPU do host) e L3 (armazenamento distribuído); usar apenas L2 em RAM da CPU para absorver excesso transitório de carga eliminou o penhasco de despejo da HBM (gráfico inspecionado: HiCache OFF cai ~93%→16% CHR e ~2,05M→0,45M TPM entre 6–10 usuários; HiCache ON mantém >90% CHR e ~1,3M–1,7M TPM até 16 usuários).

**O que inferimos para engenharia:**
- O maior retorno operacional do HiCache não é maior concorrência em regime permanente, mas *margem segura de operação*: sem o amortecedor L2, SREs precisam superprovisionar réplicas bem abaixo do pico para ficar longe do penhasco de despejo.
- Auditar picos de memória de ativações/especuladores na engine sob contextos realistas de 100k tokens costuma revelar buffers duplicados invisíveis em benchmarks curtos de 4k tokens.

*O padrão de pré-alocação em HBM e o fluxo de rollout de quantização validado por evals abaixo são criações originais traduzindo o PR DFlash no SGLang e o fluxo da Modal em artefatos reutilizáveis.*

### Exemplo Prático (Exemplo Criado para Ensino): Buffer Pré-Alocado Zero-Copy para Especulador e Rollout FP8/NVFP4 com Evals

- **Cenário:** Sua réplica TP4 sofre despejos/OOM com 4 sessões concorrentes de 100k tokens, e o profiling revela cópias duplicadas em HBM durante a coleta de estados ocultos do modelo drafter.
- **Implementação:** Substitua a coleta em lista seguida de `torch.cat` por um wrapper de buffer contíguo pré-alocado (cortando o pico de HBM pela metade), e depois habilite progressivamente drafter FP8, KV FP8 + shared experts NVFP4 validados por evals e HiCache L2 em RAM de CPU.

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

- **Resultado:** Dobra a capacidade efetiva de KV em HBM sem degradar a acurácia em código e converte colapsos súbitos em 10 usuários em operação suave com CHR >90% durante picos transitórios.

### Como Aplicar Passo a Passo

1. Faça profiling de picos de alocação em HBM sob contextos de 100k tokens e elimine cópias redundantes de intermediários (ex.: lista + `cat` em especuladores ou wrappers de atenção).
2. Quantize primeiro o modelo especulador para FP8 — verificando retenção suave da velocidade de decode com impacto zero na qualidade de saída do alvo.
3. Rode evals automatizados de capacidade (e verificadores externos como Kimi Vendor Verifier quando disponíveis) em múltiplas sementes para distinguir regressão real de quantização do não-determinismo normal antes de habilitar KV cache FP8 e shared experts NVFP4.
4. Habilite spillover de KV cache para L2 em RAM da CPU (HiCache) e faça varredura de concorrência até 2–3x a carga alvo para confirmar que a CHR segue alta (>90%) e a vazão degrada suavemente sem penhasco.

- **Onde usar:** Qualquer deploy de LLM de contexto longo limitado por capacidade de HBM onde cache de prefixo é crítico e rajadas de usuários concorrentes causam quedas bruscas de CHR.
- **Quando evitar:** Publicar quantização agressiva de KV ou shared experts sem suíte automatizada de evals (regressões silenciosas de inteligência são difíceis de detectar apenas em logs), ou depender de camadas lentas L2/L3 como conjunto de trabalho permanente em vez de absorção de picos.
- **Verificação:** Verifique que o pico de HBM caiu após a limpeza, que os evals automatizados não mostram queda estatisticamente relevante frente ao baseline BF16/FP8 e que a varredura até 2x os usuários alvo mantém CHR >90% sem penhasco de vazão.

### Trade-Offs

- **KV cache em FP8 e shared experts em NVFP4 vs. manter precisão maior?** Precisão menor dobra a capacidade de KV e libera HBM na hora, mas tem perda intrínseca e depende do modelo — segura apenas com evals rigorosos do domínio confirmando que a variação fica dentro do não-determinismo normal.
- **RAM da CPU L2 (HiCache) vs. armazenamento distribuído L3 vs. somente HBM?** Somente HBM maximiza latência em baixa carga mas colapsa abruptamente sob rajadas; L2 em RAM da CPU entrega enorme amortecimento operacional com latência modesta de memória do host, enquanto camadas L3 mais lentas arriscam prejudicar TTFT/vazão se acessadas em excesso.

### Erros Comuns e Anti-Padrões

- Aplicar quantização FP8 no KV ou NVFP4 nos shared experts por fé sem evals de código multi-semente ou verificadores externos.
- Operar uma réplica somente-HBM perto do pico de concorrência sem spillover L2, onde um desequilíbrio de 2 usuários dispara um penhasco de 80 pontos na CHR.

### Conexões no Cérebro

- **[confirms] ai-engineering** (evaluate-ai-systems): Confirma o Cap. 4 de AIE: evals de produção não servem apenas para escolher prompts/modelos — são a barreira obrigatória para destravar otimizações de sistemas com perda como KV FP8 e shared experts NVFP4.
- **[updates] ai-engineering** (inference-optimization): Atualiza o Cap. 9 de AIE com hierarquias multicamada de KV cache (SGLang HiCache L2 em RAM de CPU) e quantização seletiva granular (drafter FP8, KV FP8, shared experts NVFP4).

---

## 5. Escalando Além do Hashing Azarado: Roteamento Sub-Poisson Ciente de KV para Frotas de Agentes

- **Seção original:** Finally, scale to many replicas. / We started with stateless 'session-affinity' routing. / We rewrote our routing system to handle coding agent workloads better. / Deploy and enjoy.
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/modal-trillion-tokens-coding-agents#kv-aware-stateful-routing-at-scale

> **Em linguagem simples:** Mesmo após aperfeiçoar uma réplica, o hashing de sessão sem estado falha em escala porque a variância Poisson nunca encolhe ao adicionar servidores — e clientes disparam requisições concorrentes com o mesmo ID de sessão ('thicc sessions') enquanto scale-ups invalidam 1/N dos caches quentes. O roteador stateful ciente de KV da Modal alcançou variância abaixo da metade da média dividindo sessões pesadas, alocando novas sessões por requisições em execução + uso de KV e direcionando novas sessões para réplicas recém-criadas.

### Teoria Completa e Raciocínio

Escalar de uma réplica otimizada para um pool com autoscaling atrás de um Modal Server concentrou quase toda a engenharia restante na **camada de roteamento** (já que a plataforma da Modal cuidava de decisões de escala, provisionamento, boot rápido, recuperação de falhas e observabilidade sem 'spaghetti de YAML Kubernetes'). Como o KV cache introduz *estado efêmero* — dispensável para correção, porém caríssimo para recomputar num miss — o roteamento governa diretamente vazão e latência de cauda. Em produção, a Modal viu inicialmente picos recorrentes de fila, TTFT de cauda e latência ponta a ponta junto a vazão por réplica abaixo do esperado, tudo causado por **'prefills lamentavelmente frios'** em prefixos já processados pela frota.

A primeira tentativa usou roteamento stateless com afinidade de sessão: clientes enviavam um header `Modal-Session-Id` mapeado por hash uniforme a um contêiner. Na baixa concorrência por réplica (~5 sessões/réplica para alta interatividade), porém, **a escala não salva você do hashing azarado**. A contagem de sessões por réplica segue uma distribuição Binomial($N, p=1/S$) que converge rápido para **Poisson($\lambda = Np$)**, onde o autoscaling mantém $\lambda$ fixo na concorrência alvo. Como a Poisson tem variância igual a $\lambda$ — totalmente **independente da escala total** — operar 50 réplicas com 250 sessões (alvo $\lambda = 5$) ainda deixa ~4% das réplicas subutilizadas com **≤1 sessão** e ~0,5% sobrecarregadas com **≥12 sessões** (gerando picos de cauda). Pior ainda, a produção real exibiu forte **sobredispersão** (variância várias vezes maior que a média, com cauda direita pesada) por violações do modelo.

A Modal reescreveu o roteador para um sistema stateful ciente de KV cache que atingiu **dispersão fortemente sub-Poisson (variância menor que metade da média)** atacando três causas raiz: (1) **Quebrar sessões concorrentes pesadas ('thicc sessions')** — a maior causa isolada de sobredispersão ocorria quando clientes disparavam várias requisições simultâneas com o mesmo `Modal-Session-Id` (como sessões em árvore usando `/btw` que compartilham prefixo), criando réplicas quentes muito acima da meta (ex.: réplica 6 na captura da Modal). Checar um limiar de carga por sessão e desviar o excesso concorrente para outra réplica trocou uma duplicação modesta de cache por latência de cauda muito menor. (2) **Alocação de sessões ciente de carga fina** — como réplicas carregadas processam mais devagar (mantendo a carga alta por mais tempo) e sessões variam de poucos milhares a centenas de milhares de tokens, a Modal alocou novas sessões usando **requisições em execução** (não apenas sessões atribuídas) e **uso de KV**, preservando afinidade depois para manter a CHR. (3) **Minimizar relocação de cache em scale-ups** — o hashing consistente/rendezvous ainda remapeia ~1/N das sessões ativas ao adicionar uma réplica, gerando prefills frios. Direcionar sessões novas preferencialmente às réplicas recém-criadas (carga zero) — e usar consciência de carga na realocação apenas quando a taxa de chegada não acompanha o scale-up — protegeu os caches quentes.

Com essas mudanças no roteamento, o TTFT multi-réplica estabilizou drasticamente e a vazão por réplica ficou próxima da extrapolação de réplica única mesmo em larga escala. A Modal operou múltiplos serviços Kimi K2.6 na casa de **centenas de bilhões de tokens por dia** (trilhões no acumulado) e repetiu o mesmo playbook com muito mais rapidez no novo **Kimi K3** da Moonshot, onde serviu repetidamente a **pluralidade dos tokens de Kimi-K3 no marketplace competitivo do OpenRouter**, que direciona tráfego aos provedores com melhor qualidade de inferência.

### Princípio e Regra

- **Trate Afinidade de KV Efêmero como Dica Suave Limitada por Carga, Nunca como Trava Rígida:** Aloque novas sessões por requisições em execução e uso de KV, preserve afinidade nos turnos normais em malha fechada, desvie sessões concorrentes ('thicc sessions') acima de um limiar e absorva capacidade de scale-up com novas sessões em vez de remapeamento por rendezvous hashing. *(Em inferência stateful de baixa concorrência (~5 sessões/réplica), hashing sem estado garante picos Poisson invariantes à escala, enquanto afinidade rígida deixa uma única sessão em rajada derrubar uma réplica inteira de GPU.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O autoscaling do Modal Server cuidou de escala/boot/recuperação sem YAML de Kubernetes; KV cache é estado efêmero (desnecessário para correção, caro para recomputar).
- Sintomas observados no roteamento: picos de requisições na fila, TTFT/e2e de cauda e vazão por réplica abaixo do esperado devido a 'prefills lamentavelmente frios'.
- Hashing stateless por `Modal-Session-Id` gera Binomial(N, 1/S) → Poisson(lambda=Np) com variância = lambda independente da escala: com meta de 5 sessões/réplica em 50 réplicas (250 sessões), ~4% de chance de <=1 sessão e ~0,5% de chance de >=12 sessões; a produção stateless real teve variância várias vezes a média.
- O roteador stateful ciente de KV reescrito atingiu dispersão fortemente sub-Poisson (variância menor que metade da média).
- Três correções: (1) dividir sessões concorrentes pesadas ('thicc sessions', ex. `/btw` em árvore sobrecarregando a réplica 6) por limiar de carga da sessão; (2) alocar novas sessões por requisições em execução + uso de KV mantendo afinidade depois; (3) evitar relocação de ~1/N do rendezvous hashing em scale-ups roteando novas sessões para réplicas novas com carga zero e usando realocação ciente de carga.
- Resultado: TTFT estável, centenas de bilhões de tokens/dia no Kimi K2.6 e repetição do playbook no Kimi K3 servindo a pluralidade de tokens Kimi-K3 no OpenRouter.

**O que inferimos para engenharia:**
- Harnesses de agentes no cliente também podem cooperar gerando IDs filhos para subagentes realmente independentes e reservando o mesmo ID apenas para ramos com prefixo compartilhado — reduzindo 'thicc sessions' acidentais na origem.
- Monitorar a razão variância/média (índice de dispersão / fator de Fano) de requisições ativas por réplica é um SLI ideal para roteadores de inferência: >1 indica sobredispersão/hotspots, ≈1 indica limite Poisson do hashing e <0,5 confirma balanceamento sub-Poisson saudável.

*O pseudocódigo de roteador stateful ciente de KV abaixo é uma criação original sintetizando as três regras de roteamento da Modal (desvio de thicc sessions por limiar, alocação por requisições ativas + uso de KV e preservação de cache em scale-ups).*

### Exemplo Prático (Exemplo Criado para Ensino): Roteador Sub-Poisson Ciente de KV com Divisão de Thicc Sessions e Proteção de Scale-Up

- **Cenário:** Um deploy de 50 réplicas para agentes de código mirando 5 sessões concorrentes/réplica sofre picos de TTFT p99 sempre que usuários disparam ramos paralelos `/btw` ou o autoscaling adiciona novas GPUs.
- **Implementação:** Mantenha um mapa leve sessão→réplica apoiado por telemetria viva das réplicas (`running_reqs`, `kv_util_pct`, `session_inflight`). Reutilize a réplica de afinidade salvo se a concorrência da sessão exceder o limiar ou a réplica saturar; aloque novas sessões na réplica menos carregada (drenando naturalmente para nós recém-adicionados sem mover sessões quentes).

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

- **Resultado:** Comprime a variância de carga por réplica de >2x a média (hashing stateless sobredisperso) para abaixo de 0,5x a média (sub-Poisson), eliminando picos de TTFT por prefills frios em rajadas e scale-ups.

### Como Aplicar Passo a Passo

1. Meça a razão variância/média (fator de Fano) de requisições ativas por réplica e monitore a taxa de prefills frios em turnos repetidos para diagnosticar picos de TTFT causados por roteamento.
2. Substitua hashing de sessão puramente stateless por um mapa stateful de afinidade inicializado por carga viva fina (`running_requests` e `kv_cache_utilization`, não apenas sessões atribuídas).
3. Imponha um limiar de concorrência em voo por sessão para desviar intencionalmente 'thicc sessions' a réplicas secundárias antes que um único cliente sature um nó.
4. Remova o remapeamento por rendezvous hashing de sessões ativas durante scale-ups; deixe a alocação ciente de carga enviar sessões novas às réplicas recém-criadas com carga zero primeiro, usando realocação ciente de carga só se o desequilíbrio persistir.

- **Onde usar:** Frotas multi-réplica de inferência de LLM operando em baixa concorrência por réplica (ex.: 4–16 sessões longas ativas/réplica) onde o reuso de KV cache dita vazão e TTFT.
- **Quando evitar:** Cargas stateless de prompts curtos sem reuso de prefixo (onde roteamento simples pelo menos carregado / power-of-two-choices basta sem tabelas de afinidade) ou cargas de altíssima concorrência (>100 req/réplica) onde a variância Poisson é desprezível.
- **Verificação:** Verifique que a dispersão de requisições por réplica em regime permanente é sub-Poisson (variância < 0,5x média), que rajadas sintéticas concorrentes tipo `/btw` não disparam o TTFT p99 em uma única réplica e que adicionar 25% de réplicas não derruba a CHR da frota.

### Trade-Offs

- **Afinidade estrita em réplica única vs. desviar 'thicc sessions' duplicando parte do cache?** Afinidade estrita maximiza localidade teórica de prefixo no papel, mas quando uma sessão dispara requisições simultâneas, fila e despejo de HBM destroem a latência muito mais do que duplicar o estado KV em uma segunda réplica.
- **Hashing consistente/rendezvous stateless vs. roteador stateful ciente de carga e KV?** Hashing stateless é trivial de replicar entre proxies sem coordenação, enquanto roteamento stateful ciente de KV exige telemetria viva de carga e estado compartilhado de afinidade — complexidade justificada por eliminar caudas Poisson e prefills frios de 1/N em scale-ups.

### Erros Comuns e Anti-Padrões

- Assumir que hashing consistente ou rendezvous resolve balanceamento stateful de LLMs em baixa concorrência — a dispersão Poisson permanece fixa em qualquer escala e scale-ups ainda despejam ~1/N das sessões quentes.
- Rotear apenas por 'contagem de sessões atribuídas' ignorando requisições realmente em execução e uso de KV cache (tratando uma sessão de 3k tokens igual a uma de 200k tokens).

### Conexões no Cérebro

- **[updates] arch-hard-parts** (managing-distributed-workflows): Demonstra como frotas distribuídas de IA com estado efêmero quebram premissas do hashing consistente stateless e exigem roteamento stateful guiado por telemetria para permanecer sub-Poisson.
- **[extends] fundamentos-arq** (space-based-architecture): Estende ideias de localidade em memória da arquitetura baseada em espaço para o roteamento de KV cache em GPU, onde afinidade protege estado quente em HBM enquanto limiares de carga evitam colapso por hotspot.

---

## 6. 'Science Is a Liar Sometimes': Experimentos Controlados e Benchmarking Dependente de Dados

- **Seção original:** 'Science is a liar sometimes.' / Then what?
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/modal-trillion-tokens-coding-agents#workload-dependent-benchmarking-discipline

> **Em linguagem simples:** A Modal gastou quase tanto tempo de engenharia entendendo seus benchmarks quanto otimizando a stack de inferência porque toda métrica de serving é função conjunta de sistema × dados da carga. Engenharia de performance confiável combina traces fiéis à produção com experimentos controlados de laboratório — e vigia três armadilhas sutis de dados (tamanho de saída, aceitação de código vs. prosa e edições retroativas que quebram prefixos).

### Teoria Completa e Raciocínio

Em uma seção metodológica franca ('Science is a liar sometimes'), a Modal destaca que gastou quase tanto tempo entendendo benchmarks e comportamento da carga quanto construindo otimizações. A armadilha central é que praticamente toda métrica de inferência — tokens/min/GPU, interatividade, comprimento de aceitação e Taxa de Acerto de Cache — é função **tanto do sistema de serving quanto dos dados da carga** injetados nele. Trocar ou deixar derivar o conjunto de benchmark muda os números de capa drasticamente sem alterar uma linha do servidor.

A resposta de manual — 'sempre faça benchmark no mesmo dataset idêntico à produção' — é necessária, mas insuficiente na prática. Dados de produção costumam ser sensíveis (restringindo acesso) e variam muito entre requisições e ao longo do tempo; além disso, médias agregadas escondem regimes distintos de operação. A Modal adota, então, o método experimental científico: ao lado do replay fiel à produção, engenheiros rodam deliberadamente **experimentos controlados de laboratório fora do regime normal de produção** para (1) construir teoria mecanística e (2) isolar o efeito causal de cada intervenção — exatamente como rodar TP8 em modo só-prefill falsificou de forma limpa o TP8 frente ao TP4 prefill+decode.

A Modal documenta três casos concretos em que a dependência de dados engana engenheiros de inferência: (1) **TPM/GPU depende fortemente do tamanho da saída** — em benchmarks em malha fechada, muitas requisições típicas curtas terminam no tempo necessário para gerar uma única sequência longa, distorcendo a vazão agregada; (2) **o comprimento de aceitação da decodificação especulativa depende do domínio** — código atinge aproximadamente **2x a aceitação de prosa**, de modo que avaliar um especulador de código em prosa (ou vice-versa) gera speedups totalmente enganosos; e (3) **a CHR depende dos padrões individuais de trajetória** — comportamentos hostis ao cache como **mensagens editadas retroativamente (post-hoc)** invalidam o prefixo compartilhado e fazem otimizações reais de cache parecerem ineficazes.

Por fim, a Modal explica por que publica abertamente seu 'alpha' de performance: o playbook se generalizou rapidamente da carga de Kimi K2.6 de um cliente para outros modelos (como Kimi K3) e outras classes de carga como processamento analítico sensível a vazão/latência, impulsionando investimentos em plataforma de evals, roteamento stateful e melhores técnicas de benchmark. Em vez de esconder os ajustes, a Modal enviou seus patches ao upstream do SGLang e liberou o código e a configuração base dos **Modal Auto Endpoints** (reproduzíveis via `modal endpoint create` para um Dedicated Endpoint do Kimi K2.6), permitindo que outros times inspecionem e adaptem a receita real.

### Princípio e Regra

- **Combine Replays Fiéis à Produção com Ablações Causais Controladas:** Fixe traces de carga segmentados por tamanho de saída, proporção código/prosa e edições que quebram prefixos para regressões comparáveis, e rode experimentos controlados fora do regime normal sempre que precisar isolar um gargalo causal. *(Sem estratificação do dataset e ablações controladas, deriva na carga facilmente se disfarça de ganho no sistema ou esconde regressões reais em vazão, aceitação especulativa e taxa de acerto de cache.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A Modal gastou quase tanto tempo entendendo benchmarks e cargas quanto otimizando o serviço; toda métrica é função tanto do sistema quanto dos dados da carga.
- Dados de produção são sensíveis e variáveis entre requisições e ao longo do tempo; times precisam combinar benchmarks fixos alinhados à produção com experimentos controlados de laboratório fora do regime normal (citando TP8 só-prefill vs. TP4 PD).
- Três casos concretos de dependência de dados: (1) TPM/GPU depende do tamanho da saída em malha fechada (muitas requisições típicas terminam durante uma geração longa); (2) aceitação especulativa depende dos dados (código tem ~2x a aceitação de prosa); (3) CHR depende das trajetórias (mensagens editadas post-hoc fazem melhorias de cache parecerem ineficazes).
- O playbook generalizou para outros modelos (Kimi K3) e cargas (processamento analítico); a Modal enviou patches ao SGLang e abriu a configuração base dos Modal Auto Endpoints (`modal endpoint create` para Dedicated Endpoints do Kimi K2.6).

**O que inferimos para engenharia:**
- Como edições post-hoc de mensagens destroem caches de prefixo, autores de frameworks de agentes e times de inferência compartilham a mesma superfície de otimização: manter system prompts, definições de ferramentas e turnos anteriores estritamente append-only vale tanto quanto uma camada inteira de cache no servidor.
- Publicar fichas de benchmark reportando explicitamente percentis de tamanho de saída, parcela de código/prosa e taxa de edição de prefixo evita comparações enganosas entre fornecedores.

*O manifesto estratificado de benchmark de inferência abaixo é uma criação original codificando as três proteções contra dependência de dados da Modal junto a uma estrutura de ablações controladas.*

### Exemplo Prático (Exemplo Criado para Ensino): Ficha Estratificada de Benchmark de Inferência e Harness de Ablação Controlada

- **Cenário:** Dois engenheiros discordam se uma nova release de especulador + HiCache no SGLang melhorou a vazão porque os números de staging subiram +18% na segunda e caíram -12% na terça.
- **Implementação:** Congele uma suíte versionada de benchmarks com metadados explícitos da carga (faixas de tamanho de saída, divisão código vs. prosa, trajetórias sem edição vs. edição post-hoc) mais uma suíte de ablações controladas para isolamento causal.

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

- **Resultado:** Elimina oscilações fantasmas de métricas entre segunda e terça e prova causalmente qual mudança moveu interatividade, TPM/GPU, aceitação ou CHR.

### Como Aplicar Passo a Passo

1. Fixe datasets imutáveis de replay anonimizados e versionados por hash para que cada rodada de otimização teste sequências idênticas de requisições.
2. Reporte e estratifique todo benchmark nos três eixos de dependência de dados: distribuição de tamanho de saída, mistura código vs. prosa e taxa de mutações de prefixo (edições post-hoc).
3. Desenhe experimentos controlados focados (como testes de limite superior só-prefill ou varreduras sintéticas de concorrência fixa) para isolar um gargalo por vez em vez de depender apenas de médias ruidosas de produção.
4. Codifique patches vencedores da engine, flags e configs de benchmark em controle de versão (e devolva melhorias reutilizáveis ao upstream/open source quando possível) para transferir o playbook limpo ao próximo modelo.

- **Onde usar:** Qualquer benchmark de inferência, avaliação de hardware, atualização de engine ou comparação de fornecedores onde desvios de carga possam invalidar medições do sistema.
- **Quando evitar:** Otimizar em excesso um benchmark sintético de laboratório sem nunca validar contra tráfego real multi-turno de produção — tanto testes controlados quanto replays alinhados à produção são obrigatórios.
- **Verificação:** Verifique que rodar o mesmo sistema duas vezes na suíte estratificada fixa reproduz TPM/GPU, aceitação e CHR dentro de variância estreita, e que cada gráfico reportado declara sua fatia exata de carga.

### Trade-Offs

- **Fidelidade de replay de produção vs. ablações controladas de laboratório?** O replay de produção garante relevância de negócio mas é ruidoso e restrito por privacidade; ablações de laboratório provam causalidade e falsificam designs ruins rápido, mas podem enganar se extrapoladas sem confirmação em replay.
- **Manter ajustes de inferência proprietários vs. enviar patches upstream e abrir configurações?** Esconder forks internos do SGLang cria custo contínuo de rebase e atrasa adoção em modelos novos como o Kimi K3; devolver patches ao upstream e publicar receitas de Auto Endpoints reduz manutenção enquanto comprova execução da plataforma.

### Erros Comuns e Anti-Padrões

- Comparar benchmarks de decodificação especulativa coletados em prosa com benchmarks coletados em código (diferença de ~2x no comprimento de aceitação).
- Declarar uma camada de KV cache ineficaz sem checar se as trajetórias do cliente fazem edições post-hoc de mensagens que invalidam prefixos.

### Conexões no Cérebro

- **[confirms] ai-engineering** (evaluation-methodology): Confirma que métricas de avaliação não têm significado sem especificação explícita da distribuição do dataset, regime de amostragem e variáveis de confusão.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Reforça o ceticismo pragmático diante de medições não verificadas: sempre questione se uma variação de benchmark veio do sistema ou de deriva oculta nos dados de entrada.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected Hero Chart) — Salto de Pareto em Réplica Única: 2,8x Mais Rápido por Usuário e 5,6x Mais Eficiente por GPU

- **O que mostra:** Plota interatividade individual do usuário (decode tokens/s/usuário, eixo X 0–400) contra eficiência de custo do sistema (vazão em tokens/min/GPU, eixo Y 0–2,5M+) para 1, 2, 4 e 6 usuários concorrentes no baseline ingênuo versus a réplica totalmente otimizada da Modal.
- **Como ler:** Mover para cima e para a direita indica performance estritamente superior (maior vazão por GPU E tokens mais rápidos por usuário). Cada marcador numerado (1, 2, 4, 6) indica o nível de concorrência; andar para a esquerda ao longo da curva adiciona usuários concorrentes, trocando parte da velocidade individual por maior vazão agregada da GPU.
- **Insight central:** Em vez de apenas deslizar pela curva baseline, remover os gargalos de banda HBM (TP4 + DFlash customizado) e capacidade HBM (limpeza de buffers + FP8/NVFP4 + HiCache) empurrou toda a fronteira de Pareto para fora em 2,8x na interatividade e 5,6x na eficiência por GPU.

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

### Figure 2 (Inspected HiCache Chart + Multi-Replica KV-Aware Routing Synthesis) — Eliminação do Penhasco com HiCache L2 e Roteamento Multi-Réplica Sub-Poisson Ciente de KV

- **O que mostra:** O painel superior redesenha as curvas inspecionadas de HiCache OFF vs. ON de 1 a 16 usuários (Vazão e Taxa de Acerto de Cache), mostrando como a RAM L2 elimina o penhasco entre 8 e 10 usuários; o esquema inferior mostra como o roteador stateful ciente de KV da Modal mantém a carga da frota sub-Poisson (variância < 0,5x média).
- **Como ler:** Compare o penhasco do HiCache OFF com o declive suave do HiCache ON no painel superior para entender por que réplicas absorvem rajadas sem colapsar, e depois acompanhe as sessões pelos três controles do roteador (alocação por carga viva, divisão de thicc sessions e proteção de cache quente em scale-ups).
- **Insight central:** O HiCache L2 protege cada réplica individual contra penhascos em sobrecarga transitória (>90% CHR com 16 usuários), enquanto o roteamento sub-Poisson ciente de KV evita que a sobrecarga se concentre em réplicas azaradas.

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

## Stack de Otimização em Cinco Camadas da Modal para Inferência de Agentes de Código de 1T Parâmetros

| Camada de Otimização | Gargalo Removido | Mecanismo Concreto (Kimi K2.6 / B200) | Impacto Medido ou Estrutural | Principal Trade-Off / Ressalva |
| --- | --- | --- | --- | --- |
| Paralelismo de Tensor em NVLink Compacto | Banda de HBM no decode e overhead de interconexão multi-nó | TP4 em B200 de 180 GB (pesos NVFP4, 595 GB) frente a TP8 / NVL72 / atenção DP | TP4 prefill+decode empatou/venceu TP8 só-prefill; hosts de 8 GPUs on-demand/spot empacotam duas réplicas TP4 | Deixa apenas 125 GB brutos de HBM (~0,45M tokens KV BF16, ~4 usuários @100k), exigindo otimização de KV |
| Decodificação Especulativa Customizada (DFlash) | Lei de Amdahl no decode sequencial / gargalo HBM→L1 | DFlash reutilizando KV pré-treinado + fine-tuning KL em IDs brutos de código (patch `sglext`) | Acelerações inteiras; fine-tuning subiu aceitação 5,00 → 5,84 tok/passo (+20% incremental) | Dependente do domínio (código ~2x prosa); detokenizar/retokenizar quebra alinhamento sem IDs brutos |
| Limpeza de HBM e Quantização com Evals | Capacidade de HBM limitando sessões concorrentes de 100k tokens | Buffer DFlash pré-alocado (-50% pico HBM), drafter FP8, KV BF16→FP8, shared experts FP8→NVFP4 | Dobra capacidade de tokens KV em HBM sem queda relevante de qualidade frente ao não-determinismo normal | Quantização de KV/pesos tem perda — exige evals automatizados rigorosos e verificadores (Kimi Vendor Verifier) |
| KV Cache Multicamada (SGLang HiCache L2) | Penhasco binário de despejo em HBM durante rajadas de carga | Habilitar RAM da CPU do host como camada L2 de KV cache (L3 distribuído opcional) | Elimina penhasco de 8→10 usuários (HiCache OFF 16% CHR / 0,45M TPM vs. ON >90% CHR / 1,3M–1,7M TPM até 16u) | Camadas superiores são mais lentas que HBM; usar como amortecedor de picos, não working set principal |
| Roteamento Stateful Sub-Poisson Ciente de KV | Caudas Poisson invariantes à escala, thicc sessions e prefills frios de 1/N em scale-up | Alocação por requisições ativas + uso de KV, divisão por limiar de sessão e envio de novas sessões a nós novos | Reduz variância de carga de >2x média para <0,5x média; estabiliza TTFT em centenas de B tokens/dia | Exige rastreamento stateful de afinidade e telemetria viva; dividir sessões duplica parte do KV em rajadas |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#inference-optimization** (2026-09-23): Atualiza o Cap. 9 de AIE com dados de produção de 2026 para agentes de código MoE de 1T parâmetros em Blackwell B200 (NVFP4, TP4 superando TP8 só-prefill, specdec DFlash reutilizando representações com fine-tuning em IDs brutos para +20%, KV FP8 + shared experts NVFP4 e HiCache L2 em RAM de CPU), atingindo 2,8x em interatividade por usuário e 5,6x em vazão por GPU.
- **[CONFIRMS] ai-engineering#evaluate-ai-systems** (2026-09-23): Confirma o Cap. 4 de AIE de que evals automatizados de capacidade e verificadores externos (como o Kimi Vendor Verifier da Moonshot) são essenciais para liberar otimizações de serving com perda (KV FP8, shared experts NVFP4), adicionando evidência concreta de que benchmarks de inferência dependem dos dados da carga (código ~2x prosa em aceitação, edições post-hoc quebrando CHR).
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-09-23): Confirma a metodologia de performance no caminho crítico de Ousterhout em sistemas de GPU de trilhões de parâmetros: identificar e remover um gargalo por vez — eliminando uma cópia duplicada de buffer HBM no DFlash do SGLang e falsificando TP8/NVL72 via medição controlada — superou a escala bruta de hardware.
- **[UPDATES] arch-hard-parts#managing-distributed-workflows** (2026-09-23): Atualiza os trade-offs de roteamento distribuído para frotas de inferência de IA com estado efêmero: hashing consistente/rendezvous stateless sofre variância Poisson invariante à escala (~4% <=1 e ~0,5% >=12 sessões na meta de 5) e churn de ~1/N no cache em scale-ups, enquanto roteamento stateful de KV guiado por telemetria com divisão de thicc sessions alcança dispersão sub-Poisson (variância < 0,5x média).
