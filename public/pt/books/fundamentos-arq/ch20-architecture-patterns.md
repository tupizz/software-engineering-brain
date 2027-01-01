# FSA2 Capítulo 20: Padrões de Arquitetura

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 617–639 (PDF 617–639)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch20-architecture-patterns
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 20/20 extracted

> **Resumo direto:** Enquanto estilos arquiteturais nomeiam topologias holísticas de sistema, padrões de arquitetura são soluções contextualizadas para problemas recorrentes — nunca 'melhores práticas' cegas e distintos de implementações específicas em ferramentas. Richards e Ford examinam três famílias representativas de padrões: Reutilização (separação de acoplamento de domínio e operacional por padrões ortogonais como Hexagonal/Portas e Adaptadores e Sidecar/Service Mesh), Comunicação (trade-offs simétricos de Orquestração vs. Coreografia e separação de leitura/escrita com CQRS) e Infraestrutura (propriedade Single-Broker vs. Domain-Broker na EDA) — provando que todo padrão continua sujeito à Primeira e à Segunda Leis da Arquitetura de Software.

## §20.1 · Padrões vs. Implementações, Acoplamento Ortogonal, Arquitetura Hexagonal e Malha de Serviços (pp. 617–623)

> **Ideia simples:** Nunca confunda padrão arquitetural com 'melhor prática' (que permite desligar o cérebro) nem com uma implementação em ferramenta — escolha primeiro o padrão e só depois a implementação adequada. Para separar desacoplamento de domínio ('duplicação acima de acoplamento') do reuso operacional necessário (monitoramento, logging, auth, circuit breakers), arquitetos aplicam padrões de reuso ortogonal — seja a Arquitetura Hexagonal (Portas e Adaptadores, com a ressalva crítica do DDD sobre tratar o banco como mero adaptador) ou Sidecar / Service Mesh em sistemas distribuídos (pesando os três prós e três contras da Tabela 20-1).

O Capítulo 20 reforça três distinções conceituais (pp. 617–618): (1) **Estilos vs. Padrões** (Cap. 9): estilos nomeiam topologias completas, enquanto padrões (inspirados em *Design Patterns*) são soluções contextualizadas para problemas recorrentes; (2) **Padrões vs. 'Melhores Práticas'**: chamar algo de *melhor prática* convida arquitetos a desligarem o cérebro em vez de avaliar trade-offs (enquanto chamar algo de **'prática melhor' / 'better practice'** ao menos deixaria espaço aberto para discussão saudável, p. 617); e (3) **Padrões vs. Implementações (Soluções)**: ferramentas encapsulam padrões com fidelidade variável — identifique primeiro o **padrão**, depois escolha a **implementação**.

**Separação do Acoplamento de Domínio e Operacional** (pp. 618–619): Microsserviços preferem duplicação ao acoplamento em entidades de domínio (trocando `Profile` como pares chave-valor JSON para preservar autonomia de pilha). Já capacidades operacionais — **monitoramento, logging, autenticação/autorização, circuit breakers** — *precisam* de consistência transversal entre todos os serviços (`Payment`, `Inventory` etc.) para garantir conformidade e atualizações unificadas.

**Implementação 1 — Arquitetura Hexagonal (Portas e Adaptadores)** (**Figura 20-1**, pp. 619–621): A lógica central mora no hexágono com quatro lados usados como portas (**`Business events`, `Notification`, `Persistence`, `Administration`**) ligados a oito adaptadores externos (`UI`, `Test script adapter`, `Logging adapter`, `Admin CLI`, `SMS adapter`, `Email adapter`, `DB adapter`, `File adapter`). O criador **Alistair Cockburn** desenhou um hexágono (usando apenas **4 dos 6 lados**), arrependeu-se quase instantaneamente por **Portas e Adaptadores** ser mais descritivo, mas 'Hexagonal' pegou. **Ressalva crítica de DDD (p. 621)**: anterior aos microsserviços, o padrão Hexagonal tratava o **banco de dados como mero adaptador conectável** separado da lógica de negócio — erro corrigido por **Eric Evans** em *Domain-Driven Design* (esquemas de banco *devem* mudar para refletir a lógica de negócio). Hoje, usar 'Hexagonal' em microsserviços gera ambiguidade entre separação domínio/ops e isolamento indevido de dados.

**Implementação 2 — Sidecar e Malha de Serviços (Reuso Ortogonal)** (pp. 621–623, **Tabela 20-1**): Conforme o quadro ***Acoplamento Ortogonal*** (p. 622) — da matemática, retas perpendiculares independentes que se cruzam —, preocupações operacionais (monitoramento) e comportamento de domínio (`CatalogCheckout`) cruzam-se com propósito distinto e precisam de mínimo emaranhamento. Em microsserviços organizados por domínio, o Sidecar isola o acoplamento operacional de forma ortogonal. A **Tabela 20-1 (p. 623)** resume as **3 Vantagens** (*forma consistente de criar acoplamento isolado*; *coordenação coerente de infraestrutura*; *propriedade por equipe, centralizada ou híbrida*) vs. **3 Desvantagens** (*precisa implementar um sidecar por plataforma*; *o componente Sidecar pode ficar grande/complexo*; *desvio de implementação entre equipes independentes*). Regra: Hexagonal é de uso geral; Service Mesh é a implementação ideal para microsserviços e arquiteturas distribuídas.

### Princípio: Identifique o Padrão Primeiro e Depois Escolha a Implementação Adequada ao Seu Estilo
- **Regra:** Separe intencionalmente desacoplamento de domínio e acoplamento operacional ortogonal — escolhendo Hexagonal (Portas e Adaptadores) para uso geral (mantendo esquemas de banco alinhados à lógica de domínio segundo DDD!) ou Sidecar/Service Mesh para microsserviços distribuídos, sem tratar nada como 'melhor prática'.
- **Por que vale:** Reconhecer acoplamento ortogonal evita tanto deriva operacional caótica quanto violação acidental da propriedade de dados em contextos delimitados ao reaproveitar padrões antigos como a Arquitetura Hexagonal.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Distingue estilos vs. padrões, rejeita 'melhores práticas' (que desligam o cérebro do arquiteto) e separa padrões de implementações em ferramentas (pp. 617–618).
- Apresenta Arquitetura Hexagonal / Portas e Adaptadores (Figura 20-1, pp. 619–621: 4 de 6 lados usados, arrependimento de Alistair Cockburn) e critica seu tratamento pré-DDD de bancos como adaptadores (citando correção de Eric Evans).
- Define Acoplamento Ortogonal (quadro p. 622: independência perpendicular matemática aplicada a monitoramento vs. CatalogCheckout) e lista todas as 3 vantagens e 3 desvantagens de Sidecar e Service Mesh na Tabela 20-1 (p. 623).

**Inferência:**
- A primeira desvantagem da Tabela 20-1 ('implementar um sidecar por plataforma') explica por que proxies em contêiner como Envoy/Istio venceram bibliotecas específicas por linguagem em ambientes poliglotas.
- Ao usar Arquitetura Hexagonal em um Monólito Modular (Cap. 11), manter a porta de persistência enxuta em vez de perseguir troca mítica de banco honra a visão de DDD de Eric Evans.

*A matriz padrão-vs-implementação abaixo é um exemplo criado aplicando o fluxo 'padrão primeiro, implementação depois' da Seção 20.1.*

### Exemplo Prático (Criado): Escolhendo a Implementação Certa para Separação Ortogonal Domínio/Ops
- **Cenário:** Duas equipes precisam do mesmo padrão arquitetural (separar lógica de negócio de telemetria, auth e I/O externo): Equipe A mantém um Monólito Modular Java; Equipe B opera 25 microsserviços poliglotas Go/Python/Java.
- **Implementação:** Escolha o padrão primeiro (Separação Ortogonal Domínio/Ops) e alinhe a implementação ao estilo de cada equipe.

```text
Shared Pattern: Separate Domain Logic from Orthogonal Operational Concerns

Team A (Modular Monolith, 1 JVM stack):
  -> Implementation: Hexagonal (Ports & Adapters) for SMS/Email/Test/Admin adapters,
     while keeping domain DB schema intentionally coupled to domain logic (per DDD!).

Team B (25 Polyglot Microservices):
  -> Implementation: Container Sidecar + Service Mesh (Envoy/Istio) owned by Platform team,
     avoiding per-language SDK drift while watching Table 20-1 sidecar complexity.
```

- **Resultado:** Nenhuma equipe cai em 'melhor prática' única: Equipe A evita Istio desnecessário e Equipe B obtém controle operacional poliglota uniforme sem romper contextos delimitados.

### Como Aplicar
1. Nomeie o padrão arquitetural subjacente explicitamente antes de avaliar ferramentas ou frameworks.
2. Identifique preocupações operacionais ortogonais (monitoramento, logging, auth, circuit breakers) separadamente da hierarquia de domínio.
3. Use Portas e Adaptadores em serviços modulares sem fingir que esquemas de banco são alheios à lógica de domínio.
4. Use Sidecar + Service Mesh em microsserviços poliglotas após pesar custo por plataforma, complexidade e deriva da Tabela 20-1.
- **Onde usar:** Estruturação limpa de infraestrutura operacional transversal em Monólitos Modulares, Baseada em Serviços ou Microsserviços.
- **Quando NÃO usar:** Nunca invoque 'Arquitetura Hexagonal' ou 'Service Mesh' como 'melhor prática' indiscutível sem verificar fidelidade de dados e complexidade operacional.
- **Verificação:** Você consegue declarar (1) o padrão subjacente, (2) por que a implementação escolhida vence alternativas aqui e (3) seus 3 principais trade-offs?

### Trade-Offs e Erros Comuns
- **Implementação Sidecar e Service Mesh (Tabela 20-1, p. 623)** Ganha acoplamento operacional isolado consistente, coordenação coerente de infraestrutura e propriedade flexível (por equipe, centralizada ou híbrida) — ao custo de implementar por plataforma, complexidade crescente do sidecar e possível deriva entre equipes.
- [Erro comum] Invocar 'melhores práticas' para pular análise de trade-offs.
- [Erro comum] Confundir uma ferramenta/framework específica com o padrão arquitetural subjacente.
- [Erro comum] Aplicar isolamento literal de banco como adaptador Hexagonal pré-DDD em Microsserviços, quebrando a coesão de dados do contexto delimitado.

### Links
- [generalizes] **microservices-architecture/sec-18-2-sidecars-service-mesh-frontends-and-communication**: A Seção 20.1 generaliza Sidecar e Service Mesh do Capítulo 18 no padrão mais amplo de Acoplamento Ortogonal ao lado da Arquitetura Hexagonal.

- **Termos de busca:** architecture patterns vs styles vs best practices vs implementations orthogonal coupling Hexagonal Architecture Alistair Cockburn Ports and Adapters 4 of 6 sides Eric Evans DDD database adapter Sidecar Service Mesh Table 20-1 padrões de arquitetura acoplamento ortogonal arquitetura hexagonal portas e adaptadores

---

## §20.2 · Padrões de Comunicação (Orquestração vs. Coreografia, CQRS) e Infraestrutura (Single-Broker vs. Domain-Broker) (pp. 623–639)

> **Ideia simples:** Orquestração e Coreografia apresentam trade-offs espelhados em qualquer arquitetura distribuída (Orquestração vence em fluxo centralizado, tratamento de erros, recuperabilidade e estado consultável; Coreografia vence em responsividade, escalabilidade, tolerância a falhas e desacoplamento — e lembre-se da Segunda Lei: não faça análise de trade-offs uma única vez!). O CQRS divide bancos Read/Write em datastores separados de Escrita (banco ou fila durável) e Leitura sincronizados assincronamente para volumes, modelos e segurança distintos. Por fim, na infraestrutura de EDA, brokers também geram acoplamento: escolha entre Single-Broker (descoberta central, mínima infra vs. ponto único de falha e teto de vazão) e Domain-Broker (melhor isolamento, alinhamento ao domínio e escala vs. descoberta mais difícil, maior custo e mais peças móveis).

**Orquestração vs. Coreografia** (**Figura 20-2**, pp. 624–629): Chame-se *mediação* (EDA Cap. 15) ou *orquestração* (Microsserviços Cap. 18), o padrão de comunicação entre quatro serviços (`Service A`..`D`) é idêntico, exibindo **trade-offs perfeitamente simétricos (4 × 4)**: **Vantagens da Orquestração** = (1) *Fluxo centralizado* (estado/comportamento/fronteiras unificados), (2) *Tratamento de erros* (dono claro do estado), (3) *Recuperabilidade* (retentativas em quedas curtas de serviços), (4) *Gestão de estado* (estado consultável). **Desvantagens da Orquestração** = (1) *Responsividade* (gargalo no orquestrador), (2) *Tolerância a falhas* (potencial ponto único de falha; redundância eleva complexidade), (3) *Escalabilidade* (coordenação reduz paralelismo), (4) *Acoplamento de serviços*. A **Coreografia** inverte exatamente os oito fatores: **Vantagens** = *Responsividade* (mais paralelismo), *Escalabilidade* (escala independente), *Tolerância a falhas* (sem gargalo único), *Desacoplamento de serviços*; **Desvantagens** = *Fluxo distribuído*, *Gestão de estado*, *Tratamento de erros* (serviços precisam conhecer o fluxo) e *Recuperabilidade*. Pela **Segunda Lei**, não se avaliam trade-offs uma única vez para sempre.

**CQRS (Command-Query Responsibility Segregation)** (**Figura 20-3**, pp. 629–631): Aplicável em sistemas distribuídos e alguns monólitos quando **volumes de leitura e escrita diferem drasticamente**, ou exigem **isolamento de segurança** ou **modelos de dados distintos**. Em vez de um banco `Read/write` único (Cliente/Servidor), o CQRS isola comandos em um datastore **`Write`** (banco de dados ou **fila de mensagens durável**) que sincroniza (geralmente **assincronamente**) com um banco **`Read`** otimizado para consultas — isolando características arquiteturais distintas em cada lado.

**Acoplamento de Infraestrutura: Single-Broker vs. Domain-Broker** (**Figuras 20-4 a 20-7**, **Tabelas 20-2 e 20-3**, pp. 631–639): O acoplamento abrange também **infraestrutura**. No fluxo EDA de compra de livro com 7 processadores (**Figura 20-4**, pp. 632–633: `Order Placement`, `Notification`, `Payment`, `Inventory`, `Warehouse`, `Order Fulfillment`, `Shipping`), o tópico/fila pertence normalmente ao **remetente** (**Figura 20-5**, p. 633: `Order placement` possui o tópico/fila que `Payment` precisa conhecer para assinar). Surgem dois padrões: (1) **Single-Broker** (**Figura 20-6**, pp. 635–636; **Tabela 20-2**, p. 638): um único broker para todo o fluxo — **Vantagens**: *Descoberta centralizada* (e ponto único de logging/governança) e *Menor infraestrutura possível*; **Desvantagens**: *Tolerância a falhas* (queda do broker para todo o fluxo) e *Limites de vazão*. (2) **Domain-Broker** (**Figura 20-7**, pp. 637–638; **Tabela 20-3**, p. 639): brokers dedicados alinhados às fronteiras de domínio (**4 brokers de domínio**: `Order placement + Payment`, `Order fulfillment + Shipping`, `Warehouse + Inventory` e `Notification`) — **Vantagens**: *Melhor isolamento*, *Corresponde aos limites do domínio* e *Mais escalável*; **Desvantagens**: *Descoberta mais difícil de filas/tópicos*, *Mais infraestrutura = mais caro* e *Mais peças móveis para manter*. Nenhum é 'melhor prática' — equilibre descoberta contra isolamento.

### Princípio: Trate Comunicação, Separação Leitura/Escrita e Topologia de Brokers como Eixos Explícitos de Trade-Off
- **Regra:** Avalie Orquestração vs. Coreografia por fluxo (não para o sistema inteiro), aplique CQRS apenas quando escala, segurança ou modelos de leitura/escrita realmente divergirem e alinhe a topologia de brokers (Single-Broker vs. Domain-Broker) às prioridades de descoberta vs. isolamento.
- **Por que vale:** Brokers de infraestrutura e bancos de leitura/escrita moldam tolerância a falhas, vazão e autonomia de equipes tão profundamente quanto as fronteiras de código.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Apresenta a Figura 20-2 (pp. 625–626) e enumera todas as 4 vantagens e 4 desvantagens de Orquestração vs. 4 vantagens e 4 desvantagens de Coreografia (pp. 626–629), invocando a Segunda Lei.
- Apresenta CQRS vs. Cliente/Servidor (Figura 20-3, pp. 629–631), observando que o datastore de Escrita pode ser banco ou fila durável sincronizando assincronamente com banco de Leitura com modelos/segurança/'-ilidades' próprios.
- Traça o fluxo EDA de 7 serviços (Figura 20-4, p. 632), propriedade do tópico pelo remetente (Figura 20-5, p. 633), Single-Broker (Figura 20-6 e Tabela 20-2, pp. 635–638) e Domain-Broker (Figura 20-7 e Tabela 20-3, pp. 637–639).

**Inferência:**
- Single-Broker vs. Domain-Broker é essencialmente o espelho de infraestrutura de Banco Monolítico vs. Bancos por Domínio: um cluster Kafka/RabbitMQ único simplifica descoberta no início, mas vira raio de impacto global quando domínios crescem.
- Combinar CQRS com EDA permite que o armazenamento `Write` atue como log durável de eventos enquanto projeções `Read` especializadas (Elasticsearch, Redis, analytics) atendem consultas distintas.

*O blueprint combinando orquestração/coreografia + CQRS + Domain-Broker abaixo é um exemplo criado mostrando como os três padrões do Capítulo 20 se compõem em um e-commerce.*

### Exemplo Prático (Criado): Compondo CQRS, Orquestração/Coreografia por Fluxo e Domain-Brokers no E-Commerce
- **Cenário:** Uma livraria online tem 100× mais buscas de catálogo do que pedidos, tratamento complexo de erros em reembolsos e sofreu queda geral quando uma tempestade de eventos de Warehouse saturou seu único broker RabbitMQ.
- **Implementação:** Aplique os três padrões do Capítulo 20 seletivamente onde seus trade-offs vencem.

```text
1. Communication per workflow (Fig. 20-2):
   - Refund workflow (complex error/retry/audit state) -> Localized Orchestrator
   - Notification emails (high fan-out, fire-and-forget) -> Choreographed events
2. Data communication (Fig. 20-3 CQRS):
   - Catalog Write (ACID PostgreSQL) --async sync--> Catalog Read (Elasticsearch, 100x read scale)
3. Broker infrastructure (Fig. 20-7 Domain-Broker):
   - Split single RabbitMQ into Ordering Broker, Inventory/Warehouse Broker, Fulfillment Broker & Notif Broker
   - Result: Warehouse event storm stays isolated inside Inventory Broker; Checkout keeps running!
```

- **Resultado:** Picos de Warehouse deixam de derrubar o Checkout, leituras de catálogo escalam 100× separadas de escritas e a recuperação de reembolsos fica limpa e consultável.

### Como Aplicar
1. Escolha Orquestração para fluxos que exigem estado consultável, retentativa/recuperabilidade e tratamento centralizado de erros; escolha Coreografia quando responsividade, escala e desacoplamento dominarem.
2. Adote CQRS apenas quando proporção leitura/escrita, segurança ou modelos divergentes justificarem atraso de sincronização assíncrona.
3. Comece sistemas EDA pequenos com Single-Broker pela simplicidade e descoberta, migrando para Domain-Broker quando teto de vazão ou raio de impacto superarem o custo extra de infraestrutura.
- **Onde usar:** Sistemas distribuídos (Microsserviços, EDA, Baseada em Serviços) ajustando trade-offs de comunicação, acesso a dados e infraestrutura de mensageria.
- **Quando NÃO usar:** Evite CQRS em tabelas CRUD equilibradas onde consistência eventual só cria bugs, e evite proliferação de Domain-Brokers em startups de 3 serviços.
- **Verificação:** Você consegue apontar divergência real de leitura/escrita, necessidade de recuperação de fluxo ou isolamento de falha de broker justificando cada CQRS, Orquestrador e Domain-Broker em produção?

### Trade-Offs e Erros Comuns
- **Single-Broker (Tabela 20-2) vs. Domain-Broker (Tabela 20-3) em EDA** Single-Broker otimiza descoberta centralizada e infraestrutura mínima com risco de ponto único de falha e teto de vazão; Domain-Broker otimiza isolamento, alinhamento ao domínio e escalabilidade ao custo de descoberta mais difícil, maior gasto e mais peças móveis.
- [Erro comum] Aplicar CQRS universalmente como 'melhor prática' em serviços CRUD simples de baixo tráfego.
- [Erro comum] Assumir que um único broker global tem tolerância a falhas e vazão infinitas entre domínios sem relação.
- [Erro comum] Analisar Orquestração vs. Coreografia uma única vez e forçar todos os fluxos da empresa na mesma escolha.

### Links
- [generalizes] **event-driven-architecture/sec-15-1-broker-vs-mediator-topologies**: O Capítulo 20 eleva as topologias Mediador vs. Corretor do Capítulo 15 a padrões reutilizáveis de Orquestração vs. Coreografia e infraestrutura Domain-Broker.

- **Termos de busca:** orchestration vs choreography 4 advantages 4 disadvantages Second Law CQRS Command Query Responsibility Segregation Write Read datastore durable queue Single-Broker Table 20-2 Domain-Broker Table 20-3 sender owns topic queue Order placement Payment Warehouse Inventory Fulfillment Shipping Notification orquestração coreografia CQRS Single-Broker Domain-Broker

---

## Todas as 7 Figuras Inspecionadas (Redesenhos Originais)

### Figure 20-1 (p. 620, PDF 620) — O Padrão de Arquitetura Hexagonal (Portas e Adaptadores)
- **O que mostra:** Hexágono Application (core) usando 4 dos seus 6 lados (Business events, Notification, Persistence, Administration) cercado por adaptadores: UI, Test script, Logging, Admin CLI, SMS, Email, DB e File.
- **Como ler:** Observe os dois lados horizontais não usados (a famosa história do nome de Alistair Cockburn) e o adaptador DB na borda inferior direita (a ressalva pré-DDD).
- **Insight:** A Arquitetura Hexagonal separa domínio de I/O externo de forma geral, mas tratar literalmente o banco como adaptador plugável conflita com contextos delimitados de DDD.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-20-1.svg

```text
  [UI][Test] -> (Business events)  /  Application  \  (Notification) -> [SMS][Email]
  [Log][CLI] -> (Administration)   \    (core)     /  (Persistence)  -> [DB][File]
```

### Figure 20-2 (p. 626, PDF 626) — Orquestração e Coreografia em uma Arquitetura de Microsserviços
- **O que mostra:** Caixa superior (Orquestração): um Orquestrador central chamando Serviços A, B, C e D (cada um com seu esquema/banco); Caixa inferior (Coreografia): Serviços A -> B -> C -> D colaborando diretamente via setas pontilhadas sem coordenador central.
- **Como ler:** Compare a topologia estrela acima com a cadeia ponto a ponto abaixo para visualizar por que seus 8 trade-offs são espelhos exatos.
- **Insight:** Orquestração entrega estado centralizado, tratamento de erros e recuperabilidade; Coreografia entrega responsividade, escalabilidade, tolerância a falhas e desacoplamento.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-20-2.svg

```text
  Orchestration: [Orchestrator] -> [Svc A][Svc B][Svc C][Svc D]
  Choreography:  [Svc A] ..> [Svc B] ..> [Svc C] ..> [Svc D]
```

### Figure 20-3 (p. 630, PDF 630) — Cliente/Servidor vs. CQRS
- **O que mostra:** Esquerda: Aplicação Cliente/Servidor lendo e gravando em um único banco Read/write; Direita: Aplicação CQRS gravando em um datastore Write (banco ou fila durável) que sincroniza assincronamente para um banco Read dedicado.
- **Como ler:** Acompanhe o laço dividido à direita: caminho de Escrita para baixo -> seta de sincronização -> caminho de Leitura para cima.
- **Insight:** Separar bancos de leitura e escrita permite ajustar escalabilidade, segurança e modelos de dados totalmente distintos em cada lado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-20-3.svg

```text
  Client/Server: [App] <==> (Read/Write DB)
  CQRS:          [App] --write--> (Write Store) --async--> (Read DB) --read--> [App]
```

### Figure 20-4 (p. 633, PDF 633) — Um Fluxo de Trabalho de Colocação de Pedidos Implementado em EDA
- **O que mostra:** Fluxo completo EDA de compra de livro: Purchasing Book -> [PlaceOrder] -> Order Placement -> [order-created] -> Notification ([email-sent]), Payment ([payment-denied]/[payment-applied]), Inventory ([inventory-updated] -> Warehouse -> [inventory-resupplied]); [payment-applied] -> Order Fulfillment -> [order-fulfilled] -> Shipping -> [order-shipped], com eventos alimentando Notification.
- **Como ler:** Observe cada canal `[nome-evento]` como um tópico ou fila de broker que precisa ter dono e hospedagem na infraestrutura.
- **Insight:** Mesmo em coreografia desacoplada por eventos, todo canal cria uma dependência de infraestrutura que exige decisão arquitetural deliberada.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-20-4.svg

```text
  [Purchase]->[OrderPlacement]->[order-created]->[Notification | Payment->Fulfillment->Shipping | Inventory->Warehouse]
```

### Figure 20-5 (p. 633, PDF 633) — Na Coreografia Orientada a Eventos, o Tópico ou Fila Pertence Normalmente ao Remetente
- **O que mostra:** Fronteira tracejada envolvendo Order placement E seu tópico/fila de saída, enquanto Payment fica fora e precisa conhecer o endereço do broker/tópico para assinar.
- **Como ler:** Note que a fila/tópico mora *dentro* da fronteira tracejada de infraestrutura de Order placement, não na de Payment.
- **Insight:** A propriedade dos canais pelo remetente expõe acoplamento de infraestrutura — levando diretamente à escolha entre Single-Broker e Domain-Broker.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-20-5.svg

```text
  +--- Owned by Sender ---+
  | [Order placement] ..> (Topic/Queue) | ..> [Payment]
  +-----------------------+
```

### Figure 20-6 (p. 636, PDF 636) — Usando um Único Broker para Todo o Fluxo de Trabalho
- **O que mostra:** Uma fronteira tracejada única envolvendo todos os 7 serviços (Order placement, Payment, Order fulfillment, Warehouse, Inventory, Notification, Shipping) comunicando-se exclusivamente por um único Broker central.
- **Como ler:** Veja como todas as setas convergem no único Broker central — fácil de descobrir e monitorar, mas uma queda para tudo.
- **Insight:** Single-Broker minimiza infraestrutura e centraliza descoberta/governança com risco de ponto único de falha e teto de vazão.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-20-6.svg

```text
  [OrderPlacement][Payment][Fulfillment][Warehouse][Inventory][Notification][Shipping] <==> [1 SINGLE BROKER]
```

### Figure 20-7 (p. 638, PDF 638) — Usando o Padrão Domain-Broker para Atribuir Propriedade à Infraestrutura
- **O que mostra:** Quatro fronteiras de brokers alinhadas por domínio: Ordering/Payment Broker (Order placement + Payment), Fulfillment Broker (Order fulfillment + Shipping), Inventory Broker (Warehouse + Inventory) e Notification Broker (Notification).
- **Como ler:** Compare com a Figura 20-6: dividir um broker global em quatro brokers de domínio isola falhas e escala tráfego por domínio.
- **Insight:** Domain-Broker estende o particionamento por domínio até a infraestrutura de mensageria — trocando descoberta mais difícil e maior custo por isolamento de falhas e escalabilidade.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-20-7.svg

```text
  [Order+Pay + B1] ..> [Fulfill+Ship + B2] ..> [Notif + B4]   |   [B1] ..> [Warehouse+Inv + B3]
```
