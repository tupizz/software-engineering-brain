# WELC Capítulo 23: Como Sei Que Não Estou Quebrando Nada?

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 309–318 (PDF 332–341)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch23-safe-editing-without-tests
- **Verificação:** 10/10 (undefined) · Ledger 4/4 extracted

> **Resumo direto:** Diferente de metal, madeira ou plástico, código nunca sofre fadiga — salvo um raio cósmico virando um bit, a ÚNICA forma de quebrar software é alguém editá-lo. Como as refatorações iniciais de quebra de dependência (Capítulo 25) ocorrem ANTES dos testes existirem, Feathers reúne cinco redutores de risco mecânicos e psicológicos: **Hyperaware Editing** (saber se cada tecla muda comportamento), **Single-Goal Editing** ('programar é a arte de fazer uma coisa de cada vez'), **Preserve Signatures** (disciplina exata de copiar/colar em 6 passos), **Lean on the Compiler** (conhecendo seu **ponto cego de herança**) e **Pair Programming** ('trabalhar em código legado é cirurgia, e médicos nunca operam sozinhos').

## §23.1 · Fragilidade do Código, Hyperaware Editing (Classificação de Teclas e Fluxo) e Single-Goal Editing ('Uma Coisa de Cada Vez') (pp. 309–312)

> **Ideia simples:** Código nunca desgasta — só nossas edições injetam falhas. Pratique **Hyperaware Editing** classificando cada tecla como preservadora de comportamento (comentário, espaço de formatação, literal morto) vs. alteradora (literal ativo, chamada de método), usando testes em menos de um segundo ou pareamento para entrar em estado de fluxo em vez de exaustão por medo. Combine com **Single-Goal Editing**: abandone o mito do 'programador superinteligente' equilibrando cinco edições simultâneas; anote descobertas secundárias no papel e siga o mantra — *'Programar é a arte de fazer uma coisa de cada vez.'*

**Código É um Material Estranho e Frágil (p. 309):** Materiais físicos (metal, madeira, plástico) sofrem fadiga com o uso; código intocado NUNCA quebra (salvo um **raio cósmico virando um bit** no disco). Humanos editando são a fonte primária de defeitos — e quebrar código é assustadoramente fácil (até poemas compilam no **Obfuscated C Code Contest `www.ioccc.org`**, ou uma tecla acionada pela capa de um livro que cai no teclado).

**Hyperaware Editing (p. 310):** Cada tecla pressionada cai em uma de duas categorias: **muda o comportamento** ou **não muda** (comentário = não; barra de espaço formatando = micro-refatoração; literal de string nunca chamado = não até a tecla que completa a chamada que o usa; literal numérico ativo = mudança funcional). Testes TDD em menos de um segundo e pareamento cultivam esse estado — Feathers até prevê **IDEs com testes disparados a cada tecla**! Crucialmente, hyperaware editing é um **estado de fluxo revigorante**, NÃO exaustivo — o que cansa de verdade é editar SEM feedback, com medo de quebrar o sistema silenciosamente.

**Single-Goal Editing e Julgamento Acima de Memória Bruta (pp. 311–312):** No início da carreira, Feathers admirava programadores 'superinteligentes' que guardavam sistemas inteiros na cabeça (ele mesmo decorou cantos obscuros de C++ e o **metamodelo UML** antes de ver quão inútil isso era). Hoje sabe que **julgamento** supera memória bruta. Tentar parecer gênio gera **thrashing multitarefa** — pular da feature para limpeza e para outro método enquanto o par grita como um jóquei/apostador *'Isso, corrige aquilo e depois faz isso!'*, gastando 3/4 do tempo consertando o que o primeiro 1/4 quebrou. Alternativa disciplinada: ao desviar para o método X, o par pergunta **'O que você está fazendo?'**, anota o **método X num papel** ao lado do computador e faz você concluir UMA coisa, rodar testes e só depois ir ao X. Mantra (p. 312): **'Programar é a arte de fazer uma coisa de cada vez.'**

### Princípio: Trate Cada Tecla Conscientemente e Comprometa-se Estritamente com Um Objetivo por Vez
- **Regra:** Classifique edições como preservadoras vs. alteradoras antes de digitar, anote limpezas tangenciais num papel ao lado do teclado e peça ao par para questionar sempre que 'O que você está fazendo?' tiver mais de uma resposta.
- **Por que vale:** Foco em objetivo único evita thrashing em cascata por múltiplos arquivos e transforma adivinhação ansiosa em fluxo calmo e rápido.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Contrasta código com materiais que sofrem fadiga (raio cósmico, IOCCC `www.ioccc.org`, capa de livro no teclado, p. 309).
- Define `Hyperaware Editing` (2 categorias de tecla, previsão de testes a cada tecla, fluxo vs. exaustão por medo, p. 310) e `Single-Goal Editing` (caso C++/metamodelo UML, par jóquei vs. anotar método X no papel, 'Programar é a arte de fazer uma coisa de cada vez', pp. 311–312).

**Inferência:**
- A previsão de Feathers em 2004 de testes disparados por edição se concretizou anos depois em runners contínuos como NCrunch, Wallaby.js e Vitest watch mode.

*O exemplo operacionaliza o protocolo de papel ao lado do teclado / 'O que você está fazendo?' da p. 312.*

### Exemplo Prático (Criado): O Protocolo do Papel de Estacionamento para Edição de Objetivo Único em Legado (p. 312)
- **Cenário:** Enquanto quebra uma dependência de construtor em `OrderService`, você abre `TaxCalculator.compute()` e sente vontade de reformatar e renomear três campos confusos na hora.
- **Implementação:** Aplique o mantra ('O que você está fazendo?' -> 2 coisas!). Anote `limpeza TaxCalculator.compute()` num papel, volte imediatamente para `OrderService`, finalize a única quebra, rode testes, comite e SÓ ENTÃO pegue o próximo item.

```text
Active Goal Stack (MAX SIZE = 1):
  [NOW]   1. Parameterize Constructor on OrderService -> compile -> green tests
  [PAPER] 2. Inspect TaxCalculator.compute() for null edge case
  [PAPER] 3. Rename confusing TaxCalculator fields (behavior-preserving commit)
```

- **Resultado:** Elimina falhas de integração em múltiplos arquivos e transforma sessões de 4 horas de confusão em commits verificados de 10 minutos.

### Como Aplicar
1. Mantenha um bloco de papel ao lado do teclado para estacionar qualquer limpeza secundária vista no meio da edição.
2. Antes de cada edição, declare se é refatoração preservadora de comportamento OU mudança funcional — nunca misture ambas na mesma rajada.
3. Sempre que 'O que você está fazendo?' tiver duas respostas, pare, anote uma no papel e termine a outra com clareza.
- **Onde usar:** Toda sessão de quebra de dependências pré-teste e todo bug fix em legado onde código vizinho bagunçado tenta desviar o foco.
- **Quando NÃO usar:** Nunca relaxe a disciplina de objetivo único ao trabalhar sem testes — multitarefa sem testes é a causa #1 de regressões misteriosas.
- **Verificação:** Cada commit ou execução de testes reflete exatamente um objetivo coeso (ou refatoração estrutural pura OU uma mudança comportamental testada).

### Trade-Offs e Erros Comuns
- **Consertar toda linha feia na hora vs. estacionar tangentes no papel?** Consertar tangentes na hora parece heroico mas consome 3/4 da sessão depurando quebras; estacionar tangentes no papel é visivelmente mais rápido e seguro.
- [Erro comum] Agir como 'programador superinteligente' segurando cinco edições simultâneas em quatro arquivos na cabeça sem rodar testes.
- [Erro comum] Misturar alterações de comportamento e limpezas estruturais na mesma sessão sem testes.

### Links
- [extends] **legacy-code/working-with-feedback**: Aprofunda a disciplina Editar-e-Rezar vs. Cobrir-e-Modificar do Capítulo 2 com a mecânica psicológica de feedback rápido e foco em objetivo único.

- **Termos de busca:** code never fatigues cosmic ray IOCCC obfuscated C Hyperaware Editing keystroke classification spacebar micro refactoring edit-triggered testing flow state Single-Goal Editing UML metamodel racehorse jockey paper What are you doing one thing at a time

---

## §23.2 · `Preserve Signatures` (Disciplina de Buffer em 6 Passos), `Lean on the Compiler` (2 Passos e Armadilha da Herança) e `Pair Programming` ('Médicos Nunca Operam Sozinhos') (pp. 312–317)

> **Ideia simples:** Três redes de segurança mecânicas protegem quebras de dependência antes dos testes: (1) **`Preserve Signatures`** — resista à tentação de 'limpar' listas de parâmetros ao quebrar dependências (`process` -> `processOrders`), executando a sequência mecânica de 6 passos com a área de transferência; (2) **`Lean on the Compiler`** — altere uma declaração (`Exchange`), compile e navegue pelos erros, lembrando SEMPRE de seu **ponto cego #1: herança** (comentar um `getX()` sobrescrito cai silenciosamente na superclasse sem erro de compilação!); e (3) **`Pair Programming`** — porque código legado é cirurgia, e médicos nunca operam sozinhos.

**`Preserve Signatures` — Resista à Limpeza Prematura e Sequência Exata em 6 Passos (pp. 312–314):** Refatorações iniciais de quebra de dependência (Cap. 25) ocorrem SEM testes e precisam ser ultraconservadoras. Feathers conta seu erro ao aplicar `Expose Static Method (345)` em `process(List orders, int dailyTarget, double interestRate, int compensationPercent)`: tentar criar `OrderBatch` e `CompensationTarget` (com `interestRate * 100`) durante a quebra introduziu bugs bobos sem testes! Em vez disso, preserve assinaturas com **6 passos mecânicos no buffer de copiar/colar (p. 314)**:
1. Copie a lista inteira de argumentos para o buffer.
2. Digite a declaração vazia do novo método (`private void processOrders() {}`).
3. Cole o buffer na declaração do novo método.
4. Digite a chamada vazia (`processOrders();`).
5. Cole o buffer dentro da chamada (`processOrders(List orders, int dailyTarget, ...);`).
6. Apague APENAS os tipos, mantendo os nomes exatos (`processOrders(orders, dailyTarget, ...);`).
Serve também para declarar campos de instância em `Break Out Method Object (330)`. Ainda verifique se o nome não oculta método da classe base!

**`Lean on the Compiler` — 2 Passos, Builds Lentos e o Ponto Cego da Herança (pp. 315–316):** Em linguagens estaticamente tipadas, use o verificador de tipos para achar todos os pontos de edição (ex.: envolver globais C++ `domestic_exchange_rate` e `foreign_exchange_rate` em `class Exchange; Exchange exchange;` ou trocar classe por interface). **2 passos exatos (p. 316):** (1) Alterar uma declaração para causar erros de compilação; (2) Navegar até os erros e editar. **Ressalva 1:** Impraticável com builds lentos (Cap. 7 -> busque no texto). **Ressalva 2 — Maior Perigo = Herança (p. 316):** Comentar `public int getX() { return x; }` em Java pode dar **ZERO erros de compilação** NÃO por estar sem uso, mas porque uma **superclasse tem `getX()` concreto** que assume silenciosamente! O mesmo ocorre com variáveis herdadas.

**`Pair Programming` — Cirurgia em Legado (pp. 316–317):** Prática central de Extreme Programming (XP); Feathers **insiste** no pareamento ao aplicar as técnicas do Capítulo 25 sem testes: **'Vamos encarar: trabalhar em código legado é cirurgia, e médicos nunca operam sozinhos.'** Recomenda *Pair Programming Illuminated* de **Laurie Williams e Robert Kessler** (Addison-Wesley, 2002) e `www.pairprogramming.com`.

### Princípio: Combine Preservação de Assinaturas, Edições Guiadas pelo Compilador (Vigiando Herança) e Pareamento na Cirurgia Sem Testes
- **Regra:** Copie e cole listas de parâmetros literalmente nos 6 passos de `Preserve Signatures`, use `Lean on the Compiler` verificando manualmente superclasses contra herança silenciosa e faça pareamento em toda quebra invasiva pré-teste.
- **Por que vale:** Copiar/colar mecânico elimina erros de transcrição, checagem estática encontra chamadores exaustivamente (salvo herança) e um segundo par de olhos pega deslizes semânticos antes dos testes.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Ilustra `Preserve Signatures` com `process(List orders, int dailyTarget, double interestRate, int compensationPercent)` (erro de `OrderBatch`/`CompensationTarget` vs. receita exata em 6 passos, pp. 312–314).
- Define `Lean on the Compiler` (globais C++ `Exchange`, 2 passos exatos, ressalva de build lento, armadilha de herança de `getX()` em Java, pp. 315–316) e `Pair Programming` ('médicos nunca operam sozinhos', Williams & Kessler 2002, pp. 316–317).

**Inferência:**
- Cada técnica de quebra de dependência do Capítulo 25 pressupõe que você internalizou as cinco disciplinas de segurança do Capítulo 23 — especialmente `Preserve Signatures` e `Lean on the Compiler`.

*O trecho reproduz a jogada `Exchange` de `Lean on the Compiler` (p. 315) e a armadilha de herança `getX()` em Java (p. 316).*

### Exemplo Prático (Criado): Apoiando-se no Compilador C++ (`class Exchange`) e Evitando o Ponto Cego de Herança `getX()` em Java (pp. 315–316)
- **Cenário:** Encapsular globais C++ `domestic_exchange_rate`/`foreign_exchange_rate` com segurança vs. comentar `getX()` em Java para achar chamadores.
- **Implementação:** Envolva os globais em `class Exchange` + `Exchange exchange;` e deixe os erros guiarem o prefixo `exchange.`; em `getX()`, inspecione a superclasse ANTES de confiar em zero erros de compilação.

```text
// Safe Lean on the Compiler (C++):
class Exchange { public: double domestic_exchange_rate; double foreign_exchange_rate; };
Exchange exchange; // Comment out bare globals -> compiler flags every site needing exchange.

// DANGER — Inheritance Blind Spot (Java, p. 316):
// /* public int getX() { return x; } */ -> 0 compile errors if superclass also defines concrete getX()!
```

- **Resultado:** Captura cada referência global mecanicamente enquanto impede mudanças silenciosas de comportamento por fallback na superclasse.

### Como Aplicar
1. Durante extrações pré-teste, execute os 6 passos de `Preserve Signatures` sem tentar melhorar objetos de parâmetro ainda.
2. Altere declarações deliberadamente para `Lean on the Compiler` (quando o build é rápido) e SEMPRE cheque a hierarquia de herança contra métodos ou campos sombreados.
3. Faça pareamento sempre que aplicar refatorações invasivas do Capítulo 25 sem cobertura de testes.
- **Onde usar:** Bases legadas estaticamente tipadas (C++, Java, C#, TypeScript) durante edições de quebra de dependência do Capítulo 25 antes dos testes.
- **Quando NÃO usar:** Evite `Lean on the Compiler` quando builds completos levam 30+ minutos (use busca ou quebre dependências de build do Cap. 7 antes).
- **Verificação:** Assinaturas batem literalmente nos chamadores, nenhum método da superclasse interceptou silenciosamente um override comentado e um segundo engenheiro revisou a cirurgia.

### Trade-Offs e Erros Comuns
- **Limpar listas feias de parâmetros durante a quebra vs. `Preserve Signatures` estrito?** Melhorar objetos de parâmetro (`OrderBatch`, `CompensationTarget`) sem testes introduz bugs silenciosos; preservar assinaturas feias coloca testes primeiro para limpar com segurança depois.
- [Erro comum] Assumir que zero erros de compilação ao comentar um método prova que ele não é usado sem verificar a superclasse.
- [Erro comum] Fazer cirurgia arriscada de quebra de dependência sozinho enquanto inventa novas classes auxiliares de parâmetro.

### Links
- [enables] **legacy-code/dependency-breaking-techniques**: Fornece as mecânicas exatas de segurança pré-teste (`Preserve Signatures`, `Lean on the Compiler`, pareamento) citadas nas 24 técnicas do Capítulo 25.

- **Termos de busca:** Preserve Signatures 6 steps copy paste buffer OrderBatch CompensationTarget Expose Static Method Lean on the Compiler Exchange domestic_exchange_rate inheritance blind spot getX superclass Pair Programming XP surgery doctors never operate alone Laurie Williams Robert Kessler

---

## Todas as 0 Figuras Inspecionadas (Redesenhos Originais)

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] Rust 2024 Edition (Rust 1.85.0, Fev 2025): Borrow Checking, Pattern Matching Exaustivo e Costuras por Traits Eliminam Classes Inteiras de Bugs Pré-Teste (2025-02-20)
- **Fonte primária:** https://doc.rust-lang.org/edition-guide/rust-2024/index.html (The Rust Project Developers · The Rust Edition Guide — Rust 2024 Edition (Shipped in Rust 1.85.0))
- **O que mudou:** O Rust 2024 Edition (lançado em 20/02/2025 no Rust 1.85.0), ao lado de TypeScript 5.8 estrito e analisadores de nulidade modernos, expandiu drasticamente o que o compilador prova antes de rodar qualquer teste: borrow checking elimina use-after-free e aliasing mutável (como no `Supersede Instance Variable` C++ do Cap. 25), `match` exaustivo flagra ramos faltantes e a ausência de herança de implementação elimina o ponto cego de superclasse do Cap. 23!
- **Relação com o Cap. 5:** Confirma e atualiza o Capítulo 23: valida `Lean on the Compiler` de Feathers mostrando como sistemas de tipos algébricos/afins fecham pontos cegos clássicos de C++/Java (nulos, herança silenciosa, vazamentos de ponteiros) — embora regras de negócio continuem exigindo testes.
- **Ação prática:** Ative checagens estritas do compilador (`strictNullChecks`, `-Werror`, Clippy/traits Rust) ao modernizar legado para que `Lean on the Compiler` capture falhas estruturais e de ciclo de vida automaticamente.
