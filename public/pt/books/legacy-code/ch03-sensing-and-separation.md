# WELC Capítulo 3: Sensoriamento e Separação

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 21–28 (PDF 44–51)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch03-sensing-and-separation
- **Verificação:** 9.5/10 (2027-01-01) · Ledger 10/15 extracted

> **Resumo direto:** Toda quebra de dependência antes dos testes atende a um de dois objetivos distintos: Sensoriamento (acessar valores ou efeitos colaterais calculados pelo código quando ficam ocultos atrás de colaboradores) ou Separação (fazer um trecho de código compilar e executar de forma independente em um test harness sem arrastar o sistema inteiro ou hardware real). Enquanto o Capítulo 25 oferece muitas técnicas para separação, a técnica dominante para sensoriamento é falsificar colaboradores — substituindo dependências por objetos Fake de dois lados (interface de produção de um lado, métodos de inspeção para o teste do outro) ou objetos Mock que executam asserções internamente.

## §3.1 · Os Dois Motivos para Quebrar Dependências: Sensoriamento e Separação (Exemplo NetworkBridge) (pp. 21–22)

> **Ideia simples:** Em sistemas construídos sem testes unitários, tentar instanciar uma classe frequentemente arrasta uma cadeia de colaboradores até quase toda a aplicação parar no test harness (e em C++, o tempo de linkagem sozinho destrói o ciclo rápido). Quebramos dependências por dois motivos exatos: Sensoriamento (observar saídas/efeitos ocultos) e Separação (rodar o código de forma independente em um test harness).

Em um sistema ideal, qualquer classe seria instanciada diretamente em um test harness, exercitada e testada sem atrito. Em sistemas legados sem testes, dependências transitivas cascateiam: criar a classe A exige B, que exige C, até quase todo o sistema precisar entrar no harness — uma crise especial em C++, onde o tempo de linkagem sozinho torna inviável o ciclo rápido de feedback sem quebrar dependências (p. 21).

Mesmo quando uma classe PODE ser instanciada, surge um segundo obstáculo: seus efeitos recaem sobre colaboradores cujas interfaces públicas não expõem o que aconteceu, obrigando os testes a personificar esses colaboradores para sensoriar os efeitos diretamente. Feathers cristaliza isso nos dois motivos exatos pelos quais quebramos dependências antes de testar (p. 21): (1) Sensoriamento (Sensing) — 'Quebramos dependências para sensoriar quando não conseguimos acessar os valores que nosso código calcula.' (2) Separação (Separation) — 'Quebramos dependências para separar quando não conseguimos nem sequer colocar um trecho de código em um test harness para executar.'

Feathers ilustra AMBOS os problemas simultaneamente com a classe Java `NetworkBridge` em uma aplicação de gerenciamento de redes (p. 22). `NetworkBridge` possui o construtor `NetworkBridge(EndPoint[] endpoints)` e o método `formRouting(String sourceID, String destID)`. Ela gerencia configurações usando hardware local e roteia tráfego alterando objetos `EndPoint` — cada um abrindo um socket real pela rede para um dispositivo. Testar `NetworkBridge` esbarra nos dois muros ao mesmo tempo: (a) Separação — instanciar `NetworkBridge` pode acionar hardware real e travar sem equipamento físico ou um cluster cabeado de endpoints; (b) Sensoriamento — `NetworkBridge` é uma 'caixa fechada' cujos efeitos no hardware e nos endpoints ficam invisíveis sem construir farejadores de pacotes frágeis. Contudo, a lógica de roteamento que queremos alterar não precisa de hardware nem de sockets reais. Feathers conclui (p. 22): existem muitas técnicas para Separação (catalogadas no Capítulo 25) e uma técnica dominante para Sensoriamento — falsificar colaboradores.

### Princípio: Diagnostique Todo Bloqueio de Dependência como Sensoriamento, Separação ou Ambos
- **Regra:** Antes de escolher uma técnica de quebra de dependências, classifique se o obstáculo impede rodar o código em isolamento (Separação), observar seus efeitos calculados (Sensoriamento) ou ambos.
- **Por que vale:** Separação exige desacoplar cadeias de compilação/instanciação (via catálogo do Capítulo 25), enquanto Sensoriamento exige especificamente substituir um colaborador por um fake ou mock que capture ou verifique as interações.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Observa que dependências transitivas podem arrastar quase todo o sistema para o harness, e em C++ o tempo de linkagem sozinho pode inviabilizar feedback rápido (p. 21).
- Define Sensoriamento ('não conseguimos acessar os valores que nosso código calcula') e Separação ('não conseguimos sequer colocar o código em um test harness para rodar') (p. 21).
- Apresenta Java NetworkBridge(EndPoint[] endpoints) / formRouting(String sourceID, String destID) como uma 'caixa fechada' ilustrando Sensoriamento (efeitos ocultos em hardware/endpoints) e Separação (chamadas de hardware e sockets reais) (p. 22).
- Afirma que há muitas técnicas de separação (Capítulo 25), mas uma técnica dominante de sensoriamento: falsificar colaboradores (pp. 22–23).

**Inferência:**
- Separar uma classe sem adicionar mecanismo de sensoriamento permite apenas executá-la sem travar ('teste de fumaça'), enquanto adicionar um fake de sensoriamento permite validar valores exatos e chamadas de saída.

*A listagem reproduz a assinatura exata da classe NetworkBridge de Feathers na p. 22 com o diagnóstico de Sensoriamento vs. Separação.*

### Exemplo Prático (Criado): Diagnosticando os Bloqueios Duplos de Sensoriamento e Separação em NetworkBridge (Exemplo do Livro, p. 22)
- **Cenário:** Precisamos alterar com segurança a lógica de roteamento em NetworkBridge.formRouting(sourceID, destID), que configura hardware local e altera objetos EndPoint que abrem sockets.
- **Implementação:** Em vez de montar hardware físico ou farejadores de pacotes, quebre as dependências de hardware local e EndPoint (Separação) e forneça endpoints fakes que registram as configurações de roteamento em memória (Sensoriamento).

```text
public class NetworkBridge {
    public NetworkBridge(EndPoint[] endpoints) { ... } // SEPARATION blocker: real hardware & sockets
    public void formRouting(String sourceID, String destID) { ... } // SENSING blocker: closed box
}
// Diagnosis:
//   Separation -> decouple EndPoint & hardware calls so NetworkBridge instantiates in-memory
//   Sensing    -> inject FakeEndPoint to capture routing changes without sniffing network packets
```

- **Resultado:** Identifica os dois cortes exatos de dependência necessários para transformar uma caixa fechada acoplada a hardware em um teste unitário submilissegundo.

### Como Aplicar
1. Tente compilar e instanciar a classe alvo em um test harness unitário isolado (testa Separação).
2. Tente verificar por asserção o valor exato ou efeito colateral no colaborador afetado pela mudança (testa Sensoriamento).
3. Aplique técnicas de separação do Capítulo 25 para cortar cadeias de build/instanciação e substitua por um colaborador fake ou mock onde o sensoriamento estiver bloqueado.
- **Onde usar:** Sempre que uma classe legada conversa com hardware, sockets, bancos de dados, UIs ou colaboradores opacos.
- **Quando NÃO usar:** Não construa farejadores de pacotes nem bancadas físicas de hardware apenas para testar lógica pura de roteamento ou negócio.
- **Verificação:** Ambos os bloqueios estão resolvidos: a classe instancia sem hardware/sockets reais E os testes observam diretamente os efeitos calculados.

### Trade-Offs e Erros Comuns
- **Montar hardware real/farejadores de pacotes vs. quebrar dependências para Sensoriamento e Separação em memória?** Bancadas de hardware verificam integração física ponta a ponta, mas são caras, lentas e frágeis; separação em memória + colaboradores fake entregam feedback instantâneo e determinístico sobre a lógica de negócio.
- [Erro comum] Arrastar todo o grafo de dependências de produção para um binário de teste em C++ e aceitar tempos de linkagem de vários minutos.
- [Erro comum] Desistir de testar unitariamente uma classe 'caixa fechada' só porque seu método retorna `void`.

### Links
- [extends] **legacy-code/takes-forever-build-dependencies**: O Capítulo 7 resolve a dor de tempo de compilação/linkagem em C++ antecipada na p. 21 instalando firewalls de compilação com Extract Implementer.
- [extends] **fundamentos-arq/modularity**: Mapeia os problemas de separação em nível de classe de Feathers diretamente às métricas de conascência e acoplamento aferente/eferente do FSA2.

- **Termos de busca:** sensing separation break dependencies NetworkBridge EndPoint formRouting closed box hardware sockets link time C++ faking collaborators

---

## §3.2 · Objetos Fake na Prática (Sale, ArtR56Display, Display, FakeDisplay), Por Que Fakes Fazem Testes Reais e os Dois Lados de um Fake (pp. 23–27)

> **Ideia simples:** Um objeto fake personifica um colaborador de produção durante os testes. Ao mover as chamadas de hardware do visor de caixa registradora de `Sale` para `ArtR56Display`, extrair uma interface `Display` (`showLine`) e passar `FakeDisplay` para `Sale(Display)`, `SaleTest` sensoria a string exata exibida (`"Milk $3.99"`) pelo lado de teste `getLastLine()` de `FakeDisplay` — enquanto `Sale` enxerga apenas `Display.showLine()`.

Na abertura de 'Falsificando Colaboradores' ('Faking Collaborators', p. 23), Feathers destaca uma tensão central: simplesmente cortar uma dependência para isolar uma classe 'quase nunca é tão simples', pois o próprio colaborador de que precisamos nos separar é frequentemente **o único lugar onde conseguimos sensoriar facilmente os efeitos das nossas ações** — exigindo colocar outro código (um objeto fake) no lugar e testar por meio dele. Feathers define objeto fake de forma direta (p. 23): 'Um objeto fake é um objeto que personifica algum colaborador da sua classe quando ela está sendo testada.' Ele demonstra uma evolução em três etapas de um sistema de ponto de venda nas Figuras 3.1, 3.2 e 3.3 (pp. 23–25): inicialmente (Figura 3.1), `Sale` possui `scan(barcode : String)` com chamadas à API de hardware do visor enterradas lá dentro, impedindo sensoriar se o nome e o preço corretos aparecem na tela. Passo 1 (Figura 3.2): isole todo o código específico do visor em uma classe concreta `ArtR56Display` com `+ showLine(line : String)` — comportamento 100% preservado. Passo 2 (Figura 3.3): extraia `public interface Display { void showLine(String line); }`, faça `ArtR56Display` e `FakeDisplay` implementarem `Display` e injete `Display` pelo construtor `public Sale(Display display)`.

Dentro de `Sale.scan(String barcode)` (p. 24), `Sale` monta `String itemLine = item.name() + " " + item.price().asDisplayText();` e chama `display.showLine(itemLine);`. Em produção, `Sale` recebe `ArtR56Display` e aciona o hardware real; em `SaleTest` (p. 25), recebe `FakeDisplay`, cujo `showLine(String line)` apenas guarda `lastLine = line` e cujo `getLastLine()` devolve `lastLine`. `SaleTest.testDisplayAnItem()` executa `FakeDisplay display = new FakeDisplay(); Sale sale = new Sale(display); sale.scan("1"); assertEquals("Milk $3.99", display.getLastLine());`.

No quadro 'Objetos Fake Sustentam Testes Reais' ('Fake Objects Support Real Tests', p. 26), Feathers rebate a objeção clássica de céticos — 'Isso não é teste de verdade porque não checa a tela real!' Mesmo um teste que inspecionasse pixels reais em um visor físico não provaria funcionamento em todo hardware — e nem por isso deixaria de ser um teste real. Testar usa dividir para conquistar: `SaleTest` comprova como `Sale` afeta visores. Se surgir um bug no visor em produção, um `SaleTest` verde descarta imediatamente `Sale` e localiza a falha rapidamente.

Em 'Os Dois Lados de um Objeto Fake' (pp. 26–27, Figura 3.4), Feathers explica o que confunde iniciantes: um objeto fake possui DOIS lados distintos. `FakeDisplay.showLine(String line)` existe para implementar `Display` — é o ÚNICO método que `Sale` enxerga. `FakeDisplay.getLastLine() : String` existe exclusivamente para o teste. É por isso que `SaleTest` DEVE declarar a variável local como `FakeDisplay display = new FakeDisplay();` e não como `Display display = new FakeDisplay();` — se declarada como `Display`, o teste não conseguiria chamar `getLastLine()`.

Em 'Fakes Destilados' ('Fakes Distilled', p. 27), Feathers generaliza além de orientação a objetos: em linguagens não OO (como C, detalhado no Capítulo 19), implementa-se um fake definindo uma função alternativa que grava valores em uma estrutura de dados global acessível nos testes.

### Princípio: Projete Objetos Fake de Dois Lados: Interface de Produção Mínima + Lado Explícito de Inspeção para Testes
- **Regra:** Extraia uma interface enxuta para o colaborador externo/de hardware, implemente um fake leve em memória que grave as chamadas e mantenha a referência tipada como o tipo concreto do fake dentro do teste para inspecionar o estado capturado.
- **Por que vale:** Testes do tipo dividir-para-conquistar com fakes isolam lógica de negócio de falhas de hardware/I/O, executam em microssegundos e localizam defeitos com precisão quando ocorrem regressões.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Define objeto fake e percorre Sale (Fig 3.1) -> ArtR56Display (Fig 3.2) -> interface Display + FakeDisplay (Fig 3.3) com código Java completo para Display, Sale, SaleTest e FakeDisplay (pp. 23–25).
- Rebate 'isso não é testar de verdade' no quadro 'Fake Objects Support Real Tests' via localização de erros por dividir para conquistar (p. 26).
- Explica 'Os Dois Lados de um Objeto Fake' (Figura 3.4): por que FakeDisplay tem showLine (para Sale) e getLastLine (para SaleTest), exigindo `FakeDisplay display` em vez de `Display display` no teste (pp. 26–27).
- Generaliza fakes para linguagens não OO (funções alternativas gravando em estruturas globais, ref. Cap. 19) (p. 27).

**Inferência:**
- Manter o método de inspeção (`getLastLine()`) estritamente em `FakeDisplay` e NUNCA adicioná-lo à interface de produção `Display` evita vazar métodos exclusivos de teste para implementações reais como `ArtR56Display`.

*As listagens Java abaixo reproduzem exatamente as classes Display, Sale, FakeDisplay e SaleTest de Feathers nas pp. 24–27.*

### Exemplo Prático (Criado): Exemplo Completo de Sensoriamento em PDV: Display, Sale, FakeDisplay e SaleTest (Exemplo do Livro, pp. 24–27)
- **Cenário:** Sale.scan(barcode) precisa exibir o nome do item e o preço formatado (ex.: "Milk $3.99") em um visor de caixa ArtR56 sem exigir hardware físico nos testes unitários.
- **Implementação:** Extraia Display { void showLine(String line); }, passe Display em Sale(Display), implemente FakeDisplay guardando lastLine e expondo getLastLine(), e declare FakeDisplay (não Display) em SaleTest.

```text
public interface Display { void showLine(String line); }

public class Sale {
    private Display display;
    public Sale(Display display) { this.display = display; }
    public void scan(String barcode) {
        String itemLine = item.name() + " " + item.price().asDisplayText();
        display.showLine(itemLine);
    }
}

public class FakeDisplay implements Display {
    private String lastLine = "";
    public void showLine(String line) { lastLine = line; } // Side 1: Sale sees ONLY this
    public String getLastLine() { return lastLine; }       // Side 2: Test cares about this
}

public class SaleTest extends TestCase {
    public void testDisplayAnItem() {
        FakeDisplay display = new FakeDisplay(); // Must be typed FakeDisplay, NOT Display!
        Sale sale = new Sale(display);
        sale.scan("1");
        assertEquals("Milk $3.99", display.getLastLine());
    }
}
```

- **Resultado:** Permite sensoriamento instantâneo e determinístico da formatação exata de Sale sem tocar no hardware do caixa registrador.

### Como Aplicar
1. Isole chamadas de hardware ou I/O externo em uma classe colaboradora dedicada (ex.: ArtR56Display).
2. Extraia uma interface mínima capturando apenas as chamadas de produção que o chamador usa (ex.: Display.showLine).
3. Implemente uma classe Fake leve que grave entradas/estado em campos e exponha getters exclusivos de teste, declarando a variável pelo tipo concreto Fake nos testes.
- **Onde usar:** Sempre que um método se comunica por efeitos colaterais com visores, impressoras, loggers, gateways de pagamento ou filas.
- **Quando NÃO usar:** Não transforme o fake em uma reimplementação completa da infraestrutura de produção; mantenha-o enxuto e focado apenas no sensoriamento necessário.
- **Verificação:** A interface de produção tem zero getters exclusivos de teste, enquanto o teste unitário sensoria os argumentos de saída exatos pelo lado de inspeção do Fake.

### Trade-Offs e Erros Comuns
- **Tipar o colaborador no teste como `FakeDisplay` vs. adicionar `getLastLine()` na interface `Display`?** Tipar como `FakeDisplay` no teste mantém a interface `Display` limpa e mínima, enquanto poluir `Display` com getters de teste obriga classes reais como `ArtR56Display` a carregar código morto de teste.
- [Erro comum] Descartar testes unitários com fakes como 'não sendo testes de verdade' e deixar a lógica de negócio sem testes até o QA manual em hardware.
- [Erro comum] Adicionar getters de sensoriamento exclusivos de teste diretamente nas interfaces de produção em vez de no lado de teste do Fake.

### Links
- [extends] **legacy-code/non-oo-legacy-code**: O Capítulo 19 implementa o padrão não OO de 'Fakes Distilados' (p. 27) em C usando funções alternativas e estruturas globais de sensoriamento.
- [extends] **philosophy-design/information-hiding-leakage**: Conecta a interface estreita `Display` de Feathers (ocultando detalhes do hardware ArtR56) ao princípio de módulos profundos e ocultação de informação de Ousterhout.

- **Termos de busca:** fake objects Sale scan ArtR56Display Display showLine FakeDisplay lastLine getLastLine SaleTest Milk $3.99 two sides fake object divide and conquer fakes distilled

---

## §3.3 · Mock Objects: Fakes Autoassertivos (setExpectation e verify) vs. Fakes Simples Escritos à Mão (pp. 27–28)

> **Ideia simples:** Mock objects são um tipo avançado de fake que realiza asserções internamente: você declara antecipadamente as chamadas esperadas (`setExpectation`), exercita o código sob teste e chama `verify()` para falhar o teste se as expectativas não forem cumpridas. Economizam código repetitivo quando há muitos fakes, embora fakes simples escritos à mão bastem na maioria das situações legadas e funcionem em qualquer linguagem.

Feathers apresenta Mock Objects diretamente como uma subcategoria especializada de fakes (p. 27): 'Mock objects são fakes que executam asserções internamente.' Enquanto um `FakeDisplay` básico armazena passivamente `lastLine` para o teste depois inspecionar `assertEquals("Milk $3.99", display.getLastLine())`, um `MockDisplay` desloca a asserção para dentro do próprio colaborador.

No exemplo concreto em JUnit de Feathers (pp. 27–28), `SaleTest.testDisplayAnItem()` cria `MockDisplay display = new MockDisplay();`, configura expectativas com `display.setExpectation("showLine", "Milk $3.99");`, instancia `Sale sale = new Sale(display);`, executa `sale.scan("1");` e finaliza com `display.verify();`. Chamar `verify()` confere se todas as expectativas registradas foram satisfeitas e falha automaticamente o teste caso alguma tenha faltado ou divergido.

Feathers equilibra entusiasmo com pragmatismo (p. 28): embora mocks sejam poderosos e existam vários frameworks (citados novamente no Capítulo 5 em www.mockobjects.com), frameworks de mock não existem em todas as linguagens, e objetos fake simples escritos à mão são suficientes na maioria dos cenários legados.

### Princípio: Prefira Fakes Simples Escritos à Mão Primeiro; Adote Mock Objects Quando o Boilerplate de Interações Crescer
- **Regra:** Use fakes leves que registram estado para sensoriamento direto e recorra a mock objects com verificação de expectativas quando validar muitos contratos de chamadas de colaboradores ficar repetitivo.
- **Por que vale:** Fakes simples dispensam frameworks externos, funcionam em qualquer linguagem e mantêm testes resilientes; mocks agregam valor ao escalar sobre muitas interfaces ricas em interações.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Define mock objects concisamente como 'fakes que executam asserções internamente' (p. 27).
- Mostra o SaleTest em JUnit usando MockDisplay com `display.setExpectation("showLine", "Milk $3.99")`, `sale.scan("1")` e `display.verify()` (pp. 27–28).
- Adverte que frameworks de mock não estão disponíveis em todas as linguagens e que objetos fake simples bastam na maioria das situações (p. 28).

**Inferência:**
- Observe que na terminologia de Feathers, 'fake' é o guarda-chuva amplo para colaboradores dublês de teste, e 'mock' designa especificamente um fake autoverificador (`setExpectation` + `verify`) — distinção importante para evitar confusão com terminologias posteriores como xUnit Test Patterns (Meszaros).

*A listagem reproduz exatamente o teste JUnit com MockDisplay da p. 27 de Feathers lado a lado com o fluxo de FakeDisplay.*

### Exemplo Prático (Criado): Teste Autoverificador com MockDisplay vs. Inspeção de Estado com FakeDisplay (Exemplo do Livro, p. 27)
- **Cenário:** Verificar que Sale.scan("1") chama showLine("Milk $3.99") usando um mock baseado em expectativas em vez de inspecionar getLastLine() manualmente.
- **Implementação:** Instancie MockDisplay, registre o método e argumento esperados com setExpectation(), execute sale.scan("1") e invoque display.verify() para validar internamente.

```text
import junit.framework.*;
public class SaleTest extends TestCase {
    public void testDisplayAnItem() {
        MockDisplay display = new MockDisplay();
        display.setExpectation("showLine", "Milk $3.99");
        Sale sale = new Sale(display);
        sale.scan("1");
        display.verify(); // Fails test internally if showLine("Milk $3.99") was not invoked
    }
}
```

- **Resultado:** Move a lógica de asserção para dentro do dublê colaborador, eliminando getters manuais ao simular muitas interfaces.

### Como Aplicar
1. Comece com uma classe Fake simples escrita à mão guardando valores observados, salvo quando um framework de mock maduro já estiver configurado na linguagem.
2. Ao usar um Mock object, defina explicitamente as expectativas antes de exercitar a classe sob teste.
3. Sempre invoque `verify()` (ou equivalente do framework) ao final do teste para garantir que expectativas não atendidas realmente falhem.
- **Onde usar:** Bases Java/C#/.NET com muitos colaboradores por interface onde escrever dezenas de classes Fake repetitivas atrasa os testes.
- **Quando NÃO usar:** Evite forçar frameworks complexos de mock em linguagens sem reflexão (como C/C++ legado) quando uma classe Fake de 10 linhas ou função stub resolve com clareza.
- **Verificação:** Alterar o argumento de saída (ex.: trocar "$3.99" por "$4.00") faz `display.verify()` falhar em vermelho imediatamente.

### Trade-Offs e Erros Comuns
- **Objeto Fake escrito à mão vs. framework de Mock objects?** Fakes escritos à mão independem de linguagem, são transparentes e fáceis de reutilizar entre testes; frameworks de mock eliminam boilerplate em muitas interfaces ao custo de ferramental extra e maior acoplamento à sequência exata de chamadas.
- [Erro comum] Esquecer de chamar `verify()` em um mock object, fazendo o teste passar falsamente mesmo quando expectativas falham.
- [Erro comum] Bloquear testes em código legado C/C++ só porque não existe uma biblioteca dinâmica de mocks ao estilo Java.

### Links
- [extends] **legacy-code/tools**: O Capítulo 5 retoma Mock Objects (p. 47) e mostra seu uso em um teste NUnit em VB.NET (`MockDisplay`, `MockATMReader`, p. 52).
- [prerequisite] **legacy-code/the-seam-model**: O Capítulo 4 explica as costuras exatas de linguagem (Pré-processamento, Link, Objeto) que permitem substituir Fakes e Mocks sem editar os métodos de produção.

- **Termos de busca:** mock objects fakes perform assertions internally MockDisplay setExpectation verify SaleTest simple fake objects suffice

---

## Todas as 4 Figuras Inspecionadas (Redesenhos Originais)

### Figure 3.1 (p. 23, PDF 46) — Sale (Antes de Separar o Hardware de Visor)
- **O que mostra:** Caixa UML única de Sale expondo `+ scan(barcode : String)`, representando o estado inicial fortemente acoplado em que chamadas da API de hardware do visor ficam enterradas diretamente dentro de scan().
- **Como ler:** Observe Sale isoladamente como uma classe monolítica sem costura de colaborador — impedindo sensoriar qual texto scan() envia ao visor.
- **Insight:** Quando chamadas de API de hardware ficam embutidas na lógica de negócio, nem sensoriamento nem testes sem hardware são possíveis até isolar a responsabilidade de exibição.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-3-1.svg

```text
+--------------------------+
|           Sale           |
+--------------------------+
| + scan(barcode : String) |
+--------------------------+
(Display hardware API calls buried inside scan)
```

### Figure 3.2 (p. 23, PDF 46) — Sale Comunicando-se com uma Classe Concreta de Visor (ArtR56Display)
- **O que mostra:** Diagrama UML de duas classes em que Sale (`+ scan(barcode : String)`) mantém uma associação navegável direcionada para a classe concreta ArtR56Display (`+ showLine(line : String)`), isolando chamadas do dispositivo sem ainda introduzir polimorfismo.
- **Como ler:** Siga a seta azul de Sale para ArtR56Display: toda a lógica de baixo nível do visor foi movida para trás de uma única chamada showLine(String).
- **Insight:** Extrair um colaborador concreto de hardware preserva exatamente o comportamento em produção enquanto cria uma fronteira limpa de método único pronta para extração de interface.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-3-2.svg

```text
+--------------------------+      +----------------------------+
|           Sale           |----->|       ArtR56Display        |
+--------------------------+      +----------------------------+
| + scan(barcode : String) |      | + showLine(line : String)  |
+--------------------------+      +----------------------------+
```

### Figure 3.3 (p. 24, PDF 47) — Sale com a Hierarquia Display (Interface Display, ArtR56Display e FakeDisplay)
- **O que mostra:** Diagrama de classes UML em que Sale (`+ scan(barcode : String)`) depende estritamente de `«interface» Display` (`+ showLine(line : String)`), realizada via setas tracejadas de herança UML tanto por `ArtR56Display` (`+ showLine(line : String)`) quanto por `FakeDisplay` (`- lastLine : String`, `+ getLastLine() : String`, `+ showLine(line : String)`).
- **Como ler:** Siga Sale -> «interface» Display e observe nos ramos tracejados de realização o ArtR56Display de produção à esquerda e o FakeDisplay de sensoriamento à direita.
- **Insight:** Injetar a interface Display pelo construtor resolve simultaneamente Separação (sem hardware real) e Sensoriamento (FakeDisplay captura lastLine).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-3-3.svg

```text
[Sale] ----> <<interface>> Display (+ showLine(line : String))
                      ^
             +--------+--------+
             :                 :
     [ArtR56Display]     [FakeDisplay]
     + showLine()        - lastLine : String
                         + getLastLine() : String
                         + showLine(line : String)
```

### Figure 3.4 (p. 26, PDF 49) — Os Dois Lados de um Objeto Fake (FakeDisplay)
- **O que mostra:** Diagrama UML anotado de FakeDisplay destacando suas duas faixas distintas de métodos: `+ getLastLine() : String` destacada e ligada à nota 'The test cares about this', e `+ showLine(line : String)` destacada e ligada à nota 'The Sale object only sees this', abaixo do campo privado `- lastLine : String`.
- **Como ler:** Observe a faixa verde tracejada (`getLastLine()`) ligada à nota superior para o lado de inspeção do teste e a faixa laranja tracejada (`showLine()`) ligada à nota inferior para o lado da interface de produção visto por Sale.
- **Insight:** Como o teste precisa do lado verde (`getLastLine()`) enquanto Sale enxerga apenas o lado laranja (`Display`), os testes precisam declarar a referência com o tipo concreto `FakeDisplay`.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-3-4.svg

```text
+----------------------------+
|         FakeDisplay        |
+----------------------------+
| - lastLine : String        |
+----------------------------+
| [+ getLastLine() : String] | ---> [The test cares about this]
| [+ showLine(line : String)]| ---> [The Sale object only sees this]
+----------------------------+
```
