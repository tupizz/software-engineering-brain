# WELC Capítulo 4: O Modelo de Costuras (Seams)

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 29–44 (PDF 52–67)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch04-the-seam-model
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 11/18 extracted

> **Resumo direto:** Deixar de ver programas como 'uma enorme folha de texto' e enxergá-los como coleções de Costuras (Seams) transforma a forma de testar código legado em qualquer linguagem. Uma costura é um lugar onde você pode alterar o comportamento do programa sem editar naquele lugar, e toda costura tem um Ponto de Habilitação onde se decide entre o comportamento de produção e o de teste. Cada etapa do pipeline de build expõe tipos distintos de costuras — Pré-processamento (macros e #include em C/C++), Link (classpath em Java e linkers em C/C++) e Objeto (despacho polimórfico) — sendo as Costuras de Objeto fortemente preferidas em linguagens OO por serem explícitas e sustentáveis.

## §4.1 · De 'Uma Enorme Folha de Texto' para Costuras: Alterando Comportamento Sem Editar o Ponto de Chamada (CAsyncSslRec) (pp. 29–33)

> **Ideia simples:** Linguagens de programação raramente oferecem suporte nativo a testes, e encarar o código como uma listagem impressa monolítica ('uma enorme folha de texto') faz cada edição parecer frágil. Definir uma Costura (Seam) — um ponto onde o comportamento pode ser alterado sem editar naquele local — permite neutralizar uma dependência global problemática como `PostReceiveError` dentro de `CAsyncSslRec::Init()` mantendo `Init()` intacto.

Feathers abre o Capítulo 4 observando que linguagens de programação em geral não oferecem suporte direto a testes; as únicas formas de obter código facilmente testável são escrever testes junto com o desenvolvimento ou projetar explicitamente para testabilidade (algo raro na prática). Para dar aos leitores um modelo mental que funciona até em linguagens desconhecidas, ele apresenta o Modelo de Costuras (p. 29).

Em 'Uma Enorme Folha de Texto' ('A Huge Sheet of Text', pp. 29–30), Feathers lembra de compilar remotamente em um DEC VAX na faculdade (onde cada compilação descontava créditos da conta semestral) e ir à sala da impressora examinar listagens em papel. A maioria dos programadores ainda age como estudiosos editando um texto frágil: mudar uma linha pode mudar o sentido inteiro. Crucialmente, Feathers desmonta o otimismo acadêmico sobre modularidade: o reúso independente de pequenas peças raramente acontece na prática ('reúso é difícil') porque peças aparentemente independentes dependem umas das outras de formas sutis; além disso, isolar classes individuais de projetos existentes para testes unitários obriga a quebrar muitas dependências independentemente de quão 'bom' o design supostamente seja — transformando radicalmente sua própria noção de bom design (p. 30).

Em 'Costuras' ('Seams', pp. 30–33), Feathers apresenta o método C++ `bool CAsyncSslRec::Init()`, que destrava `m_smutex`, incrementa `m_nSslRefCount`, libera `m_hSslDll1`/`m_hSslDll2`, checa `if (!m_bFailureSent)` para chamar a função global `PostReceiveError(SOCKETCALLBACK, SSL_FAILURE)` e carrega/inicializa `syncesel1.dll` e `syncesel2.dll`. Queremos rodar `Init()` em teste SEM acionar o subsistema problemático atrás de `PostReceiveError`, mantendo a chamada intacta em produção — sem editar `Init()`.

Feathers crava a definição canônica em quadro (p. 31, repetida na p. 36): 'Costura (Seam): Uma costura é um lugar onde você pode alterar o comportamento do seu programa sem editar naquele lugar.' Para explorar uma costura em `PostReceiveError` em `CAsyncSslRec`, adicionamos `virtual void PostReceiveError(UINT type, UINT errorcode);` em `CAsyncSslRec`, delegando à função global pelo operador de escopo `::PostReceiveError(type, errorcode);` (preservando produção), e criamos a subclasse de teste `TestingAsyncSslRec : public CAsyncSslRec` sobrescrevendo `PostReceiveError` com corpo vazio. Instanciar `TestingAsyncSslRec` nos testes anula o efeito colateral sem alterar um único caractere de `CAsyncSslRec::Init()` — uma Costura de Objeto!

### Princípio: Pense em Costuras (Seams) em Vez de uma Folha de Texto
- **Regra:** Nunca insira condicionais de teste (`if (inTest)`) dentro de métodos de produção; localize ou introduza uma Costura (Seam) onde o comportamento possa ser substituído externamente mantendo idêntico o corpo do método de produção.
- **Por que vale:** Manter o código-fonte idêntico entre teste e produção garante que os testes exercitem a lógica real de produção enquanto contornam dependências tóxicas com segurança.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Relata compilações remotas no DEC VAX e listagens em papel para explicar a visão limitante de software como 'uma enorme folha de texto' (pp. 29–30).
- Apresenta o método C++ completo `CAsyncSslRec::Init()` chamando a global `PostReceiveError(SOCKETCALLBACK, SSL_FAILURE)` e define Seam: 'um lugar onde você pode alterar o comportamento no seu programa sem editar naquele lugar' (pp. 30–31).
- Demonstra envolver a chamada global com `virtual void PostReceiveError(UINT, UINT)` delegando via `::PostReceiveError(...)` e sobrescrevendo-a em `TestingAsyncSslRec` sem alterar `Init()` (pp. 31–33).

**Inferência:**
- Essa manobra em `CAsyncSslRec` é o arquétipo concreto de `Subclass and Override Method` (p. 401) combinado com `Extract and Override Call` (p. 348) no Capítulo 25.

*A listagem C++ abaixo reproduz exatamente a transformação CAsyncSslRec / TestingAsyncSslRec de Feathers nas pp. 30–32.*

### Exemplo Prático (Criado): Neutralizando a Global PostReceiveError em CAsyncSslRec::Init() Sem Editar Init() (Exemplo do Livro, pp. 30–32)
- **Cenário:** CAsyncSslRec::Init() chama a função global PostReceiveError(SOCKETCALLBACK, SSL_FAILURE), que aciona um subsistema externo impossível de testar.
- **Implementação:** Adicione um método virtual PostReceiveError(UINT, UINT) em CAsyncSslRec delegando via ::PostReceiveError(type, errorcode), e então crie TestingAsyncSslRec sobrescrevendo-o como no-op para que Init() execute intacto nos testes.

```text
// Production class adds virtual wrapper delegating to global ::PostReceiveError
class CAsyncSslRec {
    virtual void PostReceiveError(UINT type, UINT errorcode);
};
void CAsyncSslRec::PostReceiveError(UINT type, UINT errorcode) {
    ::PostReceiveError(type, errorcode); // C++ global scope operator preserves production behavior
}

// Test subclass exploits the Object Seam without editing CAsyncSslRec::Init()
class TestingAsyncSslRec : public CAsyncSslRec {
    virtual void PostReceiveError(UINT type, UINT errorcode) {}
};
```

- **Resultado:** Silencia o subsistema global problemático nos testes unitários mantendo CAsyncSslRec::Init() idêntico byte a byte entre produção e teste.

### Como Aplicar
1. Identifique a chamada problemática exata dentro do método que deseja testar (o local da costura).
2. Confirme que manterá o código-fonte do método chamador idêntico em teste e produção.
3. Escolha uma costura (Objeto, Link ou Pré-processamento) e localize seu ponto de habilitação para trocar o comportamento fora do método chamador.
- **Onde usar:** Qualquer método legado que chame funções globais, utilitários estáticos, drivers de hardware ou colaboradores impossíveis de instanciar.
- **Quando NÃO usar:** Nunca distorça o conceito de costura inserindo `if (isTestMode)` diretamente na lógica de produção.
- **Verificação:** O método sob teste contém zero desvios exclusivos de teste e executa o comportamento alternativo estritamente pelo ponto de habilitação externo.

### Trade-Offs e Erros Comuns
- **Adicionar método virtual delegador vs. editar `Init()` diretamente com flags de teste?** Flags de teste dentro de `Init()` poluem a lógica de produção e arriscam divergência comportamental; um delegador virtual preserva `Init()` intacto e isola a costura de forma limpa na subclasse de teste.
- [Erro comum] Inserir flags `if (TESTING_MODE)` diretamente em métodos de produção em vez de usar uma costura real.
- [Erro comum] Assumir que 'bom design OO modular' garante facilidade de teste sem verificar costuras e pontos de habilitação reais.

### Links
- [extends] **legacy-code/dependency-breaking-techniques**: As 24 técnicas de quebra de dependências do Capítulo 25 são sistematicamente organizadas em torno da criação e exploração das costuras definidas neste capítulo.
- [extends] **pragmatic-programmer/decoupling-orthogonality**: Operacionaliza a ortogonalidade em sistemas existentes emaranhados mostrando como costuras separam dependências não ortogonais com segurança.

- **Termos de busca:** huge sheet of text DEC VAX seam definition alter behavior without editing in that place CAsyncSslRec Init PostReceiveError TestingAsyncSslRec scoping operator

---

## §4.2 · Costuras de Pré-processamento (Macros e #include em C/C++) e a Definição de Pontos de Habilitação (pp. 33–36)

> **Ideia simples:** Cada etapa que transforma texto de programa em código executável expõe costuras diferentes. Em C e C++, o pré-processador de macros roda ANTES da compilação — permitindo que `#include "localdefs.h"` com `#ifdef TESTING` redefina uma chamada direta de banco como `db_update` em uma macro de sensoriamento sem tocar em `account_update`. Aqui a chamada `db_update` é a costura, e a diretiva `#define TESTING` é seu Ponto de Habilitação.

Para descobrir sistematicamente todos os tipos de costuras entre linguagens, Feathers examina cada etapa que transforma texto-fonte em código executável (p. 33). Antes da compilação, C e C++ executam um pré-processador de macros. Embora programadores critiquem com razão o abuso de macros e compilação condicional aninhada em produção (`#ifdef DEBUG` / `#ifndef WINDOWS`, p. 34) — pois isso obriga a manter vários programas no mesmo código-fonte e macros fazem substituição textual bruta que oculta bugs sutis —, Feathers mostra que o pré-processador viabiliza testes concisos no CppUnitLite (`TEST(getBalance, Account)` expandindo para uma subclasse `AccountgetBalanceTest`, pp. 33–34) e fornece Costuras de Pré-processamento vitais para testar código legado em C/C++.

No exemplo concreto em C de Feathers (pp. 34–36), `account_update(int account_no, struct DHLSRecord *record, int activated)` chama `extern int db_update(int, struct DFHLItem *)` até duas vezes (atualizando `record->item` ou `record->backup_item` quando `activated`, e depois atualizando `MASTER_ACCOUNT`). Como `db_update` fala direto com o banco, não conseguimos sensoriar o comportamento de `account_update`.

Adicionando um único `#include "localdefs.h"` acima de `account_update` e colocando em `localdefs.h` um bloco `#ifdef TESTING` que declara `struct DFHLItem *last_item = NULL; int last_account_no = -1;` e `#define db_update(account_no, item) {last_item = (item); last_account_no = (account_no);}`, o pré-processador substitui as chamadas de `db_update` por atribuições de sensoriamento antes da compilação — mantendo `account_update` idêntico nos builds de produção e teste!

Na p. 36, Feathers repete a definição de Costura e introduz seu conceito gêmeo inseparável em quadro de destaque: 'Ponto de Habilitação (Enabling Point): Toda costura tem um ponto de habilitação, um lugar onde você pode tomar a decisão de usar um comportamento ou outro.' Como o código no local da costura (`account_update`) deve ser idêntico em produção e teste, a decisão acontece em outro ponto: nessa costura de pré-processamento, o ponto de habilitação é a definição de pré-processador `TESTING`.

### Princípio: Toda Costura Exige um Ponto de Habilitação Explícito Fora do Código Sob Teste
- **Regra:** Em bases C/C++ sem polimorfismo OO, use costuras de pré-processamento (`#include` + `#ifdef TESTING`) com parcimônia para interceptar chamadas pervasivas de bibliotecas C ou banco mantendo intacta a função alvo.
- **Por que vale:** Uma costura sem ponto de habilitação não consegue alternar comportamento; costuras de pré-processamento compensam o modelo rígido de compilação de C/C++ quando costuras de objeto mais limpas não estão disponíveis.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Mostra a expansão da macro `TEST(getBalance, Account)` do CppUnitLite e o contraexemplo aninhado `#ifdef DEBUG / #ifndef WINDOWS` (pp. 33–34).
- Percorre o código C `account_update` / `db_update` interceptado via `#include "localdefs.h"` e macro `#ifdef TESTING` capturando `last_item` e `last_account_no` (pp. 34–36).
- Define Ponto de Habilitação no quadro de destaque: 'Toda costura tem um ponto de habilitação, um lugar onde você pode tomar a decisão de usar um comportamento ou outro' — identificando `TESTING` como ponto de habilitação (p. 36).

**Inferência:**
- Em costuras de pré-processamento com `localdefs.h` em C/C++, lembre que `#define` vale apenas na unidade de tradução onde o header é incluído — tornando-o mais seguro que macros globais se restrito a um único arquivo `.c` legado.

*A listagem em C abaixo reproduz exatamente a costura de pré-processamento `account_update` e `localdefs.h` de Feathers nas pp. 34–35.*

### Exemplo Prático (Criado): Interceptando Chamadas C db_update via Costura de Pré-processamento localdefs.h (Exemplo do Livro, pp. 34–36)
- **Cenário:** A função C legada account_update() faz chamadas diretas para extern int db_update(int, struct DFHLItem *) falando com um banco de dados real.
- **Implementação:** Insira `#include "localdefs.h"` antes de account_update() e defina db_update como macro de sensoriamento protegida por `#ifdef TESTING` em localdefs.h. Compilar com `-DTESTING` ativa o ponto de habilitação sem alterar account_update().

```text
// Production C file (unchanged inside account_update!)
#include <DFHLItem.h>
#include <DHLSRecord.h>
extern int db_update(int, struct DFHLItem *);
#include "localdefs.h"
void account_update(int account_no, struct DHLSRecord *record, int activated) {
    if (activated) {
        if (record->dateStamped && record->quantity > MAX_ITEMS) db_update(account_no, record->item);
        else db_update(account_no, record->backup_item);
    }
    db_update(MASTER_ACCOUNT, record->item);
}

// localdefs.h — Seam = db_update calls | Enabling Point = #define TESTING
#ifdef TESTING
struct DFHLItem *last_item = NULL;
int last_account_no = -1;
#define db_update(account_no, item) { last_item = (item); last_account_no = (account_no); }
#endif
```

- **Resultado:** Substitui atualizações reais no banco por variáveis de sensoriamento em memória no pré-processamento sem editar account_update().

### Como Aplicar
1. Confirme que você está em C/C++ e que nenhuma costura de objeto mais limpa (ou ponteiro de função) é prática no momento.
2. Inclua um header local de costura (ex.: `localdefs.h`) logo após as declarações externas no arquivo `.c`/`.cpp` alvo.
3. Proteja as macros de substituição de sensoriamento sob `#ifdef TESTING` e documente a flag `-DTESTING` como ponto de habilitação.
- **Onde usar:** Módulos legados em C e C++ fortemente acoplados a bibliotecas C globais, APIs do sistema operacional ou rotinas de banco.
- **Quando NÃO usar:** Evite usar costuras de pré-processamento em ramificações de produção ou quando Costuras de Objeto estiverem facilmente disponíveis em C++ orientado a objetos.
- **Verificação:** O build de produção compila sem `TESTING` (chamando o `db_update` real), enquanto o build de teste compila com `-DTESTING` e sensoria os argumentos exatos.

### Trade-Offs e Erros Comuns
- **Costura de pré-processamento (macro `#define`) vs. Costura de Link vs. Costura de Objeto em C/C++?** Costuras de pré-processamento exigem quase zero mudança estrutural em funções C legadas, mas dependem de substituição textual invisível que pode mascarar bugs e prejudicar a leitura; reserve-as para dependências C pervasivas onde costuras OO não existem.
- [Erro comum] Aninhar `#ifdef DEBUG` / `#ifndef WINDOWS` em lógica de produção, criando vários programas difíceis de manter no mesmo arquivo.
- [Erro comum] Esquecer de isolar substituições de teste sob `#ifdef TESTING`, vazando efeitos colaterais de macro para produção.

### Links
- [extends] **legacy-code/non-oo-legacy-code**: O Capítulo 19 expande costuras de pré-processamento (`#ifdef TESTING` e `localdefs.h`) junto com ponteiros de função para bases legadas em C procedural.
- [extends] **legacy-code/dependency-breaking-techniques**: As técnicas `Text Redefinition` (p. 412) e `Definition Completion` (p. 337) do Capítulo 25 complementam costuras de pré-processamento em ambientes interpretados e C/C++.

- **Termos de busca:** preprocessing seams macro preprocessor C C++ TEST LONGS_EQUAL ifdef DEBUG account_update db_update localdefs.h TESTING enabling point definition

---

## §4.3 · Costuras de Link: Substituição Dinâmica de Classpath (Java FitFilter) e Stubs/Filas de Sensoriamento no Linker Estático (C++ CrossPlaneFigure) (pp. 36–40)

> **Ideia simples:** Linkers resolvem referências entre arquivos dinamicamente (como o `classpath` do Java localizando `fit.Parse` para `FitFilter`) ou estaticamente após a compilação (como scripts de build em C/C++ linkando uma biblioteca stub de teste para uma biblioteca gráfica CAD em `CrossPlaneFigure::rerender()`). Costuras de link brilham em interfaces 'tell' e suportam sensoriamento via filas de gravação — mas como seu ponto de habilitação vive fora do texto do programa em scripts de build/deploy, as diferenças entre teste e produção precisam ser óbvias.

A compilação raramente é a etapa final do build: compiladores emitem código-objeto ou bytecode com referências a outros arquivos que linkers resolvem em um programa completo (linker estático separado em C/C++; resolução via classpath por baixo dos panos em Java/JVM, pp. 36–37). Explorar essa etapa gera uma Costura de Link (Link Seam).

Costura de Link Dinâmica em Java (pp. 37–38): Feathers mostra `package fitnesse; public class FitFilter` importando `fit.Parse` e `fit.Fixture`, onde `process()` faz `tables = new Parse(input); fixture.doTables(tables);`. Colocando uma classe `fit.Parse` alternativa em outro diretório e alterando a variável `classpath` nos testes, trocamos `Parse` sem tocar em `FitFilter`. Feathers destaca em quadro (p. 38): **Onde está a costura?** `Na chamada new Parse no método process.` **Onde está o ponto de habilitação?** `No classpath.`

Costura de Link Estática em C++ (pp. 38–40): Imagine uma aplicação CAD onde `CrossPlaneFigure::rerender()` está repleto de chamadas diretas a uma biblioteca gráfica de terceiros (`drawText(...)`, `drawLine(...)`). Conferir desenhos visualmente na tela é lento e sujeito a erro. Em vez disso, crie uma biblioteca de teste com funções stub e ajuste o script de build/makefile para linkar essa biblioteca nos testes. Para Separação pura, stubs podem ser vazios (`void drawLine(...) {}`) ou retornar códigos padrão de sucesso (`int getStatus() { return FLAG_OKAY; }`). Feathers explica por que bibliotecas gráficas combinam tanto com Costuras de Link (p. 39): são quase inteiramente **interfaces 'tell'** (você manda fazer algo) em vez de **interfaces 'ask'** (que pedem dados complexos onde valores padrão raramente servem).

Costuras de Link também suportam **Sensoriamento** (pp. 39–40): adicione uma estrutura de gravação em memória como `std::queue<GraphicsAction> actions;` na biblioteca fake (`drawLine` registra `GraphicsAction(LINE_DRAW, firstX, firstY, secondX, secondY)`) e valide contagens e coordenadas em CppUnitLite (`TEST(simpleRender, Figure)` verificando `LONGS_EQUAL(5, actions.size())`, `LABEL_DRAW`, coordenadas `0, 0, text.size()`). Comece sempre pelo esquema de sensoriamento mais simples necessário.

Aviso operacional crítico — quadro 'Usage Tip' (p. 40): Como o ponto de habilitação de uma costura de link está SEMPRE fora do texto do programa (em scripts de build, makefiles, classpath ou deploy), é fácil passar despercebido. Logo: **'Se você usar costuras de link, certifique-se de que a diferença entre os ambientes de teste e produção seja óbvia.'**

### Princípio: Reserve Costuras de Link para Bibliotecas de Terceiros Pervasivas ('Tell') e Torne Óbvias as Fronteiras de Build
- **Regra:** Quando uma base está repleta de chamadas diretas a uma biblioteca gráfica/SO/rede de terceiros, substitua-a por uma biblioteca stub ou fila de gravação via linker ou classpath — mantendo visivelmente separadas as configurações de build de teste e produção.
- **Por que vale:** Costuras de link rompem centenas de chamadas embutidas de uma vez sem editar o código-fonte, mas truques invisíveis de build/classpath podem causar confusão catastrófica se stubs de teste vazarem para produção.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Explica resolução dinâmica (classpath Java) e estática (linker C/C++) e apresenta `fitnesse.FitFilter` chamando `new Parse(input)` (costura = `new Parse` em `process()`; ponto de habilitação = `classpath`) (pp. 36–38).
- Apresenta C++ `CrossPlaneFigure::rerender()` chamando `drawText`/`drawLine`, stubs vazios + `FLAG_OKAY`, a distinção entre interfaces 'tell' vs. 'ask' e sensoriamento com `std::queue<GraphicsAction> actions` em `TEST(simpleRender, Figure)` (pp. 38–40).
- Emite o quadro 'Usage Tip': torne óbvia a diferença entre ambientes de teste e produção porque o ponto de habilitação da costura de link fica fora do código-fonte (p. 40).

**Inferência:**
- Mocking de módulos em JavaScript/Node (remapeamento de caminhos no Jest/Vitest) e LD_PRELOAD no Linux são Costuras de Link dinâmicas modernas sujeitas exatamente ao mesmo aviso 'Usage Tip' de Feathers.

*O blueprint abaixo reproduz exatamente as costuras de link Java FitFilter (p. 37) e a fila de sensoriamento C++ CrossPlaneFigure (pp. 38–40) de Feathers.*

### Exemplo Prático (Criado): Costura de Classpath em Java FitFilter e Fila de Sensoriamento C++ CrossPlaneFigure (Exemplos do Livro, pp. 37–40)
- **Cenário:** Caso A: Java FitFilter chama diretamente `new Parse(input)`. Caso B: a classe CAD C++ CrossPlaneFigure::rerender() invoca diretamente drawText() e drawLine() da biblioteca gráfica.
- **Implementação:** Caso A: troque `fit.Parse` no `classpath` de teste (ponto de habilitação) sem mexer em `FitFilter.process()`. Caso B: linke uma biblioteca gráfica de teste gravando entradas `GraphicsAction` em `std::queue<GraphicsAction> actions` e verifique-as em `TEST(simpleRender, Figure)`.

```text
// Case A (Java Dynamic Link Seam, pp. 37-38):
//   Seam = `new Parse(input)` inside FitFilter.process()
//   Enabling Point = JVM classpath (points to test fit.Parse directory during tests)

// Case B (C++ Static Link Seam + Sensing Queue, pp. 39-40):
std::queue<GraphicsAction> actions;
void drawLine(int firstX, int firstY, int secondX, int secondY) {
    actions.push_back(GraphicsAction(LINE_DRAW, firstX, firstY, secondX, secondY));
}
TEST(simpleRender, Figure) {
    std::string text = "simple";
    Figure figure(text, 0, 0);
    figure.rerender();
    LONGS_EQUAL(5, actions.size());
    GraphicsAction action = actions.pop_front();
    LONGS_EQUAL(LABEL_DRAW, action.type);
}
```

- **Resultado:** Permite sensoriamento automatizado e determinístico da lógica de renderização em uma base CAD sem editar centenas de chamadas gráficas nem inspecionar telas manualmente.

### Como Aplicar
1. Verifique se a biblioteca de terceiros está espalhada por muitos arquivos e é predominantemente uma interface 'tell'.
2. Crie uma biblioteca fake claramente nomeada só para testes (ex.: `libgraphics_test.a` ou pasta `test-stubs/` no classpath) com stubs ou fila de sensoriamento.
3. Mantenha alvos de linkagem/classpath de teste e produção inconfundivelmente separados nos makefiles/scripts de build para que stubs nunca cheguem à produção.
- **Onde usar:** Chamadas pervasivas de bibliotecas gráficas, de telemetria, hardware ou C espalhadas por uma base legada.
- **Quando NÃO usar:** Evite Costuras de Link para interfaces 'ask' que exijam retornos ricos por teste ou quando uma Costura de Objeto explícita estiver facilmente disponível.
- **Verificação:** Scripts de build rotulam claramente os alvos de linkagem de teste vs. produção e a fila de sensoriamento é limpa entre testes.

### Trade-Offs e Erros Comuns
- **Costura de Link (biblioteca stub 'tell') vs. encapsular cada chamada de terceiros em um adaptador OO logo de início?** Uma Costura de Link coloca dependências pervasivas sob teste rapidamente sem tocar em centenas de chamadas, enquanto um adaptador OO é mais explícito e sustentável no longo prazo — use Costuras de Link para obter cobertura inicial e migre para Costuras de Objeto conforme o código evolui.
- [Erro comum] Esconder sobrescritas de classpath ou linker em scripts obscuros de forma que os ambientes de teste e produção pareçam enganosamente idênticos.
- [Erro comum] Construir uma fila global de sensoriamento excessivamente complexa logo no início em vez de começar com a estrutura mais simples necessária.

### Links
- [extends] **legacy-code/dependency-breaking-techniques**: A técnica `Link Substitution` (p. 377) do Capítulo 25 traz a receita passo a passo formal para as costuras de link estáticas e dinâmicas introduzidas aqui.
- [extends] **legacy-code/library-dependencies**: Os Capítulos 14–15 explicam como parar de espalhar chamadas diretas a bibliotecas/APIs de terceiros para precisar de menos Costuras de Link no futuro.

- **Termos de busca:** link seams dynamic linking classpath FitFilter fit.Parse fit.Fixture static linking CrossPlaneFigure rerender drawText drawLine tell interface ask interface GraphicsAction usage tip

---

## §4.4 · Costuras de Objeto (Hierarquia Cell, Não-Costura vs. Parametrizada vs. Static-para-Protected em CustomSpreadsheet) e Síntese dos Três Tipos (pp. 40–44)

> **Ideia simples:** Em linguagens OO, uma chamada como `cell.Recalculate()` não define sozinha qual implementação será executada — tornando-a uma Costura de Objeto SE E SOMENTE SE houver um ponto de habilitação (como parâmetro do método ou método protected sobrescrevível). Um `new FormulaCell(...)` inline NÃO tem ponto de habilitação e NÃO é costura, enquanto até um auxiliar `private static` vira Costura de Objeto removendo `static` e tornando-o `protected`. Em código OO, prefira sempre Costuras de Objeto sobre Link e Pré-processamento.

Costuras de objeto são as mais úteis em linguagens orientadas a objetos porque uma chamada de método OO (`cell.Recalculate();`) não fixa qual corpo de método será executado — podendo despachar para `ValueCell.Recalculate()` ou `FormulaCell.Recalculate()` sob `{abstract} Cell` (Figura 4.1, p. 41). Se podemos variar qual `Recalculate` executa sem editar a linha `cell.Recalculate();`, essa chamada é uma Costura de Objeto.

Feathers refina o conceito com TRÊS exemplos progressivos em Java com `CustomSpreadsheet::buildMartSheet` (pp. 41–43): (1) **NÃO é Costura de Objeto (p. 41)**: `buildMartSheet()` cria `Cell cell = new FormulaCell(this, "A1", "=A2+A3");` e depois chama `cell.Recalculate();` no mesmo método. Por que `cell.Recalculate()` NÃO é costura? Porque NÃO existe ponto de habilitação — o tipo concreto `FormulaCell` está fixado dentro de `buildMartSheet()`, impedindo alterá-lo sem editar o método. (2) **Costura de Objeto via Parâmetro (p. 42)**: Mudar a assinatura para `buildMartSheet(Cell cell)` transforma `cell.Recalculate()` em Costura de Objeto cujo ponto de habilitação é a **lista de argumentos de `buildMartSheet`** — testes passam qualquer subclasse/fake de `Cell`. (3) **Caso Sutil — Auxiliar `private static` É uma Costura (pp. 42–43)**: Suponha que `buildMartSheet(Cell cell)` chame `Recalculate(cell);` sendo `private static void Recalculate(Cell cell)` na própria `CustomSpreadsheet`. Essa chamada em `buildMartSheet` é uma costura? **SIM!** Não precisamos editar `buildMartSheet`: removemos `static`, trocamos `private` por `protected` e criamos `TestingCustomSpreadsheet extends CustomSpreadsheet` sobrescrevendo `protected void Recalculate(Cell cell)`!

Feathers fecha o Capítulo 4 voltando a `CAsyncSslRec::Init()` e mostrando que TODOS OS TRÊS tipos de costura existem na única linha `PostReceiveError(SOCKETCALLBACK, SSL_FAILURE)` (pp. 43–44): (1) **Costura de Link**: biblioteca stub para a global `PostReceiveError` (ponto de habilitação = makefile ou configuração da IDE); (2) **Costura de Pré-processamento**: `#include` + macro definindo `PostReceiveError` (ponto de habilitação = `#define` do pré-processador); (3) **Costura de Objeto**: `virtual void PostReceiveError(...)` em `CAsyncSslRec` + subclasse de teste (ponto de habilitação = onde decidimos instanciar `CAsyncSslRec` ou a subclasse de teste).

Por fim, Feathers estabelece a **Regra Definitiva de Preferência de Costuras** (p. 44): 'Em geral, costuras de objeto são a melhor escolha em linguagens orientadas a objetos. Costuras de pré-processamento e de link podem ser úteis às vezes, mas não são tão explícitas quanto costuras de objeto. Além disso, testes que dependem delas podem ser difíceis de manter. Prefiro reservar costuras de pré-processamento e de link para casos em que as dependências são pervasivas e não há alternativas melhores.'

### Princípio: Prefira Costuras de Objeto Explícitas a Costuras de Link e Pré-processamento em Código OO
- **Regra:** Verifique se cada suposta chamada OO realmente possui um ponto de habilitação (parâmetro, injeção no construtor ou método protected/virtual sobrescrevível); adote Costuras de Objeto como padrão e reserve Link/Pré-processamento apenas para dependências pervasivas, não OO ou de terceiros.
- **Por que vale:** Costuras de objeto mantêm tanto a costura quanto o ponto de habilitação visíveis diretamente no código-fonte, gerando testes unitários autodocumentados e fáceis de manter sem indireções frágeis de scripts de build ou macros.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Desenha a Figura 4.1 (`{abstract} Cell` -> `ValueCell`, `FormulaCell`) para explicar Costuras de Objeto polimórficas em `cell.Recalculate()` (pp. 40–41).
- Contrasta três versões de `CustomSpreadsheet::buildMartSheet`: `new FormulaCell` inline (NÃO é costura, sem ponto de habilitação), `buildMartSheet(Cell cell)` (Costura de Objeto; ponto de habilitação = lista de argumentos) e `private static void Recalculate(Cell)` convertido para `protected void` + sobrescrita em `TestingCustomSpreadsheet` (É costura sem editar `buildMartSheet`) (pp. 41–43).
- Lista as três opções de costura + pontos de habilitação para a chamada `PostReceiveError` em `CAsyncSslRec::Init()` e estabelece a hierarquia de preferência: Costuras de Objeto primeiro; Pré-processamento e Link reservados para dependências pervasivas sem alternativa melhor (pp. 43–44).

**Inferência:**
- O contraste das três versões de `CustomSpreadsheet` é o teste de tornassol mais rápido em revisão de código para saber se um método é realmente testável: pergunte 'Onde está o ponto de habilitação?' Se o objeto nasce via `new` dentro do método, não há costura de objeto até aplicar Parameterize Method, Extract and Override Factory Method ou Parameterize Constructor.

*O código Java abaixo reproduz exatamente os três casos de `CustomSpreadsheet::buildMartSheet` de Feathers nas pp. 41–43.*

### Exemplo Prático (Criado): Três Casos de Costuras de Objeto em CustomSpreadsheet::buildMartSheet (Exemplos do Livro, pp. 41–43)
- **Cenário:** Determinar se `Recalculate` dentro de `CustomSpreadsheet::buildMartSheet` é uma Costura de Objeto em três variações de código.
- **Implementação:** Cheque cada variação quanto a um ponto de habilitação fora de `buildMartSheet`: Caso 1 (`new FormulaCell` local) = NÃO é costura; Caso 2 (parâmetro `Cell cell`) = Costura de Objeto (ponto de habilitação = lista de argumentos); Caso 3 (`private static Recalculate` -> `protected void Recalculate` + `TestingCustomSpreadsheet`) = Costura de Objeto sem tocar em `buildMartSheet`!

```text
// CASE 1: NOT A SEAM (no enabling point — concrete FormulaCell hardcoded inside method)
public Spreadsheet buildMartSheet() {
    Cell cell = new FormulaCell(this, "A1", "=A2+A3");
    cell.Recalculate(); // Cannot vary without editing buildMartSheet!
}

// CASE 2: OBJECT SEAM (enabling point = parameter list of buildMartSheet)
public Spreadsheet buildMartSheet(Cell cell) {
    cell.Recalculate(); // Caller supplies ValueCell, FormulaCell, or FakeCell
}

// CASE 3: TRICKY OBJECT SEAM (remove `static`, change `private` -> `protected`, keep buildMartSheet untouched!)
public class CustomSpreadsheet extends Spreadsheet {
    public Spreadsheet buildMartSheet(Cell cell) { Recalculate(cell); }
    protected void Recalculate(Cell cell) { ... } // was: private static void Recalculate(Cell cell)
}
public class TestingCustomSpreadsheet extends CustomSpreadsheet {
    protected void Recalculate(Cell cell) { /* test override */ }
}
```

- **Resultado:** Desenvolve intuição imediata para identificar Costuras de Objeto reais (e falsas costuras) e mostra por que até chamadas `private static` podem ser sobrescritas sem editar o método chamador.

### Como Aplicar
1. Inspecione o ponto de chamada que deseja variar e pergunte: 'Onde está o ponto de habilitação?'
2. Se o objeto é criado localmente com `new`, crie uma Costura de Objeto via Parameterize Method/Constructor ou Extract and Override Factory Method.
3. Se chama um auxiliar `private static` na mesma classe, remova `static`, promova para `protected` e sobrescreva em uma subclasse de teste.
4. Escolha Costuras de Objeto primeiro em linguagens OO; recorra a Costuras de Link ou Pré-processamento apenas em dependências pervasivas.
- **Onde usar:** Toda base OO (Java, C++, C#, VB.NET, TypeScript, Python) ao isolar classes e métodos para testes unitários.
- **Quando NÃO usar:** Não trate `cell.Recalculate()` como costura de objeto se `cell` for instanciado diretamente via `new` no mesmo método sem ponto de habilitação por fábrica ou parâmetro.
- **Verificação:** Tanto o local exato da costura quanto seu ponto de habilitação exato estão identificados, e o teste varia o comportamento sem editar o método sob teste.

### Trade-Offs e Erros Comuns
- **Costura de Objeto vs. Costura de Link vs. Costura de Pré-processamento na mesma chamada (ex.: CAsyncSslRec::PostReceiveError)?** Costuras de Objeto são explícitas no código, localizadas por teste e mais fáceis de manter; Costuras de Link e Pré-processamento dispensam edições em classe para chamadas globais pervasivas, mas escondem pontos de habilitação em scripts de build ou macros e dificultam a manutenção.
- [Erro comum] Assumir que toda chamada polimórfica é Costura de Objeto mesmo quando o receptor é instanciado com `new` dentro do mesmo método.
- [Erro comum] Usar Costuras de Link ou Pré-processamento em Java/C#/C++ OO quando uma Costura de Objeto simples manteria os testes explícitos e autocontidos.

### Links
- [prerequisite] **legacy-code/class-into-test-harness**: Os Capítulos 9 e 10 aplicam sistematicamente Costuras de Objeto, Link e Pré-processamento para vencer cada barreira concreta de instanciação e métodos ocultos.
- [extends] **fundamentos-arq/component-based-thinking**: Conecta as Costuras de Objeto em nível de código de Feathers diretamente à inversão de dependência arquitetural e fronteiras explícitas de componentes no FSA2.

- **Termos de busca:** object seams Figure 4.1 Cell hierarchy ValueCell FormulaCell Recalculate CustomSpreadsheet buildMartSheet non-seam argument list private static protected TestingCustomSpreadsheet CAsyncSslRec three seams preference

---

## Todas as 1 Figuras Inspecionadas (Redesenhos Originais)

### Figure 4.1 (p. 41, PDF 64) — Hierarquia Cell (Costura de Objeto Polimórfica)
- **O que mostra:** Diagrama de herança UML mostrando `{abstract} Cell` (`+ Recalculate()`) como superclasse abstrata estendida por setas sólidas com triângulo vazado por duas subclasses concretas: `ValueCell` (`+ Recalculate()`) e `FormulaCell` (`+ Recalculate()`).
- **Como ler:** Comece por `{abstract} Cell` no topo e desça para `ValueCell` e `FormulaCell`; qualquer chamador que invoque `cell.Recalculate()` não define por aquela linha qual subclasse executará — criando uma Costura de Objeto sempre que um ponto de habilitação controlar qual subclasse é fornecida.
- **Insight:** O polimorfismo torna `cell.Recalculate()` uma Costura de Objeto natural, desde que a subclasse concreta seja fornecida por um ponto de habilitação em vez de fixada com `new` dentro do chamador.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-4-1.svg

```text
           +------------------+
           |    {abstract}    |
           |       Cell       |
           +------------------+
           | + Recalculate()  |
           +------------------+
                    ^
          +---------+---------+
          |                   |
+------------------+ +------------------+
|    ValueCell     | |   FormulaCell    |
+------------------+ +------------------+
| + Recalculate()  | | + Recalculate()  |
+------------------+ +------------------+
```
