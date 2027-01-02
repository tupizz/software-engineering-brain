# WELC Capítulo 7: Leva uma Eternidade para Fazer uma Mudança

- **Livro:** Trabalhando Efetivamente com Código Legado (Michael C. Feathers)
- **Edição:** 1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)
- **Páginas:** pp. 77–86 (PDF 100–109)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/legacy-code/ch07-takes-forever-build-dependencies
- **Verificação:** 10/10 (2027-01-01) · Ledger 8/9 extracted

> **Resumo direto:** Mudanças se arrastam por horas por dois motivos distintos: baixa compreensão do código e tempo de atraso (lag time) de build/testes. Como pilotar manualmente o rover Spirit em Marte com 14 minutos de ida e volta, builds lentos forçam times a empilhar alterações e quebram a concentração ('esperar no ponto de ônibus' em vez de 'dirigir'). Quebrar dependências concretas de compilação com Extract Implementer/Interface e separar pacotes atrás de interfaces estáveis instala um firewall de compilação (Princípio da Inversão de Dependência): o rebuild completo do sistema sobe ligeiramente, mas o tempo médio de build incremental e teste cai para menos de 5–10 segundos para sempre.

## §7.1 · Compreensão vs. Tempo de Atraso: Analogia do Rover Spirit em Marte, Fluxo Cognitivo ('Dirigir' vs. 'Ponto de Ônibus') e Meta de <10s/<5s (pp. 77–79)

> **Ideia simples:** Mesmo quando você visualiza uma edição de cinco minutos na hora, projetos legados podem consumir horas até você conseguir verificar ou liberar a mudança. Feathers separa os dois culpados: Compreensão (o esforço para descobrir onde e como alterar código emaranhado) e Tempo de Atraso / Lag Time (a espera entre editar o código e receber feedback real). Builds lentos transformam engenharia de software em pilotar o rover Spirit em Marte com 14 minutos de ida e volta — forçando lotes arriscados de edições e dispersão mental — enquanto quebrar dependências de compilação permite compilar e testar classes em menos de 10 segundos (ou menos de 5 segundos em times motivados).

**Compreensão (pp. 77–78):** Conforme o projeto cresce, a quantidade de código ultrapassa gradualmente a compreensão humana, aumentando o tempo para descobrir o que mudar — algo parcialmente inevitável quando o contexto é desconhecido. Feathers destaca a diferença crucial entre um sistema bem mantido e um sistema legado: no bem mantido, descobrir o que alterar pode levar algum tempo, **mas depois a mudança é fácil e você sai se sentindo muito mais confortável com o sistema**. No legado, leva muito tempo descobrir o que fazer, **a mudança em si também é difícil**, e você sente que não aprendeu quase nada além daquele pedaço estreito — no pior cenário entrando às cegas no código torcendo para contornar os obstáculos. Peças pequenas e bem nomeadas aceleram o trabalho (remetendo aos Caps. 16 e 17).

**Tempo de Atraso (Lag Time) e a Analogia do Rover Spirit em Marte (p. 78):** Lag time é o intervalo entre fazer uma alteração e receber feedback real sobre ela. Feathers compara builds lentos a dirigir manualmente o rover *Spirit* em Marte a partir da Terra: o sinal leva ~7 minutos em cada direção, gerando **14 minutos de ida e volta** para saber quanto o veículo se moveu. Enquanto o *Spirit* possui software de navegação embarcado para desviar de obstáculos, nossos builds **não** navegam sozinhos em torno de falhas de teste. Por isso desenvolvedores empacotam muitas mudanças juntas para compilar menos vezes — avançando tão devagar quanto o rover quando dá certo, e ainda mais devagar quando bate em um obstáculo.

**Meta de <10s / <5s e Mudança de Modo Cognitivo (pp. 78–79):** Feathers classifica essa espera como desperdício evitável na maioria das linguagens mainstream: quase sempre é possível quebrar dependências para recompilar e rodar testes do código sob edição em **menos de 10 segundos** — e times motivados alcançam **menos de 5 segundos**, compilando cada classe ou módulo isoladamente em seu próprio test harness. Comprimir o intervalo entre passos de ~1 minuto para poucos segundos muda qualitativamente o trabalho mental (p. 79): com pausas de 1 minuto em tarefas de 5–10 segundos, a mente planeja e depois divaga; com feedback de poucos segundos, programar deixa de parecer **'esperar no ponto de ônibus' e passa a parecer 'dirigir'** — com foco intenso, experimentação ágil e correção imediata de erros. Enquanto linguagens interpretadas costumam oferecer feedback quase instantâneo, o principal vilão nas linguagens compiladas é a **dependência**: precisar compilar código que não interessa só para compilar o alvo.

### Princípio: Cada Classe ou Módulo Deve Compilar e Rodar no Próprio Test Harness em Menos de 5–10 Segundos
- **Regra:** Diagnostique mudanças lentas separando Compreensão de Lag Time; elimine o Lag Time quebrando dependências de compilação para que módulos ativos compilem e rodem testes unitários isolados em <10s (meta <5s).
- **Por que vale:** Feedback abaixo de 10 segundos elimina lotes arriscados de edições e mantém engenheiros em concentração contínua no modo 'dirigir' em vez de 'esperar no ponto de ônibus'.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Contrasta sistemas bem mantidos vs. legados quanto ao tempo de compreensão, dificuldade da edição e ganho de aprendizado (pp. 77–78).
- Define lag time e apresenta a analogia do rover Spirit em Marte com 7 minutos/14 minutos de ida e volta para explicar empacotamento de edições (p. 78).
- Estabelece a meta de <10 segundos (<5 segundos para times motivados) para compilar e testar em linguagens compiladas mainstream (p. 78).
- Contrasta os estados cognitivos de 'dirigir' vs. 'esperar no ponto de ônibus' quando o feedback cai de ~1 minuto para poucos segundos (p. 79).

**Inferência:**
- Times que aceitam builds locais lentos como inevitáveis sacrificam silenciosamente tanto a qualidade (commits maiores e mais arriscados) quanto o aprendizado arquitetural.

*O exemplo abaixo ilustra a mudança cognitiva das pp. 78–79 de Feathers em um monorepo moderno C++/Java/TypeScript.*

### Exemplo Prático (Criado): Auditando o Lag Time de Feedback Antes de Quebrar Dependências de Build
- **Cenário:** Um time de faturamento edita uma regra de desconto de 4 linhas em 3 minutos e espera 11 minutos até o build monolítico em C++ e a suíte de integração acusarem um erro de digitação.
- **Implementação:** Meça o tempo de edição até o teste: 660 segundos colocam o time em modo 'rover em Marte' empilhando mudanças. Isole o cluster de precificação atrás de interfaces para que seu binário de testes unitários compile e rode em 3,8 segundos.

```text
Monolith build loop:  Edit (3m) -> Full Rebuild + DB Harness (11m) -> Batch 8 edits -> Hard debug
Isolated module loop: Edit (10s) -> Incremental Test Binary (3.8s) -> Immediate green/red ('driving' flow)
```

- **Resultado:** O feedback cai de 660s para 3,8s (abaixo da meta de 5s), eliminando commits empilhados e reduzindo em uma ordem de grandeza o tempo para localizar defeitos.

### Como Aplicar
1. Cronometre quanto tempo leva entre salvar uma edição de 1 linha e ver o resultado dos testes unitários da classe ativa.
2. Separe se o gargalo é Compreensão (use Caps. 16–17) ou Lag Time (quebre dependências com este capítulo + Caps. 9–10).
3. Busque trazer o ciclo de compilar e testar o módulo isolado para menos de 10 segundos (idealmente <5s) antes de realizar edições repetidas em um cluster quente.
- **Onde usar:** Qualquer base compilada em C++, Java, C# ou modular grande cujo ciclo de build e teste ultrapasse 10–30 segundos.
- **Quando NÃO usar:** Não gaste dias refatorando grafos de build de código frio que nunca muda; mire clusters quentes onde mudanças se agrupam.
- **Verificação:** Uma edição de uma linha no cluster ativo compila e executa seus testes unitários em <10 segundos sem recompilar subsistemas não relacionados.

### Trade-Offs e Erros Comuns
- **Investir inicialmente para reduzir lag time vs. continuar empilhando mudanças em builds lentos?** Empilhar mudanças parece mais barato na primeira edição, mas qualquer falha exige depuração cara de múltiplas alterações e quebra de foco; isolar o cluster se paga em todas as edições futuras para sempre.
- [Erro comum] Empacotar 5–10 edições desconexas antes de rodar o build porque compilar leva 10 minutos ('empacotamento estilo rover em Marte').
- [Erro comum] Tratar ciclos locais de vários minutos em C++/Java/C# como inevitáveis em vez de um problema concreto de dependências.

### Links
- [extends] **legacy-code/working-with-feedback**: O Capítulo 2 estabeleceu por que feedback de testes unitários em milissegundos vence o Edit-and-Pray manual; o Capítulo 7 resolve a metade de tempo de build desse atraso.
- [complements] **legacy-code/understanding-unfamiliar-code**: O Capítulo 16 trata o gargalo de Compreensão (notas/esboços, scratch refactoring) explicitamente referenciado na p. 78.

- **Termos de busca:** Understanding Lag Time Mars rover Spirit 7 minutes 14 minutes less than 10 seconds 5 seconds driving waiting at a bus stop batching changes compiled vs interpreted languages

---

## §7.2 · Quebrando Dependências de Build: Firewalls de Compilação, Extract Implementer, Isolamento em Três Pacotes, DIP e Trade-Off de Build Médio vs. Completo (pp. 79–85)

> **Ideia simples:** Colocar uma classe no test harness quebra dependências de saída (o que ela chama), e extrair interfaces tanto nos colaboradores de saída quanto nos pontos de entrada instala um 'firewall de compilação' (Princípio da Inversão de Dependência). Com `AddOpportunityFormHandler` -> `DatabaseGateway` <- `DatabaseImplementation` (Figuras 7.1–7.5), Feathers mostra como separar interfaces e implementações em pacotes distintos aumenta ligeiramente o rebuild total do sistema, mas despenca o tempo médio de build incremental (`make`) — um custo pago apenas uma vez por cluster.

**Ponto de Partida e Roteamento (pp. 79–80):** Em sistemas OO, a forma mais rápida de descobrir quais dependências travam o build é tentar instanciar a classe ou cluster no test harness — quase todo obstáculo encontrado é uma dependência que vale quebrar (usando Cap. 9 para instanciar classes, Cap. 10 para métodos, Cap. 22 para métodos monstros/intensivos em cálculo, ou pontos de estrangulamento do Cap. 12 quando um cluster enorme impede isolar uma classe). O custo de execução dos métodos no harness costuma ser mínimo comparado a recursos externos (banco de dados, hardware, comunicação).

**As Duas Metades das Dependências de Build — Saída E Entrada (pp. 80–85):** Mesmo com o cluster rodando no harness, o tempo de compilação sofre nos **dois sentidos**: (1) **dependências de saída** forçam seu cluster a recompilar sempre que colaboradores concretos mudam; (2) **dependências de entrada** forçam tudo fora do cluster que depende de suas classes concretas públicas a recompilar sempre que você edita o cluster. Em Java/C#, o `Extract Interface` (p. 362) da IDE substitui referências automaticamente; em **C++**, Feathers observa que **`Extract Implementer` (p. 356) é mais fácil que `Extract Interface`** porque as referências existentes mantêm o nome original do tipo e você só altera os pontos de instanciação!

**Estudo de Caso do Firewall de Compilação `AddOpportunityFormHandler` (Figuras 7.1–7.5, pp. 81–85):** Partindo de quatro classes concretas no mesmo pacote (`AddOpportunityFormHandler`, `AddOpportunityXMLGenerator`, `ConsultantSchedulerDB`, `OpportunityItem`, Fig. 7.1): Passo 1 aplica `Extract Implementer` em `ConsultantSchedulerDB` -> `«interface» ConsultantSchedulerDB` + `ConsultantSchedulerDBImpl` (Fig. 7.2), permitindo fakes E evitando que edições no banco recompilem o handler. Passo 2 aplica `Extract Implementer` em `OpportunityItem` -> `«interface» OpportunityItem` + `OpportunityItemImpl` (Fig. 7.3), erguendo um **'firewall de compilação'** completo. Passo 3 separa as classes em três pacotes físicos (Fig. 7.4): `OpportunityProcessing` (`+ AddOpportunityFormHandler`, `- AddOpportunityXMLGenerator`), `DatabaseGateway` (`+ ConsultantSchedulerDB`, `+ OpportunityItem`) e `DatabaseImplementation` (`+ ConsultantSchedulerDBImpl`, `+ OpportunityItemImpl`). Passo 4 resolve a **outra metade** (Fig. 7.5, com as classes de teste `+ AddOpportunityFormHandlerTest`, `- AddOpportunityXMLGeneratorTest`, `+ ConsultantSchedulerDBImplTest`, `+ OpportunityItemImplTest`): como `AddOpportunityFormHandler` é a **única classe pública de produção (não-teste)** em `OpportunityProcessing`, aplicar `Extract Interface` ou `Extract Implementer` nela protege também os chamadores externos de recompilações!

**Quadro — O Princípio da Inversão de Dependência (p. 84) e Economia de Build (p. 85):** Depender de interfaces ou classes abstratas em vez de classes concretas faz com que o cliente só recompile quando a interface estável mudar — algo muito mais raro do que mudanças nas implementações voláteis por trás dela. Introduzir mais interfaces e pacotes não é de graça: traz **overhead conceitual** (pode levar um pouco mais para localizar arquivos, scripts de build mais complexos) e **aumenta ligeiramente o tempo de rebuild completo do sistema inteiro** (mais arquivos para compilar). Porém, **o tempo médio de um build incremental (`make`) cai drasticamente**, e você paga o esforço de isolar o cluster **apenas uma vez**, colhendo o benefício para sempre. Feathers encerra (p. 85) recomendando **Robert C. Martin, *Agile Software Development: Principles, Patterns, and Practices* (Pearson Education, 2002)** para aprofundar o gerenciamento de dependências com interfaces e pacotes.

### Princípio: Instale Firewalls de Compilação com Interfaces DIP nas Fronteiras de Saída e de Entrada Pública do Cluster
- **Regra:** Aplique Extract Implementer (especialmente em C++) ou Extract Interface para quebrar dependências concretas de saída E proteger chamadores externos das classes públicas do seu cluster, separando interfaces e implementações em pacotes distintos.
- **Por que vale:** Interfaces mudam muito menos que implementações; trocar um leve aumento no rebuild total por uma queda drástica no build incremental médio destrava ciclos rápidos de teste permanentemente.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (Prentice Hall PTR, First printing September 2004 / ©2005 · ISBN 0-13-117705-2)):**
- Observa que em C++, Extract Implementer (356) é mais fácil que Extract Interface (362) por evitar renomear referências por toda parte, alterando apenas pontos de criação (p. 80).
- Percorre AddOpportunityFormHandler, AddOpportunityXMLGenerator, ConsultantSchedulerDB e OpportunityItem nas Figuras 7.1–7.5 (pp. 81–85).
- Chama a extração dupla de interfaces de 'compilation firewall' e apresenta o quadro do Princípio da Inversão de Dependência (pp. 83–84).
- Destaca o paradoxo exato de tempo de build: o rebuild total do sistema sobe um pouco (mais arquivos), mas o tempo médio de make incremental cai drasticamente (pp. 80, 85).
- Recomenda Agile Software Development: Principles, Patterns, and Practices (2002) de Robert C. Martin no Resumo (p. 85).

**Inferência:**
- Manter as classes de teste no mesmo pacote (`OpportunityProcessing`, `DatabaseImplementation`) permite testar auxiliares package-private (`AddOpportunityXMLGenerator`) sem expô-los como API pública para outros pacotes.

*O passo a passo de pacotes e firewall abaixo reflete exatamente o exemplo `AddOpportunityFormHandler` das pp. 81–85 (Figuras 7.1–7.5) de Feathers.*

### Exemplo Prático (Criado): Instalando um Firewall de Compilação em Torno de AddOpportunityFormHandler (Figuras 7.1–7.5)
- **Cenário:** `AddOpportunityFormHandler` divide um único pacote com `AddOpportunityXMLGenerator`, `ConsultantSchedulerDB` e `OpportunityItem` (Fig. 7.1), forçando recompilações em cascata e bloqueando testes unitários.
- **Implementação:** 1. Aplique `Extract Implementer` em `ConsultantSchedulerDB` -> interface + `ConsultantSchedulerDBImpl` (Fig. 7.2).
2. Aplique `Extract Implementer` em `OpportunityItem` -> interface + `OpportunityItemImpl` (Fig. 7.3) para completar o firewall de compilação.
3. Separe nos pacotes `OpportunityProcessing`, `DatabaseGateway` e `DatabaseImplementation` (Figs. 7.4–7.5).
4. Aplique `Extract Interface`/`Extract Implementer` na única classe pública de produção `AddOpportunityFormHandler` para blindar também pacotes externos.

```text
Package OpportunityProcessing (depends -> DatabaseGateway):
  + AddOpportunityFormHandler  (+ AddOpportunityFormHandlerTest)
  - AddOpportunityXMLGenerator (- AddOpportunityXMLGeneratorTest)

Package DatabaseGateway (stable interfaces, 0 concrete deps):
  + <<interface>> ConsultantSchedulerDB
  + <<interface>> OpportunityItem

Package DatabaseImplementation (depends -> DatabaseGateway):
  + ConsultantSchedulerDBImpl  (+ ConsultantSchedulerDBImplTest)
  + OpportunityItemImpl        (+ OpportunityItemImplTest)
```

- **Resultado:** Mudanças em `DatabaseImplementation` nunca recompilam `OpportunityProcessing`; testes compilam contra fakes rápidos em memória em segundos, e chamadores externos ficam isolados atrás da interface de `AddOpportunityFormHandler`.

### Como Aplicar
1. Tente instanciar o cluster alvo em um test harness isolado para revelar dependências de saída bloqueantes.
2. Aplique Extract Implementer (preferido em C++) ou Extract Interface (IDE em Java/C#) nos colaboradores concretos de saída E nos tipos retornados por eles (como OpportunityItem) para fechar o firewall de compilação.
3. Mova as interfaces extraídas para um pacote gateway dedicado e as implementações para um pacote separado para que o código de processamento dependa apenas de abstrações estáveis.
4. Audite as classes públicas de produção expostas pelo cluster (como AddOpportunityFormHandler) e extraia interfaces nelas para poupar chamadores externos de recompilação.
- **Onde usar:** Sistemas compilados em C++, Java e C# com pacotes concretos emaranhados, builds incrementais lentos ou cascatas pesadas de recompilação de headers.
- **Quando NÃO usar:** Evite criar interfaces e pacotes um-para-um para objetos de valor triviais e estáveis que nem atrasam builds nem atrapalham testes.
- **Verificação:** Modificar uma classe de implementação em `DatabaseImplementation` gera zero recompilação de `OpportunityProcessing` ou de seus testes unitários.

### Trade-Offs e Erros Comuns
- **Extract Implementer vs. Extract Interface para firewalls de compilação?** Em C++ sem refatoração automatizada, Extract Implementer evita renomear referências no projeto inteiro (mudam apenas pontos de criação). Em Java/C# com IDE, Extract Interface atualiza referências automaticamente.
- **Mais pacotes/interfaces vs. estrutura plana mais simples?** Mais pacotes trazem leve overhead conceitual de navegação e alongam um pouco o rebuild completo, mas derrubam drasticamente o tempo médio de build incremental — rendendo dividendos em todas as edições futuras.
- [Erro comum] Extrair interface apenas no gateway (`ConsultantSchedulerDB`) deixando tipos concretos de retorno (`OpportunityItem`) expostos na fronteira do pacote, vazando recompilação pelo firewall.
- [Erro comum] Quebrar apenas dependências de saída ignorando chamadores externos acoplados à classe concreta pública do seu cluster.

### Links
- [extends] **legacy-code/dependency-breaking-techniques**: O Capítulo 25 especifica a mecânica exata de `Extract Implementer` (p. 356) e `Extract Interface` (p. 362) aplicados nas Figuras 7.2–7.5.
- [relates-to] **fundamentals-of-software-architecture-2e/modularity**: As métricas de acoplamento de componentes do FSA2 (aferente/eferente, abstração, distância da sequência principal) formalizam exatamente o trade-off de estabilidade de pacotes DIP que Feathers usa aqui para reduzir lag de build.

- **Termos de busca:** Build Dependencies Compilation Firewall Extract Implementer Extract Interface AddOpportunityFormHandler AddOpportunityXMLGenerator ConsultantSchedulerDB OpportunityItem OpportunityProcessing DatabaseGateway DatabaseImplementation Dependency Inversion Principle DIP Robert C Martin incremental make full rebuild

---

## Todas as 5 Figuras Inspecionadas (Redesenhos Originais)

### Figure 7.1 (p. 81, PDF 104) — Classes de Tratamento de Oportunidades (Acoplamento Concreto de Build)
- **O que mostra:** Diagrama de classes UML mostrando quatro classes concretas em um único pacote: `AddOpportunityFormHandler (+ AddOpportunityFormHandler(ConsultantSchedulerDB))` apontando para `AddOpportunityXMLGenerator`, `ConsultantSchedulerDB` e `OpportunityItem`, com `ConsultantSchedulerDB` criando (`«creates»`) `OpportunityItem`.
- **Como ler:** Siga as setas laranja sólidas de `AddOpportunityFormHandler` até as duas classes concretas de banco: qualquer edição em qualquer uma delas força recompilação do handler e impede testes unitários leves.
- **Insight:** Dependências concretas no construtor e nos tipos de retorno prendem handlers de negócio diretamente à árvore de compilação do banco.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-7-1.svg

```text
[AddOpportunityFormHandler] ---> [AddOpportunityXMLGenerator]
      |                \
      v                 v
[ConsultantSchedulerDB] --<<creates>>--> [OpportunityItem]
```

### Figure 7.2 (p. 82, PDF 105) — Extraindo um Implementador em ConsultantSchedulerDB
- **O que mostra:** Diagrama UML após `Extract Implementer` em `ConsultantSchedulerDB`: `AddOpportunityFormHandler` agora depende de `«interface» ConsultantSchedulerDB` (realizada por `ConsultantSchedulerDBImpl`), mas ainda mantém uma seta concreta laranja para `OpportunityItem`.
- **Como ler:** Observe a quebra verde pela interface à esquerda (`ConsultantSchedulerDB`) em contraste com o vazamento laranja restante à direita (`OpportunityItem`).
- **Insight:** Quebrar apenas o gateway de banco permite criar fakes e impede recompilação por edições em `ConsultantSchedulerDBImpl`, mas tipos concretos retornados ainda vazam dependências de compilação.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-7-2.svg

```text
[AddOpportunityFormHandler] ---> [AddOpportunityXMLGenerator]
      |                         \
      v                          v
<<interface>> ConsultantSchedulerDB   (concrete leak)
      ^                          |
      : (implements)             v
[ConsultantSchedulerDBImpl] --<<creates>>--> [OpportunityItem]
```

### Figure 7.3 (p. 83, PDF 106) — Extraindo um Implementador em OpportunityItem (Firewall de Compilação)
- **O que mostra:** Diagrama UML após aplicar `Extract Implementer` também em `OpportunityItem`: `AddOpportunityFormHandler` depende estritamente de `«interface» ConsultantSchedulerDB` e `«interface» OpportunityItem`, enquanto `ConsultantSchedulerDBImpl` cria `OpportunityItemImpl` abaixo de um firewall horizontal de compilação.
- **Como ler:** Observe a linha amarela tracejada do firewall separando interfaces acima das classes `*Impl` concretas abaixo: nenhuma seta atravessa a parede para baixo.
- **Insight:** Completar a extração de interfaces nos tipos colaboradores retornados ergue um verdadeiro firewall de compilação protegendo o handler e seus chamadores contra rebuilds do banco.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-7-3.svg

```text
[AddOpportunityFormHandler] ---> [AddOpportunityXMLGenerator]
      |                    \
      v                     v
<<interface>>              <<interface>>
ConsultantSchedulerDB      OpportunityItem
======== COMPILATION FIREWALL ========
      ^                     ^
      :                     :
[ConsultantSchedulerDBImpl] --<<creates>>--> [OpportunityItemImpl]
```

### Figure 7.4 (p. 83, PDF 106) — Estrutura de Pacotes Refatorada
- **O que mostra:** Diagrama de pacotes UML separando três pacotes físicos: `OpportunityProcessing` (`+ AddOpportunityFormHandler`, `- AddOpportunityXMLGenerator`) e `DatabaseImplementation` (`+ ConsultantSchedulerDBImpl`, `+ OpportunityItemImpl`) apontam ambos via setas tracejadas de dependência para `DatabaseGateway` (`+ ConsultantSchedulerDB`, `+ OpportunityItem`).
- **Como ler:** Verifique a direção das duas setas verdes tracejadas: ambas apontam PARA `DatabaseGateway` — nem o processamento nem a implementação de banco dependem um do outro.
- **Insight:** A separação física em pacotes impõe o Princípio da Inversão de Dependência no nível do sistema de build, garantindo que `OpportunityProcessing` nunca recompile quando o código de banco mudar.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-7-4.svg

```text
[Pkg: OpportunityProcessing] -- - -> [Pkg: DatabaseGateway]
  + AddOpportunityFormHandler          + ConsultantSchedulerDB
  - AddOpportunityXMLGenerator         + OpportunityItem
                                                ^
                                                :
                                     [Pkg: DatabaseImplementation]
                                       + ConsultantSchedulerDBImpl
                                       + OpportunityItemImpl
```

### Figure 7.5 (p. 84, PDF 107) — Estrutura de Pacotes Incluindo Classes de Teste Unitário
- **O que mostra:** Os três pacotes da Figura 7.4 expandidos com classes de teste unitário: `OpportunityProcessing` adiciona `+ AddOpportunityFormHandlerTest` e `- AddOpportunityXMLGeneratorTest`; `DatabaseImplementation` adiciona `+ ConsultantSchedulerDBImplTest` e `+ OpportunityItemImplTest`.
- **Como ler:** Observe que `AddOpportunityFormHandler` é a única classe pública (`+`) de produção em `OpportunityProcessing` — extrair uma interface nela protege também os pacotes externos contra recompilação.
- **Insight:** Colocar testes no mesmo pacote permite testar auxiliares internos mantendo a superfície pública externa reduzida a uma única classe pronta para extração de interface.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/legacy-code/fig-7-5.svg

```text
[Pkg: OpportunityProcessing] -- - -> [Pkg: DatabaseGateway]
  + AddOpportunityFormHandler          + ConsultantSchedulerDB
  + AddOpportunityFormHandlerTest      + OpportunityItem
  - AddOpportunityXMLGenerator                  ^
  - AddOpportunityXMLGeneratorTest              :
                                     [Pkg: DatabaseImplementation]
                                       + ConsultantSchedulerDBImpl
                                       + ConsultantSchedulerDBImplTest
                                       + OpportunityItemImpl
                                       + OpportunityItemImplTest
```

---

## O Que Mudou em 2025–2026 (Separado do Texto do Livro · Fontes Primárias)

### [UPDATES] ArchUnit v1.5.1 (Set 2026, junto a dependency-cruiser v18.9.1 Dez 2026): Regras Executáveis no CI Travam Costuras Extraídas, Pacotes Acíclicos e Isolamento de Domínio (2026-09-25)
- **Fonte primária:** https://github.com/TNG/ArchUnit/releases/tag/v1.5.1 (TNG Technology Consulting (ArchUnit) & Sander Verweij (dependency-cruiser) · ArchUnit Official Release v1.5.1 (paired with dependency-cruiser v18.9.1))
- **O que mudou:** ArchUnit v1.5.1 (JVM) e dependency-cruiser v18.9.1 (JS/TS) permitem codificar as fronteiras conquistadas nos Caps. 7, 14, 17 e 20 como testes rápidos no CI — quebrando o build se classes de domínio voltarem a importar SDKs externos, criar ciclos de pacotes ou furar costuras extraídas, além de 'congelar' violações legadas antigas para que nenhuma nova entre!
- **Relação com o Cap. 5:** Atualiza os Capítulos 7, 14, 17 e 20: transforma a história arquitetural do Cap. 17 e os 'oásis de bom código' do Cap. 24 de convenções puramente sociais em catracas automatizadas (`FreezingArchRule`) que impedem novo acoplamento de corroer costuras limpas.
- **Ação prática:** Combine imediatamente toda nova costura extraída ou 'oásis de bom código' com uma regra de CI no ArchUnit (`FreezingArchRule`) ou dependency-cruiser para garantir que o acoplamento só melhore.
