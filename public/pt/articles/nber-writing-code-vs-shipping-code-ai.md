# ART-48 · Escrever Código vs. Entregar Código: Efeitos de Produtividade Entre Gerações de Ferramentas de IA

> Evidência de estudo de eventos pareado com 100 mil a 500 mil desenvolvedores no GitHub e quatro lojas de aplicativos mostrando por que 17,3× mais linhas de código e 180%–240% mais commits atenuam para +30% em releases entregues e engajamento estável.

- **Autor / Organização:** Mert Demirer, Leon Musolff & Liyuan Yang · Demirer, Musolff & Yang · NBER
- **Publicado em:** 2026-05-28
- **Trilha:** Prática de Engenharia
- **Fonte Original:** https://www.nber.org/papers/w35275
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/nber-writing-code-vs-shipping-code-ai
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 10/13 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Líderes de engenharia e economistas enfrentam um paradoxo de Solow moderno: experimentos controlados e telemetria mostram ganhos enormes de IA em tarefas de codificação, mas a produção agregada e o uso de software mudaram muito menos. Sem medir cada camada entre digitar código e a adoção pelo usuário, times extrapolam contagem de commits ou tokens para falsas expectativas de valor entregue.
- **Público-alvo:** Executivos de engenharia (VPs/CTOs), engenheiros staff, líderes de developer experience (DX) e plataforma, responsáveis por adoção de IA e líderes de produto medindo ROI entre autocomplete, agentes síncronos e agentes autônomos.
- **Argumento central:** Ao longo de três gerações sucessivas de ferramentas de código com IA — autocomplete, agentes síncronos/interativos e agentes assíncronos/autônomos — a atividade de codificação dispara (até 17,3× em linhas de código e 180%–240% em commits), mas os ganhos atenuam fortemente ao subir na hierarquia de produção para +50%–80% em projetos, +30% em releases entregues e nenhum crescimento detectável de engajamento nas lojas de apps. Em linha com a hipótese dos 'elos fracos' (O-ring, com elasticidade de substituição IA–humano estimada em 0,23), o gargalo migrou de escrever código para etapas humanas a jusante — revisão, integração, testes e release — e para a atenção escassa dos consumidores.
- **Progressão:** O estudo abre enquadrando a IA generativa no paradoxo da produtividade de Robert Solow (1987) e no modelo de elos fracos O-ring de Kremer, define três gerações de ferramentas de IA e um estudo de eventos pareado com defasagem de um ano sobre 100 mil a 500 mil desenvolvedores no GitHub, quantifica a atenuação severa de linhas de código até releases entregues (calibrando a elasticidade IA–humano em 0,23), testa o impacto agregado no GitHub e em quatro grandes lojas de software (encontrando oferta de apps iOS dobrada, mas avaliações em 3 meses estáveis ou em queda) e conclui apontando os gargalos a jusante — revisão, integração, testes e descoberta — que precisam ceder para materializar uma Curva J de produtividade.

### Como Explicar para Humanos

Pense em uma cozinha onde um robô novo corta legumes 17× mais rápido, mas os pratos saem da boqueta apenas 30% mais rápido — e o total de clientes comendo no bairro nem aumentou. Como empratamento, prova, controle de qualidade e o apetite dos clientes seguem sendo gargalos humanos fortemente acoplados a cada prato, acelerar só o corte bate em um teto matemático até que o restante da cozinha seja redesenhado.

### Como Operacionalizar em LLMs

Aplique este estudo sempre que avaliar ROI de IA em código, definir KPIs de engenharia ou diagnosticar por que a adoção de IA não aumenta a cadência de entregas: nunca extrapole LOC, tokens ou commits para produto entregue; instrumente os seis estágios da hierarquia de produção (LOC -> arquivos -> commits -> PRs -> repositórios/projetos -> releases -> adoção de usuários), meça a atenuação entre estágios, reconheça a forte complementaridade IA–humano (elasticidade ~0,23) e direcione investimentos para os gargalos a jusante (verificação automatizada, revisão de código assistida por IA, integração, automação de releases e descoberta de produto).

## Princípios Centrais

- **Meça Toda a Hierarquia de Produção, Nunca Só o Volume de Código:** Linhas de código, contagem de tokens e picos de commits superestimam drasticamente o que vai para produção porque cada camada superior — PRs, projetos, releases e adoção — atenua os ganhos de tarefa.
- **A Complementaridade de Elos Fracos Limita Automação Desbalanceada:** Quando estágios de produção são complementos fortes (elasticidade ~0,23), mesmo acelerar infinitamente a escrita de código gera crescimento limitado de releases até aliviar revisão, integração, testes e entrega.
- **Compare Adoção de IA Contra Controles Históricos Pareados:** Comparar adotantes visíveis de IA com 'não adotantes' contemporâneos falha quando o uso silencioso de IA é disseminado; parear com atividade histórica quase idêntica um ano antes isola o ganho causal real.
- **Oferta Mais Barata de Software Não Garante Engajamento de Usuários:** Reduzir o custo de construção dobra lançamentos de apps enquanto mantém o consumo agregado estável porque a qualidade marginal cai e a atenção e descoberta dos usuários continuam gargalos escassos.
- **Invista na Verificação a Jusante para Destravar a Curva J de Produtividade:** Como tecnologias de propósito geral anteriores, o retorno duradouro da IA em engenharia depende de inovações complementares — código que exija menos revisão humana, integração/testes automatizados e melhores canais de adoção.

---

## 1. O Paradoxo de Solow Moderno e os Elos Fracos O-Ring na Produção de Software

- **Seção original:** Abstract, Solow Paradox & Weak-Link Hypothesis
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/nber-writing-code-vs-shipping-code-ai#solow-paradox-and-weak-link-theory

> **Em linguagem simples:** Assim como Robert Solow via computadores em toda parte em 1987 exceto nas estatísticas de produtividade, a IA generativa hoje eleva tarefas isoladas em 15%–50%+ enquanto mal move a produção agregada — porque entregar software é uma cadeia O-ring em que o estágio humano mais lento limita todo o pipeline.

### Teoria Completa e Raciocínio

Demirer, Musolff e Yang ancoram sua investigação empírica na célebre frase de Robert Solow em 1987 de que 'é possível ver a era do computador em toda parte, menos nas estatísticas de produtividade' (Solow 1987). Quase quatro décadas depois, a IA generativa reproduz a mesma tensão entre micro e macro. Experimentos controlados documentam consistentemente ganhos expressivos em tarefas delimitadas — cerca de 15%–50% em suporte ao cliente (Brynjolfsson et al. 2025), escrita profissional (Noy e Zhang 2023) e desenvolvimento de software (Peng et al. 2023; Cui et al. 2026). Ainda assim, projeções macroeconômicas divergem drasticamente, indo de pontos percentuais extras de crescimento anual até efeitos agregados quase imperceptíveis (Acemoglu 2025; Jones 2026; síntese em Filippucci et al. 2024), enquanto evidências iniciais no nível das empresas mostram impactos ainda modestos (Aldasoro et al. 2026).

Os autores apontam uma questão estrutural historicamente difícil de testar de forma direta: quando a IA acelera tarefas individuais, esses ganhos realmente atravessam a cadeia até o produto final? Sob a hipótese dos 'elos fracos' ou gargalos — baseada na teoria 'O-ring' da produção de Michael Kremer (1993) e aplicada a modelos econômicos de IA por Aghion et al. (2019) e Jones (2026) — a resposta não é automaticamente sim. Sempre que um produto depende de múltiplos estágios complementares em sequência, acelerar apenas um estágio deixa a vazão final limitada pelo elo mais fraco que ainda exige trabalho humano.

O desenvolvimento de software oferece um laboratório excepcionalmente limpo para testar esse mecanismo diretamente. Ao contrário de muitas profissões de escritório em que artefatos intermediários e resultado final se misturam, a engenharia de software é simultaneamente um dos domínios de adoção mais precoce e intensa de IA generativa e um campo com hierarquia de produção observável e mensurável — indo de linhas de código e commits até pull requests, projetos, releases entregues e lojas públicas de aplicativos.

### Princípio e Regra

- **Velocidade na Tarefa Nunca Equivale à Vazão do Sistema:** Antes de projetar ganhos de negócio ou entrega a partir de um benchmark de tarefa de IA, modele a cadeia completa de entrega como estágios complementares O-ring e identifique qual etapa humana saturará primeiro. *(Em cadeias complementares de múltiplos estágios, otimizar um estágio fora do gargalo (escrita de código) produz retornos rapidamente decrescentes na fronteira do sistema (software entregue e adoção).)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Cita o paradoxo da produtividade da era do computador de Solow (1987) como paralelo central para o debate sobre IA generativa.
- Relata ganhos experimentais de IA de 15–50% em tarefas de suporte ao cliente (Brynjolfsson et al. 2025), escrita profissional (Noy & Zhang 2023) e desenvolvimento de software (Peng et al. 2023; Cui et al. 2026).
- Contrasta previsões macroeconômicas divergentes (Acemoglu 2025; Jones 2026; Filippucci et al. 2024) e evidências iniciais modestas em empresas (Aldasoro et al. 2026).
- Enquadra o estudo como um dos primeiros testes empíricos diretos da hipótese dos 'elos fracos' / gargalos (lógica O-ring de Kremer 1993 aplicada à IA por Aghion et al. 2019 e Jones 2026).

**O que inferimos para engenharia:**
- Organizações de engenharia que vivem 'teatro de produtividade com IA' — celebrando 3× mais volume de PRs enquanto a entrega trimestral mal muda — estão enfrentando a restrição O-ring de Kremer dentro do próprio SDLC.
- Qualquer business case de ROI de IA construído multiplicando salário de desenvolvedor × ganho de velocidade em codificação × 100% é estruturalmente enviesado para cima por tratar codificação como saída independente.

*O modelo de capacidade de elos fracos no SDLC abaixo é uma ilustração original mostrando por que acelerar a escrita em 5× gera ganho limitado de entregas quando revisão e QA permanecem fixos.*

### Exemplo Prático (Exemplo Criado para Ensino): Modelando Saturação O-Ring em um Pipeline Semanal de Features

- **Cenário:** Um VP de Engenharia espera dobrar o número de features entregues após adotar agentes de código porque engenheiros terminam rascunhos 3× mais rápido.
- **Implementação:** Mapeie as horas médias por feature entregue em cada estágio complementar (design, codificação, revisão de código, integração/testes, release/monitoramento) antes e depois da adoção de IA para calcular a vazão real ponta a ponta.

```text
STAGE-BY-STAGE FEATURE CYCLE BUDGET (hrs/feature)
Stage               | Baseline | With AI Coding (3x code) | Share After AI
--------------------+----------+--------------------------+---------------
1. Spec & Design    |   6.0 h  |   5.5 h  (-8%)           |  20%
2. Writing Code     |  12.0 h  |   4.0 h  (-67% / 3x)     |  15%
3. Code Review      |   5.0 h  |   7.5 h  (+50% diff vol) |  28%  <-- NEW BOTTLENECK
4. Integration/QA   |   6.0 h  |   7.0 h  (+17% retries)  |  26%  <-- SATURATED
5. Release & Verify |   3.0 h  |   3.0 h  (0%)            |  11%
--------------------+----------+--------------------------+---------------
TOTAL END-TO-END    |  32.0 h  |  27.0 h  -> +18.5% throughput (NOT +200%!)
```

- **Resultado:** A liderança enxerga matematicamente por que acelerar a escrita em 3× gera apenas ~18,5% de aumento nas entregas — e redireciona orçamento para harnesses de teste automatizados e ferramentas de revisão em vez de cobrar metas de LOC.

### Como Aplicar Passo a Passo

1. Decomponha o ciclo de entrega do time em estágios sequenciais explícitos, da ideia à adoção pelo usuário.
2. Meça o tempo em cada estágio e as filas de espera (especialmente espera de revisão de PR, reexecuções de CI instável e janelas de release) antes de expandir licenças de IA.
3. Projete o ROI de IA usando o tempo de ciclo ponta a ponta limitado pelo gargalo, e não ganhos isolados em tarefas de codificação.

- **Onde usar:** Planejamento executivo de estratégia de IA, modelagem trimestral de capacidade de engenharia e diagnóstico de cadência de release estagnada após forte adoção de ferramentas de IA.
- **Quando evitar:** Protótipos descartáveis pontuais ou scripts exploratórios individuais sem revisão de código, integração ou exigências de release em produção.
- **Verificação:** Verifique se o painel de adoção de IA exibe lead times por estágio ao lado de contagem de commits/PRs para que filas em revisão ou QA fiquem imediatamente visíveis.

### Trade-Offs

- **Financiar mais licenças de agentes de código vs. investir em capacidade de CI/revisão a jusante?** Adicionar geradores de código mais rápidos eleva a produção local de imediato, mas sem investimento equivalente em testes automatizados e ergonomia de revisão isso infla filas de PR e fadiga dos revisores.
- **Usar benchmarks simples de tarefa vs. telemetria de entrega ponta a ponta para relatórios executivos?** Benchmarks de tarefa são fáceis de rodar em uma semana, mas prometem sistematicamente mais impacto macro do que existe; telemetria ponta a ponta dá mais trabalho para instrumentar, mas evita má alocação de capital e incentivos distorcidos.

### Erros Comuns e Anti-Padrões

- Multiplicar um ganho de velocidade em estudo controlado (ex.: +40% em tarefa isolada) pelo total de engenheiros para prometer crescimento equivalente em entregas de produto.
- Tratar filas crescentes de revisão de PR como 'lentidão dos revisores' em vez de reconhecer um gargalo O-ring criado pela aceleração assimétrica na geração de código.

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (making-teams-effective): Reforça o princípio de FSA2 de que a eficácia de times depende do fluxo ponta a ponta e da remoção de restrições sistêmicas, não da maximização da saída local individual.
- **[updates] ai-engineering** (evaluate-ai-systems): Atualiza a metodologia de avaliação de AIE mostrando que evals offline ou de tarefa isolada não preveem vazão de produção quando existem estágios humanos complementares.

---

## 2. Três Gerações de Ferramentas de Código com IA e Identificação Pareada com Defasagem de Um Ano

- **Seção original:** Three generations of AI coding tools
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/nber-writing-code-vs-shipping-code-ai#three-generations-and-event-study-design

> **Em linguagem simples:** Os autores acompanham três ondas distintas de ferramentas de código com IA — autocomplete, agentes síncronos locais e agentes assíncronos remotos — em 100 mil a 500 mil desenvolvedores do GitHub usando um desenho causal inteligente: parear cada adotante a um desenvolvedor quase idêntico de exatamente um ano antes para que 'adotantes silenciosos de IA' não contaminem o grupo de controle.

### Teoria Completa e Raciocínio

A engenharia de software é singular porque já atravessou três gerações distintas e amplamente adotadas de ferramentas de IA em meia década: (1) Autocomplete (disponível desde 2021, exemplificado pelo GitHub Copilot no lançamento), que sugere trechos de código inline enquanto o desenvolvedor digita; (2) Agentes síncronos / interativos de código (exemplificados pelo Claude Code rodando localmente), que escrevem, editam e executam código em tempo real ao lado do desenvolvedor; e (3) Agentes assíncronos / autônomos de código (exemplificados pelo GitHub Coding Agent e pelo OpenAI Codex rodando remotamente), que executam tarefas atribuídas sem supervisão contínua. Enquanto o autocomplete existe desde 2021, os autores observam que ferramentas agênticas capazes (agentes síncronos e assíncronos, sem datas individuais separadas de lançamento na fonte) só se tornaram amplamente disponíveis a partir de 2025. Como ferramentas mais novas são adotadas em conjunto com as anteriores, o estudo mede os efeitos acumulados ao longo da pilha de ferramentas.

Para rastrear se os ganhos de codificação chegam aos usuários, os autores definem no texto uma hierarquia explícita de produção de software em cinco estágios: Linhas de Código -> Commits -> Pull Requests (pacotes de mudanças submetidos para revisão e integração) -> Projetos -> Releases Entregues (e na Figura 1 incluem adicionalmente Arquivos Tocados entre Linhas de Código e Commits, totalizando seis camadas plotadas: Linhas de Código, Arquivos Tocados, Commits, Pull Requests, Repositórios / Projetos e Releases). Eles combinam históricos públicos do GitHub com registros internos de uso da Microsoft (dona do GitHub). A coluna pública na CEPR/VoxEU de junho de 2026 (resumindo a versão inicial do NBER de 28 de maio de 2026) analisa mais de 100.000 desenvolvedores no GitHub, enquanto a revisão expandida do NBER Working Paper 35275 em setembro de 2026 amplia o painel para mais de 500.000 desenvolvedores. Para algumas ferramentas a adoção vem direto de dados de assinatura; para outras é identificada por rastros públicos no GitHub (por exemplo, o Claude Code deixa marcas reconhecíveis no histórico de commits).

Medir o efeito causal da IA em dados observacionais de desenvolvedores esconde uma armadilha clássica: comparar adotantes visíveis com 'não adotantes' contemporâneos falha porque muitos supostos não adotantes usam IA silenciosamente sem deixar rastro. Demirer, Musolff e Yang resolvem isso com um estudo de eventos pareado: cada adotante é comparado a um desenvolvedor de controle com atividade prévia quase idêntica exatamente um ano antes. A interpretação causal é sustentada por três checagens: testes placebo com ferramentas não-IA, pré-tendências planas antes da adoção e concordância entre sua estimativa de autocomplete e o experimento de campo de Cui et al. (2026) para a mesma ferramenta no mesmo período. Por transparência de proveniência, o registro do NBER informa financiamento parcial do Mack Institute for Innovation Management (Wharton) e do Chicago AI Incubator, e declara que Mert Demirer e Leon Musolff foram pós-doutorandos na Microsoft e atuam como consultores pagos de pesquisa para a empresa.

### Princípio e Regra

- **Vença a Contaminação de Adotantes Silenciosos com Controles Históricos Pareados:** Ao avaliar ferramentas de IA para desenvolvedores sem randomização limpa, pareie adotantes com pares de atividade basal idêntica em uma janela histórica anterior à ferramenta e valide com pré-tendências planas e placebos sem IA. *(O uso não observado de 'shadow AI' enviesa comparações contemporâneas contra não adotantes e confunde a atribuição de efeito entre gerações de ferramentas.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Define três gerações: autocomplete (disponível desde 2021, ex.: GitHub Copilot no lançamento), agentes síncronos (em tempo real ao lado do dev, ex.: Claude Code local) e agentes assíncronos (autônomos sem supervisão, ex.: GitHub Coding Agent, OpenAI Codex remoto); observa que ferramentas agênticas capazes só se tornaram amplamente disponíveis em 2025 (sem separar datas individuais de lançamento entre agentes síncronos e assíncronos).
- Define no texto uma hierarquia explícita de produção de software em cinco estágios — linhas de código -> commits -> pull requests (pacotes de mudanças submetidos para revisão e integração) -> projetos -> releases entregues — e inclui adicionalmente Arquivos Tocados entre Linhas de Código e Commits na Figura 1 (seis camadas plotadas).
- Amostra: >100.000 desenvolvedores no GitHub + registros internos da Microsoft na coluna VoxEU de 21 de junho de 2026 (rascunho de 28 de maio de 2026), expandida para >500.000 desenvolvedores na revisão de setembro de 2026 do NBER Working Paper 35275.
- Adoção observada via dados diretos de assinatura para algumas ferramentas e rastros públicos em commits do GitHub (ex.: assinaturas do Claude Code) para outras.
- Estudo de eventos pareado compara cada adotante a um controle com atividade quase idêntica exatamente um ano antes, validado por testes placebo sem IA, pré-tendências planas e concordância com Cui et al. (2026).
- Declarações: financiamento parcial do Mack Institute for Innovation Management (Wharton) e Chicago AI Incubator; Demirer e Musolff foram pós-doutorandos na Microsoft e atuam como consultores pagos de pesquisa para a Microsoft.

**O que inferimos para engenharia:**
- Times internos de engenharia adotando Claude Code, Cursor ou Codex enfrentam exatamente o mesmo problema de 'adotantes silenciosos' — desenvolvedores frequentemente usam contas pessoais ou CLIs não rastreadas, tornando comparações ingênuas 'com licença vs. sem licença' pouco confiáveis.
- Como rastros públicos em commits do GitHub capturam apenas uso explicitamente marcado ou identificável, a telemetria observacional subestima sistematicamente o total de adoção de IA mesmo identificando bem os adotantes tratados.

*O blueprint SQL de pareamento de coortes abaixo é uma implementação original ilustrando como um time de analytics de engenharia pode aplicar um estudo de eventos pareado com defasagem de um ano internamente.*

### Exemplo Prático (Exemplo Criado para Ensino): Estudo de Eventos Pareado Interno com Defasagem de Um Ano para Adoção de IA

- **Cenário:** Uma empresa de 400 engenheiros libera agentes síncronos de código para metade da organização, mas suspeita que muitos engenheiros do grupo 'controle' já usam ferramentas pessoais de IA silenciosamente.
- **Implementação:** Pareie cada adotante no mês de adoção `t0` com desenvolvedor-meses históricos de `t0 - 12 meses` com mesma base de commits, PRs e releases, valide pré-tendências planas em `[t0-3, t0-1]` e rode um teste placebo em uma mudança não-IA (ex.: atualização de linter).

```text
-- Matched 1-year-lag control pairing (avoids contemporaneous shadow-AI bias)
WITH adopter_pre AS (
  SELECT dev_id, adopt_month,
         AVG(commits) AS base_commits, AVG(prs_merged) AS base_prs, AVG(releases) AS base_rel
  FROM dev_monthly_metrics
  WHERE month BETWEEN adopt_month - INTERVAL '3 months' AND adopt_month - INTERVAL '1 month'
  GROUP BY 1, 2
),
lagged_pool AS (
  SELECT dev_id AS ctrl_id, ref_month,
         AVG(commits) AS base_commits, AVG(prs_merged) AS base_prs, AVG(releases) AS base_rel
  FROM dev_monthly_metrics_hist
  WHERE month BETWEEN ref_month - INTERVAL '3 months' AND ref_month - INTERVAL '1 month'
  GROUP BY 1, 2
)
SELECT a.dev_id, p.ctrl_id, a.adopt_month
FROM adopter_pre a
JOIN lagged_pool p
  ON p.ref_month = a.adopt_month - INTERVAL '12 months'
 AND ABS(a.base_commits - p.base_commits) <= 0.1 * GREATEST(a.base_commits, 1)
 AND ABS(a.base_prs     - p.base_prs)     <= 0.1 * GREATEST(a.base_prs, 1);
```

- **Resultado:** Produz uma linha de base não contaminada em todas as seis métricas da hierarquia enquanto evidencia se as pré-tendências eram de fato planas antes de atribuir impacto causal à IA.

### Como Aplicar Passo a Passo

1. Classifique explicitamente as ferramentas de IA da organização em gerações (autocomplete, agentes síncronos locais, agentes assíncronos remotos) em vez de agrupar todo gasto de IA.
2. Instrumente os seis estágios da hierarquia de produção — linhas de código, arquivos tocados, commits, pull requests, repositórios/projetos e releases entregues — em um esquema unificado.
3. Avalie o impacto da adoção usando controles pareados com defasagem de um ano (ou rollouts faseados randomizados) somados a checagens de pré-tendência plana e placebo sem IA.

- **Onde usar:** Medição de efeitos organizacionais de produtividade na transição de autocomplete para agentes síncronos e assíncronos de código.
- **Quando evitar:** Times muito pequenos (<20 engenheiros) passando por pivôs de produto ou reestruturações simultâneas em que a base de um ano antes reflete uma base de código e cadência totalmente diferentes.
- **Verificação:** Plote as métricas de tratados vs. controles defasados nos 3–6 meses anteriores à adoção e confirme pré-tendências estatisticamente planas e efeito ~0% em eventos placebo sem IA.

### Trade-Offs

- **Controles pareados com defasagem de um ano vs. controles contemporâneos sem adoção?** Controles defasados eliminam contaminação de usuários contemporâneos não medidos de IA, ao custo de exigir ajustes de sazonalidade e contexto macro se políticas de release mudaram de um ano para o outro.
- **Medir efeitos acumulados entre gerações vs. isolar cada ferramenta no vácuo?** Como desenvolvedores reais empilham agentes síncronos e assíncronos sobre o autocomplete, medir o efeito acumulado reflete o fluxo real — embora recortes isolados de agentes síncronos sigam úteis para ROI marginal de licenças.

### Erros Comuns e Anti-Padrões

- Comparar 'desenvolvedores com licença oficial de Copilot/Claude Code' contra 'todos os demais' sem verificar se os demais usam ferramentas de IA não rastreadas.
- Avaliar um agente assíncrono apenas pela velocidade de commits omitindo taxas de merge de PR e contagem de releases em produção.

### Conexões no Cérebro

- **[extends] ai-engineering** (evaluation-methodology): Estende a metodologia de avaliação de AIE para medição organizacional quase-experimental com controles históricos pareados, testes placebo e validação de pré-tendências.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Confirma que telemetria objetiva em múltiplas camadas é indispensável para governar alegações de engenharia em vez de confiar em impressões subjetivas de velocidade.

---

## 3. Atenuação Severa na Hierarquia de Produção e o Teto da Elasticidade 0,23

- **Seção original:** Task-level gains grow with each generation & Writing code versus shipping code
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/nber-writing-code-vs-shipping-code-ai#hierarchy-attenuation-and-human-bottlenecks

> **Em linguagem simples:** Cada geração de ferramentas de IA multiplica a saída bruta de código — até 17,3× mais linhas e 180%–240% mais commits — mas esses ganhos despencam para +50%–80% em projetos e apenas +30% em releases entregues porque revisão, integração, testes e release feitos por humanos são complementos fortes (elasticidade 0,23).

### Teoria Completa e Raciocínio

Na camada de atividade de codificação, cada geração sucessiva entrega ganhos muito maiores que a anterior, e os efeitos crescem ao longo do tempo acompanhando grandes lançamentos de modelos. Na coluna VoxEU de junho de 2026 (rascunho inicial de maio de 2026, >100.000 devs), o efeito acumulado em commits sobe cerca de 40% com autocomplete, chega a cerca de 140% ao adicionar agentes síncronos e atinge cerca de 180% (2,8×, 'praticamente triplica') ao somar agentes assíncronos. Na revisão expandida do NBER Working Paper 35275 de setembro de 2026 (>500.000 devs), os efeitos acumulados em commits são estimados em 30% para autocomplete, 180% para agentes interativos e 240% para agentes autônomos. Na distribuição de desenvolvedores, os ganhos percentuais são maiores para desenvolvedores menos ativos, mas seguem expressivos em toda a distribuição.

A principal descoberta empírica do estudo é a rapidez com que esses ganhos se atenuam ao subir na hierarquia de produção de software (definida no texto em cinco estágios — linhas de código -> commits -> pull requests -> projetos -> releases entregues — com a Figura 1 plotando ainda Arquivos Tocados como camada intermediária). Na Figura 1 (efeitos acumulados das três gerações), o aumento médio cai monotonicamente nas seis camadas plotadas: **17,3× Linhas de Código** (~+1.630%) -> **3,9× Arquivos Tocados** (~+290%) -> **2,8× Commits** (~+180%) -> **2,5× Pull Requests** (~+150%) -> **1,5× Repositórios / Projetos** (~+50%) -> **1,3× Releases** (~+30%). Na revisão do NBER de setembro de 2026, o mesmo funil abrupto se mantém: o ganho acumulado de **240%** em commits cai para **80%** no número de projetos e para **30%** em releases reais. Olhando apenas para agentes síncronos isoladamente, um salto **superior a sete vezes (>7×)** em linhas de código vira **65%** a mais em pull requests e apenas **20%** a mais em releases entregues. A Figura 1 mostra ainda que somar agentes assíncronos aos síncronos eleva fortemente linhas, arquivos, commits e PRs, mas mal desloca a barra de Releases (~30% tanto em `+ Sync Agent` quanto em `+ Async Agent`, com intervalos de confiança sobrepostos).

Para explicar matematicamente essa queda, os autores calibram um modelo estrutural de elos fracos no qual a saída de cada estágio precisa ser combinada com esforço humano no estágio seguinte: código escrito por IA ainda depende de julgamento e experiência humana para revisar, integrar, testar e lançar (Acemoglu et al. 2023). Calibrar o modelo à curva empírica resulta em uma **elasticidade de substituição estimada de 0,23** entre esforço de IA e esforço humano — muito abaixo de 1, indicando forte complementaridade. Sob forte complementaridade, mesmo automatizar infinitamente a geração de código produz ganhos estritamente limitados em software entregue, pois o gargalo real migra da escrita de código para revisão, integração, testes e release.

### Princípio e Regra

- **A Razão de Atenuação Expõe o Verdadeiro Gargalo de Entrega:** Acompanhe as razões de passagem entre estágios (LOC -> Commits -> PRs -> Projetos -> Releases) ao avançar gerações de IA; sempre que o ganho nos estágios superiores estagnar enquanto o volume inferior dispara, pare de otimizar geração de código e invista nos gargalos humanos a jusante. *(Com elasticidade de substituição IA–humano em torno de 0,23, código extra gerado amplia a carga de revisão, integração e testes mais rápido do que aumenta releases entregues.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Revisão NBER de set/2026 (>500 mil devs): ganhos acumulados em commits = 30% (autocomplete), 180% (agentes interativos), 240% (agentes autônomos); 240% em commits atenua para 80% em projetos e 30% em releases reais; elasticidade de substituição estimada entre IA e esforço humano = 0,23.
- Coluna VoxEU de jun/2026 (>100 mil devs): ganhos acumulados em commits = ~40% (autocomplete), ~140% (+ agentes síncronos), ~180% (+ agentes assíncronos); ~50% mais projetos e ~30% mais releases.
- Multiplicadores acumulados da Figura 1 (3 gerações): 17,3× Linhas de Código, 3,9× Arquivos Tocados, 2,8× Commits, 2,5× Pull Requests, 1,5× Repositórios Tocados, 1,3× Releases.
- Agentes síncronos isoladamente: aumento >7× em linhas de código -> 65% em pull requests -> apenas 20% em releases.
- Heterogeneidade e dinâmica: ganhos são maiores para desenvolvedores menos ativos (mas expressivos em toda a distribuição) e crescem ao longo do tempo com grandes lançamentos de modelos.
- Estágios humanos a jusante que geram forte complementaridade: revisar, integrar, testar e lançar código (citando Acemoglu et al. 2023).

**O que inferimos para engenharia:**
- A razão de 17,3× em LOC contra 2,5× em PRs implica que o tamanho médio dos diffs de PR cresce drasticamente com agentes — explicando diretamente por que revisores humanos viram o principal gargalo sem normas de PR pequeno e barreiras automáticas de pré-revisão.
- O ganho marginal quase nulo em releases ao passar de `+ Sync Agent` para `+ Async Agent` na Figura 1 sugere que agentes autônomos remotos não destravam vazão extra de entregas sem harnesses autônomos de verificação e automação de fila de merge.

*O script de telemetria de atenuação de funil abaixo é um artefato original de engenharia para calcular a eficiência de passagem entre estágios dentro de um warehouse de CI/Git.*

### Exemplo Prático (Exemplo Criado para Ensino): Calculando Razões de Atenuação na Hierarquia em Analytics de Engenharia

- **Cenário:** Após adotar agentes síncronos locais e agentes assíncronos remotos, um time de plataforma quer localizar exatamente qual estágio de entrega está absorvendo o volume extra de código.
- **Implementação:** Calcule os multiplicadores pós/pré nas seis camadas da hierarquia, sinalize qualquer queda entre estágios >50% como gargalo primário e monitore o inchaço de LOC por PR junto da conversão de PR para Release.

```text
def audit_ai_attenuation(pre: dict, post: dict) -> dict:
    stages = ["loc", "files_touched", "commits", "prs_merged", "projects", "releases"]
    mult = {s: round(post[s] / max(pre[s], 1), 2) for s in stages}
    loc_per_pr_ratio = round(mult["loc"] / max(mult["prs_merged"], 0.01), 2)
    # NBER benchmark reference: 17.3x LOC -> 2.5x PRs -> 1.3x Releases (sigma = 0.23)
    chokepoints = [
        f"{stages[i]}->{stages[i+1]} ({mult[stages[i]]}x -> {mult[stages[i+1]]}x)"
        for i in range(len(stages) - 1)
        if mult[stages[i+1]] / max(mult[stages[i]], 0.01) < 0.65
    ]
    return {
        "multipliers": mult,
        "pr_diff_bloat_factor": loc_per_pr_ratio,
        "detected_chokepoints": chokepoints,
        "pass_through_to_release": round(mult["releases"] / max(mult["commits"], 0.01), 2),
    }
```

- **Resultado:** Torna explícitos o inchaço de diff por PR (ex.: 6,9× mais LOC por PR) e a atenuação de commit até release, permitindo que engenheiros de plataforma ataquem o estágio saturado exato em vez de comprar outro agente de código.

### Como Aplicar Passo a Passo

1. Publique um funil de entrega com IA em 6 estágios (LOC, arquivos tocados, commits, PRs mergeados, projetos ativos, releases entregues) em um painel compartilhado de engenharia.
2. Monitore tamanho de diff por PR (LOC/PR), tempo de espera de revisão e taxa de falha/reexecução de CI junto da adoção de IA.
3. Limite o tamanho de PRs e automatize checagens determinísticas (tipagem, lint, testes de contrato/integração, triagem pré-revisão por IA) antes de expandir agentes assíncronos.
4. Compare separadamente ganhos de coortes menos ativas vs. mais ativas — lembrando que ganhos percentuais são maiores para desenvolvedores menos ativos que ainda dependem de revisores seniores.

- **Onde usar:** Qualquer organização de engenharia migrando de autocomplete para agentes síncronos ou assíncronos, especialmente quando engenheiros seniores relatam afogamento em revisões de PRs gerados por IA.
- **Quando evitar:** Não use contagem bruta individual de LOC, commits ou tokens para avaliações de desempenho — isso dispara diretamente a Lei de Goodhart e piora os gargalos de revisão a jusante.
- **Verificação:** Confirme que investimentos em automação de revisão/testes aumentam a taxa de passagem de PR para Release e reduzem o tempo mediano de espera de revisão, em vez de apenas inflar commits.

### Trade-Offs

- **Implantar agentes assíncronos remotos amplamente vs. endurecer CI e automação de revisão primeiro?** A Figura 1 mostra que agentes assíncronos elevam commits (2,8×) e PRs (2,5×) acima dos agentes síncronos enquanto mantêm releases praticamente no mesmo patamar (~1,3×). Endurecer revisão e CI antes evita inundar humanos com diffs difíceis de integrar.
- **Celebrar ganhos percentuais maiores em devs menos ativos vs. proteger a banda dos revisores seniores?** A IA atua como forte equalizador para desenvolvedores menos ativos, ampliando participação — mas, sem escalar a capacidade de revisão junto, mantenedores seniores absorvem um imposto assimétrico de verificação.

### Erros Comuns e Anti-Padrões

- Recompensar engenheiros ou times por gasto de tokens, linhas de código de IA ou contagem de commits (gerando 17× mais volume de código que entope a revisão humana).
- Assumir que adicionar agentes assíncronos autônomos empilhará linearmente a velocidade de releases sobre agentes síncronos quando QA e barreiras de release permanecem iguais.

### Conexões no Cérebro

- **[updates] legacy-code** (working-with-feedback): Atualiza a tese de feedback de Feathers: quando a IA multiplica o volume de código em 17,3×, verificação manual lenta vira o elo fraco determinante, tornando harnesses automatizados rápidos essenciais.
- **[confirms] philosophy-design** (working-code-isnt-enough): Confirma o alerta de Ousterhout de que saída rápida e tática de código gera arrasto de compreensão e revisão a jusante que limita a velocidade de entrega no longo prazo.

---

## 4. Expansão Agregada de Oferta vs. Consumo Estável em Quatro Lojas de Software

- **Seção original:** More apps, but no more usage
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/nber-writing-code-vs-shipping-code-ai#marketplace-supply-boom-vs-flat-usage

> **Em linguagem simples:** A atividade de desenvolvedores realmente dispara no agregado — só o Claude Code responde por mais de 5% dos commits públicos no GitHub no início de 2026 e os novos apps iOS mensais praticamente dobram —, mas o engajamento nos 3 primeiros meses por coorte mensal fica estável ou cai em todas as grandes lojas, com mais apps falhando em atingir mesmo uma audiência modesta.

### Teoria Completa e Raciocínio

Para verificar se os ganhos individuais aparecem nos ecossistemas agregados, os autores primeiro analisam os totais públicos do GitHub. Tanto mudanças concluídas (pull requests mergeados) quanto novos projetos (repositórios criados) aceleram visivelmente a partir do início de 2025, coincidindo com a ascensão de commits escritos por agentes. No início de 2026, mais de 5% de todos os commits públicos no GitHub são atribuíveis a uma única ferramenta — o Claude Code —, cifra que os autores destacam como estritamente um piso inferior para a fatia real da IA, já que a maioria das ferramentas não deixa rastro público visível.

Como a atividade no GitHub ainda é uma métrica do lado da oferta de desenvolvedores, os autores montam painéis mensais de quatro grandes lojas de software — Apple App Store, Google Play, Chrome Web Store e SourceForge — observando a data de entrada e o uso inicial de cada aplicativo. Em consonância com releases ocuparem o topo atenuado da hierarquia, a expansão da oferta é moderada e desigual entre plataformas: novos apps iOS mensais praticamente dobram entre o início de 2025 e abril de 2026 — onde os autores destacam que o padrão é mais limpo no iOS (Figura 2 à esquerda, saltando de uma base de ~30 mil–50 mil/mês pré-2025 para além de 90 mil–100 mil+/mês na Era da Codificação Agêntica sombreada a partir de fevereiro de 2025) —, novas extensões da Chrome Web Store também aceleram, a Google Play interrompe anos de queda, enquanto o SourceForge mostra pouca mudança.

O choque de realidade mais forte surge do lado da demanda. Medindo o engajamento total acumulado por cada coorte mensal de novos apps em seus três primeiros meses — aproximado pelo total de avaliações na Figura 2 à direita para iOS, com o artigo reportando séries análogas de uso inicial para Google Play, Chrome Web Store e SourceForge (a coluna da VoxEU não nomeia métricas proxy distintas para essas outras três lojas) —, o uso total fica estável ou em queda em todas as lojas, enquanto cresce a proporção de apps recém-lançados que não atingem sequer uma audiência modesta. O agregado estável descarta expansão de mercado, e a alta na fração de apps com uso mínimo oferece pouco suporte a um canal de 'cauda longa' em que muitos apps de nicho acham pequenos públicos — em contraste explícito com Reimers e Waldfogel (2026), que de fato encontram um efeito de cauda longa em livros assistidos por IA na Amazon. Os autores apontam duas interpretações que os dados atuais ainda não conseguem distinguir: (1) menor qualidade marginal, pois o menor custo de entrada permite que projetos mais fracos passem pela barra de publicação; ou (2) um gargalo adicional além da produção de software, já que atenção e descoberta do consumidor são recursos escassos que não crescem só porque a oferta dobrou.

### Princípio e Regra

- **Distribuição e Qualidade de Produto Viram o Gargalo Pós-Construção:** Nunca declare vitória em lançamentos acelerados por IA; condicione o sucesso de produto à retenção, ativação e uso ativo da coorte em 90 dias, pois custos menores de construção inundam mercados com entrantes de baixa adoção. *(Quando todos conseguem lançar software duas vezes mais rápido, produzir código perde diferenciação enquanto barra de qualidade, distribuição e atenção escassa do usuário passam a dominar os resultados.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- No GitHub agregado, PRs mergeados e novos repositórios aceleram desde o início de 2025; no início de 2026, >5% dos commits públicos são atribuíveis só ao Claude Code (piso inferior, pois a maioria do uso de IA não deixa rastro visível).
- Painéis mensais cobrem quatro marketplaces: Apple App Store, Google Play, Chrome Web Store e SourceForge.
- Tendências de oferta: novos apps iOS mensais praticamente dobram (início de 2025 a abril de 2026; Era da Codificação Agêntica sombreada começa em fevereiro de 2025 na Figura 2; os autores destacam que o padrão é mais limpo no iOS), extensões Chrome aceleram, Google Play rompe queda de anos e SourceForge muda pouco.
- Tendências de uso: engajamento total da coorte nos 3 primeiros meses (aproximado por avaliações totais na Figura 2 para iOS, com séries análogas reportadas no artigo para Google Play, Chrome Web Store e SourceForge) fica estável ou cai em todas as lojas, e cresce a fatia de novos apps que não alcançam audiência modesta.
- Descarta efeitos de expansão de mercado e dá pouco suporte a um canal de 'cauda longa' (contrastando com Reimers & Waldfogel 2026 para livros assistidos por IA na Amazon).
- Duas hipóteses ainda indistinguíveis: (1) menor qualidade marginal com a queda do custo de entrada, ou (2) gargalo de atenção e descoberta escassas do consumidor além da produção.

**O que inferimos para engenharia:**
- Dentro de empresas, o mesmo modo de falha de 'boom de oferta, uso estável' surge como proliferação de ferramentas internas e excesso de features — times entregam o dobro de micro-features ou painéis enquanto o uso semanal ativo fica parado e a dívida de manutenção cresce.
- Como a IA comoditiza a montagem básica de software, a vantagem competitiva migra a montante para pesquisa de usuário/seleção de problema e a jusante para acabamento, confiabilidade, distribuição e onboarding.

*O scorecard de valor de entrega em coorte de 90 dias abaixo é um template original de engenharia de produto desenhado para detectar inflação de oferta sem uso.*

### Exemplo Prático (Exemplo Criado para Ensino): Gate de Valor em Coorte de 90 Dias Contra Proliferação de Features por IA

- **Cenário:** Uma organização SaaS usa agentes de código para dobrar lançamentos trimestrais de features, mas o volume de suporte sobe e a retenção não melhora.
- **Implementação:** Associe cada coorte mensal de releases a uma auditoria obrigatória de adoção em 90 dias (espelhando a janela de 3 meses do estudo do NBER): acompanhe engajamento ativo total da coorte e a fração de features abaixo do piso mínimo de adoção, acionando descontinuação/consolidação quando a fatia sem uso crescer.

```text
MONTHLY RELEASE COHORT HEALTH CHECK (90-Day Window)
Metric                              | Pre-Agent Baseline | Post-Agent Q1 | Action
------------------------------------+--------------------+---------------+---------------------------
New features / apps shipped         |  12 / quarter      |  25 (+108%)   | Supply doubled
Total 90-day active user actions    |  1.40M             |  1.38M (-1%)  | FLAT -> No market expansion
Share below modest-usage floor      |  25% (3/12)        |  60% (15/25)  | ALERT -> Quality/Discovery gap
------------------------------------+--------------------+---------------+---------------------------
Policy: Freeze net-new launches when >40% of cohort misses 90-day floor;
        reinvest capacity into onboarding, polish, discovery & sunsetting unused code.
```

- **Resultado:** Impede que a oferta acelerada por IA vire um cemitério de features sem manutenção ao obrigar produto e engenharia a separar 'lançado' de 'adotado'.

### Como Aplicar Passo a Passo

1. Acompanhe uma métrica de engajamento por coorte de 90 dias pós-lançamento para cada onda de releases, em vez de encerrar a medição no deploy ou na aprovação da loja.
2. Meça a fração de novos apps, endpoints ou features que não atingem um piso modesto de uso — não apenas a contagem total de lançamentos.
3. Quando a oferta subir enquanto o uso da coorte fica estável, diagnostique explicitamente se a causa é queda de qualidade marginal ou gargalo de descoberta/onboarding antes de lançar mais.

- **Onde usar:** Estúdios de apps de consumo, organizações de produto SaaS e times de plataforma interna vendo crescimento rápido em lançamentos, microsserviços ou painéis gerados por IA.
- **Quando evitar:** Releases obrigatórias regulatórias, de segurança ou compliance onde o objetivo não é crescimento de engajamento de usuários.
- **Verificação:** Confirme que revisões trimestrais exibem tanto a contagem de releases quanto a taxa de adoção da coorte em 90 dias, com gatilho explícito de descontinuação ou elevação da barra de qualidade quando a fatia sem uso crescer.

### Trade-Offs

- **Lançar muitos experimentos rápidos feitos com IA vs. concentrar esforço em menos lançamentos de alto acabamento?** Lançamentos baratos só aumentam valor de opção quando descoberta e curadoria separam vencedores rápido; em mercados lotados com atenção escassa, inundar oferta dilui o acabamento e eleva a taxa de fracasso.
- **Otimizar para software de nicho 'cauda longa' vs. engajamento profundo em fluxos centrais?** Diferente dos livros assistidos por IA na Amazon (Reimers & Waldfogel 2026), lojas de apps mostram tração fraca de cauda longa até agora — micro-apps de nicho precisam de canais próprios de distribuição, não apenas listagem passiva em lojas.

### Erros Comuns e Anti-Padrões

- Contar o dobro de lançamentos de apps ou features como crescimento de valor ao cliente sem checar o uso da coorte em 90 dias.
- Assumir que lojas de software absorvem automaticamente oferta infinita de nicho como catálogos de conteúdo de cauda longa às vezes fazem.

### Conexões no Cérebro

- **[extends] arch-hard-parts** (build-your-own-trade-off-analysis): Estende a análise de trade-offs arquiteturais para além do custo interno de construção, incluindo dívida de manutenção e adoção escassa quando o custo de construir despenca.
- **[confirms] pragmatic-programmer** (before-the-project): Confirma a ênfase de PRAG em validar problemas reais de usuários antes de codar — baratear o código apenas amplifica o desperdício de construir o que ninguém usa.

---

## 5. Deslocando Gargalos a Jusante e a Curva J das Tecnologias de Propósito Geral

- **Seção original:** Looking ahead
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/nber-writing-code-vs-shipping-code-ai#shifting-the-bottlenecks-and-measurement

> **Em linguagem simples:** Um aumento de +50%–80% em projetos e +30% em releases entregues já é economicamente enorme — mesmo muito abaixo do salto de 180%–240% em commits —, e a história mostra que tecnologias de propósito geral só destravam toda a Curva J quando ferramentas complementares deslocam os gargalos a jusante: revisão de código, integração/testes automatizados e descoberta pelo usuário.

### Teoria Completa e Raciocínio

Os autores traçam uma conclusão equilibrada e rigorosa tanto para macroeconomistas quanto para líderes de engenharia. Primeiro, ganhos de IA no nível de tarefa não podem ser extrapolados ingenuamente para a produção agregada quando os estágios são complementos fortes: no software — o domínio prático mais avançado da IA — um salto de 180% (VoxEU) a 240% (revisão NBER) na atividade de codificação atenua para 30% em releases entregues e, até agora, nenhum ganho detectável em uso pelo consumidor. Qualquer modelo de crescimento ou previsão executiva que converta diretamente velocidade de tarefa (ou volume de tokens/commits) em produto final sem descontar gargalos a jusante superestimará sistematicamente o impacto de curto prazo.

Segundo, os autores alertam explicitamente contra subestimar os ganhos atenuados como pequenos. Um aumento de 50% (VoxEU) a 80% (revisão NBER de set/2026) em projetos e de 30% em releases entregues representa um efeito de produtividade notável para qualquer tecnologia de trabalho, mesmo antes de aparecer no consumo das lojas. Além disso, ferramentas agênticas capazes só se tornaram amplamente disponíveis a partir de 2025, e as estimativas do estudo sobem consistentemente a cada grande lançamento de modelo — indicando que o impacto na saída final ainda pode crescer conforme a tecnologia amadurece e se difunde.

Terceiro, o arcabouço de elos fracos aponta exatamente as três margens que organizações e criadores de ferramentas precisam monitorar e atacar a seguir: (1) produzir código que exija menos revisão humana — e amadurecer ferramentas de IA voltadas à revisão de código; (2) automatizar integração e testes para que a verificação escale no ritmo da geração; e (3) melhorar descoberta e adoção do lado do consumidor. Ecoando o padrão histórico das tecnologias de propósito geral documentado na Curva J de Produtividade de Brynjolfsson, Rock e Syverson (2021) — em que investimentos intangíveis complementares reorganizam fluxos e deslocam gargalos — os autores atualizam a máxima de Solow para 2026: até que esses gargalos a jusante se movam, 'pode-se ver a era da IA em toda parte no código, mas apenas parcialmente nas estatísticas de produção'.

### Princípio e Regra

- **Projete Verificação Complementar para Atravessar a Curva J de Produtividade:** Trate +30% em releases entregues como uma linha de base inicial forte — não o teto final — e aloque o capital de engenharia da era de IA nas três margens restritivas: código verificável com menos revisão, integração/testes automatizados e descoberta pelo usuário. *(Tecnologias de propósito geral só entregam seu maior retorno agregado depois que processos e ferramentas complementares dissolvem os gargalos expostos pela adoção inicial.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Alerta que extrapolar ganhos de tarefa (180% no VoxEU / 240% na rev. NBER -> 30% releases -> nenhum ganho detectável de uso) sem ajustar por gargalos a jusante superestima o impacto de curto prazo da IA.
- Enfatiza que +50% (+80% na rev. de set) em projetos e +30% em releases entregues ainda são economicamente relevantes para qualquer tecnologia de trabalho.
- Observa que ferramentas agênticas capazes só estão amplamente disponíveis desde 2025, os efeitos crescem a cada grande lançamento de modelo e provedores já miram os gargalos (ex.: ferramentas de revisão de código com IA).
- Identifica três margens para monitorar: produzir código que exija menos revisão humana, automatizar integração e testes, e melhorar descoberta e adoção pelos consumidores.
- Cita a Curva J de Produtividade de Brynjolfsson et al. (2021) para tecnologias de propósito geral e conclui: 'pode-se ver a era da IA em toda parte no código, mas apenas parcialmente nas estatísticas de produção'.

**O que inferimos para engenharia:**
- Times de engenharia de alta performance em 2026–2027 vão se diferenciar não por qual modelo de geração de código compram, mas por quão bem reduzem a carga de revisão (contratos tipados, especificações claras, pré-revisão por IA) e automatizam verificação e deploy ponta a ponta.
- Times de plataforma devem orçar explicitamente os 'intangíveis complementares da Curva J' — modernização de harnesses de teste, CI hermético, canários e telemetria — como parte de todo investimento em IA para código.

*O roadmap de investimento em 3 margens abaixo é um blueprint original operacionalizando as margens finais de Demirer, Musolff e Yang dentro de uma organização de engenharia.*

### Exemplo Prático (Exemplo Criado para Ensino): Plano de Investimento Complementar em 3 Margens para Cruzar a Curva J da IA

- **Cenário:** Uma organização de engenharia já atingiu +180% em commits e +30% em releases com agentes de código e quer destravar o próximo patamar de entregas sem esgotar revisores.
- **Implementação:** Divida o investimento anual de capacitação em IA explicitamente entre as três margens a jusante do artigo em vez de colocar 100% em upgrades de geração de código.

```text
AI ENGINEERING J-CURVE ALLOCATION (Post-Code-Gen Phase)
---------------------------------------------------------------------------
Margin 1: Lower Human Review Burden (35%)
  - Strict static types, architectural fitness functions & small-PR limits
  - AI pre-review triage (style, nullability, contract diffs) before human eyes
  - KPI: Median human review hours per merged PR (-40% target)

Margin 2: Automate Integration & Testing (40%)
  - Deterministic integration harnesses, hermetic test envs, merge queues
  - Automated canary verification + auto-rollback release pipelines
  - KPI: PR-to-Release pass-through ratio & flake-free CI time (<10 min)

Margin 3: User Discovery, Onboarding & Adoption (25%)
  - Instrumented 90-day cohort retention, in-product discovery & UX polish
  - Sunset budget for features below modest-usage floor
  - KPI: 90-day active user engagement per release cohort (+15% target)
```

- **Resultado:** Eleva diretamente a capacidade efetiva nos estágios a jusante, convertendo volume bruto de código de agentes em maior cadência de releases e adoção real pelos usuários.

### Como Aplicar Passo a Passo

1. Audite qual fração do orçamento de engenharia de IA hoje financia geração de código vs. revisão, testes automatizados, pipelines de release e instrumentação de adoção.
2. Adote invariantes verificáveis por máquina (tipagem forte, contratos de schema, suítes de testes) para que o código gerado exija menor carga cognitiva na revisão humana.
3. Combine cada adoção de agentes de código com investimento explícito em filas de merge, testes de integração herméticos e entrega progressiva automatizada.
4. Monitore se cada upgrade de modelo move Releases e Uso Ativo em 90 dias — não apenas Commits — para confirmar que os gargalos estão realmente cedendo.

- **Onde usar:** Roadmaps pluritrimestrais de engenharia, mandatos de times de plataforma e alinhamento de expectativas de produtividade com IA junto à diretoria.
- **Quando evitar:** Automatizar prematuramente pipelines complexos de release para um protótipo inicial não validado que ainda não conquistou um único usuário ativo.
- **Verificação:** Revise métricas trimestrais para confirmar que o tempo em fila de revisão humana e as falhas de integração no CI caem enquanto releases entregues e engajamento em 90 dias sobem.

### Trade-Offs

- **Esperar passivamente por modelos mais inteligentes vs. construir infraestrutura complementar de verificação agora?** Embora os ganhos cresçam a cada grande lançamento de modelo, modelos mais fortes continuam esbarrando em revisão manual, testes instáveis e barreiras lentas de release sem infraestrutura complementar da Curva J.
- **Afrouxar o rigor da revisão humana para destravar releases vs. automatizar verificação para ganhar velocidade segura?** Aprovar diffs de IA sem critério eleva temporariamente as releases ao custo de incidentes, falhas de segurança e queda de qualidade marginal; testes automatizados, contratos e pré-revisão por IA preservam qualidade enquanto aumentam vazão.

### Erros Comuns e Anti-Padrões

- Declarar a IA para código um fracasso porque o uso agregado está estável — ignorando que +50%–80% em projetos e +30% em releases já são ganhos historicamente grandes ainda no início da Curva J.
- Carimbar revisões humanas de código sem rigor para forçar aumento de releases em vez de investir em contratos verificáveis por máquina e suítes automatizadas de testes.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (pragmatic-projects): Confirma a insistência de PRAG na automação implacável de testes, builds e releases — exatamente os investimentos complementares necessários para atravessar a Curva J de produtividade da IA.
- **[updates] ai-engineering** (rag-and-agents): Atualiza a visão de agentes em AIE mostrando que o próximo ciclo de valor migra da geração de código para revisão agêntica, automação de testes e verificação de releases.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected VoxEU Chart) — Atenuação de Produtividade nos Seis Estágios da Hierarquia de Produção de Software

- **O que mostra:** Variação percentual média pós-adoção em escala logarítmica ao longo de seis camadas plotadas — adicionando Arquivos Tocados à hierarquia de cinco estágios do texto (Linhas de Código -> Commits -> Pull Requests -> Projetos -> Releases Entregues) para exibir Linhas de Código, Arquivos Tocados, Commits, Pull Requests, Repositórios Tocados e Releases — para três gerações cumulativas: Autocomplete (círculo azul, ex.: GitHub Copilot no lançamento), + Sync Agent (triângulo vermelho, ex.: Claude Code local) e + Async Agent (quadrado verde, ex.: OpenAI Codex remoto), com multiplicadores acumulados caindo de 17,3× até 1,3×.
- **Como ler:** Leia da esquerda para a direita, da saída bruta de digitação (Linhas de Código) até o software entregue (Releases), e verticalmente em cada estágio de azul (Autocomplete) para vermelho (+ Sync Agent) e verde (+ Async Agent). Observe tanto a queda acentuada entre estágios quanto o desaparecimento da distância entre vermelho e verde ao chegar em Releases (~30% em ambos).
- **Insight central:** Enormes saltos de código entre gerações (17,3× LOC, 2,8× commits no VoxEU / 240% na rev. NBER de set) comprimem-se para +30% em releases entregues (1,3×) porque revisão, integração e release humanos atuam como complementos fortes (σ = 0,23).

```text
Avg. % Change After Adoption (Log Scale) — Cumulative Across 3 Generations
  2000% | [■ 17.3x]  <-- + Async Agent (e.g. OpenAI Codex remote)
  1000% |  ▲         <-- + Sync Agent  (e.g. Claude Code local)
   500% |            [■ 3.9x]
   200% |  ●          ▲         [■ 2.8x]  [■ 2.5x]
   100% |                        ▲         ▲
    50% |             ●                            [■ 1.5x]
    25% |                        ●                  ▲         [■ 1.3x] ▲
    10% |                                  ●        ●           ●
     2% +------------------------------------------------------------------
          Lines of    Files     Commits    Pull     Repos    Releases
           Code      Touched              Reqs     Touched   (+30%)
                                                               ^
   Note: Sep 2026 NBER rev (>500k devs):                       |-- Sync & Async
   Commits +240% -> Projects +80% -> Releases +30% (sigma = 0.23)  converge here!
```

### Figure 2 (Inspected VoxEU Chart) — Disparada na Oferta de Apps iOS vs. Engajamento Estável por Coorte nos 3 Primeiros Meses

- **O que mostra:** Duas séries mensais lado a lado da Apple App Store com a Era da Codificação Agêntica sombreada a partir de fevereiro de 2025: o painel esquerdo mostra novos apps mensais dobrando de uma base estável de ~30 mil–50 mil/mês (2021–2024) para ~90 mil–110 mil/mês no início de 2026; o painel direito mostra o total de avaliações acumuladas por cada coorte mensal nos três primeiros meses estável ou em leve queda em torno de ~1,0M–1,5M frente aos picos de 2024 (~1,5M–2,5M).
- **Como ler:** Compare a região sombreada da Era da Codificação Agêntica (a partir de fev/2025) nos dois painéis: a linha de tendência dispara para cima à esquerda (# de Novos Apps) enquanto permanece estável ou levemente descendente à direita (Avaliações da Coorte nos 3 primeiros meses). O artigo reporta séries análogas para Google Play, Chrome Web Store e SourceForge confirmando uso estável ou em queda nas quatro lojas, destacando explicitamente que o padrão é mais limpo no iOS.
- **Insight central:** Dobrar a oferta de software não expandiu o uso total pelos consumidores nem criou uma cauda longa pujante — apontando para queda de qualidade marginal, atenção/descoberta escassas dos usuários ou ambos.

```text
  LEFT: # of New iOS Apps / Month       |  RIGHT: First-3-Month Cohort Ratings
                                        |
  100k |                      [SHADED]  |  2.5M |    |            [SHADED]
   90k |                       /  |     |  2.0M |    |   |        Agentic Era
   60k |     |                /   |     |  1.5M | |  |-\-|-\       (Feb 2025+)
   45k | -\--|-\---/----/----/    |     |  1.0M | |\/   |   \--/\--\---
   30k |   \/   \-/ \--/          |     |  0.5M |                      
     0 +--------------------------+     |     0 +---------------------------+
       2021  2022  2023  2024 2025 2026 |          2024      2025      2026
       Baseline ~40k -> ~2x (>90k-110k) |       Flat/declining (~1.0M-1.5M)
                                                -> More apps miss modest audience
```

## Gerações de Ferramentas de IA e Resultados no Ecossistema ao Longo da Hierarquia de Produção

| Geração / Escopo | Ferramentas Representativas | Volume de Código e Commits | PRs e Projetos | Releases e Uso no Mercado | Gargalo Principal |
| --- | --- | --- | --- | --- | --- |
| Ger. 1: Autocomplete (desde 2021) | GitHub Copilot (no lançamento) | +30% commits (rev. NBER set) / ~40% (VoxEU jun); ~200%+ LOC | ~10%–11% PRs; ~13%–14% repositórios tocados | ~10% releases (intervalo de confiança amplo) | Digitação alivia; design, revisão e integração seguem humanos |
| Ger. 2: + Agentes Síncronos / Interativos | Claude Code (execução local) | Acumulado +180% (rev. set) / ~140% (VoxEU) commits; síncrono isolado >7× LOC | Síncrono isolado +65% PRs; acumulado ~40% repositórios | Síncrono isolado +20% releases; acumulado ~30% releases | Inchaço de diffs satura revisão humana e testes de integração |
| Ger. 3: + Agentes Assíncronos / Autônomos | GitHub Coding Agent, OpenAI Codex (remoto) | Acumulado +240% (rev. set) / ~180% (VoxEU, 2,8×) commits; 17,3× LOC; 3,9× arquivos | 2,5× PRs; +80% projetos (rev. set) / 1,5× (~50%, VoxEU) | 1,3× (+30%) releases nas duas versões; elasticidade IA–humano σ = 0,23 | Forte complementaridade O-ring em revisão humana, QA e release |
| Ecossistemas Agregados (2025–abr/2026) | GitHub + Apple App Store, Google Play, Chrome Web Store, SourceForge | >5% dos commits públicos no GitHub só do Claude Code (piso inferior no início de 2026) | PRs mergeados e novos repositórios aceleram no agregado desde início de 2025 | Novos apps iOS ~2×; Chrome sobe; Play reverte queda; SourceForge estável; uso em 3 meses estável/em queda em todas | Barra menor de qualidade marginal e atenção/descoberta escassas do consumidor |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] ai-engineering#evaluate-ai-systems** (2026-05-28): Atualiza o Cap. 4 de AIE com evidência de estudo de eventos pareado em 2026 com 100 mil–500 mil devs no GitHub: ganhos de tarefa (17,3× LOC, 180%–240% commits) atenuam para +30% em releases e ganho zero em uso nas lojas, provando que avaliações corporativas de IA precisam instrumentar o funil completo de entrega e não proxies de tarefa ou tokens.
- **[CONFIRMS] fundamentos-arq#making-teams-effective** (2026-05-28): Confirma a visão de fluxo sistêmico de FSA2 sobre eficácia de times: com elasticidade de substituição IA–humano estimada em 0,23, acelerar a geração local de código satura os estágios humanos a jusante (revisão, integração, testes, release) se a topologia do time e a automação de entrega não evoluírem junto.
- **[CONFIRMS] pragmatic-programmer#pragmatic-projects** (2026-05-28): Confirma a disciplina central de PRAG de automação implacável de testes, integração e release: à medida que três gerações de IA removem o atrito de escrever código, testes automatizados e engenharia de release sem fricção viram exatamente as alavancas que definem quanto código gerado chega a produção.
- **[UPDATES] legacy-code#working-with-feedback** (2026-05-28): Atualiza o imperativo de feedback rápido de Feathers para a era agêntica: quando agentes de IA expandem o volume de código em até 17,3× e arquivos tocados em 3,9×, inspeção humana manual não escala — tornando harnesses de teste automatizados e loops rápidos de feedback a alavanca decisiva para quebrar o gargalo O-ring de verificação.
