# Arquitetura de Software: As Partes Difíceis — Análises Modernas de Trade-Off para Arquiteturas Distribuídas

- **Código:** SAHP
- **Autores:** Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani
- **Edição:** 1ª Edição (2021 · 15 capítulos · 462 páginas) (O'Reilly Media, 2021 · 462 pp.)
- **Pilar:** Arquitetura e Sistemas Distribuídos
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts

## Tese Central

Na arquitetura de software distribuída moderna, não existem 'boas práticas' universais nem balas de prata — apenas conjuntos concorrentes de trade-offs complexos entrelaçados entre estrutura de código, dados operacionais e analíticos, estilo de comunicação, consistência, coordenação e contratos. Como os microsserviços trazem os limites de dados para dentro de contextos delimitados, dados e transacionalidade se tornam preocupações arquiteturais de primeira classe. Em vez de prescrever ferramentas passageiras, o livro equipa arquitetos com um framework replicável para desembaraçar dimensões, identificar acoplamento estático e dinâmico via quanta arquiteturais, avaliar trade-offs de forma objetiva, documentar decisões em ADRs e governá-las continuamente com fitness functions automatizadas.

## Estrutura do Livro

O livro começa no Capítulo 1 estabelecendo por que problemas arquiteturais não têm 'boas práticas', apresentando ADRs, fitness functions automatizadas e o estudo de caso contínuo da migração do monólito Sysops Squad Saga. A Parte I ('Separando as Coisas', Capítulos 2–7) foca acoplamento estático e decomposição estrutural: quanta arquiteturais, direcionadores de modularidade, métricas de decomponibilidade, 6 padrões de decomposição baseada em componentes, decomposição de bancos operacionais em 8 tipos de banco de dados e desintegradores vs. integradores de granularidade. A Parte II ('Juntando as Coisas Novamente', Capítulos 8–15) aborda acoplamento dinâmico e comunicação distribuída: padrões de reuso, propriedade de dados e consistência eventual, acesso distribuído a dados, orquestração vs. coreografia, todos os 8 padrões de sagas transacionais, contratos estritos a flexíveis, dados analíticos e Data Mesh, culminando em um framework geral para construir sua própria análise de trade-offs.

### Como Explicar para Humanos

Ensine este livro como uma disciplina em dois atos baseada em um lema central: 'Não procure o melhor design — encontre a combinação menos pior de trade-offs.' Comece pelo Quantum Arquitetural como unidade de acoplamento estático e dinâmico (para que engenheiros parem de confundir 'implantado separadamente' com 'realmente desacoplado'). Percorra a Parte I como uma cirurgia controlada (justificar modularidade -> medir decomponibilidade -> aplicar os 6 padrões de componentes -> dividir dados operacionais -> equilibrar integradores vs. desintegradores de granularidade). Em seguida, percorra a Parte II reconectando os órgãos separados (reuso, propriedade de dados, acesso de leitura, workflows, 8 topologias de sagas, contratos e Data Mesh), usando a Sysops Squad Saga para ancorar cada tabela de trade-offs em consequências concretas.

### Como Operacionalizar em LLMs e Agentes

Ao atuar como consultor arquitetural ou agente de geração de código, nunca adote 'microsserviços + Kafka + sagas' como boa prática automática. Primeiro desembarace as dimensões entrelaçadas (acoplamento estático vs. dinâmico, dados operacionais vs. analíticos, comunicação x consistência x coordenação). Sempre avalie desintegradores contra integradores antes de dividir serviços ou tabelas, explicite matrizes de trade-offs ancoradas nos cenários reais do domínio do usuário (evitando a armadilha fora de contexto), registre decisões arquiteturais em ADRs concisos (Contexto/Decisão/Consequências) e gere fitness functions executáveis (ArchUnit, NetArchTest, testes de dependência/contrato) para que os limites arquiteturais sobrevivam a edições futuras assistidas por IA.

## Princípios Fundamentais

- **Busque a Combinação Menos Pior de Trade-Offs:** Todo problema arquitetural não trivial é único e sem boa prática universal; arquitetos têm sucesso ao desembaraçar dimensões, analisar acoplamento e otimizar a combinação menos pior de características concorrentes para um contexto específico.
- **Use Quanta Arquiteturais para Medir o Desacoplamento Real:** Um quantum arquitetural — artefato implantável independentemente com alta coesão funcional, alto acoplamento estático e acoplamento dinâmico síncrono — revela pontos ocultos de acoplamento como bancos compartilhados, mediadores centrais ou UIs monolíticas que colapsam topologias distribuídas em um único quantum.
- **Governe Decisões Arquiteturais com ADRs e Fitness Functions:** Documente o 'porquê' em ADRs concisos (Contexto, Decisão, Consequências) e transforme invariantes estruturais e operacionais em fitness functions contínuas e automatizadas em pipelines de CI/CD para que entregas urgentes nunca corroam silenciosamente os limites arquiteturais.
- **Construa Serviços a Partir de Componentes, Não Classes — e Use Arquitetura Baseada em Serviços como Degrau:** Nunca decomponha um monólito 'uma mordida de cada vez' de forma improvisada; verifique a decomponibilidade pelas métricas da Sequência Principal, achate e alinhe componentes em domínios primeiro e considere a arquitetura baseada em serviços antes de assumir toda a sobrecarga de dados e orquestração de microsserviços.
- **Trate Dados Operacionais e Analíticos como Preocupações Arquiteturais de Primeira Classe:** Colocar bancos de dados dentro de contextos delimitados transforma propriedade de esquema, joins entre tabelas, transações ACID, persistência poliglota, padrões de leitura e Data Products analíticos em trade-offs arquiteturais centrais que ditam diretamente os limites dos serviços.
- **Equilibre Desintegradores e Integradores de Granularidade:** O tamanho de um serviço nunca é uma constante universal; divida serviços quando escopo, volatilidade, escalabilidade, tolerância a falhas, segurança ou extensibilidade exigirem separação, e mantenha-os consolidados quando transações ACID, excesso de comunicação de workflow, código compartilhado ou relações fortes de dados dominarem.
- **Navegue Comunicação, Consistência e Coordenação como um Espaço 3D de Trade-Offs:** Em workflows distribuídos e sagas, comunicação síncrona vs. assíncrona, consistência atômica vs. eventual e coordenação orquestrada vs. coreografada exercem atração mútua, formando 8 padrões distintos de sagas cujos contratos e máquinas de estado devem refletir os modos reais de falha do domínio.
- **Evite a Armadilha Fora de Contexto Modelando Cenários Concretos do Domínio:** Listas genéricas de prós e contras falham porque trade-offs arquiteturais se invertem conforme cenários concretos de negócio, frequência de mudança e prioridades operacionais; sempre construa opções MECE, modele casos relevantes do domínio e apresente o trade-off essencial com clareza, sem evangelismo tecnológico.

---

## Cap. 1: O Que Acontece Quando Não Existem "Boas Práticas"?

- **Livro:** Arquitetura de Software: As Partes Difíceis (SAHP)
- **Parte:** Intro · Fundamentos da Análise Arquitetural de Trade-Offs
- **Páginas:** pp. 1–22 (PDF pp. 19–40)
- **Foco:** Mentalidade de Trade-Off e Governança
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts#no-best-practices

> **Ideia central:** Problemas arquiteturais são 'flocos de neve' únicos sem balas de prata ou boas práticas universais; arquitetos têm sucesso encontrando a combinação menos pior de trade-offs, tratando dados como preocupação arquitetural de primeira classe, documentando decisões em ADRs e automatizando a governança via fitness functions.

### Mapa de Seções

- **1.1 · Por Que "As Partes Difíceis" e Conselhos Atemporais:** A palavra 'hard' tem duplo sentido: difícil (trade-offs inéditos somados à política organizacional) e sólido (fundações estruturais caras de mudar depois). Como os ecossistemas de ferramentas se substituem continuamente (de SOA/ESBs para Linux open-source, Chef/Puppet, contêineres e Kubernetes), conselhos arquiteturais atemporais focam análise de trade-offs e o porquê das decisões, não frameworks passageiros.
  - Não procure o 'melhor design' — busque a combinação menos pior de trade-offs.
  - O princípio 'No Silver Bullet' de Fred Brooks segue válido: toda escolha arquitetural otimiza algumas características à custa de outras.
  - Mudanças de ecossistema (como o Linux se tornar operacionalmente gratuito via automação) redefinem quais estilos arquiteturais são viáveis.
- **1.2 · A Importância dos Dados na Arquitetura:** Os dados sobrevivem aos sistemas e às arquiteturas. Enquanto sistemas distribuídos antigos ainda compartilhavam um único banco relacional para integridade e transações, microsserviços inspirados em contextos delimitados de DDD trazem a persistência para dentro do serviço, elevando dados e transacionalidade a partes difíceis da arquitetura. O livro separa dados operacionais (OLTP — vendas, estoque e atualizações críticas) de dados analíticos (snapshots não transacionais, grafos e tendências de BI).
  - Trazer o banco de dados para dentro dos limites do serviço converte propriedade de dados e transacionalidade em decisões arquiteturais centrais.
  - Dados operacionais (OLTP) mantêm o negócio rodando; dados analíticos guiam previsões estratégicas e ML.
  - Times de arquitetura e dados precisam co-projetar fronteiras em vez de tratar a persistência como detalhe posterior.
- **1.3 · Registros de Decisão Arquitetural (ADRs):** ADRs (popularizados por Michael Nygard e marcados como 'Adopt' no Thoughtworks Technology Radar) registram escolhas arquiteturais relevantes em arquivos curtos de 1 a 2 páginas em Markdown/AsciiDoc versionados junto ao código. O livro padroniza uma estrutura direta: Título (frase nominal curta), Contexto (problema + alternativas), Decisão (escolha + justificativa) e Consequências (efeitos + trade-offs aceitos).
  - ADRs preservam o 'porquê' (Segunda Lei da Arquitetura de Software) muito depois de os autores originais saírem do time.
  - Todo ADR precisa explicitar alternativas consideradas e trade-offs aceitos na seção de Consequências.
  - Mantenha ADRs enxutos (1–2 páginas) para que engenheiros realmente os escrevam e leiam.
- **1.4 · Fitness Functions Arquiteturais e Governança Automatizada:** Uma fitness function arquitetural é qualquer mecanismo que realiza uma avaliação objetiva de integridade de uma ou mais características arquiteturais. Elas podem ser atômicas (uma característica isolada, como detectar ciclos via JDepend) ou holísticas (características interdependentes como segurança + performance), estáticas ou dinâmicas, automatizadas (checagens em CI/CD via ArchUnit/NetArchTest) ou manuais (revisão jurídica). Como os checklists de Atul Gawande, protegem princípios importantes-mas-não-urgentes contra a pressão de prazo — e, como ilustra o vazamento da Equifax em 2017 (Apache Struts), verificações contínuas no pipeline superam varreduras manuais.
  - Diferencie testes unitários de fitness functions perguntando: 'Este teste exige conhecimento de domínio?' Sim -> teste unitário/aceitação; Não -> fitness function.
  - Decomponha termos compostos vagos como 'agilidade' em características mensuráveis (implantabilidade, testabilidade, tempo de ciclo).
  - Embuta fitness functions em pipelines de CI/CD para que desenvolvedores não contornem acidentalmente invariantes estruturais ou de segurança.
- **1.5 · Vocabulário Comum e Introdução à Sysops Squad Saga:** Para manter a discussão ancorada em arquitetura ('porquê' acima de 'como'), o capítulo define termos centrais com simplicidade: Serviço, Acoplamento, Componente, Comunicação Síncrona/Assíncrona, Coordenação Orquestrada/Coreografada, Atomicidade e Contrato. Em seguida, apresenta o estudo de caso brownfield contínuo do livro: o sistema monolítico de chamados Sysops Squad da Penultimate Electronics (18 componentes nos namespaces ss.* e 24 tabelas normalizadas em 3FN com views de Reporting), sofrendo congelamentos frequentes, perda de chamados, releases mensais arriscados e risco de cancelamento da linha de negócio.
  - Dois artefatos estão acoplados se uma mudança em um puder exigir uma mudança no outro.
  - Um componente é um bloco construtivo arquitetural manifestado por pacote, namespace ou agrupamento de diretórios.
  - O trabalho arquitetural real acontece majoritariamente em sistemas brownfield como o Sysops Squad, não em exemplos greenfield artificiais.

### Fundamentação Teórica

Desenvolvedores se destacam ao pesquisar respostas de implementação porque bugs de frameworks e configurações de APIs se repetem de forma idêntica em milhares de projetos. Arquitetos de software enfrentam a realidade oposta: decisões estruturais relevantes combinam estratégia de negócio, topologia de times, modelos legados de dados, limites regulatórios e SLAs operacionais em 'flocos de neve' únicos. Como maximizar uma característica arquitetural (como escalabilidade ou desacoplamento) quase sempre degrada outra (como consistência transacional ou simplicidade operacional), perseguir 'boas práticas' gera arquiteturas de culto à carga. A disciplina da arquitetura moderna é, portanto, análise rigorosa de trade-offs: identificar forças concorrentes e escolher a combinação menos pior.

A transição de monólitos e arquiteturas SOA com banco compartilhado para microsserviços com contextos delimitados elevou fundamentalmente os dados de uma preocupação isolada de DBAs para uma parte difícil da arquitetura. Quando dados operacionais (OLTP) são particionados junto aos serviços, arquitetos precisam lidar com transações distribuídas, propriedade de esquemas, leituras entre serviços e pipelines analíticos (OLAP) sem interromper o negócio. Preservar o raciocínio dessas escolhas exige Registros de Decisão Arquitetural (ADRs) enxutos combinados com governança arquitetural executável.

A governança manual por comitês de arquitetura e revisões esporádicas inevitavelmente falha porque o feedback chega tarde demais e a urgência atropela a higiene estrutural importante — gerando dependências cíclicas, violações de camadas e vulnerabilidades zero-day sem correção, como o vazamento da Equifax em 2017 no Apache Struts. Fitness functions arquiteturais fecham esse ciclo codificando restrições estruturais, operacionais e de segurança como verificações contínuas e automatizadas no CI/CD, transformando intenção arquitetural de slides estáticos em especificação executável.

### Princípios e Regras

- **Combinação Menos Pior de Trade-Offs:** Nunca afirme que um design é uma 'boa prática' universal; avalie características arquiteturais concorrentes explicitamente e selecione o conjunto menos pior de trade-offs para o contexto da organização. *(Toda decisão arquitetural troca um atributo de qualidade por outro; reconhecer os pontos negativos desde o início evita pontos cegos arquiteturais e surpresas para stakeholders.)*
- **Fitness Functions Contínuas e Automatizadas:** Codifique fronteiras estruturais, regras de dependência e características operacionais mensuráveis como verificações automatizadas no CI/CD, em vez de depender de revisões manuais ou diagramas. *(Auto-imports de IDEs e pressão de prazo corroem silenciosamente limites arquiteturais; verificações automatizadas atuam como checklists intransponíveis que protegem a integridade importante mas não urgente.)*
- **Porquê Antes de Como (Disciplina de ADR):** Registre Contexto, Decisão e Consequências em um ADR de 1 a 2 páginas para toda escolha estruturalmente relevante antes de debater ferramentas de implementação. *(Entender por que os trade-offs de uma opção superam as alternativas continua valioso mesmo quando frameworks ou serviços de nuvem mudam.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 1-1 & Figure 1-2 (p. 27) — Dependências Cíclicas entre Componentes vs. Arquitetura em Camadas Governada

- **O que mostra:** A Figura 1-1 (PDF p. 27) mostra três componentes importando uns aos outros em ciclo, impedindo reuso independente e levando a uma Big Ball of Mud. A Figura 1-2 (PDF p. 28) mostra uma arquitetura em camadas estrita (Apresentação -> Negócio -> Persistência -> Banco de Dados) governada por regras ArchUnit/NetArchTest.
- **Insight central:** Sem fitness functions automatizadas (JDepend para ciclos, ArchUnit/NetArchTest para fronteiras de camadas), diagramas bem-intencionados degeneram em emaranhados cíclicos no dia a dia.

```text
ANTI-PATTERN (Fig 1-1: Cycles)       GOVERNED LAYERS (Fig 1-2 + ArchUnit)
  +-------+      +-------+             +------------------------------+
  | CompA |<---->| CompB |             | Controller / Presentation    |
  +-------+      +-------+             +--------------+---------------+
       ^            ^                                 | (allowed only down)
        \          /                                  v
         v        v                    +------------------------------+
        +--------+                     | Service / Business Layer     |
        | CompC  |  (Zero reuse!)      +--------------+---------------+
        +--------+                                    v
                                       +------------------------------+
  CI Gate: JDepend.containsCycles()    | Persistence -> [ Database ]  |
           == false                    +------------------------------+
```

### Exemplos Práticos e Casos de Uso

#### Governança Executável com JDepend, ArchUnit e Template de ADR

- **Cenário:** Um monólito Java/.NET em crescimento acumula imports circulares entre pacotes e controllers consultando repositórios diretamente para ganhar tempo antes dos prazos de entrega.
- **Implementação:** Adicione fitness functions estruturais atômicas no build de CI usando JDepend (falhando em ciclos de pacotes) e ArchUnit/NetArchTest (impondo acesso estrito entre camadas), acompanhadas de um ADR enxuto explicando por que atalhos diretos à persistência são proibidos.

```text
// Example 1-2 (ArchUnit — Enforce strict layer boundaries)
layeredArchitecture()
  .layer("Controller").definedBy("..controller..")
  .layer("Service").definedBy("..service..")
  .layer("Persistence").definedBy("..persistence..")
  .whereLayer("Controller").mayNotBeAccessedByAnyLayer()
  .whereLayer("Service").mayOnlyBeAccessedByLayers("Controller")
  .whereLayer("Persistence").mayOnlyBeAccessedByLayers("Service")
  .check(importedClasses);

// Example 1-1 (JDepend — Fail build on package cycles)
assertEquals("Cycles exist", false, jdepend.containsCycles());

/* ADR Template:
 * ADR: Enforce Strict Layered Access via CI Fitness Functions
 * Context: Controllers bypassed business rules by calling repositories directly.
 * Decision: Enforce Controller->Service->Persistence via ArchUnit in CI.
 * Consequences: Slightly more boilerplate for simple CRUD; eliminates hidden coupling.
 */
```

- **Resultado:** A erosão arquitetural é detectada em segundos nos pull requests em vez de meses depois durante migrações dolorosas.

### Como Aplicar

1. Rejeite alegações de 'boa prática'; liste as características arquiteturais concorrentes para a decisão específica.
2. Separe preocupações de dados operacionais (OLTP) de dados analíticos (OLAP) desde o início.
3. Decomponha metas vagas (ex.: 'agilidade', 'alta performance') em métricas objetivamente mensuráveis.
4. Documente toda decisão estrutural relevante em um ADR de 1–2 páginas (Contexto, Decisão, Consequências).
5. Traduza invariantes estruturais e operacionais em fitness functions automatizadas no pipeline de CI/CD (reservando gates manuais apenas para checagens estritamente humanas como revisão jurídica).

- **Onde usar:** Toda decisão arquitetural não trivial, esforço de modernização brownfield e repositório multi-time onde deriva estrutural ou conformidade de segurança importam.
- **Quando evitar:** Evite construir uma teia exagerada de dezenas de fitness functions rígidas a partir de uma torre de marfim para protótipos descartáveis ou scripts pequenos onde o custo de governança supera o risco estrutural.
- **Verificação:** Toda decisão arquitetural relevante possui um ADR versionado com trade-offs explícitos, e invariantes centrais de estrutura e segurança quebram o build de CI automaticamente quando violados.

### Trade-Offs e Decisões de Engenharia

- **Fitness Functions Automatizadas no CI/CD vs. Comitês Manuais de Arquitetura (ARBs)** Fitness functions automatizadas entregam feedback rápido, objetivo e repetível a cada commit, capturando erosão silenciosa (como versões vulneráveis de bibliotecas ou atalhos entre camadas), mas exigem codificação inicial e métricas objetivas. Revisões manuais lidam com nuances ou questões legais, porém chegam tarde, escalam mal e deixam passar erosão sutil no código.
- **ADRs Enxutos de 1–2 Páginas vs. Documentos Abrangentes de Arquitetura Inicial** ADRs enxutos ficam próximos ao código, capturam o raciocínio e os trade-offs aceitos no momento da decisão e evoluem de forma incremental. Documentos pesados iniciais tentam ser exaustivos, mas ficam obsoletos rapidamente e raramente explicam por que alternativas foram descartadas.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Arquitetura Bala de Prata / Orientada a Currículo: Copiar 'boas práticas' de blogs de tecnologia sem analisar os trade-offs reais da própria organização.
- Governança de Torre de Marfim: Criar fitness functions excessivamente rígidas e complexas desconectadas do fluxo dos desenvolvedores, gerando atrito sem valor.
- Métricas Compostas Vagas: Especificar 'alta performance' ou 'agilidade' sem quebrá-las em limiares objetivos e testáveis.
- Armadilha de LLM — Auto-Imports sem Controle e Erosão de Camadas: Agentes de código com IA importam classes internas entre pacotes ou pulam camadas de serviço para fazer uma feature passar rápido, a menos que fitness functions no CI (ArchUnit/dependency-cruiser) bloqueiem a violação.

### Conexões no Quadro Geral

- **fundamentos-arq** (ADRs, Fitness Functions & Second Law of Software Architecture): Constrói diretamente sobre as Leis da Arquitetura de Software do FSA2 ('Tudo é um trade-off'; 'Porquê é mais importante que como'), estrutura de ADRs e fitness functions evolucionárias.
- **pragmatic-programmer** (Orthogonality, Reversibility & Automated Feedback): Ecoa a rejeição ao dogma do Pragmatic Programmer em favor de feedback contínuo, decisões reversíveis e automação de checklists nos builds.
- **legacy-code** (Brownfield Systems & Dependency Breaking): O Sysops Squad ilustra a realidade legada tratada no nível de código pelas costuras (seams) e testes de caracterização do WELC, escalada aqui para governança arquitetural.

---

## Cap. 2: Discernindo Acoplamento na Arquitetura de Software

- **Livro:** Arquitetura de Software: As Partes Difíceis (SAHP)
- **Parte:** I · Separando as Coisas
- **Páginas:** pp. 25–44 (PDF pp. 43–62)
- **Foco:** Quanta Arquiteturais e Acoplamento
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts#discerning-coupling

> **Ideia central:** O acoplamento não é intrinsecamente ruim — 'a dose faz o veneno'. O Quantum Arquitetural separa acoplamento estático (fiação operacional necessária para iniciar) de acoplamento dinâmico (interação em tempo de execução no espaço 3D de Comunicação, Consistência e Coordenação), expondo pontos ocultos de acoplamento que colapsam arquiteturas distribuídas em um único quantum.

### Mapa de Seções

- **2.1 · Desembaraçando Forças: Framework de Trade-Off em Três Passos:** O conselho genérico de 'desacoplar tudo' produz sistemas inúteis onde nada se comunica. Como desembaraçar uma trança (Figura 2-1), arquitetos devem aplicar um framework de trade-off em 3 passos: (1) identificar o que está entrelaçado, (2) analisar como as partes estão acopladas e (3) avaliar trade-offs determinando o impacto da mudança sobre sistemas interdependentes.
  - Acoplamento só é veneno na dose errada (Paracelso); o objetivo é acoplamento apropriado, não acoplamento zero.
  - Microsserviços ampliam a complexidade porque contextos delimitados trazem integridade de dados e transacionalidade para o escopo arquitetural.
  - Sempre desembarace dimensões entrelaçadas antes de tentar avaliar trade-offs.
- **2.2 · Quantum Arquitetural: Implantação Independente e Alta Coesão Funcional:** Um quantum arquitetural é um artefato implantável de forma independente, com alta coesão funcional, alto acoplamento estático e acoplamento dinâmico síncrono. A implantação independente define uma fronteira comum entre arquitetos, desenvolvedores e operações — e inclui crucialmente bancos de dados e dependências operacionais. A alta coesão funcional alinha-se estruturalmente ao contexto delimitado de DDD, evitando que um monólito gigante se passe por um quantum coeso.
  - Quantum (singular) / Quanta (plural) define o escopo exato das características arquiteturais operacionais (escalabilidade, elasticidade, tolerância a falhas).
  - Um banco de dados compartilhado com cadência própria de deploy quebra a implantação independente.
  - Um quantum arquitetural traduz o contexto delimitado de DDD em fronteiras concretas de operação e acoplamento.
- **2.3 · Alto Acoplamento Estático em Diferentes Topologias Arquiteturais:** O acoplamento estático captura tudo o que é necessário para inicializar um quantum — SO, runtime, frameworks, bibliotecas, presença do broker de mensagens, bancos de dados e UIs fortemente acopladas. Monólitos, Arquiteturas Baseadas em Serviços (banco compartilhado), EDAs mediadas (orquestrador central + banco compartilhado), EDAs com broker e banco único e até microsserviços atrás de uma UI monolítica acoplada colapsam em um quantum igual a 1. Múltiplos quanta só surgem quando serviços isolam bancos de dados e adotam padrões desacoplados de UI como micro-frontends.
  - Pergunta do quantum estático: 'Qual fiação/dependências precisam existir para inicializar este serviço do zero?'
  - Um banco de dados compartilhado entre um monólito legado e novos microsserviços funde ambos os sistemas em um único quantum.
  - Micro-frontends emitem componentes de UI por serviço em um canvas, preservando quanta independentes de ponta a ponta.
- **2.4 · Acoplamento Dinâmico de Quanta e a Matriz 3D de Interseções:** O acoplamento dinâmico governa como quanta chamam uns aos outros em tempo de execução ao longo de três eixos interligados: Comunicação (síncrona vs. assíncrona), Consistência (atômica vs. eventual) e Coordenação (orquestrada vs. coreografada). Como chamadas síncronas entrelaçam temporariamente características operacionais como elasticidade entre quanta (como Addison demonstra a Austen com Ticketing vs. Assignment), essas 3 dimensões binárias formam um cubo 3D com 8 padrões distintos de workflows distribuídos (de Epic Saga(sao), com acoplamento muito alto, até Anthology Saga(aec), com acoplamento muito baixo).
  - Chamadas síncronas entrelaçam temporariamente características operacionais (latência, elasticidade, disponibilidade) entre chamador e chamado.
  - Filas assíncronas atuam como amortecedores permitindo que chamador e chamado escalem elasticamente em ritmos distintos.
  - Comunicação, Consistência e Coordenação não podem ser escolhidas isoladamente — elas exercem atração mútua.

### Fundamentação Teórica

A distinção clássica de Meilir Page-Jones entre acoplamento estático e dinâmico ganha precisão cirúrgica quando elevada a sistemas distribuídos pelo Quantum Arquitetural. O acoplamento estático mapeia dependências de compilação e inicialização — bibliotecas compartilhadas, plataformas de runtime, manifestos de contêiner, presença de message brokers, esquemas compartilhados e UIs monolíticas. Times frequentemente implantam dezenas de microsserviços apenas para descobrir que ainda sofrem releases travados e alto raio de impacto porque um banco compartilhado ou frontend acoplado reduz o número de quanta estáticos do sistema inteiro para um.

Mesmo quando o acoplamento estático é separado de forma limpa em múltiplos quanta, a comunicação em tempo de execução introduz acoplamento dinâmico. Suponha que o quantum Ticketing exija 10x a elasticidade do quantum Assignment. Se Ticketing chama Assignment de forma síncrona, o teto de vazão de Assignment imediatamente estrangula Ticketing, fundindo temporariamente seus envelopes operacionais durante a chamada. Trocar para mensageria assíncrona restaura a independência operacional, mas transfere complexidade para consistência e tratamento de erros.

O acoplamento dinâmico ocupa, portanto, um espaço de decisão tridimensional: Comunicação (síncrona vs. assíncrona), Consistência (atômica vs. eventual) e Coordenação (orquestrada vs. coreografada). Cada vértice desse espaço 2x2x2 define um padrão distribuído concreto com intensidade previsível de acoplamento — da Epic Saga(sao) na origem maximamente acoplada até a Anthology Saga(aec) no extremo maximamente desacoplado — oferecendo aos arquitetos um vocabulário preciso em vez de falar vagamente em 'baixo acoplamento'.

### Princípios e Regras

- **Meça Quanta, Não Apenas a Quantidade de Contêineres:** Conte os quanta arquiteturais independentes rastreando toda dependência estática (bancos, orquestradores centrais, UIs compartilhadas, brokers) necessária para inicializar e implantar um serviço de forma independente. *(Implantar 20 serviços contra 1 banco compartilhado ou 1 frontend monolítico ainda resulta em quantum 1, entregando latência distribuída sem características arquiteturais independentes.)*
- **Desacople Envelopes Operacionais com Buffers Assíncronos:** Quando dois quanta exigem perfis radicalmente diferentes de escalabilidade, elasticidade ou tolerância a falhas, evite chamadas síncronas entre eles e use filas assíncronas como buffers operacionais. *(Chamadas síncronas entrelaçam temporariamente dois quanta em tempo de execução, puxando o serviço mais rápido/resiliente para o nível da dependência mais lenta/indisponível.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 2-8 & Figure 2-9 (p. 55) — UI Fortemente Acoplada (Quantum = 1) vs. Arquitetura Micro-Frontend (Múltiplos Quanta)

- **O que mostra:** A Figura 2-8 (PDF p. 54) mostra 8 microsserviços com bancos separados colapsados em um único quantum porque uma UI monolítica depende sincronamente de todos eles via camada de API. A Figura 2-9 (PDF p. 55) mostra um canvas micro-frontend onde cada fatia vertical (widget de UI + serviço backend + banco) forma seu próprio quantum independente.
- **Insight central:** Microsserviços de backend sozinhos não garantem quanta independentes se um frontend monolítico ou um banco de integração compartilhado (Fig 2-10, p. 56) voltar a acoplá-los.

```text
COLLAPSED TO 1 QUANTUM (Fig 2-8)       MICRO-FRONTEND QUANTA (Fig 2-9)
+---------------------------------+    +--- UI Canvas ----------------+
| [ Monolithic Web UI ]           |    | [UI-A]   [UI-B]   [UI-C]     |
|           | (sync)              |    +---|--------|--------|--------+
|    [ API Gateway ]              |        |        |        |
|    /      |      \              |    +---v---+ +---v---+ +---v---+
| [SvcA]  [SvcB]  [SvcC]          |    | Svc A | | Svc B | | Svc C |
| [DB-A]  [DB-B]  [DB-C]          |    | DB-A  | | DB-B  | | DB-C  |
+---------------------------------+    +-------+ +-------+ +-------+
  Single Quantum = 1                     Q1        Q2        Q3
```

#### Figure 2-13 (p. 59) — O Espaço Tridimensional do Acoplamento Dinâmico de Quanta

- **O que mostra:** Um sistema de coordenadas 3D (PDF p. 59) mapeando as três forças entrelaçadas em tempo de execução: Comunicação (vertical: Síncrona na origem -> Assíncrona para cima), Consistência (horizontal: Atômica na origem -> Eventual para a direita) e Coordenação (profundidade: Orquestrada na origem -> Coreografada para fora), combinado à Tabela 2-1 nomeando todas as 8 interseções.
- **Insight central:** Todo workflow distribuído ocupa uma interseção específica de Comunicação, Consistência e Coordenação; afastar-se da origem reduz o acoplamento enquanto aumenta a complexidade de coordenação e consistência.

```text
        Communication
            ^ Asynchronous (Low operational entanglement)
            |
            |    [Fantasy Fiction (aao)] -------- [Parallel (aeo)]
            |   /                                /
            |  [Horror Story (aac)] ------------ [Anthology (aec)]
            |
            +------------------------------------> Consistency
           / (Origin: Sync, Atomic, Orch)          Eventual
          /    [Epic Saga (sao)] ---------------- [Fairy Tale (seo)]
         /    /
        v    [Phone Tag (sac)] ------------------ [Time Travel (sec)]
  Coordination: Choreographed
```

### Exemplos Práticos e Casos de Uso

#### Mapeamento Defensivo de Quantum Estático e Buffer Assíncrono na Sysops Squad

- **Cenário:** A Penultimate Electronics quer analisar o raio de impacto de mudanças entre serviços e impedir que Ticketing (que sofre picos de 10x no tráfego) congele ao chamar Assignment.
- **Implementação:** Primeiro, automatize a descoberta de quantum estático analisando manifestos de contêiner, POMs do Maven, lockfiles NPM e conexões de banco, combinados a grafos de chamada de observabilidade. Segundo, desacople Ticketing -> Assignment com uma fila assíncrona de mensagens para que Ticketing escale elasticamente sem bloquear aguardando Assignment.

```text
STATIC QUANTUM AUDIT (Bootstrap Requirements)
  Service: Ticketing
  ├── Runtime/Build: JVM 17 + Spring Boot + 18 POM deps
  ├── Persistence:   Postgres (ticket_db)  <-- Must be isolated for Q > 1
  └── Infra Wiring:  RabbitMQ broker presence (static dep)

DYNAMIC COUPLING FIX (10x Elasticity Mismatch)
  BAD (Sync - Entangled Elasticity):
    [Ticketing x10 burst] ===HTTP/gRPC (blocks)===> [Assignment x1] -> TIMEOUT/FREEZE

  BETTER (Async - Buffered Elasticity):
    [Ticketing x10 burst] --enqueue--> ((ticket.assign.q)) --consume--> [Assignment x1]
    [Ticketing] <--async callback/event-- ((ticket.assigned.q)) <--------+
```

- **Resultado:** Os times ganham um mapa claro de mitigação de risco para escopo de testes, e Ticketing absorve picos repentinos de clientes mesmo quando Assignment processa filas em ritmo constante mais lento.

### Como Aplicar

1. Inventarie toda dependência estática necessária para inicializar cada serviço (bibliotecas, bancos, brokers, UIs, orquestradores centrais).
2. Desenhe fronteiras de quantum arquitetural em torno de pontos compartilhados de acoplamento; verifique se seus 'microsserviços' realmente têm Quantum > 1.
3. Mapeie chamadas em tempo de execução entre quanta e compare perfis operacionais (elasticidade, escalabilidade, disponibilidade) nas duas pontas.
4. Classifique cada workflow distribuído na matriz 3D de acoplamento dinâmico (Comunicação x Consistência x Coordenação).
5. Substitua chamadas síncronas entre quanta por mensageria assíncrona sempre que os envelopes operacionais divergirem significativamente.

- **Onde usar:** Avaliação de arquiteturas distribuídas candidatas, auditoria de migrações de monólitos para microsserviços e diagnóstico de latência em cascata ou travamento de releases entre serviços.
- **Quando evitar:** Não force Quantum > 1 (dividindo bancos e construindo micro-frontends) se o seu produto não precisa realmente de características operacionais distintas ou cadências independentes de deploy por domínio.
- **Verificação:** Cada quantum declarado pode ser inicializado, testado, implantado e escalado independentemente em ambiente de staging sem implantar serviços irmãos ou rodar migrações de esquema compartilhado.

### Trade-Offs e Decisões de Engenharia

- **Quantum Único (Monólito / Baseada em Serviços) vs. Múltiplos Quanta (Microsserviços + Micro-Frontends)** Sistemas de quantum único preservam transações ACID, deploy mais simples e baixa sobrecarga operacional, mas impõem escalabilidade, tolerância a falhas e cadência de release uniformes para todo o sistema. Múltiplos quanta liberam perfis operacionais sob medida e autonomia de times ao custo de dados distribuídos, consistência eventual e governança de contratos.
- **Comunicação Síncrona vs. Assíncrona Entre Quanta** Chamadas síncronas simplificam o fluxo de controle, relato de erros e semântica transacional, mas acoplam latência, disponibilidade e elasticidade entre quanta. Mensageria assíncrona isola características operacionais e absorve picos de tráfego, mas complica depuração, ordenação e compensação de erros.

### Estilos Arquiteturais e Contagem de Quanta Estáticos (Capítulo 2)

| Topologia Arquitetural | Principais Pontos de Acoplamento Estático | Contagem de Quanta | Implicação Operacional |
| --- | --- | --- | --- |
| Monólito em Camadas / Modular | Unidade única de deploy + banco único | Sempre 1 | Escalabilidade, raio de impacto e cadência de deploy uniformes |
| Arquitetura Baseada em Serviços | Serviços grossos separados compartilhando 1 banco monolítico | 1 | Deploy de domínio facilitado, mas mudanças de banco ainda acoplam serviços |
| EDA Mediada / EDA Broker (Banco Compartilhado) | Mediador central e/ou banco relacional único compartilhado | 1 | Mensageria assíncrona ajuda em runtime, mas acoplamento estático segue holístico |
| Microsserviços + UI Monolítica | Bancos isolados por serviço, mas 1 frontend fortemente acoplado | 1 | O frontend vira o gargalo e ponto único de falha/acoplamento |
| Microsserviços + Micro-Frontends / EDA Isolada | Serviço + banco + fatia de UI isolados; eventos assíncronos entre quanta | Múltiplos (N) | Características operacionais independentes (escala, elasticidade, disponibilidade) por quantum |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Absolutismo do Desacoplamento: Dividir tudo ao máximo sem considerar o custo de acoplamento dinâmico, criando workflows distribuídos tagarelas.
- Banco de Integração Compartilhado: Conectar novos microsserviços ao banco de um monólito legado e afirmar que são quanta independentes.
- Ponto Cego do Frontend Monolítico: Construir 15 microsserviços de backend atrás de uma SPA fortemente acoplada que chama todos sincronamente para renderizar uma tela.
- Armadilha de LLM — Cadeias HTTP Síncronas por Padrão: Agentes de código com IA frequentemente conectam novos serviços com chamadas REST/fetch síncronas diretas por padrão, entrelaçando silenciosamente elasticidade e disponibilidade entre quanta.

### Conexões no Quadro Geral

- **fundamentos-arq** (Architecture Styles & Quantum Mechanics): Estende o catálogo de estilos arquiteturais do FSA2 (monolítico, baseado em serviços, EDA, microsserviços) separando formalmente acoplamento estático e dinâmico de quanta.
- **philosophy-design** (Complexity, Dependencies & Information Hiding): APOSD define dependência como causa raiz da complexidade de código; SAHP escala essa mesma lente para dependências estáticas e dinâmicas entre quanta arquiteturais implantados independentemente.

---

## Cap. 3: Modularidade Arquitetural

- **Livro:** Arquitetura de Software: As Partes Difíceis (SAHP)
- **Parte:** I · Separando as Coisas
- **Páginas:** pp. 45–62 (PDF pp. 63–80)
- **Foco:** Cinco Direcionadores de Modularidade
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts#architectural-modularity

> **Ideia central:** Nunca quebre um monólito apenas porque aplicar patches parece doloroso; justifique a reestruturação com um caso de negócio claro ancorado nos cinco direcionadores de modularidade — Manutenibilidade, Testabilidade, Implantabilidade, Escalabilidade/Elasticidade e Disponibilidade/Tolerância a Falhas — que alimentam Agilidade, Velocidade de Mercado e Vantagem Competitiva.

### Mapa de Seções

- **3.1 · Direcionadores de Negócio e a Analogia do Copo d'Água:** Mudanças rápidas de mercado (fusões, aquisições, aumento de volume) lotam rapidamente a capacidade de servidores monolíticos — como um copo cheio d'água (Figura 3-1), onde comprar outro copo idêntico continua gerando um copo cheio. Dividir a aplicação em partes modulares despeja água em dois copos meio cheios (Figura 3-2), criando folga para crescimento. A justificativa de negócio apoia-se em dois resultados executivos: Velocidade de Mercado (via Agilidade) e Vantagem Competitiva (Velocidade de Mercado + Escalabilidade + Disponibilidade).
  - Modularidade arquitetural não exige estritamente serviços distribuídos — monólitos modulares e microkernel também melhoram manutenibilidade, testabilidade e implantabilidade.
  - Use a analogia do copo d'água para comunicar folga de capacidade claramente a executivos C-level.
  - 'Nada mais funcionou' nunca é um caso de negócio aceitável para uma migração cara.
- **3.2 · Manutenibilidade, Testabilidade e Implantabilidade (A Tríade da Agilidade):** Agilidade é uma característica composta construída por três direcionadores mensuráveis. Manutenibilidade (avaliada por acoplamento, coesão, complexidade ciclomática, tamanho, particionamento por domínio vs. técnico e a métrica ML de von Zitzewitz) reduz o escopo de mudança de nível de aplicação (monólito em camadas) para nível de domínio (baseada em serviços) até nível de função (microsserviços). Testabilidade melhora facilidade e completude de testes reduzindo o escopo de regressão, enquanto Implantabilidade melhora facilidade, frequência e risco — embora comunicação excessiva entre serviços degrade ambas de volta a uma 'big ball of distributed mud' (alerta de Matt Stine).
  - Adicionar data de expiração à Wishlist envolve 3 times e todas as camadas num monólito em camadas, mas apenas 1 serviço em um design particionado por domínio.
  - Conforme o acoplamento entre serviços cresce, testabilidade e implantabilidade colapsam rapidamente.
  - Se microsserviços precisam ser implantados juntos em ordem específica, coloque-os de volta em um monólito (Matt Stine).
- **3.3 · Escalabilidade, Elasticidade e Disponibilidade / Tolerância a Falhas:** Escalabilidade lida com crescimento gradual de carga concorrente (impulsionada pela modularidade), enquanto Elasticidade lida com picos repentinos e erráticos como abertura de vendas de ingressos e depende de baixo Mean Time to Startup (MTTS), impulsionado por granularidade fina. Disponibilidade/Tolerância a Falhas mantém recursos centrais ativos quando partes secundárias caem (ex.: Survey ou Reporting caindo sem derrubar Ticketing) — desde que os chamadores não dependam sincronamente do serviço com falha.
  - Escalabilidade = crescimento gradual concorrente (função da modularidade); Elasticidade = picos súbitos exigindo baixo MTTS (função da granularidade).
  - Balancear carga entre instâncias idênticas de um monólito não resolve falhas por bugs (o mesmo bug derruba todas as instâncias).
  - Dependências síncronas anulam o isolamento de tolerância a falhas entre serviços distribuídos.
- **3.4 · Sysops Squad Saga: Construindo o Caso de Negócio e o ADR:** Addison e Austen mapeiam dores concretas da Sysops Squad aos direcionadores de modularidade: 30% de testes comentados e regressões lentas -> Testabilidade; releases mensais arriscados com code freezes -> Implantabilidade; quedas causadas por Survey e Reporting derrubando o core de chamados -> Tolerância a Falhas; travamentos acima de 25 usuários simultâneos ou durante relatórios operacionais diurnos -> Escalabilidade e carga de banco. Eles formalizam a migração em um ADR detalhando benefícios esperados e consequências reais (atraso de features, custo, retrabalho de pipeline, divisão do banco).
  - Diagnostique causas raiz com métricas de produção antes de propor decomposição (ex.: provar que Reporting/Survey causavam os travamentos).
  - Um ADR honesto lista consequências negativas (atraso de features, custo de migração, complexidade operacional) junto aos benefícios para conquistar confiança executiva.

### Fundamentação Teórica

A modularidade arquitetural é um meio, nunca um fim. Quebrar um monólito funcional em serviços distribuídos traz penalidades imediatas em latência de rede, depuração distribuída, complexidade de deploy e desaceleração temporária de features. Por isso, toda iniciativa de reestruturação precisa ligar diretamente dores observáveis de operação ou entrega aos cinco direcionadores técnicos de modularidade — Manutenibilidade, Testabilidade, Implantabilidade, Escalabilidade/Elasticidade e Disponibilidade/Tolerância a Falhas — até os resultados de negócio: Velocidade de Mercado e Vantagem Competitiva.

Fundamentalmente, a modularidade existe em um espectro, não em um binário monólito-versus-microsserviços. O particionamento técnico em um monólito em camadas espalha toda mudança de domínio pelas camadas de UI, negócio e banco, exigindo coordenação entre times e testes de regressão em toda a aplicação. O particionamento por domínio em um monólito modular ou microkernel já captura ganhos relevantes de manutenibilidade, testabilidade e implantabilidade sem custo de rede. Estilos distribuídos (arquitetura baseada em serviços e microsserviços) se justificam especificamente quando escalabilidade independente, elasticidade rápida (baixo MTTS) ou isolamento estrito de falhas são necessários.

Por fim, os benefícios da modularidade são frágeis: eles se corroem rapidamente conforme o acoplamento em tempo de execução cresce. Quando serviços muito granulares dependem sincronamente uns dos outros para completar uma transação de negócio, o escopo de testes se expande para todos os participantes, o risco de deploy volta a exigir releases em conjunto, a elasticidade fica limitada ao serviço mais lento e uma falha se propaga em cascata. A modularidade verdadeira exige equilibrar decomposição estrutural com acoplamento mínimo entre serviços.

### Princípios e Regras

- **Conecte Modularidade a Direcionadores Mensuráveis de Negócio:** Nunca justifique quebrar um monólito apenas por frustração; mapeie falhas medidas de produção e entrega diretamente aos cinco direcionadores de modularidade e resultados executivos. *(Executivos financiam redução de risco, velocidade de mercado e disponibilidade — não elegância arquitetural abstrata.)*
- **Diferencie Modularidade de Distribuição:** Avalie monólitos modulares e arquiteturas baseadas em serviços antes de saltar para microsserviços se Manutenibilidade, Testabilidade e Implantabilidade forem os únicos direcionadores. *(O particionamento por domínio em um único deploy evita sobrecarga de rede e dados distribuídos quando elasticidade independente e isolamento de falhas por processo não são necessários.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 3-3 (p. 68) — Os Direcionadores da Modularidade e Seus Relacionamentos

- **O que mostra:** Uma hierarquia causal (PDF p. 68) mostrando Vantagem Competitiva no topo alimentada por Disponibilidade, Velocidade de Mercado e Escalabilidade; Velocidade de Mercado é impulsionada por Agilidade, que por sua vez é composta por Implantabilidade, Testabilidade e Manutenibilidade.
- **Insight central:** Este único diagrama transforma reclamações técnicas abstratas em um caso de negócio pronto para diretoria, ligando métricas técnicas de arquitetura diretamente à competitividade de mercado.

```text
                +------------------------+
                | Competitive Advantage  |
                +-----------+------------+
             /              |              \
            v               v               v
      Availability   +--------------+   Scalability
    (Fault Tolerance)|Speed-to-Market|   (& Elasticity)
                     +------+-------+
                            |
                            v
                      +-----------+
                      |  Agility  |
                      +-----+-----+
                 /          |          \
                v           v           v
          Deployability Testability Maintainability
```

### Exemplos Práticos e Casos de Uso

#### Matriz de Caso de Negócio Baseada em Evidências para Decomposição de Monólito

- **Cenário:** Patrocinadores de negócio ameaçam cancelar a linha Sysops Squad após quedas repetidas, chamados perdidos e releases mensais extremamente lentos.
- **Implementação:** Colete métricas concretas (30% de testes quebrados, code freezes mensais, atribuição de falhas mostrando Survey/Reporting derrubando o core Ticketing e testes de carga revelando travamentos acima de 25 usuários simultâneos ou consultas de relatórios), mapeie cada uma a um direcionador de modularidade e publique um ADR honesto.

```text
SYSOPS SQUAD MODULARITY BUSINESS CASE MATRIX
+----------------------------------------+----------------------+----------------------------+
| Measured Production / Delivery Symptom | Modularity Driver    | Architectural Remedy       |
+----------------------------------------+----------------------+----------------------------+
| 30% obsolete tests; full suite per fix | Testability          | Domain-scoped test suites  |
| Monthly releases w/ code freezes       | Deployability        | Independent service deploys|
| Survey/Reporting crashes kill Ticketing| Fault Tolerance      | Process & DB isolation     |
| Freezes at >25 users / daytime reports | Scalability          | Split Reporting + Ticketing|
| Hard to locate code; fixes break peers | Maintainability      | Domain-partitioned modules |
+----------------------------------------+----------------------+----------------------------+
Accepted Consequences in ADR: Feature freeze during migration, higher infra/CI work, DB split.
```

- **Resultado:** Os patrocinadores aprovam orçamento e cronograma porque o plano técnico resolve diretamente o churn de clientes e os travamentos operacionais com trade-offs transparentes.

### Como Aplicar

1. Instrumente produção e pipelines de entrega para identificar causas exatas de quedas, lentidão de mudanças e gargalos.
2. Mapeie cada dor verificada aos cinco direcionadores de modularidade (Manutenibilidade, Testabilidade, Implantabilidade, Escalabilidade/Elasticidade, Disponibilidade).
3. Determine se um monólito modular basta (apenas a tríade da Agilidade) ou se implantação distribuída é necessária (Escalabilidade/Elasticidade/Tolerância a Falhas).
4. Traduza direcionadores técnicos em Velocidade de Mercado e Vantagem Competitiva usando analogias executivas claras (como o copo d'água).
5. Escreva um ADR declarando com transparência custo de migração, atrasos em novas features e pré-requisitos operacionais.

- **Onde usar:** Antes de iniciar qualquer migração de monólito para arquitetura distribuída, rearquitetura de plataforma ou defesa executiva de orçamento para refatoração estrutural.
- **Quando evitar:** Evite propor modularidade via microsserviços quando o gargalo real é falta de automação de CI/CD, má higiene de testes ou queries SQL sem índice que podem ser resolvidos dentro do monólito por uma fração do custo.
- **Verificação:** Cada divisão proposta rastreia até um direcionador quantificado de modularidade e possui métricas de linha de base (frequência de deploy, duração de testes, MTTS, isolamento de falhas) para validar a melhoria pós-migração.

### Trade-Offs e Decisões de Engenharia

- **Monólito Modular vs. Arquitetura Baseada em Serviços vs. Microsserviços** Monólitos modulares entregam forte manutenibilidade e isolamento de domínio com custo zero de rede, mas baixa elasticidade e isolamento de falhas. A arquitetura baseada em serviços oferece escalabilidade em nível de domínio e migração mais segura mantendo um banco compartilhado. Microsserviços maximizam escopo de mudança em nível de função, elasticidade (baixo MTTS) e tolerância a falhas, mas impõem complexidade distribuída máxima.
- **Granularidade Mais Fina para Elasticidade vs. Sobrecarga de Comunicação Entre Serviços** Serviços menores inicializam mais rápido (baixo MTTS) para absorver picos erráticos, mas se a divisão força chamadas síncronas entre vários serviços para atender uma requisição, escalabilidade, testabilidade, implantabilidade e tolerância a falhas degradam bruscamente.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Migração por Desespero: Propor 'quebrar o monólito porque aplicar patches parou de funcionar' sem ligar sintomas aos direcionadores de modularidade.
- Big Ball of Distributed Mud: Dividir um monólito em serviços fortemente acoplados que precisam ser testados e implantados em conjunto.
- Confundir Escalabilidade com Elasticidade: Escalar serviços grossos que levam minutos para subir quando o negócio sofre picos de tráfego em 5 segundos.
- Armadilha de LLM — Scaffolding Prematuro de Microsserviços: Pedir a um assistente de IA para gerar uma arquitetura distribuída de microsserviços para um produto recém-nascido antes de validar fronteiras de domínio ou direcionadores de modularidade, travando custo operacional desde o dia um.

### Conexões no Quadro Geral

- **fundamentos-arq** (Architecture Characteristics & Modularity Star Ratings): Referencia diretamente as avaliações por estrelas do FSA2 comparando Monólito em Camadas, Baseada em Serviços e Microsserviços em escalabilidade, elasticidade, testabilidade e implantabilidade.
- **philosophy-design** (Modular Design & Change Amplification): O exemplo da data de expiração da Wishlist atravessando camadas é uma manifestação em escala arquitetural do sintoma de 'amplificação de mudança' de Ousterhout.

---

## Cap. 4: Decomposição Arquitetural

- **Livro:** Arquitetura de Software: As Partes Difíceis (SAHP)
- **Parte:** I · Separando as Coisas
- **Páginas:** pp. 63–80 (PDF pp. 81–98)
- **Foco:** Métricas de Decomponibilidade e Estratégias
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts#architectural-decomposition

> **Ideia central:** Antes de mexer em um monólito, avalie se ele é realmente decomponível usando acoplamento Aferente/Eferente, Abstração, Instabilidade e Distância da Sequência Principal — então escolha sistematicamente entre Decomposição Baseada em Componentes (para bases estruturadas) e Tactical Forking (para Big Balls of Mud sem estrutura), evitando o antipadrão ad-hoc Elephant Migration.

### Mapa de Seções

- **4.1 · Evitando o Antipadrão Elephant Migration e Árvore de Decisão:** Comer o monólito 'uma mordida de cada vez' sem visão estrutural holística (como extrair Reporting ou Knowledge Base aleatoriamente primeiro) é o antipadrão Elephant Migration, que quase sempre gera um monólito distribuído. A Figura 4-1 apresenta a árvore de decisão sistemática: confirmar que a modularidade se justifica -> testar se a base é decomponível -> escolher Decomposição Baseada em Componentes se houver componentes definíveis, ou Tactical Forking se for um emaranhado sem estrutura.
  - Extração improvisada 'uma mordida de cada vez' produz uma Big Ball of Distributed Mud.
  - Nem toda base legada é decomponível — algumas são mais bem mantidas intactas ou reescritas.
  - A estrutura interna do código dita se extração ou exclusão é o caminho de migração mais seguro.
- **4.2 · Métricas de Acoplamento: Ca, Ce, Abstração, Instabilidade e Sequência Principal:** Para avaliar objetivamente a saúde estrutural interna, arquitetos medem acoplamento Aferente (Ca, conexões de entrada) e Eferente (Ce, conexões de saída) de Yourdon & Constantine, além das métricas derivadas de Robert Martin: Abstração A = sum(ma)/(sum(mc)+sum(ma)), Instabilidade I = Ce/(Ce+Ca) e Distância da Sequência Principal D = |A + I - 1|. Plotar componentes expõe extremos na Zona de Dor (A baixo, I baixo — código rígido, concreto e frágil) e na Zona de Inutilidade (A alto, I alto — código superabstraído e inutilizado).
  - Analise Abstração (A) e Instabilidade (I) juntos via D = |A + I - 1|; I perto de 0 só é estável se A for alto, caso contrário é rígido.
  - Ferramentas como JDepend (Java) e NDepend (.NET) visualizam matrizes de acoplamento de pacotes e distância da Sequência Principal.
  - Se a maioria dos componentes está afundada na Zona de Dor ou Inutilidade, refatorar pode custar mais caro que reescrever.
- **4.3 · Decomposição Baseada em Componentes e o Degrau da Arquitetura Baseada em Serviços:** Quando namespaces/diretórios expressam componentes definíveis (como penultimate.ss.ticket.assign), construa serviços a partir de componentes — nunca de classes individuais. A decomposição baseada em componentes refatora metodicamente os componentes dentro do monólito primeiro e depois extrai serviços de domínio grossos para uma Arquitetura Baseada em Serviços. Usar a Arquitetura Baseada em Serviços como degrau permite adiar a divisão do banco, conteinerização e mudanças organizacionais enquanto o time aprende quais domínios realmente justificam microsserviços finos.
  - Construa serviços a partir de componentes arquiteturais (namespaces/pacotes), não de classes individuais.
  - Use a Arquitetura Baseada em Serviços como degrau de baixo risco antes de se comprometer com microsserviços completos.
  - Fronteiras de serviços emergem organicamente do agrupamento de componentes em domínios, em vez de chutes antecipados.
- **4.4 · Tactical Forking e ADR de Escolha na Sysops Squad:** Nomeado por Fausto De La Torre, o Tactical Forking trata uma Big Ball of Mud caótica como esculpir mármore: clona o monólito inteiro em múltiplas cópias (uma por time/serviço alvo) e deleta iterativamente o código indesejado em vez de tentar extrair dependências emaranhadas. Começa rápido sem análise inicial, mas deixa código latente duplicado, nomes inconsistentes em código compartilhado e qualidade interna inalterada. Como os componentes da Sysops Squad concentram-se ao longo da Sequência Principal com namespaces claros, Addison e Austen escolhem a Decomposição Baseada em Componentes e registram o ADR.
  - Em bases caóticas, exclusão + verificação por compilação/testes é drasticamente mais fácil que extração de dependências.
  - Tactical Forking é tático (resgate rápido), não estratégico (estrutura limpa de longo prazo).
  - A Sysops Squad escolhe Decomposição Baseada em Componentes para evitar manter código duplicado de infraestrutura/persistência entre forks.

### Fundamentação Teórica

A decomposição de um monólito falha na maioria das vezes porque os times pulam a triagem estrutural. Tentar fatiar serviços de forma improvisada ('comendo o elefante uma mordida de cada vez') ignora teias ocultas de acoplamento e produz com segurança um monólito distribuído — mantendo todos os problemas do monólito enquanto adiciona latência de rede e falhas distribuídas. Arquitetos começam, portanto, quantificando o equilíbrio interno com acoplamento aferente (Ca), acoplamento eferente (Ce), abstração (A), instabilidade (I) e Distância da Sequência Principal (D = |A + I - 1|).

O gráfico da Sequência Principal expõe patologias estruturais imediatamente. Componentes agrupados perto de (I=0, A=0) estão na Zona de Dor: módulos concretos, muito referenciados, rígidos e caros de mudar (ex.: utilitários de persistência fortemente acoplados). Componentes perto de (I=1, A=1) estão na Zona de Inutilidade: abstrações exageradas que ninguém usa. Componentes saudáveis equilibram concretude e estabilidade ao longo da diagonal A + I = 1, indicando que a base suporta refatoração controlada de componentes.

Confirmada a decomponibilidade, a estrutura dita a estratégia. Bases com namespaces/pacotes reconhecíveis beneficiam-se da Decomposição Baseada em Componentes — refinando componentes incrementalmente dentro do monólito antes de extrair serviços de domínio para uma Arquitetura Baseada em Serviços como degrau. Por outro lado, quando uma Big Ball of Mud crítica para o negócio não tem componentes discerníveis e precisa de separação urgente, o Tactical Forking contorna a paralisia da extração clonando a base e removendo código não utilizado via exclusão verificada pelo compilador, trocando velocidade de curto prazo por duplicação de código compartilhado e desorganização interna remanescente.

### Princípios e Regras

- **Meça a Saúde Estrutural Antes de Decompor:** Execute análise de Ca, Ce, Abstração, Instabilidade e Sequência Principal antes de escolher entre manter o monólito, tactical forking ou decomposição baseada em componentes. *(Mover uma estrutura grande com fundação podre gera risco catastrófico; métricas revelam cedo se refatorar ou reescrever é viável.)*
- **Construa Serviços a Partir de Componentes, Não de Classes:** Trate componentes de namespace/pacote como os blocos atômicos de serviços e passe pela Arquitetura Baseada em Serviços antes de microsserviços mais finos. *(Extração em nível de classe prende desenvolvedores em dependências de baixo nível, enquanto extração em nível de componente alinha-se a contextos delimitados e adia a divisão prematura de bancos.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 4-1 (p. 83) — Árvore de Decisão para Escolher a Abordagem de Decomposição

- **O que mostra:** Um fluxograma (PDF p. 83) com três portões: (1) Modularidade se justifica? (Não -> Manter monólito), (2) A base é decomponível? (Não -> Manter monólito / reescrever), (3) Existem componentes definíveis? (Não -> Tactical forking; Sim -> Decomposição baseada em componentes), levando à aplicação distribuída.
- **Insight central:** A decomposição é condicionada primeiro por justificativa de negócio, segundo por saúde estrutural e terceiro por clareza de componentes.

```text
[Monolithic Application]
           |
           v
  <Is modularity justified?> --No--> [Keep Monolith]
           | Yes
           v
  <Is codebase decomposable?> --No--> [Keep Monolith / Rewrite]
           | Yes
           v
  <Definable components?> --No--> [Tactical Forking] --------+
           | Yes                                              v
           +---------------> [Component-Based Decomp] -> [Distributed App]
```

#### Figure 4-3 & Figure 4-4 (p. 88) — Distância da Sequência Principal e Zonas de Dor / Inutilidade

- **O que mostra:** Plota Abstração (A, vertical 0..1) contra Instabilidade (I, horizontal 0..1) com a diagonal da Sequência Principal de (0,1) a (1,0), distância perpendicular D = |A + I - 1| (Fig 4-3, p. 87), Zona de Dor no canto inferior esquerdo (A≈0, I≈0) e Zona de Inutilidade no canto superior direito (A≈1, I≈1) (Fig 4-4, p. 88).
- **Insight central:** Componentes equilibrados acompanham a diagonal (D perto de 0); concentração na Zona de Dor alerta para módulos-deus concretos e frágeis que resistem à extração.

```text
Abstractness (A)
1.0 | * (0,1)                [ ZONE OF USELESSNESS ]
    |   \                    (Too abstract, unused)
    |     \  Main Sequence
    |       \ (A + I = 1)
    |         \  D = |A + I - 1|
    | [ZONE OF  \
    |   PAIN]     \
0.0 +---------------*-------> Instability (I)
   0.0             1.0
  (Rigid, concrete, hard to change)
```

### Exemplos Práticos e Casos de Uso

#### Calculando Métricas da Sequência Principal e Escolhendo a Estratégia da Sysops Squad

- **Cenário:** Antes de dividir o Sysops Squad, Addison e Austen precisam de evidência objetiva de se a base pode ser refatorada com limpeza e se Tactical Forking ou Decomposição Baseada em Componentes se encaixa melhor.
- **Implementação:** Calcule A, I e D por pacote via JDepend/NDepend (ou script AST), verifique se a maioria dos componentes fica próxima à Sequência Principal e avalie topologia de times e código compartilhado de persistência em um ADR.

```text
// Main Sequence Metric Computation per Component
// A = ma / (mc + ma)      [abstract classes+interfaces / total types]
// I = Ce / (Ce + Ca)      [outgoing deps / (outgoing + incoming deps)]
// D = |A + I - 1|         [0.0 = ideal balance, >0.5 = inspect outlier]

Component            | Ca | Ce |  A   |  I   |  D   | Diagnosis
---------------------+----+----+------+------+------+---------------------
ss.ticket.assign     |  2 |  3 | 0.35 | 0.60 | 0.05 | Healthy (Main Seq)
ss.billing.payment   |  3 |  4 | 0.40 | 0.57 | 0.03 | Healthy (Main Seq)
ss.legacy.dbhelper   | 18 |  1 | 0.00 | 0.05 | 0.95 | ZONE OF PAIN (rigid)

Decision: Majority on Main Sequence + clear namespaces -> Component-Based Decomposition.
```

- **Resultado:** O time evita duplicar código compartilhado de logging/segurança/banco entre repositórios clonados e permite que fronteiras de serviço surjam com segurança pelo agrupamento de componentes.

### Como Aplicar

1. Confirme que a modularidade tem justificativa de negócio (Capítulo 3) antes de iniciar a decomposição.
2. Execute análise estática (JDepend, NDepend, Sonar ou scripts AST) para calcular Ca, Ce, A, I e D por pacote/namespace.
3. Plote os componentes no gráfico da Sequência Principal; sinalize agrupamentos na Zona de Dor e Zona de Inutilidade.
4. Se os componentes forem claramente identificáveis e majoritariamente equilibrados, escolha Decomposição Baseada em Componentes usando Arquitetura Baseada em Serviços como degrau.
5. Se o sistema for uma Big Ball of Mud sem estrutura exigindo separação urgente, escolha Tactical Forking — e reserve refatoração posterior para remover código latente.

- **Onde usar:** Fase zero de qualquer roadmap de modernização de monólito ou extração de legado.
- **Quando evitar:** Não aplique Tactical Forking quando código compartilhado de negócio/infraestrutura muda com frequência e os times não podem tolerar sincronizar correções duplicadas entre clones.
- **Verificação:** Existe um relatório de Sequência Principal para todos os pacotes principais, e um ADR registra a abordagem de decomposição escolhida com consequências de time e duplicação.

### Trade-Offs e Decisões de Engenharia

- **Decomposição Baseada em Componentes vs. Tactical Forking** A Decomposição Baseada em Componentes é mais lenta no início e exige fronteiras de componentes definíveis, mas entrega arquitetura mais limpa, menos código compartilhado duplicado e fronteiras emergentes de serviço. O Tactical Forking começa imediatamente em Big Balls of Mud via exclusão, mas deixa código morto latente, lógica compartilhada duplicada e exige dividir times imediatamente.
- **Refatorar Monólito Existente vs. Reescrita Completa** Refatorar preserva casos de borda conquistados do domínio e entrega valor incremental se os componentes estiverem perto da Sequência Principal. Reescrever evita herdar apodrecimento estrutural da Zona de Dor, mas carrega enorme risco de prazo e perda de regras implícitas de negócio.

### Decomposição Baseada em Componentes vs. Tactical Forking

| Critério | Decomposição Baseada em Componentes | Tactical Forking |
| --- | --- | --- |
| Base de código mais adequada | Monólito estruturado com namespaces/pacotes reconhecíveis | Big Ball of Mud sem estrutura e com dependências emaranhadas |
| Mecanismo central | Extração e refatoração iterativa de componentes em serviços de domínio | Clonar o monólito inteiro por serviço e deletar código indesejado |
| Análise inicial e velocidade | Início mais lento; exige dimensionamento, achatamento e mapa de dependências | Início imediato; análise inicial mínima |
| Duplicação e qualidade do código | Minimiza duplicação; melhora a modularidade interna | Alta duplicação de código compartilhado; código morto latente e bagunça interna mantida |
| Fronteiras de serviço e times | Fronteiras emergem naturalmente; um time colaborativo refatora junto | Exige definir fronteiras antecipadamente e dividir em times paralelos por fork |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Antipadrão Elephant Migration: Extrair pedaços arbitrários uma mordida de cada vez sem analisar a estrutura holística de componentes ou dependências de dados.
- Avaliar Instabilidade Isoladamente: Assumir que I = 0 sempre significa 'estabilidade saudável' quando A = 0 na verdade indica um módulo rígido na Zona de Dor.
- Construir Serviços a Partir de Classes Individuais: Fatiar serviços em granularidade de classe em vez de namespaces coesos de componentes.
- Armadilha de LLM — Extração Cega Arquivo por Arquivo: Pedir a um agente de IA para 'extrair o recurso de relatórios em um microsserviço' sem rodar análise de dependências/Sequência Principal faz o agente copiar metade das classes auxiliares do monólito para um monólito distribuído frágil.

### Conexões no Quadro Geral

- **legacy-code** (Sprout/Wrap vs. Dependency Breaking in Legacy Code): O Tactical Forking complementa o pragmatismo do WELC para sistemas legados bagunçados — usando feedback do compilador para deletar caminhos mortos com segurança quando extração limpa é bloqueada por dependências emaranhadas.
- **philosophy-design** (Over-Abstraction vs. Shallow/Rigid Modules): A Zona de Inutilidade espelha diretamente as camadas pass-through superabstraídas de Ousterhout, enquanto a Zona de Dor reflete código concreto rígido e sem encapsulamento.

---

## Cap. 5: Padrões de Decomposição Baseada em Componentes

- **Livro:** Arquitetura de Software: As Partes Difíceis (SAHP)
- **Parte:** I · Separando as Coisas
- **Páginas:** pp. 81–130 (PDF pp. 99–148)
- **Foco:** Seis Padrões de Decomposição
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts#component-based-decomposition-patterns

> **Ideia central:** A migração segura de monólito para arquitetura distribuída segue seis padrões sequenciais de refatoração de componentes — Identificar e Dimensionar, Reunir Componentes Comuns de Domínio, Achatar Componentes, Determinar Dependências, Criar Domínios de Componentes e Criar Serviços de Domínio — cada um pareado com fitness functions automatizadas em CI/CD para que a manutenção contínua não desfaça o progresso estrutural.

### Mapa de Seções

- **5.1 · Padrão 1: Identificar e Dimensionar Componentes (+ Architecture Stories):** Catalogar cada componente arquitetural (namespace/diretório) e medir o tamanho pelo total de instruções (statements) de código-fonte (mais confiável que número de arquivos ou LOC) e percentual da base — buscando componentes dentro de 1 a 2 desvios-padrão da média. No Sysops Squad (82.931 statements), Reporting (ss.reporting) ocupa 33% (27.765 statements, 162 arquivos), então Addison cria uma Architecture Story (distinta de user stories e dívida técnica) para dividi-lo em Reporting Shared, Ticket Reports, Expert Reports e Financial Reports. Governe com fitness functions de CI para inventário, teto percentual (ex.: >10%) e outliers de desvio-padrão (>3σ).
  - Meça o tamanho dos componentes por statements e % da base total, não por contagem de classes ou linhas brutas.
  - Divida componentes desproporcionalmente grandes em subdomínios funcionais (se existirem); caso contrário, mantenha-os intactos.
  - Use Architecture Stories para agendar refatorações estruturais urgentes ligadas a direcionadores de negócio.
- **5.2 · Padrão 2: Reunir Componentes Comuns de Domínio:** Consolidar lógica de domínio duplicada (distinta de infraestrutura transversal como logging/segurança) para não gerar serviços redundantes após a divisão. Detecte candidatos via uso de classes comuns (ex.: SMTPConnection) ou nomes de nós folha repetidos (ex.: *.audit, *.notify). No Sysops Squad, Customer Notification (CA=2), Ticket Notify (CA=2) e Survey Notify (CA=1) se consolidam em ss.notification (CA=5 — o acoplamento de entrada total segue 5, eliminando duplicação sem piorar o acoplamento global). Governe com alertas de CI para nomes folha repetidos e arquivos compartilhados (com listas de exclusão).
  - Separe funcionalidade compartilhada de domínio (notificação, auditoria) de infraestrutura compartilhada (logging, métricas, autenticação).
  - Sempre reavalie o acoplamento aferente (CA) após consolidar para evitar criar um componente-deus superacoplado.
  - Mantenha listas de exclusão nas fitness functions de CI para evitar fadiga de alertas em nomes folha legítimos como .validate.
- **5.3 · Padrão 3: Achatar Componentes (Eliminando Classes Órfãs):** Um componente deve residir estritamente em um nó folha da árvore de namespaces/diretórios. Quando um namespace é estendido (ex.: ss.survey estendido por ss.survey.templates), o pai vira um namespace raiz (subdomínio), e qualquer código deixado nele torna-se classes órfãs que confundem a extração de serviços. Achate para baixo (fundindo ss.survey.templates em ss.survey por mudar raramente) ou para cima (dividindo as 45 classes órfãs de ss.ticket em ss.ticket.maintenance, ss.ticket.completion e ss.ticket.shared). Nomear nós folha compartilhados de forma única (ex.: .sharedcode) permite quantificar o % total de código compartilhado — se >45%, a migração distribuída arrisca cair no inferno de bibliotecas compartilhadas. Governe com fitness function de CI proibindo código em namespaces raiz.
  - Componentes vivem APENAS em namespaces folha; namespaces raiz não-folha são subdomínios e devem ter zero arquivos de código.
  - Achate para baixo quando a subdivisão não se justifica, ou para cima em novos componentes folha (incluindo .shared) quando subdomínios divergem.
  - O % total de statements em componentes *.sharedcode é um forte indicador de viabilidade da migração distribuída.
- **5.4 · Padrão 4: Determinar Dependências de Componentes (Bola de Golfe / Basquete / Avião):** Analise dependências entre componentes (entre namespaces) — ignorando acoplamento interno de classes dentro de um componente — para responder a três perguntas executivas: a migração é viável? Qual o esforço aproximado (Bola de Golfe = refatoração simples, Bola de Basquete = mistura de refatoração e reescrita, Avião = inviável, reescrita total)? Filtre bibliotecas compartilhadas em tempo de compilação (como ss.ticket.shared e ss.reporting.shared) para enxergar as dependências funcionais reais. Governe com limites no CI para acoplamento total (CT = CA + CE <= limiar, ex.: 15) e proibições explícitas em ArchUnit entre componentes específicos.
  - Diagramas de dependência de componentes funcionam como radar mostrando como ficará o futuro grafo de dependências distribuídas.
  - Filtre componentes de bibliotecas compartilhadas de compilação ao avaliar o acoplamento funcional em tempo de execução.
  - Dividir um componente com CA alto em uma parte pequena acoplada e uma grande independente pode reduzir drasticamente o acoplamento.
- **5.5 · Padrão 5: Criar Domínios de Componentes:** Colabore com product owners para agrupar componentes relacionados em domínios lógicos e refatorar namespaces hierarquicamente para que o segundo nó indique o domínio (ex.: ss.customer.billing.payment: contexto.domínio.subdomínio.componente). No Sysops Squad, Addison, Austen e Parker agrupam todos os 20 componentes em 5 domínios coesos: Ticket (incluindo KB e Survey), Customer (Profile, Billing, Support Contract), Reporting, Admin (Experts, Users) e Shared (Login, Notification). Governe com uma fitness function em ArchUnit restringindo todos os pacotes sob o contexto raiz à lista aprovada de domínios.
  - Um único serviço tipicamente tem relação 1-para-muitos com componentes.
  - Sempre valide o agrupamento de domínios com stakeholders de negócio (Product Owners) — componentes 'sem lugar' sinalizam fronteiras desalinhadas.
  - Codifique o pertencimento ao domínio diretamente na hierarquia de namespaces antes de extrair qualquer código do monólito.
- **5.6 · Padrão 6: Criar Serviços de Domínio:** Somente depois que TODOS os domínios de componentes estiverem alinhados e refatorados dentro do monólito, extraia fisicamente cada domínio de componentes em um serviço de domínio implantado separadamente compartilhando o banco existente — estabelecendo uma Arquitetura Baseada em Serviços. Extrair antes de finalizar todas as fronteiras de domínio causa retrabalho penoso quando um componente (como Survey) muda de domínio depois. Governe cada serviço extraído com uma regra ArchUnit garantindo que todas as classes dentro dele pertençam exclusivamente ao namespace daquele domínio.
  - Conclua totalmente o Padrão 5 (todos os alinhamentos de domínio) antes de executar o Padrão 6 (extração física).
  - A Arquitetura Baseada em Serviços permite validar fronteiras de domínio em produção antes de pagar pela divisão do banco ou microsserviços finos.
  - Mantenha governança interna nos serviços de domínio para que não degenerem em mini-monólitos desestruturados.

### Fundamentação Teórica

Migrações improvisadas de monólitos falham porque os times extraem serviços enquanto o código-fonte subjacente ainda está estruturalmente ambíguo — componentes-deus gigantes, lógica de domínio duplicada, classes órfãs enterradas em pacotes pais e teias não medidas de acoplamento entre componentes. A Decomposição Baseada em Componentes substitui o improviso por um pipeline determinístico de seis etapas executado dentro do monólito primeiro (Padrões 1–5) antes de introduzir qualquer fronteira de rede (Padrão 6).

Um insight central dessa metodologia é que namespaces e estruturas de diretórios funcionam como manifestação física da intenção arquitetural. Ao impor três invariantes estruturais claros — tamanhos equilibrados de statements por componente, zero classes órfãs em namespaces raiz e prefixos de namespace alinhados a domínios — os arquitetos tornam o monólito legível tanto por humanos quanto por ferramentas automatizadas de análise estática. Como monólitos reais em produção seguem recebendo novas features durante toda a migração, cada padrão é pareado com fitness functions de CI/CD que detectam deriva imediatamente.

Parar inicialmente no Padrão 6 (Criar Serviços de Domínio -> Arquitetura Baseada em Serviços) desacopla deliberadamente o particionamento funcional da decomposição de dados e da complexidade operacional de microsserviços. Os times conquistam deploys independentes por domínio e observam perfis operacionais reais antes de decidir nos Capítulos 6 e 7 quais bancos precisam ser divididos e quais domínios realmente justificam microsserviços mais granulares.

### Princípios e Regras

- **Refatore Dentro do Monólito Antes de Extrair Pela Rede:** Conclua os Padrões 1 a 5 (dimensionamento, consolidação, achatamento, mapeamento de dependências e alinhamento de domínios) dentro do monólito antes de mover código fisicamente para serviços de domínio no Padrão 6. *(Refatoração em processo é barata e validada pelo compilador; mover componentes entre serviços já implantados multiplica coordenação e quebra de contratos.)*
- **Componentes Apenas em Nós Folha (Zero Classes Órfãs):** Mantenha código-fonte exclusivamente em namespaces/diretórios folha; namespaces raiz pais representam subdomínios e nunca devem conter arquivos de código. *(Elimina ambiguidade sobre qual componente ou serviço é dono de uma classe e habilita governança automatizada determinística via análise estática.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 5-1 (p. 101) — Fluxo e Uso dos Padrões de Decomposição Baseada em Componentes

- **O que mostra:** Um diagrama de roadmap em seis passos (PDF p. 101) partindo de uma Aplicação Monolítica -> (1) Identificar e dimensionar componentes -> (2) Reunir componentes comuns de domínio -> (3) Achatar componentes -> (4) Determinar dependências -> (5) Criar domínios de componentes -> (6) Criar serviços de domínio -> transição opcional para Microsserviços.
- **Insight central:** Os cinco primeiros padrões remodelam o monólito com segurança no próprio local; o Padrão 6 cruza a fronteira de processo para a Arquitetura Baseada em Serviços, tornando microsserviços um próximo passo opcional e embasado em vez de um salto no escuro.

```text
[ Monolithic Application ]
            |
            v
  1. Identify & Size Components      ---> 2. Gather Common Domain Components
                                                         |
                                                         v
  4. Determine Component Deps        <--- 3. Flatten Components (leaf-only)
            |
            v
  5. Create Component Domains        ---> 6. Create Domain Services (SBA)
                                                         |
                                                         v (only where justified)
                                                 [ Microservices ]
```

#### Figure 5-21 (p. 146) — Criar Serviços de Domínio — Extraindo Domínios Alinhados do Monólito

- **O que mostra:** Mostra o monólito Sysops Squad após o Padrão 5 contendo domínios limpos de User Interface, Customer, Admin, Shared, Ticket e Reporting; o domínio Reporting é extraído para um Reporting Service implantado separadamente enquanto continua conectado ao Banco compartilhado e é chamado remotamente pela UI (PDF p. 146).
- **Insight central:** Extrair domínios pré-alinhados um a um para uma Arquitetura Baseada em Serviços permite rollout controlado em produção sem enfrentar a decomposição do banco simultaneamente.

```text
+----------------------------------+        +--------------------+
| Monolith (in transition)         |        | Reporting Service  |
|  [ User Interface ]--------------+------->| (separately        |
|  [ Customer domain ]             | remote |  deployed domain)  |
|  [ Admin domain ]                |        +---------+----------+
|  [ Shared domain ]               |                  |
|  [ Ticket ]  [..Reporting..]     |                  |
+-----------------+----------------+                  |
                  |                                   |
                  +------------> [ Shared DB ] <------+
```

### Exemplos Práticos e Casos de Uso

#### Suíte Completa de Governança ArchUnit nos Padrões de Decomposição 4, 5 e 6

- **Cenário:** Enquanto o Sysops Squad passa por uma migração de vários meses, desenvolvedores continuam entregando features no monólito e podem acidentalmente introduzir chamadas proibidas entre componentes, domínios não autorizados ou classes fora do lugar nos serviços extraídos.
- **Implementação:** Codifique as checagens ArchUnit do livro (Exemplos 5-9, 5-10 e 5-11) diretamente no pipeline de CI junto aos scripts de tamanho por statements e verificação de nós folha.

```text
// Pattern 4 (Ex 5-9): Forbid cross-component dependency
noClasses().that().resideInAPackage("..ss.ticket.maintenance..")
  .should().accessClassesThat().resideInAPackage("..ss.expert.profile..")
  .check(myClasses);

// Pattern 5 (Ex 5-10): Restrict root namespace to approved domains only
classes()
  .should().resideInAPackage("..ss.ticket..")
  .orShould().resideInAPackage("..ss.customer..")
  .orShould().resideInAPackage("..ss.reporting..")
  .orShould().resideInAPackage("..ss.admin..")
  .orShould().resideInAPackage("..ss.shared..")
  .check(myClasses);

// Pattern 6 (Ex 5-11): Keep extracted Ticket Domain Service pure
classes().should().resideInAPackage("..ss.ticket..").check(ticketServiceClasses);
```

- **Resultado:** A entrega contínua prossegue com segurança durante a migração porque qualquer deriva de pacote, classe órfã ou referência ilegal entre domínios falha o CI imediatamente.

### Como Aplicar

1. Execute o Padrão 1: Inventarie todos os componentes, some statements e % por componente e divida outliers estatísticos (>1–2σ ou % excessivo) em subdomínios via Architecture Stories.
2. Execute o Padrão 2: Consolide componentes comuns de domínio duplicados (ex.: *.notify) após validar o acoplamento aferente (CA) combinado.
3. Execute o Padrão 3: Achate todos os namespaces para que código-fonte exista exclusivamente em nós folha; mova código compartilhado para componentes folha com nome único *.sharedcode.
4. Execute o Padrão 4: Gere diagramas de dependência de componentes (filtrando bibliotecas compartilhadas de compilação) para classificar o esforço (Bola de Golfe / Basquete / Avião) e quebrar pontos quentes de acoplamento.
5. Execute o Padrão 5: Co-projete agrupamentos de domínios com Product Owners e refatore namespaces para contexto.domínio.subdomínio.componente.
6. Execute o Padrão 6: Extraia domínios concluídos um a um para Serviços de Domínio implantados separadamente (Arquitetura Baseada em Serviços), governados por fitness functions em CI a cada etapa.

- **Onde usar:** Qualquer base monolítica estruturada (Java, C#, TypeScript/Node, Python, Go) em migração incremental para Arquitetura Baseada em Serviços ou Microsserviços.
- **Quando evitar:** Evite aplicar esses seis padrões sequencialmente a uma Big Ball of Mud sem namespaces discerníveis (use Tactical Forking ou reescrita), ou executar o Padrão 6 antes de concluir o Padrão 5.
- **Verificação:** As fitness functions de CI passam com zero componentes outliers superdimensionados, zero classes órfãs em namespaces raiz, dependências limitadas entre componentes e isolamento estrito de pacotes por domínio em cada serviço extraído.

### Trade-Offs e Decisões de Engenharia

- **Achatar para Cima (Novos Componentes Folha) vs. Achatar para Baixo (Colapsar Sub-Namespaces)** Achatar para cima (ex.: dividir ss.ticket em maintenance, completion, shared) preserva granularidade para domínios voláteis/complexos, mas adiciona mais componentes para gerenciar. Achatar para baixo (colapsar ss.survey.templates em ss.survey) reduz fragmentação estrutural desnecessária quando subáreas mudam raramente.
- **Consolidar Componentes Comuns de Domínio vs. Mantê-los Separados** A consolidação elimina lógica de negócio duplicada e evita criar serviços duplicados depois, mas aumenta o acoplamento aferente (CA) no componente compartilhado, elevando o raio de impacto de mudanças se muitos domínios não relacionados dependerem dele.

### Os Seis Padrões de Decomposição Baseada em Componentes e Suas Fitness Functions

| Padrão | Objetivo Central | Métrica / Sinal-Chave | Fitness Function Automatizada |
| --- | --- | --- | --- |
| 1. Identificar e Dimensionar | Catalogar componentes e dividir outliers gigantes | Contagem de statements, % da base, desvio-padrão (1–2σ) | Monitorar inventário; alertar se % > limiar ou > 3σ |
| 2. Reunir Componentes Comuns | Consolidar lógica de domínio duplicada (não infra) | Nomes folha repetidos, classes compartilhadas, CA combinado | Alertar sobre nomes folha duplicados e arquivos comuns (com exclusões) |
| 3. Achatar Componentes | Eliminar classes órfãs em namespaces raiz | Código apenas em nós folha; % em *.sharedcode | Alertar se qualquer namespace não-folha (raiz) contiver arquivos de código |
| 4. Determinar Dependências | Avaliar viabilidade e esforço da migração | CA, CE, CT entre componentes (Golfe / Basquete / Avião) | Alertar se CT > limite (ex.: 15); regras ArchUnit de dependência proibida |
| 5. Criar Domínios de Componentes | Agrupar componentes em domínios validados com PO | Hierarquia de namespace contexto.domínio.subdomínio.comp | Regra ArchUnit restringindo pacotes raiz à lista aprovada de domínios |
| 6. Criar Serviços de Domínio | Extrair domínios alinhados para Arquitetura Baseada em Serviços | 1 serviço implantado por domínio (banco compartilhado ok no início) | Regra ArchUnit garantindo que todas as classes no serviço sigam seu domínio |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Extrair Antes de Concluir o Alinhamento de Domínios: Aplicar o Padrão 6 em um domínio antes de terminar o Padrão 5 em todos os domínios, gerando remanejamentos caros entre serviços depois.
- Contar Arquivos ou LOC em Vez de Statements: Avaliar mal a complexidade dos componentes porque estilos de código variam muito em tamanho de classe e formatação.
- Deixar Classes Órfãs em Pacotes Pais: Misturar pastas de subdomínio com classes utilitárias soltas, tornando a propriedade ambígua na extração.
- Armadilha de LLM — Criar Arquivos Auxiliares em Pastas Raiz: Agentes de código frequentemente criam utilitários ou tipos diretamente em diretórios pais (ex.: src/ticket/utils.ts ao lado de src/ticket/assign/), reintroduzindo classes órfãs a menos que uma fitness function de nós folha bloqueie o PR.

### Conexões no Quadro Geral

- **fundamentos-arq** (Component-Based Thinking & Service-Based Architecture): Operacionaliza o capítulo de Pensamento Baseado em Componentes e o estilo Arquitetura Baseada em Serviços do FSA2 em um playbook passo a passo de migração brownfield.
- **legacy-code** (Safe Incremental Refactoring Under Active Maintenance): Combina naturalmente com os testes de caracterização do WELC ao refatorar pacotes de monólitos vivos, garantindo comportamento intacto enquanto namespaces e fronteiras de componentes mudam.

---

## Cap. 6: Separando Dados Operacionais

- **Livro:** Arquitetura de Software: As Partes Difíceis (SAHP)
- **Parte:** I · Separando as Coisas
- **Páginas:** pp. 131–184 (PDF pp. 149–202)
- **Foco:** Decomposição de Dados Operacionais e Bancos Poliglotas
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts#pulling-apart-operational-data

> **Ideia central:** Separar um banco de dados monolítico é mais difícil e arriscado que dividir código de aplicação; justifique equilibrando seis Desintegradores contra dois Integradores de Dados, execute uma migração controlada em cinco etapas baseada em Domínios de Dados junto aos DBAs e aproveite a separação para casar cada domínio com o melhor entre oito tipos de bancos operacionais.

### Mapa de Seções

- **6.1 · Desintegradores de Dados (6 Direcionadores) vs. Integradores de Dados (2 Direcionadores):** Os Desintegradores justificam dividir um banco compartilhado: (1) Controle de mudanças — evitando deploys sincronizados e 'serviços esquecidos' quebrados por alterações de coluna ao encapsular esquemas atrás de contratos de serviço (abstração de banco); (2) Gestão de conexões — evitando saturação de pools (ex.: 50 serviços x 10 conexões x 2 instâncias = 1.000 conexões vs. 200 no monólito) via cotas uniformes/variáveis; (3) Escalabilidade — escalando carga e limite de conexões junto aos serviços; (4) Tolerância a falhas — eliminando ponto único de falha; (5) Quanta arquiteturais — criando quanta independentes; e (6) Otimização do tipo de banco (persistência poliglota). Opondo-se a eles estão dois Integradores: Relacionamentos de dados (chaves estrangeiras, views, triggers e stored procedures que precisam ser removidos entre fronteiras) e Transações de banco (commits ACID em unidade única de trabalho).
  - Contratos JSON/API de contextos delimitados isolam chamadores de renomeações ou exclusões internas de colunas.
  - Filas de espera por conexão se manifestam como timeouts e circuit breakers abertos; governe bancos compartilhados com cotas monitoradas.
  - Nunca divida um banco sem envolver Arquitetos de Dados e DBAs desde o início com evidências de produção.
- **6.2 · O Processo em Cinco Etapas para Decompor Dados Monolíticos:** Usando a metáfora da bola de futebol (Figura 6-18), tabelas relacionadas, FKs, triggers e views permanecem intactas dentro de cada hexágono branco (um Domínio de Dados, mapeado 1:1 para um schema lógico) enquanto dependências entre hexágonos são cortadas. As 5 etapas avançam com segurança: (1) Analisar o banco e criar Domínios de Dados (Sysops Squad mapeia 24 tabelas em 6 domínios: Customer, Survey, Payment, Profile, Knowledge Base, Ticketing); (2) Atribuir tabelas aos schemas de domínio (ALTER SCHEMA TRANSFER, sinônimos temporários opcionais para visibilidade e remoção de views entre domínios como v_customer_contract); (3) Separar conexões de banco para que serviços acessem apenas seu schema e chamem serviços pares para dados externos — atingindo 'soberania de dados por serviço'; (4) Mover schemas para servidores físicos distintos via backup/restore (com indisponibilidade) ou replicação (sem downtime, maior coordenação); (5) Virar as conexões e remover os schemas legados.
  - A Etapa 3 (eliminar queries entre schemas e mover a integração para a camada de serviço) é a mais difícil e estabelece soberania de dados.
  - Um serviço nunca deve se conectar a múltiplos bancos de dados ou schemas.
  - Schemas separados em um único servidor de banco ainda formam um único quantum arquitetural até serem movidos para servidores independentes (Etapas 4–5).
- **6.3 · Selecionando Entre Oito Tipos de Bancos de Dados Operacionais:** Para navegar o Paradoxo da Escolha, o capítulo pontua oito famílias de bancos em sete critérios (curva de aprendizado, modelagem, escalabilidade/vazão, disponibilidade/tolerância a partição, consistência, maturidade/SQL/comunidade e prioridade leitura/escrita): Relacional (ACID, balanceado, escala vertical), Chave-Valor (lookups orientados a agregados, quórum ajustável), Documento (agregados JSON/XML com índices secundários, modelagem flexível, esquema implícito), Família de Colunas (linhas largas, SSTables/commit logs, alto volume de escrita, consistência ajustável), Grafo (arestas direcionais explícitas, travessias rápidas de leitura, difícil de particionar), NewSQL (SQL horizontal multi-ativo + ACID, ex.: CockroachDB/VoltDB), Cloud Native (gerenciados Snowflake/Redshift/Datomic, escala elástica trocada por custo/lock-in) e Séries Temporais (métricas append-only com timestamp e tags limpas, ex.: InfluxDB/Timescale).
  - NoSQL 'sem esquema' é um mito — o esquema é apenas implícito e deslocado para o código da aplicação.
  - Bancos orientados a agregados (Chave-Valor, Documento, Família de Colunas) aceleram distribuição em cluster e reduzem joins, mas dificultam análises entre agregados.
  - Em bancos de grafos, a direção da aresta é semanticamente crítica e alterar tipos de relacionamento depois é custoso.
- **6.4 · Sysops Squad Saga: Migração Poliglota de Survey (Agregado Único vs. Dividido):** Após provar a Dana que o Marketing sofre atrasos de vários dias sempre que tabelas relacionais de pesquisa mudam e quebram a UI, o time avalia migrar Survey para um banco de Documentos JSON. Eles modelam duas opções: Agregado Único (perguntas embutidas no JSON da pesquisa -> um único GET, renderização trivial, mas duplicando perguntas entre apenas 5 tipos de pesquisa) vs. Múltiplos Agregados com Referências (sem duplicação, mas múltiplas buscas e agregação mais difícil na UI). Eles escolhem Agregado Único e registram um ADR aceitando explicitamente atualizar múltiplos documentos quando perguntas comuns mudarem.
  - Justifique persistência poliglota por dores reais de negócio (ex.: agilidade do Marketing nas pesquisas), não por novidade técnica.
  - Modele alternativas concretas de agregados lado a lado para pesar simplicidade de leitura/UI contra duplicação em escritas.

### Fundamentação Teórica

Dividir um banco de dados operacional é a fase de maior risco na decomposição de um monólito porque os dados de negócio sobrevivem às aplicações e carregam acoplamentos estruturais fortes (chaves estrangeiras, views, triggers, stored procedures). Arquitetos nunca devem adotar 'banco por serviço' cegamente; em vez disso, pesam seis Desintegradores (controle de mudanças, gestão de conexões, escalabilidade, tolerância a falhas, quanta arquiteturais e otimização do tipo de banco) contra dois Integradores (relacionamentos de dados e transações ACID). Mesmo antes de separar servidores, encapsular o banco atrás de um contrato de serviço desacopla consumidores da evolução física do esquema.

Quando os desintegradores vencem, o Processo em Cinco Etapas transforma uma virada big-bang arriscada em uma sequência evolucionária controlada baseada em Domínios de Dados (schemas lógicos agrupando tabelas fortemente relacionadas, como hexágonos de uma bola de futebol). Preservar FKs internas ao domínio enquanto se removem sistematicamente views e conexões entre domínios (Etapa 3) alcança soberania de dados por serviço antes de mexer no hardware físico. Só após limpar os limites de serviço os DBAs replicam schemas para servidores independentes (Etapas 4–5), completando a transição para quanta independentes.

Bancos operacionais independentes habilitam persistência poliglota — escolher motores especializados (Relacional, Chave-Valor, Documento, Família de Colunas, Grafo, NewSQL, Cloud Native, Séries Temporais) adequados ao padrão de acesso, consistência e escala de cada domínio. Contudo, a liberdade poliglota traz custo operacional, curva de aprendizado e disciplina de esquema implícito, exigindo justificativa clara de negócio e modelagem de agregados antes de introduzir uma nova família de banco.

### Princípios e Regras

- **Imponha Soberania de Dados via Contratos de Contexto Delimitado:** Nunca permita que um serviço acesse diretamente o schema de outro domínio ou se conecte a múltiplos bancos; acesse dados externos estritamente pelo contrato do serviço proprietário. *(Contratos abstraem estruturas físicas de tabelas para que migrações internas de esquema não quebrem serviços consumidores esquecidos.)*
- **Separe Domínios Lógicos de Dados Antes de Servidores Físicos:** Siga a sequência em 5 etapas: agrupe tabelas em schemas, corte queries e views entre schemas no código primeiro e só então replique schemas para servidores independentes. *(Validar o isolamento em nível de serviço no mesmo servidor reduz o risco da virada e evita indisponibilidade ou joins quebrados durante a divisão física.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 6-17 (p. 169) — Processo em Cinco Etapas para Decompor um Banco de Dados Monolítico

- **O que mostra:** Um pipeline linear em cinco estágios (PDF p. 169): (1) Analisar banco e criar domínios de dados -> (2) Atribuir tabelas aos domínios -> (3) Separar conexões por domínio -> (4) Mover schemas para servidores separados -> (5) Virar para servidores independentes.
- **Insight central:** A separação lógica (Etapas 1–3) precede a separação física (Etapas 4–5), permitindo que times de aplicação e DBAs iterem com segurança sem uma reescrita big-bang.

```text
[Step 1] Analyze DB & Create Data Domains (group related tables/FKs)
    |
    v
[Step 2] Assign Tables to Domain Schemas (ALTER SCHEMA, drop cross-domain views)
    |
    v
[Step 3] Separate DB Connections (1 schema/service -> Data Sovereignty!)
    |
    v
[Step 4] Move Schemas to Separate DB Servers (Backup/Restore or Replication)
    |
    v
[Step 5] Switch Over & Drop Legacy Schemas (Multiple Quanta + Polyglot Ready)
```

#### Figure 6-25 (p. 181) — Cartão de Avaliação de Banco Relacional (Benchmark de 7 Critérios)

- **O que mostra:** Mostra o cartão padronizado de 7 linhas usado nas 8 famílias de bancos (PDF p. 181): Relacional pontua Aprendizado 4★, Modelagem 3★, Escalabilidade/Vazão 2★, Disponibilidade/Tolerância a Partição 1★, Consistência 5★, Maturidade/SQL/Comunidade 4★ e prioridade Leitura/Escrita Balanceada.
- **Insight central:** Nenhum banco pontua 5 estrelas em todos os eixos — a seleção poliglota troca explicitamente consistência/maturidade de RDBMS por escalabilidade horizontal, tolerância a partição ou formatos especializados de consulta.

```text
+--------------------------------------+-------------------+
| RDBMS Adoption Characteristic        | Rating (out of 5) |
+--------------------------------------+-------------------+
| Ease of learning                     | ★★★★☆ (4/5)       |
| Ease of data modeling                | ★★★☆☆ (3/5)       |
| Scalability / throughput             | ★★☆☆☆ (2/5)       |
| Availability / partition tolerance   | ★☆☆☆☆ (1/5)       |
| Consistency (ACID)                   | ★★★★★ (5/5)       |
| Maturity / SQL / community           | ★★★★☆ (4/5)       |
| Read / Write priority                | [Read ---^--- Write] Balanced |
+--------------------------------------+-------------------+
```

### Exemplos Práticos e Casos de Uso

#### Cortando Views Entre Domínios e Migrando Survey para JSON de Agregado Único

- **Cenário:** No Sysops Squad, payment.v_customer_contract faz join entre os domínios Payment e Customer, enquanto o Marketing precisa mudar pesquisas de clientes rapidamente, hoje presas em tabelas relacionais normalizadas.
- **Implementação:** A Etapa 2 remove o join entre domínios de payment.v_customer_contract (delegando a busca de customer_name à API do Customer Service). Após separar o domínio Survey, embuta as perguntas em um único documento JSON de pesquisa (Exemplo 6-3) para eliminar complexidade de join na UI.

```text
-- Step 2: Remove cross-domain join from Payment view (Ex 6-1 -> Ex 6-2)
CREATE OR ALTER VIEW [payment].[v_customer_contract] AS
SELECT billing.customer_id, contract.contract_start_date,
       contract.contract_duration, billing.billing_date, billing.billing_amount
FROM payment.contract AS contract
INNER JOIN payment.billing AS billing ON contract.contract_id = billing.contract_id
WHERE contract.auto_renewal = 0;
-- Note: Payment Service now calls Customer Service for customer_name.

// Polyglot Survey Single-Aggregate JSON Document (Ex 6-3)
{
  "survey_id": "19999",
  "created_date": "Dec 28 2021",
  "questions": [
    { "question_id": "50001", "question": "Rate the expert", "answer_type": "Option", "order": "2" },
    { "question_id": "50000", "question": "Did the expert fix the problem?", "answer_type": "Boolean", "order": "1" }
  ]
}
```

- **Resultado:** O schema de Payment evolui de forma independente sem quebrar por mudanças na tabela Customer, e o Marketing publica mudanças em pesquisas em horas em vez de ciclos de dias entre UI e banco.

### Como Aplicar

1. Avalie em conjunto os 6 Desintegradores vs. 2 Integradores de Dados com DBAs e Arquitetos de Dados usando métricas reais (espera por conexão, contenção de locks, impacto de schema).
2. Mapeie todas as tabelas, FKs, views, triggers e stored procedures em Domínios de Dados coesos (hexágonos da bola de futebol).
3. Mova tabelas para schemas alinhados a domínios e elimine views/triggers/sinônimos entre domínios movendo a integração para APIs de serviço (Etapas 1–3).
4. Replique ou restaure schemas de domínio em servidores físicos independentes e vire as conexões (Etapas 4–5).
5. Avalie tipos de bancos poliglotas apenas onde um direcionador claro de negócio justifique diversidade operacional, modelando limites de agregados antes de migrar.

- **Onde usar:** Bancos operacionais monolíticos sofrendo travamento por mudanças de esquema, esgotamento de conexões, contenção entre relatórios e OLTP, indisponibilidade por ponto único de falha ou modelos de dados inadequados.
- **Quando evitar:** Evite dividir um banco operacional quando transações ACID entre tabelas e integridade referencial forte dominam e um banco compartilhado atende confortavelmente aos SLAs de escala e disponibilidade (ex.: Arquitetura Baseada em Serviços inicial).
- **Verificação:** Zero serviços conectam a mais de um banco/schema, zero views/FKs/sinônimos entre domínios restam e as métricas de pool de conexões mostram zero saturação sob escala de pico.

### Trade-Offs e Decisões de Engenharia

- **Backup-e-Restore vs. Replicação Contínua ao Mover Schemas para Novos Servidores (Etapa 4)** Backup-e-restore é operacionalmente simples e previsível, mas exige janela de indisponibilidade. Replicação contínua permite virada com quase zero downtime, mas exige configuração complexa de replicação, verificação de divergência e coordenação mais rigorosa.
- **Documento Embutido em Agregado Único vs. Documentos Separados com Referências em NoSQL** Documentos de agregado único entregam leitura em um único GET e renderização trivial na UI, mas duplicam entidades filhas compartilhadas entre documentos (multiplicando esforço de atualização). Agregados separados com referências eliminam duplicação, mas reintroduzem joins na aplicação e latência de múltiplas queries.

### Comparação dos Oito Tipos de Bancos de Dados Operacionais (Capítulo 6)

| Tipo de Banco | Modelo Central e Exemplos | Principais Pontos Fortes | Principais Trade-Offs / Cuidados |
| --- | --- | --- | --- |
| Relacional (RDBMS) | Tabelas/linhas/SQL (PostgreSQL, Oracle, SQL Server, MySQL) | Consistência ACID (5★), SQL/ecossistema maduro, R/W balanceado | Limites de escala vertical, baixa tolerância a partição (1★), esquema rígido |
| Chave-Valor | Tabela hash chave->blob (DynamoDB, Redis, Riak KV) | Lookups ultrarrápidos por chave, escala horizontal, quórum ajustável | Consulta apenas por chave (sem joins/WHERE); mudar agregado reescreve tudo |
| Documento | Árvores JSON/XML (MongoDB, Couchbase, DocumentDB) | Modelagem flexível de agregados, índices secundários, ótimo para leituras de UI | Ônus de esquema implícito no código; complexidade de chave de sharding e cluster |
| Família de Colunas | Linhas largas esparsas/SSTables (Cassandra, Scylla) | Altíssima vazão de escrita, escala horizontal, replicação 3x nativa | Curva íngreme de modelagem/row-key; trade-offs de consistência eventual ajustável |
| Grafo | Nós + arestas direcionais (Neo4j, TigerGraph; Cypher/Gremlin) | Travessia rápida de relacionamentos profundos, ACID, algoritmos prontos | Curva íngreme de modelagem, difícil particionar escritas, mudar arestas é caro |
| NewSQL | SQL distribuído multi-ativo (CockroachDB, VoltDB, SingleStore) | Escala horizontal + alta disponibilidade mantendo SQL e ACID forte | Complexidade de design de sharding/geo-distribuição; ecossistema menor que RDBMS |
| Cloud Native | Armazenamento/computação gerenciada (Snowflake, Redshift, Datomic, CosmosDB) | Escala elástica sem hardware, baixo esforço de DBA, experimentação rápida | Surpresas de custo por uso, lock-in de nuvem, modelos de nicho (ex.: Clojure/Datomic) |
| Séries Temporais | Tags append-only com timestamp (InfluxDB, TimescaleDB, Timestream) | Otimizado para janelas temporais, IoT, observabilidade e histórico de estados | Não é propósito geral; paradigma append-only exige desaprender UPDATE/DELETE |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Manter Sinônimos Permanentemente: Criar sinônimos entre schemas na Etapa 2 e nunca removê-los na Etapa 3, mantendo acoplamento oculto de banco para sempre.
- Conexões a Múltiplos Bancos por Serviço: Permitir que um microsserviço abra conexões JDBC/SQL diretas para dois bancos de domínios diferentes.
- Pools de Conexão Sem Monitoramento sob Autoscale: Escalar pods horizontalmente contra um RDBMS compartilhado até esgotar conexões e abrir circuit breakers.
- Armadilha de LLM — Gerar JOINs Entre Schemas ou Assumir 'Schema-less' Sem Validação: Agentes de código frequentemente escrevem JOINs de conveniência cruzando tabelas de outros contextos ou geram escritas MongoDB/JSON sem versionamento de esquema, quebrando soberania de dados e causando falhas silenciosas em runtime.

### Conexões no Quadro Geral

- **fundamentos-arq** (Bounded Contexts & Architecture Quanta): Operacionaliza como bancos de dados determinam diretamente quanta arquiteturais e por que a Arquitetura Baseada em Serviços adia a divisão de bancos até que se justifique.
- **pragmatic-programmer** (Decoupling & Designing for Change): A abstração de banco via contratos de serviço aplica a Lei de Deméter e o desacoplamento do Pragmatic Programmer às camadas de persistência.

---

## Cap. 7: Granularidade de Serviços

- **Livro:** Arquitetura de Software: As Partes Difíceis (SAHP)
- **Parte:** I · Separando as Coisas
- **Páginas:** pp. 185–216 (PDF pp. 203–234)
- **Foco:** Desintegradores vs. Integradores
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts#service-granularity

> **Ideia central:** Modularidade é quebrar um sistema em partes; granularidade é escolher o tamanho certo de cada parte — e 'responsabilidade única' é subjetivo demais para decidir sozinho. Encontrar o tamanho ideal de serviço exige equilibrar seis Desintegradores contra quatro Integradores de Granularidade e negociar os trade-offs diretamente com stakeholders de negócio.

### Mapa de Seções

- **7.1 · Modularidade vs. Granularidade e Sinais Objetivos de Tamanho:** A maioria das dores em sistemas distribuídos vem de granularidade errada, não de modularidade. Como 'micro' e o Princípio da Responsabilidade Única geram debates intermináveis de opinião (Notificação é 1 serviço ou 3 serviços para SMS/Email/Carta?), arquitetos medem tamanho por statements e pontos de entrada públicos — e ancoram cada decisão de dividir/unir em Desintegradores vs. Integradores (Figura 7-1).
  - Nem toda parte de uma arquitetura distribuída precisa ser um microsserviço minúsculo.
  - Nunca divida com base apenas em interpretações subjetivas de 'responsabilidade única'.
  - O equilíbrio entre desintegradores e integradores determina a granularidade correta.
- **7.2 · Os Seis Desintegradores de Granularidade (Quando Dividir):** Seis forças empurram para serviços menores: (1) Escopo e Função — baixa coesão / fazer coisas não relacionadas (Perfil + Preferências + Comentários); (2) Volatilidade de Código (decomposição baseada em volatilidade) — isolar áreas de alta mudança (ex.: Carta mudando semanalmente vs. SMS/Email a cada 6 meses); (3) Escalabilidade e Vazão — divergência extrema de carga (SMS 220k/min vs. Email 500/min vs. Carta 1/min); (4) Tolerância a Falhas — isolar módulos instáveis (ex.: OOM em Email) checando sempre a 'coesão residual' para evitar serviços sem sentido como 'Não-Email'; (5) Segurança — isolar caminhos de acesso a operações PCI/PII como cartão de crédito separadamente do perfil básico; (6) Extensibilidade — isolar expansões planejadas e recorrentes como novos meios de pagamento (ApplePay, Pontos) quando o padrão de crescimento estiver confirmado.
  - Sempre verifique a 'coesão residual': se o serviço restante for impossível de nomear com clareza ('Serviço SMS-Carta'), divida em 3 serviços coesos.
  - Verifique volatilidade e vazão pelo histórico do controle de versão e telemetria real em vez de adivinhar.
  - Aplique Extensibilidade apenas quando adições contextuais recorrentes estiverem confirmadas, não especulativas.
- **7.3 · Os Quatro Integradores de Granularidade (Quando Manter Unido):** Quatro forças puxam serviços de volta para a consolidação: (1) Transações de Banco — quando unidade atômica ACID é obrigatória (ex.: criar/excluir Perfil + Senha sem órfãos); (2) Workflow e Coreografia — excesso de chamadas síncronas leste-oeste destrói tolerância a falhas (SPOF transitivo), latência (5 saltos x 300ms = 1.500ms) e integridade em commits parciais (mantenha separado se ~70% atômico / 30% workflow não crítico; consolide se invertido ou crítico em latência); (3) Código Compartilhado — quando >40% do código de domínio é compartilhado, muda com frequência ou correções de bugs não podem ser versionadas separadamente; (4) Relacionamentos de Dados — o integrador mais forte com menos alternativas: quando serviços divididos precisam ler constantemente tabelas uns dos outros (Serviço B lê Tabela 5, Serviço C lê Tabela 3), consolide-os.
  - Relacionamentos de Dados é o integrador mais difícil de contornar porque reorganizar relacionamentos de entidades só para dividir serviços raramente é viável.
  - Se serviços divididos precisam se falar sincronamente em toda chamada, dividir gera ZERO ganho de tolerância a falhas.
  - Código compartilhado de infraestrutura transversal (logging, auth) NÃO é integrador de granularidade; código de domínio compartilhado volátil É.
- **7.4 · Sysops Squad Sagas: Granularidade de Ticket Assignment e Customer Registration:** Duas histórias ricas de negociação demonstram facilitação de trade-offs na prática. Primeiro, Ticket Assignment (muda 2–3x/mês) vs. Ticket Routing (estável): como falha de roteamento exige reatribuição imediata em loop síncrono rígido com mesma escala, Addison consolida ambos em 1 serviço com 3 namespaces internos limpos (assignment, routing, shared) — tratando volatilidade via modularidade interna. Segundo, Customer Registration (Perfil, Cartão, Senha, Produtos): Parker exige registro ACID tudo-ou-nada enquanto Segurança (Sam) quer acesso isolado a PCI/senha. Austen facilita um compromisso design-vs-arquitetura: manter 1 Customer Service consolidado para transações ACID e atender segurança com bibliotecas Tortoise em dupla verificação no API Gateway e no Service Mesh.
  - Formule trade-offs como perguntas claras de negócio ('O que importa mais aqui: integridade ACID ou deploy isolado de PCI?').
  - Às vezes um controle em nível de design (namespaces internos, bibliotecas de segurança na API/mesh) mitiga um desintegrador para preservar um integrador essencial.

### Fundamentação Teórica

O mito mais destrutivo na adoção de microsserviços é que 'menor é sempre melhor' — invocando o Princípio da Responsabilidade Única sem métricas objetivas. Como o escopo de responsabilidade é inerentemente fractal (notificar clientes vs. enviar SMS vs. formatar cabeçalhos SMS), divisões guiadas por opinião geram nanosserviços paralisados por transações distribuídas, timeouts em cascata e latências de 1,5 segundo por múltiplos saltos. A granularidade deve ser tratada como um problema de equilíbrio de forças entre seis Desintegradores (escopo/função, volatilidade de código, escalabilidade/vazão, tolerância a falhas, segurança, extensibilidade) e quatro Integradores (transações de banco, workflow/coreografia, código de domínio compartilhado e relacionamentos de dados).

Crucialmente, arquitetos precisam inspecionar interações ocultas entre forças. Dividir um serviço por Tolerância a Falhas falha completamente se as partes permanecerem acopladas sincronamente via Workflow. Dividir por Tolerância a Falhas em apenas uma capacidade instável (ex.: Email) também pode destruir a coesão do conjunto restante ('SMS + Carta'), exigindo uma divisão limpa em 3 partes. Por outro lado, Relacionamentos de Dados atuam como gravidade arquitetural: se o Serviço B e o Serviço C precisam ler constantemente as tabelas um do outro, dividi-los apenas troca joins SQL locais baratos por conversas bidirecionais frágeis na rede.

Resolver impasses entre desintegradores fortes e integradores fortes é a habilidade de facilitação de maior alavancagem do arquiteto. Ao formular declarações concisas de trade-off para patrocinadores e líderes de segurança — e saber quando mitigações em nível de design (como namespaces internos ou bibliotecas de segurança no gateway+mesh) atendem uma preocupação sem pagar por uma divisão em rede — arquitetos evitam dogmatismo e chegam a limites de serviço defensáveis e bem dimensionados.

### Princípios e Regras

- **Equilibre Desintegradores Contra Integradores Antes de Dividir:** Exija pelo menos um Desintegrador quantificado (volatilidade, vazão, isolamento de falha, segurança, extensibilidade confirmada) superando os quatro Integradores antes de dividir qualquer serviço. *(Evita nanosserviços baseados em SRP subjetivo que destroem transações ACID, latência e tolerância a falhas.)*
- **Verifique a Coesão Residual e Mitigações de Design:** Sempre que extrair uma parte, verifique se o serviço restante ainda tem nome coeso; sempre que um integrador impedir a divisão, avalie se namespaces internos ou bibliotecas de segurança mitigam o desintegrador. *(Evita serviços incoerentes 'Outros/Diversos' e permite preservar integridade ACID/workflow sem ignorar volatilidade ou segurança.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 7-1 (p. 206) — Balança de Granularidade de Serviços: Desintegradores vs. Integradores

- **O que mostra:** Um diagrama de forças opostas em duas colunas (PDF p. 206) opondo os 6 Desintegradores de Granularidade à esquerda (empurrando para serviços menores) contra os 4 Integradores de Granularidade à direita (puxando de volta para serviços consolidados).
- **Insight central:** O tamanho ideal de serviço nunca é fixo — ele fica no ponto exato de equilíbrio onde os ganhos dos desintegradores deixam de superar as penalidades dos integradores naquele domínio.

```text
  DISINTEGRATORS (Break Apart ->)         INTEGRATORS (<- Put Back Together)
  +-----------------------------+         +--------------------------------+
  | 1. Service Scope & Function |         | 1. Database Transactions (ACID)|
  | 2. Code Volatility          |   <=>   | 2. Workflow & Choreography     |
  | 3. Scalability & Throughput |  TRADE  | 3. Shared Domain Code (>40%)   |
  | 4. Fault Tolerance          |   OFF   | 4. Data Relationships (joins)  |
  | 5. Security Access          |         +--------------------------------+
  | 6. Confirmed Extensibility  |
  +-----------------------------+
```

### Exemplos Práticos e Casos de Uso

#### Matriz de Trade-Off com Stakeholders para Granularidade de Customer Registration

- **Cenário:** Desenvolvedores debatem dividir Customer Registration (Perfil, Cartão, Senha, Produtos) em 1 serviço, 2 serviços (Perfil + Seguro) ou 4 serviços.
- **Implementação:** Mapeie as forças explicitamente com Product Owner (Parker) e Segurança (Sam): Desintegrador = isolamento de acesso PCI/PII; Integrador = registro/cancelamento ACID tudo-ou-nada inegociável. Resolva com 1 serviço consolidado + bibliotecas de segurança Tortoise em dupla verificação no API Gateway e Service Mesh, registrado em ADR.

```text
GRANULARITY TRADE-OFF STATEMENT (Facilitating PO + Security)
  Question: "Splitting Customer into Profile + Secure isolates PCI/password endpoints,
             but breaks all-or-nothing ACID registration/unsubscribe. Which dominates?"
  PO Verdict:       "Zero orphaned customer records without payment/password—ever." (ACID wins)
  Security Verdict: "If Tortoise enforces authz at BOTH API Gateway & Service Mesh + DB
                     encryption/tokenization, 1 service is acceptable."

RESULTING ARCHITECTURE (1 Consolidated Customer Service):
  [API Gateway + Tortoise] --> [Service Mesh + Tortoise] --> [Customer Service]
                                                              ├── .profile
                                                              ├── .payment (tokenized)
                                                              ├── .security (encrypted)
                                                              └── .products
                                                                    |
                                                             [ACID Customer DB]
```

- **Resultado:** Elimina sagas frágeis de 4 serviços no cadastro enquanto atende controles rígidos de acesso PCI/PII por meio de defesa em profundidade em nível de design.

### Como Aplicar

1. Meça statements de linha de base, pontos de entrada públicos, volatilidade no git, vazão por operação e matrizes de leitura/escrita de tabelas do serviço candidato.
2. Pontue todos os 6 Desintegradores de Granularidade com dados concretos (nunca achismo).
3. Pontue todos os 4 Integradores — dando atenção especial a fronteiras ACID, % de requisições com workflow multi-serviço, % de código de domínio compartilhado e ciclos de leitura entre tabelas.
4. Formule uma declaração concisa de trade-off em 2 frases opondo o Desintegrador mais forte ao Integrador mais forte.
5. Facilite a decisão com Product Owner / Segurança / Operações, explore mitigações em nível de design e registre a fronteira final em um ADR.

- **Onde usar:** Decidir se deve decompor um serviço de domínio grosso em microsserviços mais finos ou consolidar microsserviços tagarelas/frágeis de volta em um serviço maior.
- **Quando evitar:** Evite redividir serviços infinitamente por pureza ideológica ('cada tabela vira um microsserviço') quando a telemetria mostra escala uniforme, baixa volatilidade e workflows transacionais rígidos.
- **Verificação:** Cada divisão ou fusão de serviço está respaldada por um ADR nomeando os Desintegradores e Integradores decisivos, com >=70% de requisições atômicas ou desacoplamento assíncrono explícito para workflows.

### Trade-Offs e Decisões de Engenharia

- **Isolamento de Volatilidade vs. Workflow Síncrono Rígido (Ticket Assignment e Routing)** Separar algoritmos voláteis de atribuição do roteamento estável reduz o escopo de deploy nos ajustes do algoritmo, mas força loops síncronos rígidos de retry quando o roteamento falha — degradando performance, tratamento de erro e tolerância a falhas. Consolidar com namespaces internos separados entrega a combinação menos pior.
- **Isolamento Arquitetural de Segurança vs. Transacionalidade ACID (Customer Registration)** Serviços dedicados de PCI/senha isolam o acesso na fronteira de rede, mas sacrificam o cadastro ACID em unidade única. Um serviço consolidado preserva garantias ACID e apoia-se em controles de design em camadas (criptografia, tokenização, autorização no gateway + service mesh).

### Guia de Decisão: Desintegradores vs. Integradores de Granularidade

| Tipo de Força | Direcionador | Pergunta Diagnóstica / Limiar | Sinal Arquitetural |
| --- | --- | --- | --- |
| Desintegrador | Escopo e Função | A coesão é fraca ou o volume de statements/endpoints é gigante? | Dividir subdomínios não relacionados (checar coesão residual) |
| Desintegrador | Volatilidade de Código | Uma área muda semanalmente enquanto pares mudam a cada 6 meses? | Isolar código volátil para reduzir escopo de teste e risco de deploy |
| Desintegrador | Escalabilidade e Vazão | Funções diferem por ordens de grandeza (ex.: 220k vs. 1/min)? | Dividir para evitar escalar código ocioso e melhorar MTTS |
| Desintegrador | Tolerância a Falhas | Uma capacidade instável derruba operações críticas? | Dividir (se chamadores forem assíncronos) para conter falhas |
| Desintegrador | Segurança | Endpoints PCI/PII exigem isolamento mais rigoroso de acesso? | Dividir OU mitigar via bibliotecas de segurança no Gateway + Mesh |
| Desintegrador | Extensibilidade | Há padrão confirmado de novos contextos (ex.: meios de pagamento)? | Dividir por contexto extensível para não retestar os existentes |
| Integrador | Transações de Banco | Uma unidade atômica ACID tudo-ou-nada é obrigatória? | Manter consolidado para evitar sagas compensatórias frágeis |
| Integrador | Workflow e Coreografia | >30% (ou requisições críticas) exigem múltiplos saltos em rede? | Consolidar para restaurar latência, integridade e tolerância a falhas |
| Integrador | Código de Domínio Compartilhado | >40% do código de domínio é compartilhado, volátil ou não versionável? | Consolidar para evitar redeploys coordenados entre serviços |
| Integrador | Relacionamentos de Dados | Serviços divididos leem constantemente as tabelas uns dos outros? | Consolidar — integrador mais forte e com menos alternativas |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Dogmatismo de Microsserviços ('Micro Significa Pequeno'): Quebrar cada entidade ou verbo em um serviço próprio apenas por SRP subjetivo.
- Serviços Residuais Sem Coesão: Extrair um módulo com falha (Email) e deixar para trás um 'Serviço Não-Email / SMS-Carta' incoerente.
- Divisão por Extensibilidade Especulativa: Pré-dividir serviços para variantes futuras hipotéticas que nunca se concretizam.
- Armadilha de LLM — Um Microsserviço por Entidade: Ao projetar microsserviços a partir de um PRD, LLMs mapeiam reflexivamente cada substantivo/tabela (Usuário, Perfil, Endereço, Preferência, Cobrança) para um serviço próprio, ignorando transações ACID de cadastro e relacionamentos bidirecionais de dados.

### Conexões no Quadro Geral

- **philosophy-design** (Deep Modules vs. Over-Fragmented Shallow Modules): Ousterhout alerta que dividir classes demais multiplica complexidade de interface; SAHP prova o mesmo princípio em granularidade de serviços distribuídos via Integradores.
- **fundamentos-arq** (Microservices Granularity & Bounded Contexts): Aprofunda o capítulo de Microsserviços do FSA2 fornecendo a rubrica analítica completa 6-contra-4 e a formulação de trade-offs para stakeholders.

---

## Cap. 8: Padrões de Reuso

- **Livro:** Arquitetura de Software: As Partes Difíceis (SAHP)
- **Parte:** II · Juntando as Coisas Novamente
- **Páginas:** pp. 219–248 (PDF pp. 237–266)
- **Foco:** Reuso Distribuído e Sidecar Mesh
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts#reuse-patterns

> **Ideia central:** O reuso é descoberto pela abstração, mas só gera valor quando operacionalizado por uma baixa taxa de mudança. Em serviços distribuídos, arquitetos escolhem entre quatro padrões de reuso — Replicação de Código, Biblioteca Compartilhada, Serviço Compartilhado e Sidecars/Service Mesh — trocando acoplamento em compilação e gestão de versões por latência em runtime, escalabilidade e tolerância a falhas.

### Mapa de Seções

- **8.1 · Replicação de Código e Bibliotecas Compartilhadas (Granularidade e Versionamento):** Replicação de Código copia arquivos compartilhados em cada repositório de serviço (WET vs. DRY): preserva contextos delimitados sem compartilhamento, adequada APENAS para código estático mínimo e livre de bugs (como anotações @ServiceEntrypoint) ou bifurcação inicial de utilitários. Bibliotecas Compartilhadas (JAR/DLL/NPM) ligam código comum em tempo de compilação com custo zero de latência ou falha em runtime, ideais para stacks homogêneas com volatilidade baixa a moderada. Prefira bibliotecas granulares particionadas por função a pacotes gigantes 'SharedStuff.jar' (favorecendo controle de mudanças sobre gestão de dependências), SEMPRE versione bibliotecas, use cadências personalizadas de depreciação por biblioteca e NUNCA fixe 'LATEST' — pois 'versionamento é simples' é a nona falácia da computação distribuída.
  - Evite bibliotecas grossas tipo 'SharedStuff'; divida em bibliotecas funcionais (ex.: Security, Formatters) para reduzir escopo de reteste.
  - Nunca use LATEST em dependências de serviço — hotfixes emergenciais podem puxar mudanças incompatíveis silenciosamente.
  - Bibliotecas compartilhadas falham em ambientes poliglotas (exigindo implementações duplicadas por linguagem).
- **8.2 · Serviços Compartilhados (Composição, Risco em Runtime e Custos Operacionais):** Serviços Compartilhados implantam lógica comum (usando composição, nunca herança) como um serviço remoto independente — ideais para ambientes poliglotas e lógica de negócio altamente volátil onde atualizar sem reimplantar chamadores é vital. Porém, todos os trade-offs se invertem bruscamente: mudanças ocorrem em runtime (arriscando quedas sistêmicas imediatas), versionamento de API/multiprotocolo é complexo, chamadas remotas adicionam latência de rede e segurança, o serviço compartilhado precisa escalar junto com todos os chamadores e, se cair, derruba os dependentes.
  - Use Serviços Compartilhados em stacks poliglotas ou lógica de alta volatilidade — nunca para código estável em stacks homogêneas.
  - Serviços compartilhados introduzem risco de mudança em runtime, latência de rede/segurança, escala acoplada e risco de SPOF.
  - No Sysops Squad, consultar o histórico do git revelou baixa volatilidade na lógica comum de banco de Ticketing — levando Addison a escolher Shared DLL em vez do Shared Ticket Data Service de Taylen.
- **8.3 · Sidecars, Service Mesh e Acoplamento Ortogonal:** Inspirado na Arquitetura Hexagonal (Portas e Adaptadores) de Alistair Cockburn, o padrão Sidecar isola acoplamento operacional ortogonal — monitoramento, logging, service discovery, autenticação/autorização, circuit breakers — fora do código de domínio em um componente acoplado gerenciado central ou colaborativamente. Conectar sidecars em todos os serviços forma um Service Mesh (Figura 8-15), permitindo controle e upgrades operacionais unificados em serviços poliglotas. Crucialmente, NUNCA coloque entidades de domínio (como Address ou Customer) ou utilitários minoritários (<50% dos times, como a biblioteca JSONtoXML da Sysops Squad) no sidecar.
  - Sidecars atuam como um padrão arquitetural Decorator para acoplamento operacional transversal.
  - Mantenha modelos de domínio estritamente fora de sidecars; acoplamento de domínio pertence a contratos explícitos.
  - Só adicione utilitários ao sidecar se uma maioria clara dos times precisar deles e o peso permanecer enxuto.
- **8.4 · Quando o Reuso de Código Realmente Agrega Valor? (Taxa de Mudança e Plataformas):** A era inicial de SOA corporativo tentou unificar a visão de 'Cliente' de cada divisão em um único CustomerService centralizado (Figuras 8-16 e 8-17), gerando modelos-deus inchados e fragilidade extrema onde qualquer ajuste se propagava por toda a empresa. A lição central: 'O reuso deriva da abstração, mas é operacionalizado por uma baixa taxa de mudança.' Sistemas operacionais, frameworks open-source e Plataformas bem encapsuladas (expondo APIs estáveis e fracamente acopladas sobre implementações internas ágeis) são bons alvos de reuso; código de domínio interno em mudança rápida é um péssimo alvo de acoplamento.
  - Reuso = Abstração + Baixa Taxa de Mudança.
  - Em microsserviços, 'duplicação é preferível a acoplamento' para representações de domínio que mudam rápido.
  - Construa Plataformas com APIs estáveis e encapsuladas para absorver mudanças internas sem quebrar chamadores corporativos.

### Fundamentação Teórica

O reuso de código deixa de ser trivial em monólitos e torna-se traiçoeiro em arquiteturas distribuídas porque cada mecanismo de reuso introduz um tipo distinto de acoplamento. Slogans como 'DRY em tudo' ou 'reuso é abuso (WET)' falham por ignorar a variável decisiva revelada por décadas de fracassos em SOA: taxa de mudança. Embora a abstração identifique conceitos compartilhados, apenas uma baixa taxa de mudança torna o acoplamento economicamente seguro. Centralizar conceitos voláteis de domínio (como um serviço corporativo único de Cliente atendendo 10 divisões) gera contratos inchados e quebras em cascata.

Arquitetos casam, portanto, quatro padrões de reuso à volatilidade, homogeneidade de stack e tipo de acoplamento. Replicação de Código elimina o acoplamento para metadados mínimos e imutáveis. Bibliotecas Compartilhadas entregam segurança em compilação, custo zero de rede e agilidade versionada em stacks homogêneas com baixa/média mudança — desde que sejam granulares, versionadas e nunca fixadas em LATEST. Serviços Compartilhados atendem stacks poliglotas e lógica altamente volátil ao preço pesado de risco em runtime, latência de rede/segurança, escala acoplada e exposição de tolerância a falhas.

Por fim, capacidades operacionais transversais (logging, observabilidade, authn/authz, circuit breakers, service discovery) cortam ortogonalmente todos os contextos delimitados de domínio. Colocá-las em Sidecars conectados via Service Mesh isola o encanamento operacional da lógica de domínio sem inflar repositórios — desde que governança rigorosa impeça times de enfiar entidades de domínio ou utilitários de nicho no sidecar.

### Princípios e Regras

- **Reuso Exige Abstração Mais Baixa Taxa de Mudança:** Audite o histórico de commits no git para medir a taxa real de mudança antes de centralizar código em biblioteca ou serviço compartilhado; prefira duplicação a acoplamento para modelos voláteis de domínio. *(Acoplar muitos serviços a um ativo compartilhado volátil cria fragilidade sistêmica e gargalos de deploy sincronizado.)*
- **Restrinja Sidecars Estritamente a Preocupações Operacionais Ortogonais:** Use Sidecars e Service Meshes exclusivamente para encanamento operacional universal (logging, monitoramento, auth, discovery, resiliência) — nunca para classes de domínio ou utilitários minoritários. *(Evita inchaço do sidecar e preserva o desacoplamento de domínio entre times de serviços.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 8-15 (p. 256) — Padrão Sidecar Formando um Service Mesh Operacional

- **O que mostra:** Uma grade de microsserviços (PDF p. 256), cada um dividido em um bloco verde de domínio e um bloco azul acoplado de sidecar operacional; linhas amarelas interconectam todos os sidecars azuis em um plano de controle unificado para monitoramento, logging, auth e resiliência.
- **Insight central:** Sidecars resolvem acoplamento ortogonal de forma limpa: times de domínio são donos das caixas verdes independentemente enquanto times de plataforma governam a malha azul com consistência.

```text
+---------+---------+     +---------+---------+     +---------+---------+
| Domain  | Sidecar |=====| Domain  | Sidecar |=====| Domain  | Sidecar |
| Service | (Log/   |  M  | Service | (Log/   |  M  | Service | (Log/   |
|   A     |  Auth/  |  E  |   B     |  Auth/  |  E  |   C     |  Auth/  |
|         |  Metric)|  S  |         |  Metric)|  S  |         |  Metric)|
+---------+----+----+  H  +---------+----+----+  H  +---------+----+----+
               |                         |                         |
               +=========================+=========================+
                      [ Unified Service Mesh Control Plane ]
```

### Exemplos Práticos e Casos de Uso

#### Escolha Orientada por Hipótese: Biblioteca Compartilhada vs. Serviço Compartilhado em Ticketing

- **Cenário:** Ticket Creation (voltado ao cliente), Ticket Assignment e Ticket Completion compartilham lógica de queries/updates no domínio de dados de Ticketing. Taylen defende um Shared Ticket Data Service; Skyler quer uma Shared DLL.
- **Implementação:** Addison conduz um teste de hipótese ('Assuma que o Shared Data Service é melhor') e checa o histórico no git: o código compartilhado de banco quase não muda, a stack é homogênea (.NET) e o Ticket Creation voltado ao cliente não pode pagar latência remota extra nem risco de SPOF. Resultado: Shared DLL versionada + ADR.

```text
REUSE DECISION SCORECARD — SYSOPS TICKETING SHARED DB LOGIC
  1. Language stack:       Homogeneous (.NET)       -> Favors Shared Library
  2. Actual git churn:     Low / Stable (verified!) -> Favors Shared Library
  3. Customer-facing SLA:  Latency & Uptime critical-> Penalizes Shared Service
  4. Versioning safety:    Compile-time semver DLL  -> Beats risky runtime endpoint

ADR Decision: Versioned Shared Library (Ticketing.Data.dll v1.x, NEVER 'LATEST').
Consequence:  All 3 ticketing services manage own connection pools & retest on upgrades.
```

- **Resultado:** Elimina latência remota de rede/segurança, escala acoplada e risco de SPOF na criação de chamados pelo cliente, preservando versionamento seguro em tempo de compilação.

### Como Aplicar

1. Classifique a capacidade compartilhada: encanamento operacional ortogonal (logging, auth, métricas) vs. lógica de domínio de negócio.
2. Direcione encanamento operacional universal (>50% dos serviços) para um Sidecar / Service Mesh governado por um time de plataforma.
3. Para código de domínio, consulte o histórico do git para medir a taxa real de mudança e verifique se os consumidores são homogêneos ou poliglotas.
4. Escolha Replicação de Código (marcadores mínimos imutáveis), Bibliotecas Compartilhadas granulares e versionadas (homogêneo, baixa/média volatilidade) ou Serviços Compartilhados (poliglota ou alta volatilidade onde trade-offs em runtime são aceitáveis).
5. Exija versões semânticas explícitas (proibindo LATEST) e políticas customizadas de depreciação por biblioteca.

- **Onde usar:** Sempre que dois ou mais serviços distribuídos precisarem de regras de domínio compartilhadas, utilitários de acesso a dados ou observabilidade e segurança uniformes.
- **Quando evitar:** Evite criar 'serviços-deus' corporativos centralizados (como um único CustomerService para todas as divisões) ou bibliotecas gigantes e grossas tipo 'Common.jar'.
- **Verificação:** Zero serviços fixam versões LATEST de bibliotecas, sidecars contêm zero entidades de domínio e toda escolha entre biblioteca ou serviço compartilhado tem evidência de volatilidade do git registrada em ADR.

### Trade-Offs e Decisões de Engenharia

- **Bibliotecas Compartilhadas Finas vs. Grossas** Bibliotecas grossas simplificam listas de dependências (1 pacote), mas forçam todos os serviços a retestar e reimplantar quando qualquer auxiliar não relacionado muda. Bibliotecas funcionais finas isolam controle de mudanças ao custo de uma matriz de dependências maior — geralmente o melhor trade-off.
- **Biblioteca Compartilhada vs. Serviço Compartilhado** Bibliotecas compartilhadas dão segurança em compilação, latência/SPOF zero e versionamento limpo, mas falham em stacks poliglotas e exigem redeploy dos consumidores. Serviços compartilhados brilham em cenários poliglotas e de alta mudança, mas introduzem risco de falha em runtime, latência, escala acoplada e versionamento complexo de endpoints.

### Comparação dos Padrões de Reuso Distribuído (Capítulo 8)

| Padrão de Reuso | Melhor Uso | Principais Vantagens | Principais Desvantagens |
| --- | --- | --- | --- |
| Replicação de Código | Marcadores/anotações imutáveis mínimos; utilitários estáticos pontuais | Preserva contexto delimitado; acoplamento zero | Difícil propagar correções de bugs; inconsistência; sem versionamento |
| Biblioteca Compartilhada | Stack homogênea, código de domínio/auxiliar com volatilidade baixa/média | Segurança em compilação, semver limpo, latência/SPOF zero em runtime | Duplicação em poliglota; matriz de dependências e esforço de depreciação |
| Serviço Compartilhado | Stack poliglota e/ou lógica de alta volatilidade via composição | Sem duplicação poliglota; isola mudanças frequentes sem redeploy dos chamadores | Risco de quebra em runtime; latência de rede/segurança; escala acoplada e SPOF |
| Sidecar e Service Mesh | Preocupações operacionais ortogonais (logging, auth, métricas, discovery) | Governança consistente de infra entre serviços; desacoplado do domínio | Exige manter por plataforma; risco de inchaço se abusado com domínio |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Biblioteca-Deus 'SharedStuff.jar': Jogar todos os utilitários, DTOs e helpers de domínio em uma biblioteca grossa, fazendo qualquer mudança menor exigir redeploy de toda a frota.
- Fixar Versões LATEST de Dependências: Causar quebras surpresa durante hotfixes urgentes de produção.
- Serviço-Deus Corporativo Centralizado: Forçar todas as divisões a usar um único CustomerService que fica inchado e frágil.
- Armadilha de LLM — Extrair DTOs ou Regras de Domínio para Pacotes Comuns/Sidecars: Agentes de IA frequentemente 'eliminam duplicação' entre microsserviços criando um pacote shared-models importado por todos, acoplando contextos delimitados em um monólito distribuído.

### Conexões no Quadro Geral

- **pragmatic-programmer** (DRY Principle Nuance (Knowledge vs. Code Duplication)): Esclarece a regra DRY do Pragmatic Programmer em sistemas distribuídos: DRY ingênuo de código entre contextos delimitados cria acoplamento destrutivo; a taxa de mudança governa quando o reuso compensa.
- **fundamentos-arq** (Service Mesh, Sidecars & Microservices Operational Patterns): Expande a topologia de sidecars do FSA2 enquadrando-a como padrão de reuso ortogonal ao lado de replicação, bibliotecas e serviços compartilhados.

---

## Cap. 9: Propriedade de Dados e Transações Distribuídas

- **Livro:** Arquitetura de Software: As Partes Difíceis (SAHP)
- **Parte:** II · Juntando as Coisas Novamente
- **Páginas:** pp. 249–282 (PDF pp. 267–300)
- **Foco:** Propriedade de Dados e Consistência Eventual
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts#data-ownership-distributed-transactions

> **Ideia central:** O serviço que escreve em uma tabela é o seu proprietário — trivial na Propriedade Única, resolvido por um escritor dedicado na Propriedade Comum e tratado por quatro técnicas com trade-offs (Divisão de Tabela, Domínio de Dados, Delegado ou Consolidação de Serviços) na Propriedade Conjunta. Como escritas distribuídas trocam ACID por BASE (Disponibilidade Básica, Estado Suave, Consistência Eventual), arquitetos escolhem entre Sincronização em Segundo Plano, Orquestração Baseada em Requisição e Padrão Baseado em Eventos.

### Mapa de Seções

- **9.1 · Cenários de Propriedade de Dados: Única, Comum e Conjunta:** A responsabilidade de escrita define a propriedade da tabela. Resolva Propriedade Única primeiro (apenas 1 serviço escreve, ex.: Wishlist Service -> tabela Wishlist). Para Propriedade Comum (maioria/todos escrevem, ex.: tabela Audit), evite banco compartilhado e designe um serviço dedicado (Audit Service) alimentado por filas assíncronas persistentes fire-and-forget (ou REST/gRPC síncrono se precisar de ID de retorno). Para Propriedade Conjunta (alguns serviços do mesmo domínio escrevem na mesma tabela, ex.: Catalog e Inventory em Product), escolha entre quatro técnicas: Divisão de Tabela (separar colunas em Product + Inventory; aciona trade-off CAP de consistência vs. disponibilidade), Domínio de Dados (schema compartilhado entre ambos; contexto mais amplo), Delegado (1 dono por prioridade de domínio ou operacional recebe escritas dos pares — prioridade de domínio geralmente vence) ou Consolidação de Serviços (fundir os dois serviços em um).
  - Sempre resolva tabelas de Propriedade Única primeiro para simplificar os casos restantes de Propriedade Comum e Conjunta.
  - Para Propriedade Comum (Audit), use um serviço proprietário dedicado atrás de uma fila persistente para garantir entrega sem bloquear chamadores.
  - No padrão Delegado, prefira Prioridade de Domínio Primário em vez de Prioridade Operacional e resolva velocidade com cache em vez de deslocar a responsabilidade de CRUD.
- **9.2 · ACID vs. BASE e Transações Distribuídas:** Dentro de um único serviço e banco ACID, Atomicidade, Consistência, Isolamento e Durabilidade valem. Entre serviços implantados separadamente (ex.: Customer Profile + Support Contract + Billing Payment), todas as quatro propriedades ACID quebram: commits são locais por serviço (sem Atomicidade global), falhas dessincronizam tabelas (sem Consistência), escritas intermediárias ficam imediatamente visíveis (sem Isolamento) e um commit local não torna toda a operação permanente (sem Durabilidade global). Transações distribuídas seguem BASE: Disponibilidade Básica, Estado Suave (estado intermediário em progresso ou desconhecido) e Consistência Eventual.
  - ACID e BASE são opostos químicos e arquiteturais; não dá para fingir que chamadas entre múltiplos serviços são ACID.
  - Estado suave significa que outros serviços podem observar workflows de negócio parcialmente concluídos em voo.
  - Tratamento de erros e tempo de convergência de consistência definem o verdadeiro trade-off dos padrões BASE.
- **9.3 · Três Padrões de Consistência Eventual (Estudo de Caso de Cancelamento):** Usando o Cliente 123 cancelando assinatura entre Customer Profile, Support Contract e Billing Payment, o capítulo compara três padrões: (1) Sincronização em Segundo Plano — um job batch/periódico externo reconcilia deltas nos bancos (resposta rápida ao usuário e serviços desacoplados, mas quebra contextos delimitados escrevendo direto em todos os bancos e duplicando regras como retenção de 3 meses; indicado apenas para sistemas legados heterogêneos fechados); (2) Orquestração Baseada em Requisição — um orquestrador dedicado (preferível a sobrecarregar um serviço de domínio) sincroniza todos enquanto o usuário espera (consistência oportuna, mas resposta mais lenta e transações compensatórias frágeis que podem falhar); (3) Baseado em Eventos — Customer Profile confirma, responde em 1s e publica '123 Deleted' em um tópico/stream pub/sub assíncrono com assinantes duráveis e Dead Letter Queues (DLQs) para falhas (resposta rápida, convergência curta e serviços desacoplados, embora o reparo de erros continue complexo).
  - Nunca use Sincronização em Segundo Plano entre microsserviços com contextos delimitados estritos — ela duplica regras de negócio e viola propriedade de tabelas.
  - Consistência eventual Baseada em Eventos com assinantes duráveis (ou retenção no Kafka) + DLQ é o padrão moderno principal para responsividade desacoplada.
  - Quando transações compensatórias falham em fluxos Orquestrados Baseados em Requisição, intervenção humana costuma ser necessária.
- **9.4 · Sysops Squad Saga: Resolvendo Propriedade Conjunta da Tabela Survey via Delegação:** Tanto o Ticket Completion Service (grava timestamp de conclusão e especialista) quanto o Survey Service (grava envio e respostas) escrevem na tabela Survey. Dividir a tabela não serve à estrutura, e um Domínio de Dados compartilhado viola a regra de 'sem conexões a múltiplos schemas' (Ticket Completion já conecta ao banco de Ticketing). Addison encontra uma solução limpa com Delegado: Ticket Completion JÁ envia um evento de notificação para iniciar a pesquisa, então basta incluir timestamp e especialista no payload desse evento, dando ao Survey Service propriedade única da tabela Survey.
  - Pegar carona em um evento de workflow que já precisa existir torna a técnica do Delegado praticamente gratuita.
  - Resistir à tentação de juntar tabelas de Survey no schema de Ticketing impede regredir para um banco monolítico.

### Fundamentação Teórica

A propriedade de dados é a peça central dos contextos delimitados em sistemas distribuídos. A regra aparentemente simples — 'quem escreve é dono da tabela' — divide-se em três níveis crescentes de dificuldade: Propriedade Única (1 escritor -> contexto delimitado direto), Propriedade Comum (muitos/todos escrevem -> serviço proprietário dedicado atrás de fila persistente) e Propriedade Conjunta (alguns pares do mesmo domínio escrevem na mesma tabela). Cada resolução de Propriedade Conjunta (Divisão de Tabela, Domínio de Dados, Delegado, Consolidação de Serviços) troca pureza de contexto delimitado e controle de mudanças por latência entre serviços, complexidade de sincronização CAP e granularidade de deploy.

Quando escritas cruzam múltiplos bancos de serviços, transações ACID relacionais evaporam completamente. Cada serviço faz commit localmente, expondo Estado Suave intermediário sem atomicidade, isolamento ou durabilidade globais. Arquiteturas distribuídas adotam transações BASE e escolhem um mecanismo de Consistência Eventual alinhado à tolerância de negócio para defasagem, tempo de espera do usuário e recuperação de falhas.

Entre os três padrões de consistência eventual, Sincronização em Segundo Plano é um antipadrão em microsserviços por acessar múltiplos bancos e duplicar regras de domínio, restando Orquestração Baseada em Requisição (quando o usuário precisa esperar convergência síncrona com compensação) e Baseado em Eventos pub/sub (quando resposta rápida, entrega durável e desacoplamento dominam, apoiados por processadores de DLQ e escalação humana para mensagens venenosas).

### Princípios e Regras

- **Escritores São Donos das Tabelas; Elimine Escritas Diretas Multi-Serviço:** Resolva Propriedade Única primeiro, roteie Propriedade Comum por um serviço escritor dedicado e escolha explicitamente Divisão de Tabela, Domínio de Dados, Delegado ou Consolidação para cada tabela de Propriedade Conjunta. *(Tabelas multi-escritor sem resolução destroem o controle de mudanças de esquema e corrompem a governança de propriedade de dados.)*
- **Proteja Contextos Delimitados na Consistência Eventual:** Use pub/sub Baseado em Eventos durável (com recuperação via DLQ) ou Orquestradores dedicados para consistência entre serviços; nunca deixe jobs de sincronização em segundo plano escreverem direto em bancos de microsserviços. *(Sincronização direta de banco em segundo plano acopla todos os esquemas e duplica regras de domínio como retenção de exclusão lógica fora do serviço dono.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 9-20 (p. 296) — Padrão de Consistência Eventual Baseado em Eventos (Fluxo de Cancelamento)

- **O que mostra:** Às 11:23:00, Customer Profile recebe 'Unsubscribe me', remove o cliente 123 do seu banco Profile, retorna 'Done' às 11:23:01 e simultaneamente publica '123 Deleted' em um tópico/stream assíncrono; Support Contract e Billing Payment (como assinantes duráveis) consomem o evento independentemente e atualizam seus próprios bancos (PDF p. 296).
- **Insight central:** Entrega resposta rápida ao usuário, convergência curta de consistência e propriedade estrita de contexto delimitado ao mesmo tempo — deslocando o trade-off central para assinaturas duráveis e recuperação de falhas via DLQ.

```text
Client --(11:23:00 Unsubscribe)--> [ Customer Profile ] --(11:23:01 Done)--> Client
                                        |          |
                                        v          +---(11:23:01 publish)--> (( Topic: 123 Deleted ))
                                   [Profile DB]                                  /              \
                                                                     (durable sub)              (durable sub)
                                                                         v                          v
                                                                [Support Contract]         [Billing Payment]
                                                                         |                          |
                                                                         v                          v
                                                                   [Contract DB]              [Billing DB]
                                                                     (On failure -> Dead Letter Queue / DLQ)
```

### Exemplos Práticos e Casos de Uso

#### DDL de Divisão de Tabela e Payload de Evento Delegado para Propriedade Conjunta

- **Cenário:** Dois casos reais de propriedade conjunta: (1) Catalog e Inventory escrevem na tabela Product; (2) Ticket Completion e Survey escrevem na tabela Survey na Sysops Squad.
- **Implementação:** Para Product, divida inv_cnt para uma tabela Inventory de propriedade do Inventory Service (Exemplo 9-1) e sincronize eventos de criação/remoção. Para Survey, aplique o padrão Delegado enriquecendo o evento TicketCompleted já existente com completed_at e expert_id para que o Survey Service seja o único escritor.

```text
-- Joint Ownership Option A: Table Split DDL (Example 9-1)
CREATE TABLE Inventory (product_id VARCHAR(10) PRIMARY KEY, inv_cnt INT);
INSERT INTO Inventory (product_id, inv_cnt) SELECT product_id, inv_cnt FROM Product;
ALTER TABLE Product DROP COLUMN inv_cnt;
-- Now Catalog owns Product; Inventory owns Inventory (+ sync on create/delete).

// Joint Ownership Option B: Delegate via Existing Event (Sysops Squad Fig 9-21)
// Ticket Completion Service -> publishes durable event -> Survey Service (sole writer)
{
  "eventType": "TicketCompleted",
  "ticketId": "T-9042",
  "customerId": "C-123",
  "expertId": "E-42",
  "completedAt": "2021-12-10T14:22:00Z"
}
```

- **Resultado:** Ambos os casos atingem propriedade única limpa de tabela sem violar contextos delimitados nem regredir os schemas de volta para um banco monolítico.

### Como Aplicar

1. Construa uma matriz de propriedade de escrita mapeando cada serviço a cada tabela que ele modifica.
2. Atribua todas as tabelas de Propriedade Única diretamente ao seu único serviço escritor.
3. Para tabelas de Propriedade Comum (ex.: Audit), introduza um serviço proprietário dedicado atrás de uma fila assíncrona persistente.
4. Para cada tabela de Propriedade Conjunta, avalie Divisão de Tabela, Domínio de Dados, Delegado (preferindo prioridade de domínio primário) e Consolidação de Serviços frente a restrições CAP e de latência.
5. Para escritas de negócio entre serviços, escolha pub/sub Baseado em Eventos (assinantes duráveis + DLQ) ou Orquestrador dedicado — modelando explicitamente estado suave e reparo de falhas.

- **Onde usar:** Imediatamente após decompor bancos operacionais (Capítulo 6) e definir fronteiras de serviço (Capítulo 7) para estabelecer soberania de escrita e workflows transacionais BASE.
- **Quando evitar:** Não divida serviços em consistência eventual BASE se regras regulatórias ou de negócio exigem estritamente isolamento ACID e zero estado suave (consolide os serviços em vez disso).
- **Verificação:** Toda tabela tem um proprietário explícito em ADR, zero jobs batch externos alteram diretamente tabelas de microsserviços e todo workflow orientado a eventos possui assinaturas duráveis e monitoramento/replay de DLQ.

### Trade-Offs e Decisões de Engenharia

- **Consistência Eventual Orquestrada Baseada em Requisição vs. Baseada em Eventos** A Orquestração Baseada em Requisição garante que todos os bancos concluam antes de responder ao usuário (consistência acima de responsividade), mas adiciona saltos de rede e rollbacks compensatórios frágeis. O padrão Baseado em Eventos responde imediatamente com alto desacoplamento e convergência paralela, mas expõe breve estado suave e exige remediação de erros via DLQ.
- **Propriedade Conjunta: Divisão de Tabela vs. Domínio de Dados vs. Delegado vs. Consolidação** Divisão de Tabela e Delegado preservam contextos delimitados estritos ao custo de sincronização/acoplamento entre serviços e perda de ACID; Domínio de Dados e Consolidação preservam velocidade e consistência ao custo de maior raio de impacto de schema ou granularidade mais grossa de deploy/escala.

### Padrões de Consistência Eventual e Técnicas de Propriedade Conjunta (Capítulo 9)

| Categoria e Padrão | Responsividade / Consistência | Integridade do Contexto Delimitado | Principal Risco / Trade-Off |
| --- | --- | --- | --- |
| Prop. Conjunta: Divisão de Tabela | Leituras locais rápidas; sync/async ao criar/excluir | Alta (dono único por tabela dividida) | Sem ACID entre tabelas; CAP disponibilidade vs. consistência |
| Prop. Conjunta: Domínio de Dados | SQL rápido; consistência forte | Ampla (schema compartilhado entre serviços) | Coordenação de mudanças de schema e governança de escrita |
| Prop. Conjunta: Delegado | Escritas remotas mais lentas ao não-dono; eventual ou síncrona | Alta (dono único abstrai schema) | Acoplamento de serviços, menor tolerância a falhas e sem ACID |
| Prop. Conjunta: Consolidação | Mais rápida; ACID completo preservado | Alta (serviço único fundido) | Escala mais grossa, maior escopo de teste e risco de deploy |
| Cons. Eventual: Sync em Segundo Plano | Resposta rápida; convergência mais lenta (horas/noturna) | Quebrada (batch externo escreve em todos os bancos) | Acopla todos os schemas e duplica regras (evitar em microsserviços) |
| Cons. Eventual: Orquestrada na Requisição | Resposta mais lenta; convergência imediata | Preservada (via chamadas de serviço) | Rollbacks compensatórios complexos que podem falhar no meio |
| Cons. Eventual: Baseada em Eventos | Resposta rápida; convergência paralela rápida | Preservada (assinantes duráveis pub/sub) | Estado suave visível brevemente; exige estratégia de DLQ e replay |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Sync de Banco em Segundo Plano Entre Microsserviços: Usar jobs ETL/batch noturnos para reconciliar tabelas operacionais de microsserviços, quebrando todos os contextos delimitados e duplicando regras de exclusão lógica.
- Assinantes Pub/Sub Não Duráveis: Usar tópicos efêmeros sem assinaturas duráveis ou retenção, perdendo eventos de consistência silenciosamente quando um assinante reinicia.
- Ignorar Falhas em Transações Compensatórias: Assumir que chamadas de rollback sempre funcionam sem projetar DLQs ou fluxos de reparo manual.
- Armadilha de LLM — Escrever Direto na Tabela de Outro Serviço para 'Corrigir Bug': Agentes de IA em monorepos frequentemente importam o modelo/repositório ORM de outro serviço e executam UPDATE/DELETE direto em vez de publicar evento ou delegar via API, criando propriedade conjunta sem governança.

### Conexões no Quadro Geral

- **fundamentos-arq** (Event-Driven Architecture & Broker Messaging Reliability): Constrói sobre os padrões de confiabilidade de EDA do FSA2 (filas persistentes, assinantes duráveis, dead letter queues) para resolver consistência eventual BASE operacional.
- **pragmatic-programmer** (Design by Contract & Crash-Safe Concurrency): Impor propriedade clara de escritor único elimina condições de corrida ocultas de estado compartilhado entre atores distribuídos.

---

## Cap. 10: Acesso Distribuído a Dados

- **Livro:** Arquitetura de Software: As Partes Difíceis (SAHP)
- **Parte:** II · Juntando as Coisas Novamente
- **Páginas:** pp. 283–298 (PDF pp. 301–316)
- **Foco:** Quatro Padrões de Leitura Distribuída
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts#distributed-data-access

> **Ideia central:** Quando um serviço precisa de acesso somente leitura a dados pertencentes a outro contexto delimitado, joins SQL desaparecem; arquitetos escolhem entre quatro padrões — Comunicação Entre Serviços, Replicação de Coluna de Esquema, Cache Replicado e Domínio de Dados — equilibrando latência, tolerância a falhas, volume de dados, taxa de atualização e integridade do contexto delimitado.

### Mapa de Seções

- **10.1 · Padrão de Comunicação Entre Serviços:** A abordagem mais simples e comum: o leitor (Wishlist Service) faz uma chamada remota síncrona ao dono (Catalog Service) para buscar os campos necessários (item_desc). Não há limites de volume de dados e a propriedade segue intacta, mas cada leitura paga latência tripla — rede (30–300ms) + segurança/autorização (20–400ms) + consulta extra ao banco (10–50ms), até ~1s — além de forte acoplamento em runtime: se Catalog cai, Wishlist para, e Catalog precisa escalar junto com Wishlist.
  - Leituras remotas empilham latência de rede + segurança + dados, facilmente chegando a 1 segundo por salto.
  - Cria acoplamento síncrono de disponibilidade e escalabilidade ao serviço proprietário.
  - Simples e sem limite de volume, sendo aceitável apenas quando baixa frequência de leitura ou folga de latência permitem.
- **10.2 · Padrão de Replicação de Coluna de Esquema:** Replicar colunas específicas somente leitura (ex.: item_desc) na tabela do consumidor (Wishlist), sincronizadas assincronamente via filas, tópicos ou streams de eventos sempre que o dono as atualizar. Leituras viram queries SQL locais instantâneas sem dependência em runtime, com alta tolerância a falhas e escala independente — ao custo de defasagem de consistência eventual, infraestrutura de sincronização e risco de governança (consumidores podem alterar acidentalmente colunas replicadas).
  - Elimina latência em runtime, acoplamento de escala e dependências de tolerância a falhas no serviço dono.
  - Melhor reservado para relatórios, agregação de dados ou leituras de alto volume/disponibilidade que não cabem em cache.
  - Exige governança rigorosa para que consumidores nunca tratem colunas replicadas como fonte de verdade gravável.
- **10.3 · Padrão de Cache Replicado (vs. In-Memory Único e Cache Distribuído):** Compara três modelos de cache: In-Memory Único (não sincronizado entre serviços), Cache Distribuído (servidor externo — mantém salto de rede, transfere o SPOF para o servidor de cache e permite que qualquer serviço altere chaves compartilhadas) e Cache Replicado In-Memory (Hazelcast, Apache Ignite, Oracle Coherence), onde o dono mantém cache leitura-escrita e consumidores mantêm réplicas somente leitura em memória sincronizadas. Entrega leituras em nanossegundos, tolerância a falhas (consumidor segue rodando se o dono cair após o boot), escala independente e propriedade preservada. Quatro trade-offs-chave: (1) dependência de inicialização (dono precisa estar no ar ao subir a primeira instância consumidora); (2) teto de volume (~500 MB x N instâncias multiplica RAM); (3) apenas taxa de atualização baixa a moderada (não estoques voláteis); (4) configuração complexa de descoberta TCP/IP em redes dinâmicas de nuvem/contêineres.
  - Sempre calcule a RAM total do cluster: tamanho do cache x número máximo de instâncias do dono + todos os consumidores.
  - A dependência de inicialização afeta apenas a primeira instância consumidora; réplicas seguintes sincronizam de pares mesmo se o dono estiver fora.
  - Caches distribuídos externos NÃO resolvem tolerância a falhas nem latência de rede como caches replicados em memória.
- **10.4 · Padrão de Domínio de Dados e ADR do Expert Profile na Sysops Squad:** Quando chamadas entre serviços são lentas/frágeis demais, replicação de colunas é inconsistente demais e o volume excede a RAM de cache replicado, o padrão Domínio de Dados reúne ambas as tabelas em um schema compartilhado (contexto mais amplo) — restaurando joins SQL rápidos, consistência e FKs ao custo de coordenação de mudanças de schema, governança de propriedade e maior exposição de segurança. No Sysops Squad, Ticket Assignment precisa ler constantemente Expert Profile (propriedade de User Management). Como são domínios distintos (descartando Domínio de Dados e consolidação) e os dados são minúsculos e quase estáticos (900 especialistas x 1,3 KB = ~1,2 MB em no máx. 2+4 instâncias), Addison escolhe Cache Replicado — registrando a dependência de startup e o custo de licença em um ADR.
  - No acesso por Domínio de Dados, o próprio schema da tabela vira o contrato — aumentando o raio de impacto de mudanças.
  - Cache Replicado brilha para dados de referência pequenos e relativamente estáticos (como 1,2 MB de perfis de especialistas) lidos em alta frequência.

### Fundamentação Teórica

Decompor um banco em contextos delimitados por serviço resolve a soberania de escrita (Capítulo 9), mas expõe um desafio igualmente agudo na leitura: serviços rotineiramente precisam de atributos pertencentes a outros domínios. Acessar diretamente o banco de um par viola contextos delimitados; fazer uma chamada REST/gRPC síncrona a cada leitura (Comunicação Entre Serviços) empilha latência de rede, segurança e consulta enquanto amarra disponibilidade e escala entre serviços.

Três alternativas não-RPC quebram esse acoplamento em runtime trocando restrições distintas. Replicação de Coluna de Esquema copia colunas somente leitura assincronamente para o banco do consumidor, eliminando dependências em runtime e limites de volume ao custo de defasagem de consistência eventual e governança de colunas duplicadas. Cache Replicado In-Memory mantém réplicas somente leitura sincronizadas na RAM de cada consumidor — atingindo leituras em nanossegundos, alta tolerância a falhas e propriedade preservada — mas só funciona quando o volume é modesto (<~500 MB por instância), a taxa de atualização é baixa/moderada e a ordem inicial de startup é gerenciada.

Por fim, quando nem latência remota, nem consistência eventual, nem tetos de memória são toleráveis, o padrão Domínio de Dados amplia pragmaticamente o contexto delimitado para compartilhar um schema entre serviços colaboradores. Cada padrão de leitura distribuída ocupa, assim, uma fronteira explícita de trade-offs entre latência, disponibilidade, consistência, memória/volume e acoplamento de mudanças de esquema.

### Princípios e Regras

- **Quantifique Volume, Taxa de Atualização e Latência Antes de Escolher o Padrão de Leitura:** Calcule exatamente bytes do dataset x máximo de instâncias, frequência de escrita e SLA de disponibilidade antes de escolher entre Comunicação Entre Serviços, Replicação de Coluna, Cache Replicado ou Domínio de Dados. *(Padrões que brilham com 1,2 MB de dados estáticos (Cache Replicado) causam OOM catastrófico com 2 GB ou degradam sob escritas frequentes de estoque.)*
- **Imponha Disciplina Somente Leitura em Réplicas de Terceiros:** Seja usando Replicação de Coluna ou Cache Replicado, apenas o serviço proprietário pode alterar os dados de origem; réplicas devem ser estritamente somente leitura. *(Permitir que consumidores alterem réplicas locais ou caches compartilhados bifurca silenciosamente a fonte de verdade e corrompe a consistência.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 10-7 (p. 309) — Padrão de Acesso a Dados por Cache Replicado

- **O que mostra:** Mostra o Catalog Service (proprietário) escrevendo em seu banco Product e em seu cache in-memory Leitura/Escrita (PDF p. 309); a malha de cache sincroniza atualizações assincronamente direto para o cache in-memory Somente Leitura do Wishlist Service, eliminando chamadas remotas e preservando o contexto delimitado de Catalog.
- **Insight central:** Move os dados fisicamente para a memória do processo leitor enquanto mantém a propriedade de escrita estritamente no serviço dono — entregando latência em nanossegundos e sobrevivência a quedas do dono.

```text
+--- Wishlist Bounded Context ---+        +--- Catalog Bounded Context ----+
|  [ Wishlist Service ]          |        |  [ Catalog Service ] (Owner)   |
|    |            |              |        |    |               |           |
|    v            v              |        |    v               v           |
| [Wishlist]  [(RO In-Memory)]<--+--async-+--[(RW In-Memory)] [Product DB] |
| [  Table ]  [(   Cache    )]   |  sync  |  [(   Cache    )]              |
+--------------------------------+        +--------------------------------+
  Reads: ~nanoseconds (local RAM)           Writes: Owner-only (R/W)
  Fault tolerance: Survives Catalog crash once initial cache is hydrated
```

### Exemplos Práticos e Casos de Uso

#### Dimensionando Cache Replicado para Dados de Expert Profile na Sysops Squad

- **Cenário:** O Ticket Assignment Service consulta habilidades, zonas e escalas de especialistas continuamente durante o roteamento, mas User Management é dono da tabela Expert Profile em outro domínio.
- **Implementação:** Calcule o footprint exato: 900 especialistas x 1,3 KB = ~1,2 MB total; máx. 2 instâncias de User Management + 4 de Ticket Assignment = 7,2 MB de RAM no cluster. Dados são quase estáticos (GPS ao vivo vem de outro feed). Implante cache replicado (Hazelcast/Ignite/Coherence) com User Management como único escritor e health check de startup garantindo >=1 instância de User Management subindo primeiro.

```text
REPLICATED CACHE SIZING & READINESS CHECK (Sysops Squad Ch. 10)
  Dataset:        900 experts x 1.3 KB  = ~1.2 MB per instance (<< 500 MB limit)
  Update rate:    Low (skills/zones/schedules rarely change)
  Max instances:  2 (UserMgmt RW) + 4 (TicketAssign RO) = 6 -> 7.2 MB total RAM

  Startup Gate (TicketAssignmentService):
    1. Wait for replicated cache cluster hydration (requires >=1 UserMgmt OR peer TicketAssign).
    2. Once hydrated, TicketAssignment operates at 100% speed even if UserMgmt crashes.
    3. Enforce RO cache policy on TicketAssignment via client config/ACL.
```

- **Resultado:** Elimina centenas de chamadas remotas por minuto para User Management, protege Ticket Assignment contra quedas de User Management e mantém os bancos dos domínios separados.

### Como Aplicar

1. Confirme se latência de leitura, isolamento de disponibilidade e escala independente impedem Comunicação Entre Serviços síncrona.
2. Meça exatamente o tamanho do dataset lido (bytes x máximo de instâncias) e a taxa de mutação.
3. Se o dataset for modesto (<~500 MB/instância) e pouco volátil, avalie Cache Replicado (verificando descoberta em nuvem, ordem de startup e licenciamento).
4. Se o dataset for grande ou voltado a relatórios e consistência eventual for aceitável, use Replicação de Coluna via eventos assíncronos com governança somente leitura.
5. Se consistência estrita, grande volume e baixa latência forem todos obrigatórios dentro do mesmo domínio, amplie o contexto delimitado com o padrão Domínio de Dados.

- **Onde usar:** Qualquer microsserviço ou serviço de domínio que precise de dados de enriquecimento somente leitura pertencentes a outro contexto delimitado.
- **Quando evitar:** Evite Cache Replicado para datasets >500 MB ou contadores altamente voláteis (como estoque em tempo real); evite Domínio de Dados entre domínios de negócio sem relação.
- **Verificação:** A latência p99 de leitura atende ao SLA, queda simulada do serviço dono não derruba o leitor (se tolerância a falhas foi exigida) e memória/lag de sincronização permanecem dentro dos limites do ADR.

### Trade-Offs e Decisões de Engenharia

- **Cache Replicado In-Memory vs. Cache Distribuído Externo (ex.: Redis)** Caches replicados in-memory entregam leituras locais em nanossegundos, sobrevivem a quedas do dono e impõem escrita exclusiva do dono, mas consomem RAM por instância e complicam descoberta em contêineres. Caches distribuídos externos lidam melhor com datasets grandes, mas mantêm saltos de rede, introduzem SPOF no servidor de cache e arriscam escritas cruzadas sem autorização.
- **Replicação de Coluna de Esquema vs. Padrão de Domínio de Dados** Replicação de Coluna preserva bancos/quanta separados e segurança estrita de acesso, mas adiciona lag de sincronização assíncrona e governança de colunas duplicadas. Domínio de Dados elimina lag de replicação e habilita joins SQL/FKs, mas amplia o impacto de mudanças de schema e expõe todas as tabelas do schema.

### Comparação dos Quatro Padrões de Acesso Distribuído a Dados (Capítulo 10)

| Padrão de Acesso a Dados | Performance de Leitura e Tolerância a Falhas | Consistência e Volume de Dados | Principal Trade-Off / Limitação |
| --- | --- | --- | --- |
| Comunicação Entre Serviços | Baixa (até ~1s latência rede+segurança+banco; baixa tolerância a falhas) | Forte (leitura ao vivo do dono); volume ilimitado | Forte acoplamento em runtime; dono precisa escalar com leitor |
| Replicação de Coluna de Esquema | Alta (query SQL local; zero dependência de serviço em runtime) | Consistência eventual; lida bem com grandes volumes | Exige pipeline de sync assíncrono; risco de consumidor alterar dado replicado |
| Cache Replicado | Máxima (~nanossegundos RAM local; alta tolerância após boot) | Alta (sync quase em tempo real); volume modesto (<~500 MB) e baixa mudança | Dependência inicial de startup no dono; RAM x instâncias; config em nuvem |
| Domínio de Dados | Alta (joins SQL diretos; zero dependência de serviço) | Máxima (ACID/FKs preservados); volume ilimitado | Contexto mais amplo; mudanças de schema afetam vários serviços; exposição maior |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Loops Síncronos N+1 de Enriquecimento: Chamar um serviço dono dentro de um loop para cada item de wishlist/chamado, multiplicando saltos de 300ms em travamentos de vários segundos.
- Confundir Cache Distribuído (Redis) com Cache Replicado: Assumir que um cache externo elimina latência de rede e SPOF quando apenas os desloca de lugar.
- Replicar Tabelas Enormes/Voláteis em Memória às Cegas: Colocar tabelas de gigabytes ou estoque de alta mutação em caches replicados, gerando quedas OOM e leituras obsoletas.
- Armadilha de LLM — Usar Chamadas REST Síncronas por Padrão em Leituras Entre Domínios: Assistentes de IA rotineiramente inserem `await fetch(userServiceUrl + '/expert/' + id)` dentro de loops críticos de atribuição sem medir empilhamento de latência, tolerância a falhas ou considerar cache replicado.

### Conexões no Quadro Geral

- **ai-engineering** (Context Enrichment, Caching & Latency Budgets): Sistemas de IA recuperando metadados operacionais junto a chamadas de RAG/agentes enfrentam os mesmos trade-offs de latência vs. frescor entre RPCs ao vivo, réplicas de leitura e caches em memória.
- **fundamentos-arq** (Space-Based Architecture & In-Memory Data Grids): O padrão de Cache Replicado aproveita diretamente a mecânica de data grids em memória (Hazelcast, Ignite, Coherence) apresentada na Arquitetura Baseada em Espaço do FSA2.

---

## Cap. 11: Gerenciando Workflows Distribuídos

- **Livro:** Arquitetura de Software: As Partes Difíceis (SAHP)
- **Parte:** II · Juntando as Coisas Novamente
- **Páginas:** pp. 299–322 (PDF pp. 317–340)
- **Foco:** Orquestração vs. Coreografia
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts#managing-distributed-workflows

> **Ideia central:** Nunca declare 'sempre use coreografia' — todo workflow carrega acoplamento semântico inerente que a implementação pode piorar, mas nunca eliminar. A orquestração centraliza controle de fluxo, estado, tratamento de erros e recuperabilidade (ao custo de responsividade, escalabilidade e acoplamento), enquanto a coreografia maximiza paralelismo, escalabilidade e desacoplamento (ao custo de links distribuídos de erro e gestão de estado).

### Mapa de Seções

- **11.1 · Estilo de Comunicação por Orquestração (Mediador por Workflow):** A orquestração introduz um mediador dedicado por workflow (NUNCA um ESB global acoplando todos os workflows) para conduzir serviços de domínio como um maestro. No exemplo de compra de eletrônicos (Order Placement -> Payment -> Fulfillment assíncrono -> Email assíncrono), cenários de erro como pagamento rejeitado ou item em falta são tratados de forma limpa no orquestrador sem criar novos links ponto a ponto. A orquestração destaca-se em controle centralizado, tratamento de erros, recuperabilidade (retentativas) e estado consultável, trocando responsividade, tolerância a falhas (potencial SPOF), escalabilidade e maior acoplamento.
  - Em microsserviços, construa um orquestrador focado por workflow — nunca um ESB corporativo centralizado.
  - Mesmo caminhos complexos de erro (falha de pagamento, estorno por falta de estoque) não exigem novos links de comunicação na orquestração.
  - A orquestração brilha conforme ramificações, compensações e condições de erro do workflow crescem.
- **11.2 · Coreografia, Acoplamento Semântico e Gestão de Estado em Workflows:** A coreografia remove o maestro central para que serviços colaborem ponto a ponto via eventos/comandos. Caminhos felizes parecem mais simples e escalam com alta responsividade e tolerância a falhas, mas cada cenário de erro (pagamento recusado, falta de estoque) adiciona novos links entre serviços e espalha lógica de workflow. Como 'um arquiteto nunca reduz o acoplamento semântico pela implementação, apenas pode piorá-lo' (ilustrado por Catalog Checkout espalhado em camadas técnicas vs. alinhado por domínio), o estado precisa morar em algum lugar. A coreografia oferece três padrões de gestão de estado: Front Controller (primeiro serviço guarda estado -> pseudo-orquestrador com conversa extra), Coreografia Sem Estado (reconstruir estado sob demanda consultando todos os serviços -> alto custo de rede) e Acoplamento por Carimbo/Stamp Coupling (carregar estado no payload das mensagens -> contratos maiores, sem consulta de status em tempo real).
  - Nunca julgue coreografia apenas pelo diagrama limpo do caminho feliz — sempre desenhe os piores caminhos de erro.
  - Escolhas de implementação nunca reduzem o acoplamento semântico inerente do domínio; podem apenas evitar amplificá-lo.
  - O ponto ideal da coreografia são workflows de alta escala e responsividade com tratamento de erros simples ou raro.
- **11.3 · Sysops Squad Saga: Trade-Off e ADR do Workflow Principal de Chamados:** Addison e Austen modelam o workflow principal de chamados da Sysops Squad (Ticket Management -> Ticket Assignment -> Routing -> Notification -> Completion -> Survey) em coreografia (Fig 11-15) e orquestração (Fig 11-16). Avaliando necessidades reais com Logan: evitar chamados perdidos/mal roteados -> Orquestração; consultar status ao vivo -> Empate (ambos funcionam — não é jogo de soma zero!); cancelamentos complexos, queda de conexão móvel e reatribuições de especialistas -> Orquestração. Eles escolhem Orquestração e registram o potencial gargalo de escala do orquestrador em um ADR.
  - A pontuação de trade-offs não é soma zero — ambas as opções podem atender um critério (como consulta de status).
  - Quando mensagens perdidas, cancelamentos e reatribuições em voo dominam, a orquestração se paga imediatamente.

### Fundamentação Teórica

A coordenação é o terceiro pilar do acoplamento dinâmico de quanta ao lado de comunicação e consistência. Engenheiros influenciados por dogmas de microsserviços frequentemente tratam coreografia como universalmente superior por eliminar um coordenador central. Contudo, a máxima de Logan — 'Nunca use absolutos em arquitetura, exceto ao falar sobre absolutos' — aplica-se aqui com força: todo workflow de negócio possui acoplamento semântico fixo ditado pelo domínio. Conforme ramificações, cancelamentos, timeouts e compensações crescem, essa complexidade precisa morar em algum lugar — consolidada em um orquestrador específico do workflow ou espalhada por todos os serviços participantes.

Orquestração e coreografia são espelhos exatos de trade-offs. A orquestração usa um mediador dedicado por workflow (evitando estritamente ESBs globais monolíticos), entregando visibilidade centralizada, tratamento de erros, recuperabilidade com retentativas e consulta fácil de estado — ao custo de um ponto de coordenação que limita escalabilidade máxima, adiciona um salto e cria potencial dependência de disponibilidade. A coreografia remove o gargalo para maximizar responsividade, paralelismo, escalabilidade e desacoplamento, mas paga caro quando condições de erro forçam links adicionais ponto a ponto e exigem alternativas (Front Controller, Consultas Sem Estado ou Stamp Coupling) para rastrear estado transitório.

Portanto, a Figura 11-14 resume a lei central de decisão: conforme a complexidade do workflow sobe, a orquestração se torna proporcionalmente mais útil. Coreografia prospera em pipelines lineares de alta vazão com falhas raras ou triviais; orquestração domina workflows operacionais com estado e ricos em erros, como o ciclo de vida de chamados de clientes.

### Princípios e Regras

- **A Implementação Não Pode Reduzir o Acoplamento Semântico:** Modele a complexidade do workflow honestamente em todos os caminhos de erro e cancelamento antes de escolher entre orquestração e coreografia; nunca assuma que remover um orquestrador remove a complexidade do workflow. *(Eliminar um orquestrador em um workflow complexo apenas espalha estado, lógica de retentativa e links de erro por todos os serviços de domínio.)*
- **Use Um Orquestrador por Workflow, Nunca um ESB Global:** Restrinja cada orquestrador estritamente a um único workflow de negócio para que workflows permaneçam implantáveis e escaláveis independentemente. *(Um ESB global cria um enorme ponto de acoplamento estático que colapsa todo o sistema distribuído de volta para um único quantum arquitetural.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 11-2 (p. 319) — Topologia de Orquestração vs. Coreografia

- **O que mostra:** Comparação lado a lado (PDF p. 319): à esquerda, Orquestração mostra um hub/mediador central dirigindo serviços A–D ao redor com setas bidirecionais de controle; à direita, Coreografia mostra serviços pares trocando eventos diretamente entre si sem coordenador central.
- **Insight central:** A orquestração absorve complexidade de erros/estado em um coordenador ao custo de um hub; a coreografia elimina o hub ao custo do crescimento de uma malha de erros ponto a ponto.

```text
  ORCHESTRATION (Mediator per workflow)        CHOREOGRAPHY (Peer-to-peer)
              +--------+                                  [Svc A]
              |  Svc A |                                  /     \
              +---^----+                                 v       v
                  |                              [Svc B] --------> [Svc C]
   [Svc D] <--> [ORCH] <--> [Svc B]                  ^               |
                  |                                   \             v
              +---v----+                               +-------- [Svc D]
              |  Svc C |
              +--------+                        (Each error case adds new links!)
   Best: Complex errors, state, retries         Best: High scale, simple linear flows
```

### Exemplos Práticos e Casos de Uso

#### Modelando Caminhos de Falha Antes de Escolher Orquestração para Chamados Sysops

- **Cenário:** O workflow principal de chamados da Sysops Squad envolve Ticket Management, Ticket Assignment, Notification e Survey, com cancelamentos reais, queda de conectividade móvel e reatribuições de especialistas.
- **Implementação:** Diagrame AMBAS as topologias incluindo caminhos de cancelamento e reatribuição de especialista, pontue trade-offs não soma zero (Controle de Workflow: Orq; Consulta de Estado: Empate; Tratamento de Erro: Orq) e implante um Ticket Orchestrator dedicado (não um ESB global) respaldado por um ADR.

```text
SYSOPS TICKET ORCHESTRATOR WORKFLOW (vs. Choreographed Error Web)
  [Ticket Orchestrator] (Dedicated to ticket workflow only)
     |--1. sync---> [Ticket Management]  (create/persist ticket)
     |--2. async--> [Ticket Assignment]  (match & route to expert mobile)
     |              (if mobile offline/reject -> orchestrator triggers reassign!)
     |--3. async--> [Notification]       (SMS/email customer: expert en route)
     |--4. event--> [Ticket Management]  (expert marks complete)
     |--5. async--> [Survey Service]     (send post-repair survey; retry if down)

  ADR Trade-Off Accepted: Monitor orchestrator throughput; scale/shard orchestrator
                          instances if ticket volume grows dramatically.
```

- **Resultado:** Chamados perdidos e mal roteados são eliminados, cancelamentos em voo e reatribuições de especialistas ficam concentrados em um único local e o status do chamado torna-se trivialmente consultável.

### Como Aplicar

1. Desenhe o caminho feliz E os 3 principais caminhos reais de falha/cancelamento TANTO em orquestração quanto em coreografia.
2. Pontue cada opção frente às necessidades concretas do domínio (controle de workflow, recuperação de erros, consulta de estado, escalabilidade, responsividade) sem tratar critérios como soma zero.
3. Escolha Orquestração (dedicada por workflow) quando caminhos de erro, retentativas, cancelamentos e visibilidade dominarem.
4. Escolha Coreografia quando alta vazão/paralelismo dominar e erros forem raros/simples — e escolha explicitamente uma estratégia de estado (Front Controller, Sem Estado ou Stamp Coupling).
5. Registre a escolha e as consequências de escala/complexidade em um ADR.

- **Onde usar:** Projeto de qualquer processo de negócio multi-serviço (checkout, onboarding, roteamento de chamados, fulfillment, sinistros).
- **Quando evitar:** Evite orquestradores corporativos globais (ESBs) que acoplam workflows não relacionados, e evite coreografia em fluxos cheios de ramificações e erros apenas para perseguir 'baixo acoplamento'.
- **Verificação:** Diagramas de caminhos de falha existem para todo workflow distribuído, a propriedade do estado do workflow está explicitamente atribuída e nenhum orquestrador único governa domínios de negócio sem relação.

### Trade-Offs e Decisões de Engenharia

- **Orquestração vs. Coreografia para Workflows Multi-Serviço** Orquestração vence em visibilidade centralizada, tratamento de erros, recuperabilidade com retries e gestão de estado, mas sacrifica responsividade, escalabilidade, tolerância a falhas (SPOF no hub) e desacoplamento. Coreografia vence o conjunto espelho (responsividade, escalabilidade, tolerância a falhas, desacoplamento) tornando erros distribuídos, retries e rastreio de estado bem mais difíceis.
- **Gestão de Estado na Coreografia: Front Controller vs. Sem Estado vs. Stamp Coupling** Front Controller facilita consultas de status, mas transforma um serviço de domínio em um pseudo-orquestrador tagarela; Sem Estado mantém serviços ultradesacoplados e rápidos, mas encarece snapshots de status; Stamp Coupling passa estado sem queries extras, mas infla payloads e ainda carece de ponto único de consulta.

### Orquestração vs. Coreografia e Padrões de Estado na Coreografia (Capítulo 11)

| Padrão / Estratégia | Pontos Fortes | Fraquezas | Melhor Cenário |
| --- | --- | --- | --- |
| Orquestração (Mediador/Workflow) | Controle central, tratamento de erros, retries, consulta fácil de estado, sem links extras de erro | Salto de responsividade, gargalo de escala, SPOF no hub, maior acoplamento | Workflows complexos com cancelamentos, compensações e rastreio rígido de erros |
| Coreografia (Ponto a Ponto) | Alta responsividade, escala paralela, tolerância a falhas, alto desacoplamento | Lógica de erro espalhada, links extras em falhas, recuperação e estado difíceis | Workflows lineares de alta vazão com caminhos de erro raros/simples |
| Estado Coreo: Front Controller | Consulta trivial de status do pedido/workflow; pseudo-orquestrador | Polui serviço de domínio com estado de workflow; callbacks reduzem escala | Fluxos coreografados simples que precisam de um serviço consultável |
| Estado Coreo: Sem Estado | Máximo desacoplamento, vazão e escala | Snapshot de status exige consultar todos os participantes sob demanda | Fluxos fire-and-forget / batch onde status intermediário raramente é consultado |
| Estado Coreo: Stamp Coupling | Passa estado do workflow no payload sem queries extras de callback | Contratos/banda maiores; ainda sem endpoint único de consulta em tempo real | Cadeias coreografadas de alta escala onde passos seguintes precisam do status anterior |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Absolutismo da Coreografia: Proibir orquestradores em todos os workflows independentemente da complexidade de erros e cancelamentos.
- Ressurreição do ESB Corporativo Global: Colocar todos os workflows de microsserviços em um único orquestrador compartilhado, recriando uma singularidade de acoplamento de quantum único.
- Diagramas Apenas de Caminho Feliz: Escolher coreografia sem desenhar caminhos de falha de pagamento, timeout e falta de estoque.
- Armadilha de LLM — Geração de Espaguete de Eventos: Ao pedir 'um checkout de microsserviços orientado a eventos', agentes de IA frequentemente geram cadeias de eventos sem orquestrador, sem dono de estado e sem compensação de falhas — criando falhas silenciosas impossíveis de rastrear em produção.

### Conexões no Quadro Geral

- **fundamentos-arq** (Mediator vs. Broker Topology in Event-Driven Architecture): Mapeia diretamente para as topologias Mediador (orquestração) vs. Broker (coreografia) do FSA2, acrescentando gestão de estado de workflow e análise de acoplamento semântico vs. implementação.
- **ai-engineering** (Agentic Workflows vs. Multi-Agent Orchestration): Sistemas multiagente de IA enfrentam exatamente o mesmo trade-off Orquestrador-Worker vs. agentes pares coreografados quanto a recuperação de erros, inspeção de estado e latência.

---

## Cap. 12: Sagas Transacionais

- **Livro:** Arquitetura de Software: As Partes Difíceis (SAHP)
- **Parte:** II · Juntando as Coisas Novamente
- **Páginas:** pp. 323–364 (PDF pp. 341–382)
- **Foco:** Oito Padrões de Sagas Transacionais
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts#transactional-sagas

> **Ideia central:** Cruzar Comunicação (Síncrona/Assíncrona), Consistência (Atômica/Eventual) e Coordenação (Orquestrada/Coreografada) produz oito padrões distintos de Sagas Transacionais — da altamente acoplada Epic Saga(sao) ao antipadrão Horror Story(aac) até os pontos ideais escaláveis Fairy Tale(seo), Parallel(aeo) e Anthology(aec). Como transações compensatórias não têm isolamento, geram efeitos colaterais e podem falhar no meio do rollback, máquinas de estado finito com consistência eventual frequentemente superam a atomicidade distribuída.

### Mapa de Seções

- **12.1 · Sagas Síncronas: Epic(sao), Phone Tag(sac), Fairy Tale(seo), Time Travel(sec):** As quatro sagas síncronas equilibram coordenação e atomicidade: (1) Epic Saga(sao) (Síncrona, Atômica, Orquestrada) imita monólitos usando transações compensatórias — acoplamento muito alto, baixa complexidade, baixa responsividade, escala muito baixa; (2) Phone Tag Saga(sac) (Síncrona, Atômica, Coreografada) remove o mediador como no jogo Telefone sem Fio, exigindo front controller e rollbacks desenrolando a cadeia — alto acoplamento e alta complexidade, útil apenas em fluxos simples; (3) Fairy Tale Saga(seo) (Síncrona, Eventual, Orquestrada) dispensa atomicidade global deixando cada serviço gerir transações locais enquanto o mediador trata erros eventualmente — alto acoplamento, complexidade muito baixa, responsividade média e alta escala (ponto ideal pragmático muito popular); (4) Time Travel Saga(sec) (Síncrona, Eventual, Coreografada) opera como Pipes-and-Filters com consistência temporal gradual — acoplamento médio, baixa complexidade, alta escala, ótima ponte para Anthology.
  - Abrir mão da atomicidade global (Epic -> Fairy Tale) reduz drasticamente a complexidade e eleva a escala.
  - A existência de um padrão prova frequência, NÃO que seja solução limpa — atomicidade distribuída sempre prejudica escala.
  - Os sobrescritos codificam as 3 dimensões em ordem alfabética: (s/a) Comunicação, (a/e) Consistência, (o/c) Coordenação.
- **12.2 · Sagas Assíncronas: Fantasy Fiction(aao), Horror Story(aac), Parallel(aeo), Anthology(aec):** Adicionar assincronicidade libera paralelismo — mas colide violentamente com atomicidade: (5) Fantasy Fiction Saga(aao) (Assíncrona, Atômica, Orquestrada) tenta acelerar a Epic Saga via chamadas assíncronas mantendo atomicidade, gerando pesadelos de estado pendente, deadlocks e race conditions fora de ordem (alto acoplamento/complexidade, baixa escala); (6) Horror Story(aac) (Assíncrona, Atômica, Coreografada) é o antipadrão definitivo — combinar atomicidade rígida com ausência de mediador e mensagens assíncronas fora de ordem produz complexidade altíssima; (7) Parallel Saga(aeo) (Assíncrona, Eventual, Orquestrada) é a campeã para workflows complexos em alta escala — baixo acoplamento, baixa complexidade, alta responsividade e alta escala; (8) Anthology Saga(aec) (Assíncrona, Eventual, Coreografada) é o oposto exato da Epic — acoplamento muito baixo, escala/elasticidade muito alta, alta complexidade em erros, ideal para pipelines lineares de altíssima vazão.
  - Nunca combine Assíncrono + Atômico sem necessidade extrema — Fantasy Fiction(aao) e Horror Story(aac) convidam race conditions e caos de rollback.
  - Parallel Saga(aeo) é o padrão de referência para workflows complexos que exigem alta escalabilidade e responsividade.
  - Anthology Saga(aec) entrega escala/elasticidade máximas para pipelines simples de altíssima vazão.
- **12.3 · Máquinas de Estado de Sagas e Rastreamento Programático (Anotações @Saga):** Em vez de fazer rollback síncrono enquanto o usuário espera, sagas de consistência eventual (Fairy Tale / Parallel) modelam Máquinas de Estado Finito explícitas (Figura 12-21 e Tabela 12-10: START -> CREATED -> ASSIGNED -> ACCEPTED -> COMPLETED/REASSIGN -> CLOSED/NO_SURVEY). Se o Survey Service estiver fora quando o especialista conclui o chamado, o orquestrador transita para NO_SURVEY, libera o especialista imediatamente e tenta novamente em segundo plano. Para governar quais serviços participam de quais sagas (escopo de impacto/testes), marque pontos de entrada com anotações de metadados (@Saga(Transaction.NEW_TICKET) em Java/C#) e consulte-os com uma CLI simples (sagatool.sh).
  - Tabelas explícitas de transição de estado (Estado Inicial -> Estado de Transição -> Ação) evitam casos de borda esquecidos em sagas.
  - Estados de erro como NO_SURVEY desacoplam o fluxo do usuário final de indisponibilidades secundárias.
  - Anotações de metadados (@Saga) + scripts de varredura tornam o raio de impacto de uma saga consultável em segundos.
- **12.4 · Sysops Squad Saga: Por Que Atualizações Compensatórias Falham (Efeitos Colaterais, Locks e Starbucks):** Analisar a conclusão de chamado em uma Epic Saga(sao) expõe quatro falhas brutais de compensações atômicas: (1) Falta de isolamento causa efeitos colaterais irreversíveis — Ticket Service já enviou métricas ao Analytics Service antes de Survey Service falhar (Fig 12-23: 'tartarugas até o fim'); (2) A própria compensação pode falhar (Fig 12-24), deixando o chamado preso em 'completed' para que retentativas falhem com 'já concluído'; (3) Usuários finais ficam bloqueados esperando rollbacks e acoplados a passos irrelevantes (por que o especialista deveria se importar se o email da pesquisa falhou?); (4) Travar participantes durante o voo destrói a escala. Citando 'Starbucks Does Not Use Two-Phase Commit' de Gregor Hohpe, Logan recomenda substituir Epic Saga por Fairy Tale(seo) ou Parallel(aeo) + gestão de estado.
  - Sempre questione premissas de negócio de 'atomicidade em tudo' — negócios reais (como a Starbucks) operam com consistência eventual e ações corretivas.
  - Atualizações compensatórias NÃO são rollbacks verdadeiros: efeitos colaterais já vazados a consumidores downstream não desaparecem simplesmente.

### Fundamentação Teórica

O artigo clássico de Sagas de 1987 (e a adaptação de Chris Richardson para microsserviços) apresentou sagas como cadeias de transações locais desfeitas por atualizações compensatórias em caso de falha. Ford, Richards, Sadalage e Dehghani mostram que essa 'Epic Saga(sao)' é apenas um vértice de um espaço 3D de oito padrões formado pelo cruzamento de Comunicação (Síncrona/Assíncrona), Consistência (Atômica/Eventual) e Coordenação (Orquestrada/Coreografada). Nomear todos os oito padrões com sobrescritos alfabéticos — Epic(sao), Phone Tag(sac), Fairy Tale(seo), Time Travel(sec), Fantasy Fiction(aao), Horror Story(aac), Parallel(aeo) e Anthology(aec) — revela uma lei estrutural clara: tentar combinar comunicação Assíncrona com consistência Atômica (Fantasy Fiction e Horror Story) gera race conditions catastróficas, explosão de estado pendente e caos de rollback.

Mesmo Epic Sagas síncronas apresentam rachaduras profundas em produção porque sagas distribuídas não têm isolamento ACID. Assim que o Serviço A confirma localmente e emite eventos downstream (ex.: para Analytics), uma falha posterior no Serviço B dispara uma compensação que não consegue apagar efeitos colaterais já processados — e a própria compensação pode falhar, corrompendo estado e experiência do usuário. Travar serviços entre chamadas de rede restaura isolamento apenas destruindo escalabilidade e disponibilidade.

Por isso, arquitetos distribuídos modernos favorecem fortemente sagas de consistência eventual — especificamente Fairy Tale(seo) (orquestração síncrona simples), Parallel(aeo) (orquestração assíncrona escalável) ou Anthology(aec) (coreografia linear ultraescalável) — combinadas com Máquinas de Estado Finito explícitas (tratando estados de erro como NO_SURVEY assincronamente em segundo plano) e anotações de metadados @Saga no código para governar impacto entre serviços.

### Princípios e Regras

- **Evite Combinações Assíncrono + Atômico (Horror Story e Fantasy Fiction):** Sempre que migrar uma saga para comunicação assíncrona buscando performance/escala, relaxe consistência atômica para eventual (Parallel ou Anthology) em vez de forçar atomicidade distribuída. *(Combinar execução assíncrona fora de ordem com rollbacks atômicos introduz deadlocks, explosão de estados pendentes concorrentes e complexidade extrema.)*
- **Prefira Recuperação Progressiva com Máquina de Estado a Rollbacks Compensatórios Síncronos:** Modele estados intermediários e de erro explícitos (ex.: NO_SURVEY, REASSIGN) em uma máquina de estado e repare falhas secundárias assincronamente em vez de desfazer trabalho válido do usuário. *(Elimina bugs de efeitos colaterais no rollback, falhas de compensação e bloqueios ao usuário por falhas periféricas.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 12-16 (p. 364) — Parallel Saga(aeo) no Cubo 3D de Acoplamento Dinâmico

- **O que mostra:** Mostra os três controles deslizantes no topo (Comunicação=Assíncrona, Consistência=Eventual, Coordenação=Orquestrada) e posiciona a esfera laranja no vértice superior-traseiro-direito do cubo 3D de acoplamento dinâmico (PDF p. 364) — maximizando responsividade e escala enquanto mantém controle via mediador.
- **Insight central:** A Parallel Saga(aeo) relaxa os dois maiores freios de desempenho (sincronicidade e atomicidade global) enquanto mantém um orquestrador para domar o tratamento complexo de erros.

```text
  Sliders: Comm [=====>|Async]   Consist [=====>|Eventual]   Coord [Orch|<=====]

              Async ^
                    |        +-----------------(*) Parallel Saga (aeo)
                    |       /|                 /|
                    |      +------------------+ |
                    |      | |                | |
               Sync +------|-+----------------+--> Eventual
                   / Atomic|                  |
                  /        +------------------+
        Choreo  v
  Ratings: Coupling=Low | Complexity=Low | Responsiveness=High | Scale=High
```

#### Figure 12-21 (p. 371) — Máquina de Estado Finito de Saga para o Ciclo de Vida de Chamado

- **O que mostra:** Um diagrama direcionado de transições de estado (PDF p. 371) traçando START -> CREATED -> ASSIGNED -> ACCEPTED, ramificando de ACCEPTED para REASSIGN (voltando a ASSIGNED) ou COMPLETED, e ramificando de COMPLETED para CLOSED ou NO_SURVEY (que retenta assincronamente até atingir CLOSED).
- **Insight central:** Modelar explicitamente estados de erro (REASSIGN, NO_SURVEY) permite ao orquestrador manter progresso e responsividade sem rollbacks compensatórios frágeis.

```text
  (START) --> [CREATED] --> [ASSIGNED] <--------+
                                |               |
                                v               |
                            [ACCEPTED] --> [REASSIGN]
                                |
                                v
                            [COMPLETED] --> [NO_SURVEY] (async retry)
                                |               |
                                +-------+-------+
                                        v
                                    (CLOSED)
```

### Exemplos Práticos e Casos de Uso

#### Tabela de Estados de Saga + Anotação de Metadados @Saga para Descoberta de Impacto

- **Cenário:** Múltiplos times mantêm serviços participantes de sagas sobrepostas na Sysops Squad (NEW_TICKET, CANCEL_TICKET, UNSUBSCRIBE) e precisam de transições determinísticas além de descoberta rápida de impacto antes de alterar um serviço.
- **Implementação:** Implemente o workflow de chamados como Fairy Tale / Parallel Saga apoiado em uma tabela explícita de transições (Tabela 12-10), anote cada ponto de entrada participante com @Saga (Exemplos 12-1 e 12-3) e execute um code-walker CLI (`sagatool.sh NEW_TICKET -services`) para listar todos os serviços afetados.

```text
// Example 12-1 & 12-3: Declarative Saga Membership Annotations (Java)
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
public @interface Saga {
  Transaction[] value();
  enum Transaction { NEW_TICKET, CANCEL_TICKET, NEW_CUSTOMER, UNSUBSCRIBE }
}

@ServiceEntrypoint
@Saga({ Transaction.NEW_TICKET, Transaction.CANCEL_TICKET })
public class TicketServiceAPI { /* ... */ }

@ServiceEntrypoint
@Saga(Transaction.NEW_TICKET)
public class SurveyServiceAPI { /* ... */ }

// CLI Impact Query:
// $ ./sagatool.sh NEW_TICKET -services
// -> Ticket Service, Assignment Service, Routing Service, Survey Service
```

- **Resultado:** Desenvolvedores sabem imediatamente quais sagas e serviços pares exigem teste de regressão antes de alterar um endpoint, enquanto estados de recuperação progressiva evitam rollbacks bloqueantes.

### Como Aplicar

1. Questione se consistência atômica verdadeira é realmente exigida pelo negócio (aplique o teste Starbucks de Two-Phase Commit); se não for, escolha Consistência Eventual.
2. Selecione o padrão de saga na matriz de 8 padrões conforme complexidade e escala: priorize Fairy Tale(seo) ou Parallel(aeo) para fluxos complexos, Time Travel(sec) ou Anthology(aec) para fluxos lineares de alta escala e evite Horror Story(aac) / Fantasy Fiction(aao).
3. Desenhe a Máquina de Estado Finito completa e a tabela de transições incluindo cada estado de erro, retentativa e escalação manual.
4. Se compensações forem inevitáveis (Epic Saga), projete idempotência, trate falhas na própria compensação e verifique se não há efeitos colaterais irreversíveis downstream antes da confirmação.
5. Marque cada ponto de entrada participante com anotações de metadados @Saga e automatize o relatório de pertencimento a sagas no CI.

- **Onde usar:** Qualquer transação distribuída multi-serviço abrangendo bancos separados onde falhas parciais precisam ser tratadas com segurança.
- **Quando evitar:** Evite sagas distribuídas completamente se os serviços participantes puderem ser consolidados em um único serviço com transação ACID local (Integrador do Capítulo 7).
- **Verificação:** Toda saga possui classificação de padrão documentada (sao/seo/aeo/aec/etc.), tabela completa de transições com estados de falha/retry, tratamento de falhas testado por caos e anotações @Saga atualizadas.

### Trade-Offs e Decisões de Engenharia

- **Atualizações Compensatórias Atômicas (Epic Saga) vs. Máquina de Estado Eventual (Fairy Tale / Parallel Saga)** Atualizações compensatórias tentam restaurar todos os bancos ao estado anterior para reinício limpo, mas sofrem falta de isolamento, efeitos colaterais vazados, falhas na compensação e baixa responsividade ao usuário. Máquinas de estado com consistência eventual entregam alta responsividade e isolam usuários de erros periféricos, ao custo de inconsistência temporária até o reparo assíncrono convergir.
- **Fairy Tale Saga(seo) vs. Parallel Saga(aeo) vs. Anthology Saga(aec)** Fairy Tale(seo) tem a menor complexidade (síncrona + orquestrador + eventual) com boa escala; Parallel(aeo) troca complexidade assíncrona moderada por alta responsividade e escala em workflows complexos; Anthology(aec) entrega escala/elasticidade máximas e acoplamento mínimo, mas alta complexidade se o tratamento de erros não for trivial.

### Matriz Consolidada dos Oito Padrões de Sagas Transacionais (Tabelas 12-1 a 12-9 e 15-2)

| Padrão de Saga | Com / Consist / Coord | Acoplam. / Complex. | Resp-Disp / Escala-Elast | Veredito / Melhor Uso |
| --- | --- | --- | --- | --- |
| Epic Saga(sao) | Sínc / Atôm / Orq | Muito Alto / Baixa | Baixa / Muito Baixa | Saga compensatória tradicional; evitar se consistência eventual servir |
| Phone Tag Saga(sac) | Sínc / Atôm / Coreo | Alto / Alta | Baixa / Baixa | Raro; apenas workflows simples com retentativas idempotentes fáceis |
| Fairy Tale Saga(seo) | Sínc / Event / Orq | Alto / Muito Baixa | Média / Alta | Ponto ideal pragmático: consistência eventual orquestrada mais simples |
| Time Travel Saga(sec) | Sínc / Event / Coreo | Médio / Baixa | Média / Alta | Pipes & Filters unidirecional / ingestão em lote; ponte para Anthology |
| Fantasy Fiction(aao) | Assínc / Atôm / Orq | Alto / Alta | Baixa / Baixa | Armadilha: race conditions assíncronas + atomicidade -> use Parallel(aeo) |
| Horror Story(aac) | Assínc / Atôm / Coreo | Médio / Muito Alta | Baixa / Média | Pior antipadrão: rollbacks assíncronos fora de ordem -> use Anthology(aec) |
| Parallel Saga(aeo) | Assínc / Event / Orq | Baixo / Baixa | Alta / Alta | Campeã para workflows complexos que exigem alta escala e responsividade |
| Anthology Saga(aec) | Assínc / Event / Coreo | Muito Baixo / Alta | Alta / Muito Alta | Escala e elasticidade máximas para fluxos lineares simples de alta vazão |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Armadilha de Otimização Horror Story(aac): Tentar acelerar uma Epic Saga lenta mudando cegamente para assíncrono + coreografia mantendo requisitos de rollback atômico.
- Assumir que Compensações Sempre Funcionam: Não tratar falhas na própria compensação ou efeitos colaterais já emitidos para filas/analytics downstream.
- Tratar Passos Periféricos como Bloqueadores Atômicos: Falhar a conclusão de um chamado pelo especialista só porque o serviço de pesquisa pós-reparo está temporariamente indisponível.
- Armadilha de LLM — Código Ingênuo de 'Try/Catch Rollback Distribuído': Agentes de IA frequentemente geram blocos `try { step1(); step2(); step3(); } catch { undo2(); undo1(); }` entre serviços remotos sem máquina de estado persistida, chaves de idempotência ou recuperação de falha de compensação.

### Conexões no Quadro Geral

- **pragmatic-programmer** (State Machines & Crash-Safe Concurrency): Aplica a defesa do Pragmatic Programmer por tabelas/máquinas de estado explícitas para domar falhas parciais e concorrência entre serviços distribuídos.
- **fundamentos-arq** (Microservices Distributed Transactions & Eventual Consistency): Expande a discussão introdutória de sagas do FSA2 em uma taxonomia completa de 8 padrões com design de máquinas de estado e análise de modos de falha.

---

## Cap. 13: Contratos

- **Livro:** Arquitetura de Software: As Partes Difíceis (SAHP)
- **Parte:** II · Juntando as Coisas Novamente
- **Páginas:** pp. 365–380 (PDF pp. 383–398)
- **Foco:** Contratos Estritos a Flexíveis e CDC
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts#contracts

> **Ideia central:** Contratos atravessam todas as dimensões do acoplamento estático e dinâmico ao longo de um espectro contínuo de Estritos (RMI, gRPC, XML/JSON Schema) a Flexíveis (REST, GraphQL, pares chave-valor JSON). Contratos Guiados pelo Consumidor (CDC) reconciliam baixo acoplamento com fidelidade automatizada no build, enquanto o Acoplamento por Carimbo (Stamp Coupling) precisa ser distinguido entre superacoplamento/banda desperdiçada e transporte deliberado de estado de workflow.

### Mapa de Seções

- **13.1 · O Espectro de Contratos Estritos a Flexíveis e Seus Trade-Offs:** Um 'contrato das partes difíceis' é qualquer formato usado para transmitir informação ou dependências entre partes da arquitetura. Em vez de binário, contratos formam um espectro (Figura 13-2): Estritos (XML Schema, JSON Schema, Objetos, RPC/RMI/gRPC) -> Intermediários (GraphQL, recursos REST) -> Flexíveis (Contratos orientados a valor, JSON simples, mapas KVP). Contratos estritos entregam fidelidade garantida, validação em build, versionamento explícito e documentação clara — ao custo de acoplamento forte, fragilidade em fronteiras voláteis e gestão de versões. Contratos flexíveis maximizam desacoplamento, liberdade poliglota e evolutividade — ao custo de validação em aplicação e necessidade obrigatória de fitness functions automatizadas.
  - Decida o grau de rigidez do contrato ANTES de escolher um protocolo de implementação como gRPC ou REST.
  - Versionamento aparece TANTO como vantagem quanto como desvantagem de contratos estritos.
  - Pares nome-valor em JSON são a língua franca de microsserviços poliglotas desacoplados.
- **13.2 · Contratos Guiados pelo Consumidor (CDC) como Fitness Functions:** Como microsserviços alcançam TANTO baixo acoplamento (pares nome-valor evolutivos) QUANTO fidelidade estrita de contrato? Contratos Guiados pelo Consumidor invertem o modelo tradicional push do provedor em uma fitness function pull do consumidor (Figura 13-5): cada consumidor especifica o subconjunto exato de campos/semântica de que precisa como uma suíte executável incorporada ao pipeline de CI/CD do provedor. Provedores mantêm todos os contratos verdes a cada commit — permitindo rigidez variável (inclusive faixas numéricas além de schemas) e evolução interna segura, desde que os times tenham maturidade disciplinada de CI.
  - CDC combina payloads flexíveis nome-valor com testes automatizados dos consumidores no pipeline de CI do provedor.
  - GraphQL também restringe naturalmente contratos ao 'mínimo necessário' (ex.: Wishlist pedindo apenas Profile.name).
  - CDC exige alta disciplina de CI — testes de contrato ignorados destroem sua rede de segurança.
- **13.3 · Acoplamento por Carimbo (Stamp Coupling): Antipadrão Acidental vs. Ferramenta de Estado:** O acoplamento por carimbo (stamp coupling) passa uma estrutura de dados inteira entre serviços quando cada destinatário lê ou escreve apenas uma pequena fatia. Enviar acidentalmente o Customer Profile inteiro para Wishlist (que só precisa de `name`) gera dois danos: (1) fragilidade desnecessária (mudar `state` em Profile quebra Wishlist) e (2) Falácia #3 ('Largura de banda é infinita') — a 2.000 req/s, payloads de 500 KB consomem 1 GB/s vs. 400 KB/s para um payload de 200 bytes com `name`! Porém, stamp coupling tem uso legítimo intencional: transportar estado de workflow/transação entre serviços coreografados de alta escala sem orquestrador central.
  - Mantenha contratos de dados estritamente no 'mínimo necessário' para evitar quebras falsas e explosão de banda.
  - Sempre calcule banda agregada (tamanho do payload x RPS de pico) em endpoints distribuídos quentes.
  - Stamp coupling intencional só é trade-off válido ao transportar estado de workflow em coreografia de alta escala.
- **13.4 · Sysops Squad Saga: Contratos Mistos Estritos e Flexíveis em Ticketing (+ ADR da App Store):** Um único workflow não precisa de rigidez uniforme de contrato (Figura 13-9). Addison define contratos ESTRITOS entre Ticket Orchestrator e Ticket Management / Ticket Assignment (alto acoplamento semântico, mudando juntos), contratos FLEXÍVEIS para Notification e Survey (evolução mais lenta, evitando fragilidade) e — crucialmente — um contrato FLEXÍVEL nome-valor com extensões para o App Móvel dos Especialistas! Embora o app móvel seja semanticamente próximo à atribuição, atrasos de aprovação na App Store impedem atualizações sincronizadas de contrato, então contratos flexíveis absorvem a defasagem de release.
  - Misture contratos estritos e flexíveis no mesmo workflow conforme acoplamento semântico E restrições de cadência de deploy.
  - Gargalos externos de publicação (como aprovação em lojas de aplicativos) favorecem fortemente contratos flexíveis e extensíveis.

### Fundamentação Teórica

Contratos atuam como uma quarta dimensão ortogonal atravessando Comunicação, Consistência e Coordenação. Escolher um formato de transporte (como gRPC vs. REST vs. JSON solto) antes de analisar a rigidez desejada de acoplamento coloca a implementação à frente da arquitetura ('porquê antes de como'). Contratos estritos (RMI, gRPC, XML/JSON Schema) garantem fidelidade de tipos e verificação em build, ideais quando colaboradores são fortemente ligados semanticamente e evoluem juntos; contratos flexíveis (REST, GraphQL, JSON nome-valor) protegem contextos delimitados e suportam cadências independentes de deploy (como apps móveis travados em lojas) ao custo de validação extra.

Contratos Guiados pelo Consumidor (CDCs) resolvem o paradoxo clássico dos microsserviços — querer baixo acoplamento sem sacrificar confiabilidade em runtime. Ao mover a verificação de contratos de schemas impostos pelo provedor para testes executáveis escritos pelos consumidores e rodados no CI do provedor, times combinam a evolutividade de contratos flexíveis com segurança automatizada no build — validando até invariantes semânticos de faixas de valores que schemas estáticos não expressam.

Por fim, o design de payloads deve blindar contra Acoplamento por Carimbo (Stamp Coupling) acidental: enviar entidades inteiras 'por via das dúvidas' acopla consumidores a campos que não usam e viola a falácia de largura de banda infinita (transformando 400 KB/s em 1 GB/s). Restrinja payloads ao mínimo necessário, salvo ao trocar deliberadamente mensagens maiores por propagação de estado em coreografia.

### Princípios e Regras

- **Alinhe a Rigidez do Contrato ao Acoplamento Semântico e à Cadência de Deploy:** Use contratos estritos apenas onde serviços mudam juntos semanticamente em cadências controladas; use contratos flexíveis + CDC onde serviços ou clientes (ex.: apps móveis) evoluem independentemente. *(Evita quebras frágeis em conjunto com consumidores de release lento enquanto preserva segurança de tipos onde o acoplamento semântico é inerentemente forte.)*
- **Mantenha Payloads no Mínimo Necessário (Evite Stamp Coupling Acidental):** Exponha apenas os campos de que o consumidor realmente precisa — nunca despeje entidades inteiras 'para o futuro' — e meça a banda de pico (bytes do payload x RPS). *(Elimina quebras falso-positivas de contrato por campos não usados e evita desperdício de banda em ordens de grandeza.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 13-2 (p. 385) — O Espectro de Tipos de Contrato de Estrito a Flexível

- **O que mostra:** Um contínuo horizontal graduado por cores (PDF p. 385) de Estrito à esquerda (XML Schema, JSON Schema, Objetos, RPC/gRPC) passando pelo Meio (GraphQL, REST) até Flexível à direita (Contratos orientados a valor, JSON simples, mapas KVP).
- **Insight central:** O acoplamento de contratos é um seletor ajustado por link de integração — não uma escolha binária imposta uniformemente a toda a arquitetura.

```text
  STRICT (High Coupling / High Fidelity) <--------------> LOOSE (Low Coupling / High Evolvability)
  +---------------------------------------+------------------+-----------------------------------+
  | XML Schema | JSON Schema | Object|gRPC| GraphQL  | REST  | Value-Driven | Simple JSON | KVP  |
  +---------------------------------------+------------------+-----------------------------------+
   Best: Co-evolving tightly coupled svcs   Need-to-know APIs  Best: Independent svcs / Mobile / CDC
```

### Exemplos Práticos e Casos de Uso

#### Teste de Contrato Guiado pelo Consumidor e Comparação de Banda (Wishlist -> Profile)

- **Cenário:** O Wishlist Service precisa apenas de `customer_name` do Profile Service a 2.000 req/s, enquanto o Profile Service evolui frequentemente campos de endereço, cobrança e preferências.
- **Implementação:** Substitua a serialização completa da entidade Profile (500 KB -> 1 GB/s de banda, quebra em qualquer campo não relacionado) por uma projeção mínima flexível em JSON/GraphQL (200 B -> 400 KB/s) governada por um teste de Contrato Guiado pelo Consumidor rodando no CI do Profile Service.

```text
// BAD: Accidental Stamp Coupling (2,000 RPS x 500 KB = 1,000,000 KB/s + brittle!)
// GET /profiles/123 -> { name, addr1, addr2, state, preferences[...], history[...] }

// GOOD: Need-to-Know Loose JSON / GraphQL (2,000 RPS x 200 B = 400 KB/s)
// GraphQL Wishlist View (Ex 13-2):  type Profile { name: String }

// Consumer-Driven Contract Fitness Function (runs in Profile Service CI):
const contract = {
  consumer: 'WishlistService',
  provider: 'ProfileService',
  request: { method: 'GET', path: '/profiles/123?fields=name' },
  expect: { status: 200, bodyContains: { name: expect.any(String) } } // ignores extra fields
};
```

- **Resultado:** Reduz o uso de banda em 2.500x, permite que Profile evolua campos internos livremente sem quebrar Wishlist e garante fidelidade de `name` em cada build de CI do Profile.

### Como Aplicar

1. Avalie cada link serviço-a-serviço ou cliente-a-serviço individualmente quanto a acoplamento semântico, taxa de mudança e cadência de deploy (atenção a lojas de apps ou parceiros externos).
2. Posicione cada link no espectro Estrito-a-Flexível ANTES de escolher a tecnologia de protocolo (gRPC vs. REST vs. GraphQL vs. JSON KVP).
3. Para contratos flexíveis, estabeleça testes de Contratos Guiados pelo Consumidor (ex.: Pact ou checagens de CI) executados no pipeline de cada provedor.
4. Audite payloads quentes buscando Stamp Coupling acidental e calcule a banda de pico (tamanho do payload x RPS de pico).
5. Documente contratos flexíveis intencionais (com ganchos de extensão) ou stamp coupling intencional de workflow em um ADR.

- **Onde usar:** Design de APIs, esquemas de eventos, integrações com clientes móveis/externos e contratos de mensageria entre quanta.
- **Quando evitar:** Evite contratos flexíveis sem tipagem e sem testes de contrato no CI em times de baixa maturidade onde testes quebrados de consumidores são ignorados.
- **Verificação:** Toda integração flexível possui fitness functions de Contrato Guiado pelo Consumidor verdes no CI do provedor e nenhum endpoint quente envia entidades inteiras não utilizadas.

### Trade-Offs e Decisões de Engenharia

- **Contratos Estritos (gRPC / JSON Schema) vs. Contratos Flexíveis + Contratos Guiados pelo Consumidor** Contratos estritos entregam verificação em build por mecanismo único e documentação clara, mas apertam o acoplamento e forçam gestão de versões. Contratos flexíveis + CDC preservam desacoplamento de contextos delimitados e validação flexível (inclusive faixas de valores), mas exigem dois mecanismos interligados e alta disciplina de CI.
- **Stamp Coupling para Estado de Workflow Coreografado vs. Orquestração** Stamp coupling viabiliza passagem de estado complexa em coreografia de alta escala sem gargalo de mediador, mas infla banda dos payloads e acopla colaboradores artificialmente à estrutura do workflow.

### Estilos de Contrato e Trade-Offs de Stamp Coupling (Capítulo 13)

| Estilo de Contrato | Exemplos | Principais Vantagens | Principais Desvantagens |
| --- | --- | --- | --- |
| Contratos Estritos | RMI, gRPC, XML/JSON Schema | Fidelidade garantida, verificação em build, docs claros, versões explícitas | Acoplamento forte, frágil em mudança frequente, ônus de depreciação |
| Contratos Flexíveis | JSON simples, YAML, mapas KVP, REST | Altamente desacoplado, amigável a poliglota, fácil de evoluir | Risco de erros de digitação/campos ausentes; exige validação e fitness functions |
| Contratos Guiados pelo Consumidor | JSON flexível + testes dos consumidores no CI do provedor (ex.: Pact) | Combina baixo acoplamento + fidelidade no build + checagens de faixas | Exige alta maturidade de CI; dois mecanismos interligados |
| Stamp Coupling | Entidade/documento inteiro passado por vários serviços | Suporta estado complexo de workflow em coreografia de alta escala | Superacoplamento artificial em campos não usados; enorme desperdício de banda |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Dogmatismo Orientado a Protocolo ('Usar gRPC em Tudo'): Escolher um protocolo RPC estrito por velocidade sem avaliar acoplamento ou cadência de release móvel/externo.
- Superespecificação 'Para o Futuro' com Stamp Coupling: Retornar todas as 40 colunas de Customer 'caso Wishlist precise depois', gerando quebras frágeis e explosão de banda.
- Contratos Flexíveis Sem Fitness Functions: Trocar mapas JSON sem tipagem entre times sem testes de Contrato Guiado pelo Consumidor no CI.
- Armadilha de LLM — Retornar Entidades ORM Inteiras em Endpoints de API: Assistentes de IA frequentemente serializam modelos inteiros de banco (`return res.json(customerEntity)`) direto em HTTP/eventos, introduzindo stamp coupling acidental, vazamento de PII e forte acoplamento de esquema.

### Conexões no Quadro Geral

- **pragmatic-programmer** (Design by Contract & Decoupled Interfaces): Estende o Design by Contract do Pragmatic Programmer de funções em processo para fronteiras distribuídas governadas por fitness functions de Contratos Guiados pelo Consumidor.
- **ai-engineering** (Structured Outputs, Tool Schemas & Prompt/Agent Contracts): Schemas de tool-calling de LLMs e parsers de saída estruturada navegam exatamente o mesmo espectro estrito-vs-flexível e disciplina de evolução de contratos.

---

## Cap. 14: Gerenciando Dados Analíticos

- **Livro:** Arquitetura de Software: As Partes Difíceis (SAHP)
- **Parte:** II · Juntando as Coisas Novamente
- **Páginas:** pp. 381–398 (PDF pp. 399–416)
- **Foco:** Warehouse, Lake e Data Mesh
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts#managing-analytical-data

> **Ideia central:** Data Warehouses tradicionais (ETL em Star Schemas centralizados) e Data Lakes (despejos brutos ELT) continuam sendo silos particionados tecnicamente que removem contexto de domínio, criam pipelines frágeis e arriscam exposição de PII. O Data Mesh traz descentralização orientada a domínio para dados analíticos via quatro princípios e o Data Product Quantum (DPQ) — um quantum cooperativo que se comunica assincronamente com consistência eventual (Parallel/Anthology) e é governado por sidecars de políticas embutidos.

### Mapa de Seções

- **14.1 · Abordagens Anteriores: Data Warehouse e Data Lake:** Data Warehouses extraem dados relacionais operacionais, transformam proativamente em Star Schemas desnormalizados (Fatos + Dimensões) e carregam para relatórios SQL de BI. Embora centralizados e isolados da carga OLTP, sofrem fragilidade extrema de integração (toda mudança de domínio quebra o ETL), divisão extrema do conhecimento de domínio, alta complexidade, gargalos de sincronização e baixa adequação para ML. Data Lakes inverteram 'transformar-e-carregar' em 'carregar-e-transformar' (despejando snapshots brutos para cientistas de dados sob demanda), melhorando ML e reduzindo ETL inicial — mas permaneceram centralizados e particionados tecnicamente, gerando caos de descoberta, gargalos de qualidade downstream, dados obsoletos e risco agudo de exposição de PII.
  - Tanto Data Warehouses quanto Data Lakes são silos particionados tecnicamente que desconectam os dados do contexto do domínio de origem.
  - O ETL de Data Warehouse acopla fortemente a evolução do esquema operacional a pipelines centralizados de transformação.
  - Data Lakes reduzem transformação inicial, mas empurram descoberta, qualidade e conformidade de PII para os consumidores.
- **14.2 · Data Mesh: Quatro Princípios Sociotécnicos:** Cunhado por Zhamak Dehghani, o Data Mesh aplica o desacoplamento por domínio de microsserviços e sidecars de service mesh ortogonalmente aos dados analíticos por meio de quatro princípios: (1) Propriedade de Dados pelo Domínio — domínios mais próximos dos dados os possuem e compartilham ponto a ponto sem gargalo de time central; (2) Dados como Produto — domínios servem dados analíticos descobríveis, compreensíveis, oportunos, seguros e de alta qualidade via Data Product Quanta; (3) Plataforma de Dados Self-Serve — criação declarativa, busca/descoberta na malha, linhagem e grafos de conhecimento; (4) Governança Computacional Federada — donos de produtos de dados + jurídico/segurança definem padrões globais aplicados automaticamente via sidecars de políticas fornecidos pela plataforma em cada DPQ.
  - Data Mesh é sociotécnico: muda tanto a arquitetura (DPQs descentralizados) quanto a propriedade organizacional (times de domínio).
  - A governança federada evita caos embutindo sidecars automatizados de conformidade/PII/interoperabilidade em cada Produto de Dados.
  - Abstrações de plataforma self-serve evitam que times de domínio reinventem a infraestrutura analítica.
- **14.3 · O Data Product Quantum (DPQ) e Regras de Acoplamento de Quanta:** Um Data Product Quantum (DPQ) contém seu próprio código e dados analíticos, atuando como um Quantum Cooperativo operacionalmente independente adjacente a um microsserviço operacional (Figura 14-1). Existem três arquétipos de DPQ: Alinhado à Origem (nativo), Agregador e Sob Medida (Fit-for-Purpose para BI/ML). Criticamente, em acoplamento dinâmico, um DPQ DEVE comunicar-se com seu serviço operacional cooperador assincronamente com consistência eventual — estritamente Parallel Saga(aeo) ou Anthology Saga(aec) — NUNCA de forma síncrona/transacional, para que cargas analíticas nunca degradem SLAs operacionais.
  - Um DPQ tem acoplamento de contrato mais forte com seu cooperador operacional (mesmo domínio) e mais flexível com consumidores analíticos externos.
  - Nunca coloque um DPQ dentro de uma transação ACID operacional — sempre desacople via assíncrono + consistência eventual (Parallel/Anthology).
  - Data Mesh se encaixa bem em microsserviços distribuídos, mas sofre se dados analíticos precisarem estar 100% sincronizados com OLTP.
- **14.4 · Sysops Squad Saga: Experts Supply DPQ para Planejamento com ML + Fitness Functions de Completude:** Para prever demanda regional de habilidades para contratação e treinamento, a Penultimate Electronics constrói um produto de dados de ML sob medida — o Experts Supply DPQ (Figura 14-4) — consumindo streams assíncronos de três DPQs upstream: Tickets DPQ (agregado dos DPQs de criação/conclusão de chamados), User Maintenance DPQ (snapshots diários de perfis) e Survey DPQ (logs de pesquisas). Como dados parciais de um dia distorcem tendências de ML pior do que um dia ausente, Addison escreve um ADR exigindo 'snapshot diário completo ou nenhum', garantido por duas fitness functions: (1) detector de lacunas de timestamp marcando qualquer dia com lacuna >1 minuto como isento e (2) testes de Contrato Guiado pelo Consumidor entre Ticket DPQ e Experts Supply DPQ.
  - Para modelos de ML de tendências, omitir um dia incompleto é muito melhor que treinar silenciosamente em snapshots parciais distorcidos.
  - Combine monitores de completude de dados com Contratos Guiados pelo Consumidor para manter DPQs resilientes enquanto domínios operacionais evoluem.

### Fundamentação Teórica

Separar dados operacionais (OLTP) de dados analíticos (OLAP) foi historicamente resolvido por silos técnicos centralizados. Data Warehouses consolidavam fontes relacionais via ETL proativo em Star Schemas, criando forte fragilidade a mudanças de esquema e divorciando dados dos especialistas de domínio. Data Lakes foram ao extremo oposto — despejando dados brutos via ELT reativo — reduzindo transformação inicial e habilitando exploração de ML, mas deixando pântanos de dados sem documentação, pipelines obsoletos e graves riscos de exposição de PII.

O Data Mesh resolve essa tensão estendendo o mesmo pensamento de quanta orientados a domínio e governados por sidecars dos microsserviços modernos para o plano analítico. Seus quatro pilares sociotécnicos — Propriedade pelo Domínio, Dados como Produto, Plataforma Self-Serve e Governança Computacional Federada — preservam contexto de domínio e regras de privacidade na origem enquanto habilitam composição analítica ponto a ponto via Data Product Quanta (DPQs) Alinhados à Origem, Agregadores e Sob Medida.

Arquiteturalmente, um DPQ é um Quantum Cooperativo acoplado ortogonalmente ao seu serviço operacional: operacionalmente independente (comunicando-se estritamente via sagas assíncronas Parallel ou Anthology para que relatórios/ML nunca ameacem a disponibilidade OLTP), mas co-pertencente ao time de domínio e governado uniformemente por sidecars de políticas da plataforma e fitness functions de Contratos Guiados pelo Consumidor.

### Princípios e Regras

- **Preserve a Propriedade de Domínio nos Planos Operacional e Analítico:** Mantenha Produtos de Dados analíticos sob responsabilidade dos times de domínio que conhecem a semântica e restrições de PII, apoiados por uma plataforma self-serve e sidecars automatizados de políticas. *(Elimina gargalos de times centrais de ETL, perda de contexto de domínio e violações acidentais de privacidade comuns em lakes/warehouses centralizados.)*
- **Desacople DPQs Assincronamente de Transações Operacionais:** Sempre conecte serviços operacionais aos seus DPQs cooperadores usando comunicação assíncrona com consistência eventual (padrões Parallel ou Anthology), nunca transações ACID síncronas. *(Garante que pipelines analíticos pesados ou quedas de DPQs nunca degradem latência, escalabilidade ou disponibilidade de serviços operacionais voltados ao cliente.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 14-1 (p. 409) — Estrutura de um Data Product Quantum (Quanta Cooperativos)

- **O que mostra:** Dentro de uma única fronteira de Domínio (PDF p. 409), dois Quanta Cooperativos operacionalmente independentes coexistem: Service Alpha (código de domínio + banco operacional) ligado assincronamente (seta pontilhada) ao Alpha Data Product Quantum (código analítico + banco analítico), que expõe portas com setas tracejadas para Agregadores e outros DPQs.
- **Insight central:** Dados operacionais e analíticos vivem em quanta separados (isolando cargas e falhas) enquanto permanecem dentro da mesma fronteira de propriedade de Domínio.

```text
+--- Domain Boundary (Owned by Domain Team) ---------------------------+
|                                                                      |
|  <---(async/SQL)--- [ Alpha Data Product Quantum ] (Analytical)      |
|  (to Aggregator     | [domain analytical code]   |                   |
|   & other DPQs)     |       [Analytical DB]      |                   |
|                     +-------------+--------------+                   |
|                                   ^                                  |
|                Cooperative Quanta | (async + eventual consistency)   |
|                                   |                                  |
|                     +-------------+--------------+                   |
|                     | [ Service Alpha ]          | (Operational)     |
|                     | [domain OLTP code]         |                   |
|                     |       [Operational DB]     |                   |
|                     +----------------------------+                   |
+----------------------------------------------------------------------+
```

### Exemplos Práticos e Casos de Uso

#### Data Product Quantum de ML Experts Supply + Fitness Functions Automatizadas de Qualidade

- **Cenário:** Os cientistas de dados da Penultimate Electronics precisam de recomendações diárias de oferta regional de especialistas treinadas com chamados, perfis e pesquisas sem criar jobs ETL monolíticos frágeis nem enviesar modelos com dados diários parciais.
- **Implementação:** Componha um Experts Supply DPQ sob medida assinando assincronamente Tickets DPQ, User Maintenance DPQ e Survey DPQ, governado por um ADR de dia-completo-ou-nenhum e duas fitness functions automatizadas (monitor de lacunas de timestamp + Contrato Guiado pelo Consumidor).

```text
DATA MESH TOPOLOGY — EXPERTS SUPPLY DPQ (Figure 14-4)
  [Tickets DPQ (Aggregate)] --------+
  [User Maintenance DPQ (Daily)] ---+--(async loose contracts)--> [Experts Supply DPQ]
  [Survey DPQ (Event log)] ---------+                             ├── ML Supply Model
                                                                  └── Policy Sidecar (PII/ACL)

AUTOMATED FITNESS FUNCTIONS (ADR p. 397):
  1. Complete Daily Snapshot Check:
     if (maxGapBetweenConsecutiveEvents(day) > 60_seconds) markDayAsExempt(day);
  2. Consumer-Driven Contract Test (in Ticket DPQ CI):
     Verify required ticket resolution fields remain intact as Ticket Domain evolves.
```

- **Resultado:** Cientistas de dados recebem recomendações diárias confiáveis, em conformidade de privacidade e prontas para ML enquanto times operacionais de chamados evoluem esquemas internos sem medo.

### Como Aplicar

1. Avalie se sua arquitetura é monolítica/pequena (onde um Warehouse ou Lake simples pode bastar) ou microsserviços distribuídos com vários times de domínio (onde Data Mesh compensa).
2. Estabeleça os 4 pilares incrementalmente: designe Donos de Produtos de Dados por Domínio, ofereça plataforma self-serve de descoberta/armazenamento e forme um grupo de governança federada com jurídico/segurança.
3. Anexe DPQs Alinhados à Origem aos serviços operacionais usando feeds estritamente assíncronos e eventualmente consistentes (Parallel/Anthology).
4. Construa DPQs Agregadores e Sob Medida para casos cross-domain de BI e ML usando contratos flexíveis.
5. Governe cada DPQ com sidecars de políticas da plataforma (PII, controle de acesso), monitores de completude de dados e testes de Contratos Guiados pelo Consumidor.

- **Onde usar:** Arquiteturas distribuídas multi-domínio e organizações com microsserviços enfrentando pipelines ETL centrais frágeis, data lakes obsoletos, risco de PII e gargalos de agilidade em ML/BI.
- **Quando evitar:** Evite Data Mesh em startups pequenas com time único monolítico sem capacidade de engenharia de plataforma, ou onde consistência síncrona em tempo real entre OLTP e OLAP seja obrigatória.
- **Verificação:** Cada DPQ é descobrível na plataforma self-serve, desacoplado assincronamente de transações OLTP, aplica políticas federadas de PII/ACL via sidecar e passa em verificações de completude e CDC.

### Trade-Offs e Decisões de Engenharia

- **Data Warehouse vs. Data Lake vs. Data Mesh** Data Warehouses brilham em BI SQL estruturado sobre monólitos relacionais estáveis, mas quebram sob evolução rápida distribuída; Data Lakes aceleram ingestão bruta para ML ao custo de pântanos de descoberta/PII; Data Mesh alinha propriedade analítica aos domínios de microsserviços com governança federada, ao custo de investimento em plataforma self-serve, coordenação de contratos DPQ e consistência eventual.
- **Isentar Dias Incompletos vs. Treinar Modelos de ML em Snapshots Analíticos Parciais** Isentar dias incompletos evita distorção silenciosa de tendências em modelos preditivos, mas degrada a acurácia se indisponibilidades na origem causarem muitos dias isentos — tornando fitness functions de completude essenciais.

### Arquiteturas de Dados Analíticos: Data Warehouse vs. Data Lake vs. Data Mesh (Capítulo 14)

| Dimensão | Data Warehouse | Data Lake | Data Mesh |
| --- | --- | --- | --- |
| Particionamento e Propriedade | Centralizado, particionado tecnicamente (time central BI/DBA) | Centralizado, particionado tecnicamente (time central de dados) | Descentralizado, particionado por domínio (times de domínio) |
| Paradigma de Ingestão | ETL proativo -> Star Schema único desnormalizado | ELT reativo -> snapshots brutos/colunares transformados sob demanda | DPQs cooperativos servidos como produtos via eventos/APIs assíncronos |
| Aderência a Microsserviços e ML | Baixa (ETL frágil quebra com mudanças de schema; rígido para ML) | Moderada (bom dado bruto para ML, mas descoberta e qualidade sofrem) | Excelente (alinhamento nativo de domínio para DPQs de BI e ML) |
| PII e Governança | Coordenação manual entre times de domínio e warehouse | Alto risco de PII ao despejar dados brutos e cruzá-los ad hoc | Governança computacional federada via sidecars de políticas embutidos |
| Principal Trade-Off | Fragilidade de integração, alto custo, flexibilidade limitada | Descoberta difícil, pipelines obsoletos, limpeza jogada ao consumidor | Exige plataforma self-serve, contratos de DPQ e consistência eventual |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Rodar Queries Analíticas Contra Bancos Operacionais de Microsserviços: Congelar sistemas OLTP (como os relatórios diurnos da Sysops Squad) ou violar contextos delimitados.
- Acoplar DPQs Sincronamente a Transações Operacionais: Transformar atualizações analíticas em bloqueadores síncronos que destroem a disponibilidade OLTP.
- Despejar Dados Brutos Sem Catálogo em um Lake Sem Governança de PII: Criar um pântano de dados que viola privacidade e em que ninguém confia.
- Armadilha de LLM — Conectar Pipelines de IA/ML Direto a Réplicas Operacionais Sem Contratos de Dados: Agentes e pipelines de IA ligados diretamente a tabelas operacionais quebram silenciosamente a cada refatoração de esquema em vez de consumir Produtos de Dados analíticos versionados e governados por contrato.

### Conexões no Quadro Geral

- **ai-engineering** (Data Engineering, Training/Eval Datasets & RAG Pipelines): O Data Product Quantum do Data Mesh (com fitness functions de completude e CDCs) fornece a fundação arquitetural exata necessária para datasets confiáveis e seguros de ML e IA no AIE.
- **fundamentos-arq** (Domain vs. Technical Partitioning): Estende o princípio de particionamento por domínio do FSA2 dos serviços operacionais para o plano de dados analíticos, explicando por que Warehouses e Lakes travam em organizações modernas.

---

## Cap. 15: Construa Sua Própria Análise de Trade-Offs

- **Livro:** Arquitetura de Software: As Partes Difíceis (SAHP)
- **Parte:** II · Juntando as Coisas Novamente
- **Páginas:** pp. 399–418 (PDF pp. 417–436)
- **Foco:** Playbook de Análise Própria de Trade-Offs
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts#build-your-own-trade-off-analysis

> **Ideia central:** Como todo problema arquitetural é único, arquitetos precisam dominar a construção de análises próprias de trade-offs: desembaraçar dimensões acopladas, analisar pontos de acoplamento iterativamente, comparar opções qualitativas MECE, escapar da Armadilha Fora de Contexto modelando cenários concretos do domínio, apresentar o ponto essencial aos stakeholders e rejeitar evangelismo de bala de prata atuando como árbitro objetivo de trade-offs.

### Mapa de Seções

- **15.1 · Encontrando Dimensões Entrelaçadas, Analisando Acoplamento e Avaliando Trade-Offs:** Aplica o motor de trade-offs em 3 etapas a problemas inéditos: (1) Encontrar dimensões entrelaçadas construindo um inventário de acoplamento estático (SO/contêineres, deps transitivas, persistência, integrações de bootstrap, infra de mensageria) e identificando quais variáveis amplificam mudanças; (2) Analisar pontos de acoplamento modelando topologias leves independentemente antes de consolidar em uma matriz comparativa (como a Tabela 15-2 das 8 sagas, revelando a correlação inversa direta entre acoplamento e escalabilidade/responsividade); (3) Avaliar trade-offs iterativamente — fixar uma escolha fundamental (como síncrono vs. assíncrono) restringe escolhas seguintes até restar apenas design.
  - Avalie cada opção candidata independentemente ANTES de montar a matriz comparativa consolidada para evitar viés.
  - Maior acoplamento exibe correlação inversa direta com escalabilidade/elasticidade e responsividade/disponibilidade.
  - Quando as dimensões estruturais entrelaçadas são resolvidas por modelagem iterativa 'e se', o que resta é design.
- **15.2 · Análise Qualitativa, Listas MECE e Escapando da Armadilha Fora de Contexto:** Benchmarks quantitativos exatos raramente existem entre arquiteturas distintas, exigindo excelência em análise qualitativa disciplinada (complementada por spikes/testes focados para transformar especulação em engenharia). As opções precisam formar uma lista MECE — Mutuamente Exclusivas (não compare uma fila simples a um ESB inteiro) e Coletivamente Exaustivas (não omita opções modernas como Kafka). Mais criticamente, escape da Armadilha Fora de Contexto (Figuras 15-2 a 15-4): fora de contexto, Biblioteca Compartilhada vence Serviço Compartilhado por 5 a 3 — mas adicionar o contexto real ('4 linguagens poliglotas + alta volatilidade; performance e tolerância a falhas NÃO são prioridades') inverte o vencedor imediatamente para Serviço Compartilhado!
  - Nunca conte sinais verdes sem peso em uma tabela genérica de prós/contras — os pesos do contexto invertem totalmente o vencedor.
  - MECE evita comparações maçãs-com-laranjas e pontos cegos para opções novas do ecossistema.
  - Estreitar para o contexto exato do problema simplifica drasticamente o design eliminando opções irrelevantes.
- **15.3 · Modelando Casos Relevantes do Domínio e Preferindo o Ponto Essencial:** Modelar cenários concretos do domínio expõe pontos de virada que listas genéricas escondem. Comparando um Payment Service único vs. um serviço por meio de pagamento: Cenário 1 (atualizar cartão) e Cenário 2 (adicionar pontos) favorecem serviços separados — até que o Cenário 3 (cliente divide 1 compra entre Cartão + Vale-Presente + Pontos) revela latência de orquestração e custo de consistência, resumindo a escolha em 'Performance & Consistência vs. Extensibilidade & Agilidade'. Da mesma forma, ao apresentar aprovação de cartão Síncrona vs. Assíncrona (Tabela 15-3), remova jargão técnico e entregue aos stakeholders uma pergunta essencial: 'Garantir início imediato da aprovação vs. responsividade e tolerância a falhas?'
  - Sempre modele o cenário de domínio mais difícil com múltiplas entidades (como pagamento dividido), não apenas CRUDs fáceis.
  - Não afogue executivos em evidências técnicas excessivas — destile a análise em um trade-off de negócio claro e direto.
- **15.4 · Evitando Óleo de Cobra e Evangelismo (Pub/Sub vs. Ponto-a-Ponto e Armadilha do Monorepo):** Evangelismo amplia vantagens e esconde desvantagens — um luxo que arquitetos não podem se permitir. Quando um evangelista insiste 'Sempre use um único tópico Pub/Sub por extensibilidade' (adicionando Bid History a um tópico de lances, Fig 15-11), modelar cenários reais expõe três falhas ocultas: contrato único forçando stamp coupling, exposição excessiva de PII/segurança a todos os assinantes e autoscaling acoplado. Filas Ponto-a-Ponto individuais (Fig 15-12) restauram contratos heterogêneos, segurança granular e escala operacional independente — trocando facilidade de adicionar novos consumidores (Tabela 15-4). Igualmente, quando um fã fervoroso de Monorepo tenta forçar um arquiteto a defender o polo oposto, recuse a polarização: traga de volta aos trade-offs, adote com métricas e adicione fitness functions de CI para impedir acoplamento acidental. Epílogo: testes transformam especulação qualitativa em engenharia real.
  - Nunca deixe evangelistas forçarem você a virar o polo oposto — sempre reenquadre debates em trade-offs explícitos + fitness functions.
  - Tópicos Pub/Sub trocam contratos heterogêneos, segurança granular e autoscaling independente de filas por extensibilidade de consumidores.
  - Testes automatizados e spikes focados convertem hipóteses arquiteturais qualitativas em fatos quantitativos de engenharia.

### Fundamentação Teórica

Cada capítulo deste livro cumpriu um duplo propósito: resolver uma parte difícil concreta da arquitetura distribuída enquanto treina uma disciplina generalizável de tomada de decisão. O Capítulo 15 cristaliza essa meta-habilidade em uma metodologia replicável para problemas inéditos sobre os quais ninguém escreveu ainda: revelar dimensões entrelaçadas via mapas de acoplamento estático/dinâmico, construir conjuntos de opções MECE (sem sobreposição e sem lacunas), avaliar opções independentemente antes de compará-las em matriz qualitativa e refinar decisões iterativamente.

Duas armadilhas cognitivas descarrilam até arquitetos seniores: a Armadilha Fora de Contexto e o Evangelismo de Bala de Prata. Tabelas genéricas de prós/contras sem peso enganam porque uma opção que perde de 3 a 5 no abstrato pode vencer decisivamente quando as restrições reais da organização (stack poliglota, alta volatilidade, SLA relaxado de latência) pesam as linhas principais. Da mesma forma, modelar cenários concretos do domínio — como pagamento dividido entre múltiplos meios ou adicionar um assinante de histórico a um tópico de lances — perfura rapidamente o hype e expõe penalidades ocultas de acoplamento, segurança ou escala.

Por fim, a arquitetura só tem sucesso mediante comunicação e verificação. Destilar matrizes técnicas extensas em um único trade-off essencial capacita stakeholders de negócio a fazer escolhas estratégicas embasadas, enquanto substituir debates ideológicos (como Monorepo vs. Polyrepo) por adoção experimental acompanhada de fitness functions automatizadas e testes transforma trade-offs qualitativos em engenharia de software verificável.

### Princípios e Regras

- **Pese Trade-Offs Estritamente Dentro do Contexto do Domínio (MECE + Cenários):** Garanta que as opções candidatas sejam MECE, modele pelo menos 3 cenários concretos do domínio (incluindo casos complexos multi-entidade) e pondere critérios estritamente pelo contexto real do sistema. *(Evita a Armadilha Fora de Contexto e revela penalidades ocultas de workflow, segurança e acoplamento operacional antes do código começar.)*
- **Seja o Árbitro Objetivo de Trade-Offs, Nunca um Evangelista:** Recuse polarização em tecnologias da moda; exija que toda proposta nomeie seus pontos negativos, destile o ponto essencial para stakeholders e proteja os riscos aceitos com fitness functions automatizadas e testes. *(Nada em arquitetura de software é só positivo; proteger pontos fracos com testes transforma batalhas de opinião em engenharia empírica.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 15-4 (p. 425) — A Armadilha Fora de Contexto: Invertendo o Vencedor Com Base no Contexto Real

- **O que mostra:** Compara Biblioteca Compartilhada vs. Serviço Compartilhado em 8 critérios (PDF p. 425). Fora de contexto, Biblioteca vence 5/8 linhas. Quando o arquiteto adiciona o contexto real ('poliglota em 4 linguagens + alta volatilidade; performance e tolerância a falhas NÃO são prioridades'), as 2 primeiras linhas destacadas invertem o vencedor para Serviço Compartilhado.
- **Insight central:** Scorecards genéricos mentem porque critérios arquiteturais nunca têm pesos iguais; capturar o contexto real técnico e de negócio é metade da solução arquitetural.

```text
  GENERIC TABLE (Out of Context -> Library wins 5 vs 3!)
  +------------------------+----------------+----------------+
  | Criterion              | Shared Library | Shared Service |
  +------------------------+----------------+----------------+
  | Heterogeneous code  << |       X        |       ✓        | <-- REAL CONTEXT:
  | High code volatility<< |       X        |       ✓        | 4 languages + high churn!
  | Ability to version     |       ✓        |       X        | (Perf & FT not critical)
  | Dependency management  |       X        |       ✓        |
  | Overall change risk    |       ✓        |       X        |
  | Performance            |       ✓        |       X        |
  | Fault tolerance        |       ✓        |       X        |
  | Scalability            |       ✓        |       X        |
  +------------------------+----------------+----------------+
  WITH CONTEXT APPLIED => WINNER FLIPS TO: [ Shared Service ]!
```

### Exemplos Práticos e Casos de Uso

#### Des-Evangelismo Baseado em Cenários: Tópico Pub/Sub vs. Filas Ponto-a-Ponto em Lances

- **Cenário:** Um arquiteto evangeliza adicionar um novo consumidor Bid History a um tópico Pub/Sub existente junto com Bid Capture, Bid Tracking e Bid Analytics ('sempre use pub/sub por extensibilidade!').
- **Implementação:** Modele ambas as topologias sob restrições reais do domínio (contratos distintos, visibilidade de PII, autoscaling independente por profundidade de fila para Capture/Tracking vs. History/Analytics) e destile o trade-off essencial para stakeholders (Tabela 15-4).

```text
SCENARIO MODELING — BIDDING MESSAGING TOPOLOGY (Figs 15-11 & 15-12)

Option A: Single Pub/Sub Topic
  [Bid Producer] --> ((Bid Topic)) ==> {Capture, Tracking, Analytics, History}
  + Extensible (drop-in new consumers)
  - Single forced contract (stamp coupling), PII broadcast to all, coupled autoscaling

Option B: Individual Point-to-Point Queues
  [Bid Producer] --> ((Capture Q))   --> [Bid Capture]   (autoscale on queue depth!)
                 --> ((Tracking Q))  --> [Bid Tracking]  (strict minimal contract)
                 --> ((Analytics Q)) --> [Bid Analytics] (PII stripped!)
                 --> ((History Q))   --> [Bid History]
  + Heterogeneous contracts, granular PII security, independent operational scaling
  - Producer must update wiring when adding new consumer

BOTTOM LINE FOR STAKEHOLDERS:
  "Which matters more: effortless consumer extensibility (Pub/Sub) OR per-consumer
   contracts, PII isolation, and independent autoscaling (Point-to-Point)?"
```

- **Resultado:** Substitui dogma de bala de prata por um trade-off objetivo e compreensível para stakeholders, ancorado em segurança e comportamento operacional reais.

### Como Aplicar

1. Inventarie pontos de acoplamento estático e dinâmico para revelar todas as dimensões entrelaçadas na decisão.
2. Construa uma lista MECE de opções arquiteturais candidatas (verifique zero sobreposição de categoria e zero alternativas modernas ausentes).
3. Avalie cada opção independentemente frente às características arquiteturais relevantes e depois monte uma matriz qualitativa comparativa.
4. Modele 3+ cenários concretos do domínio (incluindo casos complexos multi-entidade, segurança e falha) para escapar da Armadilha Fora de Contexto.
5. Destile a matriz em uma pergunta essencial de trade-off de 1–2 frases para stakeholders de negócio, registre o ADR e adicione fitness functions/testes automatizados para proteger os pontos fracos aceitos.

- **Onde usar:** Qualquer decisão arquitetural inédita, consequente ou polêmica (topologia de mensageria, estratégia de repositório, plataforma de dados, divisão de serviços, nuvem) sem receita pronta.
- **Quando evitar:** Evite matrizes pesadas de cenários e apresentações formais a stakeholders para escolhas locais triviais e facilmente reversíveis de design.
- **Verificação:** O ADR resultante contém alternativas MECE, >=3 cenários concretos do domínio, um ponto essencial em 1 frase para stakeholders, desvantagens explicitamente aceitas e ao menos um teste/spike ou fitness function validando a premissa mais arriscada.

### Trade-Offs e Decisões de Engenharia

- **Filas Ponto-a-Ponto vs. Tópicos Publish-and-Subscribe** Pub/Sub maximiza extensibilidade de consumidores (novos assinantes entram sem alterar o produtor), mas acopla consumidores a um contrato único, expõe todos os campos/PII e impede autoscaling por profundidade de fila por consumidor. Ponto-a-Ponto habilita contratos heterogêneos, filtragem rígida de PII e escala independente ao custo de ajustar o produtor a cada novo consumidor.
- **Análise em Matriz Qualitativa vs. Spikes Quantitativos e Testes** Matrizes qualitativas estreitam rapidamente espaços amplos de decisão entre arquiteturas incomparáveis sem construir sistemas inteiros, enquanto spikes focados e testes automatizados convertem premissas qualitativas críticas (como latência, vazão ou deriva de acoplamento) em evidência quantitativa objetiva de engenharia.

### Seis Técnicas Práticas para Construir Sua Própria Análise de Trade-Offs (Capítulo 15)

| Técnica | Mecanismo Central | Modo de Falha que Previne | Entregável Concreto |
| --- | --- | --- | --- |
| 1. Matriz Qualitativa + Avaliação Isolada | Avaliar cada opção sozinha em acoplamento/complexidade/escala e depois unir | Viés de confirmação e achismo ad hoc | Matriz comparativa consolidada (como Tabela 15-2) |
| 2. Listas de Opções MECE | Garantir alternativas Mutuamente Exclusivas e Coletivamente Exaustivas | Comparações maçãs-com-laranjas e omissão de opções modernas | Lista limpa e sem sobreposição de arquiteturas candidatas |
| 3. Escapar da Armadilha Fora de Contexto | Ponderar critérios estritamente pelas restrições reais da organização | Escolher vencedor errado via tabelas genéricas sem peso | Scorecard ponderado pelo contexto (Fig 15-4) |
| 4. Modelar Casos Relevantes do Domínio | Percorrer cenários concretos de mudança/workflow em cada topologia | Ignorar pontos de virada multi-entidade/erro (ex.: pagamento dividido) | 3+ diagramas anotados de cenários do domínio por opção |
| 5. Ponto Essencial Acima de Excesso de Dados | Destilar tabelas técnicas em 1 bifurcação clara de resultado de negócio | Afogar stakeholders não técnicos em jargão complexo | Pergunta executiva de trade-off em 1 frase + ADR |
| 6. Anti-Evangelismo + Fitness Functions | Recusar polarização; adotar com métricas, spikes e guardrails de CI | Hype de bala de prata e erosão arquitetural sem monitoramento | Plano experimental + fitness functions automatizadas no CI |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Scorecard Fora de Contexto: Contar pontos brutos de uma comparação genérica de blog sem ponderar pela stack real, volatilidade e prioridades de SLA do seu time.
- Comparações Espantalho Não-MECE: Comparar uma fila leve contra uma suíte ESB inteira (ou omitir Kafka/streaming moderno) para enviesar o resultado.
- Debates Polarizados de Oposição: Deixar um evangelista de framework/monorepo forçar você a defender o extremo oposto em vez de analisar trade-offs e adicionar fitness functions.
- Armadilha de LLM — Listas Genéricas de Prós/Contras Sem Peso de Contexto: Por padrão, LLMs emitem listas simétricas fora de contexto e recomendam hype popular ('use Kafka + microsserviços'), a menos que sejam instruídos a construir opções MECE, modelar cenários concretos do domínio e ponderar trade-offs pelas restrições reais do usuário.

### Conexões no Quadro Geral

- **fundamentos-arq** (Presenting Architecture Decisions & Avoiding Buzzword-Driven Design): Completa os capítulos de comunicação e negociação do FSA2 com destilação executiva do ponto essencial, listas MECE e técnicas anti-evangelismo.
- **ai-engineering** (Evaluation-Driven Engineering Over Hype): O insight do epílogo — usar testes objetivos para transformar especulação qualitativa em engenharia quantitativa — espelha diretamente a metodologia guiada por avaliações do AIE para escolher modelos, RAG e fine-tuning.
- **pragmatic-programmer** (Critical Thinking, Tracer Bullets & Empirical Spikes): Ecoa o ceticismo do Pragmatic Programmer contra balas de prata e a confiança em protótipos/testes empíricos rápidos para validar premissas arquiteturais.

---
