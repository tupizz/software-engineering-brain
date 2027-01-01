# FSA2 Capítulo 8: Pensamento Baseado em Componentes

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 182–215 (PDF 182–215)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch08-component-based-thinking
- **Verificação:** 9/10 (2027-01-01) · Ledger 0/0 extracted

> **Resumo direto:** Arquitetos 'enxergam' sistemas no nível de componentes lógicos — nós folha de diretórios ou namespaces que encapsulam capacidades de negócio — antes de desenhar serviços físicos ou bancos de dados. A arquitetura lógica evolui iterativamente em ciclo contínuo (identificar baldes iniciais via Fluxo de Trabalho ou Ator/Ação evitando a Armadilha da Entidade → preencher com histórias de usuário → auditar coesão por frases conjuntivas → refinar por características arquiteturais → reestruturar sempre), gerenciando acoplamento estático (CA/CE), temporal e de conhecimento (a Lei de Deméter redistribui em vez de eliminar acoplamento), demonstrado ponta a ponta no estudo de caso de leilões Going, Going, Gone.

## §8.1 · Definindo Componentes Lógicos e Arquitetura Lógica vs. Arquitetura Física (pp. 182–188)

> **Ideia simples:** Assim como os cômodos formam os blocos funcionais de uma casa, componentes lógicos — manifestados como diretórios ou namespaces folha no código-fonte — formam os blocos funcionais do software. Sempre projete a arquitetura lógica (o que o sistema faz e como as capacidades interagem) antes da arquitetura física (serviços, UIs, filas, bancos), evitando lógica espalhada e repositórios desestruturados.

O **pensamento baseado em componentes** é o hábito de enxergar o sistema no nível de **componentes lógicos** (e não de classes isoladas) colaborando para cumprir funções de negócio (p. 182). Assim como a planta baixa de uma casa (**Figura 8-1**, p. 183) organiza cômodos por função (*Banheiro, Sala/cozinha, Quartos, Hall, Closets*), um sistema de pedidos (**Figura 8-2**, p. 184) divide o comportamento em blocos coesos (*Order placement, Order validation, Order fulfillment, Inventory management, Order shipment, Customer tracking, Notification, Returns and credits, Payment processing, Order history*). Em repositórios reais, componentes lógicos materializam-se como **nós folha da estrutura de diretórios ou namespaces**, enquanto pastas superiores representam domínios e subdomínios (**Figura 8-3**, p. 185: `order_entry/ordering/payment` → *Payment processing*; `order_entry/processing/fulfillment` → *Order fulfillment*).

A Seção 8.2 separa claramente **arquitetura lógica** de **arquitetura física** (pp. 185–188). Um **diagrama de arquitetura lógica** (**Figura 8-4**, p. 186) mostra atores, componentes lógicos, interações e *repositórios de dados* conceituais (não bancos físicos) — omitindo UIs, serviços, filas e motores de banco. Já um **diagrama de arquitetura física** (**Figura 8-5**, p. 187) mostra artefatos físicos — cliente UI, serviços em execução, filas e bancos — refletindo estilos arquiteturais da Parte II.

Richards e Ford desaconselham fortemente **pular a arquitetura lógica** e partir direto para a física (p. 187): diagramas físicos frequentemente espalham uma mesma função (como processamento de pagamentos) por vários serviços e não orientam as equipes sobre como organizar pastas e namespaces em um monólito ou em serviços distribuídos — resultando em sistemas desestruturados, difíceis de manter, testar e implantar. A arquitetura lógica é majoritariamente **independente da arquitetura física**: você pode projetar a Figura 8-4 antes mesmo de decidir se os componentes irão para um monólito ou microsserviços.

### Princípio: Projete Componentes Lógicos Antes da Topologia Física de Implantação
- **Regra:** Mapeie capacidades de negócio em componentes lógicos coesos — refletidos 1-para-1 em diretórios/namespaces folha no código — antes de escolher contêineres físicos, bancos ou microsserviços.
- **Por que vale:** Caixas físicas de implantação ocultam onde a lógica de negócio mora e como o código se organiza; começar por componentes lógicos torna tanto monólitos quanto futuras extrações de serviços limpos e previsíveis.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Define pensamento baseado em componentes pela analogia da planta baixa de uma casa (Figura 8-1, p. 183) e blocos funcionais de pedidos (Figura 8-2, p. 184), estabelecendo que nós folha de diretórios/namespaces representam componentes lógicos (Figura 8-3, p. 185).
- Contrasta Arquitetura Lógica (atores, componentes, interações, repositórios conceituais; Figura 8-4, p. 186) com Arquitetura Física (UI, serviços, filas, bancos; Figura 8-5, p. 187).
- Desaconselha pular direto para a arquitetura física por obscurecer onde vive a funcionalidade e deixar equipes sem orientação de organização do código; destaca que a arquitetura lógica é independente do estilo físico (pp. 187–188).

**Inferência:**
- Inspecionar a árvore de pastas (`tree -d -L 3 src/`) é o teste mais rápido da arquitetura lógica: se as pastas folha forem `controllers/`, `services/`, `models/`, você tem camadas técnicas em vez de componentes lógicos de domínio.
- Manter correspondência 1-para-1 entre o diagrama lógico e os pacotes folha reduz drasticamente o risco caso o sistema migre de monólito modular para serviços distribuídos no futuro.

*O mapeamento de diretórios e arquitetura lógica de clínica médica abaixo é um exemplo criado inspirado nas Figuras 8-3 a 8-5.*

### Exemplo Prático (Criado): Mapeando Componentes Lógicos de uma Clínica para Namespaces Folha Antes de Escolher Serviços Físicos
- **Cenário:** Uma equipe quer subir imediatamente 5 pods Kubernetes e 3 bancos Postgres para uma plataforma clínica antes de acordar como organizar o código de agendamento, triagem e cobrança.
- **Implementação:** Pause escolhas físicas de infraestrutura e desenhe primeiro a arquitetura lógica + estrutura de diretórios folha para que cada capacidade tenha um único lar.

```text
src/clinic/
├── scheduling/
│   ├── availability/        -> Logical Component: Slot Availability
│   └── appointment_booking/ -> Logical Component: Appointment Booking
├── care/
│   ├── intake_triage/       -> Logical Component: Intake Triage
│   └── prescriptions/       -> Logical Component: Prescription Issuance
└── billing/
    ├── insurance_claims/    -> Logical Component: Insurance Claims
    └── patient_invoicing/   -> Logical Component: Patient Invoicing

// Physical decision deferred cleanly: deploy as 1 modular monolith today,
// or split `billing/` into a separate service later with zero code reshuffling.
```

- **Resultado:** Desenvolvedores sabem de imediato onde colocar cada arquivo novo, e a equipe lança um monólito limpo em 6 semanas preservando extração física trivial no futuro.

### Como Aplicar
1. Desenhe um diagrama de arquitetura lógica mostrando apenas atores, componentes lógicos, interações direcionais e repositórios conceituais.
2. Mapeie cada componente lógico 1-para-1 para uma pasta ou namespace folha agrupado sob pastas de domínio/subdomínio.
3. Verifique se nenhuma capacidade (como pagamentos) está espalhada por várias pastas sem relação.
4. Somente após validar fronteiras lógicas, escolha o estilo físico e distribua os componentes em unidades implantáveis e bancos.
- **Onde usar:** Todo projeto novo, grande expansão de domínio ou reorganização de legado — seja o alvo monolítico ou distribuído.
- **Quando NÃO usar:** Não use o diagrama lógico como substituto da topologia física em planejamento de capacidade ou revisão de segurança de rede — ambas as visões são necessárias em suas fases.
- **Verificação:** Um engenheiro recém-contratado consegue olhar a árvore de diretórios do repositório e identificar imediatamente cada grande componente de negócio sem abrir um diagrama físico da AWS/Kubernetes?

### Trade-Offs e Erros Comuns
- **Investir primeiro na arquitetura lógica vs. ir direto para diagramas físicos de serviços** Ir direto para caixas físicas parece mais rápido no dia um, mas causa lógica espalhada e pastas caóticas; investir um dia na arquitetura lógica clarifica a organização do código e mantém decisões físicas reversíveis.
- [Erro comum] Pular a arquitetura lógica e desenhar pods Kubernetes/bancos primeiro, deixando a estrutura do código indefinida.
- [Erro comum] Misturar ícones físicos (PostgreSQL, Kafka, React) no diagrama lógico antes de consolidar fronteiras de domínio.
- [Erro comum] Criar diretórios folha organizados apenas por papéis técnicos (`utils/`, `helpers/`, `models/`) em vez de componentes funcionais.

### Links
- [builds-on] **modularity/sec-3-1-definition-and-language-modularity**: O Capítulo 3 introduz módulos e namespaces de linguagem; a Seção 8.1 eleva esses namespaces folha a componentes lógicos arquiteturais.
- [leads-to] **architecture-styles-foundations/sec-9-2-top-level-partitioning**: O particionamento de nível superior por domínio vs. técnico do Capítulo 9 apoia-se diretamente em como componentes lógicos se mapeiam para diretórios e estilos físicos.

- **Termos de busca:** logical components component-based thinking floor plan analogy directory leaf nodes namespace logical architecture vs physical architecture data repository componentes lógicos arquitetura lógica versus arquitetura física nós folha

---

## §8.2 · Identificando Componentes Principais: Fluxo de Trabalho e Ator/Ação vs. A Armadilha da Entidade (pp. 188–196)

> **Ideia simples:** Nunca tente acertar a lista perfeita de componentes no primeiro dia — comece com 'baldes vazios' de melhor palpite e itere continuamente. Derive os baldes iniciais dos principais passos de caminho feliz (abordagem Fluxo de Trabalho) ou comportamentos de usuários/sistema (abordagem Ator/Ação) e evite rigorosamente a Armadilha da Entidade (nomes genéricos como Order Manager ou Customer Controller).

Criar uma arquitetura lógica é um **ciclo iterativo contínuo de feedback** (**Figura 8-6**, pp. 188–190): (1) identificar componentes principais iniciais, (2) atribuir histórias de usuário/requisitos, (3) analisar papéis e declarações de responsabilidade, (4) analisar características arquiteturais e (5) refatorar ou adicionar componentes — aplicável a projetos novos e a cada mudança (como adicionar retirada na loja). Tentar acertar tudo na primeira tentativa — quando menos se sabe sobre o sistema — é um erro clássico. Trate os componentes iniciais como **baldes vazios** (**Figura 8-7**, pp. 190–191): espaços reservados funcionais aguardando requisitos.

Richards e Ford contrastam **duas abordagens eficazes** com **um antipadrão perigoso** (pp. 191–196): **1. Abordagem do Fluxo de Trabalho** (pp. 191–192) percorre os principais caminhos felizes passo a passo atribuindo componentes candidatos (ex.: navegar → `Item Browser`, fazer pedido → `Order Placement`, pagar → `Order Payment`, e-mails de confirmação e envio → ambos reutilizam `Customer Notification`, preparar → `Order Fulfillment`, enviar → `Order Shipment`, rastrear → `Order Tracking`). **2. Abordagem Ator/Ação** (pp. 192–194) brilha com múltiplos atores — lembrando que o **próprio Sistema é sempre um ator** para tarefas automáticas: *Cliente* (buscar → `Item Search`, ver detalhes → `Item Details`, fazer pedido → `Order Placement`, cancelar → `Order Cancel`, cadastrar → `Customer Registration`, atualizar → `Customer Profile`), *Embalador* (selecionar caixa e marcar pronto → `Order Fulfillment`, enviar → `Order Shipment`) e ***Sistema*** (ajustar estoque → **`Inventory Management`**, pedir mais estoque ao fornecedor → **`Supplier Ordering`**, aplicar pagamento → **`Order Payment`**). Ela costuma gerar mais componentes que o Fluxo de Trabalho, e ambas funcionam antes de especificações detalhadas.

**3. A Armadilha da Entidade (Entity Trap — Antipadrão)** (pp. 194–196, **Figura 8-8**) deriva componentes direto de substantivos de banco (`Customer Manager`, `Item Manager`, `Order Manager`), causando três problemas graves: (a) **nomes ambíguos** marcados por sufixos de alerta — **`Manager`, `Supervisor`, `Controller`, `Handler`, `Engine`, `Processor`** — que não dizem o que o componente faz (compare `Order Manager` com `Validate Order`); (b) **locais de despejo 'pia de cozinha'** acumulando toda operação da entidade; e (c) **granularidade grosseira demais** que destrói manutenibilidade, testabilidade e implantabilidade. Nota contundente (p. 196): se o sistema for apenas CRUD puro sobre entidades, não precisa de arquitetura sob medida — use um gerador CRUD ou ferramenta low-code/no-code.

### Princípio: Descubra Componentes em Torno de Ações e Fluxos — Nunca de Substantivos de Dados
- **Regra:** Inicialize baldes vazios a partir de Fluxos de Trabalho de caminho feliz ou pares Ator/Ação (incluindo o Sistema como ator), rejeitando componentes nomeados `<Substantivo> Manager / Handler / Processor / Engine`.
- **Por que vale:** Componentes nomeados por comportamento mantêm alta coesão e alinham-se aos fluxos de negócio, enquanto baldes `Manager` baseados em substantivos atraem todo método que toca aquela tabela.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Apresenta o ciclo contínuo de 5 etapas de identificação e refatoração de componentes (Figura 8-6, pp. 188–190) e a metáfora dos baldes vazios para estimativas iniciais (Figura 8-7, pp. 190–191).
- Demonstra a abordagem de Fluxo de Trabalho (8 passos de pedido reutilizando Customer Notification nos passos 4 e 7) e a abordagem Ator/Ação (Cliente, Embalador e Sistema como ator) (pp. 191–194).
- Desaconselha fortemente o antipadrão Entity Trap (Figura 8-8, pp. 194–196), listando sufixos de alerta (Manager, Supervisor, Controller, Handler, Engine, Processor), acúmulo 'pia de cozinha' e afirmando que sistemas puramente CRUD devem usar frameworks CRUD/low-code.

**Inferência:**
- Fazer um quadro rápido de 30 minutos de Ator/Ação (incluindo sempre o post-it `Sistema` para jobs automáticos) revela imediatamente componentes ocultos como conciliação de faturas ou reposição de estoque.
- Adotar uma convenção de revisão vetando `Manager` e `Handler` em nomes de módulos de topo funciona como barreira simples contra a deriva da Armadilha da Entidade.

*A comparação Ator/Ação vs. Entity Trap para assinaturas SaaS abaixo é um exemplo criado ilustrando como baldes por comportamento substituem `SubscriptionManager`.*

### Exemplo Prático (Criado): Saindo da Armadilha da Entidade em uma Plataforma de Assinaturas SaaS
- **Cenário:** Um arquiteto propôs inicialmente três componentes por substantivo: `AccountManager`, `SubscriptionManager` e `InvoiceProcessor`.
- **Implementação:** Descarte os baldes da Armadilha da Entidade e redescubra baldes iniciais por Ator/Ação entre `Cliente`, `Suporte` e `Sistema`.

```text
Actor: Customer
  - Select plan & start trial     -> Plan Enrollment
  - Upgrade / downgrade seat count -> Seat Provisioning
  - Cancel subscription            -> Subscription Cancellation

Actor: Support Agent
  - Issue manual refund / credit   -> Billing Adjustments

Actor: System
  - Renew billing cycle monthly    -> Recurring Billing
  - Retry failed card (dunning)    -> Payment Dunning
  - Email payment receipts         -> Customer Notification
```

- **Resultado:** Em vez de um `SubscriptionManager` de 12.000 linhas, emergem sete baldes claros nomeados por comportamento — cada um dono de uma fatia clara e testável isoladamente.

### Como Aplicar
1. Escolha Fluxo de Trabalho para domínios lineares de processamento ou Ator/Ação para sistemas com vários papéis (inclua sempre `Sistema` como ator).
2. Liste 5–10 passos principais de caminho feliz ou ações de atores e mapeie cada um para um nome claro de verbo/capacidade.
3. Reutilize o mesmo balde quando dois passos compartilham a mesma capacidade (como `Customer Notification`).
4. Varra todos os nomes candidatos em busca dos sufixos de alerta da Armadilha da Entidade (`Manager`, `Supervisor`, `Controller`, `Handler`, `Engine`, `Processor`) e divida os que aparecerem.
5. Trate a lista inicial explicitamente como 'melhor estimativa' pronta para evoluir na etapa seguinte.
- **Onde usar:** Sessões iniciais de arquitetura, descoberta de domínio greenfield e desmembramento de serviços-deus inchados.
- **Quando NÃO usar:** Se o problema inteiro for estritamente CRUD simples sobre poucas tabelas sem fluxos de domínio relevantes, pule arquitetura customizada e use um framework CRUD/low-code (p. 196).
- **Verificação:** Todo nome de componente inicial informa a um recém-chegado exatamente *qual ação ou função de negócio* ele realiza sem depender de sufixos vagos como `Manager` ou `Handler`?

### Trade-Offs e Erros Comuns
- **Abordagem Fluxo de Trabalho vs. Abordagem Ator/Ação na descoberta inicial** Fluxo de Trabalho gera menos componentes iniciais mais rapidamente em domínios sequenciais, enquanto Ator/Ação revela componentes mais granulares e tarefas internas do ator `Sistema` em domínios multipapel — combinar ambas cobre lacunas.
- [Erro comum] A Armadilha da Entidade: criar despejos genéricos `CustomerManager`, `OrderManager`, `ItemManager`.
- [Erro comum] Paralisia por análise: tentar projetar o grafo perfeito de componentes antes de receber histórias de usuário.
- [Erro comum] Esquecer o `Sistema` como ator na abordagem Ator/Ação, ocultando faturamento agendado, estoque e rotinas em lote até tarde.

### Links
- [complements] **domain-modeling/ch01**: A descoberta por Ator/Ação e Fluxo de Trabalho complementa a modelagem de domínio ao basear nomes de componentes em comportamentos de negócio em vez de tabelas.
- [related] **philosophy-design/ch04**: Evitar despejos `OrderManager` alinha-se ao alerta de Ousterhout contra módulos sem foco que misturam responsabilidades desconexas.

- **Termos de busca:** workflow approach actor action approach entity trap empty buckets manager supervisor controller handler engine processor kitchen sink CRUD low code iterative feedback loop fluxo de trabalho ator ação armadilha da entidade baldes vazios

---

## §8.3 · Preenchendo Baldes com Histórias, Auditoria de Coesão, Divisão por Características e Reestruturação Contínua (pp. 196–203)

> **Ideia simples:** Com os baldes iniciais prontos, preencha-os com histórias de usuário — criando um novo componente sempre que um requisito acabaria duplicado em vários baldes (como envio de e-mails). Depois escreva uma declaração de papéis e responsabilidades para cada componente: conjunções ('e', 'também', 'além disso', 'bem como', excesso de vírgulas) denunciam excesso de responsabilidade e mostram onde dividir, seguido por subdivisão por características arquiteturais e reestruturação contínua com os desenvolvedores.

**Atribuir Histórias de Usuário a Componentes** (pp. 196–199, **Figuras 8-9 e 8-10**) preenche os baldes vazios com trabalho real. No exemplo de pedidos, *'validar meu pedido'* vai para `Order Placement` e *'determinar tamanho da caixa'* vai para `Order Fulfillment`. Já *'receber e-mail sempre que o status mudar'* envolve `Order Placement`, `Order Fulfillment` E `Order Shipment`. Como o código precisa morar em um único namespace — e duplicar lógica de e-mail em três pastas é má prática —, o arquiteto cria o novo componente `Customer Notification` (**Figura 8-10**, p. 199) chamado pelos três estágios.

**Analisar Papéis e Responsabilidades** (pp. 199–202) protege a **coesão** (o quanto as operações de um componente se inter-relacionam). Mesmo quando tudo pertence ao domínio de pedidos, um balde cresce demais. No exemplo do livro, `Order Placement` acumula inicialmente **oito responsabilidades**: (1) validar o pedido garantindo que todos os campos foram preenchidos corretamente, (2) exibir o carrinho de compras com descrições, quantidades e preços dos itens, (3) determinar o endereço de entrega correto, (4) coletar informações de pagamento, (5) **gerar um ID de pedido único**, (6) aplicar o pagamento do pedido, (7) ajustar as contagens de estoque dos itens pedidos e (8) enviar um e-mail ao cliente com o resumo do pedido (pp. 199–200). Escrever sua declaração de responsabilidade revela o cheiro imediatamente: *'valida o pedido **e** exibe carrinho... **também** determina endereço, **bem como** coleta pagamento... **Além disso**, **também** aplica pagamento, ajusta estoque **e** envia e-mail.'* Os autores dão uma heurística linguística prática (p. 200): **procure frases conjuntivas (`e`, `também`, `além disso`, `bem como`) e excesso de vírgulas**. Extrair cobrança, estoque e e-mail produz quatro diretórios coesos: **`Order Placement`** (mantendo as cinco primeiras responsabilidades, incluindo gerar um ID de pedido único), **`Payment Processing`** (aplica pagamento), **`Inventory Management`** (ajusta contagens de estoque) e **`Customer Notification`** (envia e-mail com resumo do pedido) (p. 201).

**Analisar Características Arquiteturais e Reestruturar** (pp. 202–203) aplica a lente arquitetural: até um componente funcionalmente coeso pode precisar de divisão quando partes dele exigem níveis distintos de **escalabilidade, elasticidade, confiabilidade, disponibilidade, tolerância a falhas ou agilidade** (ex.: dois fluxos de entrada onde um atende centenas de usuários simultâneos e outro apenas alguns) — por isso as '-ilidades' são identificadas *antes* de fechar a arquitetura lógica. Por fim, como casos extremos surgem durante a codificação, **reestruturar componentes** em colaboração com desenvolvedores é rotina contínua em sistemas novos e em manutenção.

### Princípio: Teste Coesão com Declarações de Responsabilidade e Divida por '-ilidades' Conflitantes
- **Regra:** Escreva uma declaração de responsabilidade de 1–2 frases por componente — se exigir cadeias conjuntivas ('e', 'também', 'além disso', 'bem como') ou misturar '-ilidades' operacionais conflitantes, divida-o em componentes mais coesos.
- **Por que vale:** Declarações em linguagem natural expõem acúmulo de responsabilidades muito mais rápido do que ler milhares de linhas de código, e divisões guiadas por características evitam que um único ponto crítico encareça todo o módulo.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Ilustra o preenchimento de baldes vazios com histórias de usuário (Figura 8-9, p. 197) e a criação do componente `Customer Notification` quando uma história de e-mail abrange Order Placement, Fulfillment e Shipment (Figura 8-10, pp. 198–199).
- Introduz a heurística das frases conjuntivas ('e', 'também', 'além disso', 'bem como', excesso de vírgulas) nas declarações de responsabilidade para refatorar `Order Placement` em 4 componentes coesos (pp. 199–202).
- Explica como escalabilidade, elasticidade, confiabilidade, disponibilidade, tolerância a falhas e agilidade motivam novas divisões — e reforça a reestruturação contínua junto aos desenvolvedores durante todo o ciclo de vida (pp. 202–203).

**Inferência:**
- Manter um `README.md` com uma declaração de responsabilidade de duas linhas em cada pasta folha mantém o teste das conjunções visível junto ao código em todo PR.
- Quando um componente ultrapassar ~15–20 arquivos ou seu README ganhar um segundo tópico 'também responsável por...', agende uma refatoração leve antes que o acoplamento endureça.

*A auditoria de responsabilidade do componente `Checkout` abaixo é um exemplo criado aplicando a técnica de divisão por conjunções da p. 200.*

### Exemplo Prático (Criado): Auditando um Componente `Checkout` Sobrecarregado pela Heurística das Conjunções
- **Cenário:** Em uma revisão trimestral, a pasta `checkout/` cresceu para 64 arquivos e quebra sempre que mudam regras fiscais ou antifraude.
- **Implementação:** Escreva a declaração honesta de responsabilidades, destaque cada cadeia conjuntiva e separe capacidades distintas + necessidades de escala em componentes folha separados.

```text
BEFORE (Conjunctive-Phrase Smell):
  'Checkout validates cart items AND computes regional sales tax, ALSO scores
   credit-card fraud risk, AS WELL AS authorizes payment, IN ADDITION TO
   generating PDF receipts and emailing customers.'

AFTER (Cohesive Leaf Components):
  - cart_validation/   : Validates items, stock availability, and totals.
  - tax_calculation/   : Computes jurisdiction-specific taxes (high change rate).
  - fraud_scoring/     : Evaluates transaction risk scores (strict latency SLA).
  - payment_capture/   : Authorizes and settles payment with PSP.
  - receipt_delivery/  : Renders PDF receipts and triggers customer email.
```

- **Resultado:** Atualizações tributárias deixam de tocar código de fraude ou pagamento, `fraud_scoring/` escala isoladamente em picos sazonais e os testes de cada componente rodam em <5 segundos.

### Como Aplicar
1. Atribua cada história do backlog a um balde existente; se uma história abranger 3+ componentes, extraia um componente dedicado em vez de duplicar código.
2. Escreva uma declaração de responsabilidade em linguagem simples para cada componente e destaque `e`, `também`, `além disso`, `bem como` e listas de vírgulas.
3. Extraia sub-responsabilidades claramente separáveis para seus próprios diretórios folha.
4. Sobreponha suas Top 3 características arquiteturais para checar se algum componente mistura demandas conflitantes de escala, disponibilidade ou cadência de mudança.
5. Revise e reestruture fronteiras de componentes junto aos desenvolvedores após grandes entregas.
- **Onde usar:** Refinamento de backlog, modelagem arquitetural inicial e refatoração de pacotes crescentes de monólito antes que virem módulos-deus.
- **Quando NÃO usar:** Não fragmente um componente genuinamente coeso em micropastas de um método quando suas operações mudam sempre juntas e compartilham exatamente as mesmas '-ilidades'.
- **Verificação:** A declaração de responsabilidade de cada componente pode ser lida em voz alta em uma frase concisa sem encadear 'também', 'além disso' ou 'bem como'?

### Trade-Offs e Erros Comuns
- **Menos componentes maiores vs. mais componentes coesos e granulares** Componentes menores e coesos melhoram testabilidade, agilidade, escalabilidade e isolamento de falhas, mas aumentam caminhos de comunicação e indireção — exigindo gestão ativa de acoplamento (Seção 8.4).
- [Erro comum] Duplicar código de história transversal (como envio de e-mail) em 3 componentes em vez de extrair um componente dedicado.
- [Erro comum] Ignorar inchaço conjuntivo sob a desculpa de que 'tudo em Order Placement diz respeito a pedidos'.
- [Erro comum] Tratar o diagrama lógico inicial como gravado em pedra em vez de reestruturar conforme desenvolvedores descobrem casos extremos.

### Links
- [prerequisite] **identifying-architecture-characteristics/sec-5-3-vasa-and-worksheet**: A Seção 8.3.4 depende explicitamente de já ter priorizado as '-ilidades' direcionadoras (planilha Top 3 do Capítulo 5) antes de finalizar divisões lógicas.
- [exemplified-in] **component-based-thinking/sec-8-5-case-study-going-going-gone**: A Seção 8.5 aplica diretamente a Seção 8.3.4 para dividir `Bid Capture` do Going, Going, Gone em `Bid Capture` e `Auctioneer Capture` por demandas opostas de escala vs. confiabilidade.

- **Termos de busca:** assign user stories fill buckets roles and responsibilities cohesion conjunctive phrases and also in addition as well as restructuring components architecture characteristics split histórias de usuário papéis e responsabilidades frases conjuntivas reestruturação

---

## §8.4 · Acoplamento de Componentes (Estático CA/CE, Temporal) e A Lei de Deméter (pp. 203–209)

> **Ideia simples:** Componentes estão acoplados tanto quando se comunicam diretamente quanto quando alterar um impacta o outro silenciosamente. Acompanhe o acoplamento estático por Aferente (CA, entrada/fan-in) e Eferente (CE, saída/fan-out), vigie o Acoplamento Temporal invisível a ferramentas (ordem obrigatória de execução) e aplique a Lei de Deméter (Princípio do Menor Conhecimento) para limitar o que cada componente sabe — lembrando que ela redistribui o acoplamento em vez de necessariamente reduzir o total global.

A Seção 8.4 define **acoplamento de componentes** de forma abrangente (**Figura 8-11**, p. 203): componentes estão acoplados sempre que se comunicam diretamente (`Order Shipment` → `Customer Notification`) **OU** quando uma alteração em um impacta o outro mesmo sem comunicação direta (`Order Placement` e `Order Shipment` compartilhando contrato implícito). Quanto mais acoplado, mais difícil manter e testar.

Em **Acoplamento Estático** (pp. 203–205), dependências síncronas dividem-se em duas direções: **Acoplamento Aferente (`CA`, entrada / fan-in)** mede quantos componentes dependem *de* um alvo (**Figura 8-12**, p. 204: `Order Placement` e `Order Shipment` chamando `Customer Notification` → `CA = 2`); **Acoplamento Eferente (`CE`, saída / fan-out)** mede de quantos componentes um alvo depende (**Figura 8-13**, p. 205: `Order Placement` chamando `Order Fulfillment` → `CE = 1`). Além disso existe o **Acoplamento Temporal** (p. 205) — dependências não estáticas de ordem ou transação (ex.: `Order Placement` precisa rodar *antes* de `Order Shipment`), difíceis de detectar por ferramentas automáticas e geralmente descobertas em documentos de design ou erros em produção.

Para obter acoplamento mais frouxo, a Seção 8.4.3 apresenta a **Lei de Deméter** — também conhecida como **Princípio do Menor Conhecimento** (pp. 205–209), inspirada na deusa grega Deméter, que produzia cereais sem saber o que as pessoas faziam com eles. Na arquitetura: *um componente ou serviço deve ter conhecimento limitado sobre outros componentes ou serviços.* Na **Figura 8-14** (p. 207), `Order Placement` sabe demais: além de baixar estoque e notificar o cliente, sabe que *estoque baixo* exige acionar `Supplier Ordering` e `Item Pricing` (`CE = 4`). Mover a decisão `Low stock?` e suas duas chamadas para `Inventory Management` (**Figura 8-15**, p. 209) reduz `Order Placement` para `CE = 2` (*'menos conhecimento, logo menos acoplamento'*). Os autores destacam uma nuance crucial (p. 209): o acoplamento de `Inventory Management` *aumentou* — **a Lei de Deméter não reduz necessariamente o acoplamento total do sistema; em vez disso, redistribui o acoplamento para onde o conhecimento naturalmente pertence.**

### Princípio: Aplique a Lei de Deméter para Posicionar o Conhecimento Onde Ele Pertence
- **Regra:** Minimize o conhecimento eferente de cada componente sobre fluxos secundários delegando reações (como reposição e reprecificação por estoque baixo) ao componente dono daquele estado, documentando explicitamente o acoplamento temporal invisível a ferramentas.
- **Por que vale:** Embora o número total de arestas possa permanecer igual, redistribuir o acoplamento de orquestradores centrais para donos coesos do domínio reduz o raio de impacto e localiza mudanças de negócio.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Mostra duas formas de acoplamento (comunicação direta vs. impacto de mudança sem comunicação direta; Figura 8-11, p. 203), define Acoplamento Aferente CA (Figura 8-12, p. 204) e Eferente CE (Figura 8-13, p. 205) e explica o Acoplamento Temporal como difícil de detectar com ferramentas (p. 205).
- Apresenta a Lei de Deméter (Princípio do Menor Conhecimento) com a analogia da deusa grega Deméter e contrasta Order Placement antes (Figura 8-14, p. 207) e depois de mover a lógica de Low stock? para Inventory Management (Figura 8-15, p. 209).
- Observa explicitamente que a Lei de Deméter não reduz necessariamente o acoplamento total do sistema — pelo contrário, ela redistribui esse acoplamento entre diferentes partes do sistema (p. 209).

**Inferência:**
- Cuidado com indireção artificial (observada na p. 208): inserir um intermediário burro entre `Order Placement` e `Inventory Management` NÃO reduz o CE de `Order Placement` — apenas realocar conhecimento real de negócio faz isso.
- O acoplamento temporal fica mais seguro em execução ao codificar pré-condições explícitas de máquina de estados (ex.: `OrderShipment` rejeita pedidos fora do estado `PLACED`) para falhar de forma visível.

*A refatoração de cadastro de usuário pela Lei de Deméter abaixo é um exemplo criado demonstrando redistribuição de acoplamento e guarda explícita de ordem temporal.*

### Exemplo Prático (Criado): Redistribuindo Acoplamento de Conhecimento no Onboarding pela Lei de Deméter
- **Cenário:** `UserRegistration` cria a conta diretamente, ativa o trial de cobrança, atualiza o lead score no CRM e dispara alerta de vendas no Slack se a empresa tiver >100 funcionários (`CE = 4`).
- **Implementação:** Aplique a Lei de Deméter: deixe `UserRegistration` chamar `AccountProfile` e `BillingTrial`, movendo o conhecimento de lead score e alerta enterprise para `LeadQualification`.

```text
// BEFORE: UserRegistration CE = 4 (knows enterprise threshold & Slack sales workflow)
UserRegistration -> [AccountProfile, BillingTrial, CrmSync, SalesSlackAlert]

// AFTER: UserRegistration CE = 2 (less knowledge, cleaner ownership)
UserRegistration -> AccountProfile (must run first: temporal guard via userId)
UserRegistration -> BillingTrial
AccountProfile   -> LeadQualification -> [CrmSync, SalesSlackAlert]
// Total system edges stayed ~4, but sales-rule changes no longer break signup!
```

- **Resultado:** O cadastro fica mais simples e isolado de mudanças de regras de CRM/vendas, enquanto a lógica comercial fica concentrada no dono de qualificação de leads.

### Como Aplicar
1. Audite componentes com alto fan-out (`CE >= 4`) inspecionando cada chamada de saída.
2. Para cada dependência de saída, pergunte: 'Este componente precisa mesmo *saber* essa regra, ou um vizinho já é dono do estado que a dispara?'
3. Realogue reações condicionais secundárias (como `Low stock?` → preço/reposição) para o componente dono do estado.
4. Verifique que você está movendo conhecimento real — não apenas criando uma fachada intermediária que mantém o `CE` igual.
5. Documente restrições de ordem temporal em diagramas de sequência e imponha-as com pré-condições explícitas de estado.
- **Onde usar:** Refatoração de componentes orquestradores verborrágicos, revisão de PRs com listas crescentes de imports e documentação de fluxos multietapas.
- **Quando NÃO usar:** Evite perseguir CE artificialmente baixo escondendo toda chamada atrás de barramentos genéricos de eventos quando um fluxo orquestrado explícito é mais claro de rastrear.
- **Verificação:** Quando uma política downstream muda (como o limiar de reposição de estoque baixo), você edita apenas o componente dono (`Inventory Management`) em vez do componente de entrada (`Order Placement`)?

### Trade-Offs e Erros Comuns
- **Centralizar conhecimento do fluxo em um orquestrador vs. distribuir conhecimento via Lei de Deméter** Orquestração centralizada facilita ler o fluxo ponta a ponta em um único arquivo ao custo de alto acoplamento eferente e pontos quentes de mudança; a Lei de Deméter reduz acoplamento do orquestrador e localiza regras, abrindo mão da visão em um único ponto.
- [Erro comum] Assumir que a Lei de Deméter reduz magicamente o acoplamento global em vez de reconhecer que ela o redistribui.
- [Erro comum] Inserir um componente intermediário raso para 'desacoplar' dois módulos sem mover conhecimento real (o CE continua igual).
- [Erro comum] Deixar o acoplamento temporal totalmente sem documentação até que invocações fora de ordem falhem silenciosamente em produção.

### Links
- [applies] **modularity/sec-3-2-cohesion-coupling-connascence**: O Capítulo 3 apresentou CA, CE e Conascência de Execução (ordem); a Seção 8.4 aplica-os diretamente a componentes lógicos como acoplamento estático e temporal.
- [related] **pragmatic-programmer/ch05**: O Programador Pragmático aplica a mesma Lei de Deméter ('código tímido') em objetos/métodos, enquanto Richards e Ford a elevam para componentes lógicos arquiteturais.

- **Termos de busca:** component coupling afferent coupling CA fan-in efferent coupling CE fan-out temporal coupling law of demeter principle of least knowledge redistributes coupling order placement inventory management acoplamento aferente eferente acoplamento temporal lei de deméter

---

## §8.5 · Estudo de Caso: Going, Going, Gone (GGG) — Dividindo Componentes por Características Arquiteturais (pp. 209–215)

> **Ideia simples:** Aplicar Ator/Ação à plataforma de leilões ao vivo Going, Going, Gone entre Licitante, Leiloeiro e Sistema produz 6 componentes iniciais — com um único Bid Capture compartilhado. Sobrepor características arquiteturais revela um conflito crítico: milhares de Licitantes exigem alta escalabilidade/elasticidade, enquanto o único Leiloeiro exige confiabilidade e disponibilidade extremas (se o leiloeiro cair, o leilão para) — levando à divisão em Bid Capture + Auctioneer Capture unificados pelo Bid Tracker.

A Seção 8.5 percorre ponta a ponta o estudo de caso de leilões ao vivo **Going, Going, Gone (GGG)** usando a abordagem **Ator/Ação** (excelente padrão geral sem restrições especiais, pp. 209–211). Emergem três atores principais: **Licitante (Bidder)** (assistir vídeo ao vivo, ver lances ao vivo, dar lance), **Leiloeiro (Auctioneer)** (inserir lances presenciais, receber lances online, marcar item vendido) e **Sistema (System)** (iniciar leilão, efetuar pagamento, acompanhar atividade). Mapear essas ações produz **6 componentes iniciais** (**Figura 8-16**, pp. 211–212): `Video Streamer` e `Bid Streamer` (visões somente leitura), `Bid Capture` (captura lances tanto de licitantes quanto do leiloeiro), `Bid Tracker` (sistema de registro), `Auction Session` (inicia leilão, aciona pagamento/resolução e próximo item) e `Payment` (processador terceiro de cartão).

Em seguida entra a etapa crítica de **análise de características arquiteturais** (pp. 212–215): funcionalmente, unificar a captura de lances no mesmo `Bid Capture` faz sentido. Arquiteturalmente, falha: **milhares de licitantes** exigem alta **escalabilidade e elasticidade**, enquanto o **único leiloeiro** exige altíssima **confiabilidade (conexão ininterrupta) e disponibilidade** — perder um licitante é ruim, mas desconectar o leiloeiro paralisa o leilão inteiro.

Para atender ambos os perfis, o arquiteto divide `Bid Capture` em **`Bid Capture`** (entrada elástica para licitantes) e **`Auctioneer Capture`** (canal dedicado de altíssima confiabilidade para o leiloeiro), conectando ambos ao `Bid Streamer` e unificando os dois fluxos no `Bid Tracker` (**Figura 8-17**, pp. 214–215). Os autores encerram o Capítulo 8 com uma lição duradoura (p. 215): a Figura 8-17 ainda é um ponto de partida (faltando cadastro de contas, administração de pagamentos etc.), e não existe **'um único design verdadeiro'** — avalie os trade-offs com objetividade e escolha o conjunto **'menos pior' de trade-offs**.

### Princípio: Divida Componentes Funcionalmente Semelhantes Quando Atores Exigem '-ilidades' Divergentes
- **Regra:** Mesmo quando dois atores executam a 'mesma' ação funcional (enviar um lance), separe-os em componentes lógicos distintos sempre que seus perfis de escalabilidade, elasticidade, confiabilidade ou raio de falha divergirem fortemente.
- **Por que vale:** Unificar tráfego massivo em rajada com um único canal crítico de operador permite que um pico de acessos esgote ou derrube o plano de controle crítico.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Aplica Ator/Ação ao Going, Going, Gone (Bidder, Auctioneer, System) gerando 6 componentes iniciais: Video Streamer, Bid Streamer, Bid Capture, Bid Tracker, Auction Session e Payment (pp. 209–212, Figura 8-16).
- Divide Bid Capture em Bid Capture (escalabilidade/elasticidade para milhares de licitantes) e Auctioneer Capture (confiabilidade/disponibilidade para o leiloeiro único, cuja queda seria desastrosa), com Bid Tracker unificando ambos os fluxos (pp. 212–215, Figura 8-17).
- Conclui que a Figura 8-17 é um ponto de partida iterativo (não final) e aconselha arquitetos a não buscar obsessivamente 'o único design verdadeiro' — escolha o conjunto 'menos pior' de trade-offs (p. 215).

**Inferência:**
- Esse padrão exato de divisão Licitante vs. Leiloeiro repete-se em muitos domínios: separar ingestão de chat de espectadores do controle do apresentador em livestreams, ou envio de provas de alunos do painel do fiscal.
- Separar `Auctioneer Capture` logicamente abre caminho para implantá-lo depois em infraestrutura prioritária dedicada (ou quantum próprio) sem que rajadas de licitantes sufoquem o leiloeiro.

*A divisão de ingestão de transmissão ao vivo abaixo é um exemplo criado aplicando o padrão de divisão por características de atores do estudo de caso GGG.*

### Exemplo Prático (Criado): Dividindo `MessageIngress` Compartilhado em uma Plataforma de Webinar (Audiência vs. Host)
- **Cenário:** Um app de webinar usa um único componente `EventIngress` tanto para 50.000 participantes enviando rajadas de emojis/perguntas quanto para o palestrante avançando slides e enquetes.
- **Implementação:** Espelhe a divisão do GGG: isole a entrada elástica da audiência do controle ultraconfiável do apresentador, unificando ambos downstream em `SessionTimeline`.

```text
Initial (Functional Only):
  Attendee (50k burst) --+--> [ EventIngress ] --> SessionTimeline
  Host (1 critical)    --+

Revised (Architecture Characteristics Overlay):
  Attendee (Scalability/Elasticity)  --> [ AudienceReactionCapture ] --+--> SessionTimeline
  Host (Reliability/Availability)    --> [ PresenterControlCapture ] --+--> LiveBroadcaster
  // Rate-limiting or shedding AudienceReactionCapture never drops a Host slide advance!
```

- **Resultado:** Mesmo quando 20.000 participantes inundam o Q&A simultaneamente, as transições de slides e enquetes do apresentador permanecem abaixo de 50 ms com 99,99% de confiabilidade.

### Como Aplicar
1. Execute a descoberta por Ator/Ação (incluindo `Sistema`) para gerar o grafo funcional inicial.
2. Identifique qualquer componente que receba entradas de múltiplos papéis de atores distintos (como Licitantes + Leiloeiro).
3. Compare volume, rajadas e gravidade de falha de cada ator (escalabilidade/elasticidade vs. confiabilidade/disponibilidade).
4. Divida o componente compartilhado onde as '-ilidades' dos atores colidirem e designe um componente unificador downstream (como `Bid Tracker`).
5. Documente os trade-offs escolhidos e registre perguntas abertas (cadastro, administração, bordas) para a próxima iteração.
- **Onde usar:** Plataformas de eventos ao vivo, marketplaces (compradores vs. vendedores/operadores), bolsas financeiras e qualquer sistema multipapel onde a queda de um ator para toda a operação.
- **Quando NÃO usar:** Não divida componentes de entrada compartilhados quando ambos os atores têm volume modesto e tolerância a falhas idêntica — componentes extras adicionam complexidade de unificação.
- **Verificação:** Se o ator de maior volume inundar o sistema com um pico de 10×, o ator operador crítico está isolado em um caminho de componente separado?

### Trade-Offs e Erros Comuns
- **`Bid Capture` único compartilhado vs. `Bid Capture` + `Auctioneer Capture` unificados por `Bid Tracker`** Um único componente evita duplicar validação e reconciliação de fluxos, mas arrisca deixar picos de licitantes derrubarem o leiloeiro; dividir protege confiabilidade/disponibilidade do leiloeiro ao custo de lógica extra de unificação no `Bid Tracker`.
- [Erro comum] Projetar componentes apenas por semelhança funcional ('ambos enviam lances!') ignorando '-ilidades' operacionais opostas.
- [Erro comum] Obcecar-se em achar 'o único design verdadeiro' em vez de iterar rumo ao conjunto 'menos pior' de trade-offs.
- [Erro comum] Esquecer de atualizar ligações downstream (`Bid Streamer`, `Bid Tracker`) após dividir um componente.

### Links
- [complements] **scope-of-architecture-characteristics/sec-7-3-kata-go-green**: O kata Go Green do Capítulo 7 divide quanta físicos por '-ilidades' conflitantes; a Seção 8.5 aplica o mesmo princípio um nível abaixo aos componentes lógicos no Going, Going, Gone.
- [reinforces] **architectural-thinking/sec-2-3-tradeoffs-and-two-laws**: O conselho final de escolher o conjunto 'menos pior' de trade-offs em vez de buscar um design perfeito reforça diretamente a filosofia fundacional de trade-offs do livro.

- **Termos de busca:** going going gone GGG case study live auction bidder auctioneer system video streamer bid streamer bid capture auctioneer capture bid tracker auction session payment least worst trade-offs estudo de caso leilão

---

## Todas as 17 Figuras Inspecionadas (Redesenhos Originais)

### Figure 8-1 (p. 183, PDF 183) — Planta Baixa de Casa: Cômodos como Blocos de Construção (Componentes)
- **O que mostra:** Uma planta baixa residencial dividida em cômodos com funções distintas (Banheiro, Sala/cozinha, Quarto 1, Quarto 2, Hall, Closets), servindo de analogia para componentes lógicos de software.
- **Como ler:** Veja cada cômodo rotulado como uma responsabilidade encapsulada com paredes e passagens claras — compondo juntos a casa funcional.
- **Insight:** Arquitetos de software raciocinam no nível de 'cômodos' (componentes lógicos) em vez de tijolos individuais (classes).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-1.svg

```text
  +------------+-----------------------+
  |   Bath     |  Living room/kitchen  |
  +------------+--------+--------------+
  | Bedroom 1  | Entry  |   Closet     |
  |   [Closet] |  way   |  Bedroom 2   |
  +------------+--------+--------------+
```

### Figure 8-2 (p. 184, PDF 184) — Principais Funções do Sistema como Componentes Lógicos
- **O que mostra:** Um sistema de pedidos sob um cabeçalho User interface dividido em 10 blocos funcionais: Order placement, Order validation, Order fulfillment, Customer tracking, Order history, Inventory management, Order shipment, Notification, Returns and credits e Payment processing.
- **Como ler:** Cada retângulo interno representa uma capacidade de negócio distinta contendo o código-fonte daquela função.
- **Insight:** Componentes particionam o sistema por *qual função de negócio ele executa*, oferecendo um mapa funcional compartilhado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-2.svg

```text
  +------------------- User interface --------------------+
  | [Order place] [Validate] [Fulfillment ] [Tracking]    |
  | [Order history         ] [Inventory   ] [Shipment]    |
  |                          [Notify][Returns][Payment]   |
  +-------------------------------------------------------+
```

### Figure 8-3 (p. 185, PDF 185) — Nós Folha de Diretório Representam os Componentes Lógicos
- **O que mostra:** Uma hierarquia de pastas partindo de `order_entry/` para `ordering/` (`returns`, `placement`, `payment`, `validation`, `order_history`) e `processing/` (`fulfillment`, `shipment`), mapeando pastas folha diretamente a componentes lógicos (`payment` → Payment processing; `fulfillment` → Order fulfillment).
- **Como ler:** Leia da esquerda para a direita: pastas superiores indicam domínios/subdomínios; pastas folha com arquivos-fonte manifestam os componentes lógicos.
- **Insight:** Você pode inspecionar a árvore de diretórios ou namespaces de qualquer repositório para entender sua arquitetura lógica real.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-3.svg

```text
  order_entry/
   ├── ordering/
   │    ├── payment/      ---> [ Payment processing ]
   │    └── placement/, validation/, returns/, order_history/
   └── processing/
        ├── fulfillment/  ---> [ Order fulfillment ]
        └── shipment/
```

### Figure 8-4 (p. 186, PDF 186) — Diagrama de uma Arquitetura Lógica
- **O que mostra:** Um ator interagindo com Componentes A a E e três Repositórios de dados conceituais — exibindo interações funcionais sem símbolos físicos de UI, serviços ou banco de dados.
- **Como ler:** Siga as setas direcionais do Ator pelos componentes até os Repositórios de dados conceituais para rastrear responsabilidades e transferências de dados.
- **Insight:** A arquitetura lógica permanece agnóstica de tecnologia e implantação, focando puramente em *quais* capacidades existem e como colaboram.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-4.svg

```text
            [Actor]
           /       \
     [Comp A]      [Comp C] ---> [Data repo]
        |             |
     [Comp B]      [Comp D] ---> [Comp E]
        |          /                |
     [Data repo] <-                 v
                                [Data repo]
```

### Figure 8-5 (p. 187, PDF 187) — Diagrama de uma Arquitetura Física
- **O que mostra:** Artefatos físicos concretos de implantação: cliente UI chamando Serviços ligados a um Banco de dados, além de uma fila assíncrona alimentando um Serviço downstream e seu próprio Banco.
- **Como ler:** Compare diretamente com a Figura 8-4: observe que diagramas físicos mostram *como* artefatos são implantados e conectados, não onde vivem as capacidades no código.
- **Insight:** Pular a arquitetura lógica para desenhar a Figura 8-5 primeiro deixa as equipes com capacidades espalhadas e sem guia de organização do código.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-5.svg

```text
                [ UI Client ]
                  /       \
    [Svc] <-- [Svc]       [Svc] --> (Queue) --> [Svc]
      \         |          /                      |
       +-----> (DB) <-----+                      (DB)
```

### Figure 8-6 (p. 189, PDF 189) — Ciclo de Identificação e Refatoração de Componentes
- **O que mostra:** Um fluxo de 5 etapas partindo de 'Identificar componentes principais iniciais' rumo a um ciclo contínuo de 4 passos: Atribuir histórias de usuário → Analisar papéis e responsabilidades → Analisar características arquiteturais → Refatorar/adicionar componentes → voltar a Atribuir histórias.
- **Como ler:** Entre pela esquerda com estimativas iniciais e gire no sentido horário continuamente conforme surgem histórias, bordas e '-ilidades'.
- **Insight:** A arquitetura lógica nunca é 'pronta de uma vez' — o refinamento iterativo contínuo vence o perfeccionismo inicial.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-6.svg

```text
                         +--> [Analyze roles & responsibilities] --+
                         |                                         v
  [Identify core] --> [Assign stories]                       [Analyze '-ilities']
                         ^                                         |
                         +--- [Refactor / add components] <--------+
```

### Figure 8-7 (p. 191, PDF 191) — Componentes Iniciais como Baldes Vazios
- **O que mostra:** Três baldes vazios rotulados Order Placement, Order Fulfillment e Order Shipment, simbolizando componentes candidatos antes da atribuição de requisitos.
- **Como ler:** Trate o rótulo de cada balde como hipótese funcional provisória — vazia até que histórias de usuário comecem a preenchê-lo na Figura 8-9.
- **Insight:** Começar com baldes vazios leves de melhor palpite quebra a paralisia por análise inicial.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-7.svg

```text
   \_____/        \_____/        \_____/
  |       |      |       |      |       |
  | Order |      | Order |      | Order |
  | Place |      |Fulfill|      | Ship  |
```

### Figure 8-8 (p. 196, PDF 196) — Antipadrão Entity Trap: Componentes 'Manager' Sobrecarregados
- **O que mostra:** Três componentes baseados em substantivos — Customer Manager, Item Manager e Order Manager — despejando abaixo listas crescentes de operações (Register/Create profile/Upload avatar/Sign in/...; Add item/Update/Upload image/...; Place/Return/Fulfill/Ship order/...).
- **Como ler:** Note as reticências (`...`) na base de cada coluna: baldes `Manager` baseados em substantivos atraem infinitos métodos desconexos ao longo do tempo.
- **Insight:** Sufixos como Manager, Supervisor, Controller, Handler, Engine e Processor são sinais imediatos de alerta do antipadrão Entity Trap.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-8.svg

```text
  [Customer Manager]   [Item Manager]     [Order Manager]
          |                  |                  |
   Register, Profile    Add, Update       Place, Return,
   Avatar, Sign in...   Image, Avatar...  Fulfill, Ship...
```

### Figure 8-9 (p. 197, PDF 197) — Preenchendo Baldes Vazios com Histórias de Usuário ou Requisitos
- **O que mostra:** Os três baldes da Figura 8-7 (Order Placement, Order Fulfillment, Order Shipment) agora sendo preenchidos com documentos de histórias de usuário vindos de cima.
- **Como ler:** Compare com a Figura 8-7: histórias concretas transformam nomes provisórios em conjuntos auditáveis de responsabilidades.
- **Insight:** Requisitos não precisam estar completos de início — cada nova história testa e afina iterativamente as fronteiras dos componentes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-9.svg

```text
             User stories / requirements
                         v
   [docs]          [docs]          [docs]
  \_____/         \_____/         \_____/
  Order Place     Order Fulfill   Order Ship
```

### Figure 8-10 (p. 199, PDF 199) — Evolução de Componentes com Base em Nova História de Usuário
- **O que mostra:** Order Placement chamando Inventory Management e seguindo para Order Fulfillment e Order Shipment, com os três estágios apontando para um novo componente Customer Notification.
- **Como ler:** Observe o destaque em Customer Notification: uma única história de e-mail que atravessava três componentes existentes justificou criar um quarto componente dedicado.
- **Insight:** Extraia um novo componente lógico sempre que alocar uma história em baldes existentes obrigar a duplicar código em múltiplos namespaces.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-10.svg

```text
  [Inventory] <-- [Order Placement] ----+
                         |              v
                  [Order Fulfillment] -> [Customer Notification] (NEW)
                         |              ^
                  [Order Shipment] -----+
```

### Figure 8-11 (p. 203, PDF 203) — Componentes Podem Estar Acoplados Mesmo Sem Comunicação Direta
- **O que mostra:** Dois painéis pontilhados: o superior mostra Order Shipment comunicando-se diretamente com Customer Notification; o inferior mostra Order Placement e Order Shipment marcados com triângulos de mudança (Δ) — acoplados por impacto de mudança mesmo sem chamadas diretas.
- **Como ler:** Compare topo e base: setas diretas são apenas metade do acoplamento — premissas implícitas ou formatos de dados compartilhados também unem componentes.
- **Insight:** Acoplamento é definido pela *propagação de mudanças*, não apenas por setas visíveis de importação.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-11.svg

```text
  (1) Direct comm:     [Order Shipment] ---> [Customer Notification]
  (2) Change impact:   [Order Placement Δ]   [Order Shipment Δ]
```

### Figure 8-12 (p. 204, PDF 204) — Acoplamento Aferente (CA): Dependências de Entrada em Customer Notification
- **O que mostra:** Order Placement e Order Shipment enviando setas PARA DENTRO de Customer Notification, dando a Customer Notification acoplamento aferente (fan-in) CA = 2.
- **Como ler:** Conte as setas que chegam *ao* componente alvo (`Customer Notification`): 2 chamadores de entrada = `CA = 2`.
- **Insight:** Alto acoplamento aferente (`CA`) significa que quebras no contrato desse componente propagam-se para muitos chamadores.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-12.svg

```text
  [Order Placement] --+
                      +--> [Customer Notification]  (CA = 2, fan-in)
  [Order Shipment]  --+
```

### Figure 8-13 (p. 205, PDF 205) — Acoplamento Eferente (CE): Dependência de Saída de Order Placement
- **O que mostra:** Order Placement enviando uma seta de saída DE si para Order Fulfillment, dando a Order Placement acoplamento eferente (fan-out) CE = 1.
- **Como ler:** Conte as setas saindo *do* componente de origem (`Order Placement`): 1 dependência de saída = `CE = 1`.
- **Insight:** Alto acoplamento eferente (`CE`) torna um componente frágil porque mudanças em qualquer vizinho downstream podem quebrá-lo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-13.svg

```text
  [Order Placement] ---> [Order Fulfillment]   (CE = 1, fan-out)
```

### Figure 8-14 (p. 207, PDF 207) — Antes da Lei de Deméter: Alto Acoplamento por Excesso de Conhecimento
- **O que mostra:** Order Placement recebendo 'Place an order' e chamando quatro componentes downstream: Inventory Management (Decrement inventory), Email Notification (Notify customer) e ramificando em 'Low stock?' para chamar Item Pricing (Increase unit price) e Supplier Ordering (Order more stock).
- **Como ler:** Conte as quatro setas saindo de Order Placement (`CE = 4`): mesmo sem executar reprecificação ou reposição, *saber* que precisam ocorrer já o acopla fortemente.
- **Insight:** Mais conhecimento significa acoplamento mais forte — orquestrar políticas de estoque dentro de Order Placement infla seu raio de impacto.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-14.svg

```text
  Place order -> [Order Placement] --Decrement--> [Inventory Mgmt]
                   |   |     \
                   |   |      +--Low stock?--> [Supplier Ordering]
                   |   +---------Low stock?--> [Item Pricing]
                   +-------------Notify------> [Email Notification]
```

### Figure 8-15 (p. 209, PDF 209) — Após a Lei de Deméter: Menos Conhecimento Redistribui o Acoplamento
- **O que mostra:** Order Placement agora chama apenas Inventory Management e Email Notification ('Menos conhecimento, logo menos acoplamento', CE = 2), enquanto Inventory Management assume 'Low stock?' chamando Item Pricing e Supplier Ordering.
- **Como ler:** Compare com a Figura 8-14: as duas setas de estoque baixo migraram horizontalmente de Order Placement para Inventory Management.
- **Insight:** A Lei de Deméter não elimina necessariamente o acoplamento global — ela o redistribui para o componente que naturalmente detém aquele conhecimento de domínio.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-15.svg

```text
  Place order -> [Order Placement] --Decrement--> [Inventory Mgmt]
                        |                           |  (Low stock?)
                    Notify                          +--> [Item Pricing]
                        v                           +--> [Supplier Ordering]
                [Email Notification]
```

### Figure 8-16 (p. 211, PDF 211) — Going, Going, Gone (GGG): Componentes Iniciais via Ator/Ação
- **O que mostra:** Três atores (Bidder, Auctioneer, System) mapeados por 9 ações para 6 componentes iniciais: Video Streamer, Bid Streamer, Bid Capture (compartilhado por Bidder e Auctioneer), Auction Session, Payment e Bid Tracker.
- **Como ler:** Leia da esquerda para a direita de Atores → Ações → Componentes, observando as linhas pontilhadas onde Bid Capture alimenta Bid Streamer e Bid Tracker.
- **Insight:** Ator/Ação gera rapidamente um primeiro rascunho funcional limpo, expondo onde dois atores muito distintos colidem em um único componente (`Bid Capture`).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-16.svg

```text
  Bidder     --> [Video Streamer], [Bid Streamer], [Bid Capture]
  Auctioneer --> [Bid Capture], [Auction Session]
  System     --> [Auction Session], [Payment], [Bid Tracker]
```

### Figure 8-17 (p. 215, PDF 215) — Going, Going, Gone (GGG): Componentes Revisados após Análise de Características
- **O que mostra:** A arquitetura revisada de 7 componentes do GGG onde Bid Capture é dividido em Bid Capture (alta escalabilidade/elasticidade dos licitantes) e Auctioneer Capture (confiabilidade/disponibilidade crítica do leiloeiro), ambos alimentando Bid Streamer e unificados por Bid Tracker.
- **Como ler:** Compare com a Figura 8-16: 'Enter live bids' do Leiloeiro agora segue para Auctioneer Capture dedicado, isolando rajadas de licitantes da conexão do leiloeiro.
- **Insight:** Características arquiteturais remoldam designs funcionais — e não existe 'um único design verdadeiro', apenas o conjunto 'menos pior' de trade-offs.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-8-17.svg

```text
  Bidder     --> [Bid Capture]        --+--> [Bid Streamer]
  Auctioneer --> [Auctioneer Capture] --+--> [Bid Tracker] (unifies both)
```
