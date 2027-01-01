# WELC Capítulo 19: Meu Projeto Não É Orientado a Objetos. Como Fazer Mudanças Seguras?

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 231–244 (PDF 254–267)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch19-project-not-oo
- **Cobertura do Ledger:** 5 extracted, 0 merged, 0 skipped (5/5 accounted; pending Step 4 blind exam)

> **Resumo direto:** Sistemas legados procedurais (C, COBOL, FORTRAN, Pascal, BASIC) carecem das Costuras de Objeto das linguagens OO e funcionais, tentando desenvolvedores a 'pensar muito forte, remendar e rezar'. Ainda assim, mudanças seguras são totalmente possíveis: encontre Pinch Points e aplique Link Seams ou Costuras de Pré-Processador em C (`#ifdef TESTING` + arquivos `.h`/`.tst` separados), adicione recursos via extração de lógica pura (`form_command` antes de `mart_key_send`) ou structs com ponteiros de função (`struct database`), e — quando houver sucessor OO como C++ — subdivida mecanicamente 'o único grande objeto' via `Encapsulate Global References` + `Parameterize Constructor` para destravar Costuras de Objeto.

## §19.1 · Costuras Procedurais: Funções de Dados Fáceis (`set_writetime`) vs. Efeitos Colaterais Difíceis (`scan_packets`: Link Seam vs. Costura de Pré-Processador C) (pp. 231–236)

> **Ideia simples:** Linguagens procedurais (C, COBOL, FORTRAN, Pascal, BASIC) não oferecem Costuras de Objeto nativas, então a estratégia macro é mirar um Pinch Point (Cap. 12) e quebrar dependências via Link Seams ou Costuras de Pré-Processador. Funções puras de struct/globais como `set_writetime()` do Linux são testáveis direto; funções com I/O externo como `scan_packets()` chamando `ksr_notify()` podem ser isoladas com uma biblioteca fake via Link Seam (ótima para chamadas periféricas, trabalhosa para variar retornos por teste pois cada executável aceita uma única definição) ou com macros `#ifdef TESTING` separadas limpas em `scannertestdefs.h` e `testscanner.tst`.

**O Dilema de Testes em Código Procedural (pp. 231–232):** Paradigmas não-OO incluem linguagens baseadas em regras, funcionais e de restrições, mas as linguagens procedurais (**C, COBOL, FORTRAN, Pascal, BASIC**) são as mais comuns. Sem as costuras de OO (e de muitas linguagens funcionais), times acabam pensando duro, remendando e rezando. Estratégia padrão: encontre um **Pinch Point (180)** para cobrir um bloco grande usando **Link Seam (36)** — e **Preprocessing Seam (33)** quando houver pré-processador de macros.

**Um Caso Fácil — `set_writetime` do Kernel Linux (p. 232):** Nem todo código procedural é difícil! `void set_writetime(struct buffer_head *buf, int flag)` do Linux lê `jiffies` e `bdf_prm.b_un.age_super` / `age_buffer` e atualiza `buf->b_flushtime` conforme `buffer_dirty(buf)`. Basta ajustar `jiffies`, criar um `buffer_head`, chamar a função e checar `b_flushtime`.

**Um Caso Difícil — `scan_packets` e `ksr_notify`: Link Seam vs. Pré-Processador C (pp. 232–236):** `scan_packets(struct rnode_packet *packet, int flag)` chama `loc_scan` e a função externa `ksr_notify(scan_result, current)` (que envia notificações a terceiros).
- **Link Seam (pp. 233–234):** Linkar biblioteca fake com `void ksr_notify(...) {}`. Bom quando muitas chamadas da biblioteca são **periféricas**; **trabalhoso para sensoriar ou variar retornos entre testes**, pois o linker permite apenas **uma definição por executável**, forçando variáveis globais e `if`s dentro dos fakes.
- **Costura de Pré-Processador em C (pp. 234–236):** Use `#ifdef TESTING` -> `#define ksr_notify(code, packet)` para eliminar a chamada sob teste e rodar testes com `<assert.h>`! Para não poluir o arquivo `.c` de produção, separe em `#include "scannertestdefs.h"` (topo) e `#include "testscanner.tst"` (fim) — ou use forward declarations levando tudo para o topo — e chame `test_port_invalid`, `test_body_not_corrupt` e `test_header` de um `main()` separado (ou frameworks C em `www.xprogramming.com`). Restrinja macros pesadas estritamente a `#ifdef TESTING`; linguagens procedurais sem pré-processador usam Link Seams em blocos maiores.

### Princípio: Isole Efeitos Colaterais Procedurais com Link Seams para Bibliotecas Periféricas e Arquivos `#ifdef TESTING` para Testes Cirúrgicos em C
- **Regra:** Use bibliotecas fake via Link Seam para silenciar chamadas periféricas em um pinch point procedural; em C, isole macros e asserções de teste em arquivos dedicados `*.h`/`*.tst` protegidos por `#ifdef TESTING`.
- **Por que vale:** Includes de teste separados mantêm arquivos `.c` de produção limpos e legíveis enquanto permitem quebrar chamadas diretas espinhosas sem alterar a lógica de produção.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Cita C, COBOL, FORTRAN, Pascal e BASIC; recomenda Pinch Points + Link Seams + Costuras de Pré-Processador (pp. 231–232).
- Contrasta `set_writetime` do kernel Linux (caso fácil) com `scan_packets` / `ksr_notify` (caso difícil) (pp. 232–233).
- Explica a limitação de definição única por executável do Link Seam e mostra `#ifdef TESTING` em C separado em `scannertestdefs.h` + `testscanner.tst` + `main()` multi-teste (pp. 233–236).

**Inferência:**
- Como `#include "testscanner.tst"` compila na mesma unidade de tradução de `scan_packets`, ele também alcança funções auxiliares `static` de escopo de arquivo inacessíveis a um `.c` separado.

*O código reproduz exatamente o padrão de separação C `scannertestdefs.h` + `testscanner.tst` da p. 235 de Feathers.*

### Exemplo Prático (Criado): Costura Limpa de Pré-Processador em C em `scan_packets` via `scannertestdefs.h` e `testscanner.tst` (pp. 234–235)
- **Cenário:** A função C `scan_packets` chama `ksr_notify(scan_result, current)` com efeito colateral externo, e embutir blocos `#ifdef TESTING` inline polui o arquivo de produção.
- **Implementação:** Mova as definições `#ifdef TESTING` (`#define ksr_notify(code, packet)`) para `scannertestdefs.h` e os testes para `testscanner.tst`, compilando com `-DTESTING` apenas no executável de teste.

```text
#include "ksrlib.h"
#include "scannertestdefs.h"   /* #ifdef TESTING: #define ksr_notify(c,p) */
int scan_packets(struct rnode_packet *packet, int flag) {
    /* ... calls loc_scan(...) and ksr_notify(scan_result, current) ... */
}
#include "testscanner.tst"     /* #ifdef TESTING: test_port_invalid(), ... */
```

- **Resultado:** O arquivo C de produção permanece limpo enquanto `-DTESTING` compila e executa testes isolados sem disparar notificações externas.

### Como Aplicar
1. Cheque primeiro se a função procedural só transforma structs/globais (`set_writetime`) — se sim, teste diretamente.
2. Para chamadas periféricas de bibliotecas externas, crie uma biblioteca fake via Link Seam; quando precisar sensoriar ou variar retornos em C, use substituição por macro `#ifdef TESTING`.
3. Separe macros (`*testdefs.h`) e rotinas de teste (`*.tst`) em arquivos incluídos dedicados para manter o código de produção limpo.
- **Onde usar:** Módulos procedurais legados em C, COBOL, FORTRAN, Pascal e embarcados sem Costuras de Objeto.
- **Quando NÃO usar:** Nunca deixe redefinições de macros de teste vazarem para builds de produção (`#ifdef TESTING` deve ficar fora das flags de release).
- **Verificação:** O build de release compila idêntico sem `-DTESTING`, enquanto o build de teste executa asserções deterministicamente sem I/O externo.

### Trade-Offs e Erros Comuns
- **Biblioteca fake via Link Seam vs. Costura de Pré-Processador C (`#ifdef TESTING`)?** Link Seams exigem zero edição nos arquivos `.c` e funcionam em outras linguagens procedurais, mas limitam a uma definição por binário; Costuras de Pré-Processador dão controle cirúrgico por arquivo em C ao custo de duas linhas `#include`.
- [Erro comum] Embutir centenas de linhas de `#ifdef TESTING` e `main()` inline dentro de arquivos `.c` de produção em vez de separar `*testdefs.h` e `*.tst`.
- [Erro comum] Espalhar macros pesadas no código de produção em vez de restringi-las ao ambiente de teste.

### Links
- [extends] **legacy-code/the-seam-model**: Aplica as Costuras de Pré-Processador (p. 33) e Link Seams (p. 36) do Capítulo 4 a bases legadas procedurais em C.

- **Termos de busca:** procedural legacy code C COBOL FORTRAN Pascal BASIC set_writetime Linux buffer_head jiffies scan_packets ksr_notify Link Seam one definition per executable Preprocessing Seam ifdef TESTING scannertestdefs.h testscanner.tst

---

## §19.2 · Adicionando Comportamento Procedural (Núcleo Puro `form_command` e `struct database` com Ponteiros de Função), Migração C -> C++ (`ResultNotifier` / `Scanner`) e 'Todo Programa Procedural É Um Objeto' (pp. 236–244)

> **Ideia simples:** Ao adicionar comportamento em código procedural, prefira novas funções testáveis: separe cálculo puro (`form_command`) de wrappers finos de I/O (`send_command` -> `mart_key_send`), ou passe uma struct de ponteiros de função (`struct database { (*retrieve); (*update); }`) quando o sequenciamento de chamadas externas dominar (`calculate_loan_interest`). Melhor ainda: se a linguagem tiver caminho OO (C -> C++, VB, OO COBOL/FORTRAN), perceba que todo programa procedural já é 'um único grande objeto' (`class program`) — use `Encapsulate Global References` + `Parameterize Constructor` (`ResultNotifier` e `Scanner`) como cunha mecânica segura para destravar Costuras de Objeto que melhoram o design.

**Adicionando Novo Comportamento Procedural — Extração Pura e Ponteiros de Função (pp. 236–239):** Prefira criar **novas funções** em vez de inchar funções antigas, usando TDD.
1. **Extração Computacional Pura (`send_command` -> `form_command`, pp. 236–238):** Em vez de misturar formatação de string com `mart_key_send(message)` em `send_command`, crie via TDD a função pura `char *form_command(int id, char *name, char *command_string)` retornando `"<-rsp-Mike Ratledge><56:78:cusp-:78><-rspr>"`, reduzindo `send_command` a um wrapper de 3 linhas (`form_command` -> `mart_key_send` -> `free`).
2. **Costura de Struct com Ponteiros de Função (`calculate_loan_interest`, pp. 238–239):** Quando o sequenciamento de chamadas externas domina (`db_retrieve`, `db_update`), crie `struct database { void (*retrieve)(struct record_id id); void (*update)(struct record_id id, struct record_set *record); };`, apontando para funções reais em produção e fakes em teste, chamando via `(*db.update)(...)` ou `db.update(...)` (funciona em qualquer linguagem com ponteiros de função!). **Alternativa Sem Ponteiros de Função (p. 238):** Se a linguagem procedural **não** suportar ponteiros de função ao sequenciar chamadas externas (como `calculate_loan_interest`), Feathers recomenda o plano pragmático: **pule escrever o teste antes, escreva a função com o máximo cuidado possível e teste-a em um nível mais alto.**

**Aproveitando Orientação a Objetos — 3 Vantagens de Object Seams e Cunha C -> C++ (pp. 239–242):** Costuras de Objeto têm **3 grandes vantagens (p. 239)**: (1) fáceis de notar no código, (2) quebram o sistema em peças menores e legíveis, (3) trazem flexibilidade para futuras extensões. Linguagens com caminhos OO incluem **Visual Basic, OO COBOL, OO FORTRAN e C -> C++**. Receita mecânica C -> C++ em `scan_packets` / `ksr_notify`:
1. Compile em C++ (projeto inteiro ou aos poucos).
2. Envolva `ksr_notify` em `class ResultNotifier { public: virtual void ksr_notify(...); };` delegando a `extern "C" void ksr_notify(...)` (`::ksr_notify`) com `Preserve Signatures (312)`.
3. Crie `ResultNotifier globalResultNotifier;` e use erros do compilador para atualizar chamadas para `globalResultNotifier.ksr_notify(...)`.
4. Aplique `Encapsulate Global References (339)` de novo colocando `scan_packets` em `class Scanner` com `ResultNotifier& notifier;` via `Parameterize Constructor (379)` (`Scanner() : notifier(globalResultNotifier) {}` + `Scanner(ResultNotifier& n) : notifier(n) {}`).

**'Tudo É Orientado a Objetos' e Ganho de Design (pp. 242–244):** Todo programa procedural já é orientado a objetos — **só tem a infelicidade de conter UM único objeto gigante!** Envolver 100 funções C (`db_find`, `process_run`) em `class program { ... };` com `int main(int ac, char **av) { program the_program; return the_program.main(ac, av); }` preserva 100% do comportamento; `Encapsulate Global References` apenas subdivide esse objeto! Insight final (p. 244): **Link Seams e Costuras de Pré-Processador colocam o código sob teste, mas NÃO melhoram o design além disso** — migrar para um sucessor OO destrava Costuras de Objeto que evoluem a arquitetura (Cap. 20).

### Princípio: Separe Lógica Procedural Pura ou Injete Structs de Ponteiros de Função — e Migre para Costuras de Objeto Sempre Que Houver Sucessor OO
- **Regra:** Crie via TDD funções puras (`form_command`) ou tabelas de ponteiros de função (`struct database`) em código procedural puro; quando houver migração C++/OO, use `Encapsulate Global References` + `Parameterize Constructor` para subdividir o objeto monolítico.
- **Por que vale:** Costuras de linkagem e pré-processador só destravam testes, enquanto separação pura, tabelas de ponteiros de função e Costuras de Objeto melhoram ativamente a modularidade e extensibilidade.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre C `send_command` -> `form_command` puro (`mart_key_send`) e `calculate_loan_interest` -> tabela de ponteiros de função `struct database` (pp. 236–239).
- Lista os 3 benefícios de Costuras de Objeto e percorre a migração C -> C++ `ResultNotifier` / `Scanner` em 4 passos com `extern "C"`, `Preserve Signatures`, `Encapsulate Global References` e `Parameterize Constructor` (pp. 239–242).
- Demonstra 'Tudo É Orientado a Objetos' (`class program` envolvendo `db_find` e `process_run`) e conclui que Link/Pré-Processador não melhoram o design além de testar, ao contrário das Costuras de Objeto (pp. 242–244).
- Apresenta a alternativa pragmática para linguagens procedurais sem ponteiros de função ao sequenciar chamadas externas (`calculate_loan_interest`): pular o teste antes, escrever a função com máximo cuidado e testar em nível mais alto (p. 238).

**Inferência:**
- Passar uma `struct database` com ponteiros de função em C é funcionalmente idêntico a uma vtable / interface injetada em C++ ou Java — trazendo ergonomia de Costura de Objeto para ambientes estritamente C.

*O código reproduz exatamente a costura C `struct database` (p. 238) e a cunha C++ `ResultNotifier`/`Scanner` (pp. 240–242) de Feathers.*

### Exemplo Prático (Criado): Costura de Ponteiros de Função C (`struct database`) e Cunha Mecânica C -> C++ `Scanner`/`ResultNotifier` (pp. 238–242)
- **Cenário:** Código procedural em C sequencia chamadas de banco (`calculate_loan_interest`) ou chama `ksr_notify` global dentro de `scan_packets`.
- **Implementação:** Em C puro, passe ponteiros de função em `struct database`; havendo C++, envolva `extern "C" ksr_notify` em `ResultNotifier` e `scan_packets` em `Scanner(ResultNotifier&)` com construtor padrão usando `globalResultNotifier`.

```text
// Strict C Function-Pointer Seam (p. 238):
struct database {
    void (*retrieve)(struct record_id id);
    void (*update)(struct record_id id, struct record_set *record);
};

// Incremental C -> C++ Wedge (pp. 240-242):
class ResultNotifier { public: virtual void ksr_notify(int r, struct rnode_packet *p); };
class Scanner {
    ResultNotifier& notifier;
public:
    Scanner() : notifier(globalResultNotifier) {}
    Scanner(ResultNotifier& n) : notifier(n) {}
    int scan_packets(struct rnode_packet *packet, int flag);
};
```

- **Resultado:** Substitui dependências globais/de linkagem frágeis por costuras limpas trocáveis por teste preservando 100% do comportamento existente.

### Como Aplicar
1. Para novas features procedurais com cálculo + I/O, escreva funções puras (`form_command`) via TDD e chame-as de wrappers mínimos de I/O (`send_command`).
2. Para sequenciamento de chamadas em C estrito, injete uma `struct` de ponteiros de função (`struct database`) trocada por fakes nos testes.
3. Se um sucessor OO (como C++) for viável, compile em C++ e aplique mecanicamente `Encapsulate Global References` + `Preserve Signatures` + `Parameterize Constructor` (`ResultNotifier` e `Scanner`).
- **Onde usar:** C, firmware embarcado, manutenção COBOL/FORTRAN e modernização incremental de C para C++.
- **Quando NÃO usar:** Não tente uma reescrita big-bang de um sistema C para 'OO profundo' — comece com cunhas mecânicas de `Encapsulate Global References` apenas nas áreas em mudança ativa.
- **Verificação:** A nova lógica procedural roda testes unitários puros sem I/O real, e qualquer cunha C++ preserva delegação idêntica `extern "C"` em produção.

### Trade-Offs e Erros Comuns
- **Permanecer em C com Link/Macro/Ponteiros de Função vs. compilar incrementalmente em C++?** Ficar em C evita custo de migração de compilador quando hardware/toolchains proíbem C++; migrar incrementalmente para C++ destrava Costuras de Objeto visíveis e extensíveis que elevam o design.
- [Erro comum] Assumir que código procedural não pode usar TDD e empurrar lógica nova direto para funções de I/O intestáveis.
- [Erro comum] Descartar migração OO como 'complexidade desnecessária' quando a base procedural é na verdade um único objeto gigante e emaranhado.

### Links
- [extends] **legacy-code/dependency-breaking-techniques**: O Capítulo 25 detalha a mecânica completa de `Encapsulate Global References` (p. 339) e `Parameterize Constructor` (p. 379) usados na migração C -> C++ de `Scanner`.

- **Termos de busca:** Adding New Behavior procedural TDD send_command form_command mart_key_send calculate_loan_interest struct database function pointers Object Seams Visual Basic OO COBOL FORTRAN C++ ResultNotifier extern C globalResultNotifier Scanner Encapsulate Global References class program one big object

---

## Todas as 0 Figuras Inspecionadas (Redesenhos Originais)
