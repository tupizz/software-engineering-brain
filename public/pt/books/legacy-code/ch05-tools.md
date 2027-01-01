# WELC Capítulo 5: Ferramentas

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 45–54 (PDF 68–77)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch05-tools
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 10/16 extracted

> **Resumo direto:** Trabalhar bem com código legado não exige ferramentas caras de teste por licença de GUI/web — as ferramentas de maior alavancagem são frameworks gratuitos mantidos pelos desenvolvedores (família xUnit para testes unitários rápidos, FIT/Fitnesse para tabelas HTML/wiki de integração voltadas ao negócio), bibliotecas de mocks e ferramentas de refatoração automatizada que preservem comportamento. Porém cada ferramenta tem mecânicas sutis e armadilhas: ferramentas de refatoração podem violar silenciosamente a regra de Fowler (como fazer inline de uma chamada com efeito colateral dentro de um laço), o JUnit isola testes instanciando um objeto separado por método via reflexão e adiando alocações para setUp(), o CppUnitLite compensa a falta de reflexão do C++ via registro estático por macros e o NUnit substitui convenções de nome por atributos .NET.

## §5.1 · Ferramentas de Refatoração Automatizada (Opdyke, Smalltalk Refactoring Browser, Testes de Sanidade, Bug de Inline-Temp) e Mock Objects (pp. 45–47)

> **Ideia simples:** Uma mudança só é refatoração se preservar o comportamento existente (Martin Fowler, 1999). Nunca confie cegamente no menu de refatoração automatizada de uma IDE — faça testes de sanidade para checar se ela bloqueia colisões de nomes na mesma classe e na classe base, e lembre que até ferramentas Java maduras já quebraram comportamento ao fazer inline de uma variável temporária com efeito colateral dentro de um laço.

Feathers traça a história da refatoração automatizada desde a tese em C++ de Bill Opdyke nos anos 1990 até o marcante Smalltalk Refactoring Browser de John Brant e Don Roberts na Universidade de Illinois, que estabeleceu uma regra cardinal: toda refatoração automatizada deve verificar a preservação de comportamento antes de alterar o código (pp. 45–46). Embora IDEs Java, Delphi e ferramentas emergentes de C++/C# tenham incorporado menus de refatoração, o rigor de segurança varia muito.

Feathers cita a definição canônica de Martin Fowler em *Refactoring: Improving the Design of Existing Code* (Addison-Wesley, 1999) em quadro destacado (p. 45): `'refactoring (n.). Uma mudança feita na estrutura interna do software para torná-lo mais fácil de entender e mais barato de modificar sem alterar seu comportamento existente.'` Se uma ferramenta não verifica preservação de comportamento, NÃO use suas refatorações automatizadas — siga a disciplina manual (p. 46).

Antes de confiar em uma ferramenta de refatoração nova sem testes, Feathers executa dois **testes de sanidade explícitos em Extract Method** (p. 46): (1) Tentar extrair um método usando o nome de um método que JÁ existe na mesma classe — a ferramenta acusa erro? (2) Tentar extrair usando o nome de um método de uma **classe base** — ela detecta a colisão para evitar uma sobrescrita acidental que quebre produção?

No quadro crucial **'Tests and Automated Refactoring'** (pp. 46–47), Feathers prova por que ferramentas automatizadas NÃO dispensam testes. Na classe Java `A`, `private int alpha = 0;`, `private int getValue() { alpha++; return 12; }` e `doSomething()` chama `int v = getValue();` uma vez antes de um laço `for (int n = 0; n < 10; n++) { total += v; }`. Em pelo menos duas ferramentas Java reais, aplicar a refatoração para remover `v` reescreve o laço para `total += getValue();` — incrementando `alpha` **10 vezes em vez de 1**! Portanto, coloque testes ao redor do código antes de refatorar sempre que possível e teste rigorosamente o `Extract Method` da ferramenta antes de usá-la sem testes.

Em **'Mock Objects'** (p. 47), Feathers reforça brevemente o Capítulo 3: ao quebrar dependências, você precisa de substitutos que forneçam os valores corretos nos testes, indicando `www.mockobjects.com` para bibliotecas gratuitas de mock.

### Princípio: Audite Ferramentas de Refatoração Automatizada Antes de Confiar Nelas Sem Testes
- **Regra:** Faça testes de sanidade em qualquer ferramenta de refatoração de IDE quanto a colisões na mesma classe/classe base e expressões com efeito colateral antes de usá-la em código legado sem testes; volte para edições manuais guiadas pelo compilador se as checagens falharem.
- **Por que vale:** Mesmo refatorações populares de IDEs podem violar silenciosamente a preservação de comportamento quando efeitos colaterais (como `alpha++` em `getValue()`) ou sobrescritas de herança passam sem checagem.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Credita Bill Opdyke (tese em C++) e John Brant & Don Roberts (Smalltalk Refactoring Browser, Univ. de Illinois) pela refatoração automatizada preservadora de comportamento (p. 45).
- Cita a definição de Refatoração de Martin Fowler (1999) na p. 45.
- Fornece dois testes de sanidade para Extract Method (nome duplicado na mesma classe e sobrescrita acidental de classe base) (p. 46).
- Demonstra o bug real de efeito colateral em Java `class A` (`alpha++` incrementado 10 vezes em vez de 1 ao fazer inline de `v = getValue()` em um laço de 10 iterações) no quadro 'Tests and Automated Refactoring' (pp. 46–47).
- Indica `www.mockobjects.com` para bibliotecas gratuitas de mock (p. 47).

**Inferência:**
- Esse mesmo aviso vale ainda mais fortemente para refatorações automatizadas por LLMs hoje: nunca assuma que uma 'refatoração' gerada por IA preservou efeitos colaterais sem testes automatizados rápidos.

*A listagem Java reproduz exatamente o exemplo `class A` de inline-temp inseguro de Feathers nas pp. 46–47.*

### Exemplo Prático (Criado): Como uma Ferramenta de 'Inline Temp' Quebra Silenciosamente Código com Efeito Colateral (Exemplo do Livro, pp. 46–47)
- **Cenário:** Um desenvolvedor usa a refatoração automatizada Inline Variable da IDE sobre `int v = getValue();` na classe Java `A` sem testes.
- **Implementação:** Como `getValue()` altera o campo `alpha++` ao retornar `12`, mover a chamada para dentro do laço de 10 iterações preserva `total` (`120`) mas muda silenciosamente `alpha` de `1` para `10`.

```text
// BEFORE: alpha incremented ONCE (alpha == 1, total == 120)
public class A {
    private int alpha = 0;
    private int getValue() { alpha++; return 12; }
    public void doSomething() {
        int v = getValue();
        int total = 0;
        for (int n = 0; n < 10; n++) { total += v; }
    }
}

// AFTER automated Inline Temp in >=2 Java tools: alpha incremented TEN TIMES (alpha == 10)!
    public void doSomething() {
        int total = 0;
        for (int n = 0; n < 10; n++) { total += getValue(); } // BUG: behavior NOT preserved!
    }
```

- **Resultado:** Prova que ferramentas de refatoração automatizada precisam ser auditadas e combinadas com testes unitários sempre que houver mutação de estado ou herança.

### Como Aplicar
1. Execute os dois testes de sanidade de Extract Method de Feathers (colisão na mesma classe + colisão com método da classe base) ao adotar uma nova IDE ou plugin.
2. Antes de aplicar Inline Temp ou refatorações similares em código sem testes, verifique se métodos chamados alteram estado ou geram efeitos colaterais.
3. Se a ferramenta falhar nas verificações de segurança, abandone suas refatorações automatizadas e use as práticas manuais seguras do Capítulo 23.
- **Onde usar:** Quebra de dependências pré-teste e extração em métodos monstros em IDEs de Java, C#, C++ ou TypeScript.
- **Quando NÃO usar:** Nunca assuma que um comando de refatoração automatizada é matematicamente infalível sem testes cobrindo efeitos colaterais.
- **Verificação:** O Extract Method automatizado rejeita colisões na mesma classe e na classe base, e testes unitários verificam o estado com efeitos colaterais após cada refatoração.

### Trade-Offs e Erros Comuns
- **Refatoração automatizada na IDE vs. edição manual antes de existirem testes?** Ferramentas auditadas de Extract Method economizam muito tempo e evitam erros de digitação em métodos monstros (Cap. 22), mas ferramentas com bugs corrompem o comportamento silenciosamente; confie apenas em operações comprovadas e verifique efeitos colaterais.
- [Erro comum] Pular testes unitários alegando 'só usei o menu de refatoração automatizada da IDE'.
- [Erro comum] Usar uma ferramenta de refatoração não auditada em hierarquias profundas de herança sem testar a detecção de sobrescrita da classe base.

### Links
- [extends] **legacy-code/monster-methods**: O Capítulo 22 divide explicitamente sua estratégia para métodos monstros entre 'Com Suporte Automatizado' vs. 'Desafio Manual' com base na fronteira de confiança deste capítulo.
- [extends] **legacy-code/safe-editing-without-tests**: O Capítulo 23 fornece as salvaguardas manuais exatas (Edição Hiperconsciente, Preservar Assinaturas, Apoiar-se no Compilador) quando não se pode confiar em ferramentas de refatoração.

- **Termos de busca:** automated refactoring tools Bill Opdyke Smalltalk Refactoring Browser John Brant Don Roberts Martin Fowler definition sanity checks base class override inline temp alpha++ getValue mockobjects.com

---

## §5.2 · Test Harnesses Unitários: Arquitetura xUnit em JUnit (Reflexão e setUp), CppUnitLite (Macros) e NUnit (Atributos .NET) (pp. 48–52)

> **Ideia simples:** Ferramentas caras de teste via GUI/web costumam frustrar porque UIs são voláteis e ficam distantes da lógica de negócio. Frameworks xUnit gratuitos (Smalltalk -> Java por Kent Beck e Erich Gamma) permitem escrever testes isolados e agrupáveis na própria linguagem de desenvolvimento — adaptando-se a cada ecossistema via reflexão por método + setUp/tearDown no JUnit, registro estático por macro TEST no CppUnitLite (para C++ sem reflexão) e atributos .NET no NUnit.

Feathers relata encontrar 4 a 5 times por ano que compraram ferramentas caras por licença para testar via GUI/web e se decepcionaram (p. 48): interfaces gráficas são voláteis, ficam longe da lógica real e dificultam diagnosticar falhas. Em contraste, as ferramentas mais eficazes são gratuitas — começando pelo **xUnit**, criado em Smalltalk por Kent Beck e portado para Java por Kent Beck e Erich Gamma. O xUnit tem três características centrais (p. 48): (1) programadores escrevem testes na mesma linguagem em que desenvolvem; (2) todos os testes rodam em isolamento; (3) testes podem ser agrupados em suítes para rodar e rerrodar sob demanda. (Embora pensado para testes unitários, o xUnit não limita o tamanho do teste.)

**JUnit (Java, pp. 49–50)**: Crie uma subclasse de `junit.framework.TestCase` com métodos `void testXXX()` (`FormulaTest`: `testEmpty`, `testDigit`; `EmployeeTest`: `setUp`, `testOvertime`, `testNormalPay`). Nos bastidores, o runner usa **reflexão** para encontrar cada método `testXXX()` e cria uma **instância completamente separada** da classe de teste para CADA método (por exemplo, dois objetos `FormulaTest` separados, impedindo contaminação de estado entre `testEmpty` e `testDigit`). Por que usar `setUp()` e `tearDown()` em vez do construtor da classe de teste (p. 50)? Dois motivos exatos: (1) como o runner instancia TODOS os objetos de teste antes de executá-los, adiar a alocação das fixtures para `setUp()` economiza bastante memória/recursos; (2) adiar para `setUp()` executa a preparação em um momento em que o runner consegue detectar e reportar erros de inicialização.

**CppUnitLite (C++, pp. 48, 50–52)**: O próprio Feathers escreveu o `CppUnit` original tentando espelhar o JUnit e esbarrou imediatamente na **falta de reflexão do C++** — exigindo registro manual tedioso em `EmployeeTest::suite()` via `TestCaller<EmployeeTest>`, além de declarações em header e definições em `.cpp`. Somado a isso, recebia e-mails quase diários de usuários cujos compiladores C++ legados não suportavam templates, STL ou exceções. Feathers criou então uma alternativa com macros usando idiomas de C e um subconjunto mínimo de C++ (`TEST(testNormalPay, Employee)` com `LONGS_EQUAL(400, employee->getPay())`), onde a macro `TEST` concatena os dois argumentos formando uma subclasse única e instancia um objeto **estático** que se auto-registra em uma lista estática ao carregar o programa. Inicialmente, Feathers decidiu NÃO publicá-lo porque o código interno da macro não era muito claro (entrando em conflito com seu esforço constante por código limpo); ele mudou de ideia ao ver o **`TestKit` para Microsoft do amigo Mike Hill** usar exatamente o mesmo truque de auto-registro estático no carregamento, o que o encorajou a remover recursos recentes de C++ (templates, STL, exceções) e lançar o **CppUnitLite** (pp. 51–52).

**NUnit (.NET, p. 52)**: Atende C#, VB.NET e demais linguagens .NET com funcionamento semelhante ao JUnit, com uma diferença marcante: usa **atributos .NET** — `<TestFixture()>` na classe e `<Test()>` em cada método de teste (mostrado em VB.NET `LogOnTest` herdando `Assertion`, com `MockDisplay` e `MockATMReader`, verificando `"Please Enter Card"` e `"MainMenu"`). Para outras linguagens, Feathers indica a seção Downloads de `www.xprogramming.com`, mantida por Ron Jeffries (p. 52).

### Princípio: Execute Testes xUnit Isolados na Própria Linguagem em Vez de Suítes Frágeis Só de GUI
- **Regra:** Adote o framework xUnit idiomático da sua linguagem (reflexão/atributos em runtimes gerenciados; macros leves de registro estático em C++ legado), alocando fixtures em setUp() em vez de construtores.
- **Por que vale:** Isolamento por método de teste, asserções na própria linguagem e requisitos mínimos de compilador em C++ removem atrito para que desenvolvedores escrevam e rodem testes continuamente.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Critica ferramentas caras por licença de GUI/web (UIs voláteis, má localização de erros) e lista os 3 recursos centrais do xUnit e seus criadores em Smalltalk/Java (Kent Beck e Erich Gamma) (p. 48).
- Explica a instanciação por método via reflexão no JUnit (`FormulaTest`, `EmployeeTest`) e os 2 motivos exatos para usar `setUp()`/`tearDown()` em vez de construtores (economia de recursos + relato de erros) (pp. 49–50).
- Explica por que substituiu seu próprio `CppUnit` (boilerplate de `TestCaller` + limites de compiladores com templates/STL/exceções) pelo `CppUnitLite` (inspirado no `TestKit` de Mike Hill), detalhando o auto-registro estático da macro `TEST(...)` e `LONGS_EQUAL` (pp. 48, 50–52).
- Mostra `LogOnTest` em VB.NET no NUnit com atributos `<TestFixture()>` / `<Test()>` e cita `www.xprogramming.com` de Ron Jeffries para outros ports xUnit (p. 52).

**Inferência:**
- Mesmo frameworks modernos como JUnit 5, xUnit.net, GoogleTest e Catch2 preservam exatamente a divisão arquitetural documentada por Feathers em 2004: reflexão/anotações na JVM/.NET versus auto-registro estático por macros em C++.

*O trecho poliglota abaixo reproduz exatamente as listagens de JUnit (pp. 49–50), CppUnitLite (p. 51) e NUnit em VB.NET (p. 52) de Feathers.*

### Exemplo Prático (Criado): xUnit em Três Runtimes: setUp() no JUnit, Macro TEST no CppUnitLite e Atributos NUnit em VB.NET (Exemplos do Livro, pp. 49–52)
- **Cenário:** Configurar testes unitários rápidos em bases Java, C++ legado (sem reflexão ou STL/templates modernos) e VB.NET no .NET.
- **Implementação:** Use `TestCase` + `setUp()` no JUnit para Java, `TEST(nome, classe)` + `LONGS_EQUAL` no CppUnitLite para C++ e atributos `<TestFixture()>` / `<Test()>` no NUnit para VB.NET.

```text
// 1. JUnit (pp. 49-50): separate instance per testXXX() via reflection; allocate in setUp()
public class EmployeeTest extends TestCase {
    private Employee employee;
    protected void setUp() {
        employee = new Employee("Fred", 0, 10);
        employee.addTimeCard(new TimeCard(new TDate(10, 10, 2000), 40));
    }
    public void testNormalPay() { assertEquals(400, employee.getPay()); }
}

// 2. CppUnitLite (p. 51): static macro self-registration avoids CppUnit TestCaller tedium
TEST(testNormalPay, Employee) {
    auto_ptr<Employee> employee(new Employee("Fred", 0, 10));
    LONGS_EQUAL(400, employee->getPay());
}

// 3. NUnit VB.NET (p. 52): attributes replace naming conventions
<TestFixture()> Public Class LogOnTest
    Inherits Assertion
    <Test()> Public Sub TestRunValid()
        Dim display As New MockDisplay()
        Dim reader As New MockATMReader()
        Dim logon As New LogOn(display, reader)
        logon.Run()
        AssertEquals("Please Enter Card", display.LastDisplayedText)
        AssertEquals("MainMenu", logon.GetNextTransaction().GetType.Name)
    End Sub
End Class
```

- **Resultado:** Oferece testes unitários gratuitos, isolados e nativos da linguagem em Java, C++ e .NET sem boilerplate manual de suítes nem ferramentas frágeis de GUI.

### Como Aplicar
1. Escolha o harness xUnit leve compatível com sua linguagem e compilador (ex.: evite exigir templates/exceções pesados em compiladores C++ antigos).
2. Coloque a criação de fixtures compartilhadas em `setUp()` e limpeza em `tearDown()` em vez do construtor da classe de teste.
3. Organize testes unitários rápidos em suítes sob demanda isoladas de testes lentos de UI/ponta a ponta.
- **Onde usar:** Ao instalar o primeiro test harness unitário em qualquer repositório legado Java, C++, C, C# ou VB.NET.
- **Quando NÃO usar:** Não invista pesado em ferramentas GUI de gravação e reprodução como rede primária de regressão antes de construir testes unitários.
- **Verificação:** Dois métodos de teste que alteram estado da fixture na mesma classe rodam totalmente independentes com zero dependência de ordem.

### Trade-Offs e Erros Comuns
- **CppUnit (port fiel do JUnit) vs. CppUnitLite (macros em subconjunto mínimo de C++)?** O CppUnit espelha a estrutura de classes do JUnit, mas impõe registro manual tedioso com `TestCaller` e quebra em compiladores antigos sem templates/STL/exceções; o CppUnitLite troca magia de macros por fluidez na escrita de testes e ampla portabilidade em compiladores legados.
- [Erro comum] Alocar objetos pesados de fixture dentro do construtor de um TestCase no JUnit em vez de `setUp()`, desperdiçando recursos antecipadamente e mascarando falhas de inicialização.
- [Erro comum] Depender exclusivamente de ferramentas caras de gravação/reprodução de GUI/web para detectar regressões de unidade.

### Links
- [extends] **legacy-code/working-with-feedback**: Expande diretamente o quadro 'Test Harnesses' do Capítulo 2 (p. 12) com implementações concretas de xUnit em Java, C++ e .NET.
- [extends] **legacy-code/test-code-organization**: O Capítulo 18 parte desses harnesses xUnit para definir convenções limpas de nomenclatura e localização de arquivos de teste.

- **Termos de busca:** unit testing harnesses xUnit Kent Beck Erich Gamma JUnit TestCase reflection setUp tearDown FormulaTest EmployeeTest CppUnit CppUnitLite TestCaller Mike Hill TestKit TEST LONGS_EQUAL NUnit TestFixture Test VB.NET LogOnTest xprogramming.com Ron Jeffries

---

## §5.3 · Test Harnesses Gerais: Tabelas HTML de Especificação Executáveis com FIT e Fitnesse em Wiki (pp. 53–54)

> **Ideia simples:** Enquanto o xUnit brilha em testes unitários de desenvolvedores, testes de cenários e integração com múltiplas classes pertencem a harnesses gerais como FIT (Ward Cunningham) e Fitnesse (Robert e Micah Martin). O FIT executa documentos HTML com tabelas de entrada/saída e colore células que passam de verde e as que falham de vermelho — transformando especificações vivas em testes executáveis compartilhados entre quem especifica e quem desenvolve.

Embora o xUnit consiga testar várias classes de uma vez, Feathers explica que testes mais amplos de cenários multiclasse e aceitação pertencem mais propriamente ao domínio do **FIT** e do **Fitnesse** (p. 53).

**Framework for Integrated Tests (FIT, p. 53)**: Desenvolvido por Ward Cunningham (`http://fit.c2.com`), o FIT permite escrever documentos legíveis sobre o sistema, embutir tabelas HTML com entradas e saídas esperadas e rodar essas páginas HTML diretamente como testes automatizados. O FIT lê o HTML de entrada, aciona um código fino customizado de fixture que exercita a aplicação e devolve o mesmo documento HTML — preservando todo o texto e as tabelas — mas colorindo as células de **verde** para valores que passaram e **vermelho** para valores que falharam (com resumo opcional).

A maior força do FIT é a **comunicação** entre quem especifica requisitos e quem desenvolve o software: especificadores escrevem documentos com testes embutidos (inicialmente vermelhos), desenvolvedores implementam os recursos até as tabelas ficarem verdes, e ambos mantêm uma visão viva e sempre atualizada do que o sistema realmente faz.

**Fitnesse (pp. 53–54)**: Essencialmente **FIT hospedado em um wiki** (`http://www.fitnesse.org`), desenvolvido principalmente por Robert Martin e Micah Martin (com participação inicial do próprio Feathers antes de se dedicar ao livro). O Fitnesse oferece páginas wiki hierárquicas com tabelas de teste executáveis individualmente ou em suítes para facilitar a colaboração em equipe — e, como todas as ferramentas de teste do Capítulo 5, é gratuito e mantido pela comunidade.

### Princípio: Combine Suítes xUnit de Desenvolvedores com Tabelas Vivas de Especificação (FIT / Fitnesse) para Cenários Multiclasse
- **Regra:** Use xUnit para feedback rápido e granular de classes/funções e use tabelas de especificação executáveis (FIT/Fitnesse) ao fixar cenários de negócio multiclasse compartilhados com stakeholders não programadores.
- **Por que vale:** Separar harnesses unitários de tabelas executáveis legíveis pelo negócio mantém tanto localização rápida de erros quanto clareza compartilhada de domínio sem misturar os dois propósitos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Credita Ward Cunningham pelo FIT (`http://fit.c2.com`): entrada HTML -> fixture fina de manipulação de tabela -> saída HTML com células verdes (passou) e vermelhas (falhou) + resumo opcional (p. 53).
- Destaca a ponte de comunicação do FIT entre especificadores e desenvolvedores (documentação viva e atualizada das capacidades) (p. 53).
- Descreve o Fitnesse (`http://www.fitnesse.org`) como FIT em wiki criado principalmente por Robert Martin e Micah Martin (com participação inicial de Feathers), suportando páginas hierárquicas e suítes gratuitamente (pp. 53–54).

**Inferência:**
- Ferramentas modernas de BDD / Specification by Example (Cucumber, SpecFlow, Concordion, Robot Framework) descendem diretamente do paradigma de especificação viva do FIT/Fitnesse apresentado aqui por Feathers.

*O blueprint de tabela abaixo é um exemplo criado originalmente ilustrando como uma tabela HTML FIT/Fitnesse mapeia regras legadas para células verdes/vermelhas.*

### Exemplo Prático (Criado): Tabela de Aceitação Executável FIT/Fitnesse Travando Regras Legadas de Precificação
- **Cenário:** Analistas de negócio e desenvolvedores divergem sobre como um motor legado de faturamento calcula descontos escalonados por tipo de cliente.
- **Implementação:** Escreva uma página wiki no Fitnesse com regras em prosa e uma tabela executável ligada a uma classe fixture fina; execute-a para travar o comportamento multiclasse (células verdes/vermelhas) antes de quebrar dependências internas para testes unitários.

```text
Fitnesse Wiki Page: BillingDiscountAcceptance
| DiscountFixture |
| customerTier | subtotal | expectedTotal() |
| standard     | 100.00   | 100.00 [GREEN]  |
| gold         | 500.00   | 450.00 [GREEN]  |
| enterprise   | 1000.00  | 850.00 [RED: got 900.00] |
```

- **Resultado:** Cria uma especificação compartilhada e executável no nível de cenário enquanto desenvolvedores decompõem as classes internas sob xUnit.

### Como Aplicar
1. Reserve FIT/Fitnesse (ou ferramentas modernas orientadas a tabelas) para fluxos de domínio multiclasse onde stakeholders de negócio colaboram nos exemplos.
2. Mantenha as classes fixture finas para que a lógica de negócio permaneça nas classes de produção testáveis com xUnit.
3. Execute suítes de aceitação separadamente do ciclo rápido de testes unitários dos desenvolvedores.
- **Onde usar:** Fixação de cenários de alto nível envolvendo várias classes legadas e alinhamento entre analistas de negócio e desenvolvedores.
- **Quando NÃO usar:** Não substitua testes unitários rápidos por tabelas FIT/Fitnesse — tabelas de alto nível não substituem localização de erros sub-10ms por classe.
- **Verificação:** Stakeholders conseguem ler diretamente a tabela HTML/wiki e ver o status verde/vermelho sem ler código-fonte de produção.

### Trade-Offs e Erros Comuns
- **xUnit para testes de integração multiclasse vs. tabelas wiki FIT/Fitnesse?** O xUnit dispensa camada extra de fixture e fica puramente em código para desenvolvedores; FIT/Fitnesse adiciona um pequeno adaptador de fixture, mas destrava colaboração direta com o negócio e documentação viva.
- [Erro comum] Colocar lógica de negócio dentro das classes fixture do FIT em vez de nas classes de domínio de produção.
- [Erro comum] Usar tabelas de aceitação multiclasse como único ciclo de feedback durante refatorações granulares em código legado.

### Links
- [extends] **legacy-code/working-with-feedback**: Cumpre o papel de 'Testes de Nível Mais Alto' do Capítulo 2 (p. 14) mostrando como FIT/Fitnesse trava cenários multiclasse junto ao xUnit.
- [extends] **ai-engineering/evaluation-methodology**: Espelha a separação no AIE entre avaliações de componente para desenvolvedores e conjuntos dourados/rubricas alinhados com o negócio.

- **Termos de busca:** general test harnesses FIT Framework for Integrated Tests Ward Cunningham HTML tables green red cells Fitnesse wiki Robert Martin Micah Martin hierarchical suites

---

## Todas as 0 Figuras Inspecionadas (Redesenhos Originais)

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] OpenRewrite v8.x (Documentação e Releases até 2026): Receitas de Refatoração em Lossless Semantic Tree (LST) Preservando Formatação em Repositórios Inteiros (2026-12-30)
- **Fonte primária:** https://docs.openrewrite.org/ (OpenRewrite & Moderne Open-Source Maintainers · OpenRewrite Official Documentation & GitHub Release Stream)
- **O que mudou:** O OpenRewrite amadureceu em 2025–2026 como motor padrão de refatoração automatizada operando sobre Lossless Semantic Trees (LSTs) com tipagem completa em Java, Kotlin, Groovy, Python, TypeScript, YAML, XML e builds Maven/Gradle — executando atualizações determinísticas preservando formatação (JUnit 4 -> 5, Spring Boot, Java 8 -> 21/25) e migrações de API em milhares de repositórios.
- **Relação com o Cap. 5:** Atualiza os Capítulos 5, 21 e 23: expande enormemente o modelo de refatoração segura de IDE única do Cap. 5 para receitas determinísticas em nível de repositório inteiro preservando assinaturas e tipos, embora testes continuem essenciais para mudanças comportamentais.
- **Ação prática:** Execute receitas determinísticas do OpenRewrite em PRs puramente mecânicos antes de editar manualmente ao atualizar frameworks legados, APIs obsoletas ou runners de teste em grandes repositórios.

### [UPDATES] JUnit Framework r6.1.3 (Ago 2026) e Catch2 v3.16.1 (Out 2026): Arquiteturas de Anotações/Extensões, Testes Parametrizados e Descoberta Moderna em C++ (2026-08-07)
- **Fonte primária:** https://github.com/junit-team/junit-framework/releases/tag/r6.1.3 (JUnit Team & Catch2 Maintainers (Martin Hořeňovský et al.) · JUnit Framework Release r6.1.3 (paired with Catch2 Release v3.16.1))
- **O que mudou:** O JUnit evoluiu do JUnit 3 do Cap. 5 (`extends TestCase`, prefixo `test*`, `try/fail/catch`) passando pelo JUnit 5 até o JUnit Framework 6 (`r6.1.3`, ago 2026) com `@Test`, `@ParameterizedTest`, `assertThrows`, extensões `@ExtendWith` e execução paralela; em C++, o Catch2 `v3.16.1` (out 2026) superou o CppUnitLite com `REQUIRE(a == b)` decomposto, `SECTION`s aninhadas e biblioteca compilada para builds rápidos.
- **Relação com o Cap. 5:** Atualiza o Capítulo 5: substitui a mecânica de frameworks de 2004 (herança JUnit 3, macros CppUnitLite, FIT) mantendo totalmente intactas as quatro regras de velocidade/isolamento de testes unitários de Feathers (<100ms, zero banco/rede/disco/ambiente).
- **Ação prática:** Adote JUnit 5/6 (`@ParameterizedTest`, `assertThrows`) na JVM e Catch2 v3 (biblioteca compilada, não header-only) em C++ para maximizar o feedback sub-segundo do Cap. 2 e o tempo de build do Cap. 7.
