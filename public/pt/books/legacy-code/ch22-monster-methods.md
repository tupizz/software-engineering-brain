# WELC Capítulo 22: Preciso Mudar um Método Monstro e Não Consigo Escrever Testes para Ele

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 289–308 (PDF 312–331)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch22-monster-methods
- **Cobertura do Ledger:** 8 extracted, 0 merged, 0 skipped (8/8 accounted; pending Step 4 blind exam)

> **Resumo direto:** Métodos monstro — com centenas ou milhares de linhas — paralisam times por serem grandes demais para testar diretamente. Reconheça suas duas variedades misturadas ('como ornitorrincos'): **Bulleted Methods** (blocos sequenciais rasos ligados por variáveis temporárias, Fig. 22.1) e **Snarled Methods** (aninhamento profundo que dá vertigem, Figs. 22.2–22.3). Com ferramenta automatizada de `Extract Method`, use a ferramenta **exclusivamente** (sem reordenar nem editar à mão) para separar lógica e abrir costuras (`CommoditySelectionPanel` -> `CommodityFilter`, Fig. 22.4). Sem ferramenta, proteja-se dos 3 erros manuais com **Introduce Sensing Variable**, **Extract What You Know** (priorizando **Coupling Count** baixo/0), **Gleaning Dependencies** e **Break Out Method Object** — guiados por 5 estratégias práticas.

## §22.1 · Variedades de Métodos Monstro (Bulleted vs. Snarled, Figs. 22.1–22.3) e Refatoração Automatizada Só-Ferramenta (`CommoditySelectionPanel` -> `CommodityFilter`, Fig. 22.4) (pp. 289–297)

> **Ideia simples:** Métodos monstro reais misturam dois arquétipos como ornitorrincos: **Bulleted Methods** (blocos sequenciais rasos ligados por temporárias ocultas, Fig. 22.1) e **Snarled Methods** (condicionais profundamente aninhadas que causam vertigem ao alinhar blocos, Figs. 22.2–22.3). Quando há ferramenta segura de `Extract Method`, refatore 'com uma mão nas costas' — use APENAS a ferramenta (zero reordenação manual, quebra de expressões ou renomeação manual) com dois objetivos: separar lógica de dependências ruins e abrir costuras de teste (`CommoditySelectionPanel` -> `CommodityFilter`, Fig. 22.4).

**Métodos Monstro e Variedades ('Como Ornitorrincos', Figuras 22.1–22.3, pp. 289–294):** Mesmo quando `Sprout Method`/`Sprout Class` contornam um método monstro (centenas ou milhares de linhas — Feathers conta de um amigo mostrando um método de 1.000+ linhas no hotel), eles travam o time. Duas variedades que se misturam:
1. **Bulleted Methods (`Reservation::extend`, Fig. 22.1, pp. 290–291):** Quase sem indentação, como uma lista em tópicos (`switch`, `if`, `Customer`, `if/else`). Menos intimidador, mas as linhas em branco enganam porque **variáveis temporárias declaradas em um bloco (ex.: `identCookie`) são usadas nos seguintes**, impedindo recorte ingênuo.
2. **Snarled Methods (`Reservation::Reservation`, Figs. 22.2–22.3, pp. 292–293):** Dominados por uma grande seção indentada — de um **Snarl Simples** (`if (!RIXInterface::available()) { switch(...) }`, Fig. 22.2) a um **Snarl Profundo** (10 níveis aninhados: `while -> switch -> if -> if (l == GIG && customerID == 45 // Special #1222) -> while -> if -> for -> if -> if -> if`, Fig. 22.3). Teste definitivo: **'Tente alinhar os blocos em um método longo. Se começar a sentir vertigem, você encontrou um método snarled.'**

**Enfrentando Monstros com Ferramenta Automatizada (pp. 294–297):** Com uma ferramenta segura de `Extract Method`, você não precisa de testes antes — **DESDE QUE use a ferramenta exclusivamente** (quadro p. 294). Evite TODA edição manual — nada de reordenar instruções (nenhuma ferramenta valida reordenação segura!), quebrar expressões ou renomear à mão ('refatorar com uma mão nas costas'). Dois objetivos (p. 294): **(1) separar lógica de dependências ruins; (2) abrir costuras para colocar testes.**

**Exemplo Prático — `CommoditySelectionPanel` -> `CommodityFilter` (Figura 22.4, pp. 295–296):** Usando APENAS `Extract Method` automatizado em `CommoditySelectionPanel.update()`, extraia `commoditiesAreReadyForUpdate()`, `clearDisplay()`, `updateCommodities()`, `singleBrokerCommodity(Commodity)` e `displayCommodity(CommodityView)`. Mesmo com nomes iniciais meio 'bregas', `update()` vira um esqueleto legível e `displayCommodity`/`clearDisplay` viram costuras para `Subclass and Override Method (401)`. Com testes no lugar, mova a lógica para **`CommodityFilter`** deixando apenas o display no painel (`CommoditySelectionPanel`, **Fig. 22.4**).

### Princípio: Ao Refatorar Monstros Sem Testes com Ferramenta Automatizada, Use a Ferramenta Exclusivamente para Abrir Costuras Primeiro
- **Regra:** Diagnostique perfil bulleted vs. snarled e execute passadas puramente automatizadas de `Extract Method` — zero reordenação manual ou edição de expressões — para isolar dependências de UI/IO (`clearDisplay`, `displayCommodity`) antes de testar e mover lógica (`CommodityFilter`).
- **Por que vale:** Misturar edições manuais com extrações automatizadas destrói a fronteira de segurança entre transformações verificadas pela ferramenta e mudanças humanas não verificadas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Define Bulleted Methods (`Reservation::extend`, Fig. 22.1) vs. Simple/Very Snarled Methods (`Reservation::Reservation`, Figs. 22.2–22.3, teste da 'vertigem') e nota que métodos reais misturam ambos como ornitorrincos (pp. 290–293).
- Prescreve uso exclusivo de ferramentas automatizadas sem testes ('uma mão nas costas', sem reordenar instruções) e percorre `CommoditySelectionPanel` -> `CommodityFilter` (Fig. 22.4) (pp. 294–297).

**Inferência:**
- Como IDEs modernas verificam invariantes de fluxo de dados no `Extract Method` mas NÃO na reordenação manual de linhas, manter um 'commit só-ferramenta' antes de qualquer edição manual isola o risco.

*O código reproduz exatamente a extração automatizada de `CommoditySelectionPanel.update()` das pp. 295–296 de Feathers.*

### Exemplo Prático (Criado): Esqueletização Só-Ferramenta de `CommoditySelectionPanel.update()` Criando Costuras de Display (pp. 295–296)
- **Cenário:** `CommoditySelectionPanel.update()` mistura lógica de filtro (`isTwilight()`, `!match(broker)`) com chamadas de UI `listbox.clear()`/`listbox.add()`.
- **Implementação:** Aplique APENAS `Extract Method` automatizado para criar `commoditiesAreReadyForUpdate()`, `clearDisplay()`, `updateCommodities()`, `singleBrokerCommodity()` e `displayCommodity()` — abrindo costuras de teste antes de extrair `CommodityFilter`.

```text
public void update() {
    if (commoditiesAreReadyForUpdate()) {
        clearDisplay();       // Seam 1: override in TestingPanel
        updateCommodities();  // Moves later to CommodityFilter
    }
}
private void clearDisplay() { listbox.clear(); }
private void displayCommodity(CommodityView view) { listbox.add(view); }
```

- **Resultado:** Introduz costuras de teste com segurança sem testes prévios, destravando a extração de `CommodityFilter` (Fig. 22.4).

### Como Aplicar
1. Inspecione o perfil de indentação do monstro para identificar trechos bulleted vs. aninhamentos snarled.
2. Faça uma passada estritamente só-ferramenta de `Extract Method` (sem reordenar linhas, editar expressões ou renomear à mão) visando chamadas de I/O/UI e guardas lógicas.
3. Use os métodos extraídos como costuras de `Subclass and Override Method` para escrever testes e então extrair a classe de lógica (`CommodityFilter`).
- **Onde usar:** Bases Java/C#/TypeScript com suporte confiável de `Extract Method` na IDE e métodos de UI/serviço de 200+ linhas.
- **Quando NÃO usar:** Não confie em ferramenta de refatoração frágil ou cega a macros C++ — sem ferramenta confiável, use as técnicas manuais da Seção 22.2.
- **Verificação:** Nenhuma linha foi reordenada manualmente na passada só-ferramenta e as dependências de UI/IO ficaram isoladas em métodos sobrescrevíveis.

### Trade-Offs e Erros Comuns
- **Passada só-ferramenta com nomes iniciais 'bregas' vs. limpeza manual durante a extração?** Nomes temporários (`commoditiesAreReadyForUpdate`) são triviais de renomear depois que há testes, enquanto uma única reordenação manual sem testes pode introduzir regressão silenciosa.
- [Erro comum] Reordenar instruções manualmente 'só para agrupar linhas' antes de rodar `Extract Method` automatizado sem testes.
- [Erro comum] Desistir de métodos monstro porque os métodos extraídos parecem deslocados na classe hospedeira antes de movê-los depois.

### Links
- [extends] **legacy-code/big-class-responsibilities**: Métodos extraídos de um monstro que não combinam com a classe apontam diretamente para os fluxos de extração de classe do Capítulo 20 (p. 297).

- **Termos de busca:** Monster Method Bulleted Method Snarled Method platypuses Reservation::extend Reservation::Reservation Special 1222 vertigo Automated Refactoring Support tool exclusively one hand behind your back CommoditySelectionPanel CommodityFilter Figure 22.1 22.2 22.3 22.4

---

## §22.2 · Domando Monstros Manualmente (3 Erros de Extração, Variáveis de Sensoriamento, Extract What You Know e Coupling Count, Gleaning Dependencies, Break Out Method Object) e 5 Estratégias (pp. 297–307)

> **Ideia simples:** Sem `Extract Method` automatizado, defenda-se dos 3 erros clássicos de extração (esquecer/sombrear variável, ocultar/sobrescrever método da base, errar parâmetro/retorno/conversão de tipo) com 4 técnicas manuais: (1) **Introduce Sensing Variable** (`DOMBuilder.nodeAdded`), (2) **Extract What You Know** (2–5 linhas com **Coupling Count** baixo ou **0**), (3) **Gleaning Dependencies** (testar `entries.add` crítico e extrair `view.show` secundário) e (4) **Break Out Method Object** (abstração inventada de Ward Cunningham convertendo locais em variáveis de instância). Estrategicamente, alterne **Skeletonize Methods** (snarls) e **Find Sequences** (bulleted), **Extraia para a Classe Atual Primeiro**, **Extraia Pequenos Pedaços** e **Esteja Pronto para Refazer Extrações**.

**3 Erros Mais Comuns na Extração Manual de Métodos (p. 297):**
1. Esquecer de passar uma variável (o compilador avisa, salvo se houver variável de instância com o mesmo nome ou se você a redeclarar como local).
2. Dar ao método extraído um nome que **oculta ou sobrescreve** acidentalmente um método da classe base.
3. Errar parâmetros, retornar o valor errado ou introduzir **erros sutis de conversão de tipo** nos parâmetros/retorno.

**4 Técnicas Manuais para Métodos Monstro (pp. 298–304):**
1. **`Introduce Sensing Variable` (`DOMBuilder.processNode`, pp. 298–301):** Adicione um campo público temporário (`public boolean nodeAdded = false;`) em `DOMBuilder` para detectar quando `TF_G`/`TF_H`/`TF_GLOT` entra em `paraList`. Escreva testes positivo/negativo (`testAddNodeOnBasicChild`, `testNoAddNodeOnNonBasicChild`), extraia `isBasicChild(XDOMNNode)`, mantenha as variáveis de sensoriamento durante a sessão para desfazer facilmente e remova a flag (ou refatore os testes) ao final. Excelente para **desenrolar métodos snarled**!
2. **`Extract What You Know` e Coupling Count (pp. 301–302):** Extraia trechos minúsculos de 2–3 linhas (máx. 5) medindo o **Coupling Count = número de valores entrando + saindo** (ex.: `max(a, b)` tem contagem **3**: 2 entram, 1 sai; **variáveis de instância NÃO contam**). Conferir declarações evita erros de conversão de tipo. **Métodos com contagem 0 (comandos)** são os mais seguros de todos!
3. **`Gleaning Dependencies` (`addEntry`, p. 303):** Quando lógica crítica (`entries.add(entry)`) se mistura com comportamento secundário óbvio (`view.show`), teste solidamente o comportamento crítico e extraia o código de exibição sabendo que os testes protegem o essencial.
4. **`Break Out a Method Object` (p. 304):** Descrito por **Ward Cunningham** como exemplo máximo de **abstração inventada**: mova o método monstro para uma nova classe cujo construtor recebe os parâmetros e cujo `run()`/`execute()` contém o corpo. Diferente de variáveis de sensoriamento temporárias, os campos são de **produção**, gerando **testes permanentes** (`Break Out Method Object`, p. 330).

**5 Diretrizes Estratégicas (pp. 304–307):**
1. **`Skeletonize Methods` (pp. 304–305):** Extraia condição e corpo **separadamente** (`if (orderNeedsRecalculation(order)) { recalculateOrder(...); }`) — ideal para **métodos snarled**.
2. **`Find Sequences` (pp. 305–306):** Extraia condição e corpo **juntos** (`recalculateOrder(...);`) para expor uma sequência linear — ideal para **métodos bulleted**. Feathers destaca que os conselhos conflitam de propósito; alterne conforme o entendimento evolui!
3. **`Extract to the Current Class First` (p. 306):** Se o nome menciona o tipo do parâmetro (`recalculateOrder`), provavelmente pertence a `Order` — mas **extraia primeiro na classe atual** com o nome desajeitado (reversível e mais seguro) e mova depois.
4. **`Extract Small Pieces` (pp. 306–307):** Pedaços pequenos parecem pouco no início, mas revelam sequências ocultas sem perder detalhes críticos.
5. **`Be Prepared to Redo Extractions` (p. 307):** Desfazer e reextrair nunca é desperdício — a primeira passada gerou entendimento real do design antigo.

### Princípio: Sem Ferramentas Automatizadas, Reduza Riscos com Variáveis de Sensoriamento, Extrações Contagem-0, Gleaning Dependencies e Passadas Pequenas
- **Regra:** Verifique cada extração manual contra os 3 modos de falha; prefira trechos de contagem 0 ou baixo acoplamento (2–5 linhas), insira variáveis de sensoriamento temporárias (ou Method Object para testes permanentes), extraia na classe atual primeiro e escolha Skeletonize vs. Find Sequences conforme snarled vs. bulleted.
- **Por que vale:** Microextrações verificadas por sensoriamento e baixo acoplamento eliminam regressões de conversão de tipo e shadowing enquanto destravam fronteiras modulares.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Lista os 3 erros comuns de extração manual (p. 297) e detalha `Introduce Sensing Variable` (`DOMBuilder.processNode` / `nodeAdded` / `isBasicChild`, pp. 298–301), `Extract What You Know` (`max(a,b)` contagem 3, contagem 0 mais segura, pp. 301–302), `Gleaning Dependencies` (`addEntry`, p. 303) e `Break Out a Method Object` (Ward Cunningham, p. 304).
- Contrasta `Skeletonize Methods` vs. `Find Sequences` (`marginalRate() > 2 && order.hasLimit()`) e apresenta `Extract to the Current Class First`, `Extract Small Pieces` e `Be Prepared to Redo Extractions` (pp. 304–307).

**Inferência:**
- Variáveis temporárias de sensoriamento e nomes provisórios na classe atual compartilham a mesma filosofia: desacoplar *segurança* (separar sem regressões) de *estética* (polir nomes e mover métodos depois).

*O código reproduz a extração com variável de sensoriamento em `DOMBuilder` (pp. 298–300) e o contraste `Skeletonize` vs. `Find Sequences` (pp. 304–305).*

### Exemplo Prático (Criado): `Introduce Sensing Variable` em `DOMBuilder.processNode` + `Skeletonize` vs. `Find Sequences` (pp. 298–305)
- **Cenário:** Não há ferramenta de refatoração para extrair um predicado complexo enterrado dentro de `DOMBuilder.processNode`.
- **Implementação:** Adicione `public boolean nodeAdded = false;` temporário, valide `true` para `TF_G` e `false` para `TF_A`, extraia `isBasicChild(XDOMNNode)`, confirme testes verdes e remova a flag ao terminar a sessão.

```text
// 1. Introduce Sensing Variable (DOMBuilder, pp. 298-300):
public boolean nodeAdded = false;
// Inside loop: if (isBasicChild(node)) { paraList.add(node); nodeAdded = true; }
// Test: TF_G -> assertTrue(builder.nodeAdded);  TF_A -> assertTrue(!builder.nodeAdded);

// 2. Skeletonize (for snarls) vs Find Sequences (for bulleted):
// Skeletonize:   if (orderNeedsRecalculation(order)) { recalculateOrder(order, rateCalculator); }
// Find Sequence: recalculateOrder(order, rateCalculator); // condition + body together
```

- **Resultado:** Desenrola condicionais densas sem testes com segurança manual e revela fluxo de controle ou sequências limpas.

### Como Aplicar
1. Comece extraindo trechos minúsculos (2–5 linhas) com coupling count 0 (`Extract What You Know`) para clarificar o contorno do método.
2. Para trechos com coupling count > 0 ou condicionais enterradas, insira variáveis de sensoriamento temporárias (ou `Break Out Method Object` se locais forem estado de produção) e rode testes direcionados.
3. Extraia para a classe atual primeiro usando `Skeletonize Methods` (snarls) ou `Find Sequences` (bulleted) e refaça extrações sem receio conforme o design clareia.
- **Onde usar:** Bases C/C++ ou legadas sem suporte confiável de `Extract Method` automatizado onde métodos monstro ainda não podem ser testados ponta a ponta.
- **Quando NÃO usar:** Não deixe variáveis temporárias de sensoriamento comitadas em produção ao fim da sessão; remova-as ou converta-as em testes limpos de method object.
- **Verificação:** Toda flag temporária de sensoriamento foi removida, nenhum método da classe base foi sobrescrito por engano e as assinaturas batem exatamente com as declarações.

### Trade-Offs e Erros Comuns
- **Introduce Sensing Variable vs. Break Out Method Object?** Variáveis de sensoriamento são leves e temporárias (testes são descartados ou reescritos depois); Break Out Method Object é mais drástico no início mas promove variáveis locais reais em campos de instância com testes permanentes.
- [Erro comum] Extrair blocos gigantes de 50 linhas e alto acoplamento à mão sem testes, convidando erros silenciosos de conversão de tipo e variáveis omitidas.
- [Erro comum] Extrair diretamente para outra classe (`Order`) antes de estabilizar a fronteira na classe atual (`recalculateOrder`).

### Links
- [extends] **legacy-code/dependency-breaking-techniques**: Conecta-se diretamente à receita completa em 8 passos de `Break Out Method Object (330)` no Capítulo 25 (`GDIBrush` -> `Renderer` / `PointRenderer`).

- **Termos de busca:** Manual Refactoring Challenge 3 errors Introduce Sensing Variable DOMBuilder processNode nodeAdded isBasicChild TF_G Extract What You Know Coupling Count max 0-count Gleaning Dependencies addEntry Break Out Method Object Ward Cunningham invented abstraction Skeletonize Methods Find Sequences Extract to Current Class First Extract Small Pieces Redo Extractions

---

## Todas as 4 Figuras Inspecionadas (Redesenhos Originais)

### Figure 22.1 (p. 291, PDF 314) — Método Bulleted (Reservation::extend)
- **O que mostra:** Perfil estrutural de `Reservation::extend(int additionalDays)` mostrando 5 blocos sequenciais de baixa indentação acoplados por temporárias (`identCookie`, `upgradeQuery`).
- **Como ler:** Percorra as barras verticais coloridas: pouca indentação facilita a leitura, mas os destaques âmbar mostram temporárias cruzando blocos.
- **Insight:** Métodos bulleted parecem fáceis de fatiar nas linhas em branco, mas temporárias compartilhadas exigem checar o coupling count.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-22-1.svg

```text
[Chunk 1: checkAvailable + identCookie=-1]
[Chunk 2: switch(status) -> holdReservation]
[Chunk 3: if(identCookie!=-1) waitlist]  <-- temp var coupling!
[Chunk 4: getCustomer -> upgradeQuery]
[Chunk 5: if(!upgradeQuery) extend else waitlist+extend]
```

### Figure 22.2 (p. 292, PDF 315) — Método Snarled Simples (Reservation::Reservation)
- **O que mostra:** Diagrama estrutural de um construtor snarled simples dominado por um grande `if (!RIXInterface::available())` contendo um `switch(status)`.
- **Como ler:** Observe o único condicional externo âmbar envolvendo o `switch` azul — ainda quase tão manejável quanto um método bulleted.
- **Insight:** Um único condicional envolvente é um 'snarl leve'; o perigo real começa no aninhamento multinível profundo (Fig. 22.3).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-22-2.svg

```text
Reservation::Reservation(...)
  if (!RIXInterface::available()) {
    switch (status) { LUXURY | SUV | VAN | AVAILABLE }
  }
```

### Figure 22.3 (p. 293, PDF 316) — Método Muito Snarled — Vertigem em 10 Níveis de Aninhamento
- **O que mostra:** Diagrama em escada da profundidade de aninhamento de `Reservation::Reservation` descendo 10 níveis (`while` -> `switch` -> `if` -> `if Special #1222` -> `while` -> `if QEX PID` -> `for` -> `if` -> `if` -> `if`).
- **Como ler:** Acompanhe a escada deslocando-se para a direita de L1 a L10: mutações e chamadas enterradas tornam testes ponta a ponta brutais.
- **Insight:** Use `Extract Method` automatizado (só-ferramenta) ou `Introduce Sensing Variable` + `Skeletonize Methods` para desenrolar aninhamento profundo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-22-3.svg

```text
L1 while -> L2 switch -> L3 if -> L4 if(Special #1222) -> L5 while ->
  L6 if(QEX PID) -> L7 for(0..12) -> L8 if -> L9 if -> L10 if(Held) total+=30
```

### Figure 22.4 (p. 296, PDF 319) — Classe de Lógica Extraída de CommoditySelectionPanel
- **O que mostra:** Diagrama UML mostrando `CommodityFilter` (`+ update()`, `- commoditiesAreReadyforUpdate()`, `- updateCommodities()`, `- isSingleBrokerCommodity(Commodity)`) chamando `CommoditySelectionPanel` (`+ clearDisplay()`, `+ displayCommodity(CommodityView)`).
- **Como ler:** Siga a seta de `CommodityFilter` para `CommoditySelectionPanel`: o display permanece no painel de UI enquanto o filtro vai para uma classe testável.
- **Insight:** Extrações só-ferramenta primeiro expõem costuras de UI (`clearDisplay`, `displayCommodity`) que depois viabilizam a separação completa (`CommodityFilter`).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-22-4.svg

```text
[CommoditySelectionPanel: +clearDisplay(), +displayCommodity(view)] <--- [CommodityFilter: +update(), -commoditiesAreReadyforUpdate(), -updateCommodities(), -isSingleBrokerCommodity()]
```
