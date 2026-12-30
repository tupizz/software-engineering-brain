# Princípios e Conceitos Fundamentais de Engenharia de Software

> 56 princípios duradouros extraídos de 6 livros fundamentais.

## Primeira Lei: Tudo É um Trade-Off (+ Corolários 1 e 2) (FSA2)

Toda escolha arquitetural carrega ganhos e perdas concorrentes; se parece não haver trade-off você apenas ainda não o encontrou, e a análise precisa ser refeita sempre que o contexto mudar.

## Segunda Lei: O Porquê Importa Mais que o Como (FSA2)

Preservar a justificativa contextual e os trade-offs ponderados em ADRs evita debates repetitivos (Dia da Marmota), decisões fora de contexto e regressões acidentais anos depois.

## Terceira Lei: Decisões Existem em um Espectro Entre Extremos (FSA2)

A maioria das decisões arquiteturais forma contínuos não binários — arquitetura vs. design, monólito vs. microsserviços, payloads por chave vs. por dados — definidos por trade-offs significativos em cada opção.

## Busque a Arquitetura Menos Pior (FSA2)

Limite as características arquiteturais direcionadoras ao menor conjunto crítico (~7 máx., Top 3 sem ordem) e itere em vez de criar arquiteturas genéricas pesadas que afundam como o Vasa.

## Automatize a Governança Contínua com Funções de Aptidão (FSA2)

Proteja invariantes arquiteturais 'importantes, porém não urgentes' — modularidade, isolamento de camadas, zero ciclos, latência, limites de memória — automaticamente no CI/CD e em produção.

## Delimite '-ilidades' pelo Quantum Arquitetural e Particione pelo Eixo de Mudança (FSA2)

Só pague o imposto das 11 falácias distribuídas quando '-ilidades' operacionais divergentes exigirem múltiplos quanta independentes; comece com Monólito Modular ou Baseada em Serviços quando um ou poucos quanta bastarem.

## Alinhe Todas as 9 Interseções por Meio de Liderança Colaborativa (FSA2)

A arquitetura só vence quando implementação, infraestrutura, dados, práticas de engenharia, equipes, padrões corporativos, negócio e IA generativa se alinham via Liderança Elástica, Risk Storming e os 4 Cs.

## Busque a Combinação Menos Pior de Trade-Offs (SAHP)

Todo problema arquitetural não trivial é único e sem boa prática universal; arquitetos têm sucesso ao desembaraçar dimensões, analisar acoplamento e otimizar a combinação menos pior de características concorrentes para um contexto específico.

## Use Quanta Arquiteturais para Medir o Desacoplamento Real (SAHP)

Um quantum arquitetural — artefato implantável independentemente com alta coesão funcional, alto acoplamento estático e acoplamento dinâmico síncrono — revela pontos ocultos de acoplamento como bancos compartilhados, mediadores centrais ou UIs monolíticas que colapsam topologias distribuídas em um único quantum.

## Governe Decisões Arquiteturais com ADRs e Fitness Functions (SAHP)

Documente o 'porquê' em ADRs concisos (Contexto, Decisão, Consequências) e transforme invariantes estruturais e operacionais em fitness functions contínuas e automatizadas em pipelines de CI/CD para que entregas urgentes nunca corroam silenciosamente os limites arquiteturais.

## Construa Serviços a Partir de Componentes, Não Classes — e Use Arquitetura Baseada em Serviços como Degrau (SAHP)

Nunca decomponha um monólito 'uma mordida de cada vez' de forma improvisada; verifique a decomponibilidade pelas métricas da Sequência Principal, achate e alinhe componentes em domínios primeiro e considere a arquitetura baseada em serviços antes de assumir toda a sobrecarga de dados e orquestração de microsserviços.

## Trate Dados Operacionais e Analíticos como Preocupações Arquiteturais de Primeira Classe (SAHP)

Colocar bancos de dados dentro de contextos delimitados transforma propriedade de esquema, joins entre tabelas, transações ACID, persistência poliglota, padrões de leitura e Data Products analíticos em trade-offs arquiteturais centrais que ditam diretamente os limites dos serviços.

## Equilibre Desintegradores e Integradores de Granularidade (SAHP)

O tamanho de um serviço nunca é uma constante universal; divida serviços quando escopo, volatilidade, escalabilidade, tolerância a falhas, segurança ou extensibilidade exigirem separação, e mantenha-os consolidados quando transações ACID, excesso de comunicação de workflow, código compartilhado ou relações fortes de dados dominarem.

## Navegue Comunicação, Consistência e Coordenação como um Espaço 3D de Trade-Offs (SAHP)

Em workflows distribuídos e sagas, comunicação síncrona vs. assíncrona, consistência atômica vs. eventual e coordenação orquestrada vs. coreografada exercem atração mútua, formando 8 padrões distintos de sagas cujos contratos e máquinas de estado devem refletir os modos reais de falha do domínio.

## Evite a Armadilha Fora de Contexto Modelando Cenários Concretos do Domínio (SAHP)

Listas genéricas de prós e contras falham porque trade-offs arquiteturais se invertem conforme cenários concretos de negócio, frequência de mudança e prioridades operacionais; sempre construa opções MECE, modele casos relevantes do domínio e apresente o trade-off essencial com clareza, sem evangelismo tecnológico.

## Desenvolvimento Orientado a Avaliações (EDD) (AIE)

Defina critérios mensuráveis de avaliação, rubricas de pontuação, limiares de utilidade e mapeamento para métricas de negócio antes de investir pesado em prompts, RAG ou finetuning; uma aplicação em produção sem avaliação é pior do que uma nunca publicada.

## Inversão de Fluxo Produto → Dados → Modelo (AIE)

Como foundation models estão prontos via APIs, comece construindo e validando o produto rapidamente, investindo em datasets proprietários e finetuning apenas depois que o uso real comprovar o valor do caso de uso.

## Projete em Torno da Natureza Probabilística (AIE)

Foundation models amostram de distribuições de probabilidade, tornando inconsistência e alucinação intrínsecas; controle a variância sistematicamente com temperatura, amostragem restrita, computação em tempo de teste, cache e pós-processamento defensivo.

## Suba a Escada de Adaptação Gradualmente (AIE)

Esgote engenharia de prompts e construção de contexto (RAG) antes de alterar pesos do modelo; use RAG para fornecer fatos externos dinâmicos e finetuning para mudar formato, estilo, conformidade estrutural ou raciocínio especializado.

## Qualidade e Diversidade de Dados Superam Volume Bruto (AIE)

Um dataset pequeno, rigorosamente deduplicado, diverso e bem formatado rotineiramente supera um corpus massivo e ruidoso em finetuning e pós-treinamento — tornando inspeção e síntese de dados um trabalho de altíssima alavancagem.

## Otimize Prefill (Computação) e Decode (Largura de Banda) Separadamente (AIE)

A inferência de transformers tem dois gargalos distintos: o prefill paralelo é limitado por computação (governa TTFT), enquanto o decode autoregressivo sequencial é limitado por largura de banda de memória (governa TPOT/ITL); otimizações eficazes atacam cada fase explicitamente.

## Adicione Camadas à Arquitetura de IA Progressivamente (AIE)

Comece com um pipeline direto de consulta ao modelo e adicione complexidade apenas para resolver dores medidas: (1) construção de contexto, (2) guardrails de entrada/saída, (3) roteador e gateway de modelos, (4) cache exato/semântico e (5) ações de escrita agênticas.

## Transforme Interações Naturais em um Flywheel de Dados (AIE)

Botões explícitos de curtir/não curtir geram sinais esparsos e enviesados; capture feedback conversacional implícito (interrupções precoces, regenerações, reformulações, edições, taxas de aceitação) para diagnosticar falhas e curar dados continuamente.

## 1. A complexidade é incremental: cuide dos pequenos detalhes (APOSD)

Sistemas raramente colapsam por um único erro catastrófico; eles se afogam em centenas de pequenas dependências e obscuridades, exigindo tolerância zero à complexidade desnecessária em cada mudança.

## 2. Código que funciona não é suficiente (APOSD)

Seu objetivo principal não é apenas entregar código que funciona hoje, mas produzir uma estrutura limpa de longo prazo que também funciona e acelera extensões futuras.

## 3. Faça pequenos investimentos contínuos para melhorar o design do sistema (APOSD)

Invista cerca de 10–20% do tempo de desenvolvimento continuamente em exploração proativa de design e refatoração reativa, em vez de design cascata massivo no início ou programação tática sem investimento.

## 4. Módulos devem ser profundos (APOSD)

Maximize a razão entre funcionalidade oculta (benefício) e complexidade de interface (custo), encapsulando mecanismos ricos atrás de abstrações simples e estreitas.

## 5. Interfaces devem tornar o uso mais comum o mais simples possível (APOSD)

Forneça padrões automáticos sensatos para que chamadores típicos obtenham o comportamento certo sem sequer saber da existência de opções raras, relegando sobrescritas a mecanismos separados.

## 6. Uma interface simples importa mais do que uma implementação simples (APOSD)

Todo módulo tem muito mais usuários e pontos de chamada do que implementadores, portanto absorver complexidade interna extra para manter o contrato externo simples reduz a complexidade total do sistema.

## 7. Módulos de propósito geral são mais profundos (APOSD)

Projete módulos de forma 'moderadamente genérica' — implementando a funcionalidade necessária hoje atrás de uma interface mais limpa e genérica que oculta detalhes dos casos de uso superiores.

## 8. Separe código de propósito geral de código de propósito específico (APOSD)

Mantenha mecanismos gerais livres de políticas específicas de aplicação, empurrando a especialização para cima nas funcionalidades de alto nível ou para baixo em drivers e objetos de ação plugáveis.

## 9. Camadas diferentes devem ter abstrações diferentes (APOSD)

Cada camada arquitetural ou de pilha de chamadas deve introduzir uma abstração genuinamente nova, em vez de repetir assinaturas por meio de métodos pass-through, decorators rasos ou variáveis pass-through.

## 10. Puxe a complexidade para baixo (APOSD)

Trate a complexidade inevitável relacionada internamente dentro do módulo em vez de empurrá-la para os chamadores por meio de exceções, APIs de baixo nível incômodas ou parâmetros de configuração.

## 11. Elimine erros por definição (APOSD)

Reduza pontos de tratamento de exceções redefinindo a semântica das operações para que casos de borda sejam casos normais válidos, mascarando erros em níveis baixos, agregando tratadores no topo ou encerrando limpo em falhas irrecuperáveis.

## 12. Projete duas vezes (APOSD)

Ninguém acerta o design de software complexo na primeira tentativa; esboce pelo menos dois designs radicalmente diferentes, compare trade-offs explicitamente e escolha o mais limpo ou sintetize uma terceira opção superior.

## 13. Comentários devem descrever o que não é óbvio no código (APOSD)

Nunca repita o código no mesmo nível de detalhe; use comentários de nível mais baixo para dar precisão (unidades, inclusividade, invariantes, posse) e comentários de nível mais alto para oferecer intuição e definir abstrações antes de codificar.

## 14. Software deve ser projetado para facilidade de leitura, não de escrita (APOSD)

Invista esforço extra na escrita em nomes precisos, structs dedicadas de retorno em vez de contêineres genéricos como Pair/Tuple, convenções consistentes e espaços em branco claros para que leitores entendam o código numa leitura rápida.

## 15. Os incrementos do desenvolvimento de software devem ser abstrações, não funcionalidades (APOSD)

Adie o design de uma abstração até que uma funcionalidade precise dela, mas quando precisar, projete toda a abstração de forma coesa em vez de remendar fragmentos por funcionalidade como interpretações ingênuas de Ágil ou TDD podem incentivar.

## 16. Separe o que importa do que não importa e enfatize o que importa (APOSD)

Exercite o bom gosto em engenharia encontrando conceitos de alta alavancagem, minimizando o que chamadores precisam saber, enfatizando abstrações e caminhos críticos de performance por proeminência/centralidade e ocultando todo o resto.

## ETC — Mais Fácil de Mudar (Dica 14) (PRAG)

Bom design é mais fácil de mudar do que design ruim — todo outro princípio (DRY, ortogonalidade, desacoplamento, nomeação) é um caso especial de ETC; quando a mudança for imprevisível, torne os módulos substituíveis.

## DRY — Fonte Única de Conhecimento (Dica 15) (PRAG)

Cada pedaço de conhecimento de domínio deve ter uma representação única e autoritativa — algo distinto de semelhança textual coincidente entre regras independentes.

## Não Conviva com Janelas Quebradas (Dica 5) (PRAG)

Corrija designs ruins, decisões erradas, nomes enganosos e gambiarras assim que encontrá-los — ou isole-os explicitamente — antes que a apatia contagiosa acelere a entropia.

## Ortogonalidade, Diga-Não-Pergunte e Zero Imposto de Herança (Dicas 17, 45, 51–54) (PRAG)

Elimine efeitos entre componentes não relacionados erradicando globais/acidentes de trem e substituindo herança de classes por interfaces, delegação, mixins e pipelines de dados.

## Balas Traçantes e Passos Pequenos com Feedback (Dicas 20, 21, 42) (PRAG)

Use protótipos descartáveis para aprender barato, construa fatias traçantes finas e permanentes de ponta a ponta cedo e nunca ultrapasse os faróis do seu feedback.

## Design por Contrato, Falhe Cedo e Asserções Vivas (Dicas 37–39) (PRAG)

Defina pré-condições, pós-condições e invariantes explícitos; falhe cedo antes de corromper dados; mantenha asserções sem efeitos colaterais ligadas em produção.

## Quebre Acoplamento Temporal e Elimine Estado Mutável Compartilhado (Dicas 56–60) (PRAG)

Analise fluxos para paralelizar esperas e tarefas independentes, e evite estado compartilhado frágil com locks adotando Atores/Processos ou logs de eventos Blackboard.

## Código Deliberado, Testes de Propriedades e Segurança Básica (Dicas 62, 66–73) (PRAG)

Nunca programe por coincidência — deixe testes guiarem APIs limpas, valide invariantes com testes de propriedades, refatore continuamente e minimize superfícies de ataque com dependências atualizadas e zero segredos no VCS.

## Agilidade Recursiva e o Kit Inicial Pragmático (Dicas 83, 87–95) (PRAG)

Rejeite processos culto-à-carga: saiba onde está, dê o menor passo significativo, avalie e corrija — apoiado em builds via VCS, testes implacáveis de estados ('Encontre Bugs Uma Vez') e zero passos manuais.

## Encante Usuários, Assine Seu Trabalho e Primeiro Não Cause Dano (Dicas 96–100) (PRAG)

Meça sucesso resolvendo resultados reais dos usuários, assine seu ofício com orgulho sem territorialidade, proteja usuários de danos e recuse construir sistemas antiéticos.

## Código Legado É Código Sem Testes (WELC)

Código sem testes unitários automatizados é código legado, não importa quão limpo ou recente seja; com testes você verifica o comportamento rapidamente, e sem eles nunca sabe se a mudança melhorou ou piorou o sistema.

## Cobrir e Modificar em Vez de Editar e Rezar (WELC)

Substitua o cuidado baseado em palpites ('Editar e Rezar') por um Algoritmo de Mudança em Código Legado repetível em cinco etapas que envolve os pontos de mudança com testes unitários rápidos antes de alterar comportamento.

## Quebre Dependências para Sensoriamento e Separação (WELC)

Toda quebra de dependência antes dos testes serve a um de dois objetivos: Sensoriamento (observar valores ou efeitos colaterais produzidos pelo código) ou Separação (executar o código de forma independente em um test harness).

## Explore Costuras (Seams) e Pontos de Habilitação (WELC)

Uma costura (seam) é um ponto onde você pode alterar o comportamento do programa sem editar naquele local; toda costura possui um ponto de habilitação onde se decide entre o comportamento de produção e o de teste.

## Caracterize o Comportamento Real Antes de Alterá-lo (WELC)

Testes de caracterização documentam o que o código legado realmente faz hoje — incluindo peculiaridades — atuando como uma morsa mecânica que detecta desvios comportamentais indesejados durante a refatoração.

## Suspenda a Estética na Primeira Incisão (WELC)

Edições de quebra de dependências sem testes devem priorizar segurança verificável pelo compilador em vez de pureza de design; aceite cicatrizes cirúrgicas temporárias para deixar os testes verdes e depois cure o design sob cobertura.

## Expanda Ilhas Testadas até Formarem Continentes (WELC)

Nunca tente uma reescrita big-bang de um sistema legado; entregue mudanças incrementais de negócio enquanto expande núcleos testados e mais limpos ao redor das áreas ativas de mudança até que a facilidade de alterar vire regra.
