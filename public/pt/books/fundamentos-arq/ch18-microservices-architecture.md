# FSA2 Capítulo 18: Arquitetura de Microsserviços

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 545–596 (PDF 545–596)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch18-microservices-architecture
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 36/36 extracted

> **Resumo direto:** Popularizada cedo por Martin Fowler e James Lewis (2014) e profundamente inspirada pelo Contexto Delimitado do DDD, a Arquitetura de Microsserviços é um estilo distribuído particionado por domínio de filosofia 'não compartilhar nada' que isola fisicamente cada função ou fluxo de negócio em seu próprio processo e banco privado — preferindo duplicação ao acoplamento. Separar lógica de domínio do reuso operacional via Sidecars e Malha de Serviços (ex.: Istio), evitar transações entre serviços corrigindo granularidade (ou recorrendo a Sagas com transações compensatórias) e tratar serverless como modelo de implantação entregam sete superpoderes 5★ (Modularidade, Manutenibilidade, Testabilidade, Implantabilidade, Evolubilidade, Escalabilidade e Tolerância a falhas) ao custo de $$$$$, Simplicidade 1★ e Responsividade 2★.

## §18.1 · Filosofia 'Não Compartilhar Nada' de Contexto Delimitado, Topologia, Granularidade, Isolamento de Dados e Camada de API (pp. 545–553)

> **Ideia simples:** Diferentemente da maioria dos estilos nomeados retrospectivamente, Microsserviços recebeu nome cedo por Martin Fowler e James Lewis (2014) para contrastar com os 'serviços gigantescos' da SOA. Sua filosofia central é o Contexto Delimitado do DDD ('não compartilhar nada'): preferir duplicação ao acoplamento para que cada serviço de propósito único possua seu próprio processo, código e banco privado — sem compartilhar bibliotecas de domínio (`Address`) nem colocar lógica de negócio ou orquestração na Camada de API.

Enquanto a maioria dos estilos recebe nome *depois* de emergir, **Microsserviços** foi batizado bem cedo — popularizado no **famoso artigo de blog de Martin Fowler e James Lewis em 2014** (p. 545). Fortemente inspirado pelo **Contexto Delimitado do DDD**, o estilo é chamado de arquitetura de **'não compartilhar nada'**: partes internas de um contexto delimitado (como `CatalogCheckout`) acoplam-se para trabalhar, mas **nunca se acoplam a nada externo** — favorecendo **duplicação em vez de reutilização** (ex.: duplicar a classe `Address` em cada contexto em vez de compartilhá-la), pois pela Primeira Lei reutilização exige acoplamento (pp. 545–546, 549–550).

**Topologia** (**Figura 18-1**, pp. 546–549): Serviços são muito menores e de propósito único do que na SOA (Cap. 17), EDA (Cap. 15) ou Baseada em Serviços (Cap. 14). Cada serviço roda em **seu próprio processo** (VM ou contêiner) com **seu próprio banco de dados** — eliminando disputa de recursos (banda, memória, disco) e falta de isolamento de servidores de aplicação multitenant — viabilizado por SOs open-source gratuitos, contêineres, nuvem e automação. O lado negativo é o **desempenho** (chamadas de rede + verificações de segurança em cada endpoint), tornando a granularidade decisiva.

**Granularidade** (pp. 550–551): Levar *micro* ao pé da letra produz serviços minúsculos e verborrágicos — uma **Grande Bola de Lama distribuída**. Como avisou **Martin Fowler**: *'O termo microsserviço é um rótulo, não uma descrição'* — criado por volta de 2007 para contrastar com os 'serviços gigantescos' da SOA, não como mandamento de tamanho mínimo. Três **diretrizes de granularidade** guiam a iteração: (1) **Propósito** — capturar um domínio ou fluxo funcionalmente coeso; (2) **Transações** — entidades que exigem transação atômica sugerem ficar no *mesmo* serviço para evitar transações distribuídas; (3) **Coreografia** — se serviços exigem comunicação intensa entre si para funcionar, reagrupe-os em um serviço maior.

**Isolamento de Dados e Camada de API** (pp. 551–553): Microsserviços vetam bancos compartilhados como pontos de integração — alertando contra a **Armadilha da Entidade** (não crie um serviço por tabela!). Sem banco único como fonte única de verdade, o arquiteto define um domínio dono do fato ou distribui dados via replicação/cache — ganhando **persistência poliglota** (cada equipe escolhe e troca sua tecnologia de banco sem afetar outras). Entre consumidores e serviços fica a **Camada de API (API Gateway)** ou proxy reverso. **Dica crucial** (p. 553): coloque na Camada de API **apenas roteamento de requisições e preocupações transversais** (segurança, monitoramento, logging) — **nunca lógica de negócio, mediação ou orquestração**, pois toda lógica interessante de domínio deve morar dentro de um contexto delimitado.

### Princípio: Delimite Cada Microsserviço por Coesão, Transações e Comunicação — Nunca por Linhas de Código ou Tabelas
- **Regra:** Projete cada microsserviço como um Contexto Delimitado físico de DDD (processo + banco privado, preferindo duplicação ao acoplamento), funda serviços excessivamente verborrágicos ou acoplados por transação iterativamente e mantenha a Camada de API estritamente livre de lógica de negócio.
- **Por que vale:** 'Micro' é um rótulo, não uma regra de tamanho; contextos delimitados bem dimensionados preservam autonomia e implantação independente sem gerar a latência e o caos transacional de uma Grande Bola de Lama distribuída.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Credita o post de 2014 de Martin Fowler e James Lewis pela nomeação precoce e o Contexto Delimitado de DDD ('não compartilhar nada', preferindo duplicação ao acoplamento) como filosofia central (pp. 545–546, 549–550).
- Apresenta a Figura 18-1 (pp. 548–549), explica o isolamento de processo resolvendo contenção de servidores multitenant, cita Martin Fowler ('O termo microsserviço é um rótulo, não uma descrição', ~2007 em reação à SOA) e dá os 3 critérios de granularidade: Propósito, Transações e Coreografia (pp. 550–551).
- Detalha Isolamento de Dados (alerta contra Entity Trap, fonte da verdade vs. replicação/cache, liberdade poliglota de bancos) e a Dica da Camada de API: apenas roteamento e preocupações transversais, NUNCA lógica de negócio ou orquestração (pp. 551–553).

**Inferência:**
- Sempre que um API Gateway acumula condicionais de negócio (`if (customer.tier === 'VIP')`) ou orquestração de fluxos, ele está silenciosamente virando um ESB centralizado de SOA.
- Acertar a granularidade é sempre iterativo: começar um pouco mais grosso e dividir apenas em costuras reais de transação/escala evita o custo alto de fundir serviços minúsculos demais.

*A auditoria de granularidade com 3 critérios abaixo é um exemplo criado aplicando Propósito, Transações e Coreografia para consolidar um design fragmentado demais.*

### Exemplo Prático (Criado): Aplicando Propósito, Transações e Coreografia para Corrigir Serviços de Pedido Fragmentados Demais
- **Cenário:** Uma equipe dividiu pedidos em 4 serviços CRUD por entidade (`OrderHeaderSvc`, `OrderLineItemSvc`, `OrderDiscountSvc`, `OrderTotalsSvc`) fazendo 14 chamadas síncronas por checkout com rollbacks distribuídos.
- **Implementação:** Aplique os três critérios da Seção 18.2.2 (Propósito, Transações, Coreografia) e remova regras de preço que vazaram para o API Gateway.

```text
BEFORE (Entity Trap + Chatty Distributed Big Ball of Mud):
  API Gateway (w/ VIP discount logic!) -> OrderHeaderSvc <-> OrderLineItemSvc <-> OrderDiscountSvc <-> OrderTotalsSvc

AFTER (Bounded-Context Granularity Fix):
  API Gateway : ONLY routing, JWT auth, rate limiting & request logging (zero domain logic!)
  OrderPlacement Service (1 cohesive bounded context + 1 private ACID PostgreSQL DB):
    - Owns order header, line items, discount calculation & totals atomically in 1 local DB tx
    - Duplicates lightweight local `Address` value object (zero shared `common-domain.jar`)
```

- **Resultado:** A latência de checkout cai de 680 ms para 42 ms, rollbacks distribuídos somem completamente e o time mantém Catálogo, Envio e Pagamento como contextos delimitados independentes.

### Como Aplicar
1. Defina cada microsserviço em torno de um Contexto Delimitado coeso de DDD (fluxo com propósito), nunca em torno de tabelas isoladas.
2. Agrupe entidades que exigem consistência atômica dentro da mesma fronteira de serviço.
3. Funda serviços que conversam excessivamente pela rede para concluir uma única ação de domínio.
4. Duplique objetos de valor simples entre contextos (`Address`) em vez de criar JARs/DLLs de domínio compartilhados.
5. Imponha regra estrita de que o API Gateway faz apenas roteamento, auth, rate limiting e telemetria — zero regras de negócio.
- **Onde usar:** Projeto ou refatoração de fronteiras de microsserviços e configuração de API Gateways.
- **Quando NÃO usar:** Não divida um monólito em microsserviços se as equipes não conseguirem sustentar pipelines CI/CD independentes, isolamento de dados e observabilidade distribuída.
- **Verificação:** Cada microsserviço é dono do seu banco/esquema privado, executa mutações sem transações distribuídas e mantém zero regras de negócio no API Gateway?

### Trade-Offs e Erros Comuns
- **Duplicação de código/modelos entre contextos delimitados vs. bibliotecas compartilhadas de domínio** Duplicação exige atualizar conceitos simples como `Address` separadamente quando necessário, mas elimina efeitos cascata e preserva implantação independente.
- [Erro comum] Microsserviços na Armadilha da Entidade (1 serviço CRUD por tabela).
- [Erro comum] API Gateway inteligente / Mediador acumulando orquestração ou regras de negócio na Camada de API.
- [Erro comum] Levar 'micro' ao pé da letra criando serviços minúsculos e verborrágicos (Grande Bola de Lama distribuída).

### Links
- [builds-on] **component-based-thinking/sec-8-2-creating-logical-architecture-and-approaches**: A Seção 18.2.3 aplica diretamente o alerta da Armadilha da Entidade do Capítulo 8 ao isolamento de dados em microsserviços.

- **Termos de busca:** microservices Martin Fowler James Lewis 2014 bounded context share-nothing duplication over reuse label not description granularity purpose transactions choreography data isolation polyglot persistence API layer gateway no business logic microsserviços contexto delimitado granularidade isolamento de dados camada API

---

## §18.2 · Reutilização Operacional (Sidecars e Malha de Serviços), Frontends e Comunicação Poliglota (pp. 553–565)

> **Ideia simples:** Microsserviços evitam acoplamento de *domínio*, mas se beneficiam de acoplamento *operacional* consistente (logging, monitoramento, circuit breakers, descoberta de serviços) — separado de forma limpa pelo padrão Sidecar conectado por um Plano de Serviço (ex.: Istio) em uma Malha de Serviços unificada. No frontend, equipes escolhem entre UI Monolítica pragmática ou Microfrontends alinhados a domínios (Luca Mezzalira, 2025). Entre serviços, a comunicação usa interoperabilidade heterogênea consciente de protocolo — suportando pilhas poliglotas até o extremo da 'Heterogeneidade Forçada' para impedir compartilhamento acidental de classes.

**Reutilização Operacional: Sidecars, Plano de Serviço, Malha de Serviços e Descoberta** (**Figuras 18-2 a 18-4**, pp. 553–559): Ao contrário da SOA (que misturava reuso de domínio e operacional), Microsserviços **separam acoplamento de domínio de acoplamento operacional**. Todo serviço precisa de **circuit breakers, logging e monitoramento** consistentes. O **padrão Sidecar** (**Figura 18-2**, pp. 554–555) isola preocupações operacionais em um componente separado ao lado de cada serviço (mantido por equipe de infra/plataforma para atualizar todos de uma vez). Ligar os sidecars a um **Plano de Serviço** (como **Istio**, **Figura 18-3**, pp. 556–557) cria uma **Malha de Serviços (Service Mesh)** (**Figura 18-4**, pp. 558–559), formando um console global para controlar monitoramento, logging e preocupações transversais. A **Descoberta de Serviços** — frequentemente na malha e na camada de API — localiza serviços automaticamente na rede, monitora frequência de pedidos e cria novas instâncias para prover **elasticidade** (p. 559).

**Frontends: UI Monolítica vs. Microfrontends** (**Figuras 18-5 e 18-6**, pp. 559–563): Embora a visão original incluísse a UI no contexto delimitado, restrições práticas da web geram dois padrões: (1) **Interface de Usuário Monolítica** (**Figura 18-5**, pp. 560–561) — único app desktop, mobile ou SPA JavaScript chamando via Camada de API; e (2) **Microfrontends** (**Figura 18-6**, pp. 562–563) — componentes de UI independentes com granularidade e isolamento alinhados aos microsserviços correspondentes (citando **Luca Mezzalira, *Building Micro-Frontends, 2nd Edition*, O'Reilly, 2025**).

**Comunicação e Heterogeneidade Forçada** (pp. 563–565): Microsserviços adotam **interoperabilidade heterogênea consciente de protocolo**: (1) **Consciente de protocolo** — sem hub central, serviços conhecem/padronizam o protocolo (REST, filas etc.); (2) **Heterogênea** — suporte total a ambientes poliglotas; (3) **Interoperabilidade** — serviços colaboram pela rede (ou assincronamente via eventos/mensagens do Cap. 15). O quadro ***Heterogeneidade Forçada*** (p. 565) narra o arquiteto-chefe pioneiro de uma startup mobile que obrigou **cada equipe a usar uma pilha tecnológica diferente** (Java vs. .NET) para tornar *impossível* compartilhar classes acidentalmente — invertendo a governança corporativa de pilha única para adequar a escala da tecnologia ao escopo restrito do problema.

### Princípio: Desacople Totalmente a Lógica de Domínio Enquanto Padroniza o Encanamento Operacional via Sidecars e Mesh
- **Regra:** Nunca compartilhe bibliotecas de domínio entre serviços, mas unifique a infraestrutura operacional transversal (circuit breakers, logging, monitoramento, descoberta) via Sidecars gerenciados por um Plano/Malha de Serviços.
- **Por que vale:** Acoplamento de domínio quebra evolução independente, enquanto inconsistência operacional quebra confiabilidade e atualizações; Sidecars + Service Mesh resolvem o segundo problema sem reintroduzir o primeiro.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Apresenta Sidecar (Figura 18-2, pp. 554–555: circuit breaker, logging, monitoramento), Plano de Serviço conectando sidecars (Istio; Figura 18-3, pp. 556–557), Malha de Serviços holística (Figura 18-4, pp. 558–559) e Descoberta de Serviços promovendo elasticidade (p. 559).
- Contrasta UI Monolítica (Figura 18-5, pp. 560–561) com Microfrontends (Figura 18-6, pp. 562–563), citando Building Micro-Frontends, 2nd Edition de Luca Mezzalira (O'Reilly, 2025).
- Decompõe 'interoperabilidade heterogênea consciente de protocolo' em 3 partes (pp. 563–564) e traz o quadro Heterogeneidade Forçada (startup mobile exigindo Java vs. .NET entre equipes para impedir compartilhamento acidental de classes, p. 565).

**Inferência:**
- Sidecars + Service Mesh viabilizam operacionalmente microsserviços poliglotas: um sidecar Envoy/Istio injeta mTLS, tracing e retries idênticos em serviços Rust e Python sem duplicar SDKs.
- Microfrontends compensam sobretudo quando várias equipes autônomas implantam fatias de UI separadamente; com 1–2 equipes de frontend, uma UI Monolítica sobre microsserviços é bem mais simples.

*O exemplo de política operacional Istio abaixo é um exemplo criado ilustrando o controle operacional uniforme da Figura 18-3 sobre serviços poliglotas.*

### Exemplo Prático (Criado): Unificando Serviços Poliglotas Sob uma Única Política de Sidecar na Malha de Serviços
- **Cenário:** Três contextos delimitados rodam em pilhas diferentes (`Catalog` em Go, `Pricing` em Python, `Billing` em Java) e a segurança exige mTLS + circuit breakers uniformes sem mexer no código de domínio.
- **Implementação:** Anexe um proxy sidecar idêntico a cada pod e configure circuit breakers e telemetria centralmente pelo Plano de Serviço (Istio).

```text
# Service Plane Policy (applied uniformly across Go, Python & Java sidecars)
apiVersion: networking.istio.io/v1
kind: DestinationRule
metadata:
  name: uniform-circuit-breaker
spec:
  host: "*.prod.svc.cluster.local"
  trafficPolicy:
    tls: { mode: ISTIO_MUTUAL }
    outlierDetection:
      consecutive5xxErrors: 3
      baseEjectionTime: 30s
```

- **Resultado:** A equipe de plataforma aplica atualizações de mTLS e circuit breaker em todas as equipes poliglotas simultaneamente mantendo equipes de domínio 100% desacopladas.

### Como Aplicar
1. Separe preocupações operacionais (logging, monitoramento, circuit breakers, mTLS, descoberta) em um Sidecar da equipe de Plataforma em vez de duplicar código ou criar libs de domínio compartilhadas.
2. Adote Service Mesh (ex.: Istio) quando o número de serviços tornar atualizações operacionais individuais custosas (veja trade-offs da Tabela 20-1 no Cap. 20).
3. Comece com UI Monolítica salvo quando múltiplas equipes de frontend bloqueiam umas às outras — então avalie Microfrontends.
4. Padronize protocolos de comunicação (REST/gRPC/eventos) permitindo escolher a pilha adequada a cada contexto delimitado.
- **Onde usar:** Ecossistemas de microsserviços poliglotas de médio a grande porte enfrentando inconsistência em observabilidade, resiliência ou segurança.
- **Quando NÃO usar:** Sistemas pequenos de 3 a 5 serviços onde uma malha Istio completa e pipelines de Microfrontends geram mais custo operacional do que benefício.
- **Verificação:** Sua equipe de plataforma consegue atualizar logging, tracing ou circuit breakers em todos os microsserviços sem exigir PRs de código em cada repositório de domínio?

### Trade-Offs e Erros Comuns
- **UI Monolítica vs. Microfrontends (Figs. 18-5 vs. 18-6)** UI Monolítica simplifica consistência visual e desempenho de bundle, enquanto Microfrontends estendem a implantação independente até o navegador ao custo de maior complexidade de integração.
- [Erro comum] Implantar Service Mesh pesado antes de ter volume de serviços ou equipe de plataforma que justifique a complexidade.
- [Erro comum] Usar 'Heterogeneidade Forçada' como desculpa para proliferação gratuita de linguagens sem capacidade de manutenção.
- [Erro comum] Implementar bibliotecas diferentes de circuit breaker e monitoramento em cada microsserviço.

### Links
- [extended-by] **architecture-patterns/sec-20-1-reuse-hexagonal-and-service-mesh**: A análise de acoplamento ortogonal e a Tabela 20-1 do Capítulo 20 detalham todos os trade-offs dos padrões Sidecar e Service Mesh introduzidos aqui.

- **Termos de busca:** operational reuse sidecar pattern circuit breaker logging monitoring service plane Istio service mesh service discovery monolithic user interface microfrontends Luca Mezzalira protocol-aware heterogeneous interoperability forced heterogeneity Java .NET sidecar malha de serviços plano de serviço microfrontends heterogeneidade forçada

---

## §18.3 · Coreografia vs. Orquestração, Sagas e Topologias de Banco de Dados por Serviço (pp. 565–585)

> **Ideia simples:** A coreografia preserva o desacoplamento máximo (ex.: `Customer wish list` chama `Customer demographics`), mas em fluxos complexos o primeiro serviço vira um Front Controller sobrecarregado — caso em que um orquestrador localizado (`Place order`) concentra o acoplamento com mais clareza. Para transações entre serviços, a regra nº 1 é NÃO FAÇA — corrija a granularidade do serviço! Apenas quando '-ilidades' conflitantes obrigarem a separação, use o padrão Saga com transações compensatórias (desfazendo passos bem-sucedidos em erro, com alto tráfego de rede). Por fim, Microsserviços é o ÚNICO estilo que exige particionamento de dados: Banco por Serviço é o padrão, admitindo no máximo 5–6 serviços dividindo um banco em um contexto delimitado mais amplo.

**Coreografia vs. Orquestração** (**Figuras 18-7 a 18-10**, pp. 565–574): Na **Coreografia** (sem mediador central), serviços chamam pares diretamente: na **Figura 18-7** (p. 568), o usuário pede *'Get wish list for customer 123'* e `Customer wish list` chama `Customer demographics` (`get_name` -> `'Mark'`). Na **Orquestração localizada** (**Figura 18-8**, p. 570), um mediador dedicado (`ReportCustomerInformation`) coordena *'Get all data for customer 123'*. Em processos complexos (*'Place an order to purchase a book'*), coreografia pura (**Figura 18-9**, p. 572) transforma `Order placement` (`Workflow owner`) em um **Front Controller** coordenando `Payment` (`pay_for_order`) e `Inventory` (`update_inventory`) *além* de seu próprio domínio; já a orquestração localizada (**Figura 18-10**, p. 574) concentra a coordenação em `Place order`, preservando os demais serviços mais limpos.

**Transações e Sagas** (**Figuras 18-11 e 18-12**, pp. 574–579): Transações entre serviços violam o desacoplamento e criam o pior tipo de conascência dinâmica: **conascência de valor**. Conselho nº 1 (**Dica**, p. 575): **evite transações entre microsserviços — corrija a granularidade do serviço!** (E segunda **Dica**, p. 579: se transações cruzadas dominarem o sistema, Microsserviços provavelmente é a escolha errada!) Quando características conflitantes exigirem separação, use o **padrão Saga** (**8 padrões Saga transacionais** aprofundados no Cap. 12 de *Software Architecture: The Hard Parts*, 2021, com Pramod Sadalage e Zhamak Dehghani). No caminho feliz (**Figura 18-11**, p. 577, *'Register a new customer'*), o mediador atualiza `Customer profile` e `Credit card wallet`. Em erro (**Figura 18-12**, pp. 578–579), o **framework de transações compensatórias** executa **7 passos exatos**: (1) Requisição chega ao mediador -> (2) Chama `Credit card wallet` -> (3) Sucesso (frequentemente em estado `pending`) -> (4) Chama `Customer profile` -> (5) `Customer profile` **falha** -> (6) Mediador envia **compensação/desfazimento** para `Credit card wallet` -> (7) Retorna erro ao usuário — gerando alto tráfego de rede e complexidade com requisições concorrentes lendo estado `pending`.

**Topologias de Dados: Banco por Serviço vs. Contexto Delimitado Mais Amplo** (**Figuras 18-13 a 18-15**, pp. 579–585): Microsserviços é o **único estilo que exige separação de dados** — nem banco monolítico nem bancos de domínio amplos funcionam. Compartilhar um banco monolítico entre **60 microsserviços** (**Figura 18-13**, p. 580) destrói o **controle de mudanças** (renomear coluna ou excluir tabela obriga coordenar 5 dúzias de serviços), **rompe o contexto delimitado físico**, gera gargalos de **escalabilidade/elasticidade** (esgotamento de connection pools -> timeouts) e cria **ponto único de falha**. Logo, o padrão é **Banco de Dados por Serviço** (**Figura 18-14**, p. 582), liberando inclusive troca de motor de banco (relacional -> documental). Quando necessário, **poucos serviços podem dividir um banco** (**Figura 18-15**, p. 584) — **recomendação máxima: não mais que 5 ou 6 serviços** — formando um **contexto delimitado mais amplo** (ex.: serviços por tipo de pagamento — cartão, vale-presente, PayPal, pontos — ou por método de envio), aceitando coordenação mais delicada de mudanças de esquema.

### Princípio: Corrija a Granularidade Antes de Recorrer a Sagas e Garanta Banco por Serviço (Máximo ≤5–6 em Contexto Amplo)
- **Regra:** Trate transações frequentes entre serviços como sintoma de granularidade errada; adote Banco por Serviço por padrão, limite qualquer banco compartilhado justificado a no máximo 5–6 serviços e use Sagas compensatórias apenas como exceção deliberada.
- **Por que vale:** Transações cruzadas criam conascência de valor, condições de corrida em estado pendente e tráfego pesado de compensação, enquanto dividir banco entre dezenas de serviços destrói contextos delimitados, pools de conexão e deploys independentes.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Ilustra Coreografia (`Customer wish list` -> `Customer demographics` `get_name`/`"Mark"`, Fig. 18-7, p. 568), Orquestração localizada (`ReportCustomerInformation`, Fig. 18-8, p. 570), coreografia complexa Front Controller (`Order placement` -> `Payment`/`Inventory`, Fig. 18-9, p. 572) e orquestração complexa (`Place order`, Fig. 18-10, p. 574).
- Alerta que transações cruzadas criam conascência de valor; traz duas Dicas ('corrija granularidade' p. 575; 'se dominar, microsserviços é errado' p. 579); detalha Saga feliz (Fig. 18-11) e 7 passos de compensação com estado `pending` (Fig. 18-12, pp. 576–579), citando 8 padrões Saga no Cap. 12 de Software Architecture: The Hard Parts (2021).
- Afirma que Microsserviços é o ÚNICO estilo que exige separação de dados; ilustra riscos de banco monolítico com 60 serviços (Fig. 18-13, p. 580), Banco por Serviço (Fig. 18-14, p. 582) e contexto delimitado mais amplo com no máximo 5–6 serviços compartilhando banco (tipos de pagamento ou envio; Fig. 18-15, pp. 583–585).

**Inferência:**
- Ao decidir entre fundir `Customer profile` e `Credit card wallet` ou implementar uma Saga como na Figura 18-12, cheque se ambos têm requisitos idênticos de escala/compliance — se sim, fundir elimina a Saga.
- Monitorar saturação de pool de conexões por serviço avisa cedo quando um banco compartilhado começa a ultrapassar o teto de 5–6 serviços.

*A máquina de estados de Saga compensatória abaixo é um exemplo criado implementando exatamente os 7 passos da Figura 18-12 com estado `pending`.*

### Exemplo Prático (Criado): Implementando a Saga Compensatória de 7 Passos da Figura 18-12 com Estado `PENDING`
- **Cenário:** Conformidade PCI-DSS obriga manter `CreditCardWallet` em quantum isolado de `CustomerProfile`, mas o cadastro de novo cliente precisa concluir atomicamente em ambos.
- **Implementação:** Coordene via mediador localizado `CustomerRegistrationSaga` usando estados `PENDING` e chamadas compensatórias idempotentes em caso de falha.

```text
async function registerCustomerSaga(cmd) {
  // Step 1->2->3: Create wallet record in PENDING state
  const wallet = await walletClient.createPending(cmd.cardToken, cmd.sagaId);
  try {
    // Step 4: Create customer profile
    const profile = await profileClient.createActive(cmd.profile, cmd.sagaId);
    await walletClient.confirmActive(wallet.id, cmd.sagaId);
    return { status: 'REGISTERED', profileId: profile.id };
  } catch (err) {
    // Step 5 (Profile FAILED) -> Step 6: Compensating undo on Wallet!
    await walletClient.compensateCancel(wallet.id, cmd.sagaId);
    // Step 7: Propagate failure back to caller
    throw new SagaRolledBackError('Customer registration rolled back', { cause: err });
  }
}
```

- **Resultado:** Nenhum cartão ativo órfão sobrevive a uma falha de gravação do perfil mantendo o isolamento PCI — e chaves de idempotência (`sagaId`) protegem retentativas da Falácia #10.

### Como Aplicar
1. Prefira Coreografia para interações simples de 2 serviços; introduza um Orquestrador localizado quando um serviço de domínio virar um Front Controller sobrecarregado.
2. Antes de implementar uma Saga, pergunte se fundir os dois serviços corrige a granularidade e elimina a transação distribuída.
3. Adote Banco por Serviço por padrão; só permita banco compartilhado em contexto delimitado mais amplo documentado com <=5–6 serviços afins.
4. Quando uma Saga for realmente necessária, implemente estados `PENDING`, compensações idempotentes e recuperação para falhas na compensação (Falácia #10).
- **Onde usar:** Projeto de fluxos de microsserviços, resolução de consistência entre serviços e decomposição de bancos legados compartilhados.
- **Quando NÃO usar:** Não construa Sagas cruzando 10+ tabelas fortemente acopladas de uma única transação — mantenha-as em um serviço mais grosso ou monólito modular.
- **Verificação:** Você consegue renomear uma coluna no banco do Serviço A sem implantar ou testar nada além do Serviço A (ou no máximo 5–6 serviços de um contexto amplo documentado)?

### Trade-Offs e Erros Comuns
- **Banco por Serviço vs. Banco Compartilhado em Contexto Amplo (≤5–6 serviços)** Banco por Serviço maximiza controle de mudanças, liberdade poliglota, escalabilidade e isolamento de falhas, enquanto dividir banco entre ≤5–6 serviços irmãos (ex.: tipos de pagamento) evita sincronização complexa ao custo de deploys coordenados de esquema.
- [Erro comum] Compartilhar um banco monolítico entre 60 microsserviços (destruindo contextos delimitados, pools de conexão, disponibilidade e controle de mudanças).
- [Erro comum] Abusar de Sagas para remendar serviços granulares demais em vez de corrigir a granularidade.
- [Erro comum] Deixar um serviço coreografado virar um Front Controller gigante orquestrando fluxos sem relação.

### Links
- [extended-by] **arch-hard-parts/ch12**: Richards e Ford referenciam explicitamente o Capítulo 12 de Software Architecture: The Hard Parts (2021) para os oito padrões Saga transacionais.
- [builds-on] **modularity/sec-3-2-cohesion-coupling-connascence**: Transações entre serviços exemplificam a pior conascência dinâmica do Capítulo 3 — conascência de valor — exigindo atualizações coordenadas entre processos.

- **Termos de busca:** choreography orchestration Front Controller ReportCustomerInformation Place order Saga pattern compensating transactions pending state 7 steps connascence of value The Hard Parts 8 Saga patterns database per service 60 services monolithic DB broader bounded context 5 6 services coreografia orquestração transações compensatórias banco por serviço

---

## §18.4 · Nuvem e Serverless, Riscos Comuns (Grains of Sand), Governança, Topologias de Equipe, Avaliações 2ª ed. e Caso de Monitoramento Médico (pp. 585–596)

> **Ideia simples:** Microsserviços é 'nativa da nuvem' — e Serverless (AWS Lambda, Google Cloud Functions, Azure Functions) é um modelo de implantação de Microsserviços, NÃO um estilo arquitetural separado! Quatro grandes riscos dominam: Grains of Sand (serviços pequenos demais, cunhado por Mark Richards em 2016), comunicação excessiva entre serviços, compartilhamento exagerado de dados e reuso de bibliotecas customizadas (JAR/DLL) que rompem contextos delimitados. Governe acoplamento estático via SBOM/dependências e acoplamento dinâmico via logs padronizados ou registro no ZooKeeper/servidor de configuração; alinhe com equipes de fluxo por domínio + sidecars da plataforma; e pese seus sete superpoderes 5★ contra custo $$$$$, Simplicidade 1★ e Responsividade 2★ — brilhantemente ilustrado pelo sistema de Monitoramento Médico de Pacientes com 6 sinais vitais.

**Considerações sobre a Nuvem e Serverless** (pp. 585–586): Microsserviços rodam on-premises via **Kubernetes** ou **Cloud Foundry**, mas encaixam-se tão bem em nuvem que são chamados de **'nativos da nuvem'**. Ponto decisivo: Richards e Ford explicam por que **Serverless** (**AWS Lambda, Google Cloud Functions, Azure Functions**) NÃO entra como estilo separado — **Serverless é um modelo de implantação do estilo de Microsserviços**, pois uma função sob demanda de propósito único coincide com a definição de microsserviço granular (podendo ser implantado tanto como função serverless quanto como contêiner Kubernetes).

**Quatro Riscos Comuns e Governança** (pp. 586–589): (1) **Antipadrão Grains of Sand (Grãos de Areia)** (cunhado por **Mark Richards em 2016**; aprofundado no Cap. 7 de *Software Architecture: The Hard Parts*) — criar serviços finos demais como grãos de areia (*micro* refere-se ao propósito único, não ao tamanho); (2) **Comunicação excessiva entre serviços** (corrigida consolidando serviços mais grossos); (3) **Compartilhamento excessivo de dados**; (4) **Reuso de código via bibliotecas customizadas (JARs/DLLs)** que rompem contextos delimitados. A **Governança** previne decadência estrutural controlando **acoplamento estático** (bibliotecas compartilhadas E contratos — destacando na p. 588 que *mesmo ao usar protocolos de comunicação assíncrona para desacoplar dinamicamente os serviços, eles continuam estaticamente acoplados pelo contrato compartilhado independentemente do tipo de protocolo* — via **SBOM / lista de materiais de software**, scripts de deploy e ferramentas de dependências) e **acoplamento dinâmico** (mais difícil! Governado por duas técnicas: (a) **logs consistentes de chamadas interserviços** usando biblioteca de API de logging uniforme analisada por funções de aptidão; e (b) **entradas de registro na inicialização** — cada serviço registra em JSON suas chamadas interserviços em um servidor de configuração ou **Apache ZooKeeper**, gerando um mapa vivo do ecossistema).

**Topologias de Equipe e Avaliações da 2ª Edição** (**Figura 18-16**, pp. 589–593): Particionados por domínio, Microsserviços funcionam melhor com **equipes multifuncionais por domínio** e **mal com equipes tecnicamente particionadas** (UI, backend, DBA). Nas Topologias de Equipe: **Alinhadas a fluxos** brilham quando fluxos alinham-se a contextos delimitados (se cruzam muitos serviços, realinhe granularidade ou mude de estilo); **Capacitadoras** provêm capacidades especializadas compartilhadas e apoiam sidecars; **Subsistemas complicados** isolam subdomínios difíceis; **Plataforma** cria/mantém Sidecars, Service Mesh, APIs e automação DevOps. **Avaliações exatas da 2ª ed. (Figura 18-16, p. 592)**: **Custo geral = `$$$$$`** (único estilo 5 cifrões!), **Particionamento = `Domínio`**, **Quanta = `1 a muitos`**, **Simplicidade = `1★`**, **Modularidade = `5★`**, **Manutenibilidade = `5★`**, **Testabilidade = `5★`**, **Implantabilidade = `5★`**, **Evolubilidade = `5★`**, **Responsividade = `2★`** (saltos de rede + segurança por endpoint + latência de dados — mitigada com cache, replicação e coreografia), **Escalabilidade = `5★`**, **Elasticidade = `4★`** e **Tolerância a falhas = `5★`**.

**Caso de Uso Canônico: Monitoramento Médico de Pacientes** (**Figura 18-17**, pp. 593–596): Sistemas com alta modularidade funcional e de dados brilham em Microsserviços. Seis serviços independentes de sinais vitais — **`Heart Rate`, `Blood Pressure`, `Oxygen Level`, `Blood Sugar`, `Respiration Rate` e `Body Temperature`** — mantêm cada um seu **Banco de Dados** privado (com colaboração eventual, como Heart Rate consultando monitoramento de sono) e publicam assincronamente para o serviço compartilhado **`Display vital signs`** (monitor no quarto) e para o **`Alert Staff`** (alerta a enfermeiros/médicos). Destaca três superpoderes: **Tolerância a falhas** (queda de um sinal vital preserva os outros cinco ativos), **Testabilidade** (escopo isolado de teste em Blood Pressure) e **Evolubilidade** (adicionar novo monitor de sinal vital não afeta nenhum outro serviço). Leituras recomendadas (p. 596): Sam Newman (2021), Luca Mezzalira (2025) e Mark Richards (2016 × 2).

### Princípio: Trate Microsserviços como Potência Evolutiva — Não Padrão Gratuito — e Governe Acoplamento Estático e Dinâmico
- **Regra:** Adote Microsserviços apenas quando seus superpoderes 5★ de engenharia, escala e tolerância a falhas compensarem custo $$$$$, Simplicidade 1★ e Responsividade 2★ — e governe continuamente acoplamento estático (SBOM/contratos) e dinâmico (logs/mapa ZooKeeper) para evitar a deriva Grains of Sand.
- **Por que vale:** Sem governança ativa de acoplamento e equipes alinhadas ao domínio, microsserviços perdem rapidamente a agilidade e viram monólitos distribuídos lentos e caríssimos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Explica o encaixe nativo da nuvem (Kubernetes, Cloud Foundry, AWS) e classifica explicitamente Serverless (AWS Lambda, Google Cloud Functions, Azure Functions) como modelo de implantação de Microsserviços, não estilo separado (pp. 585–586).
- Lista 4 riscos comuns: Grains of Sand (cunhado por Mark Richards em 2016; Cap. 7 de The Hard Parts), comunicação excessiva, compartilhamento exagerado de dados e bibliotecas customizadas (JARs/DLLs) rompendo contextos delimitados (pp. 586–587).
- Detalha governança de acoplamento estático (SBOM, scripts de deploy, gerenciadores de dependências, contratos) e dinâmico (biblioteca de logging consistente + funções de aptidão; registro JSON de chamadas na inicialização em servidor de configuração / Apache ZooKeeper) (pp. 587–589).
- Mapeia todas as 4 Topologias de Equipe (pp. 589–590), apresenta as avaliações exatas da Figura 18-16 ($$$$$, Domínio, 1 a muitos; sete 5★; 4★ Elasticidade; 2★ Responsividade; 1★ Simplicidade, pp. 591–593), percorre o Sistema de Monitoramento Médico de 6 sinais vitais (Figura 18-17, pp. 593–596) e recomenda 4 livros (Newman 2021, Mezzalira 2025, Richards 2016 × 2).

**Inferência:**
- Como Microsserviços pontua 2★ em Responsividade, equipes devem tratar cache, replicação de dados e coreografia assíncrona como ferramentas de desempenho de primeira classe.
- Comparar a Figura 18-16 (`$$$$$`, Responsividade 2★, toda Engenharia 5★) com a Figura 16-18 (Espaço: `$$$$`, Responsividade/Elasticidade 5★, Testabilidade 1★) deixa imediato por que ambos resolvem vetores opostos.

*O manifesto de acoplamento dinâmico no ZooKeeper e a checagem de SBOM abaixo são exemplos criados implementando a governança estática e dinâmica da Seção 18.6.*

### Exemplo Prático (Criado): Governando Acoplamento Estático (SBOM) e Dinâmico (Registro de Chamadas na Inicialização)
- **Cenário:** Um ecossistema de 35 microsserviços está derivando para verborragia Grains of Sand e JARs customizados de domínio compartilhados.
- **Implementação:** Combine checagem automatizada de SBOM no CI (barrando pacotes customizados de domínio compartilhados) com registro JSON na inicialização em servidor de configuração/ZooKeeper para funções de aptidão de grafo dinâmico.

```text
// 1. Startup Registry Manifest pushed to ZooKeeper / Config Server (/call-graph/heart-rate)
{
  "service": "heart-rate-service",
  "outboundCalls": [
    { "target": "display-vital-signs", "protocol": "async-event" },
    { "target": "alert-staff",         "protocol": "async-event" },
    { "target": "sleep-monitoring",    "protocol": "http-sync" }
  ]
}
// 2. Dynamic Coupling Fitness Function: FAIL if any service exceeds 4 sync outbound targets
// 3. Static Coupling Fitness Function (SBOM): FAIL if >2 services depend on any internal domain pkg
```

- **Resultado:** Arquitetos obtêm mapa sempre atualizado das chamadas interserviços e barram verborragia Grains of Sand ou JARs de domínio compartilhados já no primeiro PR.

### Como Aplicar
1. Confirme que o domínio possui modularidade natural de funções e dados (como os 6 sinais vitais) e maturidade DevOps para o custo $$$$$.
2. Escolha contêineres (Kubernetes) ou Serverless (Lambda/Cloud Functions) apenas como modelos de implantação adequados à carga de cada serviço.
3. Imponha checagens de acoplamento estático via SBOM/dependências e dinâmico via logging padronizado ou registro de chamadas na inicialização.
4. Organize equipes alinhadas a fluxos por domínio apoiadas por equipes de Plataforma mantendo Sidecars e pipelines DevOps.
- **Onde usar:** Domínios grandes, altamente modulares e em rápida evolução exigindo escala independente, isolamento extremo de falhas e entrega contínua por múltiplas equipes.
- **Quando NÃO usar:** Equipes pequenas, orçamentos enxutos, transações monolíticas sensíveis à latência (Responsividade 2★) ou organizações presas a silos técnicos UI/Backend/DBA.
- **Verificação:** Você consegue adicionar um novo serviço de contexto delimitado (como um 7º monitor de sinal vital) e implantá-lo em produção sem editar, retestar ou reimplantar nenhum serviço existente?

### Trade-Offs e Erros Comuns
- **Sete superpoderes 5★ de Engenharia/Escala/Tolerância a Falhas vs. Custo $$$$$, Simplicidade 1★ e Responsividade 2★** Nenhum outro estilo iguala a combinação de modularidade, evolubilidade, implantabilidade, testabilidade, manutenibilidade, escalabilidade e tolerância a falhas — porém tem o maior custo ($$$$$) e baixa responsividade pela latência de rede, segurança e saltos de dados.
- [Erro comum] Grains of Sand (Mark Richards, 2016): fatiar serviços finos demais até a conversa de rede sufocar o trabalho útil.
- [Erro comum] Tratar Serverless como estilo arquitetural em vez de modelo de implantação de microsserviços.
- [Erro comum] Compartilhar JARs/DLLs customizados de domínio entre serviços, dissolvendo contextos delimitados.
- [Erro comum] Operar microsserviços com equipes em silos técnicos UI/Backend/DBA.

### Links
- [applied-in] **choosing-the-appropriate-architecture-style/sec-19-3-case-studies-silicon-sandwiches-and-ggg**: O Capítulo 19 aplica diretamente este estilo de Microsserviços ao estudo de caso distribuído Going, Going, Gone (Figuras 19-5 e 19-6).

- **Termos de busca:** cloud-native serverless AWS Lambda Google Cloud Functions Azure Functions deployment model Kubernetes Cloud Foundry Grains of Sand Mark Richards 2016 shared JAR DLL SBOM ZooKeeper dynamic coupling governance team topologies Figure 18-16 $$$$$ 5 stars medical patient monitoring Heart Rate Blood Pressure Oxygen Level Blood Sugar Respiration Rate Body Temperature Display vital signs Alert Staff Sam Newman Luca Mezzalira serverless grãos de areia monitoramento médico

---

## Todas as 17 Figuras Inspecionadas (Redesenhos Originais)

### Figure 18-1 (p. 549, PDF 549) — Topologia do Estilo de Arquitetura de Microsserviços
- **O que mostra:** Requisições de clientes entrando em uma Camada de API à frente de cinco Serviços independentes de propósito único (alguns escalados em múltiplas instâncias), cada um encapsulando seus Módulos e Banco privado, com ligações síncronas/assíncronas opcionais.
- **Como ler:** Note que cada coluna azul vertical é um contexto delimitado autônomo (processo + módulos + banco privado) capaz de escalar independentemente.
- **Insight:** O isolamento físico de processo e banco elimina contenção multitenant e cria verdadeiros quanta arquiteturais independentes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-1.svg

```text
  [Client Requests] -> [API Layer] -> [Svc 1 + DB1] [Svc 2 + DB2] [Svc 3 + DB3] [Svc 4 + DB4] [Svc 5 + DB5]
```

### Figure 18-2 (p. 555, PDF 555) — O Padrão Sidecar em Microsserviços
- **O que mostra:** Dois microsserviços separando componentes de Domínio de um componente operacional Sidecar (Circuit breaker, Logging, Monitoring, ...) com seu próprio Banco.
- **Como ler:** Compare a grade superior de domínio (única por serviço) com a caixa operacional inferior idêntica (reutilizável em todos os serviços).
- **Insight:** Sidecars permitem reuso operacional limpo e atualizações centralizadas de infraestrutura sem introduzir acoplamento de domínio.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-2.svg

```text
  [Service 1: Domain | Sidecar(CB,Log,Mon) | DB]   [Service 2: Domain | Sidecar(CB,Log,Mon) | DB]
```

### Figure 18-3 (p. 557, PDF 557) — O Plano de Serviço Conecta Sidecars em uma Malha de Serviços
- **O que mostra:** Dois microsserviços com Sidecars conectados horizontalmente a um Plano de serviço vertical central (ex.: Istio).
- **Como ler:** Observe que serviços de domínio e bancos não tocam no Plano de serviço diretamente — apenas seus Sidecars uniformes.
- **Insight:** Um Plano de Serviço (como Istio) transforma sidecars isolados em uma Malha de Serviços governada de forma consistente.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-3.svg

```text
  [Svc 1 + DB1 / Sidecar] ---> [ Service Plane (Istio) ] <--- [Sidecar / Svc 2 + DB2]
```

### Figure 18-4 (p. 559, PDF 559) — A Malha de Serviços Formando uma Visão Holística Operacional dos Microsserviços
- **O que mostra:** Uma grade de microsserviços (cada um dividido em metade verde de domínio e metade azul de sidecar) interligados exclusivamente pelas metades azuis de sidecar por conexões vermelhas da malha.
- **Como ler:** Observe como toda linha vermelha da malha liga-se estritamente ao lado azul do sidecar, deixando as metades verdes de domínio totalmente independentes.
- **Insight:** A malha de serviços fornece um console global único para acoplamento operacional (monitoramento, logging, descoberta) ortogonal aos domínios.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-4.svg

```text
  [Dom|SC]===mesh===[Dom|SC]===mesh===[Dom|SC]   (Domain isolated; Sidecars globally meshed)
```

### Figure 18-5 (p. 561, PDF 561) — Arquitetura de Microsserviços com Interface de Usuário Monolítica
- **O que mostra:** Uma única Interface de usuário monolítica (SPA web, mobile ou desktop) comunicando-se via Camada de API com cinco microsserviços isolados.
- **Como ler:** Compare a caixa superior unificada de UI com as cinco colunas particionadas de serviços abaixo.
- **Insight:** Um frontend monolítico é o padrão pragmático quando restrições web ou equipes pequenas de UI tornam dividir a interface desnecessário.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-5.svg

```text
  [     Monolithic User Interface     ] -> [API Layer] -> [Svc1+DB1] [Svc2+DB2] ... [Svc5+DB5]
```

### Figure 18-6 (p. 563, PDF 563) — Padrão de Microfrontend em Microsserviços
- **O que mostra:** Um contêiner Microfrontend composto por cinco componentes independentes de UI comunicando-se pela Camada de API com microsserviços correspondentes.
- **Como ler:** Acompanhe o alinhamento vertical de cada componente de UI independente passando pela Camada de API até seu serviço de backend.
- **Insight:** Microfrontends estendem a granularidade de contexto delimitado e a implantação independente até a camada de interface.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-6.svg

```text
  [UI Comp 1][UI Comp 2][UI Comp 3][UI Comp 4][UI Comp 5] -> [API Layer] -> [Svc 1..5 + DB 1..5]
```

### Figure 18-7 (p. 568, PDF 568) — Usando Coreografia em Microsserviços para Gerenciar Coordenação
- **O que mostra:** Requisição 'Get wish list for customer 123' entra via API em Customer wish list, que chama diretamente Customer demographics (get_name -> 'Mark') e devolve o resultado.
- **Como ler:** Note a ausência de qualquer mediador central — os serviços pares comunicam-se diretamente.
- **Insight:** A coreografia preserva o desacoplamento de contextos delimitados em colaborações diretas simples.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-7.svg

```text
  User -> [API] -> [Customer wish list] --get_name--> [Customer demographics]
                   [Customer wish list] <--"Mark"---- [Customer demographics]
```

### Figure 18-8 (p. 570, PDF 570) — Usando Orquestração em Microsserviços
- **O que mostra:** Requisição 'Get all data for customer 123' vai pela API a um orquestrador localizado dedicado (ReportCustomerInformation) que chama Customer wish list e Customer demographics.
- **Como ler:** Compare com a Figura 18-7: um serviço mediador sem banco agora coordena os dois serviços de domínio.
- **Insight:** Serviços orquestradores localizados agregam fluxos multi-serviço de forma limpa sem recriar um ESB corporativo global.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-8.svg

```text
  User -> [API] -> [ReportCustomerInformation] -> [Customer wish list] & [Customer demographics]
```

### Figure 18-9 (p. 572, PDF 572) — Usando Coreografia para um Processo de Negócio Complexo (Front Controller)
- **O que mostra:** Requisição 'Place an order to purchase a book' chega a Order placement (Workflow owner), que coordena Payment (pay_for_order) e Inventory (update_inventory) além de sua própria lógica.
- **Como ler:** Note Order placement acumulando dois papéis: serviço de domínio e coordenador Front Controller do fluxo.
- **Insight:** Em fluxos coreografados complexos, o serviço de entrada vira um Front Controller cujos papéis duplos elevam complexidade e acoplamento.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-9.svg

```text
  User -> [API] -> [Order placement (Workflow owner)] ..pay_for_order..> [Payment]
                                                      ..update_inventory.> [Inventory]
```

### Figure 18-10 (p. 574, PDF 574) — Usando Orquestração para um Processo de Negócio Complexo
- **O que mostra:** Requisição 'Place an order to purchase a book' chega a um mediador dedicado Place order (Workflow owner) que orquestra Order placement, Inventory e Payment separadamente.
- **Como ler:** Compare com a Figura 18-9: a coordenação sai para Place order, deixando Order placement focado em sua única responsabilidade.
- **Insight:** Quando um fluxo de domínio é inerentemente acoplado, concentrar a orquestração em um mediador dedicado mantém os serviços participantes mais limpos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-10.svg

```text
  User -> [API] -> [Place order (Workflow owner)] ..> [Order placement], [Inventory], [Payment]
```

### Figure 18-11 (p. 577, PDF 577) — O Padrão Saga na Arquitetura de Microsserviços
- **O que mostra:** Requisição 'Register a new customer' passa pela API até um mediador Saga coordenando atualizações síncronas em Customer profile e Credit card wallet (cada um com seu banco) dentro de uma fronteira transacional tracejada.
- **Como ler:** Acompanhe os pares verdes de requisição/resposta do mediador para ambos os serviços quando todos os passos têm sucesso.
- **Insight:** Sagas coordenam atomicidade entre serviços apenas quando características conflitantes impedem fundi-los em um único serviço.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-11.svg

```text
  User -> [API] -> [Saga Mediator] <==> { [Customer profile + DB] , [Credit card wallet + DB] }
```

### Figure 18-12 (p. 579, PDF 579) — Transações Compensatórias do Padrão Saga para Condições de Erro
- **O que mostra:** Fluxo exato de 7 passos em erro: (1) Chega requisição -> (2) Chama Credit card wallet -> (3) Wallet tem sucesso -> (4) Chama Customer profile -> (5) Profile FALHA (tracejado vermelho) -> (6) Mediador envia compensação/desfazimento para Credit card wallet -> (7) Mediador retorna erro ao usuário.
- **Como ler:** Siga os números 1 a 7 em sequência — veja como chamadas verdes (1–4) revertem em chamadas compensatórias vermelhas (5–7).
- **Insight:** Transações compensatórias geram tráfego pesado de rede e casos extremos com estado `pending` — reforçando por que corrigir granularidade vence transações distribuídas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-12.svg

```text
  1:User->Med | 2:Med->Wallet | 3:Wallet OK->Med | 4:Med->Profile | 5:Profile FAIL->Med | 6:Med UNDO->Wallet | 7:Med ERR->User
```

### Figure 18-13 (p. 580, PDF 580) — Controlar Mudanças com um Banco de Dados Monolítico É Muito Difícil
- **O que mostra:** Seis microsserviços ligados a um único Banco Monolítico; um triângulo vermelho de mudança no banco propaga impacto para quatro serviços distintos (ilustrando 60 serviços acoplados a um esquema).
- **Como ler:** Siga do Δ vermelho no banco até cada serviço marcado em vermelho que precisa ser editado, testado e liberado junto.
- **Insight:** Um banco monolítico quebra simultaneamente contextos delimitados, controle de mudanças, escalabilidade de conexões e isolamento de falhas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-13.svg

```text
  [Svc1 Δ] [Svc2 Δ] [Svc3 Δ] [Svc4] [Svc5] [Svc6 Δ] ---> (Monolithic DB Δ)  [Ripple blast radius!]
```

### Figure 18-14 (p. 582, PDF 582) — Padrão Banco de Dados por Serviço (Topologia Típica de Microsserviços)
- **O que mostra:** Oito microsserviços independentes pareados 1-para-1 com seus próprios Bancos de Dados privados ou esquemas isolados.
- **Como ler:** Contraste direto com a Figura 18-13: nenhuma seta cruzada liga serviços a bancos de terceiros.
- **Insight:** Banco por Serviço preserva contextos delimitados físicos, isola mudanças de esquema, libera persistência poliglota e maximiza escala e tolerância a falhas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-14.svg

```text
  [Svc1]->(DB1)  [Svc2]->(DB2)  [Svc3]->(DB3)  ...  [Svc8]->(DB8)  (Strict 1-to-1 data ownership)
```

### Figure 18-15 (p. 584, PDF 584) — Compartilhando Dados Entre Poucos Microsserviços em um Contexto Delimitado Mais Amplo
- **O que mostra:** Uma fronteira tracejada de contexto delimitado envolvendo três microsserviços irmãos (ex.: tipos de pagamento ou métodos de envio) compartilhando um banco.
- **Como ler:** Observe o retângulo tracejado externo — o banco compartilhado permanece privado àqueles poucos serviços irmãos (máximo recomendado: 5–6).
- **Insight:** Compartilhar banco entre no máximo 5–6 microsserviços afins forma um contexto delimitado mais amplo válido, aceitando coordenação de mudanças de esquema.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-15.svg

```text
  +--- Broader Bounded Context (<= 5-6 Services) ---+
  |  [CreditCard]   [PayPal]   [GiftCard] -> (DB)   |
  +-------------------------------------------------+
```

### Figure 18-16 (p. 592, PDF 592) — Classificações das Características dos Microsserviços (2ª Edição)
- **O que mostra:** Cartão da 2ª edição: Custo $$$$$, particionamento por Domínio, 1 a muitos quanta; sete notas 5★ (Modularidade, Manutenibilidade, Testabilidade, Implantabilidade, Evolubilidade, Escalabilidade, Tolerância a falhas); 4★ Elasticidade; 2★ Responsividade; 1★ Simplicidade.
- **Como ler:** Observe a polarização extrema: sete notas 5★ contra custo $$$$$, Simplicidade 1★ e Responsividade 2★.
- **Insight:** Microsserviços maximiza velocidade de engenharia, evolubilidade, escala e tolerância a falhas — exigindo o maior orçamento ($$$$$) e mitigação ativa de latência.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-16.svg

```text
  Cost: $$$$$ | Part: Domain | Quanta: 1 to many
  5★: Mod, Maint, Test, Deploy, Evolv, Scale, FaultTol | 4★: Elasticity | 2★: Responsiveness | 1★: Simplicity
```

### Figure 18-17 (p. 595, PDF 595) — Sistema de Monitoramento Médico de Pacientes Implementado com Microsserviços
- **O que mostra:** Seis microsserviços independentes de sinais vitais (Heart Rate, Blood Pressure, Oxygen Level, Blood Sugar, Respiration Rate, Body Temperature), cada um com seu Banco privado e publicando assincronamente para Display vital signs e Alert Staff.
- **Como ler:** Note como cada sinal vital forma um quantum vertical autônomo enquanto dois serviços compartilhados tratam exibição e alertas clínicos assincronamente.
- **Insight:** Alta modularidade natural de domínio e dados libera o melhor dos microsserviços: isolamento de falhas, escopo mínimo de testes e adição sem atrito de novos monitores.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-18-17.svg

```text
                     +---(async)---> [Display vital signs service]
  [HeartRate+DB] [BP+DB] [O2+DB] [Sugar+DB] [Resp+DB] [Temp+DB]
                     +---(async)---> [Alert Staff service]
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [CONTRADICTS] Istio Ambient Mode GA (Istio 1.24+, Nov 2024–2025): ztunnel por Nó e Waypoint Proxies Eliminam o Overhead de Sidecars por Pod (2024-11-07)
- **Fonte primária:** https://istio.io/latest/blog/2024/ambient-reaches-ga/ (Istio Technical Oversight Committee (CNCF Graduated Project) · Istio Official Blog — Ambient Mode Reaches General Availability)
- **O que mudou:** O Ambient Mode sem sidecars do Istio atingiu Disponibilidade Geral (GA) no Istio 1.24 e amadureceu nas versões de 2025, separando a malha em um proxy leve de Camada 4 por nó (`ztunnel` para mTLS, identidade e telemetria L4) e proxies opcionais `waypoint` de Camada 7 por namespace — eliminando o contêiner sidecar obrigatório por pod que gerava alto consumo de memória e upgrades invasivos.
- **Relação com o Cap. 5:** Contradiz parcialmente o Capítulo 18 (Figs. 18-2..18-4) e o Capítulo 20 (Tabela 20-1), que tratam sidecars por serviço como implementação obrigatória de Service Mesh — ao mesmo tempo que confirma o princípio maior do Capítulo 20 ('identifique o padrão ortogonal primeiro, depois escolha a implementação mais adequada').
- **Ação prática:** Ao adotar Service Mesh em Kubernetes em 2025–2026 para mTLS e observabilidade transversal, avalie o Ambient Mode sem sidecars antes de pagar o custo de RAM e ciclo de vida de injetar um proxy em cada pod.
