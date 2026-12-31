# ART-34 · Indisponibilidade da Cloudflare em 20 de fevereiro de 2026

> Como um parâmetro de query `?pending_delete` sem valor fez uma subtarefa automatizada de limpeza BYOIP retirar 1.100 prefixos BGP (25% do BYOIP) por 6 horas e 7 minutos — e por que planos de controle precisam de schemas estritos, snapshots operacionais e circuit breakers de retirada.

- **Autor / Organização:** David Tuber and Dzevad Trumic · Cloudflare
- **Publicado em:** 2026-02-21
- **Trilha:** Confiabilidade de Sistemas
- **Fonte Original:** https://blog.cloudflare.com/cloudflare-outage-february-20-2026/
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/cloudflare-outage-feb-2026
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 15/17 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** Explica por que automatizar uma operação manual arriscada no plano de controle pode gerar uma queda global de roteamento de várias horas quando um parâmetro de query sem tipagem falha aberto (fail-open), task-runners em segundo plano escapam dos testes do fluxo de autoatendimento e bancos de configuração de clientes propagam mutações direto para roteadores de borda sem rollback por snapshot nem circuit breaker de raio de impacto.
- **Público-alvo:** SREs, engenheiros de sistemas distribuídos e planos de controle de rede, designers de APIs backend, arquitetos de plataforma e comandantes de incidente responsáveis por propagação global de configuração e rollouts seguros.
- **Argumento central:** Substituir ações manuais em produção por automação só aumenta a confiabilidade quando o plano de controle é estruturalmente seguro: APIs destrutivas precisam impor schemas estritos com falha fechada (fail-closed); workers em segundo plano precisam ser testados independentemente dos fluxos do usuário; o estado operacional da borda deve ser desacoplado do banco mutável de configuração por meio de snapshots versionados mediados por saúde; e circuit breakers automáticos de taxa e saúde devem travar exclusões descontroladas antes que derrubem um quarto de uma rede global.
- **Progressão:** O postmortem evolui do impacto aos clientes e telemetria BGP (~1.100 de 4.306 prefixos BYOIP retirados, BGP Path Hunting e quatro linhas de produto afetadas), para a arquitetura da Addressing API e o bug exato em Go `Query().Get("pending_delete") != ""` somado às lacunas de staging e testes, passando pela recuperação assimétrica entre três estados de dano (e a linha do tempo em 13 marcos UTC), até o plano de remediação Code Orange: Fail Small (padronização de schema de API, separação entre estado configurado e operacional por snapshots e circuit breakers de retirada).

### Como Explicar para Humanos

Imagine um robô de limpeza perguntando à API de um galpão: 'Me dê todas as caixas marcadas com `?pending_delete` para eu destruir.' Como o script não passou `=true`, a API leu o valor como vazio, ignorou o filtro e devolveu o estoque inteiro do galpão. Pior: não havia válvula de segurança entre o banco de estoque e as docas — por 50 minutos o robô destruiu 25% das rotas IP dos clientes e apagou as etiquetas de serviço necessárias para religá-las.

### Como Operacionalizar em LLMs

Aplique este incidente como referência canônica de segurança em planos de controle: nunca dependa de `url.Values.Get(key) != ""` para flags booleanas ou filtros em endpoints cujo padrão retorna coleções amplas — imponha validação estrita de schema e rotas dedicadas fail-closed; teste task-runners autônomos de ponta a ponta contra contratos HTTP reais em vez de mocks rasos; desacople bancos autoritativos de configuração da propagação em borda via snapshots versionados mediados por saúde; e acople circuit breakers de taxa de mudança e saúde de clientes a todo pipeline destrutivo ou de retirada de rotas.

## Princípios Centrais

- **Falhe Fechado em Parâmetros Ambíguos de Consultas Destrutivas:** Um filtro de API que seleciona objetos para exclusão nunca deve cair silenciosamente no comportamento padrão de devolver o conjunto completo quando um parâmetro vem sem valor ou malformado.
- **Teste Task-Runners Autônomos Contra Contratos Reais:** Testar a jornada humana de autoatendimento na API não valida automação em segundo plano; workers agendados que alteram dados de clientes sem entrada explícita exigem testes de integração dedicados com dados realistas.
- **Desacople o Estado Configurado do Estado Operacional na Borda:** Nunca propague escritas diretas de um banco de configuração de clientes para a infraestrutura global; gere snapshots operacionais versionados e implante-os via rollouts mediados por saúde para permitir rollback quase instantâneo.
- **Arbitre Exclusões em Alta Velocidade com Circuit Breakers:** Planos de controle devem medir continuamente a velocidade e a abrangência de mutações destrutivas (como retiradas de prefixos BGP) junto a sinais reais de saúde de clientes, acionando automaticamente um circuit breaker para congelar a propagação ao exceder limites.
- **Excluir Bindings Dependentes Multiplica o Tempo de Recuperação:** Parar um job defeituoso estanca novos danos, mas quando exclusões em cascata removem metadados dependentes (como service bindings), o autoatendimento quebra e a recuperação escala de minutos para horas de restauração de banco e frota global.

---

## 1. Impacto aos Clientes, BGP Path Hunting e Raio de Impacto Iterativo

- **Seção original:** Incident Overview & How did the outage impact customers?
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/cloudflare-outage-feb-2026#byoip-bgp-impact-and-blast-radius

> **Em linguagem simples:** Uma mudança interna defeituosa no pipeline de Bring Your Own IP (BYOIP) da Cloudflare retirou ~1.100 prefixos IP de clientes — 25% dos 4.306 prefixos BYOIP globais — em 50 minutos, prendendo o tráfego de usuários finais em timeouts de BGP Path Hunting em quatro linhas de produto e derrubando o site 1.1.1.1 com erros HTTP 403.

### Teoria Completa e Raciocínio

Em 20 de fevereiro de 2026 (citado com início às 17:48 UTC no resumo executivo, e início da propagação das retiradas de prefixos às 17:56 UTC na linha do tempo), a Cloudflare sofreu uma indisponibilidade de 6 horas e 7 minutos afetando clientes de Bring Your Own IP (BYOIP). A Cloudflare confirmou explicitamente que o incidente não foi causado, direta ou indiretamente, por ciberataque ou atividade maliciosa; ele decorreu integralmente de uma mudança interna na gestão de endereços IP integrados ao pipeline BYOIP.

A telemetria de um vizinho BGP quantifica o raio exato de impacto: de 6.500 prefixos IPv4 totais anunciados a esse peer, 4.306 eram prefixos BYOIP — e como prefixos BYOIP são anunciados a todos os peers, 4.306 representa o total global de prefixos BYOIP anunciados pela Cloudflare. Entre 17:56 e 18:46 UTC, 1.100 dos 6.500 prefixos totais (25% dos 4.306 prefixos BYOIP) foram retirados involuntariamente. Os outros 75% dos clientes BYOIP só foram poupados porque o job de limpeza aplicou mudanças iterativamente, e não instantaneamente, gerando uma queda em degraus no gráfico BGP que os engenheiros interromperam ao notar falhas em `one.one.one.one`.

Quando um prefixo some dos anúncios BGP, os clientes afetados sofrem primeiro **BGP Path Hunting**: conexões de usuários finais percorrem redes intermediárias procurando uma rota alternativa para o IP de destino, ficando em loop até a conexão sofrer timeout e falhar. Esse modo de falha persistiu em todo produto anunciado via BYOIP até que o prefixo voltasse a ser anunciado. Quatro famílias de produtos da Cloudflare foram diretamente afetadas: (1) **Core CDN e Serviços de Segurança** (tráfego não atraído para a Cloudflare, causando falhas de conexão a sites naqueles ranges), (2) **Spectrum** (apps Spectrum em BYOIP falharam ao fazer proxy), (3) **Dedicated Egress** (clientes usando Gateway Dedicated Egress ou IPs Dedicados para CDN Egress via BYOIP não conseguiam enviar tráfego de saída aos destinos) e (4) **Magic Transit** (aplicações protegidas ficaram sem anúncio na Internet, gerando timeouts e falhas de conexão).

Dois comportamentos secundários sutis tornaram o quadro ainda mais instrutivo. Primeiro, visitantes de `one.one.one.one` — o site do resolvedor DNS recursivo da Cloudflare — receberam erros HTTP `403` com a mensagem `"Edge IP Restricted"`, enquanto a resolução DNS real do Public Resolver `1.1.1.1` (incluindo DNS over HTTPS) não foi afetada. Segundo, mesmo depois que engenheiros começaram a reanunciar prefixos de clientes mais afetados, esses clientes ainda sofreram latência elevada e falhas porque suas configurações de endereçamento haviam sido removidas dos servidores de borda pelo bug de software e precisaram ser propagadas novamente.

### Princípio e Regra

- **Trate Alcançabilidade de Rotas e Estado na Borda como Superfícies de Falha Acopladas:** Instrumente simultaneamente a contagem externa de anúncios BGP e a saúde dos bindings na borda para que retiradas silenciosas de rotas e divergências de estado pós-reanúncio disparem alertas imediatos. *(Reanunciar um prefixo BGP volta a atrair tráfego para a borda, mas se os servidores de borda perderam a configuração de endereçamento/serviço, o reanúncio apenas converte timeouts de BGP em erros e picos de latência na borda.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Data do incidente: 20 de fevereiro de 2026 (resumo cita 17:48 UTC; linha do tempo cita deploy às 17:46 UTC e início das retiradas às 17:56 UTC); duração total de 6 horas e 7 minutos; não causado direta ou indiretamente por ciberataque ou atividade maliciosa.
- Gráfico do peer BGP (`# of Prefixes Advertised (IPv4)`): 6.500 prefixos totais anunciados ao peer, dos quais 4.306 são prefixos BYOIP (todos os prefixos BYOIP anunciados globalmente); 1.100 retirados entre 17:56 e 18:46 UTC (25% dos prefixos BYOIP).
- O impacto não atingiu todos os clientes BYOIP porque as mudanças foram aplicadas iterativamente e não instantaneamente; a detecção ocorreu via impacto em `one.one.one.one`.
- Prefixos afetados geraram BGP Path Hunting (conexões percorrendo redes até timeout/falha); o site `one.one.one.one` retornou HTTP 403 `"Edge IP Restricted"`, enquanto a resolução DNS pública 1.1.1.1 (incluindo DNS over HTTPS) não foi afetada.
- Quatro serviços impactados: Core CDN e Serviços de Segurança, Spectrum, Dedicated Egress (Gateway Dedicated Egress e IPs Dedicados para CDN Egress) e Magic Transit; clientes cujas configurações na borda foram removidas continuaram vendo latência/falhas mesmo após o reanúncio até o estado ser repropagado à borda.

**O que inferimos para engenharia:**
- Detectar uma retirada de 25% do BYOIP principalmente por meio de erros 403 em um site (`one.one.one.one`) 17 minutos após o início das retiradas (17:56 -> 18:13 UTC) evidencia uma lacuna clássica de observabilidade: alarmes de delta no plano de controle BGP devem acionar em segundos diante de uma curva anômala de retiradas, bem antes de sintomas HTTP aparecerem.
- A execução iterativa em lotes funcionou como um redutor acidental de velocidade que salvou 75% dos prefixos BYOIP — transformar um loop lento acidental em um rollout explícito com limite de taxa e aborto automático torna essa proteção intencional em vez de sorte.

*A regra de alerta de duplo sinal (BGP + bindings na borda) abaixo é uma criação original ilustrando como detectar imediatamente inclinações anômalas de retirada e defasagem de estado na borda.*

### Exemplo Prático (Exemplo Criado para Ensino): Alerta de Duplo Sinal: Taxa de Retirada BGP e Paridade de Bindings na Borda

- **Cenário:** Uma rede de borda global anuncia ~4.300 prefixos BYOIP de clientes e precisa acionar alertas automáticos em até 60 segundos diante de uma retirada em lote involuntária, além de evitar reatração de tráfego antes de a borda possuir a configuração.
- **Implementação:** Monitore o delta de 5 minutos de prefixos BYOIP anunciados em peers BGP de referência junto à proporção de prefixos anunciados com service bindings ativos na borda; bloqueie o reanúncio até a convergência na borda atingir >=99,5%.

```text
# Prometheus / Control-Plane Guardrail Rules
- alert: AbnormalBYOIPPrefixWithdrawalRate
  expr: (bgp_advertised_byoip_prefixes offset 5m - bgp_advertised_byoip_prefixes) > 25
        or (bgp_advertised_byoip_prefixes / bgp_advertised_byoip_prefixes offset 15m) < 0.98
  for: 30s
  labels: { severity: page, domain: addressing-control-plane }

- alert: AdvertisedPrefixMissingEdgeBinding
  expr: count(bgp_prefix_advertised == 1 unless on(prefix) edge_service_binding_present == 1) > 0
  for: 1m
  labels: { severity: page, symptom: edge-ip-restricted-or-blackhole }
```

- **Resultado:** Aciona o time responsável em 30–60 segundos após o início de uma onda involuntária de retiradas em vez de esperar 17–25 minutos por sintomas HTTP 403, e evita reanunciar BGP prematuramente para nós de borda sem configuração.

### Como Aplicar Passo a Passo

1. Separe a telemetria de roteamento do plano de controle (contagem de prefixos anunciados por classe, como BYOIP) dos totais agregados para que uma queda de 25% em um subconjunto crítico não fique diluída no volume geral.
2. Distinga claramente sintomas de site/plano de controle (ex.: HTTP 403 em `one.one.one.one`) da saúde do plano de dados (ex.: resolução DNS/DoH do `1.1.1.1`) em dashboards e comunicados de incidente.
3. Verifique a convergência da configuração na borda antes de reanunciar rotas retiradas para que o tráfego que retorna não bata em servidores de borda sem configuração.
4. Mantenha um inventário de todas as famílias de produtos que compartilham o mesmo substrato de IP/roteamento (CDN, proxy, egress, trânsito L3) para dimensionar imediatamente o raio de impacto.

- **Onde usar:** Redes anycast, CDNs, planos de controle de balanceamento em nuvem e infraestruturas multiproduto que compartilham um único substrato de endereçamento IP/BGP.
- **Quando evitar:** Serviços pequenos de único locatário que não gerenciam anúncios BGP nem bindings dinâmicos na borda (embora a ideia de paridade entre configuração e roteamento ainda valha para alvos de load balancer).
- **Verificação:** Simule uma retirada sintética de 2% de prefixos de teste em um peer BGP canário e confirme que o alerta de taxa de retirada dispara em <60 segundos e sinaliza bindings ausentes na borda antes do reanúncio.

### Trade-Offs

- **Reanunciar prefixos BGP imediatamente vs. aguardar convergência completa da configuração na borda?** Reanunciar de imediato encerra os timeouts de BGP Path Hunting para prefixos cujos bindings sobreviveram, mas para prefixos sem estado na borda atrai tráfego para nós desconfigurados, gerando erros e picos de latência até a propagação concluir.
- **Alertar em pequenos deltas de retirada BGP vs. evitar ruído com churn legítimo de clientes?** Limiares rígidos pegam automação descontrolada em menos de um minuto (salvando centenas de prefixos), enquanto janelas calibradas pela linha de base (ex.: retiradas em 5m acima do p99 histórico) evitam falsos alarmes em manutenções normais.

### Erros Comuns e Anti-Padrões

- Depender de sintomas web secundários (HTTP 403 em `one.one.one.one`) como detector primário de retiradas BGP no plano de controle.
- Tratar o reanúncio de rotas BGP como equivalente à recuperação total do serviço quando os service bindings na borda também foram removidos.

### Conexões no Cérebro

- **[confirms] fundamentos-arq** (analyzing-architecture-risk): Ilustra na prática a matriz de risco de FSA2: um único substrato compartilhado (endereçamento BYOIP) cria raio de impacto correlacionado entre CDN, Spectrum, Dedicated Egress e Magic Transit.

---

## 2. A Addressing API, o Bug Fail-Open `?pending_delete` em Go e as Lacunas de Teste

- **Seção original:** Cloudflare’s Addressing API, How did the incident occur? & Why did Cloudflare not catch the bug in our staging environment or testing?
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/cloudflare-outage-feb-2026#addressing-api-query-bug-and-testing-gap

> **Em linguagem simples:** Como a Addressing API propagava mutações do banco direto para a borda global, uma pequena divergência de query string em Go — o cliente enviando `?pending_delete` sem valor enquanto o servidor checava `req.URL.Query().Get("pending_delete") != ""` — fez uma nova subtarefa de limpeza receber TODOS os prefixos BYOIP e excluí-los sistematicamente, escapando de testes focados apenas na jornada de autoatendimento do cliente.

### Teoria Completa e Raciocínio

A **Addressing API** da Cloudflare atua como o conjunto de dados autoritativo de endereços IP presentes na rede. De forma crítica, qualquer alteração nesse banco reflete-se imediatamente em escala global: clientes interagem com APIs públicas que gravam em bancos de dados, disparando fluxos operacionais que propagam mudanças diretamente à borda. O ciclo de vida para anunciar e configurar IPs BYOIP segue quatro etapas: (1) clientes sinalizam anúncio ou retirada via Addressing API ou BGP Control; (2) a Addressing API instrui as máquinas a alterar os anúncios de prefixo; (3) o BGP é atualizado nos roteadores assim que máquinas suficientes recebem a notificação; e (4) clientes associam produtos Cloudflare a esses ranges por meio de **service bindings**.

Embora a maioria das operações de anúncio e retirada já fosse automatizada, remover prefixos do serviço BYOIP ainda era um pedido rotineiro feito manualmente — um risco operacional pela proximidade direta com Produção. Dentro da iniciativa *Code Orange: Fail Small*, engenheiros buscaram substituir esse processo manual por uma subtarefa periódica automatizada (task-runner em segundo plano) para consultar prefixos marcados para remoção e excluí-los junto com sua lista potencialmente grande de objetos dependentes.

O bug fatal estava em uma divergência de duas linhas no contrato de query HTTP em Go. A subtarefa de limpeza executou `resp, err := d.doRequest(ctx, http.MethodGet, `/v1/prefixes?pending_delete`, nil)` — passando `pending_delete` sem valor. No servidor, a Addressing API checava `if v := req.URL.Query().Get("pending_delete"); v != ""` para decidir se buscava objetos pendentes na tabela `ip_prefixes_deleted` via `c.RO().IPPrefixes().FetchPrefixesPendingDeletion(ctx)`. No pacote `net/url` do Go, `Query().Get("pending_delete")` retorna string vazia (`""`) tanto quando a chave está ausente quanto quando existe sem valor (`?pending_delete`). Assim, o `if` falhou, ignorou a tabela `ip_prefixes_deleted` e caiu no comportamento padrão de devolver **todos os prefixos BYOIP**. A subtarefa interpretou todos os prefixos retornados como enfileirados para exclusão e passou a apagar sistematicamente todos os prefixos BYOIP e todos os seus objetos dependentes (incluindo service bindings) até um engenheiro identificá-la e desligá-la.

Igualmente revelador é o motivo pelo qual o bug sobreviveu 15 dias na base de código (merge em 5 de fevereiro às 21:53 UTC, deploy em 20 de fevereiro às 17:46 UTC) sem ser pego em staging ou CI. Primeiro, embora o ambiente de staging tente espelhar produção ao máximo, tanto os dados de staging quanto os **mocks** usados para simular a execução foram insuficientes para expor a exclusão em massa. Segundo, testes e revisão de código concentraram-se na **jornada de autoatendimento da API BYOIP** — validando exatamente o fluxo de um cliente —, mas não cobriram o cenário em que o serviço **task-runner** altera dados de usuários de forma autônoma sem entrada explícita.

### Princípio e Regra

- **Nunca Sobrecarregue um Endpoint Amplo de Leitura como Fila Destrutiva:** Isole consultas que selecionam itens para exclusão em endpoints dedicados com validação estrita de schema (ou parsing booleano explícito que rejeite valores vazios/inválidos com HTTP 400) em vez de sobrecarregar um endpoint que lista tudo com uma flag de query opcional em string. *(Quando o fallback de um filtro que falha é 'devolva todos os registros de produção' e o loop do chamador é 'apague tudo o que retornar', qualquer divergência de parsing transforma um erro banal de sintaxe em destruição total de dados.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- A Addressing API é o conjunto de dados autoritativo de endereços na rede Cloudflare; qualquer mudança reflete-se imediatamente no mundo todo via fluxos operacionais disparados pelo banco.
- Ciclo em 4 etapas: (1) cliente sinaliza anúncio/retirada via Addressing API ou BGP Control; (2) Addressing API instrui máquinas a atualizar anúncios; (3) BGP atualiza nos roteadores quando máquinas suficientes recebem a notificação; (4) clientes atribuem produtos via service bindings.
- Query exata do cliente Go: `resp, err := d.doRequest(ctx, http.MethodGet, `/v1/prefixes?pending_delete`, nil)`.
- Checagem exata do servidor Go: `if v := req.URL.Query().Get("pending_delete"); v != ""` chamando `c.RO().IPPrefixes().FetchPrefixesPendingDeletion(ctx)` na tabela `ip_prefixes_deleted`; a string vazia retornada fez o servidor interpretar o pedido como todos os prefixos BYOIP, levando a subtarefa a apagar sistematicamente prefixos e objetos dependentes incluindo service bindings.
- Escapou de staging/testes porque dados de staging e mocks eram insuficientes, e testes/revisão cobriram a jornada de autoatendimento BYOIP em vez do serviço task-runner alterando dados de usuários de forma autônoma sem entrada explícita.

**O que inferimos para engenharia:**
- Fazer mock do cliente HTTP em testes unitários esconde bugs de serialização de URL (`?pending_delete` vs `?pending_delete=true`); apenas testes de contrato contra o router/handler HTTP real (`httptest.Server`) com prefixos ativos E pendentes de exclusão presentes provam que o filtro exclui registros ativos.
- Uma invariante defensiva secundária no próprio worker de limpeza — verificar se cada objeto retornado possui explicitamente `status == "pending_delete"` ou `deleted_at != nil` antes de disparar exclusões — teria impedido o incidente mesmo com o bug no servidor.

*O handler Go fail-closed, a guarda defensiva no worker e o teste de contrato `httptest` abaixo são criações originais mostrando como eliminar exatamente a classe de falha `Query().Get` da Cloudflare.*

### Exemplo Prático (Exemplo Criado para Ensino): Parsing Fail-Closed em Go, Pré-condição no Worker e Teste de Contrato em Nível HTTP

- **Cenário:** Você mantém uma API de plano de controle em Go (`GET /v1/prefixes`) e um task-runner agendado que remove prefixos na fila de exclusão sem arriscar ranges ativos de clientes.
- **Implementação:** 1) Prefira um endpoint dedicado (`GET /v1/prefixes/pending-delete`). 2) Se um parâmetro de query precisar existir, cheque `q.Has("pending_delete")` e faça parse estrito via `strconv.ParseBool`, rejeitando valores vazios/inválidos com `400 Bad Request`. 3) Valide `p.PendingDeleteAt != nil` no worker antes de excluir e teste registros ativos + pendentes sobre um `httptest.Server` real.

```text
// Server handler: fail closed when key exists with empty/invalid value
q := req.URL.Query()
if q.Has("pending_delete") {
    pending, err := strconv.ParseBool(q.Get("pending_delete"))
    if err != nil { // rejects "" from ?pending_delete with HTTP 400!
        api.RenderError(ctx, w, ErrInvalidQueryParam)
        return
    }
    if pending {
        prefixes, err := c.RO().IPPrefixes().FetchPrefixesPendingDeletion(ctx)
        // ... render only ip_prefixes_deleted rows
        return
    }
}

// Cleanup worker: defense-in-depth invariant before ANY delete
for _, p := range prefixes {
    if p.PendingDeleteAt == nil {
        return fmt.Errorf("refusing to delete active prefix %s", p.CIDR)
    }
}
```

- **Resultado:** Um `?pending_delete` sem valor falha imediatamente com HTTP 400 em vez de devolver silenciosamente todos os 4.306 prefixos BYOIP ativos, e mesmo uma resposta quebrada do servidor não engana o worker para apagar prefixos ativos.

### Como Aplicar Passo a Passo

1. Audite cada checagem `req.URL.Query().Get(...)` em Go (e buscas equivalentes em outras linguagens) usadas em flags booleanas/filtros onde uma string vazia ativa um fallback amplo.
2. Mova buscas de filas destrutivas para rotas dedicadas (ex.: `/v1/prefixes/pending-delete`) ou imponha validação estrita de schema retornando HTTP 400 em parâmetros vazios ou malformados.
3. Exija que todo worker de limpeza verifique um campo explícito de elegibilidade para exclusão em cada objeto retornado antes de disparar qualquer chamada de delete ou retirada.
4. Adicione testes de integração em nível HTTP (`httptest`) para task-runners populados simultaneamente com objetos ativos (que DEVEM sobreviver) e objetos pendentes de exclusão (que DEVEM ser removidos).

- **Onde usar:** Todas as APIs backend consumidas por sweepers em segundo plano, garbage collectors, jobs de retenção/limpeza e planos de controle de infraestrutura.
- **Quando evitar:** Endpoints públicos somente leitura de busca/listagem onde cair em uma página sem filtro não tem impacto de mutação (embora validação estrita ainda seja boa prática).
- **Verificação:** Envie `GET /v1/prefixes?pending_delete` (sem valor) e `GET /v1/prefixes?pending_delete=invalid` ao handler real no CI e valide HTTP 400; execute o worker contra um fixture com 10 prefixos ativos e 2 pendentes e confirme que todos os 10 ativos permanecem intactos.

### Trade-Offs

- **Endpoint dedicado `/pending-delete` vs. filtro de query em `/v1/prefixes`?** Um endpoint dedicado aumenta levemente a superfície da API, mas torna estruturalmente impossível que um parâmetro malformado caia no comportamento de 'devolver todos os prefixos ativos'.
- **Testes unitários rápidos com cliente mockado vs. testes de integração mais lentos contra o router real para workers?** Clientes mockados rodam em milissegundos, mas cegam o time para a codificação exata de URL e semântica de parsing entre cliente e servidor; testes de contrato no router real acrescentam latência modesta no CI e capturam classes inteiras de bugs de fronteira.

### Erros Comuns e Anti-Padrões

- Usar `req.URL.Query().Get("flag") != ""` em Go para detectar a presença de um parâmetro booleano de query.
- Assumir que testes verdes na jornada interativa de autoatendimento do cliente garantem segurança para task-runners autônomos em segundo plano.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (contracts): Confirma o Cap. 13 de SAHP sobre contratos estritos vs. frouxos: query strings frouxas sem tipagem entre serviços internos ocultam divergências destrutivas que contratos estritos barrariam na hora.
- **[confirms] pragmatic-programmer** (pragmatic-paranoia): Confirma Design por Contrato e 'Falhe Cedo': nem o servidor da API nem o worker de limpeza validaram pré-condições sobre entradas destrutivas.

---

## 3. Estados Assimétricos de Dano, Exclusões em Cascata e a Cauda de 6 Horas de Recuperação

- **Seção original:** Why was recovery not immediate? & Incident Timeline
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/cloudflare-outage-feb-2026#asymmetric-damage-and-recovery-bottlenecks

> **Em linguagem simples:** Mesmo com os engenheiros encerrando a subtarefa defeituosa 50 minutos após o início das retiradas, restaurar o serviço levou mais de 4 horas adicionais porque a limpeza deixou os prefixos em três estados distintos de dano — e para ~300 prefixos cujos service bindings foram totalmente apagados, clientes não conseguiam se autorrecuperar e a Cloudflare precisou rodar recuperação de banco mais um rollout global de configuração na borda.

### Teoria Completa e Raciocínio

Uma lição marcante da linha do tempo de 20 de fevereiro de 2026 é a enorme assimetria entre o tempo de destruição ativa (50 minutos) e o tempo de recuperação (mais de 4 horas e 17 minutos depois, totalizando 6 horas e 7 minutos). O subprocesso quebrado recebeu merge em `2026-02-05 21:53 UTC`, foi implantado em `2026-02-20 17:46 UTC` e começou a executar e retirar prefixos às `17:56 UTC`. A Cloudflare atuou sobre falhas em `one.one.one.one` às `18:13 UTC`, declarou incidente interno às `18:18 UTC`, acionou o time da Addressing API às `18:21 UTC` e encerrou/desabilitou o subprocesso às `18:46 UTC`.

A recuperação não foi imediata por dois motivos estruturais: (1) o sistema planejado no *Code Orange: Fail Small* para implantar e reverter rapidamente snapshots de estado operacional **ainda não estava em Produção**, e (2) como a subtarefa iterativa foi interrompida no meio do caminho enquanto apagava prefixos e seus objetos dependentes, os prefixos BYOIP afetados ficaram presos em **três estados distintos de dano**, cada qual exigindo uma trilha de mitigação diferente.

No **Estado 1 (apenas retirado)** — maioria dos clientes afetados — somente o anúncio BGP foi retirado enquanto os service bindings permaneceram intactos. Esses clientes puderam se autorrecuperar no painel da Cloudflare a partir de `19:19 UTC` religando o anúncio, e a reversão em lote da Cloudflare por volta de `20:20 UTC` (marcada às `20:30 UTC` na tabela de linha do tempo) restaurou cerca de `800` prefixos retirados que ainda mantinham seus service bindings. No **Estado 2 (retirado + parte dos bindings removidos)**, clientes ficaram em recuperação parcial, conseguindo religar alguns prefixos pelo painel e outros não.

No **Estado 3 (retirado + TODOS os service bindings removidos)** — afetando cerca de `300` prefixos — o autoatendimento no painel tornou-se impossível porque não restava nenhum produto (Magic Transit, Spectrum ou CDN) vinculado a esses ranges. Engenheiros dividiram frentes às `19:11 UTC`, iniciaram métodos de recuperação de banco para prefixos removidos às `19:44 UTC`, iniciaram um **rollout global de configuração de máquinas** às `21:08 UTC` para reaplicar os service bindings em cada máquina da borda da Cloudflare e concluíram a implantação às `23:03 UTC`, encerrando o impacto.

### Princípio e Regra

- **Trate Exclusão em Cascata de Metadados como Soft-Delete até Verificação:** Evite hard-delete síncrono de bindings dependentes dentro de varreduras automáticas de limpeza; marque recursos primeiro como tombstones de soft-delete para que o rollback seja uma reversão de metadados em vez de horas de restauração de banco e repropagação global. *(Exclusões multi-etapa interrompidas no meio deixam frotas distribuídas em estados parciais heterogêneos nos quais controles de autoatendimento quebram e o tempo de recuperação escala com o fan-out global da frota.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O sistema de rollback por snapshot de estado operacional mediado por saúde (parte do Code Orange: Fail Small) ainda não estava em Produção.
- Três estados de impacto: (1) apenas retirado -> clientes podiam religar o anúncio no painel (e a Cloudflare reverteu ~800 por volta de 20:20 UTC / marco 20:30); (2) retirado + alguns bindings removidos -> recuperação parcial no painel; (3) retirado + todos os service bindings removidos (~300 prefixos) -> toggle no painel impossível sem serviço (Magic Transit, Spectrum, CDN) vinculado, exigindo recuperação de banco + rollout global de configuração em cada máquina de borda.
- Linha do tempo exata em 13 marcos UTC: 2026-02-05 21:53 merge; 2026-02-20 17:46 deploy; 17:56 início do impacto; 18:13 engajamento em one.one.one.one; 18:18 incidente interno declarado; 18:21 time Addressing API acionado; 18:46 subprocesso encerrado e desabilitado; 19:11 início da mitigação (trilhas paralelas); 19:19 clientes reanunciam via painel (IMPACT DOWNGRADE); 19:44 recuperação de banco para prefixos removidos; 20:30 release restaura prefixos retirados com bindings (IMPACT DOWNGRADE); 21:08 início do rollout global de configuração (IMPACT DOWNGRADE); 23:03 conclusão do rollout (IMPACT ENDS).

**O que inferimos para engenharia:**
- Dividir os engenheiros em duas frentes paralelas às 19:11 UTC (caminho rápido para 800 prefixos apenas retirados vs. recuperação de banco + rollout global na borda para ~300 prefixos sem bindings) reduziu o dano aos clientes cedo em vez de travar todos atrás do caminho mais lento.
- Note a nuance de 10 minutos entre a prosa (`por volta de 20:20 UTC, restaurando 800 prefixos`) e o marco da tabela (`20:30 Início do processo final de mitigação — engenheiros concluem release restaurando prefixos retirados com bindings`): o gráfico BGP confirma visualmente o salto vertical logo após 20:20 UTC estabilizando até 20:30 UTC.

*O padrão de limpeza em duas fases com tombstone e o playbook de triagem estratificada abaixo são criações originais derivadas dos três estados de dano da Cloudflare.*

### Exemplo Prático (Exemplo Criado para Ensino): Quarentena Soft-Delete em Duas Fases Antes de Hard-Delete de Bindings Dependentes

- **Cenário:** Um worker automatizado remove prefixos IP expirados de clientes e seus bindings de produto, precisando garantir rollback em <5 minutos se um bug disparar remoções indevidas.
- **Implementação:** Divida a exclusão em Fase 1 (colocar bindings em quarentena/tombstone com `quarantined_at = now()`, mantendo todas as linhas recuperáveis por uma única reversão) e Fase 2 (expurgo definitivo apenas após janela de resfriamento de 24–72h sem alertas de anomalia).

```text
-- Phase 1 (Automated Cleanup Sub-task): Reversible Quarantine
UPDATE service_bindings
SET state = 'quarantined', quarantined_at = NOW(), job_run_id = $1
WHERE prefix_id = ANY($2) AND state = 'active';

-- Emergency Instant Rollback (Replaces 4-hour DB restore + manual rebinding)
UPDATE service_bindings
SET state = 'active', quarantined_at = NULL
WHERE job_run_id = $1 AND state = 'quarantined';

-- Phase 2 (Delayed GC): Purge ONLY after 72h cooling window + human/SLO clear
DELETE FROM service_bindings
WHERE state = 'quarantined' AND quarantined_at < NOW() - INTERVAL '72 hours';
```

- **Resultado:** Uma execução defeituosa de limpeza pode ser revertida integralmente por `job_run_id` em segundos sem restaurar backups de banco nem reconstruir manualmente service bindings apagados na borda.

### Como Aplicar Passo a Passo

1. Marque toda mutação automatizada do plano de controle com um `job_run_id` determinístico para que respondedores consultem e revertam exatamente o conjunto afetado.
2. Substitua hard-deletes síncronos em cascata em workers por quarentena em duas fases (soft-delete + garbage collection atrasado após janela de resfriamento de vários dias).
3. Durante quedas com estados heterogêneos, estratifique clientes afetados por gravidade do dano e execute em paralelo trilhas rápidas (reversão em lote / autoatendimento) e lentas (recuperação de banco / rollout global).
4. Meça e ensaie a duração real de um rollout global de configuração na borda (aqui, 21:08 -> 23:03 UTC = quase 2 horas) para que os orçamentos de MTTR reflitam o pior caso de propagação.

- **Onde usar:** Planos de controle com objetos dependentes em cascata (IPs -> service bindings, locatários -> regras de firewall, contas -> zonas DNS) e frotas de borda distribuídas globalmente.
- **Quando evitar:** Entradas estritamente efêmeras de cache ou apagamento criptográfico imediato exigido por lei onde janelas de retenção são proibidas (ainda assim, isole o apagamento atrás de tokens explícitos confirmados pelo usuário).
- **Verificação:** Execute um exercício de caos matando um worker de limpeza no meio da exclusão de 100 recursos de teste com bindings dependentes e confirme que a restauração completa ocorre em menos de 5 minutos sem restaurar backup do banco.

### Trade-Offs

- **Quarentena soft-delete em duas fases vs. hard-delete imediato em cascata?** Soft-delete acrescenta estado ao schema (`quarantined_at`) e exige filtrar linhas em quarentena nas consultas, mas transforma incidentes catastróficos de 4 horas de restauração de banco em rollbacks instantâneos por `job_run_id`.
- **Publicar orientação de autoatendimento no painel cedo (19:19 UTC) vs. esperar uma única correção central?** O autoatendimento permite que clientes no Estado 1 se recuperem imediatamente sem esperar uma hora pela reversão em lote, embora gere frustração parcial em clientes nos Estados 2 e 3 cujos bindings ausentes impedem o toggle de funcionar.

### Erros Comuns e Anti-Padrões

- Assumir que 'matar o worker defeituoso' equivale a 'incidente mitigado' quando exclusões em cascata já alteraram configurações vivas na borda.
- Executar hard-delete de recursos pai e todos os bindings dependentes em uma varredura irreversível sem janela de resfriamento nem trilha de `job_run_id`.

### Conexões no Cérebro

- **[confirms] arch-hard-parts** (managing-distributed-workflows): Demonstra por que mutações distribuídas multi-etapa interrompidas deixam estados parciais de falha que exigem ações compensatórias em vez de simples encerramento de processo.

---

## 4. Code Orange: Fail Small e Separação entre Estado Configurado e Snapshots Operacionais

- **Seção original:** How does this incident relate to Code Orange: Fail Small? & Better separation between operational and configured state
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/cloudflare-outage-feb-2026#code-orange-fail-small-and-state-separation

> **Em linguagem simples:** A queda aconteceu justamente enquanto a Cloudflare executava seu programa de confiabilidade (Code Orange: Fail Small) para automatizar processos manuais — expondo por que bancos de configuração voltados ao cliente precisam ser desacoplados da operação viva na borda por meio de snapshots versionados mediados por saúde com rollback quase instantâneo.

### Teoria Completa e Raciocínio

A Cloudflare expõe com franqueza a ironia do incidente dentro de sua iniciativa corporativa de resiliência, **Code Orange: Fail Small**, estruturada em três frentes claras: **(1) Rollouts Controlados de Configuração** — exigir rollouts graduais e mediados por saúde para qualquer mudança de configuração propagada à rede, no mesmo rigor já aplicado a releases de binários; **(2) Break-Glass e Remoção de Dependências Circulares** — reformular procedimentos internos de emergência e eliminar dependências circulares para que Cloudflare e clientes consigam agir rápido e acessar todos os sistemas durante um incidente; e **(3) Modos de Falha Bem Definidos** — revisar, melhorar e testar modos de falha em todos os sistemas de tráfego para garantir comportamento previsível mesmo sob estados de erro inesperados.

A automação defeituosa de limpeza BYOIP fazia parte justamente da **Frente 1**, buscando eliminar ações manuais arriscadas próximas a Produção. Trabalhos paralelos para adicionar mediação em estágios e checagens mais fortes de correção na Addressing API já estavam em andamento, mas ainda não haviam chegado a Produção — deixando a nova automação rodar sobre um caminho legado de propagação direta. Embora a queda não tenha sido global, a Cloudflare considerou o raio de impacto inaceitavelmente grande e reforçou a prioridade de tornar toda mudança de rede o mais gradual possível.

A remediação arquitetural central (alinhada às **Frentes 1 e 2**) é **separar o estado configurado do estado operacional**. Na arquitetura do dia do incidente, mudanças de clientes eram gravadas em um banco autoritativo que era o *mesmo banco* usado pelas ações operacionais vivas na borda. Quando um bug corrompeu esse banco, os engenheiros não puderam simplesmente apontar a borda para uma versão anterior; precisaram executar recuperações manuais lentas a partir de snapshots de banco de dados em vez de conciliar estado desejado e estado real.

Na arquitetura redesenhada, a Cloudflare introduz camadas explícitas entre a configuração do cliente e Produção: o plano de controle gera **snapshots** dos dados lidos do banco de configuração e implanta esses snapshots operacionais na borda pelo mesmo **pipeline de deploy mediado por saúde** usado em outras entregas de Produção, parando automaticamente o rollout se métricas de saúde degradarem. Se o banco entrar em estado ruim novamente, a Cloudflare consegue reverter quase instantaneamente um cliente individual — ou todos — para o último snapshot operacional bom. A Cloudflare explicita o **trade-off deliberado de disponibilidade sobre mutabilidade**: fixar a borda em um snapshot bom durante um incidente bloqueia temporariamente atualizações diretas de clientes via API, em troca de manter o tráfego ao vivo funcionando enquanto o banco é reparado.

### Princípio e Regra

- **Trate Configuração Como Artefato Compilado: Gere Snapshot, Faça Staging e Trave em Falha:** Insira uma fronteira de snapshots operacionais imutáveis e versionados entre o banco mutável do plano de controle e o plano de dados global, implantando snapshots em anéis protegidos por saúde para que o rollback nunca dependa de consertar o banco ao vivo. *(Congelar escritas no plano de controle enquanto se serve tráfego a partir de um snapshot bom conhecido é ordens de grandeza mais seguro para os clientes do que deixar corrupção no banco derrubar imediatamente o roteamento em produção.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Code Orange: Fail Small tem três frentes: (1) rollouts controlados para qualquer mudança de configuração de rede assim como releases de binários; (2) melhores procedimentos internos de 'break glass' e remoção de dependências circulares; (3) revisão, melhoria e teste dos modos de falha de todos os sistemas de tráfego para comportamento bem definido em estados de erro inesperados.
- A mudança pertencia à Frente 1 (mover ações manuais arriscadas para atualizações automatizadas seguras); melhorias paralelas de mediação em estágios e checagens de correção na Addressing API estavam em andamento, mas ainda não implantadas.
- Falha atual: mudanças de configuração de clientes persistem no mesmo banco autoritativo usado para ações operacionais, forçando rollbacks manuais por snapshot de banco em vez de conciliar estado desejado vs. real.
- Remediação: gerar snapshots dos dados lidos do banco e implantar snapshots operacionais via rollouts mediados por saúde (parando automaticamente em anomalias), permitindo reversão quase instantânea para clientes individuais ou todos; aceita explicitamente bloquear temporariamente atualizações diretas via API durante um incidente para manter o tráfego servindo enquanto conserta o banco (Frentes 1 e 2).

**O que inferimos para engenharia:**
- Automatizar um processo manual *antes* que os trilhos de segurança (rollout em estágios por snapshot + gates de correção) estejam em produção na verdade aumenta a velocidade máxima de destruição — a automação remove a velocidade humana como limitador natural. Trilhos de segurança precisam entrar em produção *antes* de jobs automáticos de mutação, nunca em paralelo atrás deles.
- Esse padrão espelha o princípio de 'estabilidade estática' (static stability): o plano de dados precisa continuar operando normalmente com estado em cache/snapshot mesmo quando o plano de controle está congelado ou em reparo de emergência.

*O blueprint de compilador de snapshots e promoção em anéis abaixo é uma criação original ilustrando como desacoplar um banco mutável de configuração dos deploys na borda com rollback instantâneo por ponteiro.*

### Exemplo Prático (Exemplo Criado para Ensino): Pipeline de Snapshots Operacionais Versionados com Promoção em Anéis Mediada por Saúde

- **Cenário:** Um plano de controle de roteamento global hoje transmite cada escrita do banco de clientes direto para 300+ PoPs e precisa adotar a separação entre estado configurado e snapshots operacionais da Cloudflare.
- **Implementação:** Compile snapshots imutáveis e versionados a partir do banco a cada N segundos, valide invariantes de diff antes de publicar, promova nos anéis Canário -> 5% -> 25% -> 100% condicionados a métricas de saúde e forneça um override break-glass `pin_snapshot(version)` que congela escritas enquanto serve tráfego.

```text
Config DB (Mutable Desired State)
   │  [Every 30s: Snapshot Compiler]
   ▼
Immutable Snapshot v4821 (JSON/Protobuf + SHA256 + Diff Summary)
   │  [Pre-flight Diff Gate: withdrawals <= max_delta? bindings intact?]
   ▼
Health-Mediated Rollout Controller
   ├── Ring 0 (Canary PoPs, 1%)   ──▶ Check 4xx/5xx, BGP peers, customer health
   ├── Ring 1 (Regional, 10%)     ──▶ Auto-halt if metric breach
   └── Ring 2 (Global Fleet 100%) ──▶ Update active_operational_version

Break-Glass Rollback (MTTR < 60s):
  $ ctl-plane snapshot pin --version v4820 --freeze-customer-writes=true
  -> Edge serves v4820 cleanly; customer API returns 503 Maintenance during DB repair.
```

- **Resultado:** Mutações ruins no banco são barradas no Anel 0 ou revertidas globalmente em menos de um minuto movendo um único ponteiro de snapshot imutável, eliminando quedas de horas por restauração de banco.

### Como Aplicar Passo a Passo

1. Sequencie o trabalho de confiabilidade com rigor: coloque em produção rollouts em estágios por snapshot e gates de segurança *antes* de ativar workers automatizados de limpeza ou mutação em lote sobre o plano de controle.
2. Introduza um artefato de snapshot imutável e versionado entre o banco de configuração voltado ao cliente e os consumidores na borda/runtime.
3. Implante snapshots de configuração pelo mesmo pipeline canário/anéis mediado por saúde usado para deploys de binários.
4. Construa e teste um comando break-glass para 'fixar último snapshot bom' (sem dependências circulares no banco ou plano de autenticação quebrado) trocando indisponibilidade temporária de escrita por disponibilidade contínua do plano de dados.

- **Onde usar:** Qualquer plano de controle distribuído globalmente (DNS, CDN, BGP, regras de WAF, feature flags, API gateways, service meshes) onde configuração ruim pode derrubar instantaneamente o tráfego de produção.
- **Quando evitar:** Ledgers financeiros ou sistemas transacionais de consistência forte onde leituras de snapshot defasado violam invariantes de correção (diferente de roteamento/configuração de borda, onde um estado bom ligeiramente antigo é muito melhor que uma queda).
- **Verificação:** Injete uma linha de configuração corrompida em staging, confirme que o pipeline mediado por saúde trava antes do Anel 1 e execute o pin de snapshot break-glass verificando que escritas via API retornam manutenção limpa enquanto o tráfego ao vivo permanece 100% saudável.

### Trade-Offs

- **Propagação imediata banco-para-borda vs. propagação por snapshots versionados?** Propagação direta entrega mudanças em subsegundos no caminho feliz, mas torna o raio de impacto global e o rollback dolorosamente lento; snapshots adicionam latência modesta de propagação e congelam escritas de API em incidentes em troca de raio contido e rollback quase instantâneo.
- **Manter a API de configuração gravável durante corrupção de banco vs. congelar escritas em um snapshot fixado?** A Cloudflare escolhe explicitamente congelar escritas de clientes na API durante um incidente para manter o tráfego vivo servindo de um snapshot bom — clientes preferem muito mais não editar configurações temporariamente do que ficar fora do ar.

### Erros Comuns e Anti-Padrões

- Aplicar rollouts canário/em anéis rigorosos para binários de software enquanto empurra mudanças de configuração e banco direto para 100% da produção global.
- Colocar novos mutadores automatizados do plano de controle em produção *antes* que a infraestrutura de rollout gradual e rollback destinada a protegê-los esteja no ar.

### Conexões no Cérebro

- **[extends] arch-hard-parts** (pulling-apart-operational-data): Estende os princípios de separação de dados operacionais de SAHP para plano de controle vs. plano de dados: separar armazenamento mutável de configuração de snapshots operacionais imutáveis isola falhas e viabiliza recuperação rápida.
- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Atualiza o Cap. 6 de FSA2 ao mostrar que disponibilidade operacional exige fitness functions automatizadas mediadas por saúde sobre snapshots de configuração, não apenas checagens estáticas em build.

---

## 5. Padronização Estrita de Schema de API e Circuit Breakers de Raio de Impacto

- **Seção original:** API schema standardization & Better arbitrate large withdrawal actions
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/cloudflare-outage-feb-2026#api-schema-contracts-and-withdrawal-circuit-breakers

> **Em linguagem simples:** Duas defesas complementares fecham o cerco contra futuros bugs de retirada em massa: schemas de API padronizados e estritamente tipados para que flags ambíguas em string como `?pending_delete` falhem de forma limpa antes de executar, e circuit breakers automáticos que travam o deploy de snapshots sempre que retiradas BGP aceleram demais ou a saúde dos serviços de clientes degrada.

### Teoria Completa e Raciocínio

A primeira remediação em nível de código da Cloudflare sob a **Frente 3 do Code Orange** (garantir comportamento bem definido sob todas as condições, incluindo estados de erro inesperados) é a **padronização de schema de API**. Na queda de 20 de fevereiro, `pending_delete` foi interpretado como uma string sem tipo via `req.URL.Query().Get("pending_delete")`, dificultando para cliente e servidor racionalizar quais valores eram válidos ou como a presença sem valor deveria se comportar. Padronizar schemas de API — usando definições formais validadas por máquina com tipos booleanos/enum estritos — permite que tanto testes automatizados quanto middlewares de runtime rejeitem chamadas malformadas antes que a lógica de negócio execute.

A validação de schema sozinha, porém, não protege uma rede global contra todo bug lógico ou corrupção de banco possível. Sob a **Frente 1 do Code Orange** (implantação segura de mudanças), a Cloudflare está adicionando **arbitragem para grandes ações de retirada**: monitoramento automatizado que detecta quando mudanças destrutivas no plano de controle acontecem rápido demais ou de forma ampla demais — especificamente retirando ou apagando prefixos BGP em ritmo anormal — e desabilita imediatamente o deploy de novos snapshots operacionais.

De forma crucial, essa camada de arbitragem funciona como um **circuit breaker do plano de controle**: mesmo que um processo fora de controle ou um worker defeituoso comece a corromper ou apagar registros no banco autoritativo, o circuit breaker desarma na fronteira de snapshot e limita o raio de impacto antes que a rede de borda execute a exclusão em massa.

Por fim, a Cloudflare combina checagens sintáticas de taxa de mudança (quantos prefixos estão sendo retirados) com **sinais semânticos de saúde dos serviços dos clientes**: um trabalho contínuo monitora diretamente se os serviços operados pelos clientes estão se comportando corretamente e alimenta esses sinais no mesmo circuit breaker. Se a velocidade de mudança parecer anormalmente destrutiva OU se o tráfego real de clientes começar a falhar em um estágio inicial do rollout, o circuit breaker desarma e pausa a propagação até a investigação humana.

### Princípio e Regra

- **Combine Imposição Estática de Schema com Circuit Breakers Dinâmicos de Raio de Impacto:** Imponha validação estrita de schema (OpenAPI/Protobuf) na fronteira da API para que pedidos malformados falhem fechados, E imponha circuit breakers de taxa/delta percentual mais saúde de clientes na fronteira de publicação de snapshots para que exclusões válidas fora de controle não escalem globalmente. *(A validação de schema evita mal-entendidos sintáticos como `?pending_delete`, enquanto circuit breakers de raio de impacto oferecem defesa em profundidade contra bugs de lógica, migrações ruins ou retries descontrolados que emitem comandos de exclusão sintaticamente válidos.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Padronização de schema de API (Frente 3 do Code Orange): `pending_delete` foi interpretado como string, dificultando para cliente e servidor racionalizar seu valor; schemas padronizados permitem a testes e sistemas validar chamadas bem formadas e garantir comportamento bem definido sob todas as condições.
- Melhor arbitragem de grandes ações de retirada (Frente 1 do Code Orange): detectar quando mudanças acontecem rápido demais ou de forma ampla demais (ex.: retirar ou apagar prefixos BGP rapidamente) e desabilitar o deploy de snapshots — formando um circuit breaker para conter o raio de impacto de qualquer processo descontrolado manipulando o banco.
- Monitoramento direto de saúde dos serviços de clientes: trabalho em andamento monitora se serviços operados por clientes se comportam corretamente e usa esses sinais para acionar o circuit breaker e pausar mudanças potencialmente perigosas até investigação.

**O que inferimos para engenharia:**
- Um circuit breaker precisa impor *tanto* um teto absoluto (ex.: máximo de 20 retiradas de prefixos em 15 minutos) QUANTO um teto percentual cumulativo (ex.: máximo de 1% dos prefixos BYOIP globais por diff/janela) com override break-glass explícito de duas pessoas — caso contrário um bug lento em conta-gotas ainda drenaria 25% da frota em horas se só a velocidade por minuto fosse checada.
- Gerar SDKs clientes e validadores de servidor a partir de um único schema OpenAPI/Protobuf elimina toda uma categoria de bugs manuais de string de URL como `d.doRequest(ctx, http.MethodGet, "/v1/prefixes?pending_delete", nil)`.

*O schema OpenAPI booleano estrito e o circuit breaker de diff de snapshot em Go abaixo são criações originais operacionalizando as remediações das Frentes 1 e 3 da Cloudflare.*

### Exemplo Prático (Exemplo Criado para Ensino): Contrato Estrito de Parâmetro OpenAPI + Circuit Breaker Multi-Janela de Retirada

- **Cenário:** Você quer impedir que tanto flags de query malformadas quanto tempestades de retirada de prefixos se propaguem a partir do seu plano de controle de endereçamento.
- **Implementação:** Defina `pending_delete` com `type: boolean` e `allowEmptyValue: false` na especificação OpenAPI (imposto por middleware no servidor e clientes tipados gerados) e execute um Árbitro de Snapshot antes de toda publicação na borda checando diff por snapshot, taxa de retirada em janela móvel de 1h e saúde sintética de clientes.

```text
# 1) OpenAPI 3.1 Schema (rejects ?pending_delete with empty value at middleware)
parameters:
  - name: pending_delete
    in: query
    required: false
    allowEmptyValue: false
    schema:
      type: boolean

# 2) Snapshot Publisher Circuit Breaker (Go pseudocode)
func (a *Arbiter) AllowPublish(prev, next Snapshot, health CustomerHealth) error {
    removed := diffRemovedPrefixes(prev, next)
    pct := float64(len(removed)) / float64(max(1, len(prev.BYOIPPrefixes)))
    if len(removed) > 20 || pct > 0.01 {
        a.TripBreaker("excessive_byoip_withdrawals", len(removed), pct)
        return ErrCircuitBreakerTripped
    }
    if health.HTTP403Spike() || health.CanaryReachabilityDrop() {
        a.TripBreaker("customer_health_degraded", 0, 0)
        return ErrCircuitBreakerTripped
    }
    return nil
}
```

- **Resultado:** Chamadas com query malformada falham na camada de schema com HTTP 400; mesmo que um bug sintaticamente válido apague 21+ prefixos ou >1% dos ranges BYOIP (ou degrade a saúde de clientes), o circuit breaker desarma e pausa o rollout antes de causar impacto amplo.

### Como Aplicar Passo a Passo

1. Defina todos os endpoints internos e externos do plano de controle em um schema estrito legível por máquina (OpenAPI 3.1 / Protobuf) com `allowEmptyValue: false` e zero flags tipadas como string.
2. Gere SDKs clientes internos tipados a partir desse schema para que task-runners nunca montem URLs com query strings manualmente.
3. Implemente um circuit breaker Árbitro de Snapshot impondo tetos de contagem absoluta, percentual da frota e limites cumulativos em múltiplas janelas sobre exclusões e retiradas.
4. Conecte sinais diretos de saúde dos serviços de clientes (alcançabilidade canário, picos inesperados de 403/5xx) ao controlador de rollout para pausar a propagação automaticamente diante de anomalias.

- **Onde usar:** APIs internas serviço-a-serviço, publicadores de BGP/DNS/roteamento, motores de políticas em escala de frota e pipelines automatizados de limpeza ou desprovisionamento.
- **Quando evitar:** Os limiares precisam incluir um bypass break-glass documentado e auditado para migrações grandes intencionais (ex.: saída planejada de cliente com >1% dos prefixos) para que o circuit breaker nunca bloqueie drenagens legítimas de emergência.
- **Verificação:** Verifique que clientes gerados não conseguem emitir flags de query sem valor, que o middleware do servidor rejeita `?pending_delete` com HTTP 400 e que um snapshot simulado removendo 2% dos prefixos desarma o circuit breaker e congela a propagação automaticamente.

### Trade-Offs

- **Rejeição estrita de schema (HTTP 400) vs. parsing permissivo estilo Lei de Postel?** Parsing permissivo ('seja liberal no que aceita') é perigoso em APIs destrutivas de plano de controle porque ignorar silenciosamente um filtro não reconhecido ou sem valor amplia o escopo da exclusão; validação estrita fail-closed impede ampliação catastrófica silenciosa.
- **Circuit breaker automático rígido vs. risco de falsos positivos durante grandes retiradas legítimas?** Breakers rígidos podem exigir ocasionalmente que um engenheiro aprove uma migração legítima em massa via break-glass, um atrito mínimo comparado a permitir que um bug retire 1.100 prefixos de clientes em 50 minutos.

### Erros Comuns e Anti-Padrões

- Montar query strings de URL na mão em workers internos em vez de usar clientes tipados gerados a partir do schema.
- Construir um circuit breaker que checa apenas o tamanho instantâneo de um único lote, permitindo que um loop periódico lento ainda drene 25% da produção em 10 ciclos consecutivos.

### Conexões no Cérebro

- **[updates] philosophy-design** (define-errors-out-of-existence): Refina o princípio de Ousterhout: enquanto casos de borda inofensivos podem ser absorvidos, parâmetros ambíguos em APIs destrutivas NUNCA devem ser absorvidos silenciosamente em um padrão amplo — precisam falhar fechados ruidosamente.
- **[confirms] arch-hard-parts** (contracts): Reforça contratos estritos validados por schema para fronteiras internas de plano de controle onde deriva semântica silenciosa tem raio de impacto global imediato.

---

## Diagramas e Modelos Visuais

### Figure 1 (Inspected BGP Telemetry Graph — BLOG-3193 2) — Prefixos IPv4 Anunciados a um Peer BGP ao Longo da Queda de 6h 7m

- **O que mostra:** Gráfico temporal de prefixos IPv4 anunciados a um vizinho BGP da Cloudflare entre 17:30 e 00:00 UTC em 20 fev 2026: linha de base estável (~6.500 totais; 4.306 BYOIP), queda iterativa em degraus de ~1.100 prefixos entre 17:56 e 18:46 UTC, vale plano até a autorrecuperação via painel às 19:19 UTC, salto vertical restaurando ~800 prefixos por volta de 20:20–20:30 UTC e restauração final via rollout global na borda entre 21:08 e 23:03 UTC.
- **Como ler:** Leia da esquerda para a direita ao longo do tempo UTC acompanhando os seis marcos verticais: a escada entre 17:56 e 18:46 prova que o job de limpeza rodou iterativamente (poupando 75% do BYOIP), enquanto o platô longo entre 20:30 e 23:03 mostra os ~300 prefixos cujos service bindings apagados não puderam ser resolvidos por simples reanúncio de rota.
- **Insight central:** Parar o bug às 18:46 UTC congelou a queda imediatamente, mas exclusões assimétricas em cascata (~300 bindings removidos) estenderam a recuperação completa até 23:03 UTC.

```text
IPv4 Prefixes Advertised to BGP Peer (Feb 20, 2026 UTC)
6500 |========+                                              +---------------==== (23:03 Done)
     |        |                                              |              /
6000 |        \__                                           | (20:20-20:30 
     |           \__  (Iterative                            |  ~800 restored)
5500 |              \__  stair-step                     ____/               
     |                 \__  -1,100             ________/   (19:19 Dashboard 
5200 |                    \______________/                 self-remediation)
     +--------+-----------+----+---------+----+--------------+--------------+-----> UTC
            17:56       18:46 19:19    20:20/20:30         21:08          23:03
            Start       Sub-  Dash     Bulk Revert         Global Edge    All ~300
            Withdrawals task  Guidance (Withdrawn Only)    Config Rollout Restored
                        Killed
```

### Figure 2 (Architectural Synthesis — Before vs. Code Orange Target) — Propagação Direta Banco-para-Borda (Dia do Incidente) vs. Plano de Controle com Snapshots e Circuit Breaker

- **O que mostra:** Contrasta o pipeline acoplado do dia do incidente — onde uma query `?pending_delete` sem tipo deixou uma tarefa de limpeza alterar o banco autoritativo e retirar imediatamente 1.100 prefixos globalmente — com a arquitetura-alvo Code Orange da Cloudflare com schemas estritos de API, snapshots operacionais versionados, circuit breaker de retirada/saúde e rollouts mediados por saúde.
- **Como ler:** Compare os fluxos de cima (ANTES) e de baixo (DEPOIS) da esquerda para a direita: observe como as frentes do Code Orange inserem três barreiras independentes de segurança (Schema Estrito -> Circuit Breaker de Diff de Snapshot e Saúde -> Rollout em Anéis Mediado por Saúde + Rollback Instantâneo) entre qualquer worker mutador e os roteadores BGP globais.
- **Insight central:** Desacoplar estado configurado de snapshots operacionais transforma uma recuperação de 4+ horas em banco e borda em um rollback quase instantâneo de snapshot enquanto limita o raio de impacto automaticamente.

```text
BEFORE (Feb 20, 2026 Incident — Direct Coupling):
[Cleanup Sub-task] --GET /v1/prefixes?pending_delete--> [Addressing API: Get() == "" -> ALL]
                                                                   |
                                                                   v (Deletes prefixes + bindings)
[Authoritative Config DB] ==== Immediate Global Propagation ====> [Edge Machines] --> [BGP Routers]
 (Same DB = Ops State; rollback requires DB restore + 2h global edge rollout)

AFTER (Code Orange: Fail Small Target — Defense in Depth):
[Cleanup Sub-task] --Typed Schema Client--> [Strict Schema Validator (400 on empty flag)]
                                                       |
                                                       v
[Configured State DB] --Snapshot--> [Operational Snapshot vN] --> [Circuit Breaker]
                                      (Immutable, versioned)       - Withdrawal rate/scope cap
                                                                   - Customer health signals
                                                                         |
                                                                         v (Auto-halt on anomaly)
                                                      [Health-Mediated Staged Rollout]
                                                      (Instant pin to vN-1; freeze API writes)
```

## Modelos de Mudança no Plano de Controle: Operação Manual vs. Automação Direta (Incidente) vs. Arquitetura de Snapshots + Circuit Breaker

| Dimensão | Operação Manual Legada | Automação Direta Sem Guardas (Incidente 20 Fev) | Alvo Code Orange (Snapshots + Breakers) |
| --- | --- | --- | --- |
| Segurança de contrato / API | Humano executa comandos ad-hoc próximo a Produção | Query em string sem tipo (`?pending_delete`) falha aberta para TODOS os prefixos BYOIP | Schemas padronizados e estritos rejeitam chamadas malformadas (fail closed) |
| Propagação e raio de impacto | Velocidade humana limita escala, mas propensa a erro | Propagação imediata banco-para-borda; 1.100 prefixos (25% BYOIP) retirados em 50m | Rollout gradual de snapshot mediado por saúde + circuit breaker de taxa de retirada e saúde |
| Velocidade e mecanismo de rollback | Reversão manual ou restore de banco | 6h 7m total; ~300 prefixos sem bindings exigiram restore de banco + ~2h de rollout global | Reversão quase instantânea de clientes individuais ou todos para o último snapshot operacional bom |
| Trade-off durante incidente | Alto esforço manual e risco de erro humano | Tráfego de clientes em blackhole (BGP Path Hunting) durante reparo de banco e borda | Bloqueio temporário de atualizações diretas via API enquanto o tráfego ao vivo segue servindo |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] philosophy-design#define-errors-out-of-existence** (2026-02-21): Esclarece um limite crucial de 2026 para o princípio de Ousterhout: absorver silenciosamente um parâmetro de query ambíguo ou sem valor (`?pending_delete` retornando `""` em `Query().Get` do Go) em um ramo padrão 'listar todos' levou a Cloudflare a apagar 1.100 prefixos BYOIP — provando que APIs destrutivas de plano de controle devem falhar fechadas ruidosamente em vez de absorver erros de parâmetro.
- **[CONFIRMS] arch-hard-parts#contracts** (2026-02-21): Confirma a análise de trade-offs de contratos de SAHP com uma queda global de roteamento de 6h 7m: um contrato de query em string sem padronização entre uma subtarefa interna de limpeza e a Addressing API escapou dos testes de autoatendimento, motivando padronização estrita de schema.
- **[CONFIRMS] pragmatic-programmer#pragmatic-paranoia** (2026-02-21): Confirma Design por Contrato e 'Falhe Cedo' de PRAG em infraestrutura de larga escala: impor schemas estritos de query na fronteira da API e invariantes de elegibilidade para exclusão somadas a circuit breakers em workers estanca destruições silenciosas em cascata.
- **[UPDATES] fundamentos-arq#measuring-and-governing-architecture-characteristics** (2026-02-21): Atualiza o Cap. 6 de FSA2 com governança de planos de controle em 2026: governar disponibilidade em redes globais exige fitness functions em tempo de execução — rollouts de snapshots operacionais mediados por saúde e circuit breakers de taxa de retirada BGP + saúde de clientes — tratando mudanças de configuração com o mesmo rigor de binários.
