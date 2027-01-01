# FSA2 Capítulo 27: As Leis da Arquitetura de Software, Revisitadas

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 801–831 (PDF 801–831)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch27-laws-of-software-architecture-revisited
- **Verificação:** 10/10 (2027-01-01) · Ledger 16/16 extracted

> **Resumo direto:** Fechando o livro, Richards e Ford sintetizam os 26 capítulos anteriores em três leis universais — duas descobertas na 1ª edição e uma terceira adicionada na 2ª edição: (1) Tudo na arquitetura de software é um trade-off (com dois corolários: trade-offs ocultos sempre existem — como reutilização exigindo abstração e baixa volatilidade — e variáveis mutáveis impõem reanálise contínua), (2) O porquê é mais importante do que o como (ADRs preservam contexto e evitam o Antipadrão Fora de Contexto em que matrizes sem pesos escolhem o vencedor errado), e (3) A maioria das decisões arquiteturais vive em um espectro entre extremos, não em binários limpos. Como arquitetos projetam poucos sistemas completos na carreira (Brooks/Neward), a maestria exige prática deliberada com katas — sempre aprendendo, sempre praticando e fazendo arquitetura.

## §27.1 · Primeira Lei: Tudo é um Trade-Off — Análises Práticas e os Dois Corolários (pp. 801–813)

> **Ideia simples:** Bons arquitetos não são heróis evangelistas em busca de balas de prata; são árbitros objetivos e confiáveis de trade-offs. Toda escolha arquitetural — biblioteca vs. serviço compartilhado ou filas ponto a ponto vs. tópicos broadcast — traz prós e contras, e qualquer prática que pareça 'gratuita' (como reutilização de código) esconde um trade-off ainda não identificado. Como as variáveis mudam continuamente, a análise de trade-offs nunca é definitiva.

**Origem das Três Leis (p. 801)**: Ao escrever a 1ª edição, Richards e Ford esperavam codificar várias leis universais; para surpresa deles, apenas **duas leis** se mostraram universais na 1ª edição, e uma **terceira lei** surgiu na 2ª edição: (1) *Tudo na arquitetura de software é um trade-off*, (2) *O porquê é mais importante do que o como*, e (3) *A maioria das decisões arquiteturais não é binária, mas existe em um espectro entre extremos*.

**Árbitro Objetivo vs. Evangelismo Perigoso (p. 802)**: Muitos acham que arquitetos são heróis que trazem soluções milagrosas (ironicamente, raramente recebem crédito pelas boas decisões, mas sempre levam culpa pelas más). Cultive reputação de **árbitro objetivo de trade-offs** por dois motivos:
1. **Evangelismo é perigoso no longo prazo**: *A melhor prática de ontem tende a virar o antipadrão de amanhã*. O ecossistema muda continuamente; investir capital social evangelizando uma tecnologia fere sua credibilidade quando ela precisa ser substituída.
2. **Decisores valorizam objetividade sóbria**: Em decisões críticas, executivos querem um conselheiro confiável, não um vendedor entusiasmado.

**Exemplo 1 — Biblioteca Compartilhada vs. Serviço Compartilhado (§27.1.1, Figura 27-1, Tabela 27-1, pp. 803–807)**: Em Microsserviços ou EDA, compilar uma **biblioteca compartilhada** em tempo de build ou chamar um **serviço compartilhado** em rede em tempo de execução? Responder *'Depende'* exige responder *'Depende de quê?'* usando **sete critérios contextualizados (Tabela 27-1, p. 806)**:
- **Código heterogêneo**: Biblioteca `-`, Serviço `+` (a rede abstrai stacks poliglotas; biblioteca exige versões sincronizadas por stack).
- **Alta volatilidade do código (churn)**: Biblioteca `-`, Serviço `+` (serviço atualiza chamadores no deploy; biblioteca exige recompilar e reimplantar cada consumidor).
- **Capacidade de versionar mudanças**: Biblioteca `+`, Serviço `-` (resolução em compilação vs. versionamento em runtime).
- **Risco geral de mudança**: Biblioteca `+`, Serviço `-` (checagem em compilação vs. risco de quebra em runtime).
- **Desempenho**: Biblioteca `+`, Serviço `-` (chamada em processo vs. latência de rede).
- **Tolerância a falhas**: Biblioteca `+`, Serviço `-` (falácias de rede do Cap. 9 afetam chamadas remotas).
- **Escalabilidade**: Biblioteca `+`, Serviço `-` (latência entre serviços limita escala vs. execução em processo).
Sem pesos, a **Biblioteca vence por 5 `+` a 2 `+`**, mas pesos contextuais podem inverter o vencedor (§27.2.1).

**Exemplo 2 — Filas Ponto a Ponto vs. Tópicos Broadcast (§27.1.2, Figuras 27-2 e 27-3, Tabelas 27-2 e 27-3, pp. 807–810)**: *(Nota: o título da seção diz 'Mensagens síncronas versus assíncronas', mas o cenário compara duas topologias assíncronas — filas vs. tópicos — com `Trading` enviando negociações para `Notification` e `Analytics`, e futuro `Compliance`; a prosa da p. 807 também cita `Analytics` e `Reporting`.)*
- **Filas Ponto a Ponto (Figura 27-2, Tabela 27-2, pp. 807–809)**: `Trading` conhece cada consumidor (Cap. 2) e envia para uma fila dedicada por consumidor. **Vantagens**: payloads **heterogêneos**, **monitoramento independente da profundidade da fila** (e escala independente segundo a prosa da p. 809) e **mais seguro** (dificulta escuta indevida). **Desvantagens**: **maior acoplamento**, `Trading` conecta-se a várias filas, **infraestrutura adicional** e **menos extensível** (incluir `Compliance` obriga alterar `Trading`). *(Nota transparente de errata impressa: a Tabela 27-2 na p. 809 inverteu acidentalmente as duas células da linha 4 — colocando 'Menos extensível' em Vantagem e 'Bom suporte para extensibilidade' em Desvantagem —, mas o texto das pp. 808–809 deixa claro o sentido correto.)*
- **Tópicos Pub/Sub Broadcast (Figura 27-3, Tabela 27-3, pp. 808–810)**: `Trading` publica **uma única mensagem**; consumidores assinam sem alterar produtor ou pares. **Vantagens**: **baixo acoplamento**, **uma só mensagem produzida** e **mais extensível/evolutivo**. **Desvantagens**: **mensagem homogênea** (causando **acoplamento de carimbo / stamp coupling**, **Figura 9-9**), **sem monitoramento/escala por consumidor**, **menos seguro** e **menos opções de escalabilidade**. Priorize **segurança** -> Filas; priorize **crescimento e extensibilidade** -> Tópicos.

**Primeiro Corolário — Falta de Trade-Offs (§27.1.3, pp. 810–812)**: *'Se você acha que descobriu algo que não é um trade-off, provavelmente ainda não identificou o trade-off.'* A **reutilização de código** exige DOIS fatores: (1) **abstração** E (2) **baixa volatilidade**. Reutilizar código volátil cria churn sistêmico (*'nadar em areia movediça'* — grande lição do **SOA Orientado a Orquestração, Cap. 17**). Por isso **infraestrutura/'encanamento'** (frameworks, bibliotecas, plataformas) funciona bem para reuso, enquanto **conceitos de domínio voláteis** são péssimos alvos — fundamentando o princípio de **Contexto Delimitado (Bounded Context) em DDD**.

**Quadro — Por Que Não Podemos Ter Coisas Boas: Trade-Offs! (p. 812)**: Clientes frequentemente pedem **alto desacoplamento** (Microsserviços para agilidade e deploys rápidos) E **alta reutilização institucional de código**. Como **reutilização é implementada por meio de acoplamento**, é fundamentalmente impossível maximizar ambos ao mesmo tempo.

**Segundo Corolário — Você Não Pode Fazer Só Uma Vez (§27.1.4, pp. 812–813)**: Dezenas ou centenas de variáveis (complexidade, experiência da equipe, orçamento, topologia, prazo) mudam com o tempo; regras permanentes (*'use coreografia em tudo'*) envelhecem mal. A análise contínua de trade-offs é a **garantia de emprego dos arquitetos**.

### Princípio: Atue como Árbitro Objetivo de Trade-Offs e Busque Trade-Offs Ocultos Continuamente
- **Regra:** Nunca evangelize uma tecnologia como universalmente 'melhor'; construa tabelas explícitas de fatores contextuais, procure o trade-off oculto sempre que algo parecer gratuito (ex.: reuso = acoplamento + volatilidade) e refaça a análise quando o contexto mudar.
- **Por que vale:** A melhor prática de ontem vira o antipadrão de amanhã; apenas análise sóbria e repetível preserva a saúde do sistema e a credibilidade do arquiteto.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Narra a descoberta de 2 leis na 1ª edição e a adição da 3ª na 2ª edição (p. 801), explicando por que arquitetos devem ser árbitros objetivos em vez de evangelistas (p. 802).
- Percorre Biblioteca vs. Serviço Compartilhado nos 7 fatores (Figura 27-1, Tabela 27-1, pp. 803–807) e Filas vs. Tópicos em Trading -> Notification e Analytics + futuro Compliance (Figuras 27-2 e 27-3, Tabelas 27-2 e 27-3, pp. 807–810), citando acoplamento de carimbo da Figura 9-9.
- Formula o Corolário 1 (trade-offs ocultos; reuso exige abstração e baixa volatilidade -> infraestrutura sim, domínios voláteis não; SOA Cap. 17; Bounded Contexts DDD, pp. 810–812), o Quadro 'Por Que Não Podemos Ter Coisas Boas' (p. 812) e o Corolário 2 ('Não dá para fazer só uma vez', pp. 812–813).

**Inferência:**
- A Tabela 27-2 impressa (p. 809) contém inversão editorial de colunas na linha 4 ('Menos extensível' em Vantagem vs. 'Bom suporte para extensibilidade' em Desvantagem); ler a tabela junto da prosa das pp. 808–809 resolve a contradição.

*Os exemplos Trading -> Notification/Analytics/Compliance e Biblioteca vs. Serviço Compartilhado vêm diretamente do livro; o passo a passo abaixo sintetiza-os em um modelo repetível.*

### Exemplo Prático (Criado): Topologia de Notificação do Serviço Trading: Filas Ponto a Ponto vs. Tópico Pub/Sub
- **Cenário:** Avaliar como um microsserviço `Trading` deve notificar `Notification` e `Analytics` hoje prevendo a entrada de `Compliance` e `TaxReporting` em 6 meses.
- **Implementação:** Passo 1: Construir matrizes explícitas de trade-off (Tabelas 27-2 e 27-3). Checagem de prioridade: se segurança por consumidor, payloads customizados e escala independente por fila dominam -> Filas Ponto a Ponto (Fig. 27-2); se adicionar `Compliance` e `TaxReporting` sem alterar `Trading` domina -> Tópico Pub/Sub (Fig. 27-3). Passo 2: Mitigar as desvantagens da escolha (no Tópico: contrato enxuto contra acoplamento de carimbo da Fig. 9-9 + mascaramento/criptografia de campos sensíveis).

```text

```

- **Resultado:** Em vez de declarar tópicos como 'modernos' ou filas como 'legadas', o arquiteto mapeia os trade-offs de ambas, pondera segurança vs. extensibilidade e mitiga explicitamente as desvantagens da opção escolhida.

### Como Aplicar
1. Responda 'Depende' com 'Depende de quê?' e liste os 5–8 critérios contextuais relevantes.
2. Avalie honestamente cada opção (`+` / `-`) em uma tabela visível de trade-offs.
3. Aplique o Corolário 1: se alguma opção não tiver nenhum `-`, pare e procure o trade-off oculto (especialmente acoplamento vs. volatilidade).
4. Aplique o Corolário 2: revisite a matriz sempre que stacks, escala ou prioridades de negócio mudarem.
- **Onde usar:** Toda decisão sobre código compartilhado, mensageria, banco de dados, decomposição e estilo arquitetural.
- **Quando NÃO usar:** Evite transformar escolhas locais triviais de design com trade-offs irrelevantes em matrizes pesadas de comitê.
- **Verificação:** Seu documento de decisão lista explicitamente as desvantagens da opção escolhida junto de mitigações concretas?

### Trade-Offs e Erros Comuns
- **Alto desacoplamento vs. alta reutilização institucional de código (pp. 810–812)** Como o reuso é implementado por acoplamento, maximizar reuso em domínios voláteis gera efeito cascata de quebras; restrinja o reuso a infraestrutura abstrata e pouco volátil, mantendo domínios delimitados.
- [Erro comum] Evangelismo tecnológico — apostar credibilidade pessoal em um padrão como universalmente superior.
- [Erro comum] Reutilização irrestrita de código de domínio (lição de SOA) — compartilhar lógica volátil entre equipes.
- [Erro comum] Mandatos arquiteturais permanentes ('sempre use coreografia' ou 'sempre use biblioteca compartilhada').

### Links
- [extends] **introduction/sec-1-3-laws-of-software-architecture**: Revisita a apresentação inicial das três leis do Capítulo 1 com matrizes concretas de sistemas distribuídos e os dois corolários.
- [connects] **orchestration-driven-soa/sec-17-1-soa-history-taxonomy-and-reuse-antipattern**: Usa a história do SOA do Capítulo 17 como prova de que reutilizar código de domínio volátil gera churn sistêmico.

- **Termos de busca:** first law software architecture trade-off objective arbiter evangelism shared library vs shared service Table 27-1 heterogeneous code churn volatility versioning change risk queues vs topics point-to-point broadcast Trading Notification Analytics Compliance stamp coupling Figure 9-9 First Corollary hidden trade-off code reuse abstraction low volatility plumbing DDD bounded context Why We Can't Have Nice Things Second Corollary job security Primeira Lei corolario

---

## §27.2–27.4 · Segunda Lei (Porquê > Como e Antipadrão Fora de Contexto), Terceira Lei (Espectro entre Extremos) e Conselhos Finais (pp. 813–831)

> **Ideia simples:** Diagramas mostram COMO o sistema funciona, mas sem ADRs explicando o PORQUÊ, futuros arquitetos precisam refazer toda a análise — e matrizes genéricas sem pesos caem no Antipadrão Fora de Contexto. A maioria das decisões arquiteturais não é binária, mas vive em um espectro no meio de um 'pântano de incertezas'. Como uma carreira oferece poucas chances de arquitetar do zero, pratique deliberadamente com katas — sabendo que não há gabarito, apenas trade-offs bem fundamentados.

**Segunda Lei — O Porquê é Mais Importante do Que o Como (§27.2, p. 813)**: Arquitetos experientes olham um sistema existente e deduzem *como* ele funciona, mas não sabem *por que* o arquiteto anterior escolheu aquela opção se critérios, trade-offs e limitações conhecidas não foram registrados. Combine sempre **diagramas de arquitetura (COMO)** com **ADRs (Cap. 21, PORQUÊ)** para evitar que futuros arquitetos (talvez você mesmo!) precisem refazer toda a análise.

**Antipadrão Fora de Contexto (§27.2.1, pp. 813–814)**: Ocorre quando o arquiteto conhece os trade-offs, mas **não sabe ponderá-los com base no contexto atual**. Voltando à **Tabela 27-1 (Biblioteca vs. Serviço Compartilhado)**: sem pesos, a biblioteca vence por 5 a 2. Mas para uma **equipe poliglota** com código em múltiplas plataformas menos preocupada com desempenho/escala e mais focada em gerenciar bem comportamento compartilhado volátil, os dois primeiros critérios (**código heterogêneo** e **alta volatilidade**) pesam muito mais e invertem o vencedor para **Serviço Compartilhado** — e a matriz já aponta exatamente quais riscos a equipe precisará mitigar. *Análise genérica de trade-offs vale pouco até ser ponderada no contexto específico.*

**Terceira Lei — O Espectro entre Extremos (§27.3, pp. 814–815)**: Adicionada na **2ª Edição**: *'A maioria das decisões de arquitetura não é binária, mas existe em um espectro entre extremos.'* Isso explica por que conceitos essenciais resistem a definições binárias limpas (**arquitetura vs. design**, **orquestração vs. coreografia**, **tópicos vs. filas**), e oferece um critério prático: **'Uma decisão de arquitetura de software é aquela em que cada uma das opções tem trade-offs significativos.'** Não tente reduzir o espectro a um binário: arquitetos tomam decisões em um **'pântano de incertezas'**, tanto por informação incompleta quanto pela própria natureza contínua das opções.

**Conselhos de Despedida (§27.4, pp. 815–816)**: Abre com duas citações clássicas:
- **Fred Brooks**: *'Como conseguimos grandes designers? Grandes designers projetam, é claro.'*
- **Ted Neward**: *'Então como conseguiremos grandes arquitetos, se eles só têm a oportunidade de arquitetar menos de meia dúzia de vezes na carreira?'*
A resposta é prática deliberada com **katas de arquitetura** (no site complementar do livro) e ampliação contínua da amplitude técnica. Por que **não existe guia de respostas**? Citando **Neal Ford**: *'Não há respostas certas ou erradas em arquitetura — apenas trade-offs.'* Nos treinamentos ao vivo, os autores inicialmente guardaram os desenhos dos alunos para montar um repositório de respostas, mas desistiram ao perceber que eram artefatos incompletos: os desenhos registravam apenas o **COMO**, sem tempo para redigir **ADRs** explicando o **PORQUÊ** — ou seja, apenas metade da história. Encerramento: **'Aprenda sempre, pratique sempre e vá fazer arquitetura!'**

**Apêndice — Perguntas para Discussão (pp. 817–831)**: Encerra o livro com perguntas de revisão capítulo a capítulo (Caps. 1–27), incluindo as 4 perguntas do Capítulo 27 sobre biblioteca vs. serviço com pesos contextuais, Corolário 1, Corolário 2 e decisões em espectro.

### Princípio: Pondere Cada Trade-Off pelo Contexto, Registre o Porquê em ADRs e Pratique no Espectro
- **Regra:** Nunca some sinais `+`/`-` sem peso fora de contexto; pondere critérios pelas prioridades reais, registre justificativas e alternativas descartadas em ADRs junto aos diagramas, resista a falsos binários no espectro e exercite o julgamento com katas regulares.
- **Por que vale:** O contexto define quais trade-offs dominam, ADRs preservam a metade da história que diagramas omitem, e katas superam a escassez de projetos arquiteturais completos na carreira.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Conecta a Segunda Lei (Porquê > Como) a combinar diagramas com ADRs (Cap. 21) para evitar refazer análises no futuro (p. 813).
- Define o Antipadrão Fora de Contexto com a equipe poliglota reponderando a Tabela 27-1 e invertendo Biblioteca (5 a 2) para Serviço Compartilhado (pp. 813–814).
- Apresenta a Terceira Lei da 2ª edição (espectro entre extremos), define decisão arquitetural como aquela em que cada opção tem trade-offs significativos e descreve decidir em um 'pântano de incertezas' (pp. 814–815).
- Cita Fred Brooks, Ted Neward e Neal Ford sobre katas e por que guardar desenhos sem ADRs registrava só metade da história (pp. 815–816), seguido pelo Apêndice de Perguntas para Discussão (pp. 817–831).

**Inferência:**
- Equipes podem conduzir workshops trimestrais de 90 minutos de katas exigindo TANTO um diagrama C4/topologia (COMO) QUANTO 2–3 ADRs leves (PORQUÊ) para praticar o ciclo completo.

*O trecho de pontuação ponderada abaixo operacionaliza o exemplo da equipe poliglota das pp. 813–814.*

### Exemplo Prático (Criado): Reavaliação Ponderada da Tabela 27-1 para uma Organização Poliglota
- **Cenário:** Aplicar pesos contextuais à Tabela 27-1 em uma organização poliglota (Java + Python + Go) com regras fiscais voláteis e tráfego moderado.
- **Implementação:** Atribuir Pesos Contextuais (1..5): heterogeneidade=5, volatilidade=5, versionamento=2, riscoDeMudanca=2, desempenho=1, toleranciaAFalhas=2, escalabilidade=1. Biblioteca Compartilhada = -2; Serviço Compartilhado = +2 (VENCEDOR). Registrar ADR-027 com mitigações explícitas: testes de contrato, versionamento semântico de API e circuit breaker/timeouts.

```text

```

- **Resultado:** A contagem sem pesos (5 vs. 2) cometeria o Antipadrão Fora de Contexto. Ponderar pelo contexto real inverte o vencedor para Serviço Compartilhado e revela automaticamente as mitigações para registrar no ADR.

### Como Aplicar
1. Atribua pesos contextuais explícitos (ex.: 1–5) a cada critério na tabela de trade-offs antes de escolher um vencedor.
2. Combine todo diagrama de topologia (COMO) com um ADR registrando contexto, pesos, alternativas descartadas e mitigações (PORQUÊ).
3. Enquadre escolhas não binárias em um espectro (ex.: híbrido de orquestração + coreografia) em vez de falsos extremos.
4. Agende katas regulares de arquitetura produzindo diagramas e ADRs para exercitar julgamento arquitetural.
- **Onde usar:** ADRs, revisões arquiteturais, guildas de arquitetura e desenvolvimento contínuo via katas.
- **Quando NÃO usar:** Nunca copie a conclusão de trade-off de outra empresa sem reponderar os critérios para seu próprio time, escala e restrições.
- **Verificação:** Um arquiteto entrando daqui a 18 meses conseguiria ler seus diagramas + ADRs e reconstruir POR QUE a opção venceu e QUAL mudança de contexto exige revisitá-la?

### Trade-Offs e Erros Comuns
- **Documentar o PORQUÊ via ADRs leves junto dos diagramas (p. 813)** Exige pequeno esforço disciplinado no momento da decisão, evitando arqueologia cara e repetição de análises meses ou anos depois.
- [Erro comum] Antipadrão Fora de Contexto — declarar vencedor por contagem bruta de `+`/`-` sem ponderação contextual.
- [Erro comum] Documentação apenas do COMO — manter diagramas omitindo os ADRs que explicam o PORQUÊ.
- [Erro comum] Falso enquadramento binário — forçar decisões em espectro para escolhas rígidas de tudo ou nada.

### Links
- [connects] **architecture-decisions/sec-21-2-architecture-decision-records**: Liga diretamente a Segunda Lei ('Porquê > Como') e a história dos katas à estrutura de ADRs do Capítulo 21.
- [connects] **identifying-architecture-characteristics/sec-5-2-domain-concerns-and-katas**: Reconecta os conselhos finais sobre katas (Brooks/Neward/Ford) à prática de katas Silicon Sandwiches e Going, Going, Gone do Capítulo 5.

- **Termos de busca:** second law why is more important than how ADRs diagrams Out-of-Context Antipattern weighted criteria polyglot team Third Law spectrum between extremes binary software architecture decision significant trade-offs swamp of uncertainty parting advice Fred Brooks great designers design Ted Neward half a dozen times Neal Ford no right or wrong answers only trade-offs architecture katas no answer guide appendix discussion questions Segunda Lei Terceira Lei Antipadrão Fora de Contexto

---

## Todas as 3 Figuras Inspecionadas (Redesenhos Originais)

### Figure 27-1 (p. 803, PDF 803) — Serviço Compartilhado vs. Biblioteca Compartilhada para Funcionalidades Comuns
- **O que mostra:** Comparação lado a lado entre chamar um Serviço Compartilhado pela rede em runtime (esquerda) e compilar uma Biblioteca Compartilhada dentro de cada serviço em tempo de build (direita).
- **Como ler:** Leia junto à Tabela 27-1 (p. 806) e à Seção 27.2.1 (Antipadrão Fora de Contexto): sem pesos a biblioteca vence 5-2; em contexto poliglota + volátil o serviço vence.
- **Insight:** Nem biblioteca nem serviço compartilhado é universalmente melhor — o vencedor depende dos pesos contextuais em heterogeneidade, volatilidade, versionamento, risco, desempenho, tolerância a falhas e escalabilidade.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-27-1.svg

```text
Left (Runtime):  [S1],[S2],[S3] --network--> [Shared Service]
Right (Build):   [S1+Lib], [S2+Lib], [S3+Lib] (in-process)
```

### Figure 27-2 (p. 807, PDF 807) — Usando Filas Separadas para Enviar Informações Comerciais a Notification e Analytics
- **O que mostra:** Topologia ponto a ponto em que Trading envia mensagens separadas para Queue 1 (Notification) e Queue 2 (Analytics).
- **Como ler:** Compare com a Figura 27-3 e a Tabela 27-2: filas separadas permitem payloads heterogêneos, monitoramento/escala independente e maior segurança, mas acoplam Trading a cada consumidor.
- **Insight:** Filas ponto a ponto vencem quando segurança, payloads heterogêneos e escala por consumidor importam mais que adicionar novos consumidores sem alterar o produtor.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-27-2.svg

```text
[Trading] --> (Queue 1) --> [Notification]
          --> (Queue 2) --> [Analytics]
```

### Figure 27-3 (p. 808, PDF 808) — Usando um Tópico para Transmitir Informações Comerciais a Notification e Analytics
- **O que mostra:** Topologia pub/sub broadcast em que Trading publica uma única mensagem em um Tópico e Notification, Analytics (e futuros consumidores como Compliance) assinam de forma independente.
- **Como ler:** Compare com a Figura 27-2 e a Tabela 27-3: tópicos maximizam extensibilidade e baixo acoplamento, mas impõem mensagem homogênea (acoplamento de carimbo, Fig. 9-9) e reduzem segurança e escala individual.
- **Insight:** Tópicos brilham em ecossistemas em crescimento que exigem alta extensibilidade, desde que se mitiguem acoplamento de carimbo e exposição de segurança.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-27-3.svg

```text
[Trading] --1 publish--> (Topic) --sub--> [Notification]
                                 --sub--> [Analytics] (+ future Compliance)
```
