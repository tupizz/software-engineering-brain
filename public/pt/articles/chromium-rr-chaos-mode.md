# ART-38 · A Eficácia do Modo Caos do rr: Um Estudo de Caso no Chromium

> Um benchmark comparativo de 640 horas de vCPU no Chromium provando que o escalonamento e a alocação de memória randomizados no modo caos do rr reproduzem 63% mais bugs intermitentes que retentativas nativas — mesmo rodando 8× mais devagar.

- **Autor / Organização:** Robert O'Callahan · Robert O'Callahan
- **Publicado em:** 2026-12-13
- **Trilha:** Confiabilidade de Sistemas
- **Fonte Original:** https://robert.ocallahan.org/2026/12/effectiveness-of-rr-chaos-mode.html
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/chromium-rr-chaos-mode
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 13/14 extracted (1 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Bugs raros de concorrência, temporização e layout de memória em bases multiprocesso grandes como o Chromium costumam ser desabilitados como 'flaky' porque execuções repetidas comuns raramente acertam o entrelaçamento necessário para reproduzi-los — deixando times sem saber se ferramentas de record-and-replay com escalonamento caótico realmente compensam seu custo de execução sob um orçamento fixo de computação.
- **Público-alvo:** Engenheiros de confiabilidade de sistemas, desenvolvedores de navegadores e infraestrutura, arquitetos de CI/testes e criadores de ferramentas para agentes de IA que projetam pipelines de triagem e depuração automatizada de testes intermitentes.
- **Argumento central:** Sob um orçamento igual de 640 horas de vCPU nos testes intermitentes desabilitados do Chromium, o modo caos do rr supera significativamente a execução nativa (239 vs. 147 testes reproduzidos; 118 vs. 26 reproduções exclusivas por modo) mesmo sendo 8× mais lento (56 vs. 477 execuções/teste), ultrapassando o modo nativo por volta de 60 horas de vCPU enquanto reproduz fielmente os mesmos bugs nativos — e, como os modos nativo e caótico expõem subconjuntos pouco correlacionados, combinar perturbação com replay determinístico cria uma base forte tanto para humanos quanto para agentes de IA.
- **Progressão:** O'Callahan abre com a definição do modo caos do rr e a tabela principal de 640 horas de vCPU, analisa por que uma lentidão de 8× ainda vence após ~60 horas de vCPU por meio de uma curva serial de tempo até reprodução, examina a complementaridade na dispersão das taxas de reprodução e a validação de fidelidade de bugs com o Opus 5.5, mapeia alternativas futuras (exploração hermética de espaço de estados estilo Antithesis, rr mais eficiente e caos sem gravação no escalonador do kernel com seu trade-off para agentes) e encerra com a metodologia completa assistida por IA na revisão a3851baebf do Chromium e o funil de filtragem 1.256→265.

### Como Explicar para Humanos

Imagine caçar fios soltos raros chacoalhando a máquina em vez de apenas ligar e desligar o interruptor sem parar. Rodar os testes intermitentes do Chromium normalmente permite tentar 477 vezes por teste, enquanto o modo caos do rr é 8× mais lento e dá só 56 tentativas — ainda assim, perturbar o escalonamento de threads e os endereços de memória encontra 239 testes quebrados contra 147, ultrapassa as retentativas normais em cerca de 60 horas de vCPU e ainda entrega uma gravação rebobinável de cada falha.

### Como Operacionalizar em LLMs

Aplique este estudo de caso ao projetar pipelines de reprodução de testes intermitentes, campanhas de estresse de concorrência ou loops de depuração com IA: avalie ferramentas de reprodução por bugs únicos não ligados a timeout por orçamento fixo de computação em vez de velocidade bruta; espere que retentativas nativas liderem no início antes do modo caos ultrapassar (~60 horas de vCPU no Chromium); combine modo nativo e caótico para cobertura máxima pois suas taxas de falha são pouco correlacionadas; corte testes quebrados ('always fails') após 3 falhas iniciais, desative a impressão lenta de stack traces dentro do rr, filtre artefatos de timeout e pese o trade-off entre overhead de gravação e depurabilidade por agentes antes de abrir mão de traces determinísticos.

## Princípios Centrais

- **Avalie Caos por Bugs por Orçamento de Computação, Não por Execuções por Segundo:** Um modo de execução 8× mais lento que perturba ativamente escalonamento de threads e alocação de memória pode superar largamente retentativas nativas de alta vazão assim que a campanha cruza o horizonte inicial de virada.
- **Combine Modo Nativo e Caótico para Cobertura Ortogonal:** Como a execução nativa e o escalonamento caótico têm taxas de reprodução por teste pouco correlacionadas e grandes subconjuntos exclusivos, rodar um portfólio combinado supera apostar exclusivamente em um único modo.
- **Remova Testes Quebrados e Artefatos de Timeout Antes de Medir Confiabilidade:** Comparar ferramentas para testes intermitentes exige descartar testes permanentemente quebrados ('always fails'), filtrar timeouts induzidos por ambiente/ferramenta e validar se falhas sob perturbação correspondem a bugs nativos reais.
- **Pese o Custo de Gravação Contra a Depurabilidade Determinística por Agentes:** Eliminar o custo de gravação (por exemplo, via caos no escalonador do kernel) aumenta a vazão bruta, mas abre mão de traces determinísticos de replay — deslocando o gargalo de disparar a falha rara para a capacidade de humanos ou agentes de IA diagnosticá-la.

---

## 1. Eficácia em Orçamento Fixo: Por que o Modo Caos do rr 8× Mais Lento Vence Retentativas Nativas

- **Seção original:** The Effectiveness Of rr Chaos Mode: A Chromium Case Study
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/chromium-rr-chaos-mode#fixed-budget-chaos-effectiveness

> **Em linguagem simples:** Mesmo rodando os testes curtos e multiprocesso do Chromium 8× mais devagar que a execução nativa — completando apenas 56 execuções por teste contra 477 — o escalonamento de threads e a alocação de memória randomizados do modo caos do rr reproduziram 239 testes intermitentes contra 147 no modo nativo no mesmo orçamento de 640 horas de vCPU, ultrapassando o nativo após cerca de 60 horas de vCPU.

### Teoria Completa e Raciocínio

O `rr` (criado originalmente na Mozilla) é um depurador de record-and-replay em espaço de usuário cujo **modo caos** injeta deliberadamente 'escalonamento e alocação de memória randomizados de forma razoavelmente esperta' durante a gravação para ampliar a chance de acertar janelas raras de temporização, condições de corrida e bugs dependentes de endereços. Uma objeção recorrente contra rodar o modo caos em CI ou em campanhas de caça a bugs é a perda de velocidade: se instrumentar e gravar o trace custa 8× mais CPU por execução, não seria melhor gastar exatamente as mesmas horas de vCPU rodando 8× mais retentativas normais?

Robert O'Callahan testou essa hipótese diretamente em centenas de testes intermitentes desabilitados do Chromium sob um orçamento igualado de **640 horas de vCPU** por modo. Os resultados derrubaram a intuição ingênua de vazão: a execução nativa (`no-rr`) fez em média **477 execuções por teste** e reproduziu **147** testes (`26` de forma exclusiva), enquanto o modo caos do `rr` fez apenas **56 execuções por teste** — cerca de **8× mais lento** em média — mas reproduziu **239** testes (`118` de forma exclusiva). Ou seja, o modo caos do `rr` entregou **1,63×** mais reproduções únicas e **4,54×** mais descobertas exclusivas por dólar de computação do que retentativas nativas por força bruta.

De forma crucial, O'Callahan esclarece que essa **lentidão de 8×** é atipicamente alta em relação ao overhead normal do `rr` por dois motivos estruturais específicos: (1) os testes do Chromium incluem muitos **testes multiprocesso de vida curta**, onde o custo de inicialização e encerramento de processos no `rr` domina, e (2) rodar testes em paralelo com **apenas 1 vCPU por teste** impediu o `rr` de aproveitar núcleos extras para comprimir a gravação em paralelo. Mesmo nesse cenário quase de pior caso de overhead, a qualidade da perturbação superou amplamente o volume bruto de repetições.

Plotar as reproduções únicas acumuladas ao longo do tempo serial simulado (o primeiro gráfico assistido por IA do artigo, de 0 a 700 horas e 0 a 250 reproduções) revela a dinâmica de horizonte temporal. A execução nativa sai na frente porque retentativas rápidas capturam rápido os testes mais fáceis de falhar (chegando a ~53 reproduções em 10h e ~84 em 25h contra ~32 e ~59 do `rr`). Porém, por volta de **60 horas de vCPU** (~100 testes reproduzidos), o modo caos do `rr` ultrapassa a execução nativa e abre vantagem contínua (128 vs. 108 em 100h; 201 vs. 127 em 300h; 239 vs. 147 em 640h). Além disso, **nenhuma das curvas estabilizou em 640 horas de vCPU**, mostrando que mais computação continua descobrindo novos bugs em ambos os modos — mas com retorno marginal bem mais inclinado sob escalonamento caótico.

### Princípio e Regra

- **Otimize a Descoberta por Hora de vCPU, Não a Velocidade Bruta do Teste:** Ao caçar bugs intermitentes de concorrência ou memória sob um orçamento de várias horas de computação, prefira perturbação de escalonamento e alocação em vez de repetição ingênua assim que o orçamento passar do ponto inicial de virada nativa. *(Repetir um escalonamento sem perturbação amostra centenas de vezes a mesma distribuição estreita de tempos, enquanto o escalonamento randomizado explora novos entrelaçamentos rápido o suficiente para compensar uma lentidão de 8× por execução.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O modo caos do rr grava e reproduz execuções de programa com 'escalonamento e alocação de memória randomizados de forma razoavelmente esperta' para fazer bugs raros reproduzirem com mais frequência.
- Em 640 horas de vCPU por modo nos testes intermitentes do Chromium: no-rr fez 477 execuções/teste, 147 testes reproduzidos e 26 exclusivos; rr fez 56 execuções/teste, 239 testes reproduzidos e 118 exclusivos.
- Gravar com o modo caos do rr foi 8× mais lento em média, valor acima do normal porque testes multiprocesso curtos impõem alto overhead ao rr e dar apenas 1 vCPU impede usar núcleos extras para comprimir a gravação.
- Gráfico serial de tempo até reprodução (SVG inline #c2): a execução normal reproduz bugs mais rápido no início, o modo caos do rr ultrapassa por volta de 60 horas de vCPU (~100 testes) e nenhuma das curvas estabilizou até 640 horas.

**O que inferimos para engenharia:**
- O ponto de virada (~60 horas de vCPU na varredura de 958 testes do Chromium, ou ~3,8 minutos de computação por teste) implica que checagens curtas de 5 minutos em PR ainda favorecem retentativas nativas, enquanto campanhas noturnas ou em frota favorecem fortemente o modo caos do rr.
- Alocar 2 vCPUs por worker (em vez de fixar rigidamente 1 vCPU) ao rodar o rr em suítes multiprocesso pode devolver paralelismo para compressão de traces, reduzindo a lentidão de 8× e antecipando ainda mais o ponto de virada.

*A política de alocação de orçamento em duas fases abaixo é um blueprint original que traduz o ponto de virada de 60 horas de vCPU de O'Callahan em um pipeline prático de combate a flakiness em CI.*

### Exemplo Prático (Exemplo Criado para Ensino): Alocador de Orçamento em Duas Fases (Triagem Nativa Rápida + Varredura Profunda em Modo Caos do rr)

- **Cenário:** Um time de plataforma tem 400 testes intermitentes em quarentena e um orçamento noturno de 120 horas de vCPU em runners Linux. Rodar só retentativas nativas perde condições de corrida profundas; rodar só rr desde o minuto zero atrasa reproduções rápidas de falhas frequentes.
- **Implementação:** Gaste os primeiros 15% do orçamento (18 horas de vCPU) em retentativas nativas para colher falhas frequentes fáceis e eliminar testes permanentemente quebrados; depois direcione os 85% restantes (102 horas de vCPU) para `rr record --chaos` nos testes remanescentes, arquivando os diretórios determinísticos de trace de cada falha sem timeout.

```text
# Phase 1: Fast native skim (15% of compute budget) -> quick wins + prune 'always fails'
python3 run_flaky_sweep.py --mode=native --budget-vcpu-hours=18 \
  --always-fails-threshold=3 --out=results_native.jsonl

# Phase 2: Chaos sweep (85% of budget) on remaining un-reproduced or hard flakes
# Give 2 vCPUs/job so rr trace compression doesn't contend with test processes
python3 run_flaky_sweep.py --mode=rr-chaos --rr-flags="--chaos" \
  --disable-test-stacktraces --vcpus-per-job=2 --budget-vcpu-hours=102 \
  --exclude-from=results_native.jsonl:always_fails \
  --save-traces-on-failure=/artifacts/rr-traces/
```

- **Resultado:** Captura a inclinação inicial rápida da execução nativa antes da virada enquanto aproveita a descoberta superior de cauda longa do modo caos do rr e gera traces reproduzíveis para depuração da causa raiz.

### Como Aplicar Passo a Passo

1. Meça a lentidão base do `rr record --chaos` em uma amostra representativa de 10 testes para conhecer seu multiplicador real (testes multiprocesso curtos chegam a ~8×; testes longos em processo único costumam ser bem mais rápidos).
2. Orce a computação em horas de vCPU em vez de contagem fixa de iterações para comparar modos com perturbação de forma justa contra loops nativos rápidos.
3. Acompanhe o acumulado de reproduções únicas sem timeout ao longo das horas de vCPU para descobrir o ponto empírico de virada entre nativo e modo caos na sua base.
4. Evite deixar o `rr` sem núcleos livres para compressão de traces em binários multiprocesso, ou meça a vazão de 1 vCPU vs. 2 vCPUs por worker na sua frota.

- **Onde usar:** Campanhas de várias horas para reproduzir testes intermitentes, backlogs de condições de corrida em quarentena e heisenbugs bloqueadores de release em ambientes Linux x86-64/ARM64 compatíveis com `rr`.
- **Quando evitar:** Checagens ultracurtas por commit em PR (orçamento total <5 minutos) onde o modo nativo ainda lidera, ou plataformas/kernels sem os contadores de performance de hardware exigidos pelo `rr`.
- **Verificação:** Plote bugs únicos sem timeout reproduzidos vs. horas de vCPU para modo nativo e caótico em um lote piloto; confirme que o modo caos do rr supera o acumulado nativo após a virada e que os traces salvos rodam sem erro em `rr replay`.

### Trade-Offs

- **Orçamento fixo de computação (mesmas vCPU-horas) vs. contagem fixa de iterações?** Comparar contagens iguais de iterações favorece artificialmente ferramentas lentas (ignorando o custo 8× de execução), enquanto igualar horas de vCPU reflete o gasto real em nuvem e ainda assim prova que o modo caos do rr vence por 239 vs. 147 testes.
- **1 vCPU por teste (máximo de slots paralelos) vs. 2+ vCPUs por teste (folga para compressão do rr)?** 1 vCPU por teste mantém o paralelismo idêntico ao baseline nativo e maximiza jobs simultâneos, mas sufoca as threads de compressão em segundo plano do rr e infla a lentidão em testes multiprocesso curtos.

### Erros Comuns e Anti-Padrões

- Descartar testes caóticos com record-and-replay só por ver um benchmark de 8× de lentidão por execução, sem medir bugs únicos encontrados por hora de computação.
- Encerrar um benchmark de testes intermitentes após poucos minutos enquanto o modo nativo ainda lidera nos bugs fáceis, sem nunca chegar ao ponto de virada de ~60 horas de vCPU.

### Conexões no Cérebro

- **[updates] pragmatic-programmer** (concurrency): Estende o capítulo de concorrência de PRAG com evidência empírica de 2026 de que randomização deliberada de escalonamento e memória supera retentativas por força bruta em 1,63× sob computação igual.
- **[updates] legacy-code** (working-with-feedback): Refina a heurística de velocidade de feedback de Feathers: velocidade bruta de teste é secundária quando loops nativos rápidos não conseguem expor falhas intermitentes que o escalonamento caótico dispara de forma confiável.

---

## 2. Superfície Ortogonal de Descoberta e Fidelidade aos Bugs Nativos

- **Seção original:** The Effectiveness Of rr Chaos Mode: A Chromium Case Study (Reproduction Rate & Log Analysis)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/chromium-rr-chaos-mode#mode-complementarity-and-bug-fidelity

> **Em linguagem simples:** Execuções nativas e modo caos do rr não encontram simplesmente os mesmos bugs em velocidades diferentes — suas taxas de falha por teste têm baixa correlação, com 118 bugs pegos só pelo rr e 26 só nativamente. Crucialmente, a análise de logs pelo Opus 5.5 confirmou que o rr não está inventando bugs artificiais: em 95 de 98 testes em comum sem timeout, reproduziu plausivelmente o mesmo bug nativo (85% no ponto exato da falha).

### Teoria Completa e Raciocínio

Um receio frequente com ferramentas de perturbação pesada é uma armadilha dupla de validade: ou a ferramenta apenas acelera bugs que retentativas nativas já pegam facilmente, ou suas falhas exclusivas são artefatos sintéticos criados pela instrumentação em vez de bugs reais do produto. O'Callahan responde diretamente a ambas as questões com visualização da taxa de reprodução por teste e auditoria automatizada de equivalência de logs.

O segundo gráfico do artigo plota a taxa de reprodução de cada teste (`reproduções bem-sucedidas / número de execuções`) em eixos logarítmicos (`0%` a `100%`) para `rr` versus `no-rr`, agrupando pares idênticos em bolhas proporcionais à quantidade de testes (151 agrupamentos somando todos os **265** testes reproduzidos no SVG original). Visual e estatisticamente, os dois modos têm **baixa correlação** e alta complementaridade: **118 testes** reproduziram *apenas* no modo caos do `rr` (incluindo um grande bloco de 41 testes falhando a 1,79% — 1 em 56 execuções — no `rr` e 0% em 477 execuções nativas), **26 testes** reproduziram *apenas* no modo nativo (`0%` no `rr`), e **121 testes** reproduziram nos dois modos (com o `rr` tendo taxa por execução maior em 88 desses 121 e o `no-rr` maior em 33). Usar apenas o `rr` deixaria escapar 26 testes reproduzíveis nativamente (quase 10% da união de 265), enquanto usar apenas retentativas nativas perderia 118 testes (44,5% da união).

Para verificar se as falhas sem timeout sob o modo caos do `rr` correspondem a bugs reais e não a idiossincrasias do próprio `rr`, O'Callahan pediu ao **Opus 5.5** que analisasse os logs de falha dos testes que tiveram falhas sem timeout *tanto* com `rr` quanto sem `rr`. O modelo concluiu: *"Então, para 95 dos 98 testes, o rr reproduz o que é plausivelmente o mesmo bug visto nativamente, e em 85% o ponto da falha coincide exatamente."* Isso oferece forte evidência empírica de que a perturbação caótica preserva a semântica real das falhas em vez de desviar a execução para caminhos irrelevantes.

O'Callahan combina esse veredito positivo com rigor científico: embora o modo caos do `rr` funcione muito bem e valha a pena em campanhas relativamente longas de reprodução de testes intermitentes, ele ressalta explicitamente que **"de certa forma, este é apenas um ponto de dado."** Outras bases de código — como daemons single-process, estruturas lock-free ou sistemas dependentes de GPU/drivers — podem apresentar razões de sobreposição e overheads bem diferentes.

### Princípio e Regra

- **Trate Modos de Perturbação como Portfólios Complementares e Audite a Identidade dos Bugs:** Execute tanto o modo nativo quanto o modo caótico para maximizar a cobertura de bugs intermitentes únicos e audite logs de falhas em comum para confirmar que a ferramenta reproduz assinaturas autênticas de falhas nativas. *(Modos de execução perturbam tempo e memória de formas distintas, deixando pontos cegos pouco correlacionados (26 só nativos vs. 118 só no rr); verificar a equivalência de logs entre modos impede o time de perseguir bugs fantasmas da ferramenta.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O gráfico de dispersão compara a taxa de reprodução (reproduções bem-sucedidas / execuções) entre rr e no-rr com tamanho do ponto proporcional à quantidade de testes; há muitos testes que só reproduzem com um dos métodos e as taxas não parecem muito correlacionadas.
- Os dados do SVG inline cobrem 265 testes em 151 agrupamentos em escala logarítmica de 0%–100%: 118 exclusivos do rr (maior bolha: 41 testes com rr 1,79% e no-rr 0%), 26 exclusivos do no-rr e 121 reproduzidos em ambos os modos.
- O Opus 5.5 analisou os logs de falha de testes com falhas sem timeout nos dois modos e concluiu: 'Então, para 95 dos 98 testes, o rr reproduz o que é plausivelmente o mesmo bug visto nativamente, e em 85% o ponto da falha coincide exatamente.'
- O autor conclui que o modo caos do rr vale a pena em uma campanha longa de reprodução de testes intermitentes, mas alerta que 'de certa forma, este é apenas um ponto de dado.'

**O que inferimos para engenharia:**
- Por que 26 testes reproduziram apenas nativamente? Como o rr serializa a execução das threads em um único núcleo lógico durante a gravação determinística, corridas verdadeiramente simultâneas em múltiplos núcleos (duas CPUs disputando em nanossegundos sem preempção) ou janelas de tempo alteradas pela lentidão de 8× podem sumir no rr enquanto aparecem nativamente.
- Usar um LLM para auditar a equivalência de falhas entre modos (mensagem de asserção, local do crash, assinatura no log) transforma uma validação manual exaustiva em ~100 testes em um gate automatizado rápido para qualquer novo backend de caos ou sanitizer.

*O auditor automatizado de fidelidade entre modos abaixo é uma especificação original de pipeline e prompt implementando a verificação de equivalência feita por O'Callahan com o Opus 5.5.*

### Exemplo Prático (Exemplo Criado para Ensino): Auditor de Equivalência de Falhas Entre Modos (Validando Bugs Caóticos vs. Nativos)

- **Cenário:** Antes de adotar `rr --chaos` em um monorepo com 200 engenheiros, líderes céticos questionam se o modo caos não está apenas fabricando artefatos da instrumentação em vez de falhas reais de CI/produção.
- **Implementação:** Pegue todos os testes que geraram falhas sem timeout tanto na varredura nativa quanto na caótica, pareie seus logs sanitizados (removendo PIDs/timestamps/endereços) e execute uma auditoria estruturada com LLM classificando cada par como `EXACT_MATCH`, `SAME_BUG_DIFFERENT_SITE` ou `DIVERGENT_ARTIFACT`, exigindo >=85% de fidelidade antes da adoção ampla.

```text
CROSS-MODE BUG FIDELITY AUDIT PIPELINE:
1. Select overlap set: tests with >=1 non-timeout failure in BOTH native & chaos
2. Normalize logs: mask PIDs, wall-clock timestamps, hex addresses, temp paths
3. LLM Auditor Output Schema (per test_id):
   {
     "test_id": "...",
     "plausibly_same_bug": true | false,
     "exact_failure_point_match": true | false,
     "native_signature": "CHECK_EQ failed at foo.cc:142",
     "chaos_signature": "CHECK_EQ failed at foo.cc:142",
     "artifact_suspicion_reason": null | "rr syscall / ptrace quirk"
   }
4. Rollout Gate:
   - plausibly_same_bug >= 90% (Chromium reference: 95/98 = 96.9%)
   - exact_failure_point_match >= 80% (Chromium reference: 85%)
   - Manually inspect 100% of divergent pairs for tool bugs.
```

- **Resultado:** Entrega prova quantitativa de fidelidade dos bugs para times céticos enquanto expõe imediatamente os raros ~3%–5% de casos em que a ferramenta de caos altera a assinatura da falha.

### Como Aplicar Passo a Passo

1. Aloque o orçamento de reprodução como um portfólio (ex.: 20% retentativas nativas + 80% modo caos do rr) em vez de 100% caos, para não perder bugs de temporização multicore que só aparecem nativamente.
2. Plote as taxas de reprodução por teste do modo A vs. modo B em um gráfico de dispersão log-log para ver se a nova técnica adiciona cobertura ortogonal real ou apenas duplica detecções existentes.
3. Execute uma auditoria automatizada de equivalência de logs nas falhas sem timeout em comum antes de declarar um backend de caos confiável.
4. Trate os resultados de qualquer repositório isolado (como o Chromium) como indício direcional e reavalie a sobreposição na sua própria carga antes de alocar capacidade permanente de CI.

- **Onde usar:** Avaliação de qualquer nova ferramenta de fuzzing, sanitizer (TSan/ASan), escalonador caótico ou simulação determinística contra um loop nativo de retentativas em CI.
- **Quando evitar:** Quando a suíte de testes tem menos de ~20 falhas intermitentes (amostra pequena demais para estimar correlação ou fidelidade entre modos de forma confiável).
- **Verificação:** Confirme que o relatório da campanha exibe três contagens explícitas — exclusivo do modo A, exclusivo do modo B e interseção — além da taxa de fidelidade nos logs sem timeout em comum.

### Trade-Offs

- **100% modo caos do rr vs. portfólio 80/20 rr-caos + nativo?** Usar só rr maximiza a descoberta total por hora no Chromium, mas perde corridas multicore exclusivas do modo nativo (26 testes); um portfólio dividido sacrifica poucas execuções caóticas para recuperar esse segmento nativo rápido.
- **Auditoria automatizada de fidelidade por LLM vs. triagem manual por engenheiros?** Revisar manualmente ~100 pares de logs verbosos de crash do Chromium leva dias; uma auditoria com LLM como o Opus 5.5 termina em minutos com saída estruturada, embora divergências de borda (~3/98) ainda mereçam checagem humana rápida.

### Erros Comuns e Anti-Padrões

- Assumir que uma ferramenta de caos é 'inútil' porque não reproduz alguns bugs exclusivos do modo nativo — ignorando que ela descobre exclusivamente 4,5× mais bugs que o runner nativo nunca vê.
- Contar crashes brutos no modo caos como reproduções válidas sem verificar se o runner caótico reproduz de fato as mesmas assinaturas de falha vistas na execução nativa.

### Conexões no Cérebro

- **[confirms] ai-engineering** (evaluate-ai-systems): Demonstra o uso de alta alavancagem de LLM como juiz na comparação de logs (Opus 5.5 verificando equivalência em 95/98 bugs e 85% de ponto exato) para validar benchmarks empíricos de sistemas.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Aplica a Paranoia Pragmática à própria ferramenta de teste: verifique se o depurador/harness caótico está revelando bugs autênticos e não artefatos da sua própria instrumentação.

---

## 3. Metodologia Experimental Assistida por IA e Funil de Filtragem de Ruído

- **Seção original:** Methodology
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/chromium-rr-chaos-mode#ai-assisted-flaky-test-benchmark-methodology

> **Em linguagem simples:** O'Callahan usou agentes de IA de ponta a ponta para minerar 1.256 testes intermitentes desabilitados na revisão a3851baebf do Chromium, montar o runner de testes, rodar campanhas iguais em AWS de 64 vCPUs × 10 horas com duas otimizações-chave no harness (corte de 'always fails' após 3 falhas e desativação da impressão lenta de stack traces no rr) e classificar logs para filtrar timeouts — reduzindo 1.256 candidatos para 265 reproduções limpas.

### Teoria Completa e Raciocínio

Benchmarks de testes intermitentes são notoriamente fáceis de contaminar com viés de medição: testes quebrados desperdiçam horas falhando deterministicamente, timeouts causados pela lentidão da instrumentação se disfarçam de 'bugs extras encontrados' e configurar tudo manualmente em uma base gigante como o Chromium normalmente consome semanas. A metodologia de O'Callahan é um exemplo didático tanto de higiene experimental quanto de benchmarking de sistemas acelerado por IA.

Primeiro, ele fixou o Chromium em uma revisão recente (**`a3851baebf`**) e colocou um **agente de IA** para examinar histórico de commits e metadados de testes em busca de testes desabilitados provavelmente por flakiness — obtendo **1.256 testes únicos** (tratando explicitamente cada instância de teste parametrizado como um teste separado; ele destaca que escolheu o Chromium justamente porque essa etapa encontrou um volume grande de testes intermitentes). Em seguida, um agente compilou o Chromium, validou a execução nativa e sob modo caos do `rr` e gerou um único **script Python de varredura** controlado por uma flag de `rr`, garantindo orquestração idêntica nos dois braços.

O harness de varredura embutiu três controles rigorosos em tempo de execução: (1) **varreduras round-robin** percorrendo todos os testes um a um até estourar o limite de 10 horas; (2) um **corte antecipado de `'always fails'`** — se um teste falhasse nas **três primeiras execuções**, era marcado como `'always fails'` e pulado no restante da campanha para que testes deterministicamente quebrados não queimassem computação; e (3) **paralelismo de um teste por vCPU** em duas **VMs AWS idênticas de 64 vCPUs** por **10 horas cada** (`640 horas de vCPU` por modo). De forma engenhosa, sob `rr` ele **desabilitou a impressão de stack traces nas falhas**, porque simbolizar/imprimir traces é lento no `rr` e totalmente dispensável já que o depurador de replay do `rr` recupera os stack traces depois.

Ao fim das execuções nas duas VMs, um **agente de IA examinou o log de cada falha** para classificá-la como **'relacionada a timeout'** ou não. Apenas **falhas não relacionadas a timeout** contaram como reproduções válidas — tratando timeouts como 'não reais' porque poderiam ser causados pelo próprio `rr`, pelo ambiente ou ser desinteressantes. Aplicar o funil rigoroso pós-execução filtrou o corpus de forma limpa: **1.256** testes minerados → **958** (descartando os marcados `'always fails'` com e sem `rr`, provavelmente quebrados e não intermitentes) → **374** (descartando os que nunca falharam em nenhum modo — talvez já corrigidos sem reabilitar ou raros demais) → **265** testes com pelo menos uma reprodução válida sem timeout.

### Princípio e Regra

- **Elimine Quebras Determinísticas e Timeouts de Instrumentação das Métricas de Flakiness:** Imponha hardware e scripts de varredura idênticos entre modos, pare de rodar testes que falham nas 3 primeiras execuções, desligue diagnósticos caros no processo que podem ser obtidos no replay e exclua falhas de timeout da contagem de reproduções. *(Sem o corte de 3 falhas e a exclusão de timeouts, um runner caótico mais lento desperdiça computação em testes permanentemente quebrados ou ganha crédito inflado por timeouts causados por ele mesmo.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Fixou a revisão a3851baebf do Chromium; agente de IA examinou histórico de commits para encontrar 1.256 testes únicos desabilitados por flakiness (instâncias parametrizadas contadas separadamente).
- Agente de IA compilou o Chromium, fez os testes rodarem nativamente e em modo caos do rr e gerou um script Python com flag para controlar o rr; o script varre todos os testes um a um repetidamente até o limite de tempo.
- Se as 3 primeiras execuções de um teste falharem, marca como 'always fails' e para de executá-lo; testes rodam 1 por vCPU em duas VMs AWS idênticas de 64 vCPUs por 10 horas cada (640 vCPU-horas por configuração).
- Sob rr, a impressão de stack traces nas falhas é desabilitada porque é lenta no rr e pode ser obtida depois pelo depurador de replay do rr.
- Pós-execução, um agente de IA classificou cada log como relacionado a timeout ou não; timeouts foram excluídos como 'não reais'; funil: 1.256 -> 958 (descarta always-fails nos dois modos) -> 374 (descarta nunca falharam) -> 265 (testes com >=1 reprodução sem timeout).

**O que inferimos para engenharia:**
- Note uma sutileza importante no funil: descartar testes marcados `'always fails'` em *ambos* os modos (`1.256 → 958`) preserva testes que falharam 3/3 em *apenas um* modo (como um bug tornado 100% determinístico pelo modo caos do rr, visível no cluster `rr 100%, no-rr 0,21%` do gráfico de dispersão!).
- Desabilitar a simbolização de stack traces dentro do teste sob `rr` é um padrão transferível para qualquer sistema de record-and-replay: adie todo diagnóstico caro do tempo de gravação para o replay pós-morte.

*O esqueleto Python de varredura e funil abaixo é uma implementação original codificando a metodologia exata de O'Callahan (workers round-robin 1-por-vCPU, corte de 3 falhas, supressão de stack traces no rr e funil de 4 estágios).*

### Exemplo Prático (Exemplo Criado para Ensino): Harness Justo de Varredura A/B para Testes Intermitentes com Corte de 3 Falhas e Funil de Timeout

- **Cenário:** Você quer reproduzir o protocolo de avaliação de O'Callahan no seu próprio monorepo C++/Rust para comparar execução nativa contra `rr --chaos` sem distorcer os resultados com testes quebrados ou ruído de timeout.
- **Implementação:** Use um único script Python parametrizado por `--use-rr`, imponha 1 worker por vCPU em VMs isoladas idênticas por uma janela fixa de tempo, pare de rodar localmente um teste após 3/3 falhas iniciais, suprima stack traces no teste só com `--use-rr` e aplique o funil de 4 estágios após a triagem de timeouts por IA.

```text
# Unified round-robin sweep runner (identical control flow for --use-rr=0|1)
from concurrent.futures import ProcessPoolExecutor
import time

def run_campaign(tests, use_rr: bool, hours: float, workers: int):
    deadline = time.monotonic() + hours * 3600
    stats = {t: {"runs": 0, "fails": 0, "always_fails": False} for t in tests}
    with ProcessPoolExecutor(max_workers=workers) as pool:
        while time.monotonic() < deadline:
            active = [t for t in tests if not stats[t]["always_fails"]]
            for t, res in zip(active, pool.map(lambda x: exec_one(x, use_rr), active)):
                s = stats[t]; s["runs"] += 1; s["fails"] += int(not res.ok)
                if s["runs"] == 3 and s["fails"] == 3:
                    s["always_fails"] = True  # 3-strike early exit
                log_result(t, use_rr, res)     # stack traces disabled when use_rr=True

# Post-run 4-stage funnel (after LLM timeout classification on every failure log):
# Stage 1: Mined disabled-flaky corpus (N0)
# Stage 2: Drop tests marked always_fails in BOTH modes (N1)
# Stage 3: Drop tests with 0 failures in BOTH modes (N2)
# Stage 4: Keep tests with >=1 NON-TIMEOUT failure in either mode (N3)
```

- **Resultado:** Garante contabilidade justa de computação, elimina horas de VM desperdiçadas em testes quebrados, remove o viés de stack traces lentos no rr e gera um conjunto limpo e auditável de reproduções reais.

### Como Aplicar Passo a Passo

1. Minere o histórico de git/issues com um agente de IA buscando testes desabilitados ou em quarentena por flakiness, expandindo instâncias de testes parametrizados em IDs únicos separados.
2. Execute ambos os braços em VMs separadas e idênticas (evitando interferência de vizinho barulhento entre nativo e caos) usando um único script de varredura controlado por flag.
3. Implemente o corte antecipado de `'always fails'` nas 3 falhas iniciais e desligue simbolização/impressão cara de stack traces dentro do `rr` (deixando a simbolização para o `rr replay`).
4. Classifique cada log de falha após a execução para separar timeouts de asserções/crashes reais e publique o funil completo de 4 estágios junto dos números principais.

- **Onde usar:** Qualquer comparação empírica em larga escala de runners de teste, sanitizers, escalonadores caóticos ou infraestrutura de caça a testes intermitentes.
- **Quando evitar:** Testes cujo bug principal *seja* um deadlock ou travamento infinito — onde excluir todas as falhas de timeout descartaria o defeito alvo, a menos que deadlocks sejam distinguidos por watchdog ou dump de sinal.
- **Verificação:** Verifique se (a) nenhum teste rodou >3 vezes após ser marcado `'always fails'`, (b) a impressão de stack trace está desativada nos logs do `rr` mas recuperável no `rr replay`, e (c) cada estágio do funil de filtragem fecha exatamente sem testes desaparecidos.

### Trade-Offs

- **Excluir todas as falhas de timeout vs. inspecionar timeouts manualmente buscando deadlocks reais?** Excluir todos os timeouts evita que o `rr` 8× mais lento ganhe crédito falso por estourar prazos fixos de teste, ao custo de eventualmente descartar deadlocks intermitentes genuínos.
- **Manter testes que são 'always fails' em só um modo vs. descartar qualquer 'always fails'?** Descartar apenas testes que falham sempre em *ambos* os modos preserva um caso de grande vitória — bugs intermitentes que o modo caos torna 100% reproduzíveis — enquanto ainda filtra testes realmente quebrados.

### Erros Comuns e Anti-Padrões

- Deixar a simbolização de stack trace dentro do processo ligada sob `rr`, multiplicando à toa a lentidão da gravação por dados que o `rr replay` já entrega de graça.
- Contar erros de timeout como reproduções válidas ao comparar um runner instrumentado/lento contra um runner nativo rápido.

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Aplica a disciplina de governança de FSA2 a experimentos de confiabilidade: denominadores limpos, baselines idênticos e filtragem explícita de ruído evitam métricas enganosas.
- **[updates] ai-engineering** (rag-and-agents): Ilustra a alavancagem prática de agentes em pesquisa de sistemas em 2026: agentes mineraram 1.256 testes intermitentes do histórico de commits, compilaram o Chromium, geraram o harness Python e triaram logs de falha.

---

## 4. Além do Modo Caos do rr: Exploração de Espaço de Estados, Escalonadores no Kernel e Depurabilidade por Agentes

- **Seção original:** The Effectiveness Of rr Chaos Mode: A Chromium Case Study (Future Directions)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/chromium-rr-chaos-mode#chaos-design-space-and-agent-debuggability

> **Em linguagem simples:** O modo caos do rr ocupa o ponto de equilíbrio entre baixo atrito de empacotamento e traces determinísticos de replay. A exploração de espaço de estados estilo Antithesis é mais poderosa, mas exige empacotamento hermético, enquanto um modo caos sem gravação no escalonador do kernel desloca o problema mais difícil para a etapa seguinte: quão bem agentes de IA conseguem depurar bugs raros de concorrência sem uma gravação reproduzível?

### Teoria Completa e Raciocínio

Depois de demonstrar que o modo caos do `rr` já vence retentativas nativas por 239 vs. 147 testes no Chromium, O'Callahan amplia a lente para mapear quatro caminhos concretos para levar a reprodução — e, no fim, a correção automatizada — de bugs intermitentes muito além. Cada caminho ocupa um vértice diferente no triângulo entre **poder de exploração**, **atrito de adoção** e **depurabilidade**.

O primeiro caminho é a **exploração de espaço de estados no estilo Antithesis**: em vez de randomizar cada execução de forma independente, a simulação determinística guiada explora estados do sistema de maneira sistemática (ramificando a partir de estados interessantes para alcançar cobertura profunda). O'Callahan aponta que isso deve ser **muito mais poderoso** que o modo caos do `rr`, mas impõe um pré-requisito arquitetural pesado: **exigir que os testes sejam empacotados de forma hermética** — uma barreira alta para suítes legadas e gigantes como o Chromium.

O segundo e o terceiro caminhos são evoluções dentro da própria família de record-and-replay: **aperfeiçoar as heurísticas do modo caos do `rr`** e construir um **record-and-replay mais eficiente** para derrubar a lentidão de 8× em testes multiprocesso curtos. Reduzir o overhead de gravação acelera diretamente as execuções por hora de vCPU sem abrir mão da depuração reversa determinística.

O quarto caminho é um desacoplamento radical: **abandonar o record-and-replay por completo** e implementar o modo caos sem gravação — por exemplo, como uma **extensão de escalonador do kernel** (como um escalonador randomizado no nível do kernel). Eliminar a gravação remove a principal penalidade de vazão e preserva a execução simultânea real em múltiplos núcleos. Ainda assim, O'Callahan fecha com a pergunta definidora para sistemas na era da IA: **"A questão então é: quão difícil seria para agentes depurarem essas falhas sem uma gravação?"** Disparar uma corrida de 1 em 500 uma única vez em um arquivo de log é só metade da batalha; transformar esse disparo em um patch verificado depende profundamente de um humano ou agente de código conseguir inspecionar memória deterministicamente, voltar passos e testar hipóteses sobre a execução capturada.

### Princípio e Regra

- **Faça Co-Design da Reprodução de Bugs com a Depurabilidade a Jusante:** Escolha entre retentativas nativas, modo caos do rr, caos no escalonador do kernel e exploração hermética de espaço de estados considerando tanto a hermeticidade do empacotamento quanto se humanos ou agentes precisarão de um artefato determinístico de replay para corrigir o bug. *(Maximizar a descoberta de crashes sem preservar estado diagnosticável cria um backlog inacionável de alertas — especialmente para agentes autônomos de código que dificilmente deduzem entrelaçamentos complexos de threads apenas por logs esparsos.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A exploração de espaço de estados no estilo Antithesis deve ser muito mais poderosa que o modo caos do rr, mas com trade-offs como exigir que os testes sejam empacotados de forma hermética.
- O próprio modo caos do rr pode ser aprimorado, e um record-and-replay mais eficiente ajudaria significativamente.
- Outra abordagem é abandonar o record-and-replay por completo e implementar o modo caos sem gravação, por exemplo como uma extensão do escalonador do kernel.
- Pergunta aberta explícita: 'A questão então é: quão difícil seria para agentes depurarem essas falhas sem uma gravação?'

**O que inferimos para engenharia:**
- Uma arquitetura pragmática em dois estágios resolve o dilema entre velocidade sem gravação e replay: use caos leve no escalonador do kernel (ou execuções nativas) para sinalizar testes intermitentes barato em todo o CI e escale automaticamente os testes sinalizados para jobs focados de captura com `rr record --chaos` a fim de entregar traces determinísticos aos agentes de código.
- Para sistemas distribuídos greenfield ou motores críticos de armazenamento/consenso onde o empacotamento hermético entra desde o dia zero, testes de simulação determinística (estilo Antithesis) têm o maior teto; para bases existentes gigantes e não herméticas (navegadores, apps desktop, monólitos), o modo caos do `rr` oferece retorno imediato sem anos de reescrita hermética.

*A rubrica de decisão abaixo é uma síntese original operacionalizando os quatro caminhos técnicos de O'Callahan em uma árvore de escolha arquitetural para times de engenharia.*

### Exemplo Prático (Exemplo Criado para Ensino): Pipeline Escalonado de Caos e Replay para Correção de Bugs Assistida por Agentes

- **Cenário:** Uma organização de engenharia quer que agentes de código diagnostiquem e corrijam autonomamente testes intermitentes em quarentena tanto em um serviço greenfield de consenso em Rust quanto em um serviço C++ de 15 anos impossível de empacotar hermeticamente no curto prazo.
- **Implementação:** Direcione o serviço hermético de consenso em Rust para simulação determinística / exploração de espaço de estados (replay por semente + ramificação), e direcione o serviço legado C++ não hermético para um funil em duas camadas: detecção barata nativa/caos no kernel -> captura direcionada com `rr record --chaos` -> agente de código equipado com comandos GDB do `rr replay` para encontrar a causa raiz e gerar o patch.

```text
ARCHITECTURAL ROUTING FOR FLAKY BUG REPRODUCTION & AGENT FIXING:

[Can the system + tests be packaged hermetically?]
  ├── YES (Greenfield / Distributed Storage / Consensus)
  │     └─> Antithesis-style State-Space Exploration (DST)
  │         • Highest bug-finding power + deterministic seed replay
  │
  └── NO (Legacy C++/Browser/Multiprocess Monolith)
        ├─> Tier 1 (Cheap Detection): Native retries + recording-free chaos
        │     • Fast flake detection, low CPU cost; log-only diagnostics
        └─> Tier 2 (Agent Capture): Targeted `rr record --chaos` campaign
              • Captures deterministic trace for reverse-debugging by humans/agents
              • Agent verifies fix by re-running chaos sweep (N=50+) with 0 non-timeout fails
```

- **Resultado:** Alinha a realidade de hermeticidade de cada base de código à técnica certa de caos, garantindo que agentes de código recebam artefatos determinísticos de replay sempre que o diagnóstico só por log travar.

### Como Aplicar Passo a Passo

1. Audite se o sistema alvo pode ser empacotado de forma hermética (relógio, rede, disco e dependências determinísticas) antes de orçar exploração de espaço de estados estilo Antithesis.
2. Em sistemas Linux não herméticos, implante `rr record --chaos` imediatamente em campanhas de várias horas em vez de esperar uma refatoração hermética de vários trimestres.
3. Avalie seus agentes de código em bugs intermitentes reais *com* vs. *sem* um trace de replay do `rr` para medir a lacuna concreta de depurabilidade antes de investir em caos sem gravação no kernel.
4. Acompanhe o 'tempo até patch verificado' de ponta a ponta (disparo + causa raiz + correção), e não apenas o 'tempo até o primeiro crash', ao comparar ferramentas com e sem gravação.

- **Onde usar:** Planejamento de roadmap de plataforma e confiabilidade: escolha entre testes de simulação determinística, record-and-replay com `rr`/Pernosco e escalonamento caótico em nível de kernel.
- **Quando evitar:** Tentar forçar empacotamento hermético estilo Antithesis em uma suíte gigante cheia de dependências externas antes de validar se o modo caos simples do `rr` já resolve a maior parte do backlog intermitente.
- **Verificação:** Confirme que seu registro de decisão arquitetural (ADR) de confiabilidade avalia explicitamente os três eixos — poder de exploração, custo de empacotamento hermético e depurabilidade por humanos/agentes com vs. sem traces de replay.

### Trade-Offs

- **Exploração de espaço de estados estilo Antithesis vs. modo caos do rr?** A exploração de espaço de estados cobre caminhos de concorrência muito mais profundos sistematicamente, mas exige empacotamento hermético; o modo caos do `rr` roda direto em binários Linux existentes e bagunçados sem reescrita hermética.
- **Caos sem gravação no escalonador do kernel vs. record-and-replay (`rr`)?** O caos no kernel sem gravação remove a lentidão de ~8× e preserva execução multicore real, mas deixa engenheiros e agentes de IA apenas com logs de crash — podendo trocar descoberta mais rápida por uma depuração de causa raiz muito mais difícil.

### Erros Comuns e Anti-Padrões

- Otimizar apenas a taxa de disparo de crashes (removendo gravação de replay) sem verificar se engenheiros ou agentes de IA conseguem diagnosticar os logs de crash irreproduzíveis resultantes.
- Bloquear todas as melhorias contra testes intermitentes esperando uma iniciativa de vários trimestres para 'tornar tudo hermético' quando o modo caos do `rr` já reproduz >60% mais falhas hoje.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Exemplifica a análise estruturada de trade-offs de SAHP: não existe bala de prata entre exploração hermética de espaço de estados, replay caótico com rr e escalonadores sem gravação no kernel.
- **[extends] legacy-code** (the-seam-model): Mostra como o escalonamento do SO e a alocação de memória atuam como um seam externo de perturbação quando suítes legadas não têm a hermeticidade exigida para simulação determinística completa.

---

## Diagramas e Modelos Visuais

### Chart 1 (Inline SVG #c2) — Reproduções Acumuladas de Testes Intermitentes por Tempo Serial de Computação (no-rr vs. rr Caos)

- **O que mostra:** Duas curvas em degrau monotônicas plotando testes únicos do Chromium com reproduções sem timeout (eixo y, 0 a 250) contra tempo serial de computação em horas (eixo x, 0 a 700, terminando em 640 vCPU-horas). A execução nativa (`no-rr`) sobe mais rápido no início mas desacelera bastante, fechando em 147; o modo caos do `rr` começa mais devagar devido ao overhead de 8× por execução, ultrapassa o `no-rr` em ~60 vCPU-horas (~100 testes) e sobe firmemente até 239, sem que nenhuma curva estabilize.
- **Como ler:** Leia da esquerda para a direita conforme o orçamento de computação cresce de 0 a 640 horas de vCPU: a diferença à esquerda de ~60h mostra a vantagem de velocidade de curto prazo do modo nativo; a abertura crescente à direita de ~60h mostra a vantagem composta de descoberta do modo caos do rr.
- **Insight central:** Uma virada em ~60 horas de vCPU separa a liderança nativa de curto prazo do domínio caótico de longo prazo — e, como nenhuma curva achata até 640h, orçamentos mais longos em modo caos continuam dando retorno.

```text
Unique Tests Reproduced (non-timeout)
250 |                                                       rr: 239
    |                                                   .--*
200 |                                          .-------'
    |                                   .-----'      [rr chaos mode]
150 |                           .------'                    no-rr: 147
    |                   .------'              .------------*
100 |         X .------'        .------------'     [no-rr native]
    |        / /      .--------'
 50 |     o / /.-----'    X = Crossover (~60 vCPU-h, ~100 tests)
    |    o / /
  0 +----+----+----+----+----+----+----+----> Serial Compute (vCPU-hours)
    0   60  100  200  300  400  500  600  640

Milestones from SVG #c2:
  10h: no-rr ~53 vs rr ~32  |  60h: no-rr ~100 vs rr ~103 (crossover)
 200h: no-rr ~119 vs rr ~174| 640h: no-rr 147 vs rr 239 (neither flat)
```

### Chart 2 (Inline SVG Scatter Plot) — Complementaridade das Taxas de Reprodução por Teste (Escala Log rr vs. no-rr)

- **O que mostra:** Um gráfico de dispersão de bolhas em escala logarítmica (`0%` a `100%` nos dois eixos; 151 agrupamentos totalizando 265 testes) plotando a taxa de reprodução de cada teste sob modo caos do `rr` (eixo x) contra nativo `no-rr` (eixo y), com área do círculo proporcional ao número de testes. Grandes agrupamentos ficam direto no eixo inferior `no-rr = 0%` (118 testes só no rr, liderados por uma bolha de 41 testes em rr=1,79%, no-rr=0%) e no eixo esquerdo `rr = 0%` (26 testes só nativos), enquanto os 121 testes em comum se espalham com baixa correlação.
- **Como ler:** Pontos no eixo inferior (`y = 0%`) são bugs que o modo nativo nunca pegou em 477 execuções; pontos no eixo esquerdo (`x = 0%`) são bugs que o rr perdeu em 56 execuções; pontos no interior reproduziram nos dois modos, onde pontos abaixo da diagonal falharam mais vezes por execução no rr (88 testes) e pontos acima falharam mais vezes nativamente (33 testes).
- **Insight central:** Os dois modos expõem fatias ortogonais e pouco correlacionadas de bugs (118 só rr + 26 só nativo + 121 em comum = 265 no total), tornando um portfólio combinado estritamente superior a qualquer modo isolado.

```text
no-rr failure rate (log scale)
100% | .                                      *
     | |                                  .
 10% | | [no-rr only: 26 tests]      .  *   .
     | |   (rr = 0%)              *   .   *    [Both modes: 121 tests]
  1% | | o                      .   *  .       (rr > no-rr: 88 tests)
     | | o   o               .    *     .      (no-rr > rr: 33 tests)
0.2% | | O                 *    .         *
     | |
  0% +-+------------------(41)---(19)--(7)-(9)-(5)-(5)-o-o-o-o----->
      0%                 1.79%  3.57%  5%  7% 10%      25%     100%
                    [rr-only axis: 118 tests, no-rr = 0%]
                          rr chaos mode failure rate (log scale)
```

## Estratégias de Reprodução de Bugs Intermitentes: Resultados Empíricos e Trade-Offs Arquiteturais

| Abordagem | Resultado em 640 vCPU-h no Chromium | Perturbação e Exigência de Empacotamento | Replay Determinístico / Depurabilidade por Agentes |
| --- | --- | --- | --- |
| Execução Nativa (`no-rr`) | 477 execuções/teste · 147 reproduzidos (26 exclusivos); lidera até ~60 vCPU-h | Nenhuma (escalonamento padrão do SO); zero atrito extra de empacotamento | Sem trace de replay; agentes precisam diagnosticar só por logs e retentativas |
| Modo Caos do `rr` | 56 execuções/teste (~8× mais lento) · 239 reproduzidos (118 exclusivos); ultrapassa em ~60 vCPU-h | Escalonamento de threads e alocação de memória randomizados; roda direto em binários Linux existentes | Trace completo de depuração reversa determinística; alta fidelidade (95/98 mesmo bug, 85% exato) |
| Caos sem Gravação no Kernel (Proposto) | Não medido no estudo; elimina lentidão de gravação e mantém execução multicore | Extensão no escalonador do kernel (sem gravar trace); baixo atrito de empacotamento | Questão aberta: sem artefato de gravação — incerto quão difícil fica para agentes depurarem |
| Exploração de Espaço de Estados estilo Antithesis | Não medido no estudo; autor aponta que deve ser muito mais poderosa que o modo caos do rr | Exploração sistemática guiada de estados; barreira alta — exige empacotamento hermético | Replay determinístico completo em simulação; maior teto quando hermeticidade é viável |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] pragmatic-programmer#concurrency** (2026-12-13): Adiciona evidência empírica em larga escala de 2026 (640 horas de vCPU no Chromium) provando que a randomização deliberada de escalonamento e alocação de memória (modo caos do `rr`) reproduz 1,63× mais bugs intermitentes de concorrência/tempo que retentativas nativas (239 vs. 147), apesar de 8× de lentidão por execução.
- **[UPDATES] legacy-code#working-with-feedback** (2026-12-13): Atualiza a orientação de feedback rápido de Feathers para suítes legadas intermitentes: a execução nativa rápida lidera apenas brevemente (~60 horas de vCPU) antes que o record-and-replay caótico mais lento a ultrapasse e transforme heisenbugs raros em artefatos determinísticos de depuração.
- **[CONFIRMS] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-12-13): Confirma que características arquiteturais como testabilidade hermética determinam diretamente quais ferramentas de confiabilidade um time pode adotar (exploração de espaço de estados estilo Antithesis vs. modo caos do `rr`), e que benchmarks justos exigem filtrar testes quebrados e ruído de timeout.
- **[UPDATES] ai-engineering#evaluate-ai-systems** (2026-12-13): Ilustra um loop de benchmarking de sistemas assistido por IA em 2026 (minerando 1.256 testes intermitentes do histórico de commits, gerando o harness Python, classificando logs de timeout e auditando equivalência em 95/98 bugs com Opus 5.5) enquanto destaca a tensão aberta entre velocidade sem gravação e depurabilidade por agentes.
