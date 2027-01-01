# FSA2 Capítulo 12: Estilo de Arquitetura de Pipeline

- **Livro:** Fundamentos da Arquitetura de Software (Mark Richards, Neal Ford)
- **Edição:** 2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)
- **Páginas:** pp. 288–307 (PDF 288–307)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/fundamentos-arq/ch12-pipeline-architecture
- **Cobertura do Ledger:** 17 extracted, 0 merged, 0 skipped (17/17 accounted; pending Step 4 blind exam)

> **Resumo direto:** Também conhecido como Tubos e Filtros (Pipes and Filters) — familiar nos shells Unix (Bash, Zsh), programação funcional (`map`/`reduce`) e MapReduce —, o estilo Pipeline divide o processamento determinístico e unidirecional em Filtros autônomos, sem estado e de propósito único conectados por Tubos unidirecionais ponto a ponto (forma isomórfica: monólito único tecnicamente particionado, quantum = 1, opcionalmente distribuído em fluxos serverless como AWS Step Functions). Quatro papéis canônicos (Produtor, Transformador, Testador, Consumidor) promovem forte reuso composicional, governados estruturalmente por tags `@Filter`/`@FilterEntrypoint` em Java ou atributos em C#, destacando-se em EDI, ETL, Apache Camel e telemetria em streaming.

## §12.1 · Topologia de Pipeline, Quatro Tipos de Filtro, Reuso Composicional e Tubos (pp. 288–291)

> **Ideia simples:** O estilo Pipeline (Tubos e Filtros) apoia-se em apenas dois elementos arquiteturais: Filtros autônomos, de propósito único e em geral sem estado (Produtor, Transformador, Testador, Consumidor) e Tubos unidirecionais ponto a ponto que transferem dados de um filtro ao seguinte. Sua forma isomórfica é um único monólito, embora filtros possam ser implantados como serviços distribuídos; a mesma composição simples que viabiliza pipelines Unix de 6 linhas escala com clareza para fluxos de negócio de alto nível.

A arquitetura **Pipeline** (também chamada de **Tubos e Filtros** / *Pipes and Filters*) é um dos estilos fundamentais da engenharia de software, reconhecível nos shells Unix (**Bash**, **Zsh**), construções de programação funcional (`map`, `reduce`) e ferramentas **MapReduce** — aplicando-se tanto a utilitários de baixo nível quanto a aplicações comerciais de alto nível (p. 288). Sua topologia (**Figura 12-1**, pp. 288–289) tem apenas dois tipos de componente: **Filtros**, que encapsulam funções específicas, e **Tubos**, que estabelecem comunicação **unidirecional e ponto a ponto** entre filtros. Sua forma isomórfica é uma **única unidade de implantação (monólito)**, mas cada filtro (ou grupo) também pode ser implantado como serviço distribuído com chamadas remotas síncronas ou assíncronas (p. 289).

**Filtros** (pp. 289–291) são componentes arquiteturais autônomos, independentes entre si e geralmente **sem estado** (conforme o Capítulo 8, mesmo um filtro de uma única classe é um componente, e filtros complexos podem abranger várias classes) que devem executar **apenas uma tarefa** — tarefas compostas são resolvidas encadeando filtros. Existem exatamente **quatro tipos de filtro**: (1) **Produtor** (*fonte*, somente saída, ponto inicial como UI ou requisição externa); (2) **Transformador** (equivalente funcional a **`map`**, aceita entrada, enriquece/transforma/calcula parte ou todos os dados e encaminha ao tubo de saída); (3) **Testador** (semelhante a **`reduce`**, avalia critérios e produz saída condicional ou interrompe o fluxo — ex.: validar dados ou barrar pedidos abaixo de cinco dólares); e (4) **Consumidor** (*destino/sink*, ponto final que persiste resultados em banco de dados ou exibe em tela de UI).

A simplicidade unidirecional estimula forte **reuso composicional**. Os autores citam a célebre história do blog *"More Shell, Less Egg"* (pp. 290–291): desafiado a ler um arquivo de texto, encontrar as *n* palavras mais frequentes e imprimi-las em ordem de frequência, **Donald Knuth** escreveu **mais de 10 páginas de Pascal** projetando e documentando um novo algoritmo — e **Doug McIlroy** respondeu com um **script de shell Unix de 6 linhas** pequeno o bastante para uma postagem em rede social (`tr -cs A-Za-z '\n' | tr A-Z a-z | sort | uniq -c | sort -rn | sed ${1}q`).

**Tubos** (p. 291) formam o canal unidirecional e ponto a ponto entre dois filtros. A carga útil pode adotar qualquer formato de dados, mas arquitetos preferem **volumes pequenos** para manter alto desempenho. Em implantações distribuídas, tubos disparam chamadas remotas unidirecionais por **REST, mensageria, streaming** ou protocolos afins. Tanto em monólitos quanto em topologias distribuídas, tubos podem ser **síncronos ou assíncronos** (em monólitos, usa-se **threads** ou **mensageria embarcada** para assincronismo).

### Princípio: Filtros Sem Estado de Propósito Único Conectados por Tubos Pequenos e Estritamente Unidirecionais
- **Regra:** Mantenha cada filtro sem estado e dedicado a exatamente um papel (Produtor, Transformador, Testador ou Consumidor), componha tarefas complexas encadeando filtros e trafegue payloads compactos estritamente em uma direção.
- **Por que vale:** Filtros sem estado e de papel único podem ser reordenados, trocados ou reusados sem efeitos colaterais, enquanto payloads pequenos e unidirecionais eliminam acoplamento circular e preservam o desempenho.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Define Pipeline (Tubos e Filtros) com analogias de Bash/Zsh, programação funcional (`map`/`reduce`) e MapReduce; esclarece uso também em aplicações comerciais de alto nível (p. 288).
- Define a forma isomórfica como unidade única com tubos unidirecionais ponto a ponto (Figura 12-1), admitindo implantação distribuída opcional (pp. 288–289).
- Especifica os quatro papéis de filtro (Produtor/fonte, Transformador/map, Testador/reduce com exemplo de pedido < US$ 5, Consumidor/destino) e relata Knuth (10+ páginas de Pascal) vs. McIlroy (6 linhas de shell Unix em 'More Shell, Less Egg') (pp. 289–291).
- Detalha os tubos: unidirecionais, ponto a ponto, preferência por cargas pequenas, síncronos ou assíncronos via threads/mensageria embarcada (monólito) ou REST/mensageria/streaming (distribuído) (p. 291).

**Inferência:**
- Manter payloads de filtros imutáveis e versionados evita acoplamento oculto por memória compartilhada em pipelines monolíticos Java/.NET que passam referências de objeto em memória.

*O script Unix de 6 linhas de McIlroy (vs. Knuth) vem diretamente das pp. 290–291; o pipeline de validação de pedidos abaixo é um exemplo criado para ilustrar os quatro tipos de filtro.*

### Exemplo Prático (Criado): Referência do Livro (Pipeline Shell de 6 Linhas de McIlroy) e Pipeline Tipado de 4 Filtros para Pedidos
- **Cenário:** Comparando o programa Pascal de 10+ páginas de Donald Knuth com o pipeline Unix de 6 linhas de Doug McIlroy (pp. 290–291), seguido de um pipeline de pedidos criado para ilustrar os quatro tipos de filtro (Produtor, Testador >= US$ 5, Transformador, Consumidor).
- **Implementação:** Encadeie filtros pequenos, sem estado e de propósito único por tubos estritamente unidirecionais ponto a ponto para que cada etapa leia um payload compacto e encaminhe apenas dados transformados ou qualificados.

```text
# 1) Doug McIlroy's 6-line Unix shell pipeline (Book pp. 290-291):
tr -cs A-Za-z '\n' |   # Transformer: tokenize into 1 word per line
tr A-Z a-z         |   # Transformer: normalize to lowercase
sort               |   # Transformer: sort lexicographically
uniq -c            |   # Transformer/Reduce: count consecutive duplicates
sort -rn           |   # Transformer: sort descending by frequency
sed ${1}q              # Tester/Consumer: emit top N lines and stop

# 2) Created Example: 4-Filter Monolithic Order Pipeline (TypeScript)
const orderPipeline = (rawOrder: RawOrder) =>
  pipe(
    produceOrder(rawOrder),      // Producer (source)
    ensureMinOrderValue(5.00),   // Tester (halt if total < $5)
    enrichWithTaxAndFx,          // Transformer (map)
    persistToOrderLedger         // Consumer (sink)
  );
```

- **Resultado:** Cada filtro pode ser testado, trocado ou reutilizado isoladamente em outros pipelines sem editar etapas vizinhas enquanto os contratos de tubo forem mantidos.

### Como Aplicar
1. Mapeie o fluxo de negócio como sequência linear e unidirecional de transformações e validações discretas.
2. Classifique cada etapa explicitamente como Produtor, Transformador, Testador ou Consumidor; divida qualquer etapa que misture dois papéis.
3. Defina contratos de payload compactos e explícitos por tubo e escolha síncrono (chamada em processo) vs. assíncrono (threads/mensageria embarcada ou broker remoto).
- **Onde usar:** Qualquer fluxo determinístico, ordenado e unidirecional passo a passo (utilitários CLI, EDI, ETL, enriquecimento de telemetria, pipelines de funções de aptidão).
- **Quando NÃO usar:** Fluxos interativos que exigem negociação bidirecional de ida e volta entre componentes ou fluxos não determinísticos muito ramificados (prefira Arquitetura Orientada a Eventos, Cap. 15).
- **Verificação:** Cada componente recebe exatamente um dos quatro papéis de filtro com tubos estritamente unidirecionais e zero canal de retorno?

### Trade-Offs e Erros Comuns
- **Tubos monolíticos em processo vs. tubos remotos distribuídos (REST/mensageria/streaming)** Tubos monolíticos maximizam simplicidade, custo `$` e vazão com chamadas em memória ou threads, mas limitam escalabilidade, elasticidade e tolerância a falhas a 1★; tubos distribuídos assíncronos elevam essas notas operacionais ao custo de preço, latência e complexidade.
- [Erro comum] Construir um filtro canivete suíço com estado que valida, transforma, guarda cache mutável e grava diretamente no banco em um único componente.
- [Erro comum] Trafegar grafos de payload gigantes e não podados por todos os tubos, degradando vazão e acoplando filtros a campos irrelevantes.

### Links
- [builds-on] **component-based-thinking/sec-8-1-component-scope-and-role**: O Capítulo 8 explica por que mesmo um filtro de classe única conta como componente arquitetural com papel e fronteira definidos.
- [contrasts-with] **layered-architecture/sec-10-1-topology-and-physical-variants**: Ambos são monólitos `$` tecnicamente particionados (1 quantum), mas Pipeline particiona por papéis sequenciais de filtro em vez de camadas horizontais.

- **Termos de busca:** pipeline architecture pipes and filters producer transformer tester consumer map reduce unix shell bash zsh Donald Knuth Pascal Doug McIlroy More Shell Less Egg unidirectional point-to-point stateless filter

---

## §12.2 · Topologias de Dados, Nuvem (AWS Step Functions), Quatro Riscos Comuns e Governança por Tags (pp. 292–298)

> **Ideia simples:** As topologias de dados em pipelines variam de um único banco monolítico até um banco por filtro (como no pipeline de função de aptidão contínua que lê dados brutos, regras de seleção e grava análises + relatório gráfico). Na nuvem, rodam como monólito compacto ou AWS Step Functions distribuído (Padrão = exatamente uma vez vs. Expresso = pode executar mais de uma vez), protegidos contra quatro riscos centrais (sobrecarga de filtro, tubos bidirecionais, tratamento de erros e contratos entre filtros) por meio de tags de metadados (`@Filter`, `@FilterEntrypoint`) em Java ou C#.

**Topologias de Dados (§12.3, pp. 292–293, Figura 12-2):** Como a maioria dos pipelines é implantada como monólito, costuma usar uma única base monolítica — mas a topologia varia livremente **de um único banco até um banco dedicado por filtro**. A Figura 12-2 demonstra um pipeline de **função de aptidão contínua** em produção analisando uma característica operacional (como responsividade ou escalabilidade): **Capture Raw Data** (produtor) lê de um banco de **Dados Brutos** → **Time Series Selector** (transformador) lê configurações de janela de tempo de um banco separado de **Regras de Seleção** → **Trend Analyzer** (transformador) calcula tendências e persiste em um banco separado de **Analytics** → **Graphing Tool** (consumidor) gera o relatório gráfico final.

**Considerações sobre a Nuvem (§12.4, pp. 293–295):** Pela alta modularidade e porte geralmente compacto, pipelines funcionam muito bem como **monólito único em nuvem** ou como **funções distribuídas serverless ou em contêineres**. Na AWS, o **AWS Step Functions** implanta cada filtro como um AWS Lambda independente em um fluxo de trabalho (pp. 294–295 exibem o JSON completo do pipeline da Figura 12-2: `Capture Raw Data` → `Time Series Selector` → `Trend Analyzer` → `Graphing Tool`, `"End": true`). O serviço oferece **dois modos de fluxo**: **Padrão (Standard)**, em que cada etapa executa **exatamente uma vez**, e **Expresso (Express)**, em que cada etapa pode executar **mais de uma vez** (exigindo filtros idempotentes).

**Quatro Riscos Comuns (§12.5, pp. 295–296):** (1) **Sobrecarregar filtros com responsabilidade demais** — destrói o propósito único e transforma o pipeline em monólito não estruturado; (2) **Introduzir comunicação bidirecional entre filtros** — tubos devem ser exclusivamente unidirecionais; precisar de ida e volta indica estilo errado ou filtros mal demarcados e complexos demais; (3) **Tratamento de condições de erro** — é difícil sair graciosamente e recuperar um pipeline já iniciado, exigindo mapear **todas as condições de erro fatal antecipadamente** antes de fechar a arquitetura; e (4) **Gestão de contratos entre filtros** — cada tubo carrega um contrato de dados (e tipos) cuja alteração exige governança e testes rigorosos para não quebrar filtros a jusante.

**Governança por Tags de Metadados (§12.6, pp. 296–298):** Governança operacional varia por caso de uso, mas a governança estrutural protege o papel de cada tipo de filtro. Como é difícil automatizar uma função de aptidão que prove se um Produtor é mesmo o início do fluxo ou se um Testador só decide ramificações, Richards & Ford recomendam **tags de metadados programáticas** — **anotações Java** (`@Retention(RetentionPolicy.RUNTIME) @Target(ElementType.TYPE)`) e **atributos personalizados C#** (`[System.AttributeUsage(System.AttributeTargets.Class)]`). Duas tags atuam juntas: `@Filter` com `enum FilterType { PRODUCER, TESTER, TRANSFORMER, CONSUMER }` e `@FilterEntrypoint` marcando a classe de entrada de um filtro com múltiplas classes (ex.: `TrendAnalyzerFilter` anotada com `@FilterEntrypoint` e `@Filter(FilterType.TRANSFORMER)`). Mesmo não impedindo mecanicamente desvios, as tags tornam o papel explícito no código e viabilizam auditorias.

### Princípio: Projete Saídas de Erro Fatal Antecipadamente, Proteja Contratos de Tubos e Anote Cada Ponto de Entrada de Filtro
- **Regra:** Anote todo ponto de entrada de filtro com seu `FilterType` exato, aplique testes de contrato em cada tubo, proíba chamadas reversas e escolha conscientemente entre fluxos Padrão (exatamente uma vez) e Expresso (idempotente) na nuvem.
- **Por que vale:** Metadados explícitos e testes de contrato freiam o acúmulo de responsabilidades e quebras silenciosas a jusante, enquanto o mapeamento prévio de erros evita execuções parcialmente corrompidas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Ilustra topologias de banco único até um banco por filtro usando o pipeline de função de aptidão contínua (Capture Raw Data, Time Series Selector + banco de regras, Trend Analyzer + banco Analytics, Graphing Tool) na Figura 12-2 (pp. 292–293).
- Apresenta implantação em nuvem com AWS Step Functions comparando fluxos Padrão (exatamente uma vez) vs. Expresso (pode executar mais de uma vez) e o JSON completo do estado da Figura 12-2 (pp. 293–295).
- Lista os quatro riscos comuns: sobrecarga de filtros, comunicação bidirecional, tratamento/recuperação de erros fatais e gestão de contratos entre filtros (pp. 295–296).
- Fornece anotações Java `@Filter` / `@FilterEntrypoint` e atributos C# `[Filter]` / `[FilterEntrypoint]` aplicados a `TrendAnalyzerFilter` (pp. 296–298).

**Inferência:**
- Combinar as anotações `@FilterEntrypoint` / `@Filter` com uma regra ArchUnit (ex.: impedir filtros `TESTER` de gravar em repositórios ou proibir dependências reversas entre estágios) eleva metadados passivos a governança ativa no CI.

*A definição de máquina de estados AWS Step Functions e as tags Java/C# `@Filter` / `@FilterEntrypoint` refletem diretamente as listagens do livro nas pp. 294–298.*

### Exemplo Prático (Criado): Definição de Pipeline no AWS Step Functions e Tags de Governança `@Filter` em Java/C# (pp. 294–298)
- **Cenário:** Implantando o pipeline de função de aptidão contínua de escalabilidade (Figura 12-2) como quatro Lambdas no AWS Step Functions e anotando o componente multiclasse `TrendAnalyzerFilter` em Java e C#.
- **Implementação:** Declare cada filtro como `Task` no Step Functions (escolhendo Padrão para exatamente uma vez ou Expresso com escrita idempotente) e anote a classe de entrada de cada filtro com `@FilterEntrypoint` e `@Filter(FilterType.*)`.

```text
// 1) AWS Step Functions JSON (Standard = exactly-once; Express = at-least-once)
{
  "Comment": "Measure and analyze scalability trends.",
  "StartAt": "Capture Raw Data",
  "States": {
    "Capture Raw Data":     { "Type": "Task", "Resource": "arn:aws:lambda:region:acct:function:raw_data_capture",     "Next": "Time Series Selector" },
    "Time Series Selector": { "Type": "Task", "Resource": "arn:aws:lambda:region:acct:function:time_series_selector", "Next": "Trend Analyzer" },
    "Trend Analyzer":       { "Type": "Task", "Resource": "arn:aws:lambda:region:acct:function:trend_analyzer",       "Next": "Graphing Tool" },
    "Graphing Tool":        { "Type": "Task", "Resource": "arn:aws:lambda:region:acct:function:graphing_tool",        "End": true }
  }
}

// 2) Java Governance Tags (pp. 297-298; C# uses [AttributeUsage(AttributeTargets.Class)])
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
public @interface Filter {
  FilterType[] value();
  enum FilterType { PRODUCER, TESTER, TRANSFORMER, CONSUMER }
}
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.TYPE)
public @interface FilterEntrypoint {}

@FilterEntrypoint
@Filter(FilterType.TRANSFORMER)
public class TrendAnalyzerFilter { /* multi-class component entrypoint */ }
```

- **Resultado:** Operadores em nuvem ganham execução visual e escala por estágio enquanto desenvolvedores enxergam metadados explícitos de papel diretamente no ponto de entrada de cada filtro.

### Como Aplicar
1. Decida o isolamento de dados por filtro: mantenha um banco monolítico pela simplicidade ou dê bancos dedicados a filtros especializados (dados brutos, regras, analytics).
2. Escolha monólito em nuvem vs. AWS Step Functions distribuído (Padrão para execução única exata; Expresso com consumidores idempotentes para alta vazão).
3. Mapeie todos os caminhos de erro fatal previamente, anote cada ponto de entrada com `@Filter`/`@FilterEntrypoint` e teste regressivamente toda mudança de contrato de tubo.
- **Onde usar:** ETL em nuvem, pipelines de funções de aptidão contínuas e fluxos de telemetria onde posse de dados por filtro e governança de papéis importam.
- **Quando NÃO usar:** APIs síncronas de latência ultrabaixa nas quais a sobrecarga de transição serverless do Step Functions entre filtros minúsculos supera o processamento.
- **Verificação:** Todas as condições de erro fatal foram mapeadas antes do código, todos os contratos de tubo têm testes e cada ponto de entrada possui `@FilterEntrypoint` + `@Filter`?

### Trade-Offs e Erros Comuns
- **AWS Step Functions Padrão (exatamente uma vez) vs. Expresso (pode executar >1 vez)** O modo Padrão simplifica a lógica garantindo execução exatamente uma vez por etapa, enquanto o Expresso troca essa garantia por maior vazão e menor custo por execução — exigindo filtros idempotentes a jusante.
- [Erro comum] Adicionar canais bidirecionais de retorno entre filtros quando etapas posteriores precisam de dados faltantes em vez de enriquecer o contrato do tubo à frente.
- [Erro comum] Sobrecarregar um único filtro com lógica de Testador e Transformador, corroendo o pipeline em um monólito não estruturado.
- [Erro comum] Ignorar recuperação de erros fatais até produção, deixando execuções pela metade sem saída segura nem reprocessamento.

### Links
- [implements] **measuring-governing-characteristics/sec-6-2-fitness-functions**: A Figura 12-2 aplica Pipeline diretamente na implementação de uma função de aptidão contínua em produção medindo características operacionais.
- [contrasts-with] **modular-monolith-architecture/sec-11-3-governance-teams-and-ratings**: Contrasta regras rígidas de ArchUnit no Monólito Modular com governança por tags (`@Filter`) quando papéis comportamentais resistem à verificação puramente estrutural.

- **Termos de busca:** pipeline data topology continuous fitness function AWS Step Functions Standard exactly once Express idempotent Lambda common risks bidirectional error handling pipe contracts Java annotations @Filter @FilterEntrypoint C# custom attributes

---

## §12.3 · Topologias de Equipe, Avaliações 2ª Edição, Quando Usar/Evitar e Caso Kafka-para-MongoDB (pp. 298–307)

> **Ideia simples:** O Pipeline é agnóstico à topologia de equipes (encaixando-se bem em equipes alinhadas a fluxo, habilitadoras, de subsistema complicado e de plataforma). Avaliado na 2ª Edição com Custo `$`, particionamento Técnico, 1 quantum, Simplicidade 4★, Testabilidade/Evoluibilidade/Responsividade 3★, Modularidade/Manutenibilidade/Implantabilidade 2★ e Escalabilidade/Elasticidade/Tolerância a falhas 1★ (implantação monolítica), destaca-se em EDI, ETL, Apache Camel e telemetria em streaming como Kafka → Service Info Capture → filtros Duration/Uptime → MongoDB.

**Considerações sobre Topologia de Equipe (§12.7, pp. 298–300):** Ao contrário de estilos presos a um formato organizacional, o Pipeline é essencialmente **agnóstico à topologia de equipe** e apoia bem os quatro tipos: (1) **Equipes alinhadas a fluxo** — fluxos pequenos e autônomos correspondem perfeitamente à posse ponta a ponta; (2) **Equipes habilitadoras** — alta modularidade técnica permite que especialistas façam experimentos plugando filtros paralelos sem perturbar o fluxo principal (ex.: inserir um transformador alternativo após `Time Series Selector` consumindo os mesmos dados sem afetar `Trend Analyzer`); (3) **Equipes de subsistema complicado** — passagens unidirecionais isolam complexidade especializada em um único filtro; e (4) **Equipes de plataforma** — aproveitam a modularidade via ferramentas, serviços, APIs e tarefas compartilhadas.

**Avaliações de Características na 2ª Edição (§12.8, pp. 300–302, Figura 12-3 p. 301):** O Pipeline é **tecnicamente particionado** (por tipos de filtro) com **1 quantum arquitetural** na forma monolítica padrão. Pontos fortes: **Custo geral `$`**, **Simplicidade (4★)** e **Testabilidade / Evoluibilidade / Responsividade (3★)** — ligeiramente à frente de Camadas em testabilidade e evoluibilidade porque filtros individuais (como `Duration Calculator` na Figura 12-4) podem ser modificados isoladamente. **Modularidade, Manutenibilidade e Implantabilidade ficam em 2★** porque o deploy monolítico mantém cerimônia, risco e escopo amplo de regressão. **Escalabilidade, Elasticidade e Tolerância a falhas recebem 1★**: uma falta de memória (OOM) em um filtro derruba todo o monólito, e reinicializações monolíticas elevam o **MTTR (startup em minutos)**. Distribuir filtros de forma assíncrona eleva escalabilidade, elasticidade e tolerância a falhas — pagando o trade-off clássico em custo e simplicidade.

**Quando Usar e Quando Não Usar (§12.8.1–12.8.2, pp. 302–303):** **Use** Pipeline para sistemas de qualquer complexidade com **etapas distintas, ordenadas, determinísticas e unidirecionais**, especialmente com prazos apertados e orçamento restrito. **Não use** Pipeline monolítico quando alta escalabilidade, elasticidade ou tolerância a falhas forem mandatórias (a menos que distribuído), quando houver **comunicação bidirecional de ida e volta** ou para **fluxos não determinísticos** — empilhar muitos filtros Testadores complica demais o estilo e degrada manutenibilidade, testabilidade, implantabilidade e confiabilidade (use **Arquitetura Orientada a Eventos, Cap. 15**).

**Exemplos de Mercado e Caso Kafka-para-MongoDB (§12.9, pp. 303–307, Figura 12-4 p. 305):** Ferramentas clássicas incluem **EDI (Electronic Data Interchange)**, **ETL (Extract, Transform, Load)** e orquestradores/mediadores como **Apache Camel**. Na **Figura 12-4**, telemetria de serviços chega via **Apache Kafka**: (1) **Service Info Capture** (*produtor*) assina o tópico Kafka e encaminha os dados; (2) **Duration filter** (*testador*) verifica se o evento é de duração de requisição (ms) — se sim, envia ao **Duration Calculator** (*transformador*); se não, encaminha ao **Uptime filter** (*testador*); (3) **Uptime filter** (*testador*) verifica se o evento é de uptime — se sim, envia ao **Uptime Calculator** (*transformador*); se não, o pipeline encerra (`end`, evento irrelevante); (4) ambas as calculadoras encaminham métricas tratadas para **Database Output** (*consumidor*), que persiste no **MongoDB**. Estender o pipeline para uma nova métrica (ex.: *tempo de espera de conexão ao banco*) basta adicionar um novo par Testador + Transformador após `Uptime filter` sem alterar filtros existentes.

### Princípio: Case Fluxos Unidirecionais Determinísticos com Pipeline Monolítico — e Reserve EDA para Não Determinismo
- **Regra:** Escolha Pipeline quando o processamento for linear, determinístico e restrito em orçamento; distribua filtros de forma assíncrona apenas se as características 1★ virarem gargalo real, e migre para Orientada a Eventos se ramificações de testadores proliferarem.
- **Por que vale:** Preserva 4★ de simplicidade e custo `$` onde mais rendem, evitando transformar o Pipeline em um emaranhado insustentável de ramificações condicionais de Testadores.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (2nd Edition (O'Reilly Media, March 2025 · ISBN 978-1-098-17551-1)):**
- Mostra que Pipeline se encaixa nas quatro Topologias de Equipe (Alinhada a fluxo, Habilitadora com exemplo de transformador experimental paralelo, Subsistema complicado, Plataforma) (pp. 298–300).
- Publica as notas exatas da 2ª Edição na Figura 12-3 (p. 301): Custo `$`, Técnico, 1 quantum, Simplicidade 4★, Modularidade 2★, Manutenibilidade 2★, Testabilidade 3★, Implantabilidade 2★, Evoluibilidade 3★, Responsividade 3★, Escalabilidade 1★, Elasticidade 1★, Tolerância a falhas 1★.
- Explica queda total por OOM e MTTR em minutos na tolerância a falhas 1★, além do trade-off de distribuição assíncrona vs. custo/simplicidade (p. 302).
- Cita EDI, ETL, Apache Camel, direciona fluxos não determinísticos à Arquitetura Orientada a Eventos (Cap. 15) e detalha o pipeline Kafka → MongoDB (Figura 12-4) mais a extensibilidade para tempo de espera de conexão ao banco (pp. 302–307).

**Inferência:**
- Se mais de ~30–40% dos filtros em um pipeline de negócio forem Testadores condicionais roteando ramos divergentes, o fluxo é na prática não determinístico e merece reavaliação como Arquitetura Orientada a Eventos.

*A topologia Kafka-para-MongoDB e a extensão de tempo de espera de conexão vêm diretamente da Figura 12-4 e pp. 304–306; o trecho Apache Camel abaixo é um exemplo criado ilustrando a topologia exata do livro.*

### Exemplo Prático (Criado): Pipeline de Telemetria Kafka-para-MongoDB (Figura 12-4) em DSL de Rota Apache Camel
- **Cenário:** Implementando o pipeline de telemetria da Figura 12-4 do livro — mais a extensão proposta no capítulo para `dbWaitTime` (p. 306) — em Apache Camel (citado na p. 303).
- **Implementação:** Separe consumo Kafka (`Service Info Capture`), qualificação (`Duration filter`, `Uptime filter` e novo filtro `DB wait`), cálculo (`DurationCalculator`, `UptimeCalculator`) e persistência MongoDB (`Database Output`).

```text
// Created Example modeling FSA2 Figure 12-4 (p. 305) in Apache Camel DSL
from("kafka:service-telemetry")                          // Producer: Service Info Capture
  .choice()
    .when(simple("${header.metricType} == 'DURATION'"))  // Tester: Duration filter
      .bean(DurationCalculator.class)                    // Transformer: Duration Calculator
      .to("mongodb:telemetryDb?collection=metrics&operation=insert") // Consumer: DB Output
    .when(simple("${header.metricType} == 'UPTIME'"))    // Tester: Uptime filter
      .bean(UptimeCalculator.class)                      // Transformer: Uptime Calculator
      .to("mongodb:telemetryDb?collection=metrics&operation=insert")
    .when(simple("${header.metricType} == 'DB_WAIT'"))   // Extensibility (p. 306): DB wait filter
      .bean(DbWaitCalculator.class)
      .to("mongodb:telemetryDb?collection=metrics&operation=insert")
    .otherwise()
      .stop();                                           // End: drop irrelevant telemetry
```

- **Resultado:** Adicionar a nova métrica de tempo de espera de conexão ao banco exige zero edição em `DurationCalculator` ou `UptimeCalculator`, provando a evoluibilidade e testabilidade 3★ do Pipeline.

### Como Aplicar
1. Confirme na Figura 12-3 se Escalabilidade, Elasticidade e Tolerância a falhas 1★ cabem no SLA — ou orce filtros distribuídos assíncronos.
2. Valide que o fluxo é determinístico e unidirecional em vez de conversacional ou fortemente ramificado por eventos.
3. Atribua posse ponta a ponta a uma equipe alinhada a fluxo, permitindo que equipes habilitadoras ou de subsistema complicado pluguem filtros experimentais ou especializados.
- **Onde usar:** Tradutores EDI, jobs ETL em lote/streaming, integrações Apache Camel e pipelines de telemetria com orçamento e prazos apertados.
- **Quando NÃO usar:** Fluxos não determinísticos (que viram espaguete de filtros Testadores — use Arquitetura Orientada a Eventos, Cap. 15) ou sistemas 24x7 de alta elasticidade/tolerância a falhas em implantação monolítica.
- **Verificação:** Você confirmou que o raio de explosão de OOM e o MTTR monolítico em minutos são aceitáveis, e que as ramificações de Testadores continuam mínimas e determinísticas?

### Trade-Offs e Erros Comuns
- **Pipeline Monolítico (custo `$`, simplicidade 4★) vs. Pipeline Distribuído Assíncrono** Manter o Pipeline monolítico preserva custo `$` e simplicidade 4★ com testabilidade/evoluibilidade 3★, aceitando 1★ em escalabilidade, elasticidade e tolerância a falhas (OOM derruba toda a unidade; MTTR em minutos). Distribuir filtros assincronamente melhora essas notas operacionais sacrificando custo e simplicidade.
- [Erro comum] Simular fluxos não determinísticos empilhando filtros Testadores em cascata, destruindo manutenibilidade, testabilidade, implantabilidade e confiabilidade.
- [Erro comum] Rodar pipeline monolítico em processo único para cargas com SLA estrito de failover sub-segundo nas quais o OOM de um filtro derruba todo o serviço.

### Links
- [contrasts-with] **layered-architecture/sec-10-3-governance-teams-ratings-and-use-cases**: O Pipeline melhora Testabilidade (3★ vs. 2★) e Evoluibilidade (3★ vs. 1★) frente à Arquitetura em Camadas mantendo custo `$` e 1 quantum.
- [contrasts-with] **modular-monolith-architecture/sec-11-3-governance-teams-and-ratings**: Contrasta pipelines tecnicamente particionados (Simplicidade 4★, Evoluibilidade 3★) com Monólitos Modulares particionados por domínio (Simplicidade 5★, Evoluibilidade 2★).

- **Termos de busca:** pipeline team topologies stream-aligned enabling complicated-subsystem platform 2e star ratings Figure 12-3 cost simplicity 4 stars testability evolvability responsiveness 3 stars scalability elasticity fault tolerance 1 star MTTR OOM EDI ETL Apache Camel Kafka MongoDB Duration Uptime filter

---

## Todas as 4 Figuras Inspecionadas (Redesenhos Originais)

### undefined (p. 289, PDF 289) — Topologia Básica da Arquitetura de Pipeline (Tubos e Filtros)
- **O que mostra:** Cinco componentes Filtro autônomos de propósito único ligados sequencialmente por setas de Tubo unidirecionais ponto a ponto formando uma cadeia de mão única (Produtor → Transformadores → Testador → Consumidor).
- **Como ler:** Siga as setas direcionais de Tubo desde o filtro Produtor de entrada, passando pelos filtros intermediários de transformação/teste, até o filtro Consumidor final; note que nenhuma seta volta.
- **Insight:** Impor tubos estritamente unidirecionais ponto a ponto mantém cada filtro independente, sem estado e componível — evitando acoplamento conversacional entre estágios.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-12-1.svg

```text
[Filter: Producer] --Pipe--> [Filter: Transformer] --Pipe--> [Filter: Transformer]
                                                                     |
                                                                    Pipe
                                                                     v
                             [Filter: Consumer] <--Pipe-- [Filter: Tester]
```

### undefined (p. 293, PDF 293) — Topologias de Dados em Pipeline: Banco Único ou Bancos por Filtro
- **O que mostra:** Um pipeline de função de aptidão contínua em produção no qual Capture Raw Data (produtor) lê o banco Raw Data, Time Series Selector (transformador) lê o banco Selection Rules, Trend Analyzer (transformador) grava no banco Analytics e Graphing Tool (consumidor) gera o relatório gráfico.
- **Como ler:** Acompanhe o fluxo horizontal do pipeline da esquerda para a direita observando o acoplamento vertical independente de dados em cada etapa (leitura nos dois primeiros estágios, persistência de analytics no 3º e relatório visual no 4º).
- **Insight:** Mesmo em um pipeline monolítico, os bancos não precisam ser monolíticos — dar armazenamentos dedicados a filtros especializados desacopla telemetria bruta, regras de configuração e projeções analíticas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-12-2.svg

```text
  [Raw Data DB]
        |
        v
[Capture Raw Data] --> [Time Series Selector] --> [Trend Analyzer] --> [Graphing Tool]
                                ^                        |                    |
                                |                        v                    v
                       [Selection Rules DB]        [Analytics DB]      [Graph Report]
```

### undefined (p. 301, PDF 301) — Arquitetura de Pipeline: Avaliações de Características na 2ª Edição
- **O que mostra:** Quadro exato de avaliações da 2ª Edição para Arquitetura de Pipeline: Custo $, particionamento Técnico, 1 quantum, Simplicidade 4★, Testabilidade 3★, Evoluibilidade 3★, Responsividade 3★, Modularidade 2★, Manutenibilidade 2★, Implantabilidade 2★, Escalabilidade 1★, Elasticidade 1★, Tolerância a falhas 1★.
- **Como ler:** Compare a forte simplicidade estrutural e o baixo custo à esquerda com as notas 3★ de engenharia/responsividade e o teto operacional 1★ (escalabilidade, elasticidade, tolerância a falhas) à direita.
- **Insight:** Pipelines monolíticos superam Camadas em Testabilidade (3★) e Evoluibilidade (3★) mantendo custo `$`, mas elevar os limites operacionais 1★ exige distribuir filtros assincronamente com maior custo e complexidade.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-12-3.svg

```text
Cost: $ | Partition: Technical | Quanta: 1
Simplicity: 4/5 | Modularity: 2/5 | Maintainability: 2/5
Testability: 3/5 | Deployability: 2/5 | Evolvability: 3/5
Responsiveness: 3/5 | Scalability: 1/5 | Elasticity: 1/5 | Fault tolerance: 1/5
```

### undefined (p. 305, PDF 305) — Exemplo de Arquitetura de Pipeline: Telemetria Kafka para MongoDB
- **O que mostra:** Pipeline de telemetria em streaming de Kafka → Service Info Capture (produtor) → Duration filter (testador) → Uptime filter (testador) → end, ramificando condicionalmente para Duration Calculator (transformador) e Uptime Calculator (transformador), ambos alimentando Database Output (consumidor) → MongoDB.
- **Como ler:** Siga as setas contínuas para o fluxo incondicional e as setas tracejadas saindo dos dois Testadores indicando despacho condicional às calculadoras ou repasse de eventos não correspondentes até `end`.
- **Insight:** Separar ingestão Kafka, qualificação de métrica (testadores), cálculo (transformadores) e persistência MongoDB (consumidor) permite adicionar novas métricas (como tempo de espera de BD) sem alterar calculadoras existentes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/fundamentos-arq/fig-12-4.svg

```text
[Kafka] -> [Service Info Capture (producer)] -> [Duration filter (tester)] - -> [Uptime filter (tester)] - -> end
                                                       |                                |
                                                       v                                v
                                              [Duration Calculator]            [Uptime Calculator]
                                                  (transformer)                    (transformer)
                                                       \________________ ______________/
                                                                        v
                                                            [Database Output (consumer)] -> [MongoDB]
```
