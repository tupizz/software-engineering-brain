# WELC Capítulo 17: Minha Aplicação Não Tem Estrutura

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 215–226 (PDF 238–249)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch17-application-no-structure
- **Cobertura do Ledger:** 3 extracted, 0 merged, 0 skipped (3/3 accounted; pending Step 4 blind exam)

> **Resumo direto:** Sistemas longevos se espalham sem controle até que desenvolvedores só conheçam 'pontos de hack' recentes e cheguem a uma crise de reescrita ou se arrastem por anos. Como um arquiteto afastado do código diário inevitavelmente diverge da realidade, todo desenvolvedor que toca o código precisa compartilhar uma visão viva da arquitetura. Três práticas em equipe mantêm a arquitetura viva: (1) Contar a História do Sistema em 2–3 conceitos centrais (usando simplificações deliberadas como bússola para novas funcionalidades); (2) Naked CRC usando cartões em branco para instâncias e sobreposição para coleções; e (3) Escrutínio de Conversas — transformando conceitos falados recorrentes como `LockingPolicy` em abstrações reais no código, pois o design nunca 'acaba'.

## §17.1 · Por Que a Arquitetura Degrada ('Pontos de Hack' e Arquitetos Isolados) e Contando a História do Sistema (Estudo de Caso JUnit) (pp. 215–220)

> **Ideia simples:** Quando ninguém compartilha o quadro geral, desenvolvedores enfiam recursos novos nos 'pontos de hack' recentes — e nomear um arquiteto isolado falha porque código e slides divergem. Em um time de 20 onde só 3 conhecem a arquitetura, 17 cometem erros no escuro! Pratique 'Contar a História do Sistema' com pelo menos duas pessoas: explique toda a arquitetura em poucas frases com 2–3 conceitos (como `Test` e `TestResult` no JUnit), notando conscientemente as 'mentiras de simplificação' — e prefira designs de novas features que tornem a história curta menos mentirosa.

**Crescimento Desordenado, 'Pontos de Hack', 3 Obstáculos e Arquitetura Compartilhada (pp. 215–216):** Sob anos de pressão, desenvolvedores esquecem onde funcionalidades pertencem e vão direto aos **'pontos de hack'** recentes, levando a crises ('rearquitetar ou reescrever?') ou lentidão crônica. **Três obstáculos bloqueiam a consciência arquitetural (p. 215):** (1) o sistema é tão complexo que demora demais pegar o quadro geral; (2) é tão complexo que *não há* quadro geral; (3) o time vive em modo reativo apagando incêndios. Colocar um arquiteto isolado falha se ele não trabalhar no código dia a dia — senão o código e o desenho divergem. **'A verdade brutal é que arquitetura é importante demais para ficar restrita a poucas pessoas' (p. 216):** em um time de 20 onde só 3 conhecem a arquitetura, ou esses 3 se esgotam vigiando os 17, ou os 17 cometem erros! (Referencia também **Demeyer, Ducasse & Nierstrasz, *Object-Oriented Reengineering Patterns*, Morgan Kaufmann, 2002**.)

**Contando a História do Sistema (pp. 216–217):** Exige **pelo menos duas pessoas**. Pessoa A pergunta *'Qual é a arquitetura do sistema?'* Pessoa B explica em poucas frases usando apenas **2–3 conceitos centrais** como se A nada soubesse, e depois adiciona as camadas seguintes. Explicar tão resumidamente força simplificações que dão sensação de 'mentir' (ex.: dizer *'O gateway busca regras no banco ativo'* omitindo o working set) — **mas essas simplificações são preciosas**: revelam o ideal vs. gambiarras pragmáticas, criam um mapa mental e guiam decisões: prefira mudanças que **façam a história curta parecer menos mentirosa!** **Nomeando a Operação Mental — Abstração (p. 219):** Feathers destaca explicitamente que remover detalhes para comunicar uma visão breve do sistema é, na verdade, **abstração** — e praticá-la frequentemente revela novas abstrações úteis no código.

**Estudo de Caso JUnit e Teste de Encaixe Arquitetural (pp. 217–220):** Feathers resume o JUnit em dois conceitos: **`Test`** e **`TestResult`** (usuários criam testes, passam `TestResult`, falhas avisam `TestResult`, usuários consultam falhas). Lista **5 simplificações (p. 218)**: (1) há muitas outras classes; (2) objetos são criados por reflexão; (3) `Test` é interface implementada por `TestCase`; (4) listeners são notificados em vez de consultados; (5) testes reportam contagens + **errors** (problemas não checados) vs. **failures** (asserções falhadas). Camada 2 adiciona **`TestSuite`** (2 simplificações: reflexão + `Test` passa a si mesmo para `TestResult`, que chama de volta). **Teste de decisão (pp. 219–220):** Para adicionar um relatório de testes com **zero asserções**: (A) colocar `buildUsageReport()` em `TestCase` cria uma **mentira de omissão maior** (jogando relatórios em `TestCase`), enquanto (B) enviar a contagem de asserções ao `TestResult` e registrar um listener de relatório generaliza a história naturalmente — alinhando-se à arquitetura! **Pistas de Simplificação para Outros Frameworks xUnit (p. 218):** Notar as simplificações da história do JUnit mostra como outros frameworks xUnit simplificam seu design — especificamente: (a) **tornar `Test` uma classe concreta e eliminar `TestCase`**, e (b) **unificar errors e failures** para relatório uniforme.

### Princípio: Mantenha a Arquitetura Viva em Todo o Time Contando uma História de 2–3 Conceitos e Guiando Mudanças em Direção a Ela
- **Regra:** Explique regularmente a arquitetura do sistema em poucas frases com 2–3 conceitos centrais com o time; liste as simplificações e escolha designs de novas funcionalidades que diminuam — em vez de aumentar — essas omissões.
- **Por que vale:** Modelos mentais compartilhados amplificam a inteligência de todos os 20 desenvolvedores em vez de criar gargalo em 3 arquitetos, e histórias curtas denunciam desvios arquiteturais na hora.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Identifica 'pontos de hack', os 3 obstáculos à consciência arquitetural, a divergência de arquitetos isolados, a conta do time de 20 vs. 3 e Demeyer/Ducasse/Nierstrasz (2002) (pp. 215–216).
- Define 'Telling the Story of the System' (pelo menos 2 pessoas, 2–3 conceitos, simplificações) e percorre a história do JUnit em 3 camadas (5 + 2 simplificações, errors vs. failures) (pp. 216–219).
- Avalia adicionar relatório de testes sem asserção no JUnit (`TestCase.buildUsageReport` mentira maior vs. contagem em `TestResult` + listener) (pp. 219–220).
- Observa que as simplificações do JUnit indicam como outros frameworks xUnit simplificam o design: tornar `Test` classe concreta eliminando `TestCase` e unificar errors e failures em relatório uniforme (p. 218).
- Identifica explicitamente que remover detalhes para comunicar uma visão breve do sistema é **abstração** (que frequentemente revela novas abstrações) (p. 219).

**Inferência:**
- Comparar como dois engenheiros seniores do mesmo time contam a história em 3 frases expõe divergências arquiteturais ocultas antes que virem PRs conflitantes.

*O esquema resume exatamente a decisão arquitetural do relatório de zero asserções no JUnit das pp. 217–220 de Feathers.*

### Exemplo Prático (Criado): Usando a História de 2 Conceitos do JUnit (`Test` e `TestResult`) para Decidir Onde Uma Nova Feature Pertence (pp. 217–220)
- **Cenário:** Adicionar relatório de testes JUnit com zero asserções: colocar `buildUsageReport()` em `TestCase` ou enviar contagem de asserções para `TestResult` com um listener?
- **Implementação:** Teste ambas as opções contra a história central ('Testes rodam e informam ao TestResult o que ocorreu'). Jogar relatório em `TestCase` injeta responsabilidade estranha (mentira maior); informar contagem de asserções ao `TestResult` + listener generaliza a história com coerência.

```text
Core Story: Test runs --> reports run info --> TestResult --> notifies Listeners
  Option A (REJECT): TestCase.buildUsageReport()   => Bolder lie (new reporting role on TestCase!)
  Option B (ACCEPT): Test reports assertion count -> TestResult -> ReportListener (fits core story!)
```

- **Resultado:** Direciona novas funcionalidades para abstrações coerentes sem exigir um documento de arquitetura de 200 páginas.

### Como Aplicar
1. Junte dois colegas e pergunte: 'Qual é a arquitetura deste sistema?' — limite a primeira resposta a 2–3 conceitos em poucas frases.
2. Liste explicitamente cada simplificação omitida do resumo para expor dívida técnica vs. abstrações centrais.
3. Antes de implementar uma nova funcionalidade, teste opções de design contra a história curta e escolha a que a torna mais verdadeira.
- **Onde usar:** Sistemas legados de vários anos sem mapa claro, onboarding de novos engenheiros ou revisões de design decidindo onde encaixar uma feature.
- **Quando NÃO usar:** Não trate a história curta como dogma rígido que nega pragmatismo — use-a como bússola para notar desvios desnecessários.
- **Verificação:** Todo desenvolvedor do time consegue articular a história central de 2–3 conceitos e explicar como sua feature atual se encaixa nela.

### Trade-Offs e Erros Comuns
- **História oral de 2–3 conceitos vs. documento arquitetural exaustivo?** Documentos exaustivos apodrecem rápido e só 3 pessoas leem; uma história oral de 3 frases permanece viva no dia a dia e escala para os 20 engenheiros.
- [Erro comum] Isolar um 'arquiteto' longe do código diário até seu modelo mental divergir completamente da base real.
- [Erro comum] Adicionar cada funcionalidade nova no 'ponto de hack' mais recente porque ninguém conhece a história do sistema.

### Links
- [relates-to] **fundamentals-of-software-architecture-2e/architecture-thinking**: Reforça o alerta do FSA2 contra arquitetos em torre de marfim: manter proximidade com o código e propriedade compartilhada evita divergência entre diagramas e código.

- **Termos de busca:** hack points 3 obstacles architectural awareness ivory tower architect team of 20 vs 3 Object-Oriented Reengineering Patterns Demeyer Ducasse Nierstrasz Telling the Story of the System JUnit Test TestResult TestCase TestSuite errors vs failures buildUsageReport

---

## §17.2 · Naked CRC (Narrativa Espacial com Cartões em Branco, Sistema de Votação e 2 Diretrizes) e Escrutínio de Conversas (`LockingPolicy` e 'Design Nunca Acaba') (pp. 220–225)

> **Ideia simples:** Nascido dos cartões CRC dos anos 1980 de Ward Cunningham e Kent Beck (inspirados no Hypercard) e mostrado a Feathers por Ron Jeffries, o Naked CRC usa cartões em BRANCO (sem nada escrito!) movidos e apontados sobre a mesa para tornar colaborações dinâmicas de objetos tangíveis e memoráveis — com apenas duas regras: (1) cartões representam instâncias, não classes; (2) sobreponha cartões para mostrar coleções. Junto dele, o Escrutínio de Conversas escuta como o time realmente fala sobre o código: quando devs experientes falam de 'política de travamento' enquanto escrevem contadores inline em arrays, transforme o conceito falado em uma classe `LockingPolicy` — pois achar que 'o design acabou' é o jeito mais certeiro de piorar um legado.

**De CRC a Naked CRC (pp. 220–223):** Programadores procedurais diante de diagramas OO perguntam *'Onde fica o `main()`?'* Nos anos 1980, **Ward Cunningham e Kent Beck** (inspirados no **Hypercard**) criaram os **cartões CRC** (Class, Responsibility, Collaborations) para tornar objetos tangíveis. Depois, a consolidação do UML gerou a ilusão de que notação é método ('desenhe muito UML, depois codifique'). **Ron Jeffries** mostrou a Feathers uma técnica muito mais vívida chamada **Naked CRC**: use **cartões em branco** (ou qualquer objeto à mão) sem escrever nada, dispondo-os na mesa e usando posição espacial e movimento das mãos para narrar interações em runtime! Feathers demonstra com um **sistema de votação online em tempo real** (pp. 221–223): cartão de sessão cliente com 2 cartões sobrepostos de conexão de entrada/saída à esquerda; múltiplas sessões de servidor (cada qual com 2 conexões) à direita; gerenciador de votos acima; gestos mostrando voto -> confirmação -> registro -> broadcast dos novos totais. **As 2 Diretrizes Exatas do Naked CRC (p. 223):**
1. **Cartões representam instâncias, não classes.**
2. **Sobreponha cartões para mostrar uma coleção deles.**

**Escrutínio de Conversas e o Caso `LockingPolicy` (pp. 224–225):** Classes procedurais gigantes de 1.000 linhas exercem uma atração hipnótica: *'parecem implorar por mais código.'* Mesmo um time experiente evitando deadlocks em código multithread (ordenando travas com contadores em arrays) falava o tempo todo de **'política de travamento'** enquanto escrevia código inline — até Feathers perguntar: *'Espera, estamos falando de uma política de travamento, certo? Por que não criamos uma classe `LockingPolicy` para manter esses contadores?'*

**Alinhando Vocabulário Falado com o Código e 'Design Nunca Acaba' (pp. 224–225):** Quando os conceitos falados pelo time não aparecem no código, ou (a) o código não foi adaptado ao entendimento do time, ou (b) o time precisa rever seu entendimento. Feathers encerra o Capítulo 17 com um princípio definitivo (pp. 224–225): **'Design é design, independentemente de quando acontece no ciclo de desenvolvimento. Um dos piores erros que um time pode cometer é sentir que o design acabou em algum ponto do projeto.'** Parar de fazer design enquanto se continua alterando o código garante inchaço de classes e degradação acelerada do legado.

### Princípio: Torne Interações de Runtime Tangíveis com Naked CRC e Converta Conceitos Falados Recorrentes Diretamente em Classes no Código
- **Regra:** Percorra fluxos complexos de runtime com cartões em branco de instâncias (sobrepostos para coleções) e pare sempre que o time repetir um conceito falado (`LockingPolicy`) que ainda não existe como classe — tratando toda mudança como design contínuo.
- **Por que vale:** Movimento e posição espacial comunicam colaborações dinâmicas muito melhor que diagramas estáticos, e colher conceitos falados quebra a gravidade de classes procedurais gigantes.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Traça a história do CRC (Ward Cunningham, Kent Beck, Hypercard, consolidação do UML) e credita Ron Jeffries pela demonstração do Naked CRC (pp. 220–221).
- Percorre a sessão de mesa de Naked CRC do sistema de votação online e fornece as 2 diretrizes exatas (cartões = instâncias, sobreposição = coleção) (pp. 221–223).
- Relata o episódio de deadlock multithread / `LockingPolicy` com arrays inline e afirma 'Design é design, independentemente de quando acontece no ciclo de desenvolvimento' (pp. 224–225).

**Inferência:**
- Como os cartões do Naked CRC não têm nada escrito, os participantes não conseguem se esconder atrás de jargão de diagramas e precisam manter o modelo mental simples o bastante para apontar com fluidez.

*O esquema reproduz exatamente o arranjo de mesa Naked CRC do sistema de votação (pp. 221–223) e o pivô `LockingPolicy` (p. 224) de Feathers.*

### Exemplo Prático (Criado): Naked CRC de Mesa para Votação Online e Transformando 'Política de Travamento' em `LockingPolicy` (pp. 221–224)
- **Cenário:** Explicar um protocolo distribuído cliente-servidor de votação apenas falando gera confusão, enquanto outro time falando de 'política de travamento' começa a escrever contadores inline em arrays.
- **Implementação:** Disponha cartões em branco na mesa: Sessão Cliente + 2 cartões sobrepostos de Conexão (esquerda), pilhas de Sessão Servidor + 2 Conexões (direita), Gerenciador de Votos acima — usando gestos para voto -> ack -> registro -> broadcast. Ao codar, escute substantivos repetidos ('política de travamento') e crie imediatamente uma classe `LockingPolicy`.

```text
Naked CRC Tabletop (blank cards = instances; overlapped = collections):
  [ClientSession] (2 overlapped conns)  <--- vote / ack --->  [VoteManager]
                                                                |  broadcast
                                                                v
                                                    [ServerSession #1 + 2 conns]
                                                    [ServerSession #2 + 2 conns]

Conversation Scrutiny: 'We need a locking policy' != raw array bumps inline => class LockingPolicy!
```

- **Resultado:** Constrói intuição duradoura da equipe sobre a arquitetura dinâmica e barra o inchaço procedural antes mesmo de novas linhas serem escritas.

### Como Aplicar
1. Mantenha uma pilha de cartões em branco (ou post-its) na mesa; use Naked CRC ao percorrer fluxos dinâmicos multi-objeto (1 cartão = 1 instância, sobreposição = coleção).
2. Durante discussões e pareamentos, escute ativamente substantivos de domínio ('política de travamento', 'orçamento de retentativas') presentes na fala mas ausentes no código.
3. Resista à gravidade de classes de 1.000 linhas: crie uma classe focada para o conceito falado em vez de remendar arrays inline no monólito.
- **Onde usar:** Explicar fluxos concorrentes/distribuídos, fazer onboarding e parear em mudanças complexas em classes legadas gigantes.
- **Quando NÃO usar:** Não encha os cartões de Naked CRC de texto nem transforme a sessão em taxonomia estática de classes — mantenha o foco na colaboração dinâmica de instâncias.
- **Verificação:** Colegas conseguem reproduzir o fluxo espacialmente na mesa, e os principais substantivos falados na conversa aparecem como classes/métodos explícitos no PR.

### Trade-Offs e Erros Comuns
- **Cartões em branco Naked CRC vs. diagramas UML estáticos?** Naked CRC brilha em explicações interativas ao vivo e retenção de memória (zero atrito de notação); UML estático serve melhor quando se precisa de artefato assíncrono escrito para leitores futuros.
- [Erro comum] Acreditar que 'o design acabou' quando a aplicação entra em manutenção, empurrando toda lógica nova para classes monstros existentes.
- [Erro comum] Usar cartões de Naked CRC para representar classes estáticas em vez de instâncias em tempo de execução.

### Links
- [complements] **legacy-code/adding-a-feature-tdd-difference**: Combina naturalmente com o insight Rename Class do Capítulo 8 (`MailingConfiguration` -> `MailingList`): ambos alinham conceitos falados de domínio diretamente aos nomes no código.

- **Termos de busca:** Naked CRC Ward Cunningham Kent Beck Hypercard Ron Jeffries blank index cards online voting system client session server session vote manager instances not classes overlap cards collection Conversation Scrutiny LockingPolicy deadlock design is never over

---

## Todas as 0 Figuras Inspecionadas (Redesenhos Originais)
