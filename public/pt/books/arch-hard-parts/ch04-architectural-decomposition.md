# SAHP Capítulo 4: Decomposição Arquitetural

- **Livro:** Arquitetura de Software: As Partes Difíceis (Neal Ford, Mark Richards, Pramod J. Sadalage, Zhamak Dehghani)
- **Edição:** 1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)
- **Páginas:** pp. 63–80 (PDF 81–98)
- **URL:** https://software-engineering-brain.vercel.app/pt/books/arch-hard-parts/ch04-architectural-decomposition
- **Cobertura do Ledger:** 16 extracted, 6 merged, 0 skipped (22/22 accounted; pending Step 4 blind exam)

> **Resumo direto:** Enquanto modularidade arquitetural explica o PORQUÊ de desmontar um monólito, decomposição arquitetural explica o COMO — evitando o 'Antipadrão da Migração do Elefante' (comer o monólito uma mordida por vez gerando um monólito distribuído). Primeiro verifique objetivamente se o código é decomponível usando Acoplamento Aferente/Eferente (Ca/Ce), Abstração (A), Instabilidade (I) e Distância da Sequência Principal (D = |A + I - 1|). Se os componentes ficam próximos à Sequência Principal com fronteiras definíveis, aplique Decomposição Baseada em Componentes (construindo serviços a partir de componentes — não classes — usando Arquitetura Baseada em Serviços como degrau); se for uma Grande Bola de Lama sem estrutura, aplique Tactical Forking (clonar e excluir o código indesejado).

## §4.1 · Evitando o Antipadrão do Elefante e Medindo Decomponibilidade (Ca, Ce, A, I, D) (pp. 63–70)

> **Ideia simples:** Extrair peças de forma improvisada ('comer o elefante uma mordida por vez') cria um monólito distribuído. Antes de extrair qualquer coisa, percorra a árvore de decisão da Figura 4-1 e quantifique a saúde estrutural com Ca/Ce de Yourdon & Constantine e Abstração (A), Instabilidade (I) e Distância da Sequência Principal (D = |A + I - 1|) de Robert Martin para checar se os componentes ficam perto da diagonal equilibrada ou afundam nas Zonas de Dor e Inutilidade.

Abrindo com Addison e Austen debatendo se deveriam extrair Reporting, Base de Conhecimento ou Surveys 'uma mordida por vez', o arquiteto líder Logan identifica imediatamente o erro como o Antipadrão da Migração do Elefante (Elephant Migration Anti-Pattern): extrações pontuais sem visão holística quase sempre resultam em uma grande bola de lama distribuída (monólito distribuído). A Figura 4-1 apresenta a árvore de decisão em três portas: (1) A modularidade se justifica? (se Não -> mantenha o monólito); (2) A base de código é decomponível? (se Não -> mantenha ou reescreva); (3) Existem componentes definíveis? (se Sim -> Decomposição Baseada em Componentes; se Não -> Tactical Forking). Sistemas sem estrutura interna — como apps web ligando handlers direto ao banco — configuram o antipadrão Big Ball of Mud cunhado por Brian Foote em 1999.

Para avaliar objetivamente se a base é recuperável, arquitetos combinam métricas de acoplamento e equilíbrio (visualizadas em ferramentas como JDepend no Eclipse, Figura 4-2): (1) Acoplamento Aferente (Ca) e Eferente (Ce), definidos por Edward Yourdon e Larry Constantine em Structured Design (1979), medindo conexões de entrada (ex.: quantas partes usam uma classe compartilhada Address) e de saída; (2) Abstração (Equação 4-1: A = soma(ma) / (soma(mc) + soma(ma)), razão de elementos abstratos/interfaces sobre o total — um único main() de 10.000 linhas pontua perto de 0); (3) Instabilidade (Equação 4-2: I = Ce / (Ce + Ca), medindo volatilidade — ex.: com Ca=2, Ce=0 gera I=0 enquanto Ce=3 gera I=3/5; perto de 1 é altamente instável, perto de 0 pode ser estável se abstrato ou rígido se concreto, com alta estabilidade trocando reuso por duplicação); e (4) Distância da Sequência Principal (Equação 4-3: D = |A + I - 1|, Figura 4-3), medindo o afastamento da diagonal ideal. Componentes no canto superior direito (A->1, I->1) entram na Zona de Inutilidade (abstratos demais para usar), e os do canto inferior esquerdo (A->0, I->0) entram na Zona de Dor (código concreto rígido e frágil com muitas dependências de entrada, Figura 4-4). Se muitos componentes se concentram nessas zonas, tentar remendar a estrutura interna pode não valer o esforço.

### Princípio: Meça o Equilíbrio Estrutural (A, I, D) Antes de Comprometer-se com a Decomposição
- **Regra:** Nunca avalie Instabilidade (I) ou Abstração (A) isoladamente — plote os componentes pela Distância da Sequência Principal (D = |A + I - 1|) para detectar Zonas de Dor e Inutilidade antes de escolher a estratégia de decomposição.
- **Por que vale:** Tal como mover um prédio com fundação rachada, tentar extrair serviços de um código afundado na Zona de Dor desencadeia cascatas imprevisíveis de dependências.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Logan identifica o 'Elephant Migration Anti-Pattern' (comer o monólito mordida por mordida -> bola de lama distribuída) e apresenta a árvore de decisão da Figura 4-1 (pp. 64–65).
- Cita o ensaio Big Ball of Mud de Brian Foote (1999, p. 65), Structured Design de Edward Yourdon e Larry Constantine (1979) para Ca/Ce com o exemplo da classe Address (p. 66) e JDepend no Eclipse (Figura 4-2, p. 67).
- Cita as métricas de Robert Martin do final dos anos 1990 com as Equações exatas 4-1 (A = soma(ma)/(soma(mc)+soma(ma))), 4-2 (I = Ce/(Ce+Ca) com exemplos Ca=2, Ce=0 -> I=0 e Ca=2, Ce=3 -> I=3/5) e 4-3 (D = |A + I - 1|) (pp. 67–69).
- Visualiza distância normalizada D (Figura 4-3, p. 69) e Zonas de Inutilidade e Dor (Figura 4-4, p. 70), observando que I próximo de 0 é estável se abstrato ou rígido se concreto, exigindo análise conjunta de A e I.

**Inferência:**
- Como JDepend, NDepend, ArchUnit e Sonargraph calculam Ca, Ce, A, I e D automaticamente em segundos, rodar uma varredura da Sequência Principal deveria ser um gate obrigatório no Dia 1 antes de estimar qualquer prazo de migração.

*O bloco numérico abaixo reproduz as equações exatas (Eqs. 4-1, 4-2, 4-3) e o exemplo Ca=2 do livro nas pp. 67–69 junto ao pacote d.da do JDepend na Figura 4-2.*

### Exemplo Prático (Criado): Calculando A, I e Distância da Sequência Principal (Eqs. 4-1 a 4-3 e Fig. 4-2)
- **Cenário:** Um arquiteto audita três pacotes para verificar se um monólito tem saúde estrutural suficiente para decomposição limpa.
- **Implementação:** Aplique as Equações 4-1 (A), 4-2 (I) e 4-3 (D) a cada componente e mapeie seu quadrante na Figura 4-4.

```text
Formulas:
  A = sum(ma) / (sum(mc) + sum(ma))     [Eq. 4-1: Abstractness]
  I = Ce / (Ce + Ca)                    [Eq. 4-2: Instability]
  D = |A + I - 1|                       [Eq. 4-3: Distance from Main Sequence]

Examples from Chapter 4:
  1. Book p. 68 (Ca=2, Ce=0, concrete A=0.0): I = 0/(0+2) = 0.00 -> D = |0+0-1| = 1.00 (ZONE OF PAIN: rigid!)
  2. Book p. 68 (Ca=2, Ce=3, balanced A=0.4): I = 3/(3+2) = 0.60 -> D = |0.4+0.6-1| = 0.00 (ON MAIN SEQUENCE)
  3. Fig. 4-2 JDepend pkg d.da (CC=1, AC=0, Ca=1, Ce=3): A=0.0, I=0.75 -> D = |0+0.75-1| = 0.25 (Warning: cycle!)
```

- **Resultado:** Fornece evidência quantitativa objetiva de quais pacotes estão próximos à Sequência Principal vs. quais estão presos em rigidez ou ciclos.

### Como Aplicar
1. Confirme que a modularidade se justifica por direcionadores de negócio (Cap. 3) antes de mexer no código (Porta 1 da Fig. 4-1).
2. Rode análise estática de acoplamento (JDepend, NDepend, Sonargraph) para calcular Ca, Ce, A, I, D e ciclos por pacote.
3. Plote todos os pacotes na Sequência Principal (Fig. 4-4) e sinalize clusters na Zona de Dor ou na Zona de Inutilidade.
4. Use a checagem de fronteiras de componentes (Porta 3 da Fig. 4-1) para escolher entre Decomposição Baseada em Componentes ou Tactical Forking.
- **Onde usar:** Due diligence técnica antes de qualquer migração de monólito, auditorias de dívida técnica e onboarding em repositórios legados desconhecidos.
- **Quando NÃO usar:** Não trate D=0 como fetiche absoluto em pacotes utilitários estáveis (ex.: tipos imutáveis padrão legitimamente ficam concretos e estáveis perto de I=0, A=0).
- **Verificação:** Você possui um relatório gerado de Ca/Ce/A/I/D para cada pacote de alto nível antes de escolher entre manter o monólito, tactical forking ou decomposição baseada em componentes?

### Trade-Offs e Erros Comuns
- **Alta estabilidade do componente (baixo Ce) vs. reuso de código?** Tornar cada componente totalmente autossuficiente leva a Instabilidade (I) a 0 e elimina efeitos cascata de saída, mas força duplicação quando conceitos compartilhados (como Address) não podem ser referenciados entre fronteiras.
- [Erro comum] Antipadrão da Migração do Elefante: extrair peças arbitrárias de um monólito uma mordida por vez sem análise estrutural holística.
- [Erro comum] Avaliar Instabilidade (I) isoladamente e comemorar I=0 sem notar que A=0 coloca o módulo exatamente na rígida Zona de Dor.

### Links
- [extends] **fundamentos-arq/modularity**: Aplica as fórmulas de Ca/Ce, Abstração, Instabilidade e Sequência Principal do Cap. 3 do FSA2 diretamente como critério de decisão brownfield para decomposição de monólitos.

- **Termos de busca:** Elephant Migration Anti-Pattern Big Ball of Mud Brian Foote Yourdon Constantine afferent coupling Ca efferent coupling Ce JDepend Robert Martin abstractness instability distance from main sequence zone of pain zone of uselessness

---

## §4.2 · Decomposição Baseada em Componentes e Arquitetura Baseada em Serviços como Degrau (pp. 71–72)

> **Ideia simples:** A maior parte da dor na migração de monólitos para microsserviços vem de componentes mal definidos. Construa serviços a partir de componentes (diretórios/namespaces como penultimate.ss.ticket.assign), NUNCA de classes individuais — e migre primeiro para uma Arquitetura Baseada em Serviços como degrau pragmático (ou destino final) que evita dividir o banco, exigir contêineres ou reorganizar toda a empresa já no primeiro dia.

A decomposição baseada em componentes é uma abordagem incremental e controlada de extração que refatora o código em componentes limpos e bem definidos antes de recortar serviços. Formalmente, um componente é um bloco construtivo com papel, responsabilidade e conjunto de operações bem definidos, manifestado via estrutura de diretórios ou namespace — por exemplo, penultimate/ss/ticket/assign contendo expert_location.py, expert_skill_match.py e assignment.py define o componente Ticket Assign (namespace penultimate.ss.ticket.assign, Figura 4-5). Os autores destacam uma regra de ouro: 'Ao quebrar aplicações monolíticas em arquiteturas distribuídas, construa serviços a partir de componentes, não de classes individuais.'

De modo decisivo, aplicar os seis padrões de decomposição do Capítulo 5 leva o monólito a uma Arquitetura Baseada em Serviços — serviços de domínio granulares implantados separadamente — que serve tanto como destino final quanto como degrau ideal para microsserviços por quatro motivos concretos (p. 72): (1) Descoberta empírica de granularidade: permite observar quais domínios realmente exigem microsserviços mais finos vs. quais podem continuar serviços de domínio (Cap. 7); (2) Divisão de banco adiada: não exige quebrar o banco monolítico imediatamente, permitindo acertar o particionamento de domínio antes de encarar dados (Cap. 6); (3) Sem reforma operacional obrigatória: não exige contêineres nem nova automação — cada serviço de domínio pode usar o mesmo artefato original (EAR, WAR, Assembly); e (4) Escopo puramente técnico: normalmente dispensa reestruturação organizacional de TI ou reforma imediata de ambientes de teste e deploy.

### Princípio: Construa Serviços a Partir de Componentes e Passe Primeiro pela Arquitetura Baseada em Serviços
- **Regra:** Refatore classes bagunçadas em componentes limpos alinhados por namespace primeiro e depois extraia serviços de domínio granulares (Arquitetura Baseada em Serviços) antes de se comprometer com microsserviços finos e bancos distribuídos.
- **Por que vale:** Desacoplar o particionamento da aplicação da divisão de banco, conteinerização e mudanças organizacionais reduz drasticamente o risco da migração e evita fragmentação prematura.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Define componente via estrutura de diretórios/namespace ilustrada na Figura 4-5 (penultimate/ss/ticket/assign contendo expert_location.py, expert_skill_match.py, assignment.py) e enuncia a regra: 'construa serviços a partir de componentes, não de classes individuais' (p. 71).
- Lista todas as 4 vantagens concretas de mirar primeiro a Arquitetura Baseada em Serviços como degrau para microsserviços (ou alvo final): descoberta empírica de granularidade, sem obrigação imediata de dividir o banco, reuso dos artefatos atuais (EAR/WAR/Assembly) sem contêineres e sem reestruturação imediata de organograma de TI ou ambientes (p. 72).

**Inferência:**
- Muitos times fracassam em migrações de monólito por tentarem quatro revoluções simultâneas (refatoração de domínio + particionamento de banco + adoção de Kubernetes + reorganização de times); usar Arquitetura Baseada em Serviços como Etapa 1 serializa esses riscos com segurança.

*O roadmap em duas fases abaixo operacionaliza diretamente as 4 vantagens do degrau SBA listadas na p. 72.*

### Exemplo Prático (Criado): Migração em Duas Fases Usando Arquitetura Baseada em Serviços como Degrau
- **Cenário:** Um monólito Java EE legado empacotado em um único WAR em VMs tradicionais precisa modernizar sem interromper o negócio.
- **Implementação:** Execute a Fase 1 rumo à Arquitetura Baseada em Serviços (5 WARs de domínio compartilhando o banco existente) usando os padrões do Cap. 5, depois rode a Fase 2 (divisão de banco do Cap. 6 + microsserviços finos do Cap. 7) APENAS nos domínios que provarem necessidade.

```text
Phase 1 (SBA Stepping-Stone — Low Risk):
  Monolith.war -> Ticket.war, Customer.war, Reporting.war, Admin.war, Shared.war
  Same VM/WAR pipeline | Existing 3NF DB intact | Same team structure | Immediate domain fault isolation

Phase 2 (Selective Microservices + Data Split — High ROI):
  Split Reporting DB first (stops daytime freezes); break Ticket further ONLY where Ch. 7 disintegrators win.
```

- **Resultado:** Entrega ganhos mensuráveis de disponibilidade e implantabilidade meses antes, sem apostar a empresa em um big bang simultâneo de Kubernetes + banco distribuído.

### Como Aplicar
1. Mapeie diretórios/pacotes/namespaces existentes em um inventário claro de componentes lógicos (como na Fig. 4-5).
2. Recuse-se a extrair classes brutas direto para microsserviços — limpe sempre as fronteiras de componentes primeiro (Cap. 5).
3. Mire serviços de domínio granulares (Arquitetura Baseada em Serviços) usando os artefatos de deploy existentes (WAR/EAR/Assembly) como primeiro marco distribuído.
4. Meça carga real de produção, volatilidade e autonomia na SBA antes de dividir bancos (Cap. 6) ou reduzir granularidade (Cap. 7).
- **Onde usar:** Monólitos decomponíveis com estrutura observável (mesmo que frouxa) de pacotes/namespaces.
- **Quando NÃO usar:** Bases de código Big Ball of Mud sem estrutura onde não há fronteiras recuperáveis de componentes/namespaces — use Tactical Forking.
- **Verificação:** Cada novo serviço proposto mapeia-se claramente a um ou mais componentes lógicos refatorados em vez de classes pinçadas isoladamente?

### Trade-Offs e Erros Comuns
- **Degrau de Arquitetura Baseada em Serviços vs. salto direto para Microsserviços?** A SBA adia a decomposição do banco e a micro-elasticidade plena (permanecendo temporariamente Quantum = 1 no banco), mas reduz drasticamente o risco da migração, evita reformas prematuras de contêineres/organograma e revela fronteiras reais de serviço de forma incremental.
- [Erro comum] Extrair classes individuais de um monólito diretamente para microsserviços sem primeiro moldar componentes coesos.
- [Erro comum] Empacotar adoção de Kubernetes, reorganização de times e particionamento de banco na mesma primeira fase da extração de domínios.

### Links
- [prerequisite] **arch-hard-parts/component-based-decomposition-patterns**: O Capítulo 5 detalha todos os 6 padrões sequenciais que executam a Decomposição Baseada em Componentes de namespaces brutos até Serviços de Domínio.

- **Termos de busca:** component-based decomposition namespace directory structure penultimate.ss.ticket.assign build services from components not classes service-based architecture stepping-stone EAR WAR Assembly

---

## §4.3 · Tactical Forking: Decomposição por Clonagem e Exclusão e Seus Trade-Offs (pp. 73–78)

> **Ideia simples:** Batizado por Fausto De La Torre para sistemas Big Ball of Mud sem estrutura, o Tactical Forking inverte a extração: em vez de puxar código acoplado de um emaranhado (arrastando metade do monólito junto), clone o monólito inteiro atrás de um Proxy para cada time e esculpa removendo o código indesejado — apagando tudo cuja remoção não quebre compilação ou testes. Rápido para começar, mas deixa código morto latente, caos interno sem melhoria e código compartilhado duplicado de forma inconsistente.

O Tactical Forking — batizado por Fausto De La Torre — mira sistemas legados Big Ball of Mud com pouca ou nenhuma estrutura interna definível de componentes. Normalmente arquitetos tentam extração (Figura 4-6), o que desenrola continuamente redes de acoplamento arrastando metade do monólito junto. O Tactical Forking substitui extração pela exclusão de todo o resto (Figura 4-7): mantendo dependências intactas enquanto esculpe fora o código desnecessário, como um escultor removendo mármore excedente. As Figuras 4-8 a 4-11 traçam o ciclo em 4 etapas: (1) Antes da reestruturação (Fig. 4-8), Usuários passam por um Proxy até uma única Aplicação contendo domínios Hexágono, Losango (quadrado) e Círculo mantidos pelos Times A e B; (2) Clonagem (Fig. 4-9), clonando todo o monólito em uma Aplicação Bifurcada atrás do Proxy para que cada time receba uma cópia completa; (3) Eliminação gradual (Fig. 4-10), onde o Time A apaga código do Círculo e o Time B apaga Hexágono e Losango, validando cada remoção por compilação e testes; e (4) Estado final (Fig. 4-11), resultando em dois serviços granulares atrás do Proxy.

Os autores enumeram exatamente os trade-offs (pp. 77–78). Benefícios (2): (1) Praticamente nenhuma análise prévia — times começam imediatamente; (2) Excluir é mais fácil que extrair em códigos caóticos — código desnecessário é validado via compilador e testes simples sem desenrolar grafos acoplados. Limitações (3): (1) Grande quantidade de código morto latente tende a sobrar nos serviços; (2) A qualidade interna do código não melhora sozinha — apenas há menos código caótico em cada serviço salvo esforço adicional; e (3) Inconsistências de nomenclatura e manutenção surgem entre código e arquivos compartilhados duplicados, dificultando manter lógica comum consistente. Fiel ao nome, é uma saída tática, não estratégica.

### Princípio: Reserve Tactical Forking para Big Balls of Mud Sem Estrutura Sob Prazos Urgentes
- **Regra:** Use Tactical Forking (clonar e excluir) APENAS quando não existirem fronteiras definíveis de componentes (Fig. 4-1) e a velocidade de isolamento superar o custo de código latente e duplicação de infraestrutura compartilhada.
- **Por que vale:** Em uma base caótica, excluir evita a paralisia de desenrolar dependências; em uma base estruturada, bifurcar duplica código compartilhado sem necessidade e força definir quantos serviços existirão antes da hora.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Credita Fausto De La Torre pelo nome do padrão Tactical Forking e contrasta Extração (Fig. 4-6) com Exclusão de todo o resto (Fig. 4-7) (p. 73).
- Ilustra a progressão completa em 4 estágios (Figs. 4-8 a 4-11: monólito único -> clone atrás de Proxy -> eliminação gradual pelos Times A e B -> dois serviços granulares) (pp. 74–77).
- Lista todos os 2 Benefícios (início imediato com mínima análise prévia; mais fácil excluir e validar por compilação/testes do que extrair) e todas as 3 Limitações (código latente residual; caos interno não melhora sozinho; inconsistências de nomes/sincronia em código compartilhado duplicado) (pp. 77–78).

**Inferência:**
- O Tactical Forking exige implicitamente saber de antemão o número exato de bifurcações-alvo (pois é preciso clonar N repositórios e dividir os times em N) — restrição oculta que Addison explicita no ADR-03.

*O bloco comparativo abaixo captura todos os 2 Benefícios e 3 Limitações do Tactical Forking das pp. 77–78 junto à sequência de 4 estágios.*

### Exemplo Prático (Criado): Sequência em 4 Estágios e Trade-Offs Completos do Tactical Forking (pp. 73–78)
- **Cenário:** Dois times precisam dividir rapidamente um app web legado caótico e sem modularização (domínios Hexágono + Losango vs. Círculo) sem gastar meses desenrolando dependências ocultas.
- **Implementação:** Posicione um Proxy de roteamento na frente, clone o monólito em dois repositórios, deixe o Time A apagar código de Círculo enquanto o Time B apaga Hexágono+Losango e agende limpeza pós-divisão.

```text
4 Stages (Figs. 4-8 to 4-11):
  1. Users -> Proxy -> Monolith {Hex, Dia, Cir} (Team A + Team B)
  2. Users -> Proxy -> App1 {Hex, Dia, Cir} (Team A) | Fork2 {Hex, Dia, Cir} (Team B)
  3. Gradual Deletion verified via compilation & tests
  4. End State: Service A {Hex, Dia} | Service B {Cir}

Benefits (2):     (1) Start immediately (minimal upfront analysis) | (2) Deleting beats extracting in coupled mess
Shortcomings (3): (1) Latent dead code remains | (2) Internal chaos unimproved | (3) Duplicated shared code drifts
```

- **Resultado:** Alcança separação granular rápida sob prazos apertados, deixando explícita desde o início a dívida de limpeza pós-bifurcação.

### Como Aplicar
1. Verifique pela Figura 4-1 que o código realmente carece de fronteiras definíveis de componentes.
2. Instale um Proxy de roteamento à frente do monólito antes de bifurcar.
3. Defina de antemão o número exato de bifurcações-alvo e atribua um time dedicado por cópia.
4. Exclua iterativamente código desnecessário usando compilação, testes e telemetria para confirmar que nada ativo quebrou.
5. Agende histórias explícitas de limpeza posterior para eliminar código morto latente e reconciliar infraestrutura duplicada.
- **Onde usar:** Sistemas Big Ball of Mud sem estrutura com prazos urgentes de sobrevivência em que a análise de extração travaria indefinidamente.
- **Quando NÃO usar:** Bases estruturadas com namespaces/componentes claros e muita lógica compartilhada de infraestrutura ou banco (como Sysops Squad) — use Decomposição Baseada em Componentes.
- **Verificação:** O time reservou tempo explícito após a bifurcação para remover código morto latente e governar lógica compartilhada duplicada?

### Trade-Offs e Erros Comuns
- **Início rápido via Tactical Forking vs. Decomposição Baseada em Componentes mais lenta e limpa?** O Tactical Forking permite começar no dia um sem refatoração prévia, mas duplica código compartilhado, exige adivinhar o número de serviços antecipadamente, divide times cedo e deixa código morto latente. A Decomposição Baseada em Componentes leva mais tempo no início, mas evita duplicação, faz fronteiras de serviço emergirem naturalmente e mantém o time colaborativo.
- [Erro comum] Aplicar Tactical Forking em um código já bem componentizado apenas porque 'esculpir parece mais rápido', duplicando desnecessariamente logging, segurança e persistência em N repositórios.
- [Erro comum] Declarar vitória logo após clonar sem eliminar caminhos mortos — deixando N monólitos inteiros rodando em produção.

### Links
- [extends] **arch-hard-parts/reuse-patterns**: O Capítulo 8 enfrenta diretamente os trade-offs de duplicação de código compartilhado expostos pelo Tactical Forking em Replicação, Bibliotecas, Serviços Compartilhados e Sidecars.

- **Termos de busca:** Tactical Forking Fausto De La Torre extraction vs deletion clone monolith Proxy Team A Team B latent code shared code duplication benefits shortcomings

---

## §4.4 · Sysops Squad Saga: Escolhendo Decomposição Baseada em Componentes e ADR-03 (pp. 78–79)

> **Ideia simples:** Após medir Abstração e Instabilidade na Sysops Squad e confirmar que a maioria dos componentes está próxima à Sequência Principal com namespaces bem definidos, Addison convence Austen ('Michelangelo') a descartar Tactical Forking — porque duplicar logging, segurança e persistência em serviços bifurcados pioraria manutenibilidade e testabilidade — e registra a decisão no ADR-03.

Rodar métricas de Abstração e Instabilidade no monólito Sysops Squad revela que a maioria dos componentes está próxima à Sequência Principal (com apenas poucos outliers), provando que o código É decomponível. Austen inicialmente se encanta pelo Tactical Forking — comparando-se a Michelangelo esculpindo mármore —, mas Addison contrapõe o contexto real da Sysops Squad: os direcionadores centrais são manutenibilidade, testabilidade e confiabilidade, E o monólito possui bastante infraestrutura compartilhada (logging, segurança) e chamadas de persistência/banco compartilhadas. Duplicar tudo isso em serviços bifurcados transformaria cada correção em um pesadelo multi-serviço.

Addison registra a escolha no ADR-03 ('Migration Using the Component-Based Decomposition Approach', p. 79) com quatro justificativas explícitas na Decisão: (1) Fronteiras bem definidas de componentes já existem; (2) Reduz a chance de manter código duplicado em cada serviço; (3) Definições de serviço emergem naturalmente pelo agrupamento de componentes em vez de exigir adivinhar quantos forks criar de antemão; e (4) Migração incremental mais segura e controlada frente aos problemas de confiabilidade, disponibilidade, escalabilidade e workflow. O ADR-03 também aceita duas Consequências com transparência: (1) A migração provavelmente levará mais tempo que o Tactical Forking (trade-off superado pelas justificativas); e (2) Efeito organizacional positivo — os desenvolvedores trabalham juntos de forma colaborativa para identificar código compartilhado e fronteiras de domínio em vez de dividir cedo o time em subgrupos isolados com maior custo de coordenação.

### Princípio: Deixe as Fronteiras de Serviço Emergirem dos Componentes Quando Há Estrutura
- **Regra:** Quando métricas da Sequência Principal confirmarem componentes definíveis e houver infraestrutura/persistência compartilhada, escolha Decomposição Baseada em Componentes para que fronteiras de serviço emerjam organicamente sem fragmentação prematura do time.
- **Por que vale:** Evitar palpites antecipados sobre número de forks e duplicação de lógica compartilhada protege diretamente os direcionadores de manutenibilidade e confiabilidade que motivaram a modernização.

### Proveniência (Autor vs. Inferência vs. Exemplo Criado)
**O autor afirma (1st Edition (O'Reilly Media, October 2021 · ISBN 978-1-492-08689-5)):**
- Addison e Austen analisam Abstração e Instabilidade da Sysops Squad, encontrando a maior parte do código na Sequência Principal com poucos outliers; Addison descarta Tactical Forking devido a logging, segurança e chamadas de banco compartilhadas na camada de persistência (p. 78).
- Registra integralmente o ADR-03 ('ADR: Migration Using the Component-Based Decomposition Approach') com Contexto, 4 justificativas na Decisão e 2 Consequências (prazo maior vs. time unificado colaborativo em vez de dividir em times menores por fork) (p. 79).

**Inferência:**
- O ADR-03 mostra por que avaliar a topologia do time junto às métricas de código importa: o Tactical Forking força silenciosamente dividir um time coeso em N subtimes paralelos antes mesmo de validar fronteiras de domínio.

*O bloco de ADR abaixo preserva integralmente o Contexto, todas as 4 justificativas da Decisão e ambas as Consequências do ADR-03 da p. 79 impressa (PDF p. 97).*

### Exemplo Prático (Criado): ADR-03: Migração Usando a Abordagem de Decomposição Baseada em Componentes (p. 79)
- **Cenário:** O monólito da Sysops Squad foi confirmado decomponível na Sequência Principal; arquitetos precisam escolher entre Tactical Forking e Decomposição Baseada em Componentes.
- **Implementação:** Publique o ADR-03 contrastando ambas as opções frente a código compartilhado, incerteza inicial de fronteiras, segurança, prazo e estrutura do time.

```text
ADR: Migration Using the Component-Based Decomposition Approach (p. 79)
Context: Breaking apart monolithic Sysops Squad; alternatives = Tactical Forking vs Component-Based.
Decision (4 justifications):
  1. Well-defined component boundaries already exist in Sysops Squad.
  2. Reduces chance of maintaining duplicate shared code (logging, security, persistence) per service.
  3. Service boundaries emerge naturally through component grouping (no upfront fork count guess).
  4. Safer, more controlled incremental migration for reliability, availability, scalability & workflow.
Consequences (2):
  1. Migration will likely take longer than Tactical Forking (accepted trade-off).
  2. Developers work collaboratively as one team on shared logic/domains rather than splitting into
     smaller separate teams per fork with higher inter-team coordination overhead.
```

- **Resultado:** Alinha arquitetos e desenvolvedores para executar colaborativamente os 6 padrões sequenciais de decomposição baseada em componentes do Capítulo 5.

### Como Aplicar
1. Audite métricas da Sequência Principal e inventarie infraestrutura compartilhada (logging, segurança, helpers de persistência).
2. Avalie se o número de serviços já é conhecido ou deve emergir da análise de componentes.
3. Verifique o impacto na topologia de times: vale dividir os desenvolvedores em N subtimes isolados de fork ou manter refatoração colaborativa unificada?
4. Documente a abordagem escolhida e o trade-off de prazo em um ADR antes de iniciar edições no código.
- **Onde usar:** Definição final da metodologia de decomposição após conquistar patrocínio para modernização.
- **Quando NÃO usar:** Não deixe preferências estéticas ('esculpir mármore' vs. 'padrões metódicos') sobreporem evidências objetivas da Sequência Principal e de código compartilhado.
- **Verificação:** Seu ADR de decomposição pesa explicitamente duplicação de código compartilhado, fronteiras emergentes vs. antecipadas, prazo e consequências de divisão de times?

### Trade-Offs e Erros Comuns
- **Prazo inicial maior (Baseada em Componentes) vs. divisão precoce do time e duplicação (Tactical Forking)?** A Decomposição Baseada em Componentes demora mais até o primeiro serviço independente ir ao ar, mas preserva coerência de código compartilhado e colaboração do time — sendo a escolha menos pior sempre que já existem fronteiras de componentes.
- [Erro comum] Escolher Tactical Forking sem auditar quanta lógica de logging, segurança e persistência seria duplicada entre os forks.
- [Erro comum] Adivinhar fronteiras de serviço no quadro branco antes da hora quando a análise de dependências entre componentes faria os domínios reais emergirem.

### Links
- [prerequisite] **arch-hard-parts/component-based-decomposition-patterns**: O ADR-03 lança diretamente a refatoração baseada em componentes em seis etapas da Sysops Squad no Capítulo 5.

- **Termos de busca:** Sysops Squad ADR-03 component-based decomposition tactical forking Main Sequence logging security persistence collaborative team

---

## Todas as 11 Figuras Inspecionadas (Redesenhos Originais)

### Figure 4-1 (p. 65, PDF 83) — Árvore de Decisão para Selecionar uma Abordagem de Decomposição
- **O que mostra:** Um fluxograma de decisão em 3 portas: (1) A modularidade se justifica? (Não -> Manter aplicação monolítica); (2) A base é decomponível? (Não -> Manter aplicação monolítica); (3) Componentes definíveis? (Não -> Tactical Forking, Sim -> Decomposição Baseada em Componentes) -> Aplicação distribuída.
- **Como ler:** Percorra os três losangos de cima para baixo — apenas bases que passam TANTO na justificativa de modularidade QUANTO na decomponibilidade chegam à bifurcação Tactical Forking vs. Baseada em Componentes.
- **Insight:** Manter o monólito é um desfecho explícito e válido em DUAS portas sempre que faltarem direcionadores de negócio ou a base não for decomponível.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-1.svg

```text
  <Is modularity justified?> --No--> [Keep Monolithic Application]
             | Yes                            ^
  <Is codebase decomposable?> --No------------+ 
             | Yes
  [Tactical Forking] <--No-- <Definable components?> --Yes--> [Component-Based Decomposition]
             \                                                        /
              +-------------> [ Distributed Application ] <----------+
```

### Figure 4-2 (p. 67, PDF 85) — Visão de Análise de Acoplamento do JDepend no Eclipse
- **O que mostra:** Uma visualização blueprint das métricas de pacote do JDepend para o pacote selecionado d.da (CC=1, AC=0, Ca=1, Ce=3, A=0.0, I=0.75, D=0.25), mostrando pacotes em ciclo (a, b, d, d.da, d.db), dependências eferentes (Depends Upon), aferentes (Used By) e o gráfico I vs. A.
- **Como ler:** Leia as colunas da tabela central (CC, AC, Ca, Ce, A, I, D, alerta de Ciclo) junto aos cartões inferiores que separam dependências de saída (eferentes) das de entrada (aferentes).
- **Insight:** Analisadores estáticos automatizados transformam métricas abstratas de acoplamento em evidência imediata por pacote para planejamento de migração.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-2.svg

```text
Selected: d.da | CC=1 AC=0 Ca=1 Ce=3 A=0.0 I=0.75 D=0.25 [CYCLE!]
  Packages with cycle: a(I=0.66), b(I=0.40), d(I=0.50), d.da(I=0.75), d.db(I=0.75)
  Depends Upon (Ce): d, d.db   |   Used By (Ca): d.db
```

### Figure 4-3 (p. 69, PDF 87) — Distância Normalizada da Sequência Principal para um Componente
- **O que mostra:** O plano de coordenadas Abstração (A) vs. Instabilidade (I) (0 a 1 em ambos os eixos), a diagonal da Sequência Principal de (0,1) a (1,0), um ponto de componente plotado e a distância perpendicular tracejada vermelha D = |A + I - 1| ao lado das Equações 4-1, 4-2 e 4-3.
- **Como ler:** Plote as coordenadas (I, A) de qualquer componente e meça a distância perpendicular D até a linha azul da Sequência Principal: D perto de 0 indica equilíbrio; D maior sinaliza distorção estrutural.
- **Insight:** A Distância da Sequência Principal é uma das poucas métricas estruturais holísticas que unem abstração e estabilidade de acoplamento em um único indicador diagnóstico.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-3.svg

```text
  A=1 |\
      |  \      * Component (I, A)
      |    \  / D = |A + I - 1|
      |      \
  A=0 +--------\-----> I=1
      0     Main Seq
```

### Figure 4-4 (p. 70, PDF 88) — Zonas de Inutilidade e de Dor
- **O que mostra:** O quadrado Abstração vs. Instabilidade destacando a Zona de Dor no canto inferior esquerdo (A->0, I->0: código concreto frágil com muitas dependências de entrada) e a Zona de Inutilidade no canto superior direito (A->1, I->1: código abstrato demais e difícil de usar) em lados opostos da Sequência Principal.
- **Como ler:** Componentes saudáveis e decomponíveis acompanham a diagonal azul da Sequência Principal; clusters vermelhos embaixo à esquerda são rígidos e difíceis de mover, enquanto clusters âmbar em cima à direita são abstrações exageradas.
- **Insight:** Quando a maioria dos componentes de um monólito se acumula nas Zonas de Dor ou Inutilidade, consertar a fundação pode custar mais do que tactical forking ou reescrita.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-4.svg

```text
  A=1 +-------( Zone of Uselessness )+
      |\                 A->1, I->1  |
      |  \    Main Sequence          |
      |    \                         |
      | Pain \                       |
  A=0 +(A=0,I=0)--------------------\+ I=1
```

### Figure 4-5 (p. 71, PDF 89) — A Estrutura de Diretórios do Código Torna-se o Namespace do Componente
- **O que mostra:** Uma árvore de diretórios (penultimate -> ss -> ticket -> assign contendo expert_location.py, expert_skill_match.py, assignment.py, além do irmão route) ilustrando como o diretório assign define o componente Ticket Assign (namespace penultimate.ss.ticket.assign).
- **Como ler:** Siga a hierarquia de pastas até o diretório folha assign: a fronteira do componente envolve os três arquivos Python juntos, formando o bloco construtivo de futuros serviços.
- **Insight:** Construa sempre serviços distribuídos a partir de componentes bem definidos por namespace, nunca pinçando classes isoladas.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-5.svg

```text
penultimate/
  └── ss/
      └── ticket/
          ├── assign/   <-- Component: ss.ticket.assign
          │   ├── expert_location.py
          │   ├── expert_skill_match.py
          │   └── assignment.py
          └── route/
```

### Figure 4-6 (p. 73, PDF 91) — Extraindo uma Parte de um Sistema
- **O que mostra:** Um monólito circular contendo quatro formas geométricas de domínio (triângulo, quadrado arredondado, losango e espaço tracejado de pentágono) com uma seta laranja de Extração puxando o pentágono para fora.
- **Como ler:** Observe como a extração puxa uma única forma para fora do monólito intacto — exigindo que desenvolvedores cortem limpamente cada fio de acoplamento de entrada e saída.
- **Insight:** Em Big Balls of Mud altamente acopladas, a extração dispara um desenrolar sem fim em que puxar uma peça arrasta metade do monólito junto.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-6.svg

```text
   (  [▲]  [■]  )
   (  [◆]  :⬠:  )  ======= Extraction =======>  [⬠] Extracted Part
```

### Figure 4-7 (p. 73, PDF 91) — Excluir o Que Não É Necessário É Outra Forma de Isolar Partes
- **O que mostra:** Círculos lado a lado: à esquerda o monólito clonado completo; à direita faixas diagonais vermelhas riscam o triângulo, o quadrado e o losango indesejados deixando intacto apenas o pentágono verde.
- **Como ler:** Compare com a Figura 4-6: em vez de extrair o pentágono, todas as demais formas são excluídas mantendo intactas as dependências necessárias ao pentágono.
- **Insight:** Em códigos caóticos, validar exclusões seguras via compilador e testes é drasticamente mais fácil do que desembaraçar dependências de extração manualmente.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-7.svg

```text
  ( [▲] [■] )   --Delete rest-->   ( [X] [X] )
  ( [◆] [⬠] )                      ( [X] [⬠] )  <-- Deletion of everything else
```

### Figure 4-8 (p. 74, PDF 92) — Antes da Reestruturação, um Monólito Inclui Várias Partes
- **O que mostra:** Estágio 1 do Tactical Forking: Usuários passam por um Proxy até uma única Aplicação monolítica contendo domínios Hexágono, Losango e Círculo, mantidos conjuntamente pelos Times A e B.
- **Como ler:** Note que ambos os times trabalham na mesma base sem modularização antes de iniciar o fork.
- **Insight:** Posicionar um Proxy à frente do monólito prepara a costura de roteamento de tráfego necessária para dividir em forks independentes.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-8.svg

```text
             [ Users ]
                 |
             [ Proxy ]
                 v
       [ Application: ⬡  ◇  ○ ]
               ^   ^
         [Team A] [Team B]
```

### Figure 4-9 (p. 75, PDF 93) — Etapa Um: Clonar o Monólito
- **O que mostra:** Estágio 2 do Tactical Forking: o Proxy agora roteia para DUAS cópias completas idênticas — Application (Time A) e Forked Application (Time B) — cada uma contendo Hexágono, Losango e Círculo completos.
- **Como ler:** Cada time passa imediatamente a possuir uma cópia isolada do repositório sem esperar semanas de refatoração prévia.
- **Insight:** Clonar desacopla imediatamente os fluxos dos times — ao custo temporário de rodar cópias duplicadas atrás do Proxy de roteamento.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-9.svg

```text
                 [ Users ]
        +----------[ Proxy ]----------+
        v                             v
  [ App: ⬡ ◇ ○ ]              [ Fork: ⬡ ◇ ○ ]
        ^                             ^
    [Team A]                      [Team B]
```

### Figure 4-10 (p. 76, PDF 94) — Times Refatoram Continuamente para Remover Código Indesejado
- **O que mostra:** Estágio 3 do Tactical Forking: a Application roxa do Time A reduz o código indesejado do Círculo mantendo Hexágono e Losango; a Forked Application verde do Time B reduz Hexágono e Losango mantendo o Círculo.
- **Como ler:** Compare as formas cinzas encolhendo em cada caixa: cada time apaga apenas o que não quebra compilação nem testes das suas rotas.
- **Insight:** A exclusão iterativa segura permite aos times convergir em paralelo para serviços separados sem parar a estabilidade em produção.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-10.svg

```text
                 [ Users ]
        +----------[ Proxy ]----------+
        v                             v
  [ App: ⬡ ◇ (o) ]           [ Fork: (⬡)(◇) ○ ]
    (deleting ○)               (deleting ⬡,◇)
      [Team A]                     [Team B]
```

### Figure 4-11 (p. 77, PDF 95) — O Estado Final do Tactical Forking Apresenta Dois Serviços
- **O que mostra:** Estágio 4 (Estado Final) do Tactical Forking: atrás do Proxy, o Time A opera o Serviço A (apenas Hexágono + Losango) e o Time B opera o Serviço B (apenas Círculo), concluindo a separação em granularidade grossa.
- **Como ler:** Os comportamentos indesejados foram removidos de cada fork, produzindo dois serviços granulares implantáveis independentemente.
- **Insight:** O Tactical Forking entrega dois serviços separados rapidamente, embora código latente residual e infraestrutura compartilhada duplicada ainda exijam higiene posterior.
- **SVG:** https://software-engineering-brain.vercel.app/media/figures/arch-hard-parts/fig-4-11.svg

```text
                 [ Users ]
        +----------[ Proxy ]----------+
        v                             v
  [ Service A: ⬡ ◇ ]          [ Service B: ○ ]
          ^                           ^
      [Team A]                    [Team B]
```
