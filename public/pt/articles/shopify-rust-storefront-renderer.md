# ART-09 · Deixando a internet mais rápida: a reescrita de 90 dias do Storefront Renderer da Shopify em Rust

> Como um time enxuto da Shopify construiu uma fábrica de software em loop fechado com agentes de IA — apoiada por mais de 34.000 specs declarativas de paridade, arquitetura pit-of-success em tempo de compilação e testes de batalha com tráfego de produção — para reescrever milhões de linhas de Ruby em Rust atendendo 80 bilhões de requisições na Black Friday sem nenhum incidente.

- **Autor / Organização:** Logan Martel · Shopify
- **Publicado em:** 2026-12-08
- **Trilha:** Engenharia de Software Nativa de IA
- **Fonte Original:** https://shopify.engineering/rust
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/articles/shopify-rust-storefront-renderer
- **Prova de Verificação:** 10/10 independent Q&A · Ledger 15/18 extracted (2 skipped)

## Entendendo o Artigo

- **Problema resolvido:** O Storefront Renderer em Ruby da Shopify (responsável por 5,5% da web e mais de 14% do e-commerce dos EUA) bateu em um muro arquitetural de performance: mesmo com uma VM Liquid em Rust dentro do Ruby, quase metade da CPU ficava presa cruzando a fronteira FFI de Rust para Ruby e sofrendo contenção no Global VM Lock, enquanto mais de um terço do tempo aguardava IO. Ainda assim, reescrever milhões de linhas de código com 20 anos de Liquid e cerca de 140 endpoints dinâmicos em 90 dias antes da Black Friday parecia inviável sem arriscar regressões silenciosas da Lei de Hyrum ou quedas em flash sales.
- **Público-alvo:** Engenheiros staff e principal, arquitetos de plataforma, SREs e líderes de engenharia nativa de IA planejando reescritas de sistemas legados em larga escala, fábricas de código multiagente ou migrações de runtimes pre-fork para processos assíncronos sob tráfego extremo.
- **Argumento central:** Uma reescrita de alto risco com agentes de IA funciona não por confiar na geração de código ou em cobertura bruta de testes, mas por mapear cada classe de defeito a um instrumento específico em três pilares: (1) um contrato local declarativo de specs em fração de segundo alimentado por testes legados minerados via AST e shadowing diferencial de produção fora de banda, (2) uma arquitetura 'pit of success' em tempo de compilação (estágios tipados de requisição, traits Rust, LiquidVM em SSA, IO coalescido) que impede código inválido dos agentes de compilar, e (3) controles de resiliência multi-thread para produção (circuit breakers binomiais, autoscaling por pressão via Lei de Little, verificação TLA+, mais de 50 milhões de requisições espelhadas e roteamento reversível no Envoy com afinidade de sessão).
- **Progressão:** O artigo diagnostica por que a arquitetura dividida Ruby/FFI/GVL atingiu retornos decrescentes, define paridade byte a byte nas 5 camadas de renderização e nos desvios da Lei de Hyrum, detalha o formato local JSON Given-When-Then e a fábrica fechada de agentes coordenados pelo Usenet (~20.000 PRs), explica a LiquidVM em Rust e a arquitetura orientada a dados e IO, reconstrói a resiliência multi-thread (circuit breakers binomiais, controle de admissão por slots/fila, autoscaling por pressão via Lei de Little), documenta o espelhamento via Envoy, model checking em TLA+ e ramp gradual, e encerra com os resultados da Black Friday / Cyber Monday (80B requisições/dia, ~350B em 5 dias, zero incidentes).

### Como Explicar para Humanos

Pense em reconstruir a turbina de um avião em 90 dias enquanto transporta 5,5% da internet. A Shopify não pediu a agentes de IA para 'reescrever Ruby em Rust e torcer'. Primeiro, construíram um detector de mentiras local em fração de segundo (mais de 34.000 specs JSON Given-When-Then mineradas de testes Ruby e diffs reais de produção) com um mural de tarefas (Usenet) para agentes paralelos não colidirem. Segundo, criaram uma arquitetura Rust em que código errado literalmente não compila (estágios tipados, traits Rust, batching automático de IO). Terceiro, como trocar workers pre-fork de Ruby por pods Rust multi-thread quebra travas antigas de segurança, projetaram circuit breakers binomiais invariantes a volume e pressão de autoscaling pela Lei de Little, testando tudo em mais de 50 milhões de requisições espelhadas e TLA+ antes da Black Friday.

### Como Operacionalizar em LLMs

Aplique este blueprint a qualquer reescrita legada de alto risco ou migração de runtime com agentes de código: (1) estabeleça paridade byte a byte via specs JSON Given-When-Then agnósticas de linguagem (mineradas via AST de testes legados + destiladas de diffs de produção fora de banda onde o legado passa e o novo falha) com marcação estrita known_failure; (2) coordene agentes paralelos com leases por arquivo (padrão Usenet) e filtre PRs com lints determinísticos mais um modelo classificador pequeno para julgamentos; (3) codifique invariantes em estágios tipados em compilação, structs explícitas de entrada e clientes de IO coalescido; (4) ao migrar de workers pre-fork para pods multi-thread, troque breakers de contagem fixa por testes binomiais, limite slots/fila por tenant com 503 e faça autoscaling por pressão da Lei de Little contando requisições recusadas; (5) valide com espelhamento read-only no Envoy, modelos TLA+, ensaios de failover e Strangler Fig fixado por sessão com kill-switch pré-testado.

## Princípios Centrais

- **Construa a Fábrica de Verificação em Loop Fechado Antes de Escalar Agentes:** Reescrever um sistema legado com agentes de IA exige transformar comportamento real de produção e testes legados em specs declarativas locais em fração de segundo com controle estrito de known_failure — nunca depender de loops lentos de deploy ou especificações no papel.
- **A Arquitetura Cria um Pit of Success Antes do Código Ser Escrito:** Lints e revisões só pegam erros de agentes depois de escritos; estágios tipados em compilação ('parse, don't validate'), structs explícitas de entrada, fronteiras via traits e IO centralizado com coalescência evitam classes inteiras de defeitos antes.
- **Reconstrua Explicitamente a Resiliência Que Workers Pre-Fork Davam de Graça:** Migrar de workers multi-processo pre-fork para um único processo multi-thread por pod invalida breakers de contagem fixa e limites implícitos de conexão; substitua-os por testes estatísticos invariantes a volume (breakers binomiais), controle de admissão por tenant e autoscaling por pressão da Lei de Little que conta tráfego rejeitado.
- **Associe Cada Classe de Falha ao Seu Instrumento de Verificação:** Cobertura de testes sozinha tem baixa correlação com detecção de falhas; combine specs locais de paridade para comportamento, tipos do compilador e checadores lint/classificador para invariantes, TLA+ para lógica concorrente e espelhamento de produção mais ensaios de failover para resiliência em escala.

---

## 1. Quebrando a Parede do Runtime Dividido Ruby/Rust e Definindo Paridade Byte a Byte

- **Seção original:** Why rewrite? & Parity: the complexity of replacing Storefront
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-rust-storefront-renderer#why-unified-rust-rewrite

> **Em linguagem simples:** O Storefront Renderer em Ruby da Shopify já rodava uma VM Liquid em Rust dentro do Ruby, mas cada leitura de template cruzava a fronteira FFI para o modelo de objetos do Ruby e o Global VM Lock — queimando quase metade da CPU como um carro veloz preso entre placas de pare. Substituí-lo exigia replicar 20 anos de peculiaridades não documentadas do Liquid em cerca de 140 endpoints byte a byte atrás de um Strangler Fig no Envoy.

### Teoria Completa e Raciocínio

O Storefront Renderer da Shopify sustenta 5,5% de todos os sites da internet e mais de 14% do e-commerce dos EUA, servindo milhões de lojas virtuais e bilhões de requisições diárias. O renderizador em Ruby já havia sido uma grande migração manual extraída do monólito Rails a partir de 2019, implantada globalmente e muito otimizada — no início de 2026, meses de melhorias de runtime e ajuste fora de banda do garbage collector haviam reduzido a latência global em mais de 20%, mas os ganhos estavam estabilizando. Embora a VM da linguagem de templates Liquid já rodasse em Rust dentro do processo Ruby (com raízes no `liquid-c` de 2014), cada valor lido de um objeto da loja ainda exigia uma chamada via FFI (foreign function interface) de Rust de volta para Ruby. Quase metade do tempo de CPU ficava presa no modelo de objetos do Ruby e em contenção de locks, espalhada pelo ciclo da requisição sem nenhum gargalo isolado restante.

Otimizações incrementais no Ruby não conseguiam derrubar essa barreira de runtime dividido. O YJIT conseguia compilar métodos Ruby quentes, mas não eliminava o custo de saídas frequentes da VM via despacho genérico pela API C, e a flexibilidade do Liquid gerava uma cauda longa de caminhos raros que não esquentavam o suficiente para compilar. Mais threads tampouco ajudavam porque o Global VM Lock (GVL, análogo ao GIL do Python) permite apenas uma thread executando Ruby por vez. Além disso, mais de um terço do tempo restante era gasto esperando dados, e o runtime híbrido Ruby/Rust era inadequado para IO concorrente. Portar mais uma peça para código nativo apenas deslocaria a fronteira FFI — só reescrever todo o renderizador em um runtime unificado em Rust resolveria o problema.

Contudo, substituir o Storefront enfrentava duas realidades severas: superfície dinâmica enorme e a Lei de Hyrum. Longe de serem páginas estáticas fáceis de cachear, as vitrines são altamente personalizadas conforme mercado e idioma do comprador, login e disponibilidade de produtos, itens do carrinho, moeda com câmbio ao vivo e se o visitante é humano ou um agente de compras. A mesma base atende cerca de 140 endpoints — incluindo GraphQL Storefront API, endpoints JS para temas, APIs de busca e o Universal Commerce Protocol para agentes — preservando compatibilidade com páginas Liquid intactas desde 2006. Renderizar qualquer página Liquid envolve cinco camadas que interagem entre si: mais de 300 objetos, filtros e tags específicos da Shopify; o tema do lojista (o tema principal Horizon sozinho tem 555 configurações em dropdowns no Admin); dados e ajustes da loja; a requisição dinâmica; e a semântica pura do Liquid.

Pela Lei de Hyrum, 20 anos de temas significam que alguém depende de cada byte observável do HTML, documentado ou não — incluindo peculiaridades conhecidas como `{% if cart.item_count %}` ser avaliado como verdadeiro em um carrinho vazio (`0`), pois no Liquid apenas `nil` e `false` são falsos. Projetar uma especificação antecipada descreveria apenas o renderizador que os engenheiros *achavam* ter, não o comportamento real. Logo, a Shopify definiu correção de forma operacional: gerar exatamente os mesmos bytes do renderizador Ruby para a mesma requisição contra o mesmo estado, avançando de modo incremental com o padrão Strangler Fig na camada de roteamento (Envoy), movendo rotas e lojas em passos reversíveis. Embora já existissem testes de conformidade com fuzzing para o Liquid open-source e um serviço de replay fora de banda chamado Verifier, iterar só pelo Verifier falhou: cada tentativa custava um deploy de mais de 40 minutos e exigia agrupar uma teia de diffs HTML em causas-raiz agrupadas para LLMs investigarem melhor, ainda deixando de fora a maior parte dos ~140 endpoints. Um loop local rápido cobrindo as cinco camadas virou pré-requisito indispensável.

### Princípio e Regra

- **Elimine Fronteiras de Runtime Dividido; Defina Paridade Contra a Realidade:** Reescreva de forma integral apenas quando o overhead de FFI/locks entre runtimes travar otimizações graduais, e ancore a correção na paridade byte a byte com o oráculo legado vivo atrás de um roteador Strangler Fig reversível. *(Portar componentes isolados através de uma parede FFI apenas move o imposto de despacho, enquanto especificações escritas à mão ignoram décadas de dependências não documentadas da Lei de Hyrum.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O Storefront Renderer atende 5,5% de todos os sites (>14% do e-commerce dos EUA), milhões de lojas, bilhões de requisições diárias e 20 anos de temas Liquid (em produção desde 2006).
- Otimizações anteriores no Ruby (melhorias de runtime + ajuste fora de banda do GC) reduziram a latência global em >20% no início do ano, mas com retornos decrescentes; o renderizador Ruby fora extraído do monólito Rails a partir de 2019, e a VM Liquid em Rust remontava ao `liquid-c` de 2014.
- Quase metade da CPU ficava presa no modelo de objetos do Ruby e em contenção de locks na fronteira FFI Rust->Ruby ('como um carro veloz preso entre placas de pare'); YJIT não removia saídas genéricas via API C nem a cauda longa do Liquid; o GVL só permitia uma thread Ruby; >1/3 do tempo restante aguardava dados.
- A base atende ~140 endpoints (GraphQL Storefront API, JS para temas, APIs de busca, Universal Commerce Protocol para agentes); 5 camadas de renderização incluem >300 objetos/filtros/tags da Shopify e 555 dropdowns no Admin do tema Horizon.
- Peculiaridade da Lei de Hyrum: `{% if cart.item_count %}` passa com carrinho vazio porque apenas `nil` e `false` são falsos no Liquid.
- Strangler Fig aplicado na camada de roteamento Envoy (rota por rota, loja por loja, reversível); iterar apenas pelo Verifier falhou porque cada deploy levava >40 minutos e exigia agrupar uma teia de diffs HTML em causas-raiz agrupadas para LLMs, deixando a maior parte dos ~140 endpoints sem cobertura.

**O que inferimos para engenharia:**
- A penalidade de 'ping-pong' via FFI é um antipadrão recorrente em arquiteturas híbridas com extensões nativas (Python/Rust, Ruby/Rust, Node/N-API): aceleração nativa só entrega ganho pleno quando o loop quente e seu grafo de objetos vivem no mesmo runtime.
- Um ciclo de feedback de >40 minutos destrói a economia de reescritas com agentes porque agentes autônomos dependem de ciclos curtos de hipótese e teste; reduzir a latência de verificação em 3+ ordens de grandeza é pré-requisito para multiplicar a vazão.

*A rubrica diagnóstica abaixo é um checklist original de decisão sintetizando os critérios de runtime dividido e os pré-requisitos de paridade Strangler Fig da Shopify.*

### Exemplo Prático (Exemplo Criado para Ensino): Auditoria de Prontidão para Reescrita: Parede FFI e Checklist de Paridade em 5 Camadas

- **Cenário:** Seu serviço web em Python usa bindings Rust via PyO3 para avaliar templates, mas a latência p50 estagnou após tuning de GC porque os templates chamam objetos ORM em Python centenas de vezes por requisição.
- **Implementação:** Faça profiling da divisão de CPU entre FFI, GIL e espera de IO, inventarie todos os endpoints e peculiaridades da Lei de Hyrum, e posicione uma costura Strangler Fig no Envoy diante dos dois runtimes antes de escrever o novo renderizador.

```text
REWRITE GO / NO-GO DIAGNOSTIC:
[1] Runtime Ceiling Check:
    - FFI + dynamic object model + GIL/GVL CPU share > 40%?
    - IO wait > 30% blocked by single-threaded/split-brain runtime?
    - Prior JIT/GC tuning returns flattening (<5% marginal gain)?
    -> If YES to all 3: piecemeal native porting only moves the FFI wall.

[2] Operational Correctness Contract:
    - Oracle   : Live legacy runtime (NOT hand-written design doc)
    - Criterion: Byte-identical response + side effects for same (req, DB state)
    - Cutover  : Envoy Strangler Fig (route + tenant + session-hash rules)
    - Gate     : Local verification loop MUST run in <1s (reject >40m deploy loops)
```

- **Resultado:** Estabelece uma justificativa objetiva de engenharia para uma reescrita em runtime unificado, evitando tanto um big-bang arriscado quanto o desastre de especificar de memória.

### Como Aplicar Passo a Passo

1. Faça profiling do serviço atual para confirmar se travessias FFI, contenção de lock da VM (GVL/GIL) e IO bloqueado formam um teto estrutural e não um gargalo localizado.
2. Catalogar todos os endpoints, entradas de personalização e camadas que interagem (objetos de domínio, templates, configurações, requisição dinâmica, semântica da linguagem) em vez de modelar só a rota principal.
3. Defina correção explicitamente contra o oráculo legado em execução (saída byte a byte + efeitos colaterais no mesmo estado) para absorver automaticamente desvios da Lei de Hyrum.
4. Implante um proxy Strangler Fig reversível (como Envoy) capaz de rotear por rota, tenant e hash de sessão antes de migrar qualquer usuário real.

- **Onde usar:** Aplicações dinâmicas maduras limitadas por performance que bateram em tetos de FFI/GVL e onde décadas de dependências implícitas tornam impossível especificar do zero.
- **Quando evitar:** Sistemas com queries SQL claramente mal otimizadas, falta de cache ou gargalos localizados onde profiling direcionado resolve a latência em dias sem reescrever o runtime.
- **Verificação:** Confirme que os flamegraphs atribuem >40% da CPU a overhead de runtime/FFI/lock sem nenhum gargalo único restante, e valide que o Envoy consegue mover e reverter uma rota sintética em segundos.

### Trade-Offs

- **Reescrita completa em runtime unificado vs. portar mais um hotspot via FFI?** Extensões nativas graduais reduzem o risco inicial, mas quando travessias FFI dominam a CPU em centenas de objetos de domínio, cada novo port apenas desloca a placa de pare sem destravar IO concorrente nem eliminar o GVL.
- **Paridade byte a byte com o legado vs. 'limpar peculiaridades durante a reescrita'?** Limpar peculiaridades antigas parece arquiteturalmente mais bonito, mas sob a Lei de Hyrum em 20 anos de código de clientes isso quebra produção silenciosamente e inviabiliza a verificação diferencial automatizada.

### Erros Comuns e Anti-Padrões

- Projetar a especificação de uma reescrita a partir do modelo mental dos engenheiros em vez de gravar o comportamento real do legado, garantindo regressões da Lei de Hyrum no lançamento.
- Depender de ciclos lentos de deploy e shadow (>40 minutos por tentativa) como loop interno de desenvolvimento para agentes de IA.

### Conexões no Cérebro

- **[updates] arch-hard-parts** (architectural-decomposition): Demonstra como o roteamento Strangler Fig no Envoy transforma uma reescrita completa de runtime em incrementos reversíveis por rota e loja em vez de uma virada big-bang.
- **[confirms] legacy-code** (characterization-tests): Confirma a filosofia de testes de caracterização de Feathers em escala web: o comportamento verdadeiro é definido pelo que o sistema legado vivo realmente produz, incluindo suas peculiaridades.

---

## 2. Specs JSON Declarativas Local-First, Mineração via AST Prism e Known Failures Estritos

- **Seção original:** The specs: a shared JSON contract for rendering Storefronts
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-rust-storefront-renderer#local-json-spec-contract

> **Em linguagem simples:** Para trocar um loop de deploy de 40 minutos por feedback local em fração de segundo, a Shopify criou um formato de spec JSON declarativo Given-When-Then agnóstico de linguagem cobrindo patches de banco, asserções HTTP e efeitos colaterais — minerando metade da suíte de testes Ruby via AST Prism e impondo marcações estritas de `known_failure` para que cada PR reduza o backlog permanentemente.

### Teoria Completa e Raciocínio

Nas últimas semanas do verão, antes de soltar os agentes na base Rust, o time construiu o contrato que julgaria cada mudança no renderizador: um formato JSON declarativo e agnóstico de linguagem descrevendo requisições e respostas ponta a ponta, um runner local e os primeiros exemplos salvos. Cada spec segue a estrutura Given-When-Then rodando sobre uma base fixa de linhas de banco de dados, carregando apenas as linhas adicionadas ou alteradas como um `patch` compacto. Quando seus `steps` disparam a requisição HTTP, cada um de seus `checks` precisa valer na resposta. Por exemplo, um teste Ruby de conversão monetária simula um comprador na Suécia abrindo uma página de produto (`?country=SE`) em uma loja em dólares canadenses, verificando a conversão de 100.00 CAD para `714,00 SEK` (preservando explicitamente a vírgula decimal). Além dos bytes de resposta, as specs declaram side `effects` observáveis, como métricas de tempo, eventos de tracking, linhas esperadas de log, chamadas de saída a serviços e escritas em cache ou banco.

Em vez de redigir milhares de specs à mão, a Shopify minerou cerca de metade de toda a biblioteca de specs diretamente dos testes de integração existentes em Ruby. Eles parsearam a árvore sintática de cada teste Ruby com o Prism, converteram cada asserção em um check declarativo preservando proveniência auditável (o arquivo e a linha exata no Ruby), executaram cada teste contra o renderizador Ruby inalterado para gravar toda a requisição e o estado de banco exigido, e usaram agentes de IA para reduzir os testes — incorporando asserções white-box — ao menor conjunto com cobertura equivalente. Como o JSON é totalmente desacoplado de Ruby, o mesmo arquivo julga Ruby, Rust ou qualquer outra implementação atrás de um adaptador.

Para cada arquivo JSON de spec, o pipeline de build gera automaticamente um teste em Rust que instala o patch de linhas em um banco local e envia a requisição pelas mesmas camadas de serviço da produção. Isso reduziu o ciclo de verificação de um deploy de mais de 40 minutos no Verifier para uma fração de segundo em um notebook (ou contêiner de agente). De forma decisiva, o runner trata `known_failure` com a mesma semântica do expected failure estrito do pytest (`xfail(strict=True)`): toda spec que o Rust ainda não passa carrega `known_failure`, e se uma spec marcada começar a passar, a execução falha. Os agentes ficam assim obrigados a remover a marca no mesmo PR que implementa o comportamento — eliminando qualquer deriva silenciosa entre o backlog e a paridade real. Começando a Semana 1 apenas com um esqueleto carregando dados e renderizando JSON básico — 12 semanas antes da Black Friday — o renderizador Rust passou suas primeiras 20 specs no Dia 1, incluindo specs importadas como paginação.

### Princípio e Regra

- **Compile Testes Legados em Contratos Locais Agnósticos com Xfail Estrito:** Represente requisitos de reescrita entre linguagens como contratos JSON declarativos Given-When-Then verificando respostas e efeitos colaterais localmente em milissegundos, e falhe o CI sempre que uma spec `known_failure` passar inesperadamente. *(Adaptadores locais em subsegundo desacoplam a verificação do runtime legado, links de proveniência preservam contexto de depuração e `known_failure` estrito mantém o backlog dos agentes honesto e monotônico.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Cada spec é uma descrição JSON declarativa Given-When-Then agnóstica de linguagem rodando sobre uma base fixa de linhas de banco mais um `patch`, `steps`, `checks` e side `effects` (métricas de tempo, eventos de tracking, logs esperados, chamadas externas, escritas em cache/banco).
- Exemplo concreto: teste Ruby de moeda para comprador na Suécia (`?country=SE`) em loja em dólar canadense exibindo `714,00 SEK` (com vírgula) para 100.00 CAD, mais efeito colateral de métrica de tempo; cita também uma spec importada de paginação.
- Cerca de metade da biblioteca foi importada parseando testes de integração Ruby com Prism, preservando arquivo e linha de cada asserção, rodando no Ruby inalterado para gravar requisição/estado e usando agentes para reduzir testes e incorporar asserções white-box.
- O pipeline de build gera um teste Rust por spec rodando contra banco local pelas camadas de serviço de produção em fração de segundo (antes >40 minutos por deploy).
- A marca `known_failure` funciona como expected failure estrito do pytest: uma spec marcada que passa falha a execução, obrigando a remoção da marca na mesma alteração.
- A Semana 1 começou 12 semanas antes da Black Friday com um esqueleto Rust básico; no Dia 1 passaram as primeiras 20 specs.

**O que inferimos para engenharia:**
- Gravar o estado de banco como um patch pequeno sobre uma base fixa evita inchaço de fixtures e torna rápido subir milhares de specs de integração em bancos locais paralelos.
- O `known_failure` estrito também funciona como detector de correções colaterais: se um agente resolve a Spec A e faz a Spec B passar por tabela, o CI expõe o acoplamento na hora para travar ambas contra regressões futuras.

*O esquema JSON Given-When-Then abaixo é um blueprint ilustrativo original modelando o contrato `patch`/`steps`/`checks`/`effects`, metadados de proveniência e `known_failure` descrito pela Shopify para o cenário Suécia/CAD.*

### Exemplo Prático (Exemplo Criado para Ensino): Spec Declarativa Given-When-Then de Paridade com Proveniência e Efeitos Colaterais

- **Cenário:** Você está portando um teste legado Ruby/Rails de formatação de moeda para um contrato compartilhado que tanto o app legado quanto o novo serviço Rust precisam passar localmente em menos de 100 ms.
- **Implementação:** Armazene apenas o delta mínimo de banco sobre um seed fixo, liste os passos HTTP, anexe arquivo/linha Ruby como proveniência de cada check, capture efeitos colaterais observáveis e controle o progresso com `known_failure` estrito.

```text
{
  "id": "money_conversion_sweden_cad_to_sek",
  "known_failure": true,
  "given": {
    "baseline": "default_shop_v1",
    "patch": {
      "shops": [{ "id": 1, "currency": "CAD" }],
      "products": [{ "id": 42, "handle": "mug", "price_cents": 10000 }],
      "fx_rates": [{ "from": "CAD", "to": "SEK", "rate": 7.14 }]
    }
  },
  "when": {
    "steps": [{ "method": "GET", "path": "/products/mug?country=SE" }]
  },
  "then": {
    "checks": [
      {
        "type": "body_contains",
        "expected": "714,00 SEK",
        "provenance": "test/integration/money_test.rb:148"
      }
    ],
    "effects": [
      { "type": "metric", "name": "storefront.render.duration_ms", "present": true },
      { "type": "io_round_trips", "max": 2 }
    ]
  }
}
```

- **Resultado:** Tanto o runtime legado quanto o alvo executam o mesmo contrato JSON localmente em milissegundos; assim que o Rust implementa a formatação localizada em SEK, o CI obriga a remover `known_failure: true` naquele mesmo PR.

### Como Aplicar Passo a Passo

1. Projete um formato JSON declarativo agnóstico de linguagem com Given (patch de banco sobre baseline fixa), When (passos de requisição) e Then (checks de resposta + efeitos colaterais como logs, métricas, chamadas externas e escritas em cache/banco).
2. Parseie testes de integração legados via AST (ex.: Prism em Ruby) para extrair asserções com proveniência de arquivo/linha, execute-os no app legado intacto para gravar deltas exatos de requisição e banco, e reduza testes redundantes.
3. Gere testes nativos locais na linguagem alvo passando pelas camadas reais de serviço contra um banco local para que cada checagem rode em <1 segundo.
4. Imponha `known_failure` estrito (strict xfail) no runner para que passar uma spec marcada falhe o build até a marca ser removida no PR que implementa a correção.

- **Onde usar:** Reescritas de serviços entre linguagens, migrações de API e aplicações com múltiplos endpoints onde a paridade comportamental inclui tanto payloads de resposta quanto efeitos colaterais operacionais.
- **Quando evitar:** Produtos greenfield sem oráculo legado para minerar ou bibliotecas simples de funções puras em que testes unitários e baseados em propriedades já rodam em milissegundos.
- **Verificação:** Verifique se o mesmo JSON passa no adaptador legado, falha de forma limpa quando desmarcado no alvo ainda não implementado e falha no CI se continuar marcado como `known_failure` depois que o alvo passar.

### Trade-Offs

- **Specs JSON declarativas agnósticas vs. portar testes Ruby direto para Rust?** Contratos JSON exigem construir um runner inicial e dois adaptadores, mas permitem que o mesmo arquivo verifique Ruby e Rust — eliminando bugs de tradução em que o agente porta o próprio teste errado.
- **Patch sobre baseline fixa de banco vs. dump completo independente por spec?** Patches mantêm mais de 34.000 specs legíveis e rápidas de instanciar localmente, ao custo de exigir disciplina sempre que o schema da baseline compartilhada evoluir.

### Erros Comuns e Anti-Padrões

- Verificar apenas o corpo HTTP ignorando efeitos colaterais (métricas, eventos de tracking, logs, escritas em cache/banco, chamadas externas), causando regressões silenciosas de observabilidade ou downstream.
- Permitir marcas `known_failure` não estritas que continuam ignoradas mesmo após os testes passarem, transformando o rastreador de paridade em ficção desatualizada.

### Conexões no Cérebro

- **[updates] legacy-code** (characterization-tests): Automatiza os testes de caracterização manuais de Feathers via extração AST com Prism, gravação de estado legado ao vivo e specs JSON declarativas entre runtimes.
- **[extends] anthropic-parallel-c-compiler** (verifier-and-llm-ergonomics): Tanto ART-01 quanto ART-09 provam que verificadores locais determinísticos em subsegundo — e não prompts mais espertos — são o verdadeiro multiplicador de velocidade para frotas de agentes autônomos.

---

## 3. A Fábrica de Agentes em Loop Fechado: Descoberta Fora de Banda, Coordenação Usenet e Checagem em Duas Fases

- **Seção original:** The factory: a fleet of agents shipping the rewrite
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-rust-storefront-renderer#closed-loop-agent-factory

> **Em linguagem simples:** A Shopify fechou o loop combinando dois fluxos simultâneos: agentes zerando specs `known_failure` localmente enquanto o Verifier fora de banda minerava diffs de produção em novas specs (mantendo apenas casos que passavam no Ruby e falhavam no Rust). Agentes paralelos evitavam colisões via um mural compartilhado estilo Usenet com reservas que expiravam, e um checador em duas fases (lints + pequeno modelo classificador) barrava código verde porém errado.

### Teoria Completa e Raciocínio

Assim que o contrato local em JSON ficou pronto, a Shopify transformou a reescrita em uma fábrica de software em loop fechado com dois ciclos desacoplados alimentando o mesmo backlog. No ciclo interno de implementação, uma spec com falha entrava na fila marcada como `known_failure`; um agente a assumia, implementava o comportamento faltante em Rust até a spec passar localmente, removia a marca `known_failure` e abria um pull request onde o CI rodava todas as specs já aprovadas e um agente independente revisava o diff. No ciclo externo de descoberta, o pipeline diferencial do Verifier — inicialmente dentro do loop principal e depois movido para fora de banda — analisava diferenças comportamentais em builds Rust implantados contra tráfego de produção e destilava cada divergência direto no formato JSON compartilhado. De forma crucial, a Shopify filtrava o ruído mantendo apenas candidatas que passavam localmente no Ruby e falhavam no Rust. Cerca de metade das mais de 34.000 specs veio dos testes Ruby minerados com Prism, e a outra metade veio desse loop de descoberta fora de banda (padrão que a Shopify destaca ter sido encontrado de forma independente pelos engenheiros da Anthropic ao migrar a Messages API para Rust).

Rodar uma frota de agentes simultaneamente em várias máquinas trouxe um risco de coordenação: múltiplos agentes editando os mesmos arquivos ou disputando a mesma spec. Na Semana 3, a Shopify resolveu isso com um mural de mensagens simples compartilhado entre máquinas chamado **Usenet** (inspirado nos grupos de notícias clássicos). Cada tarefa era uma postagem listando as specs que fecharia e os caminhos de arquivo que esperava alterar. Antes de editar qualquer código, o agente lia o mural, verificava quais tarefas ativas tocavam os mesmos caminhos e reservava uma tarefa livre. Para evitar deadlocks permanentes caso um agente travasse ou caísse, cada reserva expirava automaticamente se o agente deixasse de postar atualizações.

Mesmo com todas as specs verdes, agentes ainda podiam submeter código estruturalmente ruim — por exemplo, reimplementando pequenas rotinas do Ruby que já existiam em utilitários compartilhados em Rust. A Shopify resolveu isso com um **checador de código em múltiplas fases**: primeiro, lints determinísticos inspecionavam cada diff para violações mecânicas; em seguida, um pequeno modelo classificador respondia perguntas objetivas de sim ou não para julgamentos semânticos (como se o código deixou de reutilizar um utilitário compartilhado). Com a fábrica operando em ritmo pleno, a atenção dos engenheiros humanos migrou de escrever código repetitivo para refinar guardrails, assumir trade-offs nas mudanças mais arriscadas e decidir arquitetura, infraestrutura e resiliência. Na Semana 5, o time mesclava centenas de PRs por dia — com mediana de cerca de 1 hora até o merge mesmo com fila de merge — acumulando quase 20.000 PRs mesclados e média de 1,4 milhão de linhas alteradas por semana até a Black Friday.

### Princípio e Regra

- **Desacople Descoberta de Implementação; Coordene por Leases de Caminho de Arquivo:** Rode a mineração de diffs de produção fora de banda alimentando uma fila filtrada de specs falhas, coordene agentes paralelos via reservas expirantes por caminho de arquivo e combine lints determinísticos com um pequeno classificador binário para barrar diffs verdes porém errados. *(Separar a descoberta lenta de produção das correções locais em subsegundo maximiza a vazão, reservas expirantes evitam colisões e deadlocks, e classificadores binários rápidos capturam duplicação semântica com baixo custo.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Ciclo interno: agente pega uma spec `known_failure`, implementa até passar localmente, remove `known_failure`, abre PR onde todas as specs já aprovadas rodam no CI e passa por revisão independente de outro agente.
- Descoberta fora de banda: pipeline diferencial do Verifier (movido para fora de banda após começar inline) destilava diferenças de produção em specs JSON; mantinha APENAS candidatas que passavam localmente no Ruby e falhavam no Rust (a outra ~metade da biblioteca).
- Mural Usenet na Semana 3: quadro de mensagens simples compartilhado entre máquinas onde cada post lista specs e caminhos de arquivo esperados; agentes checam sobreposição de caminhos antes de editar e reservas expiram se o agente parar de postar.
- Checador em múltiplas fases: lints determinísticos sobre cada diff + um pequeno modelo classificador respondendo perguntas sim/não de julgamento (ex.: reutilizar utilitários compartilhados em vez de reimplementar rotinas Ruby).
- Humanos passaram a aprimorar guardrails, assumir trade-offs das mudanças mais arriscadas e decidir arquitetura, infraestrutura e resiliência.
- Na Semana 5: centenas de PRs mesclados por dia com mediana de ~1 hora até o merge apesar da fila; até a Black Friday: quase 20.000 PRs mesclados com média de 1,4 milhão de linhas alteradas/semana.

**O que inferimos para engenharia:**
- Filtrar specs mineradas de produção por 'passa no Ruby E falha no Rust' é essencial porque o shadowing inevitavelmente captura flutuações de tempo, chamadas externas não determinísticas ou defasagem de estado que envenenariam a fila com specs incorrigíveis.
- Usar um classificador binário pequeno para checagens sim/não no PR mantém a latência da fila de merge baixa (~1 hora mesmo com centenas de PRs/dia) em comparação a rodar modelos de fronteira em cada regra.

*A entrada de lease no Usenet e o fluxo do checador de PR em duas fases abaixo são criações originais ilustrando o mural da Semana 3 e o gate de lint + classificador binário da Shopify.*

### Exemplo Prático (Exemplo Criado para Ensino): Post de Lease por Caminho no Usenet + Pipeline de Checagem de Diff em Duas Fases

- **Cenário:** Trinta agentes de código puxam tarefas de um backlog de 5.000 specs em várias máquinas, causando conflitos frequentes em `src/liquid/filters/` e helpers de moeda duplicados.
- **Implementação:** Exija que cada agente consulte e publique um lease por caminho com TTL de 20 minutos em um mural Usenet compartilhado antes de editar, e filtre todo PR com lints determinísticos rápidos seguidos de prompts binários sim/não em um classificador pequeno.

```text
# 1. Usenet Shared Board Entry (expires if heartbeat > 20m old)
{
  "agent_id": "worker-14",
  "specs": ["money_conversion_sweden_cad_to_sek", "money_zero_decimals_jpy"],
  "paths": ["src/liquid/filters/money.rs", "src/currency/format.rs"],
  "heartbeat_utc": "2026-10-12T14:22:00Z",
  "ttl_seconds": 1200
}

# 2. Multi-Phase PR Code Checker (Merge Queue Gate)
PHASE 1 [Deterministic Lints - <2s]:
  - Reject sequential `.await` calls on independent IO reads
  - Reject `known_failure` still present on passing spec
  - Enforce formatting / clippy / forbidden unsafe blocks

PHASE 2 [Small Classifier Model - Yes/No Questions]:
  - Q1: "Does this diff re-implement a helper already in `src/shared/`? (YES/NO)"
  - Q2: "Does this diff bypass typed request stages to read raw headers? (YES/NO)"
  -> Any YES blocks merge with pinpoint feedback for the author agent.
```

- **Resultado:** Elimina colisões de arquivos entre workers distribuídos, recupera tarefas abandonadas automaticamente por expiração de TTL e barra duplicação semântica antes de chegar a humanos.

### Como Aplicar Passo a Passo

1. Desacople a descoberta lenta de diffs em produção (shadowing fora de banda) do loop local rápido de implementação, admitindo apenas diffs que passam deterministicamente no oráculo legado e falham no novo alvo.
2. Suba um mural compartilhado leve de tarefas (padrão Usenet) onde agentes publicam specs alvo, caminhos de arquivo esperados e heartbeats periódicos com expiração automática do lease.
3. Adicione um checador de PR em duas fases: lints estáticos determinísticos para regras estruturais mais um pequeno classificador sim/não para julgamentos recorrentes (como reuso de utilitários).
4. Combine cada PR de implementação com um agente revisor independente e uma fila de merge com regressão completa no CI para que humanos foquem em guardrails, arquitetura e trade-offs críticos.

- **Onde usar:** Frotas multiagente mesclando dezenas a centenas de PRs por dia em um monorepo compartilhado ou base de reescrita.
- **Quando evitar:** Experimentos com um único agente ou 2 pessoas onde branches git comuns e revisão humana direta têm menos overhead do que uma fila de merge com classificador.
- **Verificação:** Confirme que um agente evita reservar uma tarefa cujos caminhos sobrepõem um lease ativo, que um lease expirado volta a ficar livre após o TTL e que um helper duplicado plantado aciona o bloqueio do classificador no CI.

### Trade-Offs

- **Descoberta de diffs fora de banda vs. deploy-e-diff inline no loop do agente?** Mover a descoberta para fora de banda quebra o passo travado entre deploy e correção, mas libera a vazão local em subsegundo mantendo cada divergência real de produção alimentando a fila de specs.
- **Pequeno classificador LLM sim/não vs. lints AST complexos para regras de julgamento?** Lints determinísticos cabem em regras sintáticas exatas (como awaits sequenciais), enquanto um classificador binário pequeno captura antipadrões semânticos difusos (como reimplementar utilitários compartilhados) em horas em vez de semanas de engenharia de AST, com baixo risco de falsos positivos.

### Erros Comuns e Anti-Padrões

- Alimentar o backlog de agentes com diffs brutos de produção sem verificar reprodução local (passar no legado e falhar no alvo).
- Coordenar agentes paralelos com locks que nunca expiram ou sem visibilidade de sobreposição de arquivos, gerando filas travadas por workers caídos ou rebases constantes na fila de merge.

### Conexões no Cérebro

- **[extends] anthropic-parallel-c-compiler** (decentralized-git-parallelism): Evolui os arquivos de lock `current_tasks/` em git bare de Carlini para um mural Usenet entre máquinas declarando caminhos de arquivo esperados com expiração automática para centenas de PRs diários.
- **[confirms] google-sashiko-agentic-code-review** (benchmark-driven-lessons-and-trust-layer): Confirma que agentes de código devem ser pareados com agentes revisores independentes e checadores automatizados em múltiplas fases em vez de confiar em diffs verdes autorrevisados.

---

## 4. Arquitetura Pit of Success: LiquidVM em SSA, Estágios Tipados de Requisição e IO Coalescido

- **Seção original:** LiquidVM & Data-oriented request architecture
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-rust-storefront-renderer#pit-of-success-architecture

> **Em linguagem simples:** Guardrails só disparam depois que o agente escreveu código errado; a Shopify projetou uma arquitetura Rust que faz código errado falhar na compilação e torna o carregamento rápido automático — unificando objetos Liquid atrás de traits Rust, compilando templates em SSA com vetorização de loops, passando dados por estágios tipados ('parse, don't validate') e coalescendo leituras de banco da mesma requisição em lotes multi-statement.

### Teoria Completa e Raciocínio

Lints, classificadores e revisões só pegam erros *depois* que o código foi escrito. A Shopify projetou deliberadamente sua arquitetura Rust como um **pit of success** que coloca os agentes no caminho certo e rápido desde o início e torna classes inteiras de bugs impossíveis de compilar. Na camada de templates (**LiquidVM**), migrar objetos Shopify como `cart` ou `product` aos poucos de Ruby para Rust havia gerado retornos decrescentes. Após a reescrita, cada objeto Liquid vive atrás de uma `trait` em Rust, trocando despachos FFI para Ruby por consultas diretas de estado dentro da VM. Antes de executar, o compilador da LiquidVM reduz cada template parseado à forma **Static Single Assignment (SSA)** — um grafo de blocos básicos em que cada valor é atribuído exatamente uma vez — e executa **seis passos de otimização**. Em um loop contendo um ramo constante falso (`{% if 3 > 5 %}SALE {% endif %}`) e `{{ product.title | downcase }}`, a eliminação de código morto se combina com **vetorização de loop** entre iterações para eliminar o clássico N+1 de consultas ao banco e agrupar leituras com outras do mesmo handle sem nenhuma saída da VM.

Na camada HTTP, a Shopify aplicou **design orientado a dados** e o princípio **'parse, don't validate'**: os dados fluem de forma unidirecional por estágios explicitamente tipados em vez de circular em uma sacola global sem tipo. Qualquer código que peça `shop` antes do estágio que o resolve simplesmente **falha na compilação**. Além disso, cada um dos ~140 endpoints declara exatamente as entradas de que precisa como uma `struct` tipada em Rust e não recebe nada além disso. Compare isso ao objeto de requisição global compartilhado do Ruby, onde qualquer endpoint podia ler silenciosamente qualquer cabeçalho HTTP — obrigando engenheiros a manter listas manuais frágeis de quais entradas decidiam se uma página renderizada podia ser reutilizada em cache.

Para leituras de banco, toda consulta sai do renderizador por **um único cliente de IO centralizado** que agrupa em lote abaixo de cada call site, no estilo do DataLoader do GraphQL. A primeira leitura abre um lote e cede controle ao scheduler assíncrono; leituras concorrentes da **mesma requisição destinadas à mesma réplica** são coalescidas e enviadas juntas como uma única **chamada multi-statement** (por exemplo, colapsando **seis instruções em dois round trips**, sem jamais misturar requisições diferentes). De forma assíncrona, o data loader também **reutiliza preventivamente planos de consulta** gravados de renderizações semelhantes para carregar lotes logo no início da requisição, além de compartilhar valores reutilizados entre seções independentes do template que não se conhecem. Como duas leituras independentes não podem compartilhar um lote se um agente der `await` na primeira antes de iniciar a segunda, a Shopify fechou a brecha com duas defesas automáticas: uma **regra no checador bloqueando awaits sequenciais** em leituras independentes e **specs de paridade verificando a contagem exata de round trips de IO** para impedir regressões.

### Princípio e Regra

- **Codifique Invariantes de Requisição em Tipos e Torne o Batching de IO o Padrão:** Substitua objetos globais de requisição por estágios tipados unidirecionais e structs explícitas por endpoint, canalize todas as leituras por um único cliente de IO coalescido por requisição e garanta concorrência com lints e asserções de round trips. *(Agentes de IA rendem muito mais quando o compilador rejeita erros de ordenação e chave de cache na hora e o runtime agrupa e pré-carrega consultas automaticamente sem otimização manual em cada ponto de chamada.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Objetos Liquid (`cart`, `product`, etc.) foram movidos atrás de `trait`s em Rust para buscas diretas de estado na LiquidVM sem nenhuma saída para Ruby.
- O compilador da LiquidVM converte templates parseados para forma SSA (grafo de blocos básicos onde cada valor é atribuído uma vez) e executa seis passos de otimização; o exemplo concreto `{% for product in products %}{% if 3 > 5 %}SALE {% endif %}<li>{{ product.title | downcase }}</li>{% endfor %}` demonstra eliminação de ramo morto mais vetorização de loop evitando N+1 e agrupando buscas do mesmo handle.
- O fluxo orientado a dados passa dados unidirecionalmente por estágios tipados ('parse, don't validate'); pedir `shop` antes do estágio que o resolve falha na compilação; cada endpoint declara entradas necessárias em uma `struct` e não recebe mais nada (eliminando o objeto global do Ruby e listas manuais de entradas de cache).
- Um único cliente de IO agrupa lotes abaixo de cada call site (como no GraphQL): a primeira leitura abre um lote e cede ao scheduler; leituras da mesma requisição para a mesma réplica coalescem em chamadas multi-statement (ex.: 6 instruções em 2 round trips, sem misturar requisições).
- O data loader reutiliza preventivamente planos gravados de renderizações semelhantes no início da requisição e compartilha valores entre seções do template.
- Uma regra no checador bloqueia `await` sequencial de leituras independentes (o que quebra o batching) e muitas specs verificam a contagem de round trips de IO.

**O que inferimos para engenharia:**
- Declarar structs de entrada por endpoint permite derivar chaves de cache HTTP/edge corretas automaticamente — eliminando uma classe inteira de bugs de cache poisoning e cache miss comuns em apps web dinâmicos.
- Coalescência escopada por requisição sem misturar requisições distintas preserva o isolamento multi-tenant e a previsibilidade da latência de cauda, evitando o head-of-line blocking que micro-batching entre requisições pode causar.

*O exemplo Rust de estágios tipados e coalescência de IO com `tokio::join!` abaixo é uma criação original ilustrando os estágios 'parse, don't validate' e a prevenção de `await` sequencial da Shopify.*

### Exemplo Prático (Exemplo Criado para Ensino): Estágios Tipados de Requisição + IO Coalescido Multi-Statement em Rust

- **Cenário:** Um agente autônomo precisa implementar um novo endpoint de vitrine sem ler cabeçalhos não parseados por acidente, acessar `shop` antes da resolução ou introduzir round trips sequenciais N+1 no banco.
- **Implementação:** Modele a progressão de estágios via structs Rust distintas (`RawRequest -> ResolvedShop -> ProductEndpointInput`) e una leituras independentes de forma concorrente para que o cliente de IO escopado por requisição as agrupe em um único lote para a réplica.

```text
// Stage 1 -> Stage 2 -> Endpoint Input (Parse, Don't Validate)
struct ResolvedShop { shop_id: ShopId, currency: Currency }

// Endpoint receives ONLY its declared inputs -> exact cache-key provenance
struct ProductPageInput {
    shop: ResolvedShop,
    country: CountryCode,
    handle: ProductHandle,
}

async fn render_product(io: &RequestIoClient, input: ProductPageInput) -> Html {
    // GOOD: concurrent futures yield to scheduler -> coalesced into 1 multi-statement RT
    let (product, fx_rate, theme) = tokio::join!(
        io.load_product(input.shop.shop_id, &input.handle),
        io.load_fx_rate(input.shop.currency, input.country),
        io.load_theme(input.shop.shop_id),
    );
    // BAD (blocked by code checker + IO round-trip spec):
    // let product = io.load_product(...).await;
    // let fx_rate = io.load_fx_rate(...).await; // breaks batching!
    render_liquid_vm(&theme, &product, fx_rate)
}
```

- **Resultado:** Qualquer agente que tente ler `shop` cedo demais ou puxar um header não declarado recebe erro imediato de compilação; awaits sequenciais falham no checador estático e na spec de round trips.

### Como Aplicar Passo a Passo

1. Refatore middlewares de requisição que mutam um contexto global sem tipo para estágios tipados unidirecionais onde cada estágio produz uma nova struct fortemente tipada.
2. Exija que cada handler de endpoint declare sua struct exata de entradas (eliminando leituras livres de headers/cookies) e derive chaves de cache diretamente dessa struct.
3. Direcione todas as leituras de réplica por um único cliente de IO coalescido por requisição que cede controle na primeira leitura e envia lotes multi-statement sem misturar requisições.
4. Adicione um lint estático bloqueando chamadas `.await` sequenciais em futures de IO independentes e valide a contagem máxima de round trips dentro das specs ponta a ponta.

- **Onde usar:** Renderizadores web com alto fanout, agregadores GraphQL/BFF e serviços construídos com agentes onde guardrails em tempo de compilação e batching automático protegem correção e latência.
- **Quando evitar:** Endpoints CRUD simples que executam uma única busca por chave primária onde um scheduler de coalescência e cache preventivo de planos adicionam complexidade sem cortar round trips.
- **Verificação:** Confirme que referenciar um campo de estágio ainda não resolvido falha na compilação, e verifique nas specs locais que 6 leituras independentes à mesma réplica executam em <=2 round trips no banco.

### Trade-Offs

- **Estágios de requisição tipados em compilação vs. contexto dinâmico flexível?** Estágios tipados exigem encanamento explícito sempre que um endpoint precisa de uma nova entrada, mas eliminam dependências ocultas de headers, tornam chaves de cache comprovadamente completas e guiam agentes de IA mecanicamente.
- **Reuso preventivo de planos de consulta vs. carregamento estritamente sob demanda?** O reuso preventivo de planos esconde latência de IO disparando lotes cedo antes de o template chegar a cada seção, ao pequeno custo de buscar ocasionalmente um dado extra quando um ramo dinâmico diverge de renderizações anteriores.

### Erros Comuns e Anti-Padrões

- Manter um objeto de requisição global sem tipo em uma reescrita, deixando agentes lerem headers/cookies silenciosamente e quebrarem invariantes de cache.
- Confiar em um batcher automático de IO sem lint contra chamadas `.await` sequenciais — o que serializa silenciosamente os lotes de volta em N+1 round trips.

### Conexões no Cérebro

- **[confirms] philosophy-design** (define-errors-out-of-existence): Materializa o princípio de Ousterhout via sistema de tipos do Rust: pedir uma loja ainda não resolvida ou um header não declarado não é erro de runtime a capturar — é irrepresentável.
- **[extends] philosophy-design** (designing-for-performance): Estende o design limpo de performance no caminho crítico com compilação SSA de templates, vetorização de loops, coalescência multi-statement por requisição e orçamentos de round trips travados nas specs.

---

## 5. Reconstruindo a Segurança de Workers em Rust Multi-Thread: Breakers Binomiais e Pressão pela Lei de Little

- **Seção original:** Scale and resiliency: Circuit breakers & Admission Control
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-rust-storefront-renderer#multi-threaded-resiliency-and-control

> **Em linguagem simples:** Os workers pre-fork do Ruby davam limites de concorrência e circuit breakers Semian por worker de graça; migrar para um único processo Rust multi-thread por pod Kubernetes quebrou essas regras. A Shopify substituiu breakers de contagem fixa por um teste estatístico binomial invariante a volume, adicionou controle de admissão por slots+fila com limite por loja e descarte 503, e guiou o autoscaling do Kubernetes com um sinal de `pressure` pela Lei de Little que conta tráfego recusado.

### Teoria Completa e Raciocínio

Enquanto os agentes de IA fechavam a paridade funcional spec por spec, os engenheiros da Shopify tocaram uma trilha paralela de infraestrutura que disparou na semana de pico do trabalho de paridade. O desafio central era uma mudança de paradigma de concorrência: cada pod Kubernetes em Ruby rodava muitos **processos worker pre-fork**, cada um renderizando apenas uma página por vez. Essa arquitetura limitava implicitamente a concorrência de conexões ao banco, isolava falhas por worker e calibrava regras por processo. Já o renderizador Rust roda como **um único processo multi-thread por pod Kubernetes** servindo muitas requisições simultâneas — fazendo com que todas as travas calibradas para um worker deixassem de valer.

Os circuit breakers escancararam isso na hora. No Ruby, cada worker mantinha um breaker por shard de banco via **Semian** (biblioteca open-source de resiliência da Shopify) que abria após um número fixo de erros em uma janela. Copiar essa regra de contagem fixa para o Rust falhou porque um único processo Rust multi-thread carrega o tráfego de dezenas de antigos workers Ruby, fazendo a contagem fixa abrir cedo demais sob alto volume ou tarde demais sob volume baixo. A Shopify trocou a contagem fixa por um **teste binomial unilateral** por shard de banco (compartilhado por todas as requisições do processo), além de um **watchdog de memória** para rotacionar pods quando necessário. O breaker abre quando observar `k` falhas nas `n` requisições mais recentes seria estatisticamente improvável ao nível de confiança `γ` caso a taxa real de erro do shard estivesse igual ou abaixo de um teto saudável `c`: `∑_{i=k}^{n} binom(n, i) * c^i * (1 - c)^(n - i) <= 1 - γ`. Antes de bloquear tráfego real, a nova regra rodou em **modo shadow** ao lado da antiga em produção até provar estabilidade em escala.

Para substituir o teto de concorrência de conexões que os workers Ruby davam automaticamente, o Rust introduziu **controle de admissão** explícito: um número fixo de slots de concorrência `C` atrás de uma fila curta. O tamanho da fila define o limite superior antes de, no pior caso, aplicar **load shedding com HTTP 503**. Para conter vizinhos barulhentos em flash sales, cada loja individual pode ocupar no máximo uma **fração fixa dos slots ativos e das posições de fila**. Em vez de replicar os bulkheads por shard do Ruby, a Shopify adotou um **pool limitado de conexões** no qual qualquer timeout de espera conta como falha no circuit breaker binomial daquele shard.

Por fim, o autoscaling tradicional baseado apenas em CPU ou ocupação quebra sob controle de admissão porque um pod saturado descartando com 503 trava seus slots ocupados em 100% e oculta se está sobrecarregado em 1,1× ou 5×. A Shopify criou um sinal `pressure` baseado na **Lei de Little** medindo quanto trabalho o processo está sendo solicitado a fazer como múltiplo de sua capacidade: `pressure = max(CPU, (λ · S) / C)`, onde `λ` é a taxa de chegada de renderizações, `S` é o tempo médio em que uma renderização segura um slot e `C` é o total de slots. Reescrito operacionalmente como `(λ · S) / C = (busy slots / C) × (arrivals / admissions)`, o segundo fator vale `1` quando toda chegada é admitida — mas assim que o controle de admissão recusa requisições, `arrivals / admissions` cresce proporcionalmente acima de `1` porque **requisições recusadas continuam contando na pressão**. O autoscaler do Kubernetes redimensiona rapidamente cada pool de pods com base na pressão média do pool.

### Princípio e Regra

- **Use Breakers Invariantes a Volume e Scaling por Pressão Que Conta Descarte:** Ao consolidar workers pre-fork em processos multi-thread, troque contagens fixas de erro por breakers binomiais estatísticos por shard, aplique tetos de slots/fila por tenant com descarte 503 e inclua requisições recusadas na pressão de autoscaling pela Lei de Little. *(Testes estatísticos de taxa de falha se adaptam suavemente de 10 a 100.000 req/s, tetos por tenant isolam picos de flash sale e contar chegadas recusadas mantém o autoscaling proporcional à demanda real durante sobrecarga.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- O trabalho de infraestrutura disparou na semana de pico da paridade; pods Ruby usavam workers multi-processo pre-fork (1 página cada), enquanto o Rust roda um processo multi-thread por pod Kubernetes servindo várias requisições simultâneas.
- Workers Ruby mantinham circuit breakers por shard via Semian (open-source) abrindo após contagem fixa de erros; copiar a regra literalmente falhou no Rust multi-thread.
- Substituído por teste binomial unilateral compartilhado por shard: `∑_{i=k}^{n} binom(n, i) c^i (1 - c)^(n - i) <= 1 - γ` (abre quando `k` falhas em `n` requisições recentes são improváveis à confiança `γ` dado o teto `c`), validado em shadow mode antes de bloquear; acompanhado por watchdog de memória para rotacionar pods.
- O controle de admissão usa slots fixos `C` atrás de fila curta limitando o pior caso antes de descartar com 503; lojas individuais ficam limitadas a uma fração fixa de slots ocupados e posições na fila contra vizinhos barulhentos.
- Os bulkheads por shard do Ruby foram substituídos por um pool limitado de conexões onde timeouts de espera contam para o breaker binomial do shard.
- Sinal `pressure` do autoscaler pela Lei de Little: `pressure = max(CPU, (λ · S) / C)` = `max(CPU, (busy slots / C) × (arrivals / admissions))`; requisições recusadas pela admissão continuam contando na pressão, e o Kubernetes escala cada pool pela pressão média.

**O que inferimos para engenharia:**
- Como o p-valor da cauda superior binomial depende apenas de `(n, k, c, γ)`, pré-computar limiares `k_min(n)` para buffers circulares torna a avaliação do breaker O(1) por requisição no caminho quente.
- Alimentar timeouts de espera do pool de conexões diretamente no breaker binomial do shard impede que shards degradados (latência alta sem reset TCP) sequestrem silenciosamente todos os slots de outros tenants.

*A checagem do limiar binomial e o cálculo de pressão pela Lei de Little em Rust abaixo são implementações originais codificando diretamente as fórmulas exatas publicadas no artigo da Shopify.*

### Exemplo Prático (Exemplo Criado para Ensino): Breaker Binomial por Shard + Calculadora de Pressão pela Lei de Little com Load Shedding

- **Cenário:** Um pod Rust multi-thread com `C = 64` slots enfrenta ao mesmo tempo um shard de banco degradado (timeouts crescendo no pool) e um pico súbito de 4× nas chegadas onde o controle de admissão começa a retornar 503.
- **Implementação:** Avalie a cauda superior binomial unilateral contra o teto `c` e confiança `gamma` a cada erro/timeout do shard, e publique `pressure = max(cpu, (busy / C) * (arrivals / admissions))` a cada intervalo de métricas.

```text
// 1. One-sided binomial breaker: open iff P(X >= k | n, c) <= 1 - gamma
fn should_open_breaker(n: u32, k: u32, ceiling_c: f64, gamma: f64) -> bool {
    if k == 0 || n == 0 { return false; }
    let mut tail_prob = 0.0;
    for i in k..=n {
        tail_prob += binom_pmf(n, i, ceiling_c);
    }
    tail_prob <= (1.0 - gamma)
}

// 2. Little's Law autoscaler pressure (counts refused 503 arrivals!)
fn compute_pressure(cpu_util: f64, busy_slots: f64, total_slots: f64,
                    arrivals: f64, admissions: f64) -> f64 {
    let slot_util = busy_slots / total_slots;
    let demand_ratio = if admissions > 0.0 { arrivals / admissions } else { arrivals.max(1.0) };
    cpu_util.max(slot_util * demand_ratio)
}
// Example: 64/64 busy slots, 200 arrivals, 50 admissions -> pressure = 1.0 * 4.0 = 4.0x!
```

- **Resultado:** Pods de alto volume param de abrir breakers em falso com taxas normais de erro, enquanto o Kubernetes enxerga imediatamente pressão de `4.0x` durante o load shedding e escala o pool em vez de estacionar em 1.0.

### Como Aplicar Passo a Passo

1. Audite toda garantia implícita de segurança fornecida pelos workers pre-fork (concorrência de conexões, janelas de erro por worker, reciclagem contra vazamento de memória) antes de subir o substituto multi-thread.
2. Substitua circuit breakers de contagem fixa por um teste binomial por dependência calibrado com teto `c` e confiança `γ`, validando em shadow mode antes de ativar o bloqueio.
3. Adicione controle explícito de admissão por slots + fila curta com tetos por tenant, descarte 503, pool limitado de conexões alimentando timeouts no breaker e watchdog de memória para rotacionar pods.
4. Alimente o HPA/autoscaling com `pressure = max(CPU, (busy_slots / C) * (arrivals / admissions))` para que chegadas recusadas amplifiquem o sinal de escala proporcionalmente.

- **Onde usar:** Serviços multi-tenant assíncronos/multi-thread de alta vazão (Rust, Go, JVM, Node) substituindo frotas pre-fork em Ruby, Python ou PHP atrás de autoscalers Kubernetes.
- **Quando evitar:** Ferramentas internas de baixo tráfego ou jobs batch single-tenant em que orçamentos simples de retry e scaling por CPU já absorvem bem as variações de pico.
- **Verificação:** Sob sobrecarga sintética (3× a capacidade de slots), verifique se 1 tenant barulhento é limitado enquanto outros seguem saudáveis, se `pressure` reporta ~3,0× em vez de travar em 1,0 e se injetar timeouts em um shard abre apenas o breaker binomial daquele shard.

### Trade-Offs

- **Pool limitado de conexões + feedback de timeout no breaker binomial vs. bulkheads rígidos por shard?** Um pool limitado elimina conexões ociosas fragmentadas entre shards e aproveita melhor a capacidade em picos desbalanceados de flash sale, enquanto alimentar timeouts no breaker binomial por shard continua isolando shards defeituosos rapidamente.
- **Fila curta de admissão + load shedding 503 cedo vs. fila longa absorvendo picos?** Filas curtas sacrificam uma pequena fração de picos extremos com 503, mas evitam empilhamento catastrófico de latência de cauda e tempestades de retry enquanto elevam `pressure` imediatamente para o Kubernetes escalar a tempo.

### Erros Comuns e Anti-Padrões

- Copiar limiares de circuit breaker por contagem fixa literalmente de workers pre-fork para um processo multi-thread que atende 20×–100× mais requisições concorrentes.
- Fazer autoscaling apenas por CPU ou ocupação de slots quando o controle de admissão descarta excesso de tráfego — mascarando sobrecarga severa e impedindo o cluster de subir novos pods.

### Conexões no Cérebro

- **[updates] fundamentos-arq** (measuring-and-governing-architecture-characteristics): Fornece controles matemáticos concretos de observabilidade e resiliência (breakers binomiais por shard e pressão pela Lei de Little) para governar elasticidade e tolerância a falhas em serviços multi-thread no Kubernetes.
- **[extends] pragmatic-programmer** (concurrency): Mostra como mudar o modelo de concorrência (processos pre-fork para pods multi-thread assíncronos) expõe limites ocultos de recursos compartilhados que precisam ser redesenhados desde os primeiros princípios.

---

## 6. Testes de Batalha em Produção, Virada Reversível no Envoy e Prova de Zero Incidentes na BFCM

- **Seção original:** Mirroring and simulation, The ramp, Black Friday week & Closing the loop
- **URL:** https://software-engineering-brain.vercel.app/pt/articles/shopify-rust-storefront-renderer#battle-testing-ramp-and-bfcm-proof

> **Em linguagem simples:** Specs sozinhas não provam resiliência em escala. A Shopify espelhou mais de 50 milhões de requisições de produção pelo Envoy, checou modelos TLA+ em até 9 milhões de estados, executou testes de escala, injeção de falhas, Game Days com SREs e ensaios intencionais de failover antes de migrar tráfego por regras Envoy com afinidade de sessão — entregando 80 bilhões de requisições na Black Friday (~350B em 5 dias) com zero incidentes e carregamento até 3× mais rápido.

### Teoria Completa e Raciocínio

Para validar circuit breakers, controle de admissão e autoscaling sob picos reais de produção, a Shopify foi muito além das specs de paridade com testes de batalha em múltiplas camadas. Usando **espelhamento de requisições no Envoy**, o Ruby continuava respondendo normalmente aos compradores enquanto cópias de requisições read-only eram despachadas para o Rust. Mais de **50 milhões de requisições espelhadas** revelaram falhas operacionais que specs locais jamais enxergariam: breakers abrindo cedo ou tarde demais, autoscaling subindo devagar ou rápido demais, retries ausentes e outros guardrails sob carga. Os testes de carga começaram na **Semana 7**, seguidos pelo primeiro **teste de escala em toda a empresa na Semana 8** — ambos concluídos *antes de qualquer loja migrar*. Para modos raros de falha concorrente, o time construiu uma **suíte de injeção de falhas**, verificou **modelos formais em TLA+** dos principais designs concorrentes em **até nove milhões de estados** e conduziu um **Game Day** ensaiando protocolos de recuperação junto aos SREs.

Cada movimentação de tráfego real era uma regra de roteamento publicada no control plane do Envoy combinando **rota, conjunto de lojas e fração de sessões de compradores**. Antes de migrar qualquer tráfego, validaram um **kill-switch** de emergência. Um hash da sessão de cada comprador fixava-o de forma consistente em um único renderizador para evitar estado misto, enquanto carrinhos e sessões compartilhados garantiam **segurança total de rollback** — devolver um comprador ao Ruby preservava ambos intactos. O canary começou na **Semana 9** com as primeiras lojas e frações de sessão, avançando para coortes maiores até ficar claro que **ir com tudo para o Rust** era mais seguro do que operar dois renderizadores paralelos por tempo indeterminado. Na **Semana 11**, durante o segundo teste de escala corporativo, o time executou propositalmente um failover do Rust para o Ruby e de volta para ensaiar a recuperação. Na **Semana 12**, as maiores lojas migraram, colocando a maior parte do tráfego em Rust antes mesmo da semana da Black Friday.

Os resultados da Black Friday / Cyber Monday (BFCM) comprovaram os três mecanismos sob um dos maiores picos de comércio da internet. Os lojistas venderam **US$ 7,6 bilhões** apenas na Black Friday (pico de **US$ 6,8 milhões por minuto**) e **US$ 18,1 bilhões** na BFCM para **mais de 94 milhões de compradores**. Entrando no fim de semana com **>34.000 specs aprovadas**, **>1 bilhão de comparações ao vivo** contra o Ruby e **>60 bilhões de requisições/dia**, o renderizador Rust serviu **80 bilhões de requisições na Black Friday** e ultrapassou **1 milhão de requisições por segundo** pela primeira vez. No minuto de abertura de uma das maiores flash sales da temporada, uma única loja disparou **49×** o tráfego de dez minutos antes em milhões de requisições — e o Rust sustentou **18 milissegundos de mediana de resposta**. Na frota, o Rust reduziu a CPU para **menos da metade**, a memória para **cerca da metade**, a mediana de resposta do servidor em **48%** e o p90 de páginas renderizadas do zero em **~40%**. Como as leituras da LiquidVM foram unificadas em um único runtime sem garbage collector nem interpretador Ruby, os ganhos chegaram aos compradores em cada etapa do carregamento, entregando **FCP e LCP até 3× mais rápidos no navegador** para vários dos maiores lojistas (ilustrado pela mediana de cinco carregamentos em tela de celular).

Ao refletir sobre quando uma reescrita está 'testada o suficiente' para rodar em escala, Martel rejeita a cobertura bruta de testes como indicador fraco de detecção de falhas. Em vez disso, a Shopify perguntou como cada classe de defeito poderia vazar e escolheu um instrumento específico para barrá-la — combinando métodos formais como TLA+ com três pilares principais: (1) o **framework de specs** (paridade local rápida + backlog minerado de testes e produção impedindo regressões, no qual comparações com tráfego de produção revelaram requisitos que os testes portados não cobriam — algo semelhante ao que os engenheiros da Anthropic descobriram de forma independente ao migrar sua Messages API para Rust), (2) a **arquitetura pit-of-success** (falhando comportamento inválido na compilação) e (3) **simulação e shadowing em produção** (transformando o ramp final em uma nota de rodapé frente ao que já fora validado em escala). Doze semanas após passar suas primeiras 20 specs, o Rust atravessou **~350 bilhões de requisições em cinco dias** na BFCM **sem um único incidente**, tornando-se a maior aplicação voltada a compradores da Shopify.

### Princípio e Regra

- **Ensaie Escala, Falha e Rollback Até Que a Virada Seja uma Nota de Rodapé:** Empilhe espelhamento read-only no Envoy, verificação formal de concorrência (TLA+), injeção de falhas, Game Days com SREs e ensaios reais de failover sobre roteamento reversível fixado por sessão antes de migrar tenants críticos. *(Specs comportamentais não revelam bugs distribuídos sob sobrecarga, e planos de rollback nunca testados falham no pânico; ensaiar escala e failover transforma a virada de alta temporada em operação de rotina.)*

### Proveniência (Fatos do Autor vs. Inferências)

**O que o autor afirma (fonte primária):**
- Espelhamento read-only no Envoy enviou >50 milhões de requisições espelhadas ao Rust, detectando breakers mal calibrados, autoscaling lento/rápido demais e retries ausentes.
- Linha do tempo: Semana 7 testes de carga, Semana 8 primeiro teste de escala corporativo (antes de mover qualquer loja), suíte de injeção de falhas, modelos TLA+ checados em até 9 milhões de estados e Game Day com SREs.
- Regras no control plane do Envoy combinavam rota, conjunto de lojas e fração de sessões; kill-switch pré-validado; afinidade por hash de sessão evitava estado misto; carrinhos e sessões compartilhados garantiam rollback seguro.
- Linha do tempo do ramp: Semana 9 canary das primeiras lojas e sessões -> decisão de ir com tudo para Rust -> Semana 11 segundo teste de escala falhando intencionalmente Rust para Ruby e de volta -> Semana 12 maiores lojas migradas.
- Escala e performance BFCM: US$ 7,6B na Black Friday (pico de US$ 6,8M/min), US$ 18,1B na BFCM (>94M compradores); entrada com >34.000 specs, >1B comparações ao vivo com Ruby, >60B req/dia; 80B req na Black Friday, marca de >1M req/s; ~350B req em 5 dias com zero incidentes.
- Pico de flash sale: salto de 49× em uma loja em 1 minuto (milhões de requisições) com 18 ms de mediana; eficiência <metade da CPU, ~metade da memória, -48% na mediana do servidor, ~-40% no p90 de renderizações novas; FCP e LCP até 3× mais rápidos.
- Cobertura sozinha não tem forte correlação com detecção de falhas; foco nos 3 mecanismos (framework de specs — cujas comparações com tráfego de produção revelaram requisitos perdidos pelos testes portados, em paralelo ao que engenheiros da Anthropic encontraram ao migrar a Messages API para Rust — arquitetura pit-of-success e testes de batalha/shadowing em produção) mais métodos formais como TLA+.

**O que inferimos para engenharia:**
- Decidir ir 'com tudo' em vez de manter dois renderizadores em paralelo permanentemente elimina a deriva de manutenção dupla e corta pela metade a carga cognitiva operacional antes do pico.
- Comparar o uso de TLA+ na Shopify (focado especificamente nos designs concorrentes críticos de resiliência até 9M de estados) com o ART-02 (Dan Luu) mostra onde métodos formais realmente compensam: protocolos concorrentes estreitos delimitados por humanos, e não prompts genéricos de 'use TLA+'.

*O playbook de testes de batalha e virada de 12 semanas abaixo é um checklist original codificando a escada de verificação das Semanas 7–12 e a matriz defeito-para-instrumento da Shopify.*

### Exemplo Prático (Exemplo Criado para Ensino): Matriz Defeito-para-Instrumento e Escada de Virada Pré-Pico (Semanas 7–12)

- **Cenário:** Seu serviço reescrito em Rust passa em 100% dos testes unitários e specs de paridade, e a liderança quer virar 100% do tráfego de produção na segunda-feira antes de um grande evento de vendas.
- **Implementação:** Recuse uma virada direta; execute uma escada em etapas de testes de batalha mapeando cada classe de falha não verificada (corridas concorrentes, breakers sob carga, mecânica de rollback) ao seu instrumento concreto.

```text
DEFECT-TO-INSTRUMENT MATRIX:
  Behavioral / Hyrum quirks  -> Local JSON parity specs + Out-of-band Verifier diffs
  Code / IO regressions      -> Rust typed stages + Lint/Classifier PR checker
  Concurrency state bugs     -> TLA+ model checking (millions of states) + Fault injection
  Breaker / autoscaler bugs  -> Envoy read-only mirroring (50M+ reqs) + Load/Scale tests
  Operational / rollback gap -> Validated kill-switch + SRE Game Day + Live failover drill

STAGED CUTOVER LADDER:
  Stage A (No live traffic) : Envoy read-only mirroring + Load test + Company scale test
  Stage B (Canary)          : Test kill-switch -> Route small tenants + session-hash % share
  Stage C (Rehearsal)       : Intentional live failover (New -> Legacy -> New) under load
  Stage D (All-in)          : Migrate largest tenants -> Retire dual-mode operational risk
```

- **Resultado:** Expõe bugs de autoscaling, retry e failover semanas antes do pico para que migrar os maiores clientes vire uma operação rotineira sem sobressaltos.

### Como Aplicar Passo a Passo

1. Liste cada classe de defeito capaz de causar incidente em produção e associe um instrumento dedicado de verificação em vez de confiar em percentuais de cobertura de código.
2. Ative espelhamento read-only no Envoy para alimentar milhões de padrões reais de tráfego no novo serviço antes de mudar qualquer resposta ao usuário.
3. Modele máquinas de estado concorrentes centrais de resiliência em TLA+, rode injeção de falhas e ensaie protocolos de recuperação com SREs em um Game Day.
4. Valide o kill-switch de roteamento, fixe sessões de compradores por hash sobre estado compartilhado de sessão/carrinho e execute um ensaio real de failover (Novo -> Antigo -> Novo) antes de migrar os maiores clientes.

- **Onde usar:** Viradas de alto tráfego, lançamentos pré-alta temporada e migrações de missão crítica onde confiabilidade com zero incidentes é obrigatória.
- **Quando evitar:** Protótipos internos não críticos onde breves indisponibilidades são aceitáveis e espelhamento no Envoy mais modelagem formal em TLA+ custariam mais que o impacto de um incidente.
- **Verificação:** Confirme que acionar o kill-switch reverte 100% do tráfego de forma limpa sem perda de carrinhos/sessões durante um teste de escala ao vivo, e que o tráfego espelhado não dispara breakers descalibrados.

### Trade-Offs

- **Ir com tudo para o novo renderizador vs. manter divisão permanente 50/50 entre dois runtimes?** Depois que segurança de rollback e failover em escala foram ensaiados, ir com tudo elimina o imposto operacional de gerenciar dois modos de falha e dois pools de autoscaling lado a lado durante eventos de pico.
- **Model checking TLA+ focado em protocolos concorrentes vs. tentar verificar formalmente o app inteiro?** Aplicar TLA+ estritamente nos designs concorrentes críticos de resiliência (checando até 9M de estados) captura corridas raras com baixo custo enquanto specs de paridade cobrem os 140 endpoints de regra de negócio.

### Erros Comuns e Anti-Padrões

- Igualar altos percentuais de cobertura de testes ou specs locais verdes à prontidão de produção sob picos de 49× em flash sales.
- Construir um kill-switch de roteamento e plano de rollback no papel sem nunca ensaiar um failover intencional ao vivo sob carga.

### Conexões no Cérebro

- **[updates] ai-engineering** (evaluate-ai-systems): Mostra que avaliar sistemas de produção gerados por IA exige uma pilha multi-instrumento de verificação (specs de paridade + checadores estático/classificador + TLA+ + espelhamento em produção), nunca cobertura única.
- **[confirms] dan-luu-agentic-testing** (formal-methods-superficial-use): Confirma por que métodos formais como TLA+ brilham quando delimitados por humanos a designs concorrentes críticos em vez de entregues genericamente a agentes sem guia.

---

## Diagramas e Modelos Visuais

### Figure 1 (Closed-Loop Software Factory Synthesis) — A Fábrica Fechada de Reescrita com Agentes da Shopify

- **O que mostra:** Como duas fontes desacopladas de specs (~50% testes Ruby minerados via AST Prism + ~50% diffs de produção do Verifier fora de banda filtrados por Ruby-passa/Rust-falha) alimentam uma fila JSON `known_failure` processada por agentes paralelos coordenados pelo Usenet e filtrada por testes locais em subsegundo, checagem em duas fases e revisões independentes.
- **Como ler:** Comece pelas duas entradas de specs no topo convergindo para o backlog estrito `known_failure`, acompanhe um agente reservando caminhos sem sobreposição no Usenet, iterando localmente em milissegundos, passando pelo gate de PR em duas fases (~1h de mediana para merge) e realimentando o Verifier fora de banda com os builds implantados.
- **Insight central:** Desacoplar a descoberta lenta de diffs de produção da execução local de specs em subsegundo permitiu escalar de 20 specs passando até >34.000 specs e ~20.000 PRs mesclados em 12 semanas.

```text
  [Ruby Integration Tests]                  [Production Traffic + Envoy]
             |                                           |
     Prism AST Mining                           Out-of-Band Verifier
   + Live Ruby Recording                       (Keep ONLY: Ruby PASS
   + Agent Test Reduction                       AND Rust FAIL diffs)
        (~50% specs)                                (~50% specs)
             \                                           /
              v                                         v
       +-------------------------------------------------------+
       |     SHARED JSON SPEC LIBRARY (20 -> 34,000+ specs)    |
       |  Given(DB patch) -> When(steps) -> Then(checks+fx)    |
       |  Strict `known_failure` (passes while marked = FAIL)  |
       +---------------------------+---------------------------+
                                   |
                                   v
       +-------------------------------------------------------+
       |  USENET BOARD (Week 3): Claim specs + expected paths  |
       |  (Check live path overlap; claim lapses without post) |
       +---------------------------+---------------------------+
                                   |
                                   v
       +-------------------------------------------------------+
       |  PARALLEL AGENT FLEET (Local DB + Rust test < 1 sec)  |
       |  Implement -> Pass locally -> Strip `known_failure`   |
       +---------------------------+---------------------------+
                                   |
                                   v
       +-------------------------------------------------------+
       |  PR GATE (~1h median merge | ~20,000 PRs in 90 days)  |
       |  1. All passing specs in CI   3. Small LLM Classifier |
       |  2. Deterministic diff lints  4. Independent AI Review|
       +---------------------------+---------------------------+
                                   |
                                   +----> Deploy Rust -> Back to Verifier
```

### Figure 2 (Multi-Threaded Rust Pod & Envoy Topology) — Pod Rust Multi-Thread em Processo Único: Admissão, Pipeline Pit-of-Success e Breakers Binomiais

- **O que mostra:** O ciclo completo de uma requisição em produção desde o roteamento fixado por sessão e espelhamento no Envoy, passando por controle de admissão em slots/fila, autoscaling por pressão pela Lei de Little, estágios tipados, LiquidVM em SSA, IO coalescido multi-statement e circuit breakers binomiais por shard.
- **Como ler:** Siga o tráfego da esquerda para a direita atravessando o Envoy (afinidade + kill-switch + espelho read-only) até um pod Rust multi-thread: note como descartes 503 alimentam o sinal de pressão do autoscaler para cima enquanto timeouts do pool de banco realimentam o breaker binomial compartilhado de cada shard.
- **Insight central:** Todo guardrail implícito perdido ao sair dos workers pre-fork do Ruby é reconstruído explicitamente dentro do pod multi-thread — enquanto tipos em compilação e IO coalescido eliminam FFI e N+1.

```text
                     +--> [Legacy Ruby Pods] (Shared carts/sessions; instant kill-switch)
                     |
[Buyer] -> [ENVOY] --+-- (session-hash pin + 50M+ read-only mirror)
                     |
                     v
+================== ONE MULTI-THREADED RUST POD (Memory Watchdog) =================+
|                                                                                  |
|  [ADMISSION CONTROL: Slots C + Short Queue + Per-Shop Cap] ---overflow---> 503   |
|           |                                                      |               |
|           | (admitted)       pressure = max(CPU, (busy/C)*(arr/adm)) --> [K8s]   |
|           v                                                                      |
|  [TYPED STAGES: Parse, Don't Validate] -> [ENDPOINT INPUT STRUCT (exact inputs)] |
|           |                                                                      |
|           v                                                                      |
|  [LIQUIDVM: Rust Traits + SSA + 6 Passes (dead-branch + loop vectorization)]     |
|           |                                                                      |
|           v                                                                      |
|  [SINGLE COALESCING IO CLIENT: 6 stmts -> 2 multi-stmt RTs + Preemptive Plans]   |
|           |                                                                      |
|           v                                                                      |
|  [BOUNDED CONN POOL] --(wait timeout)--> [PER-SHARD BINOMIAL BREAKER (n,k,c,γ)]  |
+==================================================================================+
```

## Renderizador Ruby Legado vs. Loop Apenas no Verifier vs. Storefront Rust Unificado e Fábrica de Agentes

| Dimensão | Ruby Legado + Liquid-C (Pre-Fork) | Loop Inicial Apenas no Verifier | Renderizador Rust Unificado + Fábrica Fechada |
| --- | --- | --- | --- |
| Runtime e Fronteira FFI | LiquidVM Rust dentro do Ruby; ~50% CPU em FFI + modelo de objetos/GVL; >1/3 espera de IO | Candidato em Rust sem verificação local nas 5 camadas | Runtime Rust unificado: objetos Liquid atrás de traits, SSA + 6 passes, zero saídas FFI |
| Loop de Feedback de Verificação | Suíte de integração Ruby + Verifier fora de banda em deploys | Deploy de >40 minutos por tentativa; teia de diffs HTML para agrupar | Specs JSON locais em fração de segundo (34.000+) + `known_failure` estrito + Verifier fora de banda |
| Estado de Requisição e Batching IO | Objeto global sem tipo; listas manuais de reuso em cache; IO dividido | Ports ad-hoc vulneráveis a helpers duplicados e awaits sequenciais | Estágios tipados ('parse, don't validate'), structs por endpoint, IO coalescido multi-stmt (6->2 RTs) |
| Concorrência e Resiliência | Workers multi-processo pre-fork; breakers Semian de contagem fixa e bulkheads por shard | Copiar breakers de contagem fixa quebrou sob volume multi-thread | Pod multi-thread: breakers binomiais por shard, slots/fila + limite por loja, watchdog de memória |
| Autoscaling e Resultado BFCM | Ganhos estagnados após >20% de redução anterior em Ruby/GC | Velocidade inviável para 140 endpoints antes da BFCM | `pressure` pela Lei de Little (conta 503s); 80B reqs na BF, <50% CPU, -48% p50, até 3× FCP/LCP, 0 incidentes |

## O Que Muda nos Livros Fundamentais (Evidência 2026)

- **[UPDATES] legacy-code#characterization-tests** (2026-12-08): Atualiza os Testes de Caracterização de Feathers para a era dos agentes de IA: a Shopify compilou 20 anos de desvios da Lei de Hyrum em >34.000 specs JSON Given-When-Then agnósticas de linguagem (~50% mineradas via AST Prism de testes Ruby, ~50% destiladas de diffs de produção do Verifier fora de banda) com `known_failure` estrito, reduzindo o feedback de >40 minutos para milissegundos.
- **[UPDATES] arch-hard-parts#architectural-decomposition** (2026-12-08): Atualiza a regra clássica de 'nunca reescreva do zero' com um estudo de caso de 2026 em produção: combinar Strangler Fig no Envoy (afinidade por hash de sessão, carrinho/sessão compartilhados, kill-switch pré-testado, ensaios de failover ao vivo) com uma fábrica fechada de agentes permitiu substituir um renderizador Ruby de milhões de linhas em 90 dias atendendo 80B de requisições na Black Friday com zero incidentes.
- **[CONFIRMS] philosophy-design#define-errors-out-of-existence** (2026-12-08): Confirma a tese de design de Ousterhout em bases de IA em alta velocidade (~20.000 PRs em 90 dias): lints e revisões pós-escrita só pegam erros tarde demais, enquanto uma arquitetura 'pit of success' (estágios tipados aplicando 'parse, don't validate', structs explícitas por endpoint e fronteiras via traits Rust) faz código errado dos agentes falhar na compilação.
- **[UPDATES] ai-engineering#evaluate-ai-systems** (2026-12-08): Demonstra em escala de 80B req/dia que cobertura sozinha tem fraca correlação com detecção de falhas: colocar em produção um sistema construído por agentes exigiu casar cada classe de defeito a um instrumento específico — specs de paridade em subsegundo, lints determinísticos + pequeno classificador binário no PR, TLA+ (9M de estados), >50M de requisições espelhadas e ensaios ao vivo de failover.
