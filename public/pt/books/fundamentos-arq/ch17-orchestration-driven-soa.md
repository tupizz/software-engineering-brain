# FSA2 Capítulo 17: Arquitetura Orientada a Serviços Guiada por Orquestração

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 521–544 (PDF 521–544)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch17-orchestration-driven-soa
- **Verificação:** 10/10 (2027-01-01) · Ledger 25/25 extracted

> **Resumo direto:** A SOA guiada por orquestração surgiu no fim dos anos 1990 quando licenças de sistemas operacionais e bancos comerciais eram caríssimas e fusões multiplicavam entidades duplicadas — levando arquitetos a buscar reutilização corporativa via particionamento técnico extremo (serviços de Negócio, Corporativos, de Aplicação e de Infraestrutura) mediados por um Enterprise Service Bus (motor de orquestração + hub de integração). Seu colapso histórico ensina uma lição permanente da Primeira Lei da Arquitetura de Software: reutilização é implementada por acoplamento, entidades canônicas geram efeitos cascata paralisantes e um barramento central reduz um sistema distribuído a um único quantum efetivo — embora seus blocos de integração ESB sigam estrategicamente úteis quando protegidos contra SOA Acidental por funções de aptidão.

## §17.1 · Forças Históricas, Taxonomia Rígida de Serviços, Orquestração por ESB e Fluxo de Mensagens (pp. 521–530)

> **Ideia simples:** No fim dos anos 1990, licenças caras de sistemas operacionais e bancos comerciais fizeram 'reutilizar tudo' parecer irresistível. A SOA guiada por orquestração impõe uma taxonomia técnica rígida em 4 camadas — Serviços de Negócio sem código no topo, Serviços Corporativos granulares reutilizáveis, Serviços de Aplicação pontuais e Serviços de Infraestrutura compartilhados — todos roteados em CADA salto por um Enterprise Service Bus central (Motor de Orquestração + Hub de Integração) que inevitavelmente vira um gargalo técnico e político.

Estilos arquiteturais fazem sentido no ecossistema histórico que os originou e perdem relevância quando forças externas mudam — como movimentos artísticos (p. 521). A **SOA guiada por orquestração** surgiu no **fim dos anos 1990**, quando empresas cresciam por fusões sob computação comercial cara e escassa: antes do Linux/open-source confiável, sistemas operacionais eram licenciados por máquina e bancos comerciais tinham **esquemas de licenciamento bizantinos** (gerando atritos entre servidores de aplicação com connection pooling e fornecedores de banco). Somado à frustração com entidades duplicadas após fusões, arquitetos adotaram **reutilização máxima** e **particionamento técnico extremo** (pp. 524–525). Como destaca o quadro *Por Que Tantos Nomes de Serviços?* (p. 525), a palavra *serviço* sofreu **difusão semântica** entre três estilos distintos neste livro — SOA (Cap. 17), Baseada em Serviços (Cap. 14) e Microsserviços (Cap. 18) — exigindo sempre análise de contexto.

A topologia (**Figura 17-1**, pp. 521–523) impõe uma **taxonomia rigorosa de serviços** com responsabilidades técnicas distintas: (1) **Serviços de Negócio (Business Services)** (pp. 525–526): portas de entrada definidas por analistas/negócio **sem código** — apenas entradas, saídas e esquemas. O teste decisivo era **'Estamos no negócio de...?'**: `ExecuteTrade` e `PlaceOrder` passam, enquanto `CreateCustomer` falha (a empresa não está no negócio de criar clientes, ainda que precise fazê-lo para operar). (2) **Serviços Corporativos (Enterprise Services)** (pp. 526–527): implementações compartilhadas de granularidade fina para comportamentos atômicos (`CreateCustomer`, `CalculateQuote`) e entidades transacionais (`Customer`, `Order`, `LineItem`), concebidas como blocos reutilizáveis — ideal ilusório porque mercados e tecnologia em constante mutação impedem estabilidade de décadas em software.

(3) **Serviços de Aplicação (Application Services)** (p. 527): serviços pontuais de implementação única (como geolocalização para uma única aplicação) pertencentes a uma única equipe. (4) **Serviços de Infraestrutura (Infrastructure Services)** (pp. 527–528): preocupações operacionais concretas — monitoramento, logging, autenticação, autorização — mantidas por equipe compartilhada de infraestrutura/operações. (5) **Motor de Orquestração e Barramento / ESB** (pp. 528–529): o coração do estilo, unindo **motor de orquestração** (fluxos, coordenação transacional, transformação de mensagens) e **hub de integração** (integrando código sob medida, pacotes e legado). Pela **Lei de Conway**, a equipe de arquitetos de integração dona do ESB tende a virar uma **força política e um gargalo burocrático**.

**Fluxo de Mensagens** (**Figura 17-2**, pp. 529–530): *todas* as chamadas — inclusive internas — passam pelo ESB. O serviço de negócio `CreateQuote` chama o ESB -> aciona `CreateCustomer` e `CalcQuote` -> passa novamente pelo ESB -> aciona `AddDriver`, `AddVehicle` e `CheckDMV` -> passa novamente pelo ESB -> chama `WriteAudit`. Na prática, centralizar fronteiras transacionais no ESB em dezenas de fluxos provou-se um desastre.

### Princípio: Avalie Ferramentas e Taxonomias por Trade-Offs e Contexto do Ecossistema — Não por Hype
- **Regra:** Separe o nicho legítimo de uma ferramenta (um ESB como hub de integração entre ERP/mainframe legado e sistemas modernos) de construir toda a arquitetura corporativa em torno de orquestração centralizada e taxonomias técnicas rígidas.
- **Por que vale:** Forçar cada chamada interna por um barramento central e quatro camadas técnicas transforma mudanças simples em coordenação entre várias equipes e converte o time do ESB em gargalo da Lei de Conway.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Explica forças econômicas do fim dos anos 1990 (SOs comerciais por máquina, licenciamento bizantino de bancos, disputas de connection pooling, fusões) motivando reutilização máxima e particionamento técnico extremo (pp. 521, 524–525).
- Quadro 'Por Que Tantos Nomes de Serviços?' aponta difusão semântica do termo 'serviço' entre SOA (Cap. 17), Baseada em Serviços (Cap. 14) e Microsserviços (Cap. 18) (p. 525).
- Define os 5 elementos da taxonomia (Figura 17-1, pp. 523–529): Serviços de Negócio (sem código, teste 'Estamos no negócio de...?': ExecuteTrade/PlaceOrder vs. CreateCustomer), Serviços Corporativos (granulares CreateCustomer/CalculateQuote e Customer/Order/LineItem), Serviços de Aplicação (pontuais como geolocalização), Serviços de Infraestrutura (monitoramento/logging/auth) e ESB (Motor de Orquestração + Hub de Integração; gargalo político da Lei de Conway).
- Traça o fluxo de mensagens pelo ESB (Figura 17-2, pp. 529–530): CreateQuote -> ESB -> CreateCustomer e CalcQuote -> ESB -> AddDriver, AddVehicle, CheckDMV -> ESB -> WriteAudit.

**Inferência:**
- O teste 'Estamos no negócio de...?' continua muito útil hoje para diferenciar capacidades centrais de domínio (que merecem engenharia própria) de subdomínios de suporte/genéricos.
- Plataformas modernas de iPaaS/orquestração (MuleSoft, Camel, Camunda) recriam exatamente o mesmo gargalo da Lei de Conway se a empresa obrigar toda chamada interna de microsserviços a passar por um único hub central.

*A comparação de fronteira estratégica de ESB abaixo é um exemplo criado diferenciando integração legada legítima de SOA completa.*

### Exemplo Prático (Criado): Limitando um ESB à Integração Legada vs. Deixá-lo Engolir Chamadas Internas
- **Cenário:** Uma seguradora de 40 anos precisa conectar um mainframe COBOL e SAP ERP a três serviços modernos de domínio (`PolicyQuotes`, `Claims`, `Billing`).
- **Implementação:** Restrinja o ESB estritamente à tradução de protocolo/formato na fronteira legada em vez de rotear chamadas internas modernas por ele.

```text
ANTI-PATTERN (Full Orchestration-Driven SOA, Fig. 17-2):
  PolicyQuotes -> [ESB] -> Claims -> [ESB] -> Billing -> [ESB] -> Audit -> [ESB] -> Mainframe
  (Every internal call pays ESB latency, schema coupling & integration-team ticket queue!)

STRATEGIC INTEGRATION (Modern Lesson from Ch. 17):
  Modern Domain Services: PolicyQuotes <-> Claims <-> Billing (direct domain contracts/events)
  Legacy Edge ONLY: [Integration Hub / ESB] <-> SAP ERP & COBOL Mainframe (protocol + ETL adapter)
```

- **Resultado:** Equipes de produto iteram com autonomia sem esperar filas de comitê do ESB, enquanto o hub de integração isola a tradução complexa de mainframe e ERP.

### Como Aplicar
1. Clarifique toda menção a 'serviço' em revisões arquiteturais para eliminar difusão semântica (entidade SOA vs. serviço de domínio Baseado em Serviços vs. Microsserviço).
2. Nunca projete sistemas greenfield completos usando SOA guiada por orquestração em 4 camadas.
3. Ao integrar ERPs legados, mainframes e pacotes heterogêneos, restrinja ESBs/hubs de integração à mediação de protocolos/contratos na borda.
4. Impeça que equipes de integração centralizem fluxos centrais de domínio entre serviços modernos internos.
- **Onde usar:** Avaliação de hubs legados de integração corporativa, leitura de sistemas SOA históricos e prevenção da recriação acidental de arquiteturas centradas em ESB.
- **Quando NÃO usar:** Desenvolvimento de produtos novos ou domínios ágeis que exigem implantação independente, testabilidade e evolução rápida.
- **Verificação:** Chamadas internas entre dois serviços de domínio modernos passam completamente fora do hub de integração/ESB?

### Trade-Offs e Erros Comuns
- **Mediação centralizada via ESB em cada salto vs. comunicação localizada por domínio** A mediação central via ESB abstrai bem protocolos legados heterogêneos, mas destrói agilidade, cria um ponto único de acoplamento/quantum e gera gargalos burocráticos na equipe de integração.
- [Erro comum] Roteamento de chamadas internas entre serviços modernos por um ESB central como na Figura 17-2.
- [Erro comum] Tratar o termo 'serviço' como unívoco entre SOA, Baseada em Serviços e Microsserviços.
- [Erro comum] Acreditar que Serviços Corporativos granulares permanecerão congelados como tijolos físicos por décadas.

### Links
- [exemplifies] **architecture-styles-foundations/sec-9-2-top-level-partitioning**: A SOA guiada por orquestração representa o extremo histórico do particionamento técnico e do atrito organizacional da Lei de Conway do Capítulo 9.
- [contrasts-with] **microservices-architecture/sec-18-1-topology-bounded-context-and-granularity**: O estilo de Microsserviços do Capítulo 18 emergiu diretamente como reação particionada por domínio e 'sem compartilhamento' contra o reuso canônico e acoplamento por ESB da SOA.

- **Termos de busca:** orchestration-driven SOA service-oriented architecture late 1990s Byzantine database licensing semantic diffusion service names business services are we in the business of enterprise services application services infrastructure services ESB orchestration engine integration hub CreateQuote CreateCustomer CalcQuote AddDriver AddVehicle CheckDMV WriteAudit SOA orientada por orquestração taxonomia ESB difusão semântica

---

## §17.2 · Reutilização vs. Acoplamento, Transações Declarativas, SOA Acidental e Governança Estratégica de ESB (pp. 530–538)

> **Ideia simples:** Reutilização corporativa agressiva sai pela culatra porque reutilização É acoplamento: consolidar `Customer` entre seis divisões de seguros obriga o Seguro de Invalidez a carregar dados de CNH do Seguro Automóvel e transforma cada edição em efeito cascata (além de pulverizar conceitos de domínio como `CatalogCheckout` em dezenas de serviços). Paralelamente, transações distribuídas declarativas em XML (`EntityBeans`) fracassaram por vazamentos de abstração. Ao usar um ESB hoje para integração híbrida nuvem/legado, previna o antipadrão SOA Acidental com funções de aptidão automatizadas.

**Reutilização... e Acoplamento** (**Figuras 17-3 e 17-4**, pp. 530–533): Equipes SOA caçavam reutilização agressivamente. Ao ver `Customer` nas **seis divisões de uma seguradora** — *Automóvel e Residencial, Vida, Comercial, Invalidez, Sinistros/Danos e Viagem* (**Figura 17-3**, p. 531) —, o arquiteto extrai um único serviço **canônico `Customer`** (**Figura 17-4**, p. 532). Dois efeitos devastadores surgem: (1) **reutilização se implementa via acoplamento** — cada mudança em `Customer` reverbera nas seis divisões, exigindo deploys coordenados e testes holísticos; (2) **inchaço de esquema entre domínios sem relação** — o seguro automóvel exige carteira de motorista (atributo da pessoa), forçando a equipe de seguro de invalidez a carregar complexidade irrelevante. A aversão do DDD à reutilização holística nasceu dessa dor. Pior: o particionamento técnico extremo **reduz conceitos de domínio a pó** — adicionar uma linha de endereço a `CatalogCheckout` pode exigir alterar dezenas de serviços em várias camadas e um banco único (ou clonar serviços quase idênticos quando a granularidade transacional não bate).

**Topologias de Dados e Transações Declarativas** (pp. 534–535): Apesar de distribuída, a SOA usava **um ou poucos bancos relacionais** — arquitetos tratavam dados como 'país estrangeiro', mero ponto de integração. O quadro *Você Está Falando Sério? Transações Declarativas?!?* (p. 535) lembra que servidores de aplicação permitiam configurar escopo transacional por entidade em **XML** verboso sobre **`EntityBeans`** (JavaBeans especializados). Isso fracassou por **duas razões**: (1) desenvolvedores não sabiam o comportamento transacional em execução, gerando cópias quase idênticas de entidades diferindo apenas no escopo transacional; e (2) **abstrações com vazamentos** — modos de falha distribuídos escapavam dos barramentos e deixavam emaranhados de inconsistência para humanos resolverem manualmente.

**Nuvem e Riscos Comuns (SOA Acidental)** (pp. 535–536): A SOA original antecede a nuvem em décadas, mas hoje serve bem como arquitetura de integração entre serviços em nuvem e sistemas on-premises. Projetos plurianuais originais sofreram custo extremo, atrasos e manutenção sofrível (muitos foram rebatizados como integrações alinhadas ao DDD). O maior risco moderno ao usar um ESB é o **antipadrão SOA Acidental**: deixar o ESB encapsular gradualmente toda a arquitetura — evitado mantendo fronteiras estritas de encapsulamento e transação.

**Governança e Funções de Aptidão Estratégicas** (pp. 536–538): Na era SOA não havia governança automatizada — apenas reuniões pesadas, revisões manuais e mocks frágeis de barramento. Hoje, ao usar um ESB estrategicamente entre um **ERP** legado, uma ferramenta de **Vendas (Sales)** e microsserviços modernos de **Contabilidade (`Accounting`)** (onde só é permitido ler de ERP/Sales e gravar em `Accounting`), arquitetos escrevem **funções de aptidão automatizadas lendo logs** (pseudocódigo, pp. 537–538): varrer as últimas 24 h de `ERP-logs` e `Sales-logs` e disparar violação (`"Invalid communication between integration points"`) se qualquer entrada tiver `operation == 'update'` com `target != 'accounting'` — bloqueando vazamentos de dados/contextos delimitados.

### Princípio: Lembre-se de Que Reutilização Gera Acoplamento — e Proteja ESBs Estratégicos Contra SOA Acidental
- **Regra:** Prefira modelos localizados por contexto delimitado a serviços canônicos corporativos, nunca abstraia transações distribuídas em configuração XML opaca e imponha regras direcionais de comunicação em qualquer ESB via funções de aptidão automatizadas.
- **Por que vale:** Reuso canônico acopla divisões sem relação a um único esquema frágil, abstrações transacionais com vazamentos falham em quedas parciais e ESBs sem barreiras invadem inevitavelmente a lógica central da aplicação.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Ilustra a extração canônica de Customer entre 6 divisões de seguros (Automóvel/Residencial, Vida, Comercial, Invalidez, Sinistros, Viagem; Figuras 17-3 e 17-4, pp. 531–532), mostrando CNH inchando Invalidez e 'CatalogCheckout reduzido a pó' (p. 533).
- Registra uso de um ou poucos bancos relacionais ('dados como país estrangeiro', p. 534) e o quadro sobre Transações Declarativas em XML com EntityBeans falhando por ambiguidade/clonagem e vazamento de abstrações (p. 535).
- Nomeia o antipadrão SOA Acidental (p. 536) e fornece o pseudocódigo da função de aptidão varrendo ERP-logs e Sales-logs de 24 h para impedir atualizações fora de Accounting (pp. 537–538).

**Inferência:**
- A função de aptidão por auditoria de logs de 24 h é um padrão clássico de governança detetive: mesmo quando sistemas legados (ERP/Vendas) não aceitam testes ArchUnit em compilação, analisar logs do hub garante fronteiras automaticamente.
- Equipes modernas repetem o erro do `Customer` canônico quando criam supergrafos GraphQL ou esquemas Protobuf corporativos únicos sem disciplina de contexto delimitado.

*A implementação JavaScript executável da função de aptidão ERP/Sales -> Accounting abaixo é um exemplo criado traduzindo o pseudocódigo das pp. 537–538.*

### Exemplo Prático (Criado): Função de Aptidão Automatizada de Fronteira de ESB Contra SOA Acidental
- **Cenário:** Um ESB integra sistemas legados `ERP` e `Sales` com microsserviços modernos de `Accounting`; apenas leituras são permitidas em ERP/Sales e gravações devem ir exclusivamente para `Accounting`.
- **Implementação:** Traduza o pseudocódigo das pp. 537–538 em um script diário de auditoria sobre os logs do ESB.

```text
function checkEsbBoundaries(erpLogs24h, salesLogs24h) {
  const violations = [];
  for (const [source, logs] of [['ERP', erpLogs24h], ['Sales', salesLogs24h]]) {
    for (const entry of logs) {
      if (entry.operation === 'update' && entry.target !== 'accounting') {
        violations.push(
          `Invalid communication between integration points: ${source} -> update -> ${entry.target}`
        );
      }
    }
  }
  if (violations.length > 0) throw new Error(violations.join('\n'));
  return 'PASS: ESB confined to approved read(ERP/Sales) -> write(Accounting) contract';
}
```

- **Resultado:** Qualquer atalho não autorizado (ex.: Sales atualizando ERP via ESB) dispara uma violação automatizada em até 24 h, barrando a evolução para SOA Acidental.

### Como Aplicar
1. Rejeite modelos canônicos corporativos (`Customer`, `Order`) abrangendo divisões sem relação; dê a cada contexto delimitado sua própria projeção enxuta.
2. Mantenha limites transacionais explícitos dentro de serviços únicos em vez de ocultos em XML ou configuração de barramento.
3. Ao operar um ESB para integração legada, documente explicitamente as direções permitidas de leitura/escrita.
4. Implemente uma função de aptidão auditando logs diários do ESB para barrar mutações cruzadas não autorizadas.
- **Onde usar:** Ambientes de integração legada combinando ESBs, ERPs, mainframes e microsserviços modernos em modernização gradual.
- **Quando NÃO usar:** Nunca introduza um ESB apenas para comunicação interna entre microsserviços novos — use contratos diretos ou brokers leves.
- **Verificação:** Existe uma função de aptidão automatizada verificando que seu ESB/hub de integração não cria rotas de escrita não autorizadas nem vaza esquemas entre contextos?

### Trade-Offs e Erros Comuns
- **Reutilização canônica corporativa vs. duplicação localizada por contexto delimitado** Reuso canônico elimina duplicação de `Customer` no papel, mas acopla toda divisão a um esquema inchado e deploys sincronizados; duplicação por contexto delimitado aceita mapeamento leve para preservar autonomia.
- [Erro comum] SOA Acidental: deixar um ESB de integração absorver gradualmente orquestração de aplicação e fluxos de negócio centrais.
- [Erro comum] Inchaço de Entidade Canônica Corporativa: forçar Seguro de Invalidez a depender de dados de CNH do Seguro Automóvel.
- [Erro comum] Transações Distribuídas Declarativas em XML (`EntityBeans`): esconder modos de falha complexos sob abstrações com vazamentos.

### Links
- [motivates] **scope-of-architecture-characteristics/sec-7-1-architecture-quantum-and-coupling**: O acoplamento doloroso do Customer canônico na SOA (Figuras 17-3 e 17-4) explica diretamente por que o Capítulo 7 e o DDD defendem Contextos Delimitados opacos em vez de reuso holístico.

- **Termos de busca:** reuse coupling canonical customer six insurance divisions Auto Homeowners Life Commercial Disability Casualty Travel driver license CatalogCheckout reduced to dust EntityBeans declarative XML transactions leaky abstraction Accidental SOA ERP Sales Accounting fitness function logs reutilização acoplamento canônico transações declarativas SOA acidental

---

## §17.3 · Antipadrões de Topologia de Equipe, Avaliações do Estilo (2ª ed.) e Indireção na Integração Moderna (pp. 538–544)

> **Ideia simples:** Os silos rígidos por camada da SOA tornaram-se o próprio antipadrão de comunicação que motivou as Topologias de Equipe modernas: equipes falavam via sistemas corporativos de chamados e contratos em vez de conversar. O estilo acumula as desvantagens de monólitos e sistemas distribuídos — custo $$$$, Simplicidade 1★ e 1★ em TODAS as quatro características de Engenharia (Manutenibilidade, Testabilidade, Implantabilidade, Evolubilidade) — comportando-se efetivamente como um único quantum pelo banco compartilhado e pelo motor central de orquestração. Seu legado útil sobrevive em hubs estratégicos de integração (Figura 17-6) abstraindo mainframes, pacotes e código sob medida por camadas de indireção de ESB e APIs.

**Considerações sobre Topologia de Equipe** (p. 538): Topologias de Equipe não existiam no auge da SOA; na verdade, sua taxonomia rígida serviu como o **antipadrão de comunicação** que inspirou os princípios modernos de Topologias de Equipe. A separação extrema de responsabilidades impôs separação extrema de pessoas: quem criava Serviços de Negócio raramente conversava com quem criava Serviços Corporativos — comunicando-se por contratos técnicos e **ferramentas corporativas de chamados (tickets)**, tornando a entrega de funcionalidades lentíssima.

**Avaliações da 2ª Edição e o 'Pior dos Dois Mundos' Quântico** (**Figura 17-5**, pp. 538–541): A SOA é talvez a arquitetura de uso geral mais tecnicamente particionada já tentada (e catalisadora dos Microsserviços). **Avaliações exatas da 2ª ed. (Figura 17-5, p. 540)**: **Custo geral = `$$$$`**, **Tipo de particionamento = `Técnico`**, **Número de quanta = `1 a muitos`** *(nuance crucial explicitada na p. 539: embora a tabela da Figura 17-5 imprima `1 to many`, os autores explicam na prosa que a SOA efetivamente possui **um único quantum** apesar de distribuída por **duas razões**: (1) um ou poucos bancos compartilhados acoplando preocupações e (2) principalmente o **motor central de orquestração**, que atua como ponto gigante de acoplamento impedindo qualquer parte de ter características independentes do mediador — reunindo as desvantagens de monólitos E sistemas distribuídos!)*; **Simplicidade = `1★`**, **Modularidade = `4★`**, **Manutenibilidade = `1★`**, **Testabilidade = `1★`**, **Implantabilidade = `1★`**, **Evolubilidade = `1★`**, **Responsividade = `2★`**, **Escalabilidade = `4★`**, **Elasticidade = `3★`** e **Tolerância a falhas = `3★`**. Metas ágeis modernas (implantabilidade, testabilidade, manutenibilidade, evolubilidade) fracassam com 1★; fornecedores investiram pesado em escalabilidade (como replicação de sessão em servidores de aplicação), mas o desempenho sofreu porque cada requisição cruza grande parte da arquitetura.

**Exemplos e Casos de Uso Modernos** (pp. 541–544): Grandes empresas do fim dos anos 1990 e início dos anos 2000 migraram gradualmente para estilos ágeis por domínio (como Microsserviços) porque, num 'dia de sorte', uma mudança tocava só Serviços Corporativos, mas num **'dia ruim'** (mudança não prevista) exigia alterações fortemente acopladas em **quatro ou cinco camadas**, fazendo arquitetos SOA temerem a palavra *mudança*. Ainda assim, os blocos da SOA seguem úteis em **arquiteturas de integração** (**Figura 17-6**, pp. 543–544): camadas de indireção de ESB e APIs permitem que requisições de clientes acessem Serviços de Negócio (`BS`) -> ESB -> camada de API / Serviços Corporativos (`ES`) -> ESB -> camadas de API à frente de componentes sob medida, pacotes ou **Mainframes** legados — dando flexibilidade de implementação sem quebrar clientes. Arquitetos devem aprender do passado: preservar o que ainda faz sentido e internalizar o que falhou e por quê.

### Princípio: Evite Combinar Acoplamento Monolítico com Sobrecarga Distribuída
- **Regra:** Antes de distribuir um sistema, verifique se está realmente ganhando quanta arquiteturais independentes — nunca pague latência distribuída, custo $$$$ e 1★ em engenharia para colapsar de volta em um único quantum via orquestrador central e banco compartilhado.
- **Por que vale:** Uma arquitetura distribuída de quantum único entrega o pior dos dois mundos: todas as 11 falácias distribuídas sem a implantabilidade, testabilidade ou evolubilidade independentes de serviços em contextos delimitados.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Identifica a separação rígida por camadas e comunicação por chamados da SOA como o antipadrão que motivou as Topologias de Equipe (p. 538).
- Apresenta a Figura 17-5 (p. 540) com avaliações exatas da 2ª ed. ($$$$, Técnico, 1 to many na tabela; 4★ Modularidade e Escalabilidade; 3★ Elasticidade e Tolerância a falhas; 2★ Responsividade; 1★ Simplicidade, Manutenibilidade, Testabilidade, Implantabilidade e Evolubilidade) e explica na p. 539 por que a SOA efetivamente tem 1 quantum (banco compartilhado + motor central de orquestração) somando desvantagens monolíticas e distribuídas.
- Contrasta mudanças em 'dia de sorte' (1 camada) vs. 'dia ruim' (4–5 camadas acopladas) (p. 541) e mostra a Figura 17-6 (pp. 543–544) ilustrando indireção de ESB + APIs sobre componentes sob medida, pacotes e Mainframe.

**Inferência:**
- Qualquer empresa cujos 'microsserviços' passam por um único motor central de fluxo dividindo o mesmo banco recriou silenciosamente a armadilha distribuída de 1 quantum da Figura 17-5.
- A indireção da Figura 17-6 é essencialmente a base da Camada Anticorrupção / Strangler Fig ao migrar sistemas fora de um mainframe legado.

*O esboço de integração Strangler Fig com mainframe abaixo é um exemplo criado aplicando seletivamente a lição de indireção da Figura 17-6.*

### Exemplo Prático (Criado): Substituindo um Razão em Mainframe Incrementalmente Atrás de uma Camada de Indireção
- **Cenário:** Um banco precisa aposentar um razão COBOL em 18 meses sem quebrar 12 canais chamando `GetAccountBalance` e `PostEntry`.
- **Implementação:** Coloque uma camada fina de indireção API/integração (Figura 17-6) estritamente na borda do razão legado — migrando leituras primeiro para o novo serviço enquanto desliga chamadas ao mainframe.

```text
12 Client Channels --> [Stable Ledger API Indirection Layer]
                           |-- (Phase 1: 100%) --> [COBOL Mainframe Adapter]
                           |-- (Phase 2: shadow) -> [New Cloud Ledger Service] (compare diffs)
                           +-- (Phase 3: 100%) --> [New Cloud Ledger Service] (retire ESB/mainframe)

// Guardrail: Once migration completes, retire the indirection hub so it never becomes Accidental SOA.
```

- **Resultado:** Todos os 12 canais ficam intactos nos 18 meses de retirada do mainframe, e aposentar o hub ao final preserva 4★–5★ nas características de engenharia.

### Como Aplicar
1. Audite repasses entre equipes: se uma mudança comum de domínio exige chamados entre 4–5 equipes técnicas especializadas, você tem um antipadrão organizacional estilo SOA.
2. Compare a Figura 17-5 com estilos modernos sempre que alguém propuser um 'barramento corporativo canônico'.
3. Use indireção ESB/API (Figura 17-6) exclusivamente para desacoplar clientes de mainframes legados ou ERPs empacotados, com plano claro de contenção.
- **Onde usar:** Estratégia de modernização corporativa, integração de mainframes legados e consolidação pós-fusão.
- **Quando NÃO usar:** Construção de novas aplicações onde Agilidade, Manutenibilidade, Testabilidade, Implantabilidade e Evolubilidade são essenciais.
- **Verificação:** Quantas camadas técnicas e equipes separadas precisam coordenar uma mudança de domínio em um 'dia ruim' na sua arquitetura atual?

### Trade-Offs e Erros Comuns
- **Indireção multicamada de ESB/API para flexibilidade de implementação vs. velocidade de engenharia** Indireção protege chamadores ao trocar mainframes ou pacotes por baixo, mas cada camada extra soma latência, custo operacional ($$$$) e atrito de mudança coordenada (1★ em Manutenibilidade/Testabilidade/Implantabilidade/Evolubilidade).
- [Erro comum] Arquitetura movida a tickets: separar equipes de Negócio, Corporativas, de Aplicação e Infraestrutura comunicando-se apenas por chamados.
- [Erro comum] Pior dos dois mundos (distribuído de quantum único): pagar latência distribuída acoplando tudo em um orquestrador central e banco compartilhado.

### Links
- [contrasts-with] **architecture-styles-foundations/sec-9-4-team-topologies**: O Capítulo 17 explica que as equipes isoladas por camada da SOA foram exatamente o antipadrão de comunicação que motivou as Topologias de Equipe do Capítulo 9.

- **Termos de busca:** SOA team topologies communication antipattern ticketing tools Figure 17-5 star ratings $$$$ 1 star simplicity maintainability testability deployability evolvability 4 stars modularity scalability single quantum orchestration engine lucky day bad day 4 5 layers Figure 17-6 indirection mainframe API layer antipadrão comunicação avaliações SOA mainframe indireção

---

## Todas as 6 Figuras Inspecionadas (Redesenhos Originais)

### Figure 17-1 (p. 523, PDF 523) — Topologia da Arquitetura Orientada a Serviços Guiada por Orquestração
- **O que mostra:** Taxonomia técnica rigorosa em 4 camadas mediada por um Enterprise Service Bus central: Serviços de negócio (BS) no topo <-> ESB (Motor de orquestração + Hub de integração) <-> Serviços corporativos (ES) <-> Serviços de aplicação (AS) e Serviços de infraestrutura (IS) na base.
- **Como ler:** Observe como cada camada é particionada por papel técnico e como o ESB central posiciona-se exatamente entre Serviços de Negócio e Serviços Corporativos.
- **Insight:** Particionamento técnico extremo somado à orquestração central via ESB transforma o barramento em ponto único de acoplamento arquitetural e gargalo organizacional.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-17-1.svg

```text
  [ Business Services: BS | BS | BS | BS | BS ]
                       ^
                       v
  [ Enterprise Service Bus: Orchestration Engine / Integration Hub ]
                       ^
                       v
  [ Enterprise Services: ES | ES | ES | ES | ES ]
               ^                       ^
               v                       v
  [ App Services: AS | AS ]   [ Infra Services: IS | IS ]
```

### Figure 17-2 (p. 529, PDF 529) — Fluxo de Mensagens na Arquitetura Orientada a Serviços
- **O que mostra:** Um fluxo de cotação passando pelo Enterprise Service Bus em cada salto: CreateQuote -> ESB -> (CreateCustomer e CalcQuote) -> ESB -> (AddDriver, AddVehicle, CheckDMV) -> ESB -> WriteAudit.
- **Como ler:** Siga de cima para baixo contando as três travessias separadas pelo ESB exigidas até para chamadas internas.
- **Insight:** Roteamento de cada salto interno pelo ESB adiciona latência, centraliza complexidade de fluxo e acopla todo o processo ao barramento.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-17-2.svg

```text
  [CreateQuote] -> [ESB] -> [CreateCustomer | CalcQuote] -> [ESB] -> [AddDriver | AddVehicle | CheckDMV] -> [ESB] -> [WriteAudit]
```

### Figure 17-3 (p. 531, PDF 531) — Procurando Oportunidades de Reutilização na SOA (Seis Divisões de Seguros)
- **O que mostra:** Seis divisões independentes de uma seguradora — Automóvel e Residencial, Vida, Comercial, Invalidez, Sinistros e Viagem — cada uma com sua noção local de Customer.
- **Como ler:** Observe este cenário 'antes' ao lado da Figura 17-4: seis divisões desacopladas prestes a serem acopladas pela reutilização canônica.
- **Insight:** Ver o mesmo substantivo ('Customer') em várias divisões parece duplicação desperdiçada, tentando arquitetos a uma consolidação corporativa nociva.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-17-3.svg

```text
  [Auto & Homeowners]   [Life Insurance]
  [Commercial Ins.  ]   [Disability Ins.]   (Each owns its own Customer)
  [Casualty Ins.    ]   [Travel Insurance]
```

### Figure 17-4 (p. 532, PDF 532) — Construindo Representações Canônicas na Arquitetura Orientada a Serviços
- **O que mostra:** Todas as seis divisões de seguros da Figura 17-3 conectadas por setas convergindo para um único serviço central canônico Customer.
- **Como ler:** Conte as seis setas de dependência convergindo para Customer — cada seta é um vetor de impacto sempre que Customer muda.
- **Insight:** Reutilização se implementa via acoplamento: a CNH do Seguro Automóvel incha o modelo do Seguro de Invalidez e torna cada mudança incremental arriscada nas seis divisões.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-17-4.svg

```text
  [Auto/Home] --+             +-- [Life]
  [Commercial] -+-> [Customer] <-+ [Disability]
  [Casualty]  --+             +-- [Travel]   (Max reuse = Max coupling!)
```

### Figure 17-5 (p. 540, PDF 540) — Classificações das Características da SOA Guiada por Orquestração (2ª Edição)
- **O que mostra:** Cartão da 2ª edição: Custo $$$$, particionamento Técnico, 1 a muitos quanta na tabela (prosa p. 539 explica 1 quantum efetivo por banco compartilhado + orquestrador central); 4★ Modularidade e Escalabilidade; 3★ Elasticidade e Tolerância a falhas; 2★ Responsividade; 1★ Simplicidade, Manutenibilidade, Testabilidade, Implantabilidade e Evolubilidade.
- **Como ler:** Observe o bloco de Engenharia — quatro notas 1★ seguidas somadas a custo $$$$ e Simplicidade 1★ resumem por que empresas ágeis abandonaram SOA completa.
- **Insight:** A SOA guiada por orquestração demonstra o limite prático do particionamento técnico extremo e da orquestração central: custo $$$$ com 1★ em todas as metas modernas de engenharia.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-17-5.svg

```text
  Cost: $$$$ | Part: Technical | Quanta: 1 to many (prose p.539: effectively 1)
  4★: Modularity, Scalability | 3★: Elasticity, FaultTol | 2★: Responsiveness | 1★: Simplicity, Maint, Test, Deploy, Evolv
```

### Figure 17-6 (p. 544, PDF 544) — Camadas de Abstração Permitindo Flexibilidade de Implementação em Integração
- **O que mostra:** Requisições de clientes e Serviços de Negócio (BS) passando por ESB -> camada de API e Serviços Corporativos (ES) -> ESB -> duas camadas de API traseiras abstraindo componentes de serviço (com Models) e um Mainframe legado.
- **Como ler:** Observe como as camadas de API laranja desacoplam clientes de saber se a implementação está em código sob medida, pacote ou mainframe legado.
- **Insight:** Embora a SOA completa esteja obsoleta para projetos novos, sua indireção via ESB + API segue útil como arquitetura de integração sobre sistemas legados heterogêneos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-17-6.svg

```text
  [Client/BS] -> [ESB] -> [API/ES] -> [ESB] -> [API: Custom/Packaged Services] + [API: Mainframe]
```
