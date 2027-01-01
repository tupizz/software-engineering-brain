# FSA2 Capítulo 23: Diagramação da Arquitetura

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 701–714 (PDF 701–714)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch23-diagramming-architecture
- **Verificação:** 10/10 (2027-01-01) · Ledger 19/19 extracted

> **Resumo direto:** Ideias técnicas brilhantes jamais saem do papel se o arquiteto não souber comunicá-las para gestores financiarem e desenvolvedores construírem. Richards e Ford resumem a diagramação arquitetural em quatro pilares: preservar contexto entre visões via Consistência de Representação; começar com artefatos efêmeros de baixa fidelidade para evitar o Apego Irracional a Artefatos antes de usar ferramentas com camadas semânticas, stencils e ímãs; escolher padrões leves (diagramas de classe/sequência UML, Modelo C4 de Simon Brown ou ArchiMate do The Open Group) sem o peso de ferramentas CASE; e seguir regras claras de leitura visual (linha sólida=síncrono, tracejada=assíncrono, iconografia acessível além da cor e legendas contra ambiguidade).

## §23.1.1–23.1.2 · Consistência de Representação, Ferramentas, Camadas Semânticas e Normas (UML, C4, ArchiMate) (pp. 701–711)

> **Ideia simples:** Nunca dê zoom em um subsistema sem mostrar antes onde ele se encaixa na arquitetura maior (Consistência de Representação). Esboce cedo em mídia descartável de baixa fidelidade — ou tablet ligado a um projetor — para evitar o Apego Irracional a Artefatos (recusar-se a descartar um desenho ruim só porque gastou 4 horas polindo no Visio). Quando o design amadurecer, use ferramentas com camadas semânticas (topologia base vs. protocolos de implementação vs. limites DDD/transacionais) aplicando UML (classe/sequência), C4 de Simon Brown ou ArchiMate do The Open Group.

**Comunicação e Consistência de Representação** (**Figura 23-1**, pp. 701–704): Comunicação eficaz é decisiva — por mais brilhantes que sejam suas ideias técnicas, sem convencer gestores a financiá-las e devs a construí-las, elas nunca existem. **Consistência de Representação** é mostrar SEMPRE a relação entre partes de uma arquitetura antes de mudar de visão (essencial em diagramas e apresentações). A Figura 23-1 ilustra dar zoom em `Recipes` dentro do contêiner `Local` do Silicon Sandwiches (`Recipes`, `Inventory`, `Promotion`, `Location` + `Database`) via linhas pontilhadas até os módulos internos `code`, preservando o contexto.

**Ferramentas e Apego Irracional a Artefatos** (pp. 704–707, **Quadros 1 e 2**): Domine sua ferramenta (os autores criaram os originais do livro no **OmniGraffle**, refinados pelos ilustradores da O'Reilly), mas use **artefatos efêmeros de baixa fidelidade** no início para evitar o antipadrão **Apego Irracional a Artefatos** (**Quadro 1, p. 705**): o apego irracional é proporcional ao tempo gasto produzindo o artefato (4 horas polindo no Visio geram muito mais resistência a mudar do que 2 horas; cartões de índice e post-its no Ágil permitem descartar rápido e iterar). Além da foto de quadro branco (*'Não apague!'*), usar **tablet ligado a projetor** oferece **quatro vantagens**: (1) tela ilimitada; (2) copiar/colar cenários *'e se'* sem sujar o original; (3) imagens já digitalizadas sem reflexo; (4) colaboração remota facilitada.
Três recursos mínimos de ferramenta (pp. 706–707): **(1) Camadas** (ligar/ocultar grupos lógicos e revelar gradualmente), **(2) Stencils/Modelos** (biblioteca organizacional de ícones para consistência e velocidade) e **(3) Ímãs** (pontos de ancoragem para alinhamento limpo). **Quadro 2 (p. 707) — Use Camadas de Forma Semântica, Não Decorativa**: camada base = **topologia da arquitetura** (contêineres, bancos, dependências, brokers, *'comunicação síncrona'* sem citar protocolo); camada seguinte = **detalhes de implementação** (tipo de banco, protocolos); camadas extras = **limites DDD, escopo transacional ou outros metadados**.

**Normas Formais: UML, C4 e ArchiMate** (**Figura 23-2**, pp. 707–711):
1. **UML (p. 707)**: Criada na **década de 1980** por **Grady Booch, Ivar Jacobson e Jim Rumbaugh**; concepção por comitê limitou a adoção fora de empresas que a impuseram, mas **diagramas de classes** e **de sequência** continuam úteis enquanto a maioria caiu em desuso.
2. **Modelo C4 (pp. 708–711, Figura 23-2)**: Criado por **Simon Brown entre 2006 e 2011** com **quatro Cs**: **(a) Contexto** (sistema inteiro, papéis de usuário, dependências externas), **(b) Contêiner** (fronteiras físicas/lógicas de implantação — ponto de encontro entre Ops e arquitetos), **(c) Componente** (visão principal do arquiteto, ilustrada para Silicon Sandwiches na Figura 23-2) e **(d) Classe** (reutiliza UML). Ecossistema ativo com modelos prontos.
3. **ArchiMate (p. 711)**: Contração de ***architecture*** e ***animate*** — linguagem open-source de arquitetura corporativa do **The Open Group** para visualizar arquiteturas dentro e entre domínios de negócio, projetada para ser *'tão pequena quanto possível'* em vez de cobrir todos os casos extremos.

### Princípio: Esboce Barato Primeiro, Preserve Contexto ao Dar Zoom e Separe Camadas Semanticamente
- **Regra:** Use esboços efêmeros de baixa fidelidade (ou tablet) até o design estabilizar para evitar Apego Irracional a Artefatos, mantenha Consistência de Representação ao dar zoom entre visões, organize camadas semanticamente (topologia -> implementação -> overlays) e adote padrões leves (C4, ArchiMate, UML classe/sequência).
- **Por que vale:** Desenhos baratos no início protegem a objetividade, consistência de representação evita desorientação da audiência e camadas semânticas tornam um único diagrama reutilizável para executivos, Ops e devs.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Define Consistência de Representação (Figura 23-1, pp. 701–704) e Apego Irracional a Artefatos (Quadro 1, p. 705: exemplo 4h vs. 2h no Visio, post-its/cartões no Ágil, 4 vantagens de tablet+projetor sobre quadro branco, fluxo OmniGraffle do livro).
- Lista 3 recursos centrais de ferramentas (Camadas, Stencils/modelos, Ímãs) e Quadro 2 (Camadas Semânticas vs. Decorativas: base topológica -> camada implementação -> overlays DDD/transacionais, pp. 706–707).
- Revisa UML (anos 1980: Grady Booch, Ivar Jacobson, Jim Rumbaugh; classe e sequência permanecem), C4 (Simon Brown 2006–2011: Contexto, Contêiner, Componente, Classe + Figura 23-2 Silicon Sandwiches) e ArchiMate (architecture + animate, The Open Group, 'tão pequena quanto possível', pp. 707–711).

**Inferência:**
- Camadas semânticas (topologia base vs. protocolos vs. contextos delimitados) combinam naturalmente com ferramentas diagrams-as-code (Structurizr/C4, Mermaid, PlantUML) que projetam diferentes visões a partir de um único modelo.

*O esquema de 4 camadas semânticas abaixo é um exemplo criado aplicando o Quadro 2 (p. 707) em uma revisão de checkout de e-commerce.*

### Exemplo Prático (Criado): Estruturando Um Arquivo de Diagrama com 4 Camadas Semânticas para Três Audiências
- **Cenário:** Um arquiteto precisa apresentar uma nova topologia de Pedidos para executivos, SRE/Ops e devs sem manter três diagramas divergentes.
- **Implementação:** Monte um diagrama-mestre com camadas semânticas alternáveis seguindo o Quadro 2 (p. 707) e consistência de zoom do C4.

```text
Layer 1 (Base Topology - Executive & All):   Containers, DBs, Sync vs Async links (no tech names)
Layer 2 (Implementation - Dev & SRE):        PostgreSQL 16, Kafka, gRPC, Kubernetes Ingress
Layer 3 (DDD Bounded Contexts - Architects): Ordering vs Fulfillment vs Billing boundaries
Layer 4 (Transaction Scope - Risk Storming): Distributed saga boundaries & compensation paths
```

- **Resultado:** Executivos veem a Camada 1 limpa; Ops ativa 1+2; Risk Storming ativa 1+3+4 — zero arquivos duplicados e zero divergência.

### Como Aplicar
1. Explore designs iniciais em post-its, quadro branco ou tablet+projetor — nunca faça polimento fino antes de os grandes debates estabilizarem.
2. Sempre que der zoom da topologia para detalhes internos, mantenha referência visual ou linhas pontilhadas ligando ao diagrama pai (Consistência de Representação).
3. Configure stencils padronizados na empresa e separe camadas semanticamente (Camada 1: topologia; Camada 2: tecnologia/protocolos; Camada 3+: DDD/transações).
4. Padronize em C4 (Contexto/Contêiner/Componente/Classe) para arquitetura de software, ArchiMate para arquitetura corporativa e UML apenas para classes/sequência.
- **Onde usar:** Toda revisão arquitetural, preparação de Risk Storming, documentação de onboarding e apresentação executiva.
- **Quando NÃO usar:** Evite gastar horas polindo diagramas vetoriais no Dia 1 de descoberta e evite impor todos os tipos de diagrama UML ou ferramentas CASE rígidas a times ágeis.
- **Verificação:** Todo slide/diagrama ampliado mostra antes seu contexto pai, e as camadas do diagrama são organizadas semanticamente em vez de apenas visualmente?

### Trade-Offs e Erros Comuns
- **Esboços efêmeros de baixa fidelidade vs. diagramas formais polidos (pp. 704–706)** Esboços de baixa fidelidade são simples demais para documentação formal, mas evitam Apego Irracional a Artefatos e aceleram iteração inicial; faça o polimento só após o consenso.
- [Erro comum] Apego Irracional a Artefatos: defender uma arquitetura ruim porque você gastou mais de 4 horas polindo o diagrama.
- [Erro comum] Zoom sem contexto: pular direto para detalhes internos sem mostrar onde vivem no sistema geral.
- [Erro comum] Camadas decorativas: agrupar camadas por aparência visual em vez de cortes semânticos (topologia vs. implementação vs. domínio).

### Links
- [complements] **architecture-decisions/sec-21-3-storing-applying-adrs-and-genai-llms**: O Capítulo 21 observou que C4 e ArchiMate cobrem a estrutura visual enquanto ADRs fornecem o 'porquê'; o Capítulo 23 detalha como desenhar esses diagramas eficazmente.

- **Termos de busca:** representational consistency Irrational Artifact Attachment Visio 4 hours tablet projector OmniGraffle layers stencils magnets semantic layers UML Grady Booch Ivar Jacobson Jim Rumbaugh C4 Simon Brown 2006 2011 Context Container Component Class ArchiMate Open Group architecture animate consistência de representação apego irracional a artefatos

---

## §23.1.3–23.2 · Orientações Práticas de Diagramação, Acessibilidade para Daltonismo e Pragmatismo (pp. 711–714)

> **Ideia simples:** Cada arquiteto pode ter estilo próprio desde que siga seis regras práticas: intitule todo elemento, faça linhas espessas usando sólida=síncrona e tracejada=assíncrona, padronize formas (ex.: caixas 3D para artefatos implantáveis, retângulos para contêineres, cilindros para bancos), rotule qualquer ambiguidade, combine cor com iconografia/formas distintas para leitores daltônicos nunca perderem significado (como semáforos com símbolos distintos) e inclua uma Legenda — pois um diagrama facilmente mal interpretado é pior do que nenhum diagrama.

**Seis Orientações Práticas de Diagramação** (pp. 711–714, **Figura 23-3**):
1. **Títulos (p. 711)**: Todo elemento deve ter título salvo se amplamente conhecido pela audiência; use rotação/posicionamento para que cada título 'cole' ao item certo.
2. **Linhas (p. 711)**: Linhas devem ser espessas o suficiente para leitura clara; use setas consistentes para fluxo direcional/bidirecional. **Convenção quase universal**: **linhas sólidas indicam comunicação síncrona** e **linhas tracejadas indicam comunicação assíncrona**.
3. **Formas (p. 712)**: Não há conjunto único universal de formas; crie convenção própria ou organizacional — os autores usam **caixas 3D para artefatos implantáveis**, **retângulos para contêineres** e **cilindros para bancos de dados**.
4. **Etiquetas / Rótulos (p. 712)**: Rotule todos os itens sempre que houver qualquer chance de ambiguidade.
5. **Cor e Acessibilidade (pp. 712–714, Figura 23-3)**: Arquitetos costumam subutilizar cor pelo hábito de livros em preto e branco; cor ajuda a distinguir artefatos (como a Figura 23-3 reproduz os microsserviços do GGG do Cap. 19 agrupados em tons de cinza). **Regra crítica de acessibilidade (p. 714)**: nunca dependa APENAS de cor para diferenças críticas por causa de pessoas daltônicas ou com deficiência visual — combine SEMPRE cor com **iconografia/formas únicas**, assim como semáforos de pedestres combinam verde ('Siga') e vermelho ('Pare') com ícones distintos.
6. **Chaves / Legendas (p. 714)**: Se houver qualquer ambiguidade nas formas ou notações, inclua legenda explícita. ***"Um diagrama facilmente mal interpretado é pior do que não ter diagrama nenhum."***

**Resumo — Padrões Pragmáticos vs. Ferramentas CASE Pesadas** (Seção 23.2, p. 714): Padrões criam comunicação consistente, mas arquitetos quebram regras quando a norma não representa bem o desenho — adote padrões permitindo exceções razoáveis. Diferente das antigas ferramentas pesadas **CASE (Engenharia de Software Assistida por Computador)** que obrigavam modelos cheios de ruído para ideias simples, prefira ferramentas leves e artefatos rápidos no início, sem nunca se apaixonar pelas criações a ponto de perder a objetividade.

### Princípio: Otimize Todo Diagrama para Zero Interpretação Errônea e Acessibilidade Universal
- **Regra:** Aplique sólida=síncrona e tracejada=assíncrona, formas consistentes (3D implantáveis, retângulos para contêineres, cilindros para bancos), títulos/rótulos/legendas explícitos e codificação visual dupla (cor + iconografia) para daltonismo — aceitando exceções pragmáticas acima de burocracia CASE.
- **Por que vale:** Um diagrama facilmente mal interpretado gera bugs arquiteturais e implementações desalinhadas — tornando clareza, legendas completas e acessibilidade inegociáveis.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Detalha as 6 orientações: Títulos, Linhas (sólida=síncrona, tracejada=assíncrona), Formas (caixas 3D=implantáveis, retângulos=contêineres, cilindros=bancos), Etiquetas, Cor + iconografia para daltonismo (analogia dos semáforos, Figura 23-3) e Legendas ('diagrama mal interpretado é pior que nenhum', pp. 711–714).
- Contrasta diagramação leve moderna com antigas ferramentas CASE pesadas e defende padrões com exceções razoáveis (Seção 23.2, p. 714).

**Inferência:**
- A convenção sólida=síncrona / tracejada=assíncrona funciona como detector imediato de problemas: cadeias de setas sólidas entre 5+ serviços expõem acoplamento síncrono distribuído na hora.

*O checklist de auditoria visual de 6 pontos abaixo é um exemplo criado operacionalizando a Seção 23.1.3.*

### Exemplo Prático (Criado): Checklist Pré-Voo de 6 Pontos Antes de uma Revisão de Arquitetura
- **Cenário:** Antes de publicar um diagrama de microsserviços de checkout para 40 engenheiros, um arquiteto o audita pelas diretrizes do Capítulo 23.
- **Implementação:** Verifique todas as seis regras visuais mais legibilidade em escala de cinza em 2 minutos.

```text
[x] Titles: Every container, service, and DB named; parent context shown first
[x] Lines:  REST/gRPC = solid arrows; Kafka/SQS = dashed arrows; thick strokes
[x] Shapes: 3D/stacked = deployables; rectangles = containers; cylinders = DBs
[x] Labels: Protocol + payload direction labeled on every ambiguous hop
[x] Color:  Converted to grayscale test -> badges/icons (S1-S8) still clear for colorblind readers
[x] Key:    Legend box in footer explains solid/dashed lines, borders, and badges
```

- **Resultado:** Zero confusão na revisão; colegas daltônicos e leitores em impressão preto e branco interpretam todas as fronteiras igualmente.

### Como Aplicar
1. Audite cada diagrama verificando Títulos e Etiquetas explícitas em todos os componentes e conexões.
2. Aplique Linhas direcionais espessas usando sólida para chamadas síncronas e tracejada para mensageria assíncrona.
3. Mantenha Formas consistentes (caixas 3D = implantáveis, retângulos = contêineres, cilindros = bancos) nos stencils da empresa.
4. Combine toda cor com forma, padrão ou ícone/selo para legibilidade por daltônicos e adicione Legenda sempre que qualquer símbolo puder gerar dúvida.
- **Onde usar:** Todo diagrama de arquitetura publicado, visual de ADR, RFC e apresentação.
- **Quando NÃO usar:** Nunca imponha cegamente uma regra de notação quando ela obscurece em vez de esclarecer a mensagem — faça exceções pragmáticas documentadas na Legenda.
- **Verificação:** Se um colega ver seu diagrama em escala de cinza por 10 segundos, consegue distinguir fluxos síncronos vs. assíncronos e cada tipo de artefato apenas por rótulos, formas e Legenda?

### Trade-Offs e Erros Comuns
- **Aderência rígida a normas vs. notação visual pragmática (p. 714)** Normas rígidas reduzem atrito de onboarding entre times, enquanto exceções pragmáticas com Legendas claras evitam ruído estilo CASE ao modelar topologias incomuns.
- [Erro comum] Codificação semântica apenas por cor — quebra acessibilidade para daltônicos e impressões em preto e branco.
- [Erro comum] Ausência de Legenda em formas customizadas — produz interpretações erradas piores que nenhum diagrama.
- [Erro comum] Supermodelagem estilo CASE que enterra uma ideia simples sob detalhes irrelevantes.

### Links
- [references] **choosing-the-appropriate-architecture-style/sec-19-3-distributed-case-study-going-going-gone**: A Figura 23-3 reproduz diretamente o diagrama de microsserviços do Going, Going, Gone do Capítulo 19 (Figura 19-6) para ilustrar sombreamento acessível e agrupamento.

- **Termos de busca:** diagram guidelines titles lines solid synchronous dashed asynchronous shapes 3D boxes deployables rectangles containers cylinders databases labels color colorblind iconography crosswalk lights keys legend misinterpreted diagram CASE tools computer-aided software engineering orientações diagrama linhas sólidas tracejadas daltonismo legenda

---

## Todas as 3 Figuras Inspecionadas (Redesenhos Originais)

### Figure 23-1 (p. 704, PDF 704) — Usando Consistência de Representação para Indicar Contexto em um Diagrama Maior
- **O que mostra:** Contêiner empilhado Local (Recipes, Inventory, Promotion, Location) ligado a um banco em cluster, com linhas pontilhadas expandindo Recipes em quatro blocos internos de código.
- **Como ler:** Leia da esquerda para a direita: ancore seu modelo mental no contêiner Local primeiro e siga as linhas pontilhadas até o interior de Recipes.
- **Insight:** Mostre sempre como uma visão detalhada se conecta à arquitetura maior antes de mudar o nível de zoom.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-23-1.svg

```text
[Local: Recipes | Inventory | Promotion | Location] <--> (DB)   ===zoom===>   [Recipes: code, code, code, code]
```

### Figure 23-2 (p. 711, PDF 711) — Diagrama de Componentes do Silicon Sandwiches em C4
- **O que mostra:** Visão de Componentes C4 dentro do Silicon Sandwiches: contêineres Web (Angular) e Mobile (iOS) alimentando Purchase, Promotion, Deliver, MakeOrder, Recipes, Location, ManageInventory e Overrides.
- **Como ler:** Observe as tags padrão do C4 ([container: ...], [component]), descrições curtas em cada caixa e setas tracejadas de dependência.
- **Insight:** O C4 oferece vocabulário moderno e autodescritivo (Contexto, Contêiner, Componente, Classe) sem a complexidade de comitê da UML.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-23-2.svg

```text
[Web App] & [Mobile App] -> [Purchase] -> {Promotion, MakeOrder, Overrides}; [MakeOrder] -> {Deliver->Location, Recipes, ManageInventory} -> [Overrides]
```

### Figure 23-3 (p. 714, PDF 714) — Exemplo Reproduzido de Microsserviços do GGG Mostrando Agrupamento e Acessibilidade
- **O que mostra:** Os 8 microsserviços do GGG com proxies da camada de API, protocolos (REST, AMQP, BLS, RTP), filas e sombreamento acessível + selos S1–S8 + legenda explícita.
- **Como ler:** Associe a tonalidade/selo de cada proxy ao serviço correspondente e use a legenda inferior para separar linhas sólidas (síncronas) de tracejadas (assíncronas).
- **Insight:** Combine sempre cor ou sombreamento com iconografia/selos distintos e uma Legenda para que todos — incluindo daltônicos — leiam o diagrama sem erro.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-23-3.svg

```text
[Auctioneer/Bidders/Camera] -> [API layer: REST|AMQP|AMQP|BLS|BLS|RTP] -> [S1..S6] --(async queues)--> [S7 Bid Tracker] -> [S8 Payment]
```
