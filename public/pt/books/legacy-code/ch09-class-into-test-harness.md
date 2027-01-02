# WELC Capítulo 9: Não Consigo Colocar Esta Classe em um Test Harness

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 105–136 (PDF 128–159)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch09-class-into-test-harness
- **Verificação:** 9/10 (2027-01-01) · Ledger 12/12 extracted

> **Resumo direto:** O passo mais difícil em código legado costuma ser instanciar uma classe no test harness — travado por objetos difíceis de criar, emaranhados de build/include, efeitos colaterais ruins no construtor ou lógica pesada no construtor que precisa de sensoriamento. Em vez de analisar demais antes, comece com um teste de construção deixando o compilador revelar os obstáculos e aplique a técnica cirúrgica adequada entre sete casos canônicos — sem criar hierarquias paralelas de interfaces nem quebrar semânticas de destrutores ou funções virtuais em construtores C++.

## §9.1 · Os 4 Obstáculos de Instanciação e o Caso do Parâmetro Irritante (Testes de Construção, Extract Interface, Código de Teste vs. Produção, Pass Null e Null Object) (pp. 105–113)

> **Ideia simples:** Quatro barreiras recorrentes impedem instanciar classes legadas: objetos difíceis de criar, harnesses que não compilam, efeitos colaterais ruins no construtor e trabalho significativo no construtor que exige sensoriamento. Comece sempre escrevendo um teste de construção sem asserção (`new CreditValidator()`) para o compilador listar os bloqueios. Quando o construtor exige um 'parâmetro irritante' como `RGHConnection` (que abre conexão real com servidor), quebre com `Extract Interface` (`IRGHConnection` + `FakeConnection`), `Pass Null` (seguro em Java/C#, perigoso em C/C++) ou `Subclass and Override Method` — reservando o padrão Null Object (nunca `null` cru) para produção.

**Os 4 Problemas Mais Comuns de Instanciação (p. 105):** (1) Objetos da classe não podem ser criados facilmente; (2) o test harness não compila facilmente com a classe; (3) o construtor necessário tem efeitos colaterais ruins; (4) ocorre trabalho significativo no construtor que precisamos sensoriar.

**Testes de Construção e `CreditValidator` / `RGHConnection` (Figuras 9.1–9.2, pp. 106–110):** Não gaste horas analisando no papel — **escreva um teste de construção** (`public void testCreate() { CreditValidator v = new CreditValidator(); }`) sem asserção e deixe o compilador apontar o que falta (remova ou renomeie depois). `CreditValidator(RGHConnection, CreditMaster, String)` (onde queremos adicionar `getValidationPercent()`) recebe dois colaboradores: `CreditMaster("crm2.mas", true)` carrega rápido um arquivo somente leitura (aceitável inicialmente), mas `RGHConnection(port, name, passwd)` conecta a um servidor real lento e instável — um **parâmetro irritante** (Fig. 9.1). Aplicando **`Extract Interface` (362)** criamos `IRGHConnection` (`connect`, `disconnect`, `RFDIReportFor`, `ACTIOReportFor`, Fig. 9.2), permitindo `FakeConnection implements IRGHConnection` com stubs vazios e campo `public RFDIReport report;`.

**Quadro — Código de Teste vs. Código de Produção (p. 110):** Fakes auxiliares de teste NÃO precisam obedecer ao mesmo encapsulamento rígido do código de produção (campos públicos e stubs vazios são aceitáveis porque nunca rodam em produção). **Contudo, código de teste DEVE ser limpo, legível e fácil de alterar** — Feathers aponta que as três primeiras linhas duplicadas entre `testNoSuccess` e `testAllPassed100Percent` devem ir para `setUp()`.

**Quadros — `Pass Null` (p. 111) vs. `Null Object Pattern` (p. 112) e `Subclass and Override` (pp. 112–113):** Como `getValidationPercent()` nem usa `CreditMaster`, podemos passar `null` nos testes (`new CreditValidator(connection, null, "a")`) — até começando com `new CreditValidator(null, null, "a")` e preenchendo só o que lançar exceção. **Alerta crítico por linguagem:** `Pass Null` brilha em Java, C# e linguagens que lançam exceção capturável ao desreferenciar `null`; em **C e C++**, sem detecção de ponteiro nulo em runtime, `Pass Null` gera crashes misteriosos (com sorte) ou **corrupção silenciosa de memória (sem sorte)**! Em produção, evite `null` e prefira o **Padrão Null Object** (`NullEmployee` cujo `pay()` não faz nada), **atento à armadilha**: incrementar `employeesPaid++` no laço erra a contagem para `NullEmployee`! Null Objects servem quando o cliente não precisa saber se a operação teve efeito. Por fim, se o construtor de `RGHConnection` chamar `connect()`, **`Subclass and Override Method` (401)** oferece uma terceira saída sem extrair interface — desde que não altere o comportamento sob teste.

### Princípio: Deixe um Teste de Construção Guiar a Descoberta e Quebre Parâmetros Irritantes com Extract Interface, Pass Null (Apenas Linguagens Gerenciadas) ou Subclass & Override
- **Regra:** Comece instanciando a classe em um teste mínimo para o compilador expor bloqueios; substitua parâmetros irritantes ativos com Extract Interface, use Pass Null para parâmetros não usados em runtimes com exceção (nunca ponteiros crus C/C++) e use Null Object em produção.
- **Por que vale:** Compilação empírica supera leitura especulativa, e separar atalhos de teste da higiene de produção evita corrupção de memória e proliferação de checagens de nulo.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Lista os 4 problemas mais comuns de instanciação de classes (p. 105).
- Introduz testes de construção e percorre `CreditValidator`, `RGHConnection` (Figuras 9.1–9.2), `IRGHConnection`, `FakeConnection` e `CreditMaster` (pp. 106–110).
- Apresenta o quadro 'Test Code vs. Production Code' (quebrar encapsulamento em fakes é aceitável, mas remova duplicação de testes para `setUp()`) (p. 110).
- Apresenta os quadros 'Pass Null' (alerta sobre corrupção silenciosa de memória em C/C++) e 'Null Object Pattern' (`NullEmployee` + bug de contagem `employeesPaid++`) (pp. 111–112).

**Inferência:**
- Iniciar um teste de construção em Java/C# com argumentos `null` revela imediatamente quais parâmetros são usados no construtor versus apenas armazenados para métodos posteriores.

*O código abaixo reproduz exatamente o harness Java `FakeConnection` + `Pass Null` para `CreditValidator` das pp. 109–111 de Feathers.*

### Exemplo Prático (Criado): Harness de CreditValidator Usando IRGHConnection FakeConnection e Pass Null para CreditMaster (pp. 109–111)
- **Cenário:** `CreditValidator(RGHConnection, CreditMaster, String)` precisa de testes para `getValidationPercent()` sem conectar a servidor real nem carregar arquivos de política não usados.
- **Implementação:** Extraia `IRGHConnection`, forneça `FakeConnection` com campo público `report` e passe `null` para o `CreditMaster` não utilizado no teste JUnit.

```text
public class FakeConnection implements IRGHConnection {
    public RFDIReport report;
    public void connect() {}
    public void disconnect() {}
    public RFDIReport RFDIReportFor(int id) { return report; }
    public ACTIOReport ACTIOReportFor(int customerID) { return null; }
}

// In CreditValidatorTest:
FakeConnection connection = new FakeConnection();
CreditValidator validator = new CreditValidator(connection, null, "a"); // Pass Null in Java test
connection.report = new RFDIReport(...);
validator.validateCustomer(new Customer(...));
assertEquals(100.0, validator.getValidationPercent(), THRESHOLD);
```

- **Resultado:** Teste unitário rápido e determinístico com zero chamadas de rede e zero I/O de arquivo desnecessário.

### Como Aplicar
1. Escreva um teste de construção mínimo (`new TargetClass()`) e deixe o compilador guiar a descoberta de parâmetros.
2. Tente `Pass Null` primeiro para parâmetros não usados (APENAS em linguagens com exceção em runtime como Java/C#, nunca ponteiros crus C/C++).
3. Para parâmetros irritantes ativos (rede/DB/hardware), aplique `Extract Interface` (ou `Subclass and Override Method` se o efeito estiver em método sobrescrevível) e crie um fake simples.
4. Extraia configurações duplicadas de teste para `setUp()` mantendo os fakes enxutos.
- **Onde usar:** Qualquer classe cujo construtor aceite colaboradores concretos ligados a servidores, bancos de dados ou infraestrutura cara.
- **Quando NÃO usar:** Nunca use `Pass Null` em C/C++ sem garantia de captura de ponteiro nulo, e nunca leve `Pass Null` para produção onde cabe o padrão Null Object.
- **Verificação:** A classe alvo instancia em <10ms sem conexões reais de rede/DB e com reuso limpo em `setUp()`.

### Trade-Offs e Erros Comuns
- **Pass Null vs. Objeto Fake vs. Null Object?** Pass Null é o mais rápido em testes de linguagens gerenciadas quando o colaborador não é acessado; Fakes são necessários quando métodos dele são chamados/sensoriados; Null Objects cabem em produção só quando o chamador não precisa saber se a operação foi no-op.
- [Erro comum] Usar `Pass Null` em testes C/C++ onde desreferenciar nulo pode corromper memória silenciosamente em vez de falhar de forma limpa.
- [Erro comum] Usar `NullEmployee` em um laço que incrementa `employeesPaid++` incondicionalmente, criando bugs silenciosos de negócio.
- [Erro comum] Super-engenheirar fakes de teste com getters privados enquanto deixa código de setup duplicado em todos os métodos de teste.

### Links
- [extends] **legacy-code/sensing-and-separation**: Estende o conceito de Objeto Fake do Capítulo 3 (`FakeDisplay`) com `IRGHConnection`/`FakeConnection`, regras de teste vs. produção e atalhos de `Pass Null`.

- **Termos de busca:** Irritating Parameter construction test CreditValidator RGHConnection IRGHConnection FakeConnection CreditMaster Test Code vs Production Code setUp Pass Null C++ silent memory corruption Null Object Pattern NullEmployee employeesPaid bug Subclass and Override Method

---

## §9.2 · Dependências Ocultas (`Parameterize Constructor` sem Quebrar Chamadores) e Bolhas de Construção (`Supersede Instance Variable` vs. Armadilha Virtual em Construtor C++) (pp. 113–118)

> **Ideia simples:** Quando um construtor instancia secretamente um recurso externo (`new mail_service` em `mailing_list_dispatcher`), `Parameterize Constructor` externaliza a dependência SEM quebrar chamadores existentes mantendo o construtor original (via método `initialize()` em C++ ou encadeamento `: this(new MailService())` em C#/Java). Quando o construtor monta uma 'bolha de construção' emaranhada (`WatercolorPane` criando painéis e um cursor `FocusWidget` interligados) e o C++ proíbe dispatch virtual para subclasses em construtores, `Supersede Instance Variable` permite trocar o campo após a construção — cuidando da propriedade de `delete` em C++ e nunca chamando esse método em produção.

**O Caso da Dependência Oculta (`mailing_list_dispatcher`, pp. 113–116):** A classe C++ `mailing_list_dispatcher` parece simples (`mailing_list_dispatcher()`), mas sua lista de inicialização aloca secretamente `service(new mail_service)`, chama `service->connect()`, registra com o número mágico `client_type = 12` e envia e-mails reais nos testes. A solução preferida é **`Parameterize Constructor` (379)** mais `Extract Interface` (362). Muita gente hesita achando que precisará alterar todos os chamadores — falso! Em **C++**, extraia o corpo do construtor para `void initialize(mail_service *service)` (seguro sem testes via `Preserve Signatures`, p. 312), chame `initialize(service)` no construtor parametrizado e mantenha o construtor original `mailing_list_dispatcher()` chamando `initialize(new mail_service)` sem tocar em nenhum chamador de produção. Em **C# e Java**, encadeamento de construtores simplifica ainda mais: `public MailingListDispatcher() : this(new MailService()) {}`. Feathers prefere `Parameterize Constructor` frente a `Extract and Override Getter` (352), `Extract and Override Factory Method` (350) e `Supersede Instance Variable` (404) sempre que o objeto criado não tiver dependências pesadas próprias.

**O Caso da Bolha de Construção (`WatercolorPane`, pp. 116–118):** Em C++, `WatercolorPane(Form *border, WashBrush *brush, Pattern *backdrop)` cria `anteriorPanel = new Panel(border)`, `backgroundPanel = new Panel(border, backdrop)` e `cursor = new FocusWidget(brush, backgroundPanel)`. Externalizar tudo via `Parameterize Constructor` explodiria a lista de parâmetros e sobrecarregaria clientes. Pior: **`Extract and Override Factory Method` (350) NÃO FUNCIONA em construtores C++**: C++ não resolve chamadas a funções virtuais dentro de construtores para implementações de classes derivadas (e mesmo em Java/C#, sobrescritas chamadas durante o construtor base arriscam ler campos não inicializados!).

**`Supersede Instance Variable` (404) e Ressalvas Rígidas de Recursos (pp. 117–118):** Adicione um método pós-construção: em C++, `void supersedeCursor(FocusWidget *newCursor) { delete cursor; cursor = newCursor; }` (e use `Extract Interface`/`Extract Implementer` em `FocusWidget` para passar `TestingFocusWidget` em `TEST(renderBorder, WatercolorPane)`). **Ressalvas críticas:** (1) Em C++, `delete cursor` exige checar o que o destrutor de `FocusWidget` destrói — se ele liberar objetos compartilhados (`brush`, `backgroundPanel`), surgem bugs sutis/double-free! (2) Em linguagens com GC como Java (`cursor = newCursor;`), a memória é coletada, **mas NUNCA chame métodos superseding em código de produção** sob risco de vazar recursos externos (arquivos, sockets). Feathers evita `Supersede Instance Variable` sempre que pode, usando-o sobretudo em construtores C++ onde `Extract and Override Factory Method` não funciona.

### Princípio: Prefira Parameterize Constructor com Sobrecargas Preservadas; Use Supersede Instance Variable Apenas Quando Bolhas de Construção em C++ Bloquearem Factory Overrides
- **Regra:** Externalize alocações ocultas simples via Parameterize Constructor mantendo intacta a assinatura original do construtor; use Supersede Instance Variable com parcimônia (sobretudo em construtores C++) auditando destrutores e posse de recursos.
- **Por que vale:** Sobrecargas preservadas eliminam retrabalho nos chamadores, enquanto Supersede Instance Variable contorna o dispatch não polimórfico de construtores C++ ao custo de vigilância redobrada sobre recursos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre C++ `mailing_list_dispatcher` (`client_type = 12`, `initialize(mail_service*)` preservando construtor sem argumentos) e encadeamento C# `: this(new MailService())` (pp. 113–116).
- Percorre C++ `WatercolorPane` (`anteriorPanel`, `backgroundPanel`, `cursor = new FocusWidget(...)`) e explica por que `Extract and Override Factory Method` falha em construtores C++ e arrisca campos não inicializados em Java/C# (pp. 116–117).
- Demonstra `supersedeCursor` em C++ (exigindo auditoria do destrutor no `delete cursor`) e em Java (proibindo uso em produção por vazamento de recursos) (pp. 117–118).

**Inferência:**
- Em C++11+ moderno, construtores delegadores (`mailing_list_dispatcher() : mailing_list_dispatcher(new mail_service) {}`) replicam o encadeamento de C#/Java diretamente, dispensando o auxiliar `initialize()`.

*O esquema abaixo contrasta exatamente os padrões C++ `mailing_list_dispatcher` (`Parameterize Constructor`) e `WatercolorPane` (`Supersede Instance Variable`) das pp. 114–118 de Feathers.*

### Exemplo Prático (Criado): Dependência Oculta (`mailing_list_dispatcher`) vs. Bolha de Construção (`WatercolorPane`) em C++ (pp. 114–118)
- **Cenário:** Duas classes C++ escondem alocações externas nos construtores: uma aloca um `mail_service` isolado, enquanto a outra monta uma bolha interdependente de `Panel`/`FocusWidget`.
- **Implementação:** Use `Parameterize Constructor` + sobrecarga via `initialize()` para `mailing_list_dispatcher`; use `Supersede Instance Variable` (`supersedeCursor`) para `WatercolorPane` porque C++ não resolve virtuais de subclasses em construtores.

```text
// Case 9.2: Parameterize Constructor (zero caller churn)
mailing_list_dispatcher::mailing_list_dispatcher() { initialize(new mail_service); }
mailing_list_dispatcher::mailing_list_dispatcher(mail_service *s) { initialize(s); }

// Case 9.3: Supersede Instance Variable (C++ construction blob)
void WatercolorPane::supersedeCursor(FocusWidget *newCursor) {
    delete cursor; // Audit FocusWidget::~FocusWidget() ownership first!
    cursor = newCursor;
}
```

- **Resultado:** Ambas as classes tornam-se testáveis com fakes sem reescrever pontos de chamada em produção nem cair em dispatch virtual inválido em construtores.

### Como Aplicar
1. Inspecione o construtor: se ele cria um colaborador independente (`new mail_service`), aplique `Parameterize Constructor` mantendo a assinatura original delegando para ele.
2. Se o construtor monta uma bolha interdependente de objetos, use `Extract and Override Factory Method` em Java/C# (checando inicialização segura de campos).
3. Em construtores C++ onde overrides virtuais não resolvem para subclasses, recorra a `Supersede Instance Variable`, audite o destrutor antes do `delete` e mantenha o método estritamente fora da produção.
- **Onde usar:** Construtores que chamam `new` diretamente em dependências de rede, e-mail, UI ou banco de dados.
- **Quando NÃO usar:** Evite `Supersede Instance Variable` sempre que `Parameterize Constructor` ou `Extract and Override Factory Method` funcionarem de forma limpa.
- **Verificação:** Nenhum chamador de produção precisou mudar, fakes sensoriam o comportamento com limpeza e não há vazamentos de memória ou recursos.

### Trade-Offs e Erros Comuns
- **Parameterize Constructor vs. Extract and Override Factory Method vs. Supersede Instance Variable?** Parameterize Constructor é o mais limpo para dependências isoladas; Factory Method lida com bolhas em Java/C# (cuidando de campos não inicializados) mas falha em construtores C++; Supersede funciona em bolhas C++ mas traz riscos de destrutor/recursos.
- [Erro comum] Tentar `Extract and Override Factory Method` dentro de um construtor C++ esperando que o dispatch virtual chame o override da subclasse de teste.
- [Erro comum] Chamar um gancho `supersede*()` em código de produção ou dar `delete` em ponteiro C++ substituído sem checar se o destrutor libera objetos compartilhados.

### Links
- [extends] **legacy-code/dependency-breaking-techniques**: O Capítulo 25 traz as receitas passo a passo completas de `Parameterize Constructor` (p. 379), `Extract and Override Factory Method` (p. 350) e `Supersede Instance Variable` (p. 404).

- **Termos de busca:** Hidden Dependency mailing_list_dispatcher mail_service client_type 12 Parameterize Constructor initialize Preserve Signatures Construction Blob WatercolorPane FocusWidget Extract and Override Factory Method C++ virtual constructor Supersede Instance Variable delete destructor

---

## §9.3 · Globais/Singletons Irritantes (`Introduce Static Setter`, `resetForTesting`, 3 Motivos de Singleton e Camadas) e `#include` Horríveis em C++ (Programas de Teste com Link Seam) (pp. 118–130)

> **Ideia simples:** Variáveis globais e Singletons (`PermitRepository.getInstance()`) destroem a transparência do código e o isolamento dos testes, pois cada teste deveria ser uma mini-aplicação independente. Relaxe o singleton via `Introduce Static Setter` (`setTestingInstance` + construtor `protected` + `TestingPermitRepository` ou `IPermitRepository`) — ou `resetForTesting()` quando métodos públicos bastam — protegendo invariantes com checagens de build/runtime. Em C++, quando uma classe de 200 métodos (`Scheduler`) arrasta dezenas de milhares de linhas transitivas de `#include`, crie um programa de teste separado temporário no mesmo diretório com stubs de Link Seam (`Fakes.h`) até decompor a classe.

**Frameworks vs. Reuso Real e Por Que Globais Atrapalham (`Facility` / `PermitRepository`, pp. 118–120):** Feathers contrasta frameworks modernos (ASP.NET, Java Struts, xUnit — 'coisas que usam nosso código') com o reuso clássico de componentes ('estamos nos enganando' se não conseguimos puxar uma classe isolada para um test harness). Estado global como `PermitRepository.getInstance().findAssociatedPermit(notice)` (espalhado por 10+ classes no app de alvarás `Facility`) destrói a **transparência/opacidade** (ao contrário de `Account.deposit(1); getBalance()`, ninguém sabe o que o código toca) e quebra o isolamento dos testes (cada teste deveria ser uma mini-aplicação).

**`Introduce Static Setter` (372) vs. Quadro `resetForTesting()` (pp. 121–126):** Adicione `public static void setTestingInstance(PermitRepository newInstance)` para injetar uma instância de teste. Como alternativa (**quadro p. 122**), adicione `resetForTesting() { instance = null; }` chamado em `setUp()` **e `tearDown()`** — útil APENAS quando métodos públicos do singleton configuram todo o estado necessário sem recursos externos; se o singleton acessa banco ou falta API pública, `Introduce Static Setter` + subclasse (`TestingPermitRepository extends PermitRepository` com construtor `protected`) é melhor. Se o acoplamento for enorme, extraia `IPermitRepository` (`Extract Interface` + `Lean on the Compiler`, ou `Extract Implementer` sem IDE) fazendo `instance` e `setTestingInstance` usarem a interface. Especificamente (pp. 125–126), `IPermitRepository` declara assinaturas para **todos os métodos públicos não estáticos** de `PermitRepository` (excluindo métodos estáticos como `getInstance()` e `setTestingInstance()`), enquanto `private static IPermitRepository instance`, `public static void setTestingInstance(IPermitRepository newInstance)` e `public static IPermitRepository getInstance()` passam todos a usar o tipo `IPermitRepository`.

**3 Motivos Legítimos de Instância Única vs. Motivo Real e Eliminação de Globais (pp. 122–127):** Justifica-se Singleton por 3 motivos: (1) modelar entidade única do mundo real (placa de circuito, banco de alvarás); (2) risco grave se houver duas instâncias (**dois controladores de hastes de controle nuclear!**); (3) recursos limitados (disco, memória, licenças). Mas na prática a maioria dos Singletons só existe para ter uma variável global conveniente! Mesmo nos casos legítimos, relaxar o construtor para `protected` pode ser protegido por uma **checagem no build** barrando chamadas a `setTestingInstance` fora de testes, **alarme/suspensão em runtime** ou acordo de equipe. A longo prazo, troque globais com `Parameterize Method` (pode poluir métodos) ou `Parameterize Constructor` (adiciona campos — se milhares de objetos precisarem de referência ao banco, falta separação em camadas!). Exercício: busque uma global — a maioria é *globalmente acessível*, não *globalmente usada*; se for usada em tudo, veja Caps. 15 e 17. Feathers detalha as desvantagens exatas de ambas as refatorações de longo prazo (p. 126): `Parameterize Method` (383) pode gerar **muitos métodos/sobrecargas extras que distraem** quem tenta entender a classe, enquanto `Parameterize Constructor` (379) adiciona um **campo extra em cada instância viva** (exigindo que toda classe criadora também tenha acesso à dependência), o que em milhares de objetos em runtime pode **aumentar substancialmente o consumo de memória da aplicação** — geralmente sintoma de falta de separação de responsabilidades.

**O Caso das Dependências Horríveis de `#include` (`Scheduler` em C++, pp. 127–130):** Ao contrário de `import` em Java / `using` em C# (que leem metadados curtos já compilados), C++ faz inclusão textual e reanalisa headers transitivamente (dezenas de milhares de linhas!). Para instanciar uma classe C++ gigante `Scheduler` (200+ métodos, `Meeting.h`, `MailDaemon.h`, `SchedulerDisplay.h`, `DayTime.h`): (1) coloque `SchedulerTests` no **mesmo diretório** (evitando caminhos inconsistentes de include); (2) adicione `#include`s **um de cada vez** em vez de copiar todos do `.cpp`; (3) quebre dependências dolorosas como `SchedulerDisplay::displayEntry` com stubs de **Link Seam** inline ou compartilhados em `"Fakes.h"` dentro de um **programa executável de teste separado** (regra de definição única do C++). **Desvantagens sérias (p. 130):** exige build separado, não limpa dependências no nível da linguagem e obriga manter definições duplicadas — reserve estritamente como cabeça de ponte temporária para quebrar classes C++ gigantes.

### Princípio: Relaxe Singletons Cirurgicamente com Static Setters (Protegidos no Build) e Use Programas C++ Separados com Link Seam Apenas como Cabeças de Ponte Temporárias
- **Regra:** Quebre singletons globais com Introduce Static Setter (construtor protected + subclasse de teste ou interface extraída) ou resetForTesting(); reserve executáveis de teste C++ separados com Link Seam estritamente para classes gigantes com #includes emaranhados em decomposição.
- **Por que vale:** Ambas as táticas destravam isolamento imediato de testes onde acoplamento global ou headers transitivos travariam a refatoração por semanas, sinalizando a dívida estrutural de camadas para limpar depois.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre Java `Facility` e Singleton `PermitRepository` (`Introduce Static Setter`, `TestingPermitRepository`, `IPermitRepository`) mais o quadro `resetForTesting()` (pp. 118–126).
- Lista os 3 motivos legítimos de instância única (mundo real, perigo grave como hastes de controle nuclear, limite de recursos) vs. conveniência de variável global, e guardrails de build/runtime (pp. 122–123).
- Distingue 'globalmente acessível' de 'globalmente usado' e aponta que uso universal indica ausência de camadas (pp. 126–127).
- Contrasta `import` Java/`using` C# com `#include` transitivo C++, percorrendo `Scheduler` (200+ métodos), `SchedulerTests` no mesmo diretório, `"Fakes.h"`, programa separado e suas 3 desvantagens sérias (pp. 127–130).

**Inferência:**
- Colocar uma verificação estática no CI que bloqueia `setTestingInstance(` fora de `src/test/` entrega 100% da segurança do construtor privado sem sacrificar a testabilidade.

*O código reúne exatamente o padrão static-setter de `PermitRepository` (pp. 121–125) e o harness C++ `Scheduler` com `Fakes.h` (pp. 129–130) de Feathers.*

### Exemplo Prático (Criado): Relaxando o Singleton PermitRepository e Isolando Scheduler C++ via Binário Link Seam Separado (pp. 121–130)
- **Cenário:** Java `Facility` chama o singleton `PermitRepository.getInstance()` em 10+ classes; C++ `Scheduler` de 200 métodos puxa `SchedulerDisplay` e headers transitivos gigantes.
- **Implementação:** Torne `PermitRepository()` `protected`, adicione `setTestingInstance(PermitRepository)` e injete `TestingPermitRepository` no `setUp()`. Para `Scheduler` em C++, coloque `SchedulerTests` no mesmo diretório e linke com `"Fakes.h"` fazendo stub de `SchedulerDisplay::displayEntry` em binário de teste separado.

```text
// Java Singleton Relaxation (pp. 124-125):
protected PermitRepository() {}
public static void setTestingInstance(PermitRepository newInstance) { instance = newInstance; }

// C++ Separate Test Binary with Link Seam (p. 130):
#include "TestHarness.h"
#include "Scheduler.h"
#include "Fakes.h" // provides empty SchedulerDisplay::displayEntry(...)
TEST(create, Scheduler) { Scheduler scheduler("fred"); }
```

- **Resultado:** Cada teste roda isolado sem bater no banco de alvarás nem linkar daemons completos de UI/e-mail, criando uma base segura para desmontar o acoplamento legado.

### Como Aplicar
1. Para Singleton bloqueando testes: veja se `resetForTesting()` em `setUp()` + `tearDown()` basta; se acessar recursos externos, aplique `Introduce Static Setter` (construtor `protected` + subclasse `Testing*` ou interface extraída).
2. Proteja `setTestingInstance` com checagem no script de build ou em runtime se a unicidade for crítica para segurança.
3. Para explosões de `#include` em classe C++ gigante: crie testes no mesmo diretório, adicione `#include`s um a um e faça stub de métodos tóxicos em `"Fakes.h"` em um binário separado temporário até extrair classes menores.
- **Onde usar:** Dependências pervasivas de Singleton/globais em 10+ classes, ou classes C++ monolíticas com grafos profundos de headers transitivos.
- **Quando NÃO usar:** Não use programas separados com Link Seam em C++ para classes comuns — isso pula a limpeza de dependências e gera definições duplicadas para manter.
- **Verificação:** Testes passam em qualquer ordem sem vazar estado do singleton, e nenhum código de produção chama `setTestingInstance`.

### Trade-Offs e Erros Comuns
- **Introduce Static Setter vs. `resetForTesting()` vs. Parameterize Constructor?** `resetForTesting()` é o mais simples quando a API pública configura tudo sem recursos externos; `Introduce Static Setter` destrava singletons de banco em 10+ classes sem remover a global; `Parameterize Constructor` elimina a global de fato mas exige separação em camadas.
- [Erro comum] Deixar um Singleton sem limpeza entre testes fazendo a ordem de execução gerar falhas intermitentes.
- [Erro comum] Copiar cegamente todos os `#include`s de um `.cpp` gigante para o teste em vez de adicioná-los um de cada vez.
- [Erro comum] Usar binários separados com Link Seam em C++ permanentemente em vez de aposentá-los à medida que a classe gigante é quebrada em classes menores.

### Links
- [extends] **legacy-code/the-seam-model**: Aplica diretamente o conceito de Link Seam do Capítulo 4 para quebrar dependências transitivas de `#include` e linker em `SchedulerDisplay::displayEntry`.

- **Termos de busca:** Irritating Global Dependency Facility PermitRepository Singleton Introduce Static Setter setTestingInstance resetForTesting nuclear control rods IPermitRepository globally accessible vs globally used Horrible Include Dependencies C++ Scheduler SchedulerDisplay Fakes.h separate test program

---

## §9.4 · Parâmetros Cebola (`SchedulingTask`: Herança de Interface em Java vs. C++) e Parâmetros com Alias (Anti-Padrão de Interfaces Paralelas em `Permit` vs. `Subclass and Override`) (pp. 130–136)

> **Ideia simples:** Um 'parâmetro cebola' obriga a criar objetos para criar objetos (`SchedulingTaskPane` -> `SchedulingTask` -> `Scheduler` e `MeetingResolver`); em vez de descascar todas as camadas, corte na camada mais imediata com `Pass Null` ou `Extract Interface` (lembrando que C++ exige delegação explícita `SerialTask::run()`, enquanto Java herda automaticamente). Já um 'parâmetro com alias' (`IndustrialFacility` atribuindo `OriginationPermit` a um campo `Permit`) faz `Extract Interface` explodir em uma hierarquia paralela feia de interfaces ('Yuck', Fig. 9.5) — resolva perguntando o que dói (`validate()` batendo no banco) e aplicando `Subclass and Override Method` com subclasse local (`AlwaysValidPermit`).

**O Caso do Parâmetro Cebola (`SchedulingTaskPane` / `SchedulingTask`, Figura 9.3, pp. 130–132):** Construtores às vezes exigem grafos aninhados de objetos dentro de objetos como uma cebola: `SchedulingTaskPane(SchedulingTask)` precisa de `SchedulingTask(Scheduler, MeetingResolver) extends SerialTask` (o único alívio é que pelo menos uma classe em qualquer sistema que compila não pode exigir outras!). Em vez de construir a cebola toda, corte na **dependência mais imediata** (`SchedulingTask`): se nada for usado, `Pass Null` (111); se precisar de comportamento básico, `Extract Interface` (362) ou `Extract Implementer` (356) em `SchedulingTask`. **Diferença crítica Java vs. C++ (Fig. 9.3, pp. 131–132):** Todos os métodos públicos (`run()`) estão na superclasse `SerialTask`, enquanto `SchedulingTask` só sobrescreve métodos protegidos. Em **Java**, `interface SchedulingTask { void run(); }` funciona automaticamente porque `SchedulingTask` herda `SerialTask.run()`. Em **C++**, como interfaces são classes abstratas com funções virtuais puras (`virtual void run() = 0;`), `class SchedulingTask : public SerialTask, public ISchedulingTask` torna-se **abstrata** a menos que você escreva explicitamente a delegação `virtual void run() { SerialTask::run(); }`!

**O Caso do Parâmetro com Alias (`IndustrialFacility` / Hierarquia `Permit`, Figuras 9.4–9.5, pp. 133–136):** `IndustrialFacility extends Facility` recebe `OriginationPermit` (cadeia concreta `Permit` <- `FacilityPermit` <- `OriginationPermit`, Fig. 9.4) e atribui tanto o `associatedPermit` (tipo `Permit`) quanto o próprio `OriginationPermit` ao campo `Permit basePermit;`. Por que `Extract Interface` em `OriginationPermit` falha? Porque **em Java interfaces não podem herdar de classes**, impedindo atribuir `IOriginationPermit` a `Permit basePermit`! Tentar extrair interfaces na cadeia inteira gera uma **hierarquia paralela um-para-um** (`IPermit` <- `IFacilityPermit` <- `IOriginationPermit`, Fig. 9.5) — que Feathers classifica como **'Yuck'**!

**Corte Cirúrgico com `Subclass and Override Method` (401) (pp. 135–136):** Em vez de cortar a classe inteira brutalmente com `Extract Interface`, pergunte **por que** a dependência dói (difícil de criar? lenta? efeito colateral em arquivo/banco?). Em `OriginationPermit`, só `validate()` é tóxico — conecta ao banco real (deixando o DBA furioso mesmo se você pagar o almoço dele!). Crie `FakeOriginationPermit extends OriginationPermit` expondo `becomeValid()`, declare uma **subclasse local 'on the fly' dentro do próprio teste** (`class AlwaysValidPermit extends FakeOriginationPermit { public void validate() { becomeValid(); } }`) e passe `new AlwaysValidPermit()` para `IndustrialFacility`. Se as dependências tóxicas estiverem misturadas com lógica necessária em `validate()`, extraia métodos primeiro (usando o Cap. 22 se não houver ferramenta de refatoração).

### Princípio: Corte Parâmetros Cebola na Camada Imediata; Evite Hierarquias Paralelas de Interfaces em Parâmetros com Alias Usando Subclass and Override Method
- **Regra:** Quebre cadeias cebola no parâmetro mais próximo do construtor (adicionando delegação explícita em C++ para métodos herdados) e, quando o alias de tipo base bloquear Extract Interface, isole apenas o método tóxico com Subclass and Override Method.
- **Por que vale:** Cortar na camada mais externa evita montar grafos profundos, enquanto Subclass and Override preserva compatibilidade com o tipo base sem poluir o código com interfaces paralelas um-para-um.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre `SchedulingTaskPane` -> `SchedulingTask` -> `SerialTask` (Figura 9.3) e destaca a herança automática em Java vs. delegação explícita `virtual void run() { SerialTask::run(); }` em C++ (pp. 130–132).
- Percorre `IndustrialFacility` atribuindo `OriginationPermit` a `Permit basePermit`, ilustrando a hierarquia `Permit` (Fig. 9.4) e o anti-padrão paralelo `IPermit`/`IFacilityPermit`/`IOriginationPermit` ('Yuck', Fig. 9.5) (pp. 133–134).
- Resolve o acesso ao banco de `OriginationPermit.validate()` via `FakeOriginationPermit` + subclasse local inline `AlwaysValidPermit` dentro de `testHasPermits()` (pp. 135–136).

**Inferência:**
- Subclasses locais inline nos testes (`AlwaysValidPermit`) tornam cada teste autodocumentado porque a sobrescrita exata aparece três linhas acima da asserção.

*O código reproduz exatamente a delegação C++ `ISchedulingTask` (p. 132) e a subclasse local Java `AlwaysValidPermit` (p. 135) de Feathers.*

### Exemplo Prático (Criado): Delegação Cebola em C++ (`ISchedulingTask`) e Override Local em Java (`AlwaysValidPermit`) (pp. 132, 135)
- **Cenário:** Em C++, `SchedulingTask` herda `run()` de `SerialTask`; em Java, `IndustrialFacility` faz alias de `OriginationPermit` em um campo `Permit` enquanto `validate()` bate no banco.
- **Implementação:** Delegue `virtual void run() { SerialTask::run(); }` em C++ para satisfazer `ISchedulingTask` puramente virtual; sobrescreva apenas `validate()` via `AlwaysValidPermit extends FakeOriginationPermit` local em Java preservando atribuição a `Permit`.

```text
// C++ Onion Parameter (p. 132):
class SchedulingTask : public SerialTask, public ISchedulingTask {
public:
    virtual void run() { SerialTask::run(); }
};

// Java Aliased Parameter (p. 135):
public void testHasPermits() {
    class AlwaysValidPermit extends FakeOriginationPermit {
        public void validate() { becomeValid(); }
    };
    Facility facility = new IndustrialFacility(Facility.HT_1, "b", new AlwaysValidPermit());
    assertTrue(facility.hasPermits());
}
```

- **Resultado:** Zero boilerplate de construção cebola e zero poluição de interfaces paralelas, com testes unitários rápidos e determinísticos.

### Como Aplicar
1. Para uma cadeia cebola de parâmetros, mire APENAS o argumento mais imediato do construtor (`Pass Null` se não usado; `Extract Interface`/`Extract Implementer` se necessário).
2. Em C++, adicione encaminhamento explícito `BaseClass::method()` ao implementar uma interface puramente virtual recém-extraída usando métodos herdados.
3. Quando extrair interface quebrar atribuição à superclasse (`Permit basePermit = permit`), abandone interfaces paralelas e use `Subclass and Override Method` no método problemático específico (`validate()`).
- **Onde usar:** Grafos profundamente aninhados de objetos em construtores (parâmetros cebola) e hierarquias concretas multinível atribuídas a tipos base.
- **Quando NÃO usar:** Não construa hierarquias paralelas um-para-um de interfaces (`IPermit`/`IFacilityPermit`/`IOriginationPermit`) a menos que esteja realmente sem alternativa (ex.: classes `final`/`sealed`).
- **Verificação:** A classe sob teste instancia sem construir camadas cebola transitivas e sem criar interfaces espelhadas paralelas.

### Trade-Offs e Erros Comuns
- **Extract Interface (corte total) vs. Subclass and Override Method (corte cirúrgico parcial)?** Extract Interface desacopla tudo com limpeza quando não há alias de tipo base; Subclass and Override preserva compatibilidade com a superclasse e corta só o método tóxico (desde que a classe não seja `final`/`sealed` e o efeito ruim não esteja emaranhado em um método monstro).
- [Erro comum] Descascar uma cebola inteira de 5 camadas de dependências concretas no setup do teste em vez de criar fake no parâmetro imediato.
- [Erro comum] Criar hierarquias paralelas 1-para-1 de interfaces (`IPermit`, `IFacilityPermit`, `IOriginationPermit`) sempre que uma subclasse é atribuída a um campo base.

### Links
- [extends] **legacy-code/method-into-test-harness**: O Capítulo 10 continua imediatamente após a instanciação da classe — inclusive quando classes `sealed`/`final` bloqueiam `Subclass and Override Method` (Seção 10.2).

- **Termos de busca:** Onion Parameter SchedulingTaskPane SchedulingTask SerialTask ISchedulingTask pure virtual delegation Aliased Parameter IndustrialFacility Permit FacilityPermit OriginationPermit IPermit IFacilityPermit IOriginationPermit Yuck parallel interface hierarchy FakeOriginationPermit AlwaysValidPermit Subclass and Override Method

---

## Todas as 5 Figuras Inspecionadas (Redesenhos Originais)

### Figure 9.1 (p. 108, PDF 131) — RGHConnection (Parâmetro Irritante)
- **O que mostra:** Caixa UML de `RGHConnection` mostrando o construtor `+ RGHConnection(port : int, name : String, password : String)`, métodos públicos `+ connect()`, `+ disconnect()`, `+ RFDIReportFor(id : int) : RFDIReport`, `+ ACTIOReportFor(customerID : int) : ACTIOReport` e auxiliares privados `- retry()`, `- formPacket() : RFPacket`.
- **Como ler:** Observe a mistura de mecânica de conexão (`connect`/`disconnect`/`retry`) com consultas de negócio (`RFDIReportFor`/`ACTIOReportFor`) — e a conexão real aberta já no construtor.
- **Insight:** Parâmetros concretos que abrem conexões externas reais nos construtores bloqueiam testes unitários rápidos e determinísticos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-9-1.svg

```text
+----------------------------------------------------------+
|                      RGHConnection                       |
+----------------------------------------------------------+
| + RGHConnection(port, name, password)                    |
| + connect() / + disconnect()                             |
| + RFDIReportFor(id : int) : RFDIReport                   |
| + ACTIOReportFor(customerID : int) : ACTIOReport         |
| - retry() / - formPacket() : RFPacket                    |
+----------------------------------------------------------+
```

### Figure 9.2 (p. 109, PDF 132) — RGHConnection Após Extrair a Interface IRGHConnection
- **O que mostra:** Diagrama UML de realização em que `RGHConnection` implementa `«interface» IRGHConnection` expondo apenas as quatro operações públicas não-construtoras (`connect`, `disconnect`, `RFDIReportFor`, `ACTIOReportFor`).
- **Como ler:** Compare com a Figura 9.1: métodos privados (`retry`, `formPacket`) e o construtor de rede ficam restritos à classe concreta `RGHConnection`, liberando `CreditValidator` para aceitar `FakeConnection`.
- **Insight:** Extrair uma interface deixa os efeitos colaterais do construtor presos na classe concreta enquanto expõe uma costura limpa para fakes de teste.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-9-2.svg

```text
<<interface>> IRGHConnection (+connect, +disconnect, +RFDIReportFor, +ACTIOReportFor)
                        ^
                        : (implements)
                 [RGHConnection]
```

### Figure 9.3 (p. 132, PDF 155) — SchedulingTask Implementando Interface via SerialTask::run() Herdado
- **O que mostra:** Diagrama UML em que `SchedulingTask` concreta (anotada 'has no implementation of run() directly') realiza `«interface» SchedulingTask (+ run())` via seta tracejada E herda de `SerialTask (+ run())` via seta sólida.
- **Como ler:** Veja a nota amarela: em Java, herdar `SerialTask.run()` satisfaz a interface automaticamente; em C++, `SchedulingTask` precisa declarar explicitamente `virtual void run() { SerialTask::run(); }`.
- **Insight:** Quebrar um parâmetro cebola na classe imediata funciona mesmo quando seus métodos públicos vivem em uma superclasse — exigindo apenas uma linha extra de encaminhamento em C++.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-9-3.svg

```text
<<interface>> SchedulingTask (+run())      [SerialTask (+run())]
                   ^                                ^
                   : (implements)                   | (extends)
                   +---- [SchedulingTask] ----------+
                         (note: has no own run() impl)
```

### Figure 9.4 (p. 134, PDF 157) — A Hierarquia Permit (Caso do Parâmetro com Alias)
- **O que mostra:** Cadeia concreta de herança UML de três níveis: `Permit` <|--- `FacilityPermit` <|--- `OriginationPermit`.
- **Como ler:** Suba a partir de `OriginationPermit`: como `IndustrialFacility` atribui `OriginationPermit` a um campo `Permit basePermit`, extrair interface apenas na classe folha quebra a compatibilidade de tipos.
- **Insight:** Atribuir um parâmetro de subclasse a um campo da superclasse impede `Extract Interface` isolado em linguagens onde interfaces não herdam de classes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-9-4.svg

```text
[Permit] <--- [FacilityPermit] <--- [OriginationPermit]
```

### Figure 9.5 (p. 134, PDF 157) — Hierarquia Permit com Interfaces Paralelas Extraídas ('Yuck')
- **O que mostra:** Duas hierarquias paralelas de três níveis lado a lado: concretas `Permit` <- `FacilityPermit` <- `OriginationPermit` realizando respectivamente interfaces espelhadas `IPermit` <- `IFacilityPermit` <- `IOriginationPermit`.
- **Como ler:** Observe o espelhamento poluído 1-para-1 em todos os 6 tipos — Feathers chama isso explicitamente de 'Yuck' e o substitui por `Subclass and Override Method` em `OriginationPermit.validate()`.
- **Insight:** Quando `Extract Interface` força uma hierarquia paralela de interfaces, pivote para `Subclass and Override Method` para cortar apenas o método problemático.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-9-5.svg

```text
[Permit]            - - |> <<interface>> IPermit
   ^                                       ^
[FacilityPermit]    - - |> <<interface>> IFacilityPermit
   ^                                       ^
[OriginationPermit] - - |> <<interface>> IOriginationPermit   ("Yuck")
```
