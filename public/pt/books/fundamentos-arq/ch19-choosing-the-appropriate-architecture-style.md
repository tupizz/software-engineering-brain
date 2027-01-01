# FSA2 Capítulo 19: Escolhendo o Estilo de Arquitetura Adequado

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 597–616 (PDF 597–616)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch19-choosing-the-appropriate-architecture-style
- **Verificação:** 10/10 (2027-01-01) · Ledger 12/12 extracted

> **Resumo direto:** Não existe estilo arquitetural 'melhor' universal — tudo depende do contexto, dos trade-offs e das forças em mutação da indústria. Richards e Ford sintetizam a Parte II em um método prático combinando sete vetores de mudança de 'moda', seis critérios de decisão (domínio, características arquiteturais, arquitetura de dados, implantação na nuvem, fatores organizacionais e maturidade de processos/equipes), isomorfismo domínio/arquitetura ('forma igual') e três decisões estruturais (monólito vs. distribuído por quanta, residência de dados e 'síncrono por padrão, assíncrono quando necessário') — demonstrado ponta a ponta em Silicon Sandwiches (Monólito Modular vs. Microkernel + BFF) e Going, Going, Gone (8 microsserviços em 5 quanta distintos).

## §19.1 · Mudança de 'Moda' na Arquitetura, Critérios de Decisão e Isomorfismo Domínio/Arquitetura (pp. 597–605)

> **Ideia simples:** A 'moda' arquitetural muda continuamente sob sete forças (lições do passado, mudanças caóticas do ecossistema como Kubernetes, novas capacidades como contêineres Docker, aceleração como IA generativa, mudanças de domínio, tendências tecnológicas e fatores externos como licenciamento). Escolher o estilo certo exige avaliar seis critérios mais o Isomorfismo Domínio/Arquitetura (casar a forma do problema com a forma da arquitetura) e responder a três decisões: Monólito vs. Distribuído (quanta), Onde os dados vivem e Síncrono vs. Assíncrono ('use comunicação síncrona por padrão, assíncrona quando necessário').

A resposta inicial para 'qual estilo devo usar?' é **'Depende!'** (p. 597). A Seção 19.1 lista **sete forças que impulsionam as mudanças de 'moda' na arquitetura** (pp. 597–599): (1) **Observações do passado** — novos estilos corrigem dores de anteriores (como repensar reutilização de código após a SOA); (2) **Alterações no ecossistema** — mudança constante e imprevisível (ex.: Kubernetes foi de desconhecido a rotina diária e pode ser substituído); (3) **Novas capacidades** — mudanças de paradigma como **contêineres Docker** transformando práticas e ferramentas; (4) **Aceleração** — velocidade crescente exemplificada pela ascensão da **IA generativa**; (5) **Alterações de domínio** — evolução dos negócios e fusões; (6) **Mudanças tecnológicas** com impacto claro em resultados; e (7) **Fatores externos** — pressões não técnicas como **custos proibitivos de licenciamento** forçando migrações.

A Seção 19.2 estabelece **seis critérios de decisão** antes de escolher o estilo (pp. 599–602): (1) **O Domínio** (especialmente o que afeta '-ilidades' operacionais); (2) **Características Arquiteturais com impacto estrutural** (estilos genéricos atendem quase qualquer domínio — a diferença real está no suporte às '-ilidades', razão de os gráficos em estrela da Parte II compararem características e não domínios); (3) **Arquitetura de Dados** (colaboração com arquitetos de dados e sistemas legados); (4) **Implantações em Nuvem** (custos de tráfego/armazenamento; a nuvem transformou elasticidade, antes 'mágica' on-premises, em parâmetros de configuração); (5) **Fatores Organizacionais** (limites de orçamento de nuvem, planos de fusões e aquisições pedindo soluções abertas de integração); e (6) **Processos, Equipes e Operações** (organizações sem maturidade ágil sofrem gravemente com Microsserviços).

**Isomorfismo Domínio/Arquitetura** (**Figuras 19-1 e 19-2**, pp. 602–604): Do grego *isos* ('igual') e *morph* ('forma'), isomorfismo é um mapa que preserva relações — a 'forma' genérica da arquitetura (**Figura 19-1**: faixas horizontais em Camadas vs. grade de domínios no Monólito Modular; **Figura 19-2**: contêiner Monolítico vs. rede Distribuída). O bom isomorfismo casa a forma do problema com o estilo: **Microkernel** encaixa-se em personalização via plug-ins; **Arquitetura Baseada em Espaço** encaixa-se em **análise de genomas** exigindo muitos processadores discretos. Inversamente, alta escalabilidade sofre em monólitos acoplados, e uma **aplicação de seguros com formulários de várias páginas** onde cada página depende do contexto das anteriores tem alto acoplamento semântico — inadequada para Microsserviços e muito mais alinhada à **Arquitetura Baseada em Serviços**.

Tudo converge em **três decisões finais** (pp. 604–605): (1) **Monólito vs. Distribuído?** Avalie pelo quantum arquitetural do Cap. 7; (2) **Onde os dados devem viver?** Banco único/poucos no monólito vs. particionamento e fluxo de dados em sistemas distribuídos; (3) **Comunicação Síncrona vs. Assíncrona?** Síncrona é mais simples de projetar e depurar; assíncrona traz escala/desempenho ao custo de condições de corrida, deadlocks e sincronização. **Dica (p. 605): *Use comunicação síncrona por padrão, assíncrona quando necessário.*** O resultado final entrega: a **topologia escolhida** (com eventuais hibridizações), **ADRs** para as decisões mais difíceis e **funções de aptidão** protegendo princípios e '-ilidades'.

### Princípio: Case a Forma da Arquitetura com a Forma do Problema — Adote Monólito e Síncrono por Padrão Até os Quanta Provarem o Contrário
- **Regra:** Avalie os seis critérios de contexto e o isomorfismo domínio/arquitetura em vez de seguir modismos, aplicando o funil de três perguntas (quanta -> dados -> síncrono por padrão, assíncrono quando necessário) para entregar topologia + ADRs + funções de aptidão.
- **Por que vale:** Fracassos arquiteturais raramente vêm de código ruim dentro de um estilo — vêm de escolher um estilo cuja forma estrutural briga com o acoplamento semântico do domínio, a maturidade da equipe ou as '-ilidades' operacionais.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Lista as 7 forças da mudança de 'moda' arquitetural: observações do passado, alterações no ecossistema (Kubernetes), novas capacidades (Docker), aceleração (IA generativa), alterações de domínio, mudanças tecnológicas e fatores externos (custos de licenciamento) (pp. 597–599).
- Define 6 critérios de decisão: domínio, características arquiteturais, arquitetura de dados, implantações em nuvem (comoditizando elasticidade), fatores organizacionais (custo de nuvem, fusões/aquisições) e maturidade de processos/equipes/operações (maturidade ágil para microsserviços) (pp. 599–602).
- Define Isomorfismo Domínio/Arquitetura (grego isos + morph; Figuras 19-1 e 19-2, pp. 602–604), citando Microkernel para personalização, Baseada em Espaço para análise de genomas e Baseada em Serviços (NÃO Microsserviços) para formulários multipágina de seguros.
- Formula as 3 decisões finais (Monólito vs. Distribuído, Residência de dados, Síncrono vs. Assíncrono) com a Dica 'Use comunicação síncrona por padrão, assíncrona quando necessário' (p. 605) e cita os 3 entregáveis: topologia (com híbridos), ADRs e funções de aptidão.

**Inferência:**
- O contraexemplo do formulário multipágina de seguros (p. 604) é uma heurística excelente em revisões: alto acoplamento semântico entre passos sequenciais resiste à distribuição fina — favorecendo Baseada em Serviços ou Monólito Modular.
- Avaliar maturidade Ágil/DevOps ANTES de escolher Microsserviços evita o fracasso mais comum: adotar um estilo dependente de automação 5★ com ciclos manuais trimestrais de QA.

*O scorecard de seleção com 6 critérios abaixo é um exemplo criado aplicando a Seção 19.2 e o teste de isomorfismo a uma plataforma B2B de sinistros.*

### Exemplo Prático (Criado): Aplicando o Funil de Decisão da Seção 19.2 a um App de Sinistros Multipágina
- **Cenário:** Uma seguradora média quer reconstruir um assistente de subscrição em 7 passos (cada passo depende dos anteriores), tem 20 devs com CI moderado e planeja adquirir 2 seguradoras regionais no próximo ano.
- **Implementação:** Avalie os 6 critérios + isomorfismo + funil de 3 perguntas antes de escolher o estilo.

```text
1. Isomorphism: High semantic coupling across 7 dependent form pages -> rejects Microservices!
2. Team/Process Maturity: Moderate CI/CD -> rejects $$$$$ Microservices / Space-Based.
3. Org Factor (M&A): Planned acquisitions -> favors clear coarse boundaries + clean APIs.
4. Three Decisions:
   - Quanta: 2–3 coarse domains (Underwriting, PolicyAdmin, Claims) -> Service-Based (Ch. 14)
   - Data: Shared domain-partitioned relational DB with clean logical schemas
   - Communication: Synchronous REST by default; async queue ONLY for slow PDF generation.
5. Outputs: Service-Based Topology + ADR-001 (why not Microservices) + ArchUnit schema guard.
```

- **Resultado:** A equipe evita uma armadilha cara de microsserviços, entrega o assistente 3× mais rápido e mantém costuras grossas limpas prontas para integrar as aquisições.

### Como Aplicar
1. Audite os 6 critérios (Domínio, Top-3 '-ilidades', Arquitetura de Dados, Economia de Nuvem, Fatores Organizacionais/M&A e Maturidade Ágil/Ops).
2. Cheque o Isomorfismo Domínio/Arquitetura: a forma natural do problema casa com Camadas, Monólito Modular, Microkernel, Baseada em Serviços, EDA, Espaço ou Microsserviços?
3. Responda às 3 perguntas estruturais em ordem: (1) Monólito vs. Distribuído (quanta), (2) Residência de dados, (3) Síncrono por padrão, assíncrono só quando necessário.
4. Produza os 3 entregáveis concretos: diagrama de topologia (incluindo híbridos), ADRs dos trade-offs críticos e funções de aptidão automatizadas.
- **Onde usar:** Todo kickoff de projeto novo, grande replataforma ou escolha de estilo em revisões arquiteturais.
- **Quando NÃO usar:** Nunca escolha um estilo apenas por estar na moda em conferências ou currículos sem verificar isomorfismo de domínio e maturidade da equipe.
- **Verificação:** Sua escolha de estilo produziu os três entregáveis — topologia, ADRs documentando trade-offs e funções de aptidão — e justificou explicitamente cada comunicação assíncrona sobre a síncrona?

### Trade-Offs e Erros Comuns
- **Comunicação síncrona por padrão vs. Comunicação assíncrona quando necessário (p. 605)** Chamadas síncronas simplificam drasticamente projeto, implementação, tratamento de erros e depuração, enquanto mensageria assíncrona libera escala/elasticidade/desacoplamento ao custo de condições de corrida, deadlocks e sincronização.
- [Erro comum] Seguir moda para currículo: adotar Microsserviços sem maturidade ágil ou múltiplos quanta distintos.
- [Erro comum] Brigar contra o isomorfismo domínio/arquitetura (ex.: forçar formulários multipágina acoplados em microsserviços minúsculos).
- [Erro comum] Adotar mensageria assíncrona em tudo por padrão antes de provar que chamadas síncronas gargalam alguma característica operacional.

### Links
- [builds-on] **scope-of-architecture-characteristics/sec-7-2-synchronous-communication-and-scope-decision-tree**: O funil de três perguntas da Seção 19.2 expande diretamente a árvore de decisão quântica em 4 etapas do Capítulo 7 com lentes organizacionais, de nuvem e de isomorfismo.

- **Termos de busca:** shifting fashion 7 forces Kubernetes Docker generative AI licensing decision criteria domain architecture isomorphism Greek isos morph Layered Modular Monolith Monolithic Distributed genome analysis multi-page insurance form Service-Based sync by default async when needed ADR fitness function isomorfismo arquitetura moda critérios decisão síncrono assíncrono

---

## §19.2 · Estudo de Caso Monolítico: Silicon Sandwiches (Monólito Modular vs. Microkernel + BFF) (pp. 606–610)

> **Ideia simples:** Como Silicon Sandwiches precisa de apenas 1 quantum arquitetural e tem orçamento enxuto, dois designs monolíticos limpos competem: (1) Monólito Modular (Figura 19-3) — módulos de domínio com 1 banco relacional e 1 UI web responsiva, tratando personalização por um componente explícito `Overrides` verificado por função de aptidão; e (2) Microkernel (Figura 19-4) — explorando isomorfismo domínio/arquitetura ao isolar personalizações `Common` e `Local` em plug-ins desacoplados (cada qual com seus próprios dados), encimados por uma camada fina de adaptadores Backends for Frontends (BFF) para iOS, Android, JSON e Web. Ambos usam comunicação síncrona.

Retomando o kata **Silicon Sandwiches** (Cap. 5 e Cap. 9), a análise de características mostrou que **um único quantum arquitetural** basta e o orçamento enxuto torna a simplicidade monolítica atraente (p. 606). Os autores comparam **dois designs monolíticos completos** — ambos usando **comunicação síncrona**, pois não há requisitos extremos de elasticidade nem operações demoradas (p. 610).

**Opção 1: Monólito Modular** (**Figura 19-3**, pp. 606–608): Uma unidade implantável com um banco relacional e uma única **UI baseada na Web** (bem projetada para mobile) para manter o custo baixo. Cada domínio do Cap. 9 (`Purchase`, `Promotion`, `MakeOrder`, `Deliver`, `ManageInventory`, `Recipes`, `Location`) vira um componente — idealmente separando tabelas do banco alinhadas aos componentes para facilitar eventual migração futura para arquitetura distribuída. Como o estilo não trata personalização nativamente, cria-se um ponto de extensão **`Overrides`** (`Recipes`, `Inventory`, `Promotion`, `Location`) que cada componente personalizável deve consultar (regra perfeita para governar com uma **função de aptidão arquitetural**!).

**Opção 2: Microkernel + BFF** (**Figura 19-4**, pp. 608–610): Aplica **isomorfismo domínio/arquitetura** diretamente à personalização. O **sistema central (core)** reúne `Purchase [Order|Payment]`, `Deliver [Address]` e um banco relacional central. As personalizações moram em **plug-ins** desacoplados: um **plug-in `Common`** (com seu banco) e vários **plug-ins `Local`** (cada um com `Recipes`, `Inventory`, `Promotion`, `Location` e **seus próprios dados**, sem acoplamento entre plug-ins). Como diferencial, aplica o padrão **Backends for Frontends (BFF)** na camada de API como adaptadores microkernel finos: o núcleo fornece dados genéricos e cada adaptador BFF personaliza formato, paginação e latência para **iOS**, **Android**, **JSON** e **Web** — facilitando suportar novos dispositivos no futuro.

### Princípio: Compare Múltiplos Monólitos Isomórficos Antes de Saltar para Complexidade Distribuída
- **Regra:** Quando 1 quantum bastar, contraste Monólito Modular (módulos de domínio simples + componente explícito de extensão governado por função de aptidão) contra Microkernel (plug-ins de personalização + adaptadores BFF opcionais), mantendo tabelas alinhadas aos domínios para evolução futura.
- **Por que vale:** Mesmo em monólitos de quantum único, a escolha de estilo altera profundamente quão naturalmente personalização, múltiplos dispositivos (BFF) e migração futura funcionam.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Apresenta a Opção 1 para Silicon Sandwiches: Monólito Modular (Figura 19-3, pp. 606–608) com banco relacional único, UI web única otimizada para mobile, separação opcional de tabelas por domínio para futura migração e ponto `Overrides` validado por função de aptidão.
- Apresenta a Opção 2: Microkernel (Figura 19-4, pp. 608–610) com Núcleo (`Purchase`, `Deliver` + DB), plug-in `Common`, plug-ins `Local` desacoplados (cada um com seus dados) e adaptadores Backends for Frontends (BFF) para iOS, Android, JSON e Web.
- Confirma que ambas as opções usam comunicação síncrona por ausência de elasticidade extrema ou operações longas (p. 610).

**Inferência:**
- Monólito Modular vence quando o orçamento é mais apertado e uma UI web responsiva basta; Microkernel + BFF vence quando customizações por loja e clientes nativos (iOS/Android) se multiplicam.
- Usar ArchUnit para garantir que todo módulo personalizável consulte `Overrides` impede regressões silenciosas no Monólito Modular.

*A função de aptidão ArchUnit verificando chamadas a `Overrides` abaixo é um exemplo criado implementando a recomendação da p. 608.*

### Exemplo Prático (Criado): Garantindo o Contrato de `Overrides` no Monólito Modular com uma Função de Aptidão ArchUnit
- **Cenário:** A Silicon Sandwiches lança o Monólito Modular da Figura 19-3; um desenvolvedor adiciona `SeasoningPromotions` em `Promotion` e esquece de consultar as personalizações locais.
- **Implementação:** Adicione a função de aptidão em tempo de build sugerida na p. 608 garantindo que todo pacote personalizável dependa de `..overrides..`.

```text
@ArchTest
static final ArchRule customizableDomainsMustConsultOverrides =
    classes().that().resideInAnyPackage(
        "..recipes..", "..inventory..", "..promotion..", "..location.."
    ).and().areAnnotatedWith(CustomizableCapability.class)
    .should().dependOnClassesThat().resideInAPackage("..overrides..");
```

- **Resultado:** O CI barra automaticamente recursos sem consulta a `Overrides`, preservando a simplicidade do Monólito Modular até o volume de franquias justificar plug-ins Microkernel.

### Como Aplicar
1. Confirme que 1 quantum arquitetural basta antes de descartar estilos distribuídos.
2. Compare Monólito Modular (`Overrides` + UI web única) vs. Microkernel (plug-ins isolados + adaptadores BFF) contra orçamento, taxa de personalização e diversidade de dispositivos.
3. Alinhe tabelas do banco aos módulos de domínio em ambas as opções para baratear futura extração distribuída.
4. Mantenha comunicação síncrona e proteja contratos de personalização com funções de aptidão.
- **Onde usar:** Aplicações comerciais de quantum único que precisam de personalização regional/por franquia ou múltiplos dispositivos com orçamento disciplinado.
- **Quando NÃO usar:** Não crie adaptadores BFF separados para iOS/Android/JSON se o produto entrega apenas uma SPA web responsiva.
- **Verificação:** As tabelas de domínio estão logicamente separadas por componente de modo que extrair um domínio no futuro dispense desembaraçar esquemas monolíticos?

### Trade-Offs e Erros Comuns
- **Silicon Sandwiches: Monólito Modular (Fig. 19-3) vs. Microkernel + BFF (Fig. 19-4)** Monólito Modular minimiza custo e complexidade iniciais com uma UI web responsiva e um módulo `Overrides`; Microkernel + BFF adiciona estrutura de plug-ins e adaptadores BFF para isolar dados locais por loja e otimizar iOS/Android/Web.
- [Erro comum] Espalhar personalizações ad-hoc pelos módulos de domínio sem contrato `Overrides` nem plug-ins governados.
- [Erro comum] Introduzir filas assíncronas em um monólito de quantum único sem pressão de latência ou elasticidade.

### Links
- [applies] **modular-monolith-architecture/sec-11-1-topology-and-domain-partitioning**: A Figura 19-3 aplica concretamente os princípios do Monólito Modular do Capítulo 11 ao domínio Silicon Sandwiches.
- [applies] **microkernel-architecture/sec-13-1-topology-core-and-plugins**: A Figura 19-4 aplica concretamente o estilo Microkernel do Capítulo 13 com adaptadores BFF aos requisitos de personalização da Silicon Sandwiches.

- **Termos de busca:** Silicon Sandwiches modular monolith Overrides endpoint fitness function Microkernel Common Local plug-ins Backends for Frontends BFF iOS Android JSON Web synchronous communication single quantum Sanduíches de Silício monólito modular microkernel BFF

---

## §19.3 · Estudo de Caso Distribuído: Going, Going, Gone (8 Microsserviços, Protocolos e 5 Quanta Arquiteturais) (pp. 610–616)

> **Ideia simples:** Diferentemente de Silicon Sandwiches, Going, Going, Gone (GGG) exige '-ilidades' operacionais radicalmente distintas entre papéis (confiabilidade do leiloeiro vs. escalabilidade massiva de licitantes e streaming somente leitura). Entre EDA e Microsserviços, Microsserviços vence por suportar variações finas de características operacionais por serviço — resultando em 8 microsserviços concretos para 3 interfaces (Licitante, Leiloeiro, Streamer), combinando protocolos síncronos (`REST`, `BLS`, `RTP`) com filas assíncronas `AMQP` (destacando o buffer para o serviço lento `Payment` de 500 ms!) e resolvendo-se exatamente em 5 Quanta Arquiteturais: Payment, Auctioneer, Bidder, Bidder Streams e Bid Tracker.

Retomando o kata **Going, Going, Gone (GGG)** do Capítulo 8, áreas distintas do sistema exigem características operacionais conflitantes (confiabilidade/disponibilidade do leiloeiro vs. escala/elasticidade massiva dos licitantes, pp. 610–611). Entre **Arquitetura Orientada a Eventos** e **Microsserviços**, os autores escolhem **Microsserviços** por suportar melhor a **variação de características operacionais por serviço** (EDA pura separa peças mais por comunicação orquestrada vs. coreografada). O ponto fraco de Microsserviços — **desempenho** — é mitigado no design evitando orquestração excessiva e fragmentação exagerada de dados.

Na topologia resultante (**Figura 19-5**, pp. 612–615), o GGG atende **três interfaces distintas** — **Licitante (Bidder)**, **Leiloeiro (Auctioneer)** e **Streamer** (fluxo somente leitura de vídeo e lances permitindo otimizações exclusivas) — apoiadas por **oito microsserviços** alinhados aos componentes do Cap. 8: (1) **`Bid Capture`** (canal sem banco capturando lances online via `AMQP` para `Bid Tracker` e `Bid Streamer`); (2) **`Bid Streamer`** (transmissão somente leitura de alto desempenho via `BLS` com seu próprio banco); (3) **`Bid Tracker`** (unifica e ordena quase em tempo real os fluxos assíncronos de `Auctioneer Capture` e `Bid Capture` via filas que absorvem taxas muito diferentes, com seu próprio banco); (4) **`Auctioneer Capture`** (separado de `Bid Capture` pelas características distintas, via `AMQP`); (5) **`Auction Session`** (gerencia o fluxo de cada leilão via `REST`); (6) **`Payment`** (provedor de pagamento terceirizado acionado assincronamente via fila ao encerrar leilões — absorvendo seu limite de **500 ms por pagamento** quando vários leilões terminam juntos para evitar timeouts!); (7) **`Video Capture`** (captura vídeo ao vivo via `RTP`); e (8) **`Video Streamer`** (transmite vídeo somente leitura via `BLS`).

Aplicando a análise quântica do Capítulo 7, o GGG resolve-se exatamente em **cinco Quanta Arquiteturais** (**Figura 19-6**, pp. 615–616): (1) **`Payment`**, (2) **`Auctioneer`** (`Auction Session` + `Auctioneer Capture`), (3) **`Bidder`** (`Bid Capture`), (4) **`Bidder Streams`** (`Bid Streamer`, `Video Streamer`, `Video Capture`) e (5) **`Bid Tracker`**. Instâncias múltiplas aparecem como pilhas de contêineres. Os autores concluem com lucidez (p. 616): este **NÃO é o único design 'correto' ou 'melhor'** — ele representa o **conjunto menos pior de trade-offs**, combinando Microsserviços com mensageria assíncrona seletiva.

### Princípio: Projete Explicitamente em Torno das Fraquezas do Estilo Escolhido e Isole Taxas Desiguais com Filas Assíncronas
- **Regra:** Combine Microsserviços com filas assíncronas seletivas sempre que características operacionais colidirem (como rajadas de lances alimentando um gateway Payment de 500 ms) e valide visualmente cada fronteira quântica.
- **Por que vale:** Todo estilo tem fraquezas (como Responsividade 2★ em Microsserviços); hibridização seletiva com streaming somente leitura e filas assíncronas neutraliza fraquezas sem abrir mão dos pontos fortes.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Explica por que Microsserviços vence EDA pura no GGG (variação de características operacionais entre papéis) e projeta ativamente em torno da fraqueza de desempenho de Microsserviços (pp. 610–611).
- Lista as 3 UIs (Licitante, Leiloeiro, Streamer) e todos os 8 microsserviços da Figura 19-5 (pp. 612–615): Bid Capture (sem banco, AMQP), Bid Streamer (BLS somente leitura + DB), Bid Tracker (unifica fluxos assíncronos + DB), Auctioneer Capture (AMQP), Auction Session (REST), Payment (fila assíncrona absorvendo 500 ms + DB), Video Capture (RTP) e Video Streamer (BLS).
- Identifica exatamente os 5 Quanta Arquiteturais na Figura 19-6 (pp. 615–616): Payment, Auctioneer, Bidder, Bidder Streams e Bid Tracker — concluindo tratar-se do conjunto menos pior de trade-offs.

**Inferência:**
- Note como o GGG aplica a regra síncrono-por-padrão: `Auction Session` (`REST`), `Bid Streamer`/`Video Streamer` (`BLS`) e `Video Capture` (`RTP`) seguem síncronos onde tempo real importa, enquanto filas `AMQP` surgem exatamente nas 4 costuras de descompasso de taxa.
- Mapear componentes lógicos do Cap. 8 1-para-1 para os microsserviços do Cap. 19 comprova o retorno de projetar arquitetura lógica antes da física.

*A matriz de SLA e protocolos dos 5 quanta abaixo sintetiza e estende as Figuras 19-5 e 19-6 em uma especificação operacional de implantação.*

### Exemplo Prático (Criado): Especificação Operacional de SLA e Protocolos nos 5 Quanta do GGG
- **Cenário:** Engenheiros de plataforma precisam de metas de autoescala, protocolos e disponibilidade para cada quantum do GGG da Figura 19-6.
- **Implementação:** Atribua políticas distintas de escala, protocolos síncronos/assíncronos e persistência por quantum.

```text
Q1 Auctioneer    [Auction Session (REST), Auctioneer Capture (AMQP)] -> 99.99% avail, low scale
Q2 Bidder        [Bid Capture (AMQP, stateless)]                     -> Extreme horizontal autoscale
Q3 BidderStreams [Bid Streamer (BLS+DB), Video Streamer (BLS), Video Capture (RTP)] -> CDN/read-opt
Q4 BidTracker    [Bid Tracker (AMQP in/out + DB)]                    -> Strict ordering, high throughput
Q5 Payment       [Payment (Async Queue in + DB, 500ms/tx)]           -> Durable FIFO buffer, 0 timeouts
```

- **Resultado:** Cada quantum escala e evolui com seu próprio perfil de custo/confiabilidade sem impor 99,99% do Leiloeiro nem os 500 ms do Payment ao restante do sistema.

### Como Aplicar
1. Mapeie componentes lógicos do Capítulo 8 para serviços distribuídos candidatos.
2. Escolha o estilo distribuído principal alinhado ao vetor dominante (Microsserviços quando características operacionais variam fortemente entre serviços).
3. Mantenha caminhos em tempo real síncronos (`REST`/`BLS`/`RTP`) e insira filas assíncronas estritamente onde taxas/latências divergem (como `Payment` de 500 ms).
4. Pinte o diagrama final por Quantum Arquitetural (Figura 19-6) para garantir zero acoplamento síncrono acidental entre quanta.
- **Onde usar:** Sistemas distribuídos multiquanta com papéis heterogêneos, mistura de streaming somente leitura com rajadas de escrita e gateways externos com limite de taxa.
- **Quando NÃO usar:** Não copie o blueprint de 5 quanta do GGG para uma loja simples de 1 quantum como a Silicon Sandwiches.
- **Verificação:** Você consegue rotular cada seta do diagrama como síncrona ou assíncrona E desenhar fronteiras quânticas sem sobreposição em torno de cada grupo independente de '-ilidades'?

### Trade-Offs e Erros Comuns
- **Microsserviços + filas assíncronas seletivas vs. Arquitetura Orientada a Eventos Pura no GGG** Microsserviços suporta melhor variações finas de características operacionais entre Leiloeiro, Licitantes, Streams, Tracker e Pagamento, enquanto filas assíncronas seletivas neutralizam o gargalo síncrono em Payment e Bid Tracker.
- [Erro comum] Chamar sincronamente um serviço terceirizado `Payment` de 500 ms quando dezenas de leilões encerram simultaneamente.
- [Erro comum] Buscar a mítica 'arquitetura perfeitamente correta' em vez de documentar o conjunto menos pior de trade-offs.
- [Erro comum] Unir `Bid Capture` e `Auctioneer Capture` apesar das necessidades opostas de escalabilidade vs. confiabilidade.

### Links
- [completes] **component-based-thinking/sec-8-5-case-study-going-going-gone**: A Seção 19.4 transforma os componentes lógicos do Going, Going, Gone do Capítulo 8 diretamente em microsserviços físicos, protocolos e 5 quanta arquiteturais.

- **Termos de busca:** Going Going Gone GGG microservices 8 services 3 UIs Bidder Auctioneer Streamer Bid Capture Bid Streamer Bid Tracker Auctioneer Capture Auction Session Payment 500ms Video Capture Video Streamer REST AMQP BLS RTP 5 quanta Payment Auctioneer Bidder Bidder Streams Bid Tracker least worst trade-offs

---

## Todas as 6 Figuras Inspecionadas (Redesenhos Originais)

### Figure 19-1 (p. 603, PDF 603) — Comparação Entre Representações Isomórficas de Monólitos em Camadas e Modulares
- **O que mostra:** Formas isomórficas lado a lado: Arquitetura em camadas (um monólito dividido em 3 camadas técnicas horizontais) vs. Monólito modular (um monólito dividido em grade 2×3 de 6 módulos de domínio).
- **Como ler:** Leia apenas a geometria — faixas horizontais indicam particionamento técnico, enquanto blocos em grade indicam particionamento por domínio.
- **Insight:** O isomorfismo arquitetural permite avaliar instantaneamente se a forma estrutural de um estilo casa com o domínio do problema.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-19-1.svg

```text
  Layered: [ ==== / ==== / ==== ]    Modular Monolith: [ [][][] / [][][] ]
```

### Figure 19-2 (p. 603, PDF 603) — Representações Isomórficas dos Estilos Monolítico vs. Distribuído
- **O que mostra:** Esquerda: Arquiteturas monolíticas (dois módulos dentro de uma fronteira implantável); Direita: Arquiteturas distribuídas (quatro nós independentes conectados externamente em anel pela rede).
- **Como ler:** Contraste o envelope único de implantação à esquerda com as quatro fronteiras independentes à direita.
- **Insight:** Formas isomórficas macro tornam inconfundível a fronteira entre implantação única e falácias de rede distribuída.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-19-2.svg

```text
  Monolithic: [ [Mod A] [Mod B] ]     Distributed: [S1]--[S2] / |  | / [S3]--[S4]
```

### Figure 19-3 (p. 608, PDF 608) — Implementação Monólito Modular de Silicon Sandwiches
- **O que mostra:** Interface de usuário única (6 componentes) sobre um monólito de quantum único contendo os componentes de domínio (Purchase, Promotion, MakeOrder, Deliver, ManageInventory, Recipes, Location) consultando um componente explícito Overrides sobre um único Banco de Dados.
- **Como ler:** Siga as setas de fluxo de domínio para baixo observando como cada módulo Local personalizável aponta para Overrides.
- **Insight:** Quando um estilo não oferece personalização nativa, modele-a como gancho explícito de domínio (`Overrides`) protegido por função de aptidão.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-19-3.svg

```text
  [Web UI (6 comps)] <-> [Monolith: Overrides <-- Purchase/Promotion/MakeOrder/Deliver/Inv/Recipes/Loc] <-> (DB)
```

### Figure 19-4 (p. 610, PDF 610) — Implementação Microkernel de Silicon Sandwiches com Adaptadores API BFF
- **O que mostra:** Quatro clientes (iOS, Android, JSON, Web) acessando via adaptadores Backends for Frontends (BFF) um Núcleo Microkernel (Purchase + Deliver + Banco central) ligado a um plug-in Common e plug-ins Local empilhados (cada um com seu Banco).
- **Como ler:** Note o duplo isomorfismo microkernel: isolamento por plug-ins para lojas embaixo E adaptadores finos BFF por dispositivo em cima.
- **Insight:** Microkernel + BFF isola com limpeza os dados de personalização por loja e otimiza cada dispositivo sem sobrecarga distribuída.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-19-4.svg

```text
  [iOS][Android][JSON][Web] <-> [API Layer: BFF Adapters] <-> [Common Plug-in] <- [Core: Purchase/Deliver+DB] -> [Local Plug-ins + DBs]
```

### Figure 19-5 (p. 613, PDF 613) — Implementação de Microsserviços do Going, Going, Gone (GGG)
- **O que mostra:** Três fontes de atores (Leiloeiro, Licitantes Online, Câmera ao Vivo) acessando uma Camada de API via REST, AMQP, BLS e RTP para 8 microsserviços (Auction Session, Auctioneer Capture, Bid Capture, Bid Streamer+DB, Video Streamer, Video Capture, Bid Tracker+DB, Payment+DB) interligados por filas assíncronas.
- **Como ler:** Diferencie setas contínuas em tempo real (REST, BLS, RTP) das ligações tracejadas AMQP/filas absorvendo taxas desiguais.
- **Insight:** Filas assíncronas seletivas protegem serviços frágeis com limite de taxa (Payment de 500 ms) e unificam ritmos distintos de lances no Bid Tracker.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-19-5.svg

```text
  [Auctioneer/Bidders/Cam] -> [API: REST/AMQP/BLS/RTP] -> [AuctionSession, AuctioneerCap, BidCap, BidStream+DB, VidStream, VidCap] --(queues)--> [BidTracker+DB] --(queue)--> [Payment+DB]
```

### Figure 19-6 (p. 616, PDF 616) — Os Cinco Limites Quânticos para Going, Going, Gone
- **O que mostra:** A topologia GGG da Figura 19-5 agrupada em 5 Quanta Arquiteturais distintos: Q1 Auctioneer (Auction Session + Auctioneer Capture), Q2 Bidder (Bid Capture), Q3 Bidder Streams (Bid Streamer + Video Streamer + Video Capture), Q4 Bid Tracker e Q5 Payment.
- **Como ler:** Acompanhe cada cor entre endpoints da API, serviços e bancos — veja como toda fronteira entre quanta atravessa uma fila assíncrona!
- **Insight:** A análise quântica transforma '-ilidades' abstratas em fronteiras físicas nítidas de implantação, escala, dados e comunicação assíncrona.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-19-6.svg

```text
  5 Quanta: [Q1: Auctioneer] | [Q2: Bidder] | [Q3: Bidder Streams] | [Q4: Bid Tracker] | [Q5: Payment]
```
