# ART-47 · Um novo benchmark de navegação para o Firefox

> Como a Mozilla construiu o nav-bench no Raptor — combinando sessões multi-site, replay TLS em modo direto, modelagem de latência e perfis Gecko por site para reduzir o ruído no CI para 1–1,5% de CoV e revelar gargalos reais de rede, PGO em GPU e acessibilidade.

- **Autor / Organização:** Kash Shampur · Mozilla
- **Publicado em:** 2026-12-07
- **Trilha:** Prática de Engenharia
- **Fonte Original:** https://blog.mozilla.org/performance/2026/12/07/a-new-navigation-benchmark-for-firefox/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/mozilla-firefox-navigation-benchmark
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 15/17 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** A suíte legada de carregamento de página do Firefox (tp6) testa 32 sites no desktop e 27 no mobile como tarefas isoladas atrás de um proxy tradicional, gerando métricas ruidosas por site (1,1%–5,0% de CoV no Linux) que escondem regressões de 3%, ocultando estado compartilhado de navegador e conexões entre sites, contornando caminhos reais de TLS por origem e carecendo de integração direta entre um escore visual consolidado e telemetria diagnóstica profunda por site.
- **Público-alvo:** Engenheiros de performance, times de infraestrutura de navegadores e frontend, engenheiros de confiabilidade de CI/CD e engenheiros staff que projetam benchmarks automatizados de regressão com baixo ruído e harnesses de replay.
- **Argumento central:** Um benchmark de performance confiável no CI exige engenheirar o harness com o mesmo rigor do produto: combinar compartilhamento realista de estado entre vários sites, replay TLS em modo direto sem proxy, modelagem realista de latência de rede e higiene implacável contra ruído (timestamps exatos de quadros de vídeo, eliminação de atrasos ocultos de inicialização e resets de telemetria dentro da janela gravada) com profiling por site e contadores internos de subsistemas — mantendo honestidade sobre o que escores de laboratório ainda não comprovaram em telemetria de campo.
- **Progressão:** O artigo contrasta as suítes isoladas legadas do tp6 com o LoadLine2 do Chromium para justificar a criação do nav-bench dentro do Raptor, detalha a sessão roteirizada de 9 sites/12 medições e a arquitetura de mitmproxy em modo direto, quantifica a estabilidade em CoV junto a quatro correções concretas de ruído e bugs do harness, apresenta cinco descobertas reais no navegador (PGO, handshakes TLS desperdiçados, Happy Eyeballs v3, PerfStats de PGO em GPU e profiling de acessibilidade), introduz uma modelagem de latência que paradoxalmente reduz a variância e fecha com um roadmap honesto centrado na correlação ainda não medida com telemetria de campo.

### Como Explicar para Humanos

Pense no tp6 como testar 32 carros um de cada vez em uma esteira indoor com um cronômetro impreciso: cada rodada oscila até 5% e nunca mede como o motor se comporta depois de atravessar a cidade. A Mozilla construiu o nav-bench como um circuito contínuo de 9 paradas com conexões TLS reais (modo direto), um cronômetro preciso (timestamps exatos de vídeo e zero tarefas de fundo durante a medição) e um gravador diagnóstico a bordo (perfis Gecko por site + PerfStats) — transformando 5% de ruído em um sinal nítido de 1,4% que capta ganhos reais de rede e renderização.

### Como Operacionalizar em LLMs

Aplique este artigo ao projetar, auditar ou limpar ruído de benchmarks de performance em CI: prefira sessões realistas multi-etapa com estado compartilhado combinadas por média geométrica em vez de tarefas isoladas; roteie o replay gravado por resolução direta em loopback em vez de caminhos de código de proxy configurado; adicione latência sintética explícita para que o loopback não mascare custos de conexão; elimine contaminação da janela de medição (quantização de quadros, timers ocultos de inicialização e resets de telemetria dentro da janela); combine escores visuais principais com contadores internos de subsistemas e perfis por alvo; e trate a correlação laboratório-campo como requisito explicitamente não validado até ser medido.

## Princípios Centrais

- **Meça Sessões Realistas com Estado Compartilhado, Não Microtarefas Isoladas:** Executar uma sessão roteirizada multi-site com carregamentos frios, subnavegações por clique e revisitas em cache quente expõe interações de navegador, cache e conexões que suítes isoladas por site deixam passar.
- **Exercite Caminhos Reais de Protocolo e Latência Realista no Replay:** Replay em loopback sem latência atrás de proxy configurado contorna a lógica de produção de TLS/conexões por origem e mascara desperdício de conexões; resolução em modo direto e latência sintética restauram realismo e estabilidade de sinal.
- **Depure Ruído de Medição e Contaminação do Harness Como Bugs de Produto:** Quantização de quadros de vídeo, timers ocultos de inicialização e resets de telemetria dentro da janela de medição podem fabricar regressões fantasma de 3–23% ou dobrar a variância até serem caçados com evidência de profiler.
- **Combine Escores Compostos com Perfis por Alvo e Contadores de Subsistema:** Um escore visual por média geométrica entrega alertas limpos, mas contadores internos (PerfStats) e perfis por site são essenciais para explicar por que o escore mudou — ou detectar ganhos reais de subsistema quando o escore principal não se mexe.
- **Nunca Confunda Estabilidade de Laboratório com Correlação em Telemetria de Campo:** Um escore de laboratório silencioso e repetível é apenas um proxy intermediário até que suas variações sejam correlacionadas empiricamente com a latência real dos usuários em campo.

---

## 1. Das Suítes Isoladas do tp6 ao Benchmarking Multi-Site com Estado no Raptor

- **Seção original:** A new navigation benchmark for Firefox, How we test pageload today & What nav-bench does
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/mozilla-firefox-navigation-benchmark#raptor-session-benchmark-design

> **Em linguagem simples:** Em vez de testar dezenas de sites em tarefas separadas e isoladas (tp6) ou importar o LoadLine2 do Chromium inteiro, a Mozilla construiu o nav-bench direto no Raptor para que uma sessão contínua roteirizada meça 9 sites reais, 2 subnavegações por clique e uma revisita em cache quente, integrando-se direto ao Gecko Profiler, PerfStats e alertas do Perfherder.

### Teoria Completa e Raciocínio

A suíte tradicional de carregamento de página do Firefox, `tp6`, reúne 32 sites gravados no desktop e 27 no mobile, onde cada site roda como uma tarefa própria do Raptor e uma suíte isolada no Perfherder. As respostas HTTP de cada site são capturadas uma vez com `mitmproxy` e reproduzidas em cada execução para manter a rede constante, reportando tempos como First Contentful Paint (FCP) e Largest Contentful Paint (LCP) junto com métricas visuais extraídas de vídeo lideradas pelo SpeedIndex (quão rápido a área visível é preenchida, menor é melhor). Cada site do `tp6` dispara alertas em oito métricas com limiar de 2%, multiplicando ruído operacional por dezenas de suítes independentes enquanto testa cada página em uma bolha estéril de site único.

Inspirada nos harnesses existentes da Mozilla, em uma métrica de pageload proposta por Randell Jesup e no `LoadLine2` do Chromium, a Mozilla projetou o `nav-bench`, ativo no CI desde junho de 2026 (`Bug 2033466`), com a versão Android entrando no fim de outubro de 2026 (`Bug 2044104`). Em vez de rodar o LoadLine2 diretamente no CI, a Mozilla construiu uma abordagem semelhante dentro do Raptor para priorizar métricas visuais e reaproveitar a infraestrutura nativa de `mitmproxy`, Browsertime, profiling do Gecko (`Bug 2045822`, gerando um perfil por site) e `Perfstats` (contadores internos de tempo do Gecko para estilização, reflow, GC e composição).

Cada job desktop do `nav-bench` inicia um navegador limpo por vários ciclos e executa o mesmo manifesto de comandos do Browsertime sobre nove sites reais gravados abrangendo busca, rede social, notícias, e-commerce e documentos: `google`, `facebook`, `yahoo`, `amazon`, `bbc`, `duckduckgo`, `reddit`, `google-docs`, `wikipedia` e novamente `google-docs` a partir do cache HTTP como carregamento 'quente' (warm). Em `bbc` (navegando para `https://www.bbc.com/news/` como `bbc-nav-load` e depois clicando em `a[href*="bbcindepth"]` via `click.bySelectorAndWait` como `bbc-nav-subnav`) e em `duckduckgo`, o teste dispara e mede uma subnavegação por clique separadamente — totalizando 12 medições por ciclo. Como os sites rodam em sequência na mesma sessão, os sites posteriores compartilham estado de navegador, cache e conexões com os anteriores.

Embora os vídeos anotados do Browsertime exibam várias métricas visuais sobrepostas, apenas o SpeedIndex entra no cálculo final: cada uma das 12 medições transforma seu SpeedIndex em um escore proporcional ao seu inverso (maior é melhor), e o escore geral é a média geométrica de todos eles. O Perfherder recebe cada escore individual mais o escore geral, alertando em todos com limiar de 2% no desktop (`Bug 2084762`), e registra ainda o SpeedIndex mínimo (`min-si`) entre ciclos, dado experimental inspirado em Chen e Revels (2016) (`Bug 2089655`, ainda sem alertas, mas já captando mudanças válidas). No desktop roda em Firefox Nightly e Nightly-as-Release; no Android roda no Fenix em ambas as configurações (e em emuladores Android, `Bug 2086698`) com quatro sites (`amazon`, `bbc`, `duckduckgo`, `wikipedia`, três com ação de navegação), segue oculto como tier 3 no Treeherder até estabilizar (`Bug 2084618`) e publica os dados em `https://performance.mozilla.org/navbench.html`.

### Princípio e Regra

- **Construa Benchmarks de Sessão Dentro da Infraestrutura Nativa de Profiling:** Ao adotar uma metodologia de benchmark composto multi-site, implemente-a dentro do seu harness existente se isso destravar profiling nativo por alvo, contadores internos da engine e alertas automáticos de regressão. *(Um benchmark que dispara alertas sem perfis prontos e contadores internos obriga engenheiros a reproduções manuais lentas; embutir a metodologia no Raptor entregou diagnóstico de causa raiz imediato para a Mozilla.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O nav-bench roda no Raptor, carregando 9 sites reais gravados em uma sessão de navegador com navegações hard e soft por clique, reportando um escore proporcional ao inverso do SpeedIndex (média geométrica das 12 medições); no CI desde junho de 2026 (Bug 2033466), Android desde o fim de outubro de 2026 (Bug 2044104).
- O tp6 legado tem 32 sites no desktop e 27 no mobile, cada um como teste Raptor e suíte Perfherder próprios, reproduzindo capturas do mitmproxy, reportando FCP, LCP e métricas visuais de vídeo (SpeedIndex), alertando em 8 métricas por site com limiar de 2%.
- Inspirado em frameworks existentes da Mozilla, na métrica de pageload proposta por Randell Jesup e no LoadLine2 do Chromium; construído no Raptor em vez de rodar o LoadLine2 no CI para aproveitar métricas visuais, profiling Gecko (um perfil por site, Bug 2045822), Perfstats (estilização, reflow, GC, composição), mitmproxy e Browsertime.
- Sequência exata no desktop: google, facebook, yahoo, amazon, bbc (+ clique em `a[href*="bbcindepth"]` como `bbc-nav-subnav`), duckduckgo (+ clique), reddit, google-docs, wikipedia, google-docs novamente (carregamento quente do cache HTTP); apenas o SpeedIndex entra no escore final.
- Desktop alerta em 2% para cada medição e para o escore geral (Bug 2084762); `min-si` experimental coletado entre ciclos segundo Chen e Revels (2016) ainda sem alertas (Bug 2089655).
- Roda em Nightly e Nightly-as-Release; Android roda no Fenix (e emuladores, Bug 2086698) com 4 sites (amazon, bbc, duckduckgo, wikipedia; 3 com ação de navegação), atualmente tier 3 oculto no Treeherder (Bug 2084618); painel em `https://performance.mozilla.org/navbench.html`.

**O que inferimos para engenharia:**
- Usar a média geométrica dos inversos do SpeedIndex garante que uma melhoria de 10% em uma página rápida (ex.: 400 ms) tenha exatamente o mesmo peso que 10% em uma página lenta (ex.: 4.000 ms), evitando que um único site pesado domine a métrica composta.
- Revisitar o `google-docs` ao final da sessão testa pressão de despejo de cache e reabertura em cache quente após oito sites intermediários — algo que um loop de recarregamento isolado de um único site não replica.

*O manifesto de sessão Browsertime e o pipeline de escore por média geométrica abaixo são um blueprint pedagógico original que estende o trecho literal do manifesto da BBC da Mozilla para ilustrar o contrato completo das 12 medições.*

### Exemplo Prático (Exemplo Criado para Ensino): Manifesto de Navegação Multi-Etapa com Estado e Calculador por Média Geométrica

- **Cenário:** Um time de plataforma web quer substituir 25 jobs ruidosos e isolados de Lighthouse por um único benchmark de sessão com estado que capture carregamentos frios, transições por clique e revisitas em cache quente, emitindo tanto um escore geral quanto perfis por etapa.
- **Implementação:** Defina uma lista ordenada de comandos misturando `navigate` e `click.bySelectorAndWait` dentro de um único ciclo de vida do navegador, anexe marcadores de profiler por etapa, converta o SpeedIndex de cada etapa em `K / SpeedIndex` e agregue via média geométrica junto ao `min-si`.

```text
// Browsertime session snippet (BBC load + click subnav + warm revisit)
[
  ["measure.start", "bbc-nav-load"],
  ["navigate", "https://www.bbc.com/news/"],
  ["measure.stop", ""],
  ["measure.start", "bbc-nav-subnav"],
  ["click.bySelectorAndWait", "a[href*=\"bbcindepth\"]"],
  ["measure.stop", ""],
  // ... remaining sites ...
  ["measure.start", "google-docs-warm"],
  ["navigate", "https://docs.google.com/document/..."],
  ["measure.stop", ""]
]

// Scoring aggregation across N=12 measurements and C=5 cycles:
// step_score(m) = SCALE_K / median_SpeedIndex(m)
// overall_score = exp( (1/N) * sum_{m=1..N} ln(step_score(m)) )  // geometric mean
// experimental_min_si(m) = min_{c=1..C} SpeedIndex(m, c)         // Chen & Revels (2016)
```

- **Resultado:** Entrega um escore principal de baixa variância por média geométrica para controle no CI mais 12 subescores granulares, diagnóstico `min-si` e um trace de profiler por site para triagem imediata.

### Como Aplicar Passo a Passo

1. Selecione uma jornada representativa multi-categoria (busca, conteúdo, e-commerce, app interativo) e inclua pelo menos uma subnavegação acionada por clique e uma revisita em cache quente ao final da sessão.
2. Implemente a sessão dentro do seu harness de CI existente para que captura de perfis, contadores internos da runtime e alertas de regressão funcionem nativamente sem manter uma pilha paralela.
3. Pontue cada medição com uma razão invariante à escala (ex.: inverso do SpeedIndex) e combine os subescores por média geométrica para que páginas lentas não abafem páginas rápidas.
4. Inicie novas suítes de CI em uma camada de observação não bloqueante (como tier 3 no Treeherder) até a variância entre execuções estabilizar antes de habilitar alertas bloqueantes.

- **Onde usar:** Engines de navegadores, grandes aplicações web, apps desktop Electron/híbridos e shells mobile com WebView onde jornadas reais atravessam múltiplas rotas, caches e transições por interação.
- **Quando evitar:** Micro-benchmarking de um algoritmo puro isolado (ordenação, regex, criptografia) onde cache e estado compartilhado entre etapas agiriam como fatores de confusão indesejados em vez de sinal realista.
- **Verificação:** Confirme que cada submedição emite uma série temporal individual mais um artefato de profiler por site, e verifique que alterar o SpeedIndex de um site lento em 10% move a média geométrica geral exatamente no mesmo percentual que uma mudança de 10% em um site rápido.

### Trade-Offs

- **Construir no harness nativo existente (Raptor) vs. rodar benchmark externo da indústria (LoadLine2) no CI?** Rodar o LoadLine2 diretamente traria comparação imediata entre navegadores, mas construir no Raptor priorizou as métricas visuais da Mozilla, profiling do Gecko, PerfStats e integração com Browsertime/mitmproxy — adiando a paridade cross-browser com o Chrome para um marco posterior (Bug 2044099).
- **Escore composto por média geométrica vs. alertas apenas por site?** A média geométrica suaviza oscilações pontuais fazendo deslocamentos amplos de 2–3% saltarem aos olhos, mas pode diluir uma regressão localizada em um site — por isso a Mozilla alerta em 2% tanto no escore geral quanto em cada medição individual.

### Erros Comuns e Anti-Padrões

- Agregar tempos heterogêneos de páginas com média aritmética, permitindo que a página mais lenta domine todo o benchmark enquanto regressões em páginas rápidas passam despercebidas.
- Promover um benchmark novo de CI direto para camada bloqueante tier-1 antes de estabelecer estabilidade de CoV entre plataformas.

### Conexões no Cérebro

- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Mostra uma arquitetura concreta de fitness function em CI de 2026 combinando escore composto por média geométrica, alertas granulares por etapa e profiling automatizado por site.
- **[confirms] pragmatic-programmer** (pragmatic-projects): Confirma a ênfase de PRAG em testes automatizados rigorosos e integração direta da instrumentação nos pipelines de desenvolvimento em vez de rodadas manuais ad-hoc.

---

## 2. Replay em Modo Direto e Modelagem de Latência de Rede: Saindo da Ilusão do Loopback

- **Seção original:** What nav-bench does (Direct Mode) & More realistic network modelling
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/mozilla-firefox-navigation-benchmark#direct-mode-and-network-realism

> **Em linguagem simples:** O replay tradicional via proxy faz o navegador seguir caminhos exclusivos de proxy e torna conexões TCP/TLS artificialmente gratuitas no loopback. Ao rotear hostnames reais direto para 127.0.0.1:80/443 ('modo direto') e somar latência realista por conexão e resposta (+100 ms / +50 ms), a Mozilla destravou testes reais de TLS/HTTP/2 — e paradoxalmente cortou a variância do benchmark quase pela metade.

### Teoria Completa e Raciocínio

Todos os nove sites gravados no `nav-bench` são carregados em uma única sessão do `mitmproxy`, evitando reinicializações de proxy entre sites. Mais importante: desde 8 de outubro de 2026, o `nav-bench` roda em modo 'direto' — construído por Andrew Creskey (`:acreskey`) no `Bug 2073531` para eliminar a distorção do modo proxy. No modo direto, o Firefox não tem nenhum proxy HTTP configurado; em vez disso, todo hostname resolve para `127.0.0.1` e o tráfego das portas 80 e 443 vai para o `mitmproxy`. Como o Firefox acredita estar falando diretamente com cada origem pelo seu hostname real, os handshakes TLS, o tratamento por origem e o pool de conexões executam exatamente os mesmos caminhos de código de produção usados na web real.

O artigo documenta com rigor as lacunas de protocolo que ainda permanecem no modo direto: a resolução de DNS continua simulada localmente por enquanto e o HTTP/3 (QUIC) está desligado. Mesmo com essas restrições, o modo direto viabilizou imediatamente experimentos de rede — como avaliar handshakes TLS especulativos desperdiçados e o Happy Eyeballs v3 — que harnesses configurados com proxy mascaravam completamente.

Contudo, resolver o caminho de código do proxy expôs uma segunda distorção sutil do replay local: rodar sobre loopback torna abrir novas conexões praticamente gratuito (RTT abaixo de milissegundo). Isso gera dois riscos: primeiro, comportamentos de rede desperdiçados parecem baratos artificialmente no laboratório; segundo, a contenção de CPU no próprio servidor de replay pode dominar os tempos (como a Mozilla observou no protótipo contra handshakes TLS desperdiçados, onde parte do ganho de 2–2,5% provavelmente veio de menor uso de CPU no servidor de replay).

Para combater a distorção de loopback sem latência, `:acreskey` prototipou um modelo sintético de latência de rede (`Bug 2063619`) que injeta 100 ms em cada nova conexão estabelecida e 50 ms em cada resposta HTTP que não vem do cache HTTP do Firefox. Ao longo de 10 jobs no Try, esse realismo trouxe um bônus estatístico contraintuitivo: o CoV geral não aumentou — ele caiu de 1,2% para 0,8% no Linux e de 1,0% para 0,6% no macOS.

### Princípio e Regra

- **Reproduza Semântica Real de Conexões e Penalize Saltos de Rede Fora do Cache:** Configure harnesses de replay para que o sistema testado percorra os caminhos reais de host/TLS de produção (sem desvio de proxy) e pague latência determinística realista em toda nova conexão e cache miss. *(Replay via proxy com latência zero tanto cega o benchmark para regressões reais de conexão/cache quanto amplifica o jitter local de escalonamento de CPU frente ao tempo total, enquanto latência de rede determinística eleva a razão sinal-ruído.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Todas as 9 gravações de sites são carregadas em uma única sessão do mitmproxy; desde 8 de outubro, o nav-bench roda em modo 'direto' construído por Andrew Creskey (:acreskey, Bug 2073531) tanto no desktop quanto no Android.
- No modo direto, o Firefox não tem proxy configurado; todo hostname resolve para 127.0.0.1 e as portas 80 e 443 vão para o mitmproxy, fazendo o Firefox conectar pelo hostname real e usar os caminhos normais de handshakes TLS e conexões por origem.
- Ressalvas explícitas: o DNS ainda é simulado por enquanto e o HTTP/3 está desativado.
- O replay por loopback torna conexões praticamente gratuitas; no Bug 2063619, :acreskey prototipou somar 100 ms a cada nova conexão e 50 ms a cada resposta que não venha do cache HTTP.
- Em 10 jobs no Try, esse modelo de latência reduziu o CoV geral de 1,2% para 0,8% no Linux e de 1,0% para 0,6% no macOS.

**O que inferimos para engenharia:**
- Por que adicionar latência determinística *reduziu* o CoV? Dois mecanismos atuam juntos: (1) somar um componente determinístico fixo ao denominador (tempo médio de carga) encolhe a variância relativa causada por jitter fixo de CPU local, e (2) espaçar as respostas no loopback reduz rajadas de contenção de CPU entre o navegador e o processo mitmproxy co-localizado.
- Como latência determinística aumenta o tempo médio de carregamento, times que adotam esse modelo precisam verificar se a sensibilidade percentual a otimizações puramente de CPU (como JS/layout) não fica diluída demais — motivo pelo qual combinar o escore principal com contadores internos PerfStats é essencial.

*O blueprint de replay em modo direto + modelagem de latência abaixo é uma ilustração original de engenharia sintetizando os mecanismos dos Bugs 2073531 e 2063619 da Mozilla.*

### Exemplo Prático (Exemplo Criado para Ensino): Replay em Loopback Modo Direto com Latência Determinística de Conexão e Cache Miss

- **Cenário:** Um time de rede de cliente faz benchmark local de multiplexação HTTP/2 e cache, mas o replay com proxy configurado contorna a lógica de conexões por origem e o RTT de 0,2 ms do loopback esconde handshakes TCP/TLS extras.
- **Implementação:** Desative configurações explícitas de proxy no cliente, resolva hostnames gravados para `127.0.0.1` com portas 80/443 ligadas ao servidor de replay e injete atrasos determinísticos (100 ms por nova conexão, 50 ms por resposta de rede para que hits de cache HTTP paguem 0 ms).

```text
# 1. Client launches with NO proxy settings (exercises real origin TLS & pooling)
# 2. Local DNS override maps all recorded origins -> 127.0.0.1 (ports 80/443 -> mitmproxy)

# 3. Deterministic latency addon in replay server (modeled on Bug 2063619):
class DeterministicLatencyModel:
    NEW_CONN_DELAY_S = 0.100     # +100ms per new TCP/TLS connection
    UNCACHED_RESP_DELAY_S = 0.050 # +50ms per response served over network (0ms if client HTTP cache hit)

    async def client_connected(self, client):
        await asyncio.sleep(self.NEW_CONN_DELAY_S)

    async def response(self, flow):
        await asyncio.sleep(self.UNCACHED_RESP_DELAY_S)
```

- **Resultado:** Exercita os caminhos reais de TLS por origem e multiplexação HTTP/2, recompensa hits de cache HTTP e reuso de conexões de forma realista e reduz o CoV no CI (ex.: 1,2%→0,8% Linux, 1,0%→0,6% macOS).

### Como Aplicar Passo a Passo

1. Audite se o seu harness de replay força o cliente por um caminho exclusivo de proxy (ex.: modo proxy HTTP CONNECT) e substitua-o por redirecionamento em loopback com resolução de host nas portas 80/443.
2. Documente explicitamente quais camadas de protocolo permanecem emuladas ou desativadas (como DNS simulado ou HTTP/3 desligado) para que times nunca extrapolem resultados para camadas não testadas.
3. Introduza atrasos determinísticos de estabelecimento de conexão e por resposta de rede (calibrados para separar hits de cache de misses de rede) e meça tanto a mudança no CoV quanto a sensibilidade a regressões de CPU vs. rede.
4. Ao avaliar patches de rede em replay local, monitore o uso de CPU do servidor de replay para que economia de CPU no servidor não seja atribuída apenas a ganhos no cliente.

- **Onde usar:** Qualquer benchmark determinístico em CI que reproduza tráfego de rede gravado contra navegadores, apps mobile, clientes de API ou proxies reversos onde TLS, pooling de conexões, HTTP/2 ou cache afetem a latência.
- **Quando evitar:** Micro-benchmarks puramente limitados por CPU de renderização ou JavaScript onde atrasos de rede dominariam o tempo total e ocultariam pequenas regressões de parser/JIT.
- **Verificação:** Verifique via captura de pacotes ou logs de rede do cliente que ele se conecta aos hostnames reais em 127.0.0.1:443 sem requisições proxy CONNECT, que hits de cache HTTP quente têm 0 ms de atraso sintético e que o CoV melhora ou permanece dentro da meta em >=10 execuções no CI.

### Trade-Offs

- **Latência fixa determinística (+100 ms conexão / +50 ms resposta) vs. replay em loopback com latência zero?** A latência sintética fixa penaliza conexões desperdiçadas/cache misses de forma realista e reduz o CoV (1,2%→0,8% Linux, 1,0%→0,6% macOS), mas aumenta o tempo de relógio total e pode reduzir a visibilidade percentual relativa de otimizações puramente de CPU.
- **Modo direto com DNS simulado e HTTP/3 desligado vs. emulação completa de rede real ou QUIC?** O modo direto sobre loopback captura caminhos reais de TLS e HTTP/2 por origem com alta repetibilidade mantendo o replay determinístico; omitir DNS real e HTTP/3 deixa regressões de QUIC/DNS invisíveis até evoluções futuras do harness.

### Erros Comuns e Anti-Padrões

- Testar otimizações de rede ou pooling de conexões através de um proxy HTTP configurado que altera silenciosamente a máquina de estados de gerenciamento de conexões do cliente.
- Declarar ganhos reais de latência a partir de um benchmark em loopback sem verificar se a redução de contenção de CPU no servidor de replay causou parte da aceleração.

### Conexões no Cérebro

- **[confirms] philosophy-design** (designing-for-performance): Reforça a regra de Ousterhout de que medições de performance precisam refletir o caminho crítico real; replay via proxy com latência zero mede um caminho artificial que esconde handshakes desperdiçados.
- **[extends] legacy-code** (sensing-and-separation): Mostra como posicionar o seam de teste na fronteira de resolução de rede (DNS->127.0.0.1) preserva o comportamento de produção de TLS/conexões no cliente em vez de alterar a lógica com ramos de proxy.

---

## 3. Engenharia de Ruído, Estabilidade em CoV e Caça a Regressões Causadas pelo Harness

- **Seção original:** What we've learned so far
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/mozilla-firefox-navigation-benchmark#benchmark-noise-engineering-and-harness-hygiene

> **Em linguagem simples:** Chegar a 1–1,5% de CoV no desktop no nav-bench não foi mágica — veio de medir o ruído com rigor contra o tp6 e eliminar quatro falhas traiçoeiras do harness: cliques ruidosos em sites, arredondamento de quadros de vídeo em 40 ms, um carregador de fontes oculto de 8 segundos no macOS exposto ao remover esperas ociosas e o Browsertime resetando a telemetria Glean em SQLite bem dentro da janela de vídeo gravada.

### Teoria Completa e Raciocínio

A Mozilla avalia a estabilidade do benchmark usando o Coeficiente de Variação (`CoV = desvio padrão / média`, expresso em percentual — quanto menor, maior a consistência entre execuções). Em todas as plataformas desktop, o escore geral do `nav-bench` atinge CoV de cerca de 1% a 1,5%, e cerca de 3% no Android, sendo os escores individuais por site geralmente mais ruidosos que o escore geral. Comparando pushes de junho a novembro de 2026 nas mesmas máquinas Linux de CI, o escore geral do `nav-bench` variou 1,4% de CoV, enquanto os 19 sites `tp6` ainda ativos nessas máquinas foram de 1,1% a 5,0% de CoV (ilustrados por um site típico, `tp6 wikia`, com 2,0% de CoV, e o site mais ruidoso, `tp6 fandom`, com 5,0% de CoV). O autor destaca honestamente que parte da vantagem vem da média geométrica sobre todos os sites e ciclos (e os sites `tp6` mais estáveis empatam com o `nav-bench`), mas na prática a diferença é decisiva: uma variação de 3% salta aos olhos no `nav-bench`, mas se perde dentro da dispersão normal de um teste `tp6` ruidoso.

Atingir essa baixa variância exigiu três correções deliberadas de design de teste e temporização baseadas na experiência histórica do `tp6`. Primeiro, curadoria de sites e cliques: como certos sites resistem à gravação/replay determinísticos e os cliques em Amazon e Wikipedia se mostraram ruidosos demais, a Mozilla removeu esses dois cliques no desktop para priorizar dados estáveis. Segundo, temporização de quadros de vídeo (`Bug 2085019`): o Browsertime arredondava os timestamps dos quadros de vídeo para uma grade grosseira de 40 ms no Linux e no macOS; preservar os timestamps exatos cortou o CoV no Try em cerca de 20% no Linux e 28% no macOS.

Terceiro, otimizar o tempo de execução do job revelou um clássico fator de confusão oculto de inicialização (`Bug 2084985`). Conforme a lista de sites cresceu, a Mozilla reduziu os ciclos de navegador de 10 para 5 para manter a duração do job constante e removeu uma espera ociosa de 30 segundos por ciclo, economizando cerca de 150 segundos por job. No macOS, porém, aquela pausa de 30 segundos vinha escondendo silenciosamente o carregador de fontes do Firefox, que inicia 8 segundos após o startup — fazendo o carregamento de fontes colidir com medições ativas assim que a espera sumiu. Configurar `gfx.font_loader.delay` para `0` forçou o carregamento imediato e restaurou a estabilidade.

Por fim, os perfis Gecko por site se pagaram ao flagrar um bug grave no próprio harness de benchmark (`Bug 2090090`). O Browsertime reseta o Glean (subsistema de telemetria do Firefox) *dentro* da janela de vídeo gravada antes de cada navegação. Quando o Glean migrou seu armazenamento para SQLite, esse reset ficou mais lento e causou regressões de 3% a 23% no SpeedIndex no Linux em todos os sites — mesmo com Time to First Byte (TTFB), FCP e evento de load permanecendo totalmente estáveis. Como os perfis mostraram o travamento ocorrendo no reset do Glean e não na renderização da página, o time submeteu a correção no Browsertime upstream e trouxe a atualização para a árvore (`Bug 2083786`).

### Princípio e Regra

- **Mantenha a Janela de Medição Hermeticamente Livre de Trabalho do Harness e de Fundo:** Preserve a resolução nativa de tempo (sem arredondamento artificial em grade), conclua ou controle deterministicamente tarefas atrasadas de inicialização e nunca execute rotinas de controle do harness (como resets de telemetria) dentro da janela medida. *(Qualquer erro de quantização, timer assíncrono de inicialização ou tarefa de manutenção do harness dentro da janela de medição infla o CoV silenciosamente ou fabrica falsas regressões enormes que desperdiçam horas de triagem.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- CoV = desvio padrão / média em percentual; CoV geral do nav-bench no desktop é ~1% a 1,5%, no Android ~3%, com escores por site geralmente mais ruidosos que o geral.
- No Linux (junho–novembro de 2026), o nav-bench geral variou 1,4% de CoV vs. 19 sites tp6 nas mesmas máquinas indo de 1,1% a 5,0% (rótulos do gráfico: `tp6 wikia` típico em 2,0% CoV, `tp6 fandom` mais ruidoso em 5,0% CoV); uma mudança de 3% se destaca no nav-bench, mas fica dentro da dispersão normal de um teste tp6 ruidoso.
- Cliques em Amazon e Wikipedia foram removidos no desktop por serem ruidosos demais.
- O Browsertime arredondava quadros de vídeo para uma grade de 40 ms no Linux e macOS; manter timestamps exatos cortou o CoV no Try em ~20% no Linux e ~28% no macOS (Bug 2085019).
- Ciclos de navegador reduzidos de 10 para 5 com o crescimento da lista de sites; remover a espera ociosa de 30 segundos por ciclo economizou ~150 segundos por job (Bug 2084985), expondo o carregador de fontes do macOS que inicia 8 segundos após o startup; corrigido definindo `gfx.font_loader.delay` como `0`.
- Perfis Gecko por site flagraram o Browsertime resetando a telemetria Glean dentro da janela de vídeo gravada; quando o Glean migrou para SQLite, o SpeedIndex no Linux regrediu 3%–23% em todos os sites enquanto TTFB, FCP e evento de load ficaram estáveis (Bug 2090090; corrigido no Browsertime upstream e na árvore no Bug 2083786).

**O que inferimos para engenharia:**
- Uma assinatura diagnóstica clara de contaminação da janela do harness é a divergência entre métricas visuais (SpeedIndex) e marcos de navigation timing (TTFB, FCP, evento de load): sempre que escores visuais regredirem uniformemente em todos os sites sem relação entre si enquanto tempos de rede/DOM seguem estáveis, inspecione o que executa entre `measure.start` e o disparo real da navegação.
- Pausas longas arbitrárias (`sleep 30`) em harnesses legados frequentemente atuam como máscaras acidentais para timers de fundo não documentados; removê-las exige perfilar a linha do tempo de inicialização em cada sistema operacional para trocar esperas cegas por flags explícitas de prontidão ou preferências com atraso zero.

*O runbook diagnóstico de triagem de ruído em benchmarks abaixo é uma criação original destilada a partir das quatro correções concretas da Mozilla.*

### Exemplo Prático (Exemplo Criado para Ensino): Auditoria de Higiene do Harness: Separando Regressões Reais de Contaminação da Medição

- **Cenário:** Seu benchmark visual de pageload no CI regride de repente 8–15% em todos os sites de teste no Linux após um PR não relacionado de telemetria, enquanto tempos de servidor e FCP permanecem inalterados.
- **Implementação:** Cruze métricas visuais com TTFB/FCP/load, inspecione um trace de profiler por site cobrindo de `measure.start` até o início da navegação, mova resets do harness para fora de `measure.start`, desative o arredondamento de timestamps de quadros e zere timers adiados de inicialização.

```text
HARNESS HYGIENE INVARIANTS (BEFORE EVERY TIMED STEP):
1. Pre-window housekeeping  : reset_telemetry(); clear_temp_state();  // MUST finish BEFORE measure.start
2. Startup determinism      : pref('gfx.font_loader.delay', 0); await startup_idle_signal();
3. Raw timestamp fidelity   : video_capture(snap_grid_ms=None);     // Avoid 40ms quantization
4. Triangulation rule       :
   IF visual_metric regresses across ALL sites AND (TTFB, FCP, load_event) == FLAT:
      -> Inspect [measure.start .. navigationStart] in per-site profile for harness-injected stalls!
5. CoV gate                 : Track CoV = stdev / mean over rolling pushes; drop or isolate steps > target CoV.
```

- **Resultado:** Elimina regressões fantasma causadas por rotinas do harness, previne colisões com timers de fundo específicos de SO e reduz o CoV em 20–28% apenas com timestamps exatos de quadros.

### Como Aplicar Passo a Passo

1. Calcule e exiba em painel o CoV entre execuções (`desvio padrão / média`) removendo saltos de nível conhecidos ao longo de semanas de pushes para saber qual a menor regressão real distinguível pelo benchmark.
2. Audite pipelines de vídeo/amostragem em busca de quantização oculta de timestamps (como arredondamento de quadros em 40 ms) e preserve os timestamps brutos de captura.
3. Ao cortar esperas ociosas para economizar tempo de CI, perfile a linha do tempo de inicialização em cada SO para flagrar inicializadores atrasados em segundo plano (como carregadores de fonte ou checagens de atualização) e dispare-os ou desative-os deterministicamente.
4. Imponha um invariante estrito de fronteira: toda etapa de preparo/reset do harness (limpeza de telemetria, limpeza de armazenamento, injeção de marcadores) roda estritamente antes de `measure.start`, validada diretamente nos traces de profiler.

- **Onde usar:** Qualquer benchmark automatizado de CI que use gravação de tela, métricas visuais, navegadores headless ou drivers sintéticos de carga onde regressões abaixo de 5% precisem ser detectadas sem fadiga de alertas.
- **Quando evitar:** Smoke tests grosseiros que só verificam regressões catastróficas de 2×–5×, onde investir para baixar o CoV de 3% para 1% traz pouco valor incremental.
- **Verificação:** Inspecione um trace de profiler capturado no CI e verifique zero trabalho do harness entre `measure.start` e `navigationStart`, zero carregadores atrasados disparando no meio da sessão em qualquer SO e CoV geral abaixo do limiar de alerta (ex.: <=1,5% para um alerta de 2%).

### Trade-Offs

- **Remover interações ruidosas (cliques em Amazon/Wikipedia) vs. manter realismo total apesar de CoV maior?** Remover cliques ruidosos reduz levemente a cobertura de interações hoje, mas um benchmark ruidoso demais para alertar em mudanças de 2–3% não gera feedback acionável; sinal estável primeiro permite expandir cobertura com cuidado depois.
- **5 ciclos de navegador vs. 10 ciclos por job de CI?** Reduzir ciclos de 10 para 5 manteve o tempo de job no CI constante conforme a lista de sites cresceu, trocando parte da contagem de amostras por site por maior diversidade de sites e feedback mais rápido.

### Erros Comuns e Anti-Padrões

- Depender de pausas ociosas arbitrárias de dezenas de segundos (`sleep 30`) em vez de hooks explícitos de prontidão de inicialização, deixando bombas-relógio que explodem quando alguém otimiza o tempo do CI.
- Investigar uma regressão visual repentina e uniforme em todos os sites do benchmark como bug de renderização antes de comparar com TTFB/FCP e inspecionar a janela pré-navegação do harness no profiler.

### Conexões no Cérebro

- **[updates] legacy-code** (working-with-feedback): Estende os princípios de feedback de Feathers para testes de performance em CI: feedback rápido (remover 150 s de espera ociosa) precisa vir acompanhado de isolamento determinístico de inicialização para que o ruído não invalide o sinal.
- **[confirms] ai-engineering** (evaluation-methodology): Confirma que os próprios harnesses de avaliação introduzem viés e variância sistemáticos (arredondamento de quadros, resets dentro da janela) que precisam ser auditados junto com o sistema testado.

---

## 4. O Que o nav-bench Descobriu: PGO, Handshakes TLS Desperdiçados, Happy Eyeballs v3, PerfStats de GPU e Acessibilidade

- **Seção original:** What it has found so far
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/mozilla-firefox-navigation-benchmark#real-regressions-networking-and-subsystem-visibility

> **Em linguagem simples:** Poucos meses após entrar no CI, o nav-bench provou seu valor em cinco camadas distintas de engenharia: validando PGO no Linux (+4–5%), expondo 244 handshakes TLS abandonados e verificando o Happy Eyeballs v3 (+5–6% em sites-chave), captando um ganho de 2–8% em composição GPU via PerfStats mesmo com SpeedIndex estável e revelando um gargalo de 490 ms em acessibilidade no Android.

### Teoria Completa e Raciocínio

A verdadeira validação de um benchmark novo é se ele detecta mudanças relevantes de engenharia e ajuda os times a explicá-las. Primeiro, em otimização de compilador (`Bug 2052301`), o `nav-bench` detectou com clareza a melhoria esperada de ~4–5% de uma mudança de Profile-Guided Optimization (PGO) no Linux Nightly-as-Release — fornecendo justificativa empírica forte para rodar o `nav-bench` regularmente em builds Nightly-as-Release, não apenas em Nightly.

Segundo e terceiro, o modo direto destravou descobertas de alto impacto em rede. No `Bug 2081804`, `:acreskey` observou que quando o Firefox tem várias requisições na fila para um host ainda sem conexão, ele abre especulativamente até 6 conexões TLS; se a primeira negocia HTTP/2, as outras cinco são descartadas no meio do handshake. Prototipar uma mudança que segura as conexões extras até a primeira negociar o protocolo eliminou cerca de 244 handshakes abandonados em 3 ciclos no Try e elevou o escore geral do `nav-bench` em ~2–2,5% (com a ressalva honesta de que parte do ganho provavelmente veio de menor uso de CPU no servidor de replay, restando confirmar os ganhos fora do replay). Logo depois, quando o time de rede Necko habilitou o Happy Eyeballs v3 (`HEv3`) por padrão no desktop (`Bug 2091405`, entregue no Firefox 163), o `nav-bench` alertou melhorias de 5–6% em BBC, Amazon e Facebook no Linux e BBC no macOS. Crucialmente, a causa raiz só ficou clara porque Andrew Creskey inspecionou os perfis Gecko por site: com HEv3, requisições enfileiradas aguardam a primeira conexão concluir TLS e negociar HTTP/2, multiplexando-se todas na mesma sessão para que CSS e JS bloqueantes de renderização cheguem mais cedo.

Quarto, o `Bug 2091474` ilustrou por que um escore visual principal sozinho nunca basta. Quando a geração de perfis PGO do Windows migrou para workers com GPU para treinar caminhos de renderização por hardware em vez de software WebRender, o escore geral de SpeedIndex do `nav-bench` ficou estável. Ainda assim, os contadores `PerfStats` coletados automaticamente pelo `nav-bench` revelaram queda de 2–8% no tempo de composição em 11 dos 12 subtestes (cobrindo 8 dos 9 sites) — provando ganhos reais de eficiência em onde o tempo é gasto mesmo quando o instante visual de preenchimento não mudou.

Quinto, por rodar como uma sessão roteirizada limpa no Raptor, o `nav-bench` se mostrou fácil de estender para testes de performance de acessibilidade (`Bug 2093693`). Em novembro, `:acreskey` adicionou variantes desktop e Android que iniciam o serviço de acessibilidade no startup do navegador com todos os seus domínios de cache habilitados. Perfis da variante Android já apontaram gargalos concretos — como cerca de 490 ms gastos em `LocalAccessible::BundleFieldsForCache` — transformando o compromisso do Manifesto da Mozilla com uma web aberta e acessível em acompanhamento contínuo e perfilado no CI.

### Princípio e Regra

- **Instrumente Tanto o Resultado Percebido pelo Usuário Quanto o Custo Interno dos Subsistemas:** Colete perfis de execução por alvo e contadores internos de tempo de subsistemas junto a cada escore principal de benchmark, e clone a mesma sessão realista em variantes de acessibilidade/recursos para que públicos fora da configuração padrão tenham proteção equivalente de performance. *(A latência de topo pode ficar estável quando um subsistema fora do caminho crítico acelera 8% (economizando CPU/bateria/folga), enquanto um salto de 6% no escore principal continua inexplicável sem perfis ligando-o a protocolos ou recursos do caminho crítico.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- PGO no Linux Nightly-as-Release (Bug 2052301): nav-bench detectou melhoria esperada de ~4–5%, justificando execução regular em builds Nightly-as-Release.
- Handshakes TLS desperdiçados (Bug 2081804): o Firefox abre até 6 conexões TLS para requisições na fila a um host novo e descarta as extras no meio do handshake se a primeira negocia HTTP/2; o protótipo de `:acreskey` segurou as conexões extras, removendo ~244 handshakes abandonados em 3 ciclos e elevando o escore geral em ~2–2,5% (ressalva: parte pode vir de menos CPU no servidor de replay; ganhos fora do replay a confirmar).
- Happy Eyeballs v3 (Bug 2091405, entregue no Firefox 163): o time Necko habilitou HEv3 no desktop; nav-bench alertou melhorias de 5–6% em BBC, Amazon e Facebook (Linux) e BBC (macOS). Perfis Gecko inspecionados por Andrew Creskey explicaram o motivo: requisições na fila esperam a primeira conexão concluir TLS + HTTP/2 e então se multiplexam em uma sessão, fazendo CSS e JS bloqueantes de renderização chegarem antes.
- PGO no Windows em workers com GPU (Bug 2091474): caminhos de renderização por hardware vs. software WebRender deixaram o SpeedIndex geral estável, mas os PerfStats do nav-bench mostraram queda de 2–8% no tempo de composição em 11 de 12 subtestes (8 de 9 sites).
- Variantes de acessibilidade (Bug 2093693): adicionadas em novembro por `:acreskey` no desktop e Android com o serviço de acessibilidade iniciado no startup e todos os domínios de cache habilitados; perfis no Android apontaram ~490 ms em `LocalAccessible::BundleFieldsForCache`.

**O que inferimos para engenharia:**
- A descoberta do PGO em GPU (`Bug 2091474`) demonstra uma verdade importante de performance de sistemas: otimizações fora do caminho crítico (como composição GPU mais rápida) reduzem pressão no orçamento de quadros, aquecimento e consumo de bateria sem necessariamente mover o marco de SpeedIndex — portanto, descartar patches apenas porque a métrica principal ficou estável joga fora ganhos reais de eficiência.
- Rodar Nightly-as-Release junto ao Nightly impede que regressões de PGO, flags de compilação e configurações de release fiquem invisíveis até o corte de beta.

*A matriz de telemetria em duas camadas e variantes de CI abaixo é uma síntese original modelando como times replicam o fluxo de escore principal + PerfStats + profiler + variante de acessibilidade da Mozilla.*

### Exemplo Prático (Exemplo Criado para Ensino): Matriz de Sinal de Benchmark em Duas Camadas (Escore Visual + Contadores de Subsistema + Perfis de Variante)

- **Cenário:** Um time de plataforma entrega tanto mudanças de rede (pooling de conexões) quanto atualizações de renderização/acessibilidade, e precisa que o CI capte tanto mudanças visíveis de pintura quanto regressões de CPU/composição/acessibilidade fora do caminho crítico.
- **Implementação:** Combine cada job de benchmark com (1) alertas do escore principal por média geométrica, (2) contadores de tempo por subsistema de CPU/GPU (estilização, reflow, GC, composição), (3) snapshots automáticos de profiler por site e (4) uma variante de CI rodando a mesma sessão com recursos de acessibilidade ativados desde o startup.

```text
CI BENCHMARK TRIAGE MATRIX:
+-----------------------+--------------------+------------------------+--------------------------------+
| Signal Observed       | Headline Score     | Internal Counters      | Required Action                |
+-----------------------+--------------------+------------------------+--------------------------------+
| Network/Protocol Win  | +5-6% (e.g. HEv3)  | Lower TLS/connect CPU  | Open per-site profile -> verify|
|                       |                    |                        | critical CSS/JS arrived sooner |
| Off-Critical-Path Win | Flat (~0%)         | Compositing -2 to -8%  | Keep optimization; record CPU/ |
| (e.g. GPU PGO)        |                    | across 11/12 subtests  | GPU headroom gain explicitly   |
| Accessibility Variant | Higher latency     | Hot function ~490 ms   | File targeted hotspot bug on   |
| (a11y cache enabled)  | on a11y variant    | in BundleFieldsForCache| exact profiled C++/JS symbol   |
+-----------------------+--------------------+------------------------+--------------------------------+
```

- **Resultado:** Impede o descarte de ganhos reais de eficiência de subsistemas, acelera a confirmação de causa raiz em mudanças de protocolo e mantém a performance de acessibilidade medida continuamente em cargas reais.

### Como Aplicar Passo a Passo

1. Execute seu benchmark principal de performance em builds configurados como release (como Nightly-as-Release) além de builds de desenvolvimento para detectar cedo mudanças de PGO e flags de compilação.
2. Exporte contadores internos da engine ou framework (layout, composição, GC, serialização, tempo de banco) junto com cada métrica principal de latência ao usuário.
3. Automatize a geração de artefatos de profiler por alvo no CI para que diagnosticar um alerta de 5% exija apenas abrir um trace em vez de recompilar e reproduzir localmente.
4. Clone seu benchmark principal de sessão em variantes direcionadas de recursos (como serviços de acessibilidade ativos no startup) para expor caminhos quentes ocultos para usuários de tecnologias assistivas.

- **Onde usar:** Produtos complexos multi-subsistema (navegadores, engines de jogos, apps mobile, serviços distribuídos) onde rede, flags de compilação, renderização e acessibilidade interagem nas mesmas jornadas de usuário.
- **Quando evitar:** Serviços minúsculos de propósito único onde ativar artefatos contínuos de profiler e múltiplas variantes de build/recursos custa mais computação de CI do que a complexidade do serviço justifica.
- **Verificação:** Verifique se um alerta recente de performance aponta diretamente para um perfil por site baixável e para o detalhamento de contadores de subsistema, e confirme que ao menos uma variante de acessibilidade ou configuração não padrão roda sobre a mesma carga.

### Trade-Offs

- **Rodar variantes extras de build/recurso (Nightly-as-Release, acessibilidade) vs. minimizar custo de máquinas no CI?** Cada variante multiplica a demanda por workers de CI, mas as descobertas da Mozilla (detecção de 4–5% de PGO no Nightly-as-Release e um gargalo de 490 ms em acessibilidade no Android) mostram que configurações não testadas degradam silenciosamente sem medição contínua.
- **Alertar em contadores internos de subsistema vs. acompanhá-los apenas como contexto diagnóstico?** Alertar em todo contador interno recria fadiga de alertas (como as 8 métricas × 32 sites do tp6), enquanto acompanhar PerfStats ao lado dos alertas principais permite comprovar ganhos de subsistema como a redução de 2–8% na composição GPU sem sobrecarregar a triagem.

### Erros Comuns e Anti-Padrões

- Rejeitar ou reverter uma otimização de subsistema apenas porque o escore visual de topo não se moveu, sem verificar contadores internos de CPU/composição/memória.
- Tratar performance de acessibilidade como auditoria manual pontual em vez de rodar uma variante automatizada no CI do seu benchmark principal de jornada.

### Conexões no Cérebro

- **[confirms] philosophy-design** (designing-for-performance): Confirma a disciplina de medir e perfilar de Ousterhout: perfis Gecko transformaram um alerta opaco de 5–6% do HEv3 e uma lentidão de 490 ms em acessibilidade em mecanismos exatos e corrigíveis.
- **[extends] fundamentos-arq** (identifying-architecture-characteristics): Demonstra tratar a performance de acessibilidade como uma característica arquitetural mensurável de primeira classe ao lado da latência do usuário padrão.

---

## 5. Fechando a Lacuna Laboratório-Campo: Correlação com Telemetria, Complementos Sintéticos e Ergonomia no CI

- **Seção original:** What's next
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/mozilla-firefox-navigation-benchmark#benchmark-evolution-and-field-correlation

> **Em linguagem simples:** Um escore limpo de 1,4% de CoV no laboratório é apenas metade da batalha: a Mozilla sinaliza explicitamente que, diferente do LoadLine do Chrome (correlação de -0,8 com latência em campo), o nav-bench ainda não foi validado contra telemetria real de campo do Firefox — e mapeia suítes sintéticas complementares, carregamentos quentes (hot), paridade com Chrome, promoção do Android para tier 2 e autoatendimento via `mach try perf`.

### Teoria Completa e Raciocínio

A ressalva epistemologicamente mais importante de todo o artigo aparece no roadmap: a Mozilla ainda não mediu se melhorias nos escores do `nav-bench` realmente correspondem a carregamentos mais rápidos na telemetria real de campo do Firefox. Em contraste, o Chrome reportou uma forte correlação de `-0,8` entre os escores do `LoadLine` e a latência de carregamento de página em campo (negativa porque escore maior corresponde a menor latência). Expor essa lacuna abertamente evita que times façam overfitting em uma bateria gravada de 9 sites antes de comprovar validade em campo.

Para ampliar a cobertura diagnóstica sem poluir a estabilidade do `nav-bench`, a Mozilla planeja um portfólio complementar de cargas: finalizar o modelo realista de latência de rede (`Bug 2063619`), adicionar um modo de carregamento 'hot' (`Bug 2074525`) ao lado dos carregamentos frios e em cache HTTP quente, construir um benchmark separado e complementar feito de sites sintéticos e cenários destilados (`Bug 2084388`) para isolar primitivas específicas da engine que gravações reais diluem, e adicionar suporte ao Chrome (`Bug 2044099`) para comparações competitivas entre navegadores.

Em operações de CI e fluxo de desenvolvimento, três frentes equilibram custo, estabilidade e facilidade de uso: expandir o conjunto de sites Android além dos quatro iniciais e promovê-lo de tier 3 oculto para tier 2 visível (`Bug 2084618`); adicionar uma entrada no `mach try perf` (`Bug 2070994`) para que engenheiros disparem comparações do `nav-bench` em patches candidatos sem atrito; e explorar mais medições por inicialização de navegador (`Bug 2081350`). Notavelmente, experimentos iniciais no Try com o `Bug 2081350` expõem um trade-off clássico de benchmarking: empacotar mais medições por inicialização preserva o CoV da média geométrica geral e economiza alguns minutos por job de CI, mas deixa alguns escores individuais de sites mais ruidosos.

### Princípio e Regra

- **Triangule Benchmarks de Sites Reais com Suítes Sintéticas e Telemetria de Campo:** Trate um benchmark de laboratório com sites reais gravados como uma perna de um tripé: combine-o com cenários sintéticos destilados para isolamento fino, torne-o executável com um comando por desenvolvedores em patches pré-merge e valide sua correlação contra telemetria real de campo. *(Sem correlação em campo, times correm o risco de otimizar artefatos de replay; sem complementos sintéticos, regressões sutis da engine se escondem no ruído de páginas reais complexas; sem ferramenta Try de um comando, regressões só são pegas após o merge em vez de antes.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Próximos passos planejados: modelagem realista de rede (Bug 2063619), expansão do conjunto Android e promoção para tier 2 (Bug 2084618), mais medições por inicialização de navegador (Bug 2081350), carregamento 'hot' (Bug 2074525), teste separado complementar com sites sintéticos e cenários destilados (Bug 2084388), suporte ao Chrome para comparação entre navegadores (Bug 2044099) e entrada no `mach try perf` (Bug 2070994).
- Ressalva do Bug 2081350: rodadas iniciais no Try com mais medições por inicialização preservam o CoV geral e economizam alguns minutos por job, mas deixam alguns sites individuais mais ruidosos.
- Ressalva de correlação com telemetria de campo: o Chrome reporta correlação de -0,8 entre escores do LoadLine e latência real de carregamento de página em campo; a Mozilla ainda não mediu essa correlação para o nav-bench.

**O que inferimos para engenharia:**
- Medir a correlação laboratório-campo exige cruzar deslocamentos históricos de release/beta no `nav-bench` (como o HEv3 no Firefox 163 ou mudanças de PGO) com percentis estratificados de telemetria RUM de usuários reais (p50/p75/p95 de pageload), controlando mudanças externas da web e o mix de dispositivos.
- Manter microcenários sintéticos/destilados em uma suíte *separada* (`Bug 2084388`) em vez de misturá-los dentro do `nav-bench` protege o escore composto de sites reais contra viés de ponderação sintética.

*O protocolo de validação de correlação laboratório-campo abaixo é um blueprint original ilustrando como verificar empiricamente se um benchmark de CI prevê a latência real dos usuários.*

### Exemplo Prático (Exemplo Criado para Ensino): Protocolo de Calibração Laboratório-Campo (Fechando a Lacuna da Correlação -0,8)

- **Cenário:** Seu novo benchmark de sessão no CI atingiu 1,4% de CoV ao longo de seis meses de commits, e a liderança pergunta se otimizá-lo realmente deixa os usuários em produção mais rápidos.
- **Implementação:** Colete uma série longitudinal de releases/experimentos que moveram o escore de laboratório (ex.: PGO, HEv3, mudanças de cache), pareie cada um com deltas estratificados de latência RUM em campo nas mesmas coortes de SO/canal, calcule a correlação de Spearman/Pearson (mirando |r| >= 0,7–0,8) e audite qualquer release fora da curva onde o laboratório moveu mas o campo ficou estável.

```text
LAB-TO-FIELD VALIDATION PIPELINE:
1. Gather >=10 release/experiment pairs (delta_lab_score, delta_field_pageload_p50_p75)
   matched by OS (Linux/macOS/Windows/Android) and controlled via A/B or adjacent-release windows.
2. Compute correlation r(delta_lab_score, delta_field_latency):
   - Reference benchmark: Chrome LoadLine reports r = -0.8 (higher score -> lower field latency).
3. Diagnose mismatches:
   - Lab improves, Field flat -> suspect replay artifact (e.g., loopback CPU, missing HTTP/3/DNS).
   - Field regresses, Lab flat -> add missing scenario (hot load, synthetic workload, or mobile tier).
```

- **Resultado:** Transforma uma métrica estável de laboratório em um proxy validado empiricamente da experiência do usuário e aponta exatamente quais lacunas de realismo (como HTTP/3 ou cargas mobile) priorizar em seguida.

### Como Aplicar Passo a Passo

1. Publique uma lista explícita de 'pontos cegos conhecidos' ao lado de todo benchmark novo (ex.: correlação de campo não medida, HTTP/3 desligado, poucos sites mobile) para que stakeholders interpretem os escores corretamente.
2. Mantenha micro-benchmarks sintéticos/destilados em uma suíte complementar separada em vez de misturá-los nos escores compostos de cargas reais.
3. Forneça um comando único pré-merge (como `mach try perf`) para que engenheiros validem impacto de performance em patches antes de integrar, em vez de esperar alertas pós-merge.
4. Valide acelerações de CI (como empacotar mais medições por inicialização) tanto no CoV geral quanto no CoV individual por site para que degradações ocultas de ruído por site não passem despercebidas.

- **Onde usar:** Organizações de engenharia amadurecendo um benchmark de performance em CI de protótipo inicial (tier 3) para um sinal de decisão de release entre desktop e mobile.
- **Quando evitar:** Ferramentas internas sem pipeline de telemetria de campo ou sem população externa de usuários, onde as medições de laboratório representam diretamente toda a carga real.
- **Verificação:** Confirme que desenvolvedores conseguem rodar o benchmark em uma branch com um único comando de CLI, que tanto o CoV por site quanto o geral são verificados antes de alterar o empacotamento de ciclos/inicializações e que a validação de correlação em campo está rastreada como marco concreto.

### Trade-Offs

- **Mais medições por inicialização do navegador (Bug 2081350) vs. inicializações limpas por ciclo?** Empacotar mais medições em uma única inicialização economiza alguns minutos por job de CI mantendo o CoV geral estável, ao custo de maior variância em alguns sites individuais devido ao estado acumulado de sessão e memória.
- **Sites reais gravados vs. cenários sintéticos destilados (Bug 2084388)?** Sites reais gravados capturam interações reais complexas de DOM/CSS/JS/rede, mas resistem à gravação e escondem gargalos estreitos da engine; testes sintéticos destilados isolam mecanismos com precisão, mas arriscam divergir da web real — por isso a Mozilla mantém ambos em suítes separadas e complementares.

### Erros Comuns e Anti-Padrões

- Declarar um benchmark de laboratório 'comprovado para usuários' apenas porque o CoV no CI é baixo, sem medir correlação contra telemetria RUM de campo.
- Otimizar a duração de jobs de CI reutilizando inicializações de navegador entre iterações verificando apenas o CoV agregado e ignorando explosões de variância por site.

### Conexões no Cérebro

- **[confirms] ai-engineering** (evaluation-methodology): Ecoa a disciplina de avaliação offline vs. online: suítes offline de laboratório precisam ser calibradas empiricamente contra resultados reais de usuários em produção (como a correlação -0,8 do LoadLine do Chrome) em vez de aceitas cegamente.
- **[confirms] arch-hard-parts** (build-your-own-trade-off-analysis): Modela análise explícita de trade-offs multicritério na engenharia de benchmarks (tempo de CI vs. ruído por site, sites reais gravados vs. suítes sintéticas destiladas).

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected Chart — noise_timeseries_linux_blog.png) — Dispersão Push a Push no Linux: nav-bench Geral (1,4% CoV) vs. tp6 wikia (2,0%) e tp6 fandom (5,0%)

- **O que mostra:** Três séries temporais empilhadas de pushes no autoland Linux de fim de junho a meados de novembro de 2026 (eixo Y de -10% a +10% em relação ao valor usual de cada teste após remover saltos de nível conhecidos): o painel superior em azul mostra `nav-bench overall score: spread 1.4% (CoV)` colado em 0% dentro de uma faixa estreita de ±1 DP; o painel central mostra `tp6 wikia: spread 2.0% (CoV)` ('site tp6 típico') com faixa de ±2% e queda transitória de ~-6% no início de outubro; o painel inferior mostra `tp6 fandom: spread 5.0% (CoV)` ('site tp6 mais ruidoso') oscilando fortemente em ±5% com vários triângulos fora da escala (>±10%) e um platô em +10% em meados de setembro.
- **Como ler:** Cada ponto é um push no autoland; a linha contínua é a mediana móvel de 10 pushes; a faixa sombreada marca ±1 desvio padrão; triângulos em ±10% indicam outliers fora da escala. Atenção ao sinal invertido: `nav-bench` é um escore (para cima = mais rápido), enquanto `tp6` plota SpeedIndex frio (para cima = mais lento).
- **Insight central:** Uma mudança real de 3% em performance salta de forma inequívoca para fora da faixa de 1,4% de ±1 DP do nav-bench, enquanto exatamente a mesma mudança de 3% é completamente engolida pelo piso de ruído de 5,0% de CoV do tp6 fandom.

```text
Linux Autoland Push-to-Push Spread (Jun–Nov 2026 | % from usual value, level shifts removed)

[1] nav-bench overall score: spread 1.4% (CoV)                 [score: UP = faster]
 +10% |                                         ^                                  |
  +5% |                                                                            |
   0% |====~====~===~~====~====~===~===~====~====~====~====~===~====~===~===~======| (+/-1.4% band)
  -5% |                                        .                                   |
 -10% |                                                                            |

[2] tp6 wikia: spread 2.0% (CoV)  (a typical tp6 site)         [SpeedIndex: UP = slower]
 +10% | ^                                                                          |
  +5% |                                          .                                 |
   0% |~~--~~--~~---~~~---~~--~~~--~~---~~---~~--+--~~--~~---+---~~--~~--~~---~~---| (+/-2.0% band)
  -5% |                                                     \_/ (~-6% Oct dip)     |
 -10% |                                                                            |

[3] tp6 fandom: spread 5.0% (CoV) (the noisiest tp6 site)      [SpeedIndex: UP = slower]
 +10% | ^^      ^        ^        ^      ^ ^^ ^^^  [^^^^^]  ^    ^  ^^    ^   ^^  |
  +5% |  /\  .  . .   . /\   .  . /\  /\  .  .     |     |  .  /\   .  .   /\  .  |
   0% |-/--\---\-----/--/--\---/-\--\--\---/\-----/       \---/--\---/\---/--\---/ | (+/-5.0% band)
  -5% |  .  \__/  \_/ . .   \_/  .  .   \_/  \___/ .  .  .  \/ .  \_/  \_/  .  \_/ |
 -10% |               v            v v                     v             v   v    |
      +----------+------------+------------+------------+------------+-------------+
               Jul 1        Aug 1        Sep 1        Oct 1        Nov 1
  Legend: --- 10-push rolling median | (+/-X% band) = +/-1 SD | ^ / v = off-scale (>+/-10%)
```

### Figure 2 (Architecture Schematic — Original Synthesis) — Arquitetura Ponta a Ponta de Execução, Replay Modo Direto e Sinais Diagnósticos do nav-bench

- **O que mostra:** Como um job Raptor/Browsertime executa 5 ciclos limpos de navegador sobre 9 sites reais gravados (12 medições incluindo 2 subnavegações por clique e 1 revisita em cache HTTP quente) via mitmproxy em loopback modo direto (sem proxy configurado, modelo opcional de latência +100 ms/+50 ms), capturando SpeedIndex com timestamps exatos junto a PerfStats e perfis Gecko por site.
- **Como ler:** Leia de cima para baixo: higiene de inicialização (`gfx.font_loader.delay=0`, reset do Glean estritamente fora da janela de vídeo) → sessão sequencial de 12 medições compartilhando estado de navegador e conexões → replay TLS/HTTP/2 em loopback modo direto (+ modelo opcional de latência) → saídas duais de telemetria (escore principal por média geométrica + PerfStats + perfis Gecko por site) → alertas de 2% no Perfherder.
- **Insight central:** Separar rotinas do harness da janela cronometrada enquanto une rede em modo direto, escore visual por média geométrica, PerfStats e profiling por site cria um único loop de baixo ruído do alerta no CI direto à causa raiz em C++/protocolo.

```text
+----------------------------------------------------------------------------+
|  RAPTOR / BROWSERTIME JOB (5 Fresh Browser Cycles | Nightly & N-as-Release)|
|  Hygiene: gfx.font_loader.delay=0 | Glean reset OUTSIDE video window       |
|  Optional Variant: Accessibility service at startup + all cache domains    |
+-------------------------------------+--------------------------------------+
                                      |
                                      v
+----------------------------------------------------------------------------+
|  SINGLE BROWSER SESSION (12 Measurements Sharing Cache & Connection State) |
|  1.google -> 2.facebook -> 3.yahoo -> 4.amazon -> 5.bbc (+6.click subnav)  |
|  -> 7.duckduckgo (+8.click) -> 9.reddit -> 10.gdocs -> 11.wiki -> 12.gdocs |
|                                                              (WARM cache)  |
+------------------+---------------------------------------+-----------------+
                   | Direct Mode (No proxy; DNS->127.0.0.1)| Exact-timestamp
                   | Ports 80/443 -> real TLS & HTTP/2     | video frames
                   | (DNS faked, HTTP/3 off)               | (no 40ms snap)
                   v                                       v
+------------------------------------+   +-----------------------------------+
| SINGLE MITMPROXY SESSION (9 sites) |   | DUAL DIAGNOSTIC OUTPUTS           |
| + Prototype Latency (Bug 2063619): |   | 1) Inverse SpeedIndex -> GeoMean  |
|   +100ms / new connection          |   |    + experimental min-si          |
|   +50ms  / uncached HTTP response  |   | 2) PerfStats (style/reflow/GC/    |
|   (cuts CoV: 1.2->0.8% Linux,      |   |    compositing) + 1 Gecko Profile |
|              1.0->0.6% macOS)      |   |    per site (Bug 2045822)         |
+------------------------------------+   +-----------------+-----------------+
                                                           |
                                                           v
                                         +-----------------------------------+
                                         | PERFHERDER (2% Desktop Alerts on  |
                                         | overall + every sub-measurement)  |
                                         +-----------------------------------+
```

## tp6 Legado vs. nav-bench Modo Direto vs. nav-bench com Modelo de Latência

| Dimensão | tp6 Legado (Replay Isolado) | nav-bench Modo Direto (CI em Produção) | nav-bench + Modelo de Latência (Bug 2063619) |
| --- | --- | --- | --- |
| Realismo de Sessão e Estado | 32 sites desktop / 27 mobile; cada site roda em tarefa Raptor e suíte isoladas | 9 sites desktop (12 medições incl. 2 cliques + google-docs quente) em 1 sessão compartilhada; 4 sites no Android | Mesma sessão de 9 sites com estado, agora recompensando explicitamente hits de cache HTTP sobre buscas de rede |
| Caminhos de Rede e TLS | Replay via proxy tradicional por site; ramos de proxy mascaram lógica de TLS por origem | Sem proxy configurado; hostnames -> 127.0.0.1:80/443 para mitmproxy único; TLS/HTTP/2 reais (DNS simulado, HTTP/3 off) | Modo direto + atraso determinístico de +100 ms por nova conexão e +50 ms por resposta fora do cache |
| Ruído no Linux (CoV) e Alertas | 1,1%–5,0% CoV em 19 sites (wikia 2,0%, fandom 5,0%); 8 métricas/site alertando em 2% | 1,4% CoV geral no Linux (1–1,5% desktop, ~3% Android); alertas de 2% no desktop no geral + cada medição | CoV geral reduzido ainda mais em 10 jobs no Try: 1,2%→0,8% no Linux e 1,0%→0,6% no macOS |
| Visibilidade Diagnóstica | FCP, LCP, SpeedIndex por site; fragmentado em dezenas de suítes do Perfherder | Média geométrica do inverso do SpeedIndex + min-si experimental + PerfStats (estilização/reflow/GC/composição) + 1 perfil Gecko/site + variantes a11y | Mesma visibilidade rica de profiling/PerfStats reduzindo a distorção de CPU do servidor de replay em loopback |
| Principais Ressalvas Conhecidas | Mudanças de 3% somem na dispersão de sites ruidosos; sem estado compartilhado entre sites | Loopback sem latência torna conexões artificialmente gratuitas; correlação com telemetria de campo ainda não medida | Estágio de protótipo (Bug 2063619); DNS ainda simulado, HTTP/3 desligado e correlação de campo ainda por medir |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-12-07): Demonstra no fim de 2026 como governar performance de carregamento via uma fitness function composta de baixo ruído (média geométrica do nav-bench, CoV de 1–1,5% no desktop, alertas de 2% no Perfherder) apoiada por contadores internos de subsistemas (PerfStats) e perfis automatizados por site — provando que métricas de topo sozinhas perdem ganhos fora do caminho crítico como a queda de 2–8% na composição GPU.
- **[CONFIRMS] philosophy-design#designing-for-performance** (2026-12-07): Confirma a disciplina de medir antes e depois de Ousterhout com evidências de CI de navegador: eliminar distorções de medição (arredondamento de vídeo em 40 ms, reset do Glean em SQLite dentro da janela) e inspecionar perfis Gecko por site revelou mecanismos exatos (244 handshakes TLS desperdiçados, multiplexação HTTP/2 do HEv3, 490 ms em `LocalAccessible::BundleFieldsForCache`) invisíveis à intuição.
- **[UPDATES] legacy-code#working-with-feedback** (2026-12-07): Estende o design de loops de feedback de Feathers para CI automatizado de performance: reduzir ciclos (10→5), remover esperas ociosas de 30 s (~150 s economizados/job) corrigindo timers ocultos de inicialização (`gfx.font_loader.delay=0`) e modelar latência de rede elevam simultaneamente a razão sinal-ruído (CoV caindo para 0,6–0,8%) e mantêm o feedback acionável.
- **[CONFIRMS] ai-engineering#evaluation-methodology** (2026-12-07): Confirma princípios centrais de metodologia de avaliação em benchmarking de sistemas: bugs no harness podem fabricar falsas regressões de 3–23% com tempos de baixo nível estáveis, médias geométricas compostas estabilizam alertas e mesmo um escore de laboratório com 1,4% de CoV continua sendo um proxy não comprovado até ser correlacionado empiricamente com telemetria real de campo (ex.: correlação -0,8 do LoadLine do Chrome).
