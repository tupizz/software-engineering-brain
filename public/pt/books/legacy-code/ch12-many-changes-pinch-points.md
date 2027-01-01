# WELC Capítulo 12: Preciso Fazer Muitas Mudanças em Uma Área. Tenho Que Quebrar Dependências em Todas as Classes Envolvidas?

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 173–184 (PDF 196–207)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch12-many-changes-pinch-points
- **Verificação:** 10/10 (2027-01-01) · Ledger 10/10 extracted

> **Resumo direto:** Quando uma funcionalidade espalha edições por três ou quatro classes legadas fortemente acopladas, quebrar dependências em cada classe separadamente pode consumir horas antes de começar. Rastreando esboços de efeito a partir dos pontos de mudança, você encontra Pontos de Interceptação — e idealmente Pontos de Estrangulamento (Pinch Points), afunilamentos onde testes em um ou dois métodos detectam mudanças em vários métodos e classes acima. Pinch points revelam fronteiras naturais de encapsulamento (até classes ocultas como Tokenizer dentro de Parser), mas são andaimes temporários: como traçar uma linha na floresta para tomar posse do terreno, aposente testes volumosos de pinch point à medida que testes unitários finos crescem abaixo deles.

## §12.1 · Testando 'Um Nível Acima', Pontos de Interceptação (Próximos vs. Distantes) e Pinch Points (Único vs. Dois Métodos em Faturamento e Estoque, Figuras 12.1–12.7) (pp. 173–182)

> **Ideia simples:** Para uma mudança espalhada em várias classes legadas, testar 'um nível acima' dá cobertura de refatoração para todo o grupo — como primeiro passo rumo a testes unitários, nunca substituto definitivo. Um Ponto de Interceptação é qualquer ponto acessível onde você detecta efeitos de uma mudança; para edição em uma só classe (`Invoice.getValue` -> `ShippingPricer`), escolha um ponto próximo para maior segurança e setup simples. Para edições multiclasse (`BillingStatement`, `Invoice`, `Item`, `InventoryControl`), procure um Pinch Point — um afunilamento no esboço de efeito determinado pelos seus pontos de mudança onde testes em 1–2 métodos protegem várias edições acima.

**Testando 'Um Nível Acima' e o Alerta Sobre Testes de Nível Mais Alto (pp. 173–174):** Quando uma mudança espalhada toca 3–4 classes interligadas, quebrar dependências em cada uma separadamente é exaustivo. Testar 'um nível acima' — um método público cobrindo vários privados, ou um objeto cobrindo colaboradores — trava o comportamento para que a estrutura abaixo possa mudar radicalmente. **Alerta crítico (p. 174):** Testes de nível mais alto são úteis para refatorar, **mas NÃO devem substituir testes unitários — eles devem ser um PRIMEIRO PASSO rumo a testes unitários** (e ao contrário do mito, testes finos evoluem facilmente em pequenos incrementos).

**Pontos de Interceptação e Por Que Proximidade Importa (`Invoice` -> `ShippingPricer`, Figuras 12.1–12.3, pp. 174–178):** Um **ponto de interceptação** é qualquer ponto acessível onde você detecta os efeitos de uma mudança. Em `Invoice.getValue()` em Java (extraindo cálculo de frete de NY/FL para `ShippingPricer` criado no construtor), o rastreamento forma a cadeia `constructor --creates--> shippingPricer -> getValue -> BillingStatement.makeStatement` (Figs. 12.1–12.3). `shippingPricer` é privado e estreito demais (não pega erros em `getValue`), enquanto `getValue()` supera `BillingStatement.makeStatement()`. **Dois motivos para preferir pontos próximos aos pontos de mudança (p. 178):** (1) **Segurança** — cada salto entre mudança e interceptação adiciona um elo falível na cadeia lógica (`A afeta B que afeta C`), às vezes exigindo mutar o código de propósito para confirmar se o teste falha; (2) **Complexidade de setup** — pontos distantes obrigam a 'jogar de computador' na cabeça para garantir que o teste atinja o trecho alterado.

**Pinch Points e Dependência dos Pontos de Mudança (`BillingStatement` / `Invoice` / `Item` / `InventoryControl`, Figuras 12.4–12.7, pp. 178–182):** Quando as mudanças abrangem `Invoice` (`ShippingPricer`), `Item` (novo campo `shippingCarrier`) E `BillingStatement` (quebra por transportadora, Fig. 12.4), caracterizar em `BillingStatement.makeStatement()` (`testSimpleStatement()`) traz ganho duplo: menos quebra de dependências inicial E **'segurar um pedaço maior na morsa'**! Como os 4 caminhos acima convergem em `BillingStatement.makeStatement` (Fig. 12.5), ele forma um **Pinch Point** (definição p. 181: **'um afunilamento em um esboço de efeito, um lugar onde testes contra um par de métodos conseguem detectar mudanças em muitos métodos'**). Crucialmente, **pinch points dependem dos PONTOS DE MUDANÇA, não apenas de quem chama**: mesmo com `InventoryControl.run()` chamando `Item.needsReorder()` (Fig. 12.6), adicionar `shippingCarrier` não toca `needsReorder()`, mantendo `makeStatement` como pinch point único! Quando adicionamos `Item.getSupplier`/`Item.setSupplier` usados por `BillingStatement` E `InventoryControl` (Fig. 12.7), surge um **pinch point de dois métodos** (`makeStatement` + `run`) — ainda muito mais estreito do que testar todos os **8 métodos e variáveis**! Se o esboço virar uma árvore emaranhada sem pinch point (p. 181), reduza para 1–2 mudanças por vez ou teste cada mudança de perto. Verifique também **uso comum (p. 182)**: se dois chamadores usam `needsReorder` da mesma forma com valores comparáveis, valide com um colega: *'Se eu quebrar este método, conseguirei perceber neste ponto?'*

### Princípio: Prefira Pontos de Interceptação Próximos para Edições em Uma Classe; Use Pinch Points para Clusters Multiclasse como Primeiro Passo Rumo a Testes Unitários
- **Regra:** Trace efeitos a partir dos seus pontos exatos de mudança: teste no método público mais próximo ao editar uma classe, ou ancore testes de caracterização em um Pinch Point de 1–2 métodos ao alterar um cluster acoplado.
- **Por que vale:** Proximidade maximiza certeza lógica e simplicidade de setup, enquanto Pinch Points reduzem o custo inicial de quebra de dependências e prendem todo o cluster firme na morsa durante a refatoração.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Explica testar 'um nível acima' e enfatiza que testes de nível mais alto são o primeiro passo rumo a testes unitários, nunca substitutos (pp. 173–174).
- Percorre `Invoice.getValue()` -> `ShippingPricer` -> `BillingStatement.makeStatement()` (Figs. 12.1–12.3) e dá os 2 motivos para ficar perto dos pontos de mudança (segurança e setup) (pp. 174–178).
- Define Pinch Point (p. 181) e percorre as Figuras 12.4–12.7 (`BillingStatement`, `Invoice`, `Item`, `InventoryControl` — mostrando dependência dos pontos de mudança e pinch point de 2 métodos cobrindo 8 elementos), além do fallback para árvores emaranhadas e checagem de uso comum (pp. 178–182).

**Inferência:**
- Injetar deliberadamente uma falha temporária de 1 linha no ponto de mudança para confirmar que um teste distante fica vermelho funciona como teste de mutação informal eliminando falsa segurança.

*O código reproduz exatamente o teste inicial de caracterização `testSimpleStatement()` da p. 179 de Feathers sobre `BillingStatement`, `Invoice` e `Item`.*

### Exemplo Prático (Criado): Ancorando um Pinch Point do Cluster de Faturamento em `BillingStatement.makeStatement()` (Figuras 12.4–12.7, pp. 178–181)
- **Cenário:** Mudanças abrangem `Invoice` (`ShippingPricer`), `Item` (`shippingCarrier`, `getSupplier`/`setSupplier`) e `BillingStatement` (quebra por transportadora), com `InventoryControl.run()` também consumindo `Item`.
- **Implementação:** Esboce os efeitos dos 8 pontos de mudança: eles afunilam em apenas DOIS métodos de pinch point (`BillingStatement.makeStatement()` e `InventoryControl.run()`). Comece com um teste de caracterização falhando em `makeStatement()` para capturar a saída real e expanda os casos cobrindo os pontos de costura.

```text
void testSimpleStatement() {
    Invoice invoice = new Invoice();
    invoice.addItem(new Item(0, new Money(10)));
    BillingStatement statement = new BillingStatement();
    statement.addInvoice(invoice);
    assertEquals("", statement.makeStatement()); // Discover actual output first, then pin it!
}
```

- **Resultado:** Prende `BillingStatement`, `Invoice` e `Item` em uma única morsa de caracterização permitindo refatoração interna segura sem quebrar dependências em cada classe de imediato.

### Como Aplicar
1. Liste todos os pontos de mudança planejados no cluster e esboce seus efeitos para frente.
2. Se editar apenas uma classe, escolha o ponto de interceptação público mais próximo (ex.: `Invoice.getValue()`).
3. Se editar várias classes acopladas, localize um Pinch Point de 1–2 métodos onde os caminhos afunilam (se não houver, reduza para 1–2 mudanças por vez).
4. Escreva testes de caracterização no pinch point (validando com uma falha temporária se houver dúvida de cobertura).
- **Onde usar:** Edições espalhadas por 3–4 classes colaboradoras sem testes onde isolar cada classe de imediato seria lento demais.
- **Quando NÃO usar:** Não se afaste para um ponto de interceptação distante quando uma única classe já é fácil de instanciar e testar diretamente.
- **Verificação:** Todo ponto de mudança planejado possui caminho rastreado até o pinch point de 1–2 métodos escolhido, e alterar um ponto de mudança quebra um teste.

### Trade-Offs e Erros Comuns
- **Ponto de interceptação próximo em uma classe vs. pinch point de nível mais alto no cluster?** Pontos próximos têm setup mais simples e maior certeza lógica; pinch points poupam horas de quebra inicial de dependências em 3–4 classes e dão ampla cobertura para refatoração estrutural.
- [Erro comum] Assumir que uma classe com vários clientes como `Item` não tem pinch point único sem checar se a mudança realmente afeta o outro cliente (`InventoryControl.needsReorder`).
- [Erro comum] Tentar achar um único pinch point para 15 mudanças desconexas de uma vez, gerando uma árvore emaranhada em vez de reduzir para 1–2 mudanças.

### Links
- [extends] **legacy-code/reasoning-about-effects**: Aplica os Esboços de Efeito do Capítulo 11 entre múltiplas classes colaboradoras para localizar Pontos de Interceptação e Pinch Points.

- **Termos de busca:** one level back cover for refactoring Interception Points Pinch Point Invoice getValue ShippingPricer BillingStatement makeStatement Item shippingCarrier InventoryControl run needsReorder getSupplier setSupplier close vs distant play computer common usage

---

## §12.2 · Pinch Points como Fronteiras de Encapsulamento, Encontrando Classes Ocultas (Quadro `Parser` -> `Tokenizer`) e Armadilhas de Pinch Points (Metáfora da Linha na Floresta) (pp. 182–184)

> **Ideia simples:** Um pinch point é mais que um atalho de teste — é uma fronteira natural de encapsulamento. Esboçar efeitos dentro de uma classe grande (`Parser`) ignorando nomes de bolhas revela grupos ocultos (`getToken` + `hasMoreTokens` escondendo `stringToParse` + `currentPosition` -> extrair `Tokenizer`), gerando discussões valiosas de nomenclatura no time. Porém há uma armadilha clássica: deixar testes de pinch point virarem mini-testes de integração lentos e permanentes. Trate-os como caminhar na floresta e riscar uma linha no chão ('eu sou dono desta área') — depois de refatorar e criar testes unitários enxutos por classe, remova os testes pesados de pinch point.

**Pinch Points como Fronteiras Naturais de Encapsulamento (p. 182):** Encontrar um pinch point revela um funil estreito para os efeitos de um subsistema grande: chamadores de `BillingStatement.makeStatement()` não precisam conhecer detalhes de `Invoice`/`Item`, e se o extrato sai errado o defeito está contido ali dentro — a própria essência do encapsulamento. Procurar pinch points costuma revelar como realocar responsabilidades para melhorar o design.

**Quadro — Usando Esboços de Efeito para Encontrar Classes Ocultas (`Parser` -> `Tokenizer`, p. 183):** Em `Parser` em Java (`Node root`, `int currentPosition`, `String stringToParse`, `parseExpression(String)`, `private getToken()`, `private hasMoreTokens()`), um esboço de efeito mostra que `parseExpression` depende de `getToken` e `hasMoreTokens`, **nunca diretamente de `stringToParse` ou `currentPosition`**, enquanto esses dois métodos escondem os dois campos! Mesmo com largura de dois métodos, forma-se uma **fronteira natural de encapsulamento** — extraí-los cria `Tokenizer` e simplifica `Parser`. Feathers sugere um **exercício em equipe (p. 183)**: esboce efeitos de uma classe grande, **esqueça os nomes das bolhas**, identifique fronteiras topológicas de encapsulamento e discuta nomes de novas classes *com os colegas* — essas conversas alinham a visão coletiva do sistema.

**Armadilhas de Pinch Point e a Metáfora da Linha na Floresta (p. 184):** Criar um oásis testado em um pinch point esconde uma armadilha perigosa: **deixar testes unitários crescerem até virar mini-testes de integração pesados e lentos** instanciando vários colaboradores reais! Em **código novo**, teste classes de forma independente (um objeto por vez com fakes) e quebre a classe se o teste ficar grande. Em **código legado**, o jogo se inverte temporariamente: testes de pinch point são **como caminhar alguns passos floresta adentro e riscar uma linha no chão dizendo 'Eu sou dono de toda esta área.'** Com o terreno conquistado, refatore e crie testes unitários estreitos para cada classe tocada; **com o tempo, delete os testes do pinch point** e deixe os testes unitários rápidos de cada classe sustentarem o trabalho.

### Princípio: Use Pinch Points para Descobrir Fronteiras de Encapsulamento e Conquistar Terreno — Depois Substitua-os por Testes Unitários Rápidos por Classe
- **Regra:** Leia afunilamentos nos esboços de efeito como candidatas a novas classes (`Parser` -> `Tokenizer`) e trate testes de cluster em pinch points como andaimes temporários para remover assim que testes unitários por classe cobrirem a área refatorada.
- **Por que vale:** Aposentar testes temporários de cluster evita inchaço da suíte e mantém feedback sub-segundo preservando as melhorias de design reveladas pela topologia de efeitos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Identifica um pinch point como fronteira natural de encapsulamento (p. 182).
- Apresenta o quadro 'Using Effect Sketches to Find Hidden Classes' (`Parser` -> `Tokenizer`) e o exercício em equipe de ignorar nomes das bolhas para nomear novas classes (p. 183).
- Alerta contra testes unitários virando mini-testes de integração e introduz a metáfora de 'caminhar alguns passos na floresta e traçar uma linha', recomendando deletar testes de pinch point conforme testes por classe os substituem (p. 184).

**Inferência:**
- Marcar suítes de caracterização de pinch point explicitamente como andaimes temporários ajuda o time a podá-las assim que as suítes unitárias por classe amadurecerem.

*O esquema reproduz exatamente a descoberta da classe oculta `Tokenizer` em `Parser` da p. 183 de Feathers.*

### Exemplo Prático (Criado): Descobrindo `Tokenizer` Oculto Dentro de `Parser` pela Topologia de Efeitos (p. 183)
- **Cenário:** `Parser` mistura parsing de AST (`root`, `parseExpression`) com varredura de string/cursor (`currentPosition`, `stringToParse`, `getToken`, `hasMoreTokens`).
- **Implementação:** Desenhe o esboço de efeito: `stringToParse` e `currentPosition` alimentam APENAS `getToken()` e `hasMoreTokens()`, que alimentam `parseExpression()`. Esse gargalo de 2 métodos é uma fronteira natural de encapsulamento -> extraia `Tokenizer`.

```text
(stringToParse) ----+---> (getToken) --------+
                    X                         +---> (parseExpression) ---> (root)
(currentPosition) --+---> (hasMoreTokens) ---+
       [========= Extract as Tokenizer =========]
```

- **Resultado:** Divide `Parser` em duas classes coesas e testáveis isoladamente (`Parser` e `Tokenizer`), alinhando o vocabulário do time.

### Como Aplicar
1. Esboce efeitos dentro de uma classe inchada e ignore os nomes para enxergar grupos internos atrás de funis estreitos de métodos.
2. Nomeie cada grupo descoberto com o time e extraia-o como classe coesa sob cobertura dos testes do pinch point.
3. Escreva testes unitários focados por classe (usando fakes) para cada classe recém-extraída ou refatorada.
4. Remova gradualmente os testes redundantes e lentos de pinch point assim que os testes por classe protegerem bem o território.
- **Onde usar:** Classes grandes com múltiplas responsabilidades sob cobertura de pinch point e times evitando suítes lentas de mini-integração.
- **Quando NÃO usar:** Não apague testes de pinch point prematuramente antes de os testes unitários por classe cobrirem cada classe extraída e seus contratos.
- **Verificação:** Classes ocultas descobertas foram extraídas com limpeza, e testes pesados de cluster deram lugar a testes unitários rápidos por objeto.

### Trade-Offs e Erros Comuns
- **Manter testes de pinch point para sempre vs. aposentá-los conforme testes por classe amadurecem?** Mantê-los para sempre incha setup e tempo de execução (armadilha de mini-integração); aposentá-los depois que testes unitários por classe os substituem mantém feedback rápido sem perder segurança.
- [Erro comum] Transformar testes de caracterização em pinch points no seu estilo permanente de testes unitários para código novo.
- [Erro comum] Extrair classes ocultas isoladamente sem discutir os nomes com o time para construir entendimento compartilhado do sistema.

### Links
- [extends] **legacy-code/big-class-responsibilities**: O Capítulo 20 estende o exercício de descoberta `Parser` -> `Tokenizer` para Feature Sketches completos em classes de mais de 1.000 linhas.

- **Termos de busca:** Judging Design Pinch Points natural encapsulation boundary Using Effect Sketches to Find Hidden Classes Parser Tokenizer parseExpression getToken hasMoreTokens stringToParse currentPosition Pinch Point Traps mini-integration tests forest line metaphor delete pinch point tests

---

## Todas as 7 Figuras Inspecionadas (Redesenhos Originais)

### Figure 12.1 (p. 176, PDF 199) — getValue Afeta BillingStatement.makeStatement
- **O que mostra:** Esboço de efeito de duas bolhas conectando `getValue` -> `BillingStatement.makeStatement`.
- **Como ler:** Como nenhum outro método dentro de `Invoice` chama `getValue`, seu efeito externo imediato chega a `BillingStatement.makeStatement`.
- **Insight:** A análise de interceptação começa seguindo os chamadores imediatos de cada método editado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-12-1.svg

```text
(getValue) ---> (BillingStatement.makeStatement)
```

### Figure 12.2 (p. 176, PDF 199) — Efeitos sobre getValue
- **O que mostra:** Cadeia de três bolhas: `constructor` --`creates`--> `shippingPricer` -> `getValue`.
- **Como ler:** Leia da esquerda para a direita: modificar o construtor de `Invoice` cria `shippingPricer`, usado unicamente por `getValue`.
- **Insight:** Campos privados criados em construtores (`shippingPricer`) canalizam seus efeitos para os métodos públicos que os leem.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-12-2.svg

```text
(constructor) --creates--> (shippingPricer) ---> (getValue)
```

### Figure 12.3 (p. 177, PDF 200) — Uma Cadeia de Efeitos (Ponto de Mudança -> Ponto de Interceptação)
- **O que mostra:** Cadeia combinada de quatro bolhas: `constructor` --`creates`--> `shippingPricer` -> `getValue` -> `BillingStatement.makeStatement`.
- **Como ler:** Compare as duas bolhas públicas (`getValue` vs. `BillingStatement.makeStatement`): `getValue` fica mais próximo das mudanças em `Invoice`, sendo mais seguro e simples de montar.
- **Insight:** Quando todas as mudanças ficam em uma classe, escolha o ponto de interceptação público mais próximo em vez de subir desnecessariamente.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-12-3.svg

```text
(constructor) --creates--> (shippingPricer) ---> (getValue) ---> (BillingStatement.makeStatement)
```

### Figure 12.4 (p. 178, PDF 201) — Sistema de Faturamento Expandido
- **O que mostra:** Diagrama de classes UML mostrando `BillingStatement (+ makeStatement() : string)` agregando `*` `Invoice (+ addItem(item))`, que agrega `*` `Item (+ Item(id : int, price : Money))`.
- **Como ler:** Siga a hierarquia de composição entre as três classes que precisam mudar juntas para o relatório por transportadora.
- **Insight:** Quando edições cruzam uma cadeia pai-filho-neto, testar na classe de topo prende todo o grupo em uma única morsa.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-12-4.svg

```text
[BillingStatement (+makeStatement())] ---*---> [Invoice (+addItem())] ---*---> [Item (+Item(id, price))]
```

### Figure 12.5 (p. 179, PDF 202) — Esboço de Efeito do Sistema de Faturamento (Pinch Point Único)
- **O que mostra:** Esboço de efeito onde `Invoice.constructor` --`creates`--> `Invoice.shippingPricer` -> `Invoice.getValue` E `Item.shippingCarrier` convergem TODOS em `BillingStatement.makeStatement` (com duas setas tracejadas saindo de `makeStatement` para chamadores).
- **Como ler:** Observe o gargalo de ampulheta em `BillingStatement.makeStatement`: quatro bolhas de mudança acima afunilam em UM único método antes de se abrirem nos chamadores tracejados.
- **Insight:** Um único pinch point cobre todo um cluster multiclasse com o mínimo de quebra inicial de dependências.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-12-5.svg

```text
(Invoice.constructor) -creates-> (Invoice.shippingPricer) -> (Invoice.getValue) --+
                                                                                  +--> [BillingStatement.makeStatement] - - > (callers)
                                                    (Item.shippingCarrier) -------+
```

### Figure 12.6 (p. 180, PDF 203) — Sistema de Faturamento com InventoryControl
- **O que mostra:** UML expandido da Figura 12.4 adicionando `+ needsReorder() : boolean` em `Item` e o novo cliente `InventoryControl (+ run())` associado a `*` `Item`.
- **Como ler:** Note que `Item` agora tem dois clientes independentes (`Invoice` e `InventoryControl`), mas adicionar `shippingCarrier` não afeta `needsReorder()`.
- **Insight:** Pinch points são determinados pelos seus pontos reais de mudança — clientes não afetados de uma classe modificada NÃO quebram o pinch point.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-12-6.svg

```text
[BillingStatement] --*--> [Invoice] --*--> [Item (+Item, +needsReorder)]
                                                     ^
                                                     *
                                           [InventoryControl (+run())]
```

### Figure 12.7 (p. 181, PDF 204) — Cenário Completo de Faturamento (Pinch Point de Dois Métodos)
- **O que mostra:** Esboço completo de 8 bolhas: `Invoice.constructor` --`creates`--> `Invoice.shippingPricer` -> `Invoice.getValue` -> `BillingStatement.makeStatement`; `Item.shippingCarrier` -> `BillingStatement.makeStatement`; `Item.getSupplier` -> `Item.setSupplier` -> AMBOS `BillingStatement.makeStatement` E `InventoryControl.run`, cada método pinch point emitindo duas setas tracejadas para chamadores.
- **Como ler:** Conte os pontos de mudança acima (8 métodos/variáveis tocados) contra os dois funis destacados em verde/violeta (`BillingStatement.makeStatement` + `InventoryControl.run`).
- **Insight:** Um pinch point não precisa ser um único método: testar um par de métodos afuniladores (`makeStatement` + `run`) ainda oferece enorme alavancagem sobre 8 pontos de mudança acima.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-12-7.svg

```text
(Invoice.constructor) -creates-> (shippingPricer) -> (getValue) ----+
                                          (Item.shippingCarrier) ---+--> [BillingStatement.makeStatement] - - >
(Item.getSupplier) -> (Item.setSupplier) ---------------------------+                                    
                             \-----------------------------------------> [InventoryControl.run] - - >
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] Stryker Mutator v10.3.0 (Dez 2026, ao lado do PITest para JVM): Teste de Mutação Incremental Mede Se a Rede de Segurança Realmente Pega Bugs (2026-12-27)
- **Fonte primária:** https://github.com/stryker-mutator/stryker-js/releases/tag/v10.3.0 (Stryker Mutator Team & Henry Coles (PITest) · Stryker Mutator Official GitHub Release v10.3.0)
- **O que mudou:** Motores modernos de teste de mutação incremental — Stryker v10.3.0 (JS/TS, C#, Scala) e PITest (Java/Kotlin) — injetam pequenas falhas de AST/bytecode estritamente nos trechos alterados e reportam mutantes sobreviventes em segundos, provando se os testes de caracterização ou pinch points realmente protegem o comportamento em vez de gerar cobertura cosmética.
- **Relação com o Cap. 5:** Atualiza os Capítulos 12 e 13: fornece verificação automatizada objetiva para a pergunta do Cap. 13 ('Como sei se meus testes de caracterização cobrem o suficiente antes de alterar?') e flagra suítes de pinch points que executam linhas sem validar efeitos.
- **Ação prática:** Rode teste de mutação incremental estritamente no hotspot legado que você vai refatorar — cada mutante sobrevivente na área de mudança revela um teste de caracterização faltante antes da edição.
