# Trabalhando Efetivamente com Código Legado — Técnicas Cirúrgicas para Alterar, Testar e Evoluir Sistemas em Produção Sem Testes com Segurança

- **Código:** WELC
- **Autores:** Michael C. Feathers
- **Edição:** 1ª Edição (2004 · 25 capítulos · 3 partes · 24 Técnicas de Quebra de Dependências) (Prentice Hall, 2004 · 458 pp.)
- **Pilar:** Evolução de Legado e Refatoração Segura
- **Leitor Interativo:** https://software-engineering-brain.vercel.app/pt/books/legacy-code

## Tese Central

Código legado é simplesmente código sem testes — independentemente da idade, linguagem ou elegância aparente — porque sem testes unitários automatizados não há como saber se uma alteração preserva o comportamento existente ou o quebra silenciosamente. Evoluir com segurança exige abandonar o 'Editar e Rezar' em favor de 'Cobrir e Modificar': fazer incisões mínimas, conservadoras e preservadoras de comportamento nas costuras (seams) naturais do programa para quebrar dependências, congelar o comportamento real com testes de caracterização rápidos e só então adicionar funcionalidades ou refatorar. Com o tempo, essas áreas cobertas crescem como ilhas emergindo do oceano até formarem continentes de código testado e evolutivo.

## Estrutura do Livro

Organizado como um manual cirúrgico em três partes. A Parte I (Capítulos 1–5) estabelece a mecânica da mudança: preservação de comportamento, ciclos de feedback, o Algoritmo de Mudança em Código Legado, Sensoriamento vs. Separação, o Modelo de Costuras (Seams) e ferramentas de apoio. A Parte II (Capítulos 6–24) funciona como um guia prático em formato de perguntas reais de produção — prazos curtos, builds lentos, classes impossíveis de instanciar, métodos monstros, estado global, projetos procedurais em C e desmotivação da equipe. A Parte III (Capítulo 25) entrega o catálogo canônico de 24 Técnicas de Quebra de Dependências projetadas para serem aplicadas com segurança antes mesmo de existirem testes.

### Como Explicar para Humanos

Ensine este livro pela metáfora do cirurgião: você não obriga um paciente em estado crítico a correr uma maratona antes de estabilizar os sinais vitais. Comece pela definição operacional de Feathers (legado = código sem testes) e pelo Dilema do Código Legado (para mudar com segurança precisamos de testes, mas para colocar testes precisamos mudar o código). Em seguida, domine o Modelo de Costuras (Objeto, Link e Pré-processamento) e Sensoriamento vs. Separação. A partir daí, use a Parte II como índice diagnóstico de plantão — vá direto ao sintoma que enfrenta hoje e combine-o com as mecânicas conservadoras do Capítulo 25.

### Como Operacionalizar em LLMs e Agentes

Nunca execute reescritas amplas e especulativas em arquivos sem testes. Operacionalize o WELC como uma máquina de estados rigorosa: (1) identifique pontos de mudança, (2) rastreie a propagação de efeitos e localize pontos de interceptação/pinch points, (3) aplique a menor técnica conservadora de quebra de dependências (Capítulo 25) com edições guiadas pelo compilador e preservando assinaturas, (4) congele o comportamento atual com testes de caracterização rápidos (<10ms cada, sem I/O de banco/rede/disco) e (5) implemente a alteração solicitada via TDD, Sprout ou Wrap antes de refatorar. Suspenda o perfeccionismo estético na incisão inicial — cicatrize as marcas somente após a rede de proteção ficar verde.

## Princípios Fundamentais

- **Código Legado É Código Sem Testes:** Código sem testes unitários automatizados é código legado, não importa quão limpo ou recente seja; com testes você verifica o comportamento rapidamente, e sem eles nunca sabe se a mudança melhorou ou piorou o sistema.
- **Cobrir e Modificar em Vez de Editar e Rezar:** Substitua o cuidado baseado em palpites ('Editar e Rezar') por um Algoritmo de Mudança em Código Legado repetível em cinco etapas que envolve os pontos de mudança com testes unitários rápidos antes de alterar comportamento.
- **Quebre Dependências para Sensoriamento e Separação:** Toda quebra de dependência antes dos testes serve a um de dois objetivos: Sensoriamento (observar valores ou efeitos colaterais produzidos pelo código) ou Separação (executar o código de forma independente em um test harness).
- **Explore Costuras (Seams) e Pontos de Habilitação:** Uma costura (seam) é um ponto onde você pode alterar o comportamento do programa sem editar naquele local; toda costura possui um ponto de habilitação onde se decide entre o comportamento de produção e o de teste.
- **Caracterize o Comportamento Real Antes de Alterá-lo:** Testes de caracterização documentam o que o código legado realmente faz hoje — incluindo peculiaridades — atuando como uma morsa mecânica que detecta desvios comportamentais indesejados durante a refatoração.
- **Suspenda a Estética na Primeira Incisão:** Edições de quebra de dependências sem testes devem priorizar segurança verificável pelo compilador em vez de pureza de design; aceite cicatrizes cirúrgicas temporárias para deixar os testes verdes e depois cure o design sob cobertura.
- **Expanda Ilhas Testadas até Formarem Continentes:** Nunca tente uma reescrita big-bang de um sistema legado; entregue mudanças incrementais de negócio enquanto expande núcleos testados e mais limpos ao redor das áreas ativas de mudança até que a facilidade de alterar vire regra.

---

## Cap. 1: Alterando Software

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** I · A Mecânica da Mudança
- **Páginas:** pp. 3–8
- **Foco:** Preservação de Comportamento e Risco
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#changing-software

> **Ideia central:** Toda alteração em software se enquadra em quatro categorias — adicionar funcionalidade, corrigir bug, melhorar design ou otimizar recursos — e em todas elas o principal risco de engenharia é preservar a imensa superfície de comportamento existente da qual os usuários dependem.

### Mapa de Seções

- **1.1 · Quatro Razões para Alterar Software:** Feathers classifica toda modificação em software em quatro razões: adicionar funcionalidade, corrigir bug, melhorar o design (refatoração) e otimizar o uso de recursos. Em vez de se prender a disputas organizacionais sobre se uma demanda é 'feature' ou 'bug', o engenheiro deve analisar três dimensões ortogonais: Estrutura, Funcionalidade e Uso de Recursos. Refatoração mantém a funcionalidade invariante enquanto melhora a estrutura; otimização mantém a funcionalidade invariante enquanto reduz tempo ou memória.
  - Adicionar funcionalidade e corrigir bug alteram estrutura e funcionalidade, diferindo mais na percepção dos stakeholders.
  - Refatoração modifica a estrutura interna mantendo a funcionalidade externa invariante.
  - Otimização altera o consumo de recursos (CPU, memória, latência) mantendo a funcionalidade invariante.
  - Adicionar código novo não chamado não altera o comportamento até ser conectado a um fluxo de execução; conectá-lo quase sempre toca sutilmente o comportamento atual.
- **1.2 · Preservando Comportamento e Mudança Arriscada:** Usuários gostam de novas capacidades, mas quebrar comportamentos dos quais já dependem destrói a confiança imediatamente. Mesmo ao criar funcionalidades, a fatia de comportamento nova ou alterada é minúscula comparada à massa de comportamento existente que precisa continuar intacta. Para mitigar o risco de mudança, engenheiros precisam responder a três perguntas centrais: quais mudanças precisamos fazer, como saberemos que fizemos corretamente e como saberemos que não quebramos nada mais?
  - Comportamento é o ativo mais valioso do software porque os usuários dependem dele diariamente.
  - O risco não vem apenas da quantidade de comportamento existente, mas da incerteza sobre quais comportamentos estão expostos durante a edição.
  - Toda mudança segura exige respostas explícitas a três perguntas: O que mudar? Como verificar o novo comportamento? Como provar que nada mais quebrou?

### Fundamentação Teórica

A manutenção de software é majoritariamente um exercício de preservação de comportamento, e não de criação pura do zero. Quando equipes debatem se mover e animar um logotipo é correção de bug ou nova feature, perdem de vista o eixo técnico crítico: adicionar comportamento versus modificar ou remover comportamento existente. Adicionar código isolado raramente quebra usuários; modificar fluxo de controle existente ou estado compartilhado traz risco assimétrico, pois uma única regressão corrói a confiança conquistada.

Analisar mudanças sob Estrutura, Funcionalidade e Uso de Recursos revela por que misturar tipos de mudança simultaneamente multiplica o risco. Se você refatora estrutura interna, corrige um bug e otimiza alocação de memória no mesmo commit sem verificação automatizada, qualquer falha se torna quase impossível de diagnosticar. Separar refatoração estrutural de modificação funcional — mantendo a funcionalidade rigorosamente constante durante passes estruturais — é a base da evolução controlada.

### Princípios e Regras

- **Imperativo da Preservação de Comportamento:** Trate o comportamento existente em produção como uma invariante que deve ser verificada ativamente, e não presumida passivamente, em toda mudança de código. *(A proporção entre comportamento preservado e comportamento adicionado é esmagadoramente alta; não editar uma linha não garante preservação se dependências compartilhadas ou efeitos colaterais mudarem.)*
- **Separe os Modos de Mudança:** Nunca misture refatoração estrutural, edições funcionais de feature/bug e otimização de performance no mesmo passo sem verificação. *(Manter a funcionalidade invariante durante refatorações e otimizações torna qualquer regressão imediatamente atribuível a uma única pequena edição.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 1.1 (p. 30) — Preservando Comportamento Existente vs. Adicionando Novo Comportamento

- **O que mostra:** Uma barra horizontal que contrasta visualmente a extensa região cinza rotulada 'Existing Behavior' com uma estreita faixa branca na extremidade direita rotulada 'New Behavior', ilustrando quão pequena é qualquer mudança diante do que precisa permanecer intacto.
- **Insight central:** Mesmo ao entregar uma grande funcionalidade, mais de 95% da responsabilidade de engenharia consiste em provar que a extensa barra cinza existente não quebrou sutilmente.

```text
+----------------------------------------------------------+-----+
|                    EXISTING BEHAVIOR                     | NEW |
|             (Must be preserved intact!)                  |     |
+----------------------------------------------------------+-----+
                            ^                                 ^
                   Massive surface at risk             Target change
```

### Exemplos Práticos e Casos de Uso

#### Separando Preparação Estrutural de Mudança Comportamental em um Calculador de Faturamento

- **Cenário:** Produto solicita uma nova faixa de desconto de fidelidade dentro de um calculador de faturas de 300 linhas sem testes, difícil de ler e com consultas redundantes ao banco.
- **Implementação:** Divida a tarefa em três commits explícitos guiados pela matriz das quatro razões: (1) adicione testes de caracterização sobre as saídas atuais da fatura, (2) refatore puramente a estrutura para extrair uma costura de política de desconto sem alterar saídas e (3) adicione o comportamento da faixa de fidelidade com novos testes unitários — adiando a otimização de consultas para um passo próprio com benchmark.

```text
Commit 1 (Safety Net)   : Add InvoiceCalculatorCharacterizationTest -> 0 prod code edits
Commit 2 (Refactoring)  : Extract DiscountPolicy interface -> Structure changes, Functionality INVARIANT
Commit 3 (Feature)      : Add LoyaltyDiscountPolicy + unit tests -> New behavior isolated
Commit 4 (Optimization) : Batch rate lookups + benchmark -> Resource Usage changes, Functionality INVARIANT
```

- **Resultado:** Cada commit tem um único eixo verificável; se a latência ou os totais em produção desviarem, o git bisect isola o modo exato de mudança em minutos.

### Como Aplicar

1. Classifique sua tarefa atual em Estrutura, Funcionalidade e Uso de Recursos antes de tocar em qualquer arquivo.
2. Anote respostas explícitas para as três perguntas de risco de Feathers: o que precisa mudar, como verificar o novo comportamento e como confirmar que o comportamento existente foi preservado.
3. Mantenha commits de refatoração estrutural estritamente separados de commits funcionais de correção ou nova funcionalidade.
4. Trate toda otimização como uma mudança invariante em funcionalidade, apoiada tanto por testes de comportamento quanto por medições de recursos.

- **Onde usar:** No início de todo ticket, PR ou correção de incidente em qualquer base de código em produção — especialmente sistemas de alta criticidade ou cobertura de testes incompleta.
- **Quando evitar:** Protótipos descartáveis ou spikes explicitamente programados para exclusão, nos quais nenhum usuário depende da preservação de comportamento prévio.
- **Verificação:** Inspecione o git diff antes do merge: cada commit modifica apenas seu eixo declarado (por exemplo, um commit de refatoração mantém as asserções de teste idênticas antes e depois).

### Trade-Offs e Decisões de Engenharia

- **PR único misturando tudo vs. commits sequenciais de eixo único (Refatoração Preparatória -> Feature -> Otimização)?** Edições agrupadas parecem mais rápidas na hora, mas mascaram regressões durante revisão e rollback. Commits sequenciais de eixo único adicionam pequena cerimônia enquanto tornam toda mudança comportamental auditável e reversível com segurança.
- **Otimizar imediatamente durante a feature vs. adiar otimização para um passe dedicado?** Otimizar prematuramente durante a implementação de uma feature entrelaça ajuste de recursos com lógica de negócio ainda não validada. Adiar a otimização até existirem testes funcionais permite otimizar com segurança garantindo saídas invariantes.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Refatoração oportunista ('drive-by') dentro de um PR de correção em código sem testes, tornando impossível saber se um novo defeito veio da correção ou da limpeza.
- Armadilha de LLM: Pedir a um agente de IA para 'limpar e corrigir este arquivo legado' em um único prompt — agentes reescrevem formatação, estrutura e lógica simultaneamente, quebrando comportamentos de borda em silêncio.

### Conexões no Quadro Geral

- **philosophy-design** (Tactical vs. Strategic Programming & Complexity): Enquanto Ousterhout defende o investimento estratégico para evitar o acúmulo de complexidade, Feathers aborda o que fazer quando anos de programação tática já criaram uma base sem testes que precisa preservar o comportamento existente.
- **pragmatic-programmer** (Orthogonality & Reversibility): Separar Estrutura, Funcionalidade e Uso de Recursos operacionaliza a ortogonalidade pragmática para que mudanças permaneçam localizadas e reversíveis.

---

## Cap. 2: Trabalhando com Feedback

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** I · A Mecânica da Mudança
- **Páginas:** pp. 9–20
- **Foco:** Ciclos de Feedback e Algoritmo de Mudança
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#working-with-feedback

> **Ideia central:** Substitua o arriscado 'Editar e Rezar' por 'Cobrir e Modificar' usando testes unitários rápidos e isolados junto ao Algoritmo de Mudança em Código Legado em cinco passos — quebrando dependências conservadoramente para resolver o Dilema do Código Legado.

### Mapa de Seções

- **2.1 · Editar e Rezar vs. Cobrir e Modificar:** Existem duas formas fundamentalmente diferentes de alterar software. 'Editar e Rezar' depende de cuidado manual extremo, leitura atenta, edição e cliques manuais torcendo para nada quebrar. 'Cobrir e Modificar' coloca uma rede de proteção de testes automatizados ao redor do código alterado para que os testes atuem como uma morsa de software — segurando o comportamento ao redor e dando feedback imediato diante de qualquer erro.
  - Cuidado sozinho não evita regressões em sistemas complexos; feedback automatizado rápido evita.
  - Testes de regressão atuam como uma morsa de software que prende o comportamento atual no lugar enquanto você trabalha.
  - Trabalhar com rede de proteção aumenta simultaneamente a segurança e a velocidade de entrega.
- **2.2 · O Que É Teste Unitário? e Testes de Nível Superior:** Feathers define duas qualidades rigorosas para testes unitários genuínos: rodam rápido e ajudam a localizar erros rapidamente. Um teste unitário que leva 1/10 de segundo (100ms) já é lento em escala (30.000 testes = quase 1 hora). Qualquer teste que acessa banco de dados, atravessa a rede, toca o sistema de arquivos ou exige configuração especial de ambiente NÃO é teste unitário — pode ser um teste de integração ou cenário de alto nível valioso, mas precisa ficar separado da suíte unitária rápida.
  - Os 4 desqualificadores de Feathers: um teste NÃO é unitário se acessa banco, atravessa a rede, toca o sistema de arquivos ou exige edição de configuração/ambiente.
  - 100ms por teste é lento; mire em <=10ms para que os desenvolvedores realmente executem a suíte continuamente.
  - Testes de nível superior travam o comportamento de grupos de classes, mas sofrem com execução lenta, baixa localização de erro e setup difícil.
- **2.3 · Coberturas de Teste e o Dilema do Código Legado:** Para cobrir um ponto de mudança, é preciso instanciar sua classe em um test harness — o que frequentemente falha porque construtores exigem bancos ativos, servlets ou telas de UI. Isso expõe o Dilema do Código Legado: 'Quando mudamos código, devemos ter testes. Para colocar testes, frequentemente precisamos mudar o código.' Quebrar dependências conservadoramente (como Primitivize Parameter ou Extract Interface) pode deixar pequenas 'cicatrizes cirúrgicas' estéticas, que podem ser curadas depois que os testes cobrirem a área.
  - O Dilema do Código Legado é resolvido com edições conservadoras, mecânicas e verificadas pelo compilador para quebrar dependências antes dos testes.
  - Suspenda a estética de design temporariamente na incisão inicial; cure as cicatrizes quando os testes estiverem verdes.
- **2.4 · O Algoritmo de Mudança em Código Legado:** Feathers destila todo o fluxo de trabalho do livro em cinco passos disciplinados: (1) Identificar pontos de mudança, (2) Encontrar pontos de teste, (3) Quebrar dependências, (4) Escrever testes e (5) Fazer as mudanças e refatorar. Executar esse ciclo em cada tarefa transforma oceanos sem testes em ilhas crescentes — e eventualmente continentes — de código rápido e coberto.
  - Toda tarefa em código legado segue a sequência de 5 passos: Identificar pontos de mudança -> Encontrar pontos de teste -> Quebrar dependências -> Escrever testes -> Fazer mudanças e refatorar.
  - Cada sessão de programação entrega tanto valor de negócio quanto novas ilhas cobertas por testes.

### Fundamentação Teórica

A latência do feedback governa o comportamento da engenharia. Quando a verificação leva 30 minutos de QA manual ou suítes ponta a ponta pesadas, desenvolvedores agrupam edições grandes e arriscadas e evitam refatorar. Quando testes unitários rodam em milissegundos e apontam exatamente a classe que falhou, desenvolvedores dão passos minúsculos e reversíveis, capturando erros segundos após digitá-los.

O Dilema do Código Legado explica por que ordens ingênuas de 'apenas escreva testes unitários primeiro' fracassam em empresas reais: classes legadas fortemente acopladas sequer podem ser instanciadas sem um banco ativo ou container HTTP. Feathers resolve esse paradoxo distinguindo edições comportamentais arriscadas (proibidas sem testes) de refatorações mecânicas e conservadoras de quebra de dependências (permitidas com extremo cuidado antes dos testes para abrir uma costura ao test harness).

### Princípios e Regras

- **Apenas Testes Unitários Rápidos e Isolados:** Mantenha testes que dependem de banco de dados, rede, sistema de arquivos ou configuração de ambiente estritamente fora da suíte rápida de testes unitários. *(Suítes lentas são puladas pelos desenvolvedores, destruindo o ciclo curto de feedback necessário para refatoração incremental segura.)*
- **Siga o Algoritmo de Mudança em Código Legado em 5 Passos:** Nunca edite a lógica de negócio alvo antes de identificar pontos de mudança, localizar pontos de teste, quebrar dependências bloqueadoras e estabelecer testes passando. *(A disciplina na ordem dos passos garante que toda mudança funcional aconteça dentro de uma morsa verificável.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figures 2.1 & 2.2 (p. 38) — InvoiceUpdateResponder Antes e Depois da Quebra de Dependências

- **O que mostra:** A Figura 2.1 (PDF p. 38) mostra InvoiceUpdateResponder fortemente acoplada às classes concretas DBConnection e InvoiceUpdateServlet no construtor enquanto precisamos mudar getResponseText() e Invoice.getValue(). A Figura 2.2 (PDF p. 40) mostra as dependências quebradas via Extract Interface (IDBConnection implementada por DBConnection) e Primitivize Parameter (passando List invoiceIDs em vez de exigir o estado completo do servlet).
- **Insight central:** Duas pequenas refatorações conservadoras — Extract Interface e Primitivize Parameter — transformam uma classe acoplada a servlet e banco de dados em um componente testável em memória sem alterar a lógica de produção.

```text
BEFORE (Fig. 2.1 - Coupled):
  [InvoiceUpdateServlet] <---- [InvoiceUpdateResponder] ----> [DBConnection] --creates--> [Invoice]
                                (needs live Servlet + DB!)

AFTER (Fig. 2.2 - Dependencies Broken):
  [InvoiceUpdateServlet] --passes List invoiceIDs--> [InvoiceUpdateResponder] ----> <<interface>>
                                                                                    [IDBConnection]
                                                                                          ^
                                                                                          |
                                                                           +--------------+--------------+
                                                                     [DBConnection]              [FakeDBConnection]
```

### Exemplos Práticos e Casos de Uso

#### Aplicando o Algoritmo de 5 Passos ao InvoiceUpdateResponder

- **Cenário:** Você precisa modificar InvoiceUpdateResponder.getResponseText() para incluir avisos de multa por atraso, mas o construtor exige uma DBConnection real e um HttpServlet.
- **Implementação:** 1. Ponto de mudança: getResponseText(). 2. Ponto de teste: instância de InvoiceUpdateResponder. 3. Quebre dependências conservadoramente: extraia a interface IDBConnection de DBConnection e passe List<String> invoiceIds via construtor sobrecarregado. 4. Escreva testes de caracterização rápidos em memória com FakeDBConnection. 5. Implemente a lógica de multa e refatore.

```text
// Step 3: Conservative seam preserving existing callers
public interface IDBConnection {
    List<Invoice> getInvoices(Criteria criteria);
}

public class InvoiceUpdateResponder {
    private final IDBConnection db;
    private final List<String> invoiceIds;

    // Existing production constructor delegates to testable constructor
    public InvoiceUpdateResponder(DBConnection db, InvoiceUpdateServlet servlet) {
        this((IDBConnection) db, servlet.getInvoiceIds());
    }
    public InvoiceUpdateResponder(IDBConnection db, List<String> invoiceIds) {
        this.db = db;
        this.invoiceIds = invoiceIds;
    }
}
```

- **Resultado:** Os testes unitários rodam em menos de 2ms sem banco de dados ou container servlet, permitindo alterações iterativas seguras em getResponseText().

### Como Aplicar

1. Audite os testes existentes: separe testes lentos de banco/rede/arquivos em uma suíte de integração para que os testes unitários rodem em segundos.
2. Antes de editar lógica legada, liste explicitamente o Passo 1 (pontos de mudança) e o Passo 2 (pontos de teste).
3. Quebre apenas o mínimo de dependências necessário para instanciar a classe e executar o método em memória.
4. Escreva testes de caracterização afirmando o comportamento atual e confirme que passam.
5. Faça a alteração comportamental solicitada, adicione testes para o novo comportamento e refatore com limpeza.

- **Onde usar:** Toda modificação em um módulo sem testes ou com cobertura precária onde regressões afetariam usuários em produção.
- **Quando evitar:** Módulos greenfield já desenvolvidos com suítes rápidas de TDD onde costuras e testabilidade já existem.
- **Verificação:** Execute os novos testes unitários totalmente offline (sem rede, sem container de banco rodando): eles passam em <50ms no total e falham imediatamente quando você altera propositalmente a linha alvo.

### Trade-Offs e Decisões de Engenharia

- **Escrever testes unitários rápidos e isolados (exigindo quebra de dependências) vs. testes ponta a ponta lentos (zero edições de produção inicialmente)?** Testes E2E de alto nível são úteis como rede inicial grosseira quando o código é extremamente frágil, mas falham em localização de erros e velocidade de feedback. Combine testes smoke grosseiros com testes unitários direcionados assim que abrir costuras.
- **Deixar uma pequena 'cicatriz' de sobrecarga de construtor vs. refatorar todos os 40 chamadores imediatamente?** Manter um construtor de produção que delega para o novo preserva todos os chamadores intactos enquanto libera testes unitários imediatos. Atualizar 40 chamadores antes de ter testes multiplica o raio de impacto sem necessidade.

### Testes Unitários vs. Testes de Nível Superior / Integração em Código Legado

| Dimensão | Testes Unitários Verdadeiros (Feathers) | Testes de Nível Superior / Cenário |
| --- | --- | --- |
| Velocidade de Execução | Milissegundos (<<100ms por teste); suíte executada com frequência | Segundos a minutos; frequentemente adiados para o CI |
| I/O Externo | Zero banco, zero rede, zero disco, zero ajustes de ambiente | Pode invocar bancos reais, servidores HTTP, arquivos ou UI completa |
| Localização de Erros | Aponta imediatamente a classe/método exato que falhou | Sinaliza quebra em várias classes; exige depuração |
| Esforço de Setup no Legado | Exige quebra inicial de dependências em costuras (seams) | Exige ambientes complexos, fixtures e carga de dados |
| Papel Principal no WELC | Morsa rápida no ciclo interno de refatoração e TDD | Rede externa grosseira para fluxos entre múltiplos componentes |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Chamar testes lentos que acessam banco de dados de 'testes unitários' e misturá-los no comando padrão, fazendo engenheiros pararem de rodar testes localmente.
- Armadilha de LLM: Deixar um agente de IA editar lógica legada diretamente ('Editar e Rezar' em velocidade de máquina) sem estabelecer antes um test harness de caracterização passando.

### Conexões no Quadro Geral

- **fundamentos-arq** (Automated Architectural Fitness Functions): Testes unitários atuam como ciclos rápidos de feedback funcional na granularidade de código, complementando fitness functions arquiteturais que protegem características estruturais e operacionais.
- **ai-engineering** (Automated Evaluation Loops): Assim como Feathers recusa o 'Editar e Rezar' em código determinístico, Chip Huyen substitui 'testar prompts no olhômetro' por pipelines automatizados de avaliação antes de iterar sistemas de IA.

---

## Cap. 3: Sensoriamento e Separação

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** I · A Mecânica da Mudança
- **Páginas:** pp. 21–28
- **Foco:** Sensoriamento, Separação e Fakes
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#sensing-and-separation

> **Ideia central:** Sempre que quebramos dependências em código legado para escrever testes, fazemos isso por exatamente duas razões — Sensoriamento (observar efeitos computados) e Separação (executar código de forma independente) — e objetos Fake/Mock são o principal instrumento para sensoriar interações com colaboradores.

### Mapa de Seções

- **3.1 · As Duas Razões para Quebrar Dependências:** Usando a classe NetworkBridge, que configura sockets de hardware via EndPoint, Feathers mostra por que testar classes fortemente acopladas trava em duas frentes distintas. Separação é quebrar dependências para que um trecho de código compile, linke e execute em um test harness sem arrastar o sistema inteiro ou hardware real. Sensoriamento é quebrar dependências para que o teste consiga observar valores e efeitos colaterais enviados a colaboradores quando a classe não oferece retorno direto nem getter.
  - Separação resolve 'Não consigo instanciar ou executar este código sozinho em um test harness'.
  - Sensoriamento resolve 'Executei o código, mas não consigo observar o que ele calculou ou enviou aos colaboradores'.
  - Há dezenas de técnicas para Separação (Capítulo 25), mas um padrão dominante para Sensoriamento: simular (faking) colaboradores.
- **3.2 · Simulando Colaboradores: Objetos Fake e Objetos Mock:** Usando uma classe Sale de ponto de venda acoplada ao display físico de caixa registradora (ArtR56Display), Feathers introduz uma interface Display implementada tanto por ArtR56Display quanto por FakeDisplay. Um objeto fake possui dois 'lados': o lado da interface de produção visto pelo sistema sob teste (showLine) e o lado de sensoriamento visto apenas pelo teste (getLastLine). Objetos mock estendem esse conceito definindo expectativas de chamada antecipadamente e validando asserções internamente via verify().
  - Fakes sustentam testes reais: dividir para conquistar permite verificar a lógica de formatação de Sale independentemente do driver físico do display.
  - Mantenha a referência do fake no teste com seu tipo concreto FakeDisplay (não Display) para que o teste possa chamar métodos de sensoriamento como getLastLine().
  - Fakes simples escritos à mão bastam na maioria das situações legadas, especialmente em linguagens sem frameworks maduros de mock.

### Fundamentação Teórica

Muitos céticos desqualificam testes com objetos fake alegando que 'isso não é um teste real porque não gravou no hardware ou banco de verdade'. Feathers refuta isso com a engenharia de dividir para conquistar: verificar cada pixel em uma tela ainda não provaria o funcionamento total do sistema, enquanto isolar Sale atrás de uma interface Display prova com 100% de precisão o que Sale envia a qualquer display e localiza defeitos imediatamente quando produção falha.

Compreender os 'dois lados' de um objeto fake esclarece o design de testes em qualquer paradigma — inclusive em linguagens não orientadas a objetos como C, onde uma função stub implementa a assinatura de produção de um lado e registra os argumentos em uma estrutura acessível ao teste do outro.

### Princípios e Regras

- **Diagnostique Sensoriamento vs. Separação Explicitamente:** Antes de introduzir qualquer dublê de teste ou interface, identifique se o bloqueio é Separação (não executa), Sensoriamento (não observa) ou ambos. *(Separação pode exigir apenas um colaborador nulo/stub mínimo, enquanto Sensoriamento exige gravar estado ou expectativas no lado do dublê voltado ao teste.)*
- **Mantenha Fakes Enxutos e Focados:** Construa o objeto fake mais simples que registre apenas os dados necessários para sensoriar o comportamento sob teste; evite reimplementar colaboradores inteiros de produção dentro de fakes. *(Fakes complexos desenvolvem seus próprios bugs e espelham premissas de produção, corroendo a confiabilidade dos testes.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figures 3.1, 3.2 & 3.3 (p. 46) — Extraindo a Interface Display de Sale para Sensoriamento e Separação

- **O que mostra:** Uma progressão UML em três passos (PDF pp. 46–47): Fig 3.1 mostra Sale(+scan) monolítica; Fig 3.2 extrai a classe concreta ArtR56Display(+showLine); Fig 3.3 introduz <<interface>> Display com ArtR56Display e FakeDisplay(+showLine, +getLastLine, -lastLine) implementando-a.
- **Insight central:** Mover o I/O de hardware para trás de uma interface estreita de um único método desacopla a lógica de negócio de dispositivos físicos em dois passos minúsculos e preservadores de comportamento.

```text
Step 1 (Fig 3.1): [Sale] (buried display hardware calls)
Step 2 (Fig 3.2): [Sale] ---> [ArtR56Display]
Step 3 (Fig 3.3): [Sale] ---> <<interface>> Display { showLine(line) }
                                    ^
                      +-------------+-------------+
              [ArtR56Display]              [FakeDisplay]
              + showLine()                 - lastLine
                                           + showLine()
                                           + getLastLine()
```

#### Figure 3.4 (p. 49) — Os Dois Lados de um Objeto Fake

- **O que mostra:** Caixa UML de FakeDisplay dividida horizontalmente em duas zonas (PDF p. 49): zona superior (-lastLine, +getLastLine()) anotada como 'O que importa para o teste', e zona inferior (+showLine(line)) anotada como 'O que o objeto Sale enxerga'.
- **Insight central:** Um fake faz a ponte entre dois contratos simultaneamente: satisfaz a interface de produção para o SUT enquanto expõe uma sonda de sensoriamento exclusivamente para o teste.

```text
+----------------------------+
|        FakeDisplay         |
+----------------------------+   <-- Test holds FakeDisplay type:
| - lastLine : String        |       reads getLastLine() to SENSE
| + getLastLine() : String   |
+----------------------------+   <-- Sale sees Display interface:
| + showLine(line : String)  |       calls showLine() for SEPARATION
+----------------------------+
```

### Exemplos Práticos e Casos de Uso

#### FakeDisplay de Dois Lados vs. MockDisplay para Leitura de Itens em PDV

- **Cenário:** Sale.scan(barcode) consulta um item e envia texto formatado para o display físico do caixa sem retornar valor.
- **Implementação:** Injete uma interface Display em Sale. No teste, instancie FakeDisplay (mantendo a referência concreta) para capturar a última linha exibida, ou use um MockDisplay que verifica expectativas internamente.

```text
interface Display { void showLine(String line); }

class FakeDisplay implements Display {
    private String lastLine = "";
    public void showLine(String line) { this.lastLine = line; } // Side 1: Production contract
    public String getLastLine() { return lastLine; }             // Side 2: Test sensing probe
}

@Test void displaysScannedItem() {
    FakeDisplay display = new FakeDisplay(); // Hold concrete type for sensing!
    Sale sale = new Sale(display);
    sale.scan("1");
    assertEquals("Milk $3.99", display.getLastLine());
}
```

- **Resultado:** Tanto a Separação (sem hardware de caixa registradora) quanto o Sensoriamento (string formatada verificada com exatidão) são alcançados em 15 linhas sem dependências externas.

### Como Aplicar

1. Identifique o colaborador que impede a execução do teste (Separação) ou esconde efeitos colaterais (Sensoriamento).
2. Isole chamadas brutas de hardware, I/O ou bibliotecas de terceiros em uma classe concreta focada caso estejam inline.
3. Extraia uma interface mínima contendo apenas os métodos realmente chamados pela classe sob teste.
4. Crie uma implementação Fake enxuta armazenando os argumentos observados em campos com getters simples.
5. Mantenha a referência concreta do Fake no método de teste enquanto o passa pela interface ao SUT.

- **Onde usar:** Métodos void, drivers de hardware, enviadores de e-mail/SMS, filas de mensagens, gateways de pagamento ou presenters de UI cuja saída principal é uma chamada a um colaborador.
- **Quando evitar:** Funções puras que retornam valores sem colaboradores externos — basta chamá-las diretamente e verificar o valor retornado.
- **Verificação:** Verifique se o teste falha ao alterar os argumentos enviados ao colaborador (provando o Sensoriamento) e se executa sem nenhum recurso externo real (provando a Separação).

### Trade-Offs e Decisões de Engenharia

- **Objeto Fake escrito à mão vs. Framework de Mock?** Fakes escritos à mão são explícitos, amigáveis à refatoração, funcionam em qualquer linguagem e evitam especificação excessiva e frágil de interações. Frameworks de mock reduzem boilerplate quando há muitos contratos, mas o uso excessivo acopla os testes às sequências internas de chamada.
- **Sensoriar via Colaborador Fake vs. adicionar getters exclusivos de teste nas classes de produção?** Colaboradores fake respeitam o encapsulamento e testam os contratos reais de saída sem inflar APIs de produção; getters exclusivos de teste só servem como atalho temporário pragmático quando quebrar o colaborador é proibitivamente arriscado.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Criar mocks excessivos para toda classe auxiliar interna, fazendo qualquer refatoração de detalhes privados quebrar dezenas de expectativas frágeis.
- Armadilha de LLM: Gerar configurações elaboradas de mocks que espelham linha a linha a implementação do método, criando testes tautológicos que passam mesmo com a lógica de negócio quebrada.

### Conexões no Quadro Geral

- **pragmatic-programmer** (Decoupling & Designing to Test): Extrair interfaces estreitas para Sensoriamento e Separação introduz retroativamente o desacoplamento que O Programador Pragmático recomenda construir desde o primeiro dia.
- **philosophy-design** (Information Hiding & Narrow Interfaces): Interfaces como Display ocultam protocolos de hardware atrás de uma única operação limpa, reduzindo carga cognitiva enquanto habilitam testabilidade.

---

## Cap. 4: O Modelo de Costuras (Seam Model)

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** I · A Mecânica da Mudança
- **Páginas:** pp. 29–44
- **Foco:** Costuras (Seams) e Pontos de Habilitação
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#the-seam-model

> **Ideia central:** Pare de enxergar o software como uma folha monolítica de texto; enxergue-o como uma estrutura cheia de Costuras (Seams) — lugares onde você pode alterar comportamento sem editar naquele local — cada uma controlada por um Ponto de Habilitação em fronteiras de Pré-processamento, Link ou Objeto.

### Mapa de Seções

- **4.1 · Além de 'Uma Grande Folha de Texto' — Definindo Seams e Pontos de Habilitação:** Tratar um programa como uma folha estática de texto faz com que mudar comportamento pareça editar prosa bruta — arriscado e invasivo. Feathers introduz dois conceitos fundamentais: Costura/Seam ('um lugar onde você pode alterar o comportamento do programa sem editar naquele lugar') e Ponto de Habilitação/Enabling Point ('o lugar onde você toma a decisão de usar um comportamento ou outro'). Reconhecer costuras existentes permite desviar dependências problemáticas (como chamadas globais a PostReceiveError) com edições mínimas ou nulas no código sensível.
  - Seam (Costura): onde o comportamento muda sem editar aquela linha exata de código.
  - Enabling Point (Ponto de Habilitação): onde a escolha entre comportamento de produção e de teste é efetivamente feita.
  - Toda costura PRECISA ter um ponto de habilitação — sem ponto de habilitação, um ponto de chamada NÃO é uma costura.
- **4.2 · Costuras de Pré-processamento (Preprocessing Seams):** Em linguagens com pré-processador de macros (notadamente C e C++), a transformação textual ocorre antes da compilação. Inserindo um #include direcionado (ex.: localdefs.h) e definindo macros condicionalmente sob #ifdef TESTING, chamadas como db_update(...) podem ser redirecionadas para variáveis de sensoriamento sem alterar o corpo da função principal. O ponto de habilitação é a flag do compilador ou diretiva #define (ex.: -DTESTING).
  - Disponível em C/C++ (e ecossistemas com macros); altera o código antes de o compilador analisá-lo.
  - O ponto de habilitação fica nas flags de build (-DTESTING) ou em cabeçalhos específicos de teste.
  - Poderosa para dependências pervasivas em C legado, porém opaca — reserve para casos sem costuras mais limpas.
- **4.3 · Costuras de Linkagem (Link Seams):** Linguagens compiladas e gerenciadas resolvem símbolos externos entre unidades de compilação durante a linkagem (linkers estáticos/dinâmicos em C/C++) ou carregamento de classes (CLASSPATH em Java, assemblies .NET, resolução de módulos). Uma Link Seam substitui a biblioteca por uma versão stub/fake em tempo de link ou classpath para que chamadas gráficas ou de SO executem dublês de teste. O ponto de habilitação fica fora do código-fonte — no Makefile, comando do linker ou classpath de teste.
  - Funciona tanto em linguagens compiladas (linkers C/C++) quanto gerenciadas (CLASSPATH Java / loaders dinâmicos).
  - Especialmente eficaz para APIs 'apenas comando' (tell-only), como bibliotecas gráficas, onde stubs ignoram chamadas ou gravam em uma fila de sensoriamento.
  - Como o ponto de habilitação fica fora do código-fonte, torne sempre óbvia a diferença entre os builds de teste e produção.
- **4.4 · Costuras de Objeto (Object Seams):** Em linguagens orientadas a objetos, uma chamada polimórfica como cell.Recalculate() não fixa estaticamente qual método executará — tornando-se uma Object Seam desde que exista um ponto de habilitação (como passar cell por parâmetro ou sobrescrever um método protected em uma subclasse de teste). Crucialmente, instanciar new FormulaCell() diretamente dentro do mesmo método destrói o ponto de habilitação, fazendo com que cell.Recalculate() NÃO seja uma costura até que a construção seja desacoplada.
  - Object Seams são a escolha preferencial em linguagens OO porque seus pontos de habilitação são explícitos no código.
  - Nem toda chamada de método em código OO é uma costura: um 'new ConcreteClass()' inline elimina o ponto de habilitação.
  - Tornar um método auxiliar protected (ou injetar via parâmetro/construtor) cria uma Object Seam limpa.

### Fundamentação Teórica

O Modelo de Costuras (Seam Model) é o modelo mental mais portável de Feathers: transfere-se perfeitamente entre C, C++, Java, C#, TypeScript, Python, Go e Rust porque toda linguagem passa por estágios de pré-processamento/compilação, resolução de módulos/linkagem e despacho em tempo de execução. Sempre que se sentir preso a uma dependência 'intestável', pergunte em qual estágio aquela chamada é resolvida e onde fica seu ponto de habilitação.

A explicitude é o critério decisivo entre os tipos de costura. Costuras de objeto colocam o ponto de habilitação diretamente no código de teste (passando um fake ou instanciando uma subclasse de teste), tornando os testes autodocumentados e fáceis de manter. Costuras de link e pré-processamento escondem o ponto de habilitação em scripts de build, classpaths ou flags do compilador; são salva-vidas valiosos para dependências pervasivas em C/C++, mas o abuso cria suítes misteriosas com 'ação à distância'.

### Princípios e Regras

- **Prefira Costuras de Objeto a Costuras de Link e Pré-processamento:** Adote Costuras de Objeto como padrão em linguagens OO; reserve Costuras de Link e Pré-processamento para dependências pervasivas, de baixo nível ou não-OO onde a interceptação em objeto é impraticável. *(Costuras de objeto mantêm o ponto de habilitação visível dentro de cada teste unitário, evitando acoplamento oculto na configuração de build.)*
- **Verifique se o Ponto de Habilitação Existe:** Um ponto de chamada polimórfico só é uma costura utilizável se o código de teste realmente puder controlar qual implementação chega até ele. *(Construção concreta inline ('new Foo()') ou chamadas estáticas/final eliminam o ponto de habilitação mesmo quando interfaces existem.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 4.1 (p. 64) — Hierarquia Cell Ilustrando Costuras de Objeto e Pontos de Habilitação

- **O que mostra:** Diagrama UML (PDF p. 64) da classe base abstrata Cell { +Recalculate() } com duas subclasses concretas ValueCell e FormulaCell. Logo abaixo, Feathers contrasta um 'Cell cell = new FormulaCell(...); cell.Recalculate();' inline (NÃO é seam por faltar ponto de habilitação) com receber Cell por parâmetro (É uma object seam cujo ponto de habilitação é o chamador).
- **Insight central:** Polimorfismo sozinho não cria uma costura; desacoplar a criação do objeto de seu uso é o que cria o ponto de habilitação.

```text
              +--------------------+
              |   {abstract} Cell  |
              | + Recalculate()    |
              +--------------------+
                        ^
           +------------+------------+
   +---------------+         +---------------+
   |   ValueCell   |         |  FormulaCell  |
   | +Recalculate()|         | +Recalculate()|
   +---------------+         +---------------+

NO SEAM (inline new):               OBJECT SEAM (injected):
  Cell c = new FormulaCell();         void build(Cell c) {  <-- Enabling Point
  c.Recalculate(); // locked!           c.Recalculate();    <-- Seam!
                                      }
```

### Exemplos Práticos e Casos de Uso

#### Três Costuras na Mesma Chamada: CAsyncSslRec::Init()

- **Cenário:** CAsyncSslRec::Init() chama uma função global PostReceiveError(SOCKETCALLBACK, SSL_FAILURE) que dispara um subsistema externo problemático durante testes unitários.
- **Implementação:** Compare as três costuras nesse exato ponto sem alterar a linha em Init(): (1) Object Seam — adicione um método virtual PostReceiveError delegando para ::PostReceiveError e sobrescreva-o em TestingAsyncSslRec; (2) Link Seam — linke os testes contra um .o/.lib fake definindo PostReceiveError vazia; (3) Preprocessing Seam — inclua um cabeçalho de teste redefinindo PostReceiveError como macro sob #ifdef TESTING.

```text
// Option A (Preferred Object Seam — explicit in test code):
class CAsyncSslRec {
protected:
    virtual void PostReceiveError(UINT type, UINT code) {
        ::PostReceiveError(type, code); // preserves production call
    }
};
class TestingAsyncSslRec : public CAsyncSslRec {
protected:
    void PostReceiveError(UINT, UINT) override { /* record for sensing */ }
};

// Option B (Preprocessing Seam in C/C++):
#ifdef TESTING
#define PostReceiveError(t, c) record_error((t), (c))
#endif
```

- **Resultado:** CAsyncSslRec::Init() executa completamente nos testes sem acionar o subsistema externo e sem editar o corpo de Init().

### Como Aplicar

1. Localize a chamada problemática exata dentro do método alvo.
2. Verifique se já existe uma Object Seam (parâmetro, campo, método virtual/protected) e confirme seu ponto de habilitação.
3. Se não houver Object Seam em código OO, crie uma conservadoramente (Extract & Override Call, Parameterize Constructor, Extract Interface).
4. Se estiver em código C/procedural ou com chamadas pervasivas de terceiros, avalie Link Seams (substituição no linker/módulos de teste) ou Preprocessing Seams (#ifdef TESTING).
5. Documente claramente pontos de habilitação de Link/Pré-processamento nos scripts de build para que mantenedores futuros vejam onde o build de teste difere da produção.

- **Onde usar:** Qualquer linguagem ou runtime ao isolar dependências intestáveis (funções globais, singletons, APIs de SO, chamadas estáticas, SDKs de terceiros) para testes unitários.
- **Quando evitar:** Evite introduzir Costuras de Pré-processamento ou Link em bases modernas OO/FP quando uma simples injeção de dependência ou Object Seam resolve o problema de forma transparente.
- **Verificação:** Você consegue nomear explicitamente tanto a Costura (linha exata onde o comportamento desvia) quanto o Ponto de Habilitação (linha exata do teste, flag de build ou alvo do linker que a controla).

### Trade-Offs e Decisões de Engenharia

- **Link Seam com zero edições no código vs. Object Seam com edição mínima?** Link seams não tocam nenhuma linha do código-fonte de produção, sendo ótimas quando não se pode alterar arquivos frágeis em C, mas escondem o cabeamento nos scripts de build e valem globalmente no binário de teste. Object seams exigem uma edição mínima segura, mas mantêm cada teste isolado e legível.
- **Costuras de macro de pré-processamento vs. ponteiros de função em C?** Macros quase não exigem mudança estrutural e preservam a sintaxe de chamada, porém causam bugs obscuros e exigem recompilação por configuração de teste. Ponteiros de função tornam os pontos de habilitação explícitos em runtime ao custo de uma pequena refatoração estrutural.

### Comparação dos Três Tipos de Costura no Modelo de Seams de Feathers

| Tipo de Costura | Mecanismo | Ponto de Habilitação | Explicitude e Manutenção | Melhor Caso de Uso |
| --- | --- | --- | --- | --- |
| Object Seam (Objeto) | Despacho polimórfico / sobrescrita virtual / interface injetada | Dentro do código de teste (argumento, setter ou subclasse de teste) | Alta — explícita por teste, fácil de entender e refatorar | Escolha padrão em Java, C#, C++, TypeScript, Python, Ruby |
| Link Seam (Linkagem) | Arquivo objeto alternativo, biblioteca, CLASSPATH ou resolver de módulos | Fora do código-fonte (Makefile, flags de linker, classpath/bundler de teste) | Média-Baixa — oculta na configuração de build; vale para o processo todo | Bibliotecas C/C++ pervasivas, APIs gráficas/SO, jars estáticos de terceiros |
| Preprocessing Seam (Pré-processamento) | Redefinição de macro (#define) ou #include condicional antes da compilação | Flags do compilador (-DTESTING) ou cabeçalhos de teste | Baixa — substituição textual traz risco de bugs sutis e builds divergentes | Código legado C/C++ com funções globais ou macros profundamente embutidas |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Espalhar blocos #ifdef TESTING por toda a lógica de negócio em produção em vez de isolar um único cabeçalho limpo de costura ou fronteira de objeto.
- Armadilha de LLM: Usar monkey-patching invasivo em runtime (como mocks globais de módulo em Jest/Vitest/Python unittest.mock) em todo teste quando um simples parâmetro de construtor (Object Seam) desacoplaria o design permanentemente.

### Conexões no Quadro Geral

- **arch-hard-parts** (Component Decomposition & Bounded Context Seams): Costuras em nível de código escalam diretamente para costuras arquiteturais — identificar fronteiras limpas de interceptação é o pré-requisito exato para extrair serviços de um monólito com segurança.
- **pragmatic-programmer** (Decoupling & Flexible Architecture): Costuras de objeto incorporam Inversão de Dependência e Código Tímido, garantindo que módulos interajam via contratos substituíveis em vez de pares concretos.

---

## Cap. 5: Ferramentas

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** I · A Mecânica da Mudança
- **Páginas:** pp. 45–54
- **Foco:** Ferramentas de Refatoração e Teste
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#tools

> **Ideia central:** O trabalho eficaz com código legado combina compilador e IDE com ferramentas confiáveis de refatoração automatizada, frameworks xUnit de teste unitário, suporte a mocks/fakes e harnesses de aceitação como FIT/Fitnesse — sem nunca confiar cegamente em ferramentas automatizadas sem verificações de sanidade.

### Mapa de Seções

- **5.1 · Ferramentas de Refatoração Automatizada e Seus Limites de Segurança:** Inspiradas pela tese de Bill Opdyke e pelo Smalltalk Refactoring Browser, IDEs modernas automatizam refatorações como Extract Method ou Rename. Contudo, uma transformação só é uma refatoração verdadeira se preservar estritamente o comportamento. Feathers alerta engenheiros a testarem a sanidade de cada ferramenta (por exemplo, checar se extrair um método com o mesmo nome de um método da superclasse é bloqueado para evitar sobrescrita acidental) e mostra casos onde efeitos colaterais (como um contador oculto em um getter) ainda podem quebrar mesmo com refatoração automatizada.
  - Nunca presuma que uma refatoração de IDE preserva 100% do comportamento sem verificar como ela trata colisões de nomes, sobrescritas e efeitos colaterais.
  - Se uma ferramenta falhar em checagens básicas de segurança, recorra às técnicas manuais conservadoras do Capítulo 23.
  - Refatorações automatizadas reduzem drasticamente erros mecânicos ao lidar com métodos monstros e quebra de dependências.
- **5.2 · Objetos Mock e Harnesses de Teste Unitário (Família xUnit):** Feathers percorre a linhagem xUnit iniciada pelo SUnit de Kent Beck: JUnit (métodos via reflection em Java com setUp/tearDown), CppUnit e o próprio CppUnitLite criado por Feathers (auto-registro via macros evitando o registro manual entediante e recursos tardios de C++ como templates/exceções incompatíveis com compiladores legados) e NUnit (testes orientados a atributos em .NET). Frameworks de mock automatizam a definição de expectativas quando escrever fakes à mão se torna repetitivo.
  - Baixo atrito para adicionar um novo teste (como a macro TEST do CppUnitLite vs. registro manual em suítes) é vital para manter o ritmo de testes.
  - Escolha frameworks de teste compatíveis com as restrições reais do seu compilador e toolchain legados.
  - Todos os ports de xUnit compartilham as mesmas primitivas: casos de teste isolados, fixtures setUp/tearDown, asserções e executores rápidos.
- **5.3 · Harnesses Gerais de Teste (FIT e Fitnesse):** Enquanto xUnit brilha em testes unitários rápidos, testes de aceitação e cenários de alto nível se beneficiam do FIT (Framework for Integrated Tests, de Ward Cunningham) e do Fitnesse (FIT hospedado em wiki colaborativo). Analistas de negócio e desenvolvedores incorporam tabelas de entrada/saída diretamente em documentos HTML/wiki; executar a suíte colore células aprovadas de verde e falhas de vermelho, transformando documentação viva em verificações executáveis de regressão.
  - Use xUnit para feedback unitário rápido voltado a desenvolvedores; use harnesses tabulares/de aceitação (FIT, Fitnesse, Cucumber, Playwright) para especificações de negócio ponta a ponta.
  - Especificações executáveis fecham a lacuna de comunicação entre stakeholders e engenheiros enquanto travam o comportamento macro do legado.

### Fundamentação Teórica

O atrito das ferramentas dita diretamente se as equipes realmente escrevem testes sob pressão de prazo. Feathers criou o CppUnitLite justamente porque declarar um teste no CppUnit em um header, defini-lo no .cpp e registrá-lo manualmente em um método suite() quebrava o fluxo do desenvolvedor. Em ambientes legados — onde builds já são lentos e o código intimida — eliminar atrito na criação de testes é um multiplicador assimétrico.

Igualmente importante é reconhecer os papéis complementares de harnesses unitários (xUnit) e harnesses de aceitação (FIT/Fitnesse). Um não substitui o outro: tabelas de aceitação capturam a verdade de negócio entre componentes integrados, enquanto harnesses unitários localizam bugs em uma única classe em milissegundos.

### Princípios e Regras

- **Verifique a Segurança da Ferramenta de Refatoração Antes de Confiar Nela:** Teste sua IDE ou ferramenta de codemod contra casos de borda (colisões de nome na superclasse, ordem de efeitos colaterais, reflection dinâmica) antes de usá-la em código sem testes. *(Uma refatoração automatizada insegura introduz mudanças sutis de comportamento em silêncio enquanto dá falsa confiança ao programador.)*
- **Minimize o Atrito para Criar Testes:** Adote um executor de testes leve e de baixa cerimônia compatível com sua toolchain legada para que adicionar um novo teste leve segundos, não minutos. *(Excesso de boilerplate no registro de testes desestimula o crescimento incremental da cobertura durante a manutenção diária.)*

### Exemplos Práticos e Casos de Uso

#### Testando a Sanidade de uma Ferramenta de Refatoração Contra Efeitos Colaterais Ocultos

- **Cenário:** Antes de executar Extract Method ou Inline Variable automatizados em um módulo legado Java/TypeScript sem testes, você quer verificar se a ferramenta captura colisões de sobrescrita e expressões impuras.
- **Implementação:** Faça uma checagem de 2 minutos em sandbox: tente extrair um método usando um nome já definido na superclasse e teste extrair uma expressão que invoca um método com contador de efeito colateral (alpha++).

```text
class LegacyCounter {
    private int alpha = 0;
    private int getValue() {
        alpha++; // hidden side effect!
        return 12;
    }
    public void process() {
        int x = getValue();
        int y = alpha; // depends on getValue() running BEFORE reading alpha!
        // Reordering or duplicating getValue() during refactoring silently alters y!
    }
}
```

- **Resultado:** Saber exatamente quais checagens sua IDE executa evita corrupção semântica silenciosa durante a quebra de dependências antes dos testes.

### Como Aplicar

1. Instale um executor xUnit rápido adequado à versão exata da sua linguagem/compilador (JUnit, Vitest/Jest, pytest, CppUnitLite/Catch2, NUnit/xUnit).
2. Configure um atalho único ou modo watch para executar o arquivo de teste atual em menos de 2 segundos.
3. Execute testes de sanidade nas refatorações Extract Method, Rename e Extract Interface da sua IDE antes de confiar nelas em código sem cobertura.
4. Combine xUnit com um harness separado de aceitação/tabelas para fluxos entre sistemas.

- **Onde usar:** Ao entrar em um repositório legado que atualmente não possui test harness, usa compiladores antigos ou depende de QA manual pesado.
- **Quando evitar:** Não gaste semanas construindo um framework de testes próprio quando um port consolidado de xUnit já compila no seu ambiente.
- **Verificação:** Um único teste fictício que falha compila, executa e reporta vermelho/verde em menos de 2 segundos pela linha de comando ou IDE.

### Trade-Offs e Decisões de Engenharia

- **Test harness leve e mínimo (ex.: CppUnitLite) vs. framework pesado cheio de recursos?** Frameworks pesados oferecem matchers e relatórios ricos, mas frequentemente falham em compiladores legados antigos ou deixam o build lento. Harnesses mínimos colocam testes rodando no primeiro dia sem dor de cabeça de dependências.
- **Refatoração verificada por AST da IDE vs. refatoração gerada por LLM?** Refatorações por AST da IDE atualizam determinística e integralmente todas as referências e checam colisões de tipo/sobrescrita; LLMs são probabilísticos e podem perder casos de borda sutilmente. Prefira refatorações determinísticas da IDE para renomeações/extrações mecânicas antes dos testes.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Executar cegamente refatorações automatizadas em múltiplos arquivos ou codemods de IA sobre código sem testes sem inspecionar avisos do compilador ou ordem de efeitos colaterais.
- Armadilha de LLM: Tratar um LLM como ferramenta determinística de refatoração em arquivos legados sem cobertura — LLMs frequentemente alteram checagens sutis de null, tipos de exceção ou ordem de avaliação enquanto afirmam fazer 'refatoração pura'.

### Conexões no Quadro Geral

- **pragmatic-programmer** (Power of Plain Text, Tool Mastery & Automation): Assim como Thomas e Hunt enfatizam o domínio de editores e fluxos automatizados, Feathers mostra como harnesses xUnit de baixo atrito e ferramentas verificadas de refatoração destravam a evolução diária do legado.
- **ai-engineering** (Evaluation Harnesses & Verification Tooling): Especificações executáveis (FIT/Fitnesse) antecipam os harnesses modernos de avaliação orientados a datasets, nos quais especialistas de domínio definem tabelas de entrada/saída executadas automaticamente.

---

## Cap. 6: Não Tenho Muito Tempo e Preciso Alterar Isso

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 57–76
- **Foco:** Táticas Sprout e Wrap
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#not-much-time-sprout-wrap

> **Ideia central:** Quando prazos impedem colocar uma classe legada inteira em um test harness imediatamente, formule o novo comportamento como código novo testado via Sprout Method, Sprout Class, Wrap Method ou Wrap Class — separando com clareza a nova lógica testada do código antigo sem testes.

### Mapa de Seções

- **6.1 · Pagar Agora vs. Pagar Mais Depois e o Agrupamento de Mudanças:** Gastar duas horas quebrando dependências para fazer uma mudança de 15 minutos parece caro isoladamente, mas mudanças se agrupam em sistemas reais — se você edita uma área hoje, voltará a ela em breve. Feathers descreve o 'degrau' da equipe: comprometer-se por uma iteração a não editar sem testes dói no início até o time revisitar módulos mais limpos e jurar nunca mais voltar ao 'Editar e Rezar'. Quando um prazo rígido impede o harness completo hoje, use conscientemente as quatro táticas Sprout e Wrap.
  - Mudanças se agrupam no tempo e no espaço — testes escritos hoje geram retorno já no próximo ticket do mesmo módulo.
  - Sempre tente instanciar a classe antes de assumir que precisa recorrer a Sprout/Wrap.
  - Atenção: Sprout e Wrap testam o comportamento novo, NÃO o ponto de chamada não testado que o invoca — use com cautela.
- **6.2 · Sprout Method e Sprout Class:** Sprout Method coloca a nova funcionalidade em um método novo e testado unitariamente (muitas vezes estático ou puro, ex.: TransactionGate.uniqueEntries(entries)) e o chama em uma única linha do método legado sem testes — mantendo a lógica nova separada da antiga e evitando variáveis temporárias misturadas. Sprout Class vai um passo além quando a classe legada não pode ser instanciada ou o novo comportamento representa uma responsabilidade distinta (ex.: QuarterlyReportTableHeaderProducer): cria-se uma classe nova limpa via TDD e invoca-se a partir do método legado.
  - Sprout Method separa claramente código novo e antigo, explicita entradas/saídas e evita poluir loops legados.
  - Sprout Class funciona mesmo quando a classe hospedeira é impossível de instanciar e semeia naturalmente a extração de Responsabilidade Única.
  - Contraponto: Sprout deixa o método/classe original sem testes até um passe futuro limpar a 'carcaça antiga'.
- **6.3 · Wrap Method e Wrap Class (Padrão Decorator):** Quando o novo comportamento precisa rodar logo antes ou depois de um método existente sem se misturar às suas entranhas (ex.: registrar log de pagamento ao redor de Employee.pay()), use Wrap Method: renomeie o método original para dispatchPay() privado e crie um novo pay() público com a assinatura original que chama logPayment() e dispatchPay() (ou crie um método irmão como makeLoggedPayment()). Quando o novo comportamento é independente ou a classe já está inchada demais, use Wrap Class — seja um Decorator implementando a mesma interface extraída (LoggingEmployee envolvendo Employee) ou um wrapper dedicado.
  - Wrap Method preserva intacto o corpo do método existente enquanto permite testar a nova lógica de pré/pós-execução com clareza.
  - Wrap Class (Decorator) compõe comportamentos transversais (log, auditoria, alertas) em runtime sem inflar classes deus.
  - Cuidado com nomes: Wrap Method pode tentar a nomes fracos como payInternal() — escolha nomes claros de domínio como dispatchPay().

### Fundamentação Teórica

As táticas Sprout e Wrap são concessões estratégicas à realidade: aceitam que a classe hospedeira legada permaneça temporariamente descoberta em troca da garantia de que 100% da nova lógica entre no repositório sob testes unitários automatizados e limpa do emaranhado legado.

Um ciclo psicológico inesperado surge ao longo dos meses: conforme classes e métodos limpos e testados brotam ao redor das 'carcaças antigas' das classes deus, os engenheiros releem repetidamente essas classes para achar pontos de chamada. A familiaridade remove o medo, o contraste expõe a sujeira e as equipes passam naturalmente a puxar as carcaças para o test harness e desmontá-las.

### Princípios e Regras

- **Nunca Misture Nova Lógica Sem Testes Inline em Código Sem Testes:** Se você não puder colocar a classe legada em testes hoje, isole todo o novo comportamento em uma fronteira testada Sprout ou Wrap e limite a edição no arquivo legado a uma única chamada mínima. *(Edições inline misturam variáveis novas e legadas, aumentam métodos monstros e deixam zero verificação automatizada do novo requisito.)*
- **Prefira Wrap Class ao Adicionar Preocupações Ortogonais em Classes Inchadas:** Use Wrap Class (Decorator) quando a nova preocupação (logging, telemetria, retries, cache) é independente ou a classe hospedeira já acumula responsabilidades demais. *(Envolver (wrap) estanca o crescimento de classes gigantes e estabelece um mapa explícito para futuras extrações de responsabilidade.)*

### Exemplos Práticos e Casos de Uso

#### Sprout Method em TransactionGate e Wrap Class (Decorator) em Employee

- **Cenário:** Chegam duas demandas urgentes: (A) filtrar entradas duplicadas antes de TransactionGate.postEntries() postá-las; (B) registrar log de cada Employee.pay() sem tocar o loop de folha de pagamento de Employee.
- **Implementação:** Para (A), brote uniqueEntries(entries) via TDD e insira uma única linha no início de postEntries(). Para (B), extraia IEmployee (ou use Extract Implementer) e envolva com um decorator LoggingEmployee testado unitariamente.

```text
// A) Sprout Method — 1-line incision in untested TransactionGate
List<Entry> uniqueEntries(List<Entry> entries) { // 100% unit tested via TDD
    return entries.stream()
        .filter(e -> !transactionBundle.getListManager().hasEntry(e))
        .toList();
}
public void postEntries(List<Entry> entries) {
    List<Entry> entriesToAdd = uniqueEntries(entries); // single clean call
    for (Entry entry : entriesToAdd) { entry.postDate(); }
    transactionBundle.getListManager().add(entriesToAdd);
}

// B) Wrap Class (Decorator) — 0 edits inside Employee.pay()
class LoggingEmployee implements Employee {
    private final Employee delegate;
    private final AuditLog log;
    LoggingEmployee(Employee delegate, AuditLog log) { this.delegate = delegate; this.log = log; }
    public void pay() { log.recordPayment(delegate); delegate.pay(); }
}
```

- **Resultado:** Ambas as features entram no prazo com cobertura unitária completa na lógica nova e raio de impacto praticamente nulo nos loops legados sem testes.

### Como Aplicar

1. Tente primeiro instanciar a classe legada no test harness — use Sprout/Wrap apenas quando o prazo realmente impedir colocá-la em testes agora.
2. Determine se o novo comportamento roda no meio de uma sequência existente (Sprout) ou estritamente antes/depois de uma operação (Wrap).
3. Escolha nível de Método vs. Classe conforme a possibilidade de instanciar a hospedeira e se a nova lógica forma uma responsabilidade distinta.
4. Construa o novo método ou classe estritamente com TDD para ficar 100% testado isoladamente.
5. Conecte a chamada única ou o wrapper em produção com edições verificadas pelo compilador e planeje cobrir a classe hospedeira depois.

- **Onde usar:** Hotfixes, prazos rígidos de negócio ou classes gigantes nas quais quebrar todas as dependências excede o tempo disponível imediato.
- **Quando evitar:** Quando você precisa modificar ou remover lógica antiga entrelaçada (não apenas adicionar comportamento novo), ou quando colocar a classe no test harness levaria apenas 15 minutos.
- **Verificação:** Verifique se 100% das linhas novas residem na unidade sprouted/wrapped com testes unitários passando e se o diff no método legado tem no máximo 1–3 linhas.

### Trade-Offs e Decisões de Engenharia

- **Sprout Method vs. Sprout Class?** Sprout Method é mais rápido e não cria arquivos extras quando a hospedeira é instanciável ou um método auxiliar/estático se encaixa. Sprout Class adiciona leve indireção conceitual (uma classe extra), mas permite testar quando a hospedeira não compila no harness e mantém responsabilidades distintas fora de classes deus.
- **Wrap Method vs. Wrap Class (Decorator)?** Wrap Method é mínimo e imediato quando todos os chamadores precisam do novo comportamento, embora exija renomear o método antigo e aumente um pouco a classe. Wrap Class exige extrair uma interface e atualizar os pontos de instanciação, mas permite composição em runtime sem tocar a classe inchada.

### Matriz de Decisão: Sprout Method, Sprout Class, Wrap Method e Wrap Class

| Tática | Onde o Novo Comportamento Roda | Precisa Instanciar a Hospedeira? | Principal Vantagem | Principal Trade-Off |
| --- | --- | --- | --- | --- |
| Sprout Method | Dentro de um método existente em um passo claro | Sim (a menos que seja estático/puro) | Diff mínimo; separa claramente lógica nova do loop legado | Deixa método original sem cobertura; aumenta um pouco a hospedeira |
| Sprout Class | Dentro de um método existente como sub-responsabilidade distinta | Não — testada de forma totalmente independente | Funciona mesmo quando a hospedeira não entra no harness; avança SRP | Adiciona nova classe/indireção; ponto de chamada segue sem teste |
| Wrap Method | Estritamente antes e/ou depois de um método existente | Geralmente sim (ou testar helper separadamente) | Zero edições dentro do corpo antigo; mantém nova lógica isolada | Exige renomear o método antigo (atrito de nomes); cresce a hospedeira |
| Wrap Class (Decorator) | Antes/depois de chamadas via interface extraída | Não — envolve um fake que implementa a interface | Zero inchaço na classe deus; composição de preocupações transversais | Exige Extract Interface/Implementer e atualizar locais de criação |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Brotar classes auxiliares minúsculas indefinidamente sem nunca retornar para cobrir e desmontar a classe deus subjacente.
- Armadilha de LLM: Ao receber uma demanda urgente em um método de 600 linhas sem testes, um agente de IA insere 40 linhas de if/else aninhados inline em vez de brotar uma função limpa e testada unitariamente.

### Conexões no Quadro Geral

- **arch-hard-parts** (Strangler Fig & Incremental Decomposition): Sprout Class e Wrap Class são os equivalentes em microescala do padrão arquitetural Strangler Fig — roteando novo comportamento para fronteiras limpas e testadas ao redor de um núcleo legado.
- **philosophy-design** (Deep Modules & Avoiding Pass-Through Clutter): Enquanto Ousterhout alerta contra wrappers rasos em código greenfield, Feathers justifica decorators Wrap Class temporários no legado para frear o crescimento de classes deus até que uma decomposição mais profunda seja segura.

---

## Cap. 7: Leva uma Eternidade para Fazer uma Mudança

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 77–86
- **Foco:** Tempo de Lag e Firewalls de Compilação
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#takes-forever-build-dependencies

> **Ideia central:** A lentidão para alterar software decorre da baixa compreensibilidade e do tempo de lag de build paralisante; quebrar dependências concretas com interfaces cria 'firewalls de compilação' que encolhem ciclos de rebuild de horas para segundos.

### Mapa de Seções

- **7.1 · Compreensão e Tempo de Lag (O Problema do Rover em Marte):** Feathers compara desenvolver com builds lentos a dirigir o rover marciano Spirit manualmente com 14 minutos de atraso de sinal: como cada build demora uma eternidade, desenvolvedores acumulam muitas mudanças arriscadas antes de compilar, multiplicando a dor de depurar falhas. Reduzir o tempo de lag multiplica diretamente a produtividade e o estado de fluxo.
  - Tempo de lag é o intervalo entre editar o código e receber feedback real de verificação.
  - Alto tempo de lag força lotes grandes de edição, transformando pequenos erros em longas sessões de depuração.
  - Quebrar dependências para testes unitários acelera simultaneamente o tempo de compilação.
- **7.2 · Quebrando Dependências de Build e Firewalls de Compilação:** Usando AddOpportunityFormHandler acoplado às classes concretas ConsultantSchedulerDB e OpportunityItem, Feathers demonstra como aplicar Extract Implementer (transformando ConsultantSchedulerDB e OpportunityItem em interfaces sustentadas por classes *Impl) e separar pacotes em OpportunityProcessing, DatabaseGateway e DatabaseImplementation instala um 'firewall de compilação'. Modificar classes *Impl deixa de forçar recompilação dos chamadores em cascata, e a Inversão de Dependência garante que interfaces estáveis fiquem acima de implementações voláteis.
  - Extract Implementer quebra cadeias transitivas de dependência em tempo de compilação sem alterar referências dos clientes.
  - Separar interfaces em um pacote leve de gateway impede que edições de implementação disparem rebuilds em cascata.
  - Inverta dependências (Princípio da Inversão de Dependência): dependa de abstrações estáveis, não de implementações concretas voláteis.

### Fundamentação Teórica

Grafos de dependência de build e grafos de testabilidade são duas visões do mesmo problema de acoplamento. Em C++, Java, C# e grandes monorepos TypeScript, uma cadeia de imports concretos puxa dezenas de pacotes transitivos tanto para o compilador quanto para o runner de testes. Instalar fronteiras de interface (firewalls de compilação) corta rebuilds transitivos enquanto torna pacotes individuais compiláveis e testáveis separadamente.

A direção das dependências entre pacotes importa tanto quanto interfaces de classe: quando o pacote de implementação concreta depende para cima do pacote gateway de interfaces, você edita, compila e troca implementações de forma independente — aproximando o sistema do Princípio da Inversão de Dependência de Robert C. Martin.

### Princípios e Regras

- **Instale Firewalls de Compilação nas Fronteiras de Pacote:** Separe implementações concretas voláteis de interfaces estáveis em módulos/pacotes distintos para que edições não disparem recompilação de todo o repositório. *(Reduzir o tempo de lag de minutos para segundos elimina o acúmulo em lotes e viabiliza TDD e refatoração contínua.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figures 7.1–7.4 (p. 104) — Instalando um Firewall de Compilação via Extract Implementer e Separação de Pacotes

- **O que mostra:** Uma evolução UML em quatro figuras (PDF pp. 104–106): Fig 7.1 mostra acoplamento concreto de AddOpportunityFormHandler a ConsultantSchedulerDB e OpportunityItem; Figs 7.2–7.3 aplicam Extract Implementer em ambas; Fig 7.4 reorganiza em três pacotes onde tanto OpportunityProcessing quanto DatabaseImplementation dependem apenas do pacote enxuto de interfaces DatabaseGateway.
- **Insight central:** Quando tanto o pacote consumidor quanto o provedor apontam para um pacote estável de interfaces, editar código de banco dispara zero recompilação nos handlers de negócio.

```text
BEFORE (Fig 7.1): [AddOpportunityFormHandler] --> [ConsultantSchedulerDB] --> [OpportunityItem]
                  (Any DB edit forces full recompile + relink!)

AFTER (Fig 7.4 — Compilation Firewall):
  +------------------------+        +--------------------------+
  |  OpportunityProcessing |------->|     DatabaseGateway      |
  |  - FormHandler         |        |  <<interface>> DB        |
  |  - XMLGenerator        |        |  <<interface>> OppItem   |
  +------------------------+        +--------------------------+
                                                 ^
                                                 | implements
                                    +--------------------------+
                                    |  DatabaseImplementation  |
                                    |  - DBImpl, OppItemImpl   |
                                    +--------------------------+
```

### Exemplos Práticos e Casos de Uso

#### Quebrando uma Cadeia Transitiva de Rebuild em C++ / Monorepo com Extract Implementer

- **Cenário:** Editar uma única query SQL dentro de ConsultantSchedulerDB dispara um rebuild de 12 minutos em 40 módulos de UI e handlers.
- **Implementação:** Converta ConsultantSchedulerDB em um cabeçalho de interface abstrata pura (ou pacote gateway), mova o código concreto para ConsultantSchedulerDBImpl e injete a interface em AddOpportunityFormHandler.

```text
// DatabaseGateway/ConsultantSchedulerDB.h (stable interface — rarely changes)
class ConsultantSchedulerDB {
public:
    virtual ~ConsultantSchedulerDB() = default;
    virtual std::unique_ptr<OpportunityItem> findById(int id) = 0;
};

// DatabaseImplementation/ConsultantSchedulerDBImpl.cpp (changes freely!)
// Recompiling this .cpp does NOT recompile OpportunityProcessing or its unit tests.
```

- **Resultado:** O ciclo editar-compilar-testar de OpportunityProcessing cai de 12 minutos para <3 segundos, eliminando o trabalho em lotes estilo rover marciano.

### Como Aplicar

1. Meça em segundos o tempo real de lag entre editar e testar e identifique as dependências transitivas mais pesadas do build.
2. Inspecione classes concretas com alto fan-in cujas edições forçam recompilação em cascata entre módulos.
3. Aplique Extract Implementer ou Extract Interface para posicionar contratos estáveis em um pacote enxuto de interfaces/gateway.
4. Mova implementações concretas para trás do firewall de modo que pacotes de implementação dependam de pacotes de interface, não o contrário.
5. Crie alvos de teste focados que compilem apenas o módulo sob teste mais seus contratos enxutos.

- **Onde usar:** Grandes projetos C++, Java, C#, Rust ou monorepos TypeScript que sofrem com builds incrementais de vários minutos e inicialização lenta de testes.
- **Quando evitar:** Repositórios pequenos onde o build + teste completo já termina em menos de 5 segundos — não adicione pacotes de interface prematuramente.
- **Verificação:** Modifique uma linha dentro do arquivo concreto *Impl e rode um build incremental: confirme que módulos consumidores e testes unitários NÃO recompilam.

### Trade-Offs e Decisões de Engenharia

- **Extract Implementer (manter o nome antigo como interface) vs. Extract Interface (criar novo IFoo)?** Extract Implementer evita tocar centenas de referências de clientes (apenas os pontos de instanciação mudam para *Impl), sendo ideal para firewalls amplos de build; Extract Interface é mais suave quando o nome concreto original é instanciado diretamente em toda parte.
- **Upgrades de hardware/cache de build vs. quebrar dependências em tempo de compilação?** CPUs mais rápidas e caches remotos de build trazem alívio temporário, mas somente quebrar clusters de dependências concretas melhora permanentemente tanto o build incremental quanto a testabilidade unitária.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Criar dependências circulares entre pacotes (Pacote A importa B e B importa A), anulando compilação incremental e forçando builds monolíticos.
- Armadilha de LLM: Adicionar arquivos barrel 'index.ts' ou '#include' abrangentes que puxam subsistemas inteiros para cada arquivo, explodindo silenciosamente tempos de compilação e startup de testes.

### Conexões no Quadro Geral

- **fundamentos-arq** (Afferent/Efferent Coupling & Modularity): Firewalls de compilação reduzem diretamente o acoplamento eferente e a propagação de instabilidade entre componentes arquiteturais, alinhando-se às métricas de modularidade de Richards e Ford.

---

## Cap. 8: Como Adiciono uma Funcionalidade?

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 87–104
- **Foco:** TDD e Programação por Diferença
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#adding-a-feature-tdd-difference

> **Ideia central:** Uma vez que a classe legada esteja sob testes, adicione novas funcionalidades via TDD no Legado (separando escrita de novo comportamento da remoção de duplicação) ou via Programação por Diferença (subclasse temporária que logo evolui para composição ou hierarquia normalizada, evitando violações de Liskov).

### Mapa de Seções

- **8.1 · Desenvolvimento Orientado a Testes (TDD) em Código Legado:** Feathers estende o ciclo clássico de TDD com o Passo 0 para sistemas legados: (0) Coloque a classe que deseja alterar sob testes, (1) Escreva um teste que falha, (2) Faça compilar, (3) Faça passar (evitando alterar código existente nesse passo), (4) Remova duplicação, (5) Repita. O superpoder do TDD no legado é a separação cognitiva: você está estritamente escrevendo novo comportamento ou refatorando — nunca ambos ao mesmo tempo.
  - O TDD no legado começa no Passo 0: coloque a classe existente no harness antes de escrever o novo teste que falha.
  - O TDD impõe foco em um único modo: barra verde para comportamento primeiro, refatoração de duplicação depois.
  - O TDD funciona igualmente bem em bases procedurais e orientadas a objetos.
- **8.2 · Programação por Diferença, Refatoração para Delegação e Armadilhas de Liskov:** Programação por Diferença adiciona uma variação rapidamente criando uma subclasse de uma classe testada e sobrescrevendo um método gancho (ex.: AnonymousMessageForwarder sobrescrevendo MessageForwarder.getFromAddress()). Embora rápida para uma variação, adicionar uma segunda variação ortogonal (destinatários BCC fora da lista) expõe a armadilha combinatória da herança — não dá para combinar facilmente ambas as subclasses. Protegido por testes, Feathers refatora de herança para composição/delegação (MailingConfiguration -> renomeada para MailingList, chamando Rename Class de 'a refatoração mais poderosa'). Ele também alerta sobre violações do Princípio da Substituição de Liskov (LSP, caso Rectangle/Square) e introduz Hierarquias Normalizadas — onde nenhuma subclasse sobrescreve um método concreto da superclasse.
  - Programação por Diferença é um trampolim rápido para deixar a feature verde — não uma licença permanente para árvores profundas de herança.
  - Quando duas variações precisam se combinar, refatore de herança para composição/delegação com os testes verdes.
  - Rename Class é a refatoração mais poderosa porque nomes melhores revelam novos conceitos de domínio (ex.: MailingConfiguration -> MailingList).
  - Evite sobrescrever métodos concretos (risco de LSP); prefira uma Hierarquia Normalizada onde bases declaram ganchos abstratos implementados nas folhas.

### Fundamentação Teórica

Muitos engenheiros temem que introduzir herança temporária via Programação por Diferença viole 'prefira composição a herança'. Feathers esclarece a distinção crucial: sem testes, a herança aprisiona você para sempre; COM testes unitários, criar uma subclasse é uma sonda rápida e de baixo risco para provar que a feature funciona antes de refatorar suavemente para composição ou hierarquia normalizada.

Hierarquias Normalizadas resolvem um dos bugs de legibilidade mais profundos da OO: quando a subclasse B sobrescreve um método concreto da superclasse A, qualquer leitor inspecionando A é enganado sobre o que executa em runtime. Tornar o gancho variante abstrato em A e fornecer duas subclasses concretas irmãs garante que cada método tenha um único caminho de implementação sem ambiguidade.

### Princípios e Regras

- **Use Herança como Trampolim e Composição como Destino:** Quando a Programação por Diferença encontrar um segundo eixo ortogonal de funcionalidade, refatore imediatamente de herança para delegação/composição sob proteção de testes. *(Herança funciona de forma aditiva para um único eixo, mas explode combinatoriamente quando funcionalidades precisam ser combinadas.)*
- **Mantenha Hierarquias Normalizadas (Evite Sobrescrever Métodos Concretos):** Evite sobrescrever métodos concretos de superclasses; extraia uma base abstrata com ganchos abstratos explícitos ou invoque super ao estender. *(Sobrescritas concretas quebram silenciosamente expectativas dos chamadores (Princípio da Substituição de Liskov) e tornam o fluxo enganoso.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figures 8.3–8.7 (p. 123) — De Subclasse para Delegação (MailingList) e Hierarquias Normalizadas

- **O que mostra:** Duas progressões UML complementares (PDF pp. 123–126): Figs 8.3–8.6 evoluem MessageForwarder de herança para delegar getFromAddress() e buildRecipientList() a MailingConfiguration — depois renomeada para MailingList. Fig 8.7 mostra uma Hierarquia Normalizada onde a classe abstrata MessageForwarder declara #getFromAddress(Message) abstrato implementado pelas subclasses irmãs AddressPreservingForwarder e AnonymousForwarder.
- **Insight central:** Ambos os caminhos eliminam sobrescritas concretas enganosas: ou empurre o comportamento variante para um colaborador de domínio (MailingList), ou normalize a árvore de herança com uma base abstrata.

```text
PATH A — Delegation (Figs 8.3-8.6):
  [MessageForwarder] ---> [MailingList] (renamed from MailingConfiguration)
                          + getFromAddress(Message)
                          + buildRecipientList(List)

PATH B — Normalized Hierarchy (Fig 8.7, NO concrete overrides):
                    +--------------------------------+
                    | {abstract} MessageForwarder    |
                    | # getFromAddress() {abstract}  |
                    +--------------------------------+
                                    ^
                   +----------------+----------------+
    [AddressPreservingForwarder]          [AnonymousForwarder]
    # getFromAddress()                    # getFromAddress()
```

### Exemplos Práticos e Casos de Uso

#### Refatorando Subclasses de Programação por Diferença para um Colaborador MailingList Componível

- **Cenário:** AnonymousMessageForwarder foi criada como subclasse rápida para envio anônimo, e agora produto exige combinar envio anônimo com destinatários BCC fora da lista.
- **Implementação:** Mantenha testAnonymous() passando enquanto move getFromAddress() e buildRecipientList() para um colaborador MailingList configurado com políticas/opções e então remova as subclasses rígidas.

```text
class MailingList {
    private final boolean anonymous;
    private final List<Address> offListBcc;
    Address resolveFrom(Message msg) {
        return anonymous ? anonAddress() : msg.firstFromOrDefault();
    }
    List<Address> buildRecipientList(List<Address> members) {
        return concat(members, offListBcc);
    }
}
// MessageForwarder now supports ANY combination of anonymous + offListBcc via composition!
```

- **Resultado:** A explosão combinatória de subclasses dá lugar à composição ortogonal, e os testes verificam ambas as funcionalidades simultaneamente.

### Como Aplicar

1. Conclua o Passo 0: instancie a classe alvo e cubra-a com testes de caracterização.
2. Escreva um teste que falha expressando o novo requisito antes de modificar código de produção.
3. Faça o teste passar via TDD (ou crie temporariamente uma subclasse via Programação por Diferença se tocar a classe original parecer arriscado).
4. Na etapa de refatoração, remova duplicações e converta subclasses multi-eixo em colaboradores delegados (ou em uma Hierarquia Normalizada).
5. Use Rename Class generosamente conforme abstrações de domínio ocultas (como MailingList) emergirem.

- **Onde usar:** Adicionar novas regras de negócio ou variantes comportamentais a classes legadas já cobertas por testes unitários.
- **Quando evitar:** Nunca use Programação por Diferença em classes sem testes nem deixe sobrescritas de métodos concretos sem refatoração ao longo de múltiplos eixos de feature.
- **Verificação:** Cada nova feature tem testes que falharam e depois passaram, não há surpresas de sobrescrita concreta violando LSP e opções ortogonais se compõem com clareza.

### Trade-Offs e Decisões de Engenharia

- **TDD direto na classe existente vs. subclasse via Programação por Diferença primeiro?** TDD direto mantém o design plano e simples quando a classe existente já é limpa para editar. Programação por Diferença entrega uma barra verde ultra-segura quando há receio de alterar um método complexo — desde que você refatore depois para delegação ou hierarquia normalizada.
- **Hierarquia Normalizada (herança) vs. Delegação/Composição?** Hierarquias normalizadas funcionam bem para um único eixo mutuamente exclusivo de variação. Delegação/composição é estritamente superior sempre que dois ou mais eixos independentes puderem ser combinados em runtime.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Violar o Princípio da Substituição de Liskov criando subclasse de uma classe concreta e alterando suas invariantes comportamentais (o bug Rectangle/Square).
- Armadilha de LLM: Adicionar cascatas de flags booleanas ('if (isAnonymous && !hasOffList && ...)') por toda a classe legada em vez de extrair um colaborador coeso de domínio como MailingList.

### Conexões no Quadro Geral

- **philosophy-design** (Class Naming & Deep Domain Abstractions): O elogio de Feathers a Rename Class ('MailingConfiguration -> MailingList') espelha a ênfase de Ousterhout em nomes precisos moldando como engenheiros percebem as responsabilidades do sistema.

---

## Cap. 9: Não Consigo Colocar Esta Classe em um Test Harness

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 105–136
- **Foco:** Instanciando Classes Difíceis
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#class-into-test-harness

> **Ideia central:** O caminho mais rápido para descobrir bloqueios de instanciação é tentar construir a classe em um teste e deixar o compilador reclamar; sete arquétipos recorrentes de obstáculos — de Parâmetros Irritantes e Dependências Ocultas a Singletons, Includes C++, Parâmetros Cebola e Parâmetros com Alias — possuem cada um técnicas conservadoras precisas de quebra.

### Mapa de Seções

- **9.1 · O Parâmetro Irritante, Pass Null e Null Object:** CreditValidator recebe um RGHConnection (que conecta a um servidor remoto) e um CreditMaster. Primeira regra de Feathers: simplesmente escreva 'new CreditValidator()' em um teste e deixe o compilador guiar você. Se o parâmetro irritante não é tocado pelo método sob teste, Pass Null funciona imediatamente no código de teste (nunca em produção sem Null Object). Quando o parâmetro É chamado, aplique Extract Interface (IRGHConnection) e forneça uma FakeConnection enxuta.
  - Não faça análise excessiva antes: tente instanciar a classe em um teste e deixe o compilador apontar as dependências exatas.
  - Pass Null é uma tática rápida e legítima em testes quando um argumento do construtor não é usado no cenário testado.
  - Extract Interface no parâmetro irritante (ex.: RGHConnection -> IRGHConnection) desbloqueia injeção limpa de Fake.
- **9.2 · Dependência Oculta e Bloco de Construção (Construction Blob):** Algumas classes parecem fáceis de instanciar (construtor sem argumentos!) até executarem secretamente 'new mail_service' dentro do construtor (Dependência Oculta) — resolvida limpamente por Parameterize Constructor (mantendo o construtor antigo delegando ao novo). Quando o construtor monta um grafo entrelaçado de objetos (Construction Blob, como WatercolorPane criando Panels e FocusWidget), Parameterize Constructor explode a lista de parâmetros; em vez disso use Extract and Override Factory Method (em Java/C#, NÃO em construtores C++ onde despacho virtual não resolve na derivada) ou Supersede Instance Variable (adicionando um setter como supersedeCursor).
  - Dependência Oculta -> Parameterize Constructor (sobrecarregue o construtor antigo para preservar chamadores).
  - Construction Blob -> Extract and Override Factory Method (Java/C#) ou Supersede Instance Variable (C++ e linguagens com GC).
  - Pegadinha de C++: nunca chame métodos factory virtuais dentro de construtor C++ — sobrescritas da derivada não executam.
- **9.3 · Dependência Global Irritante (Singletons) e Dependências Horríveis de Include:** Singletons globais (como PermitRepository.getInstance()) envenenam o isolamento dos testes e acoplam construtores secretamente a bancos de dados. Feathers mostra duas saídas: Introduce Static Setter (setTestingInstance + relaxar o construtor de private para protected para permitir subclasse de teste) ou resetForTesting() em setUp/tearDown, questionando se o Singleton é realmente necessário em vez de passar uma instância compartilhada. Para Dependências Horríveis de Include em C++ (onde #include puxa 50 cabeçalhos), isole o teste em um executável separado usando Link Substitution / stubs temporariamente enquanto desmonta a classe.
  - Singletons criam estado global oculto entre testes; quebre-os com Introduce Static Setter + construtor protected (ou substitua por instâncias injetadas).
  - Sempre restaure o estado do singleton no tearDown() para evitar poluição entre testes.
  - Em pesadelos de #include em C++, um executável de teste dedicado com Link Substitution é ponte de último recurso — aposente-o conforme extrair classes.
- **9.4 · O Parâmetro Cebola e o Parâmetro com Alias:** Um Parâmetro Cebola exige construir objetos dentro de objetos dentro de objetos (SchedulingTaskPane precisa de SchedulingTask, que precisa de Scheduler e MeetingResolver). Cure na camada mais externa usando Pass Null ou Extract Interface / Extract Implementer no parâmetro imediato (em C++ exige método delegador explícito ao herdar interface virtual pura junto com classe base concreta). Um Parâmetro com Alias ocorre quando um parâmetro subclasse (OriginationPermit estende FacilityPermit estende Permit) é atribuído a um campo da superclasse (Permit basePermit); extrair interfaces por toda a hierarquia cria hierarquias paralelas horríveis (IPermit/IFacilityPermit/IOriginationPermit). Em vez disso, use Subclass and Override Method direto em OriginationPermit (FakeOriginationPermit sobrescrevendo apenas validate()) para cortar só a chamada de banco.
  - Corte Parâmetros Cebola apenas na fronteira mais externa — simule o argumento imediato em vez de construir todo o grafo de objetos.
  - Evite hierarquias paralelas de interfaces em Parâmetros com Alias; use Subclass and Override Method para silenciar cirurgicamente apenas o método problemático.

### Fundamentação Teórica

O Capítulo 9 prova que 'esta classe é impossível de testar unitariamente' é quase sempre um problema de diagnóstico, não uma parede intransponível. Todo obstáculo de instanciação cai em uma pequena taxonomia de padrões de construtor/parâmetro/global/include, e cada padrão pareia com uma ou duas técnicas cirúrgicas do Capítulo 25.

Note a progressão pragmática de invasividade: tente Pass Null primeiro (0 edições em produção), depois Subclass and Override Method em um parâmetro (0–1 edição), depois Extract Interface ou Parameterize Constructor (pequena edição verificada pelo compilador) e reserve Link Substitution ou Supersede Instance Variable para extremos de C++ ou construction blobs.

### Princípios e Regras

- **Deixe o Compilador Guiar a Descoberta de Instanciação:** Escreva primeiro um teste mínimo que apenas instancia a classe alvo; enfrente somente as dependências que o compilador ou o runtime realmente obrigarem a resolver. *(Análise especulativa desperdiça tempo quebrando dependências que o cenário de teste nem chega a executar.)*
- **Evite Hierarquias Paralelas de Interfaces:** Quando um parâmetro pertence a uma árvore de herança multinível e recebe alias para um tipo base, prefira Subclass and Override Method em vez de extrair interfaces para cada nível. *(Hierarquias espelhadas 1-para-1 poluem o design sem focar no único método problemático (ex.: validação no banco).)*

### Diagramas e Modelos Visuais Inspecionados

#### Figures 9.1, 9.2, 9.4 & 9.5 (p. 131) — Extract Interface (RGHConnection) vs. Antipadrão de Hierarquia Paralela (Permit)

- **O que mostra:** Figs 9.1–9.2 (PDF pp. 131–132) mostram Extract Interface limpo transformando RGHConnection concreta em <<interface>> IRGHConnection implementada por RGHConnection e FakeConnection. Em contraste, Figs 9.4–9.5 (PDF p. 157) mostram a hierarquia de 3 níveis Permit -> FacilityPermit -> OriginationPermit virando uma escada espelhada feia IPermit -> IFacilityPermit -> IOriginationPermit — provando por que Subclass and Override Method vence Extract Interface em Parâmetros com Alias.
- **Insight central:** Extract Interface brilha em colaboradores concretos planos (RGHConnection), enquanto hierarquias profundas com alias pedem Subclass and Override Method cirúrgico apenas no método de banco problemático.

```text
CLEAN (Figs 9.1-9.2):                CLUTTERED ANTI-PATTERN (Fig 9.5):
  <<interface>> IRGHConnection         [Permit] --------> [IPermit]
         ^                                 ^                  ^
    +----+----+                      [FacilityPermit] --> [IFacilityPermit]
[RGHConn] [FakeConn]                       ^                  ^
                                   [OriginationPermit]->[IOriginationPermit]
                                   ==> Better: Subclass OriginationPermit & override validate()!
```

### Exemplos Práticos e Casos de Uso

#### Quebrando Singleton Global e Parâmetro com Alias em IndustrialFacility

- **Cenário:** O construtor de IndustrialFacility consulta PermitRepository.getInstance() (singleton global) E recebe um OriginationPermit que acessa o banco em validate() antes de atribuí-lo a um campo base Permit.
- **Implementação:** Combine duas quebras cirúrgicas: (1) Introduce Static Setter + construtor protected em PermitRepository para injetar FakePermitRepository no setUp() e restaurar no tearDown(); (2) Crie subclasse inline AlwaysValidPermit de OriginationPermit sobrescrevendo validate() — zero interfaces paralelas necessárias.

```text
@Test void facilityAcceptsValidOriginationPermit() {
    PermitRepository.setTestingInstance(new FakePermitRepository());
    try {
        OriginationPermit fakePermit = new FakeOriginationPermit() {
            @Override public void validate() { becomeValid(); } // no DB call!
        };
        Facility facility = new IndustrialFacility(Facility.HT_1, "b", fakePermit);
        assertTrue(facility.hasPermits());
    } finally {
        PermitRepository.resetForTesting(); // prevent cross-test leakage
    }
}
```

- **Resultado:** IndustrialFacility instancia em <1ms sem tocar o banco de dados nem explodir a hierarquia Permit em seis interfaces.

### Como Aplicar

1. Escreva um teste de 3 linhas chamando `new TargetClass(...)` e observe o erro exato de compilação ou runtime.
2. Classifique o bloqueio nos 7 casos (Irritante, Oculto, Construction Blob, Global/Singleton, Includes Horríveis, Cebola, Alias).
3. Escolha o quebrador menos invasivo (Pass Null -> Subclass & Override -> Extract Interface / Parameterize Constructor -> Static Setter / Supersede).
4. Restaure qualquer estado global/singleton modificado dentro de `tearDown()` / `finally`.
5. Verifique se o teste simples de instanciação passa antes de adicionar asserções de comportamento.

- **Onde usar:** Sempre que tentar trazer uma classe legada sem testes para um test harness unitário rápido pela primeira vez.
- **Quando evitar:** Evite deixar Pass Null ou Static Setter em chamadores de produção — são estritamente costuras para o test harness.
- **Verificação:** O teste `testCreate()` instancia a classe em memória com zero acessos externos a rede/banco/disco e zero vazamento de estado estático.

### Trade-Offs e Decisões de Engenharia

- **Introduce Static Setter em um Singleton vs. eliminar o Singleton por completo?** Remover um Singleton referenciado em 200 arquivos sem testes é perigoso. Introduce Static Setter libera testes em 5 minutos; com cobertura garantida, migre os chamadores incrementalmente para injeção por construtor.
- **Supersede Instance Variable vs. Extract & Override Factory Method para Construction Blobs?** Extract & Override Factory Method funciona bem em Java/C# (atento à ordem de inicialização da base) e evita criar a dependência real; Supersede Instance Variable funciona também em C++, mas ainda executa a criação original no construtor e exige cuidado com destrutores/recursos.

### Os 7 Obstáculos de Instanciação de Classes e Remédios de Quebra de Dependências

| Caso de Obstáculo | Sintoma | Técnica(s) Principal(is) | Cuidado Principal |
| --- | --- | --- | --- |
| Parâmetro Irritante | Construtor exige colaborador concreto pesado (banco/rede) | Pass Null (se não usado) ou Extract Interface + Fake | Nunca passe null em produção sem Null Object |
| Dependência Oculta | Construtor sem argumentos executa `new HeavyService()` escondido | Parameterize Constructor (mantenha sobrecarga delegadora) | Preserve o construtor original para 0 edições nos chamadores |
| Construction Blob | Construtor cria grafo entrelaçado de objetos interdependentes | Extract & Override Factory Method (Java/C#) ou Supersede Instance Variable | C++ proíbe despacho virtual em construtores; cuidado com delete/destrutores |
| Dependência Global Irritante | Chama Singleton (`Repo.getInstance()`) ou variável global estática | Introduce Static Setter + construtor protected / resetForTesting | Sempre restaure estado estático no tearDown() para evitar testes instáveis |
| Includes Horríveis | Grafo de `#include` C/C++ arrasta o sistema inteiro para o teste | Executável de teste separado + Link Substitution / métodos stub | Último recurso — stubs duplicados exigem manutenção; aposente logo |
| Parâmetro Cebola | Parâmetro exige objetos que exigem outros objetos em camadas | Pass Null ou Extract Interface/Implementer no parâmetro mais externo | Em C++, delegue métodos da base ao adicionar interface virtual pura |
| Parâmetro com Alias | Parâmetro subclasse guardado em campo da superclasse (árvore funda) | Subclass and Override Method no parâmetro concreto | NÃO crie hierarquias paralelas espelhadas de interfaces |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Criar uma hierarquia paralela 1-para-1 de interfaces (IPermit/IFacilityPermit/IOriginationPermit) só para simular um método de banco.
- Armadilha de LLM: Subir bancos em Docker/Testcontainers para cada teste simples de validação em vez de quebrar um Parâmetro Irritante com Extract Interface.

### Conexões no Quadro Geral

- **pragmatic-programmer** (Decoupling & Avoiding Global State): Cada dor do Capítulo 9 — Singletons, Dependências Ocultas, Parâmetros Cebola — é o imposto cobrado depois por ignorar as diretrizes pragmáticas de desacoplamento.

---

## Cap. 10: Não Consigo Executar Este Método em um Test Harness

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 137–150
- **Foco:** Executando Métodos Presos
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#method-into-test-harness

> **Ideia central:** Mesmo após instanciar a classe, executar um método pode ser bloqueado por visibilidade private, recursos 'prestativos' da linguagem (sealed/final/não-virtual) ou efeitos colaterais indetectáveis de UI/I/O — resolvidos com promoção de visibilidade ou extração de classe, Adapt Parameter e extração guiada por Separação Comando/Consulta.

### Mapa de Seções

- **10.1 · O Caso do Método Oculto (Private):** Primeiro verifique se dá para testar o método privado através de um método público — isso valida como a classe realmente o usa sem generalizá-lo demais. Quando testar via público é realmente doloroso, Feathers dá uma regra direta: torne-o público (ou protected + TestingSubclass em C++ com `using Base::method`). Se torná-lo público incomoda, trate esse incômodo como um sinal de design — geralmente indica que a classe faz coisas demais e o método deveria ser público em uma nova classe colaboradora extraída. Evite depender de reflection para burlar private permanentemente, pois mascarar a dor adia o conserto de classes inchadas.
  - Prefira testar métodos privados indiretamente através de seus chamadores públicos primeiro.
  - Se precisar mesmo de testes diretos, torne o método public ou protected+subclasse — e ouça o desconforto como pista para Extract Class.
  - Burlar acesso via reflection esconde a dor estrutural e deixa classes gigantes continuarem apodrecendo.
- **10.2 · O Caso do Recurso 'Prestativo' da Linguagem (Sealed, Final, Não-Virtual):** Criadores de linguagens e frameworks marcam classes como `sealed` (C# `HttpFileCollection`, `HttpPostedFile`), `final` (Java) ou métodos não-virtuais por padrão por segurança ou performance — impedindo Subclass and Override Method ou criação de fakes. Feathers resolve isso com Adapt Parameter: envolva o tipo sealed do framework em uma classe adaptadora finíssima implementando uma interface própria (`ParameterSource`), altere a assinatura do método para aceitar a interface e mantenha o wrapper trivialmente fino.
  - Classes sealed/final de frameworks bloqueiam subclasse e mock; envolva-as usando Adapt Parameter.
  - Adapt Parameter é uma das raras técnicas que NÃO preserva a assinatura do método — verifique todos os chamadores com o compilador.
  - Mantenha adaptadores ultra-finos (pura delegação) porque o wrapper geralmente fica na fronteira não testada do framework.
- **10.3 · O Caso do Efeito Colateral Indetectável e Separação Comando/Consulta:** Em AccountDetailFrame (uma tela GUI com void performAction(ActionEvent)), a lógica de negócio está entrelaçada com TextField AWT e janelas DetailFrame, sem retornar nada. Feathers extrai performCommand(String) de performAction() e aplica a Separação Comando/Consulta (CQS) de Bertrand Meyer ao extrair métodos auxiliares com nomes de domínio — comandos que alteram a UI (setDescription, setDisplayText) e consultas que leem valores (getAccountSymbol). Subclassificar AccountDetailFrame em TestingAccountDetailFrame sobrescreve essas costuras para sensoriar displayText sem abrir nenhuma janela — revelando ainda duas classes naturais (SymbolSource e AccountDetailDisplay) prontas para extração.
  - Separação Comando/Consulta (CQS): todo método deve modificar estado (Comando, void) OU retornar um valor sem efeitos colaterais (Consulta) — nunca ambos.
  - Extraia toques de UI/I/O para métodos comando/consulta com nomes de domínio e use Subclass and Override Method para sensoriar saídas.
  - Extrações iniciais grosseiras são aceitáveis por segurança primeiro — com testes passando, agrupe os helpers em classes dedicadas.

### Fundamentação Teórica

Obstáculos de teste no nível de método quase sempre refletem fronteiras borradas: métodos privados sinalizam classes ocultas esperando extração, parâmetros sealed de frameworks revelam lógica de negócio acoplada a containers HTTP/web e handlers de evento void misturam widgets de apresentação com regras de negócio.

A Separação Comando/Consulta transforma handlers void opacos em protocolos limpamente separáveis. Mesmo quando uma extração inicial como setDescription() parece um pouco desajeitada por instanciar um frame internamente, ela abre imediatamente uma costura segura e verificada pelo compilador — e agrupa visualmente quais campos pertencem juntos para o próximo Extract Class.

### Princípios e Regras

- **Trate a Dor de Testar Métodos Privados como Sinal de Extração de Classe:** Não se esconda atrás de truques de reflection para testar métodos privados; promova visibilidade para destravar testes hoje e extraia uma classe coesa quando o encapsulamento parecer violado. *(Sentir o desconforto de expor helpers internos é feedback saudável de que a classe viola a Responsabilidade Única.)*
- **Aplique Separação Comando/Consulta ao Extrair Costuras de UI/I/O:** Ao fatiar efeitos colaterais de métodos void, separe comandos que alteram estado de consultas sem efeitos colaterais e nomeie-os por conceitos de domínio, não widgets de UI. *(Consultas puras podem ser chamadas repetidamente sem mutações surpresa, e nomes de domínio preparam colaboradores limpos como SymbolSource.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figures 10.1 & 10.2 (p. 172) — Separando Efeitos Colaterais Indetectáveis de GUI em AccountDetailFrame

- **O que mostra:** Fig 10.1 (PDF p. 172) mostra AccountDetailFrame após extrair performCommand(String), getAccountSymbol(), setDisplayText(String) e setDescription(String) em torno de display:TextField e detailDisplay:DetailFrame. Fig 10.2 (PDF p. 173) mostra a divisão natural de responsabilidades revelada pelo uso dos campos: AccountDetailFrame delega para SymbolSource (dona de detailDisplay) e AccountDetailDisplay (dona de display).
- **Insight central:** Extrair pequenas costuras de comando/consulta para testar um handler GUI void expõe automaticamente agrupamentos de campos que viram colaboradores limpos.

```text
Fig 10.1 (Seams Extracted):              Fig 10.2 (Collaborators Revealed):
+-------------------------------+        +--------------------+     +-------------------+
|      AccountDetailFrame       |        | AccountDetailFrame |---->|   SymbolSource    |
| - display, detailDisplay      |  ===>  | + performAction()  |     | - detailDisplay   |
| + performCommand(String)      |        | + performCommand() |     | + getAccountSym() |
| + getAccountSymbol() : String |        +--------------------+     | + setDescription()|
| + setDisplayText(String)      |                  |                +-------------------+
| + setDescription(String)      |                  v
+-------------------------------+        +----------------------+
                                         | AccountDetailDisplay |
                                         | - display : TextField|
                                         | + setDisplayText()   |
                                         +----------------------+
```

### Exemplos Práticos e Casos de Uso

#### Testando um Handler de Ação GUI Indetectável via Extração CQS e Subclasse de Teste

- **Cenário:** AccountDetailFrame.performAction(ActionEvent) lê de um widget DetailFrame, formata uma string e escreve direto em um TextField AWT sem retornar valor.
- **Implementação:** Extraia performCommand(String), getAccountSymbol(), setDescription() e setDisplayText(). Crie subclasse de AccountDetailFrame nos testes para silenciar escritas de UI e capturar displayText.

```text
class TestingAccountDetailFrame extends AccountDetailFrame {
    String displayText = "";
    String accountSymbol = "";
    @Override void setDescription(String desc) { /* skip Frame popup */ }
    @Override String getAccountSymbol() { return accountSymbol; }
    @Override void setDisplayText(String text) { this.displayText = text; }
}

@Test void formatsProjectActivityAccount() {
    TestingAccountDetailFrame frame = new TestingAccountDetailFrame();
    frame.accountSymbol = "SYM";
    frame.performCommand("project activity");
    assertEquals("SYM: basic account", frame.displayText);
}
```

- **Resultado:** A lógica de negócio da GUI executa sem tela em milissegundos e sem abrir janelas, criando cobertura para extrair SymbolSource e AccountDetailDisplay com segurança.

### Como Aplicar

1. Verifique primeiro se o método alvo pode ser testado por meio de um método público existente.
2. Se bloqueado por `private`, amplie a visibilidade para `protected`/`package`/`public` (ou extraia uma classe colaboradora) em vez de usar reflection frágil.
3. Se bloqueado por parâmetros `sealed`/`final` de framework, introduza uma interface fina com `Adapt Parameter`.
4. Se bloqueado por efeitos colaterais void (UI/IO), desacople argumentos de evento (`performCommand(String)`), extraia costuras Comando/Consulta com nomes de domínio e sobrescreva em uma subclasse de teste.
5. Lembre também: se o método não usa estado de instância, `Expose Static Method` dispensa instanciar a classe.

- **Onde usar:** Algoritmos auxiliares privados, handlers HTTP com tipos sealed em ASP.NET/Servlets/Spring e handlers de evento GUI desktop/frontend com lógica de negócio embutida.
- **Quando evitar:** Não amplie a visibilidade de primitivas internas críticas de segurança em APIs públicas de bibliotecas de terceiros sem extrair um colaborador interno dedicado.
- **Verificação:** O método alvo executa deterministicamente em um teste unitário headless sem truques de reflection e sensoria seu efeito colateral diretamente.

### Trade-Offs e Decisões de Engenharia

- **Ampliar visibilidade (`protected`/`package`) vs. acesso via reflection para testar métodos privados?** Reflection mantém assinaturas de produção intactas, mas acopla testes a nomes em string e esconde o inchaço da classe deus. Ampliar visibilidade é seguro em tipos, amigável à refatoração e mantém a dívida de design visível.
- **Adapt Parameter (envolve tipo sealed) vs. Primitivize Parameter (extrai strings/streams puros antes da chamada)?** Primitivize Parameter é mais simples quando apenas 1–2 valores puros são necessários; Adapt Parameter escala melhor quando o método consulta múltiplos campos ou itera sobre uma coleção rica de framework como HttpFileCollection.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Usar `setAccessible(true)` em Java ou helpers de reflection em campos privados como hábito rotineiro de testes na base.
- Armadilha de LLM: Mockar árvores inteiras de DOM/navegador/widgets AWT para testar uma regra de formatação de 10 linhas em vez de extrair `performCommand(String)` e costuras CQS com nomes de domínio.

### Conexões no Quadro Geral

- **philosophy-design** (Pulling Complexity Downward & Clean Boundaries): Separar AccountDetailFrame em SymbolSource e AccountDetailDisplay puxa detalhes bagunçados de widgets para trás de abstrações limpas de domínio.

---

## Cap. 11: Preciso Fazer uma Mudança. Quais Métodos Devo Testar?

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 151–172
- **Foco:** Esboços de Efeito e Propagação
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#reasoning-about-effects

> **Ideia central:** Toda edição de código envia ondas por três canais de propagação — valores de retorno, parâmetros mutados e estado global/estático — e desenhar Esboços de Efeito leves permite raciocinar para frente a partir dos pontos de mudança para identificar exatamente quais métodos precisam ser testados.

### Mapa de Seções

- **11.1 · Raciocinando Sobre Efeitos e Desenhando Esboços de Efeito:** Testar apenas o método modificado não basta quando efeitos colaterais ocultos se propagam para chamadores ou métodos irmãos. Feathers introduz os Esboços de Efeito (Effect Sketches): diagramas simples de bolhas e setas onde cada bolha é uma variável, objeto ou método, e uma seta A -> B significa 'uma mudança em A pode afetar B'. Partindo do ponto de mudança, você desenha para fora (tanto para trás para entender entradas em CppClass quanto para frente a partir de generateIndex()/addElement() em InMemoryDirectory) até alcançar métodos observáveis na fronteira da classe ou subsistema.
  - Uma seta A -> B em um Esboço de Efeito significa 'mudanças em A podem alterar o comportamento ou estado de B'.
  - Rastreie para frente a partir de cada ponto de mudança até alcançar endpoints públicos de consulta/saída onde testes possam observar efeitos.
  - Sempre verifique superclasses, subclasses e campos de escopo de pacote — variáveis não privadas expandem o grafo de efeitos silenciosamente.
- **11.2 · Os Três Canais de Propagação de Efeitos e Sutilezas da Linguagem:** Efeitos se propagam em software por exatamente três caminhos básicos: (1) valores de retorno usados por um chamador, (2) modificação de objetos passados como parâmetros usados depois (referências passadas por valor em Java/C# permitem mutar o objeto referido!) e (3) modificação de dados estáticos ou globais usados depois (o canal mais traiçoeiro, invisível na assinatura do método, ex.: Element.addText chamando View.getCurrentDisplay()). Feathers alerta 'Conheça sua linguagem': visibilidade não-privada, escopo de pacote em Java ou campos `mutable` em métodos `const` de C++ criam caminhos ocultos de propagação.
  - Três canais de propagação: (1) valores de retorno, (2) argumentos mutados, (3) estado estático/global.
  - Assinaturas de método mentem quando estado global/estático é mutado dentro do corpo.
  - Conheça as brechas da sua linguagem (mutable em C++, visibilidade de pacote, referências mutáveis compartilhadas, monkey-patching).
- **11.3 · Simplificando Esboços de Efeito e Encapsulamento vs. Cobertura de Testes:** Remover pequenas duplicações (como fazer CppClass.getInterface() chamar getDeclaration() em vez de indexar declarations diretamente) colapsa ramos de efeito separados em menos endpoints, facilitando os testes. Respondendo a críticos que reclamam que técnicas de quebra de dependências 'quebram o encapsulamento', Feathers enuncia um princípio profundo: encapsulamento não é um fim em si mesmo — é uma ferramenta para raciocinar sobre o código. Quando encapsulamento e cobertura de testes entram em conflito temporário, priorize a cobertura, pois testes rápidos permitem recuperar um encapsulamento ainda mais forte depois.
  - Remover duplicação interna encolhe esboços de efeito e reduz o número de endpoints distintos que exigem testes.
  - Encapsulamento não é um fim em si mesmo; é uma ferramenta de compreensão — quando conflitar com testabilidade, priorize testes primeiro.

### Fundamentação Teórica

O raciocínio de efeitos transforma ansiedade vaga ('o que pode quebrar se eu editar isso?') em um grafo direcionado concreto. Crucialmente, você não precisa de profundo domínio de negócio para desenhar um Esboço de Efeito — apenas atenção mecânica a leituras, escritas, retornos, mutações de parâmetros e chamadas globais.

A visão de Feathers sobre o encapsulamento como instrumento de raciocínio — e não dogma religioso — dissolve discussões intermináveis de code review. Bom encapsulamento limita as setas em um esboço de efeito; bons testes unitários verificam essas setas dinamicamente. Abrir temporariamente um parâmetro de construtor ou costura protected para ganhar verificação automatizada é um ganho líquido de compreensibilidade.

### Princípios e Regras

- **Rastreie Todos os Três Canais de Propagação:** Para cada ponto de mudança, inspecione valores de retorno, parâmetros de entrada mutados e estado estático/global/singleton antes de definir quais métodos testar. *(Confiar apenas em valores de retorno perde efeitos colaterais silenciosos via referências mutáveis e singletons globais.)*
- **Priorize Cobertura de Testes Sobre Encapsulamento Purista:** Quando encapsulamento estrito impedir testes rápidos, relaxe o encapsulamento conservadoramente para deixar os testes verdes e re-encapsule com limpeza sob cobertura. *(Encapsulamento existe para auxiliar o raciocínio; testes unitários executáveis fornecem verificação direta e viva do comportamento.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figures 11.6, 11.8 & 11.9 (p. 183) — Esboço de Efeito para Frente em InMemoryDirectory e Propagação em Element

- **O que mostra:** Figs 11.6–11.8 (PDF pp. 183–184) rastreiam para frente a partir de dois pontos de mudança (generateIndex e addElement) até a coleção privada elements, que alimenta as consultas públicas observáveis getElementCount() e getElement(). Fig 11.9 (PDF p. 185) amplia como generateIndex cria newElement e chama newElement.addText() -> newElement.text, fluindo de volta para elements.
- **Insight central:** Rastrear para frente a partir das mutações internas (generateIndex/addElement) prova que verificar getElementCount(), getElement() e element.getText() cobre 100% dos efeitos observáveis.

```text
               (addElement)
                     |
                     v
(generateIndex) --> (elements) --> (getElementCount)  [TEST ENDPOINT]
   |                     |
   +--creates--> (newElement) --> (getElement)        [TEST ENDPOINT]
   +--calls----> (newElement.addText) -> (newElement.text) -> getText()
```

### Exemplos Práticos e Casos de Uso

#### Desenhando um Esboço de Efeito de 3 Minutos Antes de Refatorar um Cache de Pedidos

- **Cenário:** Você precisa alterar OrderBook.rebalance(), que retorna void, muta um mapa interno `slots`, atualiza um `AuditTrail` recebido por parâmetro e incrementa um estático `Metrics.rebalanceCount`.
- **Implementação:** Desenhe os três canais para frente a partir de rebalance(): (1) estado interno `slots` -> observável via `getSlot()` e `count()`; (2) mutação de parâmetro -> `auditTrail.entries()`; (3) global/estático -> `Metrics.rebalanceCount`.

```text
Effect Sketch from OrderBook.rebalance(auditTrail):
  rebalance() --writes--> slots ------> getSlot(), count()         [Test Point 1]
  rebalance() --mutates-> auditTrail -> auditTrail.entries()       [Test Point 2]
  rebalance() --writes--> Metrics.rebalanceCount (STATIC!)         [Test Point 3]

// Without checking Channel 2 & 3, a test checking only getSlot() misses two effects!
```

- **Resultado:** Três asserções direcionadas capturam cada onda comportamental antes de editar rebalance(), evitando regressões silenciosas em auditoria ou métricas.

### Como Aplicar

1. Circule cada ponto exato de mudança (método ou linha que pretende modificar) no papel ou quadro.
2. Desenhe setas para frente para cada campo escrito, retorno produzido, objeto de parâmetro mutado e variável global/estática tocada.
3. Siga cada variável tocada para fora até cada método, subclasse ou chamador que a lê.
4. Verifique brechas específicas da linguagem (visibilidade de pacote/protected, campos mutable, referências compartilhadas).
5. Escreva testes de caracterização cobrindo os endpoints de fronteira resultantes.

- **Onde usar:** Sempre que modificar classes desconhecidas, com estado mutável ou altamente acopladas onde não está claro quais métodos públicos podem quebrar.
- **Quando evitar:** Funções puras sem estado, globais ou argumentos mutáveis — o único valor de retorno já é todo o grafo de efeitos.
- **Verificação:** Introduza temporariamente um pequeno bug deliberado no ponto de mudança: pelo menos um teste nos endpoints escolhidos deve falhar imediatamente.

### Trade-Offs e Decisões de Engenharia

- **Rastreamento mental informal vs. Esboço de Efeito escrito explicitamente?** Rastreamento mental basta para classes de 2–3 métodos, mas falha rápido em legado emaranhado com estado mutável compartilhado e subclasses. Um esboço de 3 minutos no papel expõe canais globais esquecidos e serve de artefato de discussão em equipe.
- **Preservar encapsulamento private estrito vs. relaxar acesso temporariamente para viabilizar testes?** Manter encapsulamento estrito sem testes deixa a equipe às cegas. Relaxar minimamente o encapsulamento para ganhar testes rápidos compra segurança agora e permite restaurar um encapsulamento ainda mais limpo depois.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Presumir que um método `void` ou `const` não tem efeitos colaterais sem inspecionar mutações de parâmetros, globais ou campos `mutable` em C++.
- Armadilha de LLM: Confiar apenas na leitura da assinatura e corpo de um método sem buscar na base por subclasses ou acessos diretos a campos no nível de pacote.

### Conexões no Quadro Geral

- **philosophy-design** (Unknown Unknowns & Change Amplification): Esboços de efeito trazem à tona os 'desconhecidos desconhecidos' de Ousterhout — dependências invisíveis via estado global e mutação de parâmetros que causam regressões inesperadas.

---

## Cap. 12: Preciso Fazer Muitas Mudanças em Uma Área

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 173–184
- **Foco:** Pontos de Interceptação e Pinch Points
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#many-changes-pinch-points

> **Ideia central:** Quando mudanças abrangem várias classes não testadas relacionadas, olhe 'um nível atrás' no Esboço de Efeito por um Pinch Point — um estreitamento natural onde testes em um ou dois métodos detectam efeitos de muitas mudanças subjacentes, dando cobertura para refatorações profundas antes de migrar para testes unitários granulares.

### Mapa de Seções

- **12.1 · Pontos de Interceptação e Trade-Offs de Distância:** Um Ponto de Interceptação é qualquer local do programa onde você consegue detectar os efeitos de uma mudança. Em geral, escolha pontos próximos aos pontos de mudança (ex.: Invoice.getValue() em vez de um chamador distante), pois cada salto entre mudança e interceptação adiciona incerteza lógica e complexidade de setup. Contudo, quando múltiplas mudanças coordenadas atravessam Invoice, Item e BillingStatement, recuar para um ponto de interceptação superior compartilhado (BillingStatement.makeStatement()) economiza quebrar dependências em cada classe individualmente e permite refatoração interna radical abaixo do teste.
  - Ponto de Interceptação = qualquer ponto acessível na cadeia de efeitos onde um teste consegue sensoriar o efeito de uma mudança.
  - Para mudanças isoladas, prefira pontos próximos para minimizar passos de raciocínio e atrito de setup.
  - Para mudanças agrupadas em múltiplas classes, recue um nível para cobrir o cluster inteiro enquanto refatora.
- **12.2 · Pinch Points e Avaliação de Fronteiras de Design:** Um Pinch Point é um estreitamento em um esboço de efeito — um gargalo de um ou dois métodos (como BillingStatement.makeStatement(), ou o par makeStatement() + InventoryControl.run()) pelo qual fluem os efeitos de muitos métodos subjacentes. Pinch points dependem do conjunto específico de pontos de mudança, não da aplicação inteira. Insight bônus: pinch points também revelam fronteiras naturais de encapsulamento dentro de classes grandes (ex.: getToken/hasMoreTokens em Parser ocultando stringToParse/currentPosition, revelando uma classe Tokenizer).
  - Pinch Point = funil estreito em um esboço de efeito que cobre muitas mudanças com poucos pontos de teste.
  - Se nenhum pinch point aparecer, reduza seu lote de mudanças simultâneas para um ou dois pontos por vez.
  - Estreitamentos naturais em um esboço de efeito expõem fronteiras ocultas de encapsulamento para Extract Class.
- **12.3 · Armadilhas dos Pinch Points:** Testes em pinch points são uma cabeça de ponte tática, NÃO um substituto permanente para testes unitários por classe. A Armadilha do Pinch Point ocorre quando equipes deixam esses testes multi-classe crescerem até virarem suítes lentas e pesadas de mini-integração. Feathers usa uma metáfora marcante: testes em pinch points são como entrar na floresta e traçar uma linha dizendo 'eu domino este território'. Depois de dominar o território e refatorar com segurança, escreva testes unitários rápidos e focados para cada classe individual e eventualmente aposente ou enxugue os testes grosseiros do pinch point.
  - Testes em pinch points criam cobertura temporária para isolar e refatorar um cluster sem testes.
  - Armadilha: deixar testes de pinch point crescerem até virarem suítes lentas de mini-integração em vez de migrar para testes unitários isolados.
  - Após separar as classes sob proteção do pinch point, adicione testes unitários por classe e remova testes grosseiros redundantes.

### Fundamentação Teórica

Pinch points reconciliam um debate eterno de testes: 'Devemos escrever testes comportamentais amplos para refatorar internos livremente, ou testes unitários granulares por velocidade e localização?' Feathers mostra que a resposta é temporal, não binária. Use testes de pinch point PRIMEIRO para conquistar território legado sem testes e permitir reestruturação radical das classes abaixo; DEPOIS escreva testes unitários nítidos por classe conforme o novo design estabiliza e aposente os andaimes redundantes.

Para confirmar que um teste em pinch point distante realmente cobre um ponto de mudança profundo, use verificação por mutação: perturbe temporariamente o ponto de mudança profundo e confirme que o teste do pinch point fica vermelho imediatamente.

### Princípios e Regras

- **Conquiste Território com Pinch Points, Consolide com Testes Unitários:** Use testes de pinch point como guarda-chuva temporário de refatoração sobre mudanças multi-classe, depois adicione testes unitários isolados por classe e pode os testes pesados de pinch point. *(Evita que a suíte de testes degenere em mini-testes de integração lentos e frágeis enquanto maximiza a liberdade inicial de refatoração.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figures 12.3, 12.5 & 12.7 (p. 200) — Cadeia de Interceptação, Pinch Point Único e Pinch Point de Dois Métodos no Faturamento

- **O que mostra:** Fig 12.3 (PDF p. 200) mostra uma cadeia linear constructor -> shippingPricer -> getValue -> makeStatement. Fig 12.5 (PDF p. 202) mostra efeitos de Invoice.constructor, shippingPricer, getValue e Item.shippingCarrier afunilando todos em um único pinch point: BillingStatement.makeStatement(). Fig 12.7 (PDF p. 204) expande o cenário com mudanças de fornecedor tocando InventoryControl, afunilando 8+ pontos de mudança em um pinch point de dois métodos: makeStatement() + InventoryControl.run().
- **Insight central:** Cobrir 1–2 métodos de pinch point protege simultaneamente 8 métodos/campos subjacentes contra regressão sem quebrar dependências de cada classe de antemão.

```text
Fig 12.5 (Single Pinch Point):
  (Invoice.ctor) -> (shippingPricer) -> (Invoice.getValue) --+
                                                             v
                         (Item.shippingCarrier) ----> [BillingStatement.makeStatement()]  <== PINCH POINT!
                                                             |
                                                     <-------+-------> (clients)

Fig 12.7 (Multi-Client Pinch Point Pair):
  8+ changed methods/fields  ==funnel==>  { BillingStatement.makeStatement(), InventoryControl.run() }
```

### Exemplos Práticos e Casos de Uso

#### Caracterizando um Cluster de Faturamento Através de BillingStatement.makeStatement()

- **Cenário:** Você precisa refatorar o cálculo de frete em Invoice, adicionar shippingCarrier em Item e atualizar o detalhamento por transportadora em BillingStatement — todas as três classes sem testes.
- **Implementação:** Escreva testes de caracterização diretamente no pinch point BillingStatement.makeStatement() para combinações representativas de Invoice/Item, valide sensibilidade a mutação, faça a refatoração multi-classe livremente e então adicione testes unitários finos para Invoice e Item.

```text
@Test void characterizesSimpleBillingStatementPinchPoint() {
    Invoice invoice = new Invoice();
    invoice.addItem(new Item(0, new Money(10)));
    BillingStatement statement = new BillingStatement();
    statement.addInvoice(invoice);
    // Covers Invoice.ctor, shippingPricer, Invoice.getValue, Item, AND makeStatement!
    assertEquals("Item 0: $10.00\nShipping: $2.50\nTotal: $12.50", statement.makeStatement());
}
```

- **Resultado:** As três classes são refatoradas com segurança sob um único guarda-chuva rápido de caracterização antes de se consolidarem em suítes unitárias limpas por classe.

### Como Aplicar

1. Desenhe os efeitos para fora a partir de todos os pontos de mudança planejados no cluster de classes.
2. Procure um funil de estreitamento (1–2 métodos) onde todos os efeitos convergem — esse é o seu Pinch Point.
3. Se o grafo se espalhar sem estreitamento, divida o trabalho em conjuntos menores de mudança.
4. Escreva testes de caracterização no Pinch Point e prove cobertura mutando deliberadamente cada ponto de mudança profundo para ver os testes falharem.
5. Refatore as classes subjacentes livremente, depois adicione testes unitários estreitos por classe e aposente testes de pinch point inchados.

- **Onde usar:** Features coordenadas ou refatorações estruturais abrangendo de 3 a 6 classes legadas fortemente acopladas.
- **Quando evitar:** Edições isoladas em um único método onde já existe ponto de interceptação próximo, ou como desculpa permanente para não testar unitariamente classes extraídas.
- **Verificação:** Uma mutação deliberada de 1 linha em cada classe subjacente quebra pelo menos um teste do pinch point, E cada nova classe extraída termina com seu próprio arquivo rápido de testes unitários.

### Trade-Offs e Decisões de Engenharia

- **Testar no Ponto de Interceptação Próximo vs. Pinch Point de Nível Superior?** Pontos de interceptação próximos localizam bugs instantaneamente com setup mínimo, mas travam fronteiras internas de classe. Pinch points permitem redesenho interno amplo entre várias classes ao custo de localização mais grosseira e setup maior.
- **Manter testes de Pinch Point permanentemente vs. removê-los após criar testes unitários por classe?** Manter alguns poucos smoke tests integrados rápidos é bom, mas acumular dezenas de testes redundantes de pinch point desacelera a suíte unitária e recria a Armadilha do Pinch Point. Pode os sobrepostos quando a cobertura unitária estiver sólida.

### Escolhendo o Nível Certo de Teste: Ponto Próximo vs. Pinch Point vs. E2E Completo

| Estratégia de Ponto de Teste | Escopo Coberto | Liberdade de Refatoração Abaixo | Velocidade e Localização | Papel no Ciclo de Vida |
| --- | --- | --- | --- | --- |
| Ponto de Interceptação Próximo | 1 classe / 1–2 métodos | Baixa entre classes, alta dentro do método | Mais rápido (<5ms), aponta linha exata | Base permanente rápida de testes unitários |
| Pinch Point | Cluster de 3–6 classes colaboradoras | Alta — classes internas podem ser remodeladas livremente | Rápida-Média (5–30ms), localiza no cluster | Ponte temporária durante refatoração; podar depois |
| Teste Ponta a Ponta / Sistema | Aplicação inteira + banco/HTTP reais | Liberdade interna máxima | Lenta (segundos-minutos), localização pobre | Portão esparso de release para fluxos críticos |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Cair na Armadilha do Pinch Point: nunca escrever testes unitários por classe e deixar todo teste instanciar 10 classes colaboradoras até a suíte rastejar.
- Armadilha de LLM: Escrever testes distantes de controller/API para uma mudança profunda de domínio sem checar via mutação se o teste realmente executa o ramo modificado.

### Conexões no Quadro Geral

- **arch-hard-parts** (Component Facades & Monolith Modularization): Encontrar Pinch Points no código espelha diretamente localizar fachadas estreitas de entrada de componentes antes de extrair uma fronteira modular ou microsserviço.

---

## Cap. 13: Preciso Fazer uma Mudança, mas Não Sei Quais Testes Escrever

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 185–196
- **Foco:** Testes de Caracterização
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#characterization-tests

> **Ideia central:** Em sistemas legados, o que o sistema realmente faz hoje importa mais do que especificações desatualizadas; Testes de Caracterização travam mecanicamente o comportamento real em execução — incluindo peculiaridades e conversões — para que você altere e refatore de forma determinística.

### Mapa de Seções

- **13.1 · Testes de Caracterização e o Algoritmo de 5 Passos:** Testes automatizados em código legado não são primariamente caçadores de bugs; são morsas preservadoras de comportamento. Um Teste de Caracterização documenta o comportamento real atual do código em vez de adivinhar o que ele 'deveria' fazer. O algoritmo de 5 passos de Feathers: (1) chame o código no test harness, (2) escreva uma asserção que você sabe que vai falhar (ex.: `assertEquals("fred", generator.generate())`), (3) deixe a falha mostrar a saída real, (4) atualize a asserção para esperar essa saída real e (5) repita. Combine com a Regra de Uso de Método: antes de usar um método legado sem testes, escreva testes documentando seu contrato real.
  - Testes de caracterização registram a verdade real em execução ('o que É'), não requisitos especulativos ('o que DEVERIA ser').
  - O ciclo de 5 passos (chamar -> asserção que falha de propósito -> ler a falha -> travar valor real -> repetir) constrói documentação viva rapidamente.
  - Se descobrir um possível bug em software já implantado, NÃO o 'corrija' silenciosamente durante a caracterização — marque como suspeito e escale, pois usuários podem depender dele.
- **13.2 · Caracterizando Classes, Testes Direcionados e a Heurística de 3 Passos:** Ao caracterizar uma classe, deixe a curiosidade guiar você: comece com casos simples de intenção, depois explore ramos emaranhados (com variáveis de sensoriamento se preciso), modos de falha, valores extremos e invariantes — ordenando os métodos de teste como documentação para futuros leitores. Ao extrair ou mover código (Testes Direcionados), verifique TANTO a existência quanto a conexão — e exercite conversões de tipo (como truncamento `double` vs `long` em `ZonedHawthorneLease.computeValue()`) para que entradas 'de dia ensolarado' não escondam perda silenciosa de precisão.
  - Ordene testes de caracterização pedagogicamente: intenção principal primeiro, casos de borda e peculiaridades depois.
  - Testes direcionados verificam duas coisas na refatoração: o comportamento ainda existe E continua conectado corretamente?
  - Sempre teste entradas não triviais que exercitem conversões numéricas/de tipo no ramo alvo (ex.: decimais fracionários, não só inteiros).

### Fundamentação Teórica

Testes de caracterização invertem o modelo mental de testes guiados por especificação. Como a documentação legada está quase sempre desatualizada ou inexistente, tentar inferir requisitos 'pretendidos' trava o trabalho e arrisca quebrar consumidores que criaram contornos para peculiaridades atuais. Capturando saídas observáveis empiricamente por meio de asserções que falham de propósito, engenheiros constroem um retrato fiel do comportamento em minutos.

Um perigo sutil da caracterização é a falsa confiança gerada por casos 'de dia ensolarado' — entradas que passam por uma linha sem exercitar suas conversões de tipo ou bordas condicionais. Escolher entradas que disparam arredondamentos, fronteiras de ramos e transições de estado transforma checagens rasas em armadura real de refatoração.

### Princípios e Regras

- **Trave o Comportamento Real Primeiro, Escale Bugs Suspeitos Separadamente:** Registre o que o código legado em produção realmente retorna hoje nos testes de caracterização; anote comportamentos suspeitos explicitamente e confirme com stakeholders antes de alterá-los. *(Em sistemas em produção, peculiaridades não documentadas frequentemente sustentam scripts de faturamento, parceiros ou serviços a jusante.)*
- **Exercite Ramos E Conversões de Tipo:** Selecione entradas de caracterização que percorram cada ramo movido e disparem conversões reais numéricas/string/null ao longo do caminho. *(Entradas com valores inteiros podem passar silenciosamente mesmo quando um método extraído reduz acidentalmente um double para long.)*

### Exemplos Práticos e Casos de Uso

#### Ciclo de 5 Passos de Caracterização e Detecção de Truncamento Silencioso

- **Cenário:** Você precisa extrair uma fórmula de preço de `ZonedHawthorneLease.computeValue(int gallons, long totalPrice)` onde `1.2 * totalPrice` gera valores fracionários, mas não há testes.
- **Implementação:** Execute o ciclo de 5 passos com volume baixo (`gallons < CORP_MIN`) e volume alto com `totalPrice` não múltiplo de 5 (ex.: `totalPrice = 13`, gerando `15.6` — não inteiro!) para que qualquer truncamento acidental para `long` falhe imediatamente.

```text
@Test void characterizesCorporateLeaseAboveMinWithFractionalConversion() {
    ZonedHawthorneLease lease = new ZonedHawthorneLease(MONTHLY, /*corpBase*/ 12.0);
    // Step 2: initially assertEquals(-999.0, lease.computeValue(20, 13)); -> fails with 15.6!
    // Step 4: lock actual observed value exercising double conversion (1.2 * 13 = 15.6)
    assertEquals(15.6, lease.computeValue(20, 13), 0.0001);
    // Note: if extracted method mistakenly returns `long`, 15.0 != 15.6 -> CAUGHT!
}
```

- **Resultado:** Tanto os ramos de controle quanto a precisão em ponto flutuante ficam travados antes do início da extração.

### Como Aplicar

1. Instancie a classe alvo e invoque a área que pretende alterar com uma entrada simples.
2. Escreva uma asserção dummy que falha (`assertEquals("__PROBE__", actual)`) e rode o teste para observar a saída real em runtime.
3. Substitua a expectativa dummy pela saída observada e dê um nome descritivo ao teste.
4. Expanda sistematicamente para cobrir os ramos alvo, valores de borda, casos de erro e conversões de tipo (Passo 3 da heurística de Feathers).
5. Anote qualquer comportamento aparentemente incorreto com `// SUSPEITO: confirmar com dono do domínio` em vez de alterá-lo silenciosamente.

- **Onde usar:** Antes de modificar ou refatorar qualquer função, classe ou cálculo legado sem testes cujo comportamento exato de borda não esteja documentado.
- **Quando evitar:** Ao construir funcionalidades greenfield novas — ali você escreve testes TDD orientados à especificação definindo o comportamento desejado antes.
- **Verificação:** Verifique a cobertura de ramos e faça uma mutação manual rápida em cada ramo e conversão de tipo que pretende tocar: toda mutação deve disparar falha em um teste de caracterização.

### Trade-Offs e Decisões de Engenharia

- **Escrever testes de caracterização exaustivos para toda a classe vs. testes direcionados aos pontos de mudança planejados?** Caracterizar exaustivamente uma classe de 2.000 linhas queima dias em código que você não vai tocar. Direcione primeiro aos ramos e conversões afetados pela mudança e expanda a cobertura organicamente em cada ticket futuro.
- **Corrigir imediatamente um bug legado recém-descoberto vs. preservá-lo no teste de caracterização até validação?** Em código não implantado, corrija já. Em sistemas em produção, 'correções' silenciosas frequentemente quebram contornos de consumidores; trave o comportamento observado, escale rápido e corrija em mudança dedicada após confirmação.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Criar dumps gigantes de 'golden master' sem entender quais ramos e conversões específicos estão realmente sendo exercitados.
- Armadilha de LLM: Pedir a um agente de IA para 'escrever testes unitários para esta classe legada' — agentes costumam afirmar o que ACHAM que o código deveria fazer (ou alterar código de produção para bater com o palpite) em vez de rodar o ciclo de 5 passos contra o comportamento real.

### Conexões no Quadro Geral

- **ai-engineering** (Baseline Evaluation Before Prompt/Model Changes): Testes de caracterização são irmãos determinísticos das avaliações de linha de base em AI Engineering: estabeleça o comportamento empírico atual antes de alterar qualquer componente.

---

## Cap. 14: Dependências em Bibliotecas Estão Me Matando

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 197–198
- **Foco:** Isolamento de Bibliotecas de Terceiros
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#library-dependencies

> **Ideia central:** Espalhar chamadas diretas a bibliotecas concretas de terceiros cria lock-in de fornecedor e destrói costuras — especialmente quando autores impõem singletons rígidos ('once dilemma') ou restrições `final`/`sealed`/não-virtuais ignorando ambientes de teste; isole bibliotecas externas atrás de wrappers finos.

### Mapa de Seções

- **14.1 · Evitando Acoplamento Promíscuo com Bibliotecas:** Embora comprar ou adotar bibliotecas acelere a entrega inicial, espalhar chamadas concretas do fornecedor por toda a lógica da aplicação torna-se profecia autorrealizável — equipes não conseguem escapar de aumentos de licença, deprecações ou SDKs intestáveis sem reescrever tudo. Cada referência concreta direta a uma biblioteca é uma costura perdida; envolver bibliotecas atrás de interfaces estreitas da própria aplicação preserva substituibilidade e testes unitários rápidos.
  - Nunca espalhe chamadas diretas a classes concretas de bibliotecas de terceiros pelo núcleo do domínio.
  - Cada referência fixa a uma classe de fornecedor elimina uma costura potencial de teste e substituição.
- **14.2 · O Dilema do 'Apenas Um' e o Dilema da Sobrescrita Restrita:** Feathers destaca dois erros recorrentes de autores de bibliotecas que otimizam apenas para produção esquecendo ambientes de teste: (1) O Dilema do 'Apenas Um' (Once Dilemma) — fixar singletons no SDK impedindo fakes ou instâncias paralelas em testes; e (2) O Dilema da Sobrescrita Restrita — marcar classes como `final`/`sealed` ou métodos como não-virtuais, bloqueando Subclass and Override Method. Feathers argumenta que convenções de código frequentemente protegem a produção igualmente bem deixando costuras abertas para testes — e quando bibliotecas travam você, wrappers finos são sua saída principal.
  - Bom design de biblioteca precisa funcionar bem TANTO em produção QUANTO em ambientes de teste.
  - O Dilema do 'Apenas Um' (singletons fechados) e da Sobrescrita Restrita (final/sealed/não-virtual) forçam consumidores a escrever wrappers finos.
  - Ao criar bibliotecas internas, exponha interfaces ou costuras virtuais/sobrescrevíveis em vez de trancar tudo.

### Fundamentação Teórica

Bibliotecas externas ficam fora do seu controle de versão e das suas ferramentas de refatoração: você não pode aplicar Parameterize Constructor nem Introduce Static Setter dentro de um binário fechado de fornecedor. Tratar SDKs de terceiros como território estrangeiro atrás de um wrapper anticorrupção devolve a posse da costura, protege o domínio contra quebras de versão e permite substituição instantânea por fakes nos testes.

Feathers destaca ainda uma lição cultural importante para criadores de APIs: recursos como `final`, `sealed`, métodos não-virtuais e singletons de construtor privado otimizam apenas restrições de produção enquanto sabotam involuntariamente a testabilidade. Bom código precisa operar com fluidez tanto em produção quanto em testes — quando fornecedores esquecem isso, wrappers finos na fronteira devolvem o controle.

### Princípios e Regras

- **Envolva Bibliotecas de Terceiros na Fronteira:** Confine imports diretos de bibliotecas de terceiros voláteis, com I/O pesado ou sealed a módulos adaptadores finos atrás de interfaces pertencentes à aplicação. *(Evita lock-in de fornecedor e garante que a lógica central do domínio permaneça rápida e testável mesmo quando classes do fornecedor são final ou singletons.)*

### Exemplos Práticos e Casos de Uso

#### Envolvendo um SDK Sealed de Pagamento/E-mail Atrás de uma Porta Estreita

- **Cenário:** Um SDK comercial de cobrança fornece `final class VendorGateway` acessada via `VendorGateway.getInstance()` e lança erros de rede reais durante testes unitários.
- **Implementação:** Crie uma interface própria `PaymentGateway` expondo apenas as duas operações usadas pela aplicação, mais um wrapper `VendorPaymentGateway` de 10 linhas delegando para `VendorGateway.getInstance()`.

```text
public interface PaymentGateway { // Owned by OUR domain!
    Receipt charge(String customerId, Money amount);
}
public final class VendorPaymentGateway implements PaymentGateway {
    public Receipt charge(String customerId, Money amount) {
        VendorResult r = VendorGateway.getInstance().submit(customerId, amount.cents());
        return new Receipt(r.txId(), r.approved());
    }
}
```

- **Resultado:** Nenhuma classe de domínio importa o SDK do fornecedor; testes injetam `FakePaymentGateway` e trocar de fornecedor altera apenas um adaptador de 10 linhas.

### Como Aplicar

1. Audite dependências de terceiros que fazem I/O, impõem singletons ou entregam classes concretas sealed/final.
2. Defina uma interface estreita pertencente ao seu domínio cobrindo apenas os métodos exatos de que a aplicação precisa.
3. Implemente um wrapper trivialmente fino traduzindo entre sua interface e o SDK do fornecedor.
4. Direcione todo código novo pela interface e substitua incrementalmente chamadas diretas espalhadas ao tocar arquivos legados.

- **Onde usar:** SDKs comerciais, clientes de provedores cloud, gateways de pagamento/e-mail/SMS, SDKs de modelos de IA e drivers de hardware.
- **Quando evitar:** Não envolva tipos de valor puros e estáveis da biblioteca padrão (como `String`, `List`, `Map` ou utilitários matemáticos) — envolver primitivas puras só gera bloat.
- **Verificação:** Faça grep no pacote de domínio pelo prefixo do pacote do fornecedor: zero imports diretos existem fora do diretório designado de adaptadores finos.

### Trade-Offs e Decisões de Engenharia

- **Envolver biblioteca de terceiros vs. chamá-la diretamente em todo lugar?** Chamadas diretas economizam 20 minutos no primeiro dia e fazem sentido para coleções padrão puras, mas para I/O externo ou SDKs comerciais destroem testabilidade e prendem ao fornecedor. Wrappers finos se pagam já no primeiro teste unitário ou atualização de SDK.
- **Impor `final`/`sealed` nas suas próprias bibliotecas internas vs. deixar métodos virtuais/baseados em interface?** Selar estritamente impede subclasses indesejadas em produção ao custo de bloquear dublês de teste nos consumidores. Prefira interfaces ou costuras virtuais apoiadas por convenções de equipe.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Envolver coleções puras da biblioteca padrão (`MyListWrapper` sobre `ArrayList`) enquanto deixa chamadas brutas de banco/HTTP sem wrapper nas classes de domínio.
- Armadilha de LLM: Importar tipos crus de SDKs (ex.: respostas brutas da OpenAI/Stripe/AWS) diretamente nas assinaturas de domínio em 30 arquivos em vez de definir uma interface interna fina.

### Conexões no Quadro Geral

- **pragmatic-programmer** (Reversibility & Avoiding Vendor Lock-In): Isolar SDKs de terceiros atrás de costuras finas implementa diretamente a reversibilidade pragmática para manter apostas arquiteturais mutáveis.
- **ai-engineering** (Model Provider Abstraction & Gateway Layers): Aplicações modernas de IA enfrentam exatamente o mesmo risco de lock-in entre provedores de LLM; um wrapper fino de gateway de modelos preserva testabilidade e portabilidade.

---

## Cap. 15: Minha Aplicação É Só Chamadas de API

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 199–208
- **Foco:** Bases Dominadas por Chamadas de API
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#application-all-api-calls

> **Ideia central:** Aplicações compostas quase inteiramente por chamadas a APIs de terceiros escondem a lógica central de domínio em código-cola intestável; recupere testabilidade e camadas por duas estratégias complementares: Skin and Wrap the API (para APIs pequenas ou isolamento total) ou Extração Baseada em Responsabilidades (para APIs complexas quando há extração segura).

### Mapa de Seções

- **15.1 · Por Que Sistemas de Cola de API Degradam e Como Separar a Lógica Central:** Equipes construindo aplicações-cola ao redor de APIs de plataforma (como um `MailingListServer` JavaMail em um único `main()`) inicialmente pulam testes achando 'estamos só chamando uma API'. Conforme regras de negócio se acumulam (cabeçalhos de loop, marcadores de assunto, listas de destinatários), a lógica central fica presa em chamadas intestáveis de `Session`/`Store`/`Transport`. Enxergar o script monolítico como um grande objeto revela responsabilidades distintas — `ListDriver`, `MailReceiver`, `MailForwarder` e `MailSender` separados pelas interfaces `MessageProcessor` e `MailService` — descascando a lógica central para longe da mecânica de transporte.
  - Mesmo aplicações de 'pura cola de API' acumulam regras de negócio vitais enterradas entre chamadas de API.
  - Trate um script procedural cheio de APIs como uma classe gigante e identifique responsabilidades de alto nível (driver, receiver, forwarder, sender).
  - Separar regras centrais (MessageForwarder) atrás de interfaces estreitas desbloqueia testes unitários rápidos.
- **15.2 · Skin and Wrap the API vs. Extração Baseada em Responsabilidades:** Feathers contrasta dois caminhos cirúrgicos. (1) Skin and Wrap the API espelha a API do fornecedor de perto com interfaces equivalentes e wrappers delegadores (usando Preserve Signatures para minimizar erros) — ideal quando a API é pequena, não há ferramenta automatizada de refatoração ou se exige isolamento total do fornecedor (embora classes `final` como `Session` do JavaMail compliquem o espelhamento). (2) Extração Baseada em Responsabilidades agrupa blocos de chamadas de baixo nível em métodos/classes de domínio de alto nível como `MailSender.sendMessage(Message)` — ideal para APIs complexas quando há Extract Method seguro. Muitas equipes combinam ambos: wrapper fino para teste mais abstração de domínio.
  - Skin and Wrap the API -> melhor para APIs pequenas, ambientes sem testes e desacoplamento total do fornecedor.
  - Extração Baseada em Responsabilidades -> melhor para APIs grandes/complexas (como JavaMail) com extração segura para revelar vocabulário de domínio.
  - Combinar ambos entrega costuras finas de teste por baixo e conceitos expressivos de domínio por cima.

### Fundamentação Teórica

Código dominado por APIs sofre de duas desvantagens frente a código próprio: não dá para enxergar a arquitetura do domínio através de uma parede de chamadas de fornecedor, e não se pode renomear ou remodelar classes do fornecedor para clarificar intenções. A Extração Baseada em Responsabilidades restaura visibilidade arquitetural nomeando *o que* a aplicação busca fazer (`MailSender.sendMessage`), enquanto Skin and Wrap restaura testabilidade garantindo que todo ponto de contato fique atrás de uma interface substituível.

Na prática, ambas as estratégias frequentemente se complementam em camadas: uma costura fina Skin-and-Wrap isola objetos de baixo nível do SDK para que testes nunca toquem redes reais, enquanto uma abstração Baseada em Responsabilidades (`MailForwarder`, `MailReceiver`, `MailSender`) dá às regras de negócio uma linguagem de domínio limpa e expressiva.

### Princípios e Regras

- **Separe Políticas de Domínio da Mecânica de APIs de Transporte:** Extraia políticas da aplicação (checagens de loop, roteamento, transformações) para classes puras testáveis separadas de APIs de transporte por interfaces estreitas. *(Políticas de domínio mudam com frequência e carregam risco de negócio; isolá-las da cola de rede/protocolo torna barato testar e evoluir.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 15.1 (p. 227) — Refatoração Baseada em Responsabilidades de um MailingListServer Cheio de APIs

- **O que mostra:** Diagrama UML (PDF p. 227) mostrando o script monolítico JavaMail fatorado em quatro classes coesas e duas interfaces: `ListDriver` (+run, -sleep, -checkForMail) aciona `MailReceiver` (+checkForMail, -processMessages), que delega a `<<interface>> MessageProcessor` implementada por `MailForwarder` (+processMessage, -createForwardMessage), que envia via `<<interface>> MailService` implementada por `MailSender` (+sendMessage).
- **Insight central:** Introduzir apenas duas costuras (`MessageProcessor` e `MailService`) transforma um loop `main()` 100% API e intestável em quatro componentes em camadas onde a lógica central (`MailForwarder`) é testável unitariamente com `FakeMailSender`.

```text
  [ListDriver]
       |
       v
  [MailReceiver] ----> <<interface>> MessageProcessor <---- [MailForwarder]
                                                                   |
                                                                   v
                       [MailSender] ----implements----> <<interface>> MailService
                       (wraps SMTP API)                      ^
                                                      [FakeMailSender] (unit tests!)
```

### Exemplos Práticos e Casos de Uso

#### Extraindo MailSender via Extração Baseada em Responsabilidades

- **Cenário:** Um método `main()` monolítico mistura polling POP3, leitura de lista de contatos, filtragem de cabeçalhos e 10 linhas de boilerplate SMTP `Session`/`Transport` do JavaMail.
- **Implementação:** Extraia o bloco SMTP para `MailSender implements MailService` com um único método de domínio `sendMessage(Message)`. `MailForwarder` passa a depender apenas de `MailService`, ocultando `Session` e `Transport` completamente.

```text
interface MailService { void sendMessage(Message msg) throws Exception; }

class MailSender implements MailService {
    private final HostInformation host;
    private final Roster roster;
    public void sendMessage(Message msg) throws Exception {
        Transport t = getSMTPSession().getTransport("smtp");
        t.connect(host.smtpHost, host.smtpUser, host.smtpPassword);
        t.sendMessage(msg, roster.getAddresses());
    }
}
```

- **Resultado:** Regras de negócio em `MailForwarder` rodam em milissegundos contra `FakeMailService` sem jamais tocar um servidor SMTP.

### Como Aplicar

1. Leia o script cheio de APIs e marque cada linha que representa SUA política de negócio vs. encanamento puro da API de terceiros.
2. Avalie tamanho e complexidade da API: API pequena / desacoplamento total -> Skin and Wrap; API complexa com Extract Method seguro -> Extração Baseada em Responsabilidades.
3. Extraia responsabilidades coesas de transporte (Receiver, Sender, Store) atrás de interfaces estreitas de domínio.
4. Mova a lógica central de decisão para classes puras recebendo essas interfaces e cubra-as com testes unitários rápidos.

- **Onde usar:** Handlers serverless em cloud, controllers Express/FastAPI/Spring, scripts CLI de integração e daemons de mensageria/e-mail lotados de chamadas SDK.
- **Quando evitar:** Um script descartável de migração de 20 linhas sem manutenção contínua nem lógica de negócio condicional.
- **Verificação:** As classes centrais de política de negócio compilam e passam em testes unitários sem inicializar nenhum cliente de rede, SMTP, HTTP ou SDK cloud.

### Trade-Offs e Decisões de Engenharia

- **Skin and Wrap the API vs. Extração Baseada em Responsabilidades?** Skin and Wrap dá cobertura máxima (só uma camada trivial 1-para-1 fica fora) e isolamento total do fornecedor, mas gera boilerplate pesado em APIs imensas. Extração Baseada em Responsabilidades gera camadas de domínio mais limpas rapidamente em APIs complexas, embora o adaptador de transporte ainda concentre sequenciamento de API que pode exigir checagem de integração.
- **Manter tipos de mensagem do framework (ex.: `javax.mail.Message`) nas interfaces de domínio vs. mapear para DTOs puros?** Manter um tipo de valor simples do fornecedor temporariamente acelera o primeiro passo de refatoração; mapeie para DTOs puros quando os testes existirem se o lock-in ou construtores `final` atrapalharem.

### Skin and Wrap the API vs. Extração Baseada em Responsabilidades

| Critério | Skin and Wrap the API | Extração Baseada em Responsabilidades |
| --- | --- | --- |
| Tamanho Ideal da API | Superfície de API pequena a média | APIs grandes, intricadas e multi-objeto (ex.: JavaMail, AWS SDK) |
| Vocabulário de Design | Espelha nomes e assinaturas da API do fornecedor | Eleva para conceitos de domínio da aplicação (MailSender, MailForwarder) |
| Ferramental Necessário | Segura mesmo sem ferramentas de refatoração (Preserve Signatures) | Funciona melhor com suporte seguro de Extract Method automatizado |
| Fronteira Não Coberta | Wrappers delegadores ultra-finos de 1 linha | Classes coesas de transporte agrupando sequências de API |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Pular testes em 'código-cola' até um script de API de 50 linhas virar silenciosamente um daemon crítico de 1.500 linhas.
- Armadilha de LLM: Tentar aplicar Skin-and-Wrap em todos os 80 métodos de um SDK gigante em vez de extrair 2 responsabilidades de domínio como `MailSender` e `MailReceiver`.

### Conexões no Quadro Geral

- **fundamentos-arq** (Layered & Hexagonal (Ports and Adapters) Architecture): O `MailForwarder` da Figura 15.1 flanqueado pelas interfaces `MessageProcessor` e `MailService` é um passo incremental clássico rumo à arquitetura Ports and Adapters (Hexagonal).

---

## Cap. 16: Não Entendo o Código Bem o Suficiente para Alterá-lo

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 209–214
- **Foco:** Compreensão e Refatoração de Rascunho
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#understanding-unfamiliar-code

> **Ideia central:** Nunca encare passivamente código legado impenetrável esperando a compreensão surgir; externalize o entendimento ativamente com Notas/Esboços, Marcação de Listagens, Refatoração de Rascunho descartável (que você obrigatoriamente descarta!) e Exclusão de Código Não Utilizado.

### Mapa de Seções

- **16.1 · Notas/Esboços e Marcação de Listagens:** Ler código convoluto sobrecarrega a memória de trabalho humana. Notas/Esboços externalizam o estado mental no papel com bolhas, nomes e setas informais — sem buscar perfeição UML, pois o desenho é um apoio descartável de conversa e memória. Marcação de Listagens imprime métodos/classes longos e anota direto neles: separando responsabilidades visualmente, ligando chaves de abertura e fechamento em blocos extensos, circulando candidatos à extração com contagem de acoplamento e marcando impactos em cascata.
  - Esboços informais no papel estabilizam o estado mental ao explorar grafos de chamada emaranhados.
  - Marcação de Listagens serve para 4 tarefas: separar responsabilidades, mapear chaves/blocos, circular extrações com contagem de acoplamento e rastrear efeitos.
- **16.2 · Refatoração de Rascunho (Scratch Refactoring) e Excluir Código Não Usado:** Refatoração de Rascunho (Scratch Refactoring) é a técnica assinatura de aprendizado de Feathers: faça checkout do código, ignore testes completamente, renomeie variáveis agressivamente, extraia métodos e reestruture até o algoritmo central fazer sentido na sua cabeça — e então DESCARTE TODAS AS ALTERAÇÕES (`git reset --hard` / revert) antes de escrever testes e fazer as mudanças reais com segurança. Atenção a dois riscos: (1) criar uma falsa compreensão por um erro grosseiro no rascunho e (2) apaixonar-se pelo design do rascunho e perder ideias melhores depois. Por fim, Exclua Código Não Usado sem dó — código morto é puro ruído cognitivo e o controle de versão guarda o histórico.
  - Scratch Refactoring = refatoração destemida e descartável apenas para entender o código — NUNCA faça commit dela!
  - Após reverter o rascunho, você retorna com profunda clareza mental para quebrar dependências e escrever testes de caracterização com segurança.
  - Exclua código morto comprovado agressivamente; controle de versão é seu arquivo morto, não blocos comentados ou não chamados em produção.

### Fundamentação Teórica

A compreensão é um processo ativo, físico e estrutural, não leitura passiva. Assim como matemáticos simplificam equações em papel de rascunho para enxergar sua forma, a Refatoração de Rascunho permite dissolver ruído superficial (nomes crípticos, aninhamento de 400 linhas, ramos mortos) para descobrir a verdadeira máquina de estados subjacente — sem risco de regressão porque todo o passe é descartado.

Excluir código morto entrega um dividendo cognitivo imediato e permanente: cada helper sem uso ou ramo inalcançável removido reduz o espaço de busca para todo engenheiro e agente de IA futuro que ler aquele arquivo.

### Princípios e Regras

- **Sempre Descarte a Refatoração de Rascunho Antes do Trabalho Real:** Trate a Refatoração de Rascunho estritamente como um spike de aprendizado em branch descartável e reverta completamente antes de quebrar dependências ou entregar edições. *(Fazer commit de refatorações agressivas sem testes transforma uma ferramenta de aprendizado em sabotagem estilo 'Editar e Rezar'.)*
- **Confie no Controle de Versão e Exclua Código Morto:** Quando análise estática e busca confirmarem que o código não é usado (checando reflection/DI dinâmicos), delete-o em vez de comentá-lo. *(Código morto engana leitores durante o raciocínio de efeitos e infla o tempo de compreensão, enquanto o controle de versão preserva recuperação total.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 16.1 (p. 233) — Esboço Informal de Exploração de Código no Verso de um Bloco

- **O que mostra:** Recriação de um esboço real desenhado à mão (PDF p. 233) por dois programadores navegando código desconhecido: setas Level A e Level B apontando para a bolha `(dispatcher)`, ramificando para `(local)` e `(remote)`, mais uma bolha `(offline)` retornando pelo intervalo C Child — intencionalmente rústico e informal.
- **Insight central:** A precisão não precisa estar no papel — um esboço bagunçado de 90 segundos libera memória de trabalho e alinha dois engenheiros muito mais rápido do que polir UML formal.

```text
  Level A -----------------------+---> (dispatcher)
  Level B -----------------------+     /          \
     ^                                v            v
     | C Child                     (local)      (remote)
     | C Child
     v                           /
     +----------- (offline) <---+
  [Rough disposable sketch: captures mental state while reading!]
```

### Exemplos Práticos e Casos de Uso

#### Protocolo de 20 Minutos de Scratch Refactoring Usando Git

- **Cenário:** Você herda um método `PricingEngine.compute()` de 700 linhas sem documentação, variáveis crípticas (`a`, `t2`, `flg`) e 5 níveis de condicionais aninhadas.
- **Implementação:** Crie uma branch descartável `scratch/learn-pricing`, renomeie variáveis sem medo, extraia blocos em nomes legíveis, anote costuras e invariantes descobertas e então apague a branch completamente antes de iniciar testes de caracterização reais na `main`.

```text
git checkout -b scratch/learn-pricing
# 20 mins: aggressively rename `flg` -> `isWholesaleTier`, extract 6 blocks, map inputs/outputs
# Write down 4 bullets: key branches, hidden global reads, best seam, suspicious edge cases
git checkout - && git branch -D scratch/learn-pricing   # MANDATORY DISCARD!
# Now start clean Legacy Code Change Algorithm with full mental map!
```

- **Resultado:** Em 20 minutos você ganha conhecimento cristalino das costuras e casos de borda exatos com risco zero de enviar erros de refatoração sem testes.

### Como Aplicar

1. Mantenha papel e caneta ao lado do teclado; desenhe bolhas informais de Notas/Esboços enquanto rastreia caminhos desconhecidos.
2. Para métodos extensos, use Marcação de Listagens (impresso ou anotado) para ligar chaves correspondentes e circular blocos coesos.
3. Quando o código continuar opaco, faça um Scratch Refactoring cronometrado de 15–30 minutos em uma branch descartável e anote suas descobertas.
4. Faça revert completo e delete a branch de rascunho imediatamente após registrar as notas.
5. Remova código morto confirmado em um commit dedicado de limpeza após verificação.

- **Onde usar:** Onboarding em módulos legados desconhecidos, desembaraçar procedimentos profundamente aninhados ou preparar um plano antes de tocar arquivos críticos.
- **Quando evitar:** Nunca mantenha ou faça merge de uma branch de Scratch Refactoring em produção — se ficar tentado, force-se a reverter e refazer com segurança sob testes.
- **Verificação:** Confirme que `git status` está limpo após o spike de rascunho E que você consegue explicar entradas, efeitos colaterais e melhores costuras de teste do módulo em 5 tópicos.

### Trade-Offs e Decisões de Engenharia

- **Gastar 25 minutos em Scratch Refactoring descartável vs. partir direto para quebrar dependências?** Jogar fora 25 minutos de edições parece desperdício no início, mas evita horas quebrando dependências erradas ou interpretando mal invariantes ocultas em código opaco.
- **Excluir código não usado agressivamente vs. mantê-lo 'por via das dúvidas'?** Verifique apenas pontos de entrada dinâmicos via reflection/config/RPC antes de apagar; confirmado como morto, deletar reduz permanentemente a carga cognitiva enquanto o Git preserva 100% de recuperação.

### Comparação das Quatro Técnicas de Compreensão de Código Legado

| Técnica | Meio | Melhor Para | Principal Risco / Cuidado |
| --- | --- | --- | --- |
| Notas / Esboços | Papel / quadro com bolhas e setas | Rastrear grafos de chamada e relações entre subsistemas | Polir demais em UML formal em vez de manter agilidade |
| Marcação de Listagens | Listagem impressa / anotada | Métodos longos emaranhados: chaves, acoplamento, efeitos | Visão apenas estática — conferir despacho dinâmico na IDE |
| Scratch Refactoring | Branch descartável no VCS (REVERTIDA) | Dissolver aninhamento/nomes crípticos para ver a lógica real | Tentação de commitar sem testes ou se apegar demais à forma do rascunho |
| Excluir Código Não Usado | Remoção sob controle de versão | Eliminar ramos mortos e ruído dos arquivos ativos | Checar reflection, DI por XML/anotações ou exports dinâmicos antes |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Apaixonar-se por um Scratch Refactoring e enviá-lo direto em um PR sem testes de caracterização.
- Armadilha de LLM: Deixar um agente de IA 'entender refatorando' direto na sua branch de trabalho e deixar reescritas especulativas misturadas com sua correção real.

### Conexões no Quadro Geral

- **pragmatic-programmer** (Tracer Bullets vs. Disposable Prototypes): Scratch Refactoring segue a mesma regra dos Protótipos Pragmáticos: construa para aprender e descarte sem piedade para que código experimental nunca vá para produção.

---

## Cap. 17: Minha Aplicação Não Tem Estrutura

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 215–226
- **Foco:** Arquitetura Compartilhada e Modelos Mentais
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#no-structure-system-story

> **Ideia central:** A arquitetura se degrada sempre que apenas poucas pessoas detêm a visão macro ou a equipe acredita que 'o design acabou'; mantenha a consciência arquitetural viva em todo o time por meio de Contar a História do Sistema, Naked CRC e Escrutínio de Conversas.

### Mapa de Seções

- **17.1 · Contando a História do Sistema:** A arquitetura é importante demais para ficar restrita a arquitetos distantes do código; cada desenvolvedor que toca o sistema precisa compartilhar um mapa mental nítido. Em 'Contar a História do Sistema', colegas explicam toda a arquitetura em poucas frases (ex.: JUnit explicado apenas por `Test` e `TestResult`), simplificando deliberadamente as exceções bagunçadas. Repare na sensação de que a história simples 'parece uma mentira' — listar essas simplificações revela exatamente os atalhos existentes e fornece um norte: ao avaliar futuras mudanças, prefira opções que façam a história simples parecer MENOS mentirosa.
  - Todo engenheiro que toca o código — não apenas 2 ou 3 arquitetos — precisa compartilhar a visão macro arquitetural.
  - Contar a história em 3–5 frases força priorizar conceitos centrais; listar onde a história 'mente' expõe dívida arquitetural.
  - Use a história simples como bússola para decisões diárias de PR.
- **17.2 · Naked CRC e Escrutínio de Conversas:** Naked CRC reduz cartões CRC clássicos a cartões em branco movidos fisicamente sobre uma mesa para encenar cenários — seguindo apenas duas regras: (1) cartões representam instâncias em runtime, não classes, e (2) sobreponha cartões para representar coleções. Movimento e posição espacial tornam colaborações complexas memoráveis sem perder tempo escrevendo nos cartões. Escrutínio de Conversas incentiva equipes a ouvir os substantivos e conceitos que falam naturalmente ao discutir soluções (ex.: falar de uma 'política de bloqueio' enquanto começam a hackear contadores em arrays inline): quando vocabulário da equipe e código divergem, crie a abstração ausente (`LockingPolicy`), pois o design NUNCA 'acabou'.
  - Regras do Naked CRC: (1) cartões em branco = instâncias (não classes); (2) cartões sobrepostos = coleções.
  - Escrutínio de Conversas: ouça substantivos recorrentes nas conversas técnicas (como 'LockingPolicy') e promova-os a abstrações reais no código.
  - Armadilha fatal do legado: acreditar que 'o design acabou' — toda feature acaba espremida nos 'pontos de gambiarra' conhecidos.

### Fundamentação Teórica

A erosão arquitetural é tanto uma falha sociocognitiva quanto técnica. Quando a base cresce além da memória individual e o time vive apagando incêndios, novos engenheiros aprendem apenas os 'pontos de gambiarra' — locais onde remendos anteriores foram enfiados — fazendo cada nova feature piorar o caos.

Contar a História, Naked CRC e Escrutínio de Conversas funcionam porque alinham continuamente o modelo mental compartilhado da equipe às abstrações reais do código, transformando a arquitetura de um slide velho em uma prática viva diária.

### Princípios e Regras

- **O Design Nunca Acaba:** Introduza continuamente abstrações limpas de domínio sempre que conversas da equipe nomearem conceitos ausentes no código. *(Tratar o design como encerrado garante que toda mudança futura degrade classes existentes em pontos de gambiarra procedurais.)*

### Exemplos Práticos e Casos de Uso

#### Aplicando Escrutínio de Conversas para Transformar Contadores de Array em uma Classe LockingPolicy

- **Cenário:** Durante uma correção de deadlock multithread, três engenheiros falam repetidamente em 'nossa política de bloqueio de recursos' enquanto começam a espalhar contadores inteiros de ordem de lock em um coordenador legado de 1.000 linhas.
- **Implementação:** Faça uma pausa e aplique Escrutínio de Conversas: eleve o substantivo falado diretamente para uma classe `LockingPolicy` testada com métodos expressivos (`acquireInOrder`, `releaseAll`) em vez de adicionar contabilidade crua de arrays inline.

```text
// Conversation: "We need a locking policy that enforces canonical lock ordering."
// Instead of inline int[] lockCounts inside LegacyCoordinator:
class LockingPolicy {
    void acquireInCanonicalOrder(List<ResourceId> ids) { /* sorted lock acquisition */ }
    void releaseAll() { /* reverse unlock */ }
}
// Now code vocabulary == team conversation vocabulary!
```

- **Resultado:** A prevenção de deadlock torna-se testável unitariamente em isolamento e imediatamente compreensível para todo engenheiro da equipe.

### Como Aplicar

1. Agende uma sessão de 20 minutos de 'Contar a História do Sistema' com o time: explique a arquitetura central em <=5 frases.
2. Anote cada 'mentira' (simplificação/exceção) necessária para contar a história curta — esse é seu backlog priorizado de simplificação arquitetural.
3. Use Naked CRC (cartões em branco = instâncias, sobrepostos = coleções) ao percorrer interações complexas em runtime.
4. Durante conversas de design e revisões de PR, pratique Escrutínio de Conversas: sinalize conceitos recorrentes na fala que não têm classe/módulo correspondente no código.

- **Onde usar:** Monólitos legados extensos com alto atrito de onboarding, deriva arquitetural ou conhecimento tribal concentrado em poucas pessoas.
- **Quando evitar:** Evite transformar Storytelling ou Naked CRC em cerimônias burocráticas de semanas; mantenha sessões informais, táteis e de 15–30 minutos.
- **Verificação:** Quaisquer dois engenheiros do time conseguem contar independentemente a mesma história de 5 frases do sistema e apontar abstrações correspondentes no código.

### Trade-Offs e Decisões de Engenharia

- **Arquiteto dedicado isolado vs. letramento arquitetural distribuído por toda a equipe?** Um arquiteto desconectado do código diário perde sincronia com a realidade rapidamente. Ter um arquiteto que atua lado a lado com os devs e cultiva histórias compartilhadas do sistema multiplica o discernimento de todo o time.
- **Contar uma história simplificada ('pequena mentira') vs. documentar cada exceção exaustivamente?** Diagramas exaustivos enterram a estrutura essencial sob complexidade acidental. Começar com uma simplificação radical de 5 frases e depois enumerar exceções expõe o que é núcleo vs. o que é dívida acidental histórica.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Adicionar sempre novas funcionalidades nos 'pontos de gambiarra' conhecidos porque ninguém sabe onde as abstrações deveriam ficar.
- Armadilha de LLM: Deixar um agente de IA anexar helpers em `utils.ts` ou `LegacyManager` sem fornecer a história de 5 frases do sistema (ex.: via `AGENTS.md` / `ARCHITECTURE.md`), reforçando a erosão arquitetural.

### Conexões no Quadro Geral

- **fundamentos-arq** (Architectural Communication, ADRs & Team Alignment): Contar a História do Sistema complementa a ênfase de Richards e Ford em ADRs leves e arquitetos mão na massa que permanecem próximos à implementação.

---

## Cap. 18: Meu Código de Teste Está Atrapalhando

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 227–230
- **Foco:** Nomenclatura e Localização Ergonômica de Testes
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#test-code-organization

> **Ideia central:** A organização de testes é um problema de ergonomia: convenções claras de nomenclatura (`*Test`, `Fake*`, `Testing*`) e posicionamento de arquivos com baixo atrito mantêm a navegação entre produção e testes sem esforço para que equipes nunca parem de escrever testes.

### Mapa de Seções

- **18.1 · Convenções de Nomenclatura para Testes, Fakes e Subclasses de Teste:** Conforme os testes unitários crescem em um projeto legado, classes de teste, colaboradores fake e subclasses de teste (criadas via Subclass and Override Method) podem poluir diretórios se não seguirem padrão. Feathers recomenda três convenções consistentes: `<Class>Test` (ficando alfabeticamente logo ao lado da classe de produção), `Fake<Class>` (agrupando todos os fakes) e `Testing<Class>` (agrupando todas as subclasses de teste).
  - Classe de produção + `<Class>Test` ficam lado a lado em ordem alfabética para navegação imediata.
  - Prefixe dublês com `Fake*` e subclasses de teste com `Testing*` para agrupar os andaimes de teste com clareza.
- **18.2 · Localização dos Testes e Tamanho do Deploy vs. Imposto de Navegação:** Colocar arquivos de teste ao lado dos arquivos de produção torna alternar entre código e teste sem esforço. Separe os testes em uma árvore paralela (`src/...` e `test/...` espelhando exatamente os mesmos pacotes, como em Java/Maven) apenas quando o tamanho do artefato de deploy realmente exigir excluir binários de teste — ou mantenha juntos e filtre `*Test`/`Fake*`/`Testing*` no script de build. Nunca separe testes apenas por desconforto estético se isso impuser um imposto diário de navegação que desestimule testar.
  - Ergonomia vence estética: o imposto de navegação reduz diretamente a frequência de escrita de testes.
  - Testes colocalizados (filtrados no build/empacotamento) ou árvores paralelas unificadas pela IDE (`src/` + `test/`) eliminam o atrito de buscar pastas.

### Fundamentação Teórica

Cada pequeno atrito ao alternar entre um arquivo de produção e seu teste se multiplica por centenas de ciclos de TDD por semana. Convenções consistentes de nomes (`*Test`, `Fake*`, `Testing*`) também funcionam como filtros legíveis por máquina para scripts de build, bundlers e ferramentas de cobertura — entregando colocalização sem atrito no desenvolvimento e artefatos limpos no deploy.

Separar diretórios de teste apenas por organização estética sai pela culatra sempre que engenheiros precisam percorrer hierarquias profundas de pastas só para abrir ou adicionar um teste. Trate o layout de testes como decisão ergonômica guiada por velocidade de navegação e restrições reais de deploy, nunca por capricho.

### Princípios e Regras

- **Otimize o Layout dos Testes para Ergonomia de Navegação:** Coloque testes unitários ao lado dos arquivos de produção (ou use árvores de pacotes espelhadas com atalho de salto na IDE) e padronize os nomes `*Test`/`Fake*`/`Testing*`. *(Baixo atrito de navegação sustenta a disciplina de testes; alto atrito de troca de pastas faz equipes abandonarem testes unitários em silêncio.)*

### Exemplos Práticos e Casos de Uso

#### Pacote Contábil Alfabeticamente Ergonômico com Remoção no Build

- **Cenário:** Desenvolvedores reclamam que adicionar testes, fakes e subclasses de teste bagunça o diretório `accounting/` e infla o pacote de produção.
- **Implementação:** Padronize os nomes (`CheckingAccount`, `CheckingAccountTest`, `FakeAccountOwner`, `TestingCheckingAccount`) e configure o script de build para excluir `**/*Test.*`, `**/Fake*.*` e `**/Testing*.*` dos artefatos de produção.

```text
accounting/
  CheckingAccount.ts
  CheckingAccountTest.ts       # Adjacent to production class!
  FakeAccountOwner.ts          # All Fakes grouped together
  FakeTransaction.ts
  SavingsAccount.ts
  SavingsAccountTest.ts
  TestingCheckingAccount.ts    # All Testing subclasses grouped together
  TestingSavingsAccount.ts
# Production build excludes: **/*Test.ts, **/Fake*.ts, **/Testing*.ts
```

- **Resultado:** Zero imposto de navegação ao programar, agrupamento visual cristalino e zero bytes de teste enviados à produção.

### Como Aplicar

1. Adote sufixos/prefixos uniformes no projeto para testes unitários (`*Test`/`*.test.*`), fakes (`Fake*`) e subclasses de teste (`Testing*`).
2. Posicione testes junto aos arquivos de produção ou em árvore espelhada `test/` com atalho único de alternância na IDE.
3. Garanta que o bundler/empacotador remova automaticamente arquivos de teste/fake/testing dos builds de produção.
4. Mantenha testes unitários rápidos separados de testes lentos de integração/E2E (ex.: `*IntegrationTest`) para preservar feedback instantâneo.

- **Onde usar:** Toda base de código em crescimento que está introduzindo testes unitários, fakes e subclasses de teste em diretórios legados.
- **Quando evitar:** Não invente convenções próprias que briguem com o padrão consolidado do seu ecossistema (ex.: Maven `src/test/java` ou Go `*_test.go`) quando a ferramenta padrão já resolve a ergonomia.
- **Verificação:** Verifique se o artefato de produção contém zero classes `*Test`/`Fake*`/`Testing*` e se alternar de qualquer arquivo fonte para seu teste leva um único atalho ou clique adjacente.

### Trade-Offs e Decisões de Engenharia

- **Testes colocalizados (`foo.ts` + `foo.test.ts`) vs. árvores espelhadas `src/` e `test/`?** Colocalização dá proximidade visual imediata e torna óbvia a falta de testes; árvores espelhadas simplificam empacotamento em ecossistemas Java/Maven e isolam dependências de teste — escolha o que minimizar o atrito de navegação na sua IDE.
- **Deixar binários de teste em servidores internos vs. removê-los estritamente no CI?** Sempre remova dublês de teste e subclasses `Testing*` dos artefatos de produção para minimizar superfície de ataque, tamanho do binário e invocação acidental em runtime.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Jogar todos os testes em uma pasta solta `qa-tests/` com nomes sem relação com os módulos de produção, garantindo que desenvolvedores os ignorem.
- Armadilha de LLM: Criar nomes inconsistentes de teste (`test_account.ts`, `AccountSpecs.ts`, `checking.unit.ts`) no mesmo repositório, quebrando filtros glob e scripts de remoção de produção.

### Conexões no Quadro Geral

- **pragmatic-programmer** (Frictionless Automation & Developer Ergonomics): Eliminar o imposto de navegação reforça diretamente a automação pragmática: torne o hábito certo (escrever e rodar testes unitários) o caminho de menor resistência.

---

## Cap. 19: Meu Projeto Não É Orientado a Objetos. Como Fazer Mudanças Seguras?

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 231–244
- **Foco:** Costuras em Código Procedural e C
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#non-oo-legacy-code

> **Ideia central:** Linguagens procedurais como C não têm Object Seams nativas, mas ainda permitem testar com segurança encontrando Pinch Points, explorando Link Seams, Preprocessing Seams (`#ifdef TESTING` + includes `.tst` separados) e Ponteiros de Função — ou envolvendo funções globais incrementalmente em objetos ao migrar C para C++.

### Mapa de Seções

- **19.1 · Casos Fáceis vs. Difíceis em Código Procedural: Link Seams e Preprocessing Seams:** Funções C puras operando sobre structs recebidos (como `set_writetime(struct buffer_head *buf, int flag)` do kernel Linux) são fáceis de testar diretamente. Casos difíceis — como `scan_packets()` chamando uma rotina externa `ksr_notify()` — exigem costuras não-OO: (1) Link Seams (linkando testes contra um arquivo objeto stub definindo `ksr_notify`) ou (2) Preprocessing Seams (`#include "scannertestdefs.h"` redefinindo `ksr_notify` sob `#ifdef TESTING` e `#include "testscanner.tst"` no fim para manter testes fora do `.c` de produção com limpeza).
  - Comece em um Pinch Point em sistemas procedurais para cobrir áreas maiores com menos incisões não-OO.
  - Use Link Seams (bibliotecas `.o` stub) ou Preprocessing Seams (`#ifdef TESTING` via headers/arquivos de teste dedicados) para interceptar chamadas externas em C.
  - Separar `#include "testscanner.tst"` mantém arquivos `.c` de produção legíveis enquanto permite aos testes acessar funções `static` de escopo de arquivo.
- **19.2 · Adicionando Novo Comportamento em C e Costuras de Ponteiro de Função:** Ao adicionar novo comportamento em código C procedural, aplique design estilo Sprout: escreva funções novas limpas e autocontidas recebendo structs de dados puros e callbacks/ponteiros de função em vez de chamadas fixas de I/O. Replace Function with Function Pointer cria uma costura trocável em runtime dentro de structs ou globais em C (`void (*notify)(int, struct rnode_packet*)`) para que testes injetem handlers fake sem recompilar macros nem trocar arquivos do linker.
  - Escreva novo comportamento em C em funções desacopladas recebendo structs de dados e ponteiros de função.
  - Ponteiros de função fornecem costuras explícitas em runtime em C puro — análogas a interfaces de método único em OO.
- **19.3 · Aproveitando a Orientação a Objetos ('É Tudo Orientado a Objetos'):** Feathers traz um insight revelador: todo programa procedural em C JÁ é orientado a objetos — apenas tem tragicamente UM único objeto gigante (`class program`). Quando uma linguagem procedural possui sucessora OO (como compilar C em C++), você pode aplicar mecanicamente Encapsulate Global References (envolvendo `extern "C" ksr_notify` em `ResultNotifier` com `virtual void ksr_notify(...)`, declarando `globalResultNotifier`, deixando erros do compilador guiarem os pontos de chamada e depois injetando `ResultNotifier&` em uma classe `Scanner`). Diferente de Link/Preprocessing seams, Object Seams melhoram ativamente o design de longo prazo.
  - Um programa procedural com 100 funções globais é estruturalmente idêntico a uma única classe deus `program`.
  - Quando a migração C -> C++ está disponível, Encapsulate Global References transforma funções C em Object Seams explícitas guiadas pelo compilador.
  - Costuras de Link e Pré-processamento colocam C sob testes, mas apenas modularização/Object seams melhoram o design ao longo do tempo.

### Fundamentação Teórica

Sistemas legados procedurais (C, COBOL, firmware embarcado, scripts legados) sofrem agudamente com o Dilema do Código Legado porque chamadas diretas vinculam símbolos estaticamente em tempo de compilação/linkagem. Em vez de se render ao Editar e Rezar, Feathers organiza três válvulas práticas de escape: Preprocessing Seams para interceptação cirúrgica sem mudar arquitetura, Link Seams para substituição de bibliotecas inteiras e Ponteiros de Função (ou envolvimento incremental em objetos C++) para evoluir costuras modulares duradouras.

A observação de Feathers de que 'todo programa procedural já é orientado a objetos — apenas com um único objeto gigante' transforma a modernização C-para-C++ de um salto assustador em refatoração puramente mecânica: agrupar funções e globais relacionadas com `Encapsulate Global References` cria Object Seams reais que melhoram testabilidade e modularidade de longo prazo.

### Princípios e Regras

- **Use Costuras de Link/Macro para Estabilizar Código Procedural e Evolua para Costuras Explícitas em Runtime:** Comece com Costuras de Link ou Pré-processamento em um Pinch Point procedural para estabelecer testes rápido; introduza Ponteiros de Função ou Objetos Encapsulados ao adicionar novo comportamento. *(Costuras de build desbloqueiam testes imediatos sem edições arriscadas, enquanto ponteiros de função e objetos melhoram a modularidade permanentemente.)*

### Exemplos Práticos e Casos de Uso

#### Testando `scan_packets()` em C via Header de Macro Separado + Evolução para Ponteiro de Função

- **Cenário:** Um scanner de pacotes legado em C `scan_packets()` chama diretamente a rotina externa de alerta `ksr_notify(scan_result, current)` dentro de um loop.
- **Implementação:** Passo 1 (Costura Rápida): adicione `#include "scannertestdefs.h"` (que sob `-DTESTING` redireciona `ksr_notify` para um stub gravador) para rodar testes já. Passo 2 (Costura Limpa em Runtime): introduza um ponteiro de função `ksr_notify_fn` apontando por padrão para `ksr_notify` para os testes trocarem em runtime.

```text
/* Step 1: scannertestdefs.h (Preprocessing Seam) */
#ifdef TESTING
static int notify_count = 0;
#define ksr_notify(code, pkt) (notify_count++)
#endif

/* Step 2: Explicit Function Pointer Seam (no recompilation needed!) */
typedef void (*notify_fn_t)(int, struct rnode_packet *);
notify_fn_t ksr_notify_fn = ksr_notify; /* default prod binding */
/* In test: ksr_notify_fn = fake_notify; scan_packets(&pkt, DUP_SCAN); */
```

- **Resultado:** A lógica legada de varredura de pacotes em C ganha testes unitários rápidos na máquina host sem hardware ou bibliotecas externas, depois elimina progressivamente a complexidade de macros.

### Como Aplicar

1. Verifique se a função C/procedural alvo já opera puramente sobre structs recebidos (se sim, teste diretamente!).
2. Para funções chamando rotinas externas de I/O/bibliotecas, localize um Pinch Point e aplique Link Seam (`.o` stub no Makefile de teste) ou Preprocessing Seam (header `#ifdef TESTING`).
3. Mantenha o código de teste fora dos `.c` de produção usando includes dedicados `.h`/`.tst` ou unidades de compilação separadas.
4. Escreva nova lógica procedural em funções puras recebendo structs de dados e callbacks de ponteiro de função.
5. Se estiver migrando C para C++, use `extern "C"` + Encapsulate Global References para introduzir Object Seams limpas incrementalmente.

- **Onde usar:** Firmware embarcado em C, utilitários de SO/kernel, manutenção COBOL/FORTRAN e bases procedurais sem classes.
- **Quando evitar:** Não use costuras de macro `#define` em C++ ou linguagens OO onde Object Seams virtuais ou injeção de dependência já funcionam limpamente.
- **Verificação:** O binário de testes unitários procedurais compila e roda na máquina do desenvolvedor em <2 segundos sem hardware ou efeitos colaterais reais no SO.

### Trade-Offs e Decisões de Engenharia

- **Link Seam vs. Preprocessing Seam vs. Ponteiro de Função em C?** Link Seams tocam zero linhas de produção, mas valem globalmente por executável de teste e exigem configuração no Makefile. Preprocessing Seams sobrescrevem até macros/chamadas inline, mas arriscam bugs de pré-processador. Ponteiros de Função exigem pequenas edições, porém tornam a troca por teste em runtime explícita e limpa.
- **Manter a base em C puro vs. compilar incrementalmente em C++ para ganhar Object Seams?** Restrições de hardware/ABI às vezes exigem C puro (onde ponteiros de função e vtables em structs bastam). Onde compilar em C++ é viável, envolver globais em classes leves destrava modularização e costuras de teste muito superiores.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Poluir arquivos `.c` de produção com executores e asserções inline dentro de `#ifdef TESTING` em vez de isolá-los em arquivos separados.
- Armadilha de LLM: Reescrever structs/funções idiomáticas em C para hierarquias pesadas de herança em C++ de uma vez em vez de usar wrappers `extern "C"` mínimos e ponteiros de função.

### Conexões no Quadro Geral

- **pragmatic-programmer** (Decoupling & Event/Callback Driven Design): Ponteiros de função em C alcançam exatamente a mesma inversão de controle e desacoplamento que interfaces e closures fornecem em linguagens de mais alto nível.

---

## Cap. 20: Esta Classe Está Grande Demais e Não Quero Que Cresça Mais

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 245–268
- **Foco:** SRP, Esboços de Features e ISP
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#big-class-responsibilities

> **Ideia central:** Impeça classes gigantes de crescerem ainda mais via Sprout Class/Method, descubra responsabilidades ocultas usando seis heurísticas concretas — especialmente Esboços de Features e Segregação de Interface (ISP) — e extraia classes conservadoramente sem cair em armadilhas de herança/shadowing.

### Mapa de Seções

- **20.1 · Por Que Classes Grandes Machucam e o Princípio da Responsabilidade Única (SRP):** Classes grandes impõem três custos cumulativos: confusão cognitiva (50–60 métodos e dezenas de variáveis de instância mascaram impactos), conflito de tarefas (múltiplos desenvolvedores colidindo no mesmo arquivo na mesma sprint) e dor nos testes (encapsulamento excessivo faz a lógica interna apodrecer). A primeira defesa é Sprout Class/Sprout Method para estancar o sangramento; a cura real é aplicar o Princípio da Responsabilidade Única (SRP, uma finalidade e uma razão para mudar), distinguindo violações de SRP no nível de interface e no nível de implementação.
  - Classes grandes causam confusão, conflitos de merge e apodrecimento interno intestável.
  - Sprout Class impede classes gigantes de crescerem hoje enquanto prepara a extração para amanhã.
  - Corrija o SRP de implementação primeiro (delegando da classe grande como fachada) e depois ataque o SRP de interface via Segregação de Interface (ISP).
- **20.2 · Seis Heurísticas para Enxergar Responsabilidades e Esboços de Features:** Feathers fornece seis heurísticas práticas para descobrir responsabilidades já escondidas em uma classe grande: (#1) Agrupar Métodos por nomes/prefixos semelhantes (ótimo em cartazes de equipe), (#2) Observar Métodos Ocultos (private/protected) — muitos helpers privados sinalizam outra classe tentando sair, (#3) Procurar Decisões Que Podem Mudar (escolhas fixas de banco/UI/protocolo), (#4) Buscar Relações Internas via Esboços de Features (desenhe variáveis e métodos como círculos com setas DO chamador PARA o campo/método usado — o inverso dos Esboços de Efeito — revelando clusters naturais como `FeeCalculator` dentro de `Reservation`), (#5) Definir a Responsabilidade Primária em uma frase (separando delegação fachada de interfaces ISP específicas por cliente em `ScheduledJob`) e (#6) Quando Tudo Mais Falhar, Faça Scratch Refactoring.
  - Esboços de Features desenham setas de método -> variável/método usado (inverso dos Esboços de Efeito), revelando visualmente clusters coesos ligados por pinch points estreitos.
  - Princípio da Segregação de Interface (ISP): divida a superfície pública de uma classe gigante em interfaces específicas por cliente (ex.: `JobController` em `ScheduledJob`) para clientes não dependerem de métodos que não usam.
  - As seis heurísticas transformam 'onde divido esta classe deus?' de palpite em exercício repetível de equipe.
- **20.3 · Extração Segura de Classe Sem Testes e Evitando Ambição Excessiva Depois:** Extrair uma classe sem testes carrega dois perigos mortais de herança: mover um método que sobrescreve outro redireciona chamadores silenciosamente para a superclasse, e mover uma variável que faz shadowing expõe silenciosamente um campo homônimo da superclasse (portanto NUNCA confie cegamente em Lean on the Compiler para campos com shadowing — faça busca textual na classe e subclasses!). Feathers dá um protocolo conservador de 7 passos usando um prefixo temporário `MOVING` nos métodos extraídos para evitar colisões de nome antes de movê-los. Por fim, Depois de Extract Class, evite ambição excessiva: guie a estrutura incrementalmente em direção melhor.
  - Cuidado com shadowing de variáveis e sobrescrita de métodos ao extrair classes sem testes — busque em superclasses/subclasses explicitamente.
  - Use prefixo temporário `MOVING` e programação em par ao extrair de classes complexas sem testes.
  - Não deixe um rascunho de Scratch Refactoring seduzir você para uma reescrita ambiciosa demais; avance passo a passo.

### Fundamentação Teórica

O contraste entre Esboços de Efeito (Capítulo 11) e Esboços de Features (Capítulo 20) é valiosíssimo: Esboços de Efeito rastreiam impacto para frente (variável -> método afetado) para escolher pontos de teste, enquanto Esboços de Features rastreiam uso para trás (método -> campo/método usado) para revelar subclasses internas coesas esperando extração.

Separar SRP de implementação de SRP de interface dá às equipes um caminho em dois estágios para classes gigantes como `ScheduledJob`: primeiro delegue internamente para colaboradores extraídos (`JobPool`, `ScheduledJobView`, `ResourceAcquisition`, `JobController`) sem quebrar nenhum cliente; segundo, introduza interfaces ISP específicas por cliente (`<<interface>> JobController`) e migre chamadores gradualmente.

### Princípios e Regras

- **Decomponha Classes Deus em Dois Estágios: Delegação Interna Primeiro, Interfaces ISP Depois:** Primeiro mantenha a classe grande como fachada delegando a novas classes coesas extraídas; somente depois segregue sua interface pública com interfaces ISP específicas por cliente quando os chamadores estiverem testados. *(Preserva a estabilidade dos chamadores durante a extração enquanto reduz imediatamente a complexidade interna e libera testes unitários isolados.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figures 20.6–20.10 (p. 278) — Esboço de Features de Reservation Revelando a Extração de FeeCalculator

- **O que mostra:** Sequência visual de cinco figuras (PDF pp. 278–282): Fig 20.6 desenha cada campo (`duration`, `dailyRate`, `date`, `customer`, `fees`) e método (`extend`, `extendForWeek`, `getPrincipalFee`, `getTotalFee`, `getAdditionalFees`, `addFee`) com setas de uso. Figs 20.7 e 20.9 circulam dois clusters limpos conectados por uma única seta cruzada (`getTotalFee -> getPrincipalFee`). Fig 20.10 extrai `FeeCalculator` (+addFee, +getTotalFee, -getAdditionalFee) enquanto `Reservation` mantém os campos de agenda e passa `baseFee`.
- **Insight central:** Desenhar um Esboço de Features de 5 minutos revela que inverter qual cluster extrair (`FeeCalculator` em vez de tentar renomear `Reservation`) transforma uma classe emaranhada em uma delegação unidirecional limpa.

```text
FEATURE SKETCH (Figs 20.6 & 20.9 — arrows mean 'uses'):
  +---------------------------------------+       +----------------------------+
  | Cluster A: Reservation Core           |       | Cluster B: FeeCalculator   |
  |  extend -> duration                   |       |  addFee -> fees            |
  |  extendForWeek -> date,dailyRate,cust |       |  getAdditionalFees -> fees |
  |  getPrincipalFee -> dur,rate,cust     |<------|  getTotalFee -> addFees    |
  +---------------------------------------+  1    +----------------------------+
                                          crossing!
RESULT (Fig 20.10): [Reservation] --passes baseFee--> [FeeCalculator]
```

#### Figures 20.12–20.14 (p. 285) — Quebrando ScheduledJob via Delegação Interna e Segregação de Interface (ISP)

- **O que mostra:** Três diagramas UML (PDF pp. 285–287): Fig 20.12 mostra `ScheduledJob` inchada delegando internamente para `JobPool`, `ScheduledJobView`, `ResourceAcquisition` e `JobController` (corrigindo SRP de implementação). Fig 20.13 introduz `<<interface>> JobController` específica por cliente (`run`, `pause`, `resume`, `isRunning`) implementada por `ScheduledJob` (ISP). Fig 20.14 move o controle para `StandardJobController implements JobController`, removendo esses métodos de `ScheduledJob`.
- **Insight central:** Combinar delegação interna de fachada com interfaces ISP permite encolher a API pública de uma classe deus incrementalmente sem quebrar clientes não relacionados.

```text
Stage 1 (Fig 20.12): [ScheduledJob (Facade)] ---> [JobPool], [ScheduledJobView], [ResourceAcquisition], [JobController]
Stage 2 (Fig 20.13): <<interface>> JobController <---implements--- [ScheduledJob]
Stage 3 (Fig 20.14): <<interface>> JobController <---implements--- [StandardJobController] ---> [ScheduledJob (slimmer!)]
```

### Exemplos Práticos e Casos de Uso

#### Extraindo FeeCalculator de Reservation Após Esboço de Features

- **Cenário:** `Reservation` gerencia tanto regras de duração/extensão da locação quanto acúmulo de taxas adicionais e cálculo total.
- **Implementação:** Mantenha `getPrincipalFee()` em `Reservation` (pois depende de `duration`, `dailyRate` e `customer`), extraia `fees`, `addFee()`, `getAdditionalFees()` e `getTotalFee(baseFee)` para `FeeCalculator` e delegue a partir de `Reservation`.

```text
class FeeCalculator {
    private final List<FeeRider> fees = new ArrayList<>();
    void addFee(FeeRider rider) { fees.add(rider); }
    int getTotalFee(int baseFee) { return baseFee + getAdditionalFees(); }
    private int getAdditionalFees() { return fees.stream().mapToInt(FeeRider::getAmount).sum(); }
}
class Reservation {
    private final FeeCalculator calculator = new FeeCalculator();
    public void addFee(FeeRider fee) { calculator.addFee(fee); }
    public int getTotalFee() { return calculator.getTotalFee(getPrincipalFee()); }
}
```

- **Resultado:** `FeeCalculator` torna-se imediatamente testável unitariamente em isolamento sem construir `Customer` ou `RentalCalendar`, e `Reservation` encolhe limpamente.

### Como Aplicar

1. Estanque o crescimento imediatamente: adicione novas features a classes inchadas via Sprout Class ou Wrap Class.
2. Faça Agrupamento de Métodos e desenhe um Esboço de Features de 10 minutos (círculos = campos/métodos, setas = usa) para identificar clusters naturais.
3. Circule o cluster com menos linhas cruzadas e dê a ele um nome nítido de responsabilidade única.
4. Verifique superclasses/subclasses manualmente quanto a campos com shadowing ou métodos sobrescritos antes de mover sem testes.
5. Extraia a classe por trás de delegação interna primeiro (corrigindo SRP de implementação), depois segregue interfaces de clientes (ISP) conforme a cobertura crescer.

- **Onde usar:** Classes deus (500–5.000+ linhas, 30+ métodos, 15+ campos) sofrendo conflitos frequentes de merge e baixa testabilidade.
- **Quando evitar:** Não divida módulos profundos e coesos (como alerta John Ousterhout) apenas por passarem de um limite arbitrário de linhas se todos os métodos compartilham genuinamente a mesma responsabilidade e os mesmos dados.
- **Verificação:** Você consegue descrever a responsabilidade de cada classe extraída em uma frase clara sem 'e', e seus testes unitários instanciam sem depender da classe deus original.

### Trade-Offs e Decisões de Engenharia

- **Manter a classe deus como fachada delegando internamente vs. reescrever todos os chamadores para chamar as classes extraídas diretamente?** Delegação interna tem raio de impacto quase zero nos chamadores e limpa imediatamente o SRP de implementação; atualizar todos os chamadores exige testes em cada cliente e funciona melhor gradualmente via interfaces ISP.
- **Extract Class automatizado da IDE vs. extração manual com prefixo `MOVING`?** Use ferramental confiável da IDE quando disponível (ainda verificando herança/shadowing); use o protocolo manual com prefixo `MOVING` + revisão em par quando não houver ferramenta confiável.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Extrair classes sem verificar shadowing de campos na superclasse ou sobrescritas virtuais, mudando o despacho em runtime silenciosamente.
- Armadilha de LLM: Dividir uma classe deus de 1.000 linhas em 12 microclasses rasas em um único PR sem testes, criando referências circulares e quebrando invariantes sutis de estado.

### Conexões no Quadro Geral

- **philosophy-design** (Class Decomposition vs. Shallow-Class Proliferation): Esboços de Features equilibram a extração SRP de Feathers com o alerta de Ousterhout contra classes rasas: circule clusters coesos com o mínimo de setas cruzadas para que as classes extraídas permaneçam profundas.

---

## Cap. 21: Estou Alterando o Mesmo Código em Todo Lugar

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 269–288
- **Foco:** Design Emergente via Remoção de Duplicação
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#removing-code-duplication

> **Ideia central:** Remover zelosamente pequenos focos de duplicação passo a passo — uniformizando diferenças sutis antes de extrair e subir comportamento compartilhado — faz abstrações ortogonais e alinhadas ao Princípio Aberto/Fechado emergirem naturalmente sem grandes reescritas.

### Mapa de Seções

- **21.1 · Abreviando e Unificando Código Semelhante Passo a Passo (Hierarquia Command):** Usando o clássico exemplo Java de rede de Brian Button (`AddEmployeeCmd` e `LogonCommand` duplicando cabeçalho binário, cálculo de tamanho, serialização de campos terminados em zero e rodapé), Feathers demonstra a remoção mecânica de duplicação sob testes unitários: introduza uma superclasse comum `Command`, suba constantes compartilhadas (`header`, `footer`, `SIZE_LENGTH`, `CMD_BYTE_LENGTH`), extraia `writeField()`, unifique nomes ligeiramente diferentes (lista `fields`) e aplique Template Method (`write()` chamando `writeBody()`, `getSize()` chamando `getBodySize()` e `getCommandChar()` abstrato).
  - Remova duplicação incrementalmente em passos pequenos e testados — sem exigir grande rearquitetura.
  - Quando dois blocos são quase idênticos, primeiro transforme-os para ficarem idênticos (unifique nomes e estruturas), depois extraia e suba.
  - Lembre a regra de Hierarquia Normalizada: torne ganchos variantes (`getCommandChar()`) abstratos na superclasse.
- **21.2 · Ortogonalidade ('Botões Únicos') e o Princípio Aberto/Fechado:** O retorno surpreendente de remover duplicação zelosamente é o design emergente: conceitos que nunca existiram explicitamente no código original ('field', 'body', 'header', 'footer') cristalizam-se em métodos de propósito único — dando ao sistema Ortogonalidade (um único 'botão' por comportamento: mudar o terminador de campo de `0x00` para `0x01` toca exatamente uma linha em `writeField()`). Naturalmente, o design refatorado passa a atender o Princípio Aberto/Fechado de Bertrand Meyer: aberto para extensão (novos comandos estendem `Command` e preenchem `fields`) e fechado para modificação.
  - Ortogonalidade = um único 'botão' para girar a cada mudança comportamental independente.
  - Eliminar duplicação mecanicamente faz abstrações limpas e extensibilidade Aberto/Fechado emergirem organicamente.

### Fundamentação Teórica

A duplicação raramente é um copiar-colar 100% caractere por caractere; geralmente é similaridade estrutural mascarada por nomes de variáveis ou ordens ligeiramente diferentes (`name`/`address`/`city` vs. `userName`/`passwd`). Ao tornar iterativamente código quase idêntico em estritamente idêntico — parametrizando diferenças ou movendo campos para uma coleção uniforme — você libera extrações limpas sem design especulativo antecipado.

Note que Feathers tem o cuidado de NÃO confundir semelhança visual acidental com duplicação conceitual verdadeira: suba mecânicas de protocolo genuinamente compartilhadas (`writeField`, `getSize`, `write`) enquanto mantém variações reais parametrizadas.

### Princípios e Regras

- **Torne Código Quase Idêntico em Idêntico Antes de Extrair:** Normalize nomes de variáveis, estruturas de dados e ordem de instruções entre blocos duplicados primeiro; depois extraia o helper compartilhado ou suba o método template sob testes. *(Passos pequenos e mecânicos de unificação preservam o comportamento continuamente e revelam abstrações reais de domínio como `fields` e `writeBody()`.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 21.5 (p. 306) — Hierarquia Command Após Subir Duplicação (Template Method)

- **O que mostra:** Diagrama UML (PDF p. 306) mostrando a superclasse normalizada `Command` dona de `-header`, `-footer`, `-SIZE_LENGTH`, `-CMD_BYTE_LENGTH`, `-fields: List`, `#getCommandChar(): byte[]` abstrato e métodos compartilhados `-writeField()`, `-writeBody()`, `-getFieldSize()`, `-getBodySize()`, `-getSize()`, `+write(OutputStream)`, com subclasses ultra-enxutas `AddEmployeeCmd` e `LoginCommand` apenas preenchendo `fields` e retornando seu byte de comando.
- **Insight central:** A remoção puramente mecânica de duplicação destilou duas classes de rede copiadas em uma hierarquia clássica Template Method Aberta/Fechada onde adicionar um terceiro comando leva 6 linhas.

```text
                +-----------------------------------+
                |         {abstract} Command        |
                | - header, footer, fields : List   |
                | # getCommandChar() {abstract}     |
                | + write(OutputStream) [Template]  |
                | - writeField(), writeBody()       |
                | - getSize(), getBodySize()        |
                +-----------------------------------+
                                  ^
                   +--------------+--------------+
        +------------------+            +----------------+
        |  AddEmployeeCmd  |            |  LoginCommand  |
        | #getCommandChar()|            | #getCommandChar|
        +------------------+            +----------------+
```

### Exemplos Práticos e Casos de Uso

#### Eliminando Duplicação de Protocolo de Rede em Botões Ortogonais Únicos

- **Cenário:** Cada classe de comando repete `outputStream.write(field.getBytes()); outputStream.write(0x00);` para cada campo e recalcula o tamanho do pacote manualmente.
- **Implementação:** Armazene os campos em `List<String> fields` na base `Command`, extraia `writeField()` e `writeBody()` e suba `write()` e `getSize()`. Mudar o terminador ou adicionar novo comando agora toca um único lugar.

```text
abstract class Command {
    protected final List<String> fields = new ArrayList<>();
    protected abstract byte[] getCommandChar();
    public void write(OutputStream out) throws Exception {
        writeHeader(out); writeBody(out); writeFooter(out);
    }
    protected void writeField(OutputStream out, String f) throws Exception {
        out.write(f.getBytes()); out.write(0x00); // Single orthogonal knob!
    }
    protected void writeBody(OutputStream out) throws Exception {
        for (String f : fields) writeField(out, f);
    }
}
```

- **Resultado:** Novos comandos de protocolo caem de ~50 linhas propensas a erro para ~8 linhas, e mudanças de enquadramento exigem editar exatamente um método.

### Como Aplicar

1. Garanta que testes de caracterização ou unitários cubram ambas as áreas duplicadas antes de refatorar.
2. Alinhe primeiro pequenas diferenças estruturais (extraia helpers como `writeField()`, unifique nomes locais/coleções).
3. Suba constantes e métodos idênticos para um colaborador compartilhado, utilitário ou classe base abstrata normalizada.
4. Mantenha partes genuinamente variantes parametrizadas via ganchos abstratos ou objetos de estratégia.
5. Rode novamente os testes unitários após cada pequeno passo de extração.

- **Onde usar:** Handlers copiados e colados, serializadores de protocolo, controllers CRUD ou pipelines repetidos de validação onde cada correção exige editar 5–10 arquivos.
- **Quando evitar:** Não funda dois blocos que apenas parecem sintaticamente similares hoje se representam políticas de domínio diferentes destinadas a evoluir independentemente (duplicação acidental).
- **Verificação:** Verifique se modificar uma regra conceitual (ex.: byte terminador de campo) exige alterar exatamente uma linha em toda a base.

### Trade-Offs e Decisões de Engenharia

- **Subir duplicação via Herança (Template Method) vs. Composição (colaborador Serializer/Formatter compartilhado)?** Template Method é super rápido e mecânico quando as classes já compartilham uma taxonomia única clara (`Command`). Composição é melhor quando as classes já herdam de bases diferentes ou precisam de múltiplos formatos independentes.
- **Desduplicar imediatamente na segunda ocorrência vs. esperar a Regra de Três?** Para duplicação mecânica clara de protocolo (mesmo formato binário), desduplicar na ocorrência #2 já compensa. Para regras de negócio em evolução cuja abstração comum ainda é incerta, esperar pela #3 evita abstrações prematuras erradas.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Desduplicar regras de domínio sem relação em um 'GodHelper' inchado com 6 flags booleanas só porque o código parecia visualmente similar.
- Armadilha de LLM: Copiar e colar uma classe de comando/handler de 60 linhas para adicionar uma feature em vez de subir o método template compartilhado, multiplicando os botões de manutenção.

### Conexões no Quadro Geral

- **pragmatic-programmer** (DRY (Don't Repeat Yourself) & Orthogonality): O Capítulo 21 é uma demonstração prática de refatoração dos princípios DRY e Ortogonalidade de Thomas e Hunt — mostrando como a desduplicação mecânica gera botões de propósito único.

---

## Cap. 22: Preciso Alterar um Método Monstro e Não Consigo Escrever Testes para Ele

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 289–308
- **Foco:** Domando Métodos Monstros
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#monster-methods

> **Ideia central:** Classifique métodos monstros em Bulleted (blocos sequenciais) ou Snarled (aninhamento profundo que dá vertigem) e desmonte-os incrementalmente sem quebrar lógica via extração automatizada — ou manualmente com Variáveis de Sensoriamento, Extrair o Que Você Sabe (baixa contagem de acoplamento), Gleaning Dependencies, Break Out Method Object e alternando Skeletonize vs. Find Sequences.

### Mapa de Seções

- **22.1 · Variedades de Monstros: Métodos Bulleted vs. Snarled:** Métodos monstros (centenas ou milhares de linhas) geralmente mesclam duas formas: (1) Métodos Bulleted — sequências planas de blocos distintos com pouca indentação que lembram uma lista com marcadores (enganosamente complicados apenas porque variáveis temporárias atravessam blocos), e (2) Métodos Snarled — dominados por condicionais e loops profundamente aninhados onde tentar alinhar chaves provoca vertigem visual literal. Com ferramenta confiável de Extract Method automatizado, foque primeiro em separar a lógica de dependências intestáveis (ex.: extrair lógica pura de `CommoditySelectionPanel` longe de widgets Swing) antes de se preocupar com nomes bonitos.
  - Métodos Bulleted = seções sequenciais com variáveis locais compartilhadas; favorecem Encontrar Sequências.
  - Métodos Snarled = aninhamento profundo vertiginoso; favorecem Esqueletizar Métodos.
  - Com Extract Method automatizado seguro, separe lógica de dependências de UI/banco de forma grosseira primeiro e refine sob testes.
- **22.2 · O Desafio da Refatoração Manual: Quatro Técnicas de Sobrevivência:** Sem ferramenta automatizada de Extract Method, a extração manual arrisca três bugs silenciosos: esquecer de passar uma variável (ou sombrear campo de instância), sobrescrever um método da superclasse ou errar tipos de parâmetro/retorno. Feathers apresenta quatro táticas manuais: (1) Introduce Sensing Variable — adicionar temporariamente um campo (ex.: `boolean nodeAdded`) para provar que ramos específicos rodam durante a refatoração e depois removê-lo; (2) Extract What You Know — começar por blocos minúsculos de 2–5 linhas com a menor Contagem de Acoplamento (menos variáveis entrando/saindo); (3) Gleaning Dependencies — preservar/cobrir lógica secundária central extraindo-a enquanto deixa o emaranhado ao redor; e (4) Break Out Method Object — mover o método monstro inteiro para sua própria classe para que locais virem campos de instância testáveis permanentemente.
  - Contagem de Acoplamento = número de variáveis locais entrando + saindo de um bloco candidato; extraia blocos com contagem 0 ou 1 primeiro!
  - Introduce Sensing Variable é andaime temporário removido após a extração; Break Out Method Object produz estado testável permanente.
  - Sempre cheque nomes de métodos da superclasse antes de nomear qualquer método extraído manualmente.
- **22.3 · Estratégia de Extração: Esqueletizar vs. Encontrar Sequências, Pequenas Partes e Refazer:** Ao extrair condicionais, há uma escolha estratégica: Esqueletizar Métodos (extrair condição e corpo separadamente: `if (orderNeedsRecalculation(order)) recalculateOrder(...)` — expondo o esqueleto de controle para reestruturar depois) vs. Encontrar Sequências (extrair condição E corpo juntos em `recalculateOrder(...)` — expondo uma narrativa linear limpa). Siga três regras de ouro: (1) Extraia para a Classe Atual Primeiro (mesmo com nomes provisórios como `recalculateOrder` antes de mover para `Order`), (2) Extraia Pequenas Partes primeiro para que a estrutura oculta emerja gradualmente e (3) Esteja Pronto para Refazer Extrações — extrações iniciais compram visão que revela cortes melhores depois.
  - Esqueletizar revela estrutura de ramificação (melhor para Snarled); Encontrar Sequências revela estágios lineares (melhor para Bulleted).
  - Extraia primeiro para a classe atual — mesmo com nomes desajeitados — para manter o desfazer trivial antes de mover entre classes.
  - Comece com pedaços minúsculos seguros e não hesite em reincorporar e reextrair quando a clareza surgir.

### Fundamentação Teórica

Tentar fatiar um método monstro de 1.000 linhas em cinco métodos 'ideais' de 200 linhas de uma só vez quase sempre introduz bugs sutis porque mutações ocultas de variáveis e retornos antecipados se escondem no aninhamento profundo. Extrair blocos minúsculos de 3–10 linhas com Contagem de Acoplamento 0 ou 1 reduz gradualmente o ruído cognitivo até o esqueleto ou sequência principal ficar inconfundível.

Contar acoplamento (entradas + saídas) em listagens ou na IDE transforma intimidação em aritmética: cada bolso de acoplamento 0 ou 1 extraído reduz a profundidade de aninhamento e cria uma costura imediatamente testável.

### Princípios e Regras

- **Extraia Primeiro Blocos Pequenos de Menor Acoplamento na Classe Atual:** Ataque métodos monstros extraindo primeiro blocos pequenos com Contagem de Acoplamento 0–1 na classe atual, aceitando nomes temporários até a estrutura completa clarear. *(Microextrações de baixo acoplamento minimizam erros manuais de parâmetros/retorno e tornam trivial desfazer cortes ruins.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figures 22.1, 22.2 & 22.3 (p. 314) — Silhuetas Visuais de Métodos Monstros: Bulleted vs. Snarled Simples vs. Muito Snarled

- **O que mostra:** Três figuras de silhuetas de código de métodos de `Reservation` (PDF pp. 314–316): Fig 22.1 mostra um método Bulleted (`extend()`) empilhado em blocos verticais limpos (`switch`, `if`, busca DB, `if/else`) com baixa indentação; Fig 22.2 mostra um Snarled Simples (construtor `Reservation`) envolvido em um grande `if` + `switch`; Fig 22.3 mostra um Muito Snarled mergulhando 8 níveis de indentação (`while -> switch -> if -> if -> while -> if -> for -> if -> if -> if`) causando vertigem visual imediata.
- **Insight central:** Olhar de longe para a silhueta de indentação de um método revela sua jogada de abertura em 2 segundos: Encontrar Sequências para silhuetas Bulleted; Esqueletizar + extrações internas de baixo acoplamento para silhuetas Muito Snarled.

```text
Fig 22.1 BULLETED:          Fig 22.2 SIMPLE SNARL:      Fig 22.3 VERY SNARLED:
  [block 1: switch]           if (...) {                  while (...) {
  [block 2: waitlist]           switch (...) {              switch (...) {
  [block 3: lookup]               case A: ...                 if (...) {
  [block 4: extend]               case B: ...                   while (...) {
                                }                                 for (...) {
                              }                                     if (...) { // 8 levels deep!
-> Strategy: Find Sequences   -> Hybrid                   -> Strategy: Skeletonize + inner micro-extracts
```

### Exemplos Práticos e Casos de Uso

#### Variável Temporária de Sensoriamento vs. Extração Esqueletizada em Método Snarled

- **Cenário:** Sem ferramenta automatizada de Extract Method, você precisa refatorar um método emaranhado `DOMBuilder.processNode()` que adiciona nós dentro de loops aninhados.
- **Implementação:** Adicione temporariamente `boolean nodeAdded = false;` como Variável de Sensoriamento em `DOMBuilder`, escreva um teste rápido provando que o ramo ativa `nodeAdded = true`, extraia manualmente o bloco interno, rode os testes e delete `nodeAdded` quando o método extraído tiver testes diretos.

```text
class DOMBuilder {
    boolean nodeAdded = false; // TEMPORARY Sensing Variable — delete after extraction!
    void processNode(XDOMNSnippet root, List childNodes) {
        if (root != null) {
            if (childNodes != null) { root.addNode(new XDOMNSnippet(childNodes)); nodeAdded = true; }
            root.addChild(XDOMNSnippet.NullSnippet);
        }
        // ... now verify branch execution in test, extract helper safely, then REMOVE nodeAdded!
    }
}
```

- **Resultado:** A execução do ramo é verificada empiricamente durante a extração manual, e zero andaime sobra quando o helper limpo extraído passa a ser coberto diretamente.

### Como Aplicar

1. Classifique a silhueta do monstro: Bulleted (blocos planos) vs. Snarled (aninhamento profundo).
2. Se existir Extract Method automatizado confiável, separe a lógica de dependências intestáveis de UI/banco imediatamente.
3. Se extrair manualmente sem testes, conte o acoplamento de variáveis em blocos internos pequenos (mire Contagem 0–1) ou use Introduce Sensing Variable / Break Out Method Object.
4. Escolha Skeletonize (condição e corpo separados) para fluxo de controle emaranhado ou Find Sequences (condição+corpo juntos) para pipelines lineares.
5. Extraia para a classe atual primeiro em pedaços pequenos e re-inline/re-extraia quando o design maior emergir.

- **Onde usar:** Métodos procedurais de 300–2.000+ linhas, máquinas de estado gigantes com `switch`/`if` aninhados e handlers de evento impossíveis de testar por inteiro.
- **Quando evitar:** Quando você precisa apenas de uma adição independente de 5 linhas em prazo apertado — use Sprout Method em vez de refatorar o monstro inteiro hoje.
- **Verificação:** Toda Variável de Sensoriamento temporária foi removida antes do commit, a profundidade máxima de aninhamento diminuiu e cada helper extraído possui testes unitários focados.

### Trade-Offs e Decisões de Engenharia

- **Introduce Sensing Variable vs. Break Out Method Object?** Variáveis de Sensoriamento são minúsculas e rápidas para provar um ou dois ramos complicados na extração manual, mas são temporárias e devem ser removidas. Break Out Method Object dá mais trabalho estrutural inicial, porém transforma dezenas de variáveis locais em estado de instância testável permanentemente.
- **Skeletonize Methods vs. Find Sequences?** Skeletonize expõe árvores condicionais para simplificar predicados redundantes; Find Sequences oculta condições de guarda dentro de métodos de passo para revelar um fluxo linear de alto nível. Alterne livremente conforme aprende.

### Kit de Ferramentas para Desmontar Métodos Monstros

| Técnica | Situação Alvo | Exige Ferramenta Automatizada? | Permanência |
| --- | --- | --- | --- |
| Introduce Sensing Variable | Verificar execução de ramo durante extração manual arriscada | Não | Temporária — remover logo após testes cobrirem o código extraído |
| Extract What You Know (Baixo Acoplamento) | Retirar bolsos minúsculos de acoplamento 0–1 de aninhamento profundo | Útil, mas segura manualmente | Permanente (pode ser refatiada depois) |
| Break Out Method Object | Monstro com 15+ variáveis locais compartilhadas entre blocos | Não (assistida pelo compilador) | Nova classe permanente com campos testáveis |
| Skeletonize vs. Find Sequences | Clarificar condicionais snarled vs. passos bulleted | Preferível (Extract Method seguro) | Iterativa — refazer extrações conforme a visão melhora |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Deixar Variáveis de Sensoriamento temporárias permanentemente nas classes de produção, confundindo futuros leitores com estado morto.
- Armadilha de LLM: Pedir a um agente de IA para 'refatorar este método monstro de 800 linhas' sem testes — o agente reescreve todo o fluxo de controle de uma vez e altera silenciosamente a semântica de loops e retornos antecipados.

### Conexões no Quadro Geral

- **philosophy-design** (Method Decomposition & Cognitive Load): Métodos monstros destroem a legibilidade por carga cognitiva extrema; as heurísticas de contagem de acoplamento e skeletonize de Feathers fornecem um caminho seguro até os métodos coesos de Ousterhout.

---

## Cap. 23: Como Saber Que Não Estou Quebrando Nada?

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 309–318
- **Foco:** Disciplina Cirúrgica Sem Testes
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#safe-editing-without-tests

> **Ideia central:** Código nunca sofre fadiga sozinho — apenas edições humanas o quebram; antes de existirem testes, mantenha incisões de quebra de dependências ultra-seguras com cinco disciplinas: Edição Hiperconsciente, Edição de Objetivo Único, Preservar Assinaturas, Apoiar-se no Compilador e Programação em Par.

### Mapa de Seções

- **23.1 · Edição Hiperconsciente e Edição de Objetivo Único:** Diferente de aço ou plástico, software nunca desgasta — todo defeito entra por uma edição. Edição Hiperconsciente significa classificar conscientemente cada tecla digitada como preservadora de comportamento (comentário, formatação, renomeação mecânica) ou alteradora de comportamento (editar literal, chamar novo método). Edição de Objetivo Único impõe o mantra de Feathers: 'Programar é a arte de fazer uma coisa de cada vez.' Nunca interrompa uma refatoração no meio para consertar outro método que acabou de ver — anote a tarefa paralela em um papel, termine o objetivo atual, valide compilação/testes e só então passe ao próximo.
  - Código não quebra até alguém editá-lo — cada tecla digitada altera ou preserva comportamento.
  - Edição de Objetivo Único: anote tarefas paralelas descobertas em um rascunho em vez de empilhar edições inacabadas.
  - Fazer uma coisa de cada vez é empiricamente mais rápido do que o heroísmo caótico de mexer em tudo junto.
- **23.2 · Preservar Assinaturas, Apoiar-se no Compilador e Programação em Par:** Três redes mecânicas e sociais protegem incisões sem cobertura: (1) Preservar Assinaturas — copiar e colar literalmente listas de parâmetros, tipos e nomes ao extrair ou delegar para eliminar erros acidentais de ordem de argumentos ou conversão de tipos; (2) Apoiar-se no Compilador (Lean on the Compiler) — alterar deliberadamente uma declaração (ex.: envolver globais em uma struct ou trocar um tipo por interface) para que erros de compilação apontem deterministicamente cada ponto de chamada, LEMBRANDO o ponto cego do compilador: herança (comentar um método/campo pode cair silenciosamente na superclasse sem nenhum erro!); e (3) Programação em Par — Feathers insiste em parear durante quebras de dependência sem testes porque 'trabalhar em código legado é cirurgia, e médicos nunca operam sozinhos'.
  - Preservar Assinaturas: copie e cole assinaturas exatas literalmente durante quebras de dependência antes dos testes.
  - Lean on the Compiler: quebre uma declaração de propósito, corrija cada erro de compilação — mas SEMPRE cheque herança/sobrescrita/shadowing manualmente!
  - Programação em Par fornece um segundo par de olhos ao vivo durante cirurgias sem testes.

### Fundamentação Teórica

O Capítulo 23 responde diretamente à maior dúvida dos céticos sobre o Dilema do Código Legado: 'Se as técnicas do Capítulo 25 são aplicadas ANTES de existirem testes, por que não introduzirão bugs?' A resposta é empilhar cinco camadas ortogonais de redução de erro — foco em objetivo único, consciência por tecla, cópia literal de assinaturas, checagem determinística do compilador e revisão em par em tempo real — levando a probabilidade de defeito quase a zero.

Reconhecer o ponto cego da herança em 'Lean on the Compiler' separa engenheiros experientes de iniciantes: sistemas de tipos estáticos pegam símbolos ausentes com perfeição, mas resolvem silenciosamente campos sombreados e métodos sobrescritos na classe pai se você não inspecionar a hierarquia.

### Princípios e Regras

- **Faça Uma Coisa de Cada Vez e Verifique Antes de Trocar:** Anote limpezas recém-descobertas em um rascunho em vez de empilhar edições aninhadas antes que a edição atual compile e passe nos testes. *(Edições inacabadas com múltiplos objetivos apagam a localização de erros e rotineiramente consomem 75% da sessão desfazendo quebras auto-infligidas.)*
- **Conheça o Ponto Cego da Herança em Lean on the Compiler:** Nunca presuma que zero erros de compilação após remover/renomear um membro prova que ele não é usado — verifique explicitamente superclasses e subclasses quanto a sobrescritas ou shadowing. *(Em linguagens OO, remover um membro da subclasse expõe silenciosamente um membro herdado da superclasse com o mesmo nome.)*

### Exemplos Práticos e Casos de Uso

#### Lean on the Compiler + Preserve Signatures Durante Encapsulate Global References

- **Cenário:** Duas variáveis globais `domestic_exchange_rate` e `foreign_exchange_rate` são referenciadas em 18 arquivos C++ sem testes.
- **Implementação:** Mova ambas as declarações literalmente (Preserve Signatures) para `struct Exchange { double domestic_exchange_rate; double foreign_exchange_rate; };` com instância global `Exchange exchange;`, compile imediatamente e navegue de erro em erro prefixando `exchange.` com um par observando.

```text
// Step 1: Alter declaration intentionally (zero logic edits!)
struct Exchange {
    double domestic_exchange_rate;
    double foreign_exchange_rate;
};
extern Exchange exchange;
// Step 2: Compile -> compiler lists all 18 sites deterministically!
// total = domestic_exchange_rate * shares;  -->  total = exchange.domestic_exchange_rate * shares;
```

- **Resultado:** Todos os 18 pontos são atualizados mecanicamente com prova do compilador e zero desvio comportamental.

### Como Aplicar

1. Mantenha um bloco de notas visível ao lado; imponha Edição de Objetivo Único estacionando ideias paralelas imediatamente.
2. Antes de cada tecla em código sem testes, verifique se a edição é estritamente preservadora de comportamento.
3. Use Preservar Assinaturas (copiar/colar listas exatas de parâmetros) ao delegar ou extrair costuras.
4. Use Lean on the Compiler (mudança deliberada de declaração -> corrigir erros), checando superclasses/subclasses para pontos cegos de herança/shadowing.
5. Pareie com outro engenheiro (ou faça auditoria explícita linha a linha do diff com revisão humana) em toda quebra de dependência pré-teste.

- **Onde usar:** Toda edição de quebra de dependência do Capítulo 25 executada ANTES de existirem testes unitários cobrindo o código alvo.
- **Quando evitar:** Não use Lean on the Compiler cegamente em linguagens dinamicamente tipadas (Python/JS/Ruby sem typechecker estrito) ou em árvores C++ lentíssimas onde busca + firewalls incrementais vêm primeiro.
- **Verificação:** Revise `git diff`: cada linha alterada pertence a UM objetivo mecânico, preserva tipos/assinaturas exatas e compila com zero avisos.

### Trade-Offs e Decisões de Engenharia

- **Preservar Assinaturas literalmente vs. 'melhorar' nomes/tipos de parâmetros durante extração pré-teste?** Melhorar assinaturas no meio da incisão introduz truncamento sutil de tipo, argumentos trocados ou defaults perdidos. Preserve assinaturas exatas até os testes de caracterização ficarem verdes, então melhore livremente.
- **Edições solo pré-teste vs. Programação em Par em incisões legadas arriscadas?** Editar sozinho parece mais barato no papel, mas um efeito colateral ou bug de shadowing despercebido em código legado sem testes pode gerar um incidente caro em produção. Parear captura pontos cegos em tempo real e dissemina conhecimento do legado.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Transformar uma quebra de dependência de 5 minutos em uma maratona de 3 horas de limpeza multi-objetivo em 14 arquivos sem testes.
- Armadilha de LLM: Deixar um agente de IA rodar edições descontroladas multi-arquivo ('refatorar + feature + limpeza') em um repo legado sem testes — violando Edição Hiperconsciente, Objetivo Único e Preservar Assinaturas simultaneamente.

### Conexões no Quadro Geral

- **pragmatic-programmer** (Programming Deliberately & Small Reversible Steps): Edição Hiperconsciente e Edição de Objetivo Único operacionalizam 'Evite Programar por Coincidência' no nível de cada tecla digitada.

---

## Cap. 24: Estamos Sobrecarregados. Isso Nunca Vai Melhorar

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** II · Alterando Software
- **Páginas:** pp. 319–322
- **Foco:** Moral e Pequenas Vitórias
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#overwhelmed-morale-improvement

> **Ideia central:** Reescritas greenfield raramente superam um sistema legado vivo; sustente a moral da engenharia em grandes bases legadas conectando-se ao ofício, colaborando com colegas e conquistando vitórias decisivas — começando por colocar a classe mais feia sob testes em equipe para provar que vocês estão no controle.

### Mapa de Seções

- **24.1 · O Mito da Reescrita Greenfield ('A Grama Não É Mais Verde'):** Organizações frustradas frequentemente deslocam seus 'melhores' engenheiros para um time greenfield construir um sistema substituto do zero. Enquanto isso, o sistema legado vivo continua recebendo features e correções urgentes pelas quais clientes não podem esperar — forçando o time greenfield a uma jornada dupla interminável perseguindo um alvo móvel em noites e fins de semana. Por fim todos percebem que o sistema legado é o motor vital de receita que precisa ser cuidado e evoluído.
  - Reescritas big-bang greenfield travam uma corrida perdida contra as mudanças contínuas de negócio no sistema legado vivo.
  - Cuidar e modernizar um sistema legado gerador de receita é engenharia de altíssimo impacto e missão crítica.
- **24.2 · Reacendendo a Moral: Ofício, Prazer e Conquistar a Classe Mais Feia:** Mesmo equipes dedicadas desanimam encarando milhões de linhas pensando 'dez anos de trabalho só melhorariam 10%'. Feathers oferece quatro antídotos práticos: (1) investir em colegas parceiros e boa colaboração, (2) conectar-se com a comunidade de engenharia de software, (3) praticar TDD em pequenos projetos paralelos fora do trabalho para sentir na pele a leveza do feedback rápido e (4) o catalisador definitivo de moral — escolher o ÚNICO conjunto de classes mais feio e temido do projeto e colocá-lo sob testes em equipe. Provar que vocês dominam o pior monstro cria oásis de bom código e transforma impotência em controle.
  - Atitude e senso de controle importam mais do que o total de linhas do repositório.
  - Você não precisa consertar 100% de um repo de milhões de linhas — apenas os hotspots ativos tocados regularmente.
  - Domar a classe mais feia em equipe quebra a impotência aprendida de forma permanente.

### Fundamentação Teórica

Bases legadas degradam a psicologia antes de degradarem a velocidade: a impotência aprendida convence engenheiros de que limpar um canto é inútil quando 90% continua bagunçado. Porém, mudanças em software seguem uma lei de potência acentuada — a maior parte do trabalho ativo acontece em uma fração pequena dos arquivos. Cultivar 'oásis' testados exatamente nas áreas ativas de mudança transforma rapidamente o dia a dia da equipe.

Reconhecer a armadilha da reescrita greenfield protege tanto o time quanto o negócio: como o sistema legado vivo nunca congela enquanto um time paralelo tenta substituí-lo, a modernização incremental dentro da base geradora de receita supera consistentemente reescritas big-bang em velocidade, risco e autonomia da equipe.

### Princípios e Regras

- **Conquiste Um Monstro Temido em Equipe para Restaurar o Senso de Controle:** Quando a moral da equipe cair pela dívida legada, agende uma sessão colaborativa focada para colocar a classe ativa mais temida sob testes unitários rápidos. *(Derrotar o pior vilão prova que qualquer outra classe é conquistável e converte cinismo em impulso positivo.)*

### Exemplos Práticos e Casos de Uso

#### Workshop 'Luta Contra o Chefão' na Classe Legada Mais Temida

- **Cenário:** Uma equipe de 6 pessoas teme cada sprint que toca `BillingCoordinator.java` (1.800 linhas, zero testes) e começa a pressionar a gerência por uma reescrita de 2 anos.
- **Implementação:** Realize uma sessão de 3 horas em mob/duplas aplicando Cap. 9–13: instancie `BillingCoordinator` com duas interfaces extraídas, adicione 6 testes de caracterização no fluxo mais quente de precificação e brote uma classe auxiliar — celebrando a primeira suíte verde de milissegundos naquele diretório.

```text
3-Hour Team Boss-Fight Playbook:
  00:00–00:30 : Feature Sketch + pick 1 active hotspot inside BillingCoordinator
  00:30–01:30 : Break 2 constructor dependencies via Extract Interface (pairing!)
  01:30–02:30 : Write 6 fast characterization tests (<5ms total)
  02:30–03:00 : Extract first cohesive collaborator + celebrate green oasis!
```

- **Resultado:** O mito do 'código intestável' evapora; nas 3 sprints seguintes o time expande organicamente o oásis pelas classes adjacentes de faturamento sem paralisar entregas.

### Como Aplicar

1. Rejeite fantasias de reescrita big-bang; alinhe a liderança em torno da modernização incremental de hotspots ativos.
2. Identifique a única classe mais feia e mais tocada que derruba a moral do time.
3. Faça mob ou pareamento em equipe por meio período para quebrar suas dependências bloqueadoras e escrever os primeiros testes rápidos de caracterização.
4. Acompanhe e celebre os novos 'oásis testados' nas demos de sprint ao lado das entregas de negócio.

- **Onde usar:** Equipes de manutenção desgastadas enfrentando atrito crônico com legado ou debatendo uma reescrita total arriscada.
- **Quando evitar:** Não escolha uma classe obsoleta e morta que ninguém nunca toca como alvo de moral — escolha um hotspot ATIVO doloroso para que a vitória dê retorno imediato.
- **Verificação:** A classe ativa mais temida do time agora possui um arquivo de testes unitários passando em <50ms no CI, e os desenvolvedores trabalham nela sem receio.

### Trade-Offs e Decisões de Engenharia

- **Reescrita greenfield big-bang vs. construção incremental de oásis na base legada viva?** Reescritas big-bang prometem folha em branco, mas enfrentam deriva dupla de features, ROI atrasado e perda de casos de borda ocultos. A evolução incremental entrega valor toda sprint enquanto transforma as áreas de maior rotatividade.
- **Começar refatorando pela classe mais fácil vs. enfrentar uma classe monstro temida em equipe?** Classes fáceis criam familiaridade inicial com as ferramentas no dia 1, mas conquistar juntos um monstro realmente temido entrega a virada psicológica que eleva a moral do time permanentemente.

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Dividir a engenharia entre um 'time de elite da reescrita greenfield' e um 'time de segunda classe da manutenção legada', gerando ressentimento e retrabalho.
- Armadilha de LLM: Pedir a uma IA para 'reescrever este serviço legado do zero em outra linguagem' antes de caracterizar décadas de regras de negócio não documentadas em produção.

### Conexões no Quadro Geral

- **arch-hard-parts** (Incremental Modernization vs. Big-Bang Rewrites): O alerta de Feathers contra reescritas big-bang alinha-se diretamente às estratégias de decomposição incremental de Ford e Richards (Strangler Fig e migração evolutiva).

---

## Cap. 25: Técnicas de Quebra de Dependências (Todas as 24 Técnicas)

- **Livro:** Trabalhando Efetivamente com Código Legado (WELC)
- **Parte:** III · Técnicas de Quebra de Dependências
- **Páginas:** pp. 325–414
- **Foco:** Catálogo Completo de 24 Técnicas
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code#dependency-breaking-techniques

> **Ideia central:** Vinte e quatro refatorações conservadoras e preservadoras de comportamento projetadas especificamente para serem executadas ANTES de existirem testes unitários — criando costuras (seams), desacoplando construtores, isolando globais/estáticos e habilitando Sensoriamento e Separação rápidos em linguagens OO, C++, C e dinâmicas.

### Mapa de Seções

- **25.1 · Técnicas de Parâmetro e Interface: Adapt Parameter, Extract Interface, Extract Implementer, Parameterize Constructor, Parameterize Method, Primitivize Parameter:** Seis técnicas de desacoplamento de parâmetros e contratos: (1) **Adapt Parameter** (p. 326): envolver parâmetro sealed/difícil de simular (ex.: `HttpServletRequest`) em uma interface própria fina (`ParameterSource`) — atenção: altera assinatura, cheque chamadores; (2) **Extract Implementer** (p. 356): copiar classe concreta para `Production*`, converter a classe original em interface pura mantendo clientes intactos (evite em hierarquias profundas); (3) **Extract Interface** (p. 362): uma das técnicas mais seguras — criar nova interface apenas com métodos usados pelo SUT, implementá-la na classe concreta e num Fake, deixando o compilador guiar; (4) **Parameterize Constructor** (p. 379): externalizar `new Collaborator()` oculto para parâmetro de construtor mantendo o construtor original delegando ao novo (0 edições nos chamadores); (5) **Parameterize Method** (p. 383): externalizar objeto criado dentro de um método via sobrecarga que recebe o objeto enquanto o original delega; (6) **Primitivize Parameter** (p. 385): último recurso criando função livre sobre primitivos/arrays quando uma classe de domínio tem dependências horríveis de build — ponte temporária rumo a Sprout Class.
  - Extract Interface e Parameterize Constructor/Method são os quebradores OO mais seguros do dia a dia pois o compilador valida cada ponto.
  - Adapt Parameter resolve parâmetros sealed/final de frameworks (`HttpServletRequest`, `HttpFileCollection`) quando Extract Interface é impossível.
  - Extract Implementer preserva o nome original para a interface; Primitivize Parameter é estritamente último recurso temporário.
- **25.2 · Técnicas de Subclasse e Sobrescrita: Subclass and Override Method, Extract and Override Call, Extract and Override Factory Method, Extract and Override Getter, Supersede Instance Variable:** Cinco técnicas centrais de herança e sobrescrita: (7) **Subclass and Override Method** (p. 401): técnica OO fundamental — tornar um método problemático `protected`/`virtual` (não-`final`) e criar `Testing<Class>` sobrescrevendo-o para silenciar efeitos colaterais ou sensoriar; (8) **Extract and Override Call** (p. 348): isolar uma única chamada problemática (muitas vezes estática/global) em método pequeno sobrescrevível e sobrescrevê-lo em subclasse de teste; (9) **Extract and Override Factory Method** (p. 350): extrair `new` oculto no construtor para um factory method `protected` sobrescrito em testes — funciona em Java/C#, NÃO em construtores C++ (sem despacho virtual durante construção); (10) **Extract and Override Getter** (p. 352): contorno compatível com C++ — inicializar campo com `null`, criar getter virtual preguiçoso que instancia no primeiro uso, trocar acessos pelo getter e sobrescrevê-lo em testes (atenção a `delete`/tempo de vida em C++); (11) **Supersede Instance Variable** (p. 404): adicionar setter exclusivo de teste `supersedeX()` para trocar colaborador criado por um Construction Blob após a construção (atenção a `delete`/destrutores em C++ e nunca usar em produção).
  - Subclass and Override Method é o padrão central que alimenta Extract & Override Call, Factory Method e Getter.
  - Regra de C++: nunca use Extract & Override Factory Method em construtores — use Extract & Override Getter ou Supersede Instance Variable.
  - Use Extract & Override Call para 1 chamada ruim; use Extract & Override Getter quando vários métodos do mesmo colaborador incomodam.
- **25.3 · Quebradores de Globais, Estáticos e Singletons: Encapsulate Global References, Introduce Static Setter, Replace Global Reference with Getter, Introduce Instance Delegator, Expose Static Method:** Cinco técnicas contra acoplamento global/estático: (12) **Encapsulate Global References** (p. 339): agrupar variáveis e funções globais espalhadas em uma nova classe (ex.: `AGGController`), instanciar um objeto global, usar Lean on the Compiler para prefixar referências e depois parametrizar; (13) **Introduce Static Setter** (p. 372): adicionar `setTestingInstance()` (e mudar construtor private para `protected`) num Singleton para injetar subclasse fake nos testes — sempre restaurar no `tearDown()`; (14) **Replace Global Reference with Getter** (p. 399): envolver chamadas diretas a globais/Singletons (`Inventory.getInventory()`) em um getter `protected` na classe consumidora e sobrescrevê-lo em subclasse de teste — localizado sem expor setter global; (15) **Introduce Instance Delegator** (p. 369): quebrar 'static cling' em classes utilitárias (`BankingServices.updateAccountBalance`) adicionando método de instância delegando ao estático e passando uma instância para abrir uma Object Seam; (16) **Expose Static Method** (p. 345): quando a classe não pode ser instanciada mas o método alvo não usa estado de instância, torná-lo `public static` (preservando assinatura) e testá-lo diretamente sem instanciar a classe.
  - Replace Global Reference with Getter mantém sobrescritas de teste locais a uma classe; Introduce Static Setter troca o Singleton globalmente num cluster.
  - Introduce Instance Delegator vence o 'static cling'; Expose Static Method contorna construtores impossíveis para métodos sem estado.
- **25.4 · Técnicas de Reestruturação de Classe: Break Out Method Object, Pull Up Feature, Push Down Dependency:** Três técnicas de separação estrutural quando uma classe inteira ou método monstro resiste à instanciação: (17) **Break Out Method Object** (p. 330): mover um método monstro (ex.: `GDIBrush::draw`) para uma classe nova (`Renderer`) cujo construtor recebe os parâmetros originais e uma interface do hospedeiro (`PointRenderer`), transformando variáveis locais em campos testáveis enquanto o original apenas delega (`Renderer(this, ...).draw()`); (18) **Pull Up Feature** (p. 388): quando um grupo de métodos que você precisa testar (`Scheduler.getDeadtime()`) NÃO toca as dependências ruins de banco/UI da classe, suba esse grupo limpo para uma superclasse abstrata (`SchedulingServices`) e teste uma subclasse dela livre das dependências ruins; (19) **Push Down Dependency** (p. 392): o inverso exato de Pull Up Feature — quando a classe original é majoritariamente limpa exceto por algumas dependências ruins de plataforma/UI, torne a classe original abstrata e empurre as dependências ruins para uma subclasse concreta de produção (`WindowsOffMarketTradeValidator`), permitindo testar a base abstrata limpa.
  - Pull Up Feature sobe métodos limpos para longe de dependências sujas; Push Down Dependency empurra dependências sujas para baixo longe da lógica limpa.
  - Break Out Method Object transforma um método monstro intestável em um objeto dedicado instanciável de forma independente.
- **25.5 · Técnicas de Link, Build, C/C++ e Linguagens Dinâmicas: Definition Completion, Link Substitution, Replace Function with Function Pointer, Template Redefinition, Text Redefinition:** Cinco técnicas especializadas não-virtuais / de compilação-link-runtime: (20) **Definition Completion** (p. 337): em C/C++, incluir o header de uma classe num executável de teste dedicado (excluindo o `.cpp` real) e escrever definições stub direto no arquivo de teste — último recurso pela manutenção duplicada; (21) **Link Substitution** (p. 377): substituir bibliotecas ou classes inteiras em tempo de linkagem (linker C/C++) ou classpath/resolução de módulos (Java CLASSPATH) por implementações fake — ótimo para bibliotecas externas pervasivas; (22) **Replace Function with Function Pointer** (p. 396): em C procedural, substituir chamadas diretas a uma função problemática (`db_store`) por um ponteiro de função inicializado (`void (*db_store_ptr)(...) = db_store`) para que testes troquem fakes em runtime; (23) **Template Redefinition** (p. 408): em C++ quando overhead virtual ou dependências impedem herança, transformar a classe em template (`AsyncReceptionPortImpl<T>`) parametrizado pelo tipo da dependência com `typedef AsyncReceptionPortImpl<Socket> AsyncReceptionPort;` preservando 0 edições nos chamadores enquanto testes instanciam `AsyncReceptionPortImpl<FakeSocket>`; (24) **Text Redefinition** (p. 412): em linguagens interpretadas com classes abertas como Ruby (ou macros C/C++), reabrir a classe no arquivo de teste e redefinir apenas o método problemático (`def report_deposit(value); end`) — cuidado com persistência global entre testes!
  - Template Redefinition entrega costuras em tempo de compilação sem overhead em C++ com 0 edições nos chamadores via `typedef`.
  - Replace Function with Function Pointer traz costuras explícitas em runtime para C puro.
  - Definition Completion, Link Substitution e Text Redefinition exigem atenção com estado global no processo de teste ou manutenção de stubs duplicados.

### Fundamentação Teórica

Diferente das refatorações clássicas de Martin Fowler — que assumem uma suíte de testes existente — Feathers projetou cada uma das 24 técnicas do Capítulo 25 para ser executada com segurança ANTES de existirem testes. Cada sequência de passos é ordenada deliberadamente para maximizar verificação do compilador, preservar pontos de chamada existentes e minimizar janelas de edição onde bugs silenciosos poderiam entrar.

Algumas dessas técnicas deixam o código propositalmente um pouco estranho por um curto período (`Expose Static Method`, `Supersede Instance Variable`, `Primitivize Parameter`, `Introduce Static Setter`). Isso é intencional: suspenda a perfeição estética para abrir a costura cirúrgica, trave o comportamento com testes unitários rápidos e só então refatore a cicatriz temporária para um design limpo.

### Princípios e Regras

- **Escolha o Quebrador Mais Verificado pelo Compilador e Menos Invasivo Que Destrave o Harness:** Prefira técnicas de Object Seam de baixo risco (Extract Interface, Parameterize Constructor/Method, Subclass & Override Method) antes de recorrer a quebradores de maior manutenção (Primitivize Parameter, Definition Completion, Text Redefinition). *(Minimiza a probabilidade de erro antes dos testes enquanto deixa costuras mais limpas para o longo prazo.)*

### Diagramas e Modelos Visuais Inspecionados

#### Figure 25.1 (p. 357) — GDIBrush Após Break Out Method Object (Renderer + Interface PointRenderer)

- **O que mostra:** Diagrama UML (PDF p. 357) mostrando `GDIBrush` implementando a recém-extraída `<<interface>> PointRenderer { +drawPoint(x, y, color) }`, enquanto `GDIBrush::draw()` instancia e chama `Renderer(PointRenderer*, renderingRoots, colors, selection)`, que mantém todas as variáveis locais do método monstro como campos testáveis e invoca `pointRenderer->drawPoint(...)`.
- **Insight central:** Break Out Method Object + Extract Interface permite testar unitariamente um método massivo de renderização gráfica (`Renderer`) totalmente isolado do GDI do Windows passando um `FakePointRenderer`.

```text
        +--------------------------------------+
        |     <<interface>> PointRenderer      |
        | + drawPoint(x, y, color)             |
        +--------------------------------------+
                ^                      ^
           implements                uses
                |                      |
        +---------------+      +-----------------------+
        |   GDIBrush    |----->|       Renderer        |
        | + draw(...)   |      | + Renderer(pr, ...)   |
        | + drawPoint() |      | + draw() [TESTABLE!]  |
        +---------------+      +-----------------------+
```

#### Figures 25.2–25.4 & 25.6 (p. 382) — Extract Implementer em Hierarquia (ModelNode) e Sobreposição Subclass-and-Override (TestingAccount)

- **O que mostra:** Figs 25.2–25.4 (PDF pp. 382–384) rastreiam a aplicação de Extract Implementer em `Node -> ModelNode -> LinkageNode`, inserindo `ProductionNode` e `ProductionModelNode` — mostrando por que Extract Interface é mais simples em hierarquias profundas. Fig 25.6 (PDF p. 426) ilustra a clássica 'visão em papel' de Subclass and Override Method: `TestingAccount` visualmente sobreposta a `Account` mascarando apenas `logDeposit()` enquanto preserva `deposit()` intacto.
- **Insight central:** Visualize Subclass and Override Method como deslizar um pequeno remendo de papel cobrindo apenas o método problemático de uma classe enquanto exercita todas as linhas ao redor sem alteração.

```text
Fig 25.6 ('Paper View' of Subclass & Override Method):
  +----------------------------------------+
  | class Account {                        |
  |   void deposit(int v) {                |
  |     balance += v;                      |
  |     logDeposit(date, v); --+           |
  |   }                        |           |
  +----------------------------|-----------+
          +--------------------v-------------------------+
          | class TestingAccount extends Account {       |
          |   protected void logDeposit(Date d, int v){} | <-- Masks ONLY I/O!
          | }                                            |
          +----------------------------------------------+
```

### Exemplos Práticos e Casos de Uso

#### Template Redefinition em C++ Sem Overhead Preservando Todos os Chamadores

- **Cenário:** Uma classe C++ crítica de performance `AsyncReceptionPort` possui um membro concreto `Socket` e não pode pagar overhead virtual nem alterar 50 chamadores em produção.
- **Implementação:** Renomeie a classe para `template<typename T> class AsyncReceptionPortImpl`, substitua `Socket` por `T` e adicione `typedef AsyncReceptionPortImpl<Socket> AsyncReceptionPort;`. Produção compila de forma idêntica sem overhead; testes instanciam `AsyncReceptionPortImpl<FakeSocket>`.

```text
template<typename SocketType>
class AsyncReceptionPortImpl {
    SocketType socket;
public:
    void run() { /* uses socket directly with zero vtable overhead! */ }
};
typedef AsyncReceptionPortImpl<RealSocket> AsyncReceptionPort; // 0 caller edits!

// In unit test:
AsyncReceptionPortImpl<FakeSocket> port;
port.run();
```

- **Resultado:** Zero overhead em runtime, zero edições em chamadores de produção e testes unitários instantâneos em memória da lógica de protocolo de socket.

### Como Aplicar

1. Identifique o obstáculo exato (parâmetro, construction blob, singleton, static cling, método monstro, global em C, tipo sealed de framework).
2. Consulte a matriz das 24 técnicas abaixo e selecione a técnica de menor risco compatível com sua linguagem e tipo de costura.
3. Aplique as salvaguardas do Capítulo 23 (Objetivo Único, Preservar Assinaturas, Lean on the Compiler, Pareamento) durante a edição.
4. Compile e escreva imediatamente seus primeiros testes de instanciação e caracterização.
5. Com os testes passando, avalie se alguma cicatriz temporária (`Supersede`, `Static Setter`, `Primitivize`) deve ser curada com um design mais limpo.

- **Onde usar:** Sempre que o Passo 3 ('Quebrar Dependências') do Algoritmo de Mudança em Código Legado encontrar uma classe, método, global ou biblioteca intestável.
- **Quando evitar:** Não aplique quebradores feios de último recurso (`Definition Completion`, `Primitivize Parameter`, `Text Redefinition`) quando Object Seams limpas (`Extract Interface`, `Parameterize Constructor`) já funcionam.
- **Verificação:** A técnica escolhida compila limpamente, preserva 100% do comportamento dos chamadores em produção e desbloqueia um teste unitário rápido (<10ms) passando.

### Trade-Offs e Decisões de Engenharia

- **Injeção por Construtor/Método (`Parameterize Constructor`/`Extract Interface`) vs. Subclasse de Teste (`Subclass & Override`/`Extract & Override Call`)?** Injeção melhora o design de produção permanentemente e favorece composição, enquanto Subclass & Override costuma ser mais rápida ao lidar com construtores complexos ou chamadas estáticas isoladas — lembrando que C++ proíbe sobrescritas virtuais em construtores.
- **Costura global (`Introduce Static Setter`, `Link Substitution`) vs. costura localizada (`Replace Global Reference with Getter`)?** Costuras globais cobrem várias classes chamando o mesmo Singleton/biblioteca de uma vez, mas arriscam vazamento entre testes sem reset no `tearDown()`. Getters localizados isolam a sobrescrita de teste em uma única classe.

### Catálogo Mestre de Todas as 24 Técnicas de Quebra de Dependências (Capítulo 25)

| Nº e Técnica (Pág. do Livro) | Mecanismo Central | Quando Usar | Risco / Cuidado por Linguagem |
| --- | --- | --- | --- |
| 1. Adapt Parameter (p. 326) | Envolver parâmetro difícil de simular em interface própria fina | Parâmetros sealed/final de framework (HttpServletRequest) | Altera assinatura — checar todos os chamadores no compilador |
| 2. Break Out Method Object (p. 330) | Mover método monstro para nova classe; locais viram campos | Método longo com muitas locais / hospedeira difícil de instanciar | Exige passar interface da hospedeira se chamar helpers dela |
| 3. Definition Completion (p. 337) | Incluir header C/C++ no binário de teste e definir stubs | Pesadelos extremos de include/link em C/C++ (último recurso) | Exige executável de teste separado; definições duplicadas envelhecem |
| 4. Encapsulate Global References (p. 339) | Agrupar globais/funções espalhadas em classe + instância global | Código C/C++ cheio de variáveis e funções globais | Usar Lean on Compiler para atualizar pontos; checar colisões |
| 5. Expose Static Method (p. 345) | Tornar método sem estado public static preservando assinatura | Classe impossível de construir; método usa 0 campos | Contorna design OO temporariamente; atenção a static cling depois |
| 6. Extract and Override Call (p. 348) | Extrair 1 chamada ruim para método protected virtual + sobrescrever | Chamada estática/global/I/O isolada dentro de um método | Baixo risco; checar se nome não colide com superclasse |
| 7. Extract and Override Factory Method (p. 350) | Extrair `new` oculto do construtor para factory protected | Dependência oculta/blob em construtor Java ou C# | PROIBIDA em construtores C++ (sem despacho virtual lá!) |
| 8. Extract and Override Getter (p. 352) | Getter virtual lazy inicializa campo; sobrescrever em teste | Construtores C++ ou colaborador com muitos métodos ruins | Garantir que todos os acessos usem o getter; cuidado com delete em C++ |
| 9. Extract Implementer (p. 356) | Converter classe concreta em interface; mover corpo para Production* | Nome da classe já é ideal para interface; firewall de build | Desajeitada em hierarquias profundas (prefira Extract Interface) |
| 10. Extract Interface (p. 362) | Criar nova interface com métodos usados; implementar + fake | Quebrador OO padrão mais seguro para colaboradores concretos | Risco baixíssimo (checado pelo compilador); evitar hierarquias paralelas |
| 11. Introduce Instance Delegator (p. 369) | Adicionar método de instância delegando ao método estático | Quebrar 'static cling' em classes utilitárias estáticas | Passar instância aos chamadores via compilador; parece estranho no início |
| 12. Introduce Static Setter (p. 372) | Adicionar setTestingInstance() + construtor protected no Singleton | Singleton global bloqueando várias classes sob teste | DEVE restaurar instância estática no tearDown() contra testes instáveis |
| 13. Link Substitution (p. 377) | Linkar/carregar biblioteca fake ou CLASSPATH de teste | Bibliotecas pervasivas de terceiros ou gráficas/SO em C/C++/Java | Ponto de habilitação oculto no build/Makefile — deixar diferença óbvia |
| 14. Parameterize Constructor (p. 379) | Passar dependência oculta em construtor sobrecarregado; antigo delega | `new Collaborator()` oculto dentro do construtor | Muito segura — 0 edições nos chamadores de produção |
| 15. Parameterize Method (p. 383) | Passar objeto criado localmente via método sobrecarregado; antigo delega | Método cria dependência problemática inline | Muito segura — preserva assinatura e chamadores existentes |
| 16. Primitivize Parameter (p. 385) | Escrever função livre testada sobre primitivos; delegar da classe | Dependências de build horríveis sem saída imediata | Cicatriz feia de design (expõe internos) — apenas ponte temporária |
| 17. Pull Up Feature (p. 388) | Subir métodos/campos limpos para superclasse abstrata; testar subclasse | Grupo de métodos alvo não toca dependências ruins da classe | Checar sobrescritas e visibilidade de campos ao subir |
| 18. Push Down Dependency (p. 392) | Tornar classe abstrata; empurrar deps ruins de UI/SO para subclasse | Classe majoritariamente limpa contaminada por poucas deps ruins | Atualizar locais de instanciação em produção para subclasse concreta |
| 19. Replace Function with Function Pointer (p. 396) | Chamar função C externa via ponteiro de função trocável | Código C procedural precisando de fakes trocáveis em runtime | Pequena edição estrutural; muito mais limpa que macros pervasivas |
| 20. Replace Global Reference with Getter (p. 399) | Envolver acesso global/Singleton em getter protected + sobrescrever | Localizar substituição de Singleton a uma única classe sob teste | Manter construtor do Singleton protected se for subclassificá-lo |
| 21. Subclass and Override Method (p. 401) | Tornar método protected/virtual; sobrescrever em Testing<Class> | Técnica OO central para anular efeitos colaterais ou sensoriar | Garantir que o método sobrescrito não seja o comportamento sob teste |
| 22. Supersede Instance Variable (p. 404) | Adicionar setter exclusivo de teste trocando campo após construtor | Construction Blobs em C++ onde Factory Method não funciona | Cuidado com delete/destrutores C++; nunca chamar em produção |
| 23. Template Redefinition (p. 408) | Parametrizar classe C++ com template no tipo dep; typedef no nome | Classes C++ sem tolerância a overhead virtual ou edição de chamadores | Move corpos para headers (aumenta leve acoplamento de compilação) |
| 24. Text Redefinition (p. 412) | Reabrir classe em teste Ruby/dinâmico (ou macro C) e redefinir | Linguagens dinâmicas (Ruby/Python/JS) ou costuras de pré-processador C | Persiste por todo o processo de teste se não restaurar/isolar! |

### Anti-Padrões e Armadilhas (Humanos e LLMs)

- Usar `Extract and Override Factory Method` dentro de um construtor C++ — chamando silenciosamente a factory da base em vez da sobrescrita de teste.
- Armadilha de LLM: Recorrer por padrão a `Text Redefinition` / monkey-patching global de módulos em todo teste TypeScript/Python quando `Parameterize Constructor` ou `Extract Interface` leva 5 linhas e melhora a arquitetura permanentemente.

### Conexões no Quadro Geral

- **pragmatic-programmer** (Decoupling, Reversibility & Tool Mastery): Os 24 movimentos cirúrgicos do Capítulo 25 formam a ponte mecânica do código legado fortemente acoplado de volta à arquitetura pragmática desacoplada e testável.
- **fundamentos-arq** (Evolutionary Modularity & Dependency Inversion): Técnicas como Extract Implementer, Extract Interface, Pull Up Feature e Push Down Dependency aplicam diretamente a Inversão de Dependência nas fronteiras de classes e módulos.

---
