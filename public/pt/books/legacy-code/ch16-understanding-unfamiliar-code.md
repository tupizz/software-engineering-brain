# WELC Capítulo 16: Não Entendo o Código Bem o Suficiente para Alterá-lo

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 209–214 (PDF 232–237)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch16-understanding-unfamiliar-code
- **Cobertura do Ledger:** 5 extracted, 0 merged, 0 skipped (5/5 accounted; pending Step 4 blind exam)

> **Resumo direto:** Desenvolvedores frequentemente mergulham às cegas em código legado desconhecido porque parar para entender parece 'não estar trabalhando', acabando tontos e perdendo dias. Quatro técnicas simples e de alta alavancagem constroem compreensão sólida antes de editar: (1) Notas e Esboços informais no papel para sustentar o estado mental; (2) Marcação de Listagens impressas de métodos longos (agrupar responsabilidades, alinhar blocos de dentro para fora, circular extrações com contagem de acoplamento e marcar efeitos); (3) Scratch Refactoring em um checkout descartável que você NUNCA comita (atento a falsos modelos mentais e apego excessivo); e (4) Deletar Código Não Usado sem dó, pois o controle de versão guarda o histórico.

## §16.1 · Notas e Esboços (Diagramas Informais e Contagiosos — Figura 16.1) e Marcação de Listagens (4 Técnicas no Papel Incluindo Blocos de Dentro para Fora) (pp. 209–212)

> **Ideia simples:** Gastar tempo entendendo código desconhecido parece 'suspeitosamente não estar trabalhando', levando engenheiros a navegar até ficar tontos e sair editando. Coloque caneta no papel: Notas/Esboços registra bolhas e linhas informais (Figura 16.1) sem formalismo UML — e contagia colegas ao trabalhar em par. Para métodos gigantes, imprima o código e aplique Marcação de Listagens em quatro modos: cores/símbolos para responsabilidades, alinhamento de chaves de dentro para fora, círculos de extração com contagem de acoplamento e marcas progressivas de efeito.

**A Armadilha Psicológica do Código Desconhecido (p. 209):** Entrar em código legado assusta — mesmo experientes topam com demônios difíceis e nunca sabem se a mudança leva 10 minutos ou uma semana. Pior: muitos pulam técnicas de compreensão porque **'gastar tempo tentando entender algo parece suspeitosamente não estar trabalhando'** — então folheiam até ficarem tontos e saem mexendo na sorte.

**Notas e Esboços (Figura 16.1, pp. 210–211):** Quando a leitura embaralhar, anote o nome da última peça importante que viu, anote a próxima e ligue relações com traços. **Zero obrigação de UML formal:** a Figura 16.1 (desenhada no verso de um memorando com outro programador: `Level A`, `Level B`, `C Child`, `dispatcher`, `local`, `remote`, `offline`) pode parecer indecifrável para quem não estava lá — e tudo bem! **'A precisão não precisa estar no papel. O papel é apenas uma ferramenta para facilitar a conversa e ajudar a lembrar os conceitos que estamos descobrindo.'** Além disso, esboçar é **informal e contagioso**: não imponha como processo — apenas faça um rabisco trabalhando com um colega e veja a troca fluir.

**Marcação de Listagens — 4 Modos no Código Impresso (pp. 211–212):** Especialmente eficaz em métodos muito longos — comece **imprimindo o código** e marque conforme o objetivo:
1. **Separar Responsabilidades:** Use símbolos especiais ou várias cores para agrupar linhas de cada responsabilidade.
2. **Entender Estrutura de Métodos (Alinhamento de Dentro para Fora):** Quando indentação quebrada impede ler blocos, ligue inícios e fins com traços (ou anote no fim o laço/condição de abertura). **Jeito mais fácil — de dentro para fora:** leia do topo passando por `{` até encontrar a **primeira chave de fechamento `}`**, marque-a, volte marcando a `{` correspondente e repita para a próxima `}`!
3. **Extrair Métodos:** Circule blocos candidatos à extração anotando sua **contagem de acoplamento** (Cap. 22).
4. **Entender Efeitos de uma Mudança:** Alternativa no papel ao Esboço de Efeito (p. 155): marque as linhas a alterar -> marque variáveis e chamadas afetadas -> marque o que é afetado por elas -> repita até mapear a propagação.

### Princípio: Externalize o Estado Mental no Papel com Esboços Informais e Marcação de Listagens Antes de Tocar Código Emaranhado
- **Regra:** Nunca tente segurar um grafo emaranhado apenas na memória de trabalho: esboce bolhas e linhas com colegas e imprima métodos monstros para agrupamento por cores, alinhamento de chaves de dentro para fora, contagem de acoplamento ou marcas de efeito.
- **Por que vale:** Externalização simples no papel elimina sobrecarga da memória de trabalho e gera conversas contagiosas de equipe sem burocracia.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Observa que gastar tempo entendendo código parece 'suspeitosamente não estar trabalhando' (p. 209).
- Apresenta Notas/Esboços e a Figura 16.1 (rascunho no verso de memorando), reforçando que a precisão não precisa estar no papel e que esboçar é informal e contagioso (pp. 210–211).
- Detalha as 4 atividades de Marcação de Listagens, incluindo o algoritmo exato de alinhamento de chaves de dentro para fora (`primeira } -> { correspondente`) e anotações de acoplamento (pp. 211–212).

**Inferência:**
- O alinhamento de chaves de dentro para fora funciona mesmo quando a indentação foi corrompida por décadas de tabs/espaços misturados e `#ifdef`s, pois o aninhamento se resolve deterministicamente dos pares mais internos para fora.

*O passo a passo abaixo demonstra exatamente o alinhamento de blocos de dentro para fora das pp. 211–212 de Feathers.*

### Exemplo Prático (Criado): Alinhamento de Chaves de Dentro para Fora em Função Legada C Profundamente Aninhada
- **Cenário:** Uma função C de 300 linhas tem indentação quebrada e 6 níveis aninhados de `if`/`for`/`switch`, impedindo ver qual `else` pertence a qual `if`.
- **Implementação:** Imprima a função, desça passando por cada `{` até a PRIMEIRA `}`, trace a linha de volta até sua `{` correspondente e anote o rótulo (ex.: `// fim if (valid)`), depois avance à próxima `}` até mapear todo o esqueleto.

```text
Scan down: { ... { ... {  <-- skip openings until FIRST '}'
                       }  <-- #1 match backward to innermost '{'
               }          <-- #2 match backward to middle '{'
           }              <-- #3 match backward to outer '{' (annotate loop/if header)
```

- **Resultado:** Revela o aninhamento exato de fluxo de controle e fronteiras candidatas à extração em minutos sem tocar uma linha de produção.

### Como Aplicar
1. Pegue rascunho assim que a navegação no código começar a confundir; anote nomes de classes/funções e ligue relações informalmente.
2. Para métodos longos (>100 linhas), imprima a listagem e escolha o modo certo: responsabilidades por cor, chaves de dentro para fora, círculos de extração com contagem de acoplamento ou marcas de efeito.
3. Compartilhe o esboço naturalmente ao parear com um colega em vez de exigir documentos UML formais.
- **Onde usar:** Entrada em módulos legados desconhecidos, destrinchamento de métodos de 200+ linhas ou pareamento em investigações complexas.
- **Quando NÃO usar:** Não perca tempo transformando rascunhos descartáveis de compreensão em diagramas UML polidos — são ferramentas temporárias de pensamento.
- **Verificação:** Você consegue explicar fluxo de controle, responsabilidades e propagação de mudanças com clareza a partir da listagem marcada/esboço antes de editar.

### Trade-Offs e Erros Comuns
- **Esboço rápido em rascunho vs. diagrama UML formal?** Esboços informais mantêm o ritmo cognitivo alto e convidam colaboração; só formalize se a confusão persistir e exigir organização mais limpa.
- [Erro comum] Ficar rolando um método de 500 linhas no editor tentando decorar o aninhamento até ficar tonto em vez de imprimir e marcar.
- [Erro comum] Recusar-se a desenhar no papel a menos que siga sintaxe UML estrita.

### Links
- [extends] **legacy-code/monster-methods**: O Capítulo 22 define exatamente a métrica de contagem de acoplamento anotada nos blocos circulados durante a Marcação de Listagens (p. 212).

- **Termos de busca:** Notes Sketching back of a memo Figure 16.1 Level A Level B C Child dispatcher local remote offline informal infectious Listing Markup Separating Responsibilities inside out brace matching coupling count effects

---

## §16.2 · Scratch Refactoring (Aprendizado em Checkout Descartável e Seus 2 Riscos) e Deletar Código Não Usado Sem Dó (pp. 212–213)

> **Ideia simples:** Uma das formas mais rápidas de entender código legado denso e sem testes é refatorá-lo — faça um checkout limpo, esqueça testes, extraia métodos e renomeie variáveis livremente por 30 minutos para descobrir a essência e depois JOGUE TUDO FORA (nunca comite!). Vigie dois riscos: cometer um erro grosseiro criando um modelo mental falso, e apegar-se demais ao design do rascunho. Por fim, sempre que confirmar que um código não é usado, delete-o imediatamente — o controle de versão existe justamente para evitar lixo vivo nos arquivos.

**Scratch Refactoring — Aprenda Rápido e Descarte (pp. 212–213):** Refatorar sem testes é arriscado para produção, mas você pode usar a refatoração puramente para aprender: faça checkout no controle de versão, esqueça testes, extraia métodos, mova variáveis e molde o código como quiser para entendê-lo — **só NÃO faça commit; jogue todo o código fora!** Feathers conta que colegas céticos acham desperdício até verem o quanto 30 minutos de scratch refactoring revelam sobre o sistema e trazem um grande ganho psicológico: você ganha confiança de que nada assustador está escondido atrás de cada esquina — **ou, se houver algo assustador, recebe aviso prévio antes de esbarrar nisso durante o trabalho real (p. 213)**.

**Dois Riscos Explícitos do Scratch Refactoring (pp. 212–213):**
1. **Falso modelo mental:** Cometer um erro grosseiro durante o scratch refactoring sem testes pode fazê-lo acreditar que o sistema faz algo que ele não faz — gerando ansiedade ao refatorar de verdade sob testes.
2. **Apego excessivo à estrutura do rascunho:** Apaixonar-se pela forma final do experimento descartável pode cegá-lo para insights e estruturas ainda melhores quando chegar a hora da refatoração real.

**Deletar Código Não Usado (p. 213):** Se um código confuso comprovadamente não é usado, **delete-o imediatamente** — ele só atrapalha e gera ruído cognitivo. Quando colegas hesitam ('alguém gastou tempo escrevendo; talvez precisemos no futuro'), Feathers dá a resposta definitiva: **'É para isso que servem sistemas de controle de versão. Esse código continuará nas versões anteriores. Você sempre pode buscá-lo se algum dia decidir que precisa dele.'**

### Princípio: Refatore Agressivamente em Checkouts Descartáveis para Aprender (Nunca Comite) e Delete Código Morto Pois o VCS Guarda o Histórico
- **Regra:** Use Scratch Refactoring com timebox em um checkout não comitado para mapear código denso, descarte todas as linhas antes de iniciar o trabalho real com testes e apague código morto confirmado em vez de deixá-lo comentado.
- **Por que vale:** Manipulação ativa constrói modelos mentais profundos muito mais rápido que leitura passiva, enquanto reverter garante segurança em produção e apagar código morto reduz permanentemente a carga cognitiva.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Define Scratch Refactoring (checkout, esquecer testes, refatorar livremente por ~30 min para aprender, jogar fora — nunca comitar) (p. 212).
- Lista os dois riscos explícitos: erro grosseiro gerando visão falsa do sistema e apego excessivo impedindo enxergar insights melhores na refatoração real (pp. 212–213).
- Recomenda deletar código não usado imediatamente e cita o histórico do controle de versão como resposta à hesitação de custo afundado (p. 213).
- Destaca o ganho psicológico do Scratch Refactoring: confiança de que nada assustador se esconde na esquina — ou, se houver, receber aviso prévio antes do trabalho real (p. 213).

**Inferência:**
- Deletar código morto ANTES de escrever testes de caracterização evita gastar horas escrevendo testes para ramos que a produção nunca executa.

*O fluxo abaixo combina a disciplina de Scratch Refactoring das pp. 212–213 de Feathers com o reset limpo no Git.*

### Exemplo Prático (Criado): Spike de 30 Minutos de Scratch Refactoring + Reset Limpo Antes do Trabalho Real com Testes
- **Cenário:** Um `OrderPricingEngine.calculate()` de 600 linhas sem testes tem nomes crípticos (`x1`, `tmp`, `flg`) e flags legadas mortas de 2018.
- **Implementação:** 1. Gaste 30 minutos renomeando variáveis, extraindo auxiliares e rastreando fluxo sem testes.
2. Anote no papel as 3 responsabilidades reais, 2 flags mortas e melhores costuras.
3. Rode `git reset --hard` descartando 100% das edições de rascunho.
4. Delete o código morto confirmado em um commit limpo, escreva testes de caracterização e refatore com segurança e mente aberta.

```text
Step 1: Timebox 30m untethered refactoring (extract/rename to learn essentials)
Step 2: Record discoveries (real seams, dead branches, edge cases) on paper
Step 3: git checkout -- .   # MANDATORY: throw away 100% of untested scratch code!
Step 4: Delete verified dead code (VCS keeps history) -> Write tests -> Refactor for real
```

- **Resultado:** Reduz o tempo de compreensão de dias para 30 minutos sem nenhum risco de subir refatorações sem teste.

### Como Aplicar
1. Parta de uma árvore VCS limpa e faça um timebox de 20–40 minutos de Scratch Refactoring sem medo apenas para revelar estrutura e costuras.
2. Descarte 100% das edições de rascunho revertendo no VCS — nunca ceda à tentação de 'ficou bonito, vou manter'.
3. Revalide suposições com testes de caracterização (evitando o Risco #1) e mantenha a mente aberta para designs melhores que o rascunho (evitando o Risco #2).
4. Delete funções/classes/ramos mortos confirmados em vez de deixá-los comentados.
- **Onde usar:** Classes/métodos legados densos e mal nomeados onde leitura passiva não esclarece responsabilidades ou costuras.
- **Quando NÃO usar:** Nunca comite código de scratch refactoring sem reverter e refazer sob testes, e nunca apague código sem checar chamadas dinâmicas (reflexão, config, IPC).
- **Verificação:** Nenhuma edição de rascunho entrou no controle de versão, a remoção de código morto compila/passa limpa e a refatoração real começa sob testes.

### Trade-Offs e Erros Comuns
- **Jogar fora o scratch refactoring vs. tentar testar e reaproveitar?** Aproveitar edições sem teste arrisca subir desvios silenciosos (Risco #1) e prende você a um layout inicial inferior (Risco #2); descartar leva segundos e permite refazer a refatoração real mais rápido e melhor.
- [Erro comum] Fazer commit de um Scratch Refactoring pensando 'ficou tão limpo e compilou!'
- [Erro comum] Deixar centenas de linhas comentadas ou sem referência 'vai que precisamos depois' em vez de confiar no controle de versão.

### Links
- [complements] **legacy-code/big-class-responsibilities**: O Capítulo 20 eleva o Scratch Refactoring à Heurística #6 ('Quando Tudo Falhar, Faça Scratch Refactoring', p. 264) e reforça o alerta contra apego excessivo em 'After Extract Class' (p. 268).

- **Termos de busca:** Scratch Refactoring throw away never check in false view of system over-attached Delete Unused Code version-control systems dead code

---

## Todas as 1 Figuras Inspecionadas (Redesenhos Originais)

### Figure 16.1 (p. 210, PDF 233) — Esboço Informal de Exploração de Código no Verso de um Memorando
- **O que mostra:** Recriação do desenho informal feito por Feathers no verso de um memorando com um colega: linhas `Level A` e `Level B` apontando para o oval `dispatcher`, ramificando para `local` e `remote`; `Level B` também ligando para `offline`; e uma seta vertical dupla rotulada `C Child` / `C Child` à esquerda.
- **Como ler:** Não procure semântica UML formal — o ponto central da Figura 16.1 é que bolhas e setas crípticas são perfeitamente válidas quando apoiam a compreensão compartilhada ao ler código.
- **Insight:** A precisão vive na conversa e no modelo mental compartilhado dos programadores, não na sintaxe do diagrama.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-16-1.svg

```text
Level A ---------------> (dispatcher) --+--> (local)
Level B --------+------>                +--> (remote)
  ^  C Child    |
  |  C Child    +---> (offline)
  v
```
