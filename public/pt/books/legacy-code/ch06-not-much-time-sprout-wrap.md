# WELC Capítulo 6: Não Tenho Muito Tempo e Preciso Alterar o Código

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 57–76 (PDF 80–99)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch06-not-much-time-sprout-wrap
- **Cobertura do Ledger:** 11 extracted, 9 merged, 0 skipped (20/20 accounted; pending Step 4 blind exam)

> **Resumo direto:** Quando a pressão de prazo impede gastar horas ou um dia inteiro colocando uma classe legada emaranhada em um test harness, enfiar alterações inline em dez lugares sem testes ainda torna sua casa inabitável. Quatro táticas cirúrgicas — Sprout Method, Sprout Class, Wrap Method e Wrap Class (decorator ou não decorator) — permitem desenvolver o novo comportamento guiado por testes (TDD) e isolá-lo com segurança do código legado com risco mínimo de conexão, lembrando sempre que o ponto de chamada não testado continua descoberto até que a classe antiga seja colocada sob teste.

## §6.1 · Economia da Pressão de Prazo, Agrupamento de Mudanças, o Experimento de Uma Iteração e o Dilema Pagar Agora vs. Depois (pp. 57–59)

> **Ideia simples:** Gastar duas horas escrevendo testes antes de uma mudança de 15 minutos parece lento até considerar o tempo de depuração economizado e o fato de que mudanças se concentram em áreas específicas do sistema. O experimento de uma iteração 'nenhuma mudança sem testes' ajuda o time a 'vencer a ladeira' — e quando prazos reais impedem colocar a classe antiga no harness, Sprout e Wrap entregam código novo testado sem remendos inline, lembrando que o ponto de chamada ainda não está coberto.

Feathers abre a Parte II reconhecendo com franqueza que quebrar dependências e escrever testes gera trabalho adicional — às vezes duas horas de preparação para uma edição de 15 minutos (p. 57). Porém rotular isso como 'tempo perdido' ignora duas realidades invisíveis: (1) você nunca mede quanto tempo gastaria depurando um erro sem testes (tanto para capturar defeitos quanto para localizar problemas funcionais); e (2) **mudanças se agrupam em sistemas** — se você está alterando uma área hoje, há grande chance de voltar ali na próxima iteração recuperando o investimento rápido (e mesmo no pior caso de anos sem edição, classes menores e testes unitários facilitam leituras periódicas).

Para ajudar times céticos a sentirem essa diferença na pele ('vencer a ladeira'), Feathers conduz um famoso **experimento de equipe de uma iteração** (p. 58): durante uma iteração inteira, o time combina não fazer NENHUMA alteração sem testes que a cubram; se alguém achar impossível testar, convoca uma reunião rápida para perguntar ao grupo se há um jeito de escrever o teste. O começo parece terrível e lento — mas aos poucos o time revisita código melhor, as mudanças ficam mais fáceis e surge a convicção visceral: 'Cara, não vamos voltar para aquilo nunca mais.'

No quadro **'It Happens Someplace Every Day'** (p. 58), Feathers retrata a pressão real: o chefe pede uma funcionalidade até as 17h; não há testes; você poderia enfiar hacks inline nos 10 lugares hoje prometendo 'amanhã a gente limpa'. Feathers adverte: **'Lembre-se, o código é a sua casa, e você tem que morar nela.'** Como estimar mudanças em legado é muito difícil (ver Cap. 16) e times quase nunca voltam para limpar depois (gerando perda de moral do Cap. 24), Feathers define uma regra prática de escalonamento (p. 59): PRIMEIRO tente instanciar a classe em um test harness (consultando Caps. 9 e 10 — pode ser mais fácil do que parece); APENAS se realmente não puder bancar a quebra de dependências agora, avalie se a mudança pode ser formulada como código novo usando Sprout ou Wrap. Feathers alerta: essas táticas inserem **código novo testado** no sistema, **mas se você não cobrir o código chamador, não estará testando o uso dele**.

### Princípio: Tente Colocar a Classe Sob Teste Primeiro; Recorra a Sprout/Wrap Apenas Quando o Custo do Harness Exceder o Prazo
- **Regra:** Sob pressão de prazo, nunca recorra a hacks inline em métodos legados: tente primeiro instanciar no harness (Caps. 9–10) e, se realmente bloqueado pelo prazo, isole a nova lógica em unidades Sprout ou Wrap criadas com TDD, inspecionando cuidadosamente o ponto de chamada descoberto.
- **Por que vale:** Como mudanças se concentram, hacks inline multiplicam o atrito em todas as sprints seguintes, enquanto Sprout/Wrap entregam lógica testada hoje sem tornar a carcaça legada mais difícil de domar amanhã.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Analisa o trade-off de 2 horas de testes vs. 15 minutos de edição e explica o agrupamento de mudanças em sistemas reais (pp. 57–58).
- Descreve o experimento de 1 iteração 'nenhuma mudança sem testes' (com reunião rápida do grupo sempre que alguém acha impossível testar) para ajudar o time a 'vencer a ladeira' (p. 58).
- Apresenta o quadro 'It Happens Someplace Every Day' ('o código é sua casa, e você tem que morar nela') (p. 58).
- Adverte que Sprout/Wrap adiciona código novo testado, mas sem cobrir o código chamador você NÃO testa o seu uso (p. 59).

**Inferência:**
- A regra da reunião rápida no experimento de Feathers funciona porque um segundo par de olhos frequentemente enxerga em 5 minutos uma Costura de Objeto ou atalho de Pass Null que o desenvolvedor sozinho não viu.

*O fluxo de decisão abaixo resume o critério de triagem de prazo das pp. 57–59 de Feathers em um checkpoint prático de 15 minutos.*

### Exemplo Prático (Criado): Triagem de Prazo de 15 Minutos Antes de Cair do Harness Completo para Sprout/Wrap
- **Cenário:** Uma demanda P1 de cliente chega às 14h precisando subir até as 17h dentro de uma classe `InvoiceProcessor` de 1.200 linhas sem testes.
- **Implementação:** Gaste 15 minutos tentando instanciação direta no JUnit (verificando Pass Null / Extract Interface do Cap. 9). Se 6 dependências ocultas de DB/JNDI bloquearem, migre imediatamente para Sprout Method/Class ou Wrap Method/Class para que a nova regra tenha 100% de TDD enquanto o único ponto de chamada é revisado com rigor.

```text
14:00 -> Try `new InvoiceProcessor(...)` in JUnit (15-min timebox, Ch. 9/10)
14:15 -> Blocked by 6 hidden JNDI/DB dependencies (>4h to unwind)
14:20 -> Pivot to Ch. 6: Formulate new rule as Sprout Class / Wrap Method via TDD
16:15 -> New logic 100% unit-tested; single commented->uncommented call site peer-reviewed (since caller isn't covered)
```

- **Resultado:** Cumpre o prazo das 17h sem espaguete inline e deixa uma cabeça de ponte limpa e testada para a próxima sprint.

### Como Aplicar
1. Faça uma checagem rápida com timebox para ver se a classe legada pode ser instanciada no harness usando o Capítulo 9 ou 10.
2. Se o tempo realmente impedir montar o harness completo, verifique se a mudança pode ser expressa como código novo (antes/depois ou passo distinto) via Sprout ou Wrap.
3. Revise minuciosamente o único ponto de chamada porque Sprout/Wrap testa a unidade nova, não o chamador legado.
- **Onde usar:** Correções urgentes em produção, prazos apertados de clientes e times iniciando sua primeira iteração sob disciplina de testes.
- **Quando NÃO usar:** Não trate Sprout/Wrap como desculpa permanente para nunca colocar classes legadas ativas sob teste.
- **Verificação:** Nenhuma lógica inline sem testes foi empurrada para métodos existentes; o novo comportamento tem testes unitários e o ponto de chamada foi inspecionado.

### Trade-Offs e Erros Comuns
- **Investir 2 horas para colocar a classe legada sob teste vs. usar Sprout/Wrap em 30 minutos?** Colocar a classe legada sob teste gera retornos compostos maiores em áreas de mudanças agrupadas e cobre também o ponto de chamada; Sprout/Wrap vence estritamente quando um prazo imediato inviabiliza quebrar todas as dependências agora.
- [Erro comum] Prometer 'amanhã limpamos esse remendo inline' em 10 métodos sem testes ('o código é sua casa, e você tem que morar nela').
- [Erro comum] Assumir que os testes de Sprout/Wrap provam que o chamador legado sem testes invocou o novo método com os argumentos certos.

### Links
- [extends] **legacy-code/overwhelmed-morale-improvement**: O Capítulo 24 aprofunda diretamente a psicologia de 'vencer a ladeira' e as questões de moral da equipe introduzidas nas pp. 58–59.
- [extends] **legacy-code/understanding-unfamiliar-code**: O Capítulo 16 fornece as técnicas de compreensão citadas por Feathers na p. 59 quando estimar em código legado parece impossível sob pressão.

- **Termos de busca:** not much time two hours 15 minutes change clustering team experiment one iteration over the hump It Happens Someplace Every Day code is your house pay now pay later call site uncovered

---

## §6.2 · Sprout Method: Isolando Nova Lógica com TDD (TransactionGate), Procedimento em 6 Etapas, Pass Null / Área de Preparação Static e Trade-Offs (pp. 59–63)

> **Ideia simples:** Quando uma nova funcionalidade pode ser escrita como uma sequência autocontida de instruções, escreva-a em um método novo desenvolvido com TDD (ex.: `TransactionGate.uniqueEntries(List entries)`) e chame-o a partir do método legado (`postEntries`) em vez de misturá-lo inline. Se a classe resistir à instanciação, tente `Pass Null (111)` ou torne temporariamente o sprout `public static` como área de preparação.

Feathers demonstra **Sprout Method** com a classe Java `TransactionGate` (pp. 59–61), cujo `postEntries(List entries)` percorre `entries`, chama `entry.postDate()` e entrega `entries` a `transactionBundle.getListManager().add(entries)`. Um novo requisito exige filtrar entradas que já existam em `transactionBundle` antes de atualizar datas e adicionar. Fazer isso inline em `postEntries` gera uma mudança invasiva: mistura duas operações distintas (postagem de data e detecção de duplicatas) e introduz a variável temporária `entriesToAdd`, que funciona como um **ímã atraindo mais código inline** em mudanças futuras sobre entradas únicas.

Em vez disso, Feathers desenvolve um método separado `List uniqueEntries(List entries)` usando **TDD (p. 88)** — percorrendo `entries`, verificando `!transactionBundle.getListManager().hasEntry(entry)`, acumulando em `ArrayList result` e retornando `result` — e insere uma única chamada `List entriesToAdd = uniqueEntries(entries);` no topo de `postEntries`. Operações futuras sobre entradas únicas podem brotar novos métodos e depois migrar limpas para uma nova classe.

**Os 6 Passos Exatos do Sprout Method (pp. 61–62)**: (1) Identifique onde precisa fazer a mudança. (2) Se a mudança puder ser formulada como uma única sequência de instruções em um ponto de um método, escreva a chamada do novo método nesse ponto e **comente-a** (para visualizar a chamada em contexto antes de escrevê-lo). (3) Determine quais variáveis locais do método original são necessárias e passe-as como argumentos. (4) Determine se o método brotado precisa retornar valores; se sim, atribua o retorno a uma variável. (5) Desenvolva o método brotado usando TDD (88). (6) Remova o comentário no método original para ativar a chamada.

**Rotas de Fuga para Instanciação (p. 62)**: Se dependências ruins no construtor impedem instanciar a classe só para testar o método brotado, tente **Pass Null (p. 111)** primeiro. Se não funcionar, torne o sprout um método **`public static`**, passando variáveis de instância como argumentos. Feathers vê métodos estáticos como uma **área de preparação (staging area)**: quando vários métodos estáticos compartilham variáveis, revelam uma nova classe pronta para nascer (como métodos de instância) — ou voltam a ser métodos de instância quando a classe original entrar sob teste.

**Vantagens e Desvantagens (pp. 62–63)**: *Desvantagens* — na prática você desiste de colocar o método/classe original sob teste agora, deixando-o em 'limbo' com uma única chamada brotada deslocada. *Vantagens* — separação nítida entre código novo e antigo, interface limpa mostrando todas as variáveis afetadas e verificação em contexto muito mais segura que edições inline.

### Princípio: Brote Nova Lógica Distinta em Métodos Testados com TDD em Vez de Misturá-la Inline
- **Regra:** Sempre que o novo comportamento formar uma sequência contígua única em um método legado sem testes, escreva e comente a chamada no contexto, construa o novo método via TDD (usando Pass Null ou método public static temporário como área de preparação se necessário) e descomente a chamada.
- **Por que vale:** Brotar expõe o fluxo exato de variáveis de entrada/saída, evita que variáveis temporárias virem ímãs de código inline e impede o inchaço dos métodos legados.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Contrasta a filtragem inline de duplicatas em `TransactionGate::postEntries(List entries)` com o brotamento de `List uniqueEntries(List entries)` via TDD (pp. 59–61).
- Lista o procedimento exato em 6 passos do Sprout Method, incluindo escrever e comentar a chamada primeiro para avaliar o contexto (pp. 61–62).
- Recomenda `Pass Null (111)` ou tornar o sprout `public static` como 'área de preparação' quando dependências no construtor impedem instanciação (p. 62).
- Pondera desvantagens (desistir temporariamente da classe original, deixando-a em 'limbo') vs. vantagens (separação clara entre código novo e antigo, variáveis afetadas explícitas) (pp. 62–63).

**Inferência:**
- No Passo 5, observe que testar `uniqueEntries` de forma limpa ainda pressupõe acesso a `transactionBundle`; quando até isso está bloqueado na classe hospedeira, passar o list manager para um sprout `public static` ou migrar para `Sprout Class` resolve imediatamente.

*O código Java abaixo reproduz exatamente o exemplo `TransactionGate::postEntries` e `uniqueEntries` de Sprout Method de Feathers nas pp. 59–61.*

### Exemplo Prático (Criado): Brotando uniqueEntries(List) a partir de TransactionGate::postEntries (Exemplo do Livro, pp. 59–61)
- **Cenário:** TransactionGate.postEntries(List entries) precisa ignorar entradas já presentes em transactionBundle antes de chamar entry.postDate() e adicioná-las.
- **Implementação:** Em vez de embutir `if (!hasEntry)` dentro do laço de postagem de data, escreva e comente `List entriesToAdd = uniqueEntries(entries);`, desenvolva `uniqueEntries` via TDD e descomente a chamada.

```text
public class TransactionGate {
    // Step 5: Developed via TDD (or public static staging area if constructor blocks instantiation)
    List uniqueEntries(List entries) {
        List result = new ArrayList();
        for (Iterator it = entries.iterator(); it.hasNext(); ) {
            Entry entry = (Entry)it.next();
            if (!transactionBundle.getListManager().hasEntry(entry)) {
                result.add(entry);
            }
        }
        return result;
    }

    // Step 6: Uncomment single clean call in source method
    public void postEntries(List entries) {
        List entriesToAdd = uniqueEntries(entries);
        for (Iterator it = entriesToAdd.iterator(); it.hasNext(); ) {
            Entry entry = (Entry)it.next();
            entry.postDate();
        }
        transactionBundle.getListManager().add(entriesToAdd);
    }
}
```

- **Resultado:** Entrega filtragem de duplicatas verificada por TDD com uma única linha limpa em postEntries, mantendo postagem de datas e deduplicação estritamente separadas.

### Como Aplicar
1. Identifique o ponto único de inserção dentro do método legado.
2. Escreva a chamada do novo método (com variáveis locais como argumentos e atribuição de retorno) e comente-a para checar clareza no contexto.
3. Desenvolva o novo método com TDD (usando Pass Null ou área de preparação `public static` se a classe hospedeira não puder ser instanciada).
4. Descomente a chamada no método original e verifique cuidadosamente a passagem de variáveis.
- **Onde usar:** Quando o método existente comunica um algoritmo claro e o novo trabalho é uma subetapa distinta que pode viver na classe hospedeira.
- **Quando NÃO usar:** Evite Sprout Method se a classe hospedeira nem compila no test harness (use Sprout Class) ou se o novo recurso tem importância equivalente rodando estritamente antes/depois (considere Wrap Method).
- **Verificação:** O método brotado possui testes unitários completos e o diff no método legado original é mínimo (tipicamente 1–2 linhas).

### Trade-Offs e Erros Comuns
- **Sprout Method (de instância) vs. método `public static` de preparação vs. Sprout Class?** Sprout Method de instância mantém coesão quando a classe instancia fácil; `public static` evita construtores pesados servindo de área de preparação; Sprout Class é necessário quando a classe hospedeira nem compila no harness ou surge uma responsabilidade genuinamente nova.
- [Erro comum] Inserir condicionais de filtragem inline dentro de um laço existente, criando variáveis temporárias que atraem novos remendos.
- [Erro comum] Deixar dezenas de métodos `public static` brotados acumulados indefinidamente em uma classe gigante sem extrair os grupos coesos para uma nova classe.

### Links
- [extends] **legacy-code/class-into-test-harness**: O Capítulo 9 documenta `Pass Null` (p. 111), o primeiro atalho de instanciação recomendado por Feathers na p. 62 antes de recorrer a um sprout `public static`.
- [extends] **legacy-code/adding-a-feature-tdd-difference**: O Capítulo 8 detalha o ciclo de Desenvolvimento Guiado por Testes (p. 88) invocado na Etapa 5 de Sprout Method, Sprout Class, Wrap Method e Wrap Class.

- **Termos de busca:** Sprout Method TransactionGate postEntries uniqueEntries 6 steps comment out call Pass Null public static staging area limbo inline temporary variable magnet

---

## §6.3 · Sprout Class: Escapando de Classes Impossíveis de Instanciar (QuarterlyReportGenerator -> HTMLGenerator), 2 Motivações, 6 Passos e Vantagem em Headers C++ (pp. 63–67)

> **Ideia simples:** Quando dependências pesadas de criação ou ocultas fariam levar um dia inteiro apenas para compilar uma classe legada no test harness — ou quando a mudança representa uma nova responsabilidade distinta —, crie uma classe nova via TDD e chame-a do método legado (`QuarterlyReportGenerator` -> `QuarterlyReportTableHeaderGenerator` / `HTMLGenerator`). Em C++, Sprout Class ainda evita alterar headers existentes, reduzindo carga de compilação, ao custo de maior complexidade conceitual.

Sprout Method não basta quando a classe legada tem tantas dependências de criação ou ocultas que nem compilar/instanciar a classe no test harness cabe no prazo (por exemplo, levaria um dia inteiro). Em **Sprout Class** (pp. 63–67), você coloca o novo comportamento em uma classe nova, facilmente testável, e a instancia/chama no método legado.

Feathers apresenta o método C++ antigo `QuarterlyReportGenerator::generate()` (pp. 63–65), que consulta `database.queryResults(beginDate, endDate)` e monta uma tabela HTML (`department`, `manager`, `netProfit / 100`, `operatingExpense / 100`). Precisamos adicionar o cabeçalho HTML (`"<tr><td>Department</td><td>Manager</td><td>Profit</td><td>Expenses</td></tr>"`), mas colocar `QuarterlyReportGenerator` no harness custaria um dia. Primeiro, Feathers brota `QuarterlyReportTableHeaderProducer` (`string makeHeader()`) com TDD e chama em `generate()`. Antecipando o ceticismo ('criar uma classe minúscula só polui o código!'), Feathers mostra como um nome melhor transforma o sprout em abstração de domínio: renomeá-la para `QuarterlyReportTableHeaderGenerator` com `string generate()` permite que AMBAS herdem da interface abstrata `class HTMLGenerator { public: virtual ~HTMLGenerator() = 0; virtual string generate() = 0; };`!

**Duas Motivações para Sprout Class (p. 66)**: (1) Adicionar uma **responsabilidade totalmente nova** fora do foco principal da classe (ex.: adicionar validação de data sazonal fora do foco de cálculo de imposto de `TaxCalculator`); (2) Adicionar pequena funcionalidade que poderia ficar na classe existente, **mas não conseguimos colocar a classe no test harness** a tempo. Feathers nota que não há linha rígida entre os dois casos — classes brotadas costumam parecer decisões muito melhores meses depois.

**Os 6 Passos Exatos do Sprout Class (pp. 66–67)**: (1) Identifique onde precisa fazer a mudança. (2) Se a mudança puder ser formulada como sequência única em um lugar de um método, escolha um bom nome para a classe, escreva o código instanciando-a e chamando seu método naquele ponto e **comente essas linhas**. (3) Determine quais variáveis locais do método original são necessárias e passe-as como **argumentos ao construtor da nova classe**. (4) Determine se a classe brotada precisa retornar valores; se sim, crie um método fornecendo esses valores e adicione a chamada no método original. (5) Desenvolva a classe brotada guiada por testes (TDD, 88). (6) Remova o comentário no método original para ativar a criação e as chamadas.

**Vantagens e Desvantagens (p. 67)**: *Vantagens* — permite avançar com confiança sem edições invasivas; em **C++**, você NÃO precisa modificar nenhum header existente (inclui o header da nova classe apenas no arquivo `.cpp` da classe original!), o que **reduz a carga de compilação** sobre o header da classe legada. *Desvantagem* — **complexidade conceitual**: esvaziar abstrações e deslocar partes do trabalho para classes brotadas dificulta para novos desenvolvedores entenderem como as classes centrais se relacionam.

### Princípio: Brote uma Classe Nova Quando a Compilação/Instanciação da Hospedeira Estiver Bloqueada ou Surgir Nova Responsabilidade
- **Regra:** Passe as variáveis locais necessárias ao construtor de uma nova classe brotada com TDD, dê a ela um nome alinhado ao domínio capaz de se integrar a abstrações existentes (como HTMLGenerator) e, em C++, inclua seu header apenas no arquivo `.cpp`.
- **Por que vale:** Sprout Class contorna completamente dependências tóxicas da hospedeira e cascatas de recompilação de headers C++ enquanto planta uma semente limpa para futuras extrações de responsabilidade.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre C++ `QuarterlyReportGenerator::generate()` -> `QuarterlyReportTableHeaderProducer` -> `QuarterlyReportTableHeaderGenerator` e classe base abstrata `HTMLGenerator` (pp. 63–65).
- Distingue as 2 motivações de Sprout Class (nova responsabilidade como checagem de data ao lado de `TaxCalculator` vs. impossibilidade de colocar a classe no harness) (p. 66).
- Fornece os 6 passos exatos de Sprout Class (construtor recebe variáveis locais, comentar e depois descomentar) (pp. 66–67).
- Destaca a vantagem extra de headers em C++ (incluir novo header apenas no `.cpp`) e a principal desvantagem: complexidade conceitual (p. 67).

**Inferência:**
- Passar os valores necessários pelo construtor da classe brotada em vez de passar `this` (o objeto legado emaranhado) é crucial — caso contrário a nova classe herda imediatamente o pesadelo de dependências da hospedeira.

*A listagem C++ abaixo reproduz exatamente a evolução `QuarterlyReportGenerator` -> `QuarterlyReportTableHeaderGenerator` / `HTMLGenerator` de Feathers nas pp. 63–65.*

### Exemplo Prático (Criado): Brotando QuarterlyReportTableHeaderGenerator e Unificando via HTMLGenerator (Exemplo do Livro, pp. 63–65)
- **Cenário:** A classe C++ QuarterlyReportGenerator::generate() precisa de um cabeçalho de tabela HTML, mas colocá-la em um test harness levaria um dia inteiro.
- **Implementação:** Desenvolva QuarterlyReportTableHeaderGenerator com TDD, inclua seu header apenas em QuarterlyReportGenerator.cpp (zero cascata de recompilação de headers), instancie e chame generate(), e unifique ambas sob a interface abstrata HTMLGenerator.

```text
class HTMLGenerator {
public:
    virtual ~HTMLGenerator() = 0;
    virtual std::string generate() = 0;
};

class QuarterlyReportTableHeaderGenerator : public HTMLGenerator {
public:
    virtual std::string generate() {
        return "<tr><td>Department</td><td>Manager</td><td>Profit</td><td>Expenses</td></tr>";
    }
};

// Inside QuarterlyReportGenerator.cpp (no change to QuarterlyReportGenerator.h!):
QuarterlyReportTableHeaderGenerator headerGen;
pageText += headerGen.generate();
```

- **Resultado:** Entrega a lógica de cabeçalho HTML testada com TDD sem tocar em headers legados nem gastar um dia quebrando dependências de banco/build de QuarterlyReportGenerator.

### Como Aplicar
1. Nomeie a classe brotada com cuidado para alinhar-se às abstrações existentes do domínio (ex.: `*Generator` em vez de `*Producer`).
2. Escreva e comente sua instanciação + chamada de método no método original, passando variáveis locais necessárias ao construtor.
3. Construa a classe brotada via TDD, inclua-a apenas no arquivo de implementação (`.cpp` em C++) e descomente a chamada.
- **Onde usar:** Classes legadas impossíveis de instanciar/compilar sob pressão de prazo, ou ao adicionar uma nova responsabilidade distinta ao lado de uma classe existente.
- **Quando NÃO usar:** Evite Sprout Classes excessivos quando a classe hospedeira instancia facilmente e a lógica claramente pertence a ela — sprouts desnecessários aumentam a complexidade conceitual.
- **Verificação:** A classe brotada compila e passa em testes unitários isolada com zero dependência da classe legada hospedeira (e zero edições em arquivos `.h` legados em C++).

### Trade-Offs e Erros Comuns
- **Sprout Class vs. gastar um dia colocando uma classe C++ inchada no test harness?** Sprout Class troca um aumento modesto na complexidade conceitual (mais uma classe pequena para navegar) por segurança imediata de TDD e zero penalidade de recompilação de headers C++.
- [Erro comum] Passar o objeto legado emaranhado `this` diretamente ao construtor da classe brotada em vez de passar apenas as variáveis locais necessárias.
- [Erro comum] Dar nomes descartáveis ruins (`*Helper`, `*Producer`) quando um nome alinhado ao domínio (`*Generator`) se integra a uma interface limpa.

### Links
- [extends] **legacy-code/takes-forever-build-dependencies**: O Capítulo 7 expande o benefício de isolamento de headers em C++ do Sprout Class para quebrar sistematicamente cadeias de dependência de compilação.
- [extends] **legacy-code/big-class-responsibilities**: O Capítulo 20 continua a jornada de extração de responsabilidades semeada pelo Sprout Class (como retirar checagens de data de `TaxCalculator`).

- **Termos de busca:** Sprout Class QuarterlyReportGenerator QuarterlyReportTableHeaderProducer QuarterlyReportTableHeaderGenerator HTMLGenerator TaxCalculator 6 steps C++ header compilation conceptual complexity

---

## §6.4 · Wrap Method: Evitando Acoplamento Temporal em Employee::pay() (Forma 1 Renomear e Forma 2 Novo Nome), Passos Exatos e Trade-Off de Nomenclatura (pp. 67–70)

> **Ideia simples:** Adicionar código novo em um método existente apenas porque ambos precisam ocorrer ao mesmo tempo cria o temido acoplamento temporal. Wrap Method evita que métodos existentes cresçam — renomeando o método antigo (`pay()` -> `private dispatchPayment()`) atrás de um novo wrapper com a assinatura original (Forma 1) ou criando um novo método explícito (`makeLoggedPayment()`, Forma 2, Kent Beck 1996) — garantindo independência explícita ao custo de às vezes inventar nomes pouco ideais para o método antigo.

Feathers abre **Wrap Method** nomeando uma doença estrutural clássica dos primórdios da programação: **acoplamento temporal (temporal coupling)** — agrupar duas operações sem afinidade forte no mesmo método apenas porque precisam rodar ao mesmo tempo (p. 67). Mais tarde, quando você precisa de uma sem a outra, elas cresceram juntas sem uma costura.

Usando `Employee::pay()` em Java (p. 68) — que soma `timecards` no `payPeriod` e chama `payDispatcher.pay(this, date, amount)` — suponha que um novo requisito exija registrar o nome do funcionário em arquivo de relatório sempre que houver pagamento. Feathers demonstra **duas formas distintas de Wrap Method** (pp. 68–70):

**Forma 1 — Preservar o Nome Original (transparente para todos os chamadores, pp. 68, 70)**: Renomeie `pay()` para `private void dispatchPayment()` (aplicando `Preserve Signatures (312)`), crie um novo `public void pay()` chamando `logPayment(); dispatchPayment();` e desenvolva `logPayment()` com TDD. Chamadores existentes seguem chamando `pay()` sem saber. **Os 4 Passos Exatos (p. 70)**: (1) Identifique o método a mudar. (2) Se a mudança couber em sequência única, renomeie o método e crie um novo com o mesmo nome e assinatura (`Preserve Signatures (312)`). (3) Chame o método antigo a partir do novo. (4) Desenvolva um método para a nova funcionalidade com TDD (88) e chame-o no novo método.

**Forma 2 — Introduzir Novo Nome (opção explícita para chamadores, pp. 69–70, citando Kent Beck, *Smalltalk Patterns: Best Practices*, Pearson Education, 1996)**: Deixe `public void pay()` intacto, desenvolva `private void logPayment()` e adicione `public void makeLoggedPayment()` chamando `logPayment(); pay();` para dar aos chamadores ambas as opções. **Os 3 Passos Exatos (p. 70)**: (1) Identifique o método a mudar. (2) Desenvolva um novo método para a sequência única usando TDD (88). (3) Crie outro método que chama o método novo e o antigo.

**Vantagens e Desvantagens (pp. 69–70)**: A nova funcionalidade não pode ficar entrelaçada no meio da antiga — precisa rodar **antes ou depois** (algo que Feathers considera ótimo!). *Vantagens*: diferente de Sprout Method/Class (que aumentam o método existente em >=1 linha), **Wrap Method NÃO aumenta o tamanho de métodos existentes** e mantém a nova funcionalidade explicitamente independente. *Principal Desvantagem*: **nomes ruins** — chamar o antigo `pay()` de `dispatchPayment()` é forçado porque ele também calcula o valor (com testes ou `Extract Method (415)` seguro, depois você separaria `calculatePay()` e `dispatchPayment(amount)` para que `pay()` fique limpo: `logPayment(); Money amount = calculatePay(); dispatchPayment(amount);`).

### Princípio: Envolva Comportamento Antes/Depois para Evitar Acoplamento Temporal Sem Inchar Métodos Legados
- **Regra:** Quando um novo requisito de importância equivalente executa estritamente antes ou depois de um método existente, envolva-o — usando Forma 1 (renomear + manter assinatura) para todos os chamadores ou Forma 2 (novo nome) para adoção seletiva.
- **Por que vale:** Envolver introduz uma costura limpa, adiciona zero linhas ao corpo frágil do método legado e mantém responsabilidades temporalmente adjacentes estruturalmente independentes.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Define acoplamento temporal e percorre `Employee::pay()` em Java envolvido pela Forma 1 (`private dispatchPayment()` + novo `pay()`) e Forma 2 (`makeLoggedPayment()`, creditando *Smalltalk Patterns: Best Practices* de Kent Beck, 1996) (pp. 67–69).
- Fornece os passos exatos tanto da Forma 1 (4 passos, citando `Preserve Signatures (312)`) quanto da Forma 2 (3 passos) (p. 70).
- Contrasta vantagens (zero crescimento dos métodos existentes, independência explícita) com a principal desvantagem (nomes forçados como `dispatchPayment()` até poder usar `Extract Method (415)` para separar `calculatePay()`) (pp. 69–70).

**Inferência:**
- Sempre verifique sobrescritas em subclasses antes de aplicar a renomeação da Forma 1 em método não-final: renomear `pay()` para `private dispatchPayment()` pode quebrar subclasses que sobrescrevam `pay()`.

*As listagens Java abaixo reproduzem exatamente os exemplos da Forma 1 (p. 68) e Forma 2 (p. 69) de `Employee::pay()` de Feathers.*

### Exemplo Prático (Criado): Envolvendo Employee::pay() — Forma 1 (Todos os Chamadores) vs. Forma 2 (Explícito) (Exemplo do Livro, pp. 68–70)
- **Cenário:** Sempre que (Forma 1) ou seletivamente quando (Forma 2) um funcionário for pago por Employee.pay(), registrar seu nome para relatório sem poluir o laço de cartões de ponto.
- **Implementação:** A Forma 1 renomeia `pay()` -> `private dispatchPayment()` e cria um novo `public void pay()` chamando `logPayment(); dispatchPayment();`. A Forma 2 mantém `pay()` intacto e adiciona `public void makeLoggedPayment()` chamando `logPayment(); pay();`.

```text
// FORM 1 (Transparent to all callers, p. 68):
public class Employee {
    private void dispatchPayment() { /* original untouched pay() body */ }
    public void pay() {
        logPayment();
        dispatchPayment();
    }
    private void logPayment() { /* TDD-developed */ }
}

// FORM 2 (Explicit opt-in, Kent Beck 1996, p. 69):
public class Employee {
    public void makeLoggedPayment() {
        logPayment();
        pay();
    }
    public void pay() { /* original untouched body */ }
    private void logPayment() { /* TDD-developed */ }
}
```

- **Resultado:** Adiciona registro de pagamento testado por TDD sem aumentar o tamanho do método legado nem misturar logging dentro do laço de cálculo de ponto.

### Como Aplicar
1. Confirme que o novo comportamento roda estritamente antes ou depois do método existente (não intercalado no meio de um laço).
2. Escolha a Forma 1 (renomear método antigo + preservar assinatura original) se TODA chamada existente precisar do novo comportamento, ou a Forma 2 (novo nome) para adoção explícita.
3. Desenvolva o método do novo comportamento com TDD e mantenha o método wrapper curto e de alto nível.
- **Onde usar:** Quando a nova funcionalidade é tão importante quanto o trabalho original (ex.: logging, auditoria, notificações) e executa antes/depois do método original.
- **Quando NÃO usar:** Evite Wrap Method se a nova lógica precisar rodar no meio do algoritmo existente (use Sprout Method) ou se a classe já estiver inchada com responsabilidades sem relação (use Wrap Class).
- **Verificação:** O número de linhas do método original não cresceu, a assinatura pública original foi preservada (Forma 1) e o novo método auxiliar tem testes unitários.

### Trade-Offs e Erros Comuns
- **Sprout Method vs. Wrap Method?** Use Sprout Method quando o método existente comunica um algoritmo claro e o trabalho novo é uma subetapa interna; use Wrap Method quando a nova funcionalidade é tão importante quanto a antiga e pertence ao mesmo nível de abstração.
- [Erro comum] Colocar logging/auditoria diretamente no final de `pay()`, criando acoplamento temporal irreversível.
- [Erro comum] Alterar tipos de parâmetros ao renomear o método antigo na Forma 1 em vez de preservar assinaturas exatamente.

### Links
- [extends] **legacy-code/safe-editing-without-tests**: O Capítulo 23 define `Preserve Signatures` (p. 312), citado explicitamente no Passo 2 da Forma 1 de Wrap Method na p. 70.
- [extends] **legacy-code/appendix-refactoring**: O Apêndice: Refatoração (`Extract Method`, p. 415) é a refatoração de acompanhamento citada na p. 70 para corrigir o nome forçado de `dispatchPayment()` quando houver testes.

- **Termos de busca:** Wrap Method temporal coupling Employee pay dispatchPayment makeLoggedPayment Kent Beck Smalltalk Patterns Preserve Signatures 4 steps 3 steps poor names Extract Method

---

## §6.5 · Wrap Class (Decorator LoggingEmployee e Quadro ToolController vs. LoggingPayDispatcher Simples), 4 Passos, Critérios de Decisão e Resumo (pp. 71–76)

> **Ideia simples:** Wrap Class adiciona comportamento a uma classe existente SEM adicionar uma única linha a ela — de forma transparente para muitos chamadores usando o padrão Decorator (`LoggingEmployee`, ou `ToolControllerDecorator` no quadro — usado com moderação porque decorators aninhados parecem descascar uma cebola que faz chorar) ou em um ou dois locais com um wrapper simples (`LoggingPayDispatcher`). Escolha Wrap Class quando o novo comportamento é totalmente independente ou quando uma classe gigante (10–15 responsabilidades) já está grande demais e você finca uma 'estaca no chão' para não piorá-la.

**Wrap Class** (pp. 71–76) é o equivalente em nível de classe do Wrap Method: em vez de adicionar comportamento em `Employee`, coloque-o em outra classe wrapper que guarda um `Employee` e delega para `employee.pay()`. Se não puder instanciar `Employee` no harness, aplique `Extract Implementer (356)` ou `Extract Interface (362)` primeiro para que o wrapper aceite a interface.

**Variante 1 — Wrapper Decorator (muitos chamadores, pp. 71–72)**: `class LoggingEmployee extends Employee` recebe `Employee e`, implementa `pay()` (`logPayment(); employee.pay();`) e encaminha os demais métodos de `Employee` usados pelos clientes — adicionando logging transparentemente a todos os chamadores de `pay()` de uma vez. No quadro de duas páginas **'The Decorator Pattern'** (pp. 72–73), Feathers ilustra composição em tempo de execução com um `ToolController` de controle industrial de 5 métodos (`raise()`, `lower()`, `step()`, `on()`, `off()`): em vez de sofrer explosão combinatória de subclasses para alarmes, logs e notificações, cria-se `abstract class ToolControllerDecorator extends ToolController` delegando as 5 operações, estende-se em `StepNotifyingController(ToolController, List notifyees)` sobrescrevendo `step()` e aninha-se em torno de uma classe 'básica' concreta (`ACMEController`): `new StepNotifyingController(new AlarmingController(new ACMEController()), notifyees)`. Feathers alerta para usar Decorator com moderação: navegar por decorators aninhados é **'como descascar camadas de uma cebola: é trabalho necessário, mas faz seus olhos lacrimejarem.'**

**Variante 2 — Wrapper Não-Decorator (1–2 chamadores, pp. 73–74)**: Quando o logging só ocorre em um ou dois lugares, evite forçar herança decorator e crie uma classe wrapper simples `LoggingPayDispatcher(Employee e)` cujo `pay()` chama `employee.pay(); logPayment();` — mantendo simplicidade enquanto o wrapper pode amadurecer como novo conceito de domínio.

**Os 4 Passos Exatos do Wrap Class (p. 74)**: (1) Identifique o método onde precisa fazer a mudança. (2) Se a mudança couber em sequência única, crie uma classe recebendo a classe envolvida no construtor (usando `Extract Implementer (356)` ou `Extract Interface (362)` se necessário para instanciar no harness). (3) Crie nessa classe um método via TDD (88) para o novo trabalho e outro método que chama o novo e o método antigo na classe envolvida. (4) Instancie o wrapper no local onde o novo comportamento deve ser habilitado.

**Critérios de Decisão Entre as Quatro Táticas (pp. 74–75)**: *Sprout Method vs. Wrap Method*: Sprout Method quando o método existente comunica um algoritmo claro; Wrap Method quando o recurso novo tem a mesma importância do antigo (gerando um novo algoritmo de alto nível). *Dois Casos que Inclinam para Wrap Class (limiar mais alto, p. 75)*: (1) O comportamento novo é **totalmente independente** e você não quer poluir a classe existente com lógica de baixo nível ou sem relação; (2) A classe **cresceu tanto** (10–15 responsabilidades) que você não suporta piorá-la — envolver finca **'uma estaca no chão'** criando um roteiro para futuras extrações. Feathers responde a colegas que resistem ao primeiro wrapper: melhorias pequenas e consistentes transformam a 'lama turva' em código bom ao longo de poucos meses.

**Resumo do Capítulo (p. 76)**: Sprout e Wrap inicialmente fazem novas classes e métodos brotarem ao redor das 'carcaças das velhas classes gigantes'. Com o tempo, duas forças saudáveis atuam: **familiaridade** (olhar repetidamente a classe grande reduz o medo) e **cansaço genuíno** ('cansar de ver o lixo na sua sala e decidir levá-lo para fora') — levando os times naturalmente aos Capítulos 9 e 20.

### Princípio: Envolva uma Classe para Proteger Coesão ou Fincar uma Estaca Contra o Crescimento de Classes Gigantes
- **Regra:** Use um wrapper Decorator (`Extract Implementer`/`Extract Interface`) quando o comportamento precisar envolver muitos chamadores transparentemente, um wrapper simples não-decorator para 1–2 locais e evite aninhamentos profundos tipo cebola.
- **Por que vale:** Wrap Class impede que classes gigantes absorvam responsabilidades sem relação, viabiliza 100% de TDD no novo comportamento e demarca uma fronteira arquitetural de extração para sprints futuras.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Demonstra `LoggingEmployee extends Employee` estilo Decorator (via `Extract Implementer (356)` ou `Extract Interface (362)`) vs. `LoggingPayDispatcher(Employee e)` não-decorator (pp. 71–74).
- Inclui o quadro de 2 páginas 'The Decorator Pattern' (`ToolController` com `raise/lower/step/on/off`, `ToolControllerDecorator`, `StepNotifyingController`, `AlarmingController`, `ACMEController` e o alerta da cebola que faz chorar) (pp. 72–73).
- Fornece os 4 passos exatos do Wrap Class (p. 74), critérios Sprout Method vs. Wrap Method e os 2 casos decisivos para Wrap Class (comportamento totalmente independente; ou classe gigante de 10–15 responsabilidades onde envolver finca uma 'estaca no chão') (pp. 74–75).
- Encerra com o resumo das 'carcaças das velhas classes gigantes', familiaridade e 'lixo na sala de estar' apontando para os Caps. 9 e 20 (p. 76).

**Inferência:**
- Note um pequeno deslize tipográfico no trecho de `LoggingPayDispatcher` da p. 74 do livro (campo `private Employee e;` vs. `employee.pay();` dentro de `pay()`): em código real mantenha o nome do campo consistente (`this.employee = e;`).

*As listagens Java abaixo reproduzem exatamente os exemplos `LoggingEmployee` (p. 71), `ToolControllerDecorator`/`StepNotifyingController` (pp. 72–73) e `LoggingPayDispatcher` (pp. 73–74) de Feathers.*

### Exemplo Prático (Criado): Wrapper Decorator (LoggingEmployee e ToolControllerDecorator) vs. Wrapper Simples (LoggingPayDispatcher) (Exemplos do Livro, pp. 71–74)
- **Cenário:** Adicionar logging de pagamento a `Employee` sem tocar em `Employee` — transparentemente para muitos chamadores (Decorator) ou em um único local (Wrapper Simples) — além de compor comportamentos em tempo de execução em `ToolController`.
- **Implementação:** Use Decorator (`LoggingEmployee`, `ToolControllerDecorator` envolvendo `ACMEController`) quando houver polimorfismo para muitos chamadores; use `LoggingPayDispatcher(Employee)` simples quando apenas 1–2 locais precisarem do comportamento envolvido.

```text
// 1. Decorator Wrap Class (many callers, p. 71) — after Extract Implementer/Interface on Employee
class LoggingEmployee extends Employee {
    private Employee employee;
    public LoggingEmployee(Employee e) { employee = e; }
    public void pay() { logPayment(); employee.pay(); }
    private void logPayment() { /* TDD */ }
}

// 2. Decorator Pattern Sidebar (pp. 72-73) — composing runtime behaviors around basic ACMEController
ToolController controller = new StepNotifyingController(
    new AlarmingController(new ACMEController()), notifyees);

// 3. Non-Decorator Wrap Class (1-2 callers, pp. 73-74)
class LoggingPayDispatcher {
    private Employee employee;
    public LoggingPayDispatcher(Employee e) { this.employee = e; }
    public void pay() { employee.pay(); logPayment(); }
    private void logPayment() { /* TDD */ }
}
```

- **Resultado:** Adiciona comportamento totalmente independente e verificado com TDD sem acrescentar uma única linha à classe legada, calibrando a complexidade do wrapper ao número de chamadores.

### Como Aplicar
1. Verifique se um dos dois gatilhos de Wrap Class de Feathers se aplica: comportamento totalmente independente OU classe gigante (10–15 responsabilidades) precisando de uma 'estaca no chão'.
2. Conte os chamadores: muitos chamadores existentes -> Decorator (via Extract Implementer/Extract Interface); 1–2 chamadores -> wrapper simples não-decorator.
3. Desenvolva o novo método no wrapper com TDD, delegue para o objeto envolvido e instancie o wrapper no ponto de habilitação.
- **Onde usar:** Preocupações transversais (logging, alarmes, auditoria, notificações) ou contenção do crescimento de classes gigantes com muitas responsabilidades.
- **Quando NÃO usar:** Evite empilhar muitas camadas de Decorators quando prejudicar a depuração ('descascar cebola faz chorar') e evite Wrap Class para pequenos passos coesos que pertencem a uma classe hospedeira pequena e testável.
- **Verificação:** Zero linhas novas de lógica foram adicionadas à classe legada envolvida, e a classe wrapper passa em testes unitários rápidos e isolados usando um fake da interface extraída.

### Trade-Offs e Erros Comuns
- **Wrap Class Decorator vs. Wrap Class Não-Decorator?** Decorator cobre transparentemente muitos chamadores de uma vez e permite composição em runtime, mas exige encaminhar toda a interface e prejudica depuração se aninhado demais; Wrappers não-decorator dispensam encaminhamento de interface e ficam muito simples para 1–2 locais.
- [Erro comum] Forçar uma hierarquia Decorator completa encaminhando 20 métodos quando apenas um único chamador precisa de logging.
- [Erro comum] Empilhar 5+ Decorators aninhados até rastrear uma chamada virar o suplício de descascar uma cebola.

### Links
- [extends] **legacy-code/big-class-responsibilities**: O Capítulo 20 dá sequência direta à 'estaca no chão' do Wrap Class para classes gigantes de 10–15 responsabilidades usando Feature Sketches e decomposição SRP/ISP.
- [extends] **legacy-code/dependency-breaking-techniques**: O Capítulo 25 detalha `Extract Implementer` (p. 356) e `Extract Interface` (p. 362), ambos invocados no Passo 2 do Wrap Class na p. 74.

- **Termos de busca:** Wrap Class LoggingEmployee Extract Implementer Extract Interface Decorator Pattern ToolController ToolControllerDecorator StepNotifyingController AlarmingController ACMEController onion LoggingPayDispatcher 4 steps stake in the ground murky slime carcasses

---

## Todas as 0 Figuras Inspecionadas (Redesenhos Originais)
