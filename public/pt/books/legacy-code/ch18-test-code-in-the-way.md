# WELC Capítulo 18: Meu Código de Teste Está no Caminho

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 227–230 (PDF 250–253)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch18-test-code-in-the-way
- **Cobertura do Ledger:** 2 extracted, 0 merged, 0 skipped (2/2 accounted; pending Step 4 blind exam)

> **Resumo direto:** Conforme suítes de testes unitários crescem, times sem convenções claras de nomes e pastas ficam soterrados confundindo código de produção com teste. Priorize ergonomia de navegação: nomeie testes com o sufixo `*Test` (para listas alfabéticas da IDE parearem cada classe ao lado do seu teste), use prefixo `Fake*` para colaboradores falsos e `Testing*` para subclasses de teste agrupando cada categoria com clareza, e mantenha testes no mesmo diretório da produção salvo restrições reais de tamanho de deploy (usando árvores paralelas como `source/` + `test/` em Java ou scripts de build para removê-los) — nunca separando apenas por motivo estético.

## §18.1 · Convenções de Nomenclatura de Classes (Sufixo `*Test`, Colaboradores `Fake*`, Subclasses `Testing*` e Ergonomia de Navegação Alfabética) (pp. 227–228)

> **Ideia simples:** Quando o código de teste parece estar 'no caminho', adote três convenções distintas otimizadas para listagens alfabéticas em IDEs e diretórios: (1) sufixo `*Test` (`DBEngineTest`, `CheckingAccountTest`) colocando cada classe de produção exatamente ao lado do seu teste; (2) prefixo `Fake*` (`FakeAccountOwner`, `FakeTransaction`) agrupando colaboradores falsos separados das classes principais; e (3) prefixo `Testing*` (`TestingCheckingAccount`, `TestingSavingsAccount`) agrupando subclasses de teste de Subclass and Override — priorizando ergonomia de navegação sobre dogma.

**Nomenclatura de Classes de Teste Unitário (Prefixo `Test*` vs. Sufixo `*Test`, p. 227):** Normalmente há ao menos uma classe de teste para cada classe trabalhada (ex.: `TestDBEngine` vs. `DBEngineTest` para `DBEngine`). Feathers prefere o **sufixo `Test`** porque, em IDEs e navegadores que ordenam classes alfabeticamente, **cada classe de produção fica exatamente ao lado da sua classe de teste**, facilitando a navegação.

**Colaboradores Fake (Prefixo `Fake*`, p. 227):** Classes fake criadas para colaboradores em um pacote ou diretório usam o **prefixo `Fake`**. A ordenação alfabética agrupa todos os fakes juntos e ligeiramente separados das classes principais (conveniente pois fakes frequentemente estendem classes de outros diretórios).

**Subclasses de Teste (Prefixo `Testing*`, pp. 227–228):** Uma **subclasse de teste** é escrita especificamente para testar uma classe quebrando dependências via **`Subclass and Override Method` (401)**. O **prefixo `Testing`** agrupa todas as subclasses de teste juntas na listagem alfabética.

**Exemplo Exato de 8 Classes do Pacote Contábil e Princípio da Ergonomia (p. 228):** Listagem alfabética em um pacote contábil pequeno:
- `CheckingAccount` e `CheckingAccountTest` (pareados lado a lado!)
- `FakeAccountOwner` e `FakeTransaction` (agrupados juntos!)
- `SavingsAccount` e `SavingsAccountTest` (pareados lado a lado!)
- `TestingCheckingAccount` e `TestingSavingsAccount` (agrupados juntos!)
Feathers enfatiza não ser **dogmático**: o que realmente importa é a **ergonomia** — quão fácil é ir e voltar entre classes de produção e seus testes.

### Princípio: Projete Convenções de Nomenclatura de Testes em Torno da Ergonomia de Navegação Alfabética (`*Test`, `Fake*`, `Testing*`)
- **Regra:** Pareie testes unitários ao lado das classes de produção com o sufixo `*Test`, agrupando dublês de teste sob `Fake*` e subclasses de Subclass-and-Override sob `Testing*`.
- **Por que vale:** Sufixos e prefixos distintos evitam confundir produção e teste à primeira vista e permitem que scripts de build filtrem classes de teste com precisão.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Compara `TestDBEngine` vs. `DBEngineTest` e explica por que o sufixo `Test` alinha cada classe ao lado do seu teste em ordem alfabética (p. 227).
- Recomenda prefixo `Fake*` para colaboradores fake e prefixo `Testing*` para subclasses de teste de `Subclass and Override Method` (pp. 227–228).
- Fornece a listagem exata de 8 classes do pacote contábil (`CheckingAccount`, `CheckingAccountTest`, `FakeAccountOwner`, `FakeTransaction`, `SavingsAccount`, `SavingsAccountTest`, `TestingCheckingAccount`, `TestingSavingsAccount`) e destaca a ergonomia de navegação (p. 228).

**Inferência:**
- Padrões consistentes `*Test` / `Fake*` / `Testing*` viabilizam diretamente a remoção por script de build da Seção 18.2 sem listas manuais frágeis.

*A listagem reproduz exatamente o pacote contábil de 8 classes da p. 228 de Feathers.*

### Exemplo Prático (Criado): Layout Alfabético de Pacote para um Pequeno Módulo Contábil (p. 228)
- **Cenário:** Um pacote contábil contém duas classes de produção (`CheckingAccount`, `SavingsAccount`), duas classes de teste, dois fakes e duas subclasses de teste Subclass-and-Override.
- **Implementação:** Aplique sufixo `*Test` aos testes unitários, prefixo `Fake*` aos colaboradores fake e prefixo `Testing*` às subclasses de teste.

```text
accounting/
  CheckingAccount            <-- production class
  CheckingAccountTest        <-- paired immediately below!
  FakeAccountOwner           <-- fakes clustered together
  FakeTransaction
  SavingsAccount             <-- production class
  SavingsAccountTest         <-- paired immediately below!
  TestingCheckingAccount     <-- testing subclasses clustered together
  TestingSavingsAccount
```

- **Resultado:** Clareza visual imediata separando código de produção, testes, fakes e subclasses de teste sem pular entre diretórios.

### Como Aplicar
1. Adote o sufixo `*Test` para classes de teste unitário para que listagens alfabéticas pareiem cada classe ao seu teste.
2. Use prefixo `Fake*` em dublês de colaboradores para agrupá-los longe das classes principais de domínio.
3. Use prefixo `Testing*` em classes de Subclass-and-Override para identificá-las sem ambiguidade e facilitar remoção no build.
- **Onde usar:** Qualquer suíte de testes OO em crescimento em Java, C#, C++ ou TypeScript onde testes convivem com código de produção.
- **Quando NÃO usar:** Não misture sufixos ad-hoc conflitantes (`*UT`, `*Spec`, `*Mock`, `*Test2`) no mesmo módulo — consistência vence preferência pessoal.
- **Verificação:** Qualquer desenvolvedor distingue arquivos de produção, teste, fake e subclasse de teste em 1 segundo apenas pelo nome.

### Trade-Offs e Erros Comuns
- **Sufixo `*Test` (`DBEngineTest`) vs. prefixo `Test*` (`TestDBEngine`)?** O prefixo `Test*` agrupa todos os testes longe das classes de produção na ordem alfabética; o sufixo `*Test` coloca cada teste imediatamente ao lado da classe testada.
- [Erro comum] Nomear fakes e subclasses de teste de forma ambígua (`MockCheckingAccount`, `AccountHelper`) levando colegas a confundi-los com código de produção.
- [Erro comum] Impor convenções dogmaticamente mesmo quando prejudicam a ergonomia de navegação no editor.

### Links
- [complements] **legacy-code/class-into-test-harness**: Padroniza exatamente os nomes `Fake*` (`FakeConnection`, `FakeOriginationPermit`) e `Testing*` (`TestingPermitRepository`, `TestingFocusWidget`) usados no Capítulo 9.

- **Termos de busca:** Class Naming Conventions DBEngineTest TestDBEngine Test suffix Fake prefix Testing prefix testing subclass CheckingAccount CheckingAccountTest FakeAccountOwner FakeTransaction SavingsAccount SavingsAccountTest TestingCheckingAccount TestingSavingsAccount ergonomics

---

## §18.2 · Localização de Testes: Mesmo Diretório vs. Árvores Paralelas (`source/` e `test/`), Tamanho de Deploy, Remoção no Build e o Imposto de Navegação (pp. 228–229)

> **Ideia simples:** Colocar código de teste no mesmo diretório do código de produção é o padrão mais fácil. Separe-os APENAS por uma restrição real — principalmente tamanho de deploy em produtos comerciais nas máquinas dos clientes (enquanto servidores sob seu controle costumam tolerar ~2x o tamanho dos binários). Java permite árvores paralelas (`source/com/orderprocessing/dailyorders` e `test/com/orderprocessing/dailyorders`) unificadas na mesma visão lógica pela IDE, mas em outras linguagens subir e descer árvores separadas impõe um 'imposto de navegação' que faz pessoas pararem de escrever testes. Outra opção é manter tudo junto e remover testes via scripts de build — e NUNCA separar só por estética!

**Mesmo Diretório como Padrão e Restrições de Tamanho de Deploy (p. 228):** Manter testes junto dos arquivos de produção nos mesmos diretórios é geralmente a estrutura mais simples. O principal motivo legítimo para reconsiderar é **tamanho de deploy**: em uma aplicação servidora sob seu controle, tolerar cerca do **dobro do tamanho de binários** (produção + testes) costuma ser aceitável; já em um **produto comercial instalado no computador de clientes**, dobrar o pacote pode ser inviável.

**Vantagem das Árvores Paralelas de Pacote em Java (p. 229):** Em Java, um mesmo pacote pode abranger duas árvores paralelas:
- `source/com/orderprocessing/dailyorders`
- `test/com/orderprocessing/dailyorders`
Classes de produção e teste continuam no mesmo pacote lógico (mantendo acesso package-private), e muitas IDEs exibem ambos os diretórios mesclados em uma única visão — zerando o atrito de navegação.

**O Imposto de Navegação e a Alternativa de Remoção via Build (p. 229):** Em linguagens/ambientes sem visão mesclada na IDE, subir e descer árvores separadas para alternar entre código e teste **'é como pagar um imposto enquanto trabalha. As pessoas simplesmente param de escrever testes e o trabalho fica mais lento.'** Alternativa limpa: **mantenha produção e testes no mesmo diretório e use scripts ou configurações de build + convenções de nomes (`*Test`, `Fake*`, `Testing*`) para excluir o código de teste do deploy**.

**Alerta Contra Separação Estética (p. 229):** Acima de tudo, separe testes e produção **somente por um bom motivo técnico**, NUNCA apenas por **motivos estéticos** ('não suportar ver testes junto com produção'). Navegação dolorosa dura para sempre, enquanto ter testes ao lado da produção logo parece totalmente normal.

### Princípio: Mantenha Testes Junto ao Código de Produção Salvo Restrição Real de Tamanho de Deploy — e Nunca Pague Imposto de Navegação por Estética
- **Regra:** Use o mesmo diretório por padrão (removendo `*Test`/`Fake*`/`Testing*` no build se tamanho de deploy importar), ou adote árvores paralelas apenas quando a linguagem/IDE mesclá-las transparentemente (ex.: `source/` + `test/` em Java).
- **Por que vale:** Cada salto extra de pastas entre código e teste funciona como um imposto comportamental que silenciosamente mata a escrita de testes no time.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Contrasta deploys em servidores controlados (tolerando ~2x tamanho de binários) vs. produtos comerciais nas máquinas dos clientes (p. 228).
- Mostra exatamente a árvore paralela de pacote Java (`source/com/orderprocessing/dailyorders` e `test/com/orderprocessing/dailyorders`) mesclada por IDEs (p. 229).
- Alerta sobre o 'imposto' de navegação que faz pessoas pararem de testar, sugere mesmo diretório + remoção por script de build e condena separação puramente estética (p. 229).

**Inferência:**
- Ecossistemas modernos de JS/TS/Go/Rust (`foo.ts` + `foo.test.ts`, `foo.go` + `foo_test.go`) convergiram exatamente para a filosofia de mesmo diretório + remoção no build de Feathers.

*A árvore reproduz exatamente o layout paralelo `dailyorders` em Java da p. 229 de Feathers junto da alternativa de mesmo diretório com strip no build.*

### Exemplo Prático (Criado): Árvore Paralela de Pacote Java (`source/` + `test/`) vs. Remoção no Build no Mesmo Diretório (p. 229)
- **Cenário:** Um produto comercial Java/C++ não pode entregar binários com o dobro do tamanho contendo testes nas máquinas dos clientes.
- **Implementação:** Em Java (com visão unificada de pacote na IDE), divida `source/com/orderprocessing/dailyorders` e `test/com/orderprocessing/dailyorders`. Em C++/outras linguagens sem visão unificada, mantenha testes no mesmo diretório e exclua `*Test`, `Fake*` e `Testing*` nos scripts de build de release.

```text
Option A (Java parallel package tree — 1 logical package, merged IDE view):
  source/com/orderprocessing/dailyorders/OrderProcessor.java
  test/com/orderprocessing/dailyorders/OrderProcessorTest.java

Option B (C++/non-merged IDEs — zero navigation tax + clean release):
  dailyorders/OrderProcessor.cpp + OrderProcessorTest.cpp + FakeDB.h
  Release build script excludes: *Test.*, Fake*.*, Testing*.*
```

- **Resultado:** Mantém artefatos de release enxutos sem impor imposto diário de navegação que desestimula testes.

### Como Aplicar
1. Comece com testes no mesmo diretório do código de produção para ter atrito zero de navegação.
2. Avalie se o tamanho do binário de deploy é uma restrição real (produto comercial/embarcado vs. servidor próprio).
3. Se testes precisarem sair do deploy, use scripts de build filtrando `*Test`/`Fake*`/`Testing*` ou — apenas quando a IDE unificar a visão — árvores paralelas de pacotes.
- **Onde usar:** Estruturar qualquer base legada conforme sua primeira suíte de testes cresce além de poucos arquivos.
- **Quando NÃO usar:** Nunca mova testes para uma árvore distante apenas porque ver testes ao lado de produção parece 'bagunçado'.
- **Verificação:** Alternar entre qualquer classe de produção e seu teste unitário leva 1 clique/atalho, e builds de release respeitam limites de tamanho.

### Trade-Offs e Erros Comuns
- **Mesmo diretório (+ remoção no build) vs. árvore `test/` separada?** Mesmo diretório elimina imposto de navegação em todas as ferramentas e linguagens (exigindo regra simples de exclusão no build); árvores `test/` separadas isolam binários facilmente mas derrubam velocidade de testes se a IDE não unificá-las.
- [Erro comum] Separar testes e produção em árvores distantes apenas por estética em linguagem/IDE sem visão unificada.
- [Erro comum] Deixar o atrito de navegação entre diretórios fazer desenvolvedores pararem silenciosamente de escrever testes.

### Links
- [complements] **legacy-code/takes-forever-build-dependencies**: Explica diretamente o layout de pacotes mostrado na Figura 7.5 do Capítulo 7 (`OpportunityProcessing` contendo tanto `AddOpportunityFormHandler` quanto `AddOpportunityFormHandlerTest`).

- **Termos de busca:** Test Location same directory deployment size commercial product twice binary size Java parallel package source com orderprocessing dailyorders test com orderprocessing dailyorders navigation tax build scripts aesthetic reasons

---

## Todas as 0 Figuras Inspecionadas (Redesenhos Originais)
