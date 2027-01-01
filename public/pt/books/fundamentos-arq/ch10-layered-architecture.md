# FSA2 Capítulo 10: Estilo de Arquitetura em Camadas

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 251–267 (PDF 251–267)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch10-layered-architecture
- **Cobertura do Ledger:** 17 extracted, 3 merged, 0 skipped (20/20 accounted; pending Step 4 blind exam)

> **Resumo direto:** O estilo de Arquitetura em Camadas (n-tiered) organiza componentes em camadas horizontais técnicas — tipicamente Apresentação, Negócio, Persistência e Banco de Dados — destacando-se em baixo custo ($) e Simplicidade (5★) para aplicações pequenas e prazos apertados de viabilidade. Camadas fechadas impõem Camadas de Isolamento (combinadas com camadas Abertas como uma camada de Serviços para governar objetos compartilhados), enquanto equipes vigiam o antipadrão Architecture Sinkhole pela regra 80-20, automatizam regras com ArchUnit e reconhecem que Modularidade, Manutenibilidade, Implantabilidade, Evoluibilidade, Escalabilidade, Elasticidade e Tolerância a Falhas recebem 1★ conforme o monólito de quantum único cresce.

## §10.1 · Topologia em Camadas, Variantes de Implantação Física e Trade-Offs do Particionamento Técnico (pp. 251–254)

> **Ideia simples:** A arquitetura em camadas (n-tiered) é o padrão de fato de sistemas legados e equipes que 'apenas começam a codificar' (gerando frequentemente Arquitetura por Implicação ou Arquitetura Acidental). Ela empilha quatro camadas lógicas horizontais padrão — Apresentação, Negócio, Persistência e Banco de Dados — implantáveis em três variantes físicas, oferecendo separação clara de papéis técnicos ao custo direto de perda de agilidade holística e baixo encaixe com DDD.

Também conhecida como **arquitetura n-tiered**, a **Arquitetura em Camadas** é o padrão de fato de inúmeras aplicações legadas por sua simplicidade, familiaridade e baixo custo (p. 251). Justamente por parecer natural, equipes que 'simplesmente começam a codificar' sem escolha consciente caem nos antipadrões **Arquitetura por Implicação** ou **Arquitetura Acidental**.

Logicamente (**Figura 10-1**, pp. 251–252), componentes organizam-se em camadas horizontais técnicas — normalmente **quatro camadas padrão**: **Apresentação**, **Negócio**, **Persistência** e **Banco de Dados** (apps menores podem combinar Negócio + Persistência em 3 camadas quando SQL/HSQL reside nos componentes de negócio; sistemas corporativos maiores chegam a 5+ camadas). Fisicamente (**Figura 10-2**, pp. 252–253), existem **três variantes de implantação**: (1) **Variante 1:** Apresentação + Negócio + Persistência em uma unidade + Banco externo separado; (2) **Variante 2:** Apresentação isolada em unidade própria + Negócio/Persistência juntos + Banco externo; (3) **Variante 3 (Tudo-em-um):** Todas as quatro camadas em uma única implantação com banco embarcado ou em memória (comum em apps móveis e produtos on-premises).

Cada camada forma uma abstração de escopo técnico restrito (Apresentação cuida da UI/navegador sem saber a origem dos dados; Negócio executa regras sem saber formatação visual) (pp. 253–254). O benefício de especialização técnica cobra um trade-off direto: por ser **tecnicamente particionada**, qualquer domínio de negócio (como `Cliente`) fica **espalhado por todas as camadas** — prejudicando a **agilidade holística** e tornando o **Domain-Driven Design (DDD)** pouco natural nesse estilo.

### Princípio: Escolha a Arquitetura em Camadas Deliberadamente — Nunca por Implicação — e Alinhe a Variante Física
- **Regra:** Documente explicitamente por que a separação por camadas técnicas compensa a perda de agilidade por domínio antes de adotar o estilo, escolhendo a variante física (2-tier, 3-tier ou tudo-em-um) compatível com a hospedagem.
- **Por que vale:** Bases em camadas não intencionais espalham lógica de domínio sem fronteiras claras, gerando atrito crescente de mudança conforme a aplicação cresce.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Aponta a Arquitetura em Camadas (n-tiered) como padrão legado de fato e alerta para os antipadrões Arquitetura por Implicação e Arquitetura Acidental quando equipes 'apenas começam a codificar' (p. 251).
- Apresenta quatro camadas lógicas padrão (Apresentação, Negócio, Persistência, Banco de Dados; Figura 10-1, p. 252) e três variantes físicas (App+DB, UI+App+DB e Tudo-em-um com banco embarcado/em memória para mobile/on-prem; Figura 10-2, pp. 252–253).
- Explica separação técnica de preocupações vs. perda de agilidade holística e baixo encaixe com DDD porque cada domínio (como Cliente) espalha-se por todas as camadas (pp. 253–254).

**Inferência:**
- Observe que mesmo a Variante 2 (separando o frontend SPA em seu próprio contêiner/CDN) ainda compartilha o único banco relacional com o backend — permanecendo com um único quantum arquitetural (`Number of quanta = 1`).
- Ao herdar uma Arquitetura Acidental em camadas, mapear primeiro sua variante física e fronteiras reais é pré-requisito para adicionar guardrails ArchUnit.

*A seleção de variante física para um app de tablet em campo vs. portal interno de RH abaixo é um exemplo criado aplicando a Figura 10-2.*

### Exemplo Prático (Criado): Escolhendo a Variante Física Certa de Arquitetura em Camadas para Dois Apps Pequenos
- **Cenário:** Uma equipe constrói duas ferramentas pequenas com orçamento apertado: (A) app offline de inspeção em tablet para técnicos e (B) portal interno web de férias de RH com frontend React e backend Java.
- **Implementação:** Mantenha as mesmas 4 camadas lógicas (`Presentation`, `Business`, `Persistence`, `Database`) escolhendo a variante física ideal da Figura 10-2 para cada app.

```text
App A (Offline Field Tablet) -> Physical Variant 3 (All-in-One Single Deployable):
  [ Presentation + Business + Persistence + Embedded SQLite DB ] -> single mobile package

App B (Internal HR Web Portal) -> Physical Variant 2 (3-Tier Deployment):
  [ React SPA Presentation ] -> [ Java Business + Persistence ] -> [ External Postgres DB ]
```

- **Resultado:** Ambos os apps entregam rápido com orçamento enxuto e separação técnica clara, adaptando a implantação física a banco embarcado offline vs. entrega web.

### Como Aplicar
1. Confirme explicitamente que a Arquitetura em Camadas é uma escolha deliberada (não Arquitetura por Implicação) justificada por escopo pequeno, familiaridade ou prazo/orçamento apertado.
2. Defina suas camadas lógicas exatas (4 padrão: Apresentação, Negócio, Persistência, Banco; 3 para apps mínimos; 5+ ao adicionar Serviços).
3. Escolha a variante de implantação física da Figura 10-2 compatível com hospedagem e cliente.
4. Defina contratos claros entre camadas adjacentes para manter especialistas técnicos desacoplados.
- **Onde usar:** Apps web/móveis/on-prem pequenos e simples, MVPs de prazo/orçamento apertado e equipes com especialização técnica por camada.
- **Quando NÃO usar:** Evite quando o sistema for grande, de domínio complexo, exigir contextos delimitados de DDD ou demandar implantação/escala independente por capacidade.
- **Verificação:** Sua escolha de Arquitetura em Camadas e variante física está registrada em um ADR em vez de ter surgido acidentalmente dos padrões do framework?

### Trade-Offs e Erros Comuns
- **Especialização por papel técnico em camadas vs. agilidade holística por domínios de negócio** Camadas técnicas facilitam encontrar todo código de UI ou SQL e integrar especialistas, mas espalham cada entidade (`Cliente`) por todas as camadas — desacelerando mudanças de negócio e conflitando com DDD.
- [Erro comum] Arquitetura por Implicação / Arquitetura Acidental: cair em Arquitetura em Camadas apenas começando a codificar sem avaliar alternativas.
- [Erro comum] Tentar forçar contextos delimitados pesados de DDD dentro de um monólito tecnicamente particionado em camadas.
- [Erro comum] Deixar fronteiras lógicas e físicas sem documentação, permitindo que persistência vaze para controllers de apresentação.

### Links
- [implements] **architecture-styles-foundations/sec-9-2-top-level-partitioning**: O Capítulo 9 define o Particionamento Técnico em abstrato; o Capítulo 10 apresenta seu estilo concreto principal.
- [leads-to] **layered-architecture/sec-10-2-layers-of-isolation-and-sinkhole**: Definidas as 4 camadas padrão, a Seção 10.2 determina se requisições podem pular camadas (Camadas de Isolamento Fechadas vs. Abertas).

- **Termos de busca:** layered architecture n-tiered architecture by implication accidental architecture presentation business persistence database physical deployment variants embedded mobile on-prem technical partitioning DDD arquitetura em camadas variantes físicas

---

## §10.2 · Camadas de Isolamento Fechadas vs. Abertas, Camada de Serviços e Antipadrão Sinkhole (80-20) (pp. 255–259)

> **Ideia simples:** Cada camada pode ser Fechada (requisições não podem pulá-la — criando Camadas de Isolamento para que alterar uma camada ou trocar o framework de UI não afete as demais) ou Aberta (requisições podem usá-la ou contorná-la). Mova utilitários compartilhados de negócio para uma nova camada Aberta de Serviços abaixo da camada Fechada de Negócio para impedir acesso da Apresentação enquanto Negócio pode contorná-la até Persistência — e aplique a regra 80-20 para detectar o antipadrão Architecture Sinkhole.

**Camadas de Isolamento** (pp. 255–256, **Figura 10-3**) é o mecanismo central da Arquitetura em Camadas. Em uma **camada Fechada**, uma requisição descendo não pode pulá-la — Apresentação precisa atravessar Negócio, depois Persistência e então Banco. Embora pular camadas em leituras simples (chamado nos anos 2000 de padrão **Fast-Lane Reader**) seja mais rápido, deixar Apresentação acessar Persistência diretamente destrói o isolamento: mudanças na persistência quebram *tanto* Negócio quanto Apresentação. Já camadas Fechadas com contratos estáveis (e o padrão **Business Delegate**, nota 1 p. 267 — adaptadores invocando objetos de negócio a partir da Apresentação) permitem substituir uma camada inteira (ex.: trocar um framework antigo de UI) sem impactar as outras.

**Adicionar Camadas** (pp. 256–258, **Figuras 10-4 e 10-5**) mostra quando **camadas Abertas** fazem sentido. Suponha que a camada de Negócio contenha objetos compartilhados (utilitários de data/string, auditoria, logging) proibidos para a Apresentação (**Figura 10-4**, seta pontilhada vermelha). Como Apresentação já acessa Negócio, controlar isso é difícil. Solução (**Figura 10-5**, p. 258): mover objetos compartilhados para uma nova **camada de Serviços** abaixo de Negócio. Como **Negócio é Fechada**, Apresentação fica bloqueada arquiteturalmente (`✕`); ao mesmo tempo, **Serviços é marcada como Aberta** para que Negócio possa acessá-la (seta sólida) ou ignorá-la indo direto à Persistência (seta pontilhada). Não documentar quais camadas são abertas e fechadas resulta em arquiteturas frágeis.

Por fim, toda arquitetura em camadas enfrenta o **antipadrão Architecture Sinkhole** (pp. 258–259): requisições simples atravessam Apresentação → Negócio → Regras → Persistência → Banco e retornam **sem nenhuma regra de negócio, cálculo, agregação ou transformação** — drenando memória, alocação de objetos e desempenho. Richards e Ford trazem a **regra 80-20**: se apenas ~**20%** das requisições forem sinkholes, tudo bem; se ~**80%** forem passagens vazias, a arquitetura em camadas é o estilo errado (ou abrir todas as camadas elimina o sinkhole ao custo de dificultar a gestão de mudanças).

### Princípio: Feche Camadas do Fluxo Principal pelo Isolamento, Abra Camadas Utilitárias Deliberadamente e Aplique a Regra 80-20
- **Regra:** Mantenha camadas do fluxo principal Fechadas para garantir isolamento de mudanças, coloque utilitários compartilhados em uma camada Aberta de Serviços explicitamente documentada abaixo de Negócio Fechada e audite o tráfego pela regra 80-20 de Architecture Sinkhole.
- **Por que vale:** Desvios de camada sem documentação destroem o isolamento de mudanças, enquanto camadas de passagem vazia desperdiçam desempenho em apps puramente CRUD.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Define camadas Fechadas vs. Abertas (Figura 10-3, p. 255), citando o padrão Fast-Lane Reader dos anos 2000 e o conceito de Camadas de Isolamento (além do padrão Business Delegate na nota 1, p. 267, viabilizando troca de framework de UI) (pp. 255–256).
- Demonstra como isolar objetos compartilhados de negócio (datas/strings, auditoria, logging) da Apresentação (Figura 10-4, p. 257) introduzindo uma camada Aberta de Serviços abaixo da camada Fechada de Negócio (Figura 10-5, p. 258).
- Define o antipadrão Architecture Sinkhole e prescreve a regra 80-20 (~20% aceitável; ~80% indica estilo errado, ou abrir todas as camadas trocando por menor gestão de mudanças) (pp. 258–259).

**Inferência:**
- Documente o status Fechada/Aberta de cada camada tanto no diagrama arquitetural QUANTO na função de aptidão ArchUnit/NetArchTest para que diagrama e build nunca divirjam.
- Medir a proporção de endpoints de passagem pura (apenas repasse de DTO vs. execução de regras reais de negócio) fornece uma nota empírica exata da regra 80-20 de Sinkhole.

*A matriz de acesso Fechada/Aberta de 5 camadas e a auditoria de endpoints Sinkhole abaixo são exemplos criados aplicando as Figuras 10-3..10-5 e a regra 80-20.*

### Exemplo Prático (Criado): Governando uma Camada Aberta de Serviços e Auditando a Proporção 80-20 de Sinkhole
- **Cenário:** Desenvolvedores de UI importam `AuditLogger` e `TaxRoundingUtil` diretamente da camada de Negócio, enquanto 25% dos endpoints de leitura apenas repassam consultas simples pelas camadas.
- **Implementação:** Extraia os utilitários compartilhados para uma camada Aberta `Services` abaixo de `Business` Fechada, documente a matriz e avalie os 25% de repasse frente à regra 80-20.

```text
Layer Stack & Access Rules:
  1. Presentation [Closed] -> may ONLY call Business
  2. Business     [Closed] -> may call Services (Open) OR bypass straight to Persistence
  3. Services     [Open]   -> holds AuditLogger, TaxRoundingUtil (Presentation BLOCKED!)
  4. Persistence  [Closed] -> may ONLY call Database
  5. Database     [Closed]

Sinkhole Audit: 25% pass-through reads vs. 75% rich domain rules
  -> Close to 20% acceptable zone; keep Closed layers for isolation (do NOT switch styles).
```

- **Resultado:** Apresentação fica arquiteturalmente impedida de tocar utilitários internos, Negócio mantém acesso direto à Persistência sem saltos inúteis e o time evita reescrita desnecessária.

### Como Aplicar
1. Marque cada camada explicitamente como `Fechada` ou `Aberta` no diagrama arquitetural e na documentação.
2. Deixe camadas do fluxo principal (`Apresentação`, `Negócio`, `Persistência`, `Banco`) como `Fechadas` para preservar Camadas de Isolamento.
3. Quando utilitários compartilhados de negócio precisarem ficar ocultos da `Apresentação`, coloque-os em uma camada `Aberta` de `Serviços` logo abaixo de `Negócio`.
4. Audite o percentual de requisições que passam direto sem lógica de negócio (Architecture Sinkhole) usando a referência 80-20.
5. Se o Sinkhole ultrapassar ~70–80%, abra camadas conscientemente ou reavalie se o estilo em camadas serve ao domínio.
- **Onde usar:** Qualquer monólito de 3 a 5 camadas onde equipes precisam tanto substituir UI/persistência isoladamente quanto compartilhar helpers internos de negócio.
- **Quando NÃO usar:** Não imponha 5 camadas Fechadas a um portal CRUD/relatórios de leitura onde mais de 80% das chamadas são passagens vazias (sinkholes).
- **Verificação:** Todo desenvolvedor sabe rapidamente quais camadas são Fechadas vs. Abertas — e você conhece seu percentual aproximado de Architecture Sinkhole?

### Trade-Offs e Erros Comuns
- **Camadas fechadas (Camadas de Isolamento) vs. Camadas abertas (Fast-Lane Reader / contorno de sinkholes)** Camadas fechadas isolam mudanças e permitem trocar camadas inteiras (ex.: framework de UI), mas adicionam overhead de repasse em leituras simples (Sinkhole); camadas abertas aceleram leituras simples ao custo direto de acoplamento cruzado e gestão de mudanças frágil.
- [Erro comum] Architecture Sinkhole (~80% das requisições atravessando camadas fechadas sem nenhuma lógica de negócio, desperdiçando memória e CPU).
- [Erro comum] Não documentar quais camadas são Abertas vs. Fechadas, provocando atalhos ad hoc que destroem o isolamento.
- [Erro comum] Criar uma camada de Serviços para utilitários compartilhados e esquecer de marcá-la como Aberta — forçando toda chamada de Negócio à Persistência a passar por ela.

### Links
- [enforced-by] **layered-architecture/sec-10-4-governance-teams-ratings**: O Exemplo 10-1 (ArchUnit) da Seção 10.4 traduz exatamente esses diagramas de camadas Fechadas vs. Abertas em testes automatizados no CI.
- [related] **philosophy-design/ch07**: O antipadrão Architecture Sinkhole é o gêmeo em escala arquitetural do alerta de 'métodos pass-through' de John Ousterhout em A Philosophy of Software Design.

- **Termos de busca:** layers of isolation closed layer open layer fast-lane reader business delegate shared objects services layer architecture sinkhole antipattern 80-20 rule camadas de isolamento camada fechada camada aberta antipadrão sinkhole regra 80-20

---

## §10.3 · Topologias de Dados, Considerações sobre a Nuvem e Riscos Comuns (OOM e Alto MTTR) (pp. 259–260)

> **Ideia simples:** Monólitos em camadas operam com um único banco relacional monolítico (conectado pela camada de Persistência/ORM), oferecem opções limitadas na nuvem (implantar camadas inteiras, com alerta sobre latência entre on-prem e nuvem pois fluxos cruzam quase todas as camadas) e trazem riscos operacionais severos: tolerância a falhas nula (um pequeno vazamento de memória derruba a aplicação inteira) e disponibilidade afetada por alto MTTR (inicializações de 2 minutos a 15+ minutos).

**Topologias de Dados (Seção 10.3, p. 259):** Tradicionalmente, a Arquitetura em Camadas forma um sistema monolítico acoplado a um **único banco de dados relacional monolítico**. A camada `Persistence` mapeia hierarquias de objetos de linguagens orientadas a objetos para o modelo relacional baseado em conjuntos.

**Considerações sobre a Nuvem (Seção 10.4, p. 259, adição da 2ª Edição):** Como sistemas em camadas são monolíticos e particionados horizontalmente, as opções em nuvem limitam-se a implantar uma ou mais camadas via provedor. Embora o particionamento técnico se encaixe em implantações separadas por camada, há um risco sério de **latência de comunicação entre servidores locais (on-premises) e a nuvem**, pois os fluxos normalmente percorrem quase todas as camadas.

**Riscos Comuns (Seção 10.5, p. 260, adição da 2ª Edição):** Arquiteturas em camadas não suportam **tolerância a falhas** (1★) devido à implantação monolítica e falta de modularidade arquitetural: se uma pequena parte causar condição de **falta de memória (Out of Memory / OOM)**, **toda a unidade de aplicação cai**. A **disponibilidade** também é prejudicada pelo alto **Tempo Médio de Recuperação (MTTR)** dos monólitos — tempos de startup variam de **2 minutos** em apps menores até **15 minutos ou mais** em grandes aplicações corporativas.

### Princípio: Co-Localize Camadas na Mesma Zona de Rede e Mitigue o Raio de Falha OOM/MTTR do Monólito
- **Regra:** Mantenha todas as camadas na mesma região de nuvem ou datacenter (evitando divisões híbridas on-prem/nuvem) e compense a tolerância a falhas 1★ com réplicas redundantes sob load balancer, health checks e limites de memória.
- **Por que vale:** Saltos entre on-prem e nuvem multiplicam a latência da Falácia #2 em toda requisição, enquanto um monólito em instância única transforma qualquer vazamento de memória em queda total de 2–15 minutos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Afirma que arquiteturas em camadas formam monólito único com banco relacional monolítico, com a camada Persistence mapeando hierarquias OO para bancos relacionais baseados em conjuntos (p. 259).
- Observa que opções em nuvem restringem-se a implantar camadas no provedor e alerta para latência on-prem/nuvem porque fluxos cruzam a maioria das camadas (p. 259).
- Destaca ausência de tolerância a falhas (um erro de falta de memória derruba toda a aplicação) e impacto na disponibilidade por alto MTTR — inicializações de 2 minutos (apps menores) a 15+ minutos (apps grandes) (p. 260).

**Inferência:**
- Executar ao menos 2–3 instâncias clonadas sob load balancer com rolling restarts reduz o impacto do MTTR de 2–15 minutos em OOM isolado, embora uma requisição poison-pill determinística ainda possa derrubar todas as réplicas.
- Isolar jobs de alto pico de memória (como geração de grandes relatórios PDF/Excel) fora do processo principal do monólito elimina a causa nº 1 de quedas totais por OOM.

*O checklist de mitigação de OOM e latência híbrida abaixo é um exemplo criado abordando exatamente os modos de falha das Seções 10.4–10.5.*

### Exemplo Prático (Criado): Corrigindo Queda de MTTR de 12 Minutos e Armadilha de Latência Híbrida em um ERP em Camadas
- **Cenário:** Uma empresa moveu apenas Apresentação + Negócio para a AWS deixando o Oracle Database on-premises (somando 45 ms × 14 queries = 630 ms por tela), e um bug de exportação Excel gera quedas OOM semanais com 12 minutos de restart.
- **Implementação:** Co-localize o banco na mesma VPC/região AWS das camadas Negócio/Persistência, rode 3 réplicas sob load balancer e extraia o worker de exportação.

```text
BEFORE:
  AWS [Presentation + Business + Persistence] ==45ms VPN==> On-Prem [Oracle DB]
  Single JVM instance -> Excel OOM kills entire ERP -> 12 min MTTR outage!

AFTER:
  AWS Region us-east-1 (sub-1ms VPC):
    Load Balancer -> 3x [Layered Monolith Replicas] -> [Managed RDS DB]
    Async Queue -> Isolated [Export Worker] (OOM cannot crash core ERP!)
```

- **Resultado:** A latência por página cai mais de 600 ms ao eliminar saltos cross-WAN, e picos de memória na exportação deixam de derrubar todo o ERP por 12 minutos.

### Como Aplicar
1. Audite se alguma camada cruza uma fronteira WAN/on-prem-nuvem; co-localize Negócio, Persistência e Banco na mesma região de baixa latência.
2. Meça o tempo real de inicialização (MTTR) do monólito em produção — se passar de 2 minutos, otimize o boot e rode >=2 réplicas sob load balancer.
3. Mapeie endpoints com pico de memória (relatórios, uploads) capazes de causar OOM global e imponha streaming/limites rígidos.
4. Mantenha mapeamentos ORM/Persistência enxutos para evitar consultas N+1.
- **Onde usar:** Planejamento de lift-and-shift para nuvem de apps legados em camadas e revisões de confiabilidade em produção de monólitos.
- **Quando NÃO usar:** Não espere que replicar contêineres de um monólito em camadas resolva gargalo de banco único compartilhado ou bug OOM determinístico.
- **Verificação:** Todas as camadas síncronas estão na mesma zona de rede de baixa latência, e seu MTTR medido + raio de impacto de OOM atendem aos SLAs do negócio?

### Trade-Offs e Erros Comuns
- **Banco relacional único + processo único vs. serviços distribuídos com isolamento de falhas** O banco monolítico oferece joins ACID simples e baixo custo operacional ($), mas sacrifica tolerância a falhas (um OOM derruba tudo) e prejudica disponibilidade com MTTR de 2–15+ minutos.
- [Erro comum] Mover Apresentação/Negócio para a nuvem deixando o Banco monolítico on-premises atrás de um link de alta latência.
- [Erro comum] Operar uma única instância de monólito em camadas sem réplicas com 15 minutos de tempo de inicialização.
- [Erro comum] Rodar relatórios pesados em memória na mesma heap das requisições web dos clientes.

### Links
- [applies] **scope-of-architecture-characteristics/sec-7-4-scoping-and-the-cloud**: A Seção 10.4 aplica a lente de nuvem do Capítulo 7 diretamente a monólitos em camadas, destacando limites de latência entre camadas.
- [relates-to] **architecture-styles-foundations/sec-9-3-monolithic-vs-distributed-fallacies**: Dividir camadas entre on-prem e nuvem aciona a Falácia #2 (Latência não é zero) em cada salto do fluxo.

- **Termos de busca:** layered data topologies relational database ORM cloud considerations on-premises latency common risks fault tolerance out of memory OOM MTTR startup time 2 minutes 15 minutes topologias de dados riscos comuns falta de memória

---

## §10.4 · Governança com ArchUnit, Topologias de Equipe, Notas da 2ª Edição e Quando Usar/Evitar (pp. 260–267)

> **Ideia simples:** A arquitetura em camadas conta com governança automatizada de primeira classe (ArchUnit Exemplo 10-1 usando sintaxe `..package..`) e funciona com todas as quatro Topologias de Equipe enquanto pequena — até o peso monolítico pressionar a equipe de Plataforma. Nas notas da 2ª Edição (Figura 10-6), brilha em Custo ($) e Simplicidade (5★), com Responsividade (3★) e Testabilidade (2★), mas marca 1★ em Modularidade, Manutenibilidade, Implantabilidade, Evoluibilidade, Escalabilidade, Elasticidade e Tolerância a Falhas — ideal para apps pequenos, prazos/orçamentos apertados e viabilidade de MVP (mantendo reuso mínimo e herança rasa), e ruim para sistemas grandes em crescimento.

**Governança (Seção 10.6, pp. 260–261):** Por ser tão difundida, ferramentas de teste estrutural nasceram voltadas para a Arquitetura em Camadas. O **Exemplo 10-1** apresenta a função de aptidão **ArchUnit** `layeredArchitecture()` (`..controller..`, `..service..`, `..persistence..` — onde os dois pontos `..` indicam propriedade do pacote), governando camadas fechadas e abertas automaticamente no CI.

**Topologias de Equipe (Seção 10.7, pp. 261–262, adição da 2ª Edição):** Diferente de outros estilos, um monólito em camadas pequeno convive com **todas as quatro Topologias de Equipe**: *Alinhadas ao Fluxo* conduzem a jornada única de ponta a ponta; *Capacitadoras* experimentam dentro de uma camada isolada (ex.: nova biblioteca de UI em Apresentação); *Subsistemas Complicados* conectam-se à Persistência para dados analíticos sem perturbar o fluxo; e *Plataforma* aproveita ferramentas maduras — até o **teto de crescimento monolítico** (conexões de banco, memória, concorrência) sobrecarregar a operação.

**Classificações da 2ª Edição (Seção 10.8, Figura 10-6, pp. 262–264):** Custo Global = **`$`**; Estrutural: Particionamento = `Técnico`, Quanta = **`1`**, Simplicidade = **`★★★★★` (5★)**, Modularidade = **`★` (1★)**; Engenharia: Manutenibilidade = **`★` (1★)**, Testabilidade = **`★★` (2★)** (2★ por permitir mocks/stubs por camada, mas mudanças de 3 linhas ainda desencorajam regressão completa), Implantabilidade = **`★` (1★)** (mudança de 3 linhas exige reimplantar todo o monólito agrupado com dezenas de outras alterações), Evoluibilidade = **`★` (1★)**; Operacional: Responsividade = **`★★★` (3★)** (via cache/multithreading, limitada por ausência de paralelismo inerente, camadas fechadas e Sinkhole), Escalabilidade = **`★` (1★)**, Elasticidade = **`★` (1★)**, Tolerância a Falhas = **`★` (1★)**. As notas de engenharia começam boas em sistemas pequenos e **degradam rapidamente conforme o código cresce**.

**Quando Usar / Evitar e Casos de Uso (Seções 10.8.1–10.9, pp. 264–267):** Use em apps pequenos/simples, prazos/orçamentos apertados, MVPs de **viabilidade** com pressão de investidores ou quando ainda se descobre o estilo definitivo — **dica prática (p. 265):** *mantenha reuso de código mínimo e hierarquias de herança rasas* para facilitar migração futura! Evite em sistemas grandes. Exemplos clássicos reais: **Sistemas Operacionais** (Linux/Windows: *Hardware → Núcleo/Kernel → Interface de Chamada de Sistema → Usuário*) e a **pilha OSI / TCP-IP** (*Física → Enlace → Rede/IP → Transporte/TCP → Aplicação SMTP/FTP/HTTP*).

### Princípio: Use Arquitetura em Camadas para Viabilidade Rápida e Barata — e Mantenha-a Migratória
- **Regra:** Use Arquitetura em Camadas quando custo ($), simplicidade (5★) e viabilidade de entrega dominarem; proteja camadas com ArchUnit/NetArchTest, minimize reuso acoplado, mantenha herança rasa e planeje migrar antes que o tamanho corroa os traços 1★.
- **Por que vale:** As forças da Arquitetura em Camadas (custo e simplicidade) evaporam conforme o sistema cresce; manter herança rasa e baixo reuso compartilhado preserva uma saída barata para Monólito Modular ou estilos distribuídos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Reproduz o Exemplo 10-1 do ArchUnit governando camadas Controller/Service/Persistence com sintaxe `..package..` (pp. 260–261).
- Avalia todas as quatro Topologias de Equipe (Alinhadas ao Fluxo, Capacitadoras, Subsistemas Complicados e Plataforma — destacando sobrecarga da plataforma conforme o monólito cresce) (pp. 261–262).
- Publica o quadro exato de classificações da 2ª Edição (Figura 10-6, p. 263): Custo $, Particionamento Técnico, 1 quantum, Simplicidade 5★, Modularidade 1★, Manutenibilidade 1★, Testabilidade 2★, Implantabilidade 1★, Evoluibilidade 1★, Responsividade 3★, Escalabilidade 1★, Elasticidade 1★, Tolerância a Falhas 1★ (pp. 262–264).
- Recomenda o estilo para apps pequenos, prazo/orçamento apertado e MVPs de viabilidade mantendo reuso mínimo e herança rasa para migração futura; cita SOs (Linux/Windows) e pilha OSI/TCP-IP como exemplos clássicos (pp. 264–267).

**Inferência:**
- Cruzar a Figura 10-6 diretamente com a Planilha Top 3 do Capítulo 5 torna a seleção objetiva: se QUALQUER item do Top 3 for Escalabilidade, Elasticidade, Tolerância a Falhas, Implantabilidade ou Modularidade (todos 1★ aqui), descarte Arquitetura em Camadas imediatamente.
- A dica da p. 265 de manter reuso mínimo e herança rasa evita acoplamento em classes-base profundas (`BaseServiceImpl`) que inviabilizariam extrair módulos de domínio no futuro.

*O checklist de saída de MVP abaixo é um exemplo criado operacionalizando as recomendações de herança rasa e governança ArchUnit da Seção 10.8.1.*

### Exemplo Prático (Criado): Construindo um MVP de Viabilidade em Camadas Sem Travar o Crescimento Futuro
- **Cenário:** Uma startup seed com 4 engenheiros tem 8 semanas para lançar um portal B2B de conformidade antes do demo day — viabilidade, baixo custo ($) e simplicidade são Top 3.
- **Implementação:** Escolha Arquitetura em Camadas intencionalmente para viabilidade da Fase 1, ative ArchUnit desde o dia 1 e aplique herança rasa + baixo reuso compartilhado como seguro de migração.

```text
Phase 1 ADR (Seed MVP — 8 weeks):
  - Chosen Style: 4-Layer Monolith (Cost $, Simplicity 5* matches Feasibility Top-3)
  - Governance: ArchUnit CI rule enforcing Closed Presentation/Business/Persistence
  - Migration Guardrails (p. 265):
      1. Max class inheritance depth <= 2 (no deep AbstractBaseEntity/BaseService trees)
      2. Avoid shared 'common-business-utils' dumping grounds; prefer small local copies
      3. Trigger to migrate to Modular Monolith / Service-Based:
         > 12 engineers OR deploy frequency blocked by > 25% rollback risk / > 5 min MTTR
```

- **Resultado:** A startup lança em 7 semanas, capta a Série A e migra suavemente para um Monólito Modular seis meses depois sem precisar desembaraçar hierarquias profundas de herança.

### Como Aplicar
1. Cruze suas Top 3 características direcionadoras com as notas da 2ª Edição na Figura 10-6 antes de optar por Arquitetura em Camadas.
2. Se Custo ($), Simplicidade (5★) e Viabilidade vencerem, conecte ArchUnit (Java) ou NetArchTest (.NET) no CI desde o dia 1 (Exemplo 10-1).
3. Aplique duas regras de código migratórias: mínimo reuso acoplado entre funcionalidades e árvores de herança rasas (p. 265).
4. Defina gatilhos explícitos de crescimento (tamanho do time, MTTR > 5 min, risco de lote de deploy) para evoluir para um estilo mais modular.
- **Onde usar:** MVPs seed, ferramentas internas pequenas, provas de viabilidade de prazo curto e linhas de base educacionais.
- **Quando NÃO usar:** Grandes plataformas corporativas, sistemas de alta escala/elasticidade, produtos com múltiplos squads exigindo deploys diários independentes ou serviços críticos tolerantes a falhas.
- **Verificação:** Nenhuma das suas Top 3 características recebe 1★ na Figura 10-6, e você possui função de aptidão de camadas automatizada mais gatilhos claros de migração?

### Trade-Offs e Erros Comuns
- **Começar com Arquitetura em Camadas pela viabilidade imediata do MVP vs. investir desde o início em Monólito Modular** A Arquitetura em Camadas entrega o menor custo inicial ($) e a maior simplicidade imediata (5★), acelerando lançamentos sob pressão de prazo — assumindo o custo de refatoração ou reescrita futura caso o produto cresça muito.
- [Erro comum] Manter uma Arquitetura em Camadas depois que cresceu muito além de pequeno/simples perguntando-se por que mudanças de 3 linhas levam semanas para testar e implantar.
- [Erro comum] Construir hierarquias de herança de 6 níveis e alto reuso compartilhado em um MVP temporário em camadas, travando a migração futura.
- [Erro comum] Ignorar governança com ArchUnit/NetArchTest mesmo a Arquitetura em Camadas tendo o melhor suporte nativo de funções de aptidão de todos os estilos.

### Links
- [reuses] **measuring-and-governing-architecture-characteristics/sec-6-4-layer-governance-chaos-and-checklists**: O Exemplo 10-1 reutiliza diretamente a função de aptidão ArchUnit do Exemplo 6-4 do Capítulo 6 para governar camadas Fechadas vs. Abertas.
- [applies] **architecture-styles-foundations/sec-9-4-team-topologies-and-sweet-spots**: A Seção 10.7 é o primeiro capítulo da Parte II a aplicar as quatro Topologias de Equipe de Skelton e Pais (Capítulo 9) a um estilo concreto.

- **Termos de busca:** archunit example 10-1 layered architecture team topologies star ratings figure 10-6 overall cost simplicity 5 stars responsiveness 3 stars testability 2 stars scalability elasticity fault tolerance 1 star feasibility shallow inheritance OS layers OSI TCP IP classificações arquitetura em camadas

---

## Todas as 6 Figuras Inspecionadas (Redesenhos Originais)

### Figure 10-1 (p. 252, PDF 252) — Camadas Lógicas Padrão no Estilo de Arquitetura em Camadas
- **O que mostra:** Um bloco monolítico empilhado horizontalmente nas quatro camadas lógicas padrão: Presentation layer, Business layer, Persistence layer e Database layer.
- **Como ler:** Leia de cima para baixo da Apresentação voltada ao usuário pelas regras de Negócio e mapeamento de Persistência até o Banco de Dados.
- **Insight:** A arquitetura em camadas alcança separação técnica limpa agrupando componentes horizontalmente por função técnica em vez de domínio de negócio.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-10-1.svg

```text
  +-------------------------+
  |   Presentation layer    |
  |     Business layer      |
  |    Persistence layer    |
  |     Database layer      |
  +-------------------------+
```

### Figure 10-2 (p. 253, PDF 253) — Variantes da Topologia Física (Implantação) na Arquitetura em Camadas
- **O que mostra:** Três opções físicas de implantação: Variante 1 implanta Apresentação+Negócio+Persistência juntos sobre Banco externo; Variante 2 separa Apresentação, junta Negócio+Persistência e separa Banco; Variante 3 empacota todas as quatro camadas juntas (banco embarcado/em memória para mobile/on-prem).
- **Como ler:** Compare os contêineres externos nas três colunas: as camadas lógicas permanecem idênticas enquanto o empacotamento físico se adapta às restrições.
- **Insight:** Mesmo separando fisicamente a Apresentação (Variante 2), a Arquitetura em Camadas permanece com 1 quantum arquitetural pois tudo converge para um banco monolítico.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-10-2.svg

```text
  Variant 1: [Pres|Biz|Pers] -> [DB]
  Variant 2: [Pres] -> [Biz|Pers] -> [DB]
  Variant 3: [Pres|Biz|Pers|DB]  (All-in-one / mobile / on-prem)
```

### Figure 10-3 (p. 255, PDF 255) — Camadas Fechadas Dentro de uma Arquitetura em Camadas
- **O que mostra:** Uma Requisição avançando estritamente uma camada por vez por quatro camadas Fechadas (Presentation → Business → Persistence → Database) sem pular nenhum nível.
- **Como ler:** Note cada selo `Closed` à direita: cada seta descendente para na camada imediatamente adjacente, preservando Camadas de Isolamento.
- **Insight:** Camadas fechadas garantem que mudanças internas (ou substituição completa como trocar um framework de UI) não se propaguem para camadas não adjacentes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-10-3.svg

```text
  Request -> [ Presentation layer | Closed ]
                 v
             [ Business layer     | Closed ]
                 v
             [ Persistence layer  | Closed ]
                 v
             [ Database layer     | Closed ]
```

### Figure 10-4 (p. 257, PDF 257) — Objetos Compartilhados na Camada de Negócio (Desafio de Governança)
- **O que mostra:** Componentes utilitários compartilhados (datas/strings/auditoria/logging) na base da camada Fechada de Negócio, com seta pontilhada vermelha mostrando Apresentação acessando-os por já ter acesso a Negócio.
- **Como ler:** Siga a seta curva vermelha à esquerda: como componentes de Negócio e Compartilhados moram na mesma camada, impedir Apresentação de acessá-los é difícil de governar.
- **Insight:** Políticas arquiteturais que contradizem a topologia das camadas são frágeis — reestruture as camadas para que a topologia imponha a regra automaticamente.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-10-4.svg

```text
  [ Presentation component | Presentation layer (Closed) ]
     |  (red leak!)
     |  +--> [ Business components ]    [ Business layer (Closed) ]
     +-----> [ Shared components   ]
             [ Persistence layer (Closed) ]
             [ Database layer    (Closed) ]
```

### Figure 10-5 (p. 258, PDF 258) — Adicionando uma Camada Aberta de Serviços Abaixo da Camada de Negócio Fechada
- **O que mostra:** Uma pilha de cinco camadas inserindo uma camada Aberta de Serviços contendo Componentes compartilhados entre Negócio Fechada e Persistência Fechada — bloqueando Apresentação (`✕`) enquanto permite a Negócio chamar Serviços (seta sólida) ou contorná-la até Persistência (seta pontilhada).
- **Como ler:** Leia ambos os lados: o `✕` vermelho à esquerda mostra Negócio Fechada bloqueando Apresentação; à direita, setas sólida e pontilhada mostram Serviços Aberta permitindo uso ou bypass por Negócio.
- **Insight:** Combinar camadas Fechadas no fluxo principal com uma camada Aberta de Serviços resolve controle de acesso estruturalmente sem forçar passagens desnecessárias.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-10-5.svg

```text
  [ Presentation layer | Closed ] --X-- (blocked from Services)
  [ Business layer     | Closed ] --+--(solid)-> [ Services (Open) ]
                                    +--(dashed)->[ Persistence (Closed) ]
                                                 [ Database (Closed) ]
```

### Figure 10-6 (p. 263, PDF 263) — Classificações das Características da Arquitetura em Camadas (2ª Edição)
- **O que mostra:** A tabela exata de estrelas da 2ª Edição: Custo global ($), Particionamento Técnico, 1 quantum, Simplicidade (5★), Modularidade (1★), Manutenibilidade (1★), Testabilidade (2★), Implantabilidade (1★), Evoluibilidade (1★), Responsividade (3★), Escalabilidade (1★), Elasticidade (1★) e Tolerância a falhas (1★).
- **Como ler:** Percorra as estrelas nos grupos Estrutural, Engenharia e Operacional: a força concentra-se exclusivamente em Custo ($) e Simplicidade (5★), com Responsividade (3★) e Testabilidade (2★) moderadas.
- **Insight:** O placar da 2ª Edição torna o ponto ideal inequívoco: apps pequenos, simples e baratos de lançar — não sistemas grandes escaláveis, tolerantes a falhas ou de evolução contínua.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-10-6.svg

```text
  Cost: $ | Partition: Technical | Quanta: 1
  Simplicity: ***** (5) | Responsiveness: *** (3) | Testability: ** (2)
  Modularity / Maintainability / Deployability / Evolvability /
  Scalability / Elasticity / Fault tolerance: * (1)
```
