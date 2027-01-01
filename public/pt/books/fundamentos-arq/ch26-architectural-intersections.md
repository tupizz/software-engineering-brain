# FSA2 Capítulo 26: Intersecções Arquiteturais

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 776–800 (PDF 776–800)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch26-architectural-intersections
- **Verificação:** 10/10 (2027-01-01) · Ledger 24/24 extracted

> **Resumo direto:** Selecionar um estilo arquitetural 5 estrelas nunca basta — a arquitetura falha sempre que se desalinha das nove realidades técnicas e empresariais ao redor: Implementação, Infraestrutura, Topologias de Dados, Práticas de Engenharia, Topologias de Equipe, Integração de Sistemas, Normas Corporativas, Ambiente Empresarial e IA Generativa. O Capítulo 26 mapeia cada intersecção mostrando como otimizações locais (como cache replicado causando OOM em 80 mil usuários, Pods colocados minando tolerância a falhas ou ignorar normas corporativas) sabotam silenciosamente os objetivos arquiteturais.

## §26.1–26.3 · Intersecções 1–3: Implementação, Infraestrutura (DevOps) e Topologias de Dados (pp. 776–791)

> **Ideia simples:** A segunda desculpa mais comum de arquitetos — 'isso é detalhe de implementação' — causa falhas graves quando código-fonte, infraestrutura em nuvem ou topologias de banco puxam contra o estilo arquitetural. Mesmo boas decisões locais quebram o sistema quando desalinhadas: cache replicado em memória estoura RAM em 80 mil usuários; namespaces sem governança viram espaguete; colocalizar Pods Kubernetes destrói tolerância a falhas; e usar o banco errado anula os superpoderes 5 estrelas da arquitetura.

**1. Arquitetura e Implementação** (**Figuras 26-1..26-3**, pp. 778–784): Depois de *'Depende'*, a segunda frase mais comum — *'Isso é detalhe de implementação'* — costuma explicar por que arquiteturas falham. O código precisa alinhar-se em três frentes:
- **Preocupações Operacionais (Figura 26-1, pp. 778–780)**: Arquiteto escolhe Microsserviços para **milhares até 500.000 clientes simultâneos** (foco em escalabilidade/elasticidade). Para eliminar chamadas síncronas entre `Order Placement` e `Inventory Management`, devs adotam **cache replicado em memória** (**Apache Ignite** ou **Hazelcast**, com `item_id`, `current_inv`, `max_inv`, `min_inv`). Ao atingir **~80.000 clientes simultâneos**, escalar instâncias gera **Out-Of-Memory (OOM)** nas VMs — duas equipes tomando boas decisões para objetivos conflitantes.
- **Integridade Estrutural (Figuras 26-2 e 26-3, pp. 780–782)**: Diretórios/namespaces devem espelhar componentes lógicos (Cap. 8), evitando a degradação da **Figura 26-2** e mantendo a clareza da **Figura 26-3** (`Ticketing`, `Customer`, `Customer survey`) com governança automatizada: **ArchUnit** (Java), **ArchUnitNet / NetArchTest** (.NET), **PyTestArch** (Python) e **TSArch** (TypeScript/JavaScript).
- **Restrições Arquiteturais (pp. 782–784)**: Em arquitetura em camadas sob orçamento/prazo apertado com muitas mudanças de banco, exigir toda lógica SQL na camada de Persistência e proibir acesso direto da UI evita que alterações de tabela/coluna quebrem todas as camadas.

**2. Arquitetura e Infraestrutura** (**Quadro 1: Pets.com**, pp. 784–787): Nos anos 1990/2000, operações terceirizadas geravam arquiteturas defensivas complexas; Microsserviços + Operações deram origem ao **DevOps**. **Quadro 1 (p. 785) — Como a Pets.com nos Deu a Escala Elástica**: Criada em ~1998 com mascote fantoche de meia famoso, gastou tudo em marketing e ignorou infraestrutura; o pico de Natal derrubou o site, perdeu transações e fechou a empresa, provando que *'sucesso demais pode matar um negócio'*. **Mesmo na nuvem há desalinhamentos**: distribuir entre regiões/AZs prejudica caches replicados/distribuídos; **colocalizar serviços/contêineres/Pods Kubernetes na mesma VM** melhora desempenho mas prejudica **escalabilidade, tolerância a falhas, disponibilidade e elasticidade**.

**3. Arquitetura e Topologias de Dados** (**Figura 26-4**, pp. 787–791): Quatro eixos de alinhamento:
- **Topologia da Base de Dados (Figura 26-4, pp. 788–790)**: **Monólito**, **Bancos por Domínio** ou **Banco por Serviço** (essencial em Microsserviços; Baseada em Serviços é mais flexível).
- **Características Arquiteturais (p. 790)**: Alinhe superpoderes (4–5 estrelas) do estilo aos **seis tipos de bancos** de *Software Architecture: The Hard Parts* (**relacional, chave-valor, documento, colunar, grafo e NewSQL/NoSQL**) — ex.: escalabilidade/elasticidade alinham-se a **chave-valor** e **colunar**.
- **Estrutura de Dados (pp. 790–791)**: Use **bancos poliglotas** combinando relacional, documento (JSON/eventos) e chave-valor conforme a forma real dos dados.
- **Prioridade de Leitura/Escrita (p. 791)**: Escrita intensa -> **colunar**; leitura intensa -> **chave-valor, documento ou grafo**; equilíbrio leitura/escrita -> **relacional ou NewSQL**.

### Princípio: Nunca Trate Código, Topologia de Nuvem ou Tipo de Banco como Meros 'Detalhes de Implementação'
- **Regra:** Verifique alinhamento operacional sob pico de carga, garanta integridade estrutural com testes automatizados (ArchUnit/NetArchTest/PyTestArch/TSArch), planeje alocação de VMs/AZs/Pods com DevOps e alinhe topologia, tipo de banco, estrutura e perfil leitura/escrita ao estilo arquitetural.
- **Por que vale:** Toda nota 5 estrelas de um estilo desmorona instantaneamente se memória em processo, colocalização de VMs ou um motor de banco incompatível violarem suas premissas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Apresenta o caso Order Placement / Inventory Management com cache replicado Apache Ignite/Hazelcast gerando OOM em ~80.000 de 500.000 usuários simultâneos (Figura 26-1, pp. 778–780).
- Contrasta arquiteturas lógicas sem e com governança (Figuras 26-2 e 26-3, pp. 780–782) citando ArchUnit, ArchUnitNet, NetArchTest, PyTestArch e TSArch, além das restrições de camadas fechadas (pp. 782–784).
- Narra a história da Pets.com (~1998, Quadro 1, p. 785), alerta sobre caches multi-região/AZ e Pods Kubernetes na mesma VM (p. 787) e mapeia topologias de BD (Figura 26-4), 6 tipos de banco, persistência poliglota e prioridade leitura/escrita (pp. 787–791).

**Inferência:**
- O incidente de OOM em 80.000 usuários na Figura 26-1 é o espelho em produção do alerta do Capítulo 21 — mostrando como otimizar responsividade sem alinhar premissas de escala gera colapso súbito.

*A matriz poliglota de leitura/escrita abaixo sintetiza exatamente as quatro regras de alinhamento de banco da Seção 26.3.*

### Exemplo Prático (Criado): Alinhando Motor e Topologia de Banco ao Perfil de Carga (Seção 26.3)
- **Cenário:** Uma plataforma de microsserviços atende três cargas distintas: ingestão de telemetria com escrita massiva, catálogo com leitura massiva e razão contábil ACID equilibrado.
- **Implementação:** Aplique BD por Serviço (Fig. 26-4) + persistência poliglota conforme as regras de leitura/escrita da Seção 26.3.4.

```text
Telemetry Ingestion (Write-heavy + Scale/Elasticity) -> Columnar DB (e.g., Cassandra)
Product Catalog     (Read-heavy  + JSON/KV shape)    -> Key-Value or Document DB
Financial Ledger    (Balanced R/W + Relational)      -> Relational or NewSQL DB
K8s Anti-Affinity   (Infra alignment, p. 787)        -> Spread pods across distinct VMs/nodes!
```

- **Resultado:** O motor de banco e a alocação Kubernetes de cada serviço ampliam — em vez de anular — a escalabilidade e tolerância a falhas dos microsserviços.

### Como Aplicar
1. Revise decisões de cache, memória e chamadas síncronas com devs frente às metas de pico (ex.: 500 mil usuários).
2. Integre testes estruturais automatizados (ArchUnit, ArchUnitNet/NetArchTest, PyTestArch ou TSArch) no CI para preservar componentes lógicos.
3. Projete em conjunto com DevOps/SRE a distribuição em AZs, dimensionamento de VMs e anti-afinidade de Pods Kubernetes.
4. Alinhe topologia física (Fig. 26-4), tipo de banco (poliglota), formato dos dados e proporção leitura/escrita às características críticas.
- **Onde usar:** Kickoffs arquiteturais, revisões de prontidão de infraestrutura, ADRs de escolha de banco e configuração de governança no CI.
- **Quando NÃO usar:** Nunca colocalize Pods de alta disponibilidade em uma única VM buscando latência bruta sem aceitar a grave perda de tolerância a falhas e elasticidade.
- **Verificação:** Os testes estruturais passam no CI, os Pods Kubernetes estão distribuídos entre domínios de falha e cada banco corresponde ao perfil leitura/escrita do serviço?

### Trade-Offs e Erros Comuns
- **Colocalizar serviços/Pods Kubernetes na mesma VM vs. distribuir em VMs/AZs (p. 787)** Colocalização eleva muito o desempenho entre serviços, ao custo direto de escalabilidade, tolerância a falhas, disponibilidade e elasticidade.
- [Erro comum] Dizer 'é detalhe de implementação' e não perceber cache em memória causando OOM em escala.
- [Erro comum] Permitir proliferação de diretórios/namespaces sem governança (Fig. 26-2) sem ArchUnit/NetArchTest/PyTestArch/TSArch.
- [Erro comum] Forçar todas as cargas em um único banco relacional ignorando formato JSON/chave-valor ou desbalanceamento extremo leitura/escrita.

### Links
- [connects] **space-based-architecture/sec-16-2-caching-data-collisions-and-cloud-vs-onprem**: A falha de OOM por cache replicado na Seção 26.1.1 e o alerta multi-região da Seção 26.2 conectam-se diretamente à mecânica de data grid do Capítulo 16.

- **Termos de busca:** architectural intersections implementation detail Apache Ignite Hazelcast OOM 80000 500000 structural integrity ArchUnit ArchUnitNet NetArchTest PyTestArch TSArch constraints Pets.com 1998 sock puppet elastic scale DevOps Kubernetes Pods colocation database topology monolith domain DB-per-service polyglot columnar key-value document graph NewSQL intersecções arquiteturais

---

## §26.4–26.10 · Intersecções 4–9: Práticas de Engenharia, Equipes, Integração, Empresa, Ambiente de Negócio e IA Generativa (pp. 791–800)

> **Ideia simples:** Seis intersecções organizacionais mais amplas definem o sucesso de qualquer sistema: alinhe práticas de engenharia (XP, CI/CD, TDD, funções de aptidão) ao estilo (nunca faça Microsserviços com Waterfall manual); alinhe particionamento de equipes (domínio vs. técnico) ao da arquitetura; proteja o quantum arquitetural em integrações; respeite normas corporativas para não ter uma solução 'única' descartada; alinhe-se ao ambiente de negócio (isomorfismo domínio-arquitetura) lidando com 'incógnitas desconhecidas' via arquitetura evolutiva e Teoria da Residualidade de Barry O'Reilly; e incorpore IA Generativa atrás de abstrações substituíveis com guardrails e evals (ex.: Langfuse), usando assistentes (ex.: Thoughtworks Haiven) como apoio rápido e não como substitutos da sabedoria arquitetural.

**4. Arquitetura e Práticas de Engenharia** (pp. 791–794): Separe **processos** (como equipes se organizam: Waterfall, Scrum, Lean, Crystal) de **práticas de engenharia** agnósticas de processo (**XP, CI, CD, TDD**). A estimativa é o calcanhar de Aquiles do software por sua natureza exploratória (ao contrário da **engenharia civil**, em que mudanças estruturais e custos são previstos com precisão muito maior, p. 792). O Ágil brilha na migração arquitetural via ciclos curtos, **Strangler Pattern** e **feature toggles**; rodar Microsserviços em operações manuais/Waterfall leva ao fracasso. Citando ***Building Evolutionary Architectures*** de Neal Ford, **funções de aptidão** contínuas (métricas, testes, monitores, engenharia do caos) detectam desalinhamento na **agilidade** composta (**manutenibilidade + testabilidade + implantabilidade**).

**5. Arquitetura e Topologias de Equipe** (pp. 794–795): Alinhe o tipo de particionamento — **equipes particionadas por domínio** multifuncionais (ponta a ponta da UI ao banco) vs. **equipes particionadas tecnicamente** (UI, backend, serviços compartilhados, BD alinhados a Camadas; ou funções de negócio + sincronização de dados alinhados a Baseada em Espaço).

**6. Arquitetura e Integração de Sistemas** (p. 795): Sistemas raramente vivem isolados. Negligenciar integrações gera acoplamento estático/dinâmico que destrói escala, responsividade e agilidade — valide protocolos, contratos, compatibilidade de características e preservação do **quantum arquitetural**.

**7. Arquitetura e a Empresa** (p. 796): Empresa = conjunto de sistemas, normas de segurança, plataformas, documentação e diagramação da organização. Ignorar padrões corporativos faz soluções tecnicamente boas serem rotuladas como exceções 'únicas' e descartadas.

**8. Arquitetura e Ambiente Empresarial** (pp. 796–798): Chamado **isomorfismo de domínio para arquitetura** — corte severo de custos não combina com Microsserviços/Baseada em Espaço; expansão agressiva via fusões e aquisições (M&A) não combina com monólitos rígidos. Citando **Donald Rumsfeld** (*conhecidas conhecidas, incógnitas conhecidas, incógnitas desconhecidas*), as **incógnitas desconhecidas** destroem o Big Design Up Front (Mark Richards: ***"Todas as arquiteturas tornam-se iterativas por causa de incógnitas desconhecidas. O Ágil apenas reconhece isso e faz mais cedo."***). Destaca a ***Teoria da Residualidade*** de **Barry O'Reilly** (*Residues: Time, Change, and Uncertainty in Software Architecture*, Leanpub, 2024): tratar mudanças de negócio como **fatores de estresse** e adaptações arquiteturais como **resíduos** leva a um estado crítico capaz de absorver mudanças imprevistas.

**9. Arquitetura e IA Generativa** (pp. 798–800, adição da 2ª edição):
- **Incorporar IA Generativa na Arquitetura (26.9.1)**: Use **abstração e modularidade** para trocar LLMs rapidamente, com **guardrails (rails)** e **avaliações (evals)** entre modelos. Exemplo: empresa de recrutamento usando LLM para anonimizar currículos (reduzir viés preservando competências) precisa medir acurácia e comparar modelos com observabilidade como o **Langfuse**.
- **IA Generativa como Assistente de Arquiteto (26.9.2)**: LLMs brilham em código determinístico (ex.: Copilot gerando PIN C# de 4 dígitos únicos), mas raramente acertam decisões estruturais abertas (Microsserviços vs. Espacial; Orquestração vs. Coreografia) — possuem conhecimento sem sabedoria, e passar todo o contexto das outras 8 intersecções demora mais do que decidir diretamente. Ferramentas promissoras: **Thoughtworks Haiven** (interpreta diagramas diretamente para apontar gargalos) e traduzir **PlantUML / pseudolinguagem** em testes executáveis **ArchUnit**.

### Princípio: Trate a Arquitetura como um Sistema Holístico de Alinhamento em 9 Intersecções
- **Regra:** Valide explicitamente o alinhamento em Práticas de Engenharia, Particionamento de Equipes, Integrações, Normas Corporativas, Ambiente de Negócio (incluindo incógnitas desconhecidas/evolução) e fronteiras modulares/observáveis de IA Generativa antes de finalizar qualquer arquitetura.
- **Por que vale:** Uma arquitetura só tem sucesso quando estrutura organizacional, automação de engenharia, governança corporativa e trajetória de negócio reforçam — em vez de resistir — ao seu estilo estrutural.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Separa processos de práticas de engenharia (XP/CI/CD/TDD), cita Strangler Pattern, feature toggles e funções de aptidão de Building Evolutionary Architectures para agilidade composta (pp. 791–794).
- Alinha Topologias de Equipe (domínio vs. técnico, pp. 794–795), preservação de quantum em Integrações (p. 795), normas Corporativas (p. 796) e isomorfismo domínio-arquitetura + Donald Rumsfeld + citação de Mark Richards + Teoria da Residualidade de Barry O'Reilly (Residues, 2024, pp. 796–798).
- Cobre incorporação de IA Generativa (abstração/modularidade, guardrails, evals, anonimização de currículos, Langfuse) e assistentes de arquiteto (PIN C# 4 dígitos vs. trade-offs, Thoughtworks Haiven, PlantUML -> ArchUnit, pp. 798–800).

**Inferência:**
- O Capítulo 26 explica *por que* as Seções 21.3.7 e 26.9.2 convergem no mesmo limite de LLMs: decisões arquiteturais vivem no cruzamento de nove contextos organizacionais que raramente cabem em um único prompt.

*O checklist de auditoria das 9 intersecções abaixo é um exemplo criado consolidando todas as nove seções do livro em um único portão de revisão.*

### Exemplo Prático (Criado): Revisão de Alinhamento nas 9 Intersecções para Plataforma de Triagem de Currículos com IA
- **Cenário:** Aplicando o caso de anonimização de currículos da Seção 26.9.1 em todas as nove intersecções antes de ir a produção.
- **Implementação:** Audite cada intersecção explicitamente para que nenhum desalinhamento oculto comprometa a entrega.

```text
1. Implementation:    TSArch/ArchUnit locks Anonymizer port behind modular interface
2. Infrastructure:    Auto-scaling K8s pods across AZs (anti-affinity) for bursty hiring seasons
3. Data Topology:     Document DB for JSON resumes + Relational DB for audit/candidate status
4. Eng Practices:     CI/CD + automated evals + feature toggles for gradual LLM rollout
5. Team Topology:     Cross-functional domain team owning Candidate Intake end-to-end
6. Integration:       Async queue decouples ATS webhook from LLM latency (preserves quantum)
7. Enterprise:        Complies with corporate PII encryption & data-retention standards
8. Business Env:      Domain-to-arch isomorphism -> modular monolith first (tight startup budget)
9. Generative AI:     Swappable LLM adapter + PII guardrails + Langfuse evals comparing models
```

- **Resultado:** Todas as nove intersecções se reforçam mutuamente, tornando trocas de modelo seguras e conformidade auditável.

### Como Aplicar
1. Combine todo estilo distribuído com automação de engenharia compatível (CI/CD, testes automatizados, feature toggles, funções de aptidão).
2. Verifique Topologias de Equipe (domínio vs. técnica) e integrações entre sistemas contra vazamento de quantum.
3. Revise padrões Corporativos cedo e valide o isomorfismo com o Ambiente Empresarial (cortes de custo vs. M&A).
4. Encapsule todo LLM embarcado atrás de abstração modular substituível com guardrails e observabilidade de evals (ex.: Langfuse), tratando ferramentas como Haiven e PlantUML->ArchUnit como aceleradores.
- **Onde usar:** Incepção arquitetural, comitês corporativos, reavaliações em cortes de custo/M&A e arquitetura de sistemas com IA Generativa.
- **Quando NÃO usar:** Nunca projete arquitetura no vácuo ignorando DevOps, topologia de banco, políticas corporativas ou estrutura de equipes — e nunca terceirize decisões holísticas das 9 intersecções a um prompt isolado.
- **Verificação:** Todas as nove intersecções foram verificadas e documentadas explicitamente junto dos seus ADRs?

### Trade-Offs e Erros Comuns
- **Abstrair provedores de LLM atrás de adaptador modular + evals no Langfuse (pp. 798–799)** Exige pequeno investimento inicial em abstração e pipeline de evals, em troca de troca rápida de modelos, medição de viés/acurácia e proteção contra vendor lock-in.
- [Erro comum] Construir Microsserviços com processos manuais Waterfall e quase nenhum teste/provisionamento automatizado.
- [Erro comum] Ignorar normas corporativas até o lançamento e ter a solução descartada como exceção 'única'.
- [Erro comum] Big Design Up Front tentando prever 'incógnitas desconhecidas' em vez de adaptação evolutiva/residual.

### Links
- [extends] **architecture-decisions/sec-21-3-storing-applying-adrs-and-genai-llms**: A Seção 26.9 estende a análise de LLMs do Capítulo 21 do apoio a decisões para a incorporação em produção com abstração, guardrails, evals e Langfuse.

- **Termos de busca:** engineering practices XP CI CD TDD Strangler Pattern feature toggles Building Evolutionary Architectures fitness functions agility team topologies domain technical partitioning system integration enterprise standards business environment domain to architecture isomorphism Donald Rumsfeld unknown unknowns Barry O'Reilly Residuality Theory Residues 2024 Generative AI abstraction modularity guardrails evals resume anonymization Langfuse Thoughtworks Haiven PlantUML ArchUnit teoria da residualidade

---

## Todas as 4 Figuras Inspecionadas (Redesenhos Originais)

### Figure 26-1 (p. 780, PDF 780) — Cache Replicado em Memória Causando Condições de Falta de Memória ao Escalar
- **O que mostra:** Inventory Management replicando cache gravável em memória via Ignite/Hazelcast para réplicas somente leitura em Order Placement — causando falta de memória (OOM) em ~80.000 clientes simultâneos.
- **Como ler:** Compare o ganho local de desacoplamento/responsividade com o alerta inferior mostrando por que escalar instâncias estoura a RAM das VMs.
- **Insight:** Mesmo decisões inteligentes de implementação quebram a produção quando otimizam uma característica diferente da arquitetura.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-26-1.svg

```text
[Order Placement (RO replica)] <---Ignite/Hazelcast--- [Inventory Mgmt (writable cache: item_id, current_inv, max_inv, min_inv)] => OOM @ 80k users
```

### Figure 26-2 (p. 781, PDF 781) — Arquitetura Lógica Interna sem Governança e Alinhamento
- **O que mostra:** Namespaces sem governança (Subscriber, Ticket/Workflow, Completion e Ticket state) emaranhados com dependências ad-hoc.
- **Como ler:** Observe as setas vermelhas e amarelas cruzando fronteiras de forma desordenada.
- **Insight:** Sem governança arquitetural automatizada, estruturas de diretórios inevitavelmente degradam em espaguete.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-26-2.svg

```text
[Subscriber] <-> [Ticket/Workflow] <-> [Completion] <-> [Ticket state] (tangled ungoverned arrows)
```

### Figure 26-3 (p. 782, PDF 782) — Arquitetura Lógica Interna com Governança e Alinhamento Adequados
- **O que mostra:** Três domínios governados limpos — Ticketing, Customer e Customer survey — conectados por uma única dependência interdomínio limpa.
- **Como ler:** Contraste diretamente com a Figura 26-2: cada namespace espelha um domínio lógico mantido por testes automatizados.
- **Insight:** Governança automatizada somada à colaboração mantém o código sustentável, testável, implantável e evolutivo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-26-3.svg

```text
[Ticketing (6 cohesive components)] --1 clean arrow--> [Customer survey (3 components)]   |   [Customer (2 components)]
```

### Figure 26-4 (p. 790, PDF 790) — Tipos Comuns de Topologias de Banco de Dados
- **O que mostra:** Três topologias físicas de banco empilhadas: (1) Banco Monólito, (2) Bancos Distribuídos por Domínio e (3) Banco por Serviço.
- **Como ler:** Compare acoplamento de dados de cima para baixo: descer aumenta isolamento e escalabilidade enquanto eleva complexidade de consistência distribuída.
- **Insight:** A topologia de banco deve alinhar-se ao estilo arquitetural (ex.: BD por Serviço em Microsserviços; flexível em Baseada em Serviços).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-26-4.svg

```text
1. 4 Components -> (1 Monolith DB)
2. 1 Comp -> (Domain DB 1) & 3 Comps -> (Domain DB 2)
3. Comp 1..4 -> (DB 1)..(DB 4)
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] Thoughtworks Radar Vol. 33 (Nov 2025) e Especificação MCP: Protocolos Padronizados de Contexto e Portões Contra Erosão Arquitetural por IA (2025-11-05)
- **Fonte primária:** https://www.thoughtworks.com/radar (Thoughtworks Technology Advisory Board & Model Context Protocol Maintainers · Thoughtworks Technology Radar Vol. 33 (Nov 2025) & Official MCP GitHub Repository)
- **O que mudou:** No fim de 2025, o Thoughtworks Technology Radar Volume 33 registrou a virada de prompts improvisados ('vibe coding') para Engenharia de Contexto, Desenvolvimento Orientado a Especificações e integração padronizada de agentes via Model Context Protocol (MCP). Ao mesmo tempo, alertou sobre 'dívida de compreensão', duplicação e erosão estrutural causada por agentes sem supervisão — reforçando funções de aptidão no CI e especificações explícitas como guardrails obrigatórios.
- **Relação com o Cap. 5:** Atualiza o retrato de início de 2025 da Seção 26.9 (que citava Haiven e PlantUML->ArchUnit como protótipos iniciais) com fronteiras padronizadas via MCP, confirmando fortemente o alerta de Richards e Ford de que LLMs exigem especificações humanas e governança automatizada.
- **Ação prática:** Exponha dados e ferramentas internas a assistentes de IA por servidores MCP bem delimitados, combinados com especificações explícitas e testes estruturais no CI para acelerar entregas sem corroer a modularidade.

### [UPDATES] OpenTelemetry GenAI Semantic Conventions (2025): Padronizando Traces de Modelos, Tokens, Latência e Agentes ao Lado do Langfuse (2025-08-15)
- **Fonte primária:** https://github.com/open-telemetry/semantic-conventions/tree/main/docs/gen-ai (OpenTelemetry GenAI Special Interest Group (CNCF) · OpenTelemetry Semantic Conventions — docs/gen-ai)
- **O que mudou:** Ao longo de 2025, o SIG de GenAI do OpenTelemetry expandiu convenções semânticas neutras de fornecedor cobrindo spans de requisição/resposta de LLM, consumo de tokens, identificadores de modelo, chamadas de ferramentas/agentes e atributos de avaliação — permitindo instrumentar subsistemas de IA uma única vez e exportar para Langfuse, Jaeger, Datadog ou Grafana sem aprisionamento a SDK proprietário.
- **Relação com o Cap. 5:** Atualiza diretamente a orientação de abstração modular de LLMs e observabilidade com Langfuse da Seção 26.9.1: combinar adaptador substituível de LLM com spans OpenTelemetry GenAI mantém tanto provedores de modelo quanto backends de observabilidade desacoplados.
- **Ação prática:** Emita spans semânticos OpenTelemetry GenAI a partir da sua camada adaptadora modular de LLM para que trocar entre modelos ou entre Langfuse e ferramentas corporativas de APM não exija reescrever código de aplicação.
