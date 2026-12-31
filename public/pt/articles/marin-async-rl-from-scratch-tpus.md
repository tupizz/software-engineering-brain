# ART-22 · RL Assíncrono do Zero em TPUs

> Como o time da Marin construiu em cinco meses um pipeline assíncrono de RL em JAX/Levanter + vLLM resiliente a preempção no TPU Research Cloud — e os bugs silenciosos de inferência, verificadores, checkpoint e avaliação que dominam a engenharia de sistemas de RL.

- **Autor / Organização:** Ahmed Ahmed, Kevin Li, Christopher Chou, Russell Power, Romain Yon, David Hall, Percy Liang · Marin
- **Publicado em:** 2026-05-21
- **Trilha:** Engenharia de Performance
- **Fonte Original:** https://marin.community/blog/2026/05/21/async-rl-from-scratch/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/marin-async-rl-from-scratch-tpus
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 17/21 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Após pré-treinar um modelo de 32B em outubro de 2025, a Marin precisava de um pipeline de aprendizado por reforço (RL) de alta vazão em JAX para o Google TPU Research Cloud (TRC), onde pequenas fatias preemptíveis de TPU e vários workers pequenos de inferência são muito mais fáceis de obter do que um único job grande e estável. Nenhum framework open-source de RL em JAX combinava desacoplamento solto entre trainer e actor, sincronização rápida de pesos, verificadores de matemática/código e recuperação de preempção sem depender do Pathways no GKE.
- **Público-alvo:** Engenheiros de sistemas de ML, líderes de infraestrutura de pós-treinamento, engenheiros de performance em TPU/JAX e pesquisadores de IA construindo pipelines distribuídos de RL, motores de rollout e harnesses de avaliação verificável.
- **Argumento central:** Os algoritmos de RL para LLMs que melhor performam hoje são variantes simples de policy gradient; a infraestrutura — sincronização de pesos, hot-reload em voo, checkpoints seguros contra preempção, paridade de amostragem entre plataformas, verificadores sem bugs e avaliação de baixa variância — é a maior parte da batalha. Construir iterativamente a partir de baselines confiáveis expõe falhas silenciosas em stacks heterogêneas de treino/inferência que, de outro modo, corromperiam meses de experimentos.
- **Progressão:** O relato percorre cronologicamente cinco meses (novembro de 2025 – março de 2026): analisa por que sete bibliotecas anteriores de RL em JAX não atendiam às restrições do TRC, valida o RL síncrono contra baselines LoRA em GPU (Tinker), desacopla treino (Levanter) e inferência (vLLM) com sincronização Arrow Flight em bfloat16 e atualizações em voo, caça um bug silencioso de `top_k=-1` em TPU e uma regressão de 13% na normalização da perda DAPO, escala para 500 passos com preempção sob o agendador Iris (diagnosticando deriva sem KL e rollouts sem semente), porta o Qwen 2.5 para AIME25 e HumanEval+ (flagrando um verificador de código com ~100% falso) e sintetiza cinco lições de sistemas mais o roadmap seguinte.

### Como Explicar para Humanos

Pense no RL para LLMs como uma fábrica com duas oficinas rodando em energia barata que pode cair a qualquer momento: uma oficina (atores vLLM) gera respostas enquanto a outra (trainer Levanter) melhora os pesos do modelo. Se você parar a fábrica toda vez que enviar 32 GB de pesos novos, a vazão despenca — então a Marin reduziu os pesos para 16 GB em bfloat16 e passou a trocá-los em threads de fundo sem pausar a geração. No caminho, as falhas mais duras não foram matemática exótica: um bug de 2 linhas em TPU forçava decodificação gulosa ignorando a temperatura, um avaliador de código dava 100% sem chamar a função de validação, um checkpoint temporário era apagado antes de o novo terminar de gravar, e treinar sem regularização KL fez todas as execuções de 500 passos atingirem pico e decaírem.

### Como Operacionalizar em LLMs

Aplique este relato sempre que arquitetar, depurar ou otimizar pipelines distribuídos de RL para LLMs: (1) valide o RL síncrono contra uma baseline externa confiável (ex.: LoRA em GPU) antes de adicionar assincronicidade; (2) separe workers de treino e rollout em computação preemptível usando transferência em bfloat16 (Arrow Flight) e threads de hot-reload em segundo plano para a inferência nunca travar na sincronização; (3) monitore a razão de importance sampling trainer/inferência (esperado ~0,94–0,96 estável perto de 1,0) para separar variância de amostragem de bugs numéricos/sincronização; (4) rode testes diferenciais de temperatura e semente entre plataformas para detectar bugs silenciosos de inferência (`top_k=-1` virando 1, geradores sem semente, fallback silencioso para PyTorch); (5) mantenha o checkpoint temporário anterior até o novo ser gravado com sucesso e proteja cada fase de rollout com watchdogs; (6) aplique normalização global por token na perda, regularização KL acima de ~250 passos, auditoria ponta a ponta dos verificadores, formatadores de prompt fixos, estimador combinatório de Pass@k em benchmarks pequenos e batching dinâmico balanceado por comprimento (Karmarkar-Karp) para cadeias longas.

## Princípios Centrais

- **Estabeleça Baselines Confiáveis Antes de Escalar a Arquitetura:** Valide a correção do RL síncrono contra uma implementação de referência independente (como Tinker LoRA em GPUs) antes de introduzir concorrência assíncrona, sincronização de pesos e preempção.
- **A Capacidade do Modelo Base Supera Ajustes de Algoritmo de RL:** O RL amplifica raciocínio latente já formado no pré-treinamento e mid-training; trocar Llama 1B (0,04 no GSM8K após 200 passos) por Llama 8B (0,69 para 0,80 em 1 passo) pesou muito mais do que ajustes na função de perda.
- **Infraestrutura É a Maior Parte da Batalha em Sistemas de RL:** Os objetivos de RL que melhor performam hoje são variantes simples de policy gradient; o gargalo real está em transferência rápida de pesos, rollouts sem bloqueio, checkpoints atômicos, watchdogs e paridade numérica entre stacks.
- **Verifique Ambientes de Recompensa e Amostradores Ponta a Ponta:** Nunca confie em ganhos rápidos demais ou curvas de treino idênticas; audite verificadores de código, formatadores de prompt, sensibilidade à temperatura e sementes por requisição diretamente no hardware alvo.
- **Trate Avaliação em Benchmarks Pequenos como Engenharia Estatística:** Quando uma única questão altera o Pass@1 em 3% (AIME25), substitua subamostragem ruidosa por estimadores combinatórios de Pass@k sobre pools maiores (K=32) e trave o formatador de prompt entre comparações.
- **Regularize Objetivos de RL em Longo Horizonte com KL:** Mesmo com infraestrutura e recuperação de preempção sólidas, políticas de RL sem regularização atingem pico e degradam de forma consistente tanto na avaliação quanto no treino após ~250 passos sem penalidade KL.

---

## 1. Restrições do TPU Research Cloud, Lacunas do Ecossistema JAX e Baselines Síncronas

- **Seção original:** Introduction, Prior JAX RL libraries, Establishing baselines with Tinker & Sync RL
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/marin-async-rl-from-scratch-tpus#tpu-rl-ecosystem-and-baselines

> **Em linguagem simples:** Como a Marin operava no Google TPU Research Cloud — onde fatias pequenas e preemptíveis de TPU são fáceis de conseguir, mas jobs grandes estáveis e Pathways no GKE não estão disponíveis — nenhuma das sete bibliotecas JAX de RL existentes atendia ao problema. Antes de escrever um sistema assíncrono do zero, a Marin ancorou cada decisão em uma baseline confiável em GPU com LoRA (Tinker) e validou o RL síncrono em TPUs primeiro.

### Teoria Completa e Raciocínio

Após o pré-treinamento do modelo de 32B da Marin em outubro de 2025, o aprendizado por reforço era o próximo passo natural de pós-treinamento, motivado pela evolução do RL desde o seguimento de instruções (Constitutional AI, InstructGPT) até tarefas verificáveis de matemática e código (OpenAI o1, DeepSeek-R1). Contudo, um pipeline de RL para LLMs precisa equilibrar continuamente amostragem de rollouts, treinamento de política e sincronização de pesos — e no Google TPU Research Cloud (TRC), pequenas fatias preemptíveis de TPU somadas a muitos workers pequenos de inferência são muito mais fáceis de obter do que um único job grande e contínuo. Essa realidade operacional impôs uma arquitetura solta baseada em workers, com execução TPU-first, separação assíncrona entre actor e trainer, sincronização rápida de pesos, lógica de recompensa/verificação para matemática e código e retomada por checkpoint em preempções.

A Marin avaliou sistematicamente sete bibliotecas JAX de RL existentes e concluiu que nenhuma resolvia RL de LLMs nativo em TPU como um problema de sistemas preemptíveis: Tunix (opção open-source mais próxima, com PPO/GRPO e checkpoint-and-resume, mas seus componentes assíncronos/desagregados chegaram incrementalmente em setembro–outubro de 2025 e ainda estavam imaturos no outono de 2025; além disso, seu modo desagregado roda em uma única sub-malha acoplada em vez de workers soltos preemptíveis, e o treino multi-host exige Pathways no GKE, indisponível para a Marin), Brax (focado em simulação física e RL clássico, sem decomposição trainer/actor/referência/recompensa/verificador), RLax da DeepMind (apenas primitivas reutilizáveis, não um sistema completo), PureJaxRL (referência compacta de PPO para ambientes padrão), Stoix (base de pesquisa single-agent com padrões Anakin e Sebulba para RL padrão), Rejax e EvoRL (bibliotecas PPO sem stack assíncrona de LLM) e RLAX da Apple / AXLearn (design mais próximo do desejado, com separação trainer/inferência, verificadores, sync de pesos e preempção, mas em março de 2026 o artigo estava sendo retirado e nenhum código de RL foi liberado). Assim, ao longo de cinco meses (novembro de 2025 – março de 2026), a Marin construiu seu pipeline assíncrono do zero.

Para evitar depurar matemática de algoritmos e sistemas distribuídos ao mesmo tempo, a Marin estabeleceu primeiro baselines com o Tinker, um sistema de RL baseado em LoRA em GPUs — apoiada no achado da Thinking Machines ('LoRA Without Regret') de que LoRA empata com full fine-tuning em RL. O primeiro marco foi igualar o Tinker com o pipeline síncrono em TPU da Marin (Generate em Flax → Train em Flax → Eval em Levanter), partindo do objetivo de policy gradient com importance sampling do Tinker (amostrando múltiplas respostas por prompt e reforçando as acima da média) e migrando para uma perda no estilo RLOO com vantagens leave-one-out. A escolha do modelo base mostrou-se imediatamente decisiva: o Llama 3.2 1B foi bem em tarefas sintéticas (adição/multiplicação de três dígitos), mas estacionou em 0,04 de acurácia no GSM8K após 200 passos, enquanto o Llama 3.1 8B Instruct saltou de 0,69 para 0,80 no GSM8K em um único passo e de 0,26 para 0,51 no MATH em 180 passos.

A comparação entre Tinker (LoRA) e o RL síncrono com full fine-tuning da Marin no MATH / MATH-500 confirmou convergência reprodutível para ~0,43 de acurácia de teste em 3 execuções independentes em TPU, validando a correção do pipeline. Porém, a Marin levou cerca de 2x mais tempo para cruzar 0,40 (80 passos contra 35 do Tinker no texto; linhas tracejadas no gráfico em 81 vs. 29 passos). O diagnóstico descartou diferenças de exploração porque a entropia permaneceu semelhante entre ambos (relatada apenas qualitativamente pelos autores, sem valores numéricos publicados). Em vez disso, a acurácia de formato da Marin — a única reportada numericamente na fonte — começou em 0,47 e levou ~80 passos para chegar a 0,80, sugerindo que o full fine-tuning perturbou o seguimento de formato e gastou o orçamento inicial reaprendendo o formato antes de evoluir o raciocínio matemático, enquanto as atualizações de baixo posto do LoRA preservaram as capacidades do modelo base. A Marin também apontou que uma divergência maior de log-probabilidade entre amostragem (vLLM) e treino (JAX) pode ter contribuído.

### Princípio e Regra

- **Ancore Novos Sistemas Distribuídos de ML em uma Baseline Síncrona Externa:** Antes de construir infraestrutura distribuída assíncrona do zero, valide seu objetivo, pipeline de dados e modelo base de forma síncrona contra um sistema de referência independente, decompondo acurácia em formato vs. raciocínio. *(Uma baseline conhecida separa regressões algorítmicas e de formato de bugs de concorrência distribuída, economizando semanas de depuração cega ao migrar para execução assíncrona.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A Marin pré-treinou um modelo de 32B em outubro de 2025 e passou cinco meses (novembro de 2025 – março de 2026) construindo um pipeline assíncrono de RL em TPU do zero porque o Google TRC facilita fatias pequenas e preemptíveis e muitos workers de inferência, não um único job grande e estável.
- Avaliou 7 bibliotecas JAX de RL anteriores: Tunix (modo desagregado em sub-malha única acoplada, componentes assíncronos imaturos no outono de 2025, multi-host exige Pathways no GKE), Brax, RLax da DeepMind, PureJaxRL, Stoix (Anakin/Sebulba), Rejax/EvoRL e RLAX/AXLearn da Apple (artigo sendo retirado em março de 2026, sem código público de RL).
- As baselines usaram o Tinker (RL com LoRA em GPUs, citando 'LoRA Without Regret' da Thinking Machines). A Marin migrou de policy gradient com importance sampling para vantagens leave-one-out no estilo RLOO.
- O Llama 3.2 1B foi bem em adição/multiplicação de 3 dígitos, mas alcançou apenas 0,04 no GSM8K após 200 passos; o Llama 3.1 8B Instruct subiu de 0,69 para 0,80 no GSM8K em 1 passo e de 0,26 para 0,51 no MATH em 180 passos.
- No MATH / MATH-500, tanto Tinker quanto o RL síncrono da Marin convergiram para ~0,43 (confirmado em 3 execuções independentes), mas a Marin levou ~2x mais para cruzar 0,40 (80 vs. 35 passos no texto; passo 81 vs. passo 29 no gráfico). A acurácia de formato da Marin começou em 0,47 e levou ~80 passos para chegar a 0,80, enquanto a entropia foi semelhante; divergência de log-probabilidade entre vLLM e JAX também pode ter contribuído.

**O que inferimos para engenharia:**
- Registrar separadamente acurácia de conformidade de formato, correção da tarefa e entropia da política em toda corrida de RL é instrumentação diagnóstica essencial: sem acurácia de formato, uma lentidão de 2x parece indistinguível de um otimizador quebrado ou taxa de aprendizado ruim.
- Decisões de construir vs. adotar infraestrutura de ML devem ser guiadas pela topologia do cluster e economia de preempção (fatias preemptíveis soltas vs. sub-malhas acopladas no GKE), não apenas por checklists genéricos de 'suporta PPO/GRPO'.

*O gate de baseline síncrona e o blueprint de telemetria formato vs. raciocínio abaixo são criações originais operacionalizando a metodologia de validação Tinker-para-Sync da Marin.*

### Exemplo Prático (Exemplo Criado para Ensino): Gate de Baseline Pré-Assíncrono e Diagnóstico de Perturbação de Formato

- **Cenário:** Seu time está lançando uma nova stack de RL com full fine-tuning em TPU e observa que ela fica 2x atrás de uma baseline LoRA em GPU nos passos iniciais.
- **Implementação:** Rode um marco síncrono com 3 sementes antes de habilitar rollouts assíncronos, registrando três curvas ortogonais — acurácia da tarefa, acurácia de formato e entropia da política — junto com um teste de sanidade do modelo base (ganho em 1 passo no GSM8K).

```text
SYNC_BASELINE_GATE:
  1. Base-Model Viability Check (20-step probe):
     - Reject base model if real benchmark stays near noise floor (e.g., 1B -> 0.04 GSM8K)
     - Require non-trivial immediate reward gradient (e.g., 8B -> 0.69 to 0.80 in step 1)
  2. Tri-Metric Telemetry per Eval Step:
     - metric_task_acc   : exact verified answer correctness
     - metric_format_acc : regex/schema compliance independent of answer correctness
     - metric_entropy    : mean token entropy (rules out exploration collapse)
  3. Diagnosis Matrix:
     - task slow + format low (0.47->0.80) + entropy normal => Full-FT format disruption (add warmup/SFT or LoRA)
     - task slow + format high + entropy collapsing         => Learning rate / KL / exploration issue
  4. Exit Criterion to Unlock Async Build:
     - 3 independent sync runs converge within tolerance of external baseline (~0.43 MATH-500)
```

- **Resultado:** Confirma o encanamento do algoritmo e da recompensa em 3 execuções reprodutíveis e aponta se a convergência inicial lenta é perturbação de formato em vez de bug de sistema ou otimizador.

### Como Aplicar Passo a Passo

1. Audite a topologia real do hardware (frequência de preempção, tamanho das fatias, restrições de agendador como ausência de Pathways/GKE) antes de escolher ou construir um framework de RL.
2. Estabeleça uma baseline de referência independente (como RL com LoRA em GPUs) exatamente no benchmark e formato de prompt alvo.
3. Filtre modelos base no benchmark real — nunca apenas em tarefas sintéticas simples — antes de ajustar hiperparâmetros de RL.
4. Registre separadamente acurácia da tarefa, acurácia de formato e entropia de tokens em pelo menos 3 execuções síncronas antes de escrever infraestrutura assíncrona.

- **Onde usar:** Qualquer stack nova de pós-treinamento com RL, migração de acelerador (GPU para TPU ou ASIC) ou decisão arquitetural entre full fine-tuning e LoRA.
- **Quando evitar:** Times com clusters estáveis e não preemptíveis de malha única onde um framework mantido existente (como Tunix com Pathways ou stacks nativas de GPU) já atende todas as restrições.
- **Verificação:** Verifique se 3 execuções síncronas independentes atingem a acurácia assintótica da baseline externa e explique qualquer diferença de velocidade de convergência usando logs de formato e entropia.

### Trade-Offs

- **Construir stack própria de workers soltos vs. adotar biblioteca JAX monolítica existente?** Construir do zero custou cinco meses de engenharia e correção de bugs upstream, mas destravou fatias preemptíveis baratas e abundantes do TRC que frameworks de sub-malha acoplada (dependentes do Pathways no GKE) não conseguiam explorar.
- **Full fine-tuning vs. LoRA no início do pós-treinamento com RL?** Full fine-tuning oferece capacidade irrestrita de parâmetros e alinha-se ao pipeline final da Marin, mas perturbou o seguimento de formato no início (0,47→0,80 em ~80 passos), ficando ~2x mais lento para cruzar 0,40 no MATH-500 do que o LoRA do Tinker.

### Erros Comuns e Anti-Padrões

- Pular direto para RL distribuído assíncrono sem antes reproduzir uma baseline síncrona de referência no mesmo conjunto de dados.
- Ajustar algoritmos de RL em um modelo base fraco (como Llama 3.2 1B marcando 0,04 no GSM8K) só porque ele passa em tarefas sintéticas como aritmética de 3 dígitos.

### Conexões no Cérebro

- **[updates] ai-engineering** (finetuning): Traz evidência empírica de 2026 em TPU/GPU sobre LoRA vs. full fine-tuning em RL: ambos atingem ~0,43 no MATH-500, mas full FT perturba inicialmente o formato (0,47→0,80) e leva ~2x mais passos.
- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Demonstra análise estruturada de trade-off construir vs. adotar ancorada em restrições concretas de infraestrutura (fatias preemptíveis do TRC, ausência de Pathways no GKE) sobre sete bibliotecas candidatas.

---

## 2. Desacoplando Trainer e Actor: Arrow Flight, bfloat16 e Sincronização em Voo

- **Seção original:** ## Async RL: speeding up RL by decoupling training and inference
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/marin-async-rl-from-scratch-tpus#async-rl-decoupling-and-weight-sync

> **Em linguagem simples:** O RL síncrono desperdiça hardware executando geração, treino e avaliação em sequência. Em dezembro de 2025, a Marin separou treino (Levanter) e inferência de rollouts (vLLM) em workers concorrentes sincronizados via Arrow Flight — cortando pela metade o volume de pesos com bfloat16 e movendo o carregamento para threads de fundo para os atores nunca travarem.

### Teoria Completa e Raciocínio

No pipeline síncrono inicial da Marin, cada iteração de RL executava três estágios sequenciais: Generate (Flax) → Train (Flax) → Eval (Levanter). Como cada estágio aguardava o término do anterior, aceleradores ficavam ociosos nas transições e a latência de geração bloqueava diretamente as atualizações de gradiente. Guiada por trabalhos anteriores de RL assíncrono em LLMs (Magistral), a Marin reconstruiu o pipeline em dezembro de 2025 em dois subsistemas concorrentes: um trainer em Levanter rodando atualizações de gradiente e workers actor em vLLM amostrando rollouts continuamente, com pesos atualizados enviados pelo cluster via Apache Arrow Flight.

Desacoplar treino e inferência expôs imediatamente a sincronização de pesos como o principal gargalo de sistemas. O RL on-policy assume que os atores amostram com pesos próximos aos parâmetros atuais do trainer, exigindo envios frequentes — mas, em escala de LLM, cada sincronização movimenta dezenas de gigabytes. Uma sincronização lenta impõe uma escolha ruim: pausar a geração durante a transferência ou deixar os atores amostrando de políticas cada vez mais defasadas. A Marin resolveu o problema com duas otimizações diretas de infraestrutura.

Primeiro, converter os pesos para `bfloat16` antes da transferência em rede (PR #2388) reduziu o volume pela metade, de 32 GB para 16 GB, e cortou o tempo de transferência de 29 segundos para 14 segundos. Segundo, a Marin implementou threads de sincronização em segundo plano para atualizações em voo (PR #2325): em vez de pausar a geração a cada atualização (mantendo a transferência no caminho crítico da inferência), os workers de rollout aguardam apenas os pesos iniciais e seguem gerando continuamente enquanto pesos mais novos são transferidos e recarregados a quente (hot-reload) em segundo plano.

No MATH-500, esse primeiro pipeline assíncrono igualou a qualidade do RL síncrono — subindo de 0,26 para 0,50 em 10 passos — com ganho de velocidade de 1,21x e redução expressiva na cauda: o tempo médio por iteração caiu de 3,71 min para 3,07 min (iterações/minuto subiu de 0,269 para 0,326), a mediana caiu de 3,48 min para 3,02 min, o intervalo mínimo de 3,07 min para 2,40 min e o máximo de 5,63 min para 3,82 min. Otimizações contínuas até março de 2026 multiplicaram esses ganhos: na mesma fatia TPU v5, com o mesmo tamanho de batch e o mesmo passo de forward/backward de ~60s, o tempo mediano de relógio por passo de treino caiu de 171s em janeiro para 94–103s em março, enquanto o tempo de envio de pesos caiu de 26s para 8s.

### Princípio e Regra

- **Remova a Sincronização de Pesos do Caminho Crítico dos Rollouts:** Reduza os pesos sincronizados para a precisão de inferência (bfloat16) antes da serialização em rede e faça streaming/hot-reload em threads de fundo para que os workers bloqueiem apenas na inicialização. *(Atualizações síncronas que param o mundo impõem um trade-off artificial entre aceleradores de inferência ociosos e políticas defasadas; sobrepor transferência e amostragem elimina bolhas de ociosidade mantendo o atraso da política limitado.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O RL síncrono rodava Generate (Flax) -> Train (Flax) -> Eval (Levanter) sequencialmente; o RL assíncrono (construído em dezembro de 2025) roda Trainer (Levanter) e Actor (vLLM) concorrentemente com pesos sincronizados via Arrow Flight.
- PR #2388: Converter pesos para bfloat16 antes da transferência reduziu o payload pela metade (32 GB para 16 GB) e o tempo de 29s para 14s.
- PR #2325: Threads de sincronização em segundo plano fazem workers de rollout esperar apenas pelos pesos iniciais, continuando a amostrar enquanto novos pesos são transferidos e recarregados a quente em fundo.
- Benchmark inicial Async vs. Sync (igualando 0,26 -> 0,50 no MATH-500 em 10 passos, speedup de 1,21x): média 3,71 min -> 3,07 min; iterações/min 0,269 -> 0,326; mediana 3,48 min -> 3,02 min; mínimo 3,07 min -> 2,40 min; máximo 5,63 min -> 3,82 min.
- Vazão posterior na mesma fatia TPU v5 (mesmo batch size e mesmo forward/backward de ~60s): mediana de relógio por passo de treino caiu de 171s (janeiro) para 94–103s (março), e tempo de envio de pesos caiu de 26s para 8s.

**O que inferimos para engenharia:**
- Mesmo atingindo 94–103s por passo com ~60s de forward/backward, ainda restam ~34–43s de overhead fora de computação — tornando o profiling contínuo por etapa (computação vs. sync vs. eval vs. padding) essencial para localizar o próximo gargalo.
- Hot-reloads em segundo plano introduzem um trade-off sutil de reprodutibilidade: a versão exata dos pesos por trás de cada rollout passa a depender do relógio de parede, exigindo tags de versão de política e monitoramento da razão de importance sampling.

*O loop double-buffered de hot-reload em segundo plano com Arrow Flight e bfloat16 abaixo é um blueprint original sintetizando os PRs #2388 e #2325.*

### Exemplo Prático (Exemplo Criado para Ensino): Loop de Worker com Sincronização Não Bloqueante de Pesos bfloat16 via Arrow Flight

- **Cenário:** Um worker de rollout vLLM de 8B parâmetros trava por 29 segundos a cada passo de treino esperando pesos em float32 vindos do trainer JAX/Levanter.
- **Implementação:** Converta os parâmetros do trainer para bfloat16 antes de servir via Arrow Flight, bloqueie o actor apenas até receber a versão 0 e rode uma thread de fundo que baixa versões mais novas para um buffer auxiliar antes de trocar atomicamente os pesos ativos entre batches de rollout.

```text
class AsyncRolloutActor:
    def start(self, flight_client):
        # Block ONCE for initial weights (PR #2325)
        weights, self.version = flight_client.fetch_latest(dtype="bfloat16")  # 16GB vs 32GB (PR #2388)
        self.vllm_engine.load_weights(weights)
        self.bg_thread = Thread(target=self._sync_loop, args=(flight_client,), daemon=True)
        self.bg_thread.start()

    def _sync_loop(self, flight_client):
        while self.running:
            latest_ver = flight_client.poll_version()
            if latest_ver > self.version:
                staged = flight_client.fetch_version(latest_ver, dtype="bfloat16")
                self.pending_swap.put((latest_ver, staged))  # Does not halt active generation

    def generate_batch(self, prompts):
        if not self.pending_swap.empty():
            new_ver, staged = self.pending_swap.get_nowait()
            self.vllm_engine.hot_reload(staged)
            self.version = new_ver
        return self.vllm_engine.sample(prompts, policy_version=self.version)
```

- **Resultado:** Reduz a largura de banda de rede pela metade imediatamente, tira a transferência do caminho crítico de inferência, encolhe a latência de cauda (5,63 min → 3,82 min) e marca cada rollout com sua versão exata de política.

### Como Aplicar Passo a Passo

1. Meça a decomposição exata do tempo por passo (computação forward/backward, geração de rollouts, serialização/transferência de pesos e eval) antes de refatorar.
2. Desacople trainer e actor em pools independentes de workers conectados por transporte de alta vazão (como Apache Arrow Flight).
3. Converta os pesos para `bfloat16` (alinhado ao dtype de inferência) no lado do trainer antes da transferência para cortar payload e tempo de rede pela metade.
4. Mova a recepção e o hot-reload de pesos para threads em segundo plano para que os atores esperem apenas pelos pesos iniciais e marquem cada trajetória com sua versão de pesos.

- **Onde usar:** Pipelines de RL para LLMs onde geração de rollouts e transferência de pesos consomem >25% do tempo de passo ou onde treino e inferência rodam em fatias separadas de aceleradores.
- **Quando evitar:** Modelos pequenos onde rollout+treino síncrono já roda em milissegundos, ou execuções estritamente on-policy de depuração onde atraso zero de política é necessário para isolar um bug algorítmico.
- **Verificação:** Confirme que o RL assíncrono iguala as curvas de recompensa/avaliação do RL síncrono por 10+ passos enquanto reduz tanto a mediana quanto o máximo dos intervalos e mantém a transferência fora da linha ativa de amostragem.

### Trade-Offs

- **Hot-reload em segundo plano em voo vs. barreiras síncronas de parada para sincronizar pesos?** Atualizações em voo eliminam bolhas de ociosidade na inferência e reduzem a latência de cauda (máximo de 5,63→3,82 min), ao custo de um leve atraso de política dependente do relógio (leve off-policyness) que exige correção por importance sampling e monitoramento da razão.
- **Transferir pesos em bfloat16 vs. pesos mestres completos em float32?** Enviar bfloat16 corta payload e latência em 2x (32→16 GB, 29s→14s) com impacto desprezível porque a inferência vLLM já executa em menor precisão, embora os pesos mestres do otimizador devam permanecer em float32 no trainer.

### Erros Comuns e Anti-Padrões

- Transmitir checkpoints completos em float32 do trainer para workers de inferência que os convertem para bfloat16 logo ao chegar.
- Pausar todos os workers de rollout em uma barreira global a cada envio de pesos, anulando o ganho de vazão do desacoplamento assíncrono.

### Conexões no Cérebro

- **[updates] ai-engineering** (inference-optimization): Estende o Cap. 9 de AIE (otimização de inferência) para pós-treinamento com RL: tratar motores de rollout como consumidores contínuos em bfloat16 via Arrow Flight com hot-reload tira a inferência do caminho crítico.
- **[confirms] philosophy-design** (designing-for-performance): Confirma o princípio do caminho crítico do Cap. 20 de Ousterhout: cortar o payload pela metade (32→16 GB) e tirar a transferência do caminho crítico reduziu o passo de 171s para 94–103s mesmo com a computação central fixa em ~60s.

---

## 3. Depurando Divergência Silenciosa: O Bug de `top_k=-1` em TPU e a Normalização da Perda

- **Seção original:** ## Tracking down a mysterious divergence
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/marin-async-rl-from-scratch-tpus#silent-inference-and-loss-bugs

> **Em linguagem simples:** Duas execuções idênticas de RL assíncrono apresentaram métricas de treino iguais, mas divergiram drasticamente na avaliação (0,514 vs. colapso para 0,36). Testes cruzados de temperatura entre GPU e TPU expuseram um bug de 2 linhas no `tpu-inference` que convertia silenciosamente `top_k=-1` ('todos os tokens') em `top_k=1` (decodificação gulosa), junto com uma regressão separada de normalização da perda DAPO que custou 13% de acurácia.

### Teoria Completa e Raciocínio

Logo após migrar para o RL assíncrono, a Marin encontrou um modo de falha desconcertante: duas execuções com configuração e semente idênticas divergiram após dezenas de passos — uma atingiu pico de 0,514 de acurácia, enquanto a outra chegou a 0,482 e colapsou para 0,36. De forma reveladora, todas as métricas de treino (perda, KL, recompensas e acurácia de treino) permaneceram indistinguíveis entre as duas corridas; a divergência aparecia exclusivamente na avaliação em tempo de inferência.

A Marin conduziu uma triagem disciplinada de três hipóteses (issue #2260). Primeiro, testar o limite de tokens truncando saídas para igualar `max_tokens=512` do Tinker manteve a acurácia muito acima do Tinker e não eliminou a divergência. Segundo, variar a temperatura no Tinker trouxe uma pista forte: mudar `temp` de `1.0` para `0.0` elevou a acurácia do Tinker de 0,294 para 0,442 — semelhante aos números suspeitamente altos da Marin. Terceiro, rodar um teste diferencial direto de vLLM com `temp=0` vs. `temp=1` em GPU e TPU matou a charada: na GPU, a acurácia caiu de 42,1% para 28,3% como esperado, enquanto na TPU ficou em 40,9% vs. 41,7% — nenhuma diferença. O vLLM em TPU estava ignorando silenciosamente a temperatura, tornando gulosas todas as avaliações assíncronas anteriores.

Rastrear o código até `input_batch.py` na biblioteca upstream `tpu-inference` revelou o bug exato de duas linhas: `if top_k <= 0 or top_k >= vocab_size: top_k = 1`. Embora a documentação do vLLM defina que `top_k=-1` significa 'considerar todos os tokens', o `tpu-inference` convertia `-1` em `1`, selecionando apenas o token de maior probabilidade independentemente da temperatura. A Marin abriu o relato `tpu-inference #1386` e teve sua correção mesclada. O bug também ofereceu uma explicação plausível para o não determinismo observado: sob amostragem gulosa forçada, pequenas diferenças de ponto flutuante na ordenação de logits desempatam de formas distintas entre execuções.

Separadamente, a Marin capturou uma segunda regressão silenciosa: trocar a perda DAPO de normalização global por token para normalização por exemplo supervalorizou respostas curtas em relação a cadeias longas de raciocínio e custou 13% de acurácia. Depois de corrigir tanto o bug de `top_k` no `tpu-inference` quanto a normalização da perda, o Pass@1 no MATH-500 atingiu 0,46 em 10 passos e convergiu de forma estável em 0,46 (±0,02; média do gráfico = 0,45, ±2σ = 0,028) ao longo de 186 passos de treino.

### Princípio e Regra

- **Execute Testes de Paridade Comportamental Entre Plataformas em Todo Backend de Acelerador:** Trate a semântica de amostragem (`temperature`, `top_k=-1`, `top_p`, `seed`) e a matemática de normalização da perda como invariantes executáveis verificadas por testes diferenciais GPU vs. TPU, nunca presumidas pela documentação. *(Interpretações erradas silenciosas de valores sentinela (como converter `top_k=-1` para `1`) não disparam exceções e deixam as curvas de perda limpas enquanto invalidam silenciosamente todos os rollouts e avaliações.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Duas corridas idênticas de RL assíncrono (mesma config e semente) divergiram na avaliação: uma atingiu pico de 0,514 e a outra chegou a 0,482 e colapsou para 0,36, apesar de métricas de treino (perda, KL, recompensas e acurácia de treino) idênticas.
- Triagem na issue #2260: (1) `max_tokens=512` não resolveu; (2) Tinker com `temp=0.0` vs. `1.0` elevou a acurácia de 0,294 para 0,442; (3) vLLM com `temp=0` vs. `temp=1` caiu de 42,1% para 28,3% na GPU, mas ficou em 40,9% vs. 41,7% na TPU.
- Causa raiz em `tpu-inference/input_batch.py`: `if top_k <= 0 or top_k >= vocab_size: top_k = 1` violou o contrato `top_k=-1` ('considerar todos os tokens') do vLLM e forçou decodificação gulosa; corrigido e mesclado em `tpu-inference #1386`. Hipótese de desempate em ponto flutuante nos logits sob modo guloso explicou o não determinismo.
- Separadamente, trocar a perda DAPO de normalização global por token para normalização por exemplo supervalorizou respostas curtas frente a cadeias longas e custou 13% de acurácia.
- Após ambas as correções, o Pass@1 no MATH-500 chegou a 0,46 em 10 passos e manteve convergência estável em 0,46 (±0,02; média do gráfico = 0,45, ±2σ = 0,028) por 186 passos.

**O que inferimos para engenharia:**
- Como trajetórias de raciocínio têm forte assimetria de comprimento, qualquer alteração na normalização do policy gradient (por token vs. por sequência) deve ter teste unitário explícito comparando o peso de gradiente por token entre uma resposta de 50 e outra de 500 tokens.
- Sempre que a acurácia de avaliação divergir enquanto as métricas de treino permanecem idênticas, inspecione primeiro o caminho de amostragem do motor de inferência antes de mexer em hiperparâmetros do otimizador.

*A suíte de testes de invariantes de amostragem e normalização de perda abaixo é uma criação original para capturar automaticamente no CI tanto o bug `tpu-inference #1386` quanto a regressão de 13% da normalização DAPO.*

### Exemplo Prático (Exemplo Criado para Ensino): Suíte de CI para Paridade de Amostragem e Normalização por Token

- **Cenário:** Você atualiza o backend vLLM para TPU e refatora a função de perda DAPO/RLOO antes de disparar um treino de RL de vários dias.
- **Implementação:** Execute duas asserções rápidas pré-voo: (1) gere 16 completações para o mesmo prompt ambíguo com `temp=1.0, top_k=-1` e garanta diversidade não nula (pegando travas gulosas silenciosas), e (2) valide magnitude igual de gradiente por token entre sequências curtas e longas na perda DAPO.

```text
def test_sampling_honors_temperature_with_default_topk(engine):
    # Catches tpu-inference #1386: top_k=-1 silently clamped to top_k=1
    samples = engine.generate(
        ["Solve: 17 * 23 = "], n=16, temperature=1.0, top_k=-1, max_tokens=64
    )
    unique_outputs = {s.text for s in samples}
    assert len(unique_outputs) >= 4, "Silent greedy clamp detected! Check top_k=-1 handling."

def test_dapo_global_token_normalization():
    # Catches 13% accuracy regression from per-example normalization
    short_tok_losses = jnp.ones((1, 20))   # 20 tokens
    long_tok_losses  = jnp.ones((1, 200))  # 200 tokens
    total_tokens = 20 + 200
    # Global token norm weights every token identically (1 / total_tokens)
    loss = (short_tok_losses.sum() + long_tok_losses.sum()) / total_tokens
    assert jnp.isclose(loss, 1.0)
    # Per-example norm would give short tokens 10x the gradient weight of long tokens!
```

- **Resultado:** Captura amostragem gulosa silenciosa no acelerador alvo e distorção de gradiente por exemplo em segundos, antes de gastar orçamento de TPU.

### Como Aplicar Passo a Passo

1. Adicione um teste pré-voo de sanidade de amostragem no hardware alvo verificando se `temp=1.0, top_k=-1` gera diversidade real e altera a acurácia em relação a `temp=0.0`.
2. Sempre que as métricas de treino coincidirem entre execuções enquanto a avaliação diverge, isole primeiro o backend de inferência via teste diferencial entre plataformas (GPU vs. TPU).
3. Audite valores sentinela (`top_k=-1`, `top_p=1.0`, `seed=None`) nas fronteiras entre configurações de treino e motores de inferência específicos de hardware.
4. Use normalização global por token (não por exemplo) em perdas estilo DAPO para cadeias de raciocínio de tamanho variável, protegida por teste unitário comparando sequências curtas e longas.

- **Onde usar:** Qualquer stack heterogênea de RL combinando framework de treino (JAX/PyTorch) com motor de inferência externo (vLLM, SGLang, tpu-inference), especialmente após atualizações de backend ou refatorações da perda.
- **Quando evitar:** Não trate paridade de acurácia em `temp=0.0` sozinha como suficiente — a paridade gulosa passa mesmo quando a amostragem estocástica está completamente quebrada.
- **Verificação:** Confirme que `temp=0.0` vs. `temp=1.0` com `top_k=-1` produz variações estatisticamente equivalentes em TPU e GPU, e confirme que corridas pós-correção permanecem estáveis dentro de ±2σ por 100+ passos.

### Trade-Offs

- **Normalização global por token vs. normalização por exemplo em RL de raciocínio?** A normalização global por token mantém o peso de gradiente por token uniforme entre tamanhos de resposta, impedindo que respostas curtas dominem as atualizações; a normalização por exemplo supervaloriza trajetórias curtas e custou 13% de acurácia à Marin.
- **Fixar um fork interno de inferência vs. contribuir correções upstream (como `tpu-inference #1386`)?** Contribuir upstream leva um pouco mais de tempo em revisão e merge, mas elimina dívida recorrente de rebase e protege todo o ecossistema contra avaliações silenciosamente gulosas.

### Erros Comuns e Anti-Padrões

- Presumir que um backend de acelerador implementa todo valor sentinela (como `top_k=-1`) de forma idêntica à implementação de referência em CUDA.
- Culpar instabilidade do algoritmo de RL ou mexer em learning rate quando as métricas de treino coincidem e apenas a avaliação diverge.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (a-pragmatic-approach): Exemplifica o rigor diagnóstico de 'Select Isn't Broken' do PRAG — provando o bug por eliminação controlada (tokens -> temperatura -> GPU vs. TPU) antes de culpar hardware ou aleatoriedade.
- **[confirms] ai-engineering** (evaluation-methodology): Confirma que bugs silenciosos de decodificação podem inflar ou desestabilizar notas de benchmark sem gerar erros, exigindo verificação explícita de parâmetros de amostragem nos pipelines de avaliação.

---

## 4. Resiliência a Preempção em 500 Passos, Diagnóstico de Reprodutibilidade e Deriva sem KL

- **Seção original:** ## Longer runs: 500 steps with preemption
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/marin-async-rl-from-scratch-tpus#preemption-resilience-and-long-horizon-drift

> **Em linguagem simples:** A migração para o agendador Iris da Marin destravou execuções preemptíveis de 500 passos com recuperação invisível por checkpoint — revelando uma falha de checkpoint temporário não atômico no passo 469, deriva consistente de ~5 pontos sem regularização KL, amostragem vLLM em TPU sem semente e uma razão de importance sampling sólida em 0,94–0,96 provando paridade numérica entre trainer e inferência.

### Teoria Completa e Raciocínio

Até fevereiro de 2026, a execução mais longa concluída pela Marin tinha 186 passos; experimentos em Code-R1 e AIME haviam desestabilizado por volta do passo 240, e nenhuma corrida tinha sobrevivido a uma preempção real de TPU. Em março de 2026, a Marin migrou o pipeline para seu novo agendador Iris, ganhando um coordenador in-cluster, retomada por checkpoint e watchdogs por fase — timeouts individuais em cada etapa do rollout para que travamentos falhem explicitamente em vez de congelar fatias caras de TPU. Para testar estabilidade em longo horizonte e recuperação de preempção, a Marin disparou três corridas idênticas de 500 passos no MATH-500 (mesma configuração, semente 0) com Llama 3.1 8B Instruct usando RLOO sem termo de regularização KL.

As execuções trouxeram um grande marco operacional junto com uma lição clássica de durabilidade de armazenamento. As corridas 2 e 3 sofreram duas e uma preempções no meio do treino, respectivamente; ambas retomaram automaticamente do último checkpoint e os pontos de retomada são completamente invisíveis nas curvas de treino e avaliação. A corrida 1 morreu no passo 469 — não por preempção, mas porque uma gravação de checkpoint falhou depois que o checkpoint temporário anterior já havia sido apagado. A Marin corrigiu imediatamente o mecanismo para manter o checkpoint temporário anterior até que o novo seja concluído com sucesso.

Cientificamente, as três corridas expuseram a natureza exata da instabilidade em longo horizonte sem regularização KL: o Pass@1 de teste no MATH-500 atingiu pico de 0,51–0,53 entre os passos 76 e 247 e depois derivou ~5 pontos para baixo, chegando a 0,43–0,45 no passo 500. De forma decisiva, a acurácia de treino seguiu o mesmo arco — atingindo pico de 0,71–0,78 entre os passos 250 e 360 e depois recuando — descartando overfitting clássico (memorização) e provando que a política estava se degradando no próprio conjunto de treino. Ver esse padrão pela terceira vez (após Code-R1 e AIME) em três réplicas colocou a regularização KL no topo das prioridades.

Por fim, a Marin investigou por que três corridas com semente 0 acompanharam uma à outra dentro de ~2 pontos (o piso de ruído σ ≈ 0,02 de uma avaliação de 500 problemas), mas não eram idênticas bit a bit. Como o treino no Levanter em TPU é reprodutível bit a bit em hardware fixo e retomadas anteriores não alteravam trajetórias, a variação vinha do lado dos rollouts. A apuração encontrou duas causas: (1) o vLLM em TPU ignorava silenciosamente sementes de amostragem por requisição, fazendo cada worker amostrar de um gerador sem semente (o PR #5256 adicionou depois semente no nível do motor); e (2) com atualizações em voo, a versão exata dos pesos usada em cada rollout depende do tempo de relógio, ainda mais perturbado pelas preempções. Para descartar deriva numérica, bugs de sincronização, políticas defasadas ou divergência de kernels entre JAX e vLLM, a Marin verificou a razão de importance sampling trainer/inferência: ela manteve média estável de 0,94–0,96 nas três corridas sem derivar ao longo dos 500 passos — confirmando que as duas políticas permaneceram alinhadas.

### Princípio e Regra

- **Instrumente a Paridade Trainer/Inferência e Proteja Checkpoints Atomicamente:** Nunca apague o checkpoint temporário anterior antes de o novo ser gravado com sucesso, proteja cada fase de rollout com watchdog de timeout e monitore continuamente a razão de importance sampling trainer/inferência (~1,0) junto com acurácia de treino e avaliação. *(Commit atômico antes da limpeza evita perda fatal como a do passo 469, watchdogs transformam travamentos silenciosos em alertas acionáveis e uma razão IS estável em ~0,95 separa variância estocástica saudável de bugs catastróficos de sincronização ou kernel.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Antes de março de 2026, a corrida mais longa tinha 186 passos; Code-R1 e AIME desestabilizaram por volta do passo 240 e nenhuma corrida sobrevivera a preempção. A migração em março para o agendador Iris trouxe coordenador in-cluster, retomada por checkpoint e watchdogs por fase.
- Três corridas idênticas com semente 0 e 500 passos no MATH-500 com Llama 3.1 8B Instruct (RLOO, sem KL): corridas 2 e 3 sobreviveram a 2 e 1 preempções de forma invisível; corrida 1 morreu no passo 469 porque uma gravação de checkpoint falhou após apagar o checkpoint temporário anterior (corrigido mantendo o temporário anterior até o novo pousar).
- Sem KL, o Pass@1 de teste teve pico em 0,51–0,53 (passos 76–247) e caiu ~5 pts para 0,43–0,45 até o passo 500; a acurácia de treino também teve pico em 0,71–0,78 (passos 250–360) e caiu, descartando overfitting.
- As corridas ficaram dentro de ~2 pts (piso de ruído σ ≈ 0,02 em 500 problemas), mas não foram idênticas apesar da reprodutibilidade bit a bit do Levanter em TPU: o vLLM em TPU ignorava sementes por requisição (PR #5256 adicionou depois semente no motor) e versões de pesos em voo dependem do tempo de relógio e preempções.
- A razão de importance sampling trainer/inferência teve média de 0,94–0,96 nas três corridas sem derivar em 500 passos, descartando bugs de sincronização, políticas defasadas ou incompatibilidade de kernels entre JAX e vLLM.

**O que inferimos para engenharia:**
- Alertar quando a razão de importance sampling trainer/inferência sair de uma faixa saudável (ex.: <0,85 ou >1,15, ou derivar monotonicamente para longe de 1,0) funciona como canário precoce contra corrupção silenciosa de sincronização ou divergência de kernels em stacks heterogêneas.
- A resiliência a preempção precisa ser testada deliberadamente em horizontes de centenas de passos, pois bugs transitórios como limpeza não atômica de checkpoints só aparecem quando um erro de escrita coincide com a janela de remoção.

*O gerenciador atômico de checkpoints com dois slots e o monitor de watchdogs por fase / razão IS abaixo são um blueprint original capturando as lições do agendador Iris e do passo 469 da Marin.*

### Exemplo Prático (Exemplo Criado para Ensino): Gerenciador Atômico de Checkpoint com Dois Slots e Watchdog de Razão IS

- **Cenário:** Um job de RL de 500 passos roda em fatias preemptíveis de TPU onde escritas em armazenamento falham ocasionalmente no meio do commit e workers podem travar na rede.
- **Implementação:** Grave cada novo checkpoint temporário em um caminho versionado novo, atualize atomicamente um ponteiro `LATEST` apenas após verificação de integridade e remova o temporário anterior somente depois — envolvendo cada fase de rollout em timeout de watchdog e registrando a razão IS trainer/vLLM a cada passo.

```text
def save_checkpoint_atomic(store, step, state, prev_temp_path):
    new_path = f"ckpt/step_{step:06d}.tmp"
    store.write_and_fsync(new_path, state)
    store.verify_manifest(new_path)
    store.atomic_rename(new_path, f"ckpt/step_{step:06d}")
    store.atomic_write("ckpt/LATEST", f"step_{step:06d}")
    # ONLY delete previous temporary checkpoint AFTER new one has landed!
    if prev_temp_path and store.exists(prev_temp_path):
        store.delete(prev_temp_path)

def monitor_step_health(phase_durations, phase_limits, is_ratio):
    for phase, sec in phase_durations.items():
        if sec > phase_limits[phase]:
            raise WatchdogTimeout(f"Rollout phase '{phase}' hung ({sec:.1f}s > {phase_limits[phase]}s)")
    if not (0.85 <= is_ratio <= 1.15):
        alert(f"Policy/kernel parity drift detected: IS ratio = {is_ratio:.3f} (expected ~0.94-0.96)")
```

- **Resultado:** Elimina perdas fatais de checkpoint como a do passo 469, expõe fases de rollout travadas imediatamente e comprova alinhamento numérico entre trainer e inferência ao longo de execuções com múltiplas preempções.

### Como Aplicar Passo a Passo

1. Implemente checkpointing com commit-antes-da-limpeza: mantenha o checkpoint temporário anterior intacto até que o novo seja gravado, verificado e confirmado.
2. Anexe watchdogs por fase a cada etapa de um passo de rollout (envio de prompts, geração no vLLM, execução de recompensa/verificador, sync de pesos) para que travamentos falhem rápido em vez de queimar horas ociosas de TPU.
3. Registre continuamente a razão de importance sampling trainer/inferência (alvo saudável perto de 1,0, ex.: 0,94–0,96) para distinguir variância estocástica de pesos defasados ou divergência de kernels JAX/vLLM.
4. Plote a acurácia de treino junto com a de teste ao longo de 300–500 passos; se ambas caírem após pico perto de ~250 passos, ative regularização KL em vez de culpar overfitting.

- **Onde usar:** Execuções distribuídas de RL de longo horizonte (>200 passos) em computação preemptível na nuvem (TPUs TRC, GPUs spot) usando motores separados de treino e inferência.
- **Quando evitar:** Testes rápidos de fumaça (<50 passos) onde rotação de checkpoints é desnecessária, embora watchdogs por fase e registro da razão IS sejam baratos o bastante para manter sempre ativos.
- **Verificação:** Injete uma preempção simulada e uma falha de gravação de checkpoint durante um teste: confirme que a retomada não gera descontinuidade nas curvas nem perde o último checkpoint temporário válido, enquanto a razão IS permanece estável perto de ~0,95.

### Trade-Offs

- **Manter um checkpoint temporário extra até o commit vs. minimizar pico de armazenamento?** Manter o checkpoint temporário anterior dobra o armazenamento transitório durante a breve janela de commit, mas evita quedas irrecuperáveis como a corrida 1 morrendo no passo 469.
- **Omitir regularização KL por ganhos mais rápidos no pico vs. incluir KL para estabilidade em longo horizonte?** RLOO sem KL sobe rápido até 0,51–0,53 no MATH-500, mas degrada consistentemente ~5 pontos nos 300 passos seguintes (e desestabiliza o Code-R1 após ~240 passos), tornando o KL essencial para treinos sustentados.

### Erros Comuns e Anti-Padrões

- Apagar o checkpoint temporário anterior antes de a nova gravação terminar com sucesso, deixando um único erro de I/O capaz de destruir 469 passos de progresso.
- Presumir que uma queda de 5 pontos na avaliação após o passo 250 é overfitting sem checar se a acurácia de treino também está caindo.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Reforça o design defensivo do Cap. 4 de PRAG: substituição atômica de checkpoints e watchdogs por fase partem do princípio de que falhas de disco e rede ocorrerão em execuções de 500 passos.
- **[updates] ai-engineering** (finetuning): Adiciona evidência concreta de 2026 em RL de longo horizonte: sem regularização KL, políticas RLOO deterioram tanto no treino quanto no teste após ~250 passos, enquanto uma razão IS plana de 0,94–0,96 valida a paridade trainer/inferência.

---

## 5. Portando Novas Famílias de Modelos (Qwen 2.5) e Endurecendo Verificadores (AIME25 e HumanEval+)

- **Seção original:** ## Expanding to new models and benchmarks (Qwen 2.5, AIME25, HumanEval+)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/marin-async-rl-from-scratch-tpus#model-porting-and-hard-benchmark-verifiers

> **Em linguagem simples:** Expandir além de Llama e MATH-500 expôs três classes completamente distintas de falha: armadilhas silenciosas ao portar o Qwen 2.5, ruído extremo de 3% por questão nas 30 perguntas do AIME25 e um verificador de código do HumanEval+ quebrado que reportava ~100% de acurácia em 26 passos sem nunca invocar a função de validação.

### Teoria Completa e Raciocínio

Para ir além do MATH-500 saturado rumo a raciocínio em nível AIME, a Marin adicionou suporte ao Qwen 2.5 — comprovadamente mais forte que o Llama em matemática AIME em trabalhos anteriores (Dr. GRPO). Integrar uma segunda família de modelos em uma stack heterogênea JAX/Levanter + vLLM/TPU (PRs #2446, #2456, #2458) expôs três armadilhas de sistemas nada óbvias: (1) o Qwen 2.5 não estava registrado no `tpu-inference`, fazendo o motor cair silenciosamente para um caminho lento em PyTorch sem lançar erro; (2) a sincronização de pesos quebrava porque o Qwen reorganiza (`reshape`) `q_proj` de forma diferente do Llama; e (3) o Qwen preenche seu vocabulário até 152.064 tokens para alinhamento de hardware, conflitando com o redimensionamento automático de vocabulário do Levanter.

Com o Qwen 2.5 rodando de forma limpa, a Marin mirou o AIME25 (benchmark usado por OLMo 3, GLM 4.7 e DeepSeek) e descobriu que o AIME é difícil de avaliar antes mesmo de ser difícil de treinar. Como o AIME tem apenas 30 questões, uma única questão altera o Pass@1 em ~3%, tornando ilegíveis as primeiras estimativas de Pass@k por subamostragem. A Marin reduziu esse ruído implementando um estimador combinatório de Pass@k (seguindo Codex, lighteval e DeepMath) e aumentando o número de amostras de avaliação K por tarefa para 32 (PR #2493). Treinar o Qwen 2.5 7B no DeepMath-103K (PR #2441) elevou o Pass@16 de forma constante até 0,40, mas o Pass@1 permaneceu perto de zero após 40 passos (bem abaixo da meta de 0,175) — levando à hipótese de que o Pass@16 precisa cruzar um limiar antes de o Pass@1 decolar, exigindo treino mais longo e prompts mais alinhados.

Por fim, a Marin expandiu para geração de código no HumanEval+, onde recompensas exigem executar o código gerado contra suítes reais de testes. A primeira corrida de código pareceu boa demais para ser verdade: a acurácia disparou para ~100% em 26 passos. Inspecionar o harness de execução revelou um bug clássico de verificador silencioso — o ambiente de avaliação executava os scripts de teste sem nunca invocar a função de validação, concedendo recompensa máxima para quase tudo. Desconfiar imediatamente de uma curva 'boa demais' salvou toda a frente de código.

Após corrigir o verificador e auditar a execução ponta a ponta, a Marin reproduziu os resultados do Code-R1 (PR #2286) treinando o Qwen 2.5 7B Instruct em 2 mil questões do LeetCode: o Pass@1 no HumanEval+ subiu de 0,80 para 0,84 em 264 passos, muito próximo dos 0,848 publicados pelo Code-R1. Em consonância com MATH-500 e AIME, o Pass@1 desestabilizou após ~240 passos — reforçando que omitir o termo de regularização KL do Code-R1 era a causa comum do colapso tardio.

### Princípio e Regra

- **Teste Adversarialmente Todo Novo Adaptador de Modelo e Verificador de Recompensa:** Antes de lançar RL em uma nova família de modelos ou benchmark, valide o registro em kernel nativo do acelerador, formatos de tensores/vocabulário no sync de pesos, rejeição de casos negativos pelo verificador e estimação combinatória não enviesada de Pass@k. *(Fallbacks silenciosos para PyTorch queimam computação, verificadores de código quebrados dão 100% de recompensa para respostas vazias e subamostragem ingênua de Pass@k em benchmarks de 30 questões afoga sinais reais de treino em ruído.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O suporte ao Qwen 2.5 (PR #2446, PR #2456, PR #2458) exigiu três correções: (1) registrar o Qwen no `tpu-inference` para evitar fallback silencioso para um caminho lento em PyTorch, (2) tratar o reshape diferente de `q_proj` do Qwen no sync de pesos e (3) resolver o conflito entre o vocabulário acolchoado de 152.064 tokens do Qwen e o redimensionamento automático do Levanter.
- O AIME25 tem apenas 30 questões (1 questão muda o Pass@1 em 3%). A Marin implementou um estimador combinatório de Pass@k (Codex, lighteval, DeepMath) e aumentou o número de amostras de avaliação K por tarefa para 32 (PR #2493).
- Treinando Qwen 2.5 7B no DeepMath-103K (PR #2441): Pass@16 subiu de forma constante até 0,40, enquanto Pass@1 permaneceu próximo de zero após 40 passos (longe da meta de 0,175); hipótese de que Pass@16 precisa cruzar um limiar antes de o Pass@1 reagir.
- RL de código no HumanEval+: a primeira corrida subiu para ~100% em 26 passos porque o ambiente de avaliação executava os scripts de teste sem invocar a função de validação.
- Após corrigir a avaliação (PR #2286), Qwen 2.5 7B Instruct treinado em 2 mil questões do LeetCode elevou o HumanEval+ de 0,80 para 0,84 em 264 passos (alinhado aos 0,848 do Code-R1) e desestabilizou após ~240 passos sem o termo KL do Code-R1.

**O que inferimos para engenharia:**
- Todo verificador de recompensa deve trazer um autoteste de 3 casos (solução correta conhecida -> 1,0; solução sintaticamente válida porém errada -> 0,0; stub vazio/no-op -> 0,0); um verificador que não rejeita a solução errada ou o stub captura na hora o bug do validador não invocado antes do passo 1.
- Acompanhar tanto Pass@16 (fronteira de capacidade) quanto Pass@1 (confiabilidade em tentativa única) evita encerrar cedo demais corridas em benchmarks difíceis nas quais a diversidade de raciocínio melhora antes de a acurácia em amostra única inflexionar.

*O estimador combinatório não enviesado de Pass@k e o autoteste adversarial de verificador abaixo são implementações originais codificando as lições do PR #2493 e da depuração do HumanEval+ da Marin.*

### Exemplo Prático (Exemplo Criado para Ensino): Estimador Combinatório de Pass@k e Autoteste Adversarial de Verificador de Código

- **Cenário:** Você está integrando uma avaliação de matemática de 30 questões (AIME25) e um verificador de código em sandbox (HumanEval+) ao seu pipeline de RL.
- **Implementação:** Calcule o Pass@k combinatório exato sobre todas as n=32 amostras por tarefa em vez de subamostragem ruidosa, e exija um gate obrigatório de casos negativos em todo verificador de código antes de iniciar o treino.

```text
from math import comb

def unbiased_pass_at_k(n: int, c: int, k: int) -> float:
    """Codex/lighteval/DeepMath combinatorial estimator over all n samples (e.g., n=32)."""
    if n - c < k:
        return 1.0
    return 1.0 - (comb(n - c, k) / comb(n, k))

def audit_code_verifier(verifier, task):
    # Catches silent eval harnesses that run test files without calling check(candidate)
    assert verifier.grade(task, task.reference_solution) == 1.0, "Reference must pass"
    assert verifier.grade(task, "def solve(*a, **kw): return None") == 0.0, "No-op stub passed!"
    assert verifier.grade(task, "pass") == 0.0, "Empty completion passed!"
```

- **Resultado:** Reduz drasticamente a variância em benchmarks pequenos sem custo extra de inferência e faz bugs de validador não invocado falharem alto nas checagens pré-voo.

### Como Aplicar Passo a Passo

1. Ao adicionar uma nova família de modelos, valide explicitamente o registro no caminho rápido do backend (sem fallback silencioso para PyTorch), os formatos exatos dos tensores de projeção (`q_proj`, `k_proj`, `v_proj`) e o alinhamento do vocabulário acolchoado.
2. Proteja todo verificador de recompensa/código com um teste de fumaça adversarial em 3 vias (solução de referência passa, stub válido porém errado falha, saída vazia falha) antes de iniciar o RL.
3. Em benchmarks pequenos de alta variância como AIME25 (30 problemas), gere um pool maior (ex.: K=32) e calcule o estimador combinatório não enviesado de Pass@k sobre todas as tentativas em vez de subamostrar.
4. Monitore tanto Pass@16 quanto Pass@1 em benchmarks difíceis para detectar evolução de capacidade antes de a acurácia em amostra única subir.

- **Onde usar:** Integração de novas arquiteturas open-weight em stacks customizadas de RL/inferência, construção de verificadores baseados em execução de código e avaliação de modelos de raciocínio em benchmarks pequenos de competição.
- **Quando evitar:** Benchmarks grandes com milhares de itens onde a variância em amostra única já é menor que ±0,5%, nos quais avaliar K=32 por checkpoint desperdiçaria computação de inferência.
- **Verificação:** Confirme que o novo modelo atinge vazão nativa em TPU/GPU (zero avisos de fallback), passa em checagem ida-e-volta de formato/vocabulário no sync de pesos, rejeita stubs de código no-op com recompensa 0,0 e gera curvas Pass@k combinatórias de baixa variância.

### Trade-Offs

- **Pool grande de avaliação (K=32) com Pass@k combinatório vs. eval barato com K=1–4 no AIME25?** Gerar 32 amostras por tarefa aumenta o custo de avaliação em 8–32x por checkpoint, mas em um benchmark de 30 questões onde 1 resposta desloca o Pass@1 em 3%, avaliações mais baratas geram ruído inutilizável que esconde progresso real.
- **Preservar vocabulários acolchoados para hardware (152.064) vs. redimensionar embeddings automaticamente?** Redimensionar embeddings automaticamente simplifica divergências de tokenizador em stacks puras de treino, mas quebra a sincronização de pesos com motores de inferência que esperam dimensões acolchoadas para hardware como os 152.064 do Qwen.

### Erros Comuns e Anti-Padrões

- Comemorar uma subida rápida até ~100% de recompensa em um novo verificador de execução sem testar se código trivial errado ou vazio também passa.
- Presumir que uma queda silenciosa de vazão ao integrar um novo modelo é 'apenas a arquitetura maior' em vez de checar se houve fallback silencioso para PyTorch/CPU no registro de inferência.

### Conexões no Cérebro

- **[confirms] ai-engineering** (evaluation-methodology): Confirma o rigor de avaliação do Cap. 3 de AIE com exemplos marcantes de 2026: variância de 3% por questão no AIME25 resolvida via Pass@k combinatório (K=32) e um harness do HumanEval+ premiando ~100% sem chamar o validador.
- **[extends] legacy-code** (characterization-tests): Estende testes de caracterização de Feathers para integração de modelos de ML: fixar formatos de tensores, tamanhos de vocabulário e saídas de verificador (referência vs. stub) evita regressões silenciosas nas fronteiras entre frameworks.

---

## 6. Cinco Lições de Sistemas e Próxima Fronteira: KL, Batching Karmarkar-Karp e Higiene de Avaliação

- **Seção original:** ## What’s next & ## Five lessons from building an RL pipeline from scratch
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/marin-async-rl-from-scratch-tpus#rl-systems-lessons-and-next-frontier

> **Em linguagem simples:** Enquanto pausam temporariamente o RL para focar em SFT no próximo lançamento da Marin, os autores destilam cinco lições validadas em campo — destacando que a infraestrutura é a maior parte da batalha — e fixam três prioridades concretas para a próxima fase: regularização KL, batching dinâmico por comprimento via Karmarkar-Karp para respostas AIME 10x mais longas e fechamento da lacuna de Pass@1 no AIME25.

### Teoria Completa e Raciocínio

Olhando adiante após cinco meses de construção do pipeline, a Marin relata estar migrando temporariamente de RL para ajuste fino supervisionado (SFT) visando o próximo lançamento de modelo, mantendo três prioridades máximas para o retorno ao RL. A primeira é regularização KL: como Code-R1, AIME e todas as três corridas de 500 passos no MATH-500 atingiram pico e degradaram após ~250 passos sem penalidade KL — e agora que recuperação de preempção e execuções de 500 passos funcionam de forma limpa — o gargalo remanescente de estabilidade está no próprio objetivo.

A segunda prioridade é batching dinâmico para lidar com forte assimetria de comprimento de resposta. Respostas de raciocínio no AIME25 são cerca de 10x mais longas do que no MATH-500, de modo que preencher (padding) todo batch até a maior sequência desperdiça a maior parte dos FLOPs e da largura de banda de memória em tokens de preenchimento. A Marin aponta agrupar amostras por comprimento usando o algoritmo de particionamento de Karmarkar-Karp como a solução de sistemas para cortar esse desperdício. A terceira prioridade é fechar a lacuna de convergência do Pass@1 no AIME25 — onde o Pass@16 sobe até 0,40 enquanto o Pass@1 estagna — usando prompts mais alinhados ao modelo base e treinos mais longos.

Fazendo o balanço dos cinco meses, a Marin sintetiza cinco lições duradouras para qualquer time construindo RL para LLMs do zero: (1) Estabeleça baselines primeiro — as baselines no Tinker economizaram semanas de depuração ao validar o RL síncrono antes do assíncrono. (2) Escolha do modelo base > ajuste de algoritmo — o Llama 1B falhou no GSM8K enquanto o Llama 8B o resolveu em 1 passo, mostrando que pré-treinamento e mid-training importam mais. (3) Verifique seus ambientes ponta a ponta — baselines de Code-R1 e MATH flagraram bugs de verificador e prompt (como o avaliador de ~100% que não chamava o validador) que corromperiam resultados em silêncio.

(4) Avaliação exige cuidado — no AIME25 uma única questão move o Pass@1 em 3%; subamostrar k tentativas de um pool de 16 tem alta variância para k pequeno, enquanto um estimador combinatório sobre todas as tentativas (PR #2493) é muito mais estável; além disso, formatadores de prompt diferentes no MATH-500 alteram os resultados, exigindo manter o formatador estritamente fixo entre comparações. (5) Infraestrutura é a maior parte da batalha — os algoritmos de RL de melhor desempenho hoje são variantes simples de policy gradient, enquanto gerenciar memória, logging, sincronização de pesos, preempção e dependências com correção e eficiência é o problema realmente difícil.

### Princípio e Regra

- **Trate Performance em RL como Problema de Sistemas, Variância e Empacotamento:** Invista o orçamento de engenharia prioritariamente em infraestrutura (batching balanceado por comprimento, sincronização de pesos, estabilidade com KL, higiene de dependências) e controles estritos de avaliação (formatadores de prompt fixos, estimadores combinatórios) em vez de variações complexas de policy gradient. *(Preencher assimetrias de 10x desperdiça a maior parte da computação em TPU, formatadores de prompt instáveis invalidam comparações entre corridas e objetivos simples de policy gradient já entregam ganhos de fronteira assim que os bugs de infraestrutura são eliminados.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Mudança temporária de RL para SFT para o próximo lançamento da Marin; 3 prioridades máximas no retorno ao RL: (1) regularização KL (corrigindo degradação após ~250 passos em Code-R1, AIME e MATH-500), (2) batching dinâmico via algoritmo de particionamento de Karmarkar-Karp porque respostas do AIME25 são 10x mais longas que no MATH-500 e (3) convergência do Pass@1 no AIME25 com prompts mais alinhados e treino mais longo.
- Cinco lições: (1) Estabeleça baselines primeiro (Tinker economizou semanas); (2) Escolha do modelo base > ajuste de algoritmo (Llama 1B falhou no GSM8K vs. Llama 8B resolveu em 1 passo; mid-training e pré-treinamento importam); (3) Verifique ambientes ponta a ponta (flagrou avaliador de código em ~100% e bugs de prompt no MATH); (4) Avaliação exige cuidado (3% por questão no AIME25; estimador combinatório sobre todas as 16 tentativas vence subamostrar k de 16; formatador de prompt fixo obrigatório no MATH-500); (5) Infraestrutura é a maior parte da batalha (algoritmos de RL atuais são variantes simples de policy gradient; memória, logging, sync de pesos e dependências são mais difíceis).

**O que inferimos para engenharia:**
- Na compilação XLA em TPUs, o batching dinâmico deve combinar empacotamento por comprimento via Karmarkar-Karp com um conjunto pequeno e fixo de formatos estáticos (buckets ou microbatches com orçamento fixo de tokens) para evitar recompilações catastróficas do XLA a cada passo.
- Versionar formatadores de prompt junto com hashes de benchmark nos metadados do experimento impede deslocamentos silenciosos de pontuação ao comparar execuções ao longo de meses.

*O empacotador de microbatches balanceado por comprimento via Karmarkar-Karp abaixo é uma implementação original ilustrando como reduzir o desperdício de padding de 10x do AIME25 mantendo orçamentos equilibrados em TPU.*

### Exemplo Prático (Exemplo Criado para Ensino): Particionamento Balanceado de Microbatches por Comprimento via Karmarkar-Karp

- **Cenário:** Um batch de rollouts do AIME25 mistura respostas curtas de 400 tokens com cadeias de raciocínio de 4.000 tokens (assimetria de 10x), desperdiçando >65% da computação em TPU com tokens de padding.
- **Implementação:** Ordene as trajetórias por número de tokens e particione-as em `num_buckets` grupos equilibrados (ou empacote em orçamentos estáticos de tokens para TPU usando heurísticas de Karmarkar-Karp) para que cadeias longas treinem juntas e sequências curtas sejam compactadas sem provocar recompilações XLA.

```text
import heapq

def karmarkar_karp_partition(lengths_with_ids, num_microbatches):
    """Balanced multi-way token-load partitioning (Karmarkar-Karp LDM heuristic)."""
    # Initialize each item as a sorted-load tuple of bins; merge highest-spread pairs
    bins = [[0, []] for _ in range(num_microbatches)]
    heap = [(0, i) for i in range(num_microbatches)]
    heapq.heapify(heap)
    for seq_len, sample_id in sorted(lengths_with_ids, reverse=True):
        load, idx = heapq.heappop(heap)
        bins[idx][0] += seq_len
        bins[idx][1].append((sample_id, seq_len))
        heapq.heappush(heap, (bins[idx][0], idx))
    # Result: near-equal total tokens per microbatch; pad each bucket to static XLA token budget
    return bins
```

- **Resultado:** Equilibra o total de tokens computados entre microbatches em TPU e elimina o desperdício severo de padding causado pela variação de 10x entre respostas curtas e cadeias longas de raciocínio.

### Como Aplicar Passo a Passo

1. Meça a fração real de tokens de padding nos batches de treino de RL; sempre que o comprimento das respostas variar de 5x a 10x (ex.: MATH-500 vs. AIME25), adote batching dinâmico agrupado por comprimento ou Karmarkar-Karp com buckets fixos para XLA.
2. Fixe e gere hash do template exato do formatador de prompt em toda configuração de benchmark para que comparações entre corridas nunca misturem formatadores incompatíveis.
3. Habilite regularização KL antes de escalar RL além de ~200 passos para evitar a degradação sistemática de pico-e-deriva observada no MATH-500, AIME e Code-R1.
4. Direcione o orçamento de engenharia prioritariamente para infraestrutura de sistemas de RL (sync de pesos, logging, memória, verificadores e testes de dependências) em vez de variações exóticas de perda.

- **Onde usar:** Pipelines de RL para modelos de raciocínio com cadeias longas (Chain-of-Thought), programas multi-mês de pós-treinamento e times escalando de benchmarks simples de matemática para matemática de competição e código.
- **Quando evitar:** Tarefas curtas de comprimento uniforme (classificação ou preferências de uma frase) onde o desperdício de padding é desprezível (<10%) e o empacotamento dinâmico adicionaria complexidade de compilação XLA sem ganho relevante.
- **Verificação:** Confirme que a fração de tokens de padding cai drasticamente sem disparar recompilações XLA por passo, que os hashes de formatador de prompt coincidem entre corridas comparadas e que execuções com KL mantêm acurácia após 300–500 passos.

### Trade-Offs

- **Batching dinâmico agrupado por comprimento vs. padding estático no comprimento máximo em TPUs?** Padding estático é trivial para compilação XLA, mas desperdiça a maior parte dos FLOPs de TPU quando respostas AIME25 são 10x maiores que MATH-500; empacotamento via Karmarkar-Karp recupera enorme vazão, mas exige desenho cuidadoso de buckets estáticos para evitar tempestades de recompilação XLA.
- **Investir em SFT/mid-training vs. insistir apenas em ajuste fino de RL?** Como a capacidade do modelo base dominou ajustes de algoritmo (Llama 1B vs. 8B) e o Pass@1 no AIME ficou atrás do Pass@16, a Marin pivotou pragmaticamente para SFT no próximo lançamento antes de retornar ao RL com KL.

### Erros Comuns e Anti-Padrões

- Comparar corridas de RL no MATH-500 usando formatadores de prompt diferentes e atribuir mudanças de nota causadas pelo formatador a alterações de algoritmo.
- Preencher batches inteiros de RL de raciocínio até a única resposta outlier mais longa quando os comprimentos variam em uma ordem de grandeza (10x).

### Conexões no Cérebro

- **[updates] ai-engineering** (inference-optimization): Conecta batching contínuo/dinâmico de inferência ao treino de RL: a assimetria extrema de 10x no comprimento de respostas de raciocínio torna o particionamento Karmarkar-Karp essencial para utilização de TPU.
- **[confirms] philosophy-design** (decide-what-matters): Confirma o princípio de Ousterhout de focar no que realmente move o ponteiro: em RL para LLMs, qualidade do modelo base, integridade de verificadores e infraestrutura de sistemas ofuscam variações sutis de policy gradient.

---

## Diagramas e Modelos Visuais

### Figure 2 (Inspected Architecture Diagram: sync_vs_async_rl.png) — Pipeline Sequencial de RL Síncrono vs. RL Assíncrono Desacoplado com Arrow Flight

- **O que mostra:** O lado esquerdo mostra o RL Síncrono da Marin executando três blocos sequenciais — Generate (Flax) -> Train (Flax) -> Eval (Levanter) — onde cada estágio espera o anterior. O lado direito mostra o RL Assíncrono rodando Trainer (Levanter) e Actor (vLLM) concorrentemente com troca bidirecional de pesos e rollouts via Arrow Flight.
- **Como ler:** Compare as setas bloqueantes à esquerda (janelas seriais ociosas) com as setas bidirecionais concorrentes à direita: o Levanter treina continuamente e envia pesos em bfloat16 (32 GB -> 16 GB; 29s -> 14s -> 8s) via Arrow Flight enquanto atores vLLM fazem hot-reload em threads de fundo sem pausar a geração.
- **Insight central:** Sair de estágios seriais em Flax/Levanter para workers soltos Levanter + vLLM via Arrow Flight em bfloat16 com hot-reload em segundo plano encaixa-se em fatias preemptíveis do TRC e reduziu a mediana do passo de 171s (jan) para 94–103s (mar).

```text
SYNC RL (Sequential: each stage waits for the previous one)
+----------------+     +----------------+     +----------------+
| Generate       | --> | Train          | --> | Eval           |
| (Flax)         |     | (Flax)         |     | (Levanter)     |
+----------------+     +----------------+     +----------------+
   Avg: 3.71 min/iter | Max: 5.63 min | Idle bubbles on every handoff

ASYNC RL (Concurrent: loose preemptible workers + Iris coordinator)
+--------------------------+   bfloat16 weights (16GB, 8-14s)  +--------------------------+
| Trainer                  | ===== Arrow Flight =============> | Actor Pool               |
| (Levanter on TPU slice)  | <==== Rollout trajectories ====== | (vLLM + bg hot-reload)   |
+--------------------------+   IS ratio steady ~0.94-0.96      +--------------------------+
   Initial: 3.07 min (1.21x) | Mar TPU v5: 94-103s median step (~60s fwd/bwd)
```

### Figure 5 (Inspected Dual-Panel Chart: iris_500step_decay.png) — Corridas Preemptíveis de 500 Passos no MATH-500: Retomada Invisível e Deriva sem KL

- **O que mostra:** Dois gráficos lado a lado de 500 passos para três corridas idênticas com semente 0 em Llama 3.1 8B Instruct com RLOO (sem KL): Corrida 1 (caiu no passo 469), Corrida 2 (500 passos, 2 preempções) e Corrida 3 (500 passos, 1 preempção), com linha tracejada vertical no passo ~186 marcando a maior corrida anterior. À esquerda, Pass@1 de teste no MATH-500 (0,20–0,55); à direita, acurácia de treino (0,30–0,80).
- **Como ler:** Compare os dois painéis nos passos 0 -> 186 -> 500: o Pass@1 de teste salta de ~0,26 para 0,45 em ~20 passos, atinge pico de 0,51–0,53 (passos 76–247) e cai para 0,43–0,45 até o passo 500. Observe o painel direito: a acurácia de treino também atinge pico (0,71–0,78 nos passos 250–360) e recua — provando degradação da política em vez de overfitting, enquanto as retomadas de preempção não deixam nenhum salto visível.
- **Insight central:** A recuperação de preempção sob o Iris é imperceptível e a dispersão de ~2 pontos coincide com o piso de ruído de 500 problemas (σ ≈ 0,02); a queda simultânea no treino e no teste isola a ausência de regularização KL como o modo de falha restante em longo horizonte.

```text
MATH-500 Test Pass@1 (Left)                     Training Accuracy (Right)
0.55 |           | prev longest (186)           0.80 |
0.50 |    ___/\__|__/\___ (peak 0.51-0.53)      0.70 |        /\  /\  /\ (raw peak 0.71-0.78)
0.45 |  _/       |       \____ (0.43-0.45)      0.60 |   ____/  \/  \/  \___ (also drifts down)
0.35 | /         |                              0.50 |  /
0.25 |/          |                              0.35 | /
     +-----------+------------------+                +-----------+------------------+
     0          186                500               0          186                500

Runs: [1] Crashed step 469 (temp ckpt bug) | [2] 2 preemptions (invisible) | [3] 1 preemption (invisible)
Diagnostic: Both eval AND train decline => KL-free policy degradation (NOT overfitting); IS ratio = 0.94-0.96
```

## Evolução do Pipeline de RL em TPU da Marin (Nov 2025 -> Mar 2026)

| Dimensão | RL Síncrono (Nov 2025) | RL Assíncrono Inicial (Dez 2025 – Jan 2026) | RL Assíncrono com Iris (Mar 2026) |
| --- | --- | --- | --- |
| Topologia de execução | Sequencial: Generate (Flax) -> Train (Flax) -> Eval (Levanter) | Trainer (Levanter) <-> Actor (vLLM) concorrentes via Arrow Flight | Workers preemptíveis soltos sob coordenador Iris + watchdogs por fase |
| Sincronização de pesos | Em processo / transição sequencial (sem sync em fundo) | Cast bfloat16 (32GB -> 16GB, 29s -> 14s) + threads hot-reload (PR #2388/#2325) | Tempo de envio otimizado para 8s (antes 26s) com atualizações em voo contínuas |
| Latência por passo e vazão | Média 3,71 min (med 3,48 min, máx 5,63 min, 0,269 iter/min) | Média 3,07 min (1,21x, med 3,02 min, máx 3,82 min); jan TPU v5 med 171s/passo | Mar TPU v5 med 94–103s/passo (mesmo batch size e ~60s fwd/bwd) |
| Tolerância a falhas e horizonte | Sem recuperação de preempção; validado até ~180 passos (3 corridas) | Sem sobrevivência a preempção; estável até 186 passos pós-correção (0,46 ± 0,02) | 500 passos sobrevivendo a 1–2 preempções invisivelmente + checkpoint temporário atômico |
| Diagnóstico / lacuna restante | 2x mais lento que Tinker LoRA por queda de formato no full FT (0,47 -> 0,80) | Expôs bug guloso top_k=-1 no tpu-inference e perda de 13% na norm. DAPO | Razão IS estável em 0,94–0,96; precisa regularização KL e batching Karmarkar-Karp |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#finetuning** (2026-05-21): Traz evidência de maio/2026 em pós-treinamento RL em TPU/GPU: full fine-tuning iguala a assíntota do LoRA (~0,43 no MATH-500), mas perturba o formato no início (0,47->0,80 em ~80 passos), a escolha do modelo base supera ajustes de algoritmo (Llama 1B vs. 8B), a normalização global por token evita regressão de 13% no DAPO e omitir KL gera queda de ~5 pontos tanto no treino quanto no teste após ~250 passos.
- **[UPDATES] ai-engineering#inference-optimization** (2026-05-21): Estende otimização de inferência para sistemas de RL assíncrono desacoplados: sync de pesos em bfloat16 via Arrow Flight (32->16 GB, 29s->14s->8s) com hot-reload em fundo remove paradas de inferência, particionamento Karmarkar-Karp endereça assimetria de 10x no AIME25 e auditorias entre plataformas são obrigatórias contra bugs silenciosos de backend (`top_k=-1` guloso, amostragem sem semente em TPU, fallback silencioso para PyTorch).
- **[CONFIRMS] ai-engineering#evaluation-methodology** (2026-05-21): Confirma que higiene de avaliação decide o sucesso do pós-treinamento: um harness quebrado do HumanEval+ deu ~100% em 26 passos sem invocar o validador, as 30 questões do AIME25 (variação de 3% por item) exigem estimador combinatório de Pass@k (K=32) em vez de subamostragem e formatadores de prompt devem ficar travados nas comparações de MATH-500.
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-05-21): Confirma a tese de performance no caminho crítico de Ousterhout em ML distribuído: mantendo a computação forward/backward constante (~60s em TPU v5), a Marin reduziu o passo mediano de 171s para 94–103s apenas reduzindo pesos para bfloat16, movendo o sync para threads de fundo e removendo gargalos de serialização e coordenação.
