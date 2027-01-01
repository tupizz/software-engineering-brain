# FSA2 Capítulo 14: Estilo de Arquitetura Baseada em Serviços

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 332–361 (PDF 332–361)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch14-service-based-architecture
- **Cobertura do Ledger:** 22 extracted, 0 merged, 0 skipped (22/22 accounted; pending Step 4 blind exam)

> **Resumo direto:** Variante híbrida pragmática de Microsserviços, a Arquitetura Baseada em Serviços distribui a aplicação em um conjunto enxuto de Serviços de Domínio de granularidade grossa implantados separadamente (recomendado <= 12 ao compartilhar um banco monolítico), uma ou mais UIs e um API Gateway opcional. Única entre estilos distribuídos por suportar banco monolítico e transações ACID completas em cada serviço — controlando mudanças de esquema por particionamento lógico fino e bibliotecas de entidades por domínio — entrega 4★ em Manutenibilidade, Testabilidade, Implantabilidade e Evoluibilidade a custo pragmático `$$`, servindo de trampolim ideal antes de decidir quais domínios realmente precisam virar microsserviços.

## §14.1 · Topologia Baseada em Serviços, Serviços de Domínio (ACID vs. BASE), Variantes de UI e API Gateway (pp. 332–343)

> **Ideia simples:** A Arquitetura Baseada em Serviços usa uma topologia distribuída em macrocamadas: UI(s) implantada(s) separadamente, serviços de domínio de granularidade grossa implantados separadamente (<= 12 com um banco monolítico) e banco monolítico opcional. Como cada serviço orquestra internamente o fluxo do domínio atrás de uma Fachada de API (em Camadas ou Modular), preserva transações ACID com rollback padrão em vez de atualizações compensatórias BASE — aceitando ainda UIs por domínio/serviço ou API Gateway.

**Topologia Híbrida Pragmática (§14.1, Figura 14-1, pp. 332–335):** A Arquitetura Baseada em Serviços é uma variante híbrida de Microsserviços vista como um dos estilos distribuídos **mais pragmáticos**, oferecendo flexibilidade sem o alto custo e a complexidade de Microsserviços ou Orientada a Eventos. Sua topologia básica em macrocamadas combina uma **Interface de Usuário** implantada separadamente, **Serviços de Domínio** de granularidade grossa implantados separadamente (como Atendimento ou Envio de Pedidos, sem exigir Docker/Kubernetes, embora contêineres sejam opção) e, opcionalmente, um **banco de dados monolítico compartilhado**. Com um único banco monolítico, Richards & Ford recomendam **no máximo ~12 serviços de domínio** para evitar gargalos de controle de mudanças, escalabilidade e tolerância a falhas (além de raramente esgotar conexões de banco). Normalmente cada serviço roda como **instância única** (adicionando múltiplas instâncias e balanceamento de carga só quando vazão ou failover exigir), acessado remotamente via **REST** (ou mensageria, RPC, gateway/proxy ou SOAP) com o padrão **service locator** embutido na UI ou no gateway.

**Design Interno do Serviço e ACID vs. BASE (§14.2, Figura 14-2, pp. 335–338):** Internamente, cada serviço de domínio adota **Design em Camadas** (`Camada de Fachada de API` → `Camada de Negócio` → `Camada de Persistência`) ou **Design Modular por Domínio** (`Fachada de API` → subdomínios, como no Cap. 11). A **Fachada de API** orquestra internamente em nível de classe toda a requisição de negócio — por exemplo, `OrderService` cria o pedido, gera o ID, processa o pagamento e atualiza o estoque no mesmo serviço. Com isso, mantém transações **ACID** (*Atomicidade, Consistência, Isolamento, Durabilidade*) com commit e rollback padrão: se o cartão estiver vencido no checkout, `OrderService` desfaz tudo via rollback simples. Compare com Microsserviços refinados usando **BASE** (*Disponibilidade Básica, Estado Suave, Consistência Eventual*): `OrderPlacement` grava o pedido e chama remotamente `PaymentService`, que falha — gerando inconsistência que exige uma **atualização compensatória** separada (Cap. 9).

**Trade-off de Granularidade (§14.2.1, p. 338):** Serviços de domínio grossos entregam maior integridade e consistência de dados ao preço de maior escopo de teste e deploy: alterar a criação de pedido em `OrderService` exige testar e reimplantar todo o serviço (incluindo pagamentos), elevando o risco de regressão frente a um microsserviço isolado `OrderPlacement`.

**Variantes de UI (§14.2.2, Figura 14-3, pp. 339–341) e API Gateway (§14.2.3, Figura 14-4, pp. 341–343):** A UI monolítica pode ser dividida em **UIs por Domínio** (ex.: UI de clientes para pedidos + UIs internas para separação/embalagem e suporte) ou **UIs por Serviço** (1 para 1), elevando escalabilidade, tolerância a falhas e agilidade. Inserir opcionalmente uma **Camada de API (proxy reverso ou API Gateway)** entre a UI e os serviços expõe capacidades a sistemas externos, consolida preocupações transversais (**métricas, segurança, auditoria, descoberta de serviços**) e balanceia carga entre múltiplas instâncias.

### Princípio: Mantenha Serviços de Domínio Grossos o Bastante para ACID e <= 12 Serviços em Banco Compartilhado
- **Regra:** Projete cada serviço de domínio com uma Fachada de API orquestrando fluxos coesos em uma transação ACID única, limite serviços em banco compartilhado a ~12 e adicione UIs por domínio ou API Gateway apenas quando escala, segurança ou acesso externo exigirem.
- **Por que vale:** Preserva integridade transacional atômica sem compensações distribuídas BASE enquanto mantém o custo operacional distribuído muito abaixo de Microsserviços.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Define Arquitetura Baseada em Serviços como variante híbrida pragmática de Microsserviços com UI separada, serviços de domínio grossos (recomendado <= 12 com 1 banco) e banco monolítico opcional (Figura 14-1, pp. 332–335).
- Contrasta design interno em Camadas vs. Domínio (Figura 14-2) e explica orquestração em classe via Fachada de API + rollback ACID vs. BASE + atualização compensatória em Microsserviços no checkout com cartão vencido (pp. 335–338).
- Detalha o trade-off de granularidade em §14.2.1 (retestar/reimplantar todo `OrderService` incluindo pagamentos vs. microsserviço isolado `OrderPlacement`) (p. 338).
- Apresenta 3 variantes de UI (Figura 14-3: monolítica, por domínio com exemplo clientes/embaladores/suporte, por serviço) e camada opcional de API Gateway / proxy reverso para acesso externo, métricas, segurança, auditoria, descoberta de serviços e balanceamento (Figura 14-4) (pp. 339–343).

**Inferência:**
- Combinar API Gateway com service locator isola o código da UI dos endereços de rede à medida que serviços específicos escalam de 1 para N instâncias.

*A comparação ACID vs. BASE no checkout com cartão vencido vem diretamente das pp. 337–338; o pseudocódigo comparativo abaixo é um exemplo criado ilustrando esse contraste.*

### Exemplo Prático (Criado): Checkout com Cartão Vencido: Rollback ACID em Serviço Único vs. Compensação BASE em Microsserviços (pp. 337–338)
- **Cenário:** Um cliente finaliza um pedido de e-commerce com cartão vencido. Compare como `OrderService` (Baseada em Serviços) garante consistência frente aos microsserviços `OrderPlacement` + `PaymentService`.
- **Implementação:** Na Fachada de API de `OrderService`, execute inserção do pedido, cobrança e baixa de estoque em uma única transação ACID; se o pagamento falhar, basta um `ROLLBACK` atômico.

```text
// Service-Based Architecture: Coarse-grained OrderService (ACID, pp. 337-338)
@Transactional
OrderReceipt checkout(OrderRequest req) {
  var orderId = orderRepo.insert(req);       // Same service & DB
  paymentProcessor.charge(orderId, req.card);// Throws ExpiredCardException
  inventoryManager.reserve(req.items);
  return new OrderReceipt(orderId);          // Automatic DB ROLLBACK on exception!
}

// Microservices contrast: BASE + Compensating Update (p. 338)
// 1) OrderPlacement commits order row to Orders DB
// 2) Remote call to PaymentService -> FAILS (expired card)
// 3) System now inconsistent -> must fire compensating cancelOrder(orderId)!
```

- **Resultado:** Zero sagas distribuídas ou pedidos órfãos sem pagamento — ao trade-off de que editar a criação de pedido exige retestar e reimplantar a lógica de pagamento junto com `OrderService`.

### Como Aplicar
1. Particione o sistema em ~4–12 serviços de domínio de granularidade grossa, cada qual expondo uma Fachada de API.
2. Escolha design interno em Camadas ou Modular por serviço e mantenha escritas coesas em uma única transação ACID.
3. Comece com 1 instância por serviço (escalando apenas serviços de alto tráfego com balanceador) e divida UIs ou insira API Gateway conforme segurança e escala exigirem.
- **Onde usar:** Aplicações corporativas distribuídas que exigem autonomia de domínio, consistência ACID e custo moderado (`$$`) sem toda a engrenagem de Microsserviços.
- **Quando NÃO usar:** Plataformas de escala elástica extrema que exigem escalar dezenas de endpoints granulares de forma totalmente independente (prefira Microsserviços ou EDA).
- **Verificação:** Você manteve <= ~12 serviços de domínio no banco compartilhado e cada serviço expõe uma Fachada de API clara com transações ACID locais?

### Trade-Offs e Erros Comuns
- **Serviços de Domínio Grossos (ACID) vs. Microsserviços Finos (BASE)** Serviços grossos preservam commits/rollbacks ACID padrão e reduzem a complexidade distribuída, mas ampliam o escopo de testes de regressão e o risco de reimplantação de recursos vizinhos no mesmo serviço.
- [Erro comum] Criar mais de 20 serviços de domínio apontando para um único banco monolítico, rompendo o teto prático de ~12 e travando testes, conexões e controle de mudanças.
- [Erro comum] Dividir passos transacionais coesos em dois serviços prematuramente, perdendo rollbacks ACID e forçando atualizações compensatórias sem necessidade.

### Links
- [builds-on] **architecture-styles-foundations/sec-9-1-monolithic-vs-distributed-and-fallacies**: Contrasta as atualizações compensatórias BASE do Capítulo 9 com a capacidade da Arquitetura Baseada em Serviços de manter transações ACID locais nos serviços de domínio.
- [extends] **modular-monolith-architecture/sec-11-1-topology-and-structural-options**: A Figura 14-2 usa a estrutura de Monólito Modular do Capítulo 11 como um dos dois layouts internos recomendados para cada serviço de domínio.

- **Termos de busca:** service-based architecture pragmatic hybrid microservices domain services 12 limit API facade layered modular ACID BASE compensating update OrderService OrderPlacement PaymentService UI variants monolithic domain-based service-based API gateway reverse proxy service locator

---

## §14.2 · Topologias de Dados, Particionamento Lógico e Bibliotecas de Entidades, Nuvem, Riscos, Governança e Equipes (pp. 343–352)

> **Ideia simples:** A Arquitetura Baseada em Serviços suporta banco monolítico, parcialmente dividido ou por serviço — preferindo compartilhar dados a fazer chamadas entre serviços. Para evitar que mudanças de esquema quebrem todos os serviços, fuja do antipadrão de Biblioteca Compartilhada Única e particione logicamente o banco em bibliotecas de entidades por domínio (travando `common_entities_lib` no controle de versão para o time de BD), governe mudanças/chamadas entre serviços, conteinerize na nuvem e organize equipes multifuncionais por domínio.

**Topologias Flexíveis de Dados (§14.3, Figura 14-5, pp. 343–344):** A Arquitetura Baseada em Serviços é **única entre estilos distribuídos** por suportar com eficácia um **único banco monolítico** — mas também evolui suavemente para **bancos parcialmente divididos** ou **bancos por serviço de domínio**. Ponto essencial: ao separar bancos, garanta que nenhum outro serviço precise das tabelas daquele banco, pois **compartilhar dados costuma ser preferível a chamar outro serviço de domínio** neste estilo.

**Controlando Mudanças no Banco Compartilhado: Antipadrão vs. Particionamento Lógico (Figuras 14-6 e 14-7, pp. 344–349):** Classes de entidade compartilhadas (e eventual SQL) costumam viver em bibliotecas compartilhadas (JAR/DLL). **Antipadrão (Figura 14-6, pp. 345–347):** Reunir todos os objetos de entidade em uma **`single_shared_lib`** faz com que QUALQUER alteração em uma tabela obrigue TODOS os serviços de domínio a serem alterados, retestados e reimplantados — mesmo os que não acessam a tabela (versionamento ameniza pouco e exige análise manual). **Solução (Figura 14-7, pp. 347–349):** Particione logicamente o banco em domínios de dados — o livro mostra **cinco domínios lógicos** (`common`, `customer`, `invoicing`, `order`, `tracking`) espelhados em **cinco bibliotecas** (`common_entities_lib`, `customer_entities_lib`, `invoicing_entities_lib`, `order_entities_lib`, `tracking_entities_lib`). Assim, mudar uma tabela de `invoicing` afeta APENAS quem importa `invoicing_entities_lib`! Para `common_entities_lib` (usada por todos), **bloqueie os objetos comuns no controle de versão** permitindo alterações **apenas à equipe de banco de dados**. **DICA do livro (p. 349):** torne o particionamento lógico o mais fino possível mantendo domínios de dados bem definidos.

**Nuvem (§14.4, p. 349), Riscos Comuns (§14.5, pp. 349–350) e Governança (§14.6, pp. 350–351):** Pelo escopo amplo dos serviços, implante-os como **serviços em contêineres** em vez de funções serverless, aproveitando storage, bancos e mensageria gerenciados. Dois **riscos comuns**: (1) **Comunicação excessiva entre serviços** (domínios devem ser independentes com acoplamento concentrado no banco; muita conversa indica domínios mal divididos ou estilo errado); (2) **Serviços de domínio demais** (teto prático de **~12**; acima disso degradam testes, deploy, monitoramento, conexões e controle de mudanças). **Governança** valida: (1) mudanças não devem abranger vários serviços de domínio; (2) restringir e monitorar chamadas interserviços (exceções pontuais como `OrderProcessing` acionando `CustomerNotification` por e-mail são aceitáveis, mas a orquestração normal fica na UI ou API Gateway).

**Considerações sobre Topologia de Equipe (§14.7, pp. 351–352):** Particionamento por domínio exige **equipes multifuncionais alinhadas a domínios** para evoluir um serviço sem interferir em outros; **equipes tecnicamente particionadas (UI, backend, BD) funcionam mal** devido ao atrito de coordenação entre times. Nas Topologias de Equipe: **Alinhadas a fluxo** funcionam bem quando fluxos cabem em um serviço (se cruzarem vários, realinhe fronteiras ou troque de estilo); **Habilitadoras** têm menos tração pela granularidade grossa, salvo se o arquiteto criar componentes internos bem definidos para experimentos; **Subsistema complicado** isola domínios/subdomínios complexos com independência; e **Plataforma** aproveita a alta modularidade com ferramentas, APIs e serviços comuns.

### Princípio: Particione Bancos Compartilhados Logicamente em Bibliotecas por Domínio e Bloqueie Esquemas Comuns
- **Regra:** Nunca agrupe todas as entidades em uma única biblioteca; divida bibliotecas finamente por domínio lógico de dados, trave `common_entities_lib` no VCS para o time de BD, minimize chamadas entre serviços e alinhe equipes multifuncionais aos serviços.
- **Por que vale:** Restringe o raio de impacto de mudanças de esquema apenas aos serviços afetados preservando a simplicidade e as vantagens SQL/ACID do banco compartilhado.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Ilustra 3 topologias de BD (Figura 14-5: monolítico, dividido, por domínio) e afirma que compartilhar dados é geralmente preferível a chamadas entre serviços (pp. 343–344).
- Contrasta o antipadrão `single_shared_lib` (Figura 14-6) com 5 partições lógicas + 5 bibliotecas (`common`, `customer`, `invoicing`, `order`, `tracking`) na Figura 14-7, travamento de `common_entities_lib` no VCS para o time de BD e a DICA da p. 349 (pp. 345–349).
- Recomenda serviços em contêineres na nuvem em vez de serverless, alerta para excesso de chamadas entre serviços e teto de ~12 serviços, e define controles de governança (mudanças não abrangendo vários serviços; exceção pontual como `OrderProcessing` -> `CustomerNotification`, mantendo orquestração na UI/Gateway) (pp. 349–351).
- Mapeia Topologias de Equipe: times multifuncionais por domínio vencem, times técnicos (UI/backend/BD) falham; detalha Fluxo, Habilitadora, Subsistema Complicado e Plataforma (pp. 351–352).

**Inferência:**
- Aplicar `CODEOWNERS` sobre `common_entities_lib/` no GitHub/GitLab implementa a recomendação de bloqueio no controle de versão de forma moderna sem travas legadas de check-out.

*Os cinco domínios lógicos (`common`, `customer`, `invoicing`, `order`, `tracking`) e o bloqueio via `CODEOWNERS` implementam diretamente a Figura 14-7 e a p. 349.*

### Exemplo Prático (Criado): Refatorando `single_shared_lib` em Cinco Bibliotecas de Entidades por Domínio Lógico + Trava VCS (Fig 14-7)
- **Cenário:** Quatro serviços de domínio (`Customer`, `Invoicing`, `Order`, `Tracking`) compartilham um banco relacional. Adicionar uma coluna de alíquota em `invoicing_items` hoje quebra o CI e força redeploy dos quatro serviços.
- **Implementação:** Divida o JAR único de entidades em cinco bibliotecas alinhadas às partições lógicas do banco e proteja `common_entities_lib` via `CODEOWNERS` restrito ao time de BD.

```text
# Logical DB Partitions -> Per-Domain Entity Libraries (Fig 14-7, pp. 348-349)
Service 1 (Customer):  imports [customer_entities_lib, common_entities_lib]
Service 2 (Invoicing): imports [invoicing_entities_lib, common_entities_lib]  <-- ONLY impacted by invoicing Δ!
Service 3 (Order):     imports [order_entities_lib, customer_entities_lib, common_entities_lib]
Service 4 (Tracking):  imports [tracking_entities_lib, common_entities_lib]

# .github/CODEOWNERS (implements p. 349 VCS lock for shared tables)
/libs/common_entities_lib/**   @org/database-architecture-team
```

- **Resultado:** Alterações de esquema em `invoicing` exigem testar e reimplantar APENAS o Serviço 2, enquanto mudanças em tabelas `common` passam por revisão obrigatória do time de BD.

### Como Aplicar
1. Mapeie cada tabela do banco para um domínio lógico fino (`common`, `customer`, `invoicing`, `order`, `tracking`, etc.) e publique uma biblioteca de entidades por domínio.
2. Bloqueie `common_entities_lib` no controle de versão para aprovação exclusiva do time de BD.
3. Empacote serviços de domínio em contêineres, monitore chamadas e PRs que cruzam múltiplos serviços na governança e alinhe equipes multifuncionais aos domínios.
- **Onde usar:** Qualquer sistema Baseado em Serviços compartilhando um banco relacional entre 4–12 serviços onde a evolução de esquema precisa permanecer rápida e segura.
- **Quando NÃO usar:** Evite separar bancos físicos se vários serviços realmente precisam de joins frequentes entre essas tabelas — o particionamento lógico evita conversa distribuída.
- **Verificação:** Se você adicionar uma coluna a uma tabela de domínio (ex.: `invoicing`), quantos serviços precisam de rebuild e redeploy — apenas os dependentes ou todos?

### Trade-Offs e Erros Comuns
- **Banco Monolítico Compartilhado com Particionamento Lógico vs. Bancos Físicos por Serviço** Um banco compartilhado logicamente particionado preserva joins SQL, consistência ACID e baixo custo operacional enquanto contém o raio de mudança por bibliotecas de domínio; bancos físicos por serviço criam quanta separados e isolamento superior, mas forçam chamadas entre serviços ou sincronização de dados.
- [Erro comum] Manter uma `single_shared_lib` com todas as entidades do banco de modo que toda edição de tabela force reteste e redeploy de todos os serviços (Figura 14-6).
- [Erro comum] Organizar equipes tecnicamente (UI, backend, DBA) sobre uma Arquitetura Baseada em Serviços particionada por domínio (atrito da Lei de Conway).
- [Erro comum] Permitir que funcionalidades editem rotineiramente 3–4 serviços juntos ou que serviços conversem excessivamente em vez de orquestrar na UI/API Gateway.

### Links
- [builds-on] **architecture-styles-foundations/sec-9-2-top-level-partitioning**: A Lei de Conway e Topologias de Equipe do Capítulo 9 explicam por que equipes multifuncionais por domínio prosperam enquanto equipes técnicas travam.
- [related] **arch-hard-parts/ch06-pulling-apart-operational-data**: Software Architecture: The Hard Parts aprofunda a decomposição de bancos compartilhados e propriedade de dados quando Baseada em Serviços evolui para Microsserviços.

- **Termos de busca:** service-based database topologies monolithic split domain-scoped single_shared_lib antipattern logical partitioning common_entities_lib customer invoicing order tracking lock version control containers serverless 12 services governance team topologies cross-functional

---

## §14.3 · Avaliações da 2ª Edição, Federação Multiquantum, Caso Go Green e Trampolim para Microsserviços (pp. 352–361)

> **Ideia simples:** Avaliada na 2ª Edição com Custo `$$`, particionamento de Domínio, `1 a muitos` quanta, Simplicidade/Modularidade/Responsividade/Escalabilidade/Tolerância a falhas 3★, Manutenibilidade/Testabilidade/Implantabilidade/Evoluibilidade todos 4★ e Elasticidade 2★, a Arquitetura Baseada em Serviços é o ponto ótimo pragmático (evitando a armadilha da 'Ferrari no trânsito da hora do rush'). Demonstrada ponta a ponta nos 7 serviços, 3 UIs e 2 quanta separados por firewall da Go Green, é também o trampolim ideal antes de decidir quais domínios voláteis (como `Assessment`) realmente precisam virar Microsserviços.

**Avaliações da 2ª Edição e Múltiplos Quanta (§14.8, Figuras 14-8 e 14-9, pp. 352–357):** A Arquitetura Baseada em Serviços é **particionada por domínio**, tem **Custo geral `$$`** e **`1 a muitos` quanta arquiteturais**. Se todos os serviços compartilharem uma UI ou um banco, há apenas 1 quantum; federar UI e banco cria múltiplos quanta (**Figura 14-9**, p. 355: Go Green divide-se em **Quantum externo de clientes** [`UI Cliente`, `Quoting`, `Item Status`, `BD Cliente`] e **Quantum de operações internas** [`UI Recebimento`, `UI Reciclagem e Contabilidade`, 5 serviços internos e `BD Interno` compartilhado — formando 1 quantum interno]). Na **Figura 14-8 (p. 353)**, sem nenhuma nota 5★, ela brilha em todas as características de engenharia (**Manutenibilidade 4★, Testabilidade 4★, Implantabilidade 4★, Evoluibilidade 4★**), acelerando time-to-market, junto com **3★ em Simplicidade, Modularidade, Responsividade, Escalabilidade e Tolerância a falhas** e **2★ em Elasticidade**. *(Nota: a Figura 14-8 exibe 3★ em Tolerância a falhas, enquanto a prosa da p. 356 destaca alto isolamento/4★ por não haver chamadas entre serviços — se `Receiving` cair na Go Green, nenhum dos outros 6 serviços é afetado.)* Escalabilidade (3★) e Elasticidade (2★) ficam abaixo de Microsserviços porque replicar serviços grossos consome mais recursos.

**Por que Pragmatismo Vence Superengenharia (p. 357):** Richards & Ford comparam adotar o poder de Microsserviços/EDA/Baseada em Espaço sem necessidade a **comprar uma Ferrari apenas para ir ao trabalho no trânsito da hora do rush** — parece impressionante, mas desperdiça potência, velocidade e agilidade. Baseada em Serviços encaixa-se naturalmente em **DDD**, suporta **transações ACID melhor que qualquer outro estilo distribuído** e entrega alta modularidade sem a complexidade de granularidade e orquestração/coreografia distribuída (Cap. 18).

**Estudo de Caso Go Green em 6 Etapas (§14.9, Figura 14-10, pp. 357–360):** A Go Green recicla eletrônicos (iPhone, Galaxy) em seis etapas mapeadas em **7 serviços de domínio**: (1) **Quoting** (cotação web/quiosque), (2) **Receiving** (recebimento), (3) **Assessment** (avaliação — maior volatilidade a cada novo aparelho), (4) **Accounting** (pagamento) + **Item Status** (consulta pelo cliente), (5) **Recycling** (destruição segura ou revenda no **Facebook Marketplace** ou **eBay**) e (6) **Reporting** (relatórios financeiros/operacionais). Só os serviços voltados ao cliente (`Quoting`, `ItemStatus`) rodam em **múltiplas instâncias**; os 5 internos rodam em **instância única**, facilitando cache em memória e pooling de conexões. Três UIs de domínio (`Cliente`, `Recebimento`, `Reciclagem e Contabilidade`) elevam tolerância a falhas, escala e segurança. Dois bancos físicos ficam separados por uma **zona de rede/firewall** (linha horizontal na Fig. 14-10) criando 2 quanta: **acesso unidirecional pelo firewall** permite que serviços internos atualizem dados externos, **nunca o inverso** (ou usa-se **espelhamento/sincronização de tabelas** do banco interno para o externo).

**Trampolim de Migração (pp. 360–361):** A Arquitetura Baseada em Serviços é um alvo e trampolim excelente de migração, resumido na máxima de Mark Richards: ***"Nem todas as partes de uma aplicação precisam ser microsserviços."*** Começar em Baseada em Serviços permite manter domínios estáveis (`Recycling`, `Accounting`) como serviços de domínio grossos e fatiar em microsserviços apenas domínios de altíssima agilidade como `Assessment` (um serviço por tipo de dispositivo).

### Princípio: Não Compre uma Ferrari para a Hora do Rush — Use Baseada em Serviços como Alvo Pragmático ou Trampolim
- **Regra:** Adote Arquitetura Baseada em Serviços sempre que 4★ em engenharia, consistência ACID e custo distribuído `$$` atenderem aos SLAs; separe UIs e bancos por quanta de segurança/escala e extraia microsserviços apenas para domínios comprovadamente voláteis.
- **Por que vale:** Captura grande parte da agilidade e isolamento de falhas distribuídos por uma fração do custo de Microsserviços mantendo opcionalidade para evoluir seletivamente.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Publica as notas exatas da 2ª Edição na Figura 14-8 (p. 353): Custo `$$`, Domínio, `1 a muitos` quanta, Simplicidade 3★, Modularidade 3★, Manutenibilidade/Testabilidade/Implantabilidade/Evoluibilidade 4★, Responsividade 3★, Escalabilidade 3★, Elasticidade 2★, Tolerância a falhas 3★ (registrando também a discussão de autonomia na p. 356).
- Demonstra federação multiquantum na Go Green (Figura 14-9, pp. 354–355) e compara superengenharia a comprar uma Ferrari para enfrentar trânsito na hora do rush (p. 357).
- Detalha as 6 etapas da Go Green, 7 serviços (`Quoting`/`ItemStatus` multi-instância vs. 5 internos de instância única), revenda no Facebook Marketplace / eBay, 3 UIs, 2 bancos físicos com firewall unidirecional interno->externo ou espelhamento de tabelas (Figura 14-10, pp. 357–360).
- Cita Mark Richards ('Nem todas as partes de uma aplicação precisam ser microsserviços') mantendo `Recycling`/`Accounting` como serviços de domínio e fatiando `Assessment` em microsserviços (pp. 360–361).

**Inferência:**
- Registrar explicitamente a nota da Figura 14-8 (`3★` em Tolerância a falhas) junto à discussão da p. 356 evita divergências ao comparar Baseada em Serviços com Microsserviços em ADRs.

*A arquitetura de 2 quanta com firewall da Go Green e o plano seletivo de migração de `Assessment` vêm diretamente das Figuras 14-9, 14-10 e pp. 354–361.*

### Exemplo Prático (Criado): Arquitetura Baseada em Serviços de 2 Quanta da Go Green e Roteiro de Evolução Seletiva (Figs 14-9 e 14-10)
- **Cenário:** A Go Green precisa de alta disponibilidade e segurança para cotações web/quiosque, baixo custo operacional interno e alta agilidade especificamente em `Assessment`.
- **Implementação:** Isole zonas externa e interna em dois quanta separados por firewall com atualização unidirecional (interno → externo) e divida apenas `Assessment` depois se o churn de dispositivos justificar microsserviços.

```text
QUANTUM 2 (External DMZ — High Scale & Security):
  Customer UI (web/kiosk) -> Quoting (N inst) + ItemStatus (N inst) -> Customer DB
==================== ONE-WAY FIREWALL (Internal -> External ONLY) ====================
QUANTUM 1 (Internal Operations — Low Cost, ACID, Single Instance):
  Receiving UI           -> Receiving (1 inst), Assessment (1 inst)  --\
  Recycling/Acct UI      -> Recycling (1), Accounting (1), Reporting (1) -> Internal DB
  Sync: Receiving writes status across one-way firewall OR Internal DB mirrors tables to Customer DB

Selective Evolution (Mark Richards, pp. 360-361):
  KEEP as coarse domain services: Recycling, Accounting, Reporting
  EXTRACT to microservices later: Assessment -> per-device-type microservices
```

- **Resultado:** Entrega segurança reforçada por rede, escala independente nos endpoints de clientes, consistência ACID interna e evolução segura sem proliferação desnecessária de microsserviços.

### Como Aplicar
1. Agrupe serviços de domínio em quanta distintos sempre que zonas de segurança (externa vs. interna) ou perfis de escala divergirem fortemente.
2. Execute instância única para serviços internos estáveis e múltiplas réplicas balanceadas apenas para serviços de alto volume.
3. Avalie o churn por domínio após o lançamento e extraia microsserviços APENAS para domínios com necessidade comprovada de agilidade ou elasticidade extrema.
- **Onde usar:** Migrações corporativas a partir de monólitos, novos sistemas distribuídos de negócio e organizações validando limites de domínio antes de investir em Microsserviços completos.
- **Quando NÃO usar:** Sistemas nos quais elasticidade extrema (5★) ou altíssima vazão assíncrona de eventos é obrigatória desde o dia 1 (escolha EDA, Microsserviços ou Baseada em Espaço).
- **Verificação:** Você justificou por que cada serviço permanece de granularidade grossa vs. microsserviço — e validou que não existe caminho de rede externo->interno cruzando o firewall?

### Trade-Offs e Erros Comuns
- **Baseada em Serviços (`$$`, Engenharia 4★, Elasticidade 2★) vs. Microsserviços (`$$$`, Elasticidade 5★)** Baseada em Serviços sacrifica elasticidade máxima e eficiência granular de recursos para entregar 4★ em engenharia, transações ACID, custo menor (`$$`) e operação muito mais simples — evitando a armadilha da 'Ferrari na hora do rush'.
- [Erro comum] Pular direto de um monólito para dezenas de microsserviços finos em domínios estáveis como `Recycling` e `Accounting` que nunca precisaram dessa granularidade.
- [Erro comum] Achar que vários serviços implantados separadamente sobre um único banco monolítico formam vários quanta (permanecem 1 quantum até separar também UI e banco).

### Links
- [contrasts-with] **microkernel-architecture/sec-13-1-topology-and-core-system**: A Go Green foi modelada como monólito Microkernel de 1 quantum no Capítulo 13 (1★ escala/falhas) e evolui para Baseada em Serviços de 2 quanta no Capítulo 14 (4★ engenharia, 3★ escala/falhas).
- [extends] **modular-monolith-architecture/sec-11-3-governance-teams-and-ratings**: Baseada em Serviços é a evolução distribuída natural de um Monólito Modular, elevando Manutenibilidade/Testabilidade/Implantabilidade/Evoluibilidade de 2★ para 4★ mantendo semântica ACID.

- **Termos de busca:** service-based 2e star ratings Figure 14-8 cost $$ domain 1 to many quanta maintainability testability deployability evolvability 4 stars elasticity 2 stars fault tolerance 3 stars Ferrari rush hour ACID Go Green 7 services firewall one-way table mirroring Mark Richards stepping stone

---

## Todas as 10 Figuras Inspecionadas (Redesenhos Originais)

### undefined (p. 334, PDF 334) — Topologia Básica do Estilo de Arquitetura Baseada em Serviços
- **O que mostra:** Uma Interface de Usuário implantada separadamente chamando quatro Serviços de Domínio de granularidade grossa implantados separadamente (cada um com múltiplos Componentes internos) conectados a um Banco de Dados monolítico compartilhado.
- **Como ler:** Leia de cima para baixo pelas três macrocamadas: UI implantável separada -> cubos independentes de serviços de domínio -> banco relacional compartilhado.
- **Insight:** Distribuir serviços de domínio de granularidade grossa (<= 12) sobre um banco compartilhado entrega grandes ganhos de engenharia sem toda a sobrecarga de Microsserviços.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-1.svg

```text
+--------------------------------------------------------+
|                     User Interface                     |
+--------------------------------------------------------+
      |              |              |              |
      v              v              v              v
 [Domain Svc 1] [Domain Svc 2] [Domain Svc 3] [Domain Svc 4]
      \______________\______________/______________/
                            v
                      [ Database ]
```

### undefined (p. 337, PDF 337) — Variantes de Design Interno de um Serviço de Domínio
- **O que mostra:** Duas arquiteturas internas para um serviço de domínio: Design em Camadas (Fachada de API -> Lógica de Negócio -> Persistência) vs. Design de Domínio (Fachada de API -> grade 3x3 de Componentes de domínio).
- **Como ler:** Observe que AMBOS os designs internos começam com uma Camada de Fachada de API responsável por orquestrar as requisições da UI dentro do serviço.
- **Insight:** Orquestração interna em nível de classe atrás de uma Fachada de API viabiliza rollbacks ACID padrão dentro de cada serviço de domínio.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-2.svg

```text
Layered Design:               Domain Design:
[ API Facade layer ]          [ API Facade layer ]
         |                      |      |      |
         v                      v      v      v
[ Business Logic   ]          [Comp] [Comp] [Comp]
         |                    [Comp] [Comp] [Comp]
         v                    [Comp] [Comp] [Comp]
[ Persistence      ]
```

### undefined (p. 340, PDF 340) — Três Variantes de Interface de Usuário na Arquitetura Baseada em Serviços
- **O que mostra:** Três layouts progressivos de UI sobre quatro serviços de domínio e um banco compartilhado: (1) UI monolítica única, (2) UIs baseadas em domínio (2 UIs cobrindo 2 serviços cada) e (3) UIs baseadas em serviço (4 UIs, 1 por serviço).
- **Como ler:** Percorra da esquerda para a direita para ver como dividir a camada de apresentação alinha UIs a domínios de negócio (ex.: clientes vs. embaladores vs. suporte) ou a serviços individuais.
- **Insight:** Federar a camada de UI eleva escalabilidade, tolerância a falhas, isolamento de segurança e agilidade do front-end sem alterar os serviços de domínio.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-3.svg

```text
1) [       Monolithic UI       ] -> [S1][S2][S3][S4] -> [DB]
2) [ Domain UI 1 ][ Domain UI 2 ] -> [S1][S2][S3][S4] -> [DB]
3) [UI1] [UI2]   [UI3]  [UI4]    -> [S1][S2][S3][S4] -> [DB]
```

### undefined (p. 343, PDF 343) — Adicionando uma Camada de API (Proxy Reverso ou API Gateway)
- **O que mostra:** Uma Camada de API em destaque (proxy reverso ou API Gateway) inserida entre a Interface de Usuário e os quatro serviços de domínio conectados ao Banco de Dados.
- **Como ler:** Acompanhe as requisições fluindo da Interface de Usuário -> Camada de API (proxy/gateway) -> Serviços de Domínio -> Banco de Dados.
- **Insight:** Inserir uma camada de API centraliza exposição externa, segurança, métricas, auditoria, descoberta de serviços e balanceamento de carga para serviços multi-instância.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-4.svg

```text
[         User Interface         ]
       |      |      |      |
[ API Layer (Proxy / Gateway)    ]
       |      |      |      |
     [S1]   [S2]   [S3]   [S4]
       \______\______/______/
                 v
            [ Database ]
```

### undefined (p. 344, PDF 344) — Topologias de Banco de Dados na Arquitetura Baseada em Serviços
- **O que mostra:** Três configurações de banco lado a lado: (1) Banco Monolítico Único para todos os 4 serviços, (2) Bancos Parcialmente Divididos (BD 1 para Serviço 1; BD 2 para Serviços 2–4) e (3) Bancos por Domínio (BD 1..BD 4, um por serviço).
- **Como ler:** Compare o acoplamento de dados da esquerda (joins SQL simples, 1 banco) para a direita (posse estrita por domínio, múltiplos bancos).
- **Insight:** Separe bancos apenas quando outros serviços não precisarem daquelas tabelas — caso contrário prefira particionamento lógico no banco compartilhado a chamadas entre serviços.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-5.svg

```text
1) [S1][S2][S3][S4] -> [ Single DB ]
2) [S1]->[DB1]  |  [S2][S3][S4]->[DB2]
3) [S1]->[DB1] [S2]->[DB2] [S3]->[DB3] [S4]->[DB4]
```

### undefined (p. 347, PDF 347) — Antipadrão: Biblioteca Compartilhada Única de Entidades
- **O que mostra:** Quatro serviços de domínio importando uma única `single_shared_lib (todos os objetos de entidade)` sobre um Banco compartilhado; uma única mudança Δ no Schema propaga impactos Δ a TODOS os quatro serviços.
- **Como ler:** Acompanhe o triângulo vermelho (Δ) no Schema do Banco propagando-se para todas as cópias de `single_shared_lib` nos quatro serviços.
- **Insight:** Empacotar todas as classes de entidade em uma biblioteca única força todos os serviços a retestar e reimplantar a cada mudança de tabela, mesmo sem acessá-la.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-6.svg

```text
[S1+single_shared_lib Δ] [S2+single_shared_lib Δ] [S3+single_shared_lib Δ] [S4+single_shared_lib Δ]
              \_______________________\______________________/_______________________/
                                                 v
                                       [ Database (Schema Δ) ]
```

### undefined (p. 349, PDF 349) — Múltiplas Bibliotecas Compartilhadas por Partição Lógica do Banco
- **O que mostra:** Um banco monolítico particionado logicamente em 5 domínios (`tracking`, `order`, `invoicing`, `customer`, `common`) com 5 bibliotecas correspondentes; uma mudança Δ em `invoicing` afeta APENAS o Serviço 2 (`invoicing_entities_lib`), mantendo os Serviços 1, 3 e 4 intocados.
- **Como ler:** Associe cada faixa lógica no cilindro do Banco às bibliotecas importadas por cada serviço; observe que apenas o Serviço 2 recebe o Δ vermelho de `invoicing_entities_lib`.
- **Insight:** Particionamento lógico fino mais `common_entities_lib` travada no VCS garantem evolução segura e localizada de esquemas em um banco relacional compartilhado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-7.svg

```text
S1: [customer_lib, common_lib]
S2: [invoicing_lib Δ, common_lib]   <-- ONLY service impacted by invoicing Δ
S3: [order_lib, customer_lib, common_lib]
S4: [tracking_lib, common_lib]
   --> DB Logical Domains: [tracking | order | invoicing Δ | customer | common]
```

### undefined (p. 353, PDF 353) — Arquitetura Baseada em Serviços: Avaliações de Características na 2ª Edição
- **O que mostra:** Quadro exato da 2ª Edição: Custo $$, particionamento de Domínio, 1 a muitos quanta, Simplicidade 3★, Modularidade 3★, Manutenibilidade 4★, Testabilidade 4★, Implantabilidade 4★, Evoluibilidade 4★, Responsividade 3★, Escalabilidade 3★, Elasticidade 2★, Tolerância a falhas 3★.
- **Como ler:** Observe a sequência de 4★ em todas as quatro características de engenharia combinada ao custo pragmático `$$` e base operacional 3★ (com Elasticidade 2★ como principal limite).
- **Insight:** Sem extremos 5★, mas com quatro notas 4★ em engenharia, a Arquitetura Baseada em Serviços é o estilo distribuído mais pragmático para sistemas corporativos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-8.svg

```text
Cost: $$ | Partition: Domain | Quanta: 1 to many
Simplicity: 3/5 | Modularity: 3/5 | Maintainability: 4/5
Testability: 4/5 | Deployability: 4/5 | Evolvability: 4/5
Responsiveness: 3/5 | Scalability: 3/5 | Elasticity: 2/5 | Fault tolerance: 3/5
```

### undefined (p. 355, PDF 355) — Separando Quanta na Arquitetura Baseada em Serviços (Go Green)
- **O que mostra:** A Go Green federada em dois quanta arquiteturais distintos: Quantum 1 (Operações internas: UI Recebimento, UI Reciclagem e Contabilidade, 5 serviços internos, BD Interno) e Quantum 2 (Clientes: UI Cliente web/quiosque, serviços Quoting e Item Status, BD Cliente).
- **Como ler:** Observe as duas caixas tracejadas de quantum separadas pela linha horizontal; no Quantum 1, os cinco serviços implantados separadamente formam UM único quantum porque compartilham o BD Interno.
- **Insight:** A separação real em múltiplos quanta exige federar TANTO a interface de usuário quanto o banco de dados — não apenas fatiar serviços backend.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-9.svg

```text
QUANTUM 1 (Internal): [Receiving UI] [Recycling/Acct UI] -> [Rec][Assess][Recyc][Acct][Rep] -> [Internal DB]
========================================================================================================
QUANTUM 2 (External):        [Customer UI (web/kiosk)]   -> [Quoting][Item Status]          -> [Customer DB]
```

### undefined (p. 359, PDF 359) — Aplicação de Reciclagem de Eletrônicos Go Green em Arquitetura Baseada em Serviços
- **O que mostra:** Implantação completa da Go Green mostrando 7 serviços de domínio, 3 UIs de domínio, 2 bancos físicos separados por firewall de zona de rede e setas pontilhadas unidirecionais mostrando o serviço Receiving (ou espelhamento do BD Interno) atualizando o BD Cliente sem caminho externo->interno.
- **Como ler:** Observe a linha horizontal do firewall separando zonas interna e externa e as setas pontilhadas estritamente descendentes atualizando o BD Cliente (mais escala multi-instância em Quoting e Item Status).
- **Insight:** Combinar separação de bancos por zona de rede, sincronia unidirecional por firewall, escala seletiva multi-instância e serviços internos de instância única maximiza segurança e eficiência de custo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-14-10.svg

```text
[Receiving UI]  [Recycling & Accounting UI]
      |                     |
[Receiving][Assess] [Recyc][Acct][Report] -> [Internal DB]
   |                                               |
===|========== ONE-WAY FIREWALL ZONE ==============|====
   | (one-way update)           (or DB table sync) |
   |    [Customer UI (web & kiosk)]                |
   |         |               |                     |
   |    [Quoting xN]   [Item Status xN]            |
   +------------> [Customer DB] <------------------+
```
