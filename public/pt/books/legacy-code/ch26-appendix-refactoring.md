# WELC Capítulo 26: Apêndice: Refatoração (Extract Method)

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 415–420 (PDF 438–443)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch26-appendix-refactoring
- **Cobertura do Ledger:** 2 extracted, 0 merged, 0 skipped (2/2 accounted; pending Step 4 blind exam)

> **Resumo direto:** Direcionando leitores ao livro canônico *Refactoring: Improving the Design of Existing Code* de Martin Fowler (Addison-Wesley, 1999) para o catálogo completo sob testes, Feathers encerra o livro demonstrando a mecânica passo a passo de **Extract Method** — talvez a refatoração mais útil em código legado (remover duplicação, separar responsabilidades e quebrar métodos que cresceram para fazer dezenas ou centenas de coisas). Pré-requisito: testes abrangentes. Siga o procedimento conservador em **8 passos com código comentado** — demonstrado em `Reservation.calculateHandlingFee(int amount)` -> `getPremiumFee(int amount)` — mantendo o trecho original comentado até os testes passarem para facilitar rollback.

## §App.1 · Base de Refatoração de Fowler, Por Que `Extract Method` Importa e o Procedimento Exato em 8 Passos com Comentário (pp. 415–416, 418–419)

> **Ideia simples:** *Refactoring* (1999) de Martin Fowler é a referência canônica para refatoração sob testes; entre todas, **`Extract Method`** é talvez a mais útil porque métodos mal mantidos crescem até fazer 2–3 — ou patologicamente dezenas ou centenas — de coisas distintas. Com testes completos no lugar, execute os **8 passos exatos** de Feathers — comentando o trecho original primeiro (não estritamente obrigatório, mas dá rollback imediato se um teste falhar!), apoiando-se no compilador para achar parâmetros e retorno, rodando testes e só então deletando o código comentado.

**Referência Canônica e Por Que `Extract Method` É Central em Legado (pp. 415, 419):** Feathers indica **Martin Fowler, *Refactoring: Improving the Design of Existing Code* (Addison-Wesley, 1999)** para refatoração com testes e escolhe `Extract Method` como demonstração por ser *'talvez a mais útil'*. Métodos mal mantidos acumulam lógica até fazer 2–3 tarefas distintas — ou, em casos patológicos, **dezenas ou centenas**. `Extract Method` entrega **3 usos centrais em legado (p. 419)**: (1) **extrair duplicação**, (2) **separar responsabilidades** e (3) **quebrar métodos longos** (melhorando legibilidade e reuso).

**Pré-Requisito e Mecânica Exata em 8 Passos (pp. 415–416):** Pré-requisito inicial: **um conjunto de testes que exercite o método minuciosamente**. Depois execute exatamente estes 8 passos:
1. Identifique o código a extrair e **comente-o**.
2. Pense num nome para o novo método e **crie-o como método vazio**.
3. **Coloque a chamada** ao novo método no método antigo.
4. **Copie o código** a extrair para dentro do novo método.
5. **`Lean on the Compiler (315)`** para descobrir quais parâmetros passar e quais valores retornar.
6. **Ajuste a declaração do método** para acomodar parâmetros e valor de retorno (se houver).
7. **Rode seus testes.**
8. **Delete o código comentado.**

**Por Que Comentar Primeiro e Atalho Automatizado (pp. 418–419):** Feathers justifica o passo 1 (quadro p. 418): *'Embora não seja estritamente necessário, gosto de comentar o código que vou extrair; assim, se cometer um erro e um teste falhar, volto facilmente ao que tinha, faço o teste passar e tento de novo.'* Com ferramenta automatizada, basta selecionar o trecho no menu — a ferramenta checa se é seguro extrair e pede o nome.

### Princípio: Execute `Extract Method` Sob Testes Completos Usando Comentário de Rollback e Assinaturas Guiadas pelo Compilador
- **Regra:** Verifique se testes cobrem o método, comente o trecho antes de copiá-lo num método vazio, apoie-se no compilador para parâmetros/retornos, rode os testes e apague o trecho comentado só depois do verde.
- **Por que vale:** Manter as linhas originais comentadas preserva um diff mental imediato e rollback em um segundo se algum teste falhar na extração manual.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Cita Martin Fowler *Refactoring: Improving the Design of Existing Code* (Addison-Wesley, 1999) e chama `Extract Method` de talvez a refatoração mais útil (p. 415).
- Fornece a lista exata de 8 passos de `Extract Method` (pp. 415–416), explica a dica de comentar para rollback seguro (p. 418), cita o menu de ferramentas automatizadas e lista os 3 usos centrais em legado (extrair duplicação, separar responsabilidades, quebrar métodos longos, p. 419).

**Inferência:**
- Note o contraste nítido com o Capítulo 25: as técnicas do Capítulo 25 servem para rodar *sem* testes para colocá-los no lugar, enquanto o `Extract Method` do Apêndice pressupõe testes completos já protegendo o método.

*O esquema resume exatamente a sequência em 8 passos das pp. 415–416 de Feathers.*

### Exemplo Prático (Criado): Checklist Seguro de `Extract Method` Manual em 8 Passos (pp. 415–416)
- **Cenário:** Você tem testes unitários completos cobrindo um método em crescimento e precisa extrair lógica reutilizável manualmente sem IDE com refatoração automatizada.
- **Implementação:** Comente o bloco -> crie método vazio -> insira chamada -> copie código no novo método -> compile (`Lean on the Compiler`) -> adicione parâmetros/retorno -> rode testes -> delete o código comentado.

```text
1. Comment out target lines        5. Lean on the Compiler (315) for params & return
2. Create empty new method         6. Adjust declaration & call site
3. Place call in old method        7. Run thorough test suite
4. Copy code into new method       8. Delete commented-out lines ONLY when green
```

- **Resultado:** Garante zero desvio silencioso e rollback imediato caso algum teste falhe durante a extração.

### Como Aplicar
1. Confirme que testes unitários completos já exercitam o método (caso contrário, use os Caps. 22 / 25 primeiro).
2. Siga os passos 1–6 mecanicamente: comentar, declarar método vazio, chamar, copiar código, compilar para achar locais não declarados, ajustar assinatura/retorno.
3. Rode os testes (passo 7) e delete as linhas comentadas (passo 8) somente depois que tudo passar.
- **Onde usar:** Qualquer método coberto por testes que precise remover duplicação, separar responsabilidades ou encurtar tamanho.
- **Quando NÃO usar:** Não trate `Extract Method` manual como livre de risco quando NÃO há testes — use a regra só-ferramenta ou variáveis de sensoriamento do Cap. 22.
- **Verificação:** Todos os testes passam no verde e nenhuma linha comentada temporária restou no método.

### Trade-Offs e Erros Comuns
- **Comentar temporariamente as linhas extraídas vs. recortá-las direto?** Recortar economiza um passo de limpeza, mas comentar mantém a lógica original visível logo acima da chamada para rollback trivial se os testes falharem.
- [Erro comum] Deixar as linhas originais comentadas no arquivo depois que os testes passam (esquecer o Passo 8).
- [Erro comum] Pular a checagem de assinatura guiada pelo compilador e chutar tipos de parâmetro/retorno no olhômetro.

### Links
- [uses] **legacy-code/safe-editing-without-tests**: O Passo 5 invoca explicitamente `Lean on the Compiler (315)` do Capítulo 23 para descobrir cada parâmetro e valor de retorno exigido pelo método extraído.

- **Termos de busca:** Appendix Refactoring Martin Fowler 1999 Extract Method 8 steps comment out Lean on the Compiler rollback automated refactoring tool remove duplication separate responsibilities break down long methods

---

## §App.2 · Passo a Passo Completo em Java: Extraindo `getPremiumFee(int amount)` de `Reservation.calculateHandlingFee(int amount)` (pp. 416–418)

> **Ideia simples:** Feathers percorre passo a passo a extração do cálculo de taxa premium em `Reservation.calculateHandlingFee(int amount)` (`amount < 100` -> `getBaseFee(amount)` vs. `else` -> `(amount * PREMIUM_RATE_ADJ) + SURCHARGE`) para reutilizá-lo sem duplicação: comente a linha do `else`, declare `int getPremiumFee()` vazio + `result += getPremiumFee()`, copie o código, veja o compilador apontar `result` e `amount` não declarados, ajuste para `int getPremiumFee(int amount) { return (amount * PREMIUM_RATE_ADJ) + SURCHARGE; }`, rode testes e apague a linha comentada.

**Código Inicial (`Reservation.calculateHandlingFee`, p. 416):** `calculateHandlingFee(int amount)` inicializa `int result = 0;`; se `amount < 100`, `result += getBaseFee(amount);`, senão `result += (amount * PREMIUM_RATE_ADJ) + SURCHARGE;`, retornando `result`. Como outro ponto do sistema precisa dessa lógica premium, extraímos em vez de duplicar.

**Executando os Passos 1–4 (pp. 416–417):**
- Passo 1: Comente `// result += (amount * PREMIUM_RATE_ADJ) + SURCHARGE;`.
- Passos 2–3: Crie `int getPremiumFee() {}` vazio e coloque `result += getPremiumFee();` no ramo `else`.
- Passo 4: Copie `result += (amount * PREMIUM_RATE_ADJ) + SURCHARGE;` em `getPremiumFee()` e compile.

**Executando os Passos 5–8 — Descoberta pelo Compilador e Limpeza (pp. 417–418):**
- Passo 5 (`Lean on the Compiler`): A compilação falha em duas variáveis locais não declaradas dentro de `getPremiumFee()`: **`result`** e **`amount`**.
- Passo 6: Como `getPremiumFee` calcula apenas uma parcela de `result`, faça-o **retornar** `(amount * PREMIUM_RATE_ADJ) + SURCHARGE;` e receber **`int amount`** como parâmetro (`result += getPremiumFee(amount);`).
- Passos 7–8: Rode os testes -> verde -> apague a linha comentada `// result += (amount * PREMIUM_RATE_ADJ) + SURCHARGE;`.

### Princípio: Deixe Erros de Variáveis Não Declaradas Distinguirem Valores de Retorno (`result`) de Parâmetros de Entrada (`amount`)
- **Regra:** Copie as instruções extraídas literalmente num método vazio, inspecione cada erro de variável não declarada, passe entradas somente leitura (`amount`) como parâmetros e retorne valores parciais calculados (`result`).
- **Por que vale:** Diagnósticos do compilador eliminam dependências esquecidas e tornam a transformação de acumulação inline (`result += ...`) em retorno puro (`return ...`) mecanicamente clara.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Percorre linha a linha o exemplo Java `Reservation.calculateHandlingFee(int amount)` -> `getPremiumFee(int amount)` (`PREMIUM_RATE_ADJ`, `SURCHARGE`, `getBaseFee`, `result` e `amount` não declarados, pp. 416–418).

**Inferência:**
- Note como `getPremiumFee(int amount)` espelha o método irmão `getBaseFee(amount)` já chamado no `if` — deixando `calculateHandlingFee` simétrico e autodocumentado.

*A listagem reproduz exatamente o código final de `Reservation` da p. 418 de Feathers.*

### Exemplo Prático (Criado): `Reservation.calculateHandlingFee` Final + `getPremiumFee` Extraído (p. 418)
- **Cenário:** A fórmula da taxa premium `(amount * PREMIUM_RATE_ADJ) + SURCHARGE` é necessária em outro ponto sem duplicação.
- **Implementação:** Extraia `int getPremiumFee(int amount)` retornando `(amount * PREMIUM_RATE_ADJ) + SURCHARGE;` e chame `result += getPremiumFee(amount);` em `calculateHandlingFee`.

```text
public class Reservation {
    public int calculateHandlingFee(int amount) {
        int result = 0;
        if (amount < 100) {
            result += getBaseFee(amount);
        } else {
            result += getPremiumFee(amount);
        }
        return result;
    }
    int getPremiumFee(int amount) {
        return (amount * PREMIUM_RATE_ADJ) + SURCHARGE;
    }
}
```

- **Resultado:** Cria um auxiliar reutilizável e simétrico verificado pelos testes existentes sem duplicação de cálculo.

### Como Aplicar
1. Identifique lógica duplicada ou de propósito distinto num ramo (como o `else` em `calculateHandlingFee`).
2. Comente, crie `getPremiumFee()` vazio, copie o corpo e compile para revelar variáveis não declaradas (`result`, `amount`).
3. Converta acumulações (`result += ...`) em retornos limpos, passe `amount`, confirme testes verdes e delete a linha comentada.
- **Onde usar:** Reutilizar cálculos em ramos condicionais, alinhar níveis de abstração (`getBaseFee` / `getPremiumFee`) e encurtar métodos cobertos por testes.
- **Quando NÃO usar:** Se o bloco extraído modifica duas ou mais variáveis locais distintas que precisam retornar juntas, divida o bloco ou use `Break Out Method Object`.
- **Verificação:** `getPremiumFee(int amount)` compila limpo, não gera efeitos colaterais no `result` local e todos os testes unitários passam.

### Trade-Offs e Erros Comuns
- **Retornar a parcela em `getPremiumFee(amount)` vs. passar `result` para acumular dentro?** Retornar apenas a taxa premium calculada mantém `getPremiumFee(int amount)` puro, simétrico a `getBaseFee(amount)` e diretamente reutilizável por outros chamadores.
- [Erro comum] Copiar e colar `(amount * PREMIUM_RATE_ADJ) + SURCHARGE` em outra classe em vez de extrair `getPremiumFee(int amount)`.
- [Erro comum] Passar `result` como parâmetro acumulador extra em `getPremiumFee(result, amount)` quando retornar a taxa diretamente é mais limpo.

### Links
- [enables] **legacy-code/removing-code-duplication**: Alimenta o fluxo de remoção de duplicação do Capítulo 21 (`writeField`, `writeBody`, `getBodySize`) sempre que já existem testes.

- **Termos de busca:** Reservation calculateHandlingFee getPremiumFee getBaseFee PREMIUM_RATE_ADJ SURCHARGE amount 100 result Extract Method Java worked example

---

## Todas as 0 Figuras Inspecionadas (Redesenhos Originais)
