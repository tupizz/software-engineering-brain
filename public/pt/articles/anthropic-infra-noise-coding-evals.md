# ART-13 · Quantificando o ruído de infraestrutura em evals agênticos de código

> Por que apenas a política de aplicação de recursos em contêineres desloca as pontuações do Terminal-Bench 2.0 em até 6 pontos percentuais (p < 0,01) — e por que lideranças não documentadas abaixo de 3 pontos merecem ceticismo.

- **Autor / Organização:** Gian Segato · Anthropic
- **Publicado em:** 2026-02-05
- **Trilha:** IA Aplicada e Experimentação
- **Fonte Original:** https://www.anthropic.com/research/infrastructure-noise
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-infra-noise-coding-evals
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 10/13 extracted (3 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Times de engenharia e laboratórios de IA de fronteira cada vez mais decidem qual modelo colocar em produção com base em diferenças de 1 a 3 pontos percentuais em leaderboards de código agêntico (como SWE-bench e Terminal-Bench), presumindo que esses números medem capacidade pura do modelo. Na prática, a aplicação de limites de recursos em contêineres, mortes por OOM em picos transitórios e confundidores do ambiente de execução podem deslocar a pontuação em até 6 pontos percentuais — mais do que a margem que separa os modelos no topo.
- **Público-alvo:** Engenheiros de avaliação de IA, mantenedores de benchmarks, times de plataforma ML/Kubernetes que operam evals de código em contêineres e líderes de engenharia que interpretam leaderboards públicos de LLMs para escolher modelos.
- **Argumento central:** Avaliações agênticas de código são testes de sistema ponta a ponta, não provas estáticas passivas: o ambiente de execução faz parte do processo de resolução do problema, de modo que dois agentes com orçamentos de recursos ou regras de aplicação diferentes não estão fazendo o mesmo teste. A folga de recursos exibe dois regimes distintos — até ~3× a especificação por tarefa ela elimina erros espúrios de OOM na infraestrutura sem deixar a tarefa mais fácil, enquanto acima de 3× infla as notas ao viabilizar estratégias pesadas de força bruta — exigindo que benchmarks especifiquem separadamente a alocação garantida e um teto rígido calibrado empiricamente, e que avaliadores tratem a configuração de recursos como variável experimental de primeira classe.
- **Progressão:** O artigo evolui do diagnóstico de uma discrepância entre o cluster GKE e o leaderboard oficial (até 6% de falhas de pod sob aplicação rígida 1× piso=teto), para uma varredura controlada em seis configurações de folga no Terminal-Bench 2.0 (de 1× até sem limite) que revela o ponto de inflexão em ~3× entre estabilidade e inflação, passando pela análise de validade de construto (`bn-fit-modify`) e replicação cruzada no SWE-bench (+1,54 pp com 5× RAM), pelos demais confundidores ponta a ponta (limites de tempo, saúde do cluster, banda de saída e latência de API por horário), encerrando com uma receita concreta de calibração em dois parâmetros e um limiar de ceticismo de <3 pontos percentuais para quem consome leaderboards.

### Como Explicar para Humanos

Pense em um eval agêntico de código como uma prova prática em oficina, não um questionário de múltipla escolha no papel. Se um candidato trabalha numa bancada minúscula onde abrir uma caixa de ferramentas pesada derruba o disjuntor (OOM rígido em 1×), e outro ganha um galpão industrial ilimitado (sem teto), eles não fizeram a mesma prova. Dê a todos uma margem razoável no disjuntor (como 3× no Terminal-Bench 2.0) para que oscilações de energia parem de arruinar tentativas, sem transformar a sala em um galpão ilimitado que premia força bruta — e nunca confie em uma vantagem de 2 pontos no leaderboard sem confirmar que ambos rodaram na mesma bancada.

### Como Operacionalizar em LLMs

Aplique este artigo sempre que projetar, auditar ou interpretar avaliações agênticas de código: nunca fixe `requests == limits` no Kubernetes em 1× da especificação por tarefa; especifique separadamente alocação garantida (piso) e limite rígido de término (teto) por tarefa; execute uma varredura empírica de folga (`1x`..`Uncapped`) para encontrar o ponto de inflexão onde os erros de infra caem fortemente enquanto o ganho de pontuação permanece dentro do ruído estatístico; registre e versione especificações de recursos, semântica de aplicação, timeouts, concorrência e janelas em múltiplos horários/dias junto com formato de prompt e temperatura; e sinalize qualquer diferença não documentada abaixo de 3 pontos percentuais em leaderboards como indistinguível de ruído de infraestrutura.

## Princípios Centrais

- **O Ambiente de Execução Faz Parte do Teste Agêntico:** Diferentemente de benchmarks estáticos que pontuam a saída diretamente, evals agênticos de código transformam CPU, RAM, timeouts e semântica de aplicação em variáveis ativas da resolução; orçamentos distintos significam provas distintas.
- **Separe Alocação Garantida do Teto Rígido de Término:** Fixar a alocação garantida do contêiner igual ao limite rígido de término deixa margem zero para picos transitórios, transformando flutuações inofensivas de memória em falhas espúrias de OOM na infraestrutura.
- **Calibre Faixas de Folga Empiricamente Dentro do Ruído Estatístico:** Escolha um multiplicador de teto acima do piso por tarefa que elimine a maioria das quedas transitórias de infra mantendo o ganho de pontuação entre piso e teto dentro do ruído — neutralizando o ruído sem inflar a nota de capacidade.
- **Trate a Configuração de Infraestrutura como Variável Experimental de Primeira Classe:** Documente, controle e publique especificações de contêiner, regras de aplicação, concorrência, limites de tempo e janelas em múltiplos dias com o mesmo rigor aplicado ao formato do prompt e à temperatura de amostragem.
- **Confundidores de Infraestrutura se Somam Acima da Incerteza Binomial:** Intervalos de confiança binomiais ingênuos (1–2 pp) capturam apenas variância amostral; a variância de infraestrutura não padronizada se soma acima deles, tornando vantagens não documentadas abaixo de 3 pontos percentuais pouco confiáveis.

---

## 1. Por Que a Aplicação de Recursos no Runtime Quebra as Premissas de Benchmarks Estáticos

- **Seção original:** Introduction & How we got here (Enforcement Semantics)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-infra-noise-coding-evals#runtime-enforcement-and-oom-spikes

> **Em linguagem simples:** Em benchmarks estáticos, o ambiente nunca afeta a pontuação. Em evals agênticos de código, o contêiner faz parte da prova — e configurar `requests` do Kubernetes iguais ao limite rígido faz picos transitórios de memória derrubarem pods por OOM em até 6% das tarefas, gerando grandes divergências frente a sandboxes mais lenientes.

### Teoria Completa e Raciocínio

Benchmarks de código de fronteira como SWE-bench e Terminal-Bench orientam cada vez mais decisões críticas de implantação de modelos, mesmo quando as primeiras posições nos leaderboards são separadas por poucos pontos percentuais. Essa confiança herda silenciosamente uma premissa de avaliações estáticas — nas quais o modelo produz uma resposta de texto pontuada offline sem qualquer interação com um ambiente de execução.

Evals agênticos de código rompem essa premissa por completo. Os modelos operam dentro de um ambiente vivo onde escrevem programas, instalam dependências, rodam suítes de testes, disparam compiladores e iteram ao longo de vários turnos. Como cada passo interage com escalonamento de CPU, limites de memória e timeouts, o runtime deixa de ser um contêiner passivo e se torna parte integrante da resolução do problema: dois agentes com orçamentos de recursos e limites de tempo diferentes literalmente não estão fazendo o mesmo teste.

Mesmo quando autores de benchmarks tentam padronizar o ambiente — como o Terminal-Bench 2.0 faz ao especificar CPU e RAM recomendadas por tarefa — especificar um número não equivale a aplicá-lo da mesma forma entre infraestruturas. Ao calibrar o Terminal-Bench 2.0 em um cluster Google Kubernetes Engine (GKE), a Anthropic percebeu que suas pontuações não batiam com o leaderboard oficial e que as taxas de erro de infraestrutura estavam surpreendentemente altas: até 6% das tarefas falhavam por erros de pod em sua maioria não relacionados à capacidade do modelo.

A investigação da causa raiz apontou diretamente para a semântica de aplicação de recursos em runtimes de contêineres. Esses runtimes controlam recursos por meio de dois parâmetros separados: uma alocação garantida reservada antecipadamente (o piso) e um limite rígido no qual o contêiner é morto (o teto). A configuração GKE da Anthropic fixava ambos no mesmo valor exato da tarefa, deixando folga zero para picos transitórios — assim, uma oscilação momentânea de memória disparava OOM kill em contêineres que teriam seguido adiante. Já o leaderboard oficial do Terminal-Bench usava um provedor de sandboxing diferente, mais leniente, que permitia sobrealocação temporária sem encerrar o contêiner para favorecer a estabilidade da infraestrutura.

### Princípio e Regra

- **A Semântica de Aplicação Define o Ambiente Efetivo de Teste:** Nunca iguale uma recomendação publicada de CPU/RAM por tarefa a uma aplicação idêntica entre runtimes; audite tanto a reserva garantida quanto o comportamento do teto rígido sempre que reproduzir um benchmark agêntico. *(Igualar o piso ao teto rígido elimina a tolerância a picos e injeta até ~6% de falhas espúrias de pod que divergem fortemente de sandboxes lenientes com tolerância a rajadas.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Benchmarks agênticos como SWE-bench e Terminal-Bench frequentemente têm o topo do leaderboard separado por poucos pontos percentuais, mas apenas a configuração de infraestrutura gerou uma diferença de 6 pontos percentuais (p < 0,01) no Terminal-Bench 2.0.
- Benchmarks estáticos pontuam a saída diretamente sem efeito do runtime, enquanto evals agênticos tornam o runtime parte integrante da resolução ('Dois agentes com orçamentos de recursos e limites de tempo diferentes não estão fazendo o mesmo teste').
- O Terminal-Bench 2.0 especifica CPU e RAM recomendadas por tarefa, mas especificar recursos não é o mesmo que aplicá-los de forma consistente.
- Rodar Terminal-Bench 2.0 no Google Kubernetes Engine (GKE) usando a especificação da tarefa como piso e teto rígido causou até 6% de erros de pod não ligados à capacidade do modelo, sem folga para picos transitórios; o leaderboard oficial usa um provedor de sandboxing mais leniente que permite sobrealocação temporária sem encerrar contêineres.

**O que inferimos para engenharia:**
- Em termos de Kubernetes, configurar `resources.requests == resources.limits` coloca pods na classe de QoS `Guaranteed` — ótima para empacotamento previsível em clusters multi-tenant de produção, mas frágil para cargas com rajadas de compiladores e instaladores de pacotes em evals agênticos.
- Sempre que uma reprodução interna de um benchmark agêntico público divergir do leaderboard oficial, inspecionar códigos de saída de pods (especialmente exit code 137 / `OOMKilled` e pressão de memória em cgroups) deve vir antes de suspeitar de regressões no prompt ou bugs no modelo.

*O diff de manifesto Kubernetes e o comando de triagem de exit codes abaixo são criações originais ilustrando a armadilha do modo estrito `Guaranteed` (piso = teto em 1×) documentada pela Anthropic no GKE.*

### Exemplo Prático (Exemplo Criado para Ensino): Diagnosticando OOM Kills no Modo Estrito 1× do Kubernetes vs. Pods Burstable de Eval

- **Cenário:** Seu time de plataforma implanta o Terminal-Bench 2.0 no GKE mapeando o `memory_mb` de cada tarefa diretamente para `requests.memory` e `limits.memory`, e imediatamente vê 5–6% de encerramentos inexplicados de pods e notas abaixo do leaderboard oficial.
- **Implementação:** Separe a telemetria de falhas de contêiner (OOMKilled / Evicted / ContainerStatusUnknown) das falhas lógicas da tarefa, e desaclope `requests` (piso garantido) de `limits` (teto rígido de término) no Kubernetes para que rajadas transitórias não disparem SIGKILL imediato.

```text
# FRAGILE: Strict 1x Guaranteed QoS (zero headroom -> transient spike = SIGKILL 137)
resources:
  requests:
    cpu: "2"
    memory: "2Gi"
  limits:
    cpu: "2"
    memory: "2Gi"   # <-- Floor == hard ceiling; causes ~5.8% infra error rate

# DIAGNOSTIC: Split infra crashes from model failures after every eval sweep
kubectl get pods -n eval-runner -o json | jq -r '
  .items[] | [.metadata.name,
    (.status.containerStatuses[0].lastState.terminated.reason // .status.containerStatuses[0].state.terminated.reason // "OK"),
    (.status.containerStatuses[0].state.terminated.exitCode // 0)
  ] | @tsv' | sort | uniq -c
```

- **Resultado:** Revela imediatamente qual fração das aparentes falhas do agente é, na verdade, OOM kill de cgroup (`exitCode=137`, `OOMKilled`), expondo divergências de aplicação no runtime antes de desperdiçar semanas depurando prompts.

### Como Aplicar Passo a Passo

1. Instrumente seu harness de eval para separar erros de infraestrutura (OOMKilled, despejo de pod, timeout de contêiner, preempção de nó) de falhas lógicas da tarefa em cada execução.
2. Audite como o runtime da sua sandbox (cgroups do Kubernetes, Docker, Firecracker, Modal, Daytona) aplica reservas garantidas versus limites rígidos de OOM/CPU.
3. Verifique se o provedor de sandboxing de um leaderboard externo permite sobrealocação temporária antes de comparar seus números internos com as pontuações publicadas.
4. Nunca publique ou compare números de benchmarks agênticos sem registrar explicitamente `requests` (piso) e `limits` (teto) por tarefa.

- **Onde usar:** Qualquer harness de avaliação agêntica em contêineres ou VMs (Terminal-Bench, SWE-bench, evals internos de agentes de código em CI) rodando em Kubernetes ou sandboxes na nuvem.
- **Quando evitar:** Benchmarks puramente estáticos de texto (ex.: MMLU, perguntas fechadas) em que o modelo gera uma string pontuada offline sem executar código em um contêiner de runtime.
- **Verificação:** Confirme que a tabela-resumo do seu eval reporta `infra_error_rate` separadamente de `task_pass_rate`, quebrada por motivo de término (`OOMKilled`, timeout, queda do harness).

### Trade-Offs

- **Kubernetes estrito `requests == limits` vs. Burstable `requests < limits`?** QoS `Guaranteed` estrito simplifica o planejamento de capacidade do cluster e evita vizinhos ruidosos, mas causa até ~6% de OOM kills transitórios em tarefas com rajadas; pods `Burstable` estabilizam a execução ao custo de exigir monitoramento de folga nos nós para que rajadas não sufoquem pods vizinhos.
- **Replicar a sandbox leniente do leaderboard oficial vs. aplicar limites padronizados estritos?** Replicar o provedor de sandboxing do leaderboard melhora a paridade direta para comparação externa, enquanto aplicar faixas explícitas e documentadas de piso/teto oferece maior reprodutibilidade científica entre nuvens.

### Erros Comuns e Anti-Padrões

- Embutir quedas de pod por `OOMKilled` silenciosamente no denominador como 'modelo falhou na tarefa', escondendo um defeito de 5–6% de infraestrutura dentro da métrica de capacidade do modelo.
- Presumir que copiar os valores de `cpu`/`memory` do YAML de um benchmark para `requests` e `limits` do Kubernetes reproduz automaticamente o ambiente oficial do leaderboard.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluation-methodology): Atualiza o Cap. 3 de AIE mostrando que benchmarks agênticos acoplam a validade da avaliação diretamente à semântica de aplicação de cgroups do contêiner, diferentemente da pontuação estática offline.
- **[extends] metr-swe-bench-prs-not-merged** (harness-and-evaluator-gaps): Complementa o ART-07 (METR): enquanto a METR mostrou que passar nos testes do SWE-bench diverge da aceitação real por mantenedores, a Anthropic mostra que até a taxa bruta de aprovação muda com a aplicação de recursos do contêiner.

---

## 2. A Varredura em Seis Configurações: Dois Regimes Distintos em Torno de 3× de Folga

- **Seção original:** How we got here (Six-Configuration Headroom Experiment)
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-infra-noise-coding-evals#two-regime-headroom-scaling

> **Em linguagem simples:** Varrer o Terminal-Bench 2.0 de 1× estrito até Sem limite mantendo modelo, harness e tarefas idênticos revelou uma curva clara em dois regimes: de 1× até 3×, os erros de infra despencam de 5,8% para 2,1% enquanto a nota fica no ruído (p = 0,40); de 3× até Sem limite, os erros de infra caem só mais 1,6 pp, mas o sucesso salta quase 4 pp (+6 pp no total, p < 0,01).

### Teoria Completa e Raciocínio

Para isolar o impacto causal exato da alocação de recursos do scaffold, a Anthropic conduziu um experimento controlado no Terminal-Bench 2.0 em seis configurações de folga de recursos (`1x`, `1.5x`, `2x`, `3x`, `4x` e `Uncapped`), mantendo todo o resto rigorosamente constante: o mesmo modelo Claude, o mesmo harness e o mesmo conjunto de tarefas. Em `1x`, as especificações por tarefa atuavam simultaneamente como piso e teto rígido; em `Uncapped`, os contêineres não tinham teto rígido.

Ao longo dos seis degraus, as taxas de erro de infraestrutura caíram monotonicamente de 5,8% na aplicação estrita em `1x` até 0,5% em `Uncapped`. A queda inicial de `1x` para `3x` de folga (de 5,8% para 2,1% — redução de aproximadamente dois terços) foi altamente significativa em p < 0,001, refletindo diretamente menos contêineres mortos por picos momentâneos de uso.

Crucialmente, as taxas de sucesso NÃO acompanharam a queda dos erros de infra de forma linear — em vez disso, os dados se dividiram nitidamente em dois regimes em torno do ponto de inflexão em `3x`. No Regime 1 (`1x` até `3x`), as pontuações de sucesso oscilaram apenas dentro da margem de ruído estatístico (p = 0,40). A inspeção das trajetórias explicou o motivo: a maioria das tarefas que quebrava em `1x` teria falhado de qualquer maneira. O agente explorava, batia numa parede de recursos e era interrompido, mas nunca esteve num caminho rumo à solução correta.

No Regime 2 (a partir de ~`3x` até `Uncapped`), a tendência se inverteu: as taxas de sucesso subiram bem mais rápido do que os erros de infraestrutura caíram. Entre `3x` e `Uncapped`, os erros de infra recuaram apenas mais 1,6 ponto percentual (2,1% → 0,5%), mas o sucesso saltou quase 4 pontos percentuais, levando o ganho total em `Uncapped` sobre `1x` a +6 pontos percentuais (p < 0,01). A folga extra destravou abordagens qualitativamente diferentes — instalar dependências volumosas, disparar subprocessos custosos e executar suítes de testes intensivas em memória. Nas margens, tarefas concretas como `rstan-to-pystan` e `compile-compcert` melhoraram significativamente suas taxas de sucesso ao receberem folga de memória.

### Princípio e Regra

- **Separe Folga de Estabilidade de Folga Inflacionária de Capacidade:** Compare a inclinação de `Δtaxa_de_sucesso` contra `Δtaxa_de_erro_infra` ao longo dos multiplicadores de folga: quando o sucesso sobe mais rápido do que os erros de infra caem, os recursos extras estão alterando a dificuldade da tarefa em vez de apenas evitar quedas. *(Se eliminar um erro de infra apenas resgata trajetórias condenadas (1×–3×, p = 0,40), a folga melhora a confiabilidade de forma limpa; se o sucesso supera a queda de erros (3×–Uncapped, ~+4 pp vs. −1,6 pp), o próprio benchmark ficou mais fácil.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Experimento controlado no Terminal-Bench 2.0 em seis configurações de recursos (de 1× estrito até Uncapped; o gráfico exibe os níveis exatos: `1x`, `1.5x`, `2x`, `3x`, `4x`, `Uncapped`) mantendo constantes o modelo Claude, o harness e o conjunto de tarefas.
- Taxas de erro de infra caíram monotonicamente: 5,8% (1×) -> 2,1% (3×, significativo em p < 0,001) -> 0,5% (Uncapped).
- De 1× até 3×, as taxas de sucesso oscilaram dentro do ruído (p = 0,40); os dados mostraram que a maioria das tarefas que quebravam em 1× teria falhado de qualquer forma porque o agente não estava no caminho certo.
- De 3× até Uncapped, os erros de infra caíram mais 1,6 ponto percentual enquanto o sucesso saltou quase 4 pontos percentuais, totalizando +6 pontos percentuais de ganho sobre 1× (p < 0,01).
- Recursos extras permitiram instalar dependências grandes, abrir subprocessos caros e rodar suítes intensivas em memória; tarefas de margem como `rstan-to-pystan` e `compile-compcert` melhoraram muito com folga de memória.
- Escopo de divulgação na fonte: a Anthropic publica valores-p especificamente para a queda de erros de infra de 1× para 3× (p < 0,001), para o ruído de nota entre 1× e 3× (p = 0,40) e para o ganho total de +6 pp de 1× para Uncapped (p < 0,01); o artigo não divulga uma estimativa pontual exata para a variação de nota entre 1× e 3× nem valores-p separados para o subintervalo de 3× a Uncapped ou para a queda total de erros de infra.

**O que inferimos para engenharia:**
- A razão `|Δsucesso| / |Δerro_infra|` funciona como um indicador diagnóstico prático na calibração de evals: uma razão <= 1 sugere no máximo recuperação de quedas, enquanto uma razão > 1 (aqui ~4 / 1,6 ≈ 2,5 entre 3× e Uncapped) prova que os agentes estão destravando estratégias antes inviáveis sob tetos mais apertados.
- Como tarefas pesadas de compilação e computação científica (`compile-compcert`, `rstan-to-pystan`) ficam bem na borda do penhasco de memória, suítes de benchmark voltadas a builds e compiladores apresentarão sensibilidade à folga muito maior do que suítes leves de testes unitários em Python.

*O script analisador de varredura de folga abaixo é uma criação original implementando o diagnóstico de dois regimes da Anthropic (comparando redução de erro de infra vs. ganho de pontuação e teste de valor-p).*

### Exemplo Prático (Exemplo Criado para Ensino): Detectando o Joelho Estabilidade-vs-Inflação em uma Varredura de Folga

- **Cenário:** Antes de travar os limites de contêiner de um novo benchmark interno de código com 150 tarefas, seu time de eval varre multiplicadores de folga (`1x`, `1.5x`, `2x`, `3x`, `4x`, `Uncapped`) usando um modelo e harness fixos.
- **Implementação:** Calcule `Δinfra_err`, `Δsucesso` e significância estatística em relação a `1x` em cada multiplicador; escolha o teto onde `infra_err` cai de forma expressiva enquanto `Δsucesso` permanece estatisticamente indistinguível de `1x` (valor-p não significativo).

```text
# Conceptual calibration output (matching Anthropic Terminal-Bench 2.0 findings)
# Step     | InfraErr | dInfra(vs 1x) | ScoreShift | Regime Diagnosis
# ---------+----------+---------------+------------+---------------------------------
# 1x       |   5.8%   |     0.0 pp    |  baseline  | Strict floor=ceiling (OOM storm)
# 1.5x     |  ~3.3%   |    -2.5 pp    |   noise    | Stability recovery zone
# 2x       |  ~3.0%   |    -2.8 pp    |   noise    | Stability recovery zone
# 3x  <--  |   2.1%   |    -3.7 pp*   |  p = 0.40  | OPTIMAL CEILING (*p < 0.001)
# 4x       |  ~1.6%   |    -4.2 pp    |  climbing  | Strategy inflation begins
# Uncapped |   0.5%   |    -5.3 pp    | +6.0 pp**  | INFLATED (**p < 0.01; ~+4pp >3x)
```

- **Resultado:** Identifica o multiplicador exato (aqui `3x`) que elimina cerca de dois terços das quedas espúrias de pod sem cruzar para o regime de inflação de estratégia.

### Como Aplicar Passo a Passo

1. Mantenha pesos do modelo, system prompt, temperatura, código do harness e conjunto de tarefas estritamente constantes enquanto varia apenas o multiplicador de teto do contêiner (ex.: `1x`, `1.5x`, `2x`, `3x`, `4x`, `Uncapped`).
2. Plote tanto a recompensa média (taxa de sucesso) quanto a taxa de erro de infraestrutura em eixos duplos ao longo de todas as configurações.
3. Inspecione trajetórias que falhavam em `1x` e sobrevivem em `3x` para verificar se os pods resgatados foram de fato resolvidos ou continuaram falhando logicamente.
4. Identifique o joelho em que `Δsucesso` passa a exceder `|Δerro_infra|` e verifique quais tarefas específicas (ex.: compiladores, toolchains de ML/estatística) puxam o salto.

- **Onde usar:** Design de benchmarks, migrações de harness (ex.: sair de Docker/Modal para GKE) e calibração de limites de contêiner em novas suítes de eval agêntico.
- **Quando evitar:** Checagens rotineiras de regressão por PR depois que a faixa calibrada de piso/teto do benchmark já está travada e inalterada — repetir varreduras completas de 6 pontos a cada commit desperdiça computação.
- **Verificação:** Verifique se você possui valores-p estatísticos tanto para a redução de erro de infra (`1x -> teto_calibrado`) quanto para a diferença de pontuação (`1x -> teto_calibrado`), além de uma lista de deltas por tarefa confirmando que nenhum outlier ávido por memória distorceu a calibração.

### Trade-Offs

- **Rodar uma varredura multiponto de folga no início vs. chutar um multiplicador fixo de 2×/4×?** Uma varredura de 6 pontos custa ~6× uma execução do benchmark no início, mas evita meses de comparações silenciosamente infladas ou ruidosas em todas as avaliações futuras de modelos.
- **Permitir contêineres sem limite para zerar OOMs vs. manter um teto calibrado?** Sem limite reduz erros de infra para 0,5%, mas injeta +6 pp de inflação de nota guiada por recursos (quase +4 pp acima de 3×) e desestabiliza nós compartilhados do cluster com picos ilimitados de memória.

### Erros Comuns e Anti-Padrões

- Assumir que cada 1% de queda nos erros de infra se traduz 1:1 em 1% de ganho real na taxa de aprovação sem inspecionar o desfecho das trajetórias.
- Rodar evals internos sem limite (`Uncapped`) 'só para evitar instabilidade' e depois comparar a nota obtida com um leaderboard sujeito a tetos.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluate-ai-systems): Adiciona evidência empírica de calibração em dois regimes ao Cap. 4 de AIE: em suítes agênticas, varreduras de recursos do runtime precisam separar ganhos de confiabilidade de infra de mudanças reais na dificuldade.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirma o Cap. 6 de FSA2: instrumentos de medição precisam ser calibrados contra ruídos confundidores antes de seus resultados servirem como barreiras de decisão arquitetural ou de seleção de modelos.

---

## 3. Validade de Construto: Como Limites de Recursos Mudam o Que Está Sendo Medido (e Replicação no SWE-bench)

- **Seção original:** How this affects measurement
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-infra-noise-coding-evals#construct-validity-and-strategy-confounding

> **Em linguagem simples:** Acima de ~3× de folga, recursos extras deixam de apenas corrigir quedas e passam a mudar o que o benchmark mede: limites apertados premiam código enxuto só com biblioteca padrão, enquanto limites generosos premiam pilhas pesadas de força bruta (como instalar pandas/networkx/scikit-learn em `bn-fit-modify`). O mesmo efeito monotônico se replica entre modelos da Anthropic e no SWE-bench (+1,54 pp em 5× RAM).

### Teoria Completa e Raciocínio

A implicação mais profunda da varredura da Anthropic não é apenas variância — é uma mudança na validade de construto. Até aproximadamente 3× das especificações por tarefa no Terminal-Bench 2.0, a folga adicional corrige problemas de confiabilidade da infraestrutura (picos transitórios), deixando a avaliação mais estável sem deixá-la mais fácil — exatamente o que o provedor de sandboxing leniente dos mantenedores do Terminal-Bench faz nos bastidores. Acima da marca de 3×, porém, os recursos adicionais passam a ajudar ativamente o agente a resolver problemas que antes não conseguia.

Tetos de recursos selecionam silenciosamente qual estilo de resolução vence. Restrições apertadas premiam inadvertidamente agentes que escrevem código enxuto, rápido e com poucas dependências; restrições generosas são tolerantes e premiam agentes que resolvem por força bruta com ferramentas pesadas explorando toda a capacidade disponível. Ambas são competências legítimas de engenharia — um runtime com pouca memória exige código enxuto, enquanto uma estação robusta valoriza reuso de bibliotecas — mas colapsar tudo em uma única nota sem especificar a configuração de recursos impede interpretar as diferenças e prejudica a generalização para o mundo real.

A tarefa `bn-fit-modify` do Terminal-Bench (ajuste de redes bayesianas) ilustra vividamente essa interação entre estratégia e ambiente. A primeira jogada de alguns modelos é instalar a pilha padrão de ciência de dados em Python — `pandas`, `networkx`, `scikit-learn` e todo o toolchain. Sob limites generosos, isso funciona e o agente resolve a tarefa. Sob limites apertados, o pod estoura a memória durante a instalação antes de o agente escrever uma única linha de código da solução. Existe uma estratégia mais enxuta (implementar a matemática do zero usando apenas a biblioteca padrão), que alguns modelos adotam por padrão e outros não. Como modelos diferentes têm estratégias padrão diferentes, a configuração de recursos determina na prática quais estratégias conseguem vencer.

A Anthropic confirmou que o fenômeno não se restringe a um único modelo nem a um único benchmark. A replicação em diferentes modelos da Anthropic mostrou direção consistente do efeito, com magnitude variável (e as mesmas tendências parecem valer em modelos fora da família Claude, embora a Anthropic ressalve não os ter testado rigorosamente). Para validar a generalização entre benchmarks, a equipe rodou um experimento cruzado no SWE-bench variando a RAM disponível até 5× a base em 227 problemas com 10 amostras cada. As pontuações novamente cresceram de forma monotônica com a RAM, ficando 1,54 ponto percentual mais altas em 5× do que em 1× — efeito menor, como esperado por serem tarefas menos intensivas em recursos, mas prova clara de que a alocação de recursos tampouco é neutra ali.

### Princípio e Regra

- **Orçamentos de Recursos Selecionam Estratégias, Não Apenas Sobrevivência:** Trate os limites de recursos como parte da definição da tarefa: se o seu ambiente real tem memória restrita ou depende de pilhas pesadas, alinhe o orçamento do eval a esse regime em vez de colapsar regimes incompatíveis em um único número. *(Diferentes modelos de fronteira adotam abordagens padrão distintas (ex.: matemática em stdlib vs. instalar `pandas`/`scikit-learn`), de modo que alterar limites de RAM muda qual estratégia padrão vence — alterando rankings mesmo entre modelos com igual capacidade de raciocínio.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Até ~3× das especificações do Terminal-Bench, recursos extras corrigem confiabilidade de infra para picos transitórios (o que a sandbox dos mantenedores faz implicitamente), estabilizando o eval sem torná-lo mais fácil; acima de 3×, ajudam ativamente a resolver tarefas antes insolúveis e mudam o que o eval mede.
- Limites apertados premiam código enxuto, eficiente e rápido; limites generosos premiam força bruta com ferramentas pesadas; colapsar ambos numa só nota sem especificar a configuração de recursos prejudica a interpretação e generalização real.
- Exemplo concreto: em `bn-fit-modify` (ajuste de rede bayesiana), alguns modelos instalam logo `pandas`, `networkx`, `scikit-learn` e toolchain — funcionando sob limites generosos e dando OOM na instalação sob limites apertados antes de escrever uma linha da solução — enquanto existe uma estratégia enxuta usando apenas a stdlib, adotada por padrão por alguns modelos.
- Replicado em diferentes modelos da Anthropic (direção consistente, magnitude variável); tendências semelhantes parecem ocorrer em modelos além do Claude, embora não testadas rigorosamente.
- Experimento cruzado no SWE-bench: RAM variada até 5× a base em 227 problemas com 10 amostras cada; notas cresceram monotonicamente, ficando 1,54 ponto percentual mais altas em 5× do que em 1×.
- Escopo de divulgação na fonte: no experimento cruzado do SWE-bench, o artigo divulga o teto de 5× RAM, o desenho de 227 problemas × 10 amostras e o aumento monotônico de +1,54 pp, sem informar o tamanho exato da RAM base, valores intermediários por degrau, nomes de modelos ou valor-p.

**O que inferimos para engenharia:**
- Como a magnitude do ganho de folga varia entre modelos, dois modelos concorrentes avaliados sob limites generosos vs. apertados podem efetivamente inverter posições no leaderboard (um efeito de interação modelo × ambiente).
- Informar explicitamente ao agente o teto de memória do contêiner ('Você tem 2 GB de RAM; evite instalações pip pesadas') poderia mitigar OOMs acidentais como em `bn-fit-modify`, o que significa que divulgar se o agente conhece os próprios limites também faz parte da reprodutibilidade.

*O template de auditoria de confundimento de estratégia abaixo é uma criação original mostrando como times podem inspecionar diffs por tarefa entre execuções apertadas e generosas para distinguir ganhos reais de capacidade de artefatos de instalação de dependências.*

### Exemplo Prático (Exemplo Criado para Ensino): Auditando a Interação Modelo × Recurso em Tarefas Que Mudam de Resultado

- **Cenário:** O Modelo A vence o Modelo B por 2,8 pontos percentuais numa suíte interna de código em pods de 8 GB, mas perde por 1,9 ponto quando reexecutado em contêineres de CI de 2 GB que espelham seus microsserviços em produção.
- **Implementação:** Faça o diff dos resultados por tarefa entre as execuções de 2 GB e 8 GB e rotule cada tarefa que inverteu o resultado pela fase da falha (`OOM em setup/pip-install`, `OOM em build/compilação`, `OOM na suíte de testes` ou `falha lógica`).

```text
FLIPPED-TASK AUDIT REPORT (2 GB vs 8 GB PODS):
Task ID          | Model A (2GB -> 8GB) | Model B (2GB -> 8GB) | Root Mechanism
-----------------+----------------------+----------------------+-----------------------------
bn-fit-modify    | OOM(pip) -> PASS     | PASS(stdlib) -> PASS | Heavy stack vs lean stdlib
compile-compcert | OOM(cc1) -> PASS     | OOM(cc1) -> PASS     | Build peak RAM headroom
rstan-to-pystan  | OOM(gcc) -> PASS     | FAIL(logic) -> PASS  | C++ template compile spike

DECISION:
- If deploying on resource-tight edge/CI runners -> score at 2 GB floor / 3x calibrated ceiling
- If deploying on 32 GB developer workstations   -> report both regimes separately; never merge
```

- **Resultado:** Expõe se um modelo venceu por capacidade superior de resolução ou simplesmente porque seu hábito padrão de instalar bibliotecas pesadas coube dentro de uma VM maior.

### Como Aplicar Passo a Passo

1. Alinhe os níveis de recursos do benchmark ao perfil real de implantação (ex.: worker de CI restrito vs. estação robusta de desenvolvimento) em vez de adotar um padrão arbitrário do cluster.
2. Ao avaliar múltiplos modelos candidatos, rode todos exatamente no mesmo nível de recursos — nunca compare a execução sem limite do Modelo A com a execução restrita do Modelo B.
3. Inspecione tarefas que viram de falha para aprovação com mais RAM (como `bn-fit-modify`) para ver se o modelo melhorou o algoritmo ou apenas sobreviveu à instalação de pacotes.
4. Mesmo em suítes mais leves como o SWE-bench, fixe e reporte orçamentos de RAM/CPU explicitamente, pois até um ganho de 1,54 pp em 5× RAM supera várias diferenças atuais de leaderboard.

- **Onde usar:** Comparativos de seleção de modelos, criação de benchmarks internos e análise posterior de discrepâncias em leaderboards entre modelos com estilos distintos de código.
- **Quando evitar:** Quando um benchmark pretende explicitamente testar pesquisa aberta sem restrições em ambientes pesados pré-instalados — nesse caso, documente a linha de base generosa com transparência em vez de disfarçá-la como teste restrito.
- **Verificação:** Confirme que os relatórios de comparação de modelos listam tanto o nível de recursos do contêiner quanto a contagem de OOMs em setup/dependências por modelo para deixar visível o viés de estratégia.

### Trade-Offs

- **Testar engenhosidade algorítmica enxuta (limites apertados) vs. uso pragmático de bibliotecas (limites generosos)?** Limites apertados avaliam disciplina de recursos e código sem dependências, enquanto limites generosos refletem estações reais onde instalar `scikit-learn` é normal; nenhum é universalmente 'certo', então reportá-los separadamente supera esconder a escolha em uma única nota.
- **Pré-instalar dependências comuns nas imagens das tarefas vs. deixar agentes rodarem `pip install` na hora?** Pré-instalar remove o ruído de OOM na instalação e variância de rede, mas pode induzir o agente às bibliotecas pré-instaladas e reduzir o realismo em tarefas que exigem configurar o ambiente.

### Erros Comuns e Anti-Padrões

- Presumir que o SWE-bench é imune ao confundimento de recursos por ter tarefas mais leves que o Terminal-Bench (a Anthropic ainda mediu um ganho monotônico de +1,54 pp em 5× RAM em 227×10 execuções).
- Extrapolar linearmente a sensibilidade à folga de um modelo para todos os outros sem checar se modelos concorrentes usam toolchains padrão mais pesadas.

### Conexões no Cérebro

- **[extends] ai-engineering** (understanding-foundation-models): Estende o Cap. 2 de AIE demonstrando como vieses comportamentais específicos de cada modelo (recorrer à stdlib vs. pilhas de ciência de dados) interagem de forma não linear com restrições do ambiente de execução.
- **[confirms] arch-hard-parts** (no-best-practices): Confirma o Cap. 1 de SAHP: não existe um único 'melhor' orçamento de recursos para evals — orçamentos apertados e generosos otimizam trade-offs distintos de engenharia e precisam ser avaliados em contexto.

---

## 4. Além de CPU e RAM: Limites de Tempo, Egress, Concorrência e Oscilação de API por Horário

- **Seção original:** Other sources of variance
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-infra-noise-coding-evals#end-to-end-system-confounders

> **Em linguagem simples:** CPU e RAM são apenas os confundidores mais visíveis. Como evals agênticos de código são testes de sistema ponta a ponta, limites de tempo, saúde do cluster, especificações de hardware, concorrência, banda de saída e até oscilações de latência da API conforme o horário do dia acabam contaminando a taxa final de aprovação.

### Teoria Completa e Raciocínio

Tetos de recursos estão longe de ser a única variável oculta em pipelines de avaliação agêntica. Em certas configurações, limites de tempo de relógio interagem diretamente tanto com a velocidade de computação quanto com a responsividade do modelo, cortando trajetórias que terminariam em CPUs mais rápidas ou endpoints de inferência com menor latência.

De forma mais ampla, a Anthropic destaca que evals agênticos são testes de sistema ponta a ponta por construção: cada camada da pilha — saúde do cluster, especificações do hardware subjacente, nível de concorrência de contêineres e até largura de banda de saída (egress) para baixar pacotes e repositórios — pode atuar como confundidor experimental. Qualquer gargalo ou degradação transitória em qualquer ponto do pipeline se traduz diretamente em taxas menores de aprovação.

A Anthropic relata uma observação anedótica ilustrativa: as taxas de aprovação oscilam conforme o horário do dia, provavelmente porque a latência da API varia com padrões de tráfego e incidentes. Embora os autores deixem explícito que não quantificaram formalmente esse efeito de horário, ele expõe uma assimetria estrutural no ecossistema. Um provedor de modelos de fronteira consegue blindar sua própria infraestrutura de eval dedicando hardware exclusivo de inferência, enquanto avaliadores externos independentes acessando APIs públicas compartilhadas dificilmente conseguem o mesmo isolamento.

Embora medir a pilha completa ponta a ponta seja desejável em alguns cenários (por exemplo, ao avaliar a experiência completa de um produto em produção), benchmarks públicos de código normalmente pretendem medir capacidade pura do modelo — e frequentemente misturam capacidade com peculiaridades de infraestrutura. Como mitigação pragmática para evals públicos, a Anthropic recomenda executar as avaliações em múltiplos horários e múltiplos dias para diluir o ruído temporal da API e da infraestrutura.

### Princípio e Regra

- **Trate Evals Agênticos como Benchmarks de Sistemas Distribuídos:** Controle ou randomize cada variável de pilha externa ao modelo — timeouts, concorrência, banda de saída, saúde do cluster e carga da API por horário — e distribua réplicas de benchmarks públicos em múltiplos horários e dias. *(Quando um timeout de relógio engloba tanto a latência de inferência quanto a execução local, uma lentidão da API em horário de pico ou um gateway NAT congestionado se disfarça silenciosamente de queda na inteligência do modelo.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Limites de tempo também passam a influenciar em certas configurações.
- Todo elemento do setup de avaliação pode atuar como confundidor: saúde do cluster, especificações de hardware, nível de concorrência e até largura de banda de saída (egress); evals agênticos são testes de sistema ponta a ponta por construção.
- Observado anedoticamente (não quantificado formalmente) que taxas de aprovação oscilam por horário do dia, provavelmente devido à variação de latência da API conforme padrões de tráfego e incidentes.
- Provedores de modelos podem blindar sua infraestrutura de eval com hardware dedicado, enquanto avaliadores externos não conseguem fazer o mesmo facilmente.
- Para evals de código destinados a publicação, rodar em múltiplos horários e múltiplos dias ajuda a diluir o ruído temporal.

**O que inferimos para engenharia:**
- Desacoplar o timeout de execução local do agente (tempo de CPU/relógio na sandbox) do tempo de espera pela inferência da API impede que picos transitórios no provedor matem prematuramente o relógio da tarefa do agente.
- Ao rodar comparações A/B pareadas entre dois modelos externamente, intercalar as tarefas simultaneamente nas mesmas janelas de tempo (delineamento em blocos aleatorizados) cancela muito melhor a deriva compartilhada de cluster, egress e horário do que rodar o Modelo A na segunda de manhã e o Modelo B na terça à tarde.

*O agendamento intercalado em múltiplas janelas abaixo é uma criação original operacionalizando a recomendação de múltiplos horários/dias da Anthropic junto com telemetria de latência de API.*

### Exemplo Prático (Exemplo Criado para Ensino): Agendador Intercalado Multi-Dia com Relógios Separados de Execução e API

- **Cenário:** Uma organização externa de benchmarks quer publicar uma comparação justa entre três modelos de código usando APIs públicas sem deixar picos de latência em horário de pico ou gargalos de NAT distorcerem o resultado.
- **Implementação:** Divida o orçamento de N amostras em 3+ janelas UTC ao longo de 3+ dias, intercale os modelos dentro de cada janela com concorrência limitada, pause o relógio da tarefa durante a espera de respostas HTTP de inferência e registre a latência p95 da API e vazão de egress por onda.

```text
eval_schedule:
  waves:
    - { day: "Tue", utc_window: "03:00", samples_per_task: 2, concurrency: 32 }
    - { day: "Wed", utc_window: "15:00", samples_per_task: 2, concurrency: 32 }
    - { day: "Thu", utc_window: "21:00", samples_per_task: 2, concurrency: 32 }
  order: "interleave_models_within_wave"
  clocks:
    sandbox_exec_timeout_sec: 900     # Counts ONLY in-container execution
    api_request_timeout_sec: 180      # Tracked & retried separately from task clock
  telemetry_required:
    - "api_latency_p50_p95_ms"
    - "egress_mbps_per_node"
    - "pod_infra_error_rate"
```

- **Resultado:** Dilui oscilações diurnas de API e expõe qualquer onda degradada (como um incidente no provedor ou nó com egress congestionado) antes de os números irem para um leaderboard público.

### Como Aplicar Passo a Passo

1. Audite cada variável de sistema externa aos pesos do modelo: timeouts de tarefa, classe dos nós do cluster, concorrência de pods e limites de banda de saída (egress).
2. Monitore latência de API (p50/p95) e taxas de erro/retry junto com as taxas de aprovação para deixar janelas degradadas imediatamente visíveis.
3. Em benchmarks públicos ou de alto impacto, distribua as execuções em múltiplos horários do dia e múltiplos dias em vez de rodar um único lote monolítico em um só horário.
4. Deixe claro desde o início se o eval pretende testar a pilha completa ponta a ponta (incluindo latência de API) ou isolar a capacidade pura do modelo.

- **Onde usar:** Submissões a leaderboards públicos, avaliações externas de modelos por terceiros e benchmarks comparativos de agentes de código entre provedores.
- **Quando evitar:** Iteração rápida de prompts no ciclo interno de desenvolvimento local, onde agendamento em vários dias travaria a velocidade — reserve a distribuição em múltiplos dias para medições finais de benchmark e gates de release.
- **Verificação:** Verifique se a taxa de aprovação se correlaciona com o horário da onda ou com a latência p95 da API nas execuções multi-dia; se uma onda apresentar picos de erro ou latência na API, sinalize ou reexecute essa onda.

### Trade-Offs

- **Hardware dedicado de inferência para evals vs. endpoints públicos compartilhados?** Hardware dedicado protege provedores de modelos contra variância de tráfego e incidentes para um sinal A/B interno limpo, mas dificulta a reprodução idêntica por avaliadores externos a menos que sejam usados relógios insensíveis à latência.
- **Alta concorrência (conclusão rápida) vs. concorrência limitada (baixa contenção)?** Subir centenas de contêineres em paralelo conclui o benchmark em minutos, mas satura caches de CPU compartilhados, saída NAT e rate limits de API — injetando silenciosamente timeouts e erros de instalação que reduzem a capacidade aparente do modelo.

### Erros Comuns e Anti-Padrões

- Rodar o Modelo A de madrugada fora do pico e o Modelo B em horário comercial de pico e depois declarar um 'vencedor de capacidade' por 1,5 pp.
- Usar um único timeout de relógio que penaliza silenciosamente o modelo sempre que um incidente não relacionado na API adiciona 90 segundos de latência.

### Conexões no Cérebro

- **[extends] ai-engineering** (inference-optimization): Conecta a dinâmica de latência e vazão de inferência do Cap. 9 de AIE diretamente à validade das avaliações: latência variável da API sob carga retroalimenta as taxas de aprovação agênticas via timeouts e orçamentos de turnos.
- **[confirms] pragmatic-programmer** (pragmatic-projects): Confirma a disciplina de testes de PRAG: testes automatizados confiáveis exigem ambientes isolados e repetíveis, livres de confundidores externos ocultos de tempo e rede.

---

## 5. Especificação em Dois Parâmetros por Tarefa e Calibração Empírica da Faixa

- **Seção original:** What we recommend
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-infra-noise-coding-evals#dual-parameter-band-calibration

> **Em linguagem simples:** Quando hardware idêntico em todo lugar não é viável, acompanhe como os runtimes de contêiner realmente funcionam: especifique DOIS parâmetros por tarefa — um piso de alocação garantida e um teto rígido separado — calibrados empiricamente para que as notas no piso e no teto fiquem dentro do ruído estatístico (ex.: teto de 3× no Terminal-Bench 2.0 corta erros de infra em ~dois terços com p < 0,001 enquanto o ganho de nota fica no ruído em p = 0,40).

### Teoria Completa e Raciocínio

O padrão-ouro teórico para reprodutibilidade de benchmarks agênticos é rodar cada avaliação exatamente sob as mesmas condições de hardware — tanto o scaffold de execução do eval quanto a pilha de inferência. Embora isso garanta comparação perfeitamente justa, a Anthropic reconhece que raramente é viável entre laboratórios independentes, mantenedores open-source e provedores de nuvem.

A solução prática de engenharia é alinhar as especificações do benchmark diretamente ao modo como os runtimes de contêiner aplicam recursos: por meio de dois parâmetros distintos — uma alocação garantida (piso/request) e um limiar rígido separado de término (teto/limit). Benchmarks devem publicar AMBOS os parâmetros por tarefa em vez de um único valor fixo. Uma especificação única induz operadores a igualar a alocação garantida ao limiar de término, deixando margem zero para que picos transitórios desestabilizem a execução. Separar os dois parâmetros oferece folga suficiente para absorver oscilações momentâneas sem OOM kills espúrios, mantendo um teto rígido que bloqueia a inflação de pontuações.

Qual deve ser a largura da faixa entre piso e teto? A Anthropic formula um princípio geral e limpo de calibração empírica: calibre o teto de forma que as pontuações no piso e no teto caiam dentro do ruído estatístico uma da outra. Esse critério evita simultaneamente quedas de infraestrutura e alterações no que o benchmark realmente mede.

No Terminal-Bench 2.0, aplicar essa regra seleciona um teto rígido de `3x` sobre a especificação recomendada por tarefa: reduz as taxas de erro de infraestrutura em aproximadamente dois terços (de 5,8% para 2,1%, significativo em p < 0,001) enquanto mantém o ganho de pontuação modesto e bem dentro do ruído (p = 0,40). A Anthropic ressalta que `3x` NÃO é uma constante mágica universal — o multiplicador calibrado exato varia conforme o benchmark e a distribuição de tarefas, devendo sempre ser determinado empiricamente e reportado de forma explícita.

### Princípio e Regra

- **Faixas de Recursos em Dois Parâmetros Limitadas pelo Ruído:** Publique toda tarefa de benchmark agêntico com `guaranteed_allocation` (piso) e `hard_kill_limit` (teto), calibrados empiricamente para que os erros de infra caiam fortemente enquanto a diferença de nota entre piso e teto permaneça estatisticamente não significativa. *(Separar piso e teto absorve picos transitórios de memória sem remover a pressão de recursos, neutralizando o confundidor de infraestrutura enquanto preserva a validade de construto.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O cenário ideal é rodar cada eval exatamente nas mesmas condições de hardware (tanto scaffold quanto pilha de inferência), embora nem sempre prático.
- Recomenda especificar AMBOS os parâmetros do runtime por tarefa — alocação garantida e limiar rígido de término separado — nunca um único valor fixo.
- Princípio de calibração empírica: calibrar a faixa entre piso e teto para que as pontuações no piso e no teto caiam dentro do ruído uma da outra.
- No Terminal-Bench 2.0, um teto de 3× sobre as especificações por tarefa cortou erros de infra em cerca de dois terços (5,8% para 2,1%, p < 0,001) mantendo o ganho de nota modesto e dentro do ruído (p = 0,40).
- O multiplicador exato varia por benchmark e distribuição de tarefas e deve sempre ser reportado, enquanto o princípio empírico de calibração é geral.

**O que inferimos para engenharia:**
- Em manifestos Kubernetes de tarefas, isso mapeia diretamente para `resources.requests` (piso por tarefa) e `resources.limits` (multiplicador calibrado × piso, ex.: `3x` no Terminal-Bench 2.0), acompanhado de guardrails de overcommit nos nós para que pods concorrentes não esgotem a RAM física do host simultaneamente.
- Mantenedores de benchmarks devem fornecer um pequeno script de calibração no repositório para que clusters de terceiros (Docker, GKE, EKS, Firecracker) validem se sua `infra_error_rate` observada bate com a faixa de referência antes de publicar pontuações.

*O YAML de tarefa em dois parâmetros e o template de pod Kubernetes abaixo são criações originais traduzindo a recomendação piso-vs-teto da Anthropic em um schema concreto.*

### Exemplo Prático (Exemplo Criado para Ensino): Especificação de Tarefa em Dois Parâmetros e Manifesto Kubernetes Burstable

- **Cenário:** Você mantém um benchmark open-source de código agêntico e quer que laboratórios externos em Kubernetes, Docker e sandboxes na nuvem apliquem fronteiras idênticas de recursos sem sofrer 6% de OOM nem inflação sem teto.
- **Implementação:** Estenda o `task.yaml` com campos explícitos `guaranteed` e `hard_limit` além de um bloco `calibration_metadata` registrando os valores-p da varredura empírica, mapeando-os 1:1 para `requests` e `limits` no Kubernetes.

```text
# task.yaml (Dual-parameter benchmark contract)
resources:
  guaranteed:        # Floor reserved up front (Kubernetes requests)
    cpu: "2"
    memory: "2Gi"
  hard_limit:        # Calibrated kill ceiling (Kubernetes limits)
    cpu: "6"
    memory: "6Gi"    # 3x ceiling calibrated for this benchmark's task distribution
  enforcement: "cgroup_v2_hard_oom_kill"
  calibration_metadata:
    multiplier: "3x"
    infra_error_drop: "5.8% -> 2.1% (p < 0.001)"
    floor_to_ceiling_score_p_value: 0.40

# Generated Kubernetes container spec
resources:
  requests: { cpu: "2", memory: "2Gi" }
  limits:   { cpu: "6", memory: "6Gi" }
```

- **Resultado:** Elimina ambiguidades entre Kubernetes e provedores de sandbox, derruba quedas por OOM transitório em cerca de dois terços e preserva pressão real de recursos sem inflar as pontuações.

### Como Aplicar Passo a Passo

1. Substitua especificações de recurso com número único no schema do seu benchmark por campos explícitos `guaranteed` (piso) e `hard_limit` (teto) por tarefa.
2. Execute uma varredura controlada (`1x`, `1.5x`, `2x`, `3x`, `4x`, `Uncapped`) em um modelo fixo representativo para medir `infra_error_rate` e `mean_reward` em cada degrau.
3. Selecione o multiplicador de teto em que os erros de infra caem substancialmente (estatisticamente significativo) enquanto o delta de nota frente a `1x` permanece no ruído estatístico.
4. Publique o multiplicador escolhido, o mecanismo de aplicação (ex.: cgroup v2 hard OOM kill) e as estatísticas de calibração no README do benchmark e nos metadados do leaderboard.

- **Onde usar:** Criação ou atualização de qualquer especificação de benchmark agêntico em contêiner (Terminal-Bench, variantes do SWE-bench, suítes internas de avaliação de agentes de código).
- **Quando evitar:** Copiar cegamente o multiplicador `3x` do Terminal-Bench 2.0 para um benchmark totalmente diferente sem calibrar — distribuições de tarefas mais leves ou mais pesadas terão pontos de inflexão diferentes.
- **Verificação:** Verifique se toda definição de tarefa traz valores de piso e teto, se o cluster aplica o teto de forma determinística e se a evidência de calibração (valor-p de `infra_error` + valor-p da nota piso-teto) está versionada no repositório.

### Trade-Offs

- **Multiplicador uniforme em todas as tarefas (ex.: 3×) vs. multiplicadores customizados por tarefa?** Um único multiplicador calibrado empiricamente sobre pisos por tarefa é simples de governar, auditar e reportar; multiplicadores por tarefa podem apertar um pouco mais outliers como `compile-compcert`, mas correm o risco de sobreajustar o teto aos hábitos de um único modelo.
- **Paridade em bare-metal dedicado vs. especificações portáteis de contêiner em dois parâmetros?** Hardware dedicado idêntico dá a maior reprodutibilidade teórica, enquanto especificações de contêiner em dois parâmetros abrem mão de paridade microscópica de hardware em troca de portabilidade prática entre laboratórios.

### Erros Comuns e Anti-Padrões

- Fixar `3x` como constante universal em todos os benchmarks sem rodar uma varredura empírica na distribuição de tarefas alvo.
- Publicar apenas um único campo `memory_limit` na especificação do benchmark, deixando cada laboratório adivinhar se é uma reserva suave, um limite rígido de OOM ou uma dica para sandbox leniente.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluate-ai-systems): Operacionaliza o Cap. 4 de AIE com um contrato concreto de recursos em dois parâmetros e um critério empírico de calibração limitado pelo ruído para avaliações agênticas em contêineres.
- **[confirms] philosophy-design** (define-errors-out-of-existence): Ecoa o princípio de Ousterhout: separar piso e teto define os erros de OOM por picos transitórios praticamente fora de existência por construção, em vez de remendar execuções instáveis.

---

## 6. Papéis de Governança e o Limiar de Ceticismo de <3 Pontos Percentuais

- **Seção original:** Why we care
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-infra-noise-coding-evals#eval-governance-and-uncertainty-budget

> **Em linguagem simples:** Intervalos de confiança binomiais ingênuos já cobrem 1–2 pontos percentuais, e confundidores de infraestrutura se somam ACIMA deles (pouco abaixo de 2 pp na faixa moderada, até 6 pp nos extremos). Até que a metodologia de recursos seja padronizada, trate vantagens não documentadas abaixo de 3 pontos percentuais com ceticismo — uma pequena liderança pode ser apenas uma VM maior.

### Teoria Completa e Raciocínio

As consequências práticas do ruído de infraestrutura vão muito além dos times de avaliação. Leaderboards de benchmarks influenciam diretamente contratos milionários de adoção de modelos, padrões de ferramentas de desenvolvimento e a percepção pública do avanço de fronteira — mas o rigor no relato ainda não acompanhou esse peso decisório. No cenário atual, uma liderança de 2 pontos percentuais num leaderboard pode refletir uma diferença genuína de capacidade ou simplesmente hardware mais potente, uma sandbox mais leniente, um horário mais favorável do dia, ou tudo isso junto. Sem configurações publicadas e padronizadas, quem olha de fora não consegue distinguir a causa sem arcar com o esforço de reproduzir ambos os modelos em condições idênticas.

A Anthropic define responsabilidades claras para três grupos do ecossistema. Primeiro, **laboratórios de IA** (como a própria Anthropic) devem tratar a configuração de recursos em evals agênticos como uma **variável experimental de primeira classe**, documentada e controlada com o mesmo rigor já exigido para formato de prompt ou temperatura de amostragem. Segundo, **mantenedores de benchmarks** devem ir além de publicar especificações recomendadas por tarefa (como o Terminal-Bench 2.0 já faz) e especificar explicitamente a **metodologia de aplicação** para fechar a brecha entre piso e teto. Terceiro, **consumidores de benchmarks** precisam recalibrar como leem a precisão reportada, reconhecendo que pequenas diferenças carregam muito mais incerteza do que casas decimais sugerem — especialmente porque alguns confundidores são difíceis de controlar por completo.

Para tornar esse ceticismo acionável, a Anthropic apresenta um orçamento quantitativo concreto de incerteza. Intervalos de confiança binomiais ingênuos sobre taxas de aprovação já variam de **1 a 2 pontos percentuais**. Crucialmente, os confundidores de infraestrutura **se somam acima** dessa incerteza amostral, e não dentro dela: na faixa moderada de configurações de recursos no Terminal-Bench, a dispersão observada fica **logo abaixo de 2 pontos percentuais**, enquanto nos extremos da faixa de alocação chega a **6 pontos percentuais**.

Reunindo esses fatores, chega-se à regra prática de decisão da Anthropic: **até que a metodologia de recursos seja padronizada, diferenças em leaderboards abaixo de 3 pontos percentuais merecem ceticismo até que a configuração do eval seja documentada e pareada.** Como os autores resumem sem rodeios: uma vantagem de poucos pontos pode sinalizar uma lacuna real de capacidade — ou pode ser apenas uma VM maior.

### Princípio e Regra

- **Trate Vantagens Não Documentadas <3 pp em Leaderboards como Não Comprovadas:** Exija configurações de infraestrutura documentadas e pareadas (piso, teto, semântica de aplicação, timeouts e agendamento) antes de agir com base em qualquer diferença abaixo de 3 pontos percentuais em benchmarks agênticos. *(Como a dispersão moderada de infraestrutura (<2 pp) se soma aditivamente sobre intervalos de confiança binomiais ingênuos de 1–2 pp (e os extremos chegam a 6 pp), diferenças abaixo de 3 pontos sem configuração pareada não separam capacidade do modelo de hardware.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Uma liderança de 2 pontos em um leaderboard pode refletir diferença genuína de capacidade, hardware mais potente, horário mais favorável do dia, ou ambos.
- Para laboratórios: tratar configuração de recursos em evals agênticos como variável experimental de primeira classe, documentada e controlada com o mesmo rigor que formato de prompt ou temperatura de amostragem.
- Para mantenedores de benchmarks: publicar especificações recomendadas de recursos E especificar a metodologia de aplicação.
- Para consumidores: até a metodologia de recursos ser padronizada, diferenças em leaderboards abaixo de 3 pontos percentuais merecem ceticismo até que a configuração do eval seja documentada e pareada.
- A dispersão na faixa moderada de recursos no Terminal-Bench fica logo abaixo de 2 pontos percentuais; intervalos de confiança binomiais ingênuos já cobrem 1–2 pontos percentuais; confundidores de infraestrutura se somam acima disso, não dentro; extremos chegam a 6 pontos percentuais ('ou pode ser apenas uma VM maior').

**O que inferimos para engenharia:**
- Na contratação corporativa de modelos, trocar de provedor apenas porque o Modelo B lidera o Modelo A por 1,5–2,5 pp num leaderboard agêntico público é estatisticamente injustificado, a menos que ambos sejam reavaliados lado a lado no mesmo harness de contêineres do comprador.
- Publicar um 'Eval Environment Card' (análogo a Model Cards) junto a cada submissão de benchmark — listando piso/teto, aplicação de cgroups, concorrência, taxa de erro de infra e datas de execução — resolve imediatamente a lacuna de verificação do consumidor.

*O Eval Environment Card e o gate de decisão de contratação abaixo são criações originais operacionalizando as três obrigações de stakeholders e a regra de ceticismo de <3 pp da Anthropic.*

### Exemplo Prático (Exemplo Criado para Ensino): Eval Environment Card e Gate de Ceticismo na Escolha de Modelos

- **Cenário:** Um fornecedor apresenta um novo modelo de código de fronteira exibindo vantagem de +2,3 pontos percentuais sobre seu modelo atual no Terminal-Bench 2.0, reportada como um único percentual sem detalhes de configuração dos contêineres.
- **Implementação:** Exija um Eval Environment Card completo antes de tratar qualquer alegação <3 pp como sinal; se estiver ausente ou incompatível, rode uma avaliação interna pareada no seu próprio harness calibrado.

```text
EVAL ENVIRONMENT CARD (REQUIRED WITH EVERY BENCHMARK CLAIM):
  benchmark        : "Terminal-Bench 2.0"
  prompt_and_temp  : "standard-v2 | temp=0.0"
  resource_floor   : "per-task spec (1x)"
  resource_ceiling : "3x per-task spec (hard cgroup v2 OOM kill)"
  infra_error_rate : "2.1% (reported separately from pass rate)"
  time_limits      : "per-task wall-clock; API latency logged separately"
  run_schedule     : "3 days x 3 UTC waves (interleaved A/B)"

PROCUREMENT GATE:
  IF |delta_pp| < 3.0 AND configs_not_documented_and_matched:
      STATUS = "UNPROVEN (inside binomial 1-2pp + infra <2pp uncertainty stack)"
      ACTION = "Run matched in-house eval before switching production models"
```

- **Resultado:** Evita migrações caras de modelo disparadas por diferenças de 2 pontos infladas por hardware e estabelece padrões auditáveis de paridade frente a alegações de fornecedores.

### Como Aplicar Passo a Passo

1. Registre especificações de recursos dos contêineres (piso + teto), semântica de aplicação, timeouts, concorrência e timestamps de execução no mesmo arquivo de configuração experimental que guarda prompt e temperatura.
2. Reporte taxas de erro de infraestrutura junto com taxas de aprovação e intervalos de confiança em todo relatório interno e externo de avaliação.
3. Ao consumir leaderboards externos, aplique um gate rigoroso de ceticismo a qualquer diferença abaixo de 3 pontos percentuais até que as configurações de runtime de ambas as execuções sejam documentadas e pareadas.
4. Ao manter um benchmark, publique regras explícitas de aplicação junto às especificações por tarefa para impedir que submissões vençam silenciosamente via VMs sem limite.

- **Onde usar:** Revisões de seleção de modelos, governança de leaderboards de benchmarks, anúncios de lançamento de laboratórios e padrões internos de reprodutibilidade de evals.
- **Quando evitar:** Não confunda a regra de ceticismo de <3 pp com a ideia de que diferenças de 1–2 pp NUNCA são reais — quando dois modelos são avaliados lado a lado sob infraestrutura pareada, calibrada, multi-dia e com tamanho amostral adequado, deltas menores podem se tornar estatisticamente detectáveis.
- **Verificação:** Confirme que todo documento interno de comparação de modelos inclui um Eval Environment Card e declara explicitamente se as pontuações comparadas compartilham aplicação idêntica de piso/teto.

### Trade-Offs

- **Confiar em deltas de leaderboard reportados por fornecedores vs. custear reavaliação interna pareada?** Reavaliação interna consome orçamento de API e tempo de cluster, mas evita decisões arquiteturais ou de fornecedor de múltiplos trimestres baseadas numa diferença de 2 pontos causada por uma VM maior.
- **Auditorias rigorosas em submissões de leaderboard vs. pontuações comunitárias autorreportadas rápidas?** Manifestos obrigatórios de configuração e aplicação padronizada tornam as submissões ligeiramente mais lentas, mas preservam a credibilidade do leaderboard ao impedir corridas armamentistas silenciosas de hardware.

### Erros Comuns e Anti-Padrões

- Citar uma liderança de 1,5%–2,5% em um leaderboard como prova decisiva de superioridade do modelo sem checar configurações de recursos dos contêineres ou regras de aplicação.
- Tratar intervalos de confiança binomiais ingênuos (1–2 pp) como a incerteza total de um eval agêntico ignorando a variância aditiva de infraestrutura.

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirma o Cap. 6 de FSA2: métricas de governança só conduzem a boas decisões de engenharia quando o próprio harness de medição é padronizado, versionado e protegido contra derivas confundidoras.
- **[extends] anthropic-claude-code-quality-postmortem** (eval-telemetry-and-regression-gates): Estende o ART-10 (postmortem do Claude Code da Anthropic): o comportamento do harness e da infraestrutura pode mover métricas reais e de benchmark independentemente dos pesos do modelo.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected Chart — Success rate vs infra error rate) — Taxa de Sucesso (Recompensa Média %) vs. Taxa de Erro de Infra (%) em Seis Restrições de Folga

- **O que mostra:** Um gráfico de barras pareado com eixos duplos plotando a Recompensa média (%) no Terminal-Bench 2.0 no eixo esquerdo (20%–80%, barras azuis) contra Erro de infra (%) no eixo direito (0%–7%, barras vermelhas) nas seis Restrições de folga de recursos testadas: `1x`, `1.5x`, `2x`, `3x`, `4x` e `Uncapped`.
- **Como ler:** Leia da esquerda para a direita conforme a folga do contêiner relaxa de piso=teto estrito (`1x`) até `Uncapped`. Compare a queda monotônica acentuada das barras vermelhas de erro de infra (5,8% em 1× -> ~3,3% em 1,5× -> ~3,0% em 2× -> 2,1% em 3× -> ~1,6% em 4× -> 0,5% em Uncapped) com a subida em duas fases das barras azuis de recompensa média (oscilando no ruído de 1× até 3× em p = 0,40, e então acelerando quase +4 pp de 3× até Uncapped para +6 pp de ganho total em p < 0,01).
- **Insight central:** 3× é o ponto de inflexão exato que separa ganhos de estabilidade de inflação de estratégia: antes de 3×, os erros de infra despencam ~2/3 (p < 0,001) enquanto a recompensa permanece no ruído (p = 0,40); após 3×, a recompensa sobe mais de duas vezes mais rápido do que os erros de infra restantes caem.

```text
Mean Reward (%) [Left]          Success rate vs infra error rate           Infra Error (%) [Right]
  80% |                                                                                | 7%
  70% |                                                                     [R]        | 6%
  65% |   [R][E]      [R]           [R]           [R]           [R]         [R]        | 5%
  60% |   [R][E]      [R]           [R]           [R]           [R]         [R]        | 4%
  50% |   [R][E]      [R][E]        [R][E]        [R]           [R]         [R]        | 3%
  40% |   [R][E]      [R][E]        [R][E]        [R][E]        [R]         [R]        | 2%
  30% |   [R][E]      [R][E]        [R][E]        [R][E]        [R][E]      [R]        | 1%
  20% +---[R][E]------[R][E]--------[R][E]--------[R][E]--------[R][E]------[R][e]-----+ 0%
            1x         1.5x          2x           3x            4x         Uncapped
        Infra: 5.8%   ~3.3%        ~3.0%         2.1%         ~1.6%         0.5%
        |<---- REGIME 1: Stability Zone ---->|   |<--- REGIME 2: Strategy Inflation --->|
        | Infra errors -3.7pp (p < 0.001)    |   | Infra -1.6pp vs Success ~+4pp       |
        | Score shift within noise (p = 0.40)|   | Total lift vs 1x: +6pp (p < 0.01)   |
        Legend: [R] = Mean reward (%)  |  [E]/[e] = Infra error (%)
```

### Architecture & Uncertainty Budget Diagram (Original Synthesis) — Aplicação de Contêineres em Dois Parâmetros e Pilha Aditiva de Incerteza em Leaderboards

- **O que mostra:** Esquerda: como separar `requests` do Kubernetes (piso garantido) de `limits` calibrados empiricamente (teto rígido) evita tanto tempestades de OOM em 1× quanto inflação de notas sem limite. Direita: como a variância moderada de infraestrutura (<2 pp) se soma ACIMA dos intervalos de confiança binomiais ingênuos (1–2 pp) estabelecendo o limiar de ceticismo de <3 pp (chegando a 6 pp nos extremos).
- **Como ler:** Compare verticalmente os três modos de aplicação de contêiner à esquerda para ver por que a faixa calibrada atinge o ponto ideal, e leia as barras empilhadas de incerteza à direita para entender por que diferenças não documentadas abaixo de 3 pontos percentuais não são confiáveis.
- **Insight central:** O ruído de infraestrutura não fica contido dentro das barras de erro binomiais — ele se soma acima delas, tornando a calibração em dois parâmetros e o relato completo da configuração obrigatórios para comparações agênticas confiáveis.

```text
CONTAINER ENFORCEMENT MODES                      ADDITIVE LEADERBOARD UNCERTAINTY STACK
-------------------------------------------      ------------------------------------------
1) Strict Pinned (1x Floor == 1x Ceiling)        [  Extreme infra spread: up to 6.0 pp    ]
   [===1x===]|<-- OOM kill on tiny spike!          (e.g., 1x strict vs Uncapped VM)
   Result: 5.8% infra errors (unstable)
                                                 ------------------------------------------
2) Calibrated Dual-Parameter Band (TARGET)       [  Moderate infra spread:  ~< 2.0 pp     ]
   [===1x===|---burst buffer---|] (3x kill)         + (stacks ON TOP, not within!)
   Result: 2.1% infra err, p=0.40 score noise    [  Naive binomial CI:       1.0 - 2.0 pp ]
                                                 ==========================================
3) Uncapped (No Hard Ceiling)                    ==> SKEPTICISM FLOOR:  < 3.0 pp delta
   [===1x===|----unlimited heavyweight----->         Do NOT trust undocumented leads <3pp
   Result: +6 pp inflation ('bigger VM')
```

## Regimes de Aplicação de Recursos em Evals Agênticos de Código (Evidência no Terminal-Bench 2.0)

| Dimensão | Fixado Estrito (1× Piso = Teto) | Faixa Calibrada em 2 Parâmetros (ex.: 1× / 3×) | Contêiner Sem Limite (Uncapped) |
| --- | --- | --- | --- |
| Parâmetros do runtime | Alocação garantida == teto rígido (margem zero para picos) | Alocação garantida = piso 1×; teto rígido separado = multiplicador calibrado (3× no TB 2.0) | Apenas piso garantido (ou nenhum); sem teto rígido de término |
| Taxa de erro de infra (TB 2.0) | 5,8% (até ~6% de falhas de pod no GKE por picos transitórios) | 2,1% (redução de ~dois terços frente a 1×, p < 0,001) | 0,5% (queda adicional de −1,6 pp abaixo de 3×) |
| Variação de nota vs. base 1× | Linha de base (porém frágil a rajadas) | Dentro do ruído estatístico (p = 0,40); estabiliza sem deixar mais fácil | +6 pontos percentuais no total (p < 0,01); quase +4 pp só acima de 3× |
| Impacto em estratégia e tarefas | Mata instalações pesadas (`bn-fit-modify` dá OOM ao instalar `pandas`/`scikit-learn`); premia abordagens só com stdlib | Preserva disciplina real de recursos enquanto evita OOMs transitórios espúrios | Destrava pilhas pesadas de força bruta, subprocessos caros e testes pesados (`rstan-to-pystan`, `compile-compcert`) |
| Veredito de reprodutibilidade | Ruim: diverge fortemente de leaderboards lenientes por ruído de OOM transitório | Recomendado: neutraliza ruído de infra preservando validade de construto quando o multiplicador é reportado | Enganoso se ocultado: infla pontuações ('VM maior') e arrisca instabilidade por vizinhos ruidosos no cluster |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#evaluation-methodology** (2026-02-05): Atualiza o Cap. 3 de AIE com evidência empírica de fev/2026 mostrando que benchmarks agênticos de código são testes de sistema ponta a ponta onde apenas a aplicação de recursos de contêiner desloca o Terminal-Bench 2.0 em +6 pontos percentuais (p < 0,01) e o SWE-bench em +1,54 pp (5× RAM), exigindo controle da configuração do runtime ao lado de prompt e temperatura.
- **[UPDATES] ai-engineering#evaluate-ai-systems** (2026-02-05): Atualiza o Cap. 4 de AIE com a receita de calibração em dois parâmetros da Anthropic (piso garantido por tarefa separado do teto rígido calibrado empiricamente — ex.: 3× no Terminal-Bench 2.0 cortando erros de infra de 5,8% para 2,1% em p < 0,001 com p = 0,40 de ruído na nota) e a regra de ceticismo de <3 pontos percentuais para diferenças não documentadas em leaderboards.
- **[CONFIRMS] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-02-05): Confirma o Cap. 6 de FSA2 sobre medição de características arquiteturais: um harness de avaliação não calibrado mistura confiabilidade do ambiente (OOM kills espúrios, banda de egress, latência por horário) com a capacidade medida, distorcendo decisões se as fronteiras de execução não forem explicitamente governadas.
- **[CONFIRMS] pragmatic-programmer#pragmatic-projects** (2026-02-05): Confirma a disciplina de testes e reprodutibilidade de PRAG em benchmarks agênticos de 2026: ambientes automatizados de teste precisam isolar e versionar variáveis ocultas de runtime (limites de contêiner, timeouts, concorrência, agendamento multi-dia) antes de times confiarem em notas de benchmark para decisões de produção.
