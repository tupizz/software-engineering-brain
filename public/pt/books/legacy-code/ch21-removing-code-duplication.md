# WELC Capítulo 21: Estou Mudando o Mesmo Código em Todo Lugar

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 269–288 (PDF 292–311)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch21-removing-code-duplication
- **Verificação:** 9/10 (undefined) · Ledger 6/6 extracted

> **Resumo direto:** Duplicação obriga edições repetitivas e propensas a erro em toda a base legada — mas removê-la NÃO exige uma grande reengenharia. Trabalhando incrementalmente sob testes em dois comandos de protocolo de rede Java (`AddEmployeeCmd` e `LoginCommand`, Figs. 21.1–21.5), Feathers mostra como remover pequenas duplicações primeiro (`writeField`), extrair diferenças (`writeBody`, `getCommandChar`, `getBodySize`, `getFieldSize`) e generalizar via uma `List fields` faz emergir um design com **ortogonalidade** ('uma caixa grande com um botão por comportamento') que obedece naturalmente ao **Princípio Aberto/Fechado** de Bertrand Meyer (adicionando `AggregateCommand` por pura subclasse).

## §21.1 · Remoção de Duplicação em Pequenos Passos (`AddEmployeeCmd` e `LoginCommand` -> `Command`, Figs. 21.1–21.5), Decidindo Onde Começar e Extraindo Diferenças (pp. 269–283)

> **Ideia simples:** Não fique imaginando toda a hierarquia final antes de começar — garanta testes e remova pequenas duplicações primeiro, pois elas revelam padrões maiores. Partindo de `AddEmployeeCmd` e `LoginCommand` (Fig. 21.1), extraia `writeField`, suba-o para `Command` (Fig. 21.2), extraia diferenças (`writeBody`, `getCommandChar`, `getBodySize`, `getFieldSize`, Figs. 21.3–21.4) para colapsar métodos idênticos em `Command` e generalize com `protected List fields` até zerar a duplicação (Fig. 21.5).

**Duplicação em Legado e o Exemplo de Rede em Java (Figura 21.1, pp. 269–272):** Remover duplicação NÃO exige reengenharia nem rearquitetura; faz-se em pequenos passos durante o trabalho normal. Feathers analisa dois comandos Java que enviam pacotes binários: `AddEmployeeCmd` (`name`, `address`, `city`, `state`, `yearlySalary`; `commandChar = {0x02}`) e `LoginCommand` (`userName`, `passwd`; `commandChar = {0x01}`). Ambos duplicam constantes estáticas `header = {(byte)0xde, (byte)0xad}`, `footer = {(byte)0xbe, (byte)0xef}`, `SIZE_LENGTH = 1`, `CMD_BYTE_LENGTH = 1`, escritas terminadas em nulo (`0x00`) e `getSize()`. Pré-requisito: **ter testes rodando** após cada pequeno passo.

**Quadro — Decidindo Onde Começar (`c()` -> `aa/bb` vs. `ab/ab`, p. 273):** Se tentar planejar tudo de antemão trava você, comece pequeno. Em `void c() { a(); a(); b(); a(); b(); b(); }`, tanto `aa(); b(); a(); bb();` quanto `a(); ab(); ab(); b();` melhoram o código e são reversíveis — escolha pelo **agrupamento cujo nome faça mais sentido no contexto** e **comece pelas duplicações menores** para enxergar as maiores.

**Colapso Passo a Passo em `Command` (Figuras 21.2–21.5, pp. 272–283):**
1. Extraia `writeField(OutputStream, String)` (bytes + `0x00`), crie a superclasse `Command` e suba `writeField` (**Fig. 21.2**).
2. **Regra em Destaque (p. 275):** *'Quando dois métodos parecem quase iguais, extraia as diferenças para outros métodos. Assim eles ficam exatamente iguais e você elimina um deles.'* Extraia `writeBody(OutputStream)` de ambos os `write()`.
3. Suba constantes compartilhadas (`header`, `footer`, `SIZE_LENGTH`, `CMD_BYTE_LENGTH`) para `Command`; troque `commandChar` por `protected abstract char[] getCommandChar();` (`0x02` vs. `0x01`); suba `write()` com `writeBody()` abstrato (**Fig. 21.3**). **Ponto de checagem logo após subir `write()` (p. 278):** Feathers destaca explicitamente que *'as únicas coisas que restam em cada subclasse são os métodos `getSize`, o método `getCommandChar` e os construtores'* (além dos campos e `writeBody` mostrados na Fig. 21.3).
4. Extraia o tamanho variável em `getBodySize()` abstrato e suba `getSize()` (**Fig. 21.4**).
5. Extraia `getFieldSize(String field)` (`field.getBytes().length + 1`) e suba para `Command`.
6. **Generalize com `protected List fields = new ArrayList();` (pp. 281–283):** Os construtores das subclasses apenas chamam `fields.add(...)`; `getBodySize()` e `writeBody()` iteram `fields` de forma idêntica e sobem para `Command` como `private` (**Fig. 21.5**), deixando `AddEmployeeCmd` e `LoginCommand` enxutíssimos.

### Princípio: Remova Pequenas Duplicações Primeiro e Extraia Diferenças Até Métodos Idênticos Colapsarem
- **Regra:** Sob proteção de testes, extraia microduplicações (`writeField`, `getFieldSize`) antes de grandes abstrações; sempre que dois métodos forem parecidos, extraia suas diferenças (`writeBody`, `getBodySize`, `getCommandChar`) para unificar o corpo idêntico.
- **Por que vale:** Extrações pequenas e reversíveis guiadas por bons nomes evitam paralisia de planejamento e revelam mecanicamente a estrutura compartilhada (`Command` + `fields`).

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre `AddEmployeeCmd` e `LoginCommand` (pp. 269–283, Figs. 21.1–21.5), incluindo constantes hexadecimais exatas (`0xde,0xad`, `0xbe,0xef`, `0x01`, `0x02`, `0x00`).
- Fornece o quadro 'Deciding Where to Start' (`aa/bb` vs. `ab/ab`, heurísticas de nome e começar pequeno, p. 273) e a regra de extrair diferenças (p. 275).
- Destaca logo após subir `write()` que as únicas coisas restantes em cada subclasse são `getSize`, `getCommandChar` e os construtores (além dos campos e `writeBody` da Fig. 21.3) (p. 278).

**Inferência:**
- A sequência mecânica descobre naturalmente o padrão Template Method (`Command.write` chamando `getCommandChar` e `writeBody`) sem precisar planejá-lo de antemão.

*O código reproduz exatamente a classe `Command` e as subclasses destiladas das pp. 281–283 de Feathers.*

### Exemplo Prático (Criado): Classe Base `Command` Destilada + `LoginCommand` Enxuto Após Remoção Zelosa de Duplicação (pp. 281–283)
- **Cenário:** `AddEmployeeCmd` e `LoginCommand` duplicavam cabeçalho/rodapé, escrita terminada em nulo e cálculo de tamanho.
- **Implementação:** Suba enquadramento, iteração de `fields`, `writeField`, `writeBody`, `getFieldSize`, `getBodySize`, `getSize` e `write` para `Command`, deixando nas subclasses só o construtor e `getCommandChar()`.

```text
public abstract class Command {
    private static final byte[] header = {(byte)0xde, (byte)0xad};
    private static final byte[] footer = {(byte)0xbe, (byte)0xef};
    protected List fields = new ArrayList();
    protected abstract char[] getCommandChar();
    private int getFieldSize(String f) { return f.getBytes().length + 1; }
    private void writeField(OutputStream out, String f) throws Exception { out.write(f.getBytes()); out.write(0x00); }
    public void write(OutputStream out) throws Exception { /* header, getSize(), getCommandChar(), writeBody(), footer */ }
}
public class LoginCommand extends Command {
    public LoginCommand(String userName, String passwd) { fields.add(userName); fields.add(passwd); }
    protected char[] getCommandChar() { return new char[] { 0x01 }; }
}
```

- **Resultado:** Elimina erros de copiar/colar no protocolo e reduz novas classes de comando a ~10 linhas.

### Como Aplicar
1. Garanta testes automatizados cobrindo as classes duplicadas antes de refatorar.
2. Remova microduplicações primeiro (`writeField`, `getFieldSize`), escolhendo agrupamentos pelo nome mais claro no contexto.
3. Sempre que dois métodos tiverem estrutura parecida, extraia diferenças em ganchos (`writeBody`, `getBodySize`, `getCommandChar`) e suba o template idêntico para a superclasse.
- **Onde usar:** Classes irmãs de comando, handler, serializador ou relatório editadas juntas a cada ajuste de protocolo ou formato.
- **Quando NÃO usar:** Não unifique dois trechos que só parecem iguais por coincidência quando representam conceitos de domínio sem relação que tendem a divergir.
- **Verificação:** Todas as constantes de protocolo e terminação nula vivem em um único lugar (`Command`), com todos os testes verdes após cada extração.

### Trade-Offs e Erros Comuns
- **Desenhar a hierarquia antes vs. remover pequenas duplicações de baixo para cima?** Desenho prévio gera paralisia e abstrações especulativas; começar por extrações pequenas (`writeField`) sob testes revela a hierarquia real de forma incremental e reversível.
- [Erro comum] Copiar e colar uma classe de comando existente para criar outro comando, multiplicando bugs de protocolo pela base.
- [Erro comum] Esperar um 'sprint mítico de reengenharia' em vez de remover duplicação aos poucos durante o trabalho diário.

### Links
- [relates-to] **legacy-code/adding-a-feature-tdd-difference**: Conecta-se diretamente à Programação por Diferença do Capítulo 8 (p. 101): criar subclasse para entregar rápido e depois remover duplicação refatorando.

- **Termos de busca:** duplication AddEmployeeCmd LoginCommand Command writeField writeBody getCommandChar getSize getBodySize getFieldSize fields List Deciding Where to Start aa bb ab extract differences Figure 21.1 21.2 21.3 21.4 21.5

---

## §21.2 · Manter Subclasses Finas vs. Quebra de Clientes, Consistência de Nomes (Abreviações), `AggregateCommand`, Ortogonalidade ('Botões') e Princípio Aberto/Fechado (pp. 284–287)

> **Ideia simples:** Não apague subclasses finas trocando por métodos estáticos (`Command.send` / `Command.SendLogin`) se isso jogar complexidade no cliente ou exigir alterar todos os chamadores — apenas renomeie `AddEmployeeCmd` -> `AddEmployeeCommand` por consistência (evitando abreviações inconsistentes como `Mgr`/`Mngr` que fazem errar >50% das vezes). Remover duplicação zelosamente produz **design emergente** e **ortogonalidade** ('um botão por comportamento' — `writeField`, `writeHeader`, `writeBody`, `writeFooter`), satisfazendo naturalmente o **Princípio Aberto/Fechado** de Bertrand Meyer até para um `AggregateCommand` (`0x03`) aninhado.

**Devemos Eliminar as Subclasses Minúsculas? (p. 284):** Com `AddEmployeeCmd` e `LoginCommand` reduzidas a cascas finas, Feathers avalia duas alternativas estáticas e rejeita AMBAS: (1) `Command.send(stream, 0x01, arguments)` obriga clientes a montar listas e decorar códigos hex (`0x01`); (2) `Command.SendAddEmployee(...)` / `Command.SendLogin(...)` exige reescrever todos os pontos que instanciam as classes. Manter as subclasses finas não custa nada e evita churn nos clientes!

**Consistência de Nomes e Quadro — Abreviações (p. 284):** Renomeie `AddEmployeeCmd` para **`AddEmployeeCommand`** para combinar com `LoginCommand`. Regra do quadro (p. 284): abreviações só são aceitáveis quando usadas de forma **completamente consistente em toda a base de código** (senão, evite abreviações completamente preferindo nomes inteiros como `AddEmployeeCommand`); abreviações inconsistentes sabotam o time — Feathers cita uma equipe que usava *manager/management* em quase toda classe variando entre `XXXXMgr` e `XXXXMngr`, fazendo o desenvolvedor **errar o sufixo mais de 50% das vezes** ao tentar adivinhar.

**Teste de Flexibilidade — Outros Tipos e `AggregateCommand` (p. 285):** Novos comandos agora apenas herdam de `Command` sem copiar/colar. Tipos não-string (como `int yearlySalary`) são convertidos no construtor da subclasse. Até um formato aninhado diferente — **`AggregateCommand`** (`commandChar = {0x03}`, `appendCommand(Command)`) — apenas herda de `Command` e sobrescreve `writeBody(OutputStream)` escrevendo `commands.getSize()` e cada `innerCommand.write(out)`!

**Ortogonalidade ('Caixa com Botões'), Design Emergente e Princípio Aberto/Fechado (pp. 285–287):**
- **Ortogonalidade = independência (p. 286):** Quando há **exatamente um lugar** para mudar um comportamento, o sistema vira uma **caixa grande com um botão exclusivo por comportamento** (mudar o terminador `0x00` para `0x01` ou duplo `0x00` altera APENAS `writeField`; extrair `writeHeader`, `writeBody`, `writeFooter` cria botões limpos de cabeçalho e rodapé).
- **Design Emergente (p. 286):** Quase tudo foi remoção mecânica de duplicação; o único ato criativo foi **dar nomes** (`field`, `body`), e o design ortogonal emergiu sozinho.
- **Quadro — Princípio Aberto/Fechado (p. 287):** Formulado por **Bertrand Meyer** — *código deve ser aberto para extensão e fechado para modificação.* Remover duplicação alinha o código legado naturalmente ao OCP (ligado a *Programming by Difference*, p. 101).

### Princípio: Deixe a Remoção Zelosa de Duplicação Destilar Designs Ortogonais ('Um Botão por Comportamento') Que Satisfazem o Princípio Aberto/Fechado
- **Regra:** Mantenha subclasses finas quando protegerem clientes de detalhes de protocolo, padronize abreviações inconsistentes (`AddEmployeeCommand`) e isole ganchos de propósito único (`writeHeader`, `writeBody`, `writeField`, `writeFooter`) para novas variantes (`AggregateCommand`) estenderem sem alterar a base.
- **Por que vale:** Ortogonalidade garante um único ponto de edição por mudança comportamental, eliminando shotgun surgery e tornando extensões seguras e rápidas.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Rejeita `Command.send(stream, 0x01, args)` e `Command.SendLogin(...)`, renomeia `AddEmployeeCmd` -> `AddEmployeeCommand` e conta o caso `XXXXMgr`/`XXXXMngr` (>50% de erro ao adivinhar) (p. 284).
- Demonstra `AggregateCommand` (`0x03`, sobrescrevendo `writeBody`, p. 285), define Ortogonalidade com a metáfora da 'caixa com botões' (`0x01` / duplo `0x00`, `writeHeader`/`writeBody`/`writeFooter`, pp. 285–287) e atribui o Princípio Aberto/Fechado a Bertrand Meyer (p. 287).
- Define a regra positiva para abreviações: se usadas, sejam completamente consistentes em toda a base de código — caso contrário evite abreviações preferindo nomes completos como `AddEmployeeCommand` (p. 284).

**Inferência:**
- Note que a ortogonalidade de 'um botão por comportamento' de Feathers é a face prática do DRY: remover duplicação concentra cada eixo de variação em um único método sobrescrevível.

*O código reproduz a extensão `AggregateCommand` (`0x03`) da p. 285 e a divisão ortogonal `writeHeader`/`writeBody`/`writeFooter` da p. 287.*

### Exemplo Prático (Criado): Extensão Aberta/Fechada via `AggregateCommand` (`0x03`) e Botões Ortogonais de `write()` (pp. 285–287)
- **Cenário:** Um novo requisito exige um comando composto que aninha comandos filhos no corpo binário sem alterar o enquadramento existente de `Command`.
- **Implementação:** Crie a subclasse `AggregateCommand` de `Command`, retorne `0x03` em `getCommandChar()` e sobrescreva `writeBody(OutputStream)` para emitir a contagem e delegar para `innerCommand.write(out)`.

```text
public class AggregateCommand extends Command {
    private List commands = new ArrayList();
    protected char[] getCommandChar() { return new char[] { 0x03 }; }
    public void appendCommand(Command c) { commands.add(c); }
    protected void writeBody(OutputStream out) throws Exception {
        out.write(commands.size());
        for (Iterator it = commands.iterator(); it.hasNext(); ) ((Command)it.next()).write(out);
    }
}
// Orthogonal Command.write() knobs (p. 287):
// writeHeader(out); writeBody(out); writeFooter(out);
```

- **Resultado:** Adiciona pacotes de comandos aninhados puramente por extensão sem tocar em `AddEmployeeCommand` nem `LoginCommand`.

### Como Aplicar
1. Avalie subclasses finas: mantenha-as se colapsar em fábricas estáticas expuser códigos mágicos ou quebrar chamadores.
2. Elimine abreviações inconsistentes entre classes irmãs (`AddEmployeeCmd` -> `AddEmployeeCommand`).
3. Valide a ortogonalidade com cenários 'e se?' (novo terminador, novo cabeçalho, `AggregateCommand` aninhado) — cada mudança deve exigir tocar em exatamente um botão.
- **Onde usar:** Após subir a estrutura compartilhada para uma classe base, ao validar extensibilidade e finalizar nomes.
- **Quando NÃO usar:** Não pré-construa 'botões' especulativos antes que duplicação real ou um cenário concreto de mudança os justifique.
- **Verificação:** Mudar o terminador de campo (`0x00` -> `0x01`) altera 1 método (`writeField`) e adicionar uma nova variante exige 0 edições nas classes irmãs.

### Trade-Offs e Erros Comuns
- **Manter subclasses finas de comando vs. substituí-las por métodos estáticos em `Command`?** Métodos estáticos ou vazam bytes mágicos aos clientes ou quebram todos os chamadores; manter subclasses finas preserva compatibilidade e extensão OCP natural.
- [Erro comum] Misturar abreviações inconsistentes (`Mgr` vs. `Mngr`, `Cmd` vs. `Command`) na mesma família de classes.
- [Erro comum] Apagar subclasses polimórficas limpas só porque ficaram pequenas após remover duplicação, causando churn nos clientes.

### Links
- [relates-to] **pragmatic-programmer/orthogonality**: Reforça os princípios de Ortogonalidade e DRY de O Programador Pragmático mostrando a ortogonalidade emergir mecanicamente da remoção de duplicação sob testes.

- **Termos de busca:** Command.send SendAddEmployee SendLogin AddEmployeeCommand Abbreviations Mgr Mngr 50 percent AggregateCommand 0x03 writeBody Orthogonality knobs big box 0x01 terminator writeHeader writeFooter emergent design Open/Closed Principle Bertrand Meyer

---

## Todas as 5 Figuras Inspecionadas (Redesenhos Originais)

### Figure 21.1 (p. 272, PDF 295) — AddEmployeeCmd e LoginCommand (Protocolo Duplicado)
- **O que mostra:** UML lado a lado de `AddEmployeeCmd` e `LoginCommand` antes da refatoração, mostrando constantes estáticas sublinhadas idênticas (`header`, `commandChar`, `footer`, `SIZE_LENGTH`, `CMD_BYTE_LENGTH`) e `getSize()` / `write(OutputStream)` duplicados.
- **Como ler:** Compare as constantes estáticas sublinhadas e assinaturas entre os dois cartões — quase toda a mecânica de protocolo está duplicada.
- **Insight:** Mesmo classes pequenas escondem duplicação sistêmica de protocolo que torna cada mudança arriscada.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-21-1.svg

```text
[AddEmployeeCmd: name..yearlySalary, static header/cmdChar/footer/SIZE_LENGTH/CMD_BYTE_LENGTH, getSize(), write()]
[LoginCommand:   userName, passwd,   static header/cmdChar/footer/SIZE_LENGTH/CMD_BYTE_LENGTH, getSize(), write()]
```

### Figure 21.2 (p. 274, PDF 297) — Hierarquia Command — Subindo writeField
- **O que mostra:** Hierarquia UML introduzindo `Command` (`# writeField(OutputStream, String)`) como superclasse de `AddEmployeeCmd` e `LoginCommand` (cada uma ainda com `+ write(OutputStream)`).
- **Como ler:** Siga as setas de herança até `Command`: apenas a menor unidade duplicada (`writeField`) subiu primeiro.
- **Insight:** Começar com um pequeno auxiliar (`writeField`) cria a âncora na superclasse necessária para unificar métodos maiores com segurança.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-21-2.svg

```text
           [Command: # writeField(OutputStream, String)]
                     ^                      ^
    [AddEmployeeCmd: +write()]   [LoginCommand: +write()]
```

### Figure 21.3 (p. 278, PDF 301) — Subindo write() via writeBody() Abstrato
- **O que mostra:** Hierarquia UML mostrando `Command` com `# writeField`, `# writeBody {abstract}` e `+ write`, enquanto ambas as subclasses implementam apenas `+ writeBody`.
- **Como ler:** Note que `write()` subiu das duas subclasses para `Command` assim que suas diferenças foram extraídas em `writeBody()`.
- **Insight:** Extrair a parte diferente (`writeBody`) torna dois métodos parecidos idênticos para eliminar um deles.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-21-3.svg

```text
  [Command: #writeField(), #writeBody() {abstract}, +write()]
                ^                              ^
  [AddEmployeeCmd: +writeBody()]  [LoginCommand: +writeBody()]
```

### Figure 21.4 (p. 280, PDF 303) — Subindo getSize() via getBodySize() Abstrato
- **O que mostra:** Hierarquia UML após extrair `getBodySize() : int {abstract}` e subir `+ getSize() : int` para `Command`, deixando nas subclasses apenas `# writeBody` e `# getBodySize`.
- **Como ler:** Compare com a Fig. 21.3: o cálculo fixo de tamanho agora vive exclusivamente em `Command.getSize()`.
- **Insight:** Repetir o ciclo 'extrair diferença -> subir corpo idêntico' encolhe as subclasses passo a passo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-21-4.svg

```text
  [Command: #writeField, #writeBody{abs}, #getBodySize{abs}, +getSize, +write]
                   ^                                        ^
  [AddEmployeeCmd: #writeBody, #getBodySize]  [LoginCommand: #writeBody, #getBodySize]
```

### Figure 21.5 (p. 283, PDF 306) — Hierarquia Command com Toda Duplicação Subida
- **O que mostra:** Hierarquia UML final onde `Command` concentra constantes de enquadramento, `fields : List`, `# getCommandChar() : byte[] {abstract}`, auxiliares privados (`writeField`, `writeBody`, `getFieldSize`, `getBodySize`, `getSize`) e `+ write`, enquanto subclasses guardam só construtores e `getCommandChar()`.
- **Como ler:** Cada operação do protocolo virou um 'botão' privado de propósito único em `Command`; subclasses apenas registram campos e retornam o byte do comando.
- **Insight:** Remoção zelosa de duplicação destila organicamente uma hierarquia ortogonal e Aberta/Fechada sem especulação arquitetural prévia.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-21-5.svg

```text
  [Command: static header/footer/SIZE/CMD, fields:List, #getCommandChar{abs}, -writeField/-writeBody/-getFieldSize/-getBodySize/-getSize, +write]
                      ^                                      ^
  [AddEmployeeCmd: #getCommandChar, ctor]    [LoginCommand: #getCommandChar, ctor]
```
