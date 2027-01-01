# WELC Capítulo 20: Esta Classe É Grande Demais e Não Quero Que Fique Maior

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 245–268 (PDF 268–291)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch20-big-class-responsibilities
- **Cobertura do Ledger:** 18 extracted, 0 merged, 0 skipped (18/18 accounted; pending Step 4 blind exam)

> **Resumo direto:** Classes grandes geram confusão, conflitos concorrentes entre desenvolvedores e 'apodrecimento por excesso de encapsulamento' que empurra times de volta ao Edit-and-Pray. Pare o sangramento com Sprout Class/Method e desmonte-as incrementalmente usando o Princípio da Responsabilidade Única (SRP) e as 7 Heurísticas de Feathers — incluindo Feature Sketches (setas invertidas frente a Effect Sketches, apontando de quem usa para o que é usado para revelar grupos como `FeeCalculator` em `Reservation`) e decomposição em duas fases SRP/ISP (`ScheduledJob` delegando internamente primeiro e depois segregando interfaces via `JobController` / `StandardJobController`). Evite maratonas de refatoração: divida sob demanda e, sem testes, siga o protocolo conservador de 7 passos com prefixo `MOVING` (protegendo contra shadowing de variáveis e sobrescritas herdadas!).

## §20.1 · 3 Problemas de Classes Grandes, SRP (`RuleParser`) e Heurísticas #1–#4 (Agrupamento de Métodos, Métodos Ocultos, Decisões e Feature Sketches de `Reservation`, Figuras 20.1–20.10) (pp. 245–260)

> **Ideia simples:** Classes grandes prejudicam times de três formas: confusão, colisões de agendamento de tarefas entre devs e apodrecimento por excesso de encapsulamento que impede testes. Pare o crescimento com `Sprout Class`/`Sprout Method` e descubra responsabilidades ocultas usando SRP (`RuleParser` -> 4 papéis, Figs. 20.1–20.3) e Heurísticas #1–#4: (1) Agrupar Métodos (cartazes no time), (2) Olhar Métodos Ocultos (`nextTerm`/`hasMoreTerms` -> `TermTokenizer`), (3) Procurar Decisões Que Podem Mudar (extrair métodos de intenção primeiro) e (4) Olhar Relações Internas com Feature Sketches — setas invertidas frente a Effect Sketches — revelando `FeeCalculator` dentro de `Reservation` (Figs. 20.4–20.10).

**3 Problemas de Classes Grandes e SRP (`RuleParser`, Figuras 20.1–20.2, pp. 245–249):** Classes grandes causam: (1) **Confusão** (50–60 métodos e dezenas de campos ocultam efeitos); (2) **Conflito de Agendamento de Tarefas** (20 responsabilidades fazem vários devs colidirem no mesmo arquivo na mesma iteração); (3) **Dor para Testar / Excesso de Encapsulamento** (*'quando encapsulamos demais, o que está dentro apodrece'*, empurrando para Edit-and-Pray!). Contenção imediata: `Sprout Class` (63) e `Sprout Method` (59) — com um **benefício sutil extra do `Sprout Method` (p. 246)**: identificar e nomear outra coisa que a classe grande faz fornece **pistas claras de como quebrá-la depois**. **Princípio da Responsabilidade Única (SRP, p. 246):** *'Toda classe deve ter uma única responsabilidade: um único propósito no sistema e apenas um motivo para mudar'* (NÃO um método por classe!). Em `RuleParser` (Fig. 20.1), agrupar nomes revela **4 responsabilidades**: Parsing, Avaliação de expressões, Tokenização de termos (`nextTerm`, `hasMoreTerms`) e Gestão de variáveis (`addVariable`, `variables`). Um desenho ideal do zero gera 5 classes (`RuleEvaluator`, `RuleParser`, `SymbolTable`, `TermTokenizer`, `{abstract} Expression`, Fig. 20.2) — que Feathers alerta ser 'castelo no ar' (`SymbolTable` é magro frente a um HashMap) se não for alcançado incrementalmente. Feathers também pondera sobre separar parsing de avaliação na Fig. 20.2 (**p. 248**): **pode ser exagero (overkill)** — interpretadores pequenos frequentemente avaliam enquanto fazem o parsing (conveniente no início, embora pare de escalar conforme a linguagem cresce).

**Heurísticas #1, #2 e #3 para Enxergar Responsabilidades (Figura 20.3, pp. 249–251):**
- **Heurística #1 — Agrupar Métodos (pp. 249–250):** Liste todos os métodos com visibilidade e agrupe nomes parecidos; pendure **cartazes na sala do time** para todos debaterem agrupamentos e extraia sob demanda ao tocar um método do grupo.
- **Heurística #2 — Olhar Métodos Ocultos (pp. 250–251):** Muitos métodos `private`/`protected` indicam **'outra classe dentro da classe implorando para sair.'** Tornar `nextTerm()` e `hasMoreTerms()` públicos em `RuleParser` seria estranho, mas em **`TermTokenizer`** (Fig. 20.3) ficam públicos, testáveis e encapsulados internamente em `RuleParser`!
- **Heurística #3 — Procurar Decisões Que Podem Mudar (p. 251):** Nomes como `updateScreen()` escondem vários níveis de abstração; identifique decisões já fixadas (banco, APIs), extraia métodos com nomes de intenção primeiro e encapsule os recursos.

**Heurística #4 — Relações Internas e Feature Sketches (`Reservation`, Figuras 20.4–20.10, pp. 251–260):** Desenhe círculos para variáveis de instância (pule construtores!), adicione círculos de métodos e trace setas **DE cada método PARA cada variável/método que ele usa** (Figs. 20.4–20.6). **Quadro de distinção (p. 254):** As setas dos Feature Sketches são **INVERTIDAS em relação aos Effect Sketches** (Feature Sketches apontam para o que é *usado*; Effect Sketches apontam para o que é *impactado*) — ambos são descartáveis em 10 minutos! Em `Reservation`, dois grupos densos se ligam por **um único pinch point (`getTotalFee -> getPrincipalFee`)**. Circular o grupo esquerdo de 7 itens (Figs. 20.7–20.8) gera uma classe `?` sem nome bom (é a própria `Reservation`!). **Inverter o círculo** para `{getTotalFee, getAdditionalFees, addFee, fees}` (Fig. 20.9) revela **`FeeCalculator`** (Fig. 20.10): `Reservation.getTotalFee()` calcula `int baseFee = getPrincipalFee();` e chama `calculator.getTotalFee(baseFee);`. Nota: **as linhas cruzadas pelo círculo definem a interface da nova classe**.

### Princípio: Descubra Classes Ocultas em Monólitos Usando SRP, Sinais de Métodos Ocultos e Feature Sketches (Onde Arestas Cruzadas Definem a Nova Interface)
- **Regra:** Mapeie o uso interno de campos por métodos com um Feature Sketch descartável de 10 minutos, circule grupos densos ligados por pinch points estreitos, teste nomes candidatos (invertendo o círculo se o extrato roubar a identidade da hospedeira) e passe valores calculados pela fronteira.
- **Por que vale:** Feature Sketches expõem simultaneamente grupos de responsabilidade e estrutura interna de dependências, evitando divisões ruins (classe `?`) antes de escrever uma linha de refatoração.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Nomeia os 3 problemas de classes grandes (confusão, colisões de agendamento, apodrecimento por excesso de encapsulamento) e SRP com `RuleParser` (Figs. 20.1–20.2) (pp. 245–249).
- Apresenta Heurísticas #1 (Agrupar Métodos + cartazes), #2 (Métodos Ocultos -> `TermTokenizer`, Fig. 20.3), #3 (Decisões Que Podem Mudar, `updateScreen()`) e #4 (Relações Internas + Feature Sketches de `Reservation`, Figs. 20.4–20.10) (pp. 249–260).
- Explica a direção invertida das setas entre Feature Sketches e Effect Sketches (p. 254) e como arestas cruzadas definem a interface da nova classe (p. 260).
- Observa o bônus sutil de decomposição do `Sprout Method`: identificar e nomear outra coisa que a classe grande faz fornece pistas de como quebrá-la depois (p. 246).
- Pondera que separar parsing de avaliação na Fig. 20.2 pode ser overkill — interpretadores pequenos costumam avaliar durante o parsing (conveniente no início, embora pare de escalar conforme a linguagem cresce) (p. 248).

**Inferência:**
- O 'teste do nome' na Figura 20.8 (classe `?`) é uma verificação instantânea: se o grupo extraído pede o nome da classe original, inverta o círculo para extrair a responsabilidade satélite *menor* (`FeeCalculator`).

*O código reproduz exatamente a delegação `Reservation` -> `FeeCalculator` (`getTotalFee(baseFee)`) da p. 259 de Feathers.*

### Exemplo Prático (Criado): Extraindo `FeeCalculator` de `Reservation` Invertendo o Feature Sketch (Figuras 20.6–20.10, pp. 255–259)
- **Cenário:** `Reservation` tem 5 campos e 6 métodos formando dois grupos ligados apenas por `getTotalFee() -> getPrincipalFee()`. Extrair o grupo esquerdo maior gera uma classe `?` sem nome.
- **Implementação:** Inverta o círculo para `{fees, addFee, getAdditionalFees, getTotalFee}` criando `FeeCalculator`, calcule `int baseFee = getPrincipalFee();` dentro de `Reservation` e passe `baseFee` para `calculator.getTotalFee(baseFee)`.

```text
public class Reservation {
    private FeeCalculator calculator = new FeeCalculator();
    public void addFee(FeeRider fee) { calculator.addFee(fee); }
    public int getTotalFee() {
        int baseFee = getPrincipalFee(); // Stays on Reservation (reads duration, dailyRate, customer)
        return calculator.getTotalFee(baseFee);
    }
}
```

- **Resultado:** Separa com clareza o acúmulo de taxas em `FeeCalculator` mantendo `Reservation` coesa em torno de duração e tarifas.

### Como Aplicar
1. Contenha o inchaço imediato com `Sprout Class` ou `Sprout Method` enquanto mapeia responsabilidades existentes.
2. Aplique Heurísticas #1–#3: agrupe nomes de métodos (cartazes), investigue grupos de métodos privados/protegidos (`TermTokenizer`) e extraia métodos de intenção escondendo decisões técnicas fixas.
3. Desenhe um Feature Sketch de 10 minutos (setas DE quem usa PARA o que é usado), circule grupos densos e inverta o círculo se o extrato não tiver nome melhor que a classe original.
- **Onde usar:** Classes legadas com 50+ métodos, variáveis de instância misturadas e grupos densos de auxiliares privados.
- **Quando NÃO usar:** Não confunda SRP com 'um método por classe', nem persiga castelos no ar de 5 classes (`SymbolTable`) quando extração incremental resolve melhor.
- **Verificação:** A classe extraída possui nome claro de domínio, campos coesos e interface estreita correspondente às arestas cruzadas no Feature Sketch.

### Trade-Offs e Erros Comuns
- **Manter `getPrincipalFee()` em `Reservation` vs. mover para `FeeCalculator`?** Movê-lo alinharia estritamente ao nome `FeeCalculator`, mas `getPrincipalFee()` lê três campos de `Reservation` (`duration`, `dailyRate`, `customer`) — mantê-lo em `Reservation` passando `baseFee` evita encanamento desajeitado.
- [Erro comum] Extrair o núcleo maior (classe `?`) em vez de inverter o Feature Sketch para extrair a responsabilidade satélite menor (`FeeCalculator`).
- [Erro comum] Misturar a direção das setas de Feature Sketch com Effect Sketch no meio de uma sessão no quadro.

### Links
- [contrasts-with] **legacy-code/reasoning-about-effects**: Contrasta explicitamente os Feature Sketches do Capítulo 20 (quem usa -> usado, para decompor classes) com os Effect Sketches do Capítulo 11 (causa -> impactado, para posicionar testes) na p. 254.

- **Termos de busca:** Big classes confusion task scheduling over-encapsulation rot Single-Responsibility Principle SRP RuleParser RuleEvaluator SymbolTable TermTokenizer Expression Heuristic 1 Group Methods poster boards Heuristic 2 Hidden Methods Heuristic 3 Decisions updateScreen Heuristic 4 Internal Relationships Feature Sketch reversed arrows Reservation FeeCalculator

---

## §20.2 · Heurísticas #5–#7, SRP de Implementação vs. Interface e ISP (`ScheduledJob`, Figs. 20.11–20.14), Estratégia (Sem Maratonas) e Extract Class em 7 Passos com Prefixo `MOVING` Sem Testes (pp. 260–268)

> **Ideia simples:** A Heurística #5 descreve a classe em uma única frase para isolar seu papel principal e distingue **SRP no nível de implementação** (corrija PRIMEIRO via delegação/fachada interna, Fig. 20.12) de **SRP no nível de interface** (corrija depois via Princípio da Segregação de Interface — `JobController` -> `StandardJobController` enxugando `ScheduledJob`, Figs. 20.13–20.14), seguida pelas Heurísticas #6 (Scratch Refactoring), #7 (Foco no Trabalho Atual) e leitura de código open source. Estrategicamente, evite maratonas de refatoração — extraia sob demanda. Taticamente, sem testes ainda, siga o Extract Class em 7 passos com prefixo `MOVING` — buscando manualmente shadowing de variáveis em vez de confiar no compilador!

**Heurística #5 — Responsabilidade Principal, Dois Níveis de SRP e ISP (`ScheduledJob`, Figuras 20.11–20.14, pp. 260–264):** Descreva a classe em **uma frase** ('faz isso, e isso, e aquilo...') para achar o papel central. Distinga **SRP no nível de interface** (API pública inchada como `ScheduledJob` com 17+ métodos, Fig. 20.11) de **SRP no nível de implementação** (fazer tudo dentro da classe vs. atuar como Fachada delegando para `JobPool`, `ScheduledJobView`, `ResourceAcquisition`, `JobController`, Fig. 20.12). **O SRP de implementação importa MAIS primeiro** e prepara o terreno para o de interface! Para o nível de interface, aplique o **Princípio da Segregação de Interface (ISP, quadro p. 263)**: crie interfaces específicas por cliente (`«interface» JobController` com `run`, `pause`, `resume`, `isRunning`) implementadas por `ScheduledJob` (Fig. 20.13) — escondendo detalhes e evitando recompilações! Depois, inverta a delegação (Fig. 20.14): `StandardJobController(ScheduledJob) implements JobController` delega a `ScheduledJob`, removendo os 4 métodos de `ScheduledJob` (mais trabalhoso pois exige atualizar clientes sob teste e às vezes expor métodos auxiliares em `ScheduledJob`).

**Heurísticas #6, #7 e Outras Técnicas (pp. 264–265):** **Heurística #6 — Quando Tudo Falhar, Faça Scratch Refactoring (212)** (lembrando que é um exercício artificial). **Heurística #7 — Foque no Trabalho Atual:** implementar uma nova variação agora frequentemente revela exatamente qual responsabilidade extrair para substituição. **Outras Técnicas (p. 265):** Leia livros de padrões de design E **leia código open source de outras pessoas**, observando a correspondência entre nomes de classes e nomes de métodos.

**Estratégia — Evite Maratonas de Refatoração (pp. 265–266):** Mesmo com testes, **maratonas grandes de refatoração** desestabilizam o sistema temporariamente (aceitáveis só no início do ciclo de release se houver tempo e tolerância a risco). Melhor estratégia: identifique responsabilidades, alinhe com o time e **extraia incrementalmente sob demanda** diluindo o risco.

**Táticas — Extract Class Conservador em 7 Passos com Prefixo `MOVING` Sem Testes e Armadilhas de Herança (pp. 266–268):** Com testes (ou testando `RuleParser.evaluate` cobrindo `hasMoreTerms`/`nextTerm`), use `Extract Class` de Martin Fowler (1999). **Sem testes, siga os 7 passos exatos (pp. 267–268):**
1. Identifique a responsabilidade a separar.
2. Mova suas variáveis de instância para uma seção isolada da classe.
3. Extraia corpos de métodos inteiros para novos métodos com prefixo **`MOVING`** (`Preserve Signatures` p. 312 se manual) nessa seção.
4. Extraia trechos parciais de métodos com prefixo **`MOVING`** para essa seção.
5. **Faça busca textual na classe E EM TODAS AS SUBCLASSES** confirmando que nenhuma variável movida é usada fora dos métodos movidos — **NÃO use `Lean on the Compiler` aqui!** Motivo: **shadowing de variáveis** (comentar um campo que faz sombra a um campo da superclasse expõe silenciosamente o campo herdado sem erro de compilação!).
6. Mova variáveis e métodos `MOVING*` para a nova classe, instancie-a na antiga e use `Lean on the Compiler (315)` para redirecionar chamadas.
7. Remova o prefixo `MOVING` e use `Lean on the Compiler` nos chamadores.
**Dois riscos sutis de herança (p. 268):** mover diretamente um método *sobrescrito* redireciona chamadores para a superclasse (evitado pelo Passo 3!) e shadowing de variáveis (faça o Passo 5 com um parceiro!). **After Extract Class (p. 268):** Cuidado com **ambição excessiva** — mova o código funcionando em uma direção melhor sem se prender ao ideal perfeito!

### Princípio: Corrija Primeiro o SRP de Implementação Sob Demanda, Segregue Interfaces com ISP Depois e Proteja Extrações Sem Testes Contra Shadowing e Sobrescritas
- **Regra:** Decomponha classes gigantes incrementalmente ao tocá-las (evitando maratonas): delegue internamente primeiro (SRP de implementação), aplique ISP (`JobController` -> `StandardJobController`) quando houver testes nos clientes, e use o protocolo de 7 passos `MOVING` com busca textual manual em subclasses quando não houver testes.
- **Por que vale:** Extração incremental começando pela implementação dilui riscos, evita quebrar clientes prematuramente e impede bugs silenciosos de herança em Extract Class sem testes.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Apresenta Heurística #5 (resumo em uma frase), SRP de Implementação vs. Interface, quadro ISP e `ScheduledJob` Figuras 20.11–20.14 (`JobPool`, `ScheduledJobView`, `ResourceAcquisition`, `JobController`, `StandardJobController`) (pp. 260–264).
- Apresenta Heurísticas #6 (Scratch Refactoring), #7 (Foco no Trabalho Atual), Outras Técnicas (ler código open source) e Estratégia (evitar maratonas; quebrar sob demanda) (pp. 264–266).
- Detalha os 7 passos exatos de Extract Class com prefixo `MOVING` sem testes, proibindo explicitamente `Lean on the Compiler` no Passo 5 por causa de shadowing de variáveis, explicando riscos de mover overrides e alertando contra ambição excessiva em 'After Extract Class' (pp. 266–268).

**Inferência:**
- Separar a busca manual de variáveis em subclasses no Passo 5 dos movimentos guiados pelo compilador no Passo 6 explica por que Feathers exige um parceiro exatamente onde o compilador silencia.

*O roteiro resume exatamente o protocolo de 7 passos com prefixo `MOVING` das pp. 267–268 de Feathers.*

### Exemplo Prático (Criado): Extract Class Conservador em 7 Passos com Prefixo `MOVING` Sem Testes (pp. 267–268)
- **Cenário:** Você precisa extrair uma responsabilidade coesa de uma hierarquia legada difícil de instanciar onde ainda não foi possível escrever testes.
- **Implementação:** Agrupe campos candidatos -> extraia corpos como `MOVING*` (deixando overrides originais intactos!) -> busque textualmente na classe + TODAS as subclasses por shadowing (NUNCA confie no compilador aqui!) -> mova para a nova classe e delegue via compilador -> remova o prefixo `MOVING` via compilador.

```text
1. Pick responsibility  2. Group fields in separate section
3-4. Extract full/partial method bodies as MOVING_<name> (preserves original overrides!)
5. MANUAL TEXT SEARCH (class + ALL subclasses) for field uses — DO NOT Lean on Compiler (shadowing trap!)
6. Move fields + MOVING_* to NewClass -> instantiate in OldClass -> Lean on Compiler to route calls
7. Remove MOVING_ prefix -> Lean on Compiler to update call sites
```

- **Resultado:** Extrai classes auxiliares coesas mesmo sem testes automatizados evitando tanto desvios silenciosos de sobrescritas herdadas quanto bugs de shadowing de variáveis.

### Como Aplicar
1. Corrija primeiro o SRP de implementação (delegação interna como `ScheduledJob` -> `JobPool`/`ScheduledJobView`/`ResourceAcquisition`/`JobController`).
2. Quebre classes incrementalmente sob demanda durante o trabalho normal em vez de agendar maratonas de uma semana.
3. Quando não houver testes antes, execute os 7 passos com prefixo `MOVING` em par — fazendo busca textual manual em todas as subclasses no Passo 5 antes de mover campos.
4. Quando houver testes nos clientes, aplique ISP (`JobController` -> `StandardJobController`) para enxugar a interface pública.
- **Onde usar:** Classes gigantes de milhares de linhas (`ScheduledJob`) com dezenas de clientes e hierarquias de herança.
- **Quando NÃO usar:** Nunca confie em `Lean on the Compiler` para achar usos de variáveis no Passo 5 de Extract Class sem testes quando puder haver herança/shadowing.
- **Verificação:** Nenhum campo com shadowing foi exposto silenciosamente, nenhuma sobrescrita herdada foi desconectada por engano e as classes extraídas evoluem o design sem desestabilizar entregas.

### Trade-Offs e Erros Comuns
- **Maratona de refatoração de uma semana vs. extração incremental sob demanda?** Maratonas reduzem temporariamente a estabilidade mesmo com testes (aceitáveis só no início do ciclo); extração sob demanda dilui o risco e entrega valor contínuo junto com código mais limpo.
- [Erro comum] Usar `Lean on the Compiler` comentando um campo movido em subclasse — ligando silenciosamente referências a uma variável sombreada da superclasse!
- [Erro comum] Mover diretamente um método sobrescrito de uma subclasse sem testes, redirecionando chamadores silenciosamente para a superclasse.
- [Erro comum] Ficar ambicioso demais após Extract Class tentando forçar a base a virar o plano ideal de um Scratch Refactoring.

### Links
- [complements] **legacy-code/takes-forever-build-dependencies**: O Princípio da Segregação de Interface do Capítulo 20 (`JobController` em `ScheduledJob`) entrega o mesmo benefício de firewall contra recompilações demonstrado no Capítulo 7.

- **Termos de busca:** Heuristic 5 Primary Responsibility one sentence Implementation vs Interface SRP ScheduledJob JobPool ScheduledJobView ResourceAcquisition JobController Interface Segregation Principle ISP StandardJobController Heuristic 6 Scratch Refactoring Heuristic 7 Current Work open source Strategy refactoring binge MOVING prefix 7 steps variable shadowing overriding method After Extract Class overambitious

---

## Todas as 14 Figuras Inspecionadas (Redesenhos Originais)

### Figure 20.1 (p. 247, PDF 270) — RuleParser (4 Responsabilidades Misturadas em Uma Classe)
- **O que mostra:** Caixa UML de `RuleParser` com campos `- current : string`, `- variables : HashMap`, `- currentPosition : int`, apenas 2 métodos públicos (`+ evaluate(string) : int`, `+ addVariable(string name, int value)`) e 6 auxiliares privados (`branchingExpression`, `causalExpression`, `variableExpression`, `valueExpression`, `nextTerm`, `hasMoreTerms`).
- **Como ler:** Agrupe visualmente os nomes em 4 conjuntos: avaliação (`evaluate` + `*Expression`), tokenização (`nextTerm`/`hasMoreTerms`), parsing (`current`/`currentPosition`) e gestão de variáveis (`addVariable`/`variables`).
- **Insight:** Agrupamento de nomes de métodos e alta proporção de métodos privados sobre públicos expõem na hora várias classes ocultas dentro de um monólito.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-1.svg

```text
[RuleParser: -current, -variables, -currentPosition | +evaluate, +addVariable, -*Expression(4), -nextTerm, -hasMoreTerms]
```

### Figure 20.2 (p. 248, PDF 271) — Classes de Regras com Responsabilidades Separadas (Esboço Ideal)
- **O que mostra:** Decomposição SRP em 5 classes: `RuleEvaluator` -> `RuleParser`, `SymbolTable` e `{abstract} Expression`; `RuleParser` --`«creates»`--> `Expression` e `RuleParser` -> `TermTokenizer`; `Expression` --`«parameter»`--> `SymbolTable`.
- **Como ler:** Note que esta é uma visão ideal hipotética ('castelo no ar') mostrando separação pura — inspiração direcional, não ordem de reescrita total.
- **Insight:** Enxergar a decomposição SRP completa dá direção enquanto permite extrair classes incrementalmente e pular abstrações magras (`SymbolTable`).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-2.svg

```text
[RuleEvaluator] ---> [RuleParser] ---> [TermTokenizer]
   |       |              :
   v       v        <<creates>>
[SymbolTable] <--<<param>>-- [{abstract} Expression]
```

### Figure 20.3 (p. 251, PDF 274) — RuleParser e TermTokenizer (Heurística #2: Métodos Ocultos)
- **O que mostra:** Associação UML de `RuleParser (+ evaluate(String) : int)` para o extraído `TermTokenizer (+ Tokenizer(String), + nextTerm() : String, + hasMoreTerms() : boolean)`.
- **Como ler:** Observe que `nextTerm()` e `hasMoreTerms()` viraram públicos (`+`) em `TermTokenizer` sem poluir a API externa de `RuleParser`.
- **Insight:** Extrair um grupo de métodos privados para sua própria classe transforma auxiliares ocultos intestáveis em API pública limpa e testável.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-3.svg

```text
[RuleParser (+evaluate(String):int)] ---> [TermTokenizer (+Tokenizer(String), +nextTerm(), +hasMoreTerms())]
```

### Figure 20.4 (p. 253, PDF 276) — Variáveis da Classe Reservation (Passo 1 do Feature Sketch)
- **O que mostra:** Cinco círculos dispostos em diagonal para as cinco variáveis de instância de `Reservation`: `duration`, `dailyRate`, `date`, `customer` e `fees`.
- **Como ler:** Comece sempre um Feature Sketch colocando todas as variáveis de instância no quadro (pulando construtores, que tocam todos os campos).
- **Insight:** Começar pelos campos ancora a análise de coesão interna na posse real de estado.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-4.svg

```text
(duration)  (dailyRate)  (date)  (customer)  (fees)
```

### Figure 20.5 (p. 254, PDF 277) — Passo 2 do Feature Sketch: extend Usa duration
- **O que mostra:** Adiciona o círculo do método `extend` com uma seta azul apontando DE `extend` PARA `duration`.
- **Como ler:** Note bem a direção da seta: Feature Sketches apontam DO método PARA a variável/método usado — exatamente o oposto de Effect Sketches.
- **Insight:** Setas de usuário para usado aproximam visualmente vizinhanças coesas de métodos e campos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-5.svg

```text
(extend) ---> (duration)
```

### Figure 20.6 (p. 255, PDF 278) — Feature Sketch Completo de Reservation
- **O que mostra:** Todos os 11 círculos (5 campos + 6 métodos) de `Reservation` ligados por setas de uso, revelando duas vizinhanças distintas unidas apenas pela seta âmbar `getTotalFee -> getPrincipalFee`.
- **Como ler:** Localize a única ponte dourada (`getTotalFee -> getPrincipalFee`): essa cintura de 1 aresta é um pinch point estrutural dividindo a classe em duas.
- **Insight:** Feature Sketches revelam tanto grupos semânticos quanto pinch points exatos de acoplamento interno em menos de 10 minutos.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-6.svg

```text
[{duration, dailyRate, date, customer, extend, extendForWeek, getPrincipalFee}] <-- (getTotalFee) --> [{getAdditionalFees, addFee, fees}]
```

### Figure 20.7 (p. 256, PDF 279) — Um Grupo em Reservation (Tentativa 1: Bolha Esquerda Grande)
- **O que mostra:** Feature Sketch de `Reservation` com contorno azul tracejado circulando os 7 itens à esquerda (`duration`, `dailyRate`, `date`, `customer`, `extend`, `extendForWeek`, `getPrincipalFee`).
- **Como ler:** Observe a única aresta dourada cruzando a bolha azul (`getTotalFee -> getPrincipalFee`) e pergunte qual nome cabe a esse grupo grande.
- **Insight:** Circular grupos visualmente permite testar fronteiras e nomes de classes barato antes de mexer no código.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-7.svg

```text
(( duration, dailyRate, date, customer, extend, extendForWeek, getPrincipalFee )) <-- getTotalFee -> getAdditionalFees/addFee/fees
```

### Figure 20.8 (p. 257, PDF 280) — Reservation Usando Nova Classe Sem Nome (Divisão Estranha)
- **O que mostra:** Diagrama UML de `Reservation` delegando `extend(days)` e `extendForWeek()` para uma classe `?` sem nome bom (`+ extend(days)`, `+ extendForWeek()`, `+ getPrincipalFee()`).
- **Como ler:** Olhe o cabeçalho `?`: o melhor nome para ela seria a própria `Reservation` — provando que circulamos a metade errada!
- **Insight:** Dificuldade para nomear um grupo extraído é pista forte para inverter a fronteira de extração.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-8.svg

```text
[? (+extend, +extendForWeek, +getPrincipalFee)] <--- [Reservation (+extend<<del>>, +extendForWeek<<del>>, +addFee, +getTotalFee, -getAdditionalFee)]
```

### Figure 20.9 (p. 258, PDF 281) — Enxergando Reservation de Outro Jeito (Grupo FeeCalculator)
- **O que mostra:** Mesmo Feature Sketch de `Reservation` invertido: contorno verde tracejado circula o grupo menor à direita `{getTotalFee, getAdditionalFees, addFee, fees}` rotulado `FeeCalculator`.
- **Como ler:** Veja como `getTotalFee -> getPrincipalFee` cruza para fora de forma limpa — resolvido passando `baseFee` como parâmetro para `FeeCalculator.getTotalFee(baseFee)`.
- **Insight:** Inverter o círculo do Feature Sketch extrai uma classe satélite cristalina (`FeeCalculator`) mantendo `Reservation` fiel ao seu nome.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-9.svg

```text
Reservation core <--baseFee-- (( FeeCalculator: getTotalFee, getAdditionalFees, addFee, fees ))
```

### Figure 20.10 (p. 259, PDF 282) — Reservation Usando FeeCalculator (Extração Limpa)
- **O que mostra:** Associação UML de `Reservation` (`+ extend(days)`, `+ extendForWeek()`, `+ addFee(FeeRider) «delegates»`, `+ getTotalFee()`, `- getPrincipalFee()`) para `FeeCalculator` (`+ addFee(FeeRider)`, `+ getTotalFee(baseFee)`, `- getAdditionalFee()`).
- **Como ler:** Compare com a Figura 20.8: ambas as classes agora têm nomes naturais de domínio e delegação mínima.
- **Insight:** Passar valores calculados (`baseFee`) pela fronteira extraída evita referências circulares entre hospedeira e colaborador extraído.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-10.svg

```text
[Reservation (+extend, +extendForWeek, +addFee<<del>>, +getTotalFee, -getPrincipalFee)] ---> [FeeCalculator (+addFee, +getTotalFee(baseFee), -getAdditionalFee)]
```

### Figure 20.11 (p. 261, PDF 284) — A Classe ScheduledJob (Violação de SRP na Interface e Implementação)
- **O que mostra:** Caixa UML monolítica de `ScheduledJob` listando 17+ métodos públicos misturando grafo (`addPredecessor`/`addSuccessor`), UI (`show`/`refresh`/`isVisible`), execução (`run`/`pause`/`resume`/`isRunning`), persistência (`persist`/`isModified`) e recursos (`acquireResources`/`releaseResources`).
- **Como ler:** Percorra a lista de métodos: ao menos 4 responsabilidades distintas saltam aos olhos já pela interface pública.
- **Insight:** Uma API pública inchada sinaliza violações de SRP que podem ser atacadas em duas fases: implementação primeiro, interface depois.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-11.svg

```text
[ScheduledJob: 17+ public methods mixing graph, GUI view, persistence, resource locking & job control]
```

### Figure 20.12 (p. 262, PDF 285) — ScheduledJob com Classes de Implementação Extraídas (Fachada)
- **O que mostra:** Diagrama UML onde `ScheduledJob` mantém sua interface pública legada como Fachada delegando internamente para 4 classes coesas: `JobPool`, `ScheduledJobView`, `ResourceAcquisition` e `JobController`.
- **Como ler:** Observe que ZERO código cliente precisou mudar — o SRP foi resolvido no nível de implementação mesmo mantendo a interface legada.
- **Insight:** Transformar uma classe gigante em Fachada interna resolve primeiro a violação mais nociva de SRP sem quebrar nenhum chamador.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-12.svg

```text
[ScheduledJob (Facade)] ---> [JobPool] / [ScheduledJobView] / [ResourceAcquisition] / [JobController]
```

### Figure 20.13 (p. 263, PDF 286) — Uma Interface Específica por Cliente para ScheduledJob (ISP)
- **O que mostra:** Diagrama UML de realização onde `ScheduledJob` implementa `«interface» JobController (+ run(), + pause(), + resume(), + isRunning())`.
- **Como ler:** Clientes de controle de jobs agora dependem só da interface `JobController` de 4 métodos — sem recompilar quando outras partes de `ScheduledJob` mudam.
- **Insight:** Aplicar o Princípio da Segregação de Interface protege clientes focados das mudanças da classe gigante e prepara o enxugamento da interface.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-13.svg

```text
<<interface>> JobController (+run, +pause, +resume, +isRunning) < - - - [ScheduledJob]
```

### Figure 20.14 (p. 264, PDF 287) — Segregando a Interface de ScheduledJob (Interface Enxugada)
- **O que mostra:** Diagrama UML onde `StandardJobController (+ StandardJobController(ScheduledJob), + run(), + pause(), + resume(), + isRunning())` realiza `«interface» JobController` e delega a um `ScheduledJob` enxugado (que NÃO declara mais `run`, `pause`, `resume` nem `isRunning`!).
- **Como ler:** Compare a direção da seta com a Figura 20.12: a delegação inverteu de `ScheduledJob -> JobController` para `StandardJobController -> ScheduledJob`, encolhendo de fato a interface pública de `ScheduledJob`!
- **Insight:** Inverter a delegação atrás de uma interface ISP dá mais trabalho (exige testes nos clientes), mas é o que realmente enxuga uma interface legada inchada.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-20-14.svg

```text
<<interface>> JobController
       ^
       : (implements)
[StandardJobController(ScheduledJob)] ---> [ScheduledJob (without run/pause/resume/isRunning!)]
```
