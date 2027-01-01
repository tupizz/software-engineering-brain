# SAHP Capítulo 11: Gerenciando Fluxos de Trabalho Distribuídos

- **Livro:** Arquitetura de Software: As Partes Difíceis (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edição:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Páginas:** pp. 299–322 (PDF 317–340)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts/ch11-managing-distributed-workflows
- **Cobertura do Ledger:** 28 extracted, 4 merged, 0 skipped (32/32 accounted; pending Step 4 blind exam)

> **Resumo direto:** Nunca use absolutos em arquitetura: Orquestração (mediador por workflow, nunca um ESB global) e Coreografia (pares ensaiados sem maestro) são trade-offs exatamente espelhados (Tabelas 11-1 e 11-5). Caminhos felizes favorecem a aparência da coreografia, mas erros multiplicam links entre pares e exigem escolha explícita de gestão de estado (Front Controller, Coreografia Sem Estado ou Stamp Coupling). Como escolhas de implementação nunca reduzem acoplamento semântico — só o pioram —, a utilidade da orquestração cresce linearmente com a complexidade do fluxo (Figura 11-14), fundamentando o ADR-12 da Sysops Squad.

## §11.1 · Estilo de Comunicação por Orquestração: Mediadores por Workflow e Recuperação de Erros (pp. 299–306)

> **Ideia simples:** Nunca use absolutos em arquitetura de software ('sempre use coreografia' é armadilha!). Coordenação é uma das três dimensões do acoplamento dinâmico de quanta (Figura 11-1). A orquestração usa um mediador dedicado por workflow — NUNCA um ESB global — para gerenciar estado, retentativas e recuperação de erros em múltiplos passos sem multiplicar links entre serviços de domínio, trocando parte de responsividade, tolerância a falhas, escalabilidade e desacoplamento.

Saga de Abertura Sysops Squad (Terça, 15 de fevereiro, 14:34, p. 299): Austen entra no escritório de Logan animado para redigir um ADR impondo 'apenas coreografia' por causa do desacoplamento. Logan o freia com a máxima de seu mentor: 'Nunca use absolutos ao falar de arquitetura, exceto ao falar de absolutos'. O Capítulo 11 aprofunda o eixo Coordenação do acoplamento dinâmico (Figura 11-1) em suas duas topologias fundamentais: Orquestração (com maestro/mediador) e Coreografia (sem mediador, Figura 11-2).

Topologia da Orquestração (pp. 301–302, Figura 11-3): Como um regente sincronizando músicos, um orquestrador (mediador) gerencia estado do workflow, caminhos opcionais, tratamento de erros, retentativas e notificações sem carregar comportamento de domínio alheio ao fluxo. Crucialmente, microsserviços usam UM ORQUESTRADOR POR WORKFLOW — nunca um Enterprise Service Bus (ESB) global, que cria um ponto único de acoplamento indesejável.

Exemplo Penultimate Electronics (pp. 302–305, Figuras 11-4 a 11-6): (1) Caminho Feliz (Figura 11-4): Order Placement Orchestrator chama sincronamente (1) Order Placement e (2) Payment (críticos no tempo), e assincronamente (3) Fulfillment e (4) Email Service. (2) Erro Pagamento Rejeitado (Figura 11-5): Payment devolve 'card expired'; o orquestrador dispara payment_rejected assíncrono ao Email Service e atualiza Order Placement (prévia da Fairy Tale Saga(seo)). (3) Erro Item em Back-Order (Figura 11-6): Fulfillment reporta backorder; o orquestrador estorna Payment (explicando por que muitas lojas só cobram no envio!), atualiza Order Placement e envia status de erro. Vantagem estrutural: mesmo erros elaborados exigem ZERO links de comunicação novos além do caminho feliz!

Trade-Offs da Orquestração (pp. 305–306, Tabela 11-1): Quatro vantagens — Fluxo centralizado, Tratamento de erros, Recuperabilidade (retentativas em quedas curtas) e Gestão de estado (estado consultável) — contra quatro desvantagens — Responsividade (gargalo de saltos no mediador), Tolerância a falhas (SPOF salvo redundância extra), Escalabilidade (pontos de coordenação reduzem paralelismo) e Acoplamento entre serviços.

### Princípio: Use Orquestradores por Workflow (Nunca um ESB Global) Quando Caminhos de Erro Dominam
- **Regra:** Restrinja cada orquestrador estritamente a um único fluxo de negócio, mantenha lógica de domínio nos serviços de domínio e combine chamadas síncronas (tempo rígido) com assíncronas (tempo flexível).
- **Por que vale:** Orquestração por workflow absorve compensações e retentativas em vários passos sem adicionar links entre serviços nem recriar o gargalo corporativo de um ESB.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Cita o mentor de Logan: 'Nunca use absolutos ao falar de arquitetura, exceto ao falar de absolutos' (p. 299) e frisa um orquestrador por workflow, NÃO um ESB global (pp. 301–302).
- Percorre caminho feliz, pagamento rejeitado e backorder na Penultimate Electronics (Figs. 11-4 a 11-6) e tabela todas as 4 vantagens vs. 4 desvantagens na Tabela 11-1 (pp. 302–306).

**Inferência:**
- Mesmo em workflows orquestrados, orquestradores em cluster horizontal apoiados em estado durável mitigam as penalidades de SPOF e vazão da Tabela 11-1.

*O comparativo de workflow abaixo sintetiza diretamente as Figuras 11-4 a 11-6 e a Tabela 11-1 de SAHP, pp. 302–306.*

### Exemplo Prático (Criado): Orquestrador Penultimate Electronics: Caminho Feliz vs. Erros de Pagamento e Backorder
- **Cenário:** Tratando criação de pedido, cartão expirado e falta em estoque entre 4 serviços usando um orquestrador por fluxo.
- **Implementação:** Chame Order e Payment sincronamente, Fulfillment e Email assincronamente e reutilize os mesmos links do hub para recuperação de cartão expirado e backorder.

```text
Order Placement Orchestrator (SAHP Figures 11-4 to 11-6, pp. 303–305):
  Happy Path     : 1. Order Placement (sync) -> 2. Payment (sync)
                   -> 3. Fulfillment (async) -> 4. Email (async)
  Card Expired   : Payment returns 'card expired' -> Orchestrator sends:
                   - Order Placement (async update: failed)
                   - Email Service (async: payment_rejected)
  Back-Ordered   : Fulfillment reports (backorder) -> Orchestrator sends:
                   - Payment Service (refund!)
                   - Order Placement (async update: backordered/canceled)
                   - Email Service (async: error status / backorder)
  New links added: ZERO (reuses existing hub-and-spoke connections!)
```

- **Resultado:** Centraliza compensações complexas de erro e consultas de status em um mediador testável sem entrelaçar serviços de domínio.

### Como Aplicar
1. Crie um orquestrador dedicado restrito a um único fluxo de negócio (nunca um ESB corporativo compartilhado).
2. Modele caminhos de erro e borda (pagamento recusado, falta em estoque, timeout) ANTES de escolher a topologia de coordenação.
3. Use chamadas síncronas apenas onde há dependência imediata rígida (ex.: autorização de pagamento) e assíncronas nos demais passos (ex.: entrega, e-mail).
4. Implante instâncias redundantes do orquestrador quando tolerância a falhas contra SPOF for obrigatória.
- **Onde usar:** Workflows complexos de vários passos com erros frequentes, estornos/compensações, retentativas ou consultas centrais de status.
- **Quando NÃO usar:** Workflows simples de altíssima escala e raríssimos erros onde os saltos pelo mediador criam gargalo inaceitável de latência ou escala.
- **Verificação:** O orquestrador contém APENAS coordenação/estado/tratamento de erro — sem vazar regras de domínio — e atende apenas a um único workflow?

### Trade-Offs e Erros Comuns
- **Orquestrador por Workflow vs. Enterprise Service Bus (ESB) Global?** Um ESB global concentra todos os fluxos da empresa em um único gargalo de acoplamento e deploy, enquanto um orquestrador por workflow isola a mediação estritamente aos participantes daquele fluxo.
- [Erro comum] Construir um orquestrador corporativo global / ESB ligando fluxos de microsserviços sem relação.
- [Erro comum] Colocar regras centrais de entidades de domínio dentro do orquestrador em vez dos serviços de domínio.
- [Erro comum] Usar chamadas síncronas em todos os passos orquestrados mesmo quando etapas downstream (entrega, e-mail) não têm urgência imediata.

### Links
- [extends] **arch-hard-parts/ch02-discerning-coupling**: Expande a dimensão Coordenação do acoplamento dinâmico de quanta do Cap. 2 em topologias concretas de workflow.
- [connects] **arch-hard-parts/ch12-transactional-sagas**: Alimenta diretamente os quatro padrões de saga orquestrada do Cap. 12: Epic(sao), Fairy Tale(seo), Fantasy Fiction(aao) e Parallel(aeo).

- **Termos de busca:** orchestration communication style mediator per-workflow orchestrator ESB Penultimate Electronics happy path payment rejected backorder Table 11-1 never use absolutes Logan Austen

---

## §11.2 · Estilo de Coreografia, Acoplamento Semântico vs. de Implementação e Três Padrões de Estado (pp. 306–315)

> **Ideia simples:** A coreografia elimina o orquestrador central para que serviços pares se coordenem como dançarinos ensaiados — entregando máxima responsividade, escalabilidade, tolerância a falhas e desacoplamento no caminho feliz. Porém, condições de erro multiplicam links ponto a ponto, e sem dono central de estado o arquiteto precisa escolher entre três padrões imperfeitos: Front Controller (primeiro serviço guarda estado -> chatter), Coreografia Sem Estado (montar estado sob demanda -> consultas complexas) ou Stamp Coupling (carregar estado nos contratos -> contratos maiores, sem consultas em tempo real).

Coreografia: Caminho Feliz vs. Explosão de Links em Erros (pp. 306–309, Figuras 11-7 a 11-10): Como dançarinos ensaiados sem maestro, a coreografia encadeia serviços diretamente: Order Placement -> Payment (order paid) -> Fulfillment (order shipped) -> Email (Figura 11-7). Parece mais simples até surgirem erros: (1) Falha de pagamento (Figura 11-8) obriga Payment a abrir novos links para Email e Order Placement; (2) Backorder (Figura 11-9, prévia da Anthology Saga(aec)) obriga Fulfillment a emitir compensações para Payment, Order Placement e Email. Sobrepor os erros (Figura 11-10) prova que cada novo cenário de erro adiciona novos links entre pares ausentes do caminho feliz.

Acoplamento Semântico vs. Acoplamento de Implementação (pp. 309–311, Figuras 11-11 e 11-12): Todo fluxo de negócio possui acoplamento semântico inerente ao domínio. O acoplamento de implementação é como a arquitetura o modela. Comparar particionamento técnico em camadas com particionamento por domínio (Figuras 11-11 e 11-12) mostra Catalog Checkout 'espalhado' em Presentation, Business rules, Service, Persistence e DB nas camadas — contra isolado em um módulo + DB no particionamento por domínio. Lei central (p. 311): 'Um arquiteto nunca pode reduzir o acoplamento semântico via implementação, mas pode piorá-lo.'

Três Padrões de Gestão de Estado na Coreografia (pp. 311–314, Figura 11-13, Tabelas 11-2 a 11-4):
1. Padrão Front Controller (Figura 11-13, Tabela 11-2): O primeiro serviço da cadeia (Order Placement) assume o estado do workflow — criando um pseudo-orquestrador que torna consultas triviais, ao custo de misturar estado de fluxo em um serviço de domínio, chatter extra de atualizações e pior desempenho/escala.
2. Coreografia Sem Estado / Stateless Choreography (Tabela 11-3): Zero estado transitório; monta snapshot em tempo real consultando cada serviço. Maximiza desempenho, escala e desacoplamento, mas reconstruir estado sob demanda fica complexo e caro.
3. Acoplamento por Carimbo / Stamp Coupling (Tabela 11-4, detalhado no Cap. 13 p. 378): Transporta o estado do workflow dentro do próprio contrato da mensagem — eliminando Front Controller e consultas extras, ao custo de contratos maiores e SEM ponto único para consultas just-in-time.

Trade-Offs da Coreografia (pp. 314–315, Tabela 11-5): Espelho exato da Orquestração (Tabela 11-1)! Quatro vantagens — Responsividade, Escalabilidade, Tolerância a falhas, Desacoplamento — contra quatro desvantagens — Fluxo distribuído, Gestão de estado, Tratamento de erros e Recuperabilidade.

### Princípio: Nunca Piore o Acoplamento Semântico Com Acoplamento de Implementação — Escolha a Estratégia de Estado Deliberadamente
- **Regra:** Alinhe a arquitetura à semântica do workflow de domínio e, ao adotar coreografia, escolha explicitamente Front Controller, Coreografia Sem Estado ou Stamp Coupling conforme necessidades de consulta de status e escala.
- **Por que vale:** Escolhas de implementação não apagam complexidade de domínio — ignorar estado ou erros na coreografia gera silenciosamente links ad-hoc entre pares e pseudo-orquestradores ocultos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Ilustra caminho feliz, falha de pagamento, broadcast de backorder e links extras na coreografia (Figs. 11-7 a 11-10, pp. 306–309).
- Define acoplamento semântico vs. de implementação via Particionamento Técnico vs. Domínio e espalhamento de Catalog Checkout (Figs. 11-11 e 11-12, pp. 309–311) com a máxima: 'Um arquiteto nunca pode reduzir o acoplamento semântico via implementação, mas pode piorá-lo.'
- Detalha os três padrões de estado em coreografia (Front Controller Tabela 11-2, Stateless Choreography Tabela 11-3, Stamp Coupling Tabela 11-4) e trade-offs espelho da Coreografia (Tabela 11-5, pp. 311–315).

**Inferência:**
- Se um Front Controller na coreografia acumular retentativas, timers de timeout e callbacks compensatórios de todos os serviços downstream, você acabou construindo um Orquestrador disfarçado dentro de um serviço de domínio.

*A matriz comparativa abaixo sintetiza diretamente as Tabelas 11-2, 11-3, 11-4 e 11-5 de SAHP pp. 312–315.*

### Exemplo Prático (Criado): Comparando as Três Opções de Gestão de Estado na Coreografia
- **Cenário:** Um cliente pergunta 'Qual o status atual do meu pedido na Penultimate Electronics?' em um fluxo coreografado.
- **Implementação:** Avalie Front Controller (Fig. 11-13 / Tabela 11-2), Stateless Choreography (Tabela 11-3) e Stamp Coupling (Tabela 11-4) conforme frescor de consulta e escala.

```text
Choreography State-Management Matrix (SAHP pp. 311–314):
  Option                   | How Status Works                     | Key Trade-Off
  -------------------------+--------------------------------------+--------------------------------------------
  Front Controller (T11-2) | Order Placement owns workflow state  | Trivial query, BUT domain bloat + chatter
  Stateless (T11-3)        | Query every peer service on the fly  | Max scale/decoupling, BUT complex assembly
  Stamp Coupling (T11-4)   | Pass workflow state inside messages  | No extra peer queries, BUT larger contracts
                           |                                      | & NO single just-in-time user query point

Orchestration (Table 11-1) vs. Choreography (Table 11-5) — Exact Mirror Opposites:
  Orchestration Wins : Centralized workflow, Error handling, Recoverability, State management
  Choreography Wins  : Responsiveness, Scalability, Fault tolerance, Service decoupling
```

- **Resultado:** Expõe por que 'coreografia sem custo' é mito sempre que clientes exigem status em tempo real ou compensações em múltiplos passos.

### Como Aplicar
1. Mapeie TODOS os caminhos de erro e cancelamento no diagrama de coreografia (como na Figura 11-10) — conte quantos links extras surgem.
2. Escolha explicitamente uma estratégia de estado (Front Controller, Stateless ou Stamp Coupling) em vez de deixar consultas de status para depois.
3. Verifique se o particionamento por domínio acompanha a semântica do workflow para não espalhar um fluxo por camadas técnicas desalinhadas.
- **Onde usar:** Workflows responsivos de alta vazão com poucos ou raros erros onde escalabilidade independente e desacoplamento superam controle central.
- **Quando NÃO usar:** Workflows com compensações complexas em vários passos, cancelamentos/reatribuições frequentes ou auditabilidade central rígida.
- **Verificação:** Você desenhou links do caminho feliz E de falha e confirmou que o padrão de estado escolhido atende às consultas de status dos usuários?

### Trade-Offs e Erros Comuns
- **Front Controller vs. Coreografia Sem Estado vs. Stamp Coupling?** Front Controller dá consultas instantâneas ao custo de inchaço e chatter; Stateless preserva máximo desacoplamento e escala ao custo de agregação sob demanda; Stamp Coupling compartilha contexto na cadeia sem consultas extras, mas infla contratos e continua sem ponto único de consulta just-in-time.
- [Erro comum] Escolher coreografia olhando apenas o caminho feliz sem diagramar broadcasts de erro.
- [Erro comum] Espalhar um workflow de domínio por camadas técnicas horizontais sem justificativa de custo.
- [Erro comum] Assumir que Stamp Coupling oferece um endpoint de consulta de status em tempo real para usuários finais.

### Links
- [connects] **arch-hard-parts/ch13-contracts**: O Stamp Coupling para estado de workflow introduzido aqui é analisado em profundidade com largura de banda e contratos no Capítulo 13.
- [applies] **fundamentos-arq/ch14-event-driven-architecture**: Conecta coreografia baseada em broker vs. orquestração baseada em mediador diretamente às topologias EDA de FSA2.

- **Termos de busca:** choreography communication style semantic coupling implementation coupling technical vs domain partitioning Front Controller stateless choreography stamp coupling Tables 11-2 11-3 11-4 11-5

---

## §11.3–11.4 · Escolhendo Orquestração vs. Coreografia e ADR-12 da Sysops Squad (pp. 315–321)

> **Ideia simples:** À medida que a complexidade semântica do workflow sobe, a utilidade da orquestração sobe linearmente (Figura 11-14): coreografia serve a fluxos de alta escala e poucos erros (Phone Tag, Time Travel, Anthology — evitando Horror Story!), enquanto orquestração vence em fluxos complexos cheios de erros (Epic, Fairy Tale, Fantasy Fiction, Parallel). Na saga Sysops Squad, Logan conduz Addison e Austen por uma tabela iterativa de trade-offs não soma-zero (Tabelas 11-6 -> 11-7 -> 11-8) e ratifica o ADR-12 escolhendo Orquestração para o fluxo principal de tickets.

Dono do Estado, Curva de Complexidade e Mapeamento de Sagas (pp. 315–316, Figura 11-14): O estado do fluxo sempre mora em algum lugar — em um mediador formal (orquestrador) ou em um Front Controller na coreografia. Conforme a complexidade semântica cresce, a utilidade da orquestração sobe proporcionalmente (Figura 11-14). O ponto ideal da coreografia é responsividade + escala com erros simples ou raros — sustentando Phone Tag(sac), Time Travel(sec) e Anthology(aec) (enquanto misturar coreografia com assíncrono + atômico cria a temida Horror Story(aac)!). O ponto ideal da orquestração são fluxos complexos com erros — sustentando Epic(sao), Fairy Tale(seo), Fantasy Fiction(aao) e Parallel(aeo).

Saga Sysops Squad: Gerenciando Workflows (Quinta, 15 de março, 11:00, pp. 317–321, Figuras 11-15 e 11-16, Tabelas 11-6 a 11-8, ADR-12): Austen defende coreografia; Addison defende orquestração para o fluxo principal de 6 passos (1 operação voltada ao cliente + 5 em segundo plano entre Ticket Management, Ticket Assignment, Notification e Survey). Eles modelam AMBAS as topologias: Coreografia (Figura 11-15) vs. Orquestração com Ticket Orchestrator (Figura 11-16).

Pontuação Iterativa Não Soma-Zero (pp. 319–320): Logan ressalta que trade-off arquitetural NÃO é jogo de soma zero — ambas as opções (ou nenhuma) podem pontuar em um critério:
- Critério 1 (Tickets perdidos ou mal roteados — queixa prioritária do negócio): Orquestração vence em 'Workflow control' (Tabela 11-6).
- Critério 2 (Consultas de status do ticket em tempo real e métricas): Addison lembra que coreografia também atende via consulta a pares ou stamp coupling -> AMBAS ganham 'State query' (Tabela 11-7).
- Critério 3 (Erros complexos: cancelamentos de cliente, reatribuições por disponibilidade, queda de conexão no celular do especialista ou atrasos em visitas): Orquestração consolida tratamento de erros -> Orquestração vence em 'Error handling' (Tabela 11-8).
Veredito Final — ADR-12 ('ADR: Usar Orquestração para o Fluxo Principal de Tickets', p. 321, PDF p. 339): Escolhe Orquestração com base na Tabela 11-8, registrando a Consequência explícita de possíveis gargalos de escala no orquestrador único caso a demanda cresça.

### Princípio: Modele Ambas as Topologias e Pontue Cenários de Domínio Não Soma-Zero Antes de Decidir
- **Regra:** Diagrame o fluxo exato tanto em coreografia quanto em orquestração, pontue cenários concretos de falha/negócio (dando crédito a ambos em empates) e escolha orquestração sempre que complexidade semântica e tratamento de erros dominarem.
- **Por que vale:** Modelagem visual lado a lado somada a pontuação não soma-zero elimina viés ideológico e expõe exatamente qual consequência de escala precisa ser monitorada.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Traça complexidade do workflow vs. utilidade da orquestração (Fig. 11-14) e mapeia todos os 8 padrões de saga do Cap. 12 entre coreografia e orquestração (pp. 315–316).
- Percorre o fluxo principal de 6 passos da Sysops Squad modelado das duas formas (Figs. 11-15 e 11-16), as tabelas progressivas não soma-zero de Logan (Tabelas 11-6, 11-7, 11-8) e o ADR-12 completo (pp. 317–321).

**Inferência:**
- A maioria dos sistemas distribuídos reais usa AMBOS os estilos — orquestração para fluxos centrais complexos como ciclo de tickets, e coreografia para efeitos colaterais simples como analytics ou notificações.

*O bloco ADR-12 reproduz fielmente Contexto, Decisão e Consequências de SAHP p. 321 (PDF p. 339) junto à evolução das Tabelas 11-6 -> 11-8.*

### Exemplo Prático (Criado): ADR-12 Completo Não Comprimido e Tabela Progressiva de Trade-Offs (Sysops Squad)
- **Cenário:** Resolvendo o debate Austen (coreografia) vs. Addison (orquestração) para o fluxo principal de 6 passos da Sysops Squad.
- **Implementação:** Modele as Figuras 11-15 e 11-16 lado a lado, pontue tickets perdidos, consultas de status (empate!) e tratamento de erros (cancelamentos/reatribuições/quedas móveis) e grave o ADR-12.

```text
=== ADR-12: Use Orchestration for Primary Ticket Workflow (p. 321, PDF p. 339) ===
Context:      For the primary ticket workflow (1 customer-facing + 5 background steps),
              the architecture must support easy tracking of lost or mistracked messages,
              excellent error handling, and ticket status tracking. Both Orchestration
              (Fig. 11-16) and Choreography (Fig. 11-15) are feasible.
Decision:     Use orchestration (Ticket Orchestrator) for the primary ticketing workflow
              based on Table 11-8:
                Orchestration : Workflow control | State query | Error handling
                Choreography  : —                | State query | —
Consequences: Ticketing workflow might have scalability issues around a single
              orchestrator, which should be reconsidered if scalability needs change.
```

- **Resultado:** Substitui o dogma de 'sempre usar coreografia' por um ADR baseado em cenários cujo trade-off de escalabilidade fica monitorado.

### Como Aplicar
1. Liste cada passo voltado ao cliente e em segundo plano do workflow mais os 3–5 principais modos reais de falha em produção.
2. Esboce TANTO um diagrama de coreografia QUANTO um de orquestração no mesmo quadro.
3. Monte uma tabela de trade-offs não soma-zero (dando crédito a ambos em empates, como na Tabela 11-7) sem forçar vitórias binárias.
4. Registre o vencedor E suas consequências conhecidas de escala/acoplamento em um ADR para reavaliar se a carga crescer.
- **Onde usar:** Toda decisão de arquitetura distribuída escolhendo entre coreografia por eventos e orquestração de workflows.
- **Quando NÃO usar:** Nunca emita um mandato corporativo de 'só coreografia' ou 'só orquestração' para fluxos diferentes.
- **Verificação:** Você modelou TANTO orquestração QUANTO coreografia para o fluxo exato do domínio e incluiu cenários reais de erro/cancelamento na tabela de trade-offs?

### Trade-Offs e Erros Comuns
- **Orquestração vs. Coreografia Conforme a Complexidade do Workflow (Figura 11-14)?** Workflows simples, de alta escala e poucos erros favorecem coreografia (maximizando responsividade, tolerância a falhas, escala e desacoplamento); workflows complexos cheios de erros favorecem orquestração (centralizando controle, estado, retentativas e erros ao custo de um ponto mediador de escala/SPOF).
- [Erro comum] Emitir mandatos absolutos ('sempre use coreografia') baseados em moda em vez do perfil real de erros do workflow.
- [Erro comum] Tratar tabelas de trade-offs como jogos de soma zero onde só uma opção pode pontuar em cada requisito.

### Links
- [connects] **arch-hard-parts/ch12-transactional-sagas**: Passa o bastão diretamente ao Capítulo 12, que cruza Orquestração/Coreografia com Síncrono/Assíncrono e Atômico/Eventual nos 8 padrões de Sagas Transacionais.
- [connects] **arch-hard-parts/ch15-build-your-own-trade-off-analysis**: A pontuação não soma-zero de Logan nas Tabelas 11-6..11-8 antecipa a metodologia geral do Capítulo 15 para análises próprias de trade-offs.

- **Termos de busca:** orchestration vs choreography workflow complexity Figure 11-14 Sysops Squad primary ticket workflow Ticket Orchestrator Tables 11-6 11-7 11-8 non-zero-sum ADR-12 Logan Addison Austen

---

## Todas as 16 Figuras Inspecionadas (Redesenhos Originais)

### Figure 11-1 (p. 300, PDF 318) — As Três Dimensões do Acoplamento Dinâmico de Quanta
- **O que mostra:** Revisita o espaço 3D do Capítulo 2 — Comunicação (Síncrona/Assíncrona), Consistência (Atômica/Eventual) e Coordenação (Orquestrada/Coreografada) — destacando Coordenação como foco do Capítulo 11.
- **Como ler:** Observe os três eixos ortogonais partindo da origem: Comunicação vertical, Consistência à direita, Coordenação na diagonal inferior esquerda.
- **Insight:** Coordenação é uma das três forças dinâmicas acopladas; alterá-la desloca trade-offs de escala, tratamento de erros e consistência por toda a arquitetura.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-1.svg

```text
Communication(Sync<->Async) x Consistency(Atomic<->Eventual) x Coordination(Orchestrated<->Choreographed)
```

### Figure 11-2 (p. 301, PDF 319) — Orquestração vs. Coreografia em Arquiteturas Distribuídas
- **O que mostra:** Contrasta a topologia hub-and-spoke da Orquestração (topo, Orquestrador chamando Serviços A–D) com a Coreografia peer-to-peer (base, Serviços A->B->C->D encadeando eventos diretamente).
- **Como ler:** Compare as setas âmbar do mediador no topo com a cadeia tracejada verde-água ligando os Serviços A a D na base.
- **Insight:** Orquestração define-se pela presença de um coordenador central por fluxo; coreografia coordena por interações pré-planejadas entre pares sem maestro.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-2.svg

```text
Top: Orchestrator -> {A, B, C, D}  ||  Bottom: A --> B --> C --> D
```

### Figure 11-3 (p. 302, PDF 320) — Orquestração Entre Microsserviços Distribuídos
- **O que mostra:** Topologia genérica de orquestração em microsserviços mostrando um Orquestrador dedicado mediando serviços A, B, C e D — explicitamente NÃO um ESB global.
- **Como ler:** Note que cada serviço de domínio mantém seu banco próprio enquanto o Orquestrador media apenas os passos do workflow.
- **Insight:** Microsserviços usam um orquestrador POR WORKFLOW para evitar o gargalo de acoplamento corporativo de um ESB global.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-3.svg

```text
[Per-Workflow Orchestrator] -> {Service A(DB), Service B(DB), Service C(DB), Service D(DB)}
```

### Figure 11-4 (p. 303, PDF 321) — Fluxo 'Caminho Feliz' Orquestrado (Penultimate Electronics)
- **O que mostra:** Order Placement Orchestrator chama sincronamente (1) Order Placement e (2) Payment, e depois aciona assincronamente (3) Fulfillment e (4) Email Service.
- **Como ler:** Setas sólidas (1 e 2) indicam chamadas síncronas críticas; setas pontilhadas (3 e 4) marcam chamadas assíncronas não bloqueantes.
- **Insight:** Um bom orquestrador mescla chamadas síncronas onde verificação imediata importa (pagamento) com assíncronas onde o tempo é flexível (entrega, e-mail).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-4.svg

```text
Client -> Orchestrator -> (1 sync) Order -> (2 sync) Payment -> (3 async) Fulfillment -> (4 async) Email
```

### Figure 11-5 (p. 304, PDF 322) — Condição de Erro Orquestrada: Pagamento Rejeitado
- **O que mostra:** Quando Payment retorna 'card expired', o Order Placement Orchestrator envia payment_rejected assincronamente ao Email Service e atualiza o status no Order Placement.
- **Como ler:** Siga o retorno vermelho card expired de Payment disparando atualizações tracejadas vermelhas para Order Placement e Email Service.
- **Insight:** Cada serviço mantém seu estado transacional (prévia da Fairy Tale Saga(seo)), enquanto o orquestrador centraliza a recuperação de erros.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-5.svg

```text
Payment('card expired') -> Orchestrator -> Order(cancel) + Email('payment_rejected')
```

### Figure 11-6 (p. 304, PDF 322) — Condição de Erro Orquestrada: Item em Back-Order
- **O que mostra:** Quando Fulfillment reporta (backorder), o Orquestrador estorna Payment, retifica Order Placement e notifica Email — reaproveitando caminhos de comunicação já existentes.
- **Como ler:** Note que nenhuma ligação nova entre serviços é necessária: toda ação de recuperação flui pelos links existentes do Orquestrador.
- **Insight:** A orquestração absorve fluxos complexos de erro sem adicionar uma única ligação nova entre serviços de domínio.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-6.svg

```text
Fulfillment(backorder) -> Orchestrator -> Payment(refund) + Order(update) + Email(error status)
```

### Figure 11-7 (p. 307, PDF 325) — Compra de Eletrônicos Usando Coreografia (Caminho Feliz)
- **O que mostra:** Cliente chama Order Placement Service, que inicia cadeia assíncrona entre pares: Order Placement -> Payment (order paid) -> Fulfillment (order shipped) -> Email Service.
- **Como ler:** Siga os três arcos tracejados verdes saltando da esquerda para a direita entre os quatro serviços sem orquestrador.
- **Insight:** Caminhos felizes em coreografia parecem mais limpos e simples que na orquestração — escondendo o custo arquitetural real até surgirem erros.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-7.svg

```text
Client -> Order Placement --> Payment(order paid) --> Fulfillment(order shipped) --> Email
```

### Figure 11-8 (p. 307, PDF 325) — Erro de Pagamento em Coreografia
- **O que mostra:** Em (card expired), Payment pula Fulfillment e envia mensagens de falha diretamente de volta a Order Placement e direto para Email Service.
- **Como ler:** Veja os dois arcos tracejados vermelhos saindo de Payment Service para Order Placement (esquerda) e Email Service (extrema direita).
- **Insight:** Um único caso de erro já obriga o Payment Service a ganhar novos links de comunicação fora do caminho feliz.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-8.svg

```text
Payment(card expired) --red--> Order Placement & Email Service
```

### Figure 11-9 (p. 308, PDF 326) — Gerenciando Erro de Backorder em Coreografia
- **O que mostra:** Quando Fulfillment detecta (backorder) após passos anteriores terem feito commit (prévia da Anthology Saga(aec)), precisa disparar compensações a Payment, Order Placement e Email.
- **Como ler:** Siga as três setas tracejadas vermelhas saindo de Fulfillment Service em ambas as direções.
- **Insight:** Erros avançados no fluxo forçam serviços coreografados a embutir conhecimento do workflow e contratos de broadcast compensatório.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-9.svg

```text
Fulfillment(backorder) --red--> {Email, Payment, Order Placement}
```

### Figure 11-10 (p. 309, PDF 327) — Condições de Erro em Coreografia Multiplicam Links de Comunicação
- **O que mostra:** Sobrepõe erros de pagamento e backorder ao caminho feliz, expondo a proliferação de pontos extras de comunicação entre pares.
- **Como ler:** Compare os 3 arcos verdes do caminho feliz com os 4 arcos vermelhos adicionados exclusivamente para tratar falhas.
- **Insight:** Enquanto orquestração reaproveita os links existentes do hub para erros, coreografia adiciona novos links de acoplamento a cada caminho de erro.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-10.svg

```text
3 happy-path arcs + 4 extra error-only peer links = rising choreography coupling
```

### Figure 11-11 (p. 310, PDF 328) — Particionamento Técnico vs. Particionamento por Domínio
- **O que mostra:** Comparação lado a lado entre um monólito em camadas técnicas (Presentation, Business rules, Service, Persistence) e um monólito modular particionado por domínio (CatalogCheckout, UpdateInventory, ShipToCustomer, Reporting, Analytics, UpdateAccounts).
- **Como ler:** Compare camadas horizontais técnicas à esquerda com módulos verticais de domínio à direita.
- **Insight:** Prepara a demonstração da Figura 11-12 sobre acoplamento semântico versus acoplamento de implementação.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-11.svg

```text
Technical: [Presentation/Business/Service/Persistence -> DB] || Domain: [6 Domain Modules -> DB]
```

### Figure 11-12 (p. 310, PDF 328) — Catalog Checkout Espalhado Pelas Camadas Técnicas
- **O que mostra:** Selos C vermelhos mostram Catalog Checkout espalhado nas quatro camadas técnicas e no banco à esquerda, contra isolado em um único módulo CatalogCheckout e no banco à direita.
- **Como ler:** Conte 5 marcadores C vermelhos cruzando todas as camadas à esquerda contra apenas 2 alinhados à direita.
- **Insight:** Axioma fundamental: um arquiteto NUNCA pode reduzir o acoplamento semântico via implementação, mas pode PIORÁ-LO somando acoplamento de implementação desalinhado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-12.svg

```text
Technical: Checkout in ALL 4 layers + DB (smeared) || Domain: Checkout in 1 module + DB
```

### Figure 11-13 (p. 312, PDF 330) — Padrão Front Controller em Coreografia (Dono do Estado)
- **O que mostra:** Order Placement Service atua como Front Controller ('dono do estado'), obrigando Payment e Fulfillment a enviar mensagens extras de atualização de estado de volta para ele.
- **Como ler:** Siga os arcos tracejados âmbar de atualização de estado voltando ao Order Placement destacado em vermelho como dono do estado.
- **Insight:** Front Controller torna consultas de status triviais na coreografia, mas transforma o primeiro serviço de domínio em pseudo-orquestrador e adiciona chatter prejudicial ao desempenho.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-13.svg

```text
Payment & Fulfillment --state update--> [Order Placement (Front Controller / state owner)]
```

### Figure 11-14 (p. 316, PDF 334) — Complexidade do Workflow vs. Utilidade da Orquestração
- **O que mostra:** Gráfico linear positivo relacionando Complexidade semântica do workflow (eixo Y) com Utilidade da orquestração (eixo X).
- **Como ler:** Leia do canto inferior esquerdo (ponto ideal da coreografia: simples, alta escala) ao superior direito (fluxos complexos com muitos erros favorecendo orquestração).
- **Insight:** Coreografia brilha em fluxos simples, alta escala e poucos erros (Phone Tag, Time Travel, Anthology); orquestração vence conforme crescem complexidade semântica e erros (Epic, Fairy Tale, Fantasy Fiction, Parallel).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-14.svg

```text
Complexity ^  /  Usefulness of Orchestration -> (linear positive correlation)
```

### Figure 11-15 (p. 318, PDF 336) — Fluxo Principal de Tickets da Sysops Squad Modelado como Coreografia
- **O que mostra:** Modela os 6 passos de ticket da Sysops Squad sem mediador: 1.create (Cliente->Ticket Mgmt), 2.assign (->Ticket Assignment), 3.route (->mobile Especialista), 4.notify (->Notification), 5.complete (Especialista->Ticket Mgmt), 6.survey (->Survey).
- **Como ler:** Siga os passos 1 a 6 indo do Cliente a Ticket Management, Assignment, celular do Especialista, Notification, de volta a Ticket Management e até Survey.
- **Insight:** Mesmo antes de adicionar cancelamentos ou reatribuições, Ticket Management já participa dos passos 1, 2, 5 e 6.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-15.svg

```text
Customer-(1)->TicketMgmt-(2)->Assign-(3)->Expert + (4)->Notify; Expert-(5)->TicketMgmt-(6)->Survey
```

### Figure 11-16 (p. 318, PDF 336) — Fluxo Principal de Tickets da Sysops Squad como Orquestração (ADR-12)
- **O que mostra:** Introduz um Ticket Orchestrator dedicado coordenando todos os 6 passos (1.create, 2.assign, 3.route, 4.notify, 5.complete, 6.survey) entre Cliente, Especialista e quatro serviços.
- **Como ler:** Veja todos os serviços de domínio comunicando-se estritamente com o Ticket Orchestrator âmbar central em vez de diretamente entre si.
- **Insight:** Escolhido no ADR-12 (Tabela 11-8) porque tickets perdidos/mal roteados, cancelamentos, reatribuições e quedas de conexão móvel exigem controle centralizado e tratamento de erros.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-11-16.svg

```text
Customer <-> [Ticket Orchestrator] <-> {1.TicketMgmt, 2.Assign, 3/5.ExpertMobile, 4.Notify, 6.Survey}
```
