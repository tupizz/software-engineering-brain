# WELC Capítulo 13: Preciso Fazer uma Mudança, mas Não Sei Quais Testes Escrever

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 185–196 (PDF 208–219)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch13-characterization-tests
- **Verificação:** 10/10 (2027-01-01) · Ledger 4/4 extracted

> **Resumo direto:** Testes automatizados em código legado não servem primariamente para caçar todos os bugs históricos — eles preservam o comportamento real atual para impedir regressões nas novas edições. Como o que um sistema legado realmente faz importa mais do que especificações antigas, Testes de Caracterização usam um ciclo caixa-branca movido por curiosidade em 5 passos (falhar de propósito -> registrar saída real -> repetir) para transformar o comportamento vivo em documentação executável sem 'autoridade moral'. Combine heurísticas de classe (variáveis de sensoriamento, modos de falha, valores extremos, invariantes) com Testes Direcionados que exercitam explicitamente ramos movidos e conversões sutis de tipo (evitando armadilhas silenciosas de truncamento double-para-long).

## §13.1 · Testes de Caracterização (Ciclo de 5 Passos `PageGenerator`, Sem Autoridade Moral, Curiosidade Caixa-Branca), Regra de Uso de Métodos, 4 Heurísticas de Classe e Quando Você Encontra Bugs (pp. 185–190)

> **Ideia simples:** Caça manual a bugs nunca se repete com disciplina e corrói a confiança; testes automatizados vencem evitando colocar NOVOS bugs ('testes que especificam tornam-se testes que preservam'). Em vez de desenterrar documentos antigos de requisitos, escreva Testes de Caracterização documentando o que o código REALMENTE faz pelo ciclo de 5 passos de Feathers (`PageGenerator` -> `"fred"` -> `""` -> `"<node><carry>1.1 vectrai</carry></node>"`). Eles não têm 'autoridade moral' — evitam que você 'jogue de computador' na cabeça o tempo todo. Siga a Regra de Uso de Métodos, aplique as 4 heurísticas caixa-branca, ordene testes como documentação e trate bugs encontrados conforme o sistema já esteja ou não implantado.

**Por Que Preservar Comportamento Vence Caçar Bugs (pp. 185–186):** Testes manuais encontram bugs rápido uma vez, mas quase nenhum time repete esses testes a cada mudança e acaba ficando para trás sem confiança. Vencer no legado significa concentrar esforços em **não colocar novos bugs no código**: testes automatizados especificam uma meta ou preservam comportamento existente (**'no fluxo natural do desenvolvimento, testes que especificam tornam-se testes que preservam'** — pegando bugs em execuções *posteriores* quando algo muda sem querer). Fazer de caçar todos os bugs antigos sua meta impede terminar o trabalho.

**Testes de Caracterização e o Algoritmo de 5 Passos (`PageGenerator`, pp. 186–188):** Resgatar velhos documentos de requisitos empurra você de volta para a caça a bugs; em quase todo sistema legado, **o que o sistema REALMENTE faz importa mais do que o que deveria fazer**. Um **teste de caracterização** documenta o comportamento real atual em 5 passos:
1. Use um trecho de código em um test harness.
2. Escreva uma asserção que você sabe que vai falhar (ex.: `assertEquals("fred", generator.generate())`).
3. Deixe a falha contar qual é o comportamento real (`expected:<fred> but was:<>`, e após `generator.assoc(RowMappings.getRow(Page.BASE_ROW))` -> `"<node><carry>1.1 vectrai</carry></node>"`).
4. Altere o teste para esperar o comportamento que o código realmente produz.
5. Repita.
Essencialmente, testes de caracterização **'não têm autoridade moral'** — não são padrão-ouro de correção, mas um registro executável que evita 'jogar de computador' mentalmente toda vez e alerta sobre desvios futuros. Se um resultado parecer errado, mantenha o teste, **marque como suspeito** e investigue o impacto de corrigir (p. 188).

**Curiosidade Caixa-Branca, Critério de Parada e A Regra de Uso de Métodos (pp. 188–189):** Como as entradas possíveis são infinitas, caracterização **NÃO é caixa-preta**: você PODE ler o código! Entre em **estado de curiosidade**, escreva testes até entender a classe, depois olhe as mudanças planejadas e adicione testes até ter confiança de que capturam qualquer problema (se não tiver confiança, divida ou mude a abordagem). **Quadro — The Method Use Rule (p. 189):** *'Antes de usar um método em um sistema legado, verifique se existem testes para ele. Se não existirem, escreva-os.'* Isso transforma testes em canal vivo de comunicação e eleva a qualidade do código.

**Caracterizando Classes (4 Heurísticas + Ordenação) e Quadro Quando Você Encontra Bugs (pp. 189–190):** Comece pelo caso mais simples e aplique **4 heurísticas (p. 189)**: (1) procure **lógica emaranhada** e use **variável de sensoriamento (301)** para confirmar que trechos específicos executam; (2) liste **coisas que podem dar errado** em cada responsabilidade e dispare-as; (3) teste **valores extremos de entrada**; (4) verifique **invariantes** (condições sempre verdadeiras durante a vida do objeto; refatorações costumam revelá-las). Ordene os métodos xUnit **pensando no leitor futuro**: casos simples mostrando a intenção principal primeiro, idiossincrasias depois. **Quadro — When You Find Bugs (p. 190):** *'Todo código legado tem bugs, geralmente em proporção direta ao quão pouco é compreendido.'* Se o sistema **nunca foi implantado**, corrija na hora. Se **já foi implantado**, verifique se alguém depende daquele comportamento antes de corrigir para evitar efeitos cascata. A tendência de Feathers é corrigir erros claros logo e marcar suspeitas no código de teste escalando rapidamente.

### Princípio: Trave o Comportamento Real com Testes de Caracterização Caixa-Branca Antes de Alterar Código Legado
- **Regra:** Use o ciclo de 5 passos de asserção falhando guiado pela leitura do código (ramos emaranhados, modos de falha, extremos, invariantes), marque saídas suspeitas sem abrir mão da cobertura e verifique impacto em produção antes de corrigir bugs descobertos.
- **Por que vale:** Documentação executável do comportamento real elimina simulações mentais falíveis e protege chamadores que podem depender de peculiaridades históricas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Explica por que testes automatizados preservam comportamento em vez de apenas caçar bugs ('testes que especificam tornam-se testes que preservam') (pp. 185–186).
- Define testes de caracterização ('sem autoridade moral'), apresenta o algoritmo exato de 5 passos e percorre `PageGenerator` (`"fred"` -> `""` -> `"<node><carry>1.1 vectrai</carry></node>"`) (pp. 186–188).
- Esclarece que caracterização é caixa-branca (curiosidade + checagem de mudança planejada) e apresenta o quadro 'The Method Use Rule' (pp. 188–189).
- Lista as 4 heurísticas de caracterização de classes, orienta ordenar testes xUnit como documentação e apresenta o quadro 'When You Find Bugs' (implantado vs. não implantado) (pp. 189–190).

**Inferência:**
- Usar uma string claramente impossível como `"fred"` garante que a primeira falha imprima exatamente o valor real no diff do JUnit.

*O código reproduz exatamente a sequência de caracterização em `PageGenerator` das pp. 186–187 de Feathers.*

### Exemplo Prático (Criado): Descoberta de Caracterização em 5 Passos no `PageGenerator` (pp. 186–187)
- **Cenário:** Você precisa entender e travar o que `PageGenerator.generate()` retorna recém-criado e após associar `Page.BASE_ROW` sem depender de especificações obsoletas.
- **Implementação:** Faça asserção com valor falso `"fred"`, leia o `ComparisonFailure` do JUnit (`expected:<fred> but was:<>`), atualize para `""`; repita com `generator.assoc(RowMappings.getRow(Page.BASE_ROW))` -> atualize para `"<node><carry>1.1 vectrai</carry></node>"`.

```text
// Step 2 (deliberate fail): assertEquals("fred", generator.generate());
// Step 3 (JUnit failure):   ComparisonFailure: expected:<fred> but was:<>
// Step 4 (record reality):
void testEmptyGenerator() {
    PageGenerator generator = new PageGenerator();
    assertEquals("", generator.generate());
}
void testBaseRowGenerator() {
    PageGenerator generator = new PageGenerator();
    generator.assoc(RowMappings.getRow(Page.BASE_ROW));
    assertEquals("<node><carry>1.1 vectrai</carry></node>", generator.generate());
}
```

- **Resultado:** Trava o comportamento real em segundos e produz documentação clara e ordenada para futuros engenheiros.

### Como Aplicar
1. Instancie a classe alvo e escreva uma asserção falhando de propósito (`"fred"`) para observar a saída real.
2. Substitua a expectativa fictícia pelo valor observado; marque qualquer saída suspeita com comentário e escale se já estiver implantado.
3. Leia o código (caixa-branca) e expanda testes para ramos emaranhados (com variáveis de sensoriamento), modos de falha, extremos e invariantes.
4. Ordene os métodos de teste da intenção principal simples até idiossincrasias, e siga a Regra de Uso de Métodos antes de chamar métodos legados sem teste.
- **Onde usar:** Qualquer classe ou método legado sem testes antes de refatorar ou alterar funcionalidades, especialmente quando especificações faltam ou estão defasadas.
- **Quando NÃO usar:** Não trate testes de caracterização como prova de ausência de bugs, nem 'corrija' silenciosamente comportamentos estranhos em produção sem checar dependentes.
- **Verificação:** Os testes passam contra o código atual, cobrem as 4 heurísticas (ramos, falhas, extremos, invariantes) e sinalizam claramente qualquer comportamento suspeito.

### Trade-Offs e Erros Comuns
- **Corrigir um comportamento estranho na hora vs. caracterizar e escalar primeiro?** Se nunca foi implantado, corrija na hora; se já está em produção, caracterizar primeiro protege usuários ou integrações que podem depender do 'bug' até confirmar que é seguro corrigir.
- [Erro comum] Escrever testes de caracterização apenas a partir de documentos antigos de requisitos em vez do comportamento real observado.
- [Erro comum] Tratar testes de caracterização como caixa-preta chutando entradas no escuro em vez de ler o código-fonte.
- [Erro comum] Tentar caçar e corrigir todos os bugs históricos de um módulo legado antes de entregar a mudança pedida.

### Links
- [extends] **legacy-code/working-with-feedback**: Operacionaliza o Passo 4 do Algoritmo de Mudança em Código Legado do Capítulo 2 ('Escreva testes') quando ninguém sabe exatamente o que o código sem testes faz.

- **Termos de busca:** Characterization Tests actual behavior no moral authority 5-step algorithm PageGenerator fred white-box curiosity Method Use Rule Characterizing Classes sensing variable invariants extreme values When You Find Bugs deployed vs undeployed suspicious

---

## §13.2 · Testes Direcionados (`FuelShare`, Armadilha Silenciosa de Truncamento `double`-para-`long`, 4 Estratégias de Conversão), Peculiaridades de Ferramentas (`add(y)`) e Heurística Final de 3 Passos (pp. 190–195)

> **Ideia simples:** Testes gerais de entendimento não bastam ao extrair ou mover código: Testes Direcionados inspecionam exatamente as linhas que mudam (`FuelShare.addReading` -> `ZonedHawthorneLease.computeValue`) para confirmar **existência** e **conexão correta** do ramo movido. Cuidado com entradas enganosas que mascaram erros de tipo — passar `gallons = 1` com `corpBase = 12.0` continua passando `assertEquals(12, share.getCost())` mesmo se você estreitar `double` para `long` sem querer! Aplique as 4 estratégias de verificação de conversões, fique atento a peculiaridades de ferramentas (`add(y)` em vez de `add(x, y)`) e siga a heurística final de 3 passos.

**Mirando o Ramo Exato em Mudança (`FuelShare` -> `ZonedHawthorneLease`, pp. 190–192):** Em `FuelShare.addReading(int gallons, Date readingDate)` em Java, extrair o `if (lease.isMonthly())` para `ZonedHawthorneLease.computeValue(int gallons, long totalPrice)` deixa intacto `if (gallons < Lease.CORP_MIN) cost += corpBase;`, **mas altera o ramo `else`** (`1.2 * priceForGallons(gallons)` -> `1.2 * totalPrice`). Por isso escrevemos explicitamente `testValueForGallonsMoreThanCorpMin()` com `FuelShare.CORP_MIN + 1` para atravessar o `else`. **Regra de verificação de ramo (p. 192):** Pergunte sempre *'Há alguma outra forma deste teste passar sem executar esse ramo?'* — em caso de dúvida, confirme com **variável de sensoriamento (301)** ou **depurador**.

**A Armadilha Silenciosa de Truncamento `double`-para-`long` (pp. 192–194):** Suponha que `FuelShare.cost` seja `double` (`0.0`) com `Lease.CORP_MIN = 10` e `corpBase = 12.0`. Se `testValue()` passa `gallons = 1` e `assertEquals(12, share.getCost())`, E você por acidente declara o `computeValue` extraído retornando `long` em vez de `double`, **o teste CONTINUA PASSANDO** porque `12.0` trunca perfeitamente para `12`! A conversão roda sem ser de fato exercitada. Ao refatorar, checamos duas coisas (**quadro p. 194**): **(1) o comportamento ainda existe após a refatoração, e (2) está conectado corretamente?** Até testes 'dia ensolarado' pegam desconexões, **mas os testes de caracterização mais valiosos exercitam um caminho específico E exercitam cada conversão ao longo desse caminho** (p. 194).

**4 Estratégias para Exercitar Conversões e Quadro Peculiaridades de Ferramentas (pp. 194–195):** Como pegar bugs silenciosos de conversão: (1) **calcular manualmente** valores esperados e checar truncamento em cada conversão; (2) avançar linha a linha no **depurador** observando conversões disparadas; (3) usar **variáveis de sensoriamento (301)** confirmando caminho e conversões; (4) **caracterizar pedaços menores** usando `Extract Method` automatizado quando disponível. **Quadro — Refactoring Tool Quirks (p. 195):** Até boas ferramentas de refatoração às vezes exigem trabalho manual — ex.: em `class A { int x = 1; public void b() { int y = 0; int c = x + y; } }`, extrair `x + y` como `add` faz pelo menos uma ferramenta gerar **`add(y)` em vez de `add(x, y)`** porque a variável de instância `x` já está no escopo!

**Heurística para Escrever Testes de Caracterização (3 Passos Exatos, p. 195):**
1. Escreva testes para a área onde fará mudanças — quantos casos precisar para entender o comportamento do código.
2. Olhe as partes específicas que vai alterar e escreva testes direcionados a elas.
3. Se for extrair ou mover funcionalidades, escreva testes que verifiquem **existência e conexão** caso a caso: confirme que o código movido executa, está bem conectado e **exercita conversões**.

### Princípio: Exercite Tanto o Ramo Exato Movido QUANTO Cada Conversão Numérica/de Tipo ao Longo Dele
- **Regra:** Após caracterizar a área geral, crie entradas direcionadas que forcem a execução por cada ramo alterado E produzam valores fracionários/não triviais capazes de expor conversões estreitas silenciosas (como truncamento double-para-long/int).
- **Por que vale:** Entradas inteiras como `12.0` deixam tipos estreitados por acidente (`long`/`int`) passarem silenciosamente nos testes, furando a rede de segurança justamente ao extrair ou mover métodos.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre Java `FuelShare.addReading` -> `ZonedHawthorneLease.computeValue`, mirando `CORP_MIN + 1` para atingir o `else` modificado e alertando para confirmar via variável de sensoriamento/depurador se o teste poderia passar de outro jeito (pp. 190–192).
- Demonstra o bug silencioso de truncamento `double` `12.0` -> `long` com `gallons = 1`, destaca checagens de existência + conexão (testes 'dia ensolarado') e dá as 4 estratégias para exercitar conversões (pp. 192–194).
- Apresenta o quadro 'Refactoring Tool Quirks' (`class A`, `x + y` extraído como `add(y)` em vez de `add(x, y)`) e a heurística final de 3 passos para escrever testes de caracterização (p. 195).

**Inferência:**
- Escolher fixtures não inteiros (como `priceForGallons` resultando em `12.35` ou `1.2 * 13 = 15.6`) transforma imediatamente qualquer truncamento acidental `double`-para-`long` em falha vermelha.

*O exemplo abaixo contrasta exatamente o teste enganoso `gallons = 1` de `FuelShare` (p. 193) com uma entrada que exercita a conversão.*

### Exemplo Prático (Criado): Capturando a Armadilha Silenciosa de Truncamento `double`-para-`long` em `FuelShare` (pp. 192–194)
- **Cenário:** Ao extrair `computeValue` de `FuelShare.addReading` (onde `cost` é `double`) para `ZonedHawthorneLease`, o retorno é declarado por engano como `long` em vez de `double`.
- **Implementação:** Um teste com `gallons = 1` (`< CORP_MIN = 10`, `corpBase = 12.0`) passa mesmo com o bug pois `(long) 12.0 == 12`. Mirar o ramo `else` com `CORP_MIN + 1` onde `1.2 * priceForGallons(...)` produz fração não nula pega o truncamento `long` na hora.

```text
// DECEPTIVE (misses double->long bug because 12.0 truncates cleanly to 12):
share.addReading(1, new Date());
assertEquals(12, share.getCost());

// TARGETED (hits modified else branch + exercises fractional double conversion!):
share.addReading(FuelShare.CORP_MIN + 1, new Date()); // e.g., 1.2 * 13 = 15.6
assertEquals(15.6, share.getCost(), 0.001); // FAILS if computeValue returns long (15)!
```

- **Resultado:** Prova tanto que o ramo `else` movido executa e está bem conectado QUANTO que a precisão fracionária sobrevive sem truncamento silencioso.

### Como Aplicar
1. Passo 1: Caracterize a área geral até compreender seu comportamento normal e peculiaridades.
2. Passo 2: Escreva testes direcionados forçando execução por cada ramo específico que vai alterar (confirme com variável de sensoriamento ou depurador).
3. Passo 3: Antes de extrair ou mover código, inspecione cada conversão numérica/de tipo no caminho e escolha entradas não triviais (fracionárias, negativas/limites) que falhem se houver truncamento silencioso.
4. Revise a saída de ferramentas de refatoração (atento a capturas de variáveis de instância como `add(y)` vs. `add(x, y)`).
- **Onde usar:** Refatorações manuais ou semiautomatizadas de `Extract Method` / `Move Method` envolvendo condicionais, cálculos financeiros ou conversões numéricas.
- **Quando NÃO usar:** Não assuma que testes 'dia ensolarado' com números redondos provam que conversões de tipo ficaram intactas.
- **Verificação:** Cada ramo movido tem execução comprovada (não contornada) e cada conversão de tipo é exercitada com entradas que denunciam truncamento.

### Trade-Offs e Erros Comuns
- **Caracterização ampla da área vs. testes direcionados exercitando conversões?** Use AMBOS em sequência (heurística de 3 passos de Feathers): caracterização ampla constrói entendimento rápido, enquanto testes direcionados fecham exatamente as brechas por onde bugs silenciosos de extração escapam.
- [Erro comum] Testar extrações numéricas apenas com inteiros como `0`, `1` ou `12.0` que escondem truncamento `double`-para-`int`/`long`.
- [Erro comum] Assumir que um teste verde executou o ramo alvo sem confirmar via variável de sensoriamento ou depurador se outro caminho satisfez a asserção.

### Links
- [complements] **legacy-code/tools**: Complementa o alerta do Capítulo 5 sobre refatoração automatizada insegura (bug do `Inline Temp`) com as `Peculiaridades de Ferramentas` do Capítulo 13 (`add(y)` vs. `add(x, y)`).

- **Termos de busca:** Targeted Testing FuelShare ZonedHawthorneLease addReading computeValue CORP_MIN double to long truncation trap sunny day tests existence and connection 4 strategies sensing variable debugger Refactoring Tool Quirks add(y) add(x,y) 3-step heuristic

---

## Todas as 0 Figuras Inspecionadas (Redesenhos Originais)

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] ApprovalTests.Java 32.2.0 (Nov 2026): Travamento Golden-Master, Scrubbers para Não-Determinismo e CombinationApprovals em Matrizes Legadas (2026-11-23)
- **Fonte primária:** https://github.com/approvals/ApprovalTests.Java/releases/tag/32.2.0 (Llewellyn Falco & ApprovalTests Contributors · ApprovalTests.Java Official GitHub Release 32.2.0)
- **O que mudou:** Até a release 32.2.0 (nov 2026) e portes irmãos em C++, C#, Python e TypeScript, o ApprovalTests transformou o loop manual de caracterização de Feathers ('escreva asserção falsa -> leia falha -> cole saída real') em fluxo de uma linha (`Approvals.verify(...)` e `CombinationApprovals.verifyAllCombinations(...)`) com diffs visuais e scrubbers para timestamps e GUIDs.
- **Relação com o Cap. 5:** Confirma e atualiza o Capítulo 13: valida o fluxo de testes de caracterização de Feathers para travar o comportamento real antes de refatorar, resolvendo duas dores de 2004 — transcrição manual trabalhosa e datas/UUIDs frágeis via scrubbers e varreduras combinatórias.
- **Ação prática:** Use ApprovalTests com CombinationApprovals e scrubbers para travar funções legadas cheias de ramificações em minutos antes de refatorar, substituindo depois por testes unitários focados conforme as responsabilidades se separam.
