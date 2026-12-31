# ART-46 · Como deixamos o claude.ai 3x mais rápido em duas semanas

> Como a Anthropic fez merge de mais de 3.000 mudanças sem incidentes em mais de 150 threads paralelas no Slack, transformando proxies determinísticos de laboratório e catracas de CI em um motor agêntico de performance.

- **Autor / Organização:** Raymond Wang, Sam Attard, and Issac G. · Anthropic
- **Publicado em:** 2026-09-23
- **Trilha:** Prática de Engenharia
- **Fonte Original:** https://claude.dev/blog/how-we-made-claude-ai-faster/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-claude-ai-3x-faster
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 16/17 extracted (1 skipped)

## Entendendo o Artigo

- **Problema resolvido:** A otimização de performance em apps web e desktop que evoluem rápido normalmente se arrasta porque a latência de relógio é ruidosa demais para gates de CI, ciclos de deploy e espera em campo limitam a velocidade de iteração e correções isoladas degradam rápido conforme novas features entram.
- **Público-alvo:** Engenheiros staff/principal de frontend e Electron, engenheiros de performance, gestores de engenharia conduzindo sprints assistidos por IA e times de plataforma/DX projetando guardrails de CI e loops de observabilidade.
- **Argumento central:** Assim que um agente de código consegue medir uma dimensão de forma determinística no laboratório — e você prova que essa contagem se correlaciona com a latência real de relógio — medir deixa de ser o passo zero passivo e vira o passo um da escalada automatizada; a alavanca humana migra para inventar novas medições, impor catracas de CI que só apertam e guardrails de rollout, e direcionar ambição, critério de UX e limites de complexidade.
- **Progressão:** O artigo avança da instrumentação de jornadas via Datadog MCP (4 jornadas, 13 métricas comparáveis, 12/13 metas batidas no Dia 3), para proxies determinísticos de laboratório e catracas de CI (Valgrind Ir, contagens no navegador e provas de correlação), para escala horizontal por threads (>150 threads simultâneas no Slack e 5 bugs profundos revelados por contagem), para guardrails multicamada contra regressão e rollouts graduais (pilha de 4 camadas do static composer + bug de prerender do Chrome), para os três pilares de condução humana (ambição, gosto e direção), culminando na missão lateral determinística de streaming a 120 Hz / 8,33 ms.

### Como Explicar para Humanos

Pense nisso como trocar a otimização no chute por 150 minilaboratórios científicos rodando em paralelo dentro de um único canal do Slack. Em vez de esperar dias por timers ruidosos de produção, os engenheiros deram ao Claude contadores determinísticos (instruções de CPU, commits do React, layout shifts, passos de frame de 8,33 ms), exigiram prova de correlação com velocidade real, travaram cada ganho com uma catraca de CI que só desce e concentraram o tempo humano em elevar a ambição, julgar gosto visual e barrar PRs complexos demais.

### Como Operacionalizar em LLMs

Operacionalize este playbook sempre que otimizar latência ou responsividade com agentes de código: (1) instrumente primeiro as principais jornadas ponta a ponta separando trabalho de cliente e servidor; (2) crie proxies determinísticos de laboratório (Valgrind Ir + `node --predictable`, cobertura V8, commits do React, Layout Instability API, begin-frame de 120 Hz no DevTools) e prove correlação empírica com tempo de relógio antes de escalar; (3) conduza threads estreitas focadas em uma métrica que entregam PRs com testes unitários e feature flags e apertam automaticamente o teto do CI a cada ganho validado; (4) proteja otimizações frágeis com testes multicamada de drift/pixel/campo e rollouts graduais; e (5) mantenha decisões humanas explícitas para ambição, gosto de UX e teto de complexidade.

## Princípios Centrais

- **Medir É o Passo Um da Escalada:** Com agentes de código capazes, adicionar uma métrica confiável deixa de ser observação passiva e destrava imediatamente a otimização automatizada, tornando novas medições a jogada de maior alavancagem.
- **Escale Proxies Determinísticos Provados Contra o Relógio:** Troque benchmarks ruidosos em milissegundos no CI por contagens determinísticas (instruções de CPU, commits React, layout shifts, passos de begin-frame), mas remova qualquer proxy que não prove ganho real no relógio.
- **Trave Cada Ganho com Catracas de CI Só para Baixo:** Ganhos de performance degradam rápido em bases ativas se cada melhoria validada não rebaixar automaticamente um teto no CI e combinar otimizações frágeis com guardrails de drift e campo.
- **Escale Horizontalmente com Threads Estreitas de Métrica Única:** Delimite cada thread do agente a uma única jornada ou benchmark dentro de um canal compartilhado transparente para que mais de 150 threads paralelas somem ganhos sem colisões nem perda de visibilidade.
- **Conduza Agentes em Ambição, Gosto e Direção de Complexidade:** Loops agênticos de alta velocidade não são autônomos: humanos precisam empurrar além de estimativas conservadoras e metas iniciais, arbitrar trade-offs visuais de UX e vetar PRs complexos que entregam ganho mínimo.
- **Combine Guardrails de Laboratório com Rollouts Graduais em Campo:** Ambientes headless de laboratório não reproduzem toda peculiaridade real de navegador ou máquina corporativa; feature flags curtas, dogfooding interno, rampas de 1% e telemetria subpixel fecham essa lacuna.

---

## 1. Telemetria Comparável de Jornadas, Brief Permanente e Metas Batidas no Dia 3

- **Seção original:** Introduction & ## THE BRIEF
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-claude-ai-3x-faster#telemetry-brief-and-journeys

> **Em linguagem simples:** Antes de otimizar uma linha de código, a Anthropic centralizou a sprint em um único canal do Slack com instruções permanentes ao agente, usou o Datadog MCP para escolher as 4 jornadas que cobrem 95% do uso, padronizou as 13 medições para serem comparáveis e viu o Claude bater 12 das 13 metas já no Dia 3.

### Teoria Completa e Raciocínio

Durante uma sprint de duas semanas em agosto (comparando dados de Real User Monitoring de 13 de agosto vs. 27 de agosto), a Anthropic deixou a experiência central do `claude.ai` e do app desktop cerca de 3x mais rápida — fazendo merge de mais de 3.000 mudanças sem um único incidente para clientes ou rollback. Todo o trabalho rodou em um só canal do Slack (`#claude-apps-perf`) com o Claude Tag rodando um modelo interno de pesquisa comparável ao Opus 5.5. Em vez de perseguir queixas avulsas, o time abriu o canal com um brief permanente para o `@Claude`: monitorar deploys contra regressões, auditar a precisão da telemetria, manter dashboards curados, resolver problemas óbvios, propor projetos de performance e conversar com os humanos — reconhecendo desde o início que autonomia total ainda não era possível.

Em seguida, o Claude analisou dados reais de uso pelo servidor MCP do Datadog e isolou as quatro jornadas de maior impacto, responsáveis por 95% da atividade dos usuários: abrir o app, iniciar uma conversa, carregar uma conversa existente e enviar uma mensagem. Entre web, desktop e os produtos da empresa, essas quatro jornadas formaram treze medições distintas. O passo decisivo foi recusar métricas incompatíveis: o time adicionou instrumentação até que todas as treze medições começassem exatamente na interação do usuário, terminassem na renderização final do resultado e separassem com clareza o tempo de cliente do tempo de servidor.

Com baselines limpas, o time listou cerca de vinte projetos escolhidos a dedo, pediu ao Claude para estimar o ganho de cada um em milissegundos e somou essas estimativas como metas da sprint. Doze das treze metas foram batidas até o Dia 3. Os ganhos iniciais de abertura vieram de embutir um composer estático direto no HTML para permitir digitação durante a inicialização do React e pré-compilar um cache de código V8 para o processo principal do app desktop não recompilar do zero. Na navegação, manter o composer montado entre conversas, fazer prefetch de sessões no hover e cortar 90% dos re-renders da barra lateral trouxeram saltos imediatos.

Como o brief também abria espaço para o Claude propor novas frentes, essas investigações rapidamente superaram a lista inicial. Em vez de encerrar a sprint no Dia 3, os engenheiros renovaram as metas e convidaram explicitamente o agente a buscar terrenos inexplorados — incluindo ideias 'malucas' ('WACKY ideas'). Em 27 de agosto, o p75 até uma página digitável no carregamento limpo do `claude.ai` caiu de 3,1 s para 0,55 s, iniciar uma nova sessão do Claude Code caiu de 0,8 s para 0,3 s e carregar uma sessão cloud do Claude Cowork caiu de 2,6 s para 0,73 s — economizando dezenas de milhares de horas de espera por dia.

### Princípio e Regra

- **Instrumente Primeiro Jornadas Comparáveis da Interação ao Render:** Antes de iniciar uma sprint de performance, concentre-se nas jornadas que geram ~95% do uso e normalize cada métrica com início na interação do usuário, fim na renderização completa e separação cliente vs. servidor. *(Timers inconsistentes escondem regressões e desviam esforço entre cliente e backend; marcas comparáveis da interação ao render transformam estimativas em milissegundos em metas verificáveis.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Sprint de duas semanas em agosto (RUM 13/ago vs. 27/ago); ganho de ~3x no claude.ai e app desktop; >3.000 mudanças sem nenhum incidente para clientes ou rollback; Claude Tag com modelo interno ~Opus 5.5.
- Ganhos no p75 nas 4 jornadas (95% da atividade): carga digitável do claude.ai 3,1 s → 0,55 s; nova sessão Claude Code 0,8 s → 0,3 s; sessão cloud Claude Cowork 2,6 s → 0,73 s; economia de dezenas de milhares de horas de usuário por dia.
- Análise de uso via Datadog MCP mapeou 4 jornadas (abrir app, iniciar conversa, carregar conversa existente, enviar mensagem) em 13 medições do clique/interação ao resultado renderizado, separando cliente e servidor.
- Começaram com ~20 projetos selecionados e estimativas em ms feitas pelo Claude; bateram 12 de 13 metas no Dia 3 com composer estático no HTML, cache de código V8 pré-compilado no processo principal do desktop, composer mantido montado, prefetch no hover e redução de 90% nos re-renders da sidebar.

**O que inferimos para engenharia:**
- Conectar agentes de código diretamente à telemetria de produção via MCP elimina dias de passagem de bastão entre 'o que está lento?' e 'qual PR corrige isso?'.
- Renovar metas no meio da sprint assim que os objetivos iniciais caem impede que time e agentes desacelerem após colher apenas os ~20 projetos óbvios planejados.

*A especificação de telemetria interação-ao-render abaixo é um blueprint original ilustrando como padronizar marcas comparáveis com separação cliente/servidor antes de lançar uma sprint agêntica.*

### Exemplo Prático (Exemplo Criado para Ensino): Especificação de Instrumentação Comparável da Interação ao Render

- **Cenário:** Um time de app web + Electron tem timers legados inconsistentes (uns param na resposta da API, outros no mount do React) e quer rodar uma sprint de performance de duas semanas assistida por agentes.
- **Implementação:** Defina um contrato único de telemetria para todas as jornadas principais capturando início da interação (`t0`), tempo de rede/servidor (`t_net`) e prontidão pós-paint (`t_paint`), expondo os dashboards ao agente via MCP.

```text
type JourneyMetric = {
  journey: 'app_launch' | 'new_chat' | 'load_chat' | 'send_message';
  platform: 'web' | 'desktop';
  product: 'chat' | 'code' | 'cowork';
  t0_interactionMs: number;      // Real click/keydown/navigation start
  t_serverMs: number;            // Backend + network time only
  t_clientMs: number;            // JS parse + state + React + paint
  t_totalRenderMs: number;       // t_serverMs + t_clientMs (double-rAF paint)
};

// Gate: no optimization PR counts toward sprint targets until
// all 13 (journey x platform x product) series emit this exact schema.
```

- **Resultado:** Cada thread compara números idênticos de p75 da interação ao render e identifica na hora se o gargalo está no servidor ou na renderização do cliente.

### Como Aplicar Passo a Passo

1. Consulte a telemetria de uso (ex.: via Datadog MCP) para ranquear jornadas por volume e escolher o conjunto mínimo que cobre ~95% da atividade.
2. Audite e corrija a instrumentação para que todas as jornadas usem as mesmas fronteiras: início real da interação, conclusão renderizada e quebra explícita entre cliente e servidor.
3. Crie um único canal compartilhado (Slack/chat) com um brief permanente para o agente cobrindo monitoramento de deploy, higiene de telemetria, correções proativas e novas propostas.
4. Alimente um backlog inicial com estimativas em milissegundos, mas agende uma revisão de metas no meio da sprint para continuar explorando quando o plano inicial terminar cedo.

- **Onde usar:** Superfícies de produto (web, desktop, mobile) com tráfego real onde a latência percebida mistura rede/servidor e renderização no cliente.
- **Quando evitar:** Protótipos pré-lançamento sem tráfego real ou pipelines batch de backend onde fronteiras de interação-ao-render percebidas por humanos não se aplicam.
- **Verificação:** Confirme que todas as séries de jornada nos dashboards de RUM compartilham definições idênticas de início/fim e separam cliente + servidor sem pontos cegos.

### Trade-Offs

- **Gastar o Dia 1 corrigindo telemetria vs. pular direto para correções óbvias?** Instrumentar antes atrasa o primeiro PR em horas, mas sem baselines comparáveis nem humanos nem agentes conseguem separar ganhos reais no p75 de ruído de medição ou variação do servidor.
- **HTML estático + cache V8 vs. manter um boot SPA puro mais simples?** Embutir um composer estático e pré-compilar bytecode V8 entrega quedas drásticas na abertura (3,1 s → 0,55 s p75), mas cria complexidade de alinhamento na hidratação e cache de build que exige guardrails automatizados.

### Erros Comuns e Anti-Padrões

- Começar uma sprint de performance usando métricas legadas inconsistentes que param na resposta da API e ignoram hidratação React e paint.
- Declarar vitória assim que o backlog planejado termina em vez de deixar agentes explorarem gargalos recém-descobertos.

### Conexões no Cérebro

- **[confirms] philosophy-design** (designing-for-performance): Confirma a regra do Cap. 20 de Ousterhout de medir antes e depois no caminho crítico — escalando-a para 13 métricas comparáveis da interação ao render.
- **[confirms] fundamentos-arq** (identifying-architecture-characteristics): Alinha-se ao princípio de FSA2 de vincular características arquiteturais diretamente aos fluxos centrais de negócio/usuário (as 4 jornadas com 95% da atividade).

---

## 2. Proxies Determinísticos de Laboratório, Provas de Correlação e Catracas de CI

- **Seção original:** ## ANYTHING CAN BE HILL CLIMBED
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-claude-ai-3x-faster#deterministic-benchmarks-and-ratchets

> **Em linguagem simples:** Milissegundos de relógio são ruidosos demais para gates de CI e lentos demais para esperar deploys. Ao trocar por contagens determinísticas (instruções de CPU no Valgrind, commits do React, chamadas V8, recálculos de estilo/layout, mutações DOM), provar que cada uma acompanhava a velocidade real e travar cada ganho em uma catraca diária no CI, a Anthropic transformou a própria medição em um motor automático de otimização.

### Teoria Completa e Raciocínio

Para iterar mais rápido do que a cadência de deploy e deixar o Claude trabalhar de forma assíncrona por horas — inclusive de madrugada — o time precisava de benchmarks de laboratório que não dependessem de tráfego em produção nem de médias estatísticas ruidosas. Tempo de relógio é o que o usuário sente, mas agendamento de CPU, variação térmica e ruído de fundo tornam milissegundos instáveis demais para barrar PRs no CI. Sam Attard disparou a virada no `#claude-apps-perf` ao perguntar se podiam medir contagem de instruções JavaScript em vez de relógio.

O Claude desenhou uma escada completa de medições determinísticas. Para caminhos quentes de JS puro, propôs contar instruções literais de CPU (`Ir`) rodando o benchmark sob o Valgrind com `node --predictable` contra uma baseline versionada — entregando leitura exata em uma única execução, sem estatística. Para caminhos de navegador, onde o Chromium não expõe contagem de instruções, propôs uma escada de proxies determinísticos: commits do React por interação, contagem de chamadas via cobertura precisa do V8, contagens de recálculo de estilo e layout, e mutações de DOM. Onze minutos depois, cinco threads paralelas já rodavam — uma para cada tipo de medição.

Ponto essencial: o time tratou cada benchmark novo com ceticismo rigoroso. Toda métrica tinha duas funções: primeiro, um número que o Claude podia derrubar no laboratório; segundo, um guardrail no CI cujo teto só podia descer (catraca). Se um benchmark fosse instável (flaky) ou não se correlacionasse com a latência real do usuário, o time o descartava em vez de deixar o Claude escalar a colina errada; antes de adotar qualquer proxy, os engenheiros impuseram uma regra dura exigindo prova empírica de que derrubar aquela métrica gerava ganho mensurável em tempo de relógio, ou o benchmark seria removido.

O Claude executou essa prova em dois caminhos quentes: a rotina que monta a árvore de mensagens de uma conversa e um scanner de linhas de status na saída do Claude Code. O profiling no Valgrind revelou que um quarto (25%) das instruções da montagem da árvore ia para lookups megamórficos de dicionário resolvendo o mesmo ID de mensagem três vezes. Uma hora depois, as instruções caíram 48% e 31%, enquanto o tempo de relógio despencou 78% e 44%. Os dois entraram como catracas no CI: qualquer PR que subisse instruções quebrava o build, e um job diário abaixava o teto sempre que a contagem caía. Isso selou a lição central da sprint: medir costumava ser o 'passo zero' passivo — adicionar uma métrica, esperar os dados chegarem e só então começar a entender o problema —, mas com o Claude vira o passo um da escalada, fazendo de 'encontrar mais coisas para medir' o trabalho de maior alavancagem.

### Princípio e Regra

- **Proxy Determinístico + Prova de Correlação + Catraca Auto-Ajustável:** Otimize agentes sobre contagens determinísticas de execução única, exija prova explícita de que reduzir a contagem corta latência real de relógio e imponha um teto no CI que rebaixa automaticamente a cada ganho. *(Métricas determinísticas eliminam flakiness no CI e atrasos de feedback noturno, provas de correlação impedem otimização inútil de proxy e catracas automáticas impedem a degradação dos ganhos.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Sam pediu alternativas ao tempo de relógio (contagem de instruções JS); Claude propôs Valgrind `Ir` + `node --predictable` ('uma execução, sem estatística') para JS puro, e commits React/interação, chamadas via cobertura precisa do V8, recálculos de layout/estilo e mutações DOM no navegador.
- 11 minutos depois, 5 threads paralelas rodavam (instruções, chamadas V8, commits React, recálculos de estilo e mutações DOM).
- Cada benchmark tinha dois papéis: métrica de laboratório para escalar e guardrail de CI que só desce; se um benchmark fosse instável (flaky) ou não se correlacionasse com a latência real do usuário, era descartado/removido para o Claude não escalar a colina errada.
- Dois caminhos quentes provados: montagem da árvore de mensagens (25% das instruções em lookups megamórficos de dicionário resolvendo o mesmo ID 3 vezes) e scanner de status do Claude Code. Em 1 hora: instruções -48% e -31%, tempo de relógio -78% e -44%. Duas catracas no CI + job diário abaixando o teto.
- Lição central: 'Com o Claude, medir algo o torna tratável.' Medir passou de passo zero (instrumentar, esperar dados e só depois entender) para passo um da escalada.

**O que inferimos para engenharia:**
- O fato de -48% em instruções gerar -78% em tempo de relógio mostra como falhas de cache megamórficas e desotimizações de hidden class penalizam o relógio mais do que a contagem bruta — tornando o Valgrind `Ir` um ótimo detector de patologias de inline cache no V8.
- Jobs diários para abaixar o teto eliminam o atrito humano de atualizar baselines em cada PR e evitam conflitos de merge em um arquivo único entre 150 threads paralelas.

*O script de verificação de catraca CI com Valgrind + `node --predictable` e o job diário de ajuste de teto abaixo são criações originais demonstrando o padrão de benchmark determinístico da Anthropic.*

### Exemplo Prático (Exemplo Criado para Ensino): Catraca Determinística de CI com Valgrind `Ir` + Ajuste Diário de Teto

- **Cenário:** Um parser/construtor de árvore em JS puro sofre variação de 15% no tempo de relógio no CI, bloqueando otimização automatizada por agentes.
- **Implementação:** Meça `Ir` (instruções lidas) uma vez sob `valgrind --tool=callgrind` com `node --predictable`, reprove qualquer PR acima do teto em `perf-ratchets.json` e rode um job diário que rebaixa os tetos sempre que a main melhorar.

```text
#!/usr/bin/env bash
set -euo pipefail
BENCH="$1" # e.g. message-tree-assemble
CEILING=$(jq -r --arg k "$BENCH" '.[$k].maxIr' perf-ratchets.json)

valgrind --tool=callgrind --callgrind-out-file=/tmp/cg.out \
  node --predictable "benches/${BENCH}.mjs" >/dev/null 2>&1
ACTUAL=$(grep '^summary:' /tmp/cg.out | awk '{print $2}')

echo "${BENCH}: Ir=${ACTUAL} (ratchet ceiling=${CEILING})"
if (( ACTUAL > CEILING )); then
  echo "FAIL: instruction regression (+$((ACTUAL - CEILING)) Ir)" >&2
  exit 1
fi
# Nightly cron job: if ACTUAL < CEILING, update perf-ratchets.json -> ACTUAL
```

- **Resultado:** Gate de CI sem flakiness em execução única permite iteração noturna dos agentes sem falsos positivos, enquanto o aperto diário garante que cada ganho permaneça travado.

### Como Aplicar Passo a Passo

1. Combine cada caminho quente ao proxy determinístico de menor ruído disponível: Valgrind `Ir` + `node --predictable` para JS puro, ou commits React / cobertura precisa V8 / recálculos de estilo / mutações DOM no navegador.
2. Antes de promover um benchmark ao CI, faça uma validação de 1 hora exigindo que o agente derrube o proxy e prove ganho real no tempo de relógio; remova proxies sem correlação.
3. Versione a contagem de baseline no repositório como teto rígido de falha no CI (`actual <= ceiling`).
4. Agende um job diário automatizado que reavalia a `main` e gera um commit abaixando o teto sempre que a contagem melhorar.

- **Onde usar:** Módulos JS/TS limitados por CPU, caminhos de renderização React, loops quentes de CSS/DOM e qualquer subsistema otimizado iterativamente por humanos ou agentes.
- **Quando evitar:** Endpoints puramente limitados por I/O ou latência de rede onde instruções de CPU ou contagens de DOM não têm relação causal com a latência percebida.
- **Verificação:** Rode o benchmark duas vezes seguidas e confirme variância <=0,1%, depois valide que uma regressão proposital quebra o CI enquanto uma otimização aprovada reduz o teto salvo.

### Trade-Offs

- **Contagens determinísticas de proxy vs. benchmarks diretos de relógio no CI?** Tempo de relógio captura a latência ponta a ponta real (incluindo localidade de cache e I/O), mas exige múltiplas amostras estatísticas e oscila em runners compartilhados; contagens determinísticas rodam uma vez de forma limpa, desde que a correlação com o relógio seja provada antes.
- **Job diário em lote para abaixar a catraca vs. exigir que cada PR altere o arquivo de baseline?** Atualizar um arquivo de baseline compartilhado em todo PR de otimização causa conflitos constantes de merge entre threads paralelas; um job diário isola essas atualizações mantendo o aperto contínuo.

### Erros Comuns e Anti-Padrões

- Deixar um agente otimizar um proxy determinístico indefinidamente sem antes provar que derrubá-lo melhora a latência real de relógio.
- Configurar limites de performance no CI com folga de 10%–20% para mascarar timers instáveis, permitindo regressões graduais por 'morte por mil cortes'.

### Conexões no Cérebro

- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Eleva as fitness functions automatizadas de FSA2 com proxies determinísticos de execução única e catracas diárias auto-ajustáveis que barram degradação a mais de 200 PRs/dia.
- **[updates] philosophy-design** (designing-for-performance): Estende o conselho de profiling de Ousterhout com Valgrind `Ir` + `node --predictable` e escadas de contagens determinísticas no navegador feitas para escalada agêntica.

---

## 3. O Loop de Seis Passos por Thread, Escala Horizontal (>150 Threads) e Cinco Descobertas por Contagem

- **Seção original:** ## THE LOOP, THREAD BY THREAD & ## SCALING HORIZONTALLY
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-claude-ai-3x-faster#thread-loop-and-horizontal-scale

> **Em linguagem simples:** Assim que uma thread no Slack passou a rastrear fluxos lentos, criar benchmark que falha no laboratório, subir PRs com flag, ler RUM e abaixar a catraca, escalar significou abrir mais de 150 threads paralelas — e cada novo contador revelou custos ocultos surpreendentes, de 6.900 hooks na digitação até congelamentos de regex por travessão em UTF-16.

### Teoria Completa e Raciocínio

No `#claude-apps-perf`, toda investigação convergiu para um loop fechado de seis passos: (1) alguém abre uma thread sobre um trecho lento — geralmente com print ou gravação de tela; (2) o Claude rastreia o fluxo e encontra ou cria um benchmark de laboratório que reproduz o problema; (3) com resultado promissor no lab, o Claude volta com um ou mais PRs dimensionados por risco e facilidade de revisão, colocando qualquer efeito visível atrás de feature flag; (4) após o deploy, o Claude acompanha a subida e lê os dados de campo; (5) se o RUM melhorar, trava o ganho abaixando a catraca — caso contrário desliga a flag e itera; (6) em vez de fechar a thread, procura o próximo ponto lento da mesma jornada.

A thread de jank na barra lateral mostra como instrumentação sob medida vence métricas genéricas da web. Uma gravação mostrava linhas de Chat e Cowork chegando em momentos diferentes e pulando após o carregamento (na FIG A em 4G limitado em 4,38 s: 10 linhas pulam, 9 aparecem e 4 somem), mas os monitores não acusavam nada porque o Cumulative Layout Shift (CLS) marcava só ~0,008 — muito abaixo do limite 'bom' de 0,1. Seguindo a ideia de Issac de usar a Layout Instability API diretamente, o Claude criou telemetria mapeando os `sources` de cada entrada `layout-shift` para uma região nomeada (`sidebar`, `transcript`) e fase (`before first paint`, `after typeable`), mais um teste de integração que abria a página com a sidebar populada, segurava os dados da sidebar até depois do first paint e falhava diante de qualquer deslocamento em qualquer região nomeada — ficando vermelho em 20/20 execuções na `main` e verde em 20/20 no PR. O campo revelou então que 31% dos carregamentos web moviam algo após a página ficar usável sem interação do usuário, permitindo ao Claude zerar lotes de culpados por nome: um cabeçalho atrasado, um cursor deslizando de lado quando o nome do usuário carregava e uma lista pulando quando a barra de rolagem surgia — até nada mais se mexer.

Escalar horizontalmente significou multiplicar threads que funcionavam: no auge, o time rodou mais de 150 threads simultâneas, com threads individuais entregando de 50 a 100 PRs de otimização e dias de pico passando de 200 mudanças mergeadas. Cada vez mais, o próprio Claude abria threads novas a partir de jobs noturnos ou investigações paralelas — ganhando da engenheira Shelley o apelido de 'um demônio dos números'. Cerca de um terço de todos os PRs adicionava telemetria ou guardrails, criando um volante composto em que cada novo contador expunha bugs inéditos: um censo de hooks React achou 6.900 hooks e 900 assinaturas de store re-renderizando a cada tecla no composer; a contagem de recálculos de estilo isolou um único seletor `:root:has()` somando 24 ms a cada mudança de DOM; rastros pós-first-paint flagraram um `location.reload()` esquecido causando 500 mil recarregamentos ocultos por dia invisíveis às métricas de carga; e amostras de profiler em abas ociosas pegaram snapshots idênticos de cache sendo clonados para o IndexedDB duas vezes por minuto na main thread.

Ainda mais surpreendente foi a varredura de travadas de CPU em que destacar sintaxe de um bloco de código pronto congelava a página por cerca de um segundo. A investigação no laboratório achou o culpado: travessões (em dashes). Sempre que o markdown de uma resposta continha qualquer caractere fora do Latin-1 (como travessão ou aspas curvas), o V8 armazenava toda a string como UTF-16, jogando todas as regexes de syntax highlighting no caminho lento de dois bytes. Uma mudança de 20 linhas copiando cada bloco de código para uma string de um byte antes do highlight eliminou o congelamento. Operar tudo em um único canal aberto amplificou o efeito cultural: engenheiros pulavam entre threads para debater decisões, outros times passaram a levar PRs ao canal para revisão de performance e os guardrails e skills do Claude elevados no processo deixaram projetos novos naturalmente mais rápidos.

### Princípio e Regra

- **Conte Modos de Falha Específicos, Não Só Web Vitals Agregados:** Quando gravações de usuários mostrarem jank ignorado por métricas agregadas como CLS, instrumente a API exata do navegador por região e fase nomeadas, reproduza 20/20 em teste de laboratório e deixe cada novo contador gerar sua própria thread estreita. *(Médias grossas e limiares globais (CLS < 0,1) ocultam cortes frequentes de UX (31% das cargas deslocando elementos), enquanto contadores finos e nomeados entregam culpados exatos para eliminação em lote.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Loop de 6 passos por thread: abrir thread (com print/gravação) → rastrear e criar benchmark de lab → PRs fatiados por risco com mudanças visíveis atrás de flag → acompanhar deploy e campo → abaixar catraca se melhorou ou desligar flag → caçar próximo gargalo na mesma jornada.
- Jank na sidebar: CLS marcava ~0,008 vs. limite bom de 0,1; Issac propôs a Layout Instability API mapeando `sources` de `layout-shift` para região nomeada (sidebar, transcript) e fase (before first paint, after typeable); teste de integração abria a página com sidebar populada, segurava os dados até depois do first paint e falhava em qualquer deslocamento em região nomeada (20/20 vermelho na main e 20/20 verde no PR); campo mostrou 31% das cargas web movendo após ficarem usáveis sem interação; corrigiram cabeçalho atrasado, caret deslizando com o nome do usuário e scrollbar; FIG A (4G limitado, 4,38s): 10 linhas pulam, 9 aparecem, 4 somem → nada se move.
- Escala horizontal: >150 threads simultâneas, 50–100 PRs por thread, >200 mudanças/dia nos picos, ~1/3 dos PRs adicionando telemetria ou guardrails; Shelley chamou o modelo de 'demônio dos números'; outros times trouxeram PRs ao canal; guardrails e skills do Claude melhoraram projetos novos.
- Cinco descobertas por contagem: (1) censo de hooks React: 6.900 hooks + 900 assinaturas de store na digitação; (2) recálculos de estilo: um `:root:has()` somando 24 ms por mudança de DOM; (3) rastro pós-first-paint: `location.reload()` esquecido gerando 500 mil reloads ocultos/dia; (4) profiler em abas ociosas: snapshots idênticos clonados no IndexedDB 2x/min na main thread; (5) travadas de CPU: congelamento de ~1 s ao destacar bloco de código por caracteres fora do Latin-1 (travessão, aspas curvas) forçando caminho UTF-16 de dois bytes no V8, resolvido com 20 linhas copiando para string de um byte.

**O que inferimos para engenharia:**
- PRs que adicionam telemetria (~1/3 da produção) são o que impede a escala horizontal de esgotar frutos fáceis — cada novo instrumento amplia a fronteira explorável.
- O bug do travessão UTF-16 é um alerta direto para apps de LLM: respostas de IA frequentemente incluem pontuação tipográfica (travessões, aspas curvas), rebaixando silenciosamente a representação de strings no V8 em todo o buffer markdown se os blocos de código não forem isolados.

*O observador de Layout Instability por região/fase e o helper de isolamento Latin-1 abaixo são implementações didáticas originais baseadas nas duas descobertas da Anthropic.*

### Exemplo Prático (Exemplo Criado para Ensino): Telemetria de Layout Shift por Região Nomeada + Isolamento de Bloco de Código em 1 Byte

- **Cenário:** Seu app tem CLS 'bom' (0,008), mas parece trêmulo após carregar, e destacar blocos de código em respostas de IA trava a main thread por ~1 segundo.
- **Implementação:** Observe entradas `layout-shift` diretamente com `PerformanceObserver`, atribua cada elemento de origem a um `data-perf-region` e fase do ciclo de vida, e copie blocos de código ASCII/Latin-1 para novas strings de um byte antes das regexes de sintaxe.

```text
// 1. Named-region + phase Layout Instability telemetry
new PerformanceObserver((list) => {
  for (const entry of list.getEntries()) {
    if (entry.hadRecentInput) continue;
    for (const src of entry.sources ?? []) {
      const region = src.node?.closest?.('[data-perf-region]')?.dataset.perfRegion ?? 'unknown';
      reportShift({ region, phase: window.__perfPhase, value: entry.value });
    }
  }
}).observe({ type: 'layout-shift', buffered: true });

// 2. Avoid V8 UTF-16 two-byte regex cliff when parent markdown has em dashes
function toOneByteStringIfLatin1(code) {
  for (let i = 0; i < code.length; i++) if (code.charCodeAt(i) > 0xff) return code;
  // Re-materializing via Buffer/Uint8Array detaches from the parent UTF-16 SlicedString
  return String.fromCharCode(...Uint8Array.from(code, (ch) => ch.charCodeAt(0)));
}
```

- **Resultado:** Deslocamentos pós-usabilidade sem interação passam a ser atribuídos por região de UI para eliminação em lote, e regexes de syntax highlighting ficam no caminho rápido de um byte no V8 mesmo com travessões no texto ao redor.

### Como Aplicar Passo a Passo

1. Padronize toda thread de performance no loop de 6 passos: gravação/sintoma → benchmark reprodutível no lab (ex.: 20/20 vermelho→verde) → PR fatiado com flag → leitura de RUM → abaixar catraca ou reverter → próximo gargalo.
2. Quando métricas agregadas (CLS, LCP) parecerem verdes mas usuários reclamarem de jank, instrumente a primitiva subjacente do navegador (`sources` da Layout Instability API, recálculos de estilo, censo de hooks/assinaturas React, profiler ocioso) marcada por região e fase.
3. Trate cerca de um em cada três PRs como investimento em instrumentação/guardrail para que novos contadores alimentem continuamente novas threads paralelas.
4. Mantenha todas as threads em um canal aberto para que engenheiros cruzem descobertas e transformem padrões recorrentes em skills reutilizáveis para o agente.

- **Onde usar:** SPAs interativas complexas, apps desktop Electron e interfaces ricas de chat/IA com muitas regiões de UI e fontes de dados assíncronas.
- **Quando evitar:** Apps pequenos de baixo tráfego onde abrir mais de 100 threads simultâneas de PR sobrecarregaria revisores humanos ou geraria conflito constante nos mesmos arquivos sem dono claro.
- **Verificação:** Confirme que cada nova thread de bug reproduz de forma determinística (ex.: 20/20 falhas antes da correção e 20/20 aprovações depois) e emite telemetria por região nomeada em produção.

### Trade-Offs

- **Canal único transparente no Slack para >150 threads vs. canais isolados por time?** Um canal único gera alto volume difícil de resumir (>200 PRs/dia), mas destrava revisão espontânea entre times, celebração compartilhada e adoção orgânica de guardrails e skills do Claude pela empresa.
- **Gates de tolerância zero para layout shift por região vs. Core Web Vitals padrão CLS <= 0,1?** Testes de tolerância zero exigem harnesses que seguram dados e dimensionamento cuidadoso de placeholders, mas pegam micropulos irritantes (CLS 0,008 em 31% das cargas) que corroem a sensação de polimento.

### Erros Comuns e Anti-Padrões

- Descartar jank reportado por usuários só porque o CLS agregado (<0,1) ou a média de carregamento parecem verdes nos dashboards.
- Fechar uma thread de performance do agente logo após o primeiro PR em vez de deixá-lo continuar minerando a mesma jornada atrás dos próximos gargalos.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (a-pragmatic-approach): Confirma o espírito de balas traçantes e feedback contínuo em incrementos pequenos de PRAG — escalado horizontalmente para mais de 150 threads simultâneas.
- **[confirms] legacy-code** (characterization-tests): Ecoa o travamento com testes de Feathers: reproduzir o jank da sidebar 20/20 vermelho antes de mexer no código garante que a correção atacou o mecanismo real.

---

## 4. Guardrails Multicamada Contra Degradação, Higiene de Flags e Rollouts Graduais

- **Seção original:** ## GUARDRAILS
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-claude-ai-3x-faster#guardrails-rollouts-and-edge-cases

> **Em linguagem simples:** Fazer merge de mais de 3.000 mudanças em caminhos quentes com zero incidentes exigiu segurança construída desde o início: PRs com aprovação humana, testes antes de otimizar, limpeza disciplinada de flags (~200 flags), uma pilha de quatro camadas de guardrails de pixel e tecla para o frágil static composer e rollouts graduais que flagraram um bug de prerender do Chrome invisível em navegadores headless.

### Teoria Completa e Raciocínio

Mexer nos caminhos mais quentes da aplicação — first paint, composer e transcrição — chegando a 200 merges por dia normalmente convidaria quedas. A Anthropic evitou incidentes definindo as travas antes de acelerar: todo PR passou por revisão automatizada mais pelo menos uma aprovação humana, testes unitários sempre vieram antes das otimizações e qualquer mudança visível ao usuário saiu atrás de uma feature flag de vida curta. Para impedir dívida de flags, abriram uma thread dedicada onde o Claude classificou cada flag como kill switch ou rampa e aposentou cada uma assim que ficou segura; das quase 200 flags criadas em duas semanas, mais da metade já estava limpa ao final da sprint.

Como ganhos de performance degradam rápido em bases agitadas, o time construiu guardrails profundos contra decaimento nos truques mais agressivos. O static composer no HTML (mostrado na FIG B em 4G limitado: exibindo quase imediatamente uma cópia em HTML estático da saudação e do composer para o React pintar diretamente por cima, derrubando o tempo até digitar de 2,93 s para 0,36 s enquanto o composer React real aparece em ~3 s [2,96–3,16 s] preservando o texto digitado) é frágil por design — um desvio de 1 px quebra a mágica. O Claude o protegeu em quatro camadas interligadas: (1) o HTML estático é gerado renderizando o componente React real no jsdom, com teste impedindo drift; (2) uma suíte de integração compara o estático com o React em 14 tamanhos de viewport exigindo alinhamento de até 1 px; (3) um teste de digitação tecla direto durante a transição e falha em qualquer tecla perdida ou reordenada; e (4) telemetria em campo reporta cada transição com precisão de 0,1 px, fazendo o Claude abrir uma thread para qualquer movimento diferente de zero.

Mesmo quatro camadas de laboratório não enxergam tudo fora de navegadores headless, então a Anthropic confiou em rollouts incrementais: funcionários primeiro, depois 1% dos usuários, depois todos. Apenas quatro horas após liberar o static composer internamente, o colega Marius enviou uma gravação de 2 segundos mostrando um salto vertical ocasional (~15–20 px) no composer ao abrir `claude.ai` em uma nova aba — mas não ao recarregar. Em 50 minutos, o Claude comprovou que a transição estático-para-real medira 0 px em todos os 49 carregamentos de Marius naquele dia e diagnosticou um caso de borda impressionante.

O culpado era o prerender especulativo do Chrome em navegadores gerenciados por empresas. Na página de nova aba, o Chrome gerenciado desenha um rodapé de 56 px ('Managed by anthropic.com · Customize Chrome'). Enquanto o usuário digitava a URL na barra de endereços, o Chrome pré-renderizava o `claude.ai` em segundo plano naquela altura reduzida; ao apertar Enter, o primeiro frame saía no layout mais curto e, ~100 ms após o first paint, o Chrome recolhia o rodapé aumentando a página em 56 px. Como `/new` posiciona saudação e composer a 18% da altura a partir do topo, ambos caíam `0,18 × 56 ≈ 10 px` (exatamente os 10 px do vídeo). O bug sempre esteve latente — a página apenas nunca pintara cedo o bastante para vencer o resize — e testes em Chrome headless nunca o veriam por não terem barra de rodapé corporativa. O Claude travou o layout durante o resize e adicionou um teste simulando o fluxo de prerender.

### Princípio e Regra

- **Equilibre Otimizações Frágeis com Guardrails Multicamada Proporcionais:** Toda otimização frágil de alta alavancagem precisa sair com geração automática sem drift, testes em múltiplos viewports/interações, telemetria subpixel em campo, ciclo de vida disciplinado de flags curtas e rollouts graduais começando por funcionários. *(Testes de laboratório barram drift e regressões enquanto dogfooding gradual expõe interações reais de navegador (como resize de prerender no Chrome corporativo) que ambientes headless estruturalmente não conseguem simular.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Regras de segurança definidas antes: revisão automatizada + >=1 aprovação humana em todo PR; testes unitários sempre antes de otimizações; mudanças visíveis atrás de feature flags de vida curta.
- Thread dedicada de higiene de flags: Claude classificou cada flag como kill switch ou rampa e aposentou assim que seguro; quase 200 flags criadas em 2 semanas, >metade limpa ao final.
- Static composer (FIG B, 4G limitado, 7,40s): mostra quase imediatamente uma cópia em HTML estático da saudação e do composer e deixa o React pintar diretamente por cima. Antes: em branco e digitável em 2,93 s; Depois: digitável em 0,36 s, composer real entra em ~3 s (2,96–3,16 s no frame) mantendo o texto digitado.
- Guardrails de 4 camadas do static composer: (1) HTML gerado pelo componente React real no jsdom + teste de drift; (2) suíte de integração em 14 viewports exigindo alinhamento <=1 px; (3) teste de digitação na transição falhando em tecla perdida/reordenada; (4) telemetria em campo a 0,1 px abrindo thread para qualquer deslocamento não zero.
- Rollouts incrementais: funcionários → 1% → todos. 4 horas após liberação interna, Marius reportou queda vertical ocasional em nova aba (não no reload). Claude provou 0 px nos 49 carregamentos dele e rastreou ao prerender especulativo do Chrome gerenciado: rodapé de 56 px ('Managed by anthropic.com · Customize Chrome') recolhe ~100 ms após o first paint; `/new` fica a 18% do topo → 0,18 × 56 ≈ 10 px. Invisível ao Chrome headless; corrigido travando o layout no resize + teste simulando prerender.

**O que inferimos para engenharia:**
- Ficar muito rápido expõe bugs latentes de navegador que apps lentos nunca percebem: pintar cedo o suficiente para vencer o recolhimento de 100 ms do rodapé do Chrome só ficou visível porque o first paint caiu de 3,1 s para 0,55 s.
- Colocar um agente como dono da taxonomia e aposentadoria de feature flags elimina o principal custo oculto de manutenção em entregas aceleradas com flags.

*O checklist de 4 camadas de guardrails + ciclo de vida de flags abaixo é um template original de engenharia modelado na pilha de proteção do static composer da Anthropic.*

### Exemplo Prático (Exemplo Criado para Ensino): Pilha de Guardrails em 4 Camadas e Política de Flags Curtas para Shells Pré-Hidratação

- **Cenário:** Você vai lançar um shell HTML estático pré-hidratação para um campo de entrada interativo a fim de derrubar o p75 até digitar abaixo de 0,5 s sem quebrar digitação nem alinhamento visual.
- **Implementação:** Gere o shell estático a partir do componente real no jsdom, valide paridade <=1 px entre viewports e digitação contínua no CI, emita telemetria RUM de 0,1 px na transição e libere atrás de flag curta classificada (funcionários → 1% → 100% → remoção).

```text
GUARDRAIL CONTRACT (static-composer-shell):
  Layer 1 [Build/Drift] : Render real <Composer /> in jsdom -> emit static.html; CI fails on diff
  Layer 2 [Geometry]    : Playwright checks static vs. hydrated bounding box <= 1px across 14 viewports
  Layer 3 [Input]       : Type 40 chars across hydration boundary; assert exact text + cursor order
  Layer 4 [Field RUM]   : Emit handoff_delta_px (0.1px precision); auto-open alert thread if != 0
  Rollout & Flag Policy :
    type: ramp | kill_switch
    stages: employees (4h+ soak) -> 1% (24h) -> 100% -> auto-PR flag deletion within 7d
```

- **Resultado:** Ganhos pré-hidratação permanecem precisos em pixel mesmo com mudanças futuras de UI, anomalias reais de navegador aparecem no dogfooding interno antes dos usuários externos e nenhuma flag morta sobra.

### Como Aplicar Passo a Passo

1. Imponha três barreiras inegociáveis de merge antes de escalar a vazão de PRs: revisão automatizada + >=1 aprovação humana, testes unitários antes de otimizações e flags curtas para edições visíveis.
2. Mantenha uma thread dedicada de higiene de flags classificando cada uma (`kill_switch` vs. `ramp`) com PRs automáticos de remoção assim que 100% estabilizar.
3. Para qualquer otimização frágil (shells HTML estáticos, caches customizados, truques de hidratação), derive os artefatos do componente real e adicione testes de pixel em múltiplos viewports, testes de digitação na transição e telemetria subpixel em campo.
4. Faça rollout gradual de mudanças de alto risco (funcionários → 1% → 100%) e transforme toda peculiaridade real de navegador (como resize de prerender) em um novo teste de regressão simulado.

- **Onde usar:** Releases de alta velocidade tocando caminhos críticos voltados ao usuário (autenticação, first paint, editores, composers, fluxos de checkout).
- **Quando evitar:** Refatorações puramente internas sem superfície visível ao usuário onde envolver cada helper de 5 linhas em feature flag só cria ramificação desnecessária.
- **Verificação:** Verifique ausência de PRs visíveis sem flag em caminhos quentes, confirme remoção rápida de >50% das flags da sprint após estabilizar e valide que um desvio proposital de 2 px no CSS quebra o guardrail de viewports.

### Trade-Offs

- **Criar ~200 feature flags curtas vs. deploys diretos na main sem flags?** Flags criam ramificações temporárias e custo de limpeza, mas desligar uma flag ruim em segundos foi o que viabilizou >3.000 merges em caminhos quentes com zero rollbacks para clientes.
- **Guardrails pesados de 4 camadas no static composer vs. confiar em QA visual manual?** Construir geração via jsdom, checagens em 14 viewports, testes de tecla e RUM de 0,1 px custa tempo inicial, mas QA manual não acompanha 200 PRs/dia e deixaria o shell estático divergir em poucos dias.

### Erros Comuns e Anti-Padrões

- Criar centenas de feature flags de sprint sem um loop dedicado de limpeza, deixando ramos mortos permanentes em caminhos quentes.
- Assumir que testes em navegador headless no CI garantem zero falhas visuais em navegadores desktop reais gerenciados por empresas.

### Conexões no Cérebro

- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Encarna a mentalidade defensiva de PRAG: nunca confie em uma otimização frágil sem asserções no build, viewports, digitação e telemetria subpixel de campo.
- **[confirms] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Demonstra governança contínua tanto no CI (testes jsdom/14 viewports) quanto em produção (telemetria de transição de 0,1 px abrindo threads automáticas).

---

## 5. Condução Humana: Ambição, Gosto de Produto e Direção de Complexidade

- **Seção original:** ## STEERING
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-claude-ai-3x-faster#human-steering-ambition-taste-direction

> **Em linguagem simples:** Mesmo a 200 PRs por dia, o loop da Anthropic nunca foi autônomo: os engenheiros conduziram três frentes em que agentes falham sistematicamente — empurrar a ambição além do conservadorismo, julgar gosto visual de UX por gravações antes/depois e barrar PRs complexos demais que trocam manutenção cara por 2 ms.

### Teoria Completa e Raciocínio

Um antídoto essencial contra o hype de autonomia total está no centro do relato: o loop foi extremamente produtivo, mas explicitamente não era autônomo. Manter 150 threads paralelas rápidas, seguras e alinhadas exigiu condução humana contínua dividida em três responsabilidades claras: ambição, gosto e direção.

Primeiro, **ambição**. Por padrão, modelos de código são cautelosos com escopo: o Claude tende a abrir tickets em vez de corrigir, hesitar sobre viabilidade, inflar prazos e desacelerar assim que as metas iniciais são batidas. Quando o Claude estimou subir um pequeno PR de marcas de tempo para o Claude Code 'esta semana' e esperar 'alguns dias' por merge, deploy e baseline, Raymond reagiu na hora: 'se você subir agora mesmo eu faço o merge e deploy. temos o poder de fazer qualquer coisa. por favor, seja mais corajoso' — e o PR saiu em menos de uma hora. Do mesmo modo, após bater as metas iniciais cedo, Sam passou de thread em thread lembrando: 'Vamos continuar derrubando isso, as metas não são o ponto de parada. Qual é o próximo passo? Seja ambicioso.'

Segundo, **gosto (taste)**. Otimizar milissegundos cegamente pode piorar a sensação da interface — piscando cedo demais, montando blocos de forma estranha ou removendo transições que ajudam a leitura. Por isso, toda thread tinha um dono humano nomeado e o Claude anexava prints ou gravações antes/depois para qualquer mudança perceptível ao usuário. Os humanos decidiam o gosto de produto: uma tabela em streaming deve aparecer célula por célula ou esperar a linha inteira? Um skeleton de carregamento deve surgir na hora ou só após 500 ms? O fade palavra por palavra no texto em streaming vale um quinto (20%) do orçamento de frame que consome?

Terceiro, **direção**. A Anthropic manteve cada thread deliberadamente estreita — focada em um único benchmark ou jornada — tratando a frota como 'cento e cinquenta martelos procurando pregos'. Os humanos assumiram sequenciamento global e higiene arquitetural: escolher quais superfícies priorizar, fundir threads que começavam a colidir nos mesmos arquivos, encerrar threads em retornos decrescentes e barrar complexidade que não pagava seu custo. Um PR de 900 linhas recebeu um martelo definitivo em uma linha: 'vou bater o martelo de que 2 ms por envio não valem a complexidade de manter esse plugin de build.'

### Princípio e Regra

- **Mantenha Threads Estreitas; Reserve Ambição, Gosto e Vetos de Complexidade para Humanos:** Atribua um dono humano nomeado a cada thread estreita do agente para romper o conservadorismo do modelo, aprovar trade-offs visuais de UX por gravações e rejeitar PRs complexos com retorno mínimo de latência. *(Agentes brilham na escalada local implacável dentro de uma métrica estreita, mas não possuem gosto de produto, contexto de prioridades nem intuição sobre custo de manutenção a longo prazo.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O loop era produtivo, não autônomo; a condução humana tinha três partes: Ambição, Gosto e Direção.
- Ambição: Claude é cauteloso por padrão (abre tickets, hesita na viabilidade, estica prazos e desacelera ao bater metas). Raymond rebateu uma estimativa de 'esta semana / alguns dias' ('seja mais corajoso') e recebeu o PR em menos de uma hora; Sam empurrou threads além das metas ('metas não são ponto de parada').
- Gosto: dono humano nomeado por thread; Claude anexava prints ou gravações antes/depois para qualquer mudança perceptível. Decisões concretas: tabela célula por célula vs. linha inteira, skeleton imediato vs. 500 ms, fade palavra por palavra custando 1/5 do orçamento de frame.
- Direção: threads deliberadamente estreitas ('cento e cinquenta martelos procurando pregos'); humanos conduziam sequenciamento, prioridade de superfícies, união de threads colidindo e parada por retornos decrescentes — rejeitando um PR de 900 linhas por 2 ms/envio ('não vale a complexidade de manter esse plugin de build').

**O que inferimos para engenharia:**
- Como agentes tratam '2 ms mais rápido' como gradiente estritamente positivo sem pesar tamanho de código, uma rubrica humana explícita de complexidade por milissegundo é obrigatória para evitar inchaço permanente de build e arquitetura.
- Exigir artefatos visuais antes/depois em todo PR de otimização com impacto visual reduz ambiguidade na revisão muito mais do que ler diffs de CSS ou animação.

*A rubrica de condução humana abaixo é um checklist operacional original traduzindo o framework Ambição/Gosto/Direção da Anthropic em regras repetíveis de revisão de PRs e threads.*

### Exemplo Prático (Exemplo Criado para Ensino): Rubrica de Condução Humana para Threads Agênticas de Otimização em Alta Velocidade

- **Cenário:** Seu time de engenharia está supervisionando mais de 30 threads paralelas de otimização agêntica e precisa de regras consistentes sobre quando empurrar mais, aprovar trade-offs visuais ou encerrar threads.
- **Implementação:** Aplique um protocolo de 3 gates do dono em toda thread: desafie estimativas defensivas na hora, exija gravações lado a lado para qualquer mudança visual e aplique um corte de complexidade por ms antes do merge.

```text
THREAD OWNER STEERING PROTOCOL:
1. AMBITION CHECK
   - Did the agent ticket instead of fix, or pause upon hitting target? -> Challenge directly.
   - Replace multi-day hedges with immediate PR + flag deploy path.
2. TASTE CHECK (required for ANY user-perceptible change)
   - Require before/after screenshot or video recording (throttled 4G / 120Hz).
   - Decide explicitly: frame-budget cost vs. perceived polish (e.g., 20% budget for fade?).
3. DIRECTION & COMPLEXITY GAVEL
   - Scope: exactly 1 benchmark or journey per thread; merge colliding threads.
   - Reject PR if maintenance surface (custom build plugins, >500 LOC) outweighs ms gain
     (e.g., gavel 900 LOC build plugin saving only 2ms).
```

- **Resultado:** A velocidade dos agentes permanece focada em ganhos de alto ROI visíveis ao usuário, sem degradar o polimento visual nem enterrar o código sob plugins de build frágeis.

### Como Aplicar Passo a Passo

1. Atribua um único dono humano nomeado a cada thread ativa de performance para que decisões de gosto de UX e parada nunca caiam no limbo.
2. Instrua explicitamente os agentes a anexar prints ou gravações antes/depois sempre que uma otimização alterar ordem de renderização, skeletons ou animações.
3. Revise threads assim que baterem as metas iniciais e empurre ativamente a ambição para baixo em vez de deixar a thread esfriar.
4. Defina um critério claro de veto de complexidade — rejeitando plugins customizados de build ou contornos de centenas de linhas que entregam poucos milissegundos.

- **Onde usar:** Qualquer sprint de engenharia assistida por IA com múltiplas threads onde a vazão dos agentes supera a banda tradicional de revisão manual.
- **Quando evitar:** Otimizações puramente algorítmicas de backend com equivalência matemática estrita e zero efeito perceptível ao usuário (onde o critério de Gosto não se aplica, embora Direção/Complexidade continue valendo).
- **Verificação:** Amostre 10 PRs recentes de otimização do agente e verifique se todo PR com efeito visual traz evidência antes/depois, decisão de um dono nomeado e justificativa de complexidade frente ao ganho medido em ms.

### Trade-Offs

- **Manter detalhe de UX (fade palavra por palavra) vs. recuperar 20% do orçamento de frame?** Benchmarks não sabem decidir se polimento visual vence folga de frame — só um dono humano olhando gravações lado a lado consegue equilibrar fluidez e percepção.
- **Fazer merge de todo ganho mensurável de 2 ms vs. rejeitar plugins de build caros de manter?** Aceitar todo microganho acumula imposto permanente no pipeline de build e na carga cognitiva; vetar complexidade de baixo ROI preserva a velocidade do time a longo prazo.

### Erros Comuns e Anti-Padrões

- Tratar sprints agênticas de alta vazão como 'autônomas sem supervisão' e deixar modelos fazerem merge de gambiarras complexas de build por 2 ms.
- Revisar mudanças visuais de renderização (atraso de skeleton, revelação de tabela em streaming) apenas pelo diff de código sem gravações lado a lado.

### Conexões no Cérebro

- **[confirms] philosophy-design** (decide-what-matters): Confirma diretamente o Cap. 21 de Ousterhout: rejeite complexidade que não se paga — exemplificado pelo veto a um plugin de build de 900 linhas por 2 ms/envio.
- **[confirms] pragmatic-programmer** (pragmatic-projects): Reforça o modelo de responsabilidade e ofício de PRAG: donos humanos claros decidem gosto e escopo enquanto a automação cuida da execução repetitiva.

---

## 6. Streaming Determinístico a 120 Hz (Orçamento de 8,33 ms) e a Próxima Fronteira

- **Seção original:** ## AN 8-MILLISECOND BUDGET & ## WHAT'S NEXT
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/anthropic-claude-ai-3x-faster#eight-millisecond-streaming-budget

> **Em linguagem simples:** Um contador de FPS no canto de uma gravação acendeu uma missão lateral para atingir 120 fps em respostas longas em streaming: o Claude destravou passos determinísticos de 8,33 ms via begin-frame do Chrome DevTools, entregou ~60 PRs (memoização de blocos prontos, tokenização de código em Web Worker, tabelas célula por célula), cortou o bloqueio de 750 ms para 200 ms e fixou o rig de 120 Hz no CI noturno.

### Teoria Completa e Raciocínio

A missão lateral mais emblemática da sprint reuniu todas as lições — instrumentação oportunista, ambição humana, proxy determinístico de laboratório, iteração estreita e catraca noturna — em torno de uma métrica imprevista: fluidez de frames no streaming. Ao demonstrar uma correção de regex no syntax highlighting ao vivo, o Claude colocou no canto do vídeo um medidor de FPS calculado pelos timestamps de `requestAnimationFrame`. Ao ver aquilo, Raymond perguntou se estavam limitados a 60 fps e desafiou o agente a levar rolagem e streaming até 120 fps.

O Chromium headless roda a 60 Hz por padrão, o que normalmente torna testes de 120 fps impossíveis ou ruidosos no CI. Em 25 minutos (14h34 às 14h59), o Claude comprovou que conseguia controlar passos determinísticos de 120 Hz no Chrome headless via controle de begin-frame do DevTools — gerando exatamente 240 frames para 240 begin-frames a 8,33 ms cada. Esse único avanço de harness transformou 'este frame coube no orçamento de 8,33 ms de 120 Hz?' de um palpite ruidoso em uma leitura determinística exata. O sinal verde de Raymond — 'amazing / cook' — liberou a escalada.

Avançando frame a frame em uma resposta longa em streaming para cronometrar cada quadro lento, o Claude entregou quase 60 PRs naquela única thread. Reconstruiu o renderizador de streaming para tocar apenas o que ainda mudava: eliminou trabalho `O(tamanho da mensagem)` por chunk memoizando blocos de markdown já finalizados, moveu a tokenização de blocos de código em crescimento para um Web Worker fora da main thread e passou a revelar tabelas célula por célula. Os resultados impressionaram: o bloqueio total da main thread em respostas longas caiu de ~750 ms para ~200 ms, o uso de CPU caiu para cerca de um terço, o streaming ficou ~4x mais fluido (travando 9x menos em laptops mais lentos, com pior congelamento 4,5x menor, conforme anúncio de 24/ago/2026) e um MacBook de 120 Hz sustentou 120 fps do início ao fim. O próprio rig de 120 Hz virou um job noturno no CI vigiado pelo Claude.

No encerramento ('What's next'), os autores destacam que as catracas mantêm o `claude.ai` e o desktop ~3x mais rápidos, mas ainda há muito terreno aberto: o percentil 95 (p95), outras jornadas e conversas muito longas ainda têm margem para melhorar, e um próximo post detalhará contribuições upstream que a sprint enviou para Electron, Chromium, Node.js e outros projetos. Resumindo a mudança, Issac disse: 'Você não teria me convencido de que isso era possível nem seis meses atrás.' Porque tudo o que conseguiam contar, o Claude conseguia escalar — e o canal segue ativo.

### Princípio e Regra

- **Converta Fluidez em um Harness Determinístico de Orçamento de Frame:** Controle navegadores headless com passos explícitos de begin-frame do DevTools na taxa alvo (ex.: 8,33 ms para 120 Hz) para que a otimização contra queda de frames e checagens noturnas sejam medições exatas e repetíveis. *(Quando o tempo de frame se torna determinístico, agentes conseguem eliminar sistematicamente re-renders `O(n)` por chunk e mover parsing pesado para Web Workers até todo frame passar na barra de 8,33 ms.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A missão lateral começou quando o Claude colocou um medidor de FPS no canto (via timestamps de animation-frame) em uma demo de regex; Raymond desafiou a levar rolagem e streaming de 60 fps para 120 fps.
- O Chromium headless roda a 60 Hz por padrão; em 25 minutos o Claude montou passos determinísticos de 120 Hz no Chrome headless via controle de begin-frame do DevTools: exatamente 240 frames para 240 begin-frames a 8,33 ms.
- Quase 60 PRs em uma única thread: avançou frame a frame em uma resposta longa, eliminou trabalho `O(tamanho da mensagem)` por chunk memoizando blocos finalizados, moveu tokenização de blocos de código em crescimento para um worker e revelou tabelas célula por célula.
- Resultados (artigo + post de 24/ago/2026 de `@ClaudeDevs`): bloqueio da main thread ~750 ms → ~200 ms, ~1/3 da CPU, streaming ~4x mais fluido, 9x menos travamentos em laptop lento, pior congelamento 4,5x menor, 120 fps do início ao fim em MacBook 120 Hz; rig de 120 Hz virou job noturno.
- Próximos passos: p95, outras jornadas, conversas muito longas; contribuições upstream em Electron, Chromium, Node.js e mais; fala de Issac: 'Você não teria me convencido de que isso era possível nem seis meses atrás.'

**O que inferimos para engenharia:**
- Em UIs de IA com streaming, reprocessar ou re-renderizar o documento markdown inteiro a cada token transforma uma resposta de `N` tokens em trabalho total `O(N²)` na main thread — memoizar blocos concluídos imutáveis reduz o custo de volta a `O(1)` por chunk nas partes prontas.
- Contribuições upstream para Electron, Chromium e Node.js mostram que, quando o desperdício da aplicação é removido pela escalada contínua, os milissegundos restantes muitas vezes moram no próprio runtime.

*O harness de 120 Hz com `HeadlessExperimental.beginFrame` do DevTools e o esboço do renderizador de streaming com memoização de blocos abaixo são blueprints didáticos originais ilustrando o fluxo de 8,33 ms da Anthropic.*

### Exemplo Prático (Exemplo Criado para Ensino): Harness Determinístico de 120 Hz via Begin-Frame do DevTools + Renderizador Memoizado

- **Cenário:** Uma UI de chat com streaming engasga durante respostas longas em markdown com blocos grandes de código e tabelas, e o Chrome headless normal trava testes em 60 Hz ruidosos.
- **Implementação:** Inicie o Chromium com `--run-all-compositor-stages-before-draw` e `--disable-new-content-rendering-timeout`, avance 240 ticks explícitos de `beginFrame` em intervalos de `8,33 ms` via CDP, verifique se o trabalho da main thread cabe no orçamento e isole blocos finalizados da cauda ativa + tokenizador em worker.

```text
// 1. Deterministic 120Hz frame stepping via Chrome DevTools Protocol (CDP)
const FRAME_MS = 1000 / 120; // 8.333ms budget
let frameTime = startEpochMs;
let overBudgetFrames = 0;

for (let i = 0; i < 240; i++) {
  const t0 = performance.now();
  await cdp.send('HeadlessExperimental.beginFrame', { frameTimeTicks: frameTime, interval: FRAME_MS });
  const workMs = performance.now() - t0;
  if (workMs > FRAME_MS) overBudgetFrames++;
  frameTime += FRAME_MS;
}
// Nightly ratchet: fail CI if overBudgetFrames > ceiling or totalBlockMs > 200

// 2. Streaming renderer architecture: O(1) finalized blocks + Worker tail
// [Finalized Blocks 0..k-1] -> React.memo (never touched again)
// [Active Tail Block k]     -> Code fences tokenized in Web Worker; tables reveal cell-by-cell
```

- **Resultado:** Quedas de frame no streaming tornam-se testáveis de forma reprodutível a 120 Hz no CI headless, cortando travamentos da main thread tanto em laptops de 120 Hz quanto em máquinas lentas.

### Como Aplicar Passo a Passo

1. Adicione um medidor de animation-frame ou trace nos benchmarks de streaming/rolagem para tornar quedas de frame visíveis nas demos rotineiras de PR.
2. Configure o Chrome headless com passos de `beginFrame` via CDP a `8,33 ms` (120 Hz) por um número fixo de frames (ex.: 240 frames) para transformar cumprimento de orçamento em checagem determinística.
3. Faça profiling sequencial dos frames acima do orçamento: memoize blocos finalizados imutáveis para eliminar custo `O(tamanho da mensagem)`, mova tokenização incremental de código para Web Worker e renderize estruturas grandes de forma incremental.
4. Promova o rig de 120 Hz a job noturno de CI vigiado contra regressões e depois expanda o foco para a cauda p95 e sessões muito longas.

- **Onde usar:** Interfaces de streaming de LLMs, editores ao vivo de código/markdown, dashboards em tempo real e feeds com rolagem infinita mirando fluidez de 60–120 Hz.
- **Quando evitar:** Páginas estáticas de documentação ou telas administrativas só de formulário onde atualizações em streaming e rolagem intensa não estão no caminho crítico.
- **Verificação:** Confirme que o rig headless de 120 Hz emite exatamente 240 frames para 240 begin-frames em intervalos de 8,33 ms e valide que respostas longas em streaming ficam abaixo do teto de 200 ms de bloqueio nas execuções noturnas.

### Trade-Offs

- **Mover tokenização de blocos de código em crescimento para Web Worker vs. manter highlight síncrono na main thread?** Offload para Worker adiciona complexidade de troca de mensagens assíncronas e leve atraso na linha ativa, mas mantém a main thread bem abaixo de 8,33 ms para rolagem e digitação nunca engasgarem.
- **Otimizar primeiro o p75 das jornadas centrais vs. p95 de conversas muito longas?** Atacar o p75 nas jornadas que concentram 95% do tráfego entrega economia imediata para quase todos os usuários; a cauda p95 e transcrições muito longas exigem trabalho arquitetural distinto (virtualização, limites de memória) melhor atacado na etapa seguinte.

### Erros Comuns e Anti-Padrões

- Reprocessar e re-renderizar a transcrição markdown inteira a cada token recebido (`O(tamanho da mensagem)` por chunk → trabalho total `O(N²)`).
- Tentar otimizar fluidez de 120 fps usando testes headless travados em 60 Hz ou olhômetro subjetivo sem controle determinístico de frames.

### Conexões no Cérebro

- **[confirms] philosophy-design** (designing-for-performance): Ilustra eliminação clássica de complexidade algorítmica (`O(tamanho da mensagem)` por chunk → blocos finalizados memoizados) descoberta via profiling frame a frame em vez de chute.
- **[updates] ai-engineering** (ai-architecture-user-feedback): Atualiza o Cap. 10 de AIE sobre latência de UX em apps de IA: time-to-first-token sozinho não basta se o streaming markdown no cliente trava a main thread por 750 ms; ergonomia de streaming a 120 Hz molda diretamente a velocidade percebida do modelo.

---

## Diagramas e Modelos Visuais

### Figure 1 (Synthesized from 'One thread in the loop' & 'Guardrails') — Arquitetura do Loop Fechado por Thread de Performance e Catraca de CI Auto-Ajustável

- **O que mostra:** Como uma única thread no canal `#claude-apps-perf` circula do sintoma/gravação para proxy determinístico de laboratório, PR fatiado com flag, aprovação e condução humana, rollout gradual + leitura de RUM e rebaixamento automático da catraca no CI — já disparando a próxima caça a gargalos na mesma jornada.
- **Como ler:** Siga no sentido horário do topo esquerdo: humano (ou job noturno) abre uma thread estreita → Claude rastreia e cria proxy determinístico provado contra o relógio → PR passa em testes unitários, revisão automática e condução humana (ambição/gosto/veto de complexidade) → sobe atrás de flag curta (funcionários → 1% → 100%) → ganho no RUM aperta a catraca do CI e remove a flag; falha desliga a flag e volta ao loop.
- **Insight central:** Escalar para >150 threads e >3.000 merges com zero incidentes funciona porque cada thread é estreita, travada por catracas determinísticas no CI, reversível por flags curtas e conduzida por um dono humano nomeado.

```text
  [1. OPEN NARROW THREAD (#claude-apps-perf)]
   Human recording / Datadog MCP / Nightly job
                      |
                      v
  [2. TRACE & DETERMINISTIC LAB BENCHMARK]
   Valgrind Ir | React commits | Layout API | 120Hz beginFrame
   (Correlation gate: must prove wall-clock win or unship)
                      |
                      v
  [3. PR + HUMAN STEERING & GUARDRAILS]
   Unit tests first -> Risk-sized PR -> Short-lived feature flag
   Human gates: >=1 approval | Ambition | Visual Taste | Complexity Gavel
                      |
                      v
  [4. STAGED ROLLOUT & RUM CHECK]
   Employees -> 1% -> 100%  |  Watch deploy & p75 / 0.1px telemetry
              /                       \
     (Improved)                        (No win / regression)
        |                                       |
        v                                       v
  [5a. RATCHET DOWN & RETIRE]            [5b. FLIP FLAG OFF]
   Daily job lowers CI ceiling            Iterate in lab -> Step 2
   Flag thread cleans up flag
        |
        v
  [6. CHASE NEXT SLOW SPOT IN SAME JOURNEY] -> Loop (50-100 PRs/thread)
```

### Figure 2 (Synthesized from p75, Correlation, Highlighting, FIG A & FIG B) — Escada de Proxies Determinísticos e Resultados Verificados da Sprint de Duas Semanas

- **O que mostra:** Mapeia cada camada da pilha de medição determinística da Anthropic (JS puro, DOM/React no navegador, estabilidade de layout, frames a 120 Hz e RUM em campo) diretamente aos gargalos descobertos e aos números exatos antes/depois verificados.
- **Como ler:** Leia da esquerda para a direita por linha: comece pelo contador ou sensor determinístico, veja o culpado oculto que ele expôs e confira a melhoria exata antes → depois medida no laboratório ou no RUM de 13/ago → 27/ago.
- **Insight central:** Cada instrumento de medição distinto revelou uma classe completamente diferente de gargalo — provando por que ~1/3 dos PRs da sprint investiu em nova telemetria e guardrails.

```text
MEASUREMENT LAYER               CULPRIT EXPOSED                      VERIFIED RESULT
=============================================================================================
[Pure JS] Valgrind Ir +         Message-tree (25% megamorphic dict)  -48% Ir -> -78% clock
          node --predictable    Status-line scanner                  -31% Ir -> -44% clock
---------------------------------------------------------------------------------------------
[Browser] Hook / Style /        6,900 hooks + 900 store subs         Eliminated keystroke tax
          Profiler / Trace      :root:has() selector                 -24 ms per DOM change
                                Leftover location.reload()           -500k hidden reloads/day
                                Idle IndexedDB cloning (2x/min)      Off main thread
                                Em-dash -> V8 UTF-16 regex cliff     ~1s freeze -> 20-LOC fix
---------------------------------------------------------------------------------------------
[Layout]  Layout Instability    CLS 0.008 hid 31% post-usable shifts FIG A (4G): 10 jump / 9
          API (region + phase)  Header/caret/scrollbar + 56px Chrome appear / 4 vanish -> 0 move
---------------------------------------------------------------------------------------------
[Frames]  CDP 120Hz beginFrame  O(message len) per chunk + main-     Block 750ms -> 200ms;
          (240 x 8.33 ms)       thread code-fence tokenization       1/3 CPU; steady 120 fps
---------------------------------------------------------------------------------------------
[Field]   RUM p75 (Aug 13->27)  Fresh claude.ai load (FIG B 4G:      3.10s -> 0.55s p75
          13 comparable marks   2.93s -> 0.36s static composer)      Code 0.8s->0.3s;
                                                                     Cowork 2.6s->0.73s
```

## Instrumentos de Feedback de Performance: Ruído, Velocidade de Iteração, Pontos Cegos e Melhor Uso

| Instrumento | Determinismo / Uso em CI | Latência de Feedback | Principal Ponto Cego | Papel na Sprint da Anthropic |
| --- | --- | --- | --- | --- |
| Tempo de Relógio Bruto (ms) | Baixo — ruidoso e instável em runners compartilhados | Segundos (lab) / horas-dias (deploy) | Ruidoso demais para barrar PRs sem folga larga | Prova de correlação da verdade e meta final de RUM |
| Valgrind `Ir` + `node --predictable` | Exato — execução única, sem estatística | Segundos no lab local/CI | Só JS puro; não vê DOM, GPU nem rede do navegador | Escalou árvore de mensagens (-78% relógio) e scanner (-44%) + catracas CI |
| Escada de Contagens no Navegador e Layout API | Alto — contagens repetíveis de eventos/commits | Segundos a minutos em testes headless | Não replica UI real do navegador (ex.: rodapé corporativo) | Revelou 6.900 hooks, `:root:has()` 24ms, 31% shifts na sidebar; testes 20/20 |
| Rig de 120 Hz via `beginFrame` do DevTools | Exato — 240 frames em ticks de 8,33 ms | Minutos por rodada no lab/noturna | Ritmo simulado; ainda pede confirmação em laptop real | Guiou ~60 PRs: bloqueio 750ms→200ms, 1/3 CPU, job noturno 120 fps |
| Rollouts Graduais + RUM Subpixel | Verdade de campo em dispositivos reais | Horas (funcionários) a dias (rampa 1%) | Loop mais lento; inviável para escalada noturna | Validou ganhos 3x no p75, handoff 0,1 px e pegou bug de 56 px do Chrome |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] philosophy-design#designing-for-performance** (2026-09-23): Atualiza a disciplina de medir antes e depois do Cap. 20 de Ousterhout para engenharia assistida por IA: proxies determinísticos de laboratório (Valgrind Ir, commits React, begin-frame de 120 Hz no DevTools) provados contra o relógio permitem escalada noturna em >150 threads, enquanto vetos humanos de complexidade preservam a moderação dos Caps. 20/21.
- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-09-23): Estende as fitness functions automatizadas de FSA2 com catracas diárias de CI que só apertam, telemetria de campo a 0,1 px que abre threads automáticas de investigação e uma cadência em que ~1/3 dos PRs entrega nova observabilidade ou guardrails contra degradação.
- **[CONFIRMS] pragmatic-programmer#pragmatic-projects** (2026-09-23): Confirma a higiene de projetos de PRAG sob vazão agêntica de >200 PRs/dia: testes antes do código, flags curtas reversíveis com limpeza dedicada, donos humanos nomeados e rejeição firme de plugins superengenheirados (900 linhas por 2 ms) mantêm velocidade sustentável sem incidentes.
- **[UPDATES] ai-engineering#rag-and-agents** (2026-09-23): Demonstra um padrão de produção de setembro de 2026 para escalar agentes de código horizontalmente (>150 threads no Slack, >3.000 merges, 0 incidentes): conectar agentes à observabilidade via MCP, fornecer verificadores determinísticos de laboratório em vez de prompts vagos e estruturar a supervisão humana explicitamente em ambição, gosto e direção.
