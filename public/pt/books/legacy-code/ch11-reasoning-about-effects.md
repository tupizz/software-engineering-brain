# WELC Capítulo 11: Preciso Fazer uma Mudança. Quais Métodos Devo Testar?

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 151–172 (PDF 174–195)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch11-reasoning-about-effects
- **Cobertura do Ledger:** 19 extracted, 0 merged, 0 skipped (19/19 accounted; pending Step 4 blind exam)

> **Resumo direto:** Em código legado emaranhado, testar apenas o método editado deixa passar efeitos colaterais silenciosos rio abaixo. Esboços de Efeito (Effect Sketches) — grafos leves de ovais e setas rastreando como mutações se propagam para retornos, parâmetros modificados e dados estáticos/globais — permitem raciocinar para frente a partir dos pontos de mudança até superfícies observáveis de teste. Dominar firewalls e brechas da linguagem (imutabilidade e escopo de pacote em Java, const vs. mutable em C++), eliminar pequenas duplicações para simplificar grafos de efeito e priorizar cobertura de testes sobre encapsulamento puro transformam palpites em posicionamento determinístico de testes.

## §11.1 · Esboços de Efeito e Raciocínio Regressivo vs. Progressivo (`CppClass` / `ClassReader` e `InMemoryDirectory` / `Element`, Figuras 11.1–11.10) (pp. 151–163)

> **Ideia simples:** Toda mudança funcional produz uma cadeia de efeitos (como alterar `SCALE_FACTOR` de 3 para 4 em `getBalancePoint()`). Em vez de testar no escuro, desenhe um Esboço de Efeito — uma bolha para cada variável ou retorno de método que pode mudar, ligada por setas de causa para efeito. Depuração raciocina para trás dos sintomas até as causas (`CppClass` -> `ClassReader`), enquanto testes de caracterização raciocinam para frente dos pontos de mudança até métodos observáveis (`InMemoryDirectory.generateIndex` e `addElement` -> `elements` -> `getElementCount` e `getElement` + `Element.getText`), sempre checando superclasses e subclasses.

**Cadeias de Efeitos e Desejo de Suporte na IDE (pp. 151–152):** Alterar `const int SCALE_FACTOR = 3;` para `4` em `getBalancePoint()` em C# muda seu retorno, seus chamadores e assim por diante até uma fronteira do sistema — deixando intocado o código que não o chama. No quadro **IDE Support for Effect Analysis** (p. 152), Feathers sonha com um atalho na IDE que liste todas as variáveis e métodos impactados; sem essa ferramenta, o raciocínio manual de efeitos é uma habilidade muito treinável.

**Construindo Esboços de Efeito (`CppClass` e `ClassReader`, Figuras 11.1–11.4, pp. 152–157):** Conhecimento de domínio não é pré-requisito para analisar efeitos. Em `CppClass(String name, List declarations)` em Java, o que pode mudar *após* a construção e alterar retornos? Dois fatores: (1) alterar a lista `declarations` (mantida por referência), e (2) modificar ou trocar qualquer `Declaration` dentro dela — afetando `getDeclarationCount`, `getDeclaration` e `getInterface` (Figs. 11.1–11.4). Crucialmente, **`getName()` NÃO é afetado porque `String` em Java é imutável** (p. 153)! Esboços de efeito quase não têm sintaxe: uma bolha para cada variável ou método cujo retorno pode mudar e setas de causa para efeito. Bom software transforma efeitos externos complexos na soma de esboços internos simples (p. 155). Olhar `ClassReader` (`parse`, `matchVirtualDeclaration`) prova que `declarations` e seus `Declaration`/`Token` imutáveis só são preenchidos *antes* de instanciar `CppClass`, permitindo marcar referências como `final`.

**Invertendo para Raciocínio Progressivo (`InMemoryDirectory` e `Element`, Figuras 11.5–11.10, pp. 157–163):** Depurar raciocina **para trás** (problema -> origem); testar legado raciocina **para frente** (ponto de mudança -> efeitos observáveis). Em `InMemoryDirectory`, chamar `generateIndex()` duas vezes cria dois elementos `index` (o segundo lista o primeiro!). Para mover a manutenção do índice para `addElement()`, trace para frente a partir de `generateIndex` e `addElement`: ambos alteram `elements`, que alimenta `getElementCount` e `getElement` (Figs. 11.5–11.8; `elements` não aponta de volta para `addElement` porque `addElement` age igual independentemente do conteúdo de `elements`). Sempre verifique **superclasses e subclasses** (quadro p. 161): campos públicos, protegidos ou package-scoped podem ser alterados por subclasses (seguro aqui pois `elements` é `private`). Por fim, trace pelo colaborador `Element` (Figs. 11.9–11.10): `generateIndex` cria `newElement` e chama `newElement.addText` -> `newElement` e `newElement.text` -> `elements`, provando que `getElementCount()`, `getElement()` e `element.getText()` cobrem todos os efeitos.

### Princípio: Trace Efeitos para Frente a Partir de Cada Ponto de Mudança com Esboços de Efeito Leves Antes de Escolher Quais Métodos Testar
- **Regra:** Desenhe bolhas para cada método alterado, campo modificado, estado de colaborador e consulta impactada — verificando superclasses e subclasses — para cobrir cada ponto observável rio abaixo.
- **Por que vale:** Visualizar o fluxo de efeitos evita pontos cegos onde uma edição localizada quebra um getter ou colaborador aparentemente distante.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Ilustra cadeias de efeitos com C# `getBalancePoint()` (`SCALE_FACTOR` 3 -> 4) e o quadro 'IDE Support for Effect Analysis' (pp. 151–152).
- Percorre Java `CppClass` (imutabilidade de `String` exclui `getName()`), `ClassReader` e as Figuras 11.1–11.4 (pp. 152–157).
- Percorre raciocínio progressivo em `InMemoryDirectory` e `Element` (Figuras 11.5–11.10) mais o quadro de verificação de superclasses e subclasses (pp. 157–163).

**Inferência:**
- Como Esboços de Efeito não exigem conhecimento prévio de domínio — apenas rastreamento sintático de fluxo de dados — engenheiros recém-chegados a um módulo legado podem usá-los já no primeiro dia.

*O esquema abaixo resume exatamente o rastreamento progressivo de `InMemoryDirectory` + `Element` nas Figuras 11.5–11.10 (pp. 157–163) de Feathers.*

### Exemplo Prático (Criado): Esboço de Efeito Progressivo de `InMemoryDirectory` e `Element` (Figuras 11.5–11.10, pp. 157–163)
- **Cenário:** Mover a geração do índice de `generateIndex()` para `addElement()` em `InMemoryDirectory` sem quebrar clientes existentes.
- **Implementação:** Trace dos pontos de mudança `generateIndex` e `addElement` -> `newElement` (`creates` + `addText` -> `newElement.text`) -> `elements` -> leitores observáveis `getElementCount()`, `getElement(name)` e `element.getText()`, confirmando que `elements` é `private` e protegido de subclasses.

```text
Change points: generateIndex(), addElement()
   |--creates--> newElement <-- newElement.addText() --> newElement.text
   |--> elements (private; 0 subclass access)
           |--> getElementCount()
           |--> getElement(name) --> element.getText()
=> Write characterization tests asserting getElementCount() & getElement("index").getText()!
```

- **Resultado:** Fornece pontos exatos e mínimos de sensoriamento que capturam qualquer regressão ao migrar a criação do índice para `addElement()`.

### Como Aplicar
1. Circule cada método que pretende modificar (seus pontos de mudança).
2. Desenhe bolhas para cada campo, valor retornado e objeto colaborador que esses métodos criam ou alteram.
3. Continue desenhando setas para frente até alcançar métodos públicos de leitura ou fronteiras externas, checando superclasses e subclasses para estado não privado.
4. Escreva testes de caracterização nos pontos observáveis encontrados antes de editar.
- **Onde usar:** Classes legadas desconhecidas ou emaranhadas antes de escrever testes de caracterização ou refatorar transições de estado.
- **Quando NÃO usar:** Não perca tempo tentando formalizar notação UML — esboços de efeito são ferramentas deliberadamente informais de papel/quadro.
- **Verificação:** Toda variável ou colaborador modificado pela edição planejada possui caminho rastreado até pelo menos uma asserção de teste.

### Trade-Offs e Erros Comuns
- **Desenhar esboços de efeito rápido no papel vs. rastrear código emaranhado só de cabeça?** Esboços no papel levam 3 minutos e expõem imediatamente getters esquecidos, mutações em colaboradores e caminhos duplicados que a memória de trabalho perde em classes complexas.
- [Erro comum] Testar apenas o método editado ignorando outros getters públicos que leem o mesmo campo modificado.
- [Erro comum] Esquecer de checar superclasses e subclasses ao rastrear campos não privados.

### Links
- [extends] **legacy-code/many-changes-pinch-points**: O Capítulo 12 constrói diretamente sobre os Esboços de Efeito do Capítulo 11 para identificar Pontos de Interceptação e Pinch Points entre várias classes.

- **Termos de busca:** Effect Sketch Reasoning About Effects Reasoning Forward getBalancePoint SCALE_FACTOR IDE Support CppClass ClassReader String immutable InMemoryDirectory Element generateIndex addElement getElementCount getElement superclass subclass

---

## §11.2 · 3 Canais de Propagação, Heurística de 6 Passos, Firewalls e Brechas de Linguagem (Escopo de Pacote, `const`/`mutable` C++), Simplificação (`Fig. 11.13`) e Encapsulamento vs. Cobertura (pp. 163–171)

> **Ideia simples:** Efeitos propagam-se de três formas básicas: (1) valores retornados usados por chamadores, (2) mutação de objetos passados como parâmetros (referências por valor em Java/C#; barradas por `const` em C++) e (3) modificação de dados estáticos/globais (a mais sorrateira, invisível na assinatura!). Siga a heurística de 6 passos de Feathers, conheça os firewalls e brechas da linguagem (Java `private` vs. escopo de pacote em `Coordinate`; C++ `const` furado por `mutable` em `PolarCoordinate`), observe normas 'mas isso seria estúpido', remova pequenas duplicações para simplificar esboços (`CppClass.getInterface` chamando `getDeclaration`) e priorize cobertura de testes quando houver conflito com encapsulamento rígido.

**3 Canais Básicos de Propagação e Heurística de 6 Passos (pp. 163–165):** Efeitos se propagam por: (1) **valores retornados** usados por chamadores; (2) **modificação de objetos passados como parâmetros** (Java/C# passam referências por valor, permitindo mutação; `const` em C++ bloqueia); e (3) **modificação de dados estáticos ou globais** — o canal **mais sorrateiro**, ilustrado por `View.getCurrentDisplay().addText(newText);` dentro de `Element.addText` (invisível na assinatura — *'Ocultamento de informação é ótimo, exceto quando é informação de que precisamos'*). Linguagens orientadas a aspectos adicionam **aspectos**. A **heurística de 6 passos** (p. 165):
1. Identifique um método que vai mudar.
2. Se tiver retorno, olhe seus chamadores.
3. Veja se modifica valores; se sim, olhe métodos que usam esses valores e os que usam esses métodos.
4. Verifique superclasses e subclasses que possam usar essas variáveis de instância e métodos.
5. Olhe os parâmetros — veja se eles ou objetos retornados por eles são usados pelo código a mudar.
6. Procure variáveis globais e dados estáticos modificados em qualquer dos métodos identificados.

**Domínio da Linguagem como Ferramenta Principal — Firewalls e Brechas (pp. 165–167):** Toda linguagem possui 'firewalls' de propagação — e brechas sutis. Em Java **`Coordinate`** (pp. 165–166), omitir `private` deixando `double x, y` em escopo de pacote abre os campos para acesso direto por qualquer classe ou subclasse do pacote (teste colocando `private` para o compilador confirmar!). Em C++ **`PolarCoordinate : public Coordinate`** (pp. 166–167), `double getRho() const;` parece somente leitura — **até você ver `protected: mutable double first, second;` na superclasse `Coordinate`**, que permite legalmente que métodos `const` alterem esses campos! **'Conheça sua linguagem.'**

**'Bondade Básica' e Estreitamento de Efeitos (pp. 167–168):** Bases saudáveis incorporam regras contextuais que eliminam paranoia — você imagina um efeito absurdo (como alterar `declarations` *depois* de passá-la a `CppClass`) e conclui: **'Não, isso seria estúpido.'** Código ruim não tem regras ou é cheio de exceções. Programar fica mais fácil conforme estreitamos efeitos (levado ao extremo em linguagens funcionais como **Scheme e Haskell**, mas totalmente aplicável em OO).

**Simplificando Esboços de Efeito (Figuras 11.11–11.13, pp. 168–171) e Quadro de Encapsulamento (p. 171):** Trocar o acesso direto `(Declaration)(declarations.get(indices[n]))` em `CppClass.getInterface()` por `getDeclaration(indices[n])` remove uma pequena duplicação e colapsa o grafo (`Fig. 11.11`/`11.12` -> `Fig. 11.13`): `any declaration in declarations` agora passa por `getDeclaration` até `getInterface`, fazendo testes de `getInterface` cobrirem `getDeclaration` automaticamente! No quadro **Effects and Encapsulation** (p. 171), Feathers admite que técnicas como `Parameterize Constructor` quebram encapsulamento e criam mais um caminho de efeito — **mas encapsulamento NÃO é um fim em si mesmo; é uma ferramenta de entendimento!** Quando encapsulamento e cobertura de testes conflitam, **Feathers prioriza cobertura de testes**, pois bons testes permitem raciocínio direto e ajudam a recuperar encapsulamento depois.

### Princípio: Audite Todos os 3 Canais de Propagação com Rigor de Linguagem, Colapse Caminhos Duplicados e Priorize Cobertura de Testes Sobre Encapsulamento Puro
- **Regra:** Execute a heurística de 6 passos em retornos, parâmetros mutáveis e estado estático/global; cheque brechas da linguagem (escopo de pacote, mutable C++); deduplicar acessores internos para reduzir endpoints; e aceite concessões temporárias de encapsulamento para conquistar cobertura de testes.
- **Por que vale:** Encapsulamento existe para facilitar o raciocínio; testes unitários explicativos oferecem poder de raciocínio executável ainda mais forte e criam a rede de segurança para restaurar encapsulamento limpo depois.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Enumera os 3 canais básicos de propagação (+ aspectos) e a heurística de 6 passos, ilustrando mutação estática/global sorrateira com `View.getCurrentDisplay().addText(newText)` (pp. 163–165).
- Contrasta `private` vs. escopo de pacote em Java (`Coordinate`) e métodos `const` vs. `protected: mutable double first, second` em C++ (`PolarCoordinate`) (pp. 165–167).
- Introduz 'bondade básica' ('Não, isso seria estúpido') e estreitamento de efeitos em linguagens funcionais (Scheme, Haskell) (pp. 167–168).
- Demonstra simplificar o esboço de `CppClass` delegando `getInterface()` -> `getDeclaration()` (Figuras 11.11–11.13) e apresenta o quadro 'Effects and Encapsulation' ('Encapsulamento não é um fim em si mesmo; é uma ferramenta para entendimento') (pp. 168–171).

**Inferência:**
- Tratar campos package-private ou membros `mutable` em C++ como suspeitos até o compilador provar o contrário evita que efeitos colaterais sutis escapem dos testes de caracterização.

*O código reproduz exatamente a simplificação `CppClass.getInterface()` -> `getDeclaration()` da p. 169 (Figuras 11.12 -> 11.13) de Feathers.*

### Exemplo Prático (Criado): Simplificando o Esboço de Efeito de `CppClass` Delegando `getInterface` para `getDeclaration` (Figuras 11.12 -> 11.13, pp. 169–170)
- **Cenário:** Em `CppClass`, tanto `getInterface()` quanto `getDeclaration()` indexam `declarations.get(...)` separadamente, criando múltiplos caminhos independentes no esboço de efeito (Fig. 11.12).
- **Implementação:** Substitua `(Declaration)(declarations.get(indices[n]))` em `getInterface()` por `getDeclaration(indices[n])`. Agora `any declaration in declarations` flui por `getDeclaration` -> `getInterface` (Fig. 11.13), fazendo testes em `getInterface` exercitarem `getDeclaration` automaticamente.

```text
public String getInterface(String interfaceName, int[] indices) {
    String result = "class " + interfaceName + " {\npublic:\n";
    for (int n = 0; n < indices.length; n++) {
        Declaration virtualFunction = getDeclaration(indices[n]); // Reuses getDeclaration!
        result += "\t" + virtualFunction.asAbstract() + "\n";
    }
    result += "};\n";
    return result;
}
```

- **Resultado:** Remove duplicação sutil, estreita o grafo de efeitos e gera maior cobertura com menos testes.

### Como Aplicar
1. Siga a heurística de 6 passos: método editado -> chamadores do retorno -> campos modificados e leitores -> superclasses/subclasses -> parâmetros mutáveis -> estado estático/global.
2. Cheque brechas da linguagem: campos não privados/package-scoped em Java, campos `mutable` em métodos `const` C++ ou aspectos/interceptadores.
3. Procure pequenas duplicações (indexação direta duplicando um getter) cuja remoção colapsa o leque de efeitos.
4. Se quebrar uma dependência exigir relaxar encapsulamento temporariamente, priorize colocar a cobertura de testes primeiro.
- **Onde usar:** Sempre que mapear impacto em classes legadas desconhecidas em C++, Java ou C# com chamadas estáticas ocultas ou modificadores de acesso traiçoeiros.
- **Quando NÃO usar:** Não confie cegamente em `const` no C++ nem assuma que ninguém toca campos package-private em Java sem conferir declarações/compilação.
- **Verificação:** Todos os 3 canais de propagação (retorno, mutação de parâmetro, estático/global) e brechas da linguagem foram verificados antes de fechar a lista de testes.

### Trade-Offs e Erros Comuns
- **Encapsulamento estrito vs. cobertura de testes quando entram em conflito?** Feathers prioriza explicitamente cobertura de testes: encapsulamento é um meio para entendimento, e testes executáveis entregam entendimento direto hoje e protegem a refatoração rumo a melhor encapsulamento amanhã.
- [Erro comum] Assumir que um método `const` em C++ não tem efeitos colaterais sem checar campos `mutable` nas classes base.
- [Erro comum] Recusar `Parameterize Constructor` dizendo que 'quebra encapsulamento', deixando código legado crítico totalmente sem testes.

### Links
- [complements] **legacy-code/characterization-tests**: O Capítulo 13 mostra como escrever os testes de caracterização nos pontos exatos descobertos pelos esboços de efeito do Capítulo 11.

- **Termos de busca:** Effect Propagation 3 ways return values parameter mutation static global View.getCurrentDisplay 6-step heuristic aspects Coordinate package scope PolarCoordinate C++ const mutable Know your language that would be stupid Scheme Haskell Simplifying Effect Sketches getInterface getDeclaration Effects and Encapsulation

---

## Todas as 13 Figuras Inspecionadas (Redesenhos Originais)

### Figure 11.1 (p. 153, PDF 176) — declarations Impacta getDeclarationCount
- **O que mostra:** Esboço de efeito de duas bolhas com seta de `declarations` para `getDeclarationCount`.
- **Como ler:** Leia da esquerda para a direita: modificar a lista `declarations` (ex.: mudar o tamanho) altera o retorno de `getDeclarationCount()`.
- **Insight:** Um esboço de efeito começa com uma única seta de causa para efeito entre estado e um método observável.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-1.svg

```text
(declarations) ---> (getDeclarationCount)
```

### Figure 11.2 (p. 154, PDF 177) — declarations e Seus Objetos Impactam getDeclaration
- **O que mostra:** Esboço de efeito de três bolhas onde tanto `declarations` quanto `any declaration in declarations` apontam para `getDeclaration` (nota: a legenda original do livro tinha um pequeno erro gráfico citando 'getDeclarationCount', mas a bolha do diagrama lê explicitamente `getDeclaration`).
- **Como ler:** Tanto mudanças na lista quanto mutações em objetos `Declaration` individuais alteram `getDeclaration(int)`.
- **Insight:** Referências a coleções introduzem DUAS fontes distintas de efeito: o contêiner em si e os elementos mutáveis dentro dele.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-2.svg

```text
(declarations) ----------------+
                               +---> (getDeclaration)
(any declaration in list) -----+
```

### Figure 11.3 (p. 154, PDF 177) — Fatores Que Afetam getInterface
- **O que mostra:** Esboço de efeito de três bolhas onde tanto `declarations` quanto `any declaration in declarations` apontam para `getInterface`.
- **Como ler:** Siga ambas as setas até `getInterface`: ele lê elementos por índice em `declarations` e chama `virtualFunction.asAbstract()` em cada um.
- **Insight:** Métodos formatadores de alto nível acumulam efeitos de toda coleção e objeto que percorrem.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-3.svg

```text
(declarations) ----------------+
                               +---> (getInterface)
(any declaration in list) -----+
```

### Figure 11.4 (p. 155, PDF 178) — Esboço de Efeito Combinado para CppClass
- **O que mostra:** Esboço unificado de 5 bolhas mostrando `declarations` apontando para `getDeclarationCount`, `getInterface` e `getDeclaration`, enquanto `any declaration in declarations` aponta para `getInterface` e `getDeclaration` (`getName` não aparece pois `String` Java é imutável).
- **Como ler:** Observe as cinco setas se abrindo de duas fontes de dados para três métodos de leitura — e note a ausência total de `getName()`.
- **Insight:** Combinar esboços por método revela a topologia completa de efeitos da classe — e expõe ramificações que podem ser simplificadas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-4.svg

```text
(declarations) --------+---> (getDeclarationCount)
                       +---> (getInterface) <----+--- (any declaration in declarations)
                       +---> (getDeclaration) <--+
```

### Figure 11.5 (p. 159, PDF 182) — generateIndex Afeta elements
- **O que mostra:** Esboço progressivo de duas bolhas mostrando `generateIndex` apontando para `elements`.
- **Como ler:** Comece pelo ponto de mudança planejado (`generateIndex`) e trace o primeiro estado modificado (`elements`).
- **Insight:** O raciocínio progressivo sempre começa no ponto de mudança e não no sintoma.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-5.svg

```text
(generateIndex) ---> (elements)
```

### Figure 11.6 (p. 160, PDF 183) — Efeitos Posteriores de Mudanças em generateIndex
- **O que mostra:** Esboço progressivo de quatro bolhas mostrando `generateIndex` -> `elements` ramificando para `getElementCount` e `getElement`.
- **Como ler:** Siga `elements` até todo método cujo comportamento observável depende dela (excluindo `addElement`, cujo comportamento não muda com o conteúdo de `elements`).
- **Insight:** Rastrear o estado para fora revela cada consulta pública capaz de detectar regressões da edição.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-6.svg

```text
(generateIndex) ---> (elements) -+--> (getElementCount)
                                 +--> (getElement)
```

### Figure 11.7 (p. 160, PDF 183) — addElement Afeta elements
- **O que mostra:** Esboço progressivo de duas bolhas mostrando o segundo ponto de mudança `addElement` apontando para `elements`.
- **Como ler:** Como vamos alterar tanto `generateIndex` quanto `addElement`, precisamos rastrear a partir de `addElement` também.
- **Insight:** Todo ponto de mudança distinto precisa do próprio rastreamento progressivo antes de unificar o esboço.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-7.svg

```text
(addElement) ---> (elements)
```

### Figure 11.8 (p. 161, PDF 184) — Esboço de Efeito da Classe InMemoryDirectory
- **O que mostra:** Esboço completo em gravata-borboleta de 5 bolhas para `InMemoryDirectory`: `addElement` e `generateIndex` convergem em `elements`, que se abre para `getElementCount` e `getElement`.
- **Como ler:** Note que `elements` fica no centro da gravata-borboleta, e `getElementCount`/`getElement` são as únicas superfícies externas de sensoriamento em `InMemoryDirectory`.
- **Insight:** Testar via `getElementCount` e `getElement` cobre todos os efeitos internos de modificar tanto `addElement` quanto `generateIndex`.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-8.svg

```text
(addElement) ----+                  +--> (getElementCount)
                 +--> (elements) ---+
(generateIndex) -+                  +--> (getElement)
```

### Figure 11.9 (p. 162, PDF 185) — Efeitos Através da Classe Element
- **O que mostra:** Esboço de 4 bolhas mostrando `generateIndex` (`creates`) -> `newElement`, `generateIndex` -> `newElement.addText` e `newElement.addText` -> `newElement` e `newElement.text`.
- **Como ler:** Trace criação e mutação separadamente: `generateIndex` constrói `newElement` e depois altera seu `text` via `addText`.
- **Insight:** Esboços de efeito devem seguir objetos colaboradores (`Element`) para que testes também validem o estado interno deles (`element.getText()`).
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-9.svg

```text
(generateIndex) --creates--> (newElement) <-- (newElement.addText) --> (newElement.text)
       \_______________________________________^
```

### Figure 11.10 (p. 163, PDF 186) — generateIndex Afetando o Estado de Element e a Coleção elements
- **O que mostra:** Esboço de cinco bolhas estendendo a Figura 11.9 com uma seta adicional de `generateIndex` para `elements`.
- **Como ler:** Veja como `generateIndex` preenche `newElement.text` e insere `newElement` em `elements`, fazendo `getElement("index").getText()` sensoriar toda a cadeia.
- **Insight:** Combinar esboços internos e de colaboradores aponta exatamente a cadeia de getters (`getElement().getText()`) necessária para sensoriamento completo.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-10.svg

```text
(generateIndex) --creates--> (newElement) <-- (newElement.addText) --> (newElement.text)
       |_______________________________^
       +---> (elements)
```

### Figure 11.11 (p. 169, PDF 192) — Esboço de Efeito para CppClass (Antes da Simplificação)
- **O que mostra:** Retoma o esboço de 5 bolhas de `CppClass` mostrando ramificação direta de `any declaration in declarations` para AMBOS `getInterface` e `getDeclaration`.
- **Como ler:** Observe as duas setas verdes saindo de `any declaration in declarations`: testar só `getInterface` deixaria `getDeclaration` sem exercício.
- **Insight:** Acesso duplicado a dados produz ramificação desnecessária nos esboços de efeito, inflando o número de testes separados necessários.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-11.svg

```text
(declarations) ---> {getDeclarationCount, getInterface, getDeclaration}
(any declaration) ---> {getInterface, getDeclaration}
```

### Figure 11.12 (p. 170, PDF 193) — Esboço de Efeito para CppClass (Referência de Comparação)
- **O que mostra:** Esboço de referência colocado imediatamente acima da Figura 11.13 na p. 170 mostrando `getInterface` lendo diretamente `any declaration in declarations`.
- **Como ler:** Compare as setas verdes diretamente com a Figura 11.13 abaixo para ver como uma linha de deduplicação transforma o grafo.
- **Insight:** Esboços lado a lado tornam melhorias sutis de refatoração interna em simplificação topológica visível.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-12.svg

```text
(any declaration) ---> (getInterface)
(any declaration) ---> (getDeclaration)  [before]
```

### Figure 11.13 (p. 170, PDF 193) — Esboço de Efeito para CppClass Alterado (Simplificado)
- **O que mostra:** Esboço pós-refatoração de `CppClass`: `any declaration in declarations` aponta APENAS para `getDeclaration`, e uma seta dourada vertical sobe de `getDeclaration` para `getInterface` (pois `getInterface` agora chama `getDeclaration(indices[n])`).
- **Como ler:** Siga o caminho `any declaration` -> `getDeclaration` -> `getInterface`: exercitar `getInterface` agora cobre `getDeclaration` automaticamente.
- **Insight:** Remover pequenas duplicações colapsa endpoints de efeito, simplificando decisões de teste e adensando a cobertura.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-11-13.svg

```text
(declarations) ---> {getDeclarationCount, getInterface, getDeclaration}
(any declaration) ---> (getDeclaration) --delegates--> (getInterface)
```
