# WELC Capítulo 25: Técnicas de Quebra de Dependência (Todas as 24 Técnicas)

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 325–414 (PDF 348–437)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch25-dependency-breaking-techniques
- **Cobertura do Ledger:** 30 extracted, 0 merged, 0 skipped (30/30 accounted; pending Step 4 blind exam)

> **Resumo direto:** Diferente das refatorações tradicionais (Martin Fowler, 1999) feitas DEPOIS de existirem testes, o Capítulo 25 cataloga **24 técnicas conservadoras e preservadoras de comportamento projetadas para rodar SEM testes — justamente para colocar testes no lugar!** Feathers avisa de saída que algumas fazem quem tem bom senso de design estremecer — elas NÃO deixam o design bonito na hora; elas desacoplam o suficiente para testar e depois refatorar com segurança. Combine-as sempre com as disciplinas do Capítulo 23 (`Preserve Signatures`, `Lean on the Compiler`, `Pair Programming`). Todas as 24 técnicas (em ordem alfabética de `Adapt Parameter` a `Text Redefinition`) estão preservadas integralmente abaixo com passos exatos, exemplos concretos, ressalvas de linguagem (C++, Java, C#, Ruby) e todas as 6 figuras (Figs. 25.1–25.6).

## §25.1 · Técnica 01: Adapt Parameter (`ARMDispatcher` / `HttpServletRequest` -> `ParameterSource`) (pp. 326–329)

> **Ideia simples:** Use `Adapt Parameter` quando `Extract Interface (362)` for impossível ou contraproducente no parâmetro de um método — como `HttpServletRequest` do J2EE (já é interface padrão com ~23+ métodos que você não pode alterar para estender uma interface mais estreita). Envolva o parâmetro atrás de uma interface estreita que comunique responsabilidade (`ParameterSource.getParameterForName(String)`) com um adaptador de produção (`ServletParameterSource`) e um fake simples (`FakeParameterSource`). Atenção: **`Adapt Parameter` é um caso em que NÃO aplicamos `Preserve Signatures (312)` — use cuidado extra!**

**Quando Usar e Problema Resolvido (pp. 326–328):** Prefira `Extract Interface (362)` primeiro quando controlar a classe do parâmetro. Use `Adapt Parameter` quando o tipo for de baixo nível, acoplado a tecnologia externa ou impossível de extrair interface — ex.: `ARMDispatcher.populate(HttpServletRequest request)` chamando `getParameterValues(pageStateName)`. `HttpServletRequest` tem ~23 declarações (mais a superinterface) e não pode ser editado. Embora existam mocks J2EE, eles mantêm o domínio acoplado à API. Envolvê-lo em `ParameterSource { String getParameterForName(String name); }` (`ServletParameterSource` + `FakeParameterSource`) cria costura estreita e desacopla o domínio.

**Ressalvas de Segurança (pp. 327–328):** (1) *'Caminhe para interfaces que comuniquem responsabilidades, não detalhes de implementação.'* (2) **`Adapt Parameter` NÃO usa `Preserve Signatures (312)`** — mantenha as mudanças dentro do método triviais (deixe `Null Object Pattern (112)` para DEPOIS dos testes: *'Segurança primeiro'*).

**6 Passos Exatos (p. 329):**
1. Crie a nova interface usada no método (simples e comunicativa, exigindo só mudanças triviais no método).
2. Crie um implementador de produção (`ServletParameterSource`).
3. Crie um implementador fake (`FakeParameterSource`).
4. Escreva um teste simples passando o fake ao método.
5. Altere o método para usar o novo parâmetro.
6. Rode o teste para verificar o funcionamento com o fake.

### Princípio: Envolva Parâmetros Amplos Não Modificáveis Atrás de uma Interface Mínima de Responsabilidade
- **Regra:** Quando não puder aplicar Extract Interface a um parâmetro (como `HttpServletRequest`), envolva-o num adaptador mínimo (`ParameterSource`) mantendo as edições no método triviais até os testes passarem.
- **Por que vale:** Elimina fakes/mocks gigantes e desacopla a lógica central de APIs de framework ao mesmo tempo.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstra `ARMDispatcher.populate(HttpServletRequest)` -> `ParameterSource` (`ServletParameterSource` / `FakeParameterSource`), alerta que `Adapt Parameter` NÃO usa `Preserve Signatures (312)` e lista os 6 passos exatos (pp. 326–329).

**Inferência:**
- Como `Adapt Parameter` altera a assinatura sem testes, verifique todos os chamadores via compilador (`Lean on the Compiler`) logo após o Passo 5.

*O código reproduz `ARMDispatcher`, `ServletParameterSource` e `FakeParameterSource` das pp. 326–328.*

### Exemplo Prático (Criado): Adaptando `HttpServletRequest` para `ParameterSource` em `ARMDispatcher` (pp. 326–328)
- **Cenário:** `ARMDispatcher.populate(HttpServletRequest)` só lê o primeiro valor de parâmetro mas obriga testes a simular 23+ métodos J2EE.
- **Implementação:** Defina `ParameterSource.getParameterForName(String)`, envolva `HttpServletRequest` em `ServletParameterSource` e passe `FakeParameterSource` nos testes.

```text
interface ParameterSource { String getParameterForName(String name); }
class FakeParameterSource implements ParameterSource {
    public String value;
    public String getParameterForName(String name) { return value; }
}
public void populate(ParameterSource source) {
    String value = source.getParameterForName(pageStateName);
    if (value != null) marketBindings.put(pageStateName + getDateStamp(), value);
}
```

- **Resultado:** Substitui uma interface de framework de 23 métodos por uma costura de 1 método para testes em milissegundos.

### Como Aplicar
1. Verifique se `Extract Interface (362)` funciona primeiro; use `Adapt Parameter` só quando o tipo não for modificável ou for amplo/baixo nível demais.
2. Execute os 6 passos: definir interface estreita -> wrapper de produção -> fake -> teste -> trocar parâmetro minimamente -> rodar teste.
3. Deixe melhorias extras (como `Null Object Pattern`) para depois dos testes verdes.
- **Onde usar:** Métodos que recebem interfaces amplas e fechadas de frameworks (`HttpServletRequest`, `ServletContext`, SDKs externos).
- **Quando NÃO usar:** Evite quando você controla a classe do parâmetro e `Extract Interface (362)` preserva assinaturas com segurança.
- **Verificação:** Testes unitários chamam o método com `FakeParameterSource` e chamadores de produção envolvem o parâmetro real em `ServletParameterSource`.

### Trade-Offs e Erros Comuns
- **Baixar biblioteca de mocks J2EE vs. `Adapt Parameter`?** Mocks evitam alterar assinaturas mas mantêm o domínio acoplado a `HttpServletRequest`; `Adapt Parameter` envolve pequeno risco inicial mas limpa a arquitetura de forma permanente.
- [Erro comum] Redesenhar agressivamente a interface adaptada (ex.: mudar semântica de null) antes dos testes sem `Preserve Signatures`.
- [Erro comum] Implementar manualmente todos os 23+ métodos de `HttpServletRequest` em cada teste em vez de criar um adaptador de 1 método.

### Links
- [relates-to] **legacy-code/method-into-test-harness**: Resolve a armadilha de parâmetros fechados de framework do Capítulo 10 (`HttpPostedFile`/`HttpServletRequest`) com uma costura adaptadora.

- **Termos de busca:** Adapt Parameter ARMDispatcher populate HttpServletRequest 23 methods ParameterSource getParameterForName ServletParameterSource FakeParameterSource does not Preserve Signatures Null Object Pattern 6 steps

---

## §25.2 · Técnica 02: Break Out Method Object (`GDIBrush::draw` -> `Renderer` + `PointRenderer`, Figura 25.1) (pp. 330–336)

> **Ideia simples:** Quando um método longo usa dados/métodos de instância em uma classe difícil demais de instanciar em teste (impedindo `Expose Static Method (345)`), mova o método inteiro para uma classe **method object** dedicada (`Renderer`), preservando assinaturas nos parâmetros do construtor e campos, delegando a partir de `GDIBrush::draw` e aplicando `Extract Interface (362)` (`PointRenderer`) para cortar a referência de volta à classe hospedeira (Figura 25.1).

**Quando Usar e 3 Variações (pp. 330, 335):** Se o método for pequeno e não usar estado de instância, use `Expose Static Method (345)`. Se for longo OU usar campos/métodos de instância em uma classe difícil de instanciar (`GDIBrush::draw` chamando `drawPoint` privado), mova-o para um method object (`Renderer`) permitindo que variáveis locais virem campos testáveis. **Três variações (p. 335):** (1) **Mais simples:** não usa estado da classe -> sem referência à hospedeira; (2) **Só dados:** agrupa dados numa classe de dados passada como argumento; (3) **Pior caso (Fig. 25.1):** chama métodos da hospedeira (`drawPoint`) -> passa referência, torna `drawPoint` público e aplica `Extract Interface (362)` (`PointRenderer`)!

**O 'Ponto Final Estranho' e Evolução (pp. 334–335):** Ver `GDIBrush` implementando `PointRenderer` apenas para `Renderer` (expondo `drawPoint` antes privado) pode dar um 'frio na barriga' — Feathers lembra que isso é **estágio intermediário**, não o fim; com testes no ar, o design evolui livremente.

**8 Passos Exatos (pp. 335–336):**
1. Crie a nova classe para hospedar o método (`Renderer`).
2. Crie um construtor usando `Preserve Signatures (312)` copiando exatamente os argumentos; se usar estado/métodos da hospedeira, adicione referência à classe original como **primeiro argumento**.
3. Para cada argumento do construtor, declare um campo com o mesmo tipo via `Preserve Signatures (312)` e inicialize-o.
4. Crie um método de execução vazio (`run()` ou `draw()`).
5. Copie o corpo do método antigo para o método de execução e compile (`Lean on the Compiler (315)`).
6. Resolva os erros de compilação (use a referência à hospedeira; torne métodos públicos ou adicione getters).
7. Faça o método original instanciar o method object e delegar a ele.
8. Se necessário, aplique `Extract Interface (362)` (`PointRenderer`) para quebrar a dependência da classe original.

### Princípio: Extraia Métodos Monstro Intestáveis para Method Objects Dedicados e Corte Referências à Hospedeira com Extract Interface
- **Regra:** Siga os 8 passos com `Preserve Signatures` + `Lean on the Compiler` para mover métodos longos a um method object (`Renderer`), cortando acoplamento via interface mínima (`PointRenderer`).
- **Por que vale:** Transforma o método monstro de uma classe ininstanciável em uma classe testável independente cujas variáveis locais viram estado de instância limpo.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre C++ `GDIBrush::draw` -> `Renderer` + `PointRenderer` (Fig. 25.1), cita as 3 variações, comenta o desconforto temporário de expor `drawPoint` e fornece os 8 passos exatos (pp. 330–336).

**Inferência:**
- Combina diretamente com a estratégia de métodos monstro do Capítulo 22 quando você deseja testes permanentes em vez de flags descartáveis.

*O código reproduz `PointRenderer` / `GDIBrush` / `Renderer` em C++ das pp. 333–334.*

### Exemplo Prático (Criado): C++ `GDIBrush::draw` Extraído para `Renderer` + `PointRenderer` (pp. 330–334, Fig. 25.1)
- **Cenário:** `GDIBrush` não pode ser instanciado em testes por dependências gráficas do SO, mas seu longo `draw()` precisa mudar.
- **Implementação:** Crie `Renderer` recebendo `PointRenderer*` e as 3 referências exatas de `draw()`, faça `GDIBrush : public PointRenderer` e delegue `GDIBrush::draw()` para `Renderer(this, ...).draw()`.

```text
class PointRenderer { public: virtual void drawPoint(int x, int y, COLOR color) = 0; };
class GDIBrush : public PointRenderer {
public:
    void draw(vector<point>& r, ColorMatrix& c, vector<point>& s) { Renderer(this, r, c, s).draw(); }
    void drawPoint(int x, int y, COLOR color);
};
class Renderer {
    PointRenderer *pointRenderer; vector<point>& renderingRoots; ColorMatrix& colors; vector<point>& selection;
public:
    Renderer(PointRenderer *r, vector<point>& rr, ColorMatrix& c, vector<point>& s) : pointRenderer(r), renderingRoots(rr), colors(c), selection(s) {}
    void draw();
};
```

- **Resultado:** `Renderer::draw()` compila e roda em testes unitários contra um `PointRenderer` fake sem linkar GDI.

### Como Aplicar
1. Confirme que `Expose Static Method` não basta (o método é longo ou usa estado/métodos de instância).
2. Execute os Passos 1–7 usando `Preserve Signatures` no construtor/campos e `Lean on the Compiler` nas referências à hospedeira.
3. Aplique o Passo 8 (`Extract Interface` -> `PointRenderer`) para testar `Renderer` sem instanciar `GDIBrush`.
- **Onde usar:** Métodos longos que usam campos/métodos de instância dentro de classes difíceis de instanciar (UI, gráficos, frameworks).
- **Quando NÃO usar:** Exagero para métodos pequenos que não tocam estado de instância — use `Expose Static Method (345)`.
- **Verificação:** Testes unitários constroem `Renderer` com `PointRenderer` fake e verificam `draw()` totalmente desacoplado de `GDIBrush`.

### Trade-Offs e Erros Comuns
- **Expor `drawPoint` temporariamente via `PointRenderer` vs. lutar para instanciar `GDIBrush`?** Abrir `drawPoint` temporariamente parece impuro mas coloca o monstro sob teste em minutos; tentar instanciar `GDIBrush` direto pode travar dias.
- [Erro comum] Alterar assinaturas ou renomear variáveis ao copiar o corpo para o method object antes dos testes existirem.
- [Erro comum] Deixar `Renderer` acoplado diretamente a `GDIBrush*` concreto sem o Passo 8 (`Extract Interface`), mantendo o gargalo de instanciação.

### Links
- [extends] **legacy-code/monster-methods**: Fornece a implementação completa em 8 passos referenciada na seção `Break Out a Method Object` do Capítulo 22 (p. 304).

- **Termos de busca:** Break Out Method Object GDIBrush draw Renderer PointRenderer drawPoint Figure 25.1 Preserve Signatures Lean on the Compiler Extract Interface 8 steps 3 variations

---

## §25.3 · Técnica 03: Definition Completion (Definições Alternativas em C/C++ nos Arquivos de Teste — `CLateBindingDispatchDriver`) (pp. 337–338)

> **Ideia simples:** Em C e C++, onde declarações (`.h`) ficam separadas das definições (`.cpp`), você pode excluir o `.cpp` real de um executável de teste separado, incluir o header (`LateBindingDispatchDriver.h`) no teste e fornecer definições alternativas/stubs (`BindName`, `GetROOTID`) logo acima dos testes (`CBOMTreeCtrl`). **Ressalvas severas:** exige executável de teste separado para não colidir no linker, duplica definições (custo de manutenção) e pode confundir depuradores — use APENAS em último caso nos piores acoplamentos e remova logo.

**Mecanismo e Exemplo C++ (pp. 337–338):** `CLateBindingDispatchDriver` declara `GetROOTID(int)` e `BindName(int, OLECHAR FAR*)` em `LateBindingDispatchDriver.h` com corpos no `.cpp`. Excluindo o `.cpp` do build de teste, incluindo o header no arquivo de teste e definindo corpos vazios ou de sensoriamento inline, `TEST(AddOrder, BOMTreeCtrl)` constrói `CBOMTreeCtrl(&driver)` sem dependências reais.

**3 Grandes Desvantagens — Apenas Último Recurso (p. 338):** (1) **Exige executável de teste separado** (senão colide no linker); (2) **Peso de manutenção** por manter duas definições da mesma classe (produção vs. teste); (3) **Pode confundir depuradores** se mal configurado. Feathers só recomenda nos piores cenários para a quebra inicial, removendo as duplicatas assim que houver testes.

**6 Passos Exatos (p. 338):**
1. Identifique a classe cujas definições deseja substituir.
2. Verifique que os corpos estão em arquivo-fonte (`.cpp`/`.c`), NÃO inline no header.
3. Inclua o header no arquivo de teste da classe testada.
4. Verifique que os arquivos-fonte originais da classe não entram no build de teste.
5. Compile/linke para descobrir os métodos faltantes.
6. Adicione definições alternativas no arquivo de teste até o build completar.

### Princípio: Use Definition Completion em C/C++ Estritamente Como Cunha Emergencial de Linkagem e Aposente-o Rápido
- **Regra:** Explore a separação header/source de C/C++ para simular métodos não-inline em um executável de teste isolado APENAS quando costuras de objeto não puderem entrar antes, substituindo depois.
- **Por que vale:** Quebra dependências legadas impossíveis de COM/MFC em C++ sem editar headers de produção, reconhecendo seu alto custo de build e depuração no longo prazo.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstra `CLateBindingDispatchDriver` / `CBOMTreeCtrl` em C++ (`BindName`, `GetROOTID`), alerta sobre executável separado, manutenção duplicada e confusão de depuradores e lista os 6 passos exatos (pp. 337–338).

**Inferência:**
- Note que o Passo 2 é obrigatório: métodos inline definidos dentro de `.h` não podem ser substituídos por Definition Completion pois são compilados em cada `#include`.

*O código reproduz o stub de teste `CLateBindingDispatchDriver` / `CBOMTreeCtrl` das pp. 337–338.*

### Exemplo Prático (Criado): Simulando `CLateBindingDispatchDriver` em Teste C++ para `CBOMTreeCtrl` (pp. 337–338)
- **Cenário:** `CBOMTreeCtrl` exige `CLateBindingDispatchDriver*` cujo `.cpp` puxa infraestrutura pesada de OLE/COM.
- **Implementação:** Exclua `LateBindingDispatchDriver.cpp` do executável de teste, inclua `LateBindingDispatchDriver.h` e defina stubs mínimos direto no arquivo de teste.

```text
#include "LateBindingDispatchDriver.h" // Production .cpp excluded from test target
CLateBindingDispatchDriver::CLateBindingDispatchDriver() {}
CLateBindingDispatchDriver::~CLateBindingDispatchDriver() {}
ROOTID CLateBindingDispatchDriver::GetROOTID(int id) const { return ROOTID(-1); }
void CLateBindingDispatchDriver::BindName(int id, OLECHAR FAR *name) {}
TEST(AddOrder, BOMTreeCtrl) { CLateBindingDispatchDriver driver; CBOMTreeCtrl ctrl(&driver); ... }
```

- **Resultado:** Linka e testa `CBOMTreeCtrl` sem puxar OLE/COM para o binário de teste.

### Como Aplicar
1. Confirme que os métodos estão em `.cpp`/`.c` (NÃO inline em `.h`) e crie um executável de teste separado.
2. Exclua o `.cpp` da dependência, inclua o `.h` no teste e deixe erros do linker guiarem os stubs.
3. Assim que testes protegerem a classe, refatore para uma Costura de Objeto (`Extract Interface`) e remova as definições duplicadas.
- **Onde usar:** Piores dependências legadas em C/C++ (COM/OLE/drivers) que bloqueiam qualquer compilação inicial de teste.
- **Quando NÃO usar:** Evite em Java/C# (não há declaração/definição separadas) ou sempre que costuras de objeto funcionarem.
- **Verificação:** O binário de teste linka sem colisões de símbolos e as definições duplicadas ficam marcadas para remoção.

### Trade-Offs e Erros Comuns
- **Zero edições em produção (`Definition Completion`) vs. editar headers de produção para Costuras de Objeto?** Definition Completion não toca produção no início mas exige executáveis separados, manutenção duplicada e confunde depuradores — útil só como cunha temporária.
- [Erro comum] Deixar dezenas de stubs permanentes de Definition Completion espalhados em executáveis de teste em vez de migrar para Costuras de Objeto.
- [Erro comum] Tentar aplicar Definition Completion em métodos inline definidos diretamente dentro de arquivos `.h`.

### Links
- [uses] **legacy-code/the-seam-model**: Operacionaliza a Link Seam do Capítulo 4 em C/C++ separando declarações `.h` das definições `.cpp` na linkagem.

- **Termos de busca:** Definition Completion C C++ CLateBindingDispatchDriver CBOMTreeCtrl BindName GetROOTID separate executable link clash debugger confusion 6 steps

---

## §25.4 · Técnica 04: Encapsulate Global References (Dados Globais `Frame` / `AGGController` e Funções Livres `OptionSource` / `ColumnModel`) (pp. 339–344)

> **Ideia simples:** Diante de globais problemáticos, há 3 caminhos: fazê-los agir diferente em teste, linkar globais diferentes ou **Encapsulate Global References** em uma nova classe 'inteligente' para desacoplar de vez. Funciona tanto para **dados globais** (agrupando arrays C++ usados juntos `AGG230_activeframe` + `AGG230_suspendedframe` em `class Frame` + global `frameForAGG230`, apoiando-se no compilador e depois parametrizando `AGGController`) quanto para **funções livres C/C++** (`::GetOption`/`::SetOption` atrás de `OptionSource` abstrato + `ProductionOptionSource` delegando a `::GetOption` + fake, criando Costuras de Objeto explícitas).

**Caso A — Encapsulando Dados Globais (`AGGController` -> `class Frame`, pp. 339–342):** Regra (p. 339): *'Se vários globais são sempre usados ou modificados juntos, pertencem à mesma classe.'* Nomeie a nova classe pensando nos métodos que migrarão para ela depois (`Frame` para `AGG230_activeframe` + `AGG230_suspendedframe` — comece por dados/métodos pequenos antes dos testes!). Copie os globais para `Frame` mantendo os nomes originais temporariamente, declare `Frame frameForAGG230;`, comente os globais soltos, use `Lean on the Compiler (315)` para prefixar `frameForAGG230.` e depois siga com `Introduce Static Setter (372)`, `Parameterize Constructor (379)`, `Parameterize Method (383)` ou `Replace Global Reference with Getter (399)`.

**Caso B — Encapsulando Funções Livres (`ColumnModel` -> `OptionSource`, pp. 342–344):** Quando funções livres C (`::GetOption`, `::SetOption`) aparecem em várias classes, crie uma interface abstrata (`class OptionSource` com funções virtuais puras e destrutor virtual puro), `ProductionOptionSource` delegando diretamente a `::GetOption`/`::SetOption` e uma subclasse fake, parametrizando `ColumnModel`. Por que métodos virtuais e não estáticos? Estáticos só oferecem Link/Preprocessing Seams, enquanto virtuais + parametrização criam **Object Seams** explícitas!

**8 Passos Exatos (p. 344):**
1. Identifique os globais a encapsular.
2. Crie a classe de onde serão referenciados.
3. Copie os globais para a classe (tratando inicialização).
4. Comente as declarações globais originais.
5. Declare uma instância global da nova classe.
6. Use `Lean on the Compiler (315)` para encontrar todas as referências não resolvidas.
7. Prefixe cada referência com o nome da instância global da nova classe.
8. Onde precisar de fakes, aplique `Introduce Static Setter (372)`, `Parameterize Constructor (379)`, `Parameterize Method (383)` ou `Replace Global Reference with Getter (399)`.

### Princípio: Agrupe Globais ou Funções Livres Co-Usados em uma Classe Nomeada Primeiro e Depois Parametrize ou Injete Fakes
- **Regra:** Agrupe dados globais co-usados em uma classe via `Lean on the Compiler` (adiando mover métodos para depois dos testes), ou envolva funções livres C numa interface virtual (`OptionSource`), e depois injete via construtor/método/getter/setter.
- **Por que vale:** Transforma estado global espalhado e intestável em uma costura de objeto explícita que atrai métodos coesos de domínio assim que há testes.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Lista as 3 opções para globais, percorre C++ `AGGController` -> `Frame` (`frameForAGG230`) e `ColumnModel` -> `OptionSource` / `ProductionOptionSource` (`::GetOption`/`::SetOption`), explica por que métodos virtuais superam estáticos e lista os 8 passos exatos (pp. 339–344).

**Inferência:**
- Serve também como base mecânica da migração C -> C++ `ResultNotifier` / `Scanner` do Capítulo 19.

*O código reproduz `Frame` (p. 340) e `OptionSource`/`ProductionOptionSource` (p. 343).*

### Exemplo Prático (Criado): Encapsulando Arrays Globais (`Frame`) e Funções Livres (`OptionSource`) em C++ (pp. 340–343)
- **Cenário:** `AGGController` altera arrays globais `AGG230_activeframe`/`AGG230_suspendedframe`; `ColumnModel` chama funções livres `::GetOption`/`::SetOption`.
- **Implementação:** Envolva arrays em `class Frame` + global `frameForAGG230` (compilar -> prefixar -> parametrizar) e funções livres em `OptionSource` virtual puro + `ProductionOptionSource`.

```text
class Frame {
public: enum { AGG230_SIZE = 256 }; bool AGG230_activeframe[AGG230_SIZE]; bool AGG230_suspendedframe[AGG230_SIZE];
};
Frame frameForAGG230; // Step 6-7: prefix refs -> Step 8: Parameterize Constructor!

class OptionSource {
public: virtual ~OptionSource() = 0; virtual Option GetOption(const string&) = 0; virtual void SetOption(const string&, const Option&) = 0;
}; // ProductionOptionSource delegates directly to ::GetOption / ::SetOption
```

- **Resultado:** Converte variáveis globais cruas e funções livres C em Costuras de Objeto injetáveis limpas.

### Como Aplicar
1. Agrupe globais sempre usados/modificados juntos e escolha um nome de classe alinhado aos métodos futuros (`Frame`, `OptionSource`).
2. Execute os Passos 1–7 mantendo nomes idênticos enquanto o compilador aponta cada referência; não mova métodos grandes ainda.
3. Conclua com o Passo 8 (`Parameterize Constructor`, `Parameterize Method`, `Introduce Static Setter` ou `Replace Global Reference with Getter`) para injetar fakes.
- **Onde usar:** Módulos C/C++ emaranhados com arrays globais, flags ou chamadas prolíficas a funções livres C em várias classes.
- **Quando NÃO usar:** Se apenas uma chamada local atinge um global numa classe, `Extract and Override Call (348)` ou `Replace Global Reference with Getter (399)` é mais leve.
- **Verificação:** Todos os globais vivem dentro da classe/interface encapsuladora e testes injetam instância fake sem mutar estado global do processo.

### Trade-Offs e Erros Comuns
- **Parar no wrapper global `frameForAGG230.` vs. concluir a parametrização do Passo 8?** Prefixar com `frameForAGG230.` é apenas o primeiro passo (mais feio porém seguro); testabilidade real só chega quando o Passo 8 injeta o objeto ou fake.
- [Erro comum] Tentar mover métodos complexos para `Frame` ao mesmo tempo antes de existir teste, em vez de encapsular os dados primeiro.
- [Erro comum] Envolver funções livres C como métodos `static` numa classe (deixando de criar Costura de Objeto).

### Links
- [enables] **legacy-code/project-not-oo**: Alimenta a migração mecânica C -> C++ `ResultNotifier` / `Scanner` do Capítulo 19 saindo de Link/Preprocessing Seams.

- **Termos de busca:** Encapsulate Global References AGGController Frame AGG230_activeframe AGG230_suspendedframe frameForAGG230 OptionSource ProductionOptionSource ColumnModel GetOption SetOption virtual Object Seam 8 steps

---

## §25.5 · Técnica 05: Expose Static Method (`RSCWorkflow.validate(Packet)` -> `validatePacket(Packet)`) (pp. 345–347)

> **Ideia simples:** Quando uma classe é difícil demais de instanciar em teste (`RSCWorkflow`), mas o método a alterar (`validate(Packet)`) não usa **nenhuma variável nem método de instância**, extraia seu corpo para um método `static` (`validatePacket(Packet)`) usando `Preserve Signatures (312)` para testar `RSCWorkflow.validatePacket(packet)` sem instanciar `RSCWorkflow`! Feathers vê a área estática (metaclasse) como uma **'área de transição (staging area)'** sinalizando métodos que pertencem a outra classe (`Packet`) assim que houver testes.

**Quando Usar e Insight da 'Área de Transição' Estática (pp. 345–346):** `RSCWorkflow.validate(Packet)` checa apenas `packet` — ZERO estado de instância de `RSCWorkflow`. Mover para `Packet` sem testes violaria `Preserve Signatures (312)`. Extrair `public static void validatePacket(Packet packet)` permite testar sem instanciar `RSCWorkflow` E serve como **'área de transição (staging area)'** (a área estática/metaclasse vive pela vida do programa) sinalizando métodos deslocados até movê-los com testes.

**Atalhos, Avisos e Visibilidade Restrita (pp. 346–347):** Em algumas linguagens basta tornar o método original `static` diretamente (`workflow.validate(packet)` compila em Java), **mas gera warnings de compilação — evite warnings!** Se temer uso indevido do `public static`, restrinja a visibilidade via **package-private (Java)**, **`internal` (C#)**, **`protected` via subclasse de teste** ou **namespace C++**.

**4 Passos Exatos (p. 347):**
1. Escreva um teste acessando o método como `public static` da classe.
2. Extraia o corpo para um método `static` com `Preserve Signatures (312)` usando um novo nome (frequentemente com o nome do parâmetro: `validate(Packet)` -> `validatePacket(Packet)`).
3. Compile.
4. Se houver erros por acesso a campos/métodos de instância, veja se também podem virar `static`; se puderem, converta-os para compilar.

### Princípio: Exponha Métodos Sem Estado de Instância Como Estáticos de Transição para Testar Sem Instanciar Classes Pesadas
- **Regra:** Extraia o corpo de qualquer método independente de instância para um `static` (`validatePacket`) com `Preserve Signatures` (restringindo visibilidade via package/`internal`/`protected` se preciso), teste de imediato e depois mova para a classe certa.
- **Por que vale:** Contorna cadeias pesadas de construtores em segundos com risco mínimo e zero warnings de compilação.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstra Java `RSCWorkflow.validate(Packet)` -> `validatePacket(Packet)`, descreve a área estática/metaclasse como 'staging area', alerta contra warnings de chamada estática via instância, lista opções de visibilidade e fornece os 4 passos exatos (pp. 345–347).

**Inferência:**
- Em Java/C#, deixar o compilador validar que o método compila como `static` oferece prova 100% mecânica de que ele não toca nenhum estado `this` oculto.

*O código reproduz `RSCWorkflow.validatePacket` da p. 346.*

### Exemplo Prático (Criado): Extraindo `RSCWorkflow.validatePacket(Packet)` Sem Instanciar `RSCWorkflow` (p. 346)
- **Cenário:** `RSCWorkflow` é traumático de construir em testes, mas `validate(Packet)` precisa de nova validação e não usa nenhum membro de instância.
- **Implementação:** Extraia o corpo em `public static void validatePacket(Packet)` preservando assinatura literalmente e faça `validate(Packet)` delegar para `validatePacket(packet)`.

```text
public class RSCWorkflow {
    public void validate(Packet packet) throws InvalidFlowException { validatePacket(packet); }
    public static void validatePacket(Packet packet) throws InvalidFlowException {
        if (packet.getOriginator().equals("MIA") || packet.getLength() > MAX_LENGTH || !packet.hasValidCheckSum())
            throw new InvalidFlowException();
    }
}
```

- **Resultado:** Testes chamam `RSCWorkflow.validatePacket(packet)` direto em milissegundos, viabilizando movê-lo depois para `Packet`.

### Como Aplicar
1. Confirme que o método não toca estado de instância (ou apenas auxiliares/constantes que também podem ser `static`).
2. Execute os 4 passos: escrever teste -> extrair corpo `static` com `Preserve Signatures` -> compilar -> promover auxiliares sem estado.
3. Restrinja a visibilidade (`package`, `internal`, `protected` ou namespace C++) se temer uso indevido externo.
- **Onde usar:** Métodos sem estado pequenos/médios presos em classes de workflow/controller difíceis de instanciar.
- **Quando NÃO usar:** Não funciona quando o método depende de campos/métodos de instância — use `Break Out Method Object (330)` ou `Pull Up Feature (388)`.
- **Verificação:** Testes passam chamando o método estático diretamente com zero warnings de compilação e sem instanciar a hospedeira.

### Trade-Offs e Erros Comuns
- **Extrair um novo método estático (`validatePacket`) vs. marcar o `validate` original direto como `static`?** Extrair um novo estático evita warnings de chamada estática via instância (`workflow.validate(...)`) e preserva dispatch polimórfico se subclasses sobrescrevem `validate`.
- [Erro comum] Marcar o método original como `static` diretamente ignorando warnings do compilador em dezenas de chamadores.
- [Erro comum] Acumular dezenas de métodos estáticos públicos permanentes numa classe gigante em vez de tratar a área estática como staging area.

### Links
- [uses] **legacy-code/safe-editing-without-tests**: Aplica diretamente os 6 passos de `Preserve Signatures (312)` do Capítulo 23 (que usou `Expose Static Method` como exemplo principal).

- **Termos de busca:** Expose Static Method RSCWorkflow validate validatePacket Packet metaclass staging area Preserve Signatures package internal protected namespace 4 steps

---

## §25.6 · Técnica 06: Extract and Override Call (`PageLayout.rebindStyles` -> `formStyles` / `TestingPageLayout`) (pp. 348–349)

> **Ideia simples:** Quando uma única chamada localizada — especialmente um **método estático** (`StyleMaster.formStyles(template, id)`) ou chamada global dentro de `PageLayout.rebindStyles()` — causa efeitos colaterais ou bloqueia sensoriamento, extraia APENAS essa chamada para um método local `protected` (ou `virtual` em C++) usando `Preserve Signatures (312)` e sobrescreva-o numa subclasse de teste (`TestingPageLayout`)! Feathers usa esta técnica *com muita frequência*; mude para `Replace Global Reference with Getter (399)` só quando **várias chamadas diferentes** atingem o mesmo global.

**Mecanismo e Exemplo (`PageLayout` -> `TestingPageLayout`, pp. 348–349):** `PageLayout.rebindStyles()` faz `styles = StyleMaster.formStyles(template, id);`. Envolvendo essa chamada estática em `protected List formStyles(StyleTemplate template, int id) { return StyleMaster.formStyles(template, id); }`, `TestingPageLayout extends PageLayout` sobrescreve `formStyles(...)` retornando `new ArrayList()` (ou dados configuráveis de teste/sensoriamento).

**Quando Preferir vs. Alternativas (p. 349):** Ideal para dependências localizadas em globais ou métodos estáticos; trivial com `Extract Method (415)` automatizado. Quando uma classe faz **muitas chamadas diferentes no mesmo global**, prefira `Replace Global Reference with Getter (399)`.

**3 Passos Exatos (p. 349):**
1. Identifique a chamada a extrair, localize sua declaração e copie a assinatura exata (`Preserve Signatures (312)`).
2. Crie um novo método sobrescrevível (`protected` / `virtual`) na classe atual com essa assinatura.
3. Copie a chamada para o novo método e troque a chamada original pela chamada ao novo método (sobrescrevendo na subclasse de teste).

### Princípio: Envolva Chamadas Estáticas ou Globais Localizadas num Método Local Sobrescrevível para Criar uma Costura de Objeto Instantânea
- **Regra:** Extraia literalmente uma chamada estática/global problemática via `Preserve Signatures` para um método `protected`/`virtual` e sobrescreva na subclasse `Testing*`.
- **Por que vale:** Isola cirurgicamente uma dependência ruim em 3 linhas sem reestruturar chamadores nem injetar novos parâmetros de construtor.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstra Java `PageLayout.rebindStyles` -> `formStyles` (`StyleMaster.formStyles`) / `TestingPageLayout`, destaca uso frequente vs. `Replace Global Reference with Getter (399)` para muitas chamadas num global e lista os 3 passos exatos (pp. 348–349).

**Inferência:**
- Em C++, lembre de marcar o método extraído como `virtual` (pode ficar `private` ou `protected`) para a subclasse de teste sobrescrevê-lo.

*O código reproduz `PageLayout` / `TestingPageLayout` das pp. 348–349.*

### Exemplo Prático (Criado): Quebrando Dependência de `StyleMaster.formStyles` via `TestingPageLayout` (pp. 348–349)
- **Cenário:** `PageLayout.rebindStyles()` chama `StyleMaster.formStyles(template, id)` estático, puxando dependências externas de estilo.
- **Implementação:** Extraia `protected List formStyles(StyleTemplate, int)` delegando a `StyleMaster.formStyles` e sobrescreva em `TestingPageLayout` retornando `new ArrayList()`.

```text
public class PageLayout {
    protected void rebindStyles() { styles = formStyles(template, id); }
    protected List formStyles(StyleTemplate template, int id) { return StyleMaster.formStyles(template, id); }
}
public class TestingPageLayout extends PageLayout {
    protected List formStyles(StyleTemplate template, int id) { return new ArrayList(); }
}
```

- **Resultado:** Quebra a dependência estática em 3 linhas com zero impacto nos chamadores de `PageLayout`.

### Como Aplicar
1. Localize a chamada estática ou global e verifique sua assinatura exata.
2. Extraia a chamada única para um método sobrescrevível (`protected` em Java/C#, `virtual` em C++) preservando a assinatura.
3. Crie a subclasse `Testing<Classe>` sobrescrevendo o método para retornar fakes ou gravar dados de sensoriamento.
- **Onde usar:** Uma ou duas chamadas estáticas/globais localizadas dentro de uma classe testável.
- **Quando NÃO usar:** Se a classe faz várias chamadas no mesmo global, use `Replace Global Reference with Getter (399)`; em construtores C++, overrides virtuais não disparam.
- **Verificação:** A subclasse de teste executa `rebindStyles()` sem acionar `StyleMaster` e controla/detecta seu retorno com clareza.

### Trade-Offs e Erros Comuns
- **`Extract and Override Call` vs. `Replace Global Reference with Getter`?** Extract and Override Call é mais rápido para 1–2 chamadas isoladas; Replace Global Reference with Getter evita proliferar métodos quando há muitas chamadas no mesmo global.
- [Erro comum] Usar Extract and Override Call dentro de um construtor C++ (onde dispatch virtual não chama a subclasse).
- [Erro comum] Extrair 12 métodos separados para 12 chamadas ao mesmo singleton em vez de extrair um único getter.

### Links
- [relates-to] **legacy-code/method-into-test-harness**: Resolve diretamente efeitos colaterais estáticos/globais localizados dentro de métodos do Capítulo 10.

- **Termos de busca:** Extract and Override Call PageLayout rebindStyles StyleMaster formStyles TestingPageLayout static method global Preserve Signatures Replace Global Reference with Getter 3 steps

---

## §25.7 · Técnica 07: Extract and Override Factory Method (`WorkflowEngine` -> `makeTransactionManager` / Ressalva de Virtual em Construtor C++) (pp. 350–351)

> **Ideia simples:** Instanciação fixa com `new` dentro de construtores (`WorkflowEngine()` criando `ModelReader`, `XMLStore` e `TransactionManager`) bloqueia testes e sensoriamento. Mova toda a criação para um método fábrica `protected` (`makeTransactionManager()`) e sobrescreva-o em `TestWorkflowEngine` retornando `new FakeTransactionManager()`. **RESSALVA CRÍTICA DE C++:** Você **NÃO PODE** usar isso em C++ porque C++ não resolve chamadas virtuais em construtores base para subclasses — em C++, use `Supersede Instance Variable (404)` ou `Extract and Override Getter (352)`!

**Mecanismo e Exemplo Java (`WorkflowEngine`, pp. 350–351):** `WorkflowEngine()` codifica `new ModelReader(...)`, `new XMLStore(...)` e `this.tm = new TransactionManager(reader, persister);`. Extrair toda a criação para `protected TransactionManager makeTransactionManager()` permite que `TestWorkflowEngine` sobrescreva e retorne `new FakeTransactionManager()` — sem mudar a assinatura pública do construtor nem expor `TransactionManager` aos clientes!

**Ressalva Crítica de Linguagem — C++ vs. Java/.NET (p. 350):** Java e outras linguagens despacham métodos sobrescritos chamados no construtor base para a subclasse (embora Feathers desaconselhe isso em código de produção na Técnica 22). **Em C++, chamadas virtuais no construtor base NUNCA resolvem para subclasses** — use `Extract and Override Getter (352)` ou `Supersede Instance Variable (404)`.

**3 Passos Exatos (p. 351):**
1. Identifique a criação de um objeto dentro de um construtor.
2. Extraia TODO o trabalho de criação para um método fábrica (`makeTransactionManager()`).
3. Crie uma subclasse de teste (`TestWorkflowEngine`) e sobrescreva o método fábrica para substituir a dependência problemática em teste.

### Princípio: Extraia Instanciações Fixas de Construtores para Métodos Fábrica Sobrescrevíveis (Fora de C++)
- **Regra:** Em Java/C# e linguagens que suportam dispatch derivado na construção, extraia lógica complexa de `new` em construtores para um método fábrica `protected` e sobrescreva na subclasse de teste.
- **Por que vale:** Preserva encapsulamento do construtor (diferente de `Parameterize Constructor`) enquanto substitui grafos complexos de dependência nos testes.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstra Java `WorkflowEngine` (`ModelReader`/`XMLStore`/`TransactionManager`) -> `makeTransactionManager()` / `TestWorkflowEngine`, destaca a impossibilidade em C++ (apontando para `Supersede Instance Variable (404)` e `Extract and Override Getter (352)`) e lista os 3 passos exatos (pp. 350–351).

**Inferência:**
- Atenção a um detalhe sutil em Java/C#: quando `makeTransactionManager()` roda dentro do construtor base, os campos da subclasse ainda NÃO foram inicializados — retorne `new FakeTransactionManager()` em vez de ler campo da subclasse!

*O código reproduz `WorkflowEngine` / `TestWorkflowEngine` das pp. 350–351.*

### Exemplo Prático (Criado): Substituindo a Criação de `TransactionManager` via `makeTransactionManager()` (pp. 350–351)
- **Cenário:** `WorkflowEngine()` constrói `ModelReader`, `XMLStore` e `TransactionManager` internamente, acoplando a construção a `AppConfig`.
- **Implementação:** Extraia `protected TransactionManager makeTransactionManager()` e sobrescreva em `TestWorkflowEngine` retornando `new FakeTransactionManager()`.

```text
public class WorkflowEngine {
    public WorkflowEngine() { this.tm = makeTransactionManager(); }
    protected TransactionManager makeTransactionManager() {
        Reader r = new ModelReader(AppConfig.getDryConfiguration());
        Persister p = new XMLStore(AppConfig.getDryConfiguration());
        return new TransactionManager(r, p);
    }
}
public class TestWorkflowEngine extends WorkflowEngine {
    protected TransactionManager makeTransactionManager() { return new FakeTransactionManager(); }
}
```

- **Resultado:** Elimina dependências ocultas do construtor nos testes sem expor `TransactionManager` no construtor público.

### Como Aplicar
1. Verifique se a linguagem permite dispatch virtual no construtor base (Java/C# sim; C++ NÃO!).
2. Extraia toda a configuração + `new` do construtor para um método fábrica `protected` `make*`.
3. Crie a subclasse de teste (`TestWorkflowEngine`) retornando um fake recém-criado (sem depender de campos da subclasse).
- **Onde usar:** Classes Java/C# com instanciação oculta complexa em construtores onde você não quer expor parâmetros extras no construtor.
- **Quando NÃO usar:** NUNCA funciona em C++ (use `Extract and Override Getter` ou `Supersede Instance Variable`); evite também se `Parameterize Constructor (379)` for mais simples.
- **Verificação:** `TestWorkflowEngine` é construído sem acionar `ModelReader`/`XMLStore`/`AppConfig`.

### Trade-Offs e Erros Comuns
- **`Extract and Override Factory Method` vs. `Parameterize Constructor`?** Método fábrica evita expor colaboradores internos na assinatura do construtor; `Parameterize Constructor` funciona também em C++ e evita chamadas virtuais em construtores.
- [Erro comum] Tentar usar Extract and Override Factory Method em C++ — o método base roda silenciosamente em vez do override de teste!
- [Erro comum] Retornar um campo ainda não inicializado da subclasse no método fábrica sobrescrito em Java/C#.

### Links
- [relates-to] **legacy-code/class-into-test-harness**: Resolve diretamente os problemas de Dependência Oculta e Construction Blob do Capítulo 9 em Java e .NET.

- **Termos de busca:** Extract and Override Factory Method WorkflowEngine ModelReader XMLStore TransactionManager makeTransactionManager TestWorkflowEngine C++ virtual constructor limitation 3 steps

---

## §25.8 · Técnica 08: Extract and Override Getter (Workaround de Lazy Getter em C++ no `WorkflowEngine` + Alerta de Ciclo de Vida) (pp. 352–355)

> **Ideia simples:** Fecha a grande **lacuna de C++** em `Extract and Override Factory Method (350)` sempre que o construtor apenas *cria* a dependência (`tm`) sem usá-la na construção: inicialize `tm(0)` como nulo no construtor, mova a criação para um **lazy getter** (`virtual TransactionManager* getTransactionManager()`), substitua todos os acessos ao campo pelo getter e sobrescreva em `TestWorkflowEngine`! **Alerta crucial em C++:** cuide da consistência de **ciclo de vida / `delete`** em linguagens sem GC e garanta que TODOS os acessos usem o getter para ninguém desreferenciar nulo.

**Workaround de Lazy Getter em C++ (`WorkflowEngine`, pp. 352–354):** Como C++ não chama virtuais derivadas no construtor base, mova `tm = new TransactionManager(...)` do construtor para um **lazy getter** (`if (tm == 0) { ... } return tm;`), inicialize `: tm(0)` em todos os construtores e roteie todos os acessos pelo getter. `TestWorkflowEngine` sobrescreve `getTransactionManager()` retornando `&transactionManager` (`FakeTransactionManager` acessível diretamente no teste!).

**Quadro Lazy Getter, Alerta de Ciclo de Vida e Quando Usar (pp. 354–355):**
- **Quadro Lazy Getter (p. 354):** Parece getter normal mas cria o objeto na primeira chamada (usado também em Singleton).
- **Alerta de Ciclo de Vida em C++ (p. 354):** Em linguagens sem garbage collector, garanta que a destruição (`delete`) da instância de teste seja compatível com a de produção.
- **Desvantagem e Critério (pp. 354–355):** Risco de alguém usar `tm` antes da inicialização (use o getter em TODOS os pontos). Prefira `Extract and Override Call (348)` para **um único** método problemático e `Extract and Override Getter` quando **vários métodos** do mesmo objeto forem problemáticos!

**5 Passos Exatos (p. 355):**
1. Identifique o objeto que precisa de getter.
2. Extraia toda a lógica de criação do objeto para o getter.
3. Substitua TODOS os usos do objeto por chamadas ao getter e inicialize a referência como `null`/`0` em todos os construtores.
4. Adicione lógica de inicialização preguiçosa na primeira chamada quando a referência for nula.
5. Crie uma subclasse e sobrescreva o getter para fornecer o objeto alternativo nos testes.

### Princípio: Adie a Instanciação de Construtor C++ para um Lazy Getter Sobrescrevível Quando Vários Métodos do Colaborador Bloqueiam Testes
- **Regra:** Inicialize o membro como nulo em todos os construtores, crie preguiçosamente num getter virtual, converta todo acesso para o getter e verifique segurança de destrutor/posse em C++.
- **Por que vale:** Contorna a proibição de dispatch virtual em construtores C++ enquanto substitui um colaborador inteiro de vários métodos em uma única costura.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Apresenta C++ `WorkflowEngine` -> lazy `getTransactionManager()` / `TestWorkflowEngine` (`FakeTransactionManager`), inclui quadro Lazy Getter e alerta de ciclo de vida C++, compara com `Extract and Override Call` (1 método vs. vários) e lista os 5 passos exatos (pp. 352–355).

**Inferência:**
- Se o próprio construtor também *usa* `tm` (não apenas cria), o lazy getter falha durante a construção — mude para `Supersede Instance Variable (404)` ou `Parameterize Constructor (379)`.

*O código reproduz C++ `WorkflowEngine` / `TestWorkflowEngine` das pp. 352–354.*

### Exemplo Prático (Criado): Lazy Getter C++ `getTransactionManager()` Contornando Dispatch Virtual em Construtor (pp. 352–354)
- **Cenário:** C++ `WorkflowEngine()` cria `TransactionManager* tm` (não chamado dentro do construtor), impedindo `Extract and Override Factory Method`.
- **Implementação:** Inicialize `: tm(0)`, mova criação para `getTransactionManager()` virtual preguiçoso, troque cada `tm->` por `getTransactionManager()->` e sobrescreva em `TestWorkflowEngine`.

```text
WorkflowEngine::WorkflowEngine() : tm(0) {}
TransactionManager* WorkflowEngine::getTransactionManager() {
    if (tm == 0) { tm = new TransactionManager(new ModelReader(...), new XMLStore(...)); }
    return tm;
}
class TestWorkflowEngine : public WorkflowEngine {
public: TransactionManager* getTransactionManager() override { return &transactionManager; }
        FakeTransactionManager transactionManager;
};
```

- **Resultado:** Testes substituem `FakeTransactionManager` em C++ e consultam `getTransactionCount()` diretamente.

### Como Aplicar
1. Confirme que o construtor só cria (não invoca) o colaborador e que vários métodos dele são problemáticos.
2. Execute os Passos 1–4: inicializar membro como `0`/`null` em TODOS os construtores, escrever getter virtual preguiçoso e trocar TODOS os acessos diretos.
3. Audite posse/`delete` no destrutor C++, então crie a subclasse sobrescrevendo o getter.
- **Onde usar:** Classes C++ que apenas constroem (sem usar) uma dependência de vários métodos dentro dos construtores.
- **Quando NÃO usar:** Evite quando o construtor usa ativamente o objeto (`Supersede Instance Variable`) ou só 1 método é ruim (`Extract and Override Call`).
- **Verificação:** Zero acessos diretos desprotegidos a `tm`, destrutor lida com `tm == 0` com segurança e `TestWorkflowEngine` passa sem criar `TransactionManager` real.

### Trade-Offs e Erros Comuns
- **`Extract and Override Getter` vs. `Extract and Override Call`?** Getter arrisca ponteiro nulo se faltar um acesso e exige cuidado de vida em C++, mas vence com folga quando muitos métodos do mesmo colaborador precisam ser simulados.
- [Erro comum] Esquecer um acesso direto `tm->...` em algum método (causando crash de ponteiro nulo antes do lazy getter rodar).
- [Erro comum] Retornar um fake alocado na stack pelo getter sobrescrito quando o código de produção faz `delete` no ponteiro.

### Links
- [relates-to] **legacy-code/class-into-test-harness**: Resolve a armadilha de Dependência Oculta em construtores C++ do Capítulo 9 onde fábricas virtuais falham.

- **Termos de busca:** Extract and Override Getter C++ virtual constructor hole lazy getter WorkflowEngine TransactionManager TestWorkflowEngine FakeTransactionManager object lifetime delete null 5 steps

---

## §25.9 · Técnica 09: Extract Implementer (`ModelNode` -> `ProductionModelNode` e Hierarquia Complexa Figs. 25.2–25.4) (pp. 356–361)

> **Ideia simples:** Quando uma classe concreta já possui o **nome perfeito para a interface** (`ModelNode`) e você não tem ferramentas automatizadas — e evita poluir a base com prefixos `I` inconsistentes (`IModelNode`) — transforme a PRÓPRIA classe em interface e empurre estado/métodos concretos para uma nova subclasse `ProductionModelNode`! Funciona limpo em classes isoladas (8 passos; lembre do destrutor virtual puro `~ModelNode() = 0;` com corpo vazio no `.cpp` em C++!). Em hierarquias (`Node -> ModelNode -> LinkageNode`, **Figs. 25.2–25.4**), cria hierarquias paralelas — caso em que Feathers recomenda considerar `Extract Interface (362)` com outros nomes!

**Por Que Extract Implementer Supera Prefixos `I` Inconsistentes (p. 356):** Nomear é a parte difícil de `Extract Interface`. Colocar prefixo `I` fora da convenção da base gera um repositório onde **metade das vezes você erra ao digitar o tipo**! Quando o nome existente (`ModelNode`) é ideal para a interface, copie a declaração para `ProductionModelNode`, limpe campos/privados de `ModelNode`, torne públicos abstratos/virtuais puros (em C++, adicione `virtual ~ModelNode() = 0;` + corpo vazio no `.cpp`), faça `ProductionModelNode` herdar `ModelNode` e troque instanciações via compilador.

**8 Passos Exatos (pp. 358–359):**
1. Copie a declaração da classe com outro nome (convenção: prefixo **`Production`**, ex.: `ProductionModelNode`).
2. Transforme a classe original em interface apagando métodos não públicos e todas as variáveis.
3. Torne todos os métodos públicos abstratos (em C++, cheque overrides não virtuais e destrutor virtual puro).
4. Remova imports/`#include`s desnecessários da interface usando `Lean on the Compiler (315)`.
5. Faça a classe de produção implementar a nova interface.
6. Compile a classe de produção confirmando todas as assinaturas.
7. Compile o restante do sistema para trocar cada instanciação da classe original pela nova classe de produção.
8. Recompile e teste.

**Exemplo Complexo de Hierarquia (`Node -> ModelNode -> LinkageNode`, Figuras 25.2–25.4, pp. 359–361):** Com `ModelNode` entre `Node` concreto e `LinkageNode` (**Fig. 25.2**): aplique Extract Implementer em `Node` (**Fig. 25.3**) e depois em `ModelNode`, gerando hierarquias paralelas (**Fig. 25.4**). Veredito franco de Feathers (p. 361): em hierarquias assim, avalie se **`Extract Interface (362)` com novos nomes** não é muito mais direto!

### Princípio: Preserve Bons Nomes de Abstração Convertendo Classes Concretas Isoladas em Interfaces e Empurrando a Implementação para Baixo
- **Regra:** Use a extração `Production*` em 8 passos para classes isoladas cujo nome já é a interface ideal; mude para `Extract Interface` quando a classe estiver no meio de uma hierarquia.
- **Por que vale:** Preserva nomes limpos de domínio em todos os clientes sem poluição de prefixo `I`, eliminando dependências de header/import.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre C++ `ModelNode` -> `ProductionModelNode` (incluindo destrutor virtual puro `~ModelNode() = 0` + corpo `.cpp`), alerta contra prefixos `I` inconsistentes, lista os 8 passos exatos e mostra hierarquias paralelas Java `Node`/`ModelNode`/`LinkageNode` (Figs. 25.2–25.4) (pp. 356–361).

**Inferência:**
- O Passo 4 (enxugar `#include`s do novo header de interface) é o que entrega os grandes ganhos de tempo de build em C++ do Capítulo 7!

*O código reproduz a interface virtual pura `ModelNode` + destrutor em C++ das pp. 357–358.*

### Exemplo Prático (Criado): Convertendo `ModelNode` C++ em Interface Pura + `ProductionModelNode` (pp. 356–358)
- **Cenário:** `ModelNode` é o nome ideal de abstração, não há ferramenta automatizada e seus campos/headers privados travam testes.
- **Implementação:** Copie membros concretos para `ProductionModelNode : public ModelNode`, reduza `ModelNode` a métodos virtuais puros + `virtual ~ModelNode() = 0;` (definido vazio no `.cpp`), limpe `#include`s e atualize instanciações.

```text
// ModelNode.h (now pure interface, pruned #includes)
class ModelNode {
public:
    virtual ~ModelNode() = 0;
    virtual void addExteriorNode(ModelNode *newNode) = 0;
    virtual void addInternalNode(ModelNode *newNode) = 0;
    virtual void colorize() = 0;
};
// ModelNode.cpp: ModelNode::~ModelNode() {}
// ProductionModelNode.h: class ProductionModelNode : public ModelNode { /* original fields & impl */ };
```

- **Resultado:** Mantém `ModelNode` como interface limpa e leve em todos os chamadores sem prefixo `IModelNode` inconsistente.

### Como Aplicar
1. Verifique se a classe é isolada (sem superclasse + subclasse concretas); caso contrário, prefira `Extract Interface (362)`.
2. Execute os Passos 1–6: copiar para `Production*`, limpar original para interface (+ corpo do destrutor virtual puro em C++), podar imports/includes e implementar.
3. Execute os Passos 7–8: compilar o sistema para atualizar cada `new Classe` para `new ProductionClasse` e testar.
- **Onde usar:** Classes concretas isoladas em C++/Java/C# cujo nome já é a abstração perfeita e referenciado por toda a base.
- **Quando NÃO usar:** Evite quando a classe está no meio de uma cadeia concreta de herança (`Node -> ModelNode -> LinkageNode`) — `Extract Interface` é muito mais simples.
- **Verificação:** Todas as declarações permanecem `ModelNode`, includes desnecessários saíram de `ModelNode.h` e testes usam fakes de `ModelNode`.

### Trade-Offs e Erros Comuns
- **`Extract Implementer` vs. `Extract Interface`?** Extract Implementer evita renomear referências pela base e dispensa prefixo `I`, mas tem mais passos e gera hierarquias paralelas se houver super/subclasses.
- [Erro comum] Esquecer o corpo do destrutor virtual puro `ModelNode::~ModelNode() {}` em um `.cpp` C++ (gerando erro de linkagem).
- [Erro comum] Aplicar Extract Implementer às cegas numa árvore de herança concreta de 4 níveis em vez de `Extract Interface`.

### Links
- [enables] **legacy-code/takes-forever-build-dependencies**: O Passo 4 (podar headers da interface pura) quebra diretamente os gargalos de compilação transitiva em C++ do Capítulo 7.

- **Termos de busca:** Extract Implementer ModelNode ProductionModelNode pure virtual destructor I prefix naming Node ProductionNode LinkageNode Figures 25.2 25.3 25.4 parallel hierarchies 8 steps

---

## §25.10 · Técnica 10: Extract Interface (`PaydayTransaction` / `TransactionLog` -> `TransactionRecorder`, Fig. 25.5 + Armadilha Não Virtual em C++) (pp. 362–368)

> **Ideia simples:** Uma das técnicas **mais seguras** em linguagens estaticamente tipadas — o compilador pega erros imediatamente! Três formas de fazer: (1) ferramenta automatizada, (2) **extração incremental guiada pelo compilador** (`PaydayTransaction` / `TransactionLog` -> `TransactionRecorder` vazio + `FakeTransactionLog`, adicionando APENAS métodos usados como `saveTransaction` e pulando `recordError`, Fig. 25.5), ou (3) copiar/colar em lote quando builds são muito lentos. **ARMADILHA CRÍTICA DE C++ (`BondRegistry` / `PremiumRegistry`, pp. 367–368):** subir um método **não virtual** para uma interface em C++ torna o método de mesmo nome em subclasses `virtual` também, **alterando silenciosamente o comportamento em produção** (não ocorre em Java e é mais seguro em C#)!

**3 Formas e Extração Incremental (`PaydayTransaction` / `TransactionLog`, Figura 25.5, pp. 362–366):** (1) Ferramenta automatizada; (2) Incremental guiada pelo compilador (mais segura manualmente); (3) Copiar/colar em lote (quando o build é lento). Criar `interface TransactionRecorder {}` vazia, fazê-la ser implementada por `TransactionLog` e `FakeTransactionLog` e trocar o parâmetro em `PaydayTransaction` faz o compilador apontar APENAS `saveTransaction(Transaction)` — sem precisar extrair `recordError(int)`! Regra em destaque (p. 366): **'Você não precisa extrair todos os métodos públicos da classe. Apoie-se no compilador (315) para achar os que são usados.'**

**Quadro — Nomeando Interfaces (p. 364):** Evite prefixos `I` (`IAccount`) salvo se já forem convenção do projeto — senão clientes passam a saber se o tipo é interface e remover `I` depois vira mudança pervasiva (ou vira 'mentira sutil'). Escolha nomes de papel (`TransactionRecorder`) ou use `Extract Implementer (356)`.

**4 Passos Exatos (p. 366):**
1. Crie uma nova interface vazia com o nome escolhido (`TransactionRecorder`).
2. Faça a classe concreta (`TransactionLog`) implementar a interface vazia (não pode quebrar nada; compile).
3. Troque o tipo da referência no ponto de uso (`PaydayTransaction`) para a interface.
4. Compile e adicione uma declaração na interface (e no fake) para cada chamada reportada como erro de compilação.

**Quadro CRÍTICO — Extract Interface e Funções Não Virtuais (`BondRegistry` / `PremiumRegistry`, pp. 367–368):** Em C++, se `BondRegistry` tem `newFixedYield` **não virtual** E a subclasse `PremiumRegistry` tem `newFixedYield` com mesma assinatura, puxá-lo para `BondProvider` torna ambos **virtuais** — mudando silenciosamente qual método roda em `disperse(BondRegistry*)`! (Não ocorre em **Java**; mais seguro em **C#**.) **Solução em C++ (p. 368):** se houver subclasses, crie um **novo método virtual com novo nome** delegando ao não virtual/estático!

### Princípio: Extraia Interfaces Estreitas Guiadas pelo Compilador — e Proteja-se Contra Sobrescrita Não Virtual em Subclasses C++
- **Regra:** Comece com interface vazia, adicione APENAS métodos apontados pelo compilador (`saveTransaction`, não `recordError`), evite prefixo `I` inconsistente e em C++ nunca virtualize método não virtual com mesma assinatura em subclasse.
- **Por que vale:** Produz costuras mínimas compatíveis com ISP e risco quase zero, evitando a armadilha silenciosa de promoção virtual do C++.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Lista as 3 formas de fazer `Extract Interface`, percorre Java `PaydayTransaction` / `TransactionLog` -> `TransactionRecorder` (só `saveTransaction`, pulando `recordError`, Fig. 25.5), inclui quadros de Nomeação (`IAccount`) e Funções Não Virtuais em C++ (`BondRegistry`/`PremiumRegistry`/`BondProvider`) e os 4 passos exatos (pp. 362–368).

**Inferência:**
- Extrair apenas os métodos apontados pelo compilador aplica automaticamente o ISP (Cap. 20) enquanto minimiza o código dos fakes de teste.

*O código reproduz `TransactionRecorder` / `FakeTransactionLog` (pp. 365–366) e o perigo C++ `BondRegistry` (p. 367).*

### Exemplo Prático (Criado): Extração Mínima de `TransactionRecorder` para `PaydayTransaction` (pp. 363–366, Fig. 25.5)
- **Cenário:** `PaydayTransaction` exige `TransactionLog` concreto (com `saveTransaction` e `recordError`) no construtor.
- **Implementação:** Crie `interface TransactionRecorder` vazia, faça `TransactionLog` e `FakeTransactionLog` implementá-la, altere `PaydayTransaction` e adicione APENAS `saveTransaction(Transaction)` apontado pelo compilador.

```text
interface TransactionRecorder { void saveTransaction(Transaction transaction); }
public class TransactionLog implements TransactionRecorder { /* saveTransaction + recordError */ }
public class FakeTransactionLog implements TransactionRecorder { public void saveTransaction(Transaction t) {} }
// PaydayTransaction(PayrollDatabase db, TransactionRecorder log) -> compiles without recordError!
```

- **Resultado:** Coloca `PaydayTransaction` em JUnit com interface de 1 método e risco zero de quebrar chamadores.

### Como Aplicar
1. Escolha um nome baseado em papel (`TransactionRecorder`; evite prefixo `I` fora da convenção do projeto).
2. Execute os Passos 1–4: interface vazia -> implementar na classe concreta -> trocar tipo da referência -> adicionar APENAS métodos apontados pelo compilador.
3. Em C++, confirme antes de virtualizar um método não virtual que não há subclasses com mesma assinatura (se houver, crie novo método virtual delegador).
- **Onde usar:** Primeira escolha para quebrar dependências de colaboradores/parâmetros concretos modificáveis em Java, C# e C++.
- **Quando NÃO usar:** Não funciona em interfaces/classes fechadas de terceiros (`HttpServletRequest`, `sealed`/`final` -> use `Adapt Parameter`).
- **Verificação:** Compilador confirma resolução limpa, fake implementa só o necessário e comportamento não virtual de subclasses C++ permanece intacto.

### Trade-Offs e Erros Comuns
- **Extrair APENAS métodos apontados pelo compilador vs. todos os métodos públicos de `TransactionLog`?** Extração mínima guiada pelo compilador coloca testes no ar mais rápido com fakes menores; a interface pode crescer incrementalmente depois.
- [Erro comum] Promover método não virtual C++ numa classe base com subclasses (`BondRegistry`/`PremiumRegistry`) para virtual via interface sem checar mudança silenciosa de dispatch.
- [Erro comum] Copiar cegamente todos os 40 métodos públicos de uma classe numa interface inchada quando o teste só chama 1.

### Links
- [relates-to] **legacy-code/class-into-test-harness**: A técnica principal usada em todo o Capítulo 9 (Irritating Parameter, Hidden Dependency, Onion Parameter) para injetar fakes.

- **Termos de busca:** Extract Interface PaydayTransaction TransactionLog TransactionRecorder FakeTransactionLog saveTransaction recordError Figure 25.5 Interface Naming IAccount subtle lie Non-Virtual Functions C++ BondRegistry PremiumRegistry BondProvider disperse 4 steps

---

## §25.11 · Técnica 11: Introduce Instance Delegator (Quebrando 'Static Cling' em Classes Utilitárias — `BankingServices`) (pp. 369–371)

> **Ideia simples:** Classes utilitárias cheias de métodos estáticos (`BankingServices.updateAccountBalance`, ou `Math` no Java) viram dor de cabeça quando escondem dependências difíceis em teste — condição chamada por Feathers de **'static cling'**. Adicione um **método de instância delegador** na classe utilitária (`public void updateBalance(...) { updateAccountBalance(...); }`), passe uma instância (`BankingServices`) via `Parameterize Method (383)` (ou construtor) e ganhe uma **Costura de Objeto** completa! Quando todos os chamadores migrarem, mova os corpos e delete os estáticos.

**Classes Utilitárias e 'Static Cling' (pp. 369–370):** Classes utilitárias têm só métodos estáticos e constantes (`java.lang.Math` é caso especial porque primitivas Java não são objetos como `1.sin()`). Estáticos só viram problema quando carregam dependências ruins em teste (**'static cling'**). Adicionar um delegador de instância (`updateBalance` delegando a `updateAccountBalance`) em `BankingServices` e passar `BankingServices` em `SomeClass.someMethod(BankingServices)` cria uma Costura de Objeto limpa.

**Estranheza Temporária e Ganho de Longo Prazo (p. 370):** Uma classe utilitária com 10 estáticos e 1–2 delegadores de instância parece estranha no começo — ignore o estranhamento! Isso destrava testes imediatos e permite migrar gradualmente os corpos estáticos para métodos de instância até eliminar os estáticos.

**3 Passos Exatos (p. 371):**
1. Identifique o método estático problemático em teste.
2. Crie um método de instância delegador na classe (`Preserve Signatures (312)`) delegando ao estático.
3. Localize as chamadas ao estático na classe sob teste e use `Parameterize Method (383)` (ou similar) para fornecer uma instância chamando o delegador.

### Princípio: Converta 'Static Cling' em Costuras de Objeto Incrementalmente via Métodos Delegadores de Instância
- **Regra:** Adicione delegadores de instância finos em classes utilitárias estáticas, forneça instâncias via `Parameterize Method`/Construtor e substitua chamadas estáticas até aposentar os estáticos.
- **Por que vale:** Introduz polimorfismo e fakes em classes utilitárias estáticas sem precisar reescrever todos os chamadores de uma vez.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Cita 'static cling', contrasta `Math` do Java com utilitárias comuns, percorre `BankingServices.updateAccountBalance` -> `updateBalance` + `SomeClass`, comenta a remoção futura dos estáticos e lista os 3 passos exatos (pp. 369–371).

**Inferência:**
- Depois que `BankingServices` entra como instância, você pode sobrescrever `updateBalance` em subclasse ou aplicar `Extract Interface`.

*O código reproduz `BankingServices` / `SomeClass` das pp. 369–370.*

### Exemplo Prático (Criado): Quebrando Static Cling em `BankingServices.updateAccountBalance` (pp. 369–370)
- **Cenário:** `SomeClass.someMethod()` chama `BankingServices.updateAccountBalance(id, sum)` estaticamente, atingindo infraestrutura real.
- **Implementação:** Adicione `public void updateBalance(int userID, Money amount)` delegando ao método estático e passe `BankingServices` em `someMethod`.

```text
public class BankingServices {
    public static void updateAccountBalance(int userID, Money amount) { /* ... */ }
    public void updateBalance(int userID, Money amount) { updateAccountBalance(userID, amount); }
}
// In SomeClass: public void someMethod(BankingServices services) { services.updateBalance(id, sum); }
```

- **Resultado:** Destrava uma Costura de Objeto para simular `BankingServices` sem quebrar outros chamadores estáticos do repositório.

### Como Aplicar
1. Identifique a chamada estática problemática (`BankingServices.updateAccountBalance`).
2. Adicione um método delegador de instância na classe utilitária (`Preserve Signatures`, `virtual` em C++).
3. Forneça uma instância à classe testada (`Parameterize Method` / `Parameterize Constructor`) e substitua por fake/subclasse nos testes.
- **Onde usar:** Classes utilitárias estáticas com I/O, banco ou efeitos globais chamadas em vários pontos da base.
- **Quando NÃO usar:** Desnecessário para utilitários matemáticos puros e determinísticos (`Math.sin`) que nunca atrapalham testes.
- **Verificação:** A classe sob teste chama o delegador de instância num fake injetado sem disparar efeitos estáticos reais.

### Trade-Offs e Erros Comuns
- **`Introduce Instance Delegator` vs. `Extract and Override Call`?** Extract and Override Call é mais rápido para um chamador; Introduce Instance Delegator escala para muitos chamadores e permite aposentar a utilitária estática.
- [Erro comum] Evitar Introduce Instance Delegator porque uma classe híbrida estática+instância 'parece estranha' temporariamente.
- [Erro comum] Reescrever todos os 50 chamadores de uma utilitária estática de uma vez antes dos testes existirem.

### Links
- [enables] **legacy-code/the-seam-model**: Converte chamadas estáticas sem Costuras de Objeto em Costuras de Objeto completas (Capítulo 4, p. 40).

- **Termos de busca:** Introduce Instance Delegator static cling utility classes Math BankingServices updateAccountBalance updateBalance Object Seam Parameterize Method 3 steps

---

## §25.12 · Técnica 12: Introduce Static Setter (Singletons `ExternalRouter`, Fábricas Globais `RouterFactory` e Higiene `setUp`/`tearDown`) (pp. 372–376)

> **Ideia simples:** Dados globais mutáveis e Singletons causam 'ação fantasmagórica à distância' em testes. Em **Singletons** (`ExternalRouter` — 3 propriedades: construtor privado, membro estático único, acessor estático `instance()`), relaxe o construtor para `protected`, adicione `setTestingInstance(ExternalRouter*)` (destruindo `_instance` em C++!) e passe `TestingExternalRouter`. Em **Fábricas Globais** (`RouterFactory.makeRouter()`), delegue para uma interface `RouterServer` com `setServer(RouterServer)`. **Sempre proteja testes vizinhos com `setUp()`/`tearDown()`** — e no longo prazo migre para passagem por parâmetro!

**Padrão Singleton (3 Propriedades, p. 372) e `ExternalRouter` em C++ (pp. 372–374):** Singletons têm 3 traços: (1) construtores privados, (2) membro estático único, (3) acessor estático (`instance()`). Relaxar o construtor para `protected` e criar `setTestingInstance(ExternalRouter*)` (com `delete _instance;`) permite injetar `TestingExternalRouter` retornando `FakeDispatcher`. Por que relaxar encapsulamento? *'Proteção de acesso evita erros; testes são a ferramenta mais forte.'* Rejeita flags booleanas ou `#ifdef` dentro da classe de produção. Alternativa (p. 374): `Extract Interface (362)` no singleton (mais invasivo; o destino real é deixar de ser global).

**Fábricas Globais (`RouterFactory` -> `RouterServer`, p. 375) e Higiene `setUp`/`tearDown` (pp. 375–376):** Para fábricas estáticas que criam instâncias novas (`RouterFactory.makeRouter()`), delegue a um `RouterServer` estático trocável via `setServer(RouterServer)`. Como setters estáticos mutam **estado compartilhado entre todos os testes**, limpe globais com estado em `setUp()` e `tearDown()` (`Node.count = 0;`)!

**Saída de Longo Prazo e Caso Embarcado (p. 376):** Cirurgia é feia no começo; depois passe o serviço por parâmetro via superclasse comum (como no sistema embarcado com objetos de memória e erro criados na inicialização).

**3 Passos Exatos (p. 376):**
1. Reduza a proteção do construtor (`private` -> `protected`) para permitir subclasse fake.
2. Adicione um setter estático recebendo a instância do singleton, destruindo corretamente a instância anterior antes de atribuir a nova.
3. Se precisar acessar membros privados/protegidos para configurar o teste, crie subclasse ou extraia interface.

### Princípio: Troque a Trava de Construtor Privado por um Setter Estático de Teste + Isolamento Estrito em `setUp`/`tearDown`
- **Regra:** Relaxe construtores de singletons para `protected`, adicione `setTestingInstance` (ou delegado `RouterServer` para fábricas estáticas), destrua instâncias antigas em C++ e resete estado global em `setUp`/`tearDown`.
- **Por que vale:** Testes automatizados evitam muito mais erros em produção do que travas de construtor privado, e `tearDown` evita contaminação entre testes.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Define as 3 propriedades do Singleton ('ação fantasmagórica à distância'), percorre C++ `ExternalRouter::setTestingInstance` / `TestingExternalRouter` e Java `RouterFactory` / `RouterServer`, prescreve limpeza `setUp`/`tearDown` (`Node.count = 0`), relata o caso embarcado e lista os 3 passos exatos (pp. 372–376).

**Inferência:**
- Lembre do Once Dilemma do Capítulo 14: `Introduce Static Setter` só funciona em singletons que VOCÊ controla — singletons externos exigem wrapper.

*O código reproduz C++ `ExternalRouter` (pp. 373–374) e Java `RouterFactory`/`RouterServer` (p. 375).*

### Exemplo Prático (Criado): C++ `ExternalRouter::setTestingInstance` e Java `RouterFactory.setServer` (pp. 373–375)
- **Cenário:** `MessageRouter` chama o singleton `ExternalRouter::instance()->getDispatcher()`; outra classe chama a fábrica estática `RouterFactory.makeRouter()`.
- **Implementação:** Torne o construtor de `ExternalRouter` `protected` + `setTestingInstance` (com `delete _instance`); delegue `RouterFactory.makeRouter()` a `RouterServer` trocável.

```text
// C++ Singleton:
void ExternalRouter::setTestingInstance(ExternalRouter *newInstance) { delete _instance; _instance = newInstance; }
// Java Global Factory:
interface RouterServer { Router makeRouter(); }
public class RouterFactory { static RouterServer server = () -> new EWNRouter(); static Router makeRouter() { return server.makeRouter(); } static void setServer(RouterServer s) { server = s; } }
```

- **Resultado:** Substitui dispatchers e routers fakes nos testes sem alterar os chamadores.

### Como Aplicar
1. Confirme que você controla o código do singleton/fábrica (senão envolva conforme Once Dilemma do Cap. 14).
2. Execute os 3 passos (construtor `protected` + `setTestingInstance` destruindo instância C++ anterior, ou delegado `RouterServer`).
3. Adicione resets em `setUp()` e `tearDown()` sempre que estado global puder vazar entre testes.
- **Onde usar:** Singletons e fábricas globais estáticas próprias bloqueando isolamento de testes em vários chamadores.
- **Quando NÃO usar:** Evite flags booleanas de teste ou `#ifdef` dentro de singletons de produção; não se aplica a bibliotecas fechadas de terceiros.
- **Verificação:** Testes passam em qualquer ordem de execução sem vazamento de estado global nem vazamento de memória em C++.

### Trade-Offs e Erros Comuns
- **Relaxar construtor + `setTestingInstance` vs. `Extract Interface` no singleton?** Construtor protegido + setter estático é bem menos invasivo no início; `Extract Interface` exige alterar tipos em todo lugar sem eliminar o acesso global.
- [Erro comum] Esquecer de resetar globais com estado no `tearDown()`, gerando suítes flaky dependentes de ordem.
- [Erro comum] Omitir `delete _instance` no `setTestingInstance` em C++ ou poluir o singleton de produção com `if (testingFlag)`.

### Links
- [contrasts-with] **legacy-code/dependencies-on-libraries**: Contrasta diretamente com o Once Dilemma do Capítulo 14 (p. 198), que explica por que `Introduce Static Setter` não funciona em singletons externos.

- **Termos de busca:** Introduce Static Setter spooky action at a distance Singleton 3 properties ExternalRouter setTestingInstance TestingExternalRouter FakeDispatcher RouterFactory RouterServer setUp tearDown Node.count embedded system 3 steps

---

## §25.13 · Técnica 13: Link Substitution (Bibliotecas Dummy em C para Data Sinks, Listas de Sensoriamento e Substituição de Classpath Java) (pp. 377–378)

> **Ideia simples:** Em linguagens procedurais como C (sem herança/interfaces), troque funções de produção (`void account_deposit(int amount)`) na **linkagem** construindo uma biblioteca dummy com assinaturas idênticas — gravando chamadas numa lista global (`g_calls`) para sensoriamento. Brilha ao simular bibliotecas externas que são **puros data sinks** (como **bibliotecas gráficas**, onde retornos quase não importam)! Pouco prático em classes C++ pelo **name mangling**, mas funciona também em **Java** via **classpath**.

**Link Substitution em C e Sensoriamento (`account_deposit`, p. 377):** Crie uma biblioteca dummy definindo `void account_deposit(int amount)` com assinatura exata; para sensoriamento, registre cada chamada numa lista global (`g_calls` com `ACC_DEPOSIT` e `arg0 = amount`) e valide ordem/argumentos nos testes.

**Aplicabilidade por Linguagem (p. 377):**
- **Bibliotecas externas em C (MELHOR):** Especialmente **puros data sinks** (ex.: **bibliotecas gráficas** cujos retornos raramente importam).
- **Classes C++ (EVITAR):** **Name mangling** dos compiladores C++ dificulta muito.
- **Java (SUPORTADO):** Crie classes fake com os mesmos nomes/métodos e ajuste o **classpath** para resolvê-las no lugar das reais.

**3 Passos Exatos (p. 378):**
1. Identifique as funções ou classes que deseja simular.
2. Produza definições alternativas (biblioteca dummy ou classes fake) com assinaturas idênticas.
3. Ajuste o build/classpath para incluir as definições alternativas no lugar das de produção.

### Princípio: Substitua Bibliotecas Procedurais C (Especialmente Data Sinks) ou Classes Java na Linkagem ou Classpath
- **Regra:** Mantenha o código C de produção intocado linkando uma biblioteca dummy só de teste (gravando chamadas em lista global quando preciso), mirando APIs data sink em vez de classes C++.
- **Por que vale:** Destrava testes unitários para módulos C legados e sinks gráficos/hardware sem editar os arquivos-fonte de produção.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstra C `account_deposit` gravando em `g_calls`, destaca data sinks puros como bibliotecas gráficas, alerta sobre name mangling em C++, cita substituição via classpath em Java e lista os 3 passos exatos (pp. 377–378).

**Inferência:**
- Lembre do alerta do Capítulo 19: Link Substitution coloca código procedural sob teste, mas NÃO melhora o design interno — use Object Seams ou ponteiros de função se precisar de flexibilidade em produção.

*O código reproduz o fake de sensoriamento C `account_deposit` da p. 377.*

### Exemplo Prático (Criado): Stub de Sensoriamento em Linkagem C para `account_deposit(int amount)` (p. 377)
- **Cenário:** Um módulo C procedural chama `account_deposit(int amount)` numa biblioteca externa sem costuras OO.
- **Implementação:** Defina `account_deposit` numa biblioteca dummy de teste que grava `ACC_DEPOSIT` em `g_calls` e linke o teste contra a biblioteca dummy.

```text
void account_deposit(int amount) {
    struct Call *call = (struct Call *)calloc(1, sizeof(struct Call));
    call->type = ACC_DEPOSIT;
    call->arg0 = amount;
    append(g_calls, call);
}
```

- **Resultado:** Testes verificam sequências exatas de chamadas e argumentos sem alterar o código C de produção.

### Como Aplicar
1. Identifique funções C externas (especialmente data sinks como gráficos/logs) ou classes Java a simular.
2. Escreva uma biblioteca dummy (com log global de sensoriamento se precisar verificar chamadas) com assinaturas idênticas.
3. Configure o Makefile/linker/classpath de teste para resolver os símbolos na biblioteca dummy.
- **Onde usar:** Bases C procedurais chamando bibliotecas gráficas/hardware/C externas; isolamento via classpath em Java.
- **Quando NÃO usar:** Evite para classes C++ (name mangling) e quando precisar de flexibilidade em produção (use ponteiros de função ou Object Seams).
- **Verificação:** O binário de teste linka na biblioteca dummy e asserções inspecionam `g_calls` sem tocar bibliotecas de produção.

### Trade-Offs e Erros Comuns
- **`Link Substitution` vs. `Replace Function with Function Pointer`?** Link Substitution dispensa editar código-fonte mas exige fatiar builds/bibliotecas e não varia em produção; ponteiros de função exigem pequenas edições sem mexer no build.
- [Erro comum] Tentar simular métodos de classes C++ com name mangling via Link Substitution em vez de usar costuras OO.
- [Erro comum] Esconder hacks complexos de build em Makefiles de teste sem documentar claramente a Link Seam (Cap. 4).

### Links
- [implements] **legacy-code/the-seam-model**: Implementa diretamente a Link Seam do Capítulo 4 (p. 36) para bibliotecas C e classpaths Java.

- **Termos de busca:** Link Substitution C account_deposit g_calls ACC_DEPOSIT pure data sinks graphics libraries C++ name mangling Java classpath 3 steps

---

## §25.14 · Técnica 14: Parameterize Constructor (Sobrecargas Encadeadas em `MailChecker` e Ressalva de Argumento Padrão em C++) (pp. 379–382)

> **Ideia simples:** Uma das técnicas mais usadas por Feathers! Quando um construtor cria um colaborador internamente (`this.receiver = new MailReceiver();`), externalize a criação adicionando uma sobrecarga `MailChecker(MailReceiver, int)` enquanto o construtor original delega via `this(new MailReceiver(), checkPeriodSeconds);` para **nenhum cliente existente precisar mudar**! **2 Ressalvas:** (1) expõe o tipo do colaborador na interface pública; (2) **argumentos padrão em C++** (`EquipmentDispatcher *d = new EquipmentDispatcher`) evitam sobrecarga MAS obrigam o `.h` a dar `#include` em vez de forward declaration — por isso Feathers raramente os usa!

**Preservação por Encadeamento de Construtores (`MailChecker`, pp. 379–381):** Muitos evitam `Parameterize Constructor` achando que todos os clientes terão de mudar. Basta copiar `MailChecker(int checkPeriodSeconds)`, adicionar `MailReceiver receiver` na cópia, trocar `new MailReceiver()` por `this.receiver = receiver;` e fazer o construtor original encaminhar com `this(new MailReceiver(), checkPeriodSeconds);`!

**Ressalvas e Argumento Padrão em C++ (pp. 381–382):**
- **Desvantagem leve (p. 381):** Expõe `MailReceiver` no construtor público (risco pequeno).
- **Ressalva de Argumento Padrão C++ (`AssemblyPoint`, pp. 381–382):** `AssemblyPoint(EquipmentDispatcher *d = new EquipmentDispatcher);` obriga o header a dar **`#include`** em vez de usar **forward declaration** (piorando tempos de build do Cap. 7!). Por isso Feathers raramente usa argumentos padrão.
- **Sem encadeamento de construtores (Passo 3, p. 382):** Quando a linguagem não permite chamar um construtor de outro, extraia a lógica comum para um método auxiliar.

**3 Passos Exatos (p. 382):**
1. Identifique o construtor a parametrizar e faça uma cópia dele.
2. Adicione o parâmetro na cópia, remova o `new` e atribua o parâmetro ao campo de instância.
3. Se a linguagem permitir chamar um construtor de outro (`this(...)`), substitua o corpo antigo por uma chamada ao novo passando `new ...`; senão extraia a duplicação para um método auxiliar.

### Princípio: Externalize Dependências de Construtor via Sobrecargas Encadeadas Compatíveis (Não Argumentos Padrão em C++)
- **Regra:** Mantenha a assinatura original encaminhando para a nova sobrecarga parametrizada (`this(new Colaborador(), ...)`), evitando argumentos padrão acopladores de header em C++.
- **Por que vale:** Entrega injeção limpa por construtor para testes sem alterar chamadores de produção e preservando forward declarations em C++.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre passo a passo Java `MailChecker` (`MailReceiver`), nota o risco leve de dependência de clientes, alerta contra argumentos padrão em C++ (`AssemblyPoint`/`EquipmentDispatcher`) quebrando forward declarations e lista os 3 passos exatos (pp. 379–382).

**Inferência:**
- Combine com `Extract Interface (362)` quando o próprio `MailReceiver` for difícil de instanciar ou estender em testes.

*O código reproduz `MailChecker` (p. 381) e a ressalva `AssemblyPoint` em C++ (p. 382).*

### Exemplo Prático (Criado): Parametrização Retrocompatível do Construtor de `MailChecker` (pp. 379–381)
- **Cenário:** `MailChecker(int checkPeriodSeconds)` cria `this.receiver = new MailReceiver();` diretamente no construtor.
- **Implementação:** Adicione `MailChecker(MailReceiver, int)` e reescreva o construtor de 1 argumento chamando `this(new MailReceiver(), checkPeriodSeconds);`.

```text
public class MailChecker {
    public MailChecker(int checkPeriodSeconds) { this(new MailReceiver(), checkPeriodSeconds); }
    public MailChecker(MailReceiver receiver, int checkPeriodSeconds) {
        this.receiver = receiver;
        this.checkPeriodSeconds = checkPeriodSeconds;
    }
}
```

- **Resultado:** Testes passam `FakeMailReceiver` enquanto todos os chamadores continuam usando `new MailChecker(60)`.

### Como Aplicar
1. Copie o construtor existente e adicione o parâmetro da dependência (trocando `new` por atribuição).
2. Encaminhe o construtor original para a nova sobrecarga (ou extraia auxiliar de inicialização se não houver encadeamento).
3. Em C++, prefira sobrecargas separadas definidas no `.cpp` em vez de argumentos padrão `= new ...` nos headers `.h`.
- **Onde usar:** Escolha padrão sempre que um construtor esconde `new` de um colaborador (Java, C#, C++).
- **Quando NÃO usar:** Evite se expor a dependência no construtor público for inaceitável (`Extract and Override Factory Method`) ou se um campo extra pesar na memória em milhares de instâncias (Cap. 9).
- **Verificação:** Todos os chamadores de produção compilam inalterados e testes injetam fake via a nova sobrecarga.

### Trade-Offs e Erros Comuns
- **Construtor sobrecarregado em C++ vs. argumento padrão `= new EquipmentDispatcher`?** Argumentos padrão economizam 3 linhas mas exigem `#include` no header no lugar de forward declaration; sobrecargas preservam barreiras de compilação.
- [Erro comum] Colocar `= new HeavyDependency()` como argumento padrão em header C++, destruindo velocidade de compilação por forward declaration.
- [Erro comum] Alterar diretamente o construtor existente quebrando 40 chamadores em vez de manter um construtor de encaminhamento.

### Links
- [relates-to] **legacy-code/class-into-test-harness**: Técnica central para Dependência Oculta do Capítulo 9 (`MailingDispatcher`), observando o trade-off de memória do Cap. 9.

- **Termos de busca:** Parameterize Constructor MailChecker MailReceiver constructor chaining this default arguments C++ AssemblyPoint EquipmentDispatcher forward declaration header coupling 3 steps

---

## §25.15 · Técnica 15: Parameterize Method (Sobrecarga de Encaminhamento `TestCase::run()` -> `run(TestResult*)`) (pp. 383–384)

> **Ideia simples:** Quando um método cria um colaborador internamente (`m_result = new TestResult;` em `TestCase::run()`), externalize-o criando uma sobrecarga `run(TestResult *result)` e mantendo `run()` original encaminhando (`run(new TestResult);`)! Se sobrecarregar o mesmo nome parecer confuso, use o tipo no nome (`runWithTestResult(TestResult)`). Observe o mesmo trade-off de `Parameterize Constructor`: clientes podem passar a depender de `TestResult` — se indesejável, considere `Extract and Override Factory Method (350)`.

**Mecanismo e Exemplo C++ (`TestCase::run`, p. 383):** `TestCase::run()` originalmente fazia `m_result = new TestResult;`. Copiando para `void TestCase::run(TestResult *result)` com `m_result = result;` e reduzindo `run()` a `{ run(new TestResult); }`, testes passam um `TestResult*` fake sem quebrar nenhum chamador.

**Alternativa de Nomeação e Trade-Off (p. 384):** Sobrecarga com o mesmo nome funciona em C++, Java e C#, mas pode confundir leitores (ou acumular sobrecargas, Cap. 9 p. 126); alternativa: incluir o tipo no nome (`runWithTestResult(TestResult)`). Assim como em `Parameterize Constructor (379)`, expõe o tipo aos clientes — considere `Extract and Override Factory Method (350)` se isso for problema.

**3 Passos Exatos (p. 384):**
1. Identifique o método a parametrizar e faça uma cópia dele.
2. Adicione o parâmetro para o objeto criado internamente, remova o `new` e atribua o parâmetro à variável.
3. Apague o corpo do método original e encaminhe para o método parametrizado passando a expressão original de criação.

### Princípio: Externalize Criação de Objetos Locais de Método via Sobrecarga de Encaminhamento
- **Regra:** Duplique o método com um novo parâmetro para o objeto criado internamente e transforme a assinatura original num wrapper de encaminhamento de 1 linha.
- **Por que vale:** Habilita sensoriamento e separação em segundos com zero impacto nos chamadores de produção.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstra C++ `TestCase::run()` -> `run(TestResult*)`, sugere `runWithTestResult(TestResult)` quando sobrecarga confundir, aponta o trade-off frente a `Extract and Override Factory Method (350)` e lista os 3 passos exatos (pp. 383–384).

**Inferência:**
- Evita adicionar campos extras por objeto quando o colaborador só é necessário durante uma chamada (resolvendo o peso de memória do Cap. 9).

*O código reproduz C++ `TestCase::run` da p. 383.*

### Exemplo Prático (Criado): Sobrecarga de Encaminhamento `TestCase::run()` -> `run(TestResult*)` (p. 383)
- **Cenário:** `TestCase::run()` instancia `new TestResult` internamente, bloqueando sensoriamento.
- **Implementação:** Adicione `run(TestResult *result)` recebendo o colaborador e faça `run()` chamar `run(new TestResult);`.

```text
void TestCase::run() { run(new TestResult); }
void TestCase::run(TestResult *result) {
    delete m_result; m_result = result;
    try { setUp(); runTest(m_result); } catch (exception& e) { result->addFailure(e, this); }
    tearDown();
}
```

- **Resultado:** Permite que testes injetem um `TestResult` de sensoriamento mantendo todos os chamadores de `run()` intactos.

### Como Aplicar
1. Copie o método, adicione o parâmetro colaborador e troque `new ...` pela atribuição do parâmetro.
2. Encaminhe a assinatura original para a versão parametrizada passando o `new ...` original.
3. Escolha sobrecarga com o mesmo nome (`run(TestResult*)`) ou nome explícito (`runWithTestResult`) conforme clareza do time.
- **Onde usar:** Métodos que criam um colaborador transitoriamente no corpo e que os testes precisam detectar ou substituir.
- **Quando NÃO usar:** Evite quando expor o tipo na interface pública for arriscado (`Extract and Override Factory Method`) ou gerar excesso de sobrecargas.
- **Verificação:** Chamadores de produção invocam `run()` sem mudanças e testes invocam `run(fakeResult)` com sensoriamento completo.

### Trade-Offs e Erros Comuns
- **Sobrecarga com mesmo nome (`run(TestResult*)`) vs. nome distinto (`runWithTestResult`)?** Sobrecarga com mesmo nome é idiomática em Java/C++/C#; nome distinto (`runWithTestResult`) evita confusão quando já há muitas sobrecargas.
- [Erro comum] Quebrar todos os chamadores adicionando parâmetro obrigatório sem manter a sobrecarga de encaminhamento.
- [Erro comum] Deixar posse de memória ambígua ao passar ponteiros crus em C++ (`delete m_result` em um fake de stack!).

### Links
- [relates-to] **legacy-code/class-into-test-harness**: Conecta-se à comparação de trade-offs do Capítulo 9 entre `Parameterize Constructor` e `Parameterize Method` (p. 126).

- **Termos de busca:** Parameterize Method TestCase run TestResult forwarding overload runWithTestResult Extract and Override Factory Method 3 steps

---

## §25.16 · Técnica 16: Primitivize Parameter (`Sequence::hasGapFor` -> `SequenceHasGapFor(vector<unsigned int>)` e Suas 5 Desvantagens Terríveis) (pp. 385–387)

> **Ideia simples:** Uma técnica de emergência de **'costas contra a parede'**: quando classes de domínio (`Sequence` e `Event` num editor musical) puxam o sistema inteiro e persistência para o teste, crie via TDD uma função livre operando sobre uma **representação intermediária de primitivos** (`SequenceHasGapFor(vector<unsigned int>, vector<unsigned int>)`) e delegue a partir de `Sequence` (`getDurationsCopy()`). Feathers lista francamente **5 coisas horríveis** que isso faz (expõe representação interna, piora clareza, cria `getDurationsCopy` sem teste, duplica dados, adia quebrar dependências reais) — use SÓ quando for trazer `Sequence` para teste depois (ou evoluir para `Sprout Class`, ex.: `GapFinder`)!

**Exemplo de Composição Musical (`Sequence::hasGapFor`, pp. 385–386):** Adicionar `bool Sequence::hasGapFor(Sequence& pattern) const` esbarra em `Sequence` e `Event` acoplados ao sistema inteiro e persistência. Como o cálculo só precisa das **durações** dos eventos, fazemos TDD da função livre `SequenceHasGapFor(vector<unsigned int>, vector<unsigned int>)` e adicionamos `getDurationsCopy()` em `Sequence` para delegar.

**As 5 Coisas Horríveis Listadas por Feathers (p. 386):**
1. **Expôs a representação interna** de `Sequence`.
2. **Piorou a compreensão** ao jogar lógica numa função livre.
3. **Escreveu código sem teste** (`getDurationsCopy()` ficou sem teste).
4. **Duplicou dados** no sistema.
5. **Adiou o problema real** — ainda não quebrou o acoplamento entre domínio e infraestrutura.
**Quando Aceitável (p. 387):** Apenas de costas contra a parede E comprometido em trazer a classe para teste depois — ou como precursor de `Sprout Class (63)` (envolvendo em `GapFinder`).

**2 Passos Exatos (p. 387):**
1. Desenvolva uma função livre sob testes usando uma representação intermediária de primitivos.
2. Adicione um método na classe intestável que monta essa representação e delega para a nova função.

### Princípio: Trate `Primitivize Parameter` Como Saída de Emergência — Depois Incorpore de Volta ou Promova a `Sprout Class`
- **Regra:** Use representações intermediárias primitivas (`vector<unsigned int>`) APENAS quando dependências transitivas inviabilizarem instanciar a classe sob prazo apertado, planejando incorporá-la depois ou evoluir para `Sprout Class` (`GapFinder`).
- **Por que vale:** Entrega o algoritmo testado sob bloqueio imediato, mantendo explícitos seus 5 custos de design para não normalizar dívida técnica.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre `Sequence::hasGapFor` -> `SequenceHasGapFor(vector<unsigned int>)` + `getDurationsCopy()`, lista todas as 5 desvantagens exatas, sugere `Sprout Class` (`GapFinder`) e fornece os 2 passos exatos (pp. 385–387).

**Inferência:**
- Contrasta com `Sprout Class` do Capítulo 6: envolver a função livre em `GapFinder` mitiga imediatamente a desvantagem #2 mantendo testes limpos.

*O código reproduz `Sequence::hasGapFor` / `getDurationsCopy` da p. 386.*

### Exemplo Prático (Criado): Extração Primitiva Emergencial para `Sequence::hasGapFor` (pp. 385–386)
- **Cenário:** `Sequence` e `Event` puxam toda a camada de persistência nos testes, bloqueando `hasGapFor(Sequence& pattern)`.
- **Implementação:** Faça TDD de `SequenceHasGapFor(vector<unsigned int>, vector<unsigned int>)` e delegue via `Sequence::getDurationsCopy()`.

```text
bool Sequence::hasGapFor(Sequence& pattern) const {
    return SequenceHasGapFor(getDurationsCopy(), pattern.getDurationsCopy());
}
// Test-driven free function on primitive vector<unsigned int> durations (later wrap as GapFinder / fold back in).
```

- **Resultado:** Entrega o algoritmo de lacunas testado apesar do grafo intestável, com plano claro para quitar suas 5 desvantagens.

### Como Aplicar
1. Confirme que quebrar dependências diretamente ou usar `Sprout Class` realmente excede o orçamento de tempo atual.
2. Execute os 2 passos: TDD de função livre sobre primitivos -> adicionar conversor mínimo + delegador na classe hospedeira.
3. Registre a dívida para evoluir a `Sprout Class` (`GapFinder`) ou trazer `Sequence` para teste e reincorporar o método.
- **Onde usar:** Último recurso sob prazo apertado em grafos acoplados a persistência onde o cálculo só depende de números/strings simples.
- **Quando NÃO usar:** NÃO use como hábito padrão — deixa o código pior e adia o desacoplamento arquitetural real.
- **Verificação:** O algoritmo primitivo tem testes completos e a cola de conversão (`getDurationsCopy`) fica mínima e cuidadosamente revisada.

### Trade-Offs e Erros Comuns
- **`Primitivize Parameter` vs. quebrar dependências de persistência em `Sequence` agora?** Primitivizar entrega a feature testada hoje ao custo de 5 defeitos conhecidos; quebrar `Sequence` corretamente demora mais no início mas resolve a raiz para todas as features futuras.
- [Erro comum] Tratar Primitivize Parameter como arquitetura permanente em vez de reincorporá-lo ou envolvê-lo em `Sprout Class`.
- [Erro comum] Colocar lógica condicional complexa dentro do conversor sem teste (`getDurationsCopy`) em vez de dentro da função primitiva testada.

### Links
- [relates-to] **legacy-code/not-much-time-sprout-wrap**: Liga-se explicitamente a `Sprout Class (63)` (`GapFinder`) do Capítulo 6 como evolução mais limpa a partir de `Primitivize Parameter`.

- **Termos de busca:** Primitivize Parameter Sequence hasGapFor Event music composition SequenceHasGapFor getDurationsCopy 5 horrible things GapFinder Sprout Class back against the wall 2 steps

---

## §25.17 · Técnica 17: Pull Up Feature (`Scheduler.getDeadtime` -> `abstract class SchedulingServices`) (pp. 388–391)

> **Ideia simples:** Quando você precisa alterar um **grupo coeso de métodos** (`Scheduler.getDeadtime()` + `items`, `notShared`, `getClockTime`, `getStandardFinish`) que **NÃO toca direta nem indiretamente** as dependências ruins da classe (`updateScheduleItem`/`validate` indo ao banco), suba esse grupo para uma nova **superclasse abstrata** (`abstract class SchedulingServices`), deixando as dependências ruins em `Scheduler`, e teste via subclasse concreta (`TestingSchedulingServices`)! Por que **`abstract`**? Para ninguém achar que uma classe concreta nunca instanciada é 'código morto'.

**Quando Usar (`Scheduler` -> `SchedulingServices`, pp. 388–390):** `getDeadtime()` usa vários membros de instância (`items`, `notShared`, `clockTime`, `getStandardFinish`), inviabilizando `Expose Static Method (345)`, enquanto `Break Out Method Object (330)` seria pesado demais. Como `getDeadtime()` não toca a dependência de banco de `validate()`, subir o grupo para `abstract class SchedulingServices` permite testar via `TestingSchedulingServices` sem tocar no banco!

**Honestidade de Design e Por Que `abstract` (p. 391):** Usar herança assim é menos ideal que delegar validação a um objeto separado, mas com `Preserve Signatures (312)` + `Lean on the Compiler (315)` é muito mais seguro antes dos testes; delegação vem depois. **Por que `abstract` (p. 391)?** Para que toda classe concreta na base seja realmente instanciada e não pareça 'código morto'!

**5 Passos Exatos (p. 391):**
1. Identifique os métodos a subir.
2. Crie uma superclasse `abstract` (`SchedulingServices`).
3. Copie os métodos para a superclasse e compile.
4. Copie cada referência faltante apontada pelo compilador (`Preserve Signatures (312)`).
5. Com ambas compilando, crie a subclasse de teste (`TestingSchedulingServices`) com os auxiliares de configuração (`addItem`).

### Princípio: Suba Grupos de Funcionalidades Sem Dependências Ruins para uma Superclasse Abstrata para Testar Isolado
- **Regra:** Quando um grupo de métodos não tiver ligação direta ou indireta com as dependências ruins da classe, suba-o para uma superclasse `abstract` guiado pelo compilador e teste via subclasse concreta.
- **Por que vale:** Verificado mecanicamente pelo compilador, evita instanciar dependências de banco/UI sem relação e deixa a intenção `abstract` clara até refatorar para delegação.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstra Java `Scheduler.getDeadtime` -> `abstract class SchedulingServices` / `TestingSchedulingServices`, explica por que tornar a superclasse `abstract` evita aparência de 'código morto', aponta delegação futura e lista os 5 passos exatos (pp. 388–391).

**Inferência:**
- Note a simetria com a Técnica 18 (`Push Down Dependency`): `Pull Up Feature` sobe o grupo *bom*; `Push Down Dependency` empurra as dependências *ruins* para baixo!

*O código reproduz `SchedulingServices` / `TestingSchedulingServices` das pp. 389–390.*

### Exemplo Prático (Criado): Subindo `getDeadtime()` para `abstract class SchedulingServices` (pp. 388–390)
- **Cenário:** `Scheduler` mistura `updateScheduleItem`/`validate` acoplados ao banco com `getDeadtime()` puro.
- **Implementação:** Extraia `abstract class SchedulingServices` com `items`, `notShared`, `getClockTime`, `getStandardFinish`, `getDeadtime()`, faça `Scheduler` estendê-la e teste via `TestingSchedulingServices`.

```text
public abstract class SchedulingServices {
    protected List items;
    protected boolean notShared(ScheduleItem i) { ... }
    public int getDeadtime() { /* pure loop over items */ }
}
public class Scheduler extends SchedulingServices { /* DB-coupled updateScheduleItem/validate stays here */ }
public class TestingSchedulingServices extends SchedulingServices { public void addItem(ScheduleItem i) { items.add(i); } }
```

- **Resultado:** Testes exercitam `getDeadtime()` sem nenhuma dependência de banco de dados.

### Como Aplicar
1. Confirme que o grupo-alvo não toca direta ou indiretamente as dependências ruins.
2. Execute os Passos 1–4: criar superclasse `abstract` -> mover métodos -> deixar o compilador apontar campos/auxiliares faltantes -> mover com `Preserve Signatures`.
3. Instancie `Testing<Superclasse>` com auxiliares de setup, escreva testes e planeje migrar para delegação depois.
- **Onde usar:** Classes onde um grupo de métodos de instância é bloqueado por métodos de banco/UI sem relação no resto da classe.
- **Quando NÃO usar:** Não funciona se o próprio grupo chama as dependências ruins — use `Push Down Dependency (392)` ou `Subclass and Override Method (401)`.
- **Verificação:** Superclasse é `abstract`, compila livre de imports de banco/UI e `TestingSchedulingServices` roda verde em milissegundos.

### Trade-Offs e Erros Comuns
- **`Pull Up Feature` vs. extrair um validador por delegação imediatamente?** Delegação é melhor design mas mais arriscada sem testes; `Pull Up Feature` apoia-se no compilador com segurança para colocar testes primeiro.
- [Erro comum] Deixar a nova superclasse concreta quando a produção nunca a instancia diretamente (dando falsa impressão de 'código morto').
- [Erro comum] Tentar Pull Up Feature quando o método-alvo chama transitivamente a dependência ruim de banco.

### Links
- [relates-to] **legacy-code/big-class-responsibilities**: Ajuda a isolar uma responsabilidade coesa de uma classe grande emaranhada (Cap. 20) antes dos testes.

- **Termos de busca:** Pull Up Feature Scheduler getDeadtime abstract class SchedulingServices TestingSchedulingServices dead code Preserve Signatures Lean on the Compiler 5 steps

---

## §25.18 · Técnica 18: Push Down Dependency (`OffMarketTradeValidator` -> `WindowsOffMarketTradeValidator` / `TestingOffMarketTradeValidator`) (pp. 392–395)

> **Ideia simples:** Quando dependências pervasivas de ambiente (como MFC `AfxMessageBox` e `SubmitDialog` em `OffMarketTradeValidator` C++) impedem até de **compilar/linkar** a classe em teste — inviabilizando `Subclass and Override Method (401)` — torne a classe original **abstrata** (`virtual void showMessage() = 0;`), empurre campos/métodos de ambiente para uma subclasse de produção nomeada pelo ambiente (`WindowsOffMarketTradeValidator`) e teste via `TestingOffMarketTradeValidator` anulando `showMessage()`!

**Quando Usar e Exemplo C++ (`OffMarketTradeValidator`, pp. 392–394):** `OffMarketTradeValidator::isValid()` chama `showMessage()`, que invoca UI Windows (`AfxMessageBox`, `SubmitDialog::DoModal`, `g_dispatcher`). `Subclass and Override Method` simples ainda obrigaria linkar código de UI Windows no binário de teste! Empurrar `showMessage()` para `WindowsOffMarketTradeValidator` e declarar `virtual void showMessage() = 0;` em `OffMarketTradeValidator` abstrato deixa `TestingOffMarketTradeValidator` compilar e testar `isValid()` sem UI Windows! Depois, suba a lógica de retry e delegue só a UI pura.

**6 Passos Exatos (pp. 394–395):**
1. Tente compilar a classe problemática no harness de teste.
2. Identifique quais dependências quebram o build.
3. Crie uma subclasse cujo nome comunique o ambiente dessas dependências (`WindowsOffMarketTradeValidator`).
4. Copie campos e métodos com as dependências ruins para a subclasse (`Preserve Signatures`), tornando os métodos `protected` e abstratos na classe original e a classe original `abstract`.
5. Crie a subclasse de teste (`TestingOffMarketTradeValidator`) e instancie-a nos testes.
6. Compile e verifique a instanciação limpa.

### Princípio: Empurre Dependências de Plataforma/UI Que Quebram o Build para uma Subclasse Nomeada pelo Ambiente
- **Regra:** Torne a classe central abstrata com ganchos virtuais puros para chamadas de plataforma/UI, mova a implementação para uma subclasse de produção (`Windows*`) e teste o núcleo via subclasse stub.
- **Por que vale:** Remove headers e dependências de linkagem da plataforma do alvo de teste para a lógica de negócio compilar isolada.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstra C++ `OffMarketTradeValidator` (`AfxMessageBox`, `SubmitDialog`) -> `WindowsOffMarketTradeValidator` e `TestingOffMarketTradeValidator`, explica evolução posterior para delegação e lista os 6 passos exatos (pp. 392–395).

**Inferência:**
- Lembre de atualizar os pontos de instanciação em produção (`new OffMarketTradeValidator` -> `new WindowsOffMarketTradeValidator`) via erros do compilador!

*O código reproduz a separação de `OffMarketTradeValidator` em C++ das pp. 393–394.*

### Exemplo Prático (Criado): Empurrando UI MFC do Windows para Baixo em `OffMarketTradeValidator` (pp. 392–394)
- **Cenário:** `OffMarketTradeValidator::isValid()` chama `AfxMessageBox`/`SubmitDialog` do MFC, impedindo compilação sem UI.
- **Implementação:** Torne `showMessage()` virtual puro (`= 0`) em `OffMarketTradeValidator`, mova o MFC para `WindowsOffMarketTradeValidator` e simule `showMessage() {}` em `TestingOffMarketTradeValidator`.

```text
class OffMarketTradeValidator : public TradeValidator {
protected: virtual void showMessage() = 0;
public: bool isValid() const { /* date/destination/hours check */ showMessage(); return flag; }
};
class WindowsOffMarketTradeValidator : public OffMarketTradeValidator { protected: void showMessage() override { /* AfxMessageBox / SubmitDialog */ } };
class TestingOffMarketTradeValidator : public OffMarketTradeValidator { protected: void showMessage() override {} };
```

- **Resultado:** O binário de teste compila e valida `isValid()` sem linkar MFC.

### Como Aplicar
1. Tente compilar a classe no harness para identificar exatamente as dependências que quebram o build.
2. Execute os Passos 3–4: criar subclasse `<Plataforma><Classe>`, mover membros problemáticos e declarar ganchos virtuais puros `protected` na base abstrata.
3. Atualize `new` em produção via compilador, instancie `Testing<Classe>` nos testes e depois refatore para delegação.
- **Onde usar:** Classes C++/Java/C# cujas dependências de plataforma/UI/banco quebram compilação ou linkagem nos testes unitários.
- **Quando NÃO usar:** Se a classe já compila/linka nos testes, `Subclass and Override Method (401)` simples evita alterar instanciações de produção.
- **Verificação:** A classe base compila sem includes de Windows/UI e `TestingOffMarketTradeValidator` passa nos testes de validação.

### Trade-Offs e Erros Comuns
- **`Push Down Dependency` vs. `Subclass and Override Method`?** Subclass and Override é mais barato quando o código compila em teste; Push Down Dependency é obrigatório quando a dependência ruim impede compilar/linkar.
- [Erro comum] Deixar regras de negócio (como lógica de retry) presas para sempre em `WindowsOffMarketTradeValidator` em vez de subi-las depois dos testes.
- [Erro comum] Esquecer de remover `#include`s da plataforma do arquivo da classe base agora abstrata.

### Links
- [relates-to] **legacy-code/class-into-test-harness**: Complementa a recuperação de build de testes do Capítulo 9 quando headers de UI/plataforma bloqueiam compilação.

- **Termos de busca:** Push Down Dependency OffMarketTradeValidator WindowsOffMarketTradeValidator TestingOffMarketTradeValidator AfxMessageBox SubmitDialog MFC abstract pure virtual 6 steps

---

## §25.19 · Técnica 19: Replace Function with Function Pointer (C `db_store` -> `db_store_production` + Costura de Ponteiro) (pp. 396–398)

> **Ideia simples:** Em linguagens procedurais com ponteiros de função (especialmente C), quando `Link Substitution (377)` exige mudanças pesadas de build ou não oferece **flexibilidade em produção**, declare um ponteiro de função com o nome original (`void (*db_store)(...);`), renomeie a função real (`db_store_production`) e inicialize `db_store = db_store_production;` em `initializeEnvironment()`! Acontece totalmente em tempo de compilação com **impacto mínimo no build** — e em C, Feathers sugere migração gradual C -> C++ para destravar Object Seams.

**Ponteiros de Função em C e `db_store` (pp. 396–398):** Times divergem sobre ponteiros de função (alguns temem corrupção de memória; outros os usam com cuidado para programação baseada em objetos como `struct base_operations` em `run_tesselation`). Em `db_store(record, receive_time)`: declare o ponteiro `void (*db_store)(...);` em `db.h`, renomeie declaração e definição em `db.c` para `db_store_production` e atribua `db_store = db_store_production;` em `initializeEnvironment()` no `main.c`. Chamadores continuam escrevendo `db_store(...)` enquanto testes apontam `db_store = fake_db_store;`! Vantagem sobre `Link Substitution`: impacto mínimo no build E flexibilidade em produção.

**5 Passos Exatos (p. 398):**
1. Localize as declarações das funções a substituir (`db.h`).
2. Crie ponteiros de função com os **mesmos nomes** antes de cada declaração.
3. Renomeie as declarações originais (`db_store_production`) para não colidir com os ponteiros.
4. Inicialize os ponteiros com os endereços das funções antigas num arquivo C (`initializeEnvironment()`).
5. Rode o build para encontrar os corpos das funções antigas e renomeie-os (`db.c`).

### Princípio: Substitua Declarações de Funções C por Ponteiros de Função de Mesmo Nome para Costuras Sem Impacto no Build
- **Regra:** Declare um ponteiro de função com o mesmo nome no header, renomeie a implementação real (`*_production`), inicialize o ponteiro na partida e reatribua nos testes.
- **Por que vale:** Mantém todos os chamadores intactos, dispensa cirurgia de Makefile/linker e suporta polimorfismo em runtime mesmo em C puro.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Mostra C `struct base_operations` (`project`/`maximize`/`run_tesselation`) e `db_store` -> `db_store_production` + `initializeEnvironment()`, cita o debate de segurança e migração mista C/C++ e lista os 5 passos exatos (pp. 396–398).

**Inferência:**
- Em programas C com múltiplos arquivos `.c`, declare `extern void (*db_store)(...);` no `db.h` e defina o símbolo único num `.c` para linkers estritos (`-fno-common`).

*O código reproduz o padrão C `db.h` / `main.c` / `db.c` das pp. 397–398.*

### Exemplo Prático (Criado): Substituindo `db_store` em C por Costura de Ponteiro de Função (pp. 397–398)
- **Cenário:** Uma aplicação de rede em C chama `db_store(record, receive_time)` e Link Substitution exigiria fatiar bibliotecas estáticas.
- **Implementação:** Declare `void (*db_store)(...)`, renomeie a implementação para `db_store_production`, inicialize em `main.c` e aponte `db_store` para um fake nos testes.

```text
// db.h:
void db_store_production(struct receive_record *r, struct time_stamp t);
extern void (*db_store)(struct receive_record *r, struct time_stamp t);
// main.c: void initializeEnvironment() { db_store = db_store_production; }
// test.c: db_store = fake_db_store; // All production call sites stay db_store(rec, ts)!
```

- **Resultado:** Troca o comportamento de banco em C puro sem tocar Makefiles nem chamadores.

### Como Aplicar
1. Confirme que a linguagem procedural suporta ponteiros de função e o time aceita seu uso disciplinado.
2. Execute os Passos 1–5: declarar ponteiro com mesmo nome -> renomear declaração original -> inicializar no `.c` de partida -> compilar e renomear o corpo.
3. Restaure o ponteiro em `setUp`/`tearDown` dos testes (nunca deixe nulo!).
- **Onde usar:** Bases C procedurais onde Link Substitution atrapalha o build ou também se deseja flexibilidade em produção.
- **Quando NÃO usar:** Em C++/Java/C# prefira Object Seams; em ambientes C críticos que proíbem ponteiros de função mutáveis, use Link Substitution.
- **Verificação:** Produção inicializa `db_store = db_store_production` antes de qualquer chamada e testes trocam para `fake_db_store`.

### Trade-Offs e Erros Comuns
- **`Replace Function with Function Pointer` vs. `Link Substitution`?** Ponteiros de função evitam cirurgia de build e habilitam troca em produção, ao custo de garantir inicialização e cuidado contra corrupção de memória.
- [Erro comum] Chamar `db_store(...)` num teste ou partida antes de inicializar o ponteiro (crash de salto em ponteiro nulo!).
- [Erro comum] Usar ponteiros de função globais em C++ onde interfaces virtuais oferecem Costuras de Objeto seguras.

### Links
- [relates-to] **legacy-code/project-not-oo**: Implementa diretamente a estratégia de ponteiros de função discutida no Capítulo 19 para sistemas C procedurais.

- **Termos de busca:** Replace Function with Function Pointer C base_operations run_tesselation db_store db_store_production initializeEnvironment compile time minimal build impact mixed C C++ 5 steps

---

## §25.20 · Técnica 20: Replace Global Reference with Getter (`RegisterSale` -> `protected Inventory getInventory()` / `TestingRegisterSale`) (pp. 399–400)

> **Ideia simples:** Mesmo em Java, chamar um acessor estático de singleton (`Inventory.getInventory().itemForBarcode(code)`) conta como **global**, pois a própria classe é um objeto global com estado! Envolva a referência global num getter `protected` na classe consumidora (`protected Inventory getInventory()`), substitua todo acesso em `RegisterSale` por `getInventory()`, relaxe o construtor de `Inventory` para `protected` (ou `Extract Interface`) para criar `FakeInventory` e sobrescreva `getInventory()` em `TestingRegisterSale`!

**Por Que Acessores Estáticos Java São Globais (`RegisterSale`, pp. 399–400):** Em `RegisterSale.addItem(Barcode)`, `Inventory.getInventory()` parece só uma chamada estática — mas em Java a própria classe é um **objeto global** com estado! Adicionar `protected Inventory getInventory()`, trocar os acessos por `getInventory()`, relaxar o construtor de `Inventory` para `protected` (ou aplicar `Extract Interface (362)`) criando `FakeInventory` e sobrescrever `getInventory()` em `TestingRegisterSale` quebra o global SEM mutar estado estático compartilhado entre testes!

**4 Passos Exatos (p. 400):**
1. Identifique a referência global a substituir.
2. Escreva um getter para o global com visibilidade suficiente (`protected` / `virtual`) para sobrescrita em subclasse.
3. Substitua todas as referências ao global na classe por chamadas ao getter.
4. Crie uma subclasse de teste (`TestingRegisterSale`) e sobrescreva o getter retornando um fake (`FakeInventory`).

### Princípio: Roteie Acessos Locais a Singletons/Globais por um Getter Sobrescrevível para Isolar Testes Sem Mutação Global
- **Regra:** Substitua acessos diretos a globais/singletons numa classe por um getter `protected`/`virtual` e sobrescreva na subclasse de teste retornando um fake por teste.
- **Por que vale:** Evita contaminação global entre testes (`Introduce Static Setter`) e escala bem para muitas chamadas no mesmo global (`Extract and Override Call`).

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Explica por que `Inventory.getInventory()` é um global em Java, percorre `RegisterSale` -> `protected Inventory getInventory()` / `FakeInventory` / `TestingRegisterSale` e fornece os 4 passos exatos (pp. 399–400).

**Inferência:**
- Diferente de `Introduce Static Setter`, cada teste cria seu `TestingRegisterSale` isolado com seu `FakeInventory` — zero risco de esquecer `tearDown()`!

*O código reproduz Java `RegisterSale` / `FakeInventory` / `TestingRegisterSale` das pp. 399–400.*

### Exemplo Prático (Criado): Isolando `RegisterSale` do Singleton `Inventory` via `getInventory()` (pp. 399–400)
- **Cenário:** `RegisterSale.addItem(Barcode)` chama `Inventory.getInventory().itemForBarcode(code)` diretamente.
- **Implementação:** Adicione `protected Inventory getInventory()`, chame `getInventory().itemForBarcode(code)`, torne o construtor de `Inventory` `protected` e sobrescreva em `TestingRegisterSale`.

```text
public class RegisterSale {
    public void addItem(Barcode code) { items.add(getInventory().itemForBarcode(code)); }
    protected Inventory getInventory() { return Inventory.getInventory(); }
}
class TestingRegisterSale extends RegisterSale {
    Inventory inventory = new FakeInventory();
    protected Inventory getInventory() { return inventory; }
}
```

- **Resultado:** Isola testes de `RegisterSale` sem mexer no estado global do singleton.

### Como Aplicar
1. Escreva um getter `protected` (`virtual` em C++) retornando o global/singleton na classe consumidora.
2. Substitua todas as referências diretas ao global na classe por chamadas ao getter.
3. Garanta que o tipo do global possa ser simulado (construtor `protected` + subclasse ou `Extract Interface`) e sobrescreva o getter em `Testing<Classe>`.
- **Onde usar:** Uma classe fazendo várias chamadas a uma variável global ou singleton.
- **Quando NÃO usar:** Se dezenas de classes leem o mesmo singleton num cluster testado junto, `Introduce Static Setter (372)` é mais rápido no início.
- **Verificação:** Zero chamadas diretas a `Inventory.getInventory()` restam fora de `getInventory()` e testes passam isolados.

### Trade-Offs e Erros Comuns
- **`Replace Global Reference with Getter` vs. `Introduce Static Setter`?** Getter mantém isolamento por instância (sem poluição entre testes) para uma classe; Static Setter alcança árvores profundas de chamadas ao custo de estado global de teste.
- [Erro comum] Esquecer uma chamada direta `Inventory.getInventory()` em outro método de `RegisterSale`, atingindo o singleton real nos testes.
- [Erro comum] Deixar `getInventory()` como `private` ou `final` em Java/C#, impedindo sobrescrita na subclasse de teste.

### Links
- [relates-to] **legacy-code/class-into-test-harness**: Complementa as estratégias de Dependência Global Irritante do Capítulo 9 quando se deseja isolamento por teste sem setters estáticos.

- **Termos de busca:** Replace Global Reference with Getter RegisterSale addItem Barcode Inventory getInventory FakeInventory TestingRegisterSale protected constructor 4 steps

---

## §25.21 · Técnica 21: Subclass and Override Method (`MessageForwarder` / 'Visão de Papel' de `Account` Fig. 25.6 e Regras de Visibilidade C++ vs. Java/C#) (pp. 401–403)

> **Ideia simples:** **A técnica central de quebra de dependência em OO** — muitas outras técnicas do Capítulo 25 são variações dela! Crie uma subclasse de teste (`TestingMessageForwarder extends MessageForwarder`) sobrescrevendo o menor conjunto de métodos (`createForwardMessage`) para anular dependências ruins (`MimeMessage`/`Session`) ou fazer sensoriamento — mudando quase nada na produção (frequentemente só `private` -> `protected`). Visualize pela **'Visão de Papel' (Paper View, Figura 25.6)**: uma folha translúcida de `TestingAccount` sobre `Account` cobrindo `logDeposit` enquanto `deposit` continua visível! **Regra de Linguagem (Passo 3, p. 403):** em **Java e C#**, métodos precisam ser ao menos **`protected`**; em **C++**, métodos virtuais podem continuar **`private`** e ainda serem sobrescritos!

**Ideia Central e Exemplo `MessageForwarder` (pp. 401–402):** `MessageForwarder` possui `private Message createForwardMessage(Session, Message)` usando JavaMail `MimeMessage`. Mudar APENAS `private` para `protected` permite que `TestingMessageForwarder` sobrescreva retornando `new FakeMessage(message)`. Cuidado: anular o conteúdo só faz sentido quando o teste verifica roteamento, não endereçamento/conteúdo!

**A Metáfora Visual 'Paper View' (Figura 25.6, pp. 402–403):** Imagine colocar uma **folha de papel translúcida (`TestingAccount`) sobre a classe de produção (`Account`)** — os métodos da folha de cima (`protected void logDeposit(Date, int) {}`) mascaram o trecho abaixo enquanto os métodos não tocados (`public void deposit(int value)`) aparecem e rodam no teste! **Aviso prático (p. 403):** Comece sobrescrevendo métodos que **já existem**, pois extrair métodos sem testes traz risco.

**4 Passos Exatos e Regras de Linguagem (p. 403):**
1. Identifique dependências a separar ou ponto de sensoriamento buscando o **menor conjunto de métodos**.
2. Torne cada método **sobrescrevível**: **`virtual` em C++**, **não-`final` em Java**, **`virtual`/`Overridable` em .NET**.
3. Ajuste a visibilidade se necessário: **Java e C# exigem pelo menos `protected`**; **em C++, métodos podem continuar `private` e ainda serem sobrescritos em subclasses!**
4. Crie a subclasse de teste sobrescrevendo os métodos e verifique o build no harness.

### Princípio: Sobrescreva o Menor Conjunto de Métodos Existentes em uma Subclasse de Teste Usando a 'Visão de Papel'
- **Regra:** Prefira sobrescrever métodos já existentes (`virtual` em C++, não-`final` + `protected` em Java/C#; C++ permite override de `private virtual`!), com a menor mudança possível em produção.
- **Por que vale:** Entrega testes por Costura de Objeto com edições de 1 palavra em produção (ex.: `private` -> `protected`) e zero impacto em chamadores.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Chama `Subclass and Override Method` de A técnica central em OO, percorre Java `MessageForwarder` / `TestingMessageForwarder`, apresenta a 'Visão de Papel' (`Account` / `TestingAccount`, Fig. 25.6), recomenda sobrescrever métodos existentes primeiro e detalha regras exatas de C++/Java/.NET nos 4 passos (pp. 401–403).

**Inferência:**
- Cuidado para não sobrescrever justamente o método cuja lógica você quer testar — a folha superior deve cobrir APENAS a dependência ruim ou gancho de sensoriamento!

*O código reproduz `MessageForwarder` / `TestingMessageForwarder` das pp. 401–402.*

### Exemplo Prático (Criado): Sobrescrevendo `createForwardMessage` em `TestingMessageForwarder` (pp. 401–402)
- **Cenário:** `MessageForwarder` chama `private Message createForwardMessage(Session, Message)` construindo `MimeMessage` dependente de `Session`.
- **Implementação:** Mude `private` para `protected` em `createForwardMessage`, crie `TestingMessageForwarder` e retorne `new FakeMessage(message)`.

```text
class TestingMessageForwarder extends MessageForwarder {
    protected Message createForwardMessage(Session session, Message message) {
        return new FakeMessage(message);
    }
}
```

- **Resultado:** Testa a lógica de roteamento de `MessageForwarder` mudando apenas uma palavra (`private` -> `protected`) em produção.

### Como Aplicar
1. Procure o menor conjunto de métodos EXISTENTES que isola a dependência ruim ou o ponto de sensoriamento.
2. Torne sobrescrevível (`virtual` em C++, não-`final` em Java, `virtual` em C#) e visível (`protected` em Java/C#; `private virtual` funciona em C++!).
3. Crie `Testing<Classe>` sobrescrevendo esses métodos e garanta que o teste exercita a lógica real de produção.
- **Onde usar:** Técnica OO de primeira linha sempre que a classe compila/instancia em teste e uma chamada causa efeitos indesejados ou esconde estado.
- **Quando NÃO usar:** Não funciona em construtores C++, em classes `final`/`sealed` ou quando headers impedem compilar (`Push Down Dependency`).
- **Verificação:** Mudanças em produção são mínimas (`protected`/`virtual`) e `Testing<Classe>` exercita os métodos reais sem disparar efeitos colaterais.

### Trade-Offs e Erros Comuns
- **Sobrescrever um método existente um pouco maior vs. extrair um método novo minúsculo antes dos testes?** Sobrescrever um método existente evita risco de extração manual sem testes; extraia costuras menores depois só se precisar testar código lá dentro.
- [Erro comum] Anular o próprio método que calcula o comportamento que o teste deveria validar (testando apenas o seu fake!).
- [Erro comum] Achar que C++ exige mudar `private` para `protected` para sobrescrever um método `virtual` (C++ permite sobrescrever `private virtual`).

### Links
- [relates-to] **legacy-code/test-code-in-the-way**: Conecta-se diretamente à convenção `Testing*` do Capítulo 18 (`TestingCheckingAccount`, `TestingAccount`) para subclasses de teste.

- **Termos de busca:** Subclass and Override Method core OO technique MessageForwarder createForwardMessage TestingMessageForwarder Paper View Figure 25.6 Account TestingAccount logDeposit C++ private virtual Java protected C# Overridable 4 steps

---

## §25.22 · Técnica 22: Supersede Instance Variable (Armadilha Virtual em Construtor C++ `Pager`/`A`/`B` e `BlendingPen::supersedeParameter`) (pp. 404–407)

> **Ideia simples:** Explica POR QUE C++ proíbe dispatch virtual em construtores (`Pager()` chamando `formConnection()` ainda envia a mensagem para `'5551212'` mesmo em `TestingPager`, pois `A()` roda antes de `B()` inicializar `C *c`!). Quando um construtor C++ CRIA E USA o membro (`BlendingPen()` criando e configurando `m_param` via `ParameterFactory`) — inviabilizando `Extract and Override Getter (352)` e tornando `Parameterize Constructor (379)` complexo — adicione um método com nome raro **`supersedeParameter(Parameter*)`** (`delete m_param; m_param = newParameter;`)! Por que o prefixo **`supersede`**? Por ser incomum e trivial de auditar via busca para garantir que a produção não o use!

**Por Que C++ Proíbe Chamadas Virtuais em Construtores (`Pager` e `A`/`B`/`C`, pp. 404–406):** Chamar `formConnection()` virtual em `Pager::Pager()` ignora `TestingPager::formConnection()` durante a construção! C++ impõe isso por segurança: em `class B : public A`, `A()` roda ANTES de `B()` inicializar `C *c`, então despachar para `B::someMethod()` desreferenciaria `c` não inicializado! (Java permite, mas Feathers alerta: *'Não recomendo fazer isso em produção.'*)

**Quando Usar `Supersede Instance Variable` (`BlendingPen`, pp. 406–407):** Se o objeto NÃO é usado no construtor -> `Extract and Override Getter (352)`. Se É usado no construtor C++ (`BlendingPen()` cria e configura `m_param`) e `Parameterize Constructor (379)` está emaranhado -> adicione `void BlendingPen::supersedeParameter(Parameter *p) { delete m_param; m_param = p; }` para trocar o objeto APÓS construir e ANTES de chamar os métodos testados! (Em Java/C#, prefira `Extract and Override Factory Method (350)`.)
**Por que evitar setters comuns e por que o prefixo `supersede` (p. 407):** Setters comuns mudam o comportamento do objeto no meio da vida; o prefixo raro **`supersede`** permite buscar rapidamente no código e confirmar que a produção nunca o usa!

**3 Passos Exatos (p. 407):**
1. Identifique a variável de instância a substituir.
2. Crie um método chamado `supersedeXXX`, onde `XXX` é o nome da variável.
3. Destrua a instância anterior corretamente (`delete m_param;`) e atribua a nova — verificando se nenhuma OUTRA referência na classe aponta para o objeto antigo!

### Princípio: Quando Construtores C++ Criam e Usam um Membro, Substitua-o Pós-Construção via um Método Auditável `supersede*`
- **Regra:** Adicione um método distinto `supersedeXXX` que destrói o membro antigo com segurança e checa aliases, usando o prefixo raro `supersede` para auditar facilmente contra uso em produção.
- **Por que vale:** Contorna a regra de dispatch virtual em construtores C++ sem setters estáticos invasivos em fábricas globais.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Explica a segurança de virtuais em construtores C++ com `Pager`/`TestingPager` e `A`/`B`/`C`, percorre `BlendingPen::supersedeParameter`, alerta contra setters gerais, explica o prefixo raro `supersede` e lista os 3 passos exatos incluindo checagem de aliases (pp. 404–407).

**Inferência:**
- Note que `Supersede Instance Variable` exige que o construtor rode sem danos no teste; se o construtor acionar hardware/rede diretamente (como `Pager`), quebre a chamada no construtor via `Parameterize Constructor` ou `Link Substitution`.

*O código reproduz C++ `BlendingPen::supersedeParameter` da p. 406.*

### Exemplo Prático (Criado): Substituindo `BlendingPen::m_param` Pós-Construção via `supersedeParameter` (p. 406)
- **Cenário:** C++ `BlendingPen()` cria `m_param` via `ParameterFactory` E chama `addChoice(...)` no construtor, impedindo `Extract and Override Getter`.
- **Implementação:** Adicione `void supersedeParameter(Parameter *newParameter) { delete m_param; m_param = newParameter; }` para os testes trocarem por um fake logo após construir `BlendingPen`.

```text
void BlendingPen::supersedeParameter(Parameter *newParameter) {
    delete m_param;
    m_param = newParameter; // Verify no other aliases inside BlendingPen still point to old m_param!
}
```

- **Resultado:** Injeta um `Parameter` de sensoriamento em C++ sem reescrever o construtor nem mexer em `ParameterFactory`.

### Como Aplicar
1. Confirme que está em C++ (sem virtual em construtor), `Parameterize Constructor` é complexo demais e o construtor usa o membro sem efeitos graves.
2. Adicione `supersedeXXX(Tipo *novo)` destruindo a instância antiga e atribuindo a nova.
3. Verifique toda a classe contra referências alias penduradas ao objeto antigo e busque periodicamente por `supersede` confirmando zero uso em produção.
- **Onde usar:** Classes C++ cujos construtores emaranhados criam e inicializam um membro que os testes precisam substituir para sensoriamento.
- **Quando NÃO usar:** Em Java/C#, prefira `Extract and Override Factory Method (350)`; se o membro não é usado no construtor C++, prefira `Extract and Override Getter (352)`.
- **Verificação:** Zero vazamento de memória no `delete`, zero aliases internos pendurados e busca confirma `supersede*` chamado apenas em testes.

### Trade-Offs e Erros Comuns
- **`Supersede Instance Variable` vs. `Introduce Static Setter` em `ParameterFactory`?** Supersede Instance Variable toca apenas `BlendingPen` sem estado global de teste; Static Setter em `ParameterFactory` é muito mais invasivo.
- [Erro comum] Chamar o método de `setParameter` como setter comum, levando devs de produção a mutar colaboradores no meio do ciclo de vida.
- [Erro comum] Deixar outro ponteiro/referência interno apontando para o `m_param` deletado (bug use-after-free!).

### Links
- [relates-to] **legacy-code/class-into-test-harness**: Responde diretamente à armadilha de Dependência Oculta em construtores C++ do Capítulo 9 quando fábricas virtuais não disparam.

- **Termos de busca:** Supersede Instance Variable C++ virtual constructor Pager TestingPager 5551212 A B C BlendingPen ParameterFactory supersedeParameter delete m_param fancy prefix alias references 3 steps

---

## §25.23 · Técnica 23: Template Redefinition (C++ `AsyncReceptionPortImpl<SOCKET>` + `typedef` e Ressalva de Inchaço de Headers) (pp. 408–411)

> **Ideia simples:** Em linguagens com generics/templates + alias de tipo (especialmente C++), transforme uma classe com membro concreto difícil de simular (`CSocket m_socket;` em `AsyncReceptionPort`) num template renomeado `template<typename SOCKET> class AsyncReceptionPortImpl`, adicione **`typedef AsyncReceptionPortImpl<CSocket> AsyncReceptionPort;`** para **nenhum chamador mudar** e instancie `AsyncReceptionPortImpl<FakeSocket>` nos testes! **Principal Desvantagem C++:** subir corpos de `.cpp` para `.h` **aumenta acoplamento de compilação** — por isso Feathers prefere herança SALVO quando o código **já é templatizado** (`CollaborationManager`).

**Mágica do `typedef` em C++ (`AsyncReceptionPort`, pp. 408–410):** `AsyncReceptionPort::Run()` chama `m_socket.receive(...)` no membro por valor `CSocket m_socket;`. Templatizar como `template<typename SOCKET> class AsyncReceptionPortImpl`, subir `Run()` para o `.h` e declarar `typedef AsyncReceptionPortImpl<CSocket> AsyncReceptionPort;` mantém 100% dos chamadores intactos! Testes apenas definem `FakeSocket` (sem precisar de classe base!) e instanciam `AsyncReceptionPortImpl<FakeSocket>`.

**Desvantagens e Ponto Forte (p. 410):** (1) **Principal desvantagem em C++:** mover implementações do `.cpp` para `.h` aumenta dependências de compilação e recompila todos os clientes a cada mudança. (2) Usar templates só para trocar métodos (e não dados) é feio (último recurso). (3) **Ponto Forte (`CollaborationManager`, p. 410):** Quando o código **JÁ é templatizado**, reparametrizar diretamente (`template<typename ArcContactManager>`) brilha!

**5 Passos Exatos (p. 411):**
1. Identifique os recursos a substituir na classe testada.
2. Transforme a classe em template parametrizado pelos tipos a trocar, movendo os corpos dos métodos para o header.
3. Renomeie o template (convenção mecânica: sufixo **`Impl`**, ex.: `AsyncReceptionPortImpl`).
4. Adicione um `typedef` logo abaixo ligando o template com argumentos originais ao nome original (`typedef AsyncReceptionPortImpl<CSocket> AsyncReceptionPort;`).
5. No arquivo de teste, inclua o header e instancie o template com tipos fake (`AsyncReceptionPortImpl<FakeSocket>`).

### Princípio: Use Parametrização de Template + `typedef` para Dependências C++ Embutidas por Valor ou Já Templatizadas
- **Regra:** Prefira costuras por herança em C++ para evitar inchaço de headers; use `Template Redefinition` com `*Impl` + `typedef` quando dependências estão em templates existentes ou membros por valor não polimórficos.
- **Por que vale:** Permite fakes por duck typing em compilação (`FakeSocket`) com zero edições nos chamadores via `typedef` e zero overhead virtual.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre C++ `AsyncReceptionPort` -> `AsyncReceptionPortImpl<SOCKET>` + `typedef` + `FakeSocket`, alerta sobre aumento de dependências de compilação ao mover `.cpp` para `.h`, destaca `CollaborationManager` já templatizado e lista os 5 passos exatos (pp. 408–411).

**Inferência:**
- Note que `FakeSocket` só precisa implementar os métodos realmente chamados por `Run()` (`receive`) — templates C++ verificam assinaturas sob demanda!

*O código reproduz C++ `AsyncReceptionPortImpl<SOCKET>` + `typedef` da p. 409.*

### Exemplo Prático (Criado): C++ `AsyncReceptionPortImpl<SOCKET>` + `typedef` Sem Alterar Chamadores (p. 409)
- **Cenário:** `AsyncReceptionPort` embute `CSocket m_socket;` por valor e chama `m_socket.receive(...)` em `Run()`.
- **Implementação:** Templatize como `AsyncReceptionPortImpl<SOCKET>`, faça `typedef AsyncReceptionPortImpl<CSocket> AsyncReceptionPort;` e teste `AsyncReceptionPortImpl<FakeSocket>`.

```text
template<typename SOCKET> class AsyncReceptionPortImpl {
    SOCKET m_socket; Packet m_packet; int m_segmentSize;
public: AsyncReceptionPortImpl(); void Run() { /* calls m_socket.receive(...) */ }
};
typedef AsyncReceptionPortImpl<CSocket> AsyncReceptionPort;
// In test: AsyncReceptionPortImpl<FakeSocket> port;
```

- **Resultado:** Substitui `CSocket` embutido por valor nos testes sem alterar um único chamador nem mexer em `CSocket`.

### Como Aplicar
1. Verifique primeiro se costuras por herança resolvem (evitando penalidade de recompilação de headers).
2. Execute os Passos 1–4: templatizar com sufixo `Impl` -> subir corpos para o header -> restaurar nome original via `typedef`.
3. Nos testes, defina um fake mínimo (`FakeSocket`) implementando só os métodos usados e instancie `ClasseImpl<Fake>`.
- **Onde usar:** Classes C++ já escritas como templates (`CollaborationManager`) ou contendo membros externos não virtuais por valor (`CSocket`).
- **Quando NÃO usar:** Evite em classes C++ imensas e muito incluídas onde mover `.cpp` para `.h` destruiria o tempo de build (Cap. 7).
- **Verificação:** `typedef` compila todos os chamadores intactos e `AsyncReceptionPortImpl<FakeSocket>` roda isolado.

### Trade-Offs e Erros Comuns
- **`Template Redefinition` vs. `Extract Interface` baseado em herança?** Template Redefinition dispensa dispatch virtual e edições em `CSocket`, preservando chamadores via `typedef`, mas joga código `.cpp` no `.h` (recompilações mais lentas).
- [Erro comum] Templatizar uma classe C++ gigante com 80 chamadores só para trocar uma chamada quando `Subclass and Override Method` manteria o `.cpp` fora do header.
- [Erro comum] Inventar um parâmetro de template aleatório apenas para trocar o corpo de um método quando herança resolve.

### Links
- [contrasts-with] **legacy-code/takes-forever-build-dependencies**: Destaca o trade-off de build do Capítulo 7: subir corpos `.cpp` para templates em `.h` aumenta cascatas de recompilação.

- **Termos de busca:** Template Redefinition C++ AsyncReceptionPort AsyncReceptionPortImpl SOCKET CSocket FakeSocket typedef header bloat CollaborationManager ArcContactManager 5 steps

---

## §25.24 · Técnica 24: Text Redefinition (Substituição em Classes Abertas Ruby em `Account` e Referência à Costura de Pré-Processador C/C++) (pp. 412–413)

> **Ideia simples:** Em linguagens dinâmicas interpretadas como **Ruby**, toda linha é executável — então `class Account` em `AccountTest.rb` **reabre** a classe `Account` existente e substitui **APENAS o método `report_deposit(value)`** em tempo de execução (preservando `deposit` e `withdraw`!), com zero edições em `Account.rb`! **Desvantagem Crítica:** em Ruby, o método redefinido **substitui o original até o fim do programa**, podendo surpreender testes posteriores! Em C e C++, a versão de compilação usa a **Costura de Pré-Processador (Cap. 4, p. 33)**.

**Mecanismo de Classes Abertas em Ruby (`Account.rb` / `AccountTest.rb`, p. 412):** `Account.rb` define `report_deposit`, `deposit` e `withdraw`. Em `AccountTest.rb`, após `require "Account"`, escrever `class Account; def report_deposit(value); end; end` NÃO substitui a classe inteira — como o interpretador Ruby executa todas as linhas, `class Account` **reabre** `Account` e `def report_deposit` substitui APENAS `report_deposit`, mantendo `deposit` e `withdraw` intactos!

**Desvantagem Crítica e Equivalente C/C++ (p. 413):**
- **Persistência até o fim do processo (p. 413):** O novo método substitui o antigo **até o programa terminar** — causando surpresas se testes posteriores esperavam o método original!
- **Equivalente em C/C++ (p. 413):** Também possível via pré-processador (`#define`/`#include`, ver **Preprocessing Seam, Cap. 4, p. 33**).

**3 Passos Exatos (Ruby, p. 413):**
1. Identifique a classe cujas definições de método deseja substituir.
2. Adicione `require` com o módulo da classe no topo do arquivo de teste.
3. Forneça definições alternativas (reabrindo a classe) no topo do arquivo de teste para cada método a substituir.

### Princípio: Reabra Classes Dinâmicas (ou Use Macros em C/C++) para Trocar Métodos Pontuais — Vigiando Poluição Global no Processo
- **Regra:** Em Ruby/linguagens dinâmicas, carregue a classe e redefina apenas o método problemático no teste, controlando rigorosamente o fato de que a substituição persiste até o fim do processo.
- **Por que vale:** Quebra dependências em linguagens dinâmicas com zero edições em produção, alertando sobre vazamentos de monkey-patching no processo.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstra Ruby `Account.rb` / `AccountTest.rb` (`RUNIT::TestCase`, reabrindo `class Account` para substituir só `report_deposit`), alerta que o override persiste até o fim do programa, cita o equivalente Preprocessing Seam em C/C++ (p. 33) e lista os 3 passos exatos (pp. 412–413).

**Inferência:**
- Em suítes modernas Ruby/Python/JS, combine monkey-patching com restauração em `tearDown` (ou stubs com escopo) para evitar exatamente o vazamento global alertado por Feathers.

*O código reproduz Ruby `Account.rb` / `AccountTest.rb` da p. 412.*

### Exemplo Prático (Criado): Redefinição de `Account.report_deposit` em Classe Aberta Ruby no `AccountTest.rb` (p. 412)
- **Cenário:** `Account#deposit` chama `report_deposit(value)` disparando relatório externo indesejado nos testes.
- **Implementação:** Em `AccountTest.rb`, faça `require "Account"` e reabra `class Account` com `def report_deposit(value); end` vazio antes de `AccountTest`.

```text
# AccountTest.rb
require "runit/testcase"
require "Account"
class Account
  def report_deposit(value)
  end  # Replaces ONLY report_deposit; deposit & withdraw remain intact (persists until program ends!)
end
class AccountTest < RUNIT::TestCase; ... end
```

- **Resultado:** Testa `Account#deposit` e `Account#withdraw` sem nenhuma alteração em `Account.rb`.

### Como Aplicar
1. Identifique o método único que bloqueia o teste numa linguagem interpretada (Ruby, Python, JS) ou via pré-processador C/C++.
2. Carregue o módulo (`require`) e reabra a classe para redefinir APENAS o método problemático no arquivo de teste.
3. Isole ou restaure o método original ao final para evitar surpresas em outros testes no mesmo processo.
- **Onde usar:** Scripts legados em Ruby/linguagens dinâmicas ou costuras de pré-processador C/C++ quando edições em produção estão travadas.
- **Quando NÃO usar:** Evite deixar monkey patches globais sem restauração em suítes multiarquivo (gera falhas dependentes de ordem).
- **Verificação:** Testes alvo passam sem acionar `report_deposit` e testes do `report_deposit` real rodam sem interferência.

### Trade-Offs e Erros Comuns
- **`Text Redefinition` em Ruby vs. injeção de dependência / subclasse?** Text Redefinition exige zero edições em produção e leva 3 linhas, mas muta a classe globalmente pelo processo inteiro; subclasse ou injeção fica local a cada teste.
- [Erro comum] Redefinir um método Ruby no topo de um arquivo de teste e esquecer que ele permanece substituído quando outro teste tenta testar o método real.
- [Erro comum] Achar que `class Account; def report_deposit; end; end` substitui a classe inteira (em Ruby apenas reabre e altera aquele método).

### Links
- [relates-to] **legacy-code/the-seam-model**: Referencia explicitamente a Preprocessing Seam do Capítulo 4 (p. 33) como contraparte em C/C++ do Text Redefinition em Ruby.

- **Termos de busca:** Text Redefinition Ruby Account.rb AccountTest.rb report_deposit open class executable statements persists until program ends RUNIT TestCase C C++ Preprocessing Seam 3 steps

---

## Todas as 6 Figuras Inspecionadas (Redesenhos Originais)

### Figure 25.1 (p. 334, PDF 357) — GDIBrush Após Break Out Method Object (+ Interface PointRenderer)
- **O que mostra:** Diagrama UML de `«interface» PointRenderer (+ drawPoint(x, y, color))`, `GDIBrush` implementando `PointRenderer` e criando `Renderer`, e `Renderer` recebendo `PointRenderer*` mais os 3 argumentos de `draw()`.
- **Como ler:** Siga a seta azul de `GDIBrush` -> `Renderer` -> `PointRenderer` e a realização tracejada verde de `GDIBrush` -> `PointRenderer`: `Renderer` não depende de `GDIBrush` concreto.
- **Insight:** Embora `GDIBrush` implementar `PointRenderer` apenas para `Renderer` pareça estranho no início, destrava testes unitários imediatos de `Renderer::draw()` sem GDI.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-25-1.svg

```text
        <<interface>> PointRenderer (+drawPoint)
                ^                         ^
                : (implements)            | (uses)
  [GDIBrush: +draw(), +drawPoint()] ---> [Renderer: +Renderer(PointRenderer*,...), +draw()]
```

### Figure 25.2 (p. 359, PDF 382) — ModelNode com Superclasse Concreta Node e Subclasse LinkageNode
- **O que mostra:** Hierarquia concreta Java em três níveis: `Node` <-- `ModelNode (+ addExteriorNode(Node), + addInteriorNode(Node), + colorize())` <-- `LinkageNode`.
- **Como ler:** Leia de baixo para cima nas setas de herança: `ModelNode` fica no meio usando protegidos de `Node` e fornecendo métodos a `LinkageNode`.
- **Insight:** Como as três classes são concretas, aplicar `Extract Implementer` em `ModelNode` exige reestruturação cuidadosa em múltiplos passos (Figs. 25.3–25.4).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-25-2.svg

```text
  [Node] <--- [ModelNode: +addExteriorNode, +addInteriorNode, +colorize] <--- [LinkageNode]
```

### Figure 25.3 (p. 360, PDF 383) — Após Extract Implementer em Node
- **O que mostra:** Estado UML intermediário onde `Node` virou `«interface» Node`, `ProductionNode` implementa `Node` e `ModelNode` agora herda `ProductionNode` (com `LinkageNode` abaixo).
- **Como ler:** Note que a superclasse de `ModelNode` mudou de `Node` para `ProductionNode` mantendo acesso aos métodos protegidos concretos.
- **Insight:** Converter o pai concreto primeiro preserva a herança de métodos protegidos antes de dividir a classe intermediária.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-25-3.svg

```text
  <<interface>> Node <-.- [ProductionNode] <--- [ModelNode] <--- [LinkageNode]
```

### Figure 25.4 (p. 361, PDF 384) — Extract Implementer em ModelNode (Hierarquias Paralelas)
- **O que mostra:** Hierarquias paralelas finais: lado interface `«interface» ModelNode extends «interface» Node`; lado concreto `ProductionNode` <-- `ProductionModelNode implements ModelNode` <-- `LinkageNode`.
- **Como ler:** Compare a coluna verde de interfaces à esquerda com a coluna concreta `Production*` à direita: houve duplicação completa da hierarquia.
- **Insight:** Quando uma classe está no meio de uma hierarquia concreta assim, `Extract Interface (362)` com nomes novos costuma ser muito mais direto!
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-25-4.svg

```text
  <<interface>> Node <-.- [ProductionNode]
          ^                      ^
  <<interface>> ModelNode <-.- [ProductionModelNode] <--- [LinkageNode]
```

### Figure 25.5 (p. 363, PDF 386) — PaydayTransaction Dependendo de TransactionLog
- **O que mostra:** Associação UML `* -> 1` de `PaydayTransaction (+ PaydayTransaction(PayrollDatabase, TransactionLog), + run())` para `TransactionLog (+ saveTransaction(Transaction), + recordError(int))`.
- **Como ler:** Note que `TransactionLog` expõe dois métodos (`saveTransaction` e `recordError`), mas `PaydayTransaction.run()` só chama `saveTransaction`.
- **Insight:** Apoiar-se no compilador no `Extract Interface` (`TransactionRecorder`) extrai APENAS `saveTransaction`, ignorando `recordError` não usado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-25-5.svg

```text
  [PaydayTransaction: +PaydayTransaction(db, log), +run()]  * ---> 1  [TransactionLog: +saveTransaction(), +recordError()]
```

### Figure 25.6 (p. 403, PDF 426) — A 'Visão de Papel' — TestingAccount Sobreposta a Account
- **O que mostra:** Duas folhas translúcidas sobrepostas: folha inferior de produção `Account { deposit(int) ... }` parcialmente coberta pela folha superior `TestingAccount extends Account { protected void logDeposit(...) {} }`.
- **Como ler:** Tudo o que aparece através da folha superior (`deposit`) executa produção; o que está coberto (`logDeposit`) executa o override de teste.
- **Insight:** Modelo visual clássico de Feathers para `Subclass and Override Method`: substitua só a fatia que trava o teste enquanto exercita o restante real.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-25-6.svg

```text
  [Bottom Sheet: Account { deposit() -> balance += value; logDeposit(); }]
       [Top Translucent Sheet: TestingAccount extends Account { protected logDeposit() {} }]
```
