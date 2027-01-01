# WELC Capítulo 10: Não Consigo Rodar Este Método em um Test Harness

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 137–150 (PDF 160–173)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch10-method-into-test-harness
- **Cobertura do Ledger:** 5 extracted, 0 merged, 0 skipped (5/5 accounted; pending Step 4 blind exam)

> **Resumo direto:** Instanciar uma classe é só metade da batalha; rodar um método específico sob teste ainda pode esbarrar em visibilidade privada, parâmetros sealed/final impossíveis de construir, efeitos colaterais perigosos ou saídas void indetectáveis. Em vez de burlar o encapsulamento com reflexão (o que esconde o apodrecimento do design), exponha lógica privada via métodos públicos, subclasses de teste protected ou classes extraídas; envolva tipos sealed/final de biblioteca com Adapt Parameter e Skin and Wrap the API; e separe efeitos colaterais de GUI de comandos de negócio com Extract Method conservador + Separação Comando/Consulta antes de dividir colaboradores.

## §10.1 · Os 4 Obstáculos de Teste de Métodos e o Caso do Método Oculto/Privado (`CCAImage`, `protected` + `using` em C++ e Por Que Reflexão É Trapaça) (pp. 137–141)

> **Ideia simples:** Às vezes dá para testar um método sem nem instanciar a classe (`Expose Static Method` ou `Break Out Method Object`), mas quatro barreiras recorrentes travam testes de método: visibilidade, parâmetros difíceis, efeitos colaterais ruins e falta de sensoriamento. Para um método privado, tente primeiro testar por um método público; se precisar testá-lo direto, torne-o público — e se isso incomodar por risco de corromper estado, é sinal de que a classe faz coisas demais (extraia para uma nova classe, ou temporariamente amplie `private` -> `protected` + `TestingCCAImage` / `using` em C++). Evite manter testes com reflexão acessando privados porque esconder a dor do design só adia a conta até ficar cara demais.

**Contornando Instanciação e os 4 Obstáculos de Métodos (p. 137):** Antes de lutar com construtores, cheque dois atalhos: se o método usa poucos dados de instância, use **`Expose Static Method` (345)**; se for longo e complexo, use **`Break Out Method Object` (330)**. Com a classe instanciada, quatro obstáculos se repetem: (1) método inacessível (`private` ou escopo restrito); (2) parâmetros difíceis de construir; (3) efeitos colaterais ruins (alterar banco, lançar um míssil de cruzeiro); (4) precisar sensoriar através de um colaborador interno.

**Testando Métodos Privados: Chamador Público Primeiro, Depois Expor ou Extrair (pp. 138–139):** Pergunte primeiro: **podemos testar por um método público?** Isso evita contornos de acesso E garante que o método privado seja testado *exatamente como é usado* (evitando generalizar demais auxiliares legados duvidosos). Quando o método está enterrado fundo, a resposta direta de Feathers é: **torne-o público!** Por que isso incomodaria? Dois motivos: (1) é apenas um utilitário que clientes não querem ver (menor — perdoável, ou mova para outra classe); (2) **clientes chamando-o poderiam corromper o estado usado por outros métodos** (sério — remédio: **mova os métodos privados para uma nova classe onde sejam públicos**, mantendo uma instância interna dela). Feathers crava (p. 139): **'Bom design é testável, e design que não é testável é ruim.'**

**Ponte Pragmática em C++ — `CCAImage::setSnapRegion` (`protected` + `using`, pp. 139–140):** Em um sistema de câmeras de segurança, `CCAImage::snap()` controla uma API C de baixo nível e chama `private: void setSnapRegion(int x, int y, int dx, int dy);` conforme o movimento do alvo. Tornar `setSnapRegion` público poderia quebrar o rastreamento da câmera, mas prazos de release podem impedir dividir `CCAImage` agora (Cap. 20). Troca pragmática de Feathers: mude `private` para `protected` e crie `class TestingCCAImage : public CCAImage` expondo `setSnapRegion` via delegação manual OU via **`public: using CCAImage::setSnapRegion;`** em C++ moderno — aceitando uma pequena abertura agora como gatilho para dividir a classe depois.

**Quadro — Subvertendo Proteção de Acesso (p. 141):** Linguagens OO mais novas que C++ (Java/C#) permitem usar reflexão e permissões especiais para acessar privados em runtime. Feathers alerta que isso é **'um pouco de trapaça'**: útil temporariamente ao quebrar dependências, **mas NÃO mantenha testes acessando privados via reflexão no projeto**. Esse subterfúgio impede o time de perceber o quão ruim o código ficou — **'a dor que sentimos trabalhando em uma base legada pode ser um ímpeto incrível para mudança'** — e adiar a correção da causa raiz torna a conta futura absurda.

### Princípio: Teste Lógica Privada via Métodos Públicos Primeiro; Se Precisar Testar Direto, Extraia uma Classe ou Amplie para `protected` — Nunca Esconda Dor de Design com Reflexão
- **Regra:** Siga a escada de decisão para métodos privados: (1) testar via método público -> (2) tornar público ou mover para nova classe auxiliar interna -> (3) ampliar para `protected` + subclasse de teste (`using` em C++) sob prazo; não mantenha hacks de reflexão na suíte permanente.
- **Por que vale:** A dificuldade de testar métodos privados é um sinal diagnóstico de responsabilidades infladas; contornos permanentes com reflexão silenciam esse sinal e aceleram a deterioração arquitetural.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Lista `Expose Static Method` (345), `Break Out Method Object` (330) e os 4 obstáculos para testar métodos (p. 137).
- Apresenta a regra de testar via método público primeiro, os dois motivos que incomodam ao tornar público e o aforismo 'Bom design é testável, e design que não é testável é ruim' (pp. 138–139).
- Percorre C++ `CCAImage::setSnapRegion` -> `protected` + `TestingCCAImage` com `using CCAImage::setSnapRegion;` (pp. 139–140).
- Apresenta o quadro 'Subverting Access Protection' alertando contra manter testes com reflexão acessando privados (p. 141).

**Inferência:**
- Usar `using Base::method;` em C++ na subclasse de teste evita duplicar assinaturas de forma frágil caso existam sobrecargas de `setSnapRegion`.

*O código abaixo reproduz exatamente a declaração `using` em C++ para `CCAImage` / `TestingCCAImage` da p. 140 de Feathers.*

### Exemplo Prático (Criado): Expondo `CCAImage::setSnapRegion` Privado via `protected` + Declaração `using` em C++ (pp. 139–140)
- **Cenário:** Uma mudança na API da câmera exige alterar `private: void setSnapRegion(int x, int y, int dx, int dy)` em `CCAImage`, que não pode virar público nem ser totalmente dividido antes do release.
- **Implementação:** Amplie `setSnapRegion` de `private` para `protected` em `CCAImage` e crie `TestingCCAImage` com `public: using CCAImage::setSnapRegion;` para testar direto sem expor na interface pública de produção.

```text
class CCAImage {
protected:
    void setSnapRegion(int x, int y, int dx, int dy);
public:
    void snap();
};

class TestingCCAImage : public CCAImage {
public:
    using CCAImage::setSnapRegion; // Exposes & delegates automatically in modern C++
};
```

- **Resultado:** Testes unitários verificam `setSnapRegion` diretamente mantendo chamadores de produção isolados e sinalizando `CCAImage` para futura extração de responsabilidades do Cap. 20.

### Como Aplicar
1. Primeiro verifique se pode testar o método privado com clareza através do método público que o chama.
2. Se precisar testá-lo diretamente, avalie torná-lo público ou mover o grupo de métodos privados para uma nova classe auxiliar interna onde fiquem públicos.
3. Sob pressão de release, mude `private` para `protected` e exponha em uma subclasse `Testing*` (`using Base::method;` em C++), evitando hacks permanentes de reflexão.
- **Onde usar:** Métodos privados enterrados em classes legadas com responsabilidades demais para dividir de imediato.
- **Quando NÃO usar:** Não burle `private` com reflexão como estratégia permanente de testes na base de código.
- **Verificação:** O comportamento privado está coberto por testes sem hacks de reflexão, e qualquer abertura temporária para `protected` fica marcada para futura decomposição da classe.

### Trade-Offs e Erros Comuns
- **Ampliar `private` -> `protected` + Subclasse de Teste vs. Acesso Privado via Reflexão?** `protected` + Subclasse de Teste é seguro em tipos/refatoração e mantém visível a divisão pendente do Cap. 20; reflexão quebra silenciosamente em renomeações e anestesia o time contra a degradação arquitetural.
- [Erro comum] Montar uma suíte cheia de utilitários de reflexão Java/C# (`setAccessible(true)`) testando permanentemente métodos e campos privados.
- [Erro comum] Tornar cegamente públicos métodos privados que corrompem estado (`setSnapRegion`) em uma classe gigante em vez de extrair um auxiliar ou usar subclasse `protected`.

### Links
- [extends] **legacy-code/big-class-responsibilities**: O Capítulo 20 traz o guia completo de decomposição explicitamente referenciado na p. 139 quando métodos privados deveriam ser públicos em outra classe.

- **Termos de busca:** Hidden Method private method Expose Static Method Break Out Method Object CCAImage setSnapRegion snap protected TestingCCAImage using declaration Subverting Access Protection reflection cheat Good design is testable

---

## §10.2 · O Caso do Recurso 'Útil' da Linguagem: Quebrando o Travamento de Bibliotecas C# `sealed` e Java `final` com `Adapt Parameter` e `Skin and Wrap the API` (pp. 141–144)

> **Ideia simples:** Palavras-chave de segurança como `sealed` em C# e `final` em Java bloqueiam subclasse e instanciação quando classes de biblioteca também não têm construtores públicos (`HttpFileCollection` e `HttpPostedFile` no ASP.NET). Como você não pode editar o código da biblioteca para rodar `Extract Interface` ou `Extract Implementer`, quebre o acoplamento em dois passos: `Adapt Parameter` aproveitando uma superclasse não-sealed (`OurHttpFileCollection : NameObjectCollectionBase`) e `Skin and Wrap the API` (`IHttpPostedFile`, `HttpPostedFileWrapper`, `FakeHttpPostedFile`) — lembrando que o erro real foi depender diretamente de bibliotecas externas.

**A Armadilha de Segurança de `sealed` / `final` (`getKSRStreams`, pp. 141–142):** Criadores de linguagens adicionam `sealed` em C# e `final` em Java por motivos legítimos de segurança (evitar subclasses maliciosas de `String` ou `HttpPostedFile`). Mas quando o método C# `IList getKSRStreams(HttpFileCollection files)` itera `HttpFileCollection` e lê `HttpPostedFile` (`FileName`, `ContentLength`, `InputStream`), AMBAS as classes do .NET **não têm construtores públicos E são `sealed`** — impedindo instanciação, subclasse e `Extract Interface` (362) / `Extract Implementer` (356), já que pertencem à biblioteca externa!

**Fuga em Dois Passos — `Adapt Parameter` (326) + `Skin and Wrap the API` (205) (pp. 142–143):** O Passo 1 percebe que `getKSRStreams` só itera `HttpFileCollection`, cuja **superclasse abstrata `NameObjectCollectionBase` não é `sealed`**. Aplicando **`Adapt Parameter` (326)** + `Lean on the Compiler` (315), criamos `OurHttpFileCollection : NameObjectCollectionBase` e trocamos o tipo do parâmetro. O Passo 2 isola `HttpPostedFile` via **`Skin and Wrap the API` (205)**: definimos `IHttpPostedFile` com as propriedades necessárias (`FileName`, `ContentLength`, `InputStream`), o wrapper de produção `HttpPostedFileWrapper : IHttpPostedFile` e `FakeHttpPostedFile : IHttpPostedFile` para testes. Em produção, um pequeno laço envolve cada `HttpPostedFile` dentro de `OurHttpFileCollection` — 'o preço da segurança'.

**Responsabilidade Raiz (p. 144):** Feathers não joga a culpa só nas linguagens: **'a culpa real é nossa. Quando dependemos diretamente de bibliotecas fora do nosso controle, estamos pedindo problemas.'** Use `sealed` e `final` com moderação no seu próprio código e isole bibliotecas externas atrás de wrappers próprios (remetendo aos Caps. 14 e 15).

### Princípio: Envolva Parâmetros `sealed`/`final` de Bibliotecas Externas Atrás de Interfaces Próprias Usando `Adapt Parameter` + `Skin and Wrap the API`
- **Regra:** Quando uma classe externa `sealed`/`final` sem construtor público travar testes, altere o método para aceitar um parâmetro adaptado ou uma interface wrapper fina (`IHttpPostedFile`) apoiada por um delegador de produção e um fake em memória.
- **Por que vale:** Ser dono da costura do parâmetro protege a lógica de negócio contra APIs externas não testáveis e cria margem de manobra para upgrades e testes unitários.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre C# `getKSRStreams(HttpFileCollection)` bloqueado por `sealed` + construtores não-públicos em `HttpFileCollection` e `HttpPostedFile` (citando a equivalência de `final` em Java) (pp. 141–142).
- Combina `Adapt Parameter` (`OurHttpFileCollection : NameObjectCollectionBase`) com `Skin and Wrap the API` (`IHttpPostedFile`, `HttpPostedFileWrapper`, `FakeHttpPostedFile`) + `Lean on the Compiler` (pp. 142–143).
- Conclui que 'a culpa real é nossa' por acoplar direto a bibliotecas externas, recomendando uso parcimonioso de `sealed`/`final` e wrappers (p. 144).

**Inferência:**
- Frameworks web modernos acabaram criando abstrações (`HttpPostedFileBase` / `IFormFile`) exatamente para curar a dor de testabilidade que Feathers documenta aqui.

*O código C# reproduz exatamente a refatoração `OurHttpFileCollection` + `IHttpPostedFile` / `HttpPostedFileWrapper` / `FakeHttpPostedFile` das pp. 142–143 de Feathers.*

### Exemplo Prático (Criado): Desacoplando `getKSRStreams` dos Tipos `sealed` .NET `HttpFileCollection` e `HttpPostedFile` (pp. 142–143)
- **Cenário:** C# `getKSRStreams(HttpFileCollection)` filtra uploads `.ksr`/`.txt`, mas não pode ser testado porque `HttpFileCollection` e `HttpPostedFile` são `sealed` sem construtores públicos.
- **Implementação:** Adapte a coleção para `OurHttpFileCollection : NameObjectCollectionBase`, envolva cada item em `IHttpPostedFile` (`HttpPostedFileWrapper` em produção, `FakeHttpPostedFile` em testes) e atualize `getKSRStreams` apoiando-se no compilador.

```text
public interface IHttpPostedFile { string FileName { get; } int ContentLength { get; } Stream InputStream { get; } }
public class HttpPostedFileWrapper : IHttpPostedFile {
    private HttpPostedFile file;
    public HttpPostedFileWrapper(HttpPostedFile file) { this.file = file; }
    public int ContentLength { get { return file.ContentLength; } }
    // FileName, InputStream...
}
public class FakeHttpPostedFile : IHttpPostedFile { /* in-memory ctor & getters */ }
public IList getKSRStreams(OurHttpFileCollection files) { /* iterates IHttpPostedFile */ }
```

- **Resultado:** As regras de filtragem de streams rodam totalmente em memória sem precisar hospedar servidor web ASP.NET.

### Como Aplicar
1. Verifique se o tipo externo `sealed`/`final` possui superclasse não-sealed ou interface para adaptar (`Adapt Parameter`).
2. Defina uma interface mínima expondo APENAS propriedades/métodos realmente lidos pelo seu código (`Skin and Wrap the API`).
3. Escreva um wrapper fino de produção delegando ao objeto real e um fake leve para testes unitários, usando `Lean on the Compiler` para atualizar chamadores com segurança.
- **Onde usar:** Qualquer método que receba classes de terceiros HTTP, framework, SO ou SDK marcadas como `sealed`/`final` ou sem construtores públicos.
- **Quando NÃO usar:** Evite envolver tipos de valor simples (`String`, `DateTime`) que são triviais de construir e livres de efeitos colaterais nos testes.
- **Verificação:** O método de negócio roda em memória contra wrappers `Fake*` sem exigir container web ou runtime externo de SDK.

### Trade-Offs e Erros Comuns
- **Tipos da biblioteca espalhados por todo lado vs. tradução em wrapper fino na fronteira?** Envolver adiciona um pequeno laço/adaptador na borda da aplicação ('o preço da segurança'), mas destrava testes rápidos e protege o núcleo contra aprisionamento ao fornecedor.
- [Erro comum] Espalhar tipos `sealed`/`final` de frameworks externos (`HttpPostedFile`, `HttpServletRequest`) profundamente nos métodos de domínio em vez de envolvê-los na borda.
- [Erro comum] Marcar suas próprias classes de domínio como `sealed`/`final` por reflexo sem requisito concreto de segurança.

### Links
- [extends] **legacy-code/application-all-api-calls**: O Capítulo 15 detalha `Skin and Wrap the API` (p. 205) e o contrasta com Extração Baseada em Responsabilidades para aplicações cheias de chamadas de API.

- **Termos de busca:** Helpful Language Feature sealed C# final Java HttpFileCollection HttpPostedFile getKSRStreams NameObjectCollectionBase OurHttpFileCollection Adapt Parameter Skin and Wrap the API IHttpPostedFile HttpPostedFileWrapper FakeHttpPostedFile

---

## §10.3 · O Caso do Efeito Colateral Indetectável: `Extract Method` Conservador, Separação Comando/Consulta (Bertrand Meyer), `Subclass & Override` e Divisão de `AccountDetailFrame` (Figuras 10.1–10.2) (pp. 144–150)

> **Ideia simples:** Handlers void de eventos como `AccountDetailFrame.actionPerformed(ActionEvent)` em Java AWT misturam lógica de formatação com janelas (`new DetailFrame().show()`) e widgets (`display.setText(...)`), sem deixar onde sensoriar resultados. Use passos conservadores de `Extract Method` automatizado para isolar a lógica (`performCommand(String)`) e extrair ganchos com nomes de domínio seguindo a Separação Comando/Consulta de Bertrand Meyer (`setDescription`, `getAccountSymbol`, `setDisplayText`), depois aplique `Subclass and Override Method` (`TestingAccountDetailFrame`) para garantir testes antes de separar `SymbolSource` e `AccountDetailDisplay` (Figuras 10.1–10.2).

**A Armadilha dos Efeitos Colaterais Void (`AccountDetailFrame`, pp. 144–145):** Objetos isolados são raros; a maioria dos métodos void altera outros objetos silenciosamente. A classe Java `AccountDetailFrame extends Frame implements ActionListener, WindowListener` cria widgets, escuta `ActionEvent`, testa `source.equals("project activity")`, instancia e abre `new DetailFrame().show()`, lê `detailDisplay.getAccountSymbol()`, concatena `": "` e chama `display.setText(accountDescription)`. Rodar `actionPerformed` em teste abre janelas reais sem deixar onde sensoriar o texto calculado!

**Sequência Conservadora de `Extract Method` Automatizado (pp. 145–148):** Apoiando-se em uma ferramenta segura de `Extract Method` (415):
1. Extraia o corpo de `actionPerformed` para **`performCommand(String source)`**, eliminando na hora a dependência de `ActionEvent`.
2. Promova `detailDisplay` a variável de instância `private DetailFrame detailDisplay;`.
3. Extraia cada trecho que toca `detailDisplay` ou `display` em **métodos nomeados pelo papel de negócio que ESCONDEM nomes de widgets**: `setDescription(String description)`, `getAccountSymbol() : String` e `setDisplayText(String description)`.

**Quadro — Separação Comando/Consulta (Command/Query Separation, p. 147):** Princípio descrito por **Bertrand Meyer**: **um método deve ser um comando OU uma consulta, nunca ambos.** Um **comando** altera estado do objeto e não retorna valor; uma **consulta** retorna valor e NÃO altera estado. Benefício principal: **comunicação** — quem chama uma consulta sabe que pode invocá-la várias vezes seguidas sem ler o corpo com medo de efeitos colaterais.

**Sensoriamento via `Subclass and Override` e Primeira Divisão Grosseira (`Figuras 10.1–10.2`, pp. 148–150):** Crie `TestingAccountDetailFrame extends AccountDetailFrame` sobrescrevendo `setDescription` (vazio), `getAccountSymbol` (retorna `accountSymbol` do teste) e `setDisplayText` (grava `displayText` para `assertEquals("SYM: basic account", frame.displayText)`). Feathers enfatiza **segurança em primeiro lugar (pp. 149–150)**: mesmo que `setDescription` criar e exibir uma janela faça você torcer o nariz ('e se chamar duas vezes?'), **extrações grosseiras são válidas para colocar testes com segurança**, pois as edições manuais *entre* refatorações automatizadas são a parte mais arriscada! Com testes prontos, olhar o uso de campos em `AccountDetailFrame` (Fig. 10.1) revela dois grupos nítidos: `detailDisplay` só é usado por `getAccountSymbol` e `setDescription`, enquanto `display` só é usado por `setDisplayText`. Extrair **`SymbolSource`** e **`AccountDetailDisplay`** (Fig. 10.2, nomeados pela perspectiva de `AccountDetailFrame`, permitindo que `SymbolSource` vire interface depois) transforma efeitos colaterais de GUI em costuras limpas.

### Princípio: Extraia Ganchos de Comando/Consulta com Segurança Primeiro, Cubra com Subclass & Override e Depois Divida Colaboradores pelo Uso de Campos
- **Regra:** Quebre efeitos colaterais void indetectáveis em duas etapas: (1) use Extract Method automatizado para isolar comandos de negócio e esconder widgets atrás de ganchos Comando/Consulta testados com Subclass and Override; (2) sob testes, divida grupos acoplados por campo em colaboradores dedicados (`SymbolSource`, `AccountDetailDisplay`).
- **Por que vale:** Segurança vem antes da elegância: extrações automatizadas com estrutura intermediária imperfeita colocam o comportamento sob teste rápido para que as divisões seguintes ocorram sem chutes.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre Java `AccountDetailFrame.actionPerformed` -> `performCommand(String)` -> `setDescription`, `getAccountSymbol`, `setDisplayText` -> `TestingAccountDetailFrame` (pp. 144–149).
- Apresenta o quadro 'Command/Query Separation' creditando Bertrand Meyer e explicando por que comunicação é seu principal benefício (p. 147).
- Mostra a análise de grupos de campos da Figura 10.1 (`AccountDetailFrame`) para a Figura 10.2 (`SymbolSource` + `AccountDetailDisplay`), enfatizando 'Segurança primeiro' e alertando que edições manuais entre refatorações automatizadas são a parte mais perigosa (pp. 149–150).

**Inferência:**
- Nomear os ganchos extraídos pela intenção de domínio (`SymbolSource`, `getAccountSymbol`) em vez da mecânica de widgets (`DetailFrame`) conduz naturalmente o design para portas MVP/hexagonais.

*O código reproduz exatamente a subclasse de sensoriamento `TestingAccountDetailFrame` e o teste das pp. 148–149 de Feathers.*

### Exemplo Prático (Criado): Sensoriando `AccountDetailFrame.performCommand` via `TestingAccountDetailFrame` (pp. 148–149)
- **Cenário:** `AccountDetailFrame.actionPerformed(ActionEvent)` abre uma janela `DetailFrame` e escreve direto em um `TextField`, bloqueando verificação automatizada.
- **Implementação:** Extraia `performCommand(String)`, `setDescription(String)`, `getAccountSymbol()` e `setDisplayText(String)`, e sobrescreva os 3 ganchos de UI em `TestingAccountDetailFrame` para validar `displayText` sem abrir nenhuma janela.

```text
public class TestingAccountDetailFrame extends AccountDetailFrame {
    String displayText = "";
    String accountSymbol = "";
    void setDescription(String description) {}
    String getAccountSymbol() { return accountSymbol; }
    void setDisplayText(String text) { displayText = text; }
}

public void testPerformCommand() {
    TestingAccountDetailFrame frame = new TestingAccountDetailFrame();
    frame.accountSymbol = "SYM";
    frame.performCommand("project activity");
    assertEquals("SYM: basic account", frame.displayText);
}
```

- **Resultado:** A lógica de formatação roda sem GUI no JUnit e prepara a extração agrupada por campos de `SymbolSource` e `AccountDetailDisplay` (Figura 10.2).

### Como Aplicar
1. Extraia o corpo do callback de UI/framework para um método independente do framework (`performCommand(String)`).
2. Extraia cada interação de UI/IO em um Comando (void mutador) ou Consulta (getter sem efeito colateral) nomeado pela intenção de domínio e não pelos widgets.
3. Aplique `Subclass and Override Method` para simular entradas e capturar saídas nos testes — tolerando código intermediário grosseiro até os testes passarem.
4. Agrupe métodos extraídos pelos campos que acessam (`detailDisplay` vs. `display`) e extraia colaboradores coesos (`SymbolSource`, `AccountDetailDisplay`).
- **Onde usar:** Handlers void de eventos, telas/controladores GUI, consumidores de mensagens ou jobs batch cujo trabalho desaparece em efeitos colaterais.
- **Quando NÃO usar:** Não edite lógica complexa manualmente entre chamadas automatizadas de `Extract Method` sem testes — minimize edições manuais até o teste de sensoriamento passar.
- **Verificação:** A lógica de negócio void executa headless em <10ms, cada gancho extraído respeita Separação Comando/Consulta e os colaboradores refletem os grupos de campos.

### Trade-Offs e Erros Comuns
- **`Extract Method` automatizado grosseiro (mesmo `setDescription` feio criando Frame) vs. refatorar bonito à mão antes dos testes?** Segurança primeiro: extrações automatizadas preservam comportamento de forma confiável para colocar testes rápido; com testes protegendo o método, limpar `setDescription` e extrair `SymbolSource` fica de baixo risco.
- [Erro comum] Nomear ganchos de sensoriamento por widgets de GUI (`setTextFieldText`, `showDetailFrame`) em vez de papéis de domínio (`setDisplayText`, `SymbolSource`).
- [Erro comum] Misturar mutação de estado e retorno de valor no mesmo método extraído, violando Separação Comando/Consulta.

### Links
- [extends] **legacy-code/big-class-responsibilities**: O Capítulo 20 formaliza a inspeção visual de agrupamento por uso de campos apresentada nas Figuras 10.1–10.2 em Feature Sketches.

- **Termos de busca:** Undetectable Side Effect AccountDetailFrame actionPerformed performCommand DetailFrame TextField Extract Method Command Query Separation Bertrand Meyer TestingAccountDetailFrame setDescription getAccountSymbol setDisplayText SymbolSource AccountDetailDisplay Safety first

---

## Todas as 2 Figuras Inspecionadas (Redesenhos Originais)

### Figure 10.1 (p. 149, PDF 172) — AccountDetailFrame (Após Separar Métodos de Comando e Sensoriamento)
- **O que mostra:** Caixa UML de `AccountDetailFrame` com campos `- display : TextField` e `- detailDisplay : DetailFrame`, e cinco métodos: `+ performAction(ActionEvent)`, `+ performCommand(String)`, `+ getAccountSymbol() : String`, `+ setDisplayText(String)`, `+ setDescription(String)`.
- **Como ler:** Mapeie cada método ao campo que usa: `getAccountSymbol` e `setDescription` tocam APENAS `detailDisplay`, enquanto `setDisplayText` toca APENAS `display` — revelando duas extrações limpas.
- **Insight:** Extrações automatizadas grosseiras revelam grupos ocultos de campos e métodos em classes GUI emaranhadas, transformando efeitos colaterais invisíveis em fronteiras óbvias de classe.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-10-1.svg

```text
+--------------------------------------+
|          AccountDetailFrame          |
+--------------------------------------+
| - display : TextField                |
| - detailDisplay : DetailFrame        |
+--------------------------------------+
| + performAction(ActionEvent)         |
| + performCommand(String)             |
| + getAccountSymbol() : String        |
| + setDisplayText(String)             |
| + setDescription(String)             |
+--------------------------------------+
```

### Figure 10.2 (p. 150, PDF 173) — AccountDetailFrame Refatorado de Forma Inicial
- **O que mostra:** Diagrama UML onde `AccountDetailFrame` enxuto (`+ performAction(ActionEvent)`, `+ performCommand(String)`) delega para duas classes recém-extraídas: `SymbolSource` (`- detailDisplay : DetailFrame` | `+ getAccountSymbol() : String`, `+ setDescription(String)`) e `AccountDetailDisplay` (`- display : TextField` | `+ setDisplayText(String)`).
- **Como ler:** Siga as duas setas saindo de `AccountDetailFrame`: o caminho verde superior delega consulta/descrição de símbolo para `SymbolSource`, enquanto o laranja inferior delega renderização de texto para `AccountDetailDisplay`.
- **Insight:** Mesmo uma divisão inicial grosseira separa mecânica de exibição GUI da orquestração de comandos e posiciona `SymbolSource` para evoluir naturalmente para uma interface.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-10-2.svg

```text
                           +---> [SymbolSource: -detailDisplay | +getAccountSymbol, +setDescription]
[AccountDetailFrame] ------|
  +performAction()         +---> [AccountDetailDisplay: -display | +setDisplayText]
  +performCommand()
```
