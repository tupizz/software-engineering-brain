# ART-21 · Agendamento de alto impacto para clusters de GPU

> Como o Ai2 substituiu uma fila de prioridades burlada por orçamentos hierárquicos de tempo de GPU, fair-share deslizante de 7 dias e contrato de time-slicing — entregando 98% da computação devida enquanto derrubou a espera p90 de debug de 2 horas para 30 segundos e reduziu reparos manuais em 74%.

- **Autor / Organização:** Jeremy Tryba · Ai2
- **Publicado em:** 2026-10-09
- **Trilha:** Engenharia de Performance
- **Fonte Original:** https://allenai.org/blog/impactful-scheduling
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/ai2-impactful-gpu-cluster-scheduling
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 14/18 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Sob sobredemanda de 2 a 3 vezes em milhares de GPUs H100/B200/B300, o agendamento baseado em prioridades com preempção opcional degenerou em uma tragédia dos comuns: 100% dos jobs declaravam prioridade HIGH, pesquisadores estacionavam jobs no-op ('squatting') para evitar filas de horas ao depurar, monopólios estáticos de GPU deixavam hardware ocioso na sazonalidade da pesquisa e engenheiros de plantão gastavam a maior parte do tempo negociando desligamentos manuais de jobs não preemptíveis em hosts defeituosos.
- **Público-alvo:** Engenheiros de infraestrutura de ML, arquitetos de clusters de GPU/HPC, líderes de engenharia de plataforma, SREs operando frotas de treinamento distribuído e gestores de engenharia de pesquisa governando orçamentos compartilhados de computação.
- **Argumento central:** Quando a demanda de computação supera a oferta em 2 a 3 vezes, agendamento é um problema de desenho de mecanismos econômicos, não apenas ajuste de filas. Substituir prioridades gratuitas e monopólios estáticos de hardware por orçamentos hierárquicos de tempo de GPU, fair-share em janela deslizante de 7 dias, preenchimento gratuito não alocado e contrato de time-slicing com tempo mínimo limitado alinha incentivos individuais ao impacto organizacional — tornando burlar o sistema mais caro do que debater orçamento de forma honesta, mantendo 98% de ocupação e automatizando a manutenção de hosts.
- **Progressão:** O artigo estabelece a pirâmide de quatro métricas de infraestrutura do Ai2 (Disponibilidade → Ocupação → Impacto → Utilização), diagnostica as patologias do agendamento por prioridade como tragédia dos comuns, apresenta orçamentos hierárquicos proporcionais de tempo de GPU ('orçamentos, não agendas'), combina-os com fair-share hierárquico em janela deslizante e um contrato de agendamento em 6 etapas com tempo mínimo, valida parâmetros via simulação de eventos discretos antes do rollout cluster a cluster, reporta métricas de 30 dias em produção e examina com franqueza atritos de adoção, regressões em sessões interativas com estado, risco de fragmentação de capacidade e a próxima fronteira (utilização).

### Como Explicar para Humanos

Pense em um cluster compartilhado de GPUs como uma cozinha industrial com 3 vezes mais chefs do que fogões. Dar a todos um carimbo gratuito de 'URGENTE' faz todo pedido virar urgente; entregar fogões privados permanentes a cada chef deixa metade das bocas frias enquanto outro espera. O Ai2 resolveu isso distribuindo orçamentos semanais de horas de fogão em vez de fogões permanentes, deixando qualquer um usar bocas vazias de graça se puder sair imediatamente e exigindo que todo chef declare uma fatia mínima protegida (limitada a 8 horas) para que os pratos rodem com justiça e fogões quebrados sejam consertados automaticamente.

### Como Operacionalizar em LLMs

Aplique este framework sempre que projetar ou auditar agendadores multi-tenant de GPU ou computação em lote sob demanda >1×: separe estratégia de recursos (orçamentos hierárquicos de tempo gerenciados por líderes com contexto) do despacho em tempo real (fair-share em janela deslizante de 7 dias), exija que todo job protegido pague orçamento e declare um `min_runtime` limitado (ex.: <=8h) mais flag `resumable`, mantenha ocupação perto de 100% via preenchimento não alocado gratuito e preemptível (`min_runtime=0`), restrinja prioridades estritamente ao escopo interno do time, valide parâmetros de soma zero em um simulador de eventos discretos incluindo jobs curtos sintéticos de debug, exponha a métrica exata de ordenação da fila em painéis e desacople sessões interativas com estado para infraestrutura CPU/restaurável.

## Princípios Centrais

- **Otimize a Pirâmide de Computação na Ordem Certa:** A infraestrutura de GPU se constrói sequencialmente da Disponibilidade (hardware saudável), para Ocupação (tempo atribuído), para Impacto (workloads de maior valor escolhidos) e finalmente Utilização (eficiência ativa da GPU durante a execução).
- **Torne Burlar Mais Caro do que Debater Orçamento:** Qualquer privilégio gratuito de agendamento (prioridade HIGH sem custo, preempção opcional) será levado ao máximo por usuários racionais; cobre cada hora-GPU protegida de um orçamento de time para que squatting e inflação prejudiquem diretamente quem abusa.
- **Aloque Orçamentos de Tempo, Não Monopólios Estáticos de GPU:** Atribuir GPUs físicas fixas cria vales ociosos na sazonalidade da pesquisa; orçamentos hierárquicos proporcionais de tempo em janela deslizante preservam senso de dono estratégico enquanto permitem que times com demanda em rajada recuperem capacidade não usada.
- **Troque Proteção Limitada por Preemptibilidade Universal:** Substituir preempção opcional por um contrato de tempo mínimo limitado (ex.: <=8h) garante progresso concreto aos pesquisadores enquanto dá ao agendador o poder de convergir o fair-share e drenar hosts com falha automaticamente.
- **Simule Políticas de Soma Zero com Casos de Borda Sintéticos:** Como o agendamento redistribui computação finita, reproduza traces históricos junto com workloads sintéticos sub-representados (como jobs curtos de debug) em um simulador de eventos discretos antes de lançar novos parâmetros de política.
- **Exponha a Métrica Exata de Ordenação da Fila para Acabar com Teorias Folclóricas:** Algoritmos opacos de agendamento geram frustração e gambiarras; sessões ao vivo combinadas com painéis que mostram a métrica exata de ordenação da fila e o consumo do orçamento transformam atrito operacional em discussões transparentes de trade-off.

---

## 1. A Pirâmide de Quatro Métricas de Computação e a Tragédia dos Comuns em Filas de Prioridade

- **Seção original:** Introduction, Overcommitting & Tragedy of the commons
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/ai2-impactful-gpu-cluster-scheduling#metrics-pyramid-and-commons-pathologies

> **Em linguagem simples:** O Ai2 gerencia milhares de GPUs onde a demanda dos pesquisadores é 2 a 3 vezes maior que a oferta. O antigo agendador por prioridade com preempção opcional quebrou porque prioridade HIGH gratuita e slots não preemptíveis incentivaram 100% de inflação de prioridade, squatting de GPUs com jobs no-op e negociações constantes de plantão para reparar máquinas defeituosas.

### Teoria Completa e Raciocínio

O time de Infraestrutura de IA do Ai2 estrutura a capacidade de treinamento distribuído em larga escala como uma pirâmide de quatro métricas que se apoiam em sequência: Disponibilidade (a base: com que frequência o hardware está saudável e pronto para trabalho), Ocupação (fração do tempo disponível atribuída a um workload específico), Impacto (com que frequência os workloads mais valiosos são escolhidos para receber recursos) e Utilização (o topo: fração da capacidade da GPU efetivamente usada ao longo da vida de um workload). Com disponibilidade e ocupação já altas, o time mirou o Impacto — transformando quem recebe computação de uma disputa operacional caso a caso em um processo administrativo transparente de orçamento.

A escala operacional torna erros de agendamento muito caros: o Ai2 opera milhares de GPUs NVIDIA H100, B200 e B300 organizadas em clusters de 88 a 1024 GPUs, atendendo cerca de 150 pesquisadores internos no fluxo completo de treinamento de LLMs e VLMs, simulação de aprendizado por reforço (RL) para robótica e pós-treinamento para casos de uso agênticos científicos. A demanda supera cronicamente a oferta: a qualquer instante, workloads submetidos requisitam 2 a 3 vezes mais GPUs do que existem, ou seja, cada hora-GPU disponível tem 2 a 3 workloads competindo por ela.

No agendador legado baseado em prioridades, workloads podiam optar por não serem preemptíveis até um limite de GPUs concorrentes por time, enquanto workloads preemptíveis podiam exceder esse limite em GPUs ociosas. Essa estrutura gerou três patologias previsíveis: (1) 'squatting' de GPU — pesquisadores estacionavam workloads no-op aos quais podiam se conectar depois porque lançar workloads de depuração em tempo real tinha latência de fila alta demais; (2) inflação de prioridade — 100% dos workloads agendados acabaram usando prioridade HIGH, matando de fome os níveis inferiores; e (3) desgaste pesado no plantão — como a preempção era opcional, engenheiros de plantão gastavam a maior parte do tempo de resposta a chamados negociando desligamentos organizados de workloads não preemptíveis rodando em hosts com problemas conhecidos de manutenção.

Tentativas iniciais de remendar o sistema — controle mais rígido sobre quem marcava prioridade e contornos ao agendador via monopólios explícitos de GPU para projetos importantes — atacavam sintomas, não incentivos. A causa raiz era uma clássica 'tragédia dos comuns': indivíduos racionais competindo por um recurso escasso compartilhado maximizavam resultados locais às custas do resultado global e da saúde da infraestrutura. Como Jeremy Tryba destaca citando o artigo de 2011 de Ghodsi et al. sobre Dominant Resource Fairness (DRF), essa dinâmica econômica atravessa gerações de hardware: quando uma empresa de buscas concedia máquinas dedicadas apenas a jobs que garantissem alta utilização, usuários logo espalharam loops infinitos no código para inflar artificialmente a utilização. Usuários sempre conhecem o valor dos próprios jobs melhor que a organização e vão esconder esse valor ou reter recursos sempre que as regras premiarem esse comportamento.

### Princípio e Regra

- **Diagnostique Patologias de Fila como Falhas de Incentivo:** Antes de endurecer políticas de prioridade ou adicionar exceções manuais em um cluster sobredemandado, audite o que usuários racionais ganham de graça — qualquer privilégio sem custo (prioridade HIGH, dispensa de preempção, limiares de utilização) será explorado até colapsar. *(Fiscalização manual de regras não consegue vencer o interesse próprio racional sob demanda 2–3× maior que a oferta; apenas desenho de mecanismos que precifique garantias escassas restaura a eficiência global.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Pirâmide de quatro métricas da base ao topo: Disponibilidade -> Ocupação -> Impacto -> Utilização.
- Hardware e escala: milhares de GPUs NVIDIA H100, B200 e B300 em clusters de 88 a 1024 GPUs atendendo ~150 pesquisadores internos em treinamento de LLM/VLM, simulação de RL para robótica e pós-treinamento agêntico científico, com demanda 2–3× superior às GPUs disponíveis a qualquer momento.
- O agendador antigo permitia dispensar preempção até um limite concorrente por time (com jobs preemptíveis excedendo o limite em GPUs ociosas), gerando squatting de GPU (jobs no-op pela alta latência para debug), 100% dos jobs usando prioridade HIGH (matando níveis menores de fome) e plantonistas gastando a maior parte do tempo de resposta negociando desligamentos em hosts com manutenção pendente.
- Cita a anedota de Ghodsi et al. (2011) em Dominant Resource Fairness: uma empresa de buscas dava máquinas dedicadas só a jobs de alta utilização, levando usuários a inserir loops infinitos no código para inflar artificialmente a utilização.

**O que inferimos para engenharia:**
- Medir Ocupação separadamente de Utilização é essencial porque um cluster pode reportar 98% de ocupação enquanto a utilização real de FLOPs está destruída por jobs no-op estacionados ou I/O travado — mascarando desperdício massivo.
- Categorizar chamados de plantão (marcando tickets gastos negociando drenagem de jobs) fornece um sinal quantitativo objetivo de que a preempção opcional está corroendo a confiabilidade da plataforma.

*A rubrica de auditoria de patologias de incentivo abaixo é um artefato diagnóstico original traduzindo as observações do Ai2 em consultas concretas de telemetria para qualquer plataforma compartilhada de computação.*

### Exemplo Prático (Exemplo Criado para Ensino): Auditoria Diagnóstica de Patologias de Incentivo em Cluster de GPU

- **Cenário:** Seu time de plataforma de ML opera um cluster de 512 GPUs com sobredemanda de 2,5×. A ocupação parece saudável em 96%, mas pesquisadores reclamam que jobs de debug levam horas e SREs estão afogados em tickets de manutenção de hardware.
- **Implementação:** Instrumente as quatro camadas da pirâmide de computação e execute quatro checagens de patologia: entropia das faixas de prioridade, alocações longas com utilização mínima de SM (proxy de squatting), latência p90 de fila para jobs pequenos e fração de chamados de plantão travados em drenagem de hosts não preemptíveis.

```text
CLUSTER PATHOLOGY DIAGNOSTIC CHECKLIST:
1. Priority Inflation Check:
   share_high_priority = jobs_scheduled[priority == 'HIGH'] / total_jobs_scheduled
   # Red flag: > 80% (Ai2 hit 100%, starving all lower tiers)

2. Squatting Proxy Check:
   squat_gpu_hours = sum(gpu_hours where sm_util < 5% and duration > 30m)
   # Correlate with p90 queue wait of jobs requesting <= 8 GPUs & <= 15m runtime

3. Maintenance Toil Check:
   drain_negotiation_ratio = oncall_minutes_draining_non_preemptible / total_oncall_ticket_minutes
   # Red flag: > 25% (Ai2 saw > 50% of ticket response time)

4. Pyramid Separation Report:
   Availability (healthy_gpus / total_gpus) -> Occupancy (assigned / available)
   -> Impact (% owed hours delivered to funded priorities) -> Utilization (active_compute / assigned)
```

- **Resultado:** Expõe modos ocultos de falha de tragédia dos comuns atrás de um número enganoso de 96% de ocupação, dando à liderança evidência objetiva para substituir filas de prioridade por fair-share orçamentado.

### Como Aplicar Passo a Passo

1. Reporte Disponibilidade, Ocupação, Impacto e Utilização como quatro métricas separadas de primeiro nível — nunca confunda ocupação com utilização ou impacto de pesquisa.
2. Meça a distribuição de níveis de prioridade entre jobs agendados para detectar inflação de prioridade antes que faixas menores sofram inanição silenciosa.
3. Correlacione jobs longos de baixíssima utilização com a latência de fila de jobs pequenos para identificar se pesquisadores estão fazendo squatting por causa de debug lento.
4. Acompanhe horas de plantão gastas coordenando desligamentos manuais em hosts degradados para quantificar o custo operacional oculto de jobs não preemptíveis.

- **Onde usar:** Qualquer ambiente multi-tenant de computação em lote (GPU, TPU ou HPC) onde a demanda agregada supera consistentemente 1,2× da capacidade disponível.
- **Quando evitar:** Clusters subutilizados (<60% de ocupação) onde esperas em fila são quase zero e filas FIFO simples ou prioridades grosseiras não geram contenção nem comportamento oportunista.
- **Verificação:** Confirme que o painel de infraestrutura separa as quatro métricas da pirâmide e sinaliza colapso de prioridades (>80% no topo), alocações estacionadas ociosas e carga de chamados de drenagem manual.

### Trade-Offs

- **Policiamento mais rígido de prioridades vs. redesenhar os incentivos do agendador?** Policiar prioridades é rápido de tentar, mas cria atrito administrativo permanente e escalação social; redesenhar incentivos exige investimento inicial de engenharia, mas escala com limpeza sem fiscais humanos em cada job.
- **Permitir dispensa de preempção em treinos críticos vs. preemptibilidade universal limitada?** Dispensar preempção conforta donos de jobs no curto prazo, mas deixa jobs isolados travarem manutenção em nós defeituosos e bloquearem pares por semanas; preemptibilidade universal após fatia protegida exige checkpointing retomável, mas destrava reparos automatizados.

### Erros Comuns e Anti-Padrões

- Vincular recompensas de hardware dedicado diretamente a limiares brutos de utilização, o que convida a manipulação pela Lei de Goodhart (como o preenchimento com loops infinitos relatado por Ghodsi et al.).
- Celebrar alta ocupação de cluster (>95%) sem verificar se jobs no-op em squatting ou filas infladas com prioridade HIGH estão sufocando workloads de alto impacto ou jobs curtos de debug.

### Conexões no Cérebro

- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Mostra como uma pirâmide de governança em camadas (Disponibilidade -> Ocupação -> Impacto -> Utilização) evita manipulação local de métricas em infraestrutura compartilhada de IA.
- **[extends] ai-engineering** (ai-architecture-user-feedback): Estende discussões de arquitetura de plataforma de AIE para a economia de clusters multi-tenant de treinamento onde incentivos dos usuários moldam a vazão real.

---

## 2. Orçamentos, Não Agendas: Propriedade Hierárquica de Tempo de GPU e Governança

- **Seção original:** Budgets not schedules
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/ai2-impactful-gpu-cluster-scheduling#hierarchical-gpu-time-budgets

> **Em linguagem simples:** Dar aos times monopólios permanentes sobre GPUs físicas corrige incentivos, mas desperdiça hardware sempre que o ciclo de pesquisa desacelera. Em vez disso, o Ai2 deu aos líderes uma árvore hierárquica de orçamentos proporcionais de tempo de GPU — fazendo gestores pensarem como investidores, cobrando todo pedido protegido de um orçamento real e delegando trade-offs ao gestor mais próximo do trabalho.

### Teoria Completa e Raciocínio

A cura clássica para a tragédia dos comuns é privatizar o recurso compartilhado: donos cuidam melhor da propriedade que controlam. O Ai2 tentou inicialmente uma versão disso entregando monopólios físicos de GPU para times prioritários, mas o grão era grosseiro demais. A demanda de pesquisa é intrinsecamente sazonal — times oscilam entre preparação de dados, escrita de código, depuração e grandes rodadas de treinamento. Sempre que o dono de um monopólio não tinha jobs prontos, suas GPUs reservadas ficavam ociosas enquanto outro time esperava na fila. Os engenheiros de infraestrutura acabavam resolvendo manualmente um problema da mochila (knapsack) dinâmico, tentando encaixar necessidades científicas mutáveis em agendas estáticas de hardware.

O salto conceitual foi transferir a propriedade de GPUs físicas para uma fatia proporcional de tempo de GPU. Como prever a demanda exata futura exigiria saber antecipadamente o resultado de experimentos científicos inéditos, a demanda não pode ser prevista com precisão. A prioridade estratégica entre esforços de pesquisa, porém, pode ser debatida e financiada de antemão. A liderança deixa de microgerenciar filas operacionais e passa a pensar como investidores: antes mesmo de os workloads existirem, decide como financiar cada frente de pesquisa com tempo de GPU segundo seu julgamento de impacto provável.

No modelo hierárquico de orçamento do Ai2 (ilustrado no diagrama concêntrico do artigo), 100% da Capacidade do Cluster é dividida entre programas de topo — por exemplo, Programa A (70%), Programa B (20%) e Programa C (10%) — e cada programa subdivide sua fatia entre projetos folha: o Programa A destina 50% ao Projeto A1 (35% do cluster total), 30% ao Projeto A2 (21%) e 20% ao Projeto A3 (14%); o Programa B destina 80% ao Projeto B1 (16%) e 20% ao B2 (4%); o Programa C destina 100% ao Projeto C1 (10%). Assim, o Projeto A1 sabe que possui um direito garantido a 35% da capacidade total independentemente de quantos outros projetos estejam na fila em outros ramos.

Fundamentalmente, nada mais é gratuito: toda requisição de tempo de GPU precisa ser financiada por um orçamento ou abre mão da proteção contra preempção. No sistema antigo, prioridade HIGH e limites concorrentes não preemptíveis não tinham custo de oportunidade; com orçamentos, um workload de squatting queima diretamente a alocação do próprio time sem produzir nada. A estratégia explícita do Ai2 é tornar burlar o agendador mais caro do que participar honestamente do debate por um orçamento maior. Para que esse processo funcione bem, há revisões frequentes e as decisões ficam com quem tem mais contexto sobre os trade-offs: dentro de um projeto decide o pesquisador líder; dentro de um programa de pesquisa decide o investigador principal (PI); entre programas decide o gerente líder de programa ou o CEO.

### Princípio e Regra

- **Financie Fatias Proporcionais de Tempo nos Nós com Melhor Contexto:** Substitua reservas estáticas de hardware por uma árvore hierárquica de orçamentos percentuais de tempo de GPU somando 100% em cada ramo, e delegue o rebalanceamento orçamentário ao gestor mais próximo de cada fronteira de trade-off. *(Fatias proporcionais de tempo desacoplam financiamento estratégico da demanda diária volátil, eliminam monopólios físicos ociosos e internalizam o custo de jobs desperdiçadores dentro do próprio time que os submeteu.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Atribuir monopólios de GPU falhou pela sazonalidade da pesquisa (GPUs ociosas enquanto outros times esperam), forçando a equipe de infraestrutura a resolver manualmente um problema da mochila em agenda estática.
- A demanda futura não pode ser prevista com precisão porque depende de resultados de experimentos científicos inéditos, enquanto a prioridade estratégica entre esforços pode ser debatida antecipadamente ('pensar como investidores').
- O diagrama hierárquico proporcional mostra Capacidade do Cluster 100%: Programa A 70% (Projeto A1 50% -> 35% total, A2 30% -> 21%, A3 20% -> 14%), Programa B 20% (Projeto B1 80% -> 16%, B2 20% -> 4%), Programa C 10% (Projeto C1 100% -> 10%).
- Todo pedido precisa ser financiado por orçamento ou perde proteção contra preempção ('nada é de graça'); squatting gasta orçamento do time à toa; a estratégia é tornar burlar mais caro que debater honestamente por orçamento maior.
- Governança localizada por contexto: dentro de um projeto -> pesquisador líder; dentro de um programa -> investigador principal; entre programas -> gerente líder de programa ou CEO.

**O que inferimos para engenharia:**
- Como porcentagens irmãs sempre somam 100% do nó pai, adicionar ou expandir hardware no cluster (ex.: ativar um novo pod B200) escala automaticamente o direito efetivo de horas-GPU de cada projeto sem renegociar cotas absolutas.
- Cadências frequentes e previsíveis de revisão orçamentária são uma válvula de escape estrutural: se pesquisadores sentirem que revisões são raras ou opacas, voltarão a estocar recursos ou buscar contornos mesmo sob o modelo de orçamentos.

*A especificação YAML da árvore orçamentária e o validador abaixo são uma criação original implementando o modelo hierárquico concêntrico do Ai2 com donos de decisão explícitos.*

### Exemplo Prático (Exemplo Criado para Ensino): Especificação de Árvore Hierárquica de Orçamento de Tempo de GPU e Resolvedor de Fatias

- **Cenário:** Um laboratório de pesquisa em IA com três programas quer traduzir a estratégia executiva de pesquisa em alocações legíveis pelo agendador sem reservar nós físicos fixos.
- **Implementação:** Armazene a árvore de alocação em configuração versionada com papéis explícitos de decisão em cada nível e um validador de CI garantindo que cada grupo de irmãos some 100% e calculando o direito global de cada folha.

```text
cluster_budget:
  owner: "CEO / Lead Program Manager"
  total_share: 1.00
  programs:
    - id: program-a
      owner: "PI - Foundation Models"
      share: 0.70
      projects:
        - { id: project-a1, owner: "Lead Researcher A1", share: 0.50 } # effective: 35%
        - { id: project-a2, owner: "Lead Researcher A2", share: 0.30 } # effective: 21%
        - { id: project-a3, owner: "Lead Researcher A3", share: 0.20 } # effective: 14%
    - id: program-b
      owner: "PI - Robotics"
      share: 0.20
      projects:
        - { id: project-b1, owner: "Lead Researcher B1", share: 0.80 } # effective: 16%
        - { id: project-b2, owner: "Lead Researcher B2", share: 0.20 } # effective: 4%
    - id: program-c
      owner: "PI - Science Agents"
      share: 0.10
      projects:
        - { id: project-c1, owner: "Lead Researcher C1", share: 1.00 } # effective: 10%
# Invariant: sum(program.share) == 1.00 AND for each program, sum(project.share) == 1.00
# Effective leaf share = parent_share * leaf_share (immune to sibling queue depth elsewhere)
```

- **Resultado:** Mudanças estratégicas de computação viram edições auditáveis de configuração aprovadas pelo dono organizacional certo, eliminando chamados ad-hoc para infraestrutura e garantindo a fatia global exata de cada projeto.

### Como Aplicar Passo a Passo

1. Modele os programas e projetos da organização como uma árvore hierárquica em que os filhos de cada nó declaram pesos proporcionais somando 100%.
2. Defina um responsável explícito por decisão em cada nível (pesquisador líder no projeto, PI no programa, gerente de programa ou executivo entre programas).
3. Imponha contabilização orçamentária em todas as requisições protegidas contra preempção — eliminando flags gratuitas de prioridade que burlem o orçamento.
4. Estabeleça uma cadência recorrente e leve de revisão orçamentária para que os times ajustem pesos com transparência conforme experimentos avançam ou mudam de rumo.

- **Onde usar:** Clusters multi-time de P&D, treinamento de ML e simulação onde workloads têm sazonalidade imprevisível e a importância estratégica varia entre programas.
- **Quando evitar:** Frotas de inferência em produção em tempo real com SLAs rígidos de latência onde isolamento físico ou réplicas dedicadas reservadas são obrigação contratual ou regulatória.
- **Verificação:** Verifique se todo job protegido no cluster aponta para um nó folha de orçamento, se pesos irmãos somam 100% em todos os níveis da árvore e se nenhum job sem orçamento consegue proteção contra preempção.

### Trade-Offs

- **Orçamentos proporcionais de tempo vs. reservas físicas estáticas de GPU?** Reservas estáticas garantem acesso imediato sem fila para o dono, mas degradam fortemente a ocupação do cluster em períodos de baixa; orçamentos proporcionais de tempo mantêm ~98% de ocupação e suportam rajadas, exigindo que jobs tolerem fila e preempção.
- **Alocação centralizada só na diretoria vs. árvore orçamentária hierárquica delegada?** Alocação centralizada cria gargalo na diretoria sobre trade-offs de projeto que ela não tem contexto para julgar; delegação hierárquica deixa a liderança definir apostas macro de programa enquanto PIs e líderes de pesquisa realocam rápido dentro dos próprios orçamentos.

### Erros Comuns e Anti-Padrões

- Criar silos permanentes de GPUs físicas para projetos prioritários, forçando engenheiros de infraestrutura a atuar como solucionadores humanos do problema da mochila enquanto GPUs ociosas irritam times na fila.
- Manter uma porta de escape 'VIP sem orçamento' que permita jobs urgentes pularem a contabilização orçamentária, recriando rapidamente 100% de inflação de prioridade.

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (architecture-decisions): Reforça empurrar decisões de alocação de recursos para o nível organizacional com maior contexto enquanto codifica restrições globais estruturalmente.
- **[confirms] arch-hard-parts** (no-best-practices): Demonstra por que 'privatizar os comuns' via monopólios estáticos de GPU trouxe trade-offs fatais de sazonalidade e exigiu evoluir para propriedade de orçamentos de tempo.

---

## 3. Fair-Share Hierárquico em Janela Deslizante e o Contrato de Time-Slicing

- **Seção original:** Fair-share & The scheduling contract
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/ai2-impactful-gpu-cluster-scheduling#fair-share-and-scheduling-contract

> **Em linguagem simples:** Orçamentos só funcionam quando aplicados dinamicamente ao longo do tempo. O Ai2 combinou um agendador fair-share hierárquico com janela deslizante de 7 dias (com backfill gratuito e preemptível para GPUs ociosas) e um contrato de agendamento exigindo que cada job declare um tempo mínimo limitado para que treinos longos rotacionem com justiça e hosts com defeito drenem automaticamente.

### Teoria Completa e Raciocínio

Para transformar orçamentos definidos por gestores em decisões de despacho em tempo real, o Ai2 acoplou sua ferramenta de orçamento a um agendador fair-share hierárquico. Jeremy Tryba destaca explicitamente que o algoritmo vem de uma linhagem consolidada — remontando ao Hadoop Fair Scheduler (2009) e em uso ativo hoje no SLURM Fair Tree e no YARN Fair Scheduler — enquanto a novidade do Ai2 está nas entradas: a árvore espelha a estrutura real dos programas de pesquisa e os pesos são orçamentos definidos por gestores em vez de cotas estáticas.

O agendador acompanha a ocupação real em uma janela deslizante de lookback (padrão de 7 dias) e ordena workloads de alocações subutilizadas acima de alocações superutilizadas conforme a razão entre ocupação real e tempo alocado. Ao longo de uma semana, todo grupo com demanda suficiente converge para seu tempo de GPU financiado. Para times com carga em rajadas, o ganho percebido é enorme — o pesquisador Chris Clark relatou que 'o novo agendador faz parecer que temos 30% a mais de computação', pois momentos sem usar o teto concorrente não perdem mais aquela computação para sempre; o time pode depois estourar acima da sua alocação média e ser agendado rápido sem preempção para recuperar esse crédito.

Para manter a ocupação perto de 100% mesmo quando projetos financiados não têm jobs prontos, o agendador separa duas classes explícitas de ocupação: Ocupação Alocada (cobrada de um orçamento, impacta o cálculo de fair-share e fica protegida de preempção durante a janela de tempo mínimo) e Ocupação Não Alocada (acionada definindo tempo mínimo igual a zero; gratuita, não cobrada de nenhum orçamento e preemptível desde o início por qualquer pedido alocado). Isso mantém as GPUs cheias e impede que times recusem ciclos ociosos gratuitos.

O fair-share sozinho ainda falha no treinamento distribuído porque jobs rodam por horas, dias ou semanas — deixando um job monopolizar GPUs tempo demais, travando a convergência justa, viabilizando squatting e bloqueando reparos de hardware. O Ai2 resolveu isso com um 'contrato de agendamento' que adiciona time-slicing em um ciclo de vida de 6 etapas: (1) o workload é submetido declarando seu tempo mínimo (menor ocupação necessária para progresso útil, com teto de 8 horas) e se é retomável (`resumable`); (2) é agendado pelo algoritmo fair-share ponderado pela razão entre ocupação real e tempo alocado na janela de lookback; (3) executa protegido pelo seu tempo mínimo, cobrado da alocação; (4) continua rodando (também cobrado) enquanto suas alocações continuarem priorizando-o sobre outros; (5) pode ser preemptido e reenfileirado automaticamente voltando à etapa 2; e (6) termina e libera os recursos. Além da justiça, o contrato gerou um ganho operacional inesperado: hosts com falha drenam workloads automaticamente ao atingirem o tempo mínimo, automatizando reparos e reduzindo em 74% os reparos que exigem humano no loop.

### Princípio e Regra

- **Combine Fair-Share Deslizante com Time-Slicing de Tempo Mínimo Limitado:** Aplique orçamentos hierárquicos em uma janela deslizante de vários dias (ex.: 7 dias), ofereça backfill não alocado gratuito (`min_runtime=0`) e exija que todo job protegido aceite preempção após decorrer sua fatia mínima declarada de progresso. *(Janelas deslizantes deixam times em rajada recuperarem períodos ociosos sem desperdiçar hardware, backfill gratuito mantém ocupação perto de 100% e proteção limitada destrava convergência justa e drenagem automática de hosts.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Linhagem algorítmica: fair-share hierárquico em janela de tempo remonta ao Hadoop Fair Scheduler (2009) e segue ativo no SLURM Fair Tree e no YARN Fair Scheduler; a novidade do Ai2 é alimentar uma árvore de programas de pesquisa com pesos de orçamentos definidos por gestores.
- Janela deslizante padrão de lookback é de 7 dias; ordena workloads de alocações subutilizadas acima de superutilizadas pela razão entre ocupação real e tempo alocado.
- Citação de Chris Clark: 'O novo agendador faz parecer que temos 30% a mais de computação', pois times com carga em rajadas podem estourar o limite de alocação depois e recuperar capacidade não usada em vez de perder permanentemente o teto concorrente ocioso.
- Duas classes de ocupação: Ocupação Alocada (cobrada do orçamento, afeta fair-share, protegida no tempo mínimo) vs. Ocupação Não Alocada (`min_runtime = 0`, gratuita, desprotegida desde o início, preemptível por qualquer pedido alocado).
- Ciclo de vida em 6 etapas do contrato: submeter (`min_runtime` + flag `resumable`) -> agendar pela razão fair-share -> rodar protegido e cobrado pelo `min_runtime` -> continuar rodando e cobrado enquanto priorizado -> preemptir e reenfileirar na etapa 2 -> concluir e liberar.
- Hosts defeituosos drenam workloads automaticamente ao atingirem o tempo mínimo, reduzindo reparos que exigem humano no loop em 74%.

**O que inferimos para engenharia:**
- Escolher o `min_runtime` certo equilibra o overhead de checkpoint contra a responsividade da fila: se um treino grava checkpoints a cada 30–60 minutos, configurar `min_runtime` em 2–4 horas consolida vários checkpoints enquanto permite rebalanceamento rápido.
- Workloads não retomáveis (`resumable=false`) muito longos correm maior risco de perder trabalho se preemptidos após o `min_runtime`; expor explicitamente a flag `resumable` incentiva times a investir em checkpoint e retomada automatizados.

*A máquina de estados do contrato de agendamento e a especificação de submissão abaixo são uma criação original codificando o ciclo de vida em 6 etapas do Ai2 e a regra de drenagem automática de hosts.*

### Exemplo Prático (Exemplo Criado para Ensino): Ciclo de Vida do Contrato de Agendamento e Avaliador de Drenagem Automática de Host

- **Cenário:** Um agendador de cluster precisa despachar tanto treinos de LLM de 256 GPUs de vários dias quanto jobs oportunistas de backfill enquanto drena com segurança um nó marcado com erros de NVLink/ECC sem acordar um engenheiro de plantão.
- **Implementação:** Exija os campos `min_runtime` (0..8h) e `resumable` na submissão, calcule a razão hierárquica de fair-share em 7 dias para ordenação da fila e dispare preempção automática de drenagem em hosts isolados com defeito no instante em que `elapsed >= min_runtime`.

```text
# Job Submission Contract
job_spec:
  budget_node: "program-a/project-a1"  # 35% global cluster share
  gpus: 64
  min_runtime_minutes: 240             # Protected 4h slice (cap: 480m; 0 = free unallocated)
  resumable: true                      # Auto-requeue on preemption
  intra_team_priority: high            # Sorts ONLY within project-a1

# Scheduler Core Loop (6-Step Contract + Auto-Drain)
def fair_share_score(budget_node, window_days=7):
    return actual_allocated_gpu_hours(budget_node, window_days) / target_gpu_hours(budget_node, window_days)

def is_preemptible(job, host_unhealthy):
    if job.min_runtime_minutes == 0:
        return True  # Unallocated occupancy: free & immediately preemptible
    if job.elapsed_minutes < job.min_runtime_minutes:
        return False # Protected progress window
    if host_unhealthy:
        return True  # Automatic drain -> requeue if job.resumable else fail cleanly
    return exists_higher_priority_queued_job(lower_fair_share_score_than=job.budget_node)
```

- **Resultado:** Treinos longos garantem progresso salvo em checkpoint, times em rajada recuperam capacidade ociosa em 7 dias, backfill oportunista mantém ocupação perto de 98% e nós defeituosos entram em reparo automático em <=8 horas sem negociação humana.

### Como Aplicar Passo a Passo

1. Implemente despacho fair-share hierárquico (ex.: SLURM Fair Tree, YARN Fair Scheduler ou árvore customizada) usando janela deslizante de 7 dias ponderada pelas fatias orçamentárias dos gestores.
2. Exija que toda submissão declare `min_runtime` (com teto rígido como 8 horas) e `resumable`, tratando `min_runtime = 0` como ocupação não alocada gratuita e imediatamente preemptível.
3. Restrinja flags de prioridade definidas por usuários para que só desempatem dentro do nó orçamentário do próprio time, nunca entre times concorrentes.
4. Conecte o isolamento por health-check diretamente ao contrato de agendamento para que hosts defeituosos preemptam e reenfileirem jobs automaticamente assim que `elapsed >= min_runtime`, disparando reparo automatizado.

- **Onde usar:** Clusters de treinamento distribuído, simulação de RL e ML em lote rodando workloads de várias horas/dias com suporte a checkpoint sob forte contenção.
- **Quando evitar:** Workloads que genuinamente não conseguem fazer checkpoint ou retomar dentro da janela máxima protegida (ex.: 8 horas) e perderiam dias de trabalho irrecuperável a cada preempção.
- **Verificação:** Verifique se jobs com `min_runtime = 0` têm dedução zero de orçamento e cedem imediatamente a jobs orçamentados, e teste isolar um nó com job ativo para confirmar preempção automática + reenfileiramento logo após `min_runtime`.

### Trade-Offs

- **Janela deslizante mais longa (ex.: 14–30 dias) vs. janela mais curta (7 dias)?** Janelas mais longas deixam times acumularem créditos maiores de rajada após semanas ociosas, mas permitem que um time adormecido volte com crédito enorme e sufoque times ativos por dias; o padrão de 7 dias equilibra recuperação de rajadas com justiça responsiva.
- **Teto maior de `min_runtime` (ex.: 24h) vs. teto mais apertado (8h)?** Um teto maior reduz overhead de preempção/checkpoint em execuções lentas, mas atrasa o rebalanceamento do fair-share, retarda a drenagem automática de hosts defeituosos e aumenta a latência de fila para novos jobs.

### Erros Comuns e Anti-Padrões

- Cobrar jobs de backfill em capacidade ociosa do orçamento dos times, o que desestimula o uso de GPUs livres e derruba a ocupação do cluster.
- Permitir que jobs configurem `min_runtime` sem limite (ex.: 1 semana), reintroduzindo silenciosamente squatting não preemptível e negociações manuais de manutenção no plantão.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (concurrency): Aplica contratos explícitos de concorrência e retenções limitadas de recursos para evitar inanição indefinida em computação compartilhada.
- **[confirms] philosophy-design** (define-errors-out-of-existence): Elimina toda a classe de exceção operacional de 'negociar drenagem manual de hosts com donos de jobs' ao embutir preempção limitada diretamente no contrato normal de agendamento.

---

## 4. Simulação de Políticas por Eventos Discretos e Resultados de 30 Dias em Produção

- **Seção original:** Simulations & Results
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/ai2-impactful-gpu-cluster-scheduling#discrete-event-simulation-and-results

> **Em linguagem simples:** Como agendamento é um jogo de soma zero, o Ai2 construiu um simulador rápido de eventos discretos para ajustar parâmetros (lookback de 7 dias, teto de 8 horas de tempo mínimo) e testar workloads sintéticos curtos de debug antes do rollout. Em produção numa janela de 30 dias, os times receberam 98% das horas-GPU devidas, a ocupação ficou em 98%, a espera p90 de debug despencou de 2 horas para 30 segundos e a espera mediana no maior cluster H100 caiu de 5 minutos para 24 segundos.

### Teoria Completa e Raciocínio

Mudar regras de agendamento em cluster é intrinsecamente um jogo de soma zero: cada hora-GPU dada a um pesquisador sai diretamente de outro, e quem se sentir prejudicado logo procurará novos contornos. Antes de mexer nos clusters de produção, o Ai2 construiu um simulador compacto de eventos discretos que recebe um conjunto de workloads com timestamps de submissão, quantidade de GPUs solicitadas e tempo total de execução, saltando diretamente entre momentos agendáveis — simulando vários dias de preempções, esperas em fila e distribuição de tempo por projeto em poucos segundos. Esse simulador calibrou parâmetros críticos como o tamanho da janela de lookback (7 dias) e o teto do tempo mínimo permitido (8 horas).

Apenas logs históricos de produção não bastavam para validar o design. Uma hipótese decisiva envolvia 'workloads de debug' — jobs com poucas GPUs e tempo mínimo de 15 minutos ou menos, o suficiente para saber se o script inicializa bem ou falha cedo por bug ou erro de configuração. A latência exata importava muito: esperar 1 a 2 minutos destrava uma nova prática de desenvolvimento, enquanto 10 minutos inviabilizam o fluxo. Como as filas lentas do agendador antigo haviam sufocado esse tipo de job, o histórico não tinha volume suficiente de workloads de debug; o Ai2 então criou cenários sintéticos feitos à mão. A simulação confirmou a hipótese, prevendo queda do tempo de espera p90 de debug de cerca de 6 horas para 5 minutos, enquanto gráficos de Gantt comparativos de 24 horas (8 nós / 64 GPUs entre 5 times: agents, earth, robotics, scaling, science) mostraram blocos monolíticos protegidos de 12–14 horas dando lugar a uma rotação equilibrada entre times.

Com os resultados de simulação em mãos, o Ai2 iniciou o rollout cluster a cluster no final de julho (2026) avaliando três critérios: (1) se os workloads financiados receberam seu tempo, (2) se a ocupação cheia foi mantida e (3) se os pesquisadores conseguiam raciocinar sobre o agendador. Definindo 'tempo devido' como a alocação do time limitada hora a hora pela sua demanda real, o teste de 30 dias em produção entregou 98% das horas-GPU devidas no geral: 13 de 15 alocações de times receberam 95% ou mais, e o pior caso ainda recebeu 90%. A ocupação do cluster permaneceu estável em 98% antes e depois da mudança sob sobredemanda de 2–3×, com 18% do tempo entregue vindo de ocupação não alocada que preencheu lacunas quando projetos financiados não estavam prontos para rodar.

Na produção, os resultados de latência superaram as previsões direcionais do simulador. A espera p90 de workloads de debug caiu de 2 horas para 30 segundos (frente à previsão simulada de 6 horas para 5 minutos, com o autor ressalvando honestamente que a amostra menor de jobs de debug no baseline tinha maior variância). A responsividade geral da fila melhorou como efeito colateral do time-slicing: no maior cluster H100 do Ai2, a espera mediana caiu de 5 minutos para 24 segundos, e a espera p90 caiu cerca de um terço, de 2,8 horas para 1,8 hora. Frente às três patologias originais: (1) o squatting perdeu o incentivo (debug inicia em menos de 1 minuto) e passou a custar orçamento do próprio infrator; (2) a inflação de prioridade foi neutralizada restringindo declarações de prioridade ao escopo interno do time; e (3) a drenagem automática de hosts reduziu reparos com humano no loop em 74%.

### Princípio e Regra

- **Valide Políticas de Agendamento com Traces Históricos e Workloads Suprimidos:** Construa um simulador rápido de eventos discretos para varrer parâmetros de política antes do rollout e injete cenários sintéticos para workloads que as patologias do agendador antigo suprimiram dos logs históricos. *(Traces históricos sofrem de viés de sobrevivência — usuários param de submeter jobs curtos de debug quando filas levam horas — portanto benchmarks sintéticos feitos à mão são essenciais para validar novos fluxos antes de expor usuários de produção a mudanças de soma zero.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Construíram um pequeno simulador de eventos discretos recebendo workloads (GPUs pedidas, duração total) e agenda de submissões, saltando para momentos agendáveis para simular vários dias em poucos segundos e ajustar lookback (7 dias) e teto de tempo mínimo (8 horas).
- Casos de teste construídos à mão foram necessários para workloads de debug (poucas GPUs, tempo mínimo <=15 min; 1–2 min viável vs. 10 min inviável) porque o histórico não tinha volume suficiente; o simulador previu queda da espera p90 de debug de ~6 horas para 5 minutos.
- O rollout cluster a cluster começou no final de julho.
- Resultados de 30 dias em produção (tempo devido = alocação limitada hora a hora pela demanda real): 98% das horas-GPU devidas entregues no geral; 13 de 15 alocações de times receberam >=95%, pior caso 90%; ocupação permaneceu em 98% antes e depois sob demanda 2–3×; 18% do tempo entregue foi não alocado.
- Latência em produção: p90 de debug caiu de 2 horas para 30 segundos (ressalvando maior variância pela amostra menor no baseline); no maior cluster H100 a espera mediana caiu de 5 minutos para 24 segundos e a p90 caiu ~1/3, de 2,8 horas para 1,8 hora.
- Três patologias resolvidas: squatting (debug inicia em <1 min + cobra orçamento do infrator), inflação de prioridade (prioridade só ordena dentro do time) e desgaste de plantão (-74% reparos com humano no loop).

**O que inferimos para engenharia:**
- Definir 'tempo devido' com teto hora a hora pela demanda real evita uma falácia crucial de medição: um time que submeteu zero jobs na terça-feira não deve contar como 'subentregue' ao avaliar a precisão do agendador.
- Manter o mesmo simulador após o lançamento (como o Ai2 fez depois para investigar fragmentação de capacidade) transforma um script de validação pré-rollout em um laboratório durável de regressão para futuros ajustes de política.

*O loop do simulador de eventos discretos e a fórmula da métrica de horas devidas limitadas pela demanda abaixo são criações originais ilustrando a metodologia de salto entre eventos do Ai2 e seu protocolo de avaliação de 30 dias.*

### Exemplo Prático (Exemplo Criado para Ensino): Simulador de Eventos Discretos para Agendador e Métrica de Entrega Limitada pela Demanda

- **Cenário:** Antes de alterar `max_min_runtime` de 12h para 8h em um cluster de 1.024 GPUs, você precisa comparar latência p90 de debug, espera de jobs grandes e precisão de entrega de horas devidas entre configurações candidatas.
- **Implementação:** Use uma min-heap de timestamps discretos (chegada de job, expiração de `min_runtime`, conclusão de job) para saltar direto entre decisões de agendamento, combine 30 dias de traces históricos com jobs sintéticos de debug de 15 minutos e calcule a entrega limitada hora a hora pela demanda.

```text
import heapq

def simulate(trace_jobs, synthetic_debug_jobs, lookback_h=168, max_min_rt_h=8):
    events = []  # min-heap of (timestamp, event_type, job)
    for job in trace_jobs + synthetic_debug_jobs:
        heapq.heappush(events, (job.submit_ts, 'ARRIVE', job))

    while events:
        now, ev_type, job = heapq.heappop(events)  # Jump directly to next schedulable moment
        apply_event(now, ev_type, job)
        for started in dispatch_fair_share(now, lookback_h, max_min_rt_h):
            heapq.heappush(events, (now + started.min_rt, 'MIN_RT_END', started))
            heapq.heappush(events, (now + started.remaining_rt, 'FINISH', started))

# 30-day evaluation metric (Ai2 hour-by-hour demand-capped formula)
def delivery_accuracy(team, hours):
    owed = sum(min(team.allocated_gpus_at(h), team.demanded_gpus_at(h)) for h in hours)
    delivered = sum(team.delivered_allocated_gpus_at(h) for h in hours)
    return delivered / owed if owed > 0 else 1.0
```

- **Resultado:** Simula semanas de comportamento do cluster em segundos, revela ganhos de latência em debug e taxa de preempção antes do rollout e alinha a avaliação offline com a definição exata usada em produção.

### Como Aplicar Passo a Passo

1. Construa um simulador rápido por salto de eventos (chegada, expiração do tempo mínimo, conclusão) para que varreduras de parâmetros rodem em segundos em vez de tempo real.
2. Reproduza traces recentes de produção E construa cenários sintéticos para workloads suprimidos (como jobs de debug de 1–8 GPUs e <=15 minutos) para evitar viés de sobrevivência.
3. Gere visualizações de Gantt lado a lado comparando baseline vs. política candidata entre nós, times, janelas protegidas, janelas interruptíveis e bordas de preempção.
4. Faça rollout cluster a cluster e audite a precisão em 30 dias usando horas devidas limitadas hora a hora pela demanda junto com ocupação, fatia não alocada e esperas mediana/p90.

- **Onde usar:** Qualquer migração relevante de política de agendamento, ajuste de parâmetros (janela de lookback, teto de proteção) ou investigação de fragmentação de capacidade em clusters compartilhados.
- **Quando evitar:** Investir demais em simulação física de alta fidelidade em nível de kernel/rede GPU quando a simulação de eventos discretos em nível de job já entrega precisão direcional sobre filas e justiça.
- **Verificação:** Compare as tendências direcionais simuladas (p90 de debug, p90 geral, ocupação, entrega por time) contra a telemetria de 30 dias do primeiro cluster migrado e confirme que as premissas do simulador batem com a produção.

### Trade-Offs

- **Replay de traces históricos sozinhos vs. traces históricos + cenários sintéticos?** Traces históricos preservam tamanhos reais de jobs e rajadas, mas escondem comportamentos dos quais os usuários desistiram (como debug curto); cenários sintéticos trazem premissas de modelagem, mas são a única forma de testar novos fluxos destravados.
- **Virada simultânea em todos os clusters vs. rollout incremental cluster a cluster?** O rollout cluster a cluster limita o raio de impacto e deixa a engenharia validar resultados reais com segurança, ao custo temporário de confusão dos pesquisadores enquanto clusters diferentes se comportam de formas distintas durante a migração.

### Erros Comuns e Anti-Padrões

- Implantar mudanças de soma zero em políticas de agendamento direto em produção sem simulação, descobrindo regressões de latência de fila apenas após revolta dos usuários.
- Avaliar justiça por porcentagens brutas de alocação sem teto de demanda em vez de horas devidas limitadas hora a hora pela demanda real, penalizando falsamente o agendador quando um time não tinha fila.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Mostra modelagem quantitativa de trade-offs na prática: simular parâmetros de contenção de soma zero antes de alterar invariantes de produção.
- **[confirms] philosophy-design** (designing-for-performance): Demonstra ganhos de ordens de magnitude em latência (debug p90 2h -> 30s, mediana 5m -> 24s) a partir de um redesenho estrutural com time-slicing em vez de microajustes em filas legadas.

---

## 5. Atritos de Adoção, Regressão em Sessões Interativas, Risco de Fragmentação e o Topo de Utilização

- **Seção original:** Challenges & The future
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/ai2-impactful-gpu-cluster-scheduling#adoption-challenges-fragmentation-and-utilization

> **Em linguagem simples:** Colocar o agendador no ar foi só metade da batalha: comportamento misto entre clusters e terminologia legada confundiram pesquisadores até sessões ao vivo de explicação e painéis expondo a métrica de ordenação acabarem com teorias folclóricas. Enquanto isso, o teto de proteção de 8 horas prejudicou sessões interativas com estado (gerando roadmap de cluster só de CPU + sessões restauráveis), a fragmentação de capacidade para jobs enormes segue sob investigação e a utilização de GPU é a próxima fronteira.

### Teoria Completa e Raciocínio

A curva de aprendizado organizacional foi mais íngreme do que o Ai2 previa. O rollout incremental cluster a cluster fez pesquisadores vivenciarem comportamentos diferentes conforme o cluster escolhido, e as interfaces mantiveram termos legados — como 'prioridade do workload' — cujo significado real havia mudado radicalmente (de precedência global para ordenação interna ao time). Documentação escrita sozinha não resolveu a confusão, gerando frustração inicial e 'teorias folclóricas' sobre o funcionamento do agendador. O ponto de virada foram sessões explicativas ao vivo onde engenheiros percorreram decisões reais de agendamento em produção respondendo dúvidas diretamente, levando os grupos de pesquisa a se comunicarem melhor sobre necessidades de GPU e trade-offs orçamentários.

Para sustentar essa clareza sem depender de reuniões eternas, o Ai2 lançou novas visualizações pós-rollout mostrando como o tempo de GPU atribuído acompanha as alocações esperadas ao longo do tempo — e, ponto crucial, expondo diretamente a métrica exata usada para ordenar a fila de workloads. Sempre que um job sofre preempção, pesquisadores têm um lugar simples para entender exatamente o porquê, e donos de orçamento enxergam o consumo de tempo de GPU entre todos os projetos sob sua gestão.

Nem todo caso de uso melhorou com o time-slicing. Além de treinamento distribuído, pesquisadores abrem sessões interativas para análise de dados e teste de código de treinamento enquanto escrevem. No sistema antigo, era possível segurar uma sessão dessas por até uma semana; com o time-slicing, elas passaram a se sujeitar ao teto de 8 horas de tempo protegido, ficando preemptíveis depois se excedessem a alocação. O Ai2 subestimou o quanto pesquisadores dependiam do estado volátil dessas sessões — ser preemptido significava esperar outra sessão e reconstruir o estado manualmente. Em vez de abrir brechas no contrato das GPUs, o time pesquisou os usuários e criou dois projetos de roadmap: (1) investir em um cluster somente de CPU ao lado do armazenamento on-prem para sessões de dev focadas em preparação de dados (preservando GPUs para quem realmente precisa) e (2) construir sessões restauráveis para esses workloads de CPU, mantendo os benefícios de manutenção e time-slicing sem forçar reconstrução manual de estado.

Duas frentes técnicas importantes seguem abertas. Primeiro, o Ai2 monitora ativamente um risco emergente: fragmentação de capacidade podendo aumentar a espera em fila dos maiores workloads multi-nó. A intuição é que jobs que antes usavam slots preemptíveis interrompíveis a qualquer momento (acima do limite concorrente do time) agora recebem proteção de tempo mínimo — desperdiçando menos trabalho nesses jobs, mas reduzindo o número de jobs que o agendador pode interromper simultaneamente para abrir espaço para um grande workload pendente. O time usa o simulador junto com medições reais em produção para investigar o fenômeno. Segundo, olhando além do Impacto, o Ai2 mira agora o topo da pirâmide de quatro métricas — Utilização — garantindo que bootstrapping, checkpointing e as próprias aplicações de treinamento rodem com máxima eficiência em cada hora-GPU agendada.

### Princípio e Regra

- **Resolva Descasamentos de Workload com Camadas Dedicadas, Não Exceções no Contrato:** Quando uma invariante de agendamento prejudica um fluxo secundário distinto (como sessões interativas com estado), roteie esse fluxo para hardware adequado dedicado (cluster só de CPU + sessões restauráveis) em vez de enfraquecer o contrato de preempção do cluster principal — e exponha a métrica exata de ordenação da fila para eliminar teorias folclóricas. *(Reabrir exceções não preemptíveis em clusters de GPU recria squatting e desgaste de manutenção, enquanto clusters de CPU próximos ao storage e sessões restauráveis resolvem a necessidade real do usuário a custo muito menor.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A curva de aprendizado foi mais íngreme que o esperado pelo comportamento misto durante o rollout incremental e termos legados de UI ('prioridade do workload') com semântica alterada; documentação sozinha não resolveu a confusão.
- Sessões explicativas ao vivo com exemplos reais tiraram os pesquisadores da frustração e das 'teorias folclóricas' para uma comunicação mais ampla sobre orçamentos.
- Visualizações pós-lançamento mostram o tempo de GPU atribuído frente às alocações esperadas ao longo do tempo e expõem diretamente a métrica de ordenação da fila para explicar preempções e ajudar donos de orçamento.
- Sessões interativas de dev (análise de dados e teste de código de treino) regrediram de retenções de até 1 semana para teto protegido de 8 horas, perdendo estado volátil na preempção -> pesquisa com usuários -> dois projetos de roadmap: cluster só de CPU ao lado do storage on-prem para preparação de dados, e sessões restauráveis para esses workloads.
- Investigando risco emergente de fragmentação de capacidade: proteção de tempo mínimo em jobs antes livremente interrompíveis pode reduzir oportunidades simultâneas de preempção e elevar a espera dos maiores workloads (reproduzindo no simulador + medindo em produção).
- Próximo foco ('O futuro'): topo da pirâmide — utilização — otimizando bootstrapping, checkpointing e aplicações de treinamento.

**O que inferimos para engenharia:**
- Renomear conceitos legados na UI no momento da virada (ex.: mudar 'Priority' para 'Intra-Team Priority' em flags de CLI e formulários) evita diretamente a confusão semântica que o Ai2 enfrentou no rollout incremental.
- Monitorar latência p90 de fila segmentada por faixa de tamanho de job (ex.: 1–8 GPUs vs. 64–256 GPUs vs. 512+ GPUs) é a forma mais rápida de detectar fragmentação de capacidade antes que grandes treinos estratégicos travem silenciosamente.

*O blueprint de observabilidade pós-lançamento e monitoramento de fragmentação abaixo é uma criação original operacionalizando as lições pós-rollout e salvaguardas de roadmap do Ai2.*

### Exemplo Prático (Exemplo Criado para Ensino): Observabilidade Transparente do Agendador e Guardrail de Fragmentação por Faixa de Tamanho

- **Cenário:** Após lançar um agendador fair-share de GPU, usuários reclamam de preempções misteriosas, usuários de notebooks interativos perdem trabalho após 8 horas e um treino de 512 GPUs espera mais que o previsto.
- **Implementação:** Entregue um painel self-service de transparência de fila expondo a razão exata de ordenação fair-share e o motivo da preempção, separe alertas de latência por faixa de quantidade de GPUs para detectar fragmentação e direcione sessões interativas de preparação de dados para uma camada CPU ao lado do storage com checkpoint/restore.

```text
POST-LAUNCH SCHEDULER OBSERVABILITY & ROUTING SPEC:
1. Queue Transparency Panel (per job / preemption event):
   - Budget Path           : program-a / project-a1 (35% target)
   - 7d Fair-Share Ratio   : 1.18 (over-allocated) vs Preemptor Ratio: 0.72 (under-allocated)
   - Protection Status     : elapsed 9h12m >= min_runtime 8h00m (eligible for rebalance)
   - Legacy UI Rename      : `priority` -> `intra_team_priority` (tooltip: sorts within project-a1 only)

2. Fragmentation Telemetry (alert if large-job p90 drifts upward while occupancy >= 95%):
   - Bucket S (1-8 GPUs)   : p90 wait target < 2m  (debug workflow health)
   - Bucket M (16-128 GPUs): p90 wait target < 2h
   - Bucket L (256+ GPUs)  : p90 wait + count of concurrent protected small jobs blocking gang-fit

3. Workload Tier Routing (preserve GPU contract purity):
   - Distributed Training / RL / GPU Debug -> GPU Cluster (<=8h min_runtime contract)
   - Interactive Data Prep / Code Editing  -> Storage-Adjacent CPU Cluster (restorable sessions)
```

- **Resultado:** Elimina teorias folclóricas dos usuários, protege a produtividade em sessões interativas sem reintroduzir squatting em GPUs e detecta fragmentação para jobs grandes cedo o bastante para ajustar políticas no simulador.

### Como Aplicar Passo a Passo

1. Renomeie termos legados do agendador nas UIs e CLIs (ex.: 'prioridade' -> 'prioridade intra-time') antes do rollout para que modelos mentais antigos não persistam.
2. Agende sessões explicativas ao vivo usando jobs reais do cluster durante o rollout — nunca confie apenas em documentação escrita.
3. Exponha a métrica exata de ordenação da fila, o gráfico de alocação esperada vs. real em 7 dias e o motivo explícito da preempção em cada página de job.
4. Pesquise usuários interativos impactados e mova sessões de dev com estado para preparação de dados a uma infraestrutura CPU próxima ao storage com sessões restauráveis, em vez de isentá-las da preempção de GPU.
5. Acompanhe a latência de fila segmentada por tamanho de job em GPUs (debug pequeno vs. maiores treinos multi-nó) junto a experimentos no simulador para detectar fragmentação cedo, mirando em seguida a utilização (bootstrapping, checkpointing e eficiência do treinamento).

- **Onde usar:** Adoção pós-lançamento, gestão de mudança e operação contínua em qualquer migração de agendador de computação compartilhada.
- **Quando evitar:** Construir infraestrutura customizada de sessões restauráveis prematuramente antes de pesquisar usuários para confirmar se notebooks sem estado ou checkpointing automatizado já bastam.
- **Verificação:** Confirme que qualquer pesquisador consegue clicar em um job preemptido e ler tanto sua razão fair-share de 7 dias quanto a da alocação concorrente, e verifique se a latência p90 é monitorada separadamente para a faixa dos maiores jobs multi-nó.

### Trade-Offs

- **Isentar sessões interativas de GPU do teto de 8 horas vs. construir camada CPU com sessões restauráveis?** Isentar sessões de dev é um atalho imediato, mas reabre squatting de GPU e drenagem manual para manutenção; um cluster só de CPU próximo ao storage com sessões restauráveis exige investimento de roadmap, mas preserva a economia do cluster de GPU e melhora a UX interativa ao mesmo tempo.
- **Proteger jobs menores com `min_runtime` vs. mantê-los livremente interrompíveis para agendar jobs enormes?** Proteção de tempo mínimo evita desperdício de trabalho em jobs pequenos e médios, mas pode fragmentar a topologia do cluster e atrasar jobs gigantes multi-nó que exigem muitas GPUs contíguas liberadas de uma só vez — exigindo telemetria ativa e eventual ajuste de limites.

### Erros Comuns e Anti-Padrões

- Assumir que documentação escrita sozinha garantirá a adoção de um novo paradigma de agendamento mantendo termos legados de UI ('prioridade') intactos, alimentando teorias folclóricas.
- Avaliar o sucesso do agendador apenas pela espera mediana agregada ignorando a latência p90 por faixa de tamanho para os maiores jobs distribuídos (mascarando fragmentação de capacidade).

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (making-teams-effective): Confirma que adoção sociotécnica exige alinhamento ao vivo e observabilidade compartilhada — não apenas correção técnica e wikis estáticas.
- **[extends] ai-engineering** (inference-optimization): Faz paralelo com utilização de computação como o topo final de otimização (bootstrapping, checkpointing, eficiência de aplicação/kernel) após resolver disponibilidade, ocupação e impacto de agendamento.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected Sunburst Diagram — Budgets not schedules) — Árvore Hierárquica Proporcional de Orçamento de Tempo de GPU (Cluster → Programas → Projetos)

- **O que mostra:** Um gráfico sunburst de dois anéis particionando 100% da Capacidade do Cluster em três programas — Programa A (70%), Programa B (20%), Programa C (10%) — e subdividindo cada programa em projetos folha com sua fatia local no programa e sua fatia total no cluster entre parênteses: A1 50% (35%), A2 30% (21%), A3 20% (14%), B1 80% (16%), B2 20% (4%) e C1 100% (10%).
- **Como ler:** Leia da raiz (centro: 100% Capacidade do Cluster) para fora até os Programas (alocados pelo CEO / Gerente Líder de Programa) e depois até os Projetos Folha (alocados por Investigadores Principais dentro de cada programa; trabalho interno ao projeto governado por Pesquisadores Líderes). Multiplique a fatia do pai pela do filho para obter a garantia entre parênteses sobre o tempo total do cluster.
- **Insight central:** A garantia global de 35% do Projeto A1 fica estruturalmente isolada de picos de fila nos Programas B ou C, traduzindo a estratégia executiva de pesquisa diretamente em pesos aplicáveis de fair-share sem criar silos físicos ociosos de GPU.

```text
                        CLUSTER CAPACITY (100%)
                     [Owner: CEO / Lead Program Mgr]
          ___________________________|___________________________
         |                           |                           |
         v                           v                           v
  +--------------+            +--------------+            +--------------+
  |  Program A   |            |  Program B   |            |  Program C   |
  |     70%      |            |     20%      |            |     10%      |
  | [Owner: PI]  |            | [Owner: PI]  |            | [Owner: PI]  |
  +------+-------+            +------+-------+            +------+-------+
   ______|______                  ___|___                        |
  |      |      |                |       |                       |
  v      v      v                v       v                       v
[A1]   [A2]   [A3]             [B1]    [B2]                    [C1]
50%    30%    20%              80%     20%                     100%
(35%)  (21%)  (14%)            (16%)   (4%)                    (10%)

Parenthetical values = effective share of total cluster capacity (sum = 100%).
Every protected GPU-hour deducts from its leaf node; unallocated (min_rt=0) is free.
```

### Figure 2 (Inspected Simulator Gantt Visualization — Simulations) — Comparação de 24 Horas no Simulador de Eventos Discretos: Baseline de Prioridade vs. Alocações Orçamentadas

- **O que mostra:** Duas linhas do tempo de 24 horas abrangendo 8 nós (nós 0–7, 64 linhas de GPU) coloridas por 5 times de pesquisa (agents, earth, robotics, scaling, science), distinguindo execução protegida sólida, execução interruptível hachurada e bordas verticais rosa/vermelhas de preempção. No baseline (esquerda), scaling segura os nós 1–3 sem interrupção por 14 horas e agents segura o nó 0 por 12 horas; em allocations (direita), jobs passam de fatias sólidas protegidas (~2h) para janelas hachuradas interruptíveis com marcadores frequentes de preempção rotacionando os 5 times suavemente em todos os nós.
- **Como ler:** Leia horizontalmente no tempo (0 a 24 horas) e verticalmente por nó/GPU (nós 0–7). Blocos sólidos (`████`) não podem ser preemptidos; barras hachuradas (`====`) já passaram do `min_runtime` e podem ser rebalanceadas; barras verticais `|` marcam eventos de preempção + reenfileiramento. Compare a diversidade de cores por nó entre os painéis esquerdo e direito.
- **Insight central:** O time-slicing via proteção limitada de tempo mínimo quebra retenções monopolistas de 12–14 horas sem criar buracos ociosos, destravando entrada rápida para jobs curtos de debug e rotação justa entre times com ocupação próxima de 100%.

```text
BASELINE (Priority + Opt-Out Preemption)      ALLOCATIONS (Fair-Share + Time-Slicing)
Node | 0h    4h    8h   12h   16h   20h  24h  Node | 0h    4h    8h   12h   16h   20h  24h
-----+--------------------------------------  -----+--------------------------------------
  0  | [AGENTS ███████████]|[EARTH][SCAL]|E    0  | [AG]==|[EA]==|[SC]|[RO]==|[EA]|[AG]|
  1  | [SCALING ██████████████]|[EA]|[RO]|R    1  | [SC]==|[EA]==|[SC]|[AG]==|[RO]|[SC]|
  2  | [SCALING ██████████████]|[RO]|[EA]|R    2  | [SC]==|[RO]======|[EA]==|[SC]==|[RO]|
  3  | [SCALING ██████████████]|[EA]|[RO]|S    3  | [SC]==|[EA]==|[RO]==|[SC]==|[EA]|[AG]|
  4  | [SC]|[RO]|[EA]|[AG]|[SC]|[RO]|[EA]|E    4  | [SC]==|[EA]==|[SC]|[RO]==|[EA]|[SC]|
  5  | [AG]|[EA]|[RO]|[SC]|[EA]|[SC]|[RO]|E    5  | [RO]=====|[EA]==|[RO]==|[EA]|[AG]|[R]
  6  | [RO]|[EA]|[RO]|[SC]|[EA]|[RO]|[AG]|S    6  | [RO]=====|[EA]==|[RO]==|[EA]|[SC]|[R]
  7  | [RO]|[SC]|[RO]|[AG]|[EA]|[RO]|[EA]|S    7  | [RO]==|[SC]|[RO]==|[EA]==|[AG]|[SC]|

Legend: [████] = protected (non-preemptible)   [====] = interruptible (past min_runtime)
        |      = preemption & auto-requeue     Teams: AG=agents EA=earth RO=robotics SC=scaling SCI=science
```

## Comparação de Modelos de Agendamento em Clusters de GPU: Fila de Prioridade vs. Monopólios Estáticos vs. Fair-Share Orçamentado

| Dimensão | Prioridade Legada + Preempção Opcional | Monopólios Estáticos de GPUs Físicas | Fair-Share Orçamentado + Time-Slicing (Ai2) |
| --- | --- | --- | --- |
| Unidade de Recurso e Incentivo | Flags de prioridade gratuitas + limites concorrentes não preemptíveis; premia abuso | GPUs físicas dedicadas por time; forte senso de dono, mas rígido | Orçamentos hierárquicos de % de tempo de GPU em janela de 7 dias; burlar queima o próprio orçamento |
| Inflação de Prioridade e Squatting | 100% prioridade HIGH sufocou níveis menores; squatting no-op disseminado | Elimina inflação entre times, mas silos desperdiçam capacidade ociosa | Prioridade restrita ao escopo intra-time; debug inicia em 30s (p90), eliminando valor do squatting |
| Ocupação e Demanda em Rajadas | Alta ocupação (~98%), mas limites concorrentes não usados perdiam-se para sempre | Ocupação ruim na sazonalidade da pesquisa (problema manual da mochila) | 98% de ocupação estável (18% backfill gratuito não alocado) + recuperação em rajadas ('sensação de +30% computação') |
| Manutenção de Hardware e Plantão | Maior parte do tempo de plantão gasta negociando desligamento manual de jobs | Donos ainda bloqueiam reparos em jobs longos não preemptíveis | Hosts defeituosos drenam automaticamente no `min_runtime` (<=8h); -74% reparos com humano no loop |
| Latência de Fila e Entrega de Alocação | Debug p90: 2h; H100 mediana: 5m, p90: 2,8h; baixo alinhamento estratégico | Espera zero para dono ocioso; inanição severa para times sem reserva | 98% das horas devidas entregues (13/15 times >=95%); debug p90: 30s; H100 mediana: 24s, p90: 1,8h |
| Principais Riscos Operacionais | Tragédia dos comuns, inanição silenciosa, SREs esgotados no plantão | GPUs cronicamente ociosas e disputas políticas por divisões fixas de hardware | Preempção de sessões interativas com estado (>8h) e potencial fragmentação de capacidade para jobs grandes |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#ai-architecture-user-feedback** (2026-10-09): Estende o design de infraestrutura de IA em out/2026 com economia de agendamento de clusters em produção: sob sobredemanda de 2–3× em GPUs, orçamentos hierárquicos de tempo com fair-share mais um contrato de tempo mínimo limitado a 8h superam filas de prioridade e monopólios físicos — entregando 98% da computação devida, reduzindo espera p90 de debug de 2h para 30s e cortando reparos manuais em 74%.
- **[CONFIRMS] arch-hard-parts#build-your-own-trade-off-analysis** (2026-10-09): Confirma que trade-offs arquiteturais de soma zero não se resolvem policiando regras legadas; simulação de eventos discretos com casos de borda sintéticos explicita os trade-offs antes do rollout, ainda exigindo vigilância pós-lançamento para regressões secundárias (sessões interativas com estado e fragmentação de capacidade para jobs grandes).
- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-10-09): Operacionaliza uma pirâmide de governança de computação em quatro níveis (Disponibilidade → Ocupação → Impacto → Utilização) e prova que governança eficaz exige expor diretamente a métrica de ordenação da fila e o consumo orçamentário aos usuários para que trade-offs transparentes substituam manipulações e teorias folclóricas.
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-10-09): Confirma o princípio de Ousterhout de que redesenhos estruturais macro (time-slicing por contratos de tempo mínimo limitado mais backfill gratuito não alocado) entregam ganhos de ordens de magnitude em latência (debug p90 2h → 30s, mediana H100 5m → 24s) inalcançáveis por microajustes em filas de prioridade, ilustrando também como novas invariantes podem introduzir gargalos secundários como fragmentação.
