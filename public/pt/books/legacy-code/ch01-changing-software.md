# WELC Capítulo 1: Alterando Software

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 3–8 (PDF 26–31)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch01-changing-software
- **Cobertura do Ledger:** 8 extracted, 4 merged, 0 skipped (12/12 accounted; pending Step 4 blind exam)

> **Resumo direto:** Toda edição em software se encaixa em um de quatro motivos — adicionar uma funcionalidade, corrigir um bug, melhorar o design (refatoração) ou otimizar o uso de recursos —, mas em todos eles o desafio técnico central é idêntico: alterar uma pequena fatia de comportamento preservando uma superfície imensa de comportamento existente em que os usuários confiam. Como evitar mudanças faz classes crescerem, habilidades enferrujarem e o medo se multiplicar — enquanto apenas 'se esforçar mais' não prova nada —, times precisam de técnicas mecânicas para saber o que mudar, confirmar que funcionou e garantir que nada quebrou.

## §1.1 · Quatro Motivos para Alterar Software: Por Que Mudança Comportamental Importa Mais Que o Rótulo Feature vs. Bug (pp. 3–5)

> **Ideia simples:** Organizações discutem sem fim se uma demanda é 'funcionalidade' ou 'correção de bug', mas tecnicamente o que define o risco é se você está adicionando comportamento novo ou alterando/removendo comportamento existente em que os usuários confiam. Mesmo adições puras de código alteram sutilmente o comportamento assim que são conectadas à interface ou ao fluxo de execução.

Feathers abre a mecânica da mudança listando os quatro motivos principais para alterar software (p. 3): (1) Adicionar uma funcionalidade, (2) Corrigir um bug, (3) Melhorar o design e (4) Otimizar o uso de recursos. Embora a literatura já tratasse de refatoração, Feathers amplia a análise para os cenários mais espinhosos de código legado.

Com um exemplo concreto de aplicação web (pp. 3–4) — uma gerente pede para mover o logotipo da empresa da esquerda para a direita da página e animá-lo na próxima versão —, Feathers mostra que 'correção de bug' vs. 'nova funcionalidade' depende do ponto de vista. Para a cliente, trata-se de corrigir um problema; para os desenvolvedores, é trabalho novo e uma funcionalidade; contratos e iniciativas de qualidade frequentemente forçam a separação contábil. Tecnicamente, esses rótulos mascaram uma distinção muito mais crítica: adicionar comportamento novo versus alterar ou remover comportamento antigo.

Princípio destacado em quadro (p. 4): 'Comportamento é a coisa mais importante no software. É dele que os usuários dependem. Usuários gostam quando adicionamos comportamento (desde que seja o que realmente queriam), mas se alterarmos ou removermos comportamento de que dependem (introduzindo bugs), eles deixam de confiar em nós.' Mover o logotipo adiciona comportamento (aparece à direita) e remove comportamento (desaparece da esquerda). Mesmo adicionar um logotipo onde não havia nenhum exige checar se algo era renderizado naquela posição.

Para oferecer uma distinção prática aos programadores, Feathers contrapõe modificar código existente (incluindo HTML, que também conta como código) — que pode alterar comportamento existente — a apenas adicionar código novo e chamá-lo — que normalmente adiciona comportamento. Ele demonstra isso na classe Java `CDPlayer` (pp. 4–5): `CDPlayer` possui `addTrackListing(Track track)`. Adicionar o método `replaceTrackListing(String name, Track track)` não adiciona nem altera comportamento em execução enquanto ninguém o chamar. Ao acrescentar um novo botão na interface para acionar `replaceTrackListing`, o sistema ganha o novo comportamento E altera sutilmente o comportamento existente (a UI renderiza diferente e leva cerca de um microssegundo a mais para exibir) — mostrando que é quase impossível adicionar comportamento sem alterar o comportamento existente em algum grau.

### Princípio: Classifique Mudanças pelo Impacto Comportamental, Não pelo Rótulo do Ticket
- **Regra:** Avalie cada edição separando qual comportamento novo está sendo adicionado de qual comportamento existente (usado por clientes) pode ser alterado ou removido.
- **Por que vale:** A confiança do usuário desaba quando comportamentos dos quais ele depende quebram; distinguir adições puras de código (inativas até serem chamadas) de edições em fluxos ativos expõe imediatamente o risco real de regressão.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Enumera os quatro motivos principais para alterar software: adicionar funcionalidade, corrigir bug, melhorar design e otimizar uso de recursos (p. 3).
- Usa o exemplo de mover o logo da empresa na web (esquerda para direita + animação) para provar que feature vs. bug é subjetivo, enquanto mudança comportamental é tecnicamente decisiva (pp. 3–4).
- Afirma em quadro de destaque que comportamento é o mais importante no software e quebrar comportamento existente destrói a confiança dos usuários (p. 4).
- Usa a classe Java CDPlayer (addTrackListing -> adição de replaceTrackListing + botão na UI) para mostrar que código não chamado não altera nada, mas conectá-lo altera renderização e tempo em ~1 microssegundo (pp. 4–5).

**Inferência:**
- Preparar nova lógica em métodos ou classes isolados e ainda não chamados (como formalizam as táticas Sprout do Capítulo 6) explora o insight do CDPlayer: risco comportamental zero ao desenvolver e testar o código novo, concentrando o risco apenas no único ponto de chamada.
- Mudanças não funcionais como layout de renderização ou latência contam como mudanças comportamentais quando usuários ou SLAs dependem delas.

*A listagem abaixo reproduz a progressão exata da classe Java CDPlayer de Feathers nas pp. 4–5, anotada com seus três estágios comportamentais.*

### Exemplo Prático (Criado): CDPlayer: Adição de Método Inativo vs. Conexão na UI (Exemplo do Livro, pp. 4–5)
- **Cenário:** Uma classe Java CDPlayer suporta addTrackListing(Track track). Precisamos adicionar substituição de faixas e expor isso aos usuários.
- **Implementação:** Primeiro adicione replaceTrackListing(String name, Track track) em CDPlayer (mudança comportamental zero enquanto não chamado). Depois, conecte um novo botão na UI do CDPlayer para acioná-lo — introduzindo o novo comportamento e alterando sutilmente o layout e o tempo de exibição (~1 microssegundo).

```text
// Stage 1: Existing class (p. 4)
public class CDPlayer {
    public void addTrackListing(Track track) { ... }
}

// Stage 2: Adding uncalled method -> NEITHER adds nor changes behavior (p. 5)
public class CDPlayer {
    public void addTrackListing(Track track) { ... }
    public void replaceTrackListing(String name, Track track) { ... }
}

// Stage 3: Adding UI button calling replaceTrackListing()
// -> Adds new behavior AND subtly changes existing UI rendering + ~1us timing.
```

- **Resultado:** Separa a preparação aditiva de risco zero da transição exata no ponto de chamada onde o risco de regressão comportamental começa.

### Como Aplicar
1. Ignore a taxonomia do ticket ('bug' vs. 'feature') ao avaliar risco técnico; pergunte quais comportamentos existentes precisam permanecer inalterados.
2. Identifique se a edição modifica código/HTML ativo existente ou adiciona métodos/classes isolados.
3. Construa a nova lógica primeiro em métodos/classes não chamados, teste-a de forma independente e minimize a superfície de conexão no código ativo.
- **Onde usar:** Antes de editar qualquer módulo legado, template de UI ou handler de serviço durante o planejamento e revisão de PR.
- **Quando NÃO usar:** Não trate mudanças 'puramente aditivas' em UI ou API como isentas de risco; conectá-las ainda altera renderização, latência, memória ou contratos.
- **Verificação:** Tanto o comportamento novo quanto os comportamentos adjacentes que devem permanecer intactos estão listados antes da edição.

### Trade-Offs e Erros Comuns
- **Modificar código existente inline vs. adicionar código novo isolado e conectar uma única chamada?** Edições inline misturam comportamento novo e antigo em lógica sem testes, multiplicando o risco de regressão; a preparação aditiva confina o risco comportamental à costura de conexão ao custo de um pequeno método ou classe extra.
- [Erro comum] Assumir que uma 'pequena correção de bug' ou 'ajuste cosmético de HTML' tem baixo risco de regressão sem verificar o comportamento removido ou deslocado.
- [Erro comum] Tratar 'adicionar funcionalidade' como adição pura sem checar alterações sutis de renderização, latência ou efeitos colaterais.

### Links
- [extends] **legacy-code/not-much-time-sprout-wrap**: O Capítulo 6 operacionaliza essa distinção entre adicionar código novo e editar código existente por meio de Sprout Method, Sprout Class, Wrap Method e Wrap Class.
- [extends] **fundamentos-arq/evolutionary-architecture**: Conecta a disciplina de preservação comportamental em nível de código de Feathers às fitness functions arquiteturais do FSA2 que protegem invariantes continuamente.

- **Termos de busca:** four reasons change software adding feature fixing bug improving design optimizing resource usage company logo CDPlayer addTrackListing replaceTrackListing behavioral change user trust

---

## §1.2 · Melhorando o Design (Refatoração) vs. Otimização: Mantendo a Funcionalidade Invariante (pp. 5–6)

> **Ideia simples:** Tanto a refatoração quanto a otimização mantêm a funcionalidade existente rigorosamente constante enquanto alteram uma outra dimensão: a refatoração muda a estrutura interna do programa visando manutenibilidade (em pequenos passos apoiados por testes, sem ser simples reformatação nem reescrita arriscada), enquanto a otimização muda o uso de recursos (geralmente tempo ou memória).

Melhorar o design significa alterar a estrutura do software para torná-lo mais fácil de manter preservando intacto o seu comportamento; perder ou corromper comportamento nesse processo cria um bug — motivo pelo qual muitos programadores evitam melhorar o design (p. 5).

Feathers define refatoração contrastando-a com os dois extremos da 'limpeza geral' (p. 5): refatorar NÃO é fazer reformatação cosmética de baixo risco no código-fonte, tampouco é reescrever de forma invasiva e arriscada grandes trechos de código. Refatorar é executar uma série de pequenas modificações estruturais, sustentadas por testes que confirmam passo a passo a preservação do comportamento, para tornar o código mais fácil de alterar. Feathers ressalta uma nuance importante: não deve haver mudanças funcionais durante a refatoração, embora o comportamento de desempenho possa variar ligeiramente para melhor ou pior com as mudanças estruturais.

Otimização compartilha exatamente a mesma restrição fundamental da refatoração — manter a funcionalidade idêntica — mudando apenas o eixo alvo (p. 6). Em ambas, o desenvolvedor assume o compromisso: 'Vamos manter a funcionalidade exatamente igual, mas vamos mudar outra coisa.' Na refatoração, essa 'outra coisa' é a estrutura do programa (manutenibilidade). Na otimização, essa 'outra coisa' é algum recurso consumido pelo programa, normalmente tempo de execução ou memória.

### Princípio: Altere Apenas Um Eixo por Vez Mantendo a Funcionalidade Invariante
- **Regra:** Execute refatoração (apenas estrutura) e otimização (apenas tempo/memória) como passos separados, pequenos e verificados por testes, em vez de misturá-los com edições de funcionalidades ou reescritas especulativas.
- **Por que vale:** Manter a funcionalidade constante permite que testes automatizados apontem imediatamente qualquer desvio comportamental acidental causado por uma edição estrutural ou de desempenho.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Define refatoração como melhorar o design sem mudar comportamento por meio de pequenas modificações estruturais apoiadas por testes — distinguindo-a explicitamente de reformatação de baixo risco e reescritas arriscadas (p. 5).
- Observa que refatoração proíbe mudanças funcionais, mesmo que alterações estruturais possam modificar o desempenho incidentalmente (p. 5).
- Mostra que otimização espelha a refatoração ao manter a funcionalidade invariante enquanto altera o uso de recursos, tipicamente tempo ou memória (p. 6).

**Inferência:**
- Separar commits de refatoração de commits de funcionalidade/bug e de otimização operacionaliza diretamente a regra de invariância de Feathers na revisão de código.
- Otimizar código sem testes unitários que travem o comportamento E benchmarks de desempenho arrisca quebrar funcionalidade e velocidade ao mesmo tempo.

*O fluxo em dois commits abaixo é um exemplo criado originalmente ilustrando a separação de invariantes entre refatoração e otimização descrita por Feathers.*

### Exemplo Prático (Criado): Separando Refatoração Estrutural de Otimização de Tempo/Memória em um Agregador de Relatórios
- **Cenário:** Um agregador legado de cobrança leva 12 segundos e está emaranhado em um método de 400 linhas com laços aninhados e parsing duplicado de impostos.
- **Implementação:** Fase A (Apenas Refatoração): trave as saídas atuais com testes unitários e extraia métodos auxiliares coesos sem mexer na complexidade algorítmica ou nas saídas funcionais. Fase B (Apenas Otimização): substitua a busca linear O(N^2) dentro do auxiliar isolado por um índice HashMap verificando que a mesma suíte de testes segue verde e o tempo cai abaixo de 150ms.

```text
Commit 1 [REFACTOR]: Structure = CHANGES | Functionality = INVARIANT | Resource = ~unchanged
  -> Extract parseTaxRule() & lookupAccount() under green unit tests
Commit 2 [OPTIMIZE]: Structure = minimal  | Functionality = INVARIANT | Resource = CHANGES (12s -> 140ms)
  -> Swap O(N^2) scan for Map<AccountId, Account> inside lookupAccount(), re-run exact same tests
```

- **Resultado:** Evita diffs emaranhados onde um bug introduzido por edições estruturais fica mascarado por mudanças algorítmicas.

### Como Aplicar
1. Confirme se o passo atual é refatoração (muda estrutura, funcionalidade fixa) ou otimização (muda tempo/memória, funcionalidade fixa).
2. Coloque testes rápidos ao redor da funcionalidade alvo antes de mexer em estrutura ou uso de recursos.
3. Avance em pequenos passos verificados — rodando testes após cada edição — em vez de reescrever blocos inteiros.
- **Onde usar:** Ao limpar módulos emaranhados antes de novas funcionalidades ou otimizar gargalos de CPU/memória em serviços legados.
- **Quando NÃO usar:** Evite chamar reescritas sem testes de 'refatoração' — sem testes verificando comportamento preservado, uma reescrita é Editar e Rezar.
- **Verificação:** Os testes unitários existentes passam inalterados antes e depois da etapa de refatoração ou otimização.

### Trade-Offs e Erros Comuns
- **Pequenos passos de refatoração apoiados por testes vs. reescrita total de um módulo ruim?** Reescrever parece mais rápido no início, mas frequentemente descarta casos de borda não documentados; pequenas refatorações apoiadas por testes preservam o comportamento existente incrementalmente e mantêm o sistema entregável a cada passo.
- [Erro comum] Confundir reformatação cosmética de código ou reescritas arriscadas com refatoração disciplinada.
- [Erro comum] Misturar correções comportamentais, refatorações estruturais e otimizações de desempenho em uma única edição sem testes.

### Links
- [extends] **legacy-code/tools**: O Capítulo 5 cita a definição de refatoração de Martin Fowler (1999) e mostra como até ferramentas automatizadas podem violar silenciosamente a preservação de comportamento.
- [extends] **ai-engineering/inference-optimization**: Espelha a regra de otimização de inferência do AIE: otimize latência/memória (quantização, KV cache, batching) mantendo a qualidade da tarefa invariante por meio de avaliações.

- **Termos de busca:** improving design refactoring general cleanup reformatting rewriting small structural modifications optimization resource usage time memory functionality invariant

---

## §1.3 · Juntando Tudo: As Três Dimensões da Mudança, as Duas Matrizes e a Preservação do Comportamento Existente (pp. 6–7)

> **Ideia simples:** Separar 'Nova Funcionalidade' de 'Funcionalidade' existente revela uma unificação surpreendente: Adicionar Funcionalidade, Refatorar e Otimizar TODOS mantêm a funcionalidade existente invariante, e até Corrigir um Bug altera apenas uma fração mínima diante de tudo que deve permanecer igual (Figura 1.1). A verdadeira dificuldade é não saber quanto desse vasto comportamento existente está em risco quando editamos.

Feathers sintetiza os quatro motivos de mudança ao longo de três dimensões que podem variar em um sistema (p. 6): Estrutura, Funcionalidade e Uso de Recursos. Na sua primeira matriz de 3 linhas (p. 6, topo), Refatoração e Otimização parecem superficialmente similares porque ambas deixam Funcionalidade inalterada ('—') enquanto alteram Estrutura (Refatoração) ou Uso de Recursos (Otimização), ao passo que Adicionar Funcionalidade e Corrigir Bug alteram tanto Estrutura quanto Funcionalidade.

Em seguida, Feathers refina a matriz dividindo Funcionalidade em duas linhas: 'Nova Funcionalidade' e 'Funcionalidade' existente (p. 6, base, tabela de 4 linhas). Esse único refinamento inverte a intuição: Adicionar Funcionalidade altera Estrutura e Nova Funcionalidade, mantendo invariantes a Funcionalidade existente ('—') e o Uso de Recursos ('—'). Assim, Adicionar Funcionalidade, Refatorar e Otimizar TODOS mantêm a funcionalidade existente invariante! Mesmo ao examinar Corrigir um Bug — a única coluna em que a Funcionalidade existente muda — a fatia alterada costuma ser minúscula perto da massa de comportamento que não pode mudar.

A Figura 1.1 ('Preserving behavior', p. 7) torna essa assimetria visualmente óbvia: uma barra larga de Comportamento Existente supera em muito a fina borda de Comportamento Novo. Na prática, enfrentamos uma dupla missão: (1) acertar a pequena mudança desejada e (2) preservar o imenso comportamento ao redor. Preservar comportamento exige muito mais do que 'não mexer no resto do código' — precisamos SABER que ele não mudou. Como raramente sabemos quanto do comportamento existente está silenciosamente em risco em uma edição, Feathers conclui que entendimento é a chave para mudanças seguras, destacando no quadro da p. 7: 'Preservar o comportamento existente é um dos maiores desafios do desenvolvimento de software. Mesmo quando alteramos funcionalidades principais, frequentemente temos áreas muito grandes de comportamento que precisamos preservar.'

### Princípio: A Preservação Domina Toda Mudança em Software
- **Regra:** Trate toda adição de funcionalidade, correção de bug, refatoração e otimização primariamente como um problema de preservação de comportamento: verifique o que precisa permanecer inalterado, não apenas o que é novo.
- **Por que vale:** Como o raio de impacto desconhecido no comportamento existente supera de longe a pequena superfície alterada, verificar a preservação é o principal determinante de segurança em produção.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Identifica três dimensões gerais que mudam: estrutura, funcionalidade e uso de recursos (p. 6).
- Apresenta a tabela de 3 linhas (Estrutura / Funcionalidade / Uso de Recursos) e a refina na tabela de 4 linhas separando Nova Funcionalidade de Funcionalidade existente (p. 6).
- Desenha a Figura 1.1 mostrando o Comportamento Existente ocupando quase toda a barra contra uma pequena fatia de Comportamento Novo (p. 7).
- Explica que o verdadeiro desafio não é apenas o tamanho do comportamento existente, mas não saber quanto dele está em risco durante uma edição (p. 7).

**Inferência:**
- Essa matriz unificada de 4 linhas explica por que redes de proteção de regressão automatizadas (Capítulo 2) e análise de efeitos (Capítulo 11) trazem retorno equivalente para funcionalidades, correções, refatorações e otimizações.

*A matriz de auditoria de preservação abaixo é um exemplo criado originalmente aplicando a tabela de 4 linhas de Feathers (p. 6) a um backlog real de sprint.*

### Exemplo Prático (Criado): Mapeando Itens de Sprint na Matriz de 4 Linhas de Invariantes de Feathers
- **Cenário:** Um time de pagamentos tem quatro tickets simultâneos em um serviço legado de checkout: (1) adicionar pagamento por PIX QR, (2) corrigir arredondamento de imposto com 3 casas, (3) extrair TaxCalculator de CheckoutController e (4) reduzir consultas ao banco no checkout de 18 para 3.
- **Implementação:** Classifique cada ticket nas 4 linhas de Feathers (Estrutura, Nova Funcionalidade, Funcionalidade Existente, Uso de Recursos) para que cada PR trave explicitamente todas as linhas invariantes com testes antes do merge.

```text
Ticket                 | Structure | New Func | Existing Func | Resource  | Must-Preserve Invariant
-----------------------+-----------+----------+---------------+-----------+-------------------------
1. Add PIX QR          | Changes   | Changes  | ---           | ---       | Card/boleto checkout flows
2. Fix 3-dec rounding  | Changes   | ---      | Changes (tiny)| ---       | All 2-dec & exempt invoices
3. Extract TaxCalc     | Changes   | ---      | ---           | ---       | 100% tax outputs identical
4. 18 -> 3 DB queries  | ---       | ---      | ---           | Changes   | 100% payloads & side effects
```

- **Resultado:** Desloca a revisão de código de 'os 5% novos funcionam?' para 'provamos que os 95% inalterados não quebraram?'.

### Como Aplicar
1. Classifique sua tarefa usando a tabela de 4 linhas de Feathers (Estrutura, Nova Funcionalidade, Funcionalidade Existente, Uso de Recursos).
2. Enumere explicitamente as linhas '—' (invariantes) que precisam permanecer intactas.
3. Identifique quais comportamentos existentes estão potencialmente em risco ao longo do grafo de dependências antes de editar.
- **Onde usar:** Triagem de tarefas, descrições de PR e definição do escopo de testes antes de modificar código legado.
- **Quando NÃO usar:** Não assuma que 'não mexemos naquele arquivo' garante comportamento preservado quando há estado compartilhado, herança ou efeitos globais.
- **Verificação:** Cada linha invariante da matriz de 4 linhas possui um teste automatizado ou estratégia explícita de verificação.

### Trade-Offs e Erros Comuns
- **Testar apenas a fatia do comportamento novo vs. cobrir também a fatia em risco do comportamento existente?** Testar apenas o comportamento novo é mais rápido inicialmente, mas deixa desprotegida a barra gigante de Comportamento Existente da Figura 1.1; cobrir o comportamento existente em risco exige esforço inicial modesto e evita regressões silenciosas em produção.
- [Erro comum] Acreditar que 'preservar comportamento significa apenas deixar o resto do código quieto'.
- [Erro comum] Revisar PRs exclusivamente pela corretude das linhas novas sem verificar os invariantes do comportamento existente.

### Links
- [prerequisite] **legacy-code/reasoning-about-effects**: O Capítulo 11 responde diretamente ao problema 'quanto do comportamento existente está em risco?' levantado na p. 7 por meio de esboços de propagação de efeitos.
- [extends] **arch-hard-parts/architecture-decision-trade-offs**: Faz paralelo com a ênfase do SAHP em mapear raio de impacto e restrições arquiteturais invariantes antes de modificar sistemas acoplados em produção.

- **Termos de busca:** putting it all together structure functionality new functionality resource usage table Figure 1.1 preserving behavior existing behavior new behavior understanding risk

---

## §1.4 · Mudança Arriscada: Três Perguntas de Mitigação de Risco, a Espiral de Evitação e Por Que 'Tentar Mais' Falha (pp. 7–8)

> **Ideia simples:** Mudar com segurança exige responder a três perguntas: o que mudar, como saber que fizemos certo e como saber que não quebramos nada. Times que gerenciam risco evitando edições ('em time que está ganhando não se mexe') disparam uma espiral de degradação com métodos inchados, habilidades de refatoração enferrujadas e medo paralisante — e apenas contratar mais gente para revisar o código com mais calma ainda não prova que nada quebrou.

Para mitigar o risco de alterar código preservando comportamento, Feathers estabelece três perguntas fundamentais que todo desenvolvedor precisa responder (p. 8): (1) Quais mudanças precisamos fazer? (2) Como saberemos que as fizemos corretamente? (3) Como saberemos que não quebramos nada?

Feathers então questiona: 'Quanta mudança você pode bancar se cada mudança é arriscada?' A maioria dos times tenta gerenciar o risco de forma hiperconservadora minimizando edições — ora como política explícita ('Se não está quebrado, não mexa'), ora como hábito tácito ('Criar outro método para isso? Não, vou colocar as linhas aqui mesmo neste método onde consigo ver tudo — menos edição, mais seguro').

Evitar mudanças gera três consequências negativas cumulativas (p. 8): (1) Inchaço de código e sobrecarga cognitiva — classes e métodos existentes ficam cada vez maiores e mais difíceis de entender. Em sistemas bons, depois de estudar uma área você se sente calmo e confiante; em código mal estruturado, passar da análise para a edição parece 'pular de um penhasco para fugir de um tigre' — hesitando até não ter saída. (2) Atrofia de habilidades (ferrugem) — quem raramente quebra classes grandes enferruja; fazer isso algumas vezes por semana torna a prática rotineira e afia a intuição sobre o que pode ou não quebrar. (3) Medo crescente — times convivem diariamente com pavor de mudar o código, muitas vezes só percebendo o tamanho desse medo quando técnicas melhores o dissipam.

O Capítulo 1 termina desmontando a falsa alternativa óbvia: 'simplesmente tentar com mais cuidado' — contratar mais pessoas para que todos tenham tempo de sentar, analisar e escrutinar todo o código para fazer a mudança do jeito 'certo' (p. 8). Mesmo após escrutínio humano exaustivo, 'alguém realmente saberá se acertou?' Essa pergunta sem resposta prepara a virada do Capítulo 2 de Editar e Rezar para feedback automatizado rápido.

### Princípio: Substitua Evitação Baseada em Medo e Escrutínio Manual por Feedback Verificável
- **Regra:** Nunca gerencie risco de mudança empilhando código inline ou confiando apenas em revisão humana mais cuidadosa; construa mecanismos rápidos de verificação que respondam diretamente às três perguntas de mitigação de risco.
- **Por que vale:** Evitar edições estruturais acelera o inchaço do código, atrofia a prática de refatoração e gera paralisia no time, enquanto o escrutínio humano sozinho não prova preservação de comportamento.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Enuncia as três perguntas de mitigação de risco: (1) Quais mudanças precisamos fazer? (2) Como saberemos que fizemos corretamente? (3) Como saberemos que não quebramos nada? (p. 8).
- Cita as racionalizações clássicas de evitação ('Se não está quebrado, não mexa' e empilhar código inline para 'editar menos') e rastreia suas três consequências: classes maiores/mais difíceis ('pular de um penhasco para fugir de um tigre'), habilidades enferrujadas e medo generalizado (p. 8).
- Contesta a alternativa de 'tentar mais / contratar mais pessoas para escrutinar o código' perguntando se alguém realmente sabe se acertou depois (p. 8).

**Inferência:**
- O medo do time é um sinal diagnóstico de arquitetura e testes: quando desenvolvedores hesitam como se estivessem pulando de um penhasco antes de pequenas edições, o gargalo é falta de feedback e não falta de cuidado.

*O checklist pré-mudança abaixo é um exemplo criado originalmente transformando as três perguntas da p. 8 de Feathers em um portão de pull request.*

### Exemplo Prático (Criado): Quebrando o Hábito de 'Empilhar Inline' com um Portão de PR das 3 Perguntas
- **Cenário:** Um desenvolvedor encara um método OrderProcessor.process() de 600 linhas e propõe adicionar 25 linhas inline porque 'extrair um auxiliar pode quebrar algo'.
- **Implementação:** Exija responder às 3 perguntas de Feathers antes de editar: (1) Ponto exato de mudança = regra de elegibilidade de desconto; (2) Prova de corretude = 4 testes unitários em um método brotado (Sprout Method); (3) Prova de não quebra = testes de caracterização cobrindo os caminhos existentes do chamador.

```text
Q1 (What changes?):   Add seasonal tier check before total calculation.
Q2 (Done correctly?): 4 fast JUnit tests on newly sprouted applySeasonalDiscount().
Q3 (Nothing broken?): Characterization tests locking existing subtotal/tax/shipping outputs.
Result: Team practices small extractions weekly -> method shrinks instead of bloating, fear drops.
```

- **Resultado:** Substitui o empilhamento inline paralisante por um loop repetível de feedback que constrói fluência em refatoração toda semana.

### Como Aplicar
1. Escreva respostas explícitas às três perguntas de mitigação de risco de Feathers antes de mexer no código legado.
2. Questione qualquer proposta justificada por 'menos linhas editadas, então coloquei inline no método gigante'.
3. Pratique pequenas decomposições de classes e métodos apoiadas por testes com regularidade (várias vezes por semana) para manter o time afiado em vez de enferrujado.
- **Onde usar:** Normas de engenharia do time, templates de PR e mentoria para equipes paralisadas pelo medo de mexer em módulos legados críticos.
- **Quando NÃO usar:** Nunca tente curar a evitação empurrando reescritas imprudentes sem testes; reduza o risco primeiro com testes rápidos (Capítulo 2).
- **Verificação:** Toda mudança não trivial responde às três perguntas da p. 8 com verificações automatizadas concretas em vez de promessas de inspeção manual.

### Trade-Offs e Erros Comuns
- **Maior escrutínio manual de código (mais revisores/tempo) vs. investir esse tempo em verificação automatizada?** O escrutínio manual escala linearmente a cada edição futura e ainda não garante zero regressões; testes automatizados exigem investimento inicial modesto e entregam verificação repetível em milissegundos para sempre.
- [Erro comum] Operar sob 'Se não está quebrado, não mexa' enquanto empilha continuamente novos condicionais inline em métodos monstros.
- [Erro comum] Assumir que contratar mais pessoas para escrutinar o código elimina o risco de regressão.

### Links
- [prerequisite] **legacy-code/working-with-feedback**: O Capítulo 2 responde diretamente à pergunta final do Capítulo 1 ao contrapor Editar e Rezar com Cobrir e Modificar e feedback rápido de testes unitários.
- [extends] **legacy-code/overwhelmed-morale-improvement**: O Capítulo 24 retoma o medo psicológico e a desmotivação introduzidos na p. 8 e apresenta práticas concretas para reconstruir a confiança do time.

- **Termos de busca:** risky change three questions mitigate risk if not broke dont fix it inline stuffing jumping off a cliff avoid tiger rusty fear try harder scrutiny

---

## Todas as 1 Figuras Inspecionadas (Redesenhos Originais)

### Figure 1.1 (p. 7, PDF 30) — Preservando Comportamento: Comportamento Existente vs. Comportamento Novo
- **O que mostra:** Uma barra horizontal proporcional onde o Comportamento Existente ocupa mais de 90% da largura total e o Comportamento Novo ocupa apenas uma fina fatia na extremidade direita, ilustrando que nos quatro motivos para alterar software (adição de funcionalidade, correção de bug, refatoração e otimização) o volume de comportamento a preservar supera em muito o que é alterado intencionalmente.
- **Como ler:** Compare a ampla faixa azul de Comportamento Existente à esquerda com a estreita fatia laranja de Comportamento Novo à direita; as setas verticais destacam o que precisa permanecer invariante versus o que está sendo alterado intencionalmente.
- **Insight:** A parte mais difícil de alterar software não é escrever a pequena fatia nova — é saber quais partes da imensa barra de Comportamento Existente estão em risco e provar que não quebraram.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-1-1.svg

```text
+----------------------------------------------------------+----+
|                   Existing Behavior                      |New |
+----------------------------------------------------------+----+
                             ^                               ^
                             |                               |
                     Existing Behavior                  New Behavior
```
