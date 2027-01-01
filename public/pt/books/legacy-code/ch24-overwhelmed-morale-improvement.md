# WELC Capítulo 24: Estamos Sobrecarregados. Isso Não Vai Melhorar

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 319–322 (PDF 342–345)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch24-overwhelmed-morale-improvement
- **Cobertura do Ledger:** 1 extracted, 0 merged, 0 skipped (1/1 accounted; pending Step 4 blind exam)

> **Resumo direto:** Sustentar energia em um sistema legado gigante é tanto psicológico quanto técnico. Fantasiar sobre reescritas green-field é ilusão — organizações movem suas 'melhores pessoas (e às vezes os encrenqueiros!)' para um time substituto que acaba esmagado em jornada dupla perseguindo um sistema vivo que continua recebendo features urgentes, até todos verem que quem mantém o legado cuida do investimento real da empresa. Prosperar vem de reconectar-se ao prazer de programar, trabalhar com gente que você respeita, participar da comunidade, praticar TDD fora do trabalho e — quando o moral cair — **escolher o conjunto de classes mais feio e insuportável do projeto e colocá-lo sob testes em equipe** para criar **oásis de bom código**.

## §24.1 · Reconectando-se ao Motivo de Programar e Por Que 'A Grama Não É Mais Verde' em Times de Reescrita Green-Field (pp. 319–320)

> **Ideia simples:** O salário paga as contas, mas evitar o desânimo em código legado exige reconectar-se ao que torna programar divertido e digno de maestria — qualquer que seja o sistema. Não inveje times de reescrita green-field: repetidamente, empresas movem seus melhores devs (e às vezes encrenqueiros!) para 'criar o sistema substituto com arquitetura melhor', mas clientes não podem esperar e features urgentes entram no sistema antigo — prendendo o time green-field em dias, noites e fins de semana de trabalho dobrado perseguindo um alvo móvel que não conseguem substituir.

**Descobrindo O Que Há Para Você (p. 319):** Trabalhar em código legado é inegavelmente difícil. Não há nada de errado no salário, mas prosperar exige conectar-se (ou reconectar-se) ao prazer de programar — lembrar da empolgação diante do primeiro computador, vendo algo a aprender e dominar. Quando você e alguns colegas se conectam ao que é divertido na programação, **não importa o tipo de sistema** — vocês fazem coisas legais nele. A alternativa é o puro **desânimo**, e 'francamente, todos merecemos mais do que isso'.

**Anatomia da Armadilha da Reescrita Green-Field (pp. 319–320):** Quem mantém legado costuma desejar projetos do zero, mas Feathers descreve o roteiro recorrente que presenciou inúmeras vezes:
1. O sistema existente fica turvo e lento para mudar; a frustração cresce.
2. A empresa move suas **melhores pessoas (e às vezes seus encrenqueiros!)** para um novo time encarregado de *'criar o sistema substituto com arquitetura melhor'*
3. No começo tudo é ótimo, enquanto o resto do time mantém o sistema em produção.
4. O negócio avalia cada nova feature e descobre que o cliente não pode esperar — logo **as mudanças entram nos DOIS sistemas**.
5. O time green-field cai em **jornada dupla**, tentando substituir um alvo em movimento constante — trabalhando **dias, noites e fins de semana** enquanto fica claro que não vão conseguir substituir o sistema antigo.
6. Por fim, a organização percebe que quem mantém o legado está **cuidando do investimento crítico do qual todos dependerão no futuro**. Veredito (p. 320): **'A grama realmente não é muito mais verde no desenvolvimento green-field.'**

### Princípio: Rejeite a Ilusão da Reescrita Green-Field e Ancore Sua Motivação em Ofício, Aprendizado e Cuidado com o Investimento
- **Regra:** Reconheça que reescritas green-field quase sempre perseguem um alvo vivo em jornada dupla exaustiva; invista sua energia em dominar a transformação incremental do sistema que realmente sustenta o negócio.
- **Por que vale:** Sistemas legados são ativos geradores de receita; enxergar-se como cirurgião qualificado em vez de zelador de segunda classe evita cinismo e esgotamento.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Enquadra o moral na pergunta 'o que há para você nisso' além do salário e na reconexão com a diversão/maestria de programar (p. 319).
- Narra o ciclo completo da falha de times green-field ('melhores pessoas e às vezes encrenqueiros', trabalho dobrado perseguindo sistema vivo, dias/noites/fins de semana, percepção de que o legado é o investimento real; 'A grama não é mais verde', pp. 319–320).

**Inferência:**
- A narrativa de Feathers converge com o alerta clássico contra reescritas big-bang e com a evolução incremental do padrão Strangler Fig.

*O cenário aplica o diagnóstico das pp. 319–320 a uma proposta executiva de 'criar a v2 do zero'.*

### Exemplo Prático (Criado): Respondendo a uma Proposta de Reescrita Green-Field v2 com Costuras Incrementais no Legado
- **Cenário:** A diretoria propõe puxar 5 engenheiros seniores para uma 'reescrita v2' de 9 meses enquanto 6 engenheiros mantêm a v1 sob forte demanda comercial.
- **Implementação:** Mostre a conta do alvo móvel em dose dupla (toda feature urgente da v1 será feita duas vezes) e proponha manter o time unido colocando os módulos de maior churn da v1 sob testes rápidos para evoluí-los incrementalmente.

```text
Green-Field v2 Trap: v1 keeps shipping features -> v2 chases moving target -> 2x work -> burnout & cancellation
Incremental Stewardship: Keep team unified -> cover high-churn v1 seams -> evolve architecture inside live investment
```

- **Resultado:** Evita burnout em dois times e canaliza o orgulho técnico diretamente para resgatar o sistema vivo gerador de receita.

### Como Aplicar
1. Identifique o que pessoalmente energiza você no ofício de engenharia (elegância de testes, quebra-cabeças de refatoração, mentoria) além do salário.
2. Quando propuserem uma reescrita big-bang, modele explicitamente o custo de 'alvo móvel em dose dupla' de entregar features nos dois sistemas.
3. Posicione internamente o cuidado com o legado como gestão do principal investimento gerador de receita da empresa.
- **Onde usar:** Times sofrendo burnout em legado ou diante de propostas para montar um time paralelo de reescrita green-field.
- **Quando NÃO usar:** Não confunda cuidado pragmático com legado com recusar migrações necessárias quando a plataforma subjacente chegou ao fim de vida.
- **Verificação:** Nenhum time sombra duplica features em produção e os engenheiros articulam metas concretas de aprendizado técnico dentro da base viva.

### Trade-Offs e Erros Comuns
- **Time separado de reescrita green-field vs. evolução incremental unificada?** Green-field começa rápido e empolgante mas quase sempre trava sob paridade em dose dupla; evolução incremental começa mais dura mas entrega valor contínuo em produção sem risco de cancelamento.
- [Erro comum] Dividir o time em 'construtores green-field de elite' e 'mantenedores de legado', gerando ressentimento e fracasso em dose dupla.
- [Erro comum] Tratar o trabalho em legado como fardo temporário só pelo salário até o cinismo dominar.

### Links
- [relates-to] **legacy-code/changing-software**: Completa o arco iniciado nos quatro motivos de mudança do Capítulo 1 tratando a psicologia humana de sustentar o legado no longo prazo.

- **Termos de busca:** We Feel Overwhelmed morale paycheck fun first computer dejection green-field replacement team best people trouble-makers double-duty days nights weekends grass isn't greener tending the investment

---

## §24.2 · Atitude Acima do Tamanho da Base ('10 Anos / 10% Melhor'), Comunidade e TDD Paralelo, Atacar as Classes Mais Feias e Criar 'Oásis de Bom Código' (pp. 320–321)

> **Ideia simples:** Mesmo times dedicados desanimam pensando *'Poderíamos trabalhar 10 anos nesta base e não melhorar nem 10%'* — mas Feathers viu times animados com milhões de linhas legadas e times tristes com código muito mais limpo! Atitude, colegas que você respeita e sabem se divertir, conexão com a comunidade (listas, conferências) e TDD em projetinhos paralelos (sentir um harness rápido para perceber que o trabalho TAMBÉM pode ser assim) viram o jogo. Quando o moral cair por culpa da qualidade do código, faça a jogada clássica de Feathers: **escolha o conjunto de classes mais feio e insuportável do projeto e coloque-o sob testes em equipe** — retomando o controle e cultivando **oásis de bom código**.

**Ambiente Respeitoso e Conexão com a Comunidade (p. 320):** Embora programadores costumem ser solitários, nada substitui trabalhar com **pessoas que você respeita e sabem se divertir trabalhando** (Feathers conta que fez alguns de seus melhores amigos no trabalho). Conecte-se também além da empresa — **listas de discussão na Internet, conferências, networking** — para trocar estratégias e manter vivo o gosto pelo ofício.

**Vencendo o Desânimo dos '10 Anos / 10% Melhor' e Atitude Acima do Tamanho (p. 320):** Times dedicados enfrentam outra forma de desânimo diante da escala: *'Poderíamos trabalhar 10 anos aqui e não melhorar mais de 10%.'* Feathers rebate com experiência real: visitou times com **milhões de linhas de código legado** encarando cada dia como um desafio divertido de melhoria, E times com **bases muito melhores** completamente desanimados. **'A atitude que trazemos para o trabalho é importante.'**

**TDD Fora do Trabalho para Calibrar a Sensação (p. 320):** **'Faça TDD em algum código fora do trabalho. Programe um pouco por diversão.'** Sentir o ritmo ágil de projetos pequenos mostra que o projeto grande do trabalho **pode ter exatamente a mesma sensação** quando você coloca as peças em que trabalha num harness de testes rápido!

**O Reset Clássico de Moral — Atacar as Classes Mais Feias e Criar 'Oásis de Bom Código' (pp. 320–321):** Quando o moral do time está baixo *por causa da qualidade do código*, Feathers receita uma intervenção que viu funcionar repetidamente: **'Escolha o conjunto de classes mais feio e insuportável do projeto e coloque-o sob testes. Quando vocês enfrentam o pior problema juntos como time, passam a se sentir no controle da situação.'** Conforme o controle cresce, surgem **'oásis de bom código'** — onde trabalhar volta a ser genuinamente prazeroso!

### Princípio: Retome o Controle do Time Conquistando Primeiro as Classes Mais Feias e Cultivando Oásis Crescentes de Bom Código
- **Regra:** Pare de medir sucesso por deixar 100% de um repositório de milhões de linhas perfeito; mobilize o time para colocar o núcleo mais temido sob testes rápidos, pareie com colegas apaixonados e expanda oásis limpos nas áreas mais alteradas.
- **Por que vale:** Vencer o módulo mais assustador quebra a impotência aprendida imediatamente, e oásis de código testado tornam o dia a dia prazeroso muito antes de toda a base mudar.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Recomenda trabalhar com colegas respeitados que se divertem e conectar-se à comunidade via listas de discussão e conferências (p. 320).
- Contrasta o desânimo de '10 anos / 10% melhor' com times felizes em bases de milhões de linhas vs. times desanimados em bases mais limpas ('A atitude que trazemos é importante', p. 320).
- Aconselha praticar TDD fora do trabalho por diversão, escolher as classes mais feias e insuportáveis para colocar sob teste em equipe quando o moral cair e criar 'oásis de bom código' (pp. 320–321).

**Inferência:**
- Atacar as classes mais temidas funciona porque times raramente tocam em 90% de uma base de milhões de linhas — criar oásis limpos nos 10% quentes transforma 90% da experiência diária.

*O plano traduz a intervenção de moral das pp. 320–321 em um 'Kickoff de Oásis' concreto de uma sprint.*

### Exemplo Prático (Criado): Sessão em Equipe 'Módulo Mais Feio Sob Teste' para Criar o Primeiro Oásis de Bom Código
- **Cenário:** O moral cai em um ERP legado de 2M linhas porque toda sprint esbarra em `InvoiceEngine.cpp` (3.800 linhas, 0 testes), dando sensação de que nada vai melhorar.
- **Implementação:** Reserve 2 tardes para o time inteiro parear/fazer mob colocando `InvoiceEngine.cpp` num harness rápido de testes unitários com costuras dos Caps. 9/25, celebre a primeira suíte verde e proteja o novo oásis a cada PR.

```text
Step 1: Vote on the single ugliest, most dreaded cluster (e.g., InvoiceEngine)
Step 2: Team-break its top 3 dependencies -> first millisecond unit tests pass
Step 3: Label & expand the Oasis -> every new feature nearby lands in fast-test rhythm
```

- **Resultado:** Muda a psicologia do time de resignação impotente para protagonismo ativo em uma única semana.

### Como Aplicar
1. Faça uma votação rápida no time para eleger o conjunto de classes mais feio e insuportável que causa dor diária.
2. Enfrente esse pior conjunto em equipe até colocá-lo rodando em testes rápidos, provando que nada no repositório é intocável.
3. Sustente a energia praticando pequenos exercícios divertidos de TDD fora do trabalho e trocando táticas com pares e comunidades.
- **Onde usar:** Qualquer equipe de engenharia enfrentando baixo moral causado pela qualidade de um legado gigantesco.
- **Quando NÃO usar:** Não tente refatorar uniformemente um milhão de linhas — foque estritamente em criar oásis nas áreas temidas e frequentemente alteradas.
- **Verificação:** O conjunto de classes mais temido do time agora roda num harness abaixo de 1 segundo e os devs expandem visivelmente os oásis testados no trabalho diário.

### Trade-Offs e Erros Comuns
- **Começar por classes periféricas fáceis vs. enfrentar as classes mais feias primeiro quando o moral está baixo?** Classes fáceis treinam mecânica, mas vencer o pior monstro em equipe traz uma virada psicológica incomparável — provando que o time controla a base, e não o contrário.
- [Erro comum] Cair no fatalismo de '10 anos / 10% melhor' achando que a base precisa ficar 100% perfeita para o trabalho voltar a ser prazeroso.
- [Erro comum] Isolar-se dentro de um time desmotivado em vez de conectar-se com colegas respeitados e a comunidade mais ampla de engenharia.

### Links
- [complements] **legacy-code/monster-methods**: Combina o arsenal técnico para métodos monstro do Capítulo 22 com a tática psicológica do Capítulo 24 de vencer as classes mais feias em equipe para criar oásis de bom código.

- **Termos de busca:** 10 years 10 percent better millions of lines attitude respectful teammates fun mailing lists conferences TDD outside work ugliest most obnoxious classes team control oases of good code

---

## Todas as 0 Figuras Inspecionadas (Redesenhos Originais)
