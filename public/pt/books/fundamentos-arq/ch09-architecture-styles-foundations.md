# FSA2 Capítulo 9: Fundamentos dos Estilos Arquiteturais

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 217–250 (PDF 217–250)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch09-architecture-styles-foundations
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 0/0 extracted

> **Resumo direto:** Um estilo arquitetural nomeia um conjunto recorrente de cinco dimensões estruturais — topologia de componentes, arquitetura física, implantação, estilo de comunicação e topologia de dados — que emerge organicamente de ecossistemas em evolução. Antes de escolher qualquer estilo da Parte II, arquitetos precisam dominar quatro eixos fundamentais: padrões históricos (evitando a Grande Bola de Lama), particionamento de nível superior (técnico vs. domínio, moldado pela Lei de Conway e demonstrado em Silicon Sandwiches), a divisão monólito vs. distribuído regida por 11 Falácias da Computação Distribuída (as 8 de Deutsch mais versionamento, atualizações compensatórias e observabilidade) e as quatro Topologias de Equipe de Skelton e Pais.

## §9.1 · Estilos Arquiteturais vs. Padrões e Padrões Históricos Fundamentais (pp. 217–225)

> **Ideia simples:** Enquanto um padrão de projeto resolve um problema contextual localizado, um estilo arquitetural captura cinco dimensões holísticas — topologia de componentes, arquitetura física, cadência de implantação, comunicação e topologia de dados — que emergem organicamente do ecossistema. Conhecer padrões fundamentais (Unitária, variantes Cliente/Servidor de dois níveis e Três Níveis) protege tanto da degradação para uma Grande Bola de Lama quanto de engessar modismos passageiros permanentemente em linguagens ou plataformas (como a serialização do Java).

A Seção 9.1 define um **estilo arquitetural** por **cinco dimensões interligadas** (pp. 217–219): (1) **Topologia de componentes** (camadas técnicas vs. módulos de domínio); (2) **Arquitetura física** (monólito vs. distribuída); (3) **Implantação** (unidade única + banco relacional vs. entregas independentes automatizadas); (4) **Estilo de comunicação** (chamadas em memória vs. rede REST/mensageria); e (5) **Topologia de dados** (banco único vs. dados particionados). Nomear um estilo fornece vocabulário conciso carregando suas '-ilidades' padrão, boas e ruins. Como lembra o quadro *De Onde Vêm os Estilos Arquiteturais?* (p. 219), nenhuma cúpula em torre de marfim decreta estilos; eles emergem do ecossistema (ex.: DevOps + Linux confiável + DDD geraram **microsserviços** — um *rótulo* reagindo a serviços gigantes orquestrados, **não um mandamento para fazer serviços minúsculos**).

A Seção 9.2 revisa os **padrões fundamentais** (pp. 219–225). Primeiro vem o antipadrão da ausência de arquitetura: a **Grande Bola de Lama (Big Ball of Mud)**, batizada por **Brian Foote e Joseph Yoder (PLoP, 1997)** — uma selva de código espaguete remendado onde tudo se acopla a tudo e qualquer mudança gera efeitos colaterais imprevisíveis. Hoje em dia, uma Grande Bola de Lama frequentemente nasce como uma **aplicação simples de scripting** sem estrutura interna real cujos **manipuladores de eventos (event handlers) chamam diretamente o banco de dados**, tornando-se cada vez mais pesada e difícil de alterar à medida que cresce (pp. 220–221). A **Figura 9-1** (pp. 221–222) exibe uma aplicação Java real visualizada pelo antigo plug-in **XRay** do Eclipse: cada ponto no perímetro representa uma classe, cada linha representa acoplamento entre classes e **linhas mais espessas/fortes indicam acoplamento mais forte** — causada pela **falta de governança estrutural**.

Seguem os blocos históricos: **Arquitetura Unitária** (mainframes iniciais, PCs isolados, sistemas embarcados), **Cliente/Servidor (Dois Níveis)** em três gerações — *Desktop + servidor de banco*, *Navegador + servidor Web* e *Single-Page Apps (SPAs) em JavaScript* — e **Três Níveis** do fim dos anos 1990 (camada de banco, servidor de aplicação Java/.NET e frontend HTML/JS) com CORBA/DCOM. O quadro da p. 225 traz um alerta precioso de longo prazo: o **Java** dos anos 1990 apostou que três camadas durariam para sempre e embutiu **serialização** no núcleo da linguagem — um peso de retrocompatibilidade que frustra designers do Java até hoje. **Favorecer designs simples é uma estratégia de preparação para o futuro.**

### Princípio: Trate Nomes de Estilos como Rótulos de Trade-Offs — Não Dogmas — e Mantenha Abstrações Simples
- **Regra:** Avalie todo estilo nas cinco dimensões estruturais (topologia de componentes, física, implantação, comunicação e dados), governe a estrutura continuamente contra a Grande Bola de Lama e evite engessar modismos topológicos em contratos centrais.
- **Por que vale:** Ecossistemas mudam mais rápido que o ciclo de vida das plataformas (como provou a serialização em Java), enquanto código sem governança colapsa inevitavelmente em Grande Bola de Lama.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Define estilo arquitetural em cinco dimensões (topologia de componentes, arquitetura física, implantação, comunicação e topologia de dados), distinguindo-o de padrões de projeto localizados (pp. 217–219).
- O quadro 'De Onde Vêm os Estilos Arquiteturais?' explica que estilos emergem do ecossistema e esclarece que 'microsserviços' é um rótulo — não um mandamento de criar serviços minúsculos (p. 219).
- Cita Brian Foote e Joseph Yoder (PLoP 1997) sobre Big Ball of Mud, exibindo uma base Java real via Eclipse XRay (Figura 9-1, pp. 220–222), e revisa Unitária, Cliente/Servidor (Desktop+DB, Navegador+Web, SPA) e Três Níveis (CORBA/DCOM) (pp. 222–224).
- O quadro sobre Três Níveis e design de linguagem cita a serialização embutida no Java como alerta de longo prazo a favor de designs simples (p. 225).

**Inferência:**
- Rodar um visualizador de grafo de dependências (`madge`, `depcruise --output-type dot` ou Sonargraph) por trimestre revela se a base está derivando silenciosamente para a teia vermelha da Figura 9-1.
- O alerta da serialização em Java aplica-se diretamente hoje quando equipes embutem anotações proprietárias de malha de serviços ou RPC diretamente nas entidades centrais de domínio.

*O cartão comparativo nas 5 dimensões abaixo é um exemplo criado aplicando as cinco dimensões da Seção 9.1 em um ADR.*

### Exemplo Prático (Criado): Perfilando Dois Estilos Candidatos nas 5 Dimensões Estruturais em um ADR
- **Cenário:** Dois engenheiros discutem 'Monólito em Camadas vs. Microsserviços' com jargões vagos em vez de consequências estruturais concretas.
- **Implementação:** Descreva ambos os estilos explicitamente nas cinco dimensões da Seção 9.1 antes de decidir.

```text
Dimension           | Modular Monolith (Ch. 11)        | Microservices (Ch. 18)
--------------------+----------------------------------+----------------------------------
Component topology  | Domain-partitioned modules       | Domain-bounded autonomous services
Physical arch       | Single deployable (1 quantum)    | Distributed (N quanta)
Deployment          | Single CI pipeline, lockstep DB  | Independent CI/CD per service
Communication       | In-memory calls (nanoseconds)    | Network REST/gRPC/events (ms)
Data topology       | Single relational DB (logical    | Database-per-service (partitioned
                    | schema isolation per module)     | state, eventual consistency)
```

- **Resultado:** O time percebe imediatamente que 6 pessoas ainda não precisam de bancos separados por serviço nem latência de rede — escolhendo um Monólito Modular com fronteiras de domínio limpas.

### Como Aplicar
1. Descreva cada estilo candidato nas 5 dimensões (topologia de componentes, arquitetura física, implantação, comunicação, dados).
2. Audite repositórios existentes trimestralmente com visualizador de grafo de dependências para flagrar deriva rumo à Grande Bola de Lama.
3. Mantenha a lógica de domínio desacoplada de modismos de transporte/framework (honrando a lição da serialização em Java).
4. Rejeite leituras literais de nomes de estilos (ex.: nunca crie serviços minúsculos apenas pelo rótulo 'microsserviços').
- **Onde usar:** ADRs de seleção de estilo arquitetural, nivelamento de vocabulário de engenharia e avaliações de dívida técnica.
- **Quando NÃO usar:** Evite tratar estilos arquiteturais como caixas puras mutuamente exclusivas — sistemas reais frequentemente combinam estilos de forma deliberada quando os trade-offs são claros.
- **Verificação:** Quando alguém propõe um estilo arquitetural em reunião, consegue declarar seus trade-offs concretos nas 5 dimensões — e não apenas repetir o nome da moda?

### Trade-Offs e Erros Comuns
- **Embutir conveniências de transporte/estilo no núcleo vs. manter o núcleo simples** Conveniências embutidas economizam código enquanto o estilo está em alta (como a serialização 3-tier do Java nos anos 1990), mas viram peso permanente de compatibilidade quando o ecossistema evolui.
- [Erro comum] Grande Bola de Lama: crescimento sem governança onde handlers ligam-se direto ao banco e toda classe acopla-se a todas as outras.
- [Erro comum] Microsserviços literalistas: fatiar serviços em 100 linhas por causa da palavra 'micro' em vez de coesão de contexto delimitado.
- [Erro comum] Estilo como dogma: tratar 3 camadas históricas ou estilos distribuídos modernos como padrões eternos.

### Links
- [prevented-by] **measuring-and-governing-architecture-characteristics/sec-6-3-governance-and-fitness-functions**: As funções de aptidão automatizadas do Capítulo 6 evitam diretamente o vácuo de governança que gera a Grande Bola de Lama da Figura 9-1.
- [leads-to] **layered-architecture/sec-10-1-topology-and-physical-variants**: O Capítulo 10 detalha o primeiro estilo concreto da Parte II — Arquitetura em Camadas — nas cinco dimensões estruturais definidas aqui.

- **Termos de busca:** architecture style vs pattern five dimensions component topology physical deployment communication data big ball of mud foote yoder xray unitary client server two-tier three-tier corba dcom java serialization microservices label estilo arquitetural grande bola de lama

---

## §9.2 · Particionamento de Nível Superior (Técnico vs. Domínio), Lei de Conway e Silicon Sandwiches (pp. 225–235)

> **Ideia simples:** Uma das decisões iniciais de maior impacto é o particionamento de nível superior: Particionamento Técnico (camadas horizontais como Apresentação / Regras / Serviço / Persistência, alinhadas ao MVC e times por especialidade) versus Particionamento de Domínio (módulos verticais como Monólito Modular ou Microsserviços, alinhados ao DDD e times multifuncionais pela Manobra Inversa de Conway). Compare ambos em Silicon Sandwiches para pesar mudanças localizadas de fluxo contra código de personalização.

Aplicar a Primeira Lei da Arquitetura à contenção de código leva a uma escolha decisiva: **particionamento de nível superior** (**Figuras 9-2 e 9-3**, pp. 225–228). O **particionamento técnico** (exemplificado pela **Arquitetura em Camadas**, alinhada ao MVC de Freeman & Robson, *Head First Design Patterns*, 2020) organiza o topo por *capacidades técnicas*: `Presentation`, `Business rules`, `Service`, `Persistence`. O **particionamento de domínio** (exemplificado pelo **Monólito Modular de Simon Brown** e **Microsserviços**, inspirados no DDD de Eric Evans) organiza o topo por *fluxos/domínios de negócio*: `CatalogCheckout`, `UpdateInventory`, `ShipToCustomer`, `Reporting`, `Analytics`, `UpdateAccounts` (cada módulo ainda pode ter subcamadas internas).

A dinâmica organizacional amplifica essa escolha (**Quadro: Lei de Conway**, p. 229). **Melvin Conway (fim dos anos 1960)** observou que *organizações que projetam sistemas produzem designs que copiam suas estruturas de comunicação*. Arquitetura em camadas espelha departamentos separados (frontend, backend, DBAs); já a **Manobra Inversa de Conway** — cunhada por **Jonny Leroy da Thoughtworks** — evolui times multifuncionais intencionalmente para promover arquiteturas particionadas por domínio. A **Figura 9-4** (p. 231) sintetiza o efeito prático: no particionamento técnico, o fluxo `CatalogCheckout` espalha-se por todas as quatro camadas, enquanto no particionamento por domínio fica localizado em um único módulo — refletindo como mudanças reais chegam. Embora nenhum seja absolutamente superior, a indústria migrou decididamente para **particionamento de domínio**.

A Seção 9.3.1 compara ambos no **Kata: Silicon Sandwiches** (pp. 231–235). O **design particionado por domínio** (**Figura 9-5**, p. 232) cria módulos de topo (`Purchase`, `Promotion`, `MakeOrder`, `ManageInventory`, `Recipes`, `Deliver`, `Location`) com subcomponentes `Common` e `Local` internos. **Vantagens:** espelha o negócio, facilita equipes multifuncionais, alinha-se a monólito modular/microsserviços, facilita futura migração distribuída; **Desvantagem:** código de personalização aparece em vários lugares. O **design tecnicamente particionado** (**Figura 9-6**, p. 233) eleva `Local` e `Common` a partições de topo envolvendo `Purchase` e `Delivery`. **Vantagens:** separa claramente personalização; **Desvantagens:** maior acoplamento global, duplicação de conceitos de domínio (`Recipes`, `Inventory`, `Promotion`, `Location`) em ambas as partições e dados emaranhados difíceis de separar depois.

### Princípio: Particione o Nível Superior pelo Principal Eixo de Mudança e Alinhe a Estrutura das Equipes
- **Regra:** Prefira particionamento de domínio quando a maioria das mudanças foca em fluxos de negócio e você busca times multifuncionais ou futura extração de serviços; escolha particionamento técnico apenas quando isolamento de camadas técnicas ou silos funcionais rígidos dominarem o contexto.
- **Por que vale:** Organizar pelo eixo dominante de mudança localiza alterações em um único módulo e reduz repasses entre equipes impostos pela Lei de Conway.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Contrasta Particionamento técnico (Arquitetura em camadas, MVC) e Particionamento de domínio (Monólito Modular de Simon Brown, DDD, Microsserviços) nas Figuras 9-2, 9-3 e 9-4 (mostrando CatalogCheckout espalhado pelas camadas vs. concentrado em 1 módulo) (pp. 225–231).
- O quadro 'Lei de Conway' cita Melvin Conway (fim dos anos 1960) e credita a Jonny Leroy (Thoughtworks) a Manobra Inversa de Conway, ligando diretamente às Topologias de Equipe (p. 229).
- Compara os designs Particionado por Domínio (Figura 9-5, p. 232) e Tecnicamente Particionado (Figura 9-6, p. 233) para Silicon Sandwiches com prós e contras explícitos, incluindo dor de acoplamento de dados em migrações futuras (pp. 231–235).

**Inferência:**
- Mesmo em um monólito modular particionado por domínio, cada pasta de domínio (`catalog_checkout/`) pode usar subcamadas internas (`api/`, `domain/`, `repo/`) — combinando coesão vertical de negócio no topo com clareza técnica interna.
- Se a organização mantiver times rígidos de UI, backend e DBA separados, tentar microsserviços particionados por domínio sem a Manobra Inversa de Conway gera alto atrito de coordenação.

*A auditoria de mudanças em commits abaixo é um exemplo criado mostrando como medir se o repositório sofre de edições espalhadas por camadas técnicas.*

### Exemplo Prático (Criado): Diagnosticando Particionamento Técnico vs. Domínio pelo Raio de Impacto de PRs
- **Cenário:** Adicionar uma opção 'embalagem para presente' no Checkout exige alterar 4 diretórios (`controllers/`, `services/`, `domain/`, `repositories/`) e aprovações de 3 times separados.
- **Implementação:** Contraste a árvore de pacotes de topo antes (técnica) vs. depois da reorganização em módulos de domínio com subpacotes internos.

```text
BEFORE (Technical Partitioning — 4 top-level folders touched per feature):
  src/presentation/CheckoutController.ts
  src/business/CheckoutRules.ts
  src/service/CheckoutService.ts
  src/persistence/CheckoutRepo.ts

AFTER (Domain Partitioning — 1 top-level folder owned by 1 cross-functional team):
  src/catalog_checkout/  (controller.ts, rules.ts, service.ts, repo.ts)
  src/update_inventory/
  src/ship_to_customer/
```

- **Resultado:** PRs de embalagem tocam apenas `src/catalog_checkout/`, fazem merge em horas em vez de aguardar 3 filas de times isolados e preservam uma costura limpa para futura extração.

### Como Aplicar
1. Inspecione seus últimos 20 PRs de funcionalidades: as mudanças agrupam-se em fluxos de negócio (eixo de domínio) ou trocas técnicas (migração de banco/UI)?
2. Avalie a estrutura de comunicação da organização (Lei de Conway) — é possível formar times multifuncionais pela Manobra Inversa de Conway?
3. Adote particionamento de domínio como padrão moderno para sistemas de negócio em evolução (monólito modular ou distribuído), aninhando camadas técnicas finas dentro de cada módulo.
4. Documente o trade-off aceito (ex.: código de personalização aparecendo em vários módulos de domínio, como na Figura 9-5 de Silicon Sandwiches).
- **Onde usar:** Definição da arquitetura de pastas de topo no início do projeto, escolha entre Camadas vs. Monólito Modular e realinhamento organizacional de equipes.
- **Quando NÃO usar:** Evite forçar particionamento de domínio em um app CRUD pequeno com uma equipe orientada a MVC padrão quando simplicidade e contexto favorecem camadas.
- **Verificação:** Quando chega um requisito novo para um fluxo (como CatalogCheckout), mais de 90% do diff concentra-se em um único diretório de topo pertencente a um só time?

### Trade-Offs e Erros Comuns
- **Particionamento de domínio vs. Particionamento técnico (comparação Silicon Sandwiches)** Particionamento de domínio espelha o negócio, facilita times multifuncionais e futura migração distribuída, mas espalha personalização (`Common`/`Local`) entre domínios; particionamento técnico isola personalização, mas eleva acoplamento global, duplica conceitos de domínio e emaranha esquemas de dados.
- [Erro comum] Ignorar a Lei de Conway desenhando serviços por domínio enquanto mantém times isolados de frontend, backend e DBAs.
- [Erro comum] Afirmar que um estilo de particionamento é 'sempre melhor' sem analisar o eixo de mudança e o acoplamento de dados.
- [Erro comum] Emaranhar camadas técnicas de personalização em tabelas compartilhadas, travando futura migração distribuída.

### Links
- [exemplifies] **layered-architecture/sec-10-1-topology-and-physical-variants**: O Capítulo 10 analisa a Arquitetura em Camadas — o estilo monolítico tecnicamente particionado por excelência das Figuras 9-2 e 9-3.
- [continues] **identifying-architecture-characteristics/sec-5-2-architecture-katas-silicon-sandwiches**: A Seção 9.3.1 retoma o kata Silicon Sandwiches do Capítulo 5 para contrastar particionamento de domínio vs. técnico de suas personalizações comuns e locais.

- **Termos de busca:** top-level partitioning technical partitioning domain partitioning modular monolith simon brown conway law melvin conway inverse conway maneuver jonny leroy silicon sandwiches catalogcheckout particionamento técnico particionamento de domínio lei de conway

---

## §9.3 · Arquiteturas Monolíticas vs. Distribuídas e Todas as 11 Falácias da Computação Distribuída (pp. 236–248)

> **Ideia simples:** Estilos arquiteturais dividem-se em Monolíticos (unidade única: Camadas, Monólito Modular, Pipeline, Microkernel) e Distribuídos (várias unidades remotas: Baseada em Serviços, Orientada a Eventos, Baseada em Espaço, SOA, Microsserviços). Sistemas distribuídos destravam desempenho, escalabilidade e disponibilidade, mas pagam o preço alto das 8 Falácias clássicas da Computação Distribuída (Deutsch, 1994) — rede não confiável, latência de cauda não nula, largura de banda finita / acoplamento de carimbo, rede insegura, topologia mutável, muitos administradores, custo financeiro real de transporte e hardware heterogêneo — além de 3 falácias modernas dos autores: versionamento é difícil, atualizações compensatórias falham e observabilidade é obrigatória.

A Seção 9.4 classifica os estilos da Parte II em **Monolíticos** (unidade única: *Camadas Cap. 10, Monólito Modular Cap. 11, Pipeline Cap. 12, Microkernel Cap. 13*) vs. **Distribuídos** (múltiplas unidades conectadas via rede: *Baseada em Serviços Cap. 14, Orientada a Eventos Cap. 15, Baseada em Espaço Cap. 16, SOA Cap. 17, Microsserviços Cap. 18*) (pp. 236–237). Toda arquitetura distribuída enfrenta as **8 Falácias da Computação Distribuída** listadas por **L. Peter Deutsch e colegas na Sun Microsystems em 1994** (**Figuras 9-7 a 9-14**, pp. 237–247):

**#1 A rede é confiável** (`fig-9-7`): o Serviço B pode estar saudável mas inacessível ou perder a resposta, exigindo timeouts e circuit breakers. **#2 A latência é zero** (`fig-9-8`): `T_remote` (ms) é sempre muito maior que `T_local` (ns/µs); encadear 10 chamadas de 100 ms soma **1.000 ms**, e a **latência de cauda longa p95–p99** (ex.: média 60 ms vs. **p95 de 400 ms**) degrada o desempenho real. **#3 A largura de banda é infinita** (`fig-9-9`): **acoplamento de carimbo (stamp coupling)** — Serviço B retornando 45 atributos (**500 KB**) quando Serviço A precisa apenas do nome (**200 bytes**) a **2.000 req/s** consome **1 GBps** em vez de **400 Kbps**! Cinco soluções: *endpoints REST privados, seletores de campos, GraphQL, contratos orientados a valor/consumidor e endpoints de mensageria internos*. **#4 A rede é segura** (`fig-9-10`): VPNs e firewalls não bastam — cada endpoint distribuído amplia a superfície de ataque e exige autenticação entre serviços, reduzindo desempenho.

**#5 A topologia nunca muda** (`fig-9-11`): uma atualização 'menor' de rede às 2h da manhã invalida premissas de latência e dispara circuit breakers na segunda-feira. **#6 Existe apenas um administrador** (`fig-9-12`): grandes empresas têm dezenas de administradores de rede, multiplicando a coordenação. **#7 O custo de transporte é zero** (`fig-9-13`): frequentemente confundida com a #2 — refere-se ao **custo financeiro real** (servidores extras, gateways, firewalls, sub-redes, proxies). **#8 A rede é homogênea** (`fig-9-14`): hardware misto (ex.: Cisco + Juniper) perde pacotes em casos extremos, retroalimentando as Falácias #1, #2 e #3.

Richards e Ford ampliam a lista clássica com **três falácias modernas adicionais** (pp. 247–248): **#9 O versionamento é fácil** (versão por serviço vs. sistema inteiro, profundidade da propagação, dezenas de versões simultâneas, aposentadoria de versões antigas); **#10 Atualizações compensatórias sempre funcionam** (o próprio rollback do orquestrador pode falhar, exigindo plano de recuperação para falhas de compensação); e **#11 A observabilidade é opcional (para arquiteturas distribuídas)** (logs, métricas e rastreamento distribuído abrangentes são obrigatórios para depurar falhas de comunicação).

### Princípio: Precifique Todas as 11 Falácias Distribuídas Explicitamente Antes de Sair de um Monólito
- **Regra:** Antes de distribuir qualquer fronteira pela rede, orce timeouts/circuit breakers (#1), latência p95/p99 de cadeias (#2), contratos enxutos sem stamp coupling (#3), autenticação por endpoint (#4), resiliência a mudanças de rede (#5/#6/#8), custo financeiro real (#7), versionamento (#9), falha de compensação (#10) e observabilidade obrigatória (#11).
- **Por que vale:** Cada falácia ignorada no design vira um incidente caro em produção — portanto distribuir só compensa quando ganhos concretos de características superam todos os 11 custos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Classifica estilos da Parte II em Monolíticos (Camadas, Pipeline, Microkernel; além de Monólito Modular) e Distribuídos (Baseada em Serviços, Orientada a Eventos, Baseada em Espaço, SOA, Microsserviços) (pp. 236–237).
- Detalha as 8 Falácias da Computação Distribuída de L. Peter Deutsch e Sun Microsystems (1994) com Figuras 9-7 a 9-14, incluindo o exemplo exato de latência p95 (60 ms média vs. 400 ms p95; 10×100 ms = 1.000 ms), cálculo de Stamp Coupling (45 atributos / 500 KB × 2.000 req/s = 1 GBps vs. 200 B = 400 Kbps) com 5 correções, custo financeiro real (#7) e heterogeneidade Juniper/Cisco (#8) (pp. 237–247).
- Acrescenta 3 falácias adicionais da experiência dos autores: #9 Versionamento é fácil, #10 Atualizações compensatórias sempre funcionam e #11 Observabilidade é opcional em arquiteturas distribuídas (pp. 247–248).

**Inferência:**
- Use as 11 Falácias como checklist literal de pré-voo em qualquer RFC propondo um novo microsserviço: se o RFC não definir orçamento de latência p95, limite de payload contra stamp coupling, plano de falha de compensação e tracing distribuído, ainda não deve sair do monólito.
- Observe que a Falácia #7 (custo financeiro de transporte) é ainda mais aguda na nuvem pública, onde tarifas de tráfego cross-AZ/cross-region se somam a NAT gateways e load balancers.

*A auditoria de stamp coupling e orçamento de latência de cauda abaixo é um exemplo criado aplicando as Falácias #1–#3 e #9–#11 a uma decisão real de divisão de API.*

### Exemplo Prático (Criado): Executando uma Auditoria das 11 Falácias em uma Proposta de Divisão Order → Profile
- **Cenário:** Uma equipe propõe extrair `ProfileService` do monólito e fazer `WishlistService` chamar `GET /customers/{id}` (retornando 420 KB de JSON) a cada visualização (1.500 req/s).
- **Implementação:** Calcule os números das Falácias #2, #3, #4, #7 e #11 antes de aprovar a extração.

```text
Fallacy #3 (Stamp Coupling): 420 KB * 1,500 req/s = 630 MB/s (~5 Gbps internal egress!)
  -> Fix: Add private internal projection `GET /internal/customers/{id}?fields=displayName`
          (180 bytes * 1,500 req/s = 270 KB/s — 2,300x bandwidth reduction)
Fallacy #2 (Tail Latency): 60 ms mean, 380 ms p95; cap call-chain depth <= 2 hops
Fallacy #1 & #4: mTLS + JWT validation on internal hop, 250 ms timeout + circuit breaker fallback
Fallacy #11: OpenTelemetry traceparent header mandatory on every hop.
```

- **Resultado:** Detectar o stamp coupling antes do lançamento economiza ~2.300× de largura de banda interna e evita regressão de latência p95 e conta surpresa de tráfego cross-AZ.

### Como Aplicar
1. Meça a latência real de ida e volta em produção — média E p95/p99 — antes de encadear chamadas (Falácia #2).
2. Audite todo payload interserviços contra Stamp Coupling — envie apenas campos necessários via seletores, GraphQL, endpoints privados ou contratos orientados ao consumidor (Falácia #3).
3. Exija timeouts, circuit breakers, idempotência e mTLS/autenticação em todo endpoint remoto (Falácias #1, #4).
4. Estime o custo financeiro real de infraestrutura (servidores, gateways, proxies, tráfego de nuvem) antes de quebrar um monólito (Falácia #7).
5. Defina ciclo de vida de versionamento de contratos, runbooks para falha de compensação e tracing OpenTelemetry antes de ir a produção (Falácias #9–#11).
- **Onde usar:** Toda proposta de migração de monólito para distribuído, revisão de microsserviços e post-mortem de incidentes distribuídos.
- **Quando NÃO usar:** Não use as 11 Falácias como proibição cega de sistemas distribuídos — quando múltiplos quanta exigem escala ou deploy independentes, pague os 11 custos de forma deliberada e planejada.
- **Verificação:** Seu documento de arquitetura distribuída responde explicitamente às 11 Falácias com latência p95 medida, payload mínimo, estimativa financeira, plano de aposentadoria de versões, tratamento de falha de compensação e tracing?

### Trade-Offs e Erros Comuns
- **Implantação monolítica (chamadas em memória) vs. Implantação distribuída (chamadas de rede)** Monólitos têm chamadas em nanossegundos, banda interna desprezível, segurança mais simples, menor custo de infra e transações ACID, mas dividem um único teto de escala/deploy; sistemas distribuídos destravam escalabilidade, disponibilidade e isolamento de falhas sob o imposto permanente das 11 Falácias.
- [Erro comum] Stamp Coupling (acoplamento de carimbo): retornar objetos inteiros de 500 KB em chamadas interserviços de alto QPS quando bastavam 200 bytes.
- [Erro comum] Confundir Falácia #7 (custo monetário de transporte) com Falácia #2 (latência) e esquecer de orçar gateways, proxies e tráfego.
- [Erro comum] Projetar sagas distribuídas assumindo que rollbacks compensatórios sempre funcionam (Falácia #10) ou lançar serviços distribuídos sem observabilidade (Falácia #11).

### Links
- [complements] **scope-of-architecture-characteristics/sec-7-2-synchronous-communication-and-scope-decision-tree**: A Etapa 1 da árvore do Capítulo 7 pergunta se você realmente precisa de quanta distribuídos; a Seção 9.3 lista os 11 custos distribuídos assumidos quando você ramifica à direita.
- [extends] **arch-hard-parts/ch12**: Software Architecture: The Hard Parts aprofunda as Falácias #3, #9 e #10 — stamp coupling, evolução de contratos e recuperação de falhas em sagas distribuídas.

- **Termos de busca:** fallacies of distributed computing peter deutsch sun microsystems 1994 unreliable network latency zero p95 p99 long tail bandwidth infinite stamp coupling 500kb 1 gbps network secure topology changes one administrator transport cost money homogeneous cisco juniper versioning compensating updates observability optional falácias da computação distribuída acoplamento de carimbo

---

## §9.4 · Topologias de Equipe (Skelton e Pais) e os 'Pontos Ideais' dos Estilos (pp. 248–250)

> **Ideia simples:** A 2ª Edição conecta explicitamente cada estilo às quatro Topologias de Equipe de Matthew Skelton e Manuel Pais — Equipes Alinhadas ao Fluxo (entregando valor de domínio rápido), Equipes Capacitadoras (preenchendo lacunas de pesquisa importante-mas-não-urgente), Equipes de Subsistemas Complicados (isolando especialidades para reduzir carga cognitiva) e Equipes de Plataforma (fornecendo blocos internos de autosserviço) — alinhando estrutura organizacional ao 'ponto ideal' de cada estilo.

A Seção 9.5 (uma adição central da **2ª Edição**, pp. 248–250) estabelece o vocabulário de **Topologias de Equipe** — do influente livro *Team Topologies* de **Matthew Skelton e Manuel Pais (IT Revolution Press, 2019)** — que todos os capítulos de estilos da Parte II avaliarão sistematicamente:

**1. Equipes Alinhadas ao Fluxo (Stream-Aligned):** Focam estritamente em um único fluxo contínuo de negócio, produto ou serviço para entregar valor o mais rápido possível — os demais tipos existem para remover atrito delas. **2. Equipes Capacitadoras (Enabling):** Preenchem lacunas de conhecimento conduzindo pesquisa, aprendizado e tarefas importantes-mas-não-urgentes de modo proativo e colaborativo. **3. Equipes de Subsistemas Complicados (Complicated-Subsystem):** Dominam subsistemas altamente especializados (ex.: algoritmos financeiros, codecs, motores regulatórios) para **reduzir a carga cognitiva** das equipes de fluxo. **4. Equipes de Plataforma (Platform):** Fornecem serviços e blocos internos — citando a definição de **Evan Bottcher** (p. 250): *uma base de APIs de autosserviço, ferramentas, serviços, conhecimento e suporte organizados como um produto interno atraente*, acelerando equipes autônomas com menor coordenação e governança de qualidade/segurança integrada.

A Seção 9.6 (*Passando aos Estilos Específicos*, p. 250) faz a ponte direta para os Capítulos 10–18: arquitetos precisam dominar vários estilos porque **cada estilo tem um 'ponto ideal' (sweet spot)** de características arquiteturais. Apenas compreendendo a filosofia e o encaixe de equipe de cada estilo é possível escolher o conjunto menos pior de trade-offs.

### Princípio: Co-Projete Estilo Arquitetural e Topologia de Equipe para Minimizar Carga Cognitiva
- **Regra:** Combine cada estilo arquitetural às quatro Topologias de Equipe — alinhando equipes de fluxo ao negócio, isolando complexidade especializada em equipes de subsistemas complicados e oferecendo governança via plataforma de autosserviço em vez de filas de tickets.
- **Por que vale:** Um estilo arquitetural que luta contra a topologia de equipes atrasa entregas por mais elegante que o diagrama pareça no papel.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Apresenta Team Topologies de Matthew Skelton e Manuel Pais (IT Revolution Press, 2019) definindo os quatro tipos de equipe: Alinhadas ao Fluxo, Capacitadoras, Subsistemas Complicados e Equipes de Plataforma (pp. 248–250).
- Cita a definição de plataforma de Evan Bottcher como 'uma base de APIs de autosserviço, ferramentas, serviços, conhecimento e suporte organizados como um produto interno atraente' viabilizando entregas autônomas com governança (p. 250).
- Conclui que cada estilo arquitetural tem um 'ponto ideal' distinto de características, enquadrando os Capítulos 10–18 na análise objetiva do conjunto 'menos pior' de trade-offs (p. 250).

**Inferência:**
- Uma Equipe de Plataforma que embute as funções de aptidão do Capítulo 6 (templates ArchUnit, OpenTelemetry, checagens de segurança no CI) em caminhos dourados de autosserviço entrega governança sem criar gargalos burocráticos.
- Arquiteturas em Camadas (Capítulo 10) naturalmente sofrem atrito com equipes Stream-Aligned porque uma mudança de fluxo atravessa várias camadas técnicas, enquanto Monólitos Modulares e Microsserviços alinham-se melhor.

*O mapeamento de topologias de equipe em uma fintech abaixo é um exemplo criado ilustrando os quatro tipos de Skelton e Pais operando em conjunto.*

### Exemplo Prático (Criado): Alinhando as 4 Topologias de Equipe em uma Plataforma de Pagamentos
- **Cenário:** Uma fintech com 45 engenheiros sofre com entregas lentas porque todo time de produto precisa manter YAML de Kubernetes, criptografia HSM PCI e migrações de banco.
- **Implementação:** Organize os times explicitamente nas quatro topologias de Skelton e Pais para reduzir a carga cognitiva dos squads de entrega.

```text
- Stream-Aligned Teams (3 squads): Checkout, Merchant Payouts, Subscriptions
    (own domain flows end-to-end; measure lead time & business KPIs)
- Complicated-Subsystem Team (1 squad): PCI HSM Vault & Real-Time Fraud ML Engine
    (shields stream teams from deep cryptographic & ML specialist complexity)
- Platform Team (1 squad): Internal Developer Platform (self-service CI/CD,
    Kubernetes golden paths, OpenTelemetry, automated ArchUnit/security fitness checks)
- Enabling Team (3 principal engineers): Temporarily pairs with Checkout to adopt
    contract testing & event-driven patterns, then moves on once capability sticks.
```

- **Resultado:** Equipes alinhadas ao fluxo dobram a frequência de deploy enquanto conformidade PCI e observabilidade viram capacidades de autosserviço sem fila de tickets.

### Como Aplicar
1. Mapeie seus times atuais nos quatro tipos de Skelton e Pais identificando equipes de fluxo sobrecarregadas por carga cognitiva especializada ou de infraestrutura.
2. Crie equipe de Subsistema Complicado apenas para domínios realmente raros e especializados (não para módulos CRUD comuns).
3. Trate APIs e ferramentas da Equipe de Plataforma como produto interno de autosserviço (definição de Evan Bottcher), nunca como fila manual de tickets.
4. Atue com Equipes Capacitadoras em missões temporárias de capacitação em práticas importantes-mas-não-urgentes.
5. Verifique se o estilo arquitetural escolhido na Parte II reforça — e não combate — sua topologia de equipes.
- **Onde usar:** Escala de organizações de engenharia além de 2–3 times, adoção de novos estilos arquiteturais e diagnóstico de gargalos de coordenação.
- **Quando NÃO usar:** Evite criar prematuramente todos os quatro tipos de equipe em uma startup de 5 pessoas — aguarde até que carga cognitiva e atrito real justifiquem especialização.
- **Verificação:** Suas equipes Capacitadoras, de Subsistemas Complicados e de Plataforma reduzem de forma mensurável o atrito e a carga cognitiva das equipes Alinhadas ao Fluxo?

### Trade-Offs e Erros Comuns
- **Investir headcount em equipes de Plataforma e Capacitação vs. alocar 100% em equipes de funcionalidades** Alocar todos em squads de produto maximiza entrega imediata em startups pequenas, mas conforme o sistema cresce, trabalho repetitivo de infra e sobrecarga cognitiva travam o ritmo — tornando equipes de Plataforma e Capacitação multiplicadores de força.
- [Erro comum] Transformar uma 'Equipe de Plataforma' em porteiro manual por fila de tickets em vez de produto interno de autosserviço.
- [Erro comum] Criar 'Equipes Capacitadoras' permanentes que constroem funcionalidades sozinhas em vez de capacitar as equipes de fluxo.
- [Erro comum] Avaliar estilos arquiteturais da Parte II apenas em diagramas técnicos ignorando o encaixe de Topologias de Equipe.

### Links
- [applied-in] **layered-architecture/sec-10-4-governance-teams-ratings**: O Capítulo 10 aplica imediatamente essas quatro Topologias de Equipe para avaliar como a Arquitetura em Camadas se alinha (ou gera atrito) com cada tipo de time.
- [reinforces] **architectural-thinking/sec-2-3-tradeoffs-and-two-laws**: O foco da Seção 9.6 no 'ponto ideal' e no encaixe 'menos pior' de cada estilo reforça diretamente a mentalidade de trade-offs do Capítulo 2 por toda a Parte II.

- **Termos de busca:** team topologies matthew skelton manuel pais stream-aligned enabling complicated-subsystem platform team evan bottcher self-service internal product cognitive load sweet spot topologias de equipe carga cognitiva

---

## Todas as 14 Figuras Inspecionadas (Redesenhos Originais)

### Figure 9-1 (p. 222, PDF 222) — Grande Bola de Lama: Visualização de Acoplamento de Base Real (XRay)
- **O que mostra:** Um grafo circular de cordas onde cada ponto no perímetro é uma classe e cordas vermelhas densas cruzando o círculo representam acoplamento entre classes — capturado de uma aplicação web Java real com o antigo plug-in XRay do Eclipse.
- **Como ler:** Observe o emaranhado vermelho uniforme por todo o círculo: não existem agrupamentos claros, indicando que alterar qualquer classe repercute imprevisivelmente em dezenas de outras.
- **Insight:** A Grande Bola de Lama surge inadvertidamente pela ausência de governança estrutural contínua — prendendo desenvolvedores na caça infinita a efeitos colaterais.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-1.svg

```text
        . - ~ * ~ - .
     *  \/ \| |/ \/  *   Perimeter dots = classes
    * ===X===X===X=== *  Red chords = dense coupling
     *  /\ /| |\ /\  *   Result: terrifying edits
        ' - ~ * ~ - '
```

### Figure 9-2 (p. 226, PDF 226) — Dois Estilos de Particionamento Superior: Arquitetura em Camadas vs. Monólito Modular
- **O que mostra:** Monólitos lado a lado conectados a um Banco de Dados: à esquerda, Arquitetura em camadas empilhada horizontalmente em quatro faixas Layer; à direita, o Monólito modular de Simon Brown organizado em seis módulos de domínio contendo código.
- **Como ler:** Compare a geometria estrutural de topo: ambos implantam como monólito único com um banco, mas organizam o código-fonte em eixos completamente ortogonais.
- **Insight:** Implantação monolítica não obriga camadas técnicas — um monólito modular entrega particionamento de domínio sem penalidades de rede distribuída.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-2.svg

```text
  Layered architecture         Modular monolith
  +------------------+         +---------+---------+
  |     Layer        |         | [c][c]  | [c][c]  |
  |     Layer        |         | [c][c]  | [c][c]  |
  |     Layer        |         | [c][c]  | [c][c]  |
  +------------------+         +---------+---------+
          |                             |
         (DB)                          (DB)
```

### Figure 9-3 (p. 227, PDF 227) — Particionamento Técnico vs. Particionamento de Domínio (Módulos Concretos)
- **O que mostra:** Exemplos concretos da Figura 9-2: Particionamento técnico empilha Presentation, Business rules, Service e Persistence; Particionamento de domínio agrupa CatalogCheckout, UpdateInventory, ShipToCustomer, Reporting, Analytics e UpdateAccounts.
- **Como ler:** Note como é rápido achar 'todo código de persistência' à esquerda versus 'toda a lógica de CatalogCheckout' à direita.
- **Insight:** Particionamento técnico facilita achar código por papel técnico, enquanto particionamento de domínio espelha capacidades de negócio e contextos delimitados de DDD.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-3.svg

```text
  Technical partitioning       Domain partitioning
  [ Presentation   ]           [CatalogCheckout][UpdateInventory]
  [ Business rules ]           [ShipToCustomer ][Reporting      ]
  [ Service        ]           [Analytics      ][UpdateAccounts ]
  [ Persistence    ] -> (DB)                     -> (DB)
```

### Figure 9-4 (p. 231, PDF 231) — Onde Fluxos de Domínio Aparecem no Particionamento Técnico vs. de Domínio
- **O que mostra:** O fluxo CatalogCheckout (ícone de carrinho) espalhado em TODAS as camadas (Presentation, Business rules, Service, Persistence + DB) no particionamento técnico, versus concentrado estritamente no módulo CatalogCheckout (+ DB) no particionamento por domínio.
- **Como ler:** Conte os selos vermelhos à esquerda (5 locais) vs. à direita (1 módulo de código + DB): essa contagem representa o raio de impacto de uma mudança de negócio típica.
- **Insight:** Como a maioria das mudanças reais chega por fluxo/domínio e não por troca de camada técnica, o particionamento por domínio localiza mudanças muito melhor.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-4.svg

```text
  Technical: [CART] Pres / [CART] Biz / [CART] Svc / [CART] Pers -> [CART](DB)
  Domain:    [CART CatalogCheckout] (only 1 module touched!)     -> [CART](DB)
```

### Figure 9-5 (p. 232, PDF 232) — Design Particionado por Domínio para Silicon Sandwiches
- **O que mostra:** Sete componentes de topo por fluxo de domínio — Purchase (Order, Payment), Promotion (Common, Local), MakeOrder (Products), Deliver (Address), ManageInventory (Common, Local), Recipes (Common, Local) e Location (Common, Local) — com personalizações Common/Local aninhadas em cada domínio.
- **Como ler:** Siga as setas de fluxo de Purchase → Promotion / MakeOrder / Deliver até Recipes, ManageInventory e Location, notando que personalizações vivem dentro de cada domínio.
- **Insight:** Particionamento por domínio mantém fluxos coesos e prontos para migração distribuída, aceitando ter código Common/Local em vários módulos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-5.svg

```text
                 [Purchase(Order|Pay)] --> [Promotion(Common|Local)]
                     /           \
            [MakeOrder]       [Deliver]
           /     |                |
  [ManageInv] [Recipes]      [Location]
  (Com|Loc)   (Com|Loc)      (Com|Loc)
```

### Figure 9-6 (p. 233, PDF 233) — Design Tecnicamente Particionado para Silicon Sandwiches
- **O que mostra:** Duas partições técnicas de personalização — Local (topo) e Common (base) — cada uma duplicando quatro conceitos de domínio (Recipes, Inventory, Promotion, Location), acionadas para cima e para baixo por Purchase e Delivery ao centro.
- **Como ler:** Observe como Recipes, Inventory, Promotion e Location acabam duplicados nas camadas Local e Common — elevando o acoplamento global.
- **Insight:** Particionamento técnico isola personalização, mas duplica conceitos de domínio e emaranha esquemas de dados compartilhados.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-6.svg

```text
  [ Local:  Recipes | Inventory | Promotion | Location ]
                 ^        ^           ^          ^
            [ Purchase(Order|Pay) ] -> [ Delivery(Addr) ]
                 v        v           v          v
  [ Common: Recipes | Inventory | Promotion | Location ]
```

### Figure 9-7 (p. 237, PDF 237) — Falácia #1: A Rede NÃO É Confiável
- **O que mostra:** Service A chamando Service B via {REST} com marcas vermelhas X de falha tanto no caminho da requisição quanto no caminho da resposta.
- **Como ler:** Note os dois pontos distintos de falha: requisição perdida não atinge o Serviço B, enquanto resposta perdida deixa o Serviço A sem saber se o Serviço B já gravou a mudança.
- **Insight:** A falta de confiabilidade da rede torna timeouts, circuit breakers e idempotência obrigatórios em toda arquitetura distribuída.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-7.svg

```text
  [ Service A ] ---{REST}---X---> [ Service B ]
  [ Service A ] <---X---{REST}--- [ Service B ]
```

### Figure 9-8 (p. 239, PDF 239) — Falácia #2: A Latência NÃO É Zero (T_remote > T_local)
- **O que mostra:** Comparação direta entre chamada local em memória entre Componente A e Componente B (T_local, ns/µs) e chamada remota {REST} entre Serviço A e Serviço B (T_remote, ms), destacando T_remote >> T_local.
- **Como ler:** Compare a diferença de ordens de grandeza entre as linhas — depois multiplique T_remote pelo tamanho da cadeia e avalie no p95/p99 em vez da média.
- **Insight:** A latência de cauda longa (p95–p99, ex.: 400 ms vs. 60 ms de média) multiplicada em cadeias de chamadas determina se um design distribuído é viável.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-8.svg

```text
  [Component A] <=== T_local (ns/us) ===> [Component B]
  [ Service A ] <== {REST} T_remote (ms) ==> [ Service B ]  (T_remote >> T_local)
```

### Figure 9-9 (p. 240, PDF 240) — Falácia #3: A Largura de Banda NÃO É Infinita (Stamp Coupling)
- **O que mostra:** Service A (Lista de desejos) fazendo 2.000 req/s via {REST} ao Service B (Perfil) por um nome de 200 bytes, enquanto Service B retorna resposta inchada de 500 KB / 45 atributos consumindo 1 GBps.
- **Como ler:** Contraste a seta vermelha grossa de 500 KB (1 GBps) contra os 200 bytes realmente necessários (400 Kbps) — desperdício de 2.500×.
- **Insight:** Stamp coupling satura a rede e piora latência (#2) e confiabilidade (#1); transmita apenas campos necessários via endpoints privados, seletores, GraphQL ou contratos orientados ao consumidor.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-9.svg

```text
  [Service A] ---{REST} (2,000 req/s)---> [Service B]
  [Service A] <=={REST} 500 KB = 1 GBps== [Service B]  (Only 200 B / 400 Kbps needed!)
```

### Figure 9-10 (p. 242, PDF 242) — Falácia #4: A Rede NÃO É Segura
- **O que mostra:** Tanto um Cliente legítimo quanto um Cliente malicioso tentando requisições {REST} a um Serviço distribuído, com um '?' vermelho na fronteira destacando que todo endpoint precisa verificar chamadores.
- **Como ler:** Note que a superfície de ataque multiplica-se por cada endpoint distribuído — mesmo em chamadas internas atrás de VPNs e firewalls.
- **Insight:** Proteger toda fronteira interserviços eleva drasticamente a complexidade de segurança e adiciona latência em arquiteturas síncronas muito distribuídas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-10.svg

```text
  [Good client] ----+
                    +--> {REST} --?--> [ Service ]
  [Bad client ] --X-+
```

### Figure 9-11 (p. 243, PDF 243) — Falácia #5: A Topologia da Rede Está Sempre Mudando
- **O que mostra:** Service A e Service B trocando chamadas {REST} pontuadas por múltiplos triângulos vermelhos de mudança de topologia (roteadores, switches, firewalls) nos dois sentidos.
- **Como ler:** Cada triângulo vermelho representa uma mudança de infraestrutura (ex.: atualização às 2h da manhã) que altera latência sem nenhum deploy de aplicação.
- **Insight:** Premissas rígidas de latência falham imprevisivelmente quando a topologia muda — exigindo coordenação constante com operações e timeouts resilientes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-11.svg

```text
  [ Service A ] --Δ--{REST}--Δ--Δ--> [ Service B ]  (Δ = Topology changes)
  [ Service A ] <--Δ--{REST}--Δ----- [ Service B ]
```

### Figure 9-12 (p. 244, PDF 244) — Falácia #6: Existem Muitos Administradores de Rede, Não Apenas Um
- **O que mostra:** Um único administrador riscado ao centro cercado por 18 administradores de rede representando a realidade de propriedade de rede em grandes empresas.
- **Como ler:** Contraste a suposição riscada (1 pessoa para ligar) com o anel ao redor (dezenas de times donos de sub-redes, firewalls, VPCs e DNS).
- **Insight:** Sistemas distribuídos impõem alto custo de coordenação entre equipes que monólitos de unidade única evitam completamente.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-12.svg

```text
    (o) (o) (o) (o) (o)
  (o)   [ X 1 Admin ]   (o)   Dozens of network admins
    (o) (o) (o) (o) (o)       across enterprise infra
```

### Figure 9-13 (p. 245, PDF 245) — Falácia #7: O Custo de Transporte NÃO É Zero (Acesso Remoto Custa Dinheiro)
- **O que mostra:** Service A e Service B comunicando-se por {REST} atravessados por dois grandes cifrões verdes ($), enfatizando o custo financeiro real de infraestrutura e não latência.
- **Como ler:** Leia cada travessia de fronteira remota como linha recorrente na fatura de infraestrutura: hosts extras, gateways, firewalls, sub-redes, load balancers e proxies.
- **Insight:** Arquiteturas distribuídas custam significativamente mais dinheiro que monólitos — audite orçamento de servidores, banda, zonas de segurança e proxies antes de dividir.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-13.svg

```text
  [ Service A ] ---$---{REST}---$---> [ Service B ]
  [ Service A ] <---$--{REST}---$---- [ Service B ]  (Real $$$ cost!)
```

### Figure 9-14 (p. 246, PDF 246) — Falácia #8: A Rede NÃO É Homogênea
- **O que mostra:** Tráfego entre Service A e Service B atravessando quatro equipamentos de rede de fabricantes diferentes (Switch A / Fabricante 1 → Router B / Fabricante 2 → Firewall / Fabricante 3 → Gateway / Fabricante 4).
- **Como ler:** Siga o caminho multissalto entre equipamentos mistos: peculiaridades de interoperabilidade entre fabricantes (ex.: Cisco + Juniper) perdem pacotes sob cargas atípicas.
- **Insight:** A heterogeneidade de hardware liga-se diretamente à falta de confiabilidade (#1), latência (#2) e banda (#3), fechando o ciclo das falácias distribuídas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-9-14.svg

```text
  [Service A] -> [Switch V1] -> [Router V2]
                                     |
  [Service B] <- [Gateway V4] <- [Firewall V3]
```
