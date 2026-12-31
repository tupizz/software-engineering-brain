# ART-15 · Inaprendizabilidade em RLVR: O Que Mais Amostras Revelam Sobre Tarefas Difíceis

> Medir pós-treinamento com GRPO em 8.139 tarefas do MATH usando 256 rollouts por checkpoint separa estagnação real por prompt de ruído amostral, aprendizado lento e bugs no parser de recompensa.

- **Autor / Organização:** Chinmaya Andukuri and Guga Gogia · Collinear
- **Publicado em:** 2026-10-27
- **Trilha:** IA Aplicada e Experimentação
- **Fonte Original:** https://blog.collinear.ai/p/unlearnability-in-rlvr-what-more
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/collinear-unlearnability-rlvr
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 14/17 extracted (1 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Times de pós-treinamento que usam RL com Recompensas Verificáveis (RLVR) e GRPO têm dificuldade para decidir quais prompts difíceis manter, filtrar ou treinar de outra forma. Orçamentos grossos de avaliação (8–32 rollouts) misturam quatro fenômenos distintos: ruído amostral, aprendizado lento porém contínuo, bugs de formato no parser de recompensa e estagnação genuinamente persistente por prompt.
- **Público-alvo:** Pesquisadores de IA aplicada, engenheiros de pós-treinamento rodando pipelines de GRPO/RLVR, engenheiros de avaliação desenhando currículos com filtragem de dificuldade e líderes de plataforma de ML auditando verificadores de recompensa.
- **Argumento central:** Quando avaliada em alta resolução (256 rollouts por prompt a cada 20 passos), a inaprendizabilidade persistente em RLVR é real e altamente reprodutível entre seeds de treinamento (94,9% de concordância), mas a dificuldade inicial sozinha não a explica. Em vez disso, o destino de um prompt depende de as respostas corretas se acumularem com densidade suficiente dentro dos grupos iniciais do GRPO (>=2/8 nos primeiros 20 passos), enquanto ~20% dos prompts com 0/256 ainda são aprendidos, as tarefas mais difíceis seguem subindo no passo 100 e ~10% dos prompts aparentemente travados são, na verdade, artefatos de um parser de recompensa rígido.
- **Progressão:** O estudo começa com definições formais e o desenho experimental de GRPO no Qwen-2.5-0.5B em 8.139 tarefas do MATH níveis 1–4, demonstra como a medição com 256 rollouts elimina a distorção binomial de 8 amostras para expor uma divisão bimodal limpa entre aprendidas e travadas (35% travadas), prova estabilidade entre seeds de 94,9%–95,5% mostrando que a dificuldade inicial ordena resultados (AUC 0,83) sem explicá-los totalmente, acompanha trajetórias por checkpoint revelando aprendizado lento contínuo (+18/256 nos últimos 20 passos) e recuperação de ~20% das tarefas 0/256, conecta o aprendizado à densidade precoce de sinal no grupo (>=2/8 acertos nos passos 1–20 prevendo 83% de aprendizado em prompts não resolvidos pela base) e encerra com dois apêndices rigorosos auditando artefatos de formato do parser (190/1.904 travados) e a assimetria do orçamento de rollouts.

### Como Explicar para Humanos

Pense na avaliação de RL com 8 amostras como observar estrelas distantes com um binóculo embaçado: um prompt com 10% de taxa real de acerto parece totalmente morto (0/8) em 43% das vezes. Trocar para um telescópio de 256 rollouts coloca o céu em foco — 35% das tarefas difíceis realmente ficam travadas entre seeds, ~20% das tarefas que o modelo base nunca resolveu acordam durante o treino, as tarefas difíceis que aprendem ainda estão subindo quando o treino para, ~10% das 'travadas' na verdade foram reprovadas por um avaliador pedante, e o que separa aprender de travar na mesma faixa de dificuldade é conseguir pelo menos 2 acertos no mesmo grupo de 8 amostras logo no início.

### Como Operacionalizar em LLMs

Aplique este estudo sempre que projetar filtros de dados, currículos ou verificadores de recompensa em RLVR/GRPO: (1) meça a dificuldade inicial com orçamentos altos de rollouts (centenas de amostras, ex.: 256) em vez de 8–32, pois a estimativa de dificuldade base é muito mais sensível a N do que a avaliação final; (2) nunca descarte cegamente prompts com 0 acertos na base, já que ~20% acabam aprendidos (provavelmente ajudados por transferência entre tarefas); (3) diagnostique tarefas travadas auditando parsers programáticos contra falsos negativos de formato antes de culpar a capacidade do modelo; (4) monitore a densidade precoce de acertos no grupo (>=2/8 nos passos 1–20) e a inclinação tardia (+18/256) para diferenciar computação insuficiente de escassez de sinal.

## Princípios Centrais

- **Meça com um Telescópio Maior Antes de Filtrar Prompts Difíceis:** Orçamentos baixos de rollouts (8–32 amostras) classificam mal tarefas próximas ao limiar e distorcem rankings de dificuldade; avalie a dificuldade base com centenas de rollouts antes de descartar prompts.
- **Dificuldade Ordena Bem os Resultados Sem Explicá-los:** Um ROC AUC alto (0,83) prova que tarefas mais fáceis tendem a aprender com mais frequência, não que tarefas de mesma dificuldade compartilham o mesmo destino; na faixa mais difícil, aprender continua sendo quase cara ou coroa.
- **Zero Acertos na Base Não Significa Inaprendizável:** Cerca de 20% dos prompts com 0/256 acertos na base cruzam o limiar de 10% durante GRPO em pool misto — provavelmente resgatados em parte por atualizações de peso vindas de outras tarefas — e as mais difíceis seguem melhorando no passo 100.
- **Densidade Precoce de Acertos no Grupo Separa Aprendizado de Estagnação:** Prompts travados ainda produzem respostas corretas esporádicas; o que prevê fortemente o aprendizado em dificuldade fixa é acumular múltiplos rollouts corretos (>=2 de 8) dentro do mesmo lote no início do treino.
- **Audite Parsers de Recompensa Antes de Declarar Prompts Inaprendizáveis:** Parsers rígidos de formato convertem silenciosamente soluções válidas em tarefas 'travadas' de recompensa zero e perfeitamente reprodutíveis entre seeds (~10% das travadas aqui), tornando a auditoria do verificador obrigatória antes de intervenções no modelo ou currículo.

---

## 1. Medição em Alta Resolução em RLVR e a Divisão Bimodal Entre Aprendidas e Travadas

- **Seção original:** Definitions, Introduction, Background & What changes when we measure difficulty with more attempts
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/collinear-unlearnability-rlvr#high-resolution-rlvr-measurement

> **Em linguagem simples:** Avaliar prompts difíceis de matemática com apenas 8 rollouts esconde a capacidade real atrás de ruído binomial enorme — um prompt com 10% de taxa real de acerto retorna 0/8 em 43% das vezes. Escalar a avaliação para 256 rollouts derruba esse risco de falso zero para 1e-12 e expõe uma divisão bimodal nítida em que 35% das tarefas difíceis ficam travadas após 100 passos de GRPO.

### Teoria Completa e Raciocínio

Escolher tarefas para Aprendizado por Reforço com Recompensas Verificáveis (RLVR) exige distinguir prompts que responderão ao treino daqueles que ficarão travados durante toda a execução — idealmente antes de gastar computação em GPU. O trabalho anterior de Chen, He e Zhao (2026) [1] documentou um 'fenômeno de inaprendizabilidade' em RLVR de matemática no qual certas tarefas permanecem mal resolvidas mesmo sob diversas intervenções, atribuindo o bloqueio a lacunas nas representações do modelo. Porém, interpretar essa estagnação exige separar três fatores: dificuldade inicial da tarefa, incerteza de medição com amostras finitas (formalizada como problema de confiabilidade de orçamento amostral por Chakma et al., 2026 [7]) e barreiras persistentes entre prompt e modelo.

A Collinear formaliza o estudo em onze definições explícitas (apresentadas na tabela de Definições do artigo): RLVR verifica o sucesso da tarefa programaticamente (aqui, respostas finais de problemas de matemática); GRPO (Group Relative Policy Optimization, Shao et al. 2024 [2]) calcula cada atualização de RL online a partir da dispersão de recompensas dentro de um grupo de tentativas no mesmo prompt; a política base é o `Qwen-2.5-0.5B`; um rollout/tentativa é uma resposta amostrada do modelo; um grupo são as 8 tentativas por prompt em um passo de treino; um passo é uma atualização do otimizador GRPO (100 passos no total); um checkpoint é um estado salvo do modelo a cada 20 passos; a taxa de resolução é a fração de acertos medida em 256 rollouts por checkpoint; uma tarefa difícil tem taxa base <10%; uma tarefa aprendida é a difícil que ultrapassa 10% até o passo 100; e uma tarefa travada é a difícil que permanece abaixo de 10% após 100 passos.

No GRPO, qualquer grupo de treino cujas 8 respostas recebam a mesma recompensa gera vantagens relativas iguais a zero e, portanto, zero sinal de gradiente de política baseado em recompensa (independentemente de termos de perda de KL e entropia). Métodos existentes como Amostragem Dinâmica no DAPO (Yu et al., 2025 [3]) descartam grupos de recompensa uniforme, enquanto a Filtragem Online de Dificuldade (Bae et al., 2026 [4]) usa taxas estimadas de acerto para selecionar prompts com mistura útil de resultados. Contudo, ausência de sinal em um grupo não define o destino da tarefa porque atualizações de outros prompts podem resgatá-la (aprendizado curricular [5, 6]), enquanto acertos ocasionais não garantem ganho substancial [1]. Para medir essa dinâmica com rigor, a Collinear treina o `Qwen-2.5-0.5B` por 100 passos de GRPO em todos os 8.139 problemas de treino do MATH níveis 1–4, com 8 tentativas por prompt e 1.024 prompts por passo em 2 seeds independentes (cada tarefa é vista 12–13 vezes por execução, variando apenas a ordem aleatória).

Elevar a resolução da avaliação de n=8 para n=256 altera radicalmente o que o limiar de 10% consegue distinguir. Com n=8 tentativas, ficar abaixo de 10% acontece APENAS com 0/8 acertos (já que 1/8 = 12,5%); para uma tarefa com probabilidade real independente de 10%, 8 amostras geram 0 acertos com probabilidade de 0,43 (43%). Com n=256 rollouts, o limiar de 10% cai exatamente entre 25 e 26 acertos, e a probabilidade de observar 0/256 despenca para 1e-12. Sob essa lente de 256 amostras nos 8.139 problemas, o desempenho pós-treinado revela uma divisão bimodal nítida entre tarefas que começam abaixo de 10%: muitas disparam acima de 10% (chegando até 100%), enquanto exatamente 35% das tarefas difíceis nunca cruzam o limiar de 10% após 100 passos de GRPO.

### Princípio e Regra

- **Ajuste o Orçamento de Rollouts à Resolução Estatística Que Seu Limiar Exige:** Nunca classifique tarefas em torno de um limiar baixo de acerto (como 10%) usando orçamentos pequenos de grupo de treino (n=8); dimensione rollouts de avaliação offline (ex.: n=256) para tornar desprezível a probabilidade binomial de falso zero. *(Quando o limiar fica abaixo de 1/n, o estimador colapsa em um detector binário ruidoso com erro enorme de falso zero (43% em p=10%, n=8), escondendo até se existe uma população bimodal travada.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Tabela de definições (imagem inspecionada): RLVR = verificação programática; GRPO = RL online pela dispersão de recompensas no grupo; Base policy = Qwen-2.5-0.5B; Group = 8 tentativas por tarefa por passo; Step = 1 atualização GRPO (100 no total); Checkpoint = salvo a cada 20 passos; Solve rate = fração em 256 tentativas por checkpoint; Difficult <10% na base; Learned >10% no fim; Stuck <10% após 100 passos.
- Configuração de treino: Qwen-2.5-0.5B treinado por 100 passos de GRPO em todos os 8.139 problemas do MATH níveis 1–4, 8 tentativas/prompt, 1.024 prompts/passo, repetido em 2 seeds (cada tarefa vista 12–13 vezes, variando apenas a ordem aleatória).
- Matemática amostral: Com taxa real de 10% (tentativas independentes), n=8 coloca <10% apenas em 0/8 com 0,43 de probabilidade de observar 0 acertos; n=256 coloca 10% entre 25 e 26 acertos e derruba P(0 acertos) para 1e-12.
- Resultado bimodal: 35% das tarefas difíceis nunca cruzam 10% de acerto em 256 tentativas após 100 passos de GRPO, enquanto tarefas difíceis aprendidas sobem além de 10% até 100%.
- Citações em Background/Intro: Chen et al. [1] (arXiv:2605.16787, 2026), Shao et al. [2] (DeepSeekMath/GRPO, 2024), Yu et al. [3] (DAPO, 2025), Bae et al. [4] (Online Difficulty Filtering, EACL 2026), Bengio et al. [5] (2009), Florensa et al. [6] (2018), Chakma et al. [7] (arXiv:2609.40115, 2026).

**O que inferimos para engenharia:**
- Como o profiling offline com N alto (ex.: 256 rollouts) roda apenas em velocidade de inferência sem backpropagation nem estado de otimizador, times podem bancar medições de alta resolução em uma fatia diagnóstica estratificada — ou no pool inteiro em modelos menores — antes de comprometer treinos caros de RL com múltiplas seeds.
- Qualquer limiar tau exige `n >> 1/tau` (tipicamente pelo menos 10×–25× `1/tau`) para que intervalos de confiança não cruzem a fronteira do filtro; para um limiar de 5%, n=256 já dá ~13 sucessos esperados, mas um limiar de 1% exigiria ~1.000+ rollouts.

*A calculadora de dimensionamento de orçamento de rollouts abaixo é um utilitário original de engenharia ilustrando a análise binomial de falsos zeros da Collinear para limiares arbitrários.*

### Exemplo Prático (Exemplo Criado para Ensino): Dimensionador Binomial de Orçamento de Rollouts para Limiares de Dificuldade em RLVR

- **Cenário:** Seu time de pós-treinamento quer classificar prompts em torno de um corte de dificuldade `tau = 10%` antes de rodar GRPO e precisa justificar por que reutilizar o tamanho de grupo `n = 8` do treino na classificação offline é estatisticamente falho.
- **Implementação:** Calcule as taxas exatas de falso zero `(1 - tau)^n` e a margem de erro binomial/Wilson em torno de `tau` para orçamentos candidatos (`n = 8, 32, 128, 256`) e escolha o mínimo de rollouts em que prompts próximos ao limiar se separam com clareza.

```text
import math

def audit_rollout_budget(tau=0.10, budgets=(8, 32, 128, 256)):
    print(f"Threshold tau={tau:.0%}:")
    for n in budgets:
        p_zero = (1.0 - tau) ** n
        cutoff_k = math.floor(tau * n)
        se = math.sqrt(tau * (1.0 - tau) / n)
        ci95 = 1.96 * se
        print(f"  n={n:3d} | <tau iff k<={cutoff_k:2d} | P(0/{n} | p=tau)={p_zero:.2e} | 95% MoE=+/-{ci95:.1%}")

audit_rollout_budget(0.10)
# n=  8 | <10% iff k<= 0 | P(0/8)  =4.30e-01 | 95% MoE=+/-20.8%
# n= 32 | <10% iff k<= 3 | P(0/32) =3.43e-02 | 95% MoE=+/-10.4%
# n=128 | <10% iff k<=12 | P(0/128)=1.39e-06 | 95% MoE=+/- 5.2%
# n=256 | <10% iff k<=25 | P(0/256)=1.93e-12 | 95% MoE=+/- 3.7%
```

- **Resultado:** Torna o piso de medição indiscutível antes de gastar computação: n=8 tem margem de erro de ±20,8% e 43% de falsos zeros em tau=10%, enquanto n=256 resolve o corte entre 25 e 26 acertos com probabilidade de falso zero de 1e-12.

### Como Aplicar Passo a Passo

1. Formalize definições operacionais explícitas para política base, limiar de tarefa difícil `tau`, cadência de checkpoint, tarefa aprendida e tarefa travada antes de iniciar experimentos de RLVR.
2. Execute a checagem binomial de falso zero e margem de erro no seu `tau` alvo; escolha um orçamento offline `N` (como 256 para `tau=10%`) onde `P(0/N | p=tau) << 1%`.
3. Desacople o tamanho do grupo de treino (ex.: 8 tentativas/prompt pela eficiência do passo GRPO) do orçamento diagnóstico de avaliação (ex.: 256 tentativas/prompt a cada 20 passos).
4. Plote a distribuição completa da taxa de acerto pós-treino das tarefas difíceis para verificar se os resultados se separam de forma bimodal (aprendidas vs. travadas) ou deslocam uniformemente.

- **Onde usar:** Qualquer benchmark de pós-treinamento RLVR/GRPO, desenho de currículo ou pipeline de filtragem por dificuldade em matemática, geração de código ou verificação formal.
- **Quando evitar:** Ajuste por preferência não verificável (RLHF com modelos de recompensa subjetivos) onde premissas de acerto binário independente não valem, ou smoke tests rápidos que só verificam se o loop de treino executa.
- **Verificação:** Confirme que o orçamento de rollouts `N` escolhido produz `P(0/N | p=tau) < 0,001` e posiciona o corte `tau * N` bem acima de 10 acertos (ex.: 25–26 para `tau=10%, N=256`).

### Trade-Offs

- **Avaliações de checkpoint com 256 rollouts vs. logging online barato com 8 rollouts?** Avaliações com N alto multiplicam o custo de inferência por 32× por checkpoint, mas logs de 8 rollouts rotulam erroneamente 43% das tarefas de 10% real como zero acertos e escondem a divisão bimodal; investir inferência em checkpoints periódicos evita desperdiçar treinos de RL muito mais caros.
- **Medição de 256 rollouts no pool inteiro vs. subconjunto diagnóstico estratificado?** Medir todos os 8.139 prompts é viável em um modelo de 0,5B e entrega tabelas por prompt entre seeds; para modelos 70B+, um painel diagnóstico estratificado de 1.000–2.000 prompts captura a forma da distribuição e tendências de AUC por uma fração do custo.

### Erros Comuns e Anti-Padrões

- Equiparar `0/8` rollouts de treino a 'impossível / inaprendizável' quando um prompt com 10% real cai em `0/8` em 43% das vezes por puro acaso.
- Assumir que um grupo com vantagem de recompensa zero no GRPO não sofre nenhuma influência ao longo do treino, ignorando tanto perdas de KL/entropia quanto atualizações de peso vindas de outros prompts.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluation-methodology): Estende a metodologia de avaliação do Cap. 3 de AIE com matemática binomial exata de resolução para rotulagem de dificuldade em RLVR (n=8 vs. n=256).
- **[updates] ai-engineering** (finetuning): Embasa a cobertura de pós-treinamento do Cap. 7 de AIE com dinâmica empírica de GRPO em 8.139 tarefas matemáticas verificáveis.

---

## 2. Reprodutibilidade Entre Seeds, AUC da Dificuldade Inicial e Assimetria do Orçamento de Rollouts

- **Seção original:** Almost the same tasks remain stuck across runs & Appendix B: How robust is the difficulty result?
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/collinear-unlearnability-rlvr#reproducibility-and-difficulty-limits

> **Em linguagem simples:** Quase exatamente as mesmas tarefas ficam travadas entre seeds independentes de treino (94,9% de concordância), provando que a inaprendizabilidade é uma propriedade real do prompt e não sorte da execução. A dificuldade base ordena bem os resultados quando medida com precisão (AUC 0,83 em 256 rollouts vs. 0,60 em 8), mas ordenar não é explicar — na faixa mais difícil, duas tarefas igualmente difíceis continuam sendo cara ou coroa.

### Teoria Completa e Raciocínio

Um ceticismo natural diante de treinos de RL com alta variância é supor que os prompts travados seriam apenas vítimas azaradas da ordem aleatória dos dados ou da amostragem. A Collinear descarta isso de forma decisiva na resolução de 256 rollouts: entre duas execuções independentes de GRPO com ordens diferentes de dados, 94,9% das tarefas difíceis compartilham exatamente o mesmo desfecho (aprendida vs. travada), e 95,5% das tarefas inicialmente não resolvidas pelo modelo base têm o mesmo destino final. O subconjunto travado não é ruído aleatório — é uma propriedade altamente reprodutível no nível do prompt.

Para testar quanto desse destino a dificuldade inicial explica, os autores calculam a estatística de ranqueamento Mann-Whitney / ROC AUC prevendo aprendida vs. travada a partir da taxa base de resolução. A resolução da medição muda drasticamente o poder preditivo aparente: medida com 8 rollouts base, a AUC é de apenas 0,60; com 32 rollouts (reportado em Implications e no Apêndice B), sobe para 0,72; com 256 rollouts, atinge 0,83 (com concordância entre as duas seeds). O Apêndice B confirma que o resultado se sustenta ao variar o limiar de dificuldade `tau` (mantendo-se em torno de 0,83 para `tau=10%` com IC de 95% via 300 reamostragens bootstrap e subindo conforme prompts mais fáceis entram no conjunto).

O Apêndice B revela ainda uma assimetria operacional decisiva no orçamento de rollouts (testada em 400 sorteios de N-de-256 com IC de 95% ±1,96 DP): o orçamento N importa MUITO mais para medir a dificuldade inicial da base do que para medir o resultado final pós-treino. Reduzir os rollouts da base para N=32 degrada visivelmente a capacidade da dificuldade prever o desfecho, enquanto manter a dificuldade base fixa em 256 e reduzir os rollouts do checkpoint final altera bem menos o resultado — porque após o treino as tarefas já se separaram bimodalmente perto de 0% ou de altas taxas de acerto, ao passo que na base todas as tarefas difíceis se comprimem na faixa estreita de 0% a 10%.

Mais importante ainda, a Collinear alerta contra confundir poder de ranqueamento com poder explicativo. Uma AUC de 0,83 significa que uma tarefa mais fácil tem alta chance de aprender mais que uma mais difícil, e NÃO que duas tarefas igualmente difíceis tenham o mesmo destino. Agrupar tarefas em faixas estreitas de dificuldade base ao longo de 100 passos (com IC de 95% ±1,96 EPM entre tarefas) mostra três nuances: (1) a proporção de travadas cresce de forma contínua nas faixas mais difíceis; (2) mesmo entre tarefas aprendidas, faixas mais fáceis sobem mais rápido nos primeiros 20 passos de GRPO; e (3) faixas mais fáceis ainda contêm tarefas travadas (em menor proporção), enquanto sortear um prompt aleatório na faixa mais difícil continua sendo praticamente cara ou coroa entre travar e aprender. Algo além da dificuldade inicial decide quais prompts difíceis destravam.

### Princípio e Regra

- **Invista Mais Rollouts na Dificuldade Base — e Estratifique Antes de Explicar:** Aloque seu maior orçamento de rollouts para medir a dificuldade da política base (onde tarefas se amontoam em 0–10%) em vez dos desfechos finais bimodais, e avalie preditores candidatos dentro de faixas pareadas de dificuldade em vez de confiar apenas na ROC AUC global. *(A dificuldade base fica comprimida em uma faixa estreita onde ruído de N baixo derruba a AUC (0,60 vs. 0,83), enquanto a AUC global mascara variância de cara ou coroa entre tarefas igualmente difíceis.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Concordância entre seeds com 256 rollouts em duas execuções independentes com ordens diferentes de dados: 94,9% das tarefas difíceis e 95,5% das não resolvidas pela base compartilham exatamente o mesmo resultado.
- Mann-Whitney / ROC AUC da dificuldade base prevendo aprendida vs. travada: 0,60 em 8 rollouts, 0,72 em 32 rollouts e 0,83 em 256 rollouts (ambas as seeds concordam).
- Trajetórias em 100 passos por faixas de dificuldade (IC 95% ±1,96 EPM entre tarefas): razão travadas/aprendidas cresce nas faixas mais difíceis; tarefas aprendidas mais fáceis sobem mais rápido nos primeiros 20 passos; faixas fáceis ainda têm travadas; escolher aleatoriamente na faixa mais difícil ainda é cara ou coroa entre travada e aprendível.
- Apêndice B: AUC se mantém ao variar o limiar tau (~0,83 em 10% e sobe quando entram prompts mais fáceis, IC bootstrap 95% em 300 reamostragens); o orçamento de rollouts N importa muito mais para medir a dificuldade base do que o desfecho final (400 sorteios de N-de-256, IC ±1,96 DP).

**O que inferimos para engenharia:**
- Quando o orçamento de inferência é apertado, um plano assimétrico de avaliação (ex.: 256 rollouts uma única vez no checkpoint base, depois 32–64 nos checkpoints intermediários e 128–256 no final) preserva quase toda a acurácia preditiva por uma fração do custo simétrico.
- Como a concordância entre seeds chega a ~95%, rodar um piloto de 2 seeds em uma fatia representativa separa imediatamente falhas determinísticas por prompt (que valem investigação) de variância estocástica do RL.

*O cronograma assimétrico de avaliação e o diagnóstico dentro de faixas abaixo são artefatos originais de engenharia operacionalizando o Apêndice B e a Seção 4.*

### Exemplo Prático (Exemplo Criado para Ensino): Protocolo de Orçamento Assimétrico de Rollouts e Auditoria de Estabilidade Entre Seeds

- **Cenário:** Você tem um orçamento fixo de inferência para avaliar um treino GRPO em 2 seeds ao longo de 5 checkpoints e precisa tanto de estratificação fiel de dificuldade base quanto de reprodutibilidade verificada entre seeds.
- **Implementação:** Concentre 256 rollouts no modelo base compartilhado (pago uma única vez para ambas as seeds), use 64 rollouts nos checkpoints intermediários (passos 20, 40, 60, 80) para medir inclinações e 128–256 no passo 100; em seguida, calcule concordância entre seeds globalmente e dentro de faixas estreitas de dificuldade base.

```text
ASYMMETRIC EVAL SCHEDULE (2 SEEDS, 5 CHECKPOINTS):
  Base policy (shared once) : N = 256 rollouts  -> clean base difficulty bands (AUC ~0.83)
  Steps 20, 40, 60, 80      : N =  64 rollouts  -> slope & early-velocity tracking
  Final Step 100 (Run A, B) : N = 128..256      -> bimodal learned/stuck classification

DIAGNOSTIC CHECKS:
  1. Global cross-seed agreement on difficult (<10%) tasks  (benchmark: ~95%)
  2. Within-band learned vs. stuck ratio (0%, 0-2%, 2-5%, 5-10%)
  3. Verify candidate predictors INSIDE each narrow band (avoid AUC confounding)
```

- **Resultado:** Corta mais de 50% do total de rollouts de avaliação em comparação ao esquema simétrico de 256 por checkpoint, mantendo estimativas precisas da dificuldade base e revelando preditores dentro de cada faixa.

### Como Aplicar Passo a Passo

1. Execute pelo menos duas seeds independentes variando a ordem aleatória das tarefas no benchmark diagnóstico para verificar se os prompts travados são reprodutíveis ou ruído de execução.
2. Concentre seu maior orçamento de rollouts (ex.: 256 amostras) no checkpoint da política base antes de iniciar o RL.
3. Calcule tanto a ROC AUC global (Mann-Whitney) quanto tabelas por faixas estreitas de dificuldade base para que o ranqueamento global nunca esconda incerteza de cara ou coroa nas faixas difíceis.
4. Avalie a sensibilidade em múltiplos limiares `tau` (ex.: 5%, 10%, 20%) com intervalos de confiança bootstrap para garantir que as conclusões não sejam artefatos de um único corte.

- **Onde usar:** Ablações de pós-treinamento, pesquisa de preditores de currículo e estudos de confiabilidade em RLVR comparando múltiplas seeds ou heurísticas de filtragem de tarefas.
- **Quando evitar:** Prototipagem exploratória inicial na qual você ainda está depurando travamentos do parser de recompensa ou instabilidade do otimizador em vez de estudar aprendibilidade por tarefa.
- **Verificação:** Confirme que a concordância entre seeds é reportada tanto globalmente quanto dentro de faixas estreitas de dificuldade base, e verifique se qualquer atributo preditor proposto melhora a separação *dentro* de faixas fixas.

### Trade-Offs

- **Uma única seed com mais passos vs. duas seeds para checagem de reprodutibilidade?** Uma segunda seed dobra a computação de RL, mas sem ela não dá para saber se tarefas 'inaprendizáveis' são falhas consistentes de prompt (95% de concordância) ou deriva frágil entre execuções; use 2 seeds primeiro em escala diagnóstica.
- **Filtrar apenas por dificuldade base vs. manter uma mistura nas faixas difíceis?** A dificuldade base tem forte poder global de ranqueamento (AUC 0,83), sendo um bom prior grosseiro, mas como a faixa mais difícil ainda é cara ou coroa, cortes rígidos descartam cerca de metade das tarefas difíceis aprendíveis.

### Erros Comuns e Anti-Padrões

- Citar uma ROC AUC global alta (como 0,83) como prova de que a dificuldade inicial sozinha explica por que prompts difíceis específicos não aprendem.
- Gastar orçamentos iguais de rollouts em todos os checkpoints enquanto deixa a política base com n=8 ou n=32 — exatamente o ponto onde o erro de estimativa mais prejudica.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluation-methodology): Demonstra por que correlação de ranqueamento (AUC 0,83) precisa ser combinada com análise estratificada por faixa e orçamentos assimétricos de amostragem em evals de IA.

---

## 3. Aprendizado Lento Contínuo nas Tarefas Mais Difíceis e Recuperação de 20% dos Prompts 0/256

- **Seção original:** The hardest tasks are learned, just slowly & Tasks the base model never solves still get learned
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/collinear-unlearnability-rlvr#slow-learning-and-zero-solve-recovery

> **Em linguagem simples:** Tarefas difíceis que parecem modestas no passo 100 muitas vezes ainda estão subindo (+18/256 nos últimos 20 passos) muito depois de as mais fáceis baterem no teto — indicando computação ainda não gasta, não um muro de capacidade. Ainda mais surpreendente, ~20% dos ~1.016 prompts em que o modelo base acertou 0 de 256 ainda cruzam o limiar de 10% durante o treino.

### Teoria Completa e Raciocínio

Inspecionar apenas o checkpoint final esconde o quanto tarefas fáceis e difíceis evoluem em ritmos diferentes durante o treino. Ao avaliar a cada 20 passos e plotar o ganho de cada tarefa em rollouts corretos (de 256) contra sua contagem base de acertos — junto à linha de ganho máximo teórico (`256 - # acertos do modelo base`, com IC 95% ±1,96 EPM no Run A) — a Collinear mostra que tarefas mais fáceis saturam rapidamente perto do ganho máximo possível. Em contraste, nas taxas base baixas, as curvas por checkpoint permanecem bem separadas e seguem subindo ativamente no passo 100, ganhando cerca de +18/256 rollouts corretos apenas nos últimos 20 passos (passos 80 a 100).

Essa inclinação muda como engenheiros devem interpretar ganhos modestos no passo 100 em tarefas muito difíceis: a distância restante até o teto teórico provavelmente reflete computação ainda não gasta, e não um limite provado de aprendibilidade — corroborando diretamente Chakma et al. [7]. Encerrar treinos de RL cedo demais e declarar tarefas de subida lenta como 'parcialmente inaprendizáveis' confunde horizonte de treino com incapacidade do modelo.

A segunda descoberta central desafia frontalmente a filtragem offline padrão por taxa de acerto: prompts em que o modelo base erra 100% das tentativas não estão condenados. Dos cerca de 1.016 problemas do MATH em que a política base marca 0/256, aproximadamente 20% cruzam o limiar de 10% de acerto após 100 passos de GRPO. Filtros padrão de pass-rate removem exatamente esses prompts zero-acerto primeiro sob a premissa de que grupos uniformemente zerados não contribuem e nunca acordarão.

A Collinear registra com rigor duas ressalvas sobre essa recuperação de 20% dos prompts 0/256. Primeiro, observar 0/256 acertos não prova matematicamente taxa real igual a 0% — apenas limita a taxa real abaixo de aproximadamente 1,2% (pequena, mas diferente de zero). Segundo, segue em aberto se esses prompts são resgatados por raros rollouts corretos próprios ou por transferência entre tarefas a partir de atualizações de peso em problemas vizinhos. Citando Agrawal et al. (2026) [8] ('Off-Context GRPO'), onde treinar GRPO padrão apenas em problemas nunca resolvidos gerou pouquíssima melhora, os autores indicam que atualizações vindas de outras tarefas provavelmente ajudam a puxar prompts originalmente insolúveis acima do limiar.

### Princípio e Regra

- **Mantenha Prompts Zero-Base em Pools Mistos e Julgue Tarefas Difíceis Pela Inclinação:** Não exclua permanentemente prompts com 0 acertos na base de pools mistos de GRPO, e nunca declare tarefas difíceis de aprendizado lento como saturadas enquanto a inclinação nos checkpoints finais continuar positiva. *(Atualizações de peso entre tarefas podem elevar ~20% dos prompts 0/256 acima de 10%, e as tarefas mais difíceis continuam subindo (+18/256 nos últimos 20 passos) bem depois que faixas mais fáceis atingem o platô.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Curvas de ganho por tarefa ao longo dos checkpoints (a cada 20 passos, Run A, IC 95% ±1,96 EPM, teto tracejado = 256 - acertos base): tarefas fáceis atingem o ganho máximo cedo, enquanto as mais difíceis seguem subindo no passo 100, ganhando cerca de +18/256 nos últimos 20 passos.
- Nas tarefas mais difíceis, a lacuna abaixo do ganho máximo provavelmente reflete computação ainda não gasta, não um limite provado de aprendibilidade, corroborando Chakma et al. [7].
- Dos cerca de 1.016 problemas que começam em 0/256 na política base, aproximadamente 20% cruzam o limiar de 10% após 100 passos de GRPO.
- Ressalva 1: 0/256 limita a taxa real apenas abaixo de ~1,2% (pequena, mas não nula).
- Ressalva 2: Ainda não está fechado se o resgate vem da própria recompensa ou de tarefas vizinhas; Agrawal et al. [8] (Off-Context GRPO, arXiv:2607.19313, 2026) treinaram GRPO padrão apenas em problemas não resolvidos e viram ganho mínimo, sugerindo que atualizações de outras tarefas impulsionam a recuperação.

**O que inferimos para engenharia:**
- Em vez de deletar estaticamente prompts 0-acerto no Dia 0, currículos com reentrada dinâmica (estacionar prompts 0-acerto no início enquanto vizinhos fáceis/médios movem os pesos e retestá-los nos passos 20/40/60) capturam o despertar de 20% via transferência sem queimar passos iniciais de GPU em grupos todo-zero.
- Ao decidir se vale estender um treino de RL, inspecione a derivada `delta(solve_rate)` especificamente na faixa mais difícil da base — a média global entra em platô cedo porque tarefas fáceis saturam.

*O currículo de reentrada em estágios e a regra de parada na faixa difícil abaixo são criações originais sintetizando os resultados de aprendizado lento e recuperação de 0/256 da Collinear.*

### Exemplo Prático (Exemplo Criado para Ensino): Currículo com Reentrada em Estágios e Regra de Parada por Inclinação na Faixa Difícil

- **Cenário:** Seu pipeline de GRPO hoje descarta todo prompt com 0 acertos na base no Dia 0 e encerra o treino assim que a acurácia global entra em platô, perdendo tanto tarefas 0-acerto que acordariam quanto prompts difíceis de subida lenta.
- **Implementação:** Mantenha prompts 0/256 em um 'pool de ressondagem' diferido que volta a ser amostrado a cada 20 passos de treino misto (ou misturado em fração baixa junto a vizinhos resolvíveis), e decida estender computação pelo delta da faixa difícil em vez da acurácia global.

```text
RLVR CURRICULUM & STOPPING POLICY:
  1. Pool Split at Step 0 (measured at N=256):
     - Active Core   : base solve rate in (0%, 80%]
     - Re-probe Pool : base solve rate == 0/256 (DO NOT DELETE)
  2. Mixed Training & Re-entry:
     - Train Active Core + 10-15% Re-probe Pool so neighbouring weights transfer
     - Every 20 steps, promote any Re-probe task crossing >=2/8 batch hits into Active Core
  3. Compute Extension Gate (check bottom-decile base band separately):
     - Continue RL if hard_band_delta(last_20_steps) >= +5% (e.g., Collinear saw +18/256 ~= +7.0%)
     - Stop only when hard_band_delta plateaus AND grader audit shows no parser bugs
```

- **Resultado:** Captura os ~20% de tarefas 0/256 que despertam por transferência entre tarefas e evita interromper tarefas difíceis de alto valor enquanto ainda sobem com força.

### Como Aplicar Passo a Passo

1. Registre trajetórias de checkpoint a cada 20 passos separadas por faixa de dificuldade base em vez de monitorar apenas a taxa média global do dataset.
2. Plote o ganho por faixa contra o teto teórico (`N - acertos_base`) para enxergar se tarefas fáceis estão mascarando faixas difíceis ainda em ascensão.
3. Substitua a exclusão permanente de prompts 0-base por um pool de ressondagem diferida ou inclusão com baixo peso em pool misto para que atualizações vizinhas os destravem.
4. Nunca treine GRPO padrão exclusivamente em prompts 0-acerto isolados sem vizinhos resolvíveis ou suporte privilegiado (conforme Agrawal et al. [8]).

- **Onde usar:** Treinos RLVR em múltiplos estágios, agendamento de currículos para modelos de raciocínio e decisões de alocação de computação em benchmarks difíceis.
- **Quando evitar:** Orçamentos ultracurtos de ajuste (ex.: <10 passos de RL) em que não há horizonte para transferência entre tarefas ou convergência lenta em tarefas difíceis se pagar.
- **Verificação:** Verifique se seu painel de treino reporta inclinações separadas para as faixas base=0/256, base=(0,10%) e base>=10%, e confirma qual fração das tarefas 0/256 cruzou 10% no checkpoint final.

### Trade-Offs

- **Manter prompts 0/256 no pool misto vs. filtrá-los para maximizar densidade de gradiente por passo?** Manter todos os prompts 0/256 em frequência total gasta rollouts iniciais em grupos de vantagem zero, enquanto descartá-los para sempre joga fora ~20% de tarefas difíceis aprendíveis de fronteira; ressondagem em estágios equilibra eficiência computacional com recall de fronteira.
- **Parar o RL quando a acurácia global estabiliza vs. estender pelos ganhos na cauda difícil?** Estender além da saturação das tarefas fáceis gera ganhos menores na média global por hora de GPU, mas entrega exatamente os avanços em raciocínio difícil (+18/256 nos passos 80–100) que diferenciam modelos de fronteira.

### Erros Comuns e Anti-Padrões

- Excluir permanentemente todos os prompts `0/N` de um dataset de RLVR com base em um filtro inicial de taxa de acerto.
- Assumir que uma curva plana de recompensa média global significa que tarefas difíceis pararam de aprender, sem checar a inclinação da faixa de taxa base baixa.
- Rodar GRPO padrão apenas em um subconjunto puro de 0-acerto e concluir que essas tarefas são intrinsecamente inaprendizáveis quando falta transferência de tarefas vizinhas.

### Conexões no Cérebro

- **[contradicts] ai-engineering** (dataset-engineering): Contesta a poda ingênua por dificuldade de exemplos com zero acerto ao provar que ~20% das tarefas 0/256 passam a ser aprendidas em um pool misto de GRPO.
- **[updates] ai-engineering** (finetuning): Atualiza critérios de parada em fine-tuning por RL ao mostrar que tarefas difíceis seguem subindo (+18/256 nos últimos 20 passos) depois que tarefas mais fáceis atingem o teto.

---

## 4. Densidade de Acertos no Grupo: Por Que >=2/8 Acertos Precoces Preveem Aprendizado

- **Seção original:** Implications for post-training
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/collinear-unlearnability-rlvr#within-group-signal-density

> **Em linguagem simples:** Tarefas travadas não são tarefas que nunca acertam — elas produzem respostas corretas esporádicas durante o treino. O que separa fortemente prompts aprendidos de travados na exata mesma dificuldade inicial é se as respostas corretas se acumulam dentro do mesmo lote logo no início: entre prompts não resolvidos pela base, atingir >=2 de 8 acertos nos primeiros 20 passos leva ao aprendizado 83% das vezes.

### Teoria Completa e Raciocínio

Olhando ao longo de todo o espectro de dificuldade base, o ganho por tarefa forma uma curva característica em formato de montanha: tarefas acima de certo limiar de taxa de acerto sobem rapidamente até o ganho máximo, enquanto abaixo desse limiar o ganho dentro de um número fixo de passos despenca. A Collinear conecta esse padrão diretamente à mecânica do GRPO (em linha com o DAPO [3] e a Filtragem Online de Dificuldade [4]): o sinal de gradiente de política do GRPO depende da variância de recompensa dentro do grupo, que atinge pico perto de 50% de acerto ([3, 6]) e colapsa quando os grupos são esparsos.

Um insight central derruba a explicação mais ingênua de estagnação: tarefas travadas NÃO falham simplesmente porque o modelo jamais consegue gerar uma solução correta. Prompts travados de fato produzem respostas corretas esporádicas durante o treino. O que prevê muito melhor o aprendizado final é se os rollouts corretos chegam a *se acumular dentro do mesmo grupo de treino*. Como tarefas mais fáceis naturalmente atingem >=2/8 acertos com mais frequência, a Collinear remove o confundimento da dificuldade base condicionando dentro de faixas pareadas de dificuldade (com IC de Wilson de 95% entre tarefas no Run A).

Mesmo com dificuldade base estritamente fixa, a densidade precoce de sinal no grupo separa os desfechos com clareza. Especificamente, dividir tarefas conforme o prompt tenha atingido ou não pelo menos 2 de 8 tentativas corretas em um único lote durante os primeiros 20 passos de GRPO revela um salto dramático na fração aprendida em todas as faixas. Entre prompts completamente não resolvidos pela política base (0/256), aqueles cujos grupos alcançaram >=2 de 8 acertos nos primeiros 20 passos terminaram aprendidos em 83% das vezes!

Com disciplina científica exemplar, os autores destacam uma bifurcação causal ainda aberta: grupos precoces mais densos (>=2/8) podem *causar* aprendizado acelerado no GRPO ao fornecer sinal positivo mais forte, OU podem apenas *marcar* prompts em que o aprendizado já estava em curso por transferência de outras tarefas. Testar a causalidade diretamente — fornecendo rollouts corretos extras aos prompts travados (grupos maiores, seeding ou traços corretos off-policy/privilegiados) — é apontado explicitamente como a próxima intervenção decisiva. Enquanto isso, a síntese prática permanece: 35% dos prompts difíceis ficam travados após 100 passos com 95% de concordância entre seeds, avaliação com 32 rollouts reduz a AUC para 0,72 (vs. 0,83 em 256) e 20% dos prompts 0/256 ainda aprendem — portanto, quem treina com GRPO deve medir seus prompts mais difíceis com um 'telescópio maior' (algumas centenas de rollouts) antes de filtrá-los.

### Princípio e Regra

- **Diagnostique Estagnação no GRPO Pela Densidade Positiva no Grupo, Não por Acertos Isolados:** Instrumente o pico por prompt de acertos dentro do mesmo grupo nos passos iniciais do GRPO (ex.: atingir >=2/8 nos passos 1–20), e trate prompts persistentemente esparsos como candidatos a intervenções de amplificação de rollouts em vez de assumir incapacidade total. *(O sinal de dispersão de recompensa do GRPO tem pico perto de 50% e sofre escassez em acertos isolados de 1/8; atingir >=2/8 cedo prevê 83% de aprendizado mesmo em prompts base 0/256, enquanto testar rollouts corretos extras resolve diretamente se a densidade é causal ou apenas diagnóstica.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A melhora observada forma uma curva em formato de montanha consistente com a dependência do GRPO na variação de recompensa dentro do grupo [3][4], que tem pico perto de 50% de taxa de acerto [3][6].
- Tarefas travadas DE FATO produzem respostas corretas ocasionais durante o treino; estagnação não é simplesmente incapacidade de jamais gerar uma resposta certa.
- Controlando pela dificuldade base (faixas pareadas, Run A, IC de Wilson 95%), atingir >=2 de 8 acertos em um lote nos primeiros 20 passos prevê fortemente o aprendizado final.
- Entre prompts não resolvidos pelo modelo base (0/256), aqueles que atingiram >=2 de 8 acertos em um lote nos primeiros 20 passos foram aprendidos 83% das vezes.
- Ressalva causal: grupos mais densos podem apenas marcar aprendizado já em andamento; fornecer rollouts corretos extras para prompts travados é explicitamente a próxima intervenção a testar.
- Chamada prática: 32 rollouts derrubam a AUC da dificuldade base para 0,72 vs. 0,83 em 256; remeça os prompts mais difíceis com algumas centenas de rollouts ('um telescópio maior') antes de filtrá-los no GRPO.

**O que inferimos para engenharia:**
- Dimensionamento adaptativo de grupos — alocar grupos maiores (ex.: G=32 ou G=64) seletivamente para prompts difíceis que acertam 1/8 mas raramente chegam a >=2/8, ou injetar dicas/demonstrações verificadas off-policy — é uma intervenção concreta e testável motivada diretamente por esse limiar de densidade.
- Como atingir >=2/8 cedo prevê fortemente o aprendizado final já em 20 passos, monitores de pós-treinamento podem sinalizar prompts persistentemente esparsos logo no começo de um treino longo em vez de esperar o passo 100.

*O rastreador de densidade de grupo nos passos iniciais do GRPO e o desenho de intervenção causal A/B abaixo são blueprints originais baseados na descoberta de >=2/8 e na ressalva causal da Collinear.*

### Exemplo Prático (Exemplo Criado para Ensino): Telemetria de Densidade Precoce de Grupo no GRPO e Experimento Causal de Injeção de Rollouts

- **Cenário:** Após o passo 20 do GRPO, você tem centenas de prompts difíceis que acertam ocasionalmente 1/8 mas nunca acumulam >=2/8 em um lote, e quer testar se um sinal positivo mais denso realmente os resgata.
- **Implementação:** Registre `peak_correct_in_group_by_step_20` por prompt, audite primeiro a correção do parser e depois divida prompts difíceis persistentemente esparsos (`peak < 2`) aleatoriamente entre Controle (G=8 padrão) e Tratamento (G=32 adaptativo ou injeção de 1–2 rollouts positivos verificados off-policy no grupo) para testar causalidade de forma limpa.

```text
# Track per-prompt peak positive density in steps 1..20
from collections import defaultdict

peak_hits = defaultdict(int)
def log_grpo_batch(step, prompt_ids, group_rewards):
    if step <= 20:
        for pid, rewards in zip(prompt_ids, group_rewards):
            peak_hits[pid] = max(peak_hits[pid], sum(1 for r in rewards if r > 0))

# Step-20 Triage (within matched base-difficulty bands):
#   peak_hits >= 2  -> High-confidence learners (~83% on 0/256) -> keep standard G=8
#   peak_hits <= 1  -> Audit reward parser first -> A/B test rollout amplification
#                      (Control: G=8 vs Treatment: G=32 or seeded positive rollouts)
```

- **Resultado:** Transforma uma correlação observacional (>=2/8 -> 83% aprendidos) em um monitor precoce e em um experimento causal randomizado limpo, sem desperdiçar grupos ampliados nos prompts que já estão aprendendo.

### Como Aplicar Passo a Passo

1. Registre a contagem de acertos dentro do grupo (`k` de `G`) por prompt em cada passo do GRPO em vez de agregar apenas a recompensa média do lote.
2. No passo 20 (ou ~20% do horizonte do treino), estratifique prompts difíceis por dificuldade base e sinalize aqueles que nunca atingiram `>=2/G` rollouts positivos no mesmo grupo.
3. Execute sempre uma auditoria do parser de recompensa nos prompts sinalizados antes de intervir para evitar que bugs de formato se passem por tarefas de sinal esparso.
4. Teste intervenções de amplificação de rollouts (`G` maior, seeding via SFT/off-policy ou dicas privilegiadas) em split A/B randomizado nos prompts esparsos restantes para separar causalidade de correlação.

- **Onde usar:** Pipelines de treino GRPO / DAPO / RLVR diagnosticando por que tarefas difíceis estagnam ou projetando amostragem adaptativa e esquemas de injeção de rollouts off-policy.
- **Quando evitar:** Supervised fine-tuning (SFT) ou algoritmos de RL sem comparação em grupo (ex.: PPO com crítico de valor treinado) nos quais o sinal de gradiente não some apenas por recompensas uniformes no grupo.
- **Verificação:** Confirme que sua telemetria de RLVR rastreia `peak_correct_in_group` por prompt até o passo 20 e reporta taxas de aprendizado vs. estagnação condicionadas em faixas pareadas de dificuldade base com ICs de Wilson.

### Trade-Offs

- **Aumentar o tamanho do grupo GRPO globalmente vs. seletivamente para prompts difíceis esparsos?** Aumentar G globalmente (ex.: 8 -> 32) quadruplica o custo de rollouts em tarefas fáceis que já aprendem rápido; amplificação seletiva concentra amostras extras apenas nos prompts difíceis abaixo do limiar de >=2/8.
- **Agir imediatamente sobre a correlação >=2/8 vs. rodar primeiro uma intervenção causal randomizada?** Tratar correlação como causalidade arrisca construir infraestrutura complexa de injeção de rollouts se >=2/8 apenas marcar prompts já impulsionados por transferência; um pequeno teste A/B randomizado resolve a causalidade com baixo custo.

### Erros Comuns e Anti-Padrões

- Assumir que prompts travados 'nunca acertam' sem verificar os logs por passo atrás de acertos isolados de 1/8.
- Afirmar que a densidade precoce no grupo (>=2/8) causa aprendizado sem executar um teste intervencional contra um grupo de controle.
- Usar estimativas de dificuldade com 32 rollouts (AUC 0,72) para podas rígidas quando 256 rollouts revelam uma estrutura muito mais nítida (AUC 0,83).

### Conexões no Cérebro

- **[updates] ai-engineering** (finetuning): Refina a mecânica de otimização em pós-treinamento por RL conectando o pico de variância em 50% do GRPO ao preditor empírico precoce de densidade >=2/8 no grupo.

---

## 5. Artefatos do Parser de Recompensa vs. Inaprendizabilidade Persistente Real

- **Seção original:** Appendix A. Some stuck prompts are grader artifacts
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/collinear-unlearnability-rlvr#grader-artifacts-and-verifier-auditing

> **Em linguagem simples:** Auditar as saídas do modelo contra o parser de recompensa do treino revela que ~10% de todas as tarefas travadas (190 de 1.904) na verdade estavam sendo resolvidas corretamente pelo Qwen2.5-0.5B o tempo todo — apenas reprovadas por diferenças de formato como `\boxed{100}` vs. `100\%` ou espaçamento de matrizes. Mesmo removendo esses bugs, a concordância entre seeds segue em 91%–96%, provando que a inaprendizabilidade real também existe.

### Teoria Completa e Raciocínio

Em RLVR, um verificador programático define a verdade de referência — portanto, qualquer descompasso entre notações válidas do modelo e regras rígidas do parser se disfarça de falha do modelo. A Collinear inspecionou saídas brutas do `Qwen2.5-0.5B`, gabaritos do MATH e o parser de recompensa do treino, encontrando rejeições recorrentes concretas de formato (documentadas na tabela inspecionada do Apêndice A): (1) quando o gabarito é `100\%` e o modelo escreve `\boxed{100}`, o parser do treino interpreta o gabarito como a fração `1.0` e a resposta do modelo como o inteiro `100`, marcando como errada; (2) quando o gabarito é uma matriz LaTeX como `\begin{pmatrix} -1 & 0 \\ 0 & -1 \end{pmatrix}` e o modelo escreve exatamente a mesma matriz com delimitadores ou espaçamento diferentes, o parser exige correspondência exata de string e marca como errada.

Reavaliar todas as saídas do checkpoint final com um parser leniente mostra por que médias globais escondem facilmente bugs graves no verificador: em todo o dataset de 8.139 tarefas, 97,6% dos prompts mantêm o mesmo rótulo — uma mudança global aparentemente pequena de 2,4%. Porém, essas inversões se concentram de forma esmagadora no balde de tarefas travadas: 190 prompts que pareciam travados sob o parser de treino (cerca de 10% dos 1.904 prompts travados) eram puros artefatos de formato que o modelo estava acertando o tempo todo! Em um caso extremo, um único prompt saltou de 0% no parser de treino para 87% no parser leniente.

O Apêndice A também flagra uma armadilha metodológica sutil capaz de enganar checagens ingênuas de reprodutibilidade: como o parser rígido avaliou as respostas *durante* o treino de RL além da avaliação, os prompts com artefato receberam pouca ou nenhuma recompensa durante todo o treino e, por isso, repetiram-se *perfeitamente* entre seeds. Sem auditar o avaliador, reprodutibilidade perfeita entre seeds pode ser lida erroneamente como prova de limite profundo de representação do modelo quando parte dela é viés determinístico do parser.

Para testar se bugs do parser explicavam toda a inaprendizabilidade, a Collinear refez a análise entre seeds usando o parser leniente. O fenômeno central sobreviveu intacto: dentro de faixas estreitas de dificuldade, as duas execuções independentes ainda concordaram de 91% a 96% das vezes (contra 55% a 79% em um cenário de cara ou coroa), e a parcela da dispersão atribuível ao prompt permaneceu em cerca de 96% — mantendo-se igual mesmo ao remover tarefas não resolvidas pela política base. A lição dupla para engenheiros é direta: sempre audite tarefas travadas contra artefatos do avaliador primeiro (eles inflam a estagnação em ~10% e envenenam a recompensa no treino), mas espere que um núcleo grande e reprodutível de tarefas genuinamente travadas permaneça.

### Princípio e Regra

- **Faça Auditoria Diferencial de Verificador Leniente vs. Rígido Antes de Culpar o Modelo:** Reavalie os rollouts do balde de tarefas travadas com um parser leniente/semântico independente (e inspecione as maiores divergências) antes de alterar currículo ou modelo, pois bugs determinísticos de parser se concentram nos travados e simulam 100% de reprodutibilidade entre seeds. *(Uma discrepância de apenas 2,4% no dataset inteiro escondia 190 prompts falsamente travados (~10% de 1.904) e zerou sua recompensa de RL em todas as seeds; auditar recupera acurácia de graça e isola a inaprendizabilidade verdadeira.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Exemplos inspecionados da tabela do Apêndice A: (1) Gabarito `100\%` vs. modelo `\boxed{100}` -> parser de treino lê gabarito como fração 1.0 e saída do modelo como inteiro 100 (marca incorreto); (2) Gabarito `\begin{pmatrix} -1 & 0 \\ 0 & -1 \end{pmatrix}` vs. mesma matriz com delimitadores/espaçamento diferentes -> exigência de string exata marca incorreto.
- Reavaliação do checkpoint final com parser leniente mantém 97,6% de todos os prompts inalterados, mas inverte 190 prompts (~10% dos 1.904 travados) que eram artefatos de formato acertados o tempo todo.
- Um exemplo salta de 0% no parser de treino para 87% no parser leniente.
- Como o parser rígido também rodou durante o treino de RL, artefatos de formato recebem pouca/nenhuma recompensa e se repetem perfeitamente entre seeds.
- Refazendo a análise entre seeds no parser leniente: em faixas estreitas de dificuldade, as execuções ainda concordam 91% a 96% das vezes (vs. 55% a 79% em cara ou coroa), a parcela de dispersão do prompt segue em ~96% e excluir prompts não resolvidos pela base mantém o mesmo resultado.

**O que inferimos para engenharia:**
- Exatamente o mesmo modo de falha por artefato de verificador se generaliza além de matemática para RLVR de código (espaços, tolerância de float, ordem de chaves JSON em testes) e RLVR de SQL/ferramentas (consultas equivalentes reprovadas por diffs rígidos de string ou AST).
- Corrigir bugs do parser ANTES do treino (por auditoria diferencial pré-treino em rollouts da política base) é estritamente superior à reavaliação pós-treino, pois a reavaliação corrige apenas a métrica enquanto deixa a política de RL sem recompensa durante o treino.

*O harness de auditoria diferencial entre parser rígido e leniente abaixo é um script original modelado diretamente na metodologia do Apêndice A.*

### Exemplo Prático (Exemplo Criado para Ensino): Auditor Diferencial de Parser de Recompensa Pré-Treino e Pós-Checkpoint

- **Cenário:** Antes de escalar um treino GRPO de matemática/código — e novamente no balde de tarefas travadas após o passo 100 — você quer capturar falsos negativos de formato como `100\%` vs. `\boxed{100}` ou diferenças de delimitadores/espaçamento antes que envenenem silenciosamente as recompensas.
- **Implementação:** Rode tanto o parser de produção do treino quanto um verificador leniente/simbólico independente (ex.: equivalência SymPy + normalizador de porcentagem + parser canônico de matrizes) nos 256 rollouts de cada prompt travado, ordenando prompts por `lenient_rate - strict_rate` para inspeção humana.

```text
def audit_stuck_bucket(tasks, strict_grader, lenient_grader, delta_alert=0.10):
    flagged = []
    for t in tasks:
        s_rate = sum(strict_grader(r, t.gold) for r in t.rollouts) / len(t.rollouts)
        l_rate = sum(lenient_grader(r, t.gold) for r in t.rollouts) / len(t.rollouts)
        if s_rate < 0.10 and (l_rate - s_rate) >= delta_alert:
            flagged.append((l_rate - s_rate, t.id, t.gold, s_rate, l_rate))
    flagged.sort(reverse=True)
    # Inspect top flips (e.g., 0% strict -> 87% lenient on '100\%' vs '\boxed{100}')
    # Patch training parser BEFORE next RL run; rerun cross-seed check on cleaned set
    return flagged
```

- **Resultado:** Expõe imediatamente os ~10% de prompts falsamente travados, impede que bugs determinísticos do parser matem a recompensa do GRPO em todas as seeds e valida se a estagnação restante é realmente do modelo.

### Como Aplicar Passo a Passo

1. Construa um avaliador secundário leniente/simbólico de equivalência (ex.: normalização de porcentagem com unidade, comparação canônica de AST de matrizes/LaTeX ou checagem assistida por LLM nas divergências).
2. Execute uma auditoria diferencial rígido vs. leniente na amostra de 256 rollouts da política base ANTES de iniciar o RL para corrigir bugs de parser antes que envenenem as recompensas.
3. Após o treino de RL, inspecione especificamente o balde travado (`strict_rate < 10%`) ordenado por `lenient_rate - strict_rate` em vez de confiar em uma divergência global baixa (2,4% no geral podem ser 10% das travadas!).
4. Recalcule a concordância entre seeds dentro de faixas estreitas de dificuldade sob o avaliador corrigido para confirmar que a inaprendizabilidade real por tarefa persiste.

- **Onde usar:** Todo pipeline de treino RLVR (matemática, código, extração estruturada, SQL, raciocínio simbólico) que utilize funções de recompensa programáticas.
- **Quando evitar:** Não substitua o parser de treino por um avaliador permissivo demais que introduza falsos positivos (reward hacking); sempre valide manualmente as maiores inversões para garantir que a equivalência leniente seja matematicamente correta.
- **Verificação:** Verifique se o parser rígido de treino concorda com o parser simbólico leniente em >=99% dos rollouts amostrados do balde travado (com 0% de falsos positivos em testes adversariais de formato) antes de disparar RL com múltiplas seeds.

### Trade-Offs

- **Parser rígido de string exata vs. parser simbólico/leniente durante o RL?** Parsers rígidos são rápidos e resistentes a reward hacking trivial, mas zeram silenciosamente ~10% das tarefas difíceis (como `100\%` vs `\boxed{100}`); parsers simbólicos canônicos adicionam leve custo de CPU e exigem testes contra reward hacking, mas liberam sinal real de aprendizado.
- **Reavaliação leniente pós-treino vs. corrigir o parser de treino e retreinar?** A reavaliação pós-treino diagnostica contaminação na avaliação com baixo custo sem retreinar em GPU, mas apenas corrigir o parser online de treino restaura atualizações reais de gradiente para os prompts afetados.

### Erros Comuns e Anti-Padrões

- Confiar em 97,6% de concordância global do parser sem checar se os 2,4% de erros se concentram no subconjunto travado/mais difícil.
- Citar alta reprodutibilidade entre seeds de prompts travados como prova de incapacidade do modelo antes de descartar bugs determinísticos do parser que se repetem identicamente entre seeds.

### Conexões no Cérebro

- **[confirms] ai-engineering** (evaluate-ai-systems): Confirma o Cap. 4 de AIE: falhas silenciosas no avaliador/verificador distorcem tanto notas de benchmark quanto otimização por RL se não forem auditadas com checagens diferenciais.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirma a Paranoia Pragmática: nunca confie cegamente no seu harness de medição — valide invariantes tanto nas saídas do modelo quanto no próprio avaliador.

---

## Diagramas e Modelos Visuais

### Figures 2 & 3 (Binomial Resolution & Bimodal Post-RL Split) — Como a Resolução de 256 Rollouts Elimina Falsos Zeros e Expõe a Divisão Bimodal

- **O que mostra:** Compara a distribuição amostral de uma tarefa com 10% de taxa real de acerto em n=8 vs. n=256 rollouts, e mostra como a medição em alta resolução separa claramente as tarefas difíceis (<10% na base) após 100 passos de GRPO em 65% aprendidas (subindo até 100%) vs. 35% persistentemente travadas.
- **Como ler:** Leia de cima para baixo: a Parte A contrasta o corte ruidoso de n=8 (onde <10% significa apenas 0/8 e 43% das tarefas de 10% real parecem mortas) contra o corte nítido de n=256 (25–26/256, taxa de falso zero de 1e-12); a Parte B mostra o destino bimodal pós-GRPO das tarefas difíceis e sua concordância de 94,9% entre seeds.
- **Insight central:** A inaprendizabilidade não é uma ilusão de N baixo: reduzir o erro de falso zero de 0,43 para 1e-12 deixa ainda mais nítida — em vez de apagar — a parede bimodal entre 65% aprendidas e 35% travadas.

```text
PART A: MEASURING A TASK WITH TRUE SOLVE RATE p = 10%
  n = 8 rollouts  : [#### 43% observe 0/8 ####][ 38% (1/8=12.5%) ][ 19% (>=2/8) ]
                     ^-- ONLY 0/8 falls <10% (massive false-zero distortion; AUC=0.60)

  n = 256 rollouts: [.|......#### Peak around 25-26/256 ####......]
                     ^-- P(0/256) = 1e-12 | sharp 10% cutoff (25 vs 26) | AUC=0.83

PART B: POST-GRPO FATE OF DIFFICULT TASKS (Base <10%, 100 steps, 256-rollout eval)
  Count
    |  [STUCK: 35%]                                     [LEARNED: 65%]
    |  ########                                              .  . ####
    |  ########                                       .  .  ##########
    |  ########  |                                .  #################
    +------------+-----------------------------------------------------> Step-100 Solve Rate
    0%          10%                                                  100%
       (94.9% cross-seed agreement; ~10% of stuck = parser artifacts)
```

### Figures 6, 7 & Appendix A Synthesis (Trajectory, Density & Verifier Triage) — Funil Diagnóstico de Tarefas Difíceis em RLVR: Transferência, Sinal >=2/8, Subida Lenta e Auditoria de Grader

- **O que mostra:** Mapeia como tarefas difíceis e 0/256 na base fluem ao longo de 100 passos de GRPO em pool misto para tarefas aprendidas (via densidade precoce >=2/8 no lote ou subida lenta contínua) vs. travadas, e como a auditoria com parser leniente separa ~10% de artefatos de formato dos prompts genuinamente travados.
- **Como ler:** Siga da esquerda para a direita a partir do pool base 0/256 e <10% passando pela telemetria precoce de densidade no passo 20 (`>=2/8` acertos -> 83% aprendidas nas não resolvidas), acompanhamento de subida lenta nos passos 80->100 (`+18/256`) e auditoria final do parser no balde travado (190/1.904 artefatos vs. núcleo persistente com 91%–96% entre seeds).
- **Insight central:** Quatro mecanismos distintos se escondem sob um 'prompt difícil': despertar por transferência (20% dos 0/256), densidade precoce no grupo (>=2/8 -> 83%), computação insuficiente (+18/256 na reta final) e bugs de parser rígido (~10% dos travados).

```text
HARD / 0-SOLVE POOL (measured at N=256; ~1,016 at 0/256)
   |
   +--> [Step 1..20 GRPO Telemetry: Peak Correct in 8-Sample Batch]
   |       |
   |       +--> Hits >=2/8 early ---> 83% LEARNED (even among 0/256 base!)
   |       |                          (20% of all 0/256 cross >10%; aided by transfer)
   |       |
   |       +--> Stays 0/8 or isolated 1/8 ---> Sparse GRPO variance
   |
   +--> [Step 80..100 Slope Check on Learned Hard Band]
   |       +--> Still climbing ~+18/256 in last 20 steps -> UNSPENT COMPUTE
   |
   +--> [Step 100 Stuck Bucket: 1,904 tasks (<10% strict)]
           |
           +--> Lenient Parser Audit (~10% / 190 tasks): FORMAT BUGS
           |    e.g. '100\%' vs '\boxed{100}' (0% -> 87%), matrix delimiters
           |
           +--> True Persistent Stuck Core (~90%): 91%-96% cross-seed agreement
                -> Next causal test: inject extra correct rollouts
```

## Regimes de Medição e Filtragem em RLVR: n=8 vs. n=32 vs. n=256 + Auditoria de Verificador

| Dimensão | n = 8 (Tamanho do Grupo de Treino) | n = 32 (Avaliação Grossa) | n = 256 + Auditoria Leniente (Collinear) |
| --- | --- | --- | --- |
| Granularidade no limiar de 10% | Colapsa apenas em 0/8 (1/8 = 12,5%) | Grosseira (<=3/32 vs. >=4/32) | Corte preciso entre 25 e 26 de 256 |
| Taxa de falso zero com p = 10% real | 43% (0,43) lidos como 0-acerto | ~3,4% ainda lidos como 0-acerto | 1e-12 (praticamente zero falsos zeros) |
| ROC AUC da dificuldade base (aprendida vs. travada) | 0,60 (fortemente borrada) | 0,72 (ainda perde ~0,11 de AUC) | 0,83 (estável entre seeds e limiares tau) |
| Risco de filtrar tarefas 0-acerto | Extremo: descarta quase metade das tarefas 10% reais + 20% das 0-acerto que acordam | Alto: descarta ~20% das tarefas 0-acerto que aprendem no pool misto | Controlado: limita taxa real <~1,2% e retém 0/256 para transferência/ressondagem |
| Visibilidade sobre artefatos do parser | Invisível; repete entre seeds como 'inaprendizável' | Invisível sem checagem diferencial de avaliador | Expõe 190/1.904 (~10%) bugs de formato e confirma 91%–96% de estagnação real entre seeds |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#evaluation-methodology** (2026-10-27): Demonstra em out/2026 que orçamentos baixos de avaliação corrompem fortemente a estratificação de dificuldade em RLVR (n=8 gera 43% de falsos zeros com p=10% real e ROC AUC 0,60; n=32 chega a 0,72; n=256 atinge 0,83 com 1e-12 falsos zeros), e prova que o orçamento N importa muito mais para medir a dificuldade base inicial do que o desfecho final pós-treino.
- **[UPDATES] ai-engineering#finetuning** (2026-10-27): Atualiza orientações de pós-treinamento por RL com evidência em alta resolução de GRPO: 35% das tarefas difíceis (<10% na base) ficam travadas de forma persistente (94,9% de concordância entre seeds), tarefas difíceis que aprendem seguem subindo no passo 100 (+18/256 nos últimos 20 passos) e densidade precoce no grupo (>=2/8 nos passos 1–20) prevê 83% de aprendizado mesmo em prompts base 0/256.
- **[CONTRADICTS] ai-engineering#dataset-engineering** (2026-10-27): Contradiz a filtragem offline agressiva por taxa de acerto que descarta imediatamente prompts com zero acerto: ~20% dos ~1.016 prompts do MATH em 0/256 cruzam o limiar de 10% durante GRPO em pool misto (provavelmente ajudados por atualizações de peso entre tarefas), e ~10% das tarefas aparentemente travadas (190/1.904) são bugs de formato do parser e não dados ruins.
- **[CONFIRMS] ai-engineering#evaluate-ai-systems** (2026-10-27): Confirma que a confiabilidade do verificador/avaliador envenena diretamente tanto sinais de treino quanto conclusões de avaliação: parsing rígido de formato (`100\%` vs. `\boxed{100}`, espaçamento de matrizes) classificou erroneamente 190 prompts travados (um saltando de 0% para 87% sob parser leniente) parecendo 100% reprodutível entre seeds até ser auditado separadamente.
