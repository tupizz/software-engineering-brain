# WELC Capítulo 8: Como Adicionar uma Funcionalidade?

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 87–104 (PDF 110–127)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch08-adding-a-feature-tdd-difference
- **Verificação:** 9/10 (2027-01-01) · Ledger 9/10 extracted

> **Resumo direto:** Depender exclusivamente de Sprout e Wrap deixa classes legadas intactas, gera duplicação silenciosa e incrusta medo e resignação na base. Com a classe sob teste, duas técnicas de alta alavancagem permitem adicionar funcionalidades com limpeza: (1) Desenvolvimento Orientado a Testes para Legado (Passos 0–5), separando escrever código novo de remover duplicação para nunca fazer os dois ao mesmo tempo; e (2) Programação por Diferença, que usa subclasse temporária para passar testes rápido e depois — protegida por esses testes — refatora da herança para composição coesa (ex.: MailingConfiguration renomeada para MailingList) ou Hierarquias Normalizadas seguras quanto ao LSP.

## §8.1 · Enfrentando a Fera e TDD em Código Legado (Passos 0–5, InstrumentCalculator e Uma Coisa de Cada Vez) (pp. 87–94)

> **Ideia simples:** Recorrer para sempre a Sprout e Wrap do Capítulo 6 deixa o código antigo apodrecendo, arrisca duplicar lógica oculta em áreas sem teste e alimenta medo e resignação. Quando você coloca a classe sob teste (Passo 0), o ciclo de cinco passos do TDD permite escrever funcionalidades novas de forma independente — até copiando código lado a lado temporariamente para comparar — antes de eliminar duplicação com segurança em uma etapa separada de refatoração.

**Três Riscos de se Esconder Atrás de Sprout e Wrap (p. 87):** Feathers alerta que recorrer às táticas do Capítulo 6 sempre que testar é difícil gera três riscos ocultos: (1) **o código existente nunca melhora**, pois quase não é modificado; (2) **duplicação se instala e apodrece** — código novo pode duplicar trechos não testados sem ninguém perceber até tarde demais; e (3) **medo e resignação** dominam o time — cada sprout e wrap vira um lembrete do medo de encarar o código legado. 'Em geral, é melhor enfrentar a fera do que se esconder dela' colocando a classe sob teste (Caps. 9, 10 e 13).

**Algoritmo Padrão de TDD e Exemplo `InstrumentCalculator` (pp. 88–93):** Feathers considera o TDD a técnica mais poderosa para adicionar funcionalidades: (1) Escreva um teste que falha, (2) Faça compilar, (3) Faça passar, (4) Remova duplicação, (5) Repita. No exemplo financeiro em Java (`InstrumentCalculator`), o Ciclo 1 cria `testFirstMoment()` esperando `-0.5` em torno de `2.0` para elementos `1.0` e `2.0`, cria um stub `firstMomentAbout(double point)` retornando `Double.NaN` para compilar e falhar primeiro, e implementa o laço (observando que um passo maior é aceitável quando o algoritmo matemático é certo). O Ciclo 2 trata divisão por zero em lista vazia: o teste exige `InvalidBasisException` (`fail("expected InvalidBasisException")` se não lançar, falhando inicialmente com `ArithmeticException`), e declarar `throws InvalidBasisException` força lançar `new InvalidBasisException("no elements")` quando `elements.size() == 0`. O idioma exato de teste de exceção em JUnit 3 escrito por Feathers (pp. 89–90) é: `try { new InstrumentCalculator().firstMomentAbout(0.0); fail("expected InvalidBasisException"); } catch (InvalidBasisException e) {}` — falhando se nenhuma exceção ou outra exceção (como `ArithmeticException`) for lançada, e passando apenas quando `InvalidBasisException` é capturada.

**Copiar-e-Colar Deliberado Lado a Lado e Remoção de Duplicação (pp. 91–93):** No Ciclo 3, adicionar `secondMomentAbout(double point)` (esperado `0.5`, usando `Math.pow(element - point, 2.0)`) traz a tentação de expor prematuramente um método genérico com `N` arbitrário aos chamadores. Em vez disso, Feathers segura a generalização para focar em compilar, **copia `firstMomentAbout` para `secondMomentAbout`**, faz o teste passar e SÓ ENTÃO extrai `private double nthMomentAbout(double point, double n)` chamado por `firstMomentAbout(point)` (`n=1.0`) e `secondMomentAbout(point)` (`n=2.0`). Feathers destaca por que copiar-e-modificar temporariamente é tão útil em código legado horrível: ver o código novo lado a lado com o antigo esclarece diferenças e permite remover duplicação depois ou descartar a tentativa mantendo o original intacto para consulta.

**Quadro — TDD e Código Legado + Algoritmo Estendido de 6 Passos (p. 94):** O maior valor do TDD em legado é permitir focar em **uma coisa de cada vez — ou escrevendo código ou refatorando, nunca os dois juntos**. Para código legado, Feathers estende o algoritmo com o Passo 0 e a cautela no Passo 3:
- **0.** Coloque a classe que deseja alterar sob teste.
- **1.** Escreva um caso de teste que falha.
- **2.** Faça compilar.
- **3.** Faça passar. *(Tente não alterar código existente ao fazer isso.)*
- **4.** Remova duplicação.
- **5.** Repita.

### Princípio: Separe Escrita de Funcionalidade da Remoção de Duplicação via TDD para Legado (Passos 0–5)
- **Regra:** Primeiro coloque a classe alvo sob teste (Passo 0); depois alterne estritamente entre escrever testes que falham + fazê-los passar sem mexer no código existente, e refatorar para eliminar duplicação.
- **Por que vale:** Nunca misturar criação de funcionalidade com refatoração estrutural no mesmo passo evita acumular riscos no legado enquanto elimina duplicação e medo de forma contínua.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Identifica três riscos de abusar de sprout/wrap do Cap. 6: código legado estagnado, duplicação silenciosa e medo/resignação (p. 87).
- Percorre 3 ciclos completos de TDD no `InstrumentCalculator` em Java (`firstMomentAbout`, `InvalidBasisException`, `secondMomentAbout` -> `private nthMomentAbout`) (pp. 88–93).
- Explica por que copiar e colar temporariamente lado a lado com código legado ruim facilita o entendimento desde que o Passo 4 remova a duplicação sob testes (pp. 92–93).
- Apresenta o quadro 'TDD and Legacy Code' (uma coisa de cada vez: escrever vs. refatorar) e o algoritmo de 6 passos do TDD para Legado (Passos 0–5) (p. 94).

**Inferência:**
- Retornar `Double.NaN` no stub de compilação garante que o novo teste realmente falhe pelo motivo certo antes da implementação real, provando que a asserção está ativa.

*O exemplo abaixo registra exatamente a sequência TDD de 3 ciclos em Java no `InstrumentCalculator` das pp. 88–93 de Feathers.*

### Exemplo Prático (Criado): InstrumentCalculator: Três Ciclos de TDD Culminando em `nthMomentAbout(point, n)` Privado (pp. 88–93)
- **Cenário:** Uma classe financeira de commodities `InstrumentCalculator` precisa do primeiro e segundo momentos estatísticos em torno de um ponto sem expor um parâmetro `N` arbitrário aos clientes.
- **Implementação:** Ciclo 1: Teste `firstMomentAbout(2.0)` == `-0.5`, stub retornando `Double.NaN`, implemente o laço.
Ciclo 2: Teste lista vazia lançando `InvalidBasisException` (em vez de `ArithmeticException`), adicione guarda `if (elements.size() == 0) throw new InvalidBasisException("no elements")`.
Ciclo 3: Teste `secondMomentAbout(2.0)` == `0.5`, copie `firstMomentAbout`, troque para `Math.pow(element - point, 2.0)` para ficar verde, depois extraia `private nthMomentAbout(point, n)` e delegue ambos os métodos públicos.

```text
public double firstMomentAbout(double point) throws InvalidBasisException {
    return nthMomentAbout(point, 1.0);
}
public double secondMomentAbout(double point) throws InvalidBasisException {
    return nthMomentAbout(point, 2.0);
}
private double nthMomentAbout(double point, double n) throws InvalidBasisException {
    if (elements.size() == 0) throw new InvalidBasisException("no elements");
    double numerator = 0.0;
    for (Iterator it = elements.iterator(); it.hasNext(); ) {
        double element = ((Double)(it.next())).doubleValue();
        numerator += Math.pow(element - point, n);
    }
    return numerator / elements.size();
}

// JUnit 3 empty-basis exception test (pp. 89-90):
try {
    new InstrumentCalculator().firstMomentAbout(0.0);
    fail("expected InvalidBasisException");
} catch (InvalidBasisException e) {}
```

- **Resultado:** API limpa para clientes (`firstMomentAbout`, `secondMomentAbout`) apoiada por um auxiliar privado `nthMomentAbout` sem duplicação, construída um passo de cada vez com 100% de cobertura.

### Como Aplicar
1. Passo 0: Coloque a classe legada alvo em um test harness (Caps. 9–10) e escreva testes de caracterização se o comportamento atual for incerto (Cap. 13).
2. Passos 1–3: Escreva um teste que falha, crie o stub mínimo para compilar e falhar, e faça passar — evitando mexer em caminhos existentes enquanto busca o verde.
3. Passo 4: Com todos os testes verdes, troque de chapéu para refatoração e elimine duplicações copiadas ou estruturais.
4. Passo 5: Repita para casos de borda (como exceções de coleção vazia) e novas variações.
- **Onde usar:** Qualquer classe legada que possa ser colocada sob teste onde novo comportamento precisa ser adicionado sem espalhar duplicação ou medo.
- **Quando NÃO usar:** Não pare após o Passo 3 se usou copiar-e-colar para ficar verde — pular o Passo 4 transforma o atalho temporário do TDD em dívida técnica permanente.
- **Verificação:** Cada novo método e ramo de erro foi guiado por um teste falhando primeiro, e nenhuma duplicação copiada restou após o Passo 4.

### Trade-Offs e Erros Comuns
- **Copiar-e-colar temporário no Passo 3 + refatorar no Passo 4 vs. generalizar de cara enquanto programa?** Generalizar de cara mistura especulação de design com implementação e arrisca APIs públicas ruins; copiar lado a lado chega ao verde rápido sob testes para que o Passo 4 extraia a abstração privada mais limpa.
- [Erro comum] Recorrer permanentemente a Sprout/Wrap do Capítulo 6 por medo de mexer nas classes legadas, acumulando duplicação silenciosa e resignação.
- [Erro comum] Copiar métodos legados para deixar um teste verde e depois pular o Passo 4 (Remover Duplicação).

### Links
- [contrasts-with] **legacy-code/not-much-time-sprout-wrap**: O Capítulo 8 contrasta explicitamente enfrentar o legado com TDD versus os recursos emergenciais Sprout/Wrap do Capítulo 6, apontando duplicação e medo como riscos de longo prazo.
- [extends] **legacy-code/removing-code-duplication**: O Capítulo 21 expande o Passo 4 (Remover Duplicação) em deduplicação OO sistemática entre classes irmãs e hierarquias.

- **Termos de busca:** TDD Test-Driven Development Legacy TDD Steps 0-5 InstrumentCalculator firstMomentAbout secondMomentAbout nthMomentAbout Double.NaN InvalidBasisException ArithmeticException one thing at a time copy paste duplication fear resignation Kent Beck Dave Astels

---

## §8.2 · Programação por Diferença: Subclasse Temporária, Refatoração para Composição (`MailingList`), Poder de Rename Class, LSP (`Square`/`Rectangle`) e Hierarquias Normalizadas (pp. 94–104)

> **Ideia simples:** A Programação por Diferença usa uma subclasse rápida para introduzir e testar uma variação sem alterar uma classe legada testada — não porque a herança deva ficar para sempre, mas porque testes verdes dão liberdade rápida para pivotar quando surge uma segunda variação ortogonal (explosão combinatória de subclasses). Em `MessageForwarder`, Feathers evolui de `AnonymousMessageForwarder` -> `Properties` -> `MailingConfiguration` -> renomeada `MailingList` (chamando Rename Class de 'a refatoração mais poderosa'), e detalha o Princípio da Substituição de Liskov (`Square`/`Rectangle` + duas regras práticas) e Hierarquias Normalizadas.

**Programação por Diferença e a Armadilha Combinatória (Figuras 8.1–8.2, pp. 94–97):** Resgatando uma técnica OO dos anos 1980 que caiu em desuso nos anos 1990 pelo abuso de herança, Feathers a reposiciona para código legado: **usar herança inicialmente NÃO obriga a mantê-la**. Em `MessageForwarder` em Java (citada como `MailForwarder` na p. 94), adicionar listas anônimas exige apenas mudar `private getFromAddress(Message)` para `protected` e criar `AnonymousMessageForwarder` sobrescrevendo `getFromAddress` (Fig. 8.1) para `testAnonymous()` passar na hora. O problema aparece quando chega uma segunda funcionalidade independente — enviar cópias BCC fora da lista com `OffListMessageForwarder` sobrescrevendo `processMessage` (Fig. 8.2): **colocar recursos ortogonais em subclasses distintas limita você a apenas um recurso por vez** (impossível combinar anônimo E off-list sem explosão combinatória de subclasses!).

**Pivotando de Herança para Configuração e Composição de Domínio (Figuras 8.3–8.6, pp. 97–101):** Protegido por `testAnonymous()`, Feathers pivota com segurança: (1) passa `Properties configuration` no construtor (`"anonymous"="true"`), move o condicional para `MessageForwarder.getFromAddress`, comenta o override em `AnonymousMessageForwarder` para confirmar os testes verdes, deleta a subclasse e extrai `getAnonymousFrom()` / `getFrom(message)`. (2) Quando propriedades e condicionais proliferam (pressão de SRP, Cap. 20), encapsula em `MailingConfiguration` (`getProperty`/`addProperty`, Fig. 8.3). (3) Move `getFromAddress(Message)` para `MailingConfiguration`, eliminando getters/setters passivos (Fig. 8.4). (4) Adiciona `buildRecipientList(List recipients) : List` para destinatários off-list (Fig. 8.5). (5) Como a classe agora executa regras ativas de lista em vez de apenas guardar configuração, renomeia `MailingConfiguration` para **`MailingList`** (Fig. 8.6). Feathers eterniza esse momento (p. 101): **'Existem muitas refatorações poderosas, mas Rename Class é a mais poderosa. Ela muda a forma como as pessoas enxergam o código e permite notar possibilidades que antes nem considerariam.'**

**Quadro — Princípio da Substituição de Liskov (LSP) e Duas Regras Práticas (pp. 101–102):** Sobrescrever métodos concretos gera **violações sutis de LSP**, ilustradas pelo clássico **`Square extends Rectangle`**: chamar `r.setWidth(3); r.setHeight(4);` em uma referência `Rectangle` apontando para `Square` ou quebra o quadrado (`area == 12`) ou frustra a expectativa do cliente (`area == 16`). Objetos de subclasses devem ser substituíveis pelos da superclasse sem que clientes precisem conhecer o subtipo. Como conformidade ao LSP depende do que clientes esperam, Feathers oferece **duas regras práticas (p. 102)**:
1. **Sempre que possível, evite sobrescrever métodos concretos.**
2. **Se precisar sobrescrever um método concreto, verifique se consegue chamar o método sobrescrito (`super`) dentro da sobrescrita.** Feathers aponta explicitamente (pp. 102–103) que `AnonymousMessageForwarder.getFromAddress` violou **ambas** as regras práticas: sobrescreveu o método concreto `MessageForwarder.getFromAddress` (quebrando a Regra 1) **E** fez isso substituindo-o completamente **sem chamar `super.getFromAddress(...)`** (quebrando a Regra 2).

**Hierarquias Normalizadas (Figura 8.7, pp. 103–104) e Leituras Recomendadas (p. 104):** Quando sobrescritas concretas se acumulam (`AnonymousMessageForwarder` sobrescrevendo o método concreto `getFromAddress`), leitores que olham `MessageForwarder` se enganam sobre o que realmente roda. Se a herança for mantida, converta-a em uma **Hierarquia Normalizada** (Fig. 8.7): **nenhuma classe tem mais de uma implementação de um método — nenhuma subclasse sobrescreve um método concreto herdado da superclasse**. Assim, `MessageForwarder` vira `{abstract}` com `# getFromAddress(Message) {abstract}`, implementado independentemente por `AddressPreservingForwarder` e `AnonymousForwarder`. Agora a pergunta 'Como a classe X faz Y?' tem resposta imediata sem surpresas ocultas. Com pragmatismo (p. 104), sobrescritas concretas esporádicas são aceitáveis se respeitarem o LSP, mas vale checar periodicamente a distância da forma normalizada antes de separar responsabilidades. O Resumo (p. 104) recomenda **Kent Beck, *Test-Driven Development by Example* (Addison-Wesley, 2002)** e **Dave Astels, *Test-Driven Development: A Practical Guide* (Prentice Hall PTR, 2003)**.

### Princípio: Use Subclasse como Ponte Temporária e Depois Refatore para Composição ou Hierarquia Normalizada Segura em LSP
- **Regra:** Introduza uma variação rápida via Programação por Diferença para deixar testes verdes logo; antes que variações ortogonais se multipliquem, pivote para delegação/composição (usando Rename Class para revelar papéis de domínio) ou normalize a hierarquia para eliminar sobrescritas de métodos concretos.
- **Por que vale:** Testes tornam a herança temporária barata de descartar, evitando explosões combinatórias de subclasses e bugs sutis do Princípio da Substituição de Liskov.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Traça `MessageForwarder` -> `AnonymousMessageForwarder` -> armadilha combinatória `OffListMessageForwarder` -> `Properties` -> `MailingConfiguration` -> `MailingList` nas Figuras 8.1–8.6 (pp. 94–101).
- Declara que 'Rename Class é a refatoração mais poderosa' por mudar a forma como as pessoas veem o código e abrir novas possibilidades de design (p. 101).
- Apresenta o quadro do Princípio da Substituição de Liskov (`Square extends Rectangle`, 3x4 -> 16 vs. 12) e duas regras práticas contra sobrescrita concreta (pp. 101–102).
- Define 'hierarquia normalizada' (nenhuma subclasse sobrescreve método concreto herdado) com `{abstract} MessageForwarder` -> `AddressPreservingForwarder` e `AnonymousForwarder` (Figura 8.7, pp. 103–104).
- Recomenda os livros de TDD de Kent Beck (2002) e Dave Astels (2003) no Resumo (p. 104).

**Inferência:**
- Comentar a sobrescrita em `AnonymousMessageForwarder` antes de apagar a classe é um truque cirúrgico de verificação: comprova que o caminho de configuração da superclasse já satisfaz o teste antes de mexer nos chamadores.

*O roteiro evolutivo abaixo traça exatamente a transformação de `MessageForwarder` das pp. 95–103 (Figuras 8.1–8.7) de Feathers.*

### Exemplo Prático (Criado): Evolução de MessageForwarder: Subclasse -> Properties -> MailingConfiguration -> MailingList (ou Hierarquia Normalizada)
- **Cenário:** Um `MessageForwarder` testado precisa suportar reescrita de remetente anônimo E depois destinatários BCC fora da lista — dois recursos que precisam ser combináveis.
- **Implementação:** 1. Ponte rápida: torne `getFromAddress` `protected` e crie subclasse `AnonymousMessageForwarder` para passar `testAnonymous()` (Fig. 8.1).
2. Quando `OffListMessageForwarder` ameaçar explosão combinatória (Fig. 8.2), pivote sob teste para `Properties`, comente o override e apague a subclasse.
3. Extraia `MailingConfiguration`, mova `getFromAddress` e `buildRecipientList` para ela (Figs. 8.3–8.5) e aplique Rename Class -> `MailingList` (Fig. 8.6).
4. Alternativa mantendo herança: normalize via `{abstract} MessageForwarder` + `AddressPreservingForwarder` e `AnonymousForwarder` (Fig. 8.7).

```text
Path A (Composition — Combinable Features):
  MessageForwarder --> MailingList { +getFromAddress(Message), +buildRecipientList(List) }

Path B (Normalized Hierarchy — LSP-Safe Single Axis):
  {abstract} MessageForwarder { #getFromAddress(Message) {abstract} }
      ^--- AddressPreservingForwarder
      ^--- AnonymousForwarder
```

- **Resultado:** Regras de anonimato e off-list se combinam livremente dentro de `MailingList` com nomenclatura clara de domínio e zero violações de LSP.

### Como Aplicar
1. Escreva um teste que falha para a nova variação usando uma subclasse temporária sobrescrevendo um gancho protected estreito (Programação por Diferença).
2. Quando surgir uma segunda variação independente (ou acumularem sobrescritas concretas), pare antes de criar subclasses combinatórias.
3. Refatore sob cobertura de testes para um objeto colaborador — movendo o comportamento junto da configuração — e use Rename Class assim que o verdadeiro papel de domínio emergir.
4. Se mantiver herança, converta para uma Hierarquia Normalizada onde a superclasse declara o gancho como abstrato e as subclasses fornecem as implementações concretas.
- **Onde usar:** Adicionar variações comportamentais a uma classe OO legada já testada sem desestabilizar chamadores existentes.
- **Quando NÃO usar:** Não empilhe subclasses para recursos ortogonais nem sobrescreva métodos concretos da superclasse violando expectativas LSP dos clientes.
- **Verificação:** Recursos ortogonais combinam-se via delegação, ou qualquer hierarquia restante está normalizada (zero sobrescritas de método concreto sobre concreto).

### Trade-Offs e Erros Comuns
- **Composição (`MailingList`) vs. Hierarquia Normalizada (`{abstract} MessageForwarder`)?** Composição lida sem esforço com múltiplas variações ortogonais (anônimo + off-list) sem multiplicar subclasses; Hierarquia Normalizada é mais simples quando variações são estritamente mutuamente exclusivas em um único eixo.
- [Erro comum] Deixar subclasses temporárias de Programação por Diferença se acumularem em múltiplos eixos independentes até explodirem combinações (`AnonymousOffListForwarder`).
- [Erro comum] Manter nomes passivos como `*Configuration` ou `*Properties` após mover comportamento de domínio para a classe, escondendo um conceito central como `MailingList`.
- [Erro comum] Sobrescrever métodos concretos da superclasse (`Square extends Rectangle`) quebrando silenciosamente as expectativas dos clientes (violação de LSP).

### Links
- [extends] **legacy-code/big-class-responsibilities**: O Capítulo 20 expande diretamente o Princípio da Responsabilidade Única (p. 246) citado na p. 99 ao decidir se condicionais de configuração ficam em `MessageForwarder` ou em um colaborador separado.
- [relates-to] **fundamentals-of-software-architecture-2e/architecture-styles**: Tanto o insight 'Rename Class' de Feathers quanto o particionamento por domínio do FSA2 destacam que nomear abstrações por conceitos ativos de domínio transforma como times evoluem sistemas.

- **Termos de busca:** Programming by Difference MessageForwarder MailForwarder AnonymousMessageForwarder OffListMessageForwarder MailingConfiguration MailingList Rename Class most powerful refactoring Liskov Substitution Principle LSP Square Rectangle normalized hierarchy AddressPreservingForwarder AnonymousForwarder

---

## Todas as 7 Figuras Inspecionadas (Redesenhos Originais)

### Figure 8.1 (p. 96, PDF 119) — Subclasseando MessageForwarder (Programação por Diferença)
- **O que mostra:** Diagrama UML de generalização com `MessageForwarder` (`+ MessageForwarder()`, `+ processMessage(Message)`, `- forwardMessage(Message)`, `# getFromAddress(Message)`, `...`) herdada por `AnonymousMessageForwarder` (`# getFromAddress(Message)`).
- **Como ler:** Observe o único ajuste de visibilidade (`-` private para `#` protected em `getFromAddress`) permitindo que a subclasse passe `testAnonymous()` rapidamente.
- **Insight:** Programação por Diferença coloca uma nova funcionalidade sob teste verde rápido sem alterar o corpo da classe central.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-8-1.svg

```text
[MessageForwarder: +MessageForwarder(), +processMessage(), -forwardMessage(), #getFromAddress()]
          ^
          |
[AnonymousMessageForwarder: #getFromAddress(Message)]
```

### Figure 8.2 (p. 97, PDF 120) — Subclasses para Duas Diferenças Independentes (Armadilha Combinatória)
- **O que mostra:** Diagrama UML com `MessageForwarder` herdada por DUAS subclasses irmãs: `OffListMessageForwarder` (`+ processMessage(Message)`) e `AnonymousMessageForwarder` (`# getFromAddress(Message)`).
- **Como ler:** Veja os dois ramos separados: uma instância pode ser OU `OffListMessageForwarder` OU `AnonymousMessageForwarder`, nunca ambas ao mesmo tempo.
- **Insight:** Funcionalidades independentes codificadas em subclasses separadas não podem ser combinadas com limpeza — sinalizando o momento exato de refatorar para composição.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-8-2.svg

```text
             [MessageForwarder]
                     ^
        +------------+------------+
        |                         |
[OffListMessageForwarder] [AnonymousMessageForwarder]
 +processMessage(Message)  #getFromAddress(Message)
```

### Figure 8.3 (p. 100, PDF 123) — Delegando para MailingConfiguration
- **O que mostra:** Associação UML de `MessageForwarder` (ainda mantendo `# getFromAddress(Message)`) para `MailingConfiguration` (`+ getProperty(String) : String`, `+ addProperty(String name, String value)`).
- **Como ler:** Note que `MailingConfiguration` inicialmente parece apenas um wrapper fino de `Properties` — apenas o primeiro passo.
- **Insight:** Introduzir um objeto colaborador dedicado cria um ponto de pouso para onde condicionais espalhados podem migrar.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-8-3.svg

```text
[MessageForwarder (#getFromAddress)] ---> [MailingConfiguration (+getProperty, +addProperty)]
```

### Figure 8.4 (p. 100, PDF 123) — Movendo Comportamento para MailingConfiguration
- **O que mostra:** Associação UML de `MessageForwarder` (agora sem `getFromAddress`) para `MailingConfiguration` (`+ getFromAddress(Message)`), sem os métodos de baixo nível `getProperty`/`addProperty`.
- **Como ler:** Compare com a Figura 8.3: `getFromAddress` migrou para junto das propriedades que lê, eliminando getters/setters passivos.
- **Insight:** Mover o comportamento para o objeto que guarda a configuração transforma um saco passivo de propriedades em uma abstração de alto nível.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-8-4.svg

```text
[MessageForwarder] ---> [MailingConfiguration (+getFromAddress(Message))]
```

### Figure 8.5 (p. 100, PDF 123) — Movendo Mais Comportamento para MailingConfiguration
- **O que mostra:** Associação UML de `MessageForwarder` para `MailingConfiguration` agora expondo `+ getFromAddress(Message)` e `+ buildRecipientList(List recipients) : List`.
- **Como ler:** Observe que tanto a regra de remetente anônimo quanto a de destinatários off-list agora vivem juntas e limpas no colaborador.
- **Insight:** Quando várias operações ativas de domínio se concentram em uma classe de configuração, seu nome deixa de representar sua verdadeira responsabilidade.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-8-5.svg

```text
[MessageForwarder] ---> [MailingConfiguration (+getFromAddress(Message), +buildRecipientList(List) : List)]
```

### Figure 8.6 (p. 101, PDF 124) — MailingConfiguration Renomeada para MailingList
- **O que mostra:** Associação UML de `MessageForwarder` para `MailingList` (`+ getFromAddress(Message)`, `+ buildRecipientList(List recipients) : List`), renomeando a passiva `MailingConfiguration` em um conceito ativo de domínio.
- **Como ler:** Compare a caixa destacada `MailingList` com a Figura 8.5: mesma estrutura, modelo mental de domínio infinitamente mais claro.
- **Insight:** Rename Class é a refatoração mais poderosa porque mudar o nome de uma classe muda a forma como os desenvolvedores enxergam todo o design.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-8-6.svg

```text
[MessageForwarder] ---> [MailingList (+getFromAddress(Message), +buildRecipientList(List) : List)]
```

### Figure 8.7 (p. 103, PDF 126) — Hierarquia Normalizada (Alternativa Segura em LSP)
- **O que mostra:** Hierarquia UML com `{abstract} MessageForwarder` declarando `# getFromAddress(Message) {abstract}`, herdada por duas subclasses concretas irmãs: `AddressPreservingForwarder` (`# getFromAddress(Message)`) e `AnonymousForwarder` (`# getFromAddress(Message)`).
- **Como ler:** Verifique que `MessageForwarder` NÃO fornece corpo concreto para `getFromAddress` — nenhuma subclasse sobrescreve um método concreto da superclasse.
- **Insight:** Em uma Hierarquia Normalizada, cada método possui no máximo uma implementação concreta ao longo de qualquer caminho da raiz à folha, eliminando surpresas ocultas e armadilhas de LSP.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-8-7.svg

```text
        [{abstract} MessageForwarder: #getFromAddress(Message) {abstract}]
                                      ^
                  +-------------------+-------------------+
                  |                                       |
    [AddressPreservingForwarder]                 [AnonymousForwarder]
      #getFromAddress(Message)                     #getFromAddress(Message)
```
