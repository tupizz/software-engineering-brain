# SAHP Capítulo 14: Gerenciando Dados Analíticos

- **Livro:** Arquitetura de Software: As Partes Difíceis (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edição:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Páginas:** pp. 381–398 (PDF 399–416)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts/ch14-managing-analytical-data
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 11/18 extracted

> **Resumo direto:** O Capítulo 14 aplica análise de trade-offs a arquiteturas de dados analíticos, contrastando padrões centralizados tecnicamente particionados — Data Warehouse (ETL Star Schema) e Data Lake (ELT sob demanda) — com o Data Mesh particionado por domínio de Zhamak Dehghani (quatro princípios, Data Product Quanta Source-Aligned/Aggregate/Fit-for-Purpose, regras de quantum cooperativo usando Parallel ou Anthology Sagas), culminando no Tickets DPQ, Experts Supply DPQ e ADR-14 da Sysops Squad.

## §14.1 · Abordagens Anteriores: Data Warehouse (Star Schema) e Data Lake (381–389)

> **Ideia simples:** Dados analíticos e operacionais servem a propósitos fundamentalmente diferentes, mas ambas as soluções tradicionais — o Data Warehouse ('extrair, transformar, carregar' em um Star Schema central) e o Data Lake ('extrair, carregar, transformar sob demanda' em um repositório bruto central) — particionam dados tecnicamente em vez de por domínio de negócio. Ambas afastam os dados de seus donos de domínio, gerando pipelines de ETL frágeis, gargalos organizacionais, relações difíceis de descobrir e riscos de conformidade com PII.

Na abertura do capítulo (terça-feira, 31 de maio, 13:23), Dana (arquiteta de dados) pergunta a Logan como a Sysops Squad voltará a unir os bancos recém-separados dos microsserviços para planejamento preditivo, ciência de dados e analytics. A divisão entre dados operacionais (OLTP) e analíticos existe desde que sistemas cliente/servidor separaram aplicação e banco em rede, tornando desejáveis consultas históricas enquanto agregações pesadas ameaçavam cargas transacionais.

**O Data Warehouse (pp. 382–385):** Projetado em torno de ETL centralizado (extrair, transformar, carregar) de bancos relacionais para um repositório analítico dedicado. Suas sete características principais são: (1) dados extraídos de múltiplas fontes; (2) transformados em um esquema único — tipicamente um **Star Schema** (modelo dimensional que separa **fatos** quantificáveis, como valor/hora, tempo de reparo e distância ao cliente, de **dimensões** descritivas, como especialidades, nomes e locais de loja, deliberadamente desnormalizado para agregações rápidas, cubos de dados e consultas multidimensionais); (3) carregados regularmente no warehouse; (4) análise feita diretamente na computação do warehouse; (5) operado por analistas de dados que precisam duplicar conhecimento de domínio; (6) gerando relatórios e dashboards de BI; (7) via interface estilo SQL. Apesar da consolidação centralizada e do isolamento dedicado (Tabela 14-1, p. 385), warehouses sofrem de seis grandes falhas: **fragilidade de integração** (mudanças de esquema no domínio quebram pipelines de importação), **particionamento extremo do conhecimento de domínio** (sobreposição apenas parcial entre desenvolvedores, arquitetos, DBAs e cientistas de dados), **complexidade** (ecossistema separado porém fortemente acoplado), **funcionalidade limitada para o propósito** (custo alto sem entregar novos relatórios pedidos), **gargalos de sincronização** (convergência impactando sistemas operacionais) e **diferenças entre contratos operacionais e analíticos** rígidas nos pipelines.

**O Data Lake (pp. 386–389):** Popularizado com a ascensão dos microsserviços (destacando o post de Martin Fowler em 2015 citado na p. 386), o Data Lake levou o pêndulo ao extremo oposto: invertendo 'transformar e carregar' para **'carregar e transformar'** (transformação reativa sob demanda em vez de Star Schemas antecipados, atendendo melhor modelos de ML que precisam de dados semibrutos). Suas três características são: dados extraídos em forma nativa/bruta (ou snapshots colunares), carregados em nuvem via dumps regulares e consumidos por cientistas de dados que descobrem e combinam os conjuntos ad hoc. A Tabela 14-2 (p. 388) resume seus trade-offs — menos estrutura, menos transformação prévia e melhor adequação a arquiteturas distribuídas vs. dificuldade de entender relacionamentos e transformações ad hoc necessárias. Crucialmente, o Data Lake ainda falha em três pontos estruturais: **dificuldade de descoberta de ativos** (relacionamentos de domínio evaporam no lago sem estrutura), **PII e dados sensíveis** (cruzar dumps brutos distintos pode violar leis de privacidade) e **particionamento técnico em vez de por domínio**, mantendo pipelines frágeis de limpeza, gargalos de qualidade a jusante e dados obsoletos (staleness) pelo processamento em lote.

### Princípio: Evite Particionamento Técnico Que Arranca Dados Analíticos de Seu Contexto de Domínio
- **Regra:** Reconheça que tanto Data Warehouses centralizados (ETL) quanto Data Lakes centralizados (ELT) particionam dados tecnicamente em vez de por domínio, recriando inevitavelmente fragilidade de pipelines, atrito de descoberta e riscos de governança de PII em arquiteturas de microsserviços.
- **Por que vale:** Os donos de domínio detêm o contexto semântico exato — incluindo intenção de esquema e sensibilidade de PII — necessário para transformar e publicar dados analíticos com segurança; mover cópias brutas ou remoldadas para um silo técnico central força analistas distantes a fazer engenharia reversa do domínio.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- O Data Warehouse extrai dados operacionais de várias fontes, transforma em um único Star Schema desnormalizado (fatos como valor/hora, tempo de reparo, distância ao cliente; dimensões como especialidades, nomes, lojas) e serve dashboards de BI via interfaces estilo SQL (pp. 382–384).
- Trade-offs do Data Warehouse (Tabela 14-1, p. 385): consolidação centralizada e isolamento analítico dedicado vs. particionamento extremo do conhecimento de domínio, fragilidade de integração, complexidade e funcionalidade limitada para o propósito (além de gargalos de sincronização e diferenças de contrato operacional vs. analítico descritos no texto).
- O Data Lake inverte 'transformar e carregar' para 'carregar e transformar' (referenciando o post de Martin Fowler de 2015, p. 386), adaptando-se melhor a modelos de ML e arquiteturas distribuídas, mas ainda sofre com difícil descoberta de ativos, riscos de cruzamento de PII/privacidade, particionamento técnico, pipelines frágeis de limpeza, gargalos de qualidade a jusante e staleness de dados em lote (Tabela 14-2, pp. 386–389).

**Inferência:**
- Note que Data Warehouse e Data Lake representam extremos opostos do momento de aplicação de esquema (schema-on-write vs. schema-on-read), mas compartilham exatamente a mesma causa raiz arquitetural: particionamento técnico centralizado divorciado da propriedade de domínio.

*Os exemplos de fatos e dimensões de Star Schema da Sysops Squad (valor/hora, tempo de reparo, distância ao cliente vs. especialidades, nomes, lojas) foram extraídos diretamente do quadro 'The Star Schema' na p. impressa 384 (p. PDF 402).*

### Exemplo Prático (Criado): Diagnóstico de Star Schema da Sysops Squad vs. Data Lake Centralizado
- **Cenário:** Dana e Logan avaliam se os microsserviços recém-decompostos da Sysops Squad devem alimentar um Data Warehouse centralizado ou um Data Lake centralizado para suportar planejamento preditivo de especialistas e modelos de ML (pp. 381–389).
- **Implementação:** Um Star Schema extrairia fatos da Sysops (`hourly_rate`, `time_to_repair`, `distance_to_client`) e dimensões (`squad_specialties`, `expert_names`, `store_locations`) via pipelines ETL frágeis que quebram quando os esquemas dos serviços evoluem e prejudicam casos de ML. Um Data Lake evita a rigidez prévia do Star Schema, mas despeja tabelas brutas em um repositório central onde PII pode ser cruzado e os relacionamentos de domínio desaparecem.

```text
Centralized Analytical Patterns Compared (pp. 382–389):
1) Data Warehouse (ETL — Transform then Load, Technical Partitioning)
   [Service DBs] --ETL/Star Schema--> [Warehouse: Facts(rate, repair_time, dist) + Dims(skills, names, stores)] --> [BI Analysts]
   Fails on: brittle ETL pipelines, domain-knowledge split, ML raw-data needs, sync bottlenecks.

2) Data Lake (ELT — Load then Transform on Demand, Technical Partitioning)
   [Service DBs] --Raw Dumps--> [Central Data Lake] --Ad Hoc Transform--> [Data Scientists / ML]
   Fails on: asset discovery friction, PII privacy stitching risk, cleansing bottlenecks, batch staleness.
```

- **Resultado:** Ambos os padrões centralizados contradizem a arquitetura de microsserviços particionada por domínio da Sysops Squad, motivando uma abordagem descentralizada e alinhada ao domínio: Data Mesh.

### Como Aplicar
1. 1. Separe cargas operacionais OLTP de cargas analíticas/ML para que agregações pesadas nunca degradem transações em produção.
2. 2. Audite se sua arquitetura analítica está particionada tecnicamente (time central de ETL/ELT distante dos times de domínio) ou particionada por domínio.
3. 3. Considere Data Warehouse apenas quando esquemas forem estáveis/monolíticos e as saídas principais forem dashboards SQL de BI previsíveis.
4. 4. Se operar microsserviços particionados por domínio com evolução ativa de esquemas, treinamento de ML e forte conformidade de PII, trate as limitações do Data Warehouse e Data Lake como direcionadores para o Data Mesh.
- **Onde usar:** Comparação de arquiteturas de dados analíticos em migrações de monólito para microsserviços ou diagnóstico do porquê times centrais de BI/data lake viraram gargalos organizacionais.
- **Quando NÃO usar:** Não force um Data Warehouse centralizado tradicional sobre microsserviços de evolução rápida com cargas de ML, nem despeje tabelas brutas com PII em um Data Lake sem governança.
- **Verificação:** Regras de propriedade e anonimização de PII são aplicadas pelo domínio de origem antes da exposição analítica. Mudanças de esquema analítico não exigem deploys sincronizados entre serviços operacionais não relacionados e uma equipe central de ETL.

### Trade-Offs e Erros Comuns
- **Data Warehouse (ETL Star Schema) vs. Data Lake (ELT Carregar-e-Transformar)?** Data Warehouse (Tabela 14-1): Consolidação centralizada e silo analítico isolado vs. particionamento extremo de conhecimento de domínio, fragilidade de integração, complexidade e funcionalidade limitada. Data Lake (Tabela 14-2): Menos estruturado, menos transformação antecipada e melhor adequação a arquiteturas distribuídas vs. dificuldade de entender relacionamentos e transformações ad hoc necessárias (além de riscos de PII e staleness).
- [Erro comum] Presumir que trocar um Data Warehouse por um Data Lake resolve o acoplamento de domínio — ambos continuam tecnicamente particionados e deixam em aberto problemas de PII e descoberta.
- [Erro comum] Ignorar como pipelines de sincronização em lote se acoplam de volta aos bancos operacionais e introduzem dados analíticos defasados.

### Links
- [extends] **fundamentos-arq/ch02-architectural-thinking**: Aplica o trade-off de particionamento técnico vs. de domínio do FSA2 diretamente a repositórios analíticos (Warehouse e Lake vs. dados de domínio).
- [connects] **ai-engineering/ch08-dataset-engineering**: Conecta-se à engenharia de datasets de AI Engineering: modelos de ML exigem dados contextualizados pelo domínio e governados quanto a PII.

- **Termos de busca:** Data Warehouse Star Schema facts dimensions ETL Data Lake ELT Martin Fowler technical partitioning domain partitioning PII staleness analytical operational data

---

## §14.2 · Data Mesh, os Quatro Princípios, Data Product Quantum (DPQ) e Regras de Acoplamento (389–394)

> **Ideia simples:** Data Mesh (criado por Zhamak Dehghani) traz o desacoplamento orientado a domínios e a ortogonalidade de sidecars para dados analíticos por meio de quatro princípios sociotécnicos: propriedade de dados pelo domínio, dados como produto, plataforma de dados self-serve e governança computacional federada. Seu bloco arquitetural central é o Data Product Quantum (DPQ) — um quantum cooperativo operacionalmente independente, pareado fortemente ao seu serviço de domínio via consistência eventual assíncrona (Parallel ou Anthology Saga) e exposto de forma frouxa aos consumidores analíticos.

Inspirado em microsserviços orientados a domínio, service meshes e no padrão Sidecar para acoplamento ortogonal (Capítulo 8, pp. 234–238), Zhamak Dehghani definiu **Data Mesh** como 'uma abordagem sociotécnica para compartilhar, acessar e gerenciar dados analíticos de maneira descentralizada', alinhando arquitetura e propriedade aos domínios de negócio para consumo ponto a ponto (relatórios, treinamento de ML, insights) sem o gargalo de um warehouse ou lake centralizado (p. 389).

O Data Mesh apoia-se em **quatro princípios fundamentais (pp. 389–390)**: (1) **Propriedade de dados pelo domínio (Domain ownership of data)** — os dados são detidos e compartilhados ponto a ponto pelos domínios que os originam ou consomem em primeira classe, sem time central de dados; (2) **Dados como produto (Data as a product)** — os domínios entregam dados descobríveis, compreensíveis, oportunos, seguros e de alta qualidade com métricas de produto, concretizados arquiteturalmente pelo **Data Product Quantum (DPQ)**; (3) **Plataforma de dados self-serve (Self-serve data platform)** — capacidades de plataforma permitem criação declarativa de DPQs, descoberta/busca na malha, linhagem de dados e grafos de conhecimento; (4) **Governança computacional federada (Computational federated governance)** — um modelo federado de donos de produtos de dados define políticas globais de conformidade, segurança, privacidade, qualidade e interoperabilidade automatizadas como código e executadas por um **sidecar embarcado fornecido pela plataforma** em cada DPQ no ponto de leitura/escrita.

**Data Product Quantum (DPQ) e Quanta Cooperativos (pp. 390–393):** Dentro de um domínio de negócio (Figura 14-1, p. 391), o DPQ fica adjacente ao microsserviço operacional (`Service Alpha`), contendo seu próprio código e banco analítico para ser operacionalmente independente, porém fortemente alinhado ao domínio. O livro lista três tipos de DPQ (pp. 391–392): **Source-aligned (nativo)** (expõe dados analíticos pelo microsserviço colaborador), **Aggregate DPQ** (agrega múltiplas entradas síncrona ou assincronamente) e **Fit-for-purpose DPQ** (feito sob medida para relatórios, BI ou ML específicos). Cada DPQ atua como um **quantum cooperativo (cooperative quantum)** (Figura 14-2, p. 392): operacionalmente separado de seu serviço cooperador, comunicando-se via **comunicação assíncrona e consistência eventual** com **contrato interno estrito (Tight)**, enquanto oferece **contratos frouxos (Loose)** (SQL síncrono ou streams assíncronos) aos Analytics Quanta a jusante — espelhando como serviços operacionais se ligam ortogonalmente via sidecars (`circuit breaker`, `Logging`, `monitoring`) ao `Service plane`.

**Regras de Acoplamento e Trade-Offs (pp. 393–394):** Para operar, o **Analytics Quantum** a jusante possui **acoplamento estático de quantum (static quantum coupling)** com os Data Product Quanta individuais dos quais precisa para obter informações (fazendo chamadas síncronas via SQL ou assíncronas conforme a requisição, p. 393); da mesma forma, como relatórios analíticos são requisito do sistema, cada DPQ e seu transporte pertencem ao acoplamento estático, permanecendo ortogonais a mudanças internas do serviço. Dinamicamente, o data sidecar/DPQ **deve SEMPRE usar um padrão de saga assíncrono e eventualmente consistente** — especificamente **Parallel Saga(aeo)** (p. 346) ou **Anthology Saga(aec)** (p. 349) — e **nunca** exigir transação atômica síncrona para manter dados operacionais e analíticos sincronizados, o que destruiria o desacoplamento ortogonal e degradaria as características operacionais. A Tabela 14-3 (p. 394) lista os trade-offs do Data Mesh: altamente adequado a microsserviços, segue práticas modernas de arquitetura/engenharia, entrega excelente desacoplamento operacional/analítico e permite evolução frouxa das capacidades analíticas — ao custo de exigir coordenação contratual com o DPQ e exigir comunicação assíncrona com consistência eventual.

### Princípio: Desacople Dados Operacionais e Analíticos via DPQs Cooperativos Usando Apenas Consistência Eventual Assíncrona
- **Regra:** Pareie cada microsserviço de domínio a um Data Product Quantum operacionalmente independente (quantum cooperativo) alimentado estritamente de forma assíncrona com consistência eventual (Parallel Saga ou Anthology Saga) — fortemente acoplado dentro do domínio, fracamente acoplado a consumidores analíticos externos e governado por sidecars de política embarcados pela plataforma.
- **Por que vale:** Transações síncronas ou atômicas entre bancos operacionais e repositórios analíticos destroem o isolamento operacional dos microsserviços; DPQs cooperativos preservam propriedade de domínio, controle de PII e contexto de esquema enquanto protegem os SLAs operacionais.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- O Data Mesh baseia-se em quatro princípios: Propriedade de dados pelo domínio, Dados como produto, Plataforma de dados self-serve e Governança computacional federada (com sidecars embarcados da plataforma executando políticas na leitura/escrita) (pp. 389–390).
- Três tipos de DPQ: Source-aligned (nativo), Aggregate DPQ e Fit-for-purpose DPQ (pp. 391–392).
- Um DPQ é um quantum cooperativo: operacionalmente independente, comunicando-se com seu serviço de domínio via consistência eventual assíncrona com contrato estrito, e expondo contrato frouxo ao Analytics Quantum (Figs. 14-1 e 14-2, pp. 391–393).
- Do ponto de vista de acoplamento dinâmico, um data sidecar deve SEMPRE implementar Parallel Saga(aeo) (p. 346) ou Anthology Saga(aec) (p. 349) — nunca exigir sincronia transacional entre dados operacionais e analíticos (p. 393).
- A Tabela 14-3 (p. 394) lista quatro vantagens e duas desvantagens do Data Mesh.

**Inferência:**
- Note o pequeno erro tipográfico 'Aggregate DQP' no livro impresso na p. 391 (e 'DQP' na p. 395); trata-se do mesmo conceito Data Product Quantum (DPQ) definido na p. 390.

*Todas as definições, os quatro princípios, os três tipos de DPQ, as regras de quantum cooperativo, as referências de saga (Parallel Saga / Anthology Saga) e as linhas da Tabela 14-3 vêm diretamente das pp. impressas 389–394 (pp. PDF 407–412).*

### Exemplo Prático (Criado): Arquitetura de Quantum Cooperativo: Serviços Alpha/Beta + DPQs + Analytics Quantum (Figs. 14-1 e 14-2)
- **Cenário:** Dois microsserviços particionados por domínio (`Service Alpha` e `Beta Service`) precisam expor dados analíticos a um `Analytics Quantum` sem compartilhar bancos operacionais nem degradar SLAs operacionais (pp. 391–393).
- **Implementação:** Cada domínio implanta um DPQ operacionalmente independente (`Alpha DPQ`, `Beta DPQ`) dentro de sua fronteira de domínio. Cada serviço envia atualizações assincronamente (Parallel ou Anthology Saga) ao seu DPQ cooperativo por um contrato interno Tight; enquanto isso, preocupações operacionais transversais (`circuit breaker`, `Logging`, `monitoring`) ficam isoladas no Sidecar ligado ao Service Plane. O Analytics Quantum lê de `Alpha DPQ` e `Beta DPQ` por contratos Loose (SQL síncrono ou streams assíncronos).

```text
Data Mesh Cooperative Quantum Topology (Fig. 14-2, p. 392):
                    [ Analytics Quantum (code + DB) ]
                      ^                           ^
             Loose (sync/async)           Loose (sync/async)
                      v                           v
  +--- Domain Alpha -----------+   +--- Domain Beta ------------+
  | [Alpha DPQ] <--Tight/Async-|   |-Tight/Async--> [Beta DPQ]  |
  |                [Svc Alpha] |   | [Beta Svc]                 |
  |                [Sidecar]---+-->| Service Plane <--[Sidecar] |
  +----------------------------+   +----------------------------+
  Dynamic coupling rule (p. 393): DPQ feed MUST be Parallel Saga(aeo) or Anthology Saga(aec).
```

- **Resultado:** Preserva a propriedade de domínio, isola consultas analíticas do tráfego OLTP e permite que serviços operacionais e analytics a jusante evoluam independentemente.

### Como Aplicar
1. 1. Alinhe a propriedade analítica aos domínios de negócio: cada time de domínio detém tanto seus microsserviços operacionais quanto seus DPQs source-aligned.
2. 2. Estruture uma plataforma de dados self-serve oferecendo criação declarativa de DPQs, catálogo de descoberta, linhagem e sidecars embarcados de governança computacional.
3. 3. Conecte cada microsserviço ao seu DPQ cooperativo estritamente de forma assíncrona com consistência eventual (Parallel Saga ou Anthology Saga) — nunca sincronia atômica.
4. 4. Publique contratos analíticos frouxos e bem definidos (snapshots diários, streams de eventos ou portas SQL) em cada DPQ e componha Aggregate / Fit-for-purpose DPQs para BI ou ML entre domínios.
- **Onde usar:** Arquiteturas distribuídas modernas (especialmente microsserviços) com transacionalidade bem contida, fronteiras claras de domínio e demandas crescentes de BI/ML entre domínios.
- **Quando NÃO usar:** Evite Data Mesh quando dados analíticos e operacionais precisarem ficar estritamente sincronizados em tempo real o tempo todo, ou em organizações monolíticas pequenas sem maturidade de domínio de microsserviços nem investimento em plataforma.
- **Verificação:** Cada DPQ de domínio usa ingestão assíncrona com consistência eventual (Parallel Saga ou Anthology Saga) sem acoplamento transacional síncrono ao serviço operacional. Políticas de governança computacional (PII, controle de acesso, interoperabilidade, qualidade) executam automaticamente no sidecar do DPQ gerenciado pela plataforma.

### Trade-Offs e Erros Comuns
- **Particionamento Técnico Centralizado (Warehouse/Lake) vs. Data Mesh Particionado por Domínio?** Vantagens (Tabela 14-3): Altamente adequado para arquiteturas de microsserviços; Segue princípios modernos de arquitetura e práticas de engenharia; Permite excelente desacoplamento entre dados analíticos e operacionais; Contratos bem formados permitem evolução fracamente acoplada de capacidades analíticas. Desvantagens (Tabela 14-3): Exige coordenação contratual com o data product quantum; Exige comunicação assíncrona e consistência eventual.
- [Erro comum] Tentar manter um DPQ em sincronia atômica/síncrona com seu serviço operacional, quebrando o desacoplamento ortogonal e arrastando falhas analíticas para transações ao vivo.
- [Erro comum] Tratar Data Mesh apenas como implantação tecnológica sem a plataforma self-serve sociotécnica e o conselho de governança computacional federada.

### Links
- [extends] **arch-hard-parts/ch08-reuse-patterns**: Estende o padrão Sidecar e acoplamento ortogonal de Service Mesh do Cap. 8 para o Data Product Quantum e sidecars de governança do Data Mesh.
- [connects] **arch-hard-parts/ch12-transactional-sagas**: Determina explicitamente Parallel Saga(aeo) ou Anthology Saga(aec) do Cap. 12 para todo fluxo de DPQ, isolando SLAs operacionais de analytics.

- **Termos de busca:** Data Mesh Zhamak Dehghani four principles domain ownership data as a product self-serve data platform computational federated governance DPQ Data Product Quantum source-aligned aggregate fit-for-purpose cooperative quantum Parallel Saga Anthology Saga

---

## §14.3 · Saga da Sysops Squad: Data Mesh, Experts Supply DPQ e ADR-14 (Snapshots Diários Tudo-ou-Nada) (394–397)

> **Ideia simples:** A Sysops Squad aplica Data Mesh incrementalmente para viabilizar o planejamento preditivo de oferta de especialistas por habilidades e geografias. No Domínio de Ticket Management, Ticket Maintenance e Ticket Assignment mantêm cada qual seu DPQ nativo alimentando um Tickets DPQ agregado (expondo snapshots diários em arquivo e tabulares); a jusante, um novo Experts Supply DPQ agrega fluxos assíncronos de Experts, Tickets Data e Surveys DPQs para treinar um app de previsão em ML e gerar relatórios de tendência — protegido pela regra tudo-ou-nada do ADR-14 e por duas funções de aptidão concretas.

Na cena final da saga Sysops Squad (sexta-feira, 10 de junho, 09:55, pp. 394–397), Logan, Dana e Addison projetam uma capacidade orientada a dados para **planejamento de oferta de especialistas** (prever demanda de habilidades por localização geográfica ao longo do tempo para orientar recrutamento e treinamento). Em vez de construir um warehouse monolítico antecipado, a Sysops Squad adota Data Mesh incrementalmente: cada novo microsserviço inclui um DPQ source-aligned mantido por seu time de domínio.

No **Ticket Management Business Domain (Figura 14-3, p. 395)**, `Ticket Maintenance` e `Ticket Assignment` mantêm cada um seu DPQ nativo cooperativo (fluxos assíncronos `Tickets completed` e `Tickets assigned`) que alimentam um **Tickets DPQ** agregado — um quantum próprio que expõe duas saídas analíticas: **All tickets daily file snapshot** e **All tickets daily tabular snapshot**. Paralelamente, o **time de plataforma de data mesh** fornece descoberta self-serve, criação de DPQs, monitoramento contínuo de disponibilidade/governança e atualizações uniformes dos sidecars orientadas por um **grupo global de governança federada** (donos de produtos de dados de domínio + especialistas de segurança, jurídico, risco e compliance + donos de produto da plataforma).

Para alimentar a previsão de oferta de especialistas, Addison projeta o novo **Experts Supply DPQ (Figura 14-4, p. 396)**, cujo primeiro produto de dados (`supply recommendations`) treina um **app de ML de previsão de demanda de especialistas (Experts demand forecast ML app)** e gera um **relatório de análise de tendências de habilidades (Experts' skill set trend analysis report)** a partir de entradas assíncronas de três DPQs existentes: **Tickets DPQ** (visão de longo prazo de chamados abertos/resolvidos), **User Maintenance / Experts DPQ** (snapshots diários de perfis de especialistas) e **Surveys DPQ** (log de pesquisas de clientes).

Logan aponta um modo de falha analítico sutil: e se um DPQ alimentador perder mensagens durante parte de um dia? Dana confirma que **nenhum dado para um dia é muito melhor do que dados incompletos**, pois tráfego parcial aparenta falsamente queda de demanda e distorce a análise de tendências; um dia vazio pode ser isentado desde que raro. Addison registra esse invariante no **ADR-14 (p. 397)** com duas **funções de aptidão** automatizadas: (1) **Complete daily snapshot** — checar timestamps das mensagens recebidas e marcar o dia como isento se qualquer lacuna exceder **um minuto** dado o volume típico; (2) **Função de aptidão de contrato orientado ao consumidor (CDC)** entre Ticket DPQ e Expert Supply DPQ para que a evolução interna do Ticket Domain nunca quebre silenciosamente o Experts Supply DPQ.

### Princípio: Prefira Isentar um Período Analítico Ausente a Ingerir Dados Silenciosamente Incompletos
- **Regra:** Proteja DPQs analíticos e de ML contra distorções usando ADRs explícitos de completude tudo-ou-nada e funções de aptidão automatizadas de lacuna de timestamps mais Contratos Orientados ao Consumidor, em vez de permitir que fluxos parciais enviesem previsões silenciosamente.
- **Por que vale:** Lacunas de dados ausentes parecem indistinguíveis de quedas reais de demanda em modelos estatísticos e de ML se não forem detectadas e excluídas automaticamente; funções de aptidão CDC preservam ao mesmo tempo o acoplamento frouxo enquanto domínios a montante evoluem.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- A Figura 14-3 (p. 395) mostra o Ticket Management Business Domain com Ticket Maintenance + DPQ nativo (`Tickets completed`) e Ticket Assignment + DPQ nativo (`Tickets assigned`) alimentando o Tickets DPQ agregado, que publica 'All tickets daily file snapshot' e 'All tickets daily tabular snapshot'.
- A Figura 14-4 (p. 396) mostra o Experts Supply DPQ consumindo entradas assíncronas de Experts DPQ (User Maintenance DPQ), Tickets Data DPQ e Surveys DPQ para servir o 'Experts demand forecast ML app' (`supply recommendations`) e o 'Experts' skill set trend analysis report'.
- O ADR-14 (p. 397) especifica snapshots diários completos ou nenhum dado, contratos frouxos entre fontes e o Expert Supply DPQ, e duas funções de aptidão concretas: (1) Complete daily snapshot (lacuna de timestamp >1 minuto marca o dia como isento), e (2) função de aptidão de contrato orientado ao consumidor entre Ticket DPQ e Expert Supply DPQ.

**Inferência:**
- Note como o Capítulo 14 une os Capítulos 12, 13 e 14 em um único artefato concreto da Sysops Squad: consistência eventual assíncrona (Cap. 12), Contratos Orientados ao Consumidor frouxos (Cap. 13) e Data Product Quanta + sidecars de governança federada (Cap. 14).

*Texto completo do ADR-14, ambas as funções de aptidão e a topologia da Sysops Squad das Figuras 14-3 e 14-4 extraídos diretamente das pp. impressas 394–397 (pp. PDF 412–415).*

### Exemplo Prático (Criado): ADR-14: Garantir que Fontes do Expert Supply DPQ Forneçam Dados de um Dia Inteiro ou Nenhum
- **Cenário:** A Sysops Squad constrói o Experts Supply DPQ agregando Tickets DPQ, Experts (User Maintenance) DPQ e Surveys DPQ para treinar o app de ML de previsão de demanda e produzir relatórios de tendências de habilidades, precisando evitar que quedas parciais de um dia distorçam tendências (pp. 395–397).
- **Implementação:** Imponha snapshots diários tudo-ou-nada sobre contratos frouxos de origem, protegidos por duas funções de aptidão automatizadas: detecção de lacuna de timestamp (lacuna >1 minuto marca o dia como isento) e teste de Contrato Orientado ao Consumidor entre Ticket DPQ e Expert Supply DPQ.

```text
ADR: Ensure that Expert Supply DPQ Sources Supply an Entire Day's Data or None
(printed p. 397 / PDF p. 415)

Context:
  The Expert Supply DPQ performs trend analysis over specified time periods.
  Incomplete data for a particular day will skew trend results and should be avoided.

Decision:
  - We will ensure that each data source for the Expert Supply DPQ receives complete
    snapshots for daily trends or no data for that day, allowing data scientists to
    exempt that day.
  - The contracts between source feeds and the Expert Supply DPQ should be loosely
    coupled to prevent brittleness.

Consequences:
  - If too many days become exempt because of availability or other problems,
    accuracy of trends will be negatively impacted.

Fitness functions:
  1. Complete daily snapshot: Check timestamps on messages as they arrive. Given
     typical message volume, any gap of more than one minute indicates a gap in
     processing, marking that day as exempt.
  2. Consumer-driven contract fitness function for Ticket DPQ and Expert Supply DPQ:
     To ensure that internal evolution of the Ticket Domain doesn't break the
     Experts Supply DPQ.
```

- **Resultado:** Protege recomendações de oferta em ML e relatórios de tendências de habilidades contra corrupção silenciosa de dias parciais, mantendo os domínios de origem fracamente acoplados e independentemente evolutivos.

### Como Aplicar
1. 1. Construa o Data Mesh incrementalmente: anexe DPQs nativos source-aligned aos novos microsserviços primeiro, depois adicione DPQs agregados de domínio (como Tickets DPQ) conforme surgirem consumidores analíticos.
2. 2. Forme um grupo global de governança federada (donos de DPQs + especialistas de segurança/jurídico/risco/compliance + plataforma) para padronizar contratos de compartilhamento, transporte assíncrono e políticas executadas em sidecars uniformes.
3. 3. Componha DPQs fit-for-purpose (como Experts Supply DPQ) a partir de endpoints de DPQs existentes usando contratos assíncronos frouxos.
4. 4. Acompanhe cada DPQ analítico/ML com ADRs explícitos de completude de dados e funções de aptidão automatizadas (checagem de lacunas de timestamp + Contratos Orientados ao Consumidor).
- **Onde usar:** Previsão de ML entre domínios, relatórios operacionais de tendências e implantações incrementais de Data Mesh em ecossistemas de microsserviços.
- **Quando NÃO usar:** Não dependa apenas de isentar dias incompletos se a disponibilidade a montante for cronicamente instável — como alerta o ADR-14, dias isentos demais degradam a precisão das tendências.
- **Verificação:** A função de aptidão de lacuna de timestamp dispara automaticamente em qualquer lacuna de processamento >1 minuto e marca aquele dia como isento. A função de aptidão de Contrato Orientado ao Consumidor roda continuamente entre Ticket DPQ e Expert Supply DPQ.

### Trade-Offs e Erros Comuns
- **Isentar Dias Analíticos Incompletos vs. Ingerir Fluxos Parciais (ADR-14)?** Isentar dias incompletos evita distorções falsas de baixo tráfego nas tendências, ao risco de degradar a precisão se lacunas de disponibilidade causarem dias isentos em excesso. A adoção incremental de DPQs evita investimentos big-bang de warehouse, exigindo coordenação contínua de plataforma e governança federada.
- [Erro comum] Alimentar dados parciais de dias com queda diretamente em modelos de tendência ou ML, fazendo quedas parecerem retrações reais de demanda.
- [Erro comum] Esquecer de combinar contratos frouxos de DPQ com funções de aptidão de CDC, permitindo que refatorações internas do Ticket Domain quebrem pipelines de ML silenciosamente.

### Links
- [extends] **arch-hard-parts/ch13-contracts**: Combina contratos frouxos e funções de aptidão CDC do Cap. 13 diretamente no ADR-14 entre Ticket DPQ e Expert Supply DPQ.
- [connects] **dlwp3/ch05-fundamentals-of-machine-learning**: Liga snapshots diários limpos e verificados quanto a lacunas do Experts Supply DPQ às premissas de qualidade de treino e previsão do DLWP3.

- **Termos de busca:** Sysops Squad Data Mesh Ticket Management Domain Tickets DPQ daily file snapshot tabular snapshot Experts Supply DPQ supply recommendations ML forecast ADR-14 one minute gap fitness function

---

## Todas as 4 Figuras Inspecionadas (Redesenhos Originais)

### Figure 14-1 (p. 391, PDF 409) — Estrutura de um data product quantum (DPQ)
- **O que mostra:** Uma fronteira de Domínio englobando tanto o Service Alpha (código operacional + banco) quanto o Alpha Data Product Quantum (código analítico + banco) como Quanta Cooperativos, com portas de saída síncronas e assíncronas para agregadores ou outros DPQs.
- **Como ler:** Note que tanto Service Alpha quanto Alpha DPQ ficam dentro da mesma caixa tracejada de Domínio pertencente a um time, ligados internamente de forma assíncrona enquanto expõem interfaces síncronas/assíncronas separadas aos consumidores externos.
- **Insight:** Um DPQ é operacionalmente independente (código + banco próprios) porém pertencente ao domínio, mantendo preocupações operacionais e analíticas desacopladas sem perder o contexto de domínio.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-14-1.svg

```text
<=sync/async=> [Domain: [Alpha DPQ (code+DB)] <..async..> [Service Alpha (code+DB)] (Cooperative Quanta)]
```

### Figure 14-2 (p. 392, PDF 410) — O data product quantum atua como um adjunto separado, porém fortemente acoplado, a um serviço
- **O que mostra:** Dois domínios (Alpha e Beta), cada qual pareando um microsserviço (com seu Sidecar de service mesh para circuit breaker, logging e monitoramento ligado ao Service Plane) e um DPQ cooperativo via elos assíncronos Tight, enquanto um Analytics Quantum se conecta acima via elos Loose síncronos/assíncronos.
- **Como ler:** Compare os elos internos vermelhos Tight dentro dos Quanta Cooperativos de cada domínio com os elos externos verde-água Loose para o Analytics Quantum acima e o Service Plane ortogonal entre Sidecars abaixo.
- **Insight:** O Data Mesh aplica a mesma filosofia de desacoplamento ortogonal do Service Mesh: cooperação interna forte no domínio combinada com contratos externos frouxos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-14-2.svg

```text
[Analytics Quantum] <=Loose=> [Alpha DPQ <..Tight..> Service Alpha (Sidecar)] <-> Service Plane <-> [(Sidecar) Beta Service <..Tight..> Beta DPQ] <=Loose=> [Analytics Quantum]
```

### Figure 14-3 (p. 395, PDF 413) — Domínio de Ticket Management, incluindo dois serviços com seus próprios DPQs e um Tickets DPQ
- **O que mostra:** Dentro do Ticket Management Business Domain, Ticket Maintenance e Ticket Assignment mantêm cada qual um DPQ nativo cooperativo publicando fluxos assíncronos `Tickets completed` e `Tickets assigned` no Tickets DPQ agregado, que serve snapshots diários em arquivo e tabulares.
- **Como ler:** Siga os dados da esquerda para a direita: serviços operacionais -> DPQs nativos cooperativos -> Tickets DPQ agregado -> dois formatos de snapshot de saída à direita.
- **Insight:** Um domínio pode compor DPQs nativos source-aligned em um DPQ agregado de domínio que oferece visões analíticas limpas em múltiplos formatos para o restante da malha.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-14-3.svg

```text
[Ticket Maint <-> DPQ] --Tickets completed--> [Tickets DPQ] -> (daily file snapshot / daily tabular snapshot) <--Tickets assigned-- [Ticket Assign <-> DPQ]
```

### Figure 14-4 (p. 396, PDF 414) — Implementando o Experts Supply DPQ
- **O que mostra:** O novo Experts Supply DPQ consumindo fluxos assíncronos de três DPQs de origem (Experts DPQ, Tickets Data DPQ e Surveys DPQ) para alimentar dois consumidores analíticos: o app de ML de previsão de demanda de especialistas e o relatório de análise de tendências de habilidades.
- **Como ler:** Leia da direita para a esquerda: três domínios operacionais e seus DPQs nativos à direita alimentam assincronamente o Experts Supply DPQ ao centro, que atende à previsão em ML (topo esquerdo) e relatórios de tendências (base esquerda).
- **Insight:** DPQs fit-for-purpose/agregados viabilizam ML e relatórios entre domínios a partir dos DPQs existentes sem reconstruir pipelines centralizados de ETL.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-14-4.svg

```text
[ML Forecast App / Skill Trend Report] <-> [Experts Supply DPQ] <..async..> [Experts DPQ | Tickets Data DPQ | Surveys DPQ]
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] Apache Iceberg 1.12.0 e Especificação v3 Adotada (Set 2026): Formatos Abertos de Tabela Unem Interoperabilidade Lakehouse a DPQs de Domínio (2026-09-30)
- **Fonte primária:** https://github.com/apache/iceberg/releases/tag/apache-iceberg-1.12.0 (Apache Iceberg PMC (Apache Software Foundation) · Apache Iceberg Official Release 1.12.0 & Table Spec v3)
- **O que mudou:** A Especificação v3 adotada do Apache Iceberg (entregue entre as versões 1.8 e 1.12 até set 2026) adicionou vetores binários de exclusão, tipo semiestruturado `variant`, valores padrão nativos para evolução segura de schema, rastreamento embutido de linhagem por linha e chaves de criptografia de tabela. Formatos abertos permitem que times de domínio publiquem Data Product Quanta (como os snapshots diários do Tickets DPQ da Sysops Squad) em formato neutro legível simultaneamente por Spark, Trino, DuckDB, Snowflake e frameworks de ML.
- **Relação com o Cap. 5:** Atualiza o Capítulo 14: valida os quatro princípios sociotécnicos do Data Mesh (propriedade por domínio, dados como produto, plataforma self-serve, governança computacional) enquanto substitui bancos analíticos proprietários por DPQ por tabelas abertas interoperáveis Apache Iceberg v3.
- **Ação prática:** Implemente as portas de saída de DPQs source-aligned e agregados do Capítulo 14 sobre tabelas Apache Iceberg v3 com políticas de PII/governança no catálogo para que BI e ML compartilhem um contrato aberto sem lock-in.
